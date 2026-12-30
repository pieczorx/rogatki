import {describe, expect, it} from 'vitest'
import {type Dir, dirsOf, DX, DY, type Point} from '../src/shared/geo.ts'
import {planujPare, ROZJAZD_KOLEI, type Zasady} from '../src/shared/pary.ts'
import {type Stojacy, psujePeron} from '../src/shared/przystanki.ts'
import {checkTrack, planOsobno, polaczenia, type TileView, type TorGora, zTorem} from '../src/shared/rail.ts'
import {chwycKoniec} from '../src/shared/tramwaj.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Dwie linie obok siebie, łączenie tylko tam, gdzie wskazał gracz, i tor przy peronie */

const LIMITS = {tunnels: true}
const PUSTY: TileView = {
  kind: () => Terrain.GRASS,
  rail: () => 0,
  tram: () => 0,
  road: () => 0,
  blocked: () => false,
  bridge: () => undefined
}
const odcinek = (x: number, y: number, d: Dir, n: number): Point[] =>
  Array.from({length: n}, (_, i) => ({x: x + DX[d] * i, y: y + DY[d] * i}))
const tor = (path: Point[]): TorGora => ({path, wiadukty: []})
/** Stara linia: jeden tor od (0, 0) na południe */
const STARA = zTorem(PUSTY, 'rail', tor(odcinek(0, 0, 4, 21)))
const p = (x: number, y: number): Point => ({x, y})

describe('tor tuż obok toru', () => {
  const osobno = (view: TileView, from: Point, to: Point): Point[] => planOsobno(view, 'rail', from, to, LIMITS)!

  it('biegnie pole przy polu i nigdzie nie zrasta się ze starym', () => {
    const path = osobno(STARA, p(1, 0), p(1, 20))
    expect(path.every(q => q.x === 1)).toBe(true)
    expect(path).toHaveLength(21)
    expect(polaczenia(STARA, 'rail', path)).toEqual([])
    expect(checkTrack(STARA, 'rail', path, LIMITS).error).toBeNull()
  })

  it('zaczęty w środku starego odchodzi od razu tam, a nie gdzieś dalej', () => {
    const path = osobno(STARA, p(0, 5), p(1, 15))
    expect(path[1]).toEqual(p(1, 6))
    expect(polaczenia(STARA, 'rail', path)).toEqual([p(0, 5)])
  })

  it('zaczęty przed końcem linii przedłuża ją, zamiast kłaść drugą obok', () => {
    const path = osobno(STARA, p(0, 15), p(0, 30))
    expect(path.every(q => q.x === 0)).toBe(true)
    expect(polaczenia(STARA, 'rail', path)).toEqual([p(0, 20)])
  })

  it('przecina starą linię na krzyż, bez rozjazdu', () => {
    const path = osobno(STARA, p(-8, 4), p(8, 14))
    expect(polaczenia(STARA, 'rail', path)).toEqual([])
    const both = zTorem(STARA, 'rail', tor(path))
    const [x] = path.filter(q => q.x === 0)
    expect(dirsOf(both.rail(x!.x, x!.y))).toEqual([0, 2, 4, 6])
  })

  it('w środek starego wchodzi łagodnym łukiem', () => {
    const path = osobno(STARA, p(9, 6), p(0, 12))
    const [przed, na] = path.slice(-2)
    expect(na).toEqual(p(0, 12))
    expect(przed!.y).not.toBe(12)
  })

  it('łączy dwa wskazane tory', () => {
    const dwie = zTorem(STARA, 'rail', tor(odcinek(1, 0, 4, 21)))
    const path = osobno(dwie, p(0, 6), p(1, 9))
    expect(polaczenia(dwie, 'rail', path)).toHaveLength(2)
  })

  it('do końca linii przyciąga się tylko od czoła', () => {
    const rail = (x: number, y: number): number => STARA.rail(x, y)
    expect(chwycKoniec(rail, p(0, 21))).toEqual(p(0, 20))
    expect(chwycKoniec(rail, p(1, 21))).toEqual(p(0, 20))
    expect(chwycKoniec(rail, p(0, 7))).toEqual(p(0, 7))
    for (const obok of [p(1, 20), p(1, 0), p(-1, 19), p(1, 7)]) expect(chwycKoniec(rail, obok)).toBeNull()
  })
})

describe('dwa tory obok innych', () => {
  const zasady: Zasady = {layer: 'rail', limits: LIMITS, laczy: true, osobno: () => true, rozjazd: ROZJAZD_KOLEI}
  const para = (view: TileView, from: Point, to: Point): TorGora[] => {
    const plan = planujPare(view, from, to, zasady, true)!
    expect(plan.ciasno).toBe(false)
    return plan.tory
  }
  const poloz = (view: TileView, tory: readonly TorGora[]): TileView => tory.reduce((v, t) => zTorem(v, 'rail', t), view)
  const PARA = poloz(PUSTY, para(PUSTY, p(0, 0), p(0, 40)))
  const styki = (view: TileView, tory: readonly TorGora[]): Point[] => tory.flatMap(t => polaczenia(view, 'rail', t.path))
  /** Tory pary z `PARA` leżą na x = 0 i na jednym z sąsiednich pól */
  const bok = PARA.rail(1, 20) ? 1 : -1

  it('nowa para nie bierze starego toru za swoją połowę', () => {
    for (const x of [1, -1]) {
      const tory = para(STARA, p(x, 0), p(x, 20))
      expect(tory[1]!.path.every(q => q.x === 2 * x)).toBe(true)
      expect(styki(STARA, tory)).toEqual([])
    }
  })

  it('para przy parze to cztery osobne tory', () => {
    const tory = para(PARA, p(2 * bok, 0), p(2 * bok, 40))
    expect(styki(PARA, tory)).toEqual([])
    const all = poloz(PARA, tory)
    for (const x of [0, 1, 2, 3]) expect(dirsOf(all.rail(x * bok, 20))).toEqual([0, 4])
  })

  it('para przedłuża parę: każdy tor trafia w swój', () => {
    const tory = para(PARA, p(0, 40), p(0, 60))
    expect(styki(PARA, tory).map(q => [Math.abs(q.x), q.y])).toEqual(
      expect.arrayContaining([
        [0, 40],
        [1, 40]
      ])
    )
  })

  it('z boku wchodzi w linię dwoma łukami, w dwie strony, i nic się przy tym nie krzyżuje', () => {
    for (const x of [20, -20]) {
      const tory = para(PARA, p(x, 20), p(0, 20))
      const all = styki(PARA, tory)
      expect(all).toHaveLength(2)
      // Oba w bliższym torze, po obu stronach wskazanego miejsca
      expect(new Set(all.map(q => q.x)).size).toBe(1)
      expect(Math.min(...all.map(q => q.y))).toBeLessThan(20)
      expect(Math.max(...all.map(q => q.y))).toBeGreaterThan(20)
      const razem = poloz(PARA, tory)
      for (const q of all) expect(dirsOf(razem.rail(q.x, q.y))).toHaveLength(3)
    }
  })

  it('przez inną parę przechodzi na krzyż', () => {
    const tory = para(PARA, p(-14, 20), p(14, 20))
    expect(styki(PARA, tory)).toEqual([])
  })

  it('drugi tor dorobiony do linii dalej się w nią włącza', () => {
    const tory = para(STARA, p(0, 0), p(0, 20))
    expect(styki(STARA, tory).length).toBeGreaterThanOrEqual(2)
  })
})

describe('tor przy peronie', () => {
  const domyslny: Stojacy = {layer: 'rail', x: 0, y: 10, axis: 0, side: 2, level: 3, type: 'rail-kladka'}
  const peron = (more: Partial<Stojacy> = {}): Stojacy => ({...domyslny, ...more})
  const zle = (path: Point[], s = peron(), view = STARA): Point | null => psujePeron(view, 'rail', [path], [s])?.at ?? null

  it('tor obok i rozjazd zaraz za peronem nikomu nie przeszkadzają', () => {
    expect(zle(odcinek(-3, 0, 4, 21))).toBeNull()
    expect(zle([p(0, 14), p(-1, 15), p(-1, 16)])).toBeNull()
  })

  it('przy samym peronie nie da się skręcić, a gra pokazuje które to pole', () => {
    expect(zle([p(0, 10), p(1, 11), p(1, 12)])).toEqual(p(0, 10))
  })
})

describe('w prawdziwej grze', () => {
  const g = new TestGame()
  const ala = g.join('ala')
  Object.assign(ala, {level: 25, money: 5e7})
  const {world} = g
  const wolne = (x: number, y: number): boolean =>
    isBuildable(world.kind(x, y)) && !world.blocked(x, y) && !world.road(x, y) && world.stok(x, y) === 0
  const [x, y] = ((): [number, number] => {
    const home = world.towns.get(world.spawnTown!)!
    for (let r = 10; r < 400; r += 5)
      for (let a = 0; a < 6.28; a += 0.13) {
        const [x0, y0] = [Math.round(home.x + Math.cos(a) * r), Math.round(home.y + Math.sin(a) * r)]
        if (Array.from({length: 14 * 30}, (_, i) => wolne(x0 + (i % 14), y0 + Math.floor(i / 14))).every(Boolean)) return [x0 + 6, y0]
      }
    throw new Error('Nie ma łąki')
  })()
  g.put(ala, x, y + 12)
  const kladz = (path: Point[]): void => void g.do(ala, {t: 'tor', layer: 'rail', path: path.map(q => [q.x, q.y])})

  it('dwa tory pole przy polu leżą osobno także na serwerze', () => {
    kladz(odcinek(x, y, 4, 24))
    g.do(ala, {t: 'stacja', layer: 'rail', x, y: y + 10, axis: 0, type: 'rail-dlugi'})
    const side = [...world.stations.values()].at(-1)!.side === 2 ? -1 : 1
    kladz(odcinek(x + side, y, 4, 24))
    for (let i = 1; i < 23; i++) expect(dirsOf(world.rail(x + side, y + i))).toEqual([0, 4])
    expect(dirsOf(world.rail(x, y + 10))).toEqual([0, 4])
  })

  it('rozjazd na końcu długiego peronu staje, a w jego środku nie', () => {
    const s = [...world.stations.values()].at(-1)!
    const away = s.side === 2 ? -1 : 1
    // Peron ma jedenaście pól, więc ostatnie jest pięć pól od środka
    kladz([
      {x, y: y + 15},
      {x: x + away, y: y + 16}
    ])
    expect(dirsOf(world.rail(x, y + 15))).toHaveLength(3)
    expect(
      g.refusal(ala, {
        t: 'tor',
        layer: 'rail',
        path: [
          [x, y + 10],
          [x + away, y + 11]
        ]
      })
    ).toMatch(/Przy peronie tor musi biec prosto/)
  })
})
