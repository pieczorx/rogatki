import {
  BOARD_RATE,
  DRIVER_SHARE,
  fare,
  OFFLINE_SHARE,
  STATION_SHARE,
  stationReach,
  stationRoom,
  TRAVEL_RATE,
  XP_PER_PASSENGER
} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {yearAt} from '../../shared/climate.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {RESORT_PULL, WANDERLUST} from '../../shared/seasons.ts'
import {TOURIST_FARE} from '../../shared/semafory.ts'
import {skutek} from '../../shared/skutki.ts'
import {guestsArrived, trainStopped} from '../do/orders.ts'
import type {Game} from '../game.ts'
import type {Station, Town, Train} from '../types.ts'
import {bonus, eventNow} from './events.ts'
import {exchangeCargo} from './industry.ts'
import {effectOf} from './skutki.ts'
import {welcomeArrivals} from './towns.ts'
import {specOf, tilesUnder} from './trains.ts'
import {kursyMiejskie} from './tramwaje.ts'
import {sightseers, wanderlust, wonders} from './turysci.ts'

/** Stacja, przy której stoi pociąg: ta, od której dzieli go najmniej pól */
export function stationOf(g: Game, t: Train): Station | null {
  let best: Station | null = null
  let bestDistance = Infinity
  const tiles = tilesUnder(t)
  const head = tiles[0]!
  for (const id of g.world.stationGrid.near(head.x, head.y, specOf(t).length + 8)) {
    const s = g.world.stations.get(id)!
    if (s.layer !== t.layer) continue
    for (const p of tiles) {
      const d = Math.max(Math.abs(p.x - s.x), Math.abs(p.y - s.y))
      if (d <= stationReach(s.level) && d < bestDistance) {
        best = s
        bestDistance = d
      }
    }
  }
  return best
}

/** Ilu gości na minutę przyciąga miasto: kurorty, targi, pomniki. Kurorty żyją latem. */
export function attraction(g: Game, town: Town): number {
  const resorts = RESORT_PULL[yearAt(g.time).season]
  let sum = 0
  for (const id of g.world.townBuildings.get(town.id) ?? []) {
    const type = buildingType(g.world.buildings.get(id)!.type)
    sum += (type.visitors ?? 0) * (type.group === 'kurort' ? resorts : 1)
  }
  return sum
}

const waitingAt = (s: Station): number => Object.values(s.waiting).reduce((a, b) => a + b, 0)

/** Co sekundę: ludzie wychodzą na stacje. Każdy chce tam, dokąd z tej stacji da się dojechać. */
export function spawnPassengers(g: Game, dt: number): void {
  const w = g.world
  const reachable = new Map<string, Set<number>>()
  const perTown = new Map<number, number>()
  const network = new Map<Station, string>()
  /** Stacje przy cudach w każdej sieci */
  const sights = new Map<string, Station[]>()
  /** Przystanki tramwajowe jednej miejscowości w jednej sieci */
  const city = new Map<string, Station[]>()
  for (const s of w.stations.values()) {
    const wonder = wonders(g, s) > 0
    if (!wonder && (s.town === null || !w.towns.has(s.town))) continue
    const key = `${s.layer}${g.network.component(s.layer, s.x, s.y)}`
    network.set(s, key)
    if (wonder) {
      const list = sights.get(key)
      if (list) list.push(s)
      else sights.set(key, [s])
    }
    if (s.town === null || !w.towns.has(s.town)) continue
    if (s.layer === 'tram') {
      const here = city.get(`${key} ${s.town}`)
      if (here) here.push(s)
      else city.set(`${key} ${s.town}`, [s])
    }
    const towns = reachable.get(key)
    if (towns) towns.add(s.town)
    else reachable.set(key, new Set([s.town]))
    perTown.set(s.town, (perTown.get(s.town) ?? 0) + s.level)
  }
  const pull = new Map<number, number>()
  const festival = eventNow(g, 'festyn')?.town ?? null
  const season = WANDERLUST[yearAt(g.time).season]
  const pullOf = (id: number): number => {
    let p = pull.get(id)
    if (p === undefined) {
      const town = w.towns.get(id)!
      pull.set(id, (p = Math.max(5, town.population) ** 0.6 + attraction(g, town) * 2.5))
      // Na festyn chce każdy, choćby miał tam trzy przesiadki
      if (id === festival) pull.set(id, (p = p * 4 + 60))
    }
    return p
  }
  for (const [s, key] of network) {
    const home = s.town === null ? undefined : w.towns.get(s.town)
    const free = stationRoom(s.level) - waitingAt(s)
    if (free <= 0) continue
    const targets = [...(reachable.get(key) ?? [])].filter(id => id !== s.town)
    const weights = targets.map(id => {
      const to = w.towns.get(id)!
      return pullOf(id) / (1 + distance(s.x, s.y, to.x, to.y) / 250)
    })
    // Pod cudem świata stoją ci, którzy już go widzieli i chcą do domu, najlepiej daleko
    const guests = wonders(g, s)
    // W zamieć z domu wychodzą tylko ci, którzy muszą
    const mood = season * skutek('turysci', w.biome(s.x, s.y), g.time)
    if (guests)
      targets.forEach((id, i) => (weights[i] = weights[i]! * wanderlust(distance(s.x, s.y, w.towns.get(id)!.x, w.towns.get(id)!.y))))
    else {
      for (const to of sights.get(key) ?? []) {
        targets.push(sightseers(to))
        weights.push(wonders(g, to) * 2.5 * wanderlust(distance(s.x, s.y, to.x, to.y)))
      }
    }
    for (const {to, weight} of kursyMiejskie(city.get(`${key} ${s.town}`) ?? [], s)) {
      if (targets.includes(sightseers(to))) continue
      targets.push(sightseers(to))
      weights.push(weight)
    }
    if (!targets.length) continue
    const total = weights.reduce((a, b) => a + b, 0)
    // Kurort na końcu linii sam wyciąga ludzi z domów
    const lure = Math.min(3, 1 + total / 120)
    const locals = home ? home.population * TRAVEL_RATE * lure * mood * (s.level / perTown.get(home.id)!) : 0
    const amount = ((locals + guests * mood) / 60) * dt
    let n = Math.min(free, Math.floor(amount + g.random()))
    if (!n) continue
    for (let i = 0; i < 3 && n > 0; i++) {
      let roll = g.random() * total
      let at = 0
      while (at < targets.length - 1 && (roll -= weights[at]!) > 0) at++
      const part = i === 2 ? n : Math.ceil(n / 2)
      s.waiting[targets[at]!] = (s.waiting[targets[at]!] ?? 0) + part
      n -= part
    }
    g.stationsChanged.add(s)
    w.touch('stacja', s)
  }
}

interface Stop {
  station: Station
  earned: number
  people: number
}
const stopping = new WeakMap<Train, Stop>()

/** Zarobek z kursu dla właściciela pociągu, po udziałach maszynisty i stacji */
export function payOut(g: Game, t: Train, s: Station, gross: number): number {
  const owner = g.world.players.get(t.owner)
  if (!owner) return 0
  let net = gross * bonus(g, owner.id, s.town, specOf(t).lead.traction === 'para')
  if (t.driver?.kind === 'maszynista') net *= 1 - DRIVER_SHARE * (1 - effectOf(g, 'maszynisci', s.x + 0.5, s.y + 0.5, t.owner))
  // Bez nadzoru większość jedzie na gapę
  if (!g.isOnline(t.owner)) net *= OFFLINE_SHARE
  const host = s.owner === t.owner ? undefined : g.world.players.get(s.owner)
  if (host) {
    g.earn(host, net * STATION_SHARE)
    net *= 1 - STATION_SHARE
  }
  net = Math.round(net)
  g.earn(owner, net)
  g.bump(owner, 'zarobek', net)
  t.earned += net
  return net
}

/** Wsiadanie i wysiadanie na postoju, po trochu, żeby było je widać */
export function exchange(g: Game, t: Train, dt: number): void {
  if (t.motion.v > 0 || !t.driver || t.status === 'zderzenie') {
    finish(g, t)
    return
  }
  if (t.status !== 'stacja') return
  let stop = stopping.get(t)
  if (!stop) {
    const station = stationOf(g, t)
    if (!station) return
    stop = {station, earned: 0, people: 0}
    stopping.set(t, stop)
    trainStopped(g, t, station)
  }
  const s = stop.station
  if (!g.world.stations.has(s.id)) {
    stopping.delete(t)
    return
  }
  const spec = specOf(t)
  let doors = Math.ceil(spec.doors * BOARD_RATE * dt)
  let moved = 0

  for (const group of t.groups) {
    const tourist = group.to < 0
    // Stację przy cudzie ktoś mógł w międzyczasie zburzyć: wycieczka wysiada, gdzie popadnie
    const lost = tourist && !g.world.stations.has(-group.to)
    if ((group.to !== s.town && group.to !== sightseers(s) && !lost) || doors <= 0) continue
    const n = Math.min(group.count, doors)
    const from = g.world.stations.get(group.from)
    const far = from ? distance(from.x, from.y, s.x, s.y) : 10
    // Kto jedzie z przystanku na przystanek pod domem, ten nie jest turystą
    const holiday = !lost && ((tourist && wonders(g, s) > 0) || (from !== undefined && wonders(g, from) > 0))
    stop.earned += lost ? 0 : payOut(g, t, s, fare(far, spec.comfort) * n * (holiday ? TOURIST_FARE : 1))
    group.count -= n
    doors -= n
    moved += n
    stop.people += n
    const owner = g.world.players.get(t.owner)
    if (owner) {
      g.experience(owner, n * XP_PER_PASSENGER)
      g.bump(owner, 'pasazerowie', n)
      if (!tourist) guestsArrived(g, owner, group.to, n)
    }
    if (!tourist) welcomeArrivals(g, g.world.towns.get(group.to)!, n)
  }
  if (moved) t.groups = t.groups.filter(group => group.count > 0)

  if (!moved) {
    report(g, t, stop)
    let free = spec.seats - t.groups.reduce((sum, group) => sum + group.count, 0)
    const served = t.driver.kind === 'maszynista' ? new Set(t.stops.flatMap(id => [g.world.stations.get(id)?.town, -id])) : null
    const queue = Object.entries(s.waiting)
      .map(([town, n]) => [Number(town), n] as const)
      .filter(([town]) => !served || served.has(town))
      .sort((a, b) => b[1] - a[1])
    for (const [town, n] of queue) {
      const take = Math.min(n, free, doors)
      if (take <= 0) break
      const same = t.groups.find(group => group.from === s.id && group.to === town)
      if (same) same.count += take
      else t.groups.push({from: s.id, to: town, count: take})
      if (n === take) delete s.waiting[town]
      else s.waiting[town] = n - take
      free -= take
      doors -= take
      moved += take
    }
    if (moved) g.stationsChanged.add(s)
  }

  const cargo = exchangeCargo(g, t, s, dt)
  stop.earned += cargo.earned
  if (!moved && !cargo.moved) {
    finish(g, t)
    return
  }
  // Maszynista czeka, aż wszyscy wsiądą
  if (t.driver.kind === 'maszynista') t.waitUntil = Math.max(t.waitUntil, g.time + 900)
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
  s.served = (s.served ?? 0) + moved
  g.world.touch('stacja', s)
}

function finish(g: Game, t: Train): void {
  const stop = stopping.get(t)
  if (!stop) return
  if (t.motion.v > 0 || !t.driver) stopping.delete(t)
  report(g, t, stop)
}

/** Jeden napis z zarobkiem, gdy wszyscy wysiądą, zamiast kilkunastu małych */
function report(g: Game, t: Train, stop: Stop): void {
  if (!stop.earned) return
  const {x, y} = stop.station
  g.out.chunk(chunkAt(x, y), 'efekt', {t: 'zarobek', x, y, amount: stop.earned, people: stop.people, player: t.owner})
  stop.earned = 0
  stop.people = 0
}
