import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {textWidth, write} from '../src/client/render/models/napisy.ts'
import {flank, mound, portal, PORTAL_STYLES, TUBE, VAULT, vent} from '../src/client/render/models/portals.ts'
import {CARRIER, GAUGE, RAIL_TOP, sleeper, SLEEPER_TOP, SLEEPERS, WIRE_LEVEL} from '../src/client/render/models/rails.ts'
import {glowDot, LENS_AT, lightSignal, LIGHTS, semaphoreArm, semaphoreMast} from '../src/client/render/models/signals.ts'
import {nameBoards, stationModel} from '../src/client/render/models/stations.ts'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import {
  approachSign,
  barrierArm,
  crossingHut,
  crossingShape,
  debris,
  driver,
  rampHeight,
  SKEW,
  wchodziWPobocze
} from '../src/client/render/models/track.ts'
import {Shape as Bricks} from '../src/client/render/kit.ts'
import {type Dir, DX, DY} from '../src/shared/geo.ts'

const each = (s: Shape, check: (x: number, y: number, z: number) => void): void => {
  for (let i = 0; i < s.position.length; i += 3) check(s.position[i]!, s.position[i + 1]!, s.position[i + 2]!)
}
const sound = (s: Shape, budget: number): void => {
  expect(s.vertices).toBeGreaterThan(0)
  expect(s.vertices / 3).toBeLessThanOrEqual(budget)
  expect(s.position.every(Number.isFinite)).toBe(true)
  for (let i = 0; i < s.normal.length; i += 9) expect(Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!)).toBeGreaterThan(0.5)
}

describe('tory', () => {
  it('szyny leżą na podkładach, a drut wisi pod sklepieniem tunelu', () => {
    expect(RAIL_TOP).toBeGreaterThan(SLEEPER_TOP)
    expect(WIRE_LEVEL).toBeLessThan(TUBE.top)
    expect(CARRIER.low).toBeGreaterThan(WIRE_LEVEL)
    for (const concrete of [false, true])
      for (let v = 0; v < SLEEPERS; v++) {
        const s = sleeper(concrete, v, 0.5)
        sound(s, 100)
        let wide = 0
        each(s, (_, __, z) => (wide = Math.max(wide, Math.abs(z))))
        expect(wide).toBeGreaterThan(GAUGE)
      }
  })

  it.each(PORTAL_STYLES)('portal %s ma prześwit dla pociągu z drutem', style => {
    for (const narrow of [false, true])
      for (let v = 0; v < 8; v++) {
        const s = portal(style, v, narrow)
        sound(s, 2600)
        // W świetle otworu nie ma ani jednego wierzchołka
        each(s, (x, y, z) => {
          // Pod samym szczytem świeci listwa, wyżej niż drut
          if (y < 0.02 || y > 1.1) return
          const room = y < TUBE.wall ? TUBE.half : TUBE.half * Math.sqrt(Math.max(0, 1 - ((y - TUBE.wall) / (TUBE.top - TUBE.wall)) ** 2))
          expect(Math.abs(z)).toBeGreaterThan(room - 0.065)
          expect(x).toBeLessThan(0.35)
        })
      }
  })

  it('skały wokół portalu nie wchodzą na tor', () => {
    for (let v = 0; v < 8; v++) {
      for (const side of [1, -1] as const) {
        const s = flank(v, side, 0.35)
        sound(s, 700)
        each(s, (_, __, z) => expect(z * side).toBeGreaterThan(0.36))
      }
      const hill = mound(v, false, v % 2 === 0)
      sound(hill, 200)
      each(hill, (_, y, z) => expect(Math.hypot(z, Math.max(0, y - TUBE.wall)) > TUBE.half || y < 0).toBe(true))
    }
    sound(vent(), 900)
    expect(VAULT[0]![0]).toBeCloseTo(TUBE.half)
  })

  it('wiadukt zaczyna się na ziemi, a nad torem jest płaski', () => {
    for (const skew of [false, true]) {
      const end = 1.46 + (skew ? SKEW.ramp : 0)
      expect(rampHeight(end, skew)).toBeLessThan(0.1)
      expect(rampHeight(end + 0.2, skew)).toBe(0)
      expect(rampHeight(0, skew)).toBe(rampHeight(0.3, skew))
      expect(rampHeight(0, skew)).toBeGreaterThan(WIRE_LEVEL)
    }
  })

  it('przy torze na ukos słupki stoją poza skrajnią', () => {
    for (const category of ['D', 'C', 'B', 'A'] as const)
      // Tor biegnie wtedy z rogu (-1, -1) w róg (1, 1)
      each(crossingShape(category, true, true), (x, y, z) => {
        if (y > 0.12) expect(Math.abs(x - z) / Math.SQRT2).toBeGreaterThan(0.28)
      })
  })

  it('mury wiaduktu stoją poza skrajnią, w którąkolwiek stronę pochyli się tor', () => {
    // Tor prostopadły do drogi mieści się między zwykłymi przyczółkami, a pochylony odsuwa je z obu stron
    for (const d of [0, 1, 2, 3] as Dir[]) {
      const turn = Math.atan2(DX[d], DY[d])
      expect(wchodziWPobocze([((d + 2) & 7) as Dir, ((d + 6) & 7) as Dir], turn, true)).toBe(false)
      for (const skos of [1, 3]) expect(wchodziWPobocze([((d + skos) & 7) as Dir, ((d + skos + 4) & 7) as Dir], turn, true)).toBe(true)
      expect([1, 3].filter(skos => wchodziWPobocze([((d + skos) & 7) as Dir], turn, false))).toHaveLength(1)
    }
    for (const k of [1, -1])
      each(crossingShape('W', false, true), (x, y, z) => {
        if (y > 0.12 && y < 1.1) expect(Math.abs(x - k * z) / Math.SQRT2).toBeGreaterThan(0.28)
      })
  })

  it('sygnalizator ma światła tam, gdzie zapala je gra', () => {
    for (const s of [lightSignal(), semaphoreMast(), semaphoreArm(), glowDot()]) sound(s, 700)
    for (const [shape, [x, y, z]] of [
      [lightSignal(), LIGHTS.go],
      [lightSignal(), LIGHTS.stop],
      [semaphoreMast(), LENS_AT]
    ] as const) {
      let near = Infinity
      each(shape, (px, py, pz) => (near = Math.min(near, Math.hypot(px - x, py - y, pz - z))))
      expect(near).toBeLessThan(0.06)
    }
  })

  it('stacje mają tablice, lampy i zegary, a nazwa mieści się na tablicy', () => {
    for (const {id, long: pola, layers, deep} of STOPS.values()) {
      const part = layers[0] === 'tram' && !deep ? 'jeden' : undefined
      const m = stationModel(id, 3, part)
      expect(m.boards.length, id).toBeGreaterThan(0)
      expect(m.lamps.length, id).toBeGreaterThan(0)
      const long = nameBoards(id, 3, 'Szczebrzeszyn Dolny Zachodni', part)
      sound(long, 30_000)
      each(long, x => expect(Math.abs(x)).toBeLessThan(pola / 2 + 0.02))
    }
    expect(stationModel('rail-5', 1).dials).toHaveLength(4)
    expect(stationModel('rail-3', 1).dials).toHaveLength(2)
  })

  it('napis ściska się do zadanej szerokości i zna polskie litery', () => {
    const s = new Bricks()
    write(s, 0, 0, 0, 0, 'ZAŻÓŁĆ GĘŚLĄ JAŹŃ', 0.2, '#000000', {fit: 1})
    let wide = 0
    each(s, x => (wide = Math.max(wide, Math.abs(x))))
    expect(wide).toBeLessThan(0.56)
    expect(textWidth('AB')).toBeGreaterThan(textWidth('A'))
  })

  it('drobiazgi z przejazdu są tanie', () => {
    for (let v = 0; v < 5; v++) sound(driver(v), 320)
    for (let v = 0; v < 4; v++) sound(crossingHut(v), 1200)
    for (const kind of ['kolo', 'zderzak', 'kolpak', 'lusterko', 'kapelusz', 'rogatka', 'parasol'] as const) sound(debris(kind), 700)
    for (const gates of [false, true]) sound(approachSign(gates), 80)
    sound(barrierArm(0.92), 260)
  })
})
