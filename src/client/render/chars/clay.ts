import {BufferAttribute, type BufferGeometry} from 'three'
import {hash} from '../../../shared/random.ts'
import {type Look3D, Shape, shade} from '../kit.ts'
import {MIRROR} from './bones.ts'

/** Punkt w setnych częściach pola: postać ma 56 jednostek wzrostu, patrzy w stronę +Z, a jej lewa ręka jest po stronie +X */
export type P3 = [number, number, number]
export type P2 = readonly [number, number]
/** Do której kości należy punkt: [kość, druga kość, udział drugiej] */
export type Skin = (p: P3) => readonly [number, number, number]
export type Loop = P3[]

const SCALE = 0.01

export interface Facet {
  p: [P3, P3, P3]
  color: string
  look: Partial<Look3D> | null
  skin: Skin
}

export type View = 'przod' | 'tyl' | 'gora' | 'bok'

const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const add3 = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const normalOf = ([a, b, c]: readonly [P3, P3, P3]): P3 => unit(cross(sub(b, a), sub(c, a)))
const signPow = (v: number, k: number): number => Math.sign(v) * Math.abs(v) ** k

/** Kość bez zginania */
export const rigid = (bone: number): Skin => {
  const one = [bone, bone, 0] as const
  return () => one
}

/** Płynne przejście z kości `a` do `b` wzdłuż osi, gdy współrzędna idzie od `from` do `to` */
export const bend =
  (a: number, b: number, axis: 0 | 1 | 2, from: number, to: number): Skin =>
  p => {
    const t = Math.max(0, Math.min(1, (p[axis] - from) / (to - from)))
    return t <= 0 ? [a, a, 0] : t >= 1 ? [b, b, 0] : [a, b, t]
  }

/** Przekrój poziomy: wysokość, pół szerokości, sięg do przodu i do tyłu. `pow` 2 = elipsa, 3 = zaokrąglony prostokąt */
export interface Ring {
  y: number
  x: number
  f: number
  b: number
  /** Przesunięcie całego przekroju w przód */
  z?: number
  pow?: number
}

export const ringLoop = (r: Ring, sides: number, grow = 0): Loop =>
  Array.from({length: sides}, (_, i): P3 => {
    // Pół kroku obrotu: z przodu wypada płaska ścianka, a nie krawędź
    const a = ((i + 0.5) / sides) * Math.PI * 2
    const k = 2 / (r.pow ?? 2.3)
    const s = signPow(Math.cos(a), k)
    return [signPow(Math.sin(a), k) * (r.x + grow), r.y, (r.z ?? 0) + s * ((s > 0 ? r.f : r.b) + grow)]
  })

/** Przekrój w dowolnym miejscu między pierścieniami */
export function ringAt(rings: readonly Ring[], y: number): Ring {
  const last = rings.length - 1
  if (y <= rings[0]!.y) return {...rings[0]!, y}
  if (y >= rings[last]!.y) return {...rings[last]!, y}
  const i = rings.findIndex(r => r.y > y)
  const a = rings[i - 1]!
  const b = rings[i]!
  const t = (y - a.y) / (b.y - a.y)
  const m = (u: number, v: number): number => u + (v - u) * t
  return {y, x: m(a.x, b.x), f: m(a.f, b.f), b: m(a.b, b.b), z: m(a.z ?? 0, b.z ?? 0), pow: m(a.pow ?? 2.3, b.pow ?? 2.3)}
}

/**
 * Glina: kanciaste bryły, które pamiętają, do której kości należą. Od `Shape` różni się tym,
 * że gotową bryłę można jeszcze pomalować w łaty (ścianki są wtedy cięte dokładnie po krawędzi łaty).
 */
export class Clay {
  readonly facets: Facet[] = []
  /** Przekroje głowy: po nich idą paski gogli i opaski */
  skull: readonly Ring[] = []
  /** Wysokość pasa, w którym zgina się tułów; ubranie musi zginać się tam samo */
  fold = 16
  /** Ciało: odbicie w lustrze zamienia lewe kości na prawe. Rower ma stawy ponumerowane po swojemu. */
  body = true
  #skin: Skin = rigid(0)
  #look: Partial<Look3D> | null = null

  // --- Ustawienia ---

  bone(skin: number | Skin): this {
    this.#skin = typeof skin === 'number' ? rigid(skin) : skin
    return this
  }

  as(look: Partial<Look3D>, draw: () => void): this {
    const before = this.#look
    this.#look = {...before, ...look}
    draw()
    this.#look = before
    return this
  }

  /** Rysuje i zwraca same nowe ścianki, żeby dało się je potem malować i przesuwać */
  part(draw: () => void): Facet[] {
    const from = this.facets.length
    draw()
    return this.facets.slice(from)
  }

  /** To samo po drugiej stronie ciała: x zmienia znak, a lewa kość zamienia się w prawą */
  pair(draw: () => void): void {
    for (const f of this.part(draw)) {
      const [a, b, c] = f.p.map((p): P3 => [-p[0], p[1], p[2]]) as [P3, P3, P3]
      const {skin} = f
      this.facets.push({
        ...f,
        p: [a, c, b],
        skin: p => {
          const [u, v, w] = skin([-p[0], p[1], p[2]])
          return this.body ? [MIRROR[u]!, MIRROR[v]!, w] : [u, v, w]
        }
      })
    }
  }

  // --- Bryły ---

  tri(a: P3, b: P3, c: P3, color: string): this {
    // Zwinięte ścianki przy czubkach nic nie wnoszą, a psują malowanie
    if (Math.hypot(...cross(sub(b, a), sub(c, a))) < 1e-4) return this
    this.facets.push({p: [a, b, c], color, look: this.#look, skin: this.#skin})
    return this
  }

  quad(a: P3, b: P3, c: P3, d: P3, color: string): this {
    // Przekątna odbita po drugiej stronie, żeby twarz była symetryczna
    return a[0] + b[0] + c[0] + d[0] >= 0 ? this.tri(a, b, c, color).tri(a, c, d, color) : this.tri(b, c, d, color).tri(b, d, a, color)
  }

  /** Bryła rozpięta na kolejnych przekrojach. Kolor może być osobny dla każdego pasa. */
  loft(
    loops: readonly Loop[],
    color: string | readonly string[],
    o: {caps?: 'oba' | 'dol' | 'gora' | 'brak'; tip?: P3; base?: P3} = {}
  ): this {
    const n = loops[0]!.length
    const paint = (k: number): string => (typeof color === 'string' ? color : color[Math.max(0, Math.min(k, color.length - 1))]!)
    for (let k = 0; k < loops.length - 1; k++) {
      const a = loops[k]!
      const b = loops[k + 1]!
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        this.quad(a[i]!, a[j]!, b[j]!, b[i]!, paint(k))
      }
    }
    const centre = (l: Loop): P3 => {
      const sum = l.reduce<P3>((s, p) => add3(s, p), [0, 0, 0])
      return [sum[0] / n, sum[1] / n, sum[2] / n]
    }
    const caps = o.caps ?? 'oba'
    if (caps !== 'brak' && caps !== 'gora') {
      const l = loops[0]!
      const m = o.base ?? centre(l)
      for (let i = 0; i < n; i++) this.tri(l[(i + 1) % n]!, l[i]!, m, paint(0))
    }
    if (caps !== 'brak' && caps !== 'dol') {
      const l = loops.at(-1)!
      const m = o.tip ?? centre(l)
      for (let i = 0; i < n; i++) this.tri(l[i]!, l[(i + 1) % n]!, m, paint(loops.length - 1))
    }
    return this
  }

  /** Bryła z poziomych przekrojów, od dołu */
  stack(
    rings: readonly Ring[],
    sides: number,
    color: string | readonly string[],
    o: {tip?: number; base?: number; grow?: number} = {}
  ): this {
    const first = rings[0]!
    const last = rings.at(-1)!
    return this.loft(
      rings.map(r => ringLoop(r, sides, o.grow ?? 0)),
      color,
      {base: [0, o.base ?? first.y, first.z ?? 0], tip: [0, o.tip ?? last.y, last.z ?? 0]}
    )
  }

  /** Kanciasta elipsoida; `pow` > 2 robi ją bardziej pudełkowatą */
  ball(at: P3, size: P3, color: string | readonly string[], o: {sides?: number; rings?: number; pow?: number} = {}): this {
    const rows = o.rings ?? 4
    const sides = o.sides ?? 8
    const k = 2 / (o.pow ?? 2)
    const loops = Array.from({length: rows - 1}, (_, i) => {
      const a = -Math.PI / 2 + ((i + 1) / rows) * Math.PI
      const w = Math.cos(a) ** k
      return ringLoop({y: 0, x: size[0] * w, f: size[2] * w, b: size[2] * w, pow: o.pow ?? 2}, sides).map((p): P3 => [
        p[0] + at[0],
        at[1] + signPow(Math.sin(a), k) * size[1],
        p[2] + at[2]
      ])
    })
    return this.loft(loops, color, {base: [at[0], at[1] - size[1], at[2]], tip: [at[0], at[1] + size[1], at[2]]})
  }

  /** Rura przez punkty o zmiennej grubości: ręka, ogon, róg. Promień to liczba albo [szerokość, grubość]. */
  limb(
    points: readonly {p: P3; r: number | readonly [number, number]}[],
    color: string | readonly string[],
    o: {sides?: number; up?: P3; tip?: P3; caps?: 'oba' | 'dol' | 'gora' | 'brak'; turn?: number} = {}
  ): this {
    const sides = o.sides ?? 6
    const n = points.length
    const loops = points.map(({p, r}, k) => {
      const d = unit(sub(points[Math.min(n - 1, k + 1)]!.p, points[Math.max(0, k - 1)]!.p))
      const hint = o.up ?? (Math.abs(d[1]) > 0.92 ? ([0, 0, 1] as P3) : ([0, 1, 0] as P3))
      const u = unit(cross(hint, d))
      const v = cross(d, u)
      const [rx, ry] = typeof r === 'number' ? [r, r] : r
      return Array.from({length: sides}, (_, i): P3 => {
        const a = ((i + 0.5) / sides) * Math.PI * 2 + (o.turn ?? 0)
        return add3(add3(p, u, Math.cos(a) * rx), v, Math.sin(a) * ry)
      })
    })
    return this.loft(loops, color, {...(o.tip ? {tip: o.tip} : {}), ...(o.caps ? {caps: o.caps} : {})})
  }

  /** Stożek z podstawą w `at`: kolec, pazur, ząb */
  spike(at: P3, tip: P3, r: number, color: string, sides = 4): this {
    const d = unit(sub(tip, at))
    const u = unit(cross(Math.abs(d[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0], d))
    const v = cross(d, u)
    const loop = Array.from({length: sides}, (_, i): P3 => {
      const a = ((i + 0.5) / sides) * Math.PI * 2
      return add3(add3(at, u, Math.cos(a) * r), v, Math.sin(a) * r)
    })
    for (let i = 0; i < sides; i++) this.tri(loop[i]!, loop[(i + 1) % sides]!, tip, color)
    return this
  }

  /** Klocek ze ściętymi krawędziami, środek w `at` */
  slab(at: P3, size: P3, color: string, o: {r?: number; turn?: P3; taper?: number; edge?: string} = {}): this {
    const [w, h, d] = [size[0] / 2, size[1] / 2, size[2] / 2]
    const r = Math.min(o.r ?? 0.5, w * 0.9, h * 0.9, d * 0.9)
    const taper = o.taper ?? 1
    const loop = (y: number, inset: number, k: number): Loop => {
      const x = (w - inset) * k
      const z = (d - inset) * k
      const c = Math.max(0, r - inset)
      return (
        [
          [x - c, z],
          [x, z - c],
          [x, -z + c],
          [x - c, -z],
          [-x + c, -z],
          [-x, -z + c],
          [-x, z - c],
          [-x + c, z]
        ] as const
      ).map(([px, pz]): P3 => [px, y, pz])
    }
    const made = this.part(() =>
      this.loft([loop(-h, r, 1), loop(-h + r, 0, 1), loop(h - r, 0, taper), loop(h, r, taper)], [o.edge ?? color, color, o.edge ?? color])
    )
    return this.move(made, at, o.turn)
  }

  /** Guzik przyklejony do powierzchni: oko, nos, moneta. Wielokąt o osi `n`, z fazą na brzegu. */
  disc(
    at: P3,
    n: P3,
    r: number | readonly [number, number],
    depth: number,
    color: string,
    o: {sides?: number; bevel?: number; edge?: string; turn?: number; dome?: number} = {}
  ): this {
    const d = unit(n)
    const up: P3 = Math.abs(d[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]
    const u = unit(cross(up, d))
    const v = cross(d, u)
    const [rx, ry] = typeof r === 'number' ? [r, r] : r
    const sides = o.sides ?? 8
    const b = o.bevel ?? Math.min(rx, ry) * 0.28
    const loop = (out: number, inset: number): Loop =>
      Array.from({length: sides}, (_, i): P3 => {
        const a = ((i + 0.5) / sides) * Math.PI * 2 + (o.turn ?? 0)
        return add3(add3(add3(at, u, Math.cos(a) * (rx - inset)), v, Math.sin(a) * (ry - inset)), d, out)
      })
    return this.loft([loop(-depth, 0), loop(depth * 0.45, 0), loop(depth, b)], [o.edge ?? color, o.edge ?? color, color], {
      caps: 'gora',
      tip: add3(at, d, depth + (o.dome ?? 0))
    })
  }

  /** Pasek z kilku punktów leżący na powierzchni: brew, uśmiech, szew */
  stripe(points: readonly P3[], r: number, color: string, thin = 0.6): this {
    return this.limb(
      points.map((p, i) => ({
        p,
        r: i === 0 || i === points.length - 1 ? ([r * 0.55, r * 0.55 * thin] as const) : ([r, r * thin] as const)
      })),
      color,
      {sides: 5}
    )
  }

  /** Płaska płytka z obrysu, grubości `thick`, leżąca w płaszczyźnie osi u i v zaczepionej w `at` */
  plate(outline: readonly P2[], at: P3, u: P3, v: P3, thick: number, color: string, o: {edge?: string; back?: string} = {}): this {
    const n = unit(cross(u, v))
    const spot = (p: P2, out: number): P3 => add3(add3(add3(at, u, p[0]), v, p[1]), n, out)
    const mid: P2 = [outline.reduce((s, p) => s + p[0], 0) / outline.length, outline.reduce((s, p) => s + p[1], 0) / outline.length]
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]!
      this.tri(spot(p, thick / 2), spot(q, thick / 2), spot(mid, thick / 2), color)
      this.tri(spot(q, -thick / 2), spot(p, -thick / 2), spot(mid, -thick / 2), o.back ?? color)
      this.quad(spot(p, -thick / 2), spot(q, -thick / 2), spot(q, thick / 2), spot(p, thick / 2), o.edge ?? color)
    })
    return this
  }

  // --- Obróbka gotowych ścianek ---

  move(list: readonly Facet[], by: P3, turn: P3 = [0, 0, 0], scale: number | P3 = 1, pivot: P3 = [0, 0, 0]): this {
    const [cx, sx, cy, sy, cz, sz] = [
      Math.cos(turn[0]),
      Math.sin(turn[0]),
      Math.cos(turn[1]),
      Math.sin(turn[1]),
      Math.cos(turn[2]),
      Math.sin(turn[2])
    ]
    const k = typeof scale === 'number' ? [scale, scale, scale] : scale
    const go = (q: P3): P3 => {
      let [x, y, z] = [(q[0] - pivot[0]) * k[0]!, (q[1] - pivot[1]) * k[1]!, (q[2] - pivot[2]) * k[2]!]
      ;[x, y] = [x * cz - y * sz, x * sz + y * cz]
      ;[y, z] = [y * cx - z * sx, y * sx + z * cx]
      ;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
      return [x + pivot[0] + by[0], y + pivot[1] + by[1], z + pivot[2] + by[2]]
    }
    const flip = k[0]! * k[1]! * k[2]! < 0
    for (const f of this.#family(list)) {
      const [a, b, c] = f.p.map(go) as [P3, P3, P3]
      f.p = flip ? [a, c, b] : [a, b, c]
    }
    return this
  }

  /** Dowolne odkształcenie: zgniatanie, garb, wygięcie */
  warp(list: readonly Facet[], f: (p: P3) => P3): this {
    for (const one of this.#family(list)) one.p = one.p.map(f) as [P3, P3, P3]
    return this
  }

  /**
   * Maluje łatę: wypukły wielokąt rzutowany na bryłę z przodu, z tyłu, z góry albo z boku (z obu boków naraz).
   * Ścianki są cięte po krawędzi łaty, więc wzór jest ostry i nie wystaje ponad futro.
   */
  stain(list: readonly Facet[], outline: readonly P2[], color: string, view: View = 'przod', mirror = false): void {
    this.#cut(list, outline, color, view)
    if (mirror) this.#cut(list, outline.map(([x, y]): P2 => [-x, y]).toReversed(), color, view)
  }

  readonly #children = new WeakMap<Facet, Facet[]>()
  /** Pocięte ścianki razem z ich kawałkami, żeby druga łata trafiała też w resztki po pierwszej */
  #family(list: readonly Facet[], into = new Set<Facet>()): Set<Facet> {
    for (const f of list) {
      into.add(f)
      const kids = this.#children.get(f)
      if (kids) this.#family(kids, into)
    }
    return into
  }

  #cut(all: readonly Facet[], outline: readonly P2[], color: string, view: View): void {
    const flat = (p: P3): P2 => (view === 'gora' ? [p[0], -p[2]] : view === 'bok' ? [p[2], p[1]] : [p[0], p[1]])
    // Wielokąt musi biec przeciwnie do zegara
    let area = 0
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]!
      area += p[0] * q[1] - q[0] * p[1]
    })
    const poly = area < 0 ? outline.toReversed() : outline
    const side = (p: P3, i: number): number => {
      const [x, y] = flat(p)
      const a = poly[i]!
      const b = poly[(i + 1) % poly.length]!
      return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])
    }
    for (const f of this.#family(all)) {
      const n = normalOf(f.p)
      if (view === 'przod' ? n[2] < 0.06 : view === 'tyl' ? n[2] > -0.06 : view === 'gora' ? n[1] < 0.1 : Math.abs(n[0]) < 0.08) continue
      let inside: P3[] = [...f.p]
      const rest: P3[][] = []
      for (let i = 0; i < poly.length && inside.length; i++) {
        const keep: P3[] = []
        const out: P3[] = []
        for (let k = 0; k < inside.length; k++) {
          const p = inside[k]!
          const q = inside[(k + 1) % inside.length]!
          const a = side(p, i)
          const b = side(q, i)
          if (a >= 0) keep.push(p)
          if (a <= 0) out.push(p)
          if (a * b < 0) {
            const m = mix(p, q, a / (a - b))
            keep.push(m)
            out.push(m)
          }
        }
        if (out.length > 2) rest.push(out)
        inside = keep
      }
      if (inside.length < 3) continue
      const pieces = [...rest.map(p => ({p, color: f.color})), {p: inside, color}]
      const made: Facet[] = []
      for (const piece of pieces) {
        for (let k = 1; k < piece.p.length - 1; k++) {
          const p: [P3, P3, P3] = [piece.p[0]!, piece.p[k]!, piece.p[k + 1]!]
          if (Math.hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) > 1e-3) made.push({...f, p, color: piece.color})
        }
      }
      if (!made.length) continue
      // Oryginał staje się pierwszym kawałkiem, reszta dochodzi na koniec
      const [first, ...others] = made
      f.p = first!.p
      f.color = first!.color
      this.facets.push(...others)
      this.#children.set(f, [...(this.#children.get(f) ?? []), ...others])
    }
  }

  /** Najbliższy patrzącemu punkt bryły w miejscu (x, y) oglądanym z przodu; na nim siedzą oczy i nos */
  front(list: readonly Facet[], x: number, y: number): {z: number; n: P3} {
    let best = {z: -Infinity, n: [0, 0, 1] as P3}
    for (const f of this.#family(list)) {
      const [a, b, c] = f.p
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
      if (Math.abs(d) < 1e-6) continue
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d
      const w = 1 - u - v
      if (u < -1e-3 || v < -1e-3 || w < -1e-3) continue
      const z = a[2] * u + b[2] * v + c[2] * w
      if (z > best.z) best = {z, n: normalOf(f.p)}
    }
    if (best.z > -Infinity) return best
    // Punkt tuż za krawędzią, np. brew szersza niż głowa: bierzemy najbliższy narożnik
    let near = Infinity
    for (const f of this.#family(list)) {
      for (const p of f.p) {
        const far = Math.hypot(p[0] - x, p[1] - y) - p[2] * 0.02
        if (far < near) [near, best] = [far, {z: p[2], n: normalOf(f.p)}]
      }
    }
    return best
  }

  get count(): number {
    return this.facets.length
  }

  /** Najwyższy punkt, w polach */
  get top(): number {
    let top = 0
    for (const f of this.facets) for (const p of f.p) top = Math.max(top, p[1])
    return top * SCALE
  }

  /** Zwykły kształt świata, np. do arkusza albo rzeczy bez kości */
  shape(): Shape {
    const s = new Shape()
    s.look({season: 'czysty'})
    this.facets.forEach((f, i) => {
      // Ledwo widoczne różnice jasności ścianek: bez nich duży brzuch wygląda jak plastik
      const color = shade(f.color, 0.972 + (hash(i, 5) % 5) * 0.014)
      const put = (q: Shape): void => {
        const [a, b, c] = f.p.map(p => [p[0] * SCALE, p[1] * SCALE, p[2] * SCALE] as const) as [P3, P3, P3]
        q.tri(a, b, c, color)
      }
      if (f.look) s.as({season: 'czysty', ...f.look}, put)
      else put(s)
    })
    return s
  }

  /** Siatka z atrybutem `bone`: dwie kości i udział drugiej */
  build(): BufferGeometry {
    const geometry = this.shape().build()
    const bone = new Uint8Array(this.facets.length * 12)
    let at = 0
    for (const f of this.facets) {
      for (const p of f.p) {
        const [a, b, w] = f.skin(p)
        bone[at++] = a
        bone[at++] = b
        bone[at++] = Math.round(w * 255)
        at++
      }
    }
    geometry.setAttribute('bone', new BufferAttribute(bone, 4, false))
    return geometry
  }
}
