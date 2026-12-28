import {hash} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  bench,
  door,
  figure,
  gableRoof,
  globe,
  neon,
  nth,
  pane,
  patch,
  plate,
  shine,
  sign,
  slab,
  spread,
  T,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, variants} from '../tools.ts'
import {beczka, kolo, lina, skrzynia, szalupa} from '../../statki/osprzet.ts'

// Port: wszystko na palach, przy linie i pod mewami. Front na +Z, czyli od lądu; woda zaczyna się z tyłu.
// Budynki na wodzie (`onWater`) mają deski na wysokości lądu, a tafla leży 0.22 niżej.

/** Wierzch desek: tyle nad brzegiem, żeby but nie zahaczał */
export const DESKI = 0.024
const DNO = -0.62
const PAL = '#6f5a44'
const DECHY = ['#b98e5c', '#a97d4e', '#c49a68', '#9f7950'] as const

const pal = (s: Shape, x: number, z: number, top = DESKI, r = 0.045, color = PAL): Shape => {
  s.cylinder(x, DNO, z, r, top - DNO, color, {sides: 6, top: shade(color, 1.35)})
  // Glony kończą się tam, gdzie sięga woda
  return s.cylinder(x, -0.3, z, r * 1.12, 0.12, '#4f6b3f', {sides: 6})
}

/** Pomost z desek ułożonych w poprzek, na legarach i palach. `along` to kierunek chodzenia. */
export function pomostZDesek(
  s: Shape,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  o: {along?: 'x' | 'z'; seed?: number; step?: number; pale?: number; board?: number; colors?: readonly string[]; y?: number} = {}
): Shape {
  const along = o.along ?? 'z'
  const y = o.y ?? DESKI
  const colors = o.colors ?? DECHY
  const [u0, u1, v0, v1] = along === 'z' ? [z0, z1, x0, x1] : [x0, x1, z0, z1]
  const n = Math.max(1, Math.round((u1 - u0) / (o.board ?? 0.11)))
  const w = (u1 - u0) / n
  const mid = (v0 + v1) / 2
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      const h = hash(i, o.seed ?? 1, 17)
      const long = v1 - v0 - 0.02 + ((h & 7) / 7) * 0.05
      const u = u0 + (i + 0.5) * w
      const c = nth(colors, h >> 4)
      const lift = ((h >> 8) & 3) * 0.0015
      if (along === 'z') q.box(mid, y - 0.03, u, long, 0.03 + lift, w * 0.88, c, {bottom: true})
      else q.box(u, y - 0.03, mid, w * 0.88, 0.03 + lift, long, c, {bottom: true})
    }
  })
  for (const v of [v0 + 0.1, v1 - 0.1])
    if (along === 'z') s.box(v, y - 0.09, (u0 + u1) / 2, 0.06, 0.06, u1 - u0, shade(PAL, 0.9), {bottom: true})
    else s.box((u0 + u1) / 2, y - 0.09, v, u1 - u0, 0.06, 0.06, shade(PAL, 0.9), {bottom: true})
  const m = Math.max(1, Math.round((u1 - u0) / (o.pale ?? 0.9)))
  for (let i = 0; i <= m; i++) {
    const u = u0 + 0.08 + ((u1 - u0 - 0.16) * i) / m
    for (const v of [v0 + 0.07, v1 - 0.07]) {
      const tall = i === m || (i + (v > mid ? 1 : 0)) % 2 ? y - 0.02 : y + 0.16
      if (along === 'z') pal(s, v, u, tall)
      else pal(s, u, v, tall)
    }
  }
  return s
}

/** Knaga albo polerek z obłożoną liną */
function poler(s: Shape, x: number, z: number, y = DESKI, color = '#2f3a4a'): Shape {
  s.cylinder(x, y, z, 0.028, 0.07, color, {sides: 6}).cylinder(x, y + 0.07, z, 0.042, 0.02, shade(color, 1.5), {sides: 6})
  return s.cylinder(x, y + 0.02, z, 0.036, 0.03, '#d8c8a0', {sides: 6})
}

/** Zwinięta lina */
const zwoj = (s: Shape, x: number, z: number, r = 0.07, y = DESKI): Shape => {
  for (let i = 0; i < 3; i++) s.cylinder(x, y + i * 0.016, z, r * (1 - i * 0.16), 0.016, i % 2 ? '#c9b88c' : '#d8c8a0', {sides: 8})
  return s
}

function lampaMorska(s: Shape, x: number, z: number, y = DESKI, h = 0.62): Shape {
  s.box(x, y, z, 0.03, h, 0.03, '#33506b')
  stick(s, [x, y + h, z], [x + 0.09, y + h - 0.01, z], 0.01, '#33506b')
  s.lathe(
    x + 0.09,
    y + h - 0.05,
    z,
    [
      [0.045, 0],
      [0.012, 0.04]
    ],
    '#33506b',
    7
  )
  neon(s, q => q.ico(x + 0.09, y + h - 0.06, z, 0.028, '#ffe0a8'))
  return shine(s, x + 0.09, z, 1.1, '#ffd9a0', 0.8)
}

/** Mewa: jedna noga, zero skrupułów */
export function mewa(s: Shape, x: number, y: number, z: number, turn = 0): Shape {
  const one = new Shape().look({season: 'czysty'})
  one.box(0, 0.03, 0, 0.016, 0.03, 0.006, T.pomarancz)
  one.box(0, 0.05, 0, 0.085, 0.045, 0.045, T.biel, {taper: 0.8, bottom: true})
  one.box(-0.03, 0.078, 0, 0.09, 0.016, 0.05, '#9aa7b3', {taper: 0.7})
  one.box(0.045, 0.085, 0, 0.034, 0.036, 0.032, T.biel)
  one.box(0.071, 0.095, 0, 0.026, 0.012, 0.012, '#f0b32a')
  for (const m of [-1, 1]) one.box(0.052, 0.104, m * 0.0165, 0.008, 0.008, 0.002, T.czern)
  return s.add(one, x, y - 0.03, z, turn)
}

const drabinka = (s: Shape, x: number, z: number, side: 1 | -1 = 1): Shape => {
  for (const k of [-0.05, 0.05]) stick(s, [x, DESKI + 0.12, z + k], [x, -0.45, z + k], 0.01, '#c3cad0')
  for (let i = 0; i < 5; i++) stick(s, [x, -0.38 + i * 0.09, z - 0.05], [x, -0.38 + i * 0.09, z + 0.05], 0.008, '#c3cad0')
  return stick(s, [x, DESKI + 0.12, z + 0.05], [x - side * 0.07, DESKI + 0.01, z + 0.05], 0.01, '#c3cad0')
}

/** Pomost 1×2: brzeg jest na dole planu, więc deski biegną od +Z w wodę */
export const pomost = variants(4, (v, random) => {
  const s = new Shape()
  pomostZDesek(s, -0.94, -0.98, -0.06, 1, {seed: v + 1, colors: v === 2 ? ['#8f8a80', '#a09a8e', '#837d73', '#aaa497'] : DECHY})
  poler(s, -0.84, -0.6)
  poler(s, -0.16, -0.6)
  poler(s, -0.84, 0.45)
  poler(s, -0.16, 0.45)
  zwoj(s, -0.76, -0.36, 0.06)
  lampaMorska(s, -0.88, -0.9)
  drabinka(s, -0.045, -0.2)
  mewa(s, -0.13, DESKI + 0.15, 0.03 + (random() - 0.5) * 0.02, random() * 6)
  const extra = v % 4
  if (extra === 0) {
    // Wędka, której właściciel poszedł po robaki
    stick(s, [-0.3, DESKI, -0.8], [0.14, 0.56, -0.96], 0.008, '#8a5a33')
    stick(s, [0.14, 0.56, -0.96], [0.2, -0.24, -0.98], 0.002, T.biel)
    s.cylinder(-0.45, DESKI, -0.76, 0.05, 0.09, '#2f78b0', {sides: 7, r2: 0.06, top: '#46abd0'})
  } else if (extra === 1) {
    kolo(s, -0.88, 0.36, -0.86, 0.07, 1)
    skrzynia(s, -0.7, DESKI, 0.76, 0.14, undefined, 0.3)
  } else if (extra === 2) {
    // Ręcznik i klapki: ktoś jest w wodzie albo już nie
    s.box(-0.36, DESKI, -0.7, 0.18, 0.006, 0.32, '#c9574b').box(-0.36, DESKI + 0.006, -0.62, 0.18, 0.002, 0.05, T.biel)
    for (const k of [0, 0.05]) s.box(-0.56 + k, DESKI, -0.52, 0.03, 0.014, 0.07, '#f0bf2a')
  } else {
    beczka(s, -0.76, DESKI, 0.76, 0.06)
    bench(s, -0.78, 0.1, Math.PI / 2)
  }
  return s
})

/** Żebra przyszłej łodzi na pochylni */
function szkielet(s: Shape, x: number, y: number, z: number, l: number, w: number, h: number, color: string): void {
  // Dziób patrzy w wodę, czyli w -Z
  beam(s, [x, y, z + l / 2], [x, y, z - l * 0.36], 0.035, 0.05, shade(color, 0.8), {caps: true})
  beam(s, [x, y, z - l * 0.36], [x, y + h * 1.25, z - l / 2], 0.035, 0.05, shade(color, 0.8), {caps: true})
  const n = 6
  const half = (t: number): number => (w / 2) * (t < 0.6 ? 0.75 + t * 0.42 : 1 - ((t - 0.6) / 0.4) ** 1.5 * 0.95)
  const rim: [Vec, Vec][] = []
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 0.86
    const pz = z + l / 2 - t * l
    const k = half(t)
    const low = y + (t > 0.7 ? (t - 0.7) * h * 0.8 : 0)
    for (const m of [1, -1]) {
      beam(s, [x, low, pz], [x + m * k * 0.75, low + h * 0.3, pz], 0.022, 0.026, color)
      beam(s, [x + m * k * 0.75, low + h * 0.3, pz], [x + m * k, y + h, pz], 0.022, 0.026, color, {caps: true})
    }
    rim.push([
      [x + k, y + h, pz],
      [x - k, y + h, pz]
    ])
  }
  for (let i = 1; i < rim.length; i++) for (const m of [0, 1] as const) beam(s, rim[i - 1]![m], rim[i]![m], 0.02, 0.03, shade(color, 1.1))
  for (const m of [0, 1] as const) beam(s, rim.at(-1)![m], [x, y + h * 1.2, z - l / 2 + 0.01], 0.02, 0.03, shade(color, 1.1))
  // Kilka klepek już przybitych, tylko z jednej strony
  for (let i = 1; i < 4; i++)
    for (const t of [0.4, 0.62]) {
      const [p, q] = [rim[i - 1]![0], rim[i]![0]]
      beam(
        s,
        [p[0] - 0.02 * (1 - t), y + h * t, p[2]],
        [q[0] - 0.02 * (1 - t), y + h * t, q[2]],
        0.014,
        h * 0.19,
        i % 2 ? '#d9ad6c' : '#cfa268'
      )
    }
}

/** Szopa szkutnika: pochylnia do wody, na niej łódka w kawałkach, a obok wszystko, co zostało */
const stoczniaMala = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, roofing] = nth(
    [
      ['#8f5f3f', '#4d6a6f'],
      ['#5f7f8c', '#8a4a38'],
      ['#a8763f', '#5a5f4a']
    ] as const,
    v
  )
  patch(s, 0, 0, 1.99, 1.99, '#c9b48a', 0)
  for (const [i, x] of [-0.7, -0.2, 0.35, 0.75].entries()) patch(s, x, 0.5 - i * 0.28, 0.34, 0.24, '#d6c399', 1)
  // Szopa z lewej, otwarta na pochylnię
  const [x, z, w, d, h] = [-0.52, 0.1, 0.84, 1.34, 0.66]
  for (const [a, b] of [
    [-0.9, 0.73],
    [-0.14, 0.73],
    [-0.9, 0.06],
    [-0.14, 0.06],
    [-0.9, -0.53],
    [-0.14, -0.53]
  ] as const)
    s.box(a, 0, b, 0.06, h, 0.06, shade(paint, 0.7))
  // Ściany z pionowych desek: tył, bok i połowa frontu
  const sciana = (q: ReturnType<typeof wall>, from: number, to: number, seed: number): void => {
    const n = Math.round((to - from) / 0.085)
    for (let i = 0; i < n; i++) {
      const k = hash(i, seed, v)
      slab(
        s,
        q,
        from + ((i + 0.5) / n) * (to - from),
        0,
        ((to - from) / n) * 0.92,
        h - (k % 4) * 0.012,
        0.018,
        shade(paint, 0.88 + (k % 5) * 0.06),
        {from: -0.018, bottom: false}
      )
    }
  }
  sciana(wallOf(x, z, w, d, 3), -d / 2, d / 2, 1)
  sciana(wallOf(x, z, w, d, 2), -w / 2, w / 2, 2)
  sciana(wallOf(x, z, w, d, 0), -w / 2, w / 2, 3)
  const f = wallOf(x, z, w, d, 0)
  pane(s, f, -0.22, 0.24, 0.2, 0.2, random, {frame: T.biel, bars: [1, 1], sill: T.drewnoC, lit: 1})
  door(s, f, 0.18, '#33506b', {wide: 0.24, h: 0.46, frame: T.biel, step: false, lamp: true})
  gableRoof(s, x, h, z, w, 0.34, d, roofing, {along: 'z', wall: shade(paint, 1.05), eave: 0.06, verge: 0.05})
  sign(s, wall(x, z + d / 2 + 0.056, 0), 'SZKUTNIK', 0, h + 0.12, 0.075, '#f2eee4', '#33506b', {deep: 0.02, pad: 0.018, neon: 0.25})
  // Koło ratunkowe na szczycie i wiosła oparte o ścianę
  kolo(s, x, h + 0.25, z + d / 2 + 0.06, 0.055)
  // Wnętrze widać z boku: stół z imadłem i zapach żywicy
  s.box(-0.72, 0, -0.1, 0.22, 0.2, 0.6, T.drewno, {top: T.drewnoJ})
  s.box(-0.7, 0.2, -0.24, 0.1, 0.05, 0.05, T.czerwien).box(-0.72, 0.2, 0.04, 0.05, 0.03, 0.14, T.stal)
  shine(
    neon(s, q => q.box(x, h - 0.02, z, 0.08, 0.03, 0.08, '#ffd9a0')),
    x + 0.2,
    z,
    1.3,
    '#ffc27a',
    0.8
  )
  // Pochylnia schodzi w stronę wody
  for (const k of [-0.17, 0.17]) beam(s, [0.44 + k, 0.07, 0.8], [0.44 + k, 0.02, -0.98], 0.05, 0.05, T.stal, {caps: true})
  for (let i = 0; i < 8; i++) s.box(0.44, 0, 0.72 - i * 0.235, 0.62, 0.035, 0.09, i % 2 ? '#7a5a3a' : '#8a6844')
  for (const k of [0.3, -0.4]) s.box(0.44, 0.05, k, 0.34, 0.07, 0.07, '#5a4430')
  if (v === 1) szalupa(s, 0.44, 0.13, -0.05, 1.05, '#c4392c', null, Math.PI / 2)
  else szkielet(s, 0.44, 0.15, -0.05, 1.15, 0.46, 0.24, v ? '#c98f54' : '#d9ad6c')
  // Wciągarka, farby, deski i wiór
  s.box(0.44, 0, 0.9, 0.2, 0.05, 0.14, T.stal).barrel(0.44, 0.1, 0.9, 0.05, 0.16, '#c9574b', {along: 'x', sides: 7, cap: T.stal})
  lina(s, [0.44, 0.12, 0.88], [0.44, 0.16, 0.5], 0.006, '#33343c')
  for (let i = 0; i < 5; i++) s.box(0.88, 0.03 * i, -0.3, 0.16, 0.024, 0.9 - i * 0.03, i % 2 ? '#d9ad6c' : '#cfa268')
  for (const [i, [px, pz]] of (
    [
      [0.06, 0.62],
      [0.13, 0.7],
      [0.05, 0.75]
    ] as const
  ).entries())
    s.cylinder(px, 0, pz, 0.035, 0.07, nth(['#c9ced2', '#b8bec4'], i), {sides: 7, top: nth(['#c4392c', '#f0bf2a', '#2f78b0'], i)})
  s.box(0.82, 0, 0.62, 0.05, 0.16, 0.05, T.drewnoC)
    .box(0.72, 0, 0.62, 0.05, 0.16, 0.05, T.drewnoC)
    .box(0.77, 0.16, 0.62, 0.3, 0.022, 0.12, T.drewnoJ)
  for (const k of [-0.05, 0.08]) stick(s, [-0.98 + 0.02, 0, 0.5 + k], [-0.95, 0.72, 0.4 + k], 0.011, T.drewnoJ)
  figure(s, 0.02, -0.28, 0.3, '#5a7f8c', {hair: '#cfd0cc'})
  mewa(s, x + 0.02, h + 0.4, z - 0.4, 2)
  globe(s, 0.92, 0.92, 0.42)
  return s
})

/** Przystań: budka bosmana na palach, dwa pomosty i łódki między nimi */
export const przystan = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, roofing] = nth(
    [
      ['#2f78b0', '#c4552f'],
      ['#c9574b', '#4d5566'],
      ['#3f8f6f', '#8a4a38']
    ] as const,
    v
  )
  pomostZDesek(s, -1.46, 0.52, 1.46, 1.48, {along: 'x', seed: 3 + v, pale: 0.96})
  pomostZDesek(s, -1.36, -1.48, -0.64, 0.52, {seed: 5 + v})
  pomostZDesek(s, 0.64, -1.48, 1.36, 0.52, {seed: 7 + v})
  // Budka bosmana
  const [x, z, w, d, h] = [-1.0, 0.96, 0.76, 0.66, 0.54]
  s.box(x, DESKI, z, w + 0.06, 0.04, d + 0.06, T.drewnoC)
  s.box(x, DESKI + 0.04, z, w, h, d, T.biel)
  const y = DESKI + 0.04
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k, y)
    const long = k % 2 ? d : w
    for (let i = 0; i < 4; i++) plate(s, q, 0, 0.02 + i * 0.13, long, 0.065, i % 2 ? T.biel : paint, 0.004)
  }
  const f = wallOf(x, z, w, d, 0, y)
  door(s, f, 0.2, T.granat, {wide: 0.2, h: 0.4, frame: T.biel, step: false})
  pane(s, f, -0.15, 0.2, 0.22, 0.2, random, {frame: T.biel, bars: [1, 0], lit: 1, flowers: true})
  for (const k of [1, 3] as const) pane(s, wallOf(x, z, w, d, k, y), 0, 0.2, 0.24, 0.2, random, {frame: T.biel, bars: [1, 0], lit: 1})
  gableRoof(s, x, y + h, z, w, 0.24, d, roofing, {along: 'x', wall: T.biel, eave: 0.07, verge: 0.06})
  sign(s, wall(x, z + d / 2 + 0.075, 0), 'BOSMAN', 0, y + h + 0.02, 0.075, T.granat, '#ffe0a8', {deep: 0.02, pad: 0.016, neon: 0.8})
  // Maszt z flagami, które coś znaczą, ale nikt nie pamięta co
  s.box(-0.5, DESKI, 0.72, 0.026, 1.3, 0.026, T.biel)
  stick(s, [-0.72, 1.04, 0.72], [-0.28, 1.04, 0.72], 0.009, T.biel)
  s.as({season: 'czysty', sway: 0.35}, q => {
    for (const [i, [px, py]] of (
      [
        [-0.7, 0.98],
        [-0.7, 0.84],
        [-0.3, 0.98],
        [-0.3, 0.84],
        [-0.49, 1.26]
      ] as const
    ).entries()) {
      const c = nth(['#f0bf2a', '#2f78b0', '#c4392c', T.biel, '#c4392c'], i + v)
      q.quad([px, py - 0.1, 0.725], [px + 0.13, py - 0.1, 0.74], [px + 0.13, py, 0.74], [px, py, 0.725], c)
      q.quad([px + 0.13, py - 0.1, 0.74], [px, py - 0.1, 0.725], [px, py, 0.725], [px + 0.13, py, 0.74], shade(c, 0.85))
    }
  })
  // Łódki stoją w środku, bo między pomostami nie buja
  const boats = ['#c4392c', '#f0bf2a', '#2f8a5c', '#2f78b0', '#e98fa8']
  for (const [i, pz] of [-1.12, -0.62, -0.12].entries()) {
    const side = i % 2 ? 1 : -1
    szalupa(s, side * 0.3, -0.27, pz, 0.54, nth(boats, i + v), i === 1 ? '#e9e4d8' : null, side > 0 ? Math.PI : 0)
    lina(s, [side * 0.55, -0.16, pz], [side * 0.7, DESKI + 0.05, pz + 0.1], 0.005, '#d8c8a0')
    poler(s, side * 0.71, pz + 0.12)
  }
  for (const px of [-1.28, 1.28]) lampaMorska(s, px, -1.4)
  lampaMorska(s, 1.36, 0.62)
  for (const px of [-1.28, 0.72]) poler(s, px, -0.9)
  poler(s, 1.28, -0.4)
  zwoj(s, 1.2, -1.1)
  zwoj(s, -0.78, -1.3, 0.055)
  // Lodówka z lodami i kosz z kapokami
  s.box(-0.35, DESKI, 1.12, 0.26, 0.17, 0.16, T.biel, {top: '#a9d0d8'}).box(-0.35, DESKI + 0.05, 1.202, 0.2, 0.06, 0.004, paint)
  for (const [i, px] of [0.1, 0.24, 0.38].entries()) s.box(px, DESKI, 0.62, 0.1, 0.14, 0.05, nth([T.pomarancz, '#f0bf2a'], i), {taper: 0.8})
  s.box(0.24, DESKI + 0.17, 0.62, 0.46, 0.02, 0.03, T.drewno)
    .box(0.03, DESKI, 0.62, 0.025, 0.2, 0.025, T.drewno)
    .box(0.45, DESKI, 0.62, 0.025, 0.2, 0.025, T.drewno)
  bench(s, 0.92, 1.28, Math.PI)
  skrzynia(s, 1.28, DESKI, 1.1, 0.15, undefined, 0.2)
  beczka(s, 1.1, DESKI, 0.74, 0.06, '#2f78b0')
  kolo(s, 1.345, 0.4, 0.62, 0.07, 1)
  figure(s, -0.62, 1.3, 0.31, T.granat, {y: DESKI, hair: '#cfd0cc'})
  mewa(s, x, y + h + 0.27, z, 0.6)
  mewa(s, 0.71, DESKI + 0.14, -1.4, 3)
  for (const t of spread(2, 1.1, 0.3)) mewa(s, t, DESKI + 0.03, 0.75, t * 4)
  return shine(s, x, 1.5, 1.2, '#ffd9a0', 0.8)
})

export const MODELE_PORTY: Record<string, (seed: number) => Shape> = {
  pomost,
  'stocznia-mala': stoczniaMala,
  przystan
}
