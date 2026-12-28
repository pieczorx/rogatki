import {Matrix4} from 'three'
import type {Random} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  canopy,
  door,
  flatRoof,
  figure,
  gableRoof,
  hipRoof,
  neon,
  nth,
  on,
  type Pane,
  pane,
  parked,
  plate,
  shell,
  slab,
  spread,
  T,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {column} from './cuda/czesci.ts'

// Wspólne klocki budynków publicznych: gmach z oknami, portyk, trybuna, kolejka, jupiter i wozy na sygnale

export const TAU = Math.PI * 2
export const ZLOTO = '#d9b24a'

/** Coś zbudowane na leżąco staje do pionu, zwrócone na +Z */
export const OBROT = new Matrix4().makeRotationX(Math.PI / 2)
/** To samo, ale zwrócone na +X */
export const POPRZEK = new Matrix4().makeRotationZ(-Math.PI / 2)
/** Napis czytany z góry na dół, jak na grzbiecie książki */
export const bokiem = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x, y, z)
/** Blat odchylony do widza */
export const pochyl = (x: number, y: number, z: number, a: number): Matrix4 => new Matrix4().makeRotationX(a).setPosition(x, y, z)

// --- Gmach ---

interface Gmach {
  mur: string
  trim?: string
  cokol?: string
  /** Wysokość piętra i odstęp między oknami */
  pietro?: number
  co?: number
  okno?: readonly [number, number]
  pane?: Pane
  dach?: 'plaski' | 'kopertowy' | 'szczyt'
  kolor?: string
  wznios?: number
  /** Tyle ściany nad wejściem zostaje bez okien i na tylu piętrach */
  przerwa?: number
  naPietrach?: number
  /** Ściany bez okien */
  slepe?: readonly number[]
}

/** Murowany budynek z cokołem, oknami dookoła, gzymsem i dachem. Zwraca wysokość murów. */
export function gmach(s: Shape, x: number, z: number, w: number, d: number, n: number, random: Random, o: Gmach): number {
  const {pietro = 0.46, co = 0.27, okno = [0.13, 0.25]} = o
  const trim = o.trim ?? T.biel
  const h = n * pietro + 0.1
  s.box(x, 0, z, w + 0.05, 0.08, d + 0.05, o.cokol ?? shade(o.mur, 0.7))
  shell(s, x, 0.08, z, w, h - 0.08, d, o.mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k)
    const long = k % 2 ? d : w
    if (!o.slepe?.includes(k)) {
      const list = spread(Math.max(1, Math.round((long - 0.06) / co)), long - 0.06)
      for (let r = 0; r < n; r++) {
        const y = 0.09 + r * pietro + (pietro - okno[1]) * 0.45
        for (const a of list) {
          if (!k && o.przerwa && r < (o.naPietrach ?? 1) && Math.abs(a) < o.przerwa / 2) continue
          pane(s, q, a, y, okno[0], okno[1], random, o.pane ?? {frame: trim, bars: [1, 1], sill: trim})
        }
      }
    }
    for (let r = 1; r < n; r++) slab(s, q, 0, 0.07 + r * pietro, long + 0.01, 0.028, 0.02, trim)
    slab(s, q, 0, h - 0.05, long + 0.04, 0.05, 0.035, trim)
  }
  const kolor = o.kolor ?? '#b8613f'
  if (o.dach === 'kopertowy') hipRoof(s, x, h, z, w, o.wznios ?? 0.3, d, kolor, w >= d ? w - d * 0.8 : w * 0.8 - d, 0.06)
  else if (o.dach === 'szczyt')
    gableRoof(s, x, h, z, w, o.wznios ?? 0.34, d, kolor, {along: w >= d ? 'x' : 'z', wall: o.mur, eave: 0.06, verge: 0.04})
  else flatRoof(s, x, h, z, w, d, trim, {h: 0.07})
  return h
}

interface Portyk {
  n?: number
  deep?: number
  color?: string
  roof?: string
  r?: number
  y?: number
  steps?: number
  pitch?: number
}

/** Schody, kolumnada i tympanon przy ścianie z licem w `z`. Zwraca fryz, na którym mieści się napis. */
export function portyk(s: Shape, x: number, z: number, wide: number, h: number, o: Portyk = {}): Wall {
  const {n = 4, deep = 0.3, color = '#f3ead6', roof = '#8b95a1', r = 0.045, y = 0.12, steps = 3} = o
  for (let i = 0; i < steps; i++) {
    const long = deep + (steps - i) * 0.055
    s.box(x, 0, z + long / 2, wide + 0.06 + (steps - i) * 0.05, (y * (i + 1)) / steps, long, shade('#b9b0a0', 0.94 + i * 0.05))
  }
  for (let i = 0; i < n; i++) column(s, x - wide / 2 + r * 1.3 + (i * (wide - r * 2.6)) / (n - 1), y, z + deep - r * 1.5, r, h, color)
  s.box(x, y + h, z + deep / 2, wide + 0.04, 0.13, deep, color, {bottom: true})
  gableRoof(s, x, y + h + 0.13, z + deep / 2, wide + 0.04, o.pitch ?? wide * 0.2, deep, roof, {
    along: 'z',
    wall: color,
    eave: 0.03,
    verge: 0.03
  })
  return wall(x, z + deep, 0, y + h + 0.065)
}

// --- Ludzie ---

const UBRANIA = ['#c9574b', '#2f78b0', '#e0b04a', '#6fa53c', '#8a4a7a', '#33506b', '#e98fa8', '#5f9a8a'] as const
const FUTRO = ['#5a3f2c', '#c98a3f', '#33343c', '#8a6242', '#cfd0cc'] as const

/** Ktoś z miasta; `turn` obraca go wokół pionu, 0 patrzy na +Z */
export function ktos(
  s: Shape,
  x: number,
  z: number,
  i: number,
  o: {h?: number; y?: number; turn?: number; color?: string; hair?: string; head?: string} = {}
): Shape {
  const color = o.color ?? nth(UBRANIA, i)
  const more = {hair: o.hair ?? nth(FUTRO, i * 2 + 1), ...(o.head && {head: o.head})}
  const h = o.h ?? 0.27
  if (!o.turn) return figure(s, x, z, h, color, {y: o.y ?? 0.012, ...more})
  return s.add(figure(new Shape(), 0, 0, h, color, {y: 0, ...more}), x, o.y ?? 0.012, z, o.turn)
}

/** Kolejka wzdłuż łamanej; w każdej stoi ktoś, kto był tu przed tobą */
export function kolejka(s: Shape, points: readonly (readonly [number, number])[], step: number, seed = 0, h = 0.27): Shape {
  let i = seed
  let rest = 0
  for (let k = 1; k < points.length; k++) {
    const [[x0, z0], [x1, z1]] = [points[k - 1]!, points[k]!]
    const l = Math.hypot(x1 - x0, z1 - z0)
    let at = rest
    for (; at < l; at += step) {
      const t = at / l
      // Każdy patrzy na plecy tego przed sobą
      ktos(s, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, i++, {h: h * (0.94 + (i % 4) * 0.04), turn: Math.atan2(x0 - x1, z0 - z1) || 0.001})
    }
    rest = at - l
  }
  return s
}

/** Trybuna: rzędy rosną do tyłu, a front patrzy tam, gdzie `turn`. (x, z) to środek jej przedniej krawędzi. */
export function trybuna(
  s: Shape,
  x: number,
  z: number,
  turn: number,
  wide: number,
  rows: number,
  colors: readonly [string, string],
  o: {full?: number; step?: number; up?: number; gap?: number; beton?: string; y?: number} = {}
): Shape {
  const {full = 0.55, step = 0.12, up = 0.09, gap = 0.12, y = 0.08} = o
  const one = new Shape()
  const n = Math.floor((wide - 0.04) / gap)
  for (let r = 0; r < rows; r++) {
    const [top, pz] = [y + r * up, -(r + 0.5) * step]
    one.box(0, 0, pz, wide, top, step, o.beton ?? '#c4beb2')
    for (let i = 0; i < n; i++) {
      const px = ((i + 0.5) / n - 0.5) * (wide - 0.04)
      const k = (i * 7 + r * 11 + Math.round(wide * 9)) % 20
      if (k < full * 20)
        one
          .box(px, top, pz, 0.055, 0.085, 0.05, nth([colors[0], '#33363f', colors[1], '#e9e4d8'], i + r * 3))
          .box(px, top + 0.085, pz, 0.044, 0.044, 0.044, nth(['#8a6242', '#c98a3f', '#5a3f2c', '#cfd0cc'], i * 3 + r))
      else one.box(px, top, pz - 0.03, 0.07, 0.05, 0.018, colors[(i >> 2) % 2]!)
    }
  }
  return s.add(one, x, 0, z, turn)
}

/** Zaplecze: okienka i drzwi dla dostawców, żeby budynek od tyłu nie był pudełkiem */
export function zaplecze(s: Shape, w: Wall, wide: number, h: number, color: string): Shape {
  const n = Math.max(2, Math.round(wide / 0.36))
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * wide
    if (i) pane(s, w, a, h * 0.42, 0.17, h * 0.32, () => 0.5, {frame: color, bars: [1, 0], sill: color})
    else door(s, w, a, color, {wide: 0.16, h: Math.min(0.36, h * 0.8), step: false})
  }
  return s
}

// --- Kolej ---

/** Mały parowóz do gablot i obrotnic; stoi wzdłuż X, przodem do +X */
export function parowozik(paint: string, trim: string): Shape {
  const s = new Shape()
  s.box(0, 0.09, 0, 0.86, 0.05, 0.22, trim, {bottom: true})
  s.barrel(0.12, 0.25, 0, 0.1, 0.52, paint, {along: 'x', sides: 9}).barrel(0.39, 0.25, 0, 0.105, 0.03, T.zolty, {along: 'x', sides: 9})
  s.box(-0.26, 0.14, 0, 0.24, 0.3, 0.24, paint).box(-0.26, 0.44, 0, 0.3, 0.03, 0.28, trim, {bottom: true})
  for (const m of [1, -1]) plate(s, wall(-0.26, m * 0.12, m > 0 ? 0 : Math.PI), 0, 0.27, 0.12, 0.11, T.szyba, 0.004, 0.6)
  s.cylinder(0.3, 0.33, 0, 0.032, 0.13, T.czern, {sides: 7, r2: 0.045}).cylinder(0.12, 0.34, 0, 0.035, 0.06, T.zolty, {sides: 7, r2: 0.02})
  for (const m of [1, -1]) {
    for (const x of [-0.28, -0.08, 0.12]) s.barrel(x, 0.075, m * 0.1, 0.075, 0.03, '#b5342a', {along: 'z', sides: 8})
    s.barrel(0.32, 0.045, m * 0.1, 0.045, 0.03, '#b5342a', {along: 'z', sides: 7})
    s.box(-0.08, 0.07, m * 0.125, 0.44, 0.018, 0.012, '#dfe3e6', {bottom: true})
  }
  s.box(0.44, 0.06, 0, 0.03, 0.06, 0.24, '#b5342a')
  return neon(s, q => q.box(0.4, 0.36, 0, 0.03, 0.05, 0.05, '#ffe6a8'), 0.6)
}

/** Kawałek toru na podkładach, wzdłuż X albo Z */
export function tory(s: Shape, x0: number, z0: number, x1: number, z1: number): Shape {
  const l = Math.hypot(x1 - x0, z1 - z0)
  const wzdluz = x0 !== x1
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  const n = Math.round(l / 0.12)
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * l
    s.box(cx + (wzdluz ? t : 0), 0.004, cz + (wzdluz ? 0 : t), wzdluz ? 0.05 : 0.26, 0.014, wzdluz ? 0.26 : 0.05, T.drewnoC)
  }
  for (const m of [-0.08, 0.08])
    s.box(cx + (wzdluz ? 0 : m), 0.018, cz + (wzdluz ? m : 0), wzdluz ? l : 0.018, 0.018, wzdluz ? 0.018 : l, '#c3c9d2')
  return s
}

/** Semafor z ramieniem podniesionym na wolną drogę */
export function semafor(s: Shape, x: number, z: number, h: number): Shape {
  s.box(x, 0, z, 0.03, h, 0.03, T.biel)
  s.quad([x, h - 0.1, z + 0.02], [x + 0.25, h + 0.04, z + 0.02], [x + 0.23, h + 0.09, z + 0.02], [x, h - 0.04, z + 0.02], T.czerwien)
  s.quad([x + 0.25, h + 0.04, z + 0.015], [x, h - 0.1, z + 0.015], [x, h - 0.04, z + 0.015], [x + 0.23, h + 0.09, z + 0.015], T.biel)
  return neon(s, q => q.box(x, h - 0.2, z + 0.022, 0.045, 0.045, 0.02, '#5af08a'))
}

// --- Sprzęt ---

/** Jupiter: maszt z lampami zwróconymi w stronę `turn` */
export function jupiter(s: Shape, x: number, z: number, h: number, turn: number, wide = 0.3): Shape {
  s.box(x, 0, z, 0.045, h, 0.045, T.stal, {taper: 0.7})
  const w = wall(x, z, turn, h)
  slab(s, w, 0, -0.1, wide, 0.19, 0.03, T.stal, {from: 0.01})
  return neon(s, q => {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) plate(q, w, (i - 1) * wide * 0.31, -0.08 + j * 0.08, wide * 0.25, 0.06, '#fff6dc', 0.044)
  })
}

/** Kogut na dachu: dwa klosze */
export const kogut = (s: Shape, x: number, y: number, z: number, a = '#4a8aff', b = a): Shape =>
  neon(s, q => q.box(x, y, z - 0.034, 0.036, 0.034, 0.05, a).box(x, y, z + 0.034, 0.036, 0.034, 0.05, b))

/** Radiowóz; przód patrzy na +X */
export function radiowoz(s: Shape, x: number, z: number, turn: number): Shape {
  const q = new Shape()
  parked(q, 0, 0, 0, 18, 0.9, 0)
  return s.add(q, x, 0.014, z, turn)
}
export const karetka = (s: Shape, x: number, z: number, turn: number): Shape => parked(s, x, z, turn, 17, 0.95, 0.014)

/** Pas z ukośnych kresek: taśma, szlaban, krawężnik */
export function pasy(
  s: Shape,
  w: Wall,
  a: number,
  y: number,
  wide: number,
  h: number,
  n: number,
  c1: string,
  c2: string,
  out = 0.006
): Shape {
  for (let i = 0; i < n; i++) plate(s, w, a + ((i + 0.5) / n - 0.5) * wide, y, wide / n, h, i % 2 ? c2 : c1, out)
  return s
}

/** Okrąg namalowany na ziemi albo jego łuk; `from` i `to` w częściach obrotu, 0 to +X, dalej w stronę -Z */
export function okrag(
  s: Shape,
  x: number,
  z: number,
  r: number,
  t: number,
  color: string,
  o: {n?: number; from?: number; to?: number; y?: number; rz?: number} = {}
): Shape {
  const {n = 16, from = 0, to = 1, y = 0.0165} = o
  const flat = (o.rz ?? r) / r
  return s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [TAU * (from + ((to - from) * i) / n), TAU * (from + ((to - from) * (i + 1)) / n)]
      const p = (k: number, m: number): Vec => [x + Math.cos(k) * (r + m), y, z - Math.sin(k) * (r * flat + m)]
      q.quad(p(a, -t / 2), p(a, t / 2), p(b, t / 2), p(b, -t / 2), color)
    }
  })
}

/** Płaskie koło na ziemi */
export function placka(
  s: Shape,
  x: number,
  z: number,
  r: number,
  color: string,
  o: {n?: number; y?: number; rz?: number; season?: 'odsniezany' | 'trawa' | 'czysty' | 'zwykly'} = {}
): Shape {
  const {n = 14, y = 0.016, rz = r} = o
  const at = (i: number): Vec => [x + Math.cos((i / n) * TAU) * r, y, z - Math.sin((i / n) * TAU) * rz]
  return s.as({season: o.season ?? 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) q.tri([x, y, z], at(i), at(i + 1), color)
  })
}

/** Gładka kula z równoleżników, na kopuły, piłki i planety */
export function kula(s: Shape, x: number, y: number, z: number, r: number, color: string | readonly string[], sides = 10, rows = 6): Shape {
  const rings = Array.from({length: rows + 1}, (_, i) => {
    const t = (i / rows) * Math.PI
    return [i === 0 || i === rows ? 0 : Math.sin(t) * r, r - Math.cos(t) * r] as const
  })
  return s.lathe(x, y - r, z, rings, color, sides)
}

/** Daszek na dwóch słupkach przed drzwiami */
export function ganek(s: Shape, w: Wall, a: number, y: number, wide: number, deep: number, color: string, slup = '#e9e2d2'): Shape {
  canopy(s, w, a, y, wide, deep, color)
  for (const m of [-1, 1]) slab(s, w, a + m * (wide / 2 - 0.03), 0, 0.028, y, 0.028, slup, {from: deep - 0.05, bottom: false})
  return s
}

/** Serce, gwiazda, kropla: płaski znak z obrysu (a, y), wypukły na `out` i widoczny z przodu */
export function znak(s: Shape, w: Wall, points: readonly (readonly [number, number])[], color: string, out = 0.02): Shape {
  const [ca, cy] = points.reduce(([a, y], [pa, py]) => [a + pa / points.length, y + py / points.length] as const, [0, 0] as const)
  for (let i = 0; i < points.length; i++) {
    const [p, q] = [points[i]!, points[(i + 1) % points.length]!]
    s.tri(on(w, ca, cy, out), on(w, p[0], p[1], out), on(w, q[0], q[1], out), color)
  }
  return s
}

/** Gwiazda o `n` ramionach wokół (a, y) */
export const gwiazda = (a: number, y: number, r: number, n = 5, k = 0.42): [number, number][] =>
  Array.from({length: n * 2}, (_, i) => {
    const t = Math.PI / 2 + (i / (n * 2)) * TAU
    const m = i % 2 ? r * k : r
    return [a + Math.cos(t) * m, y + Math.sin(t) * m]
  })

/** Serce wokół (a, y) */
export const serce = (a: number, y: number, r: number): [number, number][] =>
  Array.from({length: 14}, (_, i) => {
    const t = -(i / 14) * TAU
    return [
      a + (r / 17) * 16 * Math.sin(t) ** 3,
      y + (r / 17) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    ]
  })
