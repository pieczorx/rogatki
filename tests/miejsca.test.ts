import type {BufferGeometry} from 'three'
import {describe, expect, it} from 'vitest'
import {figureOf} from '../src/client/render/chars/figure.ts'
import {B, BONES} from '../src/client/render/chars/bones.ts'
import {drape} from '../src/client/render/chars/moves.ts'
import {Pose, pointOn, rig} from '../src/client/render/chars/pose.ts'
import {seatOf} from '../src/client/render/chars/seating.ts'
import {headroom, isOpen} from '../src/client/render/auta/index.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {DEFAULT_HUMAN, FACES} from '../src/shared/ludzie.ts'
import {ranking} from '../src/server/do/town.ts'
import {TestGame} from './pomoc.ts'

/** Krawędzie, za którymi nie ma drugiego trójkąta: przez nie widać wnętrze */
function openEdges({geometry}: {geometry: BufferGeometry}): number {
  const p = geometry.getAttribute('position').array
  const key = (i: number): string => [0, 1, 2].map(d => Math.round(p[i * 3 + d]! * 1e4)).join()
  const seen = new Map<string, number>()
  for (let i = 0; i < p.length / 3; i += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0]
    ] as const) {
      const edge = [key(i + a), key(i + b)].sort().join('|')
      seen.set(edge, (seen.get(edge) ?? 0) + 1)
    }
  return [...seen.values()].filter(n => n === 1).length
}

describe('człowiek na każdym miejscu', () => {
  it('nikt nie siedzi drugiemu na głowie ani w pantografie', () => {
    for (const v of VEHICLE_LIST) {
      if (v.class === 'wagon' || v.look.body === 'drezyna') continue
      const [driver, passenger] = [0, 1].map(n => seatOf([{type: v.id}], n).behind) as [number, number]
      expect(Math.abs(driver - passenger), v.id).toBeGreaterThan(0.14)
      if (v.class !== 'tramwaj' || !v.look.extras?.includes('pantograf')) continue
      const mast = (v.look.sections > 1 ? 1.5 : 0.5) * v.look.length
      for (let n = 0; n < 6; n++) expect(Math.abs(seatOf([{type: v.id}], n).behind - mast), `${v.id}, osoba ${n}`).toBeGreaterThan(0.29)
    }
    // Za wagonami każdy ma swój właz, a maszynista zostaje sam w lokomotywie
    const long = [{type: 'eu07'}, {type: 'wagon-120a'}, {type: 'wagon-120a'}]
    const places = Array.from({length: 6}, (_, n) => seatOf(long, n).behind)
    expect(new Set(places.map(p => p.toFixed(1))).size).toBe(6)
    expect(places).toEqual(places.toSorted((a, b) => a - b))
  })

  it('w aucie bez dachu widać, kto prowadzi, a pod niskim daszkiem się schyla', () => {
    const open = AUTO_LIST.filter(a => isOpen(a.id))
    expect(open.map(a => a.id)).toEqual(expect.arrayContaining(['meleks', 'wanna', 'bolid']))
    for (const a of open) expect(headroom(a.id), a.id).toBeGreaterThan(0.2)
  })

  it('siedząc, zabiera ze sobą dół spódnicy', () => {
    const hem = (fwd: number): number => {
      const p = new Pose().reset(0)
      p.turn(B.LEG_L, -fwd).turn(B.LEG_R, -fwd)
      drape(p)
      const bones = new Float32Array(BONES * 12)
      const fig = figureOf({...DEFAULT_HUMAN, wear: {calosc: 'u:sukn-bal'}})
      rig(bones, 0, fig.pivot, p, {x: 0, y: 0, z: 0, yaw: 0, scale: 1}, false, fig.parents)
      return pointOn(B.HEM, 0, -0.1, 0.02)[2]
    }
    expect(hem(1.4)).toBeGreaterThan(hem(0) + 0.03)
  })

  it('z daleka nie ma w twarzy szpar', () => {
    for (const face of FACES.keys()) {
      const fig = figureOf({...DEFAULT_HUMAN, face})
      expect(openEdges(fig.lite), FACES[face]).toBeLessThan(openEdges(fig.model) * 0.6)
    }
  })
})

it('ranking niesie wygląd, więc na podium stoją prawdziwe postacie', () => {
  const g = new TestGame()
  const p = g.join('ala')
  p.stats.pasazerowie = 5
  expect(ranking(g.game)[0]!.look).toEqual(p.look)
})
