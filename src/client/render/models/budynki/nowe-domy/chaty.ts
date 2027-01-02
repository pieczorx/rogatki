import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bush,
  door,
  fence,
  figure,
  flowers,
  glass,
  lawn,
  letters,
  neon,
  nth,
  on,
  pane,
  panes,
  patch,
  plate,
  shell,
  shine,
  slab,
  T,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {stick, turned} from '../../tools.ts'
import {cegla, kepa, krag, kura, odmiany, opona, placek, slupek, szczapy, sznur} from '../czesci.ts'
import {beka, czesc, ognisko, okragla, smuzka, wycinanka} from '../uslugi/klocki.ts'

// Pierwsze domy jaskiniowca: patyki, karton i dziura w skale. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2
const LAKA = ['#8fb04c', '#98b355', '#86a848'] as const
const dzialka = (s: Shape, v: number): Shape => lawn(s, 0, 0, 0.99, 0.99, nth(LAKA, v))
const KAMIEN = ['#8f8d8a', '#a39f98', '#7d7b7a', '#b0aba2'] as const

/** Maczuga wbita w ziemię albo oparta o ścianę */
const maczuga = (s: Shape, x: number, z: number, lean = 0.25): Shape => {
  const q = new Shape()
  q.lathe(
    0,
    0,
    0,
    [
      [0.018, 0],
      [0.022, 0.12],
      [0.05, 0.24],
      [0.056, 0.32],
      [0.03, 0.37],
      [0, 0.375]
    ],
    [T.drewnoC, T.drewno, T.drewno, T.drewnoJ, T.drewnoJ],
    6
  )
  for (let i = 0; i < 3; i++) q.ico(cos(i * 2.1) * 0.05, 0.28 + i * 0.02, sin(i * 2.1) * 0.05, 0.016, '#e8e4d8')
  return s.add(turned(q, 0, 0, lean), x, 0, z)
}

/** Szałas: patyki, liście i ognisko, które robi za salon */
export const szalas = odmiany(
  3,
  (s, v) => {
    dzialka(s, v)
    placek(s, 0, 0.14, 0.36, '#97805a', v + 2)
    const [z0, z1, h, w] = [0.08, -0.42, 0.52, 0.3]
    const q = new Shape()
    // Dwie połacie z gałęzi, front otwarty. Nie są liśćmi na drzewie: te zimą się kurczą, więc dach wpadałby do środka.
    for (const m of [-1, 1]) {
      q.as({season: 'igly'}, p => {
        for (let r = 0; r < 4; r++)
          for (let i = 0; i < 4; i++) {
            const [t0, t1] = [r / 4, (r + 1) / 4 + 0.05]
            const [a, b] = [z1 + ((z0 - z1) * i) / 4, z1 + ((z0 - z1) * (i + 1)) / 4]
            const at = (t: number, z: number): Vec => [m * w * (1 - t) + m * 0.03, h * t + 0.02 - (r % 2) * 0.012, z]
            const c = nth(['#6f8f3a', '#7fa044', '#5f8034', '#8aa84c', '#94863e'], i * 2 + r * 3 + v)
            if (m > 0) p.quad(at(t0, a), at(t1, a), at(t1, b), at(t0, b), c)
            else p.quad(at(t0, b), at(t1, b), at(t1, a), at(t0, a), c)
          }
      })
      q.quad([m * w, 0, m > 0 ? z0 : z1], [0, h, m > 0 ? z0 : z1], [0, h, m > 0 ? z1 : z0], [m * w, 0, m > 0 ? z1 : z0], '#4a3a24')
    }
    q.tri([w, 0, z1], [-w, 0, z1], [0, h, z1], '#5f6f34')
    for (const z of [z0 + 0.02, z1]) for (const m of [-1, 1]) stick(q, [m * (w + 0.05), 0, z], [-m * 0.07, h + 0.13, z], 0.018, T.drewnoC)
    stick(q, [0, h + 0.03, z0 + 0.07], [0, h + 0.03, z1 - 0.05], 0.018, T.drewno)
    // Skóra na posłaniu i sucha ziemia pod dachem
    q.as({season: 'czysty'}, p =>
      p
        .quad([-w, 0.016, z0], [w, 0.016, z0], [w, 0.016, z1], [-w, 0.016, z1], '#7d6844')
        .box(0, 0.005, -0.12, 0.34, 0.03, 0.38, '#a8875a')
        .box(0.02, 0.03, -0.14, 0.24, 0.02, 0.3, '#7a5638')
    )
    s.add(q, -0.12, 0, 0, 0.18)
    ognisko(s, 0.2, 0.26, 0.055)
    figure(s, 0.02, 0.36, 0.33, '#a8743f', {hair: '#4a3322'})
    maczuga(s, 0.4, 0.12)
    // Mięso na patyku i ślad po poprzednim obiedzie
    for (const x of [0.06, 0.34]) stick(s, [x, 0, 0.26], [x, 0.2, 0.26], 0.009, T.drewnoC)
    stick(s, [0.04, 0.19, 0.26], [0.36, 0.19, 0.26], 0.008, T.drewnoC)
    s.ico(0.2, 0.19, 0.26, 0.045, '#8a4a2c', {squash: 0.8, seed: 2})
    s.barrel(-0.36, 0.02, 0.36, 0.014, 0.13, '#ece6d4', {sides: 5})
      .ico(-0.43, 0.02, 0.36, 0.024, '#ece6d4')
      .ico(-0.29, 0.02, 0.36, 0.024, '#ece6d4')
    tree(s, 0.38, -0.36, 0.72, v + 3)
    bush(s, -0.42, -0.36, 0.08, v)
    return void s.ico(0.42, 0.03, 0.42, 0.06, KAMIEN, {squash: 0.7, seed: v})
  },
  true
)

/** Karton po lodówce: strona „góra” trochę z boku */
export const karton = odmiany(3, (s, v) => {
  dzialka(s, v + 1)
  placek(s, 0, 0.2, 0.32, '#a59672', v + 4)
  const c = nth(['#c9985c', '#bf8c50', '#d0a368'], v)
  const q = new Shape()
  const [w, h, d] = [0.6, 0.5, 0.42]
  shell(q, 0, 0, 0, w, h, d, c, shade(c, 0.92))
  q.quad([-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], shade(c, 1.08))
  const f = wallOf(0, 0, w, d, 0)
  // Wycięte drzwi i okno z folii
  plate(q, f, 0.13, 0, 0.2, 0.36, '#4a3626', 0.004)
  q.add(new Shape().box(0.1, 0, 0, 0.2, 0.36, 0.012, shade(c, 0.95)), 0.23, 0, d / 2, -1.9)
  s.as({season: 'czysty'}, () => plate(q, f, -0.15, 0.2, 0.14, 0.12, '#cfe4ea', 0.006, 0.9))
  plate(q, f, -0.15, 0.255, 0.14, 0.012, '#8a6a42', 0.008)
  plate(q, f, -0.15, 0.2, 0.012, 0.12, '#8a6a42', 0.008)
  letters(q, f, 'GÓRA', -0.13, 0.42, 0.06, '#7a3a2a', {out: 0.006})
  const r = wallOf(0, 0, w, d, 1)
  // Strzałki pokazują w dół, więc wszystko się zgadza
  for (const x of [-0.09, 0.09])
    q.add(
      wycinanka(
        [
          [0, -0.09],
          [0.06, 0],
          [0.024, 0],
          [0.024, 0.09],
          [-0.024, 0.09],
          [-0.024, 0],
          [-0.06, 0]
        ],
        0.004,
        '#7a3a2a'
      ),
      r.x + 0.004,
      0.27,
      x,
      PI / 2
    )
  // Klapy schodzą się nad środkiem i robią za daszek. Rozłożone na boki wyglądały zimą na pudło pełne śniegu.
  const spad = 0.3
  for (const m of [1, -1])
    q.add(
      turned(new Shape().box(0, 0, d / 4 + 0.006, w + 0.03, 0.012, d / 2 + 0.05, shade(c, m > 0 ? 1.06 : 1), {bottom: true}), -spad),
      0,
      h,
      (m * d) / 2 + m * 0.012,
      m > 0 ? PI : 0
    )
  const szczyt = h + (d / 2) * Math.tan(spad)
  for (const m of [1, -1])
    q.tri([m * (w / 2), h, m * (d / 2)], [m * (w / 2), h, -m * (d / 2)], [m * (w / 2), szczyt, 0], shade(c, 0.9))
  q.as({season: 'odsniezany'}, p =>
    p.box(0, szczyt + 0.008, 0, w + 0.034, 0.008, 0.07, '#e8dcb8').box(0, h - 0.12, d / 2 + 0.003, 0.07, 0.13, 0.004, '#e8dcb8')
  )
  q.cylinder(-0.18, h, -0.08, 0.04, 0.16, '#b9c0c8', {sides: 8, top: T.czern})
  s.add(turned(q, 0, 0, 0.03), -0.04, 0.0, -0.14, 0.14)
  smuzka(s, -0.24, 0.7, -0.2, 0.18, '#f2efe8', 0.016)
  figure(s, 0.3, 0.24, 0.33, '#a8743f', {hair: '#4a3322'})
  figure(s, -0.3, 0.22, 0.24, '#8a6a42', {hair: '#5a3f2c'})
  s.box(-0.16, 0, 0.32, 0.12, 0.09, 0.1, shade(c, 1.05)).cylinder(-0.16, 0.09, 0.32, 0.018, 0.04, '#d8453a', {sides: 6})
  // Dzwonek do drzwi zrobiony z krowiego dzwonka
  s.box(0.24, 0, 0.06, 0.02, 0.32, 0.02, T.drewnoC).cylinder(0.24, 0.24, 0.06, 0.028, 0.045, '#d9a93c', {sides: 6, r2: 0.016})
  opona(s, 0.4, 0, -0.3)
  s.as({season: 'kwiat'}, p => p.ico(0.4, 0.07, -0.3, 0.045, '#e98fa8', {jag: 0.2}))
  bush(s, -0.42, -0.38, 0.08, v + 2)
  tree(s, 0.4, -0.42, 0.55, v + 1)
  sznur(s, [-0.42, 0.33, 0.1], [-0.42, 0.33, 0.44], v, 3)
  for (const z of [0.1, 0.44]) slupek(s, -0.42, z, 0.36)
  return void shine(s, 0.05, 0.25, 0.6, '#ffcf8a', 0.4)
})

/** Jaskinia: głaz, dębowe drzwi i wycieraczka */
export const jaskinia = odmiany(3, (s, v, random) => {
  dzialka(s, v)
  placek(s, 0.02, 0.28, 0.32, '#a8987a', v + 1)
  s.as({season: 'zwykly'}, q => {
    const paint = nth(
      [
        ['#8f8d8a', '#a39f98', '#7d7b7a', '#96908a'],
        ['#a08a72', '#b39c82', '#8c7762', '#a9927a'],
        ['#7f8890', '#929ba2', '#6f787f', '#868f96']
      ],
      v
    )
    q.ico(-0.06, 0.2, -0.18, 0.37, paint, {jag: 0.15, squash: 1.1, seed: 3 + v, detail: 1})
    q.ico(0.24, 0.08, -0.16, 0.2, paint, {jag: 0.2, squash: 1.1, seed: 5 + v})
    q.ico(-0.36, 0.06, -0.04, 0.13, paint, {jag: 0.2, seed: 7 + v})
    q.ico(0.05, 0.42, -0.24, 0.2, paint, {jag: 0.18, seed: 9 + v})
  })
  // Czarny wylot i porządne drzwi w futrynie z głazów
  const f = wall(-0.02, 0.15, 0)
  krag(s, f, 0, 0.27, 0.19, '#2a2624', 0.02, 0, 12)
  plate(s, f, 0, 0, 0.36, 0.28, '#2a2624', 0.02)
  for (const [i, m] of [-1, 1].entries())
    for (let k = 0; k < 3; k++) s.ico(-0.02 + m * 0.18, 0.05 + k * 0.12, 0.17, 0.07, KAMIEN, {seed: i * 3 + k, jag: 0.15})
  for (const [i, x] of [-0.12, 0, 0.12].entries())
    s.ico(-0.02 + x, 0.43 + (i === 1 ? 0.03 : 0), 0.16, 0.075, KAMIEN, {seed: 11 + i, jag: 0.12})
  door(s, wall(-0.02, 0.175, 0), 0, nth(['#8a4a2c', '#3f6f5a', '#7a3a3a'], v), {wide: 0.21, h: 0.39, step: false, lamp: true})
  for (const y of [0.08, 0.3]) plate(s, wall(-0.02, 0.175, 0), 0, y, 0.21, 0.022, '#4b4f58', 0.02)
  s.as({season: 'odsniezany'}, q => q.box(-0.02, 0, 0.27, 0.22, 0.012, 0.12, '#c98a4b'))
  // Numer domu, skrzynka i malowidło nad wejściem
  slab(s, wall(-0.22, 0.2, 0), 0, 0.3, 0.075, 0.075, 0.012, '#2f6fa8')
  letters(s, wall(-0.22, 0.212, 0), '1', 0, 0.337, 0.045, '#ffffff', {out: 0.003})
  s.box(0.38, 0, 0.36, 0.022, 0.24, 0.022, T.drewnoC).box(0.38, 0.24, 0.36, 0.11, 0.08, 0.08, '#d8342a', {top: '#b82a22'})
  const m = wall(0.24, 0.05, 0.25)
  for (const [x, y] of [
    [0, 0.13],
    [0.045, 0.15]
  ] as const)
    plate(s, m, x, y, 0.05, 0.03, '#a8452f', 0.03)
  pane(s, wall(0.24, 0.07, 0.35), 0, 0.1, 0.09, 0.09, random, {frame: T.drewnoC, lit: 1})
  s.cylinder(0.04, 0.55, -0.24, 0.036, 0.14, '#5a5c62', {sides: 7, top: T.czern})
  smuzka(s, 0.04, 0.7, -0.24, 0.24, '#f2efe8', 0.022)
  maczuga(s, 0.17, 0.24, -0.16)
  figure(s, -0.28, 0.36, 0.33, '#a8743f', {hair: '#4a3322'})
  ognisko(s, 0.2, 0.42, 0.036)
  s.as({season: 'trawa'}, q => q.ico(-0.05, 0.57, -0.18, 0.1, '#8fb04c', {squash: 0.4, jag: 0.2, seed: 2}))
  bush(s, 0.42, -0.36, 0.09, v)
  tree(s, -0.42, -0.4, 0.6, v + 2, 'swierk')
  return void shine(s, 0, 0.32, 0.7, '#ffc070', 0.6)
})

/** Lepianka: glina, strzecha i odciski palców */
export const lepianka = odmiany(3, (s, v, random) => {
  dzialka(s, v + 1)
  placek(s, 0, 0.24, 0.32, '#b08a5a', v + 2)
  const c = nth(['#c08a5a', '#b87a4c', '#cfa070'], v)
  const [x, z, r] = [-0.04, -0.1, 0.3]
  s.lathe(
    x,
    0,
    z,
    [
      [r + 0.03, 0],
      [r, 0.08],
      [r * 0.97, 0.36],
      [r * 0.9, 0.4]
    ],
    [shade(c, 0.88), c, shade(c, 1.05)],
    12
  )
  // Strzecha z trzech warstw
  s.as({season: 'zboze'}, q => {
    for (const [i, [r0, y0, r1, y1]] of (
      [
        [0.42, 0.33, 0.27, 0.52],
        [0.31, 0.48, 0.16, 0.66],
        [0.2, 0.62, 0.02, 0.84]
      ] as const
    ).entries())
      q.lathe(
        x,
        0,
        z,
        [
          [r0 * 0.9, y0 - 0.02],
          [r0, y0],
          [r1, y1]
        ],
        ['#a8843c', nth(['#cfa850', '#d9b45c', '#c49c46'], i)],
        12,
        i * 0.26
      )
  })
  s.cylinder(x, 0.8, z, 0.03, 0.08, '#8a6a34', {sides: 6})
  const f = okragla(x, z, r - 0.002)
  krag(s, f, 0, 0.27, 0.115, shade(c, 0.7), 0.008, 0, 10)
  plate(s, f, 0, 0, 0.23, 0.27, shade(c, 0.7), 0.008)
  s.as({season: 'czysty'}, q => {
    krag(q, f, 0, 0.27, 0.09, '#ffb866', 0.012, 0.9, 10)
    plate(q, f, 0, 0, 0.18, 0.27, '#ffb866', 0.012, 0.9)
  })
  // Skóra zamiast drzwi
  s.quad(on(f, -0.09, 0, 0.02), on(f, -0.02, 0, 0.05), on(f, -0.01, 0.33, 0.016), on(f, -0.08, 0.31, 0.016), '#8a5a38')
  for (const t of [0.75, -0.75]) pane(s, okragla(x, z, r + 0.002, t), 0, 0.17, 0.09, 0.09, random, {frame: '#7a4e2c', lit: 1})
  // Ślady dłoni i jeden sztuczny wzór, bo artysta mieszka tutaj
  for (let i = 0; i < 7; i++) {
    const t = 0.36 + i * 0.12
    plate(s, okragla(x, z, r + 0.003, -t), 0, 0.09 + (i % 2) * 0.03, 0.03, 0.03, '#f0e0c0', 0.004)
  }
  beka(s, 0.34, 0.06, 0.055, 0.13, '#b5593a')
  beka(s, 0.42, 0.16, 0.042, 0.1, '#c9703f')
  s.box(0.31, 0, 0.36, 0.16, 0.05, 0.12, '#b08a5a', {taper: 0.8})
  figure(s, 0.17, 0.3, 0.33, '#c98a4b', {hair: '#4a3322'})
  figure(s, -0.24, 0.32, 0.25, '#a8743f', {hair: '#5a3f2c'})
  kura(s, -0.36, 0.38, 1 + v)
  kura(s, -0.05, 0.42, 2.8, '#ece6da')
  szczapy(s, -0.4, 0.04, 0.16, 0.4)
  tree(s, 0.4, -0.38, 0.66, v + 4)
  fence(s, -0.49, -0.44, 0.2, -0.44, 'sztachety', '#a88a5a', 0.14)
  return void shine(s, 0, 0.28, 0.7, '#ffb866', 0.6)
})

/** Beczka filozofa: latarnia w południe i „nie zasłaniaj mi słońca” */
export const beczkadom = odmiany(3, (s, v) => {
  dzialka(s, v + 2)
  placek(s, 0, 0.22, 0.33, '#c9b48c', v + 5)
  const c = nth(['#b07a42', '#9c6a3a', '#c08c52'], v)
  const [x, y, z, r, l] = [-0.05, 0.3, -0.12, 0.29, 0.56]
  // Wypukłe klepki wzdłuż Z
  const n = 14
  const at = (i: number, k: number): Vec => {
    const t = k / 4 - 0.5
    const R = r * (1 - t * t * 0.55)
    return [x + cos((i / n) * TAU) * R, y + sin((i / n) * TAU) * R, z + t * l]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 4; k++) s.quad(at(i, k + 1), at(i, k), at(i + 1, k), at(i + 1, k + 1), shade(c, i % 2 ? 0.93 : 1.05))
  for (const k of [0.12, 0.38, 0.62, 0.88]) {
    const R = r * (1 - (k - 0.5) ** 2 * 0.55)
    s.barrel(x, y, z + (k - 0.5) * l, R + 0.008, 0.03, '#4b4f58', {along: 'z', sides: n})
  }
  const [f, b] = [wall(x, z + l / 2, 0), wall(x, z - l / 2, PI)]
  krag(s, b, 0, y, r * 0.86, shade(c, 0.85), 0, 0, n)
  krag(s, f, 0, y, r * 0.86, '#3a281a', 0.001, 0, n)
  s.as({season: 'czysty'}, q => krag(q, f, 0, y, r * 0.7, '#8a5a30', 0.004, 0.35, n))
  // Zasłona, poduszka i stos zwojów
  s.quad(on(f, -0.25, 0.42, 0.01), on(f, -0.16, 0.08, 0.05), on(f, -0.06, 0.52, 0.01), on(f, -0.14, 0.52, 0.008), '#a8344a')
  s.as({season: 'czysty'}, q => q.box(x + 0.03, 0.09, z + l / 2 - 0.03, 0.26, 0.05, 0.1, '#d9c9a0'))
  for (const m of [-0.17, 0.17]) s.box(x, 0, z + m, 0.4, 0.09, 0.05, T.drewnoC)
  for (const [i, px] of [0.3, 0.345, 0.32].entries())
    s.barrel(px, i === 2 ? 0.07 : 0.025, 0.14, 0.024, 0.16, '#f4e6c4', {along: 'z', sides: 6, cap: '#d9c48c'})
  // Filozof, latarnia, pies i gość, który zasłania słońce
  figure(s, 0.02, 0.32, 0.31, '#f2eee4', {hair: '#e8e4d8'})
  s.box(0.02, 0.21, 0.38, 0.08, 0.09, 0.025, '#e8e4d8', {taper: 1.4, bottom: true})
  stick(s, [0.09, 0.2, 0.34], [0.17, 0.29, 0.37], 0.011, '#f2eee4')
  neon(s, q => q.box(0.18, 0.21, 0.37, 0.045, 0.06, 0.045, '#ffd27a', {bottom: true}))
  s.box(0.18, 0.27, 0.37, 0.055, 0.014, 0.055, T.czern)
  figure(s, 0.36, 0.38, 0.35, '#b8302e', {hair: '#d9a93c'})
  s.box(0.36, 0.38, 0.38, 0.02, 0.07, 0.1, '#d8342a')
  s.box(-0.3, 0.05, 0.34, 0.13, 0.065, 0.06, '#c98a4b', {bottom: true}).box(-0.22, 0.09, 0.34, 0.06, 0.055, 0.05, '#c98a4b', {bottom: true})
  for (const px of [-0.35, -0.26]) for (const m of [-0.018, 0.018]) s.box(px, 0, 0.34 + m, 0.014, 0.055, 0.014, '#b5753a')
  s.tube(
    [
      [-0.36, 0.09, 0.34],
      [-0.41, 0.15, 0.34]
    ],
    0.009,
    '#c98a4b',
    {sides: 3}
  )
  s.ico(-0.4, 0.05, -0.3, 0.1, KAMIEN, {squash: 0.7, seed: 3})
  tree(s, 0.36, -0.34, 0.68, v + 1, 'owoc')
  bush(s, -0.42, 0.08, 0.06, v)
  return void shine(s, 0.1, 0.35, 0.6, '#ffd27a', 0.6)
})

/** Tipi: skóry, żerdzie i dym z samego czubka */
export const tipi = odmiany(3, (s, v) => {
  dzialka(s, v)
  placek(s, 0, 0.16, 0.38, '#b89a68', v)
  const [a, b, c] = nth(
    [
      ['#e8d8b4', '#b5452f', '#2f6f7a'],
      ['#d9c49a', '#d8842a', '#5a3a2a'],
      ['#efe4cc', '#3f6a8a', '#c9483a']
    ] as const,
    v
  )
  const [x, z, r, h, n] = [-0.05, -0.12, 0.34, 0.86, 12]
  const at = (i: number, k: number): Vec => {
    const t = ((i - 0.5) / n) * TAU - PI / 2
    const R = r * (1 - k) + 0.035 * k
    return [x + cos(t) * R, h * k, z - sin(t) * R]
  }
  // Pasy z zygzakiem u dołu i ciemny czubek
  const pasy: [number, number, string][] = [
    [0, 0.12, b],
    [0.12, 0.17, a],
    [0.17, 0.34, a],
    [0.34, 0.4, c],
    [0.4, 0.72, a],
    [0.72, 0.8, b],
    [0.8, 1, shade(a, 0.7)]
  ]
  for (let i = 0; i < n; i++)
    for (const [k0, k1, kolor] of pasy) {
      if (i === 0 && k1 < 0.45) continue
      s.quad(at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1), i % 2 ? kolor : shade(kolor, 0.95))
    }
  s.as({season: 'odsniezany'}, q => {
    for (let i = 1; i < n; i++) {
      const p = (d: number, k: number): Vec => {
        const u = at(i + d, k)
        return [x + (u[0] - x) * 1.015, u[1], z + (u[2] - z) * 1.015]
      }
      q.tri(p(0.08, 0.17), p(0.92, 0.17), p(0.5, 0.3), i % 2 ? c : b)
    }
    // Słońce wymalowane od frontu
    krag(q, wall(x, z + r * 0.42 + 0.02, 0), 0, h * 0.58, 0.07, '#d9a02c', 0.02, 0, 10)
  })
  // Rozchylone wejście
  s.as({season: 'czysty'}, q => q.tri(at(0, 0), at(1, 0), [at(0.5, 0.44)[0], at(0.5, 0.44)[1], at(0.5, 0.44)[2]], '#ffb866', 0.8))
  for (const m of [0, 1]) {
    const [p, q] = [at(m, 0), at(m ? 1.7 : -0.7, 0.02)]
    const tip = at(0.5, 0.46)
    const u: Vec = [q[0] * 1.02, q[1], q[2] + 0.05]
    s.tri(p, u, tip, shade(a, 1.05)).tri(u, p, tip, shade(a, 0.8))
  }
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * TAU + 0.3
    stick(s, [x - cos(t) * 0.02, h * 0.92, z - sin(t) * 0.02], [x + cos(t) * 0.13, h + 0.2, z + sin(t) * 0.13], 0.011, T.drewnoC)
  }
  smuzka(s, x, h + 0.08, z, 0.3, '#f2efe8', 0.022)
  ognisko(s, 0.24, 0.3, 0.05)
  figure(s, 0.06, 0.4, 0.33, '#a8602f', {hair: '#2a2320'})
  s.as({season: 'odsniezany'}, q =>
    q.box(0.06, 0.34, 0.375, 0.014, 0.1, 0.014, '#d8342a').box(0.085, 0.33, 0.375, 0.012, 0.08, 0.012, '#f7f5ee')
  )
  figure(s, 0.4, 0.38, 0.25, '#c98a4b', {hair: '#2a2320'})
  // Rama ze schnącą skórą i totem
  for (const px of [-0.44, -0.2]) stick(s, [px, 0, 0.32], [px, 0.3, 0.32], 0.011, T.drewnoC)
  stick(s, [-0.46, 0.29, 0.32], [-0.18, 0.29, 0.32], 0.01, T.drewnoC)
  s.box(-0.32, 0.08, 0.32, 0.18, 0.18, 0.012, '#b5814a', {bottom: true, taper: 0.85})
  const tz = -0.32
  s.cylinder(0.38, 0, tz, 0.055, 0.62, '#a8683a', {sides: 8})
  for (const [i, y] of [0.08, 0.27, 0.46].entries()) {
    s.cylinder(0.38, y - 0.02, tz, 0.06, 0.03, nth([b, c, '#d9a02c'], i), {sides: 8})
    for (const m of [-0.022, 0.022]) s.box(0.38 + m, y + 0.09, tz + 0.052, 0.022, 0.024, 0.014, '#f7f5ee', {bottom: true})
    s.box(0.38, y + 0.04, tz + 0.055, 0.05, 0.022, 0.014, nth(['#d8342a', '#23242b', '#d8342a'], i), {bottom: true})
  }
  for (const m of [-1, 1])
    s.add(
      turned(
        wycinanka(
          [
            [0, 0],
            [0.17, 0.05],
            [0.13, 0.09],
            [0, 0.08]
          ],
          0.02,
          c
        ),
        0,
        m > 0 ? 0 : PI
      ),
      0.38,
      0.5,
      tz
    )
  return void bush(s, 0.42, -0.02, 0.06, v)
})

/** Przyczepa: przedsionek, grill i Chorwacja w sercu */
export const przyczepa = odmiany(3, (s, v, random) => {
  const a = nth(['#e07a3a', '#3f8aa8', '#6fa53c'], v)
  dzialka(s, v + 1)
  patch(s, 0, 0.26, 0.86, 0.4, '#b8a888', 1)
  const [x, z, w, d] = [-0.02, -0.16, 0.8, 0.4]
  s.as({season: 'odsniezany', gloss: 0.35}, q => {
    q.bevel(x, 0.11, z, w, 0.44, d, '#f2eee4', {r: 0.08, bottom: true, edge: '#fbf8f0'})
    q.box(x, 0.23, z, w + 0.006, 0.055, d + 0.006, a, {bottom: true}).box(x, 0.3, z, w + 0.005, 0.016, d + 0.005, shade(a, 1.25), {
      bottom: true
    })
  })
  for (const m of [-1, 1]) s.barrel(x + 0.04, 0.08, z + m * 0.18, 0.08, 0.05, '#26272e', {along: 'z', sides: 9, cap: '#c3c9d2'})
  s.box(x - 0.47, 0.1, z, 0.18, 0.025, 0.03, T.stal, {bottom: true}).box(x - 0.52, 0, z, 0.03, 0.1, 0.03, T.stal)
  cegla(s, x + 0.36, 0, z + 0.1)
  cegla(s, x + 0.36, 0.05, z + 0.1, 0.3)
  cegla(s, x - 0.32, 0, z + 0.1)
  cegla(s, x - 0.32, 0.05, z + 0.1, 0.2)
  const f = wallOf(x, z, w, d, 0)
  door(s, f, 0.18, shade(a, 1.1), {wide: 0.17, h: 0.36, y: 0.13, frame: '#fbf8f0', step: false})
  panes(s, f, [-0.16], [0.32], 0.3, 0.14, random, {frame: '#b9c0c8', lit: 1})
  pane(s, wallOf(x, z, w, d, 1), 0, 0.33, 0.22, 0.14, random, {frame: '#b9c0c8', lit: 1})
  pane(s, wallOf(x, z, w, d, 3), 0, 0.33, 0.24, 0.14, random, {frame: '#b9c0c8', lit: 1})
  // Markiza na patykach
  s.quad([x - 0.38, 0.5, z + d / 2 - 0.02], [x - 0.38, 0.41, 0.36], [x + 0.06, 0.41, 0.36], [x + 0.06, 0.5, z + d / 2 - 0.02], a)
  s.quad(
    [x + 0.06, 0.495, z + d / 2 - 0.02],
    [x + 0.06, 0.405, 0.36],
    [x - 0.38, 0.405, 0.36],
    [x - 0.38, 0.495, z + d / 2 - 0.02],
    shade(a, 0.7)
  )
  for (let i = 0; i < 5; i += 2)
    s.quad(
      [x - 0.38 + i * 0.088, 0.502, z + d / 2 - 0.02],
      [x - 0.38 + i * 0.088, 0.412, 0.361],
      [x - 0.292 + i * 0.088, 0.412, 0.361],
      [x - 0.292 + i * 0.088, 0.502, z + d / 2 - 0.02],
      '#f7f3ea'
    )
  for (const px of [x - 0.37, x + 0.05]) stick(s, [px, 0, 0.35], [px, 0.41, 0.35], 0.008, T.stal)
  // Stolik, krzesła, grill, flamingi
  s.box(-0.2, 0.11, 0.26, 0.2, 0.014, 0.12, '#f7f3ea', {bottom: true})
  for (const m of [-0.08, 0.08]) s.box(-0.2 + m, 0, 0.26, 0.012, 0.11, 0.09, T.stal)
  figure(s, -0.36, 0.26, 0.26, '#f7f3ea', {y: 0.05, hair: '#5a3f2c'})
  s.box(-0.36, 0, 0.26, 0.1, 0.06, 0.1, a)
  figure(s, 0.06, 0.4, 0.33, '#f0bf2a', {hair: '#c98a3f'})
  s.cylinder(0.26, 0.13, 0.32, 0.055, 0.04, '#23242b', {sides: 8, r2: 0.07, top: '#ff7a3a'})
  for (const t of [0, 2.1, 4.2]) stick(s, [0.26, 0.14, 0.32], [0.26 + cos(t) * 0.07, 0, 0.32 + sin(t) * 0.07], 0.007, T.stal)
  smuzka(s, 0.26, 0.18, 0.32, 0.18, '#f2efe8', 0.016)
  for (const [px, pz] of [
    [0.42, 0.4],
    [0.36, 0.12]
  ] as const) {
    stick(s, [px, 0, pz], [px, 0.13, pz], 0.006, '#c98a4b')
    s.ico(px, 0.16, pz, 0.042, '#ef7fa0', {squash: 0.8}).tube(
      [
        [px + 0.03, 0.17, pz],
        [px + 0.06, 0.24, pz],
        [px + 0.035, 0.28, pz],
        [px + 0.07, 0.27, pz]
      ],
      0.01,
      '#ef7fa0',
      {sides: 4}
    )
  }
  s.tube(
    [
      [x + 0.2, 0.55, z],
      [x + 0.2, 0.75, z]
    ],
    0.007,
    T.stal,
    {sides: 3}
  )
    .box(x + 0.2, 0.72, z, 0.2, 0.01, 0.01, T.stal)
    .box(x + 0.2, 0.66, z, 0.13, 0.01, 0.01, T.stal)
  s.box(x - 0.14, 0.55, z, 0.18, 0.035, 0.16, '#d8dce0')
  flowers(s, 0.36, -0.42, 0.18, 0.08, v)
  bush(s, -0.44, -0.42, 0.06, v)
  return void shine(s, -0.1, 0.28, 0.9, '#ffd090', 0.7)
})

/** Autobus na kołkach: firanki, komin i pranie w miejscu dla inwalidy */
export const autobus = odmiany(3, (s, v, random) => {
  const a = nth(['#d8442f', '#e8b02a', '#3f7fa8'], v)
  dzialka(s, v + 2)
  patch(s, 0, 0.3, 0.8, 0.34, '#b8a888', 1)
  const [z, w, d] = [-0.17, 0.95, 0.36]
  s.as({season: 'odsniezany', gloss: 0.35}, q => {
    q.bevel(0, 0.1, z, w, 0.27, d, a, {r: 0.03, bottom: true}).bevel(0, 0.35, z, w - 0.01, 0.22, d - 0.01, '#f2eee4', {
      r: 0.05,
      top: '#e9e4d6'
    })
    q.box(0, 0.33, z, w + 0.004, 0.02, d + 0.004, '#c3ccd8', {bottom: true})
  })
  for (const x of [-0.31, 0.3])
    for (const m of [-1, 1]) s.barrel(x, 0.09, z + m * 0.16, 0.09, 0.05, '#26272e', {along: 'z', sides: 9, cap: '#c3c9d2'})
  const f = wall(0, z + d / 2, 0)
  const b = wall(0, z - d / 2, PI)
  for (let i = 0; i < 5; i++) {
    if (i === 3) continue
    pane(s, f, -0.375 + i * 0.165, 0.38, 0.135, 0.13, random, {lit: 0.9})
    plate(s, f, -0.375 + i * 0.165 - 0.045, 0.38, 0.04, 0.13, nth(['#e98fa8', '#f0d9a0', '#8fb6c4'], i + v), 0.018, 0.5)
  }
  for (let i = 0; i < 5; i++) pane(s, b, -0.36 + i * 0.18, 0.38, 0.14, 0.13, random, {lit: 0.8})
  door(s, f, 0.12, '#f2eee4', {wide: 0.15, h: 0.4, y: 0.1, frame: '#c3ccd8', step: false})
  glass(s, q => plate(q, wall(w / 2 - 0.004, z, PI / 2), 0, 0.36, 0.28, 0.15, '#6f9fb8', 0.004))
  neon(s, q => {
    plate(q, wall(w / 2, z, PI / 2), 0, 0.515, 0.22, 0.05, '#23242b', 0.004)
    letters(q, wall(w / 2, z, PI / 2), '997', 0, 0.54, 0.038, '#ffb02a', {out: 0.008})
  })
  letters(s, f, 'DOM', -0.2, 0.24, 0.09, '#f7f3ea', {out: 0.008, bold: 1.5})
  // Taras na dachu, komin i ogródek w skrzynkach
  s.box(-0.2, 0.57, z, 0.46, 0.02, 0.3, T.drewnoJ)
  for (const x of [-0.42, 0.02]) for (const m of [-0.14, 0.14]) s.box(x, 0.59, z + m, 0.014, 0.13, 0.014, T.drewnoC)
  for (const m of [-0.14, 0.14]) s.box(-0.2, 0.71, z + m, 0.46, 0.014, 0.014, T.drewnoC, {bottom: true})
  figure(s, -0.28, z, 0.27, '#8c6bb8', {y: 0.57, hair: '#c98a3f'})
  s.as({season: 'kwiat'}, q =>
    q
      .box(-0.1, 0.59, z - 0.06, 0.2, 0.06, 0.08, '#6b4a33')
      .ico(-0.15, 0.68, z - 0.06, 0.04, '#d8453a')
      .ico(-0.06, 0.68, z - 0.06, 0.045, '#6fa53c')
      .ico(-0.1, 0.7, z - 0.05, 0.03, '#f0bf2a')
  )
  s.cylinder(0.24, 0.56, z, 0.034, 0.18, '#5a5c62', {sides: 7}).cylinder(0.24, 0.74, z, 0.052, 0.024, '#5a5c62', {sides: 7, r2: 0.016})
  smuzka(s, 0.24, 0.77, z, 0.24, '#f2efe8', 0.02)
  for (let i = 0; i < 3; i++) s.box(0.12, 0, z + d / 2 + 0.05 + i * 0.05, 0.2, 0.1 - i * 0.033, 0.05, T.drewnoJ)
  bench(s, -0.26, 0.2, 0)
  figure(s, 0.34, 0.24, 0.33, '#6fa53c', {hair: '#33343c'})
  slupek(s, 0.44, 0.42, 0.34)
  slupek(s, 0.0, 0.42, 0.34)
  sznur(s, [0.0, 0.33, 0.42], [0.44, 0.33, 0.42], v)
  kura(s, -0.18, 0.38, 2)
  // Słupek przystanku, na który nikt już nie czeka
  s.box(-0.42, 0, 0.36, 0.02, 0.42, 0.02, T.stal).box(-0.42, 0.34, 0.36, 0.12, 0.09, 0.014, '#f0bf2a')
  return void shine(s, 0, 0.26, 0.9, '#ffd090', 0.7)
})

/** Łódź podwodna na trawniku: peryskop śledzi listonosza */
export const podlodka = odmiany(3, (s, v, random) => {
  const c = nth(['#e0a82a', '#5f7a86', '#a83f34'], v)
  dzialka(s, v)
  const [y, z] = [0.26, -0.12]
  s.as({season: 'odsniezany', gloss: 0.45}, q => {
    q.barrel(0, y, z, 0.2, 0.52, c, {sides: 14, cap: c})
    for (const m of [-1, 1]) {
      const n = 14
      const p = (i: number, k: number): Vec => {
        const [r, dx] = nth(
          [
            [0.2, 0.26],
            [0.17, 0.36],
            [0.1, 0.44],
            [0.001, 0.47]
          ] as const,
          k
        )
        return [m * dx, y + cos((i / n) * TAU) * r, z + sin((i / n) * TAU) * r]
      }
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 3; k++)
          if (m < 0) q.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), c)
          else q.quad(p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), p(i, k), c)
    }
    for (const x of [-0.18, 0.18]) q.barrel(x, y, z, 0.208, 0.026, shade(c, 0.75), {sides: 14})
    q.bevel(-0.02, y + 0.17, z, 0.28, 0.2, 0.16, shade(c, 1.08), {r: 0.04})
    q.box(-0.02, y + 0.37, z, 0.32, 0.02, 0.2, shade(c, 0.75), {bottom: true})
    q.tube(
      [
        [0.05, y + 0.37, z],
        [0.05, y + 0.62, z],
        [0.13, y + 0.64, z]
      ],
      0.02,
      '#5a626f',
      {sides: 6}
    ).cylinder(-0.09, y + 0.38, z, 0.012, 0.2, '#5a626f', {sides: 4})
  })
  s.as({season: 'czysty', gloss: 0.9}, q => q.barrel(0.145, y + 0.64, z, 0.024, 0.014, '#7fd4f0', {sides: 6, cap: '#bff0ff'}))
  s.box(-0.09, y + 0.52, z + 0.035, 0.004, 0.05, 0.07, '#d8342a', {bottom: true})
  // Śruba i stery, na których suszą się skarpety
  s.barrel(-0.485, y, z, 0.03, 0.04, '#d9a93c', {sides: 7})
  for (let i = 0; i < 4; i++)
    s.add(turned(new Shape().look({gloss: 0.7}).box(0, 0.02, 0, 0.012, 0.09, 0.045, '#d9a93c'), (i * PI) / 2 + 0.4), -0.49, y, z)
  s.box(-0.38, y - 0.02, z, 0.09, 0.02, 0.36, shade(c, 0.8), {bottom: true})
  for (const x of [-0.2, 0.18])
    s.box(x, 0, z, 0.07, 0.12, 0.34, T.drewnoC)
      .box(x, 0.12, z + 0.13, 0.07, 0.08, 0.06, T.drewnoC)
      .box(x, 0.12, z - 0.13, 0.07, 0.08, 0.06, T.drewnoC)
  const f = wall(0, z + 0.2, 0)
  for (const x of [-0.24, 0.06, 0.24]) {
    krag(s, f, x, y + 0.02, 0.06, '#8f9aa5', 0.004, 0, 10)
    s.as({season: 'czysty', gloss: 0.7}, q => krag(q, f, x, y + 0.02, 0.043, '#ffcf8a', 0.009, random() < 0.8 ? 1 : 0, 10))
  }
  door(s, wall(-0.09, z + 0.205, 0), 0, shade(c, 0.6), {wide: 0.15, h: 0.32, y: 0.08, step: false, pane: false})
  krag(s, wall(-0.09, z + 0.205, 0), 0, 0.26, 0.035, '#c3ccd8', 0.02, 0, 8)
  for (let i = 0; i < 2; i++) s.box(-0.09, 0, z + 0.25 + i * 0.06, 0.2, 0.08 - i * 0.04, 0.06, T.drewnoJ)
  // Kotwica, marynarz i basenik dla przyzwoitości
  const k = czesc()
  k.box(0, 0.02, 0, 0.022, 0.22, 0.022, '#4b4f58').box(0, 0.19, 0, 0.12, 0.02, 0.02, '#4b4f58', {bottom: true})
  k.tube(
    [
      [-0.1, 0.09, 0],
      [-0.06, 0.03, 0],
      [0, 0.01, 0],
      [0.06, 0.03, 0],
      [0.1, 0.09, 0]
    ],
    0.014,
    '#4b4f58',
    {sides: 4}
  )
  s.add(turned(k, -0.2, 0, 0.12), 0.38, 0, 0.32)
  figure(s, 0.16, 0.28, 0.33, '#f7f5ee', {hair: '#24508a'})
  plate(s, wall(0.16, 0.335, 0), 0, 0.17, 0.09, 0.012, '#24508a', 0.0).box(0.16, 0.2, 0.29, 0.1, 0.012, 0.09, '#24508a', {bottom: true})
  s.as({gloss: 1, season: 'czysty'}, q => q.cylinder(-0.3, 0, 0.34, 0.13, 0.03, '#5fc0d8', {sides: 12, top: '#7fd4e4'}))
  s.cylinder(-0.3, 0, 0.34, 0.145, 0.045, '#e8875a', {sides: 12, top: '#5fc0d8'})
  s.ico(-0.27, 0.075, 0.34, 0.034, '#f6cf33')
    .ico(-0.245, 0.105, 0.34, 0.022, '#f6cf33')
    .box(-0.22, 0.1, 0.34, 0.02, 0.008, 0.016, '#e5822c')
  kepa(s, 0.42, 0.06, -0.4, 0.09, v)
  fence(s, -0.49, 0.485, 0.0, 0.485, 'sztachety', '#f2eee4', 0.13)
  return void shine(s, 0, 0.2, 0.8, '#ffd090', 0.6)
})
