// Buduje pokazowe miasto prawdziwym serwerem gry i zapisuje je dla studia: node scripts/makieta.ts
// Z adresem pliku w BAZA to samo miasto trafia do bazy świata, w którym da się grać: BAZA=dane/pokaz.db node scripts/makieta.ts
// Potem studio/makieta.html pokazuje je bez serwera. Uruchom ponownie, gdy dojdą budynki albo zmieni się protokół.
import {createHash} from 'node:crypto'
import {mkdirSync, writeFileSync} from 'node:fs'
import {Game} from '../src/server/game.ts'
import {Store} from '../src/server/store.ts'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import type {Player, Train} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {PLOT} from '../src/shared/balance.ts'
import {BUILDING_LIST, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {stopTypeOf} from '../src/shared/catalog/przystanki.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {ANIMAL_IDS, type AnimalLook, FUR_COUNT, GLASSES, HATS, OUTFITS} from '../src/shared/characters.ts'
import {chunkKey, type Dir, dirTo, DX, DY, hasDir, SIDES, tileKey} from '../src/shared/geo.ts'
import {GOALS} from '../src/shared/goals.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Action, CrossingCategory} from '../src/shared/protocol.ts'
import type {Layer} from '../src/shared/rail.ts'
import {dojazdDo} from '../src/shared/przystanki.ts'
import {pick, sequence} from '../src/shared/random.ts'
import {planLoop} from '../src/shared/semafory.ts'
import {isBuildable, isWater, Terrain} from '../src/shared/worldgen.ts'

const SEED = 7
const CENTER = {x: 207, y: 370}
const BAZA = process.env.BAZA
let now = BAZA ? Date.now() : 1_800_000_000_000
const random = sequence(4)
const store = new Store(BAZA ?? ':memory:')
const world = new World(store, SEED)
const quiet = (): void => undefined
const game = new Game(world, {chunk: quiet, player: quiet, all: quiet}, () => now, sequence(9))

const look = (i: number): AnimalLook => ({
  animal: ANIMAL_IDS[i % ANIMAL_IDS.length]!,
  fur: Math.floor(random() * FUR_COUNT),
  hat: pick(Object.keys(HATS), random) as AnimalLook['hat'],
  glasses: random() < 0.5 ? 'brak' : (pick(Object.keys(GLASSES), random) as AnimalLook['glasses']),
  outfit: pick(Object.keys(OUTFITS), random) as AnimalLook['outfit']
})
const NAMES = [
  'Zosia',
  'Kierownik',
  'Mietek',
  'Baba Jaga',
  'Dyżurny',
  'Pani Halinka',
  'Szwagier',
  'Gapowicz',
  'Kasownik',
  'Sołtys',
  'Turysta',
  'Ciocia'
]
const people = NAMES.map((name, i): Player => {
  // Klucz „makieta-postac-0” wpisany w ustawieniach wpuszcza do gry jako właściciel miasta
  const key = createHash('sha256').update(`makieta-postac-${i}`).digest('hex')
  const p = game.join(key, {name, look: look(i), country: ['pl', 'cz', 'jp', ''][i % 4]})
  p.money = 1e9
  p.level = 30
  // Kto ma wieżowce, tego gra nie prosi już o zbieranie grzybów
  p.goal = GOALS.findIndex(g => g.id === 'pasazerowie5000')
  p.cel = GOALS[p.goal]!.id
  return p
})
const boss = people[0]!
const put = (p: Player, x: number, y: number): void => {
  p.x = x
  p.y = y
}
const act = (action: Action): number | undefined => {
  const result = game.act(boss.id, action)
  if (!result.ok) {
    console.log(`  ${action.t}: ${say(result.error)}`, 'x' in action ? `${action.x},${action.y}` : '')
    return undefined
  }
  return result.id
}

// --- Miasto ---

for (let cx = 3; cx <= 9; cx++) for (let cy = 8; cy <= 14; cy++) world.chunk(cx, cy)
const town = world.townNear(197, 363, 8)!
town.name = 'Wykolejkowo'
town.owner = boss.id
// W trakcie ustawiania pociągów miasto nie może samo rosnąć, bo dołożyłoby ulic
town.population = 5000
for (let x = 190; x < 244; x += PLOT) {
  for (let y = 342; y < 392; y += PLOT) {
    const key = tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT))
    const dry = [0, 1, 2, 3].some(i => !isWater(world.kind(x + i, y + i)))
    if (dry && !world.plots.has(key)) world.addPlot(town, key)
  }
}
for (const id of world.townBuildings.get(town.id) ?? []) world.removeBuilding(world.buildings.get(id)!)

const line = (...points: [number, number][]): [number, number][] => {
  const out: [number, number][] = [points[0]!]
  for (let i = 1; i < points.length; i++) {
    let [x, y] = points[i - 1]!
    const [tx, ty] = points[i]!
    while (x !== tx || y !== ty) {
      x += Math.sign(tx - x)
      y += Math.sign(ty - y)
      out.push([x, y])
    }
  }
  return out
}
/** Stawia most nad każdą wodą po drodze; makieta nie patrzy na cenę ani na długość */
const spanWater = (path: [number, number][], type: string): void => {
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i]!
    if (!isWater(world.kind(x, y)) || world.bridgeAt.has(tileKey(x, y)) || !path[i + 1]) continue
    const d = dirTo(x, y, path[i + 1]![0], path[i + 1]![1])!
    let n = 1
    while (path[i + n] && isWater(world.kind(...path[i + n]!)) && dirTo(...path[i + n - 1]!, ...path[i + n]!) === d) n++
    world.addBridge({id: world.newId(), type, owner: boss.id, x, y, dir: d, n})
  }
}

const roadLine = (x0: number, y0: number, x1: number, y1: number): void => {
  const d = (x1 > x0 ? 2 : x1 < x0 ? 6 : y1 > y0 ? 4 : 0) as Dir
  spanWater(line([x0, y0], [x1, y1]), 'drewniany')
  for (let x = x0, y = y0; x !== x1 || y !== y1; x += DX[d], y += DY[d]) {
    if (isWater(world.kind(x + DX[d], y + DY[d])) && world.kind(x + DX[d], y + DY[d]) !== Terrain.RIVER) return
    world.link('road', x, y, d)
  }
}
const COLUMNS = [194, 201, 208, 215, 222, 229, 236]
const ROWS = [361, 368, 375, 382]
for (const y of ROWS) roadLine(COLUMNS[0]!, y, COLUMNS.at(-1)!, y)
for (const x of COLUMNS) roadLine(x, ROWS[0]!, x, ROWS.at(-1)!)
// Szosy za miasto: przez rzekę na zachód i nad jezioro na północ
roadLine(194, 375, 172, 375)
for (const x of [194, 201, 215, 229]) roadLine(x, 361, x, x === 201 ? 344 : 352)
for (const x of [194, 201, 208, 215, 222]) roadLine(x, 382, x, 392)
roadLine(194, 392, 222, 392)
// Do przystani po obu stronach jeziora: od miasta i od wsi na wschodzie
roadLine(215, 352, 219, 352)
roadLine(254, 320, 233, 320)
// Z rogów miasta ulice wybiegają na skos: szosa na wschód i droga przez łąkę
for (const points of [
  [
    [222, 392],
    [229, 399],
    [253, 399]
  ],
  [
    [194, 392],
    [187, 399],
    [187, 404]
  ]
] as [number, number][][]) {
  put(boss, ...points[1]!)
  act({t: 'droga', path: line(...points)})
}

// Śródmieście ma asfalt, dwie boczne kostkę i trylinkę, a za miastem jest po kawałku wszystkiego
for (let x = 160; x <= 250; x++)
  for (let y = 330; y <= 400; y++) {
    if (!world.road(x, y)) continue
    const kind =
      x < 194
        ? x > 186
          ? 1
          : 0
        : y < 361
          ? x === 201
            ? 2
            : 3
          : y > 382
            ? x === 222 && y < 392
              ? 7
              : 5
            : x === 215
              ? 8
              : x === 229
                ? 9
                : 4
    world.setTile('surface', x, y, kind)
  }
for (let x = 233; x < 254; x++) world.setTile('surface', x, 320, 4)

// --- Kolej ---

const lay = (layer: 'rail' | 'tram', path: [number, number][]): void => {
  for (const [x, y] of path) {
    // Dom albo złoże na trasie: w makiecie ustępuje kolei
    const at = world.occupied.get(tileKey(x, y))
    if (at !== undefined && world.buildings.has(at)) world.removeBuilding(world.buildings.get(at)!)
    if (world.blocked(x, y)) console.log('  zajęte pole', layer, x, y, world.deposits.has(tileKey(x, y)) ? 'złoże' : '')
  }
  spanWater(path, 'kozlowy')
  for (let i = 0; i < path.length - 1; i += 40) {
    const part = path.slice(i, i + 41)
    put(boss, part[0]![0], part[0]![1])
    act({t: 'tor', layer, path: part})
  }
}
lay('rail', line([252, 353], [248, 357], [132, 357]))
lay('rail', line([244, 357], [247, 360], [247, 382], [240, 389], [160, 389], [152, 381], [152, 368]))
lay('rail', line([240, 358], [212, 358]))
lay('rail', line([243, 357], [242, 358], [240, 358]))
lay('rail', line([213, 358], [211, 358], [210, 357]))
// Na jednym torze bez semaforów pociągi spotkałyby się nos w nos. Dwie pary mają po mijance, a między nimi stoi semafor.
const signal = (x: number, y: number, dir: Dir): void => {
  put(boss, x, y)
  act({t: 'semafor', x, y, dir})
}
signal(209, 357, 2)
signal(242, 358, 1)
signal(245, 358, 7)
signal(211, 357, 6)
signal(230, 389, 2)
const loop = planLoop(world, 'rail', 188, 389, {tunnels: true})
if ('path' in loop) {
  lay(
    'rail',
    loop.path.map((q): [number, number] => [q.x, q.y])
  )
  for (const s of loop.signals) signal(s.x, s.y, s.dir)
}
for (let x = 132; x <= 252; x++) for (let y = 350; y <= 392; y++) if (world.rail(x, y)) world.setTile('wire', x, y, 1)
// Osobna linia za miastem: szosę przeskakuje wiaduktem
put(boss, 242, 400)
act({t: 'tor', layer: 'rail', path: line([242, 390], [242, 411]), wiadukty: [{type: 'ceglany', at: 2, n: 15}]})
lay('tram', line([197, 368], [234, 368]))
lay('tram', line([208, 368], [208, 381]))

const CATEGORIES: CrossingCategory[] = ['A', 'B', 'C', 'D', 'W', 'B', 'A', 'C', 'D']
;[...world.crossings.values()].forEach((c, i) => (c.category = CATEGORIES[i % CATEGORIES.length]!))
;[...world.crossings.values()].filter(c => c.category === 'B').forEach(c => (c.sign = true))

const station = (layer: Layer, x: number, y: number, type?: string): number | undefined => {
  put(boss, x, y)
  return act({t: 'stacja', layer, x, y, ...(type && {type})})
}
const main = station('rail', 204, 357, 'rail-zegar')
const south = station('rail', 211, 389, 'rail-kurort')
const east = station('rail', 247, 370, 'rail-wiata')
const far = station('rail', 168, 389, 'rail-stacyjka')
const t1 = station('tram', 204, 368, 'tram-jednorozce')
const t2 = station('tram', 226, 368, 'tram-wysepka')
const t3 = station('tram', 208, 378, 'tram-wieden')
const b1 = station('bus', 218, 375, 'bus-zatoka')
const b2 = station('bus', 198, 375, 'bus-szklana')
const b3 = station('bus', 225, 382, 'bus-kosmos')
const b4 = station('bus', 215, 365, 'bus-truskawka')
const b5 = station('bus', 183, 375, 'bus-pks')
const w1 = station('rail', 242, 390, 'rail-zadanie')
const w2 = station('rail', 242, 409, 'rail-wiata')
// Przystań stawia się z brzegu: z końca drogi, która do niej prowadzi
put(boss, 219, 352)
const p1 = act({t: 'stacja', layer: 'woda', x: 222, y: 352, type: 'woda-przeprawa'})
put(boss, 233, 320)
const p2 = act({t: 'stacja', layer: 'woda', x: 232, y: 320, type: 'woda-rampa'})
/** Na peronie czekają ci, którzy mają dokąd pojechać */
const czekaja = (...stops: (number | undefined)[]): void => {
  const linia = stops.filter(id => id !== undefined)
  for (const id of linia) {
    const s = world.stations.get(id)!
    const n = Math.min(24, Math.ceil(stopTypeOf(s).room / (3 * linia.length)))
    s.waiting = Object.fromEntries(linia.filter(to => to !== id).map((to, i) => [to, Math.max(2, n - 5 * i)]))
  }
}
czekaja(main, east, south, far)
czekaja(t1, t2, t3)
czekaja(b1, b2, b3, b4, b5)
czekaja(w1, w2)
czekaja(p1, p2)

// --- Sieć trolejbusowa ---

const siec: [number, number][] = []
for (let x = 201; x <= 236; x++) for (let y = 361; y <= 382; y++) if (world.road(x, y) && (y >= 375 || x >= 215)) siec.push([x, y])
put(boss, 218, 372)
for (let i = 0; i < siec.length; i += 40) act({t: 'siec', tiles: siec.slice(i, i + 40)})

// --- Zabudowa ---

const free = (x: number, y: number, size: number): boolean => {
  for (let dx = 0; dx < size; dx++) {
    for (let dy = 0; dy < size; dy++) {
      const [px, py] = [x + dx, y + dy]
      if (!isBuildable(world.kind(px, py)) || world.kind(px, py) === Terrain.HILL) return false
      if (world.blocked(px, py) || world.road(px, py) || world.rail(px, py) || world.tram(px, py)) return false
    }
  }
  return true
}
const byStreet = (x: number, y: number, size: number): boolean => {
  for (let i = -1; i <= size; i++)
    for (const [px, py] of [
      [x + i, y - 1],
      [x + i, y + size],
      [x - 1, y + i],
      [x + size, y + i]
    ] as const)
      if (world.road(px, py)) return true
  return false
}
const nearWater = (x: number, y: number, reach: number): boolean => {
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      const k = world.kind(x + dx, y + dy)
      if (k === Terrain.LAKE || k === Terrain.SEA) return true
    }
  }
  return false
}
const build = (type: BuildingType, x: number, y: number): void =>
  world.addBuilding({
    id: world.newId(),
    type: type.id,
    x,
    y,
    town: town.id,
    owner: type.price === null ? null : boss.id,
    stock: {},
    staff: 0.8
  })

const spots: {x: number; y: number; far: number}[] = []
for (let x = 190; x < 244; x++)
  for (let y = 342; y < 392; y++) spots.push({x, y, far: Math.hypot(x - CENTER.x, y - CENTER.y) + random() * 3})
spots.sort((a, b) => a.far - b.far)
/** Duże budynki trzymają się krawędzi kwartału 6 na 6, żeby między nimi nie zostawały dziury na jedno pole */
const fits = (type: BuildingType, x: number, y: number, street: boolean): boolean => {
  if (type.size === 1 || x < COLUMNS[0]! || x > COLUMNS.at(-1)! || y < ROWS[0]! || y > ROWS.at(-1)!) return true
  const [u, v] = [(x - COLUMNS[0]! - 1) % 7, (y - ROWS[0]! - 1) % 7]
  // W środku kwartału zostaje kwadrat 4 na 4, więc tam siatka zaczyna się o pole dalej
  const from = street ? 0 : 1
  return u + type.size <= 6 && v + type.size <= 6 && u % type.size === from % type.size && v % type.size === from % type.size
}
const inGrid = (s: {x: number; y: number}): boolean => s.x > COLUMNS[0]! && s.x < COLUMNS.at(-1)! && s.y > ROWS[0]! && s.y < ROWS.at(-1)!
/** Skąd dokąd patrzy kamera w kadrach przejazdu i dworca ze studia: nic wysokiego nie może ich zasłonić */
const SIGHTS = [
  [206.9, 364.6, 201, 357.5],
  [211.7, 368, 207, 358]
] as const
const LOW = new Set(['skwer', 'placzabaw', 'park', 'boisko', 'skatepark', 'dzialki', 'pomnik'])
const hides = (type: BuildingType, x: number, y: number): boolean =>
  !LOW.has(type.id) &&
  SIGHTS.some(([ax, ay, bx, by]) => {
    const [dx, dy, px, py] = [bx - ax, by - ay, x + type.size / 2 - ax, y + type.size / 2 - ay]
    const t = (px * dx + py * dy) / (dx * dx + dy * dy)
    const off = Math.abs(px * dy - py * dx) / Math.hypot(dx, dy) - type.size / 2
    return t > (type.id === 'dom' || type.id === 'sklepik' ? 0.6 : 0.1) && t < 1.1 && off < 2
  })
const place = (type: BuildingType, from = 0, street = true): boolean => {
  const spot = spots.find(
    s =>
      s.far >= from &&
      free(s.x, s.y, type.size) &&
      fits(type, s.x, s.y, street) &&
      !hides(type, s.x, s.y) &&
      byStreet(s.x, s.y, type.size) === street &&
      (street || inGrid(s)) &&
      (!type.nearWater || nearWater(s.x, s.y, type.nearWater))
  )
  if (spot) build(type, spot.x, spot.y)
  return !!spot
}
const kind = (id: string): BuildingType => BUILDING_LIST.find(b => b.id === id)!
const each = (from: number, ...ids: string[]): void => {
  for (const id of ids) if (!place(kind(id), from)) console.log('  bez miejsca:', id)
}
// Śródmieście: wieżowce, urzędy i rozrywka, dalej bloki, za nimi szkoły i boiska, a na obrzeżach fabryki, prąd i domki
each(0, 'wiezowiec', 'ratusz', 'wiezowiec', 'galeria', 'wiezowiec', 'targ', 'kino', 'park', 'wiezowiec')
each(3, 'teatr', 'biurowiec', 'burgerownia', 'kosciol', 'pizzeria', 'lodziarnia', 'zapiekanki', 'fryzjer', 'barmleczny', 'pomnik', 'poczta')
each(
  6,
  'wiezowiec',
  'blok',
  'biblioteka',
  'uniwersytet',
  'parking',
  'supermarket',
  'blok',
  'domkultury',
  'straz',
  'posterunek',
  'blok',
  'szpital',
  'wiezowiec'
)
each(
  9,
  'stadion',
  'boisko',
  'przychodnia',
  'szkola',
  'blok',
  'akademik',
  'muzeum',
  'stacjapaliw',
  'blok',
  'myjnia',
  'skatepark',
  'placzabaw',
  'basen',
  'blok'
)
each(
  12,
  'wesole',
  'dyskont',
  'blok',
  'cyrk',
  'zamek',
  'blok',
  'wiezacisnien',
  'blok',
  'burgerownia',
  'zoo',
  'dzialki',
  'blok',
  'boisko',
  'blok'
)
// Kurorty: po jednym przy ulicy, a drugi na samej plaży, z odstępem na parawany
for (const b of BUILDING_LIST) if (b.nearWater) place(b)
const beach = spots.filter(s => nearWater(s.x, s.y, 4) && s.x >= 212)
const onBeach: {x: number; y: number}[] = []
for (const id of ['latarnia', 'hotel', 'kajaki', 'smazalnia', 'sauna', 'osrodek', 'kemping', 'aquapark']) {
  const {size} = kind(id)
  const close = id === 'hotel' || id === 'aquapark' ? 4 : 2
  const spot = beach.find(
    s =>
      free(s.x, s.y, size) &&
      !byStreet(s.x, s.y, size) &&
      nearWater(s.x, s.y, close) &&
      onBeach.every(o => Math.max(Math.abs(o.x - s.x), Math.abs(o.y - s.y)) > 3) &&
      (id !== 'latarnia' || Math.hypot(s.x - 224, s.y - 352) < 9)
  )
  if (!spot) continue
  build(kind(id), spot.x, spot.y)
  onBeach.push(spot)
}
for (const b of BUILDING_LIST) if ((b.group === 'fabryka' || b.group === 'magazyn') && !b.nearWater) place(b, 19)
each(17, 'kwas', 'szklarnia', 'oczyszczalnia', 'farmasloneczna', 'wiatrak', 'turbina', 'turbina', 'turbina')
// Czego nie wymieniono wyżej, to i tak ma stać
for (const b of BUILDING_LIST)
  if (b.price !== null && !b.deposit && ![...world.buildings.values()].some(o => o.type === b.id) && !place(b, 3))
    console.log('  bez miejsca:', b.id)
// Środki kwartałów, do których nie dochodzi żadna ulica
for (let i = 0; i < 56; i++) place(kind(['park', 'dzialki', 'boisko', 'park', 'dzialki', 'placzabaw', 'park'][i % 7]!), 0, false)
for (let i = 0; i < 16; i++) place(kind('sklepik'), i * 1.4)
for (let i = 0; i < 110; i++) place(kind('kamienica'))
for (let i = 0; i < 420 && place(kind('dom')); i++);
for (let i = 0; i < 60; i++) place(kind(i % 4 ? 'skwer' : 'placzabaw'), 0, false)
for (let i = 0; i < 24; i++) place(kind('skwer'))
// --- Pociągi ---

const train = (vehicle: string, at: number | undefined, wagons: string[], stops: (number | undefined)[]): Train | undefined => {
  if (at === undefined) return undefined
  const s = world.stations.get(at)!
  put(boss, s.x, s.y)
  const id = act({t: 'kup-pociag', vehicle, station: at})
  if (id === undefined) return undefined
  for (const w of wagons) act({t: 'kup-wagon', train: id, vehicle: w})
  const t = world.trains.get(id)!
  const list = stops.filter((v): v is number => v !== undefined)
  if (list.length > 1) act({t: 'zatrudnij', train: id, stops: list})
  return t
}
const wait = (seconds: number): void => {
  for (let i = 0; i < seconds * 10; i++) {
    now += 100
    game.step()
    game.takeMotion()
  }
}
train('ty2', main, ['wagon-ryflak', 'wagon-ryflak', 'wagon-bonanza'], [main, east])
wait(9)
train('ed250', main, [], [main, east])
train('lodz-805na', t1, [], [t1, t2])
wait(5)
train('en57', south, [], [south, far])
train('et22', far, ['towarowy-eaos', 'towarowy-eaos', 'towarowy-cysterna', 'towarowy-res', 'towarowy-pierogi'], [far, south])
for (const t of world.trains.values())
  for (const c of t.cars) if (c.type.startsWith('towarowy')) c.load = {goods: vehicle(c.type).wozi ?? 'wegiel', amount: 20}
// Przy t1 stanąłby ogonem za zwrotnicą i już by nie wrócił
train('lodz-122n', t3, [], [t3, t2])
train('ty2', w1, ['wagon-bonanza'], [w1, w2])
train('ikarus-280', b1, [], [b1, b2])
train('ogorek', b5, [], [b5, b2])
train('trollino-18', b3, [], [b3, b4])
wait(14)

/** Prom kupiony na przystani, z kapitanem; miasto zapisuje się wtedy, gdy stoi z rampą na nabrzeżu i czeka na auta */
const prom = (type: string, at: number | undefined, to: number | undefined): void => {
  if (at === undefined || to === undefined) return
  const brzeg = dojazdDo(world.stations.get(at)!)
  put(boss, brzeg.x, brzeg.y)
  const statek = act({t: 'kup-statek', type, color: '', name: '', station: at})
  if (statek === undefined) return
  const train = act({t: 'kapitan', statek})
  if (train === undefined) return
  act({t: 'zatrudnij', train, stops: [at, to]})
  const stoi = (id: number): boolean => ruchOf(game).kursy.get(statek)?.przy === id && world.rampy.all.has(statek)
  for (const id of [to, at]) for (let i = 0; i < 300 && !stoi(id); i++) wait(1)
  if (!stoi(at)) console.log('  prom nie wrócił na przystań')
}
prom('prom', p1, p2)

town.population = 9200

// --- Ludzie i kłopot na przejeździe ---

const crowd: [number, number][] = [
  [207.5, 364.5],
  [208.4, 365.1],
  [209.2, 364.2],
  [201.6, 359.3],
  [212.5, 372.6],
  [214, 361.8],
  [205.4, 372.4],
  [200.5, 390.5],
  [202.3, 384.4],
  [219.5, 368.9],
  [224.2, 353.2],
  [196.2, 361.7]
]
people.forEach((p, i) => put(p, crowd[i]![0], crowd[i]![1]))
const stuck = [...world.crossings.values()].filter(c => c.category === 'B' || c.category === 'D').slice(0, 2)
stuck.forEach((c, i) =>
  world.obstacles.set(tileKey(c.x, c.y), {x: c.x, y: c.y, kind: i ? 'krowa' : 'auto', variant: 3 + i, nerve: 2, until: now + 1e9, by: null})
)

// --- Zapis ---

if (BAZA) {
  // Między dwoma identycznymi sklepikami gra pokazywałaby na zrzutach dwa razy ten sam przycisk
  put(boss, 199.5, 368.5)
  world.setSpawn(town)
  world.save()
}

const plain = (_key: string, value: unknown): unknown =>
  value instanceof Uint8Array ? {b64: Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64')} : value
const chunks = []
for (let cx = 4; cx <= 8; cx++) for (let cy = 9; cy <= 13; cy++) chunks.push(game.chunkInfo(chunkKey(cx, cy)))
for (const c of chunks)
  for (const layer of ['rail', 'tram', 'road', 'wire', 'surface', 'pasy'] as const)
    if (c[layer]) c[layer] = new Uint8Array(c[layer] as Uint8Array)
const data = {
  seed: SEED,
  center: CENTER,
  me: boss.id,
  towns: [...world.towns.values()].filter(t => Math.hypot(t.x - CENTER.x, t.y - CENTER.y) < 90).map(t => game.townInfo(t)),
  chunks,
  motions: [...world.trains.values()].map(t => [t.id, t.motion])
}
if (!BAZA) {
  mkdirSync('studio', {recursive: true})
  writeFileSync('studio/makieta.json', JSON.stringify(data, plain))
}
const count = new Map<string, number>()
for (const b of world.buildings.values()) if (b.town === town.id) count.set(b.type, (count.get(b.type) ?? 0) + 1)
console.log('budynki:', [...count].map(([k, n]) => `${k} ${n}`).join(', '))
console.log('przejazdy:', [...world.crossings.values()].map(c => `${c.category} ${c.x},${c.y}`).join('; '))
console.log('statki:', [...world.statki.values()].map(s => `${s.type} ${s.kurs?.status}`).join(', '))
console.log('pociągi:', [...world.trains.values()].map(t => `${t.cars[0]!.type} ${t.status}`).join(', '))
const cut = SIDES.filter(d => hasDir(world.rail(180, 357), d))
console.log('tunel na 180,357:', world.kind(180, 357) >= Terrain.MOUNTAIN, cut.length)
