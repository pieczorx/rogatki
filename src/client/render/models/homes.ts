import type {Random} from '../../../shared/random.ts'
import {Shape, shade} from '../kit.ts'
import {
  antenna,
  awning,
  balcony,
  beds,
  bench,
  bin,
  bush,
  chimney,
  DACHY,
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
  neon,
  nth,
  on,
  type Pane,
  pane,
  panes,
  parasol,
  parked,
  patch,
  paving,
  plate,
  pool,
  shell,
  shine,
  sign,
  slab,
  slopePanels,
  spire,
  T,
  table,
  thuja,
  trampoline,
  tree,
  wall,
  wallOf
} from './miasto/klocki.ts'
import {variants} from './tools.ts'

export {kamienica, kamienicaRog} from './miasto/kamienice.ts'
export {akademik, blok, wiezowiec} from './miasto/bloki.ts'

// Domy jednorodzinne. Działka to jedno pole: front na +Z, chodnik zaczyna się zaraz za z = 0.5.
// `c` to numer zestawu kolorów, a układ domu zależy tylko od funkcji.

type Home = (s: Shape, c: number, random: Random) => void

const WIN: Pane = {frame: T.biel, sill: T.biel, bars: [1, 0]}
const GRASS = [T.trawnik, '#83b346', '#90bf52'] as const

const garden = (s: Shape, c: number): Shape => lawn(s, 0, 0, 0.99, 0.99, nth(GRASS, c))

/** Kostka PRL: sześcian na wysokiej piwnicy, taras z lastryko i dach prawie płaski */
const kostka: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth([T.krem, '#d9b27c', '#b9c6b2'], c)
  const strip = nth(['#a5705a', '#7a5a48', '#66756a'], c)
  const [x, z, w, d] = [0.03, -0.13, 0.64, 0.58]
  shell(s, x, 0, z, w + 0.02, 0.2, d + 0.02, strip)
  shell(s, x, 0.2, z, w, 0.84, d, paint)
  hipRoof(s, x, 1.04, z, w, 0.13, d, nth(DACHY, c + 1), 0, 0.06)
  const f = wallOf(x, z, w, d, 0)
  // Brzydki pas między oknami, bez którego kostka nie jest kostką
  plate(s, f, -0.17, 0.29, 0.26, 0.7, shade(paint, 0.88))
  panes(s, f, [-0.17], [0.34, 0.74], 0.2, 0.19, random, WIN)
  door(s, f, 0.17, T.drewnoC, {y: 0.2, roof: strip, lamp: true})
  slab(s, f, 0.17, 0, 0.3, 0.2, 0.13, T.beton, {bottom: false})
  for (let i = 0; i < 3; i++) slab(s, f, 0.17, 0, 0.26, 0.15 - i * 0.05, 0.05, T.beton, {from: 0.13 + i * 0.05, bottom: false})
  balcony(s, f, 0.17, 0.72, 0.28, nth(['#7d6b5a', '#4f7a5c', '#a5563f'], c), {deep: 0.13, stuff: 1})
  pane(s, f, 0.17, 0.74, 0.17, 0.22, random, WIN)
  const r = wallOf(x, z, w, d, 1)
  const l = wallOf(x, z, w, d, 3)
  panes(s, r, [-0.13, 0.13], [0.34, 0.74], 0.15, 0.18, random, WIN)
  panes(s, l, [-0.13, 0.13], [0.74], 0.15, 0.18, random, WIN)
  panes(s, r, [-0.13], [0.06], 0.14, 0.08, random)
  // Garaż w piwnicy, do którego od lat nie mieści się nic poza słoikami
  slab(s, l, 0.09, 0, 0.26, 0.19, 0.012, '#8b6a4a', {bottom: false})
  panes(s, wallOf(x, z, w, d, 2), [-0.17, 0.15], [0.34, 0.74], 0.17, 0.18, random, WIN)
  chimney(s, x + 0.12, 1.1, z - 0.1, 0.2)
  dish(s, x - 0.2, 1.12, z + 0.33, 0.08)
  patch(s, 0.2, 0.4, 0.15, 0.2, T.sciezka)
  patch(s, -0.4, 0.02, 0.17, 0.96, '#b3aca0')
  if (c !== 1) parked(s, -0.4, 0.2, Math.PI / 2, nth([0, 1, 8], c), 0.62)
  for (let i = 0; i < 4; i++) thuja(s, 0.45, 0.32 - i * 0.18, 0.3 + (i % 2) * 0.07, i)
  fence(s, -0.29, 0.485, 0.1, 0.485, 'prety', '#5f7f68')
  fence(s, 0.3, 0.485, 0.49, 0.485, 'prety', '#5f7f68')
  flowers(s, -0.1, 0.41, 0.3, 0.09, c + 1)
  if (c === 1) laundry(s, -0.36, -0.3, 0.2, Math.PI / 2)
}

/** Bliźniak: każda połowa ma swój pomysł na elewację i swojego szwagra */
const blizniak: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth(
    [
      [T.krem, T.szalwia],
      [T.blekit, T.biel],
      [T.roz, T.piasek]
    ] as const,
    c
  )
  const roof = nth(
    [
      ['#c65f3b', '#8b95a1'],
      ['#8b95a1', '#d98a52'],
      ['#d98a52', '#c65f3b']
    ] as const,
    c
  )
  const [z, d] = [-0.12, 0.56]
  for (const m of [0, 1] as const) {
    const x = m ? 0.24 : -0.24
    shell(s, x, 0, z, 0.48, 0.74, d, paint[m])
    slab(s, wallOf(x, z, 0.48, d, 0), 0, 0, 0.48, 0.09, 0.012, shade(paint[m], 0.7), {bottom: false})
    gableRoof(s, x, 0.74, z, 0.48, 0.34, d, roof[m], {wall: paint[m], verge: 0, eave: 0.07})
    const f = wallOf(x, z, 0.48, d, 0)
    const k = m ? 1 : -1
    door(s, f, -k * 0.13, m ? '#5a7a5c' : '#8a4a34', {roof: roof[m], step: true})
    pane(s, f, k * 0.08, 0.16, 0.2, 0.2, random, {...WIN, flowers: m === 1})
    panes(s, f, [-0.12, 0.12], [0.5], 0.13, 0.17, random, WIN)
    dormer(s, x + k * 0.03, 0.8, z + d * 0.36, 0.17, 0.15, 0.2, shade(paint[m], 1.05), roof[m], random)
    const side = wallOf(x, z, 0.48, d, m ? 1 : 3)
    panes(s, side, [-0.13, 0.13], [0.16, 0.5], 0.13, 0.17, random, WIN)
    pane(s, side, 0, 0.82, 0.12, 0.13, random, WIN)
    panes(s, wallOf(x, z, 0.48, d, 2), [-0.11, 0.11], [0.16, 0.5], 0.13, 0.17, random, WIN)
    patch(s, x - k * 0.13, 0.35, 0.12, 0.3, T.sciezka)
  }
  // Mur graniczny wystaje ponad dach, bo tak ustalili prawnicy
  s.box(0, 0.7, z, 0.045, 0.45, 0.18, T.biel)
  chimney(s, 0, 1.1, z - 0.02, 0.14)
  fence(s, 0, 0.17, 0, 0.485, 'deski', T.drewnoJ, 0.2)
  hedge(s, -0.45, 0.46, -0.2, 0.46, 0.14)
  fence(s, 0.2, 0.485, 0.49, 0.485, 'sztachety', T.biel)
  flowers(s, 0.36, 0.38, 0.18, 0.1, c)
  bush(s, -0.38, 0.33, 0.08, c)
  trampoline(s, 0.38, -0.42, 0.075)
}

/** Drewniany dom z gankiem, malwami i dziadkiem na ławce */
const drewniany: Home = (s, c, random) => {
  garden(s, c)
  const wood = nth(['#9c6a3c', '#7a5236', '#b5854f'], c)
  const trim = nth([T.biel, '#7fa8c4', '#e9e2cf'], c)
  const roof = nth(['#6b5a4c', '#b8613f', '#4f5a52'], c)
  const [z, d, w] = [-0.14, 0.5, 0.8]
  s.box(0, 0, z, w + 0.03, 0.09, d + 0.03, '#8d8a84')
  shell(s, 0, 0.09, z, w, 0.44, d, wood)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.09)
    const long = k % 2 ? d : w
    for (let i = 1; i < 6; i++) plate(s, q, 0, i * 0.073, long, 0.012, shade(wood, 0.72), 0.004)
    for (const m of [-1, 1]) slab(s, q, m * (long / 2 - 0.02), 0, 0.045, 0.44, 0.014, shade(wood, 0.82), {bottom: false})
  }
  gableRoof(s, 0, 0.53, z, w, 0.42, d, roof, {wall: shade(wood, 1.1), eave: 0.1, verge: 0.07})
  const f = wallOf(0, z, w, d, 0, 0.09)
  panes(s, f, [-0.27, 0.27], [0.13], 0.15, 0.17, random, {frame: trim, shutters: trim, bars: [1, 1], flowers: true})
  // Ganek na dwóch słupkach z własnym daszkiem
  s.box(0, 0, 0.21, 0.32, 0.09, 0.24, T.drewnoJ, {top: '#dcb880'})
  s.box(0, 0, 0.36, 0.22, 0.045, 0.08, T.drewnoJ)
  for (const m of [-1, 1]) {
    s.box(m * 0.14, 0.09, 0.31, 0.03, 0.34, 0.03, trim)
    s.box(m * 0.14, 0.09, 0.21, 0.02, 0.12, 0.2, trim)
  }
  gableRoof(s, 0, 0.43, 0.21, 0.32, 0.17, 0.24, roof, {along: 'z', wall: trim, eave: 0.04, verge: 0.03})
  door(s, f, 0, nth(['#4f7a5c', '#8a4a34', '#3f6f8f'], c), {step: false, h: 0.36, lamp: true})
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.09)
    pane(s, q, 0, 0.13, 0.15, 0.17, random, {frame: trim, shutters: trim, bars: [1, 1]})
    pane(s, q, 0, 0.5, 0.12, 0.13, random, {frame: trim})
  }
  panes(s, wallOf(0, z, w, d, 2, 0.09), [-0.2, 0.2], [0.13], 0.14, 0.16, random, {frame: trim})
  chimney(s, 0.2, 0.74, z - 0.07, 0.26)
  fenced(s, 0, 0, 0.97, 0.97, 'sztachety', nth(['#cfa268', T.biel, '#a8856a'], c), [-0.09, 0.09])
  patch(s, 0, 0.44, 0.13, 0.12, T.sciezka)
  // Malwy
  s.as({season: 'kwiat', sway: 0.35}, q => {
    for (let i = 0; i < 6; i++) {
      const x = -0.42 + i * 0.165 + (i > 2 ? 0.02 : 0)
      const h = 0.2 + random() * 0.12
      if (Math.abs(x) < 0.17) continue
      q.box(x, 0, 0.19, 0.012, h, 0.012, '#5f8a3a')
      for (let k = 0; k < 3; k++)
        q.box(
          x,
          h * (0.45 + k * 0.24),
          0.19,
          0.055 - k * 0.008,
          0.04,
          0.055 - k * 0.008,
          nth(['#e0708f', '#c9405a', '#f0c23a', '#f2eee4'], i + c),
          {taper: 0.7}
        )
    }
  })
  bench(s, -0.29, 0.32, 0)
  if (c !== 1) figure(s, -0.33, 0.33, 0.25, '#6a7f5a', {y: 0.06, hair: '#cfd0cc'})
  tree(s, 0.36, 0.36, 0.55, c + 3, 'owoc')
}

/** Dworek: biały ganek z kolumnami, łamany polski dach i dwie lipy */
const dworek: Home = (s, c, random) => {
  garden(s, c)
  const roof = nth(['#b8613f', '#a8846a', '#c65f3b'], c)
  const paint = nth([T.biel, '#efe0bd', '#e7dccb'], c)
  const [z, d, w] = [-0.13, 0.48, 0.82]
  s.box(0, 0, z, w + 0.04, 0.08, d + 0.04, '#a8a298')
  shell(s, 0, 0.08, z, w, 0.42, d, paint)
  hipRoof(s, 0, 0.5, z, w, 0.15, d, roof, w - 0.1, 0.08)
  shell(s, 0, 0.62, z, w - 0.16, 0.09, d - 0.18, paint)
  hipRoof(s, 0, 0.71, z, w - 0.16, 0.22, d - 0.18, shade(roof, 1.08), 0.4, 0.05)
  const f = wallOf(0, z, w, d, 0, 0.08)
  panes(s, f, [-0.32, -0.19, 0.19, 0.32], [0.12], 0.09, 0.2, random, {frame: '#d8cdb4', bars: [1, 2], brow: T.biel})
  s.box(0, 0, 0.18, 0.36, 0.08, 0.2, T.beton, {top: '#cfcabd'})
  s.box(0, 0, 0.31, 0.28, 0.04, 0.07, T.beton)
  for (const x of [-0.14, -0.05, 0.05, 0.14]) s.cylinder(x, 0.08, 0.25, 0.022, 0.38, T.biel, {sides: 7, r2: 0.018})
  s.box(0, 0.46, 0.18, 0.37, 0.045, 0.2, T.biel, {bottom: true})
  gableRoof(s, 0, 0.505, 0.18, 0.37, 0.15, 0.2, roof, {along: 'z', wall: T.biel, eave: 0.02, verge: 0.02})
  neon(s, q => q.box(0, 0.4, 0.2, 0.03, 0.045, 0.03, '#ffdfa0'), 0.6)
  door(s, f, 0, T.drewnoC, {step: false, wide: 0.13, h: 0.33})
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, w, d, k, 0.08), [-0.12, 0.12], [0.12], 0.1, 0.2, random, {frame: '#d8cdb4', bars: [1, 2]})
  panes(s, wallOf(0, z, w, d, 2, 0.08), [-0.26, 0, 0.26], [0.12], 0.1, 0.2, random, {frame: '#d8cdb4'})
  for (const x of [-0.19, 0.19]) chimney(s, x, 0.8, z, 0.24, T.biel, 0.08)
  paving(s, 0, 0.42, 0.22, 0.15, 0.08, T.sciezka)
  patch(s, 0, 0.36, 0.5, 0.06, T.sciezka)
  hedge(s, -0.45, 0.45, -0.18, 0.45, 0.12)
  hedge(s, 0.18, 0.45, 0.45, 0.45, 0.12)
  for (const x of [-0.27, 0.27]) flowers(s, x, 0.37, 0.22, 0.07, c + 2)
  thuja(s, -0.45, 0.1, 0.42, 1)
  thuja(s, 0.45, 0.1, 0.42, 2)
  globe(s, -0.13, 0.46, 0.28)
}

/** Dom z lat osiemdziesiątych: stromy szczyt od ulicy, balkon na całą szerokość i siding „na chwilę” */
const poddasze: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth([T.krem, '#cfd6bd', '#d7a58d'], c)
  const roof = nth(['#d98a52', '#8b95a1', '#c65f3b'], c)
  const [x, z, w, d] = [0.06, -0.1, 0.7, 0.62]
  shell(s, x, 0, z, w, 0.44, d, paint)
  slab(s, wallOf(x, z, w, d, 0), 0, 0, w, 0.1, 0.012, '#8a7a6c', {bottom: false})
  gableRoof(s, x, 0.44, z, w, 0.66, d, roof, {along: 'z', wall: nth(['#a8794c', paint, '#8a5f40'], c), eave: 0.08, verge: 0.09})
  const f = wallOf(x, z, w, d, 0)
  balcony(s, f, 0, 0.46, w * 0.94, nth([T.drewno, '#e9e4d6', '#5a4a3f'], c), {deep: 0.15, rail: 'prety', stuff: 1})
  glass(s, q => plate(q, f, 0.09, 0.49, 0.16, 0.26, T.szyba, 0.012, 1))
  pane(s, f, -0.13, 0.55, 0.15, 0.17, random, WIN)
  pane(s, f, 0, 0.84, 0.12, 0.11, random, WIN)
  door(s, f, 0.17, T.drewnoC, {frame: T.biel, lamp: true})
  slab(s, f, -0.14, 0, 0.28, 0.33, 0.014, nth(['#9c6b45', '#d8d4ca', '#6f4a2c'], c), {bottom: false})
  for (let i = 1; i < 4; i++) plate(s, f, -0.14, i * 0.08, 0.28, 0.008, '#5a4030', 0.016)
  for (const k of [1, 3] as const) panes(s, wallOf(x, z, w, d, k), [-0.17, 0.13], [0.14], 0.15, 0.18, random, WIN)
  panes(s, wallOf(x, z, w, d, 2), [-0.16, 0.16], [0.14, 0.52], 0.14, 0.17, random, WIN)
  chimney(s, x + 0.12, 0.85, z - 0.12, 0.3)
  chimney(s, x - 0.09, 0.95, z - 0.17, 0.2)
  if (c === 0) {
    const at = (t: number, p: number): readonly [number, number, number] => [x + (w / 2) * (1 - t) + 0.05, 0.47 + 0.66 * t + 0.02, z + p]
    s.as({gloss: 0.9, season: 'odsniezany'}, q => {
      for (let i = 0; i < 3; i++)
        for (const [a, b] of [
          [0.12, 0.44],
          [0.48, 0.8]
        ] as const)
          q.quad(
            at(a, 0.2 - i * 0.18),
            at(a, 0.03 - i * 0.18),
            at(b, 0.03 - i * 0.18),
            at(b, 0.2 - i * 0.18),
            i % 2 ? '#1f3f78' : '#2a5194'
          )
    })
  } else dish(s, x - 0.3, 0.56, 0.3, 0.085)
  patch(s, x - 0.14, 0.36, 0.26, 0.28, '#b3aca0')
  patch(s, x + 0.17, 0.36, 0.12, 0.28, T.sciezka)
  if (c !== 2) parked(s, x - 0.14, 0.36, Math.PI / 2, nth([2, 10, 1], c), 0.5)
  fence(s, 0.31, 0.485, 0.49, 0.485, 'mur', '#c9b79a')
  fence(s, -0.49, 0.485, -0.24, 0.485, 'mur', '#c9b79a')
  fence(s, -0.485, 0.46, -0.485, -0.46, 'siatka', '#7f8a86', 0.15)
  for (let i = 0; i < 5; i++) thuja(s, -0.41, 0.38 - i * 0.17, 0.26 + (i % 2) * 0.05, i + c)
  bush(s, 0.43, 0.4, 0.06, 2)
}

/** Nowoczesna stodoła: czarna blacha, dębowe deski i salon, w którym widać wszystko */
const stodola: Home = (s, c, random) => {
  garden(s, c)
  const skin = nth(['#33363f', '#e9e6de', '#5a5f58'], c)
  const wood = nth(['#c08a52', '#9c6a3f', '#d3a56c'], c)
  const [x, z, w, d] = [-0.12, -0.08, 0.48, 0.76]
  shell(s, x, 0, z, w, 0.48, d, skin)
  gableRoof(s, x, 0.48, z, w, 0.42, d, skin, {along: 'z', wall: skin, eave: 0.006, verge: 0.045, thick: 0.03})
  const f = wallOf(x, z, w, d, 0)
  slab(s, f, 0, 0, w - 0.02, 0.05, 0.05, wood, {bottom: false})
  glass(s, q => {
    plate(q, f, 0, 0.05, w - 0.07, 0.4, '#86aebd', 0.01, 1)
    q.tri(on(f, -w / 2 + 0.05, 0.48, 0.01), on(f, w / 2 - 0.05, 0.48, 0.01), on(f, 0, 0.83, 0.01), '#7aa3b5', 1)
  })
  for (const a of [-0.105, 0.105]) slab(s, f, a, 0.05, 0.02, 0.6, 0.02, wood, {bottom: false})
  slab(s, f, 0, 0.45, w - 0.03, 0.035, 0.022, wood)
  // W środku kanapa i telewizor, bo zasłon nie przewidziano w projekcie
  s.as({season: 'czysty'}, q =>
    plate(plate(q, f, -0.13, 0.07, 0.13, 0.1, '#c67c5b', 0.014, 0.6), f, 0.15, 0.16, 0.11, 0.08, '#2a2b33', 0.014)
  )
  const rise = 0.42 / (w / 2)
  for (const m of [-1, 1]) {
    // Rąbek stojący na blasze
    for (let i = 0; i < 6; i++) {
      const p = z - d / 2 + 0.05 + i * 0.132
      const top = (u: number, k: number): readonly [number, number, number] => [x + m * u, 0.48 + (w / 2 - u) * rise + 0.036 + k, p]
      const [a, b, e, g] = [top(w / 2, 0), top(0.02, 0), top(0.02, 0.014), top(w / 2, 0.014)]
      s.quad(a, b, e, g, shade(skin, 1.25)).quad(b, a, g, e, shade(skin, 1.25))
    }
  }
  const r = wallOf(x, z, w, d, 1)
  const l = wallOf(x, z, w, d, 3)
  glass(s, q => plate(plate(q, l, 0, 0.1, 0.42, 0.24, T.szyba, 0.01, 1), r, 0.24, 0.12, 0.2, 0.22, T.szyba, 0.01, 1))
  panes(s, wallOf(x, z, w, d, 2), [0], [0.12, 0.52], 0.17, 0.22, random, {frame: '#22242b'})
  // Garaż z desek i biały SUV, którego nikt nie wstawia do garażu
  const g = wallOf(0.28, -0.2, 0.32, 0.46, 0)
  shell(s, 0.28, 0, -0.2, 0.32, 0.33, 0.46, wood)
  flatRoof(s, 0.28, 0.33, -0.2, 0.32, 0.46, '#33363f', {h: 0.035, floor: '#7fa352'})
  for (let i = 1; i < 6; i++)
    for (const q of [g, wallOf(0.28, -0.2, 0.32, 0.46, 1)])
      plate(s, q, (i / 6 - 0.5) * (q === g ? 0.32 : 0.46), 0, 0.008, 0.31, shade(wood, 0.68), 0.004)
  slab(s, g, 0, 0, 0.24, 0.25, 0.01, '#44474f', {bottom: false})
  paving(s, 0.29, 0.27, 0.28, 0.44, 0.14, '#c4bfb4', 1)
  parked(s, 0.29, 0.28, Math.PI / 2, nth([9, 11, 2], c), 0.62)
  chimney(s, x + 0.08, 0.78, z - 0.2, 0.2, '#33363f', 0.07)
  patch(s, x, 0.4, w + 0.04, 0.16, wood, 1)
  table(s, x - 0.02, 0.41, '#33363f')
  for (let i = 0; i < 4; i++)
    s.as({season: 'trawa', sway: 0.4}, q =>
      q.lathe(
        -0.44,
        0,
        0.36 - i * 0.2,
        [
          [0.045, 0],
          [0.07, 0.12],
          [0, 0.22]
        ],
        ['#b9ad5f', '#d9cf8a'],
        5,
        i
      )
    )
  hedge(s, 0.46, 0.46, 0.46, -0.44, 0.15, 0.06)
}

/** Podmiejski z wielkim garażem, koszem nad bramą i dwoma autami na jeden podjazd */
const garaz: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth([T.piasek, T.blekit, T.biel], c)
  const roof = nth(['#d98a52', '#6a7482', '#8d9c76'], c)
  shell(s, -0.17, 0, -0.17, 0.56, 0.72, 0.52, paint)
  hipRoof(s, -0.17, 0.72, -0.17, 0.56, 0.27, 0.52, roof, 0.08, 0.075)
  shell(s, 0.26, 0, -0.13, 0.38, 0.4, 0.6, shade(paint, 0.95))
  gableRoof(s, 0.26, 0.4, -0.13, 0.38, 0.2, 0.6, roof, {along: 'z', wall: shade(paint, 0.95), eave: 0.05, verge: 0.05})
  const f = wallOf(-0.17, -0.17, 0.56, 0.52, 0)
  slab(s, f, 0, 0, 0.56, 0.2, 0.012, '#9a8f86', {bottom: false})
  door(s, f, 0.15, T.drewnoC, {frame: T.biel, h: 0.38, roof, lamp: true})
  pane(s, f, -0.11, 0.17, 0.24, 0.2, random, {...WIN, bars: [2, 0], flowers: true})
  panes(s, f, [-0.14, 0.12], [0.48], 0.15, 0.17, random, WIN)
  const g = wallOf(0.26, -0.13, 0.38, 0.6, 0)
  slab(s, g, 0, 0, 0.3, 0.3, 0.012, T.biel, {bottom: false})
  for (let i = 1; i < 4; i++) plate(s, g, 0, i * 0.075, 0.3, 0.008, '#b8b4aa', 0.014)
  slab(s, g, 0, 0.36, 0.14, 0.1, 0.02, T.biel)
  plate(s, g, 0, 0.375, 0.05, 0.04, T.czerwien, 0.023)
  slab(s, g, 0, 0.36, 0.07, 0.008, 0.07, T.pomarancz)
  panes(s, wallOf(-0.17, -0.17, 0.56, 0.52, 3), [-0.12, 0.12], [0.16, 0.48], 0.14, 0.18, random, WIN)
  panes(s, wallOf(-0.17, -0.17, 0.56, 0.52, 2), [-0.12, 0.12], [0.16, 0.48], 0.14, 0.18, random, WIN)
  pane(s, wallOf(0.26, -0.13, 0.38, 0.6, 1), 0, 0.14, 0.18, 0.12, random, WIN)
  chimney(s, -0.26, 0.86, -0.24, 0.22)
  patch(s, 0.26, 0.33, 0.36, 0.33, '#aaa59b')
  parked(s, 0.17, 0.32, Math.PI / 2, nth([3, 9, 11], c), 0.48)
  parked(s, 0.35, 0.34, -Math.PI / 2, nth([13, 0, 8], c), 0.48)
  paving(s, -0.02, 0.3, 0.13, 0.38, 0.1, T.sciezka)
  tree(s, -0.33, 0.3, 0.62, c + 7, c === 1 ? 'owoc' : 'kula')
  hedge(s, -0.46, 0.46, -0.12, 0.46, 0.11, 0.06)
  s.box(0.06, 0, 0.45, 0.02, 0.13, 0.02, T.drewno).box(0.06, 0.13, 0.45, 0.05, 0.05, 0.07, nth([T.czerwien, T.granat, T.zielen], c))
}

/** Chata z warzywniakiem: grządki, tunel foliowy i strach, którego boi się tylko listonosz */
const warzywniak: Home = (s, c, random) => {
  lawn(s, 0, 0, 0.99, 0.99, '#86b04a')
  const paint = nth(['#efe8d8', '#d5b27c', '#cfd9d6'], c)
  const roof = nth(['#c65f3b', '#6b5a4c', '#b8613f'], c)
  const [x, z, w, d] = [-0.2, -0.2, 0.52, 0.46]
  shell(s, x, 0, z, w, 0.42, d, paint)
  gableRoof(s, x, 0.42, z, w, 0.36, d, roof, {wall: '#b58a58', eave: 0.08, verge: 0.06})
  const f = wallOf(x, z, w, d, 0)
  door(s, f, 0.12, nth(['#3f6f8f', '#4f7a5c', '#8a4a34'], c), {lamp: true})
  pane(s, f, -0.11, 0.14, 0.17, 0.17, random, {
    frame: T.biel,
    shutters: nth(['#3f6f8f', '#4f7a5c', '#8a4a34'], c),
    bars: [1, 1],
    flowers: true
  })
  pane(s, wallOf(x, z, w, d, 3), 0, 0.14, 0.15, 0.17, random, WIN)
  pane(s, wallOf(x, z, w, d, 1), 0, 0.14, 0.15, 0.17, random, WIN)
  pane(s, wallOf(x, z, w, d, 1), 0, 0.5, 0.11, 0.11, random, WIN)
  panes(s, wallOf(x, z, w, d, 2), [-0.12, 0.12], [0.14], 0.14, 0.16, random, WIN)
  chimney(s, x - 0.1, 0.62, z - 0.04, 0.22)
  beds(s, -0.27, 0.3, 0.36, 0.3, c + 1)
  beds(s, 0.31, 0.32, 0.28, 0.26, c + 5)
  patch(s, 0.04, 0.27, 0.11, 0.45, T.sciezka)
  // Tunel foliowy z pomidorami
  const n = 5
  const arc = (i: number, p: number): readonly [number, number, number] => [
    0.3 - Math.cos((i / n) * Math.PI) * 0.13,
    Math.sin((i / n) * Math.PI) * 0.17 + 0.01,
    p
  ]
  s.as({gloss: 0.6, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++)
        q.quad(
          arc(i, 0.03 - k * 0.15),
          arc(i, -0.12 - k * 0.15),
          arc(i + 1, -0.12 - k * 0.15),
          arc(i + 1, 0.03 - k * 0.15),
          (i + k) % 2 ? '#d9e6e0' : '#cbdcd6'
        )
      q.tri([0.3, 0.01, 0.03], arc(i + 1, 0.03), arc(i, 0.03), '#b5cfc0').tri(
        [0.3, 0.01, -0.42],
        arc(i, -0.42),
        arc(i + 1, -0.42),
        '#b5cfc0'
      )
    }
  })
  // Strach na wróble w garniturze po weselu
  s.box(0.08, 0, 0.42, 0.014, 0.3, 0.014, T.drewnoC)
    .box(0.08, 0.2, 0.42, 0.18, 0.05, 0.03, '#3f4757')
    .box(0.08, 0.13, 0.42, 0.08, 0.1, 0.045, '#3f4757')
  s.box(0.08, 0.27, 0.42, 0.055, 0.055, 0.055, '#e6c98a')
    .box(0.08, 0.32, 0.42, 0.1, 0.012, 0.1, T.czern)
    .box(0.08, 0.33, 0.42, 0.055, 0.04, 0.055, T.czern)
  fence(s, -0.49, 0.485, -0.02, 0.485, 'sztachety', T.drewnoJ, 0.14)
  fence(s, 0.12, 0.485, 0.49, 0.485, 'sztachety', T.drewnoJ, 0.14)
  fence(s, 0.485, 0.47, 0.485, -0.47, 'sztachety', T.drewnoJ, 0.14)
  tree(s, -0.42, 0.08, 0.5, c, 'owoc')
  bin(s, -0.45, -0.04, '#3f7a9a')
}

/** „Gargamel”: wieżyczka, kolumny, lwy i tynk w kolorze budyniu */
const gargamel: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth(['#e8b9ae', '#ead48c', '#bcd0a4'], c)
  const roof = nth(['#3f7a5c', '#a5402f', '#3f5f8f'], c)
  const [x, z, w, d] = [0.07, -0.14, 0.66, 0.54]
  s.box(x, 0, z, w + 0.03, 0.07, d + 0.03, '#a89a8c')
  shell(s, x, 0.07, z, w, 0.68, d, paint)
  hipRoof(s, x, 0.75, z, w, 0.36, d, roof, 0.16, 0.08)
  // Wieżyczka na rogu, bo sąsiad ma tylko garaż
  const [tx, tz] = [-0.27, 0.1]
  s.cylinder(tx, 0, tz, 0.155, 0.98, shade(paint, 1.06), {sides: 8, turn: Math.PI / 8})
  s.cylinder(tx, 0.94, tz, 0.175, 0.045, T.biel, {sides: 8, turn: Math.PI / 8})
  spire(s, tx, 0.985, tz, 0.215, 0.4, roof, 8)
  for (const [turn, y] of [
    [0, 0.2],
    [-Math.PI / 4, 0.52],
    [0, 0.66],
    [Math.PI / 4, 0.66],
    [-Math.PI / 2, 0.66],
    [-Math.PI / 2, 0.24]
  ] as const)
    pane(s, wall(tx + Math.sin(turn) * 0.143, tz + Math.cos(turn) * 0.143, turn), 0, y, 0.08, 0.2, random, {frame: T.biel, sill: T.biel})
  const f = wallOf(x, z, w, d, 0, 0.07)
  door(s, f, 0.08, T.drewnoC, {frame: T.biel, step: false, wide: 0.17, h: 0.36})
  s.box(x + 0.08, 0, 0.2, 0.34, 0.07, 0.16, T.beton, {top: '#d3c3ae'}).box(x + 0.08, 0, 0.3, 0.28, 0.035, 0.06, T.beton)
  for (const m of [-0.14, 0.14])
    s.cylinder(x + 0.08 + m, 0.07, 0.25, 0.024, 0.37, T.biel, {sides: 7}).box(x + 0.08 + m, 0.42, 0.25, 0.065, 0.025, 0.065, T.biel)
  s.box(x + 0.08, 0.44, 0.2, 0.37, 0.035, 0.17, T.biel, {bottom: true})
  for (let i = 0; i < 7; i++) s.box(x - 0.075 + i * 0.052, 0.475, 0.275, 0.018, 0.075, 0.018, T.biel)
  s.box(x + 0.08, 0.55, 0.275, 0.36, 0.018, 0.03, T.biel)
  pane(s, f, 0.08, 0.42, 0.2, 0.21, random, {...WIN, bars: [2, 0]})
  panes(s, f, [0.26], [0.12, 0.44], 0.09, 0.18, random, {...WIN, bars: [0, 1]})
  for (const k of [1, 3] as const)
    panes(s, wallOf(x, z, w, d, k, 0.07), k === 1 ? [-0.14, 0.12] : [0.14], [0.12, 0.44], 0.13, 0.18, random, WIN)
  panes(s, wallOf(x, z, w, d, 2, 0.07), [-0.18, 0, 0.18], [0.12, 0.44], 0.12, 0.18, random, WIN)
  chimney(s, x + 0.2, 0.86, z - 0.12, 0.26, T.biel)
  dormer(s, x + 0.08, 0.8, z + 0.27, 0.19, 0.16, 0.18, T.biel, roof, random)
  // Lwy na słupkach, w wersji oszczędnej
  for (const m of [-0.02, 0.3]) {
    s.box(m, 0, 0.45, 0.075, 0.18, 0.075, '#c9b79a').box(m, 0.18, 0.45, 0.095, 0.02, 0.095, T.biel)
    s.box(m, 0.2, 0.445, 0.04, 0.055, 0.06, '#d9c27a', {taper: 0.8}).ico(m, 0.275, 0.465, 0.034, '#caa850', {jag: 0.15, seed: 2})
  }
  fence(s, -0.485, 0.45, -0.07, 0.45, 'prety', '#2f3a36', 0.16)
  fence(s, 0.35, 0.45, 0.485, 0.45, 'prety', '#2f3a36', 0.16)
  paving(s, 0.14, 0.4, 0.2, 0.19, 0.07, '#d3b8a0')
  s.cylinder(-0.24, 0, 0.37, 0.09, 0.05, T.biel, {sides: 8, top: T.woda})
    .cylinder(-0.24, 0.05, 0.37, 0.02, 0.08, T.biel, {sides: 6})
    .cylinder(-0.24, 0.12, 0.37, 0.045, 0.02, T.biel, {sides: 7, top: T.woda})
  for (let i = 0; i < 3; i++) thuja(s, 0.45, 0.28 - i * 0.2, 0.34, i)
}

/** Szeregowiec: trzy wąskie domki, każdy właściciel zdążył już zmienić kolor */
const szereg: Home = (s, c, random) => {
  garden(s, c)
  const list = nth(
    [
      ['#d8a497', T.krem, '#a4b89d'],
      [T.blekit, '#d3a549', T.biel],
      ['#c67c5b', '#cfd3cf', '#93acc2']
    ] as const,
    c
  )
  const [z, d] = [-0.16, 0.56]
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.33
    const h = 0.86
    const f = wallOf(x, z, 0.33, d, 0)
    shell(s, x, 0, z, 0.33, h, d, list[i]!)
    gableRoof(s, x, h, z, 0.33, 0.26, d, nth(DACHY, c + i * 2), {along: 'z', wall: shade(list[i]!, 1.08), eave: 0, verge: 0.05})
    door(s, f, -0.08, nth(['#4f7a5c', '#8a4a34', '#1d3157'], i + c), {wide: 0.13, h: 0.34, roof: T.stal})
    pane(s, f, 0.075, 0.14, 0.11, 0.2, random, WIN)
    panes(s, f, [-0.08, 0.08], [0.5], 0.1, 0.2, random, {frame: T.biel, sill: T.biel, flowers: i === 1})
    pane(s, f, 0, h + 0.02, 0.09, 0.1, random, {frame: T.biel})
    panes(s, wallOf(x, z, 0.33, d, 2), [0], [0.14, 0.5], 0.16, 0.2, random, WIN)
    chimney(s, x + 0.08, h + 0.12, z - 0.12, 0.2)
    patch(s, x - 0.08, 0.31, 0.09, 0.36, T.sciezka)
    if (i < 2) hedge(s, x + 0.165, 0.18, x + 0.165, 0.45, 0.1, 0.04)
    if ((i + c) % 3 === 0) flowers(s, x + 0.06, 0.33, 0.13, 0.18, i)
    else if ((i + c) % 3 === 1) bush(s, x + 0.07, 0.34, 0.075, i + c)
    else table(s, x + 0.07, 0.34, T.zolty)
    fence(s, x - 0.02, 0.485, x + 0.155, 0.485, 'prety', '#5a626f', 0.12)
  }
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, 0.99, d, k), [-0.12, 0.12], [0.5], 0.12, 0.18, random, WIN)
}

/** Willa modernisty: białe pudełka, taras i basen, w którym pływa liść */
const willa: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth([T.biel, '#dcd8ce', '#e9dcc4'], c)
  const accent = nth(['#a8753f', '#4b505b', '#b8613f'], c)
  shell(s, -0.08, 0, -0.18, 0.74, 0.44, 0.52, paint)
  flatRoof(s, -0.08, 0.44, -0.18, 0.74, 0.52, paint, {h: 0.05, floor: '#cfa268', over: 0.03})
  shell(s, 0.09, 0.49, -0.24, 0.5, 0.42, 0.36, accent)
  flatRoof(s, 0.09, 0.91, -0.24, 0.5, 0.36, paint, {h: 0.05, over: 0.05, floor: '#8f8f95'})
  const f = wallOf(-0.08, -0.18, 0.74, 0.52, 0)
  glass(s, q => plate(plate(q, f, -0.12, 0.03, 0.44, 0.36, '#86aebd', 0.01, 1), f, 0.31, 0.03, 0.05, 0.36, '#86aebd', 0.01, 1))
  for (const a of [-0.27, -0.12, 0.03]) plate(s, f, a, 0.03, 0.014, 0.36, '#33363f', 0.015)
  slab(s, f, 0.2, 0, 0.13, 0.4, 0.014, accent, {bottom: false})
  const u = wallOf(0.09, -0.24, 0.5, 0.36, 0, 0.49)
  for (let i = 1; i < 9; i++) plate(s, u, (i / 9 - 0.5) * 0.5, 0, 0.008, 0.4, shade(accent, 0.72), 0.004)
  glass(s, q => plate(q, u, -0.05, 0.08, 0.3, 0.24, T.szyba, 0.012, 1))
  pane(s, wallOf(0.09, -0.24, 0.5, 0.36, 1, 0.49), 0, 0.1, 0.2, 0.2, random, {frame: '#33363f'})
  pane(s, wallOf(-0.08, -0.18, 0.74, 0.52, 1), 0, 0.12, 0.26, 0.2, random, {frame: '#33363f'})
  panes(s, wallOf(-0.08, -0.18, 0.74, 0.52, 2), [-0.2, 0.15], [0.12], 0.22, 0.2, random, {frame: '#33363f'})
  pane(s, wallOf(0.09, -0.24, 0.5, 0.36, 2, 0.49), 0, 0.1, 0.24, 0.2, random, {frame: '#33363f'})
  glass(s, q => slab(q, wall(-0.3, 0.07, 0, 0.49), 0, 0, 0.3, 0.1, 0.01, '#9fc0cc', {from: -0.01}))
  parasol(s, -0.31, -0.12, 0.13, nth([T.czerwien, T.zolty, T.blekitM], c), T.biel, 0.3, 0.46)
  table(s, -0.31, -0.12, T.biel, 0.452)
  // Taras i basen od frontu, żeby sąsiedzi widzieli
  patch(s, -0.12, 0.27, 0.72, 0.36, '#c9b48e')
  pool(s, -0.16, 0.3, 0.42, 0.2)
  for (const [i, x] of [0.12, 0.2].entries())
    s.box(x, 0.01, 0.3, 0.06, 0.03, 0.17, i ? T.biel : nth([T.czerwien, T.zolty, T.blekitM], c), {taper: 0.9})
  paving(s, 0.37, 0.24, 0.2, 0.48, 0.1, '#c4bfb4')
  parked(s, 0.37, 0.22, Math.PI / 2, nth([11, 9, 3], c), 0.58)
  hedge(s, -0.46, 0.46, 0.23, 0.46, 0.13, 0.06)
  hedge(s, -0.465, 0.42, -0.465, -0.44, 0.16, 0.05)
  tree(s, 0.41, -0.4, 0.5, c + 2, 'topola')
}

/** Domek trójkątny z działki, który miał być „tylko na lato” */
const trojkat: Home = (s, c, random) => {
  garden(s, c)
  const roof = nth(['#4f6a52', '#b8613f', '#6a7482'], c)
  const wood = nth(['#c4935c', '#a8753f', '#d3b07c'], c)
  const [x, z, w, d, h] = [-0.05, -0.1, 0.7, 0.62, 1.06]
  s.box(x, 0, z + 0.06, w + 0.02, 0.07, d + 0.16, '#9c958a', {top: '#c9a878'})
  gableRoof(s, x, 0.09, z, w - 0.1, h, d, roof, {along: 'z', wall: wood, eave: 0.03, verge: 0.07, thick: 0.045})
  const f = wall(x, z + d / 2, 0, 0.09)
  door(s, f, 0.09, nth(['#8a4a34', T.biel, '#4f7a5c'], c), {step: false, wide: 0.13, h: 0.36, frame: T.biel})
  pane(s, f, -0.09, 0.12, 0.15, 0.2, random, {frame: T.biel, bars: [1, 1], flowers: true})
  balcony(s, f, 0, 0.5, 0.26, T.drewnoC, {deep: 0.08, h: 0.09})
  pane(s, f, 0, 0.51, 0.13, 0.2, random, {frame: T.biel})
  glass(s, q => q.tri(on(f, -0.06, 0.78, 0.01), on(f, 0.06, 0.78, 0.01), on(f, 0, 0.95, 0.01), T.szyba, 1))
  const b = wall(x, z - d / 2, Math.PI, 0.09)
  panes(s, b, [-0.1, 0.1], [0.12], 0.12, 0.17, random, {frame: T.biel})
  pane(s, b, 0, 0.5, 0.12, 0.16, random, {frame: T.biel})
  chimney(s, x + 0.12, 0.66, z - 0.16, 0.36, '#8d8a84')
  // Taras, grill i hamak między sosną a słupkiem
  s.box(x + 0.09, 0, 0.35, 0.18, 0.035, 0.1, T.drewnoJ)
  s.box(0.38, 0, 0.26, 0.012, 0.12, 0.012, T.czern).ico(0.38, 0.14, 0.26, 0.05, T.czern, {squash: 0.7})
  tree(s, 0.4, -0.3, 0.95, c + 1, 'swierk')
  tree(s, -0.43, 0.38, 0.6, c + 4, 'swierk')
  s.box(0.41, 0, 0.05, 0.024, 0.24, 0.024, T.drewnoC)
  s.as({sway: 0.15}, q => {
    for (const [a, e] of [
      [-0.24, -0.15],
      [-0.15, -0.06],
      [-0.06, 0.03]
    ] as const) {
      const y = (t: number): number => 0.2 - Math.sin(((t + 0.24) / 0.27) * Math.PI) * 0.09
      q.quad([0.36, y(a), a], [0.36, y(e), e], [0.44, y(e), e], [0.44, y(a), a], '#d8453a').quad(
        [0.44, y(a), a],
        [0.44, y(e), e],
        [0.36, y(e), e],
        [0.36, y(a), a],
        '#b8352a'
      )
    }
  })
  patch(s, x + 0.09, 0.45, 0.12, 0.1, T.sciezka)
  fence(s, -0.485, 0.485, -0.04, 0.485, 'deski', T.drewnoJ, 0.1)
  fence(s, 0.12, 0.485, 0.485, 0.485, 'deski', T.drewnoJ, 0.1)
}

/** Parterówka z wielkim dachem i podwórkiem pełnym zabawek */
const parterowka: Home = (s, c, random) => {
  garden(s, c)
  const paint = nth(['#e6d6b8', '#d8a497', '#c3cfd2'], c)
  const roof = nth(['#8b95a1', '#d98a52', '#b8613f'], c)
  const [z, d, w] = [-0.2, 0.46, 0.86]
  shell(s, 0, 0, z, w, 0.42, d, paint)
  slab(s, wallOf(0, z, w, d, 0), 0, 0, w, 0.08, 0.01, '#a89a8c', {bottom: false})
  hipRoof(s, 0, 0.42, z, w, 0.34, d, roof, 0.42, 0.09)
  const f = wallOf(0, z, w, d, 0)
  door(s, f, -0.02, nth(['#8a4a34', T.biel, '#3f6f8f'], c), {frame: T.biel, lamp: true})
  panes(s, f, [-0.27, 0.27], [0.13], 0.24, 0.18, random, {...WIN, bars: [2, 0], flowers: true})
  for (const k of [1, 3] as const) pane(s, wallOf(0, z, w, d, k), 0, 0.13, 0.2, 0.18, random, WIN)
  panes(s, wallOf(0, z, w, d, 2), [-0.25, 0, 0.25], [0.13], 0.17, 0.18, random, WIN)
  chimney(s, 0.18, 0.62, z, 0.24)
  slopePanels(s, -0.12, 0.12, 0.45, z, d / 2 + 0.09, 0.34, 0.1, 0.62)
  trampoline(s, -0.29, 0.28, 0.14)
  if (c === 0) pool(s, 0.28, 0.3, 0.28, 0.18)
  else if (c === 1) laundry(s, 0.27, 0.28, 0.32)
  else {
    s.box(0.27, 0, 0.28, 0.26, 0.035, 0.22, T.drewnoJ, {top: '#e6d3a0'})
    s.box(0.22, 0.035, 0.27, 0.05, 0.05, 0.05, T.czerwien, {taper: 0.7}).box(0.31, 0.035, 0.31, 0.04, 0.03, 0.04, T.blekitM)
    figure(s, 0.33, 0.24, 0.17, T.zolty, {y: 0.035, hair: '#c98a3f'})
  }
  patch(s, -0.02, 0.27, 0.11, 0.46, T.sciezka)
  fenced(s, 0, 0.23, 0.97, 0.5, 'sztachety', nth([T.biel, '#cfa268', '#7fa08a'], c), [-0.09, 0.05], 0.14)
  bush(s, 0.42, 0.06, 0.07, c)
}

/** Dom w budowie od dziewiątego roku: goły pustak, betoniarka i folia zamiast okna */
const budowa: Home = (s, c, random) => {
  lawn(s, 0, 0, 0.99, 0.99, '#b3a06c')
  const block = nth(['#c4714e', '#c9c6be', '#b8654a'], c)
  const [x, z, w, d] = [-0.06, -0.12, 0.7, 0.58]
  s.box(x, 0, z, w + 0.02, 0.09, d + 0.02, '#77787c')
  shell(s, x, 0.09, z, w, 0.4, d, block)
  s.box(x, 0.49, z, w + 0.015, 0.05, d + 0.015, T.beton)
  shell(s, x, 0.54, z, w, 0.22, d, shade(block, 0.96))
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k, 0.09)
    const long = k % 2 ? d : w
    for (let i = 1; i < 5; i++) plate(s, q, 0, i * 0.08, long, 0.007, shade(block, 0.72), 0.003)
  }
  const f = wallOf(x, z, w, d, 0, 0.09)
  for (const [a, y, ww, h] of [
    [-0.19, 0.12, 0.2, 0.18],
    [0.17, 0.02, 0.14, 0.32],
    [-0.19, 0.5, 0.17, 0.15]
  ] as const)
    plate(s, f, a, y, ww, h, '#2f3238', 0.006)
  plate(s, f, -0.19, 0.12, 0.2, 0.18, '#b9d3dc', 0.012, 0.6)
  for (const k of [1, 2, 3] as const) plate(s, wallOf(x, z, w, d, k, 0.09), 0, 0.12, 0.18, 0.18, k === 2 ? '#b9d3dc' : '#2f3238', 0.007)
  // Więźba stoi, dachówki leżą na palecie i czekają na ekipę
  for (let i = 0; i < 6; i++) {
    const p = z + d / 2 + 0.02 - i * 0.124
    for (const m of [-1, 1])
      s.tube(
        [
          [x + m * (w / 2 + 0.05), 0.75, p],
          [x, 1.14, p]
        ],
        0.016,
        T.drewnoJ,
        {sides: 4}
      )
  }
  s.box(x, 1.12, z, 0.03, 0.035, d + 0.09, T.drewnoJ)
  if (c !== 0) {
    const at = (t: number, p: number): readonly [number, number, number] => [
      x - (w / 2 + 0.05) * (1 - t) - 0.012,
      0.77 + 0.39 * t + 0.015,
      p
    ]
    for (let i = 0; i < 4; i++)
      s.quad(
        at(i / 5, z - d / 2),
        at(i / 5, z + d / 2 - 0.06),
        at((i + 1) / 5, z + d / 2 - 0.06),
        at((i + 1) / 5, z - d / 2),
        i % 2 ? '#c65f3b' : '#b3563a'
      )
  }
  // Rusztowanie
  for (const px of [0.1, 0.3]) for (const pz of [0.24, 0.33]) s.box(px, 0, pz, 0.014, 0.95, 0.014, '#d8a02a')
  for (const y of [0.34, 0.66])
    s.box(0.2, y, 0.285, 0.26, 0.018, 0.11, T.drewnoJ, {bottom: true}).box(0.2, y + 0.12, 0.335, 0.24, 0.012, 0.012, '#d8a02a', {
      bottom: true
    })
  figure(s, 0.17, 0.285, 0.24, T.pomarancz, {y: 0.678, hair: T.zolty})
  // Paleta pustaków, betoniarka i piach
  s.box(-0.32, 0, 0.36, 0.22, 0.025, 0.15, T.drewno)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2 - (i > 1 ? 1 : 0); j++)
      s.box(-0.37 + j * 0.1, 0.025 + i * 0.055, 0.36, 0.09, 0.05, 0.13, shade('#c4714e', 1 + (i % 2) * 0.08))
  s.box(-0.09, 0, 0.36, 0.09, 0.07, 0.07, T.stal).ico(-0.09, 0.13, 0.36, 0.06, T.pomarancz, {squash: 1.1})
  s.lathe(
    0.4,
    0,
    0.4,
    [
      [0.09, 0],
      [0.05, 0.05],
      [0, 0.09]
    ],
    ['#dcc48a', '#e6d3a0'],
    7
  )
  s.box(0.43, 0, -0.2, 0.1, 0.26, 0.1, T.blekitM, {top: T.biel})
  plate(s, wall(0.43, -0.15, 0), 0, 0.02, 0.07, 0.2, '#e9ecee', 0.004)
  fence(s, -0.49, 0.485, 0.03, 0.485, 'deski', '#8a7a62', 0.15)
  fence(s, 0.3, 0.485, 0.49, 0.485, 'deski', '#8a7a62', 0.15)
  if (random() < 0.5) antenna(s, x, 1.15, z - 0.2, 0.2)
}

/** Wulkanizacja u Mietka: dom, warsztat i opony tam, gdzie miał być trawnik */
const warsztat: Home = (s, c, random) => {
  patch(s, 0, 0, 0.99, 0.99, '#a7a197', 0)
  const paint = nth(['#cfd6bd', T.krem, '#d5b27c'], c)
  const roof = nth(['#c65f3b', '#6a7482', '#a8846a'], c)
  shell(s, 0.23, 0, -0.18, 0.46, 0.76, 0.58, paint)
  gableRoof(s, 0.23, 0.76, -0.18, 0.46, 0.3, 0.58, roof, {along: 'z', wall: paint, eave: 0.05, verge: 0.05})
  shell(s, -0.24, 0, -0.2, 0.48, 0.44, 0.54, '#b9b4aa')
  flatRoof(s, -0.24, 0.44, -0.2, 0.48, 0.54, '#7a7f86', {h: 0.05})
  const f = wallOf(0.23, -0.18, 0.46, 0.58, 0)
  door(s, f, 0.1, T.drewnoC, {roof})
  pane(s, f, -0.1, 0.15, 0.15, 0.18, random, WIN)
  panes(s, f, [-0.1, 0.1], [0.5], 0.13, 0.17, random, {...WIN, flowers: true})
  pane(s, f, 0, 0.84, 0.1, 0.11, random, WIN)
  panes(s, wallOf(0.23, -0.18, 0.46, 0.58, 1), [-0.13, 0.13], [0.15, 0.5], 0.13, 0.17, random, WIN)
  panes(s, wallOf(0, -0.19, 0.94, 0.56, 2), [-0.22, 0.2], [0.18], 0.17, 0.15, random, WIN)
  const g = wallOf(-0.24, -0.2, 0.48, 0.54, 0)
  s.as({season: 'czysty'}, q => plate(q, g, -0.02, 0, 0.34, 0.33, '#3a3c44', 0.008, 0.55))
  slab(s, g, -0.02, 0.27, 0.35, 0.07, 0.025, '#d8d4ca')
  sign(s, g, 'OPONY', -0.01, 0.415, 0.07, T.zolty, T.czern, {wide: 0.42, neon: 0.3, pad: 0.02})
  parked(s, -0.26, -0.02, Math.PI / 2, nth([1, 0, 10], c), 0.58, 0.012)
  const tyre = (x: number, y: number, pz: number): Shape =>
    s.as({season: 'czysty'}, q =>
      q
        .cylinder(x, y, pz, 0.055, 0.035, T.czern, {sides: 9, top: '#3d3e46'})
        .cylinder(x, y + 0.034, pz, 0.028, 0.004, '#17181d', {sides: 7})
    )
  for (let i = 0; i < 4; i++) tyre(0.02, i * 0.037, 0.36)
  for (let i = 0; i < 2; i++) tyre(0.13, i * 0.037, 0.4)
  for (let i = 0; i < 3; i++) tyre(-0.43, i * 0.037, 0.3)
  // Opona-łabędź w ogródku, bo sztuka też musi być
  s.box(0.38, 0, 0.36, 0.16, 0.07, 0.1, T.biel, {taper: 0.8, top: T.ziemia}).tube(
    [
      [0.31, 0.05, 0.36],
      [0.27, 0.14, 0.36],
      [0.3, 0.2, 0.36],
      [0.27, 0.215, 0.36]
    ],
    0.014,
    T.biel
  )
  s.box(0.25, 0.205, 0.36, 0.03, 0.016, 0.018, T.pomarancz)
  flowers(s, 0.39, 0.36, 0.09, 0.06, c)
  figure(s, -0.05, 0.22, 0.3, T.blekitM, {hair: T.czerwien})
  chimney(s, 0.32, 0.92, -0.3, 0.2)
  bin(s, 0.46, 0.18, '#3f7a9a')
  shine(s, -0.24, 0.35, 0.9, '#ffe0a0', 0.6)
}

/** Chata pod Tatry, postawiona dowolnie daleko od Tatr */
const goralska: Home = (s, c, random) => {
  garden(s, c)
  const wood = nth(['#a87440', '#8a5a34', '#c08f58'], c)
  const roof = nth(['#5a4a40', '#4f5650', '#6b4a3a'], c)
  const [z, d, w] = [-0.1, 0.6, 0.7]
  // Kamienna podmurówka z nierównych brył
  s.box(0, 0, z, w + 0.04, 0.16, d + 0.04, '#8b8781', {top: '#9c9890'})
  for (const k of [0, 1, 3] as const)
    for (let i = 0; i < 7; i++)
      slab(
        s,
        wallOf(0, z, w + 0.04, d + 0.04, k),
        ((i + 0.5) / 7 - 0.5) * (k ? d : w),
        0.02 + (i % 2) * 0.065,
        0.085,
        0.06,
        0.012,
        i % 3 ? '#a39f97' : '#7a7670',
        {bottom: false}
      )
  shell(s, 0, 0.16, z, w, 0.36, d, wood)
  for (const k of [0, 1, 2, 3] as const)
    for (let i = 1; i < 5; i++) plate(s, wallOf(0, z, w, d, k, 0.16), 0, i * 0.072, k % 2 ? d : w, 0.014, '#e6d6b0', 0.004)
  gableRoof(s, 0, 0.52, z, w, 0.68, d, roof, {along: 'z', wall: shade(wood, 1.08), eave: 0.11, verge: 0.1, thick: 0.045})
  const f = wallOf(0, z, w, d, 0, 0.16)
  panes(s, f, [-0.2, 0.2], [0.09], 0.13, 0.18, random, {frame: '#e6d6b0', bars: [1, 1], flowers: true})
  door(s, f, 0, '#5a3a22', {step: false, h: 0.33, wide: 0.15, frame: '#e6d6b0'})
  for (let i = 0; i < 3; i++)
    slab(s, wallOf(0, z, w, d, 0), 0, 0, 0.26, 0.16 - i * 0.05, 0.05, '#a39f97', {from: 0.02 + i * 0.05, bottom: false})
  balcony(s, f, 0, 0.43, 0.46, '#7a4f2c', {deep: 0.12, stuff: 1})
  panes(s, f, [-0.1, 0.1], [0.46], 0.11, 0.17, random, {frame: '#e6d6b0', bars: [1, 0]})
  // Słoneczko w szczycie
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI
    s.quad(
      on(f, Math.cos(a) * 0.03 - Math.sin(a) * 0.006, 0.76 + Math.sin(a) * 0.03, 0.01),
      on(f, Math.cos(a) * 0.1 - Math.sin(a) * 0.012, 0.76 + Math.sin(a) * 0.1, 0.01),
      on(f, Math.cos(a) * 0.1 + Math.sin(a) * 0.012, 0.76 + Math.sin(a) * 0.1, 0.01),
      on(f, Math.cos(a) * 0.03 + Math.sin(a) * 0.006, 0.76 + Math.sin(a) * 0.03, 0.01),
      '#e6c98a'
    )
  }
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, w, d, k, 0.16), [-0.15, 0.15], [0.09], 0.13, 0.17, random, {frame: '#e6d6b0', bars: [1, 1]})
  panes(s, wallOf(0, z, w, d, 2, 0.16), [-0.15, 0.15], [0.09, 0.46], 0.12, 0.17, random, {frame: '#e6d6b0'})
  chimney(s, 0.13, 0.94, z - 0.12, 0.36, '#8b8781')
  // Oscypki, owca i baca
  s.box(0.36, 0, 0.38, 0.16, 0.12, 0.09, T.drewno)
  awning(s, wall(0.36, 0.34, 0), 0, 0.33, 0.2, T.czerwien, T.biel, 0.12, 4)
  for (const x of [0.28, 0.44]) s.box(x, 0, 0.35, 0.012, 0.3, 0.012, T.drewnoC)
  for (let i = 0; i < 3; i++) s.box(0.31 + i * 0.05, 0.12, 0.39, 0.035, 0.025, 0.025, '#e0a94a', {taper: 0.5})
  s.as({season: 'czysty'}, q => {
    q.ico(-0.34, 0.1, 0.35, 0.062, ['#f2eee4', '#e6e0d2'], {jag: 0.2, seed: 3})
    q.box(-0.275, 0.09, 0.35, 0.045, 0.045, 0.04, '#3a3530')
    for (const [a, b] of [
      [-0.03, 0.025],
      [0.03, 0.025],
      [-0.03, -0.025],
      [0.03, -0.025]
    ] as const)
      q.box(-0.34 + a, 0, 0.35 + b, 0.014, 0.06, 0.014, '#3a3530')
  })
  tree(s, -0.42, -0.36, 0.8, c, 'swierk')
  fence(s, -0.485, 0.485, -0.1, 0.485, 'deski', '#a8856a', 0.09)
  patch(s, 0, 0.38, 0.14, 0.24, T.sciezka)
}

const HOMES: readonly Home[] = [
  kostka,
  blizniak,
  drewniany,
  dworek,
  poddasze,
  stodola,
  garaz,
  warzywniak,
  gargamel,
  szereg,
  willa,
  trojkat,
  parterowka,
  budowa,
  warsztat,
  goralska
]

export const dom = variants(HOMES.length * 3, (v, random) => {
  const s = new Shape()
  HOMES[v % HOMES.length]!(s, Math.floor(v / HOMES.length), random)
  return s
})

/** Osiedlowy sklepik z mieszkaniem na górze; sam pojawia się na rogu */
export const sklepik = variants(6, (v, random) => {
  const s = new Shape()
  const [name, accent, board] = nth(
    [
      ['WARZYWA', T.zielen, '#f2eee4'],
      ['PIEKARNIA', '#b5703a', '#f6e3b8'],
      ['APTEKA', '#2f8a5c', T.biel],
      ['KIOSK', T.czerwien, T.zolty],
      ['KSERO', T.blekitM, T.biel],
      ['LUMPEX', '#8a4a7a', '#f6d9a0']
    ] as const,
    v
  )
  const paint = nth([T.krem, T.piasek, T.szalwia, T.roz, T.blekit, '#cdbfa6'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c2bdb1')
  const [z, d, w] = [-0.1, 0.66, 0.86]
  const h = v % 2 ? 1.12 : 0.62
  shell(s, 0, 0, z, w, h, d, paint)
  const f = wallOf(0, z, w, d, 0)
  glass(s, q => plate(q, f, 0, 0.03, w - 0.08, 0.37, '#86aebd', 0.01, 1))
  slab(s, f, 0, 0, w, 0.07, 0.016, shade(accent, 0.8), {bottom: false})
  for (const a of [-0.41, -0.16, 0.12, 0.41]) slab(s, f, a, 0, 0.03, 0.42, 0.02, accent, {bottom: false})
  door(s, f, 0.265, accent, {wide: 0.17, h: 0.38, step: false})
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 6; i++)
      plate(
        q,
        f,
        -0.34 + i * 0.09,
        0.08,
        0.06,
        0.06 + (i % 3) * 0.03,
        nth([accent, '#e0b04a', '#d8453a', '#f2eee4', '#7fb347'], i + v),
        0.014,
        0.6
      )
  })
  awning(s, f, -0.12, 0.44, 0.56, accent, T.biel, 0.16, 7)
  sign(s, f, name, 0, 0.51, 0.075, accent, board, {wide: w, deep: 0.04, pad: 0.03, neon: 0.6})
  if (h > 1) {
    panes(s, f, [-0.26, 0, 0.26], [0.72], 0.14, 0.2, random, {...WIN, flowers: true})
    for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.15, 0.15], [0.72], 0.13, 0.2, random, WIN)
    gableRoof(s, 0, h, z, w, 0.32, d, nth(DACHY, v), {wall: paint, eave: 0.06})
    dormer(s, 0, h + 0.05, z + d * 0.38, 0.2, 0.16, 0.2, T.biel, nth(DACHY, v), random)
    chimney(s, 0.26, h + 0.15, z - 0.06, 0.24)
  } else {
    flatRoof(s, 0, h, z, w, d, accent, {h: 0.07})
    s.box(-0.2, h + 0.01, z - 0.1, 0.18, 0.1, 0.13, '#c3c7c9')
    neon(
      s,
      q => q.box(0.2, h + 0.07, z + 0.2, 0.05, 0.2, 0.05, board).box(0.2, h + 0.145, z + 0.2, 0.17, 0.05, 0.05, board),
      v === 2 ? 1 : 0.4
    )
    dish(s, 0.22, h + 0.14, z - 0.1, 0.08)
  }
  for (const k of [1, 3] as const) pane(s, wallOf(0, z, w, d, k), 0.05, 0.14, 0.18, 0.18, random, WIN)
  slab(s, wallOf(0, z, w, d, 2), 0.15, 0, 0.16, 0.36, 0.012, T.stal, {bottom: false})
  for (let i = 0; i < 3; i++) {
    s.box(-0.32 + i * 0.13, 0.012, 0.36, 0.11, 0.07, 0.1, T.drewnoJ, {taper: 1.08})
    s.box(-0.32 + i * 0.13, 0.075, 0.36, 0.09, 0.03, 0.08, nth(['#d8453a', '#7fb347', '#e5822c', '#e0b04a'], i + v), {taper: 0.8})
  }
  bin(s, 0.43, 0.34, accent)
  // „Zaraz wracam” wisi od wtorku
  s.box(0.32, 0, 0.42, 0.1, 0.15, 0.012, '#33363f', {taperZ: 0.4})
  shine(s, 0, 0.42, 1.5, '#ffc27a', 1)
  return s
})

/** Skwer: kawałek zieleni, na którym nikt jeszcze nie zdążył nic postawić */
export const skwer = variants(5, v => {
  const s = new Shape()
  lawn(s, 0, 0, 0.99, 0.99, nth(GRASS, v))
  if (v === 0) {
    // Klomb z zegarem kwiatowym
    s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0, 0.4, 0.014, T.sciezka, {sides: 12}))
    s.cylinder(0, 0, 0, 0.23, 0.05, T.beton, {sides: 10, top: T.ziemia})
    flowers(s, 0, 0, 0.26, 0.26, 3)
    for (const [i, a] of [0, 1, 2, 3].entries())
      bench(s, Math.sin((a * Math.PI) / 2) * 0.33, Math.cos((a * Math.PI) / 2) * 0.33, (i * Math.PI) / 2 + Math.PI)
    for (const [x, z] of [
      [-0.41, -0.41],
      [0.41, -0.41],
      [-0.41, 0.41],
      [0.41, 0.41]
    ] as const)
      tree(s, x * 0.95, z * 0.95, 0.62, Math.round(x * 9 + z * 5) + 20)
  } else if (v === 1) {
    patch(s, 0, 0, 0.16, 0.99, T.sciezka)
    for (const [i, [x, z]] of (
      [
        [-0.3, -0.28],
        [-0.32, 0.22],
        [0.31, -0.2],
        [0.28, 0.3]
      ] as const
    ).entries())
      tree(s, x, z, 0.75 + (i % 2) * 0.2, i + 4)
    bench(s, 0.15, 0.04, -Math.PI / 2)
    bush(s, -0.13, -0.05, 0.08, 3)
    globe(s, -0.11, 0.38)
  } else if (v === 2) {
    // Pomnik kota w butach maszynisty
    paving(s, 0, 0, 0.5, 0.5, 0.125, '#c9b79a')
    s.box(0, 0, 0, 0.24, 0.22, 0.24, '#9a93a0', {taper: 0.88, top: '#b3adb8'})
    const m = '#7a9a8a'
    s.box(0, 0.22, 0, 0.09, 0.15, 0.11, m, {taper: 0.75})
      .box(0, 0.36, 0.02, 0.1, 0.085, 0.09, m)
      .box(0, 0.445, 0.03, 0.11, 0.02, 0.12, '#5f7f70')
      .box(0, 0.46, 0.015, 0.09, 0.035, 0.08, '#5f7f70')
    for (const k of [-0.035, 0.035]) s.box(k, 0.43, -0.01, 0.025, 0.05, 0.02, m, {taper: 0.2})
    s.tube(
      [
        [0, 0.24, -0.05],
        [0.07, 0.25, -0.1],
        [0.1, 0.34, -0.09]
      ],
      0.014,
      m
    )
    hedge(s, -0.42, 0.42, -0.18, 0.42)
    hedge(s, 0.18, 0.42, 0.42, 0.42)
    hedge(s, -0.42, -0.42, 0.42, -0.42)
    tree(s, -0.36, 0, 0.7, 8)
    tree(s, 0.36, -0.1, 0.8, 9)
  } else if (v === 3) {
    // Fontanna
    s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0, 0.42, 0.012, '#c9c4b8', {sides: 12}))
    s.cylinder(0, 0, 0, 0.27, 0.08, T.beton, {sides: 10})
    s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(0, 0.075, 0, 0.23, 0.012, T.woda, {sides: 10}))
    s.cylinder(0, 0.08, 0, 0.045, 0.16, T.beton, {sides: 8, r2: 0.03}).cylinder(0, 0.24, 0, 0.06, 0.03, T.beton, {
      sides: 9,
      r2: 0.12,
      top: T.woda
    })
    s.as({season: 'czysty', gloss: 0.6}, q =>
      q.lathe(
        0,
        0.26,
        0,
        [
          [0.012, 0],
          [0.03, 0.12],
          [0, 0.17]
        ],
        '#d9eef4',
        6
      )
    )
    for (let i = 0; i < 4; i++)
      bench(
        s,
        Math.sin((i * Math.PI) / 2 + Math.PI / 4) * 0.44,
        Math.cos((i * Math.PI) / 2 + Math.PI / 4) * 0.44,
        (i * Math.PI) / 2 + Math.PI / 4 + Math.PI
      )
    for (const [x, z] of [
      [-0.44, 0],
      [0.44, 0],
      [0, -0.44]
    ] as const)
      bush(s, x * 0.95, z * 0.95, 0.065, Math.round(x * 7) + 3)
    globe(s, 0.4, 0.4)
    globe(s, -0.4, -0.4)
  } else {
    // Dziki parking „na chwilę”
    patch(s, 0, 0.06, 0.96, 0.84, '#b3a88f')
    for (const [i, x] of [-0.33, -0.02, 0.3].entries()) parked(s, x, 0.06, i % 2 ? Math.PI / 2 : -Math.PI / 2, [1, 13, 4][i]!, 0.86)
    tree(s, -0.17, -0.42, 0.55, 5)
    s.box(0.44, 0, 0.42, 0.02, 0.36, 0.02, T.stal)
    s.box(0.44, 0.28, 0.425, 0.14, 0.12, 0.012, T.blekitM, {bottom: true})
    plate(s, wall(0.44, 0.432, 0), 0, 0.3, 0.03, 0.08, T.biel)
  }
  shedLight(s, v)
  return s
})

const shedLight = (s: Shape, v: number): void => {
  if (v === 1) shine(s, -0.11, 0.38, 1.2)
  if (v === 3) shine(shine(s, 0.4, 0.4, 1), -0.4, -0.4, 1)
}
