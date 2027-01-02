import {REACH, REFUND, SHOP_RANGE, START_VEHICLE} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {UPGRADES, upgradePrice} from '../../shared/catalog/upgrades.ts'
import {MAX_STOPS, MIN_STOPS, type Tryb, zmienKurs} from '../../shared/kursy.ts'
import {levelForMore, vehicleLimit} from '../../shared/limity.ts'
import {type Vehicle, vehicleLength} from '../../shared/catalog/types.ts'
import {jakoPojazd, VEHICLES, vehicle} from '../../shared/catalog/vehicles.ts'
import {consistOf, layerOf} from '../../shared/consist.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import {CUDZY_POJAZD, NIE_MA_POJAZDU} from '../../shared/garaz.ts'
import {headingAt, headTile, type Motion, segmentLength} from '../../shared/motion.ts'
import {cenaMaszynisty} from '../../shared/przystanki.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {CarInfo, Kopie, OwnTrain, Powod, Reach, Szkic, TrainSummary, Upgrade, Zamowienie} from '../../shared/protocol.ts'
import type {Layer} from '../../shared/rail.ts'
import {pick} from '../../shared/random.ts'
import {RIDE_FEE} from '../../shared/semafory.ts'
import {fold} from '../../shared/slownictwo.ts'
import {stajePrzy} from '../../shared/surowce.ts'
import {ladunki, wziacWszystko} from '../../shared/wagony.ts'
import {rename} from './nazwy.ts'
import {tellLater} from './ziemia.ts'
import {cenaPojazdu, zajezdnia} from '../../shared/zajezdnie.ts'
import {cargoOf} from '../../shared/zapelnienie.ts'
import {needBilet, needGotowy, needLevel, needTool} from './wejscie.ts'
import {type Game, Refusal, refuse} from '../game.ts'
import {miejscePrzy, nowyKurs, odstaw, zawroc, zwolnij} from '../sim/autobusy.ts'
import {dajZnacWlascicielowi, doGarazu, garazInfo, wysadz, wyslij} from '../sim/garaz.ts'
import {bannedFrom, odwiez, stoiOd, uKogo} from '../sim/kraksy.ts'
import {type Ulozony, ulozKurs} from '../sim/kurs.ts'
import {nadajLinie, numerJak, numerOsobny, wpiszLinie} from '../sim/linie.ts'
import {ocal} from '../sim/ladunki.ts'
import {uzgodnijTory} from '../sim/oplaty.ts'
import {keysUnder, placeAt, refit, relocate, specOf, stand, tilesUnder, turnAround} from '../sim/trains.ts'
import {stationOf} from '../sim/passengers.ts'
import {obejmij, przyPrzystani, siecWodna, zejdzZeSteru} from '../sim/promy.ts'
import {ruchOf} from '../sim/ruchwodny.ts'
import {szkicKursu} from '../sim/szkic.ts'
import {uwagiZakupu} from '../sim/zakup.ts'
import {armadaOf, showStatek} from '../sim/statki.ts'
import {towarowy} from '../sim/wezel.ts'
import {miejsceWZajezdni} from '../sim/zajezdnie.ts'
import {zapomnijSzlaki} from '../sim/wyrwa.ts'
import {firstStop, jezdziTak, reachOf, rehearse} from '../sim/zasieg.ts'
import {kursUlozony} from '../sim/zburzone.ts'
import {releaseTrack} from '../sim/semafory.ts'
import {cenaUlepszenia, naCaly, zamontuj} from '../sim/zamowienia.ts'
import type {Building, Player, Station, Statek, Train} from '../types.ts'
import {wolno} from '../zgody.ts'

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
  const t = g.world.trains.get(id) ?? g.world.garaz.get(id) ?? refuse(NIE_MA_POJAZDU)
  return t.owner === p.id ? t : refuse(CUDZY_POJAZD)
}

/** Pojazd, który da się posłać w kurs: własny pociąg, tramwaj albo statek */
export const ownLine = (g: Game, p: Player, id: number): Train => {
  const statek = g.world.promy.get(id)
  if (!statek) return ownTrain(g, p, id)
  return statek.owner === p.id ? statek.kurs! : refuse('To nie twój statek')
}

/** Kurs układa się od miejsca, w którym pojazd stoi, a z garażu nie wiadomo, skąd ruszy */
const naTorze = (t: Train): Train => (t.garaz ? refuse('Ten pojazd stoi w garażu. Najpierw dowieź go na przystanek.') : t)

const stopped = (t: Train): void => {
  stoppedForGood(t)
  if (t.motion.v > 0) refuse('Najpierw się zatrzymaj')
}

const POTRZEBUJE: Record<Layer, string> = {
  rail: 'Pociąg potrzebuje przystanku kolejowego',
  tram: 'Tramwaj potrzebuje przystanku tramwajowego',
  bus: 'Autobus potrzebuje przystanku autobusowego',
  woda: 'Statek kupuje się w stoczni albo na przystani'
}
const RAMPA = 'Ciężarówka potrzebuje rampy przy ulicy'
const SAM_TOWAR = 'Na tej rampie czeka sam towar, a autobus wozi ludzi'
/** Pojazd i przystanek muszą do siebie pasować: po czym się jeździ i co się wozi */
export function needPasuje(v: Vehicle, s: Station): void {
  const layer = layerOf(v)
  if (v.class === 'ciezarowka' && !(s.layer === 'bus' && stajePrzy(v, stopTypeOf(s)))) refuse(RAMPA)
  if (layer !== s.layer) refuse(POTRZEBUJE[layer])
  if (!stajePrzy(v, stopTypeOf(s))) refuse(SAM_TOWAR)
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
  needGotowy(b)
  return b
}

const stoppedForGood = (t: Train): void => {
  if (t.status === 'wykolejony') refuse('Ten pociąg leży obok torów i czeka na dźwig')
}

/** Kto prowadzi sam, musi stanąć, a maszyniście można przebudować skład choćby w biegu */
const inWorkshop = (t: Train): void => (t.driver?.kind === 'gracz' ? stopped(t) : stoppedForGood(t))

/** Przystanek, na którym wolno postawić pojazd: własny, znajomego albo przy torze otwartym dla obcych */
function berthAt(g: Game, p: Player, id: number): Station {
  const s = g.world.stations.get(id) ?? refuse('Nie ma takiego przystanku')
  const host = g.world.trackOwner(s.x, s.y) || s.owner
  // Ulice są wspólne, więc autobus wolno postawić przy każdym przystanku
  if (s.layer === 'bus' || wolno(g, p, host)) return s
  if (g.track.closed.has(host))
    refuse(msg('To prywatny tor: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą', {kto: g.nameOf(host)}))
  if (bannedFrom(g, p.id)) refuse('Cudze tory są na razie zamknięte. Trochę dużo kraks.')
  return s
}

const changed = (g: Game, t: Train): void => {
  refit(t)
  if (!t.garaz) stand(g, t)
  zapisz(g, t)
}

/** Opis idzie do okolicy, a o pojeździe z garażu wie tylko właściciel */
function zapisz(g: Game, t: Train): void {
  if (t.garaz) dajZnacWlascicielowi(g, t)
  else g.trainsChanged.add(t)
  g.world.touch('pociag', t)
}

/** Powód, dla którego ta osoba nie kupi już następnego pojazdu */
export function pelnyTabor(p: Player, ma: number): Msg | null {
  const poziom = levelForMore(vehicleLimit, p.level, ma)
  return poziom === null ? null : msg('Masz już {n} {n|pojazd|pojazdy|pojazdów}. Na więcej trzeba {poziom}. poziomu.', {n: ma, poziom})
}

/** Gdzie i co się kupuje, gdy nic temu nie przeszkadza */
export interface PrzyKasie {
  v: Vehicle
  layer: Layer
  /** Zajezdnia albo przystanek: dokładnie jedno z nich */
  b: Building | null
  s: Station | null
  moje: Train[]
}

/** Wszystko, co można sprawdzić, zanim ktoś zapłaci. Nowy pojazd musi się jeszcze zmieścić na swoim miejscu. */
export function przyKasie(g: Game, p: Player, type: string, stationId: number, depot?: number): PrzyKasie {
  const v = known(type)
  if (!v.traction) refuse('Sam wagon nie pojedzie')
  const layer = layerOf(v)
  const b = depot === undefined ? null : ladaZajezdni(g, p, v, depot)
  const s = b ? null : berthAt(g, p, stationId)
  if (s) needPasuje(v, s)
  if (s && distance(p.x, p.y, s.x + 0.5, s.y + 0.5) > SHOP_RANGE) refuse('Trzeba podejść do przystanku')
  needLevel(p, v)
  needBilet(g, p, 'pojazd', v)
  const moje = [...g.world.taborOf(p.id)]
  const pelno = pelnyTabor(p, moje.length)
  if (pelno) refuse(pelno)
  if (v.price === 0 && moje.some(t => t.cars[0]!.type === type)) refuse('Darmowy egzemplarz jest jeden na osobę')
  return {v, layer, b, s, moje}
}

/** Wolne miejsce na placu zajezdni albo przy przystanku, po tej stronie ulicy, po której stoi kupujący; inaczej odmowa */
export const miejsceNowego = (g: Game, p: Player, {v, layer, b, s}: PrzyKasie): Motion =>
  b
    ? (miejsceWZajezdni(g, b, layer, vehicleLength(v)) ?? refuse(PELNO))
    : ((layer === 'bus' ? miejscePrzy(g, s!, vehicleLength(v), null, p) : placeAt(g, s!, vehicleLength(v), null)) ?? refuse(ciasno(s!)))

/** Zapłacony pojazd liczy się do celów i doświadczenia */
export function policzZakup(g: Game, p: Player, {v, layer}: PrzyKasie, ile = 1): void {
  if (v.price) g.bump(p, 'pojazdy', ile)
  if (layer === 'tram') g.bump(p, 'tramwaje', ile)
  if (layer === 'bus' && v.class !== 'ciezarowka') g.bump(p, 'autobusy', ile)
  g.experience(p, (v.price ? 10 : 2) * ile, 'tabor')
}

/** `depot` to zajezdnia, w której się kupuje; na przystanku płaci się jeszcze za dowóz */
export function buyTrain(g: Game, p: Player, type: string, stationId: number, depot?: number): number {
  const kasa = przyKasie(g, p, type, stationId, depot)
  const motion = miejsceNowego(g, p, kasa)
  g.charge(p, cenaPojazdu(kasa.v, kasa.b !== null), 'pojazdy')
  const t = deliver(g, p, kasa.v, kasa.layer, motion)
  policzZakup(g, p, kasa)
  return t.id
}

/** Zanim ktoś zapłaci: co przeszkodzi temu pojazdowi na tym przystanku. Null, gdy trzeba zapytać jeszcze raz. */
export function tryOut(g: Game, p: Player, type: string, stationId: number): Powod[] | null {
  const v = known(type)
  if (!v.traction) return []
  const s = g.world.stations.get(stationId) ?? refuse('Nie ma takiego przystanku')
  if (layerOf(v) !== s.layer) refuse(POTRZEBUJE[layerOf(v)])
  const pelno = pelnyTabor(p, [...g.world.taborOf(p.id)].length)
  if (pelno) return [{text: pelno, x: s.x, y: s.y}]
  try {
    berthAt(g, p, stationId)
  } catch (error) {
    if (!(error instanceof Refusal)) throw error
    return [{text: error.reason, x: s.x, y: s.y}]
  }
  return uwagiZakupu(g, p, v, s, ciasno(s))
}

/** Pierwsza drezyna przyjeżdża sama, gdy ma już dokąd jeździć: samouczek każe do niej wsiąść */
export function giveFirst(g: Game, p: Player, s: Station): void {
  if (s.layer !== 'rail' || !g.world.taborOf(p.id).next().done) return
  const v = vehicle(START_VEHICLE)
  const motion = placeAt(g, s, vehicleLength(v), null)
  if (!motion) return
  deliver(g, p, v, s.layer, motion)
  g.toast(p, 'Tor dochodzi, więc i drezyna doszła. Czeka na peronie!', 'dobrze')
}

/** Nowy pojazd, jeszcze nigdzie nie postawiony */
export const nowyPojazd = (g: Game, p: Player, v: Vehicle, layer: Layer, motion: Motion): Train => ({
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
})

export function deliver(g: Game, p: Player, v: Vehicle, layer: Layer, motion: Motion): Train {
  const t = nowyPojazd(g, p, v, layer, motion)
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
  dajZnacWlascicielowi(g, t)
}

/** Składa zamówienie: przy przystanku montuje się od razu, a w biegu na najbliższym postoju, na którym się zmieści */
function zamow(g: Game, t: Train, z: Zamowienie): void {
  const s = t.motion.v === 0 && !t.zamowienia && !t.garaz ? stationOf(g, t) : null
  if (!s || !zamontuj(g, t, s, z)) t.zamowienia = [...(t.zamowienia ?? []), z]
  zapisz(g, t)
}

export function buyCar(g: Game, p: Player, id: number, type: string): undefined {
  const t = ownTrain(g, p, id)
  const v = known(type)
  inWorkshop(t)
  const lead = vehicle(t.cars[0]!.type)
  // Dwa takie same zespoły można spiąć, ale lokomotywa w środku składu niczego by nie dała
  const coupled = v.id === lead.id && lead.class !== 'lokomotywa' && lead.pull > 0
  if (v.traction && !coupled) refuse('Doczepiać można wagony')
  if (t.layer === 'bus')
    refuse(lead.class === 'ciezarowka' ? 'Do ciężarówki niczego się nie doczepia' : 'Do autobusu niczego się nie doczepia')
  if (t.layer === 'tram' && !coupled) refuse('Do tramwaju doczepia się tylko taki sam wóz')
  const czeka = (t.zamowienia ?? []).filter(z => z.wagon !== undefined).length
  if (t.cars.length - 1 + czeka >= lead.pull) refuse(msg('{pojazd} nie uciągnie więcej', {pojazd: msg(lead.name)}))
  needLevel(p, v)
  needBilet(g, p, 'pojazd', v)
  g.charge(p, v.price, 'pojazdy')
  zamow(g, t, {wagon: type, zaplacone: v.price})
  g.bump(p, 'wagony')
}

/** Zamówienie, które jeszcze czeka, można odwołać za pełną cenę */
export function cancelOrder(g: Game, p: Player, id: number, index: number): undefined {
  const t = ownTrain(g, p, id)
  const z = t.zamowienia?.[index] ?? refuse('To zamówienie już zrealizowane')
  t.zamowienia = t.zamowienia!.filter(one => one !== z)
  if (!t.zamowienia.length) delete t.zamowienia
  zapisz(g, t)
  g.earn(p, z.zaplacone, 'pojazdy')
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
  inWorkshop(t)
  const car = t.cars[index]
  if (!car || index === 0) return refuse('Nie ma takiego wagonu')
  t.cars.splice(index, 1)
  ocal(g, p, t, [car])
  // Kto siedział w odczepionym wagonie, przesiada się, a jak brak miejsc, zostaje na peronie
  let seats = t.cars.reduce((sum, c) => sum + vehicle(c.type).seats, 0)
  t.groups = t.groups.flatMap(group => {
    const count = Math.min(group.count, seats)
    seats -= count
    return count ? [{...group, count}] : []
  })
  changed(g, t)
  g.earn(p, worth(car), 'pojazdy')
}

export function sellTrain(g: Game, p: Player, id: number): undefined {
  const t = ownTrain(g, p, id)
  inWorkshop(t)
  ocal(g, p, t, t.cars)
  scrapTrain(g, t)
  const zwrot = (t.zamowienia ?? []).reduce((sum, z) => sum + z.zaplacone, 0)
  g.earn(p, t.cars.reduce((sum, c) => sum + worth(c), 0) + zwrot, 'pojazdy')
}

/** Pociąg znika z toru, choćby był w biegu, a z listy właściciela, choćby stał w garażu */
export function scrapTrain(g: Game, t: Train): void {
  for (const rider of g.riders(t)) g.stepOff(rider)
  g.world.removeTrain(t)
  releaseTrack(g, t)
  if (t.layer === 'bus') zwolnij(g, t)
  const {x, y} = headTile(t.motion)
  g.motionChanged.delete(t)
  g.trainsChanged.delete(t)
  g.out.chunk(chunkAt(x, y), 'bez-pociagu', t.id)
  // Kto sprzedaje z daleka, ten nie widzi tego kawałka mapy, a pojazd zapamiętany na skraju ekranu zostałby u niego na zawsze
  g.out.player(t.owner, 'bez-pociagu', t.id)
  dajZnacWlascicielowi(g, t)
}

export function upgradeTrain(g: Game, p: Player, id: number, upgrade: Upgrade): undefined {
  const t = ownTrain(g, p, id)
  inWorkshop(t)
  if (!UPGRADES.some(u => u.id === upgrade)) refuse('Nie ma takiego ulepszenia')
  const maja = naCaly(upgrade) ? t.cars.every(c => c.upgrades?.includes(upgrade)) : t.cars[0]!.upgrades?.includes(upgrade)
  if (maja) refuse('To już jest zamontowane')
  if (t.zamowienia?.some(z => z.ulepszenie === upgrade)) refuse('To już jest zamówione')
  const cena = cenaUlepszenia(t.cars, upgrade)
  g.charge(p, cena, 'pojazdy')
  zamow(g, t, {ulepszenie: upgrade, zaplacone: cena})
  g.experience(p, 8, 'tabor')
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

export function nameLine(g: Game, p: Player, id: number, linia: unknown, wszystkie: boolean): undefined {
  wpiszLinie(g, ownLine(g, p, id), linia, wszystkie)
}

export function board(g: Game, p: Player, id: number): undefined {
  const t = g.world.trains.get(id) ?? refuse('Nie ma takiego pojazdu')
  if (p.riding !== null) refuse('Już siedzisz w innym pojeździe')
  if (p.auto !== null) refuse('Najpierw wysiądź z auta')
  if (p.statek !== null) refuse('Najpierw zejdź na ląd')
  stoppedForGood(t)
  if (t.motion.v > 0.6) refuse('Nie wskakuj w biegu')
  if (!tilesUnder(t).some(q => distance(q.x + 0.5, q.y + 0.5, p.x, p.y) <= REACH)) refuse('Za daleko, trzeba podejść bliżej')
  // Drezyna stała obok toru, a na szyny wróci tylko, gdy są puste
  const drezyna = t.layer !== 'bus' && t.owner === p.id && !t.driver
  if (drezyna && !keysUnder(g, t).every(key => g.track.free(key, t))) refuse('Tor pod spodem jest teraz zajęty')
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
  if (!t || t.driver?.kind !== 'gracz' || t.driver.id !== p.id) return refuse('Nie ty prowadzisz')
  stopped(t)
  if (t.layer !== 'bus') turnAround(g, t)
  else if (!zawroc(g, t)) refuse('Tu autobus nie zawróci: na alei robi się to na skrzyżowaniu, a najwygodniej na rondzie')
}

/** Laweta: pociąg, który gdzieś utknął, wraca na wybraną stację bez pasażerów, a z garażu jedzie tam chwilę */
export function recall(g: Game, p: Player, id: number, stationId: number): undefined {
  const t = ownTrain(g, p, id)
  stopped(t)
  const s = berthAt(g, p, stationId)
  needPasuje(vehicle(t.cars[0]!.type), s)
  if (s.layer !== t.layer) refuse(POTRZEBUJE[t.layer])
  if (t.garaz) {
    const cena = garazInfo(t)!.cena
    if (cena) g.charge(p, cena, 'pojazdy')
    return void wyslij(g, t, s) as undefined
  }
  const motion = placeAt(g, s, consistOf(t.cars, t.layer).length, t) ?? refuse(ciasno(s))
  wysadz(g, t)
  t.waitUntil = 0
  relocate(g, t, motion)
}

/** Właściciel sam chowa pojazd: tor jest wolny, a pojazd czeka, aż będzie potrzebny */
export function stash(g: Game, p: Player, id: number): undefined {
  const t = ownTrain(g, p, id)
  if (t.garaz) refuse('Ten pojazd już stoi w garażu')
  stoppedForGood(t)
  if (t.motion.v > 0) refuse('Ten pojazd jedzie. Do garażu odstawisz go, gdy stanie.')
  doGarazu(g, t, 'Stoi tu na twoje życzenie.', false)
}

/** Pojazd z maszynistą musi trochę postać, zanim gospodarz toru go odeśle: na przystanku stoi się przecież chwilę */
const DAJ_POSTAC = 30_000

/** Właściciel toru odsyła obcy pojazd, który na nim stoi */
export function sendAway(g: Game, p: Player, id: number): undefined {
  const t = g.world.trains.get(id) ?? refuse('Nie ma takiego pojazdu')
  if (t.owner === p.id) refuse('To twój pojazd: przestaw go lawetą z jego panelu')
  stoppedForGood(t)
  if (uKogo(g, t) !== p) refuse('Odesłać można tylko pojazd, który stoi na twoim torze')
  if (t.motion.v > 0) refuse('Ten pojazd właśnie jedzie. Odesłać można tylko taki, który stoi.')
  if (t.driver && stoiOd(g, t) < DAJ_POSTAC) refuse('Ten pojazd dopiero stanął. Daj mu pół minuty.')
  const cel = odwiez(g, t, msg('{kto} odsyła go ze swojego toru.', {kto: p.name}))
  const owner = g.world.players.get(t.owner)
  if (!owner) return
  tellLater(
    g,
    owner,
    cel
      ? msg('{kto} odsyła pojazd {pociag} na przystanek {stacja}, bo zagradzał tor.', {kto: p.name, pociag: t.name, stacja: cel.name})
      : msg('{kto} odsyła pojazd {pociag}, bo zagradzał tor. Czeka w garażu, a dowóz jest za darmo.', {kto: p.name, pociag: t.name})
  )
}

/** `widzial` to opłaty za tory, które gracz miał przed oczami; bez nich wyższa od zwykłej zacznie się dopiero po dobie */
export function hire(
  g: Game,
  p: Player,
  id: number,
  stops: readonly number[],
  tryb: Tryb,
  auto: boolean,
  widzial?: ReadonlyMap<number, number>
): undefined {
  needTool(p, 'maszynista')
  const t = naTorze(ownLine(g, p, id))
  const statek = g.world.promy.get(id)
  if (statek) gotowyNaKurs(statek)
  if (t.driver?.kind === 'gracz') refuse(statek ? 'Najpierw zejdź ze steru' : 'Najpierw z niego wysiądź')
  stoppedForGood(t)
  const unique = tryb === 'wahadlo' ? [...new Set(stops)] : stops.filter((s, i) => s !== stops[i - 1])
  if (unique.length < MIN_STOPS || unique.length > MAX_STOPS)
    refuse(msg('Kurs potrzebuje od {a} do {b} przystanków', {a: MIN_STOPS, b: MAX_STOPS}))
  const stations = unique.map(s => g.world.stations.get(s) ?? refuse('Nie ma takiego przystanku'))
  if (statek && stations.some(s => s.layer !== t.layer)) refuse('Ten statek tam nie dopłynie')
  if (!statek) for (const s of stations) needPasuje(vehicle(t.cars[0]!.type), s)
  const next = firstStop(g, t, stations)
  const {fault} = rehearse(g, t, stations, tryb, next)
  if (fault) refuse(fault.text)
  // Zapisanie tego samego kursu niczego nie zmienia, więc nie skraca też doby przed podwyżką
  const tory = widzial && !jezdziTak(t, unique, tryb) ? uzgodnijTory(g, t, stations, tryb, next, widzial) : t.tory
  if (t.driver === null) {
    g.charge(p, cenaMaszynisty(stationOf(g, t)), 'pojazdy')
    zatrudniony(g, p, t)
  }
  if (tory) t.tory = tory
  wKurs(g, t, unique, tryb, next, auto)
}

/** Maszynista siada za sterem; kto za niego płaci, rozstrzyga się wcześniej */
export function zatrudniony(g: Game, p: Player, t: Train): void {
  t.driver = {kind: 'maszynista', name: pick(DRIVERS, g.random)}
  g.bump(p, 'maszynisci')
}

/** Sprawdzony kurs wchodzi w życie i pojazd rusza */
export function wKurs(g: Game, t: Train, stops: number[], tryb: Tryb, next: number, auto: boolean): undefined {
  const statek = g.world.promy.get(t.id)
  // Nowy kurs zaczyna od początku, a nie od przystanku, do którego jechał poprzedni
  zapomnijSzlaki(t)
  kursUlozony(g, t)
  t.stops = []
  zmienKurs(t, stops, tryb, next)
  if (auto) t.auto = true
  else delete t.auto
  nadajLinie(g, t)
  t.throttle = 1
  // Skład towarowy najpierw ładuje to, co leży przy peronie, na którym stoi, zamiast ruszać na pusto
  t.waitUntil = towarowy(t) && t.motion.v === 0 ? g.time + 1200 : 0
  if (t.perony) t.perony = Object.fromEntries(Object.entries(t.perony).filter(([id]) => t.stops.includes(Number(id))))
  if (t.postoje) t.postoje = Object.fromEntries(Object.entries(t.postoje).filter(([id]) => t.stops.includes(Number(id))))
  g.track.trip(t).powod = null
  if (statek) {
    if (!ruchOf(g).kursy.has(statek.id)) obejmij(g, statek)
    g.world.touch('statek', statek)
    return showStatek(g, statek) as undefined
  }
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

export interface Wzor {
  /** Pojazd, od którego wzięto kurs */
  od: number
  /** Czy bierze też jego numer linii */
  numer: boolean
}

/** Kurs wzięty od innego pojazdu */
export function hireLike(
  g: Game,
  p: Player,
  id: number,
  stops: readonly number[],
  tryb: Tryb,
  auto: boolean,
  {od, numer}: Wzor,
  widzial?: ReadonlyMap<number, number>
): undefined {
  const [t, from] = [ownLine(g, p, id), ownLine(g, p, od)]
  const dawny = t.linia
  hire(g, p, id, stops, tryb, auto, widzial)
  if (numer) numerJak(g, t, from)
  else numerOsobny(g, t, dawny)
}

/** Najlepszy kurs dla tego pojazdu; null = trzeba zapytać jeszcze raz */
export const arrange = (g: Game, p: Player, id: number): Ulozony | null => ulozKurs(g, naTorze(ownLine(g, p, id)))

/** Ten sam kurs dla innych pojazdów. Komu się nie da, ten zostaje przy swoim, a gracz widzi dlaczego. */
export function copyCourse(g: Game, p: Player, id: number, to: readonly number[], numer: boolean): Kopie {
  const from = ownLine(g, p, id)
  if (from.stops.length < MIN_STOPS) refuse('Ten pojazd nie ma jeszcze kursu')
  const out: Kopie = {ile: 0, nie: []}
  for (const one of new Set(to)) {
    if (one === id) continue
    const t = ownLine(g, p, one)
    try {
      hireLike(g, p, one, from.stops, from.tryb ?? 'petla', from.auto === true, {od: id, numer})
      out.ile++
    } catch (error) {
      if (!(error instanceof Refusal)) throw error
      out.nie.push({name: t.name, text: error.reason})
    }
  }
  return out
}

/** Pełny opis pojazdu, choćby był daleko poza okolicą. Cudzy też, bo powód postoju do niego odsyła, ale nie z garażu. */
export function describeTrain(g: Game, p: Player, id: number): OwnTrain {
  const t = g.world.trains.get(id) ?? ownLine(g, p, id)
  const {x, y} = g.trainSpot(t)
  const s = t.garaz ? null : stationOf(g, t)
  return {info: g.trainInfo(t), x, y, station: t.motion.v ? null : (s?.id ?? null), najem: cenaMaszynisty(s)}
}

export const reach = (g: Game, p: Player, id: number, stops: readonly number[], tryb: Tryb, name: unknown): Reach =>
  reachOf(
    g,
    naTorze(ownLine(g, p, id)),
    stops.flatMap(s => g.world.stations.get(s) ?? []),
    tryb,
    typeof name === 'string' ? fold(name.slice(0, 40)) : ''
  )

/** Tyle milisekund na jedno pytanie mapy o drogi; kto się nie zmieścił, dojdzie przy następnym */
const NA_TRASY = 6
/** Którędy jeżdżą te pojazdy, na mapę świata */
export function routes(g: Game, p: Player, ids: readonly number[]): {id: number; trasy: Szkic[]}[] {
  const until = performance.now() + NA_TRASY
  const out: {id: number; trasy: Szkic[]}[] = []
  for (const id of ids) {
    if (out.length && performance.now() > until) break
    // Mapa pyta o listę sprzed chwili, więc któregoś może już nie być
    const t = g.world.trains.get(id) ?? g.world.promy.get(id)?.kurs
    if (t?.owner !== p.id) continue
    const trasy = szkicKursu(
      g,
      t,
      t.stops.flatMap(s => g.world.stations.get(s) ?? []),
      t.tryb ?? 'petla',
      until
    )
    if (trasy) out.push({id, trasy})
  }
  return out
}

/** Kapitan z tym statkiem popłynie tylko wtedy, gdy naprawdę ma czym i kogo wozić */
function gotowyNaKurs(s: Statek): void {
  if (s.lent) refuse('Pożyczone. Kapitan patrzy.')
  if (s.sunk !== undefined) refuse('Leży na dnie. Najpierw naprawa.')
  if (s.hauled) refuse('Jest w drodze na lawecie')
  if (s.helm !== null) refuse('Najpierw zejdź ze steru')
  if (s.guests) refuse('Na pokładzie są jeszcze turyści. Najpierw ich wysadź.')
  if (s.cargo) refuse('Najpierw sprzedaj towar z ładowni')
}

export function fire(g: Game, p: Player, id: number): undefined {
  const t = ownLine(g, p, id)
  if (t.driver?.kind !== 'maszynista') refuse('Tu nikt nie pracuje')
  t.driver = null
  t.stops = []
  t.next = 0
  delete t.tryb
  delete t.wstecz
  delete t.auto
  nadajLinie(g, t)
  t.route = []
  g.track.trip(t).powod = null
  t.throttle = -1
  const statek = g.world.promy.get(id)
  if (statek) {
    zejdzZeSteru(g, statek)
    g.world.touch('statek', statek)
    return showStatek(g, statek) as undefined
  }
  if (t.layer === 'bus' && !t.garaz) odstaw(g, t)
  changed(g, t)
}

/** Co się dzieje ze statkiem, którego nie prowadzi kapitan. Kurs tego nie wie: pamięta chwilę, w której kapitan zszedł. */
const bezKapitana = (g: Game, s: Statek): Pick<TrainSummary, 'status' | 'wrak' | 'laweta'> => ({
  status: s.helm !== null && s.v ? 'jazda' : przyPrzystani(g, s) ? 'stacja' : 'postoj',
  ...(s.sunk !== undefined && {wrak: true}),
  ...(s.hauled && {laweta: s.hauled.until})
})

function naWodzie(g: Game, t: Train): Partial<TrainSummary> {
  const s = g.world.promy.get(t.id)!
  return {
    statek: s.id,
    kolor: s.color,
    ...(!ruchOf(g).kursy.has(s.id) && bezKapitana(g, s))
  }
}

/** Kurs powstaje dopiero z pierwszym kapitanem, a właściciel szuka na liście każdego swojego statku */
const bezKursu = (g: Game, s: Statek): TrainSummary => ({
  id: s.id,
  name: s.name,
  type: jakoPojazd(s.type),
  layer: 'woda',
  cars: 1,
  driver: null,
  earned: 0,
  x: s.x,
  y: s.y,
  people: 0,
  seats: 0,
  stops: [],
  next: 0,
  siec: 0,
  najem: cenaMaszynisty(przyPrzystani(g, s)),
  statek: s.id,
  kolor: s.color,
  ...bezKapitana(g, s)
})

export function listTrains(g: Game, p: Player, zeStatkami = false): TrainSummary[] {
  const out: TrainSummary[] = []
  for (const t of [...g.world.pojazdy(), ...g.world.garaz.values()]) {
    if (t.owner !== p.id) continue
    const garaz = garazInfo(t)
    const spot = g.trainSpot(t)
    const cargo = cargoOf(t.cars)
    const head = headTile(t.motion)
    const {powod, powodOd} = g.track.trip(t)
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
      ...(cargo.room && {
        cargo: {
          ...cargo,
          towary: [...new Set(t.cars.flatMap(c => ladunki(c).map(l => l.goods)))],
          ...(!wziacWszystko(t.cars) && {tylko: [...new Set(t.cars.flatMap(c => vehicle(c.type).wozi ?? []))]})
        }
      }),
      stops: t.stops,
      next: t.next,
      ...(t.tryb && {tryb: t.tryb}),
      ...(t.wstecz && {wstecz: t.wstecz}),
      ...(t.auto && {auto: t.auto}),
      ...(t.linia !== undefined && {linia: t.linia}),
      ...(powod && {powod, stoi: powodOd}),
      ...(garaz && {garaz}),
      ...(t.zamowienia && {zamowien: t.zamowienia.length}),
      siec: t.layer === 'woda' ? siecWodna(g, t) : g.network.component(t.layer, head.x, head.y, headingAt(t.motion, t.motion.seg)),
      ...(t.layer === 'woda' && naWodzie(g, t)),
      najem: cenaMaszynisty(garaz ? null : stationOf(g, t))
    })
  }
  if (zeStatkami) for (const s of armadaOf(g).owned.get(p.id) ?? []) if (!s.kurs && !s.lent) out.push(bezKursu(g, s))
  return out
}
