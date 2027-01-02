import {reactive} from 'vue'
import type {Point} from '../shared/geo.ts'
import {phone} from './state.ts'
import {trop} from './trop.ts'
import {world} from './world.ts'

/** Na kogo właśnie patrzy kamera; null = na siebie albo na zwykłe miejsce. Ustawia to game.ts, a czyta każdy. */
export const sledzenie = reactive({kto: null as number | null})

/** Telefon pyta serwer o znajomych tylko wtedy, gdy ktoś chce wiedzieć, gdzie są */
export const szukamyKogos = (): boolean => sledzenie.kto !== null || trop.nawigacja?.znajomy !== undefined

export const imieZnajomego = (id: number): string => phone.state?.friends.find(f => f.id === id)?.name ?? world.players.get(id)?.info.name ?? ''

/** Widać go tutaj, więc wiadomo co do kroku. W pojeździe po postaci zostaje stare miejsce, więc liczy się pojazd. */
function naOczy(id: number, pociag: (id: number) => Point | null): Point | null {
  const w = world.players.get(id)
  if (!w) return null
  const {riding, auto, statek} = w.info
  if (riding !== null) return pociag(riding)
  if (auto != null) return world.autos.get(auto) ?? null
  if (statek != null) return world.statki.get(statek) ?? null
  return w
}

/**
 * Gdzie jest teraz znajomy; null, gdy nie ma go w grze albo nie chce, żeby go było widać. Serwer podaje położenie tylko
 * wzajemnym znajomym, więc obcego ta funkcja nie zdradzi, nawet gdy stoi obok.
 */
export function gdzieZnajomy(id: number, pociag: (id: number) => Point | null = () => null): Point | null {
  const at = phone.state?.friends.find(f => f.id === id)?.at
  if (!at) return null
  const tu = naOczy(id, pociag)
  return tu ? {x: tu.x, y: tu.y} : at
}
