import {REFUND, STATION_SPACING, trackLimits} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {cenaPrzebudowy, pierwszy, STOPS, stopTypeOf, wartosc} from '../../shared/catalog/przystanki.ts'
import {razeError} from '../../shared/drogi.ts'
import {chunkAt, type Dir, dirsOf, distance, type Point, tileKey} from '../../shared/geo.ts'
import {msg, type Msg} from '../../shared/i18n/tlumacz.ts'
import {priceUnder} from '../../shared/miasta.ts'
import {czytaj} from '../../shared/pasy.ts'
import {
  jako,
  nieDaSie,
  obrys,
  podPrzystankiem,
  polaPrzystanku,
  polaToru,
  przeszkadza,
  type Stojacy,
  ustaw,
  type Warunki,
  zostajePrzy
} from '../../shared/przystanki.ts'
import {checkTrack, type Layer} from '../../shared/rail.ts'
import {fold} from '../../shared/slownictwo.ts'
import type {Zmiana} from '../../shared/ukladanie.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {stirStops} from '../sim/okolica.ts'
import type {Player, Station} from '../types.ts'
import {wolno} from '../zgody.ts'
import {clearSite} from './budynki.ts'
import {putTrack} from './build.ts'
import {rename} from './nazwy.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {pairUp, showLine} from './pierwsza.ts'
import {type Doer, dir, int, layer as warstwa, needLevel, needNear, needTool, text, tile} from './wejscie.ts'
import {needLand, takeLand} from './ziemia.ts'

/** Przystanki kolejowe, tramwajowe i autobusowe: stawianie, przebudowa, burzenie i nazwy. Jedne zasady dla wszystkich. */

const MAX_STATIONS = 80
/** W tym promieniu dwa przystanki nie nazywają się tak samo */
const SAME_NAME = 120

function stationName(g: Game, x: number, y: number): string {
  const town = g.world.townNear(x, y)
  // Słowo „Przystanek” gra dopisuje sama, więc nazwa nie może się od niego zaczynać
  if (!town) return `Szczere Pole ${g.world.stations.size + 1}`
  const taken = new Set([...g.world.stations.values()].filter(s => s.town === town.id).map(s => s.name))
  // W połączonym mieście przystanek nosi nazwę najbliższej dzielnicy, czyli dawnej wsi
  const {name, ...middle} = [town, ...(town.districts ?? [])].reduce((a, b) =>
    distance(b.x, b.y, x, y) < distance(a.x, a.y, x, y) ? b : a
  )
  const side =
    Math.abs(x - middle.x) > Math.abs(y - middle.y) ? (x > middle.x ? 'Wschodnia' : 'Zachodnia') : y > middle.y ? 'Południowa' : 'Północna'
  const options = [name, `${name} Główna`, `${name} ${side}`, `${name} Osiedle`, `${name} Rogatki`]
  return options.find(one => !taken.has(one)) ?? `${name} ${taken.size + 1}`
}

/** Co stoi na polu, na którym miał stanąć peron */
function coStoi(g: Game, {x, y}: Point): Msg | null {
  const id = g.world.occupied.get(tileKey(x, y))
  if (id === undefined) return null
  if (id < 0) return msg('Stoi tu już przystanek {nazwa}', {nazwa: g.world.stations.get(-id)?.name ?? ''})
  const b = g.world.buildings.get(id)
  return b ? msg('Stoi tu: {co}', {co: msg(buildingType(b.type).name)}) : null
}

const warunki = (g: Game, p: Player, want?: Dir, stoi?: Station): Warunki => {
  const w = g.world
  return {
    want,
    limits: trackLimits(p.level),
    price: priceUnder(w, p.id),
    nazwij: q => coStoi(g, q),
    dach: q => w.roofed.has(tileKey(q.x, q.y)),
    zajety: q => (w.stationAt.get(tileKey(q.x, q.y)) ?? stoi?.id) !== stoi?.id,
    ...(stoi && {stoi})
  }
}

/** Pola, do których trzeba mieć prawo. Kto stawia słupek przy cudzej drodze, potrzebuje zgody jej właściciela. */
function ziemiaPod(g: Game, p: Player, s: Stojacy, stub?: readonly Point[]): Point[] {
  if (s.waski && s.layer === 'bus')
    for (const q of polaToru(s)) {
      const owner = g.world.parcel(plotAt(q.x, q.y))?.owner ?? null
      if (owner !== null && !wolno(g, p, owner)) refuse(razeError(g.world, p.id, q.x, q.y) ?? 'To droga na cudzej ziemi')
    }
  return podPrzystankiem(s, stub)
}

function needRoomFor(g: Game, s: Stojacy, own?: number): void {
  for (const id of g.world.stationGrid.near(s.x, s.y, STATION_SPACING)) {
    const error = id === own ? null : przeszkadza(g.world, s, g.world.stations.get(id)!)
    if (error) refuse(error)
  }
}

/** Bez toru przystanek przychodzi z własnym kawałkiem szyn; `want` mówi, w którą stronę mają biec albo którą stroną jedzie autobus */
export function buildStation(g: Game, p: Player, layer: Layer, x: number, y: number, want?: Dir, type = ''): number {
  const w = g.world
  needNear(p, x, y)
  if (layer === 'tram') needTool(p, 'tramwaj')
  const kind = type ? (STOPS.get(type) ?? refuse('Nie ma takiego przystanku')) : pierwszy(layer)
  if (!kind.layers.includes(layer) || (kind.dawny ?? 1) > 1) refuse('Nie ma takiego przystanku')
  needLevel(p, kind)
  const spot = ustaw(w, kind, layer, x, y, warunki(g, p, want))
  if (nieDaSie(spot)) return refuse(spot.error)
  const at = jako(kind, layer, spot)
  needRoomFor(g, at)
  if ((w.stops.get(p.id)?.size ?? 0) >= MAX_STATIONS)
    refuse(msg('Jedna osoba może mieć {n} {n|przystanek|przystanki|przystanków}', {n: MAX_STATIONS}))
  const {stub} = spot
  const check = stub && layer !== 'bus' ? checkTrack(w, layer, stub, trackLimits(p.level)) : null
  const land = needLand(g, p, ziemiaPod(g, p, at, stub))
  g.charge(p, kind.price + (check?.cost ?? 0) + land.cost)
  takeLand(g, p, land)
  if (stub && check && layer !== 'bus') putTrack(g, p, layer, stub, check)
  const s: Station = {
    id: w.newId(),
    name: stationName(g, at.x, at.y),
    ...at,
    owner: p.id,
    town: w.townNear(at.x, at.y)?.id ?? null,
    waiting: {},
    cargo: {},
    built: g.time
  }
  w.addStation(s)
  stanal(g, s)
  g.bump(p, 'stacje')
  g.experience(p, 5)
  pairUp(g, p)
  showLine(g, p)
  return s.id
}

/** Przystanek stoi w nowym kształcie: okolica go widzi, a ludzie i drobiazgi schodzą z peronu */
function stanal(g: Game, s: Station): void {
  stirStops(g, s.x, s.y)
  const pola = obrys(s)
  clearSite(g, pola)
  sweepOzdoby(g, pola.length ? pola : polaToru(s))
  g.out.chunk(chunkAt(s.x, s.y), 'stacja', g.stationInfo(s))
}

const ownStation = (g: Game, p: Player, id: number): Station => {
  const s = g.world.stations.get(id) ?? refuse('Nie ma takiego przystanku')
  return s.owner === p.id ? s : refuse('To nie twój przystanek')
}

/** Przebudowa na inny rodzaj w tym samym miejscu. Kto ma zgodę właściciela, też może i sam za to płaci. */
function rebuildStation(g: Game, p: Player, id: number, to: string): void {
  const s = g.world.stations.get(id) ?? refuse('Nie ma takiego przystanku')
  if (!wolno(g, p, s.owner)) refuse('To nie twój przystanek')
  const from = stopTypeOf(s)
  const kind = from.into.includes(to || from.into[0]!) ? STOPS.get(to || from.into[0]!) : undefined
  if (!kind) return refuse('Tego nie da się tak przebudować')
  needLevel(p, kind)
  const spot = ustaw(g.world, kind, s.layer, s.x, s.y, warunki(g, p, undefined, s))
  if (nieDaSie(spot)) return refuse(spot.error)
  const at = jako(kind, s.layer, spot)
  needRoomFor(g, at, s.id)
  // Pod dotychczasowym peronem ziemia jest już załatwiona
  const mine = new Set(polaPrzystanku(s).map(q => tileKey(q.x, q.y)))
  const land = needLand(
    g,
    p,
    ziemiaPod(g, p, at).filter(q => !mine.has(tileKey(q.x, q.y)))
  )
  g.charge(p, cenaPrzebudowy(from, kind) + land.cost)
  takeLand(g, p, land)
  g.world.moveStation(s, at)
  stanal(g, s)
  // Zamiana w kółko między dwoma podobnymi niczego nie uczy
  if (kind.ranga > from.ranga) g.experience(p, kind.ranga * 10)
}

function removeStation(g: Game, p: Player, id: number): void {
  const s = ownStation(g, p, id)
  needNear(p, s.x, s.y)
  g.world.removeStation(s)
  stirStops(g, s.x, s.y)
  redirect(g, s)
  g.out.chunk(chunkAt(s.x, s.y), 'bez-stacji', s.id)
  g.earn(p, wartosc(stopTypeOf(s)) * REFUND)
}

/** Kto jechał na zburzony przystanek, wysiądzie na innym w tej samej miejscowości, a gdy go nie ma, gdzie popadnie */
function redirect(g: Game, gone: Station): void {
  const w = g.world
  let to = -1
  for (const s of w.stations.values()) if (s.layer === gone.layer && s.town !== null && s.town === gone.town) to = s.town
  for (const s of w.stations.values()) {
    const n = s.waiting[gone.id]
    if (!n) continue
    delete s.waiting[gone.id]
    if (to > 0 && to !== s.town) s.waiting[to] = (s.waiting[to] ?? 0) + n
    g.stationsChanged.add(s)
    w.touch('stacja', s)
  }
  if (to < 0) return
  for (const t of w.trains.values()) {
    for (const group of t.groups) {
      if (group.to !== gone.id) continue
      group.to = to
      g.trainsChanged.add(t)
      w.touch('pociag', t)
    }
  }
}

function renameStation(g: Game, p: Player, id: number, form: {name: unknown; price: unknown}): void {
  const s = ownStation(g, p, id)
  const at = chunkAt(s.x, s.y)
  const taken = (name: string): boolean =>
    [...g.world.stationGrid.near(s.x, s.y, SAME_NAME)].some(other => {
      const o = g.world.stations.get(other)!
      return o !== s && o.layer === s.layer && fold(o.name) === fold(name)
    })
  // Cena rośnie z ruchem, więc ekran mógł pamiętać starą; po odmowie ma już nową
  g.out.player(p.id, 'stacja', g.stationInfo(s))
  const old = rename(g, p, s, {co: 'stacja', level: s.level, served: s.served ?? 0}, form, {built: s.built, taken})
  g.world.touch('stacja', s)
  g.out.chunk(at, 'stacja', g.stationInfo(s))
  g.out.all('nazwy', [g.placeOf(s.id)!])
  g.out.chunk(at, 'megafon', msg('Przystanek {nowa}. Dawniej {stara}, ale kto by to pamiętał.', {nowa: s.name, stara: old}))
}

/** Droga przy przystanku autobusowym ma zostać prosta i tej samej szerokości, inaczej autobus nie miałby gdzie stanąć */
export function pilnujPrzystankow(g: Game, zmiany: readonly Zmiana[]): void {
  for (const z of zmiany) {
    const s = g.world.stations.get(g.world.stationAt.get(tileKey(z.x, z.y)) ?? -1)
    if (s?.layer !== 'bus') continue
    const straight = z.road !== 0 && dirsOf(z.road & 0b01010101).every(d => (d & 3) === (s.axis & 3))
    const now = czytaj(z.pasy)
    const same = z.pasy === g.world.pasy(z.x, z.y) || now === null || (now.rola === 'prosta' && zostajePrzy(now, s.axis))
    if (!straight || !same) refuse(msg('Przy tej drodze stoi przystanek {nazwa}. Najpierw trzeba go zburzyć.', {nazwa: s.name}))
  }
}

export const doPrzystanki: Doer = (g, p, a) => {
  switch (a.t) {
    case 'stacja': {
      const at = tile(a.x, a.y)
      return {ok: true, id: buildStation(g, p, warstwa(a.layer), at.x, at.y, a.axis === undefined ? undefined : dir(a.axis), text(a.type))}
    }
    case 'ulepsz-stacje':
      rebuildStation(g, p, int(a.id), text(a.to))
      return {ok: true}
    case 'zburz-stacje':
      removeStation(g, p, int(a.id))
      return {ok: true}
    case 'nazwij-stacje':
      renameStation(g, p, int(a.id), a)
      return {ok: true}
    default:
      return undefined
  }
}
