import {type StopPerk, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {distance, DX, DY, type Point} from '../../shared/geo.ts'
import {tylkoTowar} from '../../shared/kolejka.ts'
import {celZa, obieg} from '../../shared/kursy.ts'
import {headingAt} from '../../shared/motion.ts'
import {DOJSCIE, type Postoj, postoje, stronaDo} from '../../shared/przystanki.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {graczCzeka, wysiadaTu} from './podrozni.ts'
import {tilesUnder} from './trains.ts'
import {sightseers} from './turysci.ts'
import {nadzor} from './ziemia.ts'

/** Co się dzieje na samym peronie: po której stronie kto stoi i co przystanek daje oprócz miejsca do czekania. */

export const dodatek = (s: Station, perk: StopPerk): number => stopTypeOf(s).perk?.[perk] ?? 0

// --- Dwie strony ---

/** Po której stronie przystanku stoi ten pojazd */
export function stronaPojazdu(t: Train, s: Station, twin: Postoj | undefined): 0 | 1 {
  if (!twin) return 0
  const [ax, ay] = [twin.x - s.x, twin.y - s.y]
  // Na wąskiej ulicy oba krawężniki są na tym samym polu, więc stronę zdradza dopiero kierunek jazdy
  if (!ax && !ay) {
    const d = headingAt(t.motion, t.motion.seg)
    return d !== null && twin.dokad !== null && DX[d] * DX[twin.dokad] + DY[d] * DY[twin.dokad] > 0 ? 1 : 0
  }
  const p = tilesUnder(t).reduce((a, b) => (distance(b.x, b.y, s.x, s.y) < distance(a.x, a.y, s.x, s.y) ? b : a))
  return ((p.x - s.x) * ax + (p.y - s.y) * ay) * 2 > ax * ax + ay * ay ? 1 : 0
}

export const stronaKolejki = (s: Station, to: number, perony: readonly Postoj[]): 0 | 1 =>
  perony.length > 1 && s.naprzeciw?.includes(to) ? 1 : 0

/** Ustawia czekających do tego celu po wybranej stronie, a przy okazji zapomina o celach, do których nikt już nie czeka */
export function postaw(s: Station, to: number, strona: 0 | 1): void {
  const rest = s.naprzeciw?.filter(id => id !== to && id in s.waiting) ?? []
  if (strona) rest.push(to)
  if (rest.length) s.naprzeciw = rest
  else delete s.naprzeciw
}

/** Z której strony i za ile przystanków dojeżdża się stąd do celu */
interface Lekcja {
  strona: 0 | 1
  ile: number
  until: number
}
const lekcje = new WeakMap<Station, Map<number, Lekcja>>()
const PAMIETA_MS = 10 * 60_000

function miejsce(g: Game, to: number): Point | undefined {
  return g.world.stations.get(Math.abs(to)) ?? g.world.towns.get(to)
}

/** Gdzie stanie ktoś, kto właśnie przyszedł i chce do tego celu */
export function stronaCelu(g: Game, s: Station, to: number, perony: readonly Postoj[]): 0 | 1 {
  if (perony.length < 2) return 0
  if (to in s.waiting) return stronaKolejki(s, to, perony)
  const known = lekcje.get(s)?.get(to)
  if (known && known.until > g.time) return known.strona
  const at = miejsce(g, to)
  return at ? stronaDo(perony, at) : 0
}

/** Przystanki, które maszynista ma jeszcze przed sobą, zanim znowu stanie na tym */
export function przedNim(t: Train, s: Station): number[] {
  const rest = obieg(t.stops.length, t.tryb).map((_, i) => t.stops[celZa(t, i).next]!)
  const back = rest.indexOf(s.id)
  return back < 0 ? rest : rest.slice(0, back)
}

/** Ludzie patrzą, dokąd ten kurs naprawdę jedzie, i przechodzą na stronę, z której dojadą najszybciej */
export function uczStrony(g: Game, t: Train, s: Station, strona: 0 | 1): void {
  let known = lekcje.get(s)
  if (!known) lekcje.set(s, (known = new Map()))
  for (const [ile, id] of przedNim(t, s).entries()) {
    const stop = g.world.stations.get(id)
    if (!stop) continue
    for (const to of [id, sightseers(stop), ...(stop.town === null ? [] : [stop.town])]) {
      const old = known.get(to)
      const valid = old !== undefined && old.until > g.time
      if (valid && old.strona !== strona && old.ile <= ile) continue
      known.set(to, {strona, ile: valid && old.strona === strona ? Math.min(old.ile, ile) : ile, until: g.time + PAMIETA_MS})
      if (to in s.waiting) postaw(s, to, strona)
    }
  }
}

/** Po przebudowie peron bywa po drugiej stronie. Kto czekał, dalej czeka tam, skąd odjedzie, a kursy uczą ludzi od nowa. */
export function przestaw(g: Game, s: Station, byly: readonly Postoj[]): void {
  lekcje.delete(s)
  const perony = peronyOf(g, s)
  const czekaja = Object.keys(s.waiting).map(to => ({to: Number(to), dokad: byly[stronaKolejki(s, Number(to), byly)]!.dokad}))
  delete s.naprzeciw
  for (const {to, dokad} of czekaja) {
    const at = miejsce(g, to)
    const taSama = perony.find(p => p.dokad !== null && p.dokad === dokad)
    postaw(s, to, taSama?.strona ?? (at ? stronaDo(perony, at) : 0))
  }
}

// --- Dodatki ---

const kasa = new WeakMap<Station, number>()

/** Kiosk i bar zarabiają na każdym, kto wsiadł albo wysiadł. Bez właściciela w grze sprzedawca drzemie tak samo jak kasy biletowe. */
export function utarg(g: Game, s: Station, ludzi: number): void {
  const owner = g.world.players.get(s.owner)
  const each = dodatek(s, 'handel')
  if (!owner || !each) return
  const sum = (kasa.get(s) ?? 0) + ludzi * each * nadzor(g, owner)
  const whole = Math.floor(sum)
  kasa.set(s, sum - whole)
  if (!whole) return
  g.earn(owner, whole, 'sklepy')
  g.bump(owner, 'zarobek', whole)
}

const idzie = new WeakMap<Station, number>()

/** Część wysiadających idzie prosto na najbliższy przystanek innej linii, jeśli któryś z tych dwóch to węzeł */
export function przesiadka(g: Game, s: Station, ludzi: number): void {
  let best: Station | null = null
  let near = Infinity
  for (const id of g.world.stationGrid.near(s.x, s.y, DOJSCIE)) {
    const o = g.world.stations.get(id)!
    const far = distance(o.x, o.y, s.x, s.y)
    if (o.layer === s.layer || far > DOJSCIE || far >= near || tylkoTowar(stopTypeOf(o))) continue
    best = o
    near = far
  }
  const share = best && Math.max(dodatek(s, 'przesiadka'), dodatek(best, 'przesiadka'))
  if (best && share) idzie.set(best, Math.min(stopTypeOf(best).room, (idzie.get(best) ?? 0) + ludzi * share))
}

export const idaTu = (s: Station): boolean => idzie.has(s)

/** Ilu przesiadających się właśnie dochodzi na ten przystanek */
export function dochodzi(s: Station): number {
  const n = idzie.get(s) ?? 0
  idzie.delete(s)
  return n
}

/** Przystanek na żądanie: maszynista mija go, gdy nikt tu nie wsiada na jego trasę ani nie wysiada */
export function omija(g: Game, t: Train, s: Station): boolean {
  if (!dodatek(s, 'zadanie') || t.cars.some(car => vehicle(car.type).cargo)) return false
  if (t.groups.some(({to}) => to === s.id || to === s.town || to === sightseers(s) || !miejsce(g, to))) return false
  if (wysiadaTu(g, t, s) || graczCzeka(g, s)) return false
  return !t.stops.some(id => id !== s.id && [id, -id, g.world.stations.get(id)?.town ?? id].some(to => s.waiting[to]))
}

/** Oba perony; pojedynczy przystanek ma jeden */
export const peronyOf = (g: Game, s: Station): Postoj[] => postoje(g.world, s)
