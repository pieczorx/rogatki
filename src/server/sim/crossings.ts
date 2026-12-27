import {chunkAt, clamp, distance, type Point, tileKey} from '../../shared/geo.ts'
import {headTile} from '../../shared/motion.ts'
import type {CrossingCategory} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Crossing, Obstacle, Player, Train} from '../types.ts'

/** Szansa, że ktoś wjedzie pod zamykający się szlaban, na jeden przejazd pociągu */
const RISK: Record<CrossingCategory, number> = {D: 0.2, C: 0.13, B: 0.1, A: 0.035, W: 0}
export const CATEGORIES: readonly CrossingCategory[] = ['D', 'C', 'B', 'A', 'W']
/** Cena wejścia na kolejną kategorię */
export const CROSSING_COST: Record<CrossingCategory, number> = {D: 0, C: 300, B: 900, A: 2500, W: 9000}
export const SIGN_COST = 150
export const COW_COST = 80

const HORN_RANGE = 16
const SHOUT_RANGE = 7
const REPAIR = 60
const STUN_MS = 6000
/** Po tylu sekundach kierowca sam wpada na to, co zrobić */
const WAKE_MS = 25_000

export const obstacleInfo = ({x, y, kind, variant, nerve}: Obstacle) => ({x, y, kind, variant, nerve})

function put(g: Game, o: Obstacle): void {
  g.world.obstacles.set(tileKey(o.x, o.y), o)
  g.out.chunk(chunkAt(o.x, o.y), 'przeszkoda', obstacleInfo(o))
}

function clear(g: Game, o: Obstacle): void {
  g.world.obstacles.delete(tileKey(o.x, o.y))
  g.out.chunk(chunkAt(o.x, o.y), 'bez-przeszkody', o.x, o.y)
}

/** Pociąg właśnie dostał to pole na swoją trasę. Każdy przejazd losuje więc dokładnie raz na kurs. */
export function lookAhead(g: Game, t: Train, tile: Point): void {
  const key = tileKey(tile.x, tile.y)
  const c = g.world.crossings.get(key)
  if (!c || g.world.obstacles.has(key)) return
  const owner = g.world.players.get(t.owner)
  if (owner) g.bump(owner, 'przejazdy')
  const crowd = clamp((g.world.townNear(c.x, c.y, 12)?.population ?? 20) / 200, 0.6, 1.8)
  // Pierwszy przejazd w życiu zawsze ma swojego bohatera, bo na nim uczy się trąbienia
  const first = t.driver?.kind === 'gracz' && !owner?.stats.uratowani && (owner?.stats.przejazdy ?? 0) <= 1
  if (c.category === 'W' || (!first && g.random() > RISK[c.category] * crowd * (c.sign ? 0.55 : 1))) return
  put(g, {
    x: c.x,
    y: c.y,
    kind: 'auto',
    variant: Math.floor(g.random() * 1000),
    // Między pełnymi rogatkami trudniej wpaść na to, że szlaban się łamie
    nerve: (c.category === 'A' || c.category === 'B' ? 3 : 2) - (c.sign ? 1 : 0),
    until: g.time + WAKE_MS,
    by: null
  })
}

function frighten(g: Game, o: Obstacle, by: number, who: Player | null): void {
  o.nerve -= by
  if (o.nerve > 0) {
    g.out.chunk(chunkAt(o.x, o.y), 'przeszkoda', obstacleInfo(o))
    return
  }
  const c = g.world.crossings.get(tileKey(o.x, o.y))
  const barrier = c?.category === 'A' || c?.category === 'B'
  clear(g, o)
  g.out.chunk(chunkAt(o.x, o.y), 'efekt', {
    t: 'wylamany',
    x: o.x,
    y: o.y,
    how: o.kind === 'krowa' ? 'zeszla' : barrier ? 'wylamal' : 'uciekl'
  })
  if (who && o.kind === 'auto') {
    g.bump(who, 'uratowani')
    g.experience(who, 6)
  }
}

export function honk(g: Game, t: Train, who: Player | null): void {
  const spot = g.trainSpot(t)
  g.out.chunk(chunkAt(spot.x, spot.y), 'efekt', {t: 'trabi', train: t.id, x: spot.x, y: spot.y})
  const loud = t.cars[0]?.upgrades?.includes('trabka') ? 2 : 1
  for (const o of g.world.obstacles.values()) {
    if (distance(o.x + 0.5, o.y + 0.5, spot.x, spot.y) <= HORN_RANGE * (loud > 1 ? 1.5 : 1)) frighten(g, o, loud, who)
  }
}

/** Krzyk z pobocza działa mocniej niż trąbienie, bo ktoś wreszcie mówi, co zrobić */
export function shout(g: Game, p: Player): boolean {
  let heard = false
  for (const o of g.world.obstacles.values()) {
    if (distance(o.x + 0.5, o.y + 0.5, p.x, p.y) > SHOUT_RANGE) continue
    heard = true
    frighten(g, o, 2, p)
  }
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'krzyk', player: p.id, text: heard ? 'WYŁAM SZLABAN!' : 'Halo?!'})
  return heard
}

/** Pociąg wjechał w przeszkodę: nikomu nic się nie stało, ale robi się postój i rachunek */
export function bump(g: Game, t: Train, o: Obstacle): void {
  const shield = t.cars[0]?.upgrades?.includes('zderzak') ?? false
  t.motion.v = 0
  t.motion.target = 0
  t.status = 'zderzenie'
  t.waitUntil = g.time + STUN_MS * (shield ? 0.4 : 1)
  g.motionChanged.add(t)
  g.trainsChanged.add(t)
  clear(g, o)
  const c = g.world.crossings.get(tileKey(o.x, o.y))
  if (c && o.kind === 'auto') {
    c.accidents++
    g.world.touchCrossing(c)
    g.out.chunk(chunkAt(c.x, c.y), 'przejazd', g.crossingInfo(c))
  }
  const owner = g.world.players.get(t.owner)
  const bill = o.kind === 'krowa' ? 0 : Math.round(REPAIR * (shield ? 0.3 : 1) * (1 + 0.15 * (owner?.level ?? 1)))
  if (owner && bill) {
    const paid = Math.min(bill, Math.max(0, owner.money))
    g.earn(owner, -paid)
    if (g.isOnline(owner.id)) g.toast(owner, `${t.name}: auto na przejeździe. Naprawa ${paid} zł.`, 'zle')
  }
  g.out.chunk(chunkAt(o.x, o.y), 'efekt', {t: 'bum', x: o.x, y: o.y, train: t.id, kind: o.kind, variant: o.variant})
}

/** Raz na sekundę: zatrudnieni maszyniści trąbią, a zagapieni kierowcy powoli dochodzą do siebie */
export function stepCrossings(g: Game): void {
  if (!g.world.obstacles.size) return
  for (const t of g.world.trains.values()) {
    if (t.driver?.kind !== 'maszynista' || t.motion.v === 0) continue
    const head = headTile(t.motion)
    for (const o of g.world.obstacles.values()) {
      if (distance(o.x, o.y, head.x, head.y) <= HORN_RANGE && g.random() < 0.75) {
        honk(g, t, null)
        break
      }
    }
  }
  for (const o of g.world.obstacles.values()) if (o.until <= g.time) frighten(g, o, o.nerve, null)
}

export function upgradeCost(c: Crossing): {next: CrossingCategory; cost: number} | null {
  const next = CATEGORIES[CATEGORIES.indexOf(c.category) + 1]
  return next ? {next, cost: CROSSING_COST[next]} : null
}

export const placeCow = (g: Game, p: Player, x: number, y: number): void =>
  put(g, {x, y, kind: 'krowa', variant: Math.floor(g.random() * 1000), nerve: 3, until: g.time + WAKE_MS, by: p.id})
