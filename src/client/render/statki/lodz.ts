import {Shape, shade, type Vec} from '../kit.ts'
import {linesOf} from '../models/litery.ts'

// Kadłub opisuje się dwiema liniami, jak na planie szkutniczym: z góry (szerokość) i z boku (pokład).
// Wzdłuż liczymy w ułamkach długości: 0 to rufa, 1 dziób. Wysokości są w polach nad linią wody.

export type P2 = readonly [number, number]

export type RodzajCzesci = 'zagiel' | 'wioslo' | 'sruba' | 'kolo' | 'radar' | 'wieza' | 'bandera' | 'dym' | 'rampa'

/** Ruchoma część statku. Bryła jest wspólna dla takich samych części, więc da się ją rysować kopiami. */
export interface StatekPart {
  kind: RodzajCzesci
  /** Bryła wokół swojej osi obrotu, w położeniu spoczynkowym skierowana w +X (żagiel i bandera w -X). Dym jest samym punktem. */
  shape: Shape | null
  x: number
  y: number
  z: number
  axis: 'x' | 'y' | 'z'
  /** Obrót wokół pionu w spoczynku: tylna wieża patrzy w tył */
  turn: number
  /** Żagiel i wieża: najdalszy wychył w radianach. Wiosło: połowa zamachu. */
  swing?: number
  /** Śruba, koło łopatkowe i radar: obroty na sekundę przy pełnej prędkości. Dym: gęstość 0-1. Pagaj: przechył, przy którym pióro jest w wodzie. */
  rate?: number
  /** Wiosło: 1 prawa burta (+Z), -1 lewa, a bez strony to pagaj z dwoma piórami */
  side?: 1 | -1
  /** Wiosło: gdzie je złapać, w górę i do środka łodzi od dulki */
  grip?: readonly [number, number]
  /** Żagiel wybrzuszony w +Z: przy wietrze z drugiej burty odbij go skalą z = -1 */
  belly?: boolean
}

export interface StatekSeat {
  x: number
  /** Tu są stopy, a gdy siedzi, to siedzisko */
  y: number
  z: number
  /** Dokąd patrzy: 0 to dziób, rośnie w stronę prawej burty */
  angle: number
  sit: boolean
  /** Rumpel albo dźwignia dla bliższej ręki; dwa punkty to lewa i prawa */
  trzyma?: readonly Vec[]
}

export interface Kadlub {
  /** Długość i szerokość po pokładzie, w polach */
  l: number
  w: number
  /** Zanurzenie */
  draft: number
  /** Widok z góry: [miejsce, ułamek połowy szerokości] */
  plan: readonly P2[]
  /** Widok z boku: [miejsce, wysokość pokładu]. Dwa wpisy w tym samym miejscu to uskok. */
  deck: readonly P2[]
  /** Nadburcie nad pokładem */
  wall?: number | readonly P2[]
  /** Górna krawędź burty wprost; wtedy nadburcie to różnica między nią a pokładem */
  sheer?: readonly P2[]
  /** O ile linia wody jest cofnięta pod pokład: na rufie i na dziobie */
  rake?: P2
  /** Szerokość na wodzie w ułamku pokładu: w środku i na dziobie */
  flare?: P2
  /** Płaskość dna: 0 ostre, 1 jak balia */
  keel?: number
  /** Kolor kadłuba, gdy nie ten wybrany przez gracza */
  hull?: string
  under?: string
  /** Pas pod relingiem */
  wale?: string
  rail?: string
  /** Kolor pokładu; 'kadlub' znaczy taki jak burta */
  floor?: string
  /** Na ile desek dzieli się połowa pokładu */
  planks?: number
  /** Grubość burty */
  thick?: number
  gloss?: number
  /** Własny kolor poszycia: pas 0 dno, 1 obło, 2 burta, 3 pas pod relingiem */
  paint?: (strip: number, f: number, color: string) => string | undefined
}

export const LINIA = 0.012
const WALE = 0.74
/** O ile którego poziomu dotyczy wychylenie dziobu: od dna po reling */
const LEAN = [1.5, 1.5, 1.2, 1, 0.26, 0, 0, 0] as const

/** Wartość z listy [miejsce, wartość]. W uskoku lewa strona, a z `right` prawa. */
export const lerp = (list: readonly P2[], f: number, right = false): number => {
  const n = list.length
  let i = 0
  while (i < n && (right ? list[i]![0] <= f : list[i]![0] < f)) i++
  if (i === 0) return list[0]![1]
  if (i === n) return list[n - 1]![1]
  const [a, b] = [list[i - 1]!, list[i]!]
  return a[1] + ((b[1] - a[1]) * (f - a[0])) / (b[0] - a[0])
}

interface Wrega {
  f: number
  y: number
  wall: number
  /** Wysokość pasa pod relingiem; w uskoku wspólna dla obu stron, żeby burta nie miała szpary */
  belt: number
}

/** Jeden statek w budowie: dziób w +X, linia wody na y = 0 */
export class Lodz {
  readonly s = new Shape()
  readonly parts: StatekPart[] = []
  readonly seats: StatekSeat[] = []
  /** Żarówki świateł pozycyjnych */
  readonly lights: {x: number; y: number; z: number; color: string}[] = []
  readonly k: Kadlub
  readonly color: string
  /** Sama sylwetka, bez drobiazgów */
  readonly far: boolean

  constructor(k: Kadlub, color: string, far: boolean) {
    this.k = k
    this.color = color
    this.far = far
    this.s.look({season: 'czysty'})
  }

  /** Miejsce wzdłuż kadłuba; `lean` 1 to linia wody */
  x(f: number, lean = 0): number {
    const {l, rake = [0, 0]} = this.k
    const [stern, bow] = [-l / 2 + rake[0] * lean, l / 2 - rake[1] * lean]
    return stern + (bow - stern) * f
  }

  half(f: number): number {
    return (this.k.w / 2) * lerp(this.k.plan, f)
  }

  deck(f: number, right = false): number {
    return lerp(this.k.deck, f, right)
  }

  wall(f: number, right = false): number {
    const {wall = 0, sheer} = this.k
    if (sheer) return Math.max(0, lerp(sheer, f, right) - this.deck(f, right))
    return typeof wall === 'number' ? wall : lerp(wall, f, right)
  }

  /** Górna krawędź burty */
  top(f: number): number {
    return this.deck(f) + this.wall(f)
  }

  flare(f: number): number {
    const [mid, bow] = this.k.flare ?? [0.86, 0.6]
    return f < 0.6 ? mid : mid + ((bow - mid) * (f - 0.6)) / 0.4
  }

  #ring({f, y, wall, belt}: Wrega): Vec[] {
    const {k} = this
    const w = this.half(f)
    const fl = this.flare(f)
    const top = Math.max(LINIA + 0.004, y + wall)
    const d = k.draft * (f > 0.8 ? 1 - ((f - 0.8) / 0.2) * 0.45 : f < 0.12 ? 0.75 + f * 2.08 : 1)
    const t = Math.min(k.thick ?? 0.028, w)
    const at = (level: number, py: number, z: number): Vec => [this.x(f, LEAN[level]), py, z]
    const out = [
      at(0, -d, 0),
      at(1, -d, w * fl * (k.keel ?? 0.4)),
      at(2, -d * 0.42, w * fl * 0.92),
      at(3, LINIA, w * fl),
      at(4, belt, w * (fl + (1 - fl) * 0.82)),
      at(5, top, w),
      at(6, top, w - t)
    ]
    // Pokład leży niżej niż reling, a burta schodzi się ku wodzie, więc jest krótszy i węższy
    const low = Math.max(LINIA, Math.min(top, y))
    const [p, q] = low < belt ? [out[3]!, out[4]!] : [out[4]!, out[5]!]
    const u = q[1] - p[1] < 1e-5 ? 1 : (low - p[1]) / (q[1] - p[1])
    const end = wall > 0.004 ? (f < 0.001 ? t * 0.5 : f > 0.999 ? -t * 0.5 : 0) : 0
    const inner: Vec = [p[0] + (q[0] - p[0]) * u + end, y, Math.max(0, Math.min(w - t, p[2] + (q[2] - p[2]) * u - t * 0.4))]
    out.push(inner)
    const n = this.far ? 1 : (k.planks ?? 3)
    for (let i = 1; i <= n; i++) out.push([inner[0], y, inner[2] * (1 - i / n)])
    return out
  }

  #made: {list: Wrega[]; rings: Vec[][]} | null = null
  /** Wręgi i ich przekroje, liczone raz */
  get #szkielet(): {list: Wrega[]; rings: Vec[][]} {
    if (!this.#made) {
      const list = this.#wregi()
      this.#made = {list, rings: list.map(q => this.#ring(q))}
    }
    return this.#made
  }

  #wregi(): Wrega[] {
    const {k} = this
    const belt = (y: number, wall: number): number => LINIA + (Math.max(LINIA + 0.004, y + wall) - LINIA) * WALE
    const steps = [k.deck, k.sheer ?? [], typeof k.wall === 'object' ? k.wall : []]
    // Na 0,6 zaczyna się rozchylenie dziobu, więc tam też burta się załamuje
    const fs = [...new Set([0, 0.6, 1, ...k.plan.map(p => p[0]), ...steps.flatMap(list => list.map(p => p[0]))])].sort((a, b) => a - b)
    return fs.flatMap(f => {
      const one = (right: boolean): Wrega => {
        const [y, wall] = [this.deck(f, right), this.wall(f, right)]
        return {f, y, wall, belt: belt(y, wall)}
      }
      const left = one(false)
      // Uskok to dwie wręgi w tym samym miejscu
      if (!steps.some(list => list.filter(p => p[0] === f).length > 1)) return [left]
      const right = one(true)
      left.belt = right.belt = Math.min(left.belt, right.belt)
      return [left, right]
    })
  }

  /** Ten sam czworokąt na obu burtach, zagięty po tej samej przekątnej; punkty podaje się dla prawej */
  both(a: Vec, b: Vec, c: Vec, d: Vec, color: string, glow = 0): this {
    const m = (p: Vec): Vec => [p[0], p[1], -p[2]]
    this.s.quad(a, b, c, d, color, glow).quad(m(a), m(d), m(c), m(b), color, glow)
    return this
  }

  /** Płat w poprzek, od burty do burty, licem na dziób (1) albo na rufę (-1) */
  #across(low: Vec, high: Vec, dir: 1 | -1, color: string): void {
    const g = (p: Vec): Vec => [p[0], p[1], p[2] * dir]
    const l = (p: Vec): Vec => [p[0], p[1], -p[2] * dir]
    this.s.quad(g(low), l(low), l(high), g(high), color)
  }

  /** Poszycie, nadburcie, pokład i pawęż */
  kadlub(): this {
    const {k, s, far} = this
    const hull = k.hull ?? this.color
    const under = k.under ?? '#9c3b32'
    const wale = k.wale ?? shade(hull, 1.14)
    const rail = k.rail ?? shade(hull, 0.72)
    const floor = k.floor === 'kadlub' ? shade(hull, 1.1) : (k.floor ?? '#c99c62')
    const {list, rings} = this.#szkielet
    const tone = (i: number, f: number): string => {
      if (i < 4) {
        const own = k.paint?.([0, 1, 1, 2][i]!, f, hull)
        if (own) return own
      }
      if (i === 4) return k.paint?.(3, f, hull) ?? wale
      if (i < 3) return i === 2 ? under : shade(under, 0.86)
      if (i === 3) return hull
      if (i === 5) return rail
      if (i === 6) return shade(hull, 0.84)
      return (i - 7) % 2 ? shade(floor, 0.92) : floor
    }
    // Z daleka nie widać dna ani wnętrza burty
    const skip = (i: number): boolean => far && (i < 2 || i === 6)
    s.as({gloss: k.gloss ?? 0.45}, () => {
      for (let c = 1; c < list.length; c++) {
        const [a, b] = [list[c - 1]!, list[c]!]
        const [A, B] = [rings[c - 1]!, rings[c]!]
        const mid = (a.f + b.f) / 2
        if (b.f - a.f < 1e-4) {
          this.#uskok(A, B, shade(hull, 0.95))
          continue
        }
        for (let i = 0; i < A.length - 1; i++) {
          if (skip(i)) continue
          if (i < 7) this.both(A[i]!, B[i]!, B[i + 1]!, A[i + 1]!, tone(i, mid))
          else s.as({gloss: 0.12}, () => this.both(A[i]!, B[i]!, B[i + 1]!, A[i + 1]!, tone(i, mid)))
        }
      }
      for (const [ring, wrega, dir] of [
        [rings[0]!, list[0]!, -1],
        [rings.at(-1)!, list.at(-1)!, 1]
      ] as const) {
        if (ring[5]![2] < 0.004) continue
        for (let i = 1; i < 5; i++) if (!skip(i)) this.#across(ring[i]!, ring[i + 1]!, dir, tone(i, wrega.f))
        if (wrega.wall < 0.005) continue
        const t = k.thick ?? 0.028
        const x = ring[5]![0]
        const [top, low, z] = [ring[5]![1], wrega.y, ring[6]![2]]
        this.#across([ring[7]![0], low, ring[7]![2]], [x - dir * t, top, z], -dir as 1 | -1, shade(hull, 0.84))
        const [l, r] = dir > 0 ? [x - t, x] : [x, x + t]
        s.quad([l, top, z], [r, top, z], [r, top, -z], [l, top, -z], rail)
      }
    })
    return this
  }

  /** Ściana między niższym a wyższym pokładem */
  #uskok(A: Vec[], B: Vec[], color: string): void {
    const up = B[7]![1] > A[7]![1]
    const [low, high] = up ? [A, B] : [B, A]
    const dir = up ? -1 : 1
    if (high[7]![1] - low[7]![1] > 0.002) this.#across(low[7]!, high[7]!, dir, color)
    const [t0, t1] = [Math.min(A[5]![1], B[5]![1]), Math.max(A[5]![1], B[5]![1])]
    if (t1 - t0 < 0.002) return
    // Niższa burta rozchyla się szybciej niż wyższa: bez tego klina między nimi byłaby szpara
    for (const m of [1, -1]) {
      const [p, q, r] = [A[4]!, A[5]!, B[5]!].map((v): Vec => [v[0], v[1], v[2] * m]) as [Vec, Vec, Vec]
      this.s.tri(p, q, r, color).tri(p, r, q, color)
    }
    const forward = A[5]![1] > B[5]![1]
    const [x, o, i] = [A[5]![0], A[5]![2], Math.min(A[6]![2], A[7]![2])]
    // Koniec wyższego nadburcia ma swoją grubość
    for (const m of [1, -1]) {
      const [p, q] = (forward ? [o, i] : [i, o]).map(z => z * m) as [number, number]
      const [a, b] = m > 0 ? [p, q] : [q, p]
      this.s.quad([x, t0, a], [x, t0, b], [x, t1, b], [x, t1, a], color)
    }
  }

  /** Punkt na prawej burcie, na wysokości y; leży dokładnie na poszyciu, także między wręgami */
  skin(f: number, y: number, out = 0): Vec {
    const {list, rings} = this.#szkielet
    let i = 1
    while (i < list.length - 1 && list[i]!.f <= f) i++
    const [a, b] = [list[i - 1]!, list[i]!]
    const [A, B] = [rings[i - 1]!, rings[i]!]
    const u = b.f - a.f < 1e-5 ? 0 : (f - a.f) / (b.f - a.f)
    const k = y < A[4]![1] * (1 - u) + B[4]![1] * u ? 3 : 4
    const [p, q, r, s] = [A[k]!, B[k]!, B[k + 1]!, A[k + 1]!]
    const part = (up: number, all: number): number => (Math.abs(all) < 1e-5 ? 0 : up / all)
    // Płat burty to dwa trójkąty zagięte wzdłuż p-r
    const t = part(y - p[1] * (1 - u) - q[1] * u, r[1] - q[1])
    const [wp, wq, wr, ws] = t <= u ? [1 - u, u - t, t, 0] : this.#nad(y, u, p, r, s, part)
    const mix = (c: 0 | 2): number => p[c] * wp + q[c] * wq + r[c] * wr + s[c] * ws
    return [mix(0), y, mix(2) + out]
  }
  #nad(y: number, u: number, p: Vec, r: Vec, s: Vec, part: (up: number, all: number) => number): [number, number, number, number] {
    const t = part(y - p[1] + (s[1] - r[1]) * u, s[1] - p[1])
    return [1 - t, 0, u, t - u]
  }

  /** Miejsca, w których poszycie załamuje się pod linią o wysokości y(f): wręgi i przekątne płatów */
  #zgiecia(y: (f: number) => number): number[] {
    const {list, rings} = this.#szkielet
    const out = list.map(q => q.f)
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1]!.f, list[i]!.f]
      if (b - a < 1e-4) continue
      const [y0, dy] = [y(a), y(b) - y(a)]
      for (const k of [3, 4]) {
        const [p, r] = [rings[i - 1]![k]![1], rings[i]![k + 1]![1]]
        const u = (y0 - p) / (r - p - dy)
        if (u > 0.001 && u < 0.999) out.push(a + (b - a) * u)
      }
    }
    return out
  }

  /** Napis na obu burtach; `f` to jego środek */
  napis(
    text: string,
    f: number,
    y: number,
    h: number,
    color: string,
    o: {bold?: number; out?: number; burty?: readonly (1 | -1)[]} = {}
  ): this {
    if (this.far) return this
    const slim = (c: string): boolean => c === ' ' || c === 'I' || c === '.'
    const step = (c: string): number => (slim(c) ? 0.6 : 1) * h
    const wide = [...text].reduce((sum, c) => sum + step(c), -0.33 * h)
    const k = h / 6
    const t = ((o.bold ?? 1.05) * k) / 2
    for (const side of o.burty ?? ([1, -1] as const)) {
      const at = (a: number, b: number): Vec => {
        const p = this.skin(f + (a * side) / this.k.l, y + b, o.out ?? 0.007)
        return [p[0], p[1], p[2] * side]
      }
      let x = -wide / 2
      for (const c of text) {
        const shift = slim(c) ? -k * 0.9 : 0
        for (const points of linesOf(c)) {
          for (let i = 1; i < points.length; i++) {
            const [ax, ay] = points[i - 1]!
            const [bx, by] = points[i]!
            const l = Math.hypot(bx - ax, by - ay)
            const [dx, dy] = [((bx - ax) / l) * t, ((by - ay) / l) * t]
            const [x0, y0] = [x + shift + ax * k - dx, ay * k - h / 2 - dy]
            const [x1, y1] = [x + shift + bx * k + dx, by * k - h / 2 + dy]
            this.s.quad(at(x0 + dy, y0 - dx), at(x1 + dy, y1 - dx), at(x1 - dy, y1 + dx), at(x0 - dy, y0 + dx), color)
          }
        }
        x += step(c)
      }
    }
    return this
  }

  /** Pasek na obu burtach: linia ozdobna albo długie okno w kadłubie */
  pas(
    f0: number,
    f1: number,
    y0: number | readonly [number, number],
    y1: number | readonly [number, number],
    color: string,
    o: {n?: number; gap?: number; glow?: number; gloss?: number; out?: number} = {}
  ): this {
    // Wysoki pas przecina załamania burty, więc idzie w kilku wąskich
    const at = (v: number | readonly [number, number]): P2 => (typeof v === 'number' ? [v, v] : v)
    const [low, high] = [at(y0), at(y1)]
    const rows = this.far ? 1 : Math.ceil(Math.max(high[0] - low[0], high[1] - low[1]) / 0.16)
    if (rows > 1) {
      const band = (r: number): P2 => [low[0] + ((high[0] - low[0]) * r) / rows, low[1] + ((high[1] - low[1]) * r) / rows]
      for (let r = 0; r < rows; r++) this.pas(f0, f1, band(r), band(r + 1), color, o)
      return this
    }
    const n = this.far ? Math.min(3, o.n ?? 4) : (o.n ?? 4)
    const gap = this.far ? 0 : (o.gap ?? 0)
    const y = (v: number | readonly [number, number], t: number): number => (typeof v === 'number' ? v : v[0] + (v[1] - v[0]) * t)
    const zgiete = [y0, y1].flatMap(v => this.#zgiecia(f => y(v, (f - f0) / (f1 - f0))))
    const bends = [...new Set(zgiete.map(f => Math.round(((f - f0) / (f1 - f0)) * 1e4) / 1e4))].sort((a, b) => a - b)
    this.s.as({gloss: o.gloss ?? 0.5}, () => {
      for (let i = 0; i < n; i++) {
        const [from, to] = [(i + gap / 2) / n, (i + 1 - gap / 2) / n]
        // Na każdej wrędze burta się załamuje, więc pasek też musi
        const ts = [from, ...bends.filter(t => t > from + 0.002 && t < to - 0.002), to]
        const at = (t: number, v: number | readonly [number, number]): Vec => this.skin(f0 + (f1 - f0) * t, y(v, t), o.out ?? 0.006)
        for (let k = 1; k < ts.length; k++)
          this.both(at(ts[k - 1]!, y0), at(ts[k]!, y0), at(ts[k]!, y1), at(ts[k - 1]!, y1), color, o.glow ?? 0)
      }
    })
    return this
  }

  /** Bulaje na obu burtach; większość świeci nocą */
  bulaje(f0: number, f1: number, y: number, n: number, r: number, color = '#4d7288', frame: string | null = '#d8b25a'): this {
    if (this.far) return this
    const sides = r > 0.03 ? 6 : 4
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? f0 : f0 + ((f1 - f0) * i) / (n - 1)
      for (const m of [1, -1]) {
        const ring = (k: number, out: number): Vec[] =>
          Array.from({length: sides}, (_, j): Vec => {
            const a = (j / sides) * Math.PI * 2 + Math.PI / sides
            const p = this.skin(f + (Math.cos(a) * r * k) / this.k.l, y + Math.sin(a) * r * k, out)
            return [p[0], p[1], p[2] * m]
          })
        const fan = (p: Vec[], c: string, glow: number): void => {
          for (let j = 1; j < sides - 1; j++) this.s.tri(p[0]!, p[m > 0 ? j : j + 1]!, p[m > 0 ? j + 1 : j]!, c, glow)
        }
        if (frame) fan(ring(1.4, 0.004), frame, 0)
        this.s.as({gloss: 0.9}, () => fan(ring(1, 0.008), color, (i * 7 + (m > 0 ? 0 : 3)) % 4 ? 1 : 0))
      }
    }
    return this
  }

  /** Drugi, mniejszy kadłub przesunięty w bok: katamaran, pływak, burta pontonu */
  plywak(k: Kadlub, x: number, z: number, y = 0): this {
    const b = new Lodz(k, this.color, this.far).kadlub()
    this.s.add(b.s, x, y, z)
    return this
  }

  /** Kto tu stoi albo siedzi. Pierwszy jest sternik. */
  miejsce(x: number, y: number, z: number, o: {angle?: number; sit?: boolean; trzyma?: readonly Vec[]} = {}): this {
    this.seats.push({x, y, z, angle: o.angle ?? 0, sit: o.sit ?? false, ...(o.trzyma && {trzyma: o.trzyma})})
    return this
  }

  czesc(kind: RodzajCzesci, shape: Shape | null, x: number, y: number, z: number, o: Partial<StatekPart> = {}): this {
    this.parts.push({kind, shape, x, y, z, axis: 'y', turn: 0, ...o})
    return this
  }

  dym(x: number, y: number, z = 0, rate = 0.5): this {
    return this.czesc('dym', null, x, y, z, {rate})
  }

  /** Drobiazgi, których z daleka nie widać */
  bliski(draw: (s: Shape) => void): this {
    if (!this.far) draw(this.s)
    return this
  }
}

/** Wyrzuca trójkąty bez pola: na ostrym dziobie burty schodzą się w jeden punkt */
export function czysc(s: Shape): Shape {
  const {position: p, normal: n, color: c, fx} = s
  let to = 0
  for (let t = 0; t < p.length; t += 9) {
    if (Math.hypot(n[t]!, n[t + 1]!, n[t + 2]!) < 0.5) continue
    if (to !== t) {
      for (let i = 0; i < 9; i++) {
        p[to + i] = p[t + i]!
        n[to + i] = n[t + i]!
        c[to + i] = c[t + i]!
      }
      for (let i = 0; i < 12; i++) fx[(to / 9) * 12 + i] = fx[(t / 9) * 12 + i]!
    }
    to += 9
  }
  p.length = n.length = c.length = to
  fx.length = (to / 9) * 12
  return s
}

export interface ProjektStatku {
  k: Kadlub
  rys: (a: Lodz) => void
}
