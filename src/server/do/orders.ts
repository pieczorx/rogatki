import {fare, RUN_SPEED} from '../../shared/balance.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {isRegional, VILLAGE_GOODS} from '../../shared/handel.ts'
import {DAY_MS, yearAt} from '../../shared/climate.ts'
import type {FindGroup} from '../../shared/finds.ts'
import {waterOf} from '../../shared/fish.ts'
import {chunkAt, clamp, distance} from '../../shared/geo.ts'
import {type Msg, msg, type Said} from '../../shared/i18n/tlumacz.ts'
import {headingAt, headTile} from '../../shared/motion.ts'
import {levelForMore, taskLimit} from '../../shared/limity.ts'
import {FLAVORS, FORAGE, GROUPS, growth, haulReward, type Order, ORDER_SLOT_MS} from '../../shared/orders.ts'
import {hash, pick, type Random, sequence} from '../../shared/random.ts'
import {bierzeTowar} from '../../shared/surowce.ts'
import {przegrodyOf, wozi} from '../../shared/wagony.ts'
import {type Game, refuse} from '../game.ts'
import {kupi, przyjmie, willBuy} from '../sim/odbiorcy.ts'
import {przystanieDla} from '../sim/promy.ts'
import {wezelOf} from '../sim/wezel.ts'
import {specOf} from '../sim/trains.ts'
import type {Player, Station, Town, Train} from '../types.ts'

const MINUTE = 60_000

/** Miasta, do których da się dojechać z tej stacji, i ich stacje */
function connections(g: Game, s: Station): Map<Town, Station> {
  const out = new Map<Town, Station>()
  const home = g.network.component(s.layer, s.x, s.y)
  for (const other of g.world.stations.values()) {
    if (other.town === null || other.town === s.town || other.layer !== s.layer) continue
    const town = g.world.towns.get(other.town)
    if (town && !out.has(town) && g.network.component(other.layer, other.x, other.y) === home) out.set(town, other)
  }
  return out
}

/** Pociągi gracza, które dojadą na ten przystanek po torach, i statki, które tu dopłyną */
function fleetAt(g: Game, p: Player, s: Station): Train[] {
  const home = g.network.component(s.layer, s.x, s.y)
  return [...g.world.pojazdy()].filter(t => {
    if (t.owner !== p.id || t.layer !== s.layer) return false
    if (t.layer === 'woda') return przystanieDla(g, t)?.includes(s) ?? false
    const head = headTile(t.motion)
    return g.network.component(t.layer, head.x, head.y, headingAt(t.motion, t.motion.seg)) === home
  })
}

interface Freight {
  from: Station
  /** Ile jest tam sztuk, na które ktoś czeka, razem z tymi już w wagonach */
  lies: number
  /** Czego jest najwięcej i gdzie najbliżej to wezmą */
  goods: Goods
  to: Station
  /** Nic jeszcze nie leży: przywiozą, gdy ktoś weźmie kartkę */
  promised?: true
}

/** Tyle bez ociągania weźmie jedna wieś i zmieści jeden wagon w parę kursów */
const PROMISED = 40

/** Najbliższy przystanek z towarem, na który ktoś przy tych torach czeka. Bez wagonu towarowego nie ma o czym mówić. */
function freightFor(g: Game, p: Player, s: Station, fleet: readonly Train[], random: Random): Freight | null {
  const cars = fleet.flatMap(t => t.cars).filter(car => vehicle(car.type).cargo)
  if (!cars.length) return null
  const home = g.network.component(s.layer, s.x, s.y)
  const linked = [...g.world.stations.values()]
    .filter(o => o.layer === s.layer && g.network.component(o.layer, o.x, o.y) === home)
    .sort((a, b) => distance(a.x, a.y, s.x, s.y) - distance(b.x, b.y, s.x, s.y))
  for (const from of linked) {
    let top: {goods: Goods; to: Station} | null = null
    let lies = 0
    // Maszynista wywozi stertę co chwilę, więc liczy się też to, co już z niej wziął
    const pile = {...from.cargo}
    for (const {load, from: at} of cars.flatMap(przegrodyOf))
      if (load && at === from.id) pile[load.goods] = (pile[load.goods] ?? 0) + load.amount
    for (const [goods, n] of Object.entries(pile) as [Goods, number][]) {
      if (n < 5 || !wozi(cars, goods)) continue
      const to = linked
        .filter(o => o !== from && willBuy(g, o, goods, from, p.id))
        .sort((a, b) => distance(a.x, a.y, from.x, from.y) - distance(b.x, b.y, from.x, from.y))[0]
      if (!to) continue
      lies += Math.floor(n)
      if (!top || n > pile[top.goods]!) top = {goods, to}
    }
    if (top) return {from, lies, ...top}
  }
  // Większość linii łączy wsie, a nie tartaki. Tam towar zwożą okoliczni, ale tylko taki, który ktoś na końcu kupi.
  if (s.town === null) return null
  const offers = [...VILLAGE_GOODS].flatMap(goods => {
    if (!wozi(cars, goods)) return []
    const to = linked.find(o => o !== s && willBuy(g, o, goods, s, p.id))
    return to ? [{goods, to}] : []
  })
  return offers.length ? {from: s, lies: PROMISED, promised: true, ...pick(offers, random)} : null
}

/** Własny magazyn bierze towar krain za darmo, więc nikt go tam nie „kupi” */
const ownStore = (g: Game, p: Player, s: Station, goods: Goods): boolean => {
  const w = isRegional(goods) && bierzeTowar(s, goods) ? wezelOf(g, s) : undefined
  return !!w && !kupi(g, p.id, s, goods, undefined) && przyjmie(g, p.id, w, goods, 'magazyn').ile > 0
}

/** Kartki na tablicy tej stacji. Losuje je zegar, więc odświeżanie nic nie daje, a wisi tylko to, co ta osoba może teraz zrobić. */
export function ordersAt(g: Game, p: Player, s: Station): Order[] {
  const slot = Math.floor(g.time / ORDER_SLOT_MS)
  const random = sequence(hash(s.id, slot, g.world.gen.seed))
  const {level} = p
  const more = growth(level)
  const fleet = fleetAt(g, p, s)
  // Bez pociągu na tych torach nie ma czym wozić ani gości, ani teściowej
  const linked = fleet.some(t => specOf(t).seats > 0) ? [...connections(g, s)] : []
  const out: Order[] = []
  const add = (order: Omit<Order, 'id' | 'done' | 'until'>): void => {
    out.push({...order, id: `${s.id}-${slot}-${order.kind}`, done: 0, until: 0, reward: Math.round(order.reward / 10) * 10})
  }

  const makers: (() => void)[] = []
  if (linked.length) {
    makers.push(
      () => {
        const [town, stop] = pick(linked, random)
        const group = pick(GROUPS, random)
        const need = Math.round(clamp((9 + level * 5) * group.size, 8, 140))
        const far = distance(s.x, s.y, stop.x, stop.y)
        add({
          kind: 'goscie',
          title: msg(group.title, {miasto: town.name}),
          task: msg(group.task, {n: need}),
          joke: group.joke,
          need,
          reward: 120 + need * fare(far, 1) * 0.7,
          time: 16 * MINUTE,
          town: town.id,
          place: {x: stop.x, y: stop.y, name: town.name}
        })
      },
      () => {
        const [town, stop] = pick(linked, random)
        const f = FLAVORS.tesciowa
        add({
          kind: 'tesciowa',
          title: msg(f.title, {miasto: town.name}),
          task: f.task,
          joke: f.joke,
          need: 1,
          reward: (160 + distance(s.x, s.y, stop.x, stop.y) * 2) * more,
          time: 10 * MINUTE,
          town: town.id,
          from: s.id,
          place: {x: stop.x, y: stop.y, name: town.name}
        })
      }
    )
    if (linked.length >= 2)
      makers.push(() => {
        const need = Math.min(4, linked.length)
        const f = FLAVORS.objazd
        add({
          kind: 'objazd',
          title: f.title,
          task: msg(f.task, {n: need}),
          joke: f.joke,
          need,
          reward: 130 * need * more,
          time: 16 * MINUTE,
          seen: []
        })
      })
  }
  // Jedna dostawa zalicza każdą taką kartkę, więc naraz ma się jedną i jedną na każde nowe kartki na tablicach
  const hauling = p.orders.some(o => o.kind === 'towar') || p.orderLog.some(id => id.endsWith(`-${slot}-towar`))
  const freight = hauling ? null : freightFor(g, p, s, fleet, sequence(hash(s.id, slot, g.world.gen.seed + 1)))
  const haul =
    freight &&
    (() => {
      const {from, lies, goods, to, promised} = freight
      // Nie więcej, niż już leży na peronie: na tartak nikt nie będzie czekał z zegarkiem w ręku
      const need = Math.round(clamp(12 + level * 4, 5, Math.min(120, lies)))
      const f = FLAVORS.towar
      add({
        kind: 'towar',
        title: f.title,
        task: msg(ownStore(g, p, to, goods) ? f.task : 'Dostarcz {n} sztuk towaru. {towar} kupi {stacja}.', {
          n: need,
          towar: msg(GOODS[goods].name),
          stacja: to.name
        }),
        joke: f.joke,
        need,
        reward: haulReward(level, distance(from.x, from.y, to.x, to.y)),
        time: 16 * MINUTE,
        place: {x: from.x, y: from.y, name: from.name},
        ...(promised && {goods})
      })
    })
  // Kto stoi przy stercie towaru i ma go czym zawieźć, ten zawsze widzi, dokąd
  if (haul && freight.from !== s) makers.push(haul)
  // Szlaban wyłamuje się na przejeździe, więc jakiś musi być w pobliżu
  if (!g.world.crossingGrid.near(s.x, s.y, 40).next().done)
    makers.push(() => {
      const f = FLAVORS.kierowcy
      add({kind: 'kierowcy', title: f.title, task: msg(f.task, {n: 3}), joke: f.joke, need: 3, reward: 260 * more, time: 16 * MINUTE})
    })
  makers.push(
    () => {
      const {season} = yearAt(g.time)
      const groups: Record<typeof season, FindGroup> = {wiosna: 'kwiaty', lato: 'owoce', jesien: 'grzyby', zima: 'las'}
      const group: FindGroup = random() < 0.3 ? 'zguby' : groups[season]
      const need = group === 'zguby' ? 2 : 3 + Math.floor(random() * 2)
      const f = FORAGE[group]
      add({
        kind: 'zbior',
        title: f.title,
        task: msg(f.task, {n: need}),
        joke: f.joke,
        need,
        reward: 70 * need * more,
        time: 12 * MINUTE,
        group
      })
    },
    () => {
      const need = 6 + Math.floor(random() * 5)
      const f = FLAVORS.wyprawa
      add({kind: 'wyprawa', title: f.title, task: msg(f.task, {n: need}), joke: f.joke, need, reward: 32 * need * more, time: 12 * MINUTE})
    },
    () => {
      const f = FLAVORS.zdjecia
      add({kind: 'zdjecia', title: f.title, task: msg(f.task, {n: 2}), joke: f.joke, need: 2, reward: 180 * more, time: 12 * MINUTE})
    },
    () => {
      const towns = [...g.world.towns.values()]
        .map(town => ({town, far: distance(town.x, town.y, s.x, s.y)}))
        .filter(o => o.far > 25 && o.far < 130 && o.town.id !== s.town)
      if (!towns.length) return
      const {town, far} = pick(towns, random)
      const f = FLAVORS.kurier
      add({
        kind: 'kurier',
        title: msg(f.title, {miasto: town.name}),
        task: f.task,
        joke: f.joke,
        need: 1,
        reward: (60 + far * 2.2) * more,
        // Pieszo zdąży tylko ten, kto biegnie
        time: Math.max(1.5, far / (RUN_SPEED * 0.7) / 60) * 1.6 * MINUTE,
        place: {x: town.x, y: town.y, name: town.name}
      })
    }
  )
  if (hasWater(g, s))
    makers.push(() => {
      const need = 2 + Math.floor(random() * 3)
      const f = FLAVORS.ryby
      add({kind: 'ryby', title: f.title, task: msg(f.task, {n: need}), joke: f.joke, need, reward: 80 * need * more, time: 12 * MINUTE})
    })
  shuffle(makers, random)
  if (haul && freight.from === s) makers.unshift(haul)
  // Na stacji, z której coś jeździ, zawsze wisi też coś dla kolei
  for (const make of makers) if (out.length < 3) make()
  const concert = concertFor(g, s, linked)
  if (concert) out.unshift(concert)
  return out
}

function shuffle<T>(list: T[], random: Random): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j]!, list[i]!]
  }
}

const watery = new WeakMap<Station, boolean>()
function hasWater(g: Game, s: Station): boolean {
  let known = watery.get(s)
  if (known === undefined) {
    known = false
    for (let i = 0; i < 90 && !known; i++) {
      const r = Math.sqrt(i / 90) * 45
      known = waterOf(g.world.gen.kind(Math.floor(s.x + Math.cos(i * 2.4) * r), Math.floor(s.y + Math.sin(i * 2.4) * r))) !== null
    }
    watery.set(s, known)
  }
  return known
}

// --- Wspólne zlecenie: koncert ---

interface Concert {
  done: number
  need: number
}

/** Ile razem dowieziono; po restarcie serwera odtwarza się z kartek uczestników */
const concerts = new WeakMap<Game, Map<string, Concert>>()
function concertOf(g: Game, o: Order): Concert {
  let all = concerts.get(g)
  if (!all) concerts.set(g, (all = new Map()))
  let c = all.get(o.id)
  if (!c) all.set(o.id, (c = {done: o.done, need: o.need}))
  return c
}

const CONCERT_SHARE = 3
function concertFor(g: Game, s: Station, linked: [Town, Station][]): Order | null {
  const day = Math.floor(g.time / DAY_MS)
  const found = linked.find(([town]) => hash(town.id, day, g.world.gen.seed) % CONCERT_SHARE === 0)
  const until = (day + 1) * DAY_MS
  if (!found || s.town === null || until - g.time < 4 * MINUTE) return null
  const [town, stop] = found
  const need = 120
  const f = FLAVORS.wspolne
  const order: Order = {
    id: `koncert-${town.id}-${day}`,
    kind: 'wspolne',
    title: msg(f.title, {miasto: town.name}),
    task: msg(f.task, {n: need}),
    joke: f.joke,
    need,
    done: 0,
    reward: 900,
    time: until - g.time,
    until: 0,
    town: town.id,
    place: {x: stop.x, y: stop.y, name: town.name},
    mine: 0
  }
  order.done = concertOf(g, order).done
  return order.done >= need ? null : order
}

// --- Branie i oddawanie ---

export function takeOrder(g: Game, p: Player, stationId: number, id: string): void {
  const s = g.world.stations.get(stationId) ?? refuse('Nie ma takiego przystanku')
  if (distance(p.x, p.y, s.x + 0.5, s.y + 0.5) > 14) refuse('Trzeba podejść do tablicy')
  const n = p.orders.length
  const poziom = levelForMore(taskLimit, p.level, n)
  if (poziom) refuse(msg('Masz już {n} {n|zlecenie|zlecenia|zleceń}. Na więcej naraz trzeba {poziom}. poziomu.', {n, poziom}))
  if (p.orderLog.includes(id) || p.orders.some(o => o.id === id)) refuse('To zlecenie już było twoje')
  const order = ordersAt(g, p, s).find(o => o.id === id) ?? refuse('Ktoś zerwał tę kartkę')
  order.until = g.time + order.time
  p.orders.push(order)
  p.orderLog = [...p.orderLog, id].slice(-12)
  if (order.kind === 'goscie') {
    // Goście już stoją na peronie, bo inaczej trzeba by na nich czekać godzinę
    s.waiting[order.town!] = (s.waiting[order.town!] ?? 0) + order.need
    g.stationsChanged.add(s)
    g.world.touch('stacja', s)
  }
  if (order.goods) {
    // Najwyżej tyle, ile chce kartka: inaczej branie i porzucanie usypałoby darmową górę
    s.cargo[order.goods] = Math.max(s.cargo[order.goods] ?? 0, order.need)
    g.stationsChanged.add(s)
    g.world.touch('stacja', s)
  }
  if (order.kind === 'tesciowa') {
    const t = p.riding === null ? undefined : g.world.trains.get(p.riding)
    if (t && t.motion.v === 0) boardLady(g, p, order, t, s)
  }
  save(g, p)
}

export function dropOrder(g: Game, p: Player, id: string): void {
  const at = p.orders.findIndex(o => o.id === id)
  if (at < 0) refuse('Nie masz takiego zlecenia')
  p.orders.splice(at, 1)
  save(g, p)
}

const save = (g: Game, p: Player): void => {
  g.tell(p, {orders: p.orders})
  g.world.touch('gracz', p)
}

/** Tytuł jako wstawka: sam napis klient wziąłby za nazwę własną i nie przetłumaczył */
const named = ({title}: Order): Said => (typeof title === 'string' ? msg(title) : title)

function lose(g: Game, p: Player, o: Order, why: Msg): void {
  p.orders = p.orders.filter(one => one !== o)
  g.toast(p, why, 'zle')
  save(g, p)
}

function finish(g: Game, p: Player, o: Order): void {
  p.orders = p.orders.filter(one => one !== o)
  const share = o.kind === 'wspolne' ? clamp((o.mine ?? 0) / o.need, 0.15, 1) : 1
  const reward = Math.round(o.reward * share)
  g.earn(p, reward, 'misje')
  g.experience(p, 12 + Math.round(reward / 60), 'misje')
  g.toast(p, msg('{zlecenie}. Zrobione! +{ile:zl}', {zlecenie: named(o), ile: reward}), 'dobrze')
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: 'Zlecenie zrobione!'})
  save(g, p)
  g.bump(p, 'zlecenia')
}

/** Postęp wszystkich pasujących zleceń */
export function advanceOrders(g: Game, p: Player, match: (o: Order) => boolean, n = 1): void {
  if (!p.orders.length) return
  for (const o of p.orders) {
    if (o.until < g.time || !match(o)) continue
    o.done = Math.min(o.need, o.done + n)
    if (o.done >= o.need) finish(g, p, o)
    else save(g, p)
  }
}

// --- To, co dzieje się na torach ---

/** Pasażerowie wysiedli w mieście */
export function guestsArrived(g: Game, owner: Player, town: number, n: number): void {
  if (!owner.orders.length || !g.isOnline(owner.id)) return
  advanceOrders(g, owner, o => o.kind === 'goscie' && o.town === town, n)
  const mine = owner.orders.find(o => o.kind === 'wspolne' && o.town === town && o.until >= g.time)
  if (!mine) return
  const concert = concertOf(g, mine)
  concert.done = Math.min(concert.need, concert.done + n)
  mine.mine = (mine.mine ?? 0) + n
  for (const {player} of g.sessions.values()) {
    const o = player.orders.find(one => one.id === mine.id)
    if (!o) continue
    o.done = concert.done
    if (o.done < o.need) save(g, player)
    else if (o.mine) finish(g, player, o)
    else lose(g, player, o, 'Koncert już pełny. Bez twojej pomocy.')
  }
}

const boardLady = (g: Game, p: Player, o: Order, t: Train, s: Station): void => {
  if (o.aboard || o.from !== s.id || t.driver?.kind !== 'gracz' || t.driver.id !== p.id) return
  o.aboard = true
  g.toast(p, 'Teściowa siedzi. Mówi, że wolniej.')
  save(g, p)
}

/** Pociąg stanął na stacji z kimś za sterami */
export function trainStopped(g: Game, t: Train, s: Station): void {
  const owner = g.world.players.get(t.owner)
  if (!owner?.orders.length || !g.isOnline(owner.id)) return
  for (const o of owner.orders) {
    if (o.kind === 'tesciowa') {
      if (o.aboard && o.town === s.town && owner.riding === t.id) advanceOrders(g, owner, one => one === o)
      else boardLady(g, owner, o, t, s)
    } else if (o.kind === 'objazd' && !o.seen!.includes(s.id)) {
      o.seen!.push(s.id)
      advanceOrders(g, owner, one => one === o)
    }
  }
}

export function trainCrashed(g: Game, t: Train): void {
  const owner = g.world.players.get(t.owner)
  const o = owner?.orders.find(one => one.kind === 'tesciowa' && one.aboard)
  if (owner && o && owner.riding === t.id) lose(g, owner, o, 'Teściowa wysiadła w polu. Walizki też.')
}

/** Co sekundę: spóźnione zlecenia i listy doniesione na miejsce */
export function stepOrders(g: Game): void {
  for (const {player: p} of g.sessions.values()) {
    if (!p.orders.length) continue
    for (const o of p.orders) {
      if (o.until < g.time) lose(g, p, o, msg('Po czasie: {zlecenie}', {zlecenie: named(o)}))
      else if (o.kind === 'kurier' && p.riding === null && distance(p.x, p.y, o.place!.x + 0.5, o.place!.y + 0.5) < 4)
        advanceOrders(g, p, one => one === o)
    }
  }
}
