import type {Vec} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import {type Frame, frame} from './parts.ts'

export type Point = readonly [number, number]
/** Przekrój prawej połowy pudła od dołu do osi dachu: [z, y] */
export type Profile = readonly Point[]

/** Pierścień czoła; każda tablica ma tyle liczb, ile poziomów przekroju */
export interface Ring {
  /** Cofnięcie od najdalej wysuniętego punktu czoła */
  back: readonly number[]
  /** Ułamek szerokości pudła */
  w: number | readonly number[]
  /** O ile niżej niż na prostej części */
  drop?: readonly number[]
}

export interface Nose {
  length: number
  /** Od osi pojazdu na boki; pierwszy pierścień to sama oś */
  rings: readonly Ring[]
}

/** Poziomy przekroju, na których zmieniają się kolory */
export interface Levels {
  belt: number
  top: number
  eave: number
  edge: number
}

export interface Decal {
  lift?: number
  glow?: number
  /** Tylko jedna burta: 1 = prawa, -1 = lewa */
  only?: 1 | -1
}

export type End = 1 | -1
export type Skin = (part: 'bok' | 'czolo' | 'tyl', ring: number, band: number) => string

const LAP = 0.012
const PAINT = {gloss: 0.55, season: 'czysty'} as const
const ROOF = {gloss: 0.12, season: 'odsniezany'} as const

const wide = (ring: Ring, p: number): number => (typeof ring.w === 'number' ? ring.w : (ring.w[p] ?? 1))

/** Obcina wielokąt do pasa from <= p[axis] <= to */
function clip(poly: readonly Point[], axis: 0 | 1, from: number, to: number): Point[] {
  let out: readonly Point[] = poly
  for (const [limit, sign] of [
    [from, 1],
    [to, -1]
  ] as const) {
    const next: Point[] = []
    for (let i = 0; i < out.length; i++) {
      const a = out[i]!
      const b = out[(i + 1) % out.length]!
      const da = (a[axis] - limit) * sign
      const db = (b[axis] - limit) * sign
      if (da >= 0) next.push(a)
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db)
        next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      }
    }
    out = next
  }
  return [...out]
}

/** Czy wielokąt naprawdę wchodzi w komórkę, a nie tylko jej dotyka */
function enters(poly: readonly Point[], axis: 0 | 1, cell: number): boolean {
  let low = Infinity
  let high = -Infinity
  for (const p of poly) {
    low = Math.min(low, p[axis])
    high = Math.max(high, p[axis])
  }
  return Math.min(high, cell + 1) - Math.max(low, cell) > LAP
}

const mix = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

function normalOf(points: readonly Vec[]): Vec {
  let x = 0
  let y = 0
  let z = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!
    const b = points[(i + 1) % points.length]!
    x += (a[1] - b[1]) * (a[2] + b[2])
    y += (a[2] - b[2]) * (a[0] + b[0])
    z += (a[0] - b[0]) * (a[1] + b[1])
  }
  const l = Math.hypot(x, y, z)
  return l < 1e-7 ? [0, 0, 0] : [x / l, y / l, z / l]
}

function area(a: Vec, b: Vec, c: Vec): number {
  const ux = b[0] - a[0]
  const uy = b[1] - a[1]
  const uz = b[2] - a[2]
  const vx = c[0] - a[0]
  const vy = c[1] - a[1]
  const vz = c[2] - a[2]
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
}

/**
 * Pudło pojazdu: przekrój przeciągnięty wzdłuż osi X, z czołem na każdym końcu.
 * Cała powierzchnia ma własne współrzędne, więc okno albo pas malowania zawija się na krągłościach samo:
 * burta to [x, poziom], a czoło [pierścień od osi, poziom].
 */
export class Hull {
  /** Kolumny punktów od osi przodu, przez prawą burtę, do osi tyłu */
  readonly #columns: Vec[][] = []
  readonly #frontRing: number
  readonly #rearRing: number
  readonly #centre: Vec
  /** Początek i koniec prostej części burty */
  readonly rear: number
  readonly front: number
  readonly shape: Bryla
  readonly profile: Profile
  readonly lv: Levels

  constructor(shape: Bryla, profile: Profile, lv: Levels, x0: number, x1: number, rearNose: Nose, frontNose: Nose) {
    this.shape = shape
    this.profile = profile
    this.lv = lv
    this.front = x1 - frontNose.length
    this.rear = x0 + rearNose.length
    this.#centre = [(x0 + x1) / 2, (profile[0]![1] + profile.at(-1)![1]) / 2, 0]
    const column = (tip: number, sign: End, ring: Ring): Vec[] =>
      profile.map(([z, y], p) => [tip - sign * (ring.back[p] ?? 0), y - (ring.drop?.[p] ?? 0), z * wide(ring, p)])
    const straight = (x: number): Vec[] => profile.map(([z, y]) => [x, y, z])
    for (const ring of frontNose.rings) this.#columns.push(column(x1, 1, ring))
    this.#frontRing = this.#columns.length
    this.#columns.push(straight(this.front), straight(this.rear))
    this.#rearRing = this.#columns.length - 1
    for (const ring of [...rearNose.rings].reverse()) this.#columns.push(column(x0, -1, ring))
  }

  get bands(): number {
    return this.profile.length - 1
  }

  /** Liczba pierścieni czoła, czyli współrzędna, na której czoło przechodzi w burtę */
  rings(end: End): number {
    return end > 0 ? this.#frontRing : this.#columns.length - 1 - this.#rearRing
  }

  skin(color: Skin): void {
    const last = this.#columns.length - 1
    for (let c = 0; c < last; c++) {
      const side = c === this.#frontRing
      const part = side ? 'bok' : c < this.#frontRing ? 'czolo' : 'tyl'
      const ring = side ? 0 : c < this.#frontRing ? c : last - 1 - c
      const a = this.#columns[c]!
      const b = this.#columns[c + 1]!
      for (let p = 0; p < this.bands; p++) {
        const paint = color(part, ring, p)
        const quad = [a[p]!, b[p]!, b[p + 1]!, a[p + 1]!]
        // Dach jest matowy i łapie odrobinę śniegu, a burta to lakier, z którego śnieg spada
        this.shape.as(p >= this.lv.edge ? ROOF : PAINT, () => {
          this.#emit(quad, paint, 0, 0, 1)
          this.#emit(quad, paint, 0, 0, -1)
        })
      }
    }
  }

  /** Układ na burcie w punkcie (x, poziom): do wszystkiego, co na niej wisi */
  onSide(x: number, s: number, side: End): Frame {
    const a = this.sideAt(x, Math.floor(s) + 0.02, 1)
    const b = this.sideAt(x, Math.floor(s) + 0.98, 1)
    const o = this.sideAt(x, s, side)
    return frame(o, [0, a[2] - b[2], (b[1] - a[1]) * side])
  }

  /** Układ na czole; `up` podnosi normalną ku niebu */
  onNose(end: End, z: number, s: number): Frame {
    const d = 0.02
    const at = (dz: number, ds: number): Vec => this.noseAt(end, z + dz, Math.max(0.01, Math.min(this.bands - 0.01, s + ds)))
    const [l, r, b, t] = [at(-d, 0), at(d, 0), at(0, -0.1), at(0, 0.1)]
    const u: Vec = [r[0] - l[0], r[1] - l[1], r[2] - l[2]]
    const v: Vec = [t[0] - b[0], t[1] - b[1], t[2] - b[2]]
    let n: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    if (n[0] * end < 0) n = [-n[0], -n[1], -n[2]]
    return frame(at(0, 0), n)
  }

  /** Wielokąt wypukły na burcie: punkty [x, poziom] */
  side(poly: readonly Point[], color: string, o: Decal = {}): void {
    const l = this.front - this.rear
    const k = this.#frontRing
    // Pas kończący się równo z burtą dostaje zakładkę także na czoło
    const reach = (x: number): number => (x >= this.front - 1e-6 ? -LAP / 2 : x <= this.rear + 1e-6 ? LAP / 2 : 0)
    this.#decal(
      poly.map(([x, s]) => [k + (this.front - x) / l + reach(x), s]),
      k,
      k + 1,
      color,
      o
    )
  }

  rect(x0: number, x1: number, s0: number, s1: number, color: string, o: Decal = {}): void {
    this.side(
      [
        [x0, s0],
        [x1, s0],
        [x1, s1],
        [x0, s1]
      ],
      color,
      o
    )
  }

  /** Wielokąt wypukły na czole: punkty [pierścień, poziom], z odbiciem po drugiej stronie osi */
  nose(end: End, poly: readonly Point[], color: string, o: Decal = {}): void {
    const last = this.#columns.length - 1
    const k = this.rings(end)
    if (end > 0) this.#decal(poly, 0, k, color, o)
    else
      this.#decal(
        poly.map(([q, s]) => [last - q, s]),
        last - k,
        last,
        color,
        o
      )
  }

  noseRect(end: End, q0: number, q1: number, s0: number, s1: number, color: string, o: Decal = {}): void {
    this.nose(
      end,
      [
        [q0, s0],
        [q1, s0],
        [q1, s1],
        [q0, s1]
      ],
      color,
      o
    )
  }

  /** Punkt na czole; z > 0 to prawa strona, licząc w kierunku jazdy */
  noseAt(end: End, z: number, s: number): Vec {
    const q = this.ringAt(end, Math.abs(z), s)
    const p = this.#surface(end > 0 ? q : this.#columns.length - 1 - q, s)
    return [p[0], p[1], z < 0 ? -p[2] : p[2]]
  }

  /** Który pierścień czoła leży tak daleko od osi */
  ringAt(end: End, z: number, s: number): number {
    const k = this.rings(end)
    const last = this.#columns.length - 1
    const at = (q: number): number => this.#surface(end > 0 ? q : last - q, s)[2]
    for (let q = 0; q < k; q++) {
      const a = at(q)
      const b = at(q + 1)
      if (z <= b) return b - a < 1e-6 ? q : q + Math.max(0, z - a) / (b - a)
    }
    return k
  }

  /** Punkt na prawej albo lewej burcie */
  sideAt(x: number, s: number, side: End): Vec {
    const p = this.#surface(this.#frontRing + (this.front - x) / (this.front - this.rear), s)
    return [p[0], p[1], p[2] * side]
  }

  /** Najwyższy punkt dachu */
  get roof(): number {
    return this.profile[this.bands]![1]
  }

  #surface(c: number, s: number): Vec {
    const i = Math.max(0, Math.min(this.#columns.length - 2, Math.floor(c)))
    const j = Math.max(0, Math.min(this.bands - 1, Math.floor(s)))
    const a = this.#columns[i]!
    const b = this.#columns[i + 1]!
    const v = s - j
    return mix(mix(a[j]!, a[j + 1]!, v), mix(b[j]!, b[j + 1]!, v), c - i)
  }

  #decal(poly: readonly Point[], from: number, to: number, color: string, o: Decal): void {
    // Sąsiednie płaszczyzny odsuwają się w różne strony, więc bez zakładki prześwituje między nimi pudło
    for (let c = from; c < to; c++) {
      if (!enters(poly, 0, c)) continue
      const strip = clip(poly, 0, c - LAP, c + 1 + LAP)
      if (strip.length < 3) continue
      const a = this.#columns[c]!
      const b = this.#columns[c + 1]!
      for (let p = 0; p < this.bands; p++) {
        if (!enters(strip, 1, p)) continue
        const part = clip(strip, 1, p - LAP, p + 1 + LAP)
        if (part.length < 3) continue
        const points = part.map(([u, v]) => mix(mix(a[p]!, a[p + 1]!, v - p), mix(b[p]!, b[p + 1]!, v - p), u - c))
        if (o.only !== -1) this.#emit(points, color, o.glow ?? 0, o.lift ?? 0.003, 1)
        if (o.only !== 1) this.#emit(points, color, o.glow ?? 0, o.lift ?? 0.003, -1)
      }
    }
  }

  /** Wielokąt zwrócony na zewnątrz pudła i odsunięty od niego, żeby nie migotał */
  #emit(points: readonly Vec[], color: string, glow: number, lift: number, side: End): void {
    let n = normalOf(points)
    if (n[0] === 0 && n[1] === 0 && n[2] === 0) return
    let list = points
    const a = points[0]!
    const b = points[2]!
    const m = this.#centre
    const out = n[0] * ((a[0] + b[0]) / 2 - m[0]) + n[1] * ((a[1] + b[1]) / 2 - m[1]) + n[2] * ((a[2] + b[2]) / 2 - m[2])
    if (out < 0) {
      list = [...points].reverse()
      n = [-n[0], -n[1], -n[2]]
    }
    let moved: Vec[] = list.map(p => [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift])
    if (side < 0) moved = moved.map((p): Vec => [p[0], p[1], -p[2]]).reverse()
    for (let i = 1; i < moved.length - 1; i++) {
      // Przy osi czworokąt bywa trójkątem, a drugi trójkąt miałby zerowe pole
      if (area(moved[0]!, moved[i]!, moved[i + 1]!) > 1e-7) this.shape.tri(moved[0]!, moved[i]!, moved[i + 1]!, color, glow)
    }
  }
}

/** Ucięty koniec: przejście między członami albo ściana wagonu */
export const flatEnd = (levels: number): Nose => ({length: 0, rings: [{back: Array.from({length: levels}, () => 0), w: 0}]})
