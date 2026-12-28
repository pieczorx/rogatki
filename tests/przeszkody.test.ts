import {afterEach, describe, expect, it} from 'vitest'
import {omin} from '../src/client/przeszkody.ts'
import {world} from '../src/client/world.ts'
import {OZDOBA_LIST} from '../src/shared/catalog/ozdoby.ts'
import type {OzdobaInfo} from '../src/shared/protocol.ts'

const here: OzdobaInfo[] = []
const stand = (type: string, x: number, y: number, turn = 0): void => {
  const o = {id: here.length + 1, type, x, y, turn, owner: 1} as OzdobaInfo
  here.push(o)
  world.emit('ozdoba', o)
}
afterEach(() => {
  for (const o of here) world.emit('ozdoba-gone', o)
  here.length = 0
})

let clock = 1e6
/** Marsz w stronę (dx, dy) klatka po klatce; oddaje, gdzie się skończył i jak długo trwał */
function walk(
  from: {x: number; y: number},
  dx: number,
  dy: number,
  seconds: number
): {x: number; y: number; path: {x: number; y: number}[]} {
  const at = {...from}
  const path = [{...at}]
  // Osobny marsz zaczyna z nową cierpliwością
  clock += 5000
  for (let i = 0; i < seconds * 60; i++) {
    const {x, y} = at
    const step = 3.6 / 60
    const len = Math.hypot(dx, dy)
    const [sx, sy] = [(dx / len) * step, (dy / len) * step]
    at.x += sx
    at.y += sy
    omin(at, x, y, sx, sy, (clock += 1000 / 60))
    expect(Math.hypot(at.x - x, at.y - y)).toBeLessThanOrEqual(step + 1e-9)
    path.push({...at})
  }
  return {...at, path}
}

describe('drobiazgi na drodze', () => {
  it('latarnię obchodzi się bokiem, nawet idąc prosto w słup', () => {
    stand('fontanna', 3, 0)
    for (const y of [0, 0.02, -0.02, 0.15]) {
      const {x, path} = walk({x: 1, y}, 1, 0, 1.6)
      expect(x, `${y}`).toBeGreaterThan(4)
      expect(Math.min(...path.map(p => Math.hypot(p.x - 3, p.y))), `${y}`).toBeGreaterThan(0.2)
    }
  })

  it('płot zatrzymuje, ale nikogo nie więzi', () => {
    stand('plot-deski', 3, 0, 2)
    expect(walk({x: 2, y: 0.1}, 1, 0, 0.45).x).toBeLessThan(3)
    expect(walk({x: 2, y: 0.1}, 1, 0, 1.6).x).toBeGreaterThan(3.5)
  })

  it('z klatki z czterech płotów da się wyjść w każdą stronę', () => {
    stand('zywoplot', 2.5, 2, 0)
    stand('zywoplot', 2.5, 3, 0)
    stand('zywoplot', 2, 2.5, 2)
    stand('zywoplot', 3, 2.5, 2)
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [1, 1],
      [-1, 1]
    ] as const) {
      const {x, y} = walk({x: 2.5, y: 2.5}, dx, dy, 3)
      expect(Math.hypot(x - 2.5, y - 2.5), `${dx},${dy}`).toBeGreaterThan(1.2)
    }
  })

  it('pod girlandą i przez furtkę przechodzi się bez zatrzymania', () => {
    const open = OZDOBA_LIST.filter(o => o.gap)
    expect(open.map(o => o.id)).toEqual(expect.arrayContaining(['girlanda', 'furtka', 'transparent', 'altanka']))
    for (const o of open) stand(o.id, 3, 0, 2)
    expect(walk({x: 2, y: 0}, 1, 0, 0.5).x).toBeCloseTo(2 + 0.5 * 3.6, 3)
  })

  it('zabrana rzecz przestaje przeszkadzać', () => {
    stand('plot-deski', 3, 0, 2)
    world.emit('ozdoba-gone', here[0]!)
    expect(walk({x: 2, y: 0}, 1, 0, 0.5).x).toBeCloseTo(3.8, 3)
  })
})
