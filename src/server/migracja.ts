import {START_MONEY} from '../shared/balance.ts'
import {wardrobeWith} from '../shared/catalog/rzeczy.ts'
import {distance} from '../shared/geo.ts'
import {goalAt, goalBefore, goalId, GOALS} from '../shared/goals.ts'
import {type Msg, msg} from '../shared/i18n/tlumacz.ts'
import type {Store} from './store.ts'
import {freshHobby, type Player, type Station} from './types.ts'
import type {World} from './world.ts'

/** Podnosimy, gdy generator albo zasady zmienią się tak, że starej mapy nie da się już używać */
export const WORLD_VERSION = 2

/** Ile gotówki przechodzi do nowego świata: dziękujemy za stary, ale nikt nie zaczyna z fortuną */
export const carriedMoney = (old: number): number => START_MONEY + Math.min(5000, Math.max(0, Math.round(old * 0.05)))

/** Co zostaje graczowi: kim jest, czego się nauczył i co nazbierał do albumu. Mapa, tabor i budynki zostają w starym świecie. */
export function carryOver(old: Player): Player {
  const now = {...freshHobby(), ...old}
  const {id, key, name, look, country, xp, level, seen, gear, gears, fish, album, pages, titles, title, wardrobe, nowosci} = now
  return {
    ...freshHobby(),
    id,
    key,
    name,
    look,
    ...(country !== undefined && {country}),
    ...(nowosci && {nowosci}),
    xp,
    level,
    seen,
    gear,
    gears,
    fish,
    album,
    pages,
    titles,
    title,
    wardrobe: wardrobeWith(wardrobe, look),
    money: carriedMoney(old.money),
    x: 0,
    y: 0,
    goal: 0,
    cel: goalId(0),
    stats: {},
    explored: [],
    riding: null,
    auto: null,
    statek: null,
    wanted: null
  }
}

/**
 * Zlecenia i wieści o majątku zapisywały się kiedyś jako gotowe polskie zdania. Wracają do wzoru ze wstawkami,
 * bo tylko taki klient umie przełożyć.
 */
export function unfill(p: Player): void {
  for (const o of p.orders) {
    const {title, task, need, place} = o
    if (typeof title === 'string' && place && title.endsWith(`: ${place.name}`))
      o.title = msg(`${title.slice(0, -place.name.length)}{miasto}`, {miasto: place.name})
    if (typeof task === 'string' && task.includes(` ${need} `)) o.task = msg(task.replace(` ${need} `, ' {n} '), {n: need})
  }
  p.news = p.news.map((text): Msg => {
    const [, imie, cena] = (typeof text === 'string' && /^(.+) kupuje twoją ziemię za ([\d\s]+) zł$/.exec(text)) || []
    return imie && cena ? msg('{imie} kupuje twoją ziemię za {cena:zl}', {imie, cena: Number(cena.replaceAll(/\s/g, ''))}) : text
  })
}

/** Do wersji 0.3 te cele były przed torem. Dziś są za nim, więc kto na nich stał, ominąłby całą pierwszą linię. */
const ONCE_FIRST: readonly string[] = ['kram', 'gacie', 'szalas', 'czynsz']

/** Lista celów się zmienia, a gracz ma zostać przy swoim. Stare zapisy znają tylko jego numer na poprzedniej liście. */
export function findGoal(p: Player): void {
  p.cel ??= goalBefore(p.goal)
  const at = goalAt(p.cel)
  const missed = ONCE_FIRST.includes(p.cel) ? GOALS.slice(0, at).findIndex(g => (p.stats[g.stat] ?? 0) < g.count) : -1
  p.goal = missed < 0 ? at : missed
  p.cel = goalId(p.goal)
}

/**
 * Dawniej jechało się do miejscowości, a dziś do przystanku. Kto czeka albo już jedzie, dostaje przystanek w tej samej
 * miejscowości, najchętniej na trasie swojego pociągu. Bez tego stałby na peronie na zawsze i zajmował miejsce następnym.
 */
export function aimAtStops(w: World): void {
  // Zlecenie liczy gości według miejscowości, więc oni zostają przy swoim
  const guests = new Set([...w.players.values()].flatMap(p => p.orders.filter(o => o.kind === 'goscie').map(o => o.town)))
  const old = (to: number): boolean => w.towns.has(to) && !w.stations.has(to) && !guests.has(to)
  const stopIn = (town: number, from: Station, course: ReadonlySet<number>): Station | undefined =>
    [...w.stations.values()]
      .filter(s => s.town === town && s.layer === from.layer && s !== from)
      .toSorted(
        (a, b) =>
          Number(course.has(b.id)) - Number(course.has(a.id)) || distance(a.x, a.y, from.x, from.y) - distance(b.x, b.y, from.x, from.y)
      )[0]
  for (const s of w.stations.values()) {
    const lost = Object.keys(s.waiting).filter(to => old(Number(to)))
    if (!lost.length) continue
    const course = new Set([...w.trains.values()].filter(t => t.stops.includes(s.id)).flatMap(t => t.stops))
    for (const to of lost) {
      const stop = stopIn(Number(to), s, course)
      if (stop) s.waiting[stop.id] = (s.waiting[stop.id] ?? 0) + s.waiting[to]!
      delete s.waiting[to]
    }
    w.touch('stacja', s)
  }
  for (const t of w.trains.values()) {
    for (const group of t.groups) {
      const from = w.stations.get(group.from)
      const stop = from && old(group.to) ? stopIn(group.to, from, new Set(t.stops)) : undefined
      if (!stop) continue
      group.to = stop.id
      w.touch('pociag', t)
    }
  }
}

/** Stary świat trafia do pliku obok, a w bazie zostają sami gracze. Zwraca true, gdy zaczęto od nowa. */
export function moveToNewWorld(store: Store): boolean {
  if (store.meta('ziarno') === null || Number(store.meta('swiat') ?? 1) >= WORLD_VERSION) return false
  const players = store.all<Player>('gracz').map(carryOver)
  store.startOver(players, WORLD_VERSION)
  return true
}
