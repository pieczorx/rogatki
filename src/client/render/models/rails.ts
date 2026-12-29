import {hash, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {beam, C, decal, stick, turned} from './tools.ts'

// Drobiazgi torowe. Wszystkie stoją w układzie toru: X wzdłuż szyn, Z w bok, y = 0 to podtorze.

export const GAUGE = 0.155
export const BED = 0.05
export const RAIL_TOP = 0.115
export const SLEEPER_TOP = 0.08
/** Drut jezdny: tu sięgają pantografy */
export const WIRE_LEVEL = 1.02
/** Lina nośna nad słupem i w połowie przęsła */
export const CARRIER = {high: 1.27, low: 1.13} as const
/** Słupy telegraficzne: jak daleko od osi i na jakiej wysokości wiszą druty */
export const POLE_SIDE = 0.475
export const POLE_WIRES: readonly (readonly [number, number])[] = [
  [-0.125, 1.485],
  [0.125, 1.485],
  [-0.085, 1.325],
  [0.085, 1.325]
]

const memo = <A extends readonly (number | string | boolean)[]>(make: (...a: A) => Shape): ((...a: A) => Shape) => {
  const made = new Map<string, Shape>()
  return (...a) => {
    const key = a.join('|')
    let s = made.get(key)
    if (!s) made.set(key, (s = make(...a)))
    return s
  }
}

/** Kanciasty kamyk: trzy ścianki z czubkiem nie na środku */
export function pebble(s: Shape, x: number, y: number, z: number, r: number, color: string, h: number, tall = 0.8): void {
  const a = (h & 255) / 40
  const at = (i: number): Vec => {
    const k = r * (0.75 + ((h >> (i * 3 + 4)) & 7) / 14)
    return [x + Math.cos(a + (i * Math.PI * 2) / 3) * k, y, z - Math.sin(a + (i * Math.PI * 2) / 3) * k]
  }
  const top: Vec = [x + (((h >>> 14) & 15) / 15 - 0.5) * r, y + r * tall, z + (((h >>> 18) & 15) / 15 - 0.5) * r]
  s.tri(at(0), at(1), top, color).tri(at(1), at(2), top, shade(color, 0.9)).tri(at(2), at(0), top, shade(color, 1.07))
}

const STONES = ['#c3bab0', '#a39a92', '#8e867f', '#b3a99d', '#cfc6ba', '#968a80'] as const
export const GRAVELS = 6
/** Garść tłucznia na ćwierci pola: leży na ławie i osypuje się po skarpie */
export const gravel = memo((variant: number): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  const random = sequence(hash(variant, 5, 71))
  for (let i = 0; i < 13; i++) {
    const side = random() < 0.5 ? -1 : 1
    // Najwięcej kamyków widać na skarpie, bo na ławie zasłaniają je podkłady
    const z = i < 5 ? (random() - 0.5) * 0.22 : side * (0.2 + random() * 0.24)
    const far = Math.abs(z)
    const y = far < 0.3 ? BED - 0.004 : BED - ((far - 0.3) / 0.14) * 0.075
    pebble(
      s,
      (random() - 0.5) * 0.24,
      y,
      z,
      0.016 + random() * (far > 0.24 ? 0.024 : 0.012),
      STONES[Math.floor(random() * STONES.length)]!,
      hash(i, variant, 9)
    )
  }
  return s
})

const WOOD = ['#6d4b36', '#7a563d', '#604231', '#836047', '#70503f'] as const
export const SLEEPERS = 6
/** Podkład z mocowaniem szyn. Drewniany bywa popękany i krzywy, betonowy jest równy jak przepis. */
export const sleeper = memo((concrete: boolean, variant: number, long: number): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  const h = hash(variant, 3, 17)
  const half = long / 2
  if (concrete) {
    const top = ['#cbc5b8', '#c2bbae', '#d0cabe'][variant % 3]!
    // Zwężenie w środku, jak w prawdziwym strunobetonie
    const y = SLEEPER_TOP
    const profile: [number, number, number][] = [
      [-half, y - 0.012, 0.038],
      [-half + 0.05, y, 0.04],
      [-0.09, y - 0.002, 0.036],
      [0.09, y - 0.002, 0.036],
      [half - 0.05, y, 0.04],
      [half, y - 0.012, 0.038]
    ]
    for (let i = 1; i < profile.length; i++) {
      const [z0, y0, w0] = profile[i - 1]!
      const [z1, y1, w1] = profile[i]!
      s.quad([-w0 + 0.008, y0, z0], [-w1 + 0.008, y1, z1], [w1 - 0.008, y1, z1], [w0 - 0.008, y0, z0], shade(top, i === 3 ? 0.93 : 1))
      s.quad([w0, 0.03, z0], [w0 - 0.008, y0, z0], [w1 - 0.008, y1, z1], [w1, 0.03, z1], shade(top, 0.84))
      s.quad([-w1, 0.03, z1], [-w1 + 0.008, y1, z1], [-w0 + 0.008, y0, z0], [-w0, 0.03, z0], shade(top, 0.84))
    }
    for (const k of [-1, 1]) {
      const [z, yy, w] = profile[k < 0 ? 0 : 5]!
      const a: Vec = [-w * k, 0.03, z]
      const b: Vec = [w * k, 0.03, z]
      s.quad(a, b, [(w - 0.008) * k, yy, z], [(-w + 0.008) * k, yy, z], shade(top, 0.9))
      for (const e of [-0.034, 0.034]) s.box(0, SLEEPER_TOP - 0.004, k * GAUGE + e, 0.05, 0.014, 0.018, '#5a5f69', {taper: 0.7})
    }
    return s
  }
  const top = WOOD[variant % WOOD.length]!
  const lean = (((h >>> 3) & 15) / 15 - 0.5) * 0.05
  const w = 0.078 + ((h >>> 7) & 7) / 500
  const one = new Shape().look({season: 'odsniezany'})
  one.box(0, 0.028, 0, w, SLEEPER_TOP - 0.028, long, top, {top: shade(top, 1.1), taper: 0.94, taperZ: 0.985})
  // Jaśniejsze czoło z pęknięciem
  for (const k of [0, 2] as const) {
    decal(one, k, 0, 0.055, k ? -half : half, w * 0.8, 0.036, shade(top, 1.28), 0, 0.001)
    decal(one, k, 0.008, 0.055, k ? -half : half, 0.007, 0.034, shade(top, 0.6), 0, 0.002)
  }
  if (variant % 3 === 0) one.box(0.012, SLEEPER_TOP - 0.004, 0.02, 0.008, 0.0055, 0.13, shade(top, 0.62))
  for (const k of [-1, 1]) {
    one.box(0, SLEEPER_TOP - 0.004, k * GAUGE, 0.062, 0.01, 0.086, '#6b4a3c', {taper: 0.92})
    for (const e of [-0.03, 0.03]) one.box(e > 0 ? 0.017 : -0.017, SLEEPER_TOP + 0.004, k * GAUGE + e, 0.014, 0.014, 0.014, '#4a4348')
  }
  return s.add(one, 0, 0, 0, lean)
})

const tuft = (s: Shape, x: number, y: number, z: number, h: number, seed: number, color: string): void => {
  for (let i = 0; i < 4; i++) {
    const r = hash(seed, i, 13)
    const a = (i / 4) * Math.PI * 2 + (r & 63) / 60
    const lean = 0.35 + ((r >>> 6) & 15) / 30
    const tip: Vec = [x + Math.cos(a) * h * lean, y + h * (0.75 + ((r >>> 11) & 15) / 40), z + Math.sin(a) * h * lean]
    const w = h * 0.14
    const p: Vec = [x - Math.sin(a) * w, y, z + Math.cos(a) * w]
    const q: Vec = [x + Math.sin(a) * w, y, z - Math.cos(a) * w]
    const c = shade(color, 0.86 + ((r >>> 16) & 15) / 40)
    s.tri(p, q, tip, c).tri(q, p, tip, shade(c, 0.88))
  }
}

export const WEEDS = 5
/** Chwasty, które wygrały z odchwaszczarką */
export const weeds = memo((variant: number): Shape => {
  const s = new Shape().look({season: 'trawa', hue: variant * 5})
  const random = sequence(hash(variant, 8, 3))
  const n = 2 + (variant % 3)
  for (let i = 0; i < n; i++) {
    const x = (random() - 0.5) * 0.1
    const z = (random() - 0.5) * 0.12
    tuft(s, x, 0, z, 0.07 + random() * 0.07, variant * 7 + i, ['#8fae4a', '#a9ab52', '#6f9a42'][i % 3]!)
  }
  if (variant === 4) {
    // Mak: na nasypie rośnie najładniej
    s.look({season: 'trawa'})
    stick(s, [0, 0, 0], [0.01, 0.16, 0], 0.004, '#6f9a42')
    s.look({season: 'czysty'}).cylinder(0.01, 0.15, 0, 0.012, 0.025, '#e0402c', {r2: 0.03, sides: 5, top: '#3a1a1c'})
  }
  return s.bend(0.5, 0.18)
})

/** Kozioł oporowy: tor przychodzi od strony +X */
export const buffer = memo((tram: boolean): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  // Kupka piasku na ostatnią chwilę
  s.lathe(
    -0.2,
    0.02,
    0,
    [
      [0.3, 0],
      [0.2, 0.09],
      [0, 0.15]
    ],
    ['#d6bd84', '#e2cc96'],
    7,
    0.4
  )
  for (const k of [-1, 1]) {
    const z = k * GAUGE
    beam(s, [-0.05, 0.08, z], [-0.05, 0.42, z], 0.03, 0.035, '#5b4a44', {caps: true})
    beam(s, [-0.26, 0.07, z], [-0.05, 0.36, z], 0.026, 0.03, '#6d5850')
  }
  const y = tram ? 0.3 : 0.34
  const one = new Shape().look({season: 'odsniezany'}).bevel(-0.02, y - 0.05, 0, 0.06, 0.1, 0.52, C.white, {r: 0.012, bottom: true})
  for (const z of [-0.17, 0, 0.17]) decal(one, 1, 0.01, y, z, 0.085, 0.1, C.red, 0, 0.0015)
  s.add(one)
  if (!tram)
    for (const k of [-1, 1]) {
      s.barrel(0.04, y, k * GAUGE, 0.024, 0.08, C.steelDark, {sides: 6})
      s.barrel(0.085, y, k * GAUGE, 0.05, 0.016, C.steel, {sides: 8})
    }
  // Czerwona latarnia, żeby nikt nie mówił, że nie widział
  s.box(-0.03, y + 0.05, 0, 0.03, 0.05, 0.03, C.black)
  s.box(-0.03, y + 0.1, 0, 0.075, 0.075, 0.075, C.black, {bottom: true})
  s.as({neon: 1}, q => decal(q, 1, 0.0075, y + 0.138, 0, 0.05, 0.05, '#ff3a2c', 0, 0.004))
  s.gable(-0.03, y + 0.175, 0, 0.09, 0.03, 0.09, C.black)
  return s
})

/** Zwrotnik z latarnią: środek przy słupku, tor leży w stronę -Z */
export const pointLever = memo((variant: number): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  for (const x of [-0.06, 0.06]) s.box(x, 0.03, -0.1, 0.05, 0.045, 0.34, '#6d4b36', {top: '#7a563d'})
  s.box(0, 0.07, 0, 0.13, 0.035, 0.08, '#3f444e', {taper: 0.85})
  // Drążek do iglic
  s.box(0, 0.082, -0.24, 0.018, 0.014, 0.42, '#8d97a5')
  const side = variant % 2 ? 1 : -1
  // Przeciwwaga, którą trzeba przerzucić kopniakiem
  stick(s, [0, 0.1, 0.02], [side * 0.15, 0.19, 0.03], 0.01, C.steel)
  s.cylinder(side * 0.15, 0.165, 0.03, 0.036, 0.045, C.white, {sides: 7, top: C.red})
  s.cylinder(side * 0.15, 0.14, 0.03, 0.036, 0.025, C.red, {sides: 7})
  stick(s, [0, 0.1, 0], [0, 0.34, 0], 0.011, C.steelDark)
  s.box(0, 0.335, 0, 0.1, 0.1, 0.1, C.black, {bottom: true})
  s.gable(0, 0.435, 0, 0.12, 0.04, 0.12, '#3f444e', {along: 'z'})
  s.cylinder(0, 0.465, 0, 0.014, 0.03, C.black, {sides: 5})
  for (const k of [0, 1, 2, 3] as const) {
    const [x, z] = [k === 1 ? 0.05 : k === 3 ? -0.05 : 0, k === 0 ? 0.05 : k === 2 ? -0.05 : 0]
    s.as({neon: 0.6}, q => decal(q, k, x, 0.385, z, 0.074, 0.074, '#fff2c8', 0, 0.002))
    decal(s, k, x, 0.385, z, 0.02, 0.07, C.black, 0, 0.004)
    if (k % 2 === 0) decal(s, k, x, 0.4, z, 0.056, 0.02, C.black, 0, 0.0045)
  }
  return s
})

/** Słupek kilometrowy z numerem po obu stronach */
export const milestone = memo((km: number): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  s.bevel(0, -0.02, 0, 0.055, 0.2, 0.12, '#f1ece0', {r: 0.014, top: C.red})
  for (const side of [1, 3] as const) write(s, side, side === 1 ? 0.0275 : -0.0275, 0.095, 0, String(km), 0.055, C.black, {fit: 0.1})
  return s
})

export type TrackSign = 'gwizdz' | 'stoj' | 'zwolnij' | 'teren'
/** Wskaźnik przy torze, licem do pociągu nadjeżdżającego od strony +X */
export const trackSign = memo((kind: TrackSign): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  stick(s, [0, -0.05, 0], [0, 0.52, 0], 0.012, C.steel)
  const plate = (w: number, h: number, y: number, color: string): void => {
    s.box(0, y, 0, 0.014, h, w, color, {bottom: true})
  }
  if (kind === 'gwizdz') {
    // Trójkąt, który każe trąbić przed przejazdem
    for (const [k, c, r] of [
      [0.011, C.black, 0.13],
      [0.013, C.white, 0.1]
    ] as const) {
      s.tri([k, 0.47 - r * 0.5, r * 0.9], [k, 0.47 - r * 0.5, -r * 0.9], [k, 0.47 + r, 0], c)
      if (c === C.black) s.tri([-0.004, 0.47 - r * 0.5, -r * 0.9], [-0.004, 0.47 - r * 0.5, r * 0.9], [-0.004, 0.47 + r, 0], '#8d97a5')
    }
    return write(s, 1, 0.013, 0.462, 0, 'TUT', 0.046, C.black, {fit: 0.1})
  }
  if (kind === 'stoj') {
    plate(0.17, 0.17, 0.42, C.white)
    decal(s, 1, 0.007, 0.505, 0, 0.15, 0.15, C.black, 0, 0.001)
    decal(s, 1, 0.007, 0.505, 0, 0.125, 0.125, C.white, 0, 0.0025)
    return write(s, 1, 0.007, 0.507, 0, 'W4', 0.075, C.black, {lift: 0.004})
  }
  if (kind === 'zwolnij') {
    s.add(
      turned(new Shape().look({season: 'odsniezany'}).box(0, -0.08, 0, 0.014, 0.16, 0.16, C.yellow, {bottom: true}), Math.PI / 4),
      0,
      0.5,
      0
    )
    return write(s, 1, 0.007, 0.5, 0, String([3, 5, 8][hash(1, 2, 3) % 3]), 0.09, C.black, {lift: 0.003})
  }
  plate(0.2, 0.15, 0.42, C.yellow)
  return write(s, 1, 0.007, 0.495, 0, 'PKP?', 0.07, C.black, {fit: 0.17})
})

/** Złączka szyn: dwie blachy z kwadratowymi nakrętkami */
export const joint = memo((): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  for (const k of [-1, 1])
    for (const e of [-1, 1]) {
      s.box(0, 0.084, k * GAUGE + e * 0.014, 0.12, 0.018, 0.009, '#6d5145')
      for (const x of [-0.035, 0.035]) s.box(x, 0.088, k * GAUGE + e * 0.021, 0.012, 0.01, 0.008, '#4a4348')
    }
  return s
})

// --- Słupy telegraficzne ---

const insulator = (s: Shape, x: number, y: number, z: number, color = '#f4f8f6'): void => {
  s.box(x, y - 0.03, z, 0.01, 0.03, 0.01, '#33383f')
  s.as({gloss: 0.8}, q =>
    q.lathe(
      x,
      y,
      z,
      [
        [0.02, 0],
        [0.013, 0.018],
        [0.017, 0.026],
        [0, 0.044]
      ],
      [color, shade(color, 0.86), color],
      5
    )
  )
}

export const POLES = 6
/** Drewniany słup z dwiema poprzeczkami. Środek w miejscu słupa, druty biegną wzdłuż X, tor leży w stronę -Z. */
export const telegraphPole = memo((variant: number): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  const wood = ['#5f4334', '#6b4c3a', '#553c30'][variant % 3]!
  s.cylinder(0, -0.5, 0, 0.034, 2.06, wood, {r2: 0.024, sides: 6, top: shade(wood, 1.35), turn: variant})
  // Betonowa szczudła dla słupa, który już raz się przewrócił
  if (variant % 3 === 1) s.box(0, -0.5, 0.045, 0.045, 0.86, 0.045, '#b3ada2', {taper: 0.85})
  for (const [y, w] of [
    [1.42, 0.33],
    [1.26, 0.25]
  ] as const) {
    s.box(0.028, y, 0, 0.03, 0.035, w, shade(wood, 1.18), {bottom: true})
    for (const k of [-1, 1]) stick(s, [0.03, y, k * w * 0.36], [0.02, y - 0.09, 0], 0.006, '#3d434c')
  }
  for (const [z, y] of POLE_WIRES) insulator(s, 0.028, y - 0.022, z, variant % 4 === 3 ? '#9fd4c6' : '#f4f8f6')
  // Podpora od strony pola, jak na starej fotografii
  if (variant >= 4) {
    beam(s, [0, -0.4, 0.62], [0, 1.02, 0.03], 0.05, 0.05, shade(wood, 1.1))
    s.box(0, 0.3, 0.17, 0.045, 0.045, 0.4, shade(wood, 1.25), {bottom: true})
  }
  s.box(0, 0.62, -0.032, 0.05, 0.07, 0.01, C.yellow, {bottom: true})
  decal(s, 2, 0, 0.655, -0.037, 0.012, 0.045, C.black, 0, 0.001)
  // Wróble mają tu zebranie wspólnoty
  if (variant === 2 || variant === 5)
    for (const [i, z] of [-0.02, 0.05].entries()) {
      s.as({season: 'czysty'}, q => {
        q.ico(0.028, 1.478, z, 0.022, ['#8a6a4c', '#a5835f'], {seed: i, squash: 0.9})
        q.ico(0.028, 1.505, z - 0.012, 0.014, '#6d5039', {seed: 4 + i})
        q.tri([0.022, 1.504, z - 0.024], [0.034, 1.504, z - 0.024], [0.028, 1.504, z - 0.038], '#e8a13a')
      })
    }
  return s
})

// --- Trakcja ---

/** Ażurowa belka z dwóch pasów i zygzaka, w pionie albo poziomie */
export function lattice(s: Shape, a: Vec, b: Vec, w: number, color: string, across: Vec, step = 0.12): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.max(2, Math.round(l / step))
  const at = (t: number, k: number): Vec => [
    a[0] + (b[0] - a[0]) * t + across[0] * k * w * 0.5,
    a[1] + (b[1] - a[1]) * t + across[1] * k * w * 0.5,
    a[2] + (b[2] - a[2]) * t + across[2] * k * w * 0.5
  ]
  for (const k of [-1, 1]) beam(s, at(0, k), at(1, k), 0.018, 0.018, color, {caps: true})
  for (let i = 0; i < n; i++) beam(s, at(i / n, i % 2 ? 1 : -1), at((i + 1) / n, i % 2 ? -1 : 1), 0.009, 0.009, shade(color, 0.86))
}

const MASTS = ['#5c6b66', '#a8a398', '#6d7684'] as const
export const MAST_SIDE = 0.43

const brownDisc = (s: Shape, x: number, y: number, z: number): void => {
  s.as({gloss: 0.6}, q => q.barrel(x, y, z, 0.022, 0.05, '#8c4b33', {along: 'z', sides: 6, cap: '#b0674a'}))
}

/** Wysięgnik nad osią toru: rura nośna, odciąg i ramię, które trzyma drut jezdny */
function arm(s: Shape, from: number, color: string): void {
  const k = Math.sign(from)
  stick(s, [0, CARRIER.high + 0.1, from], [0, CARRIER.high + 0.015, 0.02 * k], 0.011, color)
  stick(s, [0, WIRE_LEVEL + 0.06, from], [0, CARRIER.high + 0.02, 0.05 * k], 0.013, color)
  stick(s, [0, WIRE_LEVEL + 0.085, from * 0.7], [0, WIRE_LEVEL + 0.075, 0.03 * k], 0.008, color)
  stick(s, [0, WIRE_LEVEL + 0.075, 0.03 * k], [0, WIRE_LEVEL + 0.008, 0], 0.006, color)
  brownDisc(s, 0, CARRIER.high + 0.1 - 0.012, from * 0.86)
  brownDisc(s, 0, WIRE_LEVEL + 0.085, from * 0.86)
}

/** Słup trakcyjny po stronie +Z z wysięgnikiem nad tor. `kind` 3 to lekki słup tramwajowy, a na wiadukcie słup nie ma fundamentu. */
export const mast = memo((kind: number, weight: boolean, bracket: boolean, wiadukt: boolean): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  const z = MAST_SIDE
  const top = CARRIER.high + 0.24
  if (wiadukt) s.box(0, -0.13, z, 0.11, 0.17, 0.09, MASTS[2], {bottom: true})
  else s.box(0, -0.45, z, 0.13, 0.5, 0.13, '#b9b3a6', {taper: 0.8, top: '#cac4b8'})
  if (kind === 0) {
    const color = MASTS[0]
    for (const e of [-0.026, 0.026]) lattice(s, [e, 0.04, z], [e * 0.6, top, z], 0.056, color, [0, 0, 1], 0.13)
    s.box(0, top - 0.01, z, 0.05, 0.02, 0.07, color)
  } else if (kind === 1) s.cylinder(0, 0.02, z, 0.036, top - 0.02, MASTS[1], {r2: 0.022, sides: 8, top: '#d8d3c8'})
  else if (kind === 2) {
    // Dwuteownik
    for (const e of [-0.024, 0.024]) s.box(e, 0.03, z, 0.009, top - 0.03, 0.05, MASTS[2])
    s.box(0, 0.03, z, 0.046, top - 0.03, 0.009, shade(MASTS[2], 0.85))
  } else {
    s.cylinder(0, 0.02, z, 0.024, top - 0.1, '#2f5d4a', {r2: 0.016, sides: 6})
    s.cylinder(0, 0.02, z, 0.036, 0.16, '#264c3d', {r2: 0.028, sides: 6})
    s.ico(0, top - 0.06, z, 0.026, '#e0b04a')
  }
  if (bracket) {
    arm(s, z, kind === 3 ? '#2f5d4a' : '#7d8794')
    // Uchwyt i tabliczka „nie dotykać”, której nikt nie czyta
    s.box(0, 0.5, z - 0.04, 0.055, 0.055, 0.008, C.yellow, {bottom: true})
    s.tri([-0.012, 0.51, z - 0.0455], [-0.004, 0.53, z - 0.0455], [0.012, 0.525, z - 0.0455], C.black)
    s.tri([0.012, 0.525, z - 0.0455], [0.002, 0.525, z - 0.0455], [0.008, 0.548, z - 0.0455], C.black)
  }
  if (weight) {
    // Krążki żeliwa na lince: latem niżej, zimą wyżej
    s.barrel(0.05, top - 0.12, z + 0.05, 0.045, 0.018, '#3f444e', {along: 'z', sides: 9})
    stick(s, [0.09, top - 0.12, z + 0.05], [0.09, 0.72, z + 0.05], 0.004, '#30343c')
    for (let i = 0; i < 6; i++) s.cylinder(0.09, 0.36 + i * 0.058, z + 0.05, 0.05, 0.046, i % 2 ? '#8a8d94' : '#9a9da4', {sides: 7})
    for (const e of [-0.055, 0.055]) stick(s, [0.09 + e, 0.05, z + 0.05], [0.09 + e, 0.86, z + 0.05], 0.005, '#6d7684')
  }
  return s
})

/** Bramka nad kilkoma równoległymi torami. Pierwszy tor w z = 0, następne co `gap` w stronę -Z. */
export const gantry = memo((tracks: number, gap: number): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  const color = MASTS[0]
  const from = MAST_SIDE
  const to = -(tracks - 1) * gap - MAST_SIDE
  const top = CARRIER.high + 0.2
  for (const z of [from, to]) {
    s.box(0, -0.45, z, 0.14, 0.5, 0.14, '#b9b3a6', {taper: 0.8, top: '#cac4b8'})
    for (const e of [-0.03, 0.03]) lattice(s, [e, 0.04, z], [e, top + 0.1, z], 0.06, color, [0, 0, 1], 0.14)
  }
  for (const e of [-0.035, 0.035]) lattice(s, [e, top + 0.05, from], [e, top + 0.05, to], 0.1, color, [0, 1, 0], 0.13)
  for (let i = 0; i < tracks; i++) {
    const z = -i * gap
    beam(s, [0, top, z + 0.12], [0, WIRE_LEVEL + 0.06, z + 0.12], 0.014, 0.014, '#7d8794')
    stick(s, [0, CARRIER.high + 0.02, z + 0.12], [0, CARRIER.high + 0.015, z], 0.008, '#7d8794')
    stick(s, [0, WIRE_LEVEL + 0.085, z + 0.12], [0, WIRE_LEVEL + 0.01, z], 0.007, '#7d8794')
    brownDisc(s, 0, CARRIER.high + 0.02, z + 0.07)
    brownDisc(s, 0, WIRE_LEVEL + 0.06, z + 0.07)
  }
  // Gniazdo na bramce: zarządca wie, ale to gatunek chroniony
  if (tracks === 2) {
    s.as({season: 'zwykly'}, q =>
      q.lathe(
        0,
        top + 0.12,
        -gap * 0.5,
        [
          [0.05, 0],
          [0.13, 0.03],
          [0.15, 0.08],
          [0.09, 0.09]
        ],
        ['#8a6a48', '#a38357', '#7a5a3c'],
        8
      )
    )
  }
  return s
})
