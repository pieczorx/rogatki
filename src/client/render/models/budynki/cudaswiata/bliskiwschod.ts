import {hash} from '../../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {bush, lawn, on, patch, paving, plate, shine, slab, thuja, wall, wallOf} from '../../miasto/klocki.ts'
import {beam, flat, stick, variants, warp} from '../../tools.ts'
import {
  beacon,
  cliff,
  columns,
  cut,
  dome,
  field,
  finial,
  flood,
  hull,
  type Level,
  lit,
  loft,
  merlons,
  ngon,
  niche,
  palm,
  pierced,
  type Pt,
  rect,
  spotlight,
  tourists,
  tower,
  water
} from './klocki.ts'

// Bliski Wschód i Afryka

const SAND = '#e3c88f'
const LIME = ['#d9b980', '#d2b076', '#e0c28b', '#cba86e'] as const

/** Trójlistny rzut i tarasy schodzące po spirali: po tym widać Halinę z trzech krain dalej */
export const burdzHalina = variants(2, (v, random) => {
  const s = new Shape()
  const [glass, steel] = ['#86aac2', '#d3dbe0']
  const cz = -0.8
  paving(s, 0, 0, 6.94, 6.94, 0.87, '#d8cfbd')
  const reach = [0.45, 1, 1.45, 1.86, 2.2]
  const half = [0.31, 0.29, 0.26, 0.22]
  for (let w = 0; w < 3; w++) {
    const a = Math.PI / 2 + (w * Math.PI * 2) / 3
    const [dx, dz] = [Math.cos(a), -Math.sin(a)]
    const at = (r: number, t: number): Pt => [dx * r + dz * t, cz + dz * r - dx * t]
    let below = 0
    for (let j = 3; j >= 0; j--) {
      const h = [12.9, 9.3, 5.7, 2.7][j]! + w * [1.2, 1.2, 1.2, 0.9][j]!
      const [r0, r1, t] = [reach[j]! - 0.14, reach[j + 1]!, half[j]!]
      const p = [at(r0, -t), at(r1 - 0.1, -t), at(r1, -t * 0.45), at(r1, t * 0.45), at(r1 - 0.1, t), at(r0, t)]
      const skin = {glass, wall: steel, part: 0.66, lit: 0.42, seed: w * 9 + j + v}
      tower(s, p, p, 0, h, {...skin, floors: Math.round(h / 0.3), only: [0, 4]})
      tower(s, p, p, below, h, {...skin, floors: Math.round((h - below) / 0.3), only: [1, 2, 3]})
      s.prism(p, h, 0.05, steel, {top: '#aab4bb'})
      // Świetlna krawędź każdego tarasu
      lit(
        s,
        q =>
          loft(
            q,
            [
              {y: h - 0.03, p},
              {y: h + 0.02, p: p.map(([x, z]): Pt => [x * 1.012, cz + (z - cz) * 1.012])}
            ],
            '#ffe2b0'
          ),
        0.35
      )
      const [nx, nz] = at(r1 - 0.06, 0)
      s.box(nx, h, nz, 0.05, 0.42, 0.05, steel, {taper: 0.4})
      for (const m of [-1, 1]) {
        const [ex, ez] = at(r1 - 0.09, m * (t + 0.012))
        s.box(ex, 0, ez, 0.028, h + 0.16, 0.028, '#e8eef1')
      }
      below = h
    }
  }
  const core = {glass, wall: steel, part: 0.66, lit: 0.5, seed: 5 + v}
  const hex = (r: number): Pt[] => ngon(6, r, 0, 0, cz)
  tower(s, hex(0.6), hex(0.6), 0, 12.9, {...core, floors: 43, only: [0, 2, 4]})
  tower(s, hex(0.6), hex(0.55), 12.9, 17.1, {...core, floors: 14})
  tower(s, hex(0.44), hex(0.4), 17.1, 18.9, {...core, floors: 6})
  tower(s, hex(0.31), hex(0.27), 18.9, 20.1, {...core, floors: 4})
  for (const [y, r] of [
    [17.1, 0.57],
    [18.9, 0.42],
    [20.1, 0.29]
  ] as const)
    s.prism(hex(r), y, 0.06, steel)
  s.lathe(
    0,
    20.1,
    cz,
    [
      [0.2, 0],
      [0.17, 1.1],
      [0.11, 1.18],
      [0.09, 2.3],
      [0.045, 2.38],
      [0.012, 3.85]
    ],
    [steel, '#b9c4cb', steel, '#b9c4cb', '#e8eef1'],
    6
  )
  beacon(s, 0, 23.9, cz, 0.07)
  beacon(s, 0, 20.2, cz + 0.3, 0.06)
  // Stal świeci słabo, a iglica mocno: tak ją widać z sąsiedniej krainy
  for (let i = 0; i < s.vertices; i++) {
    const y = s.position[i * 3 + 1]!
    if (y > 0.3 && !s.fx[i * 4] && s.fx[i * 4 + 1]! < 128) s.fx[i * 4] = 128 + Math.round((y > 20 ? 0.2 : 0.07) * 127)
  }
  // Szklany kołnierz wejścia między dwoma przednimi skrzydłami
  s.as({gloss: 0.8, season: 'czysty'}, q =>
    q.lathe(
      0,
      0,
      cz + 1.15,
      [
        [0.62, 0],
        [0.55, 0.42],
        [0.3, 0.6],
        [0, 0.66]
      ],
      '#a8c6d3',
      10
    )
  )
  lit(s, q => q.cylinder(0, 0.36, cz + 1.15, 0.6, 0.03, '#ffd9a0', {sides: 10}), 0.6)

  const shore: Pt[] = [
    [-3.35, 3.38],
    [3.35, 3.38],
    [3.35, 2.05],
    [2.1, 1.62],
    [0.9, 1.98],
    [-0.6, 1.72],
    [-2, 2.05],
    [-3.35, 1.7]
  ]
  s.prism(
    shore.map(([x, z]): Pt => [x * 1.015, 2.5 + (z - 2.5) * 1.05]),
    0,
    0.05,
    '#efe8da'
  )
  water(s, q => field(q, shore, 0.056, '#2f9dbd'))
  // Fontanna tańczy, nawet gdy orkiestra ma wolne
  s.as({neon: 0.3, season: 'czysty'}, q => {
    for (let i = 0; i < 13; i++) {
      const t = i / 12
      const x = -2.5 + t * 5
      const z = 2.72 + Math.sin(t * Math.PI * 2 + v) * 0.3
      const h = 0.35 + Math.abs(Math.sin(t * Math.PI * 3 + v * 0.7)) * 1.1
      q.lathe(
        x,
        0.05,
        z,
        [
          [0.05, 0],
          [0.03, h * 0.7],
          [0.075, h * 0.94],
          [0, h]
        ],
        ['#d9f1fa', '#eefaff', '#ffffff'],
        5
      )
    }
  })
  for (const [i, [x, z]] of (
    [
      [-3.1, 1.2],
      [-2.75, 0.35],
      [3.1, 1.45],
      [2.8, 0.5],
      [-3.1, -0.6],
      [3.1, -0.6],
      [-3.05, -2.2],
      [3.05, -2.2],
      [1.5, 1.35],
      [-1.4, 1.35]
    ] as const
  ).entries()) {
    patch(s, x, z, 0.5, 0.5, '#8fb653', 1, 'trawa')
    palm(s, x, z, 0.95 + random() * 0.35, i * 7 + v)
  }
  tourists(
    s,
    [
      [-0.4, 1.35],
      [0.5, 1.5],
      [2.2, 1.2],
      [-2.3, 1.45],
      [1.2, 0.9]
    ],
    3 + v
  )
  shine(s, 0, 2.6, 3.4, '#8fd8ff', 0.7)
  return shine(s, 0, cz, 3, '#ffd7a0', 0.9)
})

/** Żagiel na własnej wyspie, z lądowiskiem jak taca kelnera */
export const burdzBarak = variants(2, v => {
  const s = new Shape()
  water(s, q => field(q, rect(4.96, 4.96), 0.03, '#2b9cbb'))
  const isle: Pt[] = [
    [-1.9, 1.25],
    [-0.9, 1.75],
    [1.2, 1.6],
    [2.1, 0.75],
    [2.15, -0.7],
    [1.1, -1.6],
    [-1, -1.7],
    [-1.95, -1.1]
  ]
  cliff(s, isle, 0, 0.2, 5, ['#c9b48c', '#b9a47e'], {jag: 0.14, layer: 0.2, top: '#e6dbc4'})
  s.box(-1.35, 0, 2.05, 0.62, 0.16, 0.86, '#d8ccb4')
  flat(s, -1.35, 0.166, 2.05, 0.4, 0.8, '#6b6e78')
  const [H, y0, mast] = [10.6, 0.2, 1.12]
  const N = 14
  const plan = (t: number): Pt[] => {
    const l = 2.25 * Math.max(0.05, Math.cos((t * Math.PI) / 2)) ** 0.78
    const [x, h] = [mast - l, 0.13 + l * 0.43]
    return [
      [mast, 0.12],
      [mast, -0.12],
      [x + l * 0.26, -h],
      [x + l * 0.06, -h * 0.55],
      [x, 0],
      [x + l * 0.06, h * 0.55],
      [x + l * 0.26, h]
    ]
  }
  const levels = Array.from({length: N + 1}, (_, k): Level => ({y: y0 + (H * k) / N, p: plan(k / N)}))
  for (let k = 0; k < N; k++) {
    const [a, b] = [levels[k]!, levels[k + 1]!]
    tower(s, a.p, b.p, a.y, b.y, {
      glass: '#4f8fb0',
      wall: '#eef1ef',
      floors: 3,
      part: 0.6,
      lit: 0.55,
      pane: 0.45,
      seed: k + v,
      only: [1, 6]
    })
    // Tkanina: w dzień biała, nocą podświetlona i co piętro odrobinę inna
    s.as({neon: 0.2}, q =>
      loft(q, [a, b], (_, i) =>
        i === 1 || i === 6 ? null : i ? {color: ['#ffffff', '#e6eef1'][k % 2]!, neon: 0.12 + 0.2 * (k / N)} : '#dfe6e8'
      )
    )
  }
  s.prism(levels[N]!.p, y0 + H, 0.04, '#eef1ef')
  const skin = (t: number, u: number, m: number): [number, number, number] => {
    const p = plan(t)
    const [a, b] = m > 0 ? [p[0]!, p[6]!] : [p[1]!, p[2]!]
    return [a[0] + (b[0] - a[0]) * u, y0 + H * t, a[1] + (b[1] - a[1]) * u + m * 0.09]
  }
  for (const m of [1, -1]) {
    for (let k = 0; k < N; k++) beam(s, skin(k / N, 1.04, m), skin((k + 1) / N, 1.04, m), 0.1, 0.1, '#f7f9f8')
    for (const [t0, u0, t1, u1] of [
      [0.02, 1, 0.3, 0],
      [0.3, 0, 0.5, 1],
      [0.5, 1, 0.68, 0],
      [0.68, 0, 0.82, 1]
    ] as const)
      beam(s, skin(t0, u0, m), skin(t1, u1, m), 0.075, 0.075, '#f7f9f8')
  }
  s.box(mast + 0.02, 0, 0, 0.2, y0 + H, 0.3, '#f7f9f8')
  s.tube(
    [
      [mast + 0.02, y0 + H, 0],
      [mast + 0.02, y0 + H + 1.5, 0]
    ],
    0.07,
    '#f7f9f8',
    {sides: 5, r2: 0.012}
  )
  beacon(s, mast + 0.02, y0 + H + 1.48, 0, 0.055)
  // Restauracja wystaje w obie strony jak belka
  const eat = y0 + H * 0.83
  s.bevel(mast - 0.28, eat, 0, 0.42, 0.26, 2.1, '#eef1ef', {r: 0.09, bottom: true})
  for (const side of [1, 3] as const)
    s.as({gloss: 0.8, season: 'czysty'}, q =>
      plate(q, wallOf(mast - 0.28, 0, 0.42, 1.8, side), 0, eat + 0.08, 1.8, 0.11, '#5d95b3', 0.008, 1)
    )
  const pad = y0 + H * 0.74
  const px = mast + 0.62
  s.cylinder(px, pad, 0, 0.46, 0.07, '#dfe6e8', {sides: 14, top: '#4b7f5c'})
  s.lathe(
    px,
    pad - 0.12,
    0,
    [
      [0.12, 0],
      [0.46, 0.12]
    ],
    '#b9c2c6',
    14
  )
  for (const m of [-1, 1]) beam(s, [mast + 0.08, pad - 0.7, m * 0.1], [px, pad - 0.05, m * 0.22], 0.05, 0.05, '#f7f9f8')
  flat(s, px, pad + 0.076, 0, 0.15, 0.04, '#f7f9f8')
  for (const m of [-1, 1]) flat(s, px + m * 0.09, pad + 0.076, 0, 0.04, 0.34, '#f7f9f8')
  lit(
    s,
    q => {
      for (let i = 0; i < 8; i++) {
        const [x, z] = ngon(8, 0.42, 0.2, px, 0)[i]!
        q.box(x, pad + 0.07, z, 0.03, 0.02, 0.03, '#ffcf6a')
      }
    },
    0.9
  )
  for (const [i, [x, z]] of (
    [
      [-1.5, 0.9],
      [-0.5, 1.4],
      [0.6, 1.35],
      [1.7, 0.75],
      [1.75, -0.6],
      [-1.5, -0.95],
      [0.3, -1.35]
    ] as const
  ).entries())
    palm(s, x, z, 0.75 + (i % 3) * 0.13, i + v * 11, 0.2)
  // Basen przy wejściu, żeby nie trzeba było iść do morza aż dwadzieścia kroków
  s.box(-0.1, 0.2, 1.3, 0.8, 0.02, 0.3, '#ffffff')
  water(s, q => flat(q, -0.1, 0.226, 1.3, 0.72, 0.22, '#6fd0de'))
  // Taksówka wodna
  s.box(1.5, 0.03, 2, 0.5, 0.09, 0.18, '#d8452f', {taper: 1.15}).box(1.42, 0.12, 2, 0.2, 0.1, 0.13, '#f7f9f8')
  tourists(
    s,
    [
      [-1.3, 1.05],
      [-0.9, 1.3],
      [0.75, 1.1]
    ],
    21 + v,
    0.21
  )
  shine(s, -1, 0, 2.6, '#bfe6ff', 0.9)
  return shine(s, 0.8, 1, 2, '#ffd9a0', 0.6)
})

function pyramid(s: Shape, x: number, z: number, base: number, h: number, steps: number, seed: number, cap = 0): void {
  const levels: Level[] = []
  for (let k = 0; k < steps; k++) {
    const p = rect(base * (1 - k / steps), base * (1 - k / steps), x, z)
    levels.push({y: (h * k) / steps, p}, {y: (h * (k + 1)) / steps, p})
  }
  flood(
    s,
    q => {
      loft(q, levels, (k, i) => (k % 2 ? shade(LIME[(k + i) % 4]!, 1.05) : LIME[(k >>> 1) % 4]!), LIME[2])
      if (cap) {
        // Resztka gładkiej okładziny na czubku, jak u Chefrena
        const b = base * cap * 1.09
        const y = h * (1 - cap)
        loft(
          q,
          [
            {y, p: rect(b, b, x, z)},
            {y: h * 1.02, p: rect(0.02, 0.02, x, z)}
          ],
          (_, i) => shade('#efe0bd', 0.96 + i * 0.03)
        )
        loft(
          q,
          [
            {y: y - 0.05, p: rect(b * 0.9, b * 0.9, x, z)},
            {y, p: rect(b, b, x, z)}
          ],
          '#c9ad7c'
        )
      }
      // Bloki, które od czterech tysięcy lat miały być zaraz zabrane
      for (let i = 0; i < base * 7; i++) {
        const k = hash(i, seed, 3)
        const row = (k & 255) % Math.max(2, Math.floor(steps * (cap ? 0.6 : 0.9)))
        const r = (base / 2) * (1 - (row + 0.55) / steps)
        const t = (((k >>> 8) & 255) / 255 - 0.5) * 2 * r
        const [px, pz] = [
          [t, r],
          [r, t],
          [t, -r],
          [-r, t]
        ][(k >>> 16) % 4] as [number, number]
        q.box(x + px, (h * (row + 1)) / steps, z + pz, 0.1, 0.07, 0.1, LIME[(k >>> 20) % 4]!)
      }
    },
    0.09
  )
  if (base < 1) return
  // Wejście, z którego wieje chłodem
  const w = wall(x, z + base / 2, 0)
  slab(s, w, 0, 0, 0.42, 0.42, 0.06, '#c9ad7c')
  plate(s, w, 0, 0, 0.18, 0.3, '#3a2c22', 0.068)
  for (const m of [-1, 1]) beam(s, on(w, m * 0.22, 0.38, 0.05), on(w, 0, 0.56, 0.05), 0.08, 0.1, '#d9b980')
}

/** Wielbłąd na postoju, pyskiem w stronę +X */
function camel(s: Shape, x: number, z: number, turn: number, rug: string): void {
  const c = new Shape()
  const fur = '#c79a5e'
  c.bevel(0, 0.22, 0, 0.34, 0.15, 0.15, fur, {r: 0.05, bottom: true})
  c.ico(-0.01, 0.38, 0, 0.09, fur, {squash: 1.1})
  c.box(0, 0.3, 0, 0.17, 0.085, 0.17, rug, {taper: 0.85})
  for (const [a, b] of [
    [-0.12, -0.05],
    [-0.12, 0.05],
    [0.12, -0.05],
    [0.12, 0.05]
  ] as const)
    c.box(a, 0, b, 0.035, 0.24, 0.035, shade(fur, 0.86))
  beam(c, [0.15, 0.28, 0], [0.27, 0.27, 0], 0.07, 0.08, fur)
  beam(c, [0.25, 0.25, 0], [0.3, 0.46, 0], 0.055, 0.065, fur)
  c.box(0.35, 0.43, 0, 0.15, 0.06, 0.07, fur, {taper: 0.8})
  s.add(c, x, 0.012, z, turn)
}

/** Trzy piramidy i tor między nimi: kolumna pól na środku jest pusta */
export const piramidy = variants(2, v => {
  const s = new Shape()
  for (const [x, w] of [
    [-2.5, 3.96],
    [2.5, 3.96]
  ] as const)
    field(s, rect(w, 8.96, x, 0), 0.01, SAND)
  patch(s, 0, 0, 1.08, 8.96, '#d6ba80', 0)
  pyramid(s, -2.5, -2.35, 3.9, 3.05, 22, 4)
  pyramid(s, 2.52, -1.1, 3.6, 2.85, 20, 9, 0.26)
  pyramid(s, -2.3, 2.1, 2.2, 1.6, 13, 12)
  for (const [i, z] of [1.45, 2.4, 3.35].entries()) pyramid(s, 3.7, z, 0.85, 0.55 + i * 0.03, 6, 20 + i)
  // Świątynia grobowa i mastaby urzędników, którzy też chcieli leżeć blisko szefa
  flood(
    s,
    q => {
      q.box(1.6, 0, 1.5, 1.3, 0.3, 0.75, '#cfae77', {top: '#bd9b66'})
      columns(q, [1.05, 2.05], [2.15, 2.05], 5, 0, 0.42, 0.055, '#dcbf8a', {cap: '#e6cd9c'})
      q.box(1.6, 0.42, 2.05, 1.32, 0.08, 0.16, '#e0c591', {bottom: true})
      for (let i = 0; i < 6; i++)
        q.box(1.15 + (i % 3) * 0.62, 0, 3 + (i >> 1 > 0 ? 0.55 : 0) + (i % 2) * 0.03, 0.42, 0.16, 0.3, LIME[i % 4]!, {taper: 0.86})
    },
    0.09
  )
  // Wydma na skraju, przysypana do połowy
  for (const [x, z, r] of [
    [-3.7, 3.75, 0.55],
    [-1.1, 3.9, 0.4],
    [2.3, -3.6, 0.7],
    [3.8, -3.7, 0.5]
  ] as const)
    s.ico(x, 0, z, r, ['#e8cf99', '#e0c58b', '#d9bd82'], {squash: 0.32, flat: 0, detail: 1, jag: 0.06, seed: v + 3})
  camel(s, -1.1, 0.35, 0.4, '#c0392b')
  camel(s, -1.6, 0.75, 0.2, '#2f78b0')
  camel(s, 1, 2.55, 2.6 + v, '#2f8a5c')
  if (v) camel(s, 2.6, 3.9, 0.1, '#d3a549')
  for (const [i, [x, z]] of (
    [
      [-4.1, 0.2],
      [-3.75, 0.45],
      [1.4, 0.98]
    ] as const
  ).entries())
    palm(s, x, z, 1 + i * 0.12, i + v * 5)
  tourists(
    s,
    [
      [-1, 1.2],
      [-0.8, 3.1],
      [-1.3, 0.05],
      [2.3, 0.95],
      [1.2, 3.75],
      [3, 2.6]
    ],
    40 + v
  )
  for (const [x, z] of [
    [-2.5, 0],
    [-0.8, -2.2],
    [0.75, -1],
    [2.5, 1.05]
  ] as const)
    spotlight(s, x, z)
  shine(s, -2.4, -0.1, 2.6, '#ffc37a', 0.9)
  shine(s, 2.4, 1, 2.4, '#ffc37a', 0.8)
  return shine(s, -2.2, 3.4, 1.8, '#ffc37a', 0.7)
})

/** Głowa w chuście nemes, twarzą do +Z; broda na wysokości 0, czubek około 1. Wspólna dla Sfinksa i królów z Abu Szymbel. */
function pharaoh(skin: string, cloth: readonly [string, string], nose: boolean): Shape {
  const h = new Shape()
  const rows: [number, number, number, number][] = [
    [-0.12, 1.36, 0.3, 0],
    [0.04, 1.3, 0.4, 0],
    [0.2, 1.21, 0.5, 0],
    [0.36, 1.11, 0.58, -0.01],
    [0.52, 1, 0.64, -0.02],
    [0.68, 0.88, 0.66, -0.02],
    [0.8, 0.76, 0.6, -0.03],
    [0.88, 0.56, 0.44, -0.04]
  ]
  loft(
    h,
    rows.map(([y, w, d, z]): Level => ({y, p: cut(w, d, Math.min(w, d) * 0.2, 0, z)})),
    k => cloth[k % 2]!,
    cloth[0]
  )
  // Poły chusty opadają na pierś, a warkocz na kark
  for (const m of [-1, 1]) h.box(m * 0.37, -0.4, 0.1, 0.26, 0.42, 0.2, cloth[0], {taper: 1.1, bottom: true})
  h.box(0, -0.4, -0.2, 0.3, 0.5, 0.2, cloth[1], {bottom: true})
  h.bevel(0, 0.02, 0.2, 0.58, 0.68, 0.34, skin, {r: 0.09, bottom: true})
  h.box(0, 0.66, 0.24, 0.66, 0.09, 0.3, shade(cloth[0], 1.08))
  const f = wall(0, 0.37, 0)
  for (const m of [-1, 1]) {
    slab(h, f, m * 0.14, 0.52, 0.19, 0.035, 0.025, shade(skin, 0.86))
    plate(h, f, m * 0.14, 0.43, 0.15, 0.06, '#f3e6c8', 0.006)
    plate(h, f, m * 0.14, 0.43, 0.055, 0.06, '#2a2430', 0.01)
    h.box(m * 0.33, 0.32, 0.12, 0.06, 0.18, 0.12, shade(skin, 0.92), {bottom: true})
  }
  if (nose) h.box(0, 0.27, 0.4, 0.12, 0.2, 0.1, shade(skin, 1.05), {taper: 0.55, bottom: true})
  // Szramy po nosie: płasko i ciemniej
  else
    plate(h, f, 0, 0.27, 0.13, 0.17, shade(skin, 0.7), 0.005).tri(
      [-0.05, 0.3, 0.382],
      [0.04, 0.33, 0.382],
      [-0.01, 0.42, 0.382],
      shade(skin, 0.55)
    )
  slab(h, f, 0, 0.15, 0.24, 0.05, 0.022, shade(skin, 0.8))
  return h
}

/** Leży, patrzy na wschód i udaje, że nic się nie stało */
export const sfinks = variants(2, v => {
  const s = new Shape()
  field(s, rect(3.96, 3.96), 0.01, SAND)
  const layers = ['#c9a469', '#d8b67c', '#bf9a60', '#dcbc85', '#c7a268', '#d4b178']
  // Zagłębienie wykute wokół posągu
  for (const m of [-1, 1])
    cliff(s, rect(0.3, 3.3, m * 1.78, -0.25), 0, 0.42, 7 + m, ['#cfac72', '#c09c62'], {jag: 0.05, layer: 0.21, step: 0.5, top: '#ddc08a'})
  cliff(s, rect(3.3, 0.28, 0, -1.8), 0, 0.5, 8, ['#cfac72', '#c09c62'], {jag: 0.05, layer: 0.25, step: 0.5, top: '#ddc08a'})
  flood(
    s,
    q => {
      const slice = (z: number, w: number, h: number): {z: number; p: Pt[]} => ({
        z,
        p: [
          [w, 0],
          [w * 1.04, h * 0.22],
          [w * 0.94, h * 0.44],
          [w * 0.86, h * 0.64],
          [w * 0.62, h * 0.86],
          [w * 0.25, h],
          [-w * 0.25, h],
          [-w * 0.62, h * 0.86],
          [-w * 0.86, h * 0.64],
          [-w * 0.94, h * 0.44],
          [-w * 1.04, h * 0.22],
          [-w, 0]
        ]
      })
      hull(
        q,
        [
          slice(-1.55, 0.3, 0.62),
          slice(-1.35, 0.55, 0.92),
          slice(-0.9, 0.62, 1),
          slice(-0.3, 0.5, 0.92),
          slice(0.2, 0.52, 0.98),
          slice(0.48, 0.48, 1.02),
          slice(0.62, 0.34, 0.9)
        ],
        (k, i) => shade(layers[Math.min(i, 11 - i) % 6]!, 0.97 + (k % 2) * 0.05)
      )
      // Uda złożone po kociemu i długie łapy z pazurami
      for (const m of [-1, 1]) {
        const thigh = new Shape().ico(0, 0.33, 0, 0.42, layers, {detail: 1, squash: 0.92, jag: 0.04, flat: 0.85, seed: 2})
        q.add(
          warp(thigh, ([x, y, z]) => [x * 0.72, y, z * 1.45]),
          m * 0.54,
          0,
          -0.95
        )
        q.bevel(m * 0.62, 0, -0.42, 0.2, 0.17, 0.72, '#d4b178', {r: 0.05})
        q.bevel(m * 0.42, 0, 1.02, 0.29, 0.27, 1.35, '#d8b67c', {r: 0.07, top: '#e0c28b'})
        for (const t of [-0.09, 0, 0.09]) q.box(m * 0.42 + t, 0, 1.72, 0.075, 0.13, 0.08, '#cba86e', {taper: 0.8})
      }
      q.tube(
        [
          [-0.5, 0.1, -1.45],
          [-0.78, 0.09, -1.2],
          [-0.84, 0.09, -0.7],
          [-0.74, 0.12, -0.35]
        ],
        0.055,
        '#c9a469',
        {sides: 5}
      )
      // Kark
      loft(
        q,
        [
          {y: 0.72, p: cut(0.86, 0.7, 0.2, 0, 0.3)},
          {y: 1.12, p: cut(0.52, 0.5, 0.14, 0, 0.34)}
        ],
        (k, i) => layers[(k + i) % 3]!
      )
      q.add(pharaoh('#d0a566', ['#cfa468', '#b88c52'], false), 0, 1.06, 0.36, 0, 0.86)
      // Stela snu między łapami
      q.box(0, 0, 0.78, 0.24, 0.42, 0.06, '#b98a72', {taper: 0.94})
      for (const y of [0.1, 0.18, 0.26]) plate(q, wall(0, 0.81, 0), 0, y, 0.15, 0.025, '#8d6350', 0.004)
    },
    0.1
  )
  // Nos leży tam, gdzie upadł, i ma własną gablotę ze sznurka
  s.box(1.2, 0.01, 1.35, 0.13, 0.11, 0.11, '#cba46a', {taper: 0.5})
  for (const [a, b] of [
    [1, 1.15],
    [1.4, 1.15],
    [1.4, 1.55],
    [1, 1.55]
  ] as const)
    s.box(a, 0, b, 0.02, 0.17, 0.02, '#8a5a33')
  for (const [a, b, c, e] of [
    [1, 1.15, 1.4, 1.15],
    [1.4, 1.15, 1.4, 1.55],
    [1.4, 1.55, 1, 1.55],
    [1, 1.55, 1, 1.15]
  ] as const)
    stick(s, [a, 0.14, b], [c, 0.14, e], 0.007, '#d8452f')
  // Chusteczka
  s.box(1.02 + v * 0.2, 0.012, 1.75, 0.12, 0.012, 0.1, '#ffffff')
  tourists(
    s,
    [
      [1.55, 1.75],
      [0.85, 1.45],
      [-1.2, 1.5],
      [-0.95, 1.75]
    ],
    60 + v
  )
  palm(s, -1.55, 1.7, 1.05, 3 + v)
  for (const m of [-1, 1]) spotlight(s, m * 0.85, 1.85)
  return shine(s, 0, 1.3, 2, '#ffc37a', 1)
})

/** Fasada wykuta w różowej ścianie wąwozu */
export const petra = variants(2, v => {
  const s = new Shape()
  const rock = ['#d08a62', '#c97b57', '#db9b72', '#bf6f50', '#d6936a', '#e0a67d']
  const [face, dark, light] = ['#dd9c74', '#8a4a38', '#edb48a']
  field(s, rect(4.96, 4.96), 0.01, '#dcb184')
  const top = 4.35
  // Dwie ściany wąwozu i tył; między nimi wnęka z fasadą
  cliff(
    s,
    [
      [-2.45, 1.55],
      [-1.75, 1.75],
      [-1.5, 0.5],
      [-1.5, -1],
      [-2.45, -1]
    ],
    0,
    top + 0.35,
    3,
    rock,
    {jag: 0.16, layer: 0.3, lean: 0.1}
  )
  cliff(
    s,
    [
      [1.5, 0.5],
      [1.7, 1.45],
      [2.45, 1.25],
      [2.45, -1],
      [1.5, -1]
    ],
    0,
    top + 0.1,
    4,
    rock,
    {jag: 0.16, layer: 0.3, lean: 0.1}
  )
  cliff(
    s,
    [
      [-2.45, -0.95],
      [2.45, -0.95],
      [2.45, -2.45],
      [-2.45, -2.45]
    ],
    0,
    top + 0.6,
    5,
    rock,
    {jag: 0.14, layer: 0.3, lean: 0.12}
  )
  cliff(
    s,
    [
      [-1.62, 0.5],
      [1.62, 0.5],
      [1.62, -1.05],
      [-1.62, -1.05]
    ],
    4.18,
    top + 0.85,
    6,
    rock,
    {jag: 0.12, layer: 0.28, bottom: dark}
  )
  flood(
    s,
    q => {
      const back = wall(0, -0.35, 0)
      // Dolna kondygnacja: portyk na sześciu kolumnach
      plate(q, back, 0, 0, 3.05, 4, '#c8835e', 0)
      q.box(0, 0, 0.02, 3, 0.1, 0.75, light)
      for (const m of [-1, 1]) q.box(m * 1.19, 0.1, -0.02, 0.6, 1.6, 0.5, face)
      pierced(q, wall(0, -0.05, 0, 0.1), -0.9, 0.9, 1.6, {a: 0, wide: 0.42, spring: 1, rise: 0, kind: 'prosty'}, '#cf8b65', {
        deep: 0.28,
        back: '#4a2722',
        inside: dark
      })
      plate(q, wall(0, -0.05, 0), 0, 1.12, 0.6, 0.07, light, 0.012)
      for (const x of [-1.36, -1.02, -0.36, 0.36, 1.02, 1.36])
        columns(q, [x, 0.27], [x, 0.27], 1, 0.1, 1.55, 0.1, light, {sides: 8, cap: '#f2c39c'})
      for (const m of [-1, 1]) {
        // Jeźdźcy starci przez wiatr
        q.box(m * 0.69, 0.25, 0.02, 0.22, 0.42, 0.1, '#c27a55', {taper: 0.7}).box(m * 0.69, 0.67, 0.02, 0.1, 0.22, 0.08, '#c27a55', {
          taper: 0.6
        })
      }
      q.box(0, 1.65, 0.05, 3.04, 0.16, 0.72, light, {bottom: true}).box(0, 1.81, 0.05, 3.1, 0.06, 0.78, face, {bottom: true})
      q.gable(0, 1.87, 0.15, 1.75, 0.34, 0.54, light)
      q.box(0, 1.87, -0.05, 3, 0.36, 0.5, face)
      // Górna: przerwany naczółek i okrągły tolos z urną
      for (const m of [-1, 1]) {
        q.box(m * 1.12, 2.23, -0.08, 0.72, 1.05, 0.4, '#cf8b65')
        for (const x of [0.84, 1.4]) columns(q, [m * x, 0.14], [m * x, 0.14], 1, 2.23, 0.98, 0.075, light, {sides: 7, cap: '#f2c39c'})
        q.box(m * 1.12, 3.2, 0, 0.84, 0.13, 0.52, light, {bottom: true})
        const [a, b] = [m * 0.72, m * 1.55]
        q.tri(m > 0 ? [a, 3.33, 0.24] : [b, 3.33, 0.24], m > 0 ? [b, 3.33, 0.24] : [a, 3.33, 0.24], [a, 3.68, 0.24], face)
        q.quad(
          ...((m > 0
            ? [
                [b, 3.33, 0.24],
                [b, 3.33, -0.3],
                [a, 3.68, -0.3],
                [a, 3.68, 0.24]
              ]
            : [
                [b, 3.33, -0.3],
                [b, 3.33, 0.24],
                [a, 3.68, 0.24],
                [a, 3.68, -0.3]
              ]) as unknown as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]),
          light
        )
        q.quad(
          ...((m > 0
            ? [
                [a, 3.33, -0.3],
                [a, 3.33, 0.24],
                [a, 3.68, 0.24],
                [a, 3.68, -0.3]
              ]
            : [
                [a, 3.33, 0.24],
                [a, 3.33, -0.3],
                [a, 3.68, -0.3],
                [a, 3.68, 0.24]
              ]) as unknown as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]),
          dark
        )
        niche(q, wall(m * 1.12, 0.12, 0, 2.23), {a: 0, wide: 0.28, spring: 0.5, rise: 0.14}, 0.14, dark)
      }
      q.cylinder(0, 2.23, 0.02, 0.34, 0.98, '#cf8b65', {sides: 10})
      niche(q, wall(0, 0.36, 0, 2.23), {a: 0, wide: 0.24, spring: 0.52, rise: 0.12}, 0.14, dark, 0.012)
      for (const [x, z] of ngon(10, 0.42, 0.3, 0, 0.02)) if (z > -0.1) columns(q, [x, z], [x, z], 1, 2.23, 0.95, 0.06, light, {sides: 6})
      q.cylinder(0, 3.18, 0.02, 0.52, 0.14, light, {sides: 12})
      q.lathe(
        0,
        3.32,
        0.02,
        [
          [0.5, 0],
          [0.3, 0.22],
          [0.1, 0.38],
          [0.08, 0.44],
          [0.17, 0.56],
          [0.15, 0.68],
          [0.05, 0.76],
          [0, 0.8]
        ],
        [face, light, dark, light, '#f2c39c', light, light],
        10
      )
    },
    0.12
  )
  // Wielbłąd do zdjęć czeka przed wejściem
  camel(s, 0.95, 1.35, 2.6, '#7a4fa3')
  if (v) camel(s, -0.6, 1.95, 0.4, '#c0392b')
  for (const [x, z, r] of [
    [-1.95, 2.15, 0.22],
    [2, 1.9, 0.26],
    [1.55, 2.2, 0.14],
    [-1.4, 2.3, 0.12]
  ] as const)
    s.ico(x, r * 0.3, z, r, rock, {jag: 0.2, seed: 5, flat: 0.4})
  tourists(
    s,
    [
      [0.1, 1.3],
      [-0.85, 1.25],
      [0.45, 2],
      [-0.2, 2.2],
      [1.6, 1.75]
    ],
    70 + v
  )
  for (const m of [-1, 1]) lit(s, q => q.box(m * 0.42, 0.012, 0.62, 0.06, 0.09, 0.06, '#ffb45a'), 0.9)
  shine(s, 0, 0.7, 2, '#ff9a4a', 1.2)
  return shine(s, 0, 2, 1.4, '#ffc37a', 0.6)
})

/** Pan Ramzes razy cztery, siedzący przed własnymi drzwiami */
export const abuSimbel = variants(2, v => {
  const s = new Shape()
  const rock = ['#cda56b', '#c0965c', '#d7b27a', '#b98d55']
  field(s, rect(4.96, 4.96), 0.01, SAND)
  cliff(
    s,
    [
      [-2.46, -0.55],
      [2.46, -0.55],
      [2.46, -2.45],
      [-2.46, -2.45]
    ],
    0,
    3.35,
    13,
    rock,
    {jag: 0.18, layer: 0.36, lean: 0.35}
  )
  for (const m of [-1, 1])
    cliff(
      s,
      m > 0
        ? [
            [1.9, 0.35],
            [2.46, 0.6],
            [2.46, -0.6],
            [1.9, -0.6]
          ]
        : [
            [-2.46, 0.7],
            [-1.9, 0.35],
            [-1.9, -0.6],
            [-2.46, -0.6]
          ],
      0,
      2.5,
      15 + m,
      rock,
      {jag: 0.12, layer: 0.34, lean: 0.14}
    )
  flood(
    s,
    q => {
      // Pochyła fasada z fryzem pawianów, które witają słońce
      loft(
        q,
        [
          {y: 0, p: rect(3.95, 0.9, 0, -0.3)},
          {y: 2.62, p: rect(3.55, 0.5, 0, -0.42)}
        ],
        '#d5ae74'
      )
      q.box(0, 2.62, -0.34, 3.68, 0.1, 0.64, '#e2c08a', {bottom: true})
      for (let i = 0; i < 16; i++) {
        const x = -1.66 + i * 0.2213
        q.box(x, 2.72, -0.18, 0.13, 0.2, 0.13, '#c69d62', {taper: 0.62}).box(x, 2.88, -0.14, 0.07, 0.07, 0.08, '#b98d55')
      }
      q.box(0, 0, 0.3, 3.95, 0.24, 1.05, '#d9b47c', {top: '#cba468'})
      for (let i = 0; i < 4; i++) q.box(0, 0, 0.86 + i * 0.09, 0.56, 0.24 - i * 0.06, 0.1, '#e2c08a')
      pierced(q, wall(0, 0.13, 0, 0.24), -0.34, 0.34, 1.35, {a: 0, wide: 0.34, spring: 0.92, rise: 0, kind: 'prosty'}, '#dcb981', {
        deep: 0.3,
        back: '#3a2a20',
        inside: '#8f6c42',
        glow: 0.5
      })
      q.box(0, 1.59, 0.06, 0.8, 0.09, 0.2, '#e2c08a', {bottom: true})
      // Słoneczny Ra nad drzwiami
      q.box(0, 1.74, 0, 0.2, 0.46, 0.16, '#c69d62', {taper: 0.8})
      q.cylinder(0, 2.24, 0, 0.12, 0.06, '#e3b23c', {sides: 8})
      const king = (x: number, whole: boolean): void => {
        const z = 0.34
        const stone = '#d2a96c'
        q.box(x, 0.24, z - 0.1, 0.66, 0.74, 0.6, '#c69d62', {top: '#cba468'})
        for (const m of [-1, 1]) {
          q.box(x + m * 0.13, 0.24, z + 0.32, 0.19, 0.7, 0.2, stone, {taper: 0.92})
          q.box(x + m * 0.13, 0.24, z + 0.45, 0.18, 0.08, 0.16, stone)
          q.box(x + m * 0.13, 0.92, z + 0.12, 0.21, 0.19, 0.62, shade(stone, 1.05), {bottom: true})
        }
        // Drugi od lewej stracił górę w trzęsieniu ziemi i leży ona obok
        if (!whole) {
          q.box(x, 1.08, z - 0.16, 0.46, 0.24, 0.32, '#b98d55', {taper: 0.7})
          q.add(pharaoh('#c69d62', ['#cba468', '#b98d55'], true), x + 0.12, 0.13, z + 0.78, 0.5, 0.36)
          q.box(x - 0.24, 0, z + 0.86, 0.3, 0.22, 0.26, '#c0965c', {taper: 0.8})
          return
        }
        q.box(x, 1.02, z - 0.12, 0.42, 0.62, 0.32, stone, {taper: 1.24, taperZ: 0.95})
        for (const m of [-1, 1]) {
          q.box(x + m * 0.3, 1.04, z - 0.1, 0.14, 0.56, 0.18, shade(stone, 0.95))
          q.box(x + m * 0.24, 1.08, z + 0.1, 0.13, 0.1, 0.44, stone, {bottom: true})
        }
        q.add(pharaoh(stone, ['#d7b27a', '#bd9258'], true), x, 1.74, z - 0.06, 0, 0.5)
        q.lathe(
          x,
          2.18,
          z - 0.1,
          [
            [0.18, 0],
            [0.21, 0.16],
            [0.11, 0.22],
            [0.12, 0.36],
            [0.05, 0.46],
            [0, 0.48]
          ],
          ['#d7b27a', '#cba468', '#dcb981', '#dcb981', '#dcb981'],
          7
        )
      }
      king(-1.5, true)
      king(-0.72, false)
      king(0.72, true)
      king(1.5, true)
    },
    0.11
  )
  for (const [i, [x, z]] of (
    [
      [-2.1, 1.9],
      [2.05, 1.75],
      [2.25, 2.25]
    ] as const
  ).entries())
    palm(s, x, z, 1.05 + i * 0.1, i + 4 + v * 3)
  for (const [x, z, r] of [
    [-1.7, 2.2, 0.12],
    [1.4, 1.95, 0.1],
    [-2.2, 1.3, 0.16]
  ] as const)
    s.ico(x, r * 0.3, z, r, rock, {jag: 0.2, seed: 3, flat: 0.4})
  patch(s, 0, 1.85, 0.7, 1.2, '#d2ad74', 2)
  tourists(
    s,
    [
      [0.15, 1.5],
      [-0.4, 1.95],
      [0.95, 1.6],
      [-1.3, 1.75],
      [0.5, 2.25]
    ],
    80 + v
  )
  for (const x of [-1.5, -0.4, 0.4, 1.5]) spotlight(s, x, 1.32)
  shine(s, -1.1, 1, 1.8, '#ffc37a', 1)
  return shine(s, 1.1, 1, 1.8, '#ffc37a', 1)
})

/** Minaret jak zatemperowany ołówek */
function pencil(s: Shape, x: number, z: number, h: number, r: number, color: string, tip: string, y = 0): void {
  s.box(x, y, z, r * 3, h * 0.14, r * 3, shade(color, 0.96))
  s.lathe(
    x,
    y + h * 0.14,
    z,
    [
      [r * 1.45, 0],
      [r, h * 0.06],
      [r * 0.92, h * 0.42]
    ],
    color,
    9
  )
  for (const k of [0.56, 0.7]) {
    s.lathe(
      x,
      y + h * k,
      z,
      [
        [r * 0.9, 0],
        [r * 1.65, h * 0.03],
        [r * 1.65, h * 0.052],
        [r * 0.8, h * 0.053]
      ],
      shade(color, 1.06),
      9
    )
    s.cylinder(x, y + h * k, z, r * (k < 0.6 ? 0.88 : 0.76), h * 0.15, color, {sides: 9})
  }
  s.lathe(
    x,
    y + h * 0.84,
    z,
    [
      [r * 1.05, 0],
      [r * 0.5, h * 0.09],
      [0, h * 0.16]
    ],
    tip,
    9
  )
  finial(s, x, y + h * 0.985, z, h * 0.05)
}

export const hagia = variants(2, v => {
  const s = new Shape()
  const [pink, warm, lead, stone] = ['#d99a7f', '#e3ab90', '#8f9cab', '#ead9c4']
  paving(s, 0, 0, 5.94, 5.94, 0.85, '#d9cfbd')
  for (const [x, z, w, d] of [
    [-2.2, 2.3, 1.3, 1],
    [2.2, 2.3, 1.3, 1]
  ] as const)
    lawn(s, x, z, w, d)
  const top = 1.75
  flood(
    s,
    q => {
      // Nawy boczne i narteks: niska podstawa z rzędami okien
      q.box(0, 0, -0.3, 4.5, 0.95, 3.7, pink, {top: lead})
      q.box(0, 0.95, -0.3, 4.56, 0.05, 3.76, stone, {bottom: true})
      q.box(0, 0.95, -0.3, 3.7, 0.5, 3, warm, {top: lead})
      for (const m of [-1, 1]) {
        // Wielki łuk z oknami od frontu i od tyłu
        const w = m > 0 ? wall(0, 0.98, 0, 0.95) : wall(0, -1.58, Math.PI, 0.95)
        q.box(0, 0.95, m * 1.28 - 0.3, 2.3, top - 0.35, 0.12, pink)
        niche(q, w, {a: 0, wide: 2.1, spring: 0.25, rise: 1}, 0, stone, 0.128)
        niche(q, w, {a: 0, wide: 1.86, spring: 0.25, rise: 0.88}, 0, warm, 0.134)
        // Przypory jak cztery sejfy
        for (const e of [-1, 1]) {
          q.box(e * 1.42, 0, m * 1.35 - 0.3, 0.5, top + 0.55, 0.85, pink, {top: lead})
          q.gable(e * 1.42, top + 0.55, m * 1.35 - 0.3, 0.56, 0.16, 0.9, lead, {along: 'z', wall: pink})
        }
        // Półkopuły na osi, a pod nimi mniejsze konchy
        q.cylinder(m * 1.28, 0.95, -0.3, 1.05, 0.55, warm, {sides: 14})
        dome(q, m * 1.28, 1.5, -0.3, 1.1, 0.78, lead, 'polowa', 14)
        for (const e of [-1, 1]) {
          q.cylinder(m * 1.9, 0.95, -0.3 + e * 0.85, 0.42, 0.28, pink, {sides: 10})
          dome(q, m * 1.9, 1.23, -0.3 + e * 0.85, 0.45, 0.36, lead, 'polowa', 10)
        }
      }
      q.box(0, 0.95, -0.3, 2.35, top - 0.05, 2.35, pink, {top: lead})
      q.cylinder(0, top + 0.86, -0.3, 1.19, 0.08, stone, {sides: 20})
      q.cylinder(0, top + 0.9, -0.3, 1.08, 0.3, warm, {sides: 20})
      dome(q, 0, top + 1.2, -0.3, 1.13, 0.8, lead, 'polowa', 20)
      finial(q, 0, top + 1.96, -0.3, 0.42)
      // Żebra między oknami bębna
      for (const [x, z] of ngon(20, 1.12, 0, 0, -0.3)) q.box(x, top + 0.9, z, 0.08, 0.32, 0.08, warm, {taper: 0.8})
      for (const [x, z] of [
        [-2.55, 1.85],
        [2.55, 1.85],
        [-2.55, -2.45],
        [2.55, -2.45]
      ] as const)
        pencil(q, x, z, 4.25, 0.15, x < 0 && z > 0 ? '#cf7d62' : '#eadfcd', lead)
    },
    0.1
  )
  const glass = (q: Shape): void => {
    for (const [x, z] of ngon(20, 1.09, Math.PI / 20, 0, -0.3)) {
      const a = Math.atan2(x, z + 0.3)
      niche(q, wall(x, z, a, top + 0.92), {a: 0, wide: 0.17, spring: 0.15, rise: 0.08, n: 4}, 0, '#3f566b', 0.006, 1)
    }
    for (const [w, y] of [
      [wall(0, 0.98, 0, 0.95), 0.12],
      [wall(0, -1.58, Math.PI, 0.95), 0.12]
    ] as const) {
      for (let i = 0; i < 7; i++) niche(q, w, {a: (i - 3) * 0.23, wide: 0.13, spring: y + 0.18, rise: 0.06, n: 4}, y, '#3f566b', 0.14, 1)
      for (let i = 0; i < 5; i++)
        niche(q, w, {a: (i - 2) * 0.23, wide: 0.13, spring: y + 0.5, rise: 0.06, n: 4}, y + 0.34, '#3f566b', 0.14, 1)
    }
    for (const side of [0, 1, 2, 3] as const) {
      const w = wallOf(0, -0.3, 4.5, 3.7, side)
      const n = side % 2 ? 9 : 11
      for (let i = 0; i < n; i++) {
        const a = (i - (n - 1) / 2) * 0.39
        if (side === 0 && Math.abs(a) < 0.3) continue
        niche(q, w, {a, wide: 0.17, spring: 0.62, rise: 0.09, n: 4}, 0.36, '#3f566b', 0.008, i % 3 ? 1 : 0)
      }
    }
  }
  s.as({gloss: 0.6, season: 'czysty'}, glass)
  const door = wall(0, 1.55, 0)
  slab(s, door, 0, 0, 0.9, 0.86, 0.12, stone)
  niche(s, wall(0, 1.67, 0), {a: 0, wide: 0.5, spring: 0.42, rise: 0.24}, 0, '#5a3a2a')
  plate(s, wall(0, 1.67, 0), 0, 0.32, 0.5, 0.03, '#e0ae3a', 0.012)
  // Fontanna do obmyć na placu
  s.cylinder(0, 0, 2.45, 0.42, 0.12, stone, {sides: 10})
  water(s, q => q.cylinder(0, 0.12, 2.45, 0.36, 0.006, '#4fa9c4', {sides: 10}))
  columns(s, [0, 2.45], [0, 2.45], 1, 0.1, 0.32, 0.05, stone)
  for (const [i, x] of [-2.7, -2.2, -1.75, 1.75, 2.2, 2.7].entries()) thuja(s, x, 2.6 - (i % 2) * 0.35, 0.75 + (i % 3) * 0.12, i + v)
  bush(s, -1.75, 2.05, 0.16, 3)
  bush(s, 1.8, 2, 0.17, 5)
  tourists(
    s,
    [
      [-0.75, 2.2],
      [0.8, 2.55],
      [0.3, 1.95],
      [-1.2, 2.7],
      [1.25, 2.1]
    ],
    90 + v
  )
  shine(s, 0, 2, 2.3, '#ffcf96', 0.9)
  shine(s, -2.4, 0, 1.6, '#ffcf96', 0.6)
  return shine(s, 2.4, 0, 1.6, '#ffcf96', 0.6)
})

/** Biel, złote szpice i woda dookoła, w której wszystko odbija się drugi raz */
export const zajid = variants(2, v => {
  const s = new Shape()
  const [white, soft, gold] = ['#f7f6f1', '#e9e9e6', '#e3b23c']
  paving(s, 0, 0, 7.94, 7.94, 0.9, '#efece4')
  for (const m of [-1, 1]) {
    s.box(m * 3.55, 0, 0.2, 0.72, 0.05, 6.6, white)
    water(s, q => field(q, rect(0.6, 6.46, m * 3.55, 0.2), 0.056, '#2f86b4'))
  }
  const cap = (x: number, z: number, r: number, y: number, sides = 9): void => {
    s.cylinder(x, y, z, r * 0.86, r * 0.5, white, {sides})
    dome(s, x, y + r * 0.45, z, r, r * 1.35, white, 'cebula', sides)
    finial(s, x, y + r * 1.72, z, r * 0.7, gold)
  }
  // Biel świeci nocą zimno, jak księżyc: im pełniejszy, tym jaśniej
  s.look({neon: 0.17})
  // Sala modlitwy
  s.box(0, 0, -2.3, 5.4, 1.05, 2.5, white, {top: soft})
  s.box(0, 1.05, -2.3, 5.5, 0.06, 2.6, soft, {bottom: true})
  // Brama do sali: w ścianie zostaje wnęka na wysoki łuk
  s.box(0, 0, -1.1, 1.5, 1.45, 0.18, white)
  for (const m of [-1, 1]) s.box(m * 0.56, 0, -0.935, 0.38, 1.45, 0.17, white)
  s.box(0, 1.24, -0.935, 0.74, 0.21, 0.17, white, {bottom: true})
  for (const [x, r] of [
    [0, 0.98],
    [-1.75, 0.7],
    [1.75, 0.7]
  ] as const) {
    s.cylinder(x, 1.08, -2.3, r * 1.06, r * 0.36, white, {sides: 16})
    dome(s, x, 1.08 + r * 0.34, -2.3, r, r * 1.55, white, 'cebula', 16)
    finial(s, x, 1.08 + r * 1.86, -2.3, r * 0.75, gold)
  }
  for (const x of [-2.4, -1.05, 1.05, 2.4]) for (const z of [-3.25, -1.35]) cap(x, z, 0.23, 1.08)
  // Dziedziniec w krużgankach, a na każdym przęśle mała kopuła
  for (const m of [-1, 1]) s.box(m * 2.42, 0.62, 0.7, 0.6, 0.18, 3.6, white, {bottom: true, top: soft})
  s.box(0, 0.62, 2.52, 5.4, 0.18, 0.6, white, {bottom: true, top: soft})
  for (let i = 0; i < 6; i++) for (const m of [-1, 1]) cap(m * 2.42, -0.72 + i * 0.6, 0.17, 0.8, 6)
  for (let i = 0; i < 7; i++) if (i !== 3) cap(-1.83 + i * 0.61, 2.52, 0.17, 0.8, 6)
  for (const m of [-1, 1]) {
    columns(s, [m * 2.15, -0.95], [m * 2.15, 2.25], 9, 0, 0.62, 0.04, white, {sides: 5, cap: gold})
    columns(s, [m * 2.69, -0.95], [m * 2.69, 2.8], 10, 0, 0.62, 0.04, white, {sides: 5, cap: gold})
  }
  columns(s, [-1.85, 2.25], [1.85, 2.25], 9, 0, 0.62, 0.04, white, {sides: 5, cap: gold})
  columns(s, [-2.4, 2.8], [-0.75, 2.8], 5, 0, 0.62, 0.04, white, {sides: 5, cap: gold})
  columns(s, [0.75, 2.8], [2.4, 2.8], 5, 0, 0.62, 0.04, white, {sides: 5, cap: gold})
  // Brama z trzema kopułami
  s.box(0, 0, 2.6, 1.3, 1.02, 0.72, white, {top: soft})
  cap(0, 2.6, 0.36, 1.02, 12)
  // Minarety: kwadrat, ośmiokąt, walec i złota latarnia
  for (const [x, z] of [
    [-2.95, 3.05],
    [2.95, 3.05],
    [-2.95, -1.25],
    [2.95, -1.25]
  ] as const) {
    s.box(x, 0, z, 0.36, 1.5, 0.36, white)
    s.box(x, 1.5, z, 0.48, 0.07, 0.48, soft, {bottom: true})
    s.cylinder(x, 1.57, z, 0.17, 1.15, white, {sides: 8})
    s.cylinder(x, 2.72, z, 0.25, 0.06, soft, {sides: 8})
    s.lathe(
      x,
      2.7,
      z,
      [
        [0.16, 0],
        [0.25, 0.02]
      ],
      soft,
      8
    )
    s.cylinder(x, 2.78, z, 0.115, 0.85, white, {sides: 8})
    s.cylinder(x, 3.63, z, 0.18, 0.05, soft, {sides: 8})
    columns(s, [x, z], [x, z], 1, 3.68, 0.3, 0.07, white)
    dome(s, x, 3.95, z, 0.13, 0.22, gold, 'cebula', 7)
    finial(s, x, 4.15, z, 0.36, gold)
  }
  s.look()
  s.as({gloss: 0.5, season: 'czysty'}, q => {
    pierced(q, wall(0, -0.84, 0), -0.75, 0.75, 1.45, {a: 0, wide: 0.7, spring: 0.72, rise: 0.48, kind: 'ostry'}, white, {
      deep: 0.16,
      back: '#3f6f8a',
      inside: gold,
      glow: 1
    })
    niche(q, wall(0, 2.965, 0), {a: 0, wide: 0.56, spring: 0.45, rise: 0.36, kind: 'ostry'}, 0, '#3f6f8a', 0.006, 1)
    for (const m of [-1, 1])
      for (let i = 0; i < 4; i++)
        niche(
          q,
          wall(0, -1.05, 0),
          {a: m * (1.02 + i * 0.42), wide: 0.2, spring: 0.62, rise: 0.2, kind: 'ostry', n: 4},
          0.14,
          '#3f6f8a',
          0.008,
          1
        )
    for (const m of [-1, 1])
      for (let i = 0; i < 5; i++)
        niche(
          q,
          wall(m * 2.7, -2.3, (m * Math.PI) / 2),
          {a: (i - 2) * 0.46, wide: 0.2, spring: 0.62, rise: 0.2, kind: 'ostry', n: 4},
          0.14,
          '#3f6f8a',
          0.008,
          1
        )
    for (const [x, z] of ngon(14, 1.05, 0.11, 0, -2.3)) q.box(x, 1.14, z, 0.09, 0.2, 0.09, '#5a93ad', {glow: 1})
  })
  // Marmurowy dywan: dwa pnącza wyrastają spod bramy i rozchodzą się po dziedzińcu
  patch(s, 0, 0.7, 4.1, 3, '#fbfaf6', 2)
  s.as({season: 'odsniezany'}, q => {
    for (const m of [-1, 1]) {
      const at = (t: number): Pt => [m * (0.2 + 1.3 * t + 0.3 * Math.sin(t * 8)), 2.05 - 2.5 * t + 0.25 * Math.sin(t * 5 + v)]
      for (let i = 0; i < 14; i++) {
        const [[x0, z0], [x1, z1]] = [at(i / 14), at((i + 1) / 14)]
        const l = Math.hypot(x1 - x0, z1 - z0) / 0.022
        const [nx, nz] = [(z1 - z0) / l, (x0 - x1) / l]
        q.quad([x0 - nx, 0.02, z0 - nz], [x1 - nx, 0.02, z1 - nz], [x1 + nx, 0.02, z1 + nz], [x0 + nx, 0.02, z0 + nz], '#5f8f5a')
      }
      for (const [i, k] of [0.12, 0.36, 0.6, 0.98].entries()) {
        const [x, z] = at(k)
        const r = 0.2 + (i % 2) * 0.07
        const p = (a: number, far: number): Vec => [x + Math.cos(a) * far, 0.024, z - Math.sin(a) * far]
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * Math.PI * 2 + i
          q.quad(p(0, 0), p(a - 0.4, r * 0.6), p(a, r), p(a + 0.4, r * 0.6), ['#c25b6b', '#6f7fc0', '#d99a3f'][(i + (m > 0 ? v : 0)) % 3]!)
        }
      }
    }
  })
  for (const [i, x] of [-1.9, -1.2, 1.2, 1.9].entries()) palm(s, x, 3.6, 0.85 + (i % 2) * 0.12, i + v)
  tourists(
    s,
    [
      [-0.3, 3.4],
      [0.45, 3.65],
      [0.6, 1.4],
      [-0.9, 0.6]
    ],
    100 + v
  )
  shine(s, 0, 0.8, 2.6, '#cfe2ff', 0.9)
  shine(s, 0, 3.4, 1.8, '#ffe0b0', 0.6)
  return shine(s, 0, -1, 2.6, '#cfe2ff', 0.6)
})

/** Trzy piętra światła: kwadrat, ośmiokąt, walec, a na czubku ogień i posąg */
export const faros = variants(2, v => {
  const s = new Shape()
  const [stone, warm, dark] = ['#e6d8bb', '#d8c7a4', '#b7a582']
  water(s, q => field(q, rect(3.96, 3.96), 0.03, '#2f8fb3'))
  cliff(
    s,
    [
      [-1.75, 1.2],
      [-0.8, 1.72],
      [0.9, 1.7],
      [1.75, 0.9],
      [1.72, -1],
      [0.8, -1.74],
      [-1, -1.7],
      [-1.76, -0.8]
    ],
    0,
    0.26,
    4,
    ['#a5927a', '#8f7e69'],
    {jag: 0.2, layer: 0.26, step: 0.55, top: '#b8a68a'}
  )
  flood(
    s,
    q => {
      q.box(0, 0.26, 0, 2.5, 0.42, 2.5, warm, {top: stone})
      for (const m of [-1, 1]) {
        merlons(q, [-1.2, m * 1.2], [1.2, m * 1.2], 0.68, 9, stone, 0.1)
        merlons(q, [m * 1.2, -1.2], [m * 1.2, 1.2], 0.68, 9, stone, 0.1)
      }
      loft(
        q,
        [
          {y: 0.68, p: rect(1.55, 1.55)},
          {y: 3.45, p: rect(1.18, 1.18)}
        ],
        (_, i) => shade(stone, 0.97 + i * 0.015)
      )
      q.box(0, 3.45, 0, 1.38, 0.12, 1.38, warm, {bottom: true, taper: 1.04})
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ] as const) {
        // Trytony na narożnikach dmą w muszle
        q.box(a * 0.6, 3.57, b * 0.6, 0.14, 0.26, 0.14, '#7fa08c', {taper: 0.5}).box(a * 0.66, 3.77, b * 0.66, 0.09, 0.09, 0.09, '#7fa08c')
      }
      loft(
        q,
        [
          {y: 3.57, p: ngon(8, 0.52, Math.PI / 8)},
          {y: 4.95, p: ngon(8, 0.42, Math.PI / 8)}
        ],
        (_, i) => shade(stone, 0.96 + (i % 3) * 0.025)
      )
      q.cylinder(0, 4.95, 0, 0.5, 0.09, warm, {sides: 8, turn: Math.PI / 8})
      q.cylinder(0, 5.04, 0, 0.3, 0.55, stone, {sides: 10, r2: 0.27})
      q.cylinder(0, 5.59, 0, 0.36, 0.06, warm, {sides: 10})
      columns(q, [-0.22, 0], [0.22, 0], 2, 5.65, 0.42, 0.035, stone)
      columns(q, [0, -0.22], [0, 0.22], 2, 5.65, 0.42, 0.035, stone)
      q.lathe(
        0,
        6.07,
        0,
        [
          [0, 0],
          [0.33, 0],
          [0.3, 0.05],
          [0.12, 0.2],
          [0, 0.22]
        ],
        ['#9b8a6b', dark, '#8f9c8a', '#8f9c8a'],
        10
      )
      // Posejdon z trójzębem, który z dołu wygląda jak widelec
      q.box(0, 6.28, 0, 0.11, 0.3, 0.09, '#d9a93a', {taper: 0.7}).box(0, 6.58, 0, 0.08, 0.09, 0.08, '#d9a93a')
      stick(q, [0.09, 6.3, 0.02], [0.12, 6.78, 0.02], 0.012, '#d9a93a')
      q.box(0.12, 6.72, 0.02, 0.1, 0.02, 0.02, '#d9a93a')
        .box(0.075, 6.74, 0.02, 0.015, 0.07, 0.015, '#d9a93a')
        .box(0.165, 6.74, 0.02, 0.015, 0.07, 0.015, '#d9a93a')
    },
    0.12
  )
  lit(s, q => q.ico(0, 5.83, 0, 0.17, ['#ffb53a', '#ff8a2a', '#ffe08a'], {jag: 0.25, seed: 2}), 1)
  for (const side of [0, 1, 2, 3] as const)
    for (let k = 0; k < 6; k++) {
      const out = 0.775 - (k + 0.6) * 0.031 - 0.01
      const w = wall([0, 1, 0, -1][side]! * out, [1, 0, -1, 0][side]! * out, (side * Math.PI) / 2)
      for (const a of k % 2 ? [-0.32, 0.32] : [0])
        s.as({season: 'czysty'}, q => plate(q, w, a, 0.95 + k * 0.42, 0.11, 0.2, '#4b4136', 0.012, k % 3 ? 1 : 0.6))
    }
  niche(s, wall(0, 1.25, 0, 0.26), {a: 0, wide: 0.36, spring: 0.2, rise: 0.14}, 0, '#5a4632', 0.01, 0.5)
  // Rampa, po której muły wożą drewno do ognia
  s.quad([-0.3, 0.26, 1.65], [0.3, 0.26, 1.65], [0.3, 0.3, 1.25], [-0.3, 0.3, 1.25], warm)
  // Statek kupiecki pod żaglem
  s.box(-1.35, 0.03, 1.72, 0.5, 0.1, 0.16, '#8a5a33', {taper: 1.2}).box(-1.35, 0.12, 1.72, 0.02, 0.5, 0.02, '#6f4a2c')
  s.quad([-1.55, 0.24, 1.74], [-1.15, 0.24, 1.74], [-1.18, 0.55, 1.74], [-1.52, 0.55, 1.74], '#f2e2c0').quad(
    [-1.15, 0.24, 1.735],
    [-1.55, 0.24, 1.735],
    [-1.52, 0.55, 1.735],
    [-1.18, 0.55, 1.735],
    '#d9c6a0'
  )
  palm(s, 1.4, 1, 0.8, 4 + v, 0.24)
  palm(s, -1.45, 0.75, 0.7, 9 + v, 0.24)
  tourists(
    s,
    [
      [0.55, 1.45],
      [-0.6, 1.4],
      [1.45, -0.3]
    ],
    110 + v,
    0.27
  )
  shine(s, 0, 0, 3, '#ffb45a', 1.2)
  return shine(s, 0, 1.3, 1.6, '#ffc37a', 0.6)
})
