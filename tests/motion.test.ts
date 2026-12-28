import {describe, expect, it} from 'vitest'
import type {Dir} from '../src/shared/geo.ts'
import {
  advance,
  arcLength,
  brakingDistance,
  distanceToTile,
  headTile,
  type Motion,
  poseAt,
  posesBehind,
  reverse,
  roomAhead,
  segmentLength,
  speedToStop,
  tilesIn,
  trimTail
} from '../src/shared/motion.ts'

const motion = (dirs: Dir[], over: Partial<Motion> = {}): Motion => ({
  x: 0,
  y: 0,
  dirs: [...dirs],
  seg: 0,
  d: 0,
  v: 0,
  target: 4,
  acc: 2,
  brake: 3,
  ...over
})
/** Prosto, łuk w prawo, skos, łuk 90° i znów prosto */
const WINDING: Dir[] = [2, 2, 2, 3, 3, 4, 4, 2, 2, 2, 1, 0, 0, 0]

describe('ruch pociągu', () => {
  it('jedzie po torze bez przeskoków, także na łukach i skosach', () => {
    const m = motion(WINDING)
    let last = poseAt(m)
    for (let i = 0; i < 400; i++) {
      advance(m, 0.05)
      const now = poseAt(m)
      const moved = Math.hypot(now.x - last.x, now.y - last.y)
      expect(moved).toBeLessThanOrEqual(m.v * 0.05 + 0.02)
      last = now
    }
    expect(headTile(m)).toEqual({x: 9, y: 0})
    expect(m.v).toBe(0)
    expect(roomAhead(m)).toBeCloseTo(0)
  })

  it('cały skład za jednym przejściem ścieżki stoi tam, gdzie punkty liczone osobno', () => {
    for (const [seg, d] of [
      [0, 0.2],
      [1, 0.5],
      [6, 0.1],
      [9, 0.7],
      [14, 0.5]
    ] as const) {
      const m = motion(WINDING, {seg, d})
      const line = posesBehind(m, 6, 0.25)
      expect(line).toHaveLength(25)
      line.forEach((pose, i) => {
        const alone = poseAt(m, i * 0.25)
        expect(pose.x).toBeCloseTo(alone.x)
        expect(pose.y).toBeCloseTo(alone.y)
        expect(pose.angle).toBeCloseTo(alone.angle)
      })
    }
  })

  it('łuk jest krótszy niż dwie proste, ale nie zerowy', () => {
    expect(arcLength(2, 2)).toBeCloseTo(1)
    expect(arcLength(3, 3)).toBeCloseTo(Math.SQRT2)
    expect(arcLength(2, 4)).toBeLessThan(1)
    expect(arcLength(2, 4)).toBeGreaterThan(0.75)
  })

  it('wagony jadą w stałych odstępach tą samą drogą co lokomotywa', () => {
    const m = motion(WINDING, {seg: 9, d: 0.2})
    const head = poseAt(m)
    const wagon = poseAt(m, 1.6)
    expect(Math.hypot(head.x - wagon.x, head.y - wagon.y)).toBeLessThanOrEqual(1.6 + 1e-6)
    const same = motion(WINDING, {seg: 9, d: 0.2, target: 0})
    trimTail(same, 1.6)
    expect(tilesIn(same)).toBeLessThan(tilesIn(m))
    expect(poseAt(same, 1.6)).toMatchObject({x: expect.closeTo(wagon.x, 6), y: expect.closeTo(wagon.y, 6)})
  })

  it.each([
    [0, 0.3, 0.2],
    [3, 0.1, 1.5],
    [6, 0.4, 3.2],
    [9, 0.7, 5],
    [14, 0.5, 4.4]
  ])('po zmianie kierunku ogon jest czołem (pole %i, %f, długość %f)', (seg, d, length) => {
    const m = motion(WINDING, {seg, d: Math.min(d, segmentLength(motion(WINDING), seg))})
    const head = poseAt(m)
    const tail = poseAt(m, length)
    reverse(m, length)
    const newHead = poseAt(m)
    expect(newHead.x).toBeCloseTo(tail.x, 3)
    expect(newHead.y).toBeCloseTo(tail.y, 3)
    // Pociąg dłuższy niż przejechana droga zwija się na jej początku, więc wtedy czoło nie ma dokąd wrócić
    const travelled = distanceToTile(motion(WINDING), seg)
    if (length <= travelled - 1) {
      const newTail = poseAt(m, length)
      expect(newTail.x).toBeCloseTo(head.x, 3)
      expect(newTail.y).toBeCloseTo(head.y, 3)
      expect(Math.cos(newHead.angle - tail.angle)).toBeCloseTo(-1, 3)
    }
  })

  it('dwa odwrócenia wracają na to samo miejsce', () => {
    const m = motion(WINDING, {seg: 8, d: 0.35})
    const before = poseAt(m)
    reverse(m, 3)
    reverse(m, 3)
    expect(poseAt(m)).toMatchObject({
      x: expect.closeTo(before.x, 3),
      y: expect.closeTo(before.y, 3),
      angle: expect.closeTo(before.angle, 3)
    })
  })

  it('hamuje w wyliczonej drodze', () => {
    const m = motion(
      Array.from({length: 60}, () => 2 as Dir),
      {v: 6, target: 0, seg: 5}
    )
    const start = poseAt(m).x
    for (let i = 0; i < 100; i++) advance(m, 0.1)
    expect(poseAt(m).x - start).toBeCloseTo(brakingDistance(6, 3), 1)
    expect(speedToStop(brakingDistance(6, 3), 3)).toBeCloseTo(6)
  })

  it('serwer i klient przy innym kroku czasu są w tym samym miejscu', () => {
    const server = motion(WINDING)
    const client = motion(WINDING)
    for (let i = 0; i < 20; i++) advance(server, 0.1)
    for (let i = 0; i < 120; i++) advance(client, 1 / 60)
    const a = poseAt(server)
    const b = poseAt(client)
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.03)
  })
})
