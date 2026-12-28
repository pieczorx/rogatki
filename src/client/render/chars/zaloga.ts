import {smooth} from '../../../shared/geo.ts'
import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {CHANNELS, type Place, type Pose, type Side} from './pose.ts'

const {abs, acos, atan2, cos, hypot, max, min, sin} = Math

type Punkt = readonly [number, number, number]

/** Człowiek na pokładzie: czego trzymają się ręce i co każe robić łódź. Punkty są w świecie, `null` = ręka wolna. */
export interface Zaloga {
  how: 'wiosluje' | 'steruje' | 'kapitan' | 'pasazer'
  left: Punkt | null
  right: Punkt | null
  /** Skręt barków razem z pagajem */
  twist: number
  /** Jak nisko trzeba się schylić pod mostem, 0-1 */
  duck: number
}

/** Obrót najpierw wokół osi barków, potem wokół pionu, tak jak kość bez przechyłu */
const spin = ([x, y, z]: Punkt, rx: number, ry: number): Punkt => {
  const [py, pz] = [y * cos(rx) - z * sin(rx), y * sin(rx) + z * cos(rx)]
  return [x * cos(ry) + pz * sin(ry), py, pz * cos(ry) - x * sin(ry)]
}
const back = ([x, y, z]: Punkt, rx: number, ry: number): Punkt => {
  const [px, pz] = [x * cos(ry) - z * sin(ry), x * sin(ry) + z * cos(ry)]
  return [px, y * cos(rx) + pz * sin(rx), pz * cos(rx) - y * sin(rx)]
}
const plus = (a: Punkt, b: Punkt, k = 1): Punkt => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/** Staw w spoczynku, w setnych pola */
const jointAt = ({pivot}: Figure, bone: number): Punkt => [pivot[bone * 3]! * 100, pivot[bone * 3 + 1]! * 100, pivot[bone * 3 + 2]! * 100]

/** Ramię i przedramię w spoczynku oraz droga od barku do celu, widziana z tułowia */
function armTo(p: Pose, fig: Figure, side: Side, goal: Punkt): {upper: Punkt; lower: Punkt; want: Punkt} {
  const of = (bone: number, from: number): Punkt => {
    const i = bone * CHANNELS + from
    return [p.v[i]!, p.v[i + 1]!, p.v[i + 2]!]
  }
  const [root, chest] = [of(B.ROOT, 0), of(B.CHEST, 0)]
  const arm = side > 0 ? B.ARM_L : B.ARM_R
  const [shoulder, elbow, waist] = [jointAt(fig, arm), jointAt(fig, arm + 1), jointAt(fig, B.CHEST)]
  const palm: Punkt = [fig.hold[0] * 100 * side, fig.hold[1] * 100, fig.hold[2] * 100]
  const hung = plus(plus(waist, jointAt(fig, B.ROOT), -1), of(B.CHEST, 3))
  const from = plus(
    plus(jointAt(fig, B.ROOT), of(B.ROOT, 3)),
    spin(plus(hung, spin(plus(shoulder, waist, -1), chest[0], chest[1])), root[0], root[1])
  )
  return {
    upper: plus(elbow, shoulder, -1),
    lower: plus(palm, elbow, -1),
    want: back(back(plus(goal, from, -1), root[0], root[1]), chest[0], chest[1])
  }
}

/**
 * Kładzie dłoń w punkcie `goal`, w setnych pola od stóp: w lewo, w górę, w przód. Liczy trójkąt z ramienia, przedramienia
 * i odległości, a potem dwa razy poprawia się o to, o ile chybiła. Wołać, gdy tułów już stoi w swojej pozie.
 */
export function reach(p: Pose, fig: Figure, side: Side, goal: Punkt): void {
  const {upper, lower, want} = armTo(p, fig, side, goal)
  const [a, b] = [hypot(...upper), hypot(...lower)]
  let aim = want
  let [fwd, bend, turn] = [0, 0, 0]
  for (let i = 0; i < 3; i++) {
    const far = min(a + b - 0.1, max(abs(a - b) + 0.5, hypot(...aim)))
    bend = acos(max(-1, min(1, (far * far - a * a - b * b) / (2 * a * b))))
    fwd = atan2(hypot(aim[0], aim[2]), -aim[1]) - atan2(b * sin(bend), a + b * cos(bend))
    turn = atan2(aim[0], aim[2])
    aim = plus(aim, plus(want, spin(plus(upper, spin(lower, -bend, 0)), -fwd, turn), -1))
  }
  p.arm(side, fwd, -p.rest * max(0, 1 - abs(fwd) * 0.8), bend, 0, -turn * side)
}

/** Poprawia zwykłe siedzenie i stanie tak, żeby pasowały do pokładu */
export function aboard(p: Pose, fig: Figure, crew: Zaloga, place: Place, sits: boolean): void {
  const {how, left, right, twist, duck} = crew
  const size = (place.scale ?? 1) / 100
  const [s, c] = [sin(place.yaw), cos(place.yaw)]
  const near = ([x, y, z]: Punkt): Punkt => {
    const [dx, dz] = [(x - place.x) / size, (z - place.z) / size]
    return [dx * c - dz * s, (y - place.y) / size, dx * s + dz * c]
  }
  const goals = [left && near(left), right && near(right)] as const
  /** Komu brakuje ręki, ten się pochyla dokładnie o tyle, ile trzeba */
  const stretch = (): void => {
    for (let i = 0; i < 5; i++) {
      let lacks = 0
      goals.forEach((g, k) => {
        if (!g) return
        const {upper, lower, want} = armTo(p, fig, k ? -1 : 1, g)
        lacks = max(lacks, hypot(...want) - hypot(...upper) - hypot(...lower) + 0.4)
      })
      p.add(B.CHEST, min(0.3, lacks * 0.11)).add(B.HEAD, -min(0.3, lacks * 0.11) * 0.8)
    }
  }
  if (!sits) for (const side of [1, -1] as const) p.leg(side, side * 0.05, 0.13)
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
  stretch()
  goals.forEach((g, i) => g && reach(p, fig, i ? -1 : 1, g))
}
