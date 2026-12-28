import type {BeardId, HairId} from '../../../shared/ludzie.ts'
import {hash} from '../../../shared/random.ts'
import {shade} from '../kit.ts'
import {B} from './bones.ts'
import {type Clay, type P2, type P3, type Ring, ringAt, type Skin} from './clay.ts'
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

  constructor(rig: HumanRig, k: number) {
    this.rig = rig
    this.c = rig.c
    this.k = k
    this.color = rig.tone.hair
    this.shadow = shade(rig.tone.hair, 0.84)
    this.light = shade(rig.tone.hair, 1.14)
    this.roof = rig.hides('wlosy-gora') ? 17 : Infinity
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
    grow: (t: number, a: number) => number
    cols?: number
    rows?: number
    jag?: number
    seed?: number
  }): void {
    const {c} = this
    const cols = o.cols ?? 14
    const rows = o.rows ?? 5
    const [jag, seed] = [o.jag ?? 0.3, o.seed ?? 1]
    const high = min(20.2, this.roof)
    const spot = (i: number, k: number): P3 => {
      const a = ((i + 0.5) / cols) * TAU
      const side = a > PI ? TAU - a : a
      const wild = ((hash(i % cols, k, seed) % 100) / 50 - 1) * jag
      const from = min(o.line(side) + (k ? 0 : wild * 1.4), high)
      const t = k / rows
      const up = from + (high - from) * t ** 0.9
      const g = max(0.25, o.grow(t, side) + (k ? wild : wild * 0.4))
      const p = this.on(up, a, this.capped ? min(g, 1.1 + max(0, high - up) * 0.3) : g)
      return [p[0], p[1] + (this.capped ? 0 : g * t * t * 0.8 * this.k), p[2]]
    }
    c.bone(B.HEAD)
    for (let i = 0; i < cols; i++) {
      const j = (i + 1) % cols
      for (let k = 0; k < rows; k++) c.quad(spot(i, k), spot(j, k), spot(j, k + 1), spot(i, k + 1), this.tint(i + (k > 2 ? 20 : 0)))
      if (this.capped) continue
      const top = spot(i, rows)
      c.tri(top, spot(j, rows), [0, max(this.y(21) + o.grow(1, 0) * this.k, top[1] + 0.3), -0.4], this.tint(i + 40))
    }
    // Brzeg ma grubość, więc widać, że to włosy, a nie farba
    for (let i = 0; i < cols; i++) {
      const j = (i + 1) % cols
      const inner = (n: number): P3 => {
        const p = spot(n, 0)
        const a = ((n + 0.5) / cols) * TAU
        return [p[0] - sin(a) * 1.1 * this.k, p[1] + 0.3, p[2] - cos(a) * 1.1 * this.k]
      }
      c.quad(inner(i), inner(j), spot(j, 0), spot(i, 0), this.shadow)
    }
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
    const {c, rig} = this
    const cols = o.cols ?? 10
    const rows = o.rows ?? 5
    const start = o.top ?? 12
    const deep = max(...rig.torso.filter(r => r.y > rig.wear.waist).map(r => r.b)) + 0.9
    const spot = (i: number, n: number, out: number): P3 => {
      const a = o.from + ((TAU - o.from * 2) * i) / cols
      const side = a > PI ? TAU - a : a
      const end = o.end(side) - (i % 2 ? (o.jag ?? 1.1) : 0) * (n === rows ? 1 : 0)
      const t = n / rows
      const up = start + (end - start) * t
      const sway = (o.wave ?? 0) * sin(t * PI * 2.6 + (i % 3)) * (0.3 + t)
      const p = this.on(max(up, 5.5), a, (o.grow ?? 1.3) + sway + out)
      const y = this.y(up)
      if (up >= 5.5) return [p[0], y, p[2]]
      // Poniżej głowy pasma zbiegają się do szyi, ale nie wchodzą w plecy
      const low = min(1, (5.5 - up) / 9)
      const narrow = 1 - low * 0.12
      const back = p[2] * narrow
      return [p[0] * narrow, y, back < 0 ? min(back, -deep * max(0, -cos(a)) * min(1, low * 2) - out) : back]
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

const HAIR: Record<HairId, (h: Barber) => void> = {
  lysina: () => {},
  jez: h => h.cap({line: LINE, grow: () => 0.55, jag: 0.14}),
  krotkie: h => {
    h.cap({line: LINE, grow: t => 0.8 + t * 0.9})
    if (h.capped) return
    for (const [a, up, long, turn] of [
      [-0.62, 16.4, 4.4, 1.2],
      [-0.24, 16.8, 5, 1.1],
      [0.16, 17, 5.2, 0.9],
      [0.56, 16.8, 4.2, 0.8]
    ] as const)
      h.tuft(up, a, long, 1.7, {rise: 0.5, turn, color: h.light})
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
  dlugie: h => {
    h.cap({line: along([0, 16.4], [0.6, 15.6], [1, 12.6], [1.3, 9], [1.7, 7], [PI, 4]), grow: t => 1.1 + t * 0.6, jag: 0.14})
    h.curtain({from: 1.12, end: along([1.2, -3.6], [PI, -9]), grow: 1.5, jag: 0.5, cols: 12, rows: 6})
  }
}

/** Broda na szczęce: od kąta -`wide` do `wide`, górny brzeg `top`, dolny `end` (ujemny zwisa pod brodą) */
function jaw(
  h: Barber,
  o: {
    wide: number
    top: (a: number) => number
    end: (a: number) => number
    grow: number
    cols?: number
    rows?: number
    jag?: number
    seed?: number
  }
): void {
  const {c, k} = h
  const cols = o.cols ?? 12
  const rows = o.rows ?? 4
  const spot = (i: number, n: number, out: number): P3 => {
    const a = -o.wide + (2 * o.wide * i) / cols
    const side = abs(a)
    const wild = ((hash(i, n, o.seed ?? 5) % 100) / 50 - 1) * (o.jag ?? 0.3)
    const t = n / rows
    const [y0, y1] = [o.top(side), o.end(side) - (n === rows ? abs(wild) * 3 + (i % 2) * (o.jag ?? 0.3) * 2 : 0)]
    const up = y0 + (y1 - y0) * t
    const p = h.on(max(up, 1.7), a, (n ? o.grow * sin(min(1, 0.35 + t) * 1.7) : 0.25) + (n ? wild : 0) + out)
    if (up >= 1.7) return [p[0], h.y(up), p[2]]
    const low = min(1, (1.7 - up) / 12)
    return [p[0] * (1 - low * 0.72), h.y(up), p[2] * (1 - low * 0.3) + (1.7 - up) * 0.06 * k]
  }
  c.bone(B.HEAD)
  for (let i = 0; i < cols; i++) {
    for (let n = 0; n < rows; n++) c.quad(spot(i, n + 1, 0), spot(i + 1, n + 1, 0), spot(i + 1, n, 0), spot(i, n, 0), h.tint(i + 60))
    c.quad(spot(i, rows, -1.6), spot(i + 1, rows, -1.6), spot(i + 1, rows, 0), spot(i, rows, 0), h.shadow)
  }
}

/** Wąsy: dwa pasma od rynienki pod nosem na boki */
function moustache(h: Barber, points: readonly (readonly [number, number, number])[], out = 0.5): void {
  const {c, k} = h
  c.bone(B.HEAD)
  c.pair(() =>
    c.limb(
      points.map(([x, up, r]) => {
        const a = Math.asin(min(0.96, x / 9.5)) * 1.15
        const p = h.on(up, a, out)
        return {p: [x * k, h.y(up), p[2]] as P3, r: [r * k, r * 0.8 * k] as const}
      }),
      h.color,
      {sides: 5}
    )
  )
}

const BEARD: Record<BeardId, (h: Barber, skull: Part) => void> = {
  brak: () => {},
  wasy: h =>
    moustache(h, [
      [0.2, 6.3, 0.8],
      [2.2, 6, 0.85],
      [4.2, 5, 0.4]
    ]),
  pelna: h => {
    jaw(h, {
      wide: 1.42,
      top: along([0, 3], [0.36, 3], [0.6, 5.6], [1.4, 9.6]),
      end: along([0, -3.4], [0.7, -1.4], [1.4, 4]),
      grow: 1.5,
      jag: 0.35
    })
    moustache(h, [
      [0.2, 6.3, 0.9],
      [2.4, 6, 1],
      [4.6, 4.4, 0.8]
    ])
  }
}

export function hair(rig: HumanRig, k: number): void {
  if (!rig.hides('wlosy')) HAIR[rig.look.hair](new Barber(rig, k))
}

export function beard(rig: HumanRig, skull: Part, k: number): void {
  BEARD[rig.look.beard](new Barber(rig, k), skull)
}
