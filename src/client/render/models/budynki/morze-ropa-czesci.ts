import {Shape, shade, type Vec} from '../../kit.ts'
import {figure, glass, letters, neon, nth, ogien, plate, spin, T, textWidth, type Wall, wall, wallOf} from '../miasto/klocki.ts'
import {beam, stick, turned, warp} from '../tools.ts'

// Części zakładów naftowych: kratownice, rury, płomienie, zbiorniki ze schodkami i wróbel, który tym wszystkim rządzi.

export const TAU = Math.PI * 2

/** Punkt na ścianie walca: kąt 0 patrzy w +Z, dalej w stronę +X, tak samo jak `turn` w `wall` */
export const naObwodzie = (x: number, y: number, z: number, r: number, kat: number): Vec => [
  x + Math.sin(kat) * r,
  y,
  z + Math.cos(kat) * r
]

const unit = ([x, y, z]: Vec): Vec => {
  const l = Math.hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const miedzy = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

interface Krata {
  boki?: 3 | 4
  /** Grubość pasów i promień skosów */
  pas?: number
  r?: number
  skosy?: 'x' | 'z'
}
/**
 * Kratownica od punktu do punktu: wieża, wysięgnik albo noga. `a` i `b` to połowa boku na końcach, `n` to liczba pól, a pola
 * zwężają się razem z wieżą, żeby skosy miały wszędzie ten sam kąt.
 */
export function krata(s: Shape, p: Vec, q: Vec, a: number, b: number, n: number, colors: string | readonly string[], o: Krata = {}): Shape {
  const d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])
  const u: Vec = Math.abs(d[1]) > 0.999 ? [1, 0, 0] : unit(cross(d, [0, 1, 0]))
  const v = cross(u, d)
  const boki = o.boki ?? 4
  const k = (b / a) ** (1 / n)
  const t = (i: number): number => (k > 0.999 ? i / n : (1 - k ** i) / (1 - k ** n))
  const at = (c: number, i: number): Vec => {
    const f = t(i)
    const m = miedzy(p, q, f)
    const r = (a + (b - a) * f) * (boki === 4 ? Math.SQRT2 : 1.2)
    const g = ((c + 0.5) / boki) * TAU
    const [x, y] = [Math.cos(g) * r, Math.sin(g) * r]
    return [m[0] + u[0] * x + v[0] * y, m[1] + u[1] * x + v[1] * y, m[2] + u[2] * x + v[2] * y]
  }
  const [pas, r] = [o.pas ?? 0.05, o.r ?? 0.015]
  const paint = (i: number): string => (typeof colors === 'string' ? colors : nth(colors, i))
  for (let c = 0; c < boki; c++) {
    if (typeof colors === 'string') beam(s, at(c, 0), at(c, n), pas, pas, colors)
    else for (let i = 0; i < n; i++) beam(s, at(c, i), at(c, i + 1), pas, pas, paint(i))
    for (let i = 0; i < n; i++) {
      stick(s, at(c, i + 1), at(c + 1, i + 1), r, paint(i))
      if (o.skosy !== 'z' || (i + c) % 2) stick(s, at(c, i), at(c + 1, i + 1), r, paint(i))
      if (o.skosy !== 'z' || !((i + c) % 2)) stick(s, at(c + 1, i), at(c, i + 1), r, paint(i))
    }
  }
  return s
}

/** Rura technologiczna: na zakrętach dostaje kolanko, żeby nie była tam spłaszczona. Jest ciepła, więc śnieg się na niej nie trzyma. */
export function rura(s: Shape, points: readonly Vec[], r: number, color: string, sides = 6, gloss = 0.5): Shape {
  const out: Vec[] = [points[0]!]
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!
    for (const q of [points[i - 1]!, points[i + 1]!]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      out.push(miedzy(p, q, Math.min(0.45, (r * 1.5) / l)))
    }
  }
  out.push(points.at(-1)!)
  return s.as({gloss, season: 'odsniezany'}, q => q.tube(out, r, color, {sides, caps: false}))
}

/** Kołnierz na rurze, która idzie w górę */
export const kolnierz = (s: Shape, x: number, y: number, z: number, r: number, color: string): Shape =>
  s.cylinder(x, y, z, r * 1.5, r * 0.6, color, {sides: 7})

/** Zawór: trzpień i koło, którym nikt nie rusza, bo nikt nie pamięta, w którą stronę. `turn` to strona, w którą patrzy koło. */
export function zawor(s: Shape, x: number, y: number, z: number, r: number, color: string = T.czerwien, turn = 0): Shape {
  const one = new Shape().look({gloss: 0.4, season: 'czysty'})
  one.box(0, -0.012, r * 0.55, 0.024, 0.024, r * 1.1, '#8b94a1', {bottom: true})
  const n = 8
  const at = (i: number, k: number): Vec => [Math.cos((i / n) * TAU) * r * k, Math.sin((i / n) * TAU) * r * k, r * 1.1]
  for (let i = 0; i < n; i++)
    one.quad(at(i, 0.62), at(i, 1), at(i + 1, 1), at(i + 1, 0.62), color).quad(at(i + 1, 0.62), at(i + 1, 1), at(i, 1), at(i, 0.62), color)
  one.box(0, -r * 0.1, r * 1.1, r * 1.5, r * 0.2, 0.008, color).box(0, -r * 0.75, r * 1.1, r * 0.2, r * 1.5, 0.008, color)
  return s.add(one, x, y, z, turn)
}

/** Płomień pochodni: jasny rdzeń stoi, a dookoła kręcą się języki, więc z daleka widać, że ogień żyje */
export function plomien(s: Shape, x: number, y: number, z: number, k: number): Shape {
  ogien(s, q =>
    q.lathe(
      x,
      y,
      z,
      [
        [k * 0.07, 0],
        [k * 0.17, k * 0.2],
        [k * 0.11, k * 0.5],
        [0, k * 0.82]
      ],
      ['#ffd24a', '#ffe27a', '#fff2b8'],
      6
    )
  )
  const jezyki = new Shape()
  ogien(jezyki, q => {
    for (let i = 0; i < 4; i++) {
      const [g, h] = [(i / 4) * TAU, k * (0.78 + (i % 3) * 0.17)]
      const at = (turn: number, r: number, t: number): Vec => [Math.cos(g + turn) * k * r, h * t, -Math.sin(g + turn) * k * r]
      q.tube(
        [at(0, 0.06, 0), at(0.3, 0.17, 0.24), at(0.75, 0.15, 0.6), at(1.3, 0.05, 1)],
        k * 0.11,
        nth(['#ff6a1a', '#ff8f26', '#ff7a1e'], i),
        {
          sides: 4,
          r2: k * 0.012,
          caps: false
        }
      )
    }
  })
  return spin(s, {shape: jezyki, x, y, z, axis: 'y', spins: 640})
}

/** Dym albo para: coraz większe kłęby, które kołyszą się na wietrze */
export function klab(s: Shape, x: number, y: number, z: number, r: number, seed = 1, ile = 3, color = '#e3e5e6'): Shape {
  return s.as({season: 'czysty', sway: 0.3}, q => {
    for (let i = 0; i < ile; i++)
      q.ico(x + i * r * 0.5, y + r * (0.7 + i * 1.5), z - i * r * 0.3, r * (0.8 + i * 0.4), i ? color : shade(color, 0.93), {
        jag: 0.12,
        seed: i + seed
      })
  })
}

/** Szczeble i dwie linki przyklejone do ściany */
export function drabina(s: Shape, w: Wall, a: number, y0: number, y1: number, color: string, out = 0.03, step = 0.085): Shape {
  const n = Math.round((y1 - y0) / step)
  for (const m of [-1, 1]) plate(s, w, a + m * 0.035, y0, 0.012, y1 - y0, color, out)
  for (let i = 0; i < n; i++) plate(s, w, a, y0 + (i + 0.5) * step, 0.07, 0.014, shade(color, 1.1), out + 0.002)
  return s
}

/** Podest dookoła kolumny: krata z poręczą, o którą opiera się dyżurny */
export function podest(s: Shape, x: number, y: number, z: number, r: number, wide: number, color: string, h = 0.13, sides = 8): Shape {
  const R = r + wide
  s.lathe(
    x,
    y,
    z,
    [
      [r * 0.96, 0],
      [R, 0],
      [R, 0.03],
      [r * 0.96, 0.03]
    ],
    [shade(color, 0.6), color, shade(color, 1.1)],
    sides,
    Math.PI / sides
  )
  const at = (i: number, up: number, k = 1): Vec => naObwodzie(x, y + up, z, (R - 0.008) * k, ((i + 0.5) / sides) * TAU)
  for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [at(i, h), at(i + 1, h), at(i + 1, h + 0.016), at(i, h + 0.016)]
    s.quad(a, b, c, d, color).quad(b, a, d, c, shade(color, 0.8))
    if (i % 2) stick(s, at(i, 0.02), at(i, h), 0.008, color)
  }
  return s
}

/** Schody po łuku na ścianie zbiornika, od kąta do kąta i od dołu do góry */
export function schodyPoLuku(
  s: Shape,
  x: number,
  z: number,
  r: number,
  y0: number,
  y1: number,
  od: number,
  kat: number,
  color: string,
  wide = 0.13
): Shape {
  const n = Math.max(4, Math.round((y1 - y0) / 0.062))
  // Stopień bez ścianki od strony zbiornika i bez pleców: tych i tak nikt nie zobaczy
  const long = ((Math.abs(kat - od) * (r + wide)) / n) * 0.58
  const one = new Shape()
  const [a, b] = [wide / 2, -wide / 2]
  one.quad([-long, 0, a], [long, 0, a], [long, 0, b], [-long, 0, b], shade(color, 1.15))
  one.quad([-long, -0.02, b], [long, -0.02, b], [long, -0.02, a], [-long, -0.02, a], shade(color, 0.7))
  one.quad([-long, -0.02, a], [long, -0.02, a], [long, 0, a], [-long, 0, a], color)
  if (kat > od) one.quad([-long, -0.02, b], [-long, -0.02, a], [-long, 0, a], [-long, 0, b], color)
  else one.quad([long, -0.02, a], [long, -0.02, b], [long, 0, b], [long, 0, a], color)
  for (let i = 0; i < n; i++) {
    const g = od + ((kat - od) * (i + 0.5)) / n
    const p = naObwodzie(x, y0 + ((y1 - y0) * (i + 1)) / n, z, r + wide / 2 + 0.006, g)
    s.add(one, p[0], p[1], p[2], g)
  }
  const m = Math.max(3, Math.round(n / 3))
  const por = (i: number, up: number): Vec => naObwodzie(x, y0 + 0.03 + ((y1 - y0) * i) / m + up, z, r + wide, od + ((kat - od) * i) / m)
  for (let i = 0; i <= m; i++) {
    stick(s, por(i, -0.02), por(i, 0.13), 0.007, color)
    if (i) stick(s, por(i - 1, 0.13), por(i, 0.13), 0.009, color)
  }
  return s
}

export interface Zbiornik {
  color: string
  pas: string
  /** Dół i góra kolorowego pasa w ułamku wysokości */
  pasY?: readonly [number, number]
  dach?: 'stozek' | 'kopula' | 'plywa'
  sides?: number
  schody?: readonly [od: number, kat: number]
  /** Kolor schodów i poręczy */
  stal?: string
}
/**
 * Stojący zbiornik. Ma parzystą liczbę ścianek obróconych tak, że jedna patrzy dokładnie w +Z: jej płaszczyzna leży
 * w odległości r·cos(π/n) od osi i na niej stoją słupki poziomu.
 */
export function zbiornik(s: Shape, x: number, z: number, r: number, h: number, o: Zbiornik, y = 0): Shape {
  const n = o.sides ?? 16
  const [b0, b1] = o.pasY ?? [0.72, 0.86]
  const stal = o.stal ?? '#f0bf2a'
  const turn = Math.PI / n
  s.lathe(
    x,
    y,
    z,
    [
      [r * 1.06, 0],
      [r * 1.06, 0.05],
      [r, 0.05]
    ],
    [T.betonC, T.beton],
    n,
    turn
  )
  s.as({gloss: 0.35}, q =>
    q.lathe(
      x,
      y + 0.05,
      z,
      [
        [r, 0],
        [r, h * 0.36],
        [r, h * b0],
        [r, h * b1],
        [r, h]
      ],
      [shade(o.color, 0.95), o.color, o.pas, shade(o.color, 1.02)],
      n,
      turn
    )
  )
  const t = y + 0.05 + h
  // Spoiny i kołnierz pod dachem
  s.lathe(
    x,
    t - 0.03,
    z,
    [
      [r, 0],
      [r + 0.022, 0.03],
      [r - 0.04, 0.03]
    ],
    shade(o.color, 0.82),
    n,
    turn
  )
  if (o.dach === 'plywa') {
    // Pływający dach leży na ropie, więc widać, ile jej jest
    s.lathe(
      x,
      t,
      z,
      [
        [r - 0.02, 0],
        [r - 0.03, -0.12],
        [r * 0.55, -0.1],
        [0, -0.11]
      ],
      [shade(o.color, 0.7), '#9aa5ad', '#aab4ba'],
      n,
      turn
    )
    beam(s, naObwodzie(x, t, z, r - 0.04, 2.2), [x, t - 0.1, z], 0.06, 0.012, stal, {caps: true})
  } else
    s.lathe(
      x,
      t,
      z,
      o.dach === 'kopula'
        ? [
            [r - 0.02, 0],
            [r * 0.72, r * 0.2],
            [r * 0.36, r * 0.31],
            [0, r * 0.34]
          ]
        : [
            [r - 0.02, 0],
            [r * 0.5, r * 0.11],
            [0, r * 0.2]
          ],
      [shade(o.color, 0.93), shade(o.color, 1.0), shade(o.color, 1.05)],
      n,
      turn
    )
  if (o.schody) {
    const [od, kat] = o.schody
    schodyPoLuku(s, x, z, r, y, t, od, kat, stal)
    // Barierka na górze, od schodów dookoła
    const m = n > 12 ? 9 : 7
    const at = (i: number, up: number): Vec => naObwodzie(x, t + up, z, r - 0.005, kat + (Math.sign(kat - od) * i * TAU * 0.86) / m)
    for (let i = 0; i <= m; i++) {
      stick(s, at(i, 0), at(i, 0.13), 0.007, stal)
      if (i) stick(s, at(i - 1, 0.13), at(i, 0.13), 0.008, stal)
    }
  }
  return s
}

/** Schody na belkach, z poręczą po obu stronach. Idą od `a` do `b` prosto, w dowolną stronę. */
export function schodnia(s: Shape, a: Vec, b: Vec, wide: number, color: string, rail: string): Shape {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  const h = b[1] - a[1]
  const one = new Shape()
  const n = Math.max(3, Math.round(h / 0.1))
  for (let i = 0; i < n; i++)
    one.box(((i + 0.5) * long) / n, ((i + 1) * h) / n - 0.022, 0, (long / n) * 1.05, 0.022, wide, color, {
      bottom: true,
      top: shade(color, 1.2)
    })
  for (const m of [-1, 1]) {
    const z = (m * wide) / 2
    beam(one, [0, -0.02, z], [long, h - 0.02, z], 0.022, 0.07, rail, {caps: true})
    stick(one, [0, 0.19, z], [long, h + 0.19, z], 0.011, rail)
    for (let i = 0; i <= 3; i++) stick(one, [(long * i) / 3, (h * i) / 3, z], [(long * i) / 3, (h * i) / 3 + 0.19, z], 0.009, rail)
  }
  return s.add(one, a[0], a[1], a[2], -Math.atan2(b[2] - a[2], b[0] - a[0]))
}

/** Lądowisko: ośmiokąt z literą H, siatką bezpieczeństwa i zielonymi lampkami */
export function ladowisko(s: Shape, x: number, y: number, z: number, r: number, color: string, turn = 0): Shape {
  const n = 8
  const at = (i: number, k: number, up: number): Vec => naObwodzie(x, y + up, z, r * k, ((i + 0.5) / n) * TAU)
  s.as({season: 'odsniezany'}, q => q.cylinder(x, y, z, r, 0.06, '#e9ecec', {sides: n, turn: Math.PI / n, top: color}))
  for (let i = 1; i < n - 1; i++) s.tri(at(0, 1, 0), at(i + 1, 1, 0), at(i, 1, 0), '#6f7a84')
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      q.quad(at(i, 0.97, 0.064), at(i + 1, 0.97, 0.064), at(i + 1, 0.9, 0.064), at(i, 0.9, 0.064), T.biel)
      q.quad(at(i, 0.68, 0.064), at(i + 1, 0.68, 0.064), at(i + 1, 0.58, 0.064), at(i, 0.58, 0.064), T.zolty)
    }
    const h = new Shape().look({season: 'odsniezany'})
    for (const m of [-1, 1]) h.box(m * r * 0.19, 0, 0, r * 0.12, 0.008, r * 0.62, T.biel)
    h.box(0, 0, 0, r * 0.28, 0.008, r * 0.12, T.biel)
    q.add(h, x, y + 0.06, z, turn)
  })
  // Siatka wokół: kto zagapi się w niebo, wraca na górę po drabince
  for (let i = 0; i < n; i++) {
    stick(s, at(i, 0.98, 0.02), at(i, 1.1, 0.045), 0.009, '#c3cad0')
    stick(s, at(i, 1.1, 0.045), at(i + 1, 1.1, 0.045), 0.009, '#c3cad0')
    stick(s, at(i, 1.05, 0.03), at(i + 1, 1.05, 0.03), 0.006, '#aeb7bf')
  }
  return neon(s, q => {
    for (let i = 0; i < n; i += 2) {
      const p = at(i, 0.94, 0.06)
      q.box(p[0], p[1], p[2], 0.035, 0.03, 0.035, '#5dff9a')
    }
  })
}

/** Śmigłowiec, który przywozi pocztę, zmianę i zupę. Dziób w +X, płozy na y = 0. */
export function smiglowiec(s: Shape, x: number, y: number, z: number, turn: number, color: string): Shape {
  const one = new Shape().look({season: 'czysty', gloss: 0.6})
  one.add(
    warp(new Shape().look({season: 'czysty', gloss: 0.6}).ico(0, 0, 0, 0.13, [color, shade(color, 1.08)], {detail: 1}), ([a, b, c]) => [
      a * 1.5,
      b * (a > 0 ? 0.95 : 1),
      c * 0.95
    ]),
    0,
    0.2,
    0
  )
  glass(one, q =>
    q.add(
      warp(new Shape().look({season: 'czysty', gloss: 0.9}).ico(0, 0, 0, 0.115, ['#4d7690', '#5f8ba6']), ([a, b, c]) => [a * 1.25, b, c]),
      0.072,
      0.212,
      0
    )
  )
  beam(one, [-0.12, 0.23, 0], [-0.47, 0.27, 0], 0.07, 0.08, color, {tip: 0.45, caps: true})
  one
    .box(-0.47, 0.26, 0, 0.07, 0.13, 0.016, T.biel, {taper: 0.7, bottom: true})
    .box(-0.43, 0.27, 0, 0.05, 0.012, 0.17, T.biel, {bottom: true})
  one.box(-0.02, 0.31, 0, 0.15, 0.05, 0.09, '#e9ecec', {taper: 0.7}).box(-0.02, 0.35, 0, 0.022, 0.06, 0.022, T.czern)
  for (const m of [-1, 1]) {
    one.box(0, 0, m * 0.1, 0.34, 0.016, 0.018, '#3a3f4a', {bottom: true})
    for (const k of [-0.08, 0.08]) stick(one, [k, 0.01, m * 0.1], [k, 0.12, m * 0.05], 0.009, '#3a3f4a')
    plate(one, wall(0, m * 0.122, m > 0 ? 0 : Math.PI, 0.2), -m * 0.06, -0.04, 0.1, 0.1, T.biel, 0.004)
  }
  s.add(one, x, y, z, turn)
  const wirnik = new Shape().look({season: 'czysty'})
  wirnik.box(0, 0, 0, 0.84, 0.01, 0.036, '#4b5260', {bottom: true}).box(0, 0, 0, 0.036, 0.01, 0.84, '#4b5260', {bottom: true})
  return spin(s, {shape: wirnik, x: x - Math.cos(turn) * 0.02, y: y + 0.41, z: z + Math.sin(turn) * 0.02, axis: 'y', spins: 90})
}

/** Opona na burcie; `turn` jak w `wall`: strona, w którą patrzy */
export function opona(s: Shape, x: number, y: number, z: number, r: number, turn: number, color = '#2b2c33', n = 9): Shape {
  const w = wall(x, z, turn, y)
  const at = (i: number, k: number, out: number): Vec => {
    const g = (i / n) * TAU
    const [a, b] = [Math.cos(g) * r * k, Math.sin(g) * r * k]
    return [w.x + w.rx * a + w.ox * out, y + b, w.z + w.rz * a + w.oz * out]
  }
  const d = r * 0.5
  for (let i = 0; i < n; i++) {
    s.quad(at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1, d * 0.8), at(i, 1, d * 0.8), shade(color, 0.85))
    s.quad(at(i, 1, d * 0.8), at(i + 1, 1, d * 0.8), at(i + 1, 0.78, d), at(i, 0.78, d), color)
    s.quad(at(i, 0.78, d), at(i + 1, 0.78, d), at(i + 1, 0.5, d * 0.9), at(i, 0.5, d * 0.9), shade(color, 1.3))
    s.quad(at(i, 0.5, d * 0.9), at(i + 1, 0.5, d * 0.9), at(i + 1, 0.5, 0), at(i, 0.5, 0), shade(color, 0.7))
  }
  return s
}

/** Szalupa jak pomarańczowa kapsułka: zamknięta, niezatapialna i o smaku witaminy C. Dziób w +X. */
export function kapsula(s: Shape, x: number, y: number, z: number, l: number, turn: number, color = '#f07a2a'): Shape {
  const r = l * 0.2
  const one = new Shape().look({season: 'zwykly', gloss: 0.5})
  one.add(
    turned(
      new Shape().look({gloss: 0.5}).lathe(
        0,
        0,
        0,
        [
          [0, -l / 2],
          [r * 0.72, -l * 0.42],
          [r, -l * 0.18],
          [r, l * 0.16],
          [r * 0.6, l * 0.42],
          [0, l / 2]
        ],
        [shade(color, 0.92), color, shade(color, 1.05), color, shade(color, 0.92)],
        8,
        Math.PI / 8
      ),
      0,
      0,
      -Math.PI / 2
    )
  )
  one.box(-l * 0.16, r * 0.8, 0, l * 0.26, r * 0.5, r * 1.1, color, {taper: 0.75})
  glass(one, q => q.box(-l * 0.155, r * 0.98, 0, l * 0.25, r * 0.16, r * 1.02, '#33506b'))
  one.box(0, -r * 0.16, 0, l * 0.62, r * 0.2, r * 2.0, T.biel)
  return s.add(one, x, y, z, turn)
}

/** Hamak między słupkami, a w nim ten, kto ma akurat wachtę */
export function hamak(s: Shape, x: number, y: number, z: number, turn: number, color: string): Shape {
  const one = new Shape().look({season: 'czysty'})
  for (const m of [-1, 1]) one.box(m * 0.36, 0, 0, 0.03, 0.36, 0.03, '#f0bf2a')
  const n = 6
  const at = (i: number, k: number): Vec => {
    const t = (i / n) * 2 - 1
    return [t * 0.3, 0.13 + t * t * 0.16, k * 0.085 * (1 - t ** 4 * 0.8)]
  }
  for (const m of [-1, 1]) stick(one, [m * 0.3, 0.29, 0], [m * 0.36, 0.33, 0], 0.005, '#d8c8a0')
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? T.biel : color
    one.quad(at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, -1), c).quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), shade(c, 0.75))
  }
  one.box(0.03, 0.135, 0, 0.18, 0.07, 0.11, '#e5822c', {taper: 0.8}).box(0.17, 0.17, 0, 0.1, 0.05, 0.09, '#33506b', {taper: 0.9})
  one.box(-0.13, 0.155, 0, 0.1, 0.085, 0.09, '#8a6242').box(-0.155, 0.235, 0, 0.1, 0.022, 0.12, '#f0bf2a', {taper: 0.7, bottom: true})
  return s.add(one, x, y, z, turn)
}

/** Tablica na dwóch słupkach z napisem po obu stronach: na morzu nikt nie wie, skąd kto przypłynie. `y` to dół tablicy. */
export function tablica(
  s: Shape,
  x: number,
  y: number,
  z: number,
  text: string,
  h: number,
  board: string,
  color: string,
  noga = 0.1
): Shape {
  const wide = textWidth(text) * h + h * 0.8
  const tall = h * 1.5
  for (const m of [-0.36, 0.36]) s.box(x + m * wide, y - noga, z, 0.03, noga, 0.03, T.stal)
  s.box(x, y, z, wide, tall, 0.045, board, {bottom: true})
  return neon(
    s,
    q => {
      for (const m of [0, 1])
        letters(q, wall(x, z + (m ? -0.0225 : 0.0225), m * Math.PI), text, 0, y + tall / 2, h, color, {out: 0.005, bold: 1.35})
    },
    0.9
  )
}

/** Ktoś w kasku */
export const kask = (s: Shape, x: number, y: number, z: number, color = '#e5822c', h = 0.31): Shape =>
  figure(s, x, z, h, color, {y, hair: '#f0bf2a'})

/** Ta sama bryła, ale o kolorze każdej ścianki decyduje jej środek: tańsze niż osobna bryła na każdą plamę */
function pomaluj(src: Shape, paint: (x: number, y: number, z: number) => string, gloss: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss})
  const {position: p} = src
  const at = (i: number): Vec => [p[i]!, p[i + 1]!, p[i + 2]!]
  for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [at(i), at(i + 3), at(i + 6)]
    s.tri(a, b, c, paint((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3))
  }
  return s
}

/** Wróbel z blachy, prezes i logo w jednej osobie. Dziób w +Z, nóżki na y. */
export function wrobel(s: Shape, x: number, y: number, z: number, k: number, turn = 0): Shape {
  const one = new Shape().look({season: 'czysty', gloss: 0.25})
  const [braz, ciemny, krem] = ['#9a6638', '#5f3d24', '#efe2c8']
  for (const m of [-1, 1]) {
    stick(one, [m * 0.07, 0, 0.02], [m * 0.07, 0.12, 0], 0.016, '#e08a2a')
    one.box(m * 0.07, 0, 0.05, 0.055, 0.016, 0.11, '#e08a2a')
  }
  const tulow = new Shape().ico(0, 0, 0, 0.2, braz, {squash: 0.95, detail: 1})
  one.add(
    pomaluj(tulow, (_, b, c) => (c > 0.04 || b < -0.1 ? (b > 0.06 && c < 0.14 ? braz : krem) : b > 0.1 ? shade(braz, 1.12) : braz), 0.25),
    0,
    0.28,
    0
  )
  // Ogon i skrzydła z białą pręgą
  beam(one, [0, 0.3, -0.12], [0, 0.42, -0.38], 0.13, 0.035, ciemny, {tip: 0.75, caps: true})
  for (const m of [-1, 1]) {
    const w = new Shape().look({season: 'czysty', gloss: 0.25})
    w.box(0, 0, 0, 0.04, 0.17, 0.26, ciemny, {taper: 0.7, bottom: true}).box(m * 0.01, 0.06, 0.01, 0.036, 0.035, 0.2, T.biel)
    one.add(turned(w, -0.35), m * 0.185, 0.21, -0.045)
  }
  // Głowa: kasztanowa czapka, jasne policzki i czarny śliniaczek
  const glowa = new Shape().ico(0, 0, 0, 0.142, braz, {detail: 1})
  one.add(
    pomaluj(
      glowa,
      (a, b, c) => (c > 0.04 && Math.abs(a) < 0.06 && b < -0.03 ? '#26262e' : b < 0.045 && c > -0.05 ? krem : b < 0 ? braz : '#7a4a2a'),
      0.25
    ),
    0,
    0.5,
    0.06
  )
  for (const m of [-1, 1])
    one.box(m * 0.07, 0.51, 0.17, 0.036, 0.046, 0.03, '#17181d').box(m * 0.064, 0.534, 0.18, 0.014, 0.016, 0.014, T.biel)
  beam(one, [0, 0.49, 0.17], [0, 0.465, 0.31], 0.08, 0.065, '#f0a92a', {tip: 0.15, caps: true})
  // Kask, bo przepisy są także dla prezesa
  one.lathe(
    0,
    0.57,
    0.05,
    [
      [0.17, 0],
      [0.135, 0.01],
      [0.115, 0.07],
      [0, 0.11]
    ],
    ['#f6c915', '#ffd83a', '#ffe06a'],
    8
  )
  one.box(0, 0.566, 0.16, 0.17, 0.018, 0.13, '#f0bf2a', {bottom: true})
  return s.add(one, x, y, z, turn, k)
}
/** Ciężarówka z cysterną, przodem w +X; koła na y = 0 */
export function cysterna(s: Shape, x: number, z: number, turn: number, kabina: string, beczka: string): Shape {
  const one = new Shape().look({season: 'czysty', gloss: 0.5})
  one.box(0.02, 0.09, 0, 1.06, 0.04, 0.2, '#33353f', {bottom: true})
  one.bevel(0.44, 0.08, 0, 0.24, 0.3, 0.27, kabina, {r: 0.03, bottom: true})
  glass(one, q => {
    plate(q, wallOf(0.44, 0, 0.24, 0.27, 1), 0, 0.22, 0.2, 0.1, '#7fb0c6', 0.004)
    for (const side of [0, 2] as const) plate(q, wallOf(0.44, 0, 0.24, 0.27, side), side ? -0.02 : 0.02, 0.22, 0.13, 0.1, '#7fb0c6', 0.004)
  })
  neon(one, q => {
    for (const m of [-0.09, 0.09]) q.box(0.562, 0.12, m, 0.008, 0.03, 0.04, '#fff6d2')
  })
  one.barrel(-0.14, 0.27, 0, 0.135, 0.84, beczka, {sides: 10, cap: shade(beczka, 0.9)})
  for (const k of [-0.42, 0.14])
    one.tube(
      [
        [k - 0.03, 0.27, 0],
        [k + 0.03, 0.27, 0]
      ],
      0.14,
      T.czerwien,
      {sides: 10, caps: false}
    )
  one.box(-0.14, 0.4, 0, 0.5, 0.014, 0.1, '#8b94a1')
  for (const k of [-0.42, -0.26, 0.36]) one.barrel(k, 0.06, 0, 0.06, 0.26, '#24252c', {along: 'z', sides: 7, cap: '#c9ced6'})
  return s.add(one, x, 0.012, z, turn)
}

/** Dystrybutor na pokład: daszek z neonem, cena i dwa pistolety z każdej strony */
export function dystrybutor(s: Shape, x: number, y: number, z: number, color: string, cena: string, turn = 0): Shape {
  const one = new Shape().look({gloss: 0.5})
  one.bevel(0, 0, 0, 0.25, 0.36, 0.15, '#f2eee4', {r: 0.02})
  one.bevel(0, 0.36, 0, 0.28, 0.1, 0.18, color, {r: 0.022, bottom: true})
  for (const side of [0, 2] as const) {
    const w = wallOf(0, 0, 0.25, 0.15, side)
    plate(one, w, 0, 0.02, 0.21, 0.07, color, 0.004)
    one.as({season: 'czysty', gloss: 0.7}, q => plate(q, w, 0, 0.23, 0.19, 0.1, '#23252c', 0.005))
    neon(one, q => plate(q, w, 0, 0.265, 0.13, 0.032, cena, 0.007))
    neon(one, q => plate(q, wallOf(0, 0, 0.28, 0.18, side), 0, 0.39, 0.2, 0.035, '#ffd23f', 0.004), 0.85)
    const m = side ? -1 : 1
    for (const [i, c] of ['#2f8a5c', '#26282f'].entries()) {
      const a = (i ? 0.055 : -0.055) * m
      one.box(a, 0.12, m * 0.088, 0.032, 0.07, 0.03, c, {bottom: true})
      one.tube(
        [
          [a, 0.12, m * 0.09],
          [a + 0.02, 0.03, m * 0.13],
          [a + 0.05, 0.04, m * 0.12],
          [a + 0.045, 0.2, m * 0.08]
        ],
        0.009,
        '#26262e',
        {sides: 3, caps: false}
      )
    }
  }
  return s.add(one, x, y, z, turn)
}
