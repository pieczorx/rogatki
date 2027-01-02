import {beforeAll, describe, expect, it} from 'vitest'
import {type BiomeId, biomeIndex} from '../src/shared/biomy.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import type {Shape} from '../src/client/render/kit.ts'
import {buildingModel} from '../src/client/render/models/index.ts'
import {blendAt, PAINTS} from '../src/client/render/paleta.ts'
import {naPodlozu} from '../src/client/render/podloza.ts'
import {world} from '../src/client/world.ts'

/** Podwórko bierze kolor ziemi, na której stoi budynek, a śnieg nie pada pod dachem */

const TRAWA = 2
const CZYSTY = 6
const pora = (s: Shape, v: number): number => s.fx[v * 4 + 3]! >> 5

/** Środek krainy, daleko od granicy, żeby barwa nie była mieszana */
function gdzie(id: BiomeId): [number, number] {
  for (let r = 0; r < 6000; r += 25)
    for (let a = 0; a < 6.28; a += 25 / Math.max(25, r)) {
      const [x, y] = [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]
      if (world.gen.biome(x, y) === id && blendAt(x, y).t === 0 && world.gen.kind(x, y) === Terrain.GRASS) return [x, y]
    }
  throw new Error(`Nie ma krainy ${id}`)
}

/** Wierzchołki trawnika w oryginale */
const trawnik = (s: Shape): number[] =>
  Array.from({length: s.fx.length / 4}, (_, v) => v).filter(v => pora(s, v) === TRAWA && s.position[v * 3 + 1]! < 0.0065)

describe('podwórko w kolorze krainy', () => {
  beforeAll(() => world.reset(2026))

  it('na łąkach model zostaje taki, jaki był, bez żadnej kopii', () => {
    const s = buildingModel('namiot', 1)
    expect(naPodlozu(s, 'namiot', ...gdzie('laki'))).toBe(s)
  })

  it.each(['pustynia', 'kanion', 'lodowiec', 'wulkan', 'wrzosowiska'] as const)('w krainie %s trawnik namiotu, domu i bloku ma barwę ziemi', id => {
    const [x, y] = gdzie(id)
    const ziemia = PAINTS[biomeIndex(id)]!.land[Terrain.GRASS][0]
    for (const typ of ['namiot', 'karton', 'dom', 'blok']) {
      const s = buildingModel(typ, 3)
      const nowy = naPodlozu(s, typ, x, y)
      const pola = trawnik(s)
      expect(pola.length, typ).toBeGreaterThan(0)
      for (const v of pola)
        for (let k = 0; k < 3; k++) {
          const stosunek = nowy.color[v * 3 + k]! / ziemia[k as 0 | 1 | 2]
          expect(stosunek, `${typ} ${k}`).toBeGreaterThan(0.84)
          expect(stosunek, `${typ} ${k}`).toBeLessThan(1.14)
        }
      // Reszta modelu i wszystkie położenia są nietknięte
      expect(nowy.position).toBe(s.position)
      const sciany = Array.from({length: s.fx.length / 4}, (_, v) => v).filter(v => pora(s, v) !== TRAWA)
      expect(sciany.every(v => nowy.color[v * 3] === Math.fround(s.color[v * 3]!) && pora(nowy, v) === pora(s, v))).toBe(true)
      // Drugi raz ta sama kopia, a nie następna
      expect(naPodlozu(s, typ, x, y)).toBe(nowy)
    }
  })

  it('park, skwer i działki zostają zielone także na pustyni', () => {
    const [x, y] = gdzie('pustynia')
    for (const typ of ['park', 'skwer', 'dzialki', 'stadion']) {
      const s = buildingModel(typ, 1)
      expect(naPodlozu(s, typ, x, y), typ).toBe(s)
    }
    // Boisko ma zieloną murawę, a piasek dopiero za linią
    const s = buildingModel('boiskowiejskie', 1)
    const b = naPodlozu(s, 'boiskowiejskie', x, y)
    const murawa = Array.from({length: s.fx.length / 4}, (_, v) => v).filter(v => pora(s, v) === TRAWA && s.position[v * 3 + 1]! > 0.0065)
    expect(murawa.length).toBeGreaterThan(0)
    expect(murawa.every(v => b.color[v * 3] === Math.fround(s.color[v * 3]!))).toBe(true)
  })

  it('gdzie śnieg nigdy nie pada na ziemię, tam nie leży też na podwórku', () => {
    const s = buildingModel('namiot', 1)
    const na = (id: BiomeId): number => pora(naPodlozu(s, 'namiot', ...gdzie(id)), trawnik(s)[0]!)
    expect(na('pustynia')).toBe(CZYSTY)
    expect(na('wrzosowiska')).toBe(TRAWA)
  })
})

describe('zima pod dachem', () => {
  /** Najniższa rzecz w tym miejscu, na którą pada z góry */
  const podloga = (s: Shape, x: number, z: number): number => {
    let [best, kind] = [-1, -1]
    for (let t = 0; t < s.position.length; t += 9) {
      const p = (k: number): [number, number] => [s.position[t + k * 3]!, s.position[t + k * 3 + 2]!]
      const [a, b, c] = [p(0), p(1), p(2)]
      const bok = (u: [number, number], v: [number, number]): number => (v[0] - u[0]) * (z - u[1]) - (v[1] - u[1]) * (x - u[0])
      const [d, e, f] = [bok(a, b), bok(b, c), bok(c, a)]
      const y = Math.max(s.position[t + 1]!, s.position[t + 4]!, s.position[t + 7]!)
      const w = (d >= 0 && e >= 0 && f >= 0) || (d <= 0 && e <= 0 && f <= 0)
      if (w && s.normal[t + 1]! > 0.9 && y < 0.12 && y > best) [best, kind] = [y, pora(s, t / 3)]
    }
    return kind
  }

  it('w namiocie i w szałasie podłoga jest sucha', () => {
    for (let seed = 0; seed < 6; seed++) {
      const namiot = buildingModel('namiot', seed)
      for (const x of [-0.14, 0.02]) for (const z of [-0.3, -0.1]) expect(podloga(namiot, x, z), `namiot ${seed}`).toBe(CZYSTY)
    }
    expect(podloga(buildingModel('szalas', 1), -0.1, -0.15)).toBe(CZYSTY)
  })

  it('dach szałasu nie jest z liści, które zimą się kurczą', () => {
    const IGLY = 3
    for (let seed = 0; seed < 6; seed++) {
      const s = buildingModel('szalas', seed)
      // Dwie połacie po szesnaście gałęzi; drzewo obok jest liściaste, więc igły ma tylko dach
      expect(Array.from({length: s.fx.length / 12}, (_, t) => t).filter(t => pora(s, t * 3) === IGLY)).toHaveLength(2 * 16 * 2)
    }
  })
})
