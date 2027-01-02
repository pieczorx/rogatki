import {REACH} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {carMask} from '../../shared/drogi.ts'
import {frontOf} from '../../shared/brzeg.ts'
import {chunkAt, DIRS, distance, DX, DY, hasDir, opposite, type Point, SIDES, tileKey, UX, UY} from '../../shared/geo.ts'
import {type Address, courierMs, deliveryFee, PARCEL_MS} from '../../shared/handel.ts'
import {levelForMore, taskLimit} from '../../shared/limity.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {srodekNaSkosie, stoiNaSkos} from '../../shared/naSkosie.ts'
import {giveItem, needBuyable, owns, payOwner, priceIn, shelfAt, skyPrice, stepTills} from '../do/sklepy.ts'
import {pushPhone} from '../do/telefon.ts'
import {type Game, refuse} from '../game.ts'
import type {Building, Delivery, Player} from '../types.ts'
import {dispatchAuto} from './auta.ts'
import {stepMarket} from './rynek.ts'
import {effectOf} from './skutki.ts'

/** Na tyle przed czasem furgonetka wyjeżdża zza rogu, żeby było widać, że naprawdę ktoś przyjechał */
const VAN_MS = 14_000
/** Gdy utknie w korku albo pod szlabanem, paczka i tak musi trafić pod drzwi */
const LATE_MS = 60_000
/** Skąd nadjeżdża: tyle pól drogi od domu */
const VAN_WAY = 34

/** Kiedy przestajemy czekać na furgonetkę. Po restarcie serwera wyjeżdża po prostu nowa. */
const vans = new WeakMap<Game, Map<number, number>>()

// --- Zamówienie ---

/** Miejsce na paczkę: na wycieraczce, tuż przy ścianie od strony ulicy */
function doorstep(g: Game, b: Building): Point {
  const {size} = buildingType(b.type)
  if (stoiNaSkos(b.turn)) {
    const d = frontOf(b.turn)
    const c = srodekNaSkosie({x: b.x, y: b.y, turn: b.turn})
    return {x: c.x + UX[d]! * 0.6, y: c.y + UY[d]! * 0.6}
  }
  const mid = Math.floor((size - 1) / 2)
  const outside = (d: (typeof SIDES)[number]): Point => ({
    x: b.x + (DX[d] > 0 ? size : DX[d] < 0 ? -1 : mid),
    y: b.y + (DY[d] > 0 ? size : DY[d] < 0 ? -1 : mid)
  })
  const front = b.turn === undefined ? undefined : ([4, 6, 0, 2] as const)[b.turn as 0 | 1 | 2 | 3]
  const road = (d: (typeof SIDES)[number]): boolean => {
    const q = outside(d)
    return g.world.road(q.x, q.y) !== 0
  }
  const sides = SIDES.toSorted((a, c) => Number(c === front) - Number(a === front) || Number(road(c)) - Number(road(a)))
  for (const d of sides) {
    const q = outside(d)
    if (g.world.blocked(q.x, q.y) || !g.canStand(q.x + 0.5, q.y + 0.5)) continue
    const back = opposite(d)
    return {x: q.x + 0.5 + DX[back] * 0.36, y: q.y + 0.5 + DY[back] * 0.36}
  }
  return {x: b.x + size / 2, y: b.y + size + 0.14}
}

/** Poczty koło domu na drugim końcu kraju przeglądarka nie zna, więc skrót dolicza do adresu serwer */
export const addressOf = (g: Game, {x, y}: Building): Address => ({x, y, post: effectOf(g, 'kurier', x + 0.5, y + 0.5)})

export const ordersOf = (g: Game, p: Player): Delivery[] => [...g.world.deliveries.values()].filter(d => d.player === p.id)

export function order(g: Game, p: Player, shop: number, id: string, count: number, to: number): number {
  if (!p.items.telefon) refuse('Do zamawiania potrzebny jest telefon')
  if (!p.shops.includes(shop)) refuse('Zamówić można tylko tam, gdzie się już było')
  const b = g.world.buildings.get(shop) ?? refuse('Tego sklepu już nie ma')
  const home = g.world.buildings.get(to)
  if (!home || home.owner !== p.id) return refuse('Kurier jedzie tylko pod twój budynek')
  const item = shelfAt(g, b).find(i => i.id === id) ?? refuse('Tego tam nie mają')
  needBuyable(p, item, count)
  const mine = ordersOf(g, p)
  const poziom = levelForMore(taskLimit, p.level, mine.length)
  if (poziom)
    refuse(msg('W drodze masz już {n} {n|paczkę|paczki|paczek}. Na więcej naraz trzeba {poziom}. poziomu.', {n: mine.length, poziom}))
  if (!item.once && mine.some(d => d.item === id)) refuse('To już do ciebie jedzie')
  const far = distance(b.x, b.y, home.x, home.y)
  const {base, cut} = priceIn(b, p, item, skyPrice(g, b, item))
  g.charge(p, (base + cut) * count + deliveryFee(far), 'zakupy')
  const ms = courierMs(b, addressOf(g, home), g.world.biome(home.x, home.y), g.time)
  const d: Delivery = {
    id: g.world.newId(),
    player: p.id,
    shop,
    item: id,
    count,
    to,
    leaves: g.time + ms * 0.25,
    arrives: g.time + ms,
    state: 'pakowanie',
    ...doorstep(g, home),
    paid: base * count,
    cut: cut * count
  }
  g.world.addDelivery(d)
  pushPhone(g, p)
  return d.id
}

// --- Odbiór i zwrot ---

/** Towar wraca na półkę, a pieniądze za niego do gracza. Za kurs kurier już nie oddaje. */
function sendBack(g: Game, d: Delivery, text: string): void {
  g.world.removeDelivery(d)
  vans.get(g)?.delete(d.id)
  const p = g.world.players.get(d.player)
  if (!p) return
  g.earn(p, d.paid + d.cut, 'zakupy')
  if (!g.isOnline(p.id)) return
  g.toast(p, msg(text, {zwrot: d.paid + d.cut}))
  pushPhone(g, p)
}

export function pickUp(g: Game, p: Player, id: number): void {
  const d = g.world.deliveries.get(id)
  if (!d || d.player !== p.id) return refuse('Nie ma takiej paczki')
  if (d.state !== 'czeka') refuse('Kurier jeszcze jedzie')
  if (p.riding !== null || p.auto !== null || p.statek !== null) refuse('Najpierw wysiądź')
  if (distance(p.x, p.y, d.x, d.y) > REACH + 0.8) refuse('Paczka leży pod drzwiami, trzeba podejść')
  const item = ITEMS.get(d.item)
  if (!item || (!item.once && owns(p, item))) {
    sendBack(g, d, 'To już masz, paczka wraca. Zwrot: {zwrot:zl}.')
    return
  }
  g.world.removeDelivery(d)
  // Prowizja dopiero teraz: za zwróconą paczkę sklep nie może zarobić
  const shop = g.world.buildings.get(d.shop)
  if (shop) payOwner(g, shop, p, d.cut)
  giveItem(g, p, item, d.count)
  g.bump(p, 'zakupy')
  pushPhone(g, p)
}

// --- Kurier ---

/** Droga pod dom: pole ulicy najbliżej drzwi i drugie, kilkadziesiąt pól wcześniej. Null, gdy nie ma ulicy. */
export function approach(g: Game, d: Point): {from: Point; to: Point} | null {
  const w = g.world
  const [hx, hy] = [Math.floor(d.x), Math.floor(d.y)]
  let to: Point | null = null
  let near = 7
  for (let x = hx - 5; x <= hx + 5; x++) {
    for (let y = hy - 5; y <= hy + 5; y++) {
      const far = distance(x + 0.5, y + 0.5, d.x, d.y)
      if (far < near && carMask(w, x, y)) [to, near] = [{x, y}, far]
    }
  }
  if (!to) return null
  const seen = new Set([tileKey(to.x, to.y)])
  let ring: Point[] = [to]
  let from = to
  for (let i = 0; i < VAN_WAY && ring.length; i++) {
    from = ring[Math.floor(g.random() * ring.length)]!
    const next: Point[] = []
    for (const q of ring) {
      const mask = carMask(w, q.x, q.y)
      for (const dir of DIRS) {
        if (!hasDir(mask, dir)) continue
        const n = {x: q.x + DX[dir], y: q.y + DY[dir]}
        const key = tileKey(n.x, n.y)
        if (seen.has(key) || !w.road(n.x, n.y)) continue
        seen.add(key)
        next.push(n)
      }
    }
    ring = next
  }
  return from === to ? null : {from, to}
}

function drop(g: Game, d: Delivery): void {
  vans.get(g)?.delete(d.id)
  if (d.state === 'czeka' || !g.world.deliveries.has(d.id)) return
  d.state = 'czeka'
  d.arrives = g.time
  g.world.touch('przesylka', d)
  g.out.chunk(chunkAt(d.x, d.y), 'efekt', {t: 'kurier', x: d.x, y: d.y, to: d.player})
  const p = g.sessions.get(d.player)?.player
  if (!p) return
  g.toast(p, msg('Puk, puk! Paczka pod drzwiami, a w niej: {co}', {co: msg(ITEMS.get(d.item)?.name ?? d.item)}), 'dobrze')
  pushPhone(g, p)
}

function drive(g: Game, d: Delivery): void {
  const all = vans.get(g) ?? new Map<number, number>()
  vans.set(g, all)
  const deadline = all.get(d.id)
  if (deadline !== undefined) {
    if (g.time >= deadline) drop(g, d)
    return
  }
  if (g.time < d.arrives - VAN_MS) return
  const way = approach(g, d)
  const van = way && dispatchAuto(g, 'kurier', 'kurier', way.from, way.to, () => drop(g, d))
  all.set(d.id, van ? Math.max(g.time, d.arrives) + LATE_MS : d.arrives)
}

/** Co sekundę: paczki pakują się, jadą i czekają pod budynkiem */
export function stepDeliveries(g: Game): void {
  stepTills(g)
  if (g.tick % 600 === 0) stepMarket(g)
  for (const d of g.world.deliveries.values()) {
    // Kto sprzedał albo zburzył dom, temu kurier nie ma gdzie zapukać
    if (g.world.buildings.get(d.to)?.owner !== d.player) sendBack(g, d, 'Nie było gdzie zapukać, paczka wraca. Zwrot: {zwrot:zl}.')
    else if (d.state === 'pakowanie') {
      if (g.time < d.leaves) continue
      d.state = 'w-drodze'
      g.world.touch('przesylka', d)
      const p = g.sessions.get(d.player)?.player
      if (p) pushPhone(g, p)
    } else if (d.state === 'w-drodze') drive(g, d)
    else if (g.time - d.arrives > PARCEL_MS) sendBack(g, d, 'Nikt nie odebrał paczki, więc wróciła. Zwrot: {zwrot:zl}.')
  }
}
