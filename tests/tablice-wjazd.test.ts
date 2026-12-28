import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {type Entry, tablice} from '../src/client/render/signs.ts'
import {world} from '../src/client/world.ts'
import {PLOT} from '../src/shared/balance.ts'
import {WALKWAYS} from '../src/shared/drogi.ts'
import {bit, type Dir, DX, DY, opposite, tileKey} from '../src/shared/geo.ts'
import {PRZEKROJE, zapisz} from '../src/shared/pasy.ts'
import type {TownInfo} from '../src/shared/protocol.ts'
import {Terrain} from '../src/shared/worldgen.ts'

/** Miejscowość na dziewięciu działkach wokół początku mapy i drogi, które przez nią przechodzą */
const town = {id: 7, name: 'Tabliczkowo', x: PLOT >> 1, y: PLOT >> 1, population: 900, owner: null} as unknown as TownInfo
const [OD, DO] = [-PLOT, PLOT * 2 - 1]
type Warstwa = 'road' | 'rail' | 'surface' | 'pasy'
const mapa: Record<Warstwa, Map<number, number>> = {road: new Map(), rail: new Map(), surface: new Map(), pasy: new Map()}

beforeEach(() => {
  for (const m of Object.values(mapa)) m.clear()
  world.reset(1)
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'blocked').mockReturnValue(false)
  vi.spyOn(world, 'tram').mockReturnValue(0)
  for (const k of Object.keys(mapa) as Warstwa[]) vi.spyOn(world, k).mockImplementation((x, y) => mapa[k].get(tileKey(x, y)) ?? 0)
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) world.plots.set(tileKey(x, y), town.id)
})
afterEach(() => {
  vi.restoreAllMocks()
  world.reset(1)
})

/** Prosto przez całą miejscowość i kawałek za nią, w stronę `d`, w rzędzie `rzad` */
function prosta(warstwa: 'road' | 'rail', d: Dir, rzad: number, surface = 4, pasy = 0): void {
  for (let i = OD - 5; i <= DO + 5; i++) {
    const key = DX[d] ? tileKey(i, rzad) : tileKey(rzad, i)
    mapa[warstwa].set(key, bit(d) | bit(opposite(d)))
    mapa.surface.set(key, surface)
    if (pasy) mapa.pasy.set(key, pasy)
  }
}
/** Gdzie stoi tablica: pole obok drogi */
const pole = (s: Entry): [number, number] => [s.x + DY[s.d] * s.strona, s.y - DX[s.d] * s.strona]

it('droga ma na każdym wjeździe jedną tablicę po prawej ręce wjeżdżających', () => {
  prosta('road', 2, 3)
  const list = tablice(town)
  expect(list).toHaveLength(2)
  expect(list.every(s => s.droga)).toBe(true)
  // Z zachodu wjeżdża się na wschód, więc prawa ręka to południe, a ze wschodu północ
  expect(list.map(pole)).toEqual(
    expect.arrayContaining([
      [OD, 4],
      [DO, 2]
    ])
  )
})

it('aleja też ma jedną, choć zajmuje dwa pola', () => {
  const aleja = PRZEKROJE.find(p => p.key === '2+2')!
  for (let kol = 0; kol < 2; kol++) prosta('road', 2, 3 + kol, 4, zapisz({rola: 'prosta', przekroj: aleja, dir: 2, kol}))
  const list = tablice(town)
  expect(list).toHaveLength(2)
  expect(list.map(pole)).toEqual(
    expect.arrayContaining([
      [OD, 5],
      [DO, 2]
    ])
  )
})

it('ta z klombem stoi tylko tam, gdzie tor albo ścieżka wchodzi z dala od drogi', () => {
  prosta('road', 2, 3)
  prosta('rail', 2, 6)
  expect(tablice(town).every(s => s.droga)).toBe(true)
  prosta('rail', 4, 4)
  prosta('road', 4, -PLOT + 1, WALKWAYS[0]!.id)
  const zKlombem = tablice(town).filter(s => !s.droga)
  expect(zKlombem.map(s => s.x).toSorted((a, b) => a - b)).toEqual([-PLOT + 1, -PLOT + 1, 4, 4])
})
