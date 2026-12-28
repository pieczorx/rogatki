import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bush,
  flagpole,
  flowers,
  gableRoof,
  hipRoof,
  lawn,
  letters,
  neon,
  nth,
  on,
  pane,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  table,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, variants} from '../../tools.ts'
import {
  arch,
  around,
  dome,
  flood,
  horse,
  lamp,
  pierced,
  pinnacle,
  plaza,
  polar,
  pond,
  relief,
  ringSide,
  rough,
  spot,
  stairs,
  statue,
  swirl,
  tourist,
  turret
} from './czesci.ts'

// Niemcy, Austria, Czechy i Węgry

// --- Brama Brandenburgerska ---

export const bramaburger = variants(1, () => {
  const s = new Shape()
  const [stone, trim, copper] = ['#d9c8a2', '#e9dcbe', '#5f9e88']
  plaza(s, 5, (x, z) => (Math.abs(x) < 0.5 ? '#d2c7b0' : (Math.floor(x + 9) + Math.floor(z * 2 + 9)) % 2 ? '#bcb2a0' : '#c5bba8'))
  const H = 1.52
  flood(s, 0.24, q => {
    for (const x of [-1.98, -1.31, -0.64, 0.64, 1.31, 1.98]) {
      // Ściana między parą kolumn, a po obu jej końcach doryckie bębny
      q.box(x, 0, 0, 0.13, H, 0.66, stone)
      for (const m of [-1, 1]) {
        q.box(x, 0, m * 0.36, 0.25, 0.05, 0.25, trim)
        q.lathe(
          x,
          0.05,
          m * 0.36,
          [
            [0.115, 0],
            [0.098, H - 0.15],
            [0.13, H - 0.1]
          ],
          [stone, trim],
          9
        )
        q.box(x, H - 0.1, m * 0.36, 0.27, 0.1, 0.27, trim, {bottom: true})
      }
    }
    for (const x of [-1.31, 1.31])
      for (const m of [-1, 1]) plate(q, wall(x - m * 0.066, 0, m > 0 ? -Math.PI / 2 : Math.PI / 2), 0, 0.95, 0.3, 0.3, shade(stone, 0.86))
    // Belkowanie z metopami i schodkowa attyka
    q.box(0, H, 0, 4.24, 0.16, 0.98, stone, {bottom: true})
    q.box(0, H + 0.16, 0, 4.2, 0.17, 0.94, trim)
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(0, 0, 4.2, 0.94, k, H + 0.16)
      for (const a of spread(k % 2 ? 5 : 21, k % 2 ? 0.94 : 4.2)) slab(q, w, a, 0.01, 0.08, 0.14, 0.02, shade(stone, 0.88), {bottom: false})
    }
    q.box(0, H + 0.33, 0, 4.36, 0.06, 1.1, trim, {bottom: true})
    q.box(0, H + 0.39, 0, 2.7, 0.3, 0.8, stone)
    q.box(0, H + 0.39, 0, 3.4, 0.14, 0.86, stone, {top: trim})
    q.box(0, H + 0.69, 0, 2.82, 0.05, 0.9, trim, {bottom: true})
    for (const m of [1, -1]) plate(q, wall(0, m * 0.4, m > 0 ? 0 : Math.PI, H + 0.39), 0, 0.15, 2.2, 0.13, shade(stone, 0.82))
    q.box(0, H + 0.74, 0, 1.0, 0.1, 0.7, stone)
    // Budki strażnicze po bokach
    for (const m of [-1, 1]) {
      q.box(m * 2.32, 0, 0, 0.34, 1.0, 0.8, stone)
      q.gable(m * 2.32, 1.0, 0, 0.38, 0.16, 0.9, trim, {along: 'z', wall: stone})
      for (const z of [-0.42, 0.42])
        for (const d of [-0.12, 0.12])
          q.lathe(
            m * 2.32 + d,
            0,
            z,
            [
              [0.04, 0],
              [0.034, 0.94]
            ],
            trim,
            6
          )
    }
  })
  // Kwadryga: cztery konie, rydwan i Wiktoria z orłem na kiju
  const y = H + 0.84
  s.as({gloss: 0.4, neon: 0.16}, q => {
    for (const x of [-0.3, -0.1, 0.1, 0.3]) horse(q, x, y, 0.16, 0.42, x < 0 ? copper : shade(copper, 1.08), x * 0.5)
    q.box(0, y + 0.06, -0.2, 0.26, 0.2, 0.18, shade(copper, 0.9), {taper: 1.15})
    for (const m of [-1, 1]) q.barrel(m * 0.15, y + 0.09, -0.2, 0.09, 0.025, copper, {sides: 8})
    statue(q, 0, y + 0.18, -0.22, 0.44, copper)
    for (const m of [-1, 1])
      q.tri([m * 0.03, y + 0.5, -0.25], [m * 0.24, y + 0.62, -0.32], [m * 0.05, y + 0.3, -0.27], copper).tri(
        [m * 0.24, y + 0.62, -0.32],
        [m * 0.03, y + 0.5, -0.25],
        [m * 0.05, y + 0.3, -0.27],
        shade(copper, 0.85)
      )
    stick(q, [0.1, y + 0.24, -0.16], [0.12, y + 0.82, -0.14], 0.01, copper)
    q.cylinder(0.12, y + 0.72, -0.14, 0.05, 0.015, copper, {sides: 7})
    q.box(0.12, y + 0.8, -0.14, 0.16, 0.05, 0.03, copper, {taper: 0.4, bottom: true})
  })
  // Budka z tym, z czego brama słynie
  const [bx, bz] = [-2.0, 2.02]
  s.box(bx, 0, bz, 0.62, 0.4, 0.5, '#d8453a', {top: '#f2eee4'})
  s.as({glow: 1, season: 'czysty'}, q => plate(q, wall(bx, bz + 0.25, 0), 0, 0.16, 0.5, 0.18, '#f6e3b0'))
  slab(s, wall(bx, bz + 0.25, 0), 0, 0.13, 0.58, 0.03, 0.08, '#c9a878')
  s.box(bx, 0.4, bz + 0.03, 0.72, 0.03, 0.62, '#f0bf2a', {bottom: true})
  s.as({season: 'czysty', neon: 0.12}, q => {
    q.lathe(
      bx,
      0.43,
      bz,
      [
        [0.2, 0],
        [0.22, 0.05],
        [0.2, 0.08]
      ],
      '#d99a4a',
      10
    )
    q.cylinder(bx, 0.5, bz, 0.235, 0.03, '#5f9636', {sides: 9}).cylinder(bx, 0.53, bz, 0.215, 0.045, '#6b3b22', {sides: 10})
    q.box(bx, 0.572, bz, 0.34, 0.016, 0.34, '#f6c915').cylinder(bx, 0.586, bz, 0.21, 0.02, '#d8322a', {sides: 9})
    q.lathe(
      bx,
      0.6,
      bz,
      [
        [0.22, 0],
        [0.2, 0.07],
        [0.12, 0.13],
        [0, 0.15]
      ],
      ['#d99a4a', '#e0a656', '#e6b468'],
      10
    )
    around(7, (a, i) =>
      q.box(
        bx + polar(0.12 + (i % 2) * 0.03, a)[0],
        0.7 - (i % 2) * 0.012,
        bz + polar(0.12 + (i % 2) * 0.03, a)[1],
        0.018,
        0.014,
        0.012,
        '#f7efd6'
      )
    )
  })
  shine(s, bx, bz + 0.5, 0.9, '#ffb765', 0.8)
  tourist(s, bx + 0.42, bz + 0.3, 191)
  tourist(s, bx - 0.1, bz + 0.4, 195)
  tree(s, 2.0, 2.05, 0.95, 4)
  tree(s, -2.0, -2.05, 1.0, 6)
  tree(s, 2.0, -2.05, 0.9, 9)
  for (const [x, z] of [
    [1.62, 2.3],
    [-1.62, -2.3],
    [1.62, -2.3],
    [-1.6, 1.66]
  ] as const)
    lamp(s, x, z)
  for (const x of [-1.65, -0.98, 0.98, 1.65]) for (const m of [-1, 1]) shine(s, x, m * 0.75, 0.9, '#ffd08a', 0.9)
  shine(s, 0, 0, 1.2, '#ffd08a', 0.8)
  return s
})

// --- Zamek Nojszwagersztajn ---

export const szwagersztajn = variants(1, (_v, random) => {
  const s = new Shape()
  const [white, trim, blue, brick] = ['#e6e2d6', '#f4f1e8', '#5d7590', '#b5654a']
  const top = 1.62
  const height = (x: number, z: number): number => {
    const d = Math.max(Math.abs(x + 0.1) / 2.75, Math.abs(z + 0.35) / 1.62)
    if (Math.max(Math.abs(x), Math.abs(z)) > 3.45) return 0
    if (d < 1) return top
    const r = Math.min(1, (d - 1) / 0.75)
    return Math.max(0.05, top * (1 - r ** 0.7) + (rough(x, z, 3) - 0.5) * 0.42 * (r < 0.98 ? 1 : 0.2))
  }
  relief(s, 3.5, 24, height, (x, y, z, up) =>
    up > 0.86 ? (y > top - 0.05 ? '#cfc4ac' : '#6f9a4c') : up > 0.62 ? '#7f9660' : rough(x, z, 6) > 0.5 ? '#a49d92' : '#948c82'
  )
  const rows = (q: Shape, x: number, z: number, w: number, d: number, y: number, floors: number, n: number, m: number): void => {
    for (const k of [0, 1, 2, 3] as const) {
      const f = wallOf(x, z, w, d, k, y)
      const [l, c] = k % 2 ? [d, m] : [w, n]
      for (let i = 0; i < floors; i++) {
        for (const a of spread(c, l * 0.92)) {
          for (const e of [-0.035, 0.035]) arch(q, f, a + e, 0.16 + i * 0.36, 0.055, 0.2, '#3f5468', {glow: 1, n: 3, out: 0.012})
        }
        if (i) slab(q, f, 0, 0.06 + i * 0.36, l + 0.01, 0.025, 0.018, trim)
      }
    }
  }
  flood(s, 0.2, q => {
    // Palas: pięć pięter z wysokim dachem
    const [px, pz, pw, pd, ph] = [-1.35, -0.55, 2.3, 1.1, 2.0]
    shell(q, px, top - 0.1, pz, pw, ph + 0.1, pd, white)
    rows(q, px, pz, pw, pd, top, 5, 7, 3)
    gableRoof(q, px, top + ph, pz, pw, 0.86, pd, blue, {wall: white, eave: 0.05, verge: 0.02})
    for (const a of spread(4, pw * 0.86)) {
      q.box(px + a, top + ph + 0.1, pz + pd / 2 - 0.12, 0.16, 0.26, 0.16, trim)
      q.lathe(
        px + a,
        top + ph + 0.36,
        pz + pd / 2 - 0.12,
        [
          [0.13, 0],
          [0, 0.26]
        ],
        blue,
        4,
        Math.PI / 4
      )
    }
    for (const m of [-1, 1])
      for (const z of [-1, 1]) turret(q, px + (m * pw) / 2, top + 0.9, pz + (z * pd) / 2, 0.14, 1.5, trim, {roof: blue, cone: 0.62})
    // Rycerski dom i kemenata po bokach dziedzińca
    shell(q, 0.75, top - 0.1, -1.18, 1.9, 1.3, 0.62, white)
    rows(q, 0.75, -1.18, 1.9, 0.62, top, 3, 6, 2)
    gableRoof(q, 0.75, top + 1.2, -1.18, 1.9, 0.5, 0.62, blue, {wall: white, eave: 0.04, verge: 0.02})
    shell(q, 0.5, top - 0.1, 0.45, 1.3, 1.05, 0.56, white)
    rows(q, 0.5, 0.45, 1.3, 0.56, top, 2, 4, 2)
    gableRoof(q, 0.5, top + 0.95, 0.45, 1.3, 0.42, 0.56, blue, {wall: white, eave: 0.04, verge: 0.02})
    // Okrągła wieża główna, najwyższa, z wieżyczką na wieży
    const [tx, tz] = [-0.05, -1.22]
    turret(q, tx, top - 0.1, tz, 0.36, 3.95, white, {sides: 12, merlons: true, flare: 1.26})
    turret(q, tx, top + 3.8, tz, 0.26, 0.62, trim, {sides: 10, roof: blue, cone: 1.05})
    turret(q, tx + 0.3, top + 2.55, tz + 0.12, 0.12, 1.5, trim, {roof: blue, cone: 0.5})
    around(6, (a, i) => {
      for (const y of [1.2, 2.0, 2.8]) arch(q, ringSide(tx, tz, 0.355, a + y, top + y), 0, 0, 0.06, 0.2, '#3f5468', {glow: 1, n: 3})
      if (i < 5) arch(q, ringSide(tx, tz, 0.255, a, top + 3.95), 0, 0, 0.07, 0.24, '#3f5468', {glow: 1, n: 3})
    })
    // Czworokątna wieża
    shell(q, 1.55, top - 0.1, -0.62, 0.52, 2.5, 0.52, white)
    rows(q, 1.55, -0.62, 0.52, 0.52, top + 0.9, 3, 1, 1)
    q.box(1.55, top + 2.36, -0.62, 0.66, 0.16, 0.66, trim, {bottom: true})
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      turret(q, 1.55 + a * 0.29, top + 2.3, -0.62 + b * 0.29, 0.1, 0.42, trim, {roof: blue, cone: 0.36, ball: null})
    turret(q, 1.55, top + 2.5, -0.62, 0.21, 0.5, trim, {roof: blue, cone: 0.66})
  })
  // Brama z czerwonej cegły, bo szwagier miał akurat cegłę
  flood(s, 0.14, q => {
    const [gx, gz] = [2.28, 0.1]
    const f = wall(gx + 0.28, gz, Math.PI / 2, top - 0.1)
    pierced(q, f, -0.48, 0.48, 0, 1.15, 0.5, [{a: 0, wide: 0.34, h: 0.56}], brick, {inner: trim})
    for (const a of [-0.24, 0, 0.24]) arch(q, f, a, 0.72, 0.09, 0.24, '#3f5468', {glow: 1, frame: trim, n: 3})
    slab(q, f, 0, 0.62, 0.98, 0.04, 0.03, trim)
    for (let i = 0; i < 4; i++) slab(q, f, 0, 1.15 + i * 0.12, 0.72 - i * 0.18, 0.12, 0.12, brick, {from: -0.12, top: trim})
    for (const m of [-1, 1]) turret(q, gx + 0.2, top - 0.1, gz + m * 0.52, 0.17, 1.5, brick, {merlons: true})
    for (const [x0, z0, x1, z1] of [
      [1.2, 0.62, 2.1, 0.62],
      [1.6, -1.4, 2.4, -1.4],
      [2.4, -1.35, 2.4, -0.45]
    ] as const)
      q.box((x0 + x1) / 2, top - 0.1, (z0 + z1) / 2, Math.abs(x1 - x0) || 0.12, 0.5, Math.abs(z1 - z0) || 0.12, white, {top: trim})
  })
  neon(s, q => q.box(-0.05, top + 5.5, -1.22, 0.035, 0.035, 0.035, '#ff5a3c'), 0.9)
  // Droga pod górę, świerki i jezioro
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    const [x, z] = [2.95 - t * 0.2 + Math.sin(t * 5) * 0.12, 3.1 - t * 2.7]
    s.add(
      new Shape().quad([-0.24, 0, 0.2], [0.24, 0, 0.2], [0.24, 0.05, -0.2], [-0.24, 0.05, -0.2], '#d6c8a6'),
      x,
      height(x, z) * 0.98 + 0.05,
      z,
      0.1
    )
  }
  for (let i = 0; i < 34; i++) {
    const a = 0.85 + random() * 5.3
    const r = 2.75 + random() * 0.62
    const [x, z] = [Math.max(-3.25, Math.min(3.25, Math.sin(a) * r * 1.15)), Math.max(-3.25, Math.min(3.25, Math.cos(a) * r))]
    if (height(x, z) > 0.95 || (x > 1.9 && z > -0.4)) continue
    tree(s, x, z, 0.6 + random() * 0.45, i, 'swierk', height(x, z) - 0.05)
  }
  s.as({gloss: 0.95, season: 'czysty'}, q =>
    q.prism(
      [
        [-3.3, 2.75],
        [-2.6, 3.3],
        [-0.6, 3.35],
        [0.4, 2.95],
        [-0.8, 2.65],
        [-2.4, 2.55]
      ],
      0.0,
      0.075,
      '#4f9fc0'
    )
  )
  // Szwagier zostawił betoniarkę i obietnice
  s.barrel(1.62, 0.3, 2.95, 0.14, 0.24, '#d8752a', {sides: 8, cap: '#8f8a84'})
  s.box(1.62, 0.04, 2.95, 0.2, 0.18, 0.16, '#3b3f49')
  s.box(2.05, 0.04, 3.1, 0.3, 0.14, 0.22, '#b9b3a8', {top: '#a89f90'})
  tourist(s, 1.3, 3.05, 201, 0.05)
  tourist(s, 2.75, 2.7, 203, 0.1)
  tourist(s, 0.8, 3.2, 205, 0.05)
  for (const [x, z] of [
    [-1.8, 1.0],
    [0.4, 1.1],
    [2.2, 1.0],
    [-1.6, -2.3],
    [1.2, -2.3]
  ] as const)
    shine(s, x, z, 1.8, '#ffd9a0', 0.8)
  lamp(s, 2.4, 3.2, 0.55)
  return s
})

// --- Wieża Telewizorna ---

export const telewizorna = variants(1, () => {
  const s = new Shape()
  plaza(s, 5, (x, z) => (Math.hypot(x, z) < 1.7 ? '#cbc8c0' : (Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#b5b1a8' : '#bfbbb2'))
  const [grey, light] = ['#c3c1ba', '#d6d4cd']
  flood(s, 0.18, q => {
    q.lathe(
      0,
      0,
      0,
      [
        [0.86, 0],
        [0.6, 0.5],
        [0.46, 1.4],
        [0.37, 3.6],
        [0.3, 6.6],
        [0.245, 10.3]
      ],
      [light, grey, light, grey, light],
      14
    )
    for (const y of [2.4, 4.6, 6.8, 8.8])
      q.lathe(
        0,
        y,
        0,
        [
          [0.41 - y * 0.0165, 0],
          [0.41 - y * 0.0165, 0.05]
        ],
        '#a9a69e',
        14
      )
  })
  neon(
    s,
    q => {
      for (let i = 0; i < 9; i++)
        for (const m of [0, Math.PI])
          q.box(...on(ringSide(0, 0, 0.42 - (1.4 + i) * 0.0166, m, 1.4 + i), 0, 0, 0.0), 0.04, 0.06, 0.04, '#ffd9a0')
    },
    0.8
  )
  // Kula ze stalowych płytek; słońce rysuje na niej krzyż, a sekretarz dzwoni do inżyniera
  const [cy, r] = [11.05, 0.86]
  const rings: [number, number][] = Array.from({length: 11}, (_, i) => {
    const t = -Math.PI / 2 + ((i + 0.6) / 11.2) * Math.PI
    return [Math.cos(t) * r, Math.sin(t) * r]
  })
  s.as({gloss: 1, neon: 0.08}, q =>
    swirl(
      q,
      0,
      cy,
      0,
      rings,
      (i, k) => {
        const cross = (i === 13 || i === 14 ? k > 5 : k === 7 && i > 11 && i < 16) ? '#ffffff' : null
        return cross ?? ((i + k) % 2 ? '#b9c2ca' : '#cdd5db')
      },
      18,
      0,
      0.02
    )
  )
  s.cylinder(0, cy + rings.at(-1)![1] - 0.01, 0, rings.at(-1)![0], 0.1, light, {sides: 12})
  s.cylinder(0, cy - r - 0.16, 0, 0.33, 0.24, grey, {sides: 12})
  // Pas okien kawiarni kręci się naprawdę
  const cafe = new Shape()
  cafe.as({glow: 1, gloss: 0.9, season: 'czysty'}, q =>
    swirl(
      q,
      0,
      0,
      0,
      [
        [r + 0.012, 0],
        [r + 0.02, 0.13]
      ],
      (i): readonly [string, number] => (i % 6 ? ['#5b7f94', 1] : ['#e4e9ec', 0]),
      24
    )
  )
  cafe.lathe(
    0,
    -0.025,
    0,
    [
      [r - 0.02, 0],
      [r + 0.03, 0],
      [r + 0.03, 0.028]
    ],
    '#e4e9ec',
    24
  )
  cafe.lathe(
    0,
    0.13,
    0,
    [
      [r + 0.03, 0],
      [r + 0.03, 0.025],
      [r - 0.04, 0.04]
    ],
    '#e4e9ec',
    24
  )
  spin(s, {shape: cafe, x: 0, y: cy - 0.12, z: 0, axis: 'y', spins: 30})
  // Antena w biało-czerwone pasy
  const mast = ['#d8453a', '#f2eee4'] as const
  let y = cy + r + 0.04
  for (let i = 0; i < 9; i++) {
    const h = i ? 0.62 : 0.5
    const w = 0.17 - i * 0.016
    s.lathe(
      0,
      y,
      0,
      [
        [w, 0],
        [w - 0.012, h]
      ],
      mast[i % 2]!,
      8
    )
    if (i < 5) s.cylinder(0, y + h - 0.02, 0, w + 0.03, 0.04, '#c3c9d2', {sides: 8})
    y += h
  }
  neon(
    s,
    q => {
      q.box(0, y, 0, 0.06, 0.07, 0.06, '#ff4a3a')
      for (const a of [0, 2.1, 4.2])
        for (const h of [13.4, 15.3]) q.box(polar(0.16, a)[0], h, polar(0.16, a)[1], 0.04, 0.04, 0.04, '#ff4a3a')
    },
    1
  )
  // Pawilony z dachem złożonym jak papierowy samolot
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52
    const [x, z] = polar(1.32, a)
    const q = new Shape()
    q.as({glow: 1, gloss: 0.9, season: 'czysty'}, g => g.box(0, 0.06, 0, 0.86, 0.34, 0.86, '#6f98ab'))
    for (const m of [-1, 1]) {
      const p: [Vec, Vec, Vec] = [
        [m * 0.62, 0.26, 0.64],
        [0, 0.72, 0.78],
        [m * 0.3, 0.44, -0.62]
      ]
      const top: [Vec, Vec, Vec] = m > 0 ? p : [p[1], p[0], p[2]]
      q.tri(...top, light).tri(top[1], top[0], top[2], shade(grey, 0.8))
      const e: [Vec, Vec, Vec] = [
        [0, 0.72, 0.78],
        [0, 0.6, -0.72],
        [m * 0.3, 0.44, -0.62]
      ]
      const back: [Vec, Vec, Vec] = m > 0 ? [e[0], e[2], e[1]] : e
      q.tri(back[0], back[1], back[2], shade(light, 0.94)).tri(back[1], back[0], back[2], shade(grey, 0.76))
    }
    s.add(q, x, 0, z, a)
  }
  // Miś berliński, wodotrysk i ławki
  s.box(-1.95, 0, 1.95, 0.3, 0.16, 0.3, '#8f8a84')
  s.as({season: 'czysty'}, q => {
    q.box(-1.95, 0.16, 1.95, 0.2, 0.3, 0.16, '#2f78b0', {taper: 0.85})
      .ico(-1.95, 0.55, 1.96, 0.1, '#2f78b0')
      .box(-1.95, 0.5, 2.05, 0.07, 0.05, 0.07, '#f2eee4')
    for (const m of [-1, 1])
      q.box(-1.95 + m * 0.07, 0.62, 1.95, 0.045, 0.05, 0.03, '#2f78b0').tube(
        [
          [-1.95 + m * 0.09, 0.4, 1.96],
          [-1.95 + m * 0.18, 0.58, 1.98]
        ],
        0.032,
        '#f0bf2a',
        {sides: 5}
      )
  })
  s.cylinder(1.95, 0, 1.95, 0.36, 0.09, '#a9a294', {sides: 10})
  s.as({gloss: 0.95, neon: 0.2, season: 'czysty'}, q =>
    q.cylinder(1.95, 0.02, 1.95, 0.31, 0.075, '#4fa3c4', {sides: 10}).lathe(
      1.95,
      0.09,
      1.95,
      [
        [0.03, 0],
        [0.02, 0.3],
        [0.09, 0.34],
        [0, 0.44]
      ],
      '#dff1f6',
      6
    )
  )
  shine(s, 1.95, 1.95, 0.8, '#a8dcff', 0.6)
  for (const [x, z, seed] of [
    [-2.1, -2.1, 3],
    [2.1, -2.1, 5],
    [2.2, 0.9, 7],
    [-2.2, 0.6, 8]
  ] as const)
    tree(s, x, z, 0.85, seed)
  for (const [x, z] of [
    [-1.2, 2.25],
    [1.2, 2.25],
    [0, -2.3]
  ] as const)
    lamp(s, x, z)
  bench(s, -0.6, 2.3, Math.PI)
  for (const a of [0, 1.57, 3.14, 4.71]) spot(s, ...polar(2.2, a + 0.3), 1.6, '#e6ecff', 0.7)
  for (const [i, [x, z]] of (
    [
      [0.2, 2.2],
      [0.5, 2.35],
      [-1.6, 2.1]
    ] as const
  ).entries())
    tourist(s, x, z, 211 + i)
  return s
})

// --- Tańczący Dom po Weselu ---

export const poweselu = variants(1, (_v, random) => {
  const s = new Shape()
  const [cream, beige, white] = ['#e2d3b8', '#d6c4a4', '#f2eee4']
  plaza(s, 3, (x, z) => ((Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#bfb7a8' : '#c9c1b2'))
  // Dwa skrzydła przy narożniku; okna podskakują na elewacji jak goście
  const wing = (x: number, z: number, w: number, d: number, h: number, side: 0 | 1, n: number): void => {
    flood(s, 0.12, q => shell(q, x, 0, z, w, h, d, cream))
    s.quad([x - w / 2, h, z + d / 2], [x + w / 2, h, z + d / 2], [x + w / 2, h, z - d / 2], [x - w / 2, h, z - d / 2], '#a9a294')
    for (const k of [side, side === 0 ? 2 : 3] as const) {
      const f = wallOf(x, z, w, d, k)
      const l = side === 0 ? w : d
      for (let r = 0; r < 6; r++) {
        for (const [i, a] of spread(n, l * 0.94).entries()) {
          const y = 0.42 + r * 0.4 + Math.sin(i * 1.25 + r * 0.7) * 0.07
          pane(s, f, a, y, 0.17, 0.24, random, {frame: white, lit: 0.6})
          slab(s, f, a, y - 0.04, 0.23, 0.026, 0.045, white)
        }
        // Falujące gzymsy
        for (let i = 0; i < 8; i++) {
          const at = (t: number): Vec => on(f, (t / 8 - 0.5) * l, 0.3 + r * 0.4 + Math.sin(t * 0.95 + r * 0.7) * 0.055, 0.012)
          beam(s, at(i), at(i + 1), 0.022, 0.014, beige)
        }
      }
      for (const a of spread(n, l * 0.94)) arch(s, f, a, 0, 0.18, 0.24, '#54809f', {kind: 'prosty', glow: 1})
    }
  }
  wing(-0.72, -0.12, 1.36, 1.0, 2.84, 0, 5)
  wing(0.52, -0.86, 1.0, 1.14, 2.84, 1, 4)
  // Ona: szklana spódnica z talią, przechylona do niego
  const her = (t: number): [number, number, number] => {
    const waist = 0.25 + 0.27 * Math.abs(t - 0.42) ** 1.25 * 2.6
    return [0.34 - Math.sin(t * Math.PI) * 0.13, 0.86 - t * 0.12, waist]
  }
  const [y0, h] = [0.66, 2.0]
  const n = 14
  const point = (i: number, t: number, grow = 0): Vec => {
    const [cx, cz, r] = her(t)
    const a = (i / n) * Math.PI * 2 + t * 0.6
    return [cx + Math.cos(a) * (r + grow), y0 + t * h, cz - Math.sin(a) * (r + grow)]
  }
  const F = 9
  for (let k = 0; k < F; k++) {
    for (let i = 0; i < n; i++) {
      s.as({gloss: 0.95, season: 'czysty'}, q =>
        q.quad(
          point(i, k / F),
          point(i + 1, k / F),
          point(i + 1, (k + 1) / F),
          point(i, (k + 1) / F),
          (i + k) % 2 ? '#86b3c0' : '#9cc6d0',
          random() < 0.6 ? 1 : 0
        )
      )
      if (i % 2 === 0) stick(s, point(i, k / F, 0.05), point(i, (k + 1) / F, 0.05), 0.012, '#dfe6e8')
      if (k % 3 === 0) stick(s, point(i, k / F, 0.05), point(i + 1, k / F, 0.05), 0.01, '#dfe6e8')
    }
  }
  for (let i = 0; i < n; i++) {
    const [cx, cz] = her(1)
    s.tri(point(i, 1), point(i + 1, 1), [cx, y0 + h, cz], '#c3ccd0')
    const [bx, bz] = her(0)
    s.tri(point(i + 1, 0), point(i, 0), [bx, y0, bz], '#a9b3b4')
    if (i % 2 === 0) {
      const foot = point(i, 0, 0.06)
      s.tube([[foot[0] * 1.02, 0, foot[2] * 1.0], [foot[0], y0 * 0.5, foot[2]], point(i, 0, -0.08)], 0.045, cream, {
        sides: 6,
        r2: 0.03,
        caps: false
      })
    }
  }
  // On: betonowy walec, szeroki w barach, z drucianą fryzurą
  const [fx, fz] = [1.06, 0.12]
  flood(s, 0.14, q =>
    q.lathe(
      fx,
      0.4,
      fz,
      [
        [0.34, 0],
        [0.35, 1.3],
        [0.42, 2.5]
      ],
      [cream, shade(cream, 1.04)],
      14
    )
  )
  s.cylinder(fx, 0, fz, 0.2, 0.42, beige, {sides: 8})
  s.cylinder(fx, 2.9, fz, 0.43, 0.04, '#a9a294', {sides: 14})
  for (let r = 0; r < 6; r++) {
    for (let i = 0; i < 6; i++) {
      const a = -0.55 + i * 0.5 + (r % 2) * 0.16
      pane(s, ringSide(fx, fz, 0.355 + r * 0.011, a, 0), 0, 0.52 + r * 0.4 + Math.sin(i * 1.5 + r) * 0.05, 0.15, 0.23, random, {
        frame: white,
        lit: 0.6
      })
    }
  }
  s.as({gloss: 0.7, neon: 0.12}, q => {
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2
      const p = (t: number): Vec => {
        const r = 0.4 * Math.sin(Math.PI * (0.18 + t * 0.78)) * (1 + Math.sin(i * 2.3 + t * 5) * 0.12)
        return [fx + Math.cos(a + t * 1.3) * r, 2.94 + t * 0.62, fz - Math.sin(a + t * 1.3) * r]
      }
      q.tube([p(0), p(0.33), p(0.66), p(1)], 0.017, '#aab4be', {sides: 4, caps: false})
    }
    stick(q, [fx, 2.94, fz], [fx, 3.72, fz], 0.016, '#aab4be')
  })
  // Zostały stolik, tort i girlanda
  table(s, -0.95, 0.95)
  s.cylinder(-0.95, 0.12, 0.95, 0.055, 0.05, '#f7f0ea', {sides: 8})
    .cylinder(-0.95, 0.17, 0.95, 0.036, 0.045, '#f3c9d0', {sides: 8})
    .cylinder(-0.95, 0.215, 0.95, 0.018, 0.035, '#f7f0ea', {sides: 6})
  for (const m of [-1, 1]) s.box(m * 0.62 - 0.78, 0, 1.3, 0.02, 0.72, 0.02, '#6f4a2c')
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9
    neon(s, q => q.ico(-1.4 + t * 1.24, 0.7 - Math.sin(t * Math.PI) * 0.12, 1.3, 0.024, nth(['#ffd98a', '#ff9ab0', '#9ad8ff'], i)), 0.95)
  }
  s.tube(
    Array.from({length: 7}, (_, i): Vec => [-1.4 + (i / 6) * 1.24, 0.72 - Math.sin((i / 6) * Math.PI) * 0.12, 1.3]),
    0.005,
    '#3b3f49',
    {sides: 3}
  )
  shine(s, -0.8, 1.2, 0.8, '#ffd98a', 0.8)
  for (const [i, c] of ['#d8453a', '#e98fa8', '#f0bf2a'].entries()) {
    s.as({sway: 0.4, season: 'czysty'}, q => q.ico(-0.3 + i * 0.09, 0.62 + (i % 2) * 0.1, 0.6, 0.06, c, {squash: 1.2}))
    stick(s, [-0.24, 0.3, 0.58], [-0.3 + i * 0.09, 0.56 + (i % 2) * 0.1, 0.6], 0.003, '#8d97a5')
  }
  lamp(s, 1.34, 1.34, 0.6)
  spot(s, 0.35, 1.38, 1.1, '#d8ecff', 0.8)
  spot(s, 1.38, 0.72, 1, '#ffd9a0', 0.7)
  tourist(s, -0.55, 1.05, 221)
  tourist(s, 0.85, 1.32, 223)
  return s
})

// --- Parlament Budapasztet ---

export const budapasztet = variants(1, () => {
  const s = new Shape()
  const [stone, trim, roof] = ['#e8e0cd', '#f5efe0', '#a5503c']
  plaza(s, 8, (_x, z) => (z > 2.3 ? null : z > 1.5 ? '#c9c1b0' : '#d2c9b6'))
  lawn(s, -2.4, -3.1, 2.9, 1.5)
  lawn(s, 2.4, -3.1, 2.9, 1.5)
  pond(s, 0, 3.2, 7.98, 1.58, '#5b93a8', 0.016)
  s.box(0, 0, 2.38, 7.98, 0.16, 0.12, '#b3a994', {top: '#cfc6b2'})
  const block = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    n: number,
    m: number,
    pitch: number,
    pins = true,
    hidden: readonly number[] = []
  ): void => {
    flood(s, 0.2, q => {
      shell(q, x, 0, z, w, h, d, stone)
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w, d, k)
        const [l, c] = k % 2 ? [d, m] : [w, n]
        if (!c || hidden.includes(k)) continue
        for (const a of spread(c, l)) {
          arch(q, f, a, 0.04, (l / c) * 0.62, 0.4, '#8f8672', {kind: 'ostry', frame: trim, n: 4, gloss: 0, glow: 0.7, edge: 0.015})
          arch(q, f, a, 0.56, (l / c) * 0.5, 0.44, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4, edge: 0.018})
        }
        for (const y of [0.48, h - 0.07]) slab(q, f, 0, y, l + 0.02, 0.05, 0.035, trim)
        if (pins)
          for (const a of spread(c + 1, l + l / c))
            pinnacle(q, ...on(f, Math.max(-l / 2, Math.min(l / 2, a)), h - 0.02, -0.01), 0.05, 0.26, trim)
      }
    })
    hipRoof(s, x, h, z, w - 0.12, pitch, d - 0.12, roof, w > d ? w - d * 0.7 : -(d - w * 0.7), 0.01)
  }
  // Dwa jednakowe skrzydła, bo izby były dwie
  for (const m of [-1, 1]) {
    block(m * 2.25, 0.55, 2.7, 0.95, 1.16, 9, 0, 0.5, true, [2])
    block(m * 2.2, -0.62, 2.4, 0.9, 1.16, 7, 0, 0.5, false, [0])
    block(m * 3.55, 0.1, 0.7, 2.3, 1.36, 2, 6, 0.62, true, [m > 0 ? 3 : 1])
    block(m * 1.62, 0.1, 1.15, 1.75, 1.72, 0, 0, 0.86)
    // Baszty nad salami obrad
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      flood(s, 0.2, q =>
        turret(q, m * 1.62 + a * 0.56, 1.1, 0.1 + b * 0.86, 0.09, 1.15, trim, {sides: 6, roof, cone: 0.62, ball: '#e0b04a'})
      )
    for (const z of [-0.95, 1.15]) flood(s, 0.2, q => turret(q, m * 3.86, 0, z, 0.13, 1.75, trim, {sides: 8, roof, cone: 0.6}))
  }
  // Środek: ryzalit, wieże i kopuła, na której żebra liczą się same
  block(0, 0.1, 2.0, 2.3, 1.6, 0, 0, 0.3, false)
  flood(s, 0.24, q => {
    const f = wallOf(0, 0.1, 2.0, 2.3, 0)
    for (const a of spread(5, 1.7)) {
      arch(q, f, a, 0.04, 0.24, 0.5, '#6b5a40', {kind: 'ostry', frame: trim, n: 5, gloss: 0, glow: 0.8})
      arch(q, f, a, 0.68, 0.22, 0.66, '#4d6478', {kind: 'ostry', frame: trim, glow: 1, n: 5, bars: 1})
    }
    slab(q, f, 0, 0.6, 2.0, 0.05, 0.05, trim)
    for (const m of [-1, 1]) {
      turret(q, m * 0.86, 0, 1.2, 0.15, 3.1, trim, {sides: 8, roof, cone: 0.95})
      turret(q, m * 0.86, 0, -1.0, 0.15, 3.1, trim, {sides: 8, roof, cone: 0.95})
      around(4, a => arch(q, ringSide(m * 0.86, 1.2, 0.143, a, 2.2), 0, 0, 0.07, 0.4, '#4a4338', {kind: 'ostry', n: 3, gloss: 0}))
    }
    q.cylinder(0, 1.5, 0.1, 0.98, 0.9, stone, {sides: 16})
    q.cylinder(0, 2.4, 0.1, 0.74, 0.62, stone, {sides: 16})
    around(
      16,
      a => {
        arch(q, ringSide(0, 0.1, 0.965, a, 1.7), 0, 0.14, 0.18, 0.46, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4})
        arch(q, ringSide(0, 0.1, 0.726, a, 2.44), 0, 0.06, 0.14, 0.42, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4})
        const [x, z] = polar(1.0, a + Math.PI / 16)
        const [u, v] = polar(0.76, a + Math.PI / 16)
        pinnacle(q, x, 2.2, 0.1 + z, 0.06, 0.62, trim)
        stick(q, [x, 2.42, 0.1 + z], [u, 2.72, 0.1 + v], 0.018, trim)
        pinnacle(q, u, 2.95, 0.1 + v, 0.05, 0.36, trim)
      },
      0.5
    )
    const top = dome(q, 0, 3.02, 0.1, 0.73, 1.05, roof, {
      sides: 16,
      rib: '#e0c890',
      lantern: 0.72,
      stone: trim,
      ball: '#e0b04a',
      steps: 5,
      tip: 0.2
    })
    q.lathe(
      0,
      top - 0.06,
      0.1,
      [
        [0.05, 0],
        [0.02, 0.14],
        [0, 0.62]
      ],
      trim,
      6
    )
    q.as({neon: 0.8, season: 'czysty'}, g => g.box(0, top + 0.5, 0.1, 0.06, 0.06, 0.06, '#ff5a3c'))
  })
  // Schody nad Dunaj, statek i flagi
  stairs(s, wall(0, 1.26, 0), 0, 1.5, 0.26, 4, 0.13, trim)
  for (const m of [-1, 1]) {
    flagpole(s, m * 1.35, 1.95, 0.9, 0, ['#c8372e', '#2f8a5c'])
    s.box(m * 0.98, 0, 1.75, 0.22, 0.2, 0.4, trim)
    s.as({season: 'czysty'}, q =>
      q.box(m * 0.98, 0.2, 1.74, 0.13, 0.14, 0.32, '#cfc2a4', {taper: 0.85}).ico(m * 0.98, 0.38, 1.93, 0.075, '#cfc2a4')
    )
    for (const x of [1.9, 3.4]) lamp(s, m * x, 2.1)
    for (const x of [0.75, 2.2, 3.4]) spot(s, m * x, 1.72, 1.4, '#ffd08a', 1)
    for (const [x, z, seed] of [
      [1.4, -3.2, 3],
      [2.5, -3.5, 5],
      [3.5, -3.1, 7]
    ] as const)
      tree(s, m * x, z, 0.9, seed)
    shine(s, m * 2, 2.9, 1.6, '#ffd08a', 0.35)
  }
  flowers(s, 0, -3.1, 1.2, 0.8, 5, ['#c8372e', '#f2eee4', '#2f8a5c'])
  const boat = new Shape().look({season: 'czysty'})
  boat.prism(
    [
      [-1.0, 0.17],
      [0.8, 0.19],
      [1.1, 0],
      [0.8, -0.19],
      [-1.0, -0.17]
    ],
    0,
    0.12,
    '#f2eee4',
    {top: '#c9a878'}
  )
  boat.as({gloss: 0.8, glow: 1}, q => q.box(-0.15, 0.12, 0, 1.3, 0.14, 0.28, '#7fa3b5'))
  boat.box(-0.15, 0.26, 0, 1.36, 0.025, 0.32, '#f2eee4', {bottom: true}).box(-0.6, 0.285, 0, 0.12, 0.14, 0.12, '#a5503c')
  s.add(boat, -1.9, 0, 3.1, -0.05)
  for (const [i, [x, z]] of (
    [
      [0.3, 2.0],
      [-0.35, 2.05],
      [2.6, 1.85],
      [-2.7, 1.9]
    ] as const
  ).entries())
    tourist(s, x, z, 231 + i)
  return s
})

// --- Diabelski Sznycel ---

export const sznycel = variants(1, () => {
  const s = new Shape()
  plaza(s, 5, (x, z) =>
    Math.abs(x) < 0.5 || Math.abs(z) < 0.5 ? '#cbbfa4' : (Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#b9ae96' : '#c1b69e'
  )
  const [hub, R, n] = [3.08, 1.72, 15]
  const wheel = new Shape()
  const at = (i: number, r: number, z: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, z]
  for (let i = 0; i < n; i++) {
    for (const z of [-0.2, 0.2]) {
      stick(wheel, at(i, R - 0.1, z), at(i + 0.5, R - 0.1, z), 0.024, '#6d7480')
      stick(wheel, at(i + 0.5, R - 0.1, z), at(i + 1, R - 0.1, z), 0.024, '#6d7480')
      stick(wheel, at(i, R - 0.42, z), at(i + 1, R - 0.42, z), 0.018, '#7d8490')
      stick(wheel, at(i, R - 0.42, z), at(i + 0.5, R - 0.1, z), 0.013, '#7d8490')
      stick(wheel, at(i + 0.5, R - 0.1, z), at(i + 1, R - 0.42, z), 0.013, '#7d8490')
      stick(wheel, at(i, R - 0.42, z), at(i + 3.2, 0.12, z * 0.8), 0.0065, '#8d97a5')
      stick(wheel, at(i, R - 0.42, z), at(i - 3.2, 0.12, z * 0.8), 0.0065, '#8d97a5')
    }
    stick(wheel, at(i, R - 0.1, -0.2), at(i, R - 0.1, 0.2), 0.018, '#6d7480')
    // Czerwone wagoniki, każdy trochę jak kolej, tylko wraca na to samo miejsce
    const [x, y] = at(i + 0.5, R + 0.02, 0)
    const a = ((i + 0.5) / n) * Math.PI * 2
    const cab = new Shape().look({season: 'czysty', gloss: 0.4})
    cab.barrel(0, 0, 0, 0.175, 0.36, '#c8281e', {along: 'z', sides: 6, cap: '#a81f18'})
    for (const m of [0, 1, 2, 3, 4, 5]) {
      const t = ((m + 0.5) / 6) * Math.PI * 2
      const [c, d] = [Math.cos(t) * 0.154, Math.sin(t) * 0.154]
      const [u, v] = [-Math.sin(t) * 0.055, Math.cos(t) * 0.055]
      for (const z of [-0.08, 0.08])
        cab
          .quad([c + u, d + v, z - 0.06], [c - u, d - v, z - 0.06], [c - u, d - v, z + 0.06], [c + u, d + v, z + 0.06], '#f6e3b0', 1)
          .quad([c - u, d - v, z - 0.06], [c + u, d + v, z - 0.06], [c + u, d + v, z + 0.06], [c - u, d - v, z + 0.06], '#f6e3b0', 1)
    }
    for (const m of [-1, 1]) {
      const f = wall(0, m * 0.18, m > 0 ? 0 : Math.PI)
      plate(cab, f, 0, -0.03, 0.17, 0.1, '#f6e3b0', 0.006, 1)
    }
    const spun = new Shape()
    const [c, d] = [Math.cos(a), Math.sin(a)]
    for (let k = 0; k < cab.position.length; k += 9) {
      const p = [0, 3, 6].map((o): Vec => [
        x + cab.position[k + o]! * c - cab.position[k + o + 1]! * d,
        y + cab.position[k + o]! * d + cab.position[k + o + 1]! * c,
        cab.position[k + o + 2]!
      ]) as [Vec, Vec, Vec]
      const lit = cab.fx[(k / 3) * 4]! > 0
      spun.look({season: 'czysty', gloss: 0.4}).tri(...p, lit ? '#f6e3b0' : (k / 9) % 5 ? '#c8281e' : '#b3241b', lit ? 1 : 0)
    }
    wheel.add(spun)
  }
  wheel.barrel(0, 0, 0, 0.15, 0.62, '#5d6470', {along: 'z', sides: 10})
  neon(
    wheel,
    q => {
      for (let i = 0; i < n * 2; i++) for (const m of [-1, 1]) q.box(...at(i / 2, R - 0.1, m * 0.225), 0.035, 0.035, 0.015, '#ffe6b0')
    },
    0.95
  )
  spin(s, {shape: wheel, x: 0, y: hub, z: 0, axis: 'z', spins: 13})
  // Kratowe nogi z obu stron
  for (const m of [-1, 1]) {
    for (const k of [-1, 1]) {
      const [foot, top]: [Vec, Vec] = [
        [k * 1.12, 0.1, m * 0.96],
        [k * 0.08, hub, m * 0.4]
      ]
      const mix = (t: number, d: number): Vec => [
        foot[0] + (top[0] - foot[0]) * t + d,
        foot[1] + (top[1] - foot[1]) * t,
        foot[2] + (top[2] - foot[2]) * t
      ]
      for (const d of [-0.07, 0.07]) beam(s, mix(0, d), mix(1, d * 0.5), 0.045, 0.045, '#7d8490')
      for (let i = 0; i < 9; i++) stick(s, mix(i / 9, i % 2 ? 0.07 : -0.07), mix((i + 1) / 9, i % 2 ? -0.06 : 0.06), 0.011, '#8d97a5')
      s.box(foot[0], 0, foot[2], 0.36, 0.12, 0.3, '#a9a294', {taper: 0.85})
    }
    stick(s, [-0.6, 1.62, m * 0.68], [0.6, 1.62, m * 0.68], 0.026, '#7d8490')
    s.barrel(0, hub, m * 0.4, 0.09, 0.14, '#5d6470', {along: 'z', sides: 8})
    neon(s, q => q.barrel(0, hub, m * 0.48, 0.13, 0.02, '#ffd24a', {along: 'z', sides: 8}), 0.8)
  }
  // Budka ze sznyclem wielkości koła od roweru
  const [bx, bz] = [-2.0, 2.0]
  s.box(bx, 0, bz, 0.7, 0.42, 0.52, '#f2ead8', {top: '#c8281e'})
  s.as({glow: 1, season: 'czysty'}, q => plate(q, wall(bx, bz + 0.26, 0), 0, 0.16, 0.56, 0.2, '#f6e3b0'))
  slab(s, wall(bx, bz + 0.26, 0), 0, 0.13, 0.62, 0.03, 0.08, '#c9a878')
  s.box(bx, 0.42, bz + 0.03, 0.8, 0.03, 0.64, '#c8281e', {bottom: true})
  neon(s, q => letters(q, wall(bx, bz + 0.36, 0), 'SZNYCEL', 0, 0.36, 0.1, '#ffd24a', {out: 0.0}), 0.8)
  s.as({season: 'czysty'}, q => {
    q.ico(bx - 0.03, 0.66, bz, 0.3, ['#d99a3f', '#c98a33', '#e0a84a'], {detail: 1, jag: 0.16, squash: 0.72})
    q.cylinder(bx + 0.16, 0.8, bz + 0.1, 0.075, 0.03, '#f6e04a', {sides: 9, top: '#fbf08a'})
    q.ico(bx - 0.13, 0.86, bz + 0.05, 0.045, '#4f8a3a')
  })
  shine(s, bx, bz + 0.4, 0.9, '#ffca82', 0.8)
  s.box(2.0, 0, 2.02, 0.62, 0.5, 0.5, '#c8281e', {top: '#f2ead8'})
  hipRoof(s, 2.0, 0.5, 2.02, 0.62, 0.3, 0.5, '#4f7a68', 0.15, 0.06)
  s.as({glow: 1, season: 'czysty'}, q => plate(q, wall(2.0, 2.27, 0), 0, 0.16, 0.3, 0.2, '#f6e3b0'))
  neon(s, q => letters(q, wall(2.0, 2.275, 0), 'KASA', 0, 0.43, 0.09, '#ffd24a'), 0.8)
  tree(s, -2.0, -2.0, 1.0, 4)
  tree(s, 2.0, -2.0, 1.1, 7)
  bush(s, 1.65, -2.3, 0.16, 5)
  bush(s, -1.65, -2.3, 0.18, 8)
  for (const [x, z] of [
    [-1.62, 1.62],
    [1.62, 1.62],
    [-1.62, -1.62],
    [1.62, -1.62]
  ] as const)
    lamp(s, x, z)
  shine(s, 0, 0, 2, '#ffd98a', 0.7)
  for (let i = 0; i < 4; i++) tourist(s, 1.72 + (i % 2) * 0.12, 2.36 + i * 0.01 - (i > 1 ? 0.72 : 0), 241 + i)
  tourist(s, -2.3, 2.38, 247)
  return s
})
