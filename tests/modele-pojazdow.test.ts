import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {cargoLoad, vehicleSections, vehicleWhole} from '../src/client/render/vehicles/index.ts'
import type {Body} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'

const WAGONS: ReadonlySet<Body> = new Set(['wagon', 'wagon-pietrowy', 'weglarka', 'kryty', 'platforma', 'cysterna'])
const EPS = 0.006

function range(s: Shape, axis: 0 | 1 | 2): [number, number] {
  let low = Infinity
  let high = -Infinity
  for (let i = axis; i < s.position.length; i += 3) {
    low = Math.min(low, s.position[i]!)
    high = Math.max(high, s.position[i]!)
  }
  return [low, high]
}
const built = VEHICLE_LIST.map(v => ({v, sections: vehicleSections(v)}))
const triangles = (s: Shape): number => s.vertices / 3

describe('modele pojazdów', () => {
  it('buduje każdy pojazd z tylu członów, ile ma w katalogu', () => {
    for (const {v, sections} of built) {
      expect(sections.length, v.id).toBe(v.look.sections)
      for (const s of sections) expect(triangles(s), v.id).toBeGreaterThan(60)
    }
  })

  it('mieści każdy człon w jego długości, szerokości i wysokości', () => {
    for (const {v, sections} of built) {
      const half = v.look.length / 2
      for (const [i, s] of sections.entries()) {
        const where = `${v.id}, człon ${i}`
        const [x0, x1] = range(s, 0)
        const [z0, z1] = range(s, 2)
        const [y0, y1] = range(s, 1)
        expect(x0, `${where}: tył`).toBeGreaterThanOrEqual(-half - EPS)
        expect(x1, `${where}: przód`).toBeLessThanOrEqual(half + EPS)
        expect(x1 - x0, `${where}: długość`).toBeGreaterThan(v.look.length - 0.06)
        expect(Math.max(-z0, z1), `${where}: szerokość`).toBeLessThanOrEqual(0.26 + EPS)
        expect(y0, `${where}: pod szynami`).toBeGreaterThanOrEqual(-0.01)
        expect(y1, `${where}: wysokość`).toBeGreaterThan(0.2)
        expect(y1, `${where}: wysokość`).toBeLessThan(1)
      }
    }
  })

  it('trzyma budżet trójkątów', () => {
    const over = built.flatMap(({v, sections}) =>
      sections.map((s, i) => ({id: `${v.id}/${i}`, n: triangles(s)})).filter(s => s.n > (WAGONS.has(v.look.body) ? 600 : 700))
    )
    expect(over).toEqual([])
  })

  it('nie zostawia dziur w liczbach ani pustych normalnych', () => {
    for (const {v, sections} of built) {
      for (const s of sections) {
        for (const list of [s.position, s.normal, s.color, s.fx]) expect(list.every(Number.isFinite), v.id).toBe(true)
        expect(s.normal.length, v.id).toBe(s.position.length)
        expect(s.color.length, v.id).toBe(s.position.length)
        expect(s.fx.length, v.id).toBe(s.vertices * 4)
        let empty = 0
        for (let i = 0; i < s.normal.length; i += 9) if (Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!) < 0.5) empty++
        expect(empty, `${v.id}: trójkąty bez pola`).toBe(0)
      }
    }
  })

  it('daje ten sam kształt dla tych samych danych', () => {
    for (const {v, sections} of built) {
      const again = vehicleSections(v)
      for (const [i, s] of sections.entries()) {
        expect(again[i]!.position, v.id).toEqual(s.position)
        expect(again[i]!.color, v.id).toEqual(s.color)
      }
    }
  })

  it('maluje pojazd na kolory gracza, a kształtu nie rusza', () => {
    const paint = {body: '#123456', accent: '#fedcba'}
    for (const {v, sections} of built) {
      const painted = vehicleSections(v, paint)
      for (const [i, s] of sections.entries()) {
        expect(painted[i]!.position.length, v.id).toBe(s.position.length)
        expect(painted[i]!.color, `${v.id}, człon ${i}`).not.toEqual(s.color)
      }
    }
  })

  it('zapala okna albo lampy w każdym pojeździe, który wozi ludzi', () => {
    for (const {v, sections} of built) {
      if (v.class === 'towarowy' || v.id === 'drezyna') continue
      for (const [i, s] of sections.entries()) expect(s.fx.some((v, k) => k % 4 === 0 && v > 0), `${v.id}, człon ${i}`).toBe(true)
    }
  })

  it('składa cały pojazd w linii, środkiem w zerze', () => {
    for (const {v, sections} of built) {
      const whole = vehicleWhole(v)
      expect(whole.vertices, v.id).toBe(sections.reduce((sum, s) => sum + s.vertices, 0))
      const [x0, x1] = range(whole, 0)
      expect(Math.abs(x0 + x1), v.id).toBeLessThan(0.05)
      expect(x1 - x0, v.id).toBeLessThanOrEqual(v.look.length * v.look.sections + 2 * EPS)
    }
  })

  it('stawia odbierak najwyżej na dwóch członach', () => {
    for (const {v, sections} of built) {
      if (!v.look.extras?.includes('pantograf')) continue
      const raised = sections.filter(s => range(s, 1)[1] > 0.88).length
      expect(raised, v.id).toBeGreaterThanOrEqual(1)
      expect(raised, v.id).toBeLessThanOrEqual(2)
    }
  })
})

describe('ładunek', () => {
  const freight = VEHICLE_LIST.filter(v => v.class === 'towarowy')

  it('pustego wagonu nie widać, a pełny mieści się w obrysie', () => {
    for (const v of freight) {
      expect(cargoLoad(v, '#33303b', 0).vertices, v.id).toBe(0)
      for (const color of ['#33303b', '#a8703d', '#8d9bb0', '#e0b23a']) {
        const load = cargoLoad(v, color, 1)
        expect(load.vertices, v.id).toBeGreaterThan(0)
        expect(load.position.every(Number.isFinite), v.id).toBe(true)
        expect(range(load, 0)[1], v.id).toBeLessThanOrEqual(v.look.length / 2 + EPS)
        expect(range(load, 0)[0], v.id).toBeGreaterThanOrEqual(-v.look.length / 2 - EPS)
        expect(range(load, 2)[1], v.id).toBeLessThanOrEqual(0.26 + EPS)
        expect(range(load, 1)[0], v.id).toBeGreaterThan(0.05)
        expect(triangles(load), v.id).toBeLessThanOrEqual(300)
      }
    }
  })

  it('rośnie razem z zapełnieniem', () => {
    for (const id of ['towarowy-eaos', 'towarowy-falns', 'towarowy-es']) {
      const top = (fill: number): number => range(cargoLoad(vehicle(id), '#33303b', fill), 1)[1]
      expect(top(0.3), id).toBeLessThan(top(0.7))
      expect(top(0.7), id).toBeLessThan(top(1))
    }
  })

  it('osobowym nic nie dokłada', () => {
    expect(cargoLoad(vehicle('en57'), '#33303b', 1).vertices).toBe(0)
  })
})
