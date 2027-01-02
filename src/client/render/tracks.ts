import {CHUNK, countDirs, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, opposite, stepLength, turn, UX, UY} from '../../shared/geo.ts'
import {roadType} from '../../shared/drogi.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {odOsi} from '../../shared/pierwszenstwo.ts'
import {wPoprzek} from '../../shared/przejazdy.ts'
import {naPrzeciw, polaDrugiego} from '../../shared/przystanki.ts'
import {hash} from '../../shared/random.ts'
import {isCrossing} from '../../shared/rail.ts'
import {isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch, type NaRaty} from './batch.ts'
import type {Built} from './ground.ts'
import {Shape, shade, type Vec} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {beside, centreLine, cut, evenly, type Knot, knotAt, lengthOf, levelOf, sweep, turnOf, ways, zPola} from './line.ts'
import {
  BED,
  buffer,
  CARRIER,
  gantry,
  GAUGE,
  gravel,
  GRAVELS,
  joint,
  mast,
  MAST_SIDE,
  milestone,
  pointLever,
  POLE_SIDE,
  POLE_WIRES,
  POLES,
  RAIL_TOP,
  sleeper,
  SLEEPER_TOP,
  SLEEPERS,
  telegraphPole,
  trackSign,
  weeds,
  WEEDS,
  WIRE_LEVEL
} from './models/rails.ts'
import {stick} from './models/tools.ts'
import {pasyPrzezTory, PRZERWA} from './jezdnie.ts'
import {murawa} from './paleta.ts'
import {obnizona, szynyWJezdni, ulica, wisiNadUlica, zawies, zwrotnicaWBruku} from './torowisko.ts'
import {portalsAt, tunnelsOf} from './tunnel.ts'
import {brukRonda} from './wezly.ts'
import {domWiaduktu, rysujWiadukt} from './wiadukty.ts'

export {levelAt, levelOf} from './line.ts'

/** Na tej wysokości nad podsypką jadą koła */
export const RAIL_LEVEL = RAIL_TOP

type Way = readonly [Dir | null, Dir]

/** Gdzie trafiają bryły: na ziemi do wspólnej siatki kawałka, a w tunelu do siatki z wypieczonym światłem */
export interface Pen {
  s: Shape
  put(shape: Shape, x: number, y: number, z: number, turn?: number, scale?: number): void
  /** Słup albo znak o promieniu `r` stanął w tym miejscu */
  post?(x: number, z: number, r: number): void
}

/**
 * Co stoi przy torach i nie ustąpi: słupy, znaki, budki. Kto coś takiego stawia, ten wpisuje pod swoim kluczem po trzy
 * liczby: x, z i promień. Czyta to drezyna, którą zdejmuje się z szyn.
 */
export const stoi = new Map<string, readonly number[]>()
export const tracksKey = (chunk: number): string => `tory${chunk}`
export const streetsKey = (chunk: number): string => `ulice${chunk}`

const on = (pen: Pen, shape: Shape, k: Knot, side = 0, up = 0, turn = 0): void => {
  const [x, y, z] = beside(k, side, up)
  pen.put(shape, x, y, z, turnOf(k) + turn)
}
const stake = (pen: Pen, k: Knot, side: number, r: number): void => {
  const [x, , z] = beside(k, side, 0)
  pen.post?.(x, z, r)
}

// --- Nawierzchnia ---

const RAIL_LEFT = [
  [-0.026, SLEEPER_TOP],
  [-0.008, 0.087],
  [-0.008, 0.099],
  [-0.0165, 0.103],
  [-0.0165, RAIL_TOP]
] as const
const RAIL_RIGHT = [...RAIL_LEFT].reverse().map(([z, y]) => [-z, y] as const)
const RUST = ['#7b5444', '#664436', '#7d5a4a', '#a39490'] as const

/** Dwie szyny z prawdziwym profilem: zardzewiała szyjka i główka wypolerowana kołami */
export function drawRails(s: Shape, line: readonly Knot[]): void {
  for (const side of [-GAUGE, GAUGE]) {
    const move = (p: readonly (readonly [number, number])[]): [number, number][] => p.map(([z, y]) => [z + side, y])
    s.look({season: 'odsniezany', gloss: 0.12})
    sweep(s, line, move(RAIL_LEFT), (_, f) => RUST[f]!)
    sweep(s, line, move(RAIL_RIGHT), (_, f) => RUST[3 - f]!)
    s.look({season: 'czysty', gloss: 0.95})
    sweep(
      s,
      line,
      move([
        [-0.0165, RAIL_TOP],
        [0.0165, RAIL_TOP]
      ]),
      '#e6ebf1'
    )
  }
  s.look()
}

const near = (v: number): number => Math.round(v * 64)
/** Ten sam punkt świata zawsze losuje tak samo, więc skarpy sąsiednich pól schodzą się bez szpary */
const rough = (x: number, z: number, salt: number): number => (hash(near(x), near(z), salt) & 255) / 255 - 0.5

const BALLAST = ['#a49b92', '#ada49a', '#9c938b', '#a89e93'] as const
const SHOULDER = ['#968d85', '#a09789', '#8c847d', '#9b9188'] as const
const EARTH = ['#8d8a55', '#97925a', '#86854f'] as const

/** Ława tłucznia z nierówną skarpą, a pod nią nasyp sięgający do ziemi */
export function drawBed(s: Shape, line: readonly Knot[], depth: number, lift = 0): void {
  const knots = cut(line, Math.max(line.length > 4 ? 6 : 1, Math.round(lengthOf(line) / 0.25)))
  const top = BED + lift
  const edge = (k: Knot, side: number): {in: Vec; out: Vec; low: Vec} => {
    const [x, , z] = beside(k, side * 0.43, 0)
    const j = rough(x, z, 3)
    const i = rough(z, x, 4)
    return {
      in: beside(k, side * (0.31 + j * 0.05), top - 0.002 + i * 0.012),
      out: beside(k, side * (0.435 + i * 0.05), -0.03 + j * 0.02),
      low: beside(k, side * (0.45 + depth * 0.42), -depth)
    }
  }
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1]!
    const b = knots[i]!
    const h = hash(near((a.x + b.x) / 2), near((a.z + b.z) / 2), 8)
    const [al, ar, bl, br] = [edge(a, -1), edge(a, 1), edge(b, -1), edge(b, 1)]
    s.look({season: 'odsniezany'})
    const c = BALLAST[h & 3]!
    s.tri(al.in, ar.in, br.in, c).tri(al.in, br.in, bl.in, shade(c, 1.03))
    // Między szynami ciemniej od smaru
    s.quad(
      beside(a, -0.1, top + 0.004),
      beside(a, 0.1, top + 0.004),
      beside(b, 0.1, top + 0.004),
      beside(b, -0.1, top + 0.004),
      shade(c, 0.86)
    )
    s.look({season: 'zwykly'})
    const e = SHOULDER[(h >>> 3) & 3]!
    s.tri(ar.in, ar.out, br.out, e).tri(ar.in, br.out, br.in, shade(e, 1.06))
    s.tri(bl.in, bl.out, al.out, SHOULDER[(h >>> 5) & 3]!).tri(bl.in, al.out, al.in, shade(e, 0.95))
    s.look({season: 'trawa'})
    const g = EARTH[(h >>> 7) % 3]!
    s.quad(ar.out, ar.low, br.low, br.out, g).quad(bl.out, bl.low, al.low, al.out, g)
  }
  s.look()
}

/** Kamyki, podkłady, chwasty i plamy smaru na gotowej ławie */
export function drawSleepers(pen: Pen, line: readonly Knot[], main: boolean, seed: number, taken: Knot[] = [], stones = true): void {
  const first = !taken.length
  const mine: Knot[] = []
  for (const k of evenly(line, main ? 0.2 : 0.172)) {
    // Na rozjeździe podkład drugiego toru nie wchodzi w podkład pierwszego
    if (!first && taken.some(o => Math.hypot(o.x - k.x, o.z - k.z) < 0.1)) continue
    mine.push(k)
    const h = hash(near(k.x), near(k.z), 5)
    on(pen, sleeper(main, h % SLEEPERS, main ? 0.5 : 0.54), k, 0, first ? 0 : -0.003)
  }
  taken.push(...mine)
  if (!stones) return
  for (const k of evenly(line, 0.25)) {
    const h = hash(near(k.x), near(k.z), 6)
    on(pen, gravel(h % GRAVELS), k, 0, first ? 0 : -0.002, h & 64 ? Math.PI : 0)
    const roll = (h >>> 8) & 255
    if (roll < (main ? 14 : 80)) on(pen, weeds((h >>> 16) % WEEDS), k, (((h >>> 20) & 15) / 15 - 0.5) * (main ? 0.9 : 0.72), 0.02, h)
    else if (roll > 238) {
      // Plama smaru: ktoś wczoraj „tylko dokręcał”
      const p = beside(k, 0.02, BED + 0.008)
      const r = 0.05 + ((h >>> 20) & 15) / 300
      pen.s.look({gloss: 0.7, season: 'odsniezany'})
      for (let i = 1; i < 5; i++) {
        const at = (n: number): Vec => [
          p[0] + Math.cos((n / 6) * Math.PI * 2) * r * (n % 2 ? 1.2 : 0.8),
          p[1],
          p[2] - Math.sin((n / 6) * Math.PI * 2) * r
        ]
        pen.s.tri(at(0), at(i), at(i + 1), '#3f3a3c')
      }
      pen.s.look()
    }
  }
  if (!main && seed % 3 === 0) on(pen, joint(), knotAt(line, lengthOf(line) / 2))
}

/** Koryto kablowe z betonowych pokryw; gdzieniegdzie jednej brakuje i widać kable */
function drawCables(s: Shape, line: readonly Knot[], side: number, seed: number): void {
  const knots = cut(line, 6)
  s.look({season: 'odsniezany'})
  for (let i = 1; i < knots.length; i++) {
    const open = hash(seed, i, 77) % 23 === 0
    const pair = [knots[i - 1]!, knots[i]!]
    if (open) {
      sweep(
        s,
        pair,
        [
          [side - 0.03, 0.02],
          [side + 0.03, 0.02]
        ],
        '#3a3d45'
      )
      for (const [z, c] of [
        [-0.014, '#d8322a'],
        [0.012, '#2f78b7']
      ] as const)
        stick(s, beside(pair[0]!, side + z, 0.03), beside(pair[1]!, side + z * 0.4, 0.034), 0.009, c)
      continue
    }
    const c = i % 2 ? '#bdb6aa' : '#b2ab9f'
    sweep(
      s,
      pair,
      [
        [side - 0.038, -0.03],
        [side - 0.034, 0.045],
        [side + 0.034, 0.045],
        [side + 0.038, -0.03]
      ],
      (_, f) => (f === 1 ? c : shade(c, 0.82))
    )
  }
  s.look()
}

/** Tor w ulicy: płyty równo z główką szyny, żeby auto miało po czym przejechać */
function drawSlabs(s: Shape, line: readonly Knot[], street: 'przejazd' | 'tramwaj', lift: number, from: number, to: number): void {
  const n = Math.max(2, Math.round((to - from) / (street === 'przejazd' ? 0.2 : 0.25)))
  const knots = cut(line, n, from, to)
  const base = street === 'przejazd' ? '#66646d' : '#a39d95'
  const color = (i: number, f: number): string =>
    shade(base, (hash(near(knots[i]!.x), near(knots[i]!.z), f) % 5) * 0.02 + 0.95 - (i % 2) * 0.03)
  const top = RAIL_TOP - 0.013 + lift
  s.look({season: 'odsniezany'})
  sweep(
    s,
    knots,
    [
      [-GAUGE + 0.045, top],
      [GAUGE - 0.045, top]
    ],
    (i, f) => color(i, f)
  )
  const wide = street === 'przejazd' ? 0.4 : 0.36
  for (const k of [-1, 1]) {
    const edge: [number, number][] = [
      [k * (GAUGE + 0.018), top],
      [k * 0.27, top],
      [k * wide, 0.02]
    ]
    sweep(s, knots, k > 0 ? edge : edge.reverse(), (i, f) => shade(color(i, f + 3), (k > 0 ? f : 1 - f) ? 0.9 : 1))
    // Rowek na obrzeże koła
    sweep(
      s,
      knots,
      [
        [k * (GAUGE - 0.032) - 0.0135, top - 0.022],
        [k * (GAUGE - 0.032) + 0.0135, top - 0.022]
      ],
      '#2b2c33'
    )
  }
  s.look({season: 'czysty', gloss: 0.95})
  for (const side of [-GAUGE, GAUGE])
    sweep(
      s,
      knots,
      [
        [side - 0.018, RAIL_TOP + lift - 0.02],
        [side - 0.016, RAIL_TOP + lift],
        [side + 0.016, RAIL_TOP + lift],
        [side + 0.018, RAIL_TOP + lift - 0.02]
      ],
      '#e6ebf1'
    )
  s.look()
}

/** Zielone torowisko: trawnik między szynami i niski krawężnik. W alei jest węższe, żeby także na łuku zmieściło się między jezdniami. */
function drawLawn(pen: Pen, line: readonly Knot[], depth: number, lift: number, aleja: boolean): void {
  const {s} = pen
  const knots = cut(line, line.length > 4 ? 6 : 4)
  const green = ['#7fae48', '#89b64f', '#76a543', '#83b04b']
  const wezej = aleja ? 0.1 : 0
  const pick = (i: number, f: number): string => {
    const {x, z} = knots[i]!
    return murawa(green[hash(near(x + f), near(z), 2) & 3]!, Math.floor(x), Math.floor(z))
  }
  s.look({season: 'trawa'})
  sweep(
    s,
    knots,
    [
      [-GAUGE + 0.03, 0.09 + lift],
      [0, 0.1 + lift],
      [GAUGE - 0.03, 0.09 + lift]
    ],
    pick
  )
  for (const k of [-1, 1]) {
    const side: [number, number][] = [
      [k * (GAUGE + 0.03), 0.09 + lift],
      [k * (0.35 - wezej), 0.082 + lift]
    ]
    sweep(s, knots, k > 0 ? side : side.reverse(), (i, f) => pick(i, f + 5))
  }
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1]) {
    const kerb: [number, number][] = [
      [0.35 - wezej, 0.1],
      [0.4 - wezej, 0.1],
      [0.415 - wezej, -0.05],
      [0.44 - wezej + depth * 0.2, -depth]
    ]
    const side = kerb.map(([z, y]): [number, number] => [z * k, y + (y > 0 ? lift : 0)])
    sweep(s, knots, k > 0 ? side : side.reverse(), (i, f) => shade(i % 2 ? '#c9c3b6' : '#bfb9ac', (k > 0 ? f : 2 - f) ? 0.84 : 1))
  }
  s.look({season: 'czysty', gloss: 0.95})
  for (const side of [-GAUGE, GAUGE])
    sweep(
      s,
      knots,
      [
        [side - 0.018, 0.08 + lift],
        [side - 0.016, RAIL_TOP + lift],
        [side + 0.016, RAIL_TOP + lift],
        [side + 0.018, 0.08 + lift]
      ],
      (_, f) => (f === 1 ? '#e6ebf1' : '#7b5a4c')
    )
  s.look()
  for (const k of evenly(line, 0.34)) {
    const h = hash(near(k.x), near(k.z), 12)
    if (h % 3 === 0) on(pen, weeds((h >>> 4) % WEEDS), k, (((h >>> 9) & 15) / 15 - 0.5) * 0.6, 0.085, h)
  }
}

// --- Rozjazdy ---

/** Kierunki, w których z jednego toru robią się dwa */
const forks = (all: readonly Way[]): Dir[] =>
  [0, 1, 2, 3, 4, 5, 6, 7].filter(d => all.filter(([a, b]) => a !== null && (a === d || b === d)).length > 1) as Dir[]

const distanceTo = (lines: readonly (readonly Knot[])[], x: number, z: number): number =>
  Math.min(...lines.flatMap(l => l.map(k => Math.hypot(k.x - x, k.z - z))))

function drawFork(pen: Pen, x: number, y: number, all: readonly Way[], lines: readonly (readonly Knot[])[], d: Dir): void {
  const l = Math.hypot(DX[d], DY[d])
  const ux = DX[d] / l
  const uz = DY[d] / l
  const level = levelOf(x, y)
  const fine = lines.map(line => cut(line, 10))
  // Zwrotnik staje tam, gdzie jest najwięcej miejsca
  let best: {far: number; side: number} | null = null
  const at = 0.3
  const place = (side: number): [number, number] => [x + 0.5 + ux * at - uz * side, y + 0.5 + uz * at + ux * side]
  for (const side of [-0.42, 0.42]) {
    const [px, pz] = place(side)
    if (world.road(Math.floor(px), Math.floor(pz)) || world.occupied(Math.floor(px), Math.floor(pz))) continue
    const far = distanceTo(fine, px, pz)
    if (far > 0.34 && (!best || far > best.far)) best = {far, side}
  }
  if (best) {
    const [px, pz] = place(best.side)
    // Model patrzy na tor w stronę -Z
    pen.put(pointLever(hash(x, y, d) & 1), px, level, pz, Math.atan2(-uz * best.side, ux * best.side))
  }
  // Kierownice przy krzyżownicy: tam, gdzie osie torów odsunęły się na szerokość rozstawu
  const pair = all.flatMap(([a, b], i) => (a === d || b === d ? [a === d ? fine[i]! : [...fine[i]!].reverse()] : []))
  const [one, two] = pair
  if (!one || !two) return
  const i = one.findIndex((k, n) => n && Math.hypot(k.x - two[n]!.x, k.z - two[n]!.z) > 0.2)
  if (i < 1 || i > 9) return
  for (const line of [one, two]) {
    const other = line === one ? two : one
    const k = line[i]!
    const away = (other[i]!.x - k.x) * k.nx + (other[i]!.z - k.z) * k.nz > 0 ? -1 : 1
    const rail = away * (GAUGE - 0.045)
    pen.s.look({season: 'odsniezany', gloss: 0.5})
    sweep(
      pen.s,
      line.slice(i - 1, i + 2),
      [
        [rail - 0.009, SLEEPER_TOP],
        [rail - 0.007, RAIL_TOP + 0.004],
        [rail + 0.007, RAIL_TOP + 0.004],
        [rail + 0.009, SLEEPER_TOP]
      ],
      (_, f) => (f === 1 ? '#aab1bb' : '#6f5146')
    )
    pen.s.look()
  }
}

// --- Druty ---

/** Druty trzymają się jednej strony świata, dzięki temu nie przeskakują przez tor na każdym łuku */
const sideFor = (dx: number, dz: number): number => (-dz * -0.383 + dx * -0.924 > 0 ? 1 : -1)

interface Platform {
  x: number
  y: number
  side: Dir
}

/** Pola toru, przy których z danej strony jest peron */
function platforms(c: ClientChunk): Platform[] {
  const out: Platform[] = []
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (const s of world.stations.values()) {
    if (s.layer === 'bus' || s.x < x0 - 9 || s.y < y0 - 9 || s.x > x0 + CHUNK + 9 || s.y > y0 + CHUNK + 9) continue
    const twin = naPrzeciw(world, s)
    // Słup przy samym końcu peronu też by komuś przeszkadzał
    const zZapasem = {long: stopTypeOf(s).long + 2 * stepLength(s.axis)}
    for (const p of polaDrugiego(s, s, zZapasem)) out.push({...p, side: s.side})
    if (twin) for (const p of polaDrugiego(s, twin, zZapasem)) out.push({...p, side: opposite(s.side)})
  }
  return out
}

const sideDir = (k: Knot, side: number): Dir =>
  ((((Math.round((Math.atan2(k.nz * side, k.nx * side) * 4) / Math.PI) + 2) % 8) + 8) % 8) as Dir

/** Most pod torem: `belki` nie trzymają kamyków, a `krata` nad głową sama trzyma druty */
type Deck = 'plyta' | 'belki' | 'krata'
const deckOf = (x: number, y: number): Deck | null => {
  if (!isWater(world.kind(x, y))) return null
  const id = world.bridge(x, y)?.type.id
  return id === 'kratownica' ? 'krata' : id === 'kozlowy' || id === 'fort' ? 'belki' : 'plyta'
}

/** Słup przebiłby jezdnię albo wiadukt nad torem */
const podEstakada = (x: number, y: number): boolean => world.spis.nad(x, y) < Infinity || world.wiadukt(x, y) !== undefined

/** Czy na tym polu stoi słup: na prostej co drugie, na łuku zawsze */
function hasPost(x: number, y: number, mask: number): boolean {
  if (podEstakada(x, y)) return false
  // Tam, gdzie tramwaj przecina kolej, obok jednego toru leży zawsze drugi
  if (world.naZiemi('tram', x, y) && railAt(x, y)) return false
  if (mask && world.naZiemi('tram', x, y) === mask && world.road(x, y) && ulica(x, y) !== 'wydzielone') return wisiNadUlica(x, y, mask)
  if (isRock(world.kind(x, y)) || (world.road(x, y) && !isWater(world.kind(x, y)) && !world.naZiemi('tram', x, y))) return false
  // Pod torem przechodzi taśma i dokładnie tu ma wylot przepustu
  if (world.tasma(x, y)) return false
  const dirs = dirsOf(mask)
  // W alei zwrotnica zabiera słupowi całe miejsce między torami
  if (dirs.length !== 2) return dirs.length === 1 || (dirs.length > 2 && !(world.road(x, y) && odOsi(world, x, y) !== null))
  const [a, b] = dirs as [Dir, Dir]
  if (opposite(a) !== b) return true
  return ((a === 0 ? y : x) & 1) === 0
}

/** Jak wysoko wisi drut między słupami: 1 przy słupie, 0 w dołku; `u` to odległość od środka tego pola */
const sag = (here: boolean, there: boolean, u: number): number =>
  here && there ? 1 - u * (1 - u) * 0.8 : here ? (1 - u) ** 2 : there ? u ** 2 : 0

interface Post {
  x: number
  y: number
  way: Way
  line: readonly Knot[]
  mask: number
  maskAt: (x: number, y: number) => number
  /** Na zwrotnicy tramwajowej jazda, która ma pełną trakcję; pozostałe tylko się do niej podwieszają */
  glowna?: Way
}

/** Punkty drutu przez pole razem z wysokością zwisu */
function hanging(p: Post): {k: Knot; t: number; f: number}[] {
  const [a, b] = p.way
  const here = hasPost(p.x, p.y, p.mask)
  const there = (d: Dir | null): boolean => {
    if (d === null) return here
    const [nx, ny] = [p.x + DX[d], p.y + DY[d]]
    return hasPost(nx, ny, p.maskAt(nx, ny))
  }
  const [before, after] = [there(a), there(b)]
  const n = p.line.length > 4 ? 6 : 4
  const l = lengthOf(p.line)
  return Array.from({length: n + 1}, (_, i) => {
    const t = i / n
    const f = a === null ? sag(here, after, t / 2) : t < 0.5 ? sag(here, before, 0.5 - t) : sag(here, after, t - 0.5)
    return {k: knotAt(p.line, l * t), t, f}
  })
}

const WIRE = '#2e3138'

const high = (f: number): number => CARRIER.low + (CARRIER.high - CARRIER.low) * f
const railAt = (x: number, y: number): number => world.naZiemi('rail', x, y)

/** Trakcja: drut jezdny prosty jak po sznurku, nad nim lina nośna ze zwisem i wieszaki */
function drawWire(pen: Pen, p: Post, deck: Deck | null, platform: readonly Platform[], tram: boolean, post = true): void {
  const {s} = pen
  const inside = isRock(world.kind(p.x, p.y))
  s.look({season: 'czysty'})
  const ends = p.line.length > 4 ? cut(p.line, 6) : [p.line[0]!, p.line.at(-1)!]
  for (let i = 1; i < ends.length; i++) stick(s, beside(ends[i - 1]!, 0, WIRE_LEVEL), beside(ends[i]!, 0, WIRE_LEVEL), 0.0065, WIRE)
  if (inside) {
    s.look()
    return
  }
  const wire = hanging(p)
  if (p.glowna) {
    // Lina nośna każdej jazdy z osobna zrobiłaby nad rozjazdem kłębek
    for (const [d, w] of [[p.way[0], wire[0]!] as const, [p.way[1], wire.at(-1)!] as const])
      if (d !== null && !p.glowna.includes(d))
        stick(s, beside(w.k, 0, high(w.f)), beside(knotAt(p.line, lengthOf(p.line) / 2), 0, WIRE_LEVEL), 0.0055, WIRE)
    s.look()
    return
  }
  // Przy portalu lina kończy się na murze, a nie wbija w skałę
  for (let i = 1; i < wire.length; i++)
    stick(s, beside(wire[i - 1]!.k, 0, high(wire[i - 1]!.f)), beside(wire[i]!.k, 0, high(wire[i]!.f)), 0.0055, WIRE)
  for (const w of wire)
    if (w.t > 0.1 && w.t < 0.9 && w.t !== 0.5) stick(s, beside(w.k, 0, WIRE_LEVEL), beside(w.k, 0, high(w.f)), 0.003, WIRE)
  s.look()
  if (!post || !hasPost(p.x, p.y, p.mask)) return
  const k = knotAt(p.line, p.way[0] === null ? 0.04 : lengthOf(p.line) / 2)
  if (deck === 'krata' || (tram && world.roofed(p.x, p.y))) {
    // Kratownica i dach same trzymają druty
    s.look({season: 'czysty'})
    stick(s, beside(k, 0, CARRIER.high), beside(k, 0, 1.4), 0.008, '#7d8794')
    stick(s, beside(k, 0, WIRE_LEVEL), beside(k, 0.06, 1.4), 0.006, '#7d8794')
    s.look()
    return
  }
  const [a, b] = p.way
  const straight = a !== null && opposite(a) === b
  const free = (side: number): boolean => {
    const d = sideDir(k, side)
    if (platform.some(o => o.x === p.x && o.y === p.y && o.side === d)) return false
    // Na łuku alei tor zbliża się do pasów i z jednej strony słup stałby już w jezdni
    const [mx, , mz] = beside(k, side * 0.43, 0)
    return !tram || (odOsi(world, p.x, p.y, mx, mz) ?? 0) < 0.5
  }
  if (straight && !isDiagonal(b) && !tram && !deck) {
    // Równoległe tory pod drutem dostają wspólną bramkę; stawia ją skrajny
    const twin = (i: number): boolean => {
      const [nx, ny] = [p.x + Math.round(k.nx) * i, p.y + Math.round(k.nz) * i]
      return (world.wire(nx, ny) & 1) !== 0 && railAt(nx, ny) === p.mask && hasPost(nx, ny, p.mask) && levelOf(nx, ny) === levelOf(p.x, p.y)
    }
    if (twin(1)) return
    let n = 1
    while (n < 5 && twin(-n)) n++
    if (n > 1) {
      on(pen, gantry(n, 1), k)
      for (const at of [MAST_SIDE, 1 - n - MAST_SIDE]) stake(pen, k, at, 0.07)
      return
    }
  }
  // W alei z dwoma torami słupy obu stoją między nimi, z dala od aut
  const doDrugiego = tram
    ? [1, -1].find(i => {
        const [mx, , mz] = beside(k, i, 0)
        return (odOsi(world, p.x, p.y, mx, mz) ?? 1) < 0.5
      })
    : undefined
  const want = doDrugiego ?? sideFor(DX[b], DY[b])
  const side = free(want) ? want : free(-want) ? -want : 0
  if (!side) return
  const [px, , pz] = beside(k, side * 0.43, 0)
  if (tram && railAt(Math.floor(px), Math.floor(pz))) return
  // W alei torowisko leży na polu drogi, ale słup ma gdzie stanąć
  if (!deck && !tram && world.road(Math.floor(px), Math.floor(pz)) && world.road(p.x, p.y)) return
  const h = hash(p.x >> 4, p.y >> 4, 23)
  const kind = tram ? 3 : deck ? 2 : h % 3
  on(pen, mast(kind, !tram && hash(p.x, p.y, 51) % 7 === 0, true, false), k, 0, 0, side > 0 ? 0 : Math.PI)
  stake(pen, k, side * MAST_SIDE, 0.07)
}

/** Linia telegraficzna wzdłuż torów bez trakcji */
function drawTelegraph(pen: Pen, p: Post, platform: readonly Platform[]): void {
  // Pod estakadą kabel idzie w ziemi
  if (podEstakada(p.x, p.y)) return
  const {s} = pen
  const [a, b] = p.way
  const from = a === null ? sideFor(DX[b], DY[b]) : sideFor(-DX[a], -DY[a])
  const to = sideFor(DX[b], DY[b])
  const rock = (d: Dir | null): boolean =>
    d !== null && (isRock(world.kind(p.x + DX[d], p.y + DY[d])) || podEstakada(p.x + DX[d], p.y + DY[d]))
  const stop = rock(a) || rock(b)
  const here = hasPost(p.x, p.y, p.mask) || stop
  const wires = hanging(p)
  s.look({season: 'czysty'})
  for (let i = 1; i < wires.length; i++) {
    const [u, v] = [wires[i - 1]!, wires[i]!]
    // W tunelu telegrafu nie ma: linia kończy się na ostatnim słupie
    if ((rock(a) && v.t <= 0.5) || (rock(b) && u.t >= 0.5)) continue
    for (const [z, y] of POLE_WIRES) {
      const at = (w: (typeof wires)[number]): Vec =>
        beside(w.k, (from + (to - from) * w.t) * POLE_SIDE + z, y - (1 - w.f) * 0.13 - (z > 0 ? 0.008 : 0) * (1 - w.f))
      stick(s, at(u), at(v), 0.0042, WIRE)
    }
  }
  s.look()
  if (!here || from !== to || a === null) return
  const k = knotAt(p.line, lengthOf(p.line) / 2)
  if (isWater(world.kind(p.x, p.y))) {
    stake(pen, k, from * POLE_SIDE, 0.03)
    // Na moście druty wiszą na stalowym wsporniku przykręconym do pomostu
    const side = from * POLE_SIDE
    const tops = POLE_WIRES.map(([, up]) => up)
    s.look({season: 'czysty'})
    stick(s, beside(k, side * 0.72, -0.08), beside(k, side, 0.12), 0.014, '#6d7684')
    stick(s, beside(k, side, 0.08), beside(k, side, Math.max(...tops) + 0.06), 0.012, '#6d7684')
    for (const [z, up] of POLE_WIRES) {
      stick(s, beside(k, side, up - 0.035), beside(k, side + z, up - 0.035), 0.008, '#6d7684')
      const [px, py, pz] = beside(k, side + z, up - 0.035)
      s.cylinder(px, py, pz, 0.013, 0.035, '#e8efe9', {sides: 5})
    }
    s.look()
    return
  }
  const d = sideDir(k, from)
  if (platform.some(o => o.x === p.x && o.y === p.y && o.side === d)) return
  const h = hash(p.x, p.y, 61)
  const variant = h % 5 === 0 ? 4 + ((h >>> 4) & 1) : h % 4
  on(pen, telegraphPole(variant % POLES), k, from * POLE_SIDE, 0, from > 0 ? 0 : Math.PI)
  stake(pen, k, from * POLE_SIDE, 0.04)
}

// --- Znaki przy torze ---

function drawSigns(pen: Pen, x: number, y: number, mask: number, line: readonly Knot[], platform: readonly Platform[]): void {
  const dirs = dirsOf(mask)
  if (dirs.length !== 2 || opposite(dirs[0]!) !== dirs[1] || world.tasma(x, y)) return
  const [a, b] = dirs as [Dir, Dir]
  const k = knotAt(line, lengthOf(line) / 2)
  if (platform.some(o => Math.abs(o.x - x) + Math.abs(o.y - y) < 1)) return
  // Druty i słupy mają swoją stronę, a znaki stoją po przeciwnej
  const side = -sideFor(DX[b], DY[b]) * 0.47
  const h = hash(x, y, 91)
  const way = a === 0 ? y : x
  const put = (sign: Shape, turn = 0): void => {
    on(pen, sign, k, side, 0, turn)
    stake(pen, k, side, 0.06)
  }
  if (way % 10 === 0) {
    put(milestone(Math.abs(Math.round(way / 10)) % 100))
    return
  }
  for (const d of [a, b]) {
    const face = d === b ? Math.PI : 0
    for (let i = 1; i <= 3; i++) {
      const [nx, ny] = [x + DX[d] * i, y + DY[d] * i]
      const crossing = world.road(nx, ny) !== 0 && railAt(nx, ny) !== 0
      if (crossing) {
        if (i === 3) put(trackSign('gwizdz'), face)
        return
      }
      if (i === 2 && platform.some(o => o.x === nx && o.y === ny) && !platform.some(o => o.x === x + DX[d] && o.y === y + DY[d])) {
        put(trackSign('stoj'), face)
        return
      }
    }
  }
  if (h % 41 === 0) put(trackSign(h & 64 ? 'zwolnij' : 'teren'), h & 128 ? Math.PI : 0)
}

// --- Pole ---

/** Jak głęboko musi sięgać nasyp, żeby na wzgórzu nie wisiał nad stokiem */
const depthAt = (x: number, y: number): number =>
  Math.max(
    0.3,
    levelOf(x, y) - Math.min(world.corner(x, y), world.corner(x + 1, y), world.corner(x, y + 1), world.corner(x + 1, y + 1)) + 0.1
  )

/** Tor ślepy kończy się w środku pola, a kozioł potrzebuje jeszcze kawałka szyn za sobą */
const stub = (line: readonly Knot[]): Knot[] => cut(line, 1, -0.36)

/** Sam tor, bez ziemi, słupów i drutów: tunel rysuje go u siebie */
export function drawTrack(pen: Pen, x: number, y: number, mask: number, main: boolean, stones: boolean): Knot[][] {
  const all = ways(mask)
  const lines = all.map(([a, b]) => {
    const line = centreLine(x, y, a, b, zPola(x, y))
    return a === null && all.length === 1 ? stub(line) : line
  })
  const taken: Knot[] = []
  for (const [i, line] of lines.entries()) {
    drawSleepers(pen, line, main, hash(x, y, i), taken, stones)
    drawRails(pen.s, line)
  }
  for (const d of forks(all)) drawFork(pen, x, y, all, lines, d)
  if (all.length === 1 && all[0]![0] === null) on(pen, buffer(false), knotAt(lines[0]!, 0.18))
  return lines
}

/** Od którego do którego miejsca tor na przejeździe leży w płytach. Pod szeroką drogą na całym polu, aż po jej krawędź. */
function podJezdnia(x: number, y: number, d: Dir, l: number): [number, number] {
  const bok = wPoprzek(world, x, y)
  if (!bok) {
    const half = isDiagonal(d) ? 0.6 : 0.42
    return [Math.max(0, l / 2 - half), Math.min(l, l / 2 + half)]
  }
  const r = turn(bok.dir, 2)
  // Tyle tor przesuwa się w prawo drogi na każde pole swojej długości
  const wbok = UX[d]! * UX[r]! + UY[d]! * UY[r]!
  const brzeg = bok.przekroj.half + 0.12
  const ends = [-brzeg, brzeg].map(o => l / 2 + (o - bok.os) / wbok).toSorted((a, b) => a - b)
  return [Math.min(l, Math.max(0, ends[0]!)), Math.max(0, Math.min(l, ends[1]!))]
}

function drawRail(pen: Pen, x: number, y: number, mask: number, wire: boolean, platform: readonly Platform[]): void {
  const {s} = pen
  const all = ways(mask)
  const deck = deckOf(x, y)
  const crossing = world.road(x, y) !== 0
  const lines = all.map(([a, b]) => centreLine(x, y, a, b, zPola(x, y)))
  if (crossing && !isCrossing(mask, world.road(x, y))) {
    // Na moście i na wjeździe na niego szyny leżą w jezdni jak tramwajowe
    for (const line of lines) drawSlabs(s, line, 'tramwaj', 0, 0, lengthOf(line))
  } else if (crossing) {
    for (const [i, line] of lines.entries()) {
      const l = lengthOf(line)
      const [p0, p1] = podJezdnia(x, y, all[i]![1], l)
      drawSlabs(s, line, 'przejazd', 0, p0, p1)
      for (const [from, to] of [
        [0, p0],
        [p1, l]
      ] as const) {
        if (to - from < 0.03) continue
        const end = cut(line, 1, from, to)
        drawBed(s, end, 0.3)
        drawRails(s, end)
      }
    }
  } else {
    if (!deck)
      for (const [i, line] of lines.entries())
        drawBed(s, line.length < 4 && all[i]![0] === null ? stub(line) : line, depthAt(x, y), -i * 0.003)
    drawTrack(pen, x, y, mask, wire, !deck || deck === 'plyta')
    if (wire && !deck && all.length === 1) drawCables(s, lines[0]!, -sideFor(DX[all[0]![1]], DY[all[0]![1]]) * 0.375, hash(x, y))
  }
  all.forEach((way, i) => {
    const post: Post = {x, y, way, line: lines[i]!, mask, maskAt: railAt}
    if (wire) drawWire(pen, post, deck, platform, false, i === 0)
    else if (i === 0) drawTelegraph(pen, post, platform)
  })
  if (!crossing && !deck && all.length === 1) drawSigns(pen, x, y, mask, lines[0]!, platform)
}

function drawTram(pen: Pen, x: number, y: number, mask: number, platform: readonly Platform[]): void {
  const {s} = pen
  const street = ulica(x, y) !== 'wydzielone'
  const deck = deckOf(x, y)
  const all = ways(mask)
  const bed = world.road(x, y) ? 0 : world.surface(x, y)
  const kostka = street && roadType(world.surface(x, y)).key !== 'asfalt'
  const taken: Knot[] = []
  for (const [i, way] of all.entries()) {
    const [a, b] = way
    const ground = centreLine(x, y, a, b, zPola(x, y))
    const line = obnizona(ground, x, y, a, b)
    const lift = -i * 0.0015
    if (street) for (const [part, bruk] of brukRonda(ground, x, y) ?? [[ground, kostka] as const]) szynyWJezdni(s, part, bruk, lift)
    else if (bed && !deck) {
      const long = all.length === 1 && a === null ? stub(line) : line
      if (bed === 1) drawSlabs(s, long, 'tramwaj', lift, 0, lengthOf(long))
      else {
        drawBed(s, long, depthAt(x, y), lift * 2)
        drawSleepers(pen, line, true, hash(x, y, i), taken)
        drawRails(s, long)
      }
    } else if (deck) {
      drawSleepers(pen, line, true, hash(x, y, i))
      drawRails(s, line)
    } else if (pasyPrzezTory(x, y)) {
      const [l, [from, to]] = [lengthOf(line), PRZERWA]
      drawLawn(pen, cut(line, 2, 0, from * l), depthAt(x, y), lift, true)
      drawSlabs(s, line, 'przejazd', lift, from * l, to * l)
      drawLawn(pen, cut(line, 2, to * l, l), depthAt(x, y), lift, true)
    } else drawLawn(pen, all.length === 1 && a === null ? stub(line) : line, depthAt(x, y), lift, odOsi(world, x, y) !== null)
    if (all.length === 1 && a === null && !street) on(pen, buffer(true), knotAt(line, 0))
    const hang = i === 0 && street && wisiNadUlica(x, y, mask)
    const glowna = i > 0 ? all[0] : undefined
    drawWire(
      pen,
      {x, y, way, line, mask, glowna, maskAt: (px, py) => world.naZiemi('tram', px, py)},
      deck,
      platform,
      true,
      i === 0 && !street
    )
    if (hang) zawies(pen, x, y, line)
  }
  if (street && all.length > 1)
    for (const d of forks(all)) {
      const [a, b] = all.find(w => w[0] === d || w[1] === d)!
      zwrotnicaWBruku(s, centreLine(x, y, a, b, levelOf), b === d)
    }
}

/** Tory, mosty, tunele i druty kawałka */
export function* tracksLayer(c: ClientChunk): NaRaty<Built> {
  const batch = new Batch()
  const flat = new Shape()
  const lamps: Lamp[] = []
  const posts: number[] = []
  const pen: Pen = {
    s: flat,
    put: (shape, x, y, z, turn, scale) => batch.add(shape, x, y, z, turn, scale),
    post: (x, z, r) => posts.push(x, z, r)
  }
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  const platform = platforms(c)
  let busy = false
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const road = c.road[i]!
    if (!c.rail[i] && !c.tram[i] && !road) continue
    const x = x0 + (i % CHUNK)
    const y = y0 + Math.floor(i / CHUNK)
    const [rail, tram] = [world.naZiemi('rail', x, y), world.naZiemi('tram', x, y)]
    const kind = c.kind[i] as Terrain
    if (!rail && !tram) {
      // Sama droga ma tu tylko portal; jezdnię kładzie streets.ts
      if (!isRock(kind) && portalsAt(pen, lamps, x, y, road)) busy = true
      continue
    }
    yield
    busy = true
    // Wnętrze góry buduje tunnel.ts, a tutaj zostaje tylko to, co widać z zewnątrz
    if (isRock(kind)) continue
    if (rail) drawRail(pen, x, y, rail, (c.wire[i]! & 1) !== 0, platform)
    if (tram) drawTram(pen, x, y, tram, platform)
    portalsAt(pen, lamps, x, y, rail | tram | road)
  }
  for (const w of world.wiadukty.all.values()) {
    if (domWiaduktu(w) !== c.key) continue
    busy = true
    yield
    rysujWiadukt(pen, w)
  }
  const wnetrza = tunnelsOf(c, pen, lamps)
  if (wnetrza.portale) busy = true
  const extra = wnetrza.siatki
  batch.add(flat, 0, 0, 0)
  const geometry = busy ? yield* batch.naRaty() : null
  stoi.set(tracksKey(c.key), posts)
  return {geometry, lamps, extra}
}

export const isJunction = (mask: number): boolean => countDirs(mask) > 2
export const straightThrough = (mask: number): boolean => dirsOf(mask).some(d => hasDir(mask, opposite(d)))
