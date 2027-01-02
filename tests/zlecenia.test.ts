import {say} from '../src/shared/i18n/tlumacz.ts'
import {beforeEach, describe, expect, it} from 'vitest'
import {guestsArrived, ordersAt} from '../src/server/do/orders.ts'
import {bump} from '../src/server/sim/crossings.ts'
import type {Player} from '../src/server/types.ts'
import {DRIVER_SHARE, LAST_UNLOCK} from '../src/shared/balance.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {DAY_MS} from '../src/shared/climate.ts'
import {appetite, demand, HUNGER_MS, tradePrice, TRADERS, VILLAGE_GOODS} from '../src/shared/handel.ts'
import {haulReward, type Order, ORDER_SLOT_MS, type OrderKind} from '../src/shared/orders.ts'
import {buyFirst, firstLine, type Line, TestGame} from './pomoc.ts'

let g: TestGame
let p: Player
let line: Line

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
  p.money = 50_000
  line = firstLine(g, p)
  g.put(p, line.a.x, line.a.y)
})

/** Czeka, aż na tablicy zawiśnie zlecenie danego rodzaju */
function waitFor(kind: OrderKind): Order {
  for (let i = 0; i < 80; i++) {
    const found = ordersAt(g.game, p, line.a).find(o => o.kind === kind)
    if (found) return found
    g.now += ORDER_SLOT_MS
    g.run(1.1)
  }
  throw new Error(`Nie ma zlecenia ${kind}`)
}
const take = (kind: OrderKind): Order => {
  const {id} = waitFor(kind)
  g.do(p, {t: 'wez-zlecenie', station: line.a.id, id})
  return p.orders.find(o => o.id === id)!
}

/** Ile przez jedno okno tablicy zarobi z maszynistą jeden wagon, który wozi miód z targu do jednej wsi na 150 osób */
function tradeOf(speed: number, cargo: number, far: number): number {
  const window = ORDER_SLOT_MS / 1000
  const trip = (2 * far) / (speed * 0.7) + 30
  const trips = Math.max(1, Math.round(window / trip))
  const each = Math.min((window / trip) * cargo, (TRADERS['targ-krainy']!.rate * window) / 60) / trips
  let [left, sum] = [0, 0]
  for (let i = 0; i < trips; i++) {
    left *= 0.5 ** (ORDER_SLOT_MS / trips / HUNGER_MS)
    for (let k = 0; k < each; k++) sum += tradePrice('miod', far) * demand(left++, appetite(150))
  }
  return sum * (1 - DRIVER_SHARE)
}

describe('zlecenia', () => {
  it('tablica ma trzy kartki, ta sama dla każdego, a naraz bierze się najwyżej trzy', () => {
    const first = g.do(p, {t: 'zlecenia', station: line.a.id}).orders!
    expect(first.length).toBeGreaterThanOrEqual(3)
    expect(ordersAt(g.game, p, line.a).map(o => o.id)).toEqual(first.map(o => o.id))
    for (const o of first.slice(0, 3)) g.do(p, {t: 'wez-zlecenie', station: line.a.id, id: o.id})
    expect(g.refusal(p, {t: 'wez-zlecenie', station: line.a.id, id: first[0]!.id})).toMatch(/Masz już 3 zlecenia.*10\. poziomu/)
    g.do(p, {t: 'porzuc-zlecenie', id: first[0]!.id})
    expect(p.orders).toHaveLength(2)
    expect(g.refusal(p, {t: 'wez-zlecenie', station: line.a.id, id: first[0]!.id})).toMatch(/już/)
  })

  /** Rodzaje kartek, które przewinęły się przez tablicę w kilkanaście godzin */
  const wisialo = (): Set<OrderKind> => {
    const out = new Set<OrderKind>()
    for (let i = 0; i < 60; i++) {
      g.game.time = g.now += ORDER_SLOT_MS
      for (const o of ordersAt(g.game, p, line.a)) out.add(o.kind)
    }
    return out
  }

  it('bez pociągu tablica nie prosi o wożenie, a bez wagonu towarowego o towar', () => {
    line.b.cargo.meble = 200
    // Pierwsza drezyna przyjeżdża sama razem z torem
    g.world.trains.clear()
    const pieszo = wisialo()
    for (const kind of ['goscie', 'tesciowa', 'objazd', 'wspolne', 'towar'] as const) expect(pieszo.has(kind), kind).toBe(false)
    expect(pieszo.size).toBeGreaterThanOrEqual(3)
    buyFirst(g, p, line)
    const drezyna = wisialo()
    expect(drezyna.has('goscie')).toBe(true)
    expect(drezyna.has('towar')).toBe(false)
  })

  it('zlecenie na towar mówi, na którym peronie on leży, i nie chce więcej, niż tam jest', () => {
    const t = buyFirst(g, p, line)
    t.cars.push({...t.cars[0]!, type: VEHICLE_LIST.find(v => v.cargo)!.id})
    line.b.cargo.meble = 9
    const order = waitFor('towar')
    expect(order.place).toEqual({x: line.b.x, y: line.b.y, name: line.b.name})
    expect(order.need).toBeLessThanOrEqual(Math.floor(line.b.cargo.meble))
    expect(say(order.task)).toBe(`Dostarcz ${order.need} sztuk towaru. Meble kupi ${line.a.name}.`)
    // Mebli nikt tu nie kupi, gdy wszystkie przystanki stoją w jednej miejscowości
    line.a.town = line.b.town
    expect(wisialo().has('towar')).toBe(false)
  })

  it('na linii bez tartaku towar przywożą okoliczni, gdy ktoś weźmie kartkę, a branie i porzucanie go nie mnoży', () => {
    p.level = 3
    const t = buyFirst(g, p, line)
    t.cars.push({type: VEHICLE_LIST.find(v => v.cargo)!.id})
    for (let i = 0; i < 10; i++) {
      g.game.time = g.now += ORDER_SLOT_MS
      line.a.cargo = {}
      const card = ordersAt(g.game, p, line.a).find(o => o.kind === 'towar')!
      expect(card.place).toEqual({x: line.a.x, y: line.a.y, name: line.a.name})
      expect(VILLAGE_GOODS.has(card.goods!)).toBe(true)
      expect(say(card.task)).toContain(`kupi ${line.b.name}`)
      expect(line.a.cargo).toEqual({})
    }
    const order = take('towar')
    const goods = order.goods!
    expect(line.a.cargo).toEqual({[goods]: order.need})
    g.do(p, {t: 'porzuc-zlecenie', id: order.id})
    // Kto wziął i porzucił, ten czeka na nowe kartki, a potem zastaje stertę, a nie obietnicę kolejnej
    for (const s of [line.a, line.b]) expect(ordersAt(g.game, p, s).some(o => o.kind === 'towar')).toBe(false)
    p.orderLog = []
    const again = take('towar')
    expect(again.goods).toBeUndefined()
    expect(line.a.cargo).toEqual({[goods]: order.need})
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    expect(g.run((again.until - g.now) / 1000 - 1, () => p.stats.zlecenia === 1)).toBe(true)
  })

  it('za towar płacą tym więcej, im wyższy poziom, tyle co za inne kartki, ale mniej, niż w tym czasie daje zwykły handel', () => {
    const t = buyFirst(g, p, line)
    t.cars.push({type: VEHICLE_LIST.find(v => v.cargo)!.id})
    const pay = (level: number): number => {
      p.level = level
      return waitFor('towar').reward
    }
    const [low, middle, high] = [pay(3), pay(12), pay(30)]
    expect(low).toBeGreaterThanOrEqual(200)
    expect(middle).toBeGreaterThan(low * 1.7)
    expect(high).toBeGreaterThan(middle * 1.8)
    const lady = waitFor('tesciowa').reward
    expect(high).toBeGreaterThan(lady * 0.6)
    expect(high).toBeLessThan(lady * 1.4)

    // Poziomy nie mają końca, a nagroda ma: dalej niż do ostatniej odblokowanej rzeczy nie rośnie
    expect(haulReward(500, 100)).toBe(haulReward(LAST_UNLOCK, 100))
    for (let level = 2; level <= LAST_UNLOCK + 5; level++)
      for (const far of [15, 27, 60, 100, 150, 250, 400, 900, 1800]) {
        const best = Math.max(...VEHICLE_LIST.filter(v => v.cargo && v.level <= level).map(v => tradeOf(v.speed, v.cargo!, far)))
        expect(haulReward(level, far), `poziom ${level}, ${far} pól`).toBeLessThan(best)
      }
  })

  it('goście weselni czekają na peronie i dojeżdżają na miejsce', () => {
    const t = buyFirst(g, p, line)
    const order = take('goscie')
    expect(line.a.waiting[order.town!]).toBeGreaterThanOrEqual(order.need)
    order.until = g.now + 60 * 60_000
    p.level = 3
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    const done = g.run(900, () => p.stats.zlecenia === 1)
    expect(done).toBe(true)
    expect(p.orders).toHaveLength(0)
  })

  it('zbieranie, ryby i kierowcy liczą się do właściwych zleceń, a spóźnione przepadają', () => {
    const order = take('zbior')
    expect(order.group).toBeDefined()
    order.until = g.now + 1000
    g.run(3)
    expect(p.orders).toHaveLength(0)
    expect(p.stats.zlecenia).toBeUndefined()
    expect(g.events('dymek').some(e => say(e[1].text).startsWith('Po czasie'))).toBe(true)
  })

  it('list polecony wystarczy zanieść na miejsce', () => {
    const order = take('kurier')
    const money = p.money
    g.put(p, order.place!.x, order.place!.y)
    g.run(1.1)
    expect(p.stats.zlecenia).toBe(1)
    expect(p.money).toBeGreaterThan(money)
  })

  it('teściowa wsiada na swojej stacji, a po stłuczce wysiada', () => {
    const t = buyFirst(g, p, line)
    const order = take('tesciowa')
    g.do(p, {t: 'wsiadz', train: t.id})
    g.run(1)
    expect(order.aboard).toBe(true)
    const tile = line.path[0]!
    t.motion.v = 1
    bump(g.game, t, {x: tile.x, y: tile.y, kind: 'auto', variant: 1, nerve: 2, until: 0, by: null})
    expect(p.orders).toHaveLength(0)
  })

  it('koncert robi się razem, a nagroda zależy od wkładu', () => {
    buyFirst(g, p, line)
    const order = take('wspolne')
    const ola = g.join('ola')
    ola.orders.push({...order})
    order.until = ola.orders[0]!.until = g.now + DAY_MS
    guestsArrived(g.game, p, order.town!, 90)
    expect(ola.orders[0]!.done).toBe(90)
    const [a, b] = [p.money, ola.money]
    guestsArrived(g.game, ola, order.town!, 40)
    expect(p.stats.zlecenia).toBe(1)
    expect(ola.stats.zlecenia).toBe(1)
    expect(p.money - a).toBeGreaterThan(ola.money - b)
  })
})
