import {type AutoType, autoType, type Fuel} from '../../shared/catalog/auta.ts'
import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {chunkAt, distance, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {theftBan} from '../../shared/skutki-budynkow.ts'
import {
  CAN_FILLS,
  carsAt,
  DOOR,
  farFrom,
  fuelAt,
  FUELS,
  HOSE,
  marketDay,
  PICK_MS,
  plateOf,
  resale,
  RUN_OVER,
  STOLEN_MS,
  THEFT_PAUSE_MS,
  towPrice,
  TRADE_REACH,
  tradeIn
} from '../../shared/jazda.ts'
import {garageLimit, levelForMore} from '../../shared/limity.ts'
import type {AutoInfo} from '../../shared/protocol.ts'
import {type Game, refuse} from '../game.ts'
import {bringBack, crewOf, dropAuto, finish, fleetOf, getIn, getOut, own, parkingNear, placeAuto, showAuto} from '../sim/auta.ts'
import {kulig} from '../sim/kulig.ts'
import {kolejka, odlacz, odlaczZWiescia, podlacz, rozlicz, zajeta} from '../sim/ladowanie.ts'
import {czemuSucho} from '../sim/paliwo.ts'
import {accuse} from '../sim/policja.ts'
import {around} from '../sim/skutki.ts'
import {zejdz} from '../sim/statki.ts'
import {posprzataj, wylej} from '../sim/szambo.ts'
import {homeOf} from '../sim/wypadki.ts'
import type {Auto, Building, Player} from '../types.ts'
import {atSalon, settle} from './salony.ts'
import {poprosOPostoj, wsiadl, wsiadzDoTaxi} from './taksowka.ts'
import {type Doer, int, needBilet, needGotowy, needLevel, text} from './wejscie.ts'

const autoOf = (g: Game, id: number): Auto => g.world.autos.get(id) ?? refuse('Nie ma takiego auta')
const mine = (g: Game, p: Player, id: number): Auto => {
  const a = autoOf(g, id)
  return a.owner === p.id ? a : refuse('To nie twoje auto')
}
const needDoor = (p: Player, a: Auto): void => {
  if (distance(p.x, p.y, a.x, a.y) > DOOR + 0.5) refuse('Podejdź do auta')
}

const needNiePlonie = (a: Auto): void => {
  if (a.plonie) refuse('Najpierw musi przestać się palić')
}

/** Własne auta z całego świata, także te, którymi ktoś właśnie odjeżdża */
export const listAutos = (g: Game, p: Player): AutoInfo[] => [...(fleetOf(g).owned.get(p.id) ?? [])].map(a => g.autoInfo(a))

/** Własne auto, które można komuś oddać: nikt obcy nim nie jedzie, a policja go nie szuka */
export function needSellable(g: Game, p: Player, id: number): Auto {
  const a = mine(g, p, id)
  if (a.stolen) refuse('Najpierw musi wrócić od złodzieja')
  needNiePlonie(a)
  if (a.szkoda) refuse('Najpierw je napraw. Nikt nie kupi auta w takim stanie.')
  if (a.driver && p.auto !== a.id) refuse('Ktoś nim właśnie jedzie')
  if (p.wanted) refuse('Najpierw załatw sprawę z policją')
  return a
}

function buy(g: Game, p: Player, shop: number, id: string, color: string, trade: number | null): number {
  const {b, type: salon} = atSalon(g, p, shop)
  const type = carsAt(b.type, marketDay(b.id, g.time)).find(a => a.id === id) ?? refuse('Tego tu nie sprzedają')
  needLevel(p, type)
  needBilet(g, p, 'auto', type)
  const old = trade === null ? null : needSellable(g, p, trade)
  if (old && farFrom(salon, b, old.x, old.y) > TRADE_REACH) refuse('Stare auto musi stać przy salonie')
  const f = fleetOf(g)
  const ma = f.owned.get(p.id)?.size ?? 0
  const poziom = levelForMore(garageLimit, p.level, ma - (old ? 1 : 0))
  if (poziom) refuse(msg('Masz już {n} {n|auto|auta|aut}. Sprzedaj któreś albo wbij {poziom}. poziom.', {n: ma, poziom}))
  const spot = parkingNear(g, p.x, p.y, type.id, old) ?? refuse('Nie ma gdzie postawić auta')
  settle(g, p, b, type.price, old ? tradeIn(autoType(old.type)) : 0)
  if (old) dropAuto(g, old)
  const auto: Auto = {
    id: g.world.newId(),
    type: type.id,
    color: type.colors.includes(color) ? color : type.colors[0]!,
    plate: '',
    owner: p.id,
    ...spot,
    v: 0,
    fuel: fuelAt(b.type),
    driver: null,
    siren: false
  }
  auto.plate = plateOf(auto.id)
  g.world.addAuto(auto)
  own(f, auto)
  showAuto(g, auto)
  g.bump(p, 'auta')
  g.experience(p, 10 + Math.round(Math.sqrt(type.price)), 'tabor')
  return auto.id
}

function board(g: Game, p: Player, id: number): void {
  const a = autoOf(g, id)
  // Na promie do auta wraca się prosto z pokładu
  const zPokladu = p.na !== undefined && a.prom !== undefined && a.prom.statek === p.statek
  if (p.riding !== null || p.auto !== null || (p.statek !== null && !zPokladu)) refuse('Najpierw trzeba wysiąść')
  if (g.casts.has(p.id)) refuse('Najpierw zwiń wędkę')
  needDoor(p, a)
  needNiePlonie(a)
  const type = autoType(a.type)
  if (a.driver?.kind === 'taksowkarz') {
    wsiadzDoTaxi(g, p, a)
    getIn(g, p, a)
    return wsiadl(g, a, p)
  }
  if (a.driver) {
    const boss = a.driver.kind === 'gracz' ? g.world.players.get(a.driver.id) : undefined
    if (!boss) return refuse('Podwózki tu nie będzie')
    if (a.owner !== p.id && !boss.friends.includes(p.id)) refuse(msg('{kto} wozi tylko znajomych. Najpierw się dodajcie.', {kto: boss.name}))
    if (Math.abs(a.v) > 1) refuse('Nie wskakuj w biegu')
    if (crewOf(g, a).size >= type.seats) refuse('Komplet. Bagażnik się nie liczy.')
  } else if (a.owner !== p.id) refuse(msg('To auto ma właściciela: {kto}', {kto: g.nameOf(a.owner)}))
  // Właściciel znalazł swoje, zanim zrobiła to policja
  else if (a.stolen) {
    delete a.stolen
    a.alarm = false
    fleetOf(g).stolen.delete(a)
  }
  if (zPokladu) zejdz(g, p)
  getIn(g, p, a)
}

/** Elektryk przy ładowarce: podłącza albo odłącza, z fotela kierowcy albo stojąc obok */
function kabel(g: Game, p: Player, b: Building, id: number | null): void {
  const a = id === null ? g.world.autos.get(p.auto ?? -1) : autoOf(g, id)
  if (!a || (p.auto === null ? a.driver : a.driver?.kind !== 'gracz' || a.driver.id !== p.id)) return refuse('Podjedź autem')
  if (p.auto === null) needDoor(p, a)
  if (a.lad?.stand !== b.id) {
    needPaliwo(a, 'prad')
    podlacz(g, p, a, b)
    return
  }
  if (a.owner !== p.id) refuse('Kabel odłączy tylko właściciel auta')
  odlaczZWiescia(g, a)
  showAuto(g, a)
}

const needPaliwo = (a: Auto, fuel: Fuel): void => {
  const car = autoType(a.type)
  if (car.fuel !== fuel)
    refuse(msg('{auto} tego nie pije. Szukaj: {paliwo}.', {auto: msg(car.name), paliwo: msg(FUELS[car.fuel].name.toLowerCase())}))
}

function fill(g: Game, p: Player, stand: number, id: number | null): void {
  const f = fleetOf(g)
  const old = f.pumps.get(p.id)
  if (old) {
    f.pumps.delete(p.id)
    showAuto(g, old.auto)
    finish(g, p, old)
    return
  }
  const b: Building = g.world.buildings.get(stand) ?? refuse('Nie ma takiego stanowiska')
  needGotowy(b)
  const type = buildingType(b.type)
  if (!type.fuel) return refuse('Tu się nie tankuje')
  if (czynny(b).fuel === 'prad') return kabel(g, p, b, id)
  const a = p.auto === null ? undefined : g.world.autos.get(p.auto)
  if (!a || a.driver?.kind !== 'gracz' || a.driver.id !== p.id) return refuse('Podjedź autem')
  needPaliwo(a, type.fuel)
  if (farFrom(type, b, a.x, a.y) > HOSE) refuse('Wąż nie sięga, podjedź bliżej')
  if (Math.abs(a.v) > 0.3) refuse('Najpierw stań')
  if (a.fuel > 0.99) refuse('Pełno. Więcej się nie zmieści.')
  const sucho = czemuSucho(g, b, a.fuel)
  if (sucho) refuse(sucho)
  f.pumps.set(p.id, {auto: a, stand: b, owed: 0, share: 0, paid: 0})
  showAuto(g, a)
}

/** Kanister, powerbank albo butla: dolewa z ręki tam, gdzie auto stanęło */
function pour(g: Game, p: Player, item: string): void {
  if (!p.items[item]) refuse(msg('Nie masz: {co}', {co: msg(ITEMS.get(item)?.name ?? item)}))
  const fits = (a: Auto): boolean => FUELS[autoType(a.type).fuel].can === item
  let a = p.auto === null ? undefined : g.world.autos.get(p.auto)
  if (!a) {
    let best = Infinity
    for (const id of g.world.autoGrid.near(p.x, p.y, DOOR + 0.5)) {
      const one = g.world.autos.get(id)!
      const far = distance(one.x, one.y, p.x, p.y)
      if (!one.owner || !fits(one) || far > DOOR + 0.5) continue
      // Na parkingu swoje ma pierwszeństwo, bo kanistra szkoda na bak sąsiada
      const rank = far + (one.owner === p.id ? 0 : 9)
      if (rank >= best) continue
      best = rank
      a = one
    }
  }
  if (!a) return refuse('Nie ma tu auta, do którego to pasuje')
  if (!fits(a)) refuse('To paliwo do innego auta')
  // Prąd z kabla dolicza się co sekundę, więc najpierw to, co już wpłynęło
  rozlicz(g, a)
  if (a.fuel > 0.99) refuse('Bak już pełny')
  p.items[item]!--
  if (!p.items[item]) delete p.items[item]
  a.fuel = Math.min(1, a.fuel + CAN_FILLS)
  g.tell(p, {items: p.items})
  g.world.touch('gracz', p)
  g.world.touch('auto', a)
  showAuto(g, a)
}

/**
 * Przechodnie z tła istnieją tylko na ekranach, ale na każdym stoją tam, gdzie każe zegar. Którego trafiło auto, wie ekran
 * kierowcy, a sąsiedzi i policja dowiadują się stąd.
 */
function potracil(g: Game, p: Player, dom: unknown, x: number, y: number): void {
  const a = g.world.autos.get(p.auto ?? -1)
  const w = a && fleetOf(g).wheels.get(a.id)
  const adres = Array.isArray(dom) ? dom.slice(0, 3).map(int) : []
  if (!a || w?.player !== p || adres.length < 3 || !(distance(a.x, a.y, x, y) < 2.5)) return
  const v = Math.max(w.pace, Math.abs(a.v))
  if (v < RUN_OVER * 0.7 || !g.ready(p, 'przechodzien', 100)) return
  const angle = a.v < 0 ? a.angle + Math.PI : a.angle
  g.out.chunk(chunkAt(x, y), 'efekt', {t: 'potracony', dom: adres as [number, number, number], x, y, angle, v, player: p.id})
  accuse(g, p, 'potracenie')
}

/** Dokąd laweta odstawi auto: bez paliwa na stanowisko, a inaczej pod dom */
function towTo(g: Game, a: Auto, type: AutoType): {x: number; y: number} {
  const owner = g.world.players.get(a.owner)!
  if (a.fuel > 0.08) return homeOf(g, owner)
  let best: Building | null = null
  let near = 500
  for (const b of g.world.buildings.values()) {
    if (czynny(b).fuel !== type.fuel || (type.fuel === 'prad' && zajeta(g, b)) || czemuSucho(g, b, a.fuel)) continue
    const far = distance(a.x, a.y, b.x, b.y)
    if (far >= near) continue
    near = far
    best = b
  }
  return best ?? homeOf(g, owner)
}

function tow(g: Game, p: Player, id: number): void {
  const a = mine(g, p, id)
  if (p.wanted) refuse('Lawety nie obsługują pościgów')
  if (a.stolen) refuse('Auto jest skradzione. Samo wróci.')
  needNiePlonie(a)
  if (a.driver && p.auto !== a.id) refuse('Ktoś nim właśnie jedzie')
  if (!g.ready(p, 'laweta', 5000)) refuse('Laweta dopiero zawraca')
  haul(g, a, towTo(g, a, autoType(a.type)), () => g.charge(p, towPrice(autoType(a.type)), 'pojazdy'))
}

/** Stawia auto przy krawężniku najbliżej celu, razem z tymi, którzy w nim siedzą */
export function haul(g: Game, a: Auto, to: Point, pay: () => void): void {
  const spot = parkingNear(g, to.x, to.y, a.type, a) ?? refuse('Nie ma gdzie odstawić auta')
  pay()
  odlaczZWiescia(g, a)
  const crew = [...crewOf(g, a)]
  for (const q of crew) getOut(g, q)
  a.angle = spot.angle
  // Laweciarz ma zawsze trochę w bańce, inaczej auto z pustym bakiem utknęłoby pod domem
  a.fuel = Math.max(a.fuel, 0.1)
  placeAuto(g, a, spot.x, spot.y)
  fleetOf(g).street.delete(a.id)
  g.world.touch('auto', a)
  showAuto(g, a)
  for (const q of crew) {
    g.teleport(q, a.x, a.y)
    getIn(g, q, a)
  }
}

/** Czy ktoś siedzi w środku, za kierownicą albo obok */
const taken = (g: Game, a: Auto): boolean => a.driver !== null || crewOf(g, a).size > 0

function steal(g: Game, p: Player, id: number): void {
  const a = autoOf(g, id)
  if (p.riding !== null || p.auto !== null || p.statek !== null) refuse('Najpierw trzeba wysiąść')
  if (a.owner === p.id) refuse('Własnego auta nie da się ukraść. Prawnie.')
  if (!a.owner || taken(g, a)) refuse('Ktoś w nim siedzi')
  needNiePlonie(a)
  needDoor(p, a)
  if (p.wanted) refuse('Jedno przestępstwo naraz')
  const ban = theftBan(a.x, a.y, around(g, 'ochrona', a.x, a.y))
  if (ban) refuse(ban)
  if (a.stolen) refuse('To auto jest już kradzione')
  const f = fleetOf(g)
  for (const one of f.owned.get(a.owner) ?? [])
    if (one.stolen || (one.robbed ?? 0) + THEFT_PAUSE_MS > g.time) refuse('Tę osobę dopiero co okradziono. Miej serce.')
  if (!g.ready(p, 'wytrych', 3 * 60_000)) refuse('Wytrych jeszcze gorący')
  f.picks.set(p.id, {auto: a, until: g.time + PICK_MS})
  a.alarm = true
  showAuto(g, a)
  const owner = g.world.players.get(a.owner)
  if (owner) g.toast(owner, msg('Alarm! Ktoś grzebie przy twoim aucie: {auto}', {auto: msg(autoType(a.type).name)}), 'zle')
}

/** Co kilka taktów: wytrych puszcza albo złodziej się rozmyślił */
export function stepPicks(g: Game): void {
  const f = fleetOf(g)
  for (const [id, {auto: a, until}] of f.picks) {
    const p = g.sessions.get(id)?.player
    const off =
      !p ||
      p.auto !== null ||
      p.riding !== null ||
      p.statek !== null ||
      taken(g, a) ||
      !g.world.autos.has(a.id) ||
      distance(p.x, p.y, a.x, a.y) > DOOR + 0.8
    if (!off && until > g.time) continue
    f.picks.delete(id)
    if (off) {
      a.alarm = false
      showAuto(g, a)
      continue
    }
    // Złodziej wyrywa kabel, a rachunek zamyka się na tym, co już wpłynęło
    odlacz(g, a)
    a.stolen = {by: id, at: g.time, x: a.x, y: a.y, angle: a.angle, fuel: a.fuel}
    a.robbed = g.time
    // Ukraść auto bez benzyny to też kara, ale nudna
    a.fuel = Math.max(a.fuel, 0.1)
    f.stolen.add(a)
    getIn(g, p, a)
    const owner = g.world.players.get(a.owner)
    if (owner) g.toast(owner, msg('Skradzione: {auto}. Policja już jedzie.', {auto: msg(autoType(a.type).name)}), 'zle')
    accuse(g, p, 'kradziez')
  }
  // Alarm wyje jeszcze chwilę po odjeździe, a potem siada mu bateria
  for (const a of f.stolen) {
    if (!a.alarm || a.stolen!.at + 8000 > g.time) continue
    a.alarm = false
    g.autosChanged.add(a)
  }
}

function sell(g: Game, p: Player, id: number): void {
  const a = needSellable(g, p, id)
  const price = resale(autoType(a.type))
  dropAuto(g, a)
  g.earn(p, price, 'pojazdy')
  g.toast(p, msg('Sprzedane: {auto}, {cena:zl}', {auto: msg(autoType(a.type).name), cena: price}), 'dobrze')
}

/** Kupno, wsiadanie, tankowanie, laweta i kradzież aut */
export const doAutos: Doer = (g, p, a) => {
  switch (a.t) {
    case 'kup-auto':
      return {ok: true, id: buy(g, p, int(a.shop), text(a.type), text(a.color), a.trade === undefined ? null : int(a.trade))}
    case 'wsiadz-auto':
      board(g, p, int(a.auto))
      return {ok: true}
    case 'wysiadz-auto': {
      const auto = g.world.autos.get(p.auto ?? -1) ?? refuse('Nie siedzisz w aucie')
      if (poprosOPostoj(g, p, auto)) return {ok: true}
      if (Math.abs(auto.v) > 1.2) refuse('Najpierw stań')
      getOut(g, p)
      return {ok: true}
    }
    case 'sprzedaj-auto':
      sell(g, p, int(a.auto))
      return {ok: true}
    case 'tankuj':
      fill(g, p, int(a.stand), a.auto === undefined ? null : int(a.auto))
      return {ok: true}
    case 'kolejka': {
      const b = g.world.buildings.get(int(a.stand)) ?? refuse('Nie ma takiego stanowiska')
      const auto = mine(g, p, int(a.auto))
      if (a.stan === true) {
        needGotowy(b)
        if (czynny(b).fuel !== 'prad') refuse('Tu się nie tankuje')
        needPaliwo(auto, 'prad')
      }
      kolejka(g, p, auto, b, a.stan === true)
      return {ok: true}
    }
    case 'potracilem':
      potracil(g, p, a.dom, a.x, a.y)
      return {ok: true}
    case 'laweta':
      tow(g, p, int(a.auto))
      return {ok: true}
    case 'ukradnij':
      steal(g, p, int(a.auto))
      return {ok: true}
    case 'wylej-szambo':
      wylej(g, p, int(a.dom))
      return {ok: true}
    case 'sprzataj-szambo':
      posprzataj(g, p, int(a.dom))
      return {ok: true}
    case 'kulig':
      kulig(g, p)
      return {ok: true}
    case 'auta':
      return {ok: true, autos: listAutos(g, p)}
    case 'uzyj':
      // Resztę rzeczy z plecaka znają sklepy
      if (!Object.values(FUELS).some(f => f.can === a.item)) return undefined
      pour(g, p, a.item)
      return {ok: true}
    default:
      return undefined
  }
}

/** Kto wychodzi z gry w aucie, ten z niego wysiada; złodziejowi auto odbierają od razu */
export function leaveAuto(g: Game, p: Player): void {
  const a = g.world.autos.get(p.auto ?? -1)
  if (a?.stolen?.by === p.id && a.stolen.at + STOLEN_MS > g.time) bringBack(g, a)
  else getOut(g, p)
  g.out.chunk(chunkAt(p.x, p.y), 'gracze', [g.playerInfo(p)])
}
