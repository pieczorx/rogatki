import {hornRange, payLevel, upgradeCost} from '../../shared/balance.ts'
import {shoutRange} from '../../shared/dzialanie.ts'
import {chunkAt, clamp, distance, type Point, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {headTile} from '../../shared/motion.ts'
import type {CrossingCategory} from '../../shared/protocol.ts'
import {polaPrzejazdu} from '../../shared/przejazdy.ts'
import {losujAuto} from '../../shared/sekrety/scenki.ts'
import {coords} from '../../shared/wspolrzedne.ts'
import type {Game} from '../game.ts'
import type {Obstacle, Player, Train} from '../types.ts'
import {advanceOrders, trainCrashed} from '../do/orders.ts'
import {zamknijRogatki} from './autobusy.ts'
import {calm, delayed, shoutAtPigeons} from './events.ts'
import {krzyk, pociagJedzie} from './misje.ts'
import {poZderzeniuNaPrzejezdzie, zatrabil} from './sekrety/pociagi.ts'
import {zapalMieszkanca} from './plonace.ts'

/** Szansa, że ktoś wjedzie pod zamykający się szlaban, na jeden przejazd pociągu */
const RISK: Record<CrossingCategory, number> = {D: 0.2, C: 0.13, B: 0.1, A: 0.035, W: 0}
const REPAIR = 60
/** Tyle sekund zostaje na trąbienie, gdy ktoś wjedzie pod szlaban: szybki pociąg dłużej hamuje, więc dostaje więcej */
const escape = (top: number): number => 2.2 + top / 7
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

/** Tyle mija między dwoma kierowcami, których stawia się na pewno: kto się uczy, ten nie ma dostać rachunku z każdego przejazdu */
const LEKCJA_MS = 40_000
/** Z tylu pól od przejazdu widać, że ktoś tu czeka, żeby pomóc */
const CZEKA = 12
/** Tyle razy pewny kierowca staje przed cudzym pociągiem: rachunek za wypadek płaci przecież ktoś, kto o niczym nie wie */
const NA_CUDZYM = 3
const lekcja = new WeakMap<Player, {kiedy: number; cudze: number}>()

/**
 * Kto jeszcze nikogo nie uratował, ten ma kogo ratować na każdym kursie, dopóki mu się nie uda: gdy sam prowadzi pociąg albo
 * stoi przy przejeździe. Przy cudzych pociągach gra pomaga tak tylko kilka razy. Inaczej cel o kierowcy zależałby od losu i zatrzymywał wszystkie następne.
 */
function naPierwszyRatunek(g: Game, t: Train, c: Point): boolean {
  const uczen = (p: Player | undefined): boolean => {
    if (!p || p.stats.uratowani) return false
    const byla = lekcja.get(p) ?? {kiedy: -Infinity, cudze: 0}
    const cudzy = t.owner !== p.id
    if (g.time - byla.kiedy < LEKCJA_MS || (cudzy && byla.cudze >= NA_CUDZYM)) return false
    lekcja.set(p, {kiedy: g.time, cudze: byla.cudze + Number(cudzy)})
    return true
  }
  if (t.driver?.kind === 'gracz') return uczen(g.world.players.get(t.driver.id))
  for (const id of g.sessions.keys()) {
    const p = g.world.players.get(id)
    if (p && p.riding === null && distance(p.x, p.y, c.x, c.y) < CZEKA && uczen(p)) return true
  }
  return false
}

/** Przejazdy, które pociąg ma już wylosowane na tym kursie */
const drawn = new WeakMap<Train, Set<number>>()

/** Pociąg dojeżdża do tego pola. Każdy przejazd losuje dokładnie raz na kurs, z daleka, żeby był czas zatrąbić. */
export function lookAhead(g: Game, t: Train, tile: Point, far: number, seconds: number, top: number): void {
  const key = tileKey(tile.x, tile.y)
  const c = g.world.crossings.get(key)
  if (!c) return
  if (t.layer === 'tram') {
    // Tramwaj ma krótką drogę hamowania, więc nikt przed nim nie utknie: rogatki tylko zatrzymują ruch, z obu stron torów naraz
    for (const q of polaPrzejazdu(g.world, tile.x, tile.y)) zamknijRogatki(g, tileKey(q.x, q.y))
    return
  }
  zamknijRogatki(g, key)
  const seen = drawn.get(t) ?? new Set()
  if (seen.has(key)) return
  // Na szerokiej drodze przejazd ma kilka pól, a pecha ma się tylko raz
  for (const q of polaPrzejazdu(g.world, tile.x, tile.y)) seen.add(tileKey(q.x, q.y))
  drawn.set(t, seen)
  pociagJedzie(g, t, key, seconds)
  // Tuż przed pociągiem nikt nie wjeżdża: tu nie byłoby jak zareagować
  if (far < 4 || seconds < escape(top) || g.world.obstacles.has(key)) return
  const owner = g.world.players.get(t.owner)
  if (owner) g.bump(owner, 'przejazdy')
  const crowd = clamp((g.world.townNear(c.x, c.y, 12)?.population ?? 20) / 200, 0.6, 1.8)
  if (c.category === 'W') return
  // Zdarzenie losuje się zawsze, także gdy i tak jest pewne: kolejne pociągi mają mieć te same szanse co bez tej reguły
  const pech = g.random() <= RISK[c.category] * crowd * (c.sign ? 0.55 : 1)
  if (!pech && !naPierwszyRatunek(g, t, c)) return
  put(g, {
    x: c.x,
    y: c.y,
    kind: 'auto',
    variant: losujAuto(g.random()),
    // Między pełnymi rogatkami trudniej wpaść na to, że szlaban się łamie
    nerve: (c.category === 'A' || c.category === 'B' ? 3 : 2) - (c.sign ? 1 : 0),
    until: g.time + WAKE_MS,
    by: null
  })
}

export const forget = (t: Train, key?: number): void => void (key === undefined ? drawn.delete(t) : drawn.get(t)?.delete(key))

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
    g.experience(who, 6, 'przygody')
    advanceOrders(g, who, order => order.kind === 'kierowcy')
  }
}

/** Śnieżka albo pomidor w okno samochodu też daje do myślenia */
export function startle(g: Game, p: Player, x: number, y: number): void {
  for (const o of g.world.obstacles.values()) if (distance(o.x + 0.5, o.y + 0.5, x, y) < 1.2) frighten(g, o, 1, p)
}

export function honk(g: Game, t: Train, who: Player | null): void {
  const spot = g.trainSpot(t)
  g.out.chunk(chunkAt(spot.x, spot.y), 'efekt', {t: 'trabi', train: t.id, x: spot.x, y: spot.y})
  const loud = t.cars[0]?.upgrades?.includes('trabka') ? 2 : 1
  const range = hornRange(t.motion.v, loud > 1)
  for (const o of g.world.obstacles.values()) {
    if (distance(o.x + 0.5, o.y + 0.5, spot.x, spot.y) <= range) frighten(g, o, loud, who)
  }
  if (!who) return
  calm(g, who, spot.x, spot.y, 4, 2)
  zatrabil(g, t, who)
}

/** Krzyk z pobocza działa mocniej niż trąbienie, bo ktoś wreszcie mówi, co zrobić */
export function shout(g: Game, p: Player): boolean {
  let heard: Obstacle['kind'] | null = null
  const reach = shoutRange(p.items)
  for (const o of g.world.obstacles.values()) {
    if (distance(o.x + 0.5, o.y + 0.5, p.x, p.y) > reach) continue
    heard = o.kind
    frighten(g, o, 2, p)
  }
  krzyk(g, p)
  // Uwięziony kierowca obok gołębi nie zagłusza krzyku: jeden krzyk słyszą wszyscy
  const birds = shoutAtPigeons(g, p)
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {
    t: 'krzyk',
    player: p.id,
    text: heard === 'krowa' ? 'SIO Z TORÓW!' : heard ? 'WYŁAM SZLABAN!' : birds ? 'A KYSZ!' : 'Halo?!'
  })
  return heard !== null || birds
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
  if (o.kind === 'auto') {
    trainCrashed(g, t)
    zapalMieszkanca(g, o)
    if (owner) delayed(g, owner)
  }
  const bill = o.kind === 'krowa' ? 0 : Math.round(REPAIR * (shield ? 0.3 : 1) * (1 + 0.15 * payLevel(owner?.level ?? 1)))
  if (owner && bill) {
    const paid = Math.min(bill, Math.max(0, owner.money))
    g.earn(owner, -paid, 'kary')
    const lepszy = c && c.accidents > 1 ? upgradeCost(c.category) : null
    if (g.isOnline(owner.id))
      g.toast(
        owner,
        // Przy drugim wypadku w tym samym miejscu rachunek ma już podpowiadać, co z nim zrobić
        c && lepszy
          ? msg('{pociag}: {n}. auto na przejeździe {gdzie}. Naprawa {koszt:zl}, a lepszy przejazd kosztuje {cena:zl}.', {
              pociag: t.name,
              n: c.accidents,
              gdzie: coords(c.x, c.y),
              koszt: paid,
              cena: lepszy.cost
            })
          : msg('{pociag}: auto na przejeździe. Naprawa {koszt:zl}.', {pociag: t.name, koszt: paid}),
        'zle'
      )
  }
  g.out.chunk(chunkAt(o.x, o.y), 'efekt', {t: 'bum', x: o.x, y: o.y, train: t.id, kind: o.kind, variant: o.variant})
  poZderzeniuNaPrzejezdzie(g, t, o)
}

/** Raz na sekundę: zatrudnieni maszyniści trąbią, a zagapieni kierowcy powoli dochodzą do siebie */
export function stepCrossings(g: Game): void {
  if (!g.world.obstacles.size) return
  for (const t of g.world.trains.values()) {
    if (t.driver?.kind !== 'maszynista' || t.motion.v === 0) continue
    const head = headTile(t.motion)
    for (const o of g.world.obstacles.values()) {
      if (distance(o.x, o.y, head.x, head.y) <= hornRange(t.motion.v) && g.random() < 0.75) {
        honk(g, t, null)
        break
      }
    }
  }
  for (const o of g.world.obstacles.values()) if (o.until <= g.time) frighten(g, o, o.nerve, null)
}

export const placeCow = (g: Game, p: Player, x: number, y: number): void =>
  put(g, {x, y, kind: 'krowa', variant: Math.floor(g.random() * 1000), nerve: 3, until: g.time + WAKE_MS, by: p.id})
