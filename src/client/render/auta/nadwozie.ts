import {AUTO_LONG} from '../../../shared/skala.ts'
import {type Look3D, shade, Shape, type Vec} from '../kit.ts'
import {Bryla} from '../vehicles/bryla.ts'
import {type Felga, kolo} from './kolo.ts'

// Auto opisuje się w metrach, jak w dowodzie rejestracyjnym, a wzdłuż w ułamkach długości: 0 to tylny zderzak, 1 przedni.
// Na szerokość i wysokość auta są trochę pulchniejsze niż naprawdę, bo z góry prawdziwe wyglądają jak rozdeptane.
const M = AUTO_LONG / 4.3
export const MX = M
export const MY = M * 1.2
export const MZ = M * 1.12

/** 0 = z bliska, 1 = ruch uliczny, 2 = z daleka */
export type Detal = 0 | 1 | 2
type Para = readonly [number, number]

export interface Nadwozie {
  long: number
  wide: number
  /** Osie w ułamkach długości, od tyłu */
  axles: readonly number[]
  /** Promień koła w metrach */
  wheel: number
  /** Szerokość opony w metrach */
  tyre?: number
  felga: Felga
  /** Wysokość progu nad ziemią */
  low: number
  /** Bark nadwozia od tyłu do przodu: [miejsce, wysokość, o ile środek jest wyżej niż bark] */
  deck: readonly (Para | readonly [number, number, number])[]
  /** Zwężenie w rzucie z góry: [miejsce, mnożnik szerokości] */
  plan?: readonly Para[]
  /** Przekrój boku: ile szerokości mają próg, przetłoczenie, bark i krawędź maski */
  flank?: readonly [number, number, number, number]
  /** Wysokość najszerszego miejsca */
  crease?: number
  /** Wysokość ścięcia między bokiem a maską */
  lip?: number
  /** Cofnięcie czoła na poziomach progu, przetłoczenia, barku i maski */
  nose?: readonly [number, number, number, number]
  tail?: readonly [number, number, number, number]
  /** Kabina z boku, od tylnej szyby przez dach do przedniej; wielokąt wypukły */
  cab?: readonly Para[]
  /** Które odcinki dachu są szybą, np. `o.o`; domyślnie pierwszy i ostatni */
  mask?: string
  /** Szerokość kabiny przy masce i przy dachu, w ułamkach szerokości auta */
  cabWide?: Para
  /** Słupki między bocznymi szybami */
  posts?: readonly number[]
  /** Same szyby boczne, gdy nie ma ich na całej kabinie */
  panes?: readonly Para[]
  /** Odstęp bocznej szyby od dachu i od maski */
  frame?: Para
  /** Otwarte wnętrze albo skrzynia: od, do, wysokość podłogi, kolor */
  pit?: readonly [number, number, number, string]
  roof?: string
  /** Kolor dołu, jeśli inny niż lakier */
  under?: string
  paint?: (strip: number, f: number, color: string) => string | undefined
  tint?: string
  front?: string
  /** Gdzie siedzi kierowca, gdy nie zaraz za przednią szybą */
  glowa?: number
  /** Jedno miejsce, pośrodku */
  solo?: boolean
  /** Kabinę dorysowują detale, więc nie widać, kto siedzi */
  budka?: boolean
  /** Daszek albo pałąk nad otwartym autem, w metrach: wyższy musi się pod nim schylić */
  dach?: number
  /** Na jakiej wysokości ma głowę w aucie bez dachu, w metrach */
  czubek?: number
  /** Koła różne na różnych osiach: promień i odległość lica od środka auta w metrach */
  kola?: readonly {r: number; z: number}[]
  /** Kierownica po prawej */
  prawa?: boolean
  /** Nadkola wycięte w boku; false, gdy koła chowają się pod blachą albo stoją obok */
  arches?: boolean
}

export interface Projekt {
  k: Nadwozie
  /** Auto z drzwiami do góry: kabina po ich zamknięciu. Otwarte stoi w salonie i wtedy, gdy ktoś do niego podejdzie. */
  skrzydla?: Partial<Nadwozie>
  detale?: (a: Auto) => void
}

export const DARK = '#2e3038'
export const CHROM = '#ccd2d9'
export const PLASTIK = '#3a3d46'
/** Zielona jest dla aut na prąd i na wodór */
export const TABLICA = {biala: '#f4f4ef', zielona: '#86d199'} as const
const GLASS = '#3f5c70'
const PANE = '#6d9cb3'
const WNEKA = '#1d1e24'
const FLANK = [0.93, 1, 0.97, 0.87] as const

const lerp = (list: readonly (readonly number[])[], f: number, k: number): number => {
  const first = list[0]!
  if (f <= first[0]!) return first[k] ?? 0
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1]!, list[i]!]
    if (f <= b[0]!) {
      const t = b[0]! === a[0]! ? 1 : (f - a[0]!) / (b[0]! - a[0]!)
      return (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t
    }
  }
  return list.at(-1)![k] ?? 0
}

type P2 = readonly [number, number]
/** Obcina wypukły wielokąt prostą: zostaje strona, po której `nx * x + ny * y <= d` */
function cut(poly: readonly P2[], nx: number, ny: number, d: number): P2[] {
  const out: P2[] = []
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!
    const [da, db] = [nx * a[0] + ny * a[1] - d, nx * b[0] + ny * b[1] - d]
    if (da <= 0) out.push(a)
    if (da * db < 0) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  })
  return out
}
/** Zmniejsza wielokąt o margines; `margin` dostaje kierunek krawędzi na zewnątrz */
function shrink(poly: readonly P2[], margin: (nx: number, ny: number) => number): P2[] {
  let out = [...poly]
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 1e-6) return
    const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    out = cut(out, nx, ny, nx * a[0] + ny * a[1] - margin(nx, ny))
  })
  return out
}

interface Kolumna {
  f: number
  low: number
  order: number
}

/** Tylna czerwona lampa w jednostkach świata; `z` większe od zera to para */
export interface Lampa {
  x: number
  y: number
  z: number
  w: number
  h: number
}

/** Jedno auto w budowie. Metody biorą metry i ułamki długości, a do `s` trafiają już jednostki świata. */
export class Auto {
  readonly s = new Bryla()
  readonly k: Nadwozie
  readonly color: string
  readonly detal: Detal
  /** Tło tablic rejestracyjnych */
  readonly tablica: string
  /** Drzwi podniesione jak skrzydła */
  readonly otwarte: boolean
  readonly stopy: Lampa[] = []
  readonly #cols: Kolumna[]
  readonly r: number

  constructor(k: Nadwozie, color: string, detal: Detal, tablica: string = TABLICA.biala, otwarte = false) {
    this.otwarte = otwarte
    this.k = k
    this.color = color
    this.detal = detal
    this.tablica = tablica
    this.r = k.wheel * MZ
    this.#cols = this.#columns()
  }

  x(f: number): number {
    return (f - 0.5) * this.k.long * MX
  }

  /** Połowa szerokości nadwozia w miejscu f */
  half(f: number): number {
    return (this.k.wide / 2) * MZ * (this.k.plan ? lerp(this.k.plan, f, 1) : lerp(PLAN, f, 1))
  }

  /** Wysokość barku w metrach */
  deck(f: number): number {
    return lerp(this.k.deck, f, 1)
  }

  /** Przekrój prawego boku: próg, przetłoczenie, bark, krawędź maski, środek */
  ring(f: number, low = this.k.low * MY): Vec[] {
    const {k} = this
    const w = this.half(f)
    const flank = k.flank ?? FLANK
    const top = this.deck(f) * MY
    const y3 = Math.max(top, low + 0.006)
    const y2 = Math.max(y3 - (k.lip ?? 0.09) * MY, low + 0.004)
    const y1 = Math.min(y2 - 0.001, Math.max(low + 0.002, (k.crease ?? 0.58) * MY))
    const ends = f <= 0.0001 ? k.tail : f >= 0.9999 ? k.nose : undefined
    const x = (i: number): number => this.x(f) + (ends ? (f < 0.5 ? 1 : -1) * ends[Math.min(i, 3)]! * MX : 0)
    return [
      [x(0), low, w * flank[0]],
      [x(1), y1, w * flank[1]],
      [x(2), y2, w * flank[2]],
      [x(3), y3, w * flank[3]],
      [x(4), y3 + lerp(k.deck, f, 2) * MY, 0]
    ]
  }

  #columns(): Kolumna[] {
    const {k, detal, r} = this
    const sill = k.low * MY
    const fs = new Set<number>([0, 1])
    for (const [f] of k.deck) fs.add(f)
    for (const [f] of k.plan ?? PLAN) if (detal < 2 || f === 0 || f === 1) fs.add(f)
    if (k.pit) for (const f of [k.pit[0], k.pit[1]]) fs.add(f)
    const arch = r * 1.16
    const hollow = detal < 2 && k.arches !== false
    const lowAt = (x: number): number => {
      let low = sill
      if (hollow)
        for (const a of k.axles) {
          const d = x - this.x(a)
          if (Math.abs(d) < arch - 1e-6) low = Math.max(low, r + Math.sqrt(arch * arch - d * d))
        }
      return low
    }
    const cols = this.#rzadziej([...fs]).map((f): Kolumna => ({f, low: lowAt(this.x(f)), order: 0}))
    if (hollow) {
      const n = detal ? 4 : 6
      const span = k.long * MX
      for (const a of k.axles) {
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * Math.PI
          const f = a - (Math.cos(t) * arch) / span
          cols.push({f, low: Math.max(sill, r + Math.sin(t) * arch), order: 0})
          if (i === 0) cols.push({f, low: sill, order: -1})
          if (i === n) cols.push({f, low: sill, order: 1})
        }
      }
    }
    return cols.sort((a, b) => a.f - b.f || a.order - b.order)
  }

  /** Z daleka zostają tylko przekroje, bez których zmieniłaby się sylwetka */
  #rzadziej(fs: number[]): number[] {
    const list = fs.sort((a, b) => a - b)
    if (!this.detal) return list
    const fixed = new Set<number>(this.k.pit ? [0, 1, this.k.pit[0], this.k.pit[1]] : [0, 1])
    for (;;) {
      let [worst, at] = [Infinity, -1]
      for (let i = 1; i < list.length - 1; i++) {
        if (fixed.has(list[i]!)) continue
        const [a, f, b] = [list[i - 1]!, list[i]!, list[i + 1]!]
        const t = (f - a) / (b - a)
        const miss = (of: (f: number) => number): number => Math.abs(of(a) + (of(b) - of(a)) * t - of(f))
        const loss = miss(v => this.deck(v)) + miss(v => this.half(v) / MZ)
        if (loss < worst) [worst, at] = [loss, i]
      }
      if (at < 0 || worst > (this.detal === 1 ? 0.035 : list.length > 6 ? 0.2 : 0.09)) return list
      list.splice(at, 1)
    }
  }

  /** Czworokąt po obu stronach auta; punkty podaje się dla prawej */
  both(a: Vec, b: Vec, c: Vec, d: Vec, color: string): this {
    const m = (p: Vec): Vec => [p[0], p[1], -p[2]]
    this.s.quad(a, b, c, d, color).quad(m(b), m(a), m(d), m(c), color)
    return this
  }

  #strips(): readonly number[] {
    return this.detal === 2 ? [0, 2, 3, 4] : [0, 1, 2, 3, 4]
  }

  #tone(strip: number, f: number): string {
    const {k, color} = this
    const own = k.paint?.(strip, f, color)
    const base = own ?? (strip === 0 && k.under ? k.under : color)
    return strip === 2 ? shade(base, 1.14) : strip === 3 ? shade(base, 1.06) : base
  }

  /** Blacha: boki z nadkolami, maska, oba czoła i spód */
  blacha(): this {
    const {s, k} = this
    const cols = this.#cols
    const level = this.#strips()
    const pit = k.pit
    s.as({gloss: 0.5, season: 'czysty'}, () => {
      const rings = cols.map(c => this.ring(c.f, c.low))
      for (let c = 1; c < cols.length; c++) {
        const [A, B] = [rings[c - 1]!, rings[c]!]
        const mid = (cols[c - 1]!.f + cols[c]!.f) / 2
        if (cols[c]!.f - cols[c - 1]!.f < 1e-6) continue
        for (let i = 1; i < level.length; i++) {
          const [p, q] = [level[i - 1]!, level[i]!]
          if (p === 3 && pit && mid > pit[0] && mid < pit[1]) continue
          this.both(A[p]!, B[p]!, B[q]!, A[q]!, this.#tone(p, mid))
        }
      }
      for (const [ring, dir, f] of [
        [this.ring(1), 1, 1],
        [this.ring(0), -1, 0]
      ] as const) {
        for (let i = 1; i < level.length; i++) {
          const [p, q] = [ring[level[i - 1]!]!, ring[level[i]!]!]
          const l = (v: Vec): Vec => [v[0], v[1], -v[2] * dir]
          const g = (v: Vec): Vec => [v[0], v[1], v[2] * dir]
          s.quad(g(p), l(p), l(q), g(q), this.#tone(Math.min(level[i - 1]!, 2), f))
        }
      }
    })
    if (this.detal < 2) this.#spod()
    if (pit) this.#pit(pit)
    return this
  }

  #spod(): void {
    const {s, k, r} = this
    const y = k.low * MY
    const [x0, x1, w] = [this.x(0.02), this.x(0.98), this.half(0.5) * 0.9]
    s.quad([x0, y, -w], [x1, y, -w], [x1, y, w], [x0, y, w], WNEKA)
    if (k.arches === false) return
    const arch = r * 1.16
    const n = this.detal ? 4 : 6
    for (const a of k.axles) {
      const cx = this.x(a)
      const zo = this.half(a) * (k.flank ?? FLANK)[0]
      const zi = this.half(a) - (k.tyre ?? 0.2) * MZ * 1.5
      const at = (i: number, z: number): Vec => {
        const t = (i / n) * Math.PI
        return [cx - Math.cos(t) * arch, Math.max(y, r + Math.sin(t) * arch), z]
      }
      for (let i = 0; i < n; i++) {
        this.both(at(i + 1, zo), at(i, zo), at(i, zi), at(i + 1, zi), WNEKA)
        this.both([cx, y, zi], at(i + 1, zi), at(i, zi), [cx, y, zi], WNEKA)
      }
    }
  }

  #pit([f0, f1, floor, color]: readonly [number, number, number, string]): void {
    const {s} = this
    const [A, B] = [this.ring(f0)[3]!, this.ring(f1)[3]!]
    const [x0, x1, y] = [A[0], B[0], floor * MY]
    const [wa, wb] = [A[2] * 0.92, B[2] * 0.92]
    const tone = shade(this.color, 1.06)
    this.both(A, B, [x1, B[1], wb], [x0, A[1], wa], tone)
    this.both([x1, y, wb], [x0, y, wa], [x0, A[1], wa], [x1, B[1], wb], shade(color, 0.85))
    s.quad([x1, y, -wb], [x1, y, wb], [x1, B[1], wb], [x1, B[1], -wb], color)
    s.quad([x0, y, wa], [x0, y, -wa], [x0, A[1], -wa], [x0, A[1], wa], color)
    s.quad([x0, y, wa], [x1, y, wb], [x1, y, -wb], [x0, y, -wa], shade(color, 0.7))
  }

  /** Połowa szerokości kabiny na wysokości y (jednostki świata) */
  cabHalf(y: number): number {
    const {k} = this
    const ys = k.cab!.map(p => p[1])
    const [low, high] = [Math.min(ys[0]!, ys.at(-1)!) * MY, Math.max(...ys) * MY]
    const [b, t] = k.cabWide ?? [0.87, 0.7]
    const u = Math.max(0, Math.min(1, (y - low) / (high - low)))
    return (k.wide / 2) * MZ * (b + (t - b) * u)
  }

  /** Kabina: dach, szyby, słupki */
  kabina(): this {
    const {s, k, detal} = this
    if (!k.cab) return this
    let list = k.cab
    let mask = k.mask ?? `o${'.'.repeat(Math.max(0, list.length - 3))}o`
    if (detal === 2 && list.length > 4) {
      // Z daleka wystarczą cztery rogi: obie szyby i dach
      const top = Math.max(...list.map(p => p[1])) * 0.985
      const high = list.filter(p => p[1] >= top)
      const [a, b] = high.length > 1 ? [high[0]!, high.at(-1)!] : [list[1]!, list.at(-2)!]
      list = [list[0]!, a, b, list.at(-1)!]
      mask = `${mask[0]}.${mask.at(-1)}`
    }
    const pts = list.map(([f, y]): P2 => [this.x(f), y * MY])
    const ys = pts.map(p => p[1])
    const [low, high] = [Math.min(...ys), Math.max(...ys)]
    const roof = k.roof ?? this.color
    const tint = k.tint ?? GLASS
    const pane = k.front ?? PANE
    const at = (p: P2, u: number): Vec => {
      const lift = ((p[1] - low) / (high - low)) * 0.035 * MY
      return [p[0], p[1] + (u < 1 ? lift : 0), this.cabHalf(p[1]) * u]
    }
    const look = {gloss: 0.5, season: 'czysty'} as const
    const inner = 0.86
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const window = mask[i - 1] === 'o'
      const color = window && i > pts.length / 2 ? pane : tint
      s.as(look, () => {
        this.both(at(a, 1), at(b, 1), at(b, inner), at(a, inner), shade(roof, 1.1))
        if (!window) s.quad(at(a, inner), at(b, inner), at(b, -inner), at(a, -inner), shade(roof, 1.04))
      })
      if (window) s.as({gloss: 0.95, season: 'czysty'}, () => s.quad(at(a, inner), at(b, inner), at(b, -inner), at(a, -inner), color))
    }
    const wall = (poly: readonly P2[], lift: number, color: string): void => {
      const p = (i: number, m: number): Vec => [poly[i]![0], poly[i]![1], m * (this.cabHalf(poly[i]![1]) + lift)]
      for (let i = 1; i < poly.length - 1; i++) s.tri(p(0, 1), p(i, 1), p(i + 1, 1), color).tri(p(0, -1), p(i + 1, -1), p(i, -1), color)
    }
    const outline = [...pts].reverse()
    s.as(look, () => wall(outline, 0, this.color))
    const [mt, mb] = k.frame ?? [0.07, 0.05]
    const glass = shrink(outline, (_nx, ny) => (ny < -0.7 ? mb : mt) * MY)
    const ranges =
      k.panes ??
      [0, ...(k.posts ?? []), 1].slice(1).map((f, i): Para => {
        const from = [0, ...(k.posts ?? []), 1][i]!
        const gap = 0.045 / k.long
        return [from ? from + gap : 0, f < 1 ? f - gap : 1]
      })
    s.as({gloss: 0.95, season: 'czysty'}, () => {
      const cuts = detal === 2 && !k.panes ? [[0, 1] as const] : ranges
      for (const [f0, f1] of cuts) {
        const poly = cut(cut(glass, -1, 0, -this.x(f0)), 1, 0, this.x(f1))
        if (poly.length > 2) wall(poly, 0.0022, tint)
      }
    })
    return this
  }

  kola(): this {
    const {s} = this
    for (const spot of this.spots()) {
      const one = new Shape()
      kolo(one, spot.r, spot.wide, this.k.felga, this.detal)
      s.add(one, spot.x, spot.y, spot.z, spot.z > 0 ? 0 : Math.PI)
    }
    return this
  }

  spots(): {x: number; y: number; z: number; r: number; wide: number}[] {
    const {k, r} = this
    return k.axles.flatMap((a, i) => {
      const own = k.kola?.[i]
      const [radius, z] = own ? [own.r * MZ, own.z * MZ] : [r, this.half(a) - (k.arches === false ? 0 : 0.012 * MZ)]
      return [1, -1].map(m => ({x: this.x(a), y: radius, z: m * z, r: radius, wide: ((k.tyre ?? 0.2) * MZ * radius) / r}))
    })
  }

  /** Głowa kierowcy: po lewej, tuż za górną krawędzią przedniej szyby, a w aucie bez dachu nad fotelem */
  glowa(): Vec {
    const {k} = this
    const side = k.solo ? 0 : (k.prawa ? 1 : -1) * k.wide * 0.2 * MZ
    if (!k.cab) return [this.x(k.glowa ?? 0.42), (k.czubek ?? 1.32) * MY, side]
    const top = Math.max(...k.cab.map(p => p[1]))
    const front = Math.max(...k.cab.filter(p => p[1] > top - 0.12).map(p => p[0]))
    return [this.x(k.glowa ?? front) - (k.glowa ? 0 : 0.3 * MX), (top - 0.2) * MY, side]
  }

  // --- Klocki do detali ---

  /** Tylko z bliska: znika w ruchu ulicznym i z daleka */
  drobne(draw: () => void): this {
    if (this.detal === 0) this.s.drobne(draw)
    return this
  }

  /** Z bliska i w ruchu ulicznym */
  srednie(draw: () => void): this {
    if (this.detal < 2) draw()
    return this
  }

  look(o: Partial<Look3D>, draw: () => void): this {
    this.s.as({season: 'czysty', ...o}, draw)
    return this
  }

  /** Klocek w metrach, środek podstawy w (f, y, z). `para` stawia go po obu stronach. */
  box(
    f: number,
    y: number,
    z: number,
    lx: number,
    ly: number,
    lz: number,
    color: string,
    o: {top?: string; taper?: number; taperZ?: number; para?: boolean; gloss?: number; neon?: number} = {}
  ): this {
    if (this.detal === 2 && !o.neon && lx * ly + ly * lz + lx * lz < 0.12) return this
    this.s.as({season: 'czysty', gloss: o.gloss ?? 0.4, neon: o.neon ?? 0}, q => {
      for (const m of o.para ? [1, -1] : [1])
        q.box(this.x(f), y * MY, m * z * MZ, lx * MX, ly * MY, lz * MZ, color, {
          bottom: this.detal < 2,
          ...(o.top ? {top: o.top} : {}),
          ...(o.taper ? {taper: o.taper} : {}),
          ...(o.taperZ ? {taperZ: o.taperZ} : {})
        })
    })
    return this
  }

  bevel(f: number, y: number, z: number, lx: number, ly: number, lz: number, color: string, r = 0.06, top?: string): this {
    if (this.detal === 2) return this.box(f, y, z, lx, ly, lz, color, top ? {top} : {})
    this.s.as({season: 'czysty', gloss: 0.5}, q =>
      q.bevel(this.x(f), y * MY, z * MZ, lx * MX, ly * MY, lz * MZ, color, {r: r * M, bottom: true, ...(top ? {top} : {})})
    )
    return this
  }

  /** Miejsce na czole (dir 1) albo z tyłu (-1) na wysokości y w metrach */
  czolo(dir: 1 | -1, y: number): number {
    const ring = this.ring(dir > 0 ? 1 : 0)
    const h = y * MY
    for (let i = 1; i < 4; i++) {
      const [a, b] = [ring[i - 1]!, ring[i]!]
      if (h <= b[1] || i === 3) return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (h - a[1]) / (b[1] - a[1] || 1)))
    }
    return ring[3]![0]
  }

  /** Ile od osi leży bok na wysokości y w metrach */
  bok(f: number, y: number): number {
    const ring = this.ring(f)
    const h = y * MY
    for (let i = 1; i < 4; i++) {
      const [a, b] = [ring[i - 1]!, ring[i]!]
      if (h <= b[1] || i === 3) return a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, (h - a[1]) / (b[1] - a[1] || 1)))
    }
    return ring[3]![2]
  }

  /** Prostokąt na czole albo z tyłu: środek z, dół y, w metrach. Z z różnym od zera rysuje parę. */
  naklejka(
    dir: 1 | -1,
    y: number,
    z: number,
    w: number,
    h: number,
    color: string,
    o: {neon?: number; gloss?: number; lift?: number} = {}
  ): this {
    const lift = (o.lift ?? 0.03) * MX * dir
    const [x0, x1] = [this.czolo(dir, y) + lift, this.czolo(dir, y + h) + lift]
    this.s.as({season: 'czysty', gloss: o.gloss ?? 0.3, neon: o.neon ?? 0}, q => {
      for (const m of z ? [1, -1] : [1]) {
        const [a, b] = [(m * z + (dir * w) / 2) * MZ, (m * z - (dir * w) / 2) * MZ]
        q.quad([x0, y * MY, a], [x0, y * MY, b], [x1, (y + h) * MY, b], [x1, (y + h) * MY, a], color)
      }
    })
    return this
  }

  /** Lampa: klosz z głębią, żeby siedział w blasze także na zaokrąglonym rogu */
  lampa(
    dir: 1 | -1,
    y: number,
    z: number,
    w: number,
    h: number,
    o: {okragla?: boolean; color?: string; ramka?: string; moc?: number; deep?: number; out?: number} = {}
  ): this {
    const color = o.color ?? (dir > 0 ? '#fff4d0' : '#e2352b')
    const neon = o.moc ?? (dir > 0 ? 0.75 : 0.5)
    if (dir < 0 && !o.color)
      this.stopy.push({
        x: this.czolo(dir, y + h / 2) - Math.max(o.out ?? 0, 0.05) * MX,
        y: (y + h / 2) * MY,
        z: z * MZ,
        w: w * MZ,
        h: h * MY
      })
    if (this.detal === 2) return this.naklejka(dir, y, z, w, h, color, {neon, lift: 0.05})
    const x = this.czolo(dir, y + h / 2) / MX + dir * (o.out ?? 0.035)
    const deep = o.deep ?? 0.16
    const draw = (grow: number, back: number, c: string, power: number): void => {
      this.s.as({season: 'czysty', neon: power, gloss: 0.7}, q => {
        for (const m of z ? [1, -1] : [1]) {
          if (o.okragla) {
            const n = this.detal ? 6 : 10
            const cx = (x - dir * back) * MX
            const [cy, cz] = [(y + h / 2) * MY, m * z * MZ]
            const p = (i: number, dx: number): Vec => {
              const a = (i / n) * Math.PI * 2 * dir
              return [cx - dir * dx * MX, cy + Math.sin(a) * (h / 2 + grow) * MY, cz - Math.cos(a) * (w / 2 + grow) * MZ]
            }
            for (let i = 0; i < n; i++) {
              q.tri(p(i, 0), p(i + 1, 0), [cx + dir * 0.012 * MX, cy, cz], c)
              q.quad(p(i + 1, 0), p(i, 0), p(i, deep), p(i + 1, deep), c)
            }
          } else
            q.box((x - dir * (back + deep / 2)) * MX, (y - grow) * MY, m * z * MZ, deep * MX, (h + grow * 2) * MY, (w + grow * 2) * MZ, c, {
              bottom: true
            })
        }
      })
    }
    if (o.ramka) draw(0.03, 0.03, o.ramka, 0)
    draw(0, 0, color, neon)
    return this
  }

  /** Skośne lampy na zaokrąglonych rogach maski: cztery punkty [f, y, z w metrach] dosunięte do blachy od zewnątrz */
  skos(pts: readonly [Vec, Vec, Vec, Vec], color = '#d3e2f6', neon = 0.75): this {
    const at = ([f, y, z]: Vec): Vec => [this.x(f), y * MY, z * MZ]
    const [a, c] = [at(pts[0]), at(pts[2])]
    let [b, d] = [at(pts[1]), at(pts[3])]
    const u: Vec = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const w: Vec = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]
    let n: Vec = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const size = Math.hypot(...n) * (n[0] < 0 ? -1 : 1)
    if (size < 0) [b, d] = [d, b]
    n = [n[0] / size, n[1] / size, n[2] / size]
    const range = (i: 0 | 1 | 2): [number, number] => [Math.min(...pts.map(p => p[i])), Math.max(...pts.map(p => p[i]))]
    const [[f0, f1], [y0, y1], [z0, z1]] = [range(0), range(1), range(2)]
    let push = -Infinity
    for (let i = 0; i <= 6; i++) {
      const ring = this.ring(f0 + ((f1 - f0) * i) / 6)
      for (let j = 0; j < 16; j++) {
        const [p, q, t] = [ring[j >> 2]!, ring[(j >> 2) + 1]!, (j % 4) / 4]
        const v: Vec = [p[0], p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
        if (v[1] < y0 * MY || v[1] > y1 * MY || v[2] < z0 * MZ || v[2] > z1 * MZ) continue
        push = Math.max(push, (v[0] - a[0]) * n[0] + (v[1] - a[1]) * n[1] + (v[2] - a[2]) * n[2])
      }
    }
    const out = (Number.isFinite(push) ? push : 0) + 0.003
    const o = (p: Vec): Vec => [p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out]
    return this.look({neon, gloss: 0.9}, () => this.both(o(a), o(b), o(c), o(d), color))
  }

  /** Pas po obu bokach od f0 do f1 między wysokościami y0 i y1 w metrach */
  pas(f0: number, f1: number, y0: number, y1: number, color: string, o: {lift?: number; neon?: number; gloss?: number} = {}): this {
    const lift = (o.lift ?? 0.02) * MZ
    const fs = [f0, ...this.#cols.map(c => c.f).filter(f => f > f0 + 0.004 && f < f1 - 0.004), f1]
    this.s.as({season: 'czysty', gloss: o.gloss ?? 0.4, neon: o.neon ?? 0}, () => {
      let [from, za, zb] = [f0, this.bok(f0, y0), this.bok(f0, y1)]
      for (let i = 1; i < fs.length; i++) {
        const [f, na, nb] = [fs[i]!, this.bok(fs[i]!, y0), this.bok(fs[i]!, y1)]
        const next = fs[i + 1]
        // Prosty odcinek rysuje jeden czworokąt, a nie po jednym na każde wycięcie nadkola
        const straight = (a: number, b: number): boolean => Math.abs(a - b) < 6e-4
        if (
          next !== undefined &&
          straight(na, za) &&
          straight(nb, zb) &&
          straight(na, this.bok(next, y0)) &&
          straight(nb, this.bok(next, y1))
        )
          continue
        this.both(
          [this.x(from), y0 * MY, za + lift],
          [this.x(f), y0 * MY, na + lift],
          [this.x(f), y1 * MY, nb + lift],
          [this.x(from), y1 * MY, zb + lift],
          color
        )
        ;[from, za, zb] = [f, na, nb]
      }
    })
    return this
  }

  /** Szczeliny drzwi i klamki */
  drzwi(fs: readonly number[], klamki: readonly number[] = [], color = CHROM): this {
    const seam = shade(this.color, 0.5)
    const w = 0.012 / this.k.long
    return this.drobne(() => {
      for (const f of fs) {
        const top = this.deck(f) - (this.k.lip ?? 0.09)
        const mid = this.k.crease ?? 0.58
        this.pas(f - w, f + w, this.k.low + 0.06, Math.min(mid, top), seam, {lift: 0.008})
        if (mid < top) this.pas(f - w, f + w, mid, top, seam, {lift: 0.008})
      }
      for (const f of klamki) {
        const y = this.deck(f) - (this.k.lip ?? 0.09) - 0.1
        this.pas(f - 0.09 / this.k.long, f + 0.09 / this.k.long, y, y + 0.035, color, {lift: 0.03, gloss: 0.7})
      }
    })
  }

  /** Zderzak zawinięty na rogach, żeby nie sterczał jak deska. `w` zwęża go na wprost. */
  zderzaki(color: string, y: number, h: number, o: {out?: number; w?: number; przod?: boolean; tyl?: boolean} = {}): this {
    const [y0, y1] = [y * MY, (y + h) * MY]
    const deep = 0.12 * MX
    if (this.detal === 2) return this
    for (const dir of [1, -1] as const) {
      if (dir > 0 ? o.przod === false : o.tyl === false) continue
      const end = dir > 0 ? 1 : 0
      const wrap = end - dir * 0.045
      const out = (o.out ?? 0.07) * MX
      const za = this.half(end) * 0.94 * (o.w ?? 1)
      const zb = Math.max(za + 0.004, this.half(wrap) + 0.035 * MZ)
      const [xa, xb] = [this.czolo(dir, y) + dir * out, this.x(wrap)]
      // Pół zderzaka w rzucie z góry: środek, róg, koniec na boku
      const outer: readonly P2[] = [
        [xa, 0],
        [xa, za],
        [xb, zb]
      ]
      const inner: readonly P2[] = [
        [xa - dir * deep, 0],
        [xa - dir * deep, za - deep * 0.4],
        [xb, zb - deep * 0.8]
      ]
      this.s.as({season: 'czysty', gloss: 0.6}, () => {
        for (let i = 0; i < 2; i++) {
          const v = (p: P2, yy: number): Vec => [p[0], yy, p[1]]
          const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!]
          if (dir > 0) {
            this.both(v(b, y0), v(a, y0), v(a, y1), v(b, y1), color)
            this.both(v(d, y1), v(c, y1), v(b, y1), v(a, y1), shade(color, 1.12))
            if (this.detal < 2) this.both(v(a, y0), v(b, y0), v(c, y0), v(d, y0), shade(color, 0.7))
          } else {
            this.both(v(a, y0), v(b, y0), v(b, y1), v(a, y1), color)
            this.both(v(a, y1), v(b, y1), v(c, y1), v(d, y1), shade(color, 1.12))
            if (this.detal < 2) this.both(v(d, y0), v(c, y0), v(b, y0), v(a, y0), shade(color, 0.7))
          }
        }
      })
    }
    return this
  }

  tablice(y: number, o: {out?: number; przod?: boolean; color?: string; tyl?: number} = {}): this {
    return this.srednie(() => {
      const lift = o.out ?? 0.09
      if (o.przod !== false) {
        this.naklejka(1, y, 0, 0.5, 0.12, o.color ?? this.tablica, {lift})
        this.drobne(() => {
          this.naklejka(1, y + 0.035, 0.02, 0.36, 0.05, '#3a3d46', {lift: lift + 0.01})
        })
      }
      this.naklejka(-1, o.tyl ?? y, 0, 0.5, 0.12, o.color ?? this.tablica, {lift})
    })
  }

  lusterka(f: number, y: number, color = this.color, o: {out?: number; big?: number} = {}): this {
    const k = o.big ?? 1
    // Lusterko wyrasta z krawędzi drzwi, a nie wisi obok auta
    const at = Math.min(y, this.deck(f) + 0.09)
    const z = (this.half(f) * (this.k.flank ?? FLANK)[3]) / MZ + 0.05 + (o.out ?? 0.07) * 0.6
    return this.srednie(() => {
      this.box(f, at, z, 0.1 * k, 0.13 * k, 0.17, color, {para: true, gloss: 0.5})
    })
  }

  /** Obręcz wokół nadkola: plastik terenówki albo błotnik starego auta */
  nadkole(axle: number, color: string, o: {from?: number; to?: number; out?: number; deep?: number; n?: number} = {}): this {
    if (this.detal === 2) return this
    const [r0, r1] = [this.r * (o.from ?? 1.12), this.r * (o.to ?? 1.34)]
    const z = this.half(axle) + (o.out ?? 0.03) * MZ
    const zi = z - (o.deep ?? 0.12) * MZ
    const n = o.n ?? (this.detal ? 4 : 7)
    const [cx, cy, floor] = [this.x(axle), this.r, this.k.low * MY]
    const p = (i: number, r: number, zz: number): Vec => {
      const t = (i / n) * Math.PI
      return [cx - Math.cos(t) * r, Math.max(floor * 0.9, cy + Math.sin(t) * r), zz]
    }
    this.s.as({season: 'czysty', gloss: 0.4}, () => {
      for (let i = 0; i < n; i++) {
        this.both(p(i, r0, z), p(i + 1, r0, z), p(i + 1, r1, z), p(i, r1, z), color)
        this.both(p(i, r1, z), p(i + 1, r1, z), p(i + 1, r1, zi), p(i, r1, zi), shade(color, 1.15))
      }
    })
    return this
  }

  /** Obły błotnik przedwojennego kroju: łuk nad kołem schodzący do progu */
  blotnik(axle: number, r: number, wide: number, color: string, o: {tail?: number; n?: number} = {}): this {
    const n = o.n ?? [8, 5, 3][this.detal]!
    const [cx, cy] = [this.x(axle), this.r]
    const [z0, z1] = [this.half(axle) * 0.72, (this.half(axle) / MZ + wide) * MZ]
    const p = (i: number, k: number, z: number): Vec => {
      const t = -0.12 + (i / n) * (Math.PI + 0.24)
      const long = Math.cos(t) > 0 ? (o.tail ?? 1) : 1
      return [cx - Math.cos(t) * r * MZ * k * long, Math.max(0.012, cy + Math.sin(t) * r * MZ * k), z]
    }
    this.s.as({season: 'czysty', gloss: 0.55}, () => {
      const zm = z1 - (z1 - z0) * 0.3
      for (let i = 0; i < n; i++) {
        this.both(p(i, 1, zm), p(i + 1, 1, zm), p(i + 1, 1, z0), p(i, 1, z0), shade(color, 1.1))
        this.both(p(i, 0.86, z1), p(i + 1, 0.86, z1), p(i + 1, 1, zm), p(i, 1, zm), color)
        if (this.detal < 2) this.both(p(i, 0.74, z1), p(i + 1, 0.74, z1), p(i + 1, 0.86, z1), p(i, 0.86, z1), shade(color, 0.9))
      }
    })
    return this
  }

  /** Leżący walec: rura, reflektor, butla */
  walec(
    f: number,
    y: number,
    z: number,
    r: number,
    long: number,
    color: string,
    o: {along?: 'x' | 'z'; cap?: string; sides?: number; para?: boolean; neon?: number} = {}
  ): this {
    if (this.detal === 2 && r < 0.11) return this
    this.s.as({season: 'czysty', gloss: 0.6, neon: o.neon ?? 0}, q => {
      for (const m of o.para ? [1, -1] : [1])
        q.barrel(this.x(f), y * MY, m * z * MZ, r * MZ, long * (o.along === 'z' ? MZ : MX), color, {
          along: o.along ?? 'x',
          sides: this.detal === 2 ? 4 : (o.sides ?? (this.detal ? 5 : 8)),
          ...(o.cap ? {cap: o.cap} : {})
        })
    })
    return this
  }

  /** Skrzydło na wspornikach */
  spojler(f: number, y: number, wide: number, deep: number, color: string, o: {nogi?: number; koniec?: number; tilt?: number} = {}): this {
    const base = this.deck(f)
    const [x, z, h] = [this.x(f), (wide / 2) * MZ, y * MY]
    const d = (deep / 2) * MX
    const rise = (o.tilt ?? 0.03) * MY
    const t = 0.03 * MY
    this.s.as({season: 'czysty', gloss: 0.5}, q => {
      q.quad([x - d, h + rise, z], [x + d, h, z], [x + d, h, -z], [x - d, h + rise, -z], shade(color, 1.1))
      q.quad([x - d, h + rise - t, -z], [x + d, h - t, -z], [x + d, h - t, z], [x - d, h + rise - t, z], shade(color, 0.7))
      q.quad([x + d, h - t, z], [x + d, h - t, -z], [x + d, h, -z], [x + d, h, z], color)
      q.quad([x - d, h + rise - t, -z], [x - d, h + rise - t, z], [x - d, h + rise, z], [x - d, h + rise, -z], color)
    })
    this.both([x - d, h + rise - t, z], [x + d, h - t, z], [x + d, h, z], [x - d, h + rise, z], color)
    if (this.detal < 2) this.box(f, base - 0.03, o.nogi ?? wide * 0.3, deep * 0.45, y - base + 0.03, 0.05, color, {para: true})
    if (o.koniec) this.box(f, y - o.koniec * 0.45, wide / 2, deep * 1.15, o.koniec, 0.03, color, {para: true})
    return this
  }
}

/** Zwykłe zaokrąglenie narożników w rzucie z góry */
const PLAN: readonly Para[] = [
  [0, 0.86],
  [0.035, 0.98],
  [0.12, 1],
  [0.88, 1],
  [0.96, 0.95],
  [1, 0.82]
]

export function zbuduj(p: Projekt, color: string, detal: Detal, kola = true, tablica?: string, otwarte = false): Auto {
  const a = new Auto(p.skrzydla && !otwarte ? {...p.k, ...p.skrzydla} : p.k, color, detal, tablica, otwarte)
  a.blacha().kabina()
  if (kola) a.kola()
  p.detale?.(a)
  return a
}

/** To samo auto ze zgaszonymi światłami */
export function zgas(lit: Shape): Shape {
  const s = new Shape()
  s.position.push(...lit.position)
  s.normal.push(...lit.normal)
  s.color.push(...lit.color)
  lit.fx.forEach((v, i) => s.fx.push(i % 4 === 0 && v > 127 ? 0 : v))
  return s
}
