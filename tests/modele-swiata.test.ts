import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {
  barrierArm,
  BARRIERS,
  BARRIER_HEIGHT,
  bridgeShape,
  buildingModel,
  buildingShape,
  CAR_VARIANTS,
  carName,
  carShape,
  CROSSING_LIGHTS,
  crossingShape,
  depositShape,
  fieldShape,
  kamienicaRog,
  portalShape,
  type PropKind,
  propShape,
  rockShape,
  stationShape,
  type TreeKind,
  treeShape
} from '../src/client/render/models/index.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import type {CrossingCategory} from '../src/shared/protocol.ts'
import type {Resource} from '../src/shared/worldgen.ts'

const SEEDS = Array.from({length: 300}, (_, i) => i * 7919 + 13)
const TREES: TreeKind[] = ['lisciaste', 'swierk', 'brzoza', 'wierzba', 'krzak', 'owocowe']
const PROPS: PropKind[] = [
  'bocian',
  'kapliczka',
  'stog',
  'balot',
  'strach',
  'slup',
  'latarnia',
  'lawka',
  'kiosk',
  'parawan',
  'koza',
  'krowa',
  'owca',
  'traktor',
  'znak',
  'ule',
  'plot'
]
const RESOURCES: Resource[] = ['drewno', 'wegiel', 'ruda', 'zboze', 'bursztyn']
const CATEGORIES: CrossingCategory[] = ['D', 'C', 'B', 'A', 'W']
const HOUSES = new Set(['dom', 'kamienica'])
/** Cudów stoi niewiele, a ogląda się je z bliska; bywają w jednej odmianie, bo prawdziwy też jest jeden */
const WONDERS = new Set(BUILDING_LIST.filter(b => b.group === 'cud').map(b => b.id))

const triangles = (s: Shape): number => s.vertices / 3
const distinct = (make: (seed: number) => Shape): Shape[] => [...new Set(SEEDS.map(make))]

interface Box {
  x: [number, number]
  y: [number, number]
  z: [number, number]
}
function bounds(s: Shape): Box {
  const axis = (k: number): [number, number] => {
    let low = Infinity
    let high = -Infinity
    for (let i = k; i < s.position.length; i += 3) {
      low = Math.min(low, s.position[i]!)
      high = Math.max(high, s.position[i]!)
    }
    return [low, high]
  }
  return {x: axis(0), y: axis(1), z: axis(2)}
}

/** Wspólne dla każdego modelu: liczby są liczbami, tablice do siebie pasują, a trójkąty mają pole */
function sound(s: Shape, budget: number, floor = -0.02): void {
  expect(s.vertices).toBeGreaterThan(0)
  expect(s.vertices % 3).toBe(0)
  for (const list of [s.position, s.normal, s.color]) {
    expect(list.length).toBe(s.vertices * 3)
    expect(list.every(Number.isFinite)).toBe(true)
  }
  expect(s.fx.length).toBe(s.vertices * 4)
  let flat = 0
  for (let i = 0; i < s.normal.length; i += 9) if (Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!) < 0.5) flat++
  expect(flat).toBe(0)
  expect(triangles(s)).toBeLessThanOrEqual(budget)
  expect(bounds(s).y[0]).toBeGreaterThanOrEqual(floor)
}

describe('modele świata', () => {
  it.each(BUILDING_LIST.map(b => [b.id, b.size] as const))('budynek %s mieści się na swoich polach i w budżecie', (id, size) => {
    // Śmigło wiatraka i koło młyńskie wystają za działkę, bo są nad dachami; mierzymy to, co stoi
    const all = distinct(seed => buildingModel(id, seed))
    if (!WONDERS.has(id)) expect(all.length).toBeGreaterThan(1)
    // Każda odmiana to osobna siatka w pamięci
    expect(all.length).toBeLessThanOrEqual(48)
    for (const s of all) {
      sound(s, id === 'parking' ? 10_500 : WONDERS.has(id) ? 9000 : HOUSES.has(id) || size === 1 ? 1800 : size === 2 ? 4700 : 6500, -0.05)
      // Markiza, szyld i korona drzewa mogą lekko wystawać nad chodnik, ale nic nie wchodzi sąsiadowi w ścianę
      const {x, z} = bounds(s)
      expect(Math.max(-x[0], x[1], -z[0], z[1])).toBeLessThanOrEqual(size / 2 + 0.1)
    }
  })

  it('domy i drzewa mają wiele odmian, bo gracz widzi je tysiącami', () => {
    expect(distinct(seed => buildingShape('dom', seed)).length).toBeGreaterThanOrEqual(16)
    expect(distinct(seed => buildingShape('kamienica', seed)).length).toBeGreaterThanOrEqual(8)
    for (const kind of TREES) expect(distinct(seed => treeShape(kind, seed)).length).toBeGreaterThanOrEqual(5)
  })

  it('kamienica na rogu dwóch ulic też trzyma się działki', () => {
    for (const s of distinct(kamienicaRog)) {
      sound(s, 2700)
      const {x, z} = bounds(s)
      expect(Math.max(-x[0], x[1], -z[0], z[1])).toBeLessThanOrEqual(0.6)
    }
  })

  it('każda usługa do kupienia leży na jakiejś półce panelu', () => {
    for (const b of BUILDING_LIST) if (b.group === 'uslugi' && b.price !== null) expect(b.shelf, b.id).toBeDefined()
  })

  it('nieznany budynek zgłasza błąd zamiast rysować nic', () => {
    expect(() => buildingShape('zamek-z-piasku', 1)).toThrow('zamek-z-piasku')
  })

  it.each(TREES)('drzewo %s jest tanie', kind => {
    for (const s of distinct(seed => treeShape(kind, seed))) sound(s, kind === 'krzak' ? 100 : 300)
  })

  it('pole jest niskie i łączy się z sąsiednim bez szwu', () => {
    for (const s of distinct(fieldShape)) {
      sound(s, 360)
      const {x, y, z} = bounds(s)
      expect(y[1]).toBeLessThanOrEqual(0.75)
      expect(Math.max(-x[0], x[1], -z[0], z[1])).toBeLessThanOrEqual(0.62)
    }
  })

  it('skały, złoża i rekwizyty trzymają się ziemi i budżetu', () => {
    for (const s of distinct(rockShape)) sound(s, 120, -0.08)
    for (const r of RESOURCES) {
      sound(depositShape(r), 500)
      const {x, z} = bounds(depositShape(r))
      expect(Math.max(-x[0], x[1], -z[0], z[1])).toBeLessThanOrEqual(1)
    }
    for (const kind of PROPS) for (const s of distinct(seed => propShape(kind, seed))) sound(s, 620)
  })

  it.each(['rail', 'tram'] as const)('stacja %s nie wchodzi w tor, rośnie z poziomem i zostawia miejsce podróżnym', layer => {
    let before = 0
    for (let level = 1; level <= 5; level++) {
      const all = distinct(seed => stationShape(level, layer, seed))
      expect(all.length).toBeGreaterThan(1)
      for (const s of all) {
        sound(s, [1100, 1900, 4600, 6200, 8200][level - 1]!, -0.3)
        const {x, z} = bounds(s)
        expect(z[0]).toBeGreaterThanOrEqual(0.34)
        expect(z[1]).toBeLessThanOrEqual(1.5)
        expect(Math.max(-x[0], x[1])).toBeLessThanOrEqual(level === 1 ? 0.5 : 1.5)
        // Pas 0.44-0.74 od osi toru należy do podróżnych, od peronu po czapkę
        for (let i = 0; i < s.position.length; i += 9) {
          const at = (k: number): number => (s.position[i + k]! + s.position[i + 3 + k]! + s.position[i + 6 + k]!) / 3
          if (at(2) > 0.46 && at(2) < 0.72 && at(1) > 0.26) expect(at(1)).toBeGreaterThan(0.8)
        }
      }
      const {x} = bounds(all[0]!)
      expect(x[1] - x[0]).toBeGreaterThan(before)
      before = x[1] - x[0]
    }
  })

  it.each(CATEGORIES)('przejazd %s zostawia miejsce dla pociągu i kierowcy', category => {
    for (const sign of [false, true]) {
      const s = crossingShape(category, sign)
      sound(s, 1700, -0.31)
      // Wagon: połowa szerokości 0.25, wysokość 0.62 nad szyną. Pod wiaduktem musi się jeszcze zmieścić drut.
      const top = category === 'W' ? 1.15 : 0.8
      for (let i = 0; i < s.position.length; i += 3) {
        const [y, z] = [s.position[i + 1]!, s.position[i + 2]!]
        if (Math.abs(z) < 0.3 && y > 0.07) expect(y).toBeGreaterThanOrEqual(top)
      }
    }
    for (const b of BARRIERS[category]) {
      const tip = b.x + Math.cos(b.turn) * b.length
      // Ramię przecina jezdnię, a nie pobocze
      expect(Math.sign(tip) === Math.sign(b.x) ? Math.abs(tip) : 0).toBeLessThan(0.1)
      expect(Math.abs(b.z)).toBeGreaterThan(0.34)
    }
  })

  it('lampy przejazdu leżą na narysowanych lampach', () => {
    expect(CROSSING_LIGHTS.D).toHaveLength(0)
    expect(CROSSING_LIGHTS.W).toHaveLength(0)
    for (const category of ['C', 'B', 'A'] as const) {
      expect(CROSSING_LIGHTS[category]).toHaveLength(4)
      const s = crossingShape(category, false)
      for (const [x, y, z] of CROSSING_LIGHTS[category]) {
        let near = Infinity
        // Klosz jest jedyną błyszczącą rzeczą na słupku
        for (let i = 0; i < s.vertices; i++) {
          if (s.fx[i * 4 + 1])
            near = Math.min(near, Math.hypot(s.position[i * 3]! - x, s.position[i * 3 + 1]! - y, s.position[i * 3 + 2]! - z))
        }
        expect(near).toBeLessThan(0.07)
      }
    }
  })

  it('rogatka ma zadaną długość, a złamana zwisa i nie sięga ziemi', () => {
    for (const {length} of [...BARRIERS.B, ...BARRIERS.A]) {
      const whole = bounds(barrierArm(length))
      expect(whole.x[1]).toBeCloseTo(length, 1)
      const broken = bounds(barrierArm(length, true))
      expect(broken.x[1]).toBeLessThan(length)
      expect(broken.y[0]).toBeLessThan(whole.y[0])
      expect(broken.y[0] + BARRIER_HEIGHT).toBeGreaterThanOrEqual(-0.02)
      expect(barrierArm(length, true)).toBe(barrierArm(length, true))
    }
  })
  it('auta mają rozmiar auta i opis', () => {
    expect(CAR_VARIANTS).toBeGreaterThanOrEqual(8)
    const names = new Set<string>()
    for (let i = 0; i < CAR_VARIANTS; i++) {
      const s = carShape(i)
      // Średnio około 800: autobus i śmieciarka mają więcej, bo są dwa razy dłuższe
      sound(s, 1400)
      const {x, y, z} = bounds(s)
      expect(y[0]).toBeLessThan(0.02)
      // Najdłuższy jest autobus, a najszerszy parasol budki z lodami
      expect(x[1] - x[0]).toBeLessThanOrEqual(1.25)
      expect(z[1] - z[0]).toBeLessThanOrEqual(0.52)
      names.add(carName(i))
    }
    expect(names.size).toBe(CAR_VARIANTS)
    expect(carShape(CAR_VARIANTS + 2)).toBe(carShape(2))
  })

  it('most ma wierzch pod torem, a portal prześwit dla pociągu', () => {
    for (const diagonal of [false, true]) {
      const s = bridgeShape(diagonal)
      sound(s, 900, -1.6)
      const {x} = bounds(s)
      expect(x[1] - x[0]).toBeGreaterThanOrEqual(diagonal ? 1.4 : 0.99)
    }
    const portal = portalShape()
    sound(portal, 2600, -0.75)
    for (let i = 0; i < portal.position.length; i += 3) {
      const [y, z] = [portal.position[i + 1]!, portal.position[i + 2]!]
      expect(Math.abs(z) < 0.3 && y > 0.02 && y < 0.9).toBe(false)
    }
  })
  it('to samo ziarno daje ten sam kształt', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      for (const {id} of BUILDING_LIST) expect(buildingShape(id, seed)).toBe(buildingShape(id, seed))
      for (const kind of TREES) expect(treeShape(kind, seed)).toBe(treeShape(kind, seed))
      for (const kind of PROPS) expect(propShape(kind, seed)).toBe(propShape(kind, seed))
      expect(stationShape(3, 'rail', seed)).toBe(stationShape(3, 'rail', seed))
      expect(fieldShape(seed)).toBe(fieldShape(seed))
      expect(rockShape(seed)).toBe(rockShape(seed))
    }
  })
})
