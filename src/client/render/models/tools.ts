import {hash, type Random, sequence} from '../../../shared/random.ts'
import {Shape, type Vec} from '../kit.ts'

export const C = {
  grass: '#86b84a',
  lawn: '#79ad43',
  hedge: '#2f6b45',
  leaf: '#5a9a45',
  leafDark: '#3f7d3a',
  soil: '#8a6a48',
  sand: '#ecd596',
  path: '#d9c9a4',
  asphalt: '#6a6c78',
  concrete: '#b9b3a8',
  concreteDark: '#8f8a84',
  stone: '#9a93a0',
  wood: '#a8753f',
  woodDark: '#6f4a2c',
  woodLight: '#d5a765',
  brick: '#b5533a',
  brickDark: '#8d3f30',
  white: '#f7f5ee',
  cream: '#f3e6c8',
  navy: '#14284b',
  yellow: '#f6c915',
  red: '#d8322a',
  green: '#1f8f5f',
  blue: '#2f78b7',
  steel: '#8d97a5',
  steelDark: '#4d5566',
  black: '#26262e',
  glass: '#54809f',
  glassDark: '#35506b',
  lamp: '#ffe9a8',
  gold: '#e0a92e',
  water: '#3f9fc7',
  pink: '#ef8f9f',
  rapeseed: '#f2cf2e',
  wheat: '#e0b04a'
} as const

export const PLASTER = ['#f3e6c8', '#e9b872', '#e08a6a', '#9cc5b0', '#b9c7e0', '#f0a9a0'] as const
export const ROOF = ['#b8452f', '#7a3b35', '#4d5566'] as const

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const along = (p: Vec, u: Vec, k: number, v: Vec, m: number): Vec => [
  p[0] + u[0] * k + v[0] * m,
  p[1] + u[1] * k + v[1] * m,
  p[2] + u[2] * k + v[2] * m
]

/** Belka od punktu do punktu, pod dowolnym kątem: `wide` w poziomie, `thick` w pionie, `tip` zwęża koniec */
export function beam(
  s: Shape,
  a: Vec,
  b: Vec,
  wide: number,
  thick: number,
  color: string,
  o: {tip?: number; caps?: boolean; glow?: number} = {}
): Shape {
  const d = unit(sub(b, a))
  const u = Math.abs(d[1]) > 0.999 ? ([1, 0, 0] as const) : unit(cross(d, [0, 1, 0]))
  const v = cross(u, d)
  const k = o.tip ?? 1
  const ring = (p: Vec, m: number): Vec[] => [
    along(p, u, (-wide / 2) * m, v, (-thick / 2) * m),
    along(p, u, (wide / 2) * m, v, (-thick / 2) * m),
    along(p, u, (wide / 2) * m, v, (thick / 2) * m),
    along(p, u, (-wide / 2) * m, v, (thick / 2) * m)
  ]
  const A = ring(a, 1)
  const B = ring(b, k)
  const g = o.glow ?? 0
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    if (k > 0) s.quad(A[j]!, A[i]!, B[i]!, B[j]!, color, g)
    else s.tri(A[j]!, A[i]!, b, color, g)
  }
  if (o.caps) {
    s.quad(A[0]!, A[1]!, A[2]!, A[3]!, color, g)
    if (k > 0) s.quad(B[3]!, B[2]!, B[1]!, B[0]!, color, g)
  }
  return s
}

/** Najtańszy drążek: trzy ścianki, na płoty, nogi i druty */
export function stick(s: Shape, a: Vec, b: Vec, r: number, color: string): Shape {
  const d = unit(sub(b, a))
  const u = Math.abs(d[1]) > 0.999 ? ([1, 0, 0] as const) : unit(cross(d, [0, 1, 0]))
  const v = cross(u, d)
  const at = (p: Vec, i: number): Vec => {
    const t = (i / 3) * Math.PI * 2 + Math.PI / 2
    return along(p, u, Math.cos(t) * r, v, Math.sin(t) * r)
  }
  for (let i = 0; i < 3; i++) s.quad(at(a, i + 1), at(a, i), at(b, i), at(b, i + 1), color)
  return s
}

/** Cztery ściany bez wieka i dna, gdy górę i tak zakrywa dach */
export function walls(s: Shape, x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow = 0): Shape {
  const l = x - w / 2
  const r = x + w / 2
  const f = z + d / 2
  const n = z - d / 2
  const t = y + h
  return s
    .quad([l, y, f], [r, y, f], [r, t, f], [l, t, f], color, glow)
    .quad([r, y, f], [r, y, n], [r, t, n], [r, t, f], color, glow)
    .quad([r, y, n], [l, y, n], [l, t, n], [r, t, n], color, glow)
    .quad([l, y, n], [l, y, f], [l, t, f], [l, t, n], color, glow)
}

/** Spód dachu. Cień rzucają tylko ścianki odwrócone od słońca, więc płaski dach bez spodu nie dałby go wcale. */
export function under(s: Shape, x: number, y: number, z: number, w: number, d: number, color: string): Shape {
  const l = x - w / 2
  const r = x + w / 2
  return s.quad([l, y, z - d / 2], [r, y, z - d / 2], [r, y, z + d / 2], [l, y, z + d / 2], color)
}

/** Dach dwuspadowy ze spodem */
export function roof(
  s: Shape,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  o: {along?: 'x' | 'z'; wall?: string} = {}
): Shape {
  return under(s.gable(x, y, z, w, h, d, color, o), x, y, z, w, d, color)
}

/** Dach kopertowy; `ridge` to długość kalenicy wzdłuż X, 0 daje dach namiotowy */
export function hip(s: Shape, x: number, y: number, z: number, w: number, h: number, d: number, color: string, ridge = 0, eave = 0): Shape {
  const l = x - w / 2
  const r = x + w / 2
  const f = z + d / 2
  const n = z - d / 2
  under(s, x, y, z, w, d, color)
  if (eave) walls(s, x, y, z, w, eave, d, color)
  const b = y + eave
  const p: Vec = [x - ridge / 2, b + h, z]
  const q: Vec = [x + ridge / 2, b + h, z]
  if (ridge) s.quad([l, b, f], [r, b, f], q, p, color).quad([r, b, n], [l, b, n], p, q, color)
  else s.tri([l, b, f], [r, b, f], p, color).tri([r, b, n], [l, b, n], p, color)
  return s.tri([r, b, f], [r, b, n], q, color).tri([l, b, n], [l, b, f], p, color)
}

/** Strona ściany: 0 przód (+Z), 1 prawo (+X), 2 tył, 3 lewo */
export type Side = 0 | 1 | 2 | 3
const RIGHT: readonly Vec[] = [
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 0, 1]
]
const OUT: readonly Vec[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0]
]

/** Naklejka na pionowej ścianie: (x, y, z) to jej środek na płaszczyźnie ściany, `lift` odsuwa ją, żeby nie migotała */
export function decal(
  s: Shape,
  side: Side,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  glow = 0,
  lift = 0.006
): Shape {
  const r = RIGHT[side]!
  const o = OUT[side]!
  const at = (a: number, b: number): Vec => [x + r[0] * a + o[0] * lift, y + b, z + r[2] * a + o[2] * lift]
  return s.quad(at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2), color, glow)
}

/** Płaska plama na ziemi albo dachu, widziana z góry */
export function flat(s: Shape, x: number, y: number, z: number, w: number, d: number, color: string, glow = 0): Shape {
  const l = x - w / 2
  const r = x + w / 2
  return s.quad([l, y, z + d / 2], [r, y, z + d / 2], [r, y, z - d / 2], [l, y, z - d / 2], color, glow)
}

/** Koło na ziemi: staw, rondo, klomb */
export function disc(s: Shape, x: number, y: number, z: number, r: number, color: string, sides = 8, rz = r, glow = 0): Shape {
  const at = (i: number): Vec => [x + Math.cos((i / sides) * Math.PI * 2) * r, y, z - Math.sin((i / sides) * Math.PI * 2) * rz]
  for (let i = 1; i < sides - 1; i++) s.tri(at(0), at(i), at(i + 1), color, glow)
  return s
}

/** Okna w rzędach na jednej ścianie. `lit` to udział tych, które zapalą się nocą. */
export function windows(
  s: Shape,
  side: Side,
  plane: number,
  at: readonly number[],
  rows: readonly number[],
  w: number,
  h: number,
  random: Random,
  o: {glass?: string; frame?: string; lit?: number; edge?: number} = {}
): Shape {
  for (const y of rows) {
    for (const a of at) {
      const x = side === 0 || side === 2 ? a : side === 1 ? plane : -plane
      const z = side === 0 ? plane : side === 2 ? -plane : a
      const e = o.edge ?? 0.03
      if (o.frame) decal(s, side, x, y, z, w + e, h + e, o.frame)
      decal(s, side, x, y, z, w, h, o.glass ?? C.glass, random() < (o.lit ?? 0.7) ? 1 : 0, 0.012)
    }
  }
  return s
}

/** Koło pojazdu wzdłuż osi Z: bieżnik i sama zewnętrzna tarcza z kołpakiem */
export function wheel(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  wide: number,
  side: 1 | -1,
  color: string,
  hub: string,
  sides = 7
): Shape {
  const at = (i: number, dz: number, k = 1, n = sides): Vec => {
    const a = (i / n) * Math.PI * 2 + 0.3
    return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + dz]
  }
  for (let i = 0; i < sides; i++) s.quad(at(i, wide / 2), at(i, -wide / 2), at(i + 1, -wide / 2), at(i + 1, wide / 2), color)
  const out = (side * wide) / 2
  const face = (n: number, k: number, dz: number, c: string): void => {
    for (let i = 1; i < n - 1; i++) {
      const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i]
      s.tri(at(0, dz, k, n), at(a, dz, k, n), at(b, dz, k, n), c)
    }
  }
  face(sides, 1, out, color)
  if (hub !== color) face(5, 0.55, out + side * 0.004, hub)
  return s
}

/** Nowy kształt z wierzchołkami przesuniętymi przez `move`, z policzonymi od nowa normalnymi */
export function warp(src: Shape, move: (p: Vec) => Vec): Shape {
  const s = new Shape()
  const {position: p, color, glow} = src
  for (let i = 0; i < p.length; i += 9) {
    const a = move([p[i]!, p[i + 1]!, p[i + 2]!])
    const b = move([p[i + 3]!, p[i + 4]!, p[i + 5]!])
    const c = move([p[i + 6]!, p[i + 7]!, p[i + 8]!])
    const n = unit(cross(sub(b, a), sub(c, a)))
    s.position.push(...a, ...b, ...c)
    s.normal.push(...n, ...n, ...n)
  }
  for (const v of color) s.color.push(v)
  for (const v of glow) s.glow.push(v)
  return s
}

/** Obrót w radianach: najpierw wokół X, potem Y, na końcu Z */
export const turned = (src: Shape, rx: number, ry = 0, rz = 0): Shape =>
  warp(src, ([x, y, z]) => {
    const y1 = y * Math.cos(rx) - z * Math.sin(rx)
    const z1 = y * Math.sin(rx) + z * Math.cos(rx)
    const x2 = x * Math.cos(ry) + z1 * Math.sin(ry)
    const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry)
    return [x2 * Math.cos(rz) - y1 * Math.sin(rz), x2 * Math.sin(rz) + y1 * Math.cos(rz), z2]
  })

/**
 * Drobne nierówności jak z ręcznego strugania. Ten sam punkt przesuwa się zawsze tak samo, więc bryła się nie rozrywa,
 * a punkty leżące na ziemi zostają na ziemi.
 */
export const carved = (src: Shape, amount: number, seed: number): Shape =>
  warp(src, p => {
    const key = (v: number): number => Math.round((v + 0.000_013) * 5000)
    const h = hash(key(p[0]), key(p[1]), hash(key(p[2]), seed))
    const part = (shift: number): number => (((h >>> shift) & 1023) / 1023 - 0.5) * 2 * amount
    return [p[0] + part(0), p[1] > 0 ? Math.max(0, p[1] + part(10)) : p[1], p[2] + part(20)]
  })

/** Kropki na ściankach innego kształtu: owoce i kwiaty leżą na liściach, więc nie wystają poza obrys korony */
export function dots(s: Shape, on: Shape, faces: readonly number[], size: number, color: string): Shape {
  const {position: p, normal: n} = on
  for (const f of faces) {
    const i = f * 9
    const a: Vec = [p[i]!, p[i + 1]!, p[i + 2]!]
    const out: Vec = [n[i]!, n[i + 1]!, n[i + 2]!]
    const mid = [0, 1, 2].map(k => (p[i + k]! + p[i + 3 + k]! + p[i + 6 + k]!) / 3 + out[k]! * 0.006) as [number, number, number]
    const u = unit(sub(a, mid))
    const v = cross(out, u)
    s.quad(along(mid, u, size, v, 0), along(mid, u, 0, v, size), along(mid, u, -size, v, 0), along(mid, u, 0, v, -size), color)
  }
  return s
}

/** Kształty z pamięci: ten sam numer wariantu to zawsze ten sam obiekt */
export function variants(count: number, make: (variant: number, random: Random) => Shape): (seed: number) => Shape {
  const made: (Shape | undefined)[] = []
  return seed => {
    // Świat losuje ziarnem też co innego, więc bez mieszania warianty zlepiałyby się w pasy
    const v = hash(Math.trunc(seed), 41) % count
    return (made[v] ??= make(v, sequence(hash(v, 97))))
  }
}
