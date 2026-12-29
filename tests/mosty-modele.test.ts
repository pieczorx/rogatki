import {describe, expect, it} from 'vitest'
import {Shape} from '../src/client/render/kit.ts'
import {bridgeModel, type Load} from '../src/client/render/models/mosty/index.ts'
import {HALF, pave, roadPicture} from '../src/client/render/models/nawierzchnie.ts'
import {BRIDGE_LIST, type BridgeType, deckAt, deckLevel, isShared} from '../src/shared/catalog/mosty.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {naMostach} from '../src/shared/ukladanie.ts'

const LIMIT = 6000
/** Most przez jezioro widać naraz w całości, więc każde jego pole kosztuje mniej */
const PER_TILE = 180
/** Pół autobusu z lusterkiem */
const SZEROKIE_AUTO = 0.13
/** Drut nad torem; pociąg z pantografem musi się pod nim zmieścić */
const WIRE = 1.02

type Tri = [number, number, number][]

function trianglesOf(s: Shape): Tri[] {
  const out: Tri[] = []
  for (let i = 0; i < s.position.length; i += 9)
    out.push([0, 3, 6].map(k => [s.position[i + k]!, s.position[i + k + 1]!, s.position[i + k + 2]!] as [number, number, number]))
  return out
}

/** Wysokości wszystkich ścianek nad punktem */
function heights(tris: Tri[], x: number, z: number): number[] {
  const out: number[] = []
  for (const [a, b, c] of tris as [number, number, number][][]) {
    const area = (b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2])
    if (Math.abs(area) < 1e-9) continue
    const u = ((x - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (z - a![2])) / area
    const v = ((b![0] - a![0]) * (z - a![2]) - (x - a![0]) * (b![2] - a![2])) / area
    if (u < 0 || v < 0 || u + v > 1) continue
    out.push(a![1] + u * (b![1] - a![1]) + v * (c![1] - a![1]))
  }
  return out
}

const loadsOf = (b: BridgeType): Load[] => [
  'goly',
  ...(b.carries.includes('auto') ? (['droga'] as const) : []),
  ...(b.carries.includes('pociag') ? (['tor'] as const) : []),
  ...(isShared(b) ? (['oba'] as const) : [])
]
const lengths = (b: BridgeType): number[] => [...new Set([b.min, Math.round((b.min + b.max) / 2), b.max])]

describe.each(BRIDGE_LIST.map(b => [b.id, b] as const))('model mostu %s', (id, b) => {
  it('mieści się w budżecie i nie ma dziur w liczbach', () => {
    for (const n of lengths(b))
      for (const diagonal of b.carries.includes('auto') ? [false] : [false, true])
        for (const load of loadsOf(b)) {
          const {shape} = bridgeModel(id, n, diagonal, load)
          expect(shape.vertices / 3, `${n} ${load}`).toBeLessThanOrEqual(Math.max(LIMIT, n * PER_TILE))
          expect(shape.vertices).toBeGreaterThan(30)
          expect(shape.position.every(Number.isFinite)).toBe(true)
        }
  })

  it('nad pomostem jest pusto tam, gdzie się jedzie', () => {
    if (!b.carries.includes('auto') && !b.carries.includes('pociag')) return
    for (const n of lengths(b)) {
      const load = b.carries.includes('pociag') ? 'tor' : 'droga'
      const tris = trianglesOf(bridgeModel(id, n, false, load).shape)
      const train = b.carries.includes('pociag')
      for (let x = -n / 2 + 0.06; x < n / 2; x += 0.11)
        for (const z of [-0.24, -0.16, 0, 0.16, 0.24]) {
          // Pudło wagonu jest szerokie, ale do drutu sięga tylko pantograf pośrodku
          const high = train ? (Math.abs(z) > 0.2 ? 0.8 : WIRE) : Math.abs(z) > 0.2 ? 0.35 : 0.5
          const deck = deckAt(b, n, x + (n - 1) / 2)
          const inside = heights(tris, x, z).filter(y => y > deck + 0.13 && y < deck + high)
          expect(inside, `${n} x=${x.toFixed(2)} z=${z}`).toEqual([])
        }
    }
  })

  it('deski są pod stopami, a nie pod wodą ani nad głową', () => {
    if (!b.carries.includes('pieszo')) return
    // Między deskami są szpary, a w kładce linowej i między kamieniami całkiem spore
    const gaps = id === 'kamienie' ? 0.5 : id === 'linowa' ? 0.4 : 0.2
    for (const n of lengths(b)) {
      const tris = trianglesOf(bridgeModel(id, n).shape)
      let [seen, hit] = [0, 0]
      for (let x = -n / 2 + 0.1; x < n / 2 - 0.05; x += 0.07) {
        seen++
        const foot = deckAt(b, n, x + (n - 1) / 2) + 0.03
        if (heights(tris, x, 0.03).some(y => Math.abs(y - foot) < 0.07)) hit++
      }
      expect(1 - hit / seen, `${n}: ${hit}/${seen}`).toBeLessThanOrEqual(gaps)
    }
  })
})

/** Najwyższa ścianka w każdym oczku siatki, licząc od pomostu; -9 = nic tam nie leży */
const STEP = 0.02
const [WIDE, SIDE] = [0.36, Math.round(0.72 / STEP) + 1]
function tops(s: Shape, b: BridgeType, n: number, from: number, to: number): Float32Array {
  const cols = Math.round((to - from) / STEP) + 1
  const out = new Float32Array(cols * SIDE).fill(-9)
  const p = s.position
  for (let i = 0; i < p.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [
      p[i]!,
      p[i + 1]!,
      p[i + 2]!,
      p[i + 3]!,
      p[i + 4]!,
      p[i + 5]!,
      p[i + 6]!,
      p[i + 7]!,
      p[i + 8]!
    ]
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(area) < 1e-9) continue
    const [i0, i1] = [Math.ceil((Math.min(ax, bx, cx) - from) / STEP), Math.floor((Math.max(ax, bx, cx) - from) / STEP)]
    const [j0, j1] = [Math.ceil((Math.min(az, bz, cz) + WIDE) / STEP), Math.floor((Math.max(az, bz, cz) + WIDE) / STEP)]
    for (let q = Math.max(0, i0); q <= Math.min(cols - 1, i1); q++)
      for (let j = Math.max(0, j0); j <= Math.min(SIDE - 1, j1); j++) {
        const [x, z] = [from + q * STEP, j * STEP - WIDE]
        const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area
        const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
        const up = ay + u * (by - ay) + v * (cy - ay) - deckAt(b, n, x + (n - 1) / 2)
        // Wieże, liny i dach wiszą nad jezdnią i nic do niej nie mają
        if (up < 0.13 && up > out[q * SIDE + j]!) out[q * SIDE + j] = up
      }
  }
  return out
}

/** Droga od brzegu do brzegu, taka sama, jaką kładzie ulica */
function roadOver(b: BridgeType, n: number, kind: number): Shape {
  const s = new Shape()
  const level = (i: number): number => (i < 0 || i >= n ? 0 : deckLevel(b, i, n))
  for (let i = -1; i <= n; i++) {
    const rise = [0, 0, 0, 0, 0, 0, 0, 0]
    for (const [d, to] of [
      [2, i + 1],
      [6, i - 1]
    ] as const)
      rise[d] = (level(to) - level(i)) / 2
    pave(
      {s, x: i, y: 0, mask: 0b01000100, level: level(i), rise},
      ROADS.find(r => r.id === kind)!,
      {
        high: true,
        deck: i >= 0 && i < n
      }
    )
  }
  const out = new Shape()
  out.add(s, -n / 2, 0, -0.5)
  return out
}

describe.each(BRIDGE_LIST.filter(b => b.carries.includes('auto')).map(b => [b.id, b] as const))('jezdnia na moście %s', (id, b) => {
  it.each(ROADS.map(r => [r.key, r.id] as const))('%s leży na wierzchu na całej szerokości, także na wjeździe', (_, kind) => {
    for (const n of [b.min, b.max]) {
      const [from, to] = [-n / 2 - 0.44, n / 2 + 0.44]
      const deck = tops(bridgeModel(id, n, false, 'droga').shape, b, n, from, to)
      const road = tops(roadOver(b, n, kind), b, n, from, to)
      let [worst, where] = [9, '']
      for (let q = 0; q * SIDE < deck.length; q++)
        for (let j = 0; j < SIDE; j++) {
          const [x, z] = [from + q * STEP, j * STEP - WIDE]
          // Poza jezdnią zostają deski, a na brzegu droga gruntowa ma poszarpane pobocze
          if (Math.abs(z) > (Math.abs(x) < n / 2 - 1e-6 ? HALF : 0.22) - 0.004) continue
          const gap = road[q * SIDE + j]! - deck[q * SIDE + j]!
          if (gap < worst) [worst, where] = [gap, `${n} pól, x=${x.toFixed(2)} z=${z.toFixed(2)}`]
        }
      expect(worst, where).toBeGreaterThan(0.012)
    }
  })
})

describe('przekroje na moście', () => {
  it('na zwykły most wchodzi tylko taka droga, której wszystkie pasy leżą na jezdni mostu', () => {
    const naMost = PRZEKROJE.filter(naMostach)
    expect(naMost.map(p => p.key)).toEqual(['jedno', 'jedno-2'])
    for (const p of naMost) for (const q of p.pasy) expect(Math.abs(q.at - p.wide / 2) + SZEROKIE_AUTO, p.key).toBeLessThanOrEqual(HALF)
    // Reszta zahaczyłaby o barierki, więc idzie nad wodą estakadą
    for (const p of PRZEKROJE.filter(k => !naMostach(k))) expect(p.wide > 1 || p.half > HALF, p.key).toBe(true)
  })
})

describe('nawierzchnie', () => {
  it('każda ma swój obrazek w rozsądnej cenie trójkątów', () => {
    const looks = ROADS.map(r => roadPicture(r.id))
    for (const s of looks) {
      expect(s.position.every(Number.isFinite)).toBe(true)
      expect(s.vertices / 3).toBeLessThan(1600)
    }
    expect(new Set(looks.map(s => s.position.join())).size).toBe(ROADS.length)
  })
})
