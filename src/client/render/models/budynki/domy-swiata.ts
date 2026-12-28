import {Shape, shade, type Vec} from '../../kit.ts'
import {
  balcony,
  bench,
  bush,
  canopy,
  chimney,
  door,
  dormer,
  fence,
  figure,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  hipRoof,
  lawn,
  letters,
  neon,
  ogien,
  OGIEN,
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
  slab,
  spin,
  spread,
  T,
  table,
  tree,
  trampoline,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, turned} from '../tools.ts'
import {
  attyka,
  boki,
  bryla,
  drzewko,
  kepa,
  kolo,
  krag,
  krzywo,
  lukowe,
  odmiany,
  palma,
  pietra,
  placek,
  plyta,
  prostokat,
  rura,
  schodki,
  sciety,
  scianyPlanu,
  szczapy,
  wieko
} from './czesci.ts'

// Domy z drugiego końca mapy: każdy z towaru, który rośnie albo leży tylko tam

const WIN: Pane = {frame: T.biel, sill: T.biel, bars: [1, 0], lit: 0.8}
const ogrod = (s: Shape, v: number): Shape => lawn(s, 0, 0, 0.99, 0.99, nth([T.trawnik, '#83b346', '#90bf52'], v))

/** Domek nad jeziorem: stoi na palach, bo woda co roku ma inne zdanie */
export const palafit = odmiany(
  3,
  (s, v, random) => {
    patch(s, 0, 0, 0.99, 0.99, '#dcc998', 0)
    placek(s, 0.02, 0.18, 0.46, '#5aa9c2', v + 2, 0.02)
    const wood = nth(['#8fa9b0', '#b98a5a', '#c9705a'], v)
    const [x, z, w, d, y] = [-0.04, -0.12, 0.66, 0.5, 0.34]
    for (const px of [-0.36, -0.04, 0.28]) for (const pz of [-0.34, 0.24]) s.cylinder(px, 0, pz, 0.028, y, '#7a6448', {sides: 5})
    for (const pz of [-0.34, 0.24]) beam(s, [-0.36, 0.04, pz], [-0.04, y - 0.04, pz], 0.02, 0.02, '#6f5a42')
    s.box(x, y, 0, 0.8, 0.04, 0.84, '#a88a64', {top: '#c4a47a', bottom: true})
    shell(s, x, y + 0.04, z, w, 0.42, d, wood)
    for (const [i, q] of boki(x, z, w, d, y + 0.04).entries())
      for (let k = 1; k < 6; k++) plate(s, q, 0, k * 0.07, i % 2 ? d : w, 0.01, shade(wood, 0.8), 0.003)
    gableRoof(s, x, y + 0.46, z, w, 0.36, d, nth(['#4f5f6a', '#8a4a38', '#5a5f68'], v), {wall: shade(wood, 1.08), eave: 0.09, verge: 0.06})
    const [f, r, b, l] = boki(x, z, w, d, y + 0.04)
    door(s, f, -0.16, T.biel, {wide: 0.17, h: 0.38, step: false, lamp: true})
    pane(s, f, 0.13, 0.12, 0.26, 0.2, random, {frame: T.biel, bars: [2, 0], lit: 1})
    for (const q of [r, l]) pane(s, q, 0, 0.13, 0.16, 0.17, random, {frame: T.biel, bars: [1, 0]})
    pane(s, b, 0, 0.13, 0.2, 0.17, random, {frame: T.biel})
    // Barierka, wędka i drabinka prosto do wody
    for (const [ax, az, bx, bz] of [
      [-0.42, 0.4, 0.12, 0.4],
      [-0.42, 0.14, -0.42, 0.4]
    ] as const) {
      beam(s, [ax, y + 0.2, az], [bx, y + 0.2, bz], 0.016, 0.016, T.biel)
      const n = 4
      for (let i = 0; i <= n; i++) s.box(ax + ((bx - ax) * i) / n, y + 0.04, az + ((bz - az) * i) / n, 0.014, 0.16, 0.014, T.biel)
    }
    for (const px of [0.18, 0.3]) beam(s, [px, 0, 0.47], [px, y + 0.06, 0.41], 0.014, 0.014, '#8a7050')
    for (let i = 0; i < 4; i++) s.box(0.24, 0.06 + i * 0.08, 0.465 - i * 0.014, 0.12, 0.012, 0.016, '#8a7050', {bottom: true})
    figure(s, -0.24, 0.36, 0.31, '#5a7f9c', {y: y + 0.04, hair: '#c98a3f'})
    stick(s, [-0.2, y + 0.18, 0.38], [0, y + 0.42, 0.52], 0.005, '#6f5a42')
    // Łódka uwiązana od 1998
    const boat = new Shape()
    bryla(
      boat,
      [
        {plan: kolo(8, 0.12, 0, 0, 0.05), y: 0},
        {plan: kolo(8, 0.18, 0, 0, 0.075), y: 0.06}
      ],
      (i, k) => (k % 2 ? '#c9574b' : '#b84a40'),
      false
    )
    wieko(boat, kolo(8, 0.155, 0, 0, 0.06), 0.035, '#a8885c')
    for (const px of [-0.05, 0.05]) boat.box(px, 0.045, 0, 0.03, 0.012, 0.13, '#d5b483')
    s.add(boat, 0.3, 0.02, 0.18, 0.5)
    rura(s, 0.12, y + 0.66, z - 0.1, 0.2)
    for (let i = 0; i < 5; i++)
      s.as({sway: 0.4, season: 'trawa'}, q =>
        q.box(-0.44 + (i % 2) * 0.05, 0, -0.1 + i * 0.05, 0.012, 0.2 + (i % 3) * 0.05, 0.012, '#7f9a4a', {taper: 0.3})
      )
    shine(s, -0.1, 0.3, 0.8, '#ffc98a', 0.7)
  },
  true
)

/** Dom do góry nogami: dachem w ziemię, a kredyt i tak idzie w górę */
export const dogorynogami = odmiany(3, (s, v, random) => {
  ogrod(s, v)
  placek(s, 0, -0.02, 0.36, '#8a6a48', v)
  const house = new Shape()
  const paint = nth(['#8fb6c9', '#e8c26a', '#d99a8a'], v)
  const roof = nth(['#b8452f', '#4f6f5a', '#5a5f8a'], v)
  const [w, d] = [0.72, 0.56]
  house.box(0, 0, 0, w + 0.05, 0.07, d + 0.05, '#a59f96', {bottom: true})
  shell(house, 0, 0.07, 0, w, 0.46, d, paint)
  gableRoof(house, 0, 0.53, 0, w, 0.36, d, roof, {wall: shade(paint, 1.08), eave: 0.08, verge: 0.06})
  // Po obrocie lewa strona frontu trafia na tył, więc front malujemy od północy
  const [b, r, f, l] = boki(0, 0, w, d, 0.07)
  door(house, f, 0.15, '#8a4a34', {h: 0.38, step: false, frame: T.biel})
  panes(house, f, [-0.17], [0.13], 0.2, 0.18, random, {...WIN, flowers: true})
  panes(house, b, [-0.18, 0.16], [0.13], 0.17, 0.18, random, WIN)
  for (const q of [r, l]) panes(house, q, [0], [0.13], 0.18, 0.18, random, WIN)
  chimney(house, 0.2, 0.7, 0.12, 0.14)
  s.add(turned(house, Math.PI, 0, 0.09), 0.02, 0.96, -0.1)
  // Samochód też zaparkował na suficie, a obok drabina do drzwi
  for (const px of [-0.21, -0.11]) beam(s, [px, 0, 0.42], [px, 0.52, 0.22], 0.016, 0.016, T.drewnoJ)
  for (let i = 0; i < 5; i++) s.box(-0.16, 0.07 + i * 0.1, 0.395 - i * 0.038, 0.1, 0.012, 0.016, T.drewnoJ, {bottom: true})
  tree(s, 0.4, 0.36, 0.5, v + 2)
  const pot = new Shape()
  drzewko(pot, 0, 0, 0.36, v + 4)
  s.add(turned(pot, Math.PI), -0.38, 0.36, 0.36)
  figure(s, 0.14, 0.4, 0.33, '#c9574b', {hair: '#33343c'})
  fence(s, 0.02, 0.485, 0.49, 0.485, 'sztachety', T.biel)
  const w0 = wall(-0.36, 0.45, 0.2, 0)
  s.box(-0.36, 0, 0.44, 0.018, 0.24, 0.018, T.drewno)
  slab(s, w0, 0, 0.13, 0.2, 0.1, 0.014, '#f0d9a8')
  letters(s, w0, 'DOM', 0, 0.18, 0.05, '#6a4028', {out: 0.018})
  shine(s, 0, 0.3, 0.8, '#ffc98a', 0.6)
})

/** Nora pod pagórkiem: okrągłe drzwi, drugie śniadanie i żadnych przygód */
export const norka = odmiany(
  3,
  (s, v) => {
    ogrod(s, v)
    s.as({season: 'trawa'}, q => {
      const ring = (k: number, y: number): {plan: readonly (readonly [number, number])[]; y: number} => ({
        y,
        plan: kolo(12, 0.5 * k, 0, -0.1).map(
          ([x, z]) => [Math.max(-0.49, Math.min(0.49, x)), Math.max(-0.49, Math.min(z, 0.17 - y * 0.12))] as const
        )
      })
      bryla(q, [ring(1.06, 0), ring(1.02, 0.2), ring(0.88, 0.4), ring(0.6, 0.56), ring(0.24, 0.63)], (i, k) =>
        nth(['#5f8f3a', '#6d9c40', '#7aaa48', '#88b852', '#94c25a'], i + (k % 3 ? 0 : 1))
      )
    })
    // Front z kamienia i trzy koła: jedne drzwi, dwa okna
    const f = wall(0, 0.17, 0)
    const stone = '#c9bfa8'
    for (const [a, y, r] of [
      [0, 0.22, 0.25],
      [-0.31, 0.24, 0.13],
      [0.31, 0.24, 0.13]
    ] as const) {
      const n = 10
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2 + 0.3
        const py = y + Math.sin(t) * r
        if (py > 0.03) s.box(Math.cos(t) * r + a, py - 0.035, 0.18, 0.075, 0.07, 0.07, shade(stone, 0.88 + (i % 3) * 0.08), {bottom: true})
      }
    }
    const paint = nth(['#3f7a4a', '#c9a02e', '#a8433a'], v)
    krag(s, f, 0, 0.22, 0.235, '#7a5a3c', 0.03, 0, 14)
    krag(s, f, 0, 0.215, 0.2, paint, 0.036, 0, 14)
    for (const a of [-0.1, -0.03, 0.04, 0.11]) plate(s, f, a, 0.05, 0.008, 0.33, shade(paint, 0.75), 0.04)
    krag(s, f, 0, 0.21, 0.02, '#e0b32c', 0.05, 0, 6)
    for (const a of [-0.31, 0.31]) {
      krag(s, f, a, 0.24, 0.11, '#efe6d2', 0.03)
      glass(s, q => krag(q, f, a, 0.24, 0.09, '#e8c27a', 0.034, 1))
      plate(s, f, a, 0.15, 0.012, 0.18, '#efe6d2', 0.038)
      plate(s, f, a, 0.234, 0.18, 0.012, '#efe6d2', 0.0385)
      flowers(s, a, 0.27, 0.22, 0.08, v + 3)
    }
    s.cylinder(0.2, 0.4, -0.22, 0.05, 0.36, '#b0a894', {sides: 7, r2: 0.04}).cylinder(0.2, 0.76, -0.22, 0.055, 0.04, '#8f6a4a', {
      sides: 7,
      top: T.czern
    })
    s.cylinder(-0.24, 0.42, -0.14, 0.04, 0.22, '#b0a894', {sides: 7}).cylinder(-0.24, 0.64, -0.14, 0.045, 0.03, '#8f6a4a', {
      sides: 7,
      top: T.czern
    })
    for (let i = 0; i < 3; i++)
      s.as({season: 'odsniezany'}, q => q.cylinder(0.02 * (i % 2), 0, 0.29 + i * 0.085, 0.07, 0.014, '#b9b0a0', {sides: 7}))
    fence(s, -0.49, 0.47, -0.1, 0.47, 'sztachety', '#a8885c', 0.13)
    fence(s, 0.12, 0.47, 0.49, 0.47, 'sztachety', '#a8885c', 0.13)
    bench(s, -0.28, 0.38, 0)
    bush(s, 0.42, 0.36, 0.06, v)
    s.box(0.16, 0, 0.44, 0.016, 0.17, 0.016, T.drewnoC).box(0.16, 0.15, 0.44, 0.06, 0.06, 0.09, paint, {bottom: true})
    shine(s, 0, 0.3, 0.8, '#ffc27a', 0.8)
  },
  true
)

/** Wiatrak mieszkalny: sypialnia kręci się raz na dobę, kuchnia częściej */
export const wiatrakdom = odmiany(3, (s, v, random) => {
  ogrod(s, v)
  const paint = nth(['#f2ecdc', '#8f5f42', '#a9bfc4'], v)
  const cap = nth(['#8a4a34', '#4f5a52', '#33506b'], v)
  const z = -0.1
  s.cylinder(0, 0, z, 0.37, 0.12, '#96908b', {sides: 8, turn: Math.PI / 8})
  bryla(
    s,
    [
      {plan: kolo(8, 0.35, 0, z), y: 0.12},
      {plan: kolo(8, 0.31, 0, z), y: 0.54},
      {plan: kolo(8, 0.27, 0, z), y: 0.96},
      {plan: kolo(8, 0.225, 0, z), y: 1.4}
    ],
    (i, k) => shade(paint, 0.94 + ((i + k) % 2) * 0.06)
  )
  for (const [y, r] of [
    [0.52, 0.33],
    [0.94, 0.29]
  ] as const)
    s.cylinder(0, y, z, r, 0.03, shade(paint, 0.72), {sides: 8, turn: Math.PI / 8})
  // Okna na każdej z ośmiu ścian, bo skądś musi być widok
  for (const [row, [y, r]] of (
    [
      [0.2, 0.315],
      [0.62, 0.278],
      [1.04, 0.238]
    ] as const
  ).entries())
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2
      if ((!row && !k) || (row + k) % 2) continue
      pane(s, wall(Math.sin(a) * r, z + Math.cos(a) * r, a), 0, y, 0.1, 0.16, random, {frame: T.biel, bars: [1, 1], lit: 0.9})
    }
  door(s, wall(0, z + 0.322, 0), 0, nth(['#3f6f5a', '#e0b32c', '#c9574b'], v), {wide: 0.18, h: 0.4, frame: T.biel, lamp: true})
  // Galeryjka dookoła pierwszego piętra
  const g = 0.41
  plyta(s, kolo(8, g, 0, z), 0.5, 0.03, '#a8855a', '#c4a070')
  for (const {w, wide} of scianyPlanu(kolo(8, g - 0.01, 0, z), 0.53)) {
    plate(s, w, 0, 0.12, wide, 0.016, '#8a6a42', 0)
    plate(s, {...w, rx: -w.rx, rz: -w.rz, ox: -w.ox, oz: -w.oz}, 0, 0.12, wide, 0.016, '#8a6a42', 0)
    const [px, , pz] = on(w, wide / 2, 0, -0.005)
    s.box(px, 0.53, pz, 0.016, 0.136, 0.016, '#8a6a42')
  }
  s.lathe(
    0,
    1.4,
    z,
    [
      [0.27, -0.02],
      [0.27, 0.05],
      [0.2, 0.2],
      [0, 0.32]
    ],
    [shade(cap, 0.8), cap, shade(cap, 1.12)],
    8,
    Math.PI / 8
  )
  s.barrel(0, 1.52, z + 0.24, 0.03, 0.18, '#5a4030', {along: 'z', sides: 6})
  // Śmigi z płótna w kratkę
  const sails = new Shape()
  sails.box(0, -0.04, 0, 0.07, 0.08, 0.05, '#5a4030', {bottom: true})
  for (let i = 0; i < 4; i++) {
    const one = new Shape()
    one.box(0, 0.02, 0, 0.022, 0.52, 0.018, '#6f5238')
    for (const [m, c] of [
      [1, '#f2ecdc'],
      [-1, '#d9cfb8']
    ] as const) {
      const [l, r] = m > 0 ? [0.012, 0.1] : [-0.035, -0.012]
      one
        .quad([l, 0.12, 0.006], [r, 0.12, 0.006], [r, 0.53, 0.006], [l, 0.53, 0.006], c)
        .quad([r, 0.12, 0.002], [l, 0.12, 0.002], [l, 0.53, 0.002], [r, 0.53, 0.002], shade(c, 0.85))
    }
    for (let k = 0; k < 4; k++) one.box(0.05, 0.16 + k * 0.11, 0.008, 0.1, 0.01, 0.006, '#8a6a42', {bottom: true})
    sails.add(turned(one, 0, 0, (i * Math.PI) / 2))
  }
  spin(s, {shape: sails, x: 0, y: 1.52, z: z + 0.35, axis: 'z', spins: 60})
  patch(s, 0, 0.38, 0.17, 0.22, T.sciezka)
  // Worki z mąką i tulipany w rzędach
  for (const [x, p] of [
    [0.32, 0.2],
    [0.4, 0.24]
  ] as const)
    s.box(x, 0, p, 0.08, 0.11, 0.07, '#e4d9bd', {taper: 0.75})
  for (const x of [-0.31, 0.31]) flowers(s, x, 0.42, 0.28, 0.12, v + 4, ['#d8453a', '#f0bf2a', '#e98fa8'])
  shine(s, 0, 0.35, 0.8, '#ffc98a', 0.7)
})

/** Chatka z piernika: jedyny dom, w którym myszy są na diecie */
export const piernikowa = odmiany(
  3,
  (s, v, random) => {
    lawn(s, 0, 0, 0.99, 0.99, '#b9d68a')
    const [x, z, w, d, h] = [0, -0.13, 0.7, 0.52, 0.46]
    const bread = nth(['#a8652f', '#8f5228', '#b87438'], v)
    const icing = '#fbf4ec'
    s.box(x, 0, z, w + 0.08, 0.05, d + 0.08, icing)
    shell(s, x, 0.05, z, w, h, d, bread)
    gableRoof(s, x, h + 0.05, z, w, 0.5, d, shade(bread, 0.82), {wall: bread, eave: 0.09, verge: 0.07, thick: 0.05})
    const [f, r, b, l] = boki(x, z, w, d, 0.05)
    // Lukier kapie z okapu i ze szczytów
    const drip = (q: ReturnType<typeof wall>, wide: number, y: number, out: number): void => {
      const n = Math.round(wide / 0.075)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n - 0.5) * wide
        const deep = 0.05 + ((i * 7) % 3) * 0.018
        s.quad(on(q, a - 0.036, y, out), on(q, a - 0.012, y - deep, out), on(q, a + 0.012, y - deep, out), on(q, a + 0.036, y, out), icing)
      }
      plate(s, q, 0, y - 0.008, wide, 0.035, icing, out + 0.002)
    }
    drip(wall(x, z + d / 2 + 0.095, 0), w + 0.14, 0.4, 0)
    for (const q of [r, l]) drip(q, d, h - 0.01, 0.01)
    // Drops na dachu w szachownicę
    const candy = ['#e0454a', '#f2c530', '#5fae62', '#4f9fd0', '#ef8fb4', '#f28a30']
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        const k = 0.18 + j * 0.28
        const px = x - 0.3 + i * 0.15 + (j % 2) * 0.05
        const pz = z + (d / 2 + 0.09) * (1 - k)
        const y = h + 0.05 + 0.5 * k - 0.17 * (1 - k) + 0.06
        s.as({gloss: 0.6}, q => q.ico(px, y, pz, 0.034, nth(candy, i * 2 + j + v), {squash: 0.8}))
      }
    s.box(x, h + 0.6, z, w + 0.12, 0.03, 0.06, icing)
    // Laski cukrowe zamiast słupów
    for (const m of [-1, 1]) {
      const px = x + m * 0.32
      for (let i = 0; i < 6; i++) s.cylinder(px, i * 0.075, 0.22, 0.024, 0.075, i % 2 ? '#d8322a' : icing, {sides: 6})
    }
    door(s, f, 0, '#5a3018', {wide: 0.19, h: 0.36, step: false, frame: icing, pane: false})
    krag(s, f, 0, 0.23, 0.035, '#ef8fb4', 0.02, 0, 7)
    for (const a of [-0.22, 0.22]) {
      pane(s, f, a, 0.13, 0.13, 0.15, random, {frame: icing, bars: [1, 1], glass: '#e8a24a', lit: 1})
      for (const m of [-1, 1]) krag(s, f, a + m * 0.09, 0.32, 0.02, nth(candy, v + (m > 0 ? 1 : 3)), 0.012, 0, 6)
    }
    krag(s, wall(x + w / 2, z, Math.PI / 2, 0.05), 0, 0.62, 0.07, icing, 0.012)
    krag(s, wall(x + w / 2, z, Math.PI / 2, 0.05), 0, 0.62, 0.05, '#e8a24a', 0.016, 1)
    for (const q of [r, l]) pane(s, q, 0, 0.13, 0.13, 0.15, random, {frame: icing, bars: [1, 1], glass: '#e8a24a', lit: 1})
    pane(s, b, 0, 0.13, 0.15, 0.15, random, {frame: icing, glass: '#e8a24a'})
    s.box(x + 0.2, h + 0.3, z - 0.08, 0.12, 0.36, 0.11, '#c98a4a').box(x + 0.2, h + 0.64, z - 0.08, 0.16, 0.06, 0.15, icing, {bottom: true})
    // Lizaki i żelki w ogródku
    for (const [i, [px, pz, ph]] of (
      [
        [-0.4, 0.34, 0.36],
        [0.41, 0.36, 0.3],
        [-0.42, -0.02, 0.3]
      ] as const
    ).entries()) {
      s.box(px, 0, pz, 0.016, ph, 0.016, icing)
      for (const [turn, k] of [
        [0, 1],
        [Math.PI, 0.9]
      ] as const) {
        const q = wall(px, pz, turn)
        krag(s, q, 0, ph + 0.05, 0.075, shade(nth(candy, i + v), k), 0.012, 0, 9)
        krag(s, q, 0, ph + 0.05, 0.045, icing, 0.016, 0, 8)
        krag(s, q, 0, ph + 0.05, 0.022, shade(nth(candy, i + v), k), 0.02, 0, 6)
      }
    }
    for (let i = 0; i < 4; i++)
      s.as({season: 'odsniezany'}, q => q.cylinder(((i % 2) - 0.5) * 0.05, 0, 0.24 + i * 0.075, 0.05, 0.016, nth(candy, i + v), {sides: 7}))
    for (let i = 0; i < 5; i++)
      for (const m of [-1, 1]) s.box(m * (0.14 + i * 0.075), 0, 0.47, 0.04, 0.08 + (i % 2) * 0.02, 0.03, nth(candy, i), {taper: 0.7})
    shine(s, 0, 0.3, 0.9, '#ffb05a', 0.9)
  },
  true
)

/** Igloo: czynsz niski, ogrzewanie wykluczone */
export const igloo = odmiany(
  2,
  (s, v) => {
    s.as({season: 'zwykly'}, q => patch(q, 0, 0, 0.99, 0.99, '#e3eef4', 0, 'zwykly'))
    const ice = ['#dcebf3', '#cfe2ee', '#e8f3f8', '#c3dae8']
    const [z, r] = [-0.12, 0.36]
    const rows = 6
    const n = 12
    // Bloki lodu układane w cegiełkę: co drugi rząd przesunięty o pół
    const at = (k: number, i: number, half: number): Vec => {
      const u = (k / rows) * Math.PI * 0.5
      const a = ((i + half) / n) * Math.PI * 2
      return [Math.cos(a) * Math.cos(u) * r, Math.sin(u) * r * 1.25, z - Math.sin(a) * Math.cos(u) * r]
    }
    s.as({gloss: 0.55, season: 'czysty'}, q => {
      for (let k = 0; k < rows; k++)
        for (let i = 0; i < n; i++) {
          const h = k % 2 ? 0.5 : 0
          const c = nth(ice, i * 3 + k * 5 + v)
          if (k === rows - 1) q.tri(at(k, i, h), at(k, i + 1, h), [0, r * 1.25, z], c)
          else q.quad(at(k, i, h), at(k, i + 1, h), at(k + 1, i + 1, h), at(k + 1, i, h), c)
        }
      // Tunel wejściowy z dwóch łuków
      const arc = (i: number, k: number, pz: number): Vec => [Math.cos((i / 6) * Math.PI) * k, Math.sin((i / 6) * Math.PI) * k * 1.7, pz]
      for (let i = 0; i < 6; i++) {
        q.quad(arc(i, 0.15, 0.38), arc(i, 0.15, 0.12), arc(i + 1, 0.15, 0.12), arc(i + 1, 0.15, 0.38), nth(ice, i))
        q.quad(arc(i, 0.115, 0.38), arc(i, 0.17, 0.38), arc(i + 1, 0.17, 0.38), arc(i + 1, 0.115, 0.38), '#eef7fb')
        q.quad(arc(i, 0.17, 0.34), arc(i, 0.17, 0.38), arc(i, 0.17, 0.38), arc(i + 1, 0.17, 0.34), '#cfe2ee')
        q.tri([0, 0, 0.36], arc(i, 0.115, 0.36), arc(i + 1, 0.115, 0.36), '#ffcf8a', 0.9)
      }
    })
    for (const a of [-0.7, 0.75]) {
      const q = wall(Math.sin(a) * 0.335, z + Math.cos(a) * 0.335, a)
      glass(s, g => krag(g, q, 0, 0.2, 0.055, '#ffd79a', 0.018, 1, 8))
    }
    rura(s, 0.12, 0.38, z - 0.06, 0.16)
    // Przerębel, wędka, pingwin i sanki; pingwin się nie odzywa, bo pomylił bieguny
    s.as({season: 'czysty'}, q => q.cylinder(0.33, 0, 0.32, 0.085, 0.014, '#2f6f96', {sides: 8}))
    s.box(0.42, 0, 0.36, 0.06, 0.05, 0.05, '#a8753f')
    stick(s, [0.42, 0.05, 0.36], [0.34, 0.26, 0.32], 0.006, '#6f5a42')
    s.as({season: 'czysty'}, q => {
      for (const [px, pz] of v
        ? [[-0.36, 0.32]]
        : [
            [-0.36, 0.32],
            [-0.27, 0.4]
          ]) {
        q.box(px!, 0, pz!, 0.075, 0.13, 0.06, '#2a2f3a', {taper: 0.85}).box(px!, 0.01, pz! + 0.02, 0.05, 0.1, 0.03, '#f7f5ee', {
          taper: 0.85
        })
        q.box(px!, 0.13, pz!, 0.055, 0.05, 0.05, '#2a2f3a')
          .box(px!, 0.14, pz! + 0.032, 0.016, 0.014, 0.024, '#f0a52a')
          .box(px!, 0, pz! + 0.035, 0.06, 0.012, 0.03, '#f0a52a')
      }
    })
    for (const m of [-0.03, 0.03]) s.box(-0.4 + m, 0, -0.02, 0.012, 0.025, 0.24, '#8a5a38')
    s.box(-0.4, 0.025, -0.02, 0.09, 0.014, 0.2, '#c9574b')
    flagpole(s, 0.2, -0.44, 0.7)
    s.ico(-0.3, 0.02, -0.4, 0.09, ['#e8f3f8', '#dcebf3'], {squash: 0.6, seed: 3}).ico(0.4, 0.02, 0.02, 0.07, ['#e8f3f8', '#cfe2ee'], {
      squash: 0.6,
      seed: 5
    })
    shine(s, 0, 0.42, 0.8, '#ffc27a', 0.9)
  },
  true
)

/** Jurta: przeprowadzka w godzinę, zameldowanie w dwa lata */
export const jurta = odmiany(
  3,
  (s, v) => {
    lawn(s, 0, 0, 0.99, 0.99, '#a9b95a')
    placek(s, 0.04, 0.26, 0.28, '#b39a6c', v)
    const felt = nth(['#f0e8d8', '#e2d3b8', '#d8dcd8'], v)
    const band = nth(['#c0392f', '#2f6fa0', '#c98a24'], v)
    const [z, r, n] = [-0.1, 0.38, 14]
    s.cylinder(0, 0, z, r + 0.02, 0.05, '#a88a64', {sides: n, turn: Math.PI / n})
    s.cylinder(0, 0.05, z, r, 0.38, felt, {sides: n, turn: Math.PI / n})
    const k = r * Math.cos(Math.PI / n)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const q = wall(Math.sin(a) * k, z + Math.cos(a) * k, a)
      plate(s, q, 0, 0.33, 0.17, 0.09, band, 0.004)
      // Wzór barani róg, uproszczony przez teścia
      krag(s, q, 0, 0.375, 0.028, i % 2 ? '#f0c03a' : '#f7f2e4', 0.008, 0, 4)
      if (i % 2) plate(s, q, 0, 0.05, 0.012, 0.28, shade(felt, 0.78), 0.005)
      plate(s, q, 0, 0.17, 0.17, 0.014, '#a8763f', 0.007)
    }
    s.lathe(
      0,
      0.43,
      z,
      [
        [r + 0.045, -0.015],
        [r + 0.04, 0.02],
        [0.2, 0.2],
        [0.075, 0.27]
      ],
      [shade(felt, 0.8), shade(felt, 1.02), shade(felt, 1.08)],
      n,
      Math.PI / n
    )
    s.cylinder(0, 0.69, z, 0.08, 0.035, band, {sides: 8})
    s.lathe(
      0,
      0.72,
      z,
      [
        [0.075, 0],
        [0, 0.045]
      ],
      '#a88a64',
      8
    )
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2
      stick(
        s,
        [Math.sin(a) * 0.09, 0.715, z + Math.cos(a) * 0.09],
        [Math.sin(a) * (r + 0.05), 0.46, z + Math.cos(a) * (r + 0.05)],
        0.006,
        '#b08a50'
      )
    }
    const f = wall(0, z + k + 0.004, 0, 0.05)
    slab(s, f, 0, 0, 0.26, 0.4, 0.035, '#d9772a', {bottom: false})
    slab(s, {...f, z: f.z + 0.035}, 0, 0.01, 0.18, 0.35, 0.01, '#2f7a8a', {bottom: false})
    for (const m of [-0.045, 0.045]) krag(s, {...f, z: f.z + 0.045}, m, 0.2, 0.034, '#f0c03a', 0.006, 0, 4)
    rura(s, 0.05, 0.72, z, 0.2)
    // Konik i ognisko
    const horse = new Shape().look({season: 'czysty'})
    const c = nth(['#8a5a38', '#c9a26a', '#5a4438'], v)
    for (const a of [-0.07, 0.07]) for (const b of [-0.026, 0.026]) horse.box(a, 0, b, 0.02, 0.13, 0.02, shade(c, 0.75))
    horse.box(0, 0.12, 0, 0.2, 0.09, 0.08, c, {bottom: true})
    beam(horse, [0.08, 0.17, 0], [0.14, 0.28, 0], 0.045, 0.06, c)
    horse
      .box(0.165, 0.25, 0, 0.09, 0.045, 0.042, c, {bottom: true})
      .box(0.1, 0.21, 0, 0.02, 0.1, 0.02, '#33262a')
      .box(-0.105, 0.1, 0, 0.02, 0.1, 0.02, '#33262a', {bottom: true})
    horse.box(0, 0.21, 0, 0.07, 0.022, 0.085, band)
    s.add(horse, 0.3, 0.01, 0.34, 0.5)
    for (let i = 0; i < 5; i++)
      s.box(-0.28 + Math.cos(i * 1.26) * 0.06, 0, 0.33 + Math.sin(i * 1.26) * 0.06, 0.034, 0.026, 0.034, '#8d877e', {taper: 0.7})
    ogien(
      s,
      q =>
        q.lathe(
          -0.28,
          0.005,
          0.33,
          [
            [0.036, 0],
            [0.024, 0.04],
            [0, 0.1]
          ],
          ['#ff8a2a', '#ffc24a'],
          5
        ),
      0.8
    )
    szczapy(s, -0.42, 0.14, 0.15, 1.5)
    figure(s, -0.12, 0.42, 0.31, band, {hair: '#5a3f2c'})
    shine(s, -0.2, 0.33, 0.9, OGIEN, 0.8)
  },
  true
)

/** Dom na drzewie: wysoko, ciasno i poczta nie dochodzi */
export const nadrzewie = odmiany(
  3,
  (s, v, random) => {
    ogrod(s, v)
    const bark = '#7a5a3e'
    s.lathe(
      0,
      0,
      -0.08,
      [
        [0.2, 0],
        [0.125, 0.14],
        [0.1, 0.6],
        [0.13, 0.86],
        [0.08, 1.24]
      ],
      [shade(bark, 0.85), bark, shade(bark, 1.08), bark],
      7,
      v
    )
    for (const [a, l] of [
      [0.5, 0.34],
      [2.4, 0.36],
      [4.3, 0.3]
    ] as const)
      beam(s, [0, 0.38, -0.08], [Math.cos(a) * l, 0.72, -0.08 + Math.sin(a) * l * 0.9], 0.055, 0.055, bark, {tip: 0.7})
    // Pomost, chatka i dach z gontu
    const y = 0.72
    const wood = nth(['#b98a56', '#a5764a', '#c79a64'], v)
    s.box(0, y, -0.04, 0.84, 0.045, 0.72, shade(wood, 0.8), {top: wood, bottom: true})
    const house = new Shape()
    shell(house, -0.1, y + 0.045, -0.12, 0.5, 0.42, 0.42, wood)
    const [f, r, b, l] = boki(-0.1, -0.12, 0.5, 0.42, y + 0.045)
    for (const [i, q] of [f, r, b, l].entries())
      for (let k = 0; k < 6; k++) plate(house, q, ((k + 0.5) / 6 - 0.5) * (i % 2 ? 0.42 : 0.5), 0, 0.008, 0.42, shade(wood, 0.7), 0.003)
    gableRoof(house, -0.1, y + 0.465, -0.12, 0.5, 0.3, 0.42, nth(['#5f8a4a', '#a8553f', '#5a6f8a'], v), {
      along: 'z',
      wall: shade(wood, 1.08),
      eave: 0.07,
      verge: 0.07
    })
    door(house, f, 0.1, nth(['#3f7a8a', '#d3a549', '#7a4a34'], v), {wide: 0.16, h: 0.36, step: false, lamp: true})
    krag(house, f, -0.12, 0.22, 0.08, T.biel, 0.006)
    krag(house, f, -0.12, 0.22, 0.063, '#e8c27a', 0.01, 1)
    pane(house, r, 0, 0.14, 0.15, 0.16, random, {frame: T.biel, bars: [1, 1], lit: 0.9})
    pane(house, l, 0, 0.14, 0.15, 0.16, random, {frame: T.biel, bars: [1, 1], lit: 0.9})
    s.add(krzywo(house, 0.03, v + 1))
    for (const [ax, az, bx, bz] of [
      [-0.41, 0.31, 0.16, 0.31],
      [0.41, 0.31, 0.41, -0.38]
    ] as const) {
      beam(s, [ax, y + 0.19, az], [bx, y + 0.19, bz], 0.016, 0.016, '#8a6a42')
      for (let i = 0; i <= 4; i++) s.box(ax + ((bx - ax) * i) / 4, y + 0.045, az + ((bz - az) * i) / 4, 0.014, 0.15, 0.014, '#8a6a42')
    }
    // Drabinka sznurowa i huśtawka z opony
    for (const px of [0.22, 0.34]) stick(s, [px, 0, 0.4], [px, y + 0.05, 0.32], 0.006, '#d9cba8')
    for (let i = 0; i < 7; i++) s.box(0.28, 0.07 + i * 0.1, 0.392 - i * 0.011, 0.13, 0.012, 0.018, '#8a6a42', {bottom: true})
    stick(s, [-0.32, y, 0.2], [-0.32, 0.2, 0.22], 0.006, '#d9cba8')
    s.barrel(-0.32, 0.14, 0.22, 0.07, 0.04, '#2f3036', {along: 'x', sides: 8, cap: '#4b4c53'})
    // Korona: gałęzie dachu nad dachem
    const green = nth(
      [
        ['#5f9a3c', '#6fae45', '#529035'],
        ['#4f8a3a', '#5c983f', '#457c35'],
        ['#7fae3f', '#8fbc4a', '#6f9f36']
      ],
      v
    )
    s.as({season: 'lisc', hue: v * 9, sway: 0.2}, q => {
      for (const [x, py, z, k] of [
        [0.18, 1.42, -0.16, 0.3],
        [-0.24, 1.5, -0.24, 0.26],
        [0.3, 1.14, -0.3, 0.18],
        [-0.02, 1.62, -0.08, 0.24]
      ] as const)
        q.ico(x, py, z, k, green, {jag: 0.15, detail: k > 0.28 ? 1 : 0, squash: 0.85, seed: Math.round(x * 50) + v})
    })
    kepa(s, 0.4, 0, 0.4, 0.06, 2)
    figure(s, -0.1, 0.4, 0.27, '#e5822c', {hair: '#c98a3f'})
    shine(s, 0, 0.3, 0.9, '#ffc98a', 0.6)
  },
  true
)

/** Bambusowy dom: rośnie szybciej niż dzieci */
export const bambusowy = odmiany(
  2,
  (s, v, random) => {
    lawn(s, 0, 0, 0.99, 0.99, '#7fb04a')
    const [x, z, w, d, y] = [-0.03, -0.1, 0.7, 0.5, 0.16]
    const cane = nth(['#c9b04f', '#a9b85a'], v)
    for (const px of [-0.38, -0.03, 0.32]) for (const pz of [-0.32, 0.26]) s.cylinder(px, 0, pz, 0.024, y, shade(cane, 0.8), {sides: 5})
    s.box(x, y, 0, 0.8, 0.035, 0.76, shade(cane, 0.8), {top: '#d9c27a', bottom: true})
    shell(s, x, y + 0.035, z, w, 0.42, d, shade(cane, 0.75))
    for (const [i, q] of boki(x, z, w, d, y + 0.035).entries()) {
      const wide = i % 2 ? d : w
      const n = Math.round(wide / 0.055)
      for (let k = 0; k < n; k++) plate(s, q, ((k + 0.5) / n - 0.5) * wide, 0, 0.042, 0.42, shade(cane, 0.95 + (k % 3) * 0.07), 0.008)
      for (const py of [0.1, 0.3]) plate(s, q, 0, py, wide, 0.014, '#7a6430', 0.012)
    }
    // Dach jak kapelusz: kopertowy dół, szczyt u góry
    const thatch = nth(['#a8894a', '#94804a'], v)
    bryla(
      s,
      [
        {plan: prostokat(w + 0.26, d + 0.3, x, z + 0.02), y: y + 0.42},
        {plan: prostokat(w + 0.26, d + 0.3, x, z + 0.02), y: y + 0.46},
        {plan: prostokat(w - 0.02, d - 0.04, x, z), y: y + 0.64},
        {plan: prostokat(w - 0.2, 0.06, x, z), y: y + 0.96}
      ],
      (i, k) => shade(thatch, [0.6, 0.95, 1.1, 0.8][i]! * (k % 2 ? 0.93 : 1))
    )
    wieko(s, prostokat(w + 0.26, d + 0.3, x, z + 0.02), y + 0.42, shade(thatch, 0.5), true)
    for (const m of [-1, 1]) beam(s, [x + m * 0.24, y + 0.94, z], [x + m * 0.35, y + 1.08, z], 0.03, 0.03, '#7a6430', {tip: 0.3})
    const f = wallOf(x, z, w, d, 0, y + 0.035)
    s.as({season: 'czysty'}, q => plate(q, f, 0.12, 0, 0.2, 0.36, '#ffcf8a', 0.014, 0.9))
    s.as({season: 'czysty'}, q => plate(q, f, 0.17, 0, 0.1, 0.36, '#c9574b', 0.018))
    pane(s, f, -0.17, 0.12, 0.2, 0.17, random, {frame: '#7a6430', bars: [2, 1], lit: 1})
    for (const k of [1, 3] as const)
      pane(s, wallOf(x, z, w, d, k, y + 0.035), 0, 0.12, 0.18, 0.17, random, {frame: '#7a6430', bars: [2, 0], lit: 0.9})
    schodki(s, wallOf(x, 0, 0.8, 0.76, 0), 0.12, 0.2, y, 2, shade(cane, 0.7), 0.05)
    for (const px of [-0.4, 0.34]) s.cylinder(px, y + 0.035, 0.33, 0.018, 0.4, cane, {sides: 5})
    neon(
      s,
      q => {
        for (const px of [-0.3, 0.3])
          q.lathe(
            px,
            y + 0.24,
            0.35,
            [
              [0.02, 0],
              [0.042, 0.04],
              [0.02, 0.09]
            ],
            '#ff7a4a',
            6
          )
      },
      0.6
    )
    // Kępa bambusa i panda, która zjada dom od strony tarasu
    s.as({season: 'igly', sway: 0.25}, q => {
      for (let i = 0; i < 7; i++) {
        const [px, pz, h] = [0.39 + (i % 3) * 0.035, -0.36 + i * 0.05, 0.7 + ((i * 3) % 4) * 0.14]
        q.box(px, 0, pz, 0.018, h, 0.018, i % 2 ? '#7fae45' : '#93bf52')
        q.ico(px, h, pz, 0.06, ['#6fa53c', '#86b84a'], {squash: 1.3, jag: 0.2, seed: i})
      }
    })
    s.as({season: 'czysty'}, q => {
      q.box(-0.34, 0, 0.44, 0.11, 0.12, 0.09, '#f4f1ea', {taper: 0.85}).box(-0.34, 0.11, 0.45, 0.09, 0.08, 0.08, '#f4f1ea')
      for (const m of [-1, 1])
        q.box(-0.34 + m * 0.038, 0.18, 0.44, 0.03, 0.03, 0.02, '#26262e')
          .box(-0.34 + m * 0.02, 0.14, 0.49, 0.022, 0.02, 0.008, '#26262e')
          .box(-0.34 + m * 0.06, 0.03, 0.47, 0.03, 0.06, 0.05, '#26262e')
    })
    s.box(-0.27, 0.05, 0.48, 0.012, 0.18, 0.012, '#7fae45')
    shine(s, 0.1, 0.36, 0.9, '#ffb765', 0.8)
  },
  true
)

/** Biały dom z tarasem: niebieskie okiennice i cień tylko w cenniku */
export const srodziemny = odmiany(
  3,
  (s, v, random) => {
    patch(s, 0, 0, 0.99, 0.99, '#e2d5b4', 0)
    paving(s, -0.05, 0.32, 0.86, 0.3, 0.14, '#d9cbab', 0)
    const white = '#f6f1e6'
    const blue = nth(['#2f78b8', '#2f8a8a', '#c9683a'], v)
    const okna: Pane = {frame: white, shutters: blue, bars: [1, 1], lit: 0.8}
    shell(s, -0.02, 0, -0.14, 0.82, 0.48, 0.6, white)
    flatRoof(s, -0.02, 0.48, -0.14, 0.82, 0.6, white, {h: 0.09, over: 0, floor: '#d9a07a'})
    shell(s, -0.22, 0.48, -0.24, 0.42, 0.42, 0.4, white)
    // Kopuła na jednym, taras na drugim, a pranie i tak wisi od frontu
    if (v === 0) {
      s.cylinder(-0.22, 0.9, -0.24, 0.19, 0.06, white, {sides: 10})
      s.lathe(
        -0.22,
        0.96,
        -0.24,
        [
          [0.18, 0],
          [0.155, 0.09],
          [0.09, 0.16],
          [0, 0.185]
        ],
        ['#2f78b8', '#3f8ac9', '#4f9ad6'],
        10
      )
      s.box(-0.22, 1.14, -0.24, 0.02, 0.07, 0.02, white)
    } else if (v === 1) flatRoof(s, -0.22, 0.9, -0.24, 0.42, 0.4, white, {h: 0.07, over: 0, floor: '#d9a07a'})
    else hipRoof(s, -0.22, 0.9, -0.24, 0.42, 0.14, 0.4, '#c9683a', 0.1, 0.05)
    const f = wallOf(-0.02, -0.14, 0.82, 0.6, 0)
    door(s, f, -0.05, blue, {wide: 0.18, h: 0.4, frame: '#e6dcc4', step: true})
    pane(s, f, -0.27, 0.15, 0.13, 0.18, random, {...okna, flowers: true})
    pane(s, f, 0.27, 0.15, 0.13, 0.18, random, okna)
    const up = wallOf(-0.22, -0.24, 0.42, 0.4, 0, 0.48)
    door(s, up, 0.08, blue, {wide: 0.16, h: 0.34, step: false})
    pane(s, up, -0.1, 0.12, 0.1, 0.16, random, okna)
    for (const k of [1, 3] as const) panes(s, wallOf(-0.02, -0.14, 0.82, 0.6, k), [-0.12, 0.14], [0.15], 0.12, 0.17, random, okna)
    pane(s, wallOf(-0.22, -0.24, 0.42, 0.4, 3, 0.48), 0, 0.12, 0.12, 0.16, random, okna)
    // Schody na taras po ścianie
    for (let i = 0; i < 6; i++) s.box(0.45, 0, 0.16 - i * 0.09, 0.09, 0.08 * (i + 1), 0.09, white, {top: '#e0b48a'})
    // Pergola z bugenwillą
    for (const [px, pz] of [
      [0.04, 0.1],
      [0.34, 0.1],
      [0.34, -0.36]
    ] as const)
      s.box(px, 0.5, pz, 0.022, 0.4, 0.022, '#b98a5a')
    for (let i = 0; i < 5; i++) s.box(0.19, 0.9, 0.1 - i * 0.11, 0.4, 0.016, 0.022, '#b98a5a', {bottom: true})
    s.as({season: 'kwiat', hue: 3, sway: 0.12}, q => {
      for (const [px, py, pz, r] of [
        [0.34, 0.92, 0.08, 0.075],
        [0.24, 0.95, 0.02, 0.06],
        [0.36, 0.78, 0.1, 0.05],
        [-0.4, 0.42, 0.18, 0.07],
        [-0.42, 0.28, 0.19, 0.05]
      ] as const)
        q.ico(px, py, pz, r, ['#d0407f', '#e0609a', '#c23470'], {jag: 0.2, seed: Math.round(px * 40)})
    })
    table(s, 0.16, -0.12, T.biel, 0.495)
    for (const [px, pz] of [
      [0.12, 0.42],
      [0.4, 0.4],
      [-0.42, 0.4]
    ] as const) {
      s.box(px, 0, pz, 0.08, 0.07, 0.08, '#c9683a', {taper: 1.2})
      kepa(s, px, 0.07, pz, 0.055, Math.round(px * 20))
    }
    for (const [dx, dy] of [
      [0.03, 0.02],
      [-0.03, 0.04]
    ] as const)
      s.box(0.4 + dx, 0.1 + dy, 0.44, 0.022, 0.024, 0.022, '#f0c92a')
    // Kot właściciel
    s.as({season: 'czysty'}, q =>
      q
        .box(0.2, 0.012, 0.36, 0.04, 0.05, 0.08, '#d9823a')
        .box(0.2, 0.05, 0.41, 0.04, 0.045, 0.04, '#d9823a')
        .box(0.2, 0.02, 0.31, 0.014, 0.09, 0.014, '#b8682a')
    )
    shine(s, 0, 0.32, 0.9, '#ffd9a0', 0.8)
  },
  true
)

/** Dom ze słomy na wydmach: dmuchać tylko delikatnie */
export const slomiany = odmiany(
  3,
  (s, v) => {
    patch(s, 0, 0, 0.99, 0.99, '#eed9a0', 0, 'zwykly')
    s.as({season: 'zwykly'}, q =>
      q
        .ico(-0.36, 0, 0.3, 0.12, ['#f0dcaa', '#e6ce96'], {squash: 0.45, flat: 0, seed: v})
        .ico(0.34, 0, -0.36, 0.14, ['#f0dcaa', '#e6ce96'], {squash: 0.4, flat: 0, seed: v + 2})
    )
    const straw = nth(['#d1ab58', '#c29a4e', '#dcb868'], v)
    const [x, z, y] = [-0.06, -0.12, 0.1]
    for (const [px, pz] of [
      [-0.34, 0.24],
      [0.22, 0.24],
      [-0.34, -0.38],
      [0.22, -0.38]
    ] as const)
      s.box(px, 0, pz, 0.04, y, 0.04, '#8a6a42')
    s.box(x, y, -0.04, 0.68, 0.04, 0.76, '#a8855a', {top: '#caa676', bottom: true})
    // Wigwam-stodoła: strome połacie prawie do podłogi
    const rows = 5
    const at = (m: number, k: number, pz: number): Vec => [x + m * 0.36 * (1 - k) ** 1.1, y + 0.1 + k * 0.92, pz]
    const [n, f] = [z - 0.27, z + 0.27]
    for (const m of [1, -1])
      for (let i = 0; i < rows; i++) {
        const [k0, k1] = [i / rows, (i + 1) / rows]
        const flare = 0.03
        const a = at(m, k0, f + 0.05)
        const b = at(m, k0, n - 0.05)
        const [c, e] = [at(m, k1, n - 0.05), at(m, k1, f + 0.05)]
        const A: Vec = [a[0] + m * flare, a[1] - 0.02, a[2]]
        const B: Vec = [b[0] + m * flare, b[1] - 0.02, b[2]]
        const paint = shade(straw, 0.82 + i * 0.07)
        if (m > 0) s.quad(A, B, c, e, paint).quad(B, A, at(m, k0, f), at(m, k0, n), shade(straw, 0.45))
        else s.quad(B, A, e, c, paint).quad(A, B, at(m, k0, n), at(m, k0, f), shade(straw, 0.45))
      }
    const q = wall(x, f, 0, y + 0.04)
    const wide = (h: number): number => 0.36 * (1 - Math.max(0, h - 0.06) / 0.92) ** 1.1
    for (const [plane, m] of [
      [f, 1],
      [n, -1]
    ] as const)
      for (let i = 0; i < 6; i++) {
        const [h0, h1] = [i * 0.155 + 0.01, (i + 1) * 0.155 + 0.01]
        const [w0, w1] = [wide(h0), wide(Math.min(0.97, h1))]
        const p = (a: number, h: number): Vec => [x + a * m, y + 0.04 + h, plane]
        s.quad(p(-w0, h0), p(w0, h0), p(w1, h1), p(-w1, h1), i % 2 ? '#c9a468' : '#b8925a')
      }
    door(s, q, 0, nth(['#2f8a9a', '#d8604a', '#e0b32c'], v), {wide: 0.18, h: 0.38, step: false})
    krag(s, q, 0, 0.6, 0.075, '#f2e6c4', 0.006)
    krag(s, q, 0, 0.6, 0.058, '#e8c27a', 0.01, 1)
    schodki(s, wallOf(x, -0.04, 0.68, 0.76, 0), 0, 0.2, y + 0.03, 2, '#a8855a', 0.05)
    for (const m of [-1, 1]) beam(s, [x, y + 0.98, z], [x + m * 0.1, y + 1.12, f + 0.06], 0.02, 0.02, '#8a6a42')
    // Hamak między palmami i kokos, którym można oberwać
    palma(s, 0.36, 0.02, 0.86, v + 1)
    palma(s, 0.4, 0.4, 0.66, v + 4)
    const [h1, h2] = [
      [0.36, 0.27, 0.05],
      [0.4, 0.25, 0.38]
    ] as const
    s.as({season: 'czysty', sway: 0.15}, g => {
      const mid = (t: number, side: number): Vec => [
        h1[0] + (h2[0] - h1[0]) * t + side - 0.02,
        0.27 - Math.sin(t * Math.PI) * 0.12,
        h1[2] + (h2[2] - h1[2]) * t
      ]
      for (let i = 0; i < 4; i++) {
        const [t, u] = [i / 4, (i + 1) / 4]
        const [k, l] = [Math.sin(t * Math.PI) * 0.06, Math.sin(u * Math.PI) * 0.06]
        const c = i % 2 ? '#f2eee4' : '#d8604a'
        g.quad(mid(t, -k), mid(u, -l), mid(u, l), mid(t, k), c).quad(mid(t, k), mid(u, l), mid(u, -l), mid(t, -k), shade(c, 0.8))
      }
    })
    s.box(-0.3, 0, 0.42, 0.018, 0.36, 0.05, '#f2eee4', {taper: 0.6}).box(-0.3, 0.1, 0.42, 0.022, 0.05, 0.052, '#d8604a')
    s.ico(0.2, 0.03, 0.42, 0.03, '#7a5238').ico(0.26, 0.03, 0.45, 0.028, '#8c6239')
    for (let i = 0; i < 6; i++)
      s.as({sway: 0.45, season: 'trawa'}, g =>
        g.box(-0.44 + (i % 3) * 0.04, 0.02, 0.26 + (i >> 1) * 0.05, 0.012, 0.13 + (i % 2) * 0.05, 0.012, '#b3b36a', {taper: 0.2})
      )
    shine(s, -0.05, 0.32, 0.8, '#ffc27a', 0.7)
  },
  true
)

/** Dom z kontenerów: przypłynął z Chin, dopłynął do szwagra */
export const kontenerowy = odmiany(
  3,
  (s, v, random) => {
    patch(s, 0, 0, 0.99, 0.99, '#b5b0a5', 0)
    lawn(s, -0.3, 0.36, 0.38, 0.26)
    const paint = nth(
      [
        ['#c9502f', '#2f6f8a', '#e0a92e'],
        ['#2f7a5a', '#d8d2c4', '#c9502f'],
        ['#3a4a6a', '#d98a3a', '#8fa9a0']
      ] as const,
      v
    )
    const box = (x: number, y: number, z: number, l: number, turn: number, c: string, end: 'szyba' | 'wrota'): void => {
      const one = new Shape()
      const [w, h, d] = [l, 0.4, 0.36]
      one.box(0, 0, 0, w, h, d, c, {top: shade(c, 0.8), bottom: true})
      for (const [i, q] of boki(0, 0, w, d).entries()) {
        const wide = i % 2 ? d : w
        const n = Math.round(wide / 0.07)
        if (i % 2 === 0)
          for (let k = 0; k < n; k++)
            if (k % 2) plate(one, q, ((k + 0.5) / n - 0.5) * wide, 0.03, wide / n, h - 0.06, shade(c, 0.86), 0.003)
        for (const py of [0, h - 0.03]) slab(one, q, 0, py, wide, 0.03, 0.008, shade(c, 0.75), {bottom: false})
        for (const m of [-1, 1]) slab(one, q, m * (wide / 2 - 0.015), 0, 0.03, h, 0.009, shade(c, 0.75), {bottom: false})
      }
      const e = wallOf(0, 0, w, d, 1)
      if (end === 'szyba') {
        glass(one, q => plate(q, e, 0, 0.04, d - 0.06, h - 0.08, '#9cc4d0', 0.01, 1))
        plate(one, e, 0, 0.04, 0.014, h - 0.08, '#33363f', 0.014)
      } else for (const a of [-0.1, -0.03, 0.04, 0.11]) slab(one, e, a, 0.03, 0.01, h - 0.06, 0.012, '#c9cdd0', {bottom: false})
      s.add(one, x, y, z, turn)
    }
    box(-0.02, 0, -0.26, 0.92, 0, paint[0], 'wrota')
    box(-0.24, 0, 0.12, 0.4, 0, paint[1], 'wrota')
    box(0.02, 0.4, -0.04, 0.9, -Math.PI / 2, paint[2], 'szyba')
    const f = wall(-0.24, 0.3, 0)
    glass(s, q => plate(q, f, 0, 0.05, 0.3, 0.29, '#9cc4d0', 0.012, 1))
    const g = wall(0.24, -0.08, 0)
    door(s, g, 0.02, '#33363f', {wide: 0.17, h: 0.37, step: true, lamp: true})
    pane(s, g, 0.17, 0.14, 0.09, 0.17, random, {frame: '#33363f'})
    panes(s, wall(0.2, -0.04, Math.PI / 2, 0.4), [-0.2, 0.12], [0.1], 0.14, 0.2, random, {frame: '#33363f', lit: 0.9})
    panes(s, wall(-0.16, -0.04, -Math.PI / 2, 0.4), [0], [0.1], 0.3, 0.2, random, {frame: '#33363f', bars: [1, 0], lit: 0.9})
    for (const px of [-0.12, 0.16]) s.box(px, 0, 0.36, 0.035, 0.4, 0.035, '#33363f')
    // Taras na dachu dolnego kontenera
    const top = 0.4
    for (const [ax, az, bx, bz] of [
      [0.44, -0.44, 0.44, -0.08],
      [0.2, -0.08, 0.44, -0.08]
    ] as const) {
      beam(s, [ax, top + 0.15, az], [bx, top + 0.15, bz], 0.014, 0.014, '#33363f')
      for (let i = 0; i <= 3; i++) s.box(ax + ((bx - ax) * i) / 3, top, az + ((bz - az) * i) / 3, 0.012, 0.15, 0.012, '#33363f')
    }
    parasol(s, 0.32, -0.27, 0.11, '#e0a92e', T.biel, 0.3, top)
    kepa(s, -0.4, 0.4, -0.3, 0.07, 3)
    kepa(s, -0.36, 0.4, 0.14, 0.07, 5)
    s.box(0.02, 0.8, -0.2, 0.18, 0.012, 0.3, '#2a4a80')
    letters(s, wall(0.2, -0.04, Math.PI / 2, 0.4), 'M4', 0.32, 0.2, 0.12, T.biel, {bold: 1.6})
    bench(s, 0.26, 0.42, 0)
    drzewko(s, -0.42, 0.42, 0.42, v)
    figure(s, -0.06, 0.42, 0.33, paint[0], {hair: '#33343c'})
    shine(shine(s, -0.24, 0.42, 0.8, '#ffe0b0', 0.8), 0.02, 0.5, 0.7, '#ffe0b0', 0.5)
  },
  false
)

/** Dom w bunkrze: grube ściany, więc sąsiadów nie słychać; zapasów ogórków na sto lat */
export const schron = odmiany(
  2,
  (s, v) => {
    ogrod(s, v)
    const c = nth(['#a5a294', '#8f9484'], v)
    const z = -0.12
    // Skarpa z trawą po bokach
    s.as({season: 'trawa'}, q =>
      bryla(
        q,
        [
          {plan: prostokat(0.98, 0.72, 0, z), y: 0},
          {plan: prostokat(0.86, 0.64, 0, z), y: 0.24},
          {plan: prostokat(0.72, 0.56, 0, z), y: 0.4}
        ],
        (i, k) => nth(['#6d9440', '#7aa348', '#88b04f'], i + (k % 2))
      )
    )
    bryla(
      s,
      [
        {plan: sciety(0.7, 0.62, 0.1, 0, z + 0.05), y: 0},
        {plan: sciety(0.64, 0.56, 0.1, 0, z + 0.05), y: 0.5}
      ],
      (i, k) => shade(c, 0.94 + (k % 3) * 0.05)
    )
    // Kaptur wygląda jak grzyb i to jedyny grzyb w piwnicy
    plyta(s, sciety(0.8, 0.7, 0.14, 0, z + 0.05), 0.5, 0.09, shade(c, 1.05), '#7fa648')
    bryla(
      s,
      [
        {plan: kolo(8, 0.19, -0.1, z), y: 0.59},
        {plan: kolo(8, 0.15, -0.1, z), y: 0.76}
      ],
      () => c
    )
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2
      const q = wall(-0.1 + Math.sin(a) * 0.163, z + Math.cos(a) * 0.163, a)
      plate(s, q, 0, 0.64, 0.1, 0.035, '#ffcf8a', 0.012, 1)
    }
    const f = wall(0, z + 0.05 + 0.3, 0)
    // Odciski szalunku i napisy z epoki
    for (let i = 1; i < 6; i++) plate(s, {...f, z: f.z + 0.002}, 0, i * 0.08, 0.46, 0.006, shade(c, 0.8), 0.002)
    slab(s, f, 0, 0, 0.28, 0.45, 0.03, shade(c, 0.8), {bottom: false})
    slab(s, {...f, z: f.z + 0.03}, 0, 0.01, 0.2, 0.38, 0.02, '#5f6f52', {bottom: false})
    const g = {...f, z: f.z + 0.05}
    krag(s, g, 0, 0.21, 0.055, '#c9372c', 0.012, 0, 8)
    krag(s, g, 0, 0.21, 0.035, '#5f6f52', 0.015, 0, 8)
    plate(s, g, 0, 0.2, 0.1, 0.014, '#c9372c', 0.018)
    plate(s, g, 0, 0.16, 0.014, 0.1, '#c9372c', 0.019)
    for (const m of [-0.19, 0.19]) {
      slab(s, f, m, 0.24, 0.1, 0.09, 0.02, shade(c, 0.8))
      plate(s, {...f, z: f.z + 0.02}, m, 0.27, 0.075, 0.03, '#ffcf8a', 0.004, 1)
    }
    letters(s, f, nth(['M3', 'M7'], v), 0.19, 0.42, 0.06, '#e9e2cf')
    // Peryskop patrzy, czy listonosz idzie z poleconym
    s.box(0.18, 0.59, z - 0.05, 0.05, 0.3, 0.05, '#5a626f').box(0.18, 0.87, z - 0.02, 0.06, 0.06, 0.11, '#5a626f', {bottom: true})
    glass(s, q => plate(q, wall(0.18, z + 0.036, 0), 0, 0.88, 0.045, 0.04, '#9cc4d0', 0.004, 1))
    rura(s, 0.24, 0.55, z - 0.2, 0.2)
    // Siatka maskująca na meblach ogrodowych
    parasol(s, 0.33, 0.33, 0.13, '#6f7f4a', '#8a8f5a', 0.36)
    table(s, 0.33, 0.33, '#8a8f5a')
    for (let i = 0; i < 6; i++)
      s.box(-0.42 + (i % 3) * 0.085, (i > 2 ? 1 : 0) * 0.05, 0.3 + (i > 2 ? 0.01 : 0), 0.08, 0.05, 0.06, nth(['#b9a77c', '#a8966c'], i), {
        taper: 0.85
      })
    s.box(-0.36, 0, 0.43, 0.04, 0.055, 0.035, '#4f6f8a')
      .box(-0.36, 0.055, 0.43, 0.035, 0.03, 0.03, '#f0c39a')
      .box(-0.36, 0.08, 0.43, 0.045, 0.025, 0.045, '#5f6f52', {taper: 0.7})
    flowers(s, 0.02, 0.44, 0.2, 0.07, v + 2)
    patch(s, 0, 0.32, 0.2, 0.18, '#b3aca0')
    shine(s, 0, 0.3, 0.7, '#ffc27a', 0.6)
  },
  true
)

/** Amsterdamska wąska: podatek był od szerokości, więc fortepian wchodzi oknem */
export const waska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#a8695a')
  const z = -0.1
  for (const [i, x] of [-0.248, 0.248].entries()) {
    const kind = (v + i) % 3
    const paint = nth(['#7a3f34', '#3f4650', '#b5683f', '#5a6a58', '#cfc3a8'], v * 2 + i * 3)
    const [w, d] = [0.488, 0.68]
    const n = i ? 3 : 4
    const h = 0.5 + n * 0.42
    const one = new Shape()
    shell(one, x, 0, z, w, h, d, paint)
    const [f, , b] = boki(x, z, w, d)
    const okna: Pane = {frame: '#f2ecdc', bars: [1, 1], lit: 0.75}
    door(one, f, i ? 0.13 : -0.13, nth(['#2f5a46', '#33506b', '#8a3f34'], v + i), {wide: 0.17, h: 0.42, frame: '#f2ecdc', step: true})
    pane(one, f, i ? -0.08 : 0.08, 0.12, 0.2, 0.28, random, {...okna, bars: [2, 1], lit: 1})
    slab(one, f, 0, 0.47, w - 0.01, 0.025, 0.025, '#f2ecdc')
    for (let r = 0; r < n; r++) {
      panes(one, f, [-0.15, 0, 0.15], [0.55 + r * 0.42], 0.1, 0.27 - r * 0.02, random, okna)
      panes(one, b, [-0.12, 0.12], [0.55 + r * 0.42], 0.11, 0.22, random, okna)
    }
    gableRoof(one, x, h, z - 0.04, w, 0.36, d - 0.1, '#5a4a44', {along: 'z', wall: paint, eave: 0, verge: 0})
    // Szczyt: dzwon, schodki albo szyja
    const t = 0.05
    const gz = z + d / 2 - t / 2
    const steps: readonly (readonly [number, number])[] =
      kind === 0
        ? [
            [0.48, 0.1],
            [0.36, 0.1],
            [0.25, 0.1],
            [0.14, 0.12]
          ]
        : kind === 1
          ? [
              [0.46, 0.07],
              [0.38, 0.06],
              [0.28, 0.18],
              [0.2, 0.1]
            ]
          : [
              [0.44, 0.08],
              [0.24, 0.28],
              [0.3, 0.05]
            ]
    let y = h
    for (const [wide, tall] of steps) {
      one.box(x, y, gz, wide, tall, t, paint)
      one.box(x, y + tall, gz, wide + 0.02, 0.018, t + 0.02, '#f2ecdc', {bottom: true})
      y += tall + 0.012
    }
    if (kind === 2)
      one
        .tri([x - 0.15, y, gz + t / 2], [x + 0.15, y, gz + t / 2], [x, y + 0.1, gz + t / 2], '#f2ecdc')
        .tri([x + 0.15, y, gz - t / 2], [x - 0.15, y, gz - t / 2], [x, y + 0.1, gz - t / 2], '#f2ecdc')
    lukowe(one, wall(x, gz + t / 2, 0), 0, h + 0.1, 0.085, 0.1, '#f2ecdc', random, 1)
    // Hak, na którym od wtorku wisi fortepian
    one.box(x, h + 0.33, gz + 0.12, 0.025, 0.03, 0.24, '#4a3a30', {bottom: true})
    // Domy pochylają się nad ulicą, żeby fortepian nie zbił szyb
    const lean = i ? 0.02 : 0.028
    const {position: p} = one
    for (let k = 0; k < p.length; k += 3) p[k + 2] = p[k + 2]! + p[k + 1]! * lean
    s.add(one)
    if (i === v % 2) {
      const [px, pz] = [x, gz + 0.22 + h * lean]
      stick(s, [px, h + 0.34, pz], [px, 1.36, pz], 0.005, '#d9cba8')
      s.box(px, 1.2, pz, 0.2, 0.08, 0.1, '#22222a', {bottom: true}).box(px, 1.28, pz - 0.03, 0.2, 0.09, 0.04, '#22222a')
      s.box(px, 1.235, pz + 0.055, 0.17, 0.012, 0.03, T.biel, {bottom: true})
      for (const m of [-0.08, 0.08]) s.box(px + m, 1.1, pz, 0.014, 0.1, 0.014, '#22222a', {bottom: true})
    }
  }
  // Rowery: jedyny środek transportu, który tu parkuje
  for (const [i, x] of [-0.4, -0.02, 0.4].entries()) {
    for (const k of [-0.055, 0.055]) {
      const q = wall(x + k, 0.42, 0)
      krag(s, q, 0, 0.055, 0.046, '#26262e', 0, 0, 8)
      krag(s, q, 0, 0.055, 0.034, '#c4aba0', 0.003, 0, 8)
      krag(s, wall(x + k, 0.418, Math.PI), 0, 0.055, 0.046, '#26262e', 0, 0, 8)
    }
    beam(s, [x - 0.055, 0.055, 0.42], [x - 0.02, 0.12, 0.42], 0.01, 0.01, nth(['#c9372c', '#2f78b0', '#e0b32c'], i))
    beam(s, [x - 0.02, 0.12, 0.42], [x + 0.04, 0.12, 0.42], 0.01, 0.01, nth(['#c9372c', '#2f78b0', '#e0b32c'], i))
    beam(s, [x + 0.055, 0.055, 0.42], [x + 0.038, 0.15, 0.42], 0.01, 0.01, '#26262e')
  }
  flowers(s, 0.2, 0.42, 0.16, 0.08, v, ['#d8453a', '#f0bf2a'])
  shine(s, 0, 0.42, 1, '#ffc98a', 0.8)
})

/** Brownstone: schody, na których rozstrzyga się pół osiedla */
export const brownstone = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.33, '#bdb8b0')
  const paint = nth(['#8a5442', '#7a4a3c', '#a06a50'], v)
  const trim = shade(paint, 1.28)
  const [z, w, d] = [-0.14, 0.985, 0.64]
  const h = 0.24 + 4 * 0.42
  shell(s, 0, 0, z, w, h, d, paint, '#94513f')
  const [f, , b] = boki(0, z, w, d)
  // Wykusz przez trzy piętra
  const bay = 0.26
  bryla(
    s,
    [0.24, 0.24 + 3 * 0.42].map(y => ({
      y,
      plan: [
        [bay - 0.12, z + d / 2 + 0.09],
        [bay + 0.12, z + d / 2 + 0.09],
        [bay + 0.19, z + d / 2],
        [bay - 0.19, z + d / 2]
      ] as const
    })),
    (i, k) => (i ? trim : shade(paint, k % 2 ? 0.92 : 1.05))
  )
  s.box(bay, 0, z + d / 2 + 0.02, 0.36, 0.24, 0.1, shade(paint, 0.85))
  const okna: Pane = {frame: trim, sill: trim, brow: trim, bars: [0, 1], lit: 0.75}
  const front = wall(bay, z + d / 2 + 0.09, 0, 0.24)
  for (let r = 0; r < 4; r++) {
    const y = 0.24 + r * 0.42
    if (r < 3) panes(s, front, [0], [r * 0.42 + 0.1], 0.15, 0.24, random, okna)
    else panes(s, f, [0.18, 0.36], [y + 0.1], 0.1, 0.22, random, okna)
    if (r) panes(s, f, [-0.34, -0.12], [y + 0.1], 0.11, 0.24, random, okna)
    panes(s, b, spread(4, 0.86), [y + 0.1], 0.11, 0.22, random, okna)
  }
  pane(s, wall(bay, z + d / 2 + 0.07, 0), 0, 0.06, 0.18, 0.12, random, {frame: trim, lit: 1})
  // Schody do drzwi na piętrze: sześć stopni i dwie poręcze
  const a = -0.24
  door(s, {...f, y: 0.24}, a, nth(['#2f4a3c', '#33343c', '#8a2f2a'], v), {wide: 0.2, h: 0.42, step: false, frame: trim, lamp: true})
  slab(s, f, a, 0.7, 0.34, 0.05, 0.09, trim)
  schodki(s, f, a, 0.26, 0.24, 5, trim, 0.056)
  for (const m of [-0.14, 0.14]) {
    beam(s, [a + m, 0.38, z + d / 2 + 0.02], [a + m, 0.17, z + d / 2 + 0.29], 0.016, 0.016, '#22222a')
    for (const t of [0.05, 0.16, 0.28]) s.box(a + m, 0.02, z + d / 2 + t, 0.012, 0.36 - t * 0.72, 0.012, '#22222a')
  }
  // Drabiny pożarowe z kotem
  for (let r = 2; r < 4; r++) {
    const y = 0.24 + r * 0.42
    balcony(s, f, -0.23, y + 0.03, 0.38, '#22222a', {deep: 0.11, h: 0.1, stuff: r === 2 ? 1 : 0})
    if (r === 3)
      for (const m of [-0.02, 0.05])
        beam(s, [-0.2 + m, y - 0.39, z + d / 2 + 0.09], [-0.32 + m, y + 0.02, z + d / 2 + 0.09], 0.01, 0.01, '#22222a')
  }
  slab(s, f, 0, h - 0.1, w, 0.06, 0.05, trim)
  for (let i = 0; i < 9; i++) slab(s, f, (i / 8 - 0.5) * 0.92, h - 0.04, 0.035, 0.05, 0.07, shade(paint, 0.8))
  slab(s, f, 0, h, w, 0.045, 0.1, trim)
  flatRoof(s, 0, h, z, w, d, shade(paint, 0.85), {h: 0.06, over: 0})
  s.cylinder(-0.26, h + 0.12, z - 0.08, 0.11, 0.24, '#8a6a4a', {sides: 8}).lathe(
    -0.26,
    h + 0.36,
    z - 0.08,
    [
      [0.13, 0],
      [0, 0.11]
    ],
    '#5a4a40',
    8
  )
  for (const [px, pz] of [
    [-0.33, -0.15],
    [-0.19, -0.15],
    [-0.33, -0.01],
    [-0.19, -0.01]
  ] as const)
    s.box(px, h, z + pz, 0.018, 0.14, 0.018, '#5a4a40')
  chimney(s, 0.34, h, z - 0.14, 0.22, '#8a4a38', 0.12)
  // Hydrant, na którym siedzi gołąb
  s.cylinder(0.12, 0, 0.43, 0.03, 0.09, '#c9372c', {sides: 6}).cylinder(0.12, 0.09, 0.43, 0.036, 0.024, '#a82a22', {sides: 6, r2: 0.014})
  s.box(0.12, 0.05, 0.43, 0.09, 0.022, 0.022, '#c9372c', {bottom: true})
  drzewko(s, 0.38, 0.4, 0.56, v + 1)
  figure(s, a, 0.38, 0.31, '#e0b32c', {y: 0.05, hair: '#33343c'})
  shine(s, a, 0.36, 0.9, '#ffc98a', 0.8)
})

/** Dom z przedmieścia: trawnik równy jak dywan i garaż większy niż salon */
export const przedmiescie = odmiany(3, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#8cc04e')
  const paint = nth(['#8fb0c4', '#f0e2b8', '#c9d3c0'], v)
  const roof = nth(['#5a5f6a', '#7a4f42', '#4f5a5a'], v)
  const [z, w, d] = [-0.42, 1.1, 0.78]
  const x = -0.3
  const clap = (q: ReturnType<typeof wall>, wide: number, h: number): void => {
    for (let k = 1; k * 0.07 < h; k++) plate(s, q, 0, k * 0.07, wide, 0.009, shade(paint, 0.86), 0.003)
  }
  s.box(x, 0, z, w + 0.04, 0.08, d + 0.04, '#a59f96')
  shell(s, x, 0.08, z, w, 0.86, d, paint)
  for (const [i, q] of boki(x, z, w, d, 0.08).entries()) clap(q, i % 2 ? d : w, 0.86)
  gableRoof(s, x, 0.94, z, w, 0.42, d, roof, {wall: paint, eave: 0.1, verge: 0.07})
  const f = wallOf(x, z, w, d, 0, 0.08)
  const okna: Pane = {frame: T.biel, shutters: nth(['#33506b', '#7a3b35', '#3f5a4a'], v), bars: [1, 1], lit: 0.8}
  panes(s, f, [-0.36, 0.36], [0.14], 0.17, 0.2, random, okna)
  panes(s, f, [-0.36, 0, 0.36], [0.54], 0.15, 0.2, random, okna)
  door(s, f, 0, nth(['#c9372c', '#2f5a7a', '#2f6a4a'], v), {wide: 0.2, h: 0.42, step: false, frame: T.biel, lamp: true})
  for (const k of [1, 3] as const)
    panes(s, wallOf(x, z, w, d, k, 0.08), [-0.2, 0.2], [0.14, 0.54], 0.13, 0.2, random, {frame: T.biel, bars: [1, 1]})
  panes(s, wallOf(x, z, w, d, 2, 0.08), spread(4, 1), [0.14, 0.54], 0.14, 0.2, random, {frame: T.biel, bars: [1, 1]})
  for (const m of [-0.27, 0.27]) dormer(s, x + m, 1, z + 0.24, 0.2, 0.18, 0.24, paint, roof, random)
  // Weranda z bujakiem na całą szerokość
  const pz = z + d / 2 + 0.17
  s.box(x, 0, pz, w, 0.08, 0.34, '#d8d2c6', {top: '#b9a68a'})
  for (let i = 0; i < 5; i++) s.box(x + (i / 4 - 0.5) * (w - 0.06), 0.08, pz + 0.14, 0.036, 0.42, 0.036, T.biel)
  canopy(s, wall(x, z + d / 2, 0), 0, 0.5, w + 0.06, 0.38, roof)
  for (const [l, r] of [
    [-0.52, -0.27],
    [-0.27, -0.12],
    [0.12, 0.27],
    [0.27, 0.52]
  ] as const)
    fence(s, x + l, pz + 0.14, x + r, pz + 0.14, 'prety', T.biel, 0.2)
  schodki(s, wall(x, pz + 0.17, 0), 0, 0.24, 0.08, 2, '#d8d2c6', 0.05)
  s.box(x - 0.36, 0.13, pz, 0.1, 0.02, 0.1, '#8a5a38').box(x - 0.36, 0.15, pz - 0.045, 0.1, 0.14, 0.014, '#8a5a38')
  // Garaż na dwa auta, z czego jedno stoi na podjeździe
  const [gx, gz, gw, gd] = [0.62, -0.34, 0.68, 0.74]
  shell(s, gx, 0, gz, gw, 0.54, gd, paint)
  gableRoof(s, gx, 0.54, gz, gw, 0.28, gd, roof, {along: 'z', wall: shade(paint, 1.08), eave: 0.06, verge: 0.07})
  const g = wallOf(gx, gz, gw, gd, 0)
  slab(s, g, 0, 0, 0.52, 0.42, 0.014, T.biel, {bottom: false})
  for (let k = 1; k < 4; k++) plate(s, g, 0, k * 0.105, 0.52, 0.01, '#cfcabe', 0.018)
  for (let i = 0; i < 4; i++) glass(s, q => plate(q, g, (i - 1.5) * 0.12, 0.335, 0.09, 0.055, T.szyba, 0.02, 0.7))
  slab(s, wall(gx, gz + gd / 2 + 0.08, 0), 0, 0.68, 0.17, 0.13, 0.014, T.biel)
  s.cylinder(gx, 0.7, gz + gd / 2 + 0.13, 0.045, 0.008, '#e5642c', {sides: 8})
  patch(s, gx, 0.5, 0.56, 0.96, '#c9c4ba', 1)
  parked(s, gx - 0.1, 0.56, Math.PI / 2, nth([2, 10, 4], v), 0.95)
  // Ścieżka, skrzynka, flaga i drzewo z huśtawką
  for (let i = 0; i < 5; i++) patch(s, x + Math.sin(i) * 0.03, 0.4 + i * 0.13, 0.16, 0.1, '#cfc8ba')
  s.box(0.24, 0, 0.92, 0.022, 0.2, 0.022, T.biel)
    .box(0.24, 0.2, 0.92, 0.07, 0.07, 0.13, '#3a4a6a', {bottom: true})
    .box(0.285, 0.22, 0.95, 0.01, 0.09, 0.02, '#c9372c')
  flagpole(s, x + 0.5, 0.36, 0.62, 0)
  tree(s, -0.74, 0.5, 1.15, v + 6)
  hedge(s, x - 0.5, 0.18, x - 0.18, 0.18, 0.15)
  hedge(s, x + 0.18, 0.18, x + 0.42, 0.18, 0.15)
  flowers(s, -0.02, 0.86, 0.34, 0.11, v + 2)
  if (v !== 1) trampoline(s, -0.72, -0.86, 0.1)
  figure(s, -0.26, 0.76, 0.33, '#e98fa8', {hair: '#c98a3f'})
  fence(s, -0.97, 0.965, -0.42, 0.965, 'sztachety', T.biel, 0.16)
  fence(s, -0.14, 0.965, 0.18, 0.965, 'sztachety', T.biel, 0.16)
  shine(shine(s, x, 0.25, 1, '#ffd9a0', 0.9), gx, 0.25, 0.8, '#ffd9a0', 0.6)
})

/** Willa z basenem: trzy białe pudełka, które kosztowały więcej niż dworzec */
export const willabasen = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#86bb4a')
  const white = '#f4f1ea'
  const wood = nth(['#b07a44', '#8a5a38'], v)
  paving(s, 0.1, 0.36, 1.7, 1.1, 0.24, '#d9d4c8', 0)
  // Parter ze szkła, piętro wisi nad tarasem
  s.box(-0.1, 0, -0.5, 1.6, 0.05, 0.86, '#cfcac0')
  glass(s, q => shell(q, -0.1, 0.05, -0.52, 1.42, 0.44, 0.72, '#7fa9b8', undefined))
  const g = wallOf(-0.1, -0.52, 1.42, 0.72, 0, 0.05)
  for (let i = 0; i <= 6; i++) slab(s, g, (i / 6 - 0.5) * 1.42, 0, 0.022, 0.44, 0.012, '#33363f', {bottom: false})
  glass(s, q => {
    for (let i = 0; i < 6; i++) plate(q, g, ((i + 0.5) / 6 - 0.5) * 1.42, 0.01, 0.2, 0.42, '#9cc4d0', 0.004, i === 1 ? 0 : 1)
  })
  s.as({season: 'czysty'}, q =>
    plate(plate(q, g, -0.32, 0.03, 0.3, 0.1, '#c9785c', 0.008, 0.5), g, 0.36, 0.1, 0.18, 0.12, '#2a2b33', 0.008)
  )
  s.box(0.5, 0.05, -0.62, 0.3, 0.44, 0.6, '#8f8a86')
  s.box(-0.1, 0.49, -0.44, 1.7, 0.07, 1, white, {bottom: true})
  shell(s, -0.34, 0.56, -0.4, 1.1, 0.42, 0.86, white)
  const u = wallOf(-0.34, -0.4, 1.1, 0.86, 0, 0.56)
  glass(s, q => plate(q, u, -0.14, 0.05, 0.66, 0.32, T.szyba, 0.01, 1))
  for (let i = 0; i < 9; i++) slab(s, u, 0.28 + i * 0.03, 0, 0.014, 0.42, 0.03, wood, {bottom: false})
  for (const k of [1, 3] as const) panes(s, wallOf(-0.34, -0.4, 1.1, 0.86, k, 0.56), [-0.2, 0.18], [0.08], 0.2, 0.26, random)
  panes(s, wallOf(-0.34, -0.4, 1.1, 0.86, 2, 0.56), [-0.3, 0.1], [0.08], 0.26, 0.2, random)
  attyka(s, prostokat(1.16, 0.92, -0.34, -0.4), 0.98, white, {h: 0.07, floor: '#b9b4a8'})
  s.quad([-0.92, 0.98, -0.86], [0.24, 0.98, -0.86], [0.24, 0.98, 0.06], [-0.92, 0.98, 0.06], shade(white, 0.75))
  glass(s, q => slab(q, wall(0.42, 0.06, 0, 0.56), 0, 0, 0.66, 0.13, 0.012, '#a9cdd8'))
  parasol(s, 0.5, -0.3, 0.15, T.czerwien, T.biel, 0.34, 0.56)
  table(s, 0.5, -0.3, T.biel, 0.56)
  // Basen ze skocznią i flaming, bo co to za basen bez flaminga
  pool(s, 0.28, 0.5, 1.06, 0.48)
  neon(
    s,
    q => {
      for (const px of [-0.1, 0.28, 0.66]) q.box(px, 0.036, 0.27, 0.05, 0.008, 0.012, '#bff2ff')
    },
    0.9
  )
  s.box(0.88, 0, 0.5, 0.1, 0.12, 0.12, white).box(0.79, 0.12, 0.5, 0.3, 0.016, 0.08, '#4f9ad0', {bottom: true})
  s.cylinder(0.16, 0.036, 0.52, 0.07, 0.026, '#ef8f9f', {sides: 8, top: '#f7b3bf'})
  s.tube(
    [
      [0.22, 0.05, 0.52],
      [0.25, 0.12, 0.52],
      [0.21, 0.15, 0.52]
    ],
    0.012,
    '#ef8f9f',
    {sides: 4}
  )
  for (const px of [-0.12, 0.14, 0.4]) {
    s.box(px, 0.03, 0.86, 0.09, 0.03, 0.17, white).quad(
      [px - 0.045, 0.06, 0.8],
      [px + 0.045, 0.06, 0.8],
      [px + 0.045, 0.13, 0.75],
      [px - 0.045, 0.13, 0.75],
      '#5aa9c2'
    )
    s.quad([px + 0.045, 0.06, 0.8], [px - 0.045, 0.06, 0.8], [px - 0.045, 0.13, 0.75], [px + 0.045, 0.13, 0.75], '#4a8aa2')
  }
  figure(s, 0.64, 0.86, 0.33, '#f0bf2a', {hair: '#33343c'})
  // Podjazd i auto, na które patrzą sąsiedzi
  patch(s, -0.68, 0.6, 0.44, 0.74, '#b9b4aa', 1)
  parked(s, -0.68, 0.58, Math.PI / 2, nth([13, 11], v), 0.95)
  door(s, wall(-0.68, -0.155, 0, 0.05), 0, wood, {wide: 0.2, h: 0.42, step: false})
  palma(s, 0.86, -0.12, 1.15, 3)
  palma(s, -0.9, 0.1, 0.9, 6)
  for (let i = 0; i < 5; i++) kepa(s, 0.92, 0, 0.16 + i * 0.16, 0.075, i)
  hedge(s, -0.4, 0.95, 0.9, 0.95, 0.17)
  globe(s, -0.42, 0.88, 0.4)
  shine(shine(s, -0.1, 0.1, 1.5, '#ffe0b0', 1), 0.28, 0.5, 1, '#8fe6ff', 0.9)
})

/** Japońska minka: wielka strzecha, staw z karpiami i buty zostają na progu */
export const minka = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#8ab35a')
  patch(s, 0.1, 0.5, 1.6, 0.8, '#e2dccb', 0)
  const [x, z, w, d, y] = [-0.12, -0.38, 1.24, 0.82, 0.12]
  const dark = '#5a4436'
  for (const px of [-0.7, -0.4, -0.12, 0.16, 0.46]) for (const pz of [-0.84, 0.14]) s.box(px, 0, pz, 0.06, y, 0.06, '#8f8a86')
  s.box(x, y, z + 0.03, w + 0.24, 0.04, d + 0.26, dark, {top: '#a8805a', bottom: true})
  shell(s, x, y + 0.04, z, w, 0.44, d, '#f1ead8')
  for (const [i, q] of boki(x, z, w, d, y + 0.04).entries()) {
    const wide = i % 2 ? d : w
    const n = i % 2 ? 4 : 6
    for (let k = 0; k <= n; k++) slab(s, q, (k / n - 0.5) * wide, 0, 0.034, 0.44, 0.014, dark, {bottom: false})
    for (const py of [0, 0.34]) slab(s, q, 0, py, wide, 0.026, 0.012, dark, {bottom: false})
    // Shoji: papierowe okna świecą cały wieczór
    for (let k = 0; k < n; k++) {
      if (i && (k + i) % 2) continue
      const a = ((k + 0.5) / n - 0.5) * wide
      const pw = wide / n - 0.05
      s.as({season: 'czysty'}, g => plate(g, q, a, 0.03, pw, 0.3, '#fbf3dc', 0.006, random() < 0.85 ? 0.9 : 0))
      plate(s, q, a, 0.03, 0.008, 0.3, dark, 0.009)
      for (const t of [0.1, 0.2]) plate(s, q, a, 0.03 + t, pw, 0.008, dark, 0.0095)
    }
  }
  // Strzecha w dwóch piętrach: dół kopertowy, góra jak złożone dłonie
  const straw = nth(['#8a7450', '#9c8a5a'], v)
  const ring = (rw: number, rd: number, py: number): {plan: ReturnType<typeof prostokat>; y: number} => ({
    plan: prostokat(rw, rd, x, z),
    y: py
  })
  bryla(
    s,
    [
      ring(w + 0.34, d + 0.34, y + 0.46),
      ring(w + 0.4, d + 0.4, y + 0.54),
      ring(w + 0.06, d + 0.02, y + 0.78),
      ring(w - 0.2, d - 0.34, y + 1.08),
      ring(w - 0.36, 0.1, y + 1.42)
    ],
    (i, k) => shade(straw, [0.62, 0.95, 1.05, 1.14, 0.8][i]! * (k % 2 ? 0.93 : 1))
  )
  wieko(s, prostokat(w + 0.34, d + 0.34, x, z), y + 0.46, shade(straw, 0.45), true)
  for (let i = 0; i < 6; i++) {
    const px = x - 0.36 + i * 0.145
    for (const m of [-1, 1]) beam(s, [px, y + 1.5, z - m * 0.05], [px, y + 1.3, z + m * 0.12], 0.028, 0.028, dark)
  }
  s.box(x, y + 1.42, z, w - 0.3, 0.035, 0.09, dark)
  schodki(s, wall(x, z + 0.03 + (d + 0.26) / 2, 0), 0, 0.36, y, 2, '#9a958c', 0.07)
  neon(
    s,
    q => {
      for (const px of [-0.3, 0.3])
        q.lathe(
          x + px,
          y + 0.24,
          z + d / 2 + 0.1,
          [
            [0.03, 0],
            [0.055, 0.05],
            [0.03, 0.12]
          ],
          '#ff8a5a',
          7
        )
    },
    0.6
  )
  // Staw, czerwony mostek i karpie, które znają rozkład jazdy
  s.as({gloss: 0.9, season: 'czysty'}, q => wieko(q, kolo(12, 0.4, 0.5, 0.58, 0.26), 0.03, '#3f8fa8'))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    s.ico(0.5 + Math.cos(a) * 0.42, 0.01, 0.58 + Math.sin(a) * 0.28, 0.05 + (i % 3) * 0.012, ['#a5a09a', '#8f8a86'], {squash: 0.7, seed: i})
  }
  for (const [px, pz, c] of [
    [0.36, 0.52, '#e5642c'],
    [0.62, 0.66, '#f4f1ea'],
    [0.66, 0.5, '#e5642c']
  ] as const)
    s.as({season: 'czysty'}, q => q.box(px, 0.028, pz, 0.08, 0.01, 0.026, c, {taper: 0.6}))
  const arc = (t: number): Vec => [0.5, 0.04 + Math.sin(t * Math.PI) * 0.13, 0.26 + t * 0.64]
  for (let i = 0; i < 5; i++) {
    beam(s, arc(i / 5), arc((i + 1) / 5), 0.17, 0.022, '#c9372c')
    for (const m of [-0.08, 0.08]) {
      const [p, q] = [arc(i / 5), arc((i + 1) / 5)]
      beam(s, [p[0] + m, p[1] + 0.11, p[2]], [q[0] + m, q[1] + 0.11, q[2]], 0.014, 0.018, '#a82a22')
      s.box(p[0] + m, p[1], p[2], 0.016, 0.12, 0.016, '#a82a22')
    }
  }
  // Kamienna latarnia, klon i ogród żwirowy w paski
  s.box(-0.02, 0, 0.42, 0.12, 0.03, 0.12, '#9a958c')
    .box(-0.02, 0.03, 0.42, 0.045, 0.16, 0.045, '#9a958c')
    .box(-0.02, 0.19, 0.42, 0.11, 0.02, 0.11, '#9a958c')
  s.box(-0.02, 0.21, 0.42, 0.07, 0.07, 0.07, '#ffd79a', {glow: 1}).lathe(
    -0.02,
    0.28,
    0.42,
    [
      [0.1, 0],
      [0, 0.07]
    ],
    '#8f8a86',
    4,
    Math.PI / 4
  )
  for (let i = 0; i < 6; i++) patch(s, -0.5, 0.36 + i * 0.075, 0.62, 0.022, '#cfc8b4', 1)
  s.ico(-0.62, 0.03, 0.5, 0.09, ['#8f8a86', '#a5a09a'], {squash: 0.8, seed: 4}).ico(-0.36, 0.02, 0.66, 0.06, ['#8f8a86', '#a5a09a'], {
    squash: 0.8,
    seed: 7
  })
  s.box(0.82, 0, -0.1, 0.05, 0.4, 0.05, '#6a4a38', {taper: 0.7})
  s.as({season: 'lisc', hue: 12, sway: 0.2}, q => {
    const list = v ? ['#e9a0b4', '#f2b9c6', '#df8fa8'] : ['#c2452f', '#d85a38', '#a83826']
    q.ico(0.8, 0.52, -0.1, 0.2, list, {jag: 0.16, squash: 0.7, seed: 3})
      .ico(0.68, 0.42, 0.02, 0.13, list, {jag: 0.16, squash: 0.7, seed: 5})
      .ico(0.88, 0.4, -0.24, 0.12, list, {jag: 0.16, squash: 0.7, seed: 8})
  })
  fence(s, -0.97, 0.95, -0.12, 0.95, 'prety', '#a8a05a', 0.2)
  fence(s, 0.2, 0.95, 0.97, 0.95, 'prety', '#a8a05a', 0.2)
  for (const px of [-0.12, 0.2]) s.box(px, 0, 0.95, 0.04, 0.5, 0.04, dark)
  s.box(0.04, 0.5, 0.95, 0.46, 0.035, 0.08, dark, {bottom: true}).box(0.04, 0.43, 0.95, 0.36, 0.022, 0.03, dark, {bottom: true})
  figure(s, -0.2, 0.72, 0.33, '#5a5f8a', {hair: '#33343c'})
  shine(shine(s, x, 0.3, 1.4, '#ffd08a', 1), -0.02, 0.45, 0.6)
})

/** Kamienica paryska na rogu: cynkowy dach, żeliwne balkony i rogalik w cenie czynszu */
export const kamparyska = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 1.99, 1.99, 0.25, '#bfb9ad')
  const stone = nth(['#e9dcc0', '#e2d3b4', '#efe6d2'], v)
  const zinc = nth(['#6f7f90', '#5f7080', '#7a828c'], v)
  const plan = [
    [-0.94, 0.62],
    [0.5, 0.62],
    [0.86, 0.26],
    [0.86, -0.92],
    [-0.94, -0.92]
  ] as const
  // Parter: kawiarnia, wyżej kamień i okna do podłogi
  let y = pietra(
    s,
    plan,
    0,
    1,
    {mur: shade(stone, 0.8), szklo: '#8fb6c4', co: 0.3, okno: 0.8, wys: 0.76, lit: 1, zebro: shade(stone, 0.92), zebroDeep: 0.02},
    random,
    0.56
  )
  y = pietra(
    s,
    plan,
    y,
    5,
    {mur: stone, szklo: '#4f7088', co: 0.225, okno: 0.44, wys: 0.72, lit: 0.7, pas: shade(stone, 1.06), pasDeep: 0.03},
    random
  )
  const grow = (k: number): (readonly [number, number])[] => {
    const inside = [
      [-1, 1],
      [0.42, 1],
      [1, 0.42],
      [1, -1],
      [-1, -1]
    ] as const
    return plan.map(([px, pz], i) => [px + inside[i]![0] * k, pz + inside[i]![1] * k] as const)
  }
  plyta(s, grow(0.05), 0.54, 0.05, shade(stone, 1.08))
  plyta(s, grow(0.09), y, 0.06, shade(stone, 1.08))
  // Balkony z żeliwa na drugim i ostatnim piętrze, jak każe przepis
  for (const row of [0, 4]) {
    const by = 0.56 + row * 0.42
    for (const [i, {w, wide}] of scianyPlanu(plan, by).entries()) {
      if (i > 2) continue
      slab(s, w, 0, 0, wide + 0.06, 0.028, 0.1, shade(stone, 1.05))
      slab(s, w, 0, 0.14, wide + 0.06, 0.014, 0.014, '#26262e', {from: 0.086})
      const n = Math.round(wide / 0.06)
      for (let k = 0; k <= n; k++) plate(s, w, (k / n - 0.5) * wide, 0.028, 0.012, 0.12, '#26262e', 0.096)
    }
  }
  // Mansarda z cynku i lukarny
  bryla(
    s,
    [
      {plan: grow(0.02), y: y + 0.06},
      {plan: grow(-0.12), y: y + 0.46},
      {plan: grow(-0.42), y: y + 0.6}
    ],
    (i, k) => shade(zinc, 0.94 + ((i + k) % 2) * 0.08)
  )
  for (const px of [-0.7, -0.4, -0.1, 0.2]) dormer(s, px, y + 0.07, 0.59, 0.17, 0.24, 0.2, stone, zinc, random)
  const side = new Shape()
  for (const px of [-0.4, 0, 0.4]) dormer(side, px, 0, 0, 0.17, 0.24, 0.2, stone, zinc, random)
  s.add(side, 0.83, y + 0.07, -0.34, Math.PI / 2)
  // Róg z kopułką
  s.cylinder(0.62, y + 0.06, 0.38, 0.2, 0.34, stone, {sides: 8, turn: Math.PI / 8})
  lukowe(s, wall(0.62 + 0.13, 0.38 + 0.13, Math.PI / 4, y + 0.06), 0, 0.08, 0.1, 0.12, T.biel, random, 1)
  s.lathe(
    0.62,
    y + 0.4,
    0.38,
    [
      [0.23, 0],
      [0.2, 0.1],
      [0.12, 0.22],
      [0.03, 0.28],
      [0, 0.46]
    ],
    [shade(zinc, 0.9), zinc, shade(zinc, 1.1), '#c9a43f'],
    8,
    Math.PI / 8
  )
  for (const [px, pz] of [
    [-0.6, -0.4],
    [0.1, -0.5],
    [-0.2, 0.05]
  ] as const) {
    s.box(px, y + 0.5, pz, 0.3, 0.26, 0.11, '#c9b08a')
    for (let k = 0; k < 4; k++) s.cylinder(px - 0.1 + k * 0.068, y + 0.76, pz, 0.02, 0.07, '#a8553f', {sides: 5})
  }
  // Kawiarnia na rogu: markizy, stoliki i kelner, który widzi, ale nie podejdzie
  const red = nth(['#a82f2a', '#2f5a46', '#2f4a7a'], v)
  for (const px of [-0.72, -0.38, 0.24]) canopy(s, wall(px, 0.62, 0), 0, 0.42, 0.3, 0.18, red)
  const corner = wall(0.68, 0.44, Math.PI / 4)
  canopy(s, corner, 0, 0.42, 0.42, 0.2, red)
  door(s, corner, 0, red, {wide: 0.2, h: 0.4, step: false})
  door(s, wall(-0.07, 0.62, 0), 0, '#3f5a4a', {wide: 0.22, h: 0.44, frame: shade(stone, 1.1)})
  neon(s, q => letters(q, wall(0.24, 0.62, 0), 'CAFE', 0, 0.5, 0.075, '#ffd27a', {out: 0.19}), 0.9)
  for (const [px, pz] of [
    [0.24, 0.86],
    [-0.38, 0.87],
    [0.84, 0.74]
  ] as const)
    table(s, px, pz, T.biel)
  parasol(s, -0.72, 0.88, 0.15, red, T.biel, 0.38)
  figure(s, 0.46, 0.8, 0.33, '#26262e', {hair: '#5a3f2c'})
  drzewko(s, -0.86, 0.84, 0.62, 3)
  globe(s, 0.06, 0.9, 0.5)
  shine(shine(s, 0.6, 0.7, 1.6, '#ffcf90', 1.1), -0.5, 0.8, 1.3, '#ffcf90', 0.9)
})
