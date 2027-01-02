import {REFUND, STATION_SPACING, trackLimits} from '../../shared/balance.ts'
import {pirsPrzy} from '../../shared/brzeg.ts'
import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {cenaPrzebudowy, pierwszy, PIRS, STOPS, stopTypeOf, wartosc} from '../../shared/catalog/przystanki.ts'
import {chunkAt, type Dir, distance, type Point, tileKey} from '../../shared/geo.ts'
import {msg, type Msg} from '../../shared/i18n/tlumacz.ts'
import {levelForMore, stopLimit} from '../../shared/limity.ts'
import {priceUnder} from '../../shared/miasta.ts'
import {NAME_LIMIT, zNumerem} from '../../shared/nazwy.ts'
import {
  cudzaUlica,
  jako,
  nieDaSie,
  obrys,
  podPrzystankiem,
  polaPrzystanku,
  polaToru,
  przeszkadza,
  przystanekNaDrodze,
  type Stojacy,
  ustaw,
  type Ustawienie,
  type Warunki,
  zlyPirs
} from '../../shared/przystanki.ts'
import {checkTrack, type Layer, poSzynach} from '../../shared/rail.ts'
import {fold} from '../../shared/slownictwo.ts'
import type {Zmiana} from '../../shared/ukladanie.ts'
import {gruntPodTor} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {ktoDojedzie} from '../sim/dojada.ts'
import {stirStops} from '../sim/okolica.ts'
import {peronyOf, przestaw} from '../sim/perony.ts'
import {naMorzuW} from '../sim/pirsy.ts'
import {przejmij, wypadaZKursow} from '../sim/zburzone.ts'
import type {Player, Station} from '../types.ts'
import {wolno, zwroc} from '../zgody.ts'
import {clearSite} from './budynki.ts'
import {putTrack} from './build.ts'
import {rename} from './nazwy.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {pairUp, showLine} from './pierwsza.ts'
import {stacjaDoPrzejecia} from './przejecie.ts'
import {ustapPeronowi} from './semafory.ts'
import {type Doer, dir, int, layer as warstwa, needLevel, needNear, needTool, text, tile} from './wejscie.ts'
import {needLand, takeLand} from './ziemia.ts'

/** Przystanki kolejowe, tramwajowe, autobusowe i przystanie: stawianie, przebudowa, burzenie i nazwy. Jedne zasady dla wszystkich. */

/** W tym promieniu dwa przystanki nie nazywają się tak samo */
const SAME_NAME = 120

/** Ile przystanków ma ta osoba: gra liczy z tego, czy wolno jej postawić następny */
export const stopsOf = (g: Game, id: number): {przystanki: number} => ({przystanki: g.world.stops.get(id)?.size ?? 0})

function stationName(g: Game, x: number, y: number): string {
  const town = g.world.townNear(x, y)
  const obok = new Set(g.world.stationGrid.near(x, y, SAME_NAME))
  const taken = new Set(
    [...g.world.stations.values()].filter(s => obok.has(s.id) || (town ? s.town === town.id : s.town === null)).map(s => fold(s.name))
  )
  const wolna = (name: string): string => zNumerem(name, NAME_LIMIT.stacja, one => taken.has(fold(one)))
  // Słowo „Przystanek” gra dopisuje sama, więc nazwa nie może się od niego zaczynać
  if (!town) return wolna(`Szczere Pole ${taken.size + 1}`)
  // W połączonym mieście przystanek nosi nazwę najbliższej dzielnicy, czyli dawnej wsi
  const {name, ...middle} = [town, ...(town.districts ?? [])].reduce((a, b) =>
    distance(b.x, b.y, x, y) < distance(a.x, a.y, x, y) ? b : a
  )
  const side =
    Math.abs(x - middle.x) > Math.abs(y - middle.y) ? (x > middle.x ? 'Wschodnia' : 'Zachodnia') : y > middle.y ? 'Południowa' : 'Północna'
  const options = [name, `${name} Główna`, `${name} ${side}`, `${name} Osiedle`, `${name} Rogatki`]
  return options.find(one => !taken.has(fold(one)) && one.length <= NAME_LIMIT.stacja) ?? wolna(name)
}

/** Co stoi na polu, na którym miał stanąć peron */
function coStoi(g: Game, {x, y}: Point): Msg | null {
  const id = g.world.occupied.get(tileKey(x, y))
  if (id === undefined) return null
  if (id < 0) return msg('Stoi tu już przystanek {nazwa}', {nazwa: g.world.stations.get(-id)?.name ?? ''})
  const b = g.world.buildings.get(id)
  return b ? msg('Stoi tu: {co}', {co: msg(buildingType(b.type).name)}) : null
}

const warunki = (g: Game, p: Player, want?: Dir, stoi?: Station, bok?: Dir): Warunki => {
  const w = g.world
  return {
    want,
    bok,
    limits: trackLimits(p.level),
    price: priceUnder(w, p.id),
    nazwij: q => coStoi(g, q),
    dach: q => w.roofed.has(tileKey(q.x, q.y)),
    zajety: q => (w.stationAt.get(tileKey(q.x, q.y)) ?? stoi?.id) !== stoi?.id,
    naPalach: q => {
      const b = naMorzuW(w, q.x, q.y)
      return b !== undefined && wolno(g, p, b.owner ?? 0)
    },
    ...(stoi && {stoi})
  }
}

function needRoomFor(g: Game, s: Stojacy, own?: number): void {
  for (const id of g.world.stationGrid.near(s.x, s.y, STATION_SPACING)) {
    const error = id === own ? null : przeszkadza(g.world, s, g.world.stations.get(id)!)
    if (error) refuse(error)
  }
}

/** Drugi tor przy peronie dwustronnym, gdy już za wszystko zapłacono */
function polozDrugi(g: Game, p: Player, {drugi}: Ustawienie): void {
  if (drugi) putTrack(g, p, 'rail', drugi.path, drugi.check, 0, drugi.druty)
}

/**
 * Bez toru przystanek przychodzi z własnym kawałkiem szyn; `want` mówi, w którą stronę mają biec albo którą stroną jedzie autobus,
 * a `bok`, po której stronie toru ma stanąć peron.
 */
export function buildStation(g: Game, p: Player, layer: Layer, x: number, y: number, want?: Dir, type = '', bok?: Dir): number {
  const w = g.world
  needNear(p, x, y)
  if (layer === 'tram') needTool(p, 'tramwaj')
  const kind = type ? (STOPS.get(type) ?? refuse('Nie ma takiego przystanku')) : pierwszy(layer)
  if (!kind.layers.includes(layer) || (kind.dawny ?? 1) > 1) refuse('Nie ma takiego przystanku')
  needLevel(p, kind)
  const spot = ustaw(w, kind, layer, x, y, warunki(g, p, want, undefined, bok))
  if (nieDaSie(spot)) return refuse(spot.error)
  const at = jako(kind, layer, spot)
  needRoomFor(g, at)
  const {przystanki: ma} = stopsOf(g, p.id)
  const poziom = levelForMore(stopLimit, p.level, ma)
  if (poziom) refuse(msg('Masz już {n} {n|przystanek|przystanki|przystanków}. Na więcej trzeba {poziom}. poziomu.', {n: ma, poziom}))
  const {stub} = spot
  const check = stub && layer !== 'bus' ? checkTrack(w, layer, stub, trackLimits(p.level)) : null
  if (cudzaUlica(w, p.id, at)) refuse('To droga na cudzej ziemi')
  const land = needLand(g, p, [...podPrzystankiem(at, stub), ...gruntPodTor(w, spot.drugi?.path ?? [])])
  g.charge(p, kind.price + (check?.cost ?? 0) + (spot.drugi?.cena ?? 0) + land.cost, 'tory')
  takeLand(g, p, land)
  if (stub && check && poSzynach(layer)) putTrack(g, p, layer, stub, check)
  polozDrugi(g, p, spot)
  const s = postaw(g, p, at)
  ustapPeronowi(g, p, s)
  g.bump(p, 'stacje')
  g.experience(p, 5, 'budowa')
  pairUp(g, p)
  showLine(g, p)
  return s.id
}

function postaw(g: Game, p: Player, at: Stojacy): Station {
  const w = g.world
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
  przejmij(g, p, s)
  stanal(g, s)
  g.tell(p, stopsOf(g, p.id))
  return s
}

// --- Pirs, który przychodzi z budynkiem na morzu ---

const pirs = STOPS.get(PIRS)!
/** Tyle kosztuje pirs; płaci się za niego razem z budynkiem */
export const CENA_PIRSU = pirs.price

/** Gdzie stanie pirs budynku, którego jeszcze nie ma. Odmawia, gdy nie zmieści się przed frontem albo gracz ma komplet przystanków. */
export function needPirs(g: Game, p: Player, type: BuildingType, x: number, y: number, turn: number): Stojacy {
  const at = jako(pirs, 'woda', {...pirsPrzy({type, x, y, turn}, pirs.deep), waski: false})
  const zle = zlyPirs(g.world, pirs, at, {nazwij: q => coStoi(g, q)})
  if (zle) refuse(msg('Pirs staje przed frontem. {powod}', {powod: zle.error}))
  needRoomFor(g, at)
  const {przystanki: ma} = stopsOf(g, p.id)
  const poziom = levelForMore(stopLimit, p.level, ma)
  if (poziom)
    refuse(
      msg('Ten budynek przychodzi z pirsem, a masz już {n} {n|przystanek|przystanki|przystanków}. Na więcej trzeba {poziom}. poziomu.', {
        n: ma,
        poziom
      })
    )
  return at
}
export const postawPirs = (g: Game, p: Player, at: Stojacy): Station => postaw(g, p, at)

/** Razem z budynkiem znika jego pirs: bez niego stałby sam na środku morza. Przerwana budowa oddaje za niego wszystko. */
export function zdejmijPirsy(g: Game, p: Player, pirsy: readonly Station[], przerwana: boolean): void {
  for (const s of pirsy) zdejmij(g, p, s, przerwana ? 1 : REFUND)
}

/** Przystanek stoi w nowym kształcie: okolica go widzi, a ludzie i drobiazgi schodzą z peronu */
function stanal(g: Game, s: Station): void {
  stirStops(g, s.x, s.y)
  const pola = obrys(s)
  clearSite(g, pola)
  sweepOzdoby(g, pola.length ? pola : polaToru(s))
  g.out.chunk(chunkAt(s.x, s.y), 'stacja', g.stationInfo(s))
}

/** Przystanek, który ten gracz może ruszać: swój albo znajomego, który na to pozwala */
function needStation(g: Game, p: Player, id: number): Station {
  const s = g.world.stations.get(id) ?? refuse('Nie ma takiego przystanku')
  if (wolno(g, p, s.owner)) return s
  return refuse(
    stacjaDoPrzejecia(g, s)
      ? msg('{kto} ma tu przystanek, ale akt tej działki wygasł. Kup ziemię pod nim, a przejdzie na ciebie.', {kto: g.nameOf(s.owner)})
      : 'To nie twój przystanek'
  )
}

/** Przebudowa na inny rodzaj w tym samym miejscu. Kto ma zgodę właściciela, też może i sam za to płaci. */
function rebuildStation(g: Game, p: Player, id: number, to: string): void {
  const s = needStation(g, p, id)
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
  if (cudzaUlica(g.world, p.id, at, mine)) refuse('To droga na cudzej ziemi')
  const land = needLand(
    g,
    p,
    [...podPrzystankiem(at), ...gruntPodTor(g.world, spot.drugi?.path ?? [])].filter(q => !mine.has(tileKey(q.x, q.y)))
  )
  g.charge(p, cenaPrzebudowy(from, kind) + (spot.drugi?.cena ?? 0) + land.cost, 'tory')
  takeLand(g, p, land)
  const byly = peronyOf(g, s)
  g.world.moveStation(s, at)
  polozDrugi(g, p, spot)
  przestaw(g, s, byly)
  ustapPeronowi(g, p, s)
  stanal(g, s)
  // Zamiana w kółko między dwoma podobnymi niczego nie uczy
  if (kind.ranga > from.ranga) g.experience(p, kind.ranga * 10, 'budowa')
}

function removeStation(g: Game, p: Player, id: number): void {
  const s = needStation(g, p, id)
  needNear(p, s.x, s.y)
  zdejmij(g, p, s, REFUND)
}

function zdejmij(g: Game, p: Player, s: Station, zwrot: number): void {
  g.world.removeStation(s)
  const owner = g.world.players.get(s.owner)
  if (owner) g.tell(owner, stopsOf(g, owner.id))
  wypadaZKursow(g, p, s)
  stirStops(g, s.x, s.y)
  redirect(g, s)
  g.out.chunk(chunkAt(s.x, s.y), 'bez-stacji', s.id)
  zwroc(g, p, s.owner, wartosc(stopTypeOf(s)) * zwrot, 'tory')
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
  for (const t of w.pojazdy()) {
    for (const group of t.groups) {
      if (group.to !== gone.id) continue
      group.to = to
      g.trainsChanged.add(t)
      w.touch('pociag', t)
    }
  }
}

function renameStation(g: Game, p: Player, id: number, form: {name: unknown; price: unknown}): void {
  const s = needStation(g, p, id)
  if (s.owner !== p.id) refuse('To nie twój przystanek')
  const at = chunkAt(s.x, s.y)
  // Własny tramwaj obok własnego dworca może nazywać się tak samo, bo to jedno miejsce. Cudzy przystanek już nie: na liście
  // kursu nikt by ich nie odróżnił.
  const taken = (name: string): boolean =>
    [...g.world.stationGrid.near(s.x, s.y, SAME_NAME)].some(other => {
      const o = g.world.stations.get(other)!
      return o !== s && (o.layer === s.layer || o.owner !== s.owner) && fold(o.name) === fold(name)
    })
  const wolna = (name: string): string => zNumerem(name, NAME_LIMIT.stacja, taken)
  // Cena rośnie z ruchem, więc ekran mógł pamiętać starą; po odmowie ma już nową
  g.out.player(p.id, 'stacja', g.stationInfo(s))
  const old = rename(g, p, s, {co: 'stacja', level: s.level, served: s.served ?? 0}, form, {built: s.built, taken, wolna})
  g.world.touch('stacja', s)
  g.out.chunk(at, 'stacja', g.stationInfo(s))
  g.out.all('nazwy', [g.placeOf(s.id)!])
  g.out.chunk(at, 'megafon', msg('Przystanek {nowa}. Dawniej {stara}, ale kto by to pamiętał.', {nowa: s.name, stara: old}))
}

export function pilnujPrzystankow({world}: Game, zmiany: readonly Zmiana[]): void {
  const stoi = przystanekNaDrodze(world, p => world.stations.get(world.stationAt.get(tileKey(p.x, p.y)) ?? -1), zmiany)
  if (stoi) refuse(stoi.error)
}

export const doPrzystanki: Doer = (g, p, a) => {
  switch (a.t) {
    case 'stacja': {
      const at = tile(a.x, a.y)
      const [want, bok] = [a.axis, a.side].map(d => (d === undefined ? undefined : dir(d)))
      return {ok: true, id: buildStation(g, p, warstwa(a.layer), at.x, at.y, want, text(a.type), bok)}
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
    case 'dojada': {
      const dojazdy = ktoDojedzie(g, p, int(a.station), a)
      return dojazdy ? {ok: true, dojazdy} : {ok: true, pending: true}
    }
    default:
      return undefined
  }
}
