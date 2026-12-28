import type {RoadType} from '../../../shared/drogi.ts'
import {countDirs, type Dir, dirsOf, hasDir} from '../../../shared/geo.ts'
import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import {beside, cut, knotAt, lengthOf} from '../line.ts'
import {dashes, edging, face, type Field, flat, HALF, lanes, type P2, plate, point, sideAt, sideRect, tuft} from './nawierzchnie.ts'

// Chodnik składa się z siatki 3 na 3: środek leży zawsze, ramiona tam, gdzie coś dochodzi, a rogi wtedy, gdy cztery pola
// schodzą się w plac. Kostki i płyty leżą w siatce wspólnej dla świata, więc plac nie ma szwów na granicach pól.

type Side = 0 | 2 | 4 | 6
type Sign = -1 | 1

/** Co chodnik musi wiedzieć o sąsiadach. Bez tego jest zwykłą ścieżką, po moście też. */
export interface Around {
  /** Czy róg w skośnym kierunku należy do placu */
  plaza?: (d: Dir) => boolean
  /** O ile wejść na sąsiednie pole, żeby dojść do samej jezdni */
  reach?: (d: Dir) => number
}

interface Area {
  half: number
  /** Dokąd sięga w każdą stronę od środka; bez ramienia do `half` */
  to: Record<Side, number>
  corner(su: Sign, sv: Sign): boolean
  /** Prostokąty, z których się składa */
  rects: [u0: number, u1: number, v0: number, v1: number][]
}

const CORNERS: readonly (readonly [Sign, Sign, Dir, Side, Side])[] = [
  [1, -1, 1, 2, 0],
  [1, 1, 3, 2, 4],
  [-1, 1, 5, 6, 4],
  [-1, -1, 7, 6, 0]
]

function areaOf(t: Field, half: number, o: Around): Area {
  const reach = (d: Side): number => (hasDir(t.mask, d) ? 0.5 + (o.reach?.(d) ?? 0) : half)
  const to: Area['to'] = {0: reach(0), 2: reach(2), 4: reach(4), 6: reach(6)}
  const full = new Set(
    CORNERS.filter(([, , d, a, b]) => hasDir(t.mask, a) && hasDir(t.mask, b) && o.plaza?.(d)).map(([su, sv]) => su * 2 + sv)
  )
  const rects: Area['rects'] = [[-half, half, -half, half]]
  if (to[0] > half) rects.push([-half, half, -to[0], -half])
  if (to[4] > half) rects.push([-half, half, half, to[4]])
  if (to[6] > half) rects.push([-to[6], -half, -half, half])
  if (to[2] > half) rects.push([half, to[2], -half, half])
  for (const [su, sv] of CORNERS)
    if (full.has(su * 2 + sv)) rects.push([su < 0 ? -0.5 : half, su < 0 ? -half : 0.5, sv < 0 ? -0.5 : half, sv < 0 ? -half : 0.5])
  return {half, to, corner: (su, sv) => full.has(su * 2 + sv), rects}
}

/** Od kąd do kąd leży chodnik w rzędzie na wysokości `at`, a przy `column` w kolumnie */
function span(a: Area, at: number, column: boolean): [number, number] | null {
  const [before, after, low, high] = column ? [a.to[6], a.to[2], a.to[0], a.to[4]] : [a.to[0], a.to[4], a.to[6], a.to[2]]
  const side = at > a.half ? 1 : at < -a.half ? -1 : 0
  if (side === 0) return [-low, high]
  if (Math.abs(at) > (side > 0 ? after : before)) return null
  const more = (other: Sign): boolean => (column ? a.corner(side, other) : a.corner(other, side))
  return [more(-1) ? -0.5 : -a.half, more(1) ? 0.5 : a.half]
}

const box = (u0: number, u1: number, v0: number, v1: number): P2[] => [
  [u0, v0],
  [u1, v0],
  [u1, v1],
  [u0, v1]
]

/** Podkład pod całym chodnikiem */
const base = (t: Field, a: Area, up: number, color: string): void => {
  for (const r of a.rects) flat(t, box(...r), up, color)
}

/** Brzegi: odcinki, za którymi nie ma już chodnika, z kierunkiem na zewnątrz */
function* rims(a: Area): Generator<{p: P2; q: P2; nu: number; nv: number}> {
  const h = a.half
  for (const [d, u, v] of [
    [0, 0, -1],
    [2, 1, 0],
    [4, 0, 1],
    [6, -1, 0]
  ] as const) {
    const far = a.to[d]
    if (far <= h) {
      yield u ? {p: [u * h, -h], q: [u * h, h], nu: u, nv: 0} : {p: [-h, v * h], q: [h, v * h], nu: 0, nv: v}
      continue
    }
    for (const m of [-1, 1] as const) {
      if (u ? a.corner(u, m) : a.corner(m, v as Sign)) continue
      yield u
        ? {p: [Math.min(u * h, u * far), m * h], q: [Math.max(u * h, u * far), m * h], nu: 0, nv: m}
        : {p: [m * h, Math.min(v * h, v * far)], q: [m * h, Math.max(v * h, v * far)], nu: m, nv: 0}
    }
  }
}

/** Obrzeże z betonu; na moście i na zboczu zastępują je boki, które sięgają głębiej */
function border(t: Field, a: Area, wide: number, up: number, color: string): void {
  const low = t.hem ?? 0
  for (const {p, q, nu, nv} of rims(a)) {
    const out = ([u, v]: P2, k: number): P2 => [u + nu * k, v + nv * k]
    if (wide) flat(t, [p, q, out(q, wide), out(p, wide)], up, color)
    face(t, out(p, wide), out(q, wide), low, up, shade(color, 0.8), nu, nv)
    if (wide) face(t, p, q, up - 0.02, up, shade(color, 0.7), -nu, -nv)
  }
  if (!wide) return
  // Zewnętrzny róg, na którym spotykają się dwa obrzeża
  for (const [su, sv, , x, y] of CORNERS) {
    if (a.to[x] > a.half || a.to[y] > a.half) continue
    const h = a.half
    const [u0, u1] = su > 0 ? [h, h + wide] : [-h - wide, -h]
    const [v0, v1] = sv > 0 ? [h, h + wide] : [-h - wide, -h]
    flat(t, box(u0, u1, v0, v1), up, color)
    const [cu, cv] = [su > 0 ? u1 : u0, sv > 0 ? v1 : v0]
    face(t, [cu, v0], [cu, v1], low, up, shade(color, 0.8), su, 0)
    face(t, [u0, cv], [u1, cv], low, up, shade(color, 0.8), 0, sv)
  }
}

/** Pas kostek wzdłuż brzegu, od `k0` do `k1` w głąb chodnika; na rogach zawija tak samo jak brzeg */
function course(t: Field, a: Area, k0: number, k1: number, step: number, up: number, color: (seed: number) => string): void {
  const h = a.half
  const joined = (s: Side): boolean => a.to[s] > h
  for (const {p, q, nu, nv} of rims(a)) {
    const flip = nu !== 0
    const [from, to] = flip ? [p[1], q[1]] : [p[0], q[0]]
    const at = flip ? p[0] : p[1]
    // Odcinek leży na boku środka albo wzdłuż ramienia. Wypukły róg skraca pas, wklęsły go przedłuża.
    const [low, high]: [Side, Side] = flip ? [0, 4] : [6, 2]
    const own: Side = flip ? (nu > 0 ? 2 : 6) : nv > 0 ? 4 : 0
    const trim = (end: number, s: 1 | -1): number => {
      if (Math.abs(Math.abs(end) - h) > 1e-6) return end
      const middle = from < 0 && to > 0
      if (middle) return joined(s < 0 ? low : high) ? end : end - s * k0
      return joined(own) ? end + s * k1 : end
    }
    const [m, n] = [trim(from, -1), trim(to, 1)]
    const count = Math.max(1, Math.round((n - m) / step))
    for (let i = 0; i < count; i++) {
      const [c, d] = [m + ((n - m) * i) / count + 0.003, m + ((n - m) * (i + 1)) / count - 0.003]
      const [e, f] = [at - (nu + nv) * k0, at - (nu + nv) * k1]
      const seed = hash(Math.round((t.x + (flip ? at : c)) * 64), Math.round((t.y + (flip ? c : at)) * 64), 33)
      flat(t, flip ? box(e, f, c, d) : box(c, d, e, f), up, color(seed))
    }
  }
}

interface Brick {
  u0: number
  u1: number
  v0: number
  v1: number
  seed: number
  /** Numer w świecie */
  col: number
  row: number
}

/** Kostki o bokach `1 / cols` na `1 / rows`, przycięte do chodnika; `shift` przesuwa co drugi rząd o pół */
function* bricks(t: Field, a: Area, cols: number, rows: number, shift: boolean, gap: number): Generator<Brick> {
  const [w, h] = [1 / cols, 1 / rows]
  const last = Math.ceil((0.5 + a.to[4]) / h - 1e-6)
  for (let j = Math.floor((0.5 - a.to[0]) / h + 1e-6); j < last; j++) {
    const [v0, v1] = [Math.max(j * h - 0.5, -a.to[0]), Math.min((j + 1) * h - 0.5, a.to[4])]
    const reach = v1 - v0 > 0.02 ? span(a, (v0 + v1) / 2, false) : null
    if (!reach) continue
    const row = t.y * rows + j
    const s = shift && row & 1 ? 0.5 : 0
    for (let i = Math.floor((reach[0] + 0.5) / w - s + 1e-6); (i + s) * w - 0.5 < reach[1] - 0.015; i++) {
      const [from, to] = [(i + s) * w - 0.5, (i + 1 + s) * w - 0.5]
      const [u0, u1] = [Math.max(from + gap, reach[0]), Math.min(to - gap, reach[1])]
      if (u1 - u0 < 0.012) continue
      const col = t.x * cols + i
      yield {u0, u1, v0: v0 + gap, v1: v1 - gap, seed: hash(col, row, 29), col, row}
    }
  }
}

const TOP = 0.034
/** Na moście fuga między kostkami musi leżeć wyżej niż garb pomostu */
const under = (deck: boolean, up: number): number => (deck ? 0.028 : up)

type Draw = (t: Field, a: Area, high: boolean, deck: boolean) => void

/** Ramię prostej nawierzchni aż do jezdni sąsiada */
function arms(t: Field, a: Area, up: number, color: string): void {
  for (const d of dirsOf(t.mask) as Side[]) if (a.to[d] > 0.5) flat(t, sideRect(d, -a.half, a.half, 0.5, a.to[d]), up, color)
}

const zwirek: Draw = (t, a, high, deck) => {
  const {s} = t
  const seed = hash(t.x, t.y, 24)
  const plaza = a.rects.length > 1 + countDirs(t.mask)
  const color = '#d3c4a0'
  s.look({season: 'zwykly'})
  if (plaza) base(t, a, 0.02, color)
  else {
    plate(t, a.half, 0.02, color, deck ? 0 : 0.05)
    arms(t, a, 0.02, color)
  }
  s.look({season: 'odsniezany'})
  if (!plaza)
    // Środek wydeptany na jasno, bo wszyscy chodzą środkiem
    for (const [k, line] of lanes(t).entries()) {
      const knots = cut(line, 4, k ? 0.1 : 0)
      for (let i = 1; i < knots.length; i++) {
        const [p, q] = [knots[i - 1]!, knots[i]!]
        s.quad(beside(p, -0.1, 0.0235), beside(p, 0.1, 0.0235), beside(q, 0.1, 0.0235), beside(q, -0.1, 0.0235), '#e2d6b8')
      }
    }
  s.look()
  if (!high) return
  for (let i = 0; i < 26; i++) {
    const h = hash(seed, i, 4)
    const [u, v] = [(h & 255) / 255 - 0.5, ((h >>> 8) & 255) / 255 - 0.5]
    const row = span(a, v, false)
    if (!row || u < row[0] + 0.02 || u > row[1] - 0.02) continue
    const r = 0.012 + ((h >>> 16) & 7) * 0.002
    const c = ['#f0e8d4', '#b3a384', '#c8bda6', '#9b917f'][(h >>> 20) & 3]!
    const p = (q: number): Vec => point(t, [u + Math.cos(q + h) * r, v - Math.sin(q + h) * r], 0.02)
    const top = point(t, [u, v], 0.021 + r)
    for (const q of [0, 2.1, 4.2]) s.tri(p(q), p(q + 2.1), top, shade(c, 0.94 + q * 0.03))
  }
  if (deck) return
  for (const {p, q} of rims(a)) {
    const h = hash(Math.round((t.x + p[0]) * 64), Math.round((t.y + p[1]) * 64), 9)
    const k = 0.2 + ((h >>> 5) & 7) * 0.08
    if (h % 2) tuft(t, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 0.01, 0.05, h & 31)
  }
}

/** Ciemniejszy niż łąka obok, bo koszony i zadeptany */
const LAWN = '#6d8f3c'
const STONES = ['#b9b4a9', '#a8a49b', '#c6c0b3', '#9f9a92'] as const

const kamyki: Draw = (t, a, high, deck) => {
  const {s} = t
  const plaza = a.rects.length > 1 + countDirs(t.mask)
  s.look({season: 'trawa'})
  if (plaza) base(t, a, 0.02, LAWN)
  else {
    plate(t, a.half, 0.02, LAWN, deck ? 0 : 0.05)
    arms(t, a, 0.02, LAWN)
  }
  s.look({season: 'odsniezany'})
  const stone = (u: number, v: number, seed: number): void => {
    const n = high ? 7 : 5
    const [r, k] = [0.088 + (seed & 7) * 0.003, 0.82 + ((seed >>> 3) & 7) * 0.03]
    const color = shade(STONES[(seed >>> 6) & 3]!, 0.97 + ((seed >>> 8) & 7) * 0.01)
    const ring = (m: number): P2[] =>
      Array.from({length: n}, (_, i): P2 => {
        const w = (seed & 31) * 0.2 + (i / n) * Math.PI * 2
        const wob = 1 + (((seed >>> i) & 3) - 1.5) * 0.07
        return [u + Math.cos(w) * r * m * wob, v + Math.sin(w) * r * m * k * wob]
      })
    const [low, top] = [ring(1), ring(0.88)]
    flat(t, top, TOP, color)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      s.quad(point(t, low[j]!, 0.012), point(t, low[i]!, 0.012), point(t, top[i]!, TOP), point(t, top[j]!, TOP), shade(color, 0.8))
    }
  }
  if (plaza)
    for (const {u0, u1, v0, v1, seed} of bricks(t, a, 3, 3, true, 0)) {
      // Kamień przecięty granicą pola leży tylko po jednej jej stronie
      if (u1 - u0 > 0.3) stone((u0 + u1) / 2 + ((seed & 7) - 3.5) * 0.012, (v0 + v1) / 2 + (((seed >>> 3) & 7) - 3.5) * 0.012, seed >>> 4)
      else if (u1 > 0.499) stone(0.41, (v0 + v1) / 2, seed >>> 4)
    }
  else if (!t.mask) stone(0, 0, 9)
  else
    for (const [k, line] of lanes(t).entries()) {
      const l = lengthOf(line)
      const n = Math.max(1, Math.round(l / 0.24))
      for (let i = 0; i < n; i++) {
        const q = knotAt(line, ((i + 0.5) * l) / n)
        const seed = hash(Math.round(q.x * 50), Math.round(q.z * 50), 7 + k)
        // Lewa, prawa, lewa, prawa
        const side = (Math.round((q.x + q.z) / 0.24) & 1 ? 1 : -1) * 0.055
        const [x, , z] = beside(q, side, 0)
        stone(x - t.x - 0.5, z - t.y - 0.5, seed)
      }
    }
  s.look()
  if (!high || deck) return
  const h = hash(t.x, t.y, 51)
  for (let i = 0; i < 3; i++) {
    const q = hash(h, i, 5)
    const [u, v] = [((q & 255) / 255 - 0.5) * 0.9, (((q >>> 8) & 255) / 255 - 0.5) * 0.9]
    const row = span(a, v, false)
    if (row && u > row[0] && u < row[1]) tuft(t, u, v, 0.02, 0.035, q & 31)
  }
}

const deski: Draw = (t, a, high, deck) => {
  const {s} = t
  const woods = ['#b98f5f', '#a87f52', '#c69b69', '#9c764b'] as const
  s.look({season: 'odsniezany'})
  base(t, a, under(deck, 0.02), '#5b4730')
  const plaza = a.rects.length > 1 + countDirs(t.mask)
  // Deski leżą w poprzek marszu, a na tarasie wszystkie w jedną stronę
  const across = plaza || !(hasDir(t.mask, 0) || hasDir(t.mask, 4))
  const n = high ? 10 : 5
  const [low, top] = across ? [a.to[6], a.to[2]] : [a.to[0], a.to[4]]
  for (let i = Math.floor((0.5 - low) * n + 1e-6); i < (0.5 + top) * n - 0.1; i++) {
    const [p, q] = [Math.max(i / n - 0.5, -low) + 0.005, Math.min((i + 1) / n - 0.5, top) - 0.005]
    const reach = q - p > 0.01 ? span(a, (p + q) / 2, across) : null
    if (!reach) continue
    const seed = hash((across ? t.x : t.y) * n + i, plaza ? (t.y + ((t.x * n + i) & 1)) >> 1 : 0, across ? 13 : 14)
    const color = shade(woods[seed & 3]!, 0.95 + ((seed >>> 2) & 7) * 0.014)
    const up = TOP + ((seed >>> 5) & 3) * 0.0012
    // Końce desek nierówne tylko tam, gdzie się naprawdę kończą
    const end = (k: 0 | 1): number => {
      const v = reach[k]
      const open = deck || Math.abs(v) >= 0.5
      return open ? v : v + (k ? 1 : -1) * ((seed >>> (8 + k * 3)) & 7) * 0.003
    }
    const [m, o] = [end(0), end(1)]
    const at = (along: number, side: number): P2 => (across ? [along, side] : [side, along])
    flat(t, [at(p, m), at(q, m), at(q, o), at(p, o)], up, color)
    for (const [v, dir] of [
      [m, -1],
      [o, 1]
    ] as const)
      if (Math.abs(v) < 0.5) face(t, at(p, v), at(q, v), t.hem ?? 0, up, '#d6b283', across ? 0 : dir, across ? dir : 0)
    if (!high) continue
    // Gwoździe, po dwa na legar
    for (const v of [m + 0.05, o - 0.05]) {
      const c = (p + q) / 2
      flat(
        t,
        [at(c - 0.006, v - 0.006), at(c + 0.006, v - 0.006), at(c + 0.006, v + 0.006), at(c - 0.006, v + 0.006)],
        up + 0.002,
        '#6b6660'
      )
    }
  }
  for (const {p, q, nu, nv} of rims(a)) if ((across ? nu : nv) !== 0) face(t, p, q, t.hem ?? 0, TOP, '#8b6841', nu, nv)
  s.look()
}

const SLABS = ['#cfcac0', '#c4bfb5', '#d8d3c8', '#bdb8af'] as const

/** Zwykłe płyty 50 na 50; `paint` dokłada coś na wierzchu pojedynczej płyty */
function plates(t: Field, a: Area, high: boolean, deck: boolean, paint?: (b: Brick, up: number) => string | null): void {
  t.s.look({season: 'odsniezany'})
  base(t, a, under(deck, 0.022), '#8d877b')
  for (const b of bricks(t, a, 5, 5, false, 0.0045)) {
    const {u0, u1, v0, v1, seed} = b
    // Co któraś płyta siedzi krzywo i to ona chlapie
    const loose = high && !deck && seed % 17 === 3
    const up = (k: number): number => TOP + (loose ? (((seed >>> (k * 2 + 5)) & 3) - 1.5) * 0.006 : 0)
    const color = paint?.(b, TOP) ?? shade(SLABS[(seed >>> 4) & 3]!, 0.97 + ((seed >>> 7) & 7) * 0.008)
    if (!loose) flat(t, box(u0, u1, v0, v1), TOP, color)
    else
      t.s.quad(
        point(t, [u0, v1], up(0)),
        point(t, [u1, v1], up(1)),
        point(t, [u1, v0], up(2)),
        point(t, [u0, v0], up(3)),
        shade(color, 0.95)
      )
  }
  border(t, a, deck ? 0 : 0.032, 0.042, '#b3ada1')
  t.s.look()
}

const plytki: Draw = (t, a, high, deck) => {
  plates(t, a, high, deck)
  if (!high || deck) return
  // Trawa, która wyrosła w szparze i nikomu nie przeszkadza
  const h = hash(t.x, t.y, 57)
  if (h % 3) return
  const [u, v] = [h & 8 ? 0.1 : -0.1, h & 16 ? 0.1 : -0.1]
  tuft(t, u, v, 0.028, 0.035, h & 31)
}

const CHALK = ['#f08ba0', '#7dc0e8', '#f6d256', '#97d07c', '#c49be8'] as const

const klasy: Draw = (t, a, high, deck) => {
  const alone = countDirs(t.mask) <= 2 && a.rects.length <= 3
  const flip = hasDir(t.mask, 2) || hasDir(t.mask, 6)
  plates(t, a, high, deck, ({col, row, u0, u1, v0, v1}) => {
    const [along, side] = flip ? [col, (v0 + v1) / 2] : [row, (u0 + u1) / 2]
    const step = ((along % 5) + 5) % 5
    // Raz jedno pole, raz dwa obok siebie
    const on = alone ? (step & 1 ? Math.abs(side) > 0.1 && Math.abs(side) < 0.3 : Math.abs(side) < 0.1) : (col + row) % 2 === 0
    return on ? CHALK[(alone ? step : Math.abs(col * 3 + row)) % 5]! : null
  })
  if (!high || !alone) return
  t.s.look({season: 'odsniezany'})
  // Kreda: numer z kropek, bo cyfry i tak by się rozmazały
  for (const {u0, u1, v0, v1, col, row} of bricks(t, a, 5, 5, false, 0.0045)) {
    const [along, side] = flip ? [col, (v0 + v1) / 2] : [row, (u0 + u1) / 2]
    const step = ((along % 5) + 5) % 5
    if (step & 1 ? Math.abs(side) < 0.1 || Math.abs(side) > 0.3 : Math.abs(side) > 0.1) continue
    const [cu, cv] = [(u0 + u1) / 2, (v0 + v1) / 2]
    for (let i = 0; i <= step % 3; i++) {
      const o = (i - (step % 3) / 2) * 0.045
      const [u, v] = flip ? [cu, cv + o] : [cu + o, cv]
      flat(t, box(u - 0.013, u + 0.013, v - 0.013, v + 0.013), TOP + 0.003, '#fbfaf4')
    }
  }
  t.s.look()
}

const GREY = ['#a5a4a2', '#b3b2ae', '#979694', '#bdbbb6'] as const
const BRICK = ['#b0604c', '#a35543', '#bd6d57'] as const

const szara: Draw = (t, a, high, deck) => {
  t.s.look({season: 'odsniezany'})
  base(t, a, under(deck, 0.027), '#8f8e8b')
  for (const {u0, u1, v0, v1, seed} of bricks(t, a, high ? 8 : 4, high ? 16 : 8, true, 0.004))
    if (seed % 8 > 1) flat(t, box(u0, u1, v0, v1), 0.031, GREY[(seed >>> 4) & 3]!)
  // Czerwony pasek przy brzegu, bo zostało z poprzedniej gminy
  course(t, a, 0, 0.07, high ? 0.0625 : 0.25, TOP, seed => BRICK[seed % 3]!)
  border(t, a, deck ? 0 : 0.034, 0.044, '#c9c5bb')
  t.s.look()
}

const SETTS = ['#a29b92', '#aea69b', '#99928a', '#b5ad9f'] as const

/** Wachlarze jak rybia łuska, każdy na pole szeroki: 0 w nasadzie, 1 na skraju */
function fan(u: number, v: number): number {
  const line = Math.ceil(v * 4)
  for (let j = line; j < line + 3; j++) {
    const off = u - (j & 1 ? 0.5 : 0)
    const far = Math.hypot(off - Math.round(off), j / 4 - v) * 2
    if (far <= 1) return far
  }
  return 1
}

const bruk: Draw = (t, a, high, deck) => {
  t.s.look({season: 'odsniezany'})
  base(t, a, under(deck, 0.021), '#5f5851')
  const n = high ? 12 : 6
  for (const {u0, u1, v0, v1, seed} of bricks(t, a, n, n, true, high ? 0.0055 : 0.006)) {
    const ring = fan(t.x + (u0 + u1) / 2, t.y + (v0 + v1) / 2)
    const color = shade(SETTS[(seed >>> 3) & 3]!, (Math.floor(ring * 4) & 1 ? 0.82 : 1.02) + ((seed >>> 6) & 7) * 0.008)
    const up = TOP + ((seed >>> 9) & 7) * 0.0009
    flat(t, box(u0, u1, v0, v1), up, color)
  }
  border(t, a, deck ? 0 : 0.03, 0.04, '#8a837b')
  t.s.look()
}

const GRANITE = ['#ddd5c6', '#d3cabb', '#e6dfd1', '#cbc2b3'] as const

const deptak: Draw = (t, a, high, deck) => {
  const {s} = t
  s.look({season: 'odsniezany'})
  base(t, a, under(deck, 0.026), '#9a9183')
  for (const {u0, u1, v0, v1, seed} of bricks(t, a, 4, 8, true, 0.0035)) {
    const color = shade(GRANITE[(seed >>> 4) & 3]!, 0.97 + ((seed >>> 7) & 7) * 0.007)
    flat(t, box(u0, u1, v0, v1), TOP, color)
  }
  // Ciemna rama przy brzegu
  course(t, a, 0.045, 0.11, 0.25, TOP + 0.003, seed => shade('#8c8279', 0.95 + (seed & 7) * 0.014))
  border(t, a, deck ? 0 : 0.036, 0.042, '#a89f91')
  if (deck || !high) return void s.look()
  if (((t.x % 4) + 4) % 4 === 1 && ((t.y % 4) + 4) % 4 === 1) {
    // Róża wiatrów, przy której robi się zdjęcia
    const star = (r: number, w: number, turn: number, up: number, color: string): void => {
      for (let i = 0; i < 4; i++) {
        const q = turn + (i * Math.PI) / 2
        const [c, d] = [Math.cos(q), Math.sin(q)]
        flat(
          t,
          [
            [0, 0],
            [c * w - d * w, d * w + c * w],
            [c * r, d * r],
            [c * w + d * w, d * w - c * w]
          ],
          up,
          i & 1 ? color : shade(color, 0.86)
        )
      }
    }
    const ring = (r: number): P2[] =>
      Array.from({length: 16}, (_, i): P2 => [Math.cos((i / 8) * Math.PI) * r, Math.sin((i / 8) * Math.PI) * r])
    flat(t, ring(0.3), TOP + 0.002, '#8c8279')
    flat(t, ring(0.27), TOP + 0.003, '#efe8da')
    star(0.2, 0.045, Math.PI / 4, TOP + 0.004, '#b98a4a')
    star(0.265, 0.05, 0, TOP + 0.005, '#a4483a')
  }
  s.look()
}

const RED = '#b65a47'

const rowerowa: Draw = (t, a, high, deck) => {
  const {s} = t
  s.look({season: 'odsniezany'})
  if (countDirs(t.mask) === 2) {
    plate(t, a.half, 0.03, RED)
    arms(t, a, 0.03, RED)
    if (!deck) edging(t, a.half, '#c9c5bb')
  } else {
    // Koniec ścieżki jest ucięty równo i bez uprzedzenia
    base(t, a, 0.03, RED)
    border(t, a, deck ? 0 : 0.045, 0.045, '#c9c5bb')
  }
  dashes(t, 0, 0.008, false)
  const straight = t.mask === 0b00010001 || t.mask === 0b01000100
  if (high && straight && (((t.x + t.y) % 3) + 3) % 3 === 0) {
    // Rowerek na prawym pasie, dla każdego kierunku osobny
    for (const d of dirsOf(t.mask)) {
      const at = (m: number, o: number): P2 => sideAt(d, 0.145 + m, o)
      const wheel = (o: number): void => {
        const ring = (r: number, up: number, c: string): void =>
          flat(
            t,
            Array.from({length: 10}, (_, i): P2 => at(Math.cos((i / 5) * Math.PI) * r + 0.028, o + Math.sin((i / 5) * Math.PI) * r)),
            up,
            c
          )
        ring(0.044, 0.034, '#f6f3ea')
        ring(0.029, 0.0355, RED)
      }
      const bar = (m0: number, o0: number, m1: number, o1: number): void => {
        const l = Math.hypot(m1 - m0, o1 - o0) * 160
        const [x, y] = [(o1 - o0) / l, -(m1 - m0) / l]
        flat(t, [at(m0 + x, o0 + y), at(m1 + x, o1 + y), at(m1 - x, o1 - y), at(m0 - x, o0 - y)], 0.0365, '#f6f3ea')
      }
      wheel(0.17)
      wheel(0.3)
      bar(0.028, 0.17, -0.03, 0.2)
      bar(-0.03, 0.2, -0.03, 0.27)
      bar(-0.03, 0.2, 0.028, 0.235)
      bar(0.028, 0.235, -0.03, 0.27)
      bar(-0.045, 0.265, 0.028, 0.3)
      bar(-0.045, 0.19, -0.045, 0.215)
    }
  }
  s.look()
}

interface Look {
  half: number
  tone: string
  draw: Draw
}

/** Funkcja, a nie stała: `nawierzchnie.ts` i ten plik potrzebują się nawzajem */
function looks(): Readonly<Record<string, Look>> {
  return {
    zwirek: {half: 0.25, tone: '#cdbd98', draw: zwirek},
    kamyki: {half: 0.26, tone: '#a8a49b', draw: kamyki},
    deski: {half: 0.27, tone: '#a87f52', draw: deski},
    plytki: {half: 0.3, tone: '#c4bfb5', draw: plytki},
    klasy: {half: 0.3, tone: '#c4bfb5', draw: klasy},
    szara: {half: 0.3125, tone: '#a5a4a2', draw: szara},
    bruk: {half: 1 / 3, tone: '#8d8781', draw: bruk},
    rowerowa: {half: 0.3, tone: RED, draw: rowerowa},
    deptak: {half: 0.375, tone: '#cbc2b3', draw: deptak}
  }
}
let known: ReturnType<typeof looks> | undefined
export function walkLook(key: string): Look {
  known ??= looks()
  return known[key]!
}

export function paveWalk(t: Field, type: RoadType, high: boolean, deck: boolean, around: Around): void {
  const look = walkLook(type.key)
  look.draw(t, areaOf(t, deck ? HALF : look.half, deck ? {} : around), high, deck)
}

/** Pasy tam, gdzie chodnik przecina jezdnię biegnącą w stronę `d` */
export function zebra(t: Field, d: Dir, up: number): void {
  t.s.look({season: 'odsniezany'})
  for (let i = 0; i < 5; i++) {
    const a = -0.224 + i * 0.112
    flat(t, sideRect(d, a - 0.03, a + 0.03, -0.17, 0.17), up, '#f6f3ea')
  }
  t.s.look()
}
