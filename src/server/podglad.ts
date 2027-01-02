import {chunkAt, chunkKey, chunkOf, inChunks, type Point} from '../shared/geo.ts'
import {PODGLAD} from '../shared/protocol.ts'
import {mayFollow} from './do/kompas.ts'
import {type Game, refuse} from './game.ts'
import type {Player} from './types.ts'

/**
 * Podgląd: gracz stoi u siebie, a kamera zagląda do jego pociągu na drugim końcu mapy. Przez tę chwilę dostaje kilka
 * kawałków spoza okolicy, razem z ruchem. Tylko takie, które ma już na mapie, i bez obcych: gdzie kto stoi, wie ten,
 * kto jest obok, oraz jego znajomi.
 */
export interface Podglad {
  keys: number[]
  until: number
}

/** Klient kończy sam, a kto patrzy na znajomego, ten co jakiś czas prosi od nowa. To zapas na kartę, która zasnęła. */
const NAJDLUZEJ_MS = 40_000
const CO_ILE_MS = 1200

const wszystkie = new WeakMap<Game, Map<number, Podglad>>()
export function podgladyOf(g: Game): Map<number, Podglad> {
  let all = wszystkie.get(g)
  if (!all) wszystkie.set(g, (all = new Map()))
  return all
}

export function skonczPodglad(g: Game, id: number): void {
  for (const key of podgladyOf(g).get(id)?.keys ?? []) g.unwatch(key)
  podgladyOf(g).delete(id)
}

export function podejrzyj(g: Game, p: Player, at: Point | null): void {
  if (!at) return skonczPodglad(g, p.id)
  const s = g.sessions.get(p.id)!
  if (!s.explored.has(chunkAt(at.x, at.y))) refuse('Tego miejsca nie ma jeszcze na twojej mapie')
  if (!g.ready(p, 'podglad', CO_ILE_MS)) refuse('Powoli, kamera nie nadąża')
  // Kto idzie kamerą za znajomym, prosi co kilka sekund, a tego, co przed chwilą dostał, nie trzeba słać drugi raz
  const przedtem = new Set(podgladyOf(g).get(p.id)?.keys)
  const {x: cx, y: cy} = chunkOf(chunkAt(at.x, at.y))
  const keys: number[] = []
  for (let x = cx - PODGLAD; x <= cx + PODGLAD; x++)
    for (let y = cy - PODGLAD; y <= cy + PODGLAD; y++) {
      const key = chunkKey(x, y)
      if (!inChunks(x, y) || !s.explored.has(key)) continue
      keys.push(key)
      g.watch(key)
      if (s.chunks.has(key) || przedtem.has(key)) continue
      const info = g.chunkInfo(key)
      g.out.player(p.id, 'kawalek', {...info, players: info.players.filter(o => znany(g, p, o.id))})
    }
  for (const key of przedtem) g.unwatch(key)
  podgladyOf(g).set(p.id, {keys, until: g.time + NAJDLUZEJ_MS})
}

export const znany = (g: Game, p: Player, id: number): boolean => id === p.id || mayFollow(p, g.world.players.get(id))

export function stepPodglady(g: Game): void {
  for (const [id, {until}] of podgladyOf(g)) if (until < g.time) skonczPodglad(g, id)
}
