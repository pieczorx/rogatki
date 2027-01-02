import {type GearId, gearPace, GEARS} from './characters.ts'
import {bit, type Dir, DIRS, dirsOf, DX, DY, hasDir, type Point, SIDES, SKOSY, tileKey, turn} from './geo.ts'
import {isRock, isWater, type Terrain} from './worldgen.ts'
import {moze, plotAt, type Zgody} from './ziemia.ts'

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
  /** Ile razy szybciej się tu idzie */
  krok?: number
  /** Ile razy szybciej niż po asfalcie jedzie tu rower i hulajnoga; bez tego tyle co po trawie razy `krok` */
  kolka?: number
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
  {id: 9, key: 'trylinka', name: 'Trylinka', cost: 20, level: 3, limit: 5.8, grip: 0.65, city: true, joke: 'Sześć boków, każdy krzywo.'},
  {
    id: 10,
    key: 'zwirek',
    name: 'Ścieżka żwirowa',
    cost: 2,
    level: 1,
    limit: 1.6,
    grip: 0.1,
    foot: true,
    krok: 1.1,
    joke: 'Kamyk w bucie w cenie.'
  },
  {
    id: 11,
    key: 'kamyki',
    name: 'Kamienie w trawie',
    cost: 4,
    level: 1,
    limit: 1.6,
    grip: 0.11,
    foot: true,
    krok: 1.12,
    joke: 'Odstępy mierzył ktoś bardzo wysoki.'
  },
  {
    id: 12,
    key: 'deski',
    name: 'Drewniany podest',
    cost: 6,
    level: 1,
    limit: 1.6,
    grip: 0.12,
    foot: true,
    krok: 1.15,
    joke: 'Skrzypi, więc nikt nie wróci po cichu.'
  },
  {
    id: 13,
    key: 'plytki',
    name: 'Płyty chodnikowe',
    cost: 9,
    level: 1,
    limit: 1.6,
    grip: 0.13,
    foot: true,
    krok: 1.2,
    joke: 'Jedna zawsze chlapie. Nie powiemy która.'
  },
  {
    id: 14,
    key: 'klasy',
    name: 'Chodnik do gry w klasy',
    cost: 11,
    level: 2,
    limit: 1.6,
    grip: 0.14,
    foot: true,
    krok: 1.22,
    joke: 'Dorośli tylko sprawdzają, czy równo.'
  },
  {
    id: 15,
    key: 'szara',
    name: 'Szara kostka',
    cost: 13,
    level: 2,
    limit: 1.6,
    grip: 0.15,
    foot: true,
    krok: 1.22,
    joke: 'Kiedyś tu rosło drzewo.'
  },
  {
    id: 16,
    key: 'bruk',
    name: 'Bruk ze starówki',
    cost: 17,
    level: 3,
    limit: 1.6,
    grip: 0.16,
    foot: true,
    krok: 1.2,
    joke: 'Obcas zostaje między kamieniami na pamiątkę.'
  },
  {
    id: 17,
    key: 'rowerowa',
    name: 'Ścieżka rowerowa',
    cost: 20,
    level: 3,
    limit: 1.6,
    grip: 0.17,
    foot: true,
    krok: 1.1,
    kolka: 1.25,
    joke: 'Kończy się nagle, jak każda.'
  },
  {
    id: 18,
    key: 'deptak',
    name: 'Deptak',
    cost: 28,
    level: 4,
    limit: 1.6,
    grip: 0.18,
    foot: true,
    krok: 1.3,
    joke: 'Kawa dwa razy droższa niż ulicę dalej.'
  }
]
/** Dla kół i osobno dla butów */
export const CAR_ROADS: readonly RoadType[] = ROADS.filter(r => !r.foot)
export const WALKWAYS: readonly RoadType[] = ROADS.filter(r => r.foot)
/** Generator zna tylko dwie: polną między wsiami i kocie łby we wsi */
export const FIELD_ROAD = 0
export const COBBLES = 1
/** Poza drogą auto wlecze się jak po oranym */
export const OFF_ROAD = {limit: 3, grip: 0.24} as const

export const roadType = (id: number): RoadType => ROADS[id] ?? ROADS[0]!

/** To, co reguły dróg muszą wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface RoadView extends Zgody {
  kind(x: number, y: number): Terrain
  road(x: number, y: number): number
  surface(x: number, y: number): number
  parcel(plot: number): {owner: number} | undefined
  bridge(x: number, y: number): {owner: number} | undefined
  /** Na to pole wchodzi przodem dom, który stoi frontem do skosu */
  przodDomu?(x: number, y: number): boolean
}

type Paths = Pick<RoadView, 'road' | 'surface'>

/** Czy to chodnik, deptak albo ścieżka, a nie jezdnia */
export const footAt = (view: Paths, x: number, y: number): boolean => view.road(x, y) !== 0 && roadType(view.surface(x, y)).foot === true

/** Czy tędy jeżdżą auta */
export const carAt = (view: Paths, x: number, y: number): boolean => view.road(x, y) !== 0 && !footAt(view, x, y)

/**
 * Pole tuż przy jezdni, bokiem albo rogiem. W lesie drzewa są stąd wycięte, więc można tu zjechać i stanąć. Pyta o to
 * i obraz, i kolizje, żeby auto nie zatrzymywało się na drzewie, którego nie widać.
 */
export const przyJezdni = (view: Paths, x: number, y: number): boolean => DIRS.some(d => carAt(view, x + DX[d], y + DY[d]))

/** Ramiona jezdni na tym polu. Chodnik, który dochodzi do ulicy, nie robi z niej skrzyżowania. */
export function carMask(view: Paths, x: number, y: number): number {
  let mask = view.road(x, y)
  if (!mask || footAt(view, x, y)) return 0
  for (const d of mask & SKOSY ? DIRS : SIDES) if (hasDir(mask, d) && footAt(view, x + DX[d], y + DY[d])) mask &= ~bit(d)
  return mask
}

// --- Na skos ---

/**
 * Droga na skos jest szersza niż róg, przez który przechodzi, więc ścina po trójkącie z dwóch pól obok. Tu są te pola:
 * po lewej i po prawej od kroku z (x, y) w stronę `d`.
 */
export const obokSkosu = (x: number, y: number, d: Dir): [Point, Point] => [
  {x: x + DX[turn(d, -1)], y: y + DY[turn(d, -1)]},
  {x: x + DX[turn(d, 1)], y: y + DY[turn(d, 1)]}
]

/** Czy krok na skos z pola po stronie `d` ścina róg temu polu */
export const scinaZ = (view: Pick<RoadView, 'road'>, x: number, y: number, d: Dir): boolean =>
  hasDir(view.road(x + DX[d], y + DY[d]), turn(d, 3))

/** Krok drogi na skos, który ścina róg temu polu; null, gdy żaden */
export function scina(view: Pick<RoadView, 'road'>, x: number, y: number): (Point & {d: Dir}) | null {
  const d = SIDES.find(k => scinaZ(view, x, y, k))
  return d === undefined ? null : {x: x + DX[d], y: y + DY[d], d: turn(d, 3)}
}

/** Pole, którego nie da się zabudować do końca: róg ścina droga na skos albo wchodzi na nie przód domu */
export const rogZajety = (view: Pick<RoadView, 'road' | 'przodDomu'>, x: number, y: number): boolean =>
  scina(view, x, y) !== null || view.przodDomu?.(x, y) === true

/** Róg pola i kierunek z pola obok niego w poziomie do pola obok niego w pionie */
const ROGI: readonly (readonly [number, number, Dir])[] = [
  [1, -1, 7],
  [1, 1, 5],
  [-1, 1, 3],
  [-1, -1, 1]
]

/** Pole drogi pod punktem. Przy rogu ściętym przez skos droga jest także tam, gdzie mapa jej nie ma. */
export function drogaPod(view: Pick<RoadView, 'road'>, px: number, py: number): Point | null {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  if (view.road(x, y)) return {x, y}
  const [u, v] = [px - x, py - y]
  for (const [sx, sy, skos] of ROGI) {
    const [a, b] = [sx > 0 ? 1 - u : u, sy > 0 ? 1 - v : v]
    // Pół pola w bok od osi, tak jak na drodze prostej
    if (a + b < Math.SQRT1_2 && hasDir(view.road(x + sx, y), skos)) return a < b ? {x: x + sx, y} : {x, y: y + sy}
  }
  return null
}

/** Jak daleko i w którą stronę jest z tego punktu do skosu ścinającego róg pola pod nim; null, gdy żaden go nie ścina */
export function doSkosu(view: Pick<RoadView, 'road'>, px: number, py: number): Point | null {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const [u, v] = [px - x, py - y]
  let best: Point | null = null
  let near = Infinity
  for (const [sx, sy, skos] of ROGI) {
    const far = ((sx > 0 ? 1 - u : u) + (sy > 0 ? 1 - v : v) - Math.SQRT1_2) / 2
    if (far >= near || !hasDir(view.road(x + sx, y), skos)) continue
    near = far
    best = {x: sx * far, y: sy * far}
  }
  return best
}

/** To samo dla kogoś, kto może też stać w polu */
export const poleDrogi = (view: Pick<RoadView, 'road'>, px: number, py: number): Point =>
  drogaPod(view, px, py) ?? {x: Math.floor(px), y: Math.floor(py)}

/** Chodnik, który z sąsiednim zrasta się w plac. Ścieżka rowerowa nie, bo ma swój kierunek. */
const slab = (view: Paths, x: number, y: number): boolean => footAt(view, x, y) && !roadType(view.surface(x, y)).kolka
/** Dwa pola chodnika obok siebie są jednym placem, choć nikt ich nie łączył i choć jedno jest z bruku, a drugie z płyt */
const merges = (view: Paths, x: number, y: number, d: Dir): boolean => slab(view, x, y) && slab(view, x + DX[d], y + DY[d])

/** Dokąd sięga chodnik z tego pola: łączniki i sąsiednie pola placu */
export function footMask(view: Paths, x: number, y: number): number {
  let mask = view.road(x, y)
  for (const d of SIDES) if (merges(view, x, y, d)) mask |= bit(d)
  return mask
}

/** Czy róg pola w skośnym kierunku `d` jest środkiem placu, czyli cztery pola schodzą się tu bez szpary */
export const plazaAt = (view: Paths, x: number, y: number, d: Dir): boolean =>
  merges(view, x, y, d) && merges(view, x, y, turn(d, 1)) && merges(view, x, y, turn(d, -1))

/** Pojazdy na małych kółkach: na chodniku zyskują tyle co buty. Reszta jedzie tam tak, jak po trawie. */
const LEKKIE: ReadonlySet<GearId> = new Set([
  'rolki',
  'deskorolka',
  'hulajnoga',
  'monocykl',
  'rower',
  'miejski',
  'tandem',
  'riksza',
  'hulajnoga-pro',
  'segway',
  'kolarka'
])

/** Ile razy szybciej idzie się albo jedzie w tym miejscu. Mnoży `gearPace`, który chodnik liczy jak najgorszą drogę. */
export function strideAt(view: Paths, px: number, py: number, gear: GearId | null | undefined): number {
  const q = drogaPod(view, px, py)
  if (!q) return 1
  const {foot, krok = 1, kolka} = roadType(view.surface(q.x, q.y))
  if (!gear) return krok
  if (!foot) return 1
  const base = gearPace(gear, {road: true, grip: 0})
  // Nawet motor na deptaku nie może przegrać z butami
  if (!LEKKIE.has(gear)) return Math.max(1, (1.05 * krok) / base)
  return kolka ? (kolka * GEARS[gear].speed) / base : krok
}

type Czyje = Pick<RoadView, 'kind' | 'road' | 'bridge' | 'parcel'>

/** Skała jest niczyja, więc tunel należy do tego, na czyją ziemię wychodzi. Dwóch różnych właścicieli to już droga gminna. */
function tunnelHolder(view: Czyje, x: number, y: number): number {
  const seen = new Set([tileKey(x, y)])
  const queue = [{x, y}]
  let holder = 0
  for (const p of queue)
    for (const d of dirsOf(view.road(p.x, p.y))) {
      const q = {x: p.x + DX[d], y: p.y + DY[d]}
      if (seen.has(tileKey(q.x, q.y)) || seen.size > 300) continue
      seen.add(tileKey(q.x, q.y))
      if (isRock(view.kind(q.x, q.y))) {
        queue.push(q)
        continue
      }
      const owner = holderOf(view, q.x, q.y)
      if (owner && holder && owner !== holder) return 0
      holder ||= owner
    }
  return holder
}

/** Czyja jest ziemia pod drogą, a na wodzie: czyj jest most. 0 = gminy. */
const holderOf = (view: Czyje, x: number, y: number): number =>
  (isWater(view.kind(x, y)) ? view.bridge(x, y)?.owner : view.parcel(plotAt(x, y))?.owner) ?? 0

/** Do kogo należy droga na tym polu, także w tunelu. 0 = gmina. */
export const wlasciciel = (view: Czyje, x: number, y: number): number =>
  isRock(view.kind(x, y)) ? tunnelHolder(view, x, y) : holderOf(view, x, y)

/**
 * Czy nowa nawierzchnia jest lepsza od tego, co tu leży. Gorsza nigdy nie przykrywa lepszej, więc drogi nie da się popsuć.
 * Każdy chodnik jest dla aut gorszy od każdej drogi, więc chodnik przez ulicę kładzie na niej pasy, a nie zamyka jej.
 */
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
  const holder = wlasciciel(view, x, y)
  return moze(view, me, holder) ? null : holder ? 'To droga na cudzej ziemi' : 'Droga gminna: wolno ją tylko ulepszyć'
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
