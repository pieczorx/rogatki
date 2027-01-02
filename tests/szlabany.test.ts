import {beforeEach, describe, expect, it} from 'vitest'
import {trainNear} from '../src/client/net.ts'
import {world} from '../src/client/world.ts'
import {freeSpot, refit, relocate, specOf} from '../src/server/sim/trains.ts'
import type {Train} from '../src/server/types.ts'
import {type Dir, DX, DY, type Point} from '../src/shared/geo.ts'
import {advance, doPola, headTile, type Motion, posesBehind, reverse} from '../src/shared/motion.ts'
import {readWire} from '../src/shared/wire.ts'
import {layLine, LINE, TestGame} from './pomoc.ts'

// Szlabany podnoszą się dopiero za ostatnim wagonem, a nie kilka pól za lokomotywą

const prosto = (n: number, over: Partial<Motion>): Motion => ({
  x: 0,
  y: 0,
  dirs: Array<Dir>(n).fill(2),
  seg: 0,
  d: 0.5,
  v: 5,
  target: 5,
  acc: 2,
  brake: 3,
  ...over
})

describe('odległość składu od pola', () => {
  it('pole jest zajęte od czoła do ostatniego wagonu, a zaraz za nim wolne', () => {
    const m = prosto(40, {seg: 25})
    for (let x = 0; x <= 40; x++) {
      const far = doPola(m, 13, x, 0)
      if (x > 25) expect(far, `pole ${x}`).toBeCloseTo(x - 25)
      // Środek składu ma czoło w 25,5, a ogon w 12,5
      else expect(far, `pole ${x}`).toBe(x >= 12 ? 0 : Infinity)
    }
    expect(doPola(m, 13, 20, 1)).toBe(Infinity)
  })

  it('kto stoi, ten zamyka tylko to, na czym stoi', () => {
    const m = prosto(40, {seg: 25, v: 0, target: 0})
    expect(doPola(m, 13, 26, 0)).toBe(Infinity)
    expect(doPola(m, 13, 25, 0)).toBe(0)
    expect(doPola(m, 13, 14, 0)).toBe(0)
    expect(doPola(m, 13, 10, 0)).toBe(Infinity)
  })

  it('na pętli liczy się wagon, który jeszcze tu stoi, a nie czoło, które już odjechało', () => {
    // Kółko 4 na 4 pola: czoło wraca na pole, z którego dopiero zjeżdża ogon
    const dirs = [2, 2, 2, 4, 4, 4, 6, 6, 6, 0, 0, 0, 2, 2].map(d => d as Dir)
    const m = prosto(0, {dirs, seg: 11, d: 0.5})
    expect(doPola(m, 5, 0, 0)).toBeGreaterThan(0)
    expect(doPola(m, 5, 0, 0)).toBeLessThan(2)
    expect(doPola(m, 14, 0, 0)).toBe(0)
  })
})

describe('rogatki u klienta', () => {
  let g: TestGame
  let t: Train
  let at: Point

  beforeEach(() => {
    g = new TestGame()
    const p = g.join('ala')
    const {x, y} = g.world.towns.get(g.world.spawnTown!)!
    layLine(g, p.id, g.world.spawnTown!, x, y, ['sm42'])
    g.put(p, x + 28, y)
    t = [...g.world.trains.values()].find(q => q.cars[0]!.type === 'sm42')!
    world.reset(g.world.gen.seed)
    at = {x: x + 15, y}
  })

  /** Pociąg jedzie tam i z powrotem, a klient zna tylko to, co przyszło z serwera */
  function przejazd(wagony: number): {dlugi: number; kursy: number} {
    t.cars = [{type: 'sm42'}, ...Array.from({length: wagony}, () => ({type: 'wagon-111a'}))]
    refit(t)
    const {length} = specOf(t)
    relocate(g.game, t, freeSpot(g.game, 'rail', {x: at.x + 20, y: at.y}, 2, length, 30, {t})!)
    world.putTrains([g.game.trainInfo(t)])
    let kursy = 0
    let bylo = false
    for (let i = 0; i < 2400; i++) {
      g.now += 100
      g.game.step()
      const znany = world.moving.get(t.id)
      if (znany) advance(znany.motion, 0.1)
      for (const part of g.game.takeMotion().values()) {
        const raw = new Uint8Array(part.length + 8)
        raw.set(part, 8)
        for (const s of readWire(raw).trains) if (s.id === t.id) world.moving.set(t.id, {id: t.id, motion: s.motion, lag: 0})
      }
      if (!world.moving.has(t.id)) continue
      const stoi = posesBehind(t.motion, length, 0.1).some(p => Math.floor(p.x) === at.x && Math.floor(p.y) === at.y)
      if (stoi) expect(trainNear(at.x, at.y), `takt ${i}, czoło ${headTile(t.motion).x - at.x}`).toBe(0)
      if (stoi && !bylo) kursy++
      // Dwa pola za ostatnim wagonem jest już po wszystkim
      const blisko = posesBehind(t.motion, length, 0.5).some(p => Math.abs(p.x - at.x - 0.5) < 2.5)
      const dojezdza = (at.x - headTile(t.motion).x) * DX[t.motion.dirs[t.motion.seg] ?? 2] >= 0
      if (!blisko && !dojezdza) expect(trainNear(at.x, at.y), `takt ${i}`).toBe(Infinity)
      bylo = stoi
    }
    return {dlugi: length, kursy}
  }

  it.each([6, 10])('lokomotywa i %i wagonów, w obie strony', wagony => {
    const {dlugi, kursy} = przejazd(wagony)
    expect(dlugi).toBeGreaterThan(12)
    expect(dlugi).toBeLessThan(LINE)
    expect(kursy).toBeGreaterThan(1)
  })

  it('zmiana kabiny na przejeździe nie podnosi rogatek', () => {
    const m = prosto(40, {seg: 25, x: at.x - 18, y: at.y})
    world.putTrains([{...g.game.trainInfo(t), id: 77, cars: [{type: 'sm42'}, ...Array.from({length: 8}, () => ({type: 'wagon-111a'}))]}])
    world.moving.set(77, {id: 77, motion: m, lag: 0})
    expect(trainNear(at.x, at.y)).toBe(0)
    reverse(m, 13)
    expect(trainNear(at.x, at.y)).toBe(0)
    expect(DY[2]).toBe(0)
  })
})