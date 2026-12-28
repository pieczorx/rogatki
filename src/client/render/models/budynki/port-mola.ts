import {Shape, shade, type Vec} from '../../kit.ts'
import {statekModel} from '../../statki/index.ts'
import {beczka, kolo, lina, maszt, reling, skrzynia} from '../../statki/osprzet.ts'
import {
  awning,
  bench,
  door,
  figure,
  gableRoof,
  hipRoof,
  neon,
  nth,
  pane,
  parasol,
  plate,
  shine,
  sign,
  spin,
  spire,
  spread,
  T,
  table,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, variants} from '../tools.ts'
import {DECHY, DESKI, drabinka, lampaMorska, mewa, pal, poler, pomostZDesek, zwoj, szyld} from './port-klocki.ts'

// Długie rzeczy na wodzie: mola, falochron i marina. Brzeg jest na +Z, koniec świata na -Z.

const BIALE = ['#efe9dc', '#e6dfd0', '#f4efe4', '#dcd5c5'] as const
const Y = DESKI

/** Lampa z białą kulą, po parze na każdym porządnym molu */
function kula(s: Shape, x: number, z: number, color: string = T.biel, h = 0.56): void {
  s.box(x, Y, z, 0.05, 0.05, 0.05, color).box(x, Y + 0.05, z, 0.022, h - 0.05, 0.022, color)
  neon(s, q => q.ico(x, Y + h + 0.03, z, 0.045, '#fff1c8'))
  shine(s, x, z, 1.1, '#ffe2ac', 0.7)
}

/** Lornetka na monetę: widać przez nią drugą lornetkę */
function lunetka(s: Shape, x: number, z: number, turn = 0): void {
  const one = new Shape().look({season: 'czysty', gloss: 0.6})
  one.cylinder(0, 0, 0, 0.022, 0.2, '#33506b', {sides: 6}).box(0, 0.2, 0, 0.05, 0.05, 0.03, '#2f78b0')
  for (const m of [1, -1]) one.barrel(0, 0.255, 0.018 * m, 0.016, 0.12, '#33506b', {sides: 6, cap: '#8fd0e8'})
  s.add(one, x, Y, z, turn)
}

/** Wędkarz, wiadro i cierpliwość; `side` to burta, przez którą patrzy */
function wedkarz(s: Shape, x: number, z: number, dx: number, dz: number, color: string): void {
  figure(s, x, z, 0.3, color, {y: Y, hair: '#8a5a33'})
  stick(s, [x + dx * 0.2, Y + 0.2, z + dz * 0.2], [x + dx, 0.62, z + dz], 0.007, '#8a5a33')
  stick(s, [x + dx, 0.62, z + dz], [x + dx * 1.1, -0.23, z + dz * 1.1], 0.002, T.biel)
  s.cylinder(x + dz * 0.18 + 0.05, Y, z + dx * 0.14, 0.04, 0.07, '#2f78b0', {sides: 7, r2: 0.05, top: '#46abd0'})
}

/** Budka z goframi: markiza, okienko i kolejka zapachów */
function budka(s: Shape, x: number, z: number, text: string, color: string, turn = 0): void {
  const b = new Shape()
  b.box(0, 0, 0, 0.62, 0.46, 0.42, color, {top: shade(color, 0.8)})
  const f = wallOf(0, 0, 0.62, 0.42, 0)
  neon(b, q => plate(q, f, 0, 0.18, 0.46, 0.2, '#ffe2ac', 0.004), 0.5)
  b.box(0, 0.16, 0.23, 0.52, 0.025, 0.08, T.drewnoJ, {bottom: true})
  awning(b, f, 0, 0.45, 0.66, color, T.biel, 0.16, 6)
  sign(b, wall(0, 0.1, 0), text, 0, 0.53, 0.075, T.biel, shade(color, 0.8), {deep: 0.02, pad: 0.016, neon: 0.7})
  s.add(b, x, Y, z, turn)
  shine(s, x + Math.sin(turn) * 0.4, z + Math.cos(turn) * 0.4, 0.9, '#ffd9a0', 0.8)
}

/** Gofr z bitą śmietaną, tak duży, że nikt nie zapyta o cenę */
function gofr(s: Shape, x: number, y: number, z: number, k = 1): void {
  const g = new Shape().look({season: 'czysty', gloss: 0.4})
  g.box(0, 0, 0, 0.24, 0.24, 0.05, '#d9a04a')
  for (const i of [-0.07, 0, 0.07]) g.box(i, 0.01, 0, 0.016, 0.22, 0.062, '#b97f30').box(0, 0.115 + i, 0, 0.22, 0.016, 0.062, '#b97f30')
  g.ico(0, 0.25, 0, 0.09, [T.biel, '#fffaf0'], {squash: 0.7, jag: 0.12}).ico(0.03, 0.32, 0.02, 0.032, '#d2283a')
  s.add(g, x, y, z, 0.3, k)
}

/** Molo w kształcie T: spacer do altany i z powrotem */
const molo = variants(3, (v, random) => {
  const s = new Shape()
  const colors = nth([DECHY, BIALE, DECHY], v)
  pomostZDesek(s, -0.49, -1.52, 0.49, 2.5, {seed: 3 + v, board: 0.16, colors})
  pomostZDesek(s, -2.48, -2.49, 2.48, -1.51, {along: 'x', seed: 9 + v, board: 0.18, colors})
  const rail = nth([T.biel, T.biel, '#6f5a44'], v)
  for (const m of [1, -1])
    reling(
      s,
      [
        [0.46 * m, Y, 2.44],
        [0.46 * m, Y, -1.56],
        [2.44 * m, Y, -1.56],
        [2.44 * m, Y, -2.45],
        [0.3 * m, Y, -2.45]
      ],
      0.2,
      rail,
      {step: 0.36, r: 0.01}
    )
  // Altana na końcu, z której robi się zdjęcie zachodu
  const dach = nth(['#c65f3b', '#2f78b0', '#3f8f6f'], v)
  for (const x of [-0.62, 0.62]) for (const z of [-2.38, -1.64]) s.box(x, Y, z, 0.05, 0.72, 0.05, T.biel)
  hipRoof(s, 0, Y + 0.72, -2.0, 1.3, 0.34, 0.82, dach, 0.4)
  spire(s, 0, Y + 1.04, -2.0, 0.09, 0.2, dach, 6)
  neon(s, q => q.box(0, Y + 0.66, -2.0, 0.09, 0.05, 0.09, '#ffe2ac'))
  shine(s, 0, -2.0, 1.4, '#ffd9a0', 0.9)
  bench(s, -0.3, -2.3, 0)
  bench(s, 0.3, -2.3, 0)
  budka(s, -1.5, -2.14, nth(['GOFRY', 'LODY', 'KAWA'], v), nth(['#ef8fa8', '#2fb0a8', '#e5822c'], v))
  if (v === 0) gofr(s, -1.5, Y + 0.6, -2.2)
  table(s, -2.12, -1.9, T.biel, Y)
  parasol(s, -2.12, -1.9, 0.26, nth(['#ef8fa8', '#2fb0a8', '#e5822c'], v), T.biel, 0.4, Y)
  lunetka(s, 2.32, -2.3, -0.8)
  lunetka(s, 2.32, -1.7, 0.3)
  wedkarz(s, 1.5, -2.3, 0.1, -0.5 + 0.35, '#5a7f4a')
  wedkarz(s, 1.05, -2.28, -0.06, -0.15, '#8a5a33')
  for (const z of [2.2, 1.0, -0.2, -1.2]) kula(s, z % 2 > 0.5 ? 0.42 : -0.42, z, rail)
  kula(s, -2.38, -2.38, rail)
  kula(s, 2.38, -1.62 - 0.4, rail)
  for (const [i, z] of [1.6, 0.4, -0.8].entries()) bench(s, i % 2 ? 0.34 : -0.34, z, i % 2 ? -Math.PI / 2 : Math.PI / 2)
  kolo(s, 0.455, Y + 0.14, 0.75, 0.07, 0)
  drabinka(s, 2.49, -2.0)
  figure(s, -0.05, 0.9, 0.33, nth(['#c9574b', '#2f78b0', '#f0bf2a'], v), {y: Y})
  figure(s, 0.12, 0.98, 0.3, '#8a6fb0', {y: Y, hair: '#e0b050'})
  mewa(s, 0.46, Y + 0.23, -0.5, 1)
  mewa(s, -2.44, Y + 0.23, -2.1, 3)
  mewa(s, -1.36, Y + 0.68, -2.2, random() * 6)
  zwoj(s, 2.1, -2.3, 0.07)
  return s
})

/** Betonowa gwiazda: cztery ramiona, żadnego uśmiechu */
function gwiazda(s: Shape, x: number, y: number, z: number, r: number, turn: number, color: string): void {
  const c = Math.cos(turn)
  const q = Math.sin(turn)
  const arms: Vec[] = [
    [0.94 * c, -0.33, 0.94 * q],
    [-0.47 * c - 0.81 * q, -0.33, -0.47 * q + 0.81 * c],
    [-0.47 * c + 0.81 * q, -0.33, -0.47 * q - 0.81 * c],
    [0.1 * c, 1, 0.1 * q]
  ]
  for (const [i, a] of arms.entries())
    beam(s, [x, y, z], [x + a[0] * r, y + a[1] * r, z + a[2] * r], r * 0.62, r * 0.62, shade(color, 0.92 + (i % 3) * 0.06), {
      caps: true,
      tip: 0.62
    })
}

const falochron = variants(3, (v, random) => {
  const s = new Shape()
  const beton = nth(['#b5b2a8', '#a9a79f', '#bdb6a6'], v)
  // Betonowa ścieżka na nasypie z głazów
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 8; i++)
      q.box(-0.14, -0.6, 2.25 - i * 0.5, 0.56, 0.6 + Y, 0.49, shade(beton, 0.96 + (i % 3) * 0.03), {
        top: shade(beton, 1.08 - (i % 2) * 0.04)
      })
    for (let i = 0; i < 5; i++)
      q.box(-2.12 + i * 0.5, -0.6, -1.86, 0.49, 0.6 + Y, 0.56, shade(beton, 0.96 + (i % 3) * 0.03), {
        top: shade(beton, 1.08 - (i % 2) * 0.04)
      })
    q.box(0.16, -0.6, -1.86, 0.06, 0.78, 0.56, beton).box(0.12, -0.6, 0.45, 0.05, 0.76, 4.06, shade(beton, 0.94))
    q.box(-1.1, -0.6, -2.12, 2.56, 0.78, 0.05, shade(beton, 0.94))
  })
  for (let i = 0; i < 15; i++)
    gwiazda(
      s,
      0.32 + (i % 2) * 0.05,
      -0.2 + ((i * 7) % 3) * 0.05,
      2.3 - i * 0.31,
      0.2,
      i * 1.3 + v,
      shade(beton, 0.9 + ((i * 5) % 4) * 0.05)
    )
  for (let i = 0; i < 9; i++)
    gwiazda(
      s,
      0.28 - i * 0.33,
      -0.2 + ((i * 5) % 3) * 0.05,
      -2.3 - (i % 2) * 0.02,
      0.19,
      i * 1.7 + v,
      shade(beton, 0.9 + ((i * 3) % 4) * 0.05)
    )
  for (let i = 0; i < 7; i++)
    s.ico(-0.46 + (i % 2) * 0.02, -0.28, 2.1 - i * 0.52, 0.15, ['#8f8c84', '#a09d94', '#7f7c75'], {jag: 0.25, squash: 0.7, seed: i + v})
  // Światełko wejściowe na samym końcu: czerwone albo zielone, zależy, komu się wierzy
  const [lx, lz, kolor] = [-2.1, -1.88, nth(['#cf3a2e', '#2f9a5c', '#cf3a2e'], v)]
  s.cylinder(lx, Y, lz, 0.2, 0.1, beton, {sides: 9})
  s.lathe(
    lx,
    Y + 0.1,
    lz,
    [
      [0.14, 0],
      [0.115, 0.3],
      [0.1, 0.56],
      [0.09, 0.8]
    ],
    [kolor, T.biel, kolor],
    9
  )
  s.cylinder(lx, Y + 0.9, lz, 0.15, 0.03, '#33343c', {sides: 9})
  reling(
    s,
    Array.from({length: 7}, (_, i): Vec => [
      lx + Math.cos((i / 6) * Math.PI * 2) * 0.14,
      Y + 0.93,
      lz + Math.sin((i / 6) * Math.PI * 2) * 0.14
    ]),
    0.09,
    '#33343c',
    {step: 0.5, r: 0.006}
  )
  neon(s, q => q.cylinder(lx, Y + 0.93, lz, 0.07, 0.13, v === 1 ? '#5fffa0' : '#ff6a4a', {sides: 8}))
  spire(s, lx, Y + 1.06, lz, 0.1, 0.12, kolor, 8)
  shine(s, lx, lz, 1.8, v === 1 ? '#7fffb0' : '#ff8a6a', 0.9)
  for (const z of [1.6, 0.2, -1.0]) lampaMorska(s, -0.36, z)
  wedkarz(s, -0.24, 0.8, -0.24, 0.1, '#33506b')
  wedkarz(s, -1.2, -1.68, 0.05, 0.12, '#7a5a3a')
  sign(s, wall(0.09, 2.0, -Math.PI / 2), 'NIE SKAKAĆ', 0, 0.09, 0.05, T.zolty, T.czern, {deep: 0.008, pad: 0.014, neon: 0})
  s.box(-0.3, Y, -0.35, 0.16, 0.07, 0.1, '#2f8a5c', {top: '#3a2a20'})
  mewa(s, 0.12, 0.2, 1.4, 2)
  mewa(s, 0.12, 0.2, -0.6, random() * 6)
  mewa(s, -1.6, 0.2, -2.12, 4)
  return s
})

/** Molo jak w Sopocie: białe, szerokie i z bramką na bilet */
const moloSopot = variants(2, (v, random) => {
  const s = new Shape()
  const [B, akcent] = nth(
    [
      [T.biel, '#2f6f9c'],
      [T.biel, '#3f8f6f']
    ] as const,
    v
  )
  pomostZDesek(s, -1.46, -3.49, 1.46, 3.48, {seed: 21 + v, board: 0.25, pale: 1.7, colors: BIALE})
  for (const m of [1, -1])
    pomostZDesek(s, m > 0 ? 1.46 : -2.48, -2.49, m > 0 ? 2.48 : -1.46, -1.51, {along: 'x', seed: 30 + m, board: 0.25, colors: BIALE})
  for (const x of [-1.38, 1.38]) for (const z of [-0.6, 1.0, 2.6]) pal(s, x, z, Y + 0.02, 0.05, '#b8ae9c')
  // Balustrada z krzyżakami
  for (const m of [1, -1]) {
    reling(
      s,
      [
        [1.42 * m, Y, 2.9],
        [1.42 * m, Y, -1.55],
        [2.44 * m, Y, -1.55],
        [2.44 * m, Y, -2.45],
        [1.42 * m, Y, -2.45],
        [1.42 * m, Y, -3.44],
        [0.5 * m, Y, -3.44]
      ],
      0.22,
      B,
      {step: 0.45, r: 0.012}
    )
    for (let i = 0; i < 10; i++) {
      const [z0, z1] = [2.9 - i * 0.445, 2.9 - (i + 1) * 0.445]
      stick(s, [1.42 * m, Y + 0.02, z0], [1.42 * m, Y + 0.2, z1], 0.008, B)
      stick(s, [1.42 * m, Y + 0.2, z0], [1.42 * m, Y + 0.02, z1], 0.008, B)
    }
    for (const z of [2.45, 1.35, 0.25, -0.85, -3.3]) kula(s, 1.34 * m, z, B, 0.66)
    kula(s, 2.36 * m, -2.36, B, 0.66)
  }
  // Rotundy przy wejściu, między nimi bramka i kolejka
  for (const m of [1, -1]) {
    const [x, z] = [2.0 * m, 3.0]
    pal(s, x - 0.3, z - 0.3, 0)
    pal(s, x + 0.3, z - 0.3, 0)
    s.cylinder(x, -0.02, z, 0.47, 0.06, T.plyta, {sides: 10})
    s.cylinder(x, 0.04, z, 0.4, 0.62, B, {sides: 10})
    s.cylinder(x, 0.04, z, 0.41, 0.1, akcent, {sides: 10})
    for (let i = 0; i < 10; i++) {
      const g = ((i + 0.5) / 10) * Math.PI * 2
      const q = wall(x + Math.sin(g) * 0.382, z + Math.cos(g) * 0.382, g, 0.04)
      if (i % 2) pane(s, q, 0, 0.2, 0.15, 0.28, random, {frame: akcent, lit: 1, bars: [0, 1]})
      else plate(s, q, 0, 0.16, 0.02, 0.44, shade(B, 0.86), 0.01)
    }
    s.lathe(
      x,
      0.66,
      z,
      [
        [0.48, 0],
        [0.5, 0.03],
        [0.3, 0.2],
        [0.14, 0.27]
      ],
      [shade(akcent, 0.8), akcent, shade(akcent, 1.12)],
      10
    )
    s.cylinder(x, 0.93, z, 0.12, 0.12, B, {sides: 8})
    spire(s, x, 1.05, z, 0.17, 0.2, akcent, 8)
    s.box(x, 1.24, z, 0.012, 0.3, 0.012, B)
    s.as({sway: 0.35, season: 'czysty'}, q =>
      q
        .box(x + 0.09, 1.45, z, 0.17, 0.05, 0.006, T.biel, {bottom: true})
        .box(x + 0.09, 1.4, z, 0.17, 0.05, 0.006, T.czerwien, {bottom: true})
    )
  }
  for (const m of [1, -1]) s.box(1.34 * m, Y, 3.1, 0.1, 0.98, 0.1, B).box(1.34 * m, Y, 3.1, 0.14, 0.1, 0.14, akcent)
  s.box(0, Y + 0.98, 3.1, 2.86, 0.07, 0.12, B, {bottom: true})
  szyld(s, 0, 3.17, 'MOLO ZA BILETEM', 0, Y + 1.2, 0.16, akcent, '#fff4d6', {deep: 0.03, pad: 0.04, neon: 0.9})
  sign(s, wall(0, 3.17, Math.PI), 'WYJŚCIE TEŻ', 0, Y + 1.2, 0.1, akcent, '#fff4d6', {deep: 0.02, pad: 0.03, neon: 0.9})
  for (const x of [-0.7, 0, 0.7]) {
    s.box(x, Y, 3.1, 0.09, 0.24, 0.16, '#8b94a1', {top: '#c3cad0'})
    for (const g of [0.2, 2.3, 4.4])
      stick(s, [x + 0.05, Y + 0.17, 3.1], [x + 0.2, Y + 0.17 + Math.sin(g) * 0.09, 3.1 + Math.cos(g) * 0.09], 0.009, '#c3cad0')
  }
  for (const [i, z] of [2.7, 2.45, 2.2].entries())
    figure(s, 0.36 - i * 0.05, z, 0.3 + i * 0.02, nth(['#c9574b', '#f0bf2a', '#8a6fb0'], i), {y: Y})
  // Ławki pośrodku, tyłem do siebie, jak po kłótni
  for (const z of [1.7, 0.7, -0.4]) {
    bench(s, 0, z - 0.1, Math.PI, B)
    bench(s, 0, z + 0.1, 0, B)
  }
  budka(s, -2.0, -2.18, 'LODY', '#2fb0a8')
  budka(s, 2.0, -2.18, 'GOFRY', '#ef8fa8')
  gofr(s, 2.0, Y + 0.6, -2.24)
  lunetka(s, -1.24, -3.3, 1.2)
  lunetka(s, 1.24, -3.3, 1.9)
  for (const x of [-0.42, 0.42]) poler(s, x, -3.36)
  // Kulawa mewa na etacie i łabędzie przy palach
  for (const [x, z, t] of [
    [-1.42, 0.6, 1],
    [1.42, -0.2, 3],
    [-2.0, -2.5 + 0.06, 5],
    [0.9, -3.44, 2]
  ] as const)
    mewa(s, x, Y + 0.25, z, t)
  for (const [x, z] of [
    [1.75, 0.9],
    [2.0, 0.6]
  ] as const) {
    s.as({season: 'czysty', gloss: 0.5}, q =>
      q
        .box(x, -0.23, z, 0.2, 0.09, 0.11, T.biel, {taper: 0.7})
        .tube(
          [
            [x + 0.08, -0.17, z],
            [x + 0.13, -0.06, z],
            [x + 0.1, 0.0, z],
            [x + 0.14, 0.01, z]
          ],
          0.018,
          T.biel,
          {sides: 5}
        )
        .box(x + 0.165, 0.0, z, 0.03, 0.012, 0.014, '#e5822c')
    )
  }
  return s
})

/** Kolejka górska: zamknięta pętla na podporach */
function kolejka(s: Shape, cx: number, cz: number, color: string): void {
  const n = 30
  const at = (i: number): Vec => {
    const g = (i / n) * Math.PI * 2
    return [
      cx + Math.cos(g) * 1.28 + Math.cos(g * 3) * 0.12,
      0.62 + Math.sin(g * 2 + 0.6) * 0.34 + Math.sin(g * 3) * 0.16,
      cz + Math.sin(g) * 1.02 + Math.sin(g * 2) * 0.1
    ]
  }
  const side = (i: number, m: number): Vec => {
    const [p, a, b] = [at(i), at(i - 0.5), at(i + 0.5)]
    const l = Math.hypot(b[0] - a[0], b[2] - a[2])
    return [p[0] - ((b[2] - a[2]) / l) * 0.06 * m, p[1], p[2] + ((b[0] - a[0]) / l) * 0.06 * m]
  }
  for (let i = 0; i < n; i++) {
    for (const m of [1, -1]) stick(s, side(i, m), side(i + 1, m), 0.014, color)
    stick(s, side(i, 1), side(i, -1), 0.012, T.biel)
    const p = at(i)
    if (i % 2 === 0) stick(s, [p[0], Y, p[2]], [p[0], p[1] - 0.01, p[2]], 0.018, T.biel)
  }
  // Wagoniki z ludźmi, którzy przed chwilą zjedli gofra
  for (let k = 0; k < 3; k++) {
    const [p, q] = [at(9 + k * 1.05), at(9.6 + k * 1.05)]
    const g = -Math.atan2(q[2] - p[2], q[0] - p[0])
    const w = new Shape().look({season: 'czysty', gloss: 0.6})
    w.box(0, 0.02, 0, 0.2, 0.09, 0.13, k ? '#f0bf2a' : '#cf3a2e', {taper: 1.06, bottom: true})
    for (const m of [1, -1])
      w.box(-0.01, 0.1, 0.035 * m, 0.05, 0.09, 0.045, nth(['#2f78b0', '#8a6fb0', '#2f8a5c'], k)).box(
        -0.01,
        0.19,
        0.035 * m,
        0.045,
        0.045,
        0.042,
        '#e8b48a'
      )
    s.add(w, p[0], p[1], p[2], g)
  }
}

const moloSanta = variants(2, (v, random) => {
  const s = new Shape()
  const [A, B] = nth(
    [
      ['#2f78b0', '#cf3a2e'],
      ['#8a3f8f', '#e5822c']
    ] as const,
    v
  )
  pomostZDesek(s, -1.48, -0.52, 1.48, 3.48, {seed: 41 + v, board: 0.28, pale: 1.4})
  pomostZDesek(s, -3.48, -3.49, 3.48, -0.52, {along: 'x', seed: 43 + v, board: 0.3, pale: 1.4})
  for (const m of [1, -1])
    reling(
      s,
      [
        [1.44 * m, Y, 3.1],
        [1.44 * m, Y, -0.56],
        [3.44 * m, Y, -0.56],
        [3.44 * m, Y, -3.45],
        [0, Y, -3.45]
      ],
      0.2,
      T.biel,
      {step: 0.6, r: 0.011}
    )
  // Łuk z napisem na wejściu
  const arc = (k: number, h: number): Vec => [Math.cos(k * Math.PI) * 1.4, Y + 0.72 + Math.sin(k * Math.PI) * h, 3.2]
  for (const m of [1, -1]) s.box(1.4 * m, Y, 3.2, 0.09, 0.74, 0.09, A)
  for (let i = 0; i < 9; i++) for (const h of [0.34, 0.66]) stick(s, arc(i / 9, h), arc((i + 1) / 9, h), 0.022, A)
  szyld(s, 0, 3.25, 'SANTA MONIUSZKO', 0, Y + 1.12, 0.135, A, '#fff4d6', {deep: 0.03, pad: 0.03, neon: 1})
  sign(s, wall(0, 3.25, 0), 'MOLO', 0, Y + 1.36, 0.1, null, '#ffcf6a', {neon: 1})
  // Koło młyńskie kręci się powoli, żeby było za co płacić
  const [wx, wy, wz, r] = [-1.86, 1.86, -2.5, 1.42]
  const w = new Shape().look({season: 'czysty', gloss: 0.4})
  const n = 12
  const rim = (i: number, k: number, z: number): Vec => [Math.cos((i / n) * Math.PI * 2) * k, Math.sin((i / n) * Math.PI * 2) * k, z]
  for (let i = 0; i < n; i++) {
    for (const z of [0.13, -0.13]) {
      stick(w, rim(i, r, z), rim(i + 1, r, z), 0.02, A)
      stick(w, rim(i, r * 0.62, z), rim(i + 1, r * 0.62, z), 0.014, B)
      stick(w, [0, 0, z], rim(i, r, z), 0.014, T.biel)
    }
    const g = rim(i, r, 0)
    w.barrel(g[0], g[1], 0, 0.11, 0.17, i % 2 ? B : '#f0bf2a', {along: 'z', sides: 6, cap: T.biel})
    neon(w, q => q.ico(rim(i + 0.5, r, 0)[0], rim(i + 0.5, r, 0)[1], 0.14, 0.022, nth(['#ffcf6a', '#7fd0ff', '#ff8fb0'], i)))
  }
  w.barrel(0, 0, 0, 0.1, 0.36, B, {along: 'z', sides: 8, cap: '#ffcf6a'})
  spin(s, {shape: w, x: wx, y: wy, z: wz, axis: 'z', spins: 16})
  for (const z of [0.26, -0.26]) for (const m of [1, -1]) beam(s, [wx + 0.72 * m, Y, wz + z], [wx, wy, wz + z * 0.8], 0.07, 0.07, T.biel)
  s.box(wx, Y, wz, 1.7, 0.08, 0.72, T.drewnoC, {top: DECHY[2]})
  shine(s, wx, wz + 0.6, 2, '#ffd0a0', 0.9)
  kolejka(s, 1.86, -2.05, B)
  // Drogowskaz, na którym kończy się wszystko
  s.box(0.0, Y, -0.9, 0.05, 1.02, 0.05, T.biel)
  szyld(s, 0, -0.87, 'KONIEC', 0, Y + 0.95, 0.09, T.biel, T.czern, {deep: 0.02, pad: 0.03, neon: 0.2, wide: 0.62})
  szyld(s, 0, -0.87, 'TRASY 66', 0, Y + 0.76, 0.09, T.biel, T.czern, {deep: 0.02, pad: 0.03, neon: 0.2, wide: 0.72})
  budka(s, -1.02, -0.92, 'POPCORN', '#cf3a2e', 0.5)
  budka(s, 1.06, 0.2, 'RZUTKI', A, -Math.PI / 2)
  // Karuzela z konikami
  const [kx, kz] = [0.02, -2.5]
  s.cylinder(kx, Y, kz, 0.44, 0.06, B, {sides: 10, top: T.drewnoJ})
  s.cylinder(kx, Y + 0.06, kz, 0.05, 0.56, T.zolty, {sides: 6})
  s.lathe(
    kx,
    Y + 0.6,
    kz,
    [
      [0.42, -0.06],
      [0.48, 0],
      [0.24, 0.17],
      [0, 0.32]
    ],
    [T.biel, B, T.biel],
    10
  )
  const konie = new Shape().look({season: 'czysty', gloss: 0.5})
  for (let i = 0; i < 5; i++) {
    const g = (i / 5) * Math.PI * 2
    const k = new Shape().look({season: 'czysty', gloss: 0.5})
    k.box(0, 0.12, 0, 0.13, 0.06, 0.05, nth([T.biel, '#8a5a33', '#d8a497', '#4b505b', '#f0bf2a'], i), {bottom: true}).box(
      0.07,
      0.16,
      0,
      0.04,
      0.09,
      0.04,
      nth([T.biel, '#8a5a33', '#d8a497', '#4b505b', '#f0bf2a'], i)
    )
    k.box(0, 0.18, 0, 0.05, 0.02, 0.055, B).box(0, 0, 0, 0.012, 0.52, 0.012, T.zolty)
    konie.add(k, Math.cos(g) * 0.3, 0, Math.sin(g) * 0.3, -g - Math.PI / 2)
  }
  spin(s, {shape: konie, x: kx, y: Y + 0.06, z: kz, axis: 'y', spins: 60})
  for (const [x, z] of [
    [1.36, 2.7],
    [-1.36, 2.7],
    [1.36, 1.2],
    [-1.36, 1.2],
    [-1.36, -0.3],
    [3.32, -0.72],
    [-3.32, -0.72],
    [0.02, -3.32]
  ] as const)
    kula(s, x, z, T.biel, 0.66)
  for (const z of [2.0, 0.6]) bench(s, -1.2, z, Math.PI / 2)
  for (const [i, [x, z]] of (
    [
      [0.4, 2.4],
      [0.55, 2.2],
      [-0.3, 1.5],
      [0.2, 0.3],
      [-0.5, -1.4],
      [0.7, -1.2]
    ] as const
  ).entries())
    figure(s, x, z, 0.29 + (i % 3) * 0.02, nth(['#c9574b', '#f0bf2a', '#2f8a5c', '#8a6fb0', '#2f78b0'], i), {y: Y})
  mewa(s, 1.44, Y + 0.23, 2.0, 2)
  mewa(s, -3.44, Y + 0.23, -1.6, random() * 6)
  mewa(s, 0, Y + 1.05, -0.9, 1)
  return s
})

/** Marina: trzy pomosty z miejscami dla gości, klub i trzy łajby, które nigdy nie wypływają */
const marina = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, roofing] = nth(
    [
      ['#2f78b0', '#33506b'],
      ['#c9574b', '#6a7482'],
      ['#3f8f6f', '#c65f3b']
    ] as const,
    v
  )
  const jasne = ['#c9a878', '#bd9b6a', '#d3b488', '#b59262'] as const
  pomostZDesek(s, -2.99, 1.0, 2.99, 2.99, {along: 'x', seed: 51 + v, board: 0.3, pale: 1.5, colors: jasne})
  for (const [i, x] of [-2.5, -0.5, 1.5].entries()) {
    pomostZDesek(s, x - 0.38, -2.98, x + 0.38, 1.0, {seed: 55 + i, board: 0.33, pale: 1.4, colors: jasne})
    for (const z of [0.3, -1.9]) for (const m of [1, -1]) poler(s, x + 0.31 * m, z)
    // Słupek z prądem i wodą; prąd działa, woda zależy
    for (const z of [-0.1, -1.6]) {
      s.box(x, Y, z, 0.07, 0.26, 0.07, T.biel, {top: paint})
      neon(s, q => q.box(x, Y + 0.2, z, 0.074, 0.03, 0.074, '#9fe0ff'))
      shine(s, x, z, 0.8, '#a8dcff', 0.6)
    }
    lampaMorska(s, x - 0.3, -2.85)
    szyld(s, x, 0.98, nth(['A', 'B', 'C'], i), 0, 0.42, 0.13, paint, T.biel, {deep: 0.02, pad: 0.03, neon: 0.7, wide: 0.2})
    s.box(x, Y, 0.96, 0.03, 0.34, 0.03, T.biel)
  }
  // Klub: szkło, taras i maszt z proporcami
  const [cx, cz, w, d, h] = [-2.0, 2.5, 1.86, 0.88, 0.62]
  s.box(cx, Y, cz, w, h, d, T.biel)
  const f = wallOf(cx, cz, w, d, 0, Y)
  const back = wallOf(cx, cz, w, d, 2, Y)
  for (const a of spread(4, w * 0.94)) pane(s, back, a, 0.1, 0.36, 0.38, random, {frame: paint, lit: 1})
  for (const a of [-0.62, 0.62]) pane(s, f, a, 0.16, 0.36, 0.28, random, {frame: paint, lit: 1, flowers: true})
  door(s, f, 0, paint, {wide: 0.3, h: 0.44, frame: T.biel, step: false, lamp: true})
  pane(s, wallOf(cx, cz, w, d, 1, Y), 0, 0.12, 0.5, 0.34, random, {frame: paint, lit: 1, bars: [1, 0]})
  gableRoof(s, cx, Y + h, cz, w, 0.36, d, roofing, {along: 'x', wall: T.biel, eave: 0.08, verge: 0.05})
  szyld(s, cx, cz + d / 2 + 0.05, 'TRZY ŁAJBY', 0, Y + h + 0.04, 0.11, paint, '#fff4d6', {deep: 0.025, pad: 0.025, neon: 0.9})
  kolo(s, cx + 0.62, Y + h + 0.16, cz + 0.36, 0.08)
  maszt(s, -0.7, Y, 1.7, 0.026, T.biel, 2.6)
  stick(s, [-1.0, 1.36, 2.6], [-0.4, 1.36, 2.6], 0.01, T.biel)
  s.as({season: 'czysty', sway: 0.35}, q => {
    for (let i = 0; i < 5; i++)
      q.box(-0.62, 1.52 - i * 0.12, 2.6, 0.14, 0.09, 0.006, nth(['#f0bf2a', '#cf3a2e', T.biel, '#2f78b0', '#2f8a5c'], i + v), {
        bottom: true
      })
  })
  for (const [i, x] of [0.3, 1.1, 1.9].entries()) {
    table(s, x, 2.2, T.biel, Y)
    parasol(s, x, 2.2, 0.3, i % 2 ? T.biel : paint, i % 2 ? paint : T.biel, 0.42, Y)
  }
  // Łajby przy ostatnim pomoście; od lat „w przyszły weekend”
  for (const [id, color, z] of [
    ['omega', nth(['#c4392c', '#2f78b7', '#1f8f5f'], v), 0.2],
    ['motorowka', nth(['#2f78b7', '#26262e', '#d2382c'], v), -1.3],
    ['optymist', '#f0bf2a', -2.5]
  ] as const) {
    s.add(statekModel(id, color), 2.42, -0.22, z, Math.PI / 2)
    lina(s, [2.24, -0.02, z + 0.3], [1.82, Y + 0.05, z + 0.4], 0.006)
  }
  s.box(2.42, 0.12, 0.2, 0.44, 0.03, 1.1, '#2f6f9c', {taper: 0.4, bottom: true})
  reling(
    s,
    [
      [2.95, Y, 1.04],
      [2.95, Y, 2.94]
    ],
    0.18,
    T.biel,
    {step: 0.4, r: 0.01}
  )
  bench(s, 2.6, 2.2, -Math.PI / 2)
  skrzynia(s, 0.95, Y, 1.24, 0.16, undefined, 0.3)
  beczka(s, 0.72, Y, 1.22, 0.07, '#2f78b0')
  zwoj(s, 0.42, 1.28)
  figure(s, -0.98 + 0.2, 1.7, 0.33, T.granat, {y: Y, hair: '#cfd0cc'})
  figure(s, 1.3, 1.7, 0.32, T.biel, {y: Y})
  figure(s, 1.5, 1.66, 0.3, '#ef8fa8', {y: Y, hair: '#e0b050'})
  mewa(s, cx - 0.4, Y + h + 0.42, cz, 2)
  mewa(s, 1.18, Y + 0.19, -2.86, random() * 6)
  mewa(s, 2.95, Y + 0.2, 1.6, 4)
  return shine(s, cx + 0.2, cz - 0.8, 1.5, '#ffd9a0', 0.8)
})

export const PORT_MOLA: Record<string, (seed: number) => Shape> = {
  molo,
  falochron,
  'molo-sopot': moloSopot,
  'molo-santa': moloSanta,
  'marina-jachtowa': marina
}
