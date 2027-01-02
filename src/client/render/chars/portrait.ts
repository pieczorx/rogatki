import {isHuman, type Look} from '../../../shared/characters.ts'
import type {Shape} from '../kit.ts'
import {B, HUMAN_PARENT} from './bones.ts'
import {STRIDE} from './cast.ts'
import {Clay, type P3} from './clay.ts'
import {jointsOf, sculpt} from './figure.ts'
import {hatOf} from './hats.ts'
import {mood} from './moves.ts'
import {Pose, rig} from './pose.ts'

const HEAD = new Set<number>([
  B.HEAD,
  B.EAR_L,
  B.EAR_R,
  B.HAT,
  B.SPIN,
  B.SPIN2,
  B.EYES,
  B.PUPILS,
  B.LIDS,
  B.BROW_L,
  B.BROW_R,
  B.MOUTH,
  B.GAPE
])
const bones = new Float32Array(STRIDE)

/** Zastygła postać jako zwykły kształt, do miniatur w szafie. `head` zostawia samą głowę z czapką, a `poza` ustawia ją inaczej. */
export function portrait(look: Look, head: boolean, yaw = 0.42, poza?: (p: Pose) => void): Shape {
  const human = isHuman(look)
  const body = sculpt(look)
  const joints = jointsOf(body)
  const pose = new Pose().reset(joints.rest)
  pose.turn(B.HEAD, 0.02, 0, -0.05).arm(1, 0.12, 0.05, 0.3).arm(-1, -0.05, 0.12, 0.25)
  mood(pose, 'radosc')
  // Semafor pokazuje „wolna droga”, bo na baczność wystawałby z kadru
  const semaphore = human ? look.wear.glowa === 'hat:semafor' : hatOf(look.hat)?.move === 'semafor'
  if (semaphore) pose.turn(B.SPIN, 0, 0, -0.7)
  poza?.(pose)
  rig(bones, 0, joints.pivot, pose, {x: 0, y: 0, z: 0, yaw, scale: 100}, false, human ? HUMAN_PARENT : undefined)
  const out = new Clay()
  for (const f of body.c.facets) {
    const skins = f.p.map(p => f.skin(p))
    const bone = skins[0]![0]
    // Człowiek ma na kościach ogona kucyk, więc należy do głowy
    if (head && !HEAD.has(bone) && !(human && bone >= B.TAIL1 && bone <= B.TAIL3)) continue
    const p = f.p.map((v, i): P3 => {
      const [a, b, w] = skins[i]!
      const at = (bone: number, row: number): number => {
        const o = bone * 12 + row * 4
        return (bones[o]! * v[0] + bones[o + 1]! * v[1] + bones[o + 2]! * v[2]) / 100 + bones[o + 3]!
      }
      return [0, 1, 2].map(r => at(a, r) * (1 - w) + at(b, r) * w) as unknown as P3
    }) as [P3, P3, P3]
    // Schowane usta i powieki zwijają się w punkt
    if (Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1], p[0][2] - p[1][2]) < 0.001) continue
    out.facets.push({...f, p})
  }
  return out.shape()
}
