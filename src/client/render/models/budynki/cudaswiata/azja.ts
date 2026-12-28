import {Shape, shade, type Vec} from '../../../kit.ts'
import {bench, bush, hedge, lawn, patch, paving, plate, shine, slab, tree, wall, wallOf} from '../../miasto/klocki.ts'
import {beam, stick, variants} from '../../tools.ts'
import {
  columns,
  cut,
  dome,
  field,
  finial,
  flap,
  flood,
  gate,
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
  swoop,
  tourists,
  water
} from './klocki.ts'

// Azja poza wieżowcami: świątynie, zamki, mury i jedna plująca rybka

const VERMILION = '#d8472e'
const TILE = '#e0a02c'

/** Kamienna latarnia ogrodowa */
function toro(s: Shape, x: number, z: number, h = 0.42, y = 0): void {
  s.cylinder(x, y, z, 0.075, h * 0.12, '#9a958c', {sides: 6})
  s.cylinder(x, y + h * 0.12, z, 0.035, h * 0.42, '#a8a399', {sides: 6})
  s.cylinder(x, y + h * 0.54, z, 0.07, h * 0.08, '#9a958c', {sides: 6})
  s.box(x, y + h * 0.62, z, 0.09, h * 0.18, 0.09, '#ffd890', {glow: 1})
  s.lathe(
    x,
    y + h * 0.8,
    z,
    [
      [0, 0],
      [0.11, 0],
      [0.03, h * 0.13],
      [0, h * 0.2]
    ],
    ['#7f7a72', '#a8a399', '#a8a399'],
    6
  )
}

/** Czerwony lampion */
const lantern = (s: Shape, x: number, y: number, z: number, r = 0.05): Shape =>
  lit(
    s,
    q =>
      q.lathe(
        x,
        y,
        z,
        [
          [r * 0.4, 0],
          [r, r * 0.6],
          [r, r * 1.3],
          [r * 0.4, r * 1.9]
        ],
        '#ff5a3a',
        6
      ),
    0.75
  )

/** Biel, cebula i cztery ołówki, a przed nimi woda, w której stoi to samo do góry nogami */
export const tadz = variants(2, v => {
  const s = new Shape()
  const [white, soft, vein, sand] = ['#f8f5ee', '#ebe6dc', '#cfc6b8', '#c9714f']
  lawn(s, 0, 0, 7.94, 7.94, '#86b550')
  // Czerwony piaskowiec tarasu i biały marmur cokołu
  s.box(0, 0, -1.75, 7.4, 0.12, 4.1, sand, {top: '#d68562'})
  const cz = -1.75
  flood(
    s,
    q => {
      q.box(0, 0.12, cz, 4.3, 0.26, 3.9, soft, {top: white})
      for (let i = 0; i < 18; i++)
        for (const m of [-1, 1])
          niche(
            q,
            wallOf(0, cz, 4.3, 3.9, m > 0 ? 0 : 2, 0.12),
            {a: -2 + i * 0.235, wide: 0.13, spring: 0.12, rise: 0.06, kind: 'ostry', n: 4},
            0.03,
            vein,
            0.006
          )
      const y = 0.38
      const [w, c, h] = [2.62, 0.5, 1.18]
      // Bryła ze ściętymi narożnikami: na każdej dużej ścianie iwan, a po bokach po dwa piętra wnęk
      const body = cut(w, w, c, 0, cz)
      q.prism(body, y + h, 0.02, white)
      for (const side of [0, 1, 2, 3] as const) {
        const f = wallOf(0, cz, w, w, side, y)
        const half = w / 2 - c
        // Wysoka rama portalu z głęboką niszą
        const [pw, ph] = [0.92, h + 0.24]
        for (const m of [-1, 1]) plate(q, f, m * (half / 2 + pw / 4), 0, half - pw / 2, h, white, 0)
        const front = {...f, x: f.x + f.ox * 0.06, z: f.z + f.oz * 0.06}
        pierced(q, front, -pw / 2, pw / 2, ph, {a: 0, wide: 0.62, spring: 0.6, rise: 0.42, kind: 'ostry', n: 10}, white, {
          deep: 0.32,
          inside: soft,
          back: '#b9ae9f'
        })
        for (const m of [-1, 1]) {
          slab(q, f, m * (pw / 2 - 0.012), 0, 0.024, ph + 0.12, 0.085, soft)
          const p = f
          const at: Vec = [p.x + p.rx * m * (pw / 2) + p.ox * 0.07, y + ph + 0.1, p.z + p.rz * m * (pw / 2) + p.oz * 0.07]
          q.lathe(
            ...at,
            [
              [0.03, 0],
              [0.04, 0.04],
              [0, 0.12]
            ],
            white,
            5
          )
          for (const [yy, hh] of [
            [0.1, 0.3],
            [0.62, 0.3]
          ] as const) {
            plate(q, f, m * (half - 0.17), yy - 0.03, 0.29, hh + 0.2, soft, 0.006)
            niche(q, f, {a: m * (half - 0.17), wide: 0.2, spring: yy + hh * 0.55, rise: 0.14, kind: 'ostry', n: 6}, yy, '#a89d8f', 0.012)
          }
        }
        slab(q, front, 0, ph, pw, 0.03, 0.02, soft, {from: -0.18})
        // Kaligrafia dookoła łuku
        for (const m of [-1, 1]) plate(q, front, m * 0.385, 0.05, 0.05, ph - 0.12, vein, 0.006)
        plate(q, front, 0, ph - 0.1, 0.82, 0.05, vein, 0.006)
        niche(
          q,
          {...front, x: front.x - front.ox * 0.315, z: front.z - front.oz * 0.315},
          {a: 0, wide: 0.3, spring: 0.28, rise: 0.2, kind: 'ostry', n: 6},
          0,
          '#5b5148',
          0.006,
          0.4
        )
        // Ścięty narożnik
        const k = side * (Math.PI / 2) + Math.PI / 4
        const r = (w - c) / 2
        const g = wall(Math.sin(k) * r * Math.SQRT2, cz + Math.cos(k) * r * Math.SQRT2, k, y)
        plate(q, g, 0, 0, c * Math.SQRT2, h, soft, 0)
        for (const [yy, hh] of [
          [0.1, 0.3],
          [0.62, 0.3]
        ] as const)
          niche(q, g, {a: 0, wide: 0.34, spring: yy + hh * 0.55, rise: 0.17, kind: 'ostry', n: 6}, yy, '#a89d8f', 0.008)
      }
      q.prism(cut(w + 0.05, w + 0.05, c, 0, cz), y + h, 0.05, soft, {top: white})
      // Kopuła na bębnie z czterema altankami dookoła
      q.cylinder(0, y + h, cz, 0.68, 0.34, white, {sides: 20})
      q.cylinder(0, y + h + 0.3, cz, 0.72, 0.05, vein, {sides: 20})
      dome(q, 0, y + h + 0.34, cz, 0.76, 1.22, white, 'cebula', 20)
      q.lathe(
        0,
        y + h + 1.42,
        cz,
        [
          [0.2, 0],
          [0.12, 0.08],
          [0.03, 0.15]
        ],
        vein,
        8
      )
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ] as const) {
        const [x, z] = [a * 0.86, cz + b * 0.86]
        q.cylinder(x, y + h, z, 0.27, 0.05, soft, {sides: 8})
        for (const [px, pz] of ngon(8, 0.23, 0.39, x, z)) q.box(px, y + h + 0.05, pz, 0.035, 0.3, 0.035, white)
        q.cylinder(x, y + h + 0.35, z, 0.31, 0.03, soft, {sides: 8})
        q.lathe(
          x,
          y + h + 0.35,
          z,
          [
            [0, 0],
            [0.31, 0]
          ],
          vein,
          8
        )
        dome(q, x, y + h + 0.38, z, 0.25, 0.36, white, 'cebula', 9)
        // Minarety stoją odrobinę odchylone od grobowca, na wszelki wypadek
        const [mx, mz] = [a * 1.95, cz + b * 1.75]
        const out = 0.03
        for (const [k, r] of [
          [0, 0.155],
          [1, 0.135],
          [2, 0.115]
        ] as const) {
          const y0 = y + k * 0.72
          q.lathe(
            mx + a * out * k * 0.4,
            y0,
            mz + b * out * k * 0.4,
            [
              [r, 0],
              [r * 0.88, 0.67]
            ],
            k % 2 ? soft : white,
            10
          )
          q.lathe(
            mx + a * out * k * 0.4,
            y0 + 0.63,
            mz + b * out * k * 0.4,
            [
              [r * 0.88, 0],
              [r * 1.5, 0.05],
              [r * 1.5, 0.09],
              [r * 0.7, 0.092]
            ],
            vein,
            10
          )
        }
        columns(q, [mx + a * 0.03 - 0.06, mz + b * 0.03], [mx + a * 0.03 + 0.06, mz + b * 0.03], 2, y + 2.16, 0.17, 0.025, white, {
          sides: 4
        })
        dome(q, mx + a * 0.03, y + 2.32, mz + b * 0.03, 0.11, 0.17, white, 'cebula', 8)
        finial(q, mx + a * 0.03, y + 2.46, mz + b * 0.03, 0.13)
      }
    },
    0.13
  )
  finial(s, 0, 0.38 + 1.18 + 1.52, cz, 0.62)
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    finial(s, a * 0.86, 2.27, cz + b * 0.86, 0.22)
  // Schody na cokół
  for (let i = 0; i < 3; i++) s.box(0, 0.12, 0.24 + i * 0.07, 0.6, 0.2 - i * 0.065, 0.08, white)
  // Kanał z fontannami, ścieżki i cyprysy
  for (const x of [-0.95, 0.95]) patch(s, x, 2.15, 0.42, 3.4, '#d9a184', 1)
  patch(s, 0, 2.15, 6.6, 0.5, '#d9a184', 1)
  s.box(0, 0, 2.15, 1.02, 0.05, 3.3, soft)
  water(s, q => field(q, rect(0.86, 3.14, 0, 2.15), 0.057, '#3f97b8'))
  s.box(0, 0, 2.15, 1.5, 0.08, 1, white, {top: soft})
  water(s, q => field(q, rect(1.3, 0.8, 0, 2.15), 0.087, '#4aa6c4'))
  s.as({neon: 0.25, season: 'czysty'}, q => {
    for (const z of [0.85, 1.25, 3.05, 3.45])
      q.lathe(
        0,
        0.05,
        z,
        [
          [0.02, 0],
          [0.015, 0.2],
          [0.045, 0.3],
          [0, 0.34]
        ],
        '#eefaff',
        4
      )
  })
  for (const m of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 0.72 + i * 0.48
      if (Math.abs(z - 2.15) < 0.3) continue
      s.as({season: 'igly', sway: 0.1}, q =>
        q.lathe(
          m * 1.35,
          0,
          z,
          [
            [0.05, 0],
            [0.12, 0.14],
            [0.09, 0.42],
            [0, 0.66]
          ],
          ['#2f5f3a', '#3a7046', '#467f4c'],
          7,
          i
        )
      )
    }
    for (const z of [1.15, 3.1]) {
      hedge(s, m * 1.75, z - 0.55, m * 3.3, z - 0.55, 0.12)
      hedge(s, m * 1.75, z + 0.55, m * 3.3, z + 0.55, 0.12)
      tree(s, m * 2.5, z, 0.95 + ((v + z) % 2) * 0.12, 3 + v + Math.round(z), 'owoc')
    }
    // Meczet i jego bliźniak dla symetrii
    s.box(m * 3.12, 0.12, cz, 0.85, 0.72, 1.7, sand, {top: soft})
    niche(
      s,
      wallOf(m * 3.12, cz, 0.85, 1.7, m > 0 ? 3 : 1, 0.12),
      {a: 0, wide: 0.44, spring: 0.36, rise: 0.22, kind: 'ostry'},
      0,
      '#7d3f2c',
      0.01
    )
    for (const e of [-1, 0, 1]) dome(s, m * 3.12, 0.84, cz + e * 0.52, e ? 0.2 : 0.27, e ? 0.3 : 0.4, white, 'cebula', 9)
  }
  tourists(
    s,
    [
      [-0.95, 1.4],
      [0.95, 2.9],
      [0.2, 0.52],
      [-0.95, 3.4],
      [1.9, 2.15]
    ],
    130 + v
  )
  bench(s, -1.6, 2.15, Math.PI / 2)
  shine(s, 0, cz, 3.2, '#e6ecff', 0.9)
  return shine(s, 0, 2.2, 2, '#bfe0ff', 0.5)
})

/** Kawałek muru z bramą: następny kawałek dostawia się do boku i mur biegnie dalej */
export const mur = variants(2, v => {
  const s = new Shape()
  const [brick, light, top, dark] = ['#b3a48c', '#c4b59b', '#cbbda4', '#8f8270']
  flood(
    s,
    q => {
      for (const m of [-1, 1]) {
        // Kamienny cokół węższy ku górze, na nim cegła i chodnik ze schodkami
        const x = m * 2.4
        loft(
          q,
          [
            {y: 0, p: rect(2.2, 0.98, x, 0)},
            {y: 0.42, p: rect(2.2, 0.9, x, 0)}
          ],
          (_, i) => shade(dark, 1.04 + i * 0.03)
        )
        loft(
          q,
          [
            {y: 0.42, p: rect(2.2, 0.88, x, 0)},
            {y: 1.14, p: rect(2.2, 0.78, x, 0)}
          ],
          (_, i) => shade(brick, 0.97 + i * 0.02),
          top
        )
        for (let i = 0; i < 4; i++) q.box(m * (1.42 + i * 0.09), 1.14, 0, 0.09, 0.2 - i * 0.05, 0.6, light)
        for (const e of [-1, 1]) {
          q.box(x, 1.14, e * 0.36, 2.2, 0.11, 0.07, brick, {top: light})
          merlons(q, [x - 1.1, e * 0.36], [x + 1.1, e * 0.36], 1.25, 8, light, 0.12, 0.07)
          for (let i = 0; i < 4; i++)
            plate(q, e > 0 ? wall(x, 0.4, 0) : wall(x, -0.4, Math.PI), -0.8 + i * 0.53, 0.92, 0.07, 0.09, '#5b5145', 0.012)
          for (let i = 0; i < 7; i++)
            plate(
              q,
              e > 0 ? wall(x, 0.475, 0) : wall(x, -0.475, Math.PI),
              -0.9 + i * 0.3 + (i % 2) * 0.04,
              0.08 + (i % 3) * 0.1,
              0.22,
              0.09,
              shade(dark, 0.9 + (i % 3) * 0.09),
              0.012
            )
        }
      }
      const h = 2.05
      gate(q, 0, 0, 2.7, 2.5, h, {a: 0, wide: 0.98, spring: 1.16, rise: 0.42, n: 10}, brick, {inside: '#857865', top})
      for (const [z, turn] of [
        [1.25, 0],
        [-1.25, Math.PI]
      ] as const) {
        const f = wall(0, z, turn)
        // Obramienie łuku z ciosów
        for (let i = 0; i < 9; i++) {
          const [a0, a1] = [Math.PI * (1 - i / 9), Math.PI * (1 - (i + 1) / 9)]
          const p = (a: number, r: number): Vec => [f.x + f.rx * Math.cos(a) * r, 1.16 + Math.sin(a) * r * 0.86, z + f.oz * 0.02]
          q.quad(p(a1, 0.5), p(a0, 0.5), p(a0, 0.63), p(a1, 0.63), i % 2 ? light : top)
        }
        for (const m of [-1, 1]) {
          plate(q, f, m * 0.555, 0, 0.12, 1.16, light, 0.02)
          plate(q, f, m * 1, 1.35, 0.13, 0.2, '#5b5145', 0.012, 0.8)
          slab(q, f, m * 0.96, 0, 0.78, 0.4, 0.05, dark)
        }
        slab(q, f, 0, 1.76, 0.86, 0.2, 0.035, '#6b2f26')
        for (const a of [-0.24, 0, 0.24]) plate(q, f, a, 1.8, 0.13, 0.12, '#e3b23c', 0.042)
        q.box(0, h, z * 0.95, 2.7, 0.1, 0.09, brick, {top: light})
        merlons(q, [-1.35, z * 0.95], [1.35, z * 0.95], h + 0.1, 9, light, 0.13, 0.08)
      }
      for (const m of [-1, 1]) {
        q.box(m * 1.3, h, 0, 0.09, 0.1, 2.4, brick, {top: light})
        merlons(q, [m * 1.3, -1.1], [m * 1.3, 1.1], h + 0.1, 7, light, 0.13, 0.08)
        niche(q, wall(m * 1.35, 0, (m * Math.PI) / 2, 1.14), {a: 0, wide: 0.3, spring: 0.36, rise: 0.14}, 0, '#4b4238', 0.01)
      }
      // Strażnica: czerwone słupy pod dwoma dachami
      q.box(0, h, 0, 1.7, 0.08, 1.5, light)
      q.box(0, h + 0.08, 0, 1.2, 0.52, 1, '#a63c2b')
      for (const z of [-0.68, 0.68]) columns(q, [-0.78, z], [0.78, z], 5, h + 0.08, 0.5, 0.035, VERMILION)
      for (const x of [-0.78, 0.78]) columns(q, [x, -0.3], [x, 0.3], 2, h + 0.08, 0.5, 0.035, VERMILION)
      q.box(0, h + 0.54, 0, 1.68, 0.07, 1.48, '#2f6f6a', {bottom: true})
      swoop(q, 0, h + 0.6, 0, 1.56, 1.36, 0.42, '#6f7f78', {
        over: 0.17,
        lift: 0.13,
        flat: 0.5,
        ridge: 0.6,
        crest: '#56635d',
        rim: '#a63c2b'
      })
      q.box(0, h + 0.72, 0, 0.98, 0.34, 0.76, '#a63c2b')
      swoop(q, 0, h + 1.04, 0, 0.98, 0.76, 0.46, '#6f7f78', {over: 0.17, lift: 0.13, ridge: 0.62, crest: '#56635d', rim: '#a63c2b'})
    },
    0.09
  )
  for (const z of [0.51, -0.51])
    for (const x of [-0.36, 0, 0.36]) plate(s, z > 0 ? wall(0, z, 0) : wall(0, z, Math.PI), x, 2.22, 0.2, 0.28, '#ffcf7a', 0.01, 1)
  for (const m of [-1, 1]) for (const z of [-1, 1]) lantern(s, m * 0.88, 2.42, z * 0.72, 0.05)
  for (const m of [-1, 1]) {
    const [x, y] = [m * 3.1, 1.14]
    stick(s, [x, y, -0.36], [x, y + 0.75, -0.36], 0.014, '#6f4a2c')
    s.as({sway: 0.45, season: 'czysty'}, q =>
      flap(
        q,
        [
          [x, y + 0.72, -0.36],
          [x + 0.32, y + 0.62, -0.33],
          [x, y + 0.46, -0.36]
        ],
        v ? '#e3b23c' : '#d8472e'
      )
    )
  }
  tourists(
    s,
    [
      [-2.1, 0.05],
      [2.45, -0.1],
      [2.75, 0.12]
    ],
    140 + v,
    1.14
  )
  shine(s, 0, 0, 2, '#ffb765', 0.8)
  return shine(s, 0, 1.2, 1.4, '#ffb765', 0.8)
})

/** Hala na marmurowym tarasie; `eaves` 2 to podwójny dach dla kogoś bardzo ważnego */
function hall(s: Shape, x: number, y: number, z: number, w: number, d: number, h: number, eaves: 1 | 2, n: number, turn = 0): void {
  const q = new Shape()
  q.box(0, 0, 0, w, h, d, '#a93a2c')
  columns(q, [-w / 2, d / 2 + 0.07], [w / 2, d / 2 + 0.07], n + 1, 0, h, 0.032, '#c94632', {sides: 4})
  for (const side of eaves > 1 ? ([0, 2] as const) : ([0] as const))
    for (let i = 0; i < n; i++) {
      const f = wallOf(0, 0, w, d, side)
      const a = ((i + 0.5) / n - 0.5) * w
      plate(q, f, a, 0, (w / n) * 0.66, h * 0.72, '#7c2d22', 0.008)
      plate(q, f, a, h * 0.16, (w / n) * 0.52, h * 0.5, '#f0b45c', 0.014, side || i % 3 === 1 ? 1 : 0.8)
    }
  q.box(0, h - 0.07, 0, w + 0.16, 0.09, d + 0.16, '#2f7f76', {bottom: true, top: '#2f7f76'})
  if (eaves === 1)
    swoop(q, 0, h, 0, w, d, d * 0.42, TILE, {
      over: 0.17,
      lift: 0.12,
      ridge: w * 0.68,
      steps: 2,
      rim: '#2f6f5a',
      under: '#7c2d22',
      crest: '#c98a1e'
    })
  else {
    swoop(q, 0, h, 0, w, d, d * 0.5, TILE, {
      over: 0.2,
      lift: 0.14,
      ridge: w * 0.6,
      flat: 0.42,
      rim: '#2f6f5a',
      under: '#7c2d22',
      crest: '#c98a1e'
    })
    const y2 = h + d * 0.5 * 0.42 ** 1.45
    q.box(0, y2, 0, w * 0.8, 0.24, d * 0.7, '#a93a2c')
    q.box(0, y2 + 0.17, 0, w * 0.82, 0.08, d * 0.74, '#2f7f76', {bottom: true})
    swoop(q, 0, y2 + 0.24, 0, w * 0.8, d * 0.7, d * 0.42, TILE, {
      over: 0.2,
      lift: 0.14,
      ridge: w * 0.6,
      rim: '#2f6f5a',
      under: '#7c2d22',
      crest: '#c98a1e'
    })
  }
  s.add(q, x, y, z, turn)
}

/** Balustrada z białego marmuru dookoła tarasu, z przerwą na schody od frontu */
function terrace(s: Shape, x: number, y: number, z: number, w: number, d: number, h: number, gap: number): void {
  const white = '#f3efe6'
  s.box(x, y, z, w, h, d, white, {top: '#e2dccf'})
  const [hw, hd] = [w / 2 - 0.03, d / 2 - 0.03]
  for (const [a, b] of [
    [
      [-hw, hd],
      [-gap, hd]
    ],
    [
      [gap, hd],
      [hw, hd]
    ],
    [
      [-hw, -hd],
      [hw, -hd]
    ],
    [
      [-hw, -hd],
      [-hw, hd]
    ],
    [
      [hw, -hd],
      [hw, hd]
    ]
  ] as const) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const alongX = a[1] === b[1]
    s.box(x + (a[0] + b[0]) / 2, y + h, z + (a[1] + b[1]) / 2, alongX ? l : 0.025, 0.07, alongX ? 0.025 : l, white)
    const n = Math.max(2, Math.round(l / 0.6))
    for (let i = 0; i <= n; i++)
      s.box(x + a[0] + ((b[0] - a[0]) * i) / n, y + h, z + a[1] + ((b[1] - a[1]) * i) / n, 0.045, 0.12, 0.045, white, {taper: 0.7})
  }
}

/** Czerwone mury, żółte dachy i jedna droga w poprzek dziedzińca, na którą zakaz nie działa */
export const zakazane = variants(2, v => {
  const s = new Shape()
  const [red, yellow] = ['#b6432f', TILE]
  for (const [z, d] of [
    [-1.5, 5.94],
    [3.5, 1.94]
  ] as const)
    paving(s, 0, z, 8.94, d, 0.85, '#d6cbb7')
  patch(s, 0, 2, 8.94, 1.08, '#c9bca5', 0)
  flood(
    s,
    q => {
      const wallRun = (x: number, z: number, w: number, d: number): void => {
        q.box(x, 0, z, w, 0.62, d, red)
        const alongX = w > d
        q.gable(x, 0.62, z, alongX ? w : w + 0.12, 0.13, alongX ? d + 0.12 : d, yellow, {along: alongX ? 'x' : 'z'})
      }
      wallRun(0, -4.28, 8.4, 0.2)
      for (const m of [-1, 1]) {
        wallRun(m * 4.28, -1.55, 0.2, 5.3)
        wallRun(m * 4.28, 3.4, 0.2, 1.55)
        wallRun(m * 2.95, 4.2, 2.5, 0.2)
        // Brama na wylot w bocznym murze: tędy jeździ pociąg
        gate(q, m * 4.2, 2, 1.9, 0.42, 1.72, {a: 0, wide: 1, spring: 1.16, rise: 0.36, n: 8}, red, {axis: 1, top: yellow})
        const roof = new Shape()
        roof.box(0, 0, 0, 1.6, 0.22, 0.34, '#a93a2c')
        swoop(roof, 0, 0.2, 0, 1.6, 0.34, 0.26, yellow, {
          over: 0.12,
          lift: 0.09,
          ridge: 1.2,
          rim: '#2f6f5a',
          under: '#7c2d22',
          crest: '#c98a1e'
        })
        q.add(roof, m * 4.2, 1.72, 2, Math.PI / 2)
      }
      // Wieże narożne
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ] as const) {
        const [x, z] = [a * 4.02, b > 0 ? 4 : -4.02]
        q.box(x, 0, z, 0.7, 0.72, 0.7, '#a08d78', {top: '#c4b59b'})
        q.box(x, 0.72, z, 0.46, 0.3, 0.46, '#a93a2c')
        swoop(q, x, 1, z, 0.46, 0.46, 0.4, yellow, {over: 0.13, lift: 0.1, steps: 2, rim: '#2f6f5a', under: '#7c2d22', crest: '#c98a1e'})
      }
      // Brama Południowa z pawilonem i dwoma skrzydłami
      q.box(0, 0, 3.72, 3.5, 0.92, 0.95, red, {top: '#d8c9ae'})
      for (const m of [-1, 1]) {
        q.box(m * 1.55, 0, 4.2, 0.55, 0.92, 0.45, red, {top: '#d8c9ae'})
        hall(q, m * 1.5, 0.92, 4, 0.5, 0.5, 0.26, 1, 2)
      }
      merlons(q, [-1.25, 4.16], [1.25, 4.16], 0.92, 10, '#d8c9ae', 0.07, 0.05)
      const f = wall(0, 4.195, 0)
      for (const [a, w] of [
        [0, 0.44],
        [-0.75, 0.32],
        [0.75, 0.32]
      ] as const) {
        niche(q, f, {a, wide: w + 0.1, spring: 0.42, rise: w / 2 + 0.05}, 0, '#e6d9c0', 0.006)
        niche(q, f, {a, wide: w, spring: 0.42, rise: w / 2}, 0, '#4b2018', 0.012, 0.3)
      }
      hall(q, 0, 0.92, 3.68, 2, 0.6, 0.4, 2, 7)
      // Trzy marmurowe tarasy, a na nich hala, przed którą wszyscy klękali
      terrace(q, 0, 0, -0.85, 5.4, 3, 0.17, 0.5)
      terrace(q, 0, 0.17, -0.95, 4.7, 2.4, 0.17, 0.45)
      terrace(q, 0, 0.34, -1.05, 4.1, 1.9, 0.17, 0.4)
      for (const [y, z] of [
        [0, 0.78],
        [0.17, 0.38],
        [0.34, 0.02]
      ] as const) {
        for (let i = 0; i < 3; i++) q.box(0, y, z - 0.09 + i * 0.07, 0.72, 0.17 - i * 0.055, 0.08, '#f3efe6')
        q.box(0, y + 0.01, z + 0.02, 0.2, 0.15, 0.24, '#dcd4c4', {taper: 0.9})
      }
      hall(q, 0, 0.51, -1.1, 3.2, 1.35, 0.62, 2, 9)
      hall(q, 0, 0.1, -3.35, 2.3, 0.85, 0.46, 2, 7)
      q.box(0, 0, -3.35, 3, 0.1, 1.35, '#f3efe6')
      for (const m of [-1, 1]) {
        hall(q, m * 3.45, 0, -0.9, 2.3, 0.6, 0.42, 1, 7, (-m * Math.PI) / 2)
        hall(q, m * 3.3, 0, -3.3, 1.4, 0.6, 0.38, 1, 5)
        hall(q, m * 3.4, 0, 3.05, 1.1, 0.5, 0.34, 1, 4)
      }
    },
    0.08
  )
  // Brązowe kadzielnice i żurawie na tarasie
  for (const m of [-1, 1]) {
    s.lathe(
      m * 1.1,
      0.51,
      -0.2,
      [
        [0.05, 0],
        [0.09, 0.08],
        [0.07, 0.14],
        [0.1, 0.17],
        [0, 0.26]
      ],
      '#6f8a72',
      7
    )
    toro(s, m * 0.9, 1.25, 0.4)
    lantern(s, m * 0.62, 1.12, 4.12, 0.055)
    lantern(s, m * 0.2, 1.12, 4.12, 0.055)
    tree(s, m * 2.3, -3.9, 0.85, 5 + v + m, 'swierk')
  }
  tourists(
    s,
    [
      [-0.6, 1.2],
      [0.5, 1.35],
      [1.7, 1.15],
      [-2.2, 1.2],
      [0.15, 2.95],
      [-1.4, 2.85]
    ],
    150 + v
  )
  shine(s, 0, 0.6, 3, '#ffb765', 0.8)
  shine(s, 0, 3.6, 2.2, '#ffb765', 0.8)
  return shine(s, 0, -3.2, 2.4, '#ffb765', 0.6)
})

/** Okrągła hala o trzech błękitnych dachach na trzech marmurowych kręgach */
export const niebo = variants(2, v => {
  const s = new Shape()
  const [marble, blue, gold] = ['#f3efe6', '#2f5fa8', '#e3b23c']
  lawn(s, 0, 0, 4.94, 4.94)
  patch(s, 0, 0, 0.9, 4.9, '#d6cbb7', 1)
  patch(s, 0, 0, 4.9, 0.9, '#d6cbb7', 1)
  flood(
    s,
    q => {
      for (const [k, r] of [2.28, 1.92, 1.56].entries()) {
        const y = k * 0.2
        q.cylinder(0, y, 0, r, 0.2, k % 2 ? '#ebe5d9' : marble, {sides: 28, top: '#ded7c8'})
        for (const [i, [x, z]] of ngon(28, r - 0.04, Math.PI / 28).entries()) {
          const near = Math.min(Math.abs(x), Math.abs(z)) < 0.33
          if (near) continue
          q.box(x, y + 0.2, z, 0.05, 0.13, 0.05, marble, {taper: 0.7})
          const [nx, nz] = ngon(28, r - 0.04, Math.PI / 28)[(i + 1) % 28]!
          if (Math.min(Math.abs(nx), Math.abs(nz)) >= 0.33) beam(q, [x, y + 0.27, z], [nx, y + 0.27, nz], 0.025, 0.07, marble)
        }
        for (let side = 0; side < 4; side++) {
          const steps = new Shape()
          for (let i = 0; i < 3; i++) steps.box(0, 0, r - 0.05 + i * 0.075, 0.56, 0.2 - i * 0.065, 0.08, marble)
          for (const m of [-1, 1]) steps.box(m * 0.31, 0, r + 0.03, 0.05, 0.2, 0.26, '#ebe5d9', {taperZ: 0.6})
          q.add(steps, 0, y, 0, (side * Math.PI) / 2)
        }
      }
      const y = 0.6
      q.cylinder(0, y, 0, 0.94, 0.62, '#a93a2c', {sides: 12, turn: Math.PI / 12})
      for (const [x, z] of ngon(12, 1.06, 0)) {
        columns(q, [x, z], [x, z], 1, y, 0.62, 0.05, '#c94632')
        q.box(x, y + 0.52, z, 0.1, 0.1, 0.1, gold)
      }
      const roof = (yy: number, r: number, inner: number, h: number): void => {
        const sides = 24
        q.cylinder(0, yy - 0.12, 0, r * 0.84, 0.12, '#2f7f76', {sides})
        q.cylinder(0, yy - 0.05, 0, r * 0.88, 0.04, gold, {sides})
        const rings: Pt[] = [
          [r, 0],
          [r, 0.045],
          [r * 0.8 + inner * 0.2, h * 0.16 + 0.04],
          [r * 0.5 + inner * 0.5, h * 0.44 + 0.04],
          [inner, h]
        ]
        q.lathe(
          0,
          yy,
          0,
          [
            [r * 0.8, 0],
            [r, 0]
          ],
          '#7c2d22',
          sides
        )
        q.as({gloss: 0.45}, g => g.lathe(0, yy, 0, rings, [gold, shade(blue, 0.92), blue, shade(blue, 1.12)], sides))
        // Rynny między dachówkami
        for (const [x, z] of ngon(12, 1))
          beam(q, [x * r, yy + 0.06, z * r], [x * inner, yy + h + 0.01, z * inner], 0.022, 0.03, shade(blue, 0.7))
      }
      roof(y + 0.72, 1.36, 0.82, 0.34)
      q.cylinder(0, y + 1.0, 0, 0.78, 0.28, '#a93a2c', {sides: 24})
      roof(y + 1.32, 1.08, 0.6, 0.32)
      q.cylinder(0, y + 1.6, 0, 0.56, 0.26, '#a93a2c', {sides: 24})
      roof(y + 1.9, 0.84, 0.08, 0.62)
      q.lathe(
        0,
        y + 2.48,
        0,
        [
          [0.1, 0],
          [0.16, 0.06],
          [0.08, 0.13],
          [0.15, 0.26],
          [0.13, 0.36],
          [0, 0.44]
        ],
        gold,
        10
      )
    },
    0.1
  )
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12
    const f = wall(Math.sin(a) * 0.915, Math.cos(a) * 0.915, a, 0.6)
    plate(s, f, 0, 0.04, 0.32, 0.46, '#7c2d22', 0.004)
    plate(s, f, 0, 0.1, 0.24, 0.34, '#f0b45c', 0.012, i % 3 === 2 ? 0.7 : 1)
  }
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    tree(s, a * 2.12, b * 2.12, 0.8 + ((a + b + v) & 1) * 0.12, 7 + a + b * 2 + v, 'swierk')
    bush(s, a * 1.55, b * 2.25, 0.14, 4 + a)
  }
  tourists(
    s,
    [
      [0.25, 2.3],
      [-0.25, 2.1],
      [2.2, 0.2],
      [-1.9, -0.15]
    ],
    160 + v
  )
  shine(s, 0, 0, 2.6, '#ffd9a0', 0.9)
  return shine(s, 0, 2, 1.4, '#ffc98a', 0.6)
})

/** Pięć pąków lotosu nad fosą */
export const angkor = variants(2, v => {
  const s = new Shape()
  const [stone, dark, moss] = ['#a8977c', '#86775f', '#8d9468']
  lawn(s, 0, 0, 8.94, 8.94, '#7fa54a')
  water(s, q => {
    for (const m of [-1, 1]) {
      field(q, rect(0.92, 8.3, m * 3.9, 0), 0.018, '#4b8f93')
      field(q, rect(3.16, 0.92, m * 1.98, 3.69), 0.018, '#4b8f93')
    }
    field(q, rect(6.9, 0.8, 0, -3.75), 0.018, '#4b8f93')
  })
  // Grobla z wężową balustradą
  s.box(0, 0, 3.4, 0.72, 0.1, 2.1, dark, {top: '#b9a98e'})
  for (const m of [-1, 1]) {
    s.tube(
      [
        [m * 0.4, 0.2, 2.4],
        [m * 0.4, 0.2, 4.2],
        [m * 0.42, 0.4, 4.4]
      ],
      0.035,
      stone,
      {sides: 5}
    )
    flap(
      s,
      [
        [m * 0.32, 0.36, 4.41],
        [m * 0.54, 0.36, 4.41],
        [m * 0.56, 0.52, 4.42],
        [m * 0.43, 0.6, 4.42],
        [m * 0.3, 0.52, 4.42]
      ],
      stone,
      dark
    )
    for (let i = 0; i < 6; i++) s.box(m * 0.4, 0.05, 2.45 + i * 0.33, 0.05, 0.13, 0.05, dark)
  }
  flood(
    s,
    q => {
      const bud = (x: number, y: number, z: number, r: number, h: number): void => {
        q.box(x, y, z, r * 2.1, h * 0.2, r * 2.1, stone, {taper: 0.95})
        for (const side of [0, 1, 2, 3] as const) {
          const f = wallOf(x, z, r * 2.1, r * 2.1, side, y)
          slab(q, f, 0, 0, r * 0.95, h * 0.17, r * 0.35, dark)
          plate(q, f, 0, 0, r * 0.45, h * 0.13, '#3f372c', r * 0.35 + 0.006, 0.5)
          const top = h * 0.17
          q.tri(
            [f.x + f.rx * -r * 0.55 + f.ox * r * 0.36, y + top, f.z + f.rz * -r * 0.55 + f.oz * r * 0.36],
            [f.x + f.rx * r * 0.55 + f.ox * r * 0.36, y + top, f.z + f.rz * r * 0.55 + f.oz * r * 0.36],
            [f.x + f.ox * r * 0.3, y + h * 0.3, f.z + f.oz * r * 0.3],
            stone
          )
        }
        // Pąk: osiem coraz węższych pierścieni, każdy odrobinę wystaje nad poprzedni
        const rings: [number, number][] = []
        const n = 8
        for (let i = 0; i < n; i++) {
          const t = i / n
          const k = r * 1.02 * (1 - t ** 1.9 * 0.86)
          rings.push([k * 0.9, h * (0.2 + 0.72 * t)], [k, h * (0.2 + 0.72 * (t + 0.55 / n))])
        }
        rings.push([r * 0.1, h * 0.94], [0, h])
        q.lathe(
          x,
          y,
          z,
          rings,
          rings.map((_, i) => (i % 2 ? shade(stone, 0.9 + (i % 4) * 0.04) : i % 6 === 2 ? moss : shade(stone, 1.04))),
          10
        )
      }
      const gallery = (w: number, d: number, y: number, h: number, deep: number): void => {
        for (const [x, z, a, b] of [
          [0, d / 2, w, deep],
          [0, -d / 2, w, deep],
          [w / 2, 0, deep, d - deep],
          [-w / 2, 0, deep, d - deep]
        ] as const) {
          q.box(x, y, z, a, h, b, stone, {top: dark})
          q.gable(x, y + h, z, a + (a > b ? 0.05 : 0.1), 0.14, b + (a > b ? 0.1 : 0.05), dark, {along: a > b ? 'x' : 'z', wall: stone})
        }
        for (const side of [0, 1, 2, 3] as const) {
          const long = side % 2 ? d + deep : w + deep
          const f = wallOf(0, 0, w + deep, d + deep, side, y)
          const n = Math.round(long / 0.3)
          for (let i = 0; i < n; i++)
            plate(
              q,
              f,
              ((i + 0.5) / n - 0.5) * (long - 0.4),
              h * 0.12,
              0.14,
              h * 0.66,
              '#4b4234',
              side % 2 ? 0.006 : 0.006,
              i % 4 ? 0 : 0.5
            )
        }
      }
      q.box(0, 0, -0.35, 6.3, 0.16, 5.5, dark, {top: '#b3a488'})
      const shift = (draw: () => void): void => {
        const from = q.position.length
        draw()
        for (let i = from + 2; i < q.position.length; i += 3) q.position[i]! -= 0.35
      }
      shift(() => {
        gallery(5.5, 4.7, 0.16, 0.34, 0.42)
        q.box(0, 0.16, -0.1, 3.9, 0.45, 3.2, dark, {top: '#b3a488'})
        gallery(3.2, 2.6, 0.61, 0.3, 0.34)
        q.box(0, 0.61, -0.1, 2.3, 0.72, 2.1, dark, {taper: 0.92, top: '#b3a488'})
        gallery(1.72, 1.55, 1.33, 0.24, 0.24)
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1]
        ] as const) {
          bud(a * 0.86, 1.33, b * 0.78, 0.29, 1.5)
          bud(a * 1.6, 0.61, b * 1.3, 0.22, 0.85)
        }
        bud(0, 1.33, 0, 0.42, 2.9)
        // Strome schody: wchodzi się na czworakach
        for (let i = 0; i < 8; i++) q.box(0, 0.61, 0.98 + 0.3 - i * 0.045, 0.42, 0.09 * (i + 1), 0.06, stone)
        for (const m of [-1, 0, 1]) bud(m * 1.15, 0.16, 2.35, m ? 0.22 : 0.3, m ? 0.8 : 1.15)
      })
      q.box(0, 0, 2.6, 1, 0.12, 0.5, dark)
    },
    0.09
  )
  for (const [i, [x, z]] of (
    [
      [-2.9, 2.75],
      [2.95, 2.8],
      [-1.7, 3.05],
      [1.75, 3],
      [-3.15, 0.6],
      [3.2, -0.4],
      [-3.1, -2.2],
      [3.1, -2.6]
    ] as const
  ).entries())
    palm(s, x, z, 1.25 + (i % 3) * 0.22, i * 3 + v)
  for (const [x, z] of [
    [-1.3, 3.7],
    [-2, 3.55],
    [2.2, 3.75],
    [1.4, 3.6],
    [-3.85, 1.4],
    [3.8, 0.7]
  ] as const) {
    s.as({season: 'lisc'}, q => q.cylinder(x, 0.02, z, 0.09, 0.008, '#5f9a4a', {sides: 7}))
    s.as({season: 'czysty'}, q =>
      q.lathe(
        x,
        0.03,
        z,
        [
          [0.05, 0],
          [0.035, 0.05],
          [0, 0.03]
        ],
        '#f0a0b8',
        6
      )
    )
  }
  tourists(
    s,
    [
      [0.1, 3.9],
      [-0.15, 3.1],
      [0.7, 2.55],
      [-1.1, 2.65],
      [2.2, 2.7]
    ],
    170 + v,
    0.1
  )
  shine(s, 0, 2.2, 2.2, '#ffb765', 0.8)
  return shine(s, 0, -0.4, 3.2, '#ffc37a', 0.9)
})

/** Brama Torowa: dwa słupy, dwie belki i dużo miejsca na pociąg */
export const torii = variants(2, v => {
  const s = new Shape()
  const [red, black] = [VERMILION, '#2b2a30']
  for (const m of [-1, 1]) {
    paving(s, m, 0, 0.96, 0.96, 0.48, '#c4bbab')
    s.cylinder(m, 0, 0, 0.2, 0.1, '#9a958c', {sides: 10})
    s.cylinder(m, 0.1, 0, 0.165, 0.16, black, {sides: 10})
  }
  flood(
    s,
    q => {
      for (const m of [-1, 1]) {
        q.lathe(
          m,
          0.2,
          0,
          [
            [0.14, 0],
            [0.115, 1.42]
          ],
          red,
          10
        )
        // Mniejsze słupki, dzięki którym brama stoi nawet w przypływie
        for (const e of [-1, 1]) {
          q.lathe(
            m,
            0,
            e * 0.36,
            [
              [0.075, 0],
              [0.06, 0.92]
            ],
            red,
            7
          )
          q.box(m, 0.92, e * 0.36, 0.16, 0.05, 0.16, black, {bottom: true})
        }
        q.box(m, 0.72, 0, 0.07, 0.09, 0.86, red, {bottom: true})
      }
      q.box(0, 1.28, 0, 2.62, 0.14, 0.12, red, {bottom: true})
      q.box(0, 1.42, 0, 0.12, 0.2, 0.09, red)
      // Górna belka wygina się ku końcom
      const n = 10
      const at = (i: number): [number, number] => {
        const x = -1.55 + (3.1 * i) / n
        return [x, 1.62 + Math.abs(x / 1.55) ** 2.6 * 0.15]
      }
      for (let i = 0; i < n; i++) {
        const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)]
        const side = (z: number, w: number, a: number, b: number, c: string): void => {
          q.quad([x0, y0 + a, z], [x1, y1 + a, z], [x1, y1 + b, z], [x0, y0 + b, z], c)
          q.quad([x1, y1 + a, -z], [x0, y0 + a, -z], [x0, y0 + b, -z], [x1, y1 + b, -z], c)
          q.quad([x0, y0 + b, z], [x1, y1 + b, z], [x1, y1 + b, -z], [x0, y0 + b, -z], shade(c, 1.1))
          q.quad([x0, y0 + a, -w], [x1, y1 + a, -w], [x1, y1 + a, w], [x0, y0 + a, w], shade(c, 0.7))
        }
        side(0.1, 0.1, 0, 0.13, red)
        side(0.15, 0.15, 0.13, 0.21, black)
      }
      for (const m of [-1, 1]) {
        const x = m * 1.55
        const y = 1.77
        q.box(x - m * 0.01, y, 0, 0.02, 0.13, 0.2, shade(red, 0.9)).box(x - m * 0.01, y + 0.13, 0, 0.03, 0.08, 0.3, black)
      }
      q.box(0, 1.44, 0.065, 0.24, 0.17, 0.02, black).box(0, 1.46, 0.075, 0.18, 0.13, 0.014, '#e3b23c')
    },
    0.12
  )
  // Słomiana lina z papierowymi zygzakami
  const rope = (t: number): Vec => [-0.86 + t * 1.72, 1.24 - Math.sin(t * Math.PI) * 0.09, 0.1]
  s.tube(
    Array.from({length: 9}, (_, i) => rope(i / 8)),
    0.032,
    '#d9bd7a',
    {sides: 5}
  )
  s.as({sway: 0.25, season: 'czysty'}, q => {
    for (const t of [0.14, 0.38, 0.62, 0.86]) {
      const [x, y, z] = rope(t)
      flap(
        q,
        [
          [x - 0.03, y, z + 0.03],
          [x + 0.03, y, z + 0.03],
          [x + 0.045, y - 0.05, z + 0.03],
          [x - 0.015, y - 0.05, z + 0.03]
        ],
        '#ffffff'
      )
    }
  })
  for (const m of [-1, 1]) {
    toro(s, m * 1.34, 0.32, 0.44 + v * 0.05)
    if (v) lantern(s, m * 1.34, 1.02, 0, 0.06)
    s.ico(m * 1.32, 0.04, -0.28, 0.1, ['#9a958c', '#8b867d'], {jag: 0.2, flat: 0.5, seed: m + 3})
  }
  if (v) for (const m of [-1, 1]) stick(s, [m * 1.34, 1.1, 0], [m * 1.34, 1.29, 0], 0.008, black)
  return shine(shine(s, -1.2, 0.3, 1.2, '#ffb765', 0.9), 1.2, 0.3, 1.2, '#ffb765', 0.9)
})

/** Pięć dachów, kwitnące wiśnie i ani jednej rynny */
export const pagoda = variants(2, v => {
  const s = new Shape()
  const [wood, white, roof] = ['#8a3f2c', '#f0e8d8', '#5f6a72']
  lawn(s, 0, 0, 2.94, 2.94, '#84b24e')
  patch(s, 0, 1.1, 0.46, 0.75, '#cfc5b2', 1)
  flood(
    s,
    q => {
      q.box(0, 0, 0, 1.85, 0.16, 1.85, '#a8a294', {top: '#c4bbab'})
      for (let i = 0; i < 2; i++) q.box(0, 0, 0.96 + i * 0.07, 0.5, 0.11 - i * 0.05, 0.08, '#b9b1a1')
      let y = 0.16
      for (let k = 0; k < 5; k++) {
        const w = 1.12 - k * 0.12
        const h = k ? 0.36 : 0.48
        q.box(0, y, 0, w, h, w, white)
        for (const side of [0, 1, 2, 3] as const) {
          const f = wallOf(0, 0, w, w, side, y)
          for (const a of [-0.5, -0.18, 0.18, 0.5]) plate(q, f, a * (w - 0.05), 0, 0.045, h, wood, 0.012)
          plate(q, f, 0, h * 0.76, w, 0.05, wood, 0.014)
          if (k) {
            // Galeryjka dookoła piętra
            slab(q, f, 0, 0.0, w + 0.2, 0.025, 0.1, wood)
            slab(q, f, 0, 0.13, w + 0.2, 0.02, 0.015, wood, {from: 0.085})
            for (const a of [-0.5, -0.25, 0, 0.25, 0.5])
              slab(q, f, a * (w + 0.17), 0.02, 0.016, 0.11, 0.015, wood, {from: 0.085, bottom: false})
          }
        }
        y += h
        const next = 1.12 - (k + 1) * 0.12
        const over = 0.36 - k * 0.012
        const last = k === 4
        // Wspornik pod okapem
        q.box(0, y - 0.06, 0, w + 0.18, 0.06, w + 0.18, wood, {bottom: true})
        swoop(q, 0, y, 0, w, w, last ? 0.42 : 0.36, roof, {
          over,
          lift: 0.11,
          flat: last ? 1 : 1 - next / (w + over * 2),
          rim: wood,
          under: '#a85a3c',
          crest: '#4b545b'
        })
        y += last ? 0.42 : 0.36 * (1 - next / (w + over * 2)) ** 1.45 + 0.03
      }
      // Sorin: dziewięć pierścieni na maszcie
      q.box(0, y, 0, 0.16, 0.07, 0.16, '#6f8a72')
      q.cylinder(0, y, 0, 0.018, 0.95, '#6f8a72', {sides: 5})
      for (let i = 0; i < 7; i++) q.cylinder(0, y + 0.17 + i * 0.08, 0, 0.075 - i * 0.005, 0.022, '#7f9c82', {sides: 8})
      q.lathe(
        0,
        y + 0.76,
        0,
        [
          [0, 0],
          [0.05, 0.05],
          [0.03, 0.12],
          [0, 0.22]
        ],
        '#e3b23c',
        6
      )
    },
    0.1
  )
  for (const side of [0, 1, 2, 3] as const) {
    let y = 0.16
    for (let k = 0; k < 5; k++) {
      const w = 1.12 - k * 0.12
      const f = wallOf(0, 0, w, w, side, y)
      const h = k ? 0.36 : 0.48
      if (!k) plate(s, f, 0, 0.02, 0.3, 0.34, '#5a2a1e', 0.012)
      for (const a of k ? [0] : [-0.34, 0.34]) plate(s, f, a * w, 0.1, 0.19, 0.17, '#ffcf7a', 0.014, 1)
      const next = 1.12 - (k + 1) * 0.12
      y += h + 0.36 * (1 - next / (w + (0.36 - k * 0.012) * 2)) ** 1.45 + 0.03
    }
  }
  tree(s, -1.08, 0.95, 0.95, 3 + v, 'owoc')
  tree(s, 1.12, -0.95, 1.05, 8 + v, 'owoc')
  if (v) tree(s, -1.1, -1.05, 0.8, 5, 'owoc')
  else s.ico(-1.1, 0.05, -1.05, 0.2, ['#9a958c', '#8b867d', '#a8a399'], {jag: 0.2, flat: 0.4, seed: 4})
  toro(s, 0.42, 1.22, 0.42)
  toro(s, -0.42, 1.22, 0.42)
  bush(s, 1.15, 0.85, 0.15, 4)
  tourists(
    s,
    [
      [0.05, 1.3],
      [0.8, 1.25]
    ],
    180 + v
  )
  return shine(s, 0, 1, 1.8, '#ffc37a', 0.9)
})

/** Biała Czapla na kamiennym cokole: mury zagięte jak dziób, a okna tak małe, żeby wrogom było przykro */
export const himeji = variants(2, v => {
  const s = new Shape()
  const [white, roof, stone] = ['#f7f4ec', '#77828b', ['#a59c8d', '#948b7d', '#b3aa9a', '#8b8376'] as const]
  lawn(s, 0, 0, 6.94, 6.94, '#84b24e')
  water(s, q => {
    field(q, rect(6.7, 0.62, 0, 3.02), 0.018, '#4b8f9e')
    field(q, rect(0.62, 5.8, -3.05, -0.2), 0.018, '#4b8f9e')
  })
  s.box(0.9, 0, 3.02, 0.6, 0.09, 0.9, '#a8753f', {top: '#c08a4f'})
  for (const m of [-1, 1]) s.box(0.9 + m * 0.28, 0.09, 3.02, 0.03, 0.12, 0.86, VERMILION)
  /** Kamienny cokół wklęsły jak podstawa czajnika */
  const base = (x: number, z: number, w: number, d: number, h: number, spread = 0.24): void => {
    const levels = [0, 0.3, 0.62, 1].map(t => ({y: h * t, p: rect(w + spread * 2 * (1 - t) ** 1.9, d + spread * 2 * (1 - t) ** 1.9, x, z)}))
    loft(s, levels, (k, i) => stone[(k * 3 + i) % 4]!, '#c4bbab')
    for (const side of [0, 1, 2, 3] as const)
      for (let i = 0; i < 9; i++) {
        const long = side % 2 ? d : w
        const f = wallOf(x, z, w + spread * 0.75, d + spread * 0.75, side)
        plate(s, f, ((i + 0.5) / 9 - 0.5) * long, h * (0.36 + (i % 3) * 0.17), 0.15, 0.09, stone[i % 4]!, 0.02)
      }
  }
  const windows = (x: number, y: number, z: number, w: number, d: number, h: number): void => {
    for (const side of [0, 1, 2, 3] as const) {
      const long = side % 2 ? d : w
      const f = wallOf(x, z, w, d, side, y)
      const n = Math.max(1, Math.round(long / 0.42))
      for (let i = 0; i < n; i++)
        plate(s, f, ((i + 0.5) / n - 0.5) * long, h * 0.34, 0.15, h * 0.34, i % 2 ? '#ffd890' : '#4b4a48', 0.008, i % 2 ? 1 : 0)
    }
  }
  /** Szczyt nad okapem: trójkąt z białą ścianką */
  const peak = (q: Shape, x: number, y: number, z: number, w: number, h: number, deep: number, turn: number): void => {
    const g = new Shape()
    g.gable(0, 0, 0, w, h, deep, roof, {along: 'z', wall: white})
    g.tri([-w * 0.3, 0.02, deep / 2 + 0.006], [w * 0.3, 0.02, deep / 2 + 0.006], [0, h * 0.62, deep / 2 + 0.006], '#8b867d')
    q.add(g, x, y, z, turn)
  }
  const keep = (x: number, y0: number, z: number, w: number, d: number, floors: number, k: number): void => {
    let y = y0
    flood(
      s,
      q => {
        for (let i = 0; i < floors; i++) {
          const t = 1 - i * k
          const [a, b] = [w * t, d * t]
          const h = i === floors - 1 ? 0.42 : 0.38
          q.box(x, y, z, a, h, b, white)
          y += h
          const last = i === floors - 1
          const [na, nb] = [w * (1 - (i + 1) * k), d * (1 - (i + 1) * k)]
          const over = 0.17
          const stop = 1 - Math.max(na / (a + over * 2), nb / (b + over * 2)) + 0.03
          const rh = last ? 0.44 : 0.52
          swoop(q, x, y, z, a, b, rh, roof, {
            over,
            lift: 0.1,
            flat: last ? 1 : stop,
            ridge: last ? a * 0.55 : 0,
            rim: white,
            under: '#d9d3c6',
            crest: '#5b656d',
            steps: last ? 3 : 2
          })
          if (!last && i % 2 === 0)
            for (const m of [0, 2] as const) peak(q, x, y + 0.05, z + (m ? -1 : 1) * (b / 2 - 0.02), a * 0.42, 0.3, 0.34, (m * Math.PI) / 2)
          if (!last && i % 2 === 1)
            for (const m of [1, 3] as const)
              peak(q, x + (m === 1 ? 1 : -1) * (a / 2 - 0.02), y + 0.05, z, b * 0.44, 0.27, 0.34, (m * Math.PI) / 2)
          y += last ? rh : rh * stop ** 1.45 + 0.03
        }
      },
      0.13
    )
    // Złote ryby shachi pilnują dachu przed ogniem
    for (const m of [-1, 1]) s.box(x + m * w * (1 - (floors - 1) * k) * 0.275, y + 0.02, z, 0.05, 0.17, 0.05, '#e3b23c', {taper: 0.5})
  }
  const winds = (x: number, y0: number, z: number, w: number, d: number, floors: number, k: number): void => {
    let y = y0
    for (let i = 0; i < floors; i++) {
      const t = 1 - i * k
      const h = i === floors - 1 ? 0.42 : 0.38
      windows(x, y, z, w * t, d * t, h)
      const stop = 1 - Math.max((w * (1 - (i + 1) * k)) / (w * t + 0.34), (d * (1 - (i + 1) * k)) / (d * t + 0.34)) + 0.03
      y += h + 0.52 * stop ** 1.45 + 0.03
    }
  }
  base(0.5, -0.9, 4.6, 3.3, 0.55)
  base(0.55, -1.15, 2.3, 1.85, 1.25, 0.2)
  keep(0.55, 1.25, -1.15, 2.1, 1.65, 5, 0.13)
  winds(0.55, 1.25, -1.15, 2.1, 1.65, 5, 0.13)
  for (const [x, z, w, n] of [
    [-1.25, -1.75, 0.95, 3],
    [-1.25, 0.05, 1, 3],
    [2.25, 0.05, 0.9, 2]
  ] as const) {
    base(x, z, w + 0.06, w + 0.06, 0.85, 0.12)
    keep(x, 0.85, z, w, w * 0.92, n, 0.17)
    winds(x, 0.85, z, w, w * 0.92, n, 0.17)
  }
  // Mury ze strzelnicami między wieżami
  const curtain = (x: number, z: number, w: number, d: number, y: number): void => {
    s.box(x, y, z, w, 0.26, d, white)
    s.gable(x, y + 0.26, z, w > d ? w : w + 0.12, 0.09, w > d ? d + 0.12 : d, roof, {along: w > d ? 'x' : 'z', wall: white})
    const f = w > d ? wall(x, z + d / 2, 0, y) : wall(x - w / 2, z, -Math.PI / 2, y)
    const long = Math.max(w, d)
    const n = Math.round(long / 0.28)
    for (let i = 0; i < n; i++) plate(s, f, ((i + 0.5) / n - 0.5) * long, 0.1, 0.05, i % 2 ? 0.05 : 0.1, '#4b4a48', 0.008)
  }
  curtain(0.5, 0.68, 2.6, 0.1, 0.55)
  curtain(-1.72, -0.85, 0.1, 1, 0.55)
  curtain(-0.75, 2.5, 2.5, 0.1, 0)
  curtain(2.4, 2.5, 2, 0.1, 0)
  curtain(3.35, 0.6, 0.1, 3.8, 0)
  curtain(-2.55, 0.6, 0.1, 3.8, 0)
  // Brama
  s.box(0.95, 0, 2.5, 0.75, 0.5, 0.35, '#7a5230')
  niche(s, wall(0.95, 2.675, 0), {a: 0, wide: 0.44, spring: 0.36, rise: 0, kind: 'prosty'}, 0, '#33261b')
  swoop(s, 0.95, 0.5, 2.5, 0.75, 0.35, 0.28, roof, {over: 0.14, lift: 0.08, ridge: 0.5, rim: white, crest: '#5b656d'})
  for (const [i, [x, z]] of (
    [
      [-1.75, 1.75],
      [-0.4, 1.55],
      [1.9, 1.6],
      [2.85, 1.9],
      [-2.1, -2.9],
      [2.9, -2.6],
      [2.95, -1.1],
      [0.1, 2.05]
    ] as const
  ).entries())
    tree(s, x, z, 0.85 + (i % 3) * 0.13, i + v * 9, i === 5 ? 'swierk' : 'owoc')
  patch(s, 0.95, 1.6, 0.5, 1.6, '#cfc5b2', 1)
  toro(s, 1.45, 2.1)
  tourists(
    s,
    [
      [0.95, 1.85],
      [1.15, 1.4],
      [0.9, 3.05],
      [-1.1, 2.05]
    ],
    190 + v,
    0.012
  )
  for (const x of [-0.9, 2.1]) spotlight(s, x, 1.05)
  shine(s, 0.6, 0.9, 2.8, '#fff0d8', 0.9)
  return shine(s, -1.4, -1, 2, '#fff0d8', 0.6)
})

/** Lew z ogonem ryby pluje wodą do własnego basenu */
export const merlion = variants(2, v => {
  const s = new Shape()
  const [white, soft, dark] = ['#f3f1ea', '#dcd9cf', '#b9b5a8']
  paving(s, 0, 0, 1.96, 1.96, 0.49, '#cfc8ba')
  s.box(0, 0, 0.42, 1.72, 0.1, 1.04, dark, {top: '#e6e1d6'})
  water(s, q => field(q, rect(1.56, 0.88, 0, 0.42), 0.108, '#3f9fbf'))
  const z = -0.42
  flood(
    s,
    q => {
      // Fale, na których stoi
      for (const [i, [x, dz, r]] of (
        [
          [-0.38, 0.12, 0.2],
          [0.38, 0.12, 0.2],
          [0, 0.26, 0.22],
          [-0.3, -0.24, 0.2],
          [0.3, -0.24, 0.2]
        ] as const
      ).entries()) {
        q.lathe(
          x,
          0,
          z + dz,
          [
            [r, 0],
            [r * 1.12, 0.12],
            [r * 0.7, 0.24],
            [0, 0.3]
          ],
          ['#8fb9c4', '#a9cdd6', '#d5e8ec'],
          8,
          i
        )
      }
      // Rybie ciało w łuskach, wygięte jak znak zapytania
      const path: [number, number, number][] = [
        [0.14, -0.02, 0.3],
        [0.34, -0.1, 0.33],
        [0.58, -0.1, 0.32],
        [0.8, -0.03, 0.3],
        [1, 0.03, 0.27],
        [1.16, 0.05, 0.26]
      ]
      loft(
        q,
        path.map(([y, dz, r]) => ({y, p: ngon(10, r, 0, 0, z + dz, r * 0.86)})),
        (k, i) => ((k + i) % 2 ? white : soft)
      )
      // Ogon zawinięty z tyłu
      q.tube(
        [
          [0, 0.3, z - 0.28],
          [0.02, 0.24, z - 0.42],
          [0.06, 0.5, z - 0.48]
        ],
        0.09,
        soft,
        {sides: 6, r2: 0.05}
      )
      flap(
        q,
        [
          [0.06, 0.48, z - 0.46],
          [-0.17, 0.8, z - 0.5],
          [0.05, 0.68, z - 0.48],
          [0.28, 0.82, z - 0.5]
        ],
        white,
        soft
      )
      // Grzywa w kosmykach i lwi pysk
      const y = 1.38
      q.ico(0, y, z + 0.02, 0.36, [white, soft, '#e8e5db'], {detail: 1, jag: 0.14, seed: 6})
      for (let i = 0; i < 11; i++) {
        const a = -0.5 + (i / 10) * (Math.PI + 1)
        const [cx, cy] = [Math.cos(a) * 0.33, Math.sin(a) * 0.35]
        q.box(cx, y + cy - 0.05, z + 0.08, 0.13, 0.15, 0.2, i % 2 ? white : soft, {taper: 0.45, bottom: true})
      }
      q.bevel(0, y - 0.24, z + 0.22, 0.4, 0.45, 0.24, white, {r: 0.09, bottom: true})
      q.box(0, y - 0.1, z + 0.4, 0.27, 0.15, 0.16, white, {taper: 0.82, bottom: true})
      q.box(0, y + 0.03, z + 0.455, 0.1, 0.05, 0.05, '#8b867d', {bottom: true})
      q.box(0, y - 0.29, z + 0.36, 0.22, 0.07, 0.14, soft, {bottom: true})
      const f = wall(0, z + 0.345, 0)
      for (const m of [-1, 1]) {
        plate(q, f, m * 0.115, y + 0.06, 0.085, 0.05, '#3a3a40', 0.004)
        slab(q, f, m * 0.115, y + 0.115, 0.13, 0.035, 0.03, soft)
        q.box(m * 0.24, y + 0.24, z + 0.08, 0.12, 0.14, 0.08, white, {taper: 0.5})
        // Płetwy na boku
        flap(
          q,
          [
            [m * 0.27, 0.72, z],
            [m * 0.52, 0.86, z - 0.06],
            [m * 0.46, 0.66, z - 0.03],
            [m * 0.5, 0.52, z - 0.05]
          ],
          white,
          soft
        )
      }
      plate(q, wall(0, z + 0.43, 0), 0, y - 0.21, 0.19, 0.1, '#5b4038', 0.002)
    },
    0.14
  )
  // Łuk wody z pyska do basenu
  s.as({gloss: 0.9, neon: 0.3, season: 'czysty'}, q => {
    const arc = Array.from({length: 7}, (_, i): Vec => {
      const t = i / 6
      return [0, 1.2 + t * 0.12 - t * t * 1.24, z + 0.44 + t * 0.62]
    })
    q.tube(arc, 0.035, '#cfeefa', {sides: 6, r2: 0.075})
    q.lathe(
      0,
      0.1,
      z + 1.08,
      [
        [0.2, 0],
        [0.13, 0.07],
        [0, 0.02]
      ],
      '#f2fbff',
      9
    )
  })
  if (v) lit(s, q => q.box(0, 0.11, 0.86, 1.3, 0.02, 0.02, '#8fe0ff'), 0.9)
  for (const m of [-1, 1]) bush(s, m * 0.8, -0.8, 0.14, 3 + m)
  tourists(
    s,
    [
      [0.85, -0.25],
      [-0.82, -0.35]
    ],
    200 + v
  )
  shine(s, 0, 0.4, 1.4, '#9fe0ff', 1)
  return shine(s, 0, -0.5, 1, '#ffe0b0', 0.6)
})
