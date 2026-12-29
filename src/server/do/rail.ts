import {HIRE_COST, REACH, REFUND, SHOP_RANGE, START_VEHICLE} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {UPGRADES, upgradePrice} from '../../shared/catalog/upgrades.ts'
import {type Vehicle, vehicleLength} from '../../shared/catalog/types.ts'
import {VEHICLES, vehicle} from '../../shared/catalog/vehicles.ts'
import {consistOf, layerOf} from '../../shared/consist.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import {headTile, type Motion, segmentLength} from '../../shared/motion.ts'
import type {CarInfo, Reach, TrainSummary, Upgrade} from '../../shared/protocol.ts'
import type {Layer} from '../../shared/rail.ts'
import {pick} from '../../shared/random.ts'
import {RIDE_FEE} from '../../shared/semafory.ts'
import {fold} from '../../shared/slownictwo.ts'
import {rename} from './nazwy.ts'
import {cenaPojazdu, zajezdnia} from '../../shared/zajezdnie.ts'
import {cargoOf} from '../../shared/zapelnienie.ts'
import {needLevel, needTool} from './wejscie.ts'
import {type Game, refuse} from '../game.ts'
import {nowyKurs, odstaw, zawroc, zwolnij} from '../sim/autobusy.ts'
import {keysUnder, placeAt, refit, relocate, specOf, stand, tilesUnder, turnAround} from '../sim/trains.ts'
import {stationOf} from '../sim/passengers.ts'
import {miejsceWZajezdni, wZajezdni} from '../sim/zajezdnie.ts'
import {firstStop, reachOf, rehearse} from '../sim/zasieg.ts'
import {releaseTrack} from '../sim/semafory.ts'
import type {Building, Player, Station, Train} from '../types.ts'
import {wolno} from '../zgody.ts'

const MAX_TRAINS = 40
const COLOR = /^#[0-9a-f]{6}$/i

const DRIVERS = [
  'Zdzisław',
  'Halina',
  'Bożena',
  'Mietek',
  'Grażyna',
  'Heniek',
  'Danuta',
  'Rysiek',
  'Jadwiga',
  'Waldek',
  'Krystyna',
  'Leszek',
  'Teresa',
  'Czesiek',
  'Wiesława',
  'Kazik'
]

const known = (id: string): Vehicle => VEHICLES.get(id) ?? refuse('Nie ma takiego pojazdu')

const ownTrain = (g: Game, p: Player, id: number): Train => {
  const t = g.world.trains.get(id) ?? refuse('Nie ma takiego pociągu')
  return t.owner === p.id ? t : refuse('To nie twój pociąg')
}

const stopped = (t: Train): void => {
  stoppedForGood(t)
  if (t.motion.v > 0) refuse('Najpierw zatrzymaj pociąg')
}

const POTRZEBUJE: Record<Layer, string> = {
  rail: 'Pociąg potrzebuje przystanku kolejowego',
  tram: 'Tramwaj potrzebuje przystanku tramwajowego',
  bus: 'Autobus potrzebuje przystanku autobusowego'
}
const CROWDED = 'Przy przystanku nie ma wolnego toru: odjedź stąd pociągiem albo dostaw bocznicę'

const ciasno = (s: Station): string =>
  s.layer === 'bus' ? 'Przy przystanku stoją już inne autobusy: odjedź jednym z nich i spróbuj jeszcze raz' : CROWDED

const PELNO = 'W zajezdni nie ma wolnego miejsca na ten pojazd: wyprowadź któryś albo postaw większą'

/** Zajezdnia, w której wolno temu graczowi kupić ten pojazd */
function ladaZajezdni(g: Game, p: Player, v: Vehicle, id: number): Building {
  const b = g.world.buildings.get(id)
  const z = b && zajezdnia(b.type)
  if (!b || !z) return refuse('Nie ma takiej zajezdni')
  if (!wolno(g, p, b.owner)) refuse('To cudza zajezdnia')
  if (!z.klasy.includes(v.class)) refuse('W tej zajezdni takich nie mają')
  if (farFrom(buildingType(b.type), b, p.x, p.y) > SHOP_RANGE) refuse('Trzeba podejść do zajezdni')
  return b
}

const stoppedForGood = (t: Train): void => {
  if (t.status === 'wykolejony') refuse('Ten pociąg leży obok torów i czeka na dźwig')
}

/** Sprzedać i ulepszyć można na przystanku albo w zajezdni */
const wWarsztacie = (g: Game, t: Train): void => {
  stopped(t)
  if (!wZajezdni(g, t)) inWorkshop(g, t)
}

/** Stacja, na której stoi pociąg: tylko tam można go przebudować */
const inWorkshop = (g: Game, t: Train): Station => {
  stopped(t)
  return stationOf(g, t) ?? refuse('Pociąg musi stać na przystanku')
}

const changed = (g: Game, t: Train): void => {
  refit(t)
  stand(g, t)
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
}

/** `depot` to zajezdnia, w której się kupuje; na przystanku płaci się jeszcze za dowóz */
export function buyTrain(g: Game, p: Player, type: string, stationId: number, depot?: number): number {
  const v = known(type)
  if (!v.traction) refuse('Sam wagon nie pojedzie')
  const layer = layerOf(v)
  const b = depot === undefined ? null : ladaZajezdni(g, p, v, depot)
  const s = b ? null : (g.world.stations.get(stationId) ?? refuse('Nie ma takiego przystanku'))
  if (s && layer !== s.layer) refuse(POTRZEBUJE[layer])
  if (s && distance(p.x, p.y, s.x + 0.5, s.y + 0.5) > SHOP_RANGE) refuse('Trzeba podejść do przystanku')
  needLevel(p, v)
  let owned = 0
  for (const t of g.world.trains.values()) if (t.owner === p.id) owned++
  if (owned >= MAX_TRAINS) refuse(msg('Jedna osoba może mieć {n} {n|pociąg|pociągi|pociągów}', {n: MAX_TRAINS}))
  if (v.price === 0 && [...g.world.trains.values()].some(t => t.owner === p.id && t.cars[0]!.type === type))
    refuse('Darmowy egzemplarz jest jeden na osobę')
  const motion = b
    ? (miejsceWZajezdni(g, b, layer, vehicleLength(v)) ?? refuse(PELNO))
    : (placeAt(g, s!, vehicleLength(v), null) ?? refuse(ciasno(s!)))
  g.charge(p, cenaPojazdu(v, b !== null))
  const t = deliver(g, p, v, layer, motion)
  if (v.price) g.bump(p, 'pojazdy')
  if (layer === 'tram') g.bump(p, 'tramwaje')
  if (layer === 'bus') g.bump(p, 'autobusy')
  g.experience(p, v.price ? 10 : 2)
  return t.id
}

/** Pierwsza drezyna przyjeżdża sama, gdy ma już dokąd jeździć: samouczek każe do niej wsiąść */
export function giveFirst(g: Game, p: Player, s: Station): void {
  if (s.layer !== 'rail' || [...g.world.trains.values()].some(t => t.owner === p.id)) return
  const v = vehicle(START_VEHICLE)
  const motion = placeAt(g, s, vehicleLength(v), null)
  if (!motion) return
  deliver(g, p, v, s.layer, motion)
  g.toast(p, 'Tor dochodzi, więc i drezyna doszła. Czeka na peronie!', 'dobrze')
}

function deliver(g: Game, p: Player, v: Vehicle, layer: Layer, motion: Motion): Train {
  const t: Train = {
    id: g.world.newId(),
    name: v.name,
    owner: p.id,
    layer,
    cars: [{type: v.id}],
    motion,
    groups: [],
    driver: null,
    throttle: 0,
    steer: 0,
    stops: [],
    next: 0,
    route: [],
    status: 'stacja',
    waitUntil: 0,
    earned: 0
  }
  g.world.addTrain(t)
  stand(g, t)
  announce(g, t)
  return t
}

/** Nowy pociąg albo pociąg w nowym miejscu: opis i ruch od razu, bez czekania na najbliższą paczkę */
function announce(g: Game, t: Train): void {
  const {x, y} = headTile(t.motion)
  g.out.chunk(chunkAt(x, y), 'pociagi', [g.trainInfo(t)])
  g.motionChanged.add(t)
}

export function buyCar(g: Game, p: Player, id: number, type: string): undefined {
  const t = ownTrain(g, p, id)
  const v = known(type)
  const s = inWorkshop(g, t)
  const lead = vehicle(t.cars[0]!.type)
  // Dwa takie same zespoły można spiąć, ale lokomotywa w środku składu niczego by nie dała
  const coupled = v.id === lead.id && lead.class !== 'lokomotywa' && lead.pull > 0
  if (v.traction && !coupled) refuse('Doczepiać można wagony')
  if (t.layer === 'bus') refuse('Do autobusu niczego się nie doczepia')
  if (t.layer === 'tram' && !coupled) refuse('Do tramwaju doczepia się tylko taki sam wóz')
  if (t.cars.length - 1 >= lead.pull) refuse(msg('{pojazd} nie uciągnie więcej', {pojazd: msg(lead.name)}))
  needLevel(p, v)
  const {length} = consistOf([...t.cars, {type}], t.layer)
  const motion = placeAt(g, s, length, t) ?? refuse('Dłuższy skład się tu nie zmieści: obok stoi inny pociąg')
  g.charge(p, v.price)
  t.cars.push({type})
  refit(t)
  relocate(g, t, motion)
  g.bump(p, 'wagony')
}

const worth = (c: CarInfo): number => {
  const v = vehicle(c.type)
  const extras = (c.upgrades ?? []).reduce(
    (sum, id) =>
      sum +
      upgradePrice(
        UPGRADES.find(u => u.id === id)!,
        v.price
      ),
    0
  )
  return (v.price + extras) * REFUND
}

export function sellCar(g: Game, p: Player, id: number, index: number): undefined {
  const t = ownTrain(g, p, id)
  inWorkshop(g, t)
  const car = t.cars[index]
  if (!car || index === 0) return refuse('Nie ma takiego wagonu')
  t.cars.splice(index, 1)
  // Kto siedział w odczepionym wagonie, przesiada się, a jak brak miejsc, zostaje na peronie
  let seats = t.cars.reduce((sum, c) => sum + vehicle(c.type).seats, 0)
  t.groups = t.groups.flatMap(group => {
    const count = Math.min(group.count, seats)
    seats -= count
    return count ? [{...group, count}] : []
  })
  changed(g, t)
  g.earn(p, worth(car))
}

export function sellTrain(g: Game, p: Player, id: number): undefined {
  const t = ownTrain(g, p, id)
  wWarsztacie(g, t)
  scrapTrain(g, t)
  g.earn(
    p,
    t.cars.reduce((sum, c) => sum + worth(c), 0)
  )
}

/** Pociąg znika z toru, choćby był w biegu */
export function scrapTrain(g: Game, t: Train): void {
  for (const rider of g.riders(t)) g.stepOff(rider)
  g.world.removeTrain(t)
  releaseTrack(g, t)
  if (t.layer === 'bus') zwolnij(g, t)
  const {x, y} = headTile(t.motion)
  g.motionChanged.delete(t)
  g.trainsChanged.delete(t)
  g.out.chunk(chunkAt(x, y), 'bez-pociagu', t.id)
}

export function upgradeTrain(g: Game, p: Player, id: number, upgrade: Upgrade): undefined {
  const t = ownTrain(g, p, id)
  wWarsztacie(g, t)
  const type = UPGRADES.find(u => u.id === upgrade) ?? refuse('Nie ma takiego ulepszenia')
  const lead = t.cars[0]!
  if (lead.upgrades?.includes(upgrade)) refuse('To już jest zamontowane')
  const wholeTrain = upgrade === 'fotele' || upgrade === 'klima'
  const price = t.cars.reduce((sum, c, i) => (i === 0 || wholeTrain ? sum + vehicle(c.type).price : sum), 0)
  g.charge(p, upgradePrice(type, price))
  for (const c of wholeTrain ? t.cars : [lead]) if (!c.upgrades?.includes(upgrade)) c.upgrades = [...(c.upgrades ?? []), upgrade]
  changed(g, t)
  g.experience(p, 8)
}

export function paint(g: Game, p: Player, id: number, index: number, colors: {body: string; accent: string} | null): undefined {
  const t = ownTrain(g, p, id)
  const car = t.cars[index] ?? refuse('Nie ma takiego wagonu')
  if (colors === null) delete car.paint
  else if (COLOR.test(colors?.body) && COLOR.test(colors.accent))
    car.paint = {body: colors.body.toLowerCase(), accent: colors.accent.toLowerCase()}
  else refuse('Zły kolor')
  changed(g, t)
}

export function renameTrain(g: Game, p: Player, id: number, form: {name: unknown; price: unknown}): undefined {
  const t = ownTrain(g, p, id)
  rename(g, p, t, {co: 'pociag'}, form)
  changed(g, t)
}

export function board(g: Game, p: Player, id: number): undefined {
  const t = g.world.trains.get(id) ?? refuse('Nie ma takiego pociągu')
  if (p.riding !== null) refuse('Już siedzisz w pociągu')
  if (p.auto !== null) refuse('Najpierw wysiądź z auta')
  if (p.statek !== null) refuse('Najpierw zejdź na ląd')
  stoppedForGood(t)
  if (t.motion.v > 0.6) refuse('Nie wskakuj w biegu')
  if (!tilesUnder(t).some(q => distance(q.x + 0.5, q.y + 0.5, p.x, p.y) <= REACH)) refuse('Trzeba podejść do pociągu')
  // Drezyna stała obok toru, a na szyny wróci tylko, gdy są puste
  if (t.owner === p.id && !t.driver && !keysUnder(t).every(key => g.track.free(key, t))) refuse('Tor pod spodem jest teraz zajęty')
  g.getIn(p, t)
  if (t.owner !== p.id && g.ready(p, 'bilet', 60_000))
    g.toast(p, msg('Bilet u konduktora: 1 zł za każde {n} {n|pole|pola|pól}.', {n: Math.round(1 / RIDE_FEE)}))
  // Właściciel siada za sterem, a gość jedzie jako pasażer
  if (t.driver === null && t.owner === p.id) {
    t.driver = {kind: 'gracz', id: p.id}
    t.throttle = 0
    if (t.motion.v === 0) t.status = stationOf(g, t) ? 'stacja' : 'postoj'
  }
  const spot = g.trainSpot(t)
  g.carry(p, spot.x, spot.y)
  g.tell(p, {riding: t.id})
  g.out.chunk(chunkAt(p.x, p.y), 'gracze', [g.playerInfo(p)])
  g.trainsChanged.add(t)
}

export function turn(g: Game, p: Player): undefined {
  const t = p.riding === null ? undefined : g.world.trains.get(p.riding)
  if (!t || t.driver?.kind !== 'gracz' || t.driver.id !== p.id) return refuse('Nie prowadzisz pociągu')
  stopped(t)
  if (t.layer !== 'bus') turnAround(g, t)
  else if (!zawroc(g, t)) refuse('Tu autobus nie zawróci: na alei robi się to na skrzyżowaniu, a najwygodniej na rondzie')
}

/** Laweta: pociąg, który gdzieś utknął, wraca na wybraną stację bez pasażerów */
export function recall(g: Game, p: Player, id: number, stationId: number): undefined {
  const t = ownTrain(g, p, id)
  stopped(t)
  const s = g.world.stations.get(stationId) ?? refuse('Nie ma takiego przystanku')
  if (s.layer !== t.layer) refuse('Ten pociąg tam nie dojedzie')
  const motion = placeAt(g, s, consistOf(t.cars, t.layer).length, t) ?? refuse(ciasno(s))
  for (const rider of g.riders(t)) g.stepOff(rider)
  t.groups = []
  t.waitUntil = 0
  relocate(g, t, motion)
}

export function hire(g: Game, p: Player, id: number, stops: number[]): undefined {
  needTool(p, 'maszynista')
  const t = ownTrain(g, p, id)
  if (t.driver?.kind === 'gracz') refuse('Najpierw wysiądź z tego pociągu')
  stoppedForGood(t)
  const unique = stops.filter((s, i) => s !== stops[i - 1])
  if (unique.length < 2 || unique.length > 12) refuse('Kurs potrzebuje od 2 do 12 przystanków')
  const stations = unique.map(s => g.world.stations.get(s) ?? refuse('Nie ma takiego przystanku'))
  if (stations.some(s => s.layer !== t.layer)) refuse('Ten pociąg tam nie dojedzie')
  const next = firstStop(g, t, stations)
  const {fault} = rehearse(g, t, stations, next)
  if (fault) refuse(fault.text)
  const fresh = t.driver === null
  if (fresh) {
    g.charge(p, HIRE_COST)
    t.driver = {kind: 'maszynista', name: pick(DRIVERS, g.random)}
    g.bump(p, 'maszynisci')
  }
  t.stops = unique
  t.next = next
  t.throttle = 1
  t.waitUntil = 0
  // Zapomina plan poprzedniego maszynisty; nową trasę wybierze przy odjeździe
  t.route = []
  g.track.letGo(t)
  if (t.layer === 'bus') nowyKurs(g, t)
  else if (t.motion.v === 0) {
    t.motion.dirs.length = t.motion.seg
    t.motion.d = Math.min(t.motion.d, segmentLength(t.motion, t.motion.seg))
  }
  changed(g, t)
}

export const reach = (g: Game, p: Player, id: number, stops: readonly number[], name: unknown): Reach =>
  reachOf(
    g,
    ownTrain(g, p, id),
    stops.flatMap(s => g.world.stations.get(s) ?? []),
    typeof name === 'string' ? fold(name.slice(0, 40)) : ''
  )

export function fire(g: Game, p: Player, id: number): undefined {
  const t = ownTrain(g, p, id)
  if (t.driver?.kind !== 'maszynista') refuse('Tu nikt nie pracuje')
  t.driver = null
  t.stops = []
  t.route = []
  t.throttle = -1
  if (t.layer === 'bus') odstaw(g, t)
  changed(g, t)
}

export function listTrains(g: Game, p: Player): TrainSummary[] {
  const out: TrainSummary[] = []
  for (const t of g.world.trains.values()) {
    if (t.owner !== p.id) continue
    const spot = g.trainSpot(t)
    const cargo = cargoOf(t.cars)
    out.push({
      id: t.id,
      name: t.name,
      type: t.cars[0]!.type,
      layer: t.layer,
      cars: t.cars.length,
      status: t.status,
      driver: t.driver?.kind === 'maszynista' ? t.driver.name : null,
      earned: t.earned,
      x: spot.x,
      y: spot.y,
      people: t.groups.reduce((sum, group) => sum + group.count, 0),
      seats: specOf(t).seats,
      ...(cargo.room && {cargo})
    })
  }
  return out
}
