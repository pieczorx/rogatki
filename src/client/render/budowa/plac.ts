import {type BuildingType, naWodzie} from '../../../shared/catalog/buildings.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {clamp, type Dir, DX, DY} from '../../../shared/geo.ts'
import type {Cell} from '../../../shared/obrys.ts'
import {hash} from '../../../shared/random.ts'
import {FLOOR} from '../../../shared/skala.ts'
import {autoModelMid} from '../auta/index.ts'
import {rgb} from '../kit.ts'
import {type Bryla, ciemno, jakJest, type Obrys, type Pas, przekroj, surowe, warstwa, wnetrze} from './przekroj.ts'
import {CZYSTE, type Siatka} from './siatka.ts'
import {kopiec, lampa, stos} from './sprzet.ts'

// Jeden plac budowy na danym etapie: ziemia, fundament, ucięte mury ze stropem, rusztowanie i płot.
// Wszystko liczy się od środka działki, a zero wysokości to poziom podłogi.

export interface Dzialka {
  type: BuildingType
  pola: readonly Cell[]
  nowy: Bryla
  /** Przebudowa: budynek, który stoi tu dotąd i znika od dołu */
  stary: Bryla | null
  /** Grunt względem podłogi; na stoku ujemny */
  grunt: (x: number, z: number) => number
  /** Najniższy grunt pod ścianami */
  low: number
  /** Czy na polu obok jest miejsce na płot */
  wolne: (x: number, y: number) => boolean
  brama: Dir
  seed: number
  /** Co leży na placu */
  towary: readonly Goods[]
}

export type Faza = 'wykop' | 'fundament' | 'mury' | 'dach' | 'porzadki' | 'gotowe'
export interface Stopien {
  /** Rośnie z każdą zmianą wyglądu */
  nr: number
  faza: Faza
  /** Dokąd sięgają mury */
  h: number
}

const [WYKOP, FUNDAMENT, DACH, PORZADKI] = [0.09, 0.18, 0.88, 0.96]
/** Mury rosną po pół piętra, ale wieżowiec nie sto razy */
const krokow = (top: number): number => clamp(Math.round(top / (FLOOR / 2)), 4, 26)

export function stopienOf(postep: number, top: number, przebudowa: boolean): Stopien {
  if (postep >= 1) return {nr: 1002, faza: 'gotowe', h: top}
  if (postep >= PORZADKI) return {nr: 1001, faza: 'porzadki', h: top}
  if (postep >= DACH) return {nr: 1000, faza: 'dach', h: top}
  // Przy przebudowie nie ma czego kopać: najpierw staje rusztowanie
  if (postep < FUNDAMENT) {
    if (przebudowa) return {nr: 2, faza: 'mury', h: 0}
    return postep < WYKOP ? {nr: 0, faza: 'wykop', h: 0} : {nr: 1, faza: 'fundament', h: 0}
  }
  const n = krokow(top)
  const i = Math.min(n - 1, Math.floor(((postep - FUNDAMENT) / (DACH - FUNDAMENT)) * n)) + 1
  return {nr: 2 + i, faza: 'mury', h: (top * i) / n}
}

/** Miejsce, w którym ktoś pracuje, i dokąd wtedy patrzy */
export interface Miejsce {
  x: number
  y: number
  z: number
  ku: number
}
export interface Zuraw {
  x: number
  z: number
  /** Wysokość masztu */
  h: number
  /** Długość ramienia */
  ramie: number
}
export interface Plac {
  /** Po dwa miejsca na osobę, między którymi chodzi */
  ekipa: [Miejsce, Miejsce][]
  zuraw: Zuraw | null
  lampy: {x: number; y: number; z: number}[]
  /** Gdzie się teraz kurzy */
  y: number
}

const ZIEMIA = '#8d6d4a'
const BETON = '#b9b4a8'
const DESKA = '#d8a558'
const RURA = '#93a5b4'

/** Z czego są gołe ściany: chata z desek, dom z cegły, a wielkie rzeczy z betonu */
export const golyMur = (type: BuildingType): readonly [number, number, number] =>
  rgb(type.group === 'wiezowiec' || type.materials?.stal ? '#b7b2a6' : type.materials?.cegly ? '#bd6a45' : '#cf9f63')

const LUDZI = [2, 3, 4, 6, 7]

export function postaw(d: Dzialka, s: Stopien, out: Siatka): Plac {
  const {type, nowy, stary} = d
  const {size} = type
  const half = size / 2
  const {faza, h} = s
  const top = Math.max(nowy.top, stary?.top ?? 0)
  const plac: Plac = {ekipa: [], zuraw: null, lampy: [], y: h}
  if (faza !== 'gotowe' || d.low < -0.03) podloze(d, s, out)

  const mur = golyMur(type)
  const goly = faza === 'mury' ? Math.max(0, h - FLOOR) : top
  if (faza === 'gotowe') warstwa(nowy, 0, 99, out, ciemno, 'wszystko')
  else if (h > 0) {
    warstwa(nowy, 0, Math.min(goly, h), out, ciemno)
    if (goly < h) warstwa(nowy, goly, h, out, surowe(mur))
    if (faza === 'porzadki') warstwa(nowy, 0, 99, out, jakJest, 'ogrod')
  }
  if (stary && faza === 'mury') warstwa(stary, h, 99, out, jakJest, h > 0 ? 'mury' : 'wszystko')
  if (faza === 'gotowe') return plac

  const uciete = faza === 'mury' && h > 0 && h < nowy.top - 0.01 && !stary
  const pasy = uciete ? wnetrze(przekroj(nowy, h - 0.004), size > 4 ? size * 0.006 : undefined) : []
  const strop = type.materials ? BETON : DESKA
  for (const p of pasy)
    out.plyta(
      [
        [p.l1, h, p.z1],
        [p.r1, h, p.z1],
        [p.r0, h, p.z0],
        [p.l0, h, p.z0]
      ],
      [0, 1, 0],
      strop,
      CZYSTE
    )

  const poziomy = faza === 'mury' || faza === 'dach' ? rusztowanie(d, nowy, stary, h, out) : []
  plot(d, out)
  if (faza !== 'porzadki') sprzet(d, s, pasy, out)
  // Lampy stoją w rogach, po przekątnej, tak żeby żadna ściana nie została w cieniu
  for (const m of [-1, 1]) {
    const [x, z] = [m * (half - 0.06), -m * (half - 0.06)]
    const y = d.grunt(x, z)
    out.dodaj(lampa(), x, y, z, Math.atan2(-x, -z))
    plac.lampy.push({x, y: y + 0.6, z})
  }
  const ile = LUDZI[size - 1] ?? 7
  for (let i = 0; i < ile; i++) plac.ekipa.push(robota(d, s, pasy, poziomy, i))
  if ((top > 3.2 || size > 2) && faza !== 'wykop' && faza !== 'porzadki') {
    // W rogu od podwórka, żeby nie zasłaniał frontu
    const [dx, dy] = [DX[d.brama], DY[d.brama]]
    const bok = d.seed % 2 ? 1 : -1
    const r = half - 0.13
    plac.zuraw = {x: dx ? -dx * r : bok * r, z: dy ? -dy * r : bok * r, h: top + 0.7 + size * 0.12, ramie: 0.9 + size * 0.55}
  }
  return plac
}

/** Ziemia, a potem płyta fundamentu; na stoku budynek stoi na podmurówce równej z najwyższym rogiem */
function podloze(d: Dzialka, {faza}: Stopien, out: Siatka): void {
  if (naWodzie(d.type)) return
  const half = d.type.size / 2
  const wykop = faza === 'wykop'
  for (const q of d.pola) {
    if (!q.solid) continue
    const [x, z] = [q.x + 0.5 - half, q.y + 0.5 - half]
    if (d.low < -0.03) out.klocek(x, d.low - 0.08, z, 0.995, 0.082 - d.low, 0.995, '#a39c90')
    if (faza === 'gotowe' || faza === 'porzadki' || d.stary) continue
    const rog = (u: number, v: number): [number, number, number] => [x + u / 2, 0.014, z + v / 2]
    out.plyta([rog(-1, 1), rog(1, 1), rog(1, -1), rog(-1, -1)], [0, 1, 0], ZIEMIA)
    if (wykop) continue
    // Płyta jest jedna na cały budynek i tylko od brzegu działki trzyma się o krok
    const luz = (dx: number, dy: number): number => (d.pola.some(o => o.solid && o.x === q.x + dx && o.y === q.y + dy) ? 0 : 0.035)
    const [l, r, g, w] = [luz(-1, 0), luz(1, 0), luz(0, -1), luz(0, 1)]
    out.klocek(x + (l - r) / 2, 0.012, z + (g - w) / 2, 1 - l - r, 0.035, 1 - g - w, BETON)
  }
  if (!wykop) return
  // Paliki i sznurek: tu staną ściany
  const r = half - 0.16
  const rogi = [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r]
  ] as const
  for (const [i, [x, z]] of rogi.entries()) {
    out.klocek(x, 0, z, 0.03, 0.2, 0.03, DESKA)
    out.klocek(x, 0.17, z, 0.032, 0.03, 0.032, '#d23a2c')
    const [nx, nz] = rogi[(i + 1) % 4]!
    out.listwa([x, 0.15, z], [nx, 0.15, nz], 0.006, '#f7f3e4')
  }
}

/** Płot z biało-czerwoną poprzeczką po granicy placu, z przerwą na bramę */
function plot(d: Dzialka, out: Siatka): void {
  const half = d.type.size / 2
  const pole = new Set(d.pola.filter(q => q.solid).map(q => `${q.x},${q.y}`))
  const srodek = Math.floor(d.type.size / 2)
  const G = 0.06
  for (const q of d.pola) {
    if (!q.solid) continue
    for (const k of [0, 2, 4, 6] as const) {
      const [dx, dy] = [DX[k], DY[k]]
      if (pole.has(`${q.x + dx},${q.y + dy}`) || !d.wolne(q.x + dx, q.y + dy)) continue
      const brama = k === d.brama && (dx ? q.y : q.x) === srodek
      const [cx, cz] = [q.x + 0.5 - half + dx * (0.5 + G), q.y + 0.5 - half + dy * (0.5 + G)]
      // Wzdłuż boku od -0.5 do 0.5; przy bramie zostają same końce
      const at = (u: number, y: number): [number, number, number] => {
        const [x, z] = [cx + (dx ? 0 : u), cz + (dy ? 0 : u)]
        return [x, d.grunt(x, z) + y, z]
      }
      const odcinki = brama
        ? ([
            [-0.56, -0.28],
            [0.28, 0.56]
          ] as const)
        : ([
            [-0.56, 0],
            [0, 0.56]
          ] as const)
      for (const [a, b] of odcinki) {
        for (const u of [a + 0.02, b - 0.02]) {
          const [x, y, z] = at(u, 0)
          out.klocek(x, y - 0.03, z, 0.026, 0.27, 0.026, '#a9804c')
        }
        const m = (a + b) / 2
        out.listwa(at(a, 0.19), at(m, 0.19), 0.018, '#d9362b')
        out.listwa(at(m, 0.19), at(b, 0.19), 0.018, '#f7f3e8')
        out.listwa(at(a, 0.09), at(b, 0.09), 0.012, DESKA)
      }
    }
  }
}

interface Poziom {
  y: number
  o: Obrys
}

/** Ściany na tej wysokości, bez płotków, słupków i gałęzi: liczą się tylko dłuższe kawałki */
function obrys(b: Bryla | null, y: number): Obrys | null {
  if (!b) return null
  const o = {x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity}
  for (const c of przekroj(b, y)) {
    if (Math.hypot(c.x1 - c.x0, c.z1 - c.z0) < 0.1) continue
    o.x0 = Math.min(o.x0, c.x0, c.x1)
    o.x1 = Math.max(o.x1, c.x0, c.x1)
    o.z0 = Math.min(o.z0, c.z0, c.z1)
    o.z1 = Math.max(o.z1, c.z0, c.z1)
  }
  return o.x1 > o.x0 && o.z1 > o.z0 ? o : null
}
const suma = (a: Obrys | null, b: Obrys | null): Obrys | null =>
  a && b ? {x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1)} : (a ?? b)

/** Tyle pięter rusztowania widać naraz: przy wieżowcu idzie w górę razem z murami */
const PIETER = 4
const POMOST = 0.1

/** Rusztowanie po obrysie ścian, na każdym piętrze osobno, więc trzyma się też wieży, która się zwęża */
function rusztowanie(d: Dzialka, nowy: Bryla, stary: Bryla | null, h: number, out: Siatka): Poziom[] {
  const lim = d.type.size / 2 + 0.05
  // Stary dom trzeba obstawić od razu, a nowy dopiero, gdy ma ściany
  const szczyt = Math.max(h, stary?.top ?? 0)
  // Ostatni pomost jest trochę niżej niż szczyt murów, bo z niego się muruje, a nie lata nad chatą
  const n = Math.max(1, Math.ceil((szczyt - 0.3) / FLOOR))
  const poziomy: Poziom[] = []
  let dol: Obrys | null = null
  for (let i = Math.max(0, n - (stary ? 6 : PIETER)); i < n; i++) {
    const y = i * FLOOR
    const at = Math.max(0.3, y + FLOOR * 0.45)
    const sciany: Obrys | null = suma(obrys(nowy, Math.min(at, nowy.top * 0.9)), obrys(stary, Math.min(at, (stary?.top ?? 0) * 0.9))) ?? dol
    if (!sciany) continue
    dol = sciany
    const o: Obrys = {
      x0: Math.max(-lim, sciany.x0 - POMOST - 0.02),
      x1: Math.min(lim, sciany.x1 + POMOST + 0.02),
      z0: Math.max(-lim, sciany.z0 - POMOST - 0.02),
      z1: Math.min(lim, sciany.z1 + POMOST + 0.02)
    }
    const ziemia = i === 0
    const ostatnie = i === n - 1
    const wys = ostatnie ? FLOOR + 0.16 : FLOOR
    for (const [bok, a, b, stale, znak] of [
      ['x', o.x0, o.x1, o.z0, 1],
      ['x', o.x0, o.x1, o.z1, -1],
      ['z', o.z0, o.z1, o.x0, 1],
      ['z', o.z0, o.z1, o.x1, -1]
    ] as const) {
      const p = (u: number, v: number): [number, number] => (bok === 'x' ? [u, stale + znak * v] : [stale + znak * v, u])
      const slupow = Math.max(1, Math.round((b - a) / 0.5))
      for (let k = bok === 'x' ? 0 : 1; k <= slupow - (bok === 'x' ? 0 : 1); k++) {
        const [x, z] = p(a + ((b - a) * k) / slupow, 0)
        const stopa = ziemia ? Math.min(0, d.grunt(x, z)) : 0
        out.klocek(x, y + stopa, z, 0.017, wys - stopa, 0.017, RURA)
      }
      const [mx, mz] = p((a + b) / 2, 0)
      const dl = b - a
      const pozioma = (wysokosc: number, gr: number): void =>
        out.klocek(mx, wysokosc, mz, bok === 'x' ? dl : gr, gr, bok === 'x' ? gr : dl, RURA)
      if (ostatnie) pozioma(y + FLOOR + 0.13, 0.013)
      // Pomost leży na górze poziomu i z niego murarz sięga ściany wyżej
      const [px, pz] = p((a + b) / 2, POMOST / 2)
      out.klocek(px, y + FLOOR - 0.018, pz, bok === 'x' ? dl : POMOST, 0.018, bok === 'x' ? POMOST : dl, DESKA, {spod: true})
      // Zastrzał raz w jedną, raz w drugą stronę
      const [u0, u1] = i % 2 ? [a, b] : [b, a]
      const [ax, az] = p(u0, 0)
      const [bx, bz] = p(u0 + clamp(u1 - u0, -0.9, 0.9), 0)
      out.listwa([ax, y + 0.02, az], [bx, y + FLOOR - 0.02, bz], 0.007, '#7f91a1')
    }
    poziomy.push({y: y + FLOOR, o})
  }
  return poziomy
}

const najszerszy = (pasy: readonly Pas[]): Pas | null => {
  let best: Pas | null = null
  let most = 0.05
  for (const p of pasy) {
    const area = (Math.min(p.r0, p.r1) - Math.max(p.l0, p.l1)) * (p.z1 - p.z0)
    if (area > most) [best, most] = [p, area]
  }
  return best
}

/** Materiały, kopiec z wykopu i maszyny, dopóki jest dla nich miejsce */
function sprzet(d: Dzialka, {faza, h}: Stopien, pasy: readonly Pas[], out: Siatka): void {
  const half = d.type.size / 2
  const {size} = d.type
  if (d.stary || naWodzie(d.type)) return
  if (faza === 'wykop' || faza === 'fundament') {
    const y = faza === 'wykop' ? 0.014 : 0.047
    if (faza === 'wykop') out.dodaj(kopiec(), -half + 0.3, 0.01, half - 0.32, d.seed % 6, size > 1 ? 1.35 : 0.8)
    if (size > 1) out.dodaj(autoModelMid(faza === 'wykop' ? 'koparka' : 'betoniarka', '#f2b21d'), 0.1, y, 0, 0.6 + (d.seed % 5))
    for (const [i, goods] of d.towary.slice(0, size > 1 ? 4 : 2).entries())
      out.dodaj(stos(goods), half - 0.28 - (i % 2) * 0.38, y, half - 0.24 - Math.floor(i / 2) * 0.34, 0, size > 1 ? 1.15 : 0.85)
    return
  }
  // Wyżej materiał leży tam, gdzie się go właśnie używa
  const pas = najszerszy(pasy)
  if (!pas || !d.towary.length) return
  const [l, r] = [Math.max(pas.l0, pas.l1), Math.min(pas.r0, pas.r1)]
  const ile = Math.min(d.towary.length, Math.floor((r - l) / 0.42), 3)
  const luz = pas.z1 - pas.z0 - 0.26
  if (luz < -0.02) return
  for (let i = 0; i < ile; i++) out.dodaj(stos(d.towary[i]!), l + 0.22 + i * 0.42, h, pas.z0 + 0.13 + (luz * ((d.seed + i) % 3)) / 2)
}

/** Dwa stanowiska tej osoby: na stropie, na rusztowaniu albo na ziemi, zależnie od tego, co się buduje */
function robota(d: Dzialka, s: Stopien, pasy: readonly Pas[], poziomy: readonly Poziom[], i: number): [Miejsce, Miejsce] {
  const los = (k: number): number => (hash(d.seed, s.nr, i * 7 + k) & 1023) / 1023
  const half = d.type.size / 2
  const pas = najszerszy(pasy)
  if (pas && i % 2) {
    const na = (k: number): Miejsce => {
      const z = pas.z0 + (pas.z1 - pas.z0) * (0.2 + los(k) * 0.6)
      const [l, r] = [Math.max(pas.l0, pas.l1) + 0.09, Math.min(pas.r0, pas.r1) - 0.09]
      return {x: l + Math.max(0, r - l) * los(k + 1), y: s.h, z, ku: los(k + 2) * 6.28}
    }
    return [na(0), na(3)]
  }
  const poziom = poziomy.at(-1 - (i % 4 === 2 && poziomy.length > 1 ? 1 : 0))
  if (poziom && poziom.y > 0.2) {
    const {o, y} = poziom
    // Najczęściej od strony kamery, bo zza budynku i tak nikogo nie widać
    const bok = (hash(d.seed, i, 5) + i) % 3
    const na = (k: number): Miejsce => {
      const u = 0.12 + los(k) * 0.76
      if (bok === 0) return {x: o.x0 + (o.x1 - o.x0) * u, y, z: o.z1 - POMOST / 2, ku: Math.PI}
      const z = o.z0 + (o.z1 - o.z0) * u
      return bok === 1 ? {x: o.x1 - POMOST / 2, y, z, ku: -Math.PI / 2} : {x: o.x0 + POMOST / 2, y, z, ku: Math.PI / 2}
    }
    return [na(0), na(3)]
  }
  if (s.faza === 'porzadki') {
    // Ściany już stoją na całym placu, więc sprząta się wzdłuż płotu od frontu
    const [dx, dy] = [DX[d.brama], DY[d.brama]]
    const na = (k: number): Miejsce => {
      const u = (los(k) - 0.5) * (d.type.size - 0.3)
      const [x, z] = [dx * (half + 0.16) + (dx ? 0 : u), dy * (half + 0.16) + (dy ? 0 : u)]
      return {x, y: d.grunt(x, z), z, ku: Math.atan2(-dx, -dy)}
    }
    return [na(0), na(3)]
  }
  const na = (k: number): Miejsce => {
    const [x, z] = [(los(k) - 0.5) * (d.type.size - 0.3), (los(k + 1) - 0.5) * (d.type.size - 0.3)]
    return {x, y: s.faza === 'wykop' ? 0.014 : 0.047, z, ku: los(k + 2) * 6.28}
  }
  return [na(0), na(3)]
}
