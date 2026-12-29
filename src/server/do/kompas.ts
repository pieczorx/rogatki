import {buildingType} from '../../shared/catalog/buildings.ts'
import {distance, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {coords} from '../../shared/wspolrzedne.ts'
import {type Game, refuse, type Session} from '../game.ts'
import {podejrzyj} from '../podglad.ts'
import type {Player} from '../types.ts'
import {type Doer, int, tile} from './wejscie.ts'

const hasKompas = (p: Player): boolean => (p.items.kompas ?? 0) > 0

/** Namierzyć wolno tylko kogoś, kto też ma nas w znajomych, i tylko gdy nikt nikogo nie zablokował */
export const mayFollow = (p: Player, other: Player | undefined): other is Player =>
  !!other && p.friends.includes(other.id) && other.friends.includes(p.id) && !p.blocked.includes(other.id) && !other.blocked.includes(p.id)

/** Co ostatnio pokazał kompas: stojącego w miejscu nie ma po co przysyłać drugi raz. Nowe wejście do gry to nowa sesja i nic nie wie. */
const shown = new WeakMap<Session, {x: number; y: number} | null>()

function point(g: Game, p: Player, id: number | null): void {
  if (p.kompas === id) return
  p.kompas = id
  g.tell(p, {kompas: id})
  g.world.touch('gracz', p)
}

/** Położenie znajomego dostaje tylko ten, kto właśnie patrzy na niego kompasem */
function push(g: Game, session: Session): void {
  const p = session.player
  if (p.kompas === null) return
  const other = g.world.players.get(p.kompas)
  if (!hasKompas(p) || !mayFollow(p, other)) {
    point(g, p, null)
    g.toast(p, 'Kompas zgubił trop. Tej osoby nie ma już w twoich kontaktach.', 'zle')
    return
  }
  const at = g.isOnline(other.id) ? {x: Math.round(other.x * 10) / 10, y: Math.round(other.y * 10) / 10} : null
  const before = shown.get(session)
  if (before === at || (before && at && before.x === at.x && before.y === at.y)) return
  shown.set(session, at)
  g.out.player(p.id, 'kompas', at)
}

/** Co półtorej sekundy: igła i tak dochodzi do celu płynnie */
export function stepKompas(g: Game): void {
  for (const session of g.sessions.values()) if (session.player.kompas !== null) push(g, session)
}

/** Znaczniki tych, którzy są w grze. Świat ich nie zapisuje: po powrocie przysyła je przeglądarka. */
const znaki = new WeakMap<Session, Point>()
const ZNAK_MS = 700

export function znakOf(g: Game, id: number): Point | undefined {
  const s = g.sessions.get(id)
  return s && znaki.get(s)
}

/** Znajomi widzą mój znacznik na mapie i w świecie, razem z imieniem */
export function pokazZnak(g: Game, p: Player, at: Point | null): void {
  const session = g.sessions.get(p.id)
  const byl = session && znaki.get(session)
  if (!session || (byl ? byl.x === at?.x && byl.y === at?.y : !at)) return
  if (at) znaki.set(session, at)
  else znaki.delete(session)
  const nowina = at !== null && g.ready(p, 'nowy-znak', 60_000)
  for (const id of p.friends) {
    const other = g.sessions.get(id)?.player
    if (!mayFollow(p, other)) continue
    g.out.player(id, 'znak', p.id, at)
    if (nowina) g.toast(other, msg('{imie} pokazuje ci miejsce na mapie: {gdzie}', {imie: p.name, gdzie: coords(at.x, at.y)}))
  }
}

/** Najbliższy własny dom, a gdy nie ma żadnego z łóżkiem, to po prostu własny budynek */
function homeOf(g: Game, p: Player): {x: number; y: number} | null {
  let best: {x: number; y: number} | null = null
  let near = Infinity
  for (const id of g.world.estates.get(p.id) ?? []) {
    const b = g.world.buildings.get(id)
    if (!b) continue
    const far = distance(b.x, b.y, p.x, p.y) + (buildingType(b.type).housing ? 0 : 1e6)
    if (far >= near) continue
    near = far
    best = {x: b.x, y: b.y}
  }
  return best
}

export const doKompas: Doer = (g, p, a) => {
  if (a.t === 'gdzie-dom') return {ok: true, spot: homeOf(g, p)}
  if (a.t === 'znak') {
    const at = a.at === null ? null : tile(a.at?.x, a.at?.y)
    if (!g.ready(p, 'znak', ZNAK_MS)) refuse('Chwila, znacznik jeszcze leci do znajomych')
    pokazZnak(g, p, at)
    return {ok: true}
  }
  if (a.t === 'podejrzyj') {
    podejrzyj(g, p, a.at === null ? null : tile(a.at?.x, a.at?.y))
    return {ok: true}
  }
  if (a.t !== 'kompas') return undefined
  if (a.player === null) point(g, p, null)
  else {
    if (!hasKompas(p)) refuse('Najpierw kompas. Mają go w każdym kramie.')
    const id = int(a.player)
    if (!mayFollow(p, g.world.players.get(id))) refuse(msg('Kompas pokazuje tylko znajomych'))
    point(g, p, id)
    const session = g.sessions.get(p.id)!
    shown.delete(session)
    push(g, session)
  }
  return {ok: true}
}
