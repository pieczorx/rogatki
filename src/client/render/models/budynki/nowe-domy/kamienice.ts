import type {Random} from '../../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  antenna,
  awning,
  balcony,
  chimney,
  clockFace,
  door,
  dormer,
  figure,
  flatRoof,
  gableRoof,
  hipRoof,
  letters,
  neon,
  nth,
  on,
  type Pane,
  pane,
  panes,
  parasol,
  paving,
  plate,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  spread,
  T,
  table,
  type Wall,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {koza, krag, lukowe, odmiany, palma, sznur} from '../czesci.ts'
import {beka, czesc, elipsy, gwiazda, kolejka, obwarzanek, okragla, plomien, serce, smuzka, wycinanka} from '../uslugi/klocki.ts'

// Kamienice z różnych miast. Każde miasto poznaje się po szczycie, kolorze i po tym, kto siedzi na dachu. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2
/** Wysokość piętra w kamienicy */
const P = 0.42

interface Dom {
  x: number
  w: number
  z: number
  d: number
  /** Ile kondygnacji razem z parterem */
  n: number
  mur: string
  detal: string
  okno: Pane
  osie: number
  szyba?: number
  wys?: number
  boki?: boolean
}

/** Korpus wąskiej kamienicy z oknami; oddaje ścianę frontową i wysokość murów. Parter zostaje pusty dla każdego miasta. */
function korpus(s: Shape, random: Random, o: Dom): {f: Wall; h: number} {
  const h = o.n * P + 0.14
  shell(s, o.x, 0, o.z, o.w, h, o.d, o.mur, shade(o.mur, 0.92))
  const f = wallOf(o.x, o.z, o.w, o.d, 0)
  const rows = Array.from({length: o.n - 1}, (_, i) => 0.64 + i * P)
  const [wide, wys] = [o.szyba ?? 0.13, o.wys ?? 0.25]
  panes(s, f, spread(o.osie, o.w - 0.05), rows, wide, wys, random, o.okno)
  panes(s, wallOf(o.x, o.z, o.w, o.d, 2), spread(Math.min(2, o.osie), o.w - 0.1), [0.16, ...rows], wide, 0.22, random, {frame: o.detal})
  if (o.boki !== false)
    for (const k of [1, 3] as const)
      panes(s, wallOf(o.x, o.z, o.w, o.d, k), spread(2, o.d - 0.1), rows, wide, 0.22, random, {frame: o.detal})
  slab(s, f, 0, 0.51, o.w, 0.04, 0.03, o.detal)
  return {f, h}
}

/** Szczyt z wycinanki przed dwuspadowym dachem ustawionym kalenicą do ulicy */
function szczyt(
  s: Shape,
  x: number,
  y: number,
  z: number,
  points: readonly (readonly [number, number])[],
  color: string,
  rant: string
): Shape {
  const obrys = [
    ...points,
    ...points
      .filter(([px]) => px > 0.001)
      .toReversed()
      .map(([px, py]) => [-px, py] as const)
  ]
  // Prawa połowa idzie od dołu do czubka, lewa jest jej odbiciem
  return s.add(wycinanka(obrys, 0.05, color, rant), x, y, z)
}

/** Toruń: gotyk z cegły, schodkowy szczyt i piernik nad drzwiami */
export const kamtorunska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#b3a999')
  const c = nth(['#a5503a', '#b05a40', '#98493a'], v)
  const biel = '#ece2cc'
  const [z, d] = [-0.12, 0.66]
  const {f, h} = korpus(s, random, {x: 0, w: 0.86, z, d, n: 4, mur: c, detal: biel, okno: {frame: biel}, osie: 0, szyba: 0.1})
  // Blendy i okna ostrołukowe
  for (const x of [-0.3, -0.1, 0.1, 0.3]) {
    slab(s, f, x - 0.1, 0.55, 0.03, h - 0.55, 0.025, shade(c, 0.88), {bottom: false})
    for (let r = 0; r < 3; r++) lukowe(s, f, x, 0.63 + r * P, 0.09, 0.2, biel, random, 0.8)
  }
  slab(s, f, 0.4, 0.55, 0.03, h - 0.55, 0.025, shade(c, 0.88), {bottom: false})
  // Schodki szczytu z pinaklami
  const kroki: [number, number][] = []
  for (let i = 0; i < 5; i++) kroki.push([0.44 - i * 0.085, i * 0.13], [0.44 - i * 0.085, (i + 1) * 0.13])
  const pol = [...kroki, [0.0, 0.65] as [number, number]]
  szczyt(s, 0, h, z + d / 2 - 0.02, pol, c, shade(c, 0.85))
  szczyt(s, 0, h, z - d / 2 + 0.03, pol, c, shade(c, 0.85))
  const g = wall(0, z + d / 2 + 0.006, 0, h)
  for (const [x, y, k] of [
    [-0.22, 0.05, 0.16],
    [0.22, 0.05, 0.16],
    [0, 0.05, 0.42]
  ] as const)
    lukowe(s, g, x, y, 0.08, k, biel, random, 0.6)
  for (let i = 0; i < 5; i++)
    for (const m of [-1, 1])
      s.box(m * (0.44 - i * 0.085 - 0.02), h + (i + 1) * 0.13, z + d / 2 - 0.02, 0.04, 0.05, 0.06, biel, {taper: 0.4})
  gableRoof(s, 0, h, z, 0.82, 0.58, d - 0.08, '#b85a3a', {along: 'z', eave: 0.03, verge: 0})
  // Portal i piernikarnia
  lukowe(s, f, -0.24, 0, 0.2, 0.32, biel, random, 1)
  door(s, wall(-0.24, z + d / 2 + 0.012, 0), 0, '#5a3a22', {wide: 0.17, h: 0.38, step: false})
  shopfront(s, f, 0.17, 0, 0.44, 0.4, '#5a3a22', {goods: ['#a8683a', '#c98a4b', '#d8453a', '#a8683a']})
  awning(s, f, 0.17, 0.47, 0.48, '#a8683a', biel, 0.13, 6)
  const p = czesc()
  p.add(wycinanka(serce(0.15), 0.05, '#a8683a', '#8a5230')).add(wycinanka(serce(0.115), 0.056, '#b8783f', '#a8683a'))
  letters(p, wall(0, 0.03, 0), 'OK', 0, 0.01, 0.07, '#fff6e8', {out: 0.004, bold: 1.5})
  slab(s, f, 0.36, 0.62, 0.02, 0.02, 0.16, T.czern)
  s.add(turned(p, 0, -0.3), 0.36, 0.5, 0.35)
  kolejka(s, 0.04, 0.32, 3, v)
  // Astronom liczy gwiazdy na chodniku
  figure(s, -0.36, 0.36, 0.33, '#7a2f34', {hair: '#5a3f2c'})
  for (const t of [0.5, 2.6, 4.7]) stick(s, [-0.24, 0.17, 0.4], [-0.24 + cos(t) * 0.05, 0, 0.4 + sin(t) * 0.05], 0.006, T.drewnoC)
  s.add(turned(new Shape().barrel(0, 0, 0, 0.02, 0.15, '#d9a93c', {along: 'z', sides: 6}), -0.5), -0.24, 0.2, 0.4, 0.3)
  return void shine(s, 0.05, 0.32, 0.9, '#ffcf90', 0.8)
})

/** Poznań: rząd kolorowych domków z podcieniami i koziołki, które wychodzą w południe */
export const kampoznanska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#beb4a2')
  const PAL = ['#5fa08a', '#d8843f', '#e8d08a', '#b8504a', '#7a9ac0'] as const
  const [z, d] = [-0.1, 0.62]
  for (let i = 0; i < 3; i++) {
    const [x, w] = [-0.32 + i * 0.32, 0.31]
    const c = nth(PAL, i * 2 + v)
    const n = nth([4, 5, 4], i)
    const h = n * P * 0.92 + 0.14
    shell(s, x, 0.46, z, w, h - 0.46, d, c, shade(c, 0.92))
    shell(s, x, 0, z - 0.09, w, 0.48, d - 0.18, shade(c, 0.85))
    // Podcień: arkada na dwóch słupach
    const f = wallOf(x, z, w, d, 0)
    for (const m of [-1, 1]) s.cylinder(x + m * 0.125, 0, z + d / 2 - 0.035, 0.026, 0.36, '#ece2cc', {sides: 7})
    slab(s, f, 0, 0.35, w, 0.12, 0.05, '#ece2cc', {from: -0.05})
    s.quad(
      [x - w / 2, 0.46, z + d / 2 - 0.18],
      [x + w / 2, 0.46, z + d / 2 - 0.18],
      [x + w / 2, 0.46, z + d / 2],
      [x - w / 2, 0.46, z + d / 2],
      shade(c, 0.7)
    )
    const w2 = wall(x, z + d / 2 - 0.18, 0)
    if (i === 1) door(s, w2, 0, '#5a3a22', {wide: 0.17, h: 0.36, step: false})
    else s.as({season: 'czysty'}, q => plate(q, w2, 0, 0.08, 0.22, 0.26, '#ffcf8a', 0.008, 1))
    const okna = Array.from({length: n - 2}, (_, r) => 0.58 + r * 0.38)
    panes(s, f, [-0.075, 0.075], okna, 0.09, 0.2, random, {frame: '#fbf4e2', bars: [1, 1], sill: '#ece2cc', lit: 0.8})
    if (i !== 1) panes(s, wallOf(x, z, w, d, i ? 1 : 3), [-0.15, 0.15], okna, 0.1, 0.2, random, {frame: '#fbf4e2'})
    panes(s, wallOf(x, z, w, d, 2), [0], [0.16, ...okna], 0.12, 0.2, random, {frame: '#fbf4e2'})
    slab(s, f, 0, h - 0.03, w + 0.01, 0.045, 0.045, '#ece2cc')
    gableRoof(s, x, h, z, w, 0.3, d, nth(['#b5563a', '#a84a34', '#c0603f'], i), {eave: 0.05, verge: 0, wall: c})
    dormer(s, x, h + 0.05, z + d / 2 - 0.06, 0.14, 0.14, 0.2, c, '#a84a34', random)
  }
  // Wieżyczka z zegarem, a na niej koziołki
  const y = 5 * P * 0.92 + 0.14 + 0.24
  s.box(0, y - 0.1, z - 0.02, 0.24, 0.36, 0.24, '#ece2cc')
  clockFace(s, wall(0, z + 0.1, 0), 0, y + 0.13, 0.075)
  s.box(0, y + 0.26, z - 0.02, 0.66, 0.03, 0.28, '#5f8a78', {bottom: true})
  const kozy = czesc()
  koza(kozy, -0.1, 0, 0, 0, '#f7f3ea')
  koza(kozy, 0.1, 0, 0, PI, '#8a6a4a')
  s.add(kozy, 0, y + 0.29, z - 0.02, 0, 1.6)
  // Rogal na straganie i turyści z głowami do góry
  s.box(-0.28, 0, 0.4, 0.26, 0.13, 0.12, T.drewno, {top: T.drewnoJ})
  for (let i = 0; i < 4; i++) s.ico(-0.37 + i * 0.06, 0.15, 0.4, 0.028, '#d89a4a', {squash: 0.7})
  parasol(s, -0.28, 0.36, 0.17, '#5fa08a', '#fbf4e2', 0.42)
  kolejka(s, 0.02, 0.38, 3, v + 2, 0.14)
  return void shine(s, 0, 0.3, 1, '#ffd8a0', 0.9)
})

/** Gdańsk: dwie wąskie kamienice, przedproże z kulami i Neptun, który zszedł z fontanny */
export const kamgdanska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#b0a797')
  const pary = nth(
    [
      ['#3f7a6a', '#e4c98a'],
      ['#a8433a', '#8fb0b8'],
      ['#e8dcc0', '#c9703f']
    ] as const,
    v
  )
  const biel = '#f0e6d0'
  const [z, d] = [-0.14, 0.62]
  for (const [i, c] of pary.entries()) {
    const [x, w, n] = [-0.225 + i * 0.45, 0.44, i ? 4 : 5]
    const {f, h} = korpus(s, random, {
      x,
      w,
      z,
      d,
      n,
      mur: c,
      detal: biel,
      okno: {frame: biel, bars: [1, 1], lit: 0.8},
      osie: 3,
      szyba: 0.095,
      wys: 0.26,
      boki: false
    })
    panes(
      s,
      wallOf(x, z, w, d, i ? 1 : 3),
      [-0.15, 0.15],
      Array.from({length: n - 1}, (_, r) => 0.64 + r * P),
      0.1,
      0.22,
      random,
      {frame: biel}
    )
    door(s, f, 0, nth(['#5a2f24', '#24506a'], i), {wide: 0.16, h: 0.36, y: 0.1, frame: biel, step: false, lamp: true})
    for (const m of [-0.145, 0.145]) pane(s, f, m, 0.17, 0.09, 0.24, random, {frame: biel, bars: [1, 1], lit: 1})
    // Falisty szczyt, na nim figura
    const pol: [number, number][] = i
      ? [
          [0.22, 0],
          [0.22, 0.05],
          [0.15, 0.09],
          [0.16, 0.2],
          [0.09, 0.25],
          [0.1, 0.34],
          [0.03, 0.42],
          [0, 0.44]
        ]
      : [
          [0.22, 0],
          [0.225, 0.06],
          [0.17, 0.1],
          [0.13, 0.2],
          [0.14, 0.27],
          [0.08, 0.3],
          [0.07, 0.4],
          [0, 0.46]
        ]
    szczyt(s, x, h, z + d / 2 - 0.02, pol, c, biel)
    const g = wall(x, z + d / 2 + 0.006, 0, h)
    krag(s, g, 0, 0.17, 0.055, biel, 0.002, 0, 10)
    s.as({season: 'czysty'}, q => krag(q, g, 0, 0.17, 0.038, '#8fb8c8', 0.007, 1, 10))
    slab(s, g, 0, -0.02, w + 0.01, 0.045, 0.05, biel)
    gableRoof(s, x, h, z, w - 0.02, 0.36, d - 0.03, nth(['#b5563a', '#8a4030'], i), {along: 'z', eave: 0.01, verge: 0, wall: shade(c, 0.9)})
    if (i) s.ico(x, h + 0.47, z + d / 2 - 0.02, 0.035, '#f3bb34', {detail: 1})
    // Przedproże z kulami na słupkach
    s.box(x, 0, z + d / 2 + 0.09, w - 0.02, 0.1, 0.18, '#c9bfa8')
    s.box(x, 0, z + d / 2 + 0.21, 0.16, 0.05, 0.06, '#d8cfb8')
    for (const m of [-1, 1]) {
      s.box(x + m * 0.12, 0.1, z + d / 2 + 0.165, 0.18 - 0.02, 0.07, 0.02, '#8f867a').box(
        x + m * 0.045,
        0.1,
        z + d / 2 + 0.165,
        0.03,
        0.1,
        0.03,
        '#a89f90'
      )
      s.ico(x + m * 0.045, 0.225, z + d / 2 + 0.165, 0.028, '#a89f90')
    }
  }
  // Neptun na niższym dachu nie zdążył wrócić
  const [nx, ny, nz] = [-0.225, 5 * P + 0.14 + 0.44, z + d / 2 - 0.02]
  const n = czesc({gloss: 0.5})
  const br = '#4f8a78'
  n.box(-0.025, 0, 0, 0.035, 0.13, 0.04, br)
    .box(0.03, 0, 0, 0.035, 0.13, 0.04, br)
    .box(0, 0.12, 0, 0.11, 0.13, 0.07, br, {taper: 1.2, bottom: true})
    .ico(0, 0.3, 0, 0.045, br, {detail: 1})
    .box(0, 0.25, 0.035, 0.05, 0.05, 0.03, shade(br, 0.85), {bottom: true})
  n.tube(
    [
      [0.07, 0.24, 0],
      [0.12, 0.2, 0.02],
      [0.13, 0.28, 0.02]
    ],
    0.018,
    br,
    {sides: 5}
  )
    .box(0.13, 0.02, 0.02, 0.012, 0.42, 0.012, '#d9a93c')
    .box(0.13, 0.42, 0.02, 0.1, 0.014, 0.014, '#d9a93c', {bottom: true})
  for (const m of [-0.045, 0, 0.045]) n.box(0.13 + m, 0.43, 0.02, 0.012, 0.08, 0.012, '#d9a93c')
  s.add(n, nx, ny, nz, 0, 1.15)
  figure(s, 0.32, 0.41, 0.33, '#24508a', {hair: '#c98a3f'})
  figure(s, -0.4, 0.42, 0.33, '#f0bf2a')
  // Bursztyn na straganie
  s.box(-0.02, 0, 0.43, 0.24, 0.12, 0.09, T.drewno)
  s.as({gloss: 1, season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++) q.ico(-0.1 + i * 0.04, 0.13, 0.43 + (i % 2) * 0.02, 0.02, nth(['#f08a1c', '#f7b03a', '#c9601a'], i))
  })
  return void shine(s, 0, 0.35, 0.9, '#ffd090', 0.8)
})

/** Kraków: attyka, loggia i smok, który płaci czynsz ogniem */
export const kamkrakowska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#beb5a4')
  const [c, smok] = nth(
    [
      ['#e4cf9a', '#4f9a4a'],
      ['#d8b8a0', '#3f8a7a'],
      ['#c9d0b8', '#8a4a8a']
    ] as const,
    v
  )
  const kam = '#efe6d2'
  const [z, d, w] = [-0.14, 0.64, 0.88]
  const {f, h} = korpus(s, random, {
    x: 0,
    w,
    z,
    d,
    n: 4,
    mur: c,
    detal: kam,
    okno: {frame: kam, bars: [1, 0], brow: kam, lit: 0.8},
    osie: 4,
    szyba: 0.115,
    wys: 0.22
  })
  // Rustyka przy ziemi, portal i winda na piwo do piwnicy
  for (let i = 0; i < 4; i++) plate(s, f, 0, 0.1 + i * 0.1, w, 0.008, shade(c, 0.8), 0.004)
  lukowe(s, f, 0.24, 0, 0.21, 0.32, kam, random, 1)
  door(s, wall(0.24, z + d / 2 + 0.012, 0), 0, '#5a3322', {wide: 0.18, h: 0.38, step: false})
  for (const x of [-0.29, -0.05]) pane(s, f, x, 0.13, 0.16, 0.24, random, {frame: kam, lit: 1, bars: [2, 1]})
  sign(s, f, 'OBIADY', -0.17, 0.455, 0.045, '#5a3322', '#ffe2a0', {neon: 0.8, deep: 0.014})
  // Attyka z grzebieniem
  slab(s, f, 0, h - 0.03, w + 0.06, 0.05, 0.06, kam)
  flatRoof(s, 0, h, z, w, d, kam, {h: 0.16, t: 0.05, floor: '#a89f94'})
  const g = wall(0, z + d / 2 + 0.016, 0, h)
  for (let i = 0; i < 7; i++) {
    lukowe(s, g, -0.39 + i * 0.13, 0.015, 0.06, 0.06, c, random, 0)
    s.add(
      wycinanka(
        [
          [-0.04, 0],
          [0.04, 0],
          [0.028, 0.05],
          [0.036, 0.09],
          [0, 0.15],
          [-0.036, 0.09],
          [-0.028, 0.05]
        ],
        0.035,
        kam
      ),
      -0.39 + i * 0.13,
      h + 0.155,
      z + d / 2 - 0.01
    )
  }
  // Smok na dachu
  const s2 = czesc({gloss: 0.25})
  elipsy(
    s2,
    [
      [0, 0, 0, 0.16, 0.13],
      [0.1, 0, 0, 0.18, 0.15],
      [0.22, 0.02, 0, 0.14, 0.11],
      [0.32, 0.05, 0, 0.08, 0.075]
    ],
    [smok, smok, shade(smok, 1.08)],
    10
  )
  s2.box(0.1, 0.02, 0, 0.09, 0.22, 0.13, '#e8d890', {taper: 0.7})
  s2.tube(
    [
      [0.04, 0.26, 0],
      [0.07, 0.42, 0],
      [0.13, 0.5, 0]
    ],
    0.075,
    smok,
    {sides: 8, r2: 0.055}
  )
  s2.ico(0.17, 0.53, 0, 0.09, smok, {detail: 1, squash: 0.85})
    .box(0.27, 0.485, 0, 0.13, 0.05, 0.1, smok, {bottom: true})
    .box(0.26, 0.455, 0, 0.1, 0.025, 0.08, shade(smok, 0.8), {bottom: true})
  for (const m of [-1, 1]) {
    s2.ico(0.2, 0.6, m * 0.05, 0.03, '#ffffff').box(0.222, 0.592, m * 0.055, 0.014, 0.022, 0.014, '#23242b')
    s2.add(
      turned(new Shape().look({season: 'odsniezany'}).cylinder(0, 0, 0, 0.02, 0.1, '#e8d890', {sides: 5, r2: 0}), 0, 0, 0.7),
      0.13,
      0.58,
      m * 0.05
    )
    // Skrzydło
    const sk = (x: number, y: number, k: number): Vec => [x, y, m * k]
    s2.tri(sk(0, 0.3, 0.06), sk(-0.22, 0.52, 0.3), sk(-0.2, 0.26, 0.2), shade(smok, 0.85)).tri(
      sk(-0.22, 0.52, 0.3),
      sk(0, 0.3, 0.06),
      sk(-0.2, 0.26, 0.2),
      shade(smok, 0.85)
    )
    s2.ico(0.1, 0.02, m * 0.12, 0.05, shade(smok, 0.9), {squash: 0.6})
  }
  s2.tube(
    [
      [-0.12, 0.05, 0],
      [-0.26, 0.05, 0.05],
      [-0.33, 0.1, 0.0],
      [-0.36, 0.18, -0.02]
    ],
    0.055,
    smok,
    {sides: 6, r2: 0.01}
  )
  for (const [x, y] of [
    [-0.1, 0.24],
    [-0.03, 0.34],
    [0.03, 0.47],
    [-0.17, 0.13]
  ] as const)
    s2.add(turned(new Shape().look({season: 'odsniezany'}).box(0, 0, 0, 0.055, 0.07, 0.016, '#e8a02a', {taper: 0.1}), 0, 0, 0.5), x, y, 0)
  plomien(s2, 0.38, 0.45, 0, 0.055)
  s2.as({neon: 1, season: 'czysty'}, q =>
    q.add(turned(new Shape().look({neon: 1}).cylinder(0, 0, 0, 0.05, 0.14, '#ff9a3a', {sides: 6, r2: 0.01}), 0, 0, -PI / 2), 0.34, 0.5, 0)
  )
  s.add(s2, -0.08, h + 0.02, z, -0.75)
  // Wózek z obwarzankami, gołębie i hejnalista po godzinach
  s.box(0.1, 0.06, 0.34, 0.2, 0.12, 0.11, '#2f6fa8', {bottom: true})
  s.as({season: 'czysty', gloss: 0.7}, q => q.box(0.1, 0.18, 0.34, 0.18, 0.09, 0.1, '#d8ecf2'))
  s.barrel(0.1, 0.05, 0.4, 0.05, 0.014, '#33343c', {along: 'z', sides: 8})
  const obw = new Shape()
  for (let i = 0; i < 3; i++) obwarzanek(obw, -0.05 + i * 0.05, 0.31, 0.02, 0.026, 0.009, () => '#c9853a', 7, 4)
  s.add(obw, 0.1, 0, 0.34)
  figure(s, 0.27, 0.35, 0.33, '#f7f3ea', {hair: '#cfd0cc'})
  for (let i = 0; i < 2; i++) {
    const [x, k] = [-0.38 + ((i * 5) % 7) * 0.055, 0.28 + ((i * 3) % 4) * 0.05]
    s.box(x, 0.012, k, 0.035, 0.024, 0.02, '#8f9aa5').box(x + 0.02, 0.03, k, 0.014, 0.018, 0.014, '#5f7a8a')
  }
  figure(s, -0.12, 0.4, 0.33, '#d8453a', {hair: '#33343c'})
  return void shine(s, 0.05, 0.3, 0.9, '#ffd090', 0.9)
})

/** Wrocław: barokowy szczyt i krasnale, które ciągną coś na linie */
export const kamwroclawska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#b8ae9e')
  const [c, e] = nth(
    [
      ['#e8a83f', '#3f6f9a'],
      ['#d87a8a', '#4f7a5a'],
      ['#6fa8b0', '#c9563a']
    ] as const,
    v
  )
  const biel = '#f7eedb'
  const [z, d, w] = [-0.13, 0.66, 0.84]
  const {f, h} = korpus(s, random, {
    x: 0,
    w,
    z,
    d,
    n: 4,
    mur: c,
    detal: biel,
    okno: {frame: biel, bars: [1, 1], brow: e, lit: 0.8},
    osie: 4,
    szyba: 0.11,
    wys: 0.24
  })
  for (const x of [-0.4, 0, 0.4]) slab(s, f, x, 0.55, 0.04, h - 0.58, 0.02, biel, {bottom: false})
  shopfront(s, f, -0.13, 0, 0.5, 0.4, e, {goods: ['#f0bf2a', '#d8453a', '#f7f3ea', '#6fa53c']})
  sign(s, f, 'ŻAREŁKO', -0.13, 0.46, 0.055, e, biel, {neon: 0.8, wide: 0.54, deep: 0.02})
  door(s, f, 0.29, '#6b3f22', {wide: 0.18, h: 0.38, frame: biel, step: false, lamp: true})
  // Dwuspadowy z falistym szczytem i sterczynami
  slab(s, f, 0, h - 0.03, w + 0.05, 0.05, 0.06, biel)
  const pol: [number, number][] = [
    [0.42, 0],
    [0.43, 0.08],
    [0.35, 0.12],
    [0.3, 0.2],
    [0.31, 0.3],
    [0.22, 0.33],
    [0.17, 0.42],
    [0.175, 0.52],
    [0.09, 0.55],
    [0.06, 0.64],
    [0, 0.67]
  ]
  szczyt(s, 0, h, z + d / 2 - 0.02, pol, c, biel)
  const g = wall(0, z + d / 2 + 0.006, 0, h)
  panes(s, g, [-0.14, 0.14], [0.07], 0.1, 0.17, random, {frame: biel, bars: [1, 1], lit: 0.9})
  krag(s, g, 0, 0.41, 0.06, biel, 0.002, 0, 10)
  s.as({season: 'czysty'}, q => krag(q, g, 0, 0.41, 0.042, '#8fb8c8', 0.007, 1, 10))
  slab(s, g, 0, 0.29, 0.62, 0.025, 0.02, biel)
  for (const [x, y] of [
    [-0.4, 0.1],
    [0.4, 0.1],
    [-0.27, 0.32],
    [0.27, 0.32],
    [0, 0.67]
  ] as const)
    s.box(x, h + y, z + d / 2 - 0.02, 0.035, 0.05, 0.035, biel).ico(x, h + y + 0.07, z + d / 2 - 0.02, 0.026, '#f3bb34')
  gableRoof(s, 0, h, z, w - 0.02, 0.56, d - 0.05, '#b8563a', {along: 'z', eave: 0.02, verge: 0, wall: shade(c, 0.9)})
  // Krasnale: jeden wspina się po linie, dwa pchają kulę, trzeci śpi na daszku
  const krasnal = (x: number, y: number, pz: number, t: number, k: number, kolor: string): void => {
    const q = new Shape().look({gloss: 0.5, season: 'odsniezany'})
    q.box(-0.02, 0, 0, 0.03, 0.05, 0.04, '#7a5a34')
      .box(0.02, 0, 0, 0.03, 0.05, 0.04, '#7a5a34')
      .box(0, 0.045, 0, 0.08, 0.075, 0.06, kolor, {taper: 0.8, bottom: true})
    q.ico(0, 0.15, 0, 0.034, '#e0b080', {detail: 1})
      .box(0, 0.095, 0.022, 0.05, 0.05, 0.03, '#f2eee4', {taper: 1.2, bottom: true})
      .cylinder(0, 0.165, -0.004, 0.042, 0.1, '#d8342a', {sides: 7, r2: 0})
    s.add(q, x, y, pz, t, k)
  }
  s.tube(
    [
      [0.12, h - 0.02, z + d / 2 + 0.07],
      [0.12, 0.5, z + d / 2 + 0.07]
    ],
    0.006,
    '#c9a86a',
    {sides: 3}
  )
  krasnal(0.12, 1.12, z + d / 2 + 0.085, PI, 1, e)
  krasnal(0.12, 0.66, z + d / 2 + 0.085, PI, 1, '#6fa53c')
  krasnal(-0.36, 0.0, 0.33, 0.9, 1.15, e)
  krasnal(-0.3, 0.0, 0.42, 1.2, 1.15, '#8c6bb8')
  s.as({season: 'odsniezany'}, q => q.ico(-0.17, 0.1, 0.38, 0.1, '#b0a89c', {detail: 1}))
  krasnal(0.42, 0.0, 0.42, -0.5, 1.1, '#f0bf2a')
  figure(s, 0.12, 0.36, 0.33, '#5a6070', {hair: '#c98a3f'})
  s.as({season: 'czysty', neon: 0.4}, q => q.box(0.15, 0.18, 0.43, 0.03, 0.045, 0.01, '#8ad0ff', {bottom: true}))
  return void shine(s, 0, 0.3, 0.9, '#ffd090', 0.9)
})

/** Lizbona: kafelki, żółty tramwaj i pranie nad głową */
export const kamlizbonska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.14, '#d8d2c2')
  const [a, b] = nth(
    [
      ['#3f78b0', '#f2f0e6'],
      ['#4f9a84', '#f4f0dc'],
      ['#d8a83a', '#f6f0e2']
    ] as const,
    v
  )
  const [z, d, w] = [-0.18, 0.56, 0.86]
  const {f, h} = korpus(s, random, {
    x: 0,
    w,
    z,
    d,
    n: 4,
    mur: b,
    detal: '#e8e0cc',
    okno: {frame: '#4f7a5a', bars: [1, 1]},
    osie: 0,
    szyba: 0.12
  })
  // Azulejos: kwadraty na ukos przez całą elewację
  for (let r = 0; r < 12; r++)
    for (let i = 0; i < 9; i++) {
      const [x, y] = [-0.385 + i * 0.096, 0.6 + r * 0.103]
      const k = 0.036
      if ((i + r) % 2 === 0) s.quad(on(f, x, y - k, 0.004), on(f, x + k, y, 0.004), on(f, x, y + k, 0.004), on(f, x - k, y, 0.004), a)
      else plate(s, f, x, y - 0.013, 0.026, 0.026, shade(a, 1.35), 0.004)
    }
  for (let r = 0; r < 3; r++)
    for (const x of [-0.28, 0, 0.28]) {
      const y = 0.6 + r * P
      plate(s, f, x, y, 0.18, 0.32, '#f7f3ea', 0.008)
      pane(s, f, x, y + 0.02, 0.13, 0.27, random, {frame: '#4f7a5a', bars: [1, 2], lit: 0.8})
      if (r < 2) balcony(s, f, x, y, 0.2, '#33343c', {deep: 0.07, h: 0.1})
    }
  shopfront(s, f, -0.13, 0, 0.5, 0.4, '#4f7a5a', {goods: ['#f0c06a', '#d89a4a', '#f0c06a', '#c9574b']})
  door(s, f, 0.3, '#a8342e', {wide: 0.17, h: 0.38, frame: '#e8e0cc', step: false})
  slab(s, f, 0, h - 0.03, w + 0.05, 0.05, 0.06, '#f7f3ea')
  hipRoof(s, 0, h, z, w, 0.3, d, '#c9663f', 0.4, 0.06)
  dormer(s, 0, h + 0.05, z + d / 2 - 0.06, 0.2, 0.17, 0.24, b, '#c9663f', random)
  chimney(s, 0.28, h + 0.08, z - 0.05, 0.26, b)
  sznur(s, [-0.42, 1.36, 0.16], [0.42, 1.36, 0.16], v + 1, 7)
  // Żółty tramwaj wciśnięty pod same drzwi
  s.as({season: 'odsniezany'}, q => q.box(0, 0.0, 0.33, 0.99, 0.008, 0.012, '#8f8a80').box(0, 0.0, 0.43, 0.99, 0.008, 0.012, '#8f8a80'))
  const t = new Shape().look({season: 'odsniezany', gloss: 0.35})
  for (const x of [-0.11, 0.11]) for (const m of [-0.05, 0.05]) t.barrel(x, 0.03, m, 0.03, 0.02, '#33343c', {along: 'z', sides: 7})
  t.box(0, 0.05, 0, 0.44, 0.13, 0.19, '#f0b41c', {bottom: true})
    .box(0, 0.18, 0, 0.42, 0.11, 0.18, '#f7f0dc')
    .box(0, 0.29, 0, 0.46, 0.03, 0.21, '#e8e0cc', {bottom: true})
    .box(0, 0.32, 0, 0.3, 0.025, 0.12, '#f0b41c')
  t.look({season: 'czysty', gloss: 0.8})
  for (let i = 0; i < 4; i++)
    for (const m of [0, PI]) plate(t, wall(0, m ? -0.09 : 0.09, m), -0.15 + i * 0.1, 0.195, 0.075, 0.08, '#6f9fb8', 0.004, 1)
  for (const m of [-1, 1]) plate(t, wall(m * 0.21, 0, (m * PI) / 2), 0, 0.195, 0.13, 0.08, '#6f9fb8', 0.004, 1)
  neon(t, q => {
    letters(q, wall(0.222, 0, PI / 2), '28', 0, 0.255, 0.03, '#23242b', {out: 0.02})
    for (const m of [-0.05, 0.05]) q.box(0.225, 0.09, m, 0.012, 0.026, 0.026, '#fff3c8', {bottom: true})
  })
  t.look({season: 'odsniezany'})
  t.tube(
    [
      [-0.05, 0.34, 0],
      [0.12, 0.5, 0]
    ],
    0.007,
    '#33343c',
    {sides: 3}
  )
  s.add(t, -0.17, 0, 0.38)
  figure(s, 0.2, 0.26, 0.33, '#23242b', {hair: '#23242b'})
  figure(s, 0.38, 0.38, 0.33, '#e8875a', {hair: '#5a3f2c'})
  return void shine(s, 0, 0.24, 0.9, '#ffd8a0', 0.8)
})

/** Hawana: arkady, łuszcząca się farba i auto starsze od rewolucji */
export const kamhawanska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#b8b0a2')
  const [c, e, auto] = nth(
    [
      ['#5fb8b0', '#f4e8cc', '#ef7f9a'],
      ['#f0a88a', '#f7efdc', '#5fb0c0'],
      ['#f0d06a', '#fbf2dc', '#d8453a']
    ] as const,
    v
  )
  const [z, d, w] = [-0.16, 0.6, 0.9]
  const h = 4 * P + 0.14
  shell(s, 0, 0.5, z, w, h - 0.5, d, c, shade(c, 0.93))
  shell(s, 0, 0, z - 0.1, w, 0.52, d - 0.2, shade(c, 0.9))
  const f = wallOf(0, z, w, d, 0)
  // Arkada na kolumnach
  for (const x of [-0.42, -0.21, 0, 0.21, 0.42])
    s.cylinder(x, 0, z + d / 2 - 0.03, 0.032, 0.42, e, {sides: 8}).box(x, 0.4, z + d / 2 - 0.03, 0.085, 0.03, 0.075, e, {bottom: true})
  s.box(0, 0.43, z + d / 2 - 0.03, w + 0.02, 0.09, 0.08, e, {bottom: true})
  s.quad([-w / 2, 0.5, z + d / 2 - 0.2], [w / 2, 0.5, z + d / 2 - 0.2], [w / 2, 0.5, z + d / 2], [-w / 2, 0.5, z + d / 2], shade(c, 0.6))
  const w2 = wall(0, z + d / 2 - 0.2, 0)
  door(s, w2, -0.11, '#3f6f5a', {wide: 0.17, h: 0.38, step: false})
  s.as({season: 'czysty'}, q => plate(q, w2, 0.2, 0.08, 0.3, 0.28, '#ffcf8a', 0.008, 1))
  sign(s, wall(0, z + d / 2 + 0.01, 0), 'RUMBA', 0.18, 0.475, 0.055, null, '#d8453a', {neon: 1})
  // Balkony i żaluzje do ziemi
  for (let r = 0; r < 3; r++) {
    const y = 0.56 + r * P
    for (const x of [-0.29, 0, 0.29]) {
      lukowe(s, f, x, y + 0.01, 0.13, 0.22, e, random, 0.8)
      for (const m of [-1, 1])
        slab(s, f, x + m * 0.095, y + 0.01, 0.045, 0.24, 0.016, nth(['#3f6f5a', '#5f7f9a', '#8a5a3a'], v), {bottom: false})
    }
    if (r === 1) balcony(s, f, 0, y, 0.84, '#33343c', {deep: 0.1, h: 0.11, stuff: 2})
    else for (const x of [-0.29, 0.29]) balcony(s, f, x, y, 0.24, '#33343c', {deep: 0.09, h: 0.11, stuff: r ? 1 : 0})
  }
  // Odpadająca farba
  for (const [x, y, wi, hi] of [
    [-0.4, 0.62, 0.06, 0.16],
    [0.15, 0.93, 0.07, 0.09],
    [0.41, 1.3, 0.06, 0.2],
    [-0.14, 1.66, 0.1, 0.07],
    [0.4, 0.66, 0.05, 0.1]
  ] as const)
    plate(s, f, x, y, wi, hi, '#b8a48c', 0.004)
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.14, 0.14], [0.6, 1.02, 1.44], 0.11, 0.22, random, {frame: e})
  panes(s, wallOf(0, z, w, d, 2), [-0.26, 0.26], [0.16, 0.6, 1.02, 1.44], 0.11, 0.22, random, {frame: e})
  slab(s, f, 0, h - 0.03, w + 0.04, 0.05, 0.05, e)
  flatRoof(s, 0, h, z, w, d, e, {h: 0.1, floor: '#b0a594'})
  s.add(
    wycinanka(
      [
        [-0.2, 0],
        [0.2, 0],
        [0.14, 0.12],
        [0.07, 0.14],
        [0, 0.22],
        [-0.07, 0.14],
        [-0.14, 0.12]
      ],
      0.05,
      c,
      e
    ),
    0,
    h + 0.09,
    z + d / 2 - 0.0
  )
  beka(s, -0.28, z - 0.1, 0.1, 0.22, '#5f8fae', h + 0.012)
  antenna(s, 0.3, h + 0.01, z - 0.12, 0.34)
  // Krążownik szos z płetwami
  const a = new Shape().look({season: 'odsniezany', gloss: 0.6})
  for (const x of [-0.16, 0.16])
    for (const m of [-0.09, 0.09]) a.barrel(x, 0.05, m, 0.05, 0.03, '#23242b', {along: 'z', sides: 8, cap: '#f7f5ee'})
  a.bevel(0, 0.045, 0, 0.56, 0.085, 0.21, auto, {r: 0.025, bottom: true})
    .box(-0.02, 0.13, 0, 0.24, 0.075, 0.18, '#f7f5ee', {taper: 0.8})
    .box(0, 0.075, 0, 0.566, 0.014, 0.216, '#e4e8ec')
  a.box(0.285, 0.055, 0, 0.012, 0.03, 0.17, '#c3ccd8', {bottom: true})
  for (const m of [-1, 1])
    a.tri([-0.27, 0.125, m * 0.09], [-0.12, 0.125, m * 0.09], [-0.28, 0.185, m * 0.095], shade(auto, 0.9)).tri(
      [-0.12, 0.125, m * 0.09],
      [-0.27, 0.125, m * 0.09],
      [-0.28, 0.185, m * 0.095],
      shade(auto, 0.9)
    )
  a.look({season: 'czysty', gloss: 0.9})
  a.box(-0.02, 0.135, 0, 0.225, 0.05, 0.183, '#6f9fb8', {taper: 0.88})
  s.add(a, -0.12, 0.005, 0.36, 0.06)
  figure(s, 0.34, 0.32, 0.33, '#f7f3ea', {hair: '#23242b'})
  s.add(
    turned(
      new Shape()
        .box(0, 0, 0, 0.12, 0.045, 0.02, '#b5652f', {bottom: true})
        .box(0.1, 0.012, 0, 0.12, 0.018, 0.014, '#5a3a26', {bottom: true}),
      0,
      0,
      0.35
    ),
    0.33,
    0.17,
    0.4
  )
  palma(s, 0.38, 0.36, 0.55, v)
  return void shine(s, 0.1, 0.24, 0.9, '#ffcf8a', 0.9)
})

/** Praga: hełm z cebulką, zegar z wędrującym słońcem i kufel na parapecie */
export const kampraska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.14, '#b0a696')
  const [c, e] = nth(
    [
      ['#f0cfa0', '#8a5a4a'],
      ['#b8d0b0', '#5a6a4a'],
      ['#e8b8b0', '#6a4a6a']
    ] as const,
    v
  )
  const biel = '#fbf3e2'
  const [x, w, z, d] = [-0.12, 0.66, -0.14, 0.62]
  const {f, h} = korpus(s, random, {
    x,
    w,
    z,
    d,
    n: 4,
    mur: c,
    detal: biel,
    okno: {frame: biel, bars: [1, 1], brow: biel, sill: biel, lit: 0.85},
    osie: 3,
    szyba: 0.11,
    wys: 0.24
  })
  // Zegar astronomiczny zamiast witryny
  const g = wall(x + 0.08, z + d / 2 + 0.03, 0)
  slab(s, f, 0.08, 0.06, 0.42, 0.44, 0.03, '#a89a84')
  krag(s, g, 0, 0.29, 0.17, '#d9a93c', 0.004, 0, 18)
  s.as({season: 'czysty', gloss: 0.4}, q => {
    krag(q, g, 0, 0.29, 0.15, '#2f5f9a', 0.008, 0, 18)
    krag(q, g, 0.02, 0.27, 0.09, '#c9743a', 0.011, 0, 14)
    krag(q, g, 0.025, 0.26, 0.055, '#23242b', 0.014, 0, 12)
  })
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * TAU
    plate(s, g, cos(t) * 0.16, 0.285 + sin(t) * 0.16, 0.012, 0.012, '#fff0b0', 0.012)
  }
  beam(s, on(g, 0, 0.29, 0.02), on(g, 0.09, 0.39, 0.02), 0.014, 0.008, '#ffe08a', {caps: true})
  beam(s, on(g, 0, 0.29, 0.02), on(g, -0.07, 0.2, 0.02), 0.014, 0.008, '#ffe08a', {caps: true})
  s.add(wycinanka(gwiazda(0.035, 8), 0.01, '#ffd24a'), x + 0.18, 0.4, z + d / 2 + 0.056)
  door(s, f, -0.24, '#5a3322', {wide: 0.15, h: 0.36, frame: biel, step: false, lamp: true})
  for (const m of [-0.18, 0.01, 0.2]) slab(s, f, m - 0.07 + 0.06, 0.57 + P * 2 + 0.28, 0.12, 0.05, 0.016, e)
  // Mansarda z łamanym dachem
  slab(s, f, 0, h - 0.03, w + 0.04, 0.05, 0.05, biel)
  const [W, D] = [w / 2 + 0.03, d / 2 + 0.03]
  const pie = (k: number, y: number): [Vec, Vec, Vec, Vec] => [
    [x - W * k, h + y, z + D * k],
    [x + W * k, h + y, z + D * k],
    [x + W * k, h + y, z - D * k],
    [x - W * k, h + y, z - D * k]
  ]
  const [r0, r1, r2] = [pie(1, 0), pie(0.8, 0.28), pie(0.12, 0.46)]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    s.quad(r0[i]!, r0[j]!, r1[j]!, r1[i]!, '#b8583a').quad(r1[i]!, r1[j]!, r2[j]!, r2[i]!, '#c8683f')
  }
  s.quad(...r2, '#c8683f')
  for (const m of [-0.17, 0.12]) dormer(s, x + m, h + 0.03, z + d / 2 + 0.01, 0.15, 0.16, 0.18, c, '#a84a34', random)
  // Narożna wieżyczka z cebulą
  const [tx, tz] = [0.29, z + d / 2 - 0.1]
  s.cylinder(tx, 0, tz, 0.165, h + 0.26, shade(c, 1.05), {sides: 12})
  for (const y of [0.51, h - 0.03, h + 0.24]) s.cylinder(tx, y, tz, 0.18, 0.04, biel, {sides: 12})
  for (let r = 0; r < 4; r++)
    for (const t of [-0.35, 0.5, 1.35])
      pane(s, okragla(tx, tz, 0.161, t), 0, 0.62 + r * P + (r === 3 ? 0.02 : 0), 0.08, r === 3 ? 0.16 : 0.24, random, {
        frame: biel,
        lit: 0.85
      })
  pane(s, okragla(tx, tz, 0.163, 0.1), 0, 0.14, 0.12, 0.24, random, {frame: biel, lit: 1})
  const zi = '#5f9a84'
  s.lathe(
    tx,
    h + 0.28,
    tz,
    [
      [0.19, 0],
      [0.17, 0.05],
      [0.12, 0.09],
      [0.165, 0.18],
      [0.16, 0.25],
      [0.08, 0.35],
      [0.04, 0.42],
      [0.055, 0.47],
      [0.02, 0.54],
      [0, 0.72]
    ],
    [zi, shade(zi, 0.9), zi, shade(zi, 1.08), zi, shade(zi, 1.08), zi, '#f3bb34', '#f3bb34'],
    12
  )
  // Kufle na stoliku i ktoś, kto udaje posąg
  table(s, -0.3, 0.36, T.biel)
  s.as({gloss: 0.6, season: 'czysty'}, q => {
    for (const m of [-0.03, 0.03]) q.cylinder(-0.3 + m, 0.11, 0.36, 0.018, 0.045, '#e8a52a', {sides: 6, top: '#fffaf0'})
  })
  figure(s, -0.42, 0.36, 0.27, '#6fa53c', {y: 0.05})
  s.box(0.1, 0, 0.4, 0.11, 0.09, 0.11, '#a89a84')
  figure(s, 0.1, 0.4, 0.33, '#c3b48a', {y: 0.09, head: '#c3b48a', hair: '#b0a078'})
  s.cylinder(0.24, 0, 0.44, 0.03, 0.03, '#23242b', {sides: 7, top: '#d9a93c'})
  figure(s, 0.4, 0.38, 0.33, '#d8453a', {hair: '#c98a3f'})
  return void shine(s, -0.05, 0.3, 0.9, '#ffd090', 0.9)
})

/** Wenecja: ostre łuki, słupy w paski i gondola pod oknem */
export const kamwenecka = odmiany(3, (s, v, random) => {
  const [c, e] = nth(
    [
      ['#d8845a', '#f4ecd8'],
      ['#e4c48a', '#faf2e0'],
      ['#c9707a', '#f7eadc']
    ] as const,
    v
  )
  // Kanał przed domem i skrawek nabrzeża
  s.as({gloss: 1, season: 'czysty'}, q => q.box(0, 0, 0.3, 0.99, 0.03, 0.39, '#3f9ab0', {top: '#4aa8bc'}))
  for (const [x, z] of [
    [-0.3, 0.24],
    [0.18, 0.44],
    [0.36, 0.2]
  ] as const)
    s.as({gloss: 1, season: 'czysty'}, q => q.box(x, 0.03, z, 0.13, 0.002, 0.012, '#a4dcea'))
  s.box(0, 0, -0.2, 0.99, 0.07, 0.6, '#c9bfae')
  const [z, d, w] = [-0.2, 0.56, 0.88]
  const {f, h} = korpus(s, random, {x: 0, w, z, d, n: 4, mur: c, detal: e, okno: {frame: e}, osie: 0, szyba: 0.11})
  // Ostrołukowe okna z koronką, środkowa loggia przez dwie osie
  const luk = (x: number, y: number, wi: number, hi: number): void => {
    const k = (q: Shape, m: number, kol: string, out: number, glow: number): Shape =>
      q
        .quad(
          on(f, x - wi / 2 - m, y - m, out),
          on(f, x + wi / 2 + m, y - m, out),
          on(f, x + wi / 2 + m, y + hi, out),
          on(f, x - wi / 2 - m, y + hi, out),
          kol,
          glow
        )
        .tri(on(f, x - wi / 2 - m, y + hi, out), on(f, x + wi / 2 + m, y + hi, out), on(f, x, y + hi + wi * 0.85 + m * 1.6, out), kol, glow)
    k(s, 0.018, e, 0.007, 0)
    s.as({season: 'czysty', gloss: 0.85}, q => k(q, 0, T.szyba, 0.012, random() < 0.8 ? 1 : 0))
    plate(s, f, x, y, 0.01, hi + wi * 0.5, e, 0.016)
    krag(s, f, x, y + hi + wi * 1.05, 0.02, e, 0.01, 0, 6)
  }
  for (let r = 0; r < 3; r++) {
    const y = 0.6 + r * P
    for (const x of [-0.33, 0.33]) luk(x, y, 0.1, 0.17)
    for (const x of [-0.135, 0, 0.135]) luk(x, y, 0.09, 0.19)
    if (r < 2) balcony(s, f, 0, y - 0.01, 0.46, e, {deep: 0.08, h: 0.09, stuff: r ? 1 : 0})
    slab(s, f, 0, y + P - 0.08, w, 0.022, 0.016, e)
  }
  // Wrota na wodę i drzwi z pomostem
  lukowe(s, f, -0.2, 0.03, 0.22, 0.28, e, random, 0.4)
  for (let i = 0; i < 4; i++) plate(s, f, -0.275 + i * 0.05, 0.03, 0.01, 0.36, '#33343c', 0.02)
  door(s, f, 0.2, '#3f5a4a', {wide: 0.17, h: 0.36, y: 0.07, frame: e, step: false, lamp: true})
  slab(s, f, 0.2, 0.0, 0.3, 0.07, 0.1, '#c9bfae')
  slab(s, f, 0, h - 0.02, w + 0.04, 0.05, 0.05, e)
  hipRoof(s, 0, h + 0.02, z, w, 0.22, d, '#b8603f', 0.36, 0.06)
  for (let i = 0; i < 9; i++)
    s.add(
      wycinanka(
        [
          [-0.035, 0],
          [0.035, 0],
          [0.02, 0.04],
          [0, 0.1],
          [-0.02, 0.04]
        ],
        0.03,
        e
      ),
      -0.4 + i * 0.1,
      h + 0.02,
      z + d / 2 + 0.05
    )
  // Komin jak kielich
  s.box(0.26, h + 0.1, z - 0.05, 0.08, 0.26, 0.08, c).cylinder(0.26, h + 0.34, z - 0.05, 0.05, 0.12, c, {sides: 8, r2: 0.1})
  smuzka(s, 0.26, h + 0.48, z - 0.05, 0.18, '#f2efe8', 0.018)
  // Pale w paski
  for (const [i, [x, k]] of (
    [
      [-0.42, 0.18],
      [0.0, 0.2],
      [0.42, 0.24]
    ] as const
  ).entries())
    for (let r = 0; r < 6; r++)
      s.cylinder(x, r * 0.075, k, 0.018, 0.075, (r + i) % 2 ? '#f7f3ea' : nth(['#2f5f9a', '#c9342e', '#2f5f9a'], v), {sides: 6})
  // Gondola z gondolierem
  const g = new Shape().look({season: 'odsniezany', gloss: 0.6})
  const kad: [number, number, number][] = [
    [-0.36, 0.17, 0.004],
    [-0.27, 0.07, 0.035],
    [-0.12, 0.045, 0.062],
    [0.08, 0.045, 0.062],
    [0.24, 0.07, 0.035],
    [0.34, 0.2, 0.004]
  ]
  for (let i = 0; i < 5; i++) {
    const [p, q] = [kad[i]!, kad[i + 1]!]
    for (const m of [1, -1]) {
      const [u, t] = m > 0 ? [p, q] : [q, p]
      g.quad(
        [u[0], u[1] - 0.05, m * u[2] * 0.4],
        [t[0], t[1] - 0.05, m * t[2] * 0.4],
        [t[0], t[1] + 0.02, m * t[2]],
        [u[0], u[1] + 0.02, m * u[2]],
        '#23242b'
      )
    }
    g.quad([p[0], p[1] + 0.004, p[2]], [q[0], q[1] + 0.004, q[2]], [q[0], q[1] + 0.004, -q[2]], [p[0], p[1] + 0.004, -p[2]], '#4a3322')
  }
  g.box(0.35, 0.18, 0, 0.012, 0.1, 0.02, '#d9a93c')
    .box(0.36, 0.25, 0, 0.04, 0.012, 0.02, '#d9a93c')
    .box(0, 0.05, 0, 0.09, 0.05, 0.08, '#b8243a')
    .box(-0.045, 0.09, 0, 0.014, 0.05, 0.08, '#b8243a')
  figure(g, -0.2, 0, 0.32, '#f7f5ee', {y: 0.06, hair: '#e8d08a'})
  g.box(-0.2, 0.2, 0, 0.09, 0.014, 0.06, '#c9342e', {bottom: true}).box(-0.2, 0.235, 0, 0.09, 0.014, 0.06, '#c9342e', {bottom: true})
  stick(g, [-0.24, 0.32, 0.05], [-0.1, -0.02, 0.14], 0.008, T.drewnoJ)
  figure(g, 0.0, 0.02, 0.24, '#ef8fa6', {y: 0.04, hair: '#5a3f2c'})
  s.add(g, 0.02, 0.03, 0.36, 0.08)
  return void shine(s, 0, 0.2, 0.9, '#ffcf90', 0.9)
})
