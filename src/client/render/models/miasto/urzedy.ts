import {Shape, shade} from '../../kit.ts'
import {variants} from '../tools.ts'
import {
  antenna,
  bays,
  bench,
  bush,
  canopy,
  clockFace,
  clutter,
  door,
  fence,
  fenced,
  figure,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  helipad,
  hipRoof,
  lawn,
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
  solar,
  spin,
  spire,
  spread,
  T,
  tree,
  wall,
  wallOf
} from './klocki.ts'

// Urzędy, zdrowie, wiara i nauka. Front na +Z.

const jasne: Pane = {frame: T.biel, sill: T.biel, bars: [1, 1]}

/** Złoty krzyż na szczycie wieży */
const cross = (s: Shape, x: number, y: number, z: number, h: number): Shape =>
  s.box(x, y, z, 0.022, h, 0.022, '#d9b24a').box(x, y + h * 0.58, z, h * 0.5, 0.022, 0.022, '#d9b24a', {bottom: true})

/** Samochód wzywany na sygnale stoi z zapalonym kogutem */
function beacon(s: Shape, x: number, y: number, z: number, colors: readonly [string, string] = ['#4a8aff', '#4a8aff']): void {
  neon(s, q => q.box(x, y, z - 0.03, 0.035, 0.03, 0.04, colors[0]).box(x, y, z + 0.03, 0.035, 0.03, 0.04, colors[1]))
}

/** Ratusz: attyka, wieża z zegarem i hejnał grany z kasety */
export const ratusz = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, trim, roof] = nth(
    [
      ['#e6c98f', '#f7efdc', '#c65f3b'],
      ['#c9776a', '#f4e6d6', '#4f7a68'],
      ['#e9e0cc', '#c9a45a', '#8b95a1']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.99, 1.99, 0.22, '#c9bfa8', 0)
  const [z, w, d, h] = [-0.34, 1.7, 0.94, 1.3]
  s.box(0, 0, z, w + 0.05, 0.1, d + 0.05, '#a39a88')
  shell(s, 0, 0.1, z, w, h, d, paint)
  const top = 0.1 + h
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.1)
    const long = k % 2 ? d : w
    const xs = k % 2 ? [-0.28, 0, 0.28] : k === 0 ? [-0.7, -0.46, 0.46, 0.7] : [-0.66, -0.33, 0, 0.33, 0.66]
    for (const a of xs) {
      // Arkady na parterze, wysokie okna na piętrze
      s.as({season: 'czysty'}, g => plate(g, q, a, 0, 0.17, 0.36, '#4a3a30', 0.006, 0.35))
      plate(s, q, a, 0.36, 0.13, 0.05, '#4a3a30', 0.006)
      slab(s, q, a - 0.115, 0, 0.05, 0.42, 0.03, trim, {bottom: false})
      slab(s, q, a + 0.115, 0, 0.05, 0.42, 0.03, trim, {bottom: false})
      pane(s, q, a, 0.62, 0.13, 0.36, random, {...jasne, brow: trim, bars: [1, 2]})
    }
    slab(s, q, 0, 0.47, long, 0.04, 0.045, trim)
    slab(s, q, 0, h - 0.08, long, 0.05, 0.05, trim)
    // Attyka: grzywka z wolutami
    slab(s, q, 0, h - 0.03, long + 0.02, 0.13, 0.03, paint, {bottom: false})
    const n = Math.round(long / 0.17)
    for (let i = 0; i < n; i++) {
      const [x, y, p] = on(q, ((i + 0.5) / n - 0.5) * long, h + 0.1, 0.005)
      s.box(x, y, p, 0.09, 0.11, 0.09, trim, {taper: 0.4})
      if (i % 2 === 0) s.ico(x, y + 0.13, p, 0.028, '#d9b24a')
    }
  }
  hipRoof(s, 0, top, z, w - 0.14, 0.34, d - 0.14, roof, 0.9, 0)
  for (const x of [-0.6, 0.6]) s.box(x, top + 0.1, z - 0.2, 0.1, 0.32, 0.09, '#a8674f', {top: T.czern})
  // Wieża z zegarem na cztery strony; każda pokazuje inny czas
  const [tz, tw] = [z + d / 2 - 0.1, 0.44]
  shell(s, 0, 0.1, tz, tw, 2.5, tw, shade(paint, 1.05))
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, tz, tw, tw, k, 0.1)
    for (const m of [-1, 1]) slab(s, q, m * (tw / 2 - 0.035), 0, 0.07, 2.5, 0.018, trim, {bottom: false})
    for (const y of [1.36, 1.98, 2.48]) slab(s, q, 0, y, tw + 0.05, 0.05, 0.05, trim)
    clockFace(s, q, 0, 2.24, 0.14, '#5a4a34')
    if (k === 0) pane(s, q, 0, 0.62, 0.17, 0.4, random, {...jasne, brow: trim, bars: [1, 2]})
    pane(s, q, 0, 1.54, 0.13, 0.32, random, {...jasne, bars: [1, 2]})
  }
  s.box(0, 2.63, tz, 0.36, 0.26, 0.36, trim, {top: roof})
  for (const k of [0, 1, 2, 3] as const)
    s.as({season: 'czysty'}, g => plate(g, wallOf(0, tz, 0.36, 0.36, k, 2.63), 0, 0.04, 0.17, 0.18, '#4a3a30', 0.004, 0.8))
  s.lathe(
    0,
    2.89,
    tz,
    [
      [0.27, 0],
      [0.24, 0.1],
      [0.1, 0.24],
      [0.07, 0.34],
      [0.1, 0.38],
      [0, 0.74]
    ],
    [roof, shade(roof, 1.1), shade(roof, 1.15), trim, roof],
    8,
    Math.PI / 8
  )
  s.box(0, 3.6, tz, 0.03, 0.1, 0.03, '#d9b24a')
  // Schody i czerwony dywan z okazji niczego
  for (let i = 0; i < 3; i++) s.box(0, 0, tz + tw / 2 + 0.05 + (2 - i) * 0.06, 0.52, 0.035 + i * 0.033, 0.1, '#b5ab98')
  door(s, wallOf(0, tz, tw, tw, 0, 0.1), 0, '#5a3a26', {wide: 0.2, h: 0.4, step: false, frame: trim})
  patch(s, 0, 0.62, 0.17, 0.72, '#b5342a', 1)
  for (const x of [-0.34, 0.34]) flagpole(s, x, 0.4, 0.95, 0, x < 0 ? [T.biel, T.czerwien] : ['#f0bf2a', '#2f78b0'])
  // Fontanna, bo ratusz bez fontanny to tylko urząd
  s.cylinder(-0.62, 0, 0.62, 0.23, 0.08, trim, {sides: 8})
  s.as({gloss: 0.9, season: 'czysty'}, q =>
    q.cylinder(-0.62, 0.075, 0.62, 0.19, 0.012, T.woda, {sides: 8}).lathe(
      -0.62,
      0.2,
      0.62,
      [
        [0.012, 0],
        [0.035, 0.1],
        [0, 0.15]
      ],
      '#d9eef4',
      6
    )
  )
  s.cylinder(-0.62, 0.08, 0.62, 0.04, 0.13, trim, {sides: 6, r2: 0.09})
  for (const x of [0.52, 0.82]) {
    s.box(x, 0, 0.72, 0.18, 0.07, 0.18, '#a39a88', {top: T.ziemia})
    tree(s, x, 0.72, 0.6, Math.round(x * 9), 'kula', 0.05)
  }
  bench(s, 0.62, 0.48, 0)
  bench(s, -0.62, 0.92, 0)
  figure(s, 0.18, 0.72, 0.3, '#33363f')
  figure(s, 0.3, 0.76, 0.28, '#c9574b', {hair: '#c98a3f'})
  globe(s, -0.22, 0.9, 0.5)
  globe(s, 0.22, 0.9, 0.5)
  shine(shine(shine(s, 0, 0.75, 1.7, '#ffd9a0', 1.2), -0.7, 0.2, 1, '#ffc27a', 0.6), 0.7, 0.2, 1, '#ffc27a', 0.6)
  return s
})

/** Kościół: biały barokowy albo ceglany gotyk; dzwon słychać do Tczewa */
export const kosciol = variants(3, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99)
  patch(s, 0, 0.72, 0.36, 0.52, T.sciezka)
  if (v === 1) {
    const [brick, trim, roof] = ['#a5503a', '#d9c4a4', '#4f5a62']
    shell(s, 0.14, 0, -0.1, 1.4, 1.05, 0.62, brick)
    gableRoof(s, 0.14, 1.05, -0.1, 1.4, 0.78, 0.62, roof, {wall: brick, eave: 0.05, verge: 0.02})
    for (const m of [-1, 1]) {
      const q = wallOf(0.14, -0.1, 1.4, 0.62, m > 0 ? 0 : 2)
      for (let i = 0; i < 5; i++) {
        const a = -0.54 + i * 0.27
        s.box(0.14 + a + 0.135, 0, -0.1 + m * 0.36, 0.07, 0.86, 0.12, shade(brick, 0.92), {top: trim, taperZ: 0.6})
        glass(s, g => {
          plate(g, q, a, 0.24, 0.12, 0.42, '#5f7fa8', 0.01, 1)
          g.tri(on(q, a - 0.06, 0.66, 0.01), on(q, a + 0.06, 0.66, 0.01), on(q, a, 0.82, 0.01), '#c9574b', 1)
          plate(g, q, a, 0.36, 0.12, 0.09, '#e0b04a', 0.012, 1)
        })
      }
    }
    // Wieża od frontu (lewy bok działki), schodkowa
    shell(s, -0.66, 0, -0.1, 0.42, 1.9, 0.46, brick)
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(-0.66, -0.1, 0.42, 0.46, k)
      for (const y of [0.72, 1.24]) slab(s, q, 0, y, 0.46, 0.035, 0.025, trim)
      glass(s, g => {
        plate(g, q, 0, 1.36, 0.13, 0.28, '#3a4350', 0.01, 0.5)
        g.tri(on(q, -0.065, 1.64, 0.01), on(q, 0.065, 1.64, 0.01), on(q, 0, 1.76, 0.01), '#3a4350', 0.5)
      })
      clockFace(s, q, 0, 1.05, 0.08, trim)
      for (const a of [-0.14, 0, 0.14]) {
        const [x, y, p] = on(q, a, 1.9, -0.03)
        s.box(x, y, p, 0.09, a ? 0.13 : 0.22, 0.07, brick, {taper: 0.4, top: trim})
      }
    }
    s.lathe(
      -0.66,
      1.9,
      -0.1,
      [
        [0.24, 0],
        [0, 1.15]
      ],
      roof,
      4,
      Math.PI / 4
    )
    cross(s, -0.66, 3.0, -0.1, 0.26)
    cross(s, 0.84, 1.85, -0.1, 0.2)
    door(s, wall(-0.66, 0.131, 0), 0, '#5a3a26', {wide: 0.18, h: 0.4, frame: trim})
  } else {
    const [paint, trim, roof, dome] = v
      ? (['#f0d9a4', '#fbf5e6', '#b8613f', '#4f8a78'] as const)
      : (['#f2eee4', '#d9c08a', '#c65f3b', '#8b95a1'] as const)
    shell(s, 0, 0, -0.34, 0.72, 0.95, 1.1, paint)
    gableRoof(s, 0, 0.95, -0.34, 0.72, 0.5, 1.1, roof, {along: 'z', wall: paint, eave: 0.06, verge: 0.02})
    for (const k of [1, 3] as const) {
      const q = wallOf(0, -0.34, 0.72, 1.1, k)
      panes(s, q, [-0.36, -0.12, 0.12, 0.36], [0.3], 0.1, 0.4, random, {frame: trim, bars: [1, 3], lit: 1})
      slab(s, q, 0, 0.88, 1.1, 0.05, 0.03, trim)
    }
    // Fasada z dwiema wieżyczkami
    const f = wall(0, 0.27, 0)
    shell(s, 0, 0, 0.2, 0.98, 1.05, 0.14, paint)
    s.box(0, 1.05, 0.2, 1.02, 0.05, 0.18, trim, {bottom: true})
    for (const a of [-0.24, 0.24]) slab(s, f, a, 0, 0.06, 1.05, 0.03, trim, {bottom: false})
    shell(s, 0, 1.1, 0.2, 0.42, 0.24, 0.1, paint)
    s.tri([-0.21, 1.34, 0.25], [0.21, 1.34, 0.25], [0, 1.56, 0.25], paint).tri(
      [0.21, 1.34, 0.15],
      [-0.21, 1.34, 0.15],
      [0, 1.56, 0.15],
      paint
    )
    s.quad([0.23, 1.33, 0.27], [0.23, 1.33, 0.13], [0, 1.58, 0.13], [0, 1.58, 0.27], trim).quad(
      [-0.23, 1.33, 0.13],
      [-0.23, 1.33, 0.27],
      [0, 1.58, 0.27],
      [0, 1.58, 0.13],
      trim
    )
    glass(s, g => plate(g, f, 0, 0.62, 0.15, 0.24, '#5f7fa8', 0.01, 1))
    clockFace(s, wall(0, 0.251, 0), 0, 1.24, 0.075, trim)
    for (const x of [-0.38, 0.38]) {
      shell(s, x, 1.1, 0.2, 0.25, 0.46, 0.25, paint)
      for (const k of [0, 1, 2, 3] as const)
        s.as({season: 'czysty'}, g => plate(g, wallOf(x, 0.2, 0.25, 0.25, k, 1.1), 0, 0.1, 0.1, 0.24, '#4a3a30', 0.005, 0.5))
      s.box(x, 1.56, 0.2, 0.3, 0.04, 0.3, trim, {bottom: true})
      s.lathe(
        x,
        1.6,
        0.2,
        [
          [0.16, 0],
          [0.18, 0.09],
          [0.08, 0.24],
          [0.05, 0.32],
          [0.075, 0.37],
          [0, 0.6]
        ],
        [dome, shade(dome, 1.12), shade(dome, 1.2), trim, dome],
        8,
        Math.PI / 8
      )
      cross(s, x, 2.16, 0.2, 0.17)
    }
    cross(s, 0, 1.56, 0.2, 0.2)
    door(s, f, 0, '#5a3a26', {wide: 0.2, h: 0.42, frame: trim})
    // Kruchta i absyda
    s.cylinder(0, 0, -0.86, 0.12, 0.7, paint, {sides: 8}).lathe(
      0,
      0.7,
      -0.86,
      [
        [0.13, 0],
        [0, 0.2]
      ],
      roof,
      8
    )
  }
  // Cmentarzyk i stare lipy
  for (let i = 0; i < 6; i++) {
    const [x, z] = [0.5 + (i % 3) * 0.17, 0.52 + Math.floor(i / 3) * 0.24]
    s.box(x, 0, z, 0.075, 0.13, 0.03, nth(['#9a9790', '#b5b0a6', '#7f7d78'], i), {taper: 0.85})
    if (i % 2) neon(s, q => q.box(x + 0.02, 0.012, z + 0.045, 0.022, 0.035, 0.022, '#ff8a4a'), 0.6)
    flowers(s, x, z + 0.06, 0.08, 0.05, i)
  }
  tree(s, -0.66, 0.6, 1.05, 3)
  tree(s, 0.8, -0.72, 1, 6)
  if (v !== 1) tree(s, -0.72, -0.4, 0.9, 9)
  fenced(s, 0, 0, 1.94, 1.94, 'mur', '#c9bda6', [-0.18, 0.18], 0.15)
  bench(s, -0.3, 0.62, Math.PI / 2)
  figure(s, 0.1, 0.62, 0.28, '#2a2b33', {hair: '#cfd0cc'})
  return shine(shine(s, 0, 0.55, 1.3, '#ffd9a0', 0.8), 0.68, 0.65, 0.7, '#ff9a5a', 0.5)
})

/** Straż pożarna: trzy bramy, wóz gotowy, kot na drzewie już czeka */
export const straz = variants(2, (v, random) => {
  const s = new Shape()
  const wallC = v ? '#b5553f' : '#e6dfd0'
  const red = '#c9352a'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#a8a59d', 0)
  const [x, z, w, d, h] = [0.16, -0.36, 1.5, 0.94, 0.9]
  shell(s, x, 0, z, w, h, d, wallC)
  const f = wallOf(x, z, w, d, 0)
  for (const [i, a] of [-0.48, 0, 0.48].entries()) {
    slab(s, f, a, 0, 0.42, 0.56, 0.02, T.biel, {bottom: false})
    if (i === 1) s.as({season: 'czysty'}, q => plate(q, f, a, 0, 0.36, 0.5, '#33363f', 0.024, 0.5))
    else {
      slab(s, f, a, 0, 0.36, 0.5, 0.03, red, {bottom: false})
      for (let k = 1; k < 5; k++) plate(s, f, a, k * 0.1, 0.36, 0.008, shade(red, 0.7), 0.032)
      glass(s, q => plate(q, f, a, 0.33, 0.28, 0.06, T.szyba, 0.034, 1))
    }
    neon(s, q => slab(q, f, a, 0.6, 0.06, 0.03, 0.05, '#ff4a35'), 0.7)
  }
  slab(s, f, 0, 0.66, w, 0.2, 0.03, red)
  sign(s, wall(x, z + d / 2 + 0.03, 0), 'STRAŻ POŻARNA', 0, 0.76, 0.1, null, '#fff0d8', {neon: 0.9})
  flatRoof(s, x, h, z, w, d, T.biel, {h: 0.07})
  shell(s, x + 0.3, h, z - 0.12, 0.8, 0.42, 0.56, wallC)
  hipRoof(s, x + 0.3, h + 0.42, z - 0.12, 0.8, 0.2, 0.56, '#8f3f33', 0.3, 0.05)
  panes(s, wall(x + 0.3, z + 0.16, 0, h), [-0.24, 0, 0.24], [0.1], 0.14, 0.2, random, jasne)
  panes(s, wallOf(x, z, w, d, 1), [-0.25, 0.1], [0.2], 0.2, 0.26, random, jasne)
  panes(s, wallOf(x, z, w, d, 2), spread(5, w), [0.2], 0.18, 0.26, random, jasne)
  // Wieża do suszenia węży i podziwiania wschodów słońca
  const [tx, tz] = [-0.74, -0.52]
  shell(s, tx, 0, tz, 0.36, 2.2, 0.36, wallC)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(tx, tz, 0.36, 0.36, k)
    plate(s, q, 0, 1.96, 0.36, 0.12, red, 0.005)
    glass(s, g => plate(g, q, 0, 0.5, 0.08, 1.3, T.szyba, 0.008, 1))
    slab(s, q, 0, 2.18, 0.42, 0.04, 0.05, T.biel)
  }
  s.box(tx, 2.2, tz, 0.26, 0.2, 0.26, '#a9c8d2', {glow: 0.6})
  spire(s, tx, 2.4, tz, 0.25, 0.24, red, 4, null)
  s.lathe(
    tx,
    2.6,
    tz,
    [
      [0.02, 0],
      [0.06, 0.1],
      [0, 0.1]
    ],
    '#dfe3e6',
    7
  )
  for (const [i, c] of ['#e0b04a', '#c9574b', '#e0b04a'].entries())
    plate(s, wall(tx - 0.09 + i * 0.09, tz + 0.2, 0), 0, 0.9, 0.028, 1.02, c, 0.002)
  // Wóz bojowy wyjeżdża z drabiną
  const truck = new Shape()
  truck
    .box(-0.08, 0.09, 0, 0.62, 0.27, 0.27, red, {bottom: true, top: '#dfe3e6'})
    .box(0.34, 0.09, 0, 0.22, 0.29, 0.27, red, {bottom: true, taper: 0.94, top: T.biel})
  glass(truck, q =>
    plate(
      plate(
        plate(q, wall(0.446, 0, Math.PI / 2), 0, 0.21, 0.23, 0.12, T.szyba, 0.006),
        wall(0.34, 0.135, 0),
        0,
        0.22,
        0.14,
        0.1,
        T.szyba,
        0.004
      ),
      wall(0.34, -0.135, Math.PI),
      0,
      0.22,
      0.14,
      0.1,
      T.szyba,
      0.004
    )
  )
  for (const m of [1, -1]) {
    plate(truck, wall(-0.08, m * 0.135, m > 0 ? 0 : Math.PI), 0, 0.17, 0.6, 0.05, T.biel, 0.004)
    for (let i = 0; i < 3; i++) plate(truck, wall(-0.28 + i * 0.2, m * 0.135, m > 0 ? 0 : Math.PI), 0, 0.23, 0.16, 0.1, '#c9d0d6', 0.005)
    for (const px of [-0.26, 0.3]) truck.barrel(px, 0.07, m * 0.12, 0.07, 0.05, T.czern, {along: 'z'})
    truck.box(-0.12, 0.42, m * 0.06, 0.78, 0.022, 0.018, '#dfe3e6', {bottom: true})
  }
  for (let i = 0; i < 8; i++) truck.box(-0.46 + i * 0.1, 0.42, 0, 0.016, 0.016, 0.12, '#dfe3e6', {bottom: true})
  truck.box(-0.36, 0.36, 0, 0.14, 0.06, 0.16, T.stal)
  beacon(truck, 0.36, 0.38, 0)
  s.add(truck, x, 0.012, 0.42, -Math.PI / 2)
  patch(s, x, 0.55, 0.44, 0.84, '#7a7d86', 1)
  // Drzewo z kotem i drabina
  s.box(-0.72, 0, 0.6, 0.42, 0.05, 0.42, T.beton, {top: T.trawnik})
  tree(s, -0.72, 0.6, 0.95, 4, 'kula', 0.03)
  s.box(-0.64, 0.86, 0.72, 0.06, 0.06, 0.1, '#e59a4a').box(-0.64, 0.91, 0.78, 0.05, 0.05, 0.05, '#e59a4a')
  figure(s, -0.5, 0.86, 0.3, '#33363f', {hair: '#f0bf2a'})
  figure(s, 0.72, 0.5, 0.3, '#33363f', {hair: '#f0bf2a'})
  s.box(0.82, 0, 0.72, 0.055, 0.13, 0.055, red).box(0.82, 0.13, 0.72, 0.075, 0.03, 0.075, '#f0bf2a', {taper: 0.6})
  return shine(shine(s, x, 0.3, 1.8, '#ffb0a0', 1.1), -0.74, -0.2, 0.9, '#ffd9a0', 0.4)
})

/** Posterunek: pączki dyżurne, radiowóz i mandat za złe spojrzenie */
export const posterunek = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 0.99, 0.99, '#9a9ca3', 0)
  const blue = '#2458a0'
  const [z, w, d, h] = [-0.18, 0.84, 0.54, 0.98]
  shell(s, 0, 0, z, w, h, d, v ? '#dfe3e6' : '#e9e2d2')
  const f = wallOf(0, z, w, d, 0)
  for (const k of [0, 1, 2, 3] as const) plate(s, wallOf(0, z, w, d, k), 0, 0.45, k % 2 ? d : w, 0.13, blue, 0.005)
  sign(s, f, 'POSTERUNEK', 0, 0.515, 0.065, null, T.biel, {neon: 0.9})
  door(s, f, 0, blue, {h: 0.36, frame: T.biel, step: true})
  panes(s, f, [-0.28, 0.28], [0.13], 0.17, 0.2, random, {...jasne, bars: [3, 0]})
  panes(s, f, [-0.28, 0, 0.28], [0.68], 0.15, 0.19, random, jasne)
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, w, d, k), [-0.12, 0.12], [0.13, 0.68], 0.13, 0.19, random, {...jasne, bars: [2, 0]})
  flatRoof(s, 0, h, z, w, d, blue, {h: 0.06})
  antenna(s, -0.28, h + 0.01, z - 0.1, 0.5)
  neon(s, q => q.cylinder(0.02, h + 0.05, z + 0.1, 0.05, 0.08, '#4a8aff', {sides: 7}))
  // Pączek na dachu, uzasadniony potrzebami służby
  s.as({season: 'odsniezany'}, q => {
    q.lathe(
      0.26,
      h + 0.05,
      z,
      [
        [0.06, 0.04],
        [0.09, 0],
        [0.16, 0.01],
        [0.18, 0.05]
      ],
      '#d89a52',
      10
    )
    q.lathe(
      0.26,
      h + 0.05,
      z,
      [
        [0.18, 0.05],
        [0.155, 0.11],
        [0.1, 0.12],
        [0.06, 0.08],
        [0.06, 0.04]
      ],
      '#e98fa8',
      10
    )
    for (let i = 0; i < 8; i++)
      q.box(
        0.26 + Math.cos(i * 1.9) * 0.125,
        h + 0.165,
        z + Math.sin(i * 1.9) * 0.125,
        0.03,
        0.012,
        0.012,
        nth(['#f2eee4', '#f0bf2a', '#4a8aff'], i)
      )
  })
  s.box(-0.02, 0, 0.3, 0.02, 0.02, 0.02, T.czern)
  const car = new Shape()
  parked(car, 0, 0, 0, 9, 0.9, 0)
  for (const m of [1, -1]) plate(car, wall(0, m * 0.128, m > 0 ? 0 : Math.PI), 0, 0.08, 0.46, 0.04, blue, 0.008)
  beacon(car, -0.02, 0.232, 0, ['#4a8aff', '#ff4a35'])
  s.add(car, -0.18, 0.012, 0.32)
  // Funkcjonariusz z suszarką za krzakiem
  bush(s, 0.32, 0.4, 0.085, 3)
  figure(s, 0.42, 0.31, 0.29, blue, {hair: blue})
  s.box(0.35, 0.18, 0.33, 0.07, 0.03, 0.03, T.czern, {bottom: true})
  flagpole(s, -0.44, 0.44, 0.8)
  return shine(s, 0, 0.35, 1.3, '#a8c8ff', 1)
})

/** Szpital z lądowiskiem; na SOR-ze numerek 184, wywołują 12 */
export const szpital = variants(2, (v, random) => {
  const s = new Shape()
  const [paint, tint] = v ? (['#e9e2d2', '#5f9a8a'] as const) : (['#eceae2', '#3f86b5'] as const)
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#b9b5ab', 0)
  const win: Pane = {frame: T.biel, lit: 0.8}
  const block = (x: number, z: number, w: number, d: number, n: number): number => {
    const h = 0.5 + n * 0.42
    shell(s, x, 0, z, w, h, d, paint)
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(x, z, w, d, k)
      const long = k % 2 ? d : w
      const c = Math.round(long / 0.21)
      plate(s, q, 0, 0, long, 0.46, tint, 0.004)
      glass(s, g => plate(g, q, 0, 0.12, long - 0.1, 0.24, T.szyba, 0.01, 1))
      for (let i = 0; i <= c / 2; i++) plate(s, q, (i / (c / 2) - 0.5) * (long - 0.1), 0.12, 0.02, 0.24, T.biel, 0.014)
      for (let r = 0; r < n; r++) {
        const y = 0.5 + r * 0.42
        slab(s, q, 0, y - 0.02, long + 0.01, 0.035, 0.02, '#cfccc2')
        for (let i = 0; i < c; i++) {
          if ((i + r * 2) % 6 === 5) plate(s, q, ((i + 0.5) / c - 0.5) * long, y + 0.06, 0.15, 0.3, tint, 0.006)
          else pane(s, q, ((i + 0.5) / c - 0.5) * long, y + 0.1, 0.13, 0.21, random, win)
        }
      }
    }
    flatRoof(s, x, h, z, w, d, '#dcdacf', {h: 0.08})
    return h
  }
  const h1 = block(-0.45, -0.72, 1.9, 0.86, 5)
  const h2 = block(0.92, -0.42, 0.9, 1.46, 3)
  const h3 = block(-0.86, 0.32, 0.9, 1.12, 2)
  // Wielki krzyż i napis
  const f = wall(-0.45, -0.29, 0, h1 - 0.62)
  for (const [w, h, y] of [
    [0.44, 0.15, 0.145],
    [0.15, 0.44, 0]
  ] as const)
    neon(s, q => slab(q, f, -0.5, y, w, h, 0.03, '#e04a3e'), 0.8)
  sign(s, f, 'SZPITAL', 0.26, 0.22, 0.24, '#f7f7f4', '#2f78c0', {neon: 0.9, pad: 0.05})
  // Lądowisko i śmigłowiec z pilotem, który lata tylko po bułki
  helipad(s, 0.92, h2 + 0.012, -0.42, 0.38)
  const heli = new Shape()
  heli
    .bevel(0, 0.06, 0, 0.36, 0.19, 0.19, '#f0bf2a', {r: 0.05, bottom: true})
    .box(-0.32, 0.14, 0, 0.34, 0.05, 0.05, '#f0bf2a', {bottom: true})
    .box(-0.47, 0.15, 0, 0.06, 0.14, 0.02, T.czerwien)
  glass(heli, q => q.box(0.12, 0.12, 0, 0.15, 0.115, 0.195, T.szyba, {taper: 0.8}))
  heli.box(0, 0.25, 0, 0.12, 0.04, 0.1, T.czerwien).box(0, 0.28, 0, 0.02, 0.05, 0.02, T.czern)
  for (const m of [-0.09, 0.09])
    heli
      .box(0, 0.012, m, 0.34, 0.014, 0.018, T.stal, {bottom: true})
      .box(-0.08, 0.02, m, 0.014, 0.06, 0.014, T.stal)
      .box(0.08, 0.02, m, 0.014, 0.06, 0.014, T.stal)
  s.add(heli, 0.92, h2 + 0.066, -0.42, 0.6)
  const rotor = new Shape()
  for (const t of [0, Math.PI / 2]) rotor.add(new Shape().box(0, 0, 0, 0.72, 0.008, 0.035, '#4b505b', {bottom: true}), 0, 0, 0, t)
  spin(s, {shape: rotor, x: 0.92, y: h2 + 0.4, z: -0.42, axis: 'y', spins: 700})
  clutter(s, -0.45, h1 + 0.012, -0.72, 1.7, 0.7, random, 0.6)
  solar(s, -0.86, h3 + 0.012, 0.3, 0.7, 5)
  // SOR: podjazd, zadaszenie, karetki
  s.box(0.06, 0.46, 0.05, 0.66, 0.06, 0.56, '#c9352a', {bottom: true})
  for (const [x, z] of [
    [-0.22, 0.28],
    [0.34, 0.28]
  ] as const)
    s.box(x, 0, z, 0.035, 0.46, 0.035, T.biel)
  sign(s, wall(0.06, 0.331, 0), 'SOR', 0, 0.56, 0.13, null, '#ff5a45', {neon: 1})
  door(s, wall(0.06, -0.289, 0), 0, T.biel, {wide: 0.3, h: 0.38, step: false})
  patch(s, 0.3, 0.8, 2.2, 0.36, '#74767f', 1)
  patch(s, 0.06, 0.4, 0.5, 0.5, '#74767f', 1)
  for (const [x, z, t] of [
    [0.06, 0.1, -Math.PI / 2],
    [0.5, 0.78, 0]
  ] as const) {
    const amb = new Shape()
    parked(amb, 0, 0, 0, 4, 1, 0)
    for (const m of [1, -1]) plate(amb, wall(-0.06, m * 0.152, m > 0 ? 0 : Math.PI), 0, 0.1, 0.4, 0.05, '#f0bf2a', 0.006)
    beacon(amb, 0.14, 0.335, 0)
    s.add(amb, x, 0.018, z, t)
  }
  bays(s, 0.5, 1.22, 7, 0.23, 0.42, random, 0.7)
  // Ogród dla palaczy, którzy właśnie rzucają
  lawn(s, -0.86, 1.2, 1.1, 0.5)
  tree(s, -1.2, 1.18, 0.95, 3)
  tree(s, -0.55, 1.26, 0.8, 6)
  bench(s, -0.86, 1.08, 0)
  figure(s, -0.9, 1.1, 0.27, '#9fc4d4', {y: 0.05})
  for (const x of [-0.2, 1.36]) globe(s, x, 1.02, 0.5)
  return shine(shine(shine(s, 0.06, 0.4, 1.8, '#ffb8a8', 1.2), 0.9, 0.7, 1.6, '#dff0ff', 0.9), -0.86, 1.05, 1.3, '#dff0ff', 0.7)
})

export const przychodnia = variants(2, (v, random) => {
  const s = new Shape()
  const c = v ? '#5f9a8a' : '#7fa3c0'
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c2bdb1')
  const [z, w, d, h] = [-0.14, 0.86, 0.6, 0.96]
  shell(s, 0, 0, z, w, h, d, '#ece7da')
  const f = wallOf(0, z, w, d, 0)
  plate(s, f, 0, 0, w, 0.1, c, 0.004)
  sign(s, f, 'PRZYCHODNIA', 0, 0.52, 0.065, c, T.biel, {wide: w, deep: 0.03, pad: 0.025, neon: 0.8})
  door(s, f, 0.24, c, {h: 0.38, roof: c})
  panes(s, f, [-0.28, -0.03], [0.16], 0.18, 0.22, random, {...jasne, flowers: true})
  panes(s, f, [-0.28, 0, 0.28], [0.65], 0.15, 0.2, random, jasne)
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.14, 0.14], [0.16, 0.65], 0.13, 0.2, random, jasne)
  hipRoof(s, 0, h, z, w, 0.24, d, '#b8613f', 0.3, 0.05)
  neon(s, q => q.box(0, h + 0.2, z + 0.24, 0.07, 0.22, 0.05, '#e04a3e').box(0, h + 0.275, z + 0.24, 0.22, 0.07, 0.05, '#e04a3e'), 0.9)
  // Kolejka stoi od piątej, a rejestracja od siódmej
  for (let i = 0; i < 6; i++)
    figure(
      s,
      0.36 - i * 0.13,
      0.27 + (i % 2) * 0.03,
      0.26 + (i % 3) * 0.015,
      nth(['#8a4a7a', '#6f93b8', '#c9574b', '#a8874a', '#6a7f5a'], i + v),
      {hair: nth(['#cfd0cc', '#e2e2dc', '#5a3f2c'], i)}
    )
  bench(s, -0.3, 0.42, 0)
  bush(s, 0.42, 0.42, 0.06, 1)
  return shine(s, 0.1, 0.35, 1.2, '#dff0ff', 0.8)
})

/** Poczta: wielki list na dachu i awizo zamiast paczki */
export const poczta = variants(2, (v, random) => {
  const s = new Shape()
  const [paint, a] = v ? (['#d9b27c', '#8f3f33'] as const) : (['#c9574b', '#f0c23a'] as const)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c2bdb1')
  const [z, w, d, h] = [-0.13, 0.86, 0.6, 0.62]
  shell(s, 0, 0, z, w, h, d, paint)
  const f = wallOf(0, z, w, d, 0)
  door(s, f, 0, '#5a3a26', {h: 0.38, frame: T.biel, lamp: true})
  panes(s, f, [-0.28, 0.28], [0.13], 0.18, 0.24, random, {...jasne, brow: T.biel})
  sign(s, f, 'POCZTA', 0, 0.51, 0.08, a, v ? T.biel : '#8f2a20', {wide: 0.72, deep: 0.03, neon: 0.8})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.14, 0.14], [0.14], 0.14, 0.24, random, jasne)
  flatRoof(s, 0, h, z, w, d, T.biel, {h: 0.06})
  s.as({season: 'odsniezany'}, q => {
    const [y, k] = [h + 0.06, z]
    q.box(0, y, k, 0.62, 0.4, 0.08, '#f7f3ea', {bottom: true})
    for (const [q0, m] of [
      [wall(0, k + 0.04, 0, y), 1],
      [wall(0, k - 0.04, Math.PI, y), -1]
    ] as const) {
      q.tri(on(q0, -0.31, 0.4, 0.004), on(q0, 0, 0.17, 0.004), on(q0, 0.31, 0.4, 0.004), m > 0 ? '#e3dccb' : '#d9d2c1')
      for (const [a0, b0, a1, b1] of [
        [-0.31, 0.4, 0, 0.17],
        [0, 0.17, 0.31, 0.4],
        [-0.31, 0, -0.08, 0.23],
        [0.08, 0.23, 0.31, 0]
      ] as const)
        q.quad(
          on(q0, a0, b0 - 0.012, 0.007),
          on(q0, a1, b1 - 0.012, 0.007),
          on(q0, a1, b1 + 0.008, 0.007),
          on(q0, a0, b0 + 0.008, 0.007),
          '#b5a98f'
        )
      plate(q, q0, 0, 0.13, 0.08, 0.08, '#cf3a2e', 0.012)
    }
  })
  s.box(0.38, 0, 0.3, 0.09, 0.22, 0.08, T.czerwien, {top: shade(T.czerwien, 1.2)})
  plate(s, wall(0.38, 0.34, 0), 0, 0.15, 0.06, 0.012, T.czern, 0.003)
  // Kurier: był, dzwonił, nie zastał
  parked(s, -0.2, 0.37, Math.PI, 12, 0.78)
  figure(s, 0.2, 0.4, 0.28, '#2f78b0', {hair: '#f0c23a'})
  s.box(0.21, 0.13, 0.44, 0.09, 0.07, 0.07, '#c9a06a', {bottom: true})
  return shine(s, 0, 0.35, 1.2, '#ffd9a0', 0.8)
})

/** Biblioteka: stos książek na dachu, najgrubsza to instrukcja obsługi rozkładu jazdy */
export const biblioteka = variants(2, (v, random) => {
  const s = new Shape()
  const paint = v ? '#a5563f' : '#d8cbb0'
  lawn(s, 0, 0, 0.99, 0.99)
  patch(s, 0, 0.36, 0.3, 0.27, T.plyta)
  const [z, w, d, h] = [-0.13, 0.86, 0.6, 0.66]
  shell(s, 0, 0.06, z, w, h, d, paint)
  s.box(0, 0, z, w + 0.05, 0.07, d + 0.05, '#a39a88')
  const f = wallOf(0, z, w, d, 0, 0.06)
  for (const a of [-0.36, -0.14, 0.14, 0.36]) slab(s, f, a, 0, 0.05, h - 0.12, 0.045, T.biel, {bottom: false})
  slab(s, f, 0, h - 0.14, w + 0.02, 0.14, 0.06, T.biel)
  sign(s, wall(0, z + d / 2 + 0.06, 0), 'BIBLIOTEKA', 0, 0.06 + h - 0.07, 0.065, null, '#5a4030', {neon: 0.6})
  glass(s, q => plate(plate(q, f, -0.25, 0.08, 0.15, 0.38, '#86aebd', 0.01, 1), f, 0.25, 0.08, 0.15, 0.38, '#86aebd', 0.01, 1))
  door(s, f, 0, '#5a3a26', {wide: 0.17, h: 0.4, step: false})
  s.box(0, 0, z + d / 2 + 0.07, 0.34, 0.035, 0.1, '#b5ab98')
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k, 0.06), [-0.16, 0.04, 0.22], [0.12], 0.1, 0.32, random, jasne)
  flatRoof(s, 0, 0.06 + h, z, w, d, T.biel, {h: 0.05})
  let y = 0.08 + h
  for (const [i, [c, bw, bh, bd, t]] of (
    [
      ['#2f6f5a', 0.56, 0.13, 0.4, 0.1],
      ['#b5342a', 0.5, 0.1, 0.36, -0.14],
      ['#2458a0', 0.46, 0.15, 0.33, 0.2],
      ['#d8a02a', 0.38, 0.08, 0.28, -0.08]
    ] as const
  ).entries()) {
    const book = new Shape()
    book.box(0.012, 0.014, 0, bw - 0.03, bh - 0.028, bd - 0.03, '#f2ead6')
    book
      .box(0, 0, 0, bw, 0.014, bd, c, {bottom: true})
      .box(0, bh - 0.014, 0, bw, 0.014, bd, c, {bottom: true})
      .box(-bw / 2 + 0.008, 0, 0, 0.016, bh, bd, c)
    plate(book, wall(0, bd / 2, 0), 0, bh * 0.3, bw * 0.2, bh * 0.4, i % 2 ? '#e6d9bc' : '#d9ccae', -0.012)
    s.as({season: 'odsniezany'}, q => q.add(book, 0, y, z, t))
    y += bh
  }
  s.box(0.05, y, z, 0.12, 0.03, 0.02, T.czern).box(-0.05, y, z, 0.12, 0.03, 0.02, T.czern)
  bench(s, -0.32, 0.38, 0)
  figure(s, -0.3, 0.39, 0.25, '#6a7f5a', {y: 0.05})
  tree(s, 0.36, 0.36, 0.6, v + 3)
  return shine(s, 0, 0.32, 1.1, '#ffd9a0', 0.8)
})

/** Tysiąclatka: boisko, paprotka w oknie i dzwonek, który ratuje przed tablicą */
export const szkola = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99)
  const [paint, band] = v ? (['#e2cf9f', '#c67c5b'] as const) : (['#e6e1d4', '#7f9f9a'] as const)
  const [step, n] = [0.46, 3]
  const h = n * step + 0.14
  const wing = (x: number, z: number, w: number, d: number): void => {
    shell(s, x, 0, z, w, h, d, paint)
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(x, z, w, d, k)
      const long = k % 2 ? d : w
      const c = Math.round(long / 0.22)
      for (let r = 0; r < n; r++) {
        const y = 0.14 + r * step
        plate(s, q, 0, y, long, 0.11, band, 0.004)
        for (let i = 0; i < c; i++)
          pane(s, q, ((i + 0.5) / c - 0.5) * long, y + 0.13, 0.17, 0.24, random, {frame: T.biel, bars: [1, 0], lit: 0.45})
      }
    }
    flatRoof(s, x, h, z, w, d, T.biel, {h: 0.07})
  }
  wing(-0.1, -0.66, 1.7, 0.5)
  wing(-0.72, 0.02, 0.46, 0.86)
  // Sala gimnastyczna
  shell(s, 0.66, 0, 0.0, 0.6, 0.8, 0.8, band)
  gableRoof(s, 0.66, 0.8, 0, 0.6, 0.18, 0.8, '#8b94a1', {along: 'z', wall: band, eave: 0.03, verge: 0.03})
  glass(s, q => {
    for (const m of [0, 1, 2])
      plate(
        plate(q, wall(0.96, -0.25 + m * 0.25, Math.PI / 2), 0, 0.46, 0.2, 0.22, T.szyba, 0.008, 0.6),
        wall(0.48 + m * 0.18, 0.4, 0),
        0,
        0.46,
        0.14,
        0.22,
        T.szyba,
        0.008,
        0.6
      )
  })
  // Tysiąclecie widać z dachu
  const y = h + 0.012
  for (const x of [-0.6, 0.4]) s.box(x, y, -0.5, 0.02, 0.4, 0.02, T.stal)
  for (const [i, c] of [...'1000'].entries()) {
    const one = new Shape()
    if (c === '1')
      one.box(0, 0, 0, 0.07, 0.34, 0.06, '#cf3a2e', {bottom: true}).box(-0.05, 0.24, 0, 0.06, 0.05, 0.06, '#cf3a2e', {bottom: true})
    else
      one
        .box(-0.08, 0, 0, 0.06, 0.34, 0.06, '#cf3a2e', {bottom: true})
        .box(0.08, 0, 0, 0.06, 0.34, 0.06, '#cf3a2e', {bottom: true})
        .box(0, 0, 0, 0.12, 0.06, 0.06, '#cf3a2e', {bottom: true})
        .box(0, 0.28, 0, 0.12, 0.06, 0.06, '#cf3a2e', {bottom: true})
    neon(s, q => q.add(one, -0.44 + i * 0.25, y + 0.07, -0.5), 0.35)
  }
  // Wejście, zegar i flaga
  const f = wall(0.1, -0.41, 0)
  canopy(s, f, 0, 0.44, 0.56, 0.2, '#cf3a2e')
  door(s, f, -0.09, '#5a3a26', {wide: 0.15, h: 0.36, step: false})
  door(s, f, 0.09, '#5a3a26', {wide: 0.15, h: 0.36, step: false})
  clockFace(s, wall(0.1, -0.41, 0, 0), 0, 1.06, 0.1, T.czern)
  flagpole(s, 0.3, 0.52, 0.95)
  // Paprotka
  const [fx, fy, fz] = [-0.72, h + 0.012, 0.3]
  s.box(fx, fy, fz, 0.2, 0.17, 0.2, '#c67c5b', {taper: 1.2, top: T.ziemia})
  s.as({season: 'lisc', sway: 0.3}, q => {
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * Math.PI * 2
      const [c, e] = [Math.cos(t), Math.sin(t)]
      const [a, b] = [
        [fx, fy + 0.17, fz],
        [fx + c * 0.16, fy + 0.38, fz + e * 0.16]
      ] as [[number, number, number], [number, number, number]]
      const tip: [number, number, number] = [fx + c * 0.32, fy + 0.26, fz + e * 0.32]
      const l: [number, number, number] = [fx + c * 0.17 - e * 0.05, fy + 0.35, fz + e * 0.17 + c * 0.05]
      const r: [number, number, number] = [fx + c * 0.17 + e * 0.05, fy + 0.35, fz + e * 0.17 - c * 0.05]
      const g = i % 2 ? '#4f9a3f' : '#62ad4a'
      q.tri(a, l, b, g)
        .tri(a, b, r, g)
        .tri(b, l, tip, shade(g, 1.1))
        .tri(b, tip, r, shade(g, 1.1))
        .tri(a, b, l, shade(g, 0.7))
        .tri(a, r, b, shade(g, 0.7))
        .tri(b, tip, l, shade(g, 0.7))
        .tri(b, r, tip, shade(g, 0.7))
    }
  })
  // Boisko
  patch(s, -0.08, 0.5, 0.74, 0.88, '#c9694a')
  for (const [x, z, w, d] of [
    [-0.08, 0.94, 0.7, 0.014],
    [-0.08, 0.06 + 0.02, 0.7, 0.014],
    [-0.43, 0.5, 0.014, 0.86],
    [0.27, 0.5, 0.014, 0.86],
    [-0.08, 0.5, 0.7, 0.014]
  ] as const)
    patch(s, x, z, w, d, T.biel, 2)
  for (const [z, m] of [
    [0.13, 1],
    [0.9, -1]
  ] as const) {
    s.box(-0.08, 0, z, 0.024, 0.42, 0.024, T.stal)
      .box(-0.08, 0.36, z + m * 0.03, 0.22, 0.15, 0.016, T.biel, {bottom: true})
      .box(-0.08, 0.38, z + m * 0.08, 0.08, 0.012, 0.08, T.czerwien, {bottom: true})
  }
  for (const [i, [x, z]] of (
    [
      [-0.25, 0.3],
      [0.08, 0.42],
      [-0.12, 0.62],
      [0.14, 0.74]
    ] as const
  ).entries())
    figure(s, x, z, 0.23, nth(['#2f78b0', '#c9574b'], i))
  s.ico(0.02, 0.2, 0.52, 0.032, T.pomarancz)
  tree(s, 0.78, 0.72, 0.9, 5)
  tree(s, 0.5, 0.78, 0.7, 8)
  bench(s, 0.62, 0.56, 0)
  fence(s, -0.97, 0.97, 0.36, 0.97, 'siatka', '#6f8a78', 0.2)
  return shine(shine(s, 0.1, -0.1, 1.3, '#ffd9a0', 0.7), -0.08, 0.6, 1.2, '#ffe9c0', 0.5)
})

/** Uniwersytet: kopuła, dziedziniec i profesor, który gubi się tu od czterdziestu lat */
export const uniwersytet = variants(2, (v, random) => {
  const s = new Shape()
  const [paint, trim, roof] = v ? (['#b5654a', '#ead9bc', '#8b95a1'] as const) : (['#e6d6b0', '#fbf5e6', '#b8613f'] as const)
  lawn(s, 0, 0, 2.99, 2.99)
  const win: Pane = {frame: T.biel, bars: [1, 1], lit: 0.6}
  const wing = (x: number, z: number, w: number, d: number, along: 'x' | 'z'): void => {
    s.box(x, 0, z, w + 0.04, 0.1, d + 0.04, '#a39a88')
    shell(s, x, 0.1, z, w, 1.1, d, paint)
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(x, z, w, d, k, 0.1)
      const long = k % 2 ? d : w
      const n = Math.max(1, Math.round(long / 0.27))
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n - 0.5) * long
        pane(s, q, a, 0.14, 0.12, 0.27, random, win)
        pane(s, q, a, 0.64, 0.12, 0.3, random, win)
        if (i) slab(s, q, (i / n - 0.5) * long, 0, 0.035, 1.05, 0.02, trim, {bottom: false})
      }
      slab(s, q, 0, 0.51, long, 0.035, 0.03, trim)
      slab(s, q, 0, 1.04, long + 0.03, 0.06, 0.05, trim)
    }
    if (along === 'x') hipRoof(s, x, 1.2, z, w, 0.34, d, roof, w - 0.4, 0.05)
    else hipRoof(s, x, 1.2, z, w, 0.34, d, roof, -(d - 0.4), 0.05)
  }
  wing(0, -1.05, 2.7, 0.62, 'x')
  wing(-1.1, 0.1, 0.56, 1.6, 'z')
  wing(1.1, 0.1, 0.56, 1.6, 'z')
  // Korpus z portykiem i kopułą
  s.box(0, 0, -0.86, 0.96, 0.12, 1.12, '#a39a88')
  shell(s, 0, 0.12, -0.92, 0.86, 1.5, 0.9, paint)
  s.box(0, 1.6, -0.92, 0.94, 0.07, 0.98, trim, {bottom: true})
  const f = wall(0, -0.47, 0, 0.12)
  door(s, f, 0, '#5a3a26', {wide: 0.2, h: 0.44, step: false, frame: trim})
  panes(s, f, [-0.26, 0.26], [0.14, 0.86], 0.13, 0.34, random, win)
  pane(s, f, 0, 0.86, 0.17, 0.38, random, win)
  for (const x of [-0.36, -0.12, 0.12, 0.36])
    s.cylinder(x, 0.12, -0.34, 0.042, 1.16, trim, {sides: 8, r2: 0.034}).box(x, 1.27, -0.34, 0.11, 0.035, 0.11, trim, {bottom: true})
  s.box(0, 1.3, -0.4, 0.92, 0.1, 0.24, trim, {bottom: true})
  gableRoof(s, 0, 1.4, -0.4, 0.92, 0.24, 0.24, roof, {along: 'z', wall: trim, eave: 0.03, verge: 0.03})
  s.cylinder(0, 1.67, -0.96, 0.34, 0.3, trim, {sides: 12})
  for (let i = 0; i < 12; i += 1) {
    const t = ((i + 0.5) / 12) * Math.PI * 2
    glass(s, q =>
      plate(q, wall(Math.cos(t) * 0.33, -0.96 - Math.sin(t) * 0.33, Math.PI / 2 + t, 1.67), 0, 0.07, 0.07, 0.17, T.szyba, 0.006, 1)
    )
  }
  s.lathe(
    0,
    1.97,
    -0.96,
    [
      [0.38, 0],
      [0.37, 0.08],
      [0.29, 0.25],
      [0.14, 0.36],
      [0.07, 0.38],
      [0.07, 0.5],
      [0.09, 0.52],
      [0, 0.72]
    ],
    [trim, '#5f9a86', '#6aa892', '#74b39c', trim, trim, '#d9b24a'],
    12
  )
  // Dziedziniec: krzyż ścieżek i pomnik patrona, którego nazwiska nikt nie wymawia
  for (const [w, d] of [
    [0.26, 1.7],
    [1.6, 0.22]
  ] as const)
    patch(s, 0, 0.5 - (w > 1 ? 0.12 : -0.13), w, d, T.sciezka)
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0.38, 0.34, 0.018, T.sciezka, {sides: 12}))
  s.box(0, 0, 0.38, 0.2, 0.26, 0.2, '#a39a88', {taper: 0.86, top: '#b5ab98'})
  figure(s, 0, 0.38, 0.4, '#7a9a8a', {y: 0.26, head: '#7a9a8a', hair: '#6a8a7a'})
  for (const [x, z, k] of [
    [-0.55, -0.02, 3],
    [0.55, -0.02, 4],
    [-0.55, 0.78, 5],
    [0.55, 0.78, 6]
  ] as const) {
    tree(s, x, z, 0.85, k)
    bench(s, x * 0.62, z, x < 0 ? Math.PI / 2 : -Math.PI / 2)
  }
  for (const x of [-0.85, 0.85]) hedge(s, x, 1.38, x * 0.24, 1.38, 0.14)
  for (const [i, [x, z]] of (
    [
      [-0.24, 0.62],
      [0.2, 0.78],
      [0.1, 1.05],
      [-0.1, 1.2],
      [0.36, 0.42],
      [-0.44, 0.42]
    ] as const
  ).entries())
    figure(s, x, z, 0.29, nth(['#c9574b', '#2f78b0', '#e0b04a', '#6fa53c', '#33363f'], i + v))
  for (const x of [-1.1, 1.1]) flowers(s, x, 1.22, 0.42, 0.2, 4)
  flagpole(s, -0.3, 1.24, 1)
  flagpole(s, 0.3, 1.24, 1, 0, ['#2f78b0', '#f0bf2a'])
  globe(s, -0.2, 0.9, 0.5)
  globe(s, 0.2, 0.9, 0.5)
  return shine(shine(s, 0, 0.6, 2, '#ffd9a0', 1.1), 0, -0.2, 1.3, '#ffd9a0', 0.8)
})

/** Mały parowóz do gablot, obrotnic i pomników; stoi wzdłuż X, przodem do +X */
function engine(paint: string, trim: string): Shape {
  const s = new Shape()
  s.box(0, 0.09, 0, 0.86, 0.05, 0.22, trim, {bottom: true})
  s.barrel(0.12, 0.25, 0, 0.1, 0.52, paint, {along: 'x', sides: 9})
  s.barrel(0.39, 0.25, 0, 0.105, 0.03, T.zolty, {along: 'x', sides: 9})
  s.box(-0.26, 0.14, 0, 0.24, 0.3, 0.24, paint).box(-0.26, 0.44, 0, 0.3, 0.03, 0.28, trim, {bottom: true})
  glass(s, q => {
    for (const m of [1, -1]) plate(q, wall(-0.26, m * 0.12, m > 0 ? 0 : Math.PI), 0, 0.27, 0.12, 0.11, T.szyba, 0.004)
  })
  s.cylinder(0.3, 0.33, 0, 0.032, 0.13, T.czern, {sides: 7, r2: 0.045}).cylinder(0.12, 0.34, 0, 0.035, 0.06, T.zolty, {sides: 7, r2: 0.02})
  for (const m of [1, -1]) {
    for (const x of [-0.28, -0.08, 0.12]) s.barrel(x, 0.075, m * 0.1, 0.075, 0.03, '#b5342a', {along: 'z', sides: 8})
    s.barrel(0.32, 0.045, m * 0.1, 0.045, 0.03, '#b5342a', {along: 'z', sides: 7})
    s.box(-0.08, 0.07, m * 0.125, 0.44, 0.018, 0.012, '#dfe3e6', {bottom: true})
  }
  s.box(0.44, 0.06, 0, 0.03, 0.06, 0.24, '#b5342a')
  neon(s, q => q.box(0.4, 0.36, 0, 0.03, 0.05, 0.05, '#ffe6a8'), 0.6)
  return s
}

/** Muzeum kolei: parowozownia wachlarzowa i obrotnica, która naprawdę się obraca */
export const muzeum = variants(2, (v, random) => {
  const s = new Shape()
  const brick = v ? '#a5563f' : '#b5664a'
  patch(s, 0, 0, 2.99, 2.99, '#a8a196', 0)
  const [cx, cz] = [0, 0.42]
  const stalls = 6
  const [r0, r1] = [0.92, 1.68]
  // Wachlarz: każde stanowisko to klin z bramą do obrotnicy
  for (let i = 0; i < stalls; i++) {
    const t0 = Math.PI * (0.06 + (i / stalls) * 0.88)
    const t1 = Math.PI * (0.06 + ((i + 1) / stalls) * 0.88)
    const p = (t: number, r: number): [number, number] => [cx + Math.cos(t) * r, cz - Math.sin(t) * r]
    const clip = (r: number, t: number): [number, number] => {
      const [x, z] = p(t, r)
      const k = Math.min(1, 1.46 / Math.abs(x), 1.88 / Math.abs(z - cz))
      return [x * k, cz + (z - cz) * k]
    }
    const [a, b, c, d] = [p(t0, r0), p(t1, r0), clip(r1, t1), clip(r1, t0)]
    const [h0, h1] = [0.62, 0.82]
    s.quad([b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], h0, a[1]], [b[0], h0, b[1]], brick)
    s.quad([d[0], 0, d[1]], [c[0], 0, c[1]], [c[0], h1, c[1]], [d[0], h1, d[1]], brick)
    if (i === 0) s.quad([a[0], 0, a[1]], [d[0], 0, d[1]], [d[0], h1, d[1]], [a[0], h0, a[1]], brick)
    if (i === stalls - 1) s.quad([c[0], 0, c[1]], [b[0], 0, b[1]], [b[0], h0, b[1]], [c[0], h1, c[1]], brick)
    const e = 0.03
    s.quad([b[0], h0 + e, b[1]], [a[0], h0 + e, a[1]], [d[0], h1 + e, d[1]], [c[0], h1 + e, c[1]], i % 2 ? '#5a626f' : '#66707d')
    s.quad([b[0], h0 - e, b[1]], [a[0], h0 - e, a[1]], [a[0], h0 + e, a[1]], [b[0], h0 + e, b[1]], T.biel)
    s.quad([d[0], h1 - e, d[1]], [c[0], h1 - e, c[1]], [c[0], h1 + e, c[1]], [d[0], h1 + e, d[1]], T.biel)
    const t = (t0 + t1) / 2
    const q = wall((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, t - Math.PI / 2 + Math.PI)
    slab(s, q, 0, 0, 0.36, 0.5, 0.02, T.biel, {bottom: false})
    s.as({season: 'czysty'}, g => plate(g, q, 0, 0, 0.29, 0.44, '#2a2520', 0.024, 0.8))
    if (i % 2 === 0)
      s.add(
        engine(nth(['#2f6f4a', '#2a2b33', '#8f2a20'], i / 2 + v), '#4b505b'),
        cx + Math.cos(t) * (r0 + 0.06),
        0.02,
        cz - Math.sin(t) * (r0 + 0.06),
        t + Math.PI,
        0.86
      )
    const w = wall((c[0] + d[0]) / 2, (c[1] + d[1]) / 2, t + Math.PI / 2)
    pane(s, w, 0, 0.24, 0.3, 0.32, random, {frame: T.biel, bars: [2, 1]})
    // Tory z bramy do obrotnicy
    for (const m of [-0.08, 0.08]) {
      const [sx, sz] = [Math.sin(t) * m, Math.cos(t) * m]
      s.tube(
        [
          [cx + Math.cos(t) * 0.5 + sx, 0.03, cz - Math.sin(t) * 0.5 + sz],
          [cx + Math.cos(t) * 0.96 + sx, 0.03, cz - Math.sin(t) * 0.96 + sz]
        ],
        0.013,
        '#c3c9d2',
        {sides: 4}
      )
    }
    s.lathe(
      cx + Math.cos(t) * 1.25,
      0.72,
      cz - Math.sin(t) * 1.25,
      [
        [0.035, 0],
        [0.035, 0.2],
        [0.065, 0.22],
        [0, 0.3]
      ],
      T.stal,
      6
    )
  }
  // Obrotnica
  s.cylinder(cx, 0, cz, 0.52, 0.03, T.beton, {sides: 18, top: '#7a766e'})
  const plateS = new Shape()
  plateS.box(0, 0, 0, 0.96, 0.03, 0.3, '#8a5a34', {top: '#a8753f', bottom: true})
  for (const m of [-0.08, 0.08]) plateS.box(0, 0.03, m, 0.96, 0.02, 0.018, '#c3c9d2')
  for (const m of [-1, 1])
    plateS
      .box(0, 0.12, m * 0.15, 0.96, 0.012, 0.012, T.zolty, {bottom: true})
      .box(-0.46, 0.03, m * 0.15, 0.012, 0.1, 0.012, T.zolty)
      .box(0.46, 0.03, m * 0.15, 0.012, 0.1, 0.012, T.zolty)
  plateS.add(engine('#2a2b33', '#b5342a'), 0, 0.045, 0)
  spin(s, {shape: plateS, x: cx, y: 0.03, z: cz, axis: 'y', spins: 14})
  // Budynek kas z semaforem
  shell(s, -1.0, 0, 1.14, 0.8, 0.72, 0.46, '#e6dcc4')
  gableRoof(s, -1.0, 0.72, 1.14, 0.8, 0.26, 0.46, '#b8613f', {wall: '#e6dcc4', eave: 0.06, verge: 0.04})
  const f = wall(-1.0, 1.37, 0)
  door(s, f, 0.2, '#2f6f4a', {roof: '#2f6f4a'})
  panes(s, f, [-0.22], [0.14], 0.26, 0.24, random, {...jasne, bars: [2, 1]})
  sign(s, f, 'MUZEUM KOLEI', 0, 0.62, 0.065, '#2f6f4a', '#fff0d0', {wide: 0.74, deep: 0.02, neon: 0.8})
  s.box(-0.42, 0, 1.2, 0.03, 1, 0.03, T.biel)
    .box(-0.3, 0.88, 1.2, 0.28, 0.06, 0.02, T.czerwien, {bottom: true})
    .box(-0.2, 0.89, 1.212, 0.05, 0.04, 0.01, T.biel, {bottom: true})
  neon(s, q => q.box(-0.42, 0.9, 1.225, 0.04, 0.05, 0.02, '#5af08a'))
  lawn(s, 0.85, 1.2, 1.2, 0.5)
  s.box(0.85, 0.01, 1.2, 0.98, 0.03, 0.3, '#8d8780')
  s.add(engine('#8f2a20', '#33363f'), 0.85, 0.04, 1.2, Math.PI)
  figure(s, 0.1, 1.2, 0.29, '#2f78b0')
  figure(s, 0.22, 1.24, 0.19, '#f0bf2a')
  bench(s, -0.1, 1.32, 0)
  globe(s, 0.02, 1.02, 0.44)
  return shine(shine(shine(s, cx, cz, 2, '#ffd9a0', 1.1), -1, 1.4, 1.1, '#ffc27a', 0.7), 0.85, 1.2, 1.1, '#ffd9a0', 0.6)
})

/** Dom kultury: mozaika, kółko plastyczne i zespół, który zna trzy piosenki */
export const domkultury = variants(2, (v, random) => {
  const s = new Shape()
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#bdb7ab', 0)
  const [z, w, d, h] = [-0.42, 1.8, 0.96, 0.98]
  shell(s, 0, 0, z, w, h, d, v ? '#d9cdb8' : '#e6e0d0')
  const f = wallOf(0, z, w, d, 0)
  // Mozaika na całą ścianę: ptak, nuta albo ktoś bardzo szczęśliwy z młotkiem
  const list = v ? ['#c95b4f', '#e6b84a', '#f2e6cf', '#4f8a8b', '#2f4a6b'] : ['#2f78b0', '#f0bf2a', '#f2eee4', '#cf5a4a', '#5f9a7a']
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 4; j++) {
      const [l, b, u] = [-0.88 + i * 0.098, 0.12 + j * 0.2, 0.2]
      const c = nth(list, i * 2 + j * 3 + ((i * j) % 3))
      if ((i + j) % 2)
        s.tri(on(f, l, b, 0.007), on(f, l + 0.098, b, 0.007), on(f, l + 0.098, b + u, 0.007), c).tri(
          on(f, l, b, 0.007),
          on(f, l + 0.098, b + u, 0.007),
          on(f, l, b + u, 0.007),
          nth(list, i + j + 1)
        )
      else
        s.tri(on(f, l, b, 0.007), on(f, l + 0.098, b, 0.007), on(f, l, b + u, 0.007), c).tri(
          on(f, l + 0.098, b, 0.007),
          on(f, l + 0.098, b + u, 0.007),
          on(f, l, b + u, 0.007),
          nth(list, i + j + 2)
        )
    }
  }
  glass(s, q => plate(q, f, 0.45, 0.04, 0.84, 0.84, '#86aebd', 0.01, 1))
  for (let i = 0; i <= 6; i++) slab(s, f, 0.03 + i * 0.14, 0, 0.025, 0.92, 0.05, T.biel, {bottom: false})
  door(s, f, 0.45, '#8f3f33', {wide: 0.24, h: 0.4, step: false})
  s.box(0.45, 0.46, z + d / 2 + 0.16, 0.6, 0.04, 0.32, '#cf5a3a', {bottom: true})
  for (const x of [0.2, 0.7]) s.box(x, 0, z + d / 2 + 0.28, 0.025, 0.46, 0.025, T.stal)
  flatRoof(s, 0, h, z, w, d, T.biel, {h: 0.08})
  for (let i = 0; i < 3; i++) s.box(-0.5 + i * 0.4, h + 0.01, z - 0.14, 0.3, 0.16, 0.5, '#cfc9ba', {taper: 0.8})
  sign(s, wall(0.45, z + d / 2 + 0.02, 0), 'DOM KULTURY', 0, h - 0.02, 0.1, '#cf5a3a', '#fff0d0', {deep: 0.03, neon: 1})
  // Muszla koncertowa z zespołem „Cztery Rozjazdy”
  s.box(-0.5, 0, 0.42, 0.8, 0.09, 0.44, T.drewno, {top: T.drewnoJ})
  for (let i = 0; i < 6; i++) {
    const [t0, t1] = [(i / 6) * Math.PI, ((i + 1) / 6) * Math.PI]
    const [x0, y0, x1, y1] = [-0.5 - Math.cos(t0) * 0.4, 0.09 + Math.sin(t0) * 0.5, -0.5 - Math.cos(t1) * 0.4, 0.09 + Math.sin(t1) * 0.5]
    const [bx0, by0, bx1, by1] = [
      -0.5 - Math.cos(t0) * 0.24,
      0.09 + Math.sin(t0) * 0.3,
      -0.5 - Math.cos(t1) * 0.24,
      0.09 + Math.sin(t1) * 0.3
    ]
    const c = i % 2 ? '#f2eee4' : '#cf5a3a'
    s.quad([bx0, by0, 0.22], [bx1, by1, 0.22], [x1, y1, 0.52], [x0, y0, 0.52], shade(c, 0.86)).quad(
      [x0, y0, 0.52],
      [x1, y1, 0.52],
      [bx1, by1, 0.2],
      [bx0, by0, 0.2],
      c
    )
    s.tri([-0.5, 0.09, 0.22], [bx1, by1, 0.22], [bx0, by0, 0.22], '#e6b84a').tri(
      [-0.5, 0.09, 0.2],
      [bx0, by0, 0.2],
      [bx1, by1, 0.2],
      '#c98a3f'
    )
  }
  for (const [i, x] of [-0.7, -0.5, -0.3].entries()) figure(s, x, 0.44, 0.27, nth(['#2f78b0', '#cf3a2e', '#2f8a5c'], i), {y: 0.09})
  s.box(-0.7, 0.2, 0.5, 0.18, 0.05, 0.03, '#c98a45', {bottom: true})
    .box(-0.3, 0.12, 0.52, 0.12, 0.09, 0.09, '#f0bf2a')
    .box(-0.5, 0.09, 0.56, 0.012, 0.2, 0.012, T.czern)
  for (let i = 0; i < 3; i++) bench(s, -0.78 + i * 0.29, 0.82, Math.PI)
  figure(s, -0.5, 0.84, 0.25, '#8a4a7a', {y: 0.05, hair: '#cfd0cc'})
  tree(s, 0.3, 0.7, 0.75, 4)
  tree(s, 0.8, 0.64, 0.85, 7)
  s.cylinder(0.56, 0, 0.72, 0.06, 0.42, '#d9cdb8', {sides: 8}).cylinder(0.56, 0.42, 0.72, 0.085, 0.03, '#5a626f', {sides: 8})
  for (const [i, c] of ['#cf3a2e', '#f0bf2a', '#2f78b0'].entries())
    plate(s, wall(0.56 + Math.sin(i * 1.7) * 0.058, 0.72 + Math.cos(i * 1.7) * 0.058, i * 1.7), 0, 0.1 + i * 0.05, 0.07, 0.14, c, 0.004)
  panes(s, wallOf(0, z, w, d, 1), [-0.24, 0, 0.24], [0.2, 0.6], 0.15, 0.2, random, jasne)
  panes(s, wallOf(0, z, w, d, 3), [-0.24, 0, 0.24], [0.2, 0.6], 0.15, 0.2, random, jasne)
  panes(s, wallOf(0, z, w, d, 2), spread(6, w * 0.9), [0.2, 0.6], 0.18, 0.2, random, jasne)
  return shine(shine(s, 0.45, 0.4, 1.7, '#ffd9a0', 1.1), -0.5, 0.55, 1.2, '#ffc0a0', 0.9)
})

/** Pomnik Opóźnionego Pociągu */
export const pomnik = variants(2, v => {
  const s = new Shape()
  paving(s, 0, 0, 0.99, 0.99, 0.125, '#c9bfa8', 0)
  for (let i = 0; i < 3; i++) s.box(0, i * 0.05, 0, 0.8 - i * 0.1, 0.05, 0.56 - i * 0.1, shade('#9a93a0', 1 + i * 0.05))
  s.box(0, 0.15, 0, 0.56, 0.26, 0.32, '#847d8c', {taper: 0.93, top: '#a39cab'})
  const gold = v ? '#7fa595' : '#c9a24a'
  const loco = engine(gold, shade(gold, 0.8))
  // Mosiądz: wszystko w jednym kolorze, tylko odrobinę jaśniejsze i ciemniejsze
  const metal = new Shape()
  metal.position.push(...loco.position)
  metal.normal.push(...loco.normal)
  metal.fx.push(...loco.fx)
  const g = new Shape().box(0, 0, 0, 1, 1, 1, gold).color
  for (let i = 0; i < loco.color.length; i += 3) {
    const l = 0.75 + Math.min(0.5, (loco.color[i]! + loco.color[i + 1]! + loco.color[i + 2]!) * 0.35)
    metal.color.push(g[0]! * l, g[1]! * l, g[2]! * l)
  }
  s.as({gloss: 0.7}, q => q.add(metal, 0, 0.41, 0, 0, 0.84))
  const f = wall(0, 0.152, 0)
  sign(s, f, '+ 40 MIN', 0, 0.28, 0.07, '#d9b24a', '#4a3a20', {deep: 0.012, neon: 0.1})
  // Zegar dworcowy stoi od dnia odsłonięcia
  s.box(0.4, 0, -0.3, 0.05, 0.86, 0.05, T.czern)
  s.box(0.4, 0.8, -0.3, 0.26, 0.26, 0.05, T.czern)
  clockFace(s, wall(0.4, -0.275, 0), 0, 0.93, 0.1, T.czern)
  clockFace(s, wall(0.4, -0.325, Math.PI), 0, 0.93, 0.1, T.czern)
  // Delegacja z kwiatami i wiązanka od konkurencji
  flowers(s, -0.2, 0.4, 0.26, 0.08, 2, ['#d8453a', '#f2eee4'])
  flowers(s, 0.2, 0.4, 0.26, 0.08, 3, ['#d8453a', '#f2eee4'])
  figure(s, -0.4, 0.36, 0.28, '#33363f')
  bench(s, -0.32, -0.38, Math.PI)
  globe(s, -0.43, -0.1, 0.4)
  hedge(s, -0.12, -0.44, 0.24, -0.44, 0.1, 0.06)
  return shine(shine(s, 0, 0.35, 1.2, '#ffe0a8', 1), 0.4, -0.2, 0.7, '#ffe9c0', 0.5)
})
