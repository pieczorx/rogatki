import type {WiaduktType} from './catalog/wiadukty.ts'
import {countDirs, type Dir, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey, turn} from './geo.ts'
import {drugiTor} from './pierwszenstwo.ts'
import {
  bezDrutu,
  checkTrack,
  kierunekSciezki,
  maskOf,
  planOsobno,
  planTrack,
  planujGora,
  poStarym,
  straightAxis,
  type Szyny,
  type TileView,
  type TorGora,
  type TrackCheck,
  type TrackLimits,
  type TrackTaste,
  zTorem
} from './rail.ts'
import {odcinekZnaku} from './strzalki.ts'
import {type Grunt, os} from './wiadukty.ts'

/**
 * Dwa tory naraz, kolejowe i tramwajowe. Ruch jest prawostronny: każdy tor ma swój kierunek, przy ślepych końcach leżą
 * przejazdy z toru na tor, a tam, gdzie linia ma już jeden tor, drugi się od niego odgałęzia.
 */

export interface Zasady {
  layer: Szyny
  limits: TrackLimits
  gust?: (from: Point, to: Point) => TrackTaste
  /** Pole, na które drugi tor nie wjedzie, chociaż leży tuż obok pierwszego */
  omija?: (x: number, y: number, d: Dir) => boolean
  /** Drugi tor może skręcić pod kątem prostym, jak tramwaj na skrzyżowaniu */
  ostro?: boolean
  /** Rodzaj wiaduktów, którymi tor omija przeszkody; bez tego przecina je w poziomie */
  nad?: {type: WiaduktType; grunt?: Grunt} | null
  /** Od ilu pól opłaca się dawać przejazdy między torami i jak daleko od końca mogą leżeć, od najlepszego miejsca */
  rozjazd: {
    od: number
    daleko: readonly number[]
    /** Przejazd w obie strony: na ślepy koniec każdego z torów dojeżdża się wtedy bez cofania pod prąd */
    krzyz?: true
  }
  /** Na końcu, do którego dochodzi jeden tor, drugi się w niego włącza, zamiast urywać się obok */
  laczy?: boolean
  /**
   * Gdzie nowy tor trzyma się z dala od tych, które już leżą, i łączy się z nimi tylko w miejscach wskazanych przez gracza.
   * Bez tego dwie linie obok siebie zrastałyby się rozjazdami.
   */
  osobno?: (x: number, y: number) => boolean
  /** Po której stronie toru na tym polu leży peron wyspowy: drugi tor pary biegnie wtedy za nim */
  wyspa?: (x: number, y: number) => Dir | null
}

/** Na kolei przejazd leży tak daleko od ślepego końca, żeby zmieścił się za nim najdłuższy peron razem ze składem */
export const ROZJAZD_KOLEI: Zasady['rozjazd'] = {od: 14, daleko: [12, 11, 10, 9, 13, 8, 7, 6, 5, 4], krzyz: true}

const krok = (p: Point, d: Dir, n = 1): Point => ({x: p.x + DX[d] * n, y: p.y + DY[d] * n})
const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y
const szyny = (view: TileView, layer: Szyny, p: Point): number => view[layer](p.x, p.y)

const kierunki = (path: readonly Point[]): Dir[] => path.slice(1).map((_, i) => kierunekSciezki(path, i + 1)!)

/** Prosto w bok od toru; `side` 1 to prawa ręka jadących */
const wBok = (d: Dir, side: 1 | -1): Dir => (isDiagonal(d) ? turn(d, side) : turn(d, 2 * side))

/** Jeden tor według tych zasad: górą albo w poziomie */
export function trasa(view: TileView, from: Point, to: Point, z: Zasady): TorGora | null {
  const taste = z.gust?.(from, to)
  const wolny = !szyny(view, z.layer, from) && !szyny(view, z.layer, to)
  if (z.nad) {
    const gust = z.osobno && wolny ? {cost: () => 0, ...taste, osobno: z.osobno} : taste
    return planujGora(view, z.layer, from, to, z.limits, z.nad.type, {taste: gust, grunt: z.nad.grunt})
  }
  const path = z.osobno
    ? planOsobno(view, z.layer, from, to, z.limits, taste, z.osobno)
    : planTrack(view, z.layer, from, to, z.limits, taste)
  return path && {path, wiadukty: []}
}

/** Drugi tor pary, po stronie `side` pierwszego. Null, gdy gdzieś po drodze się nie mieści. */
function drugi(view: TileView, {path}: TorGora, side: 1 | -1, z: Zasady): TorGora | null {
  const dirs = kierunki(path)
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
  const zaPeronem = (p: Point, d: Dir): boolean => !isDiagonal(d) && z.wyspa?.(p.x, p.y) === wBok(d, side)
  const obok = (p: Point, along: Dir): Point => {
    const d = osToru(view, z.layer, p, along) ?? along
    return krok(p, wBok(d, side), zaPeronem(p, d) ? 2 : 1)
  }
  const from = obok(path[0]!, dirs[0]!)
  const to = obok(path.at(-1)!, dirs.at(-1)!)
  path.forEach((p, i) => {
    const d = dirs[i] ?? dirs[i - 1]!
    if (!zaPeronem(p, d)) return
    for (const n of [-1, 0, 1]) {
      const q = krok(p, d, n)
      const [peron, dalej] = [krok(q, wBok(d, side)), krok(q, wBok(d, side), 2)]
      free.add(tileKey(dalej.x, dalej.y))
      // Łuk zaczyna się pole wcześniej, żeby nie ścinał rogu peronu
      if (!same(peron, from) && !same(peron, to)) free.delete(tileKey(peron.x, peron.y))
    }
  })
  if (!free.has(tileKey(from.x, from.y)) || !free.has(tileKey(to.x, to.y)) || same(from, to)) return null
  const own = z.gust?.(from, to)
  const out = trasa(view, from, to, {
    ...z,
    gust: () => ({
      cost: (x, y, d) => (free.has(tileKey(x, y)) && !z.omija?.(x, y, d) ? (own?.cost(x, y, d) ?? 0) : Infinity),
      ...(z.ostro && {sharp: () => true})
    })
  })
  if (!out || checkTrack(view, z.layer, out.path, z.limits, out.wiadukty).error) return null
  // Obok nowego toru drugi też jest nowy. Sąsiednia linia nie zostanie połową pary tylko dlatego, że już leży.
  const nowy = z.osobno && !poStarym(view, z.layer, path, z.osobno)
  return nowy && poStarym(view, z.layer, out.path, z.osobno) ? null : out
}

/** Którędy biegnie tor, od którego ścieżka się zaczyna, choćby sama ruszała od niego na skos */
function osToru(view: TileView, layer: Szyny, p: Point, d: Dir): Dir | null {
  const mask = szyny(view, layer, p)
  return [d, turn(d, 1), turn(d, -1)].find(e => !isDiagonal(e) && (mask & os(e)) !== 0) ?? null
}

/** Po której stronie już biegnie drugi tor, żeby para nie zamieniła się miejscami w połowie drogi */
function stronaPary(view: TileView, path: readonly Point[], layer: Szyny): 1 | -1 | null {
  const dirs = kierunki(path)
  for (const [p, d] of [
    [path[0]!, dirs[0]!],
    [path.at(-1)!, dirs.at(-1)!]
  ] as const) {
    const e = osToru(view, layer, p, d)
    const side = e === null ? 0 : drugiTor({tram: (x, y) => view[layer](x, y)}, p.x, p.y, e)
    if (side) return side
  }
  return null
}

/** Po której stronie trasy leży pierwszy peron wyspowy */
function stronaWyspy(path: readonly Point[], {wyspa}: Zasady): 1 | -1 | null {
  if (!wyspa) return null
  const dirs = kierunki(path)
  for (const [i, p] of path.entries()) {
    const [d, at] = [dirs[i] ?? dirs[i - 1]!, wyspa(p.x, p.y)]
    if (at !== null && !isDiagonal(d) && (at & 3) !== (d & 3)) return at === wBok(d, 1) ? 1 : -1
  }
  return null
}

/** Przejazdy między torami przy ślepych końcach: tam zmienia się kabinę i wraca po właściwej stronie */
function rozjazdy(
  view: TileView,
  right: readonly Point[],
  left: readonly Point[],
  ends: {start: boolean; end: boolean},
  {layer, limits, rozjazd}: Zasady
): Point[][] {
  if (right.length < rozjazd.od) return []
  const dirs = kierunki(right)
  const other = new Set(left.map(p => tileKey(p.x, p.y)))
  const half = Math.floor(right.length / 2)
  const out: Point[][] = []
  /** Oba tory biegną tu prosto, obok siebie, nie na wiadukcie, i nic ich nie przecina */
  const straight = (i: number): boolean => {
    const [a, d, b] = [dirs[i - 1], dirs[i], dirs[i + 1]]
    if (d === undefined || a !== d || b !== d || isDiagonal(d)) return false
    return [-1, 0, 1].every(n => {
      const [p, q] = [right[i + n]!, krok(right[i + n]!, turn(d, -2))]
      const sam = (r: Point): boolean => !view.wiadukt?.(r.x, r.y) && straightAxis(szyny(view, layer, r)) !== null
      return other.has(tileKey(q.x, q.y)) && sam(p) && sam(q)
    })
  }
  /** Zwraca numer pola, na którym stanął przejazd */
  const find = (order: readonly number[], cross: (i: number, d: Dir) => [Point, Point]): number | null => {
    for (const i of order) {
      if (!straight(i)) continue
      const pair = cross(i, dirs[i]!)
      // Przy peronie i na przejeździe zwrotnica nie stanie
      if (pair.some(p => view.blocked(p.x, p.y) || view.przytorze?.(p.x, p.y)) || checkTrack(view, layer, pair, limits).error) continue
      out.push(pair)
      return i
    }
    return null
  }
  /**
   * Pierwszy przejazd jest dla tego, kto na końcu zmienił kabinę i wraca po swojej stronie. Drugi, odwrotny, wpuszcza na koniec
   * sąsiedniego toru, bo i tam bywa peron. Leży zaraz obok, od środka linii, żeby przy końcu zostało miejsce na cały skład.
   */
  const obok = (i: number | null, by: 1 | -1): void => {
    if (i === null || !rozjazd.krzyz) return
    find(
      [3, 4, 5, 6].map(n => i + n * by).filter(k => (by > 0 ? k < half - 1 : k > half)),
      (k, d) => [right[k]!, krok(right[k]!, turn(d, -1))]
    )
  }
  if (ends.end)
    obok(
      find(
        rozjazd.daleko.map(k => right.length - 1 - k).filter(i => i > half),
        (i, d) => [right[i]!, krok(right[i]!, turn(d, -3))]
      ),
      -1
    )
  if (ends.start)
    obok(
      find(
        rozjazd.daleko.filter(i => i < half - 1),
        (i, d) => [krok(right[i]!, turn(d, -2)), krok(right[i]!, d)]
      ),
      1
    )
  return out
}

/** Drugi tor wchodzi w koniec pierwszego tam, gdzie do tego miejsca dochodzi jeden tor, a nie para */
function wlacz(view: TileView, first: TorGora, twin: TorGora, {layer, limits}: Zasady): TorGora {
  const razem = zTorem(view, layer, first)
  let out = twin
  for (const at of [0, -1]) {
    const [end, own] = [first.path.at(at)!, out.path.at(at)!]
    // Przy peronie zwrotnica nie stanie, więc tam tory połączy przejazd
    if (!szyny(view, layer, end) || szyny(view, layer, own) || view.przytorze?.(end.x, end.y)) continue
    // Linia się tu kończy i zawraca tym samym torem, więc drugi spotkałby się z nią pod kątem, którego nikt nie przejedzie
    const wStrone = at ? opposite(kierunekSciezki(first.path, first.path.length - 1)!) : kierunekSciezki(first.path, 1)!
    if (szyny(view, layer, end) === 1 << wStrone)
      continue
    const path = out.path.with(at, end)
    if (!checkTrack(razem, layer, path, limits, out.wiadukty).error) out = {...out, path}
  }
  return out
}

export interface PlanPary {
  /** Kolejne tory do położenia: pierwszy, drugi z pary i przejazdy między nimi */
  tory: TorGora[]
  /** Miała być para, ale jest miejsce tylko na jeden tor */
  ciasno: boolean
  /** Prawy i lewy tor, każdy w kolejności, w której się nim jedzie */
  strony: [Point[], Point[]] | null
}

/** Tyle pól przed linią para musi biec prosto, żeby oba tory zdążyły skręcić */
const PRZED_LINIA = 6

/**
 * Para, która dochodzi z boku do leżącej linii: jeden tor skręca w nią w jedną stronę, drugi w drugą, i żaden nie musi przecinać
 * drugiego. Null, gdy to nie jest dojście z boku albo łuki się nie mieszczą.
 */
function odgalezienie(view: TileView, from: Point, to: Point, z: Zasady, cena: (path: readonly Point[]) => number): PlanPary | null {
  /** Dla końca na linii: kierunek, w którym się w nią wjeżdża, i pole, na którym zaczynają się łuki */
  const zBoku = (end: Point, od: Point): {d: Dir; przed: Point} | null => {
    const e = straightAxis(szyny(view, z.layer, end))
    if (e === null || isDiagonal(e)) return null
    const by = e & 2 ? end.y - od.y : end.x - od.x
    if (Math.abs(by) < PRZED_LINIA) return null
    const d = (e & 2 ? (by > 0 ? 4 : 0) : by > 0 ? 2 : 6) as Dir
    let near = end
    while (((szyny(view, z.layer, krok(near, d, -1)) >> e) & 1) === 1) near = krok(near, d, -1)
    return {d, przed: krok(near, d, -2)}
  }
  const [start, end] = [zBoku(from, to), zBoku(to, from)]
  if (!start && !end) return null
  if ((!start && szyny(view, z.layer, from)) || (!end && szyny(view, z.layer, to))) return null
  const plan = planujPare(view, start?.przed ?? from, end?.przed ?? to, z, true, cena)
  if (!plan?.strony) return null
  const [first, twin, ...przejazdy] = plan.tory as [TorGora, TorGora, ...TorGora[]]
  /** Dwa pola łuku od końca `p` jednego toru, na zewnątrz pary, aż na linię */
  const luk = (tor: TorGora, inny: TorGora, at: 0 | -1, d: Dir): Point[] | null => {
    const [p, q] = [tor.path.at(at)!, inny.path.at(at)!]
    const jedzie = at ? kierunekSciezki(tor.path, tor.path.length - 1) : opposite(kierunekSciezki(tor.path, 1)!)
    const skos = ([1, -1] as const).map(by => turn(d, by)).find(s => (DX[s] - DX[d]) * (p.x - q.x) + (DY[s] - DY[d]) * (p.y - q.y) > 0)
    if (jedzie !== d || skos === undefined) return null
    const [a, b] = [krok(p, skos), krok(p, skos, 2)]
    return straightAxis(szyny(view, z.layer, b)) === null || szyny(view, z.layer, a) ? null : [a, b]
  }
  const nowe: TorGora[] = []
  for (const [tor, inny] of [
    [first, twin],
    [twin, first]
  ] as const) {
    const [head, tail] = [start ? luk(tor, inny, 0, start.d) : [], end ? luk(tor, inny, -1, end.d) : []]
    if (!head || !tail) return null
    const path = [...head.toReversed(), ...tor.path, ...tail]
    const caly = {path, wiadukty: tor.wiadukty.map(w => ({...w, at: w.at + head.length}))}
    if (checkTrack(view, z.layer, path, z.limits, caly.wiadukty).error) return null
    nowe.push(caly)
  }
  const [a, b] = nowe as [TorGora, TorGora]
  // Przy samej linii przejazdy między torami nic nie dają: na ślepym końcu były po to, żeby pociąg mógł zawrócić
  const blisko = (tor: TorGora, k: Point): boolean =>
    tor.path.some(p => Math.hypot(p.x - k.x, p.y - k.y) <= Math.max(...z.rozjazd.daleko) + 2)
  const cross = przejazdy.filter(tor => !(start && blisko(tor, from)) && !(end && blisko(tor, to)))
  const wPrawo = same(plan.strony[0][0]!, first.path[0]!)
  const strony: [Point[], Point[]] = wPrawo ? [a.path, b.path.toReversed()] : [a.path.toReversed(), b.path]
  return {tory: [a, b, ...cross], ciasno: false, strony}
}

/** Tor z jednego pola na drugie, a jeśli gracz tego chce i jest gdzie, od razu z drugim torem w przeciwną stronę */
export function planujPare(
  view: TileView,
  from: Point,
  to: Point,
  z: Zasady,
  para: boolean,
  cena: (path: readonly Point[]) => number = () => 0
): PlanPary | null {
  const wBokLinii = para && z.osobno && !z.ostro ? odgalezienie(view, from, to, z, cena) : null
  if (wBokLinii) return wBokLinii
  const first = trasa(view, from, to, z)
  if (!first) return null
  const {path} = first
  const jeden = (ciasno: boolean): PlanPary => ({tory: [first], ciasno, strony: null})
  if (!para || path.length < 2 || checkTrack(view, z.layer, path, z.limits, first.wiadukty).error) return jeden(false)
  const known = stronaPary(view, path, z.layer)
  const options = (known ? [known] : ([-1, 1] as const)).flatMap(side => {
    const twin = drugi(view, first, side, z)
    if (!twin) return []
    return [{side, twin, cost: checkTrack(view, z.layer, twin.path, z.limits, twin.wiadukty).cost + cena(twin.path)}]
  })
  const woli = stronaWyspy(path, z)
  const best = options.toSorted((a, b) => Number(b.side === woli) - Number(a.side === woli) || a.cost - b.cost)[0]
  if (!best) return jeden(true)
  const twin = z.laczy ? wlacz(view, first, best.twin, z) : best.twin
  /** Czy na tym końcu nic nie łączy jeszcze obu torów */
  const osobno = (at: 0 | -1): boolean => {
    const [end, own] = [path.at(at)!, twin.path.at(at)!]
    return !szyny(view, z.layer, end) || (z.laczy === true && !same(end, own) && !szyny(view, z.layer, own))
  }
  const fresh = {start: osobno(0), end: osobno(-1)}
  // Prawy tor liczony w stronę trasy; gdy pierwszy okazał się lewym, kierunek trasy się odwraca
  const [right, left, ends] =
    best.side === -1 ? [path, twin.path.toReversed(), fresh] : [path.toReversed(), twin.path, {start: fresh.end, end: fresh.start}]
  const razem = zTorem(zTorem(view, z.layer, first), z.layer, twin)
  const cross = rozjazdy(razem, right, left, ends, z)
  return {tory: [first, twin, ...cross.map(p => ({path: p, wiadukty: []}))], ciasno: false, strony: [right, left]}
}

// --- Semafory ---

/** Co tyle pól stoi semafor: zmieści się przed nim najdłuższy skład, a następny pociąg nie czeka pół minuty */
const CO_ILE = 12

export interface Semafor {
  x: number
  y: number
  dir: Dir
}

/**
 * Semafory dla pary: na każdym torze tylko dla jadących w jego stronę, przed zwrotnicą i dalej co kilkanaście pól.
 * Za ostatnim przejazdem między torami nie ma żadnego, bo tam jeździ się w obie strony.
 */
export function semaforyPary(view: TileView, layer: Szyny, {tory, strony}: PlanPary): Semafor[] {
  if (!strony) return []
  const razem = tory.reduce((v, tor) => zTorem(v, layer, tor), view)
  const przejazdy = new Set(tory.slice(2).flatMap(tor => tor.path.map(p => tileKey(p.x, p.y))))
  const naPrzejezdzie = (p: Point): boolean => przejazdy.has(tileKey(p.x, p.y))
  const out: Semafor[] = []
  for (const path of strony) {
    const dirs = kierunki(path)
    const half = path.length / 2
    const first = path.findLastIndex((p, i) => i < half && naPrzejezdzie(p))
    const last = path.findIndex((p, i) => i >= half && naPrzejezdzie(p))
    const wolne = (i: number): boolean => {
      const [p, d] = [path[i]!, dirs[i]]
      if (d === undefined || (i > 0 && dirs[i - 1] !== d)) return false
      if (countDirs(szyny(razem, layer, p)) > 2 || razem.road(p.x, p.y) || razem.wiadukt?.(p.x, p.y)) return false
      return !razem.przytorze?.(p.x, p.y) && !razem.blocked(p.x, p.y)
    }
    let at = (last < 0 ? path.length : last) - 1
    while (at > first) {
      let i = at
      while (i > first && !wolne(i)) i--
      if (i > first) out.push({...path[i]!, dir: dirs[i]!})
      at = i - CO_ILE
    }
  }
  return out
}

// --- Znaki kierunku ---

/** Krótszy odcinek leży między dwoma przejazdami z toru na tor, a tam trzeba móc pojechać w obie strony */
const MIEDZY_ROZJAZDAMI = 8

/**
 * Po znaku na każdy odcinek pary między zwrotnicami, żeby pociągi trzymały się prawego toru. Pomija tor, który leżał tu już
 * wcześniej, ślepe końce i odcinki, na których ktoś postawił swój znak (`zajete`) albo peron tylko z jednej strony (`peron`):
 * pociąg, który tam zawraca, musi wjechać na niego i pod prąd.
 */
export function znakiPary(
  view: TileView,
  layer: Szyny,
  {tory, strony}: PlanPary,
  zajete: (p: Point) => boolean,
  peron: (p: Point) => boolean
): Semafor[] {
  if (!strony) return []
  const razem = tory.reduce((v, tor) => zTorem(v, layer, tor), view)
  const out: Semafor[] = []
  for (const path of strony) {
    const dirs = kierunki(path)
    const byly = new Set<number>()
    for (const [i, p] of path.entries()) {
      const d = dirs[i]
      if (i === 0 || d === undefined || byly.has(tileKey(p.x, p.y))) continue
      const o = odcinekZnaku((x, y, k) => maskOf(razem, layer, x, y, k), p.x, p.y, d)
      if (!o) continue
      for (const q of o.pola) byly.add(tileKey(q.x, q.y))
      if (o.slepy || o.pola.length < MIEDZY_ROZJAZDAMI || o.pola.some(q => zajete(q) || peron(q))) continue
      // Na podglądzie ma być widać obie strzałki obok siebie, więc znak staje pośrodku tego, co przybyło
      const nowe = path
        .map(({x, y}, k) => ({x, y, dir: dirs[k]!, prosto: k > 0 && dirs[k - 1] === dirs[k]}))
        .filter(q => q.prosto && o.pola.some(s => s.x === q.x && s.y === q.y && s.d === q.dir) && !szyny(view, layer, q))
        .filter(({x, y}) => !razem.road(x, y) && !razem.wiadukt?.(x, y) && !razem.przytorze?.(x, y) && !razem.blocked(x, y))
      const srodek = nowe[nowe.length >> 1]
      if (srodek) out.push({x: srodek.x, y: srodek.y, dir: srodek.dir})
    }
  }
  return out
}

// --- Cena ---

export interface Wycena extends Omit<TrackCheck, 'at' | 'crossings'> {
  /** Który tor planu się wykłada i na którym polu */
  tor: number
  at: number
  crossings: number
  /** Pola, nad którymi trzeba jeszcze powiesić drut */
  drut: number
  /** Tory, które coś zmieniają: przy dorabianiu drugiego toru pierwszy już leży, więc serwer nie ma czego kłaść */
  nowe: TorGora[]
}

/** Cały plan po kolei, tak jak położy go serwer: każdy następny tor widzi już poprzednie */
export function wycen(view: TileView, layer: Szyny, tory: readonly TorGora[], limits: TrackLimits, zDrutem = false): Wycena {
  const out: Wycena = {error: null, tor: 0, at: 0, cost: 0, added: 0, bridges: 0, tunnels: 0, crossings: 0, wiadukty: [], drut: 0, nowe: []}
  const wisi = new Set<string>()
  let now = view
  for (const [tor, plan] of tory.entries()) {
    const check = checkTrack(now, layer, plan.path, limits, plan.wiadukty)
    if (check.error) return {...out, error: check.error, tor, at: check.at}
    out.cost += check.cost
    out.added += check.added
    out.bridges += check.bridges
    out.tunnels += check.tunnels
    out.crossings += check.crossings.length
    out.wiadukty.push(...check.wiadukty)
    const goly = zDrutem && layer === 'rail' ? bezDrutu(now, plan.path, check.wiadukty) : []
    for (const q of goly) wisi.add(`${q.x},${q.y},${q.bit}`)
    const lezy = plan.path.every((p, i) => !i || hasDir(now[layer](p.x, p.y), opposite(kierunekSciezki(plan.path, i)!)))
    if (!lezy || goly.length || check.wiadukty.length) out.nowe.push(plan)
    now = zTorem(now, layer, plan)
  }
  return {...out, drut: wisi.size}
}
