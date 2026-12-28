import {Shape, shade, type Vec} from '../../kit.ts'
import {
  bench,
  bin,
  chimney,
  clockFace,
  clutter,
  door,
  fenced,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  globe,
  hedge,
  hipRoof,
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
  roofSign,
  shell,
  shine,
  sign,
  slab,
  spin,
  spire,
  spread,
  T,
  table,
  tree,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'
import {dial, merlons, statue} from './cuda/czesci.ts'
import {
  ganek,
  gmach,
  gwiazda,
  jupiter,
  kogut,
  kolejka,
  ktos,
  kula,
  OBROT,
  okrag,
  pasy,
  placka,
  portyk,
  radiowoz,
  serce,
  TAU,
  znak,
  zaplecze,
  ZLOTO
} from './publiczne-czesci.ts'

// Urzędy i służby: powaga od frontu, życie od podwórka. Front na +Z.

/** Wiejski ratusz: jeden pokój, jeden zegar i rower sołtysa */
export const ratuszyk = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, dach] = nth(
    [
      ['#efe3c8', '#b8513a'],
      ['#dfe6da', '#5a6f7f'],
      ['#ecd2b8', '#6f4a3a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.34, 0.5, 0.014, 0.3, T.sciezka))
  const h = gmach(s, 0, -0.16, 0.8, 0.54, 1, random, {
    mur,
    pietro: 0.5,
    co: 0.26,
    okno: [0.13, 0.23],
    przerwa: 0.26,
    dach: 'kopertowy',
    kolor: dach,
    wznios: 0.24,
    pane: {frame: T.biel, bars: [1, 1], sill: T.biel, shutters: shade(dach, 0.9), lit: 0.8}
  })
  // Wieżyczka z zegarem, który spieszy się tylko w niedzielę
  shell(s, 0, h, -0.02, 0.24, 0.42, 0.24, mur)
  for (const k of [0, 1, 2, 3] as const) clockFace(s, wallOf(0, -0.02, 0.24, 0.24, k), 0, h + 0.28, 0.075, '#5a3a26')
  s.box(0, h + 0.41, -0.02, 0.28, 0.03, 0.28, T.biel, {bottom: true})
  spire(s, 0, h + 0.44, -0.02, 0.2, 0.26, dach, 4)
  const f = wall(0, 0.11, 0)
  door(s, f, 0, '#5a3a26', {wide: 0.17, h: 0.35, step: true, frame: T.biel})
  ganek(s, f, 0, 0.4, 0.3, 0.14, dach)
  sign(s, wall(0, 0.19, 0), 'URZĄD', 0, h + 0.03, 0.085, T.biel, '#9a2f2a', {neon: 0.5, wide: 0.42, deep: 0.02})
  // Tablica ogłoszeń: wszystko pilne, najstarsze z zeszłego roku
  for (const m of [-0.11, 0.11]) s.box(-0.32 + m, 0, 0.36, 0.018, 0.27, 0.018, T.drewnoC)
  s.box(-0.32, 0.11, 0.36, 0.25, 0.16, 0.016, T.drewno, {bottom: true}).box(-0.32, 0.27, 0.36, 0.3, 0.02, 0.07, dach, {bottom: true})
  for (let i = 0; i < 6; i++)
    plate(
      s,
      wall(-0.32, 0.369, 0),
      -0.08 + (i % 3) * 0.08,
      0.125 + (i > 2 ? 0.07 : 0),
      0.055,
      0.055,
      nth([T.biel, '#f7e08a', '#f0c8b0'], i + v),
      0.003
    )
  ktos(s, -0.28, 0.46, 2 + v, {h: 0.25, turn: Math.PI})
  // Rower
  const rower = new Shape()
  for (const x of [-0.09, 0.09]) rower.barrel(x, 0.06, 0, 0.06, 0.01, T.czern, {along: 'z', sides: 10})
  rower.tube(
    [
      [-0.09, 0.06, 0],
      [-0.03, 0.14, 0],
      [0.06, 0.14, 0],
      [0, 0.06, 0],
      [-0.03, 0.14, 0]
    ],
    0.009,
    '#2f78b0',
    {sides: 4}
  )
  rower
    .box(-0.035, 0.155, 0, 0.05, 0.014, 0.03, T.czern)
    .box(0.075, 0.12, 0, 0.012, 0.07, 0.012, T.stal)
    .box(0.075, 0.185, 0, 0.014, 0.012, 0.1, T.stal)
  s.add(rower, 0.32, 0.01, 0.28, -0.3)
  flagpole(s, 0.24, 0.42, 0.7)
  tree(s, 0.43, -0.42, 0.55, v + 2)
  flowers(s, 0.14, 0.45, 0.1, 0.06, v)
  return shine(s, 0, 0.3, 1, '#ffd9a0', 0.9)
})

/** Hełm, zderzak i drabina: stary Star, który odpala za trzecim razem, ale zawsze */
function staraStraz(s: Shape, x: number, z: number, turn: number): void {
  const q = new Shape()
  const c = '#cf2f28'
  q.box(0.27, 0.1, 0, 0.24, 0.2, 0.25, c, {taper: 0.92}).box(0.42, 0.1, 0, 0.1, 0.12, 0.22, c)
  q.box(-0.12, 0.09, 0, 0.56, 0.2, 0.27, c).box(0, 0.07, 0, 0.92, 0.035, 0.28, '#22242b', {bottom: true})
  for (const m of [-1, 1]) {
    const w = wall(0, m * 0.137, m > 0 ? 0 : Math.PI)
    for (let i = 0; i < 3; i++) plate(q, w, m * (-0.3 + i * 0.18), 0.12, 0.14, 0.13, '#dfe3e6', 0.003)
    plate(q, wall(0, m * 0.121, m > 0 ? 0 : Math.PI), m * 0.27, 0.19, 0.14, 0.085, T.szyba, 0.004, 0.5)
    for (const k of [-0.28, 0.3])
      q.barrel(k, 0.065, m * 0.115, 0.065, 0.05, '#22242b', {along: 'z', sides: 9}).barrel(k, 0.065, m * 0.13, 0.03, 0.035, '#dfe3e6', {
        along: 'z',
        sides: 6
      })
    // Drabina
    q.box(-0.08, 0.34, m * 0.05, 0.86, 0.018, 0.016, '#d9b27a', {bottom: true})
  }
  for (let i = 0; i < 9; i++) q.box(-0.46 + i * 0.095, 0.342, 0, 0.014, 0.014, 0.1, '#d9b27a', {bottom: true})
  plate(q, wall(0.391, 0, Math.PI / 2), 0, 0.2, 0.19, 0.08, T.szyba, 0.004, 0.5)
  neon(q, n => {
    for (const m of [-0.075, 0.075]) n.box(0.472, 0.13, m, 0.014, 0.04, 0.045, '#fff0c0')
  })
  kogut(q, 0.27, 0.3, 0)
  s.add(q, x, 0.012, z, turn)
}

/** Remiza ochotników: stary wóz, syrena na wieży i sala, w której w sobotę jest wesele */
export const remiza = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, dach] = nth(
    [
      ['#f0e2c2', '#b8453a'],
      ['#dfe3dc', '#4f6f5a'],
      ['#e8cfa8', '#59626f']
    ] as const,
    v
  )
  const czerwony = '#cf2f28'
  patch(s, 0, 0, 1.99, 1.99, '#a8a196', 0)
  // Garaż z dwiema bramami
  const [gx, gz, gw, gd, gh] = [-0.34, -0.42, 1.14, 0.9, 0.62]
  shell(s, gx, 0, gz, gw, gh, gd, mur)
  gableRoof(s, gx, gh, gz, gw, 0.34, gd, dach, {wall: mur, eave: 0.08, verge: 0.05})
  const f = wall(gx, gz + gd / 2, 0)
  for (const [i, a] of [-0.27, 0.27].entries()) {
    slab(s, f, a, 0, 0.48, 0.5, 0.02, T.biel, {bottom: false})
    if (i) s.as({season: 'czysty'}, q => plate(q, f, a, 0, 0.42, 0.46, '#2b2522', 0.024, 0.8))
    else
      for (let k = 0; k < 4; k++) {
        plate(s, f, a - 0.158 + k * 0.105, 0, 0.098, 0.46, czerwony, 0.024)
        plate(s, f, a - 0.158 + k * 0.105, 0.3, 0.06, 0.1, T.szyba, 0.028, 0.8)
      }
  }
  zaplecze(s, wallOf(gx, gz, gw, gd, 2), gw, gh, czerwony)
  sign(s, f, 'OSP', 0, 0.56, 0.1, null, czerwony, {neon: 0.6})
  // Otwarte skrzydła bramy
  for (const m of [-1, 1]) s.box(gx + 0.27 + m * 0.235, 0, gz + gd / 2 + 0.1, 0.022, 0.46, 0.2, czerwony)
  // Sala weselna
  const [sx, sz] = [0.6, -0.5]
  gmach(s, sx, sz, 0.7, 0.74, 1, random, {
    mur: shade(mur, 1.03),
    pietro: 0.5,
    co: 0.3,
    okno: [0.17, 0.26],
    przerwa: 0.26,
    dach: 'plaski',
    pane: {frame: T.biel, bars: [1, 1], lit: 1}
  })
  door(s, wall(sx, sz + 0.37, 0), 0, dach, {wide: 0.2, h: 0.36, frame: T.biel})
  sign(s, wall(sx, sz + 0.37, 0), 'WESELE', 0, 0.47, 0.085, '#f7d9e0', '#b83a5a', {neon: 0.8, wide: 0.5, deep: 0.03})
  s.as({season: 'czysty', sway: 0.5, gloss: 0.4}, q => {
    for (let i = 0; i < 7; i++) {
      const t = (i / 6) * Math.PI
      q.ico(sx - Math.cos(t) * 0.2, 0.04 + Math.sin(t) * 0.48, sz + 0.43, 0.045, i % 2 ? T.biel : '#f0a0b4')
    }
  })
  // Wieża do suszenia węży i syrena
  const [wx, wz] = [0.08, -0.72]
  shell(s, wx, 0, wz, 0.3, 1.5, 0.3, mur)
  for (const k of [0, 1, 3] as const)
    for (const y of [0.8, 1.14]) pane(s, wallOf(wx, wz, 0.3, 0.3, k), 0, y, 0.1, 0.18, random, {frame: T.biel})
  s.box(wx, 1.5, wz, 0.36, 0.04, 0.36, T.biel, {bottom: true})
  for (const m of [-1, 1]) for (const n of [-1, 1]) s.box(wx + m * 0.13, 1.54, wz + n * 0.13, 0.03, 0.24, 0.03, T.drewnoC)
  spire(s, wx, 1.78, wz, 0.3, 0.26, dach, 4)
  const syrena = new Shape()
  syrena.barrel(0.07, 0, 0, 0.035, 0.12, czerwony, {along: 'x', sides: 7, cap: '#3a1a18'}).lathe(
    0,
    0,
    0,
    [
      [0.05, -0.05],
      [0.05, 0.05],
      [0, 0.06]
    ],
    czerwony,
    7
  )
  syrena.barrel(-0.07, 0, 0, 0.035, 0.12, czerwony, {along: 'x', sides: 7, cap: '#3a1a18'})
  spin(s, {shape: syrena, x: wx, y: 1.62, z: wz, axis: 'y', spins: 150})
  for (const x of [-0.08, 0.02]) s.box(wx + x, 0.62, wz + 0.17, 0.045, 0.78, 0.02, '#e9dfc6', {bottom: true})
  // Stary wóz wyjechał na polewanie
  staraStraz(s, -0.12, 0.42, -Math.PI / 2 + 0.24)
  // Młoda para trafiła pod sikawkę
  ktos(s, 0.52, 0.2, 1, {h: 0.27, color: '#33363f', turn: 0.4})
  ktos(s, 0.63, 0.22, 6, {h: 0.25, color: '#ffffff', turn: -0.2, hair: '#c98a3f'})
  s.lathe(
    0.63,
    0.012,
    0.22,
    [
      [0.09, 0],
      [0.045, 0.1]
    ],
    '#ffffff',
    8
  )
  ktos(s, -0.62, 0.44, 4, {h: 0.29, color: '#2f3a4a', turn: 1.2})
  s.lathe(
    -0.62,
    0.29,
    0.44,
    [
      [0.055, 0],
      [0.045, 0.02],
      [0.03, 0.045],
      [0, 0.055]
    ],
    ZLOTO,
    7
  )
  ktos(s, -0.78, 0.62, 2, {h: 0.29, color: '#2f3a4a', turn: 1})
  s.lathe(
    -0.78,
    0.29,
    0.62,
    [
      [0.055, 0],
      [0.045, 0.02],
      [0.03, 0.045],
      [0, 0.055]
    ],
    ZLOTO,
    7
  )
  // Orkiestra dęta: trąba większa od trębacza
  for (let i = 0; i < 3; i++) {
    const x = 0.42 + i * 0.17
    ktos(s, x, 0.72, i + 3, {h: 0.26, color: '#2f4a7a'})
    s.box(x, 0.265, 0.72, 0.07, 0.03, 0.07, czerwony)
    s.as({gloss: 0.7}, q =>
      q.tube(
        [
          [x + 0.03, 0.15, 0.77],
          [x + 0.04, 0.17, 0.83],
          [x + 0.045, 0.24, 0.85]
        ],
        0.014,
        ZLOTO,
        {sides: 5, r2: 0.045}
      )
    )
  }
  // Hydrant i ławka
  s.cylinder(-0.86, 0, 0.88, 0.035, 0.13, czerwony, {sides: 7}).ico(-0.86, 0.14, 0.88, 0.036, ZLOTO)
  bench(s, 0.84, 0.44, -Math.PI / 2)
  tree(s, 0.88, 0.88, 0.6, v + 3)
  flagpole(s, -0.9, 0.18, 0.8)
  return shine(shine(s, 0.6, 0.1, 1.2, '#ffc0d0', 0.9), -0.3, 0.3, 1.2, '#ffd9a0', 0.8)
})

/** Areszt: mur, wieżyczki z reflektorem i podejrzanie świeża ziemia za płotem */
export const areszt = variants(2, (v, random) => {
  const s = new Shape()
  const mur = v ? '#a8785e' : '#b0aca2'
  const beton = '#c4beb2'
  patch(s, 0, 0, 1.99, 1.99, '#9a958a', 0)
  // Mur dookoła, z bramą od frontu
  const M = 0.92
  const mh = 0.42
  s.box(0, 0, -M, M * 2 + 0.08, mh, 0.08, beton, {top: '#d9d4c8'})
  for (const m of [-1, 1]) s.box(m * M, 0, 0, 0.08, mh, M * 2, beton, {top: '#d9d4c8'})
  for (const m of [-1, 1]) s.box(m * 0.62, 0, M, 0.68, mh, 0.08, beton, {top: '#d9d4c8'})
  // Zwoje drutu: z daleka wygląda jak koronka
  for (const [x0, z0, x1, z1] of [
    [-M, -M, M, -M],
    [M, -M, M, M],
    [-M, -M, -M, M],
    [-M, M, -0.3, M],
    [0.3, M, M, M]
  ] as const) {
    const l = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.round(l / 0.09)
    const pts = Array.from({length: n + 1}, (_, i): Vec => {
      const t = i / n
      const [c, e] = [Math.cos(i * 2.1) * 0.04, Math.sin(i * 2.1) * 0.035]
      return [x0 + (x1 - x0) * t + (x0 === x1 ? c : 0), mh + 0.045 + e, z0 + (z1 - z0) * t + (z0 === z1 ? c : 0)]
    })
    s.tube(pts, 0.006, '#dfe3e6', {sides: 3, caps: false})
  }
  // Brama
  s.box(0, 0, M, 0.6, 0.56, 0.18, mur, {top: beton})
  s.as({season: 'czysty'}, q => plate(q, wall(0, M + 0.09, 0), 0, 0, 0.36, 0.38, '#3a3f48', 0.004))
  for (let i = 0; i < 5; i++) plate(s, wall(0, M + 0.09, 0), -0.14 + i * 0.07, 0, 0.012, 0.38, '#8a929c', 0.008)
  sign(s, wall(0, M + 0.09, 0), 'ARESZT', 0, 0.47, 0.085, '#22242b', T.biel, {neon: 0.8, wide: 0.54, deep: 0.015})
  // Blok z kratami; jedna krata jest z prześcieradeł
  const [bx, bz] = [-0.14, -0.42]
  const h = 1.1
  shell(s, bx, 0, bz, 1.24, h, 0.62, mur)
  flatRoof(s, bx, h, bz, 1.24, 0.62, beton, {h: 0.06})
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(bx, bz, 1.24, 0.62, k)
    for (const a of spread(k % 2 ? 2 : 5, k % 2 ? 0.58 : 1.18))
      for (const y of [0.14, 0.46, 0.78]) {
        s.as({season: 'czysty'}, g => plate(g, q, a, y, 0.11, 0.14, '#3a4a5a', 0.006, random() < 0.5 ? 0.9 : 0))
        for (let i = -1; i <= 1; i++) plate(s, q, a + i * 0.03, y, 0.01, 0.14, '#dfe3e6', 0.012)
        slab(s, q, a, y - 0.02, 0.14, 0.02, 0.02, beton)
      }
  }
  const f = wall(bx, bz + 0.31, 0)
  const lina: Vec[] = Array.from({length: 7}, (_, i) => on(f, 0.236 + Math.sin(i * 1.4) * 0.012, 0.84 - i * 0.13, 0.03))
  for (let i = 0; i < 6; i++) s.tube([lina[i]!, lina[i + 1]!], 0.019, i % 2 ? '#f2eee4' : '#a8c4e0', {sides: 4})
  // Wieżyczki strażnicze z reflektorami
  for (const [i, [x, z]] of (
    [
      [-0.8, 0.7],
      [0.8, -0.72]
    ] as const
  ).entries()) {
    for (const a of [-0.09, 0.09]) for (const b of [-0.09, 0.09]) s.box(x + a, 0, z + b, 0.026, 0.82, 0.026, T.stal)
    s.box(x, 0.8, z, 0.3, 0.03, 0.3, T.drewnoC, {bottom: true})
    s.box(x, 0.83, z, 0.26, 0.1, 0.26, mur)
    for (const a of [-0.11, 0.11]) for (const b of [-0.11, 0.11]) s.box(x + a, 0.93, z + b, 0.02, 0.17, 0.02, T.stal)
    spire(s, x, 1.1, z, 0.25, 0.12, '#59626f', 4, null)
    ktos(s, x, z, i + 4, {h: 0.24, y: 0.83, color: '#33506b'})
    const lampa = new Shape()
    lampa.barrel(0.03, 0, 0, 0.045, 0.08, '#33363f', {along: 'x', sides: 7})
    lampa.as({neon: 1}, q => q.barrel(0.075, 0, 0, 0.04, 0.012, '#fff6d0', {along: 'x', sides: 7}))
    lampa.as({neon: 0.35}, q =>
      q
        .tri([0.08, 0, 0.03], [0.08, 0, -0.03], [0.6, -0.3, -0.12], '#fff0b0')
        .tri([0.6, -0.3, -0.12], [0.6, -0.3, 0.12], [0.08, 0, 0.03], '#fff0b0')
    )
    spin(s, {shape: lampa, x, y: 1.25, z, axis: 'y', spins: i ? -34 : 27, turn: i * 2})
  }
  // Spacerniak: w kółko, bo inaczej się nie da
  okrag(s, 0.14, 0.42, 0.32, 0.05, '#b8b2a4', {n: 16})
  const spacer = new Shape()
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    const [x, z] = [Math.cos(t) * 0.32, -Math.sin(t) * 0.32]
    ktos(spacer, x, z, i, {h: 0.26, y: 0, color: T.biel, turn: t + Math.PI})
    spacer.box(x, 0.1, z, 0.088, 0.024, 0.075, T.czern).box(x, 0.15, z, 0.088, 0.024, 0.075, T.czern)
  }
  spin(s, {shape: spacer, x: 0.14, y: 0.014, z: 0.42, axis: 'y', spins: 32})
  ktos(s, 0.14, 0.42, 5, {h: 0.29, color: '#33506b'})
  // Tunel: łopata, kopiec i ktoś, kto właśnie sprawdza, czy już
  const [tx, tz] = [0.72, 0.66]
  s.ico(tx - 0.12, 0.02, tz - 0.06, 0.1, '#7a5a3a', {squash: 0.6})
  placka(s, tx, tz, 0.085, '#2a2018', {n: 9, y: 0.018})
  s.ico(tx, 0.05, tz, 0.055, '#8a6242').box(tx, 0.045, tz + 0.05, 0.04, 0.03, 0.03, '#e8d3b4')
  s.box(tx - 0.12, 0.04, tz + 0.02, 0.014, 0.24, 0.014, T.drewno)
  s.box(-0.5, 0, 0.36, 0.22, 0.03, 0.16, T.drewno)
  tree(s, -0.72, -0.72, 0.5, 3)
  return shine(shine(s, 0.14, 0.42, 1.3, '#fff2c0', 1), 0, 1, 0.8, '#ffe9c0', 0.6)
})

/** Pałac ślubów w kształcie tortu; na czubku figurki tańczą od pierwszego dnia */
export const palacslubow = variants(3, (v, random) => {
  const s = new Shape()
  const [krem, lukier] = nth(
    [
      ['#fbf3e6', '#ef9fb4'],
      ['#f2f6f8', '#8fc4dc'],
      ['#fdf0dc', '#e8b04a']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#d9cfc4')
  const cz = -0.22
  const pietra = [
    {r: 0.7, h: 0.5},
    {r: 0.5, h: 0.42},
    {r: 0.3, h: 0.36}
  ] as const
  let y = 0
  for (const [i, {r, h}] of pietra.entries()) {
    const n = [18, 14, 10][i]!
    s.cylinder(0, y, cz, r + 0.03, 0.05, shade(krem, 0.88), {sides: n})
    s.cylinder(0, y + 0.05, cz, r, h, krem, {sides: n, top: '#ffffff'})
    // Lukier ścieka nierówno, jak w domu
    s.lathe(
      0,
      y + h - 0.03,
      cz,
      [
        [r + 0.012, 0],
        [r + 0.045, 0.04],
        [r + 0.03, 0.095],
        [r - 0.04, 0.11]
      ],
      lukier,
      n
    )
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * TAU
      const w = wall(Math.sin(t) * r * 0.99, cz + Math.cos(t) * r * 0.99, t, y)
      const dl = 0.07 + ((k * 7 + i * 3) % 4) * 0.03
      s.box(Math.sin(t) * (r + 0.02), y + h - 0.03 - dl, cz + Math.cos(t) * (r + 0.02), 0.055, dl, 0.055, lukier, {
        taper: 1.25,
        bottom: true
      })
      if (k % 2 === 0 && !(i === 0 && (k === 0 || k === n - 1))) pane(s, w, 0, 0.12, 0.1, 0.17, random, {frame: T.biel, lit: 0.95})
      s.ico(Math.sin(t) * (r + 0.02), y + 0.07, cz + Math.cos(t) * (r + 0.02), 0.028, k % 2 ? '#ffffff' : lukier)
    }
    y += h + 0.05
  }
  // Świeczki zapalają się po zmroku
  for (let i = 0; i < 6; i++) {
    const t = ((i + 0.5) / 6) * TAU
    const [x, z] = [Math.sin(t) * 0.4, cz + Math.cos(t) * 0.4]
    s.cylinder(x, 1.02, z, 0.02, 0.15, i % 2 ? lukier : T.biel, {sides: 6})
    neon(s, q =>
      q.lathe(
        x,
        1.18,
        z,
        [
          [0.016, 0],
          [0.02, 0.02],
          [0, 0.065]
        ],
        '#ffcf5a',
        5
      )
    )
  }
  const para = new Shape()
  ktos(para, -0.065, 0, 0, {h: 0.34, y: 0, color: '#2a2b33', turn: Math.PI / 2})
  ktos(para, 0.065, 0, 6, {h: 0.32, y: 0, color: '#ffffff', turn: -Math.PI / 2, hair: '#c98a3f'})
  para.lathe(
    0.065,
    0,
    0,
    [
      [0.11, 0],
      [0.05, 0.14]
    ],
    '#ffffff',
    9
  )
  spin(s, {shape: para, x: 0, y: y + 0.0, z: cz, axis: 'y', spins: 72})
  for (const back of [0, Math.PI])
    neon(s, q => znak(q, wall(0, cz + (back ? -0.23 : -0.19), back), serce(0, y + 0.55, 0.17), '#ff5a7a', 0.012), 0.9)
  s.box(0, y, cz - 0.21, 0.022, 0.42, 0.022, ZLOTO)
  // Wejście, czerwony dywan i ryż
  s.box(0, 0, cz + 0.72, 0.5, 0.5, 0.18, krem, {top: lukier})
  const f = wall(0, cz + 0.81, 0)
  for (const a of [-0.09, 0.09]) door(s, f, a, '#ffffff', {wide: 0.16, h: 0.34, step: false, frame: ZLOTO})
  sign(s, f, 'TAK', 0, 0.435, 0.095, lukier, '#ffffff', {neon: 1, wide: 0.44, deep: 0.03})
  patch(s, 0, 0.8, 0.26, 0.38, '#b83a4a', 1)
  ktos(s, -0.05, 0.76, 2, {h: 0.29, color: '#33363f'})
  ktos(s, 0.06, 0.76, 4, {h: 0.27, color: '#ffffff'})
  s.lathe(
    0.06,
    0.014,
    0.76,
    [
      [0.1, 0],
      [0.045, 0.12]
    ],
    '#ffffff',
    8
  )
  for (let i = 0; i < 6; i++)
    ktos(s, (i % 2 ? 1 : -1) * (0.24 + Math.floor(i / 2) * 0.14), 0.8 + (i % 3) * 0.05, i + v * 2, {h: 0.26, turn: i % 2 ? -1.3 : 1.3})
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 14; i++)
      q.box(
        Math.sin(i * 2.3) * 0.2,
        0.34 + ((i * 5) % 7) * 0.03,
        0.78 + Math.cos(i * 1.7) * 0.1,
        0.012,
        0.012,
        0.012,
        i % 2 ? '#ffffff' : lukier
      )
  })
  // Auto z puszkami
  parked(s, 0.68, 0.62, 0.5, 0, 0.9)
  for (let i = 0; i < 3; i++) s.barrel(0.4 - i * 0.035, 0.022, 0.76 + (i % 2) * 0.05, 0.018, 0.035, '#c9ced3', {along: 'x', sides: 6})
  for (const [x, z] of [
    [-0.82, 0.62],
    [-0.82, -0.8],
    [0.84, -0.8]
  ] as const) {
    s.cylinder(x, 0, z, 0.08, 0.1, T.biel, {sides: 8, top: T.ziemia})
    s.as({season: 'igly'}, q => q.ico(x, 0.22, z, 0.12, '#4a8a3f').ico(x, 0.38, z, 0.08, '#57994a'))
  }
  flowers(s, -0.52, 0.9, 0.3, 0.08, 3, [lukier, '#ffffff'])
  return shine(shine(s, 0, 0.6, 1.4, '#ffd0dc', 1.1), 0, cz, 1.5, '#fff0d8', 0.5)
})

/** Urząd skarbowy: na dachu wyciskarka, na wyciskarce cytryna, pod kranikiem podatnik z wiaderkiem */
export const skarbowka = variants(2, (v, random) => {
  const s = new Shape()
  const mur = v ? '#c9c4b6' : '#d4cbb8'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#b9b4a8')
  const h = gmach(s, 0, -0.42, 1.7, 0.92, 2, random, {
    mur,
    trim: '#efe9da',
    pietro: 0.5,
    co: 0.24,
    okno: [0.12, 0.3],
    przerwa: 0.7,
    pane: {frame: '#5a626f', bars: [0, 2], lit: 0.7}
  })
  s.box(0, 0, 0.12, 0.66, 0.52, 0.16, '#efe9da')
  const g = wall(0, 0.2, 0)
  for (const a of [-0.09, 0.09]) door(s, g, a, '#4a5a4a', {wide: 0.16, h: 0.36, step: false, frame: ZLOTO})
  sign(s, g, 'PODATKI', 0, 0.445, 0.085, '#3f5f4a', '#ffe8a0', {neon: 0.9, wide: 0.62, deep: 0.03})
  for (let i = 0; i < 3; i++) s.box(0, 0, 0.24 + (2 - i) * 0.05, 0.62, 0.03 * (i + 1), 0.1, '#c4bdae')
  // Wyciskarka
  const [cx, cz] = [0.02, -0.42]
  s.as({gloss: 0.6}, q => {
    q.lathe(
      cx,
      h + 0.01,
      cz,
      [
        [0.42, 0],
        [0.5, 0.1],
        [0.5, 0.15],
        [0.44, 0.15],
        [0.4, 0.07],
        [0.2, 0.05]
      ],
      ['#dfe3e6', '#eef0f2', '#c3c9ce', '#aab2b8', '#c3c9ce'],
      16
    )
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * TAU
      const n = ((i + 0.5) / 12) * TAU
      const m = ((i + 1) / 12) * TAU
      const p = (a: number, r: number, y: number): Vec => [cx + Math.cos(a) * r, h + y, cz - Math.sin(a) * r]
      for (const [y0, r0, y1, r1] of [
        [0.05, 0.25, 0.2, 0.17],
        [0.2, 0.17, 0.32, 0.03]
      ] as const) {
        q.quad(p(t, r0, y0), p(n, r0 * 1.14, y0), p(n, r1 * 1.14, y1), p(t, r1, y1), '#f2f4f5')
        q.quad(p(n, r0 * 1.14, y0), p(m, r0, y0), p(m, r1, y1), p(n, r1 * 1.14, y1), '#c9d0d5')
      }
    }
  })
  const cytryna = new Shape()
  cytryna.as({gloss: 0.4}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [0.27, 0],
        [0.31, 0.05],
        [0.29, 0.2],
        [0.17, 0.34],
        [0.07, 0.38],
        [0.05, 0.45],
        [0, 0.47]
      ],
      ['#ffe98a', '#f2cf2a', '#f5d63a', '#f2cf2a', '#e8c020', '#e8c020'],
      14
    )
  )
  spin(s, {shape: cytryna, x: cx, y: h + 0.22, z: cz, axis: 'y', spins: 60})
  // Kranik nad wejściem kapie do wiaderka
  s.box(0.5, h - 0.06, 0.1, 0.06, 0.05, 0.16, '#c3c9ce', {bottom: true})
  s.as({neon: 0.3}, q => {
    for (let i = 0; i < 4; i++)
      q.lathe(
        0.5,
        h - 0.16 - i * 0.2,
        0.17,
        [
          [0, 0],
          [0.026, 0.025],
          [0, 0.075]
        ],
        '#f5d63a',
        5
      )
  })
  s.cylinder(0.5, 0, 0.17, 0.09, 0.14, '#8a97a4', {sides: 9, r2: 0.11, top: '#f5d63a'})
  ktos(s, 0.64, 0.24, 2, {h: 0.28, color: '#5a626f', turn: -1.6})
  // Podatnicy: niosą teczki, a jeden wychodzi w beczce
  for (let i = 0; i < 5; i++) {
    const [x, z] = [-0.2 - i * 0.15, 0.46 + (i % 2) * 0.03]
    ktos(s, x, z, i + v * 3, {h: 0.27, turn: 1.4})
    s.box(x + 0.03, 0.06, z + 0.06, 0.08, 0.06, 0.02, nth(['#7a4a2c', '#33363f', '#8f2f3a'], i))
  }
  ktos(s, 0.3, 0.74, 5, {h: 0.29})
  s.lathe(
    0.3,
    0.06,
    0.74,
    [
      [0.065, 0],
      [0.08, 0.06],
      [0.07, 0.13]
    ],
    '#a8753f',
    9
  )
  for (const m of [-1, 1])
    s.tube(
      [
        [0.3 + m * 0.06, 0.18, 0.74],
        [0.3 + m * 0.035, 0.225, 0.74]
      ],
      0.007,
      '#33363f',
      {sides: 3}
    )
  tree(s, -0.8, 0.82, 0.7, 4)
  tree(s, 0.82, 0.82, 0.66, 6)
  bench(s, -0.44, 0.84, 0)
  hedge(s, -0.94, 0.3, -0.94, 0.62, 0.12, 0.05)
  flagpole(s, 0.84, 0.36, 1)
  globe(s, -0.14, 0.86, 0.48)
  return shine(shine(s, 0, 0.42, 1.4, '#ffe8b0', 1), 0.02, -0.42, 1.2, '#fff0a0', 0.4)
})

/** Komisariat: radiowozy, dyżurny za szybą i pączki, które są tu sprawą służbową */
export const komisariat = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, pas] = v ? (['#e2ddd0', '#2f4f9a'] as const) : (['#d3dae2', '#2f5fae'] as const)
  patch(s, 0, 0, 1.99, 1.99, '#8d9099', 0)
  const h = gmach(s, 0.16, -0.46, 1.5, 0.84, 3, random, {
    mur,
    pietro: 0.42,
    co: 0.27,
    okno: [0.17, 0.2],
    przerwa: 0.6,
    pane: {frame: pas, bars: [1, 0], lit: 0.75}
  })
  const f = wall(0.16, -0.04, 0)
  for (const r of [1, 2]) {
    plate(s, f, 0, 0.055 + r * 0.42, 1.5, 0.055, pas, 0.024)
    for (let i = 0; i < 12; i++) plate(s, f, -0.7 + i * 0.127, 0.068 + r * 0.42, 0.06, 0.028, T.biel, 0.028)
  }
  // Dyżurka z niebieskim światłem
  s.box(0.16, 0, 0.06, 0.62, 0.44, 0.2, T.biel, {top: pas})
  const g = wall(0.16, 0.16, 0)
  door(s, g, 0.16, pas, {wide: 0.18, h: 0.35, step: true})
  pane(s, g, -0.13, 0.13, 0.26, 0.2, random, {frame: pas, lit: 1})
  s.as({neon: 1}, q =>
    q.lathe(
      0.16,
      0.44,
      0.06,
      [
        [0.06, 0],
        [0.06, 0.08],
        [0, 0.12]
      ],
      '#4a8aff',
      8
    )
  )
  roofSign(s, 0.16, h + 0.02, -0.2, 'KOMISARIAT', 0.17, '#7ab0ff')
  // Odznaka na dachu obraca się i błyszczy
  const odznaka = new Shape()
  for (const back of [0, Math.PI]) {
    const q = wall(0, back ? -0.012 : 0.012, back)
    odznaka.as({gloss: 0.7, neon: 0.35}, n => {
      znak(n, q, gwiazda(0, 0.24, 0.24, 8, 0.8), ZLOTO, 0.004)
      znak(n, q, gwiazda(0, 0.24, 0.13, 10, 0.98), pas, 0.012)
      znak(n, q, gwiazda(0, 0.24, 0.1, 5), '#fff2c0', 0.02)
    })
  }
  s.box(-0.34, h, -0.5, 0.05, 0.1, 0.05, T.stal)
  spin(s, {shape: odznaka, x: -0.34, y: h + 0.1, z: -0.5, axis: 'y', spins: 36})
  // Radary, które złapały gołębia
  s.box(0.7, h, -0.6, 0.02, 0.42, 0.02, T.stal)
  for (let i = 0; i < 3; i++) s.box(0.7, h + 0.16 + i * 0.1, -0.6, 0.2 - i * 0.05, 0.012, 0.012, T.stal, {bottom: true})
  // Plac: dwa radiowozy i maluch na lawecie wstydu
  radiowoz(s, -0.56, 0.36, -Math.PI / 2 - 0.1)
  radiowoz(s, -0.84, 0.32, -Math.PI / 2)
  for (const x of [-0.98, -0.7, -0.42]) patch(s, x, 0.36, 0.012, 0.66, T.biel, 1)
  parked(s, 0.66, 0.44, 0.1, 0, 0.86)
  s.box(0.66, 0.01, 0.58, 0.14, 0.05, 0.05, '#f0bf2a')
  // Szlaban i budka
  s.box(-0.24, 0, 0.88, 0.05, 0.24, 0.05, pas)
  s.box(-0.56, 0.2, 0.88, 0.62, 0.03, 0.03, T.biel, {bottom: true})
  for (let i = 0; i < 4; i++) s.box(-0.36 - i * 0.14, 0.198, 0.88, 0.07, 0.034, 0.034, '#cf3a2e', {bottom: true})
  // Dyżurny, pies i pączek
  ktos(s, 0.12, 0.5, 4, {h: 0.29, color: '#2a3f6a'})
  s.box(0.12, 0.29, 0.5, 0.09, 0.026, 0.09, '#1f2f52').box(0.12, 0.29, 0.55, 0.075, 0.01, 0.04, T.czern)
  s.lathe(
    0.17,
    0.15,
    0.55,
    [
      [0.012, 0],
      [0.032, 0.008],
      [0.012, 0.016]
    ],
    '#e8a0b0',
    7
  )
  ktos(s, -0.08, 0.52, 2, {h: 0.28, color: '#2a3f6a', turn: 0.8})
  s.box(-0.08, 0.28, 0.52, 0.09, 0.026, 0.09, '#1f2f52')
  s.box(0.0, 0.04, 0.62, 0.05, 0.05, 0.12, '#8a5a34', {bottom: true}).box(0, 0.08, 0.69, 0.045, 0.045, 0.05, '#6a4224')
  for (const m of [-0.016, 0.016]) for (const n of [0.58, 0.66]) s.box(m, 0, n, 0.012, 0.045, 0.012, '#6a4224')
  // Kiosk z pączkami, chroniony najlepiej w mieście
  shell(s, 0.78, 0, 0.8, 0.3, 0.3, 0.24, '#f0c8d4')
  s.box(0.78, 0.3, 0.8, 0.36, 0.03, 0.3, T.biel, {bottom: true})
  s.as({neon: 0.3}, q =>
    q.place(
      new Shape().lathe(
        0,
        -0.03,
        0,
        [
          [0.04, 0],
          [0.11, 0.01],
          [0.11, 0.05],
          [0.04, 0.06],
          [0.04, 0]
        ],
        '#e87fa0',
        10
      ),
      OBROT.clone().setPosition(0.78, 0.43, 0.8)
    )
  )
  s.as({season: 'czysty'}, q => plate(q, wall(0.78, 0.92, 0), 0, 0.12, 0.22, 0.13, '#5a3a26', 0.004, 1))
  ktos(s, 0.56, 0.84, 1, {h: 0.29, color: '#2a3f6a', turn: 1.2})
  s.box(0.56, 0.29, 0.84, 0.09, 0.026, 0.09, '#1f2f52')
  tree(s, -0.86, -0.7, 0.8, 3)
  flagpole(s, 0.46, 0.4, 0.95)
  return shine(shine(s, 0.16, 0.35, 1.3, '#9ac0ff', 1), -0.6, 0.4, 1, '#cfe0ff', 0.5)
})

/** Urząd od wszystkiego: szafa z aktami wielkości budynku, a do niej kolejka z własnym kodeksem */
export const urzadwszystkiego = variants(3, (v, random) => {
  const s = new Shape()
  const c = nth(['#7f9488', '#8a97a8', '#b09a78'], v)
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c2bcae')
  const [z, w, d] = [-0.48, 1.36, 0.8]
  const pietro = 0.38
  s.box(0, 0, z, w + 0.05, 0.07, d + 0.05, shade(c, 0.6))
  shell(s, 0, 0.07, z, w, pietro * 4 + 0.04, d, c)
  const top = 0.07 + pietro * 4 + 0.04
  s.box(0, top, z, w + 0.05, 0.05, d + 0.05, shade(c, 1.12), {bottom: true})
  const f = wall(0, z + d / 2, 0, 0.07)
  // Szuflady: na każdej okna i uchwyt; jedna wysunięta razem z urzędnikiem
  const napisy = ['A-C', 'D-G', 'H-K', 'L-O', 'P-S', 'T-Ż'] as const
  for (let r = 1; r < 4; r++)
    for (const m of [-1, 1]) {
      const a = m * 0.335
      const y = r * pietro + 0.03
      const out = r === 2 && m > 0 ? 0.3 : 0.02
      slab(s, f, a, y, 0.63, pietro - 0.05, out, shade(c, 1.1), {top: '#5a5248'})
      const q = wall(a, z + d / 2 + out, 0, 0.07)
      for (const k of [-0.21, 0.21]) pane(s, q, k, y + 0.07, 0.12, 0.17, random, {frame: '#4a525a', lit: 0.8})
      slab(s, q, 0, y + 0.07, 0.16, 0.035, 0.05, '#4a525a')
      plate(s, q, 0, y + 0.16, 0.18, 0.1, T.biel, 0.005)
      sign(s, q, nth(napisy, (r - 1) * 2 + (m > 0 ? 1 : 0)), 0, y + 0.21, 0.052, null, '#33363f', {neon: 0.15})
      if (out > 0.1) {
        s.as({season: 'czysty'}, g => {
          for (let i = 0; i < 9; i++)
            g.box(
              a - 0.25 + i * 0.062,
              0.07 + y + pietro - 0.06,
              z + d / 2 + 0.15,
              0.045,
              0.05 + (i % 3) * 0.02,
              0.22,
              i % 2 ? '#f2e6c8' : '#e8d0a0'
            )
        })
        ktos(s, a + 0.12, z + d / 2 + 0.17, 4, {h: 0.26, y: 0.07 + y + pietro - 0.06, color: '#8a7a5a'})
      }
    }
  for (const k of [1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.07)
    for (let r = 0; r < 4; r++) {
      panes(s, q, spread(k === 2 ? 4 : 2, (k === 2 ? w : d) - 0.1), [r * pietro + 0.1], 0.13, 0.19, random, {frame: '#4a525a', lit: 0.6})
      plate(s, q, 0, (r + 1) * pietro, k === 2 ? w : d, 0.016, shade(c, 0.7), 0.004)
    }
  }
  // Parter: jedno czynne okienko z dziewięciu
  sign(s, f, 'URZĄD OD WSZYSTKIEGO', 0, 0.335, 0.07, '#33413a', '#f7e8b8', {wide: 1.3, deep: 0.03, neon: 0.8})
  door(s, f, -0.02, '#5a3f2c', {wide: 0.2, h: 0.28, y: 0, step: false, frame: T.biel})
  for (const [i, a] of [-0.52, -0.3, 0.3, 0.52].entries()) {
    s.as({season: 'czysty'}, q => plate(q, f, a, 0.07, 0.15, 0.17, i === 2 ? '#ffe6a0' : '#4a4a4a', 0.006, i === 2 ? 1 : 0))
    slab(s, f, a, 0.05, 0.18, 0.02, 0.05, T.biel)
    if (i !== 2) sign(s, f, 'X', a, 0.155, 0.075, null, '#cf5a4a', {neon: 0.2})
  }
  // Pieczątka przybija się sama, dookoła, od poniedziałku do piątku
  const pieczec = new Shape()
  pieczec.box(0, 0, 0, 0.34, 0.1, 0.22, '#7a3f2a', {bottom: true}).box(0, -0.03, 0, 0.32, 0.03, 0.2, '#b8323a', {bottom: true})
  pieczec.lathe(
    0,
    0.1,
    0,
    [
      [0.05, 0],
      [0.04, 0.12],
      [0.085, 0.2],
      [0.08, 0.28],
      [0, 0.32]
    ],
    '#8f4f34',
    9
  )
  s.box(-0.2, top + 0.05, z, 0.5, 0.012, 0.42, '#f4efe0')
  spin(s, {shape: pieczec, x: -0.2, y: top + 0.1, z, axis: 'y', spins: 28})
  // Wieża papierów, która jeszcze nie runęła
  for (let i = 0; i < 11; i++)
    s.box(
      0.42 + Math.sin(i * 1.7) * 0.03,
      top + 0.05 + i * 0.045,
      z + Math.cos(i * 2.1) * 0.02,
      0.3,
      0.042,
      0.22,
      i % 3 ? '#f4efe0' : nth(['#c9574b', '#5f8fa8', '#d8a03a'], i)
    )
  // Kolejka: wężyk między słupkami, namiot z zeszłej nocy i „pan tu nie stał”
  const zakret = [
    [0.3, 0.06],
    [0.3, 0.24],
    [-0.74, 0.24],
    [-0.74, 0.48],
    [0.72, 0.48],
    [0.72, 0.72],
    [-0.4, 0.72]
  ] as const
  kolejka(s, zakret, 0.125, v * 3, 0.26)
  for (const zz of [0.36, 0.6]) {
    for (let i = 0; i < 5; i++) s.box(-0.6 + i * 0.3 + (zz > 0.5 ? 0.06 : 0), 0, zz, 0.018, 0.14, 0.018, ZLOTO)
    s.box(0.0 + (zz > 0.5 ? 0.06 : 0), 0.115, zz, 1.2, 0.014, 0.008, '#a8323a', {bottom: true})
  }
  const [nx, nz] = [-0.72, 0.82]
  s.quad([nx - 0.16, 0.012, nz + 0.12], [nx + 0.16, 0.012, nz + 0.12], [nx + 0.16, 0.22, nz], [nx - 0.16, 0.22, nz], '#e5822c')
    .quad([nx + 0.16, 0.012, nz - 0.12], [nx - 0.16, 0.012, nz - 0.12], [nx - 0.16, 0.22, nz], [nx + 0.16, 0.22, nz], '#cf6a1c')
    .tri([nx + 0.16, 0.012, nz + 0.12], [nx + 0.16, 0.012, nz - 0.12], [nx + 0.16, 0.22, nz], '#3a2a20')
    .tri([nx - 0.16, 0.012, nz - 0.12], [nx - 0.16, 0.012, nz + 0.12], [nx - 0.16, 0.22, nz], '#b85a16')
  table(s, 0.5, 0.88, '#e9dfc6')
  s.cylinder(0.5, 0.125, 0.88, 0.028, 0.07, '#5a7f9a', {sides: 6})
  for (let i = 0; i < 2; i++) ktos(s, 0.36 + i * 0.28, 0.88, i * 2 + 1, {h: 0.23, turn: i ? -1.5 : 1.5})
  tree(s, 0.86, -0.7, 0.75, 4 + v)
  tree(s, -0.86, -0.72, 0.7, 7 + v)
  return shine(shine(s, 0, 0.15, 1.4, '#ffe0a0', 1), 0, 0.6, 1, '#ffd9a0', 0.4)
})

/** Poczta główna: trąbka na wieży, gołębie na etacie i paczka z napisem „nie rzucać”, rzucona */
export const pocztaglowna = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#c98f5a', '#f3e2c0', '#5f6f7f'] as const) : (['#b5584a', '#f0e0c4', '#4f7f70'] as const)
  const zolty = '#f0b82a'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c4bcae')
  const z = -0.42
  const h = gmach(s, 0, z, 1.78, 0.88, 2, random, {
    mur,
    trim,
    pietro: 0.54,
    co: 0.27,
    okno: [0.15, 0.32],
    przerwa: 0.56,
    dach: 'kopertowy',
    kolor: dach,
    wznios: 0.3,
    pane: {frame: trim, bars: [1, 2], sill: trim, lit: 0.7}
  })
  // Wieża zegarowa
  const [tz, tw] = [z + 0.4, 0.52]
  shell(s, 0, 0, tz, tw, h + 0.72, 0.42, mur)
  const f = wall(0, tz + 0.21, 0)
  for (const m of [-1, 1]) slab(s, f, m * (tw / 2 - 0.035), 0, 0.07, h + 0.72, 0.022, trim, {bottom: false})
  for (const k of [0, 1, 2, 3] as const) {
    dial(s, wallOf(0, tz, tw, 0.42, k), 0, h + 0.44, 0.15, '#5a3a26')
    slab(s, wallOf(0, tz, tw, 0.42, k), 0, h + 0.68, (k % 2 ? 0.42 : tw) + 0.07, 0.06, 0.05, trim)
  }
  hipRoof(s, 0, h + 0.74, tz, tw, 0.36, 0.42, dach, 0.08, 0.06)
  door(s, f, -0.085, '#3f5f4a', {wide: 0.16, h: 0.38, step: false, frame: trim})
  door(s, f, 0.085, '#3f5f4a', {wide: 0.16, h: 0.38, step: false, frame: trim})
  sign(s, f, 'POCZTA', 0, 0.52, 0.11, zolty, '#8f2a20', {neon: 0.8, wide: tw + 0.1, deep: 0.04})
  pane(s, f, 0, 0.68, 0.24, 0.36, random, {frame: trim, bars: [2, 2], sill: trim, lit: 1})
  // Trąbka pocztowa zamiast kogucika
  s.box(0, h + 1.08, tz, 0.025, 0.12, 0.025, T.czern)
  const trabka = new Shape()
  trabka.as({gloss: 0.7, neon: 0.2}, q => {
    q.tube(
      Array.from({length: 11}, (_, i): Vec => [
        Math.cos((i / 10) * TAU - 1.2) * 0.11,
        Math.sin((i / 10) * TAU - 1.2) * 0.11 + 0.13,
        i * 0.003
      ]),
      0.02,
      ZLOTO,
      {sides: 6}
    )
    q.tube(
      [
        [0.04, 0.03, 0.02],
        [0.2, 0.05, 0.03],
        [0.32, 0.1, 0.03]
      ],
      0.02,
      ZLOTO,
      {sides: 7, r2: 0.075}
    )
    q.tube(
      [
        [0.04, 0.03, 0],
        [-0.16, 0.08, 0]
      ],
      0.018,
      ZLOTO,
      {sides: 5}
    )
  })
  spin(s, {shape: trabka, x: 0, y: h + 1.18, z: tz, axis: 'y', spins: 25})
  // Gołębie krążą z listami
  const ptaki = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU
    const p = new Shape()
    p.ico(0, 0, 0, 0.045, '#dfe3e8', {squash: 0.7}).ico(0, 0.02, -0.055, 0.024, '#aab4c0')
    for (const m of [-1, 1])
      p.tri([0, 0.02, -0.03], [m * 0.15, 0.07, 0.0], [0, 0.02, 0.04], '#eef0f3').tri(
        [0, 0.02, 0.04],
        [m * 0.15, 0.07, 0.0],
        [0, 0.02, -0.03],
        '#c9d0d8'
      )
    p.box(0, -0.06, -0.02, 0.08, 0.05, 0.008, '#fbf6e6', {bottom: true}).box(0, -0.045, -0.02, 0.018, 0.018, 0.012, '#cf3a2e', {
      bottom: true
    })
    ptaki.add(p, Math.cos(t) * 0.62, i * 0.1, -Math.sin(t) * 0.62, t)
  }
  spin(s, {shape: ptaki, x: 0, y: h + 0.62, z: tz, axis: 'y', spins: 80})
  // Listonosze ruszają, a paczki czekają na lepsze czasy
  parked(s, -0.64, 0.38, -Math.PI / 2 + 0.05, 4, 0.9)
  for (const [i, [x, y, pz, w]] of (
    [
      [0.52, 0, 0.26, 0.22],
      [0.74, 0, 0.24, 0.16],
      [0.56, 0.16, 0.26, 0.15],
      [0.6, 0, 0.44, 0.13],
      [0.78, 0, 0.4, 0.12]
    ] as const
  ).entries()) {
    s.box(x, y, pz, w, w * 0.72, w * 0.9, nth(['#c69a62', '#b5854a', '#d9b27a'], i)).box(
      x,
      y + w * 0.72,
      pz,
      w * 0.16,
      0.004,
      w * 0.9,
      '#e8dcc0'
    )
  }
  // Skrzynka wielka jak budka telefoniczna
  s.box(-0.3, 0, 0.42, 0.17, 0.4, 0.15, '#cf2f28', {top: '#e0463c'}).box(-0.3, 0.4, 0.42, 0.2, 0.03, 0.18, '#a82520', {bottom: true})
  s.as({season: 'czysty'}, q => plate(q, wall(-0.3, 0.495, 0), 0, 0.29, 0.12, 0.022, '#2a1614', 0.004))
  sign(s, wall(-0.3, 0.495, 0), 'LISTY', 0, 0.2, 0.04, null, '#ffe8b0', {neon: 0.5})
  ktos(s, -0.28, 0.6, 3, {h: 0.25, turn: Math.PI})
  ktos(s, 0.3, 0.46, 1, {h: 0.28, color: '#2f4f8a', turn: 0.6})
  s.box(0.3, 0.28, 0.46, 0.085, 0.03, 0.085, '#1f3560').box(0.36, 0.09, 0.44, 0.06, 0.1, 0.1, '#7a4a2c')
  ktos(s, 0.08, 0.62, 5, {h: 0.28, color: '#2f4f8a', turn: -0.4})
  s.box(0.08, 0.28, 0.62, 0.085, 0.03, 0.085, '#1f3560').box(0.02, 0.09, 0.6, 0.06, 0.1, 0.1, '#7a4a2c')
  bench(s, 0.4, 0.86, 0)
  tree(s, -0.84, 0.84, 0.6, 2 + v)
  tree(s, 0.84, 0.84, 0.66, 5 + v)
  globe(s, -0.06, 0.86, 0.5)
  bin(s, 0.18, 0.88, '#5a626f')
  return shine(shine(s, 0, 0.3, 1.4, '#ffd98a', 1.1), -0.6, 0.4, 0.8, '#ffe9c0', 0.4)
})

/** Ambasada Sosnowca: kolumny, wartownik, flaga i kontrola paszportowa na ścieżce */
export const ambasada = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, zielen] = v ? (['#ecd9b4', '#2f6f5a'] as const) : (['#f2ecdf', '#3f7f4a'] as const)
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.56, 0.32, 0.016, 0.86, T.sciezka))
  const z = -0.44
  gmach(s, 0, z, 1.44, 0.78, 2, random, {
    mur,
    pietro: 0.5,
    co: 0.28,
    okno: [0.15, 0.3],
    przerwa: 0.8,
    naPietrach: 2,
    dach: 'kopertowy',
    kolor: '#7a8790',
    wznios: 0.26,
    pane: {frame: T.biel, bars: [1, 2], sill: T.biel, lit: 0.85}
  })
  const fryz = portyk(s, 0, z + 0.39, 0.84, 0.78, {n: 4, deep: 0.26, color: '#fbf7ee', roof: '#7a8790', pitch: 0.2})
  sign(s, fryz, 'SOSNOWIEC', 0, 0, 0.088, null, zielen, {neon: 0.6})
  door(s, wall(0, z + 0.39, 0, 0.12), 0, zielen, {wide: 0.22, h: 0.42, step: false, frame: ZLOTO})
  panes(s, wall(0, z + 0.39, 0, 0.12), [-0.27, 0.27], [0.1], 0.14, 0.32, random, {frame: T.biel, bars: [1, 2], lit: 1})
  // Flagi z sosną
  for (const [i, x] of [-0.3, 0.3].entries()) {
    s.box(x, 0, 0.42, 0.024, 1.5, 0.024, T.biel).ico(x, 1.52, 0.42, 0.032, ZLOTO)
    s.as({sway: 0.6, season: 'czysty'}, q => {
      for (const back of [0, Math.PI]) {
        const w = wall(x, 0.42 + (back ? -0.004 : 0.004), back)
        const m = back ? -1 : 1
        plate(q, w, m * 0.19, 1.14, 0.34, 0.16, zielen, 0)
        plate(q, w, m * 0.19, 1.3, 0.34, 0.16, T.biel, 0)
        znak(
          q,
          w,
          [
            [m * 0.19 - 0.055, 1.2],
            [m * 0.19 + 0.055, 1.2],
            [m * 0.19, 1.42]
          ],
          i ? '#1f4a34' : '#cf3a2e',
          0.004
        )
      }
    })
  }
  // Wartownicy w budkach w paski
  for (const m of [-1, 1]) {
    const [x, pz] = [m * 0.52, 0.52]
    shell(s, x, 0, pz, 0.2, 0.42, 0.18, T.biel)
    pasy(s, wall(x, pz + 0.09, 0), 0, 0.33, 0.2, 0.08, 6, zielen, T.biel)
    for (const k of [1, 3] as const)
      for (let i = 0; i < 4; i++) plate(s, wallOf(x, pz, 0.2, 0.18, k), 0, 0.03 + i * 0.1, 0.18, 0.05, zielen, 0.004)
    s.as({season: 'czysty'}, q => plate(q, wall(x, pz + 0.09, 0), 0, 0, 0.14, 0.32, '#2a2f2a', 0.004, 0.3))
    spire(s, x, 0.42, pz, 0.17, 0.12, zielen, 4)
    ktos(s, x, pz + 0.16, m > 0 ? 2 : 0, {h: 0.29, color: '#cf3a2e'})
    // Futrzana czapa wyższa niż przepisy
    s.box(x, 0.28, pz + 0.16, 0.085, 0.12, 0.085, '#22242b', {taper: 0.85})
  }
  // Szlaban graniczny kręci się tylko dla ptaków; celnik sprawdza kanapki
  s.box(0.24, 0, 0.8, 0.05, 0.2, 0.05, zielen)
  s.box(0.02, 0.17, 0.8, 0.5, 0.028, 0.028, T.biel, {bottom: true})
  for (let i = 0; i < 3; i++) s.box(-0.16 + i * 0.15, 0.168, 0.8, 0.07, 0.032, 0.032, '#cf3a2e', {bottom: true})
  for (let i = 0; i < 4; i++) {
    const x = -0.12 - i * 0.14
    ktos(s, x, 0.9, i * 2 + v, {h: 0.27, turn: 1.4})
    s.box(x - 0.02, 0.012, 0.965, 0.08, 0.08, 0.04, nth(['#c9574b', '#2f6f8a', '#a8753f', '#e0b04a'], i))
  }
  ktos(s, 0.12, 0.9, 5, {h: 0.28, color: zielen, turn: -1.5})
  s.box(0.12, 0.28, 0.9, 0.085, 0.03, 0.085, '#1f3a2c')
  // Globus, na którym Sosnowiec jest zaznaczony dwa razy
  const [gx, gz] = [-0.62, 0.1]
  s.cylinder(gx, 0, gz, 0.1, 0.12, T.biel, {sides: 9})
  const globus = new Shape()
  kula(globus, 0, 0, 0, 0.17, ['#3f86c0', '#4a94cc', '#3f86c0'], 12, 7)
  for (let i = 0; i < 7; i++) {
    const [a, b] = [i * 1.9, Math.sin(i * 2.3) * 0.8]
    globus.ico(
      Math.cos(b) * Math.cos(a) * 0.145,
      Math.sin(b) * 0.145,
      Math.cos(b) * Math.sin(a) * 0.145,
      0.05,
      i % 2 ? '#6fa53c' : '#8fae5a',
      {seed: i, jag: 0.2}
    )
  }
  globus.box(0, 0.02, 0.17, 0.014, 0.09, 0.014, '#cf3a2e').ico(0, 0.12, 0.17, 0.026, '#cf3a2e')
  spin(s, {shape: globus, x: gx, y: 0.32, z: gz, axis: 'y', spins: 20})
  for (const [x, zz, k] of [
    [-0.84, -0.76, 4],
    [0.86, -0.78, 6],
    [0.8, 0.12, 2]
  ] as const)
    tree(s, x, zz, 0.86, k, 'swierk')
  fenced(s, 0, 0, 1.94, 1.94, 'prety', '#2a3a30', [-0.72, 0.3], 0.2)
  flowers(s, 0.62, 0.84, 0.3, 0.1, 2)
  globe(s, -0.22, 0.24, 0.5)
  globe(s, 0.22, 0.24, 0.5)
  return shine(shine(s, 0, 0.2, 1.3, '#ffe6b0', 1.1), 0, 0.8, 0.9, '#ffe9c0', 0.5)
})

/** Czołg z wieżą, która obraca się i pilnuje, żeby nikt nie deptał trawnika */
function czolg(s: Shape, x: number, z: number, turn: number, kolor: string): void {
  const q = new Shape()
  for (const m of [-1, 1]) {
    q.box(0, 0.03, m * 0.17, 0.74, 0.13, 0.11, '#33352c', {taper: 0.92, bottom: true})
    for (let i = 0; i < 5; i++) q.barrel(-0.27 + i * 0.135, 0.075, m * 0.232, 0.055, 0.02, shade(kolor, 1.15), {along: 'z', sides: 8})
  }
  q.box(0, 0.11, 0, 0.7, 0.11, 0.32, kolor, {taper: 0.9}).box(-0.2, 0.22, 0, 0.22, 0.02, 0.24, shade(kolor, 0.8))
  s.add(q, x, 0.012, z, turn)
  const w = new Shape()
  w.lathe(
    0,
    0,
    0,
    [
      [0.16, 0],
      [0.17, 0.05],
      [0.12, 0.13],
      [0, 0.14]
    ],
    [shade(kolor, 1.08), kolor, shade(kolor, 1.12)],
    9
  )
  w.tube(
    [
      [0.13, 0.07, 0],
      [0.56, 0.09, 0]
    ],
    0.022,
    shade(kolor, 0.85),
    {sides: 7}
  ).barrel(0.56, 0.09, 0, 0.032, 0.05, shade(kolor, 0.7), {along: 'x', sides: 7})
  // W lufie ktoś posadził stokrotkę
  w.box(0.6, 0.09, 0, 0.05, 0.008, 0.008, '#5f9636').ico(0.635, 0.095, 0, 0.026, '#ffffff').ico(0.65, 0.097, 0, 0.014, '#f0c030')
  ktos(w, -0.02, 0, 3, {h: 0.2, y: 0.12, color: shade(kolor, 0.9), turn: Math.PI / 2})
  spin(s, {shape: w, x, y: 0.235, z, axis: 'y', spins: 14, turn: turn + 0.4})
}

/** Koszary: czerwona cegła, plac apelowy, kuchnia polowa i trawa równa jak od linijki */
export const koszary = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim] = v ? (['#c9b48a', '#f0e6cc'] as const) : (['#a5523c', '#ead9bc'] as const)
  const khaki = '#6f7a4a'
  lawn(s, 0, 0, 2.99, 2.99)
  patch(s, 0.12, 0.42, 1.9, 1.24, '#b0a68f', 1)
  const h = gmach(s, 0, -1.06, 2.76, 0.66, 2, random, {
    mur,
    trim,
    pietro: 0.5,
    co: 0.27,
    okno: [0.14, 0.27],
    przerwa: 0.5,
    dach: 'szczyt',
    kolor: '#59626f',
    wznios: 0.32,
    pane: {frame: trim, bars: [1, 1], sill: trim, lit: 0.6}
  })
  // Brama z blankami
  s.box(0, 0, -0.68, 0.62, h + 0.3, 0.26, mur, {top: trim})
  merlons(s, -0.31, -0.55, 0.31, -0.55, h + 0.3, mur, {size: 0.09, h: 0.09, t: 0.06})
  const f = wall(0, -0.55, 0)
  for (const a of [-0.1, 0.1]) door(s, f, a, '#4a5a34', {wide: 0.18, h: 0.4, step: false, frame: trim})
  sign(s, f, 'KOSZARY', 0, 0.56, 0.105, '#4a5a34', '#f7e8b8', {neon: 0.6, wide: 0.62, deep: 0.03})
  znak(s, f, gwiazda(0, 0.96, 0.14), ZLOTO, 0.03)
  // Apel: trzy szeregi i jeden, który stoi odwrotnie
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 6; i++) {
      const [x, z] = [-0.42 + i * 0.17, 0.2 + r * 0.17]
      const zly = r === 1 && i === 4
      ktos(s, x, z, i * 3 + r, {h: 0.27, color: khaki, turn: zly ? 0.3 : Math.PI})
      s.lathe(
        x,
        0.255,
        z,
        [
          [0.052, 0],
          [0.045, 0.03],
          [0, 0.045]
        ],
        shade(khaki, 0.75),
        6
      )
    }
  ktos(s, 0, -0.1, 4, {h: 0.31, color: '#4a5a34'})
  s.box(0, 0.31, -0.1, 0.09, 0.03, 0.09, '#cf3a2e').box(0.1, 0.012, -0.1, 0.012, 0.3, 0.012, ZLOTO)
  czolg(s, -1.04, 0.42, Math.PI / 2 - 0.2, khaki)
  czolg(s, 1.06, 0.18, Math.PI / 2 + 0.24, '#7f8a5a')
  // Kuchnia polowa: grochówka ma własny stopień wojskowy
  const [kx, kz] = [0.98, 1.02]
  s.box(kx, 0.1, kz, 0.4, 0.16, 0.24, shade(khaki, 0.85), {bottom: true}).cylinder(kx - 0.05, 0.26, kz, 0.11, 0.09, '#8a929c', {
    sides: 10,
    top: '#a8b83a'
  })
  s.box(kx + 0.13, 0.26, kz, 0.05, 0.3, 0.05, '#33363f')
  for (const m of [-1, 1]) s.barrel(kx, 0.08, kz + m * 0.14, 0.08, 0.03, '#22242b', {along: 'z', sides: 9})
  for (let i = 0; i < 3; i++) s.as({sway: 0.6}, q => q.ico(kx - 0.05 + i * 0.02, 0.44 + i * 0.075, kz, 0.035 + i * 0.012, '#eceae6'))
  kolejka(
    s,
    [
      [kx - 0.34, kz],
      [kx - 1.0, kz + 0.04]
    ],
    0.15,
    4,
    0.26
  )
  // Tor przeszkód: ścianka, belki i opona
  s.box(-1.1, 0, 1.06, 0.06, 0.34, 0.42, T.drewno, {top: T.drewnoJ})
  for (let i = 0; i < 3; i++) s.box(-1.066, 0.08 + i * 0.09, 1.06, 0.02, 0.02, 0.36, T.drewnoC)
  ktos(s, -1.1, 1.0, 2, {h: 0.24, y: 0.26, color: khaki, turn: Math.PI / 2})
  for (let i = 0; i < 4; i++) s.barrel(-0.8 + i * 0.14, 0.05, 1.12, 0.05, 0.05, '#2a2b30', {along: 'z', sides: 9})
  ktos(s, -0.48, 0.96, 5, {h: 0.25, color: khaki, turn: 1.4})
  // Wieża obserwacyjna
  const [wx, wz] = [1.28, -0.5]
  for (const a of [-0.08, 0.08]) for (const b of [-0.08, 0.08]) s.box(wx + a, 0, wz + b, 0.024, 0.9, 0.024, T.drewnoC)
  s.box(wx, 0.88, wz, 0.28, 0.12, 0.28, T.drewno, {bottom: true})
  spire(s, wx, 1.2, wz, 0.24, 0.14, '#4a5a34', 4, null)
  for (const a of [-0.11, 0.11]) for (const b of [-0.11, 0.11]) s.box(wx + a, 1, wz + b, 0.018, 0.2, 0.018, T.drewnoC)
  ktos(s, wx, wz, 1, {h: 0.24, y: 0.92, color: khaki})
  flagpole(s, 0.34, -0.36, 1.2)
  flagpole(s, -0.34, -0.36, 1.2, 0, ['#4a5a34', ZLOTO])
  fenced(s, 0, 0, 2.92, 2.92, 'siatka', '#5f6a4a', [-0.3, 0.3], 0.24)
  for (const m of [-1, 1]) {
    s.box(m * 0.34, 0, 1.42, 0.16, 0.34, 0.1, mur, {top: trim})
    globe(s, m * 0.62, -0.3, 0.5)
  }
  hedge(s, -1.34, -0.62, -0.4, -0.62, 0.12, 0.07)
  hedge(s, 0.4, -0.62, 1.1, -0.62, 0.12, 0.07)
  jupiter(s, -1.36, 1.34, 0.9, 2.4, 0.2)
  return shine(shine(s, 0, 0.3, 2, '#fff0d0', 1), kx, kz, 0.9, '#ffb060', 0.6)
})

/** Sąd: Temida stoi na dachu, waga się waha, a opaska trochę się zsunęła */
export const sad = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#d9cbb0', '#f7f0de', '#7a8f88'] as const) : (['#e2ddd2', '#fbf8f0', '#6f7f8f'] as const)
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#c2bcb0', 0)
  const z = -0.64
  const h = gmach(s, 0, z, 2.66, 1.24, 2, random, {
    mur,
    trim,
    cokol: '#a39c8e',
    pietro: 0.58,
    co: 0.33,
    okno: [0.16, 0.36],
    przerwa: 1.6,
    naPietrach: 2,
    pane: {frame: trim, bars: [1, 2], sill: trim, lit: 0.6}
  })
  const fryz = portyk(s, 0, z + 0.62, 1.5, 0.94, {n: 6, deep: 0.36, color: trim, roof: dach, r: 0.058, y: 0.2, steps: 5, pitch: 0.32})
  sign(s, fryz, 'SĄD', 0, 0.045, 0.12, null, '#5a4a34', {neon: 0.4})
  door(s, wall(0, z + 0.62, 0, 0.2), 0, '#5a3a26', {wide: 0.3, h: 0.56, step: false, frame: ZLOTO})
  panes(s, wall(0, z + 0.62, 0, 0.2), [-0.52, 0.52], [0.16], 0.18, 0.46, random, {frame: trim, bars: [1, 2], lit: 1})
  // Temida
  const [ty, tz] = [h + 0.03, z + 0.1]
  s.box(0, ty, tz, 0.46, 0.34, 0.46, trim, {taper: 0.86}).box(0, ty + 0.34, tz, 0.46, 0.05, 0.46, trim, {bottom: true})
  const by = ty + 0.39
  s.lathe(
    0,
    by,
    tz,
    [
      [0.2, 0],
      [0.13, 0.18],
      [0.1, 0.34],
      [0.12, 0.46],
      [0.05, 0.54]
    ],
    ['#8fb0a0', '#9abcab', '#8fb0a0', '#9abcab'],
    9
  )
  s.box(0, by + 0.54, tz, 0.12, 0.14, 0.12, '#a8c8b8', {bottom: true}).box(0, by + 0.6, tz + 0.012, 0.13, 0.04, 0.12, '#cf3a2e', {
    bottom: true
  })
  s.ico(0, by + 0.7, tz - 0.03, 0.065, '#7a9a8a')
  s.tube(
    [
      [0.09, by + 0.47, tz],
      [0.22, by + 0.56, tz + 0.02],
      [0.26, by + 0.76, tz + 0.02]
    ],
    0.03,
    '#9abcab',
    {sides: 6}
  )
  s.tube(
    [
      [-0.09, by + 0.46, tz],
      [-0.2, by + 0.3, tz + 0.06]
    ],
    0.03,
    '#9abcab',
    {sides: 6}
  )
  // Miecz oparty o cokół
  s.box(-0.21, by - 0.08, tz + 0.07, 0.03, 0.4, 0.012, '#dfe3e6').box(-0.21, by + 0.3, tz + 0.07, 0.13, 0.025, 0.03, ZLOTO)
  const waga = new Shape()
  waga.as({gloss: 0.6}, q => {
    q.box(0, 0, 0, 0.62, 0.025, 0.025, ZLOTO, {bottom: true}).ico(0, 0.03, 0, 0.034, ZLOTO)
    for (const m of [-1, 1]) {
      const x = m * 0.29
      const y = m > 0 ? -0.24 : -0.2
      for (const t of [0, 2.1, 4.2])
        q.tube(
          [
            [x, 0, 0],
            [x + Math.cos(t) * 0.09, y, Math.sin(t) * 0.09]
          ],
          0.005,
          ZLOTO,
          {sides: 3}
        )
      q.lathe(
        x,
        y - 0.03,
        0,
        [
          [0.03, 0],
          [0.105, 0.035]
        ],
        ZLOTO,
        9
      ).lathe(
        x,
        y - 0.03,
        0,
        [
          [0.1, 0.034],
          [0, 0.012]
        ],
        shade(ZLOTO, 0.7),
        9
      )
    }
    // Na jednej szali kodeks, na drugiej pierogi
    q.box(0.29, -0.25, 0, 0.09, 0.05, 0.07, '#8f2f3a')
    for (let i = 0; i < 3; i++) q.ico(-0.32 + i * 0.03, -0.19, (i % 2) * 0.03 - 0.015, 0.026, '#f2e2c0', {squash: 0.7})
  })
  spin(s, {shape: waga, x: 0.26, y: by + 0.76, z: tz + 0.02, axis: 'y', spins: 22})
  // Lwy na postumentach przy schodach; jeden ziewa
  for (const m of [-1, 1]) {
    const [x, lz] = [m * 0.98, 0.3]
    s.box(x, 0, lz, 0.28, 0.2, 0.44, trim)
    const lew = '#cbb68c'
    s.box(x, 0.2, lz - 0.02, 0.16, 0.13, 0.32, lew, {taper: 0.9}).ico(x, 0.4, lz + 0.12, 0.12, '#a8874a', {seed: 3, jag: 0.12})
    s.box(x, 0.33, lz + 0.2, 0.12, 0.13, 0.1, lew, {bottom: true}).box(
      x,
      m > 0 ? 0.31 : 0.33,
      lz + 0.255,
      0.07,
      m > 0 ? 0.075 : 0.04,
      0.04,
      m > 0 ? '#7a2f2a' : '#8a6a3a',
      {bottom: true}
    )
    for (const n of [-0.05, 0.05]) s.box(x + n, 0.2, lz + 0.2, 0.045, 0.05, 0.12, lew)
  }
  // Młotek sędziego na trawniku
  s.barrel(-1.06, 0.13, 0.98, 0.12, 0.34, '#8a4a2c', {along: 'x', sides: 10})
  for (const m of [-1, 1]) s.barrel(-1.06 + m * 0.13, 0.13, 0.98, 0.128, 0.04, ZLOTO, {along: 'x', sides: 10})
  s.tube(
    [
      [-1.06, 0.13, 1.06],
      [-1.02, 0.06, 1.38]
    ],
    0.03,
    '#a86238',
    {sides: 7}
  )
  // Strony, świadkowie i togi
  for (const [i, [x, pz, t]] of (
    [
      [-0.42, 0.86, 1.4],
      [-0.26, 0.86, -1.5],
      [0.34, 0.74, 0.4],
      [0.5, 0.9, -0.8],
      [0.72, 1.12, 2.6]
    ] as const
  ).entries()) {
    const toga = i % 2 === 0
    ktos(s, x, pz, i * 2 + v, {h: 0.29, color: toga ? '#22242b' : undefined, turn: t})
    if (toga)
      s.lathe(
        x,
        0.012,
        pz,
        [
          [0.075, 0],
          [0.05, 0.16]
        ],
        '#22242b',
        7
      ).box(x, 0.17, pz + 0.03, 0.05, 0.03, 0.02, i ? '#7a4a9a' : '#3f8f4a')
  }
  lawn(s, -1.04, 1.12, 0.8, 0.66)
  lawn(s, 1.04, 1.12, 0.8, 0.66)
  tree(s, 1.26, 1.24, 0.74, 5)
  tree(s, -1.32, 1.3, 0.62, 3)
  bench(s, 0.98, 1.02, 0)
  flagpole(s, -0.66, 0.66, 1.1)
  flagpole(s, 0.74, 0.62, 1.1, 0, ['#2f78b0', '#f0bf2a'])
  globe(s, -0.4, 1.2, 0.54)
  globe(s, 0.4, 1.2, 0.54)
  clutter(s, 0.9, h + 0.01, z - 0.2, 0.6, 0.6, random, 0.4)
  return shine(shine(s, 0, 0.55, 1.9, '#ffe2b0', 1.2), 0, 1.1, 1.2, '#ffe9c0', 0.5)
})

/** Ratusz wielkomiejski: gotycka cegła, wieża z zegarem i koziołki, które bodą się bez końca */
export const ratuszwielki = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#d6bd8c', '#f7ecd0', '#4f8a78'] as const) : (['#a34f3a', '#f0dcb4', '#5a7f70'] as const)
  paving(s, 0, 0, 2.99, 2.99, 0.25, '#b9ae9c', 0)
  const z = -0.62
  const h = gmach(s, 0, z, 2.6, 1.16, 3, random, {
    mur,
    trim,
    cokol: '#8a7f70',
    pietro: 0.48,
    co: 0.26,
    okno: [0.13, 0.3],
    przerwa: 0.66,
    naPietrach: 3,
    dach: 'szczyt',
    kolor: dach,
    wznios: 0.5,
    pane: {frame: trim, bars: [1, 2], sill: trim, lit: 0.7}
  })
  // Schodkowe szczyty po bokach
  for (const m of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const d = 1.2 - i * 0.24
      s.box(m * 1.3, h + i * 0.13, z, 0.08, 0.15, d, mur, {top: trim})
      for (const n of [-1, 1]) s.box(m * 1.3, h + i * 0.13 + 0.15, z + n * (d / 2 - 0.04), 0.09, 0.07, 0.07, trim, {taper: 0.4})
    }
  // Podcienia z arkadami
  const pz = z + 0.58
  s.box(0, 0.42, pz + 0.14, 2.5, 0.06, 0.3, trim, {bottom: true, top: '#cfc4ac'})
  for (let i = 0; i <= 10; i++) {
    const x = -1.22 + i * 0.244
    if (Math.abs(x) < 0.3) continue
    s.box(x, 0, pz + 0.26, 0.05, 0.42, 0.05, trim)
  }
  for (let i = 0; i < 12; i++) s.box(-1.2 + i * 0.218, 0.48, pz + 0.28, 0.02, 0.09, 0.02, trim)
  s.box(0, 0.57, pz + 0.28, 2.5, 0.02, 0.03, trim, {bottom: true})
  // Kramy w podcieniach
  for (const [i, x] of [-0.98, -0.5, 0.5, 0.98].entries()) {
    s.box(x, 0, pz + 0.14, 0.3, 0.13, 0.14, nth(['#cf5a4a', '#e0b04a', '#5f9a7a', '#5f8fb0'], i), {top: '#e9dfc6'})
    for (let k = 0; k < 4; k++)
      s.box(x - 0.1 + k * 0.066, 0.13, pz + 0.14, 0.045, 0.04, 0.06, nth(['#e5822c', '#6fa53c', '#cf3a2e', '#f0d23a'], i + k))
    ktos(s, x, pz + 0.34 + (i % 2) * 0.05, i * 2 + v, {h: 0.28, turn: Math.PI})
  }
  // Wieża
  const [tz, tw] = [z + 0.5, 0.6]
  const th = 2.3
  shell(s, 0, 0, tz, tw, th, tw, mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, tz, tw, tw, k)
    for (const m of [-1, 1]) slab(s, q, m * (tw / 2 - 0.035), 0, 0.07, th, 0.025, trim, {bottom: false})
    for (const y of [0.9, 1.42]) panes(s, q, [-0.11, 0.11], [y], 0.1, 0.32, random, {frame: trim, bars: [0, 2], lit: 0.9})
    dial(s, q, 0, 2.02, 0.2, ZLOTO)
    slab(s, q, 0, 1.3, tw + 0.05, 0.05, 0.05, trim)
    slab(s, q, 0, th - 0.02, tw + 0.16, 0.07, 0.09, trim)
  }
  const f = wall(0, tz + tw / 2, 0)
  for (const a of [-0.1, 0.1]) door(s, f, a, '#5a3a26', {wide: 0.18, h: 0.44, step: false, frame: trim})
  sign(s, f, 'RATUSZ', 0, 0.62, 0.13, trim, '#8f2f28', {neon: 0.7, wide: 0.68, deep: 0.04})
  // Galeria, hełm z trzech pięter i kula
  for (const m of [-1, 1]) for (const n of [-1, 1]) s.box(m * 0.33, th + 0.05, tz + n * 0.33, 0.07, 0.22, 0.07, trim, {taper: 0.5})
  s.cylinder(0, th + 0.05, tz, 0.25, 0.3, mur, {sides: 8})
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * TAU
    s.as({neon: 0.8}, q => plate(q, wall(Math.sin(t) * 0.232, tz + Math.cos(t) * 0.232, t), 0, th + 0.12, 0.08, 0.17, '#ffe0a0', 0.004))
  }
  s.lathe(
    0,
    th + 0.35,
    tz,
    [
      [0.31, 0],
      [0.27, 0.1],
      [0.12, 0.26],
      [0.1, 0.32],
      [0.16, 0.38],
      [0.13, 0.5],
      [0.04, 0.68],
      [0.02, 0.98],
      [0, 1]
    ],
    [trim, dach, shade(dach, 1.1), trim, dach, dach, dach, ZLOTO],
    10
  )
  s.ico(0, th + 1.16, tz, 0.045, ZLOTO)
  // Koziołki
  const kozly = new Shape()
  for (const m of [-1, 1]) {
    const x = m * 0.1
    kozly
      .box(x, 0.08, 0, 0.13, 0.075, 0.07, '#f4f0e4', {bottom: true})
      .box(x - m * 0.075, 0.13, 0, 0.05, 0.06, 0.05, '#f4f0e4', {bottom: true})
    for (const a of [-0.045, 0.045]) for (const b of [-0.02, 0.02]) kozly.box(x + a, 0, b, 0.016, 0.085, 0.016, '#d9d2c0')
    for (const b of [-0.014, 0.014]) kozly.box(x - m * 0.07, 0.185, b, 0.014, 0.045, 0.012, '#6a5a44', {taper: 0.5})
  }
  s.box(0, 0.78, tz + 0.38, 0.62, 0.035, 0.18, trim, {bottom: true})
  spin(s, {shape: kozly, x: 0, y: 0.815, z: tz + 0.4, axis: 'y', spins: 60})
  // Rynek: fontanna, gołębie, para na ławce i orszak burmistrza
  const [fx, fz] = [-0.72, 0.9]
  s.cylinder(fx, 0, fz, 0.36, 0.09, '#b0a692', {sides: 12, top: '#8a8070'})
  s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(fx, 0.05, fz, 0.31, 0.03, '#5fb8d8', {sides: 12}))
  s.cylinder(fx, 0.06, fz, 0.07, 0.24, '#b0a692', {sides: 8})
  statue(s, fx, 0.3, fz, 0.36, '#7a9a8a')
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    s.as({neon: 0.12, season: 'czysty'}, q =>
      q.tube(
        [
          [fx + Math.cos(t) * 0.07, 0.24, fz + Math.sin(t) * 0.07],
          [fx + Math.cos(t) * 0.16, 0.27, fz + Math.sin(t) * 0.16],
          [fx + Math.cos(t) * 0.24, 0.09, fz + Math.sin(t) * 0.24]
        ],
        0.012,
        '#c0ecfa',
        {sides: 4}
      )
    )
  }
  for (let i = 0; i < 9; i++) {
    const [x, pz2] = [-0.1 + Math.sin(i * 2.4) * 0.28, 1.12 + Math.cos(i * 1.9) * 0.2]
    s.box(x, 0.012, pz2, 0.03, 0.035, 0.055, i % 3 ? '#9aa4b0' : '#e6e6e2').box(x, 0.045, pz2 + 0.025, 0.02, 0.022, 0.02, '#7a8694')
  }
  ktos(s, -0.08, 0.86, 3, {h: 0.24})
  ktos(s, 0.4, 0.8, 5, {h: 0.31, color: '#8f2f3a'})
  s.lathe(
    0.4,
    0.17,
    0.8,
    [
      [0.055, 0],
      [0.062, 0.012],
      [0.055, 0.024]
    ],
    ZLOTO,
    8
  ).cylinder(0.4, 0.31, 0.8, 0.045, 0.06, '#22242b', {sides: 7})
  for (let i = 0; i < 4; i++) ktos(s, 0.58 + (i % 2) * 0.16, 0.86 + Math.floor(i / 2) * 0.17, i * 2 + 1 + v, {h: 0.28, turn: -1})
  tree(s, 1.26, 0.72, 0.8, 4)
  tree(s, 1.24, 1.26, 0.7, 6)
  tree(s, -1.28, 1.3, 0.7, 2)
  bench(s, 1.0, 1.26, 0)
  bench(s, -1.2, 0.86, Math.PI / 2)
  flagpole(s, 0.56, 0.38, 1.1)
  flagpole(s, -0.46, 0.38, 1.1, 0, [ZLOTO, '#8f2f28'])
  globe(s, 0.2, 1.3, 0.56)
  globe(s, -0.36, 1.32, 0.56)
  globe(s, 0.86, 0.56, 0.56)
  chimney(s, -0.7, h + 0.22, z - 0.2, 0.36)
  chimney(s, 0.8, h + 0.22, z - 0.2, 0.36)
  return shine(shine(shine(s, 0, 0.4, 2, '#ffd9a0', 1.2), fx, fz, 1.1, '#a8e0ff', 0.6), 0.8, 0.9, 1.1, '#ffd9a0', 0.6)
})
