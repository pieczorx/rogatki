import {Scene} from 'three'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {Crossings} from '../src/client/render/crossings.ts'
import {stoi} from '../src/client/render/tracks.ts'
import {world} from '../src/client/world.ts'
import type {Station, Train} from '../src/server/types.ts'
import {CHUNK, chunkAt, type Point, tileKey} from '../src/shared/geo.ts'
import {posesBehind} from '../src/shared/motion.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {tempoAt} from '../src/shared/pierwszenstwo.ts'
import {coPrzecina, polaPrzejazdu, zaPierwszymTorem} from '../src/shared/przejazdy.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {type Ulice, ulice} from './ulice.ts'

// Tramwaj na własnym torowisku przecina ulicę: rogatki stawia się tu ręcznie, raz na oba tory i wszystkie pasy

let m: Ulice
beforeEach(() => void (m = ulice(60)))

const AUTOSTRADA = PRZEKROJE.find(p => p.key === '4+4-bariera')!
const X = 26
const tor = (x: number, layer: 'rail' | 'tram' = 'tram', od = 0, dokad = 39): void => {
  m.g.put(m.p, x, 20)
  m.g.do(m.p, {t: 'tor', layer, path: Array.from({length: dokad - od + 1}, (_, i) => [x, od + i] as [number, number])})
}
const lepszy = (at: Point): void => {
  m.g.put(m.p, at.x, at.y)
  m.g.do(m.p, {t: 'ulepsz-przejazd', x: at.x, y: at.y})
}
const kategorie = (): string => [...m.g.world.crossings.values()].map(c => c.category).join('')

describe('stawianie', () => {
  it('na autostradzie jeden zakup obejmuje wszystkie pasy i oba tory', () => {
    m.ulica({x: 2, y: 20}, {x: 50, y: 20}, AUTOSTRADA.id, 'autostrada')
    tor(X)
    tor(X + 1)
    const {world: w} = m.g
    // Dopóki nikt ich nie postawi, jest tak jak dotąd
    expect(w.crossings.size).toBe(0)
    const pola = polaPrzejazdu(w, X, 20)
    expect(pola).toHaveLength(8)
    for (const q of pola) expect(polaPrzejazdu(w, q.x, q.y)).toHaveLength(8)
    const kasa = m.p.money
    lepszy({x: X, y: 20})
    expect(kasa - m.p.money).toBe(300)
    expect(kategorie()).toBe('CCCCCCCC')
    // Kolejne stopnie z dowolnego pola
    lepszy({x: X + 1, y: 20})
    lepszy({x: X, y: 20})
    expect(kategorie()).toBe('AAAAAAAA')
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazd', x: X, y: 20})).toContain('Lepszego przejazdu')
    expect(m.g.refusal(m.p, {t: 'tabliczka', x: X, y: 20})).toContain('nikt nie utknie')
  })

  it('drugi tor i nowe pasy dołączają do rogatek, a zburzony tor je zabiera', () => {
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    tor(X)
    lepszy({x: X, y: 20})
    lepszy({x: X, y: 20})
    expect(kategorie()).toBe('B')
    tor(X + 1)
    expect(kategorie()).toBe('BB')
    m.ulica({x: 2, y: 20}, {x: 50, y: 20}, 7)
    expect(kategorie()).toBe('BBBBBB')
    m.g.put(m.p, X, 20)
    m.g.do(m.p, {t: 'zburz-tor', layer: 'tram', tiles: Array.from({length: 40}, (_, i) => [X, i] as [number, number])})
    expect(kategorie()).toBe('BBB')
    expect([...m.g.world.crossings.values()].every(c => c.x === X + 1)).toBe(true)
  })

  it('gdy tor przestaje przecinać jezdnię, rogatki znikają', () => {
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    const postaw = (): void => {
      tor(X)
      lepszy({x: X, y: 20})
      expect(kategorie()).toBe('C')
    }
    // Urwany tuż za jezdnią
    postaw()
    m.g.do(m.p, {t: 'zburz-tor', layer: 'tram', tiles: Array.from({length: 19}, (_, i) => [X, 21 + i] as [number, number])})
    expect(kategorie()).toBe('')
    // Skręca z przejazdu w jezdnię i jedzie razem z autami
    postaw()
    m.g.do(m.p, {t: 'tor', layer: 'tram', path: Array.from({length: 6}, (_, i) => [X + i, 20] as [number, number])})
    expect(coPrzecina(m.g.world, X, 20)).toBeNull()
    expect(kategorie()).toBe('')
  })

  it('tramwaj w jezdni i zwykłe pole rogatek nie dostaną, a kolej ma swoje od razu', () => {
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    m.g.put(m.p, 12, 20)
    m.g.do(m.p, {t: 'tor', layer: 'tram', path: Array.from({length: 10}, (_, i) => [8 + i, 20] as [number, number])})
    expect(coPrzecina(m.g.world, 12, 20)).toBeNull()
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazd', x: 12, y: 20})).toBe('Tu nie ma przejazdu')
    tor(X, 'rail')
    expect(kategorie()).toBe('D')
    expect(polaPrzejazdu(m.g.world, X, 20)).toHaveLength(1)
  })
})

/** Autostrada poszerzona nad torami, które już tu były: oba skręcają na dolnym pasie, każdy w innym miejscu */
function krzywe(): void {
  m.ulica({x: 2, y: 20}, {x: 50, y: 20}, AUTOSTRADA.id, 'autostrada')
  const {world: w} = m.g
  const y0 = Math.min(...Array.from({length: 9}, (_, i) => 16 + i).filter(y => w.pasy(10, y)))
  // Od góry prosto, a na dole na południowy zachód
  for (const [x, prosto] of [
    [X, 3],
    [X + 1, 4]
  ] as const) {
    for (let y = y0 - 5; y < y0 + prosto - 1; y++) w.link('tram', x, y, 4)
    for (let i = 0; i < 6; i++) w.link('tram', x - i, y0 + prosto - 1 + i, 5)
  }
}

describe('tory, które skręcają na jezdni', () => {
  it('to nadal jeden przejazd, od krawędzi do krawędzi', () => {
    krzywe()
    const {world: w} = m.g
    const pole = [...Array(60).keys()]
      .flatMap(x => [...Array(40).keys()].map(y => ({x, y})))
      .filter(q => w.pasy(q.x, q.y) && w.tram(q.x, q.y))
    expect(pole).toHaveLength(8)
    lepszy(pole[0]!)
    expect(kategorie()).toBe('CCCCCCCC')
    for (const q of pole) expect(polaPrzejazdu(w, q.x, q.y)).toHaveLength(8)
    // Z obu stron staje się przed pierwszym torem, a między torami i za nimi już nie
    for (const y of new Set(pole.map(q => q.y))) {
      const [a, b] = pole.filter(q => q.y === y).toSorted((p, q) => p.x - q.x)
      expect([zaPierwszymTorem(w, a!.x, y, 2), zaPierwszymTorem(w, b!.x, y, 2)]).toEqual([false, true])
      expect([zaPierwszymTorem(w, a!.x, y, 6), zaPierwszymTorem(w, b!.x, y, 6)]).toEqual([true, false])
    }
  })
})

describe('ruch', () => {
  it('im lepsze rogatki, tym mniej tramwaj zwalnia', () => {
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    tor(X)
    const tempa = [tempoAt(m.g.world, X, 20, 4, 4)]
    for (let i = 0; i < 3; i++) {
      lepszy({x: X, y: 20})
      tempa.push(tempoAt(m.g.world, X, 20, 4, 4))
    }
    expect(tempa).toEqual([4.5, 5.5, 7, Infinity])
  })

  it('autobus czeka przed rogatkami, nie staje między torami, a przed tramwajem nikt nie utyka', () => {
    const {g, p} = m
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    tor(X)
    tor(X + 1)
    const linia = (x: number): Station[] =>
      [3 + (x - X) * 4, 36 - (x - X) * 4].map(y => {
        g.put(p, x, y)
        return g.world.stations.get(g.do(p, {t: 'stacja', layer: 'tram', x, y}).id!)!
      })
    const tramwaje = [X, X + 1].map(x => {
      const s = linia(x)
      g.put(p, x, s[0]!.y)
      const t = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: 'lodz-5n', station: s[0]!.id}).id!)!
      g.do(p, {t: 'zatrudnij', train: t.id, stops: s.map(one => one.id)})
      return t
    })
    for (let i = 0; i < 3; i++) lepszy({x: X, y: 20})
    const [a, b] = [m.przystanek(12, 20, 2, 4), m.przystanek(40, 20, 2, 4)]
    const buses = ['solaris-18', 'gimbus'].map(id => m.autobus(id, a))
    for (const t of buses) m.kurs(t, a, b)
    Object.assign(g.game, {random: () => 0})
    const naTorach = (t: Train, back: number): boolean =>
      posesBehind(t.motion, back, 0.25).some(q => Math.floor(q.y) === 20 && (Math.floor(q.x) === X || Math.floor(q.x) === X + 1))
    let [czekal, przejechal, kursow, stoiNaTorach] = [0, 0, 0, 0]
    const dlugo = new Map<Train, number>()
    g.run(300, () => {
      const jedzie = tramwaje.some(t => naTorach(t, 1))
      if (jedzie) kursow++
      for (const t of buses) {
        if (naTorach(t, 3)) przejechal++
        if (jedzie) expect(naTorach(t, 1)).toBe(false)
        if (t.status === 'czerwone') czekal++
        dlugo.set(t, naTorach(t, 1) && t.motion.v < 0.05 ? (dlugo.get(t) ?? 0) + 1 : 0)
        stoiNaTorach = Math.max(stoiNaTorach, dlugo.get(t)!)
      }
      expect(g.world.obstacles.size).toBe(0)
    })
    expect(kursow).toBeGreaterThan(20)
    expect(przejechal).toBeGreaterThan(20)
    expect(czekal).toBeGreaterThan(5)
    expect(stoiNaTorach).toBeLessThan(20)
  })
})

describe('rysunek', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
    vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
    vi.spyOn(world, 'corner').mockReturnValue(0)
    vi.spyOn(world, 'ground').mockReturnValue(0)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    world.reset(1)
    stoi.clear()
  })

  it.each([
    ['na zwykłej ulicy', 0, 'asfalt'],
    ['na autostradzie', AUTOSTRADA.id, 'autostrada']
  ])('%s szlabany stoją z zewnątrz obu torów, a między nimi nic', (_, przekroj, kind) => {
    m.ulica({x: 2, y: 20}, {x: 50, y: 20}, przekroj, kind)
    tor(X)
    tor(X + 1)
    for (let i = 0; i < 3; i++) lepszy({x: X, y: 20})
    world.reset(m.g.world.gen.seed)
    new Crossings(new Scene(), {} as never, {} as never, () => {})
    for (const dx of [-CHUNK, 0, CHUNK]) for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(m.g.game.chunkInfo(chunkAt(X + dx, 20 + dy)))
    const slupki: number[] = []
    let budki = 0
    for (const {x, y} of m.g.world.crossings.values()) {
      const s = stoi.get(`przejazd${tileKey(x, y)}`) ?? []
      for (let i = 0; i < s.length; i += 3)
        if (s[i + 2]! === 0.45) budki++
        else slupki.push(s[i]!)
    }
    expect(slupki.length).toBeGreaterThanOrEqual(4)
    // Osie torów leżą w X + 0.5 i X + 1.5
    for (const x of slupki) expect(x < X + 0.3 || x > X + 1.7, String(x)).toBe(true)
    expect(slupki.some(x => x < X + 0.5) && slupki.some(x => x > X + 1.5)).toBe(true)
    expect(budki).toBeLessThanOrEqual(1)
  })
})
