import {hash} from '../../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {bush, lawn, letters, patch, paving, plate, shine, slab, spin, tree, wall} from '../../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../../tools.ts'
import {cliff, cut, field, flap, flood, type Level, lit, loft, ngon, palm, type Pt, rect, spotlight, tourists, water} from './klocki.ts'

// Australia, Wyspa Wielkanocna i trzy rzeczy, których nie ma w żadnym przewodniku

/** Czworokąt zwrócony licem w stronę `hint`, a od środka w innym kolorze */
function sheet(s: Shape, p: readonly [Vec, Vec, Vec, Vec], hint: Vec, out: string, inside: string): void {
  const [a, b, c] = p
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const front = (uy * vz - uz * vy) * hint[0] + (uz * vx - ux * vz) * hint[1] + (ux * vy - uy * vx) * hint[2] > 0
  const q = front ? p : ([p[3], p[2], p[1], p[0]] as const)
  s.quad(q[0], q[1], q[2], q[3], out).quad(q[3], q[2], q[1], q[0], inside)
}

/** Jedna skorupka: grzbiet biegnie łukiem od ziemi do dzioba, paszcza patrzy w +Z */
function shellOf(w: number, h: number, long: number, lean: number, seed: number): Shape {
  const s = new Shape()
  const [N, M] = [7, 5]
  const ridge = (u: number): Vec => {
    // Krzywa Béziera: ogon przy ziemi, brzuch wysoko, dziób wysunięty nad wodę
    const [a, b, c] = [(1 - u) ** 2, 2 * u * (1 - u), u * u]
    return [0, a * h * 0.06 + b * h * 0.98 + c * h, -a * long - b * long * 0.72 + c * lean]
  }
  const at = (m: number, u: number, t: number): Vec => {
    const r = ridge(u)
    const foot: Vec = [m * (w / 2), 0, -0.12 * long * (1 - u)]
    const puff = Math.sin(Math.PI * t) * w * 0.17
    return [foot[0] * (1 - t) + m * puff, foot[1] + (r[1] - foot[1]) * t + puff * 0.35, foot[2] + (r[2] - foot[2]) * t]
  }
  const [white, cream] = ['#fbf9f2', '#ece7da']
  for (const m of [-1, 1]) {
    s.as({gloss: 0.45, neon: 0.17}, q => {
      for (let i = 0; i < N; i++)
        for (let j = 0; j < M; j++)
          sheet(
            q,
            [at(m, i / N, j / M), at(m, (i + 1) / N, j / M), at(m, (i + 1) / N, (j + 1) / M), at(m, i / N, (j + 1) / M)],
            [m, 0.6, -0.4],
            (i + j) % 2 ? white : shade(white, 0.97),
            '#cfc6b4'
          )
    })
    for (let j = 0; j < M; j++) beam(s, at(m, 1, j / M), at(m, 1, (j + 1) / M), 0.05, 0.05, cream)
  }
  // Szklana ściana cofnięta w głąb paszczy
  const back = (p: Vec): Vec => [p[0] * 0.84, p[1] * 0.86, p[2] * 0.6 - long * 0.3]
  const mid: Vec = [0, 0, -long * 0.3]
  s.as({gloss: 0.8, season: 'czysty'}, q => {
    const rim = [
      ...Array.from({length: M + 1}, (_, j) => back(at(1, 1, j / M))),
      ...Array.from({length: M}, (_, j) => back(at(-1, 1, (M - 1 - j) / M)))
    ]
    for (let i = 0; i < rim.length - 1; i++)
      q.tri(mid, rim[i]!, rim[i + 1]!, i % 2 ? '#8c7763' : '#9a846d', (hash(i, seed) & 3) > 0 ? 1 : 0.5)
    for (const i of [2, 4, 6, 8]) stick(q, [mid[0], mid[1], mid[2] + 0.015], [rim[i]![0], rim[i]![1], rim[i]![2] + 0.015], 0.014, '#5b4636')
  })
  return s
}

/** Skorupki nad zatoką */
export const opera = variants(2, v => {
  const s = new Shape()
  const [granite, light] = ['#c79d86', '#d8b29c']
  water(s, q => field(q, rect(6.96, 6.96), 0.022, '#2b87ad'))
  // Cypel, kamienne nabrzeże i cokół ze schodami
  const quay: Pt[] = [
    [-3.38, -0.2],
    [-3, 1.7],
    [-1.2, 2.75],
    [1.6, 2.95],
    [3, 2.1],
    [3.38, 0.2],
    [3.1, -2.2],
    [1.4, -3.3],
    [-2.9, -3.38],
    [-3.4, -2.6]
  ]
  s.prism(quay, 0, 0.2, '#9f8a78', {top: '#d2c0ac'})
  // Skorupki stoją bokiem do nabrzeża: z tej strony wygląda to jak flota pod żaglami
  const hall = new Shape()
  hall.prism(
    [
      [-2.15, 1.75],
      [-1.1, 2.4],
      [1.3, 2.4],
      [2.25, 1.65],
      [2.3, -2.1],
      [-2.3, -2.1]
    ],
    0.2,
    0.32,
    granite,
    {top: light}
  )
  for (let i = 0; i < 6; i++) hall.box(0, 0.2, -2.14 - i * 0.09, 3.6, 0.32 - i * 0.053, 0.1, shade(light, 0.98 + (i % 2) * 0.04))
  for (const [a, b, c, e] of [
    [-2.15, 1.75, -1.1, 2.4],
    [-1.1, 2.4, 1.3, 2.4],
    [1.3, 2.4, 2.25, 1.65]
  ] as const) {
    const turn = Math.atan2(-(e - b), c - a)
    const w = wall((a + c) / 2, (b + e) / 2, turn, 0.2)
    const l = Math.hypot(c - a, e - b)
    hall.as({season: 'czysty', gloss: 0.6}, q => plate(q, w, 0, 0.1, l * 0.86, 0.12, '#6b4a3a', 0.01, 1))
  }
  const y = 0.52
  const row = (x: number, turn: number, k: number, seed: number): void => {
    const all = new Shape()
    all.add(shellOf(1.35, 1.35, 0.85, 0.55, seed), 0, 0, 1.3)
    all.add(shellOf(1.75, 2.25, 1.15, 0.72, seed + 1), 0, 0, 0.42)
    all.add(shellOf(1.95, 3.15, 1.3, 0.85, seed + 2), 0, 0, -0.62)
    all.add(shellOf(1.6, 1.6, 0.8, 0.5, seed + 3), 0, 0, -1.15, Math.PI)
    hall.add(all, x, y, -0.05, turn, k)
  }
  row(-1.02, -0.1, 1, 3)
  row(1.08, 0.1, 0.86, 9)
  s.add(hall, -0.1, 0, -0.1, 0.95)
  // Restauracja w dwóch najmniejszych skorupkach: na deser są ostrygi
  s.box(-2.5, 0.2, 1.05, 1.1, 0.14, 0.75, granite, {top: light})
  s.add(shellOf(0.72, 0.8, 0.45, 0.3, 20), -2.3, 0.34, 1.05, 0.95 + 0.6)
  s.add(shellOf(0.62, 0.6, 0.35, 0.25, 21), -2.6, 0.34, 1.05, 0.95 + 0.6 + Math.PI)
  // Prom i żaglówki
  s.box(-2.55, 0.02, 2.85, 0.75, 0.13, 0.24, '#2f7a56', {taper: 1.12}).box(-2.55, 0.15, 2.85, 0.54, 0.1, 0.18, '#f2dc9a')
  s.as({gloss: 0.7, season: 'czysty'}, q => q.box(-2.55, 0.18, 2.85, 0.55, 0.04, 0.19, '#54809f', {glow: 1}))
  for (const [x, z, c] of [
    [2.75, 3.05, '#ffffff'],
    [3.15, 2.5, '#ffd9a0']
  ] as const) {
    s.box(x, 0.02, z, 0.32, 0.07, 0.13, '#ffffff', {taper: 1.2}).box(x - 0.03, 0.09, z, 0.016, 0.4, 0.016, '#6f4a2c')
    flap(
      s,
      [
        [x - 0.01, 0.13, z],
        [x + 0.17, 0.13, z + 0.02],
        [x - 0.01, 0.46, z]
      ],
      c
    )
  }
  // Mewa czeka na frytki
  s.box(1.6, 0.21, 2.6, 0.08, 0.05, 0.05, '#ffffff')
    .box(1.65, 0.25, 2.6, 0.04, 0.04, 0.035, '#ffffff')
    .box(1.68, 0.26, 2.6, 0.03, 0.012, 0.014, '#f0a03a')
  for (const [i, [x, z]] of (
    [
      [-3, -2.4],
      [2.85, -1.7],
      [2.3, -2.4],
      [1.2, -2.95],
      [-2.4, -3.05],
      [2.95, 1.55]
    ] as const
  ).entries())
    palm(s, x, z, 0.72 + (i % 3) * 0.1, i + v * 2, 0.2)
  tourists(
    s,
    [
      [-1.5, 2.3],
      [0.2, 2.6],
      [0.55, 2.7],
      [2.55, 1.95],
      [-1.9, -3],
      [-3, -1.6]
    ],
    420 + v,
    0.21
  )
  for (const [x, z] of [
    [-1.6, 2.2],
    [-0.5, 2.55],
    [0.9, 2.65],
    [2.4, 2.2]
  ] as const)
    spotlight(s, x, z, 0.2)
  shine(s, 0, 1.2, 3, '#ffeeda', 1)
  return shine(s, 0, -1.4, 2.6, '#ffeeda', 0.8)
})

/** Kamienna głowa z charakterem; `hat` to czerwony kok */
function moaiOf(h: number, seed: number, hat: boolean): Shape {
  const s = new Shape()
  const tones = [
    ['#8f887c', '#847d72', '#989184'],
    ['#857c6d', '#7a7264', '#8f8676']
  ][seed % 2]!
  const levels: [number, number, number, number][] = [
    [0, 0.36, 0.27, 0],
    [0.18, 0.4, 0.29, 0],
    [0.36, 0.38, 0.26, 0],
    [0.42, 0.28, 0.22, 0],
    [0.46, 0.27, 0.25, 0.02],
    [0.52, 0.31, 0.3, 0.035],
    [0.6, 0.31, 0.27, 0.02],
    [0.7, 0.29, 0.25, 0.01],
    [0.8, 0.31, 0.27, 0.02],
    [0.84, 0.33, 0.3, 0.03],
    [0.88, 0.31, 0.25, 0],
    [1, 0.26, 0.2, -0.02]
  ]
  loft(
    s,
    levels.map(([y, w, d, z]): Level => ({y: y * h, p: cut(w * h, d * h, 0.05 * h, 0, z * h)})),
    (k, i) => tones[(k + i) % 3]!,
    tones[0]!
  )
  const f = (z: number): ReturnType<typeof wall> => wall(0, z * h, 0)
  // Nos długi jak kolejka po bilety
  s.box(0, h * 0.6, h * 0.17, h * 0.1, h * 0.23, h * 0.12, tones[2]!, {taper: 0.62, bottom: true})
  slab(s, f(0.155), 0, h * 0.525, h * 0.17, h * 0.022, h * 0.035, tones[1]!)
  slab(s, f(0.155), 0, h * 0.555, h * 0.16, h * 0.02, h * 0.035, tones[2]!)
  for (const m of [-1, 1]) {
    plate(s, f(0.137), m * h * 0.09, h * 0.735, h * 0.085, h * 0.065, '#3d382f', 0.006)
    s.box(m * h * 0.165, h * 0.58, -h * 0.01, h * 0.035, h * 0.25, h * 0.08, tones[1]!, {bottom: true})
    // Ręce splecione na brzuchu
    beam(s, [m * h * 0.2, h * 0.34, h * 0.03], [m * h * 0.17, h * 0.1, h * 0.12], h * 0.06, h * 0.06, tones[2]!)
    beam(s, [m * h * 0.17, h * 0.1, h * 0.12], [m * h * 0.03, h * 0.07, h * 0.155], h * 0.05, h * 0.05, tones[2]!, {caps: true})
  }
  if (hat)
    s.cylinder(0, h, -h * 0.01, h * 0.17, h * 0.13, '#a8503a', {sides: 9, r2: h * 0.15}).cylinder(
      0,
      h * 1.13,
      -h * 0.01,
      h * 0.08,
      h * 0.05,
      '#a8503a',
      {sides: 8}
    )
  return s
}

export const moai = variants(2, v => {
  const s = new Shape()
  lawn(s, 0, 0, 2.94, 2.94, '#94b457')
  // Kamienna platforma ahu
  cliff(s, rect(2.75, 0.85, 0, -0.45), 0, 0.26, 3, ['#8b8478', '#7f786d', '#969083'], {jag: 0.05, layer: 0.13, step: 0.32, top: '#a39c8f'})
  loft(
    s,
    [
      {y: 0, p: rect(2.6, 0.5, 0, 0.18)},
      {y: 0.16, p: rect(2.6, 0.02, 0, -0.02)}
    ],
    '#a39c8f'
  )
  flood(
    s,
    q => {
      for (const [i, [x, h]] of (
        [
          [-1.02, 1.12],
          [-0.5, 1.28],
          [0.04, 1.18],
          [0.56, 1.36],
          [1.06, 1.05]
        ] as const
      ).entries())
        q.add(moaiOf(h, i + v, i === 3 || (v === 1 && i === 1)), x, 0.24, -0.45 + (i % 2) * 0.04, (i - 2) * 0.05)
      // Ten się położył i nikt nie ma dźwigu
      const lazy = turned(moaiOf(0.85, 1, false), -Math.PI / 2 + 0.12, 0, 0)
      q.add(lazy, -0.62, 0.13, 1.12, 0.9)
    },
    0.11
  )
  // Koszyczek z pisankami
  const [bx, bz] = [0.75, 0.75]
  s.cylinder(bx, 0, bz, 0.17, 0.16, '#b98a4e', {sides: 9, r2: 0.22, top: '#8fbf55'})
  s.tube(
    Array.from({length: 7}, (_, i): Vec => [bx + Math.cos((i / 6) * Math.PI) * 0.21, 0.15 + Math.sin((i / 6) * Math.PI) * 0.26, bz]),
    0.018,
    '#a8753f',
    {sides: 4}
  )
  for (const [i, [x, z, y]] of (
    [
      [0.7, 0.7, 0.2],
      [0.82, 0.72, 0.2],
      [0.76, 0.83, 0.2],
      [0.25, 1.05, 0.05],
      [1.2, 1.2, 0.05],
      [-0.15, 0.62, 0.05]
    ] as const
  ).entries())
    s.ico(x, y, z, 0.062, [['#e0566a', '#f2c72e', '#4aa3c4', '#8a6ac0', '#5fae5a', '#f08a3a'][(i + v) % 6]!, '#ffffff'], {
      squash: 1.3,
      seed: i
    })
  // Królik wielkanocny udaje głaz
  s.ico(0.2, 0.09, 1.3, 0.1, '#e9e2d6', {squash: 0.9}).ico(0.28, 0.2, 1.33, 0.065, '#e9e2d6')
  for (const m of [-1, 1]) s.box(0.27, 0.24, 1.33 + m * 0.03, 0.03, 0.14, 0.025, '#e9e2d6', {taper: 0.7})
  for (const [x, z, r] of [
    [-1.3, 0.55, 0.09],
    [1.3, 0.3, 0.07],
    [-0.35, 1.3, 0.06]
  ] as const)
    s.ico(x, r * 0.3, z, r, ['#8b8478', '#7f786d'], {jag: 0.2, flat: 0.4, seed: 3})
  palm(s, 1.25, -1.15, 1.15, 5 + v)
  tourists(
    s,
    [
      [-0.45, 0.8],
      [1.25, 0.8]
    ],
    430 + v
  )
  spotlight(s, -0.75, 0.42)
  spotlight(s, 0.3, 0.42)
  return shine(s, 0, 0.35, 1.7, '#ffd2a0', 1)
})

/** Pieróg na talerzu, widelec wbity na sztorc */
export const pierog = variants(2, v => {
  const s = new Shape()
  paving(s, 0, 0, 3.94, 3.94, 0.66, '#d2c4ac')
  // Talerz w granatowe kropki, jak od babci
  s.as({gloss: 0.5}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [1.1, 0],
        [1.2, 0.08],
        [1.55, 0.13],
        [1.86, 0.3],
        [1.88, 0.33],
        [1.8, 0.33],
        [1.5, 0.2],
        [1.2, 0.15],
        [0, 0.15]
      ],
      ['#dfe3ea', '#e9ecf0', '#f4f5f6', '#2f4f9a', '#2f4f9a', '#fbfbfa', '#f4f5f6', '#fbfbfa'],
      28
    )
  )
  for (let i = 0; i < 28; i++) {
    const [x, z] = ngon(28, 1.66, Math.PI / 28)[i]!
    s.cylinder(x, 0.262, z, 0.045, 0.012, i % 2 ? '#2f4f9a' : '#d2453a', {sides: 6})
  }
  const [R, z0, base] = [1.56, -0.78, 0.15]
  const [nu, nv] = [26, 13]
  const depth = (a: number): number => Math.sqrt(Math.max(0, 1 - a * a)) * R * 0.98
  const point = (i: number, j: number): Vec => {
    const a = (i / nu) * 2 - 1
    const t = j / nv
    const fat = (1 - a * a) ** 0.55
    // Farsz wypycha środek, a brzeg jest sklejony palcami w falbankę
    const rim = 0.76
    const wave = i % 2 ? 0.055 : -0.02
    const y =
      t < rim
        ? 1.12 * fat * Math.sin(Math.PI * Math.min(1, (t / rim) * 0.92 + 0.02)) ** 0.62
        : 0.17 * Math.min(1, fat * 2) + wave * Math.min(1, (t - rim) * 10) * Math.min(1, fat * 3)
    return [a * R, base + Math.max(0, y), z0 + t * depth(a) * (t > 0.95 ? 1 + (i % 2) * 0.04 : 1)]
  }
  // Pieróg ze wszystkim, co na nim stoi, kłania się w całości; talerz zostaje na stole
  const danie = new Shape()
  flood(
    danie,
    q => {
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const h = hash(i, j, 5 + v)
          const golden = j > 2 && j < 8 && h % 5 === 0
          q.quad(
            point(i, j + 1),
            point(i + 1, j + 1),
            point(i + 1, j),
            point(i, j),
            golden ? '#d9a95c' : ['#efd59c', '#ebcf92', '#f3dcaa'][h % 3]!
          )
        }
      // Spód zagięcia i krawędź falbanki
      for (let i = 0; i < nu; i++) {
        const [a, b] = [point(i, nv), point(i + 1, nv)]
        q.quad([a[0], base, a[2]], [b[0], base, b[2]], b, a, '#dcbf83')
      }
    },
    0.08
  )
  // Stopione masło, skwarki i szczypiorek
  s.as({gloss: 0.8}, q => {
    q.prism(
      ngon(14, 0.62, 0.2, -0.75, 0.75, 0.42).map(([x, z], i): Pt => [x + (i % 3) * 0.05, z]),
      0.15,
      0.02,
      '#f2c94a'
    )
    q.prism(ngon(12, 0.4, 0.5, 0.95, 0.62, 0.34), 0.15, 0.02, '#f2c94a')
  })
  for (let i = 0; i < 26; i++) {
    const h = hash(i, 91 + v)
    const [a, t] = [((h & 255) / 255) * 1.5 - 0.75, 0.12 + (((h >>> 8) & 255) / 255) * 0.52]
    const u = Math.round(((a + 1) / 2) * nu)
    const p = point(u, Math.round(t * nv))
    if (i % 3) danie.ico(p[0], p[1] + 0.02, p[2], 0.055 + (h % 3) * 0.012, ['#a8502f', '#c4663a', '#8a3f26'], {jag: 0.22, seed: i})
    else danie.box(p[0], p[1] + 0.01, p[2], 0.13, 0.03, 0.035, '#6fa53c')
  }
  // Widelec większy od rusztowania, z którego go wbijano
  const at = (t: number, side = 0): Vec => [0.62 + t * 0.62 + side, 0.75 + t * 2.75, -0.35 - t * 0.32]
  danie.as({gloss: 0.9}, q => {
    for (const e of [-0.15, -0.05, 0.05, 0.15]) beam(q, at(0, e), at(0.26, e), 0.045, 0.045, '#dfe5ea')
    beam(q, at(0.25), at(0.36), 0.38, 0.06, '#dfe5ea', {tip: 0.6, caps: true})
    beam(q, at(0.35), at(0.55), 0.14, 0.05, '#cfd6dc')
    beam(q, at(0.54), at(0.96), 0.12, 0.055, '#dfe5ea', {tip: 1.7, caps: true})
    q.ico(...at(0.97), 0.13, '#dfe5ea', {squash: 0.9})
  })
  // Drabina na szczyt i tablica rekordu
  for (const m of [-0.09, 0.09]) stick(danie, [-1.05 + m, 0.15, 0.82], [-0.55 + m, 0.95, 0.15], 0.018, '#a8753f')
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.6) / 7.4
    stick(danie, [-1.14 + t * 0.5, 0.15 + t * 0.8, 0.82 - t * 0.67], [-0.96 + t * 0.5, 0.15 + t * 0.8, 0.82 - t * 0.67], 0.013, '#c98a4b')
  }
  const board = wall(-1.35, 1.72, 0.2)
  for (const m of [-1, 1]) s.box(-1.35 + m * 0.36, 0, 1.7 - m * 0.07, 0.03, 0.34, 0.03, '#6f4a2c')
  slab(s, board, 0, 0.27, 1.16, 0.28, 0.03, '#b8392f')
  lit(s, q => letters(q, board, v ? 'NIE DOTYKAĆ' : 'REKORD 2 T', 0, 0.41, 0.115, '#fff3d0', {out: 0.036}), 0.5)
  tourists(
    s,
    [
      [1.72, 1.7],
      [1.35, 1.8],
      [-1.75, -1.75],
      [0.1, 1.84]
    ],
    440 + v
  )
  // Kucharz stoi na samej górze i pilnuje farszu
  tourists(danie, [[-0.35, -0.2]], 441, 1.22)
  danie.cylinder(-0.35, 1.54, -0.2, 0.05, 0.1, '#ffffff', {sides: 7, r2: 0.075})
  const przod = 0.55
  spin(s, {shape: new Shape().add(danie, 0, -base, -przod), x: 0, y: base, z: przod, axis: 'y', spins: 0, chwieje: true})
  return shine(s, 0, 0.4, 2.4, '#ffd9a0', 1.1)
})

/** Siedem donic jedna na drugiej, każda przechylona w inną stronę */
export const donice = variants(2, v => {
  const s = new Shape()
  paving(s, 0, 0, 2.94, 2.94, 0.58, '#cfc3ad')
  const clay = ['#c96f47', '#d27c52', '#bd6440', '#4f8a9a', '#d08455', '#c4694a', '#e0b04a']
  const blooms = ['#e0566a', '#f2c72e', '#f7f3ea', '#b06ac0', '#f08a3a', '#ef8fb0']
  let y = 0
  let [x, z] = [0, 0]
  for (let k = 0; k < 7; k++) {
    const r = 0.98 - k * 0.095
    const h = 0.98 - k * 0.055
    const [tx, tz] = k ? [Math.sin(k * 2.2 + v) * 0.1, Math.cos(k * 1.7) * 0.09] : [0, 0]
    const pot = new Shape()
    const c = clay[(k + v * 2) % 7]!
    pot.lathe(
      0,
      0,
      0,
      [
        [r * 0.66, 0],
        [r * 0.9, h * 0.76],
        [r * 1.06, h * 0.76],
        [r * 1.08, h],
        [r * 0.94, h],
        [r * 0.92, h * 0.88],
        [0, h * 0.9]
      ],
      [c, shade(c, 0.86), shade(c, 1.07), shade(c, 1.12), shade(c, 0.7), '#6b4c33'],
      18
    )
    // Szlaczek na brzuchu
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const w = wall(Math.sin(a) * r * 0.775, Math.cos(a) * r * 0.775, a)
      const rr = r * 0.07
      if (k % 2)
        pot.quad(
          [w.x - w.rx * rr, h * 0.4, w.z - w.rz * rr],
          [w.x, h * 0.4 - rr, w.z],
          [w.x + w.rx * rr, h * 0.4, w.z + w.rz * rr],
          [w.x, h * 0.4 + rr, w.z],
          '#f3e6c8'
        )
    }
    const leaf = [
      ['#5c983f', '#6fa53c', '#4f8a3a'],
      ['#4f8a5a', '#5f9a68', '#417a4c'],
      ['#7fa83f', '#8fb84c', '#6f9836']
    ][k % 3]!
    const m = 10 - (k >> 1)
    for (let i = 0; i < m; i++) {
      const a = (i / m) * Math.PI * 2 + k
      const rr = r * 0.98
      bush(pot, Math.cos(a) * rr, Math.sin(a) * rr, r * 0.24, i + k * 11 + v, leaf, h * 0.86)
      // Pnącza zwisają przez krawędź
      if (i % 2)
        pot.as({season: 'lisc', sway: 0.12}, q =>
          q.ico(Math.cos(a) * r * 1.13, h * 0.72, Math.sin(a) * r * 1.13, r * 0.14, leaf, {squash: 1.5, jag: 0.2, seed: i})
        )
      const flower = blooms[(k + i) % 6]!
      for (const e of [-1, 1])
        pot.as({season: 'kwiat'}, q =>
          q.ico(Math.cos(a + e * 0.16) * r * 1.13, h * 1.06, Math.sin(a + e * 0.16) * r * 1.13, r * 0.062, flower)
        )
    }
    s.add(turned(pot, tz * 0.7, 0, -tx * 0.7), x + tx, y, z + tz)
    x += tx
    z += tz
    y += h * 0.86
  }
  // Na szczycie słonecznik i kaktus: obaj uważają, że to ich taras
  s.tube(
    [
      [x, y, z],
      [x + 0.05, y + 0.5, z + 0.02],
      [x + 0.02, y + 0.92, z + 0.08]
    ],
    0.035,
    '#6f9836',
    {sides: 5}
  )
  const sun: Vec = [x + 0.02, y + 0.98, z + 0.13]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const p = (r: number, t: number): Vec => [sun[0] + Math.cos(t) * r, sun[1] + Math.sin(t) * r, sun[2]]
    flap(s, [p(0.09, a - 0.2), p(0.25, a), p(0.09, a + 0.2)], '#f2c21a', '#d9a514')
  }
  s.barrel(sun[0], sun[1], sun[2], 0.1, 0.05, '#6b4526', {along: 'z', sides: 10})
  s.as({season: 'igly'}, q => {
    q.cylinder(x - 0.2, y, z + 0.1, 0.075, 0.42, '#4f8a5a', {sides: 7, r2: 0.06})
    q.tube(
      [
        [x - 0.2, y + 0.2, z + 0.1],
        [x - 0.33, y + 0.22, z + 0.1],
        [x - 0.33, y + 0.36, z + 0.1]
      ],
      0.04,
      '#4f8a5a',
      {sides: 6}
    )
  })
  // Konewka większa od ogrodnika
  const can = new Shape()
  can.cylinder(0, 0, 0, 0.24, 0.36, '#3f8f6a', {sides: 12, r2: 0.22, top: '#2f6f52'})
  beam(can, [0.2, 0.1, 0], [0.56, 0.44, 0], 0.07, 0.07, '#3f8f6a')
  can.lathe(
    0.56,
    0.41,
    0,
    [
      [0.04, 0],
      [0.11, 0.07],
      [0, 0.08]
    ],
    '#57a883',
    8
  )
  can.tube(
    [
      [-0.2, 0.32, 0],
      [-0.38, 0.36, 0],
      [-0.36, 0.1, 0],
      [-0.22, 0.08, 0]
    ],
    0.022,
    '#2f6f52',
    {sides: 5}
  )
  s.add(can, -0.98, 0.012, 1.12, 0.45)
  s.box(1.15, 0, 1.1, 0.34, 0.04, 0.24, '#8a5a33').ico(1.12, 0.06, 1.1, 0.09, '#6b4c33', {jag: 0.2, squash: 0.6})
  tourists(
    s,
    [
      [1.2, 0.75],
      [-0.35, 1.32]
    ],
    450 + v
  )
  for (const m of [-1, 1]) spotlight(s, m * 1.25, -0.9 + m * 0.2)
  shine(s, 0, 0.7, 2, '#ffe0b0', 0.9)
  return s
})

/** Płat materiału wycięty z obrysu (x, y) i postawiony w pionie */
const cloth = (p: readonly Pt[], z: number, thick: number, color: string): Shape =>
  turned(
    new Shape().prism(
      p.map(([x, y]): Pt => [x, -y]),
      z,
      thick,
      color,
      {bottom: true}
    ),
    Math.PI / 2
  )

/** Sznur na wysokości trzeciego piętra; pod gaciami olbrzyma mieści się skład z węglem */
export const pranie = variants(2, v => {
  const s = new Shape()
  const wood = '#9a6b3d'
  const line = (x: number): number => 3.02 - 0.32 * (1 - (x / 3) ** 2)
  for (const m of [-1, 1]) {
    lawn(s, m * 3, 0, 0.96, 0.96)
    s.box(m * 3, 0, 0, 0.36, 0.1, 0.36, '#a59c8d')
    beam(s, [m * 3.04, 0, 0], [m * 3, 3.25, 0], 0.17, 0.17, wood)
    beam(s, [m * 3, 3.12, -0.42], [m * 3, 3.12, 0.42], 0.1, 0.1, shade(wood, 1.1), {caps: true})
    for (const e of [-1, 1]) stick(s, [m * 3.01, 2.72, 0], [m * 3, 3.1, e * 0.32], 0.03, wood)
    s.lathe(
      m * 3,
      3.24,
      0,
      [
        [0.13, 0],
        [0.1, 0.05],
        [0, 0.09]
      ],
      '#6f4a2c',
      7
    )
    for (const e of [-1, 1]) stick(s, [m * 3.03, 1.9, e * 0.08], [m * 3.3, 0.02, e * 0.4], 0.014, '#c9bfa8')
    bush(s, m * 3.3, -0.3, 0.12, 4 + m)
  }
  for (const z of [0, -0.34])
    s.tube(
      Array.from({length: 13}, (_, i): Vec => [-3 + i * 0.5, line(-3 + i * 0.5) + 0.1, z]),
      0.018,
      '#efe6d2',
      {sides: 4}
    )
  const peg = (x: number, z: number): void => {
    s.box(x, line(x) + 0.02, z, 0.05, 0.16, 0.07, '#e0b46a', {bottom: true})
  }
  const hang = (x: number, z: number, make: (q: Shape, top: number) => void): void => {
    s.as({season: 'czysty', sway: 0.12}, q => make(q, line(x) + 0.08))
  }
  // Gacie w serduszka
  hang(-1.9, 0, (q, y) => {
    const x = -1.9
    q.add(
      cloth(
        [
          [x - 0.5, y - 1.02],
          [x - 0.08, y - 1.02],
          [x, y - 0.55],
          [x + 0.08, y - 1.02],
          [x + 0.5, y - 1.02],
          [x + 0.42, y],
          [x - 0.42, y]
        ],
        -0.04,
        0.08,
        '#fbf6ee'
      )
    )
    q.add(
      cloth(
        [
          [x - 0.43, y - 0.12],
          [x + 0.43, y - 0.12],
          [x + 0.42, y + 0.005],
          [x - 0.42, y + 0.005]
        ],
        -0.05,
        0.1,
        '#e0566a'
      )
    )
    for (const [a, b] of [
      [-0.24, -0.35],
      [0.2, -0.32],
      [-0.29, -0.76],
      [0.29, -0.78],
      [0.02, -0.4]
    ] as const)
      for (const e of [1, -1])
        flap(
          q,
          [
            [x + a, y + b - 0.09, e * 0.048],
            [x + a + 0.08, y + b + 0.02, e * 0.048],
            [x + a + 0.04, y + b + 0.06, e * 0.048],
            [x + a, y + b + 0.02, e * 0.048],
            [x + a - 0.04, y + b + 0.06, e * 0.048],
            [x + a - 0.08, y + b + 0.02, e * 0.048]
          ],
          '#d2354a'
        )
  })
  // Skarpeta w paski, sztuk jeden
  hang(-0.62, 0, (q, y) => {
    const x = -0.62
    for (let i = 0; i < 6; i++)
      q.add(
        cloth(
          [
            [x - 0.17, y - (i + 1) * 0.145],
            [x + 0.17, y - (i + 1) * 0.145],
            [x + 0.17, y - i * 0.145],
            [x - 0.17, y - i * 0.145]
          ],
          -0.06,
          0.12,
          i % 2 ? '#fbf6ee' : ['#3f7fb5', '#5f9a5a'][v]!
        )
      )
    q.add(
      cloth(
        [
          [x - 0.17, y - 1.2],
          [x + 0.42, y - 1.24],
          [x + 0.52, y - 1.12],
          [x + 0.42, y - 0.97],
          [x + 0.17, y - 0.87],
          [x - 0.17, y - 0.87]
        ],
        -0.06,
        0.12,
        ['#3f7fb5', '#5f9a5a'][v]!
      )
    )
    // Dziura na duży palec i jego widok
    for (const e of [1, -1])
      q.add(
        cloth(
          ngon(8, 0.075, 0, x + 0.4, -(y - 1.11)).map(([a, b]): Pt => [a, -b]),
          e > 0 ? 0.06 : -0.075,
          0.015,
          '#2b2a30'
        )
      )
  })
  // Podkoszulek, w którym byłoby ciepło całej wsi
  hang(0.72, 0, (q, y) => {
    const x = 0.72
    q.add(
      cloth(
        [
          [x - 0.46, y - 1.24],
          [x + 0.46, y - 1.24],
          [x + 0.42, y - 0.42],
          [x + 0.72, y - 0.5],
          [x + 0.78, y - 0.22],
          [x + 0.32, y + 0.01],
          [x + 0.13, y - 0.1],
          [x - 0.13, y - 0.1],
          [x - 0.32, y + 0.01],
          [x - 0.78, y - 0.22],
          [x - 0.72, y - 0.5],
          [x - 0.42, y - 0.42]
        ],
        -0.05,
        0.1,
        ['#e3b23c', '#d2654a'][v]!
      )
    )
    for (const w of [wall(x, 0.05, 0, y), wall(x, -0.05, Math.PI, y)])
      letters(q, w, 'XXXXL', 0, -0.62, 0.2, '#fbf6ee', {out: 0.008, bold: 1.6})
  })
  // Ręcznik w kratkę
  hang(2.05, 0, (q, y) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++)
        q.add(
          cloth(
            [
              [1.72 + i * 0.165, y - (j + 1) * 0.18],
              [1.885 + i * 0.165, y - (j + 1) * 0.18],
              [1.885 + i * 0.165, y - j * 0.18],
              [1.72 + i * 0.165, y - j * 0.18]
            ],
            -0.025,
            0.05,
            (i + j) % 2 ? '#fbf6ee' : '#c0453a'
          )
        )
  })
  for (const x of [-2.25, -1.55, -0.75, -0.48, 0.42, 1.02, 1.78, 2.32]) peg(x, 0)
  // Na drugim sznurze suszy się czapka i para rękawic
  hang(-1.2, -0.34, (q, y) => {
    q.lathe(
      -1.2,
      y - 0.52,
      -0.34,
      [
        [0.26, 0],
        [0.27, 0.12],
        [0.2, 0.34],
        [0, 0.5]
      ],
      ['#e0566a', '#4f8a9a', '#4f8a9a'],
      10
    )
  })
  for (const x of [1.42, 2.62])
    hang(x, -0.34, (q, y) => {
      q.add(
        cloth(
          [
            [x - 0.12, y - 0.52],
            [x + 0.12, y - 0.52],
            [x + 0.14, y - 0.24],
            [x + 0.24, y - 0.32],
            [x + 0.27, y - 0.22],
            [x + 0.12, y - 0.08],
            [x + 0.1, y],
            [x - 0.1, y],
            [x - 0.14, y - 0.2]
          ],
          -0.38,
          0.08,
          '#8a6ac0'
        )
      )
    })
  // Wróble zawsze siadają na tym, co właśnie wyschło
  for (const [x, z] of [
    [-0.05, 0],
    [0.08, 0],
    [2.7, -0.34]
  ] as const)
    s.ico(x, line(x) + 0.16, z, 0.05, '#7a5a42').box(x + 0.05, line(x) + 0.16, z, 0.03, 0.015, 0.015, '#e0a03a')
  s.box(3.2, 0.012, 0.32, 0.26, 0.13, 0.2, '#c98a4b', {taper: 1.12, top: '#efe6d2'})
  tourists(s, [[-3.28, 0.3]], 460 + v)
  if (v) tree(s, -3.3, -0.3, 0.5, 3)
  patch(s, 3.2, 0.32, 0.34, 0.26, '#a59c8d', 1)
  lit(
    s,
    q => {
      for (let i = 1; i < 12; i++)
        q.box(-3 + i * 0.5 + 0.25, line(-3 + i * 0.5 + 0.25) + 0.2, 0, 0.05, 0.06, 0.05, i % 2 ? '#ffd9a0' : '#ffb0a0', {bottom: true})
    },
    0.95
  )
  s.tube(
    Array.from({length: 13}, (_, i): Vec => [-3 + i * 0.5, line(-3 + i * 0.5) + 0.26, 0]),
    0.008,
    '#3a3a40',
    {sides: 3}
  )
  return shine(shine(s, -2.6, 0, 1.6, '#ffd9a0', 0.7), 2.6, 0, 1.6, '#ffd9a0', 0.7)
})
