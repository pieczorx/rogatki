import {
  chunkAt,
  type Dir,
  DIRS,
  dirsOf,
  distance,
  DX,
  DY,
  isDiagonal,
  opposite,
  type Point,
  tileKey,
  turnBetween
} from '../../shared/geo.ts'
import {planksAt} from '../../shared/pomosty.ts'
import {type Droga, Przejazd} from '../../shared/sekrety/zjawa.ts'
import type {SekretId} from '../../shared/sekrety/index.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {sekretObok} from '../do/sekrety.ts'
import type {Game} from '../game.ts'

/**
 * Zjawy na serwerze: wybór drogi i przypominanie o nich tym, którzy dopiero nadeszli. Nic tu nie dotyka torów ani semaforów:
 * świat wie o zjawie tyle, że ktoś ją zobaczył.
 */
export interface Zjawa {
  id: number
  co: SekretId
  droga: Droga
  od: number
  v: number
  /** Z ilu pól widać ją tak, że liczy się odkrycie; 0 = samo patrzenie nie wystarcza */
  widac: number
  jazda: Przejazd
}

/** Co tyle sekund mówi się o niej jeszcze raz, bo ktoś mógł właśnie podejść */
const PRZYPOMINA = 4
const wszystkie = new WeakMap<Game, Zjawa[]>()
export const zjawy = (g: Game): Zjawa[] => {
  let list = wszystkie.get(g)
  if (!list) wszystkie.set(g, (list = []))
  return list
}

/** Gdzie jest teraz */
export function gdzieZjawa(g: Game, z: Zjawa): Point {
  return z.jazda.w(((g.time - z.od) / 1000) * z.v)[0]!
}

function powiedz(g: Game, z: Zjawa, at: Point): void {
  const {x, y, dirs} = z.droga
  g.out.chunk(chunkAt(at.x, at.y), 'efekt', {t: 'dziw', co: z.co, x, y, id: z.id, zjawa: {dirs: [...dirs], od: z.od, v: z.v}})
}

let numer = 0
/** Wypuszcza zjawę w drogę. `v` to pola na sekundę. */
export function pusc(g: Game, co: SekretId, droga: Droga, v: number, widac = 12): Zjawa {
  const z: Zjawa = {id: ++numer, co, droga, od: g.time, v, widac, jazda: new Przejazd(droga)}
  zjawy(g).push(z)
  powiedz(g, z, droga)
  return z
}

/** Czy gdzieś w pobliżu jedzie już taka sama */
export const jedzieObok = (g: Game, co: SekretId, x: number, y: number, far: number): Zjawa | undefined =>
  zjawy(g).find(z => {
    if (z.co !== co) return false
    const at = gdzieZjawa(g, z)
    return distance(at.x, at.y, x, y) < far
  })

/** Raz na sekundę */
export function stepZjawy(g: Game): void {
  const list = zjawy(g)
  for (let i = list.length - 1; i >= 0; i--) {
    const z = list[i]!
    const wiek = (g.time - z.od) / 1000
    if (wiek * z.v > z.jazda.long + 1) {
      list.splice(i, 1)
      continue
    }
    const at = gdzieZjawa(g, z)
    if (z.widac) sekretObok(g, z.co, at.x, at.y, z.widac)
    if (Math.round(wiek) % PRZYPOMINA === 0) powiedz(g, z, at)
  }
}

// --- Którędy ---

/** Najbliższe pole, które się nadaje */
export function najblizej(x: number, y: number, far: number, ok: (x: number, y: number) => boolean): Point | null {
  let best: Point | null = null
  let near = far
  for (let dy = -far; dy <= far; dy++)
    for (let dx = -far; dx <= far; dx++) {
      const [tx, ty] = [Math.floor(x) + dx, Math.floor(y) + dy]
      const d = distance(tx + 0.5, ty + 0.5, x, y)
      if (d < near && ok(tx, ty)) [near, best] = [d, {x: tx, y: ty}]
    }
  return best
}

/** Po szynach w jedną stronę: na rozjazdach najprościej, jak się da */
function wJedna(g: Game, from: Point, first: Dir, ile: number): Dir[] {
  const out: Dir[] = []
  const byly = new Set([tileKey(from.x, from.y)])
  let {x, y} = from
  let d = first
  while (out.length < ile) {
    x += DX[d]
    y += DY[d]
    const key = tileKey(x, y)
    if (byly.has(key)) break
    byly.add(key)
    out.push(d)
    const dalej = dirsOf(g.world.rail(x, y))
      .filter(e => e !== opposite(d) && Math.abs(turnBetween(d, e)) <= 1)
      .toSorted((a, b) => Math.abs(turnBetween(d, a)) - Math.abs(turnBetween(d, b)))
    if (dalej[0] === undefined) break
    d = dalej[0]
  }
  return out
}

/** Droga po torach przez najbliższe szyny, po `ile` pól w obie strony. Null, gdy torów nie ma albo są za krótkie. */
export function poTorach(g: Game, x: number, y: number, far = 14, ile = 34): Droga | null {
  const at = najblizej(x, y, far, (tx, ty) => g.world.rail(tx, ty) !== 0)
  if (!at) return null
  const [a, b] = dirsOf(g.world.rail(at.x, at.y))
  const przod = wJedna(g, at, a!, ile)
  const tyl = b === undefined ? [] : wJedna(g, at, b, ile)
  // Jedzie od końca `tyl` przez środek do końca `przod`
  const start = tyl.reduce((p, d) => ({x: p.x + DX[d], y: p.y + DY[d]}), at)
  const dirs = [...tyl.toReversed().map(opposite), ...przod]
  return dirs.length < 12 ? null : {...start, dirs}
}

type Wolno = (x: number, y: number) => boolean

/** Rozlewa się od pola i oddaje najdalsze miejsce razem z drogą do niego */
function najdalej(from: Point, wolno: Wolno, far: number): {at: Point; dirs: Dir[]} {
  const skad = new Map<number, Dir | null>([[tileKey(from.x, from.y), null]])
  const kolejka: Point[] = [from]
  let at = from
  for (let i = 0; i < kolejka.length && i < 1600; i++) {
    const p = (at = kolejka[i]!)
    for (const d of DIRS) {
      const [x, y] = [p.x + DX[d], p.y + DY[d]]
      const key = tileKey(x, y)
      if (skad.has(key) || Math.abs(x - from.x) > far || Math.abs(y - from.y) > far || !wolno(x, y)) continue
      if (isDiagonal(d) && (!wolno(p.x + DX[d], p.y) || !wolno(p.x, p.y + DY[d]))) continue
      skad.set(key, d)
      kolejka.push({x, y})
    }
  }
  const dirs: Dir[] = []
  for (let p = at, d = skad.get(tileKey(p.x, p.y)); d != null; d = skad.get(tileKey(p.x, p.y))) {
    dirs.push(d)
    p = {x: p.x - DX[d], y: p.y - DY[d]}
  }
  return {at, dirs: dirs.reverse()}
}

/** Nikt nie zawraca w miejscu, więc z drogi tam i z powrotem robi się pętelka: wraca tym samym śladem od ostatniego pola */
export const zPowrotem = ({x, y, dirs}: Droga): Droga => ({x, y, dirs: [...dirs, ...dirs.toReversed().map(opposite)]})

/** Tyle pól w każdą stronę od gracza szuka się drogi po wodzie */
const KAWAL = 20
/** Najdłuższa droga po wodzie jednego rodzaju w okolicy. Środkiem, a gdy rzeka jest na to za wąska, jak się da. */
export function poWodzie(g: Game, x: number, y: number, rodzaj: (typeof Terrain)['RIVER' | 'LAKE'], najmniej: number): Droga | null {
  const w = g.world
  const woda: Wolno = (tx, ty) => w.kind(tx, ty) === rodzaj && !planksAt(w, tx + 0.5, ty + 0.5) && !w.blocked(tx, ty)
  const srodek: Wolno = (tx, ty) => woda(tx, ty) && DIRS.every(d => w.kind(tx + DX[d], ty + DY[d]) <= Terrain.RIVER)
  for (const wolno of [srodek, woda]) {
    const start = najblizej(x, y, 12, wolno)
    if (!start) continue
    // Od jednego krańca okolicy do drugiego, więc po drodze mija tego, kto stoi na brzegu
    const koniec = najdalej(start, wolno, KAWAL).at
    const tutaj: Wolno = (tx, ty) => Math.abs(tx - start.x) <= KAWAL && Math.abs(ty - start.y) <= KAWAL && wolno(tx, ty)
    const {dirs} = najdalej(koniec, tutaj, KAWAL * 2)
    if (dirs.length >= najmniej) return {...koniec, dirs}
  }
  return null
}

/** Z głębi jeziora pod brzeg, na którym ktoś stoi. Krótko, bo dalej niż `ile` pól nie sięga już aparat. */
export function podBrzeg(g: Game, x: number, y: number, ile: number): Droga | null {
  const w = g.world
  const jezioro: Wolno = (tx, ty) => w.kind(tx, ty) === Terrain.LAKE && !planksAt(w, tx + 0.5, ty + 0.5) && !w.blocked(tx, ty)
  const start = najblizej(x, y, 6, jezioro)
  if (!start) return null
  const {at, dirs} = najdalej(start, jezioro, ile)
  return dirs.length < 4 ? null : {...at, dirs: dirs.toReversed().map(opposite)}
}

/** Spacer po ziemi od pola do najdalszego miejsca w okolicy, najwyżej `ile` kroków */
export function pieszo(g: Game, from: Point, far: number, ile: number): Droga | null {
  const w = g.world
  const wolno: Wolno = (tx, ty) => g.canStand(tx + 0.5, ty + 0.5) && !w.rail(tx, ty) && !w.tram(tx, ty)
  if (!wolno(from.x, from.y)) return null
  const {dirs} = najdalej(from, wolno, far)
  return dirs.length < 4 ? null : {...from, dirs: dirs.slice(0, ile)}
}
