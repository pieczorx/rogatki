import {bit, dirTo, DX, DY, isDiagonal, opposite, type Point, SIDES, tileKey} from './geo.ts'
import {isWater, type Terrain} from './worldgen.ts'
import {plotAt} from './ziemia.ts'

/** Nawierzchnie. Numer leży w warstwie `surface` kawałka, więc kolejność się nie zmienia, a nowe idą na koniec. */
export interface RoadType {
  id: number
  key: string
  name: string
  /** Cena za pole */
  cost: number
  /** Poziom gracza */
  level: number
  /** Ograniczenie prędkości w polach na sekundę. Szybciej się da, ale wtedy ktoś włącza koguta. */
  limit: number
  /** Jaką część swojej prędkości auto naprawdę tu rozwinie */
  grip: number
  /** W mieście dostaje chodniki, latarnie, pasy i przystanki */
  city?: boolean
  /** Dla pieszych: auta się tu tylko wleką, a chodzi się szybciej niż po trawie */
  foot?: boolean
  joke: string
}

export const ROADS: readonly RoadType[] = [
  {id: 0, key: 'polna', name: 'Droga polna', cost: 3, level: 1, limit: 3.5, grip: 0.38, joke: 'Po deszczu dłuższa, bo omija się kałuże.'},
  {id: 1, key: 'kamienna', name: 'Kocie łby', cost: 8, level: 1, limit: 4, grip: 0.45, joke: 'Plomby wypadają w cenie.'},
  {id: 2, key: 'szutrowa', name: 'Szutrówka', cost: 6, level: 1, limit: 4.5, grip: 0.5, joke: 'Kurz widać z sąsiedniej gminy.'},
  {id: 3, key: 'plyty', name: 'Betonowe płyty', cost: 16, level: 2, limit: 5.5, grip: 0.62, joke: 'Tu-dum, tu-dum, tu-dum.'},
  {
    id: 4,
    key: 'asfalt',
    name: 'Asfalt',
    cost: 32,
    level: 4,
    limit: 7,
    grip: 0.82,
    city: true,
    joke: 'Nowy. Za tydzień rozkopią, bo kable.'
  },
  {id: 5, key: 'ekspresowka', name: 'Ekspresówka', cost: 85, level: 8, limit: 9.5, grip: 0.94, joke: 'Oddana przed wyborami.'},
  {id: 6, key: 'autostrada', name: 'Autostrada', cost: 160, level: 12, limit: 12, grip: 1, joke: 'Bramki otwarte. W święta.'},
  {id: 7, key: 'bale', name: 'Dylówka z bali', cost: 5, level: 1, limit: 3.8, grip: 0.42, joke: 'Kręgosłup liczy każdy bal osobno.'},
  {
    id: 8,
    key: 'kostka',
    name: 'Kostka z dotacji',
    cost: 24,
    level: 3,
    limit: 6,
    grip: 0.68,
    city: true,
    joke: 'Była potrzebna szkoła. Jest kostka.'
  },
  {id: 9, key: 'trylinka', name: 'Trylinka', cost: 20, level: 3, limit: 5.8, grip: 0.65, city: true, joke: 'Sześć boków, każdy krzywo.'}
]
/** Generator zna tylko dwie: polną między wsiami i kocie łby we wsi */
export const FIELD_ROAD = 0
export const COBBLES = 1
/** Poza drogą auto wlecze się jak po oranym */
export const OFF_ROAD = {limit: 3, grip: 0.24} as const

export const roadType = (id: number): RoadType => ROADS[id] ?? ROADS[0]!

/** To, co reguły dróg muszą wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface RoadView {
  kind(x: number, y: number): Terrain
  road(x: number, y: number): number
  surface(x: number, y: number): number
  parcel(plot: number): {owner: number} | undefined
  bridge(x: number, y: number): {owner: number} | undefined
}

/** Czyja jest ziemia pod drogą, a na wodzie: czyj jest most. 0 = gminy. */
const holderOf = (view: RoadView, x: number, y: number): number =>
  (isWater(view.kind(x, y)) ? view.bridge(x, y)?.owner : view.parcel(plotAt(x, y))?.owner) ?? 0

/** Czy nowa nawierzchnia jest lepsza od tego, co tu leży. Gorsza nigdy nie przykrywa lepszej, więc drogi nie da się popsuć. */
export const improves = (view: Pick<RoadView, 'road' | 'surface'>, x: number, y: number, kind: number): boolean =>
  !view.road(x, y) || roadType(kind).grip > roadType(view.surface(x, y)).grip

/** Cena jednego pola: nowa droga w całości, lepsza na starej z dopłatą różnicy, reszta za darmo */
export function paveCost(view: Pick<RoadView, 'road' | 'surface'>, x: number, y: number, kind: number): number {
  const {cost} = roadType(kind)
  if (!view.road(x, y)) return cost
  return improves(view, x, y, kind) ? Math.max(Math.ceil(cost / 4), cost - roadType(view.surface(x, y)).cost) : 0
}

/** Dlaczego nie da się zerwać drogi z tego pola; null, gdy się da */
export function razeError(view: RoadView, me: number, x: number, y: number): string | null {
  if (!view.road(x, y)) return 'Tu nie ma drogi'
  const holder = holderOf(view, x, y)
  return holder === me ? null : holder ? 'To droga na cudzej ziemi' : 'Droga gminna: wolno ją tylko ulepszyć'
}

/** Ile domów straci ostatni dojazd, gdy znikną te pola. `footprint` oddaje pola budynku stojącego w danym miejscu. */
export function cutOff(
  view: Pick<RoadView, 'road'>,
  footprint: (x: number, y: number) => readonly Point[] | null,
  tiles: readonly Point[]
): number {
  const gone = new Set(tiles.map(q => tileKey(q.x, q.y)))
  const seen = new Set<number>()
  let out = 0
  for (const q of tiles) {
    for (const d of SIDES) {
      const house = footprint(q.x + DX[d], q.y + DY[d])
      if (!house || seen.has(tileKey(house[0]!.x, house[0]!.y))) continue
      seen.add(tileKey(house[0]!.x, house[0]!.y))
      const reached = house.some(h =>
        SIDES.some(k => view.road(h.x + DX[k], h.y + DY[k]) !== 0 && !gone.has(tileKey(h.x + DX[k], h.y + DY[k])))
      )
      if (!reached) out++
    }
  }
  return out
}

/** Maski, jakie będą miały pola po poprowadzeniu drogi tą trasą. Null, gdy trasa przeskakuje albo idzie na skos. */
export function roadMasks(view: Pick<RoadView, 'road'>, path: readonly Point[]): Map<number, number> | null {
  const out = new Map<number, number>()
  const at = (p: Point): number => out.get(tileKey(p.x, p.y)) ?? view.road(p.x, p.y)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!]
    const d = dirTo(a.x, a.y, b.x, b.y)
    if (d === null || isDiagonal(d)) return null
    out.set(tileKey(a.x, a.y), at(a) | bit(d))
    out.set(tileKey(b.x, b.y), at(b) | bit(opposite(d)))
  }
  return out
}
