import {statekType} from '../../shared/catalog/statki.ts'
import {chunkAt, distance, type Point} from '../../shared/geo.ts'
import type {Misja} from '../../shared/misje.ts'
import {isWater} from '../../shared/worldgen.ts'
import {breaksIce, iceAt, type Pose, touches} from '../../shared/zegluga.ts'
import type {Game} from '../game.ts'
import {shore} from '../sim/seasons.ts'
import {armadaOf, crewOn, dropStatek, getOff, mooringNear, ownStatek, showStatek} from '../sim/statki.ts'
import type {Player, Statek} from '../types.ts'

/** Łódka od kapitana: kto nie ma własnej, dostaje ją na czas misji, a potem ona wraca */

const LODKA = 'lodka'
/** Tak daleko od kapitana może cumować */
const CUMA = 8

/** Gdzie przy brzegu zmieści się pożyczona łódka */
export const cuma = (g: Game, przy: Point): Point | null => mooringNear(g, przy, statekType(LODKA), CUMA)

/** Czym gracz popłynie: statkiem, za którego sterem stoi, a z lądu łódką kapitana */
export const czym = (g: Game, p: Player): string => {
  const s = g.world.statki.get(p.statek ?? -1)
  return s?.helm === p.id ? s.type : LODKA
}

/** Czy ten kadłub przejdzie prosto z miejsca na miejsce. Lód sprawdza `lod`, bo zależy tylko od krainy. */
export function przeplynie(g: Game, typ: string, a: Point, b: Point): boolean {
  const {view} = armadaOf(g)
  const type = statekType(typ)
  const angle = Math.atan2(b.y - a.y, b.x - a.x)
  const n = Math.max(1, Math.ceil(distance(a.x, a.y, b.x, b.y)))
  const at = (i: number): Pose => ({x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n, angle})
  // Kadłub liczy się długo, a większość losowych tras odpada już na tym, że po drodze jest trawa
  for (let i = n; i >= 0; i--) {
    const {x, y} = at(i)
    if (!isWater(view.kind(Math.floor(x), Math.floor(y)))) return false
  }
  for (let i = 0; i <= n; i++) if (touches(view, type, at(i)).n) return false
  return true
}

/** Czy lód zatrzyma tu ten kadłub teraz albo zanim gracz zdąży wrócić */
export const lod = (g: Game, typ: string, q: Point, zapas: number): boolean =>
  !breaksIce(statekType(typ)) && [g.time, g.time + zapas].some(t => iceAt(armadaOf(g).view, q.x, q.y, t))

/** Lód zatrzymał łódkę albo pływaka. Lodołamacz tylko się uśmiecha. */
export function zamarzlo(g: Game, p: Player, m: Misja): boolean {
  const s = g.world.statki.get(p.statek ?? m.lodka ?? -1)
  if (s && breaksIce(statekType(s.type))) return false
  const {x, y} = s ?? p
  return iceAt(armadaOf(g).view, x, y, g.time)
}

/** Podstawia łódkę, jeśli gracz nie ma czym płynąć. False, gdy przy brzegu nie ma na nią miejsca. */
export function podstaw(g: Game, p: Player, m: Misja): boolean {
  if (p.statek !== null || (m.lodka !== undefined && g.world.statki.has(m.lodka))) return true
  const type = statekType(LODKA)
  const spot = mooringNear(g, m.giver!, type, CUMA)
  if (!spot) return false
  const s: Statek = {
    id: g.world.newId(),
    type: type.id,
    name: type.name,
    color: type.colors[0]!,
    owner: p.id,
    ...spot,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null,
    lent: true
  }
  g.world.addStatek(s)
  ownStatek(armadaOf(g), s)
  showStatek(g, s)
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'chlup', x: s.x, y: s.y})
  m.lodka = s.id
  return true
}

/** Koniec pożyczki. Kogo zastała na środku jeziora, tego kapitan odstawia na brzeg. */
export function oddaj(g: Game, m: Misja): void {
  const s = m.lodka === undefined ? undefined : g.world.statki.get(m.lodka)
  delete m.lodka
  if (!s?.lent) return
  // Na wąskiej rzece najbliższy brzeg bywa tym drugim, a kapitan stoi po swojej stronie
  const {giver} = m
  const przy = giver && distance(s.x, s.y, giver.x, giver.y) <= CUMA ? giver : s
  const land = shore(g, przy.x, przy.y)
  if (land) for (const q of crewOn(g, s)) getOff(g, q, land)
  dropStatek(g, s)
}
