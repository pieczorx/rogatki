import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  flowers,
  gableRoof,
  hipRoof,
  lawn,
  letters,
  neon,
  on,
  parked,
  patch,
  plate,
  shell,
  shine,
  slab,
  spread,
  tree,
  type Wall,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../../tools.ts'
import {
  arch,
  around,
  buttresses,
  crux,
  dial,
  dome,
  flood,
  lamp,
  merlons,
  pierced,
  pinnacle,
  plaza,
  polar,
  pond,
  rampart,
  rib,
  ringSide,
  rose,
  spot,
  stairs,
  statue,
  tourist,
  turret
} from './czesci.ts'

// Polska: wieże, zamki i cegła

const CEGLA = '#b0563f'
const CEGLA_C = '#8f4433'
const DACHOWKA = '#b8523a'

/** Attyka: murek z rzędem kamiennych piramidek */
function attic(s: Shape, w: Wall, l: number, y: number, n: number, h: number, color: string): void {
  slab(s, w, 0, y, l + 0.06, 0.05, 0.05, color)
  rib(s, w, 0, y + 0.05, l, h * 0.34, 0.03, shade(color, 0.96))
  s.quad(
    on(w, -l / 2, y + 0.05 + h * 0.34, 0.03),
    on(w, l / 2, y + 0.05 + h * 0.34, 0.03),
    on(w, l / 2, y, -0.05),
    on(w, -l / 2, y, -0.05),
    color
  )
  for (const a of spread(n, l))
    s.lathe(
      ...on(w, a, y + 0.05 + h * 0.3, -0.015),
      [
        [Math.min(0.09, (l / n) * 0.3), 0],
        [0, h * 0.7]
      ],
      color,
      4,
      Math.PI / 4
    )
}

/** Prostokątne okna w kracie: najtańszy sposób na kilkaset okien */
function grid(
  s: Shape,
  w: Wall,
  cols: readonly number[],
  rows: readonly number[],
  wide: number,
  h: number,
  dark = '#4d6478',
  lit = 1
): void {
  s.as({neon: 0, gloss: 0.7, season: 'czysty'}, q => {
    for (const y of rows) for (const a of cols) plate(q, w, a, y, wide, h, dark, 0.012, lit)
  })
}

// --- Pałac Kultury i Nauki Jazdy ---

export const pekin = variants(1, () => {
  const s = new Shape()
  const [stone, trim, dark] = ['#cdb98f', '#e2d1aa', '#b5a077']
  plaza(
    s,
    9,
    (x, z) =>
      z > 1.9 ? ((Math.floor(x) + Math.floor(z)) % 2 ? '#aaa59a' : '#b4afa4') : Math.abs(x) < 2.6 && z > -2.6 && z < 0.6 ? null : '#c2b9a6',
    1
  )
  const cz = -0.95
  /** Kostka z pilastrami, oknami i attyką */
  const cube = (
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    h: number,
    n: number,
    m: number,
    floors: number,
    teeth = 0.34
  ): void => {
    flood(s, 0.2, q => {
      shell(q, x, y, z, w, h, d, stone)
      q.quad(
        [x - w / 2, y + h, z + d / 2],
        [x + w / 2, y + h, z + d / 2],
        [x + w / 2, y + h, z - d / 2],
        [x - w / 2, y + h, z - d / 2],
        dark
      )
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w, d, k, y)
        const [l, c] = k % 2 ? [d, m] : [w, n]
        grid(
          q,
          f,
          spread(c, l * 0.92),
          Array.from({length: floors}, (_, i) => 0.12 + (i * (h - 0.16)) / floors),
          (l / c) * 0.4,
          ((h - 0.16) / floors) * 0.62
        )
        for (const a of spread(c + 1, l * 0.92 + (l * 0.92) / c)) rib(q, f, a, 0, (l / c) * 0.26, h, 0.028, trim)
        attic(q, f, l, h, Math.max(3, Math.round(l / 0.36)), teeth, trim)
      }
    })
  }
  // Podium i cztery pawilony na rogach
  cube(0, cz, 5.6, 3.7, 0, 0.92, 12, 8, 2, 0.24)
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const [x, z] = [a * 2.75, cz + b * 1.72]
      cube(x, z, 1.5, 1.4, 0, 1.5, 4, 4, 3)
      flood(s, 0.22, q => {
        // Portyk z posągiem przodownika nauki jazdy
        const f = wall(x, z + b * 0.72, b > 0 ? 0 : Math.PI)
        for (const d of [-0.42, -0.14, 0.14, 0.42])
          q.lathe(
            ...on(f, d, 0, 0.12),
            [
              [0.055, 0],
              [0.046, 0.86]
            ],
            trim,
            6
          )
        slab(q, f, 0, 0.86, 1.1, 0.13, 0.2, trim)
        if (b > 0) for (const d of [-0.42, 0.42]) statue(q, ...on(f, d, 0.99, 0.1), 0.26, dark)
      })
    }
  }
  // Sala Kongresowa z tyłu
  flood(s, 0.18, q => {
    q.cylinder(0, 0, -3.15, 1.28, 0.98, stone, {sides: 18, top: dark})
    q.lathe(
      0,
      0.98,
      -3.15,
      [
        [1.34, 0],
        [1.34, 0.08],
        [0.95, 0.14],
        [0.9, 0.36],
        [0, 0.52]
      ],
      [trim, trim, stone, '#8fa39a'],
      18
    )
    around(
      18,
      a => {
        if (Math.cos(a) > 0.4) return
        const w = ringSide(0, -3.15, 1.265, a)
        arch(q, w, 0, 0.1, 0.24, 0.66, '#4d6478', {glow: 1, frame: trim, n: 4})
      },
      0.5
    )
  })
  // Trzon: kolejne kostki coraz węższe, każda z własną attyką
  cube(0, cz, 3.0, 2.7, 0.92, 1.5, 8, 7, 3)
  cube(0, cz, 2.2, 2.2, 2.42, 1.0, 7, 7, 2)
  cube(0, cz, 1.72, 1.72, 3.42, 3.9, 6, 6, 11)
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    flood(s, 0.22, q => {
      q.box(a * 0.82, 3.42, cz + b * 0.82, 0.36, 4.1, 0.36, trim)
      for (const k of [a > 0 ? 1 : 3, b > 0 ? 0 : 2] as const)
        grid(q, wallOf(a * 0.82, cz + b * 0.82, 0.36, 0.36, k, 3.42), [0], [0.3, 0.75, 1.2, 1.65, 2.1, 2.55, 3.0, 3.45], 0.08, 0.26)
      pinnacle(q, a * 0.82, 7.52, cz + b * 0.82, 0.24, 0.8, trim)
      pinnacle(q, a * 1.36, 2.6, cz + b * 1.2, 0.18, 0.62, trim)
    })
  }
  cube(0, cz, 1.36, 1.36, 7.3, 0.9, 4, 4, 2, 0.4)
  // Zegar milenijny widać z każdego kąta placu
  flood(s, 0.24, q => {
    shell(q, 0, 8.2, cz, 1.12, 0.98, 1.12, stone)
    q.box(0, 9.18, cz, 1.24, 0.08, 1.24, trim, {bottom: true})
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(0, cz, 1.12, 1.12, k, 8.2)
      for (const m of [-1, 1]) slab(q, w, m * 0.5, 0, 0.12, 0.98, 0.04, trim, {bottom: false})
      attic(q, w, 1.12, 1.06, 5, 0.34, trim)
    }
    cube(0, cz, 0.8, 0.8, 9.26, 0.72, 3, 3, 1, 0.3)
    q.box(0, 9.98, cz, 0.52, 0.42, 0.52, trim)
    for (const k of [0, 1, 2, 3] as const) arch(q, wallOf(0, cz, 0.52, 0.52, k, 9.98), 0, 0.06, 0.2, 0.3, '#ffe2a0', {glow: 1, n: 4})
    q.lathe(
      0,
      10.4,
      cz,
      [
        [0.36, 0],
        [0.24, 0.2],
        [0.2, 0.6],
        [0.26, 0.64],
        [0.13, 0.86],
        [0.1, 1.5],
        [0.13, 1.54]
      ],
      [trim, stone, trim, trim, stone, trim],
      8,
      Math.PI / 8
    )
  })
  for (const k of [0, 1, 2, 3] as const) dial(s, wallOf(0, cz, 1.12, 1.12, k, 8.2), 0, 0.5, 0.4, '#8a7448')
  s.as({gloss: 0.7, neon: 0.55, season: 'czysty'}, q =>
    q.lathe(
      0,
      11.94,
      cz,
      [
        [0.1, 0],
        [0.05, 0.5],
        [0.018, 1.1],
        [0.008, 1.62]
      ],
      ['#d8dfe6', '#eef1f4', '#d8dfe6'],
      6
    )
  )
  neon(
    s,
    q => {
      q.box(0, 13.5, cz, 0.045, 0.05, 0.045, '#ff4a3a')
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ] as const)
        q.box(a * 0.6, 9.62, cz + b * 0.6, 0.04, 0.05, 0.04, '#ff4a3a')
    },
    1
  )
  // Wejście główne
  flood(s, 0.24, q => {
    q.box(0, 0, cz + 2.0, 2.3, 1.06, 0.34, stone, {top: dark})
    const g = wall(0, cz + 2.17, 0)
    for (const a of spread(6, 2.0))
      q.lathe(
        ...on(g, a, 0.12, 0.09),
        [
          [0.075, 0],
          [0.062, 0.76]
        ],
        trim,
        8
      )
    for (const a of spread(5, 1.66)) arch(q, g, a, 0.12, 0.2, 0.58, '#5a4632', {kind: 'prosty', glow: 1, frame: trim})
    slab(q, g, 0, 0.88, 2.3, 0.18, 0.2, trim)
    attic(q, wall(0, cz + 2.34, 0), 2.24, 1.06, 9, 0.26, trim)
    stairs(q, g, 0, 2.1, 0.13, 4, 0.13, trim)
  })
  for (const x of [-1.42, 1.42]) {
    s.box(x, 0, 1.68, 0.3, 0.34, 0.3, stone)
    statue(s, x, 0.34, 1.68, 0.5, dark, {arms: 0.2})
  }
  // Plac manewrowy: eLka, pachołki i egzaminator, który już coś zapisuje
  patch(s, -2.2, 3.35, 3.9, 1.9, '#5f636f', 2)
  for (const z of [2.52, 4.18]) patch(s, -2.2, z, 3.7, 0.03, '#f2eee4', 3)
  for (let i = 0; i < 4; i++) patch(s, -3.9 + i * 0.44, 2.82, 0.025, 0.56, '#f2eee4', 3)
  const cone = (x: number, z: number, down = false): void => {
    const q = new Shape().box(0, 0, 0, 0.11, 0.015, 0.11, '#d8752a').lathe(
      0,
      0.012,
      0,
      [
        [0.045, 0],
        [0.032, 0.05],
        [0.022, 0.08],
        [0.008, 0.14]
      ],
      ['#e8791e', '#f2eee4', '#e8791e'],
      6
    )
    s.add(down ? turned(q, 0, 0, 1.45) : q, x, down ? 0.07 : 0.02, z)
  }
  for (const [i, x] of [-3.6, -2.95, -2.3, -0.85].entries()) cone(x, 3.62 + (i % 2) * 0.02, i === 2)
  const car = new Shape()
  parked(car, 0, 0, 0, 1, 0.95, 0)
  car.box(-0.02, 0.27, 0, 0.13, 0.11, 0.035, '#2f78b0', {bottom: true})
  for (const m of [0, Math.PI]) letters(car, wall(-0.02, m ? -0.018 : 0.018, m), 'L', 0, 0.325, 0.08, '#f2eee4', {out: 0.004})
  s.add(car, -1.72, 0.024, 3.84, 0.55)
  tourist(s, -1.35, 4.24, 301)
  // Druga połowa placu: trybuna, fontanna i lipy
  s.cylinder(2.5, 0, 3.3, 0.72, 0.1, trim, {sides: 14})
  s.as({gloss: 0.95, neon: 0.2, season: 'czysty'}, q => {
    q.cylinder(2.5, 0.02, 3.3, 0.64, 0.085, '#4fa3c4', {sides: 14})
    q.lathe(
      2.5,
      0.1,
      3.3,
      [
        [0.05, 0],
        [0.035, 0.42],
        [0.16, 0.48],
        [0.05, 0.56],
        [0, 0.72]
      ],
      '#dff1f6',
      7
    )
    around(4, a =>
      q.lathe(
        2.5 + polar(0.4, a)[0],
        0.1,
        3.3 + polar(0.4, a)[1],
        [
          [0.02, 0],
          [0.012, 0.2],
          [0, 0.26]
        ],
        '#dff1f6',
        4
      )
    )
  })
  shine(s, 2.5, 3.3, 1.2, '#a8dcff', 0.7)
  for (const [x, z, i] of [
    [4.1, 2.5, 3],
    [4.1, 4.1, 6],
    [1.1, 4.1, 8],
    [-4.15, 1.9, 4],
    [4.15, -3.9, 7]
  ] as const)
    tree(s, x, z, 0.85, i)
  for (const [x, z] of [
    [0.3, 2.4],
    [3.5, 2.3],
    [-4.2, 2.6],
    [0.1, 4.25]
  ] as const)
    lamp(s, x, z, 0.72)
  for (const [x, z] of [
    [-2.75, 1.25],
    [0, 1.55],
    [2.75, 1.25],
    [-3.9, -0.9],
    [3.9, -0.9],
    [-2.7, -3.7],
    [2.7, -3.7],
    [0, -4.4]
  ] as const)
    spot(s, x, z, 1.8, '#d9b8ff', 0.9)
  for (const [i, [x, z]] of (
    [
      [0.55, 2.05],
      [1.7, 2.7],
      [3.3, 3.6],
      [1.4, 3.3]
    ] as const
  ).entries())
    tourist(s, x, z, 311 + i)
  return s
})

// --- Zamek Królewski na Waflu ---

export const wafel = variants(1, () => {
  const s = new Shape()
  const [stone, trim, copper, gold] = ['#e4d8bf', '#f2ead6', '#6f9f8c', '#e6b43c']
  // Wisła, bulwar i samo wzgórze: wafel przekładany kakao
  plaza(s, 8, (_x, z) => (z > 2.95 ? null : '#c4b89c'))
  pond(s, 0, 3.5, 7.98, 0.98, '#5b93a8', 0.016)
  lawn(s, 0, 2.6, 7.98, 0.9, '#7fb04a')
  const ring = (k: number): [number, number][] =>
    (
      [
        [-3.75, 1.35],
        [-2.5, 2.15],
        [1.6, 2.2],
        [3.5, 1.5],
        [3.8, -0.6],
        [3.3, -3.3],
        [0.4, -3.85],
        [-3.2, -3.4],
        [-3.85, -1.2]
      ] as const
    ).map(([x, z]) => [x * k, z * k])
  const layers = [
    ['#d39f62', 0.2],
    ['#6b3f26', 0.07],
    ['#d9a86c', 0.2],
    ['#6b3f26', 0.07],
    ['#dcae74', 0.2]
  ] as const
  let y = 0
  for (const [i, [c, h]] of layers.entries()) {
    s.prism(ring((i % 2 ? 0.985 : 1) - i * 0.006), y, h, c, {top: i === 4 ? '#b9b08e' : shade(c, 0.95)})
    y += h
  }
  const edge = ring(0.976)
  for (let i = 0; i < edge.length; i++) {
    const [a, b] = [edge[i]!, edge[(i + 1) % edge.length]!]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const w = wall((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]))
    // Kratka wafla
    for (let k = 1; k < l / 0.24; k++)
      for (const r of [0, 2, 4]) plate(s, w, -l / 2 + k * 0.24, [0, 0, 0.27, 0, 0.54][r]! + 0.02, 0.022, 0.16, '#b98548', 0.035)
    slab(s, w, 0, y, l + 0.05, 0.2, 0.07, CEGLA, {from: -0.05, top: shade(CEGLA, 1.1)})
    for (const d of spread(Math.round(l / 0.24), l)) slab(s, w, d, y + 0.2, 0.13, 0.1, 0.07, CEGLA, {from: -0.05, top: shade(CEGLA, 1.1)})
  }
  const g = y
  const lift = new Shape()
  // Katedra: gotycka nawa i trzy wieże, każda z innej bajki
  flood(lift, 0.18, q => {
    const [nx, nz] = [-2.0, -0.55]
    shell(q, nx, 0, nz, 0.92, 1.35, 2.6, stone)
    shell(q, nx, 0, nz, 1.6, 0.74, 2.5, stone)
    for (const m of [-1, 1]) {
      const [a, b, n, e] = [nx + m * 0.46, nx + m * 0.84, nz - 1.27, nz + 1.27]
      if (m > 0) q.quad([b, 0.72, e], [b, 0.72, n], [a, 0.98, n], [a, 0.98, e], copper)
      else q.quad([b, 0.72, n], [b, 0.72, e], [a, 0.98, e], [a, 0.98, n], copper)
      const side = wallOf(nx, nz, 1.6, 2.5, m > 0 ? 1 : 3)
      const high = wallOf(nx, nz, 0.92, 2.6, m > 0 ? 1 : 3)
      buttresses(q, side, spread(7, 2.5), 0.78, 0.08, trim, {wide: 0.07})
      for (const d of spread(6, 2.1)) arch(q, high, d, 0.98, 0.12, 0.32, '#4d6478', {kind: 'ostry', glow: 1, n: 4, frame: trim})
    }
    gableRoof(q, nx, 1.35, nz, 0.92, 0.66, 2.6, DACHOWKA, {along: 'z', wall: stone, eave: 0.04, verge: 0.02})
    const front = wallOf(nx, nz, 0.92, 2.6, 0)
    arch(q, front, 0, 0, 0.26, 0.48, '#4a3a2c', {kind: 'ostry', frame: trim, gloss: 0})
    rose(q, front, 0, 0.96, 0.17, trim, ['#3f62a8', '#b23a4c'], 9)
    q.tri(on(front, -0.46, 1.35, 0.05), on(front, 0.46, 1.35, 0.05), on(front, 0, 1.98, 0.05), stone)
    // Wieża Zegarowa z barokowym hełmem
    const [tx, tz] = [-2.85, 0.35]
    shell(q, tx, 0, tz, 0.56, 2.35, 0.56, stone)
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(tx, tz, 0.56, 0.56, k)
      dial(q, w, 0, 2.02, 0.18, gold, undefined, 10)
      arch(q, w, 0, 1.36, 0.16, 0.34, '#4a4338', {frame: trim, gloss: 0, glow: 0.7})
      arch(q, w, 0, 0.66, 0.12, 0.3, '#4d6478', {frame: trim, glow: 1})
      for (const h of [0.5, 1.2, 1.78, 2.28]) slab(q, w, 0, h, 0.6, 0.05, 0.04, trim)
    }
    q.lathe(
      tx,
      2.35,
      tz,
      [
        [0.42, 0],
        [0.4, 0.1],
        [0.26, 0.26],
        [0.2, 0.42],
        [0.25, 0.5],
        [0.23, 0.62],
        [0.1, 0.8],
        [0.11, 0.92],
        [0.04, 1.02],
        [0.02, 1.5]
      ],
      [copper, shade(copper, 1.1), copper, trim, copper, shade(copper, 1.1), trim, copper, gold],
      8,
      Math.PI / 8
    )
    q.ico(tx, 3.86, tz, 0.04, gold)
    // Wieża Zygmuntowska z dzwonem, który słychać aż w Bochni
    const [zx, zz] = [-1.1, -1.35]
    shell(q, zx, 0, zz, 0.66, 2.1, 0.66, CEGLA)
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(zx, zz, 0.66, 0.66, k)
      arch(q, w, 0, 1.4, 0.24, 0.5, '#3c2c24', {kind: 'ostry', frame: trim, gloss: 0, glow: 0.7})
      arch(q, w, 0, 0.7, 0.13, 0.3, '#4d6478', {kind: 'ostry', frame: trim, glow: 1})
      for (const m of [-1, 1]) slab(q, w, m * 0.3, 0, 0.08, 2.1, 0.03, trim, {bottom: false})
    }
    hipRoof(q, zx, 2.1, zz, 0.66, 0.5, 0.66, CEGLA_C, 0, 0.06)
    q.lathe(
      zx,
      2.5,
      zz,
      [
        [0.12, 0],
        [0.1, 0.18],
        [0.02, 0.3],
        [0, 0.62]
      ],
      [copper, copper, gold],
      6
    )
    // Złota kopuła kaplicy Zygmuntowskiej i jej skromniejsza siostra
    for (const [z, c] of [
      [0.5, gold],
      [-0.35, copper]
    ] as const) {
      const x = nx + 1.08
      q.box(x, 0, z, 0.62, 0.62, 0.62, trim)
      q.cylinder(x, 0.62, z, 0.27, 0.28, stone, {sides: 8})
      around(8, a => arch(q, ringSide(x, z, 0.25, a, 0.66), 0, 0, 0.09, 0.18, '#4d6478', {glow: 1, n: 3}))
      q.as({gloss: c === gold ? 0.9 : 0.3}, v =>
        dome(v, x, 0.9, z, 0.28, 0.3, c, {sides: 10, lantern: 0.26, stone: trim, ball: gold, steps: 4})
      )
    }
    // Zamek z dziedzińcem w krużgankach
    const wing = (x: number, z: number, w: number, d: number, h: number, n: number, m: number): void => {
      shell(q, x, 0, z, w, h, d, stone)
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w, d, k)
        const [l, c] = k % 2 ? [d, m] : [w, n]
        if (!c) continue
        grid(q, f, spread(c, l * 0.94), [0.14, 0.52, 0.94], 0.12, 0.22)
        slab(q, f, 0, h - 0.06, l, 0.06, 0.05, trim)
      }
      gableRoof(q, x, h, z, w, 0.52, d, DACHOWKA, {along: w > d ? 'x' : 'z', wall: stone, eave: 0.06, verge: 0.03})
    }
    wing(1.7, 0.95, 3.0, 0.62, 1.3, 10, 2)
    wing(1.7, -2.45, 3.0, 0.62, 1.3, 10, 2)
    wing(2.95, -0.75, 0.62, 2.9, 1.3, 2, 9)
    wing(0.45, -0.95, 0.56, 2.5, 1.15, 2, 7)
    for (const [w, l] of [
      [wall(1.7, -2.14, 0), 1.9],
      [wall(2.64, -0.75, -Math.PI / 2), 2.5]
    ] as const) {
      for (const h of [0, 0.42, 0.86]) {
        for (const a of spread(Math.round(l / 0.26), l)) {
          arch(q, w, a, h + 0.05, 0.19, 0.32, '#8c7a64', {gloss: 0, glow: 0.8, n: 5, out: 0.045})
          slab(q, w, a - 0.13, h, 0.035, h > 0.8 ? 0.5 : 0.42, 0.09, trim, {bottom: false})
        }
        slab(q, w, 0, h + 0.38, l + 0.06, 0.035, 0.1, trim)
      }
    }
    // Baszty: Sandomierska i Senatorska
    for (const [x, z, h] of [
      [3.05, 1.05, 2.1],
      [0.4, 1.0, 1.75],
      [3.0, -2.5, 2.0]
    ] as const) {
      shell(q, x, 0, z, 0.6, h, 0.6, CEGLA)
      for (const k of [0, 1, 2, 3] as const) {
        const w = wallOf(x, z, 0.6, 0.6, k)
        grid(q, w, [-0.12, 0.12], [h - 0.45, h - 0.95], 0.1, 0.2)
        slab(q, w, 0, h - 0.06, 0.64, 0.07, 0.05, trim)
      }
      q.lathe(
        x,
        h,
        z,
        [
          [0.47, 0],
          [0.3, 0.3],
          [0.16, 0.42],
          [0.17, 0.56],
          [0.03, 0.78],
          [0, 1.02]
        ],
        [DACHOWKA, copper, trim, copper, gold],
        4,
        Math.PI / 4
      )
    }
  })
  lawn(lift, 1.7, -0.75, 1.5, 1.9, '#8aba4c')
  tree(lift, -0.35, 1.4, 0.7, 4)
  tree(lift, -1.2, 1.55, 0.6, 7)
  tree(lift, -3.1, -1.6, 0.7, 9)
  s.add(lift, 0, g, 0)
  // Smok pod Smoczą Jamą: zieje na zamówienie SMS-em
  const [dx, dz] = [-1.9, 2.62]
  arch(s, wall(-1.6, 2.19, 0), 0, 0, 0.5, 0.42, '#2a2024', {frame: '#a39d94', edge: 0.08, gloss: 0})
  s.ico(dx, 0.1, dz, 0.2, ['#8f8a84', '#a39d94'], {jag: 0.15, squash: 0.8, flat: 0.5, seed: 3})
  s.as({gloss: 0.5}, q => {
    const [c, d] = ['#5f7a4a', '#4a6138']
    q.tube(
      [
        [dx - 0.2, 0.16, dz],
        [dx, 0.42, dz],
        [dx + 0.08, 0.66, dz + 0.02],
        [dx + 0.2, 0.86, dz + 0.08]
      ],
      0.09,
      c,
      {sides: 6, r2: 0.045}
    )
    q.tube(
      [
        [dx - 0.16, 0.2, dz],
        [dx - 0.34, 0.12, dz + 0.1],
        [dx - 0.46, 0.2, dz + 0.2]
      ],
      0.045,
      d,
      {sides: 5, r2: 0.012}
    )
    for (const m of [-1, 1]) {
      q.box(dx + 0.06, 0.12, dz + m * 0.09, 0.07, 0.3, 0.06, d)
      q.tri([dx + 0.02, 0.6, dz + m * 0.05], [dx - 0.28, 0.86, dz + m * 0.2], [dx - 0.1, 0.42, dz + m * 0.06], d).tri(
        [dx - 0.28, 0.86, dz + m * 0.2],
        [dx + 0.02, 0.6, dz + m * 0.05],
        [dx - 0.1, 0.42, dz + m * 0.06],
        d
      )
    }
    q.box(dx + 0.28, 0.82, dz + 0.1, 0.2, 0.09, 0.1, c, {bottom: true, taper: 0.7})
  })
  neon(
    s,
    q => {
      q.tube(
        [
          [dx + 0.38, 0.86, dz + 0.12],
          [dx + 0.56, 0.88, dz + 0.17],
          [dx + 0.74, 0.96, dz + 0.22]
        ],
        0.03,
        '#ffb03c',
        {sides: 5, r2: 0.075}
      )
      q.ico(dx + 0.78, 0.98, dz + 0.23, 0.09, ['#ff7a2c', '#ffcf5a'], {jag: 0.3})
    },
    0.95
  )
  shine(s, dx + 0.6, dz + 0.3, 1, '#ff9a4a', 0.9)
  s.box(0, 0, 3.02, 7.98, 0.12, 0.08, '#a99e88', {top: '#c4b89c'})
  for (const x of [-3.4, -0.4, 1.4, 3.2]) lamp(s, x, 2.85)
  for (const [x, z] of [
    [-3.0, 2.35],
    [-0.6, 2.6],
    [1.4, 2.6],
    [3.3, 2.2],
    [3.9, 0.4],
    [-3.95, 0.2]
  ] as const)
    shine(s, x, z, 1.5, '#ffd08a', 0.9)
  shine(s, 1.7, -0.75, 1.5, '#ffd08a', 0.8)
  shine(s, -1.6, 1.0, 1.4, '#ffd08a', 0.8)
  for (const [i, [x, z]] of (
    [
      [-1.0, 2.75],
      [-0.75, 2.6],
      [0.6, 2.8],
      [2.4, 2.75]
    ] as const
  ).entries())
    tourist(s, x, z, 321 + i)
  return s
})

// --- Gdański Żurek ---

export const zuraw = variants(1, () => {
  const s = new Shape()
  const [wood, dark, tile] = ['#5a3f2a', '#46301f', DACHOWKA]
  plaza(s, 3, (x, z) => (Math.abs(x) < 0.5 ? '#b3a994' : z > 0.6 ? '#bfb5a0' : '#ab9f8a'))
  flood(s, 0.14, q => {
    for (const m of [-1, 1]) {
      // Pękate ceglane baszty po obu stronach przejazdu
      q.lathe(
        m * 1.0,
        0,
        -0.28,
        [
          [0.485, 0],
          [0.485, 0.1],
          [0.47, 0.12],
          [0.47, 1.72],
          [0.5, 1.78],
          [0.5, 1.92]
        ],
        ['#a39d94', '#a39d94', CEGLA, '#d8c39a', CEGLA],
        12
      )
      q.cylinder(m * 1.0, 1.9, -0.28, 0.5, 0.02, CEGLA_C, {sides: 12})
      q.box(m * 0.98, 0, -0.98, 0.94, 1.92, 0.94, CEGLA)
      around(12, a => {
        const w = ringSide(m * 1.0, -0.28, 0.462, a)
        if (Math.cos(a) < -0.2 || Math.sin(a) * m < -0.75) return
        arch(q, w, 0, 0.42, 0.08, 0.24, '#33271f', {n: 3, frame: '#d8c39a', glow: 0.8, gloss: 0})
        arch(q, w, 0, 1.18, 0.1, 0.28, '#33271f', {n: 3, frame: '#d8c39a', glow: 0.8, gloss: 0})
        q.add(
          new Shape().box(0, 0, 0, 0.13, 0.12, 0.08, CEGLA, {top: shade(CEGLA, 1.1)}),
          m * 1.0 + Math.sin(a) * 0.455,
          1.92,
          -0.28 + Math.cos(a) * 0.455,
          a
        )
      })
      q.lathe(
        m * 1.0,
        1.92,
        -0.3,
        [
          [0.38, 0],
          [0.18, 0.28],
          [0, 0.5]
        ],
        [tile, shade(tile, 1.08)],
        12
      )
      const back = wall(m * 0.98, -1.45, Math.PI)
      for (const y of [0.4, 1.1])
        for (const a of [-0.24, 0.24]) arch(q, back, a, y, 0.14, 0.36, '#4d6478', {frame: '#d8c39a', glow: 1, n: 4})
      gableRoof(q, m * 0.98, 1.92, -1.0, 0.94, 0.42, 0.88, tile, {along: 'z', wall: CEGLA, eave: 0.03, verge: 0.01})
    }
    // Sklepienie bramy od miasta
    pierced(q, wall(0, -1.0, 0), -0.52, 0.52, 0, 1.92, 0.42, [{a: 0, wide: 1.04, h: 1.62}], CEGLA, {inner: CEGLA_C, ends: false})
  })
  // Drewniany dźwig: trzy piętra, każde bardziej wychylone nad wodę
  const deck = (y: number, h: number, w: number, z0: number, z1: number): void => {
    s.box(0, y, (z0 + z1) / 2, w, h, z1 - z0, wood, {bottom: true})
    for (const k of [0, 1, 2, 3] as const) {
      const f = wallOf(0, (z0 + z1) / 2, w, z1 - z0, k, y)
      const l = k % 2 ? z1 - z0 : w
      const n = Math.max(4, Math.round(l / 0.1))
      for (const [i, a] of spread(n, l).entries()) if (i % 2) plate(s, f, a, 0, l / n - 0.012, h, i % 4 === 1 ? dark : '#664930', 0.006)
      slab(s, f, 0, h - 0.03, l + 0.04, 0.04, 0.03, dark)
    }
  }
  s.look({neon: 0.12})
  deck(1.32, 0.68, 0.98, -0.78, 0.28)
  deck(2.0, 0.72, 0.9, -0.72, 0.52)
  deck(2.72, 0.52, 0.8, -0.6, 0.8)
  s.look({neon: 0})
  for (const m of [-1, 1]) {
    beam(s, [m * 0.4, 1.34, 0.26], [m * 0.4, 2.02, 0.5], 0.06, 0.06, dark)
    beam(s, [m * 0.36, 2.04, 0.5], [m * 0.36, 2.74, 0.78], 0.06, 0.06, dark)
    // Koło deptakowe wygląda przez burtę
    const w = wall(m * 0.452, -0.12, (m * Math.PI) / 2, 2.34)
    for (let i = 0; i < 10; i++) {
      const p = (k: number, r: number): Vec => on(w, Math.cos((k / 10) * Math.PI * 2) * r, Math.sin((k / 10) * Math.PI * 2) * r, 0.014)
      s.quad(p(i, 0.22), p(i, 0.29), p(i + 1, 0.29), p(i + 1, 0.22), '#a8753f').quad(
        p(i + 0.35, 0),
        p(i + 0.35, 0.23),
        p(i + 0.65, 0.23),
        p(i + 0.65, 0),
        '#8a5f38'
      )
    }
    arch(s, wall(m * 0.4, 0.4, (m * Math.PI) / 2, 2.8), 0, 0, 0.16, 0.26, '#f0c878', {kind: 'prosty', glow: 1, frame: dark})
  }
  gableRoof(s, 0, 3.24, 0.12, 0.8, 0.56, 1.5, tile, {along: 'z', wall: wood, eave: 0.08, verge: 0.08})
  s.box(0, 3.8, 0.9, 0.02, 0.2, 0.02, '#e0b04a').box(0.06, 3.94, 0.9, 0.14, 0.06, 0.01, '#e0b04a', {bottom: true})
  const f3 = wall(0, 0.8, 0, 2.72)
  arch(s, f3, 0, 0.06, 0.3, 0.36, '#2a2024', {kind: 'prosty', gloss: 0, glow: 0.6, frame: dark})
  beam(s, [0, 3.2, 0.5], [0, 3.28, 1.3], 0.08, 0.08, dark, {caps: true})
  s.barrel(0, 3.18, 1.24, 0.055, 0.05, '#8d97a5', {sides: 8})
  // Na haku wisi żurek z jajkiem, wysoko nad skrajnią
  stick(s, [0, 3.18, 1.28], [0, 1.95, 1.28], 0.012, '#c9b48a')
  around(3, a => stick(s, [0, 1.95, 1.28], [polar(0.24, a)[0], 1.62, 1.28 + polar(0.24, a)[1]], 0.008, '#c9b48a'))
  s.as({season: 'czysty', gloss: 0.6}, q => {
    q.lathe(
      0,
      1.4,
      1.28,
      [
        [0, 0],
        [0.12, 0.01],
        [0.22, 0.12],
        [0.26, 0.24]
      ],
      ['#e6e0d2', '#f2eee4', '#f7f5ee'],
      12
    )
    q.cylinder(0, 1.6, 1.28, 0.235, 0.015, '#e0d3a4', {sides: 12})
    q.lathe(
      0,
      1.63,
      1.28,
      [
        [0.26, 0],
        [0.235, 0.012]
      ],
      '#2f78b0',
      12
    )
    q.ico(0.07, 1.62, 1.32, 0.06, '#f7f5ee', {squash: 0.6}).ico(0.075, 1.645, 1.33, 0.032, '#f0b03a', {squash: 0.6})
    for (const [x, z] of [
      [-0.1, 0.05],
      [-0.04, -0.12],
      [0.1, -0.08]
    ] as const)
      q.cylinder(x, 1.61, 1.28 + z, 0.034, 0.02, '#b5654a', {sides: 6})
  })
  // Nabrzeże: polery i beczki trzymają się pól po bokach
  for (const m of [-1, 1]) {
    shine(s, m * 1.0, 0.42, 1, '#ffbf73', 0.9)
    shine(s, m * 1.2, -1.2, 0.8, '#ffbf73', 0.5)
  }
  shine(s, 0, -0.6, 0.9, '#ffbf73', 0.8)
  return s
})

// --- Zamek Krzyżówkowy ---

export const krzyzowkowy = variants(1, () => {
  const s = new Shape()
  const [plaster, tile] = ['#e6d6b4', '#a8492f']
  plaza(s, 9, (x, z) => (z > 3.5 ? null : Math.abs(x) < 0.6 ? '#94a35c' : '#b8ab92'))
  /** Skrzydło zamku: cegła, ostrołuki w blendach i stromy dach ze schodkowymi szczytami */
  const wing = (x: number, z: number, w: number, d: number, h: number, pitch: number, n: number, m: number): void => {
    const along = w > d
    flood(s, 0.13, q => {
      shell(q, x, 0, z, w, h, d, CEGLA)
      q.box(x, 0, z, w + 0.06, 0.16, d + 0.06, '#a39d94')
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w, d, k)
        const [l, c] = k % 2 ? [d, m] : [w, n]
        for (const a of spread(c, l * 0.94)) {
          arch(q, f, a, h * 0.52, 0.17, h * 0.36, '#4a3a38', {kind: 'ostry', glow: 1, frame: plaster, n: 4})
          arch(q, f, a, h * 0.2, 0.12, h * 0.2, '#4a3a38', {kind: 'ostry', glow: 1, frame: plaster, n: 4})
        }
        slab(q, f, 0, h - 0.08, l + 0.02, 0.08, 0.05, CEGLA_C)
      }
      // Szczyty schodkowe
      for (const e of [-1, 1]) {
        const f = along ? wall(x + (e * w) / 2, z, (e * Math.PI) / 2, h) : wall(x, z + (e * d) / 2, e > 0 ? 0 : Math.PI, h)
        const l = along ? d : w
        for (let i = 0; i < 4; i++)
          slab(q, f, 0, (i * (pitch + 0.1)) / 4, l * (1 - i / 4.4) + 0.05, (pitch + 0.1) / 4, 0.12, i % 2 ? CEGLA : shade(CEGLA, 1.06), {
            from: -0.09,
            bottom: false
          })
        for (const a of [-0.2, 0, 0.2]) arch(q, f, a * l, 0.06, 0.09, pitch * 0.42, plaster, {kind: 'ostry', n: 3, gloss: 0, out: 0.034})
      }
    })
    gableRoof(s, x, h, z, w, pitch, d, tile, {along: along ? 'x' : 'z', eave: 0.05, verge: -0.07})
  }
  // Zamek Wysoki: cztery skrzydła dookoła dziedzińca ze studnią
  wing(2.4, 1.2, 2.9, 0.86, 1.85, 0.8, 7, 2)
  wing(2.4, -1.45, 2.9, 0.86, 1.85, 0.8, 7, 2)
  wing(1.38, -0.12, 0.86, 1.9, 1.85, 0.8, 0, 4)
  wing(3.42, -0.12, 0.86, 1.9, 1.85, 0.8, 0, 4)
  s.cylinder(2.4, 0, -0.12, 0.13, 0.13, '#a39d94', {sides: 8, top: '#26262e'})
  for (const m of [-1, 1]) s.box(2.4 + m * 0.12, 0.13, -0.12, 0.022, 0.24, 0.022, '#6f4a2c')
  hipRoof(s, 2.4, 0.36, -0.12, 0.34, 0.14, 0.28, tile, 0.1, 0.02)
  flood(s, 0.18, q => {
    // Wieża główna i narożne wieżyczki
    const [tx, tz] = [1.55, -1.15]
    shell(q, tx, 1.6, tz, 0.72, 2.95, 0.72, CEGLA)
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(tx, tz, 0.72, 0.72, k)
      for (const y of [2.55, 3.3])
        for (const a of [-0.17, 0.17])
          arch(q, w, a, y, 0.17, 0.56, y > 3 ? '#4a3a38' : plaster, {kind: 'ostry', n: 4, frame: plaster, glow: y > 3 ? 1 : 0, gloss: 0})
      slab(q, w, 0, 4.02, 0.8, 0.1, 0.06, CEGLA_C)
      slab(q, w, 0, 4.5, 0.86, 0.08, 0.08, plaster)
      merlons(
        q,
        ...((([x, , z]) => [x, z])(on(w, -0.4, 0, 0.03)) as [number, number]),
        ...((([x, , z]) => [x, z])(on(w, 0.4, 0, 0.03)) as [number, number]),
        4.58,
        CEGLA,
        {size: 0.13, t: 0.08}
      )
    }
    q.box(tx, 4.55, tz, 0.84, 0.03, 0.84, CEGLA_C)
    hipRoof(q, tx, 4.56, tz, 0.5, 0.42, 0.5, tile, 0, 0)
    for (const [x, z] of [
      [3.86, 1.64],
      [0.96, 1.64],
      [3.86, -1.9]
    ] as const)
      turret(q, x, 1.5, z, 0.17, 1.0, CEGLA, {sides: 6, roof: tile, cone: 0.6})
  })
  // Most nad fosą: tędy chodzą wycieczki, a pod spodem przejeżdża osobowy
  flood(s, 0.12, q => {
    for (const z of [-0.12]) {
      q.box(0, 1.32, z, 1.94, 0.1, 0.5, plaster, {bottom: true})
      for (const m of [-1, 1]) {
        q.box(0, 1.42, z + m * 0.23, 1.94, 0.16, 0.05, CEGLA)
        q.box(m * 0.74, 0, z, 0.36, 1.34, 0.44, CEGLA)
      }
    }
    // Mury od północy i południa z bramami na fosę
    for (const [z, m] of [
      [2.75, 1],
      [-3.55, -1]
    ] as const) {
      const w = wall(0, z, m > 0 ? 0 : Math.PI)
      pierced(q, w, -0.95, 0.95, 0, 1.95, 0.4, [{a: 0, wide: 1.08, h: 1.4, kind: 'okragly'}], CEGLA, {inner: CEGLA_C})
      for (const a of [-0.5, 0, 0.5]) arch(q, w, a, 1.5, 0.16, 0.28, plaster, {kind: 'ostry', n: 4, gloss: 0})
      merlons(q, -0.9, z - m * 0.08, 0.9, z - m * 0.08, 1.95, CEGLA, {size: 0.15, t: 0.1})
      for (const a of [-1, 1]) {
        turret(q, a * 1.02, 0, z - m * 0.16, 0.36, 1.9, CEGLA, {sides: 10, roof: tile, cone: 0.85})
        around(5, (_a, i) =>
          arch(q, ringSide(a * 1.02, z - m * 0.16, 0.355, (m > 0 ? 0 : Math.PI) + (i - 2) * 0.6, 1.0), 0, 0, 0.08, 0.26, '#33271f', {
            n: 3,
            frame: plaster,
            glow: 0.7,
            gloss: 0
          })
        )
      }
      for (const a of [-1, 1]) {
        rampart(q, a * 1.35, z - m * 0.16, a * 4.3, z - m * 0.16, 0.92, CEGLA, {teeth: 0.15, t: 0.2})
        turret(q, a * 4.12, 0, z - m * 0.2, 0.3, 1.42, CEGLA, {sides: 8, roof: tile, cone: 0.66})
      }
    }
    for (const a of [-1, 1]) rampart(q, a * 4.3, -3.4, a * 4.3, 2.6, 0.92, CEGLA, {teeth: 0.15, t: 0.2})
  })
  // Zamek Średni: pałac Wielkiego Mistrza i skrzydła
  flood(s, 0.2, q => {
    const [px, pz, pw, pd, ph] = [-1.75, 1.35, 1.5, 1.35, 2.35]
    shell(q, px, 0, pz, pw, ph, pd, CEGLA)
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(px, pz, pw, pd, k)
      const l = k % 2 ? pd : pw
      for (const a of spread(4, l)) {
        // Granitowe słupki i okna w dwóch rzędach
        arch(q, w, a, 1.32, 0.21, 0.6, '#4d6478', {kind: 'prosty', glow: 1, frame: plaster, bars: 1})
        arch(q, w, a, 0.42, 0.2, 0.56, '#4d6478', {kind: 'ostry', glow: 1, frame: plaster, n: 4})
      }
      for (const a of spread(5, l + l / 4)) slab(q, w, a, 0.2, 0.08, 1.8, 0.08, a % 2 ? CEGLA : shade(CEGLA, 1.05), {bottom: false})
      slab(q, w, 0, 2.0, l + 0.16, 0.1, 0.1, plaster)
      slab(q, w, 0, 2.1, l + 0.18, 0.25, 0.11, CEGLA)
      merlons(
        q,
        ...((([x, , z]) => [x, z])(on(w, -l / 2, 0, 0.06)) as [number, number]),
        ...((([x, , z]) => [x, z])(on(w, l / 2, 0, 0.06)) as [number, number]),
        2.35,
        CEGLA,
        {size: 0.15, t: 0.09}
      )
    }
  })
  hipRoof(s, -1.75, 2.37, 1.35, 1.4, 0.85, 1.25, tile, 0.3, 0)
  for (const [x, z] of [
    [-2.5, 0.68],
    [-1.0, 0.68],
    [-2.5, 2.02],
    [-1.0, 2.02]
  ] as const)
    flood(s, 0.16, q => turret(q, x, 1.9, z, 0.12, 0.7, CEGLA, {sides: 6, roof: tile, cone: 0.42, ball: null}))
  wing(-3.55, -0.3, 0.8, 3.6, 1.25, 0.62, 0, 8)
  wing(-2.15, -2.35, 2.1, 0.8, 1.25, 0.62, 5, 0)
  // Dziedziniec w krzyżówkę: siedem pionowo
  const cell = 0.27
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 7; j++) {
      const black = (i * 5 + j * 3) % 7 < 2 && i !== 3
      patch(s, -2.0 + (i - 3) * cell, -0.72 + (j - 3) * cell, cell - 0.02, cell - 0.02, black ? '#2a2b33' : '#f2eee4', 3)
    }
    const letter = turned(letters(new Shape(), wall(0, 0, 0), 'MALBORK'[i]!, 0, 0, 0.17, '#26262e', {out: 0.004, bold: 1.5}), -Math.PI / 2)
    s.add(letter, -2.0, 0.022, -0.72 + (i - 3) * cell)
  }
  // Nogat z przystanią
  for (const m of [-1, 1]) {
    pond(s, m * 2.54, 3.98, 3.9, 1.0, '#5b8a98', 0.016)
    s.box(m * 0.56, 0, 3.98, 0.08, 0.07, 1.0, '#8f8a84')
  }
  patch(s, 0, 3.98, 1.04, 1.0, '#a39d94', 1)
  s.box(-2.6, 0, 3.42, 3.4, 0.08, 0.1, '#8f8a84').box(2.6, 0, 3.42, 3.4, 0.08, 0.1, '#8f8a84')
  for (const [x, z, i] of [
    [-3.0, 3.15, 3],
    [3.2, 3.15, 5],
    [2.3, 3.1, 7],
    [-1.8, 3.2, 8]
  ] as const)
    tree(s, x, z, 0.62, i)
  for (const [x, z] of [
    [-1.75, 2.25],
    [2.4, 1.95],
    [-3.4, 3.15],
    [3.9, 2.2],
    [1.7, 3.0],
    [-0.7, -0.8]
  ] as const)
    shine(s, x, z, 1.5, '#ffb56a', 0.85)
  shine(s, 2.4, -0.12, 1.1, '#ffb56a', 0.8)
  shine(s, -2.0, -0.7, 1.4, '#ffe0b0', 0.8)
  shine(s, 0, 3.0, 1.0, '#ffb56a', 0.8)
  lamp(s, -1.05, -1.5, 0.55)
  lamp(s, -2.85, 0.35, 0.55)
  for (const [i, [x, z]] of (
    [
      [-1.0, -0.5],
      [-0.98, -0.9],
      [-2.9, -1.5],
      [-1.4, 0.3],
      [1.9, 3.05]
    ] as const
  ).entries())
    tourist(s, x, z, 331 + i)
  for (const x of [-0.4, 0.3]) tourist(s, x, -0.12, 340 + x * 10, 1.42)
  return s
})

// --- Manufaktura na Fakturę ---

export const manufaktura = variants(1, () => {
  const s = new Shape()
  const [trim, steel] = ['#d9c3a0', '#4d5566']
  plaza(s, 7, (x, z) => (Math.abs(x) < 0.5 ? '#a9a294' : (Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#c2b8a6' : '#b8ae9c'))
  // Przędzalnia: pięć rzędów okien, wieże na rogach i przejazd na przestrzał
  flood(s, 0.16, q => {
    const [z, d, h, w] = [-2.55, 1.5, 2.3, 6.7]
    for (const m of [-1, 1]) {
      const x = (m * (w / 2 + 0.6)) / 2
      const l = w / 2 - 0.6
      shell(q, x, 0, z, l, h, d, CEGLA)
      for (const k of [0, 2] as const) {
        const f = wallOf(x, z, l, d, k)
        for (const [r, y] of [0.12, 0.68, 1.22, 1.76].entries())
          for (const a of spread(6, l))
            arch(q, f, a, y, 0.27, r ? 0.38 : 0.42, '#5a7284', {glow: 1, frame: trim, n: 3, bars: 1, edge: 0.018})
        for (const a of spread(7, l + l / 6)) slab(q, f, a, 0, 0.075, h, 0.045, CEGLA_C, {bottom: false})
        for (const y of [0.6, 1.14, 1.68, 2.22]) slab(q, f, 0, y, l, 0.035, 0.03, trim)
      }
      q.box(x, h, z, l + 0.06, 0.07, d + 0.08, CEGLA_C, {top: '#7d8088'})
      for (const a of [-0.9, 0, 0.9]) {
        q.box(x + a, h + 0.07, z, 0.5, 0.16, 0.9, steel)
        q.as({gloss: 0.9, glow: 1, season: 'czysty', neon: 0}, g =>
          g.quad(
            [x + a - 0.22, h + 0.235, z + 0.42],
            [x + a + 0.22, h + 0.235, z + 0.42],
            [x + a + 0.22, h + 0.235, z - 0.42],
            [x + a - 0.22, h + 0.235, z - 0.42],
            '#7ea6b8'
          )
        )
      }
      // Baszty klatek schodowych
      const tx = m * (w / 2 - 0.32)
      q.box(tx, 0, z + d / 2 + 0.02, 0.74, 2.86, 0.3, CEGLA, {top: CEGLA_C})
      const f = wall(tx, z + d / 2 + 0.17, 0)
      for (const y of [0.5, 1.1, 1.7]) arch(q, f, 0, y, 0.24, 0.42, '#5a7284', {glow: 1, frame: trim, n: 4, bars: 1})
      arch(q, f, 0, 0, 0.26, 0.4, '#3a2a24', {frame: trim, gloss: 0})
      slab(q, f, 0, 2.3, 0.78, 0.06, 0.05, trim)
      merlons(q, tx - 0.36, z + d / 2 + 0.12, tx + 0.36, z + d / 2 + 0.12, 2.86, CEGLA, {size: 0.13, t: 0.09})
    }
    for (const k of [0, 2] as const) {
      const f = wallOf(0, z, w, d, k)
      pierced(q, f, -0.6, 0.6, 0, h, d / 2, [{a: 0, wide: 1.06, h: 1.42}], CEGLA, {inner: CEGLA_C, ends: false})
      slab(q, f, 0, 1.55, 1.2, 0.05, 0.04, trim)
      for (const a of [-0.3, 0, 0.3]) arch(q, f, a, 1.68, 0.2, 0.44, '#5a7284', {glow: 1, frame: trim, n: 4})
      slab(q, f, 0, h, 1.3, 0.34, 0.08, CEGLA, {from: -0.1})
      slab(q, f, 0, h + 0.34, 0.8, 0.2, 0.08, CEGLA, {from: -0.1})
      slab(q, f, 0, h + 0.54, 0.86, 0.05, 0.12, trim, {from: -0.12})
    }
  })
  neon(s, q => letters(q, wall(0, -1.72, 0), 'PERKAL', 0, 2.47, 0.24, '#ff5a4a', {bold: 1.5}), 0.95)
  // Brama Poznańskiego: łuk, zegar i lwy, które pilnowały punktualności
  flood(s, 0.2, q => {
    const z = 2.7
    for (const k of [0, 2] as const) {
      const f = wallOf(0, z, 3, 0.6, k)
      pierced(q, f, -1.25, 1.25, 0, 1.72, 0.3, [{a: 0, wide: 1.1, h: 1.46}], CEGLA, {inner: CEGLA_C})
      for (const m of [-1, 1]) {
        slab(q, f, m * 0.68, 0, 0.15, 1.72, 0.06, trim, {bottom: false})
        slab(q, f, m * 1.18, 0, 0.14, 1.72, 0.05, CEGLA_C, {bottom: false})
        arch(q, f, m * 0.93, 0.95, 0.2, 0.5, '#5a7284', {glow: 1, frame: trim, n: 4})
        arch(q, f, m * 0.93, 0, 0.24, 0.62, '#3a2a24', {frame: trim, gloss: 0, n: 5})
      }
      slab(q, f, 0, 1.56, 2.54, 0.06, 0.05, trim)
      slab(q, f, 0, 1.72, 2.62, 0.08, 0.08, trim)
      slab(q, f, 0, 1.8, 0.94, 0.62, 0.02, CEGLA, {from: -0.3})
      slab(q, f, 0, 2.42, 1.02, 0.07, 0.06, trim, {from: -0.3})
    }
    for (const m of [-1, 1]) {
      pinnacle(q, m * 1.16, 1.8, z, 0.2, 0.7, trim, CEGLA_C)
      pinnacle(q, m * 0.52, 1.8, z, 0.14, 0.5, trim, CEGLA_C)
    }
    hipRoof(q, 0, 2.49, z, 0.9, 0.36, 0.56, '#5f7f74', 0.4, 0.04)
    // Kuty płot po bokach bramy
    for (const m of [-1, 1]) {
      for (let i = 0; i < 4; i++) q.box(m * (1.5 + i * 0.6), 0, z, 0.13, 0.62, 0.13, CEGLA, {top: trim})
      q.box(m * 2.4, 0, z, 1.9, 0.16, 0.08, CEGLA_C)
      for (let i = 0; i < 14; i++) stick(q, [m * (1.36 + i * 0.145), 0.16, z], [m * (1.36 + i * 0.145), 0.54, z], 0.009, '#26262e')
      stick(q, [m * 1.3, 0.48, z], [m * 3.35, 0.48, z], 0.012, '#26262e')
    }
  })
  for (const m of [1, -1]) dial(s, wall(0, 2.7 + m * 0.32, m > 0 ? 0 : Math.PI), 0, 2.1, 0.22, '#c9a03c', undefined, 12)
  // Komin z pióropuszem pary i nową funkcją: ozdobną
  s.box(-2.95, 0, -1.25, 0.46, 0.36, 0.46, CEGLA_C, {top: trim})
  flood(s, 0.12, q =>
    q.lathe(
      -2.95,
      0.36,
      -1.25,
      [
        [0.2, 0],
        [0.155, 2.1],
        [0.14, 3.3],
        [0.18, 3.36],
        [0.18, 3.5],
        [0.15, 3.54]
      ],
      [CEGLA, shade(CEGLA, 1.05), trim, CEGLA_C, trim],
      10
    )
  )
  s.as({season: 'czysty', sway: 0.2}, q => {
    for (const [i, r] of [0.14, 0.19, 0.24].entries())
      q.ico(-2.92 + i * 0.1, 4.08 + i * 0.26, -1.25 - i * 0.03, r, ['#f7f5ee', '#e6e4de'], {jag: 0.14, seed: i})
  })
  // Rynek: wodotryski w bruku, ogródki i czółenko tkackie na pamiątkę
  for (const m of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const [x, z] = [m * 1.55, -0.6 + i * 0.52]
      s.box(x, 0, z, 0.3, 0.02, 0.3, '#8f9aa2')
      s.as({season: 'czysty', gloss: 0.8, neon: 0.3}, q =>
        q.lathe(
          x,
          0.02,
          z,
          [
            [0.03, 0],
            [0.018, 0.3 + (i % 2) * 0.14],
            [0.05, 0.36 + (i % 2) * 0.14],
            [0, 0.42 + (i % 2) * 0.14]
          ],
          '#dff1f6',
          5
        )
      )
    }
    shine(s, m * 1.55, 0.2, 1.1, '#a8dcff', 0.7)
    for (const [i, z] of [-0.7, 0.05, 0.8].entries()) {
      const x = m * 2.75
      s.cylinder(x, 0, z, 0.09, 0.13, '#8a5f38', {sides: 7})
      s.lathe(
        x,
        0.4,
        z,
        [
          [0.3, 0],
          [0, 0.15]
        ],
        i % 2 ? '#d8453a' : '#f2ead8',
        8
      )
        .lathe(
          x,
          0.395,
          z,
          [
            [0, 0.001],
            [0.3, 0]
          ],
          '#8f8a84',
          8
        )
        .box(x, 0.12, z, 0.014, 0.4, 0.014, '#f2eee4')
      tourist(s, x + m * 0.24, z + 0.1, 350 + i + m)
    }
    lamp(s, m * 0.86, -1.3)
    lamp(s, m * 0.9, 1.7)
    tree(s, m * 3.1, 1.75, 0.8, m + 5)
    shine(s, m * 2, -1.5, 1.6, '#ffc07a', 0.8)
    shine(s, m * 0.95, 3.2, 0.9, '#ffc07a', 0.8)
    shine(s, m * 2.2, -3.4, 1.2, '#ffc07a', 0.5)
  }
  s.box(2.05, 0, 1.75, 0.3, 0.2, 0.22, '#a39d94')
  s.lathe(
    2.05,
    0.2,
    1.75,
    [
      [0.05, 0],
      [0.09, 0.05],
      [0.09, 0.3],
      [0.05, 0.35],
      [0.02, 0.44]
    ],
    ['#a8753f', '#d8453a', '#d8453a', '#a8753f'],
    8
  )
  bench(s, -2.05, 1.8, Math.PI)
  for (const [i, [x, z]] of (
    [
      [-1.0, 0.6],
      [1.0, -0.4],
      [-2.1, -0.2],
      [1.1, 1.2]
    ] as const
  ).entries())
    tourist(s, x, z, 361 + i)
  return s
})

// --- Kolumna Głośnikowa Zygmunta ---

export const zygmunt = variants(1, () => {
  const s = new Shape()
  const [granite, bronze, trim] = ['#b9a89c', '#4f6b5c', '#d8cdb8']
  plaza(s, 3, (x, z) => (Math.hypot(x, z) < 1.05 ? '#c4b8a4' : (Math.floor(x * 4) + Math.floor(z * 4)) % 2 ? '#a89e90' : '#9f9587'), 4)
  flood(s, 0.2, q => {
    for (let i = 0; i < 4; i++) q.box(0, i * 0.055, 0, 1.36 - i * 0.18, 0.055, 1.36 - i * 0.18, i % 2 ? '#c4b8a4' : trim)
    q.box(0, 0.22, 0, 0.66, 0.1, 0.66, trim)
    q.box(0, 0.32, 0, 0.54, 0.52, 0.54, '#d9c9a8')
    q.box(0, 0.84, 0, 0.66, 0.07, 0.66, trim, {bottom: true})
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      q.box(a * 0.26, 0.32, b * 0.26, 0.08, 0.5, 0.08, trim)
    // Trzon z jednego kawałka granitu i koryncka głowica
    q.lathe(
      0,
      0.91,
      0,
      [
        [0.17, 0],
        [0.15, 0.06],
        [0.128, 0.1],
        [0.108, 1.42]
      ],
      [trim, trim, granite],
      12
    )
    q.lathe(
      0,
      2.33,
      0,
      [
        [0.11, 0],
        [0.13, 0.05],
        [0.2, 0.17],
        [0.2, 0.21]
      ],
      [bronze, trim, trim],
      8
    )
    q.box(0, 2.53, 0, 0.36, 0.05, 0.36, trim, {bottom: true}).box(0, 2.58, 0, 0.2, 0.07, 0.2, trim)
  })
  // Kolumna głośnikowa: membrany na wszystkie strony świata
  for (const k of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, 0.54, 0.54, k, 0.32)
    slab(s, w, 0, 0.03, 0.4, 0.46, 0.012, '#2a2b33')
    const cone = (y: number, r: number): void => {
      const n = 12
      const p = (i: number, e: number, out: number): Vec =>
        on(w, Math.cos((i / n) * Math.PI * 2) * r * e, y + Math.sin((i / n) * Math.PI * 2) * r * e, out)
      for (let i = 0; i < n; i++) {
        s.quad(p(i, 1.0, 0.03), p(i + 1, 1.0, 0.03), p(i + 1, 0.84, 0.034), p(i, 0.84, 0.034), '#8d97a5')
        s.quad(p(i, 0.84, 0.034), p(i + 1, 0.84, 0.034), p(i + 1, 0.3, 0.016), p(i, 0.3, 0.016), i % 2 ? '#4a4d58' : '#43464f')
        s.tri(p(i, 0.32, 0.018), p(i + 1, 0.32, 0.018), on(w, 0, y, 0.036), '#c9a45a')
      }
    }
    cone(0.18, 0.13)
    cone(0.39, 0.07)
    neon(s, q => plate(q, w, 0.16, 0.44, 0.02, 0.02, '#5aff8a', 0.016), 1)
  }
  // Król z krzyżem i szablą
  s.as({gloss: 0.6, neon: 0.16}, q => {
    const y = 2.65
    q.lathe(
      0,
      y,
      0,
      [
        [0.12, 0],
        [0.09, 0.16],
        [0.11, 0.34],
        [0.05, 0.42]
      ],
      [bronze, shade(bronze, 1.1), bronze],
      7
    )
    q.ico(0, y + 0.48, 0.005, 0.055, shade(bronze, 1.12))
    q.lathe(
      0,
      y + 0.51,
      0,
      [
        [0.05, 0],
        [0.062, 0.05]
      ],
      '#e0b04a',
      6
    )
    q.tri([-0.12, y + 0.02, -0.06], [0.12, y + 0.02, -0.06], [0, y + 0.42, -0.04], shade(bronze, 0.8)).tri(
      [0.12, y + 0.02, -0.06],
      [-0.12, y + 0.02, -0.06],
      [0, y + 0.42, -0.04],
      shade(bronze, 0.8)
    )
    q.tube(
      [
        [-0.09, y + 0.34, 0],
        [-0.17, y + 0.26, 0.07],
        [-0.19, y + 0.3, 0.12]
      ],
      0.025,
      bronze,
      {sides: 5}
    )
    crux(q, -0.19, y + 0.0, 0.12, 0.78, bronze, 0.026)
    q.tube(
      [
        [0.09, y + 0.34, 0],
        [0.16, y + 0.24, 0.03],
        [0.15, y + 0.14, 0.1]
      ],
      0.025,
      bronze,
      {sides: 5}
    )
    q.tube(
      [
        [0.15, y + 0.16, 0.1],
        [0.24, y + 0.3, 0.2],
        [0.28, y + 0.48, 0.24]
      ],
      0.011,
      '#c3ccd4',
      {sides: 4}
    )
  })
  // Umówione spotkania: wszyscy pod kolumną, nikt się nie widzi
  for (const [i, [x, z]] of (
    [
      [0.62, 0.72],
      [-0.75, 0.5],
      [-0.3, 0.95],
      [0.9, -0.3],
      [-0.85, -0.6],
      [0.2, -0.95]
    ] as const
  ).entries())
    tourist(s, x, z, 371 + i)
  for (const [x, z] of [
    [-1.3, 1.3],
    [1.3, 1.3],
    [1.3, -1.3],
    [-1.3, -1.3]
  ] as const) {
    lamp(s, x, z, 0.62)
    spot(s, x * 0.72, z * 0.72, 1, '#ffd9a0', 0.8)
  }
  s.box(1.22, 0, 0.35, 0.34, 0.22, 0.22, '#f2eee4', {top: '#2f78b0'})
  s.box(1.22, 0.42, 0.35, 0.42, 0.025, 0.34, '#2f78b0', {bottom: true})
    .box(1.06, 0.22, 0.35, 0.016, 0.2, 0.016, '#8d97a5')
    .box(1.38, 0.22, 0.35, 0.016, 0.2, 0.016, '#8d97a5')
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++) q.barrel(1.1 + i * 0.08, 0.245, 0.4, 0.026, 0.02, '#c98a3f', {along: 'z', sides: 6, cap: '#d9a55c'})
  })
  return s
})

// --- Mariacki z Urwanym Hejnałem ---

export const mariacki = variants(1, () => {
  const s = new Shape()
  const [stone, copper, gold] = ['#d9c9a6', '#5f8f7c', '#e6b43c']
  plaza(s, 5, (x, z) => ((Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#b8ac98' : '#c1b5a1'))
  flood(s, 0.16, q => {
    // Dwie wieże, jak dwaj bracia: jeden się spieszył
    const tower = (x: number, h: number, w: number): void => {
      shell(q, x, 0, 1.05, w, h, w, CEGLA)
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, 1.05, w, w, k)
        for (const m of [-1, 1]) slab(q, f, m * (w / 2 - 0.05), 0, 0.12, h, 0.04, shade(CEGLA, 1.05), {bottom: false})
        for (let y = 0.95; y < h - 0.5; y += 0.78) {
          slab(q, f, 0, y - 0.1, w + 0.02, 0.045, 0.04, stone)
          for (const a of [-0.14, 0.14])
            arch(q, f, a, y + 0.04, 0.14, 0.52, y > h - 1.4 ? '#33271f' : '#4d6478', {
              kind: 'ostry',
              frame: stone,
              glow: 1,
              n: 4,
              gloss: 0.2
            })
        }
        slab(q, f, 0, h - 0.06, w + 0.06, 0.08, 0.06, stone)
      }
    }
    const [lx, rx, w] = [-0.92, 0.92, 0.86]
    tower(lx, 3.72, w)
    tower(rx, 3.2, w)
    // Hełm hejnalicy: iglica w wianku wieżyczek i złota korona
    q.lathe(
      lx,
      3.72,
      1.05,
      [
        [0.44, 0],
        [0.42, 0.5],
        [0.46, 0.54],
        [0.46, 0.6]
      ],
      [CEGLA, stone, stone],
      8,
      Math.PI / 8
    )
    around(8, a => arch(q, ringSide(lx, 1.05, 0.4, a, 3.72), 0, 0.12, 0.14, 0.3, '#ffe2a0', {glow: 1, n: 4, frame: stone}))
    q.lathe(
      lx,
      4.32,
      1.05,
      [
        [0.42, 0],
        [0.22, 0.24],
        [0.1, 0.95],
        [0, 1.6]
      ],
      ['#4a5560', '#566270', '#4a5560'],
      8,
      Math.PI / 8
    )
    around(8, a => {
      const [x, z] = polar(0.42, a + Math.PI / 8)
      q.lathe(
        lx + x,
        4.1,
        1.05 + z,
        [
          [0.075, 0],
          [0.075, 0.24],
          [0.1, 0.26],
          [0, 0.66]
        ],
        [CEGLA, stone, '#4a5560'],
        6
      )
    })
    q.as({gloss: 0.9, neon: 0.4}, g => {
      g.lathe(
        lx,
        5.12,
        1.05,
        [
          [0.14, 0],
          [0.2, 0.1]
        ],
        gold,
        8
      )
      around(8, a =>
        g.lathe(
          ...((([x, z]) => [lx + x, 5.2, 1.05 + z])(polar(0.18, a)) as [number, number, number]),
          [
            [0.03, 0],
            [0, 0.1]
          ],
          gold,
          4
        )
      )
      g.ico(lx, 5.94, 1.05, 0.05, gold)
    })
    // Niższa wieża z renesansową kopułką
    q.lathe(
      rx,
      3.2,
      1.05,
      [
        [0.52, 0],
        [0.5, 0.06],
        [0.36, 0.34],
        [0.22, 0.46],
        [0.22, 0.72],
        [0.27, 0.76],
        [0.2, 0.92],
        [0.05, 1.06],
        [0, 1.5]
      ],
      [copper, copper, shade(copper, 1.1), stone, copper, copper, copper, gold],
      8,
      Math.PI / 8
    )
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      q.lathe(
        rx + a * 0.36,
        3.2,
        1.05 + b * 0.36,
        [
          [0.1, 0],
          [0.1, 0.18],
          [0.12, 0.2],
          [0, 0.42]
        ],
        [stone, copper, copper],
        6
      )
    // Nawa i strome prezbiterium z tyłu
    shell(q, 0, 0, -0.35, 1.5, 2.0, 2.1, CEGLA)
    shell(q, 0, 0, -0.35, 2.6, 1.05, 2.0, CEGLA)
    q.lathe(
      0,
      0,
      -1.4,
      [
        [0.75, 0],
        [0.75, 1.95]
      ],
      CEGLA,
      8,
      Math.PI / 8
    )
    q.lathe(
      0,
      1.95,
      -1.4,
      [
        [0.82, 0],
        [0, 0.95]
      ],
      '#5a6470',
      8,
      Math.PI / 8
    )
    for (const m of [-1, 1]) {
      const [a, b] = [m * 0.75, m * 1.36]
      if (m > 0) q.quad([b, 1.02, 0.67], [b, 1.02, -1.37], [a, 1.4, -1.37], [a, 1.4, 0.67], '#5a6470')
      else q.quad([b, 1.02, -1.37], [b, 1.02, 0.67], [a, 1.4, 0.67], [a, 1.4, -1.37], '#5a6470')
      const side = wallOf(0, -0.35, 2.6, 2.0, m > 0 ? 1 : 3)
      const high = wallOf(0, -0.35, 1.5, 2.1, m > 0 ? 1 : 3)
      buttresses(q, side, spread(5, 2.0), 1.0, 0.14, CEGLA_C, {wide: 0.1})
      for (const d of spread(4, 1.6)) {
        arch(q, side, d, 0.22, 0.2, 0.6, '#4d6478', {kind: 'ostry', glow: 1, frame: stone, n: 5, bars: 1})
        arch(q, high, d, 1.42, 0.16, 0.46, '#4d6478', {kind: 'ostry', glow: 1, frame: stone, n: 4})
      }
    }
    around(8, a => {
      if (Math.cos(a) > -0.1) return
      const f = ringSide(0, -1.4, 0.75 * Math.cos(Math.PI / 8), a)
      arch(q, f, 0, 0.35, 0.24, 1.35, '#4d6478', {kind: 'ostry', glow: 1, frame: stone, n: 5, bars: 1})
      buttresses(q, ringSide(0, -1.4, 0.74, a + Math.PI / 8), [0], 1.8, 0.16, CEGLA_C, {wide: 0.09, pin: 0.34})
    })
    // Fasada między wieżami: kruchta, wielkie okno, schodkowy szczyt
    const f = wall(0, 1.2, 0)
    q.box(0, 0, 0.95, 1.0, 2.05, 0.5, CEGLA)
    arch(q, f, 0, 0.92, 0.46, 1.0, '#4d6478', {kind: 'ostry', glow: 1, frame: stone, n: 7, bars: 2, edge: 0.04})
    q.box(0, 0, 1.42, 0.74, 0.62, 0.42, stone)
    q.lathe(
      0,
      0.62,
      1.42,
      [
        [0.5, 0],
        [0.42, 0.14],
        [0.12, 0.26],
        [0.1, 0.36],
        [0, 0.44]
      ],
      [copper, shade(copper, 1.1), copper, gold],
      8,
      Math.PI / 8
    )
    arch(q, wall(0, 1.63, 0), 0, 0, 0.32, 0.48, '#4a3524', {frame: '#f2ead6', gloss: 0.2, n: 5})
  })
  gableRoof(s, 0, 2.0, -0.3, 1.5, 1.0, 2.2, '#5a6470', {along: 'z', wall: CEGLA, eave: 0.06, verge: 0.02})
  s.lathe(
    0,
    3.0,
    -0.6,
    [
      [0.09, 0],
      [0.08, 0.2],
      [0.02, 0.32],
      [0, 0.72]
    ],
    [copper, gold, copper],
    6
  )
  // Trąbka w oknie i nuty, które urwały się w pół taktu
  const [tx, ty, tz] = [-0.92, 3.95, 1.5]
  s.as({gloss: 0.9, neon: 0.3, season: 'czysty'}, q => {
    q.tube(
      [
        [tx, ty, tz - 0.08],
        [tx + 0.02, ty + 0.03, tz + 0.22]
      ],
      0.014,
      gold,
      {sides: 5}
    )
    q.tube(
      [
        [tx + 0.02, ty + 0.03, tz + 0.22],
        [tx + 0.024, ty + 0.038, tz + 0.31]
      ],
      0.018,
      gold,
      {sides: 7, r2: 0.055}
    )
  })
  const note = (x: number, y: number, z: number, k: number): void => {
    s.ico(x, y, z, 0.034 * k, '#26262e', {squash: 0.8})
      .box(x + 0.028 * k, y, z, 0.01 * k, 0.15 * k, 0.01, '#26262e')
      .box(x + 0.056 * k, y + 0.12 * k, z, 0.06 * k, 0.026 * k, 0.01, '#26262e', {bottom: true})
  }
  note(-0.72, 4.2, 1.9, 1.3)
  note(-0.42, 4.42, 2.0, 1.1)
  note(-0.1, 4.36, 2.05, 0.9)
  // Kwiaciarki, gołębie i dorożka czeka za rogiem
  for (const [i, x] of [-1.9, -1.35].entries()) {
    s.box(x, 0, 2.1, 0.4, 0.14, 0.3, '#6f4a2c')
    s.add(flowers(new Shape(), 0, 0, 0.36, 0.26, i + 4), x, 0.13, 2.1)
    s.lathe(
      x,
      0.62,
      2.1,
      [
        [0.34, 0],
        [0, 0.16]
      ],
      i ? '#2f8a5c' : '#c8372e',
      8
    )
      .lathe(
        x,
        0.615,
        2.1,
        [
          [0, 0.001],
          [0.34, 0]
        ],
        '#5a5048',
        8
      )
      .box(x, 0.14, 2.1, 0.016, 0.5, 0.016, '#f2eee4')
  }
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 14; i++) {
      const [x, z] = [0.75 + ((i * 37) % 50) / 40, 1.85 + ((i * 53) % 46) / 90]
      q.box(x, 0.03, z, 0.028, 0.035, 0.055, i % 3 ? '#8d97a5' : '#c3c9d2', {taper: 0.6}).box(
        x,
        0.055,
        z + 0.026,
        0.018,
        0.024,
        0.02,
        '#5d6470'
      )
    }
  })
  for (const [x, z] of [
    [-2.2, 1.6],
    [2.2, 1.6],
    [2.2, -1.9],
    [-2.2, -1.9]
  ] as const)
    lamp(s, x, z)
  for (const [x, z] of [
    [-0.95, 1.85],
    [0.95, 1.75],
    [-1.75, -0.4],
    [1.75, -0.4],
    [0, -2.35]
  ] as const)
    spot(s, x, z, 1.3, '#ffbf7a', 0.9)
  tree(s, -2.1, -0.9, 0.8, 5)
  tree(s, 2.1, -0.9, 0.75, 8)
  for (const [i, [x, z]] of (
    [
      [0.35, 2.2],
      [0.1, 2.0],
      [-0.5, 2.25],
      [1.9, 2.3],
      [-1.6, 2.36]
    ] as const
  ).entries())
    tourist(s, x, z, 381 + i)
  return s
})
