import {Shape, shade, type Vec} from '../kit.ts'

// Auta jadą w stronę +X, koła stoją na y = 0

const TYRE = '#24252c'
const HUB = '#c9ced6'
const GLASS = '#4a7087'
const PANE = '#7fb0c6'
const DARK = '#33353f'

/** Zaparkowane auta mają zgaszone światła, jadące i czekające na przejeździe zapalone */
let lit = 1

type Face = readonly [Vec, Vec, Vec, Vec]
const mix = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
/** Prostokąt na czworokącie: (u, v) od lewego dolnego rogu, odsunięty na zewnątrz */
function inset(s: Shape, [a, b, c, d]: Face, u0: number, v0: number, u1: number, v1: number, color: string, out = 0.004): Shape {
  const at = (u: number, v: number): Vec => mix(mix(a, b, u), mix(d, c, u), v)
  const [e, f] = [
    [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
  ] as const
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const
  const l = out / (Math.hypot(...n) || 1)
  const p = (q: Vec): Vec => [q[0] + n[0] * l, q[1] + n[1] * l, q[2] + n[2] * l]
  return s.quad(p(at(u0, v0)), p(at(u1, v0)), p(at(u1, v1)), p(at(u0, v1)), color)
}

const windows = (s: Shape, draw: (s: Shape) => void): Shape => s.as({gloss: 0.95, season: 'czysty'}, draw)

/** Koło: bieżnik, opona i kołpak; od środka nie widać nic, więc nic tam nie ma */
function wheel(s: Shape, x: number, z: number, r: number, wide = 0.05, hub: string = HUB): void {
  const n = 8
  const m = Math.sign(z)
  const at = (i: number, k: number, out: number): Vec => [
    x + Math.cos((i / n) * Math.PI * 2) * r * k,
    r + Math.sin((i / n) * Math.PI * 2) * r * k,
    z + m * out
  ]
  for (let i = 0; i < n; i++) {
    const [a, b] = m > 0 ? [i, i + 1] : [i + 1, i]
    s.quad(at(a, 1, 0), at(b, 1, 0), at(b, 0.58, 0), at(a, 0.58, 0), TYRE).tri(at(a, 0.58, -0.003), at(b, 0.58, -0.003), [x, r, z], hub)
    s.quad(at(b, 1, 0), at(a, 1, 0), at(a, 1, -wide), at(b, 1, -wide), shade(TYRE, 1.25))
  }
}

function wheels(s: Shape, xs: readonly number[], half: number, r: number, wide = 0.05, hub?: string): void {
  for (const x of xs) for (const m of [-1, 1]) wheel(s, x, m * half, r, wide, hub)
}

/** Reflektory z przodu i światła z tyłu */
function lights(s: Shape, front: number, back: number, y: number, z: number, w = 0.055, h = 0.04, round = false): void {
  for (const m of [-1, 1]) {
    const [k, a] = [m * z, w / 2]
    s.as({season: 'czysty', neon: lit * 0.9}, q => {
      if (round) {
        const n = 6
        for (let i = 0; i < n; i++) {
          const p = (j: number): Vec => [
            front + 0.004,
            y + h / 2 + Math.sin((j / n) * Math.PI * 2) * a,
            k - Math.cos((j / n) * Math.PI * 2) * a
          ]
          q.tri([front + 0.006, y + h / 2, k], p(i), p(i + 1), '#fff6d2')
        }
      } else
        q.quad(
          [front + 0.004, y, k + a],
          [front + 0.004, y, k - a],
          [front + 0.004, y + h, k - a],
          [front + 0.004, y + h, k + a],
          '#fff6d2'
        )
    })
    s.as({season: 'czysty', neon: lit * 0.45}, q =>
      q.quad(
        [back - 0.004, y, k - a * 0.9],
        [back - 0.004, y, k + a * 0.9],
        [back - 0.004, y + h, k + a * 0.9],
        [back - 0.004, y + h, k - a * 0.9],
        '#e2352b'
      )
    )
  }
}

const plates = (s: Shape, front: number, back: number, y: number): Shape =>
  s
    .quad(
      [front + 0.006, y, 0.05],
      [front + 0.006, y, -0.05],
      [front + 0.006, y + 0.024, -0.05],
      [front + 0.006, y + 0.024, 0.05],
      '#f2f2ee'
    )
    .quad([back - 0.006, y, -0.05], [back - 0.006, y, 0.05], [back - 0.006, y + 0.024, 0.05], [back - 0.006, y + 0.024, -0.05], '#f2f2ee')

interface Body {
  length: number
  wide: number
  /** Wysokość progu, maski i dachu */
  low: number
  belt: number
  roof: number
  /** Od-do kabiny wzdłuż X na wysokości szyb i dachu */
  cabin: readonly [number, number]
  top: readonly [number, number]
  /** Gdzie są słupki między szybami, w ułamkach kabiny */
  posts: readonly number[]
  axles: readonly [number, number]
  wheel: number
  color: string
  trim?: string
  round?: boolean
}

/** Nadwozie: fazowana skrzynia, kabina ze słupkami i osadzonymi szybami, zderzaki, światła, lusterka */
function body(s: Shape, b: Body): void {
  const half = b.length / 2
  const w = b.wide / 2
  const [y, r, c] = [b.belt, b.roof, b.color]
  const trim = b.trim ?? '#c9ced6'
  s.as({gloss: 0.45}, q => {
    q.bevel(0, b.low, 0, b.length, b.belt - b.low, b.wide, c, {r: 0.022, bottom: true, edge: shade(c, 1.12), top: shade(c, 1.05)})
    const [g, k] = [w * 0.92, w * 0.76]
    const [[x0, x1], [t0, t1]] = [b.cabin, b.top]
    const right: Face = [
      [x0, y, g],
      [x1, y, g],
      [t1, r, k],
      [t0, r, k]
    ]
    const left: Face = [
      [x1, y, -g],
      [x0, y, -g],
      [t0, r, -k],
      [t1, r, -k]
    ]
    const front: Face = [
      [x1, y, g],
      [x1, y, -g],
      [t1, r, -k],
      [t1, r, k]
    ]
    const back: Face = [
      [x0, y, -g],
      [x0, y, g],
      [t0, r, k],
      [t0, r, -k]
    ]
    for (const f of [right, left, front, back]) q.quad(...f, c)
    q.quad([t0, r, k], [t1, r, k], [t1, r, -k], [t0, r, -k], shade(c, 1.12))
    windows(q, v => {
      const edges = [0.05, ...b.posts, 0.95]
      for (let i = 1; i < edges.length; i++) {
        const [u0, u1] = [edges[i - 1]! + (i > 1 ? 0.025 : 0.02), edges[i]! - (i < edges.length - 1 ? 0.025 : 0.02)]
        inset(v, right, u0, 0.08, u1, 0.88, GLASS)
        inset(v, left, 1 - u1, 0.08, 1 - u0, 0.88, GLASS)
      }
      inset(v, front, 0.06, 0.08, 0.94, 0.9, PANE)
      inset(v, back, 0.08, 0.12, 0.92, 0.86, GLASS)
    })
    for (const m of [-1, 1]) q.box(x1 - 0.02, y + 0.006, m * (w + 0.012), 0.03, 0.032, 0.026, DARK, {bottom: true})
  })
  s.box(half - 0.004, b.low - 0.004, 0, 0.034, 0.036, b.wide * 0.98, trim, {bottom: true}).box(
    -half + 0.004,
    b.low - 0.004,
    0,
    0.034,
    0.036,
    b.wide * 0.98,
    trim,
    {bottom: true}
  )
  s.box(0, b.low - 0.018, 0, b.length * 0.94, 0.02, b.wide * 0.86, DARK)
  const h = b.belt - b.low
  s.quad(
    [half + 0.003, b.low + h * 0.42, w * 0.42],
    [half + 0.003, b.low + h * 0.42, -w * 0.42],
    [half + 0.003, b.low + h * 0.78, -w * 0.42],
    [half + 0.003, b.low + h * 0.78, w * 0.42],
    DARK
  )
  lights(s, half, -half, b.low + h * 0.42, w * 0.7, b.round ? 0.062 : 0.07, 0.044, b.round)
  plates(s, half + 0.014, -half - 0.014, b.low + 0.004)
  wheels(s, b.axles, w + 0.003, b.wheel, 0.05)
}

interface Car {
  name: string
  make: (s: Shape) => void
}

const maluch = (color: string): Body => ({
  length: 0.56,
  wide: 0.29,
  low: 0.055,
  belt: 0.165,
  roof: 0.265,
  cabin: [-0.24, 0.14],
  top: [-0.16, 0.06],
  posts: [0.52],
  axles: [0.17, -0.17],
  wheel: 0.054,
  color,
  round: true
})

const small =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, maluch(color))
    // Bagażnik na dachu z walizką, bo w środku nie ma miejsca
    for (const x of [-0.11, 0.01]) s.box(x, 0.265, 0, 0.012, 0.018, 0.2, HUB)
    s.box(-0.05, 0.283, 0, 0.18, 0.055, 0.15, '#a8753f', {top: '#c08a52', bottom: true})
    for (const x of [-0.1, 0]) s.box(x, 0.284, 0, 0.014, 0.056, 0.153, '#6f4a2c')
    // Kratka silnika z tyłu
    for (const y of [0.12, 0.135])
      s.quad([-0.283, y, -0.05], [-0.283, y, 0.05], [-0.283, y + 0.007, 0.05], [-0.283, y + 0.007, -0.05], DARK)
  }

const saloonBody = (color: string): Body => ({
  length: 0.76,
  wide: 0.32,
  low: 0.065,
  belt: 0.185,
  roof: 0.29,
  cabin: [-0.2, 0.17],
  top: [-0.13, 0.08],
  posts: [0.5],
  axles: [0.23, -0.23],
  wheel: 0.062,
  color
})

const strip = (s: Shape, z: number, y: number, h: number, x0: number, x1: number, color: string, out = 0.004): Shape =>
  s
    .quad([x0, y, z + out], [x1, y, z + out], [x1, y + h, z + out], [x0, y + h, z + out], color)
    .quad([x1, y, -z - out], [x0, y, -z - out], [x0, y + h, -z - out], [x1, y + h, -z - out], color)

const saloon =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, saloonBody(color))
    strip(s, 0.16, 0.13, 0.014, -0.35, 0.35, '#e8ebef')
    // Kapelusz na tylnej półce
    s.cylinder(-0.135, 0.19, 0.06, 0.04, 0.03, '#8a6a3a', {sides: 5, r2: 0.022})
  }

/** Klinowaty tył, od którego wszyscy zaczynają opowieść „mój ojciec miał takiego” */
const wedge =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, {
      length: 0.74,
      wide: 0.32,
      low: 0.06,
      belt: 0.18,
      roof: 0.285,
      cabin: [-0.34, 0.18],
      top: [-0.13, 0.07],
      posts: [0.36, 0.66],
      axles: [0.23, -0.22],
      wheel: 0.06,
      color,
      trim: DARK
    })
    strip(s, 0.16, 0.085, 0.036, -0.35, 0.35, DARK)
    s.box(-0.3, 0.2, 0, 0.05, 0.012, 0.28, DARK, {bottom: true})
  }

const estate =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, {
      length: 0.78,
      wide: 0.33,
      low: 0.065,
      belt: 0.185,
      roof: 0.29,
      cabin: [-0.375, 0.17],
      top: [-0.34, 0.07],
      posts: [0.34, 0.66],
      axles: [0.24, -0.24],
      wheel: 0.062,
      color,
      trim: DARK
    })
    for (const x of [-0.24, -0.02]) s.box(x, 0.29, 0, 0.012, 0.022, 0.25, DARK)
    s.box(-0.13, 0.31, -0.055, 0.36, 0.07, 0.13, '#3a3f4c', {taper: 0.9, bottom: true})
    // Rower na dachu, tylne koło kręci się samo
    for (const x of [-0.26, -0.02]) {
      const ring = Array.from(
        {length: 7},
        (_, i) => [x + Math.cos((i / 6) * Math.PI * 2) * 0.072, 0.39 + Math.sin((i / 6) * Math.PI * 2) * 0.072, 0.085] as const
      )
      s.tube(ring, 0.007, TYRE, {sides: 3, caps: false})
    }
    s.tube(
      [
        [-0.26, 0.39, 0.085],
        [-0.17, 0.48, 0.085],
        [-0.05, 0.47, 0.085],
        [-0.02, 0.39, 0.085]
      ],
      0.008,
      '#e0402f',
      {sides: 3, caps: false}
    )
    s.tube(
      [
        [-0.17, 0.48, 0.085],
        [-0.14, 0.38, 0.085],
        [-0.05, 0.47, 0.085]
      ],
      0.008,
      '#e0402f',
      {sides: 3, caps: false}
    )
  }

/** Bus dostawczy: skrzynia i skośna szoferka; tę samą bazę ma karetka */
function vanBody(s: Shape, color: string, accent: string, length = 0.74): void {
  const [f, b, w] = [length / 2, -length / 2, 0.165]
  s.as({gloss: 0.35}, q => {
    q.bevel(-0.09, 0.07, 0, length - 0.18, 0.31, w * 2, color, {r: 0.024, bottom: true, top: shade(color, 1.06), edge: shade(color, 1.1)})
    q.bevel(f - 0.1, 0.07, 0, 0.2, 0.135, w * 1.96, color, {r: 0.02, bottom: true})
    const [x0, y0, y1] = [f - 0.02, 0.2, 0.365]
    const [t, k, g] = [f - 0.165, w * 0.86, w * 0.94]
    const front: Face = [
      [x0, y0, g],
      [x0, y0, -g],
      [t, y1, -k],
      [t, y1, k]
    ]
    q.quad(...front, color)
    const right: Face = [
      [t - 0.03, y0, g],
      [x0, y0, g],
      [t, y1, k],
      [t - 0.03, y1, k]
    ]
    const left: Face = [
      [x0, y0, -g],
      [t - 0.03, y0, -g],
      [t - 0.03, y1, -k],
      [t, y1, -k]
    ]
    q.quad(...right, color).quad(...left, color)
    windows(q, v => {
      inset(v, front, 0.06, 0.06, 0.94, 0.88, PANE)
      inset(v, right, 0.16, 0.08, 0.84, 0.76, GLASS)
      inset(v, left, 0.16, 0.08, 0.84, 0.76, GLASS)
      v.quad([b - 0.004, 0.22, -0.1], [b - 0.004, 0.22, -0.012], [b - 0.004, 0.33, -0.012], [b - 0.004, 0.33, -0.1], GLASS).quad(
        [b - 0.004, 0.22, 0.012],
        [b - 0.004, 0.22, 0.1],
        [b - 0.004, 0.33, 0.1],
        [b - 0.004, 0.33, 0.012],
        GLASS
      )
    })
    for (const m of [-1, 1]) q.box(f - 0.07, 0.2, m * (w + 0.018), 0.03, 0.055, 0.03, DARK, {bottom: true})
  })
  strip(s, w, 0.15, 0.06, b + 0.03, f - 0.2, accent)
  s.box(f - 0.002, 0.055, 0, 0.03, 0.045, w * 1.96, DARK, {bottom: true}).box(b + 0.002, 0.055, 0, 0.03, 0.04, w * 1.96, DARK, {
    bottom: true
  })
  s.quad([f + 0.003, 0.11, 0.07], [f + 0.003, 0.11, -0.07], [f + 0.003, 0.16, -0.07], [f + 0.003, 0.16, 0.07], DARK)
  lights(s, f, b, 0.115, 0.115, 0.06, 0.045)
  plates(s, f + 0.012, b - 0.012, 0.06)
  wheels(s, [f - 0.13, b + 0.13], w + 0.003, 0.064)
}

const van =
  (color: string, accent: string): ((s: Shape) => void) =>
  s => {
    vanBody(s, color, accent)
    // Paczka narysowana na boku, żeby było wiadomo, czego nie dostarczą
    strip(s, 0.165, 0.18, 0.13, -0.24, -0.06, '#c99a5c', 0.006)
    strip(s, 0.165, 0.18, 0.13, -0.168, -0.132, '#f3e0b8', 0.009)
  }

const tractor = (s: Shape): void => {
  // Ciągnik z przyczepą buraków: cała kolejka za nim też jest częścią krajobrazu
  const red = '#d23a2c'
  s.bevel(0.29, 0.1, 0, 0.2, 0.11, 0.11, red, {r: 0.02, bottom: true, top: '#ea5a44'})
  s.box(0.392, 0.115, 0, 0.012, 0.075, 0.08, DARK)
  for (const m of [-0.035, 0.035]) s.as({neon: lit * 0.9, season: 'czysty'}, q => q.box(0.396, 0.165, m, 0.012, 0.025, 0.025, '#fff6d2'))
  s.box(0.13, 0.08, 0, 0.16, 0.07, 0.17, '#4d5566', {bottom: true})
  for (const [x, z] of [
    [0.05, -0.08],
    [0.05, 0.08],
    [0.19, -0.08],
    [0.19, 0.08]
  ] as const)
    s.box(x, 0.15, z, 0.014, 0.18, 0.014, red)
  s.box(0.12, 0.33, 0, 0.19, 0.022, 0.21, red, {bottom: true})
  windows(s, q => q.quad([0.2, 0.17, 0.075], [0.2, 0.17, -0.075], [0.2, 0.32, -0.075], [0.2, 0.32, 0.075], PANE))
  s.box(0.08, 0.15, 0, 0.06, 0.09, 0.09, '#3f6b8a')
    .box(0.08, 0.24, 0, 0.055, 0.055, 0.055, '#e8bd94')
    .box(0.08, 0.29, 0, 0.075, 0.02, 0.075, '#2f6f4a', {bottom: true})
  s.cylinder(0.33, 0.2, 0.03, 0.012, 0.11, DARK, {sides: 5})
  for (const m of [-1, 1]) {
    wheel(s, 0.12, m * 0.15, 0.1, 0.06, '#f0bf2a')
    wheel(s, 0.34, m * 0.1, 0.055, 0.045, '#f0bf2a')
  }
  s.box(-0.24, 0.1, 0, 0.42, 0.13, 0.28, '#8a5a34', {taperZ: 1.1, taper: 1.04, bottom: true, top: '#7f2c46'})
  strip(s, 0.146, 0.16, 0.012, -0.44, -0.04, '#a8753f', 0.002)
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 7; i++)
      q.ico(-0.38 + (i % 4) * 0.095, 0.24 + (i > 3 ? 0.035 : 0), i % 2 ? 0.06 : -0.05, 0.058, i % 2 ? '#a83a5c' : '#c25a7c', {
        seed: i,
        squash: 0.85
      })
  })
  for (const m of [-1, 1]) wheel(s, -0.27, m * 0.145, 0.06, 0.04)
  s.box(0, 0.09, 0, 0.14, 0.025, 0.025, '#4d5566', {bottom: true})
}

interface Coach {
  length: number
  color: string
  roof: string
  accent: string
  doors: readonly number[]
  axles: readonly number[]
  board: string
}
function coach(s: Shape, o: Coach): void {
  const [f, b, w] = [o.length / 2, -o.length / 2, 0.165]
  s.as({gloss: 0.35}, q => {
    q.bevel(0, 0.06, 0, o.length, 0.33, w * 2, o.color, {r: 0.03, bottom: true, top: o.roof, edge: shade(o.roof, 0.95)})
    const n = Math.round((o.length - 0.16) / 0.15)
    windows(q, v => {
      for (let i = 0; i < n; i++) {
        const x = b + 0.05 + ((i + 0.5) * (o.length - 0.1)) / n
        const isDoor = o.doors.some(d => Math.abs(d - x) < 0.07)
        const a = (o.length - 0.1) / n / 2 - 0.009
        if (!isDoor) strip(v, w, 0.2, 0.125, x - a, x + a, GLASS)
        else {
          v.quad([x - a, 0.08, w + 0.005], [x + a, 0.08, w + 0.005], [x + a, 0.335, w + 0.005], [x - a, 0.335, w + 0.005], '#3f6f8a')
          v.quad([x + a, 0.2, -w - 0.004], [x - a, 0.2, -w - 0.004], [x - a, 0.325, -w - 0.004], [x + a, 0.325, -w - 0.004], GLASS)
        }
      }
      v.quad([f + 0.003, 0.17, w * 0.88], [f + 0.003, 0.17, -w * 0.88], [f + 0.003, 0.325, -w * 0.88], [f + 0.003, 0.325, w * 0.88], PANE)
      v.quad([b - 0.003, 0.2, -w * 0.8], [b - 0.003, 0.2, w * 0.8], [b - 0.003, 0.325, w * 0.8], [b - 0.003, 0.325, -w * 0.8], GLASS)
    })
    // Pasażer przy oknie też kiedyś dojedzie; nocą wnętrze świeci
    if (lit) q.as({season: 'czysty', neon: 0.5}, v => strip(v, w, 0.205, 0.02, b + 0.08, f - 0.12, '#ffe2a8', 0.006))
  })
  strip(s, w, 0.13, 0.035, b + 0.03, f - 0.03, o.accent)
  s.as({neon: 0.9, season: 'czysty'}, q =>
    q.quad([f + 0.006, 0.335, 0.11], [f + 0.006, 0.335, -0.11], [f + 0.006, 0.37, -0.11], [f + 0.006, 0.37, 0.11], o.board)
  )
  for (const x of [b + o.length * 0.3, f - o.length * 0.3]) s.box(x, 0.39, 0, 0.2, 0.03, 0.17, shade(o.roof, 0.9), {taper: 0.85})
  lights(s, f, b, 0.095, 0.12, 0.06, 0.04)
  plates(s, f, b, 0.07)
  for (const m of [-1, 1]) s.box(f + 0.02, 0.23, m * 0.18, 0.024, 0.07, 0.02, DARK, {bottom: true})
  wheels(s, o.axles, w + 0.003, 0.07)
}

const bus = (s: Shape): void => {
  // Zastępczy: jedzie, bo pociąg nie
  coach(s, {length: 0.94, color: '#e9e2d0', roof: '#f7f5ee', accent: '#cf3a2e', doors: [0.4], axles: [0.29, -0.27], board: '#ffb02e'})
  s.quad([0.476, 0.18, 0.13], [0.476, 0.18, 0.04], [0.476, 0.25, 0.04], [0.476, 0.25, 0.13], '#f0bf2a')
}
const cityBus = (s: Shape): void =>
  coach(s, {
    length: 1.1,
    color: '#cf3a2e',
    roof: '#f2e6c8',
    accent: '#f2e6c8',
    doors: [0.46, -0.02, -0.4],
    axles: [0.31, -0.29],
    board: '#ffb84a'
  })

const scooter =
  (color: string): ((s: Shape) => void) =>
  s => {
    for (const x of [-0.15, 0.17]) for (const m of [-1, 1]) wheel(s, x, m * 0.022, 0.055, 0.022)
    s.box(-0.1, 0.08, 0, 0.2, 0.1, 0.1, color, {taperZ: 0.7, bottom: true}).box(-0.09, 0.18, 0, 0.2, 0.028, 0.08, TYRE)
    s.box(0.03, 0.06, 0, 0.12, 0.02, 0.1, color, {bottom: true})
    s.quad([0.1, 0.07, 0.065], [0.1, 0.07, -0.065], [0.14, 0.27, -0.055], [0.14, 0.27, 0.055], color).quad(
      [0.085, 0.07, -0.065],
      [0.085, 0.07, 0.065],
      [0.125, 0.27, 0.055],
      [0.125, 0.27, -0.055],
      shade(color, 0.8)
    )
    s.box(0.13, 0.265, 0, 0.018, 0.018, 0.2, TYRE, {bottom: true})
    s.as({neon: lit * 0.9, season: 'czysty'}, q => q.box(0.145, 0.215, 0, 0.02, 0.045, 0.045, '#fff6d2', {bottom: true}))
    s.box(-0.05, 0.2, 0, 0.085, 0.14, 0.13, '#3f6b8a', {taper: 0.85})
      .box(0.03, 0.26, 0.055, 0.13, 0.03, 0.03, '#3f6b8a', {bottom: true})
      .box(0.03, 0.26, -0.055, 0.13, 0.03, 0.03, '#3f6b8a', {bottom: true})
    s.box(0.03, 0.12, 0.035, 0.05, 0.1, 0.035, '#33353f').box(0.03, 0.12, -0.035, 0.05, 0.1, 0.035, '#33353f')
    s.ico(-0.045, 0.395, 0, 0.062, '#f0bf2a', {seed: 1}).box(0.008, 0.375, 0, 0.02, 0.03, 0.07, DARK, {bottom: true})
    // Pizza stygnie w kufrze
    s.box(-0.22, 0.2, 0, 0.14, 0.13, 0.15, '#cf3a2e', {top: '#f7f5ee', bottom: true})
  }

const siren = (s: Shape, x: number, y: number, a = '#4a8aff', b = '#4a8aff'): Shape => {
  s.box(x, y, 0, 0.05, 0.014, 0.17, DARK)
  return s.as({neon: 0.8, season: 'czysty'}, q =>
    q.box(x, y + 0.012, 0.05, 0.042, 0.03, 0.06, a).box(x, y + 0.012, -0.05, 0.042, 0.03, 0.06, b)
  )
}

const taxi = (s: Shape): void => {
  body(s, saloonBody('#f0b82a'))
  for (let i = 0; i < 14; i++) strip(s, 0.16, 0.125 + (i % 2) * 0.012, 0.012, -0.33 + i * 0.047, -0.283 + i * 0.047, '#22242b')
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(-0.02, 0.29, 0, 0.05, 0.035, 0.12, '#fff0b8', {taper: 0.85}))
}

const police = (s: Shape): void => {
  body(s, {...saloonBody('#e9ecef'), trim: DARK})
  strip(s, 0.16, 0.105, 0.045, -0.35, 0.35, '#2458a0')
  siren(s, -0.02, 0.29, '#4a8aff', '#ff4a3a')
}

const ambulance = (s: Shape): void => {
  vanBody(s, '#f7f5ee', '#cf3a2e', 0.78)
  strip(s, 0.165, 0.225, 0.09, -0.2, -0.17, '#cf3a2e', 0.007)
  strip(s, 0.165, 0.255, 0.03, -0.23, -0.14, '#cf3a2e', 0.0075)
  siren(s, 0.16, 0.38)
}

/** Śmieciarka: przyjeżdża o szóstej, słychać ją od piątej */
const garbage = (s: Shape): void => {
  const c = '#e5822c'
  s.bevel(0.36, 0.08, 0, 0.22, 0.29, 0.32, '#f2eee4', {r: 0.025, bottom: true})
  windows(s, q => {
    q.quad([0.474, 0.21, 0.135], [0.474, 0.21, -0.135], [0.474, 0.33, -0.135], [0.474, 0.33, 0.135], PANE)
    strip(q, 0.16, 0.21, 0.11, 0.29, 0.43, GLASS)
  })
  s.box(-0.1, 0.09, 0, 0.7, 0.04, 0.26, DARK, {bottom: true})
  s.bevel(-0.05, 0.13, 0, 0.54, 0.29, 0.33, c, {r: 0.04, bottom: true, top: shade(c, 1.12)})
  for (const x of [-0.24, -0.08, 0.08]) strip(s, 0.165, 0.15, 0.24, x, x + 0.018, shade(c, 0.82), 0.003)
  s.bevel(-0.4, 0.1, 0, 0.2, 0.31, 0.33, shade(c, 0.85), {r: 0.03, bottom: true})
  s.box(-0.485, 0.14, 0, 0.05, 0.16, 0.24, DARK)
  s.box(-0.5, 0.1, 0.06, 0.07, 0.1, 0.08, '#2f8a5c', {taper: 1.15, bottom: true})
  for (const m of [-1, 1]) {
    s.box(-0.46, 0.02, m * 0.13, 0.08, 0.02, 0.06, '#8b94a1', {bottom: true})
    s.box(-0.44, 0.08, m * 0.185, 0.06, 0.16, 0.05, '#f0e02a')
      .box(-0.44, 0.24, m * 0.185, 0.045, 0.05, 0.045, '#e8bd94')
      .box(-0.44, 0.285, m * 0.185, 0.055, 0.018, 0.055, c, {bottom: true})
  }
  s.as({neon: 0.8, season: 'czysty'}, q => q.box(0.36, 0.37, 0, 0.05, 0.03, 0.16, '#ffa02a'))
  lights(s, 0.47, -0.5, 0.115, 0.12, 0.055, 0.04)
  wheels(s, [0.34, -0.12, -0.28], 0.163, 0.07)
}

const suv = (s: Shape): void => {
  body(s, {
    length: 0.74,
    wide: 0.33,
    low: 0.085,
    belt: 0.22,
    roof: 0.345,
    cabin: [-0.36, 0.16],
    top: [-0.31, 0.06],
    posts: [0.36, 0.68],
    axles: [0.23, -0.23],
    wheel: 0.075,
    color: '#2c2e38',
    trim: '#8b94a1'
  })
  for (const m of [-0.11, 0.11]) s.box(-0.12, 0.345, m, 0.34, 0.016, 0.014, '#8b94a1')
  // Zapasowe koło z tyłu, bo kto wie, co jest za rondem
  s.barrel(-0.385, 0.185, 0, 0.062, 0.03, TYRE, {along: 'x', sides: 8, cap: HUB})
}

/** Furgonetka z lodami: melodyjka gra od maja do września */
const iceCream = (s: Shape): void => {
  vanBody(s, '#fbeef0', '#f0a0b4')
  strip(s, 0.165, 0.215, 0.1, -0.24, -0.02, '#7fc8bc', 0.006)
  s.box(-0.13, 0.31, 0.21, 0.26, 0.014, 0.09, '#f0a0b4', {bottom: true})
  s.lathe(
    -0.13,
    0.36,
    0,
    [
      [0.02, 0],
      [0.07, 0.13],
      [0, 0.13]
    ],
    '#d8a25a',
    7
  )
    .ico(-0.13, 0.52, 0, 0.075, '#f7b8c8', {seed: 2})
    .ico(-0.12, 0.6, 0.005, 0.045, '#fff3dc', {seed: 3})
}

const pickup = (s: Shape): void => {
  body(s, {
    length: 0.8,
    wide: 0.33,
    low: 0.075,
    belt: 0.195,
    roof: 0.31,
    cabin: [-0.09, 0.2],
    top: [-0.06, 0.1],
    posts: [],
    axles: [0.25, -0.25],
    wheel: 0.07,
    color: '#5a7f5a',
    trim: '#8b94a1'
  })
  s.box(-0.24, 0.19, 0, 0.27, 0.012, 0.25, DARK)
  for (const m of [-1, 1]) s.box(-0.24, 0.19, m * 0.145, 0.29, 0.045, 0.022, '#5a7f5a')
  // Rura kanalizacyjna, której nie widać w żadnym lusterku
  for (const m of [-0.05, 0.05]) s.barrel(-0.2, 0.245, m, 0.036, 0.46, m > 0 ? '#e5822c' : '#c9ced6', {along: 'x', sides: 7, cap: DARK})
}

const CARS: readonly Car[] = [
  {name: 'czerwony maluch z walizką na dachu', make: small('#d23a2c')},
  {name: 'duży fiat w kolorze musztardy', make: saloon('#d3a03a')},
  {name: 'polonez, bordowy, jeden właściciel', make: wedge('#8f2a3a')},
  {name: 'kombi z boksem i rowerem', make: estate('#3f5f8f')},
  {name: 'kurier, który już był i nie zastał', make: van('#f2efe6', '#2f8a5c')},
  {name: 'traktor z przyczepą buraków', make: tractor},
  {name: 'autobus zastępczy', make: bus},
  {name: 'skuter z pizzą', make: scooter('#3fa58c')},
  {name: 'seledynowy maluch z walizką na dachu', make: small('#7fbcaa')},
  {name: 'biały duży fiat po dziadku', make: saloon('#efeadc')},
  {name: 'zielony polonez z hakiem', make: wedge('#4a7a52')},
  {name: 'srebrne kombi sprowadzone z Niemiec', make: estate('#a8b0bc')},
  {name: 'dostawczak z meblościanką w środku', make: van('#e6b83a', '#1d3157')},
  {name: 'żółty maluch w drodze nad Bałtyk', make: small('#e6b83a')},
  {name: 'taksówka, licznik bije od wczoraj', make: taxi},
  {name: 'autobus miejski, linia zero', make: cityBus},
  {name: 'śmieciarka, słychać ją od piątej', make: garbage},
  {name: 'karetka na sygnale', make: ambulance},
  {name: 'radiowóz, który tylko patrzy', make: police},
  {name: 'terenówka, w terenie jeszcze nie była', make: suv},
  {name: 'furgonetka z lodami', make: iceCream},
  {name: 'pikap z rurą bez chorągiewki', make: pickup}
]

export const CAR_VARIANTS = CARS.length
const cars: (Shape | undefined)[] = []
const asleep: (Shape | undefined)[] = []
const index = (variant: number): number => ((Math.trunc(variant) % CARS.length) + CARS.length) % CARS.length

function car(store: (Shape | undefined)[], variant: number, on: number): Shape {
  const i = index(variant)
  let s = store[i]
  if (!s) {
    s = new Shape()
    lit = on
    CARS[i]!.make(s)
    lit = 1
    store[i] = s
  }
  return s
}

/** Samochód jadący w stronę +X, koła na y = 0 */
export const carShape = (variant: number): Shape => car(cars, variant, 1)
/** To samo auto ze zgaszonymi światłami */
export const parkedShape = (variant: number): Shape => car(asleep, variant, 0)

export const carName = (variant: number): string => CARS[index(variant)]!.name
