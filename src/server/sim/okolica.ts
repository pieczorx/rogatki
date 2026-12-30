import {buildingType} from '../../shared/catalog/buildings.ts'
import {NAJDALSZY_ZASIEG, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {yearAt} from '../../shared/climate.ts'
import {tylkoTowar} from '../../shared/kolejka.ts'
import {serves, stopFor, zZasiegiem} from '../../shared/miasta.ts'
import type {Layer} from '../../shared/rail.ts'
import {RESORT_PULL} from '../../shared/seasons.ts'
import type {Game} from '../game.ts'
import type {Station} from '../types.ts'

/**
 * Co jest w zasięgu przystanku: każdy dom i zakład idzie do najbliższego, więc dwa obok siebie dzielą się okolicą.
 * Pociąg i tramwaj stoją czasem pod tym samym domem: wtedy ludzie wybierają, a `shared` pamięta, ilu ich jest.
 */
export interface Area {
  people: number
  /** Ludzie w pracy */
  workers: number
  /** Ilu gości na minutę ściągają kurorty, targi i pomniki */
  visitors: number
  /** Miejscowość -> ilu jej mieszkańców i pracowników */
  towns: Map<number, number>
  /** Przystanek innej kolei -> ilu tych samych podróżnych może pójść na niego zamiast tutaj */
  shared: Map<number, number>
}

export interface Spot {
  layer: Layer
  x: number
  y: number
  /** Z tylu pól przychodzą ludzie */
  reach: number
  /** Stacja, która już tu stoi */
  id?: number
}

const pusta = (): Area => ({people: 0, workers: 0, visitors: 0, towns: new Map(), shared: new Map()})

export function areaAt(g: Game, s: Spot): Area {
  const w = g.world
  const {reach} = s
  const [x, y] = [s.x + 0.5, s.y + 0.5]
  const rivals: ReturnType<typeof zZasiegiem>[] = []
  const others: ReturnType<typeof zZasiegiem>[] = []
  for (const id of w.stationGrid.near(x, y, reach + NAJDALSZY_ZASIEG)) {
    const o = w.stations.get(id)!
    // Rampa za rogiem nikomu nie odbiera pasażerów
    if (tylkoTowar(stopTypeOf(o))) continue
    if (o.layer !== s.layer) others.push(zZasiegiem(o))
    else if (id !== s.id) rivals.push(zZasiegiem(o))
  }
  const resorts = RESORT_PULL[yearAt(g.time).season]
  const out = pusta()
  for (const id of w.buildingGrid.near(x, y, reach + 4)) {
    const b = w.buildings.get(id)!
    // Z kawałków mapy wychodzi kwadrat dużo większy od okolicy
    if (Math.abs(b.x - x) > reach + 10 || Math.abs(b.y - y) > reach + 10) continue
    const type = buildingType(b.type)
    const people = b.people ?? 0
    const workers = type.housing ? 0 : (type.jobs ?? 0) * b.staff
    const visitors = (type.visitors ?? 0) * (type.group === 'kurort' ? resorts : 1)
    if (!people && !workers && !visitors) continue
    if (!serves(s, rivals, b.x + type.size / 2, b.y + type.size / 2, type.size)) continue
    out.people += people
    out.workers += workers
    out.visitors += visitors
    if (b.town !== null) out.towns.set(b.town, (out.towns.get(b.town) ?? 0) + people + workers)
    const other = stopFor(others, b.x + type.size / 2, b.y + type.size / 2, type.size)
    if (other) out.shared.set(other.id, (out.shared.get(other.id) ?? 0) + sourceOf({people, workers}))
  }
  return out
}

/** Okolica zmienia się powoli, a pytamy o nią co sekundę */
const FRESH_MS = 5000
const known = new WeakMap<Station, {until: number; area: Area}>()

export function areaOf(g: Game, s: Station): Area {
  const old = known.get(s)
  if (old && old.until > g.time) return old.area
  const area = tylkoTowar(stopTypeOf(s)) ? pusta() : areaAt(g, {...zZasiegiem(s), layer: s.layer})
  // Rozrzut, żeby tysiąc stacji nie liczyło się w tej samej sekundzie. Przystanki o tej samej końcówce numeru liczą się
  // razem, w jednym takcie, więc bierze się dalsze cyfry.
  known.set(s, {until: g.time + FRESH_MS + (Math.floor(s.id / 10) % 5) * 1000, area})
  return area
}

/** Ktoś tu coś postawił albo zburzył i patrzy, co z tego wyszło */
export function stirStops(g: Game, x: number, y: number): void {
  for (const id of g.world.stationGrid.near(x, y, 2 * NAJDALSZY_ZASIEG)) known.delete(g.world.stations.get(id)!)
}

/** Jak bardzo ludzie chcą tam jechać. Miejsce bez domów, pracy i atrakcji nie ciągnie nikogo. */
export const pullOf = (a: Area): number => (a.people + a.workers) ** 0.6 + a.visitors * 2.5

/** Ilu ludzi w ogóle mogłoby stąd wyjechać; kto przyszedł do pracy, ten kiedyś z niej wraca */
export const sourceOf = (a: Pick<Area, 'people' | 'workers'>): number => a.people + a.workers * 0.5
