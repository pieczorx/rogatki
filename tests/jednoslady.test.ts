import {Raycaster, type BufferGeometry, Mesh, MeshBasicMaterial, DoubleSide, Triangle, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {B, BONES} from '../src/client/render/chars/bones.ts'
import type {P3} from '../src/client/render/chars/clay.ts'
import {type Figure, figureOf} from '../src/client/render/chars/figure.ts'
import {CRANK, gearOf, gearTurns} from '../src/client/render/chars/jednoslady.ts'
import {BARS, FEET, ride, SEATS} from '../src/client/render/chars/moves.ts'
import {pointOn, Pose, rig} from '../src/client/render/chars/pose.ts'
import {pointAt} from '../src/client/render/chars/things.ts'
import {ANIMAL_IDS, GEARS, type GearId} from '../src/shared/characters.ts'
import {BODIES, type BodyId, DEFAULT_HUMAN} from '../src/shared/ludzie.ts'

const IDS = Object.keys(GEARS) as GearId[]
const PEOPLE = (Object.keys(BODIES) as BodyId[]).map(body => [body, figureOf({...DEFAULT_HUMAN, body})] as const)

/** Odległość punktu od powierzchni modelu, w setnych pola */
function off(geometry: BufferGeometry, [x, y, z]: P3): number {
  const p = geometry.getAttribute('position')
  const index = geometry.getIndex()
  const at = new Vector3(x / 100, y / 100, z / 100)
  const t = new Triangle()
  const near = new Vector3()
  let best = Infinity
  for (let i = 0, n = index?.count ?? p.count; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => (index ? index.getX(i + k) : i + k)) as [number, number, number]
    t.a.fromBufferAttribute(p, a)
    t.b.fromBufferAttribute(p, b)
    t.c.fromBufferAttribute(p, c)
    best = Math.min(best, t.closestPointToPoint(at, near).distanceTo(at))
  }
  return best * 100
}
const gap = (a: readonly number[], b: P3): number => Math.hypot(a[0]! * 100 - b[0], a[1]! * 100 - b[1], a[2]! * 100 - b[2])

const bones = new Float32Array(BONES * 12)
/** Kilkadziesiąt chwil jazdy: różne fazy korby, prędkości i skręty */
function riding(gear: GearId, fig: Figure, check: (at: (part: number, p: P3) => P3) => void): void {
  for (let i = 0; i < 12; i++) {
    for (const steer of [-1, 0, 1]) {
      const [f, t, speed] = [i * 0.55, i * 0.13, (i % 4) / 3]
      const pose = new Pose().reset(fig.rest)
      ride(pose, gear, t, f, speed, steer, fig)
      rig(bones, 0, fig.pivot, pose, {x: 0, y: 0, z: 0, yaw: 0}, false, fig.parents)
      const turns = gearTurns(gear, f * CRANK, t, steer, speed)
      check((part, p) => pointAt(gearOf(gear), part, turns, p))
    }
  }
}
const palm = ({pivot, grip}: Figure, s: 1 | -1): number[] => {
  const h = s > 0 ? B.HAND_L : B.HAND_R
  return pointOn(h, s * grip[0] - pivot[h * 3]!, grip[1] - pivot[h * 3 + 1]!, grip[2] - pivot[h * 3 + 2]!)
}

describe('ludzie na pojazdach', {timeout: 40_000}, () => {
  it('uchwyty i podnóżki ze spisu leżą na modelu', () => {
    for (const id of IDS) {
      const {geometry} = gearOf(id).model
      const bars = BARS[id]
      if (bars) expect(off(geometry, bars.at), `${id}: uchwyt`).toBeLessThan(1.4)
      const feet = FEET[id]
      if (feet) for (const p of [feet.left, feet.right]) expect(off(geometry, p), `${id}: stopa ${p}`).toBeLessThan(0.8)
    }
  })

  it('dłonie trzymają kierownicę, także na zakręcie', () => {
    for (const id of IDS) {
      const bars = BARS[id]
      if (!bars) continue
      const [x, y, z] = bars.at
      for (const [body, fig] of PEOPLE)
        riding(id, fig, at => {
          expect(gap(palm(fig, 1), at(bars.part, [x, y, z])), `${body}, ${id}, lewa`).toBeLessThan(0.8)
          expect(gap(palm(fig, -1), at(bars.part, [-x, y, z])), `${body}, ${id}, prawa`).toBeLessThan(0.8)
        })
    }
  })

  it('stopy stoją na pedałach i podestach, a noga nie robi się z gumy', () => {
    for (const id of IDS) {
      const feet = FEET[id]
      if (!feet) continue
      for (const [body, fig] of PEOPLE)
        riding(id, fig, at => {
          for (const [foot, spot] of [
            [B.FOOT_L, feet.left],
            [B.FOOT_R, feet.right]
          ] as const) {
            const sole = pointOn(foot, 0, -fig.pivot[foot * 3 + 1]!, (feet.ball ?? 1.2) / 100)
            expect(gap(sole, at(feet.part, spot)), `${body}, ${id}`).toBeLessThan(1.6)
          }
        })
    }
  })

  it('siedzi się na siodełku, a nie nad nim ani w nim', () => {
    const sitting = IDS.filter(id => ['pedaluje', 'siedzi', 'buja', 'balans'].includes(SEATS[id].how))
    expect(sitting.length).toBeGreaterThan(12)
    for (const id of sitting) {
      const mesh = new Mesh(gearOf(id).model.geometry, new MeshBasicMaterial({side: DoubleSide}))
      const from = new Vector3(0.001, SEATS[id].up / 100 + 0.03, -(SEATS[id].back ?? 0) / 100)
      const [hit] = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(mesh)
      const top = hit!.point.y * 100
      for (const [body, fig] of PEOPLE)
        riding(id, fig, () => {
          const [, y] = pointOn(B.ROOT, 0, fig.seat - fig.pivot[B.ROOT * 3 + 1]!, 0)
          expect(Math.abs(y * 100 - top), `${body}, ${id}: ${(y * 100).toFixed(1)} zamiast ${top.toFixed(1)}`).toBeLessThan(1.7)
        })
    }
  })

  it('zwierzęta też sięgają do kierownicy, choć mają krótkie łapy', () => {
    for (const animal of ANIMAL_IDS) {
      const fig = figureOf({animal, fur: 0, hat: 'brak', glasses: 'brak', outfit: 'brak'})
      for (const id of IDS) {
        const bars = BARS[id]
        if (bars) riding(id, fig, at => expect(gap(palm(fig, 1), at(bars.part, bars.at)), `${animal}, ${id}`).toBeLessThan(1.5))
      }
    }
  })
})
