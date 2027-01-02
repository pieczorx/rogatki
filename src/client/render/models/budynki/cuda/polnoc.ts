import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bush,
  fence,
  gableRoof,
  letters,
  neon,
  nth,
  patch,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {carved, variants} from '../../tools.ts'
import {arch, around, crux, flood, lamp, pinnacle, plaza, polar, pond, ringSide, rough, spot, stairs, swirl, tourist} from './czesci.ts'

// Północ i wschód

// --- Sobór Wasyla Lodziarza ---

type Taste = (side: number, ring: number) => string
/** Każda kopuła ma swój smak i swój skręt */
const TASTES: readonly {paint: Taste; twist: number; bump: number}[] = [
  {paint: i => (i % 2 ? '#2f7d4f' : '#f0c63a'), twist: 0.55, bump: 0.05},
  {paint: i => (i % 2 ? '#3a6fb8' : '#f2eee4'), twist: 0.5, bump: 0.06},
  {paint: (i, k) => ((i + k) % 2 ? '#c8372e' : '#3f9a63'), twist: 0, bump: 0.05},
  {paint: i => (i % 2 ? '#c8372e' : '#f2e6cf'), twist: -0.55, bump: 0.05},
  {paint: (i, k) => ((i + k) % 2 ? '#e0a92e' : '#2f8a7a'), twist: 0.5, bump: 0.08},
  {paint: i => (i % 2 ? '#7a4fa3' : '#f0c63a'), twist: 0, bump: 0.08},
  {paint: (i, k) => (k % 2 ? '#3f9a63' : i % 2 ? '#e98fa8' : '#f2e6cf'), twist: 0.3, bump: 0},
  {paint: i => (i % 2 ? '#d8752a' : '#3a6fb8'), twist: -0.45, bump: 0.05}
]

/** Cebula: pękata, z cienką szyjką i krzyżem */
function onion(s: Shape, x: number, y: number, z: number, r: number, taste: number, sides = 14): void {
  const {paint, twist, bump} = TASTES[taste % TASTES.length]!
  const profile = [
    [0.72, 0],
    [0.96, 0.28],
    [1.03, 0.55],
    [0.96, 0.84],
    [0.74, 1.14],
    [0.45, 1.42],
    [0.2, 1.7],
    [0.07, 2.0],
    [0, 2.2]
  ] as const
  s.as({gloss: 0.5, neon: 0.2}, q =>
    swirl(
      q,
      x,
      y,
      z,
      profile.map(([a, b]) => [a * r, b * r] as const),
      paint,
      sides,
      twist,
      bump
    )
  )
  s.as({gloss: 0.8, neon: 0.2}, q => {
    q.ico(x, y + r * 2.16, z, r * 0.09 + 0.01, '#f0c63a')
    crux(q, x, y + r * 2.2, z, r * 0.62 + 0.05, '#f0c63a', 0.02)
  })
}

export const lodziarz = variants(1, () => {
  const s = new Shape()
  const [brick, white, green] = ['#b2513c', '#f2e6cf', '#3f8a63']
  plaza(s, 5, (x, z) => ((Math.floor(x * 2 + 20) * 3 + Math.floor(z * 2 + 20)) % 4 ? '#a59a90' : '#988d84'))
  flood(s, 0.12, q => {
    // Podium z arkadami i dwoma biegami krytych schodów
    q.lathe(
      0,
      0,
      0,
      [
        [1.98, 0],
        [1.98, 0.5],
        [2.04, 0.54],
        [2.04, 0.62]
      ],
      [brick, white, white],
      8,
      Math.PI / 8
    )
    q.cylinder(0, 0.61, 0, 2.03, 0.01, '#cbb79a', {sides: 8, turn: Math.PI / 8})
    around(8, (a, i) => {
      const w = ringSide(0, 0, 1.98 * Math.cos(Math.PI / 8), a)
      for (const d of spread(4, 1.45)) arch(q, w, d, 0.02, 0.24, 0.42, '#5a2f26', {frame: white, gloss: 0, glow: 0.5, n: 5})
      const g = ringSide(0, 0, 1.9 * Math.cos(Math.PI / 8), a, 0.62)
      for (const d of spread(5, 1.4)) slab(q, g, d, 0, 0.05, 0.42, 0.05, i % 2 ? white : '#e0c9a0')
      slab(q, g, 0, 0.4, 1.46, 0.05, 0.06, white)
      slab(q, g, 0, 0.0, 1.46, 0.12, 0.03, brick)
      // Zielony dach galerii
      const p = (r: number, t: number, y: number): Vec => [Math.sin(t) * r, y, Math.cos(t) * r]
      const [l, r] = [a - Math.PI / 8, a + Math.PI / 8]
      q.quad(p(2.02, l, 1.05), p(2.02, r, 1.05), p(1.5, r, 1.3), p(1.5, l, 1.3), i % 2 ? green : shade(green, 1.1))
      q.quad(p(2.02, r, 1.05), p(2.02, l, 1.05), p(1.5, l, 1.05), p(1.5, r, 1.05), shade(green, 0.6))
    })
  })
  // Osiem kaplic: cztery duże na osiach, cztery małe między nimi
  const chapel = (x: number, z: number, r: number, h: number, dome: number, taste: number): void => {
    flood(s, 0.14, q => {
      q.lathe(
        x,
        0.6,
        z,
        [
          [r, 0],
          [r, h * 0.62],
          [r * 1.12, h * 0.66],
          [r * 1.12, h * 0.7]
        ],
        [brick, white, white],
        8,
        Math.PI / 8
      )
      around(8, (a, i) => {
        const w = ringSide(x, z, r * Math.cos(Math.PI / 8), a, 0.6)
        arch(q, w, 0, h * 0.24, r * 0.34, h * 0.3, '#4a3328', {frame: white, n: 4, glow: 0.8, gloss: 0})
        plate(q, w, 0, h * 0.1, r * 0.5, h * 0.07, i % 2 ? green : white)
        // Kokoszniki w dwóch rzędach
        const k = ringSide(x, z, r * 0.98, a, 0.6 + h * 0.68)
        arch(q, k, 0, 0, r * 0.7, r * 0.52, white, {n: 5, gloss: 0, out: 0.02})
        arch(q, k, 0, 0, r * 0.44, r * 0.34, i % 2 ? brick : green, {n: 4, gloss: 0, out: 0.03})
      })
      q.lathe(
        x,
        0.6 + h * 0.7,
        z,
        [
          [r * 1.0, 0],
          [r * 0.62, r * 0.5],
          [r * 0.62, h * 0.4],
          [r * 0.7, h * 0.42]
        ],
        ['#cbb79a', brick, white],
        8,
        Math.PI / 8
      )
      around(4, a =>
        arch(q, ringSide(x, z, r * 0.575, a, 0.6 + h * 0.7 + r * 0.5), 0, 0.02, r * 0.24, Math.max(0.08, h * 0.4 - r * 0.62), '#4a3328', {
          frame: white,
          n: 4,
          glow: 0.8,
          gloss: 0
        })
      )
    })
    onion(s, x, 0.6 + h * 1.11, z, dome, taste)
  }
  for (const [i, a] of [0, 1, 2, 3].entries()) chapel(...polar(1.3, (a * Math.PI) / 2), 0.42, 1.72, 0.39, i)
  for (const [i, a] of [0.5, 1.5, 2.5, 3.5].entries()) chapel(...polar(1.24, (a * Math.PI) / 2), 0.3, 1.2, 0.29, i + 4)
  // Środkowa wieża z namiotowym dachem
  flood(s, 0.16, q => {
    q.lathe(
      0,
      0.6,
      0,
      [
        [0.78, 0],
        [0.74, 1.35],
        [0.82, 1.4],
        [0.82, 1.48],
        [0.6, 1.62],
        [0.58, 2.2],
        [0.66, 2.24],
        [0.66, 2.3]
      ],
      [brick, white, white, '#cbb79a', brick, white, white],
      8,
      Math.PI / 8
    )
    around(8, (a, i) => {
      const w = ringSide(0, 0, 0.55, a, 2.2)
      arch(q, w, 0, 0.08, 0.2, 0.42, '#4a3328', {frame: white, n: 4, glow: 1})
      const k = ringSide(0, 0, 0.74, a, 2.06)
      arch(q, k, 0, 0, 0.44, 0.3, white, {n: 5, gloss: 0, out: 0.02})
      arch(q, k, 0, 0, 0.27, 0.19, i % 2 ? green : '#e0a92e', {n: 4, gloss: 0, out: 0.03})
      pinnacle(q, ...((([x, z]) => [x, 2.88, z])(polar(0.6, a + Math.PI / 8)) as [number, number, number]), 0.07, 0.3, white, green)
    })
    q.lathe(
      0,
      2.9,
      0,
      [
        [0.62, 0],
        [0.42, 0.5],
        [0.27, 1.0],
        [0.14, 1.5]
      ],
      ['#b85a42', '#c4654b', '#cf7055'],
      8,
      Math.PI / 8
    )
    around(8, a => {
      const e = (t: number): Vec => {
        const r = 0.62 - (0.48 * t) ** 0.98 * 1
        return [Math.sin(a + Math.PI / 8) * r, 2.9 + t * 1.5, Math.cos(a + Math.PI / 8) * r]
      }
      q.tube([e(0), e(1)], 0.022, white, {sides: 4, caps: false})
    })
    q.cylinder(0, 4.38, 0, 0.17, 0.05, white, {sides: 8})
    q.cylinder(0, 4.43, 0, 0.11, 0.16, brick, {sides: 8})
  })
  onion(s, 0, 4.56, 0, 0.17, 3, 10)
  // Kryte schody od frontu
  flood(s, 0.12, q => {
    stairs(q, wall(-0.72, 1.86, 0), 0, 0.5, 0.5, 5, 0.1, '#cbb79a', 0)
    for (const d of [-0.3, 0.3]) for (const z of [1.95, 2.32]) q.box(-0.72 + d, 0, z, 0.07, 0.84, 0.07, white)
    gableRoof(q, -0.72, 0.84, 2.12, 0.62, 0.36, 0.56, green, {along: 'z', wall: brick, eave: 0.04, verge: 0.03})
  })
  // Wózek z lodami: jedyne smaki, które naprawdę można kupić
  const [cx, cz] = [1.55, 2.12]
  s.box(cx, 0.09, cz, 0.46, 0.24, 0.26, '#f2eee4', {bottom: true, top: '#8fc4dc'})
  for (const m of [-1, 1]) s.barrel(cx - 0.14, 0.08, cz + m * 0.14, 0.08, 0.025, '#3b3f49', {along: 'z', sides: 8, cap: '#e0a92e'})
  plate(s, wall(cx, cz + 0.13, 0), 0, 0.17, 0.4, 0.07, '#e98fa8')
  s.box(cx + 0.18, 0.33, cz, 0.016, 0.46, 0.016, '#8d97a5')
  s.lathe(
    cx + 0.02,
    0.74,
    cz,
    [
      [0.36, 0],
      [0, 0.16]
    ],
    ['#c8372e'],
    8
  )
  s.lathe(
    cx + 0.02,
    0.735,
    cz,
    [
      [0, 0.001],
      [0.36, 0]
    ],
    '#8f2a22',
    8
  )
  s.as({season: 'czysty', neon: 0.15}, q => {
    q.lathe(
      cx - 0.14,
      0.33,
      cz,
      [
        [0.012, 0],
        [0.07, 0.18]
      ],
      '#d9a55c',
      7
    )
    for (const [i, c] of ['#f2e6cf', '#e98fa8', '#7a4a2a'].entries())
      q.ico(cx - 0.14 + (i - 1) * 0.045, 0.54 + (i === 1 ? 0.06 : 0), cz, 0.055, c)
  })
  for (const [i, [x, z]] of (
    [
      [1.95, 2.2],
      [2.15, 2.3],
      [1.1, 2.3],
      [0.2, 2.25],
      [-1.7, 2.1]
    ] as const
  ).entries())
    tourist(s, x, z, 251 + i)
  for (const [x, z] of [
    [-2.2, 2.2],
    [2.25, -2.2],
    [-2.25, -2.2]
  ] as const)
    lamp(s, x, z)
  tree(s, -2.1, 0.1, 0.7, 5, 'swierk')
  for (const a of [0, 0.79, 1.57, 2.36, 3.14, 3.93, 4.71, 5.5]) shine(s, ...polar(2.15, a), 1.2, '#ffd08a', 0.75)
  spot(s, 0.6, 2.2, 1, '#ffd08a', 0.8)
  return s
})

// --- Kopenhaska Syrenka 105 ---

export const syrenka = variants(1, () => {
  const s = new Shape()
  // Zatoka, kamienie i kawałek nabrzeża
  pond(s, 0, -0.15, 1.98, 1.68, '#4b8fa8', 0.014)
  patch(s, 0, 0.84, 1.98, 0.3, '#b9b2a4', 2)
  for (const [x, z, r, i] of [
    [-0.62, 0.52, 0.2, 1],
    [0.66, 0.5, 0.17, 2],
    [0.36, 0.56, 0.13, 3],
    [-0.28, 0.6, 0.14, 4],
    [0.72, -0.6, 0.16, 5],
    [-0.78, -0.4, 0.15, 6],
    [-0.5, -0.78, 0.12, 7]
  ] as const)
    s.ico(x, r * 0.35, z, r, ['#8f8a84', '#a39d94', '#7f7a75'], {jag: 0.18, squash: 0.7, flat: 0.55, seed: i})
  const rock = carved(
    new Shape().look({neon: 0.08}).lathe(
      0,
      0,
      0,
      [
        [0.52, 0],
        [0.5, 0.16],
        [0.36, 0.4],
        [0.27, 0.58],
        [0, 0.61]
      ],
      ['#7f7a75', '#99938a', '#a39d94', '#aea89e'],
      8,
      0.3
    ),
    0.045,
    5
  )
  s.add(rock, 0, 0, -0.08)
  s.ico(-0.42, 0.1, 0.1, 0.24, ['#8f8a84', '#99938a'], {jag: 0.16, squash: 0.8, flat: 0.5, seed: 9})
  // Dziewczyna z brązu: siedzi bokiem, ogląda się przez ramię
  const [bronze, dark, light] = ['#5f8a78', '#4c7364', '#739c88']
  s.as({gloss: 0.55, neon: 0.24}, q => {
    const y = 0.6
    // Nogi, które dopiero na końcu przypominają sobie, że są ogonem
    q.tube(
      [
        [0.0, y + 0.07, -0.06],
        [0.2, y + 0.1, 0.02],
        [0.32, y + 0.02, 0.06]
      ],
      0.085,
      bronze,
      {sides: 7, r2: 0.062}
    )
    q.tube(
      [
        [0.32, y + 0.02, 0.06],
        [0.2, y - 0.1, 0.12],
        [0.02, y - 0.16, 0.16],
        [-0.14, y - 0.2, 0.17]
      ],
      0.06,
      bronze,
      {sides: 7, r2: 0.028}
    )
    q.tri([-0.12, y - 0.2, 0.17], [-0.3, y - 0.1, 0.2], [-0.26, y - 0.24, 0.24], dark).tri(
      [-0.3, y - 0.1, 0.2],
      [-0.12, y - 0.2, 0.17],
      [-0.26, y - 0.24, 0.24],
      dark
    )
    q.tri([-0.12, y - 0.2, 0.17], [-0.24, y - 0.3, 0.26], [-0.34, y - 0.26, 0.16], dark).tri(
      [-0.24, y - 0.3, 0.26],
      [-0.12, y - 0.2, 0.17],
      [-0.34, y - 0.26, 0.16],
      dark
    )
    // Tułów, barki, ręce
    q.tube(
      [
        [-0.02, y + 0.05, -0.08],
        [-0.04, y + 0.19, -0.08],
        [-0.01, y + 0.33, -0.05],
        [0.0, y + 0.4, -0.04]
      ],
      0.1,
      bronze,
      {sides: 8, r2: 0.06}
    )
    q.ico(-0.01, y + 0.07, -0.08, 0.115, [bronze, light], {squash: 0.8})
    q.tube(
      [
        [-0.1, y + 0.35, -0.05],
        [0.09, y + 0.35, -0.04]
      ],
      0.048,
      light,
      {sides: 6}
    )
    q.tube(
      [
        [-0.11, y + 0.35, -0.06],
        [-0.19, y + 0.2, -0.1],
        [-0.17, y + 0.02, -0.12]
      ],
      0.034,
      bronze,
      {sides: 6, r2: 0.024}
    )
    // Głowa w bok i splecione włosy
    q.tube(
      [
        [0, y + 0.38, -0.04],
        [0.015, y + 0.46, -0.03]
      ],
      0.033,
      bronze,
      {sides: 6, caps: false}
    )
    q.ico(0.03, y + 0.52, -0.015, 0.075, [bronze, light], {squash: 1.15, detail: 1})
    q.ico(0.0, y + 0.54, -0.05, 0.078, dark, {squash: 1.05, detail: 1})
    q.tube(
      [
        [-0.03, y + 0.52, -0.1],
        [-0.03, y + 0.4, -0.12],
        [-0.02, y + 0.3, -0.13]
      ],
      0.034,
      dark,
      {sides: 5, r2: 0.014}
    )
    q.box(0.1, y + 0.505, 0.0, 0.016, 0.022, 0.018, light)
  })
  // Tą ręką macha statkom
  const reka = new Shape().as({gloss: 0.55, neon: 0.24}, q =>
    q.tube(
      [
        [0, 0, 0],
        [0.06, -0.13, 0.07],
        [0.14, -0.22, 0.11]
      ],
      0.034,
      bronze,
      {sides: 6, r2: 0.024}
    )
  )
  spin(s, {shape: reka, x: 0.1, y: 0.95, z: -0.03, axis: 'y', spins: 0, chwieje: true})
  // Syrena 105 zaparkowana na nabrzeżu: ta już raczej nie popłynie
  const car = new Shape().look({season: 'czysty', gloss: 0.6})
  const paint = '#8fc4d8'
  car.bevel(0, 0.06, 0, 0.56, 0.1, 0.23, paint, {r: 0.025, bottom: true})
  car.box(0.19, 0.15, 0, 0.17, 0.045, 0.19, paint, {taper: 0.82}).box(-0.21, 0.15, 0, 0.13, 0.035, 0.19, paint, {taper: 0.8})
  car.box(-0.03, 0.15, 0, 0.31, 0.11, 0.2, '#3f5468', {taper: 0.74, top: '#f2eee4'})
  car.box(-0.03, 0.26, 0, 0.22, 0.012, 0.155, '#f2eee4')
  for (const x of [-0.17, 0.17])
    for (const m of [-1, 1]) car.barrel(x, 0.052, m * 0.1, 0.052, 0.035, '#26262e', {along: 'z', sides: 8, cap: '#dfe5e8'})
  for (const m of [-1, 1]) car.box(m * 0.285, 0.075, 0, 0.018, 0.022, 0.2, '#dfe5e8', {bottom: true})
  neon(
    car,
    q => {
      for (const m of [-1, 1])
        q.box(0.282, 0.115, m * 0.075, 0.016, 0.032, 0.032, '#fff0c0').box(-0.282, 0.115, m * 0.08, 0.012, 0.025, 0.02, '#d8322a')
    },
    0.7
  )
  s.add(car, 0.6, 0.018, 0.82, 0.05)
  neon(s, q => letters(q, wall(0.6, 0.945, 0.05, 0), '105', 0, 0.115, 0.055, '#c8372e'), 0.3)
  tourist(s, -0.35, 0.86, 261)
  tourist(s, -0.6, 0.88, 266)
  lamp(s, -0.88, 0.88, 0.5, 0.8)
  shine(s, 0, 0.3, 1.0, '#cfe8ff', 0.9)
  return s
})

// --- Kościół bez Piątej Klepki ---

export const klepki = variants(1, () => {
  const s = new Shape()
  const [wood, dark, tar] = ['#6b4527', '#4c3019', '#3a281a']
  plaza(s, 3, (x, z) => (Math.abs(x) < 0.25 && z > 0.6 ? '#b9ad94' : rough(x, z, 4) > 0.5 ? '#83b04a' : '#78a645'))
  s.box(0, 0, 0, 1.94, 0.13, 2.1, '#8f8a84', {top: '#a39d94'})
  /** Ściana z pionowych klepek; piątej gdzieniegdzie brakuje */
  const planks = (x: number, y: number, z: number, w: number, h: number, d: number): void => {
    shell(s, x, y, z, w, h, d, wood)
    for (const k of [0, 1, 2, 3] as const) {
      const f = wallOf(x, z, w, d, k, y)
      const l = k % 2 ? d : w
      const n = Math.max(3, Math.round(l / 0.085))
      for (const [i, a] of spread(n, l).entries())
        plate(s, f, a, 0, l / n - 0.014, h, i % 5 === 4 ? '#2e1e12' : nth([wood, '#75502e', '#62401f'], i), 0.006)
    }
  }
  /** Gontowy dach czterospadowy bez czubka: kolejne kondygnacje wyrastają z niego jak z pudełka */
  const skirt = (x: number, y: number, z: number, w: number, d: number, w2: number, d2: number, h: number): void => {
    const at = (k: number, t: number, lift: number): Vec => {
      const [sx, sz] = [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1]
      ][k % 4] as [number, number]
      return [x + (sx * (w + (w2 - w) * t)) / 2, y + h * t + lift, z + (sz * (d + (d2 - d) * t)) / 2]
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 4; i++)
        s.quad(
          at(k, i / 4, i ? 0.012 : 0),
          at(k + 1, i / 4, i ? 0.012 : 0),
          at(k + 1, (i + 1) / 4, 0),
          at(k, (i + 1) / 4, 0),
          i % 2 ? dark : tar
        )
      s.quad(at(k + 1, 0, -0.03), at(k, 0, -0.03), at(k, 1, -0.03 - h * 0.6), at(k + 1, 1, -0.03 - h * 0.6), '#2a1c10')
      s.quad(at(k, 0, -0.03), at(k + 1, 0, -0.03), at(k + 1, 0, 0), at(k, 0, 0), wood)
    }
  }
  /** Smok na szczycie dachu wypatruje korników */
  const dragon = (x: number, y: number, z: number, m: number, k: number, turn = 0): void => {
    const q = new Shape()
    q.tube(
      [
        [0, 0, 0],
        [0, 0.1 * k, 0.09 * k],
        [0, 0.24 * k, 0.12 * k],
        [0, 0.32 * k, 0.24 * k]
      ],
      0.034 * k,
      dark,
      {sides: 5, r2: 0.022 * k}
    )
    q.box(0, 0.3 * k, 0.29 * k, 0.05 * k, 0.05 * k, 0.12 * k, wood, {bottom: true, taper: 0.7})
    q.tri([0, 0.36 * k, 0.22 * k], [0.01, 0.46 * k, 0.16 * k], [0, 0.34 * k, 0.17 * k], '#c8372e').tri(
      [0.01, 0.46 * k, 0.16 * k],
      [0, 0.36 * k, 0.22 * k],
      [0, 0.34 * k, 0.17 * k],
      '#c8372e'
    )
    s.add(q, x, y, z, (m > 0 ? 0 : Math.PI) + turn)
  }
  // Krużganek dookoła
  s.look({neon: 0.2})
  for (const m of [-1, 1]) {
    for (const z of spread(7, 1.9)) s.box(m * 0.88, 0.13, z, 0.045, 0.44, 0.045, wood)
    for (const x of spread(5, 1.6)) s.box(x, 0.13, m * 0.96, 0.045, 0.44, 0.045, wood)
    s.box(m * 0.88, 0.13, 0, 0.03, 0.17, 1.9, dark)
      .box(0.52, 0.13, m * 0.96, 0.7, 0.17, 0.03, dark)
      .box(-0.52, 0.13, m * 0.96, 0.7, 0.17, 0.03, dark)
  }
  planks(0, 0.13, 0, 1.2, 0.8, 1.4)
  skirt(0, 0.56, 0, 1.96, 2.1, 1.2, 1.36, 0.3)
  planks(0, 0.86, 0, 0.98, 0.34, 1.16)
  skirt(0, 1.12, 0, 1.24, 1.42, 0.7, 0.88, 0.28)
  // Nawa ze stromym dachem
  planks(0, 1.36, 0, 0.66, 0.26, 0.84)
  gableRoof(s, 0, 1.62, 0, 0.66, 0.62, 0.9, dark, {along: 'z', wall: wood, eave: 0.09, verge: 0.07})
  for (const m of [-1, 1]) {
    for (const x of [-1, 1]) {
      const f = wall(x * 0.336, m * 0.2, (x * Math.PI) / 2)
      arch(s, f, 0, 1.42, 0.11, 0.14, '#f0c878', {glow: 1, n: 4})
    }
    crux(s, 0, 2.26, m * 0.5, 0.16, dark, 0.022)
    dragon(0, 2.2, m * 0.42, m, 0.62)
    // Ganek pod własnym daszkiem
    s.box(-0.17, 0.13, m * 1.1, 0.04, 0.46, 0.04, wood).box(0.17, 0.13, m * 1.1, 0.04, 0.46, 0.04, wood)
    gableRoof(s, 0, 0.58, m * 1.02, 0.42, 0.36, 0.34, dark, {along: 'z', wall: wood, eave: 0.05, verge: 0.03})
    crux(s, 0, 0.94, m * 1.18, 0.12, dark, 0.018)
    arch(s, wall(0, m * 0.708, m > 0 ? 0 : Math.PI, 0.13), 0, 0, 0.2, 0.42, '#2e1e12', {frame: '#8a5a33', n: 5, gloss: 0, glow: 0.4})
  }
  // Wieżyczka w trzech ratach
  planks(0, 2.12, 0, 0.36, 0.3, 0.36)
  skirt(0, 2.38, 0, 0.54, 0.54, 0.26, 0.26, 0.2)
  planks(0, 2.54, 0, 0.25, 0.2, 0.25)
  skirt(0, 2.7, 0, 0.4, 0.4, 0.16, 0.16, 0.16)
  for (const [k, m] of [
    [0, 1],
    [1, 1],
    [0, -1],
    [1, -1]
  ] as const)
    dragon(k ? m * 0.24 : 0, 2.4, k ? 0 : m * 0.24, 1, 0.4, k ? (m * Math.PI) / 2 : m > 0 ? 0 : Math.PI)
  s.lathe(
    0,
    2.84,
    0,
    [
      [0.14, 0],
      [0.05, 0.3],
      [0, 0.72]
    ],
    [tar, dark],
    4,
    Math.PI / 4
  )
  s.box(0, 3.52, 0, 0.016, 0.14, 0.016, '#c9a45a')
  s.look({neon: 0})
  // Cmentarzyk, brzozy, kamień z runami i płot
  for (const [x, z, h] of [
    [-1.2, 0.9, 0.2],
    [-1.26, 0.45, 0.17],
    [1.22, -0.7, 0.19],
    [-1.22, -0.4, 0.2]
  ] as const)
    s.box(x, 0, z, 0.13, h, 0.045, '#8f8a84', {taper: 0.86, top: '#a39d94'})
  s.add(carved(new Shape().box(0, 0, 0, 0.26, 0.5, 0.1, '#9a948c', {taper: 0.7}), 0.02, 4), 1.2, 0, 0.98, -0.3)
  s.add(letters(new Shape(), wall(0, 0.055, 0), 'XIVK', 0, 0.28, 0.075, '#c8372e', {out: 0.012}), 1.2, 0, 0.98, -0.3)
  tree(s, 1.24, 0.25, 0.85, 4, 'topola')
  tree(s, -1.22, -1.18, 0.95, 5, 'swierk')
  tree(s, 1.2, -1.22, 0.8, 8, 'swierk')
  bush(s, -1.28, 1.28, 0.13, 6)
  fence(s, -1.46, 1.46, -0.3, 1.46, 'sztachety', wood, 0.15)
  fence(s, 0.3, 1.46, 1.46, 1.46, 'sztachety', wood, 0.15)
  lamp(s, 0.36, 1.32, 0.5, 0.9)
  spot(s, -0.75, 1.28, 1.1, '#ffbf73', 0.9)
  spot(s, 0.85, 1.28, 1, '#ffbf73', 0.7)
  shine(s, -1.2, 0, 1.1, '#ffbf73', 0.6)
  shine(s, 1.2, 0, 1.1, '#ffbf73', 0.6)
  tourist(s, 0.02, 1.36, 271)
  return s
})
