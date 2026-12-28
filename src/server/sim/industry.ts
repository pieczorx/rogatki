import {stationRoom} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {distance} from '../../shared/geo.ts'
import {DEPOT_ROOM, isRegional, REGION_GOODS, TRADERS} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {budynekPogoda} from '../../shared/skutki.ts'
import type {Game} from '../game.ts'
import {advanceOrders} from '../do/orders.ts'
import type {Building, Player, Station, Train} from '../types.ts'
import {payOut} from './passengers.ts'
import {biomeAt, hungry, sellAt, storeAt} from './rynek.ts'
import {boost} from './towns.ts'

/** Z tylu pól stacja obsługuje fabryki, kopalnie i kurorty */
export const CATCHMENT = 7
const STORE = 120
/** Sztuk na sekundę na wagon */
const LOAD_RATE = 9
/** Gotowe wyroby kupuje każde miasto, surowce tylko ten, kto ich potrzebuje */
const FINISHED: ReadonlySet<Goods> = new Set(['meble', 'stal', 'pierogi', 'bizuteria'])

export function nearestStation(g: Game, b: Building): Station | null {
  const size = buildingType(b.type).size
  let best: Station | null = null
  let bestDistance = CATCHMENT + size / 2
  for (const id of g.world.stationGrid.near(b.x, b.y, CATCHMENT + 2)) {
    const s = g.world.stations.get(id)!
    const d = distance(b.x + size / 2, b.y + size / 2, s.x + 0.5, s.y + 0.5)
    if (s.layer === 'rail' && d <= bestDistance) {
      best = s
      bestDistance = d
    }
  }
  return best
}

/** Budynek koło stacji, który przyjmie ten surowiec */
function consumerAt(g: Game, s: Station, goods: Goods): Building | null {
  for (const id of g.world.buildingGrid.near(s.x, s.y, CATCHMENT + 2)) {
    const b = g.world.buildings.get(id)!
    const type = buildingType(b.type)
    if (!type.needs?.includes(goods) || (b.stock[goods] ?? 0) >= STORE) continue
    if (distance(b.x + type.size / 2, b.y + type.size / 2, s.x + 0.5, s.y + 0.5) <= CATCHMENT + type.size / 2) return b
  }
  return null
}

/** Czy na tej stacji ktoś kupi towar przywieziony ze stacji `from`. Towar krain bierze miejscowość albo własny skład. */
export function wants(g: Game, s: Station, goods: Goods, from: Station | undefined, owner?: number): boolean {
  if (isRegional(goods)) return storeAt(g, s, g.world.players.get(owner ?? -1), goods) !== null || (s.town !== null && hungry(g, s, goods))
  if (FINISHED.has(goods)) return s.town !== null && s.town !== from?.town
  return consumerAt(g, s, goods) !== null
}

/** Co sekundę: kopalnie i fabryki pracują tak szybko, na ile mają ludzi i surowców */
export function stepIndustry(g: Game, dt: number): void {
  for (const id of g.world.industry) {
    const b = g.world.buildings.get(id)!
    const type = buildingType(b.type)
    // Targ nie ma załogi: towar przynoszą okoliczni, a do pociągu idzie to, co nie mieści się na ladzie
    const trader = TRADERS[b.type]
    const makes = trader ? REGION_GOODS[biomeAt(g, b.x, b.y)] : type.makes
    const sky = budynekPogoda(type, g.world.biome(b.x, b.y), g.time, false)
    let made = (trader ? trader.rate / 60 : ((type.rate ?? 0) / 60) * b.staff) * dt * sky
    for (const n of type.needs ?? []) made = Math.min(made, b.stock[n] ?? 0)
    if (made <= 0) continue
    // Szkoła i palmiarnia nic nie robią na sprzedaż, tylko palą w piecu
    if (!makes) {
      for (const n of type.needs ?? []) b.stock[n]! -= made
      g.world.touch('budynek', b)
      continue
    }
    const s = trader && (b.stock[makes] ?? 0) < trader.shelf ? null : nearestStation(g, b)
    if (trader && !s && (b.stock[makes] ?? 0) >= trader.shelf) continue
    // Fabryka przy tej samej stacji bierze towar prosto z peronu: pociąg nie ma tu nic do roboty
    const neighbour = s && consumerAt(g, s, makes)
    const place = neighbour ? neighbour.stock : s ? s.cargo : b.stock
    const room = (s ? Math.max(STORE, stationRoom(s.level)) : STORE) - (place[makes] ?? 0)
    made = Math.min(made, room)
    if (made <= 0) continue
    for (const n of type.needs ?? []) b.stock[n] = (b.stock[n] ?? 0) - made
    const before = Math.floor(place[makes] ?? 0)
    place[makes] = (place[makes] ?? 0) + made
    g.world.touch('budynek', b)
    if (neighbour) g.world.touch('budynek', neighbour)
    if (!s || neighbour) continue
    g.world.touch('stacja', s)
    if (Math.floor(s.cargo[makes]!) !== before) g.stationsChanged.add(s)
  }
}

/** Czy właściciel pociągu ma w tej miejscowości cokolwiek, a więc i skład, do którego wyładuje towar */
function hasDepot(g: Game, owner: number, s: Station): boolean {
  if (s.town === null) return false
  for (const id of g.world.estates.get(owner) ?? []) if (g.world.buildings.get(id)!.town === s.town) return true
  return false
}

/**
 * Własny Meblościan przy stacji to magazyn i zawsze zabiera towary krain. Gdzie indziej do składu jedzie to, czego nikt tu nie kupi,
 * albo wszystko, gdy właściciel tak ustawił.
 */
const keeps = (g: Game, owner: Player, s: Station, goods: Goods, sale: boolean): boolean =>
  (owner.depot[goods] ?? 0) < DEPOT_ROOM &&
  ((isRegional(goods) && storeAt(g, s, owner, goods) !== null) || ((owner.hoard || !sale) && hasDepot(g, owner.id, s)))

/** Towar z wagonu idzie do składu właściciela: z niego buduje się wszędzie */
function store(g: Game, owner: Player, goods: Goods, n: number, last: boolean): void {
  owner.depot[goods] = Math.min(DEPOT_ROOM, (owner.depot[goods] ?? 0) + n)
  g.tell(owner, {depot: owner.depot})
  g.world.touch('gracz', owner)
  if (last && g.ready(owner, 'sklad', 4000))
    g.toast(owner, msg('Do składu: {towar}, razem {n}', {towar: msg(GOODS[goods].name), n: owner.depot[goods]!}), 'dobrze')
}

export function exchangeCargo(g: Game, t: Train, s: Station, dt: number): {earned: number; moved: number} {
  let earned = 0
  let moved = 0
  let delivered = 0
  const owner = g.world.players.get(t.owner)
  for (const car of t.cars) {
    const capacity = vehicle(car.type).cargo
    if (!capacity) continue
    const pace = Math.ceil(LOAD_RATE * dt)
    if (car.load && car.from !== s.id) {
      const {goods} = car.load
      const from = g.world.stations.get(car.from ?? -1)
      const n = Math.min(pace, car.load.amount)
      const sale = wants(g, s, goods, from)
      if (owner && keeps(g, owner, s, goods, sale)) store(g, owner, goods, n, n === car.load.amount)
      else if (!sale) continue
      else if (isRegional(goods)) {
        earned += payOut(g, t, s, sellAt(g, s, goods, n))
        if (owner) g.bump(owner, 'handel', n)
      } else {
        const far = from ? distance(from.x, from.y, s.x, s.y) : 10
        earned += payOut(g, t, s, GOODS[goods].price * n * (0.5 + far / 80))
        const buyer = FINISHED.has(goods) ? null : consumerAt(g, s, goods)
        if (buyer) {
          buyer.stock[goods] = (buyer.stock[goods] ?? 0) + n
          g.world.touch('budynek', buyer)
        } else if (s.town !== null) {
          boost(g, g.world.towns.get(s.town)!, goods, n)
        }
      }
      car.load.amount -= n
      if (car.load.amount <= 0) delete car.load
      moved += n
      delivered += n
      continue
    }
    const held = car.load?.amount ?? 0
    if (held >= capacity) continue
    const goods = car.load?.goods ?? bestCargo(g, t, s)
    if (!goods) continue
    const n = Math.min(pace, capacity - held, Math.floor(s.cargo[goods] ?? 0))
    if (n <= 0) continue
    s.cargo[goods]! -= n
    car.load = {goods, amount: held + n}
    car.from = s.id
    moved += n
    g.stationsChanged.add(s)
  }
  if (delivered && owner) {
    g.bump(owner, 'towary', delivered)
    g.experience(owner, delivered)
    advanceOrders(g, owner, o => o.kind === 'towar', delivered)
  }
  return {earned, moved}
}

/** Najliczniejszy towar na peronie. Maszynista bierze tylko taki, który ktoś na jego trasie kupi. */
function bestCargo(g: Game, t: Train, s: Station): Goods | null {
  let best: Goods | null = null
  for (const goods of Object.keys(s.cargo) as Goods[]) {
    if ((s.cargo[goods] ?? 0) < 1 || (best && s.cargo[best]! >= s.cargo[goods]!)) continue
    if (t.driver?.kind === 'maszynista') {
      const stops = t.stops.map(id => g.world.stations.get(id))
      const hoard = g.world.players.get(t.owner)?.hoard
      if (!stops.some(stop => stop && stop.id !== s.id && (wants(g, stop, goods, s, t.owner) || (hoard && hasDepot(g, t.owner, stop)))))
        continue
    }
    best = goods
  }
  return best
}
