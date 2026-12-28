import {START_MONEY} from '../shared/balance.ts'
import {wardrobeWith} from '../shared/catalog/rzeczy.ts'
import {goalAt, goalBefore, goalId} from '../shared/goals.ts'
import {type Msg, msg} from '../shared/i18n/tlumacz.ts'
import type {Store} from './store.ts'
import {freshHobby, type Player} from './types.ts'

/** Podnosimy, gdy generator albo zasady zmienią się tak, że starej mapy nie da się już używać */
export const WORLD_VERSION = 2

/** Ile gotówki przechodzi do nowego świata: dziękujemy za stary, ale nikt nie zaczyna z fortuną */
export const carriedMoney = (old: number): number => START_MONEY + Math.min(5000, Math.max(0, Math.round(old * 0.05)))

/** Co zostaje graczowi: kim jest, czego się nauczył i co nazbierał do albumu. Mapa, tabor i budynki zostają w starym świecie. */
export function carryOver(old: Player): Player {
  const now = {...freshHobby(), ...old}
  const {id, key, name, look, country, xp, level, seen, gear, gears, fish, album, pages, titles, title, wardrobe} = now
  return {
    ...freshHobby(),
    id,
    key,
    name,
    look,
    ...(country !== undefined && {country}),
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

/** Lista celów się zmienia, a gracz ma zostać przy swoim. Stare zapisy znają tylko jego numer na poprzedniej liście. */
export function findGoal(p: Player): void {
  p.cel ??= goalBefore(p.goal)
  p.goal = goalAt(p.cel)
}

/** Stary świat trafia do pliku obok, a w bazie zostają sami gracze. Zwraca true, gdy zaczęto od nowa. */
export function moveToNewWorld(store: Store): boolean {
  if (store.meta('ziarno') === null || Number(store.meta('swiat') ?? 1) >= WORLD_VERSION) return false
  const players = store.all<Player>('gracz').map(carryOver)
  store.startOver(players, WORLD_VERSION)
  return true
}
