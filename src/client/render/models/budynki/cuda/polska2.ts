import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bush,
  flagpole,
  flowers,
  gableRoof,
  lawn,
  letters,
  neon,
  nth,
  on,
  parasol,
  patch,
  plate,
  shell,
  shine,
  slab,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, variants} from '../../tools.ts'
import {arch, around, crux, flood, lamp, pierced, plaza, polar, relief, ringSide, rough, spot, stairs, tourist} from './czesci.ts'

// Polska: kopuły, kopce i góry

// --- Spodek od Filiżanki ---

export const spodek = variants(1, () => {
  const s = new Shape()
  plaza(s, 6, (x, z) => (Math.hypot(x, z) < 2.1 ? '#a9a59c' : (Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#b9b4aa' : '#c1bcb2'))
  for (const [x, z] of [
    [-2.5, -2.5],
    [2.5, -2.5]
  ] as const)
    lawn(s, x, z, 0.96, 0.96)
  const n = 40
  // Spodek naprawdę latający tylko z wyglądu: skośne ściany, pas okien i płaska kopuła
  flood(s, 0.1, q => {
    q.lathe(
      0,
      0,
      0,
      [
        [1.62, 0],
        [1.66, 0.26],
        [2.6, 1.02],
        [2.72, 1.08]
      ],
      ['#7d828a', '#8f959d', '#c3c9d0'],
      n
    )
    q.lathe(
      0,
      1.34,
      0,
      [
        [2.72, 0],
        [2.68, 0.06],
        [2.1, 0.32],
        [1.2, 0.52],
        [0.52, 0.6]
      ],
      ['#dfe4e8', '#a9b0b8', '#b7bec6', '#c5ccd3'],
      n
    )
  })
  s.as({glow: 1, gloss: 0.95, season: 'czysty'}, q =>
    q.lathe(
      0,
      1.08,
      0,
      [
        [2.68, 0],
        [2.7, 0.26]
      ],
      '#3f5a70',
      n
    )
  )
  around(n, a => {
    const w = ringSide(0, 0, 2.7, a)
    slab(s, w, 0, 1.07, 0.035, 0.28, 0.02, '#dfe4e8', {bottom: false})
  })
  // Płytki na brzuchu i żebra
  s.as({neon: 0.08}, q =>
    around(
      20,
      a => {
        const p = (r: number, y: number, d: number): Vec => [Math.sin(a) * r + Math.cos(a) * d, y, Math.cos(a) * r - Math.sin(a) * d]
        q.quad(p(1.67, 0.27, -0.035), p(1.67, 0.27, 0.035), p(2.61, 1.02, 0.035), p(2.61, 1.02, -0.035), '#6d727a')
        q.quad(p(2.69, 1.415, -0.03), p(2.69, 1.415, 0.03), p(2.11, 1.675, 0.025), p(2.11, 1.675, -0.025), '#e8ecef')
        q.quad(p(2.11, 1.675, -0.025), p(2.11, 1.675, 0.025), p(1.21, 1.875, 0.02), p(1.21, 1.875, -0.02), '#e8ecef')
      },
      0.5
    )
  )
  s.cylinder(0, 1.92, 0, 0.55, 0.1, '#e8ecef', {sides: 16})
  s.as({glow: 1, gloss: 0.9, season: 'czysty'}, q =>
    q.lathe(
      0,
      2.02,
      0,
      [
        [0.42, 0],
        [0.4, 0.12],
        [0, 0.22]
      ],
      ['#5b7f94', '#7fa3b5'],
      12
    )
  )
  neon(
    s,
    q => {
      around(n, (a, i) => q.box(...on(ringSide(0, 0, 2.725, a, 1.07), 0, 0, 0), 0.05, 0.035, 0.05, i % 2 ? '#7ad0ff' : '#ff9ad0'), 0.5)
      q.box(0, 2.26, 0, 0.05, 0.07, 0.05, '#ff4a3a')
    },
    1
  )
  // Trapy: cztery schody prowadzą na pokład
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const w = ringSide(0, 0, 1.6, a)
    slab(s, w, 0, 0, 0.72, 0.5, 0.42, '#b9b4aa', {top: '#cfcac0'})
    stairs(s, wall(Math.sin(a) * 2.02, Math.cos(a) * 2.02, a), 0, 0.72, 0.5, 5, 0.13, '#c9c4ba', 0)
    s.as({glow: 1, gloss: 0.8, season: 'czysty'}, q => plate(q, w, 0, 0.5, 0.5, 0.36, '#7fa3b5', 0.13))
    for (const m of [-1, 1]) stick(s, on(w, m * 0.36, 0.66, 0.42), on(w, m * 0.36, 0.2, 1.05), 0.014, '#5d6470')
  }
  // Filiżanka, od której jest ten spodek
  const [cx, cz] = [2.25, 2.3]
  s.as({gloss: 0.7, season: 'czysty'}, q => {
    q.lathe(
      cx,
      0,
      cz,
      [
        [0, 0.03],
        [0.34, 0.02],
        [0.44, 0.09],
        [0.42, 0.1],
        [0.2, 0.05]
      ],
      ['#e6e0d2', '#f7f5ee', '#f7f5ee', '#e6e0d2'],
      14
    )
    q.lathe(
      cx,
      0.05,
      cz,
      [
        [0.12, 0],
        [0.2, 0.08],
        [0.28, 0.26],
        [0.3, 0.42]
      ],
      ['#e6e0d2', '#f7f5ee', '#f7f5ee'],
      12
    )
    q.lathe(
      cx,
      0.36,
      cz,
      [
        [0.301, 0],
        [0.303, 0.035]
      ],
      '#c8372e',
      12
    )
    q.cylinder(cx, 0.4, cz, 0.275, 0.02, '#5a3a26', {sides: 12})
    q.tube(
      [
        [cx + 0.28, 0.38, cz],
        [cx + 0.43, 0.34, cz],
        [cx + 0.42, 0.2, cz],
        [cx + 0.26, 0.18, cz]
      ],
      0.03,
      '#f7f5ee',
      {sides: 5}
    )
  })
  s.as({season: 'czysty', sway: 0.3}, q => {
    for (const [i, x] of [-0.08, 0.06].entries())
      q.tube(
        [
          [cx + x, 0.46, cz],
          [cx + x + 0.05, 0.58, cz],
          [cx + x - 0.03, 0.7, cz],
          [cx + x + 0.02, 0.84 + i * 0.06, cz]
        ],
        0.022,
        '#f2f0ea',
        {sides: 4, r2: 0.004}
      )
  })
  shine(s, cx, cz, 0.7, '#ffe0b0', 0.6)
  neon(s, q => letters(q, wall(-2.2, 2.6, 0), 'KONCERT', 0, 0.52, 0.17, '#ffd24a'), 0.95)
  s.box(-2.2, 0.38, 2.57, 1.24, 0.28, 0.05, '#1d2433', {bottom: true})
    .box(-2.7, 0, 2.57, 0.04, 0.4, 0.04, '#5d6470')
    .box(-1.7, 0, 2.57, 0.04, 0.4, 0.04, '#5d6470')
  for (const [x, z] of [
    [-1.3, 2.7],
    [1.3, 2.7],
    [-2.75, 1.2],
    [2.75, -1.2],
    [2.75, 1.2],
    [-2.75, -1.2]
  ] as const)
    lamp(s, x, z)
  for (let i = 0; i < 8; i++) shine(s, ...polar(2.3, (i / 8) * Math.PI * 2 + 0.3), 1.2, i % 2 ? '#9ad8ff' : '#ffb8dc', 0.6)
  tree(s, -2.5, -2.4, 0.85, 3)
  tree(s, 2.5, -2.4, 0.9, 6)
  for (let i = 0; i < 6; i++) tourist(s, -0.3 + (i % 3) * 0.24, 2.72 + Math.floor(i / 3) * 0.16, 391 + i)
  return s
})

// --- Basen Narodowy ---

export const basennarodowy = variants(1, (_v, random) => {
  const s = new Shape()
  const [red, white, silver] = ['#cf2f2a', '#f4f1ea', '#c3c9d0']
  plaza(s, 9, (x, z) => (Math.hypot(x / 1.06, z) > 4.55 ? null : Math.hypot(x / 1.06, z) > 3.9 ? '#b9b4aa' : '#8f959d'))
  const [A, B, n] = [4.1, 3.72, 48]
  const at = (k: number, i: number, y: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [Math.sin(a) * A * k, y, Math.cos(a) * B * k]
  }
  // Biało-czerwona plecionka, lekko odchylona na zewnątrz
  s.as({gloss: 0.35, neon: 0.2}, q => {
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < 5; r++) {
        const [k0, k1] = [0.955 + r * 0.013, 0.955 + (r + 1) * 0.013]
        const [y0, y1] = [0.34 + r * 0.36, 0.34 + (r + 1) * 0.36]
        const c = (i + r * 2) % 7 === 0 ? silver : (Math.floor(i / 2) + r) % 3 ? red : white
        const [p, u, v, t] = [at(k0, i + 0.04, y0), at(k0, i + 0.96, y0), at(k1, i + 0.96, y1 - 0.02), at(k1, i + 0.04, y1 - 0.02)]
        // Co drugi panel jest przekręcony, stąd plecionka
        if ((i + r) % 2) q.tri(p, u, v, c).tri(p, v, t, shade(c, 0.93))
        else q.tri(p, u, t, shade(c, 0.95)).tri(u, v, t, c)
      }
    }
  })
  s.as({glow: 1, gloss: 0.8, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++)
      q.quad(at(0.93, i, 0), at(0.93, i + 1, 0), at(0.93, i + 1, 0.36), at(0.93, i, 0.36), i % 4 ? '#5b7f94' : '#3f4757')
  })
  for (let i = 0; i < n; i++) {
    s.quad(at(0.955, i + 1, 0.34), at(0.955, i, 0.34), at(0.93, i, 0.34), at(0.93, i + 1, 0.34), '#8f959d')
    if (i % 2 === 0) {
      const [f, t] = [at(1.05, i, 0), at(1.0, i, 2.42)]
      beam(s, f, t, 0.045, 0.045, '#eef1f4')
      stick(s, at(1.05, i, 0.02), at(0.99, i + 2, 2.2), 0.012, '#dfe5e8')
    }
  }
  // Trybuny: dwa poziomy krzesełek w barwach
  s.as({season: 'odsniezany', neon: 0.05}, q => {
    for (const [k0, y0, k1, y1, rows] of [
      [0.9, 1.98, 0.68, 1.12, 4],
      [0.68, 0.94, 0.47, 0.3, 4]
    ] as const) {
      for (let r = 0; r < rows; r++) {
        const [a, b] = [k0 + ((k1 - k0) * r) / rows, k0 + ((k1 - k0) * (r + 1)) / rows]
        const y = y1 + ((y0 - y1) * (rows - r - 0.5)) / rows
        const low = y - (y0 - y1) / rows
        for (let i = 0; i < n; i += 2) {
          const c = (i / 2 + r) % 6 < 2 ? white : random() < 0.12 ? silver : red
          q.quad(at(a, i, y), at(a, i + 2, y), at(b, i + 2, y), at(b, i, y), c)
          q.quad(at(b, i, y), at(b, i + 2, y), at(b, i + 2, low), at(b, i, low), shade(c, 0.8))
        }
      }
      for (let i = 0; i < n; i += 2)
        q.quad(at(k0, i + 2, y0 - 0.2), at(k0, i, y0 - 0.2), at(k0, i, y0 + 0.3), at(k0, i + 2, y0 + 0.3), '#6d727a')
    }
  })
  // Pierścień dachu i liny, na których wisi iglica
  s.as({neon: 0.1}, q => {
    for (let i = 0; i < n; i++) {
      q.quad(at(1.02, i, 2.24), at(1.02, i + 1, 2.24), at(0.84, i + 1, 2.4), at(0.84, i, 2.4), i % 2 ? '#e8ecef' : '#dfe4e8')
      q.quad(at(0.84, i, 2.4), at(0.84, i + 1, 2.4), at(0.6, i + 1, 2.3), at(0.6, i, 2.3), i % 2 ? '#f2f4f6' : '#e8ecef')
      q.quad(at(1.02, i + 1, 2.22), at(1.02, i, 2.22), at(0.6, i, 2.28), at(0.6, i + 1, 2.28), '#aab1b9')
      if (i % 3 === 0) stick(q, at(0.62, i, 2.3), [0, 2.62, 0], 0.011, '#c3c9d0')
    }
    for (let i = 0; i < n; i += 2) stick(q, at(0.6, i, 2.29), at(0.6, i + 2, 2.29), 0.03, '#aab1b9')
    q.lathe(
      0,
      2.1,
      0,
      [
        [0, 0],
        [0.05, 0.3],
        [0.13, 0.55],
        [0.05, 0.9],
        [0.02, 1.6],
        [0.006, 2.7]
      ],
      ['#dfe5e8', '#f2f4f6', '#eef1f4', '#dfe5e8', '#f2f4f6'],
      8
    )
    // Zwinięty dach czeka przy iglicy na ładniejszą pogodę
    q.lathe(
      0,
      2.5,
      0,
      [
        [0.1, 0],
        [0.24, 0.05],
        [0.2, 0.16],
        [0.08, 0.22]
      ],
      ['#f7f5ee', '#e6e4de', '#f7f5ee'],
      9
    )
  })
  neon(
    s,
    q => {
      q.box(0, 4.8, 0, 0.045, 0.05, 0.045, '#ff4a3a')
      for (let i = 0; i < n; i += 4) q.box(...at(0.62, i, 2.2), 0.09, 0.04, 0.09, '#fff6dc', {bottom: true})
    },
    1
  )
  // Murawa po słynnej ulewie: tory, kaczka i ratownik
  s.as({gloss: 0.95, season: 'czysty', neon: 0.22}, q => {
    for (let i = 0; i < n; i++) q.tri(at(0.47, i, 0.2), at(0.47, i + 1, 0.2), [0, 0.2, 0], i % 2 ? '#3fa3cf' : '#49add6')
  })
  for (let i = 0; i < n; i++)
    s.quad(at(0.5, i, 0.26), at(0.5, i + 1, 0.26), at(0.465, i + 1, 0.26), at(0.465, i, 0.26), '#f2eee4').quad(
      at(0.465, i, 0.26),
      at(0.465, i + 1, 0.26),
      at(0.465, i + 1, 0.16),
      at(0.465, i, 0.16),
      '#8fc4dc'
    )
  s.as({season: 'czysty'}, q => {
    for (const z of [-0.72, -0.24, 0.24, 0.72]) {
      const l = Math.sqrt(1 - (z / (B * 0.47)) ** 2) * A * 0.46
      for (let x = -l + 0.1; x < l - 0.05; x += 0.16) q.box(x, 0.2, z, 0.1, 0.025, 0.03, Math.round(x * 6) % 2 ? '#d8453a' : '#f7f5ee')
    }
    // Dmuchana kaczka i piłka, która tonęła na oczach milionów
    q.ico(0.75, 0.3, 0.02, 0.16, '#f6cf2a', {squash: 0.65})
      .ico(0.88, 0.46, 0.02, 0.085, '#f6cf2a')
      .box(0.98, 0.43, 0.02, 0.06, 0.025, 0.05, '#e8791e', {bottom: true})
    q.ico(-0.6, 0.23, -0.48, 0.06, ['#f7f5ee', '#26262e', '#f7f5ee'])
    for (const [x, z, c] of [
      [-1.1, 0.0, '#d8453a'],
      [0.2, 0.5, '#2f78b0'],
      [1.2, -0.5, '#2f8a5c']
    ] as const)
      q.box(x, 0.18, z, 0.16, 0.05, 0.07, c).ico(x + 0.11, 0.25, z, 0.045, '#f0c39a')
    q.box(-1.62, 0.26, -0.9, 0.05, 0.34, 0.05, '#f2eee4').box(-1.62, 0.6, -0.9, 0.14, 0.03, 0.14, '#d8453a', {bottom: true})
  })
  tourist(s, -1.62, -0.9, 401, 0.63)
  for (const m of [-1, 1]) {
    flagpole(s, m * 0.75, 4.1, 1.15)
    flagpole(s, m * 1.35, 4.0, 1.15)
    for (const a of [0.45, 1.1, 2.0, 2.7]) spot(s, m * Math.sin(a) * 4.42, Math.cos(a) * 4.12, 1.6, '#ff9a8a', 0.7)
    for (const [x, z, i] of [
      [4.15, 3.6, 3],
      [4.15, -3.7, 5],
      [3.5, 4.1, 7]
    ] as const)
      tree(s, m * x, z, 0.75, i)
  }
  shine(s, 0, 0, 2, '#a8e0ff', 1)
  for (let i = 0; i < 9; i++) tourist(s, -0.42 + (i % 3) * 0.28, 4.0 + Math.floor(i / 3) * 0.16, 411 + i)
  return s
})

// --- Świebodzin de Janeiro ---

export const swiebodzin = variants(1, () => {
  const s = new Shape()
  // Kopiec z głazów i trawy, schody od frontu
  relief(
    s,
    1.98,
    18,
    (x, z) => {
      const r = Math.hypot(x, z)
      if (Math.max(Math.abs(x), Math.abs(z)) > 1.97) return 0
      const h = r < 0.62 ? 0.86 : Math.max(0.012, 0.86 * (1 - (r - 0.62) / 1.15))
      return h + (r > 0.7 && r < 1.6 ? (rough(x, z, 3) - 0.5) * 0.12 : 0)
    },
    (x, y, z, up) => (y > 0.82 ? '#d3c9b4' : up < 0.8 && rough(x, z, 7) > 0.35 ? '#a39d94' : rough(x, z, 5) > 0.4 ? '#7fae48' : '#8aba4c')
  )
  s.box(0, 0, 0, 1.5, 0.03, 1.5, '#a39d94')
  for (let i = 0; i < 9; i++) s.box(0, 0, 1.72 - i * 0.125, 0.46, 0.05 + i * 0.094, 0.14, i % 2 ? '#d8cfbc' : '#cbc1ac')
  s.cylinder(0, 0.84, 0, 0.55, 0.08, '#d8cfbc', {sides: 14}).cylinder(0, 0.92, 0, 0.42, 0.08, '#e6dfce', {sides: 14})
  // Figura: długa szata w fałdach, szerokie rękawy, złota korona
  const [robe, fold, skin] = ['#f4f1ea', '#e2ddd2', '#ece4d8']
  flood(s, 0.34, q => {
    const y = 1.0
    const n = 20
    const rings = [
      [0.4, 0],
      [0.36, 0.3],
      [0.3, 0.9],
      [0.27, 1.35],
      [0.3, 1.72],
      [0.31, 1.95],
      [0.2, 2.12],
      [0.1, 2.2]
    ] as const
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < n; i++) {
        const at = (j: number, m: number): Vec => {
          const a = (j / n) * Math.PI * 2
          const deep = m < 4 ? 1 - (j % 2) * 0.13 * (1 - m / 5) : 1
          return [Math.sin(a) * rings[m]![0] * deep, y + rings[m]![1], Math.cos(a) * rings[m]![0] * deep * 0.74]
        }
        q.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), i % 2 ? robe : fold)
      }
    }
    // Płaszcz przez ramię i sznur
    q.tube(
      [
        [-0.24, y + 1.98, 0.1],
        [-0.02, y + 1.6, 0.235],
        [0.2, y + 1.2, 0.2]
      ],
      0.05,
      fold,
      {sides: 5}
    )
    q.lathe(
      0,
      y + 1.36,
      0,
      [
        [0.29, 0],
        [0.29, 0.05]
      ],
      '#d9cfb8',
      12
    )
    for (const m of [-1, 1]) {
      // Ręce rozłożone szeroko, jak na powitanie całego pociągu
      q.tube(
        [
          [m * 0.2, y + 1.98, 0],
          [m * 0.62, y + 1.93, 0.03],
          [m * 1.06, y + 1.86, 0.07]
        ],
        0.14,
        robe,
        {sides: 7, r2: 0.11}
      )
      const drape: [Vec, Vec, Vec] = [
        [m * 0.26, y + 1.62, 0.0],
        [m * 1.04, y + 1.76, 0.07],
        [m * 0.3, y + 1.96, 0.0]
      ]
      q.tri(...drape, fold).tri(drape[1], drape[0], drape[2], fold)
      q.tri([m * 0.98, y + 1.8, 0.07], [m * 1.05, y + 1.5, 0.08], [m * 0.72, y + 1.76, 0.05], robe).tri(
        [m * 1.05, y + 1.5, 0.08],
        [m * 0.98, y + 1.8, 0.07],
        [m * 0.72, y + 1.76, 0.05],
        fold
      )
      q.tube(
        [
          [m * 1.05, y + 1.86, 0.07],
          [m * 1.2, y + 1.86, 0.1]
        ],
        0.055,
        skin,
        {sides: 6, r2: 0.045}
      )
      q.box(m * 1.27, y + 1.83, 0.11, 0.15, 0.03, 0.1, skin, {bottom: true, taper: 0.8})
      q.box(m * 1.2, y + 1.86, 0.17, 0.035, 0.03, 0.06, skin, {bottom: true})
    }
    // Głowa, włosy, broda
    q.lathe(
      0,
      y + 2.16,
      0.01,
      [
        [0.085, 0],
        [0.09, 0.08],
        [0.145, 0.16],
        [0.155, 0.28],
        [0.11, 0.4],
        [0, 0.44]
      ],
      skin,
      10
    )
    q.lathe(
      0,
      y + 2.1,
      -0.05,
      [
        [0.15, 0],
        [0.18, 0.12],
        [0.18, 0.34],
        [0.12, 0.46],
        [0, 0.49]
      ],
      '#ddd5c6',
      9
    )
    q.lathe(
      0,
      y + 2.14,
      0.08,
      [
        [0, 0],
        [0.07, 0.06],
        [0.09, 0.13],
        [0.05, 0.17]
      ],
      '#ddd5c6',
      6
    )
    for (const m of [-1, 1]) q.box(m * 0.055, y + 2.41, 0.152, 0.034, 0.016, 0.012, '#8a8072')
    q.box(0, y + 2.35, 0.158, 0.028, 0.06, 0.028, skin, {taper: 0.6})
  })
  s.as({gloss: 0.95, neon: 0.45, season: 'czysty'}, q => {
    const n = 12
    const at = (i: number, r: number, y: number): Vec => [
      Math.sin((i / n) * Math.PI * 2) * r,
      y,
      Math.cos((i / n) * Math.PI * 2) * r - 0.02
    ]
    for (let i = 0; i < n; i++) {
      const tall = 3.78 + (i % 2) * 0.12
      const next = 3.78 + ((i + 1) % 2) * 0.12
      q.quad(at(i, 0.17, 3.56), at(i + 1, 0.17, 3.56), at(i + 1, 0.22, next), at(i, 0.22, tall), i % 2 ? '#f0bf3a' : '#e6b02c')
      q.quad(at(i + 1, 0.165, 3.56), at(i, 0.165, 3.56), at(i, 0.21, tall), at(i + 1, 0.21, next), '#c9962a')
      if (i % 2) q.ico(...at(i, 0.225, 3.92), 0.022, '#fff0b8')
    }
  })
  // Plaża w planach: parasol, leżak i trochę piasku już jest
  patch(s, 1.45, 1.6, 0.9, 0.62, '#ecd596', 4)
  parasol(s, 1.62, 1.52, 0.27, '#d8453a', '#f2eee4', 0.42)
  s.box(1.3, 0.04, 1.62, 0.32, 0.05, 0.15, '#2f78b0', {bottom: true})
  beam(s, [1.16, 0.08, 1.62], [1.06, 0.2, 1.62], 0.15, 0.03, '#2f78b0', {caps: true})
  for (const [x, z, i] of [
    [-1.6, -1.6, 4],
    [1.62, -1.6, 6],
    [-1.65, 0.2, 8]
  ] as const)
    tree(s, x, z, 0.62, i, 'kula', 0)
  flowers(s, -0.62, 1.72, 0.5, 0.24, 5, ['#f0bf2a', '#f2eee4'])
  for (const a of [0.55, -0.55, 2.4, -2.4]) spot(s, ...polar(1.72, a), 1.5, '#fff0d0', 0.9)
  shine(s, 0, 0, 1.4, '#fff0d0', 0.8)
  lamp(s, 0.4, 1.8, 0.5)
  lamp(s, -0.4, 1.86, 0.5)
  for (const [i, [x, z]] of (
    [
      [-1.2, 1.72],
      [-1.42, 1.5],
      [0.72, 1.82]
    ] as const
  ).entries())
    tourist(s, x, z, 431 + i)
  return s
})

// --- Kopiec Kreta i Kościuszki ---

export const kopiec = variants(1, () => {
  const s = new Shape()
  const [brick, trim] = ['#b0563f', '#d9c3a0']
  lawn(s, 0, 0, 4.98, 4.98, '#83b549')
  // Austriacki fort u stóp: ceglany pierścień z bramą
  const n = 12
  flood(s, 0.12, q =>
    around(n, (a, i) => {
      const r = 2.05
      const w = ringSide(0, 0, r * Math.cos(Math.PI / n), a)
      const l = 2 * r * Math.sin(Math.PI / n)
      if (i) {
        slab(q, w, 0, 0, l + 0.02, 0.5, 0.24, brick, {from: -0.24, top: '#8aa85a'})
        for (const d of [-0.28, 0.28]) arch(q, w, d, 0.1, 0.18, 0.24, '#33271f', {n: 4, frame: trim, gloss: 0, glow: 0.7})
      } else {
        pierced(q, w, -l / 2, l / 2, 0, 0.7, 0.26, [{a: 0, wide: 0.42, h: 0.5}], brick, {inner: trim})
        for (const m of [-1, 1]) slab(q, w, m * 0.36, 0, 0.12, 0.82, 0.05, trim, {bottom: false})
      }
      slab(q, w, 0, i ? 0.44 : 0.66, l + 0.03, 0.06, 0.03, trim)
    })
  )
  // Sam kopiec: trawiasty stożek
  const [R, H, N] = [1.68, 2.95, 26]
  const radius = (t: number): number => R * (1 - t) ** 0.86 * 0.86 + 0.24
  const rings = Array.from({length: 9}, (_, i): [number, number] => [radius(i / 8), (i / 8) * H])
  s.as({season: 'trawa'}, q => {
    for (let k = 0; k < 8; k++) {
      for (let i = 0; i < N; i++) {
        const at = (j: number, m: number): Vec => {
          const a = ((j + (m % 2) * 0.5) / N) * Math.PI * 2
          return [Math.sin(a) * rings[m]![0], rings[m]![1], Math.cos(a) * rings[m]![0]]
        }
        const c = nth(['#7fb045', '#8aba4c', '#76a640', '#83b549'], i * 7 + k * 3)
        q.tri(at(i, k), at(i + 1, k), k % 2 ? at(i + 1, k + 1) : at(i, k + 1), c)
        q.tri(k % 2 ? at(i, k) : at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), shade(c, 0.96))
      }
    }
  })
  // Dwie ścieżki wiją się na szczyt i nigdy się nie spotykają
  for (const m of [0, Math.PI]) {
    const M = 46
    for (let i = 0; i < M; i++) {
      const at = (j: number, out: number): Vec => {
        const t = j / M
        const a = m + t * Math.PI * 3.1
        const r = radius(t * 0.985) + 0.012 + out
        return [Math.sin(a) * r, t * 0.985 * H + (out ? -0.035 : 0.02), Math.cos(a) * r]
      }
      s.quad(at(i, 0.1), at(i + 1, 0.1), at(i + 1, 0), at(i, 0), i % 2 ? '#dccfae' : '#d3c5a2')
      if (i % 5 === 2) {
        const [x, y, z] = at(i, 0.09)
        s.box(x, y, z, 0.018, 0.12, 0.018, '#8a5f38')
      }
    }
  }
  s.cylinder(0, H - 0.01, 0, 0.27, 0.05, '#cfc2a4', {sides: 12})
  s.ico(0.02, H + 0.1, -0.03, 0.12, ['#8f8a84', '#a39d94'], {jag: 0.15, squash: 0.8, flat: 0.5, seed: 4})
  flagpole(s, 0, 0.06, 0.85, H + 0.04)
  tourist(s, 0.17, 0.08, 441, H + 0.04)
  tourist(s, -0.16, 0.12, 443, H + 0.04)
  // Kret w kasku i jego własne, konkurencyjne kopce
  const hill = (x: number, z: number, r: number, i: number): Shape =>
    s.as({season: 'zwykly'}, q => q.ico(x, 0.02, z, r, ['#7d5d40', '#8a6a48', '#6f5238'], {jag: 0.16, squash: 0.75, flat: 0.1, seed: i}))
  hill(-1.55, 2.12, 0.2, 1)
  hill(-1.98, 1.72, 0.15, 2)
  hill(-1.1, 2.25, 0.12, 3)
  hill(2.1, 1.75, 0.16, 4)
  const [kx, kz] = [-1.55, 2.12]
  s.as({season: 'czysty'}, q => {
    q.ico(kx, 0.23, kz + 0.02, 0.12, '#33302f', {detail: 1, squash: 1.1})
    q.lathe(
      kx,
      0.21,
      kz + 0.12,
      [
        [0.03, 0],
        [0.022, 0.03],
        [0, 0.04]
      ],
      '#e98fa8',
      6
    )
    q.box(kx, 0.2, kz + 0.15, 0.036, 0.03, 0.03, '#e98fa8')
    for (const m of [-1, 1])
      q.box(kx + m * 0.13, 0.15, kz + 0.1, 0.05, 0.03, 0.08, '#e98fa8', {bottom: true}).box(
        kx + m * 0.045,
        0.27,
        kz + 0.115,
        0.018,
        0.018,
        0.012,
        '#f7f5ee'
      )
    q.lathe(
      kx,
      0.29,
      kz + 0.01,
      [
        [0.15, 0],
        [0.12, 0.015],
        [0.105, 0.06],
        [0, 0.11]
      ],
      '#f0bf2a',
      9
    )
  })
  neon(s, q => q.box(kx, 0.36, kz + 0.1, 0.035, 0.03, 0.02, '#fff6c8'), 0.95)
  shine(s, kx, kz + 0.25, 0.6, '#fff0c0', 0.7)
  // Taczka, od której wszystko się zaczęło
  const [tx, tz] = [1.35, 2.18]
  s.box(tx, 0.1, tz, 0.24, 0.1, 0.18, '#8a5f38', {taper: 1.25, bottom: true, top: '#7d5d40'})
  s.barrel(tx + 0.19, 0.07, tz, 0.07, 0.03, '#5a3f2a', {along: 'z', sides: 8})
  for (const m of [-1, 1]) stick(s, [tx + 0.18, 0.09, tz + m * 0.07], [tx - 0.3, 0.17, tz + m * 0.09], 0.012, '#6f4a2c')
  patch(s, 0, 2.2, 0.5, 0.58, '#d8cba8', 2)
  for (const [x, z, i] of [
    [-2.15, -2.1, 3],
    [2.15, -2.15, 5],
    [-2.2, 0.2, 7],
    [2.2, 0.0, 9],
    [0.4, -2.3, 6]
  ] as const)
    tree(s, x, z, 0.85, i)
  bush(s, 2.2, 1.2, 0.16, 5)
  for (const [x, z] of [
    [-0.5, 2.3],
    [0.5, 2.3]
  ] as const)
    lamp(s, x, z, 0.5)
  for (const a of [0.9, -0.9, 2.2, -2.2]) shine(s, ...polar(1.8, a), 1.2, '#ffd9a0', 0.7)
  tourist(s, 0.12, 2.36, 445)
  bench(s, 0.95, 2.34, Math.PI)
  return s
})

// --- Giewont z Kolejką na Szczyt ---

/** Grzbiet z profilu: czoło, nos, wąsy, broda i ręce złożone na piersi */
const RIDGE: readonly (readonly [number, number])[] = [
  [-4.5, 0],
  [-3.9, 1.5],
  [-3.35, 2.75],
  [-2.95, 3.5],
  [-2.65, 3.32],
  [-2.35, 4.05],
  [-2.1, 3.42],
  [-1.85, 3.5],
  [-1.6, 3.3],
  [-1.35, 3.72],
  [-1.05, 3.05],
  [-0.7, 3.2],
  [-0.2, 4.6],
  [0.25, 5.35],
  [0.8, 4.75],
  [1.4, 4.3],
  [2.0, 4.42],
  [2.7, 3.5],
  [3.3, 2.7],
  [3.9, 1.5],
  [4.5, 0]
]
const crest = (x: number): number => {
  const i = Math.max(
    1,
    RIDGE.findIndex(p => p[0] >= x)
  )
  const [a, b] = [RIDGE[i - 1]!, RIDGE[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

export const giewont = variants(1, (_v, random) => {
  const s = new Shape()
  const [RZ, FRONT, BACK] = [-0.75, 1.5, -2.5]
  const height = (x: number, z: number): number => {
    if (Math.max(Math.abs(x), Math.abs(z)) > 4.42) return 0
    const top = crest(x)
    // Od frontu urwisko i piargi, z tyłu łagodny stok
    const d = z > RZ ? (z - RZ) / 4.0 : (RZ - z) / 3.5
    const k = z > RZ ? (d < 0.5 ? 1 - d * 0.72 : 0.64 * (Math.max(0, 1 - d) / 0.5) ** 1.7) : Math.max(0, 1 - d ** 1.15)
    let h = top * k + (rough(x, z, 3) - 0.5) * 0.36 * Math.min(1, top * k)
    // Wkop toru przed portalami
    if (z > FRONT + 0.05 || z < BACK - 0.05) h *= Math.min(1, Math.max(0, (Math.abs(x) - 0.5) / 0.85))
    else if (Math.abs(x) < 0.8) h = z > FRONT - 0.1 || z < BACK + 0.1 ? 1.86 : Math.max(h, 1.75)
    return Math.max(0.006, h)
  }
  relief(
    s,
    4.5,
    36,
    height,
    (x, y, z, up) => {
      const v = rough(x, z, 9)
      if (up < 0.62) return v > 0.66 ? '#b5b0a8' : v > 0.33 ? '#a39e96' : '#938e87'
      if (y > 3.4) return v > 0.5 ? '#aaa59c' : '#96a06a'
      return y > 1.5 ? (v > 0.5 ? '#7f9a50' : '#8aa35a') : v > 0.5 ? '#6f9a45' : '#7ba74b'
    },
    (x, z) => Math.abs(x) < 0.5 && (z > FRONT || z < BACK)
  )
  // Tunel pod szczytem: rycerz śpi, więc pociąg nie trąbi
  const [w, h] = [0.55, 1.36]
  s.as({season: 'czysty'}, q => {
    q.quad([-w, 0, FRONT], [-w, 0, BACK], [-w, h, BACK], [-w, h, FRONT], '#5d5852')
    q.quad([w, 0, BACK], [w, 0, FRONT], [w, h, FRONT], [w, h, BACK], '#5d5852')
    q.quad([-w, h, BACK], [w, h, BACK], [w, h, FRONT], [-w, h, FRONT], '#4a4641')
    for (const z of [1, 0, -1, -2]) q.as({neon: 0.8}, g => g.box(-w + 0.02, 1.02, z * 0.95, 0.03, 0.06, 0.12, '#ffd9a0'))
  })
  for (const [z, turn] of [
    [FRONT, 0],
    [BACK, Math.PI]
  ] as const) {
    const m = turn ? -1 : 1
    const f = wall(0, z + m * 0.2, turn)
    pierced(s, f, -1.05, 1.05, 0, 1.92, 0.34, [{a: 0, wide: 1.08, h: 1.42}], '#a8a197', {inner: '#7d776f'})
    slab(s, f, 0, 1.86, 2.2, 0.1, 0.06, '#c4bdb1', {from: -0.3})
    for (const e of [-1, 1]) slab(s, f, e * 0.94, 0, 0.24, 1.86, 0.06, '#b9b2a6', {bottom: false})
    // Klucz łuku w kształcie parzenicy
    slab(s, f, 0, 1.44, 0.2, 0.26, 0.05, '#c4bdb1')
    plate(s, f, 0, 1.5, 0.09, 0.13, '#c8372e', 0.054)
  }
  // Krzyż na szczycie
  s.as({neon: 0.3, gloss: 0.4}, q => {
    crux(q, 0.25, 5.28, RZ, 0.92, '#d3d8dc', 0.07)
    for (const m of [-1, 1]) stick(q, [0.25 + m * 0.16, 5.2, RZ], [0.25, 5.62, RZ], 0.012, '#aab4be')
  })
  shine(s, 0.25, RZ, 0.8, '#fff0d0', 0.4)
  // Kolejka na szczyt: jedna osoba robi zdjęcie, reszta czeka
  for (let i = 0; i < 15; i++) {
    const t = i / 14
    const x = 0.42 + t * 2.5
    const z = RZ + 0.06 + Math.sin(t * 6) * 0.1
    tourist(s, x, z, 451 + i, height(Math.round(x * 4) / 4, -0.75) - 0.06)
  }
  // Reglowy las, bacówka, owce i stragan z oscypkami
  for (let i = 0; i < 44; i++) {
    const [x, z] = [(random() - 0.5) * 8.3, i % 3 ? 2.0 + random() * 1.7 : -2.6 - random() * 1.6]
    if (Math.abs(x) < 1.25 || (x > 1.4 && z > 2.6)) continue
    tree(s, x, z, 0.55 + random() * 0.45, i, 'swierk', Math.max(0, height(x, z) - 0.06))
  }
  const [bx, bz] = [2.7, 3.45]
  s.box(bx, 0, bz, 1.0, 0.16, 0.72, '#a39d94')
  shell(s, bx, 0.16, bz, 0.94, 0.4, 0.66, '#9a6a3c')
  for (const k of [0, 1, 2, 3] as const)
    for (const y of [0.05, 0.13, 0.21, 0.29]) plate(s, wallOf(bx, bz, 0.94, 0.66, k, 0.16), 0, y, k % 2 ? 0.66 : 0.94, 0.012, '#6f4a2c')
  gableRoof(s, bx, 0.56, bz, 0.94, 0.62, 0.66, '#5a4330', {wall: '#a8753f', eave: 0.14, verge: 0.1})
  arch(s, wall(bx, bz + 0.33, 0), -0.24, 0.28, 0.16, 0.18, '#f0c878', {kind: 'prosty', glow: 1, frame: '#f2eee4'})
  arch(s, wall(bx, bz + 0.33, 0), 0.24, 0.28, 0.16, 0.18, '#f0c878', {kind: 'prosty', glow: 1, frame: '#f2eee4'})
  arch(s, wall(bx, bz + 0.33, 0), 0, 0.02, 0.18, 0.36, '#5a3a26', {frame: '#c9a878', gloss: 0})
  s.box(bx + 0.28, 0.9, bz, 0.11, 0.36, 0.11, '#a39d94')
  s.as({season: 'czysty', sway: 0.3}, q => {
    for (let i = 0; i < 3; i++)
      q.ico(bx + 0.3 + i * 0.07, 1.36 + i * 0.18, bz, 0.07 + i * 0.035, ['#f2f0ea', '#dedcd4'], {jag: 0.12, seed: i})
  })
  const [ox, oz] = [-1.7, 3.95]
  s.box(ox, 0, oz, 0.62, 0.2, 0.26, '#8a5f38', {top: '#c9a878'})
  for (const m of [-1, 1]) s.box(ox + m * 0.29, 0.2, oz - 0.1, 0.025, 0.34, 0.025, '#6f4a2c')
  s.quad(
    [ox - 0.36, 0.5, oz + 0.16],
    [ox + 0.36, 0.5, oz + 0.16],
    [ox + 0.36, 0.62, oz - 0.16],
    [ox - 0.36, 0.62, oz - 0.16],
    '#c8372e'
  ).quad([ox + 0.36, 0.5, oz + 0.16], [ox - 0.36, 0.5, oz + 0.16], [ox - 0.36, 0.62, oz - 0.16], [ox + 0.36, 0.62, oz - 0.16], '#8f2a22')
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 6; i++)
      q.lathe(
        ox - 0.22 + i * 0.09,
        0.2,
        oz + 0.03,
        [
          [0.008, 0],
          [0.032, 0.03],
          [0.032, 0.06],
          [0.008, 0.09]
        ],
        i % 2 ? '#e0a84a' : '#d9963a',
        6
      )
  })
  neon(s, q => letters(q, wall(ox, oz + 0.17, 0), 'SER', 0, 0.45, 0.09, '#ffe2a0', {out: 0.0}), 0.8)
  for (const [x, z, t] of [
    [-2.7, 3.7, 0.4],
    [-3.1, 4.0, 1.9],
    [-3.4, 3.6, 3.2],
    [1.7, 4.1, 5.1]
  ] as const) {
    const q = new Shape()
      .ico(0, 0.15, 0, 0.12, ['#f2eee4', '#e6e0d2'], {squash: 0.8, jag: 0.1})
      .box(0, 0.14, 0.12, 0.06, 0.08, 0.07, '#33343c')
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      q.box(a * 0.055, 0, b * 0.055, 0.02, 0.08, 0.02, '#33343c')
    s.add(q, x, height(x, z), z, t)
  }
  for (const [i, [x, z]] of (
    [
      [-1.4, 4.15],
      [-1.95, 4.2],
      [3.6, 3.9]
    ] as const
  ).entries())
    tourist(s, x, z, 471 + i)
  lamp(s, 2.0, 4.2, 0.5)
  lamp(s, -0.95, 4.2, 0.5)
  shine(s, bx, bz + 0.6, 1, '#ffbf73', 0.8)
  shine(s, 0, 2.2, 1, '#ffd9a0', 0.6)
  shine(s, ox, oz + 0.3, 0.7, '#ffbf73', 0.7)
  return s
})
