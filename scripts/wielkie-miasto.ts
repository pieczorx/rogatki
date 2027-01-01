// Buduje naprawdę wielkie miasto do pomiaru płynności: node scripts/wielkie-miasto.ts <baza.db> [makieta.json]
// Setki kwartałów, tysiące budynków z katalogu, kolej, tramwaje, autobusy, trolejbusy, węzły i trzystu ludzi, a osobno port z promami.
// Zawsze takie samo.
// Mierzy je scripts/plynnosc.mjs, a drugi plik to środek miasta dla studia (makieta.html?dane=…), do porównywania zdjęć.
import {createHash} from 'node:crypto'
import {rmSync, writeFileSync} from 'node:fs'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {PLOT} from '../src/shared/balance.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {OZDOBA_LIST} from '../src/shared/catalog/ozdoby.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {GARMENT_LIST} from '../src/shared/catalog/ubrania.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {chunkKey, countDirs, type Dir, DX, DY, tileKey, toChunk} from '../src/shared/geo.ts'
import {BEARDS, BODIES, FACES, HAIR_COLORS, HAIRS, type HumanLook, SKINS, type Wear} from '../src/shared/ludzie.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {dojazdDo} from '../src/shared/przystanki.ts'
import type {Action} from '../src/shared/protocol.ts'
import type {Layer} from '../src/shared/rail.ts'
import {pick, sequence} from '../src/shared/random.ts'
import {szkicNaMapie} from '../src/shared/wezly.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from '../tests/pomoc.ts'
import {brzegi} from '../tests/woda.ts'

const [file, out] = process.argv.slice(2)
if (!file) throw new Error('Użycie: node scripts/wielkie-miasto.ts <baza.db> [makieta.json]')
for (const end of ['', '-wal', '-shm']) rmSync(file + end, {force: true})

/** W tym świecie jest tu dziesięć na dziesięć kawałków prawie samej łąki */
const SEED = 13
const X0 = -210
const Y0 = -274
const KROK = 14
const KWARTALY = 20
export const SRODEK = {x: X0 + (KWARTALY / 2) * KROK, y: Y0 + (KWARTALY / 2) * KROK}
const KONIEC = {x: X0 + KWARTALY * KROK, y: Y0 + KWARTALY * KROK}
const LUDZI = 300
const W_PORCIE = 40

const store = new Store(file)
const g = new TestGame(store, SEED)
g.now = Date.now()
const {world: w, game} = g
const random = sequence(77)
const roll = (n: number): number => Math.floor(random() * n)

const klucz = (name: string): string => createHash('sha256').update(name).digest('hex')
const wear = (): Wear => {
  const list = Object.groupBy(GARMENT_LIST, u => u.slot)
  const one = (slot: string): Record<string, string> => ({[slot]: pick(list[slot as 'tors']!, random).id})
  return {
    ...(random() < 0.15 ? one('calosc') : {...one('tors'), ...one('nogi')}),
    ...one('stopy'),
    ...(random() < 0.5 && one('glowa')),
    ...(random() < 0.4 && one('wierzch'))
  }
}
const look = (): HumanLook => ({
  body: pick(Object.keys(BODIES), random) as HumanLook['body'],
  skin: roll(SKINS.length),
  face: roll(FACES.length),
  hair: pick(Object.keys(HAIRS), random) as HumanLook['hair'],
  hairColor: roll(HAIR_COLORS.length),
  beard: random() < 0.5 ? 'brak' : (pick(Object.keys(BEARDS), random) as HumanLook['beard']),
  wear: wear()
})
/** Klucz do wpisania w ustawieniach gry to `wielkie-miasto-<nazwa>` */
const osoba = (name: string): Player => {
  const p = game.join(klucz(`wielkie-miasto-${name}`), {name, look: null, country: 'pl'})
  Object.assign(p, {level: 60, money: 1e12, look: look()})
  return p
}
const szef = osoba('szef')

const odmowy = new Map<string, number>()
/** Czynność na miejscu; odmowa to luka w mieście, a nie koniec świata */
const act = (x: number, y: number, action: Action, p = szef): number | null => {
  Object.assign(p, {level: 60, money: 1e12})
  p.x = x + 0.5
  p.y = y + 0.5
  // Jedna osoba może mieć osiemdziesiąt przystanków, a tu stawia je wszystkie jedna
  w.stops.get(p.id)?.clear()
  const r = game.act(p.id, action)
  if (r.ok) return r.id ?? 0
  const text = `${action.t}: ${typeof r.error === 'string' ? r.error : ((r.error as {k?: string; msg?: string}).k ?? JSON.stringify(r.error))}`
  odmowy.set(text, (odmowy.get(text) ?? 0) + 1)
  return null
}

// --- Pusta łąka ---

for (let cx = toChunk(X0) - 3; cx <= toChunk(KONIEC.x) + 3; cx++)
  for (let cy = toChunk(Y0) - 3; cy <= toChunk(KONIEC.y) + 3; cy++) w.chunk(cx, cy)
const inside = (q: {x: number; y: number}, zapas = 8): boolean =>
  q.x >= X0 - zapas && q.y >= Y0 - zapas && q.x <= KONIEC.x + zapas && q.y <= KONIEC.y + zapas
for (const b of w.buildings.values()) if (inside(b)) w.removeBuilding(b)
for (let x = X0 - 8; x <= KONIEC.x + 8; x++)
  for (let y = Y0 - 8; y <= KONIEC.y + 8; y++) {
    if (w.road(x, y)) w.setTile('road', x, y, 0)
    w.deposits.delete(tileKey(x, y))
  }
const miasto = [...w.towns.values()].sort(
  (a, b) => Math.hypot(a.x - SRODEK.x, a.y - SRODEK.y) - Math.hypot(b.x - SRODEK.x, b.y - SRODEK.y)
)[0]!
for (const t of w.towns.values()) if (t !== miasto && inside(t)) w.removeTown(t)
Object.assign(miasto, {name: 'Wielkie Wykolejkowo', owner: szef.id, x: SRODEK.x, y: SRODEK.y, population: 60_000})
for (let x = X0 - 8; x <= KONIEC.x + 8; x += PLOT)
  for (let y = Y0 - 8; y <= KONIEC.y + 8; y += PLOT) {
    const key = tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT))
    if (w.plots.get(key) !== miasto.id) w.addPlot(miasto, key)
  }
w.setSpawn(miasto)

// --- Drogi ---

const nawierzchnia = (key: string): number => ROADS.findIndex(r => r.key === key)
const przekroj = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id
const ASFALT = nawierzchnia('asfalt')
type Pole = [number, number]
const linia = (ax: number, ay: number, bx: number, by: number): Pole[] => {
  const path: Pole[] = [[ax, ay]]
  for (let [x, y] = [ax, ay]; x !== bx || y !== by;) path.push([(x += Math.sign(bx - x)), (y += Math.sign(by - y))])
  return path
}
const droga = (path: Pole[], profil = 0, kind = ASFALT): boolean =>
  act(path[path.length >> 1]![0], path[path.length >> 1]![1], {t: 'droga', path, kind, przekroj: profil}) !== null

const TRAMWAJ = new Set([3, 8, 13, 18])
const KOLEJ = [1, 4, 6, 9, 11, 14, 16]
const pion = (i: number): number =>
  przekroj(({2: '2+2', 5: '3+3', 9: '2+2-bus', 14: '4+4', 17: '2+2'} as Record<number, string>)[i] ?? 'jedno') *
  Number([2, 5, 9, 14, 17].includes(i))
/** Główna aleja przez sam środek: bez rond i przejazdów, bo nią pędzi auto z pomiaru */
const GLOWNA = KWARTALY / 2
const poziom = (k: number): number => (TRAMWAJ.has(k) ? przekroj('2+t+2') : k === GLOWNA ? przekroj('3+3') : 0)
const ulica = (i: number, k: number): number =>
  ASFALT + (hashOf(i, k) % 5 === 0 ? nawierzchnia('kostka') - ASFALT : hashOf(i, k) % 7 === 0 ? 5 : 0)
function hashOf(i: number, k: number): number {
  return (i * 7919 + k * 104_729) >>> 3
}

/** Węzły zajmują po cztery kwartały, więc ulice w środku tych kwartałów się nie zmieszczą */
const WEZLY = [
  {type: 'koniczyna', i: 11, k: 7},
  {type: 'turbina', i: 6, k: 11},
  {type: 'spaghetti', i: 12, k: 15},
  {type: 'platanina', i: 3, k: 6},
  {type: 'swindon', i: 7, k: 7},
  {type: 'diament', i: 15, k: 10},
  {type: 'trabka', i: 15, k: 2},
  {type: 'koniczyna', i: 3, k: 15}
]
const podWezlem = (i: number, k: number): boolean => WEZLY.some(q => i >= q.i && i <= q.i + 1 && k >= q.k && k <= q.k + 1)
const naUlicy = (i: number): number => X0 + i * KROK
const naRzedzie = (k: number): number => Y0 + k * KROK

let wezlow = 0
for (const {type, i, k} of WEZLY) {
  const s = szkicNaMapie({type, turn: 0, n: 0, przekroj: 0})
  const [x, y] = [naUlicy(i) + KROK - Math.floor(s.w / 2), naRzedzie(k) + KROK - Math.floor(s.h / 2)]
  if (act(x + (s.w >> 1), y + (s.h >> 1), {t: 'wezel', type, x, y, turn: 0, kind: nawierzchnia('ekspresowka')}) === null) continue
  wezlow++
}
// Estakady nad aleją: stają przed ulicami, bo te podpinają się same
for (const [i, k] of [
  [5, 3],
  [9, 12],
  [14, 6],
  [2, 19],
  [17, 13],
  [10, 5]
] as const) {
  const n = 13
  if (
    act(naUlicy(i), naRzedzie(k) + 7, {
      t: 'wezel',
      type: 'estakada',
      x: naUlicy(i) + 4,
      y: naRzedzie(k) + 7,
      turn: 1,
      kind: ASFALT,
      n,
      przekroj: 0
    }) !== null
  )
    wezlow++
}
const ronda = new Set<string>()
for (let i = 1; i < KWARTALY; i++)
  for (let k = 1; k < KWARTALY; k++) {
    const zwykle = !pion(i) && !poziom(k)
    if (hashOf(i, k) % 4 || !zwykle || podWezlem(i, k) || podWezlem(i - 1, k - 1) || podWezlem(i, k - 1) || podWezlem(i - 1, k)) continue
    if (act(naUlicy(i), naRzedzie(k), {t: 'wezel', type: 'rondo', x: naUlicy(i) - 1, y: naRzedzie(k) - 1, turn: 0, kind: ASFALT}) !== null)
      ronda.add(`${i},${k}`)
  }
const promien = (i: number, k: number): number => (ronda.has(`${i},${k}`) ? 1 : 0)
// Najpierw aleje, a zwykłe ulice wpinają się w nie z boku
for (const szerokie of [true, false])
  for (let i = 0; i <= KWARTALY; i++)
    for (let k = 0; k < KWARTALY; k++) {
      if (!!pion(i) === szerokie && !(podWezlem(i, k) && podWezlem(i - 1, k)))
        droga(
          linia(naUlicy(i), naRzedzie(k) + promien(i, k), naUlicy(i), naRzedzie(k + 1) - promien(i, k + 1)),
          pion(i),
          pion(i) ? ASFALT : ulica(i, 0)
        )
      if (!!poziom(i) === szerokie && !(podWezlem(k, i) && podWezlem(k, i - 1)))
        droga(
          linia(naUlicy(k) + promien(k, i), naRzedzie(i), naUlicy(k + 1) - promien(k + 1, i), naRzedzie(i)),
          poziom(i),
          poziom(i) ? ASFALT : ulica(0, i)
        )
    }
// Co któryś kwartał przecina ulica na skos
let skosow = 0
for (let i = 0; i < KWARTALY; i++)
  for (let k = 0; k < KWARTALY; k++) {
    if (hashOf(i + 3, k + 5) % 6 || KOLEJ.includes(k) || podWezlem(i, k)) continue
    const [x, y] = [naUlicy(i), naRzedzie(k)]
    const parts = [linia(x + 5, y, x + 5, y + 4), linia(x + 5, y + 4, x + 10, y + 9), linia(x + 10, y + 9, x + 10, y + KROK)]
    if (parts.every(p => droga(p))) skosow++
  }

// --- Kolej ---

const tor = (layer: Layer, path: Pole[], extra: Partial<Extract<Action, {t: 'tor'}>> = {}): boolean => {
  const mid = path[path.length >> 1]!
  return act(mid[0], mid[1], {t: 'tor', layer, path, ...extra} as Action) !== null
}
const stacje: Station[] = []
const stacja = (layer: Layer, x: number, y: number, type: string, axis?: Dir): Station | null => {
  const id =
    act(x, y, {t: 'stacja', layer, x, y, type, ...(axis !== undefined && {axis})} as Action) ??
    act(x, y, {t: 'stacja', layer, x, y} as Action)
  const s = id === null ? undefined : w.stations.get(id)
  if (s) stacje.push(s)
  return s ?? null
}
let kupcow = 0
let kupiec = szef
let kupil = Infinity
const pojazd = (vehicle: string, at: Station, wagony: string[], stops: Station[]): Train | null => {
  if (kupil >= 38) {
    kupiec = osoba(`przewoznik-${kupcow++}`)
    kupil = 0
  }
  const id = act(at.x, at.y, {t: 'kup-pociag', vehicle, station: at.id}, kupiec)
  if (id === null) return null
  kupil++
  for (const v of wagony) act(at.x, at.y, {t: 'kup-wagon', train: id, vehicle: v}, kupiec)
  if (stops.length > 1) act(at.x, at.y, {t: 'zatrudnij', train: id, stops: stops.map(s => s.id)}, kupiec)
  return w.trains.get(id) ?? null
}
const wKlasie = (...klasy: string[]): string[] =>
  VEHICLE_LIST.filter(v => klasy.includes(v.class) && v.traction !== 'reczny').map(v => v.id)

const DWORCE = [
  'rail-zegar',
  'rail-glowny',
  'rail-kladka',
  'rail-kurort',
  'rail-centralny',
  'rail-skrzydla',
  'rail-stacyjka',
  'rail-dlugi',
  'rail-mozaika'
]
const ZESPOLY = wKlasie('zespol')
const LOKI = wKlasie('lokomotywa')
const WAGONY = wKlasie('wagon')
const TOWARY = wKlasie('towarowy')
const DLUGA = 3 * KROK
let linii = 0
// Osoby z pomiaru: jedna stoi w środku, druga siedzi w aucie na początku głównej alei, trzecia w kabinie na końcu toru, a czwarta w porcie
const gracze = {centrum: osoba('centrum'), jazda: osoba('jazda'), kabina: osoba('kabina'), port: osoba('port')}
Object.assign(gracze.centrum, {x: SRODEK.x + 3.5, y: SRODEK.y + 4.5})
Object.assign(gracze.jazda, {x: X0 + 6.5, y: SRODEK.y + 1.07})
// Przez całe miasto biegnie jeden długi tor tylko dla gracza z pomiaru: pędzi nim i patrzy z kabiny
const EKSPRES = 9
const ekspres = naRzedzie(EKSPRES) + 6
for (let x = X0 + 1; x < KONIEC.x - 1; x += 40) tor('rail', linia(x, ekspres, Math.min(KONIEC.x - 1, x + 40), ekspres), {drut: true})
for (const [n, k] of KOLEJ.entries())
  for (let odc = 0; odc < 6; odc++) {
    const x = X0 + odc * DLUGA + 1
    // Oba tory leżą, zanim stanie pierwszy peron, bo peron zająłby miejsce drugiego
    const tory = (k === EKSPRES ? [1] : [0, 1]).flatMap(drugi => {
      const y = naRzedzie(k) + 6 + drugi
      const path = linia(x, y, x + DLUGA - 3, y)
      // Co trzecia linia przeskakuje ulicę wiaduktem
      const wiadukty = (n + odc) % 3 === 0 && !drugi && [{type: 'krata', at: 14, n: 13}]
      return (wiadukty && tor('rail', path, {drut: true, wiadukty})) || tor('rail', path, {drut: true}) || tor('rail', path) ? [y] : []
    })
    for (const y of tory) {
      linii++
      const kinds = [DWORCE[(linii * 2) % DWORCE.length]!, DWORCE[(linii * 2 + 1) % DWORCE.length]!]
      const [a, b] = [stacja('rail', x + 6, y, kinds[0]!), stacja('rail', x + DLUGA - 9, y, kinds[1]!)]
      if (!a || !b) continue
      const loko = linii % 3 === 0
      const wagony = linii % 2 ? WAGONY : TOWARY
      const sklad = loko ? Array.from({length: 4}, (_, i) => wagony[(linii * 5 + i) % wagony.length]!) : []
      pojazd(loko ? LOKI[linii % LOKI.length]! : ZESPOLY[(linii * 7) % ZESPOLY.length]!, a, sklad, [a, b])
    }
  }
const peron = stacja('rail', X0 + 12, ekspres, 'rail-wiata')
if (peron) act(peron.x, peron.y, {t: 'kup-pociag', vehicle: 'sa133', station: peron.id}, gracze.kabina)

// --- Tramwaje, po jednym na dwa kwartały ---

const TRAMWAJE = wKlasie('tramwaj')
const PRZY_TRAMWAJU = ['tram-wieden', 'tram-wysepka', 'tram-podplacem', 'tram-jednorozce', 'tram-wiata']
let tramwajow = 0
for (const k of TRAMWAJ)
  for (let i = 0; i < KWARTALY; i += 2) {
    const [x, y] = [naUlicy(i) + 2, naRzedzie(k)]
    if (!tor('tram', linia(x, y, x + 2 * KROK - 4, y))) continue
    const typ = PRZY_TRAMWAJU[(i / 2 + k) % PRZY_TRAMWAJU.length]!
    const [a, b] = [stacja('tram', x + 4, y, typ), stacja('tram', x + 2 * KROK - 9, y, typ)]
    if (a && b && pojazd(TRAMWAJE[(tramwajow * 3) % TRAMWAJE.length]!, a, [], [a, b])) tramwajow++
  }

// --- Autobusy i trolejbusy ---

const AUTOBUSOWE = [
  'bus-szklana',
  'bus-zatoka',
  'bus-kosmos',
  'bus-pks',
  'bus-tuba',
  'bus-wezel',
  'bus-truskawka',
  'bus-spodek',
  'bus-petla',
  'bus-helena'
]
const naPrzystanku: Station[] = []
const prosto = (x: number, y: number, d: Dir): boolean =>
  [-2, -1, 0, 1, 2].every(n => countDirs(w.road(x + DX[d] * n, y + DY[d] * n)) === 2)
for (let i = 0; i <= KWARTALY; i++)
  for (let k = 0; k < KWARTALY; k++) {
    if (hashOf(i, k + 40) % 3) continue
    const typ = AUTOBUSOWE[(i + k * 3) % AUTOBUSOWE.length]!
    for (const [x, y, d] of [
      [naUlicy(i), naRzedzie(k) + 5, 4],
      [naUlicy(k) + 6, naRzedzie(i), 2]
    ] as const)
      if (prosto(x, y, d)) {
        const s = stacja('bus', x, y, typ, d)
        if (s?.layer === 'bus') naPrzystanku.push(s)
      }
  }
const DRUTY = [0, 5, 7, 10, 12, 15, 17, 20]
for (const n of DRUTY)
  for (let k = 0; k < KWARTALY; k += 2) {
    act(naUlicy(k + 1), naRzedzie(n), {t: 'siec', tiles: linia(naUlicy(k), naRzedzie(n), naUlicy(k + 2), naRzedzie(n))} as Action)
    act(naUlicy(n), naRzedzie(k + 1), {t: 'siec', tiles: linia(naUlicy(n), naRzedzie(k), naUlicy(n), naRzedzie(k + 2))} as Action)
  }
const AUTOBUSY = [...wKlasie('autobus'), ...wKlasie('trolejbus')]
let autobusow = 0
for (let i = 0; i < naPrzystanku.length * 2 && autobusow < 110; i++) {
  const a = naPrzystanku[(i * 5) % naPrzystanku.length]!
  const blisko = naPrzystanku.filter(s => s !== a && Math.hypot(s.x - a.x, s.y - a.y) < 70)
  const stops = [a, ...[0, 1, 2].map(() => pick(blisko, random))]
  if (new Set(stops).size === 4 && pojazd(AUTOBUSY[autobusow % AUTOBUSY.length]!, a, [], stops)) autobusow++
}
// --- Port ---

// Na tej łące nie ma wody, więc port stoi osobno, nad jeziorem, po którym przepłynie nawet wielki prom z autami
const PRZYSTANIE = ['woda-baza', 'woda-terminal', 'woda-przeprawa', 'woda-dworzec', 'woda-rampa', 'woda-latarnia', 'woda-keja', 'woda-molo']
const PROMY = [
  'fiord',
  'prom',
  'przeprawa',
  'staten',
  'poducha',
  'wapur',
  'flisak',
  'star-ferry',
  'vaporetto',
  'parostatek',
  'fiord',
  'prom'
]
const port: Station[] = []
for (const b of brzegi(g, PRZYSTANIE.length, {seed: 1, daleko: 44, typ: 'fiord'})) {
  // Budowniczy stoi na brzegu, bo z wody nikt nie buduje
  const id = act(b.x + b.lx, b.y + b.ly, {t: 'stacja', layer: 'woda', x: b.x, y: b.y, type: PRZYSTANIE[port.length]!})
  const s = id === null ? undefined : w.stations.get(id)
  if (!s) continue
  port.push(s)
  stacje.push(s)
  const {x, y} = dojazdDo(s)
  for (const n of [14, 10, 6]) if (droga(linia(x, y, x + DX[s.side] * n, y + DY[s.side] * n))) break
}
let promow = 0
for (const [i, type] of PROMY.entries()) {
  // Jedna osoba może mieć osiem statków
  const armator = osoba(`armator-${i}`)
  const a = port[i % port.length]!
  const [x, y] = [a.x + DX[a.side], a.y + DY[a.side]]
  const statek = act(x, y, {t: 'kup-statek', station: a.id, type, color: statekType(type).colors[0]!, name: `Pomiar ${i}`}, armator)
  const kurs = statek && act(x, y, {t: 'kapitan', statek}, armator)
  // Nie wszędzie jest dość głęboko i szeroko dla każdego
  if (kurs && port.some(b => b !== a && act(x, y, {t: 'zatrudnij', train: kurs, stops: [a.id, b.id], tryb: 'wahadlo'}, armator) !== null))
    promow++
}
Object.assign(gracze.port, {x: port[0]!.x + 0.5 + DX[port[0]!.side] * 5, y: port[0]!.y + 0.5 + DY[port[0]!.side] * 5})

for (const s of stacje) {
  const cele = stacje.filter(o => o.layer === s.layer && o !== s).slice(0, 6)
  s.waiting = Object.fromEntries(cele.map(o => [o.id, 4 + roll(14)]))
}

// --- Budynki ---

const wolne = (x: number, y: number): boolean => {
  const kind = w.kind(x, y)
  return (
    isBuildable(kind) &&
    kind !== Terrain.HILL &&
    !w.blocked(x, y) &&
    !w.roofed.has(tileKey(x, y)) &&
    !w.road(x, y) &&
    !w.rail(x, y) &&
    !w.tram(x, y)
  )
}
const zmiesci = (t: BuildingType, x: number, y: number): boolean => cellsOf(t, 0).every(c => wolne(x + c.x, y + c.y))
const postaw = (t: BuildingType, x: number, y: number): void => {
  const b: Building = {
    id: w.newId(),
    type: t.id,
    x,
    y,
    town: miasto.id,
    owner: random() < 0.7 ? szef.id : null,
    stock: {},
    staff: 0.8,
    ...(t.housing && {people: t.housing}),
    ...(t.plan && {turn: 0})
  }
  w.addBuilding(b)
}
const suchy = BUILDING_LIST.filter(b => !b.nearWater && !b.onWater && !b.deposit)
const grupa = (size: (n: number) => boolean, ...groups: string[]): BuildingType[] =>
  suchy.filter(b => groups.includes(b.group) && size(b.size))
const WIEZE = grupa(n => n <= 3, 'wiezowiec')
const DUZE = grupa(n => n === 2 || n === 3, 'uslugi', 'sklep', 'dom', 'kurort', 'fabryka', 'magazyn')
const MALE = grupa(n => n === 1, 'dom', 'dom', 'uslugi', 'sklep')
const CUDA = grupa(n => n >= 3 && n <= 9, 'cud')
let cudow = 0
for (let i = 0; i < KWARTALY; i++)
  for (let k = 0; k < KWARTALY; k++) {
    const [x, y] = [naUlicy(i) + 2, naRzedzie(k) + 2]
    if (hashOf(i + 9, k + 2) % 9 || cudow >= CUDA.length) continue
    const t = CUDA[(cudow * 7) % CUDA.length]!
    if (!zmiesci(t, x, y)) continue
    postaw(t, x, y)
    cudow++
  }
const pola = Array.from({length: (KROK * KWARTALY) ** 2}, (_, i) => ({
  x: X0 + (i % (KROK * KWARTALY)),
  y: Y0 + Math.floor(i / (KROK * KWARTALY)),
  r: random()
})).sort((a, b) => a.r - b.r)
for (const {x, y} of pola) {
  if (random() < 0.3 || !wolne(x, y)) continue
  const far = Math.hypot(x - SRODEK.x, y - SRODEK.y)
  const v = random()
  const list = v < (far < 50 ? 0.5 : 0.08) ? WIEZE : v < 0.75 ? DUZE : MALE
  const t = pick(list, random)
  if (zmiesci(t, x, y)) postaw(t, x, y)
}
// Reszta kwartału to domki i trawa między nimi
for (const {x, y} of pola) if (random() < 0.22 && wolne(x, y)) postaw(pick(MALE, random), x, y)

// --- Drobiazgi, auta i ludzie ---

const OZDOBY = OZDOBA_LIST.filter(o => !o.mount && !o.image)
const COLORS = ['#cf352d', '#1f7fa8', '#f6c915', '#f7f5ee', '#26212b', '#1f8f5f']
const jezdnie = pola.filter(q => w.road(q.x, q.y) && Math.hypot(q.x - SRODEK.x, q.y - SRODEK.y) < 120)
for (const q of pola.slice(0, 9000)) {
  if (!wolne(q.x, q.y) && !(w.road(q.x, q.y) && random() < 0.25)) continue
  const o = pick(OZDOBY, random)
  const [x, y] = w.road(q.x, q.y) ? [q.x + 0.09, q.y + 0.5] : [q.x + 0.5, q.y + 0.5]
  w.addOzdoba({id: w.newId(), type: o.id, x, y, turn: roll(4) * (Math.PI / 2), owner: szef.id, ...(o.text && {text: 'Uwaga, pomiar'})})
}
/** Spis dla botów: kto gdzie stoi, a kto jeździ tam i z powrotem swoim autem */
const boty: {klucz: string; x: number; y: number; auto?: number; angle?: number}[] = []
for (let n = 0; n < LUDZI; n++) {
  const p = osoba(`bot-${n}`)
  const at = jezdnie[(n * 31) % jezdnie.length]!
  // Połowa stoi w samym środku, żeby na placu był tłum
  const [x, y] = n % 2 ? [at.x + 0.5, at.y + 0.5] : [SRODEK.x + (random() - 0.5) * 40, SRODEK.y + (random() - 0.5) * 40]
  Object.assign(p, {x, y})
  boty.push({klucz: `wielkie-miasto-bot-${n}`, x, y})
}
for (let n = 0; n < W_PORCIE; n++) {
  const s = port[n % 3]!
  const [x, y] = [s.x + 0.5 + DX[s.side] * (3 + (n % 7)), s.y + 0.5 + DY[s.side] * (3 + (n % 7))]
  Object.assign(osoba(`marynarz-${n}`), {x, y})
  boty.push({klucz: `wielkie-miasto-marynarz-${n}`, x, y})
}
const KIEROWCOW = 60
for (let n = 0; n < 220; n++) {
  const at = jezdnie[(n * 53 + 11) % jezdnie.length]!
  const wzdluz = w.road(at.x, at.y) & 0b01000100 ? 0 : Math.PI / 2
  const jedzie = n > 0 && n <= KIEROWCOW ? boty[n * 2 - 1]! : null
  const a = {
    id: w.newId(),
    type: n === 0 ? 'ferrarka' : AUTO_LIST[n % AUTO_LIST.length]!.id,
    color: COLORS[n % COLORS.length]!,
    plate: `POM ${n}`,
    owner: n === 0 ? gracze.jazda.id : jedzie ? w.playersByKey.get(klucz(jedzie.klucz))! : szef.id,
    x: n === 0 ? X0 + 6.5 : at.x + 0.5 + (wzdluz ? 0.36 : 0),
    y: n === 0 ? SRODEK.y + 1.07 : at.y + 0.5 + (wzdluz ? 0 : 0.36),
    angle: n === 0 ? 0 : wzdluz,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  w.addAuto(a)
  if (!jedzie) continue
  Object.assign(w.players.get(a.owner)!, {x: a.x, y: a.y})
  Object.assign(jedzie, {x: a.x, y: a.y, auto: a.id, angle: a.angle})
}

g.run(60)
const cale: number[] = []
for (let cx = toChunk(X0) - 2; cx <= toChunk(KONIEC.x) + 2; cx++)
  for (let cy = toChunk(Y0) - 2; cy <= toChunk(KONIEC.y) + 2; cy++) cale.push(chunkKey(cx, cy))
for (const s of port) for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) cale.push(chunkKey(toChunk(s.x) + i, toChunk(s.y) + k))
for (const p of Object.values(gracze)) p.explored = [...new Set(cale)]
if (peron) Object.assign(gracze.kabina, {x: peron.x + 0.5, y: peron.y + 0.5})
w.save()
const moje = <T extends {owner: number}>(list: Iterable<T>, p: Player): T | undefined => [...list].find(one => one.owner === p.id)
writeFileSync(
  `${file}.json`,
  JSON.stringify({
    boty,
    gracze: Object.fromEntries(Object.keys(gracze).map(name => [name, `wielkie-miasto-${name}`])),
    auto: moje(w.autos.values(), gracze.jazda)?.id,
    pociag: moje(w.trains.values(), gracze.kabina)?.id,
    srodek: SRODEK,
    od: {x: X0, y: Y0},
    koniec: KONIEC
  })
)

if (out) {
  const plain = (_key: string, value: unknown): unknown =>
    value instanceof Uint8Array ? {b64: Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64')} : value
  const chunks = []
  for (let cx = -2; cx <= 2; cx++)
    for (let cy = -2; cy <= 2; cy++) chunks.push(game.chunkInfo(chunkKey(toChunk(SRODEK.x) + cx, toChunk(SRODEK.y) + cy)))
  const data = {
    seed: SEED,
    center: SRODEK,
    me: szef.id,
    towns: [game.townInfo(miasto)],
    chunks,
    motions: [...w.trains.values()].map(t => [t.id, t.motion])
  }
  writeFileSync(out, JSON.stringify(data, plain))
}

const po = (list: Iterable<{layer: string}>): string => {
  const n: Record<string, number> = {}
  for (const {layer} of list) n[layer] = (n[layer] ?? 0) + 1
  return Object.entries(n)
    .map(([k, v]) => `${k} ${v}`)
    .join(', ')
}
console.log(`środek ${SRODEK.x},${SRODEK.y}; węzły ${wezlow}, ronda ${ronda.size}, skosy ${skosow}, cuda ${cudow}`)
console.log(`${port.length} przystani na wodzie, promów z kapitanem ${promow}`)
console.log(`budynki ${w.buildings.size}, przystanki: ${po(w.stations.values())}; pojazdy: ${po(w.trains.values())}`)
console.log(
  `przejazdy ${w.crossings.size}, wiadukty ${w.wiadukty?.all.size ?? 0}, ozdoby ${w.ozdoby.size}, auta ${w.autos.size}, ludzie ${w.players.size}`
)
for (const [text, n] of [...odmowy].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${String(n).padStart(5)} × ${text}`)
store.close()
