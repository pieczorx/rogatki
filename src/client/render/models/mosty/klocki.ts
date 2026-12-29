import {type BridgeType, deckAt, standsOf} from '../../../../shared/catalog/mosty.ts'
import {type Random, sequence} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {beam, stick} from '../tools.ts'

// Wspólne części mostów. Oś X biegnie wzdłuż przeprawy, zero leży w jej środku, a wysokości liczą się od poziomu świata.

/** Co leży na pomoście: od tego zależy, co most rysuje sam, a co zostawia ulicy i torom */
export type Load = 'goly' | 'droga' | 'tor' | 'oba'

export interface Glim {
  x: number
  z: number
  r: number
  color: string
  power: number
}

export const WATER = -0.22
/** Filary kończą się pod dnem najgłębszej rzeki */
export const BOTTOM = -1.05
/** Dalej od brzegu jezioro jest głębsze niż jakakolwiek rzeka */
const LAKEBED = -2.6
/** Tyle miejsca w poprzek potrzebuje jezdnia albo pociąg */
export const LANE = 0.29
/** Dno koryta pod jezdnią: droga ma tu własną grubość, więc most nie może sięgać do jej wierzchu */
const TROUGH = -0.035
/** Poprzeczki nad torem wiszą wyżej niż lina nośna */
export const OVERHEAD = 1.4

/** Część, która się podnosi: obie połowy przęsła wstają tym końcem, który leży nad środkiem rzeki */
export interface Part {
  s: Shape
  /** Zawias i strona mostu, po której jest */
  x: number
  y: number
  side: 1 | -1
  /** Łańcuch się nie obraca, tylko jedzie za punktem przęsła, tak odległym od zawiasu */
  at?: readonly [number, number]
  /** Na tej części leży jezdnia */
  road?: true
}

type Ring = readonly (readonly [number, number])[]
type Paint = string | ((i: number, face: number) => string)

export class Span {
  s = new Shape()
  readonly lamps: Glim[] = []
  /** Ruchome części osobno albo null, gdy cały most ma być jedną bryłą */
  readonly parts: Part[] | null
  readonly type: BridgeType
  readonly n: number
  readonly load: Load
  /** Długość pola wzdłuż mostu; na skos pola są dłuższe */
  readonly step: number
  readonly long: number
  readonly random: Random

  constructor(type: BridgeType, n: number, diagonal: boolean, load: Load, loose = false) {
    this.parts = loose ? [] : null
    this.type = type
    this.n = n
    this.load = load
    this.step = diagonal ? Math.SQRT2 : 1
    this.long = n * this.step
    this.random = sequence(n * 31 + type.id.length)
  }

  get rail(): boolean {
    return this.load === 'tor' || this.load === 'oba'
  }

  get road(): boolean {
    return this.load === 'droga' || this.load === 'oba'
  }

  /** Tu kończą się filary */
  get bottom(): number {
    return this.n > 9 ? LAKEBED : BOTTOM
  }

  /** Podpory albo przepusty z katalogu: te same, które omijają statki */
  get stands(): number[] {
    return standsOf(this.type, this.n).map(at => (at + 0.5) * this.step - this.end)
  }

  /** Lewy i prawy brzeg */
  get end(): number {
    return this.long / 2
  }

  /** Poziom pomostu w miejscu x */
  deck(x: number): number {
    return deckAt(this.type, this.n, (x + this.long / 2) / this.step - 0.5)
  }

  /** Miejsca, w których pomost się załamuje */
  knots(from = -this.end, to = this.end, max = Infinity): number[] {
    const out = [from]
    for (let i = -1; i <= this.n; i++) {
      const x = (i + 0.5) * this.step - this.long / 2
      if (x > from + 0.01 && x < to - 0.01) out.push(x)
    }
    out.push(to)
    if (max === Infinity) return out
    return out.flatMap((x, i) => {
      const next = out[i + 1]
      if (next === undefined) return [x]
      const parts = Math.ceil((next - x) / max - 0.001)
      return Array.from({length: parts}, (_, k) => x + ((next - x) * k) / parts)
    })
  }

  /** Równe odstępy na całej długości, bez samych końców; `gap` to największy odstęp */
  every(gap: number, from = -this.end, to = this.end): number[] {
    const n = Math.max(1, Math.round((to - from) / gap))
    return Array.from({length: n}, (_, i) => from + ((i + 0.5) * (to - from)) / n)
  }

  /**
   * Przekrój przeciągnięty wzdłuż pomostu. Punkty to [z, wysokość nad pomostem] i idą od strony +Z przez górę na -Z,
   * a `loop` domyka je od spodu i zaślepia końce.
   */
  run(ring: Ring, paint: Paint, o: {from?: number; to?: number; max?: number; loop?: boolean; base?: (x: number) => number} = {}): this {
    const xs = this.knots(o.from, o.to, o.max)
    const base = o.base ?? ((x: number): number => this.deck(x))
    const at = (x: number, k: number): Vec => [x, base(x) + ring[k % ring.length]![1], ring[k % ring.length]![0]]
    const faces = o.loop ? ring.length : ring.length - 1
    for (let i = 1; i < xs.length; i++)
      for (let f = 0; f < faces; f++) {
        const [a, b] = [xs[i - 1]!, xs[i]!]
        this.s.quad(at(a, f), at(b, f), at(b, f + 1), at(a, f + 1), typeof paint === 'string' ? paint : paint(i, f))
      }
    if (o.loop) {
      const color = typeof paint === 'string' ? paint : paint(0, 0)
      for (let f = 1; f < ring.length - 1; f++) {
        this.s.tri(at(xs[0]!, 0), at(xs[0]!, f), at(xs[0]!, f + 1), color)
        this.s.tri(at(xs.at(-1)!, 0), at(xs.at(-1)!, f + 1), at(xs.at(-1)!, f), color)
      }
    }
    return this
  }

  /** Listwa wzdłuż pomostu: `z` to środek, `y` dół */
  bar(z: number, y: number, w: number, h: number, paint: Paint, o: {from?: number; to?: number; max?: number} = {}): this {
    return this.run(
      [
        [z + w / 2, y],
        [z + w / 2, y + h],
        [z - w / 2, y + h],
        [z - w / 2, y]
      ],
      paint,
      {...o, loop: true}
    )
  }

  /** Rysuje część, która się podnosi. W całym moście leży na swoim miejscu, a w grze jest osobną bryłą. */
  part(o: Omit<Part, 's'>, draw: () => void): void {
    if (!this.parts) return draw()
    const rest = this.s
    this.s = new Shape()
    draw()
    this.parts.push({...o, s: this.s})
    this.s = rest
  }

  /** Obie strony naraz */
  both(draw: (side: 1 | -1) => void): this {
    draw(1)
    draw(-1)
    return this
  }

  /** Wierzch pomostu o wysokości `y`; pod jezdnią ma koryto dokładnie na jej szerokość */
  top(half: number, y = 0.012): [number, number][] {
    if (!this.road || half <= LANE)
      return [
        [half, y],
        [-half, y]
      ]
    return [
      [half, y],
      [LANE, y],
      [LANE, TROUGH],
      [-LANE, TROUGH],
      [-LANE, y],
      [-half, y]
    ]
  }

  /** Płyta pomostu od brzegu do brzegu, trochę wpuszczona w ląd */
  slab(half: number, thick: number, side: string, o: {top?: string; under?: string; lap?: number; from?: number; to?: number} = {}): this {
    const lap = o.lap ?? 0.16
    const top = this.top(half)
    // Cienka płyta pod korytem jest grubsza, żeby dno nie wyszło od spodu
    const low = top.length > 2 ? Math.min(-thick, TROUGH - 0.02) : -thick
    return this.run(
      [[half, low], ...top, [-half, low]],
      (_, f) => (f > 0 && f < top.length ? (o.top ?? side) : f === top.length + 1 ? (o.under ?? shade(side, 0.62)) : side),
      {from: o.from ?? -this.end - lap, to: o.to ?? this.end + lap, loop: true}
    )
  }

  /** Deski w poprzek, każda trochę inna. Pod jezdnią są przycięte równo z jej brzegiem, a środek leży w korycie. */
  planks(
    half: number,
    colors: readonly string[],
    o: {wide?: number; gap?: number; y?: number; thick?: number; from?: number; to?: number} = {}
  ): this {
    const wide = o.wide ?? 0.1
    const y = o.y ?? 0.012
    const under = this.road && half > LANE
    // Na lądzie droga leży już na ziemi, więc deski kończą się równo z brzegiem
    const [from, to] = under ? [Math.max(o.from ?? -Infinity, -this.end), Math.min(o.to ?? Infinity, this.end)] : [o.from, o.to]
    // Przez szpary po bokach jezdni widać belkę, a nie wodę
    if (under)
      this.both(side => {
        const ring: [number, number][] = [
          [side * (half - 0.02), y - (o.thick ?? 0.02)],
          [side * LANE, y - (o.thick ?? 0.02)]
        ]
        this.run(side > 0 ? ring : ring.toReversed(), shade(colors[0]!, 0.5), {from, to})
      })
    for (const x of this.every(wide, from, to)) {
      const r = this.random()
      const w = wide * (1 - (o.gap ?? 0.12))
      const color = shade(colors[Math.floor(r * 97) % colors.length]!, 0.93 + r * 0.12)
      const [a, b] = [this.deck(x - w / 2), this.deck(x + w / 2)]
      const h = half + (this.random() - 0.5) * 0.03
      const t = o.thick ?? 0.02
      const [l, m] = [x - w / 2, x + w / 2]
      const flat = (up: number, p: number, q: number, c: string): void =>
        void this.s.quad([l, a + up, p], [m, b + up, p], [m, b + up, q], [l, a + up, q], c)
      if (under) {
        const inner = shade(color, 0.7)
        flat(y + t, h, LANE, color)
        flat(y + t, -LANE, -h, color)
        flat(TROUGH + 0.012, LANE, -LANE, shade(color, 0.8))
        this.s.quad([m, b + TROUGH, LANE], [l, a + TROUGH, LANE], [l, a + y + t, LANE], [m, b + y + t, LANE], inner)
        this.s.quad([l, a + TROUGH, -LANE], [m, b + TROUGH, -LANE], [m, b + y + t, -LANE], [l, a + y + t, -LANE], inner)
      } else flat(y + t, h, -h, color)
      this.s.quad([l, a + y - t, h], [m, b + y - t, h], [m, b + y + t, h], [l, a + y + t, h], shade(color, 0.8))
      this.s.quad([m, b + y - t, -h], [l, a + y - t, -h], [l, a + y + t, -h], [m, b + y + t, -h], shade(color, 0.8))
    }
    return this
  }

  /** To, po czym się idzie, gdy nic jeszcze nie leży, i podsypka, gdy leży tor. Jezdnię kładzie ulica. */
  floor(cover: Paint, o: {half?: number; bed?: string; walk?: string; edge?: number; max?: number; from?: number; to?: number} = {}): this {
    const lap = {from: o.from ?? -this.end - 0.3, to: o.to ?? this.end + 0.3}
    const edge = o.edge ?? 0.42
    if (this.load === 'goly') this.strip(o.half ?? LANE, 0.03, cover, {...lap, max: o.max ?? 0.25})
    if (this.load === 'tor') this.strip(0.27, 0.05, (i, f) => shade(o.bed ?? '#a49b92', 0.96 + ((i * 7 + f) % 3) * 0.04), {max: 0.3})
    if (o.walk && this.load !== 'tor')
      this.both(side => {
        const ring: [number, number][] = [
          [side * LANE, this.road ? TROUGH : 0.012],
          [side * LANE, 0.05],
          [side * edge, 0.05]
        ]
        this.run(side > 0 ? ring.toReversed() : ring, (i, f) => shade(o.walk!, (f ? 1 : 0.86) * (0.97 + (i % 2) * 0.05)), {
          max: 0.5,
          from: o.from,
          to: o.to
        })
      })
    return this
  }

  strip(half: number, y: number, paint: Paint, o: {from?: number; to?: number; max?: number} = {}): this {
    return this.run(this.top(half, y), paint, o)
  }

  /** Belka pod pomostem; pod jezdnią schodzi niżej razem z korytem */
  joist(z: number, y: number, w: number, h: number, paint: Paint, o: {from?: number; to?: number; max?: number} = {}): this {
    return this.bar(z, this.road ? Math.min(y, TROUGH - h) : y, w, h, paint, o)
  }

  /** Poręcz: słupki i kilka drążków */
  fence(
    z: number,
    color: string,
    o: {h?: number; gap?: number; bars?: number; r?: number; post?: string; y?: number; from?: number; to?: number} = {}
  ): this {
    const h = o.h ?? 0.2
    const r = o.r ?? 0.012
    const y = o.y ?? 0.02
    const bars = o.bars ?? 2
    const xs = this.knots(o.from, o.to)
    for (let k = 1; k <= bars; k++) {
      const up = y + (h * k) / bars
      for (let i = 1; i < xs.length; i++)
        stick(this.s, [xs[i - 1]!, this.deck(xs[i - 1]!) + up, z], [xs[i]!, this.deck(xs[i]!) + up, z], k === bars ? r : r * 0.6, color)
    }
    for (const x of this.every(o.gap ?? 0.33, o.from, o.to))
      stick(this.s, [x, this.deck(x) + y - 0.03, z], [x, this.deck(x) + y + h, z], r * 0.9, o.post ?? color)
    return this
  }

  /** Murek z nakrywą */
  wall(z: number, h: number, color: string, o: {w?: number; cap?: string; from?: number; to?: number; y?: number} = {}): this {
    const w = o.w ?? 0.06
    const y = o.y ?? 0
    this.run(
      [
        [z + w / 2, y],
        [z + w / 2, y + h],
        [z - w / 2, y + h],
        [z - w / 2, y]
      ],
      (i, f) => (f === 1 ? (o.cap ?? color) : shade(color, 0.96 + (i % 3) * 0.03)),
      {from: o.from, to: o.to, max: 0.5, loop: true}
    )
    if (o.cap) this.bar(z, y + h, w + 0.03, 0.022, o.cap, {from: o.from, to: o.to})
    return this
  }

  /** Filar w wodzie: trzon, cokół tuż nad wodą i ostroga, która łamie krę */
  pier(
    x: number,
    wide: number,
    half: number,
    color: string,
    o: {top?: number; nose?: number; foot?: string | null; taper?: number} = {}
  ): this {
    const top = o.top ?? this.deck(x) - 0.08
    this.s.box(x, this.bottom, 0, wide, top - this.bottom, half * 2, color, {taper: o.taper ?? 1, taperZ: 1})
    if (o.nose) this.both(side => this.nose(x, wide, side * half, side * o.nose!, WATER + 0.26, color))
    if (o.foot !== null) {
      const foot = o.foot ?? shade(color, 0.72)
      this.s.box(x, this.bottom, 0, wide + 0.12, WATER + 0.1 - this.bottom, half * 2 + 0.12, foot, {top: shade(foot, 1.15), taper: 0.94})
      if (o.nose) this.both(side => this.nose(x, wide + 0.1, side * (half + 0.04), side * (o.nose! + 0.05), WATER + 0.1, foot))
    }
    return this
  }

  /** Klin od strony nurtu; `out` ze znakiem mówi, w którą stronę sterczy */
  nose(x: number, wide: number, z: number, out: number, top: number, color: string): this {
    const [l, r, tip] = [x - wide / 2, x + wide / 2, z + out]
    const flip = out < 0
    const q = (a: Vec, b: Vec, c: Vec, d: Vec, tint: number): void =>
      void (flip ? this.s.quad(b, a, d, c, shade(color, tint)) : this.s.quad(a, b, c, d, shade(color, tint)))
    q([l, this.bottom, z], [x, this.bottom, tip], [x, top, tip], [l, top, z], 0.95)
    q([x, this.bottom, tip], [r, this.bottom, z], [r, top, z], [x, top, tip], 1.05)
    const peak: Vec = [x, top + 0.1, z]
    if (flip) this.s.tri([x, top, tip], [l, top, z], peak, shade(color, 1.1)).tri([r, top, z], [x, top, tip], peak, shade(color, 1.16))
    else this.s.tri([l, top, z], [x, top, tip], peak, shade(color, 1.1)).tri([x, top, tip], [r, top, z], peak, shade(color, 1.16))
    return this
  }

  /** Przyczółek na obu brzegach: bez niego most wisiałby nad skarpą */
  banks(half: number, color: string, o: {deep?: number; cap?: string; long?: number} = {}): this {
    const long = o.long ?? 0.3
    for (const side of [-1, 1]) {
      const x = side * (this.end + long / 2 - 0.05)
      const top = this.deck(side * (this.end + long)) + (this.road ? TROUGH : 0.008)
      this.s.box(x, BOTTOM, 0, long, top - BOTTOM, half * 2 + 0.06, color, {top: o.cap ?? shade(color, 1.1)})
      for (const z of [-1, 1]) {
        const r = this.random()
        this.s.ico(side * (this.end + 0.02 + r * 0.1), -0.16, z * (half + 0.13), 0.11 + r * 0.04, shade(color, 0.92), {
          jag: 0.25,
          squash: 0.7,
          seed: z + side * 3
        })
      }
    }
    return this
  }

  /** Otwory między filarami, po równo na całej długości */
  openings(count: number, pier: number): [number, number][] {
    const wide = (this.long - (count - 1) * pier) / count
    return Array.from({length: count}, (_, i) => [-this.end + i * (wide + pier), -this.end + i * (wide + pier) + wide])
  }

  /** Ściana z łukami od wody po pomost */
  arcade(
    holes: readonly (readonly [number, number])[],
    half: number,
    color: string,
    o: {
      spring?: number
      cover?: number
      ring?: string
      seg?: number
      nose?: number
      sharp?: number
      foot?: string
      under?: string
      top?: number
    } = {}
  ): this {
    const {s} = this
    const spring = o.spring ?? WATER + 0.08
    const seg = o.seg ?? 8
    const top = (x: number): number => this.deck(x) + (o.top ?? -0.01)
    holes.forEach(([x0, x1], h) => {
      const crown = this.deck((x0 + x1) / 2) - (o.cover ?? 0.13)
      const curve = (i: number, grow = 0): [number, number] => {
        const t = Math.cos(Math.PI * (1 - i / seg))
        const up = Math.max(0, 1 - Math.abs(t) ** (o.sharp ?? 2)) ** (o.sharp ? 1 : 0.5)
        const w = (x1 - x0) / 2
        return [(x0 + x1) / 2 + t * (w + grow), spring + up * (crown - spring + grow)]
      }
      for (let i = 0; i < seg; i++) {
        const [[ax, ay], [bx, by]] = [curve(i), curve(i + 1)]
        const c = shade(color, 0.96 + ((i * 5 + h * 3) % 4) * 0.025)
        s.quad([ax, ay, half], [bx, by, half], [bx, top(bx), half], [ax, top(ax), half], c)
        s.quad([bx, by, -half], [ax, ay, -half], [ax, top(ax), -half], [bx, top(bx), -half], c)
        s.quad([ax, ay, half], [ax, ay, -half], [bx, by, -half], [bx, by, half], o.under ?? shade(color, 0.7))
        if (!o.ring) continue
        const [[cx, cy], [dx, dy]] = [curve(i, 0.055), curve(i + 1, 0.055)]
        const r = shade(o.ring, i % 2 ? 1.05 : 0.95)
        const e = half + 0.012
        s.quad([ax, ay, e], [bx, by, e], [dx, dy, e], [cx, cy, e], r)
        s.quad([bx, by, -e], [ax, ay, -e], [cx, cy, -e], [dx, dy, -e], r)
      }
      const next = holes[h + 1]
      if (!next) return
      const [x, wide, high] = [(x1 + next[0]) / 2, next[0] - x1, top((x1 + next[0]) / 2)]
      // Pod jezdnią filar kończy się pod korytem, a do góry idą tylko jego boki
      const low = this.road ? Math.min(top(x1), top(next[0])) + TROUGH : high
      this.pier(x, wide, half, color, {top: low, nose: o.nose, foot: o.foot})
      if (low < high) this.both(side => s.box(x, low - 0.01, (side * (half + LANE)) / 2, wide, high - low + 0.01, half - LANE, color))
    })
    return this
  }

  /** Lina nośna od punktu do punktu ze zwisem `drop` poniżej prostej; oddaje jej wysokość w miejscu x */
  cable(a: Vec, b: Vec, drop: number, r: number, color: string, seg = 8): (x: number) => number {
    const at = (t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
    for (let i = 0; i < seg; i++) stick(this.s, at(i / seg), at((i + 1) / seg), r, color)
    return x => at((x - a[0]) / (b[0] - a[0]))[1]
  }

  /** Latarnia na poręczy; po zmroku świeci na pomost */
  lantern(x: number, z: number, h: number, color: string, o: {bulb?: string; y?: number; light?: boolean} = {}): this {
    const y = this.deck(x) + (o.y ?? 0.02)
    stick(this.s, [x, y, z], [x, y + h, z], 0.012, color)
    this.s.as({neon: 0.75, season: 'czysty'}, s => s.cylinder(x, y + h, z, 0.022, 0.05, o.bulb ?? '#ffe0a0', {r2: 0.034, sides: 5}))
    this.s.cylinder(x, y + h + 0.05, z, 0.042, 0.03, color, {r2: 0, sides: 5})
    if (o.light !== false) this.lamps.push({x, z: z * 0.6, r: 2.2, color: '#ffc978', power: 0.8})
    return this
  }

  /** Belka między dwoma punktami, odbita na drugą stronę mostu */
  twin(a: Vec, b: Vec, wide: number, thick: number, color: string): this {
    return this.both(side => void beam(this.s, [a[0], a[1], a[2] * side], [b[0], b[1], b[2] * side], wide, thick, color))
  }
}

/** Chorągiewka na maszcie */
export function flag(s: Shape, x: number, y: number, z: number, h: number, colors: readonly string[], size = 0.22): Shape {
  stick(s, [x, y, z], [x, y + h, z], 0.01, '#cfd3d8')
  const stripe = (size * 0.62) / colors.length
  colors.forEach((c, i) => {
    const t = y + h - i * stripe
    const wave = size * 0.12
    s.as({season: 'czysty', sway: 0.25}, q => {
      const p = (u: number, v: number): Vec => [x + u * size, v, z + Math.sin(u * 5) * wave]
      for (const [u, v] of [
        [0, 0.5],
        [0.5, 1]
      ] as const) {
        q.quad(p(u, t - stripe), p(v, t - stripe), p(v, t), p(u, t), c)
        q.quad(p(v, t - stripe), p(u, t - stripe), p(u, t), p(v, t), shade(c, 0.9))
      }
    })
  })
  return s
}

/** Blanki na szczycie baszty */
export function battlement(s: Shape, x: number, y: number, z: number, r: number, color: string, sides = 8): Shape {
  for (let i = 0; i < sides; i += 2) {
    const a = ((i + 0.5) / sides) * Math.PI * 2
    s.box(x + Math.cos(a) * r * 0.86, y, z - Math.sin(a) * r * 0.86, r * 0.42, 0.07, r * 0.42, color)
  }
  return s
}
