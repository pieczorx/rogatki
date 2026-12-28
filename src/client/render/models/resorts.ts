import {Shape, shade, type Vec} from '../kit.ts'
import {
  ac,
  antenna,
  awning,
  balcony,
  bench,
  bin,
  bush,
  door,
  dumpsters,
  figure,
  flatRoof,
  gableRoof,
  glass,
  globe,
  hedge,
  lawn,
  neon,
  ogien,
  OGIEN,
  nth,
  pane,
  panes,
  parasol,
  parked,
  patch,
  paving,
  plate,
  pool,
  roofSign,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  spin,
  spread,
  T,
  table,
  tank,
  tree,
  wall,
  wallOf
} from './miasto/klocki.ts'
import {variants} from './tools.ts'

// Kurorty: wszystko, co stoi nad wodą i liczy podwójnie w sezonie. Front na +Z.

const TAU = Math.PI * 2
const PASKI = ['#cf3a2e', '#f2eee4', '#2f78b0', '#f0bf2a', '#2f8a5c', '#f2eee4'] as const
const sand = (s: Shape, x: number, z: number, w: number, d: number, lift = 0): Shape => patch(s, x, z, w, d, '#eed9a0', lift, 'odsniezany')

/** Parawan od punktu do punktu: granica, której się nie przekracza */
export function windbreak(s: Shape, points: readonly (readonly [number, number])[], colors: readonly string[], h = 0.17): void {
  let k = 0
  s.as({sway: 0.12, season: 'czysty'}, q => {
    for (let i = 1; i < points.length; i++) {
      const [[x0, z0], [x1, z1]] = [points[i - 1]!, points[i]!]
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.07))
      for (let j = 0; j < n; j++) {
        const [a, b] = [j / n, (j + 1) / n]
        const [p, r] = [
          [x0 + (x1 - x0) * a, z0 + (z1 - z0) * a],
          [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]
        ] as const
        const c = nth(colors, k++)
        q.quad([p[0], 0.02, p[1]], [r[0], 0.02, r[1]], [r[0], h, r[1]], [p[0], h, p[1]], c).quad(
          [r[0], 0.02, r[1]],
          [p[0], 0.02, p[1]],
          [p[0], h, p[1]],
          [r[0], h, r[1]],
          shade(c, 0.85)
        )
      }
    }
  })
  for (const [x, z] of points) s.box(x, 0, z, 0.016, h + 0.04, 0.016, T.drewno)
}

/** Ktoś opala się na ręczniku od siódmej rano */
function sunbather(s: Shape, x: number, z: number, color: string, turn = 0): void {
  const q = new Shape()
  q.box(0, 0.012, 0, 0.13, 0.008, 0.3, color)
  q.as({season: 'czysty'}, g =>
    g
      .box(0, 0.02, 0.02, 0.07, 0.04, 0.16, '#e0a080')
      .box(0, 0.02, -0.095, 0.055, 0.055, 0.055, '#e8bd94')
      .box(0, 0.045, 0.05, 0.074, 0.02, 0.05, '#2f78b0')
  )
  s.add(q, x, 0, z, turn)
}

/** Ośrodek wczasowy „Relaks”: turnus trwa, dancing o dwudziestej */
export const osrodek = variants(3, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99)
  const [a, b, c] = nth(
    [
      ['#e5822c', '#f0bf2a', '#4a9ac0'],
      ['#4fa88a', '#f2eee4', '#cf5a4a'],
      ['#c9577a', '#f6d98a', '#6a8ac0']
    ] as const,
    v
  )
  const [z, w, d, h] = [-0.62, 1.7, 0.6, 1.5]
  shell(s, 0, 0, z, w, h, d, '#ece4d2', a)
  const f = wallOf(0, z, w, d, 0)
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 7; i++) {
      const x = -0.72 + i * 0.24
      const y = 0.1 + r * 0.46
      if (!r && i === 3) continue
      pane(s, f, x, y + 0.05, 0.14, 0.28, random, {frame: T.biel, lit: 0.7})
      if (r) balcony(s, f, x, y + 0.02, 0.21, nth([a, b, c], i + r), {deep: 0.13, rail: 'plyta', h: 0.13, stuff: Math.floor(random() * 5)})
    }
  panes(s, wallOf(0, z, w, d, 2), spread(8, w * 0.95), [0.18, 0.62, 1.08], 0.13, 0.22, random, {frame: T.biel})
  door(s, f, 0, a, {wide: 0.24, h: 0.38, step: false, roof: b})
  flatRoof(s, 0, h, z, w, d, '#f2eee4', {h: 0.07})
  roofSign(s, 0, h + 0.012, z + 0.18, 'RELAKS', 0.26, '#ffb84a')
  tank(s, -0.66, h + 0.012, z - 0.1, 0.11, 0.34)
  ac(s, 0.6, h + 0.012, z - 0.06, 0.2)
  // Domki kempingowe w kształcie namiotu
  for (const [i, x] of [-0.72, -0.36, 0.5].entries()) {
    const k = nth([a, c, b], i)
    gableRoof(s, x, 0.03, 0.06, 0.26, 0.42, 0.34, k, {along: 'z', wall: '#d9b07a', eave: 0.02, verge: 0.04, thick: 0.025})
    const q = wall(x, 0.23, 0)
    slab(s, q, 0, 0.03, 0.1, 0.22, 0.01, '#6f4a2c', {bottom: false})
    s.box(x, 0, 0.3, 0.24, 0.035, 0.14, T.drewnoJ)
  }
  // Minigolf, stół do ping-ponga i megafon
  s.box(0.82, 0.1, 0.14, 0.2, 0.014, 0.34, '#2f6f5a', {bottom: true}).box(0.82, 0.114, 0.14, 0.21, 0.04, 0.008, T.biel)
  for (const [x, k] of [
    [0.75, 0.02],
    [0.89, 0.26]
  ] as const)
    s.box(x, 0, k, 0.02, 0.1, 0.02, T.stal)
  figure(s, 0.82, -0.1, 0.27, a)
  figure(s, 0.82, 0.38, 0.27, c)
  patch(s, 0, 0.36, 1.98, 0.11, T.sciezka)
  patch(s, 0.08, -0.02, 0.16, 0.74, T.sciezka)
  sand(s, 0, 0.72, 1.98, 0.5, 2)
  for (const [i, x] of [-0.78, -0.36, 0.1, 0.62].entries()) {
    parasol(s, x, 0.66, 0.16, nth([a, c, b], i), T.biel, 0.36)
    sunbather(s, x + 0.18, 0.72, nth([b, a, c], i), 0.2)
  }
  windbreak(
    s,
    [
      [-0.92, 0.56],
      [-0.92, 0.92],
      [-0.56, 0.92]
    ],
    PASKI
  )
  tree(s, 0.88, -0.2, 1.1, 3, 'swierk')
  tree(s, -0.92, -0.14, 0.9, 7, 'swierk')
  s.box(0.3, 0, 0.28, 0.024, 0.72, 0.024, T.stal).lathe(
    0.3,
    0.64,
    0.28,
    [
      [0.07, 0],
      [0.025, 0.07],
      [0, 0.07]
    ],
    '#8b94a1',
    7
  )
  globe(s, -0.1, 0.28, 0.44)
  return shine(shine(s, 0, -0.1, 1.7, '#ffd9a0', 1), -0.1, 0.3, 1.1, '#ffe0a8', 0.6)
})

/** Smażalnia: ryba na dachu zjada ptaki, ryba na talerzu portfel */
export const smazalnia = variants(3, (v, random) => {
  const s = new Shape()
  const [a, fish, fin] = nth(
    [
      ['#cf3a2e', '#9fb0bc', '#e5822c'],
      ['#2f78b0', '#e59a6a', '#cf5a4a'],
      ['#2f8a5c', '#a8b88a', '#e0b04a']
    ] as const,
    v
  )
  sand(s, 0, 0, 0.99, 0.99)
  const [z, w, d, h] = [-0.16, 0.84, 0.54, 0.5]
  s.box(0, 0, z + 0.06, w + 0.08, 0.04, d + 0.2, T.drewno, {top: T.drewnoJ})
  shell(s, 0, 0.04, z, w, h, d, '#f2eee4')
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.04)
    const long = k % 2 ? d : w
    for (let i = 0; i < Math.round(long / 0.12); i += 2)
      plate(s, q, -long / 2 + 0.06 + i * 0.12, 0, 0.12, h, k === 0 && i > 1 && i < 6 ? '#f2eee4' : a, 0.004)
  }
  const f = wallOf(0, z, w, d, 0, 0.04)
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0.16, 0.54, 0.22, '#5a3a26', 0.008, 1))
  slab(s, f, 0, 0.13, 0.6, 0.025, 0.09, T.drewnoJ)
  figure(s, -0.12, z + d / 2 - 0.03, 0.26, T.biel, {y: 0.14, hair: a})
  awning(s, f, 0, 0.44, 0.66, a, T.biel, 0.17, 8)
  s.box(0, 0.04 + h, z, w + 0.06, 0.035, d + 0.06, T.biel, {bottom: true, top: '#8a857c'})
  sign(s, wall(0, z + d / 2 + 0.03, 0), 'SMAŻALNIA', 0, 0.61, 0.065, a, T.biel, {deep: 0.02, pad: 0.018, neon: 0.9})
  // Ryba
  s.as({season: 'odsniezany', gloss: 0.4}, q => {
    const y = 0.84
    for (const x of [-0.16, 0.14]) q.box(x, 0.57, z, 0.025, 0.14, 0.025, T.stal)
    const n = 7
    const body: [number, number][] = [
      [-0.44, 0.015],
      [-0.36, 0.08],
      [-0.2, 0.15],
      [0, 0.17],
      [0.2, 0.11],
      [0.32, 0.04]
    ]
    for (let i = 1; i < body.length; i++) {
      const [[x0, r0], [x1, r1]] = [body[i - 1]!, body[i]!]
      for (let k = 0; k < n; k++) {
        const p = (x: number, r: number, m: number): Vec => [x, y + Math.cos((m / n) * TAU) * r, z + Math.sin((m / n) * TAU) * r * 0.62]
        q.quad(p(x1, r1, k), p(x0, r0, k), p(x0, r0, k + 1), p(x1, r1, k + 1), shade(fish, (i + k) % 2 ? 1 : 1.1))
      }
    }
    const tri = (p: Vec, r: Vec, t: Vec, c: string): Shape => q.tri(p, r, t, c).tri(r, p, t, shade(c, 0.85))
    tri([0.3, y, z], [0.48, y - 0.13, z], [0.46, y, z], fin)
    tri([0.3, y, z], [0.46, y, z], [0.48, y + 0.13, z], fin)
    tri([-0.16, y + 0.13, z], [0.1, y + 0.13, z], [0.06, y + 0.27, z], fin)
    tri([-0.04, y - 0.05, z + 0.1], [0.08, y - 0.02, z + 0.1], [0.08, y - 0.14, z + 0.16], fin)
    for (const m of [1, -1])
      q.box(-0.33, y + 0.02, z + m * 0.048, 0.04, 0.04, 0.02, T.biel).box(-0.335, y + 0.027, z + m * 0.058, 0.02, 0.022, 0.012, T.czern)
  })
  for (const [i, x] of [-0.3, 0.3].entries()) {
    table(s, x, 0.36, T.drewnoJ, 0.012)
    parasol(s, x, 0.36, 0.15, nth([a, '#f0bf2a'], i), T.biel, 0.36, 0.012)
  }
  figure(s, 0, 0.3, 0.29, '#6f93b8')
  figure(s, 0.1, 0.36, 0.2, '#f0bf2a')
  s.box(0.02, 0, 0.45, 0.13, 0.17, 0.012, '#33363f', {taperZ: 0.4})
  bin(s, 0.46, 0.14, a)
  // Mewa planuje napad
  s.as({season: 'czysty'}, q =>
    q
      .box(-0.36, 0.575, 0.06, 0.06, 0.05, 0.035, T.biel, {taper: 0.7})
      .box(-0.33, 0.615, 0.06, 0.03, 0.03, 0.026, T.biel)
      .box(-0.308, 0.62, 0.06, 0.02, 0.01, 0.01, T.pomarancz)
  )
  dumpsters(s, 0.32, -0.45 + 0.012, 1)
  if (random() < 0.5) bench(s, -0.46 + 0.09, 0.14, Math.PI / 2)
  return shine(s, 0, 0.32, 1.4, '#ffc27a', 1.1)
})

/** Hotel z widokiem na parawan */
export const hotel = variants(2, (v, random) => {
  const s = new Shape()
  const [a, paint] = v ? (['#2f8a9a', '#f2eee4'] as const) : (['#d98a4a', '#efe6d4'] as const)
  paving(s, 0, -0.3, 1.99, 1.39, 0.25, '#d9cdb8', 0)
  sand(s, 0, 0.69, 1.99, 0.6, 1)
  // Kaskada tarasów schodzi do plaży
  const n = 7
  for (let r = 0; r < n; r++) {
    const [d, y] = [1.06 - r * 0.11, r * 0.44]
    const z = -0.93 + d / 2
    const w = 1.76 - Math.max(0, r - 3) * 0.14
    shell(s, 0, y, z, w, 0.44, d, paint, a)
    const f = wallOf(0, z, w, d, 0, y)
    if (!r) {
      shopfront(s, f, 0, 0, w - 0.2, 0.36, a, {door: 0, goods: ['#cf3a2e', '#f0bf2a', '#2f78b0', '#f2eee4', '#7fb347', '#c98a45']})
    } else {
      const k = 6
      for (let i = 0; i < k; i++) {
        const x = ((i + 0.5) / k - 0.5) * w
        glass(s, q => plate(q, f, x, 0.05, w / k - 0.06, 0.32, T.szyba, 0.01, random() < 0.65 ? 1 : 0))
        slab(s, f, ((i + 1) / k - 0.5) * w, 0, 0.025, 0.44, 0.1, paint, {bottom: false})
      }
      glass(s, q => slab(q, f, 0, 0, w, 0.11, 0.012, '#a9d0d8', {from: 0.1}))
      for (let i = 0; i < k; i++) {
        const g = (i * 5 + r * 3 + v) % 6
        const x = ((i + 0.5) / k - 0.5) * w
        if (g === 0) s.as({season: 'kwiat'}, q => q.box(x, y + 0.02, z + d / 2 + 0.06, 0.12, 0.08, 0.05, '#cf5a7a', {taper: 0.7}))
        else if (g === 1) plate(s, f, x, 0, 0.09, 0.13, nth(['#cf3a2e', '#2f78b0', '#f0bf2a'], i + r), 0.116)
      }
    }
    slab(s, f, 0, 0.4, w + 0.03, 0.04, 0.115, r % 2 ? paint : a)
    for (const k of [1, 3] as const)
      panes(s, wallOf(0, z, w, d, k, y), spread(Math.max(2, Math.round(d / 0.24)), d), [0.1], 0.1, 0.24, random, {frame: T.biel})
    panes(s, wallOf(0, z, w, d, 2, y), spread(7, w * 0.95), [0.1], 0.13, 0.22, random, {frame: T.biel, lit: 0.5})
    if (r) s.box(0, y - 0.004, z + d / 2 + 0.055, w, 0.008, 0.11, '#d9cdb8')
  }
  const top = n * 0.44
  const [tw, tz] = [1.76 - 3 * 0.14, -0.93 + 0.2]
  flatRoof(s, 0, top, tz, tw, 0.4, paint, {h: 0.07})
  roofSign(s, 0, top + 0.012, tz + 0.08, 'HOTEL', 0.28, v ? '#5ae0ff' : '#ffb84a')
  for (const [i, x] of [-0.26, 0, 0.26].entries())
    neon(s, q => {
      for (let k = 0; k < 5; k++) {
        const t = (k / 5) * TAU + Math.PI / 2
        const p = (m: number, r: number): Vec => [x + Math.cos(t + m) * r, top + 0.58 + Math.sin(t + m) * r, tz + 0.1]
        q.tri(p(-0.62, 0.035), p(0.62, 0.035), p(0, 0.085), i < 2 ? '#ffd24a' : '#6a5a3a').tri(
          p(0.62, 0.035),
          p(-0.62, 0.035),
          p(0, 0.085),
          i < 2 ? '#ffd24a' : '#6a5a3a'
        )
      }
      q.box(x, top + 0.545, tz + 0.1, 0.06, 0.07, 0.004, i < 2 ? '#ffd24a' : '#6a5a3a')
    })
  // Basen, a za nim plaża podzielona jak Europa po Wiedniu
  pool(s, -0.5, 0.29, 0.74, 0.17)
  for (let i = 0; i < 4; i++) s.box(0.12 + i * 0.2, 0.02, 0.29, 0.09, 0.03, 0.19, nth([a, T.biel], i), {bottom: true})
  windbreak(
    s,
    [
      [-0.94, 0.5],
      [-0.62, 0.48],
      [-0.6, 0.78]
    ],
    PASKI,
    0.19
  )
  windbreak(
    s,
    [
      [-0.42, 0.56],
      [-0.42, 0.88],
      [-0.06, 0.9]
    ],
    ['#2f8a5c', '#f0bf2a'],
    0.19
  )
  windbreak(
    s,
    [
      [0.1, 0.54],
      [0.44, 0.52],
      [0.46, 0.84]
    ],
    ['#8a4a9a', '#f2eee4'],
    0.19
  )
  windbreak(
    s,
    [
      [0.62, 0.62],
      [0.62, 0.92],
      [0.94, 0.92]
    ],
    ['#cf3a2e', '#f0bf2a', '#2f78b0'],
    0.19
  )
  for (const [i, [x, z]] of (
    [
      [-0.78, 0.64],
      [-0.24, 0.72],
      [0.26, 0.68],
      [0.8, 0.74]
    ] as const
  ).entries()) {
    sunbather(s, x, z, nth(['#f0bf2a', '#cf5a7a', '#4a9ac0', '#6fa53c'], i), i % 2 ? 0.3 : -0.2)
    parasol(s, x + 0.12, z - 0.04, 0.14, nth(PASKI, i * 2), T.biel, 0.34)
  }
  figure(s, 0.02, 0.62, 0.27, '#cf3a2e')
  s.ico(0.05, 0.05, 0.75, 0.045, ['#cf3a2e', '#f2eee4', '#2f78b0'], {seed: 2})
  hedge(s, -0.94, 0.42, -0.1, 0.42, 0.08, 0.05)
  globe(s, -0.05, 0.36, 0.4)
  globe(s, 0.92, 0.42, 0.4)
  return shine(shine(shine(s, 0, 0.3, 2, '#ffd9a0', 1.3), -0.5, 0.3, 1.1, '#8ae0f0', 0.8), 0, 0.8, 1.3, '#ffd9a0', 0.4)
})

/** Aquapark: trzy rury, sztuczna fala i brodzik, o którym lepiej nie myśleć */
export const aquapark = variants(2, v => {
  const s = new Shape()
  const [a, b, c] = v ? (['#e5822c', '#2fa0a8', '#8a4ac0'] as const) : (['#e83f8c', '#f0bf2a', '#2f9ad0'] as const)
  paving(s, 0, 0, 2.99, 2.99, 0.3, '#ddd5c4', 0)
  // Hala z łukowym szklanym dachem
  const arc = (i: number): readonly [number, number] => [Math.cos((i / 8) * Math.PI) * 0.62, 0.3 + Math.sin((i / 8) * Math.PI) * 0.66]
  const [hx, z0, z1] = [-0.62, -1.42, -0.18]
  s.box(hx, 0, (z0 + z1) / 2, 1.28, 0.32, z1 - z0, T.biel)
  glass(s, q => {
    for (let i = 0; i < 8; i++) {
      const [[xa, ya], [xb, yb]] = [arc(i), arc(i + 1)]
      for (let k = 0; k < 5; k++) {
        const [p0, p1] = [z1 - ((z1 - z0) * k) / 5, z1 - ((z1 - z0) * (k + 1)) / 5 + 0.02]
        q.quad([hx + xa, ya, p0], [hx + xa, ya, p1], [hx + xb, yb, p1], [hx + xb, yb, p0], (i + k) % 2 ? '#8fd4e0' : '#7ac6d6', 0.9)
      }
      q.tri([hx, 0.3, z1], [hx + xa, ya, z1], [hx + xb, yb, z1], '#a4dce6', 1).tri(
        [hx, 0.3, z0],
        [hx + xb, yb, z0],
        [hx + xa, ya, z0],
        '#7ac6d6',
        0.7
      )
    }
  })
  for (let k = 0; k <= 5; k++)
    s.tube(
      Array.from({length: 9}, (_, i) => [hx + arc(i)[0] * 1.015, arc(i)[1] * 1.01, z1 - ((z1 - z0) * k) / 5] as const),
      0.022,
      T.biel,
      {sides: 4, caps: false}
    )
  const f = wall(hx, z1 + 0.012, 0)
  for (let i = 1; i < 4; i++) plate(s, f, -0.6 + i * 0.3, 0.3, 0.02, 0.55, T.biel, 0.006)
  door(s, wall(hx, z1, 0), 0, a, {wide: 0.3, h: 0.38, step: false})
  slab(s, f, 0, 0.42, 0.7, 0.16, 0.06, a)
  sign(s, wall(hx, z1 + 0.072, 0), 'AQUA', 0, 0.5, 0.12, null, '#fff3d0', {neon: 1})
  // Wieża zjeżdżalni
  const [tx, tz, th] = [0.86, -0.82, 1.9]
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(tx + i * 0.2, 0, tz + j * 0.2, 0.04, th + 0.4, 0.04, T.biel)
  for (const y of [0.62, 1.26, th]) s.box(tx, y, tz, 0.52, 0.035, 0.52, y === th ? T.biel : '#cfd6d9', {bottom: true})
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 6; k++)
      s.box(tx - 0.2 + k * 0.08, i * 0.64 + 0.08 + k * 0.1, tz + (i % 2 ? -0.18 : 0.18), 0.075, 0.016, 0.1, T.stal, {bottom: true})
  s.lathe(
    tx,
    th + 0.4,
    tz,
    [
      [0, 0],
      [0.4, 0],
      [0, 0.34]
    ],
    [shade(b, 0.7), b],
    8
  )
  s.as({gloss: 0.7, season: 'czysty'}, q => {
    const helix = (turns: number, r: number, y0: number, y1: number, cx: number, cz: number, from: number, end: Vec): Vec[] => {
      const m = Math.round(turns * 9)
      const list: Vec[] = Array.from({length: m + 1}, (_, i) => {
        const t = i / m
        return [cx + Math.cos(from + t * turns * TAU) * r, y0 + (y1 - y0) * t, cz + Math.sin(from + t * turns * TAU) * r]
      })
      return [[tx, y0 + 0.06, tz], ...list, end]
    }
    q.tube(helix(1.9, 0.33, th, 0.4, 0.62, 0.0, -Math.PI / 2, [0.42, 0.1, 0.56]), 0.085, a, {sides: 7})
    q.tube(helix(1.2, 0.3, 1.32, 0.35, 1.1, 0.06, -Math.PI / 2, [0.86, 0.1, 0.62]), 0.075, b, {sides: 7})
    // Zjazd prosty dla odważnych
    q.tube(
      [
        [tx, th + 0.06, tz],
        [tx - 0.4, th, tz - 0.1],
        [0.12, 0.86, -0.7],
        [-0.02, 0.24, -0.1],
        [0.06, 0.1, 0.5]
      ],
      0.08,
      c,
      {sides: 7}
    )
  })
  for (const [x, z, h] of [
    [0.62, 0.33, 0.7],
    [0.95, 0.0, 1.2],
    [0.29, 0.0, 1.0],
    [1.1, 0.36, 0.55],
    [0.13, -0.68, 0.76]
  ] as const)
    s.box(x, 0, z, 0.03, h, 0.03, '#cfd6d9')
  // Basen z falą
  const shore = (i: number, k: number): Vec => {
    const t = (i / 16) * TAU
    return [-0.02 + Math.cos(t) * 1.24 * k * (1 + 0.06 * Math.sin(t * 2)), 0.05, 0.86 - Math.sin(t) * 0.48 * k]
  }
  for (let i = 0; i < 16; i++) {
    const [p, q] = [shore(i, 1.08), shore(i + 1, 1.08)]
    s.quad([p[0], 0, p[2]], [q[0], 0, q[2]], q, p, T.biel).tri([-0.02, 0.05, 0.86], p, q, T.biel)
  }
  s.as({gloss: 0.95, season: 'czysty'}, q => {
    for (let i = 0; i < 16; i++) {
      const lift = (p: Vec, y: number): Vec => [p[0], y, p[2]]
      q.quad(
        lift(shore(i, 0.55), 0.058),
        lift(shore(i, 1), 0.056),
        lift(shore(i + 1, 1), 0.056),
        lift(shore(i + 1, 0.55), 0.058),
        i % 2 ? '#55c6e0' : '#62d0e6'
      )
      q.tri([-0.02, 0.06, 0.86], lift(shore(i, 0.55), 0.058), lift(shore(i + 1, 0.55), 0.058), i % 2 ? '#3fb4d4' : '#48bcda')
    }
    for (const [x, z, w] of [
      [-0.6, 0.7, 0.3],
      [-0.2, 1.0, 0.36],
      [0.4, 1.05, 0.26]
    ] as const)
      q.box(x, 0.058, z, w, 0.01, 0.03, '#dff4f8')
  })
  // Kaczka-gigant i pływający tłok
  s.as({season: 'czysty'}, q => {
    q.ico(-0.5, 0.17, 0.98, 0.15, ['#f6c93a', '#f0bf2a'], {squash: 0.8, seed: 1})
      .ico(-0.4, 0.34, 0.98, 0.09, '#f6c93a', {seed: 2})
      .box(-0.3, 0.32, 0.98, 0.06, 0.03, 0.05, T.pomarancz)
    for (const [i, [x, z]] of (
      [
        [-0.9, 0.86],
        [-0.2, 0.74],
        [0.1, 0.98],
        [0.3, 0.8],
        [0.66, 0.92],
        [-0.7, 1.12],
        [0.9, 0.86]
      ] as const
    ).entries()) {
      if (i % 2)
        q.lathe(
          x,
          0.055,
          z,
          [
            [0.035, 0.01],
            [0.075, 0],
            [0.075, 0.03],
            [0.035, 0.03]
          ],
          nth([a, b, c], i),
          8
        )
      q.box(x, 0.06, z, 0.055, 0.05, 0.05, '#e8bd94').box(x, 0.105, z, 0.058, 0.02, 0.055, nth(['#5a3f2c', '#c98a3f', '#33343c'], i))
    }
  })
  // Grzybek z deszczem w brodziku
  s.cylinder(-1.12, 0, 0.12, 0.24, 0.04, T.biel, {sides: 10})
  s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(-1.12, 0.036, 0.12, 0.2, 0.012, '#62d0e6', {sides: 10}))
  s.box(-1.12, 0.04, 0.12, 0.035, 0.36, 0.035, T.biel).lathe(
    -1.12,
    0.38,
    0.12,
    [
      [0, 0],
      [0.19, 0],
      [0.13, 0.1],
      [0, 0.14]
    ],
    ['#cfe8ee', c, shade(c, 1.15)],
    9
  )
  for (let i = 0; i < 5; i++) {
    const x = -1.3 + i * 0.3
    if (Math.abs(x) < 0.2) continue
    parasol(s, x, 1.38, 0.13, nth([a, b, c], i), T.biel, 0.34)
    sunbather(s, x + 0.15, 1.33, nth([b, c, a], i), 0)
  }
  bench(s, -1.3, -0.04, Math.PI / 2)
  tree(s, 1.32, 1.3, 0.7, 5, 'topola')
  tree(s, 1.34, -1.32, 0.8, 8, 'topola')
  bush(s, 0.24, -1.36, 0.1, 2)
  bush(s, -0.02, -1.3, 0.08, 4)
  globe(s, -0.1, 0.26, 0.5)
  return shine(shine(shine(s, 0, 0.86, 2.4, '#8ae6ff', 1.5), hx, 0, 1.6, '#c0f0ff', 1), tx, -0.4, 1.3, '#ffc0e0', 0.7)
})

/** Latarnia morska; jezioro ma dwa kilometry, ale przepis to przepis */
export const latarnia = variants(2, (v, random) => {
  const s = new Shape()
  const c = v ? '#2f5f9a' : '#cf3a2e'
  lawn(s, 0, 0, 0.99, 0.99, '#93b552')
  for (const [x, z, r] of [
    [-0.3, 0.3, 0.13],
    [0.36, 0.36, 0.1],
    [0.38, -0.3, 0.13],
    [-0.38, 0.05, 0.09]
  ] as const)
    s.ico(x, r * 0.4, z, r, ['#8d8a86', '#a09c96', '#7a7773'], {jag: 0.22, seed: Math.round(x * 20 + z * 7), flat: 0.4})
  const [x, z, n] = [0.08, -0.04, 10]
  s.cylinder(x, 0, z, 0.3, 0.1, '#a8a49c', {sides: n})
  const h = 2.05
  const r = (y: number): number => 0.235 - (y / h) * 0.085
  for (let i = 0; i < 6; i++) {
    const [y0, y1] = [(i * h) / 6, ((i + 1) * h) / 6]
    s.cylinder(x, 0.1 + y0, z, r(y0), y1 - y0, i % 2 ? c : T.biel, {sides: n, r2: r(y1)})
  }
  for (let i = 0; i < 3; i++)
    pane(
      s,
      wall(x + Math.sin(i * 0.9 - 0.6) * (r(0.5 + i * 0.5) * 0.96), z + Math.cos(i * 0.9 - 0.6) * (r(0.5 + i * 0.5) * 0.96), i * 0.9 - 0.6),
      0,
      0.55 + i * 0.5,
      0.06,
      0.12,
      random,
      {frame: T.biel, lit: 1}
    )
  const top = 0.1 + h
  s.cylinder(x, top, z, 0.24, 0.05, '#33363f', {sides: n})
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU
    s.box(x + Math.cos(t) * 0.225, top + 0.05, z - Math.sin(t) * 0.225, 0.012, 0.1, 0.012, '#33363f')
  }
  s.tube(
    Array.from({length: n + 1}, (_, i) => [x + Math.cos((i / n) * TAU) * 0.225, top + 0.155, z - Math.sin((i / n) * TAU) * 0.225] as const),
    0.008,
    '#33363f',
    {sides: 3, caps: false}
  )
  neon(s, q => q.cylinder(x, top + 0.05, z, 0.075, 0.22, '#fff0b0', {sides: 8}))
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    s.box(x + Math.cos(t) * 0.125, top + 0.05, z - Math.sin(t) * 0.125, 0.016, 0.24, 0.016, '#33363f')
  }
  s.lathe(
    x,
    top + 0.29,
    z,
    [
      [0, 0],
      [0.175, 0],
      [0.09, 0.12],
      [0, 0.2]
    ],
    [shade(c, 0.6), c, shade(c, 1.15)],
    n
  )
  s.box(x, top + 0.48, z, 0.014, 0.14, 0.014, T.czern)
  // Soczewka się kręci, a razem z nią snop światła
  const lens = new Shape()
  neon(lens, q =>
    q.box(0.09, 0, 0, 0.03, 0.13, 0.1, '#fffbe6', {bottom: true}).box(-0.09, 0, 0, 0.03, 0.13, 0.1, '#fffbe6', {bottom: true})
  )
  spin(s, {shape: lens, x, y: top + 0.09, z, axis: 'y', spins: 90})
  door(s, wall(x, z + 0.235, 0), 0, '#5a3a26', {wide: 0.13, h: 0.3, y: 0.08, step: false, frame: T.biel})
  // Domek latarnika
  shell(s, -0.26, 0, -0.26, 0.34, 0.32, 0.34, T.biel)
  gableRoof(s, -0.26, 0.32, -0.26, 0.34, 0.2, 0.34, '#c65f3b', {along: 'z', wall: T.biel, eave: 0.04, verge: 0.03})
  door(s, wall(-0.26, -0.09, 0), 0.06, c, {wide: 0.1, h: 0.24})
  pane(s, wall(-0.26, -0.09, 0), -0.08, 0.1, 0.08, 0.1, random, {frame: c})
  figure(s, -0.12, 0.3, 0.28, '#1d3157', {hair: '#e6e2d6'})
  s.box(-0.42, 0.012, 0.42, 0.1, 0.02, 0.05, '#cf5a3a')
  return shine(shine(s, x, 0.3, 1.2, '#fff0c0', 0.8), x, z, 2.4, '#fff6d0', 0.8)
})

/** Sauna: 95 stopni, przerębel gratis, wujek śpiewa */
export const sauna = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 0.99, 0.99)
  const wood = v ? '#a8703c' : '#c08a52'
  s.box(0, 0, 0.2, 0.94, 0.05, 0.5, T.drewno, {top: '#c99a62'})
  for (let i = 1; i < 6; i++) patch(s, 0, -0.05 + i * 0.083, 0.94, 0.006, '#8a6238', 8.9)
  // Beczka leżąca na kozłach
  const [y, z, R, n] = [0.36, -0.12, 0.29, 12]
  for (const x of [-0.34, 0.02]) s.box(x, 0, z, 0.06, 0.14, 0.5, T.drewnoC)
  for (let i = 0; i < n; i++) {
    const p = (k: number, x: number): Vec => [x, y + Math.cos((k / n) * TAU) * R, z + Math.sin((k / n) * TAU) * R]
    s.quad(p(i, 0.22), p(i, -0.44), p(i + 1, -0.44), p(i + 1, 0.22), shade(wood, i % 2 ? 1 : 0.9))
    s.tri([0.18, y, z], p(i, 0.2), p(i + 1, 0.2), shade(wood, 1.1)).tri([-0.42, y, z], p(i + 1, -0.42), p(i, -0.42), shade(wood, 0.95))
  }
  for (const x of [-0.36, 0.13]) s.barrel(x, y, z, R + 0.012, 0.03, T.stal, {along: 'x', sides: n})
  const e = wall(0.2, z, Math.PI / 2)
  slab(s, e, 0, 0.12, 0.2, 0.4, 0.014, '#6f4a2c', {bottom: false})
  glass(s, q => plate(q, e, 0, 0.32, 0.12, 0.14, '#ffc27a', 0.018, 1))
  glass(s, q => q.barrel(-0.422, y, z, 0.1, 0.02, '#86aebd', {along: 'x', sides: 9, glow: 1}))
  s.cylinder(-0.2, y + 0.24, z, 0.03, 0.36, T.czern, {sides: 7}).lathe(
    -0.2,
    y + 0.6,
    z,
    [
      [0.055, 0],
      [0, 0.05]
    ],
    T.czern,
    7
  )
  // Para i balia z lodowatą wodą
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 3; i++) q.ico(-0.2 + i * 0.05, y + 0.72 + i * 0.09, z - i * 0.03, 0.045 + i * 0.018, '#f4f6f6', {jag: 0.1, seed: i})
  })
  s.cylinder(0.32, 0.05, 0.24, 0.14, 0.17, wood, {sides: 10}).cylinder(0.32, 0.12, 0.24, 0.146, 0.018, T.stal, {sides: 10})
  s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(0.32, 0.2, 0.24, 0.12, 0.024, '#8fd0e0', {sides: 10}))
  s.as({season: 'czysty'}, q =>
    q.box(0.32, 0.215, 0.24, 0.07, 0.07, 0.065, '#e8a08a').box(0.32, 0.275, 0.24, 0.085, 0.05, 0.08, '#e6e0d2', {taper: 0.5})
  )
  figure(s, -0.18, 0.3, 0.28, '#f2eee4', {y: 0.05, hair: '#e6e0d2'})
  // Gałązki brzozy
  s.as({season: 'lisc'}, q => q.box(-0.1, 0.16, 0.34, 0.03, 0.12, 0.05, '#7fae45', {taper: 1.5}))
  for (let i = 0; i < 7; i++)
    s.barrel(
      0.34,
      0.035 + Math.floor(i / 3) * 0.055,
      -0.28 + (i % 3) * 0.06 + Math.floor(i / 3) * 0.02,
      0.028,
      0.2,
      i % 2 ? '#a8794c' : '#8a5f3a',
      {along: 'x', sides: 6, cap: '#e0bd84'}
    )
  tree(s, 0.4, -0.42, 0.62, 3 + v, 'swierk')
  if (random() < 0.6) bench(s, -0.32, 0.41, Math.PI)
  sign(s, wall(-0.12, 0.452, 0), 'SAUNA', 0, 0.03, 0.036, null, '#5a3a22', {neon: 0.1})
  return shine(s, 0.22, 0.15, 1.1, '#ffb060', 1)
})

/** Wypożyczalnia kajaków: spływ trwa dwie godziny, zależy w którą stronę */
export const kajaki = variants(2, (v, random) => {
  const s = new Shape()
  sand(s, 0, 0, 0.99, 0.99)
  const a = v ? '#e0a02c' : '#2f8a9a'
  shell(s, -0.18, 0, -0.24, 0.52, 0.42, 0.4, T.drewnoJ)
  for (let i = 1; i < 5; i++) plate(s, wall(-0.18, -0.04, 0), 0, i * 0.084, 0.52, 0.008, T.drewnoC, 0.003)
  gableRoof(s, -0.18, 0.42, -0.24, 0.52, 0.2, 0.4, a, {wall: T.drewnoJ, eave: 0.09, verge: 0.05})
  const f = wall(-0.18, -0.04, 0)
  s.as({season: 'czysty'}, q => plate(q, f, -0.06, 0.15, 0.24, 0.18, '#5a3a26', 0.008, 0.9))
  slab(s, f, -0.06, 0.13, 0.28, 0.02, 0.08, T.drewno)
  figure(s, -0.24, -0.07, 0.24, '#2f78b0', {y: 0.14})
  sign(s, wall(-0.18, 0.07, 0), 'KAJAKI', 0, 0.4, 0.075, a, '#fff3d0', {deep: 0.02, neon: 0.8})
  const kayak = (c: string): Shape => {
    const q = new Shape()
    const mid = 0.05
    q.quad([-0.14, 0, mid], [0.14, 0, mid], [0.14, 0.055, mid + 0.015], [-0.14, 0.055, mid + 0.015], c).quad(
      [0.14, 0, -mid],
      [-0.14, 0, -mid],
      [-0.14, 0.055, -mid - 0.015],
      [0.14, 0.055, -mid - 0.015],
      c
    )
    q.quad(
      [-0.14, 0.055, mid + 0.015],
      [0.14, 0.055, mid + 0.015],
      [0.14, 0.055, -mid - 0.015],
      [-0.14, 0.055, -mid - 0.015],
      shade(c, 1.12)
    ).quad([-0.14, 0, -mid], [0.14, 0, -mid], [0.14, 0, mid], [-0.14, 0, mid], shade(c, 0.7))
    for (const m of [-1, 1]) {
      const tip: Vec = [m * 0.36, 0.06, 0]
      const [p, r, t, u]: Vec[] = [
        [m * 0.14, 0, mid],
        [m * 0.14, 0, -mid],
        [m * 0.14, 0.055, -mid - 0.015],
        [m * 0.14, 0.055, mid + 0.015]
      ]
      if (m > 0) q.tri(p!, tip, u!, c).tri(tip, r!, t!, c).tri(u!, tip, t!, shade(c, 1.12)).tri(p!, r!, tip, shade(c, 0.7))
      else q.tri(tip, p!, u!, c).tri(r!, tip, t!, c).tri(tip, u!, t!, shade(c, 1.12)).tri(r!, p!, tip, shade(c, 0.7))
    }
    return q.box(0, 0.05, 0, 0.13, 0.012, 0.08, T.czern)
  }
  // Stojak z kajakami jeden nad drugim
  for (const x of [0.2, 0.42]) for (const z of [-0.44, -0.2]) s.box(x, 0, z, 0.02, 0.46, 0.02, T.drewnoC)
  for (let i = 0; i < 3; i++) s.add(kayak(nth(['#cf3a2e', '#f0bf2a', '#2f8a5c'], i + v)), 0.14, 0.06 + i * 0.14, -0.32 + i * 0.006, 0, 0.94)
  s.add(kayak('#2f78b0'), 0.12, 0.012, 0.24, 0.5, 0.96).add(kayak('#e5622c'), -0.12, 0.012, 0.37, 0.2, 0.96)
  for (let i = 0; i < 5; i++) {
    s.box(0.46, 0.02, 0.02 + i * 0.05, 0.014, 0.42, 0.014, T.drewno)
    s.box(0.46, 0.4, 0.02 + i * 0.05, 0.05, 0.09, 0.012, nth(['#cf3a2e', '#f0bf2a'], i), {bottom: true})
  }
  for (let i = 0; i < 3; i++) s.box(-0.4 + i * 0.1, 0.02, 0.12, 0.07, 0.09, 0.035, '#e5822c', {taper: 0.8})
  figure(s, 0.32, 0.4, 0.28, '#6fa53c')
  tree(s, -0.42, 0.4, 0.55, 5)
  if (random() < 0.5) bin(s, -0.46 + 0.04, -0.02, a)
  return shine(s, -0.18, 0.12, 1.1, '#ffd9a0', 0.8)
})

/** Kemping: gitara, komary i sąsiad z agregatem */
export const kemping = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99, '#86b04a')
  patch(s, 0, 0.1, 0.2, 1.76, T.sciezka)
  patch(s, 0, 0, 1.9, 0.18, T.sciezka, 1.4)
  const tent = (x: number, z: number, c: string, turn: number, k = 1): void => {
    const q = new Shape()
    const [w, d, h] = [0.38, 0.5, 0.3]
    const both = (a: Vec, b: Vec, e: Vec, f: Vec, color: string): void => void q.quad(a, b, e, f, color).quad(b, a, f, e, shade(color, 0.6))
    both([w / 2, 0.01, d / 2], [w / 2, 0.01, -d / 2], [0, h, -d / 2 + 0.05], [0, h, d / 2 - 0.05], c)
    both([-w / 2, 0.01, -d / 2], [-w / 2, 0.01, d / 2], [0, h, d / 2 - 0.05], [0, h, -d / 2 + 0.05], shade(c, 1.1))
    q.tri([w / 2, 0.01, -d / 2], [-w / 2, 0.01, -d / 2], [0, h, -d / 2 + 0.05], shade(c, 0.9))
    q.as({season: 'czysty'}, g => g.tri([-w / 2, 0.01, d / 2 - 0.02], [w / 2, 0.01, d / 2 - 0.02], [0, h, d / 2 - 0.06], '#ffc98a', 0.8))
    q.tri([-w / 2, 0.01, d / 2], [-0.05, 0.01, d / 2 + 0.03], [0, h, d / 2 - 0.05], shade(c, 0.95)).tri(
      [0.05, 0.01, d / 2 + 0.03],
      [w / 2, 0.01, d / 2],
      [0, h, d / 2 - 0.05],
      shade(c, 0.95)
    )
    s.add(q, x, 0, z, turn, k)
  }
  tent(-0.68, 0.6, '#e5822c', 0.8)
  tent(-0.68, -0.56, '#2f8a9a', 1.4, 0.95)
  tent(0.36, -0.72, '#cf3a2e', 0.2)
  tent(0.8, -0.56, '#f0bf2a', -0.4, 0.85)
  // Przyczepa z przedsionkiem i telewizorem
  const cx = 0.6
  s.bevel(cx, 0.09, 0.5, 0.66, 0.4, 0.34, '#f2eee4', {r: 0.07, bottom: true})
  plate(s, wall(cx, 0.671, 0), 0, 0.2, 0.52, 0.05, v ? '#2f8a5c' : '#cf5a3a', 0.003)
  pane(s, wall(cx, 0.671, 0), 0.14, 0.27, 0.16, 0.12, random, {frame: T.stal, lit: 1})
  slab(s, wall(cx, 0.671, 0), -0.1, 0.11, 0.12, 0.3, 0.008, '#dcd6c8', {bottom: false})
  for (const m of [0.36, 0.64]) s.barrel(cx - 0.04, 0.07, m, 0.07, 0.04, T.czern, {along: 'z', sides: 9})
  s.box(cx - 0.42, 0.1, 0.5, 0.18, 0.025, 0.03, T.stal, {bottom: true})
  awning(s, wall(cx, 0.67, 0), 0.05, 0.5, 0.5, v ? '#2f8a5c' : '#cf5a3a', T.biel, 0.2, 7)
  dishOnPole(s, 0.94, 0.4)
  table(s, 0.62, 0.86, T.biel)
  // Ognisko, gitara, trzy akordy
  for (let i = 0; i < 7; i++)
    s.ico(-0.36 + Math.cos((i / 7) * TAU) * 0.09, 0.02, 0.32 + Math.sin((i / 7) * TAU) * 0.09, 0.032, '#8d8a86', {seed: i})
  ogien(s, q =>
    q.lathe(
      -0.36,
      0.02,
      0.32,
      [
        [0.05, 0],
        [0.06, 0.05],
        [0, 0.2]
      ],
      ['#ff8a2a', '#ffc24a'],
      6
    )
  )
  for (const [i, t] of [0.6, 2.4, 3.9, 5.3].entries()) {
    const [x, z] = [-0.36 + Math.cos(t) * 0.21, 0.32 + Math.sin(t) * 0.21]
    s.box(x, 0, z, 0.1, 0.05, 0.1, T.drewnoC, {top: T.drewnoJ})
    figure(s, x, z, 0.24, nth(['#6fa53c', '#2f78b0', '#c9574b', '#e0b04a'], i), {y: 0.03})
  }
  s.box(-0.13, 0.12, 0.49, 0.1, 0.07, 0.03, '#c98a45', {bottom: true}).box(-0.05, 0.145, 0.49, 0.1, 0.014, 0.014, '#6f4a2c', {bottom: true})
  // Umywalnia i maluch z bagażnikiem
  shell(s, 0.0, 0, -0.86, 0.36, 0.34, 0.2, '#dfe0d6')
  gableRoof(s, 0.0, 0.34, -0.86, 0.36, 0.1, 0.2, '#5a626f', {wall: '#dfe0d6', eave: 0.03, verge: 0.03})
  sign(s, wall(0, -0.759, 0), 'WC', 0, 0.22, 0.1, null, '#2f78b0', {neon: 0.9})
  parked(s, -0.26, 0.86, 0.1, 0, 0.8)
  for (const [x, z, h, k] of [
    [-0.9, 0.05, 1.1, 1],
    [-0.32, -0.32, 0.95, 2],
    [0.9, 0.02, 1.05, 3],
    [-0.92, -0.9, 0.9, 4],
    [0.6, -0.26, 0.8, 5]
  ] as const)
    tree(s, x * 0.94, z * 0.94, h, k, k % 2 ? 'swierk' : 'kula')
  hammock(s, -0.86, 0.05, -0.32, -0.3)
  laundryLine(s, 0.56, -0.25, 0.85, 0.02)
  s.box(-0.12, 0, 0.92, 0.03, 0.46, 0.03, T.drewnoC).box(0.12, 0, 0.92, 0.03, 0.46, 0.03, T.drewnoC)
  s.box(0, 0.38, 0.92, 0.46, 0.12, 0.03, T.drewno, {bottom: true})
  sign(s, wall(0, 0.936, 0), 'KEMPING', 0, 0.44, 0.065, null, '#ffe6b0', {neon: 0.7})
  neon(s, q => {
    for (let i = 0; i <= 9; i++)
      q.box(
        0.34 + i * 0.06,
        0.52 - Math.sin((i / 9) * Math.PI) * 0.05,
        0.88,
        0.02,
        0.026,
        0.02,
        nth(['#ff6a4a', '#ffd24a', '#5ad08a', '#5ab0ff'], i)
      )
  })
  return shine(shine(s, -0.36, 0.32, 1.5, OGIEN, 1.4), 0.6, 0.8, 1.1, '#ffd9a0', 0.8)
})

const dishOnPole = (s: Shape, x: number, z: number): void => {
  s.box(x, 0, z, 0.014, 0.5, 0.014, T.stal)
  antenna(s, x, 0.45, z, 0.2)
}

/** Hamak między drzewami; zwisa tym niżej, im później wieczorem */
function hammock(s: Shape, x0: number, z0: number, x1: number, z1: number): void {
  const n = 5
  const [nx, nz] = [-(z1 - z0), x1 - x0]
  const l = Math.hypot(nx, nz)
  s.as({sway: 0.15, season: 'czysty'}, q => {
    const p = (i: number, m: number): Vec => {
      const t = 0.18 + (i / n) * 0.64
      return [x0 + (x1 - x0) * t + (nx / l) * m * 0.06, 0.3 - Math.sin((i / n) * Math.PI) * 0.13, z0 + (z1 - z0) * t + (nz / l) * m * 0.06]
    }
    for (let i = 0; i < n; i++)
      q.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), i % 2 ? '#f2eee4' : '#cf5a4a').quad(
        p(i, 1),
        p(i, -1),
        p(i + 1, -1),
        p(i + 1, 1),
        i % 2 ? '#d9d4c6' : '#a8433a'
      )
  })
  s.tube(
    [
      [x0, 0.4, z0],
      [x0 + (x1 - x0) * 0.18, 0.3, z0 + (z1 - z0) * 0.18]
    ],
    0.005,
    T.biel,
    {sides: 3, caps: false}
  ).tube(
    [
      [x1, 0.4, z1],
      [x0 + (x1 - x0) * 0.82, 0.3, z0 + (z1 - z0) * 0.82]
    ],
    0.005,
    T.biel,
    {sides: 3, caps: false}
  )
}

function laundryLine(s: Shape, x0: number, z0: number, x1: number, z1: number): void {
  s.tube(
    [
      [x0, 0.42, z0],
      [x1, 0.42, z1]
    ],
    0.004,
    T.biel,
    {sides: 3, caps: false}
  )
  const w = wall((x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0))
  const back = wall((x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0) + Math.PI)
  s.as({sway: 0.3, season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++) {
      const [a, h] = [-0.12 + i * 0.08, 0.1 + (i % 2) * 0.05]
      const c = nth(['#f2eee4', '#cf5a4a', '#6f93b8', '#e6c65a'], i)
      plate(plate(q, w, a, 0.42 - h, 0.06, h, c, 0.002), back, -a, 0.42 - h, 0.06, h, shade(c, 0.9), 0.002)
    }
  })
}
