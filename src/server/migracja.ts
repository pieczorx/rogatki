import {START_MONEY} from '../shared/balance.ts'
import {wardrobeWith} from '../shared/catalog/rzeczy.ts'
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
    stats: {},
    explored: [],
    riding: null,
    auto: null,
    wanted: null
  }
}

/** Stary świat trafia do pliku obok, a w bazie zostają sami gracze. Zwraca true, gdy zaczęto od nowa. */
export function moveToNewWorld(store: Store): boolean {
  if (store.meta('ziarno') === null || Number(store.meta('swiat') ?? 1) >= WORLD_VERSION) return false
  const players = store.all<Player>('gracz').map(carryOver)
  store.startOver(players, WORLD_VERSION)
  return true
}
