import type {Random} from '../../../../shared/random.ts'
import {Shape, shade} from '../../kit.ts'
import {variants} from '../tools.ts'
import {
  ac,
  antenna,
  balcony,
  bays,
  bench,
  bin,
  bush,
  clutter,
  dish,
  door,
  dumpsters,
  figure,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  helipad,
  laundry,
  lawn,
  neon,
  nth,
  on,
  pane,
  panes,
  parasol,
  parked,
  patch,
  paving,
  plate,
  roofSign,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  solar,
  spire,
  spread,
  T,
  table,
  tank,
  thuja,
  tree,
  type Wall,
  wall,
  wallOf
} from './klocki.ts'

const PASTELE = [
  ['#d9b27c', '#a4b89d', '#d8a497', '#efe6d2'],
  ['#e2cf9f', '#93acc2', '#cf8f7a', '#f0ebe0'],
  ['#b7accb', '#dcb98a', '#a9bfa4', '#efeae0']
] as const

/** Trzepak: centrum życia towarzyskiego */
function trzepak(s: Shape, x: number, z: number): void {
  for (const k of [-0.18, 0.18]) s.box(x + k, 0, z, 0.02, 0.3, 0.02, T.czerwien)
  s.box(x, 0.29, z, 0.38, 0.02, 0.02, T.czerwien, {bottom: true}).box(x, 0.16, z, 0.38, 0.014, 0.014, T.czerwien, {bottom: true})
  for (const [w, k] of [
    [wall(x + 0.05, z + 0.012, 0), 1],
    [wall(x + 0.05, z - 0.012, Math.PI), 0.85]
  ] as const) {
    plate(s, w, 0, 0.09, 0.19, 0.22, shade('#a8433a', k), 0.002)
    plate(s, w, 0, 0.13, 0.13, 0.14, shade('#d9b05a', k), 0.004)
  }
}

/** Plac zabaw w wersji osiedlowej: huśtawka, zjeżdżalnia i piaskownica dla kotów */
function swings(s: Shape, x: number, z: number): void {
  patch(s, x, z, 0.46, 0.4, '#d9c48f')
  for (const k of [-0.17, 0.05]) {
    s.tube(
      [
        [x + k, 0, z - 0.17],
        [x + k, 0.28, z - 0.1],
        [x + k, 0, z - 0.03]
      ],
      0.01,
      T.blekitM,
      {sides: 4}
    )
  }
  s.box(x - 0.06, 0.275, z - 0.1, 0.24, 0.016, 0.016, T.blekitM, {bottom: true})
  for (const k of [-0.1, -0.02]) {
    s.box(x + k - 0.018, 0.09, z - 0.1, 0.005, 0.19, 0.005, T.stal).box(x + k + 0.018, 0.09, z - 0.1, 0.005, 0.19, 0.005, T.stal)
    s.box(x + k, 0.08, z - 0.1, 0.05, 0.012, 0.035, T.czerwien, {bottom: true})
  }
  s.box(x + 0.16, 0, z - 0.08, 0.09, 0.22, 0.09, T.zolty)
  s.quad([x + 0.125, 0.215, z - 0.04], [x + 0.125, 0.02, z + 0.16], [x + 0.195, 0.02, z + 0.16], [x + 0.195, 0.215, z - 0.04], '#d5dade')
  s.quad([x + 0.195, 0.2, z - 0.04], [x + 0.195, 0.01, z + 0.16], [x + 0.125, 0.01, z + 0.16], [x + 0.125, 0.2, z - 0.04], '#a5acb2')
  s.box(x - 0.1, 0, z + 0.1, 0.18, 0.035, 0.14, T.drewnoJ, {top: '#ecd9a4'})
}

/** Osiedlowe otoczenie przed blokiem: parking, ławki, drzewa */
function estate(s: Shape, front: number, random: Random, kind: number): void {
  patch(s, 0, front + 0.1, 1.98, 0.13, T.plyta, 1)
  const z = (front + 0.17 + 0.98) / 2
  if (kind === 0) {
    bays(s, 0.4, z + 0.04, 5, 0.21, 0.42, random)
    trzepak(s, -0.62, z - 0.05)
    bench(s, -0.3, front + 0.22, 0)
    tree(s, -0.8, z + 0.16, 0.85, 5)
    tree(s, -0.36, z + 0.2, 0.7, 8)
    dumpsters(s, 0.82, front + 0.26, 2)
  } else if (kind === 1) {
    swings(s, -0.5, z)
    tree(s, 0.05, z + 0.1, 0.95, 4)
    tree(s, 0.78, z + 0.05, 0.8, 7)
    laundry(s, 0.45, z - 0.02, 0.4)
    bench(s, -0.12, z - 0.08, Math.PI / 2)
    hedge(s, 0.2, 0.94, 0.94, 0.94, 0.13)
    bush(s, -0.86, z + 0.2, 0.1, 2)
  } else {
    bays(s, -0.45, z + 0.04, 4, 0.21, 0.42, random)
    flowers(s, 0.3, front + 0.27, 0.36, 0.13, 4)
    tree(s, 0.7, z - 0.02, 1, 12)
    tree(s, 0.2, z + 0.18, 0.7, 2, 'owoc')
    trzepak(s, 0.6, 0.86)
    dumpsters(s, -0.88, front + 0.26, 1)
  }
}

/** Wielka płyta po dociepleniu: pastelowe pola, zabudowane balkony i las anten */
function plyta(s: Shape, v: number, random: Random): void {
  const [a, b, c, base] = nth(PASTELE, v)
  const [floors, step, w, d, z] = [6, 0.46, 1.88, 0.68, -0.6]
  const h = floors * step + 0.2
  lawn(s, 0, 0, 1.99, 1.99)
  shell(s, 0, 0, z, w, h, d, base)
  const f = wallOf(0, z, w, d, 0)
  const r = wallOf(0, z, w, d, 2)
  // Trzy klatki, każda w innym kolorze
  for (const [i, x] of [-0.625, 0, 0.625].entries()) {
    const paint = nth([a, b, c], i)
    plate(s, f, x, 0.2, 0.6, h - 0.2, paint, 0.003)
    plate(s, r, -x, 0.2, 0.6, h - 0.2, nth([c, a, b], i), 0.003)
    slab(s, f, x, 0, 0.17, h - 0.16, 0.03, shade(paint, 0.86), {bottom: false})
    const k = wall(x, z + d / 2 + 0.03, 0)
    door(s, k, 0, nth(['#7a3b35', '#3f5a4a', '#33506b'], i), {wide: 0.13, h: 0.32, step: false})
    slab(s, k, 0, 0.37, 0.22, 0.025, 0.12, nth(['#cf3a2e', '#2f8a5c', '#2f78b0'], i))
    slab(s, k, 0, 0, 0.2, 0.035, 0.08, T.beton, {bottom: false})
    for (let row = 1; row < floors; row++) pane(s, k, 0, 0.24 + row * step, 0.09, 0.16, random, {lit: 0.4})
    for (let row = 0; row < floors; row++) {
      const y = 0.2 + row * step
      for (const m of [-1, 1]) {
        const px = x + m * 0.2
        pane(s, f, px, y + 0.1, 0.13, 0.21, random, {frame: T.biel, lit: 0.65})
        if (!row) continue
        const kind = Math.floor(random() * 5)
        const tint = nth([a, '#f2eee4', c, '#a8794c', b, '#c9d2d6'], row * 2 + i + (m > 0 ? 3 : 0))
        if (kind === 0) {
          // Szwagier zabudował loggię w jeden weekend
          slab(s, f, px, y - 0.02, 0.2, 0.36, 0.11, tint)
          glass(s, q => plate(q, f, px, y + 0.13, 0.17, 0.17, T.szyba, 0.116, random() < 0.6 ? 1 : 0))
        } else balcony(s, f, px, y, 0.2, tint, {deep: 0.12, rail: kind < 3 ? 'plyta' : 'prety', h: 0.12, stuff: Math.floor(random() * 6)})
      }
    }
  }
  for (const x of [-0.31, 0.31]) plate(s, f, x, 0.1, 0.014, h - 0.1, shade(base, 0.8), 0.005)
  panes(
    s,
    r,
    spread(9, w * 0.96),
    Array.from({length: floors}, (_, i) => 0.3 + i * step),
    0.12,
    0.2,
    random,
    {frame: T.biel, lit: 0.55}
  )
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    // Wielkie słońce z budżetu obywatelskiego
    plate(s, q, 0, 0.25, 0.5, h - 0.4, k === 1 ? a : b, 0.004)
    plate(s, q, 0, 0.25, 0.5, 0.5, k === 1 ? c : '#7fa06a', 0.006)
    for (let i = 0; i < 7; i++) {
      const [t, u] = [(i / 7) * Math.PI * 2, ((i + 1) / 7) * Math.PI * 2]
      const [y, m] = [h * 0.64, 0.17]
      s.tri(
        on(q, 0, y, 0.01),
        on(q, Math.cos(t) * m, y + Math.sin(t) * m, 0.01),
        on(q, Math.cos(u) * m, y + Math.sin(u) * m, 0.01),
        i % 2 ? '#f0c84a' : '#e5a93a'
      )
    }
  }
  flatRoof(s, 0, h, z, w, d, '#e4dccb', {h: 0.08})
  for (const x of [-0.625, 0.05, 0.625]) {
    s.box(x, h, z - 0.05, 0.27, 0.2, 0.25, base, {top: '#66656c'})
    plate(s, wall(x, z + 0.075, 0, h), 0, 0.01, 0.09, 0.15, T.stal)
    antenna(s, x + 0.09, h + 0.2, z - 0.05, 0.36)
    dish(s, x - 0.09, h + 0.3, z - 0.06, 0.07)
  }
  for (const x of [-0.31, 0.33]) ac(s, x, h + 0.012, z + 0.1, 0.17)
  if (v === 1) solar(s, 0.33, h + 0.012, z - 0.1, 0.24, 1)
  estate(s, z + d / 2, random, v)
  shine(shine(s, -0.6, -0.1, 1, '#ffc98a', 0.6), 0.6, -0.1, 1, '#ffc98a', 0.6)
}

/** Galeriowiec: korytarze na zewnątrz, więc każdy wie, kto do kogo chodzi */
function galeriowiec(s: Shape, random: Random): void {
  const [floors, step, w, d, z] = [7, 0.45, 1.8, 0.6, -0.55]
  const h = floors * step + 0.16
  lawn(s, 0, 0, 1.99, 1.99, '#83b346')
  shell(s, 0, 0, z, w, h, d, '#dcd6c8', '#c9a48a')
  const f = wallOf(0, z, w, d, 0)
  const accent = ['#c67c5b', '#d3a549', '#7f9f9a', '#a4b89d'] as const
  for (let row = 0; row < floors; row++) {
    const y = 0.16 + row * step
    slab(s, f, 0, y - 0.03, w + 0.04, 0.035, 0.17, '#c4beb0')
    slab(s, f, 0, y + 0.13, w + 0.04, 0.016, 0.016, T.stal, {from: 0.15})
    for (let i = 0; i < 9; i++) slab(s, f, (i / 8 - 0.5) * w, y, 0.015, 0.14, 0.012, T.stal, {from: 0.152, bottom: false})
    for (let i = 0; i < 8; i++)
      if ((i * 3 + row * 5) % 4) plate(s, f, ((i + 0.5) / 8 - 0.5) * w, y + 0.015, w / 8 - 0.03, 0.105, nth(accent, i + row * 2), 0.16)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6 - 0.5) * w
      slab(s, f, a - 0.07, y, 0.09, 0.3, 0.012, nth(['#7a3b35', '#3f5a4a', '#33506b', '#8a5a34'], i * 2 + row), {bottom: false})
      pane(s, f, a + 0.065, y + 0.1, 0.12, 0.17, random, {frame: T.biel, lit: 0.6})
    }
  }
  panes(
    s,
    wallOf(0, z, w, d, 2),
    spread(10, w * 0.97),
    Array.from({length: floors}, (_, i) => 0.27 + i * step),
    0.12,
    0.19,
    random,
    {frame: T.biel, lit: 0.55}
  )
  // Wieża schodowa z dyktą zamiast jednej szyby
  const tz = z + d / 2 + 0.12
  const tower = wallOf(0.62, tz, 0.3, 0.3, 0)
  shell(s, 0.62, 0, tz, 0.3, h + 0.35, 0.3, '#c67c5b')
  flatRoof(s, 0.62, h + 0.35, tz, 0.3, 0.3, '#dcd6c8', {h: 0.04})
  glass(s, q => {
    for (let i = 0; i < floors; i++)
      plate(q, tower, 0, 0.5 + i * step, 0.17, 0.34, i === 3 ? '#c9a06a' : '#7ea6b8', 0.008, i === 3 ? 0 : 0.8)
  })
  door(s, tower, 0, T.stal, {wide: 0.15, h: 0.34, roof: '#cf3a2e'})
  roofSign(s, 0.62, h + 0.39, tz, 'WINDA', 0.1, '#ffb74a')
  flatRoof(s, 0, h, z, w, d, '#c4beb0', {h: 0.07})
  clutter(s, -0.2, h + 0.012, z, w - 0.6, d - 0.14, random, 0.65)
  estate(s, z + d / 2 + 0.17, random, 0)
}

/** Socrealizm: gzymsy, kolumny i sklep mięsny z arkadami, w którym jest dziś ksero */
function socreal(s: Shape, random: Random): void {
  const [paint, trim, pale] = ['#d9cbb0', '#c0ae8e', '#efe6d0']
  lawn(s, 0, 0, 1.99, 1.99)
  paving(s, 0, 0.3, 1.99, 0.6, 0.2, '#c4bba8', 0)
  const [step, floors, z, d] = [0.47, 4, -0.36, 0.66]
  const h = 0.62 + floors * step
  shell(s, 0, 0, z, 1.88, h, d, paint)
  const f = wallOf(0, z, 1.88, d, 0)
  plate(s, f, 0, 0, 1.88, 0.6, trim, 0.003)
  slab(s, f, 0, 0.58, 1.9, 0.045, 0.05, pale)
  // Arkady
  for (const x of [-0.78, -0.52, -0.26, 0.26, 0.52, 0.78]) {
    s.box(x, 0, z + d / 2 + 0.1, 0.07, 0.5, 0.07, pale).box(x, 0.48, z + d / 2 + 0.1, 0.1, 0.03, 0.1, pale)
  }
  for (const x of [-0.52, 0.52]) {
    s.box(x, 0.51, z + d / 2 + 0.09, 0.66, 0.09, 0.16, trim, {top: pale, bottom: true})
    shopfront(s, f, x, 0.01, 0.6, 0.42, '#6a4a34', {door: x + 0.06, goods: ['#cf3a2e', '#e0b04a', '#7fb347', '#f2eee4']})
  }
  sign(s, wall(-0.52, z + d / 2 + 0.17, 0), 'SAM', 0, 0.555, 0.06, null, '#cf3a2e', {neon: 1})
  sign(s, wall(0.52, z + d / 2 + 0.17, 0), 'KSERO', 0, 0.555, 0.06, null, '#2f8a5c', {neon: 1})
  door(s, f, 0, '#5a3a26', {wide: 0.2, h: 0.44, frame: pale})
  for (let row = 0; row < floors; row++) {
    const y = 0.64 + row * step
    panes(s, f, [-0.82, -0.6, -0.38, 0.38, 0.6, 0.82], [y + 0.09], 0.12, 0.25, random, {frame: pale, bars: [1, 1], sill: pale})
    pane(s, f, 0, y + 0.05, 0.2, 0.3, random, {frame: pale, bars: [2, 1]})
    if (row % 2 === 0) balcony(s, f, 0, y + 0.03, 0.36, '#8a7a62', {deep: 0.13, rail: 'prety', stuff: 1})
  }
  for (const x of [-0.17, 0.17]) slab(s, f, x, 0.62, 0.07, h - 0.72, 0.03, pale)
  panes(
    s,
    wallOf(0, z, 1.88, d, 2),
    spread(8, 1.8),
    Array.from({length: floors + 1}, (_, i) => 0.18 + i * step),
    0.12,
    0.23,
    random,
    {frame: pale, lit: 0.5}
  )
  for (const k of [1, 3] as const)
    panes(
      s,
      wallOf(0, z, 1.88, d, k),
      [-0.18, 0.18],
      Array.from({length: floors}, (_, i) => 0.73 + i * step),
      0.12,
      0.23,
      random,
      {frame: pale}
    )
  slab(s, f, 0, h - 0.07, 1.92, 0.04, 0.05, trim)
  slab(s, f, 0, h - 0.03, 1.94, 0.045, 0.09, pale)
  gableRoof(s, 0, h, z, 1.88, 0.4, d, '#b8613f', {wall: paint, eave: 0.08, verge: 0.03})
  // Robotnik i rolnik od siedemdziesięciu lat nie mogą się dogadać, kto stoi po lewej
  shell(s, 0, h, z + 0.18, 0.5, 0.34, 0.36, paint)
  gableRoof(s, 0, h + 0.34, z + 0.18, 0.5, 0.16, 0.36, '#b8613f', {along: 'z', wall: pale, eave: 0.04, verge: 0.04})
  for (const x of [-0.12, 0.12]) figure(s, x, z + 0.39, 0.24, '#c9bda2', {y: h + 0.02, head: '#c9bda2', hair: '#b0a387'})
  for (const x of [-0.7, 0.45, 0.7]) s.box(x, h + 0.22, z - 0.12, 0.13, 0.28, 0.1, '#a8674f', {top: T.czern})
  antenna(s, -0.45, h + 0.4, z, 0.36)
  for (const x of [-0.72, 0.72]) tree(s, x, 0.7, 0.85, Math.round(x * 5) + 9)
  for (const x of [-0.3, 0.3]) {
    bench(s, x, 0.55, 0)
    flowers(s, x, 0.76, 0.34, 0.18, 5)
  }
  globe(s, -0.5, 0.42, 0.5)
  globe(s, 0.5, 0.42, 0.5)
  shine(shine(s, -0.5, 0.3, 1.8, '#ffc27a', 1.1), 0.5, 0.3, 1.8, '#ffc27a', 1.1)
}

/** Apartamentowiec „Zielony Zakątek”: szkło, tarasy i ochroniarz, choć nie ma czego chronić */
function apartament(s: Shape, random: Random): void {
  paving(s, 0, 0, 1.99, 1.99, 0.25, '#bdb9b0', 0)
  const white = '#ece8de'
  const wood = '#a8753f'
  const stack = [
    {x: 0, z: -0.3, w: 1.84, d: 1.1, n: 3},
    {x: -0.2, z: -0.38, w: 1.4, d: 0.94, n: 2},
    {x: -0.36, z: -0.46, w: 1.02, d: 0.76, n: 2}
  ]
  let y = 0
  for (const [k, b] of stack.entries()) {
    const h = b.n * 0.46 + (k ? 0 : 0.1)
    shell(s, b.x, y, b.z, b.w, h, b.d, white)
    for (const side of [0, 1, 2, 3] as const) {
      const q = wallOf(b.x, b.z, b.w, b.d, side, y)
      const long = side % 2 ? b.d : b.w
      const n = Math.round(long / 0.3)
      for (let row = 0; row < b.n; row++) {
        const p = row * 0.46 + (k ? 0.06 : 0.16)
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n - 0.5) * long
          const kind = (i * 7 + row * 3 + k) % 4
          if (side === 0 && !k && !row && Math.abs(a) < 0.2) continue
          if (kind === 3) slab(s, q, a, p, 0.13, 0.27, 0.012, wood, {bottom: false})
          else glass(s, w => plate(w, q, a, p, kind === 1 ? 0.22 : 0.15, 0.27, T.szyba, 0.01, random() < 0.7 ? 1 : 0))
          if (side === 0 && kind === 1 && (row || k))
            balcony(s, q, a, p - 0.01, 0.28, '#a9c8d2', {deep: 0.13, rail: 'szklo', stuff: random() < 0.5 ? 1 : 0})
        }
        if (row) slab(s, q, 0, row * 0.46 + (k ? -0.02 : 0.08), long + 0.02, 0.03, 0.02, '#d4cfc3')
      }
    }
    y += h
    flatRoof(s, b.x, y, b.z, b.w, b.d, white, {h: 0.06, floor: k === 2 ? '#7f7e84' : '#c9b48e'})
  }
  // Tarasy, na które wszyscy mają kredyt
  const [low, mid] = [1.492, 2.412]
  parasol(s, 0.7, -0.2, 0.15, T.czerwien, T.biel, 0.34, low)
  table(s, 0.7, -0.2, T.biel, low)
  for (const [x, z] of [
    [0.8, -0.65],
    [0.66, 0.1],
    [0.36, 0.14]
  ] as const) {
    s.box(x, low, z, 0.13, 0.08, 0.13, T.grafit).ico(x, low + 0.14, z, 0.085, ['#5f9636', '#6fa53c'], {jag: 0.15, seed: Math.round(x * 9)})
  }
  parasol(s, 0.33, -0.3, 0.13, T.zolty, T.biel, 0.3, mid)
  solar(s, -0.36, y + 0.012, -0.36, 0.7, 2)
  ac(s, -0.62, y + 0.012, -0.68, 0.2)
  ac(s, -0.2, y + 0.012, -0.68, 0.2)
  const f = wallOf(0, -0.3, 1.84, 1.1, 0)
  door(s, f, 0, '#33363f', {wide: 0.24, h: 0.42, step: false})
  slab(s, f, 0, 0.47, 0.5, 0.03, 0.16, wood)
  sign(s, wall(0, 0.41, 0), 'ZIELONY ZAKĄTEK', 0, 0.53, 0.05, null, '#ffe6b0', {neon: 0.9})
  // Jedyna zieleń w zakątku
  hedge(s, -0.94, 0.94, -0.2, 0.94, 0.13)
  hedge(s, 0.2, 0.94, 0.94, 0.94, 0.13)
  for (const x of [-0.8, -0.45, 0.45, 0.8]) {
    s.box(x, 0, 0.58, 0.2, 0.09, 0.2, T.grafit, {top: T.ziemia})
    tree(s, x, 0.58, 0.62, Math.round(x * 11) + 20, 'topola', 0.06)
  }
  s.box(0.3, 0, 0.83, 0.17, 0.26, 0.15, '#dfe3e6', {top: T.stal})
  plate(s, wall(0.3, 0.905, 0), 0, 0.12, 0.12, 0.09, T.szyba, 0.006, 1)
  s.box(0.03, 0.1, 0.86, 0.36, 0.02, 0.02, T.czerwien, {bottom: true})
  globe(s, -0.2, 0.7, 0.34)
  shine(shine(s, 0, 0.45, 1.5, '#ffd9a0', 0.9), 0.7, 0.4, 1.1, '#ffd9a0', 0.5)
}

/** Punktowiec: krótki, wysoki, w pasy; pod nim garaże, w których powstają zespoły rockowe */
function punktowiec(s: Shape, random: Random): void {
  lawn(s, 0, 0, 1.99, 1.99, '#90bf52')
  const [step, floors, x, z, w] = [0.45, 8, -0.36, -0.38, 1.06]
  const h = floors * step + 0.2
  const [a, b] = ['#cfd3cf', '#7f9f9a']
  shell(s, x, 0, z, w, h, w, a)
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, w, side)
    plate(s, q, -0.28, 0.2, 0.34, h - 0.2, b, 0.003)
    plate(s, q, 0.36, 0.2, 0.2, h - 0.2, '#d3a549', 0.003)
    for (let row = 0; row < floors; row++) {
      const y = 0.2 + row * step
      panes(s, q, [0.08, 0.36], [y + 0.1], 0.13, 0.2, random, {frame: T.biel, lit: 0.6})
      if (side === 0 && !row) continue
      pane(s, q, -0.28, y + 0.04, 0.2, 0.26, random, {frame: T.biel, lit: 0.6})
      if (side !== 2)
        balcony(s, q, -0.28, y, 0.36, nth(['#f2eee4', '#c67c5b', '#dfe3da'], row + side), {
          deep: 0.1,
          rail: 'plyta',
          h: 0.12,
          stuff: Math.floor(random() * 6)
        })
    }
  }
  door(s, wallOf(x, z, w, w, 0), -0.28, '#5a3a26', {wide: 0.18, h: 0.36, roof: '#cf3a2e'})
  flatRoof(s, x, h, z, w, w, '#dcd6c8', {h: 0.08})
  s.box(x, h, z, 0.42, 0.28, 0.38, a, {top: '#66656c'})
  // Kartka „winda nieczynna” z ostatniego poniedziałku
  plate(s, wall(x, z + 0.19, 0, h), 0, 0.09, 0.08, 0.11, T.zolty)
  s.box(x + 0.1, h + 0.28, z, 0.02, 0.75, 0.02, T.biel)
  for (const k of [0.45, 0.65, 0.85]) s.box(x + 0.1, h + 0.28 + k * 0.7, z, 0.12, 0.014, 0.014, T.czerwien, {bottom: true})
  neon(s, q => q.box(x + 0.1, h + 1.03, z, 0.04, 0.04, 0.04, '#ff4a35'))
  tank(s, x - 0.36, h + 0.012, z - 0.34, 0.1, 0.3, '#8b94a1')
  for (const [p, q] of [
    [0.36, 0.36],
    [0.38, -0.34],
    [-0.34, 0.34]
  ] as const)
    dish(s, x + p, h + 0.16, z + q, 0.09)
  // Garaże blaszaki
  for (let i = 0; i < 4; i++) {
    const c = nth(['#7a8a9a', '#a8674f', '#8a9a7a', '#b9a88a'], i)
    const [gx, gz] = [0.7, -0.78 + i * 0.32]
    s.box(gx, 0, gz, 0.5, 0.3, 0.3, c, {top: shade(c, 0.7)})
    const q = wall(gx - 0.25, gz, -Math.PI / 2)
    plate(s, q, 0, 0, 0.23, 0.25, shade(c, 1.2))
    plate(s, q, 0, 0, 0.008, 0.25, shade(c, 0.6), 0.009)
  }
  patch(s, 0.32, -0.3, 0.24, 1.3, '#8f8c88')
  patch(s, 0, 0.42, 1.98, 0.13, T.plyta)
  patch(s, x - 0.28, 0.28, 0.2, 0.2, T.plyta)
  parked(s, 0.33, -0.2, Math.PI / 2, 2, 0.8)
  swings(s, -0.55, 0.74)
  tree(s, 0.05, 0.73, 1, 6)
  tree(s, 0.8, 0.74, 0.85, 9)
  bench(s, 0.42, 0.62, 0)
  bin(s, 0.58, 0.62)
  for (let i = 0; i < 3; i++) thuja(s, 0.28 + i * 0.13, 0.9, 0.26, i)
  shine(s, x - 0.28, 0.35, 1.1, '#ffc98a', 0.7)
}

export const blok = variants(7, (v, random) => {
  const s = new Shape()
  if (v < 3) plyta(s, v, random)
  else [galeriowiec, socreal, apartament, punktowiec][v - 3]!(s, random)
  return s
})

/** Rower przy stojaku, przodem do +Z; bez koła, jeśli stoi tu od września */
function bike(s: Shape, x: number, z: number, color: string, whole: boolean): void {
  for (const k of whole ? [-0.055, 0.055] : [-0.055]) {
    const ring = Array.from(
      {length: 7},
      (_, j) => [x, 0.05 + Math.sin((j / 6) * Math.PI * 2) * 0.042, z + k + Math.cos((j / 6) * Math.PI * 2) * 0.042] as const
    )
    s.tube(ring, 0.006, T.czern, {sides: 3, caps: false})
  }
  s.tube(
    [
      [x, 0.05, z - 0.055],
      [x, 0.11, z - 0.02],
      [x, 0.11, z + 0.03],
      [x, 0.05, z + 0.055]
    ],
    0.007,
    color,
    {sides: 3, caps: false}
  )
  s.box(x, 0.125, z + 0.035, 0.05, 0.008, 0.008, T.czern, {bottom: true}).box(x, 0.12, z - 0.025, 0.018, 0.01, 0.03, T.czern, {
    bottom: true
  })
}

/** Akademik: głośno do trzeciej, cicho od ósmej, winda nieczynna zawsze */
export const akademik = variants(2, (v, random) => {
  const s = new Shape()
  const [a1, a2, a3] = v ? (['#c95b4f', '#e6b84a', '#4f8a8b'] as const) : (['#5a7fb0', '#e58a4a', '#8fae6a'] as const)
  const accent = [a1, a2, a3]
  lawn(s, 0, 0, 1.99, 1.99)
  const [floors, step, w, d, z] = [5, 0.44, 1.86, 0.62, -0.58]
  const h = floors * step + 0.18
  shell(s, 0, 0, z, w, h, d, '#e6e1d4')
  for (const side of [0, 2] as const) {
    const q = wallOf(0, z, w, d, side)
    for (let row = 0; row < floors; row++) {
      for (const [i, a] of spread(9, w * 0.98).entries()) {
        if (side === 0 && !row && Math.abs(a) < 0.25) continue
        const y = 0.18 + row * step
        plate(s, q, a, y + 0.02, 0.19, 0.38, nth(accent, i * 2 + row * 3), 0.003)
        pane(s, q, a, y + 0.13, 0.14, 0.2, random, {frame: T.biel, lit: 0.85})
        // Z parapetu suszy się wszystko, co nie zmieściło się w pralni
        if (side === 0 && random() < 0.16)
          plate(s, q, a, y - 0.03, 0.11, 0.16, nth(['#cf3a2e', '#f2eee4', '#2f78b0', '#f0bf2a'], i + row), 0.02)
      }
    }
  }
  const f = wallOf(0, z, w, d, 0)
  glass(s, q => slab(q, f, 0, 0, 0.5, 0.5, 0.14, '#86aebd', {glow: 1}))
  slab(s, f, 0, 0.5, 0.58, 0.05, 0.2, a1)
  sign(s, wall(0, z + d / 2 + 0.16, 0), 'AKADEMIK', 0, 0.6, 0.075, a1, '#fff3d6', {wide: 0.58, neon: 0.9})
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    plate(s, q, 0, 0.2, 0.44, h - 0.35, nth(accent, k), 0.004)
    panes(
      s,
      q,
      [0],
      Array.from({length: floors}, (_, i) => 0.31 + i * step),
      0.13,
      0.2,
      random,
      {frame: T.biel}
    )
  }
  flatRoof(s, 0, h, z, w, d, '#cfc9ba', {h: 0.09})
  // Kanapa i grill na dachu: wstęp surowo wzbroniony
  s.box(-0.55, h + 0.012, z, 0.3, 0.07, 0.13, '#a8506a').box(-0.55, h + 0.08, z - 0.05, 0.3, 0.08, 0.04, '#b9627a')
  figure(s, -0.62, z + 0.01, 0.24, '#2f78b0', {y: h + 0.05})
  figure(s, -0.3, z + 0.14, 0.27, '#f0bf2a', {y: h + 0.012, hair: '#c9574b'})
  parasol(s, -0.36, z - 0.05, 0.14, T.zolty, T.czerwien, 0.34, h + 0.012)
  clutter(s, 0.42, h + 0.012, z, 0.9, 0.46, random, 0.8)
  neon(s, q => {
    for (let i = 0; i < 9; i++)
      q.box(
        -0.88 + i * 0.1,
        h + 0.2 - Math.sin((i / 8) * Math.PI) * 0.05,
        z + 0.29,
        0.02,
        0.025,
        0.02,
        nth(['#ff6a4a', '#ffd24a', '#5ad08a', '#5ab0ff'], i)
      )
  })
  patch(s, 0, -0.1, 1.98, 0.14, T.plyta)
  patch(s, 0, 0.42, 0.22, 1.1, T.plyta)
  s.box(-0.535, 0.03, 0.22, 0.56, 0.012, 0.012, T.stal, {bottom: true})
  for (let i = 0; i < 6; i++) bike(s, -0.76 + i * 0.09, 0.22, nth(['#cf3a2e', '#2f78b0', '#f0bf2a', '#2f8a5c'], i), (i + 1) % 3 > 0)
  // Boisko do siatkówki plażowej, najbliższa plaża: 300 km
  patch(s, 0.56, 0.5, 0.72, 0.62, '#e6d3a0')
  for (const k of [0.24, 0.88]) s.box(k, 0, 0.5, 0.02, 0.36, 0.02, T.stal)
  s.box(0.56, 0.24, 0.5, 0.62, 0.11, 0.008, '#e9ecee', {bottom: true})
  figure(s, 0.45, 0.34, 0.25, a2)
  figure(s, 0.68, 0.66, 0.25, a3)
  tree(s, -0.72, 0.66, 0.95, 5)
  tree(s, -0.36, 0.78, 0.75, 8)
  bench(s, -0.3, 0.42, 0)
  dumpsters(s, -0.85, 0.42, 1)
  globe(s, 0.16, 0.86, 0.4)
  shine(shine(s, 0, 0, 1.6, '#ffd08a', 1), 0.16, 0.86, 1.1)
  return s
})

// --- Wieżowce ---

/** Czerwone światła ostrzegawcze i iglica */
function mast(s: Shape, x: number, y: number, z: number, h: number): void {
  s.box(x, y, z, 0.05, h * 0.4, 0.05, '#c3c7c9').box(x, y + h * 0.4, z, 0.026, h * 0.6, 0.026, T.czerwien)
  s.box(x, y + h * 0.6, z, 0.028, h * 0.14, 0.028, T.biel)
  neon(s, q => q.box(x, y + h, z, 0.04, 0.05, 0.04, '#ff4a35'))
}

function plaza(s: Shape, random: Random, color = '#c4bfb4'): void {
  paving(s, 0, 0, 1.99, 1.99, 0.25, color, 0)
  for (const x of [-0.78, 0.78]) {
    s.box(x, 0, 0.78, 0.24, 0.09, 0.24, T.grafit, {top: T.ziemia})
    tree(s, x, 0.78, 0.75, Math.round(x * 7) + 9, 'kula', 0.06)
  }
  bench(s, -0.38, 0.86, 0)
  bench(s, 0.38, 0.86, 0)
  globe(s, -0.58, 0.74, 0.42)
  globe(s, 0.58, 0.74, 0.42)
  if (random() < 0.7) figure(s, 0.16, 0.8, 0.3, T.granat)
  shine(shine(s, -0.58, 0.74, 1.2), 0.58, 0.74, 1.2)
}

/** Szyby w kratę na całej ścianie, każda gaśnie osobno */
function curtain(
  s: Shape,
  w: Wall,
  wide: number,
  y: number,
  h: number,
  cols: number,
  rows: number,
  color: string,
  random: Random,
  lit = 0.55
): void {
  const [cw, ch] = [wide / cols, h / rows]
  glass(s, q => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = 0.94 + ((c * 3 + r * 5) % 4) * 0.045
        plate(q, w, (c + 0.5) * cw - wide / 2, y + r * ch + ch * 0.12, cw * 0.88, ch * 0.76, shade(color, k), 0.01, random() < lit ? 1 : 0)
      }
    }
  })
}

/** Szklany biurowiec ze ściętym rogiem i spadzistym szczytem */
function szklany(s: Shape, random: Random): void {
  plaza(s, random)
  const [z, w, h] = [-0.24, 1.24, 7.4]
  const m = w / 2
  const c = 0.3
  const plan: [number, number][] = [
    [-m, z + m],
    [m - c, z + m],
    [m, z + m - c],
    [m, z - m],
    [-m, z - m]
  ]
  s.prism(plan, 0, h, '#2f4558', {top: '#5a5f68'})
  const faces: [Wall, number, number][] = [
    [wall(-c / 2, z + m, 0), w - c, 6],
    [wall(m - c / 2, z + m - c / 2, Math.PI / 4), c * Math.SQRT2, 2],
    [wall(m, z - c / 2, Math.PI / 2), w - c, 6],
    [wall(0, z - m, Math.PI), w, 7],
    [wall(-m, z, -Math.PI / 2), w, 7]
  ]
  for (const [q, wide, n] of faces) {
    curtain(s, q, wide * 0.98, 0.62, h - 0.66, n, 17, '#6f9fb8', random)
    for (const y of [0.58, 2.8, 5.05]) slab(s, q, 0, y, wide + 0.01, 0.06, 0.03, '#dfe6ea')
    for (const a of [-wide / 2, wide / 2]) slab(s, q, a * 0.985, 0.6, 0.03, h - 0.6, 0.03, '#dfe6ea', {bottom: false})
  }
  // Szczyt: szklany klin, pod którym zarząd trzyma palmę
  const lift = (x: number): number => h + 0.1 + (x + m) * 0.55
  glass(s, q => {
    for (let i = 0; i < plan.length; i++) {
      const [ax, az] = plan[i]!
      const [bx, bz] = plan[(i + 1) % plan.length]!
      q.quad([ax, h, az], [bx, h, bz], [bx, lift(bx), bz], [ax, lift(ax), az], '#7fb0c6', 0.7)
      const [cx, cz, dx, dz] = [ax * 0.96, z + (az - z) * 0.96, bx * 0.96, z + (bz - z) * 0.96]
      q.quad([dx, h, dz], [cx, h, cz], [cx, lift(ax), cz], [dx, lift(bx), dz], '#3f5a6c')
      q.quad([ax, lift(ax), az], [bx, lift(bx), bz], [dx, lift(bx), dz], [cx, lift(ax), cz], '#dfe6ea')
    }
  })
  s.box(-0.2, h, z - 0.1, 0.5, 0.2, 0.5, '#c3c7c9', {top: T.stal})
  ac(s, 0.3, h + 0.005, z - 0.35, 0.24)
  s.box(0.2, h, z + 0.2, 0.12, 0.06, 0.12, T.grafit, {top: T.ziemia})
  tree(s, 0.2, z + 0.2, 0.42, 4, 'kula', h + 0.04)
  const f = wall(-c / 2, z + m, 0)
  glass(s, q => slab(q, f, 0, 0, 0.8, 0.5, 0.05, '#a9cdd8', {glow: 1}))
  slab(s, f, 0, 0.5, 0.94, 0.05, 0.26, '#dfe6ea')
  sign(s, wall(m, z - c / 2, Math.PI / 2, h), 'SYNERGIA', 0, 0.32, 0.12, null, '#7fe0ff', {neon: 1})
  mast(s, m - 0.12, h, z - m + 0.12, 1.7)
  shine(s, 0, 0.6, 2.2, '#bfe6ff', 1)
}

/** Brutalizm: beton, żebra i okna jak strzelnice; konserwator zabytków już się nim interesuje */
function brutal(s: Shape, random: Random): void {
  plaza(s, random, '#b0aca2')
  const [z, w, d, h] = [-0.26, 1.3, 1.02, 6.4]
  const c = '#b3aea3'
  for (const [x, k] of [
    [-0.46, -0.6],
    [0.46, -0.6],
    [-0.46, 0.08],
    [0.46, 0.08]
  ] as const)
    s.box(x, 0, k, 0.2, 0.62, 0.2, shade(c, 0.85), {taper: 1.35})
  glass(s, q => q.box(0, 0, z, 0.8, 0.6, 0.6, '#86aebd', {glow: 1}))
  s.box(0, 0.6, z, w + 0.1, 0.14, d + 0.1, shade(c, 0.92), {bottom: true})
  shell(s, 0, 0.74, z, w, h - 0.74, d, shade(c, 0.8))
  const rows = 12
  const step = (h - 0.9) / rows
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    const long = side % 2 ? d : w
    const n = side % 2 ? 4 : 5
    for (let i = 0; i <= n; i++) slab(s, q, (i / n - 0.5) * (long - 0.05), 0.74, 0.06, h - 0.74, 0.09, c, {bottom: false})
    for (let r = 0; r < rows; r++) {
      const y = 0.8 + r * step
      slab(s, q, 0, y - 0.03, long, 0.08, 0.06, shade(c, 0.94))
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n - 0.5) * (long - 0.05)
        glass(s, g => plate(g, q, a, y + 0.1, 0.16, step - 0.18, T.szybaC, 0.006, random() < 0.55 ? 1 : 0))
        if ((i + r * 2 + side) % 7 === 0) slab(s, q, a, y + 0.05, 0.19, 0.14, 0.13, nth(['#c67c5b', '#d3a549', '#7f9f9a'], r + i))
      }
    }
  }
  s.box(0, h, z, w + 0.24, 0.24, d + 0.24, c, {bottom: true, top: shade(c, 0.8)})
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w + 0.24, d + 0.24, side, h)
    for (let i = 0; i < 6; i++) plate(s, q, ((i + 0.5) / 6 - 0.5) * (side % 2 ? d : w), 0.05, 0.11, 0.12, '#4b4a48')
  }
  s.box(-0.2, h + 0.24, z, 0.5, 0.34, 0.46, shade(c, 0.9), {top: T.stal})
  helipad(s, 0.36, h + 0.24, z, 0.3)
  dish(s, -0.42, h + 0.74, z + 0.1, 0.17)
  mast(s, -0.24, h + 0.58, z - 0.1, 1)
  sign(s, wall(0, z + d / 2 + 0.05, 0), 'URZĄD OD URZĘDÓW', 0, 0.67, 0.055, null, '#3a3835', {neon: 0.1})
  // Rzeźba, o której nikt nie wie, co przedstawia
  s.tube(
    [
      [0.4, 0, 0.5],
      [0.32, 0.3, 0.5],
      [0.52, 0.44, 0.46],
      [0.46, 0.2, 0.42],
      [0.62, 0, 0.48]
    ],
    0.035,
    '#c9574b'
  )
  shine(s, 0, 0.35, 1.8, '#ffd0a0', 0.9)
}

/** Pałac w wersji dla mniejszego miasta: attyki, iglica i widok na wszystko poza nim samym */
function palac(s: Shape, random: Random): void {
  paving(s, 0, 0, 1.99, 1.99, 0.25, '#cfc6b2', 0)
  const [c, e, z] = ['#dcc9a2', '#efe0c0', -0.1]
  const crown = (y: number, w: number, d: number): void => {
    s.box(0, y, z, w + 0.05, 0.05, d + 0.05, e, {bottom: true})
    const n = Math.round(w / 0.17)
    for (let i = 0; i <= n; i++) {
      for (const m of [-1, 1]) {
        s.box((i / n - 0.5) * w, y + 0.05, z + (m * d) / 2, 0.05, 0.11, 0.05, e, {taper: 0.4})
        if (i && i < n) s.box((m * w) / 2, y + 0.05, z + (i / n - 0.5) * d, 0.05, 0.11, 0.05, e, {taper: 0.4})
      }
    }
  }
  const tier = (y: number, w: number, d: number, h: number, cols: number, rows: number): void => {
    shell(s, 0, y, z, w, h, d, c)
    for (const side of [0, 1, 2, 3] as const) {
      const q = wallOf(0, z, w, d, side, y)
      const long = side % 2 ? d : w
      const n = side % 2 ? Math.max(2, Math.round((cols * d) / w)) : cols
      const ch = (h - 0.06) / rows
      for (let i = 0; i <= n; i++) slab(s, q, (i / n - 0.5) * (long - 0.04), 0, 0.045, h, 0.035, e, {bottom: false})
      for (let i = 0; i < n; i++)
        for (let r = 0; r < rows; r++)
          pane(s, q, ((i + 0.5) / n - 0.5) * (long - 0.04), 0.06 + r * ch, Math.min(0.1, (long / n) * 0.55), ch * 0.66, random, {lit: 0.6})
    }
    crown(y + h, w, d)
  }
  tier(0, 1.84, 1.36, 0.95, 9, 2)
  tier(1, 1.3, 1, 0.95, 7, 2)
  tier(2, 0.86, 0.76, 3.5, 5, 9)
  tier(5.55, 0.58, 0.54, 0.95, 3, 2)
  for (const [x, k] of [
    [-0.78, -0.62],
    [0.78, -0.62],
    [-0.78, 0.42],
    [0.78, 0.42]
  ] as const) {
    s.box(x, 1, k, 0.2, 0.38, 0.2, c, {top: e})
    spire(s, x, 1.38, k, 0.14, 0.3, '#8f9a8a', 4)
  }
  // Zegar i iglica
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, 0.6, 0.56, side, 5.55)
    s.as({glow: 1, season: 'czysty'}, g => {
      for (let i = 0; i < 9; i++) {
        const [t, u] = [(i / 9) * Math.PI * 2, ((i + 1) / 9) * Math.PI * 2]
        g.tri(
          on(q, 0, 0.66, 0.03),
          on(q, Math.cos(t) * 0.17, 0.66 + Math.sin(t) * 0.17, 0.03),
          on(q, Math.cos(u) * 0.17, 0.66 + Math.sin(u) * 0.17, 0.03),
          '#fbf3dc',
          1
        )
      }
    })
    plate(s, q, 0, 0.66, 0.022, 0.13, T.czern, 0.036)
    plate(s, q, 0.045, 0.65, 0.1, 0.022, T.czern, 0.036)
  }
  s.box(0, 6.55, z, 0.36, 0.41, 0.34, e, {taper: 0.8})
  s.cylinder(0, 6.96, z, 0.12, 0.25, c, {sides: 8})
  spire(s, 0, 7.2, z, 0.14, 1.5, '#c9a94a', 8)
  neon(s, q => q.box(0, 8.66, z, 0.05, 0.05, 0.05, '#ff4a35'))
  const f = wallOf(0, z, 1.84, 1.36, 0)
  for (let i = 0; i < 6; i++) s.cylinder(-0.35 + i * 0.14, 0, z + 0.78, 0.028, 0.6, e, {sides: 7})
  s.box(0, 0.6, z + 0.75, 0.86, 0.08, 0.16, e, {bottom: true})
  s.box(0, 0, z + 0.76, 0.9, 0.05, 0.24, '#bdb39c')
  door(s, f, 0, '#5a3a26', {wide: 0.2, h: 0.46, step: false})
  for (const x of [-0.72, 0.72]) {
    s.box(x, 0, 0.82, 0.13, 0.22, 0.13, '#bdb39c')
    figure(s, x, 0.82, 0.32, '#c9bda2', {y: 0.22, head: '#c9bda2', hair: '#b0a387'})
  }
  for (const x of [-0.42, 0.42]) flowers(s, x, 0.87, 0.34, 0.12, 3)
  shine(shine(s, 0, 0.7, 2, '#ffd9a0', 1.2), 0, -0.1, 1.6, '#ffd9a0', 0.4)
}

/** Hotel-wieżowiec z neonem na dachu i windą na zewnątrz */
function neonowy(s: Shape, random: Random): void {
  plaza(s, random, '#bdb6b0')
  const [z, w, d, h] = [-0.3, 1.36, 0.78, 5.6]
  const pale = '#e6dfd2'
  shell(s, 0, 0, z, w, h, d, '#4a4660')
  const rows = 12
  const step = (h - 0.72) / rows
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    const long = side % 2 ? d : w
    const n = side % 2 ? 3 : 7
    for (let r = 0; r < rows; r++) {
      const y = 0.72 + r * step
      slab(s, q, 0, y - 0.02, long + 0.02, 0.035, 0.03, pale)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n - 0.5) * long
        glass(s, g => plate(g, q, a, y + 0.07, (long / n) * 0.72, step * 0.64, '#6a8fb0', 0.008, random() < 0.6 ? 1 : 0))
        if (side === 0 && (i + r) % 2) slab(s, q, a, y + 0.015, (long / n) * 0.86, 0.09, 0.08, pale)
      }
    }
  }
  // Panoramiczna winda
  const f = wallOf(0, z, w, d, 0)
  glass(s, q => slab(q, f, -0.48, 0.5, 0.24, h - 0.3, 0.14, '#9fd0dc', {glow: 0.5}))
  for (const a of [-0.6, -0.36]) slab(s, f, a, 0.4, 0.025, h - 0.1, 0.16, pale, {bottom: false})
  neon(s, q => slab(q, f, -0.48, 2.9, 0.18, 0.2, 0.01, '#ffd24a', {from: 0.141}), 0.8)
  shopfront(s, f, 0.12, 0, 0.9, 0.46, '#c9a23a', {door: 0.12, goods: ['#cf3a2e', '#f2eee4', '#c9a23a']})
  slab(s, f, 0.12, 0.54, 1, 0.07, 0.24, '#c9a23a')
  neon(s, q => {
    for (let i = 0; i < 8; i++) slab(q, f, -0.31 + i * 0.123, 0.555, 0.03, 0.03, 0.01, '#fff0c0', {from: 0.24})
  })
  // Pionowy neon na dwóch ścianach przy rogu
  for (const [x, p, turn] of [
    [0.55, z + d / 2 + 0.03, 0],
    [w / 2 + 0.03, z + d / 2 - 0.13, Math.PI / 2]
  ] as const) {
    slab(s, wall(x, p, turn), 0, 1.6, 0.21, 2.5, 0.05, '#2a2340')
    const face = wall(x + Math.sin(turn) * 0.05, p + Math.cos(turn) * 0.05, turn)
    for (const [i, c] of [...'LETOH'].entries()) sign(s, face, c, 0, 1.95 + i * 0.44, 0.18, null, '#ff7ad8', {neon: 1})
  }
  flatRoof(s, 0, h, z, w, d, pale, {h: 0.09})
  roofSign(s, 0, h + 0.012, z + 0.18, 'POLONEZ', 0.26, '#ff5a7a')
  s.box(0.4, h, z - 0.18, 0.36, 0.26, 0.3, '#6a6580', {top: T.stal})
  tank(s, -0.42, h + 0.012, z - 0.18, 0.15, 0.4)
  // Basen na dachu, bo morze daleko
  s.box(0, h + 0.012, z - 0.2, 0.3, 0.05, 0.2, T.biel)
  s.as({gloss: 0.9, season: 'czysty'}, q => q.box(0, h + 0.05, z - 0.2, 0.25, 0.016, 0.15, T.woda))
  shine(shine(s, 0.1, 0.45, 2, '#ffb0c0', 1.2), 0.8, 0, 1.6, '#ff6ad0', 0.8)
}

/** Kukurydza: okrągła wieża z balkonami jak ziarna */
function kukurydza(s: Shape, random: Random): void {
  lawn(s, 0, 0, 1.99, 1.99)
  const [z, r, h, n] = [-0.08, 0.6, 7, 12]
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, z, 0.9, 0.014, '#c4bfb4', {sides: 16}))
  s.cylinder(0, 0, z, r, h, '#d9b27c', {sides: n, top: '#5a5f68'})
  const rows = 15
  const step = (h - 0.7) / rows
  const k = r * Math.cos(Math.PI / n)
  for (let row = 0; row < rows; row++) {
    const y = 0.7 + row * step
    s.cylinder(0, y - 0.03, z, r + 0.03, 0.03, '#efe0c0', {sides: n})
    for (let i = 0; i < n; i++) {
      // Ściany walca z kit.ts zaczynają się od osi, więc środek ściany leży pół kroku dalej
      const a = ((i + 0.5) / n) * Math.PI * 2
      const q = wall(Math.cos(a) * k, z - Math.sin(a) * k, Math.PI / 2 + a)
      glass(s, g => plate(g, q, 0, y + 0.06, 0.2, step * 0.7, T.szyba, 0.008, random() < 0.6 ? 1 : 0))
      if ((i + row) % 2 === 0) slab(s, q, 0, y, 0.24, 0.13, 0.11, row % 5 === 2 ? '#e6a94a' : '#f2e2b8')
    }
  }
  s.cylinder(0, h, z, r + 0.05, 0.1, '#efe0c0', {sides: n, top: '#6a6d74'})
  s.cylinder(0, h + 0.1, z, 0.3, 0.32, '#d9b27c', {sides: 8, top: '#5a5f68'})
  // Restauracja, która się obracała, dopóki był prąd
  glass(s, q => q.cylinder(0, h + 0.42, z, 0.42, 0.2, '#86c0d0', {sides: n, glow: 1, r2: 0.46}))
  s.cylinder(0, h + 0.62, z, 0.5, 0.05, '#cf3a2e', {sides: n}).lathe(
    0,
    h + 0.67,
    z,
    [
      [0.48, 0],
      [0, 0.22]
    ],
    '#cf3a2e',
    n
  )
  mast(s, 0, h + 0.85, z, 1.2)
  glass(s, q => q.cylinder(0, 0.02, z, r + 0.07, 0.46, '#86aebd', {sides: n, glow: 1}))
  s.cylinder(0, 0.5, z, r + 0.2, 0.07, '#efe0c0', {sides: n})
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2
    s.box(Math.cos(a) * 0.76, 0, z - Math.sin(a) * 0.76, 0.03, 0.5, 0.03, '#efe0c0')
  }
  for (const [x, p] of [
    [-0.76, 0.76],
    [0.76, 0.76],
    [-0.78, -0.76],
    [0.78, -0.76]
  ] as const)
    tree(s, x, p, 0.85, Math.round(x * 9 + p * 4) + 15)
  bench(s, 0.35, 0.88, 0)
  flowers(s, -0.32, 0.9, 0.36, 0.14, 7)
  shine(s, 0, 0.55, 1.9, '#ffcf90', 1.1)
}

/** Przesunięte pudełka jak wieża z klocków, którą budował ktoś po kawie */
function pudelka(s: Shape, random: Random): void {
  plaza(s, random)
  const list = [
    {x: 0, z: -0.24, w: 1.24, h: 1.5, c: '#e9e4d8'},
    {x: 0.16, z: -0.3, w: 1.06, h: 1.4, c: '#c67c5b'},
    {x: -0.14, z: -0.2, w: 1.1, h: 1.45, c: '#d9dcdc'},
    {x: 0.1, z: -0.34, w: 0.98, h: 1.35, c: '#5f7f8f'},
    {x: -0.06, z: -0.26, w: 0.84, h: 1.2, c: '#e9e4d8'}
  ]
  let y = 0
  for (const [k, b] of list.entries()) {
    shell(s, b.x, y, b.z, b.w, b.h, b.w, b.c)
    if (k) s.box(b.x, y - 0.004, b.z, b.w, 0.004, b.w, shade(b.c, 0.7), {bottom: true})
    for (const side of [0, 1, 2, 3] as const) {
      const q = wallOf(b.x, b.z, b.w, b.w, side, y)
      const [rows, n] = [4, 5]
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i < n; i++) {
          if (!k && !r && side === 0 && i > 0 && i < 4) continue
          const wide = (i + r + k) % 3 ? 0.11 : 0.15
          glass(s, g =>
            plate(g, q, ((i + 0.5) / n - 0.5) * b.w * 0.97, 0.07 + (r * b.h) / rows, wide, 0.24, T.szyba, 0.01, random() < 0.6 ? 1 : 0)
          )
        }
        if (r) plate(s, q, 0, (r * b.h) / rows - 0.005, b.w, 0.012, shade(b.c, 0.8), 0.005)
      }
      if (side === 0 && k % 2) balcony(s, q, -b.w * 0.29, 0.37, 0.3, '#33363f', {deep: 0.13, stuff: 1})
    }
    y += b.h
    flatRoof(s, b.x, y, b.z, b.w, b.w, b.c, {h: 0.06, floor: k % 2 ? '#8fae6a' : '#a59f94'})
    // Na wystających półkach rosną drzewka
    const next = list[k + 1]
    if (next) {
      const px = b.x + (next.x > b.x ? -1 : 1) * (b.w / 2 - 0.09)
      for (const t of [-0.3, 0.05])
        s.ico(px, y + 0.14, b.z + t, 0.085, ['#6fa53c', '#5f9636'], {jag: 0.16, seed: k * 3 + Math.round(t * 10)})
    }
  }
  const f = wallOf(0, -0.24, 1.24, 1.24, 0)
  shopfront(s, f, 0, 0, 0.72, 0.38, '#33363f', {door: 0})
  slab(s, f, 0, 0.41, 0.84, 0.04, 0.2, '#c67c5b')
  helipad(s, -0.06, y + 0.012, -0.26, 0.32)
  mast(s, 0.26, y, -0.58, 0.8)
  shine(s, 0, 0.5, 1.9, '#ffd9a0', 1)
}

export const wiezowiec = variants(6, (v, random) => {
  const s = new Shape()
  ;[szklany, brutal, palac, neonowy, kukurydza, pudelka][v]!(s, random)
  return s
})
