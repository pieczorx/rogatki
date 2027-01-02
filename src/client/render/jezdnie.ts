import {ShapeUtils, Vector2} from 'three'
import {type Dir, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey, turn, UX, UY} from '../../shared/geo.ts'
import {
  BOK,
  type Brama,
  czytaj,
  kat,
  ksztaltZalomu,
  lagodnie,
  LINIA,
  naLinii,
  type Odcinek,
  osieTorow,
  PAS,
  pasW,
  plaster,
  type Plaster,
  type Plyta,
  polacz,
  type Przekroj,
  PRZEKROJE,
  punktPlastra,
  type Ramie,
  ramiona,
  type Skret,
  srodekLuku,
  toSkrzyzowanie,
  type Zwezenie,
  zwezaSie,
  zwezenieW
} from '../../shared/pasy.ts'
import {koniecSzybkiej, type KoniecSzybkiej, skrajne, szybka as szybkaNa} from '../../shared/bariery.ts'
import {hash} from '../../shared/random.ts'
import {jestDokad} from '../../shared/konce.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {footAt, type RoadType, roadType} from '../../shared/drogi.ts'
import {toryPrzez} from '../../shared/przejazdy.ts'
import {naPrzeciw} from '../../shared/przystanki.ts'
import {dlugoscZalomu, PLASTER, punktZalomu, skrajSkosu} from '../../shared/ukos.ts'
import {przekrojWezla, typWezla} from '../../shared/wezly.ts'
import {world} from '../world.ts'
import {bariera, koniecBariery, OD_JEZDNI, otwarte, tabliceNa} from './bariery.ts'
import {type Shape, shade, type Vec} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {levelOf} from './line.ts'
import * as A from './models/miasto/autostrada.ts'
import * as U from './models/miasto/ulica.ts'
import {ASPHALT, HALF, lookOf} from './models/nawierzchnie.ts'
import {mieszany, obnizKraweznik, schodzi, ugnij, wejdzNa} from './models/styk.ts'
import {ramie} from './models/ukos.ts'
import {murawa, zimno} from './paleta.ts'
import {ASPHALTS, materialNa} from './styki.ts'
import {wysepkaNa} from './torowisko.ts'

// Rysunek dróg szerszych niż zwykła ulica. Wszystko maluje się w układzie drogi: `o` to odległość od osi w prawo, a `t`
// biegnie wzdłuż, więc ten sam przekrój wychodzi na prostej, na zwężeniu i na łuku, a linie schodzą się same.

export const WALK = 0.055
export const CURB = 0.026
export const PAINT = '#f6f3ea'
const YELLOW = '#e9b93c'
export const PAINT_UP = ASPHALT + 0.005
export const STONE = '#e2dccf'
export const SLABS = '#d0c9bc'
export const VERGE = '#a99c84'
const GRASS = '#86b84a'
const KOMUNA = '#86564f'

type Miara = number | ((t: number) => number)
const w = (m: Miara, t: number): number => (typeof m === 'number' ? m : m(t))

export interface Kartka {
  s: Shape
  /** Zbiera gotowe modele: latarnie, znaki, kosze */
  batch: {add(shape: Shape, x: number, y: number, z: number, turn?: number, scale?: number): void}
  lamps: Lamp[]
  high: boolean
  /** Miasto daje krawężniki, chodniki, zebry i latarnie */
  street(x: number, y: number): boolean
  /** W tunelu droga ma swoją niweletę, a zamiast pobocza chodnik przy ścianie. Nic tam nie rośnie i nic nie stoi. */
  tunel?: {at: Pedzel['at']; bok(b: Pedzel, edge: Miara, side: 1 | -1): void}
}

/** Wysokość gruntu pod szeroką drogą: gładko między środkami pól */
export function poziom(px: number, pz: number): number {
  const [x, z] = [Math.floor(px - 0.5), Math.floor(pz - 0.5)]
  const [u, v] = [px - 0.5 - x, pz - 0.5 - z]
  const [a, b, c, d] = [levelOf(x, z), levelOf(x + 1, z), levelOf(x, z + 1), levelOf(x + 1, z + 1)]
  return a || b || c || d ? (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v : 0
}

/** Punkt jezdni: gdzie leży z góry i ile nad gruntem */
type NadGruntem = readonly [x: number, z: number, up: number]
/** Grunt załamuje się na środkach pól, a między nimi jest lekko skręcony, więc na wzgórzu jezdnia dzieli się na takie kratki */
const KRATKA = 0.25

/** Czy grunt pod tym prostokątem jest równy, tak że wystarczy jedna płaska płyta */
function rowno(x0: number, z0: number, x1: number, z1: number): boolean {
  const [a, b] = [Math.floor(x0 - 0.5), Math.floor(z0 - 0.5)]
  const level = levelOf(a, b)
  for (let x = a; x <= Math.floor(x1 - 0.5) + 1; x++)
    for (let z = b; z <= Math.floor(z1 - 0.5) + 1; z++) if (Math.abs(levelOf(x, z) - level) > 0.002) return false
  return true
}

/** Dzieli wypukły wielokąt na paski szerokości kratki wzdłuż osi `os` */
function naPaski(poly: readonly NadGruntem[], os: 0 | 1): NadGruntem[][] {
  const at = poly.map(p => p[os])
  const [od, po] = [Math.floor(Math.min(...at) / KRATKA + 1e-6), Math.ceil(Math.max(...at) / KRATKA - 1e-6)]
  if (po - od < 2) return [[...poly]]
  const utnij = (list: readonly NadGruntem[], linia: number, znak: 1 | -1): NadGruntem[] =>
    list.flatMap((p, i) => {
      const q = list[(i + 1) % list.length]!
      const [a, b] = [(p[os] - linia) * znak, (q[os] - linia) * znak]
      const f = a / (a - b)
      const nowy = (): NadGruntem => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]
      return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [nowy()] : [])]
    })
  const out: NadGruntem[][] = []
  for (let i = od; i < po; i++) {
    const kawalek = utnij(utnij(poly, i * KRATKA, 1), (i + 1) * KRATKA, -1)
    if (kawalek.length > 2) out.push(kawalek)
  }
  return out
}

/**
 * Kładzie wypukły kawałek jezdni na gruncie. Jedna płyta przez całą szeroką drogę wisiałaby na wklęsłym zboczu nad farbą,
 * a na wypukłym chowałaby się pod trawę, więc tam idzie po kratce razem z gruntem.
 */
export function poloz(s: Shape, poly: readonly NadGruntem[], color: string): void {
  const [xs, zs] = [poly.map(p => p[0]), poly.map(p => p[1])]
  const v = ([x, z, up]: NadGruntem): Vec => [x, poziom(x, z) + up, z]
  const klin = (list: readonly NadGruntem[]): void => {
    for (let i = 2; i < list.length; i++) s.tri(v(list[0]!), v(list[i - 1]!), v(list[i]!), color)
  }
  if (rowno(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs))) klin(poly)
  else for (const pasek of naPaski(poly, 0)) for (const kratka of naPaski(pasek, 1)) klin(kratka)
}

/** Pas drogi w trakcie malowania: gdzie leży punkt (o, t) i jak gęsto dzielić łuki */
export class Pedzel {
  readonly k: Kartka
  /** `z` podaje estakada; bez niego droga leży na gruncie */
  readonly at: (o: number, t: number) => Point & {z?: number}
  /** Na ile kawałków dzieli się cała długość; 1 = prosto i płasko */
  readonly n: number

  constructor(k: Kartka, at: Pedzel['at'], n: number) {
    this.k = k
    this.at = at
    this.n = n
  }

  punkt(o: number, t: number, up: number): Vec {
    const {x, y, z = poziom(x, y)} = this.at(o, t)
    return [x, z + up, y]
  }

  #kroki(t0: number, t1: number): number {
    return Math.max(1, Math.ceil((t1 - t0) * this.n - 0.001))
  }

  /** Wstęga między odległościami `a` i `b` od osi */
  pas(a: Miara, b: Miara, t0: number, t1: number, up: number, color: string, upB = up): void {
    const n = this.#kroki(t0, t1)
    for (let i = 0; i < n; i++) {
      const [p, q] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n]
      const [a0, b0, a1, b1] = [w(a, p), w(b, p), w(a, q), w(b, q)]
      // Strome boki betonowej bariery mają z góry ledwie dwa milimetry, a i tak je widać
      if (b0 - a0 < 0.001 && b1 - a1 < 0.001) continue
      const rogi = [
        [a0, p, up],
        [b0, p, upB],
        [b1, q, upB],
        [a1, q, up]
      ] as const
      this.plat(rogi, color)
    }
  }

  /** Wypukły kawałek nawierzchni: rogi to `o`, `t` i wysokość nad drogą */
  plat(rogi: readonly (readonly [o: number, t: number, up: number])[], color: string): void {
    const at = rogi.map(([o, t]) => this.at(o, t))
    if (at.every(m => m.z === undefined)) {
      poloz(
        this.k.s,
        at.map((m, i) => [m.x, m.y, rogi[i]![2]] as const),
        color
      )
      return
    }
    // Estakada ma własną, gładką niweletę
    const v = rogi.map(r => this.punkt(...r))
    for (let i = 2; i < v.length; i++) this.k.s.tri(v[0]!, v[i - 1]!, v[i]!, color)
  }

  /** Pionowa ścianka wzdłuż drogi, licem w prawo (1) albo w lewo (-1) */
  sciana(m: Miara, t0: number, t1: number, low: number, high: number, color: string, side: 1 | -1): void {
    const n = this.#kroki(t0, t1)
    for (let i = 0; i < n; i++) {
      let [p, q] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n]
      if (side < 0) [p, q] = [q, p]
      const [mp, mq] = [w(m, p), w(m, q)]
      this.k.s.quad(this.punkt(mp, p, low), this.punkt(mq, q, low), this.punkt(mq, q, high), this.punkt(mp, p, high), color)
    }
  }

  /** Ścianka w poprzek drogi, licem do przodu (1) albo do tyłu (-1) */
  czolo(a: number, b: number, t: number, low: number, high: number, color: string, way: 1 | -1): void {
    const [p, q] = way > 0 ? [b, a] : [a, b]
    this.k.s.quad(this.punkt(p, t, low), this.punkt(q, t, low), this.punkt(q, t, high), this.punkt(p, t, high), color)
  }

  /** Wielokąt w układzie pasa: `a` w prawo, `f` do przodu, patrząc w kierunku jazdy */
  znak(c: number, t: number, way: 1 | -1, points: readonly (readonly [number, number])[], color = PAINT, up = PAINT_UP): void {
    const list = points.map(([a, f]) => this.punkt(c + a * way, t + f * way, up))
    let area = 0
    points.forEach(([a, f], i) => {
      const [b, g] = points[(i + 1) % points.length]!
      area += a * g - b * f
    })
    if (area < 0) list.reverse()
    for (let i = 2; i < list.length; i++) this.k.s.tri(list[0]!, list[i - 1]!, list[i]!, color)
  }

  /** Przerywana: równe kreski, środek każdej w środku jej odcinka */
  kreski(m: Miara, long: number, on: number, width: number, color = PAINT): void {
    const n = Math.max(1, Math.round(long))
    for (let i = 0; i < n; i++) this.pas(plus(m, -width), plus(m, width), (i + 0.5 - on / 2) / n, (i + 0.5 + on / 2) / n, PAINT_UP, color)
  }

  /** Model stojący przy drodze, przodem w stronę (fo, ft) */
  postaw(shape: Shape, o: number, t: number, fo: number, ft: number, up: number, scale = 1): void {
    const {x, y, z = poziom(x, y)} = this.at(o, t)
    const [a, b] = [this.at(o + fo * 0.01, t + ft * 0.01), {x, y}]
    this.k.batch.add(shape, x, z + up, y, Math.atan2(a.x - b.x, a.y - b.y), scale)
  }
}
const plus = (m: Miara, by: number): Miara => (typeof m === 'number' ? m + by : t => m(t) + by)

// --- Znaki na jezdni ---

const HEAD = 0.034
/** Strzałka: dokąd wolno z pasa */
export function strzalka(p: Pedzel, c: number, t: number, way: 1 | -1, skrety: ReadonlySet<Skret>): void {
  const box = (a0: number, a1: number, f0: number, f1: number): void =>
    p.znak(c, t, way, [
      [a0, f0],
      [a1, f0],
      [a1, f1],
      [a0, f1]
    ])
  const prosto = skrety.has(0)
  box(-0.011, 0.011, 0, prosto ? 0.2 : 0.11)
  if (prosto)
    p.znak(c, t, way, [
      [-HEAD, 0.2],
      [HEAD, 0.2],
      [0, 0.28]
    ])
  for (const k of [1, -1] as const) {
    if (!skrety.has(k)) continue
    box(k > 0 ? 0 : -0.052, k > 0 ? 0.052 : 0, 0.09, 0.112)
    p.znak(c, t, way, [
      [k * 0.05, 0.101 - HEAD],
      [k * 0.05, 0.101 + HEAD],
      [k * 0.1, 0.101]
    ])
  }
}
/** Pas zaraz się skończy: strzałka zjeżdża na sąsiedni */
function zjedz(p: Pedzel, c: number, t: number, way: 1 | -1, side: 1 | -1): void {
  const at = (list: readonly (readonly [number, number])[]): void =>
    p.znak(
      c,
      t,
      way,
      list.map(([a, f]) => [a * side, f] as const)
    )
  at([
    [-0.045, 0],
    [-0.023, 0],
    [-0.023, 0.1],
    [-0.045, 0.1]
  ])
  at([
    [-0.045, 0.1],
    [-0.023, 0.1],
    [0.028, 0.19],
    [0.006, 0.19]
  ])
  at([
    [-0.012, 0.2],
    [0.047, 0.165],
    [0.052, 0.26]
  ])
}

const GLYPHS: Record<string, readonly string[]> = {
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  S: ['.##', '#..', '.#.', '..#', '##.']
}
/** Napis na pasie, rozciągnięty wzdłuż, żeby dało się go przeczytać zza kierownicy */
function napis(p: Pedzel, c: number, t: number, way: 1 | -1, text: string): void {
  const [a, f] = [0.021, 0.05]
  const wide = text.length * 4 * a - a
  ;[...text].forEach((letter, i) =>
    GLYPHS[letter]!.forEach((row, r) => {
      for (let j = 0; j < 3; j++) {
        if (row[j] !== '#') continue
        const [x, y] = [-wide / 2 + (i * 4 + j) * a, (4 - r) * f]
        p.znak(c, t, way, [
          [x, y],
          [x + a, y],
          [x + a, y + f],
          [x, y + f]
        ])
      }
    })
  )
}

// --- Przekrój ---

/** Wszystko, czego przekrój potrzebuje, żeby się namalować: miejsca pasów i krawędzie w każdym punkcie */
interface Rysunek {
  p: Przekroj
  type: RoadType
  street: boolean
  /** Środek pasa `nr` */
  c(nr: number): Miara
  lewa: Miara
  prawa: Miara
  /** Długość osi, do liczenia kresek */
  long(o: number): number
  /** Ziarno losowości dla mebli i łat */
  seed: number
  /** Co jest na końcach */
  konce: {tyl: Koniec; przod: Koniec}
  /** Numer plastra wzdłuż drogi: rytm latarni nie zależy od tego, kto stawiał */
  rytm: number
  /** Ile plastrów ma cały prosty odcinek; od dziewięciu w górę nikt nie liczy */
  ile?: number
  prosta: boolean
  /** Brzegi rysuje kto inny: węzeł, od którego odchodzą łącznice */
  bezBrzegow?: boolean
  /** Strony, z których w połowie plastra dochodzi chodnik */
  chodniki?: readonly (1 | -1)[]
  /** Z których stron torowiska są wysepki i gdzie ich płotki mają przerwę na zebrę */
  przystanek?: readonly {side: 1 | -1; t: readonly [number, number]}[]
  /** Tory w poprzek drogi: który kawałek plastra zajmują w odległości `o` od osi */
  tory?: readonly ((o: number) => readonly [number, number])[]
  /** Linie zatrzymania przed torem: numer pasa i miejsce */
  linie?: readonly {nr: number; t: number}[]
  /** Dokąd od osi sięga chodnik; bez tego do brzegu pól drogi */
  skraj?: Miara
  /** Strony, po których bariera ma na tym plastrze przerwę */
  otwarte?: readonly (1 | -1)[]
  /** To, co wystaje z ziemi i samo wie, jak się kończy: rysuje się na końcu, gdy brzegi są już wygięte */
  potem?: (() => void)[]
}
/** Kawałki od `t0` do `t1`, których w odległości `o` od osi nie zajmuje tor */
function bezTorow(r: Rysunek, o: number, t0: number, t1: number): [number, number][] {
  let list: [number, number][] = [[t0, t1]]
  for (const tor of r.tory ?? []) {
    const [a, b] = tor(o)
    list = list.flatMap(([p, q]): [number, number][] =>
      a >= q || b <= p
        ? [[p, q]]
        : [
            [p, a],
            [b, q]
          ]
    )
  }
  return list.filter(([p, q]) => q - p > 0.03)
}
interface Koniec {
  /** Ile plastrów stąd jest skrzyżowanie; 9 = daleko */
  far: number
  /** Dokąd wolno z pasa o tym numerze */
  skrety: ReadonlyMap<number, ReadonlySet<Skret>>
  slepy: boolean
  /** Na końcu pasy się schodzą */
  zw: Zwezenie | null
  zebra: boolean
  /** Tuż za krawędzią jest rondo, na które wjeżdża tramwaj */
  rondo: boolean
  /** Tuż za krawędzią leży droga o innym przekroju */
  inna: boolean
  /** Za krawędzią bariera biegnie dalej, więc tu nie ma końca */
  ciag: boolean
  /** Koniec autostrady albo ekspresówki, gdy jest blisko, i kolor asfaltu, w który przechodzi */
  kres: (KoniecSzybkiej & {kolor: string | null}) | null
}
export const DALEKO: Koniec = {
  far: 9,
  skrety: new Map(),
  slepy: false,
  zw: null,
  zebra: false,
  rondo: false,
  inna: false,
  ciag: true,
  kres: null
}
/** Na tylu polach asfalt szybkiej drogi jaśnieje do zwykłego */
const ODCIEN = 5
/** Torowisko kończy się przed skrzyżowaniem i rondem, żeby auta miały gdzie skręcić */
const otwarty = (k: Koniec, p: Przekroj): boolean => k.far === 0 || (k.rondo && p.srodek === 'torowisko')

export const asphalt = (type: RoadType, street: boolean): string =>
  type.key === 'autostrada' ? '#4d505b' : type.key === 'ekspresowka' ? '#565964' : street ? '#686c79' : '#646671'
export const fast = (type: RoadType): boolean => type.key === 'autostrada' || type.key === 'ekspresowka'

/** Paski, na które rozpada się koniec buspasa: jak daleko od środka plastra i jak grube */
const ZANIK = [
  [0.05, 0.09],
  [0.2, 0.065],
  [0.33, 0.04],
  [0.44, 0.02]
] as const

/** Zebra leży tyle przed krawędzią skrzyżowania, a za nią linia zatrzymania */
const ZEBRA = [0.05, 0.21] as const
const STOP = [LINIA - 0.045, LINIA - 0.015] as const
/** Pasy, do których dochodzi chodnik, leżą na środku plastra */
const PASY = [0.33, 0.67] as const
/** Tyle plastra zajmują razem z brzegiem, na którym przerywa się wysepka i trawa na torowisku */
export const PRZERWA = [PASY[0] - 0.04, PASY[1] + 0.04] as const

export function przekrojNa(b: Pedzel, r: Rysunek): void {
  const {k} = b
  const {s} = k
  const {p, type, street, konce} = r
  const szybka = fast(type)
  const half = r.skraj ?? p.wide / 2
  const {lewa, prawa} = r
  const [od, po] = [konce.tyl, konce.przod]
  /** Odcinki `t`, które nie leżą na przejściu dla pieszych */
  const [z0, z1] = [od.far === 0 && od.zebra ? ZEBRA[1] + 0.03 : 0, po.far === 0 && po.zebra ? 1 - ZEBRA[1] - 0.03 : 1]

  // Skrzyżowanie tuż obok ma już swoje pasy, a przez ekspresówkę nie maluje się ich wcale
  const przejscie = (r.chodniki?.length ?? 0) > 0 && od.far > 0 && po.far > 0 && !szybka && p.srodek !== 'bariera' && !r.tory?.length
  const dojscie = z0 || z1 < 1 ? [] : (r.przystanek ?? [])

  // --- Środek ---
  const lewe = p.pasy.findLastIndex(q => q.way < 0)
  const dwie = lewe >= 0 && lewe < p.pasy.length - 1
  const mL: Miara = dwie ? plus(r.c(lewe), PAS / 2) : 0
  const mR: Miara = dwie ? plus(r.c(lewe + 1), -PAS / 2) : 0
  const szer = (t: number): number => w(mR, t) - w(mL, t)
  s.look({season: 'odsniezany'})
  // Przed zwykłą drogą asfalt szybkiej zmienia odcień po trochu, a nie na jednej linii
  const schodki = [od, po].some(e => e.kres?.kolor && e.kres.far < ODCIEN) ? (k.high ? 4 : 2) : 1
  const odcien = (t: number): string =>
    ([[od, t], [po, 1 - t]] as const).reduce(
      (c, [{kres}, e]) => (kres?.kolor ? mieszany(c, kres.kolor, lagodnie(Math.max(0, 1 - (kres.far + e) / ODCIEN))) : c),
      asphalt(type, street)
    )
  // Torowisko leży niżej niż jezdnia, więc pod nim nie może być asfaltu
  const pas = (a: Miara, c: Miara, t0: number, t1: number): void => {
    for (let i = 0; i < schodki; i++) {
      const [p0, p1] = [t0 + ((t1 - t0) * i) / schodki, t0 + ((t1 - t0) * (i + 1)) / schodki]
      b.pas(a, c, p0, p1, ASPHALT, odcien((p0 + p1) / 2))
    }
  }
  if (p.srodek === 'torowisko') {
    pas(lewa, mL, 0, 1)
    pas(mR, prawa, 0, 1)
    const [t0, t1] = [otwarty(od, p) ? 0.24 : 0, otwarty(po, p) ? 0.76 : 1]
    if (t0) pas(mL, mR, 0, t0)
    if (przejscie) pas(mL, mR, ...PRZERWA)
    if (t1 < 1) pas(mL, mR, t1, 1)
  } else pas(lewa, prawa, 0, 1)
  if (dwie && r.tory?.length) {
    // Przez tory nie przechodzi ani wysepka, ani bariera
    if (p.srodek === 'zielen' || p.srodek === 'torowisko') wyspaPrzyTorze(b, r, w(mL, 0.5), w(mR, 0.5), z0, z1)
    else for (const [a, c] of bezTorow(r, (w(mL, 0.5) + w(mR, 0.5)) / 2, z0, z1)) srodek(b, r, mL, mR, szer, a, c)
  } else if (dwie && przejscie) {
    srodek(b, r, mL, mR, szer, z0, PRZERWA[0])
    srodek(b, r, mL, mR, szer, PRZERWA[1], z1)
  } else if (dwie) srodek(b, r, mL, mR, szer, z0, z1)

  // --- Linie między pasami ---
  const [solidA, solidB] = [od.far === 0 ? LINIA + 0.42 : 0, po.far === 0 ? 1 - LINIA - 0.42 : 1]
  p.pasy.forEach((q, i) => {
    const next = p.pasy[i + 1]
    if (!next || next.way !== q.way) return
    const [a, c] = [r.c(i), r.c(i + 1)]
    const mid: Miara = typeof a === 'number' && typeof c === 'number' ? (a + c) / 2 : t => (w(a, t) + w(c, t)) / 2
    const gap = (t: number): number => w(c, t) - w(a, t)
    const bus = q.rodzaj !== next.rodzaj
    // Przed skrzyżowaniem ciągła, i tylko po stronie, po której się na nie wjeżdża
    const stop = q.way > 0 ? po.far === 0 : od.far === 0
    if (bus) b.pas(plus(mid, -0.013), plus(mid, 0.013), stop && q.way < 0 ? solidA : 0, stop && q.way > 0 ? solidB : 1, PAINT_UP, PAINT)
    else if (stop && r.prosta) {
      const [t0, t1] = q.way > 0 ? [1 - 0.95, 1 - LINIA + 0.02] : [LINIA - 0.02, 0.95]
      b.pas(plus(mid, -0.008), plus(mid, 0.008), t0, t1, PAINT_UP, PAINT)
    } else if (!przejscie && !dojscie.some(k => k.side === q.way)) {
      const long = r.long(w(mid, 0.5))
      const n = Math.max(1, Math.round(long))
      const on = szybka ? 0.5 : 0.36
      for (let j = 0; j < n; j++) {
        const [t0, t1] = [(j + 0.5 - on / 2) / n, (j + 0.5 + on / 2) / n]
        // Na suwaku kreski kończą się tam, gdzie nie ma już dwóch pasów
        if (Math.min(gap(t0), gap(t1)) > 0.19) b.pas(plus(mid, -0.008), plus(mid, 0.008), t0, t1, PAINT_UP, PAINT)
      }
    }
  })

  // --- Krawędzie ---
  for (const side of r.bezBrzegow ? [] : ([-1, 1] as const)) {
    const edge = side < 0 ? lewa : prawa
    const outer = r.c(side < 0 ? 0 : p.pasy.length - 1)
    // Tam, gdzie droga się zwęża, pas awaryjny znika pierwszy, a jego linia dochodzi do krawędzi
    const awaryjny: Miara = t => side * Math.min(side * w(outer, t) + PAS * 0.5, side * w(edge, t) - 0.02)
    if (p.awaryjny) b.pas(plus(awaryjny, -0.009), plus(awaryjny, 0.009), 0, 1, PAINT_UP, PAINT)
    else if (!street) b.pas(plus(edge, -side * 0.024 - 0.007), plus(edge, -side * 0.024 + 0.007), 0, 1, PAINT_UP, PAINT)
  }

  // --- Buspas, strzałki, linie zatrzymania ---
  p.pasy.forEach((q, i) => {
    const c = r.c(i)
    if (q.rodzaj === 'bus') {
      const czerwony = (t0: number, t1: number): void =>
        b.pas(plus(c, -PAS / 2 + 0.015), plus(c, PAS / 2 - 0.005), t0, t1, ASPHALT + 0.002, KOMUNA)
      czerwony(od.inna ? 0.5 : 0, po.inna ? 0.5 : 1)
      // Przed drogą bez buspasa czerwień rozpada się na coraz cieńsze paski
      for (const [jest, t] of [
        [od.inna, (x: number) => 0.5 - x],
        [po.inna, (x: number) => 0.5 + x]
      ] as const)
        if (jest) for (const [x, gruby] of ZANIK) czerwony(...rosnaco(t(x), t(x + gruby)))
      if (r.rytm % 4 === 1 && r.prosta && !przejscie && !od.zw && !po.zw) napis(b, w(c, 0.5), q.way > 0 ? 0.36 : 0.64, q.way, 'BUS')
    }
    const end = q.way > 0 ? po : od
    const along = (back: number): number => (q.way > 0 ? 1 - back : back)
    if (r.prosta && end.far === 0) {
      b.pas(plus(c, -PAS / 2 + 0.012), plus(c, PAS / 2 - 0.012), ...rosnaco(along(STOP[1]), along(STOP[0])), PAINT_UP, PAINT)
      const skrety = end.skrety.get(i)
      if (skrety?.size && q.rodzaj !== 'bus') strzalka(b, w(c, along(0.8)), along(0.86), q.way, skrety)
    } else if (przejscie || r.tory?.length) return
    else if (r.prosta && end.far === 2 && p.pasy.filter(k => k.way === q.way).length > 1 && q.rodzaj !== 'bus') {
      const skrety = end.skrety.get(i)
      if (skrety?.size) strzalka(b, w(c, 0.5), along(0.7), q.way, skrety)
    } else if (r.prosta && !dwie && r.rytm % 3 === 0 && end.far > 1) strzalka(b, w(c, 0.5), along(0.62), q.way, new Set([0]))
    // Zanikający pas pokazuje, na który zjechać
    const zw = end.zw
    const co = zw && zw.long > 4 ? 2 : 1
    if (zw && r.prosta && [-co, 0, co].includes(zw.far - Math.round(zw.long > 4 ? zw.long : 3))) {
      const [own, to] = [zw.cel[i]!, p.pasy.findIndex((k, j) => j !== i && k.way === q.way && Math.abs(zw.cel[j]! - zw.cel[i]!) < 0.05)]
      if (to >= 0 && Math.abs(p.pasy[i]!.at - p.wide / 2 - own) > Math.abs(p.pasy[to]!.at - p.wide / 2 - own))
        zjedz(b, w(c, 0.5), along(0.65), q.way, (Math.sign((p.pasy[to]!.at - p.pasy[i]!.at) * q.way) || 1) as 1 | -1)
    }
  })

  for (const {nr, t} of r.linie ?? []) {
    const c = r.c(nr)
    b.pas(plus(c, -PAS / 2 + 0.012), plus(c, PAS / 2 - 0.012), t - 0.015, t + 0.015, PAINT_UP, PAINT)
  }

  // --- Zebry z azylem ---
  const szczeble = (a: number, c: number, t0: number, t1: number): void => {
    const n = Math.max(2, Math.round((c - a - 0.05) / 0.112))
    const step = (c - a - 0.05) / n
    for (let i = 0; i < n; i++) b.pas(a + 0.025 + step * (i + 0.24), a + 0.025 + step * (i + 0.76), t0, t1, PAINT_UP, PAINT)
  }
  const zebra = (a0: number, a1: number, wyspa: readonly [number, number]): void => {
    const at = (a0 + a1) / 2
    const azyl = dwie && szer(at) > 0.2
    const parts: [number, number][] = azyl
      ? [
          [w(lewa, at), w(mL, at)],
          [w(mR, at), w(prawa, at)]
        ]
      : [[w(lewa, at), w(prawa, at)]]
    for (const [a, c] of parts) szczeble(a, c, a0, a1)
    if (azyl && p.srodek !== 'torowisko') {
      const [t0, t1] = wyspa
      b.pas(mL, mR, t0, t1, ASPHALT + 0.009, SLABS)
      for (const m of [plus(mL, 0.03), plus(mR, -0.03)]) b.pas(plus(m, -0.018), plus(m, 0.018), t0, t1, ASPHALT + 0.012, '#d9b45a')
    }
  }

  if (r.prosta && od.far === 0 && od.zebra) zebra(ZEBRA[0], ZEBRA[1], [0, ZEBRA[1] + 0.03])
  if (r.prosta && po.far === 0 && po.zebra) zebra(1 - ZEBRA[1], 1 - ZEBRA[0], [1 - ZEBRA[1] - 0.03, 1])
  if (przejscie) zebra(PASY[0], PASY[1], PRZERWA)
  else
    for (const {side, t} of dojscie) {
      const at = (t[0] + t[1]) / 2
      szczeble(...(side < 0 ? ([w(lewa, at), w(mL, at)] as const) : ([w(mR, at), w(prawa, at)] as const)), ...t)
    }

  // --- Pobocze albo chodnik ---
  for (const side of r.bezBrzegow ? [] : ([-1, 1] as const)) {
    const edge = side < 0 ? lewa : prawa
    if (k.tunel) k.tunel.bok(b, edge, side)
    else if (street) chodnik(b, r, edge, side, half)
    else pobocze(b, r, edge, side, half)
  }
  if (od.slepy && !k.tunel) koniecDrogi(b, r, -1)
  if (po.slepy && !k.tunel) koniecDrogi(b, r, 1)
  if (szybka && r.prosta && !k.tunel) tablice(b, r)
  if (k.high && street && r.prosta && !r.tory?.length) laty(b, r)
  s.look()
}
const rosnaco = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a])

/** To, co leży między kierunkami */
function srodek(b: Pedzel, r: Rysunek, mL: Miara, mR: Miara, szer: (t: number) => number, z0: number, z1: number): void {
  const {k} = b
  const {s} = k
  const {p, rytm, seed} = r
  const [t0, t1] = [z0 || (otwarty(r.konce.tyl, p) ? 0.24 : 0), z1 < 1 ? z1 : otwarty(r.konce.przod, p) ? 0.76 : 1]
  if (p.srodek === 'linia') {
    const [a, c] = r.chodniki?.length ? [z0, z1] : [0, 1]
    for (const m of [-0.016, 0.016]) b.pas(plus(mL, m - 0.007), plus(mL, m + 0.007), a, c, PAINT_UP, PAINT)
    return
  }
  // Tam, gdzie wysepka robi się za wąska, zostaje z niej sama farba
  const least = p.srodek === 'bariera' ? 0.075 : 0.13
  let [a, c] = [t0, t1]
  while (a < c && szer(a) < least) a += 1 / 24
  while (c > a && szer(c) < least) c -= 1 / 24
  for (const [p0, p1] of [
    [t0, a],
    [c, t1]
  ] as const) {
    if (p1 - p0 < 0.01) continue
    if (szer((p0 + p1) / 2) < 0.03) b.pas(plus(mL, -0.008), plus(mL, 0.008), p0, p1, PAINT_UP, PAINT)
    else {
      b.pas(plus(mL, 0.002), plus(mL, 0.016), p0, p1, PAINT_UP, PAINT)
      b.pas(plus(mR, -0.016), plus(mR, -0.002), p0, p1, PAINT_UP, PAINT)
      // Powierzchnia wyłączona z ruchu: skośne pasy, na których i tak ktoś stoi
      const n = Math.ceil((p1 - p0) / 0.11)
      for (let i = 0; i < n; i++) {
        const t = p0 + ((p1 - p0) * (i + 0.5)) / n
        const [l, q] = [w(mL, t) + 0.016, w(mR, t) - 0.016]
        if (q - l > 0.02)
          s.quad(b.punkt(l, t - 0.03, PAINT_UP), b.punkt(q, t, PAINT_UP), b.punkt(q, t + 0.03, PAINT_UP), b.punkt(l, t, PAINT_UP), PAINT)
      }
    }
  }
  if (c - a < 0.02) return
  const nos = (t: number, way: 1 | -1, up: number, color: string): void => {
    if (t > 0.001 && t < 0.999) b.czolo(w(mL, t), w(mR, t), t, ASPHALT, up, color, way)
  }
  if (p.srodek === 'bariera') {
    const os: Miara = t => (w(mL, t) + w(mR, t)) / 2
    const ring = [
      [-0.034, ASPHALT],
      [-0.013, 0.07],
      [-0.011, 0.125],
      [0.011, 0.125],
      [0.013, 0.07],
      [0.034, ASPHALT]
    ] as const
    ring.slice(1).forEach(([m, up], i) => {
      const [n, low] = ring[i]!
      b.pas(plus(os, n), plus(os, m), a, c, low, i === 2 ? '#dcd8cd' : i % 2 ? '#cec9be' : '#c4bfb4', up)
    })
    nos(a, -1, 0.1, '#c4bfb4')
    nos(c, 1, 0.1, '#c4bfb4')
    // Kto jedzie prosto na czoło bariery, widzi pasiastą poduszkę i znak, z której strony ją minąć
    if (r.prosta && !r.tory?.length)
      for (const [t, way, e] of [
        [a, -1, r.konce.tyl],
        [c, 1, r.konce.przod]
      ] as const)
        if (e.zw && t > 0.001 && t < 0.999) b.postaw(A.poduszka(0), w(os, t), t + way * 0.06, 0, way, ASPHALT)
    if (rytm % 2 === 0) b.pas(plus(os, -0.0125), plus(os, 0.0125), 0.47, 0.53, 0.127, YELLOW)
    // Na zwężeniu latarnia zasłoniłaby poduszkę i znak
    const zweza = [r.konce.tyl, r.konce.przod].some(e => e.zw && e.zw.far < e.zw.long)
    if (rytm % 5 === 2 && r.prosta && !r.tory?.length && !zweza) latarnia(b, w(os, 0.5), 0.5, 0, 0.12, [-1, 1])
    return
  }
  const tor = p.srodek === 'torowisko'
  const up = tor ? 0.05 : WALK
  const zielen = (color: string): string => {
    if (k.tunel) return tor ? '#8d857c' : SLABS
    const {x, y} = b.at((w(mL, 0.5) + w(mR, 0.5)) / 2, 0.5)
    return murawa(color, Math.floor(x), Math.floor(y))
  }
  // Krawężnik dookoła wyspy
  b.pas(mL, plus(mL, CURB), a, c, up + 0.004, STONE)
  b.pas(plus(mR, -CURB), mR, a, c, up + 0.004, STONE)
  b.sciana(mL, a, c, ASPHALT, up + 0.004, shade(STONE, 0.82), -1)
  b.sciana(mR, a, c, ASPHALT, up + 0.004, shade(STONE, 0.82), 1)
  nos(a, -1, up + 0.004, shade(STONE, 0.85))
  nos(c, 1, up + 0.004, shade(STONE, 0.85))
  if (tor) {
    b.sciana(plus(mL, CURB), a, c, 0.012, up + 0.004, shade(STONE, 0.7), 1)
    b.sciana(plus(mR, -CURB), a, c, 0.012, up + 0.004, shade(STONE, 0.7), -1)
    s.look({season: 'trawa'})
    b.pas(plus(mL, CURB), plus(mR, -CURB), a, c, 0.014, zielen('#7da949'))
    s.look({season: 'odsniezany'})
    // Jezdnia na końcu torowiska leży wyżej niż trawa, więc widać jej brzeg
    for (const [t, way] of [
      [a, 1],
      [c, -1]
    ] as const)
      if (t > 0.001 && t < 0.999) b.czolo(w(mL, t), w(mR, t), t, 0, ASPHALT, shade(asphalt(r.type, r.street), 0.8), way)
    return
  }
  s.look({season: 'trawa'})
  b.pas(plus(mL, CURB), plus(mR, -CURB), a, c, up, zielen(GRASS))
  s.look({season: 'odsniezany'})
  if (!k.high || !r.prosta || r.chodniki?.length || r.tory?.length || szer(0.5) < 0.2) return
  const mid = (w(mL, 0.5) + w(mR, 0.5)) / 2
  if (rytm % 4 === 2 && r.konce.tyl.far && r.konce.przod.far) latarnia(b, mid, 0.5, 0, up, [-1, 1])
  else if (r.konce.tyl.far > 0 && r.konce.przod.far > 0) {
    const v = hash(seed, 5)
    if (szer(0.5) > 0.36 && v % 3 === 0) b.postaw(drzewko(v >>> 4, b.at(mid, 0.5)), mid, 0.5, 1, 0, up - 0.004, 0.95)
    else if (v % 5 < 3)
      for (const t of [0.25, 0.75]) {
        const {x, y} = b.at(mid + (((v >>> 3) % 5) - 2) * 0.012, t)
        s.look({season: 'trawa', sway: 0.15, hue: (v + (t > 0.5 ? 7 : 0)) & 31})
        s.ico(x, poziom(x, y) + up + 0.05, y, 0.07 + ((v >>> 6) % 4) * 0.008, zielen(['#5f9a3f', '#6fa845', '#7fb24b'][(v >>> 9) % 3]!), {
          squash: 0.85
        })
        s.look({season: 'odsniezany', sway: 0})
      }
  }
}

type Wielokat = readonly (readonly [number, number])[]
/** Część wielokąta (o, t), w której `ile` nie jest ujemne; `ile` musi być liniowe */
function przytnij(poly: Wielokat, ile: (o: number, t: number) => number): Wielokat {
  return poly.flatMap((a, i): Wielokat => {
    const b = poly[(i + 1) % poly.length]!
    const [p, q] = [ile(...a), ile(...b)]
    const f = p / (p - q)
    return [...(p >= 0 ? [a] : []), ...(p * q < 0 ? [[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as const] : [])]
  })
}

/** Zieleniec albo torowisko, przez które na ukos przechodzi tor: kończy się równo z płytami, a nie schodkiem co pole */
function wyspaPrzyTorze(b: Pedzel, r: Rysunek, mL: number, mR: number, z0: number, z1: number): void {
  const {s} = b.k
  const tor = r.p.srodek === 'torowisko'
  const up = (tor ? 0.05 : WALK) + 0.004
  const [grunt, trawa] = [tor ? 0.012 : ASPHALT, tor ? 0.014 : WALK]
  const maluj = (poly: Wielokat, high: number, color: string): void => {
    if (poly.length > 2)
      b.plat(
        poly.map(([o, t]) => [o, t, high] as const),
        color
      )
  }
  const {x, y} = b.at((mL + mR) / 2, 0.5)
  const zielen = murawa(tor ? '#7da949' : GRASS, Math.floor(x), Math.floor(y))
  const prostokat = (o0: number, o1: number): Wielokat => [
    [o0, z0],
    [o1, z0],
    [o1, z1],
    [o0, z1]
  ]
  // Wolne kawałki: to, co leży przed każdym torem i za nim
  let wolne: {poly: Wielokat; trawnik: Wielokat}[] = [{poly: prostokat(mL, mR), trawnik: prostokat(mL + CURB, mR - CURB)}]
  for (const t of r.tory ?? []) {
    const od = (o: number, at: number): number => t(o)[0] - at
    const po = (o: number, at: number): number => at - t(o)[1]
    const [odT, poT] = [(o: number, at: number): number => od(o, at) - CURB, (o: number, at: number): number => po(o, at) - CURB]
    if (tor)
      maluj(
        przytnij(
          przytnij(prostokat(mL, mR), (o, at) => -od(o, at)),
          (o, at) => -po(o, at)
        ),
        ASPHALT,
        asphalt(r.type, r.street)
      )
    wolne = wolne.flatMap(k => [
      {poly: przytnij(k.poly, od), trawnik: przytnij(k.trawnik, odT)},
      {poly: przytnij(k.poly, po), trawnik: przytnij(k.trawnik, poT)}
    ])
  }
  for (const {poly, trawnik} of wolne) {
    if (poly.length < 3) continue
    s.look({season: 'odsniezany'})
    // Krawężnik to cały kawałek, a trawa leży na nim, mniejsza o jego szerokość
    if (tor) {
      // Trawa na torowisku leży niżej niż krawężnik, więc widać tylko jego brzeg
      poly.forEach((a, i) => {
        const c = poly[(i + 1) % poly.length]!
        const [f, g] = [trawnik[i] ?? trawnik.at(-1), trawnik[(i + 1) % poly.length] ?? trawnik.at(-1)]
        if (!f || !g || (Math.abs(a[1] - c[1]) < 1e-6 && (a[1] < 0.001 || a[1] > 0.999))) return
        s.quad(b.punkt(...a, up), b.punkt(...c, up), b.punkt(...g, up), b.punkt(...f, up), STONE)
      })
    } else maluj(poly, up, STONE)
    poly.forEach((a, i) => {
      const c = poly[(i + 1) % poly.length]!
      if (Math.abs(a[1] - c[1]) < 1e-6 && (a[1] < 0.001 || a[1] > 0.999)) return
      s.quad(b.punkt(...c, grunt), b.punkt(...a, grunt), b.punkt(...a, up), b.punkt(...c, up), shade(STONE, 0.82))
    })
    s.look({season: 'trawa'})
    maluj(trawnik, tor ? trawa : up + 0.001, zielen)
    s.look({season: 'odsniezany'})
  }
}

/** Latarnia, której światło pada na jezdnię po podanych stronach */
function latarnia(b: Pedzel, o: number, t: number, grand: 0 | 1, up: number, sides: readonly number[]): void {
  if (b.k.tunel) return
  for (const side of sides) {
    b.postaw(U.streetLamp(grand), o, t, side, 0, up)
    const {x, y, z} = b.at(o + side * (grand ? 0.05 : U.LAMP_REACH), t)
    b.k.lamps.push({x, z: y, r: 2.1, color: '#ffb260', power: 1.5, ...(z && {y: z + 0.5})})
  }
}

/** Uliczne drzewko, które w tym miejscu miałoby szansę urosnąć */
export const drzewko = (v: number, {x, y}: Point): Shape => (zimno(Math.floor(x), Math.floor(y)) ? U.grateSpruce(v) : U.grateTree(v))

function chodnik(b: Pedzel, r: Rysunek, edge: Miara, side: 1 | -1, half: Miara): void {
  const {k} = b
  const {s} = k
  const inner = plus(edge, side * CURB)
  const out: Miara = typeof half === 'number' ? side * half : t => side * half(t)
  const [lo, hi] = side > 0 ? [edge, inner] : [inner, edge]
  const srodkiem = (w(edge, 0.5) + w(out, 0.5)) / 2
  const tor = r.tory?.map(t => t(srodkiem)).find(([a, c]) => c > 0 && a < 1)
  if (tor) {
    // Tam, gdzie chodnik przecina tor, leży równo z jezdnią
    const wolne = bezTorow(r, srodkiem, 0, 1)
    const zajete: [Miara, Miara] = side > 0 ? [edge, out] : [out, edge]
    b.pas(...zajete, 0, 1, ASPHALT, asphalt(r.type, true))
    b.sciana(out, 0, 1, -0.3, ASPHALT, '#8f887c', side)
    for (const [t0, t1] of wolne) {
      b.pas(...zajete, t0, t1, WALK, SLABS)
      b.pas(lo, hi, t0, t1, WALK + 0.004, STONE)
      b.sciana(edge, t0, t1, ASPHALT - 0.01, WALK + 0.004, shade(STONE, 0.82), -side as 1 | -1)
      b.sciana(out, t0, t1, ASPHALT, WALK, '#8f887c', side)
      for (const [t, way] of [
        [t0, -1],
        [t1, 1]
      ] as const)
        if (t > 0.001 && t < 0.999) b.czolo(w(zajete[0], t), w(zajete[1], t), t, ASPHALT, WALK + 0.002, shade(STONE, 0.85), way)
    }
    return
  }
  b.pas(lo, hi, 0, 1, WALK + 0.004, STONE)
  b.sciana(edge, 0, 1, ASPHALT - 0.01, WALK + 0.004, shade(STONE, 0.82), -side as 1 | -1)
  b.sciana(out, 0, 1, -0.3, WALK, '#8f887c', side)
  const wide = (t: number): number => Math.abs(w(out, t) - w(inner, t))
  // Zakręt jednopolowej ulicy obraca się wokół rogu pola, więc od środka chodnik nie ma tam żadnej długości
  const dlugo = Math.max(0.12, r.long(w(out, 0.5)))
  const n = Math.round(dlugo / 0.12)
  const m = Math.max(1, Math.round(wide(0.5) / 0.1))
  if (!k.high) b.pas(side > 0 ? inner : out, side > 0 ? out : inner, 0, 1, WALK, SLABS)
  else {
    b.pas(side > 0 ? inner : out, side > 0 ? out : inner, 0, 1, WALK - 0.005, shade(SLABS, 0.72))
    const g = 0.0035
    // Wzdłuż mierzy się częścią plastra, a łuk jest dłuższy od prostej
    const gt = g / dlugo
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const h = hash(r.seed * 31 + i, j, side + 91)
        const o =
          (f: number, by: number): Miara =>
          t =>
            w(inner, t) + (w(out, t) - w(inner, t)) * f + side * by
        const [p, q] = [o(j / m, g), o((j + 1) / m, -g)]
        const [t0, t1] = [i / n + gt, (i + 1) / n - gt]
        const c = shade(SLABS, 0.93 + (h % 7) * 0.02)
        const up = h % 53 ? WALK : WALK - 0.004
        const [a, d] = side > 0 ? [p, q] : [q, p]
        s.quad(b.punkt(w(a, t0), t0, up), b.punkt(w(d, t0), t0, up), b.punkt(w(d, t1), t1, up), b.punkt(w(a, t1), t1, up), c)
      }
  }
  const zajete = r.chodniki?.includes(side) || r.przystanek?.some(k => k.side === side)
  if (!r.prosta || r.konce.tyl.far === 0 || r.konce.przod.far === 0 || zajete || r.tory?.length) return
  const {rytm} = r
  if ((rytm & 1) === (side > 0 ? 0 : 1)) latarnia(b, w(inner, 0.5) + side * 0.03, 0.5, 0, WALK, [-side])
  if (!k.high) return
  const h = hash(r.seed, side, 67)
  const v = h >>> 9
  const far = w(inner, 0.5) + side * Math.min(0.13, wide(0.5) * 0.55)
  const what = h % 100
  // Na szerokim chodniku rośnie szpaler, a na wąskim stoi to, co się zmieści
  if (wide(0.5) > 0.3 && (rytm & 1) !== (side > 0 ? 0 : 1)) b.postaw(drzewko(v, b.at(far, 0.5)), far, 0.5, -side, 0, WALK)
  else if (what < 12) b.postaw(U.benchAndBin(v), far, 0.22, -side, 0, WALK)
  else if (what < 22) b.postaw(U.planter(v), far, 0.22, -side, 0, WALK)
  else if (what < 28) b.postaw(U.adPillar(v), far, 0.78, -side, 0, WALK)
  else if (what < 32) b.postaw(U.hydrant(v), far, 0.78, -side, 0, WALK)
}

function pobocze(b: Pedzel, r: Rysunek, edge: Miara, side: 1 | -1, half: Miara): void {
  const reach = fast(r.type) ? 0.13 : 0.08
  // Aleja schodząca się do drogi z boku osi przenosi obie krawędzie na tę samą stronę
  const out: Miara = t => side * Math.min(w(half, t), side * w(edge, t) + reach)
  const [lo, hi] = side > 0 ? [edge, out] : [out, edge]
  b.pas(lo, hi, 0, 1, side > 0 ? 0.024 : 0.012, VERGE, side > 0 ? 0.012 : 0.024)
  b.sciana(out, 0, 1, -0.3, 0.012, '#8f8a62', side)
  if (!fast(r.type)) {
    const slupek = r.prosta && r.rytm % 2 === 0 && !r.chodniki?.includes(side) && !r.tory?.length
    if (slupek) b.postaw(U.roadPost(0), w(out, 0.5), 0.5, 0, 1, 0.01)
    return
  }
  // Bariera kończy się przed skrzyżowaniem, żeby nie zasłaniać tego, kto i tak nie patrzy
  const [tyl, przod] = [r.konce.tyl, r.konce.przod]
  const [od, po] = [tyl.far === 0 ? 0.4 : tyl.ciag ? 0 : 0.04, przod.far === 0 ? 0.6 : przod.ciag ? 1 : 0.96]
  const m: Miara = t => w(edge, t) + side * OD_JEZDNI
  const rysuj = (): void => {
    if (r.otwarte?.includes(side)) return
    let kawalki = bezTorow(r, w(m, 0.5), od, po)
    if (r.chodniki?.includes(side))
      kawalki = kawalki.flatMap(([a, c]): [number, number][] => [
        [a, Math.min(c, 0.3)],
        [Math.max(a, 0.7), c]
      ])
    for (const [t0, t1] of kawalki) {
      if (t1 - t0 < 0.03) continue
      const [konczyOd, konczyPo] = [t0 > 0.001, t1 < 0.999]
      bariera(b, m, side, t0, t1, r.long(w(m, 0.5)), konczyOd, konczyPo)
      // Tabliczkę widzi tylko ten, kto na tę barierę jedzie: po prawej stronie ruch idzie do przodu, po lewej do tyłu
      if (r.prosta && (side > 0 ? konczyOd : konczyPo)) koniecBariery(b, m, side, side > 0 ? t0 + 0.06 : t1 - 0.06, side > 0 ? -1 : 1)
    }
  }
  if (r.potem) r.potem.push(rysuj)
  else rysuj()
  if (r.tory?.length) return
  if (r.rytm % 5 === 0 && r.prosta && !od && po === 1 && r.p.srodek !== 'bariera')
    latarnia(b, w(edge, 0.5) + side * 0.11, 0.5, 0, 0.01, [-side])
}

/** Tablice „autostrada” i „koniec autostrady” po prawej stronie tych, którzy je czytają */
function tablice(b: Pedzel, r: Rysunek): void {
  for (const [e, way] of [
    [r.konce.tyl, -1],
    [r.konce.przod, 1]
  ] as const)
    for (const {kind, wjazd} of tabliceNa(r.type.key, e.kres, r.ile ?? 9, !!e.kres?.za && szybkaNa(e.kres.za.surface))) {
      const side = wjazd ? -way : way
      const t = way > 0 ? 0.72 : 0.28
      const edge = w(side < 0 ? r.lewa : r.prawa, t)
      const skraj = r.p.wide / 2 + 0.03
      const o = side * Math.min(side * edge + (r.street ? 0.13 : 0.18), skraj)
      b.postaw(A.tablica(kind), o, t, 0, wjazd ? way : -way, r.street ? WALK : 0)
    }
}

/** Droga urywa się w polu */
function koniecDrogi(b: Pedzel, r: Rysunek, way: 1 | -1): void {
  const t = way > 0 ? 1 : 0
  const [a, c] = [w(r.lewa, t), w(r.prawa, t)]
  b.pas(a, c, ...rosnaco(t, t - way * 0.035), ASPHALT + 0.02, STONE)
  b.czolo(a, c, t, -0.1, ASPHALT + 0.02, '#a49d90', way)
  b.czolo(a, c, t - way * 0.035, ASPHALT, ASPHALT + 0.02, shade(STONE, 0.85), -way as 1 | -1)
  const n = Math.max(1, Math.round((c - a) / 0.75))
  for (let i = 0; i < n; i++) b.postaw(U.roadEnd(0), a + ((c - a) * (i + 0.5)) / n, t - way * 0.09, 0, -way, ASPHALT)
}

/** Każda kolejna ekipa miała inny odcień asfaltu */
function laty(b: Pedzel, r: Rysunek): void {
  const h = hash(r.seed, 3, 31)
  if (h % 4) return
  const i = (h >>> 4) % r.p.pasy.length
  const c = w(r.c(i), 0.5) + (((h >>> 7) % 9) - 4) * 0.012
  const [a, f] = [0.05 + ((h >>> 11) % 5) * 0.01, 0.06 + ((h >>> 14) % 6) * 0.016]
  b.pas(c - a, c + a, 0.5 - f, 0.5 + f, ASPHALT + 0.0015, '#3f424c')
  b.pas(
    c - a + 0.008,
    c + a - 0.008,
    0.5 - f + 0.008,
    0.5 + f - 0.008,
    ASPHALT + 0.0025,
    ['#50535e', '#757986', '#595c67'][(h >>> 18) % 3]!
  )
}

// --- Plaster ---

const przelot = (q: Plaster, i: number, d: Dir): Point => {
  const r = turn(q.dir, 2)
  return {x: q.x + DX[r] * i + DX[d], y: q.y + DY[r] * i + DY[d]}
}

/** Pola pod całym plastrem prostej drogi */
const konczy = ({x, y, dir, przekroj}: Plaster): Point[] => {
  const r = turn(dir, 2)
  return Array.from({length: przekroj.wide}, (_, i) => ({x: x + DX[r] * i, y: y + DY[r] * i}))
}

/** Co czeka na końcu plastra w stronę `d` */
function koniec(q: Plaster, d: Dir, street: boolean, ulica: (x: number, y: number) => boolean = () => street): Koniec {
  const {przekroj: p} = q
  const front = d === q.dir
  const code = world.pasy(q.x, q.y)
  let far = 0
  let [x, y] = [q.x, q.y]
  while (far < 3 && world.pasy(x + DX[d], y + DY[d]) === code) {
    far++
    x += DX[d]
    y += DY[d]
  }
  const here: Plaster = {...q, x, y}
  let blok: Point | null = null
  const skos = isDiagonal(d)
  // Skos dochodzi najwyżej do załamania, a z boku nic do niego nie dochodzi
  for (let i = 0; i < p.wide && !blok && !skos; i++) {
    const n = przelot(here, i, d)
    if (world.road(n.x, n.y) & (1 << opposite(d)) && toSkrzyzowanie(world, n.x, n.y)) blok = n
  }
  const skrety = new Map<number, Set<Skret>>()
  if (blok && far < 3) {
    const plyta = world.mapa.ziemia(x, y)
    for (const o of plyta?.odcinki ?? []) {
      if (o.wyjazd !== d) continue
      skrety.set(o.nr, new Set(world.mapa.dalej(o).map(k => k.skret)))
    }
  }
  const za = czytaj(world.pasy(q.x + DX[d], q.y + DY[d]))
  return {
    far: blok ? far : 9,
    skrety,
    slepy: (front ? q.slepy.przod : q.slepy.tyl) && !jestDokad(world, konczy(q), d),
    zw: front ? q.przod : q.tyl,
    zebra: blok !== null && street,
    rondo: !skos && typWezla(world.spis.ziemia(q.x + DX[d], q.y + DY[d])?.type ?? '')?.rondo !== undefined,
    inna: za ? 'przekroj' in za && za.przekroj.id !== p.id : world.road(q.x + DX[d], q.y + DY[d]) !== 0,
    ...(szybkaNa(world.surface(q.x, q.y)) && !skos ? zaSzybka(q, d, ulica) : {ciag: true, kres: null})
  }
}

/** Dokąd prowadzi szybka droga: czy bariera ma za krawędzią dalszy ciąg i w jaki asfalt przechodzi */
function zaSzybka(q: Plaster, d: Dir, ulica: (x: number, y: number) => boolean): Pick<Koniec, 'ciag' | 'kres'> {
  const r = turn(q.dir, 2)
  const kres = koniecSzybkiej(widok, q, q.przekroj, r, d)
  const n = Array.from({length: q.przekroj.wide}, (_, i) => i)
    .filter(i => hasDir(world.road(q.x + DX[r] * i, q.y + DY[r] * i), d))
    .map(i => przelot(q, i, d))[0]
  const wezel = n && world.spis.ziemia(n.x, n.y)
  const ciag =
    n !== undefined && (wezel ? typWezla(wezel.type)?.rondo === undefined : szybkaNa(world.surface(n.x, n.y)) && !ulica(n.x, n.y))
  if (!kres) return {ciag, kres}
  const {za} = kres
  const typ = za && roadType(za.surface)
  if (!typ || !ASPHALTS.has(typ.key)) return {ciag, kres: {...kres, kolor: null}}
  const kolor = asphalt(typ, ulica(za.x, za.y))
  // Dwie szybkie drogi spotykają się w pół drogi między swoimi odcieniami, a zwykła zostaje taka, jaka była
  const moj = asphalt(roadType(world.surface(q.x, q.y)), ulica(q.x, q.y))
  return {ciag, kres: {...kres, kolor: fast(typ) ? mieszany(moj, kolor, 0.5) : kolor}}
}
export const widok: Parameters<typeof koniecSzybkiej>[0] = {
  road: (x, y) => world.road(x, y),
  surface: (x, y) => world.surface(x, y),
  pasy: (x, y) => world.pasy(x, y),
  ramiona: (x, y) => world.mapa.ziemia(x, y)?.ramiona ?? []
}

/** Pół jezdni zwykłej drogi, do której dochodzi szeroka */
export const zwykla = (x: number, y: number, street: boolean): number => (street ? HALF : lookOf(world.surface(x, y)).half)

/** Od skrajnego pasa do krawężnika na wjeździe, który rysuje rondo albo węzeł na polu (x, y) */
function poboczeWjazdu(x: number, y: number, dwupasowy: boolean): number | null {
  const w = world.spis.ziemia(x, y)
  if (!w || !dwupasowy) return null
  const p = w.type === 'estakada' ? przekrojWezla(w.przekroj)! : typWezla(w.type)!.grupa === 'rondo' ? ALEJA : SZYBKA
  return p.half - Math.max(...p.pasy.map(q => Math.abs(q.at - p.wide / 2)))
}
const [ALEJA, SZYBKA] = ['2+2', '2+2-bariera'].map(key => PRZEKROJE.find(p => p.key === key)!) as [Przekroj, Przekroj]

function brzeg(q: Plaster, z: Zwezenie, front: boolean, side: -1 | 1, street: boolean): number {
  const d = front ? q.dir : opposite(q.dir)
  const list: number[] = []
  for (let i = 0; i < q.przekroj.wide; i++) {
    const n = przelot(q, i, d)
    const [x, y] = [n.x + DX[d] * z.far, n.y + DY[d] * z.far]
    if (!(world.road(x, y) & (1 << opposite(d)))) continue
    const s = czytaj(world.pasy(x, y))
    const os = i + 0.5 - q.przekroj.wide / 2
    if (s?.rola === 'prosta') {
      const same = s.dir === q.dir
      const axis = same ? os - s.kol - 0.5 + s.przekroj.wide / 2 : os + s.kol + 0.5 - s.przekroj.wide / 2
      list.push(axis + side * s.przekroj.half)
    } else if (!s) list.push(os + side * zwykla(x, y, street))
    else if (s.rola === 'wezel') {
      // Tak samo szeroko rysuje swój wjazd rondo i węzeł
      const [skrajny, dwa] = [side < 0 ? Math.min(...z.cel) : Math.max(...z.cel), new Set(z.cel.map(o => o.toFixed(2))).size > 2]
      list.push(skrajny + side * (poboczeWjazdu(x, y, dwa) ?? zwykla(q.x, q.y, street) - BOK))
    }
  }
  const own = side * q.przekroj.half
  return list.length ? (side < 0 ? Math.min(...list) : Math.max(...list)) : own
}

/** Wysepki w środku plastra: jedna albo po jednej przy każdym torze. Przerwa w płotku leży zawsze po lewej ręce wysiadających. */
function przystanekPrzy({przekroj, dir, x, y}: Pick<Plaster, 'przekroj' | 'dir' | 'x' | 'y'>): NonNullable<Rysunek['przystanek']> {
  if (isDiagonal(dir)) return []
  const r = turn(dir, 2)
  const strony = osieTorow(przekroj).flatMap(o => {
    const os = (przekroj.wide - 1) / 2 + o
    const s = wysepkaNa(x + DX[r] * os, y + DY[r] * os)
    return s ? [s.side, ...(naPrzeciw(world, s) ? [opposite(s.side)] : [])] : []
  })
  return ([-1, 1] as const)
    .filter(side => strony.includes(side > 0 ? r : opposite(r)))
    .map(side => ({side, t: side > 0 ? [0.65, 0.89] : [0.11, 0.35]}))
}

/** Strony, z których do plastra dochodzi chodnik. Wysepka przystanku ma już własną zebrę. */
function chodnikiPrzy({przekroj, dir, x, y}: Pick<Plaster, 'przekroj' | 'dir' | 'x' | 'y'>): (1 | -1)[] {
  const r = turn(dir, 2)
  if (isDiagonal(dir) || przystanekPrzy({przekroj, dir, x, y}).length) return []
  return ([-1, 1] as const).filter(side => {
    const [n, d] = side < 0 ? [0, opposite(r)] : [przekroj.wide - 1, r]
    const [tx, ty] = [x + DX[r] * n, y + DY[r] * n]
    return hasDir(world.road(tx, ty), d) && footAt(world, tx + DX[d], ty + DY[d])
  })
}

/** Czy na tym polu piesi przechodzą przez torowisko w środku alei */
export function pasyPrzezTory(x: number, y: number): boolean {
  const q = plaster(world, x, y)
  if (q?.przekroj.srodek !== 'torowisko' || !chodnikiPrzy(q).length) return false
  return koniec(q, q.dir, false).far > 0 && koniec(q, opposite(q.dir), false).far > 0
}

/** Krawędź jezdni plastra w każdym jego miejscu, razem z tym, jak schodzi się do sąsiada */
function krawedz(q: Plaster, side: -1 | 1, street: boolean): Miara {
  const own = side * q.przekroj.half
  if (!zwezaSie(q)) return own
  const [f, g] = [q.przod && brzeg(q, q.przod, true, side, street), q.tyl && brzeg(q, q.tyl, false, side, street)]
  return t => own + (f === null ? 0 : (f - own) * zwezenieW(q.przod, t, true)) + (g === null ? 0 : (g - own) * zwezenieW(q.tyl, t, false))
}

const puste = new Map<number, number>()
for (const event of ['tiles', 'chunk', 'reset'] as const) world.on(event, () => puste.clear())

/**
 * Ile wolnej ziemi jest między jezdnią a środkiem pola drogi, która w tym miejscu się zwęża. Ujemne, gdy jezdnia leży na
 * tym polu: tam, gdzie jej nie ma, rośnie trawa, a nie klepisko.
 */
export function obokJezdni(x: number, y: number): number {
  const code = world.pasy(x, y)
  if (!code) return -1
  const key = tileKey(x, y)
  const znane = puste.get(key)
  if (znane !== undefined) return znane
  const z = czytaj(code)
  // W mieście resztę pola zajmuje chodnik
  const ulica = roadType(world.surface(x, y)).city === true && world.townAt(x, y) !== undefined
  const q = z?.rola === 'prosta' && z.przekroj.wide > 1 && !ulica ? plaster(world, x, y) : null
  let ile = -1
  if (q && z?.rola === 'prosta' && zwezaSie(q)) {
    const o = z.kol + 0.5 - z.przekroj.wide / 2
    ile = Math.max(w(krawedz(q, -1, false), 0.5) - o, o - w(krawedz(q, 1, false), 0.5))
  }
  puste.set(key, ile)
  return ile
}

/** Krzaki w klinie, który zostaje obok zwężającej się drogi: tam nikt niczego nie zbuduje */
function zielenKlina(k: Kartka, q: Plaster): void {
  if (!k.high || !zwezaSie(q)) return
  const r = turn(q.dir, 2)
  for (let i = 0; i < q.przekroj.wide; i++) {
    const [x, y] = [q.x + DX[r] * i, q.y + DY[r] * i]
    if (obokJezdni(x, y) < 0.62) continue
    const h = hash(x, y, 83)
    k.s.look({season: 'trawa', sway: 0.15, hue: h & 31})
    for (let n = 0; n < (h % 4 === 3 ? 0 : 1 + (h % 3)); n++) {
      const g = hash(x, y, 84 + n)
      const [px, pz, size] = [x + 0.25 + ((g & 63) / 63) * 0.5, y + 0.25 + (((g >>> 6) & 63) / 63) * 0.5, 0.09 + ((g >>> 12) & 7) * 0.012]
      k.s.ico(px, poziom(px, pz) + size * 0.55, pz, size, murawa(['#5f9a3f', '#6fa845', '#7fb24b'][g % 3]!, x, y), {squash: 0.8})
    }
    k.s.look({season: 'odsniezany', sway: 0})
  }
}

export function rysujPlaster(k: Kartka, x: number, y: number): void {
  const q = plaster(world, x, y)!
  const {przekroj: p, dir} = q
  const type = roadType(world.surface(q.x, q.y))
  const street = k.street(q.x, q.y)
  const gory = [0, 1].some(i => levelOf(x + DX[dir] * i, y + DY[dir] * i) || levelOf(x - DX[dir] * i, y - DY[dir] * i))
  const b = new Pedzel(k, k.tunel?.at ?? ((o, t) => punktPlastra(q, o, t)), zwezaSie(q) ? 8 : gory || k.tunel ? 4 : 1)
  const long = isDiagonal(dir) ? PLASTER : 1
  const tory = (['rail', 'tram'] as const).flatMap(layer =>
    toryPrzez(world, q.x, q.y, layer).flatMap(({t, skos}) => {
      // Tyle wzdłuż drogi zajmują szyny z płytami, a przy kolei jeszcze miejsce na rogatkę
      const pol = (layer === 'rail' ? 0.46 : 0.34) * Math.hypot(1, skos)
      const tor = (o: number): readonly [number, number] => [0.5 + (t + skos * o - pol) / long, 0.5 + (t + skos * o + pol) / long]
      const ends = [tor(-p.wide / 2), tor(p.wide / 2)]
      return ends.every(e => e[1] <= 0) || ends.every(e => e[0] >= 1) ? [] : [tor]
    })
  )
  const od = k.s.vertices
  const [lewa, prawa] = [krawedz(q, -1, street), krawedz(q, 1, street)]
  const chodniki = chodnikiPrzy(q)
  const r = turn(dir, 2)
  const potem: (() => void)[] = []
  const szybki = fast(type) && !street
  const otwarteStrony = szybki
    ? ([-1, 1] as const).filter(side => {
        const k = skrajne(q, p, r, side)
        return otwarte(k.x, k.y, side > 0 ? r : opposite(r))
      })
    : []
  przekrojNa(b, {
    p,
    type,
    street,
    c: nr => (zwezaSie(q) ? t => pasW(q, nr, t) : p.pasy[nr]!.at - p.wide / 2),
    lewa,
    prawa,
    long: () => long,
    seed: tileKey(q.x, q.y),
    konce: {tyl: koniec(q, opposite(dir), street, k.street), przod: koniec(q, dir, street, k.street)},
    ile: fast(type) ? dlugosc(q) : 9,
    ...(szybki && !isDiagonal(dir) && {otwarte: otwarteStrony}),
    potem,
    rytm: dir === 0 || dir === 4 ? q.y & 0xffff : q.x & 0xffff,
    prosta: true,
    chodniki,
    przystanek: przystanekPrzy(q),
    tory,
    linie: linieStopu(x, y, p),
    ...(isDiagonal(dir) && {skraj: skrajSkosu(p.wide)})
  })
  if (!k.tunel) for (const front of [true, false]) zlaczPlaster(b, q, od, front, lewa, prawa, street)
  for (const rysuj of potem) rysuj()
  if (k.tunel) return
  zielenKlina(k, q)
  if (!street) return
  const c = punktPlastra(q, 0, 0.5)
  for (const side of chodniki)
    obnizKraweznik(k.s, od, c.x, c.y, turn(dir, side * 2), Math.abs(w(side < 0 ? lewa : prawa, 0.5)), 0.17, poziom)
}



/** Ile plastrów ma prosty kawałek drogi, na którym leży ten; powyżej dziewięciu już nikt nie liczy */
function dlugosc({x, y, dir}: Plaster): number {
  const [code, surface] = [world.pasy(x, y), world.surface(x, y)]
  const taSama = (a: number, b: number): boolean => world.pasy(a, b) === code && world.surface(a, b) === surface
  let n = 1
  for (const d of [dir, opposite(dir)]) for (let i = 1; n < 9 && taSama(x + DX[d] * i, y + DY[d] * i); i++) n++
  return n
}

/** Gdzie na pasach plastra staje się przed torem. Linię przed skrzyżowaniem rysuje jego wlot. */
const linieStopu = (x: number, y: number, p: Przekroj): {nr: number; t: number}[] =>
  (world.mapa.ziemia(x, y)?.odcinki ?? []).flatMap(o => {
    if (o.stop === undefined || o.nr < 0 || world.mapa.dalej(o).some(n => n.krzyz)) return []
    const t = Math.min(1, o.stop / o.linia.long + 0.03)
    return [{nr: o.nr, t: p.pasy[o.nr]!.way > 0 ? t : 1 - t}]
  })

/** Koniec szerokiej drogi tam, gdzie zmienia się nawierzchnia albo kończy się miasto: to samo, co robi zwykłe pole */
function zlaczPlaster(b: Pedzel, q: Plaster, od: number, front: boolean, lewa: Miara, prawa: Miara, street: boolean): void {
  const d = front ? q.dir : opposite(q.dir)
  const r = turn(q.dir, 2)
  const za = Array.from({length: isDiagonal(d) ? 1 : q.przekroj.wide}, (_, i) => i).find(i => {
    const n = przelot(q, i, d)
    return hasDir(world.road(q.x + DX[r] * i, q.y + DY[r] * i), d) && !footAt(world, n.x, n.y) && !world.naZiemi('rail', n.x, n.y)
  })
  if (za === undefined) return naPlac(b, q, d, lewa, prawa, street)
  const n = przelot(q, za, d)
  const {s, high} = b.k
  const [tu, tam] = [materialNa(q.x, q.y, street), materialNa(n.x, n.y, b.k.street(n.x, n.y))]
  if (tu === tam) return
  const t = (e: number): number => (front ? 1 - e : e)
  const [a, c] = [w(lewa, t(0)), w(prawa, t(0))]
  const at = (m: number, e: number, up: number): Vec => {
    const f = (m - a) / (c - a)
    return b.punkt(w(lewa, t(e)) * (1 - f) + w(prawa, t(e)) * f, t(e), up)
  }
  wejdzNa(s, at, a, c, tu, tam, hash(q.x, q.y, d), high, fast(roadType(world.surface(q.x, q.y))))
  if (street === b.k.street(n.x, n.y) && fast(roadType(world.surface(q.x, q.y))) === fast(roadType(world.surface(n.x, n.y)))) return
  // Chodnik i bariera schodzą do ziemi, ale to, co dzieli kierunki, idzie dalej
  const o = punktPlastra(q, 0, front ? 1 : 0)
  const e = (x: number, z: number): number => (o.x - x) * UX[d]! + (o.y - z) * UY[d]!
  const wPrawo = (x: number, z: number): number => (x - o.x) * UX[r]! + (z - o.y) * UY[r]!
  ugnij(s, od, [{e, long: 0.5}], (p, i, f) => {
    const [m, g] = [wPrawo(p[i]!, p[i + 2]!), t(Math.max(0, Math.min(1, e(p[i]!, p[i + 2]!))))]
    if (m > w(lewa, g) + 0.004 && m < w(prawa, g) - 0.004) return
    const grunt = poziom(p[i]!, p[i + 2]!)
    p[i + 1] = grunt + schodzi(p[i + 1]! - grunt, f)
  })
}
/** Szeroka droga, która dochodzi do nabrzeża: asfalt wchodzi w plac, a w poprzek leży linia zatrzymania */
function naPlac(b: Pedzel, q: Plaster, d: Dir, lewa: Miara, prawa: Miara, street: boolean): void {
  const port = konczy(q).map(p => world.stationOn(p.x + DX[d], p.y + DY[d])).find(s => s?.layer === 'woda')
  if (!port || isDiagonal(d)) return
  const t = (e: number): number => (d === q.dir ? 1 - e : e)
  const at = (m: number, e: number, up: number): Vec => b.punkt(m, t(e), up)
  const co = stopTypeOf(port).auta ? 'rampa' : 'port'
  wejdzNa(b.k.s, at, w(lewa, t(0)), w(prawa, t(0)), materialNa(q.x, q.y, street), co, hash(q.x, q.y, d), b.k.high)
}

/** Łuk szerokiej drogi albo zakręt jednopolowej: `n` to bok kwadratu */
function lukNa(k: Kartka, p: Przekroj, x: number, y: number, dir: Dir, prawo: boolean): void {
  const c = srodekLuku(x, y, p, dir, prawo)
  const r = turn(dir, 2)
  const side = prawo ? 1 : -1
  const R = c.promien(p.wide / 2)
  const at = (o: number, t: number): Point => {
    const a = (t * Math.PI) / 2
    const q = R - side * o
    const [out, on] = [Math.cos(a) * q, Math.sin(a) * q]
    return {x: c.x - DX[r] * side * out + DX[dir] * on, y: c.y - DY[r] * side * out + DY[dir] * on}
  }
  const long = (o: number): number => ((R - side * o) * Math.PI) / 2
  const type = roadType(world.surface(...poleLuku(x, y, p, dir, prawo)))
  const b = new Pedzel(k, at, Math.max(6, Math.ceil(long(-side * p.half) / 0.3)))
  przekrojNa(b, {
    p,
    type,
    street: k.street(x, y),
    c: nr => p.pasy[nr]!.at - p.wide / 2,
    lewa: -p.half,
    prawa: p.half,
    long,
    seed: tileKey(x, y),
    konce: {tyl: DALEKO, przod: DALEKO},
    rytm: 1,
    prosta: false
  })
}
/** Pole kwadratu, które na pewno leży pod łukiem: pierwsze za wjazdem, przy osi */
const poleLuku = (x: number, y: number, p: Przekroj, dir: Dir, prawo: boolean): [number, number] => {
  const c = srodekLuku(x, y, p, dir, prawo)
  const r = turn(dir, 2)
  const side = prawo ? -1 : 1
  const q = c.promien(p.wide / 2 + 0.01)
  return [Math.floor(c.x + DX[r] * side * q + DX[dir] * 0.4), Math.floor(c.y + DY[r] * side * q + DY[dir] * 0.4)]
}
export function rysujLuk(k: Kartka, x: number, y: number): void {
  const z = czytaj(world.pasy(x, y))
  if (z?.rola !== 'luk') return
  const [bx, by] = [x - z.dx, y - z.dy]
  // Cały łuk rysuje jedno pole: to, które leży na jego osi tuż za wjazdem
  const [px, py] = poleLuku(bx, by, z.przekroj, z.dir, z.prawo)
  if (px === x && py === y) lukNa(k, z.przekroj, bx, by, z.dir, z.prawo)
}

/** Załamanie szerokiej drogi między prostą a skosem */
export function rysujZalom(k: Kartka, x: number, y: number): void {
  const z = czytaj(world.pasy(x, y))
  if (z?.rola !== 'zalom') return
  const {przekroj: p} = z
  const ksztalt = ksztaltZalomu(p, z.dir, z.prawo)
  // Całe rysuje jedno pole, żeby nie wyszło kilka razy
  if (ksztalt.pola[0]!.x !== z.dx || ksztalt.pola[0]!.y !== z.dy) return
  const [bx, by] = [x - z.dx, y - z.dy]
  const at = (o: number, t: number): Point => {
    const q = punktZalomu(ksztalt, o, t)
    return {x: bx + q.x, y: by + q.y}
  }
  const [prosta, skos] = [p.wide / 2, skrajSkosu(p.wide)]
  przekrojNa(new Pedzel(k, at, Math.ceil(dlugoscZalomu(ksztalt, z.prawo ? -p.half : p.half) / 0.3)), {
    p,
    type: roadType(world.surface(x, y)),
    street: k.street(x, y),
    c: nr => p.pasy[nr]!.at - p.wide / 2,
    lewa: -p.half,
    prawa: p.half,
    long: o => dlugoscZalomu(ksztalt, o),
    seed: tileKey(bx, by),
    konce: {tyl: DALEKO, przod: DALEKO},
    rytm: 1,
    prosta: false,
    skraj: t => prosta + (skos - prosta) * lagodnie(t)
  })
}

/** Zakręt drogi szerokiej na jedno pole */
export function rysujZakret(k: Kartka, p: Przekroj, x: number, y: number, dir: Dir, from: Dir): void {
  // `from` to strona, z której się wjeżdża, a `dir` ta, którą się wyjeżdża
  const wjazd = opposite(from)
  if (!isDiagonal(dir) && !isDiagonal(from)) return lukNa(k, p, x, y, wjazd, dir === turn(wjazd, 2))
  // Zakręt, który z jednej strony wychodzi rogiem pola: oś biegnie tak samo jak pasy, a cała reszta obok niej
  const brama = (strona: Dir, d: Dir): Brama => ({x: x + 0.5 + DX[strona] / 2, y: y + 0.5 + DY[strona] / 2, d})
  const os = polacz(brama(from, wjazd), brama(dir, dir))
  const skret = os.p.at(-1)! - os.p[3]!
  const at = (o: number, t: number): Point => {
    const q = naLinii(os, t * os.long, {x: 0, y: 0, z: 0, angle: 0})
    return {x: q.x - Math.sin(q.angle) * o, y: q.y + Math.cos(q.angle) * o}
  }
  przekrojNa(new Pedzel(k, at, 10), {
    p,
    type: roadType(world.surface(x, y)),
    street: k.street(x, y),
    c: nr => p.pasy[nr]!.at - 0.5,
    lewa: -p.half,
    prawa: p.half,
    long: o => os.long - skret * o,
    seed: tileKey(x, y),
    konce: {tyl: DALEKO, przod: DALEKO},
    rytm: 1,
    prosta: false
  })
}

// --- Skrzyżowanie ---

export interface Wylot {
  d: Dir
  /** Początek i koniec jezdni na krawędzi, zgodnie z ruchem wskazówek zegara */
  a: Point
  b: Point
  r: Ramie
}

/** Róg prostokąta za krawędzią `d`, idąc zgodnie z ruchem wskazówek zegara */
const rog = (p: Plyta, d: Dir): Point => ({
  x: d === 0 || d === 2 ? p.x + p.w : p.x,
  y: d === 2 || d === 4 ? p.y + p.h : p.y
})

export function wyloty(p: Plyta, street: boolean): Wylot[] {
  const list = (p.ramiona ?? ramiona(world, p.x, p.y, p.w, p.h)).map((r): Wylot => {
    const d = r.d
    const along = d === 0 || d === 4
    const s = czytaj(world.pasy(r.x, r.y))
    let mid = (along ? r.x : r.y) + r.wide / 2
    let half = r.przekroj?.half ?? zwykla(r.x, r.y, street)
    // Ramię bywa ucięte: bok drogi może wychodzić poza skrzyżowanie
    if (s?.rola === 'prosta' && r.przekroj && r.wide < r.przekroj.wide) half = Math.min(half, r.wide / 2)
    if (!r.przekroj) mid = (along ? r.x : r.y) + 0.5
    const edge = d === 0 ? p.y : d === 4 ? p.y + p.h : d === 2 ? p.x + p.w : p.x
    const at = (m: number): Point => (along ? {x: m, y: edge} : {x: edge, y: m})
    // Północ i wschód biegną rosnąco, południe i zachód malejąco
    const up = d === 0 || d === 2
    return {d, r, a: at(up ? mid - half : mid + half), b: at(up ? mid + half : mid - half)}
  })
  const key = (o: Wylot): number =>
    o.d * 1000 + (o.d === 0 ? o.a.x - p.x : o.d === 2 ? o.a.y - p.y : o.d === 4 ? p.x + p.w - o.a.x : p.y + p.h - o.a.y)
  return list.toSorted((m, n) => key(m) - key(n))
}

/** Wielokąt dowolnego kształtu, licem do góry */
export function plama(s: Shape, points: readonly Point[], up: number, color: string, y = poziom): void {
  const list = points.filter((p, i) => {
    const q = points[(i + 1) % points.length]!
    return Math.hypot(p.x - q.x, p.y - q.y) > 1e-4
  })
  if (list.length < 3) return
  const flat = list.map(p => new Vector2(p.x, p.y))
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat, []) as [number, number, number][]) {
    const [p, q, r] = [list[a]!, list[b]!, list[c]!]
    const cross = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
    const rogi = cross < 0 ? [p, q, r] : [r, q, p]
    if (y === poziom) {
      poloz(
        s,
        rogi.map(m => [m.x, m.y, up] as const),
        color
      )
      continue
    }
    const v = (m: Point): Vec => [m.x, y(m.x, m.y) + up, m.y]
    s.tri(v(rogi[0]!), v(rogi[1]!), v(rogi[2]!), color)
  }
}

/** Skrzyżowanie: jezdnia między krawężnikami, które łączą kolejne ramiona łukami, i rogi z chodnikiem */
export function rysujSkrzyzowanie(k: Kartka, x: number, y: number): void {
  const p = world.mapa.ziemia(x, y)
  if (!p || p.x !== x || p.y !== y) return
  const {s} = k
  const street = k.street(x, y)
  const type = roadType(world.surface(x, y))
  const list = wyloty(p, street)
  if (!list.length) return
  s.look({season: 'odsniezany'})
  const obrys: Point[] = []
  list.forEach((o, i) => {
    const next = list[(i + 1) % list.length]!
    obrys.push(o.a, o.b)
    const from: Brama = {...o.b, d: opposite(o.d)}
    const to: Brama = {...next.a, d: next.d}
    const l = list.length === 1 ? zatoka(o) : polacz(from, to)
    const points = Array.from({length: l.s.length}, (_, j) => ({x: l.p[j * 4]!, y: l.p[j * 4 + 1]!, a: l.p[j * 4 + 3]!}))
    obrys.push(...points.slice(1, -1))
    // Krawężnik i to, co za nim. Idziemy zgodnie z zegarem, więc jezdnia jest po prawej, a róg po lewej.
    const off = (by: number): Point[] => points.map(q => ({x: q.x + Math.sin(q.a) * by, y: q.y - Math.cos(q.a) * by}))
    const rogi: Point[] = []
    let d = o.d
    let guard = 0
    do {
      rogi.push(rog(p, d))
      d = turn(d, 2)
    } while (d !== next.d && ++guard < 4)
    if (o.d === next.d && list.length > 1) rogi.length = 0
    const band = (m: readonly Point[], n: readonly Point[], up: number, color: string, upN = up): void => {
      for (let j = 1; j < m.length; j++) {
        const v = (q: Point, h: number): Vec => [q.x, poziom(q.x, q.y) + h, q.y]
        s.quad(v(m[j - 1]!, up), v(m[j]!, up), v(n[j]!, upN), v(n[j - 1]!, upN), color)
      }
    }
    if (street) {
      const inner = off(CURB)
      band(points, inner, WALK + 0.004, STONE)
      for (let j = 1; j < points.length; j++) {
        const [q, r] = [points[j - 1]!, points[j]!]
        const v = (m: Point, h: number): Vec => [m.x, poziom(m.x, m.y) + h, m.y]
        s.quad(v(r, ASPHALT - 0.01), v(q, ASPHALT - 0.01), v(q, WALK + 0.004), v(r, WALK + 0.004), shade(STONE, 0.82))
      }
      plama(s, [...inner, ...rogi.toReversed()], WALK, SLABS)
      // Skarpa po stronach bez ramienia
      for (let j = 1; j < rogi.length; j++) {
        const [q, r] = [rogi[j - 1]!, rogi[j]!]
        const v = (m: Point, h: number): Vec => [m.x, poziom(m.x, m.y) + h, m.y]
        s.quad(v(r, -0.3), v(q, -0.3), v(q, WALK), v(r, WALK), '#8f887c')
      }
    } else band(points, off(0.07), 0.024, VERGE, 0.012)
  })
  plama(s, obrys, ASPHALT, asphalt(type, street))
  if (k.high && p.w * p.h > 1) prowadnice(s, p.odcinki)
  s.look()
  for (const q of sygnaly(p))
    k.batch.add(U.trafficLight(0), q.x, poziom(q.x, q.z) + (street ? WALK : 0.01), q.z, Math.atan2(-DX[q.d], -DY[q.d]))
  for (const a of p.ramiona ?? []) {
    if (a.znak !== 'ustap' || !a.wloty.length) continue
    const q = przyWlocie(a, 1)
    k.batch.add(U.roadSign(p.bariera ? 'stop' : 'ustap'), q.x, poziom(q.x, q.z) + (street ? WALK : 0.01), q.z, Math.atan2(DX[a.d], DY[a.d]))
  }
  if (!street || p.w * p.h === 1) return
  // Po latarni na rogu, bo na środku nie ma gdzie
  list.forEach((o, i) => {
    const next = list[(i + 1) % list.length]!
    if (next.d !== turn(o.d, 2)) return
    const c = rog(p, o.d)
    const [ux, uy] = [p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y]
    const l = Math.hypot(ux, uy)
    const [lx, lz] = [c.x + (ux / l) * 0.1, c.y + (uy / l) * 0.1]
    k.batch.add(U.streetLamp(0), lx, poziom(lx, lz) + WALK, lz, Math.atan2(ux, uy))
    k.lamps.push({x: lx + (ux / l) * U.LAMP_REACH, z: lz + (uy / l) * U.LAMP_REACH, r: 2.1, color: '#ffb260', power: 1.5})
  })
}
/** Jedyne ramię: krawężnik zawraca półkolem */
const zatoka = (o: Wylot): ReturnType<typeof polacz> => polacz({...o.b, d: opposite(o.d)}, {...o.a, d: o.d})

/** Drobne kreski, które na wielkim skrzyżowaniu prowadzą skręcających w lewo */
function prowadnice(s: Shape, list: readonly Odcinek[]): void {
  for (const o of list) {
    if (o.skret !== -1 || o.linia.long < 1.6) continue
    const {p, s: at, long} = o.linia
    for (let g = 0.25; g < long - 0.2; g += 0.22) {
      let i = 1
      while (i < at.length - 1 && at[i]! < g) i++
      const f = (g - at[i - 1]!) / (at[i]! - at[i - 1]!)
      const m = (k: number): number => p[(i - 1) * 4 + k]! + (p[i * 4 + k]! - p[(i - 1) * 4 + k]!) * f
      const [px, py, a] = [m(0), m(1), m(3)]
      const [c, n] = [Math.cos(a), Math.sin(a)]
      // Prawa krawędź toru jazdy, bo lewą i tak każdy ścina
      const q = (along: number, side: number): Vec => {
        const [qx, qy] = [px + c * along - n * (PAS / 2 + side), py + n * along + c * (PAS / 2 + side)]
        return [qx, poziom(qx, qy) + PAINT_UP, qy]
      }
      s.quad(q(-0.035, -0.007), q(-0.035, 0.007), q(0.035, 0.007), q(0.035, -0.007), PAINT)
    }
  }
}

/** Miejsce obok linii zatrzymania: po prawej (1) od skrajnego pasa albo po lewej (-1) */
function przyWlocie(a: Ramie, side: 1 | -1): {x: number; z: number} {
  const b = side > 0 ? a.wloty[0]! : a.wloty.at(-1)!
  const r = turn(b.d, 2)
  const by = side * (PAS / 2 + (side > 0 ? (a.przekroj?.awaryjny ?? 0) : 0) + 0.075)
  return {x: b.x - DX[b.d] * 0.13 + DX[r] * by, z: b.y - DY[b.d] * 0.13 + DY[r] * by}
}

/** Gdzie stoją sygnalizatory: `d` to kierunek jazdy tych, którzy na nie patrzą */
export function sygnaly(p: Plyta): {x: number; z: number; d: Dir}[] {
  const out: {x: number; z: number; d: Dir}[] = []
  if (p.w * p.h === 1 && !p.ramiona?.some(a => a.przekroj))
    // Zwykłe skrzyżowanie ulic: słupki stoją na rogach chodnika
    return (p.ramiona ?? []).map(a => {
      const d = opposite(a.d)
      const r = turn(d, 2)
      const far = ramie(d) - 0.09
      return {x: p.x + 0.5 - UX[d]! * far + UX[r]! * 0.37, z: p.y + 0.5 - UY[d]! * far + UY[r]! * 0.37, d}
    })
  for (const a of p.ramiona ?? []) {
    if (a.znak !== 'swiatla' || !a.wloty.length) continue
    out.push({...przyWlocie(a, 1), d: opposite(a.d)})
    const s = a.przekroj
    if (s && a.wloty.length > 1 && s.przerwa > 0.1) out.push({...przyWlocie(a, -1), d: opposite(a.d)})
  }
  return out
}

/** Kąt modelu stojącego przodem w stronę `d` */
export const przodem = (d: Dir): number => Math.PI / 2 - kat(d)
