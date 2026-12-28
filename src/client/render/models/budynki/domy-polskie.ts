import {Shape, shade} from '../../kit.ts'
import {
  antenna,
  balcony,
  bench,
  bin,
  bush,
  chimney,
  dish,
  door,
  dormer,
  fence,
  fenced,
  figure,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  hipRoof,
  laundry,
  lawn,
  letters,
  neon,
  nth,
  on,
  type Pane,
  pane,
  panes,
  parked,
  patch,
  paving,
  plate,
  shell,
  shine,
  sign,
  slab,
  spire,
  spread,
  T,
  thuja,
  tree,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam} from '../tools.ts'
import {boki, drzewko, kepa, krag, kura, lukowe, odmiany, rura, schodki, sznur, slupek, szczapy} from './czesci.ts'

// Domy, które każdy zna z okna pociągu. Kondygnacja 0.42, drzwi 0.42, a szerokość to prawie całe pole.

const WIN: Pane = {frame: T.biel, sill: T.biel, bars: [1, 0], lit: 0.75}
const ogrod = (s: Shape, v: number): Shape => lawn(s, 0, 0, 0.99, 0.99, nth([T.trawnik, '#83b346', '#90bf52'], v))

/** Kostka PRL: sześcian z tłuczonych talerzy, schody z lastryko i taras, na którym suszy się pranie */
export const kostkaprl = odmiany(
  3,
  (s, v, random) => {
    ogrod(s, v)
    const [x, z, w, d] = [-0.08, -0.14, 0.7, 0.62]
    const paint = nth(['#d8c7a4', '#c3c9bd', '#d6b596'], v)
    const h = 1
    shell(s, x, 0, z, w, 0.16, d, shade(paint, 0.62))
    shell(s, x, 0.16, z, w, h - 0.16, d, paint)
    const [f, r, b, l] = boki(x, z, w, d)
    // Elewacja z potłuczonych talerzy: każdy kawałek z innego wesela
    for (let i = 0; i < 26; i++) {
      const [a, y] = [-0.31 + ((i * 7) % 13) * 0.021, 0.2 + ((i * 5) % 17) * 0.044]
      plate(s, f, a, y, 0.026 + (i % 3) * 0.008, 0.024, nth(['#7a4a3a', '#efe6d2', '#4f7f8f', '#a8653f', '#3f5a4a'], i), 0.004)
    }
    panes(s, f, [-0.18], [0.27, 0.69], 0.2, 0.2, random, WIN)
    door(s, f, 0.17, T.drewnoC, {y: 0.16, h: 0.38, step: false, lamp: true})
    schodki(s, f, 0.17, 0.26, 0.16, 3, '#b9b0a2', 0.07)
    balcony(s, f, 0.17, 0.6, 0.32, nth(['#7d6b5a', '#4f7a5c', '#a5563f'], v), {deep: 0.15, stuff: v === 2 ? 1 : 2})
    pane(s, f, 0.17, 0.62, 0.18, 0.28, random, WIN)
    for (const q of [r, l]) panes(s, q, [-0.15, 0.13], [0.27, 0.69], 0.15, 0.18, random, WIN)
    panes(s, b, [-0.18, 0.18], [0.27, 0.69], 0.16, 0.18, random, WIN)
    panes(s, r, [-0.15, 0.13], [0.05], 0.12, 0.07, random)
    slab(s, f, 0, h - 0.05, w + 0.08, 0.05, 0.04, '#e9e2cf')
    hipRoof(s, x, h, z, w, 0.12, d, nth(['#8b8790', '#a8674f', '#7f8a78'], v), 0, 0.06)
    chimney(s, x + 0.14, h + 0.06, z - 0.1, 0.22, T.cegla, 0.11)
    antenna(s, x - 0.12, h + 0.1, z, 0.34)
    for (let i = 0; i < 4; i++) thuja(s, 0.43, 0.34 - i * 0.17, 0.36 + (i % 2) * 0.08, i)
    fence(s, -0.49, 0.485, 0, 0.485, 'prety', '#5f7f68')
    fence(s, 0.2, 0.485, 0.49, 0.485, 'prety', '#5f7f68')
    patch(s, 0.1, 0.42, 0.18, 0.14, T.sciezka)
    flowers(s, -0.28, 0.36, 0.28, 0.1, v + 1)
    shine(s, 0.1, 0.3, 0.7, '#ffc98a', 0.6)
  },
  true
)

/** Bliźniak: jedna połowa po remoncie, druga „jeszcze postoi” */
export const blizniak = odmiany(
  3,
  (s, v, random) => {
    ogrod(s, v + 1)
    const [z, d, h] = [-0.12, 0.6, 0.9]
    const halves = [
      {x: -0.245, paint: nth(['#4f545e', '#efe9dc', '#6f7f78'], v), roof: '#3f434d', wood: '#b98a56', nowy: true},
      {x: 0.245, paint: nth(['#d9b27c', '#a9bfa4', '#d3a097'], v), roof: '#b8613f', wood: '#8a5a38', nowy: false}
    ]
    for (const [i, o] of halves.entries()) {
      shell(s, o.x, 0, z, 0.49, h, d, o.paint)
      gableRoof(s, o.x, h, z, 0.49, 0.36, d, o.roof, {wall: o.paint, verge: 0.005, eave: 0.07})
      const [f, r, b, l] = boki(o.x, z, 0.49, d)
      const m = i ? 1 : -1
      if (o.nowy) {
        slab(s, f, 0.13, 0, 0.17, h, 0.016, o.wood, {bottom: false})
        door(s, {...f, z: f.z + 0.016}, 0.13, '#33363f', {h: 0.42, step: true})
        glass(s, q =>
          plate(plate(q, f, -0.1, 0.05, 0.24, 0.34, T.szyba, 0.012, 1), f, -0.1, 0.5, 0.24, 0.28, T.szyba, 0.012, random() < 0.7 ? 1 : 0)
        )
        pane(s, {...f, z: f.z + 0.016}, 0.13, 0.53, 0.09, 0.26, random)
        slab(s, f, 0, 0.42, 0.49, 0.03, 0.05, '#33363f')
        parked(s, o.x - 0.12, 0.35, Math.PI / 2, 1, 0.55)
      } else {
        plate(s, f, 0, 0, 0.49, 0.1, shade(o.paint, 0.65), 0.003)
        door(s, f, -0.13, o.wood, {h: 0.4, roof: '#b8613f', lamp: true})
        pane(s, f, 0.09, 0.16, 0.2, 0.2, random, {...WIN, flowers: true})
        balcony(s, f, 0.02, 0.5, 0.36, '#6a7f5a', {deep: 0.13, stuff: 2})
        panes(s, f, [-0.09, 0.12], [0.54], 0.13, 0.24, random, WIN)
        dish(s, o.x + 0.2, h + 0.1, z + d / 2 + 0.03, 0.07)
      }
      const side = m > 0 ? r : l
      panes(s, side, [-0.15, 0.14], [0.15, 0.55], 0.14, 0.19, random, o.nowy ? {lit: 0.7} : WIN)
      panes(s, b, [-0.11, 0.11], [0.15, 0.55], 0.13, 0.19, random, WIN)
      dormer(s, o.x, h + 0.08, z + 0.2, 0.17, 0.16, 0.2, o.nowy ? o.paint : shade(o.paint, 1.06), o.roof, random)
    }
    // Mur ogniowy wystaje, bo sąsiedzi nie dogadali się co do dachówki
    s.box(0, h - 0.05, z, 0.04, 0.5, 0.2, T.biel)
    chimney(s, 0.12, h + 0.24, z - 0.06, 0.18)
    fence(s, 0, 0.19, 0, 0.485, 'deski', T.drewnoJ, 0.22)
    fence(s, 0.2, 0.485, 0.49, 0.485, 'sztachety', T.biel)
    flowers(s, 0.34, 0.36, 0.2, 0.1, v)
    patch(s, 0.115, 0.36, 0.13, 0.26, T.sciezka)
    patch(s, -0.37, 0.33, 0.24, 0.3, '#a9a59c')
    figure(s, 0.24, 0.42, 0.33, '#6f8f5a', {hair: '#cfd0cc'})
    shine(s, 0, 0.32, 0.8, '#ffc98a', 0.6)
  },
  true
)

/** Szeregowiec: dwa segmenty schodkiem, więc obok zmieści się następny i następny */
export const szeregowiec = odmiany(3, (s, v, random) => {
  ogrod(s, v)
  for (const [i, x] of [-0.248, 0.248].entries()) {
    const z = i ? -0.1 : -0.15
    const [w, d, h] = [0.494, 0.62, 0.9]
    const paint = nth(['#efe4cf', '#c9785c', '#8fa9b8', '#e2c27a'], v + i)
    const roof = nth(['#5a5f68', '#a8573f'], v + i)
    shell(s, x, 0, z, w, h, d, paint)
    // Szczyt od ulicy z trójkątnym oknem
    gableRoof(s, x, h, z, w, 0.44, d, roof, {along: 'z', wall: shade(paint, 1.05), eave: 0, verge: 0.05})
    const [f, , b] = boki(x, z, w, d)
    slab(s, f, -0.11, 0, 0.23, 0.36, 0.012, '#e9e4d8', {bottom: false})
    for (let k = 1; k < 4; k++) plate(s, f, -0.11, k * 0.09, 0.23, 0.009, '#b9b3a6', 0.015)
    door(s, f, 0.13, nth(['#3f6f5a', '#8a3f34', '#33506b'], v + i), {h: 0.41, lamp: true})
    slab(s, f, 0, 0.44, w - 0.02, 0.03, 0.13, roof)
    panes(s, f, [-0.12, 0.12], [0.55], 0.15, 0.22, random, WIN)
    lukowe(s, f, 0, 0.99, 0.13, 0.1, T.biel, random, 0.8)
    panes(s, b, [-0.12, 0.12], [0.14, 0.55], 0.15, 0.2, random, WIN)
    patch(s, x - 0.11, 0.35, 0.22, 0.28, '#b3aca0')
    patch(s, x + 0.13, 0.36, 0.11, 0.26, T.sciezka)
    if ((i + v) % 2) parked(s, x - 0.11, 0.33, Math.PI / 2, nth([0, 8, 2], v), 0.5)
    chimney(s, x + 0.12, h + 0.26, z - 0.15, 0.2, T.cegla, 0.08)
    hedge(s, x - 0.24, 0.2, x - 0.24, 0.46, 0.13, 0.05)
    bin(s, x + 0.22, 0.42, nth(['#2f78b0', '#e0b32c'], i))
  }
  s.box(0, 0.84, -0.18, 0.03, 0.18, 0.56, T.biel)
  bush(s, 0.44, 0.38, 0.06, v)
  shine(s, 0.1, 0.33, 0.9, '#ffc98a', 0.6)
})

/** Domek góralski: kamień, bale i dach ostrzejszy niż gospodyni */
export const goralski = odmiany(
  3,
  (s, v, random) => {
    ogrod(s, v)
    const [x, z, w, d] = [0, -0.1, 0.66, 0.64]
    const wood = nth(['#a8743f', '#8f5f36', '#b98a52'], v)
    const roof = nth(['#5f4a3a', '#6a5a4c', '#54483f'], v)
    s.box(x, 0, z, w + 0.05, 0.15, d + 0.05, '#8f8a86', {top: '#a5a09a'})
    for (let i = 0; i < 14; i++)
      plate(
        s,
        wallOf(x, z, w + 0.05, d + 0.05, (i % 4) as 0 | 1 | 2 | 3),
        -0.28 + ((i * 5) % 9) * 0.07,
        0.02 + (i % 3) * 0.042,
        0.06,
        0.034,
        nth(['#a59f99', '#7c7773'], i),
        0.004
      )
    shell(s, x, 0.15, z, w, 0.4, d, wood)
    for (const [i, q] of boki(x, z, w, d, 0.15).entries()) {
      const wide = i % 2 ? d : w
      for (let k = 0; k < 5; k++) plate(s, q, 0, k * 0.08, wide, 0.012, shade(wood, 0.66), 0.004)
      for (const m of [-1, 1])
        for (let k = 0; k < 5; k++) slab(s, q, m * (wide / 2 + 0.01), 0.014 + k * 0.08, 0.04, 0.058, 0.03, shade(wood, 1.08))
    }
    // Dach łamany na przyczółku: szczyt od frontu, półszczyt ze słońcem
    gableRoof(s, x, 0.55, z, w, 0.8, d, roof, {along: 'z', wall: shade(wood, 1.12), eave: 0.09, verge: 0.11, thick: 0.04})
    const f = wallOf(x, z, w, d, 0, 0.55)
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.1 + (i / 8) * 0.8)
      beam(
        s,
        [x + Math.cos(a) * 0.05, 0.86 + Math.sin(a) * 0.05, f.z + 0.01],
        [x + Math.cos(a) * 0.13, 0.86 + Math.sin(a) * 0.17, f.z + 0.01],
        0.014,
        0.014,
        shade(wood, 0.7)
      )
    }
    balcony(s, f, 0, 0.02, 0.5, shade(wood, 0.8), {deep: 0.13, h: 0.12, stuff: 1})
    pane(s, f, 0, 0.06, 0.15, 0.2, random, {frame: '#efe6d2', bars: [1, 1], lit: 0.9})
    const g = wallOf(x, z, w, d, 0, 0.15)
    door(s, g, 0.16, shade(wood, 0.62), {h: 0.36, wide: 0.17, step: false, lamp: true})
    pane(s, g, -0.14, 0.1, 0.2, 0.18, random, {frame: '#efe6d2', bars: [2, 1], flowers: true, lit: 0.9})
    schodki(s, wallOf(x, z, w + 0.05, d + 0.05, 0), 0.16, 0.22, 0.15, 3, '#9a9590', 0.05)
    for (const k of [1, 3] as const)
      panes(s, wallOf(x, z, w, d, k, 0.15), [-0.15, 0.15], [0.1], 0.13, 0.17, random, {frame: '#efe6d2', bars: [1, 1]})
    pane(s, wallOf(x, z, w, d, 2, 0.15), 0, 0.1, 0.16, 0.17, random, {frame: '#efe6d2'})
    // Pazdur na szczycie
    s.box(x, 1.36, z + d / 2 + 0.1, 0.024, 0.16, 0.024, shade(wood, 0.8), {taper: 0.4})
    s.box(x - 0.16, 0.9, z - 0.12, 0.13, 0.5, 0.12, '#8f8a86').box(x - 0.16, 1.4, z - 0.12, 0.16, 0.03, 0.15, '#6f6a66', {bottom: true})
    szczapy(s, -0.36, 0.33, 0.2, 0.1)
    tree(s, 0.4, 0.36, 0.7, v + 2, 'swierk')
    if (v !== 1) bench(s, -0.2, 0.42, 0)
    fence(s, 0.16, 0.485, 0.49, 0.485, 'sztachety', '#a8856a', 0.14)
    shine(s, 0.1, 0.35, 0.8, '#ffb765', 0.6)
  },
  true
)

/** Stodoła dla ludzi: czarna blacha, szyba na dwa piętra i krowa, która nie rozumie, skąd kanapa */
export const stodolanowa = odmiany(
  3,
  (s, v, random) => {
    ogrod(s, v)
    const skin = nth(['#30333b', '#8a4a34', '#e6e2d8'], v)
    const wood = nth(['#c08a52', '#d3a56c', '#9c6a3f'], v)
    for (const [x, z, w, d, h] of [
      [-0.19, -0.05, 0.42, 0.82, 0.62],
      [0.22, -0.2, 0.36, 0.5, 0.44]
    ] as const) {
      shell(s, x, 0, z, w, h, d, skin)
      gableRoof(s, x, h, z, w, w * 0.8, d, shade(skin, 1.06), {along: 'z', wall: skin, eave: 0.004, verge: 0.05, thick: 0.03})
      const f = wallOf(x, z, w, d, 0)
      glass(s, q => {
        plate(q, f, 0, 0.03, w - 0.07, h - 0.05, '#86aebd', 0.01, 1)
        q.tri(on(f, -w / 2 + 0.06, h, 0.01), on(f, w / 2 - 0.06, h, 0.01), on(f, 0, h + w * 0.62, 0.01), '#7aa3b5', 1)
      })
      slab(s, f, 0, 0.4, w - 0.05, 0.03, 0.02, wood)
      for (const a of [-w * 0.22, w * 0.22]) slab(s, f, a, 0.02, 0.016, h + w * 0.42, 0.018, shade(skin, 0.8), {bottom: false})
      for (const m of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const p = z - d / 2 + (d * (i + 0.5)) / 6
          const [a, b] = [x + m * (w / 2 + 0.004), x + m * 0.02]
          beam(s, [a, h + 0.035, p], [b, h + w * 0.8 + 0.025, p], 0.01, 0.02, shade(skin, 1.3))
        }
      const side = wallOf(x, z, w, d, x < 0 ? 3 : 1)
      panes(s, side, [-d * 0.25, d * 0.12], [0.12], 0.14, 0.24, random)
      panes(s, wallOf(x, z, w, d, 2), [0], [0.12], 0.18, 0.24, random)
    }
    s.box(0.02, 0, -0.2, 0.08, 0.4, 0.36, wood, {top: '#8fae6a'})
    glass(s, q => plate(q, wall(0.02, -0.02, 0), 0, 0.02, 0.07, 0.36, T.szyba, 0.012, 1))
    s.box(0.19, 0, 0.18, 0.52, 0.03, 0.26, wood, {top: shade(wood, 1.15)})
    s.box(0.32, 0.03, 0.14, 0.16, 0.05, 0.08, '#e9e4d6').box(0.32, 0.08, 0.11, 0.16, 0.05, 0.02, '#d8d2c2')
    s.cylinder(0.12, 0.03, 0.2, 0.05, 0.05, '#4b505b', {sides: 7})
    neon(s, q => q.box(0.12, 0.07, 0.2, 0.05, 0.03, 0.05, '#ff9a4a', {taper: 0.4}), 0.8)
    chimney(s, -0.1, 0.8, -0.3, 0.3, '#3a3d45', 0.07)
    // Krowa nadal uważa to za swoje
    const cow = new Shape().look({season: 'czysty'})
    for (const a of [-0.06, 0.06]) for (const b of [-0.028, 0.028]) cow.box(a, 0, b, 0.02, 0.09, 0.02, '#3a3336')
    cow
      .box(0, 0.08, 0, 0.19, 0.1, 0.09, '#f2eee4', {bottom: true})
      .box(0.03, 0.11, 0, 0.07, 0.072, 0.093, '#3a3336')
      .box(0.12, 0.13, 0, 0.065, 0.065, 0.055, '#3a3336')
      .box(0.15, 0.13, 0, 0.03, 0.035, 0.05, '#e9b3a4')
    s.add(cow, 0.22, 0.012, 0.42, 0.25)
    patch(s, -0.19, 0.43, 0.16, 0.12, T.sciezka)
    drzewko(s, 0.42, 0.38, 0.55, v + 3)
    kepa(s, -0.44, 0, 0.42, 0.06, 2)
    shine(shine(s, -0.19, 0.42, 0.8, '#ffd9a0', 0.8), 0.24, 0.15, 0.7, '#ffd9a0', 0.6)
  },
  true
)

/** Zamek szwagra: baszty, blanki, tralki i dwa lwy, bo sąsiad ma jednego */
export const zamekszwagra = odmiany(
  3,
  (s, v, random) => {
    ogrod(s, v + 2)
    const paint = nth(['#e8b4a4', '#efd9a0', '#c3b6d6'], v)
    const roof = nth(['#b8452f', '#2f6b52', '#3f5a8a'], v)
    const [x, z, w, d, h] = [0, -0.14, 0.62, 0.52, 0.92]
    shell(s, x, 0, z, w, h, d, paint)
    slab(s, wallOf(x, z, w, d, 0), 0, 0, w, 0.09, 0.012, '#8a7a6c', {bottom: false})
    hipRoof(s, x, h, z, w, 0.34, d, roof, 0.16, 0.06)
    const [f, r, b, l] = boki(x, z, w, d)
    // Ganek na kolumnach z tarasem z tralek
    for (const m of [-0.13, 0.13]) s.cylinder(m, 0.05, 0.27, 0.03, 0.39, T.biel, {sides: 7, r2: 0.024})
    s.box(0, 0, 0.21, 0.4, 0.05, 0.22, '#cfc8ba').box(0, 0.44, 0.21, 0.4, 0.05, 0.22, T.biel, {bottom: true})
    for (let i = 0; i < 7; i++) s.box(-0.17 + i * 0.057, 0.49, 0.305, 0.026, 0.09, 0.026, T.biel, {taper: 0.6})
    s.box(0, 0.58, 0.305, 0.39, 0.02, 0.035, T.biel, {bottom: true})
    door(s, {...f, y: 0.05}, 0, '#6a3f28', {wide: 0.2, h: 0.36, step: false, frame: '#e0a92e'})
    lukowe(s, f, 0, 0.53, 0.15, 0.2, '#e0a92e', random, 1)
    lukowe(s, f, -0.2, 0.16, 0.1, 0.16, T.biel, random)
    lukowe(s, f, 0.2, 0.16, 0.1, 0.16, T.biel, random)
    panes(s, b, [-0.17, 0.17], [0.16, 0.56], 0.14, 0.2, random, WIN)
    for (const q of [r, l]) panes(s, q, [0], [0.16, 0.56], 0.15, 0.2, random, WIN)
    // Dwie baszty, każda od innego projektanta
    for (const [m, tall] of [
      [-1, 1.24],
      [1, 1.06]
    ] as const) {
      const [tx, tz] = [m * 0.32, z + 0.2]
      s.cylinder(tx, 0, tz, 0.125, tall, shade(paint, 1.04), {sides: 8})
      for (const [k, y] of [0.2, 0.62].entries()) lukowe(s, wall(tx, tz + 0.116, 0), 0, y, 0.07, 0.15, T.biel, random, k ? 1 : 0.6)
      if (m < 0) {
        s.cylinder(tx, tall, tz, 0.15, 0.05, '#e9e2cf', {sides: 8})
        for (let i = 0; i < 8; i++) {
          const a = ((i + 0.5) / 8) * Math.PI * 2
          s.box(tx + Math.cos(a) * 0.125, tall + 0.05, tz + Math.sin(a) * 0.125, 0.05, 0.06, 0.05, '#e9e2cf')
        }
        beam(s, [tx, tall, tz], [tx, tall + 0.34, tz], 0.014, 0.014, T.biel)
        s.as({sway: 0.4}, q =>
          q
            .tri([tx, tall + 0.34, tz], [tx, tall + 0.22, tz], [tx + 0.16, tall + 0.28, tz], T.czerwien)
            .tri([tx, tall + 0.22, tz], [tx, tall + 0.34, tz], [tx + 0.16, tall + 0.28, tz], T.czerwien)
        )
      } else spire(s, tx, tall, tz, 0.17, 0.42, roof, 8)
    }
    // Lwy patrzą na sąsiada
    for (const m of [-0.2, 0.2]) {
      s.box(m, 0, 0.42, 0.09, 0.11, 0.09, '#cfc8ba')
      s.box(m, 0.11, 0.41, 0.045, 0.05, 0.075, '#e9e2cf')
        .box(m, 0.13, 0.445, 0.055, 0.06, 0.045, '#e0c98f')
        .box(m, 0.14, 0.47, 0.024, 0.024, 0.016, '#e9e2cf')
    }
    fence(s, -0.49, 0.485, -0.12, 0.485, 'prety', '#c9992e', 0.19)
    fence(s, 0.12, 0.485, 0.49, 0.485, 'prety', '#c9992e', 0.19)
    patch(s, 0, 0.42, 0.2, 0.15, '#d9c8ae')
    thuja(s, -0.44, -0.2, 0.42, 1)
    thuja(s, 0.44, -0.3, 0.36, 2)
    dish(s, 0.2, h + 0.24, z + 0.16, 0.07)
    shine(s, 0, 0.36, 0.9, '#ffd9a0', 0.9)
  },
  true
)

/** Familok: cegła, czerwone okna i gołębnik, w którym jest porządniej niż na dole */
export const familok = odmiany(
  3,
  (s, v, random) => {
    patch(s, 0, 0, 0.99, 0.99, '#a69c8e', 0)
    lawn(s, 0.32, 0.36, 0.3, 0.24)
    const brick = nth(['#a4503a', '#93452f', '#ad5c42'], v)
    const [x, z, w, d, h] = [0, -0.12, 0.96, 0.58, 0.98]
    shell(s, x, 0, z, w, h, d, brick)
    gableRoof(s, x, h, z, w, 0.38, d, nth(['#6f4a3c', '#5a5560', '#7a3b30'], v), {wall: shade(brick, 0.9), eave: 0.06, verge: 0.012})
    const [f, r, b, l] = boki(x, z, w, d)
    // Czerwone ramy malowane farbą z huty, każdy wie skąd
    const red: Pane = {frame: '#c23a2c', sill: '#c23a2c', brow: '#d9a08a', bars: [1, 1], lit: 0.8}
    panes(s, f, [-0.36, -0.17, 0.17, 0.36], [0.17, 0.6], 0.11, 0.21, random, red)
    pane(s, f, 0, 0.62, 0.11, 0.21, random, red)
    door(s, f, 0, '#3f6a4f', {wide: 0.18, h: 0.42, frame: '#d9a08a'})
    for (const y of [0.47, 0.93]) slab(s, f, 0, y, w, 0.025, 0.02, '#c98a70', {bottom: false})
    for (const m of [-0.46, 0.46]) slab(s, f, m, 0, 0.05, h, 0.014, shade(brick, 0.82), {bottom: false})
    for (const q of [r, l]) {
      panes(s, q, [0], [0.17, 0.6], 0.12, 0.2, random, red)
      pane(s, q, 0, 1.02, 0.1, 0.12, random, red)
    }
    panes(s, b, spread(4, 0.86), [0.17, 0.6], 0.11, 0.2, random, red)
    for (const m of [-0.27, 0.27]) chimney(s, m, h + 0.2, z - 0.05, 0.3, shade(brick, 0.85), 0.12)
    dormer(s, 0, h + 0.09, z + 0.2, 0.2, 0.17, 0.2, shade(brick, 1.05), '#6f4a3c', random)
    // Gołębnik na słupie
    beam(s, [-0.38, 0, 0.36], [-0.38, 0.5, 0.36], 0.03, 0.03, '#6f5a42')
    s.box(-0.38, 0.48, 0.36, 0.17, 0.16, 0.14, '#5f8a6a', {bottom: true})
    for (const [a, y] of [
      [-0.04, 0.52],
      [0.04, 0.52],
      [0, 0.58]
    ] as const)
      krag(s, wall(-0.38, 0.43, 0), a, y + 0.01, 0.018, '#22201f', 0.006, 0, 6)
    gableRoof(s, -0.38, 0.64, 0.36, 0.17, 0.08, 0.14, '#8a4030', {wall: '#5f8a6a', eave: 0.02, verge: 0.02, thick: 0.014})
    s.box(-0.3, 0.655, 0.44, 0.03, 0.03, 0.05, '#c9cdd2', {bottom: true})
    bench(s, 0.2, 0.25, 0)
    if (v !== 2) figure(s, 0.24, 0.27, 0.31, '#33343c', {y: 0.03, hair: '#33343c'})
    slupek(s, -0.1, 0.44, 0.38)
    slupek(s, 0.46, 0.44, 0.38)
    sznur(s, [-0.1, 0.37, 0.44], [0.46, 0.37, 0.44], v, 7)
    kura(s, 0.36, 0.34, 1)
    shine(s, 0, 0.28, 0.8, '#ffb765', 0.6)
  },
  true
)

/** Kamienica zakopiańska: styl tak zakopiański, że kapie z niego żywica */
export const kamzakopianska = odmiany(
  2,
  (s, v, random) => {
    ogrod(s, v)
    const wood = nth(['#9a6636', '#b07c44'], v)
    const roof = nth(['#54483f', '#6a4a38'], v)
    const [x, z, w, d] = [0, -0.1, 0.86, 0.62]
    s.box(x, 0, z, w + 0.03, 0.44, d + 0.03, '#96908b', {top: '#aaa49d'})
    const base = wallOf(x, z, w + 0.03, d + 0.03, 0)
    for (let i = 0; i < 18; i++)
      plate(
        s,
        base,
        -0.4 + ((i * 7) % 17) * 0.05,
        0.03 + ((i * 3) % 7) * 0.055,
        0.055,
        0.036,
        nth(['#a8a29c', '#7f7a76', '#8b8581'], i),
        0.004
      )
    shell(s, x, 0.44, z, w, 0.84, d, wood)
    for (const [i, q] of boki(x, z, w, d, 0.44).entries()) {
      const wide = i % 2 ? d : w
      for (let k = 0; k < 9; k++) plate(s, q, 0, k * 0.094, wide, 0.012, shade(wood, 0.66), 0.004)
      if (i % 2) panes(s, q, [-0.15, 0.15], [0.12, 0.52], 0.13, 0.2, random, {frame: '#efe6d2', bars: [1, 1]})
    }
    panes(s, wallOf(x, z, w, d, 2, 0.44), spread(3, 0.74), [0.12, 0.52], 0.13, 0.2, random, {frame: '#efe6d2'})
    // Wielki dach w poprzek i dwa szczyty od frontu
    gableRoof(s, x, 1.28, z, w, 0.56, d, roof, {wall: shade(wood, 1.1), eave: 0.08, verge: 0.06, thick: 0.04})
    for (const [m, tall, wide] of [
      [-0.21, 0.44, 0.4],
      [0.24, 0.32, 0.3]
    ] as const) {
      const fz = z + d / 2 + 0.06
      shell(s, m, 0.86, fz - 0.16, wide, 0.42, 0.32, shade(wood, 1.05))
      s.box(m, 0.84, fz - 0.16, wide, 0.02, 0.32, shade(wood, 0.6), {bottom: true})
      gableRoof(s, m, 1.28, fz - 0.16, wide, tall, 0.32, roof, {along: 'z', wall: shade(wood, 1.16), eave: 0.06, verge: 0.07, thick: 0.035})
      const q = wall(m, fz, 0, 0.86)
      panes(s, q, wide > 0.35 ? [-0.09, 0.09] : [0], [0.1], 0.11, 0.2, random, {frame: '#efe6d2', bars: [1, 1], lit: 0.9})
      krag(s, q, 0, 0.42 + tall * 0.38, 0.05, '#efe6d2', 0.006)
      krag(s, q, 0, 0.42 + tall * 0.38, 0.037, '#ffd27a', 0.01, 1)
      for (const k of [-1, 1])
        beam(s, [m + k * (wide / 2 - 0.03), 0.72, z + d / 2], [m + k * (wide / 2 - 0.03), 0.86, fz], 0.03, 0.03, shade(wood, 0.7))
    }
    const f = wallOf(x, z, w + 0.03, d + 0.03, 0)
    door(s, f, 0.02, shade(wood, 0.6), {wide: 0.2, h: 0.4, lamp: true})
    for (const a of [-0.25, 0.27]) lukowe(s, f, a, 0.12, 0.16, 0.14, '#efe6d2', random, 1)
    panes(s, wallOf(x, z, w, d, 0, 0.44), [0.02], [0.1], 0.12, 0.2, random, {frame: '#efe6d2'})
    sign(s, f, 'WILLA', 0.02, 0.49, 0.05, shade(wood, 0.5), '#ffe6b0', {neon: 0.7})
    for (const m of [-0.3, 0.16])
      s.box(m, 1.6, z - 0.1, 0.12, 0.36, 0.11, '#8f8a86').box(m, 1.96, z - 0.1, 0.15, 0.03, 0.14, '#6f6a66', {bottom: true})
    s.box(x, 1.82, z, 0.02, 0.14, 0.02, shade(wood, 0.8), {taper: 0.4})
    tree(s, 0.42, 0.38, 0.62, v + 5, 'swierk')
    tree(s, -0.43, 0.36, 0.5, v + 8, 'swierk')
    patch(s, 0.02, 0.38, 0.17, 0.22, '#b3aca0')
    bench(s, -0.22, 0.36, 0)
    shine(s, 0, 0.35, 1, '#ffb765', 0.8)
  },
  true
)

/** Dworek z kolumnami: podjazd, lipy, bocian i hipoteka z czasów Mickiewicza */
export const dworekkolumny = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#83b346')
  const paint = nth(['#f2ecdc', '#efdcae'], v)
  const roof = nth(['#a8573f', '#6f6a66'], v)
  const [z, w, d] = [-0.42, 1.5, 0.76]
  s.box(0, 0, z, w + 0.06, 0.12, d + 0.06, '#a8a298')
  shell(s, 0, 0.12, z, w, 0.48, d, paint)
  // Polski dach łamany: dwie połacie i pasek z oczkami między nimi
  hipRoof(s, 0, 0.6, z, w, 0.24, d, roof, w - 0.3, 0.09)
  shell(s, 0, 0.78, z, w - 0.36, 0.12, d - 0.32, paint)
  hipRoof(s, 0, 0.9, z, w - 0.36, 0.34, d - 0.32, shade(roof, 1.06), 0.8, 0.07)
  const [f, r, b, l] = boki(0, z, w, d, 0.12)
  const okna: Pane = {frame: '#d8cdb4', bars: [1, 2], brow: T.biel, shutters: nth(['#4f7a5c', '#5a7f9c'], v), lit: 0.85}
  panes(s, f, [-0.62, -0.38, 0.38, 0.62], [0.11], 0.11, 0.25, random, okna)
  for (const q of [r, l]) panes(s, q, [-0.2, 0.2], [0.11], 0.11, 0.25, random, okna)
  panes(s, b, spread(5, 1.3), [0.11], 0.11, 0.25, random, {frame: '#d8cdb4', bars: [1, 2]})
  // Ganek: cztery kolumny, tympanon z herbem i schody na wielkie wejście
  const gz = z + d / 2 + 0.16
  s.box(0, 0, gz, 0.6, 0.12, 0.34, '#bdb7aa', {top: '#d5cfc2'})
  for (const x of [-0.24, -0.09, 0.09, 0.24]) {
    s.cylinder(x, 0.12, gz + 0.12, 0.03, 0.46, T.biel, {sides: 8, r2: 0.024})
    s.box(x, 0.12, gz + 0.12, 0.075, 0.025, 0.075, T.biel).box(x, 0.56, gz + 0.12, 0.07, 0.03, 0.07, T.biel)
  }
  s.box(0, 0.59, gz, 0.62, 0.07, 0.36, T.biel, {bottom: true})
  gableRoof(s, 0, 0.66, gz, 0.62, 0.24, 0.36, roof, {along: 'z', wall: '#f7f3e8', eave: 0.03, verge: 0.03})
  krag(s, wall(0, gz + 0.18, 0), 0, 0.74, 0.055, '#c9574b', 0.006, 0, 6)
  schodki(s, wallOf(0, gz, 0.6, 0.34, 0), 0, 0.44, 0.12, 3, '#cfc8ba', 0.055)
  door(s, f, 0, '#6a4028', {wide: 0.22, h: 0.42, step: false, frame: T.biel, lamp: true})
  for (const x of [-0.36, 0.36]) chimney(s, x, 1.08, z, 0.26, T.biel, 0.12)
  // Podjazd dookoła klombu
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0.52, 0.42, 0.012, '#d9c8a4', {sides: 16}))
  s.as({season: 'trawa'}, q => q.cylinder(0, 0, 0.52, 0.24, 0.018, T.trawnik, {sides: 12}))
  patch(s, 0, 0.93, 0.24, 0.13, '#d9c8a4', 1)
  flowers(s, 0, 0.52, 0.2, 0.2, v + 3)
  s.cylinder(0, 0.02, 0.52, 0.035, 0.2, '#cfc8ba', {sides: 6}).cylinder(0, 0.2, 0.52, 0.1, 0.04, '#cfc8ba', {
    sides: 8,
    r2: 0.12,
    top: T.woda
  })
  tree(s, -0.76, 0.46, 1.25, v + 3)
  tree(s, 0.78, 0.52, 1.15, v + 9)
  for (const x of [-0.5, 0.5]) {
    hedge(s, x - 0.17, 0.13, x + 0.17, 0.13, 0.14)
    flowers(s, x, 0.04, 0.32, 0.08, 5)
  }
  bench(s, 0.52, 0.42, -0.6)
  figure(s, 0.3, 0.74, 0.33, '#a8433a', {hair: '#cfd0cc'})
  fence(s, -0.97, 0.965, -0.16, 0.965, 'mur', '#e9e2cf', 0.18)
  fence(s, 0.16, 0.965, 0.97, 0.965, 'mur', '#e9e2cf', 0.18)
  globe(s, -0.2, 0.9, 0.4)
  globe(s, 0.2, 0.9, 0.4)
  shine(shine(s, 0, 0.2, 1.3, '#ffd9a0', 1), 0, 0.9, 0.8)
})

/** Kamienica łódzka: sadza na złoceniach, brama i mural większy niż czynsz */
export const kamlodzka = odmiany(
  3,
  (s, v, random) => {
    paving(s, 0, 0, 0.99, 0.99, 0.25, '#b5afa4')
    const paint = nth(['#b9836a', '#c3a878', '#8f9a8a'], v)
    const trim = nth(['#ead9b8', '#efe6d0', '#dccfb2'], v)
    const [z, w, d] = [-0.05, 0.985, 0.76]
    const h = 0.56 + 4 * 0.42
    shell(s, 0, 0, z, w, h, d, paint, '#9a5a45')
    const [f, r, b, l] = boki(0, z, w, d)
    plate(s, f, 0, 0, w, 0.54, shade(paint, 0.72), 0.003)
    for (let k = 1; k < 5; k++) plate(s, f, 0, k * 0.1, w, 0.012, shade(paint, 0.55), 0.005)
    // Sadza po włókniarkach: im niżej, tym więcej historii
    plate(s, f, 0.2, 0.56, 0.5, 0.3, shade(paint, 0.9), 0.0025)
    slab(s, f, 0, 0.53, w, 0.04, 0.045, trim)
    // Brama z widokiem na studnię
    lukowe(s, f, -0.02, 0.01, 0.2, 0.34, trim, random, 0)
    plate(s, f, -0.02, 0.01, 0.17, 0.36, '#2f2a2c', 0.013)
    plate(s, f, 0.01, 0.01, 0.07, 0.26, '#8a7a5a', 0.0145, 0.6)
    for (const a of [-0.34, 0.33]) {
      glass(s, q => plate(q, f, a, 0.12, 0.24, 0.3, '#86aebd', 0.012, 1))
      slab(s, f, a, 0.44, 0.28, 0.03, 0.09, a < 0 ? '#8a3f34' : '#3f6a4f')
    }
    letters(s, f, nth(['NICI', 'GUZIKI', 'KAPCIE'], v), -0.34, 0.5, 0.05, '#ffe6b0', {out: 0.052})
    const okna: Pane = {frame: trim, brow: trim, bars: [1, 1], lit: 0.7}
    for (let row = 0; row < 4; row++) {
      const y = 0.63 + row * 0.42
      panes(s, f, [-0.2, -0.02, 0.16, 0.36], [y], 0.1, row === 3 ? 0.18 : 0.23, random, okna)
      panes(s, b, spread(4, 0.86), [y], 0.11, 0.2, random, {frame: trim})
      if (row % 2 === 0) balcony(s, f, 0.16, y - 0.03, 0.26, '#33343c', {deep: 0.1, stuff: row ? 2 : 1})
    }
    // Wykusz na rogu z hełmem jak z cukierni
    const [tx, tz] = [-0.39, z + d / 2 - 0.02]
    s.cylinder(tx, 0.62, tz, 0.115, h - 0.5, shade(paint, 1.08), {sides: 8, turn: Math.PI / 8})
    s.cylinder(tx, 0.54, tz, 0.05, 0.08, trim, {sides: 8, r2: 0.115, turn: Math.PI / 8})
    for (let row = 0; row < 4; row++)
      for (const t of [-0.785, 0, 0.785])
        pane(s, wall(tx + Math.sin(t) * 0.106, tz + Math.cos(t) * 0.106, t), 0, 0.68 + row * 0.42, 0.055, 0.22, random, {lit: 0.8})
    for (const y of [1, 1.42, 1.84]) s.cylinder(tx, y, tz, 0.125, 0.025, trim, {sides: 8, turn: Math.PI / 8})
    s.lathe(
      tx,
      h + 0.12,
      tz,
      [
        [0.14, 0],
        [0.15, 0.07],
        [0.09, 0.19],
        [0.03, 0.24],
        [0.045, 0.3],
        [0, 0.42]
      ],
      ['#4f7f72', '#5a8f80', '#4a7a6e'],
      8,
      Math.PI / 8
    )
    slab(s, f, 0.06, h - 0.05, w - 0.12, 0.05, 0.05, trim)
    slab(s, f, 0.06, h, w - 0.12, 0.04, 0.08, trim)
    flatRoof(s, 0, h + 0.04, z, w, d, shade(paint, 0.8), {h: 0.05, over: 0})
    shell(s, 0.14, h + 0.05, z + d / 2 - 0.04, 0.32, 0.2, 0.05, trim)
    gableRoof(s, 0.14, h + 0.25, z + d / 2 - 0.04, 0.32, 0.1, 0.05, trim, {along: 'z', wall: trim, eave: 0.02, verge: 0.01, thick: 0.015})
    lukowe(s, wall(0.14, z + d / 2 - 0.015, 0), 0, h + 0.09, 0.09, 0.06, paint, random, 1)
    for (const x of [-0.1, 0.32]) chimney(s, x, h + 0.05, z - 0.16, 0.24, '#8a4a38', 0.12)
    antenna(s, 0.05, h + 0.05, z - 0.05, 0.34)
    // Mural na ślepej ścianie
    const blue = nth(['#2f5a7a', '#c9574b', '#d3a549'], v)
    for (const [q, m] of [
      [r, 1],
      [l, -1]
    ] as const) {
      plate(s, q, 0, 0.3, 0.6, h * 0.7, shade(blue, m > 0 ? 1 : 0.85), 0.004)
      for (let i = 0; i < 6; i++)
        krag(
          s,
          q,
          -0.2 + ((i * 3) % 5) * 0.1,
          0.55 + i * 0.22,
          0.09 + (i % 3) * 0.03,
          nth(['#f0bf2a', '#efe6d2', '#d88a5a', '#4f8a8b'], i + v),
          0.007 + i * 0.0008,
          0,
          7
        )
    }
    bench(s, 0.32, 0.43, 0)
    globe(s, -0.44, 0.44, 0.44)
    figure(s, 0.1, 0.43, 0.33, '#4f7390')
    shine(s, -0.1, 0.45, 1.1, '#ffc27a', 0.9)
  },
  false
)

/** Kamienica warszawska: dwa razy zburzona, trzy razy odbudowana, raz w promocji */
export const kamwarszawska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c2bdb1')
  const paint = nth(['#e2c58c', '#cfa08a', '#b9c4ae'], v)
  const trim = '#f0e8d4'
  const [z, w, d] = [-0.06, 0.985, 0.74]
  const h = 0.56 + 5 * 0.42
  shell(s, 0, 0, z, w, h, d, paint, '#b0a490')
  const [f, r, b, l] = boki(0, z, w, d)
  // Boniowany parter
  plate(s, f, 0, 0, w, 0.54, trim, 0.003)
  for (let k = 0; k < 5; k++) plate(s, f, 0, 0.06 + k * 0.1, w, 0.01, '#b8ae98', 0.005)
  glass(s, q => {
    for (const a of [-0.33, 0.33]) plate(q, f, a, 0.1, 0.24, 0.34, '#86aebd', 0.012, 1)
  })
  slab(s, f, -0.33, 0.46, 0.3, 0.03, 0.12, '#8a3f34')
  slab(s, f, 0.33, 0.46, 0.3, 0.03, 0.12, '#33506b')
  door(s, f, 0, '#5a3a26', {wide: 0.22, h: 0.44, frame: '#d8cdb4'})
  slab(s, f, 0, 0.54, w, 0.04, 0.05, trim)
  const okna: Pane = {frame: trim, sill: trim, bars: [1, 1], lit: 0.7}
  for (let row = 0; row < 5; row++) {
    const y = 0.64 + row * 0.42
    panes(s, f, [-0.38, -0.17, 0.17, 0.38], [y], 0.11, 0.24, random, row === 1 ? {...okna, brow: trim} : okna)
    // Środkowy ryzalit z loggią
    if (row < 4) {
      balcony(s, f, 0, y - 0.03, 0.24, '#3a3b42', {deep: 0.13, stuff: (row + v) % 4})
      pane(s, f, 0, y, 0.13, 0.28, random, okna)
    } else pane(s, f, 0, y, 0.12, 0.24, random, okna)
    panes(s, b, spread(4, 0.86), [y], 0.11, 0.22, random, {frame: trim})
    if (row > 2) for (const q of [r, l]) panes(s, q, [0.1], [y], 0.12, 0.2, random, {frame: trim})
  }
  for (const a of [-0.275, 0.275]) slab(s, f, a, 0.58, 0.04, h - 0.64, 0.02, trim, {bottom: false})
  slab(s, f, 0, h - 0.06, w, 0.06, 0.07, trim)
  // Mansarda z lukarnami i neon, który przeżył wszystkich dyrektorów
  hipRoof(s, 0, h, z, w - 0.1, 0.3, d - 0.1, '#7a4a3c', 0.62, 0.05)
  for (const x of [-0.3, 0.3]) dormer(s, x, h + 0.06, z + d / 2 - 0.08, 0.16, 0.18, 0.2, trim, '#7a4a3c', random)
  const [nx, ny] = [0, h + 0.36]
  const text = nth(['MASZ', 'SEN', 'KAWA'], v)
  for (const m of [-0.16, 0.16]) s.box(nx + m, h + 0.12, z + 0.1, 0.018, 0.34, 0.018, T.stal)
  sign(s, wall(nx, z + 0.12, 0), text, 0, ny + 0.02, 0.17, null, nth(['#ff6a5a', '#7fd8ff', '#ffc24a'], v), {neon: 1})
  chimney(s, -0.34, h + 0.1, z - 0.2, 0.26, '#9a5a45', 0.13)
  dish(s, 0.36, h + 0.3, z - 0.12, 0.08)
  // Na ślepej ścianie reklama, której nikt nie zamawiał
  plate(s, r, 0, 0.5, 0.56, 1.1, '#efe6d2', 0.004)
  letters(s, r, 'SKUP', 0, 1.32, 0.13, '#c9372c', {bold: 1.7})
  letters(s, r, 'KAPSLI', 0, 1.08, 0.1, '#33506b', {bold: 1.5})
  letters(s, r, 'TANIO', 0, 0.84, 0.09, '#c9372c', {bold: 1.5})
  globe(s, 0.44, 0.44, 0.46)
  drzewko(s, -0.38, 0.41, 0.52, v + 2)
  figure(s, 0.13, 0.44, 0.33, '#33343c', {hair: '#c98a3f'})
  rura(s, 0.12, h + 0.24, z - 0.1, 0.16)
  shine(s, 0, 0.42, 1.2, '#ffc27a', 1)
  neon(s, q => q.box(0.33, 0.44, z + d / 2 + 0.1, 0.2, 0.012, 0.012, '#9fd8ff'), 0.8)
})

/** Plomba: wciśnięta w lukę, na którą nikt nie miał pomysłu przez siedemdziesiąt lat */
export const plomba = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.33, '#b3b0aa')
  const skin = nth(['#d9d7d0', '#3b3f48', '#b06a4a'], v)
  const accent = nth(['#e0b32c', '#c98a52', '#2f3a45'], v)
  const [z, w, d] = [-0.08, 0.985, 0.7]
  const n = 6
  const h = 0.52 + n * 0.42
  shell(s, 0, 0, z, w, h, d, skin, '#a59f94')
  const [f, , b] = boki(0, z, w, d)
  glass(s, q => plate(q, f, -0.1, 0.03, 0.7, 0.44, '#8fb6c4', 0.01, 1))
  slab(s, f, 0.36, 0, 0.24, 0.5, 0.012, accent, {bottom: false})
  door(s, {...f, z: f.z + 0.012}, 0.36, '#2f3238', {wide: 0.17, h: 0.42})
  // Okna rozrzucone, jakby ktoś kichnął na projekt
  for (let row = 0; row < n; row++) {
    const y = 0.52 + row * 0.42
    const shift = ((row * 5 + v) % 3) * 0.12
    glass(s, q => {
      for (const [a, wide] of [
        [-0.32 + shift * 0.6, 0.2],
        [0.02 + shift * 0.4, 0.11],
        [0.36 - shift * 0.3, 0.16]
      ] as const)
        plate(q, f, a, y + 0.05, wide, 0.31, T.szyba, 0.01, random() < 0.65 ? 1 : 0)
    })
    slab(s, f, 0, y - 0.02, w, 0.03, 0.025, shade(skin, 0.86))
    plate(s, f, 0.36 - shift * 0.3 - 0.12, y + 0.05, 0.07, 0.31, accent, 0.012)
    if (row % 2 === v % 2) {
      const a = -0.3 + shift
      slab(s, f, a, y - 0.02, 0.34, 0.035, 0.13, accent)
      slab(s, f, a, y + 0.015, 0.34, 0.12, 0.014, shade(accent, 1.12), {from: 0.116})
      const [px, py, pz] = on(f, a + 0.1, y + 0.01, 0.07)
      kepa(s, px, py, pz, 0.05, row)
    }
    panes(s, b, spread(4, 0.88), [y + 0.08], 0.13, 0.22, random)
  }
  for (const a of [-0.485, 0.485]) slab(s, f, a, 0.5, 0.02, h - 0.5, 0.05, accent, {bottom: false})
  // Dwa piętra cofnięte: penthouse z tarasem
  flatRoof(s, 0, h, z, w, d, skin, {h: 0.07, over: 0, floor: '#a8896a'})
  shell(s, 0.08, h, z - 0.1, 0.74, 0.4, 0.42, accent)
  glass(s, q => plate(q, wall(0.08, z + 0.11, 0, h), 0, 0.04, 0.66, 0.32, '#8fb6c4', 0.008, 1))
  flatRoof(s, 0.08, h + 0.4, z - 0.1, 0.74, 0.42, '#e9e6de', {h: 0.04, over: 0.03})
  for (const x of [-0.4, 0.42]) kepa(s, x, h + 0.02, z + 0.26, 0.075, Math.round(x * 9) + 5)
  s.box(-0.2, h + 0.012, z + 0.24, 0.16, 0.05, 0.08, '#efe9dc')
  drzewko(s, -0.4, 0.4, 0.5, v)
  bin(s, 0.2, 0.42, '#3a3d45')
  fenced(s, -0.4, 0.4, 0.14, 0.14, 'prety', '#3a3d45', null, 0.07)
  laundry(s, 0.3, -0.45, 0.3)
  figure(s, 0.08, 0.42, 0.33, '#c98a3a')
  shine(s, 0, 0.42, 1.1, '#ffe0b0', 1)
})
