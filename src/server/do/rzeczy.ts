import type {ItemType} from '../../shared/catalog/rzeczy.ts'
import {chunkAt, distance, type Point, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {hospitalBill} from '../../shared/wypadek.ts'
import {buriedAt, buriedEpoch, DIG_REACH, nearestBuried} from '../../shared/zakopane.ts'
import {type Game, refuse} from '../game.ts'
import {startle} from '../sim/crossings.ts'
import {calm} from '../sim/events.ts'
import {shore} from '../sim/seasons.ts'
import type {Player} from '../types.ts'

/** Rzeczy, które robią coś więcej, niż mówi ich mnożnik */

function onFoot(p: Player): void {
  if (p.riding !== null) refuse('Najpierw wysiądź z pociągu')
  if (p.auto !== null) refuse('Najpierw wysiądź z auta')
  if (p.statek !== null) refuse('Najpierw zejdź na ląd')
}

/** Kto zagapił się w pobliżu, ten wraca do życia: `times` razy mocniej niż od śnieżki */
function scare(g: Game, p: Player, reach: number, times: number): void {
  for (const o of g.world.obstacles.values())
    if (distance(o.x + 0.5, o.y + 0.5, p.x, p.y) < reach) for (let i = 0; i < times; i++) startle(g, p, o.x + 0.5, o.y + 0.5)
  calm(g, p, p.x, p.y, reach - 2, times + 1)
}

const SIDES = ['wschód', 'południowy wschód', 'południe', 'południowy zachód', 'zachód', 'północny zachód', 'północ', 'północny wschód']
const sideOf = (dx: number, dy: number): string => SIDES[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]!

/** Oddaje miejsce skarbu; wykopany znika na tę turę tylko dla tej osoby, tak jak znaleziska */
function detect(g: Game, p: Player): Point {
  onFoot(p)
  const epoch = buriedEpoch(g.time)
  if (p.taken.epoch !== epoch) p.taken = {epoch, keys: []}
  const {seed} = g.world.gen
  const spot = nearestBuried(g.world, seed, p.x, p.y, epoch, p.taken.keys) ?? refuse('Cisza. Nawet kapsla tu nie ma.')
  const far = distance(spot.x + 0.5, spot.y + 0.5, p.x, p.y)
  if (far > DIG_REACH) {
    const n = Math.ceil(far)
    g.toast(p, msg('Pika! {n} {n|krok|kroki|kroków}, kierunek: {strona}', {n, strona: msg(sideOf(spot.x + 0.5 - p.x, spot.y + 0.5 - p.y))}))
    return spot
  }
  const {name, price} = buriedAt(spot, seed, epoch)
  p.taken.keys.push(tileKey(spot.x, spot.y))
  g.tell(p, {taken: p.taken})
  g.earn(p, price)
  g.experience(p, 4, 'przygody')
  g.bump(p, 'znaleziska')
  g.toast(p, msg('Wykopane: {co}, {ile:zl}', {co: msg(name), ile: price}), 'dobrze')
  return spot
}

/** Skutek na serwerze. Odmowa pada, zanim cokolwiek się zużyje, a oddany punkt trafia do efektu. */
export const SKUTKI: Partial<Record<string, (g: Game, p: Player) => Point | void>> = {
  gasnica: (g, p) => scare(g, p, 6, 3),
  'armatka-piana': (g, p) => scare(g, p, 6, 3),
  'kiszony-sledz': (g, p) => scare(g, p, 9, 4),
  poduszka: (g, p) => scare(g, p, 4, 1),
  namiot: (_, p) => onFoot(p),
  dywan: (_, p) => onFoot(p),
  wykrywacz: detect,
  lina: (g, p) => {
    onFoot(p)
    if (!g.canSwim(p.x, p.y)) refuse('Lina czeka, aż ktoś wpadnie do wody')
    const dry = shore(g, p.x, p.y) ?? refuse('Brzeg jest za daleko nawet dla liny')
    g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'chlup', x: p.x, y: p.y})
    g.teleport(p, dry.x, dry.y)
  }
}

/** Rzecz wielorazowa potrzebuje chwili przerwy */
export function needRested(g: Game, p: Player, i: ItemType): void {
  const left = (g.sessions.get(p.id)!.ready.get(`co:${i.id}`) ?? 0) - g.time
  if (left > 0) refuse(msg('Jeszcze {s} s odpoczynku', {s: Math.ceil(left / 1000)}))
}

/** Rachunek ze szpitala po odjęciu tego, co załatwia plecak */
export function careFor(g: Game, p: Player): number {
  const bill = hospitalBill(p.money)
  if (!bill) return 0
  if (p.items.apteczka) {
    if (!--p.items.apteczka) delete p.items.apteczka
    g.tell(p, {items: p.items})
    g.toast(p, 'Apteczka zrobiła swoje. Rachunku nie będzie.', 'dobrze')
    return 0
  }
  if (!p.items.polisa) return bill
  g.toast(p, 'Polisa pokryła połowę rachunku. Drugiej połowy dotyczył drobny druk.')
  return Math.round(bill / 2)
}
