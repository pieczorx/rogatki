import {FLOOR} from '../../../../shared/skala.ts'
import {shade, type Vec} from '../../kit.ts'
import {
  awning,
  bench,
  dish,
  figure,
  glass,
  globe,
  helipad,
  letters,
  neon,
  nth,
  on,
  parked,
  paving,
  plate,
  shine,
  slab,
  tank,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick} from '../tools.ts'
import {
  attyka,
  bryla,
  drzewko,
  type Fasada,
  kepa,
  kolo,
  krag,
  maszt,
  obroc,
  odmiany,
  pietra,
  pionowy,
  type Plan,
  plyta,
  prostokat,
  sciety,
  skorupa,
  wejscie
} from './czesci.ts'
import {SZKLO, HOL, plac, przechodzien, pietrami, technika} from './plac.ts'

// Wieżowce na działce trzy na trzy i większej

/** Bliźnięta z mostkiem: czapki od mamy, pranie wspólne, a lewa wyższa o antenę i nie daje o tym zapomnieć */
export const blizniaki = odmiany(2, (s, v, random) => {
  plac(
    s,
    3,
    '#c2bfb8',
    [
      [-1.3, 1.3],
      [1.3, 1.3],
      [-0.5, 1.28],
      [0.5, 1.28]
    ],
    v
  )
  const szklo = nth(
    [
      ['#7f9fae', '#8fb0bf', '#71919f'],
      ['#b08f62', '#c09e70', '#9d7e55']
    ],
    v
  )
  const rama = nth(['#eef1f2', '#f0e2c0'], v)
  const z = -0.3
  pietra(s, prostokat(2.7, 1.5, 0, z), 0, 2, {...HOL, mur: '#3f4a56', zebro: rama, zebroCo: 2, zebroDeep: 0.04}, random, 0.5)
  attyka(s, prostokat(2.8, 1.6, 0, z), 1, rama, {h: 0.09, floor: '#8fae5a'})
  const n = 25
  const top = 1.01 + n * FLOOR
  for (const m of [-1, 1]) {
    const x = m * 0.86
    const plan = sciety(0.96, 1, 0.16, x, z)
    pietra(s, plan, 1.01, n, {mur: shade(szklo[2]!, 0.72), szklo, co: 0.235, okno: 0.86, wys: 0.72, lit: 0.55, pas: rama}, random)
    // Szalik i czapka: mama dziergała dla obu, tylko włóczki zabrakło na jeden kolor
    const wool = nth(['#c9483a', '#3f7fa8'], (m + 1) / 2 + v)
    for (const [k, y] of [17.2, 18, 18.8].entries()) plyta(s, sciety(1.02, 1.06, 0.17, x, z), 1.01 + y * FLOOR, 0.3, k === 1 ? rama : wool)
    const front = wall(x + m * 0.2, z + 0.53, 0, 1.01 + 14 * FLOOR)
    s.as({sway: 0.12}, q => {
      for (let i = 0; i < 6; i++) slab(q, front, 0, i * 0.23, 0.24, 0.23, 0.04, i % 2 ? rama : wool)
    })
    bryla(
      s,
      [1.08, 1.06, 0.94, 0.62, 0.24].map((w, i) => ({plan: sciety(w, w, w * 0.2, x, z), y: top + [0, 0.24, 0.62, 0.94, 1.08][i]!})),
      i => (i === 0 ? rama : i % 2 ? wool : shade(wool, 1.12))
    )
    s.ico(x, top + 1.2, z, 0.2, [rama, shade(rama, 0.94)], {jag: 0.2, seed: m + 4})
    maszt(s, x, top + 1.34, z, m < 0 ? 1.9 : 1.1, rama)
    for (let i = 0; i < 3; i++) kepa(s, x + (i - 1) * 0.36, 1.02, z + 0.66, 0.1, i + m)
  }
  // Mostek idzie pod górkę, bo piętra każda liczyła po swojemu
  const [from, to]: [Vec, Vec] = [
    [-0.42, 1 + 11 * FLOOR, z],
    [0.42, 1 + 12 * FLOOR, z]
  ]
  const up = (p: Vec, h: number, k = 0): Vec => [p[0], p[1] + h, p[2] + k]
  beam(s, from, to, 0.34, 0.07, rama)
  beam(s, up(from, 0.42), up(to, 0.42), 0.34, 0.05, rama)
  glass(s, q => {
    for (const k of [-0.14, 0.14]) beam(q, up(from, 0.2, k), up(to, 0.2, k), 0.012, 0.38, '#a9cdd8')
  })
  // Pranie wspólne, kłótnie o spinacze też
  for (const [r, y] of [4.1, 7.6].entries()) {
    const line = z + 0.3
    stick(s, [-0.4, y, line], [0.4, y, line], 0.007, '#d9d4c6')
    s.as({sway: 0.35, season: 'czysty'}, q => {
      for (let i = 0; i < 4; i++) {
        const [x, h, w] = [-0.27 + i * 0.18, 0.3 + ((i * 3 + r) % 3) * 0.09, 0.14]
        const c = nth(['#f7f3ea', '#c9574b', '#6f93b8', '#e3c055', '#8fae8a'], i * 2 + r + v)
        const [p, u]: [Vec, Vec] = [
          [x - w / 2, y - h, line],
          [x + w / 2, y - h, line]
        ]
        q.quad(p, u, up(u, h), up(p, h), c).quad(u, p, up(p, h), up(u, h), shade(c, 0.85))
      }
    })
  }
  wejscie(s, wall(0, z + 0.75, 0), '#33404e', {wide: 1.1, h: 0.54, deep: 0.3, napis: nth(['LEWY I PRAWY', 'JA I SZWAGIER'], v)})
  // Fontanna, taksówka i trzy osoby szukające właściwej wieży
  s.as({gloss: 0.9, season: 'czysty'}, q => plyta(q, kolo(12, 0.34, 0, 1.02, 0.2), 0, 0.05, '#46abd0'))
  s.lathe(
    0,
    0.04,
    1.02,
    [
      [0.05, 0],
      [0.02, 0.26],
      [0.09, 0.32],
      [0, 0.36]
    ],
    '#d9f0f7',
    6
  )
  for (const x of [-0.86, 0.86]) globe(s, x, 0.9, 0.48)
  parked(s, -0.95, 1.08, 0, 5, 0.95)
  parked(s, 0.98, 1.08, 0, 13, 0.95)
  for (const [i, x] of [-0.42, 0.4, 0.62].entries()) przechodzien(s, x, 0.86 + i * 0.05, i + v)
  shine(shine(s, -0.8, 0.8, 1.4, '#ffe0b0', 0.9), 0.8, 0.8, 1.4, '#ffe0b0', 0.9)
})

/** Wieżowiec na nogach: pod spodem przejedzie tramwaj, a teściowa z meblami nie */
export const nanogach = odmiany(2, (s, v, random) => {
  const mur = nth(['#efe9dc', '#c9563c'], v)
  const akcent = nth(['#e0653a', '#33404e'], v)
  for (const z of [-1, 1]) paving(s, 0, z, 2.99, 0.98, 0.4, '#bdb8ad', 0)
  const w = 2.5
  // Dwa rzędy nóg w kształcie V i po szklanym holu przy każdym
  const y0 = 1.26
  for (const m of [-1, 1]) {
    const z = m * 0.95
    for (const x of [-0.95, 0, 0.95]) for (const k of [-1, 1]) beam(s, [x, 0, z], [x + k * 0.24, y0, z], 0.12, 0.12, akcent)
    for (const x of [-0.48, 0.48]) {
      const plan = prostokat(0.6, 0.5, x, z)
      const y = pietra(s, plan, 0, 1, {...HOL, mur: '#3f4a56'}, random, 0.62)
      attyka(s, prostokat(0.68, 0.58, x, z), y, mur, {h: 0.06, floor: '#8fae5a'})
      s.box(x, y, z, 0.26, y0 - y, 0.26, '#8f8a84')
      kepa(s, x + 0.24, y + 0.02, z + m * 0.1, 0.08, Math.round(x * 4) + m)
    }
  }
  const plan = prostokat(w, 2.3)
  plyta(s, prostokat(w + 0.08, 2.38), y0, 0.09, akcent)
  // Spód świeci, żeby motorniczy widział, pod czym jedzie
  neon(
    s,
    q => {
      for (const x of [-0.9, -0.3, 0.3, 0.9])
        q.quad(
          [x - 0.12, y0 - 0.004, -0.06],
          [x + 0.12, y0 - 0.004, -0.06],
          [x + 0.12, y0 - 0.004, 0.06],
          [x - 0.12, y0 - 0.004, 0.06],
          '#ffe2b0'
        )
    },
    0.8
  )
  const f: Fasada = {mur, szklo: SZKLO, co: 0.25, okno: 0.6, wys: 0.6, lit: 0.6, pas: shade(mur, 0.88)}
  let y = pietra(s, plan, y0 + 0.09, 9, f, random)
  attyka(s, prostokat(w + 0.05, 2.35), y, mur, {h: 0.1, floor: '#8fae5a'})
  const up = prostokat(1.5, 1.2, -0.3, -0.35)
  for (const [x, z] of [
    [0.9, 0.5],
    [0.4, 0.8],
    [-0.4, 0.75],
    [0.95, -0.5],
    [-0.95, 0.7]
  ] as const)
    drzewko(s, x, z, 0.6, Math.round(x * 7 + z * 3) + 12, y)
  const roofTop = y
  y = pietra(s, up, y, 8, {...f, mur: akcent, pas: shade(akcent, 0.88)}, random)
  technika(s, up, y, 0.5, 0.4, -0.4, -0.5, akcent)
  maszt(s, 0.2, y, -0.7, 1.2)
  figure(s, 0.7, 0.9, 0.33, '#d3a549', {y: roofTop + 0.012})
  // Balkony w kolorze nóg
  for (const side of [0, 2] as const) {
    const q = wallOf(0, 0, w, 2.3, side, y0 + 0.09)
    for (let r = 1; r < 9; r += 2)
      for (const a of [-0.875, -0.125, 0.625]) slab(s, q, a + (r % 4 === 1 ? 0 : 0.25), r * FLOOR, 0.24, 0.15, 0.12, akcent)
  }
  wejscie(s, wall(0.48, 1.2, 0), akcent, {wide: 0.4, h: 0.48, deep: 0.2, hol: false, napis: nth(['NOGI', 'SZCZUDŁA'], v)})
  bench(s, -0.06, 1.3, 0)
  for (const x of [-1.32, 1.32]) drzewko(s, x, 1.3, 0.8, Math.round(x) + 9)
  przechodzien(s, -0.4, 1.36, v)
  przechodzien(s, 0.86, 1.34, v + 1)
})

/** Megablok 13: słońce widać w soboty, jeśli zapłacisz abonament */
export const megablok = odmiany(2, (s, v, random) => {
  plac(s, 3, '#6f6c76', [], v)
  const mur = nth(['#3a3a46', '#4a3f3a'], v)
  const [a, b, c] = nth(
    [
      ['#ff4fa8', '#4fe0ff', '#ffd24a'],
      ['#ff7a3a', '#6affb0', '#b58aff']
    ] as const,
    v
  )
  const z = -0.16
  let y = pietra(
    s,
    prostokat(2.6, 2.3, 0, z),
    0,
    2,
    {mur: shade(mur, 0.8), szklo: ['#ffb86a', '#ff8a5a', '#8fd0e0'], co: 0.33, okno: 0.76, wys: 0.7, lit: 1},
    random,
    0.5
  )
  plyta(s, prostokat(2.72, 2.42, 0, z), y, 0.1, shade(mur, 1.4))
  y += 0.1
  const f: Fasada = {mur, szklo: ['#5a7f9a', '#7a6a9a', '#4a8a92', '#a8845a'], co: 0.27, okno: 0.6, wys: 0.46, lit: 0.75}
  // Trzon z czterema wieżami w narożnikach
  const core = pietra(s, prostokat(1.7, 1.5, 0, z), y, 22, f, random)
  const corners: [number, number, number][] = [
    [-0.88, z + 0.72, 15],
    [0.88, z + 0.72, 18],
    [-0.88, z - 0.72, 20],
    [0.88, z - 0.72, 13]
  ]
  for (const [i, [x, pz, n]] of corners.entries()) {
    const top = pietra(s, prostokat(0.62, 0.62, x, pz), y, n, {...f, mur: shade(mur, i % 2 ? 1.25 : 1.1), co: 0.21}, random)
    attyka(s, prostokat(0.66, 0.66, x, pz), top, shade(mur, 1.5), {h: 0.1})
    // Na dachach dobudówki z blachy: tam jest najtaniej
    s.box(x - 0.1, top, pz, 0.26, 0.26, 0.3, nth(['#8a5a42', '#5a7a72', '#8a7a4a', '#6a5a7a'], i))
    s.box(x + 0.15, top, pz - 0.08, 0.2, 0.18, 0.22, nth(['#6a7a8a', '#9a6a4a'], i))
    s.as({season: 'czysty'}, q => plate(q, wall(x - 0.1, pz + 0.15, 0, top), 0, 0.08, 0.1, 0.1, '#ffcf8a', 0.006, 1))
    dish(s, x + 0.16, top + 0.32, pz + 0.12, 0.1)
  }
  attyka(s, prostokat(1.76, 1.56, 0, z), core, shade(mur, 1.5), {h: 0.14})
  // Rury, kable i wielkie 13
  for (const x of [-0.3, 0.32]) s.box(x, y, z + 0.77, 0.07, core - y - 1.4, 0.07, '#7a5a4a')
  for (const [r, x] of [
    [4, -0.3],
    [9, 0.32],
    [14, -0.3]
  ] as const)
    s.box(x, y + r * FLOOR, z + 0.78, 0.14, 0.14, 0.12, '#5a4a42', {bottom: true})
  const front = wall(0, z + 0.75, 0)
  slab(s, front, 0, core - 1.5, 1.1, 1.15, 0.06, '#1d1a26')
  neon(s, q => letters(q, front, '13', 0, core - 0.92, 0.8, a, {out: 0.07, bold: 1.5}))
  // Reklamy: zupa, sen w abonamencie i ryba, która pływa po ścianie
  pionowy(s, wallOf(0.88, z + 0.72, 0.62, 0.62, 0), 'ZUPA', -0.1, 3.4, 0.3, '#1d1a26', c)
  pionowy(s, wallOf(-0.88, z + 0.72, 0.62, 0.62, 0), 'SEN 9.99', 0.12, 2.2, 0.24, '#1d1a26', b)
  pionowy(s, wallOf(0.88, z - 0.72, 0.62, 0.62, 1), 'TLEN', 0, 2.6, 0.28, '#1d1a26', a)
  pionowy(s, wallOf(-0.88, z - 0.72, 0.62, 0.62, 3), 'POWIETRZE', 0, 2.2, 0.26, '#1d1a26', c)
  const fish = wallOf(-0.88, z + 0.72, 0.62, 0.62, 3)
  neon(
    s,
    q => {
      const e = {...fish, x: fish.x - 0.03}
      krag(q, e, 0, 4.4, 0.2, b, 0.01, 0, 9)
      krag(q, e, 0.12, 4.36, 0.15, b, 0.011, 0, 8)
      q.tri(on(e, 0.2, 4.36, 0.012), on(e, 0.36, 4.2, 0.012), on(e, 0.34, 4.54, 0.012), a)
      krag(q, e, -0.1, 4.46, 0.03, '#1d1a26', 0.014, 0, 6)
      // Krawędzie, po których widać blok w smogu
      for (const m of [-1, 1]) q.box(m * 0.86, y, z + 0.76, 0.03, core - y, 0.03, m > 0 ? a : b)
      for (const p of [
        [1.36, 0.94],
        [1.365, 0.5]
      ] as const)
        for (const m of [-1, 1]) q.box(m * p[0], p[1], z, 0.016, 0.03, 2.3, m > 0 ? b : c)
    },
    0.85
  )
  for (const [px, py] of [
    [-0.56, 3.5],
    [0.56, 5.2]
  ] as const) {
    s.box(px, y + py, z + 0.86, 0.5, 0.06, 0.34, '#5a5a66', {bottom: true})
    for (const m of [-0.2, 0, 0.2]) s.box(px + m, y + py + 0.06, z + 0.98, 0.02, 0.12, 0.02, '#8a8a96')
  }
  tank(s, -0.4, core + 0.01, z + 0.3, 0.2, 0.6, '#6a5a52')
  maszt(s, 0.3, core, z - 0.2, 1.9)
  maszt(s, 0, core, z - 0.4, 1.2)
  // Parter: stragany w deszczu, który ma tu etat
  const g = wallOf(0, z, 2.6, 2.3, 0)
  wejscie(s, g, '#1d1a26', {wide: 0.7, h: 0.56, deep: 0.26, napis: 'BLOK 13', litery: a})
  for (const [i, x] of [-0.95, -0.55, 0.55, 0.95].entries()) {
    awning(s, g, x, 0.5, 0.34, nth([a, b, c], i), '#26232e', 0.16, 4)
    neon(
      s,
      q =>
        q.lathe(
          x,
          0.34,
          z + 1.33,
          [
            [0.02, 0],
            [0.04, 0.04],
            [0.02, 0.09]
          ],
          nth([c, a, b], i),
          6
        ),
      0.8
    )
    przechodzien(s, x + 0.08, 1.22 + (i % 2) * 0.12, i)
  }
  parked(s, 0.2, 1.34, 0, 13, 0.95)
  shine(shine(shine(s, 0, 1.2, 1.8, a, 0.9), -1.1, 1.2, 1.2, b, 0.8), 1.2, 0.6, 1.2, c, 0.7)
})

/** Spirala: ogród wchodzi po ścianie na sam szczyt, ogrodnik schodzi w listopadzie */
export const spirala = odmiany(2, (s, v, random) => {
  plac(
    s,
    3,
    '#c6c2b6',
    [
      [-1.3, 1.3],
      [1.3, 1.3],
      [1.32, -1.32],
      [-1.32, -1.3]
    ],
    v
  )
  const szklo = nth(
    [
      ['#7fb0b8', '#8fc0c8', '#70a0a8'],
      ['#7f95ae', '#8fa5be', '#70869e']
    ],
    v
  )
  const rama = nth(['#f1ede2', '#d9b98a'], v)
  const z = -0.18
  const n = 27
  const r = (t: number): number => 1 - t * 0.42
  const plan = (t: number): Plan => sciety(1.9 * r(t), 1.7 * r(t), 0.36 * r(t), 0, z)
  pietra(s, plan(0), 0, 1, {...HOL, mur: '#3f4a56', zebro: rama, zebroDeep: 0.03}, random, 0.64)
  const y0 = 0.64
  skorupa(s, pietrami(y0, n, plan), {szklo, pas: rama, wys: 0.76, co: 0.27, lit: 0.55}, random)
  // Taras okręca wieżę cztery razy; na każdym kroku coś zielonego
  const steps = 48
  const H = n * FLOOR
  const point = (i: number, out: number): Vec => {
    const t = i / steps
    const turn = t * 4 * 8
    const side = Math.floor(turn) % 8
    const u = turn - Math.floor(turn)
    const p = plan(t)
    const [a, b] = [p[side]!, p[(side + 1) % 8]!]
    const [x, pz] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    const l = Math.hypot(x, pz - z)
    return [x + (x / l) * out, y0 + 0.2 + t * (H - 0.5), pz + ((pz - z) / l) * out]
  }
  for (let i = 0; i < steps; i++) {
    const [A, B, C, D] = [point(i, -0.03), point(i, 0.2), point(i + 1, 0.2), point(i + 1, -0.03)]
    s.quad(A, B, C, D, '#7fa648').quad(
      [D[0], D[1] - 0.06, D[2]],
      [C[0], C[1] - 0.06, C[2]],
      [B[0], B[1] - 0.06, B[2]],
      [A[0], A[1] - 0.06, A[2]],
      shade(rama, 0.7)
    )
    s.quad([B[0], B[1] - 0.06, B[2]], [C[0], C[1] - 0.06, C[2]], [C[0], C[1] + 0.07, C[2]], [B[0], B[1] + 0.07, B[2]], rama)
    const [mx, my, mz] = point(i + 0.5, 0.1)
    if (i % 3 === 0) drzewko(s, mx, mz, 0.34 + (i % 4) * 0.03, i, my - 0.02)
    else if (i % 3 === 1) kepa(s, mx, my - 0.02, mz, 0.09, i)
  }
  const top = y0 + H
  attyka(s, plan(1), top, rama, {h: 0.12, floor: '#7fa648'})
  drzewko(s, 0.1, z, 0.95, 3, top)
  drzewko(s, -0.24, z + 0.16, 0.6, 5, top)
  maszt(s, 0.3, top, z - 0.26, 1.3, rama)
  wejscie(s, wall(0, z + 0.85, 0), '#6f5a42', {wide: 0.9, h: 0.54, deep: 0.3, napis: nth(['SPIRALA', 'ŚLIMAK'], v), litery: '#c8f08a'})
  for (const x of [-0.7, 0.7]) {
    globe(s, x, 1.02, 0.48)
    bench(s, x, 1.24, 0)
  }
  parked(s, 0, 1.33, 0, 12, 0.95)
  przechodzien(s, 0.3, 1.06, v)
  przechodzien(s, -0.36, 1.12, v + 2)
})

/** Wieżowiec-brama: przez środek jeździ pociąg, a przez salon przeciąg */
export const brama = odmiany(2, (s, v, random) => {
  const mur = nth(['#e9e4d8', '#4a5663'], v)
  const akcent = nth(['#c9a03a', '#e0653a'], v)
  const f: Fasada = {mur, szklo: SZKLO, co: 0.29, okno: 0.68, wys: 0.64, lit: 0.6, pas: shade(mur, 0.88)}
  const n = 17
  let y = 0
  for (const m of [-1, 1]) {
    const x = m * 1.49
    paving(s, m * 1.5, 0, 0.99, 3.99, 0.5, '#c2bdb2', 0)
    y = pietra(s, prostokat(0.88, 3.3, x, -0.1), 0, 1, {...HOL, mur: '#3f4a56'}, random, 0.64)
    y = pietra(s, prostokat(0.88, 3.3, x, -0.1), y, n, f, random)
    // Wnętrze bramy w kolorze, którego nie ma nigdzie indziej na elewacji
    const q = wallOf(x, -0.1, 0.88, 3.3, m > 0 ? 3 : 1, 0.64)
    for (let i = 0; i <= 6; i++) slab(s, q, (i / 6 - 0.5) * 3.2, 0, 0.06, n * FLOOR, 0.035, akcent, {bottom: false})
    wejscie(s, wall(x, 1.55, 0), akcent, {wide: 0.5, h: 0.5, deep: 0.24, napis: m < 0 ? 'LEWA' : 'PRAWA'})
    drzewko(s, m * 1.84, 1.82, 0.75, m + 6)
    przechodzien(s, m * 1.24, 1.8, m + v + 1)
  }
  // Belka na górze: pięć pięter z podłogą, na której nikt nie staje boso
  const deck = y
  s.quad([-1.06, deck - 0.004, -1.75], [1.06, deck - 0.004, -1.75], [1.06, deck - 0.004, 1.55], [-1.06, deck - 0.004, 1.55], akcent)
  neon(
    s,
    q => {
      for (let i = 0; i < 5; i++)
        q.quad(
          [-0.7, deck - 0.01, -1.4 + i * 0.66],
          [0.7, deck - 0.01, -1.4 + i * 0.66],
          [0.7, deck - 0.01, -1.34 + i * 0.66],
          [-0.7, deck - 0.01, -1.34 + i * 0.66],
          '#ffe2b0'
        )
    },
    0.8
  )
  const plan = prostokat(3.86, 3.3, 0, -0.1)
  plyta(s, prostokat(3.94, 3.38, 0, -0.1), deck, 0.07, akcent)
  const top = pietra(s, plan, deck + 0.07, 4, f, random)
  attyka(s, prostokat(3.92, 3.36, 0, -0.1), top, shade(mur, 1.05), {h: 0.14, floor: '#8fae5a'})
  for (let i = 0; i < 7; i++) {
    const [x, pz] = [-1.5 + (i % 4) * 1, -1.2 + (i >> 2) * 1.9 + (i % 2) * 0.3]
    drzewko(s, x, pz, 0.7, i + 4, top)
  }
  s.box(0.3, top, -0.2, 0.9, 0.34, 0.7, mur, {top: '#66656c'})
  helipad(s, -0.9, top + 0.02, -0.1, 0.42)
  maszt(s, 0.6, top + 0.34, -0.3, 1.5)
  // Zegar nad przejazdem: jedyny punktualny w okolicy
  const face = wall(0, 1.56, 0)
  krag(s, face, 0, deck + 0.92, 0.46, '#26262e', 0.02, 0, 14)
  s.as({season: 'czysty'}, q => krag(q, face, 0, deck + 0.92, 0.41, '#fbf3dc', 0.026, 0.9, 14))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    plate(s, face, Math.sin(a) * 0.35, deck + 0.9 + Math.cos(a) * 0.35, 0.035, 0.04, '#26262e', 0.03)
  }
  plate(s, face, 0, deck + 0.92, 0.035, 0.3, '#26262e', 0.034)
  plate(s, face, 0.1, deck + 0.9, 0.22, 0.04, '#c9372c', 0.036)
})

/** Podniebne miasto: pięć wież, sześć mostów i osobny kod pocztowy na każdym piętrze */
export const podniebne = odmiany(2, (s, v, random) => {
  plac(
    s,
    4,
    '#c4c2ba',
    [
      [-1.8, 1.8],
      [1.8, 1.8],
      [-1, 1.8]
    ],
    v
  )
  const rama = nth(['#f2f1ec', '#e6cfa4'], v)
  const palette = nth(
    [
      ['#6f9fb8', '#7fb0c8', '#5f8fa8'],
      ['#7f8fa8', '#8f9fb8', '#6f7f98']
    ] as const,
    v
  )
  // Podstawa: dwa piętra miasta pod dachem z parkiem
  pietra(
    s,
    sciety(3.5, 3.1, 0.5, 0, -0.2),
    0,
    2,
    {...HOL, mur: '#3f4a56', co: 0.45, zebro: rama, zebroCo: 2, zebroDeep: 0.04},
    random,
    0.52
  )
  attyka(s, sciety(3.62, 3.22, 0.52, 0, -0.2), 1.04, rama, {h: 0.09, floor: '#8fae5a'})
  const towers: readonly (readonly [number, number, number, number, number])[] = [
    [0, -0.2, 0.74, 38, 8],
    [-1.1, 0.46, 0.46, 22, 6],
    [1.1, 0.5, 0.46, 27, 6],
    [-1.06, -1.04, 0.46, 30, 6],
    [1.08, -1.02, 0.46, 18, 6]
  ]
  const y0 = 1.05
  const step = 0.46
  const tops: number[] = []
  for (const [k, [x, z, r, n, sides]] of towers.entries()) {
    const plan = (t: number): Plan => obroc(kolo(sides, r * (1 - t * (k ? 0.12 : 0.4))), k ? k * 0.5 + t * 0.5 : t * 0.9, 1, x, z)
    skorupa(s, pietrami(y0, n, plan, step), {szklo: palette, pas: rama, wys: 0.78, co: k ? 0.42 : 0.56, lit: 0.58}, random)
    const y = y0 + n * step
    tops.push(y)
    plyta(s, obroc(plan(1), 0, 1), y, 0.09, rama, '#8fae5a')
    if (k) {
      for (const m of [-1, 1]) drzewko(s, x + m * 0.19, z + 0.06 * m, 0.5, m + k * 3, y + 0.08)
      if (k % 2) maszt(s, x, y + 0.08, z, 0.8, rama)
    }
  }
  // Korona najwyższej: gondola widokowa i iglica do samego limitu kamery
  const peak = tops[0]! + 0.09
  bryla(
    s,
    [
      {plan: kolo(8, 0.3, 0, -0.2), y: peak},
      {plan: kolo(8, 0.44, 0, -0.2), y: peak + 0.22},
      {plan: kolo(8, 0.44, 0, -0.2), y: peak + 0.42},
      {plan: kolo(8, 0.16, 0, -0.2), y: peak + 0.7}
    ],
    (i, k) => (i === 1 ? '#ffe0a0' : shade(rama, 0.9 + (k % 2) * 0.1))
  )
  s.as({season: 'czysty'}, q =>
    bryla(
      q,
      [
        {plan: kolo(8, 0.45, 0, -0.2), y: peak + 0.24},
        {plan: kolo(8, 0.45, 0, -0.2), y: peak + 0.4}
      ],
      () => '#ffcf8a',
      false
    )
  )
  maszt(s, 0, peak + 0.7, -0.2, 2, rama)
  // Mosty z drzewami: do sąsiada idzie się przez las na sześćdziesiątym metrze
  for (const [a, b, y] of [
    [0, 1, 5.2],
    [0, 2, 7],
    [0, 3, 9],
    [0, 4, 4.2],
    [1, 3, 7.4],
    [2, 4, 5.8]
  ] as const) {
    const [ax, az, ar] = towers[a]!
    const [bx, bz, br] = towers[b]!
    const l = Math.hypot(bx - ax, bz - az)
    const [ux, uz] = [(bx - ax) / l, (bz - az) / l]
    const [p, q]: [Vec, Vec] = [
      [ax + ux * ar * 0.6, y, az + uz * ar * 0.6],
      [bx - ux * br * 0.6, y, bz - uz * br * 0.6]
    ]
    beam(s, p, q, 0.34, 0.09, rama)
    beam(s, [p[0], y + 0.05, p[2]], [q[0], y + 0.05, q[2]], 0.28, 0.02, '#8fae5a')
    for (const m of [-0.16, 0.16])
      glass(s, g => beam(g, [p[0] - uz * m, y + 0.13, p[2] + ux * m], [q[0] - uz * m, y + 0.13, q[2] + ux * m], 0.012, 0.13, '#a9cdd8'))
    drzewko(s, (p[0] + q[0]) / 2, (p[2] + q[2]) / 2, 0.42, a + b * 3, y + 0.05)
  }
  // Kapsuła, która wozi po mieście i trochę się spóźnia
  s.as({gloss: 0.7, season: 'czysty'}, q => q.ico(0.62, 7.28, 0.18, 0.12, ['#e0653a', '#c9552e'], {squash: 0.8}))
  for (const [x, p] of [
    [-0.7, 1.12],
    [0.1, 1.16],
    [0.8, 1.12]
  ] as const)
    drzewko(s, x, p, 0.62, Math.round(x * 9) + 11, 1.05)
  wejscie(s, wall(0, 1.35, 0), '#33404e', {wide: 1.3, h: 0.56, deep: 0.36, napis: nth(['PODNIEBNE MIASTO', 'NAD CHMURAMI'], v)})
  s.as({gloss: 0.9, season: 'czysty'}, q => plyta(q, kolo(12, 0.3, 0, 1.84, 0.12), 0, 0.05, '#46abd0'))
  for (const x of [-0.6, 0.6]) globe(s, x, 1.72, 0.5)
  parked(s, 1.3, 1.66, 0, 13, 0.95)
  for (const [i, x] of [-0.4, 0.3, 0.46].entries()) przechodzien(s, x, 1.62 + (i % 2) * 0.1, i + v)
  shine(shine(s, 0, 1.7, 2, '#ffe0b0', 1), 0, -0.2, 2.4, '#bfe0ff', 0.5)
})
