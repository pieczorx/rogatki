import {Shape, shade, type Vec} from '../kit.ts'
import {
  ac,
  awning,
  bin,
  door,
  dumpsters,
  fence,
  figure,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  lawn,
  neon,
  nth,
  on,
  pane,
  panes,
  parked,
  patch,
  paving,
  plate,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  spin,
  spread,
  T,
  tree,
  type Wall,
  wall,
  wallOf
} from './miasto/klocki.ts'
import {variants} from './tools.ts'

// Fabryki i wydobycie. Front na +Z, a za bramą zawsze ktoś w kasku pije herbatę.

const TAU = Math.PI * 2

/** Komin w biało-czerwone pasy z drabinką i światłem na szczycie */
export function stack(s: Shape, x: number, y: number, z: number, h: number, r: number, base = '#a5563f'): void {
  const n = 9
  const at = (k: number): number => r * (1 - 0.35 * k)
  s.box(x, y, z, r * 2.5, h * 0.06, r * 2.5, shade(base, 0.8))
  s.cylinder(x, y, z, at(0), h * 0.55, base, {sides: n, r2: at(0.55)})
  for (let i = 0; i < 4; i++) {
    const [a, b] = [0.55 + i * 0.1125, 0.55 + (i + 1) * 0.1125]
    s.cylinder(x, y + h * a, z, at(a), h * 0.1125, i % 2 ? T.biel : T.czerwien, {sides: n, r2: at(b), top: T.czern})
  }
  s.cylinder(x, y + h * 0.98, z, at(1) * 1.15, h * 0.02, T.stal, {sides: n, top: T.czern})
  for (let i = 0; i < 12; i++)
    s.box(x, y + h * (0.08 + i * 0.075), z + at(0.08 + i * 0.075) + 0.008, 0.045, 0.01, 0.012, T.stal, {bottom: true})
  neon(s, q => q.box(x + at(1), y + h, z, 0.03, 0.035, 0.03, '#ff4a35'))
  // Dym jak z rysunku
  s.as({season: 'czysty', sway: 0.35}, q => {
    for (let i = 0; i < 3; i++)
      q.ico(x + 0.03 + i * 0.03, y + h + 0.09 + i * 0.14, z - 0.02 * i, r * (0.9 + i * 0.42), i ? '#dfe1e2' : '#cfd2d5', {
        jag: 0.12,
        seed: i + Math.round(x * 9)
      })
  })
}

/** Krata przemysłowych okien, część zawsze wybita i zaklejona */
export function factoryPanes(s: Shape, w: Wall, long: number, y: number, h: number, frame: string, random: () => number): void {
  const n = Math.max(1, Math.round(long / 0.34))
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * long
    plate(s, w, a, y - 0.015, 0.26, h + 0.03, frame, 0.006)
    for (let c = 0; c < 3; c++)
      for (let r = 0; r < 2; r++) {
        const roll = random()
        glass(s, q =>
          plate(
            q,
            w,
            a + (c - 1) * 0.08,
            y + (r * h) / 2 + 0.006,
            0.07,
            h / 2 - 0.012,
            roll < 0.08 ? '#c9b48e' : T.szyba,
            0.011,
            roll < 0.08 ? 0 : 1
          )
        )
      }
  }
}

/** Hala z dachem szedowym */
export function sawtooth(
  s: Shape,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  n: number,
  h: number,
  wallC: string,
  roof: string
): void {
  const step = w / n
  for (let i = 0; i < n; i++) {
    const [l, r] = [x - w / 2 + i * step, x - w / 2 + (i + 1) * step]
    const [f, b] = [z + d / 2, z - d / 2]
    s.quad([l, y + h, f + 0.02], [r + 0.02, y, f + 0.02], [r + 0.02, y, b - 0.02], [l, y + h, b - 0.02], roof)
    glass(s, q => q.quad([l, y, b], [l, y, f], [l, y + h, f], [l, y + h, b], '#7ea6b8', 1))
    s.box(l, y + h - 0.012, z, 0.035, 0.03, d + 0.05, shade(roof, 0.8), {bottom: true})
    for (const k of [0.3, 0.5, 0.7]) s.box(l - 0.004, y, b + d * k, 0.014, h, 0.02, wallC)
    s.tri([l, y, f], [r, y, f], [l, y + h, f], wallC).tri([r, y, b], [l, y, b], [l, y + h, b], wallC)
  }
}

/** Fabryka meblościanek: sama wygląda jak meblościanka na wysoki połysk */
export const stolarnia = variants(2, (v, random) => {
  const s = new Shape()
  const [w1, w2, roof] = v ? (['#8a4a2a', '#a8612f', '#8b95a1'] as const) : (['#b5682f', '#c97f42', '#d98a52'] as const)
  patch(s, 0, 0, 1.99, 1.99, '#b3a78f', 0)
  const [z, w, d, h] = [-0.42, 1.8, 0.96, 0.96]
  shell(s, 0, 0, z, w, h, d, w1, '#d9c9a8')
  sawtooth(s, 0, h, z, w, d, 3, 0.34, '#d9c9a8', roof)
  const f = wallOf(0, z, w, d, 0)
  s.as({gloss: 0.8}, q => {
    slab(q, f, 0, 0, w + 0.06, 0.08, 0.07, shade(w1, 0.7))
    slab(q, f, 0, h - 0.05, w + 0.06, 0.07, 0.09, w2)
    for (const a of [-0.88, -0.45, 0.45, 0.88]) slab(q, f, a, 0.08, 0.05, h - 0.13, 0.06, w2, {bottom: false})
    // Szafy z gałkami
    for (const m of [-1, 1]) {
      for (const k of [-0.095, 0.095]) {
        slab(q, f, m * 0.665 + k, 0.1, 0.17, 0.56, 0.03, w2, {bottom: false})
        plate(q, f, m * 0.665 + k, 0.13, 0.12, 0.5, shade(w2, 1.12), 0.033)
        slab(q, f, m * 0.665 + k - Math.sign(k) * 0.05, 0.36, 0.022, 0.05, 0.05, '#e0b04a')
      }
      slab(q, f, m * 0.665, 0.69, 0.36, 0.18, 0.03, shade(w2, 1.05), {bottom: false})
    }
  })
  // Witryna na kryształy i wnęka na telewizor, czyli brama
  glass(s, q => plate(q, f, 0, 0.62, 0.82, 0.24, '#c9a878', 0.02, 0.9))
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    for (let i = 0; i < 9; i++)
      plate(q, f, -0.34 + i * 0.085, 0.64, 0.045, 0.06 + ((i * 5) % 4) * 0.03, i % 3 === 1 ? '#e8f4f6' : '#a9d0d8', 0.024, 0.9)
  })
  s.as({season: 'czysty'}, q => plate(q, f, -0.18, 0.08, 0.42, 0.46, '#3a2a20', 0.012, 0.35))
  glass(s, q => slab(q, f, 0.23, 0.14, 0.32, 0.28, 0.07, '#33363f', {bottom: false}))
  glass(s, q => plate(q, f, 0.21, 0.17, 0.22, 0.2, '#8fc4d4', 0.074, 1))
  sign(s, f, 'MEBLE', 0, 0.57, 0.07, w2, '#ffe0a0', {deep: 0.03, wide: 0.82, pad: 0.012, neon: 0.8})
  // Wazon, zegar i bibelot na dachu szafy
  stack(s, 0.7, h, z - 0.3, 1.1, 0.085)
  panes(s, wallOf(0, z, w, d, 1), [-0.28, 0, 0.28], [0.36], 0.2, 0.3, random, {frame: T.biel, bars: [2, 1]})
  panes(s, wallOf(0, z, w, d, 3), [-0.28, 0, 0.28], [0.36], 0.2, 0.3, random, {frame: T.biel, bars: [2, 1]})
  // Kłody, deski, gotowa szafa i kurier, który jej nie wniesie
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 4 - r; i++)
      s.barrel(-0.62, 0.06 + r * 0.1, 0.42 + i * 0.12 + r * 0.06, 0.058, 0.56, i % 2 ? '#7a5638' : '#8a6340', {
        along: 'x',
        sides: 7,
        cap: '#d9b07a'
      })
  for (let i = 0; i < 5; i++) s.box(0.62, 0.03 + i * 0.045, 0.82, 0.6, 0.032, 0.2, i % 2 ? '#dcb77a' : '#cfa268', {bottom: true})
  for (const x of [0.42, 0.82]) s.box(x, 0, 0.82, 0.05, 0.03, 0.2, T.drewnoC)
  s.box(0.06, 0, 0.56, 0.2, 0.34, 0.14, w2, {top: shade(w2, 1.2)})
  plate(s, wall(0.06, 0.631, 0), 0, 0.02, 0.008, 0.3, shade(w2, 0.6))
  figure(s, -0.1, 0.56, 0.29, '#2f78b0')
  figure(s, 0.22, 0.58, 0.29, '#2f78b0', {hair: '#f0bf2a'})
  parked(s, 0.62, 0.42, 0, 12, 0.96)
  s.box(-0.1, 0, 0.88, 0.3, 0.12, 0.02, T.drewno, {bottom: true})
  return shine(shine(s, -0.1, 0.3, 1.7, '#ffd090', 1.1), 0.62, 0.7, 1, '#ffd090', 0.5)
})

/** Pierogarnia: miska pierogów na dachu i babcia przy taśmie */
export const pierogarnia = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#2f6fa8' : '#2f8a5c'
  patch(s, 0, 0, 1.99, 1.99, '#b8ab94', 0)
  const [z, w, d, h] = [-0.36, 1.74, 1.1, 0.72]
  shell(s, 0, 0, z, w, h, d, '#f2ead8')
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    const long = k % 2 ? d : w
    // Haft ludowy zamiast pasa firmowego
    plate(s, q, 0, h - 0.17, long, 0.12, a, 0.004)
    for (let i = 0; i < Math.round(long / 0.12); i++) {
      const x = -long / 2 + 0.06 + i * 0.12
      s.tri(
        on(q, x - 0.04, h - 0.11, 0.008),
        on(q, x, h - 0.16, 0.008),
        on(q, x + 0.04, h - 0.11, 0.008),
        i % 2 ? '#f0bf2a' : '#cf3a2e'
      ).tri(on(q, x + 0.04, h - 0.11, 0.008), on(q, x, h - 0.06, 0.008), on(q, x - 0.04, h - 0.11, 0.008), i % 2 ? '#f0bf2a' : '#cf3a2e')
    }
    plate(s, q, 0, 0, long, 0.08, shade(a, 0.8), 0.004)
    if (k) panes(s, q, spread(Math.round(long / 0.36), long * 0.94), [0.2], 0.2, 0.24, random, {frame: T.biel, bars: [1, 1], sill: T.biel})
  }
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, -0.4, 0, 0.7, 0.42, a, {door: -0.16, goods: ['#f2dfb0', '#f2dfb0', '#cf3a2e', '#f2dfb0']})
  awning(s, f, -0.4, 0.5, 0.78, a, T.biel, 0.14, 8)
  slab(s, f, 0.44, 0, 0.56, 0.48, 0.02, '#d9d3c4', {bottom: false})
  s.as({season: 'czysty'}, q => plate(q, f, 0.44, 0, 0.48, 0.42, '#5a4030', 0.024, 0.6))
  s.box(0, h, z, w + 0.05, 0.05, d + 0.05, T.biel, {bottom: true, top: '#a8a196'})
  // Miska
  const [bx, bz, y] = [-0.24, z, h + 0.05]
  s.as({season: 'odsniezany', gloss: 0.4}, q => {
    q.lathe(
      bx,
      y,
      bz,
      [
        [0.24, 0],
        [0.26, 0.04],
        [0.5, 0.26],
        [0.56, 0.32],
        [0.52, 0.32],
        [0.44, 0.25],
        [0, 0.25]
      ],
      ['#e9edf0', '#f4f6f7', '#f4f6f7', a, '#e2e8ec', '#d9b98a'],
      14
    )
    const dumpling = (x: number, py: number, k: number, turn: number, tone: string): void => {
      const p = new Shape()
      const n = 6
      const rim = (i: number, r: number, up: number): Vec => [
        Math.cos((i / n) * Math.PI) * r,
        up,
        -Math.sin((i / n) * Math.PI) * r * 0.86 + 0.07
      ]
      for (let i = 0; i < n; i++) {
        p.quad(rim(i, 0.15, 0.03), rim(i + 1, 0.15, 0.03), rim(i + 1, 0.09, 0.1), rim(i, 0.09, 0.1), shade(tone, i % 2 ? 0.96 : 1.04))
        p.quad(rim(i, 0.19, 0.012), rim(i + 1, 0.19, 0.012), rim(i + 1, 0.15, 0.035), rim(i, 0.15, 0.035), shade(tone, i % 2 ? 1.1 : 0.9))
        p.tri([0, 0.12, 0.03], rim(i, 0.09, 0.1), rim(i + 1, 0.09, 0.1), tone)
      }
      p.quad([-0.19, 0.012, 0.07], [0.19, 0.012, 0.07], [0.09, 0.1, 0.07], [-0.09, 0.1, 0.07], shade(tone, 0.92)).tri(
        [-0.09, 0.1, 0.07],
        [0.09, 0.1, 0.07],
        [0, 0.12, 0.03],
        tone
      )
      q.add(p, x, py, k, turn, 1.35)
    }
    for (const [i, [x, py, k, t]] of (
      [
        [-0.22, 0.24, 0.12, 0.3],
        [0.18, 0.24, 0.16, -0.5],
        [0.02, 0.25, -0.2, 2.4],
        [0.24, 0.26, -0.12, 1.2],
        [-0.24, 0.26, -0.12, 3.6],
        [0, 0.34, 0.02, 0.1],
        [0.1, 0.4, -0.06, 2]
      ] as const
    ).entries())
      dumpling(bx + x, y + py, bz + k, t, i % 2 ? '#f2dfb0' : '#ecd49a')
    // Skwarki
    for (let i = 0; i < 9; i++)
      q.box(
        bx + Math.cos(i * 2.3) * (0.1 + (i % 3) * 0.09),
        y + 0.36 + (i % 2) * 0.08 - (i % 3) * 0.03,
        bz + Math.sin(i * 2.3) * (0.1 + (i % 3) * 0.09),
        0.045,
        0.03,
        0.035,
        i % 3 ? '#a8602a' : '#c98a4a'
      )
    // Widelec wbity na stałe
    q.tube(
      [
        [bx + 0.3, y + 0.36, bz + 0.1],
        [bx + 0.72, y + 0.78, bz + 0.18]
      ],
      0.022,
      '#c9d0d6',
      {sides: 4}
    ).tube(
      [
        [bx + 0.72, y + 0.78, bz + 0.18],
        [bx + 0.9, y + 0.96, bz + 0.21]
      ],
      0.035,
      a,
      {sides: 5}
    )
  })
  // Babcia
  figure(s, -0.05, 0.42, 0.34, '#8a4a9a', {hair: a})
  s.box(-0.05, 0.14, 0.46, 0.11, 0.14, 0.02, T.biel).box(0.08, 0.2, 0.46, 0.2, 0.03, 0.03, '#cfa268', {bottom: true})
  for (let i = 0; i < 6; i++) {
    const [x, py, k] = [0.62 + (i % 3) * 0.13, Math.floor(i / 3) * 0.12, 0.84]
    s.box(x, py, k, 0.11, 0.11, 0.13, '#f2ead8', {taper: 0.86}).box(x, py + 0.02, k + 0.062, 0.06, 0.05, 0.01, a)
  }
  parked(s, 0.5, 0.5, -Math.PI / 2 + 0.06, 4, 0.98)
  for (const x of [-0.82, -0.6])
    s.lathe(
      x,
      0,
      0.84,
      [
        [0.07, 0],
        [0.085, 0.09],
        [0.06, 0.2],
        [0, 0.2]
      ],
      ['#d9c9a8', '#e6d9bc', '#f7f3ea'],
      7
    )
  tree(s, -0.78, 0.46, 0.6, 3)
  dumpsters(s, -0.28, 0.86, 1)
  s.cylinder(0.72, h + 0.04, z - 0.3, 0.07, 0.4, '#c9d0d6', {sides: 7})
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 3; i++) q.ico(0.72 + i * 0.05, h + 0.52 + i * 0.12, z - 0.3, 0.06 + i * 0.03, '#f4f6f6', {jag: 0.1, seed: i})
  })
  return shine(shine(s, -0.4, 0.35, 1.6, '#ffd9a0', 1.1), 0.5, 0.5, 1, '#ffd9a0', 0.6)
})

/** Huta: wielki piec, trzy kominy i stołówka, której wszyscy się boją bardziej niż surówki */
export const huta = variants(2, (v, random) => {
  const s = new Shape()
  const brick = v ? '#8d4634' : '#9c5240'
  const steel = '#5a626f'
  patch(s, 0, 0, 2.99, 2.99, '#7f7873', 0)
  // Hala z wysokim świetlikiem
  const [x, z, w, d, h] = [0.52, -0.62, 1.72, 1.4, 1.2]
  shell(s, x, 0, z, w, h, d, brick)
  for (const k of [0, 1, 2] as const) {
    const q = wallOf(x, z, w, d, k)
    const long = k % 2 ? d : w
    if (k !== 0) factoryPanes(s, q, long * 0.94, 0.3, 0.5, '#d9c4a0', random)
    slab(s, q, 0, h - 0.08, long + 0.03, 0.08, 0.04, '#d9c4a0')
    for (let i = 0; i <= Math.round(long / 0.34); i++)
      slab(s, q, (i / Math.round(long / 0.34) - 0.5) * (long - 0.05), 0, 0.05, h, 0.03, shade(brick, 0.85), {bottom: false})
  }
  gableRoof(s, x, h, z, w, 0.34, d, steel, {wall: brick, eave: 0.06, verge: 0.04})
  shell(s, x, h + 0.2, z, w - 0.2, 0.32, 0.34, steel)
  gableRoof(s, x, h + 0.52, z, w - 0.2, 0.1, 0.34, shade(steel, 0.85), {wall: steel, eave: 0.05, verge: 0.03})
  neon(
    s,
    q => {
      for (const m of [1, -1])
        for (let i = 0; i < 6; i++)
          plate(q, wall(x, z + m * 0.17, m > 0 ? 0 : Math.PI), -0.62 + i * 0.25, h + 0.28, 0.19, 0.18, '#ffa040', 0.006)
    },
    0.85
  )
  // Otwarta brama z łuną
  const f = wallOf(x, z, w, d, 0)
  for (const a of [-0.45, 0.3]) {
    slab(s, f, a, 0, 0.56, 0.78, 0.03, steel, {bottom: false})
    neon(s, q => plate(q, f, a, 0, 0.46, 0.7, a < 0 ? '#ff8a2a' : '#ffb04a', 0.034), 0.75)
    for (const k of [-0.15, 0, 0.15]) plate(s, f, a + k, 0, 0.03, 0.7, '#4a3a30', 0.036)
  }
  // Wielki piec z rurami
  const [px, pz] = [-0.9, -0.62]
  s.cylinder(px, 0, pz, 0.42, 0.14, '#6a645f', {sides: 10})
  s.lathe(
    px,
    0.14,
    pz,
    [
      [0.34, 0],
      [0.38, 0.3],
      [0.27, 0.95],
      [0.2, 1.3],
      [0.24, 1.36],
      [0.24, 1.5],
      [0.1, 1.6],
      [0.1, 1.86],
      [0, 1.86]
    ],
    ['#7a4a38', '#8a5642', '#7a4a38', steel, steel, '#6a7280', steel],
    10
  )
  for (const y of [0.42, 0.78, 1.14]) s.cylinder(px, 0.14 + y, pz, 0.385 - y * 0.12, 0.035, T.stal, {sides: 10})
  neon(s, q => q.cylinder(px, 0.2, pz, 0.36, 0.05, '#ff8a2a', {sides: 10}).box(px, 0.14, pz + 0.36, 0.14, 0.12, 0.04, '#ffc24a'))
  for (const t of [0.6, 2.4, 4.0]) {
    const [cx, cz] = [px + Math.cos(t) * 0.3, pz + Math.sin(t) * 0.3]
    s.tube(
      [
        [px + Math.cos(t) * 0.08, 1.9, pz + Math.sin(t) * 0.08],
        [cx, 1.92, cz],
        [px + Math.cos(t) * 0.5, 1.2, pz + Math.sin(t) * 0.46],
        [px + Math.cos(t) * 0.52, 0.2, pz + Math.sin(t) * 0.48]
      ],
      0.05,
      '#8b94a1',
      {sides: 6}
    )
  }
  // Skip z koksem
  s.tube(
    [
      [-0.42, 0.06, 0.5],
      [px + 0.1, 1.78, pz + 0.12]
    ],
    0.05,
    steel,
    {sides: 4}
  )
  for (const t of [0.25, 0.55, 0.85]) s.box(-0.42 + (px + 0.52) * t, 0, 0.5 + (pz - 0.38) * t, 0.03, 0.06 + 1.7 * t, 0.03, steel)
  s.box(-0.62, 0.78, 0.06, 0.14, 0.12, 0.14, '#e0b32c', {bottom: true, top: '#33343c'})
  // Rynna z surówką i kadź
  neon(s, q => q.quad([-0.9, 0.145, -0.24], [-0.82, 0.145, -0.24], [-0.6, 0.1, 0.12], [-0.68, 0.1, 0.12], '#ffb03a'))
  s.cylinder(-0.62, 0, 0.2, 0.12, 0.17, T.stal, {sides: 8, r2: 0.15})
  neon(s, q => q.cylinder(-0.62, 0.16, 0.2, 0.12, 0.02, '#ffc24a', {sides: 8}))
  for (const [i, k] of [-0.1, 0.44, 0.98].entries()) stack(s, k, 0, -1.34, 2.5 + (i === 1 ? 0.35 : 0), 0.125, brick)
  // Hałdy, stal, tory zakładowe
  for (const [i, [hx, hz, r, c]] of (
    [
      [-1.12, 0.52, 0.3, '#33343c'],
      [-1.08, 1.08, 0.27, '#a5563f'],
      [-0.62, 0.88, 0.22, '#33343c']
    ] as const
  ).entries())
    s.lathe(
      hx,
      0,
      hz,
      [
        [r, 0],
        [r * 0.72, r * 0.42],
        [r * 0.2, r * 0.74],
        [0, r * 0.76]
      ],
      [c, shade(c, 1.15), shade(c, 1.3)],
      8,
      i
    )
  for (let i = 0; i < 5; i++)
    s.barrel(0.32, 0.045 + (i > 2 ? 0.08 : 0), 0.5 + (i % 3) * 0.1 + (i > 2 ? 0.05 : 0), 0.045, 0.6, '#a8b0b8', {
      along: 'x',
      sides: 7,
      cap: '#5a626f'
    })
  for (let i = 0; i < 6; i++)
    s.box(0.95 + (i % 2) * 0.24, 0.02 + Math.floor(i / 2) * 0.06, 0.62, 0.21, 0.05, 0.36, i % 3 ? '#8b94a1' : '#a8b0b8', {bottom: true})
  for (const m of [-0.08, 0.08]) s.box(0.1, 0, 1.18 + m, 2.6, 0.04, 0.02, '#c3c9d2')
  for (let i = 0; i < 14; i++) s.box(-1.12 + i * 0.19, 0, 1.18, 0.07, 0.02, 0.28, '#6b4a33')
  s.box(-0.1, 0.05, 1.18, 0.52, 0.18, 0.24, '#7a4a38', {bottom: true, top: '#33343c'}).box(0.5, 0.05, 1.18, 0.52, 0.18, 0.24, '#5a626f', {
    bottom: true,
    top: '#a5563f'
  })
  for (const k of [-0.28, 0.08, 0.32, 0.68])
    for (const m of [-0.09, 0.09]) s.barrel(k, 0.055, 1.18 + m, 0.05, 0.03, T.czern, {along: 'z', sides: 7})
  // Suwnica
  for (const k of [0.36, 0.86]) s.box(1.36, 0, k, 0.05, 0.94, 0.05, '#e0b32c').box(0.06, 0, k, 0.05, 0.94, 0.05, '#e0b32c')
  for (const k of [0.36, 0.86]) s.box(0.71, 0.9, k, 1.36, 0.06, 0.04, '#e0b32c', {bottom: true})
  s.box(0.56, 0.94, 0.61, 0.09, 0.08, 0.6, '#cf3a2e', {bottom: true})
    .box(0.56, 0.34, 0.61, 0.008, 0.62, 0.008, T.czern)
    .box(0.56, 0.26, 0.61, 0.24, 0.05, 0.05, '#a8b0b8', {bottom: true})
  figure(s, 0.0, 0.62, 0.3, '#33506b', {hair: '#f0bf2a'})
  figure(s, -0.3, 0.7, 0.3, '#33506b', {hair: '#f0bf2a'})
  figure(s, -0.4, 0.94, 0.3, '#e5822c', {hair: T.biel})
  s.box(-1.3, 0, 1.34, 0.26, 0.3, 0.2, '#d9d3c4', {top: '#c65f3b'})
  glass(s, q => plate(q, wall(-1.3, 1.441, 0), 0, 0.14, 0.16, 0.1, T.szyba, 0.004, 1))
  return shine(shine(shine(s, 0.4, 0.3, 2, '#ff9a4a', 1.6), px, -0.1, 1.8, '#ff8a3a', 1.6), 0.4, 1.1, 1.5, '#ffd0a0', 0.6)
})

/** Pracownia bursztynu: na dachu bryłka z komarem wielkości kota */
export const jubiler = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#5a3f6a' : '#1d3157'
  paving(s, 0, 0, 0.99, 0.99, 0.165, '#cfc6b2')
  const [z, w, d, h] = [-0.14, 0.84, 0.58, 0.58]
  shell(s, 0, 0, z, w, h, d, '#f2eee4')
  const f = wallOf(0, z, w, d, 0)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    const long = k % 2 ? d : w
    plate(s, q, 0, 0, long, 0.07, a, 0.004)
    for (const m of [-1, 1]) slab(s, q, m * (long / 2 - 0.03), 0, 0.06, h, 0.02, '#e0c98a', {bottom: false})
  }
  for (const m of [-1, 1]) {
    slab(s, f, m * 0.22, 0.08, 0.26, 0.32, 0.02, a, {bottom: false})
    glass(s, q => plate(q, f, m * 0.22, 0.1, 0.22, 0.27, '#a9c4cc', 0.023, 1))
    s.as({gloss: 0.9, season: 'czysty', glow: 0.7}, q => {
      for (let i = 0; i < 4; i++)
        plate(q, f, m * 0.22 - 0.08 + i * 0.053, 0.13 + (i % 2) * 0.05, 0.03, 0.035, nth(['#f0a02a', '#ffd24a', '#d8781a'], i), 0.026, 0.8)
    })
    awning(s, f, m * 0.22, 0.45, 0.3, a, '#e0c98a', 0.1, 4)
  }
  door(s, f, 0, a, {wide: 0.13, h: 0.36, frame: '#e0c98a'})
  slab(s, f, 0, 0.47, w, 0.1, 0.03, a)
  sign(s, wall(0, z + d / 2 + 0.03, 0), 'BURSZTYN', 0, 0.52, 0.06, null, '#ffd98a', {neon: 1})
  for (const k of [1, 3] as const) pane(s, wallOf(0, z, w, d, k), 0, 0.14, 0.18, 0.2, random, {frame: a, bars: [1, 1]})
  flatRoof(s, 0, h, z, w, d, '#e0c98a', {h: 0.05, floor: a})
  s.as({gloss: 1, season: 'odsniezany', glow: 0.7}, q => {
    q.ico(0, h + 0.24, z, 0.25, ['#f0a02a', '#ffbe4a', '#d8881f', '#f6ae38'], {jag: 0.16, squash: 0.92, seed: 7 + v})
    q.ico(0.24, h + 0.07, z + 0.12, 0.075, ['#f0a02a', '#d8881f'], {jag: 0.2, seed: 3}).ico(
      -0.25,
      h + 0.06,
      z - 0.1,
      0.07,
      ['#ffbe4a', '#d8881f'],
      {jag: 0.2, seed: 5}
    )
  })
  // Komar
  s.as({season: 'czysty'}, q => {
    const k = z + 0.235
    q.box(0, h + 0.2, k, 0.03, 0.09, 0.02, '#3a2414', {bottom: true})
      .box(0, h + 0.29, k, 0.035, 0.035, 0.02, '#3a2414')
      .box(0.0, h + 0.325, k + 0.006, 0.006, 0.05, 0.008, '#3a2414')
    for (const m of [-1, 1])
      for (const y of [0.21, 0.24, 0.27])
        q.quad(
          [m * 0.01, h + y, k + 0.01],
          [m * 0.075, h + y - 0.04, k + 0.004],
          [m * 0.075, h + y - 0.032, k + 0.004],
          [m * 0.01, h + y + 0.008, k + 0.01],
          '#3a2414'
        ).quad(
          [m * 0.075, h + y - 0.04, k + 0.004],
          [m * 0.01, h + y, k + 0.01],
          [m * 0.01, h + y + 0.008, k + 0.01],
          [m * 0.075, h + y - 0.032, k + 0.004],
          '#3a2414'
        )
  })
  flowers(s, -0.28, 0.38, 0.28, 0.09, 4, ['#f0bf2a', '#f2eee4'])
  figure(s, 0.24, 0.34, 0.29, '#8a2a4a', {hair: '#c98a3f'})
  globe(s, 0.42, 0.4, 0.42)
  bin(s, -0.45, 0.2, a)
  return shine(shine(s, 0, 0.32, 1.2, '#ffc24a', 1), 0, z, 0.9, '#ffb03a', 0.6)
})

const log = (s: Shape, x: number, y: number, z: number, r: number, l: number, along: 'x' | 'z', i: number): Shape =>
  s.barrel(x, y, z, r, l, i % 2 ? '#7a5638' : '#8a6340', {along, sides: 7, cap: i % 3 ? '#d9b07a' : '#e6c08a'})

/** Tartak: piła, deski, trociny w kanapkach */
export const wyrab = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 1.99, 1.99, '#c4a878', 0)
  const roof = v ? '#4f6a52' : '#c65f3b'
  // Otwarta wiata z traczem
  const [x, z, w, d, h] = [0.14, -0.38, 1.36, 0.86, 0.66]
  for (const i of [-1, 0, 1])
    for (const k of [-1, 1]) s.box(x + (i * (w - 0.08)) / 2, 0, z + (k * (d - 0.08)) / 2, 0.07, h, 0.07, T.drewnoC)
  s.box(x, 0, z - d / 2 + 0.03, w, h, 0.04, '#a8793f')
  for (let i = 1; i < 11; i++)
    for (const m of [0, 1])
      plate(s, wall(x, z - d / 2 + (m ? 0.05 : 0.01), m ? 0 : Math.PI), (i / 11 - 0.5) * w, 0, 0.01, h, '#7a5630', 0.002)
  gableRoof(s, x, h, z, w, 0.4, d, roof, {wall: '#b5854a', eave: 0.1, verge: 0.07})
  // Piła tarczowa większa od rozsądku
  s.box(x, 0, z + 0.05, 1.2, 0.2, 0.3, '#5a626f', {top: '#7a828f'})
  const saw = new Shape()
  const n = 14
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number, zz: number): Vec => [Math.cos((k / n) * TAU) * r, Math.sin((k / n) * TAU) * r, zz]
    saw
      .tri([0, 0, 0.01], p(i, 0.24, 0.01), p(i + 1, 0.24, 0.01), i % 2 ? '#c9d0d6' : '#dfe4e8')
      .tri([0, 0, -0.01], p(i + 1, 0.24, -0.01), p(i, 0.24, -0.01), i % 2 ? '#a8b0b8' : '#b9c0c6')
    saw
      .tri(p(i, 0.24, 0), p(i + 0.9, 0.29, 0), p(i + 1, 0.24, 0), '#eef2f4')
      .tri(p(i + 1, 0.24, 0), p(i + 0.9, 0.29, 0), p(i, 0.24, 0), '#c9d0d6')
  }
  saw.barrel(0, 0, 0, 0.05, 0.05, '#cf3a2e', {along: 'z', sides: 7})
  spin(s, {shape: saw, x: x - 0.1, y: 0.3, z: z + 0.22, axis: 'z', spins: 900})
  log(s, x + 0.3, 0.27, z + 0.05, 0.07, 0.6, 'x', 1)
  log(s, x - 0.48, 0.27, z + 0.05, 0.07, 0.3, 'x', 2)
  // Biuro i kot
  shell(s, -0.78, 0, -0.62, 0.34, 0.42, 0.5, '#c98f56')
  gableRoof(s, -0.78, 0.42, -0.62, 0.34, 0.2, 0.5, roof, {along: 'z', wall: '#c98f56', eave: 0.05, verge: 0.04})
  door(s, wall(-0.78, -0.37, 0), 0.06, '#3f6f5a', {wide: 0.13, h: 0.32})
  pane(s, wall(-0.78, -0.37, 0), -0.09, 0.14, 0.09, 0.12, random, {frame: T.biel})
  // Kłody
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 6 - r; i++) log(s, -0.5, 0.07 + r * 0.115, 0.2 + i * 0.135 + r * 0.067, 0.066, 0.78, 'x', i + r)
  for (const k of [0.14, 0.95]) s.box(-0.5, 0, k, 0.05, 0.34, 0.03, T.drewnoC)
  // Deski w sztaplach i trociny
  for (const [bx, bz, m] of [
    [0.3, 0.36, 7],
    [0.76, 0.4, 5]
  ] as const)
    for (let i = 0; i < m; i++)
      s.box(bx, 0.03 + i * 0.048, bz, 0.38, 0.032, 0.3, i % 2 ? '#e6c48a' : '#d9b07a', {bottom: true}).box(
        bx - 0.14,
        i * 0.048,
        bz,
        0.03,
        0.03,
        0.3,
        T.drewno
      )
  s.lathe(
    0.86,
    0,
    -0.1,
    [
      [0.12, 0],
      [0.09, 0.09],
      [0, 0.17]
    ],
    ['#ecd29a', '#f2dfb0'],
    8
  )
  parked(s, 0.46, 0.8, 0, 5, 0.96)
  for (let i = 0; i < 3; i++) log(s, 0.27, 0.27 + (i > 1 ? 0.06 : 0), 0.77 + (i % 2) * 0.08 + (i > 1 ? 0.04 : 0), 0.036, 0.4, 'x', i)
  figure(s, 0.04, 0.12, 0.29, '#cf3a2e', {hair: '#f0bf2a'})
  figure(s, 0.6, 0.12, 0.29, '#cf5a2e', {hair: '#f0bf2a'})
  for (const [tx, tz, k] of [
    [0.88, -0.86, 1],
    [-0.88, -0.16, 0]
  ] as const)
    s.cylinder(tx, 0, tz, 0.075, 0.09, '#8a6340', {sides: 7, top: k ? '#e6c08a' : '#d9b07a'})
  tree(s, 0.9, -0.62, 0.8, 4, 'swierk')
  return shine(shine(s, x, 0.1, 1.5, '#ffd9a0', 1), -0.78, -0.2, 0.7, '#ffc27a', 0.5)
})

/** Kopalnia: szyb z kręcącymi się kołami, orkiestra dęta i łaźnia łańcuszkowa */
export const kopalnia = variants(2, (v, random) => {
  const s = new Shape()
  const brick = v ? '#a5563f' : '#93483a'
  const green = v ? '#c9352a' : '#2f6f5a'
  patch(s, 0, 0, 1.99, 1.99, '#85807a', 0)
  // Wieża zastrzałowa
  const [x, z, h] = [-0.44, -0.5, 2.1]
  const leg = (a: Vec, b: Vec, r = 0.032): Shape => s.tube([a, b], r, green, {sides: 4})
  for (const [i, k] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    leg([x + i * 0.22, 0, z + k * 0.2], [x + i * 0.12, h, z + k * 0.13])
  for (const [y, m] of [
    [0.5, 0.195],
    [1.0, 0.17],
    [1.5, 0.148]
  ] as const) {
    for (const k of [-1, 1])
      s.box(x, y, z + k * m * 0.93, m * 2, 0.03, 0.03, green, {bottom: true}).box(x + k * m, y, z, 0.03, 0.03, m * 1.86, green, {
        bottom: true
      })
    for (const k of [-1, 1]) leg([x - m * 1.06, y - 0.48, z + k * m], [x + m * 0.95, y + 0.02, z + k * m * 0.93], 0.014)
  }
  for (const k of [-0.13, 0.13]) leg([x + 0.95, 0, z + k * 1.6], [x + 0.1, h - 0.04, z + k], 0.04)
  s.box(x + 0.52, 0.86, z, 0.05, 0.03, 0.36, green, {bottom: true})
  s.box(x, h, z, 0.4, 0.05, 0.4, '#4b505b', {bottom: true})
  for (const k of [-0.19, 0.19])
    s.box(x, h + 0.05, z + k, 0.36, 0.012, 0.012, T.zolty, {bottom: true})
      .box(x - 0.18, h + 0.05, z + k, 0.012, 0.09, 0.012, T.zolty)
      .box(x + 0.18, h + 0.05, z + k, 0.012, 0.09, 0.012, T.zolty)
  const wheel = new Shape()
  const n = 12
  wheel.tube(
    Array.from({length: n + 1}, (_, i) => [Math.cos((i / n) * TAU) * 0.25, Math.sin((i / n) * TAU) * 0.25, 0] as const),
    0.022,
    '#33363f',
    {sides: 4, caps: false}
  )
  for (let i = 0; i < 6; i++)
    wheel.tube(
      [
        [0, 0, 0],
        [Math.cos((i / 6) * TAU) * 0.25, Math.sin((i / 6) * TAU) * 0.25, 0]
      ],
      0.012,
      i ? '#5a626f' : '#f0bf2a',
      {sides: 3, caps: false}
    )
  wheel.barrel(0, 0, 0, 0.04, 0.05, '#33363f', {along: 'z', sides: 7})
  for (const [k, sp] of [
    [-0.07, 120],
    [0.07, -120]
  ] as const)
    spin(s, {shape: wheel, x: x + 0.02, y: h + 0.3, z: z + k, axis: 'z', spins: sp})
  for (const m of [-1, 1])
    s.tube(
      [
        [x - 0.12, h + 0.04, z + m * 0.14],
        [x + 0.02, h + 0.3, z + m * 0.12],
        [x + 0.16, h + 0.04, z + m * 0.14]
      ],
      0.018,
      green,
      {sides: 4}
    )
  // Budynek nadszybia
  shell(s, x, 0, z, 0.62, 0.56, 0.56, brick)
  gableRoof(s, x, 0.56, z, 0.62, 0.16, 0.56, '#8b95a1', {wall: brick, eave: 0.04, verge: 0.03})
  // Maszynownia z lin i cechownia
  shell(s, 0.6, 0, -0.5, 0.66, 0.86, 0.72, brick)
  gableRoof(s, 0.6, 0.86, -0.5, 0.66, 0.34, 0.72, '#8b95a1', {along: 'z', wall: brick, eave: 0.06, verge: 0.04})
  const f = wall(0.6, -0.14, 0)
  for (const a of [-0.16, 0.16]) {
    plate(s, f, a, 0.2, 0.2, 0.46, '#d9c4a0', 0.005)
    glass(s, q => plate(q, f, a, 0.23, 0.15, 0.4, T.szyba, 0.009, 1))
    plate(s, f, a, 0.42, 0.15, 0.014, '#d9c4a0', 0.012)
    plate(s, f, a, 0.23, 0.014, 0.4, '#d9c4a0', 0.012)
  }
  sign(s, f, 'SZCZĘŚĆ BOŻE', 0, 0.78, 0.06, null, '#ffe0a0', {neon: 0.8})
  factoryPanes(s, wall(0.93, -0.5, Math.PI / 2), 0.68, 0.24, 0.4, '#d9c4a0', random)
  stack(s, 0.78, 0, -0.93 + 0.12, 1.7, 0.085, brick)
  // Przenośnik, hałda i wagoniki
  s.tube(
    [
      [x + 0.12, 0.4, z + 0.3],
      [-0.5, 0.72, 0.42]
    ],
    0.05,
    '#e0b32c',
    {sides: 4}
  )
  for (const t of [0.55, 0.95]) s.box(x + 0.12 - 0.18 * t, 0, z + 0.3 + 0.62 * t, 0.03, 0.4 + 0.3 * t, 0.03, T.stal)
  s.lathe(
    -0.56,
    0,
    0.56,
    [
      [0.36, 0],
      [0.27, 0.16],
      [0.1, 0.34],
      [0, 0.37]
    ],
    ['#2b2c33', '#393a42', '#4a4b54'],
    9
  )
  for (const m of [-0.06, 0.06]) s.box(0.42, 0, 0.36 + m, 1.06, 0.022, 0.016, '#c3c9d2')
  for (let i = 0; i < 4; i++) {
    const px = 0.04 + i * 0.24
    s.box(px, 0.045, 0.36, 0.19, 0.1, 0.15, i % 2 ? '#7a4a38' : '#5a626f', {taper: 1.15, bottom: true}).lathe(
      px,
      0.145,
      0.36,
      [
        [0.085, 0],
        [0.04, 0.05],
        [0, 0.06]
      ],
      '#2b2c33',
      6
    )
    for (const k of [-0.06, 0.06])
      s.barrel(px - 0.05, 0.03, 0.36 + k, 0.03, 0.02, T.czern, {along: 'z', sides: 6}).barrel(
        px + 0.05,
        0.03,
        0.36 + k,
        0.03,
        0.02,
        T.czern,
        {along: 'z', sides: 6}
      )
  }
  // Orkiestra: pióropusze i jedna tuba na wszystkich
  for (let i = 0; i < 5; i++) {
    const [px, pz] = [0.12 + i * 0.15, 0.68 + (i % 2) * 0.1]
    figure(s, px, pz, 0.29, '#22242b', {hair: '#22242b'})
    s.box(px, 0.3, pz, 0.024, 0.09, 0.024, i === 2 ? '#cf3a2e' : '#f2eee4', {taper: 1.4})
    s.box(px, 0.13, pz + 0.05, 0.08, 0.05, 0.05, '#e0b04a', {bottom: true})
  }
  s.lathe(
    0.72,
    0.2,
    0.74,
    [
      [0.02, 0],
      [0.03, 0.1],
      [0.09, 0.17],
      [0, 0.15]
    ],
    '#e0b04a',
    8
  )
  s.lathe(
    -0.9,
    0,
    0.9,
    [
      [0.05, 0],
      [0.05, 0.1],
      [0, 0.14]
    ],
    '#f0bf2a',
    6
  )
  globe(s, -0.08, 0.86, 0.5)
  return shine(shine(shine(s, 0.6, 0.1, 1.4, '#ffd090', 1), x, 0, 1.2, '#ffd090', 0.7), 0.4, 0.75, 1.1, '#ffe0a8', 0.6)
})

/** Kopalnia rudy: dziura w tarasach, koparka i punkt widokowy z leżakiem */
export const odkrywka = variants(2, v => {
  const s = new Shape()
  const rust = v ? '#b5684a' : '#c47a4a'
  // Tarasy usypane ponad ziemią, bo teren pod spodem jest wspólny
  const n = 13
  const [cx, cz] = [-0.04, -0.06]
  const p = (i: number, r: number, y: number): Vec => {
    const k = r * (1 + 0.06 * Math.sin(i * 2.7) + 0.04 * Math.cos(i * 1.3))
    return [cx + Math.cos((i / n) * TAU) * k, y, cz - Math.sin((i / n) * TAU) * k * 0.96]
  }
  patch(s, 0, 0, 1.99, 1.99, '#b59a72', 0)
  const rings = [
    [0.9, 0.01],
    [0.8, 0.36],
    [0.72, 0.36],
    [0.66, 0.25],
    [0.55, 0.24],
    [0.5, 0.13],
    [0.38, 0.12],
    [0.34, 0.025]
  ] as const
  for (let j = 1; j < rings.length; j++) {
    const [[r0, y0], [r1, y1]] = [rings[j - 1]!, rings[j]!]
    for (let i = 0; i < n; i++)
      s.quad(
        p(i, r0, y0),
        p(i + 1, r0, y0),
        p(i + 1, r1, y1),
        p(i, r1, y1),
        shade(j % 2 ? (j === 1 ? '#a8925f' : rust) : '#d99a68', 0.92 + ((i * 7 + j) % 4) * 0.05)
      )
  }
  for (let i = 0; i < n; i++) s.tri([cx, 0.022, cz], p(i, 0.34, 0.025), p(i + 1, 0.34, 0.025), i % 2 ? '#a5583a' : '#b0623f')
  // Koparka
  const dig = new Shape()
  for (const k of [-0.085, 0.085]) dig.bevel(0, 0, k, 0.3, 0.075, 0.06, '#33363f', {r: 0.025})
  dig
    .box(0, 0.075, 0, 0.12, 0.03, 0.12, '#4b505b')
    .box(-0.03, 0.1, 0, 0.27, 0.12, 0.18, '#f0b52a', {top: '#d99a1a'})
    .box(0.07, 0.1, 0.045, 0.11, 0.18, 0.09, '#f0b52a')
  glass(dig, q =>
    plate(
      plate(q, wall(0.07, 0.09, 0), 0, 0.17, 0.08, 0.085, T.szyba, 0.004),
      wall(0.125, 0.045, Math.PI / 2),
      0,
      0.17,
      0.07,
      0.085,
      T.szyba,
      0.004
    )
  )
  dig
    .tube(
      [
        [0.08, 0.16, -0.03],
        [0.24, 0.36, -0.03],
        [0.42, 0.26, -0.03]
      ],
      0.026,
      '#f0b52a',
      {sides: 4}
    )
    .tube(
      [
        [0.42, 0.26, -0.03],
        [0.4, 0.09, -0.03]
      ],
      0.02,
      '#f0b52a',
      {sides: 4}
    )
    .box(0.37, 0.03, -0.03, 0.09, 0.08, 0.1, '#5a626f', {taper: 1.2, bottom: true})
  s.add(dig, -0.18, 0.024, -0.02, 0.5, 0.94)
  // Wywrotka jedzie po rampie
  const truck = new Shape()
  truck
    .box(-0.06, 0.09, 0, 0.3, 0.13, 0.2, '#2f78b0', {taper: 1.15, bottom: true})
    .box(-0.06, 0.21, 0, 0.27, 0.04, 0.18, '#a5583a', {taper: 0.7})
    .box(0.17, 0.07, 0, 0.13, 0.18, 0.18, '#f2eee4')
  glass(truck, q => plate(q, wall(0.236, 0, Math.PI / 2), 0, 0.15, 0.14, 0.08, T.szyba, 0.004))
  for (const x of [-0.14, 0.02, 0.17])
    for (const k of [-0.085, 0.085]) truck.barrel(x, 0.05, k, 0.05, 0.04, T.czern, {along: 'z', sides: 8})
  s.add(truck, 0.2, 0.024, 0.14, 2.6, 0.9)
  s.lathe(
    0.1,
    0.02,
    -0.24,
    [
      [0.12, 0],
      [0.07, 0.07],
      [0, 0.11]
    ],
    ['#a5452a', '#b5553a'],
    7
  )
  // Leżak z widokiem, tablica i ostrzeżenia
  s.box(0.6, 0.36, 0.52, 0.13, 0.015, 0.16, T.drewno, {bottom: true})
  figure(s, 0.62, 0.48, 0.28, '#2f8a5c', {y: 0.36})
  s.box(-0.66, 0, 0.78, 0.3, 0.32, 0.24, '#d9cdb8', {top: '#c65f3b'})
  glass(s, q => plate(q, wall(-0.66, 0.901, 0), 0, 0.14, 0.18, 0.1, T.szyba, 0.004, 1))
  for (let i = 0; i < 8; i++) {
    const [x, , z] = p(i * 1.6 + 0.3, 0.86, 0)
    s.box(Math.max(-0.96, Math.min(0.96, x * 1.08)), 0, Math.max(-0.96, Math.min(0.96, z * 1.08)), 0.03, 0.17, 0.03, T.biel, {
      top: T.czerwien
    }).box(Math.max(-0.96, Math.min(0.96, x * 1.08)), 0.08, Math.max(-0.96, Math.min(0.96, z * 1.08)), 0.032, 0.04, 0.032, T.czerwien)
  }
  for (const x of [0.34, 0.74]) s.box(x, 0, 0.92, 0.025, 0.34, 0.025, T.stal)
  s.box(0.54, 0.2, 0.92, 0.5, 0.16, 0.03, '#f0bf2a', {bottom: true})
  sign(s, wall(0.54, 0.936, 0), 'UWAGA DÓŁ', 0, 0.28, 0.065, null, T.czern, {neon: 0.15})
  figure(s, -0.36, 0.86, 0.29, T.pomarancz, {hair: '#f0bf2a'})
  parked(s, 0.02, 0.9, 0, 1, 0.8)
  return shine(shine(s, cx, cz, 1.4, '#ffd9a0', 0.8), 0.4, 0.8, 0.8, '#ffe0a8', 0.5)
})

/** Gospodarstwo: Bizon w zbożu, silos i kogut, który ma w nosie strefy czasowe */
export const kombajn = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 1.99, 1.99, '#c9a85a', 0)
  // Zboże: z jednej strony ściernisko, z drugiej łan
  s.as({season: 'zboze', sway: 0.5}, q => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 10; j++) {
        if (j < 4 && i > 2) continue
        q.box(-0.9 + j * 0.105, 0, 0.18 + i * 0.105, 0.07, 0.17 + ((i * 7 + j * 5) % 4) * 0.012, 0.07, '#d9a93a', {
          taper: 1.25,
          top: '#ecc65a'
        })
      }
  })
  for (let i = 0; i < 4; i++) patch(s, -0.72, 0.52 + i * 0.12, 0.4, 0.03, '#b08a3f', 2)
  // Kombajn
  const m = new Shape()
  const red = v ? '#e0a02c' : '#cf3a2e'
  m.box(-0.1, 0.12, 0, 0.44, 0.22, 0.26, red, {bottom: true, top: shade(red, 0.8)})
    .box(-0.18, 0.34, 0, 0.26, 0.07, 0.22, shade(red, 1.15), {taper: 0.85})
    .box(0.18, 0.14, 0, 0.14, 0.3, 0.2, '#f2eee4', {taper: 0.94})
  glass(m, q =>
    plate(
      plate(
        plate(q, wall(0.249, 0, Math.PI / 2), 0, 0.27, 0.16, 0.14, T.szyba, 0.004),
        wall(0.18, 0.099, 0),
        0,
        0.27,
        0.11,
        0.14,
        T.szyba,
        0.004
      ),
      wall(0.18, -0.099, Math.PI),
      0,
      0.27,
      0.11,
      0.14,
      T.szyba,
      0.004
    )
  )
  m.box(0.18, 0.44, 0, 0.18, 0.025, 0.24, red, {bottom: true})
  for (const k of [-0.15, 0.15])
    m.barrel(0.1, 0.1, k, 0.1, 0.07, T.czern, {along: 'z', sides: 9, cap: '#f0bf2a'}).barrel(-0.24, 0.06, k * 0.85, 0.06, 0.05, T.czern, {
      along: 'z',
      sides: 8,
      cap: '#f0bf2a'
    })
  m.tube(
    [
      [-0.1, 0.36, -0.1],
      [-0.2, 0.52, -0.24],
      [-0.22, 0.5, -0.4]
    ],
    0.028,
    '#f0bf2a',
    {sides: 5}
  )
  m.box(0.36, 0.03, 0, 0.12, 0.08, 0.54, red, {bottom: true})
  s.add(m, -0.36, 0.012, 0.58, 0, 1)
  const reel = new Shape()
  for (let i = 0; i < 5; i++)
    reel.box(Math.cos((i / 5) * TAU) * 0.075, Math.sin((i / 5) * TAU) * 0.075 - 0.01, 0, 0.018, 0.02, 0.52, '#f0bf2a', {bottom: true})
  for (const k of [-0.25, 0, 0.25])
    for (let i = 0; i < 5; i++)
      reel.tube(
        [
          [0, 0, k],
          [Math.cos((i / 5) * TAU) * 0.075, Math.sin((i / 5) * TAU) * 0.075, k]
        ],
        0.006,
        T.stal,
        {sides: 3, caps: false}
      )
  spin(s, {shape: reel, x: 0.09, y: 0.15, z: 0.58, axis: 'z', spins: -260})
  // Stodoła i dom
  shell(s, -0.42, 0, -0.56, 0.92, 0.62, 0.64, v ? '#7a4a34' : '#b8613f')
  gableRoof(s, -0.42, 0.62, -0.56, 0.92, 0.46, 0.64, '#5a5650', {wall: '#b8613f', eave: 0.08, verge: 0.06})
  const f = wall(-0.42, -0.24, 0)
  slab(s, f, 0, 0, 0.42, 0.5, 0.02, T.biel, {bottom: false})
  for (const k of [-0.1, 0.1]) {
    slab(s, f, k, 0.02, 0.185, 0.46, 0.03, '#7a4a34', {bottom: false})
    const [l, r, b, t] = [k - 0.08, k + 0.08, 0.05, 0.45]
    s.quad(on(f, l, b, 0.034), on(f, l + 0.02, b, 0.034), on(f, r, t, 0.034), on(f, r - 0.02, t, 0.034), T.biel).quad(
      on(f, r - 0.02, b, 0.034),
      on(f, r, b, 0.034),
      on(f, l + 0.02, t, 0.034),
      on(f, l, t, 0.034),
      T.biel
    )
  }
  pane(s, wall(0.041, -0.56, Math.PI / 2), 0, 0.68, 0.14, 0.14, random, {frame: T.biel, bars: [1, 1]})
  shell(s, 0.68, 0, -0.58, 0.5, 0.42, 0.5, '#efe6d2')
  gableRoof(s, 0.68, 0.42, -0.58, 0.5, 0.3, 0.5, '#c65f3b', {along: 'z', wall: '#efe6d2', eave: 0.06, verge: 0.04})
  door(s, wall(0.68, -0.33, 0), 0.08, '#3f6f8f', {roof: '#c65f3b'})
  pane(s, wall(0.68, -0.33, 0), -0.12, 0.14, 0.12, 0.15, random, {frame: T.biel, shutters: '#3f6f8f', flowers: true})
  // Silosy
  for (const [x, z, r, h] of [
    [0.24, -0.76, 0.13, 1.1],
    [0.24, -0.46, 0.1, 0.8]
  ] as const) {
    s.cylinder(x, 0, z, r, h, '#c3cad0', {sides: 9})
    for (let i = 1; i < 5; i++) s.cylinder(x, (h * i) / 5, z, r + 0.006, 0.02, '#a3abb2', {sides: 9})
    s.lathe(
      x,
      h,
      z,
      [
        [r + 0.015, 0],
        [r * 0.4, r * 0.7],
        [0, r * 0.85]
      ],
      ['#dfe4e8', '#c3cad0'],
      9
    )
  }
  // Podwórko: baloty, kury, pies na łańcuchu wyobraźni
  for (let i = 0; i < 5; i++)
    s.barrel(0.42 + (i % 3) * 0.2 + (i > 2 ? 0.1 : 0), 0.1 + (i > 2 ? 0.17 : 0), 0.84, 0.095, 0.17, '#e0b84f', {
      along: 'z',
      sides: 9,
      cap: '#ecc96a'
    })
  lawn(s, 0.6, 0.1, 0.74, 0.6, '#8aae4a')
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++)
      q.box(0.4 + ((i * 0.23) % 0.5), 0.02, 0.02 + ((i * 0.17) % 0.3), 0.05, 0.045, 0.032, i % 3 ? '#f2eee4' : '#a8602a', {taper: 0.75})
        .box(0.42 + ((i * 0.23) % 0.5), 0.06, 0.02 + ((i * 0.17) % 0.3), 0.022, 0.03, 0.02, i % 3 ? '#f2eee4' : '#a8602a')
        .box(0.42 + ((i * 0.23) % 0.5), 0.09, 0.02 + ((i * 0.17) % 0.3), 0.014, 0.014, 0.008, '#cf3a2e')
  })
  figure(s, 0.5, 0.3, 0.29, '#2f6f8f', {hair: '#e6c98a'})
  s.cylinder(0.86, 0, 0.3, 0.07, 0.11, '#a39f97', {sides: 8, top: T.czern})
  tree(s, 0.88, -0.02, 0.6, 5, 'owoc')
  fence(s, 0.26, 0.42, 0.95, 0.42, 'deski', '#a8856a', 0.11)
  ac(s, 0.9, 0, -0.9, 0.12)
  return shine(shine(s, 0.68, -0.1, 0.9, '#ffc27a', 0.7), -0.42, 0, 1, '#ffd090', 0.6)
})

/** Poławiacze bursztynu: cztery wodery, jedna latarka i pełne wiadro nadziei */
export const polawiacz = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 0.99, 0.99, '#ecd8a0', 0)
  const c = v ? '#5f9a8a' : '#3f7f9a'
  for (const [x, z] of [
    [-0.42, -0.42],
    [0.1, -0.42],
    [-0.42, -0.02],
    [0.1, -0.02]
  ] as const)
    s.box(x, 0, z, 0.045, 0.12, 0.045, T.drewnoC)
  s.box(-0.16, 0.12, -0.2, 0.62, 0.03, 0.54, T.drewnoJ, {bottom: true})
  shell(s, -0.18, 0.15, -0.24, 0.48, 0.34, 0.36, c)
  for (let i = 1; i < 4; i++)
    for (const k of [0, 1, 3] as const)
      plate(s, wallOf(-0.18, -0.24, 0.48, 0.36, k, 0.15), 0, i * 0.085, k ? 0.36 : 0.48, 0.008, shade(c, 0.75), 0.003)
  gableRoof(s, -0.18, 0.49, -0.24, 0.48, 0.22, 0.36, '#c65f3b', {wall: c, eave: 0.06, verge: 0.05})
  door(s, wall(-0.18, -0.06, 0, 0.15), 0.1, '#f2eee4', {wide: 0.12, h: 0.27, step: false})
  pane(s, wall(-0.18, -0.06, 0, 0.15), -0.09, 0.1, 0.13, 0.12, random, {frame: T.biel, bars: [1, 1]})
  for (let i = 0; i < 2; i++) s.box(-0.08, 0, 0.1 + i * 0.05, 0.18, 0.1 - i * 0.05, 0.05, T.drewno)
  // Wodery suszą się na żerdzi i wyglądają jak drużyna
  for (const x of [-0.44, 0.3]) s.box(x, 0, 0.3, 0.02, 0.4, 0.02, T.drewnoC)
  s.box(-0.07, 0.38, 0.3, 0.78, 0.018, 0.018, T.drewnoC, {bottom: true})
  s.as({sway: 0.15, season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++) {
      const x = -0.34 + i * 0.18
      const g = i % 2 ? '#3f6a4a' : '#4f7a5a'
      q.box(x, 0.2, 0.3, 0.11, 0.17, 0.05, g, {bottom: true})
      for (const m of [-0.03, 0.03])
        q.box(x + m, 0.07, 0.3, 0.045, 0.14, 0.045, g, {bottom: true}).box(x + m, 0.05, 0.315, 0.05, 0.03, 0.08, '#2a2b33', {bottom: true})
    }
  })
  // Kaszorek, wiadro z bursztynem, łódka do góry dnem
  s.tube(
    [
      [0.4, 0, -0.1],
      [0.4, 0.74, -0.18]
    ],
    0.012,
    T.drewnoJ,
    {sides: 4}
  )
  s.tube(
    Array.from({length: 8}, (_, i) => [0.4 + Math.cos((i / 7) * TAU) * 0.08, 0.8 + Math.sin((i / 7) * TAU) * 0.08, -0.185] as const),
    0.009,
    T.stal,
    {sides: 3, caps: false}
  )
  s.cylinder(0.24, 0, 0.12, 0.055, 0.1, '#8b94a1', {sides: 8, r2: 0.07, top: '#d8881f'})
  s.as({gloss: 1, glow: 0.6, season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++)
      q.ico(0.21 + (i % 2) * 0.05, 0.12, 0.1 + Math.floor(i / 2) * 0.04, 0.03, i % 2 ? '#ffbe4a' : '#f0a02a', {seed: i, jag: 0.2})
  })
  const hull: [number, number][] = [
    [-0.24, 0.02],
    [-0.14, 0.08],
    [0.06, 0.09],
    [0.2, 0.05],
    [0.26, 0.005]
  ]
  const boat = new Shape()
  for (let i = 1; i < hull.length; i++) {
    const [[x0, w0], [x1, w1]] = [hull[i - 1]!, hull[i]!]
    boat
      .quad([x0, 0, w0], [x1, 0, w1], [x1, 0.1, w1 * 0.5], [x0, 0.1, w0 * 0.5], '#cf5a3a')
      .quad([x1, 0, -w1], [x0, 0, -w0], [x0, 0.1, -w0 * 0.5], [x1, 0.1, -w1 * 0.5], '#cf5a3a')
      .quad([x0, 0.1, w0 * 0.5], [x1, 0.1, w1 * 0.5], [x1, 0.1, -w1 * 0.5], [x0, 0.1, -w0 * 0.5], '#f2eee4')
  }
  boat.quad([-0.24, 0, -0.02], [-0.24, 0, 0.02], [-0.24, 0.1, 0.01], [-0.24, 0.1, -0.01], '#cf5a3a')
  s.add(boat, 0.32, 0.008, -0.36, 0.5, 0.86)
  figure(s, 0.38, 0.3, 0.3, '#f0bf2a', {hair: '#f0bf2a'})
  neon(s, q => q.box(0.38, 0.27, 0.35, 0.03, 0.03, 0.03, '#fff0b0'))
  for (const [x, z] of [
    [-0.44, 0.42],
    [0.46, 0.44]
  ] as const)
    s.as({season: 'trawa', sway: 0.5}, q =>
      q.lathe(
        x,
        0,
        z,
        [
          [0.03, 0],
          [0.045, 0.08],
          [0, 0.17]
        ],
        ['#a8b06a', '#c4c480'],
        5
      )
    )
  return shine(shine(s, -0.1, 0.1, 0.9, '#ffc27a', 0.8), 0.38, 0.42, 0.6, '#fff0b0', 0.8)
})
