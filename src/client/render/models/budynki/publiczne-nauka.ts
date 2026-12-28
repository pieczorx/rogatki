import {Shape, shade, type Vec} from '../../kit.ts'
import {
  bench,
  canopy,
  clutter,
  door,
  fenced,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  lawn,
  neon,
  nth,
  pane,
  panes,
  patch,
  paving,
  plate,
  roofSign,
  shell,
  shine,
  sign,
  slab,
  spin,
  spread,
  T,
  tree,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'
import {tourist} from './cuda/czesci.ts'
import {
  bokiem,
  ganek,
  gmach,
  jupiter,
  ktos,
  kula,
  OBROT,
  okrag,
  parowozik,
  placka,
  pochyl,
  POPRZEK,
  portyk,
  semafor,
  TAU,
  tory,
  zaplecze,
  ZLOTO
} from './publiczne-czesci.ts'

// Uczelnie, muzea i wszystko, co patrzy w niebo. Front na +Z.

/** Kopuła ze szczeliną; `gap` to połowa szczeliny w ćwiartkach koła */
function szczelina(s: Shape, y: number, r: number, color: string, sides = 16, rows = 4): void {
  const at = (i: number, k: number): Vec => {
    const [a, b] = [(i / sides) * TAU, (k / rows) * (Math.PI / 2)]
    return [Math.sin(a) * Math.cos(b) * r, y + Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r]
  }
  for (let i = 0; i < sides; i++) {
    // Dwie ścianki od frontu zostają otwarte aż po czubek
    const open = i === 0 || i === sides - 1
    for (let k = 0; k < rows; k++) {
      const c = shade(color, i % 2 ? 1 : 0.95)
      const [a, b, d, e] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
      if (open) s.quad(b, a, e, d, '#22242e')
      else s.quad(a, b, d, e, c)
    }
  }
}

/** Obserwatorium: kopuła z teleskopem obraca się za gwiazdą, a kot śledzi lunetę na tarasie */
export const obserwatorium = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, kopula] = v ? (['#d8c7a4', '#8fa4b5'] as const) : (['#e9e4d8', '#e6ebee'] as const)
  // Trawnik wyżej niż ulica: bliżej gwiazd o całe pół metra
  s.box(0, 0, 0, 1.96, 0.1, 1.96, '#9c978a', {top: '#84b04e', taper: 0.96})
  s.as({season: 'odsniezany'}, q => q.box(0, 0.1, 0.62, 0.36, 0.014, 0.6, T.sciezka))
  const baza = 0.1
  const wieza = 0.92
  s.cylinder(0, baza, -0.22, 0.62, 0.1, '#8d867a', {sides: 16})
  s.cylinder(0, baza + 0.1, -0.22, 0.57, wieza, mur, {sides: 16})
  for (let i = 0; i < 16; i++) {
    const t = ((i + 0.5) / 16) * TAU
    const w = wall(Math.sin(t) * 0.559, -0.22 + Math.cos(t) * 0.559, t, baza + 0.1)
    slab(s, w, 0.112, 0, 0.035, wieza, 0.02, shade(mur, 0.9), {bottom: false})
    if (i !== 0 && i !== 15 && i % 2) {
      pane(s, w, 0, 0.16, 0.1, 0.24, random, {frame: T.biel, bars: [0, 1]})
      pane(s, w, 0, 0.56, 0.1, 0.18, random, {frame: T.biel})
    }
  }
  s.cylinder(0, baza + 0.1 + wieza, -0.22, 0.64, 0.06, T.biel, {sides: 16, r2: 0.62})
  const glowa = new Shape()
  glowa.cylinder(0, 0, 0, 0.575, 0.07, shade(kopula, 0.8), {sides: 16})
  szczelina(glowa, 0.07, 0.56, kopula)
  // Szyny wrót po bokach szczeliny
  for (const m of [-1, 1]) {
    const x = m * 0.225
    glowa.tube(
      Array.from({length: 6}, (_, k): Vec => {
        const b = (k / 5) * (Math.PI / 2) * 0.96
        return [x * Math.cos(b * 0.9), 0.07 + Math.sin(b) * 0.575, Math.cos(b) * 0.53]
      }),
      0.018,
      T.stal,
      {sides: 4, caps: false}
    )
  }
  const luneta = (a: number, r: number, c: string, from: number, to: number): void => {
    const dir: Vec = [0, Math.sin(a), Math.cos(a)]
    glowa.tube(
      [
        [0, 0.2 + dir[1] * from, dir[2] * from],
        [0, 0.2 + dir[1] * to, dir[2] * to]
      ],
      r,
      c,
      {sides: 9}
    )
  }
  luneta(0.62, 0.13, '#d9dfe4', 0, 0.62)
  luneta(0.62, 0.15, ZLOTO, 0.56, 0.68)
  luneta(0.62, 0.09, '#d9dfe4', 0.6, 0.82)
  luneta(0.62, 0.105, '#33363f', 0.78, 0.84)
  glowa.as({neon: 0.8}, q => q.ico(0, 0.2 + Math.sin(0.62) * 0.84, Math.cos(0.62) * 0.84, 0.07, '#8fd0ff'))
  spin(s, {shape: glowa, x: 0, y: baza + 0.16 + wieza, z: -0.22, axis: 'y', spins: 9, turn: 0.35})
  // Wejście i skrzydło z biblioteką atlasów
  shell(s, 0, baza, 0.36, 0.42, 0.52, 0.18, mur)
  flatRoof(s, 0, baza + 0.52, 0.36, 0.42, 0.18, T.biel, {h: 0.05})
  door(s, wall(0, 0.45, 0, baza), 0, '#2f4a6b', {wide: 0.18, h: 0.36, step: true, frame: T.biel, lamp: true})
  sign(s, wall(0, 0.45, 0, baza), 'GWIAZDY', 0, 0.45, 0.062, '#22304a', '#ffe8a0', {neon: 1, wide: 0.42, deep: 0.02})
  // Taras: kot wyższy rangą niż astronom
  for (const [x, z, t] of [
    [-0.72, 0.52, 0.5],
    [0.74, 0.5, -0.6]
  ] as const) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU
      s.tube(
        [
          [x + Math.cos(a) * 0.09, 0.1, z + Math.sin(a) * 0.09],
          [x, 0.3, z]
        ],
        0.009,
        T.drewnoC,
        {sides: 3}
      )
    }
    s.tube(
      [
        [x - Math.sin(t) * 0.1, 0.26, z - Math.cos(t) * 0.1],
        [x + Math.sin(t) * 0.12, 0.42, z + Math.cos(t) * 0.12]
      ],
      0.026,
      ZLOTO,
      {sides: 6, r2: 0.034}
    )
    ktos(s, x - Math.sin(t) * 0.2, z - Math.cos(t) * 0.2, x > 0 ? 3 : 6, {y: 0.1, turn: t})
  }
  // Planety przy ścieżce; Pluton stoi, ale z boku
  for (const [i, [r, c]] of (
    [
      [0.035, '#b8a08a'],
      [0.05, '#e0a860'],
      [0.055, '#4a86c0'],
      [0.042, '#c9553a'],
      [0.085, '#d8a878'],
      [0.07, '#e6cf90']
    ] as const
  ).entries()) {
    const [x, z] = [(i % 2 ? 1 : -1) * 0.26, 0.5 + Math.floor(i / 2) * 0.17]
    s.box(x, 0.1, z, 0.018, 0.13, 0.018, T.stal).ico(x, 0.23 + r, z, r, c)
    if (i === 5)
      s.lathe(
        x,
        0.29,
        z,
        [
          [0.095, 0],
          [0.13, 0.006],
          [0.095, 0.012]
        ],
        '#c9b070',
        10
      )
  }
  s.ico(0.86, 0.13, 0.9, 0.024, '#b9c4d0')
  tree(s, -0.78, -0.72, 0.8, 4 + v, 'swierk', 0.09)
  tree(s, 0.8, -0.74, 0.66, 7 + v, 'swierk', 0.09)
  bench(s, 0.52, 0.8, 0)
  return shine(shine(s, 0, 0.6, 1.1, '#ffd9a0', 0.8), 0, -0.2, 1.6, '#9ab8ff', 0.35)
})

/** Technikum kolejowe: prawdziwa lokomotywa na obrotnicy, semafor na lekcji i peron do ćwiczenia miny kierownika */
export const technikum = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#d6c08e', '#f3ead2', '#7a4636'] as const) : (['#a8543e', '#ead9bc', '#5a626f'] as const)
  patch(s, 0, 0, 2.99, 2.99, '#b1aa9c', 0)
  const h = gmach(s, -0.3, -0.98, 2.2, 0.86, 2, random, {
    mur,
    trim,
    pietro: 0.52,
    co: 0.28,
    okno: [0.15, 0.3],
    przerwa: 0.62,
    dach: 'kopertowy',
    kolor: dach,
    wznios: 0.3,
    pane: {frame: trim, bars: [1, 2], sill: trim, lit: 0.6}
  })
  const f = wall(-0.3, -0.55, 0)
  for (const a of [-0.12, 0.12]) door(s, f, a, '#2f6f4a', {wide: 0.19, h: 0.4, step: false, frame: trim})
  canopy(s, f, 0, 0.48, 0.66, 0.2, '#2f6f4a')
  sign(s, f, 'TECHNIKUM KOLEJOWE', 0, h - 0.5, 0.085, '#22382e', '#ffe8b0', {deep: 0.03, neon: 0.9, wide: 1.5})
  // Koło ze skrzydłami na szczycie
  const kolo = new Shape()
  kolo.lathe(
    0,
    -0.03,
    0,
    [
      [0.17, 0],
      [0.21, 0],
      [0.21, 0.06],
      [0.17, 0.06],
      [0.17, 0]
    ],
    ZLOTO,
    16
  )
  for (let i = 0; i < 4; i++) kolo.add(new Shape().box(0, -0.018, 0, 0.36, 0.036, 0.03, ZLOTO, {bottom: true}), 0, 0, 0, (i / 4) * Math.PI)
  spin(s, {shape: new Shape().place(kolo, OBROT), x: -0.3, y: h + 0.52, z: -0.74, axis: 'z', spins: 30})
  s.box(-0.3, h + 0.05, -0.76, 0.05, 0.42, 0.05, T.stal)
  for (const m of [-1, 1])
    for (let i = 0; i < 4; i++)
      s.box(-0.3 + m * (0.3 + i * 0.05), h + 0.5 + i * 0.035, -0.76, 0.2 - i * 0.02, 0.03, 0.03, i % 2 ? '#f0d28a' : ZLOTO, {bottom: true})
  // Hala napraw z otwartą bramą
  const [hx, hz] = [1.12, -0.84]
  shell(s, hx, 0, hz, 0.66, 0.78, 1.14, '#c4bcab')
  gableRoof(s, hx, 0.78, hz, 0.66, 0.26, 1.14, '#7d8794', {along: 'z', wall: '#c4bcab', eave: 0.05, verge: 0.05})
  const brama = wallOf(hx, hz, 0.66, 1.14, 0)
  s.as({season: 'czysty'}, q => plate(q, brama, 0, 0, 0.46, 0.6, '#2c2620', 0.006, 0.7))
  slab(s, brama, 0, 0.6, 0.54, 0.05, 0.03, '#e8b03a')
  for (const m of [-1, 1]) slab(s, brama, m * 0.27, 0, 0.09, 0.6, 0.05, m < 0 ? '#2f6f4a' : '#e8b03a')
  panes(s, wallOf(hx, hz, 0.66, 1.14, 1), spread(4, 1), [0.3], 0.18, 0.26, random, {frame: T.stal, bars: [1, 1]})
  tory(s, hx, -0.28, hx, 0.4)
  // Obrotnica: lekcja kręcenia w kółko
  const [ox, oz] = [0.74, 0.72]
  s.cylinder(ox, 0, oz, 0.62, 0.028, T.beton, {sides: 20, top: '#7a766e'})
  okrag(s, ox, oz, 0.57, 0.03, '#c3c9d2', {n: 20, y: 0.032})
  const most = new Shape()
  most.box(0, 0, 0, 1.12, 0.03, 0.34, '#8a5a34', {top: '#a8753f', bottom: true})
  for (const m of [-0.075, 0.075]) most.box(0, 0.03, m, 1.12, 0.018, 0.018, '#c3c9d2')
  most.add(parowozik(v ? '#2f5f9a' : '#2a2b33', '#b5342a'), 0, 0.045, 0)
  spin(s, {shape: most, x: ox, y: 0.03, z: oz, axis: 'y', spins: 16, turn: 0.5})
  // Peron ćwiczebny: jeden mówi, czterech macha
  s.box(-0.72, 0, 0.5, 1.4, 0.1, 0.3, '#cfc6b4', {top: '#d9d1c0'})
  pasek(s, -0.72, 0.64, 1.4)
  tory(s, -1.44, 0.84, 0.02, 0.84)
  s.box(-1.45, 0, 0.84, 0.04, 0.12, 0.26, '#b5342a')
  s.add(wozek(v), -0.92, 0.03, 0.84)
  ktos(s, -0.2, 0.5, 4, {y: 0.1, color: '#22304a', turn: -Math.PI / 2, h: 0.3})
  s.box(-0.2, 0.39, 0.5, 0.075, 0.03, 0.075, '#c9352a')
  for (let i = 0; i < 4; i++) {
    const x = -0.5 - i * 0.2
    ktos(s, x, 0.5, i + v, {y: 0.1, color: '#3f5f8f', turn: Math.PI / 2, h: 0.25})
    s.box(x, 0.24, 0.58, 0.012, 0.16, 0.012, T.biel).box(x, 0.38, 0.6, 0.014, 0.05, 0.05, i % 2 ? '#3fa05a' : '#cf3a2e')
  }
  semafor(s, -1.32, 0.2, 0.95)
  semafor(s, -0.02, 1.18, 0.75)
  lawn(s, -0.86, 1.24, 1.16, 0.44)
  tree(s, -1.22, 1.24, 0.72, 3 + v)
  tree(s, -0.56, 1.26, 0.62, 8)
  bench(s, -0.88, 1.3, 0)
  flagpole(s, -1.26, -0.34, 0.95)
  globe(s, -0.86, -0.3, 0.5)
  globe(s, 0.3, -0.26, 0.5)
  return shine(shine(shine(s, -0.3, -0.2, 1.7, '#ffd9a0', 1), ox, oz, 1.5, '#ffe9c0', 0.8), hx, -0.1, 0.9, '#ffb060', 0.7)
})

/** Żółta linia, za którą się nie staje */
const pasek = (s: Shape, x: number, z: number, wide: number): Shape =>
  s.as({season: 'odsniezany'}, q => q.box(x, 0.1, z - 0.035, wide, 0.004, 0.022, T.zolty))

/** Wagonik do ćwiczeń, bez jednej ściany, żeby było widać lekcję */
function wozek(v: number): Shape {
  const s = new Shape()
  const c = v ? '#c9a03c' : '#3f7f5a'
  s.box(0, 0.08, 0, 0.62, 0.04, 0.24, '#33363f', {bottom: true}).box(0, 0.12, -0.11, 0.62, 0.24, 0.02, c)
  for (const m of [-1, 1]) s.box(m * 0.3, 0.12, 0, 0.02, 0.24, 0.24, c)
  s.box(0, 0.36, 0, 0.66, 0.03, 0.27, shade(c, 0.7), {bottom: true})
  for (const x of [-0.2, 0.2]) for (const z of [-0.08, 0.08]) s.barrel(x, 0.055, z, 0.055, 0.03, '#22242b', {along: 'z', sides: 8})
  for (const x of [-0.15, 0.15]) s.box(x, 0.12, -0.05, 0.14, 0.08, 0.08, '#8a5a34')
  return s
}

/** Biblioteka główna: fasada z grzbietów książek, wysokich na trzy piętra */
export const bibliotekaglowna = variants(3, (v, random) => {
  const s = new Shape()
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#c9c2b4', 0)
  const [x0, z, w, d, h] = [0, -0.62, 2.6, 1.36, 1.5]
  s.box(x0, 0, z, w + 0.08, 0.1, d + 0.08, '#9a948a')
  shell(s, x0, 0.1, z, w, h, d, '#d9d2c3')
  flatRoof(s, x0, h + 0.1, z, w, d, T.biel, {h: 0.08})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(x0, z, w, d, k, 0.1), spread(k === 2 ? 8 : 4, (k === 2 ? w : d) - 0.1), [0.2, 0.64, 1.08], 0.18, 0.3, random, {
      frame: T.biel,
      bars: [1, 1],
      lit: 0.7
    })
  // Grzbiety: każdy inny, a trzeci od lewej to drzwi do dyrekcji
  const tytuly = ['LEM', 'ROZKŁAD', 'KOT', 'PAN TADEUSZ', 'ATLAS', 'BAJKI', 'SŁOWNIK', 'MEBLE', 'RYBY'] as const
  const barwy = ['#8f2f3a', '#2f5f8a', '#d8a03a', '#2f6f4a', '#6a4a80', '#c9603a', '#33506b', '#a8874a', '#3f8f8a'] as const
  const szer = [0.27, 0.32, 0.25, 0.36, 0.27, 0.3, 0.34, 0.25, 0.28] as const
  const suma = szer.reduce((a, b) => a + b, 0)
  let x = -suma / 2
  const lico = z + d / 2
  for (const [i, t] of tytuly.entries()) {
    const g = szer[i]!
    const c = nth(barwy, i + v * 2)
    const wys = 1.62 + [0.1, 0.34, 0, 0.42, 0.18, 0.28, 0.08, 0.36, 0.16][i]!
    const mid = x + g / 2
    const wejscie = i === 4
    const od = wejscie ? 0.56 : 0
    // Zaokrąglony grzbiet z trzech płaszczyzn
    s.prism(
      [
        [mid - g / 2 + 0.006, lico],
        [mid - g / 2 + 0.006, lico + 0.12],
        [mid - g / 4, lico + 0.17],
        [mid + g / 4, lico + 0.17],
        [mid + g / 2 - 0.006, lico + 0.12],
        [mid + g / 2 - 0.006, lico]
      ].map(p => p as [number, number]),
      od,
      wys - od,
      c,
      {top: '#f0e8d4', bottom: true}
    )
    const q = wall(mid, lico + 0.17, 0)
    for (const y of [0.16, 0.24, wys - 0.2, wys - 0.12])
      if (y > od) s.as({neon: 0.12}, n => plate(n, q, 0, y, g * 0.5, 0.025, '#f0cf7a', 0.004))
    grzbiet(s, mid, lico + 0.17, od ? od + 0.1 : 0.34, wys - 0.3, t, '#ffe9b0')
    x += g
  }
  const mid = -suma / 2 + szer.slice(0, 4).reduce((a, b) => a + b, 0) + szer[4] / 2
  const drzwi = wall(mid, lico + 0.02, 0)
  s.as({season: 'czysty'}, q => plate(q, drzwi, 0, 0.1, 0.25, 0.46, '#3a2c22', 0.002, 0.9))
  door(s, drzwi, 0, '#7a4a2c', {wide: 0.2, h: 0.38, y: 0.1, step: false, frame: ZLOTO})
  for (let i = 0; i < 3; i++) s.box(mid, 0, lico + 0.24 + (2 - i) * 0.06, 0.6, 0.034 * (i + 1), 0.14, shade('#c9c2b4', 0.96 + i * 0.03))
  // Rozłożona książka na dachu przewraca kartkę
  s.quad([-0.5, h + 0.24, z + 0.32], [0, h + 0.18, z + 0.32], [0, h + 0.18, z - 0.32], [-0.5, h + 0.24, z - 0.32], '#f7f1e2')
  s.quad([0, h + 0.18, z + 0.32], [0.5, h + 0.24, z + 0.32], [0.5, h + 0.24, z - 0.32], [0, h + 0.18, z - 0.32], '#fbf7ec')
  s.box(-0.26, h + 0.1, z, 0.54, 0.08, 0.7, '#8f2f3a').box(0.26, h + 0.1, z, 0.54, 0.08, 0.7, '#8f2f3a')
  for (let i = 0; i < 6; i++)
    for (const m of [-1, 1])
      s.as({season: 'czysty'}, q =>
        q.quad(
          [m * 0.08 - (m < 0 ? 0.34 : 0), h + 0.19 + (m < 0 ? 0.05 : 0.006), z + 0.25 - i * 0.1],
          [m * 0.08 + (m > 0 ? 0.34 : 0), h + 0.19 + (m > 0 ? 0.05 : 0.006), z + 0.25 - i * 0.1],
          [m * 0.08 + (m > 0 ? 0.34 : 0), h + 0.19 + (m > 0 ? 0.05 : 0.006), z + 0.22 - i * 0.1],
          [m * 0.08 - (m < 0 ? 0.34 : 0), h + 0.19 + (m < 0 ? 0.05 : 0.006), z + 0.22 - i * 0.1],
          '#8a8378'
        )
      )
  const kartka = new Shape().look({season: 'czysty'})
  for (const m of [1, -1]) {
    const p: Vec[] = [
      [0, 0, 0.32],
      [0.47, 0.02, 0.32],
      [0.47, 0.02, -0.32],
      [0, 0, -0.32]
    ]
    kartka.quad(p[m > 0 ? 0 : 3]!, p[m > 0 ? 1 : 2]!, p[m > 0 ? 2 : 1]!, p[m > 0 ? 3 : 0]!, m > 0 ? '#fffaf0' : '#eee6d4')
  }
  spin(s, {shape: kartka, x: 0, y: h + 0.27, z, axis: 'z', spins: 24})
  // Czytelnia pod chmurką: kto przysypia, ten czyta najgłębiej
  for (const [i, [a, b]] of (
    [
      [-0.95, 0.62],
      [0.62, 0.74],
      [1.08, 0.6]
    ] as const
  ).entries()) {
    s.box(a, 0, b, 0.3, 0.05, 0.22, nth(barwy, i * 2 + v), {top: shade(nth(barwy, i * 2 + v), 1.1)}).box(
      a,
      0.05,
      b,
      0.27,
      0.035,
      0.2,
      '#f7f1e2'
    )
    s.box(a, 0.085, b, 0.3, 0.018, 0.22, nth(barwy, i * 2 + v))
    ktos(s, a, b, i * 2 + v, {h: 0.24, y: 0.1})
    s.box(a, 0.19, b + 0.06, 0.11, 0.012, 0.07, T.biel, {bottom: true})
  }
  ktos(s, 0.02, 0.58, 1, {h: 0.29})
  ktos(s, -0.28, 0.86, 4, {h: 0.28, turn: 2.6})
  // Stos zwrotów wyższy od bibliotekarki
  for (let i = 0; i < 9; i++) s.box(0.36 + Math.sin(i * 2) * 0.02, i * 0.045, 0.42, 0.19, 0.042, 0.13, nth(barwy, i + v))
  lawn(s, -1.02, 1.18, 0.86, 0.5)
  lawn(s, 1.02, 1.18, 0.86, 0.5)
  tree(s, -1.18, 1.18, 0.8, 5 + v)
  tree(s, 1.2, 1.2, 0.74, 2 + v)
  bench(s, -0.76, 1.24, 0)
  bench(s, 0.78, 1.24, 0)
  globe(s, -0.44, 1.02, 0.52)
  globe(s, 0.44, 1.02, 0.52)
  clutter(s, 0.95, h + 0.11, z - 0.2, 0.5, 0.7, random, 0.5)
  return shine(shine(shine(s, -0.8, 0.5, 1.4, '#ffd9a0', 0.9), 0.8, 0.5, 1.4, '#ffd9a0', 0.9), 0, 0.5, 1, '#fff0c0', 0.7)
})

/** Tytuł pisany w dół grzbietu, litera po literze obróconej o ćwierć obrotu */
function grzbiet(s: Shape, x: number, z: number, y0: number, y1: number, text: string, color: string): void {
  const one = new Shape()
  const h = 0.13
  sign(one, wall(0, 0, 0), text, 0, 0, Math.min(h, ((y1 - y0) / Math.max(3, text.length)) * 1.25), null, color, {neon: 0.7})
  s.place(one, bokiem(x, (y0 + y1) / 2, z))
}

/** Planetarium: kula nieba, a dookoła niej krążą planety, każda w swoim tempie */
export const planetarium = variants(2, (v, random) => {
  const s = new Shape()
  paving(s, 0, 0, 1.99, 1.99, 0.33, v ? '#b9b4c4' : '#c4beb4')
  const [cy, cz, r] = [0.92, -0.18, 0.5]
  const niebo = v ? '#2a2f5a' : '#27406a'
  // Szklany hol w kształcie pierścienia
  s.cylinder(0, 0, cz, 0.74, 0.07, '#8f8a94', {sides: 18})
  glass(s, q => {
    for (let i = 0; i < 18; i++) {
      const t = ((i + 0.5) / 18) * TAU
      const w = wall(Math.sin(t) * 0.66, cz + Math.cos(t) * 0.66, t, 0.07)
      plate(q, w, 0, 0, 0.22, 0.3, nth(['#8fb8d0', '#9cc6da'], i), 0, random() < 0.85 ? 1 : 0)
    }
  })
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * TAU
    s.box(Math.sin(t) * 0.672, 0.07, cz + Math.cos(t) * 0.672, 0.025, 0.3, 0.025, T.biel)
  }
  s.cylinder(0, 0.37, cz, 0.76, 0.07, T.biel, {sides: 18, r2: 0.72})
  // Kula z gwiazdami, które świecą po zmroku
  s.as({gloss: 0.5}, q => kula(q, 0, cy, cz, r, niebo, 16, 9))
  neon(s, q => {
    for (let i = 0; i < 34; i++) {
      const [a, b] = [i * 2.4, Math.asin((i / 34) * 1.5 - 0.5)]
      const n: Vec = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]
      const k = r * 0.985
      q.ico(n[0] * k, cy + n[1] * k, cz + n[2] * k, i % 5 ? 0.016 : 0.028, i % 3 ? '#fff6d0' : '#bfe0ff')
    }
  })
  // Orbity
  const orbity = [
    {o: 0.66, y: -0.1, c: '#e0a860', k: 0.065, spins: 46},
    {o: 0.78, y: 0.08, c: '#4a90c8', k: 0.075, spins: -30},
    {o: 0.74, y: 0.3, c: '#c9553a', k: 0.05, spins: 37}
  ] as const
  for (const [i, {o, y, c, k, spins}] of orbity.entries()) {
    const one = new Shape().look({season: 'czysty'})
    const n = 22
    for (let j = 0; j < n; j++) {
      const p = (t: number, m: number): Vec => [Math.cos((t / n) * TAU) * (o + m), 0, -Math.sin((t / n) * TAU) * (o + m)]
      one
        .quad(p(j, -0.008), p(j, 0.008), p(j + 1, 0.008), p(j + 1, -0.008), ZLOTO)
        .quad(p(j, 0.008), p(j, -0.008), p(j + 1, -0.008), p(j + 1, 0.008), ZLOTO)
    }
    one.as({neon: 0.4}, q => q.ico(o, 0, 0, k, [c, shade(c, 1.15), shade(c, 0.88)], {detail: 1}))
    if (i === 1) one.ico(o + 0.11, 0.05, 0, 0.022, '#e6e6e0')
    if (i === 0)
      one.lathe(
        o,
        -0.006,
        0,
        [
          [k * 1.3, 0],
          [k * 1.85, 0.006],
          [k * 1.3, 0.012]
        ],
        '#f0d89a',
        12
      )
    spin(s, {shape: one, x: 0, y: cy + y, z: cz, axis: 'y', spins, turn: i * 2})
  }
  // Rakieta z papieru, wejście i kolejka na seans
  s.box(0, 0, cz + 0.72, 0.42, 0.44, 0.16, T.biel)
  door(s, wall(0, cz + 0.8, 0), 0, '#2f4a7a', {wide: 0.2, h: 0.34, step: false, frame: ZLOTO})
  sign(s, wall(0, cz + 0.8, 0), 'KOSMOS', 0, 0.4, 0.075, '#1f2a4a', '#9fe0ff', {neon: 1, wide: 0.46, deep: 0.02})
  patch(s, 0, 0.8, 0.24, 0.3, '#2f4a7a', 1)
  for (let i = 0; i < 5; i++) ktos(s, 0.24 + i * 0.13, 0.74 + (i % 2) * 0.05, i + v * 2, {h: i % 3 === 1 ? 0.18 : 0.27, turn: -1.4})
  // Astronauta przy wejściu nie zdejmuje hełmu od otwarcia
  ktos(s, -0.36, 0.72, 0, {h: 0.34, color: '#f1f1ec', head: '#f1f1ec', hair: '#f1f1ec'})
  s.as({gloss: 0.8}, q => q.box(-0.36, 0.265, 0.765, 0.08, 0.05, 0.012, '#e8a83a'))
  s.box(-0.36, 0.13, 0.66, 0.11, 0.12, 0.05, '#cfd3d6')
  const [rx, rz] = [-0.74, 0.62]
  s.cylinder(rx, 0, rz, 0.15, 0.05, '#8f8a94', {sides: 10})
  s.lathe(
    rx,
    0.12,
    rz,
    [
      [0.06, 0],
      [0.09, 0.1],
      [0.09, 0.34],
      [0.055, 0.48],
      [0, 0.6]
    ],
    ['#d9dde0', T.biel, '#cf3a2e', '#cf3a2e'],
    9
  )
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU + 0.5
    s.add(new Shape().box(0.11, 0, 0, 0.09, 0.18, 0.018, '#cf3a2e', {taper: 0.4}), rx, 0.05, rz, t)
  }
  glass(s, q => q.ico(rx, 0.4, rz + 0.085, 0.032, '#9cd8f0'))
  lawn(s, 0.76, -0.8, 0.4, 0.3)
  tree(s, 0.8, -0.82, 0.6, 5)
  hedge(s, -0.92, 0.94, -0.3, 0.94, 0.12, 0.06)
  globe(s, 0.86, 0.94, 0.48)
  return shine(shine(s, 0, 0.6, 1.4, '#a8c8ff', 1), 0, cz, 1.7, '#7a8aff', 0.5)
})

/** Akademia sztuk: dom krzywy z założenia, paleta wielkości ronda i model, któremu ścierpła noga */
export const akademia = variants(3, (v, random) => {
  const s = new Shape()
  const zestaw = nth(
    [
      ['#f0bf2a', '#cf3a2e', '#2f78b0', '#f2eee4'],
      ['#e98fa8', '#3f8f8a', '#f0a03a', '#f7f1e2'],
      ['#7fb347', '#8a4a9a', '#f0bf2a', '#efe9dc']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#d2cabb')
  // Trzy bryły, każda w inną stronę
  const [a, b, c, jasny] = zestaw
  const bryla = (x: number, z: number, w: number, d: number, h: number, color: string, turn: number, y = 0): void => {
    const q = new Shape()
    shell(q, 0, 0, 0, w, h, d, color)
    flatRoof(q, 0, h, 0, w, d, T.biel, {h: 0.05})
    for (const k of [0, 1, 2, 3] as const) {
      const long = k % 2 ? d : w
      for (let i = 0; i < 2; i++) {
        const [pw, ph] = [0.14 + ((i + k) % 2) * 0.12, 0.16 + ((i * 2 + k) % 3) * 0.06]
        pane(q, wallOf(0, 0, w, d, k), (i - 0.5) * long * 0.5, h * 0.35 + ((i + k) % 2) * 0.1, pw, ph, random, {
          frame: nth(zestaw, i + k + 1),
          lit: 0.9
        })
      }
    }
    s.add(q, x, y, z, turn)
  }
  bryla(-0.36, -0.42, 0.9, 0.8, 0.72, jasny, 0)
  bryla(0.44, -0.5, 0.62, 0.7, 0.98, a, 0.14)
  bryla(-0.3, -0.4, 0.66, 0.56, 0.5, c, -0.26, 0.74)
  // Kleks spływa z dachu
  const f = wall(-0.36, -0.02, 0)
  for (const [i, [px, l, w]] of (
    [
      [-0.38, 0.24, 0.09],
      [-0.27, 0.42, 0.075],
      [-0.17, 0.18, 0.08],
      [-0.06, 0.32, 0.07]
    ] as const
  ).entries()) {
    plate(s, f, px, 0.76 - l, w, l, b, 0.014)
    s.ico(-0.36 + px, 0.76 - l, 0.0, w * 0.55, b, {squash: 1.2, seed: i})
  }
  slab(s, f, -0.21, 0.73, 0.46, 0.07, 0.03, b)
  door(s, f, 0.24, b, {wide: 0.18, h: 0.36, frame: a})
  roofSign(s, -0.3, 1.26, -0.4, 'SZTUKA', 0.17, a, {turn: -0.26})
  // Wielka paleta z pędzlami; po zmroku farby świecą
  const [px, pz] = [0.46, 0.46]
  const obrys = Array.from({length: 16}, (_, i): [number, number] => {
    const t = (i / 16) * TAU
    const r = 0.36 + 0.05 * Math.cos(t * 2) - (i === 4 || i === 5 ? 0.12 : 0)
    return [Math.cos(t) * r * 1.12, -Math.sin(t) * r * 0.86]
  })
  const paleta = new Shape()
  paleta.prism(obrys, 0, 0.045, '#c98f52', {top: '#dba868', bottom: true})
  for (const [i, k] of ['#cf3a2e', '#f0bf2a', '#3fa05a', '#2f78b0', '#8a4a9a', '#f2eee4'].entries()) {
    const t = -0.3 - i * 0.62
    paleta.as({neon: 0.35, gloss: 0.6}, q => q.ico(Math.cos(t) * 0.27, 0.05, -Math.sin(t) * 0.2 + 0.0, 0.062, k, {squash: 0.55, seed: i}))
  }
  s.place(paleta, pochyl(px, 0.24, pz, 0.52))
  s.box(px, 0, pz - 0.14, 0.06, 0.34, 0.06, T.drewnoC)
    .box(px - 0.2, 0, pz + 0.12, 0.05, 0.12, 0.05, T.drewnoC)
    .box(px + 0.2, 0, pz + 0.12, 0.05, 0.12, 0.05, T.drewnoC)
  for (const [i, k] of ['#2f78b0', '#cf3a2e'].entries()) {
    const [x, z] = [px + 0.34 + i * 0.1, pz - 0.2 + i * 0.05]
    s.tube(
      [
        [x, 0, z],
        [x + 0.05, 0.72 + i * 0.12, z - 0.05]
      ],
      0.024,
      T.drewnoJ,
      {sides: 6}
    )
    s.lathe(
      x + 0.05,
      0.72 + i * 0.12,
      z - 0.05,
      [
        [0.032, 0],
        [0.036, 0.09],
        [0.045, 0.13],
        [0, 0.26]
      ],
      ['#c9ced3', '#5a4030', k],
      7
    )
  }
  // Zajęcia z rysunku: modelem jest kaczka na cokole i wolno się obraca
  s.cylinder(-0.5, 0, 0.5, 0.1, 0.2, T.biel, {sides: 10})
  const kaczka = new Shape()
  kaczka
    .ico(0, 0.05, 0, 0.09, '#f0bf2a', {squash: 0.72})
    .ico(0.07, 0.13, 0, 0.052, '#f0bf2a')
    .box(0.13, 0.115, 0, 0.04, 0.018, 0.035, '#e5822c')
    .box(-0.09, 0.07, 0, 0.05, 0.04, 0.04, '#e0ae20')
  spin(s, {shape: kaczka, x: -0.5, y: 0.2, z: 0.5, axis: 'y', spins: 34})
  for (let i = 0; i < 3; i++) {
    const t = -0.9 + i * 0.95
    const [x, z] = [-0.5 + Math.sin(t) * 0.36, 0.5 + Math.cos(t) * 0.32]
    const q = new Shape()
    for (const m of [-0.05, 0.05]) q.box(m, 0, 0, 0.012, 0.28, 0.012, T.drewnoC)
    q.box(0, 0.11, 0.01, 0.15, 0.17, 0.012, T.biel, {bottom: true})
    // Na płótnie wszystko, tylko nie kaczka
    for (const back of [0, Math.PI]) plate(q, wall(0, 0.01 + (back ? -0.007 : 0.007), back), 0, 0.15, 0.08, 0.08, nth(zestaw, i), 0.002)
    s.add(q, x - Math.sin(t) * 0.09, 0.012, z - Math.cos(t) * 0.09, t)
    ktos(s, x + Math.sin(t) * 0.06, z + Math.cos(t) * 0.06, i * 2 + v, {h: 0.26, turn: t + Math.PI})
    s.box(x + Math.sin(t) * 0.06, 0.27, z + Math.cos(t) * 0.06, 0.1, 0.022, 0.1, nth(['#cf3a2e', '#33363f', '#2f78b0'], i))
  }
  tree(s, -0.86, 0.86, 0.55, 3 + v)
  globe(s, 0.02, 0.86, 0.5)
  return shine(shine(s, -0.36, 0.3, 1.3, '#ffd9a0', 0.9), px, pz, 1, '#ffc0d0', 0.7)
})

/** Muzeum dinozaurów: tyranozaur z kości wystaje z dachu i pilnuje kasy biletowej */
export const muzeumdinozaurow = variants(2, (v, random) => {
  const s = new Shape()
  const mur = v ? '#cdb98f' : '#d9cba8'
  const kosc = '#f4ecd6'
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#c6bda9', 0)
  const h = gmach(s, 0, -0.72, 2.7, 1.2, 2, random, {
    mur,
    trim: '#f3ead2',
    pietro: 0.52,
    co: 0.34,
    okno: [0.16, 0.32],
    przerwa: 1.3,
    naPietrach: 2,
    pane: {frame: '#f3ead2', bars: [1, 2], lit: 0.7}
  })
  const fryz = portyk(s, 0, -0.12, 1.16, 0.74, {n: 5, deep: 0.3, roof: '#7f8b84', pitch: 0.24})
  sign(s, fryz, 'MUZEUM', 0, 0, 0.09, null, '#6a4a2c', {neon: 0.5})
  roofSign(s, -0.3, h + 0.02, -0.4, 'DINOZAURY', 0.2, '#ffd98a')
  s.as({season: 'czysty'}, q => plate(q, wall(0, -0.12, 0, 0.12), 0, 0, 0.9, 0.62, '#3a2f26', 0.006, 0.7))
  door(s, wall(0, -0.11, 0, 0.12), 0, '#5a3a26', {wide: 0.24, h: 0.44, step: false, frame: '#f3ead2'})
  // Szkielet na placu: kręgosłup, żebra, czaszka i ogon
  const [dx, dz] = [-0.62, 0.72]
  const grzbietTrasa: Vec[] = [
    [-0.86, 0.34, 0],
    [-0.6, 0.42, 0],
    [-0.34, 0.54, 0],
    [-0.08, 0.64, 0],
    [0.16, 0.7, 0],
    [0.34, 0.84, 0],
    [0.46, 1.02, 0]
  ]
  const dino = new Shape()
  dino.tube(grzbietTrasa, 0.036, kosc, {sides: 6, r2: 0.04})
  for (const [i, p] of grzbietTrasa.entries()) dino.box(p[0], p[1] + 0.02, 0, 0.035, 0.07 - Math.abs(i - 3) * 0.008, 0.02, kosc)
  for (let i = 0; i < 5; i++) {
    const x = -0.12 + i * 0.085
    const y = 0.64 + i * 0.022
    const g = 0.12 + Math.sin(((i + 1) / 6) * Math.PI) * 0.05
    for (const m of [-1, 1])
      dino.tube(
        [
          [x, y, 0],
          [x + 0.01, y - 0.08, m * g],
          [x + 0.03, y - 0.24, m * g * 0.85],
          [x + 0.06, y - 0.32, m * 0.03]
        ],
        0.012,
        kosc,
        {sides: 4}
      )
  }
  for (const m of [-1, 1]) {
    dino.tube(
      [
        [-0.16, 0.6, m * 0.07],
        [-0.02, 0.38, m * 0.13],
        [-0.16, 0.18, m * 0.13],
        [-0.1, 0.03, m * 0.13]
      ],
      0.032,
      kosc,
      {sides: 6, r2: 0.022}
    )
    dino.box(-0.04, 0, m * 0.13, 0.2, 0.035, 0.1, kosc)
    dino.tube(
      [
        [0.24, 0.66, m * 0.08],
        [0.33, 0.56, m * 0.11],
        [0.4, 0.6, m * 0.11]
      ],
      0.013,
      kosc,
      {sides: 4}
    )
  }
  // Czaszka: dwie szczęki, zęby i puste oczodoły
  dino.box(0.62, 1.04, 0, 0.36, 0.13, 0.18, kosc, {taper: 0.86, bottom: true}).box(0.5, 1.12, 0, 0.16, 0.08, 0.2, kosc, {taper: 0.7})
  dino.box(0.61, 0.9, 0, 0.32, 0.05, 0.15, shade(kosc, 0.94), {bottom: true}).box(0.47, 0.93, 0, 0.07, 0.13, 0.13, kosc)
  for (let i = 0; i < 6; i++)
    for (const m of [-1, 1])
      dino
        .box(0.52 + i * 0.05, 0.99, m * 0.07, 0.022, 0.055, 0.02, '#ffffff', {bottom: true})
        .box(0.53 + i * 0.048, 0.95, m * 0.06, 0.018, 0.03, 0.018, '#ffffff')
  for (const m of [0, Math.PI]) plate(dino, wall(0.53, m ? -0.097 : 0.097, m), 0, 1.09, 0.06, 0.06, '#2a241e', 0.006)
  s.box(dx, 0, dz, 1.7, 0.08, 0.6, '#8a6a4a', {top: '#d8bd86'})
  s.add(dino, dx, 0.08, dz, 0.12)
  for (const x of [-0.5, 0.25]) s.box(dx + x, 0.08, dz, 0.018, x < 0 ? 0.36 : 0.6, 0.018, T.stal)
  s.box(dx + 0.1, 0.08, dz + 0.26, 0.34, 0.12, 0.02, '#33363f', {bottom: true})
  sign(s, wall(dx + 0.1, dz + 0.271, 0), 'NIE KARMIĆ', 0, 0.145, 0.045, null, T.biel, {neon: 0.3})
  // Brontozaur z ogrodu zagląda do okien
  const [bx, bz] = [1.02, 0.5]
  const zielony = v ? '#8a7fb0' : '#6f9a5a'
  s.ico(bx, 0.34, bz, 0.27, [zielony, shade(zielony, 1.08), shade(zielony, 0.92)], {detail: 1, squash: 0.82})
  for (const [a, b] of [
    [-0.13, -0.11],
    [0.13, -0.11],
    [-0.13, 0.12],
    [0.13, 0.12]
  ] as const)
    s.cylinder(bx + a, 0, bz + b, 0.06, 0.24, shade(zielony, 0.86), {sides: 7})
  s.tube(
    [
      [bx - 0.1, 0.42, bz - 0.06],
      [bx - 0.2, 0.72, bz - 0.14],
      [bx - 0.2, 1.06, bz - 0.24],
      [bx - 0.18, 1.24, bz - 0.38]
    ],
    0.1,
    zielony,
    {sides: 7, r2: 0.055}
  )
  s.box(bx - 0.18, 1.2, bz - 0.48, 0.12, 0.1, 0.2, zielony, {bottom: true, taper: 0.86})
  for (const m of [-1, 1]) s.box(bx - 0.18 + m * 0.058, 1.25, bz - 0.46, 0.014, 0.03, 0.03, T.czern)
  s.tube(
    [
      [bx + 0.18, 0.34, bz + 0.05],
      [bx + 0.32, 0.2, bz + 0.22],
      [bx + 0.28, 0.12, bz + 0.46]
    ],
    0.1,
    zielony,
    {sides: 6, r2: 0.02}
  )
  // Liście w pysku kręcą się jak spaghetti
  s.as({season: 'lisc', sway: 0.4}, q => q.box(bx - 0.18, 1.12, bz - 0.55, 0.16, 0.08, 0.05, '#5f9636', {bottom: true}))
  // Jajo z niespodzianką
  s.lathe(
    0.42,
    0.02,
    0.92,
    [
      [0.05, 0],
      [0.13, 0.07],
      [0.14, 0.15],
      [0.12, 0.2]
    ],
    ['#efe6cf', '#e6dabb', '#efe6cf'],
    9
  )
  const maly = new Shape()
  maly.ico(0, 0.04, 0, 0.09, '#8fc06a').box(0, 0.05, 0.1, 0.07, 0.05, 0.06, '#8fc06a', {bottom: true})
  for (const m of [-1, 1])
    maly.box(m * 0.045, 0.1, 0.05, 0.022, 0.03, 0.022, T.biel).box(m * 0.045, 0.108, 0.062, 0.014, 0.016, 0.012, T.czern)
  spin(s, {shape: maly, x: 0.42, y: 0.2, z: 0.92, axis: 'y', spins: 26})
  // Wycieczka
  for (let i = 0; i < 7; i++)
    ktos(s, -0.1 + (i % 4) * 0.13, 1.18 + Math.floor(i / 4) * 0.12, i + v, {h: 0.18, turn: Math.PI - 0.6 + i * 0.1})
  ktos(s, 0.5, 1.24, 3, {h: 0.29, color: '#c9a03c', turn: -2})
  tourist(s, 0.12, 0.5, 4)
  tourist(s, 0.3, 0.42, 7)
  tree(s, -1.28, 1.28, 0.6, 4)
  tree(s, 1.3, 1.26, 0.7, 6)
  flagpole(s, -0.8, -0.02, 1)
  globe(s, -0.42, 0.28, 0.5)
  globe(s, 0.62, 1.32, 0.5)
  clutter(s, 0.8, h + 0.01, -0.8, 0.8, 0.7, random, 0.5)
  return shine(shine(shine(s, dx, dz, 1.7, '#fff0c0', 1.1), 0, 0.2, 1.2, '#ffd9a0', 0.8), bx, bz, 0.9, '#c0ffb0', 0.4)
})

/** Muzeum techniki: samolot nad wejściem, rakieta na placu i koła zębate, które naprawdę się kręcą */
export const muzeumtechniki = variants(2, v => {
  const s = new Shape()
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#b9b9b4', 0)
  const akcent = v ? '#2f78b0' : '#cf5a2e'
  // Hangar z półokrągłym dachem
  const [z, r, len] = [-0.72, 0.62, 2.5]
  const n = 9
  for (let i = 0; i < n; i++) {
    const p = (k: number, x: number, m = 0): Vec => {
      const t = (k / n) * Math.PI
      return [x, 0.36 + Math.sin(t) * (r + m) * 0.98, z + Math.cos(t) * (r + m)]
    }
    const c = i % 2 ? '#c3cad0' : '#d3d9dd'
    s.quad(p(i, -len / 2), p(i, len / 2), p(i + 1, len / 2), p(i + 1, -len / 2), c)
    for (const m of [-1, 1]) {
      const x = (m * len) / 2
      const mid: Vec = [x, 0.36, z]
      const [a, b] = [p(i, x), p(i + 1, x)]
      if (m > 0) s.tri(mid, b, a, '#8fa0ac')
      else s.tri(mid, a, b, '#8fa0ac')
      s.tube([p(i, x, 0.012), p(i + 1, x, 0.012)], 0.03, akcent, {sides: 4, caps: false})
    }
  }
  shell(s, 0, 0, z, len, 0.36, r * 2, '#9aa3aa')
  for (let i = 0; i < 6; i++) s.box(-1.04 + i * 0.416, 0.0, z + r + 0.02, 0.05, 0.42, 0.06, akcent)
  const f = wall(0, z + r, 0)
  glass(s, q => {
    for (let i = 0; i < 5; i++) if (i !== 2) plate(q, f, -0.832 + i * 0.416, 0.07, 0.32, 0.25, '#9cc6da', 0.006, 1)
  })
  zaplecze(s, wallOf(0, z, len, r * 2, 2), len, 0.38, akcent)
  // Portal wejściowy z napisem
  s.box(0, 0, z + r + 0.12, 0.72, 0.62, 0.26, '#e9e6de', {top: '#c9c6be'})
  const p = wall(0, z + r + 0.25, 0)
  for (const a of [-0.1, 0.1]) door(s, p, a, akcent, {wide: 0.18, h: 0.38, step: false})
  sign(s, p, 'TECHNIKA', 0, 0.52, 0.11, '#22242b', '#ffd98a', {neon: 1, wide: 0.72, deep: 0.03})
  // Trzy zazębione koła na portalu i obok
  const zebate = (radius: number, teeth: number, color: string): Shape => {
    const g = new Shape()
    g.lathe(
      0,
      -0.03,
      0,
      [
        [radius * 0.62, 0],
        [radius, 0],
        [radius, 0.06],
        [radius * 0.62, 0.06],
        [radius * 0.62, 0]
      ],
      color,
      teeth
    )
    g.cylinder(0, -0.035, 0, radius * 0.24, 0.07, shade(color, 0.75), {sides: 8})
    for (let i = 0; i < 3; i++)
      g.add(new Shape().box(0, -0.02, 0, radius * 1.4, 0.04, radius * 0.18, shade(color, 0.9), {bottom: true}), 0, 0, 0, (i / 3) * Math.PI)
    for (let i = 0; i < teeth; i++) {
      const t = ((i + 0.5) / teeth) * TAU
      g.add(new Shape().box(radius * 1.02, -0.028, 0, radius * 0.22, 0.056, radius * 0.24, color, {bottom: true}), 0, 0, 0, t)
    }
    return new Shape().place(g, OBROT)
  }
  const zebaty = z + r + 0.29
  spin(s, {shape: zebate(0.2, 12, ZLOTO), x: -0.62, y: 0.68, z: zebaty - 0.2, axis: 'z', spins: 60})
  spin(s, {shape: zebate(0.13, 8, '#b5653a'), x: -0.9, y: 0.86, z: zebaty - 0.2, axis: 'z', spins: -90})
  spin(s, {shape: zebate(0.16, 10, '#8f9aa6'), x: 0.62, y: 0.68, z: zebaty - 0.2, axis: 'z', spins: 44})
  // Dwupłat na maszcie
  const lot = new Shape()
  lot.barrel(0, 0, 0, 0.07, 0.62, akcent, {along: 'x', sides: 8}).barrel(0.34, 0, 0, 0.06, 0.08, '#33363f', {along: 'x', sides: 8})
  for (const y of [-0.05, 0.14]) lot.box(0.1, y, 0, 0.19, 0.02, 1, y > 0 ? '#f2eee4' : shade(akcent, 1.1), {bottom: true})
  for (const m of [-0.36, -0.14, 0.14, 0.36]) lot.box(0.1, -0.04, m, 0.02, 0.18, 0.02, T.drewno)
  lot.box(-0.29, 0.02, 0, 0.11, 0.018, 0.34, '#f2eee4', {bottom: true}).box(-0.3, 0.03, 0, 0.1, 0.13, 0.018, akcent)
  lot.add(new Shape().box(0, 0, 0, 0.016, 0.34, 0.045, T.drewnoC, {bottom: true}), 0.39, -0.17, 0)
  ktos(lot, -0.02, 0, 4, {h: 0.2, y: 0.02, color: '#7a4a2c', hair: '#5a3a26', turn: Math.PI / 2})
  s.box(-0.5, 0.96, z, 0.05, 0.62, 0.05, T.stal)
  spin(s, {shape: lot, x: -0.5, y: 1.66, z, axis: 'y', spins: 18})
  // Rakieta z pralki
  const [rx, rz] = [1.02, 0.66]
  s.cylinder(rx, 0, rz, 0.34, 0.07, '#8f8f8c', {sides: 14})
  okrag(s, rx, rz, 0.27, 0.03, '#f0bf2a', {y: 0.076})
  s.lathe(
    rx,
    0.24,
    rz,
    [
      [0.09, 0],
      [0.13, 0.06],
      [0.14, 0.8],
      [0.12, 1.02],
      [0.06, 1.24],
      [0, 1.36]
    ],
    [T.stal, '#f2f0ea', '#f2f0ea', '#cf3a2e', '#cf3a2e'],
    10
  )
  for (const y of [0.44, 0.98]) s.cylinder(rx, y, rz, 0.145, 0.05, '#22242b', {sides: 10})
  s.lathe(
    rx,
    0.1,
    rz,
    [
      [0.13, 0],
      [0.07, 0.15]
    ],
    '#5a626f',
    9
  )
  for (let i = 0; i < 4; i++)
    s.add(new Shape().box(0.19, 0, 0, 0.15, 0.34, 0.03, '#cf3a2e', {taper: 0.45}), rx, 0.07, rz, (i / 4) * TAU + 0.4)
  sign(s, wall(rx, rz + 0.141, 0), 'PL', 0, 0.76, 0.1, null, '#cf3a2e', {neon: 0.2})
  glass(s, q => q.ico(rx, 1.12, rz + 0.12, 0.045, '#9cd8f0'))
  for (let i = 0; i < 3; i++) s.box(rx - 0.42, 0.24 + i * 0.36, rz, 0.3, 0.02, 0.05, '#c9553a', {bottom: true})
  for (const m of [-0.05, 0.05]) s.box(rx - 0.48 + m, 0, rz, 0.03, 1.2, 0.03, '#c9553a')
  // Silnik, przy którym każdy ma swoje zdanie
  const [sx, sz] = [-0.9, 0.62]
  s.box(sx, 0, sz, 0.8, 0.09, 0.5, '#8a8578', {top: '#a8a296'})
  s.box(sx, 0.09, sz, 0.42, 0.2, 0.24, '#5a626f').box(sx, 0.29, sz, 0.36, 0.06, 0.18, '#cf5a2e')
  for (let i = 0; i < 4; i++) s.cylinder(sx - 0.135 + i * 0.09, 0.35, sz, 0.03, 0.09, i % 2 ? '#c9ced3' : ZLOTO, {sides: 6})
  const zamach = new Shape().place(
    new Shape()
      .lathe(
        0,
        -0.025,
        0,
        [
          [0, 0],
          [0.16, 0],
          [0.16, 0.05],
          [0, 0.05]
        ],
        '#33363f',
        12
      )
      .box(0.1, 0.02, 0, 0.05, 0.05, 0.05, ZLOTO),
    POPRZEK
  )
  spin(s, {shape: zamach, x: sx + 0.27, y: 0.27, z: sz, axis: 'x', spins: 160})
  ktos(s, sx - 0.2, sz + 0.38, 2, {turn: Math.PI})
  ktos(s, sx + 0.02, sz + 0.42, 5, {turn: Math.PI + 0.3})
  ktos(s, sx + 0.18, sz + 0.36, 1, {h: 0.18, turn: Math.PI})
  for (let i = 0; i < 4; i++) ktos(s, 0.04 + i * 0.15, 0.72 + (i % 2) * 0.12, i * 3 + v, {h: i === 2 ? 0.18 : 0.28, turn: i * 0.9})
  tourist(s, 0.36, 1.06, 3)
  lawn(s, -0.2, 1.3, 1.1, 0.3)
  tree(s, -0.56, 1.3, 0.6, 5)
  tree(s, 0.2, 1.3, 0.56, 9)
  bench(s, -0.18, 1.28, 0)
  roofSign(s, 0.62, 0.98, z, '1000 RZECZY', 0.12, '#ffd98a')
  globe(s, 0.42, 0.24, 0.5)
  globe(s, -0.42, 0.24, 0.5)
  return shine(shine(shine(s, 0, 0.2, 1.4, '#cfe6ff', 1), rx, rz, 1.1, '#fff0c0', 0.9), sx, sz, 1, '#ffd9a0', 0.6)
})

/** Politechnika: gmach z kołem zębatym na dachu i most na dziedzińcu, po którym nikt nie chce przejść pierwszy */
export const politechnika = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#c9b48a', '#f7efdc', '#5f8a78'] as const) : (['#dcd3c2', '#fbf7ee', '#5a7f8f'] as const)
  lawn(s, 0, 0, 2.99, 2.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.62, 0.8, 0.02, 1.7, T.sciezka).box(0, 0, 0.62, 2.7, 0.018, 0.3, T.sciezka))
  const okna = {mur, trim, pietro: 0.5, co: 0.28, okno: [0.14, 0.3] as const, pane: {frame: trim, bars: [1, 2] as const, lit: 0.65}}
  gmach(s, -0.94, -0.86, 0.92, 0.98, 2, random, {...okna, dach: 'kopertowy', kolor: dach, wznios: 0.26})
  gmach(s, 0.94, -0.86, 0.92, 0.98, 2, random, {...okna, dach: 'kopertowy', kolor: dach, wznios: 0.26})
  const h = gmach(s, 0, -0.84, 1.06, 1.1, 3, random, {...okna, przerwa: 1, naPietrach: 2, dach: 'plaski'})
  const fryz = portyk(s, 0, -0.29, 1.02, 0.86, {n: 6, deep: 0.3, roof: dach, color: trim, pitch: 0.24, y: 0.16, steps: 4})
  sign(s, fryz, 'POLITECHNIKA', 0, 0, 0.088, null, '#3a4a5a', {neon: 0.5})
  door(s, wall(0, -0.29, 0, 0.16), 0, '#5a3a26', {wide: 0.24, h: 0.46, step: false, frame: trim})
  panes(s, wall(0, -0.29, 0, 0.16), [-0.32, 0.32], [0.14], 0.16, 0.4, random, {frame: trim, bars: [1, 2], lit: 1})
  // Koło zębate na dachu
  const R = 0.36
  const g = new Shape()
  g.lathe(
    0,
    -0.05,
    0,
    [
      [R * 0.66, 0],
      [R, 0],
      [R, 0.1],
      [R * 0.66, 0.1],
      [R * 0.66, 0]
    ],
    ZLOTO,
    18
  )
  for (let i = 0; i < 18; i += 1) {
    if (i % 3 === 2) continue
    g.add(new Shape().box(R * 1.05, -0.05, 0, R * 0.2, 0.1, R * 0.16, ZLOTO, {bottom: true}), 0, 0, 0, ((i + 0.5) / 18) * TAU)
  }
  for (let i = 0; i < 3; i++)
    g.add(new Shape().box(0, -0.03, 0, R * 1.4, 0.06, 0.05, shade(ZLOTO, 0.85), {bottom: true}), 0, 0, 0, (i / 3) * Math.PI)
  g.cylinder(0, -0.06, 0, 0.075, 0.12, shade(ZLOTO, 0.7), {sides: 8})
  spin(s, {shape: new Shape().place(g, OBROT), x: 0, y: h + 0.5, z: -0.5, axis: 'z', spins: 28})
  for (const m of [-1, 1])
    s.tube(
      [
        [m * 0.26, h + 0.02, -0.62],
        [0, h + 0.5, -0.6]
      ],
      0.03,
      T.stal,
      {sides: 5}
    )
  s.barrel(0, h + 0.5, -0.56, 0.035, 0.16, T.stal, {along: 'z', sides: 7})
  // Most zaliczeniowy: kratownica, tabliczka i pierwszy chętny
  const [mx, mz] = [-0.92, 0.98]
  s.as({gloss: 0.9, season: 'czysty'}, q => q.box(mx, 0, mz, 0.42, 0.022, 0.72, '#5fb0c8'))
  const [y0, y1] = [0.2, 0.42]
  s.box(mx, y0 - 0.025, mz, 1, 0.025, 0.24, '#8a8f98', {bottom: true})
  for (const m of [-0.11, 0.11]) {
    for (let i = 0; i < 6; i++) {
      const x = mx - 0.42 + i * 0.168
      s.tube(
        [
          [x, i % 2 ? y1 : y0, mz + m],
          [x + 0.168 * (i < 5 ? 1 : 0.0), i % 2 ? y0 : i < 5 ? y1 : y0, mz + m]
        ],
        0.013,
        '#cf5a2e',
        {sides: 4}
      )
    }
    s.box(mx, y1 - 0.012, mz + m, 0.72, 0.024, 0.024, '#cf5a2e', {bottom: true}).box(mx, y0, mz + m, 0.98, 0.022, 0.022, '#cf5a2e')
  }
  for (const m of [-1, 1]) s.box(mx + m * 0.42, 0, mz, 0.12, 0.18, 0.3, T.beton)
  for (let i = 0; i < 3; i++) s.box(mx + 0.56 + i * 0.05, 0, mz, 0.06, 0.15 - i * 0.05, 0.22, T.beton)
  ktos(s, mx + 0.36, mz, 0, {y: y0, turn: -Math.PI / 2, h: 0.26, color: '#f0bf2a'})
  s.lathe(
    mx + 0.36,
    y0 + 0.235,
    mz,
    [
      [0.052, 0],
      [0.05, 0.02],
      [0, 0.05]
    ],
    '#f2f0ea',
    7
  )
  for (let i = 0; i < 3; i++) ktos(s, mx + 0.5 + i * 0.13, mz + 0.3 + (i % 2) * 0.04, i + 3, {turn: -2.2})
  // Robot z koła naukowego sprząta trawnik, na którym sam rozsypał śruby
  const robot = new Shape()
  robot
    .box(0.34, 0.04, 0, 0.16, 0.14, 0.14, '#dfe3e6', {bottom: true})
    .box(0.34, 0.2, 0, 0.12, 0.09, 0.11, v ? '#cf5a2e' : '#2f78b0', {bottom: true})
  robot.as({neon: 0.9}, q => q.box(0.34, 0.23, 0.057, 0.025, 0.025, 0.01, '#8ff0ff').box(0.38, 0.23, 0.057, 0.025, 0.025, 0.01, '#8ff0ff'))
  robot.box(0.34, 0.29, 0, 0.012, 0.07, 0.012, T.czern).ico(0.34, 0.37, 0, 0.02, '#cf3a2e')
  for (const m of [-0.07, 0.07]) robot.barrel(0.34, 0.04, m, 0.04, 0.03, '#22242b', {along: 'z', sides: 8})
  placka(s, 0.94, 0.98, 0.46, '#c9c2b4', {n: 16, y: 0.017})
  spin(s, {shape: robot, x: 0.94, y: 0.018, z: 0.98, axis: 'y', spins: 50})
  s.cylinder(0.94, 0, 0.98, 0.09, 0.05, T.stal, {sides: 6})
  for (const [i, [x, z]] of (
    [
      [-0.2, 0.3],
      [0.14, 0.5],
      [0.24, 0.94],
      [-0.12, 1.2],
      [0.42, 0.58]
    ] as const
  ).entries())
    ktos(s, x, z, i * 2 + v, {y: 0.02, turn: i * 1.3})
  for (const x of [-1.32, 1.32]) tree(s, x, 0.12, 0.78, x > 0 ? 3 : 6)
  tree(s, 1.3, 1.3, 0.62, 8)
  flowers(s, -0.55, 0.36, 0.2, 0.14, 2)
  flowers(s, 0.55, 0.36, 0.2, 0.14, 4)
  flagpole(s, 0.52, 1.3, 1)
  flagpole(s, -0.34, 1.3, 1, 0, ['#2f78b0', '#f0bf2a'])
  fenced(s, 0, 0, 2.94, 2.94, 'prety', '#3a4038', [-0.4, 0.4], 0.16)
  globe(s, -0.46, 0.76, 0.52)
  globe(s, 0.46, 0.2, 0.52)
  jupiter(s, 1.36, 0.62, 0.7, -2.3, 0.18)
  ganek(s, wallOf(0.94, -0.86, 0.92, 0.98, 0), 0, 0.44, 0.3, 0.14, dach)
  door(s, wallOf(0.94, -0.86, 0.92, 0.98, 0), 0, '#5a3a26', {wide: 0.18, h: 0.36})
  return shine(shine(shine(s, 0, 0.3, 1.8, '#ffd9a0', 1), mx, mz, 1, '#a0d8ff', 0.4), 0.94, 0.98, 0.9, '#dff0ff', 0.6)
})
