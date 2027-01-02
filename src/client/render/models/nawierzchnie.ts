import {type RoadType, roadType} from '../../../shared/drogi.ts'
import {countDirs, type Dir, DIRS, dirsOf, DX, DY, hasDir, opposite, SKOSY, UX, UY} from '../../../shared/geo.ts'
import {hash} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {beside, centreLine, cut, type Knot, knotAt, lengthOf} from '../line.ts'
import {type Around, paveWalk, walkLook} from './chodniki.ts'
import {dociagnij, type Styki, wejdzNa} from './styk.ts'
import {brzeg, glebokosc, kliny, naprzeciw, os, type P2, ramie, wSkosie} from './ukos.ts'

// Każda nawierzchnia ma własny rysunek. Te z kostek i kamieni układają się w siatkę wspólną dla całego świata, więc na
// zakręcie i skrzyżowaniu nic się nie rozjeżdża. Te z pasami i koleinami biegną za linią drogi.

/** Pole drogi w trakcie rysowania */
export interface Field {
  /** Strony, po których bariera i ekran mają przerwę na przystanek albo wjazd */
  otwarte?: readonly Dir[]
  s: Shape
  x: number
  y: number
  mask: number
  level: number
  /** O ile krawędź pola w danym kierunku jest wyżej niż środek */
  rise: readonly number[]
  /** Jak głęboko sięgają boki jezdni. Bez nich droga na moście i na podjeździe wisi jak kartka papieru. */
  hem?: number
}

/** Na moście boki kończą się w korycie, a na zboczu wchodzą w ziemię; na płaskim ich nie widać */
export const hemOf = (rise: readonly number[], deck: boolean): number | undefined =>
  deck ? -0.03 : rise.some(r => Math.abs(r) > 0.004) ? -0.1 : undefined

export type {P2} from './ukos.ts'

/** Wysokość jezdni nad poziomem pola: po niej jadą koła niezależnie od nawierzchni */
export const ASPHALT = 0.03
/** Pół jezdni w mieście i na moście */
export const HALF = 0.29

export const heightAt = (t: Pick<Field, 'mask' | 'level' | 'rise'>, u: number, v: number): number =>
  t.mask & SKOSY ? naUkosie(t, u, v) : t.level + 2 * (Math.abs(u) * t.rise[u > 0 ? 2 : 6]! + Math.abs(v) * t.rise[v > 0 ? 4 : 0]!)
/** Wysokość rośnie wzdłuż każdego ramienia aż do jego końca, a na skos koniec leży dalej niż krawędź pola */
function naUkosie({level, rise}: Pick<Field, 'level' | 'rise'>, u: number, v: number): number {
  let h = level
  for (const d of DIRS) if (rise[d]) h += (rise[d]! * Math.max(0, u * UX[d]! + v * UY[d]!)) / ramie(d)
  return h
}
export const point = (t: Field, [u, v]: P2, up: number): Vec => [t.x + 0.5 + u, heightAt(t, u, v) + up, t.y + 0.5 + v]

/** Wypukły wielokąt leżący na polu, zawsze licem do góry */
export function flat(t: Field, points: readonly P2[], up: number, color: string): void {
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const [a, b] = [points[i]!, points[(i + 1) % points.length]!]
    area += a[0] * b[1] - b[0] * a[1]
  }
  // Woła się to dziesiątki razy na pole, więc bez list na boku
  const n = points.length
  const od = area > 0 ? n - 1 : 0
  const krok = area > 0 ? -1 : 1
  const a = point(t, points[od]!, up)
  let b = point(t, points[od + krok]!, up)
  for (let i = 2; i < n; i++) {
    const c = point(t, points[od + krok * i]!, up)
    t.s.tri(a, b, c, color)
    b = c
  }
}

/** Pionowa ścianka między dwoma punktami, licem w stronę (nu, nv) */
export function face(t: Field, a: P2, b: P2, low: number, high: number, color: string, nu: number, nv: number): void {
  const flip = (b[1] - a[1]) * nu - (b[0] - a[0]) * nv > 0
  const [p, q] = flip ? [b, a] : [a, b]
  t.s.quad(point(t, p, low), point(t, q, low), point(t, q, high), point(t, p, high), color)
}

/** Prostokąt w układzie strony: `a` wzdłuż krawędzi, `o` od środka pola na zewnątrz */
export const sideRect = (d: Dir, a0: number, a1: number, o0: number, o1: number): P2[] => [
  sideAt(d, a0, o0),
  sideAt(d, a1, o0),
  sideAt(d, a1, o1),
  sideAt(d, a0, o1)
]
export const sideAt = (d: Dir, a: number, o: number): P2 => [UX[d]! * o - UY[d]! * a, UY[d]! * o + UX[d]! * a]

/** Pas wzdłuż linii, od `m` do `n` w bok od osi */
export function strip(s: Shape, knots: readonly Knot[], m: number, n: number, a: number, b: number, color: string): void {
  for (let i = 1; i < knots.length; i++) {
    const [p, q] = [knots[i - 1]!, knots[i]!]
    s.quad(beside(p, m, a), beside(p, n, b), beside(q, n, b), beside(q, m, a), color)
  }
}

/** Jak głęboko punkt siedzi w jezdni o połówce `half`; ujemne = poza nią */
export function depthIn(mask: number, half: number, u: number, v: number): number {
  if (mask & SKOSY) return glebokosc(mask, half, u, v)
  const dirs = dirsOf(mask)
  const arm = (d: Dir): number => {
    const out = u * DX[d] + v * DY[d]
    const side = half - Math.abs(u * DY[d] - v * DX[d])
    return out > 0 ? side : half - Math.hypot(u, v)
  }
  const [a, b] = dirs as [Dir, Dir]
  if (dirs.length === 2 && opposite(a) !== b) return half - Math.abs(Math.hypot(u - (DX[a] + DX[b]) / 2, v - (DY[a] + DY[b]) / 2) - 0.5)
  if (dirs.length < 3) return Math.max(half - Math.hypot(u, v), ...dirs.map(arm))
  const best = Math.max(...dirs.map(arm))
  if (best >= 0 || !hasDir(mask, u > 0 ? 2 : 6) || !hasDir(mask, v > 0 ? 4 : 0)) return best
  // Zaokrąglony róg skrzyżowania
  return Math.hypot(Math.abs(u) - 0.5, Math.abs(v) - 0.5) - (0.5 - half)
}

const levels =
  (t: Field) =>
  (x: number, y: number): number => {
    if (x === t.x && y === t.y) return t.level
    const d = DIRS.find(k => DX[k] === x - t.x && DY[k] === y - t.y)
    return t.level + (d === undefined ? 0 : 2 * t.rise[d]!)
  }

const isBend = (mask: number): boolean => {
  const [a, b] = dirsOf(mask)
  return b !== undefined && opposite(a!) !== b
}

/** Oś zakrętu, w którym choć jedno ramię idzie na skos: łuk styczny do obu, tak jak pasy pod kołami */
function osSkosu(t: Field): Knot[] {
  const list = os(t.mask)
  return list.map(([u, v], i) => {
    const [a, b] = [list[Math.max(0, i - 1)]!, list[Math.min(list.length - 1, i + 1)]!]
    // Na końcach łuku i odcinka cięciwa zbacza o ułamek stopnia, więc brzeg pola bierze kierunek ramienia
    const skraj =
      i === 0 ? dirsOf(t.mask).find(d => zgodne(d, u, v)) : i === list.length - 1 ? dirsOf(t.mask).find(d => zgodne(d, u, v)) : undefined
    const [tx, tz] = skraj === undefined ? [b[0] - a[0], b[1] - a[1]] : i ? [UX[skraj]!, UY[skraj]!] : [-UX[skraj]!, -UY[skraj]!]
    const l = Math.hypot(tx, tz)
    return {x: t.x + 0.5 + u, y: heightAt(t, u, v), z: t.y + 0.5 + v, nx: -tz / l, nz: tx / l}
  })
}
const zgodne = (d: Dir, u: number, v: number): boolean => Math.hypot(u - UX[d]! * ramie(d), v - UY[d]! * ramie(d)) < 1e-6

/** Linie, za którymi biegną pasy i koleiny: przelotowa przez zwykłe pole albo osobne ramiona skrzyżowania */
export function lanes(t: Field): Knot[][] {
  const dirs = dirsOf(t.mask)
  const level = levels(t)
  if (dirs.length === 2 && t.mask & SKOSY && isBend(t.mask)) return [osSkosu(t)]
  if (dirs.length === 2) return [centreLine(t.x, t.y, dirs[0]!, dirs[1]!, level)]
  const main = dirs.find(d => d < 4 && hasDir(t.mask, opposite(d)))
  const arms = dirs.filter(d => main === undefined || (d !== main && d !== opposite(main))).map(d => centreLine(t.x, t.y, null, d, level))
  // Na skrzyżowaniu jedna droga biegnie na wskroś, a reszta do niej dochodzi
  return main === undefined ? arms : [centreLine(t.x, t.y, main, opposite(main), level), ...arms]
}

const near = (v: number): number => Math.round(v * 64)
/** Ten sam punkt świata zawsze losuje tak samo, więc poszarpane pobocza sąsiadów schodzą się bez szpary */
const ragged = (k: Knot, side: number): number => {
  const [x, , z] = beside(k, side, 0)
  return (hash(near(x), near(z), 5) & 255) / 255 - 0.5
}

const ARC = 4

/** Jezdnia bez rysunku: płat dowolnego pola o połówce `half`, z zaokrąglonymi rogami */
export function plate(t: Field, half: number, up: number, color: string, jag = 0): void {
  const n = countDirs(t.mask)
  if (n === 1 || n === 2) {
    for (const line of lanes(t)) {
      const knots = cut(line, jag || isBend(t.mask) ? 5 : Math.max(1, line.length - 1))
      const edge = (k: Knot, side: 1 | -1): Vec => beside(k, side * (half + ragged(k, side * half) * jag), up)
      for (let i = 1; i < knots.length; i++) {
        const [p, q] = [knots[i - 1]!, knots[i]!]
        t.s.quad(edge(p, -1), edge(p, 1), edge(q, 1), edge(q, -1), color)
        if (t.hem === undefined) continue
        const drop = ([x, y, z]: Vec): Vec => [x, y - up + t.hem!, z]
        const dark = shade(color, 0.78)
        t.s.quad(drop(edge(p, 1)), drop(edge(q, 1)), edge(q, 1), edge(p, 1), dark)
        t.s.quad(drop(edge(q, -1)), drop(edge(p, -1)), edge(p, -1), edge(q, -1), dark)
      }
    }
    if (n === 2) return
    // Ślepy koniec zamyka półkole
    const d = dirsOf(t.mask)[0]!
    const from = Math.atan2(DX[d], -DY[d])
    const round = Array.from({length: 7}, (_, i): P2 => {
      const a = from + (i / 6) * Math.PI
      return [Math.cos(a) * half, Math.sin(a) * half]
    })
    flat(t, round, up, color)
    if (t.hem !== undefined)
      for (let i = 1; i < round.length; i++) {
        const [a, b] = [round[i - 1]!, round[i]!]
        face(t, a, b, t.hem, up, shade(color, 0.78), a[0] + b[0], a[1] + b[1])
      }
    return
  }
  if (t.mask & SKOSY) return gwiazda(t, half, up, color)
  flat(
    t,
    [
      [-half, -half],
      [half, -half],
      [half, half],
      [-half, half]
    ],
    up,
    color
  )
  for (const d of dirsOf(t.mask)) flat(t, sideRect(d, -half, half, half, 0.5), up, color)
  const r = 0.5 - half
  for (const su of [-1, 1])
    for (const sv of [-1, 1]) {
      if (!hasDir(t.mask, su > 0 ? 2 : 6) || !hasDir(t.mask, sv > 0 ? 4 : 0)) continue
      const arc = Array.from({length: ARC + 1}, (_, i): P2 => {
        const a = (i / ARC) * (Math.PI / 2)
        return [su * (0.5 - r * Math.sin(a)), sv * (0.5 - r * Math.cos(a))]
      })
      for (let i = 1; i <= ARC; i++) flat(t, [[su * half, sv * half], arc[i - 1]!, arc[i]!], up, color)
    }
}

/** Skrzyżowanie skosów i widełki: wachlarz ze środka pola po całym brzegu */
function gwiazda(t: Field, half: number, up: number, color: string): void {
  const c = point(t, [0, 0], up)
  const all = kliny(t.mask).map(k => brzeg(k, half))
  for (const [i, list] of all.entries()) {
    const next = all[(i + 1) % all.length]![0]!
    for (const [j, p] of list.entries()) {
      const q = list[j + 1] ?? next
      t.s.tri(c, point(t, q, up), point(t, p, up), color)
      // Koniec ramienia zamyka sąsiednie pole, a boki widać dopiero na zboczu
      if (t.hem !== undefined && q !== next) face(t, p, q, t.hem, up, shade(color, 0.78), p[0] + q[0], p[1] + q[1])
    }
  }
}

/** Kępka trawy z trzech źdźbeł */
export function tuft(t: Field, u: number, v: number, up: number, h: number, seed: number): void {
  const [x, y, z] = point(t, [u, v], up)
  t.s.as({season: 'trawa', sway: 0.25}, s => {
    for (let i = 0; i < 3; i++) {
      const a = seed * 0.7 + i * 2.1
      const [c, d] = [Math.cos(a) * 0.022, Math.sin(a) * 0.022]
      const tip: Vec = [x + c * 1.6, y + h * (0.8 + i * 0.15), z + d * 1.6]
      const g = i % 2 ? '#7f9f43' : '#93b252'
      s.tri([x - d, y, z + c], [x + d, y, z - c], tip, g).tri([x + d, y, z - c], [x - d, y, z + c], tip, shade(g, 0.9))
    }
  })
}

/** Tak daleko za krawędź pola sięga rogiem jezdnia na skos */
const WYSTAJE = 0.25

/** Komórki siatki `w` na `h`, których środek leży na jezdni; `shift` przesuwa co drugi rząd o pół */
function* cells(
  t: Field,
  half: number,
  w: number,
  h: number,
  shift: boolean,
  margin: number
): Generator<{u: number; v: number; seed: number}> {
  const [cols, rows] = [Math.round(1 / w), Math.round(1 / h)]
  // Skos wystaje na sąsiednie pola, więc siatka też
  const [m, n] = t.mask & SKOSY ? [Math.ceil(cols * WYSTAJE), Math.ceil(rows * WYSTAJE)] : [0, 0]
  for (let j = -n; j < rows + n; j++)
    for (let i = -m; i < cols + m; i++) {
      const u = (i + (shift && j & 1 ? 1 : 0.5)) / cols - 0.5
      const v = (j + 0.5) / rows - 0.5
      if (m && (Math.abs(u) > 0.5 || Math.abs(v) > 0.5) && !wSkosie(t.mask, u, v)) continue
      if (depthIn(t.mask, half, u, v) > margin) yield {u, v, seed: hash(t.x * cols + i, t.y * rows + j, 29)}
    }
}

type Draw = (t: Field, half: number, high: boolean, deck: boolean) => void

const polna: Draw = (t, half, high, deck) => {
  const {s} = t
  const seed = hash(t.x, t.y, 23)
  const through = countDirs(t.mask) === 2
  s.look({season: 'zwykly'})
  plate(t, half, 0.02, shade('#b0905f', 0.97 + (seed % 5) * 0.015), deck ? 0 : 0.09)
  for (const [k, line] of lanes(t).entries()) {
    const l = lengthOf(line)
    const knots = cut(line, isBend(t.mask) ? 5 : 3, k ? 0.17 : 0)
    // Koleiny wyjeżdżone kołami, których nikt nie wyważał
    s.look({season: 'odsniezany'})
    for (const side of [-0.14, 0.14])
      for (let i = 1; i < knots.length; i++) {
        const [p, q] = [knots[i - 1]!, knots[i]!]
        const w = (n: Knot, m: number): number => side + m * (0.037 + ragged(n, side) * 0.018)
        s.quad(
          beside(p, w(p, -1), 0.0235),
          beside(p, w(p, 1), 0.0235),
          beside(q, w(q, 1), 0.0235),
          beside(q, w(q, -1), 0.0235),
          i & 1 ? '#8a6c45' : '#836640'
        )
      }
    if (deck || !through) continue
    s.look({season: 'trawa'})
    for (let i = 1; i < knots.length; i++) {
      const [p, q] = [knots[i - 1]!, knots[i]!]
      const w = (n: Knot): number => 0.045 + ragged(n, 0) * 0.03
      s.quad(beside(p, -w(p), 0.022), beside(p, 0, 0.042), beside(q, 0, 0.042), beside(q, -w(q), 0.022), '#8fae4e')
      s.quad(beside(p, 0, 0.042), beside(p, w(p), 0.022), beside(q, w(q), 0.022), beside(q, 0, 0.042), '#84a247')
    }
    s.look()
    if (high && seed % 9 === 4) {
      // Kałuża stoi w koleinie do lipca
      const c = beside(knotAt(line, l * 0.5), seed & 16 ? 0.14 : -0.14, 0)
      s.as({season: 'czysty', gloss: 0.95}, () =>
        flat(
          t,
          Array.from({length: 7}, (_, i): P2 => {
            const a = (i / 7) * Math.PI * 2
            const r = 0.07 + ((seed >>> i) & 3) * 0.012
            const [cu, cv] = [c[0] - t.x - 0.5, c[2] - t.y - 0.5]
            if (t.mask & SKOSY) return [cu + Math.cos(a) * r, cv + Math.sin(a) * r]
            return t.mask & 0b00010001
              ? [cu + Math.cos(a) * r * 0.6, cv + Math.sin(a) * r * 1.5]
              : [cu + Math.cos(a) * r * 1.5, cv + Math.sin(a) * r * 0.6]
          }),
          0.026,
          '#8fb4c0'
        )
      )
    }
  }
  s.look()
  if (!high || deck) return
  for (let i = 0; i < 4; i++) {
    const h = hash(seed, i, 3)
    const [u, v] = [((h & 255) / 255 - 0.5) * 0.98, (((h >>> 8) & 255) / 255 - 0.5) * 0.98]
    const depth = depthIn(t.mask, half, u, v)
    if (depth > -0.07 && depth < 0.04) tuft(t, u, v, 0.015, 0.05 + ((h >>> 16) & 7) * 0.006, h & 31)
  }
}

const GREYS = ['#a39c96', '#918b89', '#b3aca2', '#857f80', '#a89a88', '#9b99a0'] as const

const kamienna: Draw = (t, half, high) => {
  const {s} = t
  s.look({season: 'odsniezany'})
  plate(t, half, 0.019, '#75695c')
  if (!high) {
    for (const {u, v, seed} of cells(t, half, 0.2, 0.2, true, 0.07))
      flat(
        t,
        [
          [u - 0.09, v - 0.09],
          [u + 0.09, v - 0.09],
          [u + 0.09, v + 0.09],
          [u - 0.09, v + 0.09]
        ],
        0.026,
        GREYS[seed % 6]!
      )
    s.look()
    return
  }
  for (const {u, v, seed} of cells(t, half, 0.1, 0.1, true, 0.022)) {
    // Kamień to czapeczka z pięciu ścianek, każdy inaczej obrócony i inaczej wbity
    const turn = 0.6 + ((seed & 15) / 15) * 0.5
    const r = 0.054 + ((seed >>> 4) & 7) * 0.0016
    const [cu, cv] = [u + (((seed >>> 8) & 15) / 15 - 0.5) * 0.014, v + (((seed >>> 12) & 15) / 15 - 0.5) * 0.014]
    const color = GREYS[(seed >>> 16) % 6]!
    const top = point(t, [cu, cv], 0.04 + ((seed >>> 20) & 7) * 0.0016)
    const ring = [0, 1, 2, 3, 4].map(i => {
      const a = turn + (i / 5) * Math.PI * 2
      return point(t, [cu + Math.cos(a) * r, cv - Math.sin(a) * r], 0.018)
    })
    for (let i = 0; i < 5; i++) s.tri(ring[i]!, ring[(i + 1) % 5]!, top, color)
  }
  s.look()
}

const szutrowa: Draw = (t, half, high, deck) => {
  const {s} = t
  const seed = hash(t.x, t.y, 24)
  s.look({season: 'zwykly'})
  plate(t, half, 0.019, shade('#bda882', 0.97 + (seed % 5) * 0.015), deck ? 0 : 0.05)
  s.look({season: 'odsniezany'})
  const through = countDirs(t.mask) === 2
  for (const [k, line] of lanes(t).entries()) {
    const knots = cut(line, isBend(t.mask) ? 5 : 2, k ? 0.2 : 0)
    for (const side of [-0.145, 0.145]) strip(s, knots, side - 0.052, side + 0.052, 0.0235, 0.0235, '#d6c6a3')
    if (through) strip(s, knots, -0.03, 0.03, 0.024, 0.024, '#ab9670')
  }
  s.look()
  if (!high) return
  for (let i = 0; i < 16; i++) {
    const h = hash(seed, i, 4)
    const [u, v] = [(h & 255) / 255 - 0.5, ((h >>> 8) & 255) / 255 - 0.5]
    const depth = depthIn(t.mask, half + 0.05, u, v)
    // Koła odrzucają kamyki na boki i na środek
    if (depth < 0.012 || (depth > 0.11 && depth < 0.26)) continue
    const r = 0.013 + ((h >>> 16) & 7) * 0.0025
    const c = ['#e6dcc4', '#a08e6f', '#c9bca2', '#8f8574'][(h >>> 20) & 3]!
    const p = (a: number): Vec => point(t, [u + Math.cos(a + h) * r, v - Math.sin(a + h) * r], 0.02)
    const top = point(t, [u, v], 0.02 + r * 1.3)
    for (const a of [0, 2.1, 4.2]) s.tri(p(a), p(a + 2.1), top, shade(c, 0.94 + a * 0.03))
  }
}

const plyty: Draw = (t, half, high, deck) => {
  const {s} = t
  s.look({season: 'odsniezany'})
  plate(t, half + (deck ? 0 : 0.03), 0.012, '#7b7358')
  const slab = (k0: Knot, k1: Knot, b0: number, b1: number, seed: number): void => {
    const lift = (i: number): number => 0.029 + (((seed >>> (i * 3)) & 7) / 7 - 0.5) * 0.009
    const g = 0.007
    const [a, b] = [beside(k0, b0 + g, lift(0), g), beside(k0, b1 - g, lift(1), g)]
    const [c, d] = [beside(k1, b1 - g, lift(2), -g), beside(k1, b0 + g, lift(3), -g)]
    const color = shade(['#c3beb2', '#b7b2a7', '#cbc6b9', '#bdb5a5'][(seed >>> 12) & 3]!, 0.97 + ((seed >>> 15) & 3) * 0.02)
    if (high && seed % 11 === 3) {
      // Ułamany róg
      const m: Vec = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2]
      const n: Vec = [(d[0] + c[0]) / 2, (d[1] + c[1]) / 2, (d[2] + c[2]) / 2]
      s.tri(a, b, m, color).tri(a, m, n, color).tri(a, n, d, color)
    } else s.quad(a, b, c, d, color)
    const drop = ([x, y, z]: Vec): Vec => [x, y - 0.02, z]
    if (b0 < -0.2) s.quad(drop(d), drop(a), a, d, shade(color, 0.8))
    if (b1 > 0.2) s.quad(drop(b), drop(c), c, b, shade(color, 0.8))
    if (!high) return
    // Uszy, za które dźwig je tu przyniósł
    const eye = (k: Knot, ahead: number, side: number): void => {
      const e = 0.011
      const at = (x: number, y: number): Vec => beside(k, side + x, 0.0355, ahead + y)
      s.quad(at(-e, -e), at(e, -e), at(e, e), at(-e, e), '#6f6b64')
    }
    const w = (b1 - b0) * 0.28
    for (const m of [b0 + w, b1 - w]) {
      eye(k0, 0.07, m)
      eye(k1, -0.07, m)
    }
  }
  for (const [k, line] of lanes(t).entries()) {
    const l = lengthOf(line)
    const from = k ? half : 0
    const n = k ? 1 : isBend(t.mask) ? 3 : Math.max(1, Math.round(l * 2))
    for (let i = 0; i < n; i++) {
      const [k0, k1] = [knotAt(line, from + ((l - from) * i) / n), knotAt(line, from + ((l - from) * (i + 1)) / n)]
      for (const m of [-1, 1]) slab(k0, k1, m < 0 ? -half : 0, m < 0 ? 0 : half, hash(t.x * 4 + i, t.y * 4 + k, m + 40))
    }
  }
  s.look()
  if (!high || deck) return
  for (const line of lanes(t).slice(0, 1)) {
    const k = knotAt(line, 0)
    for (const side of [-0.17, 0.02, 0.2]) {
      const h = hash(near(k.x + side), near(k.z), 9)
      if (h % 3) continue
      const [x, , z] = beside(k, side, 0, 0.01)
      tuft(t, x - t.x - 0.5, z - t.y - 0.5, 0.02, 0.045, h & 31)
    }
  }
}

const bale: Draw = (t, half, high, deck) => {
  const {s} = t
  s.look({season: 'zwykly'})
  if (countDirs(t.mask) !== 1 || deck) plate(t, deck ? half : half - 0.03, 0.01, '#5b4a33', deck ? 0 : 0.05)
  s.look({season: 'odsniezany'})
  const woods = ['#a67d50', '#95704a', '#b48b5c', '#8a6846'] as const
  for (const [i, line] of lanes(t).entries()) {
    // Ślepy koniec ma parę bali na zawrócenie
    const from = i ? half - 0.04 : countDirs(t.mask) === 1 ? -0.2 : 0
    const l = lengthOf(line)
    const n = Math.max(1, Math.round((l - from) / (high ? 0.0835 : 0.167)))
    const w = ((l - from) / n) * 0.47
    for (let j = 0; j < n; j++) {
      const k = knotAt(line, from + ((j + 0.5) * (l - from)) / n)
      const h = hash(near(k.x), near(k.z), 13)
      const color = shade(woods[h & 3]!, 0.94 + ((h >>> 2) & 7) * 0.018)
      // Na moście bale przycięto równo z deskami
      const [a, b] = deck ? [-half, half] : [-half + ((h >>> 5) & 7) * 0.006 - 0.02, half - ((h >>> 8) & 7) * 0.006 + 0.02]
      const up = 0.03 + ((h >>> 11) & 3) * 0.0022
      const p = (side: number, y: number, ahead: number): Vec => beside(k, side, y, ahead)
      s.quad(p(a, up, -w * 0.45), p(b, up, -w * 0.45), p(b, up, w * 0.45), p(a, up, w * 0.45), color)
      s.quad(p(a, 0.008, -w), p(b, 0.008, -w), p(b, up, -w * 0.45), p(a, up, -w * 0.45), shade(color, 0.82))
      s.quad(p(a, up, w * 0.45), p(b, up, w * 0.45), p(b, 0.008, w), p(a, 0.008, w), shade(color, 0.88))
      if (!high) continue
      s.quad(p(b, 0.006, -w), p(b, 0.006, w), p(b, up, w * 0.45), p(b, up, -w * 0.45), '#d9b98a')
      s.quad(p(a, 0.006, w), p(a, 0.006, -w), p(a, up, -w * 0.45), p(a, up, w * 0.45), '#d9b98a')
    }
  }
  s.look()
}

/** Niski krawężnik po obu stronach; w mieście robi to chodnik */
export function edging(t: Field, half: number, color: string): void {
  if (countDirs(t.mask) !== 2) return
  for (const line of lanes(t)) {
    const knots = cut(line, isBend(t.mask) ? 5 : Math.max(1, line.length - 1))
    for (const m of [-1, 1]) {
      const [p, q] = m < 0 ? [-half - 0.045, -half] : [half, half + 0.045]
      strip(t.s, knots, p, q, 0.045, 0.045, color)
      strip(t.s, knots, m < 0 ? p - 0.004 : q, m < 0 ? p : q + 0.004, m < 0 ? 0 : 0.045, m < 0 ? 0.045 : 0, shade(color, 0.8))
    }
  }
}

const kostka: Draw = (t, half, high) => {
  const {s} = t
  s.look({season: 'odsniezany'})
  plate(t, half, 0.027, '#a8543f')
  const tones = ['#bd6a50', '#9a4a38', '#c97a5e', '#b05f49', '#8f4636'] as const
  const [w, h] = high ? [0.125, 0.0625] : [0.25, 0.125]
  // Jodełka: co druga cegiełka stoi w poprzek
  for (const {u, v, seed} of cells(t, half, w, h, true, h * 0.45)) {
    if (seed % 8 < 3) continue
    const [a, b] = [w / 2 - 0.004, h / 2 - 0.004]
    flat(
      t,
      [
        [u - a, v - b],
        [u + a, v - b],
        [u + a, v + b],
        [u - a, v + b]
      ],
      0.03,
      tones[(seed >>> 4) % 5]!
    )
  }
  s.look()
}

const trylinka: Draw = (t, half, high) => {
  const {s} = t
  s.look({season: 'odsniezany'})
  plate(t, half, 0.02, '#6d675f')
  const [w, h] = high ? [0.2, 1 / 6] : [0.25, 0.25]
  for (const {u, v, seed} of cells(t, half, w, h, true, -0.02)) {
    const lift = (i: number): number => 0.029 + (((seed >>> i) & 7) / 7 - 0.5) * 0.007
    const color = shade(['#aaa59c', '#9d988f', '#b6b1a6', '#a39a8c'][(seed >>> 12) & 3]!, 0.97 + ((seed >>> 15) & 3) * 0.02)
    const ring = Array.from({length: 6}, (_, i): Vec => {
      const a = Math.PI / 6 + (i / 6) * Math.PI * 2
      const [p, q] = [u + Math.cos(a) * w * 0.545, v - Math.sin(a) * h * 0.63]
      // Płyta przy krawędzi jest docięta, a nie wystaje w trawę
      const over = Math.min(0, depthIn(t.mask, half + 0.01, p, q))
      return point(t, over ? [p + ((u - p) * -over) / (w * 0.55), q + ((v - q) * -over) / (h * 0.63)] : [p, q], lift(i))
    })
    for (let i = 2; i < 6; i++) s.tri(ring[0]!, ring[i - 1]!, ring[i]!, color)
  }
  s.look()
}

const PAINT = '#f6f3ea'
const PAINT_UP = ASPHALT + 0.005

export function dashes(t: Field, side: number, w: number, solid: boolean): void {
  if (countDirs(t.mask) !== 2) return
  for (const line of lanes(t)) {
    const l = lengthOf(line)
    if (solid) strip(t.s, cut(line, isBend(t.mask) ? 6 : Math.max(1, line.length - 1)), side - w, side + w, PAINT_UP, PAINT_UP, PAINT)
    else {
      const n = Math.max(1, Math.round(l * 2))
      for (let i = 0; i < n; i++)
        strip(t.s, cut(line, 1, (l * (i + 0.24)) / n, (l * (i + 0.76)) / n), side - w, side + w, PAINT_UP, PAINT_UP, PAINT)
    }
  }
}

const VERGE = '#a3957c'

const asfalt: Draw = (t, half, _high, deck) => {
  t.s.look({season: 'odsniezany'})
  if (!deck) plate(t, half + 0.09, 0.018, VERGE)
  plate(t, half, ASPHALT, shade('#646671', 0.97 + (hash(t.x, t.y, 23) % 5) * 0.015))
  for (const m of [-1, 1]) dashes(t, m * (half - 0.025), 0.007, true)
  t.s.look()
}

/** Bariera energochłonna po jednej stronie */
function guard(t: Field, line: readonly Knot[], side: number): void {
  const {s} = t
  const knots = cut(line, isBend(t.mask) ? 5 : Math.max(1, line.length - 1))
  s.look({season: 'czysty', gloss: 0.5})
  const m = Math.sign(side)
  const [near, far] = [side - m * 0.012, side + m * 0.012]
  const rail: P2[] = [
    [near, 0.075],
    [near - m * 0.008, 0.1],
    [near, 0.125],
    [far, 0.125],
    [far, 0.075]
  ]
  const ring = m > 0 ? rail : rail.toReversed()
  for (let i = 1; i < knots.length; i++)
    for (let f = 1; f < ring.length; f++) {
      const [p, q] = [knots[i - 1]!, knots[i]!]
      s.quad(
        beside(p, ring[f - 1]![0], ring[f - 1]![1]),
        beside(p, ring[f]![0], ring[f]![1]),
        beside(q, ring[f]![0], ring[f]![1]),
        beside(q, ring[f - 1]![0], ring[f - 1]![1]),
        f % 2 ? '#c3cad2' : '#aab3bd'
      )
    }
  const l = lengthOf(line)
  for (const at of [0.25, 0.75]) {
    const [x, y, z] = beside(knotAt(line, l * at), side + m * 0.018, 0)
    s.box(x, y, z, 0.022, 0.12, 0.022, '#8d97a5')
  }
  s.look()
}

/** Boki szerokiej drogi: na przelocie oba, na skrzyżowaniu tylko tam, gdzie nie ma ramienia */
function* sides(t: Field, off: number): Generator<{line: Knot[]; side: number}> {
  if (countDirs(t.mask) === 2) {
    const otwarta = (k: Knot, side: number): boolean => t.otwarte?.some(d => (k.nx * DX[d] + k.nz * DY[d]) * side > 0.5 * off) === true
    for (const line of lanes(t)) for (const side of [-off, off]) if (!otwarta(line[0]!, side)) yield {line, side}
    return
  }
  const main = naprzeciw(t.mask)
  if (countDirs(t.mask) !== 3 || main === undefined) return
  const d = opposite(dirsOf(t.mask).find(k => k !== main && k !== opposite(main))!)
  const [a, b] = [((d + 2) % 8) as Dir, ((d + 6) % 8) as Dir]
  const line = centreLine(t.x, t.y, a, b, levels(t))
  const k = line[0]!
  yield {line, side: Math.sign(k.nx * DX[d] + k.nz * DY[d]) * off}
}

const ekspresowka: Draw = (t, half, _high, deck) => {
  t.s.look({season: 'odsniezany'})
  if (!deck) plate(t, 0.485, 0.018, '#b5a98f')
  plate(t, half, ASPHALT, shade('#555863', 0.98 + (hash(t.x, t.y, 23) % 3) * 0.015))
  for (const m of [-1, 1]) dashes(t, m * (half - 0.045), 0.01, true)
  dashes(t, 0, 0.009, false)
  t.s.look()
  if (!deck) for (const {line, side} of sides(t, 0.44)) guard(t, line, side)
}

/** Betonowy rozdzielacz pasów */
function median(t: Field, line: readonly Knot[], from = 0): void {
  const knots = cut(line, isBend(t.mask) ? 5 : Math.max(1, line.length - 1), from)
  const ring: P2[] = [
    [-0.034, ASPHALT],
    [-0.013, 0.07],
    [-0.011, 0.115],
    [0.011, 0.115],
    [0.013, 0.07],
    [0.034, ASPHALT]
  ]
  for (let i = 1; i < knots.length; i++)
    for (let f = 1; f < ring.length; f++) {
      const [p, q] = [knots[i - 1]!, knots[i]!]
      t.s.quad(
        beside(p, ring[f - 1]![0], ring[f - 1]![1]),
        beside(p, ring[f]![0], ring[f]![1]),
        beside(q, ring[f]![0], ring[f]![1]),
        beside(q, ring[f - 1]![0], ring[f - 1]![1]),
        f === 3 ? '#dcd8cd' : f % 2 ? '#c4bfb4' : '#cec9be'
      )
    }
}

/** Ekran akustyczny albo siatka: ekran osłania domy, a siatka krowy */
function screen(t: Field, line: readonly Knot[], side: number, quiet: boolean): void {
  const {s} = t
  const l = lengthOf(line)
  const m = Math.sign(side)
  if (!quiet) {
    s.look({season: 'czysty'})
    const knots = cut(line, isBend(t.mask) ? 4 : 1)
    for (const up of [0.09, 0.15, 0.21]) strip(s, knots, side - 0.004, side + 0.004, up, up + 0.004, '#93a08c')
    for (const at of [0.25, 0.75]) {
      const [x, y, z] = beside(knotAt(line, l * at), side, 0)
      s.box(x, y, z, 0.018, 0.23, 0.018, '#6f7d70')
    }
    // Same druty z daleka znikają, a siatka ma być widoczna
    for (let i = 1; i < knots.length; i++)
      for (const flip of [false, true]) {
        const [p, q] = [knots[i - 1]!, knots[i]!]
        const [a, b] = flip ? [q, p] : [p, q]
        s.quad(beside(a, side, 0.03), beside(b, side, 0.03), beside(b, side, 0.05), beside(a, side, 0.05), '#7f8b7c')
      }
    s.look()
    return
  }
  const n = isBend(t.mask) ? 4 : 2
  const knots = cut(line, n)
  const panels = ['#5f8f78', '#7aa58c', '#4f7f8f', '#88b3a0'] as const
  for (let i = 1; i <= n; i++) {
    const [p, q] = [knots[i - 1]!, knots[i]!]
    const h = hash(near(p.x + q.x), near(p.z + q.z), 17)
    for (const dir of [-1, 1]) {
      const z = side + dir * 0.012
      const [a, b] = dir > 0 ? [p, q] : [q, p]
      const wall = (lo: number, hi: number, c: string): void =>
        void s.quad(beside(a, z, lo), beside(b, z, lo), beside(b, z, hi), beside(a, z, hi), c)
      s.look({season: 'czysty'})
      wall(0, 0.13, '#b9b4a8')
      wall(0.13, 0.31, dir * m < 0 ? panels[h & 3]! : shade(panels[h & 3]!, 0.86))
      s.look({season: 'czysty', gloss: 0.85})
      wall(0.31, 0.45, '#a9d0d6')
      s.look()
    }
    strip(s, [p, q], side - 0.014, side + 0.014, 0.45, 0.45, '#d5d1c6')
    const [x, y, z] = beside(p, side, 0)
    s.box(x, y, z, 0.034, 0.48, 0.034, '#8d97a5')
  }
}

const autostrada: Draw = (t, half, _high, deck) => {
  t.s.look({season: 'odsniezany'})
  if (!deck) plate(t, 0.498, 0.018, '#b5a98f')
  plate(t, half, ASPHALT, shade('#4b4e59', 0.99 + (hash(t.x, t.y, 23) % 3) * 0.012))
  for (const m of [-1, 1]) {
    dashes(t, m * (half - 0.03), 0.011, true)
    if (!deck) dashes(t, m * 0.225, 0.007, false)
  }
  t.s.look()
  if (deck) return
  if (countDirs(t.mask) === 2) for (const line of lanes(t)) median(t, line)
  for (const {line, side} of sides(t, 0.472)) screen(t, line, side, hash((t.x + 3) >> 3, (t.y + 3) >> 3, 5) % 5 < 2)
}

interface Look {
  /** Pół jezdni poza miastem */
  half: number
  /** To samo razem z poboczem, obrzeżem i barierą; bez niego droga kończy się na jezdni */
  skraj?: number
  draw: Draw
  /** Kolor drogi pod szynami przejazdu */
  tone: string
  /** Bez niczego, co udaje twardą krawędź */
  soft?: boolean
}

const LOOKS: Readonly<Record<string, Look>> = {
  polna: {half: 0.27, draw: polna, tone: '#9d7f55', soft: true},
  kamienna: {half: 0.29, draw: kamienna, tone: '#827a72'},
  szutrowa: {half: 0.29, draw: szutrowa, tone: '#bda882', soft: true},
  plyty: {half: 0.29, skraj: 0.32, draw: plyty, tone: '#a8a398'},
  asfalt: {half: 0.27, skraj: 0.36, draw: asfalt, tone: '#5b5d68'},
  ekspresowka: {half: 0.37, skraj: 0.485, draw: ekspresowka, tone: '#555863'},
  autostrada: {half: 0.435, skraj: 0.498, draw: autostrada, tone: '#4b4e59'},
  bale: {half: 0.28, draw: bale, tone: '#7d6040', soft: true},
  kostka: {
    half: 0.28,
    skraj: 0.325,
    tone: '#a8543f',
    draw: (t, half, high, deck) => {
      kostka(t, half, high, deck)
      if (!deck) edging(t, half, '#cfc8ba')
    }
  },
  trylinka: {
    half: 0.28,
    skraj: 0.325,
    tone: '#8d877e',
    draw: (t, half, high, deck) => {
      trylinka(t, half, high, deck)
      if (!deck) edging(t, half, '#bdb7ab')
    }
  }
}

export const lookOf = (kind: number): Pick<Look, 'half' | 'skraj' | 'tone' | 'soft'> => {
  const {key, foot} = roadType(kind)
  return foot ? walkLook(key) : LOOKS[key]!
}

/** Droga na polu poza miastem albo na moście */
export function pave(t: Field, type: RoadType, o: {high: boolean; deck?: boolean; around?: Around}): void {
  t.hem = hemOf(t.rise, o.deck === true)
  if (type.foot) return paveWalk(t, type, o.high, o.deck === true, o.around ?? {})
  const look = LOOKS[type.key]!
  const half = o.deck ? HALF : look.half
  look.draw(t, half, o.high, o.deck === true)
}

/**
 * Łączy gotowy rysunek pola z tym, co leży za jego krawędziami. `od` to liczba wierzchołków sprzed rysowania, a `half`
 * i `skraj` to wymiary, w jakich pole się narysowało.
 */
export function scal(t: Field, od: number, half: number, skraj: number, styki: Styki, high: boolean): void {
  for (const d of dirsOf(t.mask)) {
    const q = styki[d]
    if (!q?.tu || !q.tam) continue
    const o = ramie(d) + (q.dalej ?? 0)
    const seed = hash(t.x * 2 + DX[d], t.y * 2 + DY[d], d >> 2)
    wejdzNa(t.s, (m, e, up) => point(t, sideAt(d, m, o - e), up), -half, half, q.tu, q.tam, seed, high)
  }
  dociagnij(t.s, od, t.x, t.y, half, skraj, styki, (u, v) => heightAt(t, u, v))
}

const pictures = new Map<number, Shape>()
const FLAT_RISE = [0, 0, 0, 0, 0, 0, 0, 0] as const

/** Kawałek drogi na trawie, do obrazka w panelu i do arkusza: prosta wzdłuż osi X */
export function roadPicture(kind: number, long = 2): Shape {
  const key = kind * 16 + long
  const known = pictures.get(key)
  if (known) return known
  const s = new Shape()
  s.as({season: 'trawa'}, q => q.box(0, -0.12, 0, long, 0.12, 1.16, '#8fbd4c', {top: '#97c552'}))
  const road = new Shape()
  for (let i = 0; i < long; i++) {
    const t: Field = {s: road, x: i + 3, y: 5, mask: 0b01000100, level: 0, rise: FLAT_RISE}
    pave(t, roadType(kind), {high: true})
    if (roadType(kind).key === 'asfalt') dashes(t, 0, 0.011, false)
  }
  s.add(road, -3 - long / 2, 0, -5.5)
  pictures.set(key, s)
  return s
}

/** Sama jezdnia między krawężnikami miejskiej ulicy */
export function lay(t: Field, type: RoadType, high: boolean): void {
  if (type.key === 'kostka') kostka(t, HALF, high, false)
  else if (type.key === 'trylinka') trylinka(t, HALF, high, false)
  else plate(t, HALF, ASPHALT, shade('#696d7a', 0.97 + (hash(t.x, t.y, 23) % 5) * 0.015))
}
