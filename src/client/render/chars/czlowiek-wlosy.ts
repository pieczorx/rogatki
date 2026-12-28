import type {BeardId, HairId} from '../../../shared/ludzie.ts'
import {hash} from '../../../shared/random.ts'
import {shade} from '../kit.ts'
import {B} from './bones.ts'
import {type Clay, type P2, type P3, type Ring, ringAt, type Skin, unit} from './clay.ts'
import {blend} from './czlowiek-twarz.ts'
import type {HumanRig} from './krawiec.ts'

type Part = ReturnType<Clay['part']>
const {PI, abs, cos, max, min, sin} = Math
const TAU = PI * 2

/**
 * Fryzjer. Wysokości liczy od brody w jednostkach zwykłej głowy (oczy 11, czoło 16, czubek 21),
 * a kąty od czoła: 0 = przód, π/2 = ucho, π = potylica, zawsze symetrycznie.
 */
class Barber {
  readonly rig: HumanRig
  readonly c: Clay
  readonly k: number
  readonly color: string
  readonly shadow: string
  readonly light: string
  /** Nad tą wysokością siedzi czapka, więc włosów tam nie ma */
  readonly roof: number
  /** Jak daleko z tyłu są plecy */
  readonly deep: number

  constructor(rig: HumanRig, k: number) {
    this.rig = rig
    this.c = rig.c
    this.k = k
    this.color = rig.tone.hair
    this.shadow = shade(rig.tone.hair, 0.84)
    this.light = shade(rig.tone.hair, 1.14)
    this.roof = rig.hides('wlosy-gora') ? 17 : Infinity
    this.deep = max(...rig.torso.filter(r => r.y > rig.wear.waist).map(r => r.b)) + 1.6
  }

  get capped(): boolean {
    return this.roof < Infinity
  }

  y(up: number): number {
    return this.rig.chin + up * this.k
  }

  /** Punkt nad skórą głowy */
  on(up: number, a: number, out: number): P3 {
    const r: Ring = ringAt(this.c.skull, this.y(up))
    const e = 2 / (r.pow ?? 2.3)
    const pow = (v: number): number => Math.sign(v) * abs(v) ** e
    const s = pow(cos(a))
    return [pow(sin(a)) * (r.x + out * this.k), this.y(up), (r.z ?? 0) + s * ((s > 0 ? r.f : r.b) + out * this.k)]
  }

  /** Kolejne pasma mają trochę inną jasność, bo inaczej fryzura wygląda jak kask */
  tint(i: number): string {
    return [this.color, this.light, this.color, this.shadow][hash(i, 9) % 4]!
  }

  /**
   * Czepek włosów: `line` to linia włosów (wysokość dla kąta), `grow` grubość od dołu (0) do czubka (1).
   * `jag` mówi, jak bardzo pasma odstają nierówno.
   */
  cap(o: {
    line: (a: number) => number
    /** Trzeci argument to pełny kąt, dla fryzur niesymetrycznych */
    grow: (t: number, a: number, around: number) => number
    /** Gdzie włosy się kończą od góry; domyślnie zarastają cały czubek */
    top?: number
    cols?: number
    rows?: number
    jag?: number
    seed?: number
    color?: string
  }): void {
    const {c} = this
    const cols = o.cols ?? 14
    const rows = o.rows ?? 5
    const [jag, seed] = [o.jag ?? 0.3, o.seed ?? 1]
    const high = min(o.top ?? 20.2, this.roof)
    const open = this.capped || o.top !== undefined
    const paint = (i: number): string => (o.color ? (i % 3 ? o.color : shade(o.color, 0.93)) : this.tint(i))
    const spot = (i: number, k: number): P3 => {
      const a = ((i + 0.5) / cols) * TAU
      const side = a > PI ? TAU - a : a
      const wild = ((hash(i % cols, k, seed) % 100) / 50 - 1) * jag
      const from = min(o.line(side) + (k ? 0 : wild * 1.4), high)
      const t = k / rows
      const up = from + (high - from) * t ** 0.9
      const g = o.top !== undefined && k === rows ? -0.3 : max(0.25, o.grow(t, side, a) + (k ? wild : wild * 0.4))
      const p = this.on(up, a, this.capped ? min(g, 0.3 + max(0, high - up) * 0.45) : g)
      return [p[0], p[1] + (open ? 0 : g * t * t * 0.8 * this.k), p[2]]
    }
    c.bone(B.HEAD)
    for (let i = 0; i < cols; i++) {
      const j = (i + 1) % cols
      for (let k = 0; k < rows; k++) c.quad(spot(i, k), spot(j, k), spot(j, k + 1), spot(i, k + 1), paint(i + (k > 2 ? 20 : 0)))
      if (open) continue
      const top = spot(i, rows)
      c.tri(top, spot(j, rows), [0, max(this.y(21) + o.grow(1, 0, 0) * this.k, top[1] + 0.3), -0.4], paint(i + 40))
    }
    // Brzeg ma grubość, więc widać, że to włosy, a nie farba
    for (let i = 0; i < cols; i++) {
      const j = (i + 1) % cols
      const inner = (n: number): P3 => {
        const p = spot(n, 0)
        const a = ((n + 0.5) / cols) * TAU
        return [p[0] - sin(a) * 1.1 * this.k, p[1] + 0.3, p[2] - cos(a) * 1.1 * this.k]
      }
      c.quad(inner(i), inner(j), spot(j, 0), spot(i, 0), o.color ? shade(o.color, 0.85) : this.shadow)
    }
  }

  /** Punkt tuż nad głową, gdy patrzy się z jej środka w kierunku `d`: do pasm biegnących przez czubek */
  over(d: P3, out: number): P3 {
    const {rig, k} = this
    const from = this.y(10)
    const inside = (r: number): boolean => {
      const y = from + d[1] * r
      if (y > rig.scalp - 0.3) return false
      const g = ringAt(this.c.skull, y)
      const p = g.pow ?? 2.3
      const z = d[2] * r - (g.z ?? 0)
      return abs((d[0] * r) / g.x) ** p + abs(z / (z > 0 ? g.f : g.b)) ** p < 1
    }
    let [a, b] = [0, 30]
    for (let i = 0; i < 14; i++) {
      const m = (a + b) / 2
      if (inside(m)) a = m
      else b = m
    }
    const r = a + out * k
    return [d[0] * r, from + d[1] * r, d[2] * r]
  }

  /** Pasmo położone na głowie: punkty (wysokość, kąt, odstęp, grubość) */
  sweep(list: readonly (readonly [number, number, number, number])[], color = this.color, sides = 5): void {
    if (list.some(p => p[0] > this.roof - 0.6)) return
    this.lock(
      list.map(([up, a, out, r]) => ({p: this.on(up, a, out), r: r * this.k})),
      color,
      sides
    )
  }

  ball(at: P3, r: number | P3, color = this.color, sides = 7, rings = 4): void {
    const size: P3 = typeof r === 'number' ? [r, r, r] : r
    this.c.ball(at, size.map(v => v * this.k) as P3, color, {sides, rings})
  }

  /** Włosy tak krótkie, że to bardziej cień niż fryzura; `mix` mówi, ile w nim skóry */
  shaved(mix: number, top?: number): void {
    const {skin, hair} = this.rig.tone
    // Te same kąty co ścianki czaszki, więc skóra nigdzie nie wychodzi na wierzch
    this.cap({line: LINE, grow: () => 0.42, jag: 0.02, cols: 12, rows: 5, color: blend(skin, hair, mix), ...(top && {top})})
  }

  /**
   * Okrągła chmura włosów z otworem na twarz: `size` to jej promień, a `open` kąt otworu liczony od tyłu głowy.
   * Zwykły czepek nie umie być szerszy od głowy tuż nad uchem.
   */
  cloud(size: number, open: number, jag: number, cols = 16, rows = 7): void {
    const {c, k} = this
    const mid: P3 = [0, this.y(12.6), -2.4 * k]
    const tilt = 0.62
    const dir = (row: number, i: number): P3 => {
      const f = (open * row) / rows
      const a = ((i + (row % 2) * 0.5) / cols) * TAU
      const [u, v, w] = [sin(f) * cos(a), sin(f) * sin(a), cos(f)]
      // Oś chmury patrzy w tył i trochę w górę
      return [u, v * cos(tilt) + w * sin(tilt), v * sin(tilt) - w * cos(tilt)]
    }
    const spot = (row: number, i: number): P3 => {
      const d = dir(row, i % cols)
      if (row === rows) return this.over(unit([d[0], d[1] + 0.12, d[2]]), 0.2)
      const r = (size + ((hash(row, i % cols, 11) % 100) / 50 - 1) * jag) * k
      const y = min(mid[1] + d[1] * r, this.capped ? this.y(this.roof) : Infinity)
      return [mid[0] + d[0] * r, y, mid[2] + d[2] * r * 0.94]
    }
    c.bone(B.HEAD)
    const back = dir(0, 0)
    const pole: P3 = [0, mid[1] + back[1] * size * k, mid[2] + back[2] * size * k]
    for (let i = 0; i < cols; i++) c.tri(pole, spot(1, i + 1), spot(1, i), this.tint(i))
    for (let row = 1; row < rows; row++)
      for (let i = 0; i < cols; i++) {
        const [a, b, p, q] = [spot(row, i), spot(row, i + 1), spot(row + 1, i), spot(row + 1, i + 1)]
        // Co drugi rząd jest przesunięty o pół oczka, więc ścianki wychodzą trójkątne jak w diamencie
        if (row % 2) c.tri(a, b, p, this.tint(row * 31 + i)).tri(b, q, p, this.tint(row * 31 + i + 90))
        else c.tri(a, q, p, this.tint(row * 31 + i)).tri(a, b, q, this.tint(row * 31 + i + 90))
      }
  }

  /** Przywiązuje pasmo do kości ogona, które u człowieka wiszą na głowie: kucyk i warkocz bujają się przy chodzeniu */
  swing(points: readonly P3[]): void {
    const {pivot} = this.rig
    const at = (t: number): P3 => points[Math.round((points.length - 1) * t)]!
    pivot[B.TAIL1] = at(0)
    pivot[B.TAIL2] = at(0.4)
    pivot[B.TAIL3] = at(0.7)
    const [y1, y2, y3] = [at(0)[1], at(0.4)[1], at(0.7)[1]]
    this.c.bone(p => {
      if (p[1] > y2) return [B.TAIL1, B.TAIL2, min(1, max(0, (y1 - p[1]) / (y1 - y2 || 1) - 0.4) * 1.6)]
      return [B.TAIL2, B.TAIL3, min(1, max(0, (y2 - p[1]) / (y2 - y3 || 1) - 0.3) * 1.4)]
    })
  }

  /** Warkocz: sploty na zmianę z lewej i prawej, na końcu gumka i pędzelek */
  braid(points: readonly P3[], r: number, tie = '#c8372d'): void {
    const {c, k} = this
    points.slice(0, -2).forEach((p, i) => {
      const s = i % 2 ? 1 : -1
      const size = r * (1 - (i / points.length) * 0.35)
      c.ball([p[0] + s * size * 0.22 * k, p[1], p[2]], [size * k, size * 0.86 * k, size * 0.82 * k], i % 2 ? this.color : this.light, {
        sides: 6,
        rings: 3
      })
    })
    const [a, b] = [points.at(-2)!, points.at(-1)!]
    c.ball(a, [r * 0.6 * k, r * 0.42 * k, r * 0.6 * k], tie, {sides: 6, rings: 3})
    this.lock(
      [
        {p: a, r: r * 0.42 * k},
        {p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: r * 0.6 * k},
        {p: b, r: r * 0.3 * k}
      ],
      this.color
    )
  }

  /** Pasmo z czubkiem: grzywka, kosmyk, warkocz */
  lock(points: readonly {p: P3; r: number | readonly [number, number]}[], color = this.color, sides = 4): void {
    const last = points.at(-1)!
    const before = points.at(-2)!
    const tip: P3 = [last.p[0] * 2 - before.p[0], last.p[1] * 2 - before.p[1], last.p[2] * 2 - before.p[2]]
    this.c.limb(points, color, {
      sides,
      tip: [last.p[0] + (tip[0] - last.p[0]) * 0.55, last.p[1] + (tip[1] - last.p[1]) * 0.55, last.p[2] + (tip[2] - last.p[2]) * 0.55]
    })
  }

  /** Kępka sterczy z głowy w kierunku (kąt, wysokość), wygięta o `bend` w górę */
  tuft(up: number, a: number, long: number, r: number, o: {rise?: number; turn?: number; color?: string; out?: number} = {}): void {
    const at = this.on(up, a, o.out ?? 0.2)
    const b = a + (o.turn ?? 0)
    const rise = o.rise ?? 0.6
    const flat = cos(rise)
    const l = long * this.k
    const p = (t: number, lift: number): P3 => [
      at[0] + sin(b) * flat * l * t,
      at[1] + sin(rise) * l * t + lift * l,
      at[2] + cos(b) * flat * l * t
    ]
    this.lock(
      [
        {p: at, r: r * this.k},
        {p: p(0.5, 0.06), r: r * 0.72 * this.k},
        {p: p(0.78, 0.04), r: r * 0.4 * this.k}
      ],
      o.color ?? this.color
    )
  }

  /** Długie włosy: górą idą za głową, a na karku i plecach kładą się na tułowiu */
  get hanging(): Skin {
    const from = this.y(3)
    const long = 11 * this.k
    return p => [B.HEAD, B.CHEST, min(0.8, max(0, (from - p[1]) / long))]
  }

  /** Punkt na włosach, które zwisają: wyżej leżą na głowie, a niżej zbiegają się do szyi, ale nie wchodzą w plecy */
  drape(up: number, a: number, grow: number, out = 0): P3 {
    const p = this.on(max(up, 5.5), a, grow + out)
    const y = this.y(up)
    if (up >= 5.5) return [p[0], y, p[2]]
    const low = min(1, (5.5 - up) / 9)
    const narrow = 1 - low * 0.12
    const back = p[2] * narrow
    return [p[0] * narrow, y, back < 0 ? min(back, -this.deep * max(0, -cos(a)) * min(1, low * 2) - out) : back]
  }

  /**
   * Zasłona włosów z tyłu i po bokach, od kąta `from` do ucha po drugiej stronie.
   * `end` to wysokość końcówek (ujemna sięga pleców), `wave` skręca pasma w fale.
   */
  curtain(o: {
    from: number
    end: (a: number) => number
    grow?: number
    cols?: number
    rows?: number
    wave?: number
    jag?: number
    top?: number
  }): void {
    const {c} = this
    const cols = o.cols ?? 10
    const rows = o.rows ?? 5
    const start = o.top ?? 12
    const spot = (i: number, n: number, out: number): P3 => {
      const a = o.from + ((TAU - o.from * 2) * i) / cols
      const side = a > PI ? TAU - a : a
      const end = o.end(side) - (i % 2 ? (o.jag ?? 1.1) : 0) * (n === rows ? 1 : 0)
      const t = n / rows
      const up = start + (end - start) * t
      const sway = (o.wave ?? 0) * sin(t * PI * 2.6 + (i % 3)) * (0.3 + t)
      return this.drape(up, a, (o.grow ?? 1.3) + sway, out)
    }
    c.bone(this.hanging)
    for (let i = 0; i < cols; i++) {
      for (let n = 0; n < rows; n++) {
        const paint = this.tint(i + 7)
        c.quad(spot(i, n + 1, 0), spot(i + 1, n + 1, 0), spot(i + 1, n, 0), spot(i, n, 0), paint)
        if (n) c.quad(spot(i + 1, n + 1, -1.1), spot(i, n + 1, -1.1), spot(i, n, -1.1), spot(i + 1, n, -1.1), this.shadow)
      }
      c.quad(spot(i, rows, -1.1), spot(i + 1, rows, -1.1), spot(i + 1, rows, 0), spot(i, rows, 0), this.shadow)
    }
    for (let n = 0; n < rows; n++) {
      c.quad(spot(cols, n + 1, 0), spot(cols, n + 1, -1.1), spot(cols, n, -1.1), spot(cols, n, 0), this.shadow)
      c.quad(spot(0, n + 1, -1.1), spot(0, n + 1, 0), spot(0, n, 0), spot(0, n, -1.1), this.shadow)
    }
    c.bone(B.HEAD)
  }
}

/** Wartości między podanymi kątami: linia włosów i długość */
const along =
  (...list: readonly P2[]) =>
  (a: number): number => {
    const i = list.findIndex(p => p[0] >= a)
    if (i < 0) return list.at(-1)![1]
    if (!i) return list[0]![1]
    const [p, q] = [list[i - 1]!, list[i]!]
    return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0])
  }

/** Zwykła linia włosów: czoło, zakole, bokobród, nad uchem i kark */
const LINE = along([0, 16.2], [0.7, 16.6], [1.1, 14.2], [1.36, 10], [1.62, 12.4], [2, 7], [PI, 3.6])
/** Włosy zebrane do tyłu: nad uchem gładko, bez bokobrodów */
const PULLED = along([0, 16.6], [0.7, 16.8], [1.15, 14.4], [1.5, 12.6], [1.9, 9], [2.4, 6.4], [PI, 5.4])
/** Skośna, ostra linia dla włosów długich, które zakrywają uszy */
const LONG = along([0, 16.4], [0.6, 15.6], [1, 12.6], [1.3, 9], [1.7, 7], [PI, 4])

const TIE = '#c8372d'

/** Gładko zaczesane włosy pod kucyk, kok i warkocz */
const pulled = (h: Barber): void => h.cap({line: PULLED, grow: t => 0.75 + t * 0.3, jag: 0.1, cols: 16})

/** Kucyk od `base` w dół; `points` to jego droga */
function tail(h: Barber, points: readonly P3[], r: number): void {
  h.swing(points)
  h.lock(
    points.map((p, i) => ({
      p,
      r: [r * [0.55, 1, 1.12, 0.95, 0.6][min(4, i)]! * h.k, r * [0.55, 0.85, 0.9, 0.75, 0.45][min(4, i)]! * h.k] as const
    })),
    h.color,
    6
  )
}

/** Pasma przez czubek głowy od czoła do karku: `x` to odchylenie w bok, a kąt 0 patrzy w przód */
const ridge = (h: Barber, x: number, a: number, out: number): P3 => {
  const flat = Math.hypot(x, 1)
  return h.over([x / flat, sin(a) / flat, cos(a) / flat], out)
}

const HAIR: Record<HairId, (h: Barber) => void> = {
  lysina: () => {},
  zero: h => h.shaved(0.55),
  jez: h => h.cap({line: LINE, grow: () => 0.6, jag: 0.16}),
  krotkie: h => {
    h.cap({line: LINE, grow: t => 0.8 + t * 0.9})
    for (const [a, up, long, turn] of [
      [-0.62, 16.2, 4.4, 1.2],
      [-0.24, 16.4, 5, 1.1],
      [0.16, 16.4, 5.2, 0.9],
      [0.56, 16.2, 4.2, 0.8]
    ] as const)
      if (!h.capped) h.tuft(up, a, long, 1.7, {rise: 0.5, turn, color: h.light})
  },
  jaskinia: h => {
    h.cap({
      line: along([0, 15.4], [0.7, 15.2], [1.1, 11], [1.4, 7], [1.8, 6], [PI, 3]),
      grow: (t, a) => 1.7 + t * 1.2 + (a > 1.2 ? 0.8 : 0),
      jag: 0.7,
      seed: 3
    })
    h.curtain({from: 1.18, end: along([1.2, 1.4], [1.8, -2.4], [PI, -6]), grow: 2, jag: 2.4, wave: 0.5, cols: 11, top: 11})
    for (const [a, up, long, rise] of [
      [-0.95, 14.6, 4.6, -0.7],
      [-0.5, 16, 4.4, -0.9],
      [-0.08, 16.4, 3.6, -0.8],
      [0.36, 16.2, 4.8, -0.95],
      [0.86, 14.8, 4.4, -0.7]
    ] as const)
      if (!h.capped || up < 15) h.tuft(up, a, long, 1.7, {rise, color: h.tint(up * 10), out: 0.9})
    for (const [a, up, long, rise] of [
      [1.35, 12, 4.6, 0.1],
      [-1.35, 11, 5, -0.1],
      [1.9, 9, 4.6, -0.2],
      [-1.9, 10, 4.6, 0],
      [2.6, 12, 4.4, 0.2],
      [-2.5, 13, 4.6, 0.3]
    ] as const)
      h.tuft(up, a, long, 2, {rise, color: h.tint(up), out: 0.8})
    if (h.capped) return
    for (const [a, long, rise] of [
      [0.4, 4.4, 1],
      [-0.7, 5, 0.9],
      [2, 4.6, 0.9],
      [-2.4, 5.2, 0.8],
      [1.2, 4.2, 0.7]
    ] as const)
      h.tuft(18.6, a, long, 2, {rise, color: h.tint(long * 10), out: 1.2})
    // Kość jako spinka: moda sprzed trzydziestu tysięcy lat
    const y = h.y(23.6)
    const bone = '#f3ead2'
    h.c.limb(
      [
        {p: [-6.4 * h.k, y - 1.2, 0.4], r: 0.75},
        {p: [6.4 * h.k, y + 1, 0.4], r: 0.75}
      ],
      bone,
      {sides: 6}
    )
    for (const s of [-1, 1])
      for (const d of [-0.8, 0.8]) h.c.ball([s * 6.9 * h.k, y + s * 1.1 + d, 0.4], [1.1, 1.05, 1], bone, {sides: 6, rings: 4})
  },
  przedzialek: h => {
    // Przedziałek po lewej: dłuższa strona leży wyżej i spływa na czoło
    h.cap({line: LINE, grow: (t, _, a) => 0.8 + t * (a > 0.5 && a < 1.9 ? 0.5 : 1.6), jag: 0.12, cols: 16})
    h.sweep(
      [
        [17.4, 0.62, 0.9, 1.2],
        [17.2, 0.1, 1.8, 1.8],
        [16.2, -0.5, 1.6, 1.9],
        [14, -0.98, 1.1, 1.3]
      ],
      h.light
    )
    h.sweep([
      [18.6, 0.7, 1, 1.4],
      [18.6, 0, 2.2, 2.2],
      [17.8, -0.7, 2, 2.2],
      [15.4, -1.2, 1.2, 1.4]
    ])
    h.sweep(
      [
        [17.2, 0.8, 0.6, 1],
        [15.8, 1.1, 0.8, 1.2],
        [13.4, 1.3, 0.7, 0.8]
      ],
      h.shadow
    )
  },
  zaczeska: h => {
    h.cap({line: LINE, grow: t => 0.9 + sin(t * PI) * 0.5, top: 14.4, rows: 3, jag: 0.14})
    if (h.capped) return
    // Pięć pasm, które pamiętają lepsze czasy, i jedno, które się wyrwało
    for (const z of [-0.5, -0.2, 0.1, 0.4, 0.66]) {
      const flat = Math.hypot(1, z)
      const p = (a: number, out: number): P3 => h.over([cos(a) / flat, sin(a) / flat, z / flat], out)
      h.lock(
        [0.42, 0.9, 1.45, 2, 2.5].map((a, i) => ({p: p(a + z * 0.12, 0.25), r: [0.75 - i * 0.07, 0.3] as const})),
        z > 0.3 ? h.light : h.color
      )
    }
    const up = h.over([-0.2, 0.96, 0.1], 0.1)
    h.lock(
      [
        {p: up, r: 0.35},
        {p: [up[0] - 1.6, up[1] + 3.4, up[2]], r: 0.3},
        {p: [up[0] - 4.6, up[1] + 4.2, up[2] + 0.6], r: 0.2}
      ],
      h.light
    )
  },
  wianuszek: h => {
    h.cap({line: LINE, grow: t => 1 + sin(t * PI) * 0.9, top: 14.6, rows: 3, jag: 0.35, cols: 16})
    for (const s of [-1, 1])
      for (const [up, long] of [
        [11, 3.6],
        [8.6, 3]
      ] as const)
        h.tuft(up, s * 1.95, long, 1.5, {rise: 0.35, color: h.light})
  },
  garnek: h => {
    h.cap({line: LINE, grow: () => 0.4, jag: 0.06, rows: 3, color: h.shadow, top: 14})
    h.cap({line: along([0, 14.6], [1, 14], [1.5, 12], [PI, 10.6]), grow: t => 2 - (1 - t) * 0.3 + t * 0.4, jag: 0.12, cols: 16})
  },
  grzywka: h => {
    h.cap({line: LINE, grow: t => 1.1 + t * 0.8, jag: 0.2})
    for (const [i, a] of [-0.95, -0.58, -0.2, 0.18, 0.56, 0.94].entries())
      h.sweep(
        [
          [16.2, a * 0.8, 1, 1.7],
          [14.6, a, 1.7, 2.1],
          [12.6 - (i % 2) * 0.8, a * 1.08 + 0.05, 1.9, 1.5]
        ],
        h.tint(i * 3)
      )
    h.curtain({from: 1.35, end: along([1.3, 4], [PI, 1]), grow: 1.4, jag: 1.2, rows: 3, cols: 9, top: 10})
  },
  czupryna: h => {
    h.cap({line: LINE, grow: (t, a) => 1.2 + t * 2 + (a > 2 ? 0.4 : 0), jag: 0.5, seed: 6})
    if (h.capped) return
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4
      const up = 19 - (i % 4) * 1.5
      h.tuft(up, a, 4.6 + (i % 3) * 0.8, 1.9, {rise: 0.5 + (i % 5) * 0.16, turn: ((i % 3) - 1) * 0.7, color: h.tint(i), out: 1.4})
    }
  },
  kolce: h => {
    h.cap({line: LINE, grow: t => 0.8 + t * 0.4, jag: 0.12})
    if (h.capped) return
    for (const [n, a, up, rise] of [
      [5, 0, 17.6, 0.95],
      [7, 0.4, 18.8, 1.15],
      [6, 0.2, 16, 0.55]
    ] as const)
      for (let i = 0; i < n; i++) {
        const at = n === 5 ? (i - 2) * 0.42 : a + (i / n) * TAU
        if (n === 6 && cos(at) > 0.2) continue
        h.tuft(up, at, 6.4, 1.7, {rise, color: i % 2 ? h.color : h.light, out: 0.4})
      }
  },
  irokez: h => {
    h.shaved(0.35)
    const n = 9
    for (let i = 0; i < n; i++) {
      const a = 0.62 + (i / (n - 1)) * 2.35
      if (h.capped && a < 2.8) continue
      const long = 5.4 + sin((i / (n - 1)) * PI) * 3
      const [p, q, r] = [ridge(h, 0, a, -0.4), ridge(h, 0, a + 0.05, long * 0.55), ridge(h, 0, a + 0.12, long * 0.82)]
      const u: P3 = [1, 0, 0]
      h.c.limb(
        [
          {p, r: [2.3 * h.k, 1.2 * h.k]},
          {p: q, r: [1.9 * h.k, 0.95 * h.k]},
          {p: r, r: [1.1 * h.k, 0.6 * h.k]}
        ],
        i % 2 ? h.color : h.light,
        {
          sides: 4,
          up: u,
          tip: ridge(h, 0, a + 0.2, long * 1.15)
        }
      )
    }
  },
  undercut: h => {
    h.shaved(0.5, 15.6)
    if (h.capped) return
    h.cap({line: along([0, 16.4], [1, 15.6], [PI, 14.4]), grow: (t, _, a) => 1 + t * 1.8 + (a > PI ? 1 : 0), jag: 0.2, rows: 3})
    h.sweep(
      [
        [19, 0.9, 2, 2],
        [19, 0, 3.2, 2.7],
        [18, -0.7, 3.2, 2.6],
        [15, -1.25, 2.2, 1.7]
      ],
      h.light
    )
    h.sweep([
      [18, 0.6, 1.4, 1.8],
      [17.4, 0, 2.2, 2.2],
      [15.8, -0.6, 2.2, 1.9],
      [13.2, -1, 1.6, 1.2]
    ])
    h.sweep(
      [
        [19, 2, 2, 2.2],
        [18.6, -2.6, 2.6, 2.4],
        [16.4, -1.9, 2.2, 1.6]
      ],
      h.shadow
    )
  },
  pompadur: h => {
    h.cap({line: LINE, grow: t => 0.9 + t * 0.8, jag: 0.1, cols: 16})
    if (h.capped) return
    const roll = (y: number, z: number, r: number, w: number, color: string): void => {
      h.c.limb(
        [-1, -0.55, 0, 0.55, 1].map(s => ({
          p: [s * w * h.k, h.y(y - s * s * 1.6), (z - s * s * 2.4) * h.k] as P3,
          r: [r * (1 - s * s * 0.45) * h.k, r * (1 - s * s * 0.4) * 1.08 * h.k] as const
        })),
        color,
        {sides: 8}
      )
    }
    roll(20.4, 8.4, 3.9, 7.4, h.light)
    roll(22, 3.6, 3.6, 7.2, h.color)
    roll(21.2, -1.6, 2.8, 6.4, h.shadow)
    h.c.pair(() =>
      h.sweep(
        [
          [15.6, 1.05, 0.6, 1.3],
          [14, 1.6, 1.1, 1.7],
          [12.4, 2.3, 1.1, 1.3]
        ],
        h.shadow
      )
    )
  },
  mullet: h => {
    h.cap({line: LINE, grow: t => 0.9 + t * 1.1, jag: 0.25})
    h.curtain({from: 1.95, end: along([1.9, 0], [2.5, -5.4], [PI, -7]), grow: 1.5, jag: 1.5, wave: 0.6, cols: 9, rows: 6, top: 11})
    if (h.capped) return
    for (const [a, long] of [
      [-0.66, 3.6],
      [-0.34, 4.4],
      [0, 4.6],
      [0.34, 4.4],
      [0.66, 3.6]
    ] as const)
      h.tuft(16.6, a, long, 1.6, {rise: 0.85, color: h.tint(a * 40 + 40), out: 0.6})
    for (const a of [-1.2, 1.2, 2.4, -2.4]) h.tuft(18.6, a, 3.6, 1.8, {rise: 0.9, color: h.light, out: 0.8})
  },
  loki: h => {
    h.cap({line: LINE, grow: t => 0.9 + t * 0.7, jag: 0.2, rows: 4})
    curls(h, 52, 2.7, 0.9)
  },
  afro: h => h.cloud(15.6, 2.02, 0.7),
  trwala: h => {
    h.cloud(12.6, 1.96, 0.3, 14, 6)
    curls(h, 44, 2.5, 2.2, LONG)
  },
  walki: h => {
    h.cap({line: PULLED, grow: () => 0.8, jag: 0.12})
    const plastic = ['#f08fb0', '#7cc4d8', '#f2c14e']
    for (const [row, a] of [0.98, 1.45, 1.95, 2.5].entries())
      for (const x of [-0.62, 0, 0.62]) {
        if (h.capped && a < 2.2) continue
        const at = ridge(h, x, h.capped ? 2.86 : a, 1.5)
        const w = 2.6 * h.k
        const ends = [-1, 1].map(s => [at[0] + s * w * (1 - abs(x) * 0.3), at[1] - s * x * w * 0.8, at[2]] as P3)
        const color = plastic[(row + Math.round(x * 2) + 3) % 3]!
        h.c.limb(
          ends.map(p => ({p, r: 1.75 * h.k})),
          h.tint(row * 3 + x * 5 + 5),
          {sides: 7}
        )
        for (const p of ends) h.ball(p, [0.5, 1.5, 1.5], color, 7, 3)
      }
  },
  bob: h => {
    h.cap({line: along([0, 14.7], [0.85, 14.4], [1.05, 11.6], [1.3, 9], [1.7, 7], [PI, 4]), grow: t => 1.4 + t * 0.7, jag: 0.12, cols: 18})
    h.curtain({from: 1.02, end: () => 1.6, grow: 2, jag: 0, cols: 13, rows: 4})
  },
  dlugie: h => {
    h.cap({line: LONG, grow: t => 1.1 + t * 0.6, jag: 0.14})
    h.curtain({from: 1.12, end: along([1.2, -3.6], [PI, -9]), grow: 1.5, jag: 0.5, cols: 12, rows: 6})
  },
  fale: h => {
    h.cap({line: LONG, grow: (t, a) => 1.5 + t * 1.3 + (a > 1.2 ? 0.4 : 0), jag: 0.25})
    h.curtain({from: 1.05, end: along([1.1, -3], [PI, -9.5]), grow: 2.4, jag: 1.4, wave: 1.5, cols: 13, rows: 8})
    h.sweep(
      [
        [17.6, 0.4, 1.2, 1.6],
        [17, -0.2, 2.2, 2.1],
        [15, -0.8, 2.3, 2.1],
        [11.4, -1.16, 2.2, 1.6]
      ],
      h.light
    )
    h.sweep([
      [17.4, 0.5, 1, 1.4],
      [15.8, 0.86, 1.9, 1.8],
      [12, 1.14, 2, 1.5]
    ])
  },
  kucyk: h => {
    pulled(h)
    const base = h.on(h.capped ? 11 : 14.6, PI, 1.4)
    const [, y, z] = base
    h.ball(base, [1.7, 1.7, 1.3], TIE, 7, 3)
    tail(h, [base, [0, y + 0.4, z - 3.6], [0, y - 6, z - 5.6], [0, y - 13, z - 5], [0, y - 19, z - 3.4]], 2.8)
  },
  kitki: h => {
    pulled(h)
    h.c.pair(() => {
      const up = h.capped ? 10.5 : 14
      const [x, y, z] = h.on(up, 1.78, 0.9)
      h.c.bone(B.EAR_L).ball([x + 0.3, y, z], [1.2 * h.k, 1.6 * h.k, 1.6 * h.k], TIE, {sides: 7, rings: 3})
      h.lock(
        [
          {p: [x, y, z], r: 1.3 * h.k},
          {p: [x + 3.4, y + 0.6, z - 0.4], r: 2.5 * h.k},
          {p: [x + 5.4, y - 4, z - 0.6], r: 2.7 * h.k},
          {p: [x + 5, y - 9, z - 0.4], r: 1.7 * h.k}
        ],
        h.color,
        6
      )
    })
  },
  warkocz: h => {
    pulled(h)
    const [, y, z] = h.on(9, PI, 0.6)
    const back = -h.deep - 1.9
    const line = Array.from({length: 12}, (_, i): P3 => {
      const t = i / 11
      return [0, y - t * 21 * h.k, z + (back - z) * min(1, t * 2.2)]
    })
    h.swing(line)
    h.braid(line, 2.9)
  },
  warkocze: h => {
    h.cap({line: along([0, 16.6], [0.7, 16.4], [1.1, 13.4], [1.5, 10], [2, 7], [PI, 5]), grow: t => 0.8 + t * 0.4, jag: 0.1, cols: 16})
    h.c.pair(() => {
      const [x, y, z] = h.on(6.6, 1.5, 0.5)
      // Zwisają przed ramionami, więc przy bieganiu nie wchodzą w tors
      const out = h.rig.shoulder[0] + 0.6
      h.c.bone(B.EAR_L)
      h.braid(
        Array.from({length: 9}, (_, i): P3 => {
          const t = i / 8
          return [x + (max(x, out) - x) * min(1, t * 2), y - t * 15 * h.k, z + min(1, t * 2.4) * 5.2]
        }),
        2.3
      )
    })
  },
  kok: h => {
    pulled(h)
    if (h.capped) {
      const at = h.on(9.4, PI, 2.4)
      h.ball(at, [3.6, 3.4, 2.8], h.color, 9, 5)
      return
    }
    const y = h.y(23.6)
    h.c.limb(
      [
        {p: [0, h.y(20.4), -1.6], r: 2.8 * h.k},
        {p: [0, y - 1.6, -1.9], r: 2.6 * h.k}
      ],
      TIE,
      {sides: 9}
    )
    h.ball([0, y + 1, -2], [4.8, 3.6, 4.6], h.color, 10, 5)
    h.ball([0, y + 2.6, -2], [2.9, 2.6, 2.8], h.light, 8, 4)
  },
  koczek: h => {
    h.shaved(0.5, 14.6)
    if (h.capped) return
    h.cap({line: along([0, 16.6], [1, 15], [PI, 13]), grow: t => 0.7 + t * 0.4, jag: 0.1, rows: 3})
    const y = h.y(20)
    h.c.limb(
      [
        {p: [0, y - 0.8, -5], r: 2 * h.k},
        {p: [0, y + 1.4, -5.8], r: 1.7 * h.k}
      ],
      '#2c2430',
      {sides: 8}
    )
    h.ball([0, y + 2.9, -6.3], [3.3, 2.5, 3.1], h.color, 8, 4)
    h.tuft(20.2, PI, 4.6, 1.2, {rise: 1.25, color: h.light, out: 2.4})
  },
  warkoczyki: h => {
    h.shaved(0.6)
    for (const x of [-0.86, -0.52, -0.17, 0.17, 0.52, 0.86]) {
      const from = h.capped ? 2.5 : 0.7 + abs(x) * 0.12
      const n = h.capped ? 4 : 13
      const lane = Array.from({length: n}, (_, i) => ({
        p: ridge(h, x, from + ((3 - from) * i) / (n - 1), 0.5),
        r: (i % 2 ? 1.25 : 0.8) * h.k
      }))
      h.c.limb(lane, [h.color, h.light], {sides: 5})
    }
    // Końcówki z koralikami na karku
    h.c.bone(h.hanging)
    for (const [i, x] of [-0.86, -0.52, -0.17, 0.17, 0.52, 0.86].entries()) {
      const a = PI + x * 0.9
      const [p, q] = [h.drape(6.4, a, 0.7), h.drape(-0.6 - (i % 2) * 1.2, a, 0.9)]
      h.lock(
        [
          {p, r: 0.85 * h.k},
          {p: h.drape(3, a, 0.9), r: 0.8 * h.k},
          {p: q, r: 0.6 * h.k}
        ],
        h.color,
        5
      )
      h.ball(q, [0.85, 0.9, 0.85], ['#f2c14e', '#c8372d', '#3f8fc4'][i % 3], 5, 3)
    }
  },
  dredy: h => {
    h.cap({line: LONG, grow: t => 1.1 + t * 1, jag: 0.35, cols: 12})
    h.c.bone(h.hanging)
    const n = 16
    for (let i = 0; i < n; i++) {
      const a = 1.06 + ((TAU - 2.12) * i) / (n - 1)
      const side = a > PI ? TAU - a : a
      const end = -3.4 - (side - 1) * 2 - (i % 3) * 1.1
      const g = 1.5 + (i % 2) * 0.7
      const points = [12.6, 8, 3, (end + 3) / 2, end].map((up, n) => ({
        p: h.drape(up, a, n ? g : 0.9),
        r: [1.05, 1.15, 1.1, 1, 0.75][n]! * h.k
      }))
      h.c.limb(points, [h.light, h.color, h.shadow, i % 4 ? h.color : h.light], {sides: 5})
      if (i % 5 === 2) h.ball(points[3]!.p, [1.4, 0.7, 1.4], '#e0b04a', 6, 3)
    }
    h.c.bone(B.HEAD)
    if (h.capped) return
    for (const [a, turn] of [
      [-0.7, 0.5],
      [-0.25, 0.3],
      [0.3, -0.2],
      [0.75, -0.5]
    ] as const)
      h.sweep(
        [
          [18.8, a * 0.6, 1.4, 1.1],
          [17.4, a, 1.9, 1.2],
          [14.6, a * 1.3 + turn * 0.2, 1.8, 1]
        ],
        h.tint(a * 30 + 40)
      )
  }
}

/** Kulki loków rozsiane równo po głowie, powyżej linii włosów */
function curls(h: Barber, n: number, r: number, out: number, line = LINE): void {
  for (let i = 0; i < n; i++) {
    const up = 20.4 - (i / n) ** 1.15 * 15
    const a = i * 2.39996
    const side = abs(((a + PI) % TAU) - PI)
    if (up < line(side) + 0.6 || up > h.roof - r * 0.5) continue
    const s = r * (0.86 + (hash(i, 7) % 10) * 0.03)
    h.ball(h.on(up, a, up > 18 ? out * 0.6 : out), [s, s, s], h.tint(i), 6, 3)
  }
}

interface JawPlan {
  /** Połowa kąta, jaki zajmuje broda */
  wide: number
  /** Górny brzeg i dolny koniec; poniżej zera broda zwisa pod szczęką */
  top: (a: number) => number
  end: (a: number) => number
  grow: number
  cols?: number
  rows?: number
  jag?: number
}

/** Broda na szczęce */
function jaw(h: Barber, o: JawPlan): void {
  const {c, k} = h
  const cols = o.cols ?? 12
  const rows = o.rows ?? 4
  const jag = o.jag ?? 0.3
  const spot = (i: number, n: number, out: number): P3 => {
    const a = -o.wide + (2 * o.wide * i) / cols
    const side = abs(a)
    const wild = ((hash(i, n, 5) % 100) / 50 - 1) * jag
    const t = n / rows
    const [y0, y1] = [o.top(side), o.end(side) - (n === rows ? abs(wild) * 3 + (i % 2) * jag * 2 : 0)]
    const up = y0 + (y1 - y0) * t
    // Przy uchu broda schodzi do skóry, bo inaczej odstaje jak klapa
    const edge = 0.15 + 0.85 * min(1, (o.wide - side) / 0.4)
    const p = h.on(max(up, 1.7), a, (n ? (o.grow * sin(min(1, 0.35 + t) * 1.7) + wild) * edge : 0.25) + out)
    if (up >= 1.7) return [p[0], h.y(up), p[2]]
    const low = min(1, (1.7 - up) / 12)
    return [p[0] * (1 - low * 0.5), h.y(up), p[2] * (1 - low * 0.3) + (1.7 - up) * 0.06 * k]
  }
  c.bone(B.HEAD)
  for (let i = 0; i < cols; i++) {
    for (let n = 0; n < rows; n++) c.quad(spot(i, n + 1, 0), spot(i + 1, n + 1, 0), spot(i + 1, n, 0), spot(i, n, 0), h.tint(i + 60))
    c.quad(spot(i, rows, -1.6), spot(i + 1, rows, -1.6), spot(i + 1, rows, 0), spot(i, rows, 0), h.shadow)
  }
}

/** Wąsy: po paśmie na stronę, od rynienki pod nosem; punkty (bok, wysokość, grubość) */
function moustache(h: Barber, points: readonly (readonly [number, number, number])[], out = 0.5): void {
  const {c, k} = h
  c.bone(B.HEAD)
  c.pair(() =>
    c.limb(
      points.map(([x, up, r]) => {
        const p = h.on(up, Math.asin(min(0.96, x / 9.5)) * 1.15, out)
        return {p: [x * k, h.y(up), p[2]] as P3, r: [r * k, r * 0.8 * k] as const}
      }),
      h.color,
      {sides: 5}
    )
  )
}

/** Szczęka od baków po brodę; `lip` to górny brzeg pod ustami */
const BEARDED = along([0, 3], [0.36, 3], [0.6, 5.6], [1.4, 9.6])
const plain = (h: Barber): void =>
  moustache(h, [
    [0.2, 6.3, 0.9],
    [2.4, 6, 1],
    [4.6, 4.4, 0.8]
  ])

/** Warkocz albo szpic pod brodą */
const chin = (h: Barber, up: number, out: number): P3 => {
  const p = h.on(1.7, 0, out)
  return [0, h.y(up), p[2] + max(0, 1.7 - up) * 0.1 * h.k]
}

const BEARD: Record<BeardId, (h: Barber, skull: Part) => void> = {
  brak: () => {},
  zarost: (h, skull) => {
    const spot = ([x, up]: P2): P2 => [x * h.k, h.y(up)]
    const color = blend(h.rig.tone.skin, shade(h.rig.tone.hair, 0.7), 0.36)
    // Dwa płaty zamiast jednego, bo łata musi być wypukła
    h.c.stain(
      skull,
      (
        [
          [-11, -2],
          [11, -2],
          [11, 4.2],
          [-11, 4.2]
        ] as P2[]
      ).map(spot),
      color
    )
    h.c.stain(
      skull,
      (
        [
          [6, 4.2],
          [11, 4.2],
          [11, 10.4],
          [8.6, 9.8]
        ] as P2[]
      ).map(spot),
      color,
      'przod',
      true
    )
    h.c.stain(
      skull,
      (
        [
          [-4.6, 4.2],
          [4.6, 4.2],
          [3.4, 7],
          [-3.4, 7]
        ] as P2[]
      ).map(spot),
      color
    )
  },
  wasik: h =>
    moustache(
      h,
      [
        [0.5, 5.9, 0.42],
        [1.8, 5.7, 0.42],
        [3.2, 5.1, 0.22]
      ],
      0.35
    ),
  wasy: h =>
    moustache(h, [
      [0.2, 6.3, 0.8],
      [2.2, 6, 0.85],
      [4.2, 5, 0.4]
    ]),
  sumiaste: h =>
    moustache(
      h,
      [
        [0.2, 6.3, 1.1],
        [2.4, 5.9, 1.4],
        [4.7, 4.2, 1.2],
        [5.4, 1.8, 0.7]
      ],
      0.8
    ),
  podkrecone: h =>
    moustache(
      h,
      [
        [0.2, 6.2, 0.9],
        [2.4, 5.6, 0.95],
        [4.8, 5.4, 0.6],
        [6.4, 6.8, 0.42],
        [6, 8, 0.24]
      ],
      0.7
    ),
  latka: h =>
    h.c.bone(B.HEAD).limb(
      [
        {p: h.on(2.9, 0, 0.1), r: [0.7, 0.4]},
        {p: h.on(1.7, 0, 0.3), r: [1, 0.5]},
        {p: h.on(0.8, 0, 0.2), r: [0.4, 0.3]}
      ],
      h.color,
      {sides: 5}
    ),
  kozia: h => {
    h.c.bone(B.HEAD)
    h.lock(
      [
        {p: chin(h, 2.4, 0.1), r: [2, 1]},
        {p: chin(h, 0.2, 0.2), r: [2.1, 1.5]},
        {p: chin(h, -2.8, 0.4), r: [1.2, 1]}
      ],
      h.color,
      6
    )
  },
  hiszpanka: h => {
    moustache(
      h,
      [
        [0.2, 6.2, 0.6],
        [2.4, 5.9, 0.62],
        [3.7, 4.4, 0.55],
        [3.5, 2.2, 0.55],
        [1.6, 1.2, 0.6]
      ],
      0.3
    )
    h.lock(
      [
        {p: chin(h, 2.2, 0.1), r: [1.5, 0.8]},
        {p: chin(h, 0.2, 0.2), r: [1.6, 1.2]},
        {p: chin(h, -1.6, 0.4), r: [0.9, 0.7]}
      ],
      h.color,
      6
    )
  },
  bokobrody: h =>
    h.c.pair(() => {
      h.c.bone(B.HEAD)
      h.lock(
        [
          {p: h.on(11.4, 1.3, 0.2), r: [0.7, 1.2]},
          {p: h.on(8, 1.16, 0.7), r: [1.1, 1.9]},
          {p: h.on(4.6, 1, 0.9), r: [1.2, 2.2]},
          {p: h.on(2.8, 0.76, 0.7), r: [0.7, 1.2]}
        ],
        h.color,
        6
      )
      h.tuft(6, 1.16, 3, 1.3, {rise: -0.5, color: h.light, out: 0.8})
    }),
  krotka: h => {
    jaw(h, {wide: 1.42, top: BEARDED, end: along([0, -0.9], [0.8, 0.2], [1.42, 4]), grow: 0.7, jag: 0.12, rows: 3})
    moustache(
      h,
      [
        [0.2, 6.3, 0.6],
        [2.4, 6, 0.65],
        [4.4, 4.6, 0.6]
      ],
      0.3
    )
  },
  pelna: h => {
    jaw(h, {wide: 1.42, top: BEARDED, end: along([0, -3.8], [0.5, -3.2], [0.95, -0.6], [1.42, 3]), grow: 1.7, jag: 0.35})
    plain(h)
  },
  lancuch: h =>
    jaw(h, {
      wide: 1.45,
      top: along([0, 1.9], [0.5, 2.6], [0.8, 4.4], [1.45, 10]),
      end: along([0, -3], [0.7, -1.8], [1.45, 3]),
      grow: 1.4,
      jag: 0.25
    }),
  drwal: h => {
    jaw(h, {wide: 1.45, top: BEARDED, end: along([0, -7.8], [0.5, -7], [0.95, -3.6], [1.45, 1.4]), grow: 2.6, jag: 0.55, rows: 5, cols: 14})
    moustache(
      h,
      [
        [0.2, 6.3, 1.1],
        [2.6, 5.9, 1.3],
        [5, 4, 0.9]
      ],
      0.9
    )
  },
  wiking: h => {
    jaw(h, {wide: 1.42, top: BEARDED, end: along([0, -2.6], [0.7, -1.4], [1.42, 3]), grow: 1.6, jag: 0.3})
    moustache(
      h,
      [
        [0.2, 6.3, 1],
        [2.5, 5.8, 1.1],
        [4.6, 3.6, 0.9],
        [5, 0.8, 0.5]
      ],
      0.8
    )
    h.braid(
      Array.from({length: 6}, (_, i): P3 => chin(h, -1.6 - i * 2.1, 0.6)),
      1.7,
      '#e0b04a'
    )
  },
  prorok: h => {
    jaw(h, {
      wide: 1.45,
      top: BEARDED,
      end: along([0, -14.5], [0.45, -13], [0.85, -7.5], [1.2, -1.5], [1.45, 2]),
      grow: 2.1,
      jag: 0.6,
      rows: 7,
      cols: 14
    })
    moustache(
      h,
      [
        [0.2, 6.3, 1],
        [2.6, 5.7, 1.2],
        [4.8, 3, 1],
        [5.2, -0.6, 0.5]
      ],
      1
    )
  }
}

export function hair(rig: HumanRig, k: number): void {
  if (!rig.hides('wlosy')) HAIR[rig.look.hair](new Barber(rig, k))
}

export function beard(rig: HumanRig, skull: Part, k: number): void {
  BEARD[rig.look.beard](new Barber(rig, k), skull)
}
