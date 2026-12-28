import {hash} from '../../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {linesOf} from '../../litery.ts'
import {
  bush,
  figure,
  flowers,
  hedge,
  lawn,
  letters,
  parked,
  patch,
  paving,
  plate,
  shine,
  slab,
  spin,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, variants} from '../../tools.ts'
import {
  beacon,
  cliff,
  columns,
  crag,
  cut,
  dome,
  field,
  finial,
  flap,
  flood,
  gate,
  lit,
  loft,
  ngon,
  niche,
  palm,
  type Pt,
  rect,
  relief,
  spotlight,
  tourists,
  tower,
  water
} from './klocki.ts'

// Obie Ameryki: od łuku nad torem po piramidę z dostawą na pierwszy stopień

/** Zielona pani z pochodnią. Turyści płyną do niej promem, bo pociąg jeszcze nie pływa. */
export const wolnosc = variants(2, v => {
  const s = new Shape()
  const [green, light, stone] = ['#7fb9a2', '#94cab4', '#cdbfa6']
  water(s, q => field(q, rect(3.96, 3.96), 0.03, '#2f86ab'))
  s.prism(ngon(14, 1.86, 0.1), 0, 0.12, '#a59b89', {top: '#86b04c'})
  // Fort w kształcie gwiazdy
  const star = (r: number): Pt[] =>
    Array.from({length: 22}, (_, i): Pt => {
      const a = (i / 22) * Math.PI * 2 + Math.PI / 2
      const k = i % 2 ? r : r * 0.78
      return [Math.cos(a) * k, -Math.sin(a) * k]
    })
  loft(
    s,
    [
      {y: 0.12, p: star(1.66)},
      {y: 0.5, p: star(1.56)}
    ],
    (_, i) => shade('#b8a98f', 0.95 + (i % 2) * 0.06),
    '#d2c6b0'
  )
  loft(
    s,
    [
      {y: 0.5, p: star(1.6)},
      {y: 0.56, p: star(1.6)}
    ],
    '#ddd2bd',
    '#cdc1aa'
  )
  flood(
    s,
    q => {
      loft(
        q,
        [
          {y: 0.56, p: rect(1.5, 1.5)},
          {y: 0.8, p: rect(1.4, 1.4)}
        ],
        stone,
        '#ddd2bd'
      )
      loft(
        q,
        [
          {y: 0.8, p: rect(1.15, 1.15)},
          {y: 1.5, p: rect(1.02, 1.02)},
          {y: 2.25, p: rect(0.9, 0.9)}
        ],
        (k, i) => shade(stone, 0.96 + k * 0.05 + (i % 2) * 0.03)
      )
      q.box(0, 1.42, 0, 1.12, 0.07, 1.12, '#ddd2bd', {bottom: true})
      q.box(0, 2.25, 0, 1.06, 0.09, 1.06, '#ddd2bd', {bottom: true})
      q.box(0, 2.34, 0, 0.84, 0.13, 0.84, stone, {taper: 0.92})
      for (const side of [0, 1, 2, 3] as const) {
        const f = wallOf(0, 0, 1, 1, side, 1.55)
        plate(q, f, 0, 0, 0.56, 0.58, '#7d7160', -0.02)
        for (const a of [-0.28, -0.1, 0.1, 0.28]) slab(q, f, a, 0, 0.07, 0.6, 0.06, '#ddd2bd', {from: -0.03})
        const g = wallOf(0, 0, 1.13, 1.13, side, 0.82)
        plate(q, g, 0, 0, 0.22, 0.36, side ? '#8d806c' : '#5a4a3a', 0.006)
      }
      const y = 2.47
      const fold = (r: number, d: number, z = 0): Pt[] =>
        Array.from({length: 16}, (_, i): Pt => {
          const a = (i / 16) * Math.PI * 2
          const k = i % 2 ? 1 : 0.86
          return [Math.cos(a) * r * k, z - Math.sin(a) * d * k]
        })
      loft(
        q,
        [
          {y, p: fold(0.37, 0.34)},
          {y: y + 0.45, p: fold(0.35, 0.32)},
          {y: y + 0.9, p: fold(0.3, 0.26)},
          {y: y + 1.25, p: fold(0.27, 0.21, 0.01)},
          {y: y + 1.5, p: fold(0.27, 0.17)},
          {y: y + 1.62, p: fold(0.13, 0.12)}
        ],
        (k, i) => (i % 2 ? light : shade(green, 0.93 + (k % 2) * 0.06))
      )
      // Szal przerzucony przez ramię
      for (let i = 0; i < 4; i++)
        beam(
          q,
          [-0.22 + i * 0.03, y + 1.5 - i * 0.05, 0.13],
          [0.26 + i * 0.02, y + 0.82 - i * 0.11, 0.2],
          0.06,
          0.05,
          i % 2 ? green : light
        )
      // Prawa ręka z pochodnią, dla patrzącego po lewej
      q.tube(
        [
          [-0.2, y + 1.48, 0],
          [-0.34, y + 1.78, 0.02],
          [-0.33, y + 2.2, 0.03]
        ],
        0.09,
        light,
        {sides: 7, r2: 0.05}
      )
      q.lathe(
        -0.33,
        y + 2.16,
        0.03,
        [
          [0.03, 0],
          [0.045, 0.16],
          [0.11, 0.22],
          [0.11, 0.27],
          [0.04, 0.28]
        ],
        green,
        9
      )
      // Tabliczka z rozkładem jazdy
      q.tube(
        [
          [0.22, y + 1.42, 0],
          [0.34, y + 1.15, 0.04],
          [0.24, y + 1.02, 0.2]
        ],
        0.08,
        green,
        {sides: 6}
      )
      beam(q, [0.27, y + 0.92, 0.22], [0.37, y + 1.42, 0.14], 0.055, 0.26, light, {caps: true})
      // Głowa, włosy i korona z siedmiu promieni
      q.cylinder(0, y + 1.55, 0, 0.08, 0.16, green, {sides: 8})
      q.ico(0, y + 1.8, 0.01, 0.15, [light, green], {detail: 1, squash: 1.18})
      q.ico(0, y + 1.8, -0.05, 0.155, shade(green, 0.9), {detail: 1, squash: 1.05})
      q.box(0, y + 1.77, 0.15, 0.03, 0.07, 0.03, light, {taper: 0.6})
      for (const m of [-1, 1]) q.box(m * 0.055, y + 1.82, 0.142, 0.04, 0.018, 0.02, '#4d8570')
      q.box(0, y + 1.71, 0.142, 0.06, 0.014, 0.02, '#4d8570')
      q.lathe(
        0,
        y + 1.88,
        0,
        [
          [0.165, 0],
          [0.185, 0.05],
          [0.15, 0.07]
        ],
        light,
        12
      )
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.08 + (i / 6) * 0.84)
        beam(
          q,
          [Math.cos(a) * 0.15, y + 1.91 + Math.sin(a) * 0.03, 0],
          [Math.cos(a) * 0.42, y + 1.94 + Math.sin(a) * 0.24, -0.02],
          0.05,
          0.03,
          light,
          {tip: 0.1}
        )
      }
    },
    0.14
  )
  lit(
    s,
    q =>
      q.lathe(
        -0.33,
        4.9,
        0.03,
        [
          [0.07, 0],
          [0.095, 0.08],
          [0.05, 0.2],
          [0, 0.32]
        ],
        ['#ffc83a', '#ffdf7a', '#fff0b0'],
        7
      ),
    1
  )
  lit(
    s,
    q => {
      for (let i = 0; i < 5; i++)
        q.box(
          Math.cos(Math.PI * (0.2 + i * 0.15)) * 0.17,
          4.385,
          0.08 + Math.sin(Math.PI * (0.2 + i * 0.15)) * 0.1,
          0.03,
          0.022,
          0.02,
          '#fff0b0'
        )
    },
    0.8
  )
  // Prom, na którym wszyscy stoją po jednej stronie
  s.box(1.15, 0.03, 1.72, 0.82, 0.13, 0.26, '#d8452f', {taper: 1.12}).box(1.12, 0.16, 1.72, 0.6, 0.11, 0.2, '#ffffff')
  s.as({gloss: 0.7, season: 'czysty'}, q => q.box(1.12, 0.19, 1.72, 0.61, 0.04, 0.21, '#54809f', {glow: 1}))
  s.box(0.98, 0.27, 1.72, 0.1, 0.1, 0.1, '#f2c21a')
  s.box(0, 0, 1.68, 0.4, 0.12, 0.5, '#a8753f')
  for (const [i, a] of [0.5, 2.7, 3.6, 5.6].entries()) tree(s, Math.cos(a) * 1.62, -Math.sin(a) * 1.62, 0.5, i + v, 'kula', 0.12)
  tourists(
    s,
    [
      [0.05, 1.62],
      [-0.16, 1.7],
      [0.55, 1.5]
    ],
    320 + v,
    0.13
  )
  shine(s, 0, 0.5, 2.2, '#d8ffe8', 1.1)
  return shine(s, 0, 1.6, 1.2, '#ffe0a8', 0.6)
})

/** Kolumny, trawnik i śmigłowiec zaparkowany tam, gdzie u innych stoi grill */
export const bialyDom = variants(2, v => {
  const s = new Shape()
  const [white, soft, roof] = ['#f8f7f2', '#e9e7df', '#a9adb0']
  lawn(s, 0, 0, 5.94, 5.94, '#83b94a')
  const cz = -1.1
  const W = 2.9
  const D = 1.35
  const H = 1.12
  const glassy = (w: ReturnType<typeof wall>, xs: readonly number[], y: number, h: number, brow: boolean, lamp: number): void => {
    for (const [i, a] of xs.entries()) {
      plate(s, w, a, y - 0.02, 0.15, h + 0.04, '#ffffff', 0.006)
      s.as({gloss: 0.8, season: 'czysty'}, q => plate(q, w, a, y, 0.11, h, '#55738c', 0.011, i % lamp ? 1 : 0))
      if (brow) slab(s, w, a, y + h + 0.03, 0.18, 0.025, 0.03, soft)
    }
  }
  flood(
    s,
    q => {
      q.box(0, 0, cz, W, H, D, white, {top: roof})
      q.box(0, 0, cz, W + 0.04, 0.14, D + 0.04, soft)
      q.box(0, H - 0.06, cz, W + 0.1, 0.07, D + 0.1, soft, {bottom: true})
      // Balustrada na dachu i cofnięte ostatnie piętro
      for (const side of [0, 1, 2, 3] as const) {
        const f = wallOf(0, cz, W, D, side, H)
        const long = side % 2 ? D : W
        slab(q, f, 0, 0.12, long, 0.025, 0.03, white, {from: -0.03})
        const n = Math.round(long / 0.09)
        for (let i = 0; i <= n; i++) plate(q, f, -long / 2 + (i * long) / n, 0, 0.03, 0.12, white, 0)
      }
      q.box(0, H, cz, W * 0.72, 0.22, D * 0.6, white, {top: roof})
      // Portyk z naczółkiem
      q.box(0, 0, cz + D / 2 + 0.24, 1.15, 0.12, 0.52, soft)
      columns(q, [-0.5, cz + D / 2 + 0.44], [0.5, cz + D / 2 + 0.44], 4, 0.12, 0.93, 0.055, white, {sides: 9, cap: soft})
      for (const m of [-1, 1])
        columns(q, [m * 0.5, cz + D / 2 + 0.1], [m * 0.5, cz + D / 2 + 0.1], 1, 0.12, 0.93, 0.055, white, {sides: 9, cap: soft})
      q.box(0, 1.05, cz + D / 2 + 0.23, 1.2, 0.13, 0.56, white, {bottom: true})
      q.gable(0, 1.18, cz + D / 2 + 0.23, 1.28, 0.27, 0.62, roof, {along: 'z', wall: white})
      // Okrągły ganek od ogrodu
      q.cylinder(0, 0, cz - D / 2, 0.5, 1.06, white, {sides: 16})
      columns(q, [-0.45, cz - D / 2 - 0.42], [0.45, cz - D / 2 - 0.42], 4, 0.1, 0.95, 0.045, white, {sides: 8})
      q.cylinder(0, 1.06, cz - D / 2, 0.62, 0.1, soft, {sides: 16})
      // Galerie i skrzydła, w jednym z nich gabinet bez kantów
      for (const m of [-1, 1]) {
        q.box(m * 1.95, 0, cz - 0.1, 1.05, 0.36, 0.4, white, {top: soft})
        columns(q, [m * 1.55, cz + 0.16], [m * 2.35, cz + 0.16], 6, 0, 0.34, 0.025, white, {sides: 5})
        q.box(m * 1.95, 0.34, cz - 0.02, 1.05, 0.05, 0.56, soft, {bottom: true})
        q.box(m * 2.5, 0, cz + 0.3, 0.76, 0.52, 1.25, white, {top: roof})
        q.box(m * 2.5, 0.5, cz + 0.3, 0.82, 0.05, 1.31, soft, {bottom: true, top: roof})
      }
      q.cylinder(-2.5, 0, cz + 0.98, 0.3, 0.46, white, {sides: 12})
    },
    0.14
  )
  const front = wall(0, cz + D / 2, 0)
  const back = wall(0, cz - D / 2, Math.PI)
  const xs = [-1.3, -1.02, -0.74, 0.74, 1.02, 1.3]
  for (const f of [front, back]) {
    glassy(f, xs, 0.26, 0.26, true, 5)
    glassy(f, xs, 0.7, 0.22, false, 3)
  }
  glassy(front, [-0.32, 0.32], 0.26, 0.3, true, 9)
  glassy(front, [-0.32, 0, 0.32], 0.7, 0.22, false, 9)
  for (const side of [1, 3] as const) {
    glassy(wallOf(0, cz, W, D, side), [-0.45, -0.15, 0.15, 0.45], 0.62, 0.24, false, 3)
    glassy(wallOf(side === 1 ? 2.5 : -2.5, cz + 0.3, 0.76, 1.25, side), [-0.42, -0.14, 0.14, 0.42], 0.14, 0.22, false, 4)
  }
  for (const m of [-1, 1]) glassy(wallOf(m * 2.5, cz + 0.3, 0.76, 1.25, 0), m > 0 ? [-0.2, 0, 0.2] : [0.24], 0.14, 0.22, false, 4)
  slab(s, front, 0, 0.12, 0.2, 0.42, 0.02, '#3a4a58')
  lit(s, q => q.box(0, 0.86, cz + D / 2 + 0.28, 0.09, 0.13, 0.09, '#ffe2a0', {bottom: true}), 0.9)
  // Maszt z flagą w paski
  const fy = H + 0.22
  stick(s, [0, fy, cz], [0, fy + 0.85, cz], 0.014, '#dfe2e4')
  s.as({sway: 0.4, season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++) {
      const y = fy + 0.5 + i * 0.062
      flap(
        q,
        [
          [0.01, y, cz],
          [0.44, y - 0.02, cz + 0.05],
          [0.44, y + 0.042, cz + 0.05],
          [0.01, y + 0.062, cz]
        ],
        i % 2 ? '#ffffff' : '#c8372d'
      )
    }
    flap(
      q,
      [
        [0.008, fy + 0.65, cz + 0.008],
        [0.19, fy + 0.64, cz + 0.03],
        [0.19, fy + 0.81, cz + 0.03],
        [0.008, fy + 0.812, cz + 0.008]
      ],
      '#2f4f8f'
    )
    flap(
      q,
      [
        [0.19, fy + 0.64, cz + 0.014],
        [0.008, fy + 0.65, cz - 0.008],
        [0.008, fy + 0.812, cz - 0.008],
        [0.19, fy + 0.81, cz + 0.014]
      ],
      '#2f4f8f'
    )
  })
  // Podjazd w pętlę i fontanna w środku
  for (let i = 0; i < 20; i++) {
    const [a, b] = [(i / 20) * Math.PI * 2, ((i + 1) / 20) * Math.PI * 2]
    const p = (t: number, r: number): Vec => [Math.cos(t) * r * 1.35, 0.018, 1.05 - Math.sin(t) * r]
    s.as({season: 'odsniezany'}, q => q.quad(p(a, 0.72), p(a, 0.98), p(b, 0.98), p(b, 0.72), '#d9cdb4'))
  }
  patch(s, 0, 2.45, 0.42, 1, '#d9cdb4', 1)
  s.cylinder(0, 0, 1.05, 0.4, 0.09, soft, {sides: 16})
  water(s, q => q.cylinder(0, 0.09, 1.05, 0.35, 0.006, '#4fa9c4', {sides: 16}))
  s.as({neon: 0.3, season: 'czysty'}, q =>
    q.lathe(
      0,
      0.09,
      1.05,
      [
        [0.04, 0],
        [0.025, 0.4],
        [0.09, 0.54],
        [0, 0.62]
      ],
      '#eefaff',
      6
    )
  )
  for (let i = 0; i < 8; i++) {
    const [x, z] = ngon(8, 0.56, 0.3, 0, 1.05)[i]!
    flowers(s, x, z, 0.16, 0.1, i + 3, ['#d8453a', '#f2eee4'])
  }
  // Śmigłowiec
  const h = new Shape()
  h.bevel(0, 0.08, 0, 0.62, 0.2, 0.22, '#3d5a4a', {r: 0.07, bottom: true, top: '#f3f3ee'})
  h.box(-0.45, 0.17, 0, 0.42, 0.07, 0.07, '#3d5a4a', {bottom: true}).box(-0.63, 0.17, 0, 0.09, 0.2, 0.03, '#f3f3ee', {bottom: true})
  h.as({gloss: 0.8, season: 'czysty'}, q => q.box(0.2, 0.15, 0, 0.2, 0.1, 0.2, '#54809f', {taper: 0.9}))
  for (const m of [-0.12, 0.12])
    h.box(0, 0, m, 0.36, 0.018, 0.018, '#26262e')
      .box(0.08, 0.018, m, 0.015, 0.07, 0.015, '#26262e')
      .box(-0.08, 0.018, m, 0.015, 0.07, 0.015, '#26262e')
  h.box(0, 0.28, 0, 0.03, 0.07, 0.03, '#26262e')
    .box(0, 0.35, 0, 1, 0.012, 0.045, '#4d5566', {bottom: true})
    .box(0, 0.35, 0, 0.045, 0.012, 1, '#4d5566', {bottom: true})
  s.cylinder(1.95, 0, 1.55, 0.6, 0.012, '#9a9a94', {sides: 16})
  s.add(h, 1.95, 0.012, 1.55, 0.7 + v)
  // Ogrodzenie z prętów, przez które wszyscy robią zdjęcia
  for (const [x0, x1] of [
    [-2.9, -0.35],
    [0.35, 2.9]
  ] as const) {
    const n = Math.round((x1 - x0) / 0.11)
    for (let i = 0; i <= n; i++)
      s.box(x0 + ((x1 - x0) * i) / n, 0, 2.88, i % 6 ? 0.014 : 0.06, i % 6 ? 0.27 : 0.33, i % 6 ? 0.014 : 0.06, i % 6 ? '#33343c' : soft)
    s.box((x0 + x1) / 2, 0.21, 2.88, x1 - x0, 0.014, 0.014, '#33343c', {bottom: true})
  }
  for (const m of [-1, 1]) {
    hedge(s, m * 0.95, 0.1 + cz + D / 2, m * 1.4, 0.1 + cz + D / 2, 0.12)
    hedge(s, m * 0.45, 2.1, m * 0.45, 2.7, 0.12)
    tree(s, m * 2.45, 2.2, 1.05, 4 + m + v)
    tree(s, m * 2.5, -2.5, 1.1, 8 + m + v)
    tree(s, m * 1.4, -2.55, 0.9, 12 + m)
  }
  tree(s, -1.95, 1.2, 1.15, 21 + v)
  // Pies prezydencki i jego piłka
  s.box(-0.95, 0.07, 2.3, 0.17, 0.07, 0.07, '#8a5a33').box(-0.84, 0.12, 2.3, 0.07, 0.07, 0.06, '#8a5a33')
  for (const [a, b] of [
    [-0.06, -0.02],
    [-0.06, 0.02],
    [0.06, -0.02],
    [0.06, 0.02]
  ] as const)
    s.box(-0.95 + a, 0.01, 2.3 + b, 0.02, 0.07, 0.02, '#6f4a2c')
  s.ico(-0.6, 0.05, 2.35, 0.035, '#d8452f')
  tourists(
    s,
    [
      [0.12, 2.25],
      [-0.7, 2.45],
      [1.3, 1.25],
      [0.75, 2.6]
    ],
    330 + v
  )
  shine(s, 0, 0.1, 2.4, '#fff0d8', 1)
  return shine(s, 0, 1.1, 1.3, '#cfe8ff', 0.6)
})

/** Nierdzewny łuk nad całym rozjazdem: stopy stoją na skrajnych polach, a środek należy do kolei */
export const luk = variants(2, v => {
  const s = new Shape()
  const [H, half] = [8.55, 4.08]
  const N = 56
  // Odwrócona krzywa łańcuchowa, jak w oryginale
  const c = 2.55
  const top = Math.cosh(c) - 1
  const at = (t: number): readonly [number, number] => {
    const u = t * 2 - 1
    return [half * u, 0.14 + H * (1 - (Math.cosh(c * u) - 1) / top)]
  }
  const ring = (i: number): Vec[] => {
    const t = i / N
    const [x, y] = at(t)
    const [a, b] = [at(Math.max(0, t - 0.01)), at(Math.min(1, t + 0.01))]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    // n patrzy do środka łuku; przekrój to trójkąt z wierzchołkiem w tę stronę
    const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    const r = 0.13 + 0.21 * (1 - (y - 0.14) / H) ** 1.2
    return [
      [x + nx * r, y + ny * r, 0],
      [x - nx * r * 0.62, y - ny * r * 0.62, r * 1.05],
      [x - nx * r * 0.62, y - ny * r * 0.62, -r * 1.05]
    ]
  }
  s.as({gloss: 0.95, neon: 0.1}, q => {
    for (let i = 0; i < N; i++) {
      const [a, b] = [ring(i), ring(i + 1)]
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3
        q.quad(a[j]!, a[k]!, b[k]!, b[j]!, shade(['#c3cbd2', '#dfe5e9', '#cfd6dc'][k]!, 0.97 + (i % 2) * 0.05))
      }
    }
  })
  // Okienka na samej górze, przez które ktoś zawsze robi „o rany”
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++)
      for (const side of [wall(0, 0.128, 0), wall(0, -0.128, Math.PI)])
        plate(q, side, -0.32 + i * 0.16, H + 0.17, 0.08, 0.03, '#ffe2a0', 0.012, 1)
  })
  beacon(s, 0, H + 0.23, 0, 0.05)
  for (const m of [-1, 1]) {
    paving(s, m * 4, 0, 0.96, 0.96, 0.32, '#cbc4b7')
    s.prism(rect(0.76, 0.86, m * 4.08, 0), 0, 0.15, '#a8a195', {top: '#c4bdb0'})
    spotlight(s, m * 3.62, 0.38)
    spotlight(s, m * 3.62, -0.38)
    bush(s, m * 4.36, 0.4, 0.09, 3 + m)
    bush(s, m * 4.36, -0.4, 0.1, 6 + m + v)
    shine(s, m * 3.9, 0, 1.8, '#dfe9ff', 1.2)
  }
  tourists(
    s,
    v
      ? [
          [3.62, 0.12],
          [-3.62, -0.1]
        ]
      : [
          [-3.62, 0.1],
          [3.7, -0.12]
        ],
    340 + v
  )
  return s
})

/** Tunel na wylot wzdłuż osi X: dwie bryły po bokach toru, na nich reszta góry i kamienne portale */
function portals(s: Shape, x: number, z: number, stone: string): void {
  for (const m of [-1, 1]) {
    gate(s, m * x, z, 1.42, 0.24, 1.62, {a: 0, wide: 1, spring: 1.14, rise: 0.3, n: 8}, stone, {axis: 1, inside: '#5d564e'})
    s.box(m * x, 1.62, z, 0.32, 0.09, 1.54, shade(stone, 1.08), {bottom: true})
    lit(
      s,
      q => {
        for (const e of [-1, 1]) q.box(m * (x + 0.14), 1.2, z + e * 0.6, 0.05, 0.08, 0.05, '#ffd9a0')
      },
      0.9
    )
  }
}

interface Head {
  beard?: boolean
  moustache?: boolean
  curls?: boolean
  parting?: number
}
const bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number =>
  Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

/** Twarz jako płaskorzeźba: x od -1 do 1, y od brody do włosów */
function face(x: number, y: number, o: Head): number {
  const ax = Math.abs(x)
  const round = Math.sqrt(Math.max(0, 1 - ax ** 2.4 * 0.96 - (Math.abs(y - 0.5) * 1.86) ** 4))
  let d = 0.62 * round
  const nose = Math.max(0, 1 - ax / 0.17) * Math.max(0, Math.min(1, (y - 0.36) * 14)) * Math.max(0, 1 - (y - 0.4) / 0.3)
  d += 0.24 * Math.min(1, nose * 1.4)
  for (const m of [-1, 1]) {
    d -= 0.15 * bump(x, y, m * 0.36, 0.6, 0.2, 0.05)
    d += 0.04 * bump(x, y, m * 0.36, 0.595, 0.1, 0.028)
    d += 0.05 * bump(x, y, m * 0.5, 0.45, 0.2, 0.08)
  }
  d += 0.09 * bump(x, y, 0, 0.695, 0.55, 0.045)
  d += 0.05 * bump(x, y, 0, 0.285, 0.26, 0.022) - 0.05 * bump(x, y, 0, 0.255, 0.3, 0.014) + 0.05 * bump(x, y, 0, 0.225, 0.22, 0.02)
  d += 0.12 * bump(x, y, 0, 0.1, 0.28, 0.06)
  if (y > 0.8) d += 0.1 + 0.04 * Math.sin(x * 14 + (o.parting ?? 0) * 4)
  if (o.curls && ax > 0.72) d += 0.16 + 0.05 * Math.sin(y * 34)
  if (o.beard && (y < 0.2 || (ax > 0.62 && y < 0.5))) d += 0.13 + 0.05 * Math.sin(x * 17 + y * 22)
  if (o.moustache) d += 0.12 * bump(x, y, 0, 0.315, 0.34, 0.03)
  return Math.max(0, d)
}

/** Cztery głowy w granicie, a za ich plecami tunel */
export const rushmore = variants(2, v => {
  const s = new Shape()
  const rock = ['#b5aca0', '#a89f93', '#bdb4a8', '#a0978b', '#b0a79b']
  const granite = '#cdc5ba'
  lawn(s, 0, 1, 6.94, 4.94, '#7fa94c')
  lawn(s, 0, -3, 6.94, 0.94, '#7fa94c')
  patch(s, 0, -2, 6.94, 1, '#9a9184', 0, 'zwykly')
  const o = {jag: 0.12, layer: 0.44, step: 0.6}
  cliff(s, rect(6.5, 1.76, 0, -0.6), 0, 1.3, 31, rock, o)
  cliff(s, rect(6.5, 0.86, 0, -2.95), 0, 1.3, 32, rock, o)
  cliff(s, rect(6.6, 3.62, 0, -1.55), 1.26, 3.1, 33, rock, {...o, lean: 0.25, bottom: '#6d655b'})
  cliff(
    s,
    [
      [-2.8, 0.05],
      [2.7, 0.15],
      [2.9, -1.6],
      [1.2, -2.9],
      [-1.4, -2.8],
      [-3, -1.5]
    ],
    3.02,
    3.72,
    34,
    rock,
    {...o, lean: 0.2}
  )
  cliff(
    s,
    [
      [-1.9, -0.2],
      [0.6, -0.15],
      [1.1, -1.4],
      [-0.2, -2.3],
      [-1.8, -1.6]
    ],
    3.66,
    4.25,
    35,
    rock,
    {...o, lean: 0.25}
  )
  cliff(
    s,
    [
      [1.3, -0.3],
      [2.4, -0.4],
      [2.3, -1.5],
      [1.2, -1.6]
    ],
    3.66,
    4,
    36,
    rock,
    {...o, lean: 0.15}
  )
  portals(s, 3.3, -2, '#a89e90')
  // Głowy: każda patrzy trochę w inną stronę i każda ma rację
  const heads: [number, number, number, number, Head][] = [
    [-1.95, 1.78, 0.42, -0.24, {curls: true}],
    [-0.72, 1.95, 0.16, -0.05, {curls: true, parting: 1}],
    [0.5, 1.78, 0.1, 0.12, {moustache: true, parting: 2}],
    [1.8, 1.7, 0.36, -0.12, {beard: true, parting: 3}]
  ]
  flood(
    s,
    q => {
      for (const [i, [x, y, z, turn, look]] of heads.entries()) {
        const w = wall(x, z, turn, y)
        relief(
          q,
          w,
          0,
          0,
          1.32,
          1.86,
          16,
          20,
          (a, b) => face(a * 2 - 1, b, look),
          (a, b, out) => {
            const ax = Math.abs(a * 2 - 1)
            if (Math.abs(b - 0.6) < 0.03 && Math.abs(ax - 0.36) < 0.12) return shade(granite, 0.72)
            if (b > 0.8 || (look.beard && b < 0.2) || (look.curls && ax > 0.72))
              return shade(granite, 0.86 + (hash(Math.round(a * 16), Math.round(b * 20), i) % 5) * 0.02)
            return out < 0.05 ? rock[1]! : shade(granite, 0.97 + (hash(Math.round(a * 16), Math.round(b * 20), i) % 4) * 0.015)
          }
        )
        // Szyja i kark łączą głowę ze skałą
        cliff(
          q,
          [
            [x - 0.55, z + 0.02],
            [x + 0.55, z + 0.02],
            [x + 0.62, -0.5],
            [x - 0.62, -0.5]
          ],
          y - 0.5,
          y + 1.72,
          40 + i,
          rock,
          {jag: 0.06, layer: 0.5, step: 0.6}
        )
        if (look.moustache) {
          // Okulary
          for (const m of [-1, 1]) {
            const [cx, cy] = [m * 0.235, 1.1]
            for (let k = 0; k < 8; k++) {
              const p = (t: number): Vec => {
                const a = cx + Math.cos((t / 8) * Math.PI * 2) * 0.15
                return [w.x + w.rx * a + w.ox * 0.66, w.y + cy + Math.sin((t / 8) * Math.PI * 2) * 0.13, w.z + w.rz * a + w.oz * 0.66]
              }
              stick(q, p(k), p(k + 1), 0.018, '#8b8276')
            }
          }
        }
      }
    },
    0.1
  )
  // Piarg, który został po rzeźbieniu
  crag(s, 6.7, 2.4, 0, 1.45, (x, z) => Math.max(0, 1 - (z - 0.25) / 2.35) ** 1.25 * 1.9 * Math.max(0, 1 - Math.abs(x / 3.35) ** 5) - 0.04, {
    seed: 7,
    colors: ['#b7ada0', '#a69c90', '#c2b9ad', '#aea497'],
    step: 0.34,
    jag: 0.22
  })
  for (let i = 0; i < 15; i++) {
    const k = hash(i, 51)
    const x = -3.05 + ((i * 0.437) % 1) * 6.1
    const z = 2.55 + ((k & 255) / 255) * 0.65
    if (Math.abs(x) < 0.55) continue
    tree(s, x, z, 0.6 + ((k >>> 8) & 7) * 0.06, i + v, 'swierk')
  }
  // Aleja flag i taras widokowy
  patch(s, 0, 2.95, 0.8, 1, '#d6cdbd', 1)
  for (const m of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const [x, z] = [m * 0.46, 2.55 + i * 0.35]
      stick(s, [x, 0, z], [x, 0.62, z], 0.012, '#c4bdb0')
      s.as({sway: 0.4, season: 'czysty'}, q =>
        flap(
          q,
          [
            [x, 0.46, z],
            [x + 0.2, 0.45, z + 0.02],
            [x + 0.2, 0.59, z + 0.02],
            [x, 0.6, z]
          ],
          ['#c8372d', '#2f5f9f', '#e3b23c'][(i + (m > 0 ? 1 : 0)) % 3]!
        )
      )
    }
  tourists(
    s,
    [
      [0.12, 2.6],
      [-0.18, 2.9],
      [0.2, 3.2]
    ],
    350 + v
  )
  shine(s, 0, 1.6, 2.8, '#fff0d8', 1.2)
  return shine(s, 0, 2.9, 1.2, '#ffe0a8', 0.6)
})

/** Las neonów po obu stronach toru */
export const wegas = variants(2, v => {
  const s = new Shape()
  for (const m of [-1, 1]) paving(s, m * 2, 0, 2.94, 6.94, 0.74, '#a59c98')
  patch(s, 0, 0, 1.08, 6.94, '#6f6c76', 0)
  const [hot, gold, cyan, violet] = ['#ff4f9a', '#ffc83a', '#4fd8ff', '#b06aff']
  // Szyld nad torem
  for (const m of [-1, 1]) s.box(m * 0.62, 0, 3.05, 0.1, 2.35, 0.1, '#3a3a48')
  s.prism(ngon(4, 0.001), 0, 0.001, '#3a3a48')
  const board = new Shape()
  const shape: Pt[] = [
    [-1.05, 0],
    [-0.72, -0.48],
    [0.72, -0.48],
    [1.05, 0],
    [0.72, 0.48],
    [-0.72, 0.48]
  ]
  board.prism(
    shape.map(([x, y]): Pt => [x, -y]),
    -0.06,
    0.12,
    '#f7f3ea',
    {bottom: true}
  )
  // Plansza leży, a ma stać: x zostaje, wysokość to dawne -z
  for (let i = 0; i < board.vertices; i++) {
    const k = i * 3
    ;[board.position[k + 1], board.position[k + 2]] = [-board.position[k + 2]!, board.position[k + 1]!]
    ;[board.normal[k + 1], board.normal[k + 2]] = [-board.normal[k + 2]!, board.normal[k + 1]!]
  }
  s.as({neon: 0.18, season: 'czysty'}, q => q.add(board, 0, 1.92, 3.05))
  for (const [w, sgn] of [
    [wall(0, 3.11, 0, 1.92), 1],
    [wall(0, 2.99, Math.PI, 1.92), -1]
  ] as const) {
    lit(
      s,
      q => {
        letters(q, w, 'WITAMY W', 0, 0.24, 0.13, '#2f6fd8', {out: 0.01})
        letters(q, w, 'LAS WEGAS', 0, 0, 0.23, '#e0352a', {out: 0.01, bold: 1.5})
        letters(q, w, 'WYJAZD Z DŁUGIEM', 0, -0.25, 0.085, '#2f6fd8', {out: 0.01})
        for (let i = 0; i < 6; i++) {
          const [a, b] = [shape[i]!, shape[(i + 1) % 6]!]
          for (let j = 0; j < 5; j++) {
            const t = j / 5
            q.box(
              (a[0] + (b[0] - a[0]) * t) * sgn,
              1.92 + a[1] + (b[1] - a[1]) * t - 0.02,
              3.05 + sgn * 0.07,
              0.045,
              0.045,
              0.03,
              j % 2 ? gold : '#fff3d0',
              {bottom: true}
            )
          }
        }
      },
      0.95
    )
  }
  lit(
    s,
    q => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        beam(
          q,
          [0, 2.72, 3.05],
          [Math.cos(a) * (i % 2 ? 0.16 : 0.32), 2.72 + Math.sin(a) * (i % 2 ? 0.16 : 0.32), 3.05],
          0.07,
          0.07,
          i % 2 ? '#ffe08a' : hot,
          {tip: 0.1}
        )
      }
    },
    1
  )
  // Hotel z trzema skrzydłami i napisem, który widać z orbity
  const skin = {glass: '#c98a3a', wall: '#e8d7b8', part: 0.55, lit: 0.8, pane: 0.4, seed: v}
  for (const [k, turn] of [0.5, 2.6, 4.7].entries()) {
    const [c, d] = [Math.cos(turn), Math.sin(turn)]
    const [px, pz] = [-2.05, -1.95]
    const at = (r: number, t: number): Pt => [px + c * r + d * t, pz - d * r + c * t]
    const p = [at(0, -0.26), at(1.2, -0.26), at(1.34, 0), at(1.2, 0.26), at(0, 0.26)]
    tower(s, p, p, 0, 4.3, {...skin, floors: 10, seed: k + v})
    s.prism(p, 4.3, 0.1, '#f3e6cc')
    lit(
      s,
      q =>
        loft(
          q,
          [
            {y: 4.33, p},
            {y: 4.37, p}
          ],
          gold
        ),
      0.8
    )
  }
  s.cylinder(-2.05, 0, -1.95, 0.44, 4.75, '#f3e6cc', {sides: 12})
  dome(s, -2.05, 4.75, -1.95, 0.48, 0.42, '#d9a93a', 'polowa', 12)
  finial(s, -2.05, 5.15, -1.95, 0.4)
  slab(s, wall(-2.05, -1.42, 0), 0, 0, 1.5, 0.52, 0.42, '#c9a24a')
  lit(s, q => letters(q, wall(-2.05, -1, 0), 'KASYNO', 0, 0.34, 0.22, hot, {out: 0.01, bold: 1.5}), 1)
  s.as({season: 'czysty'}, q => plate(q, wall(-2.05, -1, 0), 0, 0.02, 1, 0.18, '#ffcf7a', 0.01, 1))
  // Czarna piramida ze świecącymi krawędziami
  s.as({gloss: 0.9, season: 'czysty'}, q =>
    loft(
      q,
      [
        {y: 0, p: rect(1.95, 1.95, -2.1, 0.85)},
        {y: 1.55, p: rect(0.02, 0.02, -2.1, 0.85)}
      ],
      (_, i) => shade('#2b3040', 0.9 + i * 0.1)
    )
  )
  lit(
    s,
    q => {
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ] as const)
        stick(q, [-2.1 + a * 0.975, 0.01, 0.85 + b * 0.975], [-2.1, 1.57, 0.85], 0.022, cyan)
      q.ico(-2.1, 1.6, 0.85, 0.07, '#ffffff')
    },
    0.95
  )
  // Automat wielkości bloku: trzy siódemki wypadły raz, przy odbiorze budowlanym
  const [ax, az] = [2.05, -2.15]
  s.bevel(ax, 0, az, 2, 2.75, 1.25, '#c22f3a', {r: 0.14, top: '#8f1f2c'})
  s.lathe(
    ax,
    2.72,
    az,
    [
      [0.72, 0],
      [0.7, 0.2],
      [0.42, 0.46],
      [0, 0.55]
    ],
    [gold, '#ffd869', gold],
    14
  )
  const slot = wall(ax, az + 0.625, 0)
  slab(s, slot, 0, 1.05, 1.62, 0.92, 0.06, '#d9a93a')
  for (let i = 0; i < 3; i++) {
    lit(s, q => slab(q, slot, -0.5 + i * 0.5, 1.13, 0.42, 0.76, 0.03, '#fff8e6', {from: 0.06}), 0.4)
    lit(s, q => letters(q, slot, '7', -0.5 + i * 0.5, 1.51, 0.5, '#e0352a', {out: 0.1, bold: 1.7}), 0.8)
  }
  lit(s, q => letters(q, slot, v ? 'PRAWIE!' : 'WYGRANA', 0, 2.24, 0.24, gold, {out: 0.012, bold: 1.5}), 1)
  slab(s, slot, 0, 0.62, 1.7, 0.09, 0.34, '#d9a93a')
  for (let i = 0; i < 4; i++)
    lit(s, q => slab(q, slot, -0.5 + i * 0.33, 0.71, 0.2, 0.04, 0.16, [hot, cyan, gold, violet][i]!, {from: 0.1}), 0.8)
  s.as({season: 'czysty'}, q => plate(q, slot, 0, 0, 0.7, 0.46, '#ffcf7a', 0.01, 1))
  s.tube(
    [
      [ax + 1.02, 1.05, az],
      [ax + 1.24, 1.1, az],
      [ax + 1.24, 1.95, az + 0.1]
    ],
    0.05,
    '#c3c9d2',
    {sides: 6}
  )
  s.as({gloss: 0.7}, q => q.ico(ax + 1.24, 2.05, az + 0.11, 0.15, '#e0352a', {detail: 1}))
  // Diabelski młyn: kręci się, bo ktoś zapłacił z góry
  const [wx, wy, wz] = [2.05, 1.42, 0.55]
  const wheel = new Shape()
  const spokes = 12
  for (let i = 0; i < spokes; i++) {
    const [a, b] = [(i / spokes) * Math.PI * 2, ((i + 1) / spokes) * Math.PI * 2]
    const p = (t: number, r: number, z: number): Vec => [Math.cos(t) * r, Math.sin(t) * r, z]
    for (const z of [-0.09, 0.09]) stick(wheel, p(a, 1.14, z), p(b, 1.14, z), 0.025, '#e8ecef')
    stick(wheel, p(a, 0.06, 0), p(a, 1.14, 0), 0.014, '#c3c9d2')
    lit(wheel, q => stick(q, p(a, 1.14, 0), p(b, 1.14, 0), 0.03, [hot, cyan, gold, violet][i % 4]!), 0.9)
    wheel.as({season: 'czysty'}, q => q.ico(Math.cos(a) * 1.14, Math.sin(a) * 1.14, 0, 0.1, [hot, cyan, gold][i % 3]!))
  }
  wheel.barrel(0, 0, 0, 0.1, 0.3, '#8d97a5', {along: 'z', sides: 8})
  spin(s, {shape: wheel, x: wx, y: wy, z: wz, axis: 'z', spins: 24})
  for (const e of [-1, 1])
    for (const m of [-1, 1]) beam(s, [wx, wy, wz + e * 0.2], [wx + m * 0.52, 0, wz + e * 0.32], 0.07, 0.07, '#dfe4e6')
  // Tańczące fontanny, palmy i kabriolet
  s.box(2.05, 0, 2.15, 2.2, 0.07, 1, '#e6ddcc')
  water(s, q => field(q, rect(2.04, 0.86, 2.05, 2.15), 0.076, '#2f93c4'))
  s.as({neon: 0.4, season: 'czysty'}, q => {
    for (let i = 0; i < 9; i++) {
      const h = 0.28 + Math.abs(Math.sin(i * 0.9 + v)) * 0.55
      q.lathe(
        1.17 + i * 0.22,
        0.07,
        2.15 + Math.sin(i * 1.4) * 0.2,
        [
          [0.03, 0],
          [0.02, h * 0.7],
          [0.055, h * 0.9],
          [0, h]
        ],
        i % 2 ? '#dff4ff' : '#ffd8ec',
        4
      )
    }
  })
  for (const [i, z] of [-3.1, -1.05, 0.95, 2.15].entries())
    for (const m of [-1, 1]) if (m < 0 || i !== 3) palm(s, m * 0.8, z, 1.75 + (i % 2) * 0.2, i * 2 + m + v)
  parked(s, -1.55, 2.6, 0.1, 9)
  parked(s, -2.7, 2.45, 0.05, 3)
  s.box(-1.7, 0, 3.15, 1.9, 0.1, 0.12, '#e6ddcc')
  tourists(
    s,
    [
      [-1.05, 2.05],
      [0.95, 1.45],
      [-2.6, 3.1],
      [2.9, 2.85],
      [1.6, 2.85],
      [-1.2, -0.5]
    ],
    360 + v
  )
  shine(s, 0, 2.6, 2.6, hot, 1)
  shine(s, -2, -0.6, 2.4, gold, 1)
  shine(s, 2.05, -1.1, 2.4, cyan, 0.9)
  return shine(s, 2.05, 1.8, 2, violet, 0.9)
})

/** Wzgórze z literami; „ź” trzyma się na słowo honoru */
export const holilodz = variants(2, v => {
  const s = new Shape()
  const [scrub, dirt] = [['#a5a05a', '#9c9a55', '#b3a765', '#8f9450'], '#c2a56b']
  field(s, rect(5.94, 3.94), 0.008, '#b9b06a')
  const height = (x: number, z: number): number => {
    const edge = Math.max(0, 1 - Math.abs(x / 2.97) ** 6) * Math.max(0, 1 - Math.abs(z / 1.97) ** 5)
    const ridge = 2.05 + 0.3 * Math.sin(x * 1.3 + 0.6) + 0.16 * Math.sin(x * 3.1)
    return edge * ridge * Math.exp(-(((z + 0.95) / (z > -0.95 ? 1.55 : 0.75)) ** 2)) - 0.03
  }
  crag(s, 5.92, 3.92, 0, 0, height, {seed: 17 + v, colors: scrub, step: 0.36, jag: 0.12, flat: dirt})
  const word = 'HOLIŁÓDŹ'
  const [tall, step] = [0.86, 0.68]
  const k = tall / 6
  for (const [i, c] of [...word].entries()) {
    const slim = c === 'I'
    // Szerokie litery dostają więcej miejsca niż chude „I”
    const x = -2.42 + i * step + (i > 3 ? -0.14 : i === 3 ? -0.1 : 0)
    const z = 0.22 + Math.sin(i * 1.7) * 0.07
    const y = height(x, z) + 0.02 + (i === 7 ? 0.05 : 0)
    const tip = i === 7 && v ? 0.12 : 0
    const at = ([a, b]: readonly [number, number], out = 0): Vec => {
      const [px, py] = [(a - 2) * k * (slim ? 1 : 0.8), b * k]
      return [x + px * Math.cos(tip) + py * Math.sin(tip), y + py * Math.cos(tip) - px * Math.sin(tip), z + out]
    }
    s.as({neon: 0.16}, q => {
      for (const line of linesOf(c))
        for (let j = 1; j < line.length; j++) {
          const [a, b] = [line[j - 1]!, line[j]!]
          const l = Math.hypot(b[0] - a[0], b[1] - a[1])
          const [dx, dy] = [((b[0] - a[0]) / l) * 0.4, ((b[1] - a[1]) / l) * 0.4]
          beam(q, at([a[0] - dx, a[1] - dy]), at([b[0] + dx, b[1] + dy]), 0.1, 0.1, '#ffffff', {caps: true})
        }
    })
    // Rusztowanie z tyłu
    for (const a of slim ? [2] : [0.4, 3.6]) {
      const [p, r] = [at([a, 5], -0.08), at([a, 0], -0.34)]
      stick(s, p, [r[0], Math.max(0, height(r[0], r[2])) - 0.05, r[2]], 0.014, '#6d6a66')
      stick(s, at([a, 0.4], -0.06), [p[0], y - 0.12, z - 0.06], 0.016, '#6d6a66')
    }
  }
  // Maszt nadawczy i kopuła obserwatorium na grani
  const [tx, tz] = [1.55, -0.95]
  const ty = height(tx, tz) - 0.05
  for (let i = 0; i < 4; i++) {
    const [a, b] = [0.14 - i * 0.03, 0.14 - (i + 1) * 0.03]
    for (const [p, r] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      stick(s, [tx + p * a, ty + i * 0.32, tz + r * a], [tx + p * b, ty + (i + 1) * 0.32, tz + r * b], 0.013, i % 2 ? '#ffffff' : '#d8452f')
  }
  beacon(s, tx, ty + 1.28, tz, 0.05)
  const [ox, oz] = [-1.75, -0.9]
  const oy = height(ox, oz) - 0.12
  s.box(ox, oy, oz, 0.95, 0.3, 0.42, '#efe8d8', {top: '#d2cabb'})
  s.cylinder(ox, oy + 0.2, oz, 0.26, 0.2, '#efe8d8', {sides: 12})
  dome(s, ox, oy + 0.4, oz, 0.27, 0.24, '#6f9a86', 'polowa', 12)
  for (const m of [-1, 1]) dome(s, ox + m * 0.38, oy + 0.3, oz, 0.12, 0.11, '#6f9a86', 'polowa', 8)
  for (let i = 0; i < 5; i++) plate(s, wall(ox, oz + 0.21, 0, oy), -0.36 + i * 0.18, 0.08, 0.07, 0.15, '#54708a', 0.008, 1)
  for (let i = 0; i < 20; i++) {
    const h = hash(i, 71 + v)
    const [x, z] = [-2.75 + ((h & 255) / 255) * 5.5, -1.75 + (((h >>> 8) & 255) / 255) * 3.5]
    if (z > -0.15 && z < 0.55) continue
    bush(s, x, z, 0.1 + ((h >>> 16) & 3) * 0.03, i, ['#7d8f45', '#6f8640', '#8a9a50'], Math.max(0, height(x, z) - 0.04))
  }
  for (const [i, x] of [-2.6, -1.5, 1.4, 2.65].entries()) palm(s, x, 1.65, 0.85 + (i % 2) * 0.16, i + v * 3)
  // Kamera, reżyser i megafon
  s.box(0.35, 0, 1.62, 0.02, 0.24, 0.02, '#26262e')
    .box(0.35, 0.24, 1.6, 0.09, 0.08, 0.17, '#26262e', {bottom: true})
    .barrel(0.35, 0.28, 1.48, 0.035, 0.07, '#54708a', {along: 'z', sides: 6})
  tourists(
    s,
    [
      [0.36, 1.8],
      [-0.4, 1.4],
      [-0.75, 1.55]
    ],
    370 + v
  )
  for (const x of [-2, -0.7, 0.7, 2]) spotlight(s, x, 0.95, Math.max(0, height(x, 0.95)))
  shine(s, -1.3, 1.1, 2, '#fff4dc', 1)
  return shine(s, 1.3, 1.1, 2, '#fff4dc', 1)
})

/** Góra z tunelem, a na szczycie szeroko otwarte ramiona */
export const rio = variants(2, v => {
  const s = new Shape()
  const [jungle, rock] = [
    ['#5f8f45', '#558540', '#6a9a4c', '#4d7a3c'],
    ['#8d8a80', '#9a968b', '#827e75']
  ]
  for (const [z, d] of [
    [-1.5, 1.94],
    [1.5, 1.94]
  ] as const)
    lawn(s, 0, z, 4.94, d, '#7fb04c')
  patch(s, 0, 0, 4.94, 1, '#9a9184', 0, 'zwykly')
  const wild = (x: number, z: number): number => 2.28 + 0.12 * Math.sin(Math.atan2(z, x) * 5)
  for (const m of [-1, 1]) {
    const arc = Array.from({length: 13}, (_, i): Pt => {
      const a = (Math.PI * i) / 12
      const [x, z] = [Math.cos(a), -Math.sin(a) * m]
      const r = wild(x, z)
      return [x * r, -m * 0.54 + z * (r - 0.54)]
    })
    cliff(s, m > 0 ? arc : [...arc].reverse(), 0, 1.3, 61 + m, jungle, {jag: 0.1, layer: 0.43, step: 0.6, lean: 0.12, top: jungle[0]!})
  }
  const levels = (
    [
      [1.26, 1],
      [1.7, 0.94],
      [2.2, 0.78],
      [2.7, 0.6],
      [3.2, 0.44],
      [3.65, 0.33],
      [3.95, 0.27]
    ] as const
  ).map(([y, k], j) => ({
    y,
    p: ngon(18, 1).map(([x, z], i): Pt => {
      const r = wild(x, z) * k * (0.94 + (hash(i, j, 77) % 16) * 0.008)
      return [x * r, z * r]
    })
  }))
  s.prism([...levels[0]!.p].reverse(), 1.26, 0, '#6d655b')
  loft(
    s,
    levels,
    (k, i) => {
      const h = hash(i, k, 78)
      return k > 1 && (hash(i, 3, 79) + (k > 3 ? 1 : 0)) % 3 === 0 ? rock[h % 3]! : jungle[h % 4]!
    },
    '#c9c0ae'
  )
  portals(s, 2.26, 0, '#b3a897')
  for (let i = 0; i < 26; i++) {
    const h = hash(i, 81)
    const a = ((h & 1023) / 1023) * Math.PI * 2
    const t = ((h >>> 10) & 255) / 255
    const y = 1.35 + t * 1.6
    const r = wild(Math.cos(a), Math.sin(a)) * (1 - t * 0.5) * 0.97
    bush(s, Math.cos(a) * r, Math.sin(a) * r, 0.17 + ((h >>> 20) & 3) * 0.03, i, jungle, y - 0.06)
  }
  // Korony drzew u stóp góry zasłaniają, gdzie kończy się skała
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.07
    const [c, d] = [Math.cos(a), Math.sin(a)]
    if (Math.abs(d * 2.3) < 0.8) continue
    const r = Math.min(2.28, wild(c, d) - 0.02)
    bush(s, c * r, d * r, 0.2 + (hash(i, 83) & 3) * 0.045, i + 40, jungle)
    if (i % 2) bush(s, c * r * 0.95, d * r * 0.95, 0.2, i + 70, jungle, 0.5 + (i % 3) * 0.2)
  }
  // Taras, cokół i postać; nocą świeci na całe miasto
  const y = 3.95
  s.cylinder(0, y, 0, 0.72, 0.09, '#d6cdbd', {sides: 16})
  for (const [x, z] of ngon(16, 0.68)) s.box(x, y + 0.09, z, 0.03, 0.11, 0.03, '#efe8d8')
  s.lathe(
    0,
    y + 0.2,
    0,
    [
      [0.7, 0],
      [0.7, 0.02],
      [0.66, 0.02]
    ],
    '#efe8d8',
    16
  )
  s.as({neon: 0.2}, q => {
    const [stone, light] = ['#e6e3da', '#f4f2ec']
    q.box(0, y + 0.09, 0, 0.44, 0.36, 0.44, '#5d6068', {taper: 0.9})
    const b = y + 0.45
    const robe = (w: number, d: number): Pt[] =>
      Array.from({length: 14}, (_, i): Pt => {
        const a = (i / 14) * Math.PI * 2
        const k = i % 2 ? 1 : 0.88
        return [Math.cos(a) * w * k, -Math.sin(a) * d * k]
      })
    loft(
      q,
      [
        {y: b, p: robe(0.2, 0.19)},
        {y: b + 0.45, p: robe(0.18, 0.16)},
        {y: b + 0.95, p: robe(0.18, 0.13)},
        {y: b + 1.22, p: robe(0.21, 0.12)},
        {y: b + 1.33, p: robe(0.08, 0.07)}
      ],
      (k, i) => shade(i % 2 ? light : stone, 0.98 + (k % 2) * 0.03)
    )
    for (const m of [-1, 1]) {
      beam(q, [m * 0.08, b + 1.2, 0], [m * 0.9, b + 1.2, 0.01], 0.14, 0.17, light, {tip: 0.62, caps: true})
      // Rękaw szaty zwisa pod ręką
      flap(
        q,
        [
          [m * 0.16, b + 1.13, 0.03],
          [m * 0.84, b + 1.14, 0.03],
          [m * 0.7, b + 0.94, 0.03],
          [m * 0.17, b + 0.72, 0.03]
        ],
        stone
      )
      q.box(m * 0.95, b + 1.17, 0.01, 0.12, 0.055, 0.075, light, {bottom: true})
    }
    q.ico(0, b + 1.47, 0.03, 0.105, light, {detail: 1, squash: 1.2})
    q.ico(0, b + 1.47, -0.02, 0.115, stone, {detail: 1, squash: 1.15})
    q.box(0, b + 1.33, 0.09, 0.08, 0.08, 0.06, stone, {taper: 1.3, bottom: true})
  })
  // Zębata kolejka na szczyt: naprawdę tam jeździ
  const slope = (t: number): Vec => {
    const a = 0.95
    const i = Math.min(levels.length - 2, Math.floor(t * (levels.length - 1)))
    const f = t * (levels.length - 1) - i
    const r = (n: number): number => Math.hypot(...levels[n]!.p[Math.round((a / (Math.PI * 2)) * 18)]!) + 0.05
    const [y0, y1] = [levels[i]!.y, levels[i + 1]!.y]
    const l = r(i) + (r(i + 1) - r(i)) * f
    return [Math.cos(a) * l, y0 + (y1 - y0) * f + 0.03, Math.sin(a) * l]
  }
  for (let i = 0; i < 12; i++)
    for (const m of [-1, 1]) {
      const shift = (p: Vec): Vec => [p[0] + m * 0.05, p[1], p[2] - m * 0.036]
      beam(s, shift(slope(i / 12)), shift(slope((i + 1) / 12)), 0.02, 0.03, '#b9c0c6')
    }
  const [c0, c1] = [slope(v ? 0.55 : 0.3), slope(v ? 0.66 : 0.4)]
  beam(s, [c0[0], c0[1] + 0.09, c0[2]], [c1[0], c1[1] + 0.09, c1[2]], 0.19, 0.16, '#d2352b', {caps: true})
  beam(s, [c0[0] + 0.01, c0[1] + 0.13, c0[2] + 0.01], [c1[0] + 0.01, c1[1] + 0.13, c1[2] + 0.01], 0.196, 0.06, '#cfe3ea', {glow: 1})
  for (const [i, [x, z]] of (
    [
      [-2.15, 2.1],
      [2.2, 2.15],
      [-2.2, -2.15],
      [2.15, -2.1],
      [0.4, 2.35]
    ] as const
  ).entries())
    palm(s, x, z, 0.8 + (i % 2) * 0.16, i + 2 + v)
  tourists(
    s,
    [
      [0.35, 0.45],
      [-0.4, 0.42],
      [0.5, -0.2]
    ],
    380 + v,
    y + 0.09
  )
  tourists(
    s,
    [
      [-1.1, 2.3],
      [-0.6, 2.38]
    ],
    385 + v
  )
  return shine(s, 0, 2.2, 1.6, '#ffe0b0', 0.6)
})

/** Kamienna chata bez dachu, z oknami w trapez */
function ruin(s: Shape, x: number, y: number, z: number, w: number, d: number, h: number, turn: number, thatch: boolean): void {
  const r = new Shape()
  const [stone, dark] = ['#b9b0a0', '#a2998a']
  const t = 0.05
  for (const m of [-1, 1]) {
    r.box(0, 0, (m * (d - t)) / 2, w, h, t, m > 0 ? stone : dark)
    r.box((m * (w - t)) / 2, 0, 0, t, h, d - t * 2, stone)
    const x0 = m * (w / 2)
    r.tri(
      ...((m > 0
        ? [
            [x0, h, d / 2],
            [x0, h, -d / 2],
            [x0, h + d * 0.42, 0]
          ]
        : [
            [x0, h, -d / 2],
            [x0, h, d / 2],
            [x0, h + d * 0.42, 0]
          ]) as [Vec, Vec, Vec]),
      stone
    )
    const x1 = x0 - m * t
    r.tri(
      ...((m > 0
        ? [
            [x1, h, -d / 2],
            [x1, h, d / 2],
            [x1, h + d * 0.42, 0]
          ]
        : [
            [x1, h, d / 2],
            [x1, h, -d / 2],
            [x1, h + d * 0.42, 0]
          ]) as [Vec, Vec, Vec]),
      dark
    )
  }
  for (const a of [-0.26, 0, 0.26])
    if (a * w < w / 2) plate(r, wall(0, d / 2, 0), a * w, a ? h * 0.35 : 0, 0.07, a ? h * 0.35 : h * 0.72, '#4b443b', 0.006)
  if (thatch) {
    r.gable(0, h - 0.02, 0, w + 0.1, d * 0.62, d + 0.14, '#b89a5a')
    r.quad(
      [-w / 2 - 0.05, h - 0.02, -d / 2 - 0.07],
      [w / 2 + 0.05, h - 0.02, -d / 2 - 0.07],
      [w / 2 + 0.05, h - 0.02, d / 2 + 0.07],
      [-w / 2 - 0.05, h - 0.02, d / 2 + 0.07],
      '#7d6839'
    )
  }
  s.add(r, x, y, z, turn)
}

/** Lama patrzy z góry na wszystko, bo może */
function llama(s: Shape, x: number, y: number, z: number, turn: number, wool: string): void {
  const l = new Shape()
  l.ico(0, 0.2, 0, 0.11, wool, {jag: 0.1, squash: 0.85})
  l.ico(-0.08, 0.2, 0, 0.1, shade(wool, 0.95), {jag: 0.1, squash: 0.85})
  for (const [a, b] of [
    [-0.12, -0.04],
    [-0.12, 0.04],
    [0.05, -0.04],
    [0.05, 0.04]
  ] as const)
    l.box(a, 0, b, 0.03, 0.15, 0.03, shade(wool, 0.8))
  beam(l, [0.07, 0.2, 0], [0.12, 0.42, 0], 0.07, 0.07, wool)
  l.box(0.15, 0.4, 0, 0.12, 0.06, 0.06, wool)
  for (const m of [-1, 1]) l.box(0.11, 0.45, m * 0.02, 0.02, 0.06, 0.015, shade(wool, 0.8))
  l.box(-0.03, 0.27, 0, 0.13, 0.035, 0.19, '#d2453a', {taper: 0.9})
  s.add(l, x, y, z, turn)
}

/** Tarasy jak schody dla olbrzyma, ruiny i szczyt w chmurze */
export const machu = variants(2, v => {
  const s = new Shape()
  lawn(s, 0, 0, 6.94, 6.94, '#7aa648')
  const [wallC, wallD, grass] = ['#aaa191', '#9a9182', ['#83b34c', '#79a946', '#8bbb54']]
  const rise = 0.17
  const edge = (k: number): Pt[] => {
    const n = 9
    const w = 3.3 - k * 0.09
    const front = Array.from({length: n + 1}, (_, i): Pt => {
      const x = -w + (2 * w * i) / n
      return [x, 3.2 - k * 0.42 - 0.3 * (x / 3.3) ** 2 + 0.12 * Math.sin(x * 1.7 + k * 0.5)]
    })
    return [...front, [w, -3.3], [-w, -3.3]]
  }
  for (let k = 0; k < 10; k++) {
    const p = edge(k)
    loft(
      s,
      [
        {y: k * rise, p},
        {y: (k + 1) * rise, p}
      ],
      (_, i) => (i > 9 ? wallD : hash(i, k) % 3 ? wallC : wallD)
    )
    s.as({season: 'trawa'}, q => q.prism(p, (k + 1) * rise - 0.001, 0.001, grass[k % 3]!))
    // Kamienie w murku co jakiś czas wystają: to schodki
    for (let i = 0; i < 5; i++) {
      const x = -2.6 + i * 1.25 + (k % 2) * 0.4
      const z = 3.2 - k * 0.42 - 0.3 * (x / 3.3) ** 2 + 0.12 * Math.sin(x * 1.7 + k * 0.5)
      s.box(x, k * rise + 0.07, z + 0.02, 0.13, 0.05, 0.08, '#c4bbab', {bottom: true})
    }
  }
  // Główne schody przez wszystkie tarasy
  for (let k = 0; k < 10; k++) {
    const z = 3.2 - k * 0.42 + 0.12 * Math.sin(0.5 * 1.7 + k * 0.5)
    for (let i = 0; i < 2; i++) s.box(0.5, k * rise, z + 0.05 + (1 - i) * 0.07, 0.32, (rise * (i + 1)) / 2, 0.08, '#cfc6b5')
  }
  // Dwa szczyty w tle, wyższy porośnięty do połowy
  crag(
    s,
    6.5,
    2.7,
    0,
    -2.05,
    (x, z) => {
      const a = 4.55 * Math.exp(-(((x - 0.85) / 0.82) ** 2) - ((z + 2.35) / 0.85) ** 2)
      const b = 2.5 * Math.exp(-(((x + 1.75) / 0.85) ** 2) - ((z + 2.5) / 0.75) ** 2)
      const c = 1.7 + Math.max(a, b)
      const side = Math.max(0, 1 - Math.abs(x / 3.25) ** 8) * Math.max(0, Math.min(1, (z + 3.4) * 4))
      return Math.max(a, b) > 0.12 ? c * side : 1.55 * side
    },
    {seed: 23, colors: ['#6f8450', '#7d8f5a', '#8b8a72', '#677a4a', '#928d7c'], step: 0.3, jag: 0.2, flat: '#6f9a45'}
  )
  const y = (k: number): number => k * rise
  const homes: [number, number, number, number, number, number, boolean][] = [
    [-2.2, 6, 0.65, 0.62, 0.4, 0.1, false],
    [-1.35, 6, 0.55, 0.62, 0.4, 0, true],
    [-2.35, 8, -0.2, 0.7, 0.42, 0.05, true],
    [-1.4, 8, -0.3, 0.6, 0.4, 0, false],
    [-0.55, 8, -0.32, 0.55, 0.38, -0.05, false],
    [1.35, 8, -0.3, 0.66, 0.42, 0, false],
    [2.2, 8, -0.25, 0.66, 0.42, -0.08, true],
    [1.5, 6, 0.55, 0.6, 0.4, 0, false],
    [2.35, 6, 0.62, 0.62, 0.4, -0.1, false],
    [2.3, 4, 1.45, 0.56, 0.38, -0.1, true],
    [-2.3, 4, 1.45, 0.56, 0.38, 0.1, false]
  ]
  flood(
    s,
    q => {
      for (const [x, k, z, w, d, turn, thatch] of homes) ruin(q, x, y(k), z, w, d, 0.27, turn, thatch)
      // Świątynia Słońca: półokrągły mur
      q.cylinder(-0.35, y(6), 0.62, 0.3, 0.3, '#c4bbab', {sides: 12, top: '#8f8778'})
      for (const a of [0.7, 1.5, 2.3])
        plate(q, wall(-0.35 + Math.cos(a) * 0.29, 0.62 + Math.sin(a) * 0.29, Math.PI / 2 - a, y(6)), 0, 0.09, 0.07, 0.12, '#4b443b', 0.012)
      // Kamień, do którego przywiązywano słońce, żeby nie odjechało
      q.box(0.55, y(10) - 0.02, -0.62, 0.5, 0.1, 0.4, '#b9b0a0')
        .box(0.55, y(10) + 0.08, -0.62, 0.32, 0.08, 0.26, '#c4bbab')
        .box(0.58, y(10) + 0.16, -0.62, 0.09, 0.18, 0.08, '#cfc6b5', {taper: 0.8})
    },
    0.08
  )
  llama(s, -0.9, y(3), 1.75, 0.3, '#f0e8da')
  llama(s, 1.2, y(2), 2.18, 2.7, '#8a6242')
  llama(s, 2, y(3), 1.65, 1.2 + v, '#d9c3a0')
  if (v) llama(s, -1.9, y(1), 2.45, -0.4, '#4b4038')
  // Chmura zaczepiona o szczyt
  s.as({season: 'czysty'}, q => {
    for (const [x, yy, z, r] of [
      [1.75, 3.5, -2.2, 0.36],
      [2.15, 3.42, -2.05, 0.26],
      [1.4, 3.38, -1.95, 0.24],
      [-2.5, 3.2, -2.5, 0.3],
      [-2.15, 3.12, -2.35, 0.22]
    ] as const)
      q.ico(x, yy, z, r, ['#ffffff', '#f1f5f8', '#e6edf2'], {detail: 1, squash: 0.55, jag: 0.12, seed: 4})
  })
  for (const [i, [x, z]] of (
    [
      [-3.1, 3.15],
      [3.05, 3.1],
      [-2.6, 3.2]
    ] as const
  ).entries())
    tree(s, x, z, 0.6 + i * 0.05, i + 30 + v)
  tourists(
    s,
    [
      [0.5, 3.3],
      [0.95, 3.15],
      [-0.5, 3.35]
    ],
    390 + v
  )
  tourists(
    s,
    [
      [0.15, 0.95],
      [0.9, 0.8]
    ],
    395 + v,
    y(6)
  )
  shine(s, 0, 0.6, 2.8, '#ffc98a', 0.8)
  return shine(s, 0, 3, 1.6, '#ffc98a', 0.5)
})

/** Dziewięć pięter, cztery schody i pudełko na pierwszym stopniu */
export const chichen = variants(2, v => {
  const s = new Shape()
  const [lime, light, dark] = ['#c9bd9f', '#d9cfb4', '#a89c80']
  lawn(s, 0, 0, 4.94, 4.94, '#86b04c')
  patch(s, 0, 2.25, 1, 0.45, '#cfc3a4', 1)
  const [n, h, wide, tip] = [9, 0.235, 3.9, 1.75]
  const at = (k: number): number => wide - ((wide - tip) * k) / n
  flood(
    s,
    q => {
      for (let k = 0; k < n; k++) {
        const w = at(k)
        const y = k * h
        loft(
          q,
          [
            {y, p: cut(w, w, 0.13)},
            {y: y + h - 0.03, p: cut(w - 0.05, w - 0.05, 0.13)}
          ],
          (_, i) => shade(lime, 0.95 + (i % 3) * 0.025)
        )
        loft(
          q,
          [
            {y: y + h - 0.03, p: cut(w + 0.02, w + 0.02, 0.13)},
            {y: y + h, p: cut(w + 0.02, w + 0.02, 0.13)}
          ],
          light,
          k % 2 ? '#c2b697' : '#bfb291'
        )
        // Wpuszczane kasetony na każdym piętrze
        const m = Math.max(1, 5 - (k >> 1))
        for (const side of [0, 1, 2, 3] as const)
          for (const e of [-1, 1])
            for (let i = 0; i < m; i++) {
              const span = (w - 1) / 2 - 0.12
              plate(q, wallOf(0, 0, w, w, side, y), e * (0.52 + ((i + 0.5) / m) * span), 0.05, (span / m) * 0.72, h * 0.5, dark, -0.012)
            }
      }
      const top = n * h
      for (let side = 0; side < 4; side++) {
        const stair = new Shape()
        const steps = 16
        const [z0, z1] = [wide / 2 + 0.24, tip / 2 - 0.02]
        for (let i = 0; i < steps; i++) {
          const z = z0 + ((z1 - z0) * (i + 0.5)) / steps
          stair.quad(
            [-0.34, (top * i) / steps, z + 0.06],
            [0.34, (top * i) / steps, z + 0.06],
            [0.34, (top * (i + 1)) / steps, z + 0.06],
            [-0.34, (top * (i + 1)) / steps, z + 0.06],
            shade(light, 0.94)
          )
          stair.quad(
            [-0.34, (top * (i + 1)) / steps, z + 0.06],
            [0.34, (top * (i + 1)) / steps, z + 0.06],
            [0.34, (top * (i + 1)) / steps, z - 0.05],
            [-0.34, (top * (i + 1)) / steps, z - 0.05],
            light
          )
        }
        for (const m of [-1, 1]) {
          const x = m * 0.41
          const [a, b, c]: Vec[] = [
            [x + m * 0.07, 0, z0 + 0.05],
            [x + m * 0.07, 0, z1],
            [x + m * 0.07, top, z1]
          ]
          stair.tri(...((m > 0 ? [a, b, c] : [b, a, c]) as [Vec, Vec, Vec]), lime)
          beam(stair, [x, 0.06, z0], [x, top + 0.05, z1], 0.14, 0.13, light)
          // Węże u dołu, z językami na wierzchu
          if (side === 0) {
            stair
              .bevel(x, 0, z0 + 0.13, 0.19, 0.2, 0.3, '#b9ad8e', {r: 0.05})
              .box(x, 0.05, z0 + 0.3, 0.12, 0.02, 0.1, '#c0503a', {bottom: true})
            for (const e of [-1, 1]) stair.box(x + e * 0.07, 0.15, z0 + 0.2, 0.05, 0.06, 0.06, '#3a342c')
          }
        }
        q.add(stair, 0, 0, 0, (side * Math.PI) / 2)
      }
      // Świątynia na szczycie
      q.box(0, top, 0, 1.36, 0.06, 1.2, light)
      q.box(0, top + 0.06, 0, 1.18, 0.42, 1.02, lime, {taper: 0.97})
      q.box(0, top + 0.48, 0, 1.28, 0.06, 1.12, light, {bottom: true})
      q.box(0, top + 0.54, 0, 1.14, 0.13, 0.98, lime, {top: '#b3a78a'})
      q.box(0, top + 0.67, 0, 1.2, 0.04, 1.04, light, {bottom: true, top: '#b3a78a'})
      const f = wall(0, 0.51, 0, top + 0.06)
      plate(q, f, 0, 0, 0.62, 0.33, '#4b4234', 0.01, 0.8)
      for (const a of [-0.11, 0.11]) slab(q, f, a, 0, 0.08, 0.33, 0.05, light, {from: -0.02})
      for (const side of [1, 2, 3] as const) plate(q, wallOf(0, 0, 1.18, 1.02, side, top + 0.06), 0, 0, 0.2, 0.3, '#4b4234', 0.01, 0.8)
      for (let i = 0; i < 6; i++) slab(q, f, -0.5 + i * 0.2, 0.5, 0.08, 0.09, 0.03, i % 2 ? light : dark)
    },
    0.1
  )
  // Dostawca zgodnie z umową zostawia na pierwszym stopniu
  for (let i = 0; i < (v ? 3 : 2); i++) s.box(0.12, 0.13 + i * 0.03, 2.2, 0.2, 0.028, 0.2, i % 2 ? '#f3ead6' : '#d2453a')
  figure(s, -0.2, 2.36, 0.32, '#d2453a')
  s.box(-0.62, 0.05, 2.36, 0.26, 0.1, 0.1, '#d2453a')
    .box(-0.72, 0.15, 2.36, 0.11, 0.11, 0.11, '#f3ead6')
    .box(-0.5, 0.13, 2.36, 0.03, 0.13, 0.14, '#33343c')
  for (const e of [-0.12, 0.12]) s.barrel(-0.62 + e, 0.05, 2.36, 0.05, 0.03, '#26262e', {along: 'z', sides: 7})
  for (const [i, [x, z]] of (
    [
      [-2.15, 2.1],
      [2.15, 2.1],
      [-2.15, -2.15],
      [2.2, -2.1]
    ] as const
  ).entries())
    if (i % 2) palm(s, x, z, 1.05, i + v)
    else tree(s, x, z, 0.95, i + 14 + v)
  bush(s, 1.6, 2.25, 0.14, 4, ['#4f8a3a', '#5c983f'])
  bush(s, -1.6, 2.3, 0.12, 6, ['#4f8a3a', '#5c983f'])
  tourists(
    s,
    [
      [0.7, 2.3],
      [1.15, 2.25],
      [2.25, 0.4]
    ],
    400 + v
  )
  niche(s, wall(0, 1.96, 0), {a: 0.9, wide: 0.16, spring: 0.12, rise: 0.06}, 0, '#4b4234', 0.01)
  for (const [x, z] of [
    [-1, 2.2],
    [1.35, 2.2],
    [2.2, -0.9],
    [-2.2, 0.9]
  ] as const)
    spotlight(s, x, z)
  return shine(s, 0, 0.8, 3.2, '#ffc98a', 0.9)
})
