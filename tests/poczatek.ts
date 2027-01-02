import {lineOf} from '../src/server/do/pierwsza.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Train} from '../src/server/types.ts'
import {BUILD_RANGE, RUN_SPEED, WALK_SPEED} from '../src/shared/balance.ts'
import {BUILDING_LIST, buildingType} from '../src/shared/catalog/buildings.ts'
import {GARMENT_LIST} from '../src/shared/catalog/ubrania.ts'
import {distance, type Point, tileKey} from '../src/shared/geo.ts'
import {findEpoch, findsIn, pocketWorth} from '../src/shared/finds.ts'
import {FIRST_RAILS, type GoalSpot, GOALS} from '../src/shared/goals.ts'
import {headTile} from '../src/shared/motion.ts'
import {plotAt, plotCorner, priceOf} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

/** Ludzie nie chodzą po sznurku, a przy każdej nowej rzeczy chwilę patrzą, o co chodzi */
const PACE = (WALK_SPEED + RUN_SPEED) / 2
const DETOUR = 1.25
const LOOK_AROUND = 12
const NEW_THING = 25

export interface Way {
  log: string[]
  /** Klucz celu -> minuta, w której się udał */
  at: Record<string, number>
  /** Najdłużej tyle minut minęło bez żadnego nowego celu */
  waited: number
}

/** Ktoś, kto pierwszy raz w życiu widzi tę grę, robi po kolei to, co każe strzałka, a gdy brakuje pieniędzy, zbiera, co leży */
export function onTheWay(seed: number, later: number): Way {
  const g = new TestGame(new Store(':memory:'), seed)
  g.now += later
  const p = g.join('ala')
  p.money = 0
  const began = g.now
  const minute = (): number => (g.now - began) / 60_000
  const log: string[] = []
  const at: Record<string, number> = {}
  let goal = p.goal
  let last = 0
  let waited = 0
  const live = (seconds: number, each?: () => boolean): boolean => {
    let done = false
    for (let left = seconds; left > 0 && !done; left--) {
      done = g.run(1, each)
      for (; goal < p.goal; goal++) {
        const {id} = GOALS[goal]!
        at[id] = minute()
        waited = Math.max(waited, minute() - last)
        last = minute()
        log.push(`${minute().toFixed(1)} min: ${id}, ${p.money} zł, poziom ${p.level}`)
      }
    }
    return done
  }
  const walk = (to: Point): void => {
    const far = distance(p.x, p.y, to.x + 0.5, to.y + 0.5)
    // Po drodze odkrywa się okolicę
    const steps = Math.ceil(far / 20)
    const from = {x: p.x, y: p.y}
    for (let i = 1; i <= steps; i++) {
      live(Math.ceil((far / steps / PACE) * DETOUR))
      g.put(p, Math.floor(from.x + ((to.x - from.x) * i) / steps), Math.floor(from.y + ((to.y - from.y) * i) / steps))
    }
    g.put(p, to.x, to.y)
  }

  const gather = (): boolean => {
    const mine = p.taken.epoch === findEpoch(g.now) ? p.taken.keys : []
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    const spot = findsIn(g.world, g.world.gen.seed, x - 45, y - 45, x + 45, y + 45, g.now)
      .filter(s => !mine.includes(tileKey(s.x, s.y)))
      .toSorted((a, b) => distance(a.x, a.y, x, y) - distance(b.x, b.y, x, y))[0]
    if (!spot) return false
    walk(spot)
    // Zanim się dojdzie, coś mogło zniknąć razem z porą
    g.game.act(p.id, {t: 'zbierz', x: spot.x, y: spot.y})
    live(3)
    return true
  }
  const shop = (type: string): {id: number; x: number; y: number} | undefined =>
    [...g.world.buildings.values()]
      .filter(b => b.type === type)
      .toSorted((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))[0]
  const sell = (): void => {
    if (!pocketWorth(p.pocket)) return
    const kram = shop('kram')!
    walk({x: kram.x, y: kram.y + buildingType('kram').size})
    live(LOOK_AROUND)
    g.do(p, {t: 'sprzedaj-znaleziska', shop: kram.id})
  }
  /** Zbiera, aż starczy razem z tym, co da kram */
  const earn = (need: number): void => {
    while (p.money + pocketWorth(p.pocket) < need && minute() < 60) if (!gather()) live(20)
    if (p.money < need) sell()
  }

  const hut = (): void => {
    const type = BUILDING_LIST.filter(b => b.housing && b.price && b.level === 1).toSorted((a, b) => a.price! - b.price!)[0]!
    const home = g.world.towns.get(g.world.spawnTown!)!
    const plots = home.plots
      .filter(plot => !g.world.buildingsOn(plot).length && !g.world.parcel(plot) && priceOf(g.world, plot) !== null)
      .toSorted((a, b) => priceOf(g.world, a)! - priceOf(g.world, b)!)
    for (const plot of plots) {
      const o = plotCorner(plot)
      const free = Array.from({length: 16}, (_, i) => ({x: o.x + (i % 4), y: o.y + Math.floor(i / 4)})).find(
        q => !g.world.blocked(q.x, q.y) && !g.world.road(q.x, q.y) && plotAt(q.x, q.y) === plot
      )
      if (!free) continue
      earn(type.price! + priceOf(g.world, plot)!)
      walk({x: free.x, y: free.y + 1})
      live(NEW_THING)
      if (g.game.act(p.id, {t: 'budynek', type: type.id, ...free}).ok) return
    }
    throw new Error('Nie ma gdzie postawić pierwszego domu')
  }

  const stop = (): void => {
    const line = lineOf(g.game, p)!
    const one = [line.a, line.b].find(m => m.stop === undefined)!
    earn(one.cost)
    walk({x: one.x, y: one.y + 1})
    live(NEW_THING)
    log.push(`${minute().toFixed(1)} min: przystanek ${one.town} za ${one.cost} zł`)
    g.do(p, {t: 'stacja', layer: 'rail', x: one.x, y: one.y, axis: one.axis})
  }

  const track = (): void => {
    const {path, track: cost} = lineOf(g.game, p)!
    // Od ostatniej leżącej szyny do pierwszej następnej, tak jak podpowiada klient
    const bare = ([x, y]: [number, number]): boolean => !g.world.rail(x, y)
    const way = path.slice(Math.max(0, path.findIndex(bare) - 1), path.findLastIndex(bare) + 2)
    // Pierwsze szyny kładzie się od pierwszej wsi, a potem od tego przystanku, przy którym się stoi
    const near = ([x, y]: [number, number]): number => distance(x, y, p.x, p.y)
    const first = GOALS[p.goal]!.id === 'pierwszy-tor'
    const now = first ? way.slice(0, FIRST_RAILS) : near(way[0]!) < near(way.at(-1)!) ? way : way.toReversed()
    log.push(`${minute().toFixed(1)} min: tor za ${cost} zł, w kieszeni ${p.money} zł`)
    const reach = BUILD_RANGE - 45
    for (let i = 0; i < now.length - 1; i += reach) {
      const part = now.slice(i, i + reach + 1)
      const [x, y] = part[Math.floor(part.length / 2)]!
      walk({x, y})
      for (let tries = 0; tries < 40; tries++) {
        live(8)
        if (g.game.act(p.id, {t: 'tor', layer: 'rail', path: part}).ok) break
        earn(p.money + pocketWorth(p.pocket) + 60)
        walk({x, y})
      }
    }
  }

  const ride = (): void => {
    const t = [...g.world.trains.values()].find(one => one.owner === p.id)!
    const head = headTile(t.motion)
    walk({x: head.x, y: head.y + 1})
    live(NEW_THING)
    g.do(p, {t: 'wsiadz', train: t.id})
    shuttle(g, p, t, seconds => live(seconds))
  }

  const steps: Record<GoalSpot, () => void> = {
    znalezisko: () => void (gather() || live(20)),
    kram: sell,
    ciucholand: () => {
      const cheap = GARMENT_LIST.filter(one => one.slot === 'nogi' && one.price > 0).toSorted((a, b) => a.price - b.price)[0]!
      earn(cheap.price)
      const b = shop('ciucholand')!
      walk({x: b.x, y: b.y + buildingType('ciucholand').size})
      live(NEW_THING)
      g.do(p, {t: 'kup', shop: b.id, item: cheap.id, count: 1})
    },
    dzialka: hut,
    przystanek: stop,
    tor: track,
    pociag: ride,
    stacja: () => undefined,
    wies: () => undefined,
    handel: () => undefined,
    przejazd: () => undefined
  }
  while (!at.pasazerowie && minute() < 60) {
    const {spot} = GOALS[p.goal]!
    // Na czynsz się czeka, a czekać można ze zbieraniem
    if (spot) steps[spot]()
    else if (!gather()) live(20)
    live(1)
  }
  log.push(`po ${minute().toFixed(1)} min: ${p.money} zł, poziom ${p.level}`)
  return {log, at, waited}
}

/** Jeździ tam i z powrotem między dwoma przystankami, aż cel się zaliczy */
function shuttle(g: TestGame, p: Player, t: Train, live: (seconds: number) => void): void {
  const stops = [...g.world.stations.values()].filter(s => s.owner === p.id)
  const goal = p.goal
  for (let trip = 0; trip < 6 && p.goal === goal; trip++) {
    const head = headTile(t.motion)
    const to = stops.toSorted((a, b) => distance(b.x, b.y, head.x, head.y) - distance(a.x, a.y, head.x, head.y))[0]!
    live(20)
    const start = distance(head.x, head.y, to.x, to.y)
    g.game.drive(p.id, {throttle: 1, steer: 0})
    live(4)
    const now = headTile(t.motion)
    if (distance(now.x, now.y, to.x, to.y) >= start) {
      g.game.drive(p.id, {throttle: -1, steer: 0})
      live(3)
      g.game.act(p.id, {t: 'zawroc'})
      g.game.drive(p.id, {throttle: 1, steer: 0})
    }
    for (let i = 0; i < 90; i++) {
      live(1)
      const at = headTile(t.motion)
      const far = distance(at.x, at.y, to.x, to.y)
      if (far < 3) g.game.drive(p.id, {throttle: -1, steer: 0})
      if (t.motion.v === 0 && far < 4) break
      if (t.motion.v === 0) g.game.honk(p.id)
    }
    live(8)
  }
}
