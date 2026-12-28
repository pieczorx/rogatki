import {Shape, shade, type Vec} from '../kit.ts'
import {beam, stick, turned, warp} from '../models/tools.ts'
import type {Lodz, P2} from './lodz.ts'

// Wszystko, co stawia się na pokładzie: nadbudówki, relingi, maszty, żagle, kotwice, działa i kominy

export const DREWNO = '#a8753f'
export const DREWNO_C = '#6f4a2c'
export const DREWNO_J = '#cfa268'
export const BIEL = '#f4f1e8'
export const STAL = '#8d97a5'
export const STAL_C = '#4d5566'
export const CZERN = '#26262e'
export const SZYBA = '#3f6480'
export const SZYBA_C = '#2b4257'
export const MOSIADZ = '#e0a92e'
export const CZERWIEN = '#d2382c'
export const POMARANCZ = '#f07a2a'
export const LINA = '#d8c8a0'
export const PLOTNO = '#f3ead2'

// --- Nadbudówki ---

export interface Okna {
  /** Dół i góra szyb w ułamku wysokości ściany */
  v: P2
  /** Szerokość jednej szyby w polach i odstęp między nimi */
  step: number
  gap?: number
  color?: string
  /** Które ściany: 0 prawa burta, dalej przeciwnie do zegara; domyślnie wszystkie */
  sciany?: readonly number[]
  /** Udział świecących nocą */
  lit?: number
}

export interface Pudlo {
  x0: number
  x1: number
  /** Połowa szerokości z tyłu i z przodu */
  w0: number
  w1?: number
  y: number
  h: number
  /** O ile góra jest cofnięta: z przodu, z tyłu i z boków */
  front?: number
  back?: number
  side?: number
  /** Ścięcie przednich i tylnych narożników: [wzdłuż, w poprzek] */
  cut?: P2
  tyl?: P2
  color: string
  roof?: string
  /** Okap dachu poza ściany i jego grubość */
  over?: number
  thick?: number
  okna?: Okna | readonly Okna[]
}

/** Rzut przeciwnie do zegara patrząc z góry: prawa burta, dziób, lewa burta, rufa */
export function rzut(x0: number, x1: number, w0: number, w1: number, cut?: P2, tyl?: P2): P2[] {
  const out: P2[] = tyl
    ? [
        [x0, w0 - tyl[1]],
        [x0 + tyl[0], w0]
      ]
    : [[x0, w0]]
  if (cut) out.push([x1 - cut[0], w1], [x1, w1 - cut[1]], [x1, -(w1 - cut[1])], [x1 - cut[0], -w1])
  else out.push([x1, w1], [x1, -w1])
  return tyl ? [...out, [x0 + tyl[0], -w0], [x0, -(w0 - tyl[1])]] : [...out, [x0, -w0]]
}

/** Bryła między dwoma wypukłymi rzutami o tej samej liczbie narożników */
export function graniak(
  s: Shape,
  low: readonly P2[],
  high: readonly P2[],
  y0: number,
  y1: number,
  color: string | ((edge: number) => string),
  top?: string | null,
  bottom?: string
): Shape {
  const n = low.length
  const tone = typeof color === 'string' ? (): string => color : color
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    s.quad(
      [low[i]![0], y0, low[i]![1]],
      [low[j]![0], y0, low[j]![1]],
      [high[j]![0], y1, high[j]![1]],
      [high[i]![0], y1, high[i]![1]],
      tone(i)
    )
  }
  for (let i = 1; i < n - 1; i++) {
    const p = (list: readonly P2[], k: number, y: number): Vec => [list[k]![0], y, list[k]![1]]
    if (top !== null) s.tri(p(high, 0, y1), p(high, i, y1), p(high, i + 1, y1), top ?? tone(0))
    if (bottom) s.tri(p(low, 0, y0), p(low, i + 1, y0), p(low, i, y0), bottom)
  }
  return s
}

const wide = (poly: readonly P2[], m: number): P2[] => {
  const cx = poly.reduce((sum, p) => sum + p[0], 0) / poly.length
  return poly.map(([x, z]) => [x + Math.sign(x - cx) * m, z + Math.sign(z) * m])
}

/** Szyby na ścianie graniaka */
export function szyby(s: Shape, a: P2, b: P2, c: P2, d: P2, y0: number, y1: number, o: Okna, seed = 0): Shape {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const gap = o.gap ?? 0.03
  const n = Math.max(1, Math.round((l - gap) / (o.step + gap)))
  if (l < o.step * 0.6) return s
  const [nx, nz] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
  const at = (u: number, v: number): Vec => [
    a[0] + (b[0] - a[0]) * u + (d[0] + (c[0] - d[0]) * u - a[0] - (b[0] - a[0]) * u) * v - nx * 0.007,
    y0 + (y1 - y0) * v,
    a[1] + (b[1] - a[1]) * u + (d[1] + (c[1] - d[1]) * u - a[1] - (b[1] - a[1]) * u) * v - nz * 0.007
  ]
  const g = gap / l
  return s.as({gloss: 0.9}, q => {
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [g / 2 + ((1 - g) * i) / n + g / 2, g / 2 + ((1 - g) * (i + 1)) / n - g / 2]
      const lit = ((i * 5 + seed * 3) % 10) / 10 < (o.lit ?? 0.7) ? 1 : 0
      q.quad(
        at(u0, o.v[0]),
        at(u1, o.v[0]),
        at(u1, o.v[1]),
        at(u0, o.v[1]),
        (i + seed) % 3 ? (o.color ?? SZYBA) : shade(o.color ?? SZYBA, 1.12),
        lit
      )
    }
  })
}

/** Nadbudówka ze ściętymi narożnikami, pochyłym przodem i oknami. Oddaje wysokość dachu. */
export function nadbudowka(a: Lodz, o: Pudlo): number {
  const {s, far} = a
  const w1 = o.w1 ?? o.w0
  const low = rzut(o.x0, o.x1, o.w0, w1, o.cut, o.tyl)
  const side = o.side ?? 0
  const high = rzut(o.x0 + (o.back ?? 0), o.x1 - (o.front ?? 0), o.w0 - side, w1 - side, o.cut, o.tyl)
  const y1 = o.y + o.h
  const t = o.thick ?? 0.025
  graniak(s, low, high, o.y, y1, i => (i % 2 ? shade(o.color, 0.96) : o.color), o.over ? null : (o.roof ?? shade(o.color, 1.04)))
  for (const [k, w] of [o.okna ?? []].flat().entries()) {
    const n = low.length
    for (let i = 0; i < n; i++) {
      if (w.sciany && !w.sciany.includes(i)) continue
      const j = (i + 1) % n
      const [p, q] = [low[i]!, low[j]!]
      // Z daleka cały rząd to jedna ciemna szyba
      const one = far ? {...w, step: 99, gap: Math.min(0.06, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.2)} : w
      if (far && Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.12) continue
      if (far) szybaCala(s, p, q, high[j]!, high[i]!, o.y, y1, one)
      else szyby(s, p, q, high[j]!, high[i]!, o.y, y1, w, i + k * 3)
    }
  }
  if (!o.over) return y1
  const lid = wide(high, o.over)
  graniak(s, lid, lid, y1, y1 + t, shade(o.roof ?? o.color, 0.88), o.roof ?? shade(o.color, 1.04), far ? undefined : shade(o.color, 0.6))
  return y1 + t
}

function szybaCala(s: Shape, a: P2, b: P2, c: P2, d: P2, y0: number, y1: number, o: Okna): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  szyby(s, a, b, c, d, y0, y1, {...o, step: l * 0.9, gap: l * 0.05, lit: 1})
}

/** Płaski pokład na słupkach albo bez: daszek, taras, lądowisko */
export function plyta(s: Shape, poly: readonly P2[], y: number, h: number, color: string, top?: string): Shape {
  return graniak(s, poly, poly, y, y + h, color, top ?? shade(color, 1.05), shade(color, 0.7))
}

// --- Relingi, liny, drobiazg ---

/** Reling przez kolejne punkty: słupki i dwie linki */
export function reling(
  s: Shape,
  points: readonly Vec[],
  h: number,
  color: string,
  o: {step?: number; r?: number; rows?: number} = {}
): Shape {
  const r = o.r ?? 0.006
  const rows = o.rows ?? 2
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1]!, points[i]!]
    const l = Math.hypot(q[0] - p[0], q[2] - p[2])
    const n = Math.max(1, Math.round(l / (o.step ?? 0.22)))
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const t = k / n
      const at: Vec = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
      stick(s, at, [at[0], at[1] + h, at[2]], r, color)
    }
    for (let k = 1; k <= rows; k++) stick(s, [p[0], p[1] + (h * k) / rows, p[2]], [q[0], q[1] + (h * k) / rows, q[2]], r, color)
  }
  return s
}

/** Reling wzdłuż obu burt kadłuba, od f0 do f1 */
export function relingBurt(
  a: Lodz,
  f0: number,
  f1: number,
  h: number,
  color = '#dfe3e6',
  o: {step?: number; n?: number; inset?: number; r?: number; rows?: number; dziob?: boolean; rufa?: boolean} = {}
): void {
  if (a.far) return
  const n = o.n ?? 5
  const inset = o.inset ?? 0.014
  const line = (m: number): Vec[] =>
    Array.from({length: n + 1}, (_, i): Vec => {
      const f = f0 + ((f1 - f0) * i) / n
      return [a.x(f), a.top(f), Math.max(0, a.half(f) - inset) * m]
    })
  const [right, left] = [line(1), line(-1)]
  reling(a.s, right, h, color, o)
  reling(a.s, left, h, color, o)
  if (o.dziob) reling(a.s, [right.at(-1)!, left.at(-1)!], h, color, o)
  if (o.rufa) reling(a.s, [right[0]!, left[0]!], h, color, o)
}

export const lina = (s: Shape, a: Vec, b: Vec, r = 0.005, color = LINA): Shape => stick(s, a, b, r, color)

/** Koło ratunkowe; `side` to burta, na której wisi, 0 = leży na płasko */
export function kolo(s: Shape, x: number, y: number, z: number, r: number, side: 1 | -1 | 0 = 1): Shape {
  const n = 8
  const at = (i: number, k: number): Vec => {
    const a = (i / n) * Math.PI * 2
    const [c, d] = [Math.cos(a) * r * k, Math.sin(a) * r * k]
    return side === 0 ? [x + c, y, z - d] : [x + c * side, y + d, z]
  }
  for (let i = 0; i < n; i++) {
    const color = i % 2 ? BIEL : CZERWIEN
    s.quad(at(i, 0.55), at(i, 1), at(i + 1, 1), at(i + 1, 0.55), color).quad(at(i + 1, 0.55), at(i + 1, 1), at(i, 1), at(i, 0.55), color)
  }
  return s
}

/** Odbijacz na burcie: opona albo biały balonik */
export function odbijacze(a: Lodz, places: readonly number[], kind: 'opona' | 'balon' = 'opona', r = 0.05): void {
  if (a.far) return
  for (const f of places) {
    for (const m of [1, -1] as const) {
      const y = kind === 'opona' ? Math.max(r * 0.7, a.top(f) - r * 1.3) : Math.max(r, a.top(f) - r * 2.2)
      const p = a.skin(f, y, r * 0.35)
      if (kind === 'opona') {
        const n = 7
        const at = (i: number, k: number, out: number): Vec => [
          p[0] + Math.cos((i / n) * Math.PI * 2) * r * k,
          p[1] + Math.sin((i / n) * Math.PI * 2) * r * k,
          (p[2] + out) * m
        ]
        for (let i = 0; i < n; i++) {
          const [b, c, d, e] = [at(i, 1, 0.012), at(i + 1, 1, 0.012), at(i + 1, 0.45, 0.012), at(i, 0.45, 0.012)]
          const [g, h] = [at(i, 1, -r * 0.5), at(i + 1, 1, -r * 0.5)]
          if (m > 0) a.s.quad(b, c, d, e, '#33343c').quad(g, h, c, b, CZERN)
          else a.s.quad(e, d, c, b, '#33343c').quad(b, c, h, g, CZERN)
        }
      } else
        a.s.lathe(
          p[0],
          p[1] - r,
          p[2] * m,
          [
            [0, 0],
            [r * 0.6, r * 0.5],
            [r * 0.6, r * 1.6],
            [0, r * 2.1]
          ],
          BIEL,
          6
        )
      lina(a.s, [p[0], a.top(f), (a.half(f) - 0.01) * m], [p[0], p[1] + r * 0.9, p[2] * m], 0.004)
    }
  }
}

/** Kotwica na burcie z łańcuchem idącym do kluzy */
export function kotwica(a: Lodz, f: number, size: number, color = CZERN, burty: readonly (1 | -1)[] = [1, -1]): void {
  if (a.far) return
  for (const m of burty) {
    const top = a.top(f)
    const y = Math.max(size * 0.9, top * 0.5)
    const at = (dx: number, dy: number, out = 0.02): Vec => {
      const p = a.skin(f + dx / a.k.l, y + dy, out)
      return [p[0], p[1], p[2] * m]
    }
    beam(a.s, at(0, -size * 0.4), at(0, size * 0.4), size * 0.12, size * 0.12, color, {caps: true})
    beam(a.s, at(-size * 0.22, size * 0.28), at(size * 0.22, size * 0.28), size * 0.09, size * 0.09, color, {caps: true})
    for (const k of [-1, 1]) {
      beam(a.s, at(0, -size * 0.4), at(k * size * 0.34, -size * 0.2), size * 0.12, size * 0.12, color, {caps: true})
      beam(a.s, at(k * size * 0.34, -size * 0.24), at(k * size * 0.38, -size * 0.02), size * 0.16, size * 0.07, color, {tip: 0.2})
    }
    const n = Math.max(2, Math.round((top - y - size * 0.4) / (size * 0.16)))
    for (let i = 0; i < n; i++) {
      const dy = size * 0.4 + ((top - y - size * 0.4) * (i + 0.5)) / n
      const p = at(0, dy, 0.012)
      a.s.box(
        p[0],
        p[1] - size * 0.07,
        p[2],
        i % 2 ? size * 0.05 : size * 0.12,
        size * 0.14,
        i % 2 ? size * 0.12 : size * 0.05,
        shade(color, 1.5)
      )
    }
  }
}

/** Winda kotwiczna z łańcuchem na pokładzie dziobowym */
export function winda(s: Shape, x: number, y: number, z: number, r = 0.05): Shape {
  s.box(x, y, z, r * 2, r * 0.6, r * 2.4, STAL_C)
  s.barrel(x, y + r, z, r * 0.7, r * 3, STAL, {along: 'z', sides: 6})
  return s.cylinder(x + r * 1.6, y, z, r * 0.5, r * 1.1, CZERN, {sides: 6, r2: r * 0.62})
}

/** Pachołek: dwa grzybki z obłożoną liną */
export function polery(s: Shape, x: number, y: number, z: number, r = 0.018, turn = 0): Shape {
  const one = new Shape()
  one.box(0, 0, 0, r * 6, r * 0.6, r * 2.4, CZERN)
  for (const k of [-1.6, 1.6])
    one.cylinder(k * r, 0, 0, r * 0.8, r * 2.4, CZERN, {sides: 5}).cylinder(k * r, r * 2.4, 0, r * 1.2, r * 0.5, STAL_C, {sides: 5})
  return s.add(one, x, y, z, turn)
}

/** Światła pozycyjne: zielone na prawej burcie, czerwone na lewej */
export function pozycyjne(a: Lodz, x: number, y: number, z: number, r = 0.02): void {
  a.lights.push({x, y: y + r, z, color: '#35ff7d'}, {x, y: y + r, z: -z, color: '#ff3b28'})
  a.s.as({neon: 1}, s => {
    s.box(x, y, z, r * 1.6, r * 1.4, r, '#2fd06a')
    s.box(x, y, -z, r * 1.6, r * 1.4, r, '#ff3b2e')
  })
}
export const lampka = (s: Shape, x: number, y: number, z: number, r = 0.018, color = '#fff0c0'): Shape =>
  s.as({neon: 1}, q => q.ico(x, y, z, r, color))

/** Skrzynia z listwami */
export function skrzynia(s: Shape, x: number, y: number, z: number, w: number, color = DREWNO_J, turn = 0, h = w * 0.85): Shape {
  const one = new Shape().look({season: 'czysty'})
  one.box(0, 0, 0, w, h, w, color)
  for (const k of [0, h - w * 0.13]) one.box(0, k, 0, w * 1.05, w * 0.13, w * 1.05, shade(color, 0.76))
  return s.add(one, x, y, z, turn)
}
export function beczka(s: Shape, x: number, y: number, z: number, r: number, color = DREWNO): Shape {
  s.lathe(
    x,
    y,
    z,
    [
      [r * 0.8, 0],
      [r, r * 0.7],
      [r, r * 1.5],
      [r * 0.8, r * 2.2]
    ],
    [color, shade(color, 1.12), color],
    7
  )
  return s
    .cylinder(x, y + r * 0.62, z, r * 1.04, r * 0.16, STAL_C, {sides: 7})
    .cylinder(x, y + r * 2.12, z, r * 0.8, r * 0.08, shade(color, 0.7), {sides: 7})
}

/** Szalupa: mały kadłub z ławkami, z brezentem albo bez */
export function szalupa(
  s: Shape,
  x: number,
  y: number,
  z: number,
  l: number,
  color = BIEL,
  cover: string | null = POMARANCZ,
  turn = 0
): Shape {
  const w = l * 0.34
  const h = l * 0.2
  const one = new Shape().look({season: 'czysty'})
  const deck: P2[] = [
    [-l / 2, w * 0.16],
    [-l * 0.3, w / 2],
    [l * 0.26, w / 2],
    [l / 2, 0.002],
    [l * 0.26, -w / 2],
    [-l * 0.3, -w / 2],
    [-l / 2, -w * 0.16]
  ]
  const keel = deck.map(([px, pz]): P2 => [px * 0.82, pz * 0.45])
  graniak(one, keel, deck, 0, h, i => (i % 2 ? shade(color, 0.92) : color), null, shade(color, 0.6))
  const inner = deck.map(([px, pz]): P2 => [px * 0.9, pz * 0.84])
  if (cover)
    graniak(
      one,
      deck,
      deck.map(([px, pz]): P2 => [px * 0.8, pz * 0.3]),
      h,
      h + l * 0.09,
      i => (i % 2 ? shade(cover, 0.9) : cover),
      cover
    )
  else {
    graniak(one, inner, inner, h * 0.5, h * 0.5 + 0.001, DREWNO, DREWNO_J)
    for (const k of [-0.22, 0.02, 0.24]) one.box(k * l, h * 0.78, 0, l * 0.07, h * 0.12, w * 0.86, DREWNO, {bottom: true})
  }
  return s.add(one, x, y, z, turn)
}

/** Dwa żurawiki, na których wisi szalupa; `out` w stronę burty */
export function zurawiki(
  s: Shape,
  x: number,
  y: number,
  z: number,
  l: number,
  side: 1 | -1,
  h: number,
  cover: string | null = POMARANCZ,
  color = BIEL
): Shape {
  szalupa(s, x, y + h * 0.28, z, l, color, cover)
  for (const k of [-0.36, 0.36]) {
    stick(s, [x + k * l, y, z - side * l * 0.26], [x + k * l, y + h, z - side * l * 0.14], 0.012, STAL)
    stick(s, [x + k * l, y + h, z - side * l * 0.14], [x + k * l, y + h * 0.96, z], 0.012, STAL)
    stick(s, [x + k * l, y + h * 0.96, z], [x + k * l, y + h * 0.5, z], 0.005, LINA)
  }
  return s
}

// --- Komin, maszt, radar ---

/** Komin pochylony w tył, z pasem armatora i czarnym czubem */
export function komin(
  a: Lodz,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  colors: readonly [string, string, string?],
  o: {lean?: number; long?: number; dym?: number; sides?: number; band?: P2} = {}
): void {
  const lean = o.lean ?? 0.12
  const long = o.long ?? 1
  const n = a.far ? 6 : (o.sides ?? 9)
  const [body, stripe, top = CZERN] = colors
  const [b0, b1] = o.band ?? [0.55, 0.78]
  const ring = (t: number, k = 1): Vec[] =>
    Array.from({length: n}, (_, i): Vec => {
      const g = ((i + 0.5) / n) * Math.PI * 2
      return [x - h * t * lean + Math.cos(g) * r * long * k, y + h * t, z - Math.sin(g) * r * k]
    })
  const levels = [
    [0, b0, body],
    [b0, b1, stripe],
    [b1, 0.88, body],
    [0.88, 1, top]
  ] as const
  for (const [t0, t1, color] of levels) {
    if (t1 <= t0) continue
    const [p, q] = [ring(t0), ring(t1)]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      a.s.quad(p[i]!, p[j]!, q[j]!, q[i]!, i % 2 ? shade(color, 0.93) : color)
    }
  }
  const [lip, hole] = [ring(1), ring(1, 0.72)]
  const deep = ring(0.93, 0.7)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    a.s.quad(lip[i]!, lip[j]!, hole[j]!, hole[i]!, shade(top, 1.3)).quad(hole[i]!, hole[j]!, deep[j]!, deep[i]!, '#121216')
  }
  for (let i = 1; i < n - 1; i++) a.s.tri(deep[0]!, deep[i]!, deep[i + 1]!, '#0c0c10')
  if (o.dym !== 0) a.dym(x - h * lean, y + h, z, o.dym ?? 0.5)
}

const wspolne = new Map<string, Shape>()
/** Takie same części mają tę samą bryłę, więc da się je rysować kopiami */
export function wspolna(key: string, make: () => Shape): Shape {
  let s = wspolne.get(key)
  if (!s) wspolne.set(key, (s = make()))
  return s
}

const nowy = (): Shape => new Shape().look({season: 'czysty', gloss: 0.35})

/** Obracana antena radaru; stoi na (x, y, z) */
export function radar(a: Lodz, x: number, y: number, z: number, w = 0.2, color = BIEL): void {
  a.czesc(
    'radar',
    wspolna(`radar${w}${color}`, () =>
      nowy()
        .box(0, 0, 0, w * 0.2, w * 0.16, w * 0.2, STAL_C)
        .box(0, w * 0.16, 0, w * 0.12, w * 0.12, w, color, {bottom: true})
    ),
    x,
    y,
    z,
    {rate: 0.45}
  )
}

/** Bandera na maszcie albo na flagsztoku rufowym; w spoczynku ciągnie się za statkiem */
export function bandera(a: Lodz, x: number, y: number, z: number, w = 0.24, colors: readonly string[] = [BIEL, CZERWIEN], pole = 0): void {
  if (pole) stick(a.s, [x, y - pole, z], [x, y + 0.01, z], 0.009, '#dfe3e6')
  const h = w * 0.62
  a.czesc(
    'bandera',
    wspolna(`bandera${w}${colors.join()}`, () => {
      const s = nowy()
      const n = 3
      const at = (i: number, v: number): Vec => [(-w * i) / n, -h * v - (i / n) * w * 0.05, Math.sin((i / n) * 5) * w * 0.07]
      for (let i = 0; i < n; i++) {
        s.look({sway: (0.35 * (i + 1)) / n})
        colors.forEach((c, k) => {
          const [v0, v1] = [k / colors.length, (k + 1) / colors.length]
          const q = [at(i + 1, v1), at(i, v1), at(i, v0), at(i + 1, v0)] as const
          s.quad(...q, i % 2 ? c : shade(c, 0.93)).quad(q[1], q[0], q[3], q[2], shade(c, 0.88))
        })
      }
      return s
    }),
    x,
    y,
    z
  )
}

export const maszt = (s: Shape, x: number, y: number, h: number, r: number, color = DREWNO_J, z = 0): Shape =>
  s.cylinder(x, y, z, r, h, color, {sides: 6, r2: r * 0.62, top: MOSIADZ})

/** Kopuła łączności, bez której jacht nie jest jachtem */
export const kopula = (s: Shape, x: number, y: number, z: number, r: number, color = BIEL): Shape =>
  s.lathe(
    x,
    y,
    z,
    [
      [r * 0.7, 0],
      [r, r * 0.6],
      [r * 0.8, r * 1.35],
      [0, r * 1.75]
    ],
    [shade(color, 0.92), color, shade(color, 1.03)],
    8
  )

// --- Żagle ---

/** Rysunek na żaglu: kolor pola w siatce (wiersz od dołu, kolumna od masztu) */
type Wzor = (row: number, col: number) => string

const platno = (s: Shape, at: (u: number, v: number) => Vec, nu: number, nv: number, wzor: Wzor): void => {
  for (let r = 0; r < nv; r++) {
    for (let c = 0; c < nu; c++) {
      const [p, q, m, k] = [at(c / nu, r / nv), at((c + 1) / nu, r / nv), at((c + 1) / nu, (r + 1) / nv), at(c / nu, (r + 1) / nv)]
      const color = wzor(r, c)
      s.quad(p, q, m, k, color).quad(q, p, k, m, shade(color, 0.9))
    }
  }
}

/**
 * Trójkątny żagiel przy maszcie: grot na bomie w stronę rufy. Oś obrotu to maszt, bom na wysokości y.
 * `boom` to długość bomu, `h` wysokość liku, `belly` wybrzuszenie.
 */
export function grot(
  a: Lodz,
  x: number,
  y: number,
  h: number,
  boom: number,
  o: {color?: string; stripe?: string; belly?: number; swing?: number; bom?: string; peak?: number; znak?: string; z?: number} = {}
): void {
  const color = o.color ?? PLOTNO
  const belly = o.belly ?? 0.1
  const peak = o.peak ?? 0.04
  const key = `grot${h}${boom}${color}${o.stripe}${belly}${peak}${o.bom}${o.znak}${a.far}`
  a.czesc(
    'zagiel',
    wspolna(key, () => {
      const s = nowy()
      s.look({gloss: 0.05})
      const at = (u: number, v: number): Vec => {
        const w = boom * (1 - v) + peak * h * v
        return [-0.012 - u * w, 0.03 + v * h, Math.sin(Math.PI * Math.min(1, u * 1.05)) * belly * boom * (0.35 + v) * (1 - v * v) * 1.4]
      }
      if (a.far) platno(s, at, 2, 3, r => (o.stripe && r === 1 ? o.stripe : color))
      else platno(s, at, 4, 6, (r, c) => (o.stripe && (r === 1 || r === 2) ? o.stripe : (r + c) % 2 ? color : shade(color, 0.965)))
      if (o.znak && !a.far)
        znakNaZaglu(
          s,
          (px, py) => {
            const v = Math.min(0.92, Math.max(0.02, (py - 0.03) / h))
            const w = boom * (1 - v) + peak * h * v
            return at(Math.min(1, Math.max(0, (-px - 0.012) / w)), v)
          },
          -boom * 0.3,
          h * 0.55,
          Math.min(h * 0.16, boom * 0.28),
          o.znak
        )
      stick(s, [0, 0, 0], [-boom * 1.03, 0.012, 0], 0.014, o.bom ?? DREWNO)
      return s
    }),
    x,
    y,
    o.z ?? 0,
    {swing: o.swing ?? 1.2, belly: true}
  )
}

/** Fok: trójkąt przed masztem, od dziobu do szczytu. Obraca się wokół sztagu, więc wystarczy mały wychył. */
export function fok(a: Lodz, x: number, y: number, h: number, back: number, top: number, color = PLOTNO, belly = 0.12): void {
  a.czesc(
    'zagiel',
    wspolna(`fok${h}${back}${top}${color}${belly}${a.far}`, () => {
      const s = nowy()
      s.look({gloss: 0.05})
      // Lik przedni biegnie od halsu (0, 0) do topu cofniętego o `top`
      const at = (u: number, v: number): Vec => [
        -(top * v) - u * back * (1 - v),
        v * h + u * (1 - v) * h * 0.05,
        Math.sin(Math.PI * u) * belly * back * (1 - v) * 1.5
      ]
      platno(s, at, a.far ? 1 : 3, a.far ? 2 : 5, (r, c) => ((r + c) % 2 ? color : shade(color, 0.965)))
      return s
    }),
    x,
    y,
    0,
    {swing: 0.35, belly: true}
  )
}

/** Prosty znak na płótnie z obu stron: słońce, smoczek, czaszka, kotwica */
function znakNaZaglu(s: Shape, skin: (x: number, y: number) => Vec, cx: number, cy: number, r: number, kind: string): void {
  // Płótno jest wybrzuszone, więc znak trzeba pociąć, żeby się na nim ułożył
  const face = (pts: readonly P2[], color: string, lift: number): void => {
    const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const put = (a: P2, b: P2, c: P2, deep: number): void => {
      if (deep) {
        const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)]
        put(a, ab, ca, deep - 1)
        put(ab, b, bc, deep - 1)
        put(ca, bc, c, deep - 1)
        put(ab, bc, ca, deep - 1)
        return
      }
      const at = (p: P2, m: number): Vec => {
        const v = skin(cx + p[0] * r, cy + p[1] * r)
        return [v[0], v[1], v[2] + m * lift]
      }
      s.tri(at(a, 1), at(b, 1), at(c, 1), color).tri(at(a, -1), at(c, -1), at(b, -1), color)
    }
    const centre: P2 = [pts.reduce((sum, p) => sum + p[0], 0) / pts.length, pts.reduce((sum, p) => sum + p[1], 0) / pts.length]
    for (let i = 0; i < pts.length; i++) put(centre, pts[i]!, pts[(i + 1) % pts.length]!, r > 0.35 ? 2 : r > 0.16 ? 1 : 0)
  }
  const okrag = (x: number, y: number, k: number, n = 8): P2[] =>
    Array.from({length: n}, (_, i): P2 => [x + Math.cos((i / n) * Math.PI * 2) * k, y + Math.sin((i / n) * Math.PI * 2) * k])
  const box = (x0: number, y0: number, x1: number, y1: number): P2[] => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1]
  ]
  if (kind === 'slonce') {
    face(okrag(0, 0, 1, 10), '#e8a52c', 0.008)
    face(okrag(0, 0, 0.6, 8), '#f4cf4a', 0.012)
  } else if (kind === 'smoczek') {
    face(okrag(0, 0.72, 0.36, 8), '#e8a52c', 0.008)
    face(box(-0.2, 0.2, 0.2, 0.7), '#e8a52c', 0.008)
    face(
      okrag(0, 0, 1, 10).map(([x, y]): P2 => [x, y * 0.4 + 0.12]),
      CZERWIEN,
      0.011
    )
    for (let i = 0; i < 10; i++) {
      const at = (j: number, k: number): P2 => [Math.cos((j / 10) * Math.PI * 2) * k, Math.sin((j / 10) * Math.PI * 2) * k - 0.55]
      face([at(i, 0.34), at(i, 0.52), at(i + 1, 0.52), at(i + 1, 0.34)], CZERWIEN, 0.014)
    }
  } else if (kind === 'czaszka') {
    face(okrag(0, 0.2, 0.75, 8), BIEL, 0.008)
    face(box(-0.42, -0.75, 0.42, -0.3), BIEL, 0.009)
    for (const m of [-0.3, 0.3]) face(okrag(m, 0.18, 0.2, 6), CZERN, 0.013)
    face(
      [
        [-0.08, -0.2],
        [0.08, -0.2],
        [0, 0.02]
      ],
      CZERN,
      0.013
    )
    for (const m of [-0.15, 0.1]) face(box(m, -0.72, m + 0.05, -0.42), CZERN, 0.013)
  } else if (kind === 'smutek') {
    face(okrag(0, 0, 1, 10), '#f0bf2a', 0.008)
    for (const m of [-0.36, 0.36]) face(okrag(m, 0.25, 0.13, 6), CZERN, 0.014)
    for (let i = 0; i < 4; i++) {
      const [p, q] = [i, i + 1].map(k => 0.5 + (k / 4) * 2.14) as [number, number]
      const at = (g: number, k: number): P2 => [Math.cos(g) * k, Math.sin(g) * k - 0.8]
      face([at(p, 0.45), at(p, 0.6), at(q, 0.6), at(q, 0.45)], CZERN, 0.014)
    }
  } else if (kind === 'kotwica') {
    const c = '#1f3f78'
    face(box(-0.1, -0.8, 0.1, 0.7), c, 0.008)
    face(box(-0.5, 0.3, 0.5, 0.48), c, 0.009)
    face(
      [
        [-0.75, -0.3],
        [-0.6, -0.75],
        [0, -1],
        [0, -0.75]
      ],
      c,
      0.008
    )
    face(
      [
        [0, -0.75],
        [0, -1],
        [0.6, -0.75],
        [0.75, -0.3]
      ],
      c,
      0.008
    )
    face(okrag(0, 0.85, 0.2, 6), c, 0.009)
  } else {
    // Jeden kolor i numer regat udają dwa grube pasy
    face(box(-0.8, 0.1, 0.8, 0.55), kind, 0.008)
    face(box(-0.8, -0.55, 0.5, -0.1), kind, 0.008)
  }
}

/** Żagiel rejowy: prostokąt na rei w poprzek statku, wybrzuszony w stronę dziobu. (x, y) to reja przy maszcie. */
export function rejowy(
  a: Lodz,
  x: number,
  y: number,
  w: number,
  h: number,
  o: {color?: string; stripe?: string; belly?: number; low?: number; znak?: string; swing?: number; reja?: string} = {}
): void {
  const color = o.color ?? PLOTNO
  const belly = o.belly ?? 0.2
  const low = o.low ?? 1.08
  a.czesc(
    'zagiel',
    wspolna(`rej${w}${h}${color}${o.stripe}${belly}${low}${o.znak}${o.reja}${a.far}`, () => {
      const s = nowy()
      s.look({gloss: 0.05})
      const skin = (z: number, py: number): Vec => {
        const v = Math.min(1, Math.max(0, -py / h))
        const half = (w / 2) * (1 + (low - 1) * v)
        const u = Math.max(-1, Math.min(1, z / half))
        return [
          0.03 + belly * h * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.04)) * (1 - u * u * 0.55),
          -v * h - (1 - u * u) * -0.05 * h * (v > 0.98 ? 1 : 0),
          u * half
        ]
      }
      const cols = o.stripe ? 6 : a.far ? 2 : 4
      platno(
        s,
        (u, v) => {
          const half = (w / 2) * (1 + (low - 1) * (1 - v))
          return skin((0.5 - u) * 2 * half, -(1 - v) * h)
        },
        cols,
        a.far ? 2 : 4,
        (r, c) => (o.stripe ? (c % 2 ? o.stripe : color) : (r + c) % 2 ? color : shade(color, 0.965))
      )
      if (o.znak && !a.far) {
        const flat = new Shape().look({season: 'czysty'})
        znakNaZaglu(flat, (px, py) => [px, py, 0], 0, 0, Math.min(h, w) * 0.32, o.znak)
        // Znak powstaje na płasko, a potem układa się na płótnie. Płótno to kilka płaskich łat, więc liczy się po nich, a nie po
        // gładkim łuku: inaczej od rufy znak tonąłby w żaglu.
        s.add(
          warp(flat, ([px, py, pz]) => {
            const v = Math.min(0.999, Math.max(0, 0.52 - py / h)) * 4
            const row = Math.floor(v)
            const edge = (r: number): number => {
              const half = (w / 2) * (1 + ((low - 1) * r) / 4)
              const u = Math.min(3.999, Math.max(0, (1 - px / half) * 2))
              const at = (c: number): number => skin((c / 2 - 1) * half, (-r / 4) * h)[0]
              const col = Math.floor(u)
              return at(col) + (at(col + 1) - at(col)) * (u - col)
            }
            const [up, down] = [edge(row), edge(row + 1)]
            return [up + (down - up) * (v - row) + pz * 1.9, py - h * 0.52, -px]
          })
        )
      }
      stick(s, [0, 0.01, -w * 0.54], [0, 0.01, w * 0.54], 0.016, o.reja ?? DREWNO_C)
      return s
    }),
    x,
    y,
    0,
    {swing: 0.55}
  )
}

/** Wanty: drabinki lin od burty do topu masztu */
export function wanty(a: Lodz, x: number, top: number, f: number, spread = 0.12, rungs = 5): void {
  if (a.far) return
  for (const m of [1, -1]) {
    const y0 = a.top(f)
    const z0 = (a.half(f) - 0.01) * m
    const foot = (k: number): Vec => [a.x(f) + (k - 0.5) * spread * 2, y0, z0]
    const head: Vec = [x, top, 0.012 * m]
    for (const k of [0, 0.5, 1]) lina(a.s, foot(k), head, 0.0045, '#4a3a2c')
    for (let i = 1; i <= rungs; i++) {
      const t = (i / (rungs + 1)) * 0.86
      const at = (k: number): Vec => [foot(k)[0] + (head[0] - foot(k)[0]) * t, y0 + (top - y0) * t, z0 + (head[2] - z0) * t]
      lina(a.s, at(0), at(1), 0.0035, '#4a3a2c')
    }
  }
}

// --- Wiosła, śruby, działa ---

/** Wiosło: oś w dulce, pióro na zewnątrz burty i w wodzie. Rękojeść ma być o wyciągnięcie ręki przed ławką i na wysokości piersi. */
export function wioslo(
  a: Lodz,
  x: number,
  y: number,
  z: number,
  out: number,
  o: {inside?: number; up?: number; color?: string; blade?: string; swing?: number; burty?: readonly (1 | -1)[]} = {}
): void {
  const inside = o.inside ?? out * 0.35
  const up = o.up ?? 0.04
  const drop = y + 0.07
  for (const side of o.burty ?? ([1, -1] as const)) {
    a.czesc(
      'wioslo',
      wspolna(`wioslo${out}|${inside}|${up}|${drop}|${side}${o.color}${o.blade}`, () => {
        const s = nowy()
        const at = (t: number): Vec => [0, -drop * t, out * t * side]
        stick(s, [0, up, -inside * side], at(0), 0.011, o.color ?? DREWNO_J)
        stick(s, at(0), at(0.8), 0.011, o.color ?? DREWNO_J)
        beam(s, at(0.72), at(1), 0.05, 0.012, o.blade ?? o.color ?? DREWNO_J, {caps: true})
        return s
      }),
      x,
      y,
      z * side,
      {swing: o.swing ?? 0.5, side}
    )
  }
}

/** Pagaj z dwoma piórami, trzymany w powietrzu przed piersią; `half` to połowa długości */
export function pagaj(a: Lodz, x: number, y: number, half: number, color = DREWNO_J, blade = color): void {
  a.czesc(
    'wioslo',
    wspolna(`pagaj${half}${color}${blade}`, () => {
      const s = nowy()
      stick(s, [0, 0, -half * 0.8], [0, 0, half * 0.8], 0.011, color)
      for (const m of [1, -1]) beam(s, [0, 0, half * 0.72 * m], [0, 0, half * m], 0.05, 0.012, blade, {caps: true})
      return s
    }),
    x,
    y,
    0,
    {swing: 0.55, rate: Math.asin(Math.min(0.95, (y + 0.05) / half))}
  )
}

/** Śruba za rufą; widać ją na lawecie i w doku */
export function sruba(a: Lodz, x: number, y: number, z: number, r: number, blades = 3): void {
  a.czesc(
    'sruba',
    wspolna(`sruba${r}${blades}`, () => {
      const s = nowy().look({gloss: 0.8})
      s.barrel(0, 0, 0, r * 0.22, r * 0.5, MOSIADZ, {sides: 5})
      for (let i = 0; i < blades; i++) {
        const g = (i / blades) * Math.PI * 2
        const at = (rr: number, d: number, x0: number): Vec => [x0, Math.cos(g + d) * rr, Math.sin(g + d) * rr]
        const q = [at(r * 0.15, 0, -r * 0.1), at(r, -0.3, -r * 0.16), at(r, 0.35, r * 0.16), at(r * 0.15, 0.4, r * 0.1)] as const
        s.quad(...q, MOSIADZ).quad(q[3], q[2], q[1], q[0], shade(MOSIADZ, 0.8))
      }
      return s
    }),
    x,
    // Śruba ma być pod wodą, nawet na bardzo płaskiej łodzi
    Math.min(y, -r - 0.015),
    z,
    {axis: 'x', rate: 3}
  )
}

/** Wieża artyleryjska; `back` patrzy w spoczynku na rufę */
export function wieza(a: Lodz, x: number, y: number, z: number, size: number, guns: number, color: string, back = false): void {
  a.czesc(
    'wieza',
    wspolna(`wieza${size}${guns}${color}${a.far}`, () => {
      const s = nowy()
      const w = size * (0.3 + guns * 0.09)
      if (!a.far) s.cylinder(0, -size * 0.12, 0, size * 0.42, size * 0.13, shade(color, 0.8), {sides: 9})
      const low = rzut(-size * 0.5, size * 0.42, w, w * 0.86, [size * 0.14, size * 0.1], [size * 0.14, size * 0.1])
      const high = rzut(-size * 0.44, size * 0.2, w * 0.86, w * 0.66, [size * 0.12, size * 0.08], [size * 0.12, size * 0.08])
      graniak(s, low, high, 0, size * 0.36, i => (i % 2 ? shade(color, 0.92) : color), shade(color, 1.1))
      for (let i = 0; i < guns; i++) {
        const gz = ((i - (guns - 1) / 2) * w * 1.3) / Math.max(1, guns - 0.4)
        if (a.far) {
          beam(s, [size * 0.25, size * 0.2, gz], [size * 1.15, size * 0.27, gz], size * 0.09, size * 0.09, shade(color, 0.6))
          continue
        }
        s.tube(
          [
            [size * 0.25, size * 0.2, gz],
            [size * 1.15, size * 0.27, gz]
          ],
          size * 0.05,
          shade(color, 0.7),
          {sides: 5, r2: size * 0.04}
        )
        s.barrel(size * 1.14, size * 0.268, gz, size * 0.055, size * 0.05, CZERN, {sides: 5})
      }
      return a.far ? s : s.box(-size * 0.2, size * 0.36, w * 0.4, size * 0.16, size * 0.06, size * 0.14, shade(color, 0.8))
    }),
    x,
    y,
    z,
    {swing: 2.2, turn: back ? Math.PI : 0}
  )
}

/** Armata okrętowa na lawecie, lufą w burtę */
export function armata(s: Shape, x: number, y: number, z: number, l: number, side: 1 | -1): Shape {
  s.box(x, y, z - side * l * 0.1, l * 0.36, l * 0.24, l * 0.6, DREWNO_C)
  return s.tube(
    [
      [x, y + l * 0.34, z - side * l * 0.5],
      [x, y + l * 0.34, z],
      [x, y + l * 0.36, z + side * l * 0.5]
    ],
    l * 0.16,
    CZERN,
    {sides: 6, r2: l * 0.1}
  )
}

/** Bryła pochylona o kąt wokół osi Z: górny koniec idzie do przodu */
export const pochyl = (s: Shape, a: number): Shape => turned(s, 0, 0, a)

/** Krzesło albo leżak na pokładzie */
export function lezak(s: Shape, x: number, y: number, z: number, color: string, turn = 0, k = 1): Shape {
  const one = new Shape().look({season: 'czysty'})
  one.quad(
    [-0.02 * k, 0.05 * k, 0.05 * k],
    [0.13 * k, 0.05 * k, 0.05 * k],
    [0.13 * k, 0.05 * k, -0.05 * k],
    [-0.02 * k, 0.05 * k, -0.05 * k],
    color
  )
  one.quad(
    [-0.12 * k, 0.15 * k, 0.05 * k],
    [-0.02 * k, 0.05 * k, 0.05 * k],
    [-0.02 * k, 0.05 * k, -0.05 * k],
    [-0.12 * k, 0.15 * k, -0.05 * k],
    shade(color, 1.1)
  )
  one.quad(
    [-0.02 * k, 0.045 * k, 0.05 * k],
    [-0.12 * k, 0.145 * k, 0.05 * k],
    [-0.12 * k, 0.145 * k, -0.05 * k],
    [-0.02 * k, 0.045 * k, -0.05 * k],
    shade(color, 0.7)
  )
  for (const m of [1, -1])
    stick(one, [-0.1 * k, 0, m * 0.05 * k], [0.12 * k, 0.05 * k, m * 0.05 * k], 0.006 * k, DREWNO).box(
      0.12 * k,
      0,
      m * 0.05 * k,
      0.012 * k,
      0.05 * k,
      0.012 * k,
      DREWNO
    )
  return s.add(one, x, y, z, turn)
}

/** Kosz albo krzesło obrotowe sternika */
export function fotel(s: Shape, x: number, y: number, z: number, color: string, k = 1): Shape {
  s.box(x, y, z, 0.03 * k, 0.05 * k, 0.03 * k, STAL_C)
  s.box(x, y + 0.05 * k, z, 0.13 * k, 0.03 * k, 0.13 * k, color, {bottom: true})
  return s.box(x - 0.06 * k, y + 0.08 * k, z, 0.025 * k, 0.1 * k, 0.13 * k, shade(color, 0.86), {bottom: true})
}

/** Ster z ośmioma szprychami, w płaszczyźnie poprzecznej do statku */
export function ster(s: Shape, x: number, y: number, z: number, r: number, color = DREWNO): Shape {
  s.box(x + 0.02, y, z, 0.035, r * 1.5, 0.05, shade(color, 0.7))
  const cy = y + r * 1.6
  const n = 8
  const at = (i: number, k: number): Vec => [
    x - 0.012,
    cy + Math.sin((i / n) * Math.PI * 2) * r * k,
    z + Math.cos((i / n) * Math.PI * 2) * r * k
  ]
  for (let i = 0; i < n; i++) {
    stick(s, at(i, 0.8), at(i + 1, 0.8), 0.009, color)
    if (i < 4) stick(s, at(i, 1.12), at(i + 4, 1.12), 0.006, color)
  }
  return s
}
