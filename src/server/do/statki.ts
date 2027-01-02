import {gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {SHOP_RANGE} from '../../shared/balance.ts'
import {liniowy, NA_PRZYSTANI, statekType, type StatekType, statkiIn} from '../../shared/catalog/statki.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {cleanName} from '../../shared/characters.ts'
import {chunkAt, clamp, distance} from '../../shared/geo.ts'
import {localPrice, REGION_GOODS} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {CAN_FILLS, farFrom, FUELS, marginFor} from '../../shared/jazda.ts'
import {garageLimit, levelForMore} from '../../shared/limity.ts'
import type {PortDetails, PortStop} from '../../shared/protocol.ts'
import {
  armed,
  farFromHull,
  gangwayOf,
  goryNear,
  guestRoom,
  haulMs,
  haulPrice,
  gdziePlywa,
  iceAt,
  isPort,
  isYard,
  NAME_LENGTH,
  PORT_CUT,
  reefAt,
  repairOf,
  resaleOf,
  SALVO_MS,
  SALVO_REACH,
  SHORT_TRIP,
  SINK_MS,
  tripFare,
  unsinkable
} from '../../shared/zegluga.ts'
import {isWater} from '../../shared/worldgen.ts'
import {cenaPojazdu} from '../../shared/zajezdnie.ts'
import {type Game, refuse} from '../game.ts'
import {brakTowarow} from '../sim/budowy.ts'
import {razemMa, zuzyj} from '../sim/magazyny.ts'
import {czemuSucho} from '../sim/paliwo.ts'
import {odplywaj} from '../sim/odplyw.ts'
import {naZiemie, oddajAuta} from '../sim/poklad.ts'
import {jakoPrzystan, kursStatku} from '../sim/promy.ts'
import {dziobem, miejsceDla, ruchOf} from '../sim/ruchwodny.ts'
import {biomeAt, quoteAt, sellAt} from '../sim/rynek.ts'
import {
  afloat,
  armadaOf,
  berthAt,
  berthBy,
  crewOn,
  docked,
  dropStatek,
  getOff,
  getOn,
  hasWater,
  makeRoom,
  ownStatek,
  paceOf,
  placeStatek,
  pool,
  railLink,
  showStatek,
  stopPump
} from '../sim/statki.ts'
import {driveRoute} from '../sim/trasa.ts'
import type {Building, Player, Station, Statek} from '../types.ts'
import {amount, type Doer, int, needBilet, needGotowy, needLevel, text} from './wejscie.ts'

const statekOf = (g: Game, id: number): Statek => g.world.statki.get(id) ?? refuse('Nie ma takiego statku')
const mine = (g: Game, p: Player, id: number): Statek => {
  const s = statekOf(g, id)
  if (s.lent) refuse('Pożyczone. Kapitan patrzy.')
  return s.owner === p.id ? s : refuse('To nie twój statek')
}
/** Kto ma kurs i pasażerów, tego nie sprzedaje się spod nóg kapitana */
const bezKapitana = (g: Game, s: Statek): void => {
  if (armadaOf(g).zKapitanem.has(s.id)) refuse('Tym statkiem płynie kapitan. Najpierw go zwolnij.')
}
const buildingOf = (g: Game, id: number): Building => g.world.buildings.get(id) ?? refuse('Tego budynku już nie ma')
/** Statek, który ta osoba właśnie prowadzi */
const helmOf = (g: Game, p: Player): Statek => {
  const s = g.world.statki.get(p.statek ?? -1)
  return s?.helm === p.id ? s : refuse('Najpierw stań za sterem')
}

// --- Stocznia ---

function yardOf(g: Game, p: Player, id: number): Building {
  const b = buildingOf(g, id)
  if (!isYard(b.type)) refuse('Tu nie budują statków')
  if (farFrom(buildingType(b.type), b, p.x, p.y) > 5) refuse('Podejdź do stoczni')
  needGotowy(b)
  return b
}

const nieMaGdzie = (type: StatekType): never =>
  refuse(msg('Nie ma go gdzie zwodować: za płytko albo za ciasno. Gdzie popłynie: {woda}.', {woda: gdziePlywa(type)}))

const launch = (g: Game, b: Building, type: StatekType, me: Statek | null = null): {x: number; y: number; angle: number} =>
  berthAt(g, b, type, me) ?? nieMaGdzie(type)

/** Materiały na statek: spod ręki i z własnych magazynów, tak samo jak na dom */
function useMaterials(g: Game, p: Player, type: StatekType): () => void {
  const need = Object.entries(type.materials ?? {}) as [Goods, number][]
  const brak = need.map(([goods, trzeba]) => ({goods, trzeba, ma: Math.floor(razemMa(g, p, goods))})).filter(b => b.ma < b.trzeba)
  if (brak.length) brakTowarow(brak)
  return () => {
    for (const [goods, n] of need) zuzyj(g, p, goods, n, p)
    if (need.length) g.tell(p, {depot: p.depot})
  }
}

/** Przystań, na którą przywiozą statek; wody i pomosty są dla wszystkich, tak jak przystanki przy ulicy */
function pierOf(g: Game, p: Player, id: number): Station {
  const s = g.world.stations.get(id)
  if (s?.layer !== 'woda') return refuse('Tej przystani już nie ma')
  return distance(p.x, p.y, s.x + 0.5, s.y + 0.5) > SHOP_RANGE ? refuse('Podejdź do przystani') : s
}

const naPrzystani = (g: Game, s: Station, type: StatekType): {x: number; y: number; angle: number} =>
  berthBy(g, s, type, miejsceDla(ruchOf(g).view, type, jakoPrzystan(s), dziobem(type))) ?? nieMaGdzie(type)

/** `shop` to stocznia, a `station` przystań: tam dopłaca się za dowóz */
function buy(g: Game, p: Player, shop: number | undefined, station: number, id: string, color: string, name: string): number {
  const b = shop === undefined ? null : yardOf(g, p, shop)
  const przystan = b ? null : pierOf(g, p, station)
  const type = (b ? statkiIn(b.type) : NA_PRZYSTANI).find(t => t.id === id) ?? refuse('Tego tu nie budują')
  needLevel(p, type)
  needBilet(g, p, 'statek', type)
  const a = armadaOf(g)
  const ma = [...(a.owned.get(p.id) ?? [])].filter(s => !s.lent).length
  const poziom = levelForMore(garageLimit, p.level, ma)
  if (poziom) refuse(msg('Masz już {n} {n|statek|statki|statków}. Sprzedaj któryś albo wbij {poziom}. poziom.', {n: ma, poziom}))
  const use = useMaterials(g, p, type)
  const spot = b ? launch(g, b, type) : naPrzystani(g, przystan!, type)
  const margin = b ? marginFor(b, p.id) : 0
  g.charge(p, b ? type.price * (1 + margin) : cenaPojazdu({class: 'statek', price: type.price}, false), 'pojazdy')
  use()
  const seller = margin ? g.world.players.get(b!.owner!) : undefined
  if (seller) g.earn(seller, type.price * margin, 'sklepy')
  makeRoom(g, type, spot)
  const s: Statek = {
    id: g.world.newId(),
    type: type.id,
    name: cleanName(name, type.name, NAME_LENGTH),
    color: type.colors.includes(color) ? color : type.colors[0]!,
    owner: p.id,
    ...spot,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(s)
  ownStatek(a, s)
  showStatek(g, s)
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'chlup', x: s.x, y: s.y})
  g.bump(p, 'statki')
  g.experience(p, 10 + Math.round(Math.sqrt(type.price)), 'tabor')
  return s.id
}

function sell(g: Game, p: Player, id: number): void {
  const s = mine(g, p, id)
  if (s.hauled) refuse('Jest w drodze na lawecie')
  if (s.sunk !== undefined) refuse('Kupca na wrak nie ma. Najpierw naprawa.')
  if (s.helm !== null && s.helm !== p.id) refuse('Ktoś nim właśnie płynie')
  bezKapitana(g, s)
  if (s.cargo) refuse('Najpierw sprzedaj towar z ładowni')
  const price = resaleOf(statekType(s.type))
  const {name} = s
  dropStatek(g, s)
  g.earn(p, price, 'pojazdy')
  g.toast(p, msg('Sprzedane: {statek}, {cena:zl}', {statek: name, cena: price}), 'dobrze')
}

function repair(g: Game, p: Player, id: number, shop: number): void {
  const s = mine(g, p, id)
  if (s.sunk === undefined) return refuse('Ten statek jest cały')
  if (s.sunk + SINK_MS > g.time) refuse('Orkiestra jeszcze gra')
  const b = yardOf(g, p, shop)
  const type = statekType(s.type)
  const spot = launch(g, b, type, s)
  g.charge(p, repairOf(type), 'pojazdy')
  makeRoom(g, type, spot, s)
  delete s.sunk
  s.left = [spot.x, spot.y]
  s.angle = spot.angle
  s.fuel = Math.max(s.fuel, 0.4)
  placeStatek(g, s, spot.x, spot.y)
  g.world.touch('statek', s)
  showStatek(g, s)
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'chlup', x: s.x, y: s.y})
}

// --- Pokład ---

function board(g: Game, p: Player, id: number): void {
  const s = statekOf(g, id)
  if (p.riding !== null || p.auto !== null || p.statek !== null) refuse('Najpierw trzeba wysiąść')
  if (g.casts.has(p.id)) refuse('Najpierw zwiń wędkę')
  if (!afloat(s)) refuse('Ten statek teraz nie pływa')
  const type = statekType(s.type)
  if (farFromHull(type, s, p.x, p.y) > gangwayOf(type) + 0.5) refuse('Podejdź do burty')
  const owner = g.world.players.get(s.owner)
  const zKapitanem = armadaOf(g).zKapitanem.has(s.id)
  // Statek z rozkładem zabiera każdego, kto zdąży na trap
  if (s.owner !== p.id && !zKapitanem && !owner?.friends.includes(p.id))
    refuse(msg('Ten statek ma armatora: {kto}', {kto: g.nameOf(s.owner)}))
  if (Math.abs(s.v) > 1.2) refuse('Za szybko, żeby wskoczyć')
  const crew = crewOn(g, s)
  // Dla sternika miejsce znajdzie się zawsze: to jego łajba
  if (crew.length >= type.seats && s.owner !== p.id) refuse('Komplet na pokładzie')
  getOn(g, p, s)
  // Przy pomoście pokład jest lądem: chodzi się po nim i zjeżdża z niego bez wysiadania
  if (g.world.rampy.all.has(s.id)) naZiemie(g, s)
}

function leave(g: Game, p: Player): void {
  const s = g.world.statki.get(p.statek ?? -1) ?? refuse('Nie jesteś na statku')
  const fast = Math.abs(s.v) > 1.2 && s.sunk === undefined
  if (fast && s.helm === p.id) refuse('Najpierw zwolnij')
  getOff(g, p)
  // Pasażer nie ma hamulca, więc wolno mu wyskoczyć w biegu
  if (fast && g.canSwim(p.x, p.y)) g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'chlup', x: p.x, y: p.y})
}

function hoist(g: Game, p: Player, up: unknown): void {
  const s = helmOf(g, p)
  if (!statekType(s.type).sail) refuse('Tu nie ma żagla, jest silnik')
  if (typeof up !== 'number' || !Number.isFinite(up)) return refuse('Zła liczba')
  s.sail = clamp(up, 0, 1)
  g.world.touch('statek', s)
  g.statkiChanged.add(s)
}

function rename(g: Game, p: Player, id: number, name: string): void {
  const s = mine(g, p, id)
  s.name = cleanName(name, s.name, NAME_LENGTH)
  if (s.kurs) s.kurs.name = s.name
  g.world.touch('statek', s)
  showStatek(g, s)
}

// --- Paliwo ---

/** W porcie mają wszystko, a zwykłe stanowisko tylko swoje paliwo */
const sells = (b: Building, type: StatekType): boolean => gotowy(b) && (isPort(b.type) || buildingType(b.type).fuel === type.fuel)

function fill(g: Game, p: Player, stand: number): void {
  if (stopPump(g, p)) return
  const s = helmOf(g, p)
  const type = statekType(s.type)
  if (!type.fuel) refuse('Ten statek pije tylko wiatr')
  const b = buildingOf(g, stand)
  if (!sells(b, type))
    refuse(msg('{auto} tego nie pije. Szukaj: {paliwo}.', {auto: msg(type.name), paliwo: msg(FUELS[type.fuel!].name.toLowerCase())}))
  if (!docked(b, s)) refuse('Wąż nie sięga, podpłyń bliżej')
  if (Math.abs(s.v) > 0.4) refuse('Najpierw stań')
  if (s.fuel > 0.99) refuse('Pełno. Więcej się nie zmieści.')
  const sucho = isPort(b.type) ? null : czemuSucho(g, b, s.fuel)
  if (sucho) refuse(sucho)
  armadaOf(g).pumps.set(p.id, {statek: s, stand: b, owed: 0, share: 0, paid: 0})
}

/** Kanister dolewa do statku, na którym się stoi, albo do własnego przy brzegu; false = nie ma tu czego dolewać */
function pour(g: Game, p: Player, item: string): boolean {
  const thirsty = (s: Statek): boolean => {
    const {fuel} = statekType(s.type)
    return fuel !== undefined && FUELS[fuel].can === item && s.fuel <= 0.99 && afloat(s)
  }
  let s = g.world.statki.get(p.statek ?? -1)
  if (!s && p.auto === null)
    s = [...g.world.statekGrid.near(p.x, p.y, 8)]
      .map(id => g.world.statki.get(id)!)
      .find(
        one => one.owner === p.id && thirsty(one) && farFromHull(statekType(one.type), one, p.x, p.y) <= gangwayOf(statekType(one.type))
      )
  if (!s) return false
  if (!thirsty(s)) refuse('Tu tego nie wlejesz')
  if (!p.items[item]) refuse('Tego nie masz')
  p.items[item]!--
  if (!p.items[item]) delete p.items[item]
  // Bak jachtu to nie bak malucha
  s.fuel = Math.min(1, s.fuel + CAN_FILLS / Math.max(1, statekType(s.type).length * 0.6))
  g.tell(p, {items: p.items})
  g.world.touch('gracz', p)
  g.world.touch('statek', s)
  showStatek(g, s)
  return true
}

// --- Przewóz ---

/** Najwyżej tyle portów w spisie: dalszych i tak nikt nie przewinie */
const STOPS = 40

/** Dokąd laweta może zawieźć statek: własne pomosty i każda odkryta stocznia */
const reachable = (g: Game, p: Player, b: Building): boolean =>
  (isYard(b.type) || (isPort(b.type) && b.owner === p.id)) && (g.sessions.get(p.id)?.explored.has(chunkAt(b.x, b.y)) ?? false)

function stopsFor(g: Game, p: Player, statki: readonly Statek[]): PortStop[] {
  const all = [...g.world.buildings.values()]
    .filter(b => isPort(b.type) && gotowy(b) && reachable(g, p, b))
    .sort((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))
    .slice(0, STOPS)
  return all.map(b => ({
    id: b.id,
    type: b.type,
    x: b.x,
    y: b.y,
    town: (b.town === null ? g.world.townNear(b.x, b.y, 24) : g.world.towns.get(b.town))?.name ?? '',
    mine: b.owner === p.id,
    fits: statki.filter(s => hasWater(g, b, statekType(s.type))).map(s => s.id),
    rail: statki.filter(s => railLink(g, p, s, b)).map(s => s.id)
  }))
}

function haul(g: Game, p: Player, id: number, to: number): void {
  const s = mine(g, p, id)
  if (s.hauled) refuse('Laweta już go wiezie')
  bezKapitana(g, s)
  if (s.sunk !== undefined) refuse('Wraku nikt nie weźmie. Najpierw naprawa.')
  const b = buildingOf(g, to)
  if (!reachable(g, p, b)) refuse('Laweta jeździ do stoczni albo pod własny pomost')
  const type = statekType(s.type)
  const far = distance(s.x, s.y, b.x, b.y)
  if (docked(b, s)) refuse('Przecież już tu stoi')
  const crew = crewOn(g, s)
  if (crew.some(q => q !== p)) refuse('Najpierw wysadź pasażerów')
  if (s.guests) refuse('Turyści nie zmieszczą się na lawecie')
  if (!g.ready(p, 'laweta-morska', 2000)) refuse('Laweta dopiero zawraca')
  launch(g, b, type, s)
  const rail = railLink(g, p, s, b)
  g.charge(p, haulPrice(type, far, rail), 'pojazdy')
  if (crew.length) getOff(g, p)
  oddajAuta(g, s)
  const at = {x: b.x, y: b.y}
  s.hauled = {until: g.time + haulMs(type, far, rail), to: b.id, since: g.time, at: [at.x, at.y], rail}
  armadaOf(g).hauls.add(s)
  g.world.touch('statek', s)
  showStatek(g, s)
}

// --- Nabrzeże ---

const portOf = (g: Game, s: Statek, id: number): Building => {
  const b = buildingOf(g, id)
  if (!isPort(b.type)) refuse('To nie jest nabrzeże')
  needGotowy(b)
  if (!docked(b, s)) refuse('Podpłyń do nabrzeża')
  if (Math.abs(s.v) > 0.6) refuse('Najpierw stań')
  return b
}

/** Dokąd mieszkańcy nie dojdą: port po drugiej stronie wody, bez mostu po drodze */
const FERRY_REACH = 260
const FERRY_MS = 3 * 60_000
const ferries = new WeakMap<Game, Map<number, {until: number; to: number | null}>>()

function acrossWater(g: Game, a: Building, b: Building): boolean {
  const far = distance(a.x, a.y, b.x, b.y)
  const n = Math.ceil(far / 2)
  let wet = 0
  for (let i = 1; i < n; i++) {
    const [x, y] = [Math.floor(a.x + ((b.x - a.x) * i) / n), Math.floor(a.y + ((b.y - a.y) * i) / n)]
    if (isWater(g.world.kind(x, y))) wet++
  }
  return wet >= n * 0.3 && !driveRoute(g.world, a, b, 4000)
}

function ferryFrom(g: Game, b: Building): Building | null {
  let known = ferries.get(g)
  if (!known) ferries.set(g, (known = new Map()))
  const was = known.get(b.id)
  if (was && was.until > g.time) return was.to === null ? null : (g.world.buildings.get(was.to) ?? null)
  const near = [...g.world.buildings.values()]
    .filter(o => o !== b && isPort(o.type) && gotowy(o))
    .map(o => ({o, far: distance(o.x, o.y, b.x, b.y)}))
    .filter(({far}) => far >= SHORT_TRIP && far <= FERRY_REACH)
    .sort((a, c) => a.far - c.far)
    .slice(0, 4)
  const to = near.find(({o}) => acrossWater(g, b, o))?.o ?? null
  known.set(b.id, {until: g.time + FERRY_MS, to: to?.id ?? null})
  return to
}

function details(g: Game, s: Statek, b: Building): PortDetails {
  const type = statekType(s.type)
  const goods = REGION_GOODS[biomeAt(g, b.x, b.y)]
  const to = ferryFrom(g, b)
  const {cargo} = s
  return {
    id: b.id,
    tourists: pool(g, 'turysci', b),
    ferry: to && {
      n: pool(g, 'mieszkancy', b),
      to: to.id,
      name: (to.town === null ? g.world.townNear(to.x, to.y, 24) : g.world.towns.get(to.town))?.name ?? '',
      x: to.x,
      y: to.y,
      pay: tripFare(type, distance(b.x, b.y, to.x, to.y), true)
    },
    goods,
    stock: pool(g, 'towar', b),
    price: Math.round(localPrice(goods)),
    offer: !cargo || cargo.goods === goods ? null : Math.round(quoteAt(g, b, cargo.goods as typeof goods, cargo.n) * PORT_CUT)
  }
}

function takeGuests(g: Game, p: Player, port: number, to: number | null): void {
  const s = helmOf(g, p)
  const b = portOf(g, s, port)
  const type = statekType(s.type)
  if (s.guests) refuse('Pokład już zajęty')
  const room = guestRoom(type) - (crewOn(g, s).length - 1)
  if (room < 1) refuse('Tu zmieści się tylko sternik')
  const what = to === null ? 'turysci' : 'mieszkancy'
  if (to !== null && ferryFrom(g, b)?.id !== to) refuse('Tam nikt stąd nie płynie')
  const n = Math.min(room, pool(g, what, b))
  if (n < 1) refuse('Nikt nie czeka. Zaraz ktoś przyjdzie.')
  pool(g, what, b, n)
  s.guests = {n, from: b.id, to, x: b.x, y: b.y}
  g.world.touch('statek', s)
  showStatek(g, s)
}

function load(g: Game, p: Player, port: number, count: number): void {
  const s = helmOf(g, p)
  const b = portOf(g, s, port)
  const {hold} = statekType(s.type)
  if (!hold) return refuse('Ten statek nie ma ładowni')
  const goods = REGION_GOODS[biomeAt(g, b.x, b.y)]
  if (s.cargo && s.cargo.goods !== goods) refuse('W ładowni jest już inny towar')
  const n = Math.min(count, hold - (s.cargo?.n ?? 0))
  if (n < 1) refuse('Ładownia pełna')
  if (pool(g, 'towar', b) < n) refuse('Tyle nie mają. Zaraz dowiozą.')
  g.charge(p, Math.round(localPrice(goods)) * n, 'towary')
  pool(g, 'towar', b, n)
  s.cargo = {goods, n: (s.cargo?.n ?? 0) + n}
  g.world.touch('statek', s)
  showStatek(g, s)
}

function unload(g: Game, p: Player, port: number): number {
  const s = helmOf(g, p)
  const b = portOf(g, s, port)
  const {cargo} = s
  if (!cargo) return refuse('Ładownia jest pusta')
  const local = REGION_GOODS[biomeAt(g, b.x, b.y)]
  if (local === cargo.goods) refuse('Tego mają tu po uszy. Zawieź dalej.')
  const money = Math.round(sellAt(g, b, cargo.goods as typeof local, cargo.n) * PORT_CUT)
  delete s.cargo
  g.world.touch('statek', s)
  showStatek(g, s)
  g.earn(p, money, 'towary')
  g.bump(p, 'handel', cargo.n)
  g.experience(p, Math.ceil(cargo.n / 2), 'towary')
  g.out.chunk(chunkAt(b.x, b.y), 'efekt', {t: 'zarobek', x: b.x, y: b.y, amount: money, people: cargo.n, player: p.id})
  return money
}

// --- Żarty ---

/** Klient mówi, że w coś przydzwonił; serwer sprawdza tylko, czy było w co i czy to ten jeden statek */
function leak(g: Game, p: Player): void {
  const s = helmOf(g, p)
  const type = statekType(s.type)
  if (!unsinkable(type) || s.sunk !== undefined || !hitHard(g, s, type)) return
  s.sunk = g.time
  s.v = 0
  armadaOf(g).sinking.add(s)
  g.world.touch('statek', s)
  showStatek(g, s)
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'tonie', statek: s.id, x: s.x, y: s.y})
}

function hitHard(g: Game, s: Statek, type: StatekType): boolean {
  const {view} = armadaOf(g)
  if (paceOf(g, s) < 0.4) return false
  const reach = type.length / 2 + 1
  if (goryNear(view, s.x, s.y, reach + 2, g.time).some(o => farFromHull(type, s, o.x, o.y) < o.r + 0.6)) return true
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    for (const r of [reach * 0.35, reach * 0.7, reach]) {
      const [x, y] = [s.x + Math.cos(a) * r, s.y + Math.sin(a) * r]
      if (reefAt(view, type, x, y) === 'skala' || iceAt(view, x, y, g.time)) return true
    }
  }
  return false
}

function salvo(g: Game, p: Player, x: number, y: number): void {
  const s = helmOf(g, p)
  if (!armed(statekType(s.type))) refuse('Na tym statku najgroźniejszy jest kucharz')
  if (!Number.isFinite(x) || !Number.isFinite(y)) refuse('Złe pole')
  if (!g.ready(p, 'salwa', SALVO_MS)) return
  const far = Math.hypot(x - s.x, y - s.y) || 1
  const k = clamp(far, 3, SALVO_REACH) / far
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {
    t: 'salwa',
    statek: s.id,
    x: s.x,
    y: s.y,
    tx: s.x + (x - s.x) * k,
    ty: s.y + (y - s.y) * k
  })
}

/** Stocznia, pokład, przewóz, nabrzeże i salwy z mąki */
export const doStatki: Doer = (g, p, a) => {
  switch (a.t) {
    case 'kup-statek':
      return {
        ok: true,
        id: buy(g, p, a.shop === undefined ? undefined : int(a.shop), int(a.station ?? 0), text(a.type), text(a.color), text(a.name))
      }
    case 'sprzedaj-statek':
      sell(g, p, int(a.statek))
      return {ok: true}
    case 'napraw-statek':
      repair(g, p, int(a.statek), int(a.shop))
      return {ok: true}
    case 'wsiadz-statek':
      board(g, p, int(a.statek))
      return {ok: true}
    case 'wysiadz-statek':
      leave(g, p)
      return {ok: true}
    case 'kapitan': {
      const s = mine(g, p, int(a.statek))
      if (!liniowy(statekType(s.type))) refuse('Tym statkiem żaden kapitan nie zarobi na siebie')
      return {ok: true, id: kursStatku(g, s).id}
    }
    case 'odplywaj':
      odplywaj(g, p, int(a.statek))
      return {ok: true}
    case 'nazwij-statek':
      rename(g, p, int(a.statek), text(a.name))
      return {ok: true}
    case 'zagiel':
      hoist(g, p, a.up)
      return {ok: true}
    case 'przewiez-statek':
      haul(g, p, int(a.statek), int(a.to))
      return {ok: true}
    case 'statki': {
      const all = [...(armadaOf(g).owned.get(p.id) ?? [])].filter(s => !s.lent)
      const obcy = a.statek === undefined ? undefined : g.world.statki.get(int(a.statek))
      if (obcy && obcy.owner !== p.id) {
        const widac = g.sessions.get(p.id)?.explored.has(chunkAt(Math.floor(obcy.x), Math.floor(obcy.y)))
        return {ok: true, statki: widac ? [g.statekInfo(obcy)] : []}
      }
      return {ok: true, statki: all.map(s => g.statekInfo(s)), stops: stopsFor(g, p, all)}
    }
    case 'przeciek':
      leak(g, p)
      return {ok: true}
    case 'salwa':
      salvo(g, p, Number(a.x), Number(a.y))
      return {ok: true}
    case 'port': {
      const s = helmOf(g, p)
      return {ok: true, port: details(g, s, portOf(g, s, int(a.port)))}
    }
    case 'zabierz-gosci':
      takeGuests(g, p, int(a.port), a.to === null ? null : int(a.to))
      return {ok: true}
    case 'wysadz-gosci': {
      const s = helmOf(g, p)
      delete s.guests
      g.world.touch('statek', s)
      showStatek(g, s)
      return {ok: true}
    }
    case 'zaladuj-statek':
      load(g, p, int(a.port), amount(a.count))
      return {ok: true}
    case 'rozladuj-statek':
      return {ok: true, money: unload(g, p, int(a.port))}
    // Auta pytane są o to samo zaraz potem, więc z lądu nic się nie zmienia
    case 'tankuj':
      if (p.statek === null) return undefined
      fill(g, p, int(a.stand))
      return {ok: true}
    case 'uzyj':
      if (!Object.values(FUELS).some(f => f.can === a.item)) return undefined
      return pour(g, p, a.item) ? {ok: true} : undefined
    default:
      return undefined
  }
}
