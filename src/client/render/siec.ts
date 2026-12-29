import {CHUNK, countDirs, type Dir, dirsOf, DX, DY, isDiagonal, opposite, turn, turnBetween} from '../../shared/geo.ts'
import {type Brama, type Linia, type Miejsce, naLinii, type Odcinek, type Plyta, polacz} from '../../shared/pasy.ts'
import {DRUT_ULICY} from '../../shared/rail.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {podKolami} from './autobusy.ts'
import {Batch, type NaRaty} from './batch.ts'
import type {Built} from './ground.ts'
import {Shape, shade, type Vec} from './kit.ts'
import {CARRIER} from './models/rails.ts'
import {beam, stick} from './models/tools.ts'
import {SIEC} from './vehicles/autobusy.ts'

/** Sieć trolejbusowa: para drutów nad każdym pasem, którym jedzie trolejbus, a między kamienicami liny i rozety */

const DRUT = '#2e3138'
const SLUP = '#4c5a66'
const IZOLATOR = '#8f3f2c'
/** Od osi pary do każdego z dwóch drutów */
const PARA = 0.029
const MUR = 0.53
const CHODNIK = 0.47

// --- Którędy biegną druty ---

const prawo = (b: {x: number; y: number}, d: Dir): number => b.x * DX[turn(d, 2)] + b.y * DY[turn(d, 2)]
const start = (o: Odcinek): {x: number; y: number} => ({x: o.linia.p[0]!, y: o.linia.p[1]!})

/** Na szerokiej jezdni drut wisi tylko nad skrajnym prawym pasem, a pałąk sięga z sąsiedniego */
function skrajne(list: readonly Odcinek[]): Odcinek[] {
  const best = new Map<number, Odcinek>()
  for (const o of list) {
    if (o.rodzaj === 'tramwaj') continue
    const key = o.wjazd * 8 + o.wyjazd
    const was = best.get(key)
    if (!was || prawo(start(o), o.wjazd) > prawo(start(was), o.wjazd)) best.set(key, o)
  }
  return [...best.values()]
}

const obok = (x: number, y: number, d: Dir): boolean => world.siec(x + DX[d], y + DY[d])

/** Skrzyżowanie: łączą się te ulice, nad którymi druty dochodzą do niego z zewnątrz */
function rozjazdy(p: Plyta): Linia[] {
  const arms = (p.ramiona ?? []).filter(a => world.siec(a.x, a.y) || obok(a.x, a.y, a.d))
  const out: Linia[] = []
  const skrajna = (list: readonly (Brama & {rodzaj: string})[]): Brama | undefined => list.find(b => b.rodzaj !== 'tramwaj')
  for (const a of arms)
    for (const b of arms) {
      if (a === b || !p.odcinki.some(o => o.wjazd === opposite(a.d) && o.wyjazd === b.d)) continue
      const [from, to] = [skrajna(a.wloty), skrajna(b.wyloty)]
      if (from && to && Math.abs(turnBetween(from.d, to.d)) < 4) out.push(polacz(from, to))
    }
  return out
}

let znane = new WeakMap<Plyta, readonly Linia[]>()
world.on('tiles', () => (znane = new WeakMap()))
world.on('chunk', () => (znane = new WeakMap()))

/** Osie par drutów nad płytą */
export function drutyPlyty(p: Plyta): readonly Linia[] {
  let out = znane.get(p)
  if (!out) {
    out =
      p.rodzaj === 'skrzyzowanie'
        ? rozjazdy(p)
        : (p.rodzaj === 'wezel' ? p.odcinki.filter(o => o.rodzaj !== 'tramwaj') : skrajne(p.odcinki)).map(o => o.linia)
    znane.set(p, out)
  }
  return out
}

// --- Rysowanie ---

interface Punkt extends Miejsce {
  /** Wysokość jezdni */
  h: number
}

const wPunkcie = (l: Linia, s: number): Punkt => {
  const m = naLinii(l, s, {x: 0, y: 0, z: 0, angle: 0})
  return {...m, h: podKolami({x: m.x, y: m.y, angle: m.angle, ...(m.z > 0.02 && {z: m.z})})}
}
const w = (q: Punkt, side: number, up: number): Vec => [q.x - Math.sin(q.angle) * side, q.h + up, q.y + Math.cos(q.angle) * side]

function para(s: Shape, l: Linia, rowno: boolean): void {
  let skret = 0
  for (let i = 1; i < l.s.length; i++) skret += Math.abs(l.p[i * 4 + 3]! - l.p[i * 4 - 1]!)
  const n = Math.max(rowno ? 1 : 2, Math.min(24, Math.ceil(skret / 0.32) + (l.long > 2 ? Math.ceil(l.long / 1.5) : 0)))
  let last = wPunkcie(l, 0)
  for (let i = 1; i <= n; i++) {
    const next = wPunkcie(l, (l.long * i) / n)
    for (const side of [PARA, -PARA]) stick(s, w(last, side, SIEC), w(next, side, SIEC), 0.0038, DRUT)
    last = next
  }
}

/** Zwrotnica: płytka, na której para drutów rozchodzi się na dwie */
function zwrotnica(s: Shape, l: Linia, koniec: boolean): void {
  const q = wPunkcie(l, koniec ? l.long - 0.07 : 0.07)
  const [c, n] = [Math.cos(q.angle), Math.sin(q.angle)]
  for (const side of [PARA, -PARA]) {
    const [x, y, z] = w(q, side, SIEC + 0.004)
    beam(s, [x - c * 0.05, y, z - n * 0.05], [x + c * 0.05, y, z + n * 0.05], 0.022, 0.009, '#6d737e', {caps: true})
  }
  beam(s, w(q, PARA + 0.02, SIEC + 0.014), w(q, -PARA - 0.02, SIEC + 0.014), 0.012, 0.007, IZOLATOR, {caps: true})
}

function rozeta(s: Shape, at: Vec, nx: number, nz: number): void {
  for (const [r, out, color] of [
    [0.044, 0.003, '#39424e'],
    [0.026, 0.009, '#c9a24a']
  ] as const)
    for (let i = 0; i < 6; i++) {
      const p = (k: number): Vec => {
        const a = (k / 6) * Math.PI * 2
        return [at[0] - nx * out - nz * Math.cos(a) * r, at[1] + Math.sin(a) * r, at[2] - nz * out + nx * Math.cos(a) * r]
      }
      const mid: Vec = [at[0] - nx * out, at[1], at[2] - nz * out]
      s.tri(p(i), p(i + 1), mid, color).tri(p(i + 1), p(i), mid, color)
    }
}

function slup(s: Shape, x: number, h: number, z: number, tall: number): void {
  s.look({season: 'odsniezany'})
  s.cylinder(x, h - 0.3, z, 0.024, tall + 0.3, SLUP, {r2: 0.015, sides: 6})
  s.cylinder(x, h, z, 0.034, 0.12, shade(SLUP, 0.8), {r2: 0.027, sides: 6})
  s.ico(x, h + tall + 0.012, z, 0.02, '#c9ced4')
  s.look({season: 'czysty'})
}

/** Poprzeczna lina nad jezdnią albo wysięgnik ze słupa; na niej wiszą druty wszystkich pasów */
function zawies(s: Shape, p: Plyta, axis: Dir, half: number, lines: readonly Linia[]): void {
  const [cx, cz] = [p.x + p.w / 2, p.y + p.h / 2]
  const [ax, az] = [DX[axis], DY[axis]]
  const long = Math.hypot(ax, az)
  const [nx, nz] = [-az / long, ax / long]
  const h = podKolami({x: cx, y: cz, angle: Math.atan2(az, ax)})
  const up = SIEC + 0.075
  const wieszaki = lines.map(l => wPunkcie(l, l.long / 2)).map(q => (q.x - cx) * nx + (q.y - cz) * nz)
  const tram = p.w === 1 && p.h === 1 && world.tram(p.x, p.y) !== 0
  const at = (side: number, high: number): Vec => [cx + nx * side, h + high, cz + nz * side]
  s.look({season: 'czysty'})
  // Nad torowiskiem wisi już lina tramwajowa, więc trolejbus dopina się do niej
  const lina = tram ? CARRIER.high + 0.03 : up
  if (!tram) {
    const pole = (side: number): [number, number] => [Math.floor(cx + nx * side * (half + 0.5)), Math.floor(cz + nz * side * (half + 0.5))]
    const mur = (side: number): boolean => world.occupied(...pole(side))
    const wolny = (side: number): boolean => {
      const [x, y] = pole(side)
      return !world.rail(x, y) && !world.tram(x, y) && !world.road(x, y)
    }
    const oba = half > 0.6 || mur(1) || mur(-1)
    if (oba) {
      for (const side of [1, -1]) {
        const wall = mur(side)
        const end = side * (half + (wall ? MUR : CHODNIK) - 0.5)
        stick(s, at(0, up), at(end, up + 0.06), 0.004, DRUT)
        if (wall) rozeta(s, at(end, up + 0.06), nx * side, nz * side)
        else slup(s, cx + nx * end, h, cz + nz * end, up + 0.1)
      }
    } else {
      // Poza zabudową stoi jeden słup, a rura sięga nad oba pasy
      const side = wolny(1) ? 1 : -1
      const end = side * CHODNIK
      slup(s, cx + nx * end, h, cz + nz * end, up + 0.16)
      const far = -side * 0.2
      stick(s, at(end, up + 0.02), at(far, up + 0.012), 0.009, SLUP)
      stick(s, at(end, up + 0.14), at(far * 0.4, up + 0.018), 0.004, DRUT)
    }
  }
  for (const side of wieszaki) {
    beam(s, at(side - PARA - 0.012, SIEC + 0.022), at(side + PARA + 0.012, SIEC + 0.022), 0.011, 0.009, IZOLATOR, {caps: true})
    for (const k of [PARA, -PARA]) stick(s, at(side + k, SIEC + 0.022), at(side + k, SIEC), 0.0045, DRUT)
    stick(s, at(side, SIEC + 0.022), at(side, lina), 0.0035, DRUT)
  }
}

/** Prosta ulica i co drugie pole: tam wisi lina */
function podpora(p: Plyta): {axis: Dir; half: number} | null {
  if (p.rodzaj === 'prosta' && (p.w > 1 || p.h > 1)) {
    const axis: Dir = p.w > p.h ? 0 : 2
    return ((axis === 0 ? p.y : p.x) & 1) === 0 ? {axis, half: Math.max(p.w, p.h) / 2} : null
  }
  if (p.w > 1 || p.h > 1 || p.rodzaj === 'wezel') return null
  const dirs = dirsOf(world.road(p.x, p.y))
  const d = dirs[0]
  if (d === undefined || dirs.length > 2) return null
  if (dirs[1] !== undefined && dirs[1] !== opposite(d)) return null
  const even = ((d === 0 || d === 4 ? p.y : p.x) & 1) === 0
  return even || dirs.length === 1 ? {axis: d, half: isDiagonal(d) ? 0.55 : 0.5} : null
}

/** Płytę na styku kawałków mapy rysuje ten, w którym leży jej pierwsze pole z drutem */
function pierwsze(p: Plyta): [number, number] | null {
  for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) if (world.siec(x, y)) return [x, y]
  return null
}

export function* siecLayer(c: ClientChunk): NaRaty<Built> {
  const s = new Shape()
  let any = false
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    if (!(c.wire[i]! & DRUT_ULICY)) continue
    yield
    const [x, y] = [c.cx * CHUNK + (i % CHUNK), c.cy * CHUNK + Math.floor(i / CHUNK)]
    for (const p of world.mapa.na(x, y)) {
      const first = pierwsze(p)
      if (!first || first[0] !== x || first[1] !== y) continue
      const lines = drutyPlyty(p)
      if (!lines.length) continue
      any = true
      const kind = world.kind(x, y)
      const rowno = p.w === 1 && p.h === 1 && !isWater(kind) && !world.rail(x, y) && plasko(x, y)
      s.look({season: 'czysty'})
      for (const l of lines) para(s, l, rowno)
      if (p.rodzaj === 'skrzyzowanie') {
        const poczatki = new Map<string, number>()
        const kluczA = (l: Linia): string => `${l.p[0]!.toFixed(2)},${l.p[1]!.toFixed(2)}`
        const kluczB = (l: Linia): string => `>${l.p.at(-4)!.toFixed(2)},${l.p.at(-3)!.toFixed(2)}`
        for (const l of lines) for (const k of [kluczA(l), kluczB(l)]) poczatki.set(k, (poczatki.get(k) ?? 0) + 1)
        for (const l of lines) {
          for (const [k, koniec] of [
            [kluczA(l), false],
            [kluczB(l), true]
          ] as const) {
            if ((poczatki.get(k) ?? 0) < 2) continue
            zwrotnica(s, l, koniec)
            poczatki.delete(k)
          }
        }
      }
      const at = podpora(p)
      if (at && !isRock(kind) && !world.rail(x, y)) zawies(s, p, at.axis, at.half, lines)
      s.look()
    }
  }
  if (!any) return {geometry: null}
  const batch = new Batch()
  batch.add(s, 0, 0, 0)
  return {geometry: yield* batch.naRaty()}
}

/** Druty na równej ulicy to po jednym odcinku na pole */
function plasko(x: number, y: number): boolean {
  if (countDirs(world.road(x, y)) !== 2) return false
  const here = world.level(x, y)
  return dirsOf(world.road(x, y)).every(d => Math.abs(world.level(x + DX[d], y + DY[d]) - here) < 0.005)
}
