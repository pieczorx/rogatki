// Podgląd tragarzy i taśm bez serwera: huta, magazyn, cegielnia, plac i rampa na łące, a między nimi wszystko, co da się położyć.
// /studio/tasmy.html?miejsce=calosc&godzina=13&pora=lato. Własny kadr: x, y (w polach sceny), odleglosc, obrot, nachylenie.
import '@fontsource-variable/sofia-sans-extra-condensed'
import {BIOME_IDS} from '../src/shared/biomy.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {type WeatherKind, weatherOf, yearFrom} from '../src/shared/climate.ts'
import {roadType, ROADS} from '../src/shared/drogi.ts'
import {bit, CHUNK, chunkKey, type Dir, dirTo, opposite, type Point} from '../src/shared/geo.ts'
import type {BuildingInfo, ChunkInfo, StationInfo} from '../src/shared/protocol.ts'
import type {Bramka, PrzewozInfo, Ruszyl, TasmaInfo} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {Diorama} from '../src/client/render/diorama.ts'
import {settle} from '../src/client/render/klimat.ts'
import {Stage} from '../src/client/render/stage.ts'
import {world} from '../src/client/world.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => (query.has(name) ? Number(query.get(name)) : fallback)

const [CX, CY] = [6, 11]
const [OX, OY] = [CX * CHUNK, CY * CHUNK]
const JA = 15
const MIASTO = 1

/** Kadry w polach sceny: x, y, odległość, obrót */
const KADRY: Record<string, [number, number, number, number]> = {
  calosc: [13, 12, 30, 25],
  gra: [13, 10, 20, 35],
  huta: [10, 8, 9, 20],
  przepust: [13, 7.5, 8, 25],
  rozjazd: [15.5, 12.5, 8, 30],
  krata: [8.5, 12, 8, 25],
  rampa: [16.5, 17, 9, 20],
  portal: [9.5, 7.5, 4.5, 40],
  tragarze: [19.3, 10.3, 6, 300],
  tlum: [8.5, 11, 10, 60]
}

// --- Mapa ---

const pole = (x: number, y: number): number => y * CHUNK + x
const [rail, road, surface] = [new Uint8Array(CHUNK * CHUNK), new Uint8Array(CHUNK * CHUNK), new Uint8Array(CHUNK * CHUNK)]

/** Łączy kolejne pola warstwy tak, jak robi to serwer */
function poloz(layer: Uint8Array, path: readonly Point[], typ?: string): void {
  for (const [i, p] of path.entries()) {
    const przed = path[i - 1]
    if (przed) {
      const d = dirTo(przed.x, przed.y, p.x, p.y)!
      layer[pole(przed.x, przed.y)]! |= bit(d)
      layer[pole(p.x, p.y)]! |= bit(opposite(d))
    }
    if (typ) surface[pole(p.x, p.y)] = ROADS.findIndex((_, n) => roadType(n).key === typ)
  }
}
const linia = (x0: number, y0: number, x1: number, y1: number): Point[] => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  return Array.from({length: n + 1}, (_, i) => ({x: x0 + Math.sign(x1 - x0) * i, y: y0 + Math.sign(y1 - y0) * i}))
}
const lamana = (...p: readonly [number, number][]): Point[] =>
  p.flatMap(([x, y], i) => (i ? linia(p[i - 1]![0], p[i - 1]![1], x, y).slice(1) : [{x, y}]))

poloz(rail, linia(0, 20, 31, 20))
poloz(road, linia(13, 0, 13, 17), 'asfalt')
poloz(road, linia(1, 12, 13, 12), query.get('chodnik') ?? 'plytki')
poloz(road, linia(13, 10, 24, 10), 'szara')
poloz(road, lamana([21, 10], [21, 15], [24, 15]), 'bruk')

// --- Budynki ---

let numer = 900_000
const dom = (type: string, x: number, y: number, stock: BuildingInfo['stock']): BuildingInfo => ({
  id: numer++,
  type,
  x: OX + x,
  y: OY + y,
  turn: 0,
  town: null,
  owner: JA,
  stock
})
const buildings = [
  dom('huta', 6, 6, {stal: 40, wegiel: 30, ruda: 20}),
  dom('magazyn', 18, 6, {stal: 120, deski: 80, zboze: 90, dynie: 60}),
  dom('cegielnia', 18, 12, {cegly: 60, wegiel: 20}),
  dom('plac-skladowy', 10, 15, {drewno: 80, marmur: 40}),
  dom('silos', 3, 15, {zboze: 50})
]
const rampa: StationInfo = {
  id: numer++,
  name: 'Huta Towarowa',
  layer: 'rail',
  x: OX + 17,
  y: OY + 20,
  axis: 2,
  side: 0,
  type: 'rail-rampa',
  level: 2,
  owner: JA,
  town: null,
  waiting: [],
  cargo: {stal: 30, cegly: 20}
}

// --- Taśmy i trasy ---

const tasmy = new Map<string, TasmaInfo>()
const przewozy: PrzewozInfo[] = []
const swiata = (path: readonly Point[]): number[] => path.flatMap(p => [OX + p.x, OY + p.y])

const naTasmie = (p: Point): TasmaInfo => {
  const key = `${p.x},${p.y}`
  let t = tasmy.get(key)
  if (!t) tasmy.set(key, (t = {x: OX + p.x, y: OY + p.y, m: 0, owner: JA}))
  return t
}
function bramka(p: Point, dir: Dir, rola: 'wy' | 'we', towary?: Goods[]): void {
  const t = naTasmie(p)
  let b: Bramka | undefined = t.bramki?.find(one => one.dir === dir)
  if (!b) (t.bramki ??= []).push((b = {dir}))
  b[rola] = towary ? {towary} : {}
}
/** Taśma od ściany do ściany: pierwszy i ostatni punkt leżą już w budynkach */
function tasma(path: readonly Point[], towary?: {wy?: Goods[]; we?: Goods[]}): number {
  const srodek = path.slice(1, -1)
  for (const [i, p] of srodek.entries()) {
    const t = naTasmie(p)
    const dalej = srodek[i + 1]
    if (!dalej) continue
    const d = dirTo(p.x, p.y, dalej.x, dalej.y)!
    t.m |= bit(d)
    naTasmie(dalej).m |= bit(opposite(d))
  }
  const [a, b, c, d] = [path[0]!, path[1]!, path.at(-2)!, path.at(-1)!]
  bramka(b, dirTo(b.x, b.y, a.x, a.y)!, 'wy', towary?.wy)
  bramka(c, dirTo(c.x, c.y, d.x, d.y)!, 'we', towary?.we)
  const id = -1 - przewozy.length
  przewozy.push({id, rodzaj: 'tasma', droga: swiata(path)})
  return id
}
function tragarze(path: readonly Point[]): number {
  const id = 1 + przewozy.length
  przewozy.push({id, rodzaj: 'tragarze', droga: swiata(path)})
  return id
}

interface Ruch {
  id: number
  towary: readonly Goods[]
  /** Co ile milisekund ktoś rusza */
  co: number
}
const ruch: Ruch[] = [
  {id: tasma(linia(8, 7, 18, 7), {wy: ['stal'], we: ['stal']}), towary: ['stal'], co: 900},
  {id: tasma(linia(18, 7, 8, 7)), towary: ['wegiel', 'ruda', 'maszyny'], co: 1400},
  {id: tasma(lamana([8, 7], [15, 7], [15, 18], [17, 18], [17, 19])), towary: ['stal', 'deski', 'dynie', 'bizuteria'], co: 1700},
  {id: tasma(lamana([18, 12], [15, 12], [15, 18], [17, 18], [17, 19]), {wy: ['cegly']}), towary: ['cegly'], co: 1500},
  {id: tasma(lamana([18, 7], [15, 7], [15, 12], [18, 12])), towary: ['wegiel', 'zboze'], co: 2100},
  {
    id: tasma(lamana([7, 8], [7, 12], [10, 12], [10, 15]), {wy: ['drewno'], we: ['drewno']}),
    towary: ['drewno', 'marmur', 'miod', 'jagody'],
    co: 1000
  },
  {id: tasma(lamana([10, 15], [10, 12], [7, 12], [7, 8])), towary: ['szklo', 'meble', 'bursztyn'], co: 1300},
  {id: tragarze(linia(19, 8, 19, 12)), towary: ['cegly', 'wegiel', 'deski', 'dynie', 'zboze'], co: 1700},
  {
    id: tragarze([...linia(8, 8, 8, 9), ...linia(9, 10, 11, 12), ...linia(11, 13, 11, 15)]),
    towary: ['stal', 'drewno', 'marmur', 'maszyny', 'kawa'],
    co: 1300
  },
  {
    id: tragarze([...linia(6, 7, 5, 7), ...linia(4, 8, 4, 10), ...linia(3, 11, 3, 15)]),
    towary: ['zboze', 'wegiel', 'ruda', 'lawenda', 'miod', 'meble'],
    co: 1600
  }
]
// Ślepy koniec na zachód od rozjazdu, czyli razem z nim krzyżówka
naTasmie({x: 15, y: 12}).m |= bit(6)
naTasmie({x: 14, y: 12}).m = bit(2)

// --- Świat ---

const pusty = (cx: number, cy: number): ChunkInfo => ({
  cx,
  cy,
  rail: null,
  tram: null,
  road: null,
  wire: null,
  surface: null,
  plots: [],
  parcels: [],
  bridges: [],
  signals: [],
  autos: [],
  statki: [],
  ozdoby: [],
  buildings: [],
  stations: [],
  crossings: [],
  obstacles: [],
  trains: [],
  players: []
})

/** Łagodny garb pod zachodnią częścią sceny: na nim widać, czy taśma i wózki trzymają się zbocza */
const wysoko = (x: number, y: number): number =>
  query.has('garb') ? 0.7 * Math.exp(-(((x - OX - 11) / 4) ** 2) - ((y - OY - 9) / 4) ** 2) : 0

function zbuduj(): void {
  world.reset(7)
  Object.assign(world.gen, {
    kind: (x: number, y: number) => (wysoko(x + 0.5, y + 0.5) > 0.12 ? Terrain.HILL : Terrain.GRASS),
    height: wysoko,
    biome: () => BIOME_IDS[0],
    blend: () => ({a: 0, b: 0, t: 0}),
    depositsIn: () => [],
    sightsIn: () => [],
    sightAt: () => null,
    sightWall: () => false
  })
  const {chunk} = world.gen
  world.gen.chunk = (cx, cy) => ({...chunk.call(world.gen, cx, cy), biome: new Uint8Array(CHUNK * CHUNK)})
  const plots = new Set<number>()
  // W mieście ulica ma chodniki, a za miastem żwirowe pobocza
  if (query.get('miasto') !== '0')
    for (let y = 0; y < CHUNK; y++) for (let x = 0; x < CHUNK; x++) if (x < 17 || y < 9) plots.add(plotAt(OX + x, OY + y))
  world.putTowns([{id: MIASTO, name: 'Huta Mała', x: OX + 13, y: OY + 4, owner: JA, population: 900, ownerName: 'Zosia'}])
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) world.explored.add(chunkKey(CX + dx, CY + dy))
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) world.addChunk(pusty(CX + dx, CY + dy))
  world.addChunk({
    ...pusty(CX, CY),
    rail,
    road,
    surface,
    plots: [...plots].map(k => [k, MIASTO]),
    buildings,
    stations: [rampa],
    tasmy: [...tasmy.values()],
    przewozy
  })
}

void document.fonts.load('700 24px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc').then(() => {
  const stage = new Stage(document.querySelector<HTMLCanvasElement>('#c')!, query.get('jakosc') !== 'niska')
  const {force} = stage
  const year = yearFrom({wiosna: 0.5, lato: 1.5, jesien: 2.5, zima: 3.5}[query.get('pora') ?? 'lato'] ?? 1.5)
  const weather = weatherOf((query.get('pogoda') ?? 'slonce') as WeatherKind)
  Object.assign(force, {hour: number('godzina', 13), year, weather})
  const view = new Diorama(stage, () => undefined)
  zbuduj()

  const [kx, ky, far, turn] = KADRY[query.get('miejsce') ?? 'calosc'] ?? KADRY.calosc!
  const [x, y] = [OX + number('x', kx), OY + number('y', ky)]
  stage.distance = number('odleglosc', far)
  stage.yaw = (number('obrot', turn) * Math.PI) / 180
  if (query.has('nachylenie')) stage.tilt = (number('nachylenie', 46) * Math.PI) / 180
  stage.labels = query.get('napisy') === '1'
  // Własnej postaci tu nie ma, więc nikt nie zasłania kadru
  view.people.self.x = x
  view.people.self.y = y

  const started = performance.now()
  let [last, frames, clock] = [started, 0, 20_000]
  const nastepny = ruch.map((_, i) => clock - 6000 + i * 170)
  const ile = ruch.map(() => 0)
  const razy = number('razy', 1)
  const ruszaj = (): void => {
    const list: Ruszyl[] = []
    for (const [i, r] of ruch.entries())
      while (nastepny[i]! <= clock) {
        const k = ile[i]!++
        list.push([r.id, r.towary[k % r.towary.length]!, 1 + ((k * 3 + 4) % 5), nastepny[i]!])
        nastepny[i]! += r.co / razy
      }
    if (list.length) world.ruszyly(list)
  }

  const state = {ready: false, fps: 0, klatka: 0, info: stage.renderer.info, stage, view, world, stoj: false}
  Object.assign(window, {makieta: state})
  const frame = (): void => {
    const now = performance.now()
    const dt = Math.min(0.1, (now - last) / 1000) * (state.stoj ? 0 : 1)
    last = now
    clock += dt * 1000
    world.step(dt)
    ruszaj()
    stage.follow(x, world.ground(x, y) + 0.3, y, true)
    const grow = Math.max(0.55, Math.min(2.3, stage.distance / 30))
    const od = performance.now()
    const busy = view.update({dt, now, time: clock, x, y, grow, riding: null, stage}, 60)
    state.klatka = state.klatka * 0.95 + (performance.now() - od) * 0.05
    settle(stage, x, y, dt, year, weather)
    stage.update(frames < 3 ? 5 : dt, clock)
    stage.render()
    frames++
    state.fps = frames / ((now - started) / 1000)
    if (!busy && frames > 40 && now - started > number('rozgrzewka', 5000)) state.ready = true
  }
  stage.renderer.setAnimationLoop(frame)
  window.addEventListener('resize', () => stage.resize())
})
