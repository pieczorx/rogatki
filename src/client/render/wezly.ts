import {CHUNK, chunkAt, type Dir, dirsOf, DX, DY, hasDir, opposite, type Point, SIDES} from '../../shared/geo.ts'
import {type RoadType, roadType} from '../../shared/drogi.ts'
import {toMyto} from '../../shared/myto.ts'
import {BOK, czytaj, lagodnie, type Linia, naLinii, PAS} from '../../shared/pasy.ts'
import {hash} from '../../shared/random.ts'
import {
  type Filar,
  nadPolami,
  type PlytaWezla,
  POBOCZE,
  polaWezla,
  PRZESWIT,
  przenies,
  SZEROKO,
  szkicNaMapie,
  typWezla,
  type Wezel,
  wyspaRonda
} from '../../shared/wezly.ts'
import {os, polaWiaduktu, wysokosc} from '../../shared/wiadukty.ts'
import {type ClientChunk, world} from '../world.ts'
import {
  asphalt,
  CURB,
  DALEKO,
  fast,
  type Kartka,
  PAINT,
  PAINT_UP,
  Pedzel,
  plama,
  przekrojNa,
  SLABS,
  STONE,
  VERGE,
  WALK,
  wyloty,
  zwykla
} from './jezdnie.ts'
import type {NaRaty} from './batch.ts'
import {Shape, shade, type Vec} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {cut, type Knot, lengthOf} from './line.ts'
import * as U from './models/miasto/ulica.ts'
import {ASPHALT, dashes, type Field, pave} from './models/nawierzchnie.ts'
import {rysujMyto} from './myta.ts'
import {murawa} from './paleta.ts'

// Rysunek rond, estakad i węzłów. Każdy pas to wstęga o znanej szerokości, a brzeg rysuje się tylko tam, gdzie nie leży
// na innej wstędze na tej samej wysokości. Dzięki temu barierki, linie i krawężniki same schodzą się w ostry nos.

const BETON = '#c3bdb1'
const MUR = '#b5aea1'
const SPOD = '#9b958a'
const GRUBO = 0.05
const DZWIGAR = 0.12
const KOSTKA = '#a9756a'
/** Pół bruku, w którym tramwaj przecina wyspę ronda */
const BRUK = 0.26
/** Na tylu polach od granicy węzła jego brzeg przechodzi w brzeg drogi za nim */
const PRZEJSCIE = 1.4

type Strona = -1 | 1
type Para = readonly [number, number]
const co = (s: Strona): 0 | 1 => (s < 0 ? 0 : 1)

/** Kawałek jezdni prowadzony po jednej linii: łącznica, pas ronda albo cała droga na wprost */
class Wstega {
  readonly l: Linia
  readonly pas: PlytaWezla['pasy'][number] | null
  readonly os: boolean
  readonly #a: Para
  readonly #c: Para
  readonly #tyl: Koncowka | null
  readonly #przod: Koncowka | null

  constructor(l: Linia, pas: Wstega['pas'], a: Para, c: Para, tyl: Koncowka | null, przod: Koncowka | null) {
    this.l = l
    this.pas = pas
    this.os = pas === null
    this.#a = a
    this.#c = c
    this.#tyl = tyl
    this.#przod = przod
  }

  #mix(own: number, side: Strona, s: number, get: (k: Koncowka) => Para): number {
    const reach = Math.min(PRZEJSCIE, this.l.long)
    let v = own
    if (this.#tyl) v += (get(this.#tyl)[co(side)] - own) * lagodnie(Math.max(0, 1 - s / reach))
    if (this.#przod) v += (get(this.#przod)[co(side)] - own) * lagodnie(Math.max(0, 1 - (this.l.long - s) / reach))
    return v
  }

  /** Koniec asfaltu */
  asfalt(side: Strona, s: number): number {
    return this.#mix(this.#a[co(side)], side, s, k => k.asfalt)
  }

  /** Linia barierki */
  bariera(side: Strona, s: number): number {
    return this.asfalt(side, s) + this.#mix(0.035, side, s, () => [0.075, 0.075])
  }

  /** Najdalszy skraj: gzyms na moście, pobocze na ziemi */
  skraj(side: Strona, s: number): number {
    return this.asfalt(side, s) + this.#mix(0.066, side, s, () => [0.13, 0.13])
  }

  /** Linia krawędziowa */
  linia(side: Strona, s: number): number {
    return this.#mix(this.#c[co(side)], side, s, k => k.linia)
  }
}
/** Szerokości na granicy węzła, zgodne z drogą za nią: po lewej i po prawej */
interface Koncowka {
  asfalt: Para
  linia: Para
}

interface Czesc {
  s: Shape
  models: {shape: Shape; x: number; y: number; z: number; turn: number; scale: number}[]
  lamps: Lamp[]
}

const q0 = {x: 0, y: 0, z: 0, angle: 0}
const miejsce = (l: Linia, s: number): typeof q0 => naLinii(l, s, {...q0})

/** Szuka, na czym jeszcze leży punkt. Kratka co pole, bo spaghetti ma tysiące odcinków. */
class Siatka {
  readonly #at = new Map<number, {w: Wstega; i: number}[]>()

  constructor(list: readonly Wstega[]) {
    for (const w of list) {
      const {p, s} = w.l
      for (let i = 1; i < s.length; i++) {
        const [a, b] = [(i - 1) * 4, i * 4]
        const by = w.os ? 2.7 : 0.4
        const x0 = Math.floor(Math.min(p[a]!, p[b]!) - by)
        const x1 = Math.floor(Math.max(p[a]!, p[b]!) + by)
        const y0 = Math.floor(Math.min(p[a + 1]!, p[b + 1]!) - by)
        const y1 = Math.floor(Math.max(p[a + 1]!, p[b + 1]!) + by)
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const key = y * 65536 + x
            const cell = this.#at.get(key)
            if (cell) cell.push({w, i})
            else this.#at.set(key, [{w, i}])
          }
      }
    }
  }

  /** Pierwsza wstęga, dla której `test` mówi „tak”; `bok` w prawo od jej osi, `cos` zgodność kierunku z `angle` */
  szukaj(
    x: number,
    y: number,
    z: number,
    me: Wstega | null,
    test: (w: Wstega, bok: number, s: number, angle: number, dz: number) => boolean,
    pietro = 0.3
  ): Wstega | null {
    for (const {w, i} of this.#at.get(Math.floor(y) * 65536 + Math.floor(x)) ?? []) {
      if (w === me) continue
      const {p, s} = w.l
      const [a, b] = [(i - 1) * 4, i * 4]
      const [dx, dy] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!]
      const long = Math.hypot(dx, dy)
      if (long < 1e-6) continue
      const [ex, ey] = [x - p[a]!, y - p[a + 1]!]
      const t = (ex * dx + ey * dy) / (long * long)
      const bok = (dx * ey - dy * ex) / long
      // Po zewnętrznej stronie łuku między prostokątami odcinków są szpary
      const more = (0.01 + Math.abs(bok) * 0.12) / long
      if (t < (i > 1 ? -more : -0.001) || t > (i < s.length - 1 ? 1 + more : 1.001)) continue
      const dz = p[a + 2]! + (p[b + 2]! - p[a + 2]!) * t - z
      if (Math.abs(dz) > pietro) continue
      if (test(w, bok, s[i - 1]! + (s[i]! - s[i - 1]!) * t, p[a + 3]!, dz)) return w
    }
    return null
  }
}

const strona = (bok: number): Strona => (bok < 0 ? -1 : 1)

/** Miejsca, w których warto postawić wierzchołki: gęsto na łukach, rzadko na prostych */
function stacje(l: Linia, from: number, to: number): number[] {
  const out = [from]
  let last = miejsce(l, from)
  let lastS = from
  let slope = 0
  for (const s of [...l.s, to]) {
    if (s <= from + 0.02 || s > to) continue
    if (s > to - 0.02 && s !== to) continue
    const q = miejsce(l, s)
    const next = (q.z - last.z) / (s - lastS)
    if (s === to || Math.abs(q.angle - last.angle) > 0.085 || Math.abs(next - slope) * (s - lastS) > 0.006 || s - lastS > 1.6) {
      out.push(s)
      slope = next
      last = q
      lastS = s
    }
  }
  return out
}

/** Dzieli linię na kawałki, na których `test` daje to samo; granice co do ułamka milimetra */
function kawalki(long: number, test: (s: number) => number): {a: number; b: number; stan: number}[] {
  const n = Math.max(2, Math.ceil(long / 0.09))
  const out: {a: number; b: number; stan: number}[] = []
  const at = (i: number): number => Math.min(long - 1e-3, Math.max(1e-3, (long * i) / n))
  let from = 0
  let stan = test(at(0))
  for (let i = 1; i <= n; i++) {
    const next = test(at(i))
    if (next === stan) continue
    let [lo, hi] = [at(i - 1), at(i)]
    for (let k = 0; k < 9; k++) {
      const m = (lo + hi) / 2
      if (test(m) === stan) lo = m
      else hi = m
    }
    out.push({a: from, b: hi, stan})
    from = hi
    stan = next
  }
  out.push({a: from, b: long, stan})
  return out.filter(k => k.b - k.a > 1e-4)
}

type Fn = (s: number) => number

class Malarz {
  readonly #w: Wezel
  readonly #plyta: PlytaWezla
  readonly #type: RoadType
  readonly #ulica: boolean
  readonly #barierki: boolean
  readonly #high: boolean
  readonly #list: Wstega[] = []
  readonly #siatka: Siatka
  readonly czesci = new Map<number, Czesc>()

  constructor(plyta: PlytaWezla, street: boolean, high: boolean) {
    const w = plyta.wezel
    this.#w = w
    this.#plyta = plyta
    this.#high = high
    this.#type = roadType(w.kind)
    const type = typWezla(w.type)!
    this.#ulica = street && type.grupa !== 'estakada' && !fast(this.#type)
    this.#barierki = type.grupa !== 'rondo' && !this.#ulica
    const szkic = szkicNaMapie(w)
    const E = SZEROKO - 0.03
    for (const {p, linia} of szkic.osie) {
      const l = przenies(linia, w.x, w.y)
      const [left, right] = [p.wide / 2 - p.pasy[0]!.at, p.pasy.at(-1)!.at - p.wide / 2]
      const wide = (o: number): number => Math.min(p.wide / 2 - 0.07, Math.max(p.half, o + E + POBOCZE))
      const line = (o: number): number => (p.awaryjny ? o + PAS / 2 : o + 0.15)
      const end = (s: number): Koncowka | null => {
        const {x, y} = miejsce(l, s)
        const edge = Math.min(x - plyta.x, y - plyta.y, plyta.x + plyta.w - x, plyta.y + plyta.h - y)
        const paint = (o: number): number => (p.awaryjny ? o + PAS / 2 : p.half - 0.024)
        return edge < 0.01 ? {asfalt: [p.half, p.half], linia: [paint(left), paint(right)]} : null
      }
      this.#list.push(new Wstega(l, null, [wide(left), wide(right)], [line(left), line(right)], end(0), end(l.long)))
    }
    for (const k of plyta.pasy)
      if (!k.trasa) this.#list.push(new Wstega(k.linia, k, [E, E], [0.15, 0.15], this.#naGranicy(k, true), this.#naGranicy(k, false)))
    this.#siatka = new Siatka(this.#list)
  }

  /** Jak szeroka jest droga za portem, licząc od tego pasa */
  #naGranicy(k: PlytaWezla['pasy'][number], start: boolean): Koncowka | null {
    const at = (o: typeof k, first: boolean): {x: number; y: number; angle: number} => {
      const {p} = o.linia
      const i = first ? 0 : p.length - 4
      return {x: p[i]!, y: p[i + 1]!, angle: p[i + 3]!}
    }
    if ((start ? k.od : k.do) < 0) return null
    const q = at(k, start)
    const d = start ? opposite(k.wjazd) : k.wyjazd
    const [rx, ry] = [-Math.sin(q.angle), Math.cos(q.angle)]
    let [left, right] = [Infinity, Infinity]
    for (const o of this.#plyta.pasy)
      for (const first of [true, false]) {
        if ((first ? o.od : o.do) < 0 || (first ? opposite(o.wjazd) : o.wyjazd) !== d) continue
        const e = at(o, first)
        if (Math.abs((e.x - q.x) * DX[d] + (e.y - q.y) * DY[d]) > 0.01) continue
        const by = (e.x - q.x) * rx + (e.y - q.y) * ry
        if (by > 0.01) right = Math.min(right, by)
        if (by < -0.01) left = Math.min(left, -by)
      }
    const road = this.#droga(q, d)
    const side = (gap: number, to: number): [number, number] => {
      if (gap < 0.36) return [gap / 2, gap / 2]
      return gap < Infinity ? [PAS / 2, 0.15] : [to, to - 0.024]
    }
    const [a, b] = [side(left, road[0]), side(right, road[1])]
    return {asfalt: [a[0], b[0]], linia: [a[1], b[1]]}
  }

  /** Od punktu na granicy do obu krawędzi jezdni za nią */
  #droga(q: {x: number; y: number; angle: number}, d: Dir): Para {
    const arm = this.#plyta.ramiona ? wyloty(this.#plyta, this.#ulica).find(o => o.d === d) : undefined
    if (!arm) {
      const [tx, ty] = [Math.floor(q.x + DX[d] * 0.5), Math.floor(q.y + DY[d] * 0.5)]
      const half = (world.road(tx, ty) ? zwykla(tx, ty, this.#ulica) : 0.29) - BOK
      return [half, half]
    }
    const [a, b] = [arm.a, arm.b].map(e => (e.x - q.x) * -Math.sin(q.angle) + (e.y - q.y) * Math.cos(q.angle)) as [number, number]
    return [Math.max(0.12, -Math.min(a, b)), Math.max(0.12, Math.max(a, b))]
  }

  czesc(x: number, y: number): Czesc {
    const key = chunkAt(x, y)
    let c = this.czesci.get(key)
    if (!c) {
      c = {s: new Shape(), models: [], lamps: []}
      c.s.look({season: 'odsniezany'})
      this.czesci.set(key, c)
    }
    return c
  }

  #model(shape: Shape, x: number, y: number, z: number, turn: number, scale = 1): void {
    this.czesc(x, z).models.push({shape, x, y, z, turn, scale})
  }

  /** Punkt o `o` w prawo od osi wstęgi */
  #punkt(l: Linia, s: number, o: number, up: number): Vec {
    const q = miejsce(l, s)
    return [q.x - Math.sin(q.angle) * o, q.z + up, q.y + Math.cos(q.angle) * o]
  }

  #quad(a: Vec, b: Vec, c: Vec, d: Vec, color: string): void {
    this.czesc((a[0] + c[0]) / 2, (a[2] + c[2]) / 2).s.quad(a, b, c, d, color)
  }

  /** Pozioma wstęga między odległościami `a` i `b` od osi */
  #plat(l: Linia, at: readonly number[], a: Fn, b: Fn, upA: number, upB: number, color: string): void {
    for (let i = 1; i < at.length; i++) {
      const [p, q] = [at[i - 1]!, at[i]!]
      const flip = a((p + q) / 2) > b((p + q) / 2)
      const [m, n, um, un] = flip ? [b, a, upB, upA] : [a, b, upA, upB]
      this.#quad(this.#punkt(l, p, m(p), um), this.#punkt(l, p, n(p), un), this.#punkt(l, q, n(q), un), this.#punkt(l, q, m(q), um), color)
    }
  }

  /** Pionowa ściana wzdłuż linii, licem w stronę `side`; `low` = null sięga gruntu */
  #sciana(l: Linia, at: readonly number[], o: Fn, low: number | null, high: number, color: string, side: Strona): void {
    for (let i = 1; i < at.length; i++) {
      const [p, q] = side > 0 ? [at[i - 1]!, at[i]!] : [at[i]!, at[i - 1]!]
      const [c, d] = [this.#punkt(l, q, o(q), high), this.#punkt(l, p, o(p), high)]
      const [a, b] =
        low === null
          ? ([
              [d[0], -0.05, d[2]],
              [c[0], -0.05, c[2]]
            ] as const)
          : [this.#punkt(l, p, o(p), low), this.#punkt(l, q, o(q), low)]
      this.#quad(a, b, c, d, color)
    }
  }

  // --- Brzegi ---

  /**
   * Co jest na brzegu w miejscu `s`: 0 nic, 1 pobocze, 2 gzyms na moście albo murze. Nic nie ma tam, gdzie obok leży
   * inna jezdnia.
   */
  #brzeg(w: Wstega, side: Strona, s: number): number {
    const {z} = miejsce(w.l, s)
    const at = this.#punkt(w.l, s, side * w.bariera(side, s), 0)
    if (this.#siatka.szukaj(at[0], at[2], z, w, (o, bok, t) => Math.abs(bok) < o.bariera(strona(bok), t) - 0.002)) return 0
    if (this.#naWyspie(at[0], at[2], z) || (z < 0.05 && this.#naTorowisku(at[0], at[2]))) return 0
    return z < 0.05 ? 1 : 2
  }

  /** Między jezdniami alei wjeżdża tramwaj, więc krawężnik ronda ma tam przerwę */
  #naTorowisku(x: number, y: number): boolean {
    const {x: x0, y: y0, w, h} = this.#plyta
    const [dx, dy] = [x - x0 - w / 2, y - y0 - h / 2]
    return this.#aleje().some(({d, half}) => dx * DX[d] + dy * DY[d] > 0 && Math.abs(dx * DY[d] - dy * DX[d]) < half)
  }

  #alejeMemo: {d: Dir; half: number}[] | null = null
  /** Strony, z których dochodzi aleja z torowiskiem, i pół tego, co leży między jej jezdniami */
  #aleje(): {d: Dir; half: number}[] {
    if (this.#alejeMemo) return this.#alejeMemo
    const {x, y, w, h} = this.#plyta
    return (this.#alejeMemo = this.#tory().flatMap(d => {
      const z = czytaj(world.pasy(Math.floor(x + w / 2 + (DX[d] * (w + 1)) / 2), Math.floor(y + h / 2 + (DY[d] * (h + 1)) / 2)))
      return z?.rola === 'prosta' && z.przekroj.srodek === 'torowisko' ? [{d, half: z.przekroj.przerwa}] : []
    }))
  }

  #naWyspie(x: number, y: number, z: number): boolean {
    return z < 0.05 && this.#kola().some(k => Math.hypot(x - k.x, y - k.y) < k.r - SZEROKO + 0.1)
  }

  #kolaMemo: {x: number; y: number; r: number}[] | null = null
  /** Ronda na ziemi: środek i promień wewnętrznego pasa */
  #kola(): {x: number; y: number; r: number}[] {
    if (this.#kolaMemo) return this.#kolaMemo
    const {x, y, type} = this.#w
    const t = typWezla(type)!
    const own = t.rondo && this.#plyta.pasy.length ? [{x: t.w / 2, y: t.h / 2, z: 0, r: t.rondo.r.at(-1)!}] : szkicNaMapie(this.#w).kola
    const seen = new Set<string>()
    return (this.#kolaMemo = own
      .filter(k => k.z < 0.05 && !seen.has(`${k.x},${k.y}`) && seen.add(`${k.x},${k.y}`))
      .map(k => ({x: x + k.x, y: y + k.y, r: k.r})))
  }

  /** Jak daleko w bok sięga wolne miejsce, zanim zacznie się czyjś asfalt albo granica węzła */
  #luz(w: Wstega, side: Strona, s: number, from: number, most: number): number {
    const {z} = miejsce(w.l, s)
    const {x, y, w: dx, h: dy} = this.#plyta
    const zajete = (o: number): boolean => {
      const [px, , pz] = this.#punkt(w.l, s, side * o, 0)
      if (px < x || pz < y || px > x + dx || pz > y + dy) return true
      return this.#siatka.szukaj(px, pz, z, w, (k, bok, t) => Math.abs(bok) < k.asfalt(strona(bok), t) + CURB) !== null
    }
    let ok = from
    for (let o = from + 0.03; o <= most + 1e-6; o += 0.03) {
      if (!zajete(o)) {
        ok = o
        continue
      }
      let hi = o
      for (let i = 0; i < 6; i++) {
        const m = (ok + hi) / 2
        if (zajete(m)) hi = m
        else ok = m
      }
      break
    }
    return ok
  }

  #malujBrzeg(w: Wstega, side: Strona): void {
    const {l} = w
    const a: Fn = s => side * w.asfalt(side, s)
    const c: Fn = s => side * w.skraj(side, s)
    const b: Fn = s => side * w.bariera(side, s)
    const krzyz = w.pas?.krzyz ?? false
    for (const k of kawalki(l.long, s => this.#brzeg(w, side, s))) {
      if (!k.stan) continue
      const at = stacje(l, k.a, k.b)
      if (k.stan === 1 && this.#ulica) {
        this.#chodnik(w, side, k.a, k.b)
        continue
      }
      if (k.stan === 1) {
        this.#plat(l, at, a, c, 0.024, 0.012, VERGE)
        this.#sciana(l, at, c, null, 0.012, '#8f8a62', side)
      } else {
        this.#plat(l, at, a, c, ASPHALT + 0.02, ASPHALT + 0.02, BETON)
        this.#sciana(l, at, a, ASPHALT, ASPHALT + 0.02, shade(BETON, 0.85), -side as Strona)
        this.#bok(l, at, c, side)
      }
      if ((this.#barierki && !krzyz) || k.stan === 2) this.#barierka(l, at, b, k.stan === 1 ? 0.025 : ASPHALT + 0.02)
      if (k.stan === 2 && side > 0 && !w.os) this.#latarnie(w, k.a, k.b)
    }
  }

  /** Bok nasypu, mur oporowy albo gzyms mostu */
  #bok(l: Linia, at: readonly number[], c: Fn, side: Strona): void {
    for (let i = 1; i < at.length; i++) {
      const pair = [at[i - 1]!, at[i]!]
      const z = (miejsce(l, pair[0]!).z + miejsce(l, pair[1]!).z) / 2
      if (z >= PRZESWIT) this.#sciana(l, pair, c, -GRUBO, ASPHALT + 0.02, BETON, side)
      else {
        this.#sciana(l, pair, c, -0.02, ASPHALT + 0.02, BETON, side)
        this.#sciana(l, pair, s => c(s) - side * 0.012, null, -0.02, shade(MUR, 0.95 + (hash(i, Math.round(l.long * 9)) % 5) * 0.022), side)
      }
    }
  }

  #barierka(l: Linia, at: readonly number[], b: Fn, up: number): void {
    for (const e of at) this.czesc(...this.#xy(l, e)).s.look({season: 'czysty', gloss: 0.5})
    for (const k of [-1, 1] as const) this.#sciana(l, at, s => b(s) + k * 0.012, up + 0.05, up + 0.1, k > 0 ? '#c3cad2' : '#aab3bd', k)
    this.#plat(
      l,
      at,
      s => b(s) - 0.012,
      s => b(s) + 0.012,
      up + 0.1,
      up + 0.1,
      '#d3d9df'
    )
    if (this.#high) {
      const [from, to] = [at[0]!, at.at(-1)!]
      const n = Math.max(1, Math.round((to - from) / 0.55))
      for (let i = 0; i < n; i++) {
        const [x, y, z] = this.#punkt(l, from + ((to - from) * (i + 0.5)) / n, b(from), up - 0.01)
        this.czesc(x, z).s.box(x, y, z, 0.02, 0.1, 0.02, '#8d97a5')
      }
    }
    for (const c of this.czesci.values()) c.s.look({season: 'odsniezany', gloss: 0})
  }

  #xy(l: Linia, s: number): [number, number] {
    const q = miejsce(l, s)
    return [q.x, q.y]
  }

  #latarnie(w: Wstega, from: number, to: number): void {
    for (let s = Math.ceil(from / 3.4) * 3.4 + 1; s < to - 0.3; s += 3.4) {
      const o = w.bariera(1, s) + 0.02
      const [x, y, z] = this.#punkt(w.l, s, o, ASPHALT)
      const {angle} = miejsce(w.l, s)
      const [nx, nz] = [Math.sin(angle), -Math.cos(angle)]
      this.#model(U.streetLamp(0), x, y, z, Math.atan2(nx, nz))
      this.#lampa(x + nx * U.LAMP_REACH, z + nz * U.LAMP_REACH, y + 0.5)
    }
  }

  #lampa(x: number, z: number, y = 0.5): void {
    this.czesc(x, z).lamps.push({x, z, r: 2.1, color: '#ffb260', power: 1.5, y})
  }

  /** Krawężnik i chodnik, który zwęża się tam, gdzie nie ma na niego miejsca */
  #chodnik(w: Wstega, side: Strona, from: number, to: number): void {
    const {l} = w
    const at = stacje(l, from, to).flatMap((s, i, all) => {
      const n = i ? Math.ceil((s - all[i - 1]!) / 0.2) : 1
      return Array.from({length: n}, (_, j) => (i ? all[i - 1]! + ((s - all[i - 1]!) * (j + 1)) / n : s))
    })
    const a: Fn = s => side * w.asfalt(side, s)
    const i: Fn = s => side * (w.asfalt(side, s) + CURB)
    const far = new Map(at.map(s => [s, side * this.#luz(w, side, s, w.asfalt(side, s) + CURB, w.asfalt(side, s) + 0.24)]))
    const out: Fn = s => far.get(s) ?? i(s)
    this.#plat(l, at, a, i, WALK + 0.004, WALK + 0.004, STONE)
    this.#sciana(l, at, a, ASPHALT - 0.01, WALK + 0.004, shade(STONE, 0.82), -side as Strona)
    for (let k = 1; k < at.length; k++) {
      const pair = [at[k - 1]!, at[k]!]
      const mid = (Math.abs(out(pair[0]!) - i(pair[0]!)) + Math.abs(out(pair[1]!) - i(pair[1]!))) / 2
      if (mid < 0.004) continue
      const by = 0.95 + (hash(k, Math.round(from * 7)) % 5) * 0.02
      this.#czworokat(l, pair, i, out, WALK, shade(SLABS, by), side)
      this.#sciana(l, pair, out, null, WALK, '#8f887c', side)
    }
  }

  #czworokat(l: Linia, [p, q]: readonly number[], a: Fn, b: Fn, up: number, color: string, side: Strona): void {
    const [m, n] = side > 0 ? [a, b] : [b, a]
    this.#quad(
      this.#punkt(l, p!, m(p!), up),
      this.#punkt(l, p!, n(p!), up),
      this.#punkt(l, q!, n(q!), up),
      this.#punkt(l, q!, m(q!), up),
      color
    )
  }

  // --- Linie ---

  /** 0 nic, 1 ciągła, 2 przerywana na skraju, 3 przerywana między pasami, 4 podwójna między kierunkami */
  #linia(w: Wstega, side: Strona, s: number): number {
    if (w.pas?.zmiana) return 0
    const q = miejsce(w.l, s)
    if (!w.os) {
      const [x, , y] = this.#punkt(w.l, s, side * PAS, 0)
      let way = 0
      const obok = this.#siatka.szukaj(x, y, q.z, w, (o, bok, _t, angle) => {
        way = Math.cos(angle - q.angle)
        return !o.os && !o.pas!.zmiana && Math.abs(bok) < 0.075 && Math.abs(way) > 0.985
      })
      if (obok) {
        if (way > 0) return side > 0 ? 3 : 0
        return side < 0 && this.#list.indexOf(w) < this.#list.indexOf(obok) ? 4 : 0
      }
    }
    const [x, , y] = this.#punkt(w.l, s, side * w.linia(side, s), 0)
    let way = 0
    const na = this.#siatka.szukaj(x, y, q.z, w, (o, bok, t, angle) => {
      if (o.pas?.zmiana || Math.abs(bok) >= o.linia(strona(bok), t) - 0.001) return false
      way = Math.cos(angle - q.angle) * (o.os && bok < 0 ? -1 : 1)
      return true
    })
    if (na) return (w.os || w.pas!.krag) && Math.abs(way) > 0.6 && !w.pas?.krzyz ? 2 : 0
    return this.#ulica ? 0 : 1
  }

  #malujLinie(w: Wstega, side: Strona): void {
    const {l} = w
    const o: Fn = s => side * w.linia(side, s)
    for (const k of kawalki(l.long, s => this.#linia(w, side, s))) {
      if (!k.stan || (k.stan === 4 && k.b - k.a < 0.3)) continue
      if (k.stan === 1) this.#kreska(l, k.a, k.b, o, 0.008)
      else if (k.stan === 4) for (const by of [-0.014, 0.014]) this.#kreska(l, k.a, k.b, s => o(s) + by - side * 0.012, 0.006)
      else {
        const mid: Fn = k.stan === 3 ? () => PAS / 2 + 0.008 : o
        const [step, on] = k.stan === 3 ? [0.5, 0.22] : [0.26, 0.13]
        const n = Math.max(1, Math.round((k.b - k.a) / step))
        const len = (k.b - k.a) / n
        if (len < 0.1) continue
        for (let i = 0; i < n; i++) {
          const c = k.a + (i + 0.5) * len
          this.#kreska(l, c - on / 2, c + on / 2, mid, k.stan === 3 ? 0.008 : 0.012)
        }
      }
    }
  }

  /** Farba leży na najwyższym asfalcie w tym miejscu: na zjeździe dwie jezdnie różnią się o włos */
  #kreska(l: Linia, a: number, b: number, o: Fn, half: number): void {
    const at = stacje(l, a, b)
    const up = (s: number): number => {
      const [x, z, y] = this.#punkt(l, s, o(s), 0)
      let top = 0
      this.#siatka.szukaj(x, y, z, null, (w, bok, t, _angle, dz) => {
        if (Math.abs(bok) < w.asfalt(strona(bok), t)) top = Math.max(top, dz)
        return false
      })
      return PAINT_UP + Math.min(top, 0.05)
    }
    for (let i = 1; i < at.length; i++) {
      const [p, q] = [at[i - 1]!, at[i]!]
      const [u, v] = [up(p), up(q)]
      this.#quad(
        this.#punkt(l, p, o(p) - half, u),
        this.#punkt(l, p, o(p) + half, u),
        this.#punkt(l, q, o(q) + half, v),
        this.#punkt(l, q, o(q) - half, v),
        PAINT
      )
    }
  }

  // --- Most ---

  /** Spód jezdni z dźwigarami i ściana, na której most się zaczyna */
  #spod(w: Wstega): void {
    const {l} = w
    const L: Fn = s => -w.skraj(-1, s)
    const R: Fn = s => w.skraj(1, s)
    for (const k of kawalki(l.long, s => Number(miejsce(l, s).z >= PRZESWIT))) {
      if (!k.stan) continue
      const at = stacje(l, k.a, k.b)
      const under = (a: Fn, b: Fn, up: number, color: string): void => {
        for (let i = 1; i < at.length; i++) {
          const [p, q] = [at[i - 1]!, at[i]!]
          this.#quad(
            this.#punkt(l, q, a(q), up),
            this.#punkt(l, q, b(q), up),
            this.#punkt(l, p, b(p), up),
            this.#punkt(l, p, a(p), up),
            color
          )
        }
      }
      under(L, R, -GRUBO, SPOD)
      const wide = R(k.a) - L(k.a)
      const n = Math.max(1, Math.round(wide / 0.5))
      for (let i = 0; i < n; i++) {
        const c = L(k.a) + (wide * (i + 0.5)) / n
        const h = n === 1 ? 0.13 : 0.085
        under(
          () => c - h,
          () => c + h,
          -DZWIGAR,
          shade(SPOD, 0.9)
        )
        for (const side of [-1, 1] as const) this.#sciana(l, at, () => c + side * h, -DZWIGAR, -GRUBO, shade(SPOD, 0.96), side)
      }
      // Przyczółek: tu kończy się nasyp i zaczyna powietrze
      for (const [s, way] of [
        [k.a, 1],
        [k.b, -1]
      ] as const) {
        if (s < 0.01 || s > l.long - 0.01) continue
        const [a, b] = way > 0 ? [R(s), L(s)] : [L(s), R(s)]
        const [p, q] = [this.#punkt(l, s, a, -GRUBO + 0.03), this.#punkt(l, s, b, -GRUBO + 0.03)]
        this.#quad([p[0], -0.05, p[2]], [q[0], -0.05, q[2]], q, p, shade(MUR, 0.92))
      }
    }
  }

  /** Droga na wprost, która urywa się w powietrzu, bo dalej prowadzą tylko łącznice */
  #czolo(w: Wstega): void {
    const {l} = w
    const {x: x0, y: y0, w: dx, h: dy} = this.#plyta
    for (const [s, way] of [
      [0, -1],
      [l.long, 1]
    ] as const) {
      const q = miejsce(l, s)
      if (q.z < 0.1 || Math.min(q.x - x0, q.y - y0, x0 + dx - q.x, y0 + dy - q.y) < 0.01) continue
      const [L, R] = [-w.skraj(-1, s), w.skraj(1, s)]
      const [c, n] = [Math.cos(q.angle), Math.sin(q.angle)]
      const at = (o: number, f: number): Point => ({x: q.x + c * f * way - n * o, y: q.y + n * f * way + c * o})
      for (const k of kawalki(R - L, o => {
        const e = at(L + o, 0.04)
        return Number(!this.#siatka.szukaj(e.x, e.y, q.z, w, (m, bok, t) => Math.abs(bok) < m.skraj(strona(bok), t)))
      })) {
        if (!k.stan) continue
        const [a, b] = way > 0 ? [L + k.b, L + k.a] : [L + k.a, L + k.b]
        const [p, r] = [at(a, 0), at(b, 0)]
        const v = (m: Point, up: number): Vec => [m.x, q.z + up, m.y]
        this.#quad(v(p, -GRUBO), v(r, -GRUBO), v(r, ASPHALT + 0.12), v(p, ASPHALT + 0.12), BETON)
        this.#quad(v(r, ASPHALT), v(p, ASPHALT), v(p, ASPHALT + 0.12), v(r, ASPHALT + 0.12), shade(BETON, 0.9))
      }
    }
  }

  /** Filar staje tam, gdzie nikomu nie przeszkadza: pod osią, obok niej albo jako brama nad drogą */
  #filar(f: Filar): void {
    const [x, y] = [f.x + this.#w.x, f.y + this.#w.y]
    const [nx, ny] = [-Math.sin(f.a), Math.cos(f.a)]
    const spot = (o: number, along = 0): Point => ({x: x + nx * o + Math.cos(f.a) * along, y: y + ny * o + Math.sin(f.a) * along})
    const wolno = (p: Point): boolean => {
      const [tx, ty] = [Math.floor(p.x), Math.floor(p.y)]
      if (world.rail(tx, ty) || world.tram(tx, ty) || world.occupied(tx, ty)) return false
      if (world.road(tx, ty) && world.spis.ziemia(tx, ty) !== this.#w) return false
      return !this.#siatka.szukaj(
        p.x,
        p.y,
        0,
        null,
        (w, bok, t) => {
          const low = miejsce(w.l, t).z < f.z - 0.3
          return low && Math.abs(bok) < w.asfalt(strona(bok), t) + 0.1
        },
        f.z
      )
    }
    const top = f.z - DZWIGAR - 0.08
    const slup = (p: Point): void => {
      const {s} = this.czesc(p.x, p.y)
      s.cylinder(p.x, -0.05, p.y, 0.1, 0.09, shade(MUR, 0.85), {sides: 8})
      s.cylinder(p.x, 0.04, p.y, 0.062, top - 0.04, MUR, {sides: 8, r2: 0.056})
    }
    const oczep = (c: Point, half: number): void => {
      const u = [Math.cos(f.a) * 0.075, Math.sin(f.a) * 0.075] as const
      const [ax, ay] = [nx * half, ny * half]
      const list: [number, number][] = [
        [c.x - ax - u[0], c.y - ay - u[1]],
        [c.x - ax + u[0], c.y - ay + u[1]],
        [c.x + ax + u[0], c.y + ay + u[1]],
        [c.x + ax - u[0], c.y + ay - u[1]]
      ]
      this.czesc(c.x, c.y).s.prism(list.reverse(), top, 0.08, BETON, {bottom: true})
    }
    if (f.half > 0.4) {
      const o = f.half * 0.62
      if (wolno(spot(-o)) && wolno(spot(o))) {
        slup(spot(-o))
        slup(spot(o))
        oczep(spot(0), f.half)
        return
      }
    }
    for (const along of [0, 0.4, -0.4, 0.8, -0.8])
      for (const o of [0, 0.12, -0.12]) {
        if (!wolno(spot(o, along))) continue
        slup(spot(o, along))
        oczep(spot(0, along), Math.max(0.15, f.half * 0.8))
        return
      }
    for (const o of [0.36, 0.48, 0.6, 0.75, 0.95, 1.15]) {
      if (!wolno(spot(-o)) || !wolno(spot(o))) continue
      slup(spot(-o))
      slup(spot(o))
      oczep(spot(0), o + 0.08)
      return
    }
  }

  // --- Rondo ---

  /** Boki ronda, przez które wchodzi tor */
  #tory(): Dir[] {
    const {x, y, w, h} = this.#plyta
    if (!typWezla(this.#w.type)!.rondo || w % 2 === 0) return []
    const [mx, my] = [x + (w - 1) / 2, y + (h - 1) / 2]
    return SIDES.filter(d => hasDir(world.tram(mx + (DX[d] * (w - 1)) / 2, my + (DY[d] * (h - 1)) / 2), d))
  }

  /** Tor przez wyspę leży w bruku między krawężnikami, od jezdni do środka */
  #bruk(k: {x: number; y: number; r: number}, r: number, top: number, tory: readonly Dir[]): void {
    const dirs = dirsOf(world.tram(Math.floor(k.x), Math.floor(k.y)))
    const prosto = dirs.every(d => (d & 3) === (dirs[0]! & 3))
    for (const d of tory) {
      const at = (far: number, o: number, up: number): Vec => [k.x + DX[d] * far - DY[d] * o, up, k.y + DY[d] * far + DX[d] * o]
      const from = brzegBruku(r)
      this.#quad(
        at(r + 0.05, BRUK, ASPHALT - 0.001),
        at(r + 0.05, -BRUK, ASPHALT - 0.001),
        at(from, -BRUK, ASPHALT - 0.001),
        at(from, BRUK, ASPHALT - 0.001),
        asphalt(this.#type, this.#ulica)
      )
      const to = prosto ? 0 : 0.5
      this.#quad(at(from, BRUK, ASPHALT), at(from, -BRUK, ASPHALT), at(to, -BRUK, ASPHALT), at(to, BRUK, ASPHALT), KOSTKA)
      for (const side of [-1, 1]) {
        const [a, b] = side > 0 ? [BRUK, BRUK + CURB] : [-BRUK - CURB, -BRUK]
        this.#quad(at(from, b, top), at(from, a, top), at(to, a, top), at(to, b, top), STONE)
        // Od strony toru i od strony trawnika
        this.#quad(
          at(from, side * BRUK, top),
          at(from, side * BRUK, ASPHALT - 0.01),
          at(to, side * BRUK, ASPHALT - 0.01),
          at(to, side * BRUK, top),
          shade(STONE, 0.82)
        )
        this.#quad(
          at(to, side * (BRUK + CURB), top),
          at(to, side * (BRUK + CURB), 0),
          at(from, side * (BRUK + CURB), 0),
          at(from, side * (BRUK + CURB), top),
          shade(STONE, 0.82)
        )
      }
    }
    if (!prosto && tory.length) {
      const c = (u: number, v: number): Vec => [k.x + u, ASPHALT, k.y + v]
      this.#quad(c(0.5, 0.5), c(0.5, -0.5), c(-0.5, -0.5), c(-0.5, 0.5), KOSTKA)
    }
  }

  /** Wyspa na środku: krawężnik, najazd z kostki dla ciężarówek i trochę zieleni, jeśli nikt tam niczego nie postawił */
  #wyspa(k: {x: number; y: number; r: number}): void {
    const r = promienWyspy(k.r)
    const tory = this.#tory()
    // Krawężnik przerywa się tam, gdzie przechodzi tor, i to równo z brzegiem bruku na każdym promieniu
    const kat = (d: Dir): number => Math.atan2(DY[d], DX[d])
    const luki = tory.length
      ? tory.map((d, i): [number, number] => {
          const next = tory[i + 1]
          return [kat(d), next === undefined ? kat(tory[0]!) + Math.PI * 2 : kat(next) + (kat(next) < kat(d) ? Math.PI * 2 : 0)]
        })
      : [[0, Math.PI * 2] as [number, number]]
    const ring = (r0: number, r1: number, up0: number, up1: number, color: string): void => {
      const cut = (m: number): number => (tory.length ? Math.asin(Math.min(1, BRUK / m)) : 0)
      for (const [from, to] of luki) {
        const n = Math.max(tory.length ? 6 : 20, Math.round((r * 30 * (to - from)) / (Math.PI * 2)))
        const at = (i: number, m: number, up: number): Vec => {
          const angle = from + cut(m) + ((to - from - 2 * cut(m)) * i) / n
          return [k.x + Math.cos(angle) * m, up, k.y + Math.sin(angle) * m]
        }
        for (let i = 0; i < n; i++) this.#quad(at(i + 1, r1, up1), at(i + 1, r0, up0), at(i, r0, up0), at(i, r1, up1), color)
      }
    }
    const przyTorze = (x: number, y: number): boolean =>
      tory.some(d => (x - k.x) * DX[d] + (y - k.y) * DY[d] > 0 && Math.abs((y - k.y) * DX[d] - (x - k.x) * DY[d]) < BRUK + 0.14)
    // Od końca torowiska do jezdni ronda auta też mają po czym skręcić
    for (const {d, half} of this.#aleje()) {
      const at = (far: number, o: number): Vec => [k.x + DX[d] * far - DY[d] * o, ASPHALT - 0.0015, k.y + DY[d] * far + DX[d] * o]
      const far = this.#plyta.w / 2
      this.#quad(at(far, half), at(far, -half), at(k.r, -half), at(k.r, half), asphalt(this.#type, this.#ulica))
    }
    const mini = r < 0.5
    const top = mini ? 0.05 : WALK + 0.004
    ring(r, r, ASPHALT - 0.01, top, shade(STONE, 0.82))
    ring(r, r - CURB, top, top, STONE)
    if (mini) {
      ring(r - CURB, r * 0.45, top, top + 0.03, KOSTKA)
      ring(r * 0.45, 0.001, top + 0.03, top + 0.036, murawa('#86b84a', Math.floor(k.x), Math.floor(k.y)))
      this.#model(U.planter(hash(Math.round(k.x * 8), Math.round(k.y * 8))), k.x, top + 0.02, k.y, 0, 0.8)
      return
    }
    ring(r - CURB, r - 0.17, top, top - 0.012, KOSTKA)
    ring(r - 0.17, r - 0.19, top - 0.012, 0.004, shade(KOSTKA, 0.8))
    this.#bruk(k, r, top, tory)
    // Ślimak do wyższego poziomu potrafi iść przez środek
    const wolne = (x: number, y: number): boolean => !this.#siatka.szukaj(x, y, 0, null, (_w, bok) => Math.abs(bok) < 0.35, 0.5)
    for (const o of this.#plyta.odcinki) {
      if (!o.ustap || o.linia.p.at(-2)! > 0.05) continue
      const {p} = o.linia
      if (Math.hypot(p.at(-4)! - k.x, p.at(-3)! - k.y) > k.r + 0.5) continue
      // Kto dojeżdża, ten widzi strzałki; kto ich nie widzi, ten wjeżdża na trawnik
      const a = Math.atan2(p[1]! - k.y, p[0]! - k.x)
      const [x, y] = [k.x + Math.cos(a) * (r - 0.24), k.y + Math.sin(a) * (r - 0.24)]
      if (wolne(x, y) && !przyTorze(x, y)) this.#model(U.chevron(0), x, 0, y, Math.atan2(Math.cos(a), Math.sin(a)))
    }
    if (!this.#high) return
    const zajete = (x: number, y: number): boolean =>
      world.occupied(Math.floor(x), Math.floor(y)) || [...world.ozdoby.values()].some(o => o.x === Math.floor(x) && o.y === Math.floor(y))
    for (let i = 0, m = Math.round(r * 9); i < m; i++) {
      const h = hash(this.#w.id, i, 7)
      const a = ((i + 0.5) / m) * Math.PI * 2
      const far = r - 0.3 - (h % 7) * 0.012
      const [x, y] = [k.x + Math.cos(a) * far, k.y + Math.sin(a) * far]
      if (zajete(x, y) || !wolne(x, y) || przyTorze(x, y)) continue
      const {s} = this.czesc(x, y)
      const color = ['#e0685f', '#f0c14b', '#d9d2ee', '#e58fb0'][(this.#w.id + (i >> 2)) % 4]!
      s.look({season: 'trawa', sway: 0.12, hue: h & 31})
      s.ico(x, 0.03, y, 0.055, murawa('#6fa845', Math.floor(x), Math.floor(y)), {squash: 0.8})
      s.look({season: 'kwiat', sway: 0.15})
      for (const [u, v] of [
        [0.02, 0.01],
        [-0.022, 0.018],
        [0.004, -0.026]
      ] as const)
        s.ico(x + u, 0.075, y + v, 0.016, color)
      s.look({season: 'odsniezany', sway: 0})
    }
  }

  /** Wysepka między wjazdem a wyjazdem ramienia */
  #rozdzial(): void {
    const {pasy} = this.#plyta
    const grupy = new Map<string, {wjazd: Wstega[]; wyjazd: Wstega[]}>()
    for (const w of this.#list) {
      if (!w.pas) continue
      for (const start of [true, false]) {
        if ((start ? w.pas.od : w.pas.do) < 0) continue
        const d = start ? opposite(w.pas.wjazd) : w.pas.wyjazd
        const q = miejsce(w.l, start ? 0 : w.l.long)
        // Dwa ramiona po tej samej stronie to dwie różne wysepki
        const key = `${d} ${DX[d] ? Math.round(q.y / 2) : Math.round(q.x / 2)}`
        const g = grupy.get(key) ?? {wjazd: [], wyjazd: []}
        grupy.set(key, g)
        g[start ? 'wjazd' : 'wyjazd'].push(w)
      }
    }
    if (!pasy.length) return
    const tory = this.#tory().map(d => `${d} `)
    for (const [key, {wjazd, wyjazd}] of grupy) {
      const lewy = (list: Wstega[], start: boolean): Wstega | undefined => {
        const o = (w: Wstega): number => {
          const q = miejsce(w.l, start ? 0 : w.l.long)
          return -q.x * Math.sin(q.angle) + q.y * Math.cos(q.angle)
        }
        return list.toSorted((a, b) => o(a) - o(b))[0]
      }
      const [a, b] = [lewy(wjazd, true), lewy(wyjazd, false)]
      if (!a || !b) continue
      const obok = (w: Wstega, s: number, by: number): Point => {
        const [x, , y] = this.#punkt(w.l, s, -by, 0)
        return {x, y}
      }
      const [lewe, prawe]: [Point[], Point[]] = [[], []]
      const [in0, in1]: [Point[], Point[]] = [[], []]
      const most = Math.min(a.l.long, b.l.long, 3)
      const rowne = (list: Wstega[]): ReadonlySet<Wstega | null> => new Set(list)
      const swoi = rowne([...wjazd, ...wyjazd])
      for (let s = 0; s <= most; s += 0.06) {
        const [p, q] = [obok(a, s, 0.13), obok(b, b.l.long - s, 0.13)]
        const naKole = (e: Point): boolean =>
          this.#siatka.szukaj(e.x, e.y, 0, null, (w, bok, t) => !swoi.has(w) && Math.abs(bok) < w.linia(strona(bok), t)) !== null
        if (naKole(p) || naKole(q)) break
        lewe.push(p)
        prawe.push(q)
        const [m, n] = [obok(a, s, 0.2), obok(b, b.l.long - s, 0.2)]
        // Od środka drogi rozchodzą się dopiero po chwili
        const gap = (n.x - m.x) * -Math.sin(miejsce(a.l, s).angle) + (n.y - m.y) * Math.cos(miejsce(a.l, s).angle)
        if (gap < -0.05) {
          in0.push(m)
          in1.push(n)
        }
      }
      if (lewe.length < 2) continue
      const mid = lewe[lewe.length >> 1]!
      const {s} = this.czesc(mid.x, mid.y)
      plama(s, [...lewe, ...prawe.toReversed()], ASPHALT - 0.0005, asphalt(this.#type, this.#ulica), () => 0)
      // Środkiem jedzie tramwaj, więc wysepki nie ma
      if (in0.length < 3 || tory.some(t => key.startsWith(t))) continue
      const obrys = [...in0, ...in1.toReversed()]
      plama(s, obrys, WALK, this.#ulica ? SLABS : murawa('#86b84a', Math.floor(mid.x), Math.floor(mid.y)), () => 0)
      obrys.forEach((p, i) => {
        const q = obrys[(i + 1) % obrys.length]!
        if (Math.hypot(p.x - q.x, p.y - q.y) < 0.004) return
        // Wjazd leży po prawej stronie wysepki, więc obrys biegnie zgodnie z zegarem
        s.quad([p.x, ASPHALT, p.y], [q.x, ASPHALT, q.y], [q.x, WALK, q.y], [p.x, WALK, p.y], shade(STONE, 0.86))
        s.quad([q.x, ASPHALT, q.y], [p.x, ASPHALT, p.y], [p.x, WALK, p.y], [q.x, WALK, q.y], shade(STONE, 0.86))
      })
    }
  }

  /** Trójkąty przed wjazdem i znaki: tu się ustępuje */
  #ustap(w: Wstega): void {
    const o = w.pas!
    // Z jednego wjazdu prowadzą czasem dwie linie, a trójkąty maluje się raz
    if (this.#plyta.pasy.find(k => k.od === o.od) !== o) return
    const inni = (x: number, y: number, z: number): boolean =>
      this.#siatka.szukaj(x, y, z, w, (k, bok, t) => !k.pas?.ustap && Math.abs(bok) < k.linia(strona(bok), t) + 0.02) !== null
    let s = 0
    while (s < w.l.long) {
      const q = miejsce(w.l, s)
      const [x, , y] = this.#punkt(w.l, s, 0.05, 0)
      if (inni(x, y, q.z)) break
      s += 0.03
    }
    if (s < 0.12) return
    const at = s - 0.05
    for (let i = 0; i < 4; i++) {
      const c = -PAS / 2 + 0.03 + (i + 0.5) * ((PAS - 0.06) / 4)
      const v = (by: number, f: number): Vec => this.#punkt(w.l, at + f, c + by, PAINT_UP)
      const [a, b, t] = [v(-0.024, 0.04), v(0.024, 0.04), v(0, -0.045)]
      this.czesc(a[0], a[2]).s.tri(t, b, a, PAINT)
    }
    const arms = this.#plyta.pasy.filter(k => k.ustap && Math.hypot(k.linia.p[0]! - o.linia.p[0]!, k.linia.p[1]! - o.linia.p[1]!) < 1)
    // Dwa pasy obok siebie mają jeden znak, po prawej
    const right = arms.every(k => {
      const {angle} = miejsce(o.linia, 0)
      return -(k.linia.p[0]! - o.linia.p[0]!) * Math.sin(angle) + (k.linia.p[1]! - o.linia.p[1]!) * Math.cos(angle) < 0.01
    })
    if (!right) return
    const back = Math.max(0.05, at - 0.22)
    const [x, y, z] = this.#punkt(w.l, back, w.asfalt(1, back) + 0.06, this.#ulica ? WALK : 0.01)
    const {angle} = miejsce(w.l, back)
    this.#model(znakRonda(), x, y, z, Math.atan2(-Math.cos(angle), -Math.sin(angle)))
  }

  /** Zjazd kończy się na zwykłym skrzyżowaniu: linia zatrzymania i STOP, z którego zostaje „st” */
  #stop(w: Wstega): void {
    if (this.#plyta.pasy.find(k => k.od === w.pas!.od) !== w.pas) return
    const v = (o: number, f: number): Vec => this.#punkt(w.l, f, o, PAINT_UP)
    this.#quad(v(-0.13, 0.01), v(0.13, 0.01), v(0.13, 0.045), v(-0.13, 0.045), PAINT)
    const {angle} = miejsce(w.l, 0)
    const [x, y, z] = this.#punkt(w.l, 0, 0.36, 0)
    this.#model(U.roadSign('stop'), x, y, z, Math.atan2(-Math.cos(angle), -Math.sin(angle)))
  }

  // --- Całość ---

  *maluj(): NaRaty<Map<number, Czesc>> {
    const w = this.#w
    const szkic = szkicNaMapie(w)
    const kolor = asphalt(this.#type, this.#ulica)
    let wide = 0
    for (const {p} of szkic.osie) {
      const wst = this.#list[wide++]!
      const {l} = wst
      const n = Math.max(1, Math.round(l.long))
      for (let i = 0; i < n; i++) {
        if (!(i % 4)) yield
        const [a, b] = [(l.long * i) / n, (l.long * (i + 1)) / n]
        const m = miejsce(l, (a + b) / 2)
        const {x, y} = m
        const c = this.czesc(x, y)
        const k: Kartka = {
          s: c.s,
          batch: {add: (shape, px, py, pz, turn = 0, scale = 1) => this.#model(shape, px, py, pz, turn, scale)},
          lamps: c.lamps,
          high: this.#high,
          street: () => false
        }
        const flat = Math.abs(miejsce(l, a).z - miejsce(l, b).z) < 1e-4 && Math.abs(m.z - miejsce(l, a).z) < 1e-4
        const [cos, sin] = [Math.cos(m.angle), Math.sin(m.angle)]
        const at: Pedzel['at'] = (o, t) => {
          const q = miejsce(l, a + (b - a) * t)
          return {x: q.x - sin * o, y: q.y + cos * o, z: q.z}
        }
        przekrojNa(new Pedzel(k, at, flat ? 1 : 5), {
          p,
          type: this.#type,
          street: false,
          c: nr => p.pasy[nr]!.at - p.wide / 2,
          lewa: -p.half,
          prawa: p.half,
          long: () => 1,
          seed: hash(w.id, i),
          konce: {tyl: DALEKO, przod: DALEKO},
          rytm: Math.floor(Math.abs(cos) > 0.5 ? x : y) & 0xffff,
          prosta: true,
          bezBrzegow: true
        })
      }
    }
    for (const wst of this.#list) {
      yield
      const {l} = wst
      const at = stacje(l, 0, l.long)
      const L: Fn = s => -wst.asfalt(-1, s) - 0.012
      const R: Fn = s => wst.asfalt(1, s) + 0.012
      if (wst.os) {
        const {p} = szkic.osie[this.#list.indexOf(wst)]!
        if (wst.asfalt(1, l.long / 2) > p.half + 0.001) {
          this.#plat(l, at, L, () => -p.half, ASPHALT, ASPHALT, kolor)
          this.#plat(l, at, () => p.half, R, ASPHALT, ASPHALT, kolor)
        }
        this.#czolo(wst)
      } else this.#plat(l, at, L, R, ASPHALT, ASPHALT, kolor)
      for (const side of [-1, 1] as const) {
        yield
        this.#malujBrzeg(wst, side)
        yield
        this.#malujLinie(wst, side)
      }
      yield
      this.#spod(wst)
      if (wst.pas?.ustap) this.#ustap(wst)
      if (wst.pas?.slaby) this.#stop(wst)
    }
    for (const f of szkic.filary) {
      yield
      this.#filar(f)
    }
    for (const k of this.#kola()) {
      yield
      this.#wyspa(k)
    }
    yield
    this.#rozdzial()
    this.#latarnieRonda()
    return this.czesci
  }

  /** Rondo świeci się dookoła, bo każdy chce zobaczyć, kto na nim utknął */
  #latarnieRonda(): void {
    if (typWezla(this.#w.type)!.grupa !== 'rondo') return
    const {x, y, w, h} = this.#plyta
    if (w === 1) return
    const by = 0.2
    for (const [cx, cy] of [
      [x + by, y + by],
      [x + w - by, y + by],
      [x + by, y + h - by],
      [x + w - by, y + h - by]
    ] as const) {
      const a = Math.atan2(y + h / 2 - cy, x + w / 2 - cx)
      const r = Math.hypot(x + w / 2 - cx, y + h / 2 - cy) - Math.max(...typWezla(this.#w.type)!.rondo!.r) - 0.36
      const [px, py] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
      this.#model(U.streetLamp(0), px, 0, py, Math.atan2(Math.cos(a), Math.sin(a)))
      this.#lampa(px + Math.cos(a) * U.LAMP_REACH, py + Math.sin(a) * U.LAMP_REACH)
    }
  }
}

let znak: Shape | null = null
/** Ustąp pierwszeństwa, a pod nim niebieskie kółko ze strzałkami: ruch okrężny */
function znakRonda(): Shape {
  if (znak) return znak
  const s = new Shape()
  s.look({season: 'czysty'})
  s.cylinder(0, 0, 0, 0.009, 0.5, '#9aa2ab', {sides: 5})
  const kolo = (r: number, z: number, y: number, color: string): void => {
    for (let i = 0; i < 14; i++) {
      const [a, b] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2]
      s.tri([0, y, z], [Math.cos(a) * r, y + Math.sin(a) * r, z], [Math.cos(b) * r, y + Math.sin(b) * r, z], color)
    }
  }
  const trojkat = (r: number, z: number, color: string): void => {
    const p = (a: number): Vec => [Math.cos(a) * r, 0.45 + Math.sin(a) * r, z]
    s.tri(p(-Math.PI / 2), p(Math.PI / 6), p((Math.PI * 5) / 6), color)
  }
  trojkat(0.085, 0.012, '#d8443c')
  trojkat(0.052, 0.014, '#f7d94c')
  kolo(0.062, 0.012, 0.31, '#f6f3ea')
  kolo(0.055, 0.014, 0.31, '#2f6fc4')
  // Trzy strzałki goniące się w lewo
  for (let i = 0; i < 3; i++) {
    const a0 = (i / 3) * Math.PI * 2
    const at = (a: number, r: number): Vec => [Math.cos(a) * r, 0.31 + Math.sin(a) * r, 0.016]
    for (let k = 0; k < 3; k++) {
      const [a, b] = [a0 + k * 0.32, a0 + (k + 1) * 0.32]
      s.quad(at(a, 0.026), at(a, 0.036), at(b, 0.036), at(b, 0.026), '#f6f3ea')
    }
    s.tri(at(a0 + 0.96, 0.018), at(a0 + 0.96, 0.044), at(a0 + 1.45, 0.031), '#f6f3ea')
  }
  // Tył blachy
  for (let i = 0; i < 14; i++) {
    const [a, b] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2]
    s.tri(
      [0, 0.31, 0.01],
      [Math.cos(b) * 0.062, 0.31 + Math.sin(b) * 0.062, 0.01],
      [Math.cos(a) * 0.062, 0.31 + Math.sin(a) * 0.062, 0.01],
      '#8d97a5'
    )
  }
  const p = (a: number): Vec => [Math.cos(a) * 0.085, 0.45 + Math.sin(a) * 0.085, 0.01]
  s.tri(p((Math.PI * 5) / 6), p(Math.PI / 6), p(-Math.PI / 2), '#8d97a5')
  return (znak = s)
}

let talerz: Shape | null = null
/** Środek minironda: wypukły talerz ze strzałkami, po którym i tak wszyscy przejeżdżają */
function talerzRonda(): Shape {
  if (talerz) return talerz
  const s = new Shape()
  s.look({season: 'odsniezany'})
  s.lathe(
    0,
    0,
    0,
    [
      [0.15, 0],
      [0.13, 0.012],
      [0.07, 0.024],
      [0, 0.028]
    ],
    ['#e8e3d6', PAINT, PAINT],
    18
  )
  for (let i = 0; i < 3; i++) {
    const a0 = (i / 3) * Math.PI * 2
    const at = (a: number, r: number): Vec => [Math.cos(a) * r, 0.031 - r * 0.1, Math.sin(-a) * r]
    for (let k = 0; k < 3; k++) {
      const [a, b] = [a0 + k * 0.3, a0 + (k + 1) * 0.3]
      s.quad(at(a, 0.075), at(a, 0.1), at(b, 0.1), at(b, 0.075), '#2f6fc4')
    }
    s.tri(at(a0 + 0.9, 0.06), at(a0 + 0.9, 0.115), at(a0 + 1.4, 0.0875), '#2f6fc4')
  }
  return (talerz = s)
}

const gotowe = new WeakMap<PlytaWezla, {stan: string; czesci: Map<number, Czesc>}>()

/** Co pod węzłem i na jego wyspie zmienia rysunek: filary omijają tory, a zieleń ustępuje pomnikom */
const stanPodloza = (w: Wezel): number => {
  let sum = 0
  for (const {x, y} of [...nadPolami(w), ...wyspaRonda(w), ...(typWezla(w.type)!.rondo ? polaWezla(w) : [])])
    sum = hash(sum, world.rail(x, y) | (world.tram(x, y) << 8) | (world.road(x, y) << 16), Number(world.occupied(x, y)))
  return sum
}

/** Od środka ronda do miejsca, w którym tor wjeżdża między krawężniki wyspy */
const brzegBruku = (r: number): number => Math.sqrt(Math.max(0, r * r - BRUK * BRUK))
const promienWyspy = (r: number): number => r - SZEROKO + 0.03

/** Tor na rondzie leży raz w asfalcie, a raz w bruku wyspy, i zmienia się to dokładnie na jej brzegu */
export function brukRonda(line: readonly Knot[], x: number, y: number): [readonly Knot[], boolean][] | null {
  const w = world.spis.ziemia(x, y)
  const t = w && typWezla(w.type)
  if (!t?.rondo) return null
  const r = brzegBruku(promienWyspy(t.rondo.r.at(-1)!))
  const far = (k: Knot): number => Math.hypot(k.x - w!.x - t.w / 2, k.z - w!.y - t.h / 2)
  const [a, b] = [far(line[0]!), far(line.at(-1)!)]
  if ((a <= r && b <= r) || (a >= r && b >= r)) return [[line, a <= r && b <= r]]
  const l = lengthOf(line)
  const mid = l * Math.abs((a - r) / (a - b))
  return [
    [cut(line, 1, 0, mid), a < r],
    [cut(line, 1, mid, l), b < r]
  ]
}

const PLASKO = [0, 0, 0, 0, 0, 0, 0, 0] as const

/** Zwykła jezdnia albo chodnik pole po polu, tak jak na moście. Całą resztę, od filarów po poręcze, ma już wiadukt. */
function jezdniaWiaduktu(k: Kartka, c: ClientChunk, w: Wezel): void {
  const nosi = world.wiadukt(w.x, w.y)?.w
  if (!nosi) return
  const type = roadType(w.kind)
  const s = new Shape()
  for (const [i, {x, y}] of polaWiaduktu(nosi).entries()) {
    if (chunkAt(x, y) !== c.key) continue
    const level = wysokosc(nosi, i + 0.5)
    const rise = [...PLASKO] as number[]
    rise[opposite(nosi.dir)] = wysokosc(nosi, i) - level
    rise[nosi.dir] = wysokosc(nosi, i + 1) - level
    const t: Field = {s, x, y, mask: os(nosi.dir), level, rise}
    pave(t, type, {high: k.high, deck: true})
    if (type.key === 'asfalt') dashes(t, 0, 0.011, false)
  }
  k.batch.add(s, 0, 0, 0)
}

/** Dokłada do warstwy ulic wszystko, co węzły mają w tym kawałku mapy */
export function* rysujWezly(k: Kartka, c: ClientChunk): NaRaty<void> {
  const [x0, y0] = [c.cx * CHUNK, c.cy * CHUNK]
  for (const w of world.spis.wokol(x0, y0, x0 + CHUNK, y0 + CHUNK)) {
    yield
    const type = typWezla(w.type)!
    if (type.wiadukt) {
      jezdniaWiaduktu(k, c, w)
      continue
    }
    if (toMyto(w)) {
      rysujMyto(k, c, w)
      continue
    }
    const {w: dx, h: dy} = szkicNaMapie(w)
    const street = k.street(w.x, w.y)
    if (type.id === 'rondo-mini') {
      if (chunkAt(w.x, w.y) === c.key) k.batch.add(talerzRonda(), w.x + 0.5, ASPHALT, w.y + 0.5, Math.PI / 7)
      continue
    }
    const plyta = world.spis.plyta(w)
    const stan = `${k.high} ${street} ${dx} ${dy} ${stanPodloza(w)}`
    let done = gotowe.get(plyta)
    if (done?.stan !== stan) gotowe.set(plyta, (done = {stan, czesci: yield* new Malarz(plyta, street, k.high).maluj()}))
    const part = done.czesci.get(c.key)
    if (!part) continue
    k.batch.add(part.s, 0, 0, 0)
    for (const m of part.models) k.batch.add(m.shape, m.x, m.y, m.z, m.turn, m.scale)
    k.lamps.push(...part.lamps)
  }
}
