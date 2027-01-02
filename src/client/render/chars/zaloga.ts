import {smooth} from '../../../shared/geo.ts'
import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {holdOn} from './moves.ts'
import type {Place, Pose} from './pose.ts'

const {cos, max, min, sin} = Math

export type Punkt = readonly [number, number, number]

/**
 * Człowiek na pokładzie: czego trzymają się ręce i co każe robić łódź. Punkty są w świecie, `null` = ręka wolna. Tak samo
 * trzyma się swojego wózka tragarz, który `pcha`, tylko że on przy tym idzie.
 */
export interface Zaloga {
  how: 'wiosluje' | 'steruje' | 'kapitan' | 'pasazer' | 'pcha'
  left: Punkt | null
  right: Punkt | null
  /** Skręt barków razem z pagajem */
  twist: number
  /** Jak nisko trzeba się schylić pod mostem, 0-1 */
  duck: number
}

/** Poprawia zwykłe siedzenie i stanie tak, żeby pasowały do pokładu */
export function aboard(p: Pose, fig: Figure, crew: Zaloga, place: Place, sits: boolean): void {
  const {how, left, right, twist, duck} = crew
  const size = (place.scale ?? 1) / 100
  const [s, c] = [sin(place.yaw), cos(place.yaw)]
  const near = (at: Punkt | null): [number, number, number] | null => {
    if (!at) return null
    const [dx, dz] = [(at[0] - place.x) / size, (at[2] - place.z) / size]
    return [dx * c - dz * s, (at[1] - place.y) / size, dx * s + dz * c]
  }
  const goals = [near(left), near(right)] as const
  // Kto pcha wózek, ten idzie, więc nogi zostają w marszu, a tylko plecy idą za rękami
  if (how === 'pcha') p.add(B.CHEST, 0.1).add(B.HEAD, -0.08)
  else if (!sits) for (const side of [1, -1] as const) p.leg(side, side * 0.05, 0.13)
  if (how === 'kapitan') for (const side of [1, -1] as const) p.arm(side, -0.12, 0.78, 0, -1.55)
  if (how === 'wiosluje') {
    // Plecy idą za uchwytem: w przód po wodę, a potem całym ciężarem do tyłu
    const ahead = goals.flatMap(g => (g ? [g[2]] : []))
    const lean = max(-0.16, min(0.4, (ahead.reduce((sum, z) => sum + z, 0) / max(1, ahead.length) - 8) * 0.045))
    p.turn(B.CHEST, 0.06 + lean, twist).turn(B.HEAD, -0.06 - lean * 0.8, -twist * 0.7)
    if (sits) for (const side of [1, -1] as const) p.leg(side, 1.32, 0.16, -0.24)
  }
  if (duck > 0.01) {
    const low = smooth(0, 1, duck)
    p.add(B.CHEST, low * (sits ? 1.05 : 0.9)).add(B.HEAD, low * 0.25)
    if (how !== 'wiosluje') for (const side of [1, -1] as const) if (!goals[side > 0 ? 0 : 1]) p.arm(side, 0.9 * low, 0.1, 1.3 * low)
  }
  holdOn(p, fig, ...goals)
}
