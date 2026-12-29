import {bit, countDirs, type Dir, dirsOf, dirTo, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey, turn} from './geo.ts'
import {buildingType} from './catalog/buildings.ts'
import {carAt, carMask, footAt} from './drogi.ts'
import {type Msg} from './i18n/tlumacz.ts'
import {platformSide, stubFor} from './miasta.ts'
import {cellsOf, type Turn} from './obrys.ts'
import {czytaj} from './pasy.ts'
import {drugiTor, odOsi, slepyKoniec} from './pierwszenstwo.ts'
import {
  checkTrack,
  crossesCleanly,
  planTrack,
  straightAxis,
  tileCost,
  TRACK_ERRORS,
  type TileView as Pola,
  type TrackLimits,
  type TrackTaste
} from './rail.ts'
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
const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y

/** Wskazany pas alei z torowiskiem znaczy jej środek: tam czeka miejsce na szyny */
export function naSrodek(view: Pick<TileView, 'pasy'>, p: Point): Point {
  const z = czytaj(view.pasy?.(p.x, p.y) ?? 0)
  if (z?.rola !== 'prosta' || z.przekroj.srodek !== 'torowisko') return p
  return krok(p, turn(z.dir, 2), (z.przekroj.wide - 1) / 2 - z.kol)
}

/** Jazda pasem dla aut, chociaż obok jest gotowe torowisko */
const pasAlei = (view: TileView, x: number, y: number, d: Dir): boolean => {
  const far = odOsi(view, x, y)
  return far !== null && far >= 0.5 && (isDiagonal(d) || hasDir(carMask(view, x, y), opposite(d)))
}

/** Osobne torowisko wzdłuż ulicy: tuż obok jezdni, a przez boczne ulice na wprost */
function obokUlicy(view: TileView): TrackTaste {
  return {
    cost: (x, y, d) => {
      if (carAt(view, x, y)) return 14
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
      return hasDir(carMask(view, x, y), opposite(d)) || odOsi(view, x, y) !== null ? 0 : 9
    },
    // Między domami łagodny łuk ściąłby narożnik kamienicy, więc tor skręca na samym skrzyżowaniu
    sharp: (x, y) => view.road(x, y) !== 0
  }
}

const gust = (view: TileView, from: Point, to: Point, obok: boolean): TrackTaste => (obok ? obokUlicy(view) : trzymajUlicy(view, from, to))

export const planujTor = (view: TileView, from: Point, to: Point, limits: TrackLimits, obok = false): Point[] | null =>
  planTrack(view, 'tram', from, to, limits, gust(view, from, to, obok))

const headings = (path: readonly Point[]): Dir[] => path.slice(1).map((q, i) => dirTo(path[i]!.x, path[i]!.y, q.x, q.y)!)

/** Prosto w bok od toru; `side` 1 to prawa ręka jadących */
const wBok = (d: Dir, side: 1 | -1): Dir => (isDiagonal(d) ? turn(d, side) : turn(d, 2 * side))

/** Drugi tor pary, po stronie `side` pierwszego. Null, gdy gdzieś po drodze się nie mieści. */
function drugi(view: TileView, path: readonly Point[], side: 1 | -1, limits: TrackLimits, obok: boolean): Point[] | null {
  const dirs = headings(path)
  const taken = new Set(path.map(p => tileKey(p.x, p.y)))
  const free = new Set<number>()
  path.forEach((p, i) => {
    for (const d of new Set([dirs[i - 1] ?? dirs[i]!, dirs[i] ?? dirs[i - 1]!]))
      for (const by of [1, 2, 3]) {
        const q = krok(p, turn(d, by * side))
        const key = tileKey(q.x, q.y)
        if (!taken.has(key)) free.add(key)
      }
  })
  const from = krok(path[0]!, wBok(dirs[0]!, side))
  const to = krok(path.at(-1)!, wBok(dirs.at(-1)!, side))
  if (!free.has(tileKey(from.x, from.y)) || !free.has(tileKey(to.x, to.y)) || same(from, to)) return null
  const street = gust(view, from, to, obok)
  const out = planTrack(view, 'tram', from, to, limits, {
    cost: (x, y, d) => (free.has(tileKey(x, y)) && !pasAlei(view, x, y, d) ? street.cost(x, y, d) : Infinity),
    sharp: () => true
  })
  return out && !checkTrack(view, 'tram', out, limits).error ? out : null
}

/** Po której stronie już biegnie drugi tor, żeby para nie zamieniła się miejscami w połowie ulicy */
function stronaPary(view: TileView, path: readonly Point[], dirs: readonly Dir[]): 1 | -1 | null {
  for (const [p, d] of [
    [path[0]!, dirs[0]!],
    [path.at(-1)!, dirs.at(-1)!]
  ] as const) {
    if (!view.tram(p.x, p.y)) continue
    const side = drugiTor(view, p.x, p.y, d)
    if (side) return side
  }
  return null
}

const cena = (view: TileView, path: readonly Point[], limits: TrackLimits, obok: boolean): number => {
  const street = path.reduce((n, p) => n + (carAt(view, p.x, p.y) === obok ? 6 : 0), 0)
  return checkTrack(view, 'tram', path, limits).cost + street
}

/** Najkrótsza para, której opłaca się dawać przejazd z toru na tor */
const KROTKA = 8

/** Przejazdy między torami przy ślepych końcach: tramwaj zmienia tam kabinę i wraca po właściwej stronie */
function rozjazdy(view: TileView, right: readonly Point[], left: readonly Point[], ends: {start: boolean; end: boolean}): Point[][] {
  if (right.length < KROTKA) return []
  const dirs = headings(right)
  const other = new Set(left.map(p => tileKey(p.x, p.y)))
  const half = Math.floor(right.length / 2)
  const out: Point[][] = []
  /** Oba tory biegną tu prosto, obok siebie */
  const straight = (i: number): boolean => {
    const [a, d, b] = [dirs[i - 1], dirs[i], dirs[i + 1]]
    if (d === undefined || a !== d || b !== d || isDiagonal(d)) return false
    return [-1, 0, 1].every(n => {
      const q = krok(right[i + n]!, turn(d, -2))
      return other.has(tileKey(q.x, q.y))
    })
  }
  const find = (order: readonly number[], cross: (i: number, d: Dir) => [Point, Point]): void => {
    const i = order.find(k => straight(k))
    if (i === undefined) return
    const pair = cross(i, dirs[i]!)
    // Przy peronie zwrotnica nie stanie
    if (pair.every(p => !view.blocked(p.x, p.y))) out.push(pair)
  }
  const far = [7, 6, 5, 4, 3]
  if (ends.end)
    find(
      far.map(k => right.length - 1 - k).filter(i => i > half),
      (i, d) => [right[i]!, krok(right[i]!, turn(d, -3))]
    )
  if (ends.start)
    find(
      far.filter(i => i < half - 1),
      (i, d) => [krok(right[i]!, turn(d, -2)), krok(right[i]!, d)]
    )
  return out
}

export interface PlanTramwaju {
  /** Kolejne tory do położenia: pierwszy, drugi z pary i przejazdy między nimi */
  tory: Point[][]
  /** Miała być para, ale jest miejsce tylko na jeden tor */
  ciasno: boolean
}

/** Tor ulicą z jednego pola na drugie, a jeśli gracz tego chce i jest gdzie, od razu z drugim torem w przeciwną stronę */
export function planujTramwaj(
  view: TileView,
  from: Point,
  to: Point,
  limits: TrackLimits,
  para: boolean,
  obok = false
): PlanTramwaju | null {
  const path = planujTor(view, from, to, limits, obok)
  if (!path) return null
  if (!para || path.length < 2 || checkTrack(view, 'tram', path, limits).error) return {tory: [path], ciasno: false}
  const dirs = headings(path)
  const known = stronaPary(view, path, dirs)
  const options = (known ? [known] : ([-1, 1] as const)).flatMap(side => {
    const twin = drugi(view, path, side, limits, obok)
    return twin ? [{side, twin, cost: cena(view, twin, limits, obok)}] : []
  })
  const best = options.toSorted((a, b) => a.cost - b.cost)[0]
  if (!best) return {tory: [path], ciasno: true}
  const fresh = {
    start: !view.tram(path[0]!.x, path[0]!.y),
    end: !view.tram(path.at(-1)!.x, path.at(-1)!.y)
  }
  // Prawy tor liczony w stronę trasy; gdy pierwszy okazał się lewym, kierunek trasy się odwraca
  const cross =
    best.side === -1
      ? rozjazdy(view, path, best.twin, fresh)
      : rozjazdy(view, path.toReversed(), best.twin, {start: fresh.end, end: fresh.start})
  return {tory: [path, best.twin, ...cross], ciasno: false}
}

// --- Pętla ---

export const BRAK_KONCA: Msg = 'Wskaż ślepy koniec toru: tam tramwaj zawróci'

/** Pętla za ślepym końcem toru. Przy parze zaczyna się na prawym torze, a kończy na lewym. */
export function planujPetle(view: TileView, at: Point, limits: TrackLimits): {path: Point[]} | {error: Msg} {
  const d = slepyKoniec(view.tram(at.x, at.y))
  if (d === null || isDiagonal(d)) return {error: BRAK_KONCA}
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
  if (d === null || isDiagonal(d)) return {error: 'Wskaż ślepy koniec toru: tam stanie zajezdnia'}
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

/** Trzy pola toru pod przystanek, który staje, zanim ktokolwiek położył tory: w ulicy wzdłuż jezdni, w polu tak jak przy kolei */
export function zaczatek(view: TileView, x: number, y: number, want: Dir | undefined, limits: TrackLimits): Point[] | null {
  const road = carMask(view, x, y)
  if (!road) return stubFor(view, 'tram', x, y, want, limits)
  const axis = straightAxis(road)
  if (axis === null) return null
  const path = [krok({x, y}, opposite(axis)), {x, y}, krok({x, y}, axis)]
  return checkTrack(view, 'tram', path, limits).error ? null : path
}

interface Warunki {
  /** Tor, który przyjdzie razem z przystankiem */
  stub?: readonly Point[] | null
  /** Cena ziemi pod peronem, żeby stanął po tańszej stronie */
  price?: (p: Point) => number
}

/** Gdzie stanie przystanek tramwajowy na tym polu toru. W mieście nie trzeba dla niego burzyć kamienicy. */
export function miejsceNaPrzystanek(view: TileView, x: number, y: number, {stub, price}: Warunki = {}): Miejsce | string {
  const along = stub && dirTo(stub[0]!.x, stub[0]!.y, x, y)
  if (view.wiadukt?.(x, y)) return 'Na wiadukcie ani pod nim przystanek się nie zmieści'
  const mask = view.tram(x, y) || (along ? bit(along) | bit(opposite(along)) : 0)
  if (!mask) return 'Przystanek stawia się przy torze tramwajowym'
  const axis = straightAxis(mask)
  if (axis === null) return TRACK_ERRORS['zla-stacja']
  if (view.rail(x, y)) return 'Na skrzyżowaniu z koleją nikt nie chce czekać'
  const road = carMask(view, x, y)
  if (countDirs(road) > 2 || (road && crossesCleanly(mask, road))) return 'Na skrzyżowaniu przystanek się nie zmieści. Pole dalej już tak.'
  const sides: Dir[] = [turn(axis, 2), turn(axis, -2)]
  const beside = (d: Dir): Point => krok({x, y}, d)
  const taken = (p: Point): boolean => view.tram(p.x, p.y) !== 0 || view.rail(p.x, p.y) !== 0 || carAt(view, p.x, p.y)
  // Zbudowany chodnik to gotowy peron: ludzie już tu chodzą
  const paved = isDiagonal(axis) ? undefined : sides.find(d => footAt(view, beside(d).x, beside(d).y) && !taken(beside(d)))
  if (paved !== undefined) return {axis, side: paved, waski: true}
  if (!road) {
    const wide = platformSide(view, x, y, axis, price)
    if (wide !== null) return {axis, side: wide, waski: false}
  }
  if (isDiagonal(axis)) return 'Na ukos przystanek się tu nie zmieści'
  // Chodnik jest po tej stronie, po której nie ma już ani jezdni, ani drugiego toru
  const curb = sides.find(d => !taken(beside(d))) ?? sides.find(d => !view.tram(beside(d).x, beside(d).y)) ?? sides[0]!
  return {axis, side: curb, waski: true}
}

export interface StojacyPrzystanek {
  x: number
  y: number
  axis: Dir
  side: Dir
  waski?: true
}

/** Pole, na którym stoi peron */
export const polePeronu = (s: StojacyPrzystanek): Point => (s.waski ? {x: s.x, y: s.y} : krok(s, s.side))

/** Pole drugiego toru przy tym samym przystanku: tramwaje w przeciwną stronę stają po drugiej stronie torowiska */
export function blizniak(view: Pick<TileView, 'tram'>, s: {x: number; y: number; axis: Dir}): Point | null {
  const side = drugiTor(view, s.x, s.y, s.axis)
  if (!side) return null
  const p = krok(s, turn(s.axis, 2 * side))
  const mask = view.tram(p.x, p.y)
  return dirsOf(mask).every(d => (d & 3) === (s.axis & 3)) ? p : null
}
