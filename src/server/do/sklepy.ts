import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {FUELS, isWear, type ItemType, ITEMS, perkOf, shelfOf} from '../../shared/catalog/rzeczy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import type {GearId} from '../../shared/characters.ts'
import {pocketWorth} from '../../shared/finds.ts'
import {chunkAt, clamp, distance} from '../../shared/geo.ts'
import {bagRoom, isRegional, loadOf, localPrice, REGION_GOODS, REGION_LIST, TRADERS, TRUNK_REACH} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {startMargin} from '../../shared/jazda.ts'
import type {ShopDetails} from '../../shared/protocol.ts'
import {cenaPogoda} from '../../shared/skutki.ts'
import {PODRECZNY} from '../../shared/surowce.ts'
import {type Game, refuse} from '../game.ts'
import {czyMagazyn, doloz, wolne} from '../sim/magazyny.ts'
import {biomeAt, offerAt, sellAt} from '../sim/rynek.ts'
import {zdjecieSekretu} from '../sim/sekrety-swiat.ts'
import type {Building, Player} from '../types.ts'
import {wolno} from '../zgody.ts'
import {addGear, tryMount} from './fun.ts'
import {needRested, SKUTKI} from './rzeczy.ts'
import {amount, type Doer, int, needGotowy, needLevel, needReach, text} from './wejscie.ts'

/** Tyle odwiedzonych sklepów pamięta telefon */
const KNOWN_SHOPS = 40
/** Najwyżej tyle sztuk jednej rzeczy na użycie mieści się w kieszeniach */
const POCKET = 20

/** Budynek, przy którym gracz stoi. Duży sklep ma wejście z każdej strony, więc liczy się najbliższa ściana. */
export function atDoor(g: Game, p: Player, id: number): Building {
  const b = g.world.buildings.get(id) ?? refuse('Tego budynku już nie ma')
  if (p.riding !== null) refuse('Najpierw wysiądź z pociągu')
  if (p.auto !== null) refuse('Najpierw wysiądź z auta')
  if (p.statek !== null) refuse('Najpierw zejdź na ląd')
  const {size} = buildingType(b.type)
  needReach(p, clamp(Math.floor(p.x), b.x, b.x + size - 1), clamp(Math.floor(p.y), b.y, b.y + size - 1))
  needGotowy(b)
  return b
}

export const marginOf = (b: Building): number => (b.owner === null ? 0 : clamp(b.margin ?? startMargin(buildingType(b.type)), 0, 0.6))
/** Prowizja, którą zapłaci ta osoba; u siebie nikt jej sobie nie nalicza */
const cutFor = (b: Building, p: Player): number => (b.owner === p.id ? 0 : marginOf(b))

export const shelfAt = (g: Game, b: Building): ItemType[] => shelfOf(b.type, biomeAt(g, b.x, b.y))

function details(g: Game, p: Player, b: Building): ShopDetails {
  const cut = cutFor(b, p)
  const trader = TRADERS[b.type]
  const local = REGION_GOODS[biomeAt(g, b.x, b.y)]
  return {
    id: b.id,
    type: b.type,
    owner: b.owner,
    ownerName: b.owner === null ? '' : g.nameOf(b.owner),
    margin: marginOf(b),
    items: shelfAt(g, b).map(i => ({id: i.id, price: Math.round(Math.round(i.price * skyPrice(g, b, i)) * (1 + cut))})),
    ...(trader && {
      goods: [local, ...REGION_LIST.filter(r => r !== local)].map(goods =>
        goods === local
          ? {goods, buy: 0, sell: Math.round(localPrice(goods) * (1 + cut)), stock: Math.floor(b.stock[goods] ?? 0)}
          : {goods, buy: Math.round(offerAt(g, b, goods)), sell: null, stock: 0}
      )
    })
  }
}

function visit(g: Game, p: Player, id: number): ShopDetails {
  const known = p.shops.includes(id)
  // Z telefonu ogląda się półki sklepu, w którym już się było
  if (known && p.items.telefon) {
    const b = g.world.buildings.get(id) ?? refuse('Tego sklepu już nie ma')
    return details(g, p, b)
  }
  const b = atDoor(g, p, id)
  if (!shelfAt(g, b).length && !TRADERS[b.type]) refuse('Tu nic nie sprzedają')
  p.shops = [id, ...p.shops.filter(s => s !== id)].slice(0, KNOWN_SHOPS)
  g.world.touch('gracz', p)
  return details(g, p, b)
}

// --- Prowizja ---

/** Utarg czeka na jeden wspólny napis, bo w ruchliwym sklepie dymki zasłoniłyby grę */
const tills = new WeakMap<Game, Map<number, {sum: number; clients: Set<number>; since: number}>>()
const TILL_MS = 6000

/** Pieniądze idą od razu, także do nieobecnego; czeka tylko napis */
export function payOwner(g: Game, b: Building, buyer: Player, sum: number): void {
  const owner = b.owner === null ? undefined : g.world.players.get(b.owner)
  if (!owner || owner === buyer || sum <= 0) return
  g.earn(owner, sum, 'sklepy')
  const all = tills.get(g) ?? new Map<number, {sum: number; clients: Set<number>; since: number}>()
  tills.set(g, all)
  const till = all.get(owner.id) ?? {sum: 0, clients: new Set<number>(), since: g.time}
  till.sum += sum
  till.clients.add(buyer.id)
  all.set(owner.id, till)
}

/** Co sekundę: mówi właścicielom, ile wpadło. Kto był poza grą, dowie się zaraz po powrocie. */
export function stepTills(g: Game): void {
  for (const [id, till] of tills.get(g) ?? []) {
    const owner = g.sessions.get(id)?.player
    if (!owner || g.time - till.since < TILL_MS) continue
    tills.get(g)!.delete(id)
    const n = till.clients.size
    const text = n > 1 ? 'Prowizja ze sklepów: +{ile:zl}, klienci: {n}' : 'Prowizja ze sklepów: +{ile:zl}'
    g.toast(owner, msg(text, {ile: till.sum, n}), 'dobrze')
  }
}

// --- Kupowanie ---

export const owns = (p: Player, i: ItemType): boolean =>
  isWear(i.id) ? p.wardrobe.includes(i.id) : i.kind === 'pojazd' ? p.gears.includes(i.id.slice(5) as GearId) : (p.items[i.id] ?? 0) > 0

/** Czy ta osoba może to teraz kupić w tej liczbie; odmawia z powodem */
export function needBuyable(p: Player, i: ItemType, count: number): void {
  needLevel(p, i)
  if (i.once) {
    if ((p.items[i.id] ?? 0) + count > POCKET) refuse(msg('Kieszeń mieści {n} {n|taką sztukę|takie sztuki|takich sztuk}', {n: POCKET}))
  } else if (owns(p, i)) refuse('To już masz')
  else if (count > 1) refuse('Wystarczy jedna sztuka')
}

export function giveItem(g: Game, p: Player, i: ItemType, count: number): void {
  if (isWear(i.id)) {
    p.wardrobe.push(i.id)
    g.tell(p, {wardrobe: p.wardrobe})
  } else if (i.kind === 'pojazd') addGear(g, p, i.id.slice(5) as GearId)
  else {
    p.items[i.id] = (p.items[i.id] ?? 0) + count
    g.tell(p, {items: p.items, ...(i.id === 'telefon' && {phone: true})})
    if (i.id === 'parasol-groszki') g.showPlayer(p)
  }
  g.world.touch('gracz', p)
}

/** Cena sztuki bez prowizji i sama prowizja, zaokrąglone tak, jak widać na ladzie */
export function priceIn(b: Building, p: Player, i: ItemType, sky = 1): {base: number; cut: number} {
  const base = Math.round(i.price * sky)
  const price = Math.round(base * (1 + cutFor(b, p)))
  return {base, cut: price - base}
}

/** Lody w upał drożeją, a w mróz idą za pół darmo */
export const skyPrice = (g: Game, b: Building, i: ItemType): number => cenaPogoda(i.id, biomeAt(g, b.x, b.y), g.time)

function buy(g: Game, p: Player, shop: number, id: string, count: number): void {
  const b = atDoor(g, p, shop)
  const item = shelfAt(g, b).find(i => i.id === id) ?? refuse('Tego tu nie mają')
  needBuyable(p, item, count)
  const {base, cut} = priceIn(b, p, item, skyPrice(g, b, item))
  g.charge(p, (base + cut) * count, 'zakupy')
  payOwner(g, b, p, cut * count)
  giveItem(g, p, item, count)
  if (item.kind === 'pojazd') tryMount(g, p, item.id.slice(5) as GearId)
  g.bump(p, 'zakupy')
  if (garment(item.id)?.slot === 'nogi') g.bump(p, 'gacie')
  g.experience(p, Math.min(20, Math.ceil((base * count) / 150)), 'inne')
}

// --- Towary krain ---

/** Największy bagażnik wśród własnych aut, które stoją obok */
export function trunkNear(g: Game, p: Player): number {
  let best = 0
  for (const id of g.world.autoGrid.near(p.x, p.y, TRUNK_REACH)) {
    const a = g.world.autos.get(id)!
    if (a.owner === p.id && distance(a.x, a.y, p.x, p.y) <= TRUNK_REACH) best = Math.max(best, autoType(a.type).trunk)
  }
  return best
}

export const theGoods = (v: unknown): Goods =>
  typeof v === 'string' && Object.hasOwn(GOODS, v) ? (v as Goods) : refuse('Nie ma takiego towaru')

function atTrader(g: Game, p: Player, id: number): Building {
  const b = atDoor(g, p, id)
  return TRADERS[b.type] ? b : refuse('Tu nie handlują towarem')
}

function buyGoods(g: Game, p: Player, id: number, goods: Goods, count: number): void {
  const b = atTrader(g, p, id)
  if (REGION_GOODS[biomeAt(g, b.x, b.y)] !== goods) refuse('Tego towaru tu nie mają')
  if ((b.stock[goods] ?? 0) < count) refuse('Tyle nie mają. Zaraz dowiozą.')
  const free = bagRoom(p.items, trunkNear(g, p)) - loadOf(p.bag)
  if (count > free) refuse(free > 0 ? msg('W plecaku zostało miejsce na {n}', {n: free}) : 'Plecak pełny')
  const price = Math.round(localPrice(goods) * (1 + cutFor(b, p)))
  g.charge(p, price * count, 'towary')
  payOwner(g, b, p, (price - localPrice(goods)) * count)
  b.stock[goods]! -= count
  g.world.touch('budynek', b)
  p.bag[goods] = (p.bag[goods] ?? 0) + count
  g.tell(p, {bag: p.bag})
}

function sellGoods(g: Game, p: Player, id: number, goods: Goods, count: number): number {
  const b = atTrader(g, p, id)
  if (!isRegional(goods)) return refuse('Tego targ nie skupuje')
  if (REGION_GOODS[biomeAt(g, b.x, b.y)] === goods) refuse('Tego mają tu po uszy. Zawieź dalej.')
  if ((p.bag[goods] ?? 0) < count) refuse('Tyle nie masz')
  const money = Math.round(sellAt(g, b, goods, count))
  p.bag[goods]! -= count
  if (!p.bag[goods]) delete p.bag[goods]
  g.tell(p, {bag: p.bag})
  g.earn(p, money, 'towary')
  g.bump(p, 'handel', count)
  g.experience(p, count, 'towary')
  return money
}

/** Kram bierze z kieszeni wszystko naraz: targowanie się o jedną szyszkę nikogo nie bawi */
function sellFinds(g: Game, p: Player, id: number): number {
  atTrader(g, p, id)
  const money = pocketWorth(p.pocket)
  if (!money) refuse('Kieszenie są puste. W trawie coś świeci.')
  p.pocket = {}
  g.tell(p, {pocket: p.pocket})
  g.earn(p, money)
  g.bump(p, 'skup')
  return money
}

/** W magazynie towar zostaje w magazynie, a w zwykłym własnym budynku trafia pod rękę, do składu podręcznego */
function store(g: Game, p: Player, id: number): void {
  const b = atDoor(g, p, id)
  const magazyn = czyMagazyn(b)
  if (magazyn ? !wolno(g, p, b.owner) : b.owner !== p.id) refuse('Towar odkłada się w swoim budynku albo w magazynie')
  if (!loadOf(p.bag)) refuse('Plecak jest pusty')
  let moved = 0
  for (const goods of Object.keys(p.bag) as Goods[]) {
    const n = magazyn
      ? doloz(g, b, goods, Math.min(p.bag[goods]!, Math.floor(wolne(b, goods))))
      : Math.min(p.bag[goods]!, Math.max(0, PODRECZNY - (p.depot[goods] ?? 0)))
    if (n <= 0) continue
    if (!magazyn) p.depot[goods] = (p.depot[goods] ?? 0) + n
    p.bag[goods]! -= n
    if (!p.bag[goods]) delete p.bag[goods]
    moved += n
  }
  if (!moved) refuse(magazyn ? 'Ten magazyn więcej tego nie przyjmie' : 'Skład podręczny jest pełny. Postaw magazyn.')
  g.tell(p, {bag: p.bag, depot: p.depot})
  g.world.touch('gracz', p)
}
// --- Używanie ---

function use(g: Game, p: Player, id: string): void {
  const item = ITEMS.get(id)
  if (!item || !p.items[id]) return refuse('Tego nie masz')
  if (item.show) {
    p.show = p.show === id ? null : id
    g.tell(p, {show: p.show})
    g.showPlayer(p)
    g.world.touch('gracz', p)
    return
  }
  if (item.sama) refuse('Zużyje się samo, gdy przyjdzie pora')
  if (item.co !== undefined) needRested(g, p, item)
  else if (!item.once) refuse('To działa samo, wystarczy mieć')
  // Paliwo przelewa do baku moduł aut, który dostaje tę czynność pierwszy
  if (FUELS.has(id)) refuse('Podejdź z tym do auta, które stanęło')
  if (!g.ready(p, 'uzyj', 500)) return
  const cel = SKUTKI[id]?.(g, p)
  if (item.buff) {
    const {trait, k, s} = item.buff
    const longer = item.kind === 'jedzenie' ? perkOf(p.items, 'sytosc') : 1
    const {buffs} = g.sessions.get(p.id)!
    buffs[trait] = {k, until: g.time + s * longer * 1000}
    g.tell(p, {buffs})
  }
  if (item.co !== undefined) g.ready(p, `co:${id}`, item.co * 1000)
  else {
    if (!--p.items[id]!) delete p.items[id]
    g.tell(p, {items: p.items})
    g.world.touch('gracz', p)
  }
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'uzyto', player: p.id, item: id, x: p.x, y: p.y, ...(cel && {cel})})
  if (id === 'aparat') zdjecieSekretu(g, p)
}

/** Zakupy, używanie rzeczy, targ z towarami krain i skład */
export const doShops: Doer = (g, p, a) => {
  switch (a.t) {
    case 'sklep':
      return {ok: true, shop: visit(g, p, int(a.id))}
    case 'kup':
      buy(g, p, int(a.shop), text(a.item), amount(a.count, POCKET))
      return {ok: true}
    case 'kup-towar':
      buyGoods(g, p, int(a.shop), theGoods(a.goods), amount(a.count))
      return {ok: true}
    case 'sprzedaj-towar':
      return {ok: true, money: sellGoods(g, p, int(a.shop), theGoods(a.goods), amount(a.count))}
    case 'sprzedaj-znaleziska':
      return {ok: true, money: sellFinds(g, p, int(a.shop))}
    case 'do-skladu':
      store(g, p, int(a.id))
      return {ok: true}
    case 'uzyj':
      use(g, p, text(a.item))
      return {ok: true}
    default:
      return undefined
  }
}
