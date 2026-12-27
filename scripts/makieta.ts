// Buduje pokazowe miasto prawdziwym serwerem gry i zapisuje je dla studia: node scripts/makieta.ts
// Z adresem pliku w BAZA to samo miasto trafia do bazy świata, w którym da się grać: BAZA=dane/pokaz.db node scripts/makieta.ts
// Potem studio/makieta.html pokazuje je bez serwera. Uruchom ponownie, gdy dojdą budynki albo zmieni się protokół.
import {mkdirSync, writeFileSync} from 'node:fs'
import {Game} from '../src/server/game.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Train} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {PLOT} from '../src/shared/balance.ts'
import {BUILDING_LIST, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {ANIMAL_IDS, FUR_COUNT, GLASSES, HATS, type Look, OUTFITS} from '../src/shared/characters.ts'
import {chunkKey, type Dir, DX, DY, hasDir, SIDES, tileKey} from '../src/shared/geo.ts'
import type {Action, CrossingCategory} from '../src/shared/protocol.ts'
import {pick, sequence} from '../src/shared/random.ts'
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

const look = (i: number): Look => ({
  animal: ANIMAL_IDS[i % ANIMAL_IDS.length]!,
  fur: Math.floor(random() * FUR_COUNT),
  hat: pick(Object.keys(HATS), random) as Look['hat'],
  glasses: random() < 0.5 ? 'brak' : (pick(Object.keys(GLASSES), random) as Look['glasses']),
  outfit: pick(Object.keys(OUTFITS), random) as Look['outfit']
})
const NAMES = ['Zosia', 'Kierownik', 'Mietek', 'Baba Jaga', 'Dyżurny', 'Pani Halinka', 'Szwagier', 'Gapowicz', 'Kasownik', 'Sołtys', 'Turysta', 'Ciocia']
const people = NAMES.map((name, i): Player => {
  const p = game.join(`makieta-${i}`, {name, look: look(i)})
  p.money = 1e9
  p.level = 30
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
    console.log(`  ${action.t}: ${result.error}`, 'x' in action ? `${action.x},${action.y}` : '')
    return undefined
  }
  return result.id
}

// --- Miasto ---

for (let cx = 3; cx <= 9; cx++) for (let cy = 8; cy <= 14; cy++) world.chunk(cx, cy)
const town = world.townNear(197, 363, 8)!
town.name = 'Rogatkowo'
town.owner = boss.id
town.population = 9200
for (let x = 190; x < 244; x += PLOT) {
  for (let y = 342; y < 392; y += PLOT) {
    const key = tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT))
    const dry = [0, 1, 2, 3].some(i => !isWater(world.kind(x + i, y + i)))
    if (dry && !world.plots.has(key)) world.addPlot(town, key)
  }
}
for (const id of [...(world.townBuildings.get(town.id) ?? [])]) world.removeBuilding(world.buildings.get(id)!)

const roadLine = (x0: number, y0: number, x1: number, y1: number): void => {
  const d = (x1 > x0 ? 2 : x1 < x0 ? 6 : y1 > y0 ? 4 : 0) as Dir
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

// --- Kolej ---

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
const lay = (layer: 'rail' | 'tram', path: [number, number][]): void => {
  for (const [x, y] of path) {
    // Dom albo złoże na trasie: w makiecie ustępuje kolei
    const at = world.occupied.get(tileKey(x, y))
    if (at !== undefined && world.buildings.has(at)) world.removeBuilding(world.buildings.get(at)!)
    if (world.blocked(x, y)) console.log('  zajęte pole', layer, x, y, world.deposits.has(tileKey(x, y)) ? 'złoże' : '')
  }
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
for (let x = 132; x <= 252; x++) for (let y = 350; y <= 392; y++) if (world.rail(x, y)) world.setTile('wire', x, y, 1)
lay('tram', line([197, 368], [234, 368]))
lay('tram', line([208, 368], [208, 381]))

const CATEGORIES: CrossingCategory[] = ['A', 'B', 'C', 'D', 'W', 'B', 'A', 'C', 'D']
;[...world.crossings.values()].forEach((c, i) => (c.category = CATEGORIES[i % CATEGORIES.length]!))
;[...world.crossings.values()].filter(c => c.category === 'B').forEach(c => (c.sign = true))

const station = (layer: 'rail' | 'tram', x: number, y: number, level: number): number | undefined => {
  put(boss, x, y)
  const id = act({t: 'stacja', layer, x, y})
  if (id !== undefined) {
    const s = world.stations.get(id)!
    s.level = level
    s.waiting = {[town.id + 1]: 6 + level * 9}
  }
  return id
}
const main = station('rail', 206, 357, 5)
const south = station('rail', 211, 389, 3)
const east = station('rail', 247, 370, 2)
const far = station('rail', 168, 389, 1)
const t1 = station('tram', 203, 368, 3)
const t2 = station('tram', 226, 368, 2)
const t3 = station('tram', 208, 378, 1)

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
  world.addBuilding({id: world.newId(), type: type.id, x, y, town: town.id, owner: type.price === null ? null : boss.id, stock: {}, staff: 0.8})

const spots: {x: number; y: number; far: number}[] = []
for (let x = 190; x < 244; x++) for (let y = 342; y < 392; y++) spots.push({x, y, far: Math.hypot(x - CENTER.x, y - CENTER.y) + random() * 3})
spots.sort((a, b) => a.far - b.far)
const place = (type: BuildingType, from = 0): boolean => {
  const spot = spots.find(
    s => s.far >= from && free(s.x, s.y, type.size) && byStreet(s.x, s.y, type.size) && (!type.nearWater || nearWater(s.x, s.y, type.nearWater))
  )
  if (spot) build(type, spot.x, spot.y)
  return !!spot
}
const kind = (id: string): BuildingType => BUILDING_LIST.find(b => b.id === id)!
// Śródmieście: wieżowce i usługi, dalej bloki i fabryki, na obrzeżach domki
for (let i = 0; i < 3; i++) place(kind('wiezowiec'))
for (const b of BUILDING_LIST) if (b.price !== null && !b.deposit && !b.nearWater && b.group !== 'fabryka' && b.id !== 'wiezowiec') place(b, 3)
for (const b of BUILDING_LIST) if (b.nearWater) for (let i = 0; i < 2; i++) place(b)
for (const b of BUILDING_LIST) if (b.group === 'fabryka' && !b.nearWater) place(b, 19)
for (let i = 0; i < 9; i++) place(kind('blok'), 9)
for (let i = 0; i < 46; i++) place(kind('kamienica'))
for (let i = 0; i < 170 && place(kind('dom')); i++);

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
train('ty2', main, ['wagon-ryflak', 'wagon-ryflak', 'wagon-bonanza'], [main, far])
wait(9)
train('ed250', main, [], [main, east])
train('lodz-805na', t1, [], [t1, t2])
wait(5)
train('en57', south, [], [south, east])
train('et22', far, ['towarowy-eaos', 'towarowy-eaos', 'towarowy-cysterna', 'towarowy-res', 'towarowy-pierogi'], [far, south])
for (const t of world.trains.values()) for (const c of t.cars) if (c.type.startsWith('towarowy')) c.load = {goods: 'wegiel', amount: 20}
train('lodz-122n', t3, [], [t3, t1])
wait(8)
wait(6)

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
  world.setSpawn(town)
  world.save()
}

const plain = (_key: string, value: unknown): unknown =>
  value instanceof Uint8Array ? {b64: Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64')} : value
const chunks = []
for (let cx = 4; cx <= 8; cx++) for (let cy = 9; cy <= 13; cy++) chunks.push(game.chunkInfo(chunkKey(cx, cy)))
for (const c of chunks) for (const layer of ['rail', 'tram', 'road', 'wire'] as const) if (c[layer]) c[layer] = new Uint8Array(c[layer] as Uint8Array)
const data = {
  seed: SEED,
  center: CENTER,
  me: boss.id,
  towns: [...world.towns.values()].filter(t => Math.hypot(t.x - CENTER.x, t.y - CENTER.y) < 90).map(t => game.townInfo(t)),
  chunks,
  motions: [...world.trains.values()].map(t => [t.id, t.motion])
}
mkdirSync('studio', {recursive: true})
writeFileSync('studio/makieta.json', JSON.stringify(data, plain))
const count = new Map<string, number>()
for (const b of world.buildings.values()) if (b.town === town.id) count.set(b.type, (count.get(b.type) ?? 0) + 1)
console.log('budynki:', [...count].map(([k, n]) => `${k} ${n}`).join(', '))
console.log('przejazdy:', [...world.crossings.values()].map(c => `${c.category} ${c.x},${c.y}`).join('; '))
console.log('pociągi:', [...world.trains.values()].map(t => `${t.cars[0]!.type} ${t.status}`).join(', '))
const cut = SIDES.filter(d => hasDir(world.rail(180, 357), d))
console.log('tunel na 180,357:', world.kind(180, 357) >= Terrain.MOUNTAIN, cut.length)
