import {HIRE_COST, STATION_SPACING} from './balance.ts'
import {type StopType, stopTypeOf} from './catalog/przystanki.ts'
import {carAt, carMask, roadType, rogZajety} from './drogi.ts'
import {
  type Dir,
  dirsOf,
  dirTo,
  DX,
  DY,
  hasDir,
  inWorld,
  isDiagonal,
  opposite,
  type Point,
  stepLength,
  tileKey,
  turn,
  turnBetween
} from './geo.ts'
import {msg, type Msg} from './i18n/tlumacz.ts'
import {czytaj, type Przekroj} from './pasy.ts'
import {
  bezDrutu,
  checkTrack,
  kierunekSciezki,
  type Layer,
  planTrack,
  straightAxis,
  type Szyny,
  TRACK_ERRORS,
  type TileView,
  type TrackCheck,
  type TrackLimits,
  WIRE_COST,
  zTorem
} from './rail.ts'
import {blizniak, miejsceNaPrzystanek} from './tramwaj.ts'
import {ROG_ZAJETY} from './skosy.ts'
import {TASMA_TU, tasmaZawadza} from './poleTasmy.ts'
import type {Zmiana} from './ukladanie.ts'
import {gora} from './wiadukty.ts'
import {isBuildable, isMorze, isWater, Terrain} from './worldgen.ts'
import {type LandView, moze, plotAt} from './ziemia.ts'

/**
 * Gdzie przystanek stoi, co zajmuje i z której strony się na nim czeka. Kolej, tramwaj, autobus i prom mają tu te same zasady,
 * a serwer i klient liczą je tym samym kodem, więc podgląd nigdy nie obiecuje więcej, niż da się zbudować.
 */

/**
 * Przystanek, który stoi albo ma stanąć. `side` to strona peronu, a dla autobusu `axis` to kierunek jazdy przy tym krawężniku.
 * Przystań ma w `x, y` pierwsze pole wody z pomostem, a `side` wskazuje ląd.
 */
export interface Stojacy extends Point {
  layer: Layer
  axis: Dir
  side: Dir
  waski?: true
  type?: string
  level: number
}

/** Jezdnia to nie to samo co chodnik, dlatego przystanek pyta też o nawierzchnię i pasy */
type Widok = TileView & {surface(x: number, y: number): number; pasy?(x: number, y: number): number}
type Tory = Pick<Widok, 'rail' | 'tram' | 'pasy' | 'wiadukt'>

/** Tyle pól przechodzi się między peronami bez marudzenia, żeby się przesiąść */
export const DOJSCIE = 8

const krok = ({x, y}: Point, d: Dir, n = 1): Point => ({x: x + DX[d] * n, y: y + DY[d] * n})
const maska = (view: Widok, layer: Layer, p: Point): number =>
  layer === 'rail' ? view.rail(p.x, p.y) : layer === 'tram' ? view.tram(p.x, p.y) : carMask(view, p.x, p.y)
/** Czy droga o takiej masce biegnie tędy prosto i tylko w tej osi */
const wzdluz = (mask: number, axis: Dir): boolean => mask !== 0 && dirsOf(mask).every(d => (d & 3) === (axis & 3))

/** W którą stronę wychodzi się z peronu na polu nr `k` z tylu; null, gdy to nie jego koniec albo peron jest za krótki na rozjazd */
const zaPeron = (axis: Dir, k: number, ile: number): Dir | null => (ile < 3 ? null : k === 0 ? opposite(axis) : k === ile - 1 ? axis : null)

/**
 * Czy tor o takiej masce może leżeć przy peronie. Między końcami biegnie prosto, a na skrajnym polu, za którym peron się kończy
 * w stronę `skraj`, wolno mu się rozwidlić albo zakręcić na zewnątrz, byle nie w stronę ludzi.
 */
function przyPeronie(mask: number, axis: Dir, side: Dir, skraj: Dir | null): boolean {
  const wBok = dirsOf(mask).filter(d => (d & 3) !== (axis & 3))
  if (!wBok.length) return mask !== 0
  if (skraj === null || !hasDir(mask, opposite(skraj))) return false
  return wBok.every(d => Math.abs(turnBetween(skraj, d)) === 1 && Math.abs(turnBetween(side, d)) > 2)
}

/**
 * Numery pól toru, przy których leży kawałek peronu. Na skos pole jest dłuższe, więc ten sam peron ma ich przy sobie mniej.
 * `od` mówi, o ile pól za środkiem peronu leży pole zerowe: na skos drugi tor jest przesunięty o pół.
 */
export function polaPeronu({long}: Pick<StopType, 'long'>, axis: Dir, od = 0): number[] {
  const far = long / 2 / stepLength(axis) + 0.5 - 1e-6
  const out: number[] = []
  for (let i = Math.ceil(-far - od) + 0; i <= far - od; i++) out.push(i)
  return out
}

const srodkiem = (s: Stojacy, kind: StopType): Point[] => polaPeronu(kind, s.axis).map(i => krok(s, s.axis, i))

/** Pola drugiego toru albo krawężnika, którego środkiem jest `twin`, przy tym samym peronie */
export function polaDrugiego(s: Stojacy, twin: Point, kind: Pick<StopType, 'long'> = stopTypeOf(s)): Point[] {
  const [dx, dy] = [DX[s.axis], DY[s.axis]]
  const od = ((twin.x - s.x) * dx + (twin.y - s.y) * dy) / (dx * dx + dy * dy)
  return polaPeronu(kind, s.axis, od).map(i => krok(twin, s.axis, i))
}

/** Pola toru albo jezdni, przy których leży peron; przystań ma jedno, z deskami pomostu */
export const polaToru = (s: Stojacy, kind = stopTypeOf(s)): Point[] => (s.layer === 'woda' ? [{x: s.x, y: s.y}] : srodkiem(s, kind))

/** Środkiem przystani idzie się i jedzie na statek: najpierw pomost, a za nim pola lądu aż do drogi */
export const przejscie = (s: Stojacy, kind = stopTypeOf(s)): Point[] =>
  s.layer === 'woda' ? Array.from({length: kind.deep + 1}, (_, r) => krok(s, s.side, r)) : []
/** Pole, na którym kończy się droga dla aut na prom */
export const dojazdDo = (s: Stojacy, kind = stopTypeOf(s)): Point => krok(s, s.side, kind.deep + 1)

/** Pola, których przystanek nikomu już nie odda: peron i budynek. Wąski mieści się w polu toru albo jezdni, więc nie zabiera żadnego. */
export function obrys(s: Stojacy, kind = stopTypeOf(s)): Point[] {
  if (s.waski) return []
  if (isDiagonal(s.axis)) return obrysNaSkos(s, kind)
  const rows = Array.from({length: kind.deep}, (_, r) => r + 1)
  // Kładka stoi po obu stronach pary torów
  if (kind.uklad === 'dwa') rows.push(-2)
  const pola = srodkiem(s, kind).flatMap(p => rows.map(r => krok(p, s.side, r)))
  return s.layer === 'woda' ? [...pola, {x: s.x, y: s.y}] : pola
}

/** Odległość toru od krawędzi peronu, zawsze ta sama */
const KRAWEDZ = 0.42
/** Tyle dzieli od siebie sąsiednie rzędy pól, gdy patrzy się na siatkę na skos */
const RZAD = Math.SQRT1_2
/** Róg, który wystaje najwyżej tyle, nikomu na sąsiednim polu nie przeszkadza */
const ROZEK = 0.12

/** Na skos peron leży w poprzek siatki, więc zabiera każde pole, na które wchodzi czymś więcej niż rogiem */
function obrysNaSkos(s: Stojacy, kind: StopType): Point[] {
  // Mały przystanek stawiało się na skos od dawna i w starych światach stoi zaraz obok niego, co kto chciał
  if (kind.long === 1) return kind.deep ? [krok(s, s.side)] : []
  const pasy: [number, number][] = [[KRAWEDZ, kind.deep + 0.5]]
  const tory = [0]
  if (kind.uklad === 'dwa') {
    pasy.push([-RZAD - 1.5, -RZAD - KRAWEDZ])
    tory.push(-1)
  }
  const out: Point[] = []
  const far = Math.ceil(kind.long / 2 + kind.deep) + 2
  for (let dx = -far; dx <= far; dx++)
    for (let dy = -far; dy <= far; dy++) {
      const [along, rzad] = [dx * DX[s.axis] + dy * DY[s.axis], dx * DX[s.side] + dy * DY[s.side]]
      const [zaKoncem, v] = [Math.max(0, Math.abs(along) * RZAD - kind.long / 2), rzad * RZAD]
      if (!tory.includes(rzad) && pasy.some(([od, po]) => zaKoncem + Math.max(0, od - v, v - po) < RZAD - ROZEK))
        out.push({x: s.x + dx, y: s.y + dy})
    }
  return out
}

/** Wszystko, co widać jako przystanek: wąski to pola toru albo jezdni, a reszta to peron z budynkiem */
export const polaPrzystanku = (s: Stojacy): Point[] => (s.waski ? polaToru(s) : obrys(s))

/** Pola, pod które potrzebna jest działka: peron z budynkiem i nowy tor. Słupek przy ulicy nie kupuje ulicy. */
export function podPrzystankiem(s: Stojacy, stub: readonly Point[] = []): Point[] {
  // Wody nikt nie kupuje, więc pomost jej nie potrzebuje
  if (s.layer === 'woda') return obrys(s).filter(p => p.x !== s.x || p.y !== s.y)
  if (!s.waski) return [...stub, ...obrys(s)]
  return s.layer === 'bus' ? [] : [...stub, ...polaToru(s)]
}

/** Słupek stoi w cudzej ulicy, której nie kupuje, więc jej właściciel musi się zgodzić. `mam` to pola, na których przystanek już stoi. */
export const cudzaUlica = (view: Pick<LandView, 'parcel' | 'zgoda'>, me: number, s: Stojacy, mam?: ReadonlySet<number>): Point | null =>
  (s.layer === 'bus' &&
    s.waski &&
    polaToru(s).find(p => {
      const owner = view.parcel(plotAt(p.x, p.y))?.owner
      return owner && !moze(view, me, owner) && !mam?.has(tileKey(p.x, p.y))
    })) ||
  null

/** Za ile zatrudnia się maszynistę, gdy pociąg stoi na tym przystanku */
export const cenaMaszynisty = (s?: {type?: string; layer: Layer; level: number} | null): number =>
  Math.round(HIRE_COST * (1 - ((s && stopTypeOf(s).perk?.zaplecze) || 0)))

// --- Dwie strony ---

/** Drugi krawężnik tej samej ulicy; null, gdy wszyscy jadą w jedną stronę */
function drugiKraweznik(view: Pick<Widok, 'pasy'>, s: Point): Point | null {
  const z = czytaj(view.pasy?.(s.x, s.y) ?? 0)
  if (z?.rola !== 'prosta') return {x: s.x, y: s.y}
  if (z.przekroj.pasy.every(p => p.way === 1)) return null
  return krok(s, turn(z.dir, 2), (z.kol ? 0 : z.przekroj.wide - 1) - z.kol)
}

/** Gdzie przy peronie dwustronnym jest miejsce na środek drugiego toru: za wyspą albo pod kładką, zaraz obok pierwszego */
function miejsceDrugiego({x, y, axis, side}: Pick<Stojacy, 'x' | 'y' | 'axis' | 'side'>, uklad: 'wyspa' | 'dwa'): Point {
  const wyspa = uklad === 'wyspa'
  if (!isDiagonal(axis)) return krok({x, y}, side, wyspa ? 2 : -1)
  // Na skos sąsiedni tor biegnie co drugi rząd, więc leży pół pola dalej wzdłuż peronu
  return wyspa ? krok(krok({x, y}, side), turn(side, 1)) : krok({x, y}, turn(opposite(side), 1))
}

/** Środek drugiego toru albo drugiego krawężnika przy tym samym przystanku; null, gdy strona jest tylko jedna */
export function naPrzeciw(view: Tory, s: Stojacy): Point | null {
  if (s.layer === 'tram') return blizniak(view, s)
  if (s.layer === 'bus') return drugiKraweznik(view, s)
  const {uklad} = stopTypeOf(s)
  if (!uklad) return null
  const p = miejsceDrugiego(s, uklad)
  return !view.wiadukt?.(p.x, p.y) && wzdluz(view.rail(p.x, p.y), s.axis) ? p : null
}

/**
 * Tor, który przestałby biec prosto przy czyimś peronie, gdy położy się te ścieżki; null, gdy żaden. Pilnuje też drugiego toru
 * przy peronie dwustronnym, bo bez niego połowa peronu stałaby pusta.
 */
export function psujePeron(view: TileView, layer: Szyny, sciezki: readonly (readonly Point[])[], stacje: Iterable<Stojacy>): Klopot | null {
  const nowe = new Map<number, number>()
  const dodaj = (p: Point, d: Dir): void => void nowe.set(tileKey(p.x, p.y), (nowe.get(tileKey(p.x, p.y)) ?? 0) | (1 << d))
  for (const path of sciezki)
    for (let i = 1; i < path.length; i++) {
      const d = kierunekSciezki(path, i)
      if (d === null || gora(view.wiadukt?.(path[i]!.x, path[i]!.y), layer, d)) continue
      dodaj(path[i - 1]!, d)
      dodaj(path[i]!, opposite(d))
    }
  for (const s of stacje) {
    if (s.layer !== layer) continue
    const kind = stopTypeOf(s)
    const twin = layer === 'rail' ? naPrzeciw(view, s) : null
    for (const [pola, side] of [
      [polaToru(s, kind), s.side],
      [twin ? polaDrugiego(s, twin, kind) : [], opposite(s.side)]
    ] as const)
      for (const [k, p] of pola.entries()) {
        const dojdzie = nowe.get(tileKey(p.x, p.y))
        const skraj = s.waski ? null : zaPeron(s.axis, k, pola.length)
        if (dojdzie && !przyPeronie(view[layer](p.x, p.y) | dojdzie, s.axis, side, skraj)) return klopot(TRACK_ERRORS['zla-stacja'], p)
      }
  }
  return null
}

/** Po której stronie toru leży peron wyspowy, który czeka na drugi tor; null, gdy to inny przystanek albo żaden */
export const stronaWyspy = (s: Stojacy | undefined): Dir | null => (s?.layer === 'rail' && stopTypeOf(s).uklad === 'wyspa' ? s.side : null)

/** Miejsce, w którym staje pojazd: środek peronu po jednej ze stron */
export interface Postoj extends Point {
  strona: 0 | 1
  /** W którą stronę się stąd odjeżdża, bo ruch jest prawostronny; null, gdy w obie */
  dokad: Dir | null
}

export function postoje(view: Tory, s: Stojacy): Postoj[] {
  const twin = naPrzeciw(view, s)
  if (!twin) return [{x: s.x, y: s.y, strona: 0, dokad: s.layer === 'bus' ? s.axis : null}]
  // Drugi tor leży po lewej ręce jadącego, a na ulicy `axis` już mówi, w którą stronę się jedzie
  const left = turn(s.axis, -2)
  const d = s.layer === 'bus' || (twin.x - s.x) * DX[left] + (twin.y - s.y) * DY[left] > 0 ? s.axis : opposite(s.axis)
  return [
    {x: s.x, y: s.y, strona: 0, dokad: d},
    {...twin, strona: 1, dokad: opposite(d)}
  ]
}

/** Po której stronie stanie ktoś, kto jedzie do `to`, zanim jakikolwiek kurs pokaże, że trzeba inaczej */
export function stronaDo(perony: readonly Postoj[], to: Point): 0 | 1 {
  const [here] = perony
  if (perony.length < 2 || here!.dokad === null) return 0
  return (to.x - here!.x) * DX[here!.dokad] + (to.y - here!.y) * DY[here!.dokad] >= 0 ? 0 : 1
}

// --- Czy się zmieści ---

export interface Ustawienie extends Point {
  axis: Dir
  side: Dir
  waski: boolean
  /** Tor, który przyjdzie razem z przystankiem */
  stub?: Point[]
  /** Drugi tor przy peronie dwustronnym, gdy jeszcze go tu nie ma */
  drugi?: DrugiTor
}

export interface DrugiTor {
  /** Od rozjazdu do rozjazdu; gdzie linia się kończy, tam i on */
  path: Point[]
  check: TrackCheck
  /** Na zelektryfikowanej linii drugi tor też dostaje drut, bo inaczej elektryk by na nim utknął */
  druty: (Point & {bit: 1 | 2})[]
  cena: number
}
export interface Klopot {
  error: Msg
  /** Pole, na którym coś przeszkadza */
  at: Point
}

export interface Warunki {
  /** W którą stronę ma biec tor albo jechać autobus */
  want?: Dir | undefined
  /** Po której stronie toru gracz chce mieć peron; gdy się tam nie zmieści, stanie po drugiej */
  bok?: Dir | undefined
  limits: TrackLimits
  /** Cena ziemi pod peronem, żeby stanął po tańszej stronie */
  price?: (p: Point) => number
  /** Przebudowa: tor, oś i zajęte pola już są */
  stoi?: Stojacy
  /** Co stoi na tym polu, po imieniu */
  nazwij?: (p: Point) => Msg | null
  /** Pole pod łukiem albo bramą większego budynku */
  dach?: (p: Point) => boolean
  /** Pole toru albo jezdni, przy którym jest już inny przystanek */
  zajety?: (p: Point) => boolean
  /** Pole budynku, który stoi na palach na morzu: tylko do takiego przystaje pirs */
  naPalach?: (p: Point) => boolean
}

const klopot = (error: Msg, at: Point): Klopot => ({error, at: {x: at.x, y: at.y}})
export const nieDaSie = (u: Ustawienie | Klopot): u is Klopot => 'error' in u

/** Przystanek tego rodzaju, postawiony tak, jak wyszło z `ustaw` */
export const jako = (kind: StopType, layer: Layer, {x, y, axis, side, waski}: Ustawienie): Stojacy => ({
  layer,
  x,
  y,
  axis,
  side,
  ...(waski && {waski: true}),
  ...(!kind.dawny && {type: kind.id}),
  level: kind.ranga
})

/** Co sąsiad tej samej sieci ma przeciwko temu, że staniemy obok; null, gdy nic */
export function przeszkadza(view: Tory, s: Stojacy, o: Stojacy): Msg | null {
  if (o.layer !== s.layer) return null
  const mine = postoje(view, s)
  if (postoje(view, o).some(q => mine.some(p => p.x === q.x && p.y === q.y))) return 'Ten przystanek obsługuje już oba tory'
  const far = Math.max(Math.abs(o.x - s.x), Math.abs(o.y - s.y))
  // Prom przez rzekę ma przystań na jednym i na drugim brzegu, a rzeka bywa węższa niż odstęp między przystankami
  const auta = stopTypeOf(s).auta && stopTypeOf(o).auta
  if (s.layer === 'woda' && o.layer === 'woda' && o.side === opposite(s.side) && far >= PRZEPRAWA[auta ? 'auta' : 'ludzie']) return null
  return far < STATION_SPACING ? 'Za blisko innego przystanku' : null
}

const W_TUNELU = 'W tunelu nikt nie czeka'
const MOKRO = 'Tu jest woda'
const WIADUKT = 'Na wiadukcie ani pod nim przystanek się nie zmieści'
const SKRZYZOWANIE = 'Na skrzyżowaniu przystanek się nie zmieści. Pole dalej już tak.'
const NA_SZEROKIM_SKOSIE = 'Szeroka droga biegnie tu na skos. Postaw przystanek tam, gdzie idzie prosto.'

/** Czy na tym polu stanie kawałek peronu albo budynku */
function przeszkoda(view: Widok, kind: StopType, p: Point, o: Warunki, wolne: ReadonlySet<number>): Msg | null {
  const {x, y} = p
  if (!inWorld(x, y)) return 'Tam kończy się świat'
  const ground = view.kind(x, y)
  if (isWater(ground)) return MOKRO
  if (!isBuildable(ground)) return 'Tu jest za stromo'
  if (view.wiadukt?.(x, y)) return WIADUKT
  if (view.rail(x, y)) return 'Tędy biegnie tor'
  if (view.tram(x, y)) return 'Tędy jeździ tramwaj'
  if (carAt(view, x, y)) return 'Tędy biegnie droga'
  if (view.road(x, y)) return 'Tu leży chodnik'
  if (rogZajety(view, x, y)) return ROG_ZAJETY
  if (view.podEstakada?.(x, y)) return 'Nad głową wisi jezdnia'
  if (wolne.has(tileKey(x, y))) return null
  if (view.blocked(x, y)) return o.nazwij?.(p) ?? 'Coś tu stoi'
  if (tasmaZawadza(view, x, y, 'dom')) return TASMA_TU
  // Pod łukiem zmieści się tylko goły peron, tak jak dotąd
  return !kind.dawny && o.dach?.(p) ? 'Nad głową jest już dach' : null
}

/** Pierwsza strona, po której zmieści się wszystko; gdy żadna, mówi, co przeszkadza po pierwszej z nich */
function strona(view: Widok, kind: StopType, s: Point, axis: Dir, layer: Layer, sides: readonly Dir[], o: Warunki): Dir | Klopot {
  const wolne = new Set(o.stoi && obrys(o.stoi).map(p => tileKey(p.x, p.y)))
  let best: Dir | null = null
  let least = Infinity
  let why: Klopot | null = null
  for (const side of sides) {
    const pola = obrys({layer, x: s.x, y: s.y, axis, side, level: kind.ranga}, kind)
    let bad: Klopot | null = null
    for (const p of pola) {
      const error = przeszkoda(view, kind, p, o, wolne)
      if (error) {
        bad = klopot(error, p)
        break
      }
    }
    if (bad) {
      why ??= bad
      continue
    }
    const cost = o.price ? pola.reduce((sum, p) => sum + o.price!(p), 0) : 0
    if (best !== null && cost >= least) continue
    best = side
    least = cost
  }
  return best ?? why!
}

const zaDlugi = (kind: StopType): Msg => msg('Peron na {n} {n|pole|pola|pól} potrzebuje prostego toru na całej długości', {n: kind.long})

function przyTorze(view: Widok, kind: StopType, layer: Szyny, at: Point, stub: Point[] | null, o: Warunki): Ustawienie | Klopot {
  if (view.wiadukt?.(at.x, at.y)) return klopot(WIADUKT, at)
  const own = new Set(stub?.map(p => tileKey(p.x, p.y)))
  const axis = o.stoi?.axis ?? (stub ? dirTo(stub[0]!.x, stub[0]!.y, stub[1]!.x, stub[1]!.y) : straightAxis(maska(view, layer, at)))
  if (axis === null) return klopot(TRACK_ERRORS['zla-stacja'], at)
  const tory = polaPeronu(kind, axis).map(i => krok(at, axis, i))
  /** Czy tor na polu nr `k` biegnie tak, że zmieści się przy nim peron po stronie `side` */
  const prostoNa = (side: Dir, k: number): boolean => {
    const {x, y} = tory[k]!
    const skraj = layer === 'tram' ? null : zaPeron(axis, k, tory.length)
    return own.has(tileKey(x, y)) || przyPeronie(maska(view, layer, {x, y}), axis, side, skraj)
  }
  const boki: Dir[] = [turn(axis, 2), turn(axis, -2)]
  for (const [k, p] of tory.entries()) {
    if (view.wiadukt?.(p.x, p.y)) return klopot(WIADUKT, p)
    if (!boki.some(side => prostoNa(side, k))) return klopot(zaDlugi(kind), p)
    if (o.zajety?.(p)) return klopot('Tu jest już przystanek', p)
    if (!isWater(view.kind(p.x, p.y)) && !isBuildable(view.kind(p.x, p.y))) return klopot(W_TUNELU, p)
    if (layer === 'rail' && view.road(p.x, p.y)) return klopot('Na przejeździe przystanek się nie zmieści', p)
  }
  const out = (side: Dir, waski: boolean): Ustawienie => ({x: at.x, y: at.y, axis, side, waski, ...(stub && {stub})})
  const sides = boki.filter(side => tory.every((_, k) => prostoNa(side, k)))
  if (!sides.length) return klopot(zaDlugi(kind), at)
  if (layer === 'tram' && (kind.dawny || !kind.deep)) {
    const spot = miejsceNaPrzystanek(view, at.x, at.y, {stub, bok: o.bok, ...(o.price && {price: o.price})})
    if (typeof spot === 'string') return klopot(spot, at)
    if (kind.dawny) return out(spot.side, spot.waski)
    for (const p of tory) {
      const road = carMask(view, p.x, p.y)
      if (view.rail(p.x, p.y)) return klopot('Na skrzyżowaniu z koleją nikt nie chce czekać', p)
      if (road && !wzdluz(road, axis)) return klopot(SKRZYZOWANIE, p)
    }
    return out(o.stoi?.side ?? spot.side, true)
  }
  if (layer === 'tram') {
    const street = tory.find(p => carAt(view, p.x, p.y))
    if (street) return klopot('Ten potrzebuje torów poza jezdnią. W ulicy zmieszczą się te, które stoją na samym chodniku.', street)
  }
  // Przebudowa trzyma się swojej strony, a nowy przystanek tej, którą wybrał gracz
  const woli = o.stoi?.side ?? o.bok
  const order = woli === undefined ? sides : sides.toSorted((a, b) => Number(b === woli) - Number(a === woli))
  if (kind.uklad) return dwustronny(view, kind, {...at, axis}, order, stub, o, side => out(side, false))
  // Drugą stronę bierze się dopiero wtedy, gdy na swojej się nie mieści
  const side = woli === undefined ? strona(view, kind, at, axis, layer, order, o) : pierwsza(view, kind, at, axis, layer, order, o)
  return typeof side === 'number' ? out(side, false) : side
}

/** Peron z torem po każdej stronie: najchętniej tam, gdzie drugi tor już leży, a gdzie go nie ma, tam przyjdzie razem z peronem */
function dwustronny(
  view: Widok,
  kind: StopType,
  at: Point & {axis: Dir},
  order: readonly Dir[],
  stub: Point[] | null,
  o: Warunki,
  out: (side: Dir) => Ustawienie
): Ustawienie | Klopot {
  let why: Klopot | null = null
  let best: Ustawienie | null = null
  let least = Infinity
  for (const side of order) {
    const found = strona(view, kind, at, at.axis, 'rail', [side], o)
    const drugi = typeof found === 'number' ? drugiTorPrzy(view, kind, {...at, side}, stub, o) : found
    if (drugi === null) return out(side)
    if ('error' in drugi) {
      why ??= drugi
      continue
    }
    // Przebudowa i wybór gracza trzymają się pierwszej strony, na której wszystko się mieści
    const cost = o.stoi || o.bok !== undefined ? 0 : drugi.path.reduce((sum, p) => sum + (o.price?.(p) ?? 0), drugi.cena)
    if (best && cost >= least) continue
    best = {...out(side), drugi}
    least = cost
  }
  return best ?? why!
}

/** Tyle pól linii za peronem sprawdza się, zanim gra powie, że drugi tor nie ma gdzie do niej wrócić */
const POWROT = 10

/**
 * Drugi tor przy peronie dwustronnym: wzdłuż całego peronu i na obu końcach z powrotem do linii. Null, gdy już tam leży.
 * Gdzie linia się kończy, tam kończy się i on.
 */
function drugiTorPrzy(
  view: Widok,
  kind: StopType,
  s: Point & {axis: Dir; side: Dir},
  stub: Point[] | null,
  o: Warunki
): DrugiTor | Klopot | null {
  const {axis, side} = s
  const nowy: Stojacy = {layer: 'rail', ...s, level: kind.ranga}
  const uklad = kind.uklad!
  const zlinia = zTorem(view, 'rail', {path: stub ?? [], wiadukty: []})
  const wolne = new Set(o.stoi && obrys(o.stoi).map(p => tileKey(p.x, p.y)))
  const zajmie = new Set(obrys(nowy, kind).map(p => tileKey(p.x, p.y)))
  const razem: TileView = {
    ...zlinia,
    blocked: (x, y) => zajmie.has(tileKey(x, y)) || (zlinia.blocked(x, y) && !wolne.has(tileKey(x, y)))
  }
  const rzad = polaDrugiego(nowy, miejsceDrugiego(s, uklad), kind)
  const lezy = (v: TileView, p: Point, k: number): boolean =>
    przyPeronie(v.rail(p.x, p.y), axis, opposite(side), zaPeron(axis, k, rzad.length))
  if (rzad.every((p, k) => lezy(view, p, k))) return null
  const bladToru = (path: readonly Point[], v = razem): Klopot | null => {
    const {error, at} = checkTrack(v, 'rail', path, o.limits)
    const p = path[at]!
    return error && klopot(error === 'zajete' ? (o.nazwij?.(p) ?? TRACK_ERRORS.zajete) : TRACK_ERRORS[error], p)
  }
  for (const p of rzad) {
    if (view.wiadukt?.(p.x, p.y)) return klopot(WIADUKT, p)
    if (o.zajety?.(p)) return klopot('Tu jest już przystanek', p)
    if (!isWater(view.kind(p.x, p.y)) && !isBuildable(view.kind(p.x, p.y))) return klopot(W_TUNELU, p)
    if (view.road(p.x, p.y)) return klopot('Na przejeździe przystanek się nie zmieści', p)
  }
  const zle = bladToru(rzad)
  if (zle) return zle
  const zRzedem = zTorem(razem, 'rail', {path: rzad, wiadukty: []})
  const pierwszy = srodkiem(nowy, kind)
  const doLinii = uklad === 'wyspa' ? opposite(side) : side

  /** Od końca peronu z powrotem do linii; pusty, gdy ona też się tu kończy */
  const powrot = (d: Dir): Point[] | Klopot => {
    const [koniec, start] = d === axis ? [pierwszy.at(-1)!, rzad.at(-1)!] : [pierwszy[0]!, rzad[0]!]
    const skret = ([1, -1] as const).map(by => turn(d, by)).find(e => DX[e] * DX[doLinii] + DY[e] * DY[doLinii] > 0)!
    const wBok = uklad === 'dwa' ? 1 : isDiagonal(axis) ? 3 : 2
    const rozjazd = (p: Point): boolean => !razem.przytorze?.(p.x, p.y) && !razem.wiadukt?.(p.x, p.y) && !razem.road(p.x, p.y)
    let why: Klopot | null = null
    // Najładniej jest zaraz za peronem, ale gdy coś tam stoi, drugi tor pobiegnie obok kawałek dalej
    for (const n of [1, 2, 3, 4, 5]) {
      const obok = Array.from({length: n}, (_, i) => krok(start, d, i + 1))
      const path = [...obok, ...Array.from({length: wBok}, (_, i) => krok(obok.at(-1)!, skret, i + 1))]
      const end = path.at(-1)!
      if (!wzdluz(razem.rail(end.x, end.y), axis) || !hasDir(razem.rail(end.x, end.y), d) || !rozjazd(end)) continue
      const bad = bladToru([start, ...path], zRzedem)
      if (!bad) return path
      why ??= bad
    }
    // Za peronem linia skręca: drugi tor szuka w niej najbliższego miejsca
    const linia = dalejPoLinii(razem, koniec, d, POWROT)
    const za = krok(start, d)
    const bad = linia.pola.length ? bladToru([start, za], zRzedem) : null
    if (!bad) {
      const zaPolem = zTorem(zRzedem, 'rail', {path: [start, za], wiadukty: []})
      const drogi = linia.pola.filter(rozjazd).flatMap(cel => {
        const cost = (x: number, y: number): number => (razem.rail(x, y) && (x !== cel.x || y !== cel.y) ? Infinity : 0)
        const path = planTrack(zaPolem, 'rail', za, cel, o.limits, {cost})
        return path && !bladToru(path, zaPolem) ? [path] : []
      })
      const best = drogi.toSorted((a, b) => a.length - b.length)[0]
      if (best) return best
    }
    if (linia.koniec && !why) return []
    return why ?? bad ?? klopot('Drugi tor nie ma tu jak wrócić do linii', linia.pola[0] ?? koniec)
  }

  const [tyl, przod] = [powrot(opposite(axis)), powrot(axis)]
  if (!Array.isArray(tyl)) return tyl
  if (!Array.isArray(przod)) return przod
  if (!tyl.length && !przod.length)
    return klopot(
      msg('Tor kończy się zaraz za peronem, a drugi ma się w niego wpiąć. Przedłuż go o {n} {n|pole|pola|pól}.', {
        n: uklad === 'wyspa' ? 4 : 3
      }),
      pierwszy.at(-1)!
    )
  const path = [...tyl.toReversed(), ...rzad, ...przod]
  const bad = bladToru(path)
  if (bad) return bad
  const gotowe = zTorem(razem, 'rail', {path, wiadukty: []})
  const krzywe = rzad.find((p, k) => !lezy(gotowe, p, k))
  if (krzywe) return klopot('Tędy biegnie tor', krzywe)
  const check = checkTrack(razem, 'rail', path, o.limits)
  const druty = (view.wire?.(s.x, s.y) ?? 0) & 1 ? bezDrutu(razem, path) : []
  return {path, check, druty, cena: check.cost + druty.length * WIRE_COST}
}

/** Pola linii za tym polem, w stronę `d`, i to, czy zaraz się ona kończy */
function dalejPoLinii(view: TileView, od: Point, d: Dir, ile: number): {pola: Point[]; koniec: boolean} {
  const pola: Point[] = []
  let [p, into] = [od, d]
  while (pola.length < ile) {
    const next = [0, 1, -1].map(by => turn(into, by)).find(e => hasDir(view.rail(p.x, p.y), e))
    if (next === undefined) return {pola, koniec: true}
    p = krok(p, next)
    into = next
    pola.push(p)
  }
  return {pola, koniec: false}
}

function pierwsza(view: Widok, kind: StopType, at: Point, axis: Dir, layer: Layer, order: readonly Dir[], o: Warunki): Dir | Klopot {
  let why: Klopot | null = null
  for (const d of order) {
    const side = strona(view, kind, at, axis, layer, [d], o)
    if (typeof side === 'number') return side
    why ??= side
  }
  return why!
}

/** Czy obok jezdni zostaje chodnik, na którym da się czekać. Trzy pasy na jednym polu zabierają go cały. */
const maChodnik = ({half, wide}: Przekroj): boolean => half - (wide - 1) / 2 < 0.3

/** Czy przystanek przetrwa przebudowę jezdni na taką o jednym polu szerokości */
export const zostajePrzy = (z: {przekroj: Przekroj; dir: Dir}, axis: Dir): boolean =>
  z.przekroj.wide === 1 && maChodnik(z.przekroj) && (z.dir === axis || z.przekroj.pasy.some(p => p.way === -1))

/** Droga przy przystanku autobusowym ma zostać prosta i tej samej szerokości, inaczej autobus nie miałby gdzie stanąć */
export function przystanekNaDrodze(
  view: {pasy(x: number, y: number): number},
  przystanek: (p: Point) => (Stojacy & {name: string}) | undefined,
  zmiany: readonly Zmiana[]
): Klopot | null {
  for (const z of zmiany) {
    const s = przystanek(z)
    if (s?.layer !== 'bus') continue
    const straight = z.road !== 0 && dirsOf(z.road).every(d => (d & 3) === (s.axis & 3))
    const now = czytaj(z.pasy)
    const same = z.pasy === view.pasy(z.x, z.y) || now === null || (now.rola === 'prosta' && zostajePrzy(now, s.axis))
    if (!straight || !same) return klopot(msg('Przy tej drodze stoi przystanek {nazwa}. Najpierw trzeba go zburzyć.', {nazwa: s.name}), z)
  }
  return null
}

/** Dlaczego autobus nie stanie na tym polu prosto przy krawężniku */
function zlaJezdnia(view: Widok, p: Point, axis: Dir | null): Msg | null {
  const mask = carMask(view, p.x, p.y)
  if (!mask)
    return axis === null ? 'Przystanek autobusowy stawia się przy drodze' : 'Tu droga już się skończyła, a ten przystanek jest dłuższy'
  if (isWater(view.kind(p.x, p.y))) return 'Na moście nikt nie wysiada'
  if (!isBuildable(view.kind(p.x, p.y))) return W_TUNELU
  if (view.wiadukt?.(p.x, p.y)) return WIADUKT
  if (view.rail(p.x, p.y)) return 'Na przejeździe kolejowym nikt nie czeka'
  if (['ekspresowka', 'autostrada'].includes(roadType(view.surface(p.x, p.y)).key))
    return 'Na tak szybkiej drodze nikt nie czeka na autobus'
  const z = czytaj(view.pasy?.(p.x, p.y) ?? 0)
  if (z?.rola === 'skos' || z?.rola === 'zalom') return NA_SZEROKIM_SKOSIE
  if (z ? z.rola === 'skrzyzowanie' || z.rola === 'wezel' : dirsOf(mask).length > 2) return SKRZYZOWANIE
  if (z?.rola === 'prosta' && !maChodnik(z.przekroj)) return 'Trzy pasy zajęły tu cały chodnik. Autobus potrzebuje zwykłej ulicy.'
  const here = z ? (z.rola === 'prosta' ? z.dir : null) : straightAxis(mask)
  return here === null || (axis !== null && (here & 3) !== (axis & 3)) ? 'Na zakręcie autobus nie stanie prosto. Pole dalej już tak.' : null
}

function przyJezdni(view: Widok, kind: StopType, at: Point, o: Warunki): Ustawienie | Klopot {
  const error = zlaJezdnia(view, at, null)
  if (error) return klopot(error, at)
  const z = czytaj(view.pasy?.(at.x, at.y) ?? 0)
  const wide = z?.rola === 'prosta' ? z : null
  const dir = wide ? wide.dir : straightAxis(carMask(view, at.x, at.y))!
  if (isDiagonal(dir) && (kind.long > 1 || kind.deep))
    return klopot('Przy ulicy na skos zmieści się tylko przystanek, który stoi na samym chodniku', at)
  const oneWay = wide?.przekroj.pasy.every(p => p.way === 1) ?? false
  /** Kierunek jazdy i pole, przy którym jest jego prawy krawężnik */
  let ways = [dir, ...(oneWay ? [] : [opposite(dir)])].map(d => ({
    d,
    at: wide ? krok(at, turn(dir, 2), (d === dir ? wide.przekroj.wide - 1 : 0) - wide.kol) : at
  }))
  const {stoi, want = stoi?.axis} = o
  // Wskazany krawężnik ma pierwszeństwo, a przy przebudowie środek przystanku nie może przeskoczyć na drugą stronę alei
  if (want !== undefined) ways = ways.toSorted((a, b) => Number(b.d === want) - Number(a.d === want))
  if (stoi) ways = ways.filter(w => w.at.x === stoi.x && w.at.y === stoi.y)
  let why: Klopot | null = null
  let best: Ustawienie | null = null
  let least = Infinity
  for (const w of ways) {
    const side = turn(w.d, 2)
    const jezdnie = polaPeronu(kind, w.d).map(i => krok(w.at, w.d, i))
    const bad = jezdnie.flatMap(p => {
      const error = o.zajety?.(p) ? 'Tu jest już przystanek' : zlaJezdnia(view, p, w.d)
      return error ? [klopot(error, p)] : []
    })[0]
    const found = bad ?? (kind.deep ? strona(view, kind, w.at, w.d, 'bus', [side], o) : side)
    if (typeof found !== 'number') {
      why ??= found
      continue
    }
    const here = {...w.at, axis: w.d, side, waski: !kind.deep}
    if (want !== undefined || !o.price || !kind.deep) return here
    const cost = obrys({layer: 'bus', level: kind.ranga, x: here.x, y: here.y, axis: w.d, side}, kind).reduce(
      (sum, p) => sum + o.price!(p),
      0
    )
    if (best && cost >= least) continue
    best = here
    least = cost
  }
  return best ?? why!
}

/** Tyle pól wody przed pomostem musi być wolnych, żeby było czym podpłynąć */
const PRZED_POMOSTEM = 3
const PRZED_RAMPA = 4
/** Na rzece wystarczy o pole mniej: na wąskiej i tak pływają same małe statki, a krótki prom staje dziobem do obu brzegów */
const przedPomostem = (kind: StopType, naRzece: boolean): number => (kind.auta ? PRZED_RAMPA : PRZED_POMOSTEM) - (naRzece ? 1 : 0)
/** Dwa pomosty naprzeciw siebie, na dwóch brzegach rzeki: tyle pól dzieli je co najmniej, żeby prom miał między nimi po czym płynąć */
const PRZEPRAWA = {ludzie: 3, auta: 4} as const

/** Tyle pól od wskazanego miejsca szuka się lepszego kawałka brzegu, bo linia wody rzadko jest równa */
const PRZYCIAGA = 2

/** Przystań: pomost na pierwszym polu wody, a za nim ląd na poczekalnię. Wskazać można i wodę, i brzeg. */
function przyBrzegu(view: Widok, kind: StopType, at: Point, o: Warunki): Ustawienie | Klopot {
  const szukaj = kind.morski ? przyPalach : naBrzegu
  const tu = szukaj(view, kind, at, o)
  if (!nieDaSie(tu) || o.stoi) return tu
  const obok: Point[] = []
  for (let dx = -PRZYCIAGA; dx <= PRZYCIAGA; dx++)
    for (let dy = -PRZYCIAGA; dy <= PRZYCIAGA; dy++) if (dx || dy) obok.push({x: at.x + dx, y: at.y + dy})
  obok.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))
  let why = tu
  for (const p of obok) {
    const spot = szukaj(view, kind, p, o)
    if (!nieDaSie(spot)) return spot
    if (why.error === POZA_BRZEGIEM || why.error === BEZ_PALI) why = spot
  }
  return why
}

const POZA_BRZEGIEM = 'Przystań stawia się na brzegu: jedną nogą na lądzie, drugą w wodzie'
const BEZ_PALI = 'Pirs przystawia się do budynku, który stoi na morzu'

/** Pirs na pełnym morzu: z tyłu ma budynek na palach, a z przodu wodę, po której ktoś podpłynie */
function przyPalach(view: Widok, kind: StopType, at: Point, o: Warunki): Ustawienie | Klopot {
  const want = o.stoi?.axis ?? o.want
  const osie: Dir[] = [0, 2, 4, 6]
  let why: Klopot | null = null
  for (const axis of want === undefined ? osie : osie.toSorted((a, b) => Number(b === want) - Number(a === want))) {
    const side = turn(axis, 2)
    if (!o.naPalach?.(krok(at, side, kind.deep + 1))) continue
    const bad = zlyPirs(view, kind, {layer: 'woda', ...at, axis, side, level: kind.ranga}, o)
    if (!bad) return {x: at.x, y: at.y, axis, side, waski: false}
    why ??= bad
  }
  return why ?? klopot(BEZ_PALI, at)
}

/** Co przeszkadza pirsowi w tym miejscu; null, gdy nic. Pyta o to także budynek, który przychodzi na morze razem z nim. */
export function zlyPirs(view: Widok, kind: StopType, s: Stojacy, o: Pick<Warunki, 'stoi' | 'nazwij'> = {}): Klopot | null {
  const wolne = new Set(o.stoi && obrys(o.stoi).map(p => tileKey(p.x, p.y)))
  for (const p of obrys(s, kind)) {
    if (!inWorld(p.x, p.y) || !isMorze(view.kind(p.x, p.y))) return klopot('Na pirs brakuje tu morza', p)
    if (view.bridge(p.x, p.y) || view.wiadukt?.(p.x, p.y) || view.rail(p.x, p.y) | view.tram(p.x, p.y) | view.road(p.x, p.y))
      return klopot('Tędy biegnie most', p)
    if (view.blocked(p.x, p.y) && !wolne.has(tileKey(p.x, p.y))) return klopot(o.nazwij?.(p) ?? 'Na pirs nie ma tu miejsca', p)
  }
  return wolnaWoda(view, kind, s, wolne)
}
function naBrzegu(view: Widok, kind: StopType, at: Point, o: Warunki): Ustawienie | Klopot {
  const mokro = (p: Point): boolean => inWorld(p.x, p.y) && isWater(view.kind(p.x, p.y))
  const wskazana = mokro(at)
  const want = o.stoi?.axis ?? o.want
  const osie: Dir[] = [0, 2, 4, 6]
  let why: Klopot | null = null
  for (const axis of want === undefined ? osie : osie.toSorted((a, b) => Number(b === want) - Number(a === want))) {
    const side = turn(axis, 2)
    const p = wskazana ? {x: at.x, y: at.y} : krok(at, side, -1)
    if (!mokro(p) || mokro(krok(p, side))) continue
    const bad = zlyBrzeg(view, kind, {layer: 'woda', ...p, axis, side, level: kind.ranga}, o)
    if (!bad) return {...p, axis, side, waski: false}
    why ??= bad
  }
  return why ?? klopot(POZA_BRZEGIEM, at)
}

function zlyBrzeg(view: Widok, kind: StopType, s: Stojacy, o: Warunki): Klopot | null {
  const wolne = new Set(o.stoi && obrys(o.stoi).map(p => tileKey(p.x, p.y)))
  const srodek = new Set(przejscie(s, kind).map(p => tileKey(p.x, p.y)))
  const most = (p: Point): boolean =>
    !!view.bridge(p.x, p.y) || !!view.wiadukt?.(p.x, p.y) || (view.rail(p.x, p.y) | view.tram(p.x, p.y) | view.road(p.x, p.y)) !== 0
  const stoi = (p: Point): boolean => view.blocked(p.x, p.y) && !wolne.has(tileKey(p.x, p.y))
  if (most(s)) return klopot('Tędy biegnie most', s)
  if (stoi(s)) return klopot(o.nazwij?.(s) ?? 'Coś tu stoi', s)
  for (const p of obrys(s, kind)) {
    if (p.x === s.x && p.y === s.y) continue
    // Droga może się kończyć pod samą rampą, a chodnik przy pomoście: tędy i tak ktoś ma przejść
    const dochodzi = srodek.has(tileKey(p.x, p.y)) && !view.rail(p.x, p.y) && !view.tram(p.x, p.y) && (kind.auta || !carAt(view, p.x, p.y))
    const error = dochodzi && view.road(p.x, p.y) ? null : przeszkoda(view, kind, p, o, wolne)
    // Boki stoją na palach, więc brzeg może tam wejść głębiej w ląd; środkiem trzeba przejść suchą nogą
    if (error === MOKRO && !srodek.has(tileKey(p.x, p.y)) && !most(p) && !stoi(p)) continue
    if (error === MOKRO) return klopot('Brzeg jest tu za bardzo powyginany na tak dużą przystań', p)
    if (error) return klopot(error, p)
  }
  const ciasno = wolnaWoda(view, kind, s, wolne)
  if (ciasno || !kind.auta) return ciasno
  const za = dojazdDo(s, kind)
  if (!isBuildable(view.kind(za.x, za.y))) return klopot('Za rampą nie ma miejsca na drogę, więc auta tu nie dojadą', za)
  return stoi(za) ? klopot('Za rampą coś stoi i auta nie miałyby którędy wjechać', za) : null
}

/** Czy przed pomostem jest dość wody, żeby czymś podpłynąć */
function wolnaWoda(view: Widok, kind: StopType, s: Stojacy, wolne: ReadonlySet<number>): Klopot | null {
  const most = (p: Point): boolean =>
    !!view.bridge(p.x, p.y) || !!view.wiadukt?.(p.x, p.y) || (view.rail(p.x, p.y) | view.tram(p.x, p.y) | view.road(p.x, p.y)) !== 0
  for (let r = 1; r <= przedPomostem(kind, view.kind(s.x, s.y) === Terrain.RIVER); r++)
    for (const i of [0, -1, 1]) {
      const p = krok(krok(s, s.side, -r), s.axis, i)
      if (!inWorld(p.x, p.y) || !isWater(view.kind(p.x, p.y)))
        return klopot('Za mało wody przed pomostem: statek nie miałby jak podpłynąć', p)
      if (most(p) || (view.blocked(p.x, p.y) && !wolne.has(tileKey(p.x, p.y)))) return klopot('Statek nie ma tędy jak podpłynąć', p)
    }
  return null
}

/** Tyle pól za peronem potrzebuje rozjazd do drugiego toru, razem z końcem, od którego można ciągnąć linię dalej */
const NA_ROZJAZD = 4

/**
 * Kawałek prostego toru, który przychodzi z przystankiem stawianym w szczerym polu, żeby nie trzeba było znać kolejności.
 * Gdzie się nie mieści, tam mówi, co mu przeszkadza.
 */
function* zaczatki(view: Widok, kind: StopType, layer: Szyny, at: Point, o: Warunki): Generator<Point[] | Klopot> {
  const {want, bok, limits, nazwij} = o
  const street = layer === 'tram' ? carMask(view, at.x, at.y) : 0
  const along = street ? straightAxis(street) : null
  if (street && along === null) return
  const chce = want === undefined ? undefined : ((want & 3) as Dir)
  const axes: readonly Dir[] = street
    ? [along!]
    : chce === undefined
      ? [2, 0, 1, 3]
      : // Kto sam obrócił przystanek, ten chce go dokładnie tak
        bok === undefined
        ? [chce, turn(chce, 2), turn(chce, 1), turn(chce, 3)]
        : [chce]
  for (const axis of axes) {
    const half = Math.max(1, polaPeronu(kind, axis).at(-1)! + (kind.uklad ? NA_ROZJAZD : 0))
    const path = Array.from({length: 2 * half + 1}, (_, i) => krok(at, axis, i - half))
    const {error, at: zle} = checkTrack(view, layer, path, limits)
    const p = path[zle]!
    yield error ? klopot(error === 'zajete' ? (nazwij?.(p) ?? TRACK_ERRORS.zajete) : TRACK_ERRORS[error], p) : path
  }
}

/** Gdzie i jak stanie przystanek tego rodzaju na wskazanym polu albo co mu przeszkadza */
export function ustaw(view: Widok, kind: StopType, layer: Layer, x: number, y: number, o: Warunki): Ustawienie | Klopot {
  const at = {x, y}
  if (layer === 'bus') return przyJezdni(view, kind, at, o)
  if (layer === 'woda') return przyBrzegu(view, kind, at, o)
  if (maska(view, layer, at)) return przyTorze(view, kind, layer, at, null, o)
  let why: Klopot | null = null
  for (const stub of zaczatki(view, kind, layer, at, o)) {
    const found = Array.isArray(stub) ? przyTorze(view, kind, layer, at, stub, o) : stub
    if (!nieDaSie(found)) return found
    why ??= found
  }
  return why ?? klopot('Przystanek nie ma tu miejsca na tor i peron', at)
}
