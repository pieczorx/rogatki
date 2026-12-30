import {bit, countDirs, type Dir, dirsOf, dirTo, DX, DY, hasDir, isDiagonal, opposite, type Point, turn, turnBetween} from './geo.ts'
import {buildingType} from './catalog/buildings.ts'
import {carAt, carMask, footAt} from './drogi.ts'
import {type Msg} from './i18n/tlumacz.ts'
import {platformSide} from './miasta.ts'
import {cellsOf, type Turn} from './obrys.ts'
import {czytaj, osieTorow} from './pasy.ts'
import {type PlanPary, planujPare, type Zasady} from './pary.ts'
import {drugiTor, odOsi, slepyKoniec, torOdLewej} from './pierwszenstwo.ts'
import {
  checkTrack,
  crossesCleanly,
  straightAxis,
  tileCost,
  TRACK_ERRORS,
  type TileView as Pola,
  type TrackLimits,
  type TrackTaste
} from './rail.ts'
import {poleSkosu, rzedy, srodekSkosu} from './ukos.ts'
import {isBuildable} from './worldgen.ts'

/** Planowanie torów tramwajowych: ulicą, parą, z pętlą na końcu. Klient tym pokazuje podgląd, a serwer sprawdza każdy tor osobno. */

/** Podkład wydzielonego torowiska. Numer leży w warstwie `surface`, bo bez drogi nikt jej nie używa. */
export const PODKLADY = [
  {id: 0, name: 'Trawnik'},
  {id: 1, name: 'Beton'},
  {id: 2, name: 'Tłuczeń'}
] as const

/** Jezdnia to nie to samo co chodnik, dlatego tramwaj pyta też o nawierzchnię */
type TileView = Pola & {surface(x: number, y: number): number; pasy?(x: number, y: number): number}

/** Pole obok w kierunku `d`, `n` pól dalej */
const krok = (p: Point, d: Dir, n = 1): Point => ({x: p.x + DX[d] * n, y: p.y + DY[d] * n})

/** Wskazany pas alei z torowiskiem znaczy jej środek: tam czeka miejsce na szyny. Z dwóch torów bierze się ten bliższy. */
export function naSrodek(view: Pick<TileView, 'pasy'>, p: Point): Point {
  const z = czytaj(view.pasy?.(p.x, p.y) ?? 0)
  if (!z || !('przekroj' in z) || z.przekroj.srodek !== 'torowisko') return p
  if (z.rola === 'skos') {
    const n = rzedy(z.przekroj.wide)
    const k = osieTorow(z.przekroj, true)
      .map(o => Math.round(o / Math.SQRT1_2))
      .toSorted((a, b) => Math.abs(a - z.kol + n) - Math.abs(b - z.kol + n))[0]!
    return poleSkosu(srodekSkosu(p.x, p.y, z.dir, z.kol - n), z.dir, k)
  }
  if (z.rola !== 'prosta') return p
  const kol = osieTorow(z.przekroj)
    .map(o => (z.przekroj.wide - 1) / 2 + o)
    .toSorted((a, b) => Math.abs(a - z.kol) - Math.abs(b - z.kol))[0]!
  return krok(p, turn(z.dir, 2), kol - z.kol)
}

/** Jazda pasem dla aut, chociaż obok jest gotowe torowisko */
const pasAlei = (view: TileView, x: number, y: number, d: Dir): boolean => {
  const far = odOsi(view, x, y)
  return far !== null && far >= 0.5 && (isDiagonal(d) || hasDir(carMask(view, x, y), opposite(d)))
}

/** W alei z dwoma torami przeskok z jednego na drugi: łuk po cięciwie byłby krótszy, ale zabrałby miejsce drugiemu */
const zmieniaTor = (view: TileView, x: number, y: number, d: Dir): boolean => {
  const [tu, stad] = [torOdLewej(view, x, y, d), torOdLewej(view, x - DX[d], y - DY[d], d)]
  return tu !== null && stad !== null && tu !== stad
}

/** Osobne torowisko wzdłuż ulicy: tuż obok jezdni, a przez boczne ulice na wprost */
function obokUlicy(view: TileView): TrackTaste {
  return {
    cost: (x, y, d) => {
      if (carAt(view, x, y)) return zmieniaTor(view, x, y, d) ? 24 : 14
      if (isDiagonal(d)) return 3
      const along = (by: number, n: number): boolean => {
        const q = krok({x, y}, turn(d, by), n)
        return hasDir(carMask(view, q.x, q.y), d) || hasDir(carMask(view, q.x, q.y), opposite(d))
      }
      return along(2, 1) || along(-2, 1) ? 0 : along(2, 2) || along(-2, 2) ? 2 : 5
    }
  }
}

/** Tor przyklejony do ulicy: zjedzie z niej dopiero wtedy, gdy ulicą się nie da */
function trzymajUlicy(view: TileView, from: Point, to: Point): TrackTaste {
  const street = carAt(view, from.x, from.y) || carAt(view, to.x, to.y)
  return {
    cost: (x, y, d) => {
      if (!street) return 0
      if (!carAt(view, x, y)) return 16
      if (pasAlei(view, x, y, d)) return 16
      if (zmieniaTor(view, x, y, d)) return 10
      return hasDir(carMask(view, x, y), opposite(d)) || odOsi(view, x, y) !== null ? 0 : 9
    },
    // Między domami łagodny łuk ściąłby narożnik kamienicy, więc tor skręca na samym skrzyżowaniu
    sharp: (x, y) => view.road(x, y) !== 0
  }
}

const gust = (view: TileView, from: Point, to: Point, obok: boolean): TrackTaste => (obok ? obokUlicy(view) : trzymajUlicy(view, from, to))

/** Najkrótsza para, której opłaca się dawać przejazd z toru na tor */
const KROTKA = 8

const zasady = (view: TileView, limits: TrackLimits, obok: boolean, nad: Zasady['nad']): Zasady => ({
  layer: 'tram',
  limits,
  gust: (from, to) => gust(view, from, to, obok),
  omija: (x, y, d) => pasAlei(view, x, y, d),
  ostro: true,
  // W jezdni mieści się jeden tor, więc tam linie muszą się nim dzielić
  osobno: (x, y) => !carAt(view, x, y),
  nad,
  rozjazd: {od: KROTKA, daleko: [7, 6, 5, 4, 3]}
})

/** Tor ulicą z jednego pola na drugie, a jeśli gracz tego chce i jest gdzie, od razu z drugim torem w przeciwną stronę */
export function planujTramwaj(
  view: TileView,
  from: Point,
  to: Point,
  limits: TrackLimits,
  para: boolean,
  obok = false,
  nad: Zasady['nad'] = null
): PlanPary | null {
  // Tor na jezdni jest dla aut tym samym co tor obok niej, ale tylko jedno z nich gracz wybrał
  const ulica = (path: readonly Point[]): number => path.reduce((n, p) => n + (carAt(view, p.x, p.y) === obok ? 6 : 0), 0)
  return planujPare(view, from, to, zasady(view, limits, obok, nad), para, ulica)
}

// --- Pętla ---

export const BRAK_KONCA: Msg = 'Wskaż ślepy koniec toru: tam tramwaj zawróci'
const NA_SKOS: Msg = 'Ten tor kończy się na skos. Dołóż mu jedno pole prosto.'

/** Pętla za ślepym końcem toru. Przy parze zaczyna się na prawym torze, a kończy na lewym. */
export function planujPetle(view: TileView, at: Point, limits: TrackLimits): {path: Point[]} | {error: Msg} {
  const d = slepyKoniec(view.tram(at.x, at.y))
  if (d === null) return {error: BRAK_KONCA}
  if (isDiagonal(d)) return {error: NA_SKOS}
  const ends = (p: Point): boolean => slepyKoniec(view.tram(p.x, p.y)) === d
  const [right, left] = [krok(at, turn(d, 2)), krok(at, turn(d, -2))]
  const start = ends(right) ? right : at
  const pair = ends(right) || ends(left)
  let why: Msg = 'Na pętlę trzeba wolnego placu za końcem toru, mniej więcej cztery na cztery'
  for (const long of [2, 1])
    for (const mirror of pair ? [1] : [1, -1]) {
      const straight = Array<number>(long).fill(0)
      const back = Array<number>(long).fill(-4)
      const turns = pair ? [1, ...straight, -1, -2, -3, ...back, -5] : [0, 1, ...straight, -1, -2, -3, ...back, -5, -5]
      const path = [start]
      for (const by of turns) path.push(krok(path.at(-1)!, turn(d, by * mirror)))
      const check = checkTrack(view, 'tram', path, limits)
      const crowded = path.slice(1, -1).some(p => view.tram(p.x, p.y) || view.road(p.x, p.y))
      if (!check.error && !crowded) return {path}
      if (check.error && check.error !== 'zajete') why = TRACK_ERRORS[check.error]
    }
  return {error: why}
}

// --- Zajezdnia ---

export const ZAJEZDNIA = 'zajezdnia'

export interface PlanZajezdni {
  /** Wjazd i trzy tory pod dachem */
  tory: Point[][]
  /** Cena samych torów */
  cost: number
  x: number
  y: number
  turn: Turn
}

/** Zajezdnia za ślepym końcem toru: zwrotnica rozdziela wjazd na trzy tory, a przy parze schodzą się na niej oba */
export function planujZajezdnie(view: TileView, at: Point, limits: TrackLimits): PlanZajezdni | {error: Msg} {
  const d = slepyKoniec(view.tram(at.x, at.y))
  if (d === null) return {error: 'Wskaż ślepy koniec toru: tam stanie zajezdnia'}
  if (isDiagonal(d)) return {error: NA_SKOS}
  const ends = (p: Point): boolean => slepyKoniec(view.tram(p.x, p.y)) === d
  const [r, l] = [turn(d, 2), turn(d, -2)]
  const start = ends(krok(at, r)) ? krok(at, r) : at
  const left = krok(start, l)
  const split = krok(start, d)
  const lane = (side: Dir | null): Point[] => {
    const from = side === null ? split : krok(split, side)
    return [split, ...[1, 2, 3, 4, 5].map(n => krok(from, d, n))]
  }
  const tory = [[start, ...lane(null)], lane(r), lane(l), ...(ends(left) ? [[left, split]] : [])]
  const front = krok(split, d, 2)
  const corners = [r, l].flatMap(side => [krok(front, side, 2), krok(krok(front, side, 2), d, 4)])
  const [x, y] = [Math.min(...corners.map(p => p.x)), Math.min(...corners.map(p => p.y))]
  const turned = (d / 2) as Turn
  const busy = cellsOf(buildingType(ZAJEZDNIA), turned).some(c => {
    const p = {x: x + c.x, y: y + c.y}
    const rails = view.rail(p.x, p.y) || view.tram(p.x, p.y) || view.road(p.x, p.y)
    return view.blocked(p.x, p.y) || !isBuildable(view.kind(p.x, p.y)) || rails !== 0
  })
  if (busy) return {error: 'Zajezdnia potrzebuje wolnego placu pięć na pięć, dwa pola za końcem toru'}
  // Zwrotnica należy do każdego z torów, a płaci się za nią raz
  const shared = view.tram(split.x, split.y) ? 0 : tileCost(view.kind(split.x, split.y), 'tram')
  let cost = shared
  for (const path of tory) {
    const check = checkTrack(view, 'tram', path, limits)
    if (check.error) return {error: TRACK_ERRORS[check.error]}
    cost += check.cost - shared
  }
  return {tory, cost, x, y, turn: turned}
}

// --- Przystanki ---

export interface Miejsce {
  axis: Dir
  side: Dir
  /** Przystanek mieści się w polu toru: na chodniku, na wysepce albo na podniesionej jezdni */
  waski: boolean
}

interface Warunki {
  /** Tor, który przyjdzie razem z przystankiem */
  stub?: readonly Point[] | null
  /** Cena ziemi pod peronem, żeby stanął po tańszej stronie */
  price?: (p: Point) => number
  /** Strona, którą wybrał gracz */
  bok?: Dir | undefined
}

/** Gdzie stanie przystanek tramwajowy na tym polu toru. W mieście nie trzeba dla niego burzyć kamienicy. */
export function miejsceNaPrzystanek(view: TileView, x: number, y: number, {stub, price, bok}: Warunki = {}): Miejsce | string {
  const along = stub && dirTo(stub[0]!.x, stub[0]!.y, x, y)
  if (view.wiadukt?.(x, y)) return 'Na wiadukcie ani pod nim przystanek się nie zmieści'
  const mask = view.tram(x, y) || (along ? bit(along) | bit(opposite(along)) : 0)
  if (!mask) return 'Przystanek stawia się przy torze tramwajowym'
  const axis = straightAxis(mask)
  if (axis === null) return TRACK_ERRORS['zla-stacja']
  if (view.rail(x, y)) return 'Na skrzyżowaniu z koleją nikt nie chce czekać'
  const road = carMask(view, x, y)
  if (countDirs(road) > 2 || (road && crossesCleanly(mask, road))) return 'Na skrzyżowaniu przystanek się nie zmieści. Pole dalej już tak.'
  const [r, l] = [turn(axis, 2), turn(axis, -2)]
  const sides: Dir[] = bok === l ? [l, r] : [r, l]
  const beside = (d: Dir): Point => krok({x, y}, d)
  // Na skos drugi tor i drugi pas leżą na polach między sąsiednimi rogami, a nie dopiero za nimi
  const obok = (d: Dir): Point[] => (isDiagonal(axis) ? [turn(d, 1), turn(d, -1), d] : [d]).map(beside)
  const naTorze = (p: Point): boolean => view.tram(p.x, p.y) !== 0
  const taken = (p: Point): boolean => naTorze(p) || view.rail(p.x, p.y) !== 0 || carAt(view, p.x, p.y)
  // Zbudowany chodnik to gotowy peron: ludzie już tu chodzą
  const paved = isDiagonal(axis) ? undefined : sides.find(d => footAt(view, beside(d).x, beside(d).y) && !taken(beside(d)))
  if (paved !== undefined) return {axis, side: paved, waski: true}
  if (!road) {
    // Strona wybrana przez gracza jest warta więcej niż tańsza ziemia
    const wide = platformSide(view, x, y, axis, bok === undefined ? price : p => Number(p.x !== beside(bok).x || p.y !== beside(bok).y))
    if (wide !== null) return {axis, side: wide, waski: false}
  }
  // Chodnik jest po tej stronie, po której nie ma już ani jezdni, ani drugiego toru
  const curb = sides.find(d => !obok(d).some(taken)) ?? sides.find(d => !obok(d).some(naTorze)) ?? sides[0]!
  return {axis, side: curb, waski: true}
}

/**
 * Koniec toru, w który celuje ktoś, kto wskazał pole tuż przed nim: tam nikt nie chce dziury na jedno pole. Pole z boku toru
 * zostaje polem z boku, bo obok może biec druga linia.
 */
export function chwycKoniec(mask: (x: number, y: number) => number, p: Point): Point | null {
  if (mask(p.x, p.y)) return p
  for (const by of [0, 1])
    for (let d = by; d < 8; d += 2) {
      const at = krok(p, d as Dir)
      const dalej = slepyKoniec(mask(at.x, at.y))
      if (dalej !== null && Math.abs(turnBetween(dalej, opposite(d as Dir))) <= 1) return at
    }
  return null
}

/** Na skos drugi tor pary biegnie sąsiednim rzędem pól, po prawej (1) albo po lewej (-1) */
function drugiNaSkos(view: Pick<TileView, 'tram'>, {x, y, axis}: {x: number; y: number; axis: Dir}): -1 | 0 | 1 {
  const [prawy, lewy] = ([1, -1] as const).map(by => {
    const p = krok({x, y}, turn(axis, by))
    return (view.tram(p.x, p.y) & (bit(axis) | bit(opposite(axis)))) !== 0
  })
  return prawy === lewy ? 0 : prawy ? 1 : -1
}

/** Pole drugiego toru przy tym samym przystanku: tramwaje w przeciwną stronę stają po drugiej stronie torowiska */
export function blizniak(view: Pick<TileView, 'tram' | 'wiadukt'>, s: {x: number; y: number; axis: Dir}): Point | null {
  const side = isDiagonal(s.axis) ? drugiNaSkos(view, s) : drugiTor(view, s.x, s.y, s.axis)
  if (!side) return null
  const p = krok(s, turn(s.axis, (isDiagonal(s.axis) ? 1 : 2) * side))
  // Z peronu nikt nie wsiądzie do tramwaju, który jedzie górą
  if (view.wiadukt?.(p.x, p.y)) return null
  const mask = view.tram(p.x, p.y)
  return dirsOf(mask).every(d => (d & 3) === (s.axis & 3)) ? p : null
}
