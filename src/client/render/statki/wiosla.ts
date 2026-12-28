import type {Oars} from '../chars/actor.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import {type StatekPart, type StatekSeat, statekParts, statekSeats} from './index.ts'

const {abs, cos, PI, sin} = Math

/** Część ruchu wiosła, w której pióro ciągnie wodę */
export const PULL = 0.42

type P3 = [number, number, number]

/** Obrót wokół dulki i uniesienie pióra; `pull` 0 = wiosła złożone, 1 = pełny zamach */
export function strokeOf(part: StatekPart, phase: number, pull: number): readonly [turn: number, tilt: number] {
  const pulls = phase < PULL
  const reach = pulls ? cos((phase / PULL) * PI) : -cos(((phase - PULL) / (1 - PULL)) * PI)
  const lift = pulls ? -0.05 : sin(((phase - PULL) / (1 - PULL)) * PI) * 0.34
  const side = part.side ?? 1
  return [part.turn + side * (part.swing ?? 0) * (reach * pull - 0.9 * (1 - pull)), -side * (lift * pull + 0.3 * (1 - pull))]
}

/** Gdzie jest uchwyt wiosła, w układzie łodzi */
export function gripAt(part: StatekPart, phase: number, pull: number): P3 {
  const [turn, tilt] = strokeOf(part, phase, pull)
  const [up, inside] = part.grip!
  const z = -inside * (part.side ?? 1)
  const out = up * sin(tilt) + z * cos(tilt)
  return [part.x + out * sin(turn), part.y + up * cos(tilt) - z * sin(tilt), part.z + out * cos(turn)]
}

const pairs = new Map<string, readonly StatekPart[]>()

/** Para wioseł w zasięgu rąk sternika; na drakkarze jest za daleko, tam wiosłuje załoga */
export function oarsOf(type: string): readonly StatekPart[] {
  let pair = pairs.get(type)
  if (!pair) {
    const helm = statekSeats(type)[0]
    const close = (p: StatekPart): boolean => p.kind === 'wioslo' && !!p.grip && !!helm && abs(p.x - helm.x) < 0.3
    pair = statekParts(type, statekType(type).colors[0]!).filter(close).slice(0, 2)
    pairs.set(type, pair.length === 2 ? pair : (pair = []))
  }
  return pair
}

/** Punkt widziany z miejsca kogoś, kto patrzy w stronę `yaw`: w lewo, w górę, w przód */
export function seenFrom(at: {x: number; y: number; z: number}, yaw: number, [x, y, z]: Readonly<P3>): P3 {
  const [c, s, dx, dz] = [cos(yaw), sin(yaw), x - at.x, z - at.z]
  return [dx * c - dz * s, y - at.y, dx * s + dz * c]
}

/** Najpierw lewa dłoń */
export const hands = (a: P3, b: P3): Oars => (a[0] > b[0] ? [a, b] : [b, a])

/** Uchwyty na stojącej równo łodzi: do arkusza i testów */
export function oarsAt(type: string, helm: StatekSeat, phase: number, pull: number): Oars | null {
  const [a, b] = oarsOf(type)
  const yaw = PI / 2 - helm.angle
  return a && b ? hands(seenFrom(helm, yaw, gripAt(a, phase, pull)), seenFrom(helm, yaw, gripAt(b, phase, pull))) : null
}
