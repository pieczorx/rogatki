import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {omin} from '../src/client/przeszkody.ts'
import {world} from '../src/client/world.ts'
import {OZDOBA_LIST, ozdobaType} from '../src/shared/catalog/ozdoby.ts'
import {type Ciag, dobierz, type Ksztalt, naCiag, polaczone, type Stoi, ulozCiag} from '../src/shared/ciagi.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {onLane, type OzdobaView, placeError, trinketLimit} from '../src/shared/ozdoby.ts'
import type {OzdobaInfo} from '../src/shared/protocol.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

const CHODNIK = ROADS.find(r => r.foot)!.id

function poprowadz(mapa: Map<number, number>, p: [number, number][]): void {
  const dopisz = (x: number, y: number, d: number): void => void mapa.set(tileKey(x, y), (mapa.get(tileKey(x, y)) ?? 0) | (1 << d % 8))
  for (const [i, [x, y]] of p.slice(1).entries()) {
    let [ax, ay] = p[i]!
    const d = ([0, 1, 2, 3, 4, 5, 6, 7] as Dir[]).find(k => DX[k] === Math.sign(x - ax) && DY[k] === Math.sign(y - ay))!
    while (ax !== x || ay !== y) {
      dopisz(ax, ay, d)
      ax += DX[d]!
      ay += DY[d]!
      dopisz(ax, ay, d + 4)
    }
  }
}

/** Pusta, płaska łąka, która cała należy do gracza 1; tory i drogi dopisuje test */
function laka(o: {cudze?: (x: number, y: number) => boolean} = {}): OzdobaView & {
  tor(...p: [number, number][]): void
  droga(...p: [number, number][]): void
  chodnik: boolean
} {
  const [rail, road] = [new Map<number, number>(), new Map<number, number>()]

  const view = {
    chodnik: false,
    tor: (...p: [number, number][]) => poprowadz(rail, p),
    droga: (...p: [number, number][]) => poprowadz(road, p),
    kind: () => Terrain.GRASS,
    rail: (x: number, y: number) => rail.get(tileKey(x, y)) ?? 0,
    tram: () => 0,
    road: (x: number, y: number) => road.get(tileKey(x, y)) ?? 0,
    surface: () => (view.chodnik ? CHODNIK : 0),
    blocked: () => false,
    bridge: () => undefined,
    parcel: (plot: number) => ({owner: o.cudze?.(plotCorner(plot).x, plotCorner(plot).y) ? 2 : 1}),
    buildingsOn: () => [],
    zgoda: () => false
  }
  return view
}
const ja = {id: 1, level: 10}
const sztachety = ozdobaType('plot-sztachety')
const uloz = (view: OzdobaView, k: Ksztalt | null, a: Point, b: Point, stoja: readonly Stoi[] = [], kto = ja): Ciag =>
  ulozCiag(view, kto, sztachety, k ?? dobierz(view, a, b), a, b, () => stoja)!
const rodzaj = (c: Ciag, type: string): Ciag['kawalki'] => c.kawalki.filter(k => k.type === type)

/** Oba końce kawałka na świecie */
const konce = (k: Stoi): [Point, Point] => {
  const d = (k.turn + 2) % 8
  const r = ozdobaType(k.type).wide! / Math.hypot(DX[d]!, DY[d]!)
  return [
    {x: k.x - DX[d]! * r, y: k.y - DY[d]! * r},
    {x: k.x + DX[d]! * r, y: k.y + DY[d]! * r}
  ]
}
const doKawalka = (p: Point, k: Stoi): number => {
  const [a, b] = konce(k)
  const [ux, uy] = [b.x - a.x, b.y - a.y]
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ux + (p.y - a.y) * uy) / (ux * ux + uy * uy)))
  return Math.hypot(p.x - a.x - ux * t, p.y - a.y - uy * t)
}
/** Ile końców wisi luzem, dalej niż `luz` od następnego kawałka: otwarty płot ma dwa, zamknięty żadnego */
const luzne = (list: readonly Stoi[], luz = 0.13): number =>
  list.flatMap(a => konce(a).filter(p => list.every(b => b === a || doKawalka(p, b) > luz))).length

describe('płot na całą długość', () => {
  it('prosto, za róg i na skos nie zostawia dziur, a cena to suma kawałków', () => {
    const view = laka()
    const przypadki: [Ksztalt | null, Point, Point, Ksztalt][] = [
      [null, {x: 0.1, y: 0.1}, {x: 9.2, y: 0.5}, 'rog'],
      [null, {x: 0.1, y: 0.1}, {x: 9.9, y: 3.9}, 'rog'],
      ['odwrotnie', {x: 0.1, y: 0.1}, {x: 9.9, y: 3.9}, 'odwrotnie'],
      [null, {x: 0.1, y: 0.1}, {x: 7.9, y: -6.9}, 'skos'],
      ['skos', {x: 0.1, y: 0.1}, {x: -9.9, y: 3.9}, 'skos']
    ]
    for (const [k, a, b, jak] of przypadki) {
      const c = uloz(view, k, a, b)
      expect(c.ksztalt).toBe(jak)
      expect(c.cena).toBe(c.kawalki.length * sztachety.price)
      expect(c.pominiete).toEqual([])
      expect(luzne(c.kawalki), jak).toBe(2)
      // Siatka gry to ósme części pola, a serwer innych miejsc nie przyjmuje
      for (const q of c.kawalki) expect([q.x * 8, q.y * 8].every(Number.isInteger)).toBe(true)
    }
    // Ręka zjechała o ćwierć pola, a płot i tak jest prosty
    expect(new Set(uloz(view, null, {x: 0.1, y: 0.1}, {x: 9.2, y: 0.5}).kawalki.map(k => k.y)).size).toBe(1)
    expect(uloz(view, 'skos', {x: 0.1, y: 0.1}, {x: -9.9, y: 3.9}).kawalki.some(k => k.turn % 2)).toBe(true)
  })

  it('każdy rodzaj płotu układa się bez dziur na prostej i na skos', () => {
    const ciagi = OZDOBA_LIST.filter(naCiag)
    expect(ciagi.length).toBeGreaterThan(10)
    for (const type of ciagi)
      for (const to of [
        {x: 9.9, y: 0.1},
        {x: 7.9, y: 7.9}
      ]) {
        const c = ulozCiag(laka(), ja, type, dobierz(laka(), {x: 0.1, y: 0.1}, to), {x: 0.1, y: 0.1}, to, () => [])!
        expect(luzne(c.kawalki, 0.2), type.id).toBe(2)
      }
  })

  it('sam trzyma się brzegu toru, także na łuku i po obu stronach', () => {
    const view = laka()
    view.tor([-10, 6], [4, 6], [8, 10], [8, 16])
    for (const [a, b] of [
      [{x: 0.5, y: 5.6}, {x: 9.3, y: 12.5}],
      [{x: 0.5, y: 7.4}, {x: 7.4, y: 12.5}]
    ] as const) {
      const c = uloz(view, null, a, b)
      expect(c.ksztalt).toBe('wzdluz')
      expect(new Set(c.kawalki.map(k => k.turn))).toEqual(new Set([0, 1, 2]))
      expect(luzne(c.kawalki)).toBe(2)
      for (const k of c.kawalki) expect(view.rail(Math.floor(k.x), Math.floor(k.y))).toBe(0)
    }
  })

  it('trzyma się też drogi, ale ciągnięty w głąb działki idzie za ręką', () => {
    const view = laka()
    view.droga([0, 20], [10, 20])
    const wzdluz = uloz(view, null, {x: 2.5, y: 21.1}, {x: 7.5, y: 21.4})
    expect(wzdluz.ksztalt).toBe('wzdluz')
    expect(new Set(wzdluz.kawalki.map(k => k.y))).toEqual(new Set([21.125]))
    expect(dobierz(view, {x: 2.5, y: 21.1}, {x: 2.6, y: 26})).toBe('rog')
  })

  it('tam, gdzie przecina go tor, ulica albo chodnik, staje brama albo furtka', () => {
    const view = laka()
    view.tor([-5, 6], [5, 6])
    view.droga([-5, 10], [5, 10])
    const c = uloz(view, 'rog', {x: 0.5, y: 2.5}, {x: 0.5, y: 14.5})
    expect(rodzaj(c, 'brama-torowa')).toMatchObject([{x: 0.5, y: 6.5, turn: 6}])
    expect(rodzaj(c, 'brama')).toMatchObject([{x: 0.5, y: 10.5, turn: 6}])
    expect(c.przejscia).toBe(2)
    expect(c.cena).toBe(rodzaj(c, 'plot-sztachety').length * 16 + 90 + 120)
    for (const k of rodzaj(c, 'plot-sztachety')) for (const p of [k, ...konce(k)]) expect(onLane(view, p.x, p.y)).toBe(false)
    expect(luzne(c.kawalki)).toBe(2)

    const pieszo = laka()
    pieszo.chodnik = true
    pieszo.droga([-5, 10], [5, 10])
    const d = uloz(pieszo, 'rog', {x: 0.5, y: 7.5}, {x: 0.5, y: 13.5})
    expect(rodzaj(d, 'furtka')).toMatchObject([{x: 0.5, y: 10.5}])
    // Furtka jest od drugiego poziomu, więc wcześniej zostaje samo przejście
    const maly = uloz(pieszo, 'rog', {x: 0.5, y: 7.5}, {x: 0.5, y: 13.5}, [], {id: 1, level: 1})
    expect(maly.przejscia).toBe(0)
    expect(luzne(maly.kawalki)).toBe(4)
    expect(maly.kawalki.every(k => Math.abs(k.y - 10.5) > 0.6)).toBe(true)
  })

  it('pociąg jadący na skos nie zahacza o żaden kawałek', () => {
    const view = laka()
    view.tor([0, 0], [12, 12])
    for (const x of [6.125, 6.5, 6.875]) {
      const c = uloz(view, 'rog', {x, y: 1.5}, {x, y: 11.5})
      expect(c.przejscia).toBe(0)
      for (const k of c.kawalki) for (const p of [k, ...konce(k)]) expect(Math.abs(p.x - p.y) * Math.SQRT1_2, `${x}`).toBeGreaterThan(0.3)
    }
  })

  it('dookoła zawsze zostawia furtkę, a na małym poziomie samo przejście', () => {
    const view = laka()
    const c = uloz(view, 'dookola', {x: 7.9, y: 7.9}, {x: 0.1, y: 0.1})
    expect(rodzaj(c, 'furtka')).toHaveLength(1)
    expect(c.koniec).toBeNull()
    expect(luzne(c.kawalki)).toBe(0)
    // Wejście od strony drogi
    view.droga([10, -5], [10, 15])
    expect(rodzaj(uloz(view, 'dookola', {x: 0.1, y: 0.1}, {x: 7.9, y: 7.9}), 'furtka')).toMatchObject([{x: 7.875, y: 4}])
    const maly = uloz(laka(), 'dookola', {x: 0.1, y: 0.1}, {x: 7.9, y: 7.9}, [], {id: 1, level: 1})
    expect(rodzaj(maly, 'furtka')).toHaveLength(0)
    expect(maly.kawalki.every(k => Math.hypot(k.x - 4, k.y - 7.875) > 0.6)).toBe(true)
  })

  it('omija cudze i mówi dlaczego, a stojącego płotu nie stawia drugi raz', () => {
    const view = laka({cudze: x => x >= 4 && x < 8})
    const c = uloz(view, 'rog', {x: 0.5, y: 1.1}, {x: 11.5, y: 1.1})
    expect(c.powod).toBe('To nie twoja działka')
    expect(c.pominiete).toHaveLength(4)
    expect(c.kawalki.every(k => k.x < 4 || k.x > 8)).toBe(true)
    const pol = uloz(laka(), 'rog', {x: 0.5, y: 1.1}, {x: 5.5, y: 1.1}).kawalki
    expect(uloz(laka(), 'rog', {x: 0.5, y: 1.1}, {x: 5.5, y: 1.1}, pol).kawalki).toEqual([])
    const reszta = uloz(laka(), 'rog', {x: 0.5, y: 1.1}, {x: 11.5, y: 1.1}, pol).kawalki
    expect(Math.min(...reszta.map(k => k.x))).toBeGreaterThan(5.5)
    expect(luzne([...pol, ...reszta], 0.2)).toBe(2)
  })

  it('rozbiera się od kawałka do kawałka, także za rogiem i przez furtkę', () => {
    const {kawalki} = uloz(laka(), 'dookola', {x: 0.1, y: 0.1}, {x: 7.9, y: 7.9})
    const na = (x: number, y: number): Stoi => kawalki.toSorted((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]!
    const bok = polaczone(kawalki, na(1, 7.9), na(7, 7.9))
    expect(bok.some(k => k.type === 'furtka')).toBe(true)
    expect(bok.every(k => k.y === 7.875)).toBe(true)
    expect(polaczone(kawalki, na(6, 0.1), na(7.9, 2)).map(k => k.turn)).toContain(2)
    expect(polaczone(kawalki, na(1, 7.9), {...na(1, 7.9), x: 40})).toEqual([])
  })

  it('zagroda z ciągu nikogo nie zamyka: przez płot da się przeleźć', () => {
    const {kawalki} = uloz(laka(), 'dookola', {x: 100.1, y: 100.1}, {x: 103.9, y: 103.9}, [], {id: 1, level: 1})
    const stoja = kawalki.map((k, i): OzdobaInfo => Object.assign(k, {id: 9000 + i, owner: 1}))
    for (const o of stoja) world.emit('ozdoba', o)
    let zegar = 5e6
    const idz = (dx: number, dy: number, sekundy: number): Point => {
      const at = {x: 102.1, y: 102.1}
      zegar += 5000
      for (let i = 0; i < sekundy * 60; i++) {
        const {x, y} = at
        const [sx, sy] = [(dx * 3.6) / 60, (dy * 3.6) / 60]
        at.x += sx
        at.y += sy
        omin(at, x, y, sx, sy, (zegar += 1000 / 60))
      }
      return at
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, -1]
    ] as const) {
      const krotko = idz(dx, dy, 0.8)
      expect(krotko.x > 100.1 && krotko.x < 103.9 && krotko.y > 100.1 && krotko.y < 103.9, `${dx},${dy} zatrzymuje`).toBe(true)
      const dlugo = idz(dx, dy, 3)
      expect(dlugo.x < 100 || dlugo.x > 104 || dlugo.y < 100, `${dx},${dy} wypuszcza`).toBe(true)
    }
    for (const o of stoja) world.emit('ozdoba-gone', o)
  })
})

/** Gracz z czterema pustymi działkami obok siebie */
function gospodarz(): {g: TestGame; p: Player; at: Point} {
  const g = new TestGame(new Store(':memory:'))
  const p = g.join('ola')
  const home = g.world.towns.get(g.world.spawnTown!)!
  for (let r = 8; r < 90; r += 4)
    for (const [dx, dy] of [
      [r, 0],
      [0, r],
      [-r, 0],
      [0, -r],
      [r, r],
      [-r, r]
    ] as const) {
      const at = plotCorner(plotAt(home.x + dx, home.y + dy))
      const pola = Array.from({length: 64}, (_, i) => ({x: at.x + (i % 8), y: at.y + Math.floor(i / 8)}))
      const w = g.world
      if (!pola.every(c => isBuildable(w.kind(c.x, c.y)) && !w.blocked(c.x, c.y) && !w.road(c.x, c.y) && !w.rail(c.x, c.y))) continue
      p.money = 1e7
      p.level = 10
      g.put(p, at.x + 1, at.y + 1)
      const dzialki = [0, 4].flatMap(x => [0, 4].map(y => plotAt(at.x + x, at.y + y)))
      if (!dzialki.every(plot => g.game.act(p.id, {t: 'kup-dzialke', plot, price: 1e6}).ok)) continue
      p.money = 100_000
      return {g, p, at}
    }
  throw new Error('Nie ma czterech pustych działek')
}

const ciag = (at: Point, more: object = {}) =>
  ({
    t: 'postaw-ciag',
    type: 'plot-sztachety',
    ksztalt: 'dookola',
    x1: at.x + 0.125,
    y1: at.y + 0.125,
    x2: at.x + 7.875,
    y2: at.y + 7.875,
    cena: 557,
    color: '#aa3322',
    ...more
  }) as const

describe('płot na serwerze', () => {
  it('staje cały za jednym razem, za cenę z ekranu, i schodzi cały za połowę', () => {
    const {g, p, at} = gospodarz()
    const xp = p.xp
    g.do(p, ciag(at))
    const stoi = [...g.world.ozdoby.values()]
    expect(stoi).toHaveLength(33)
    expect(stoi.filter(o => o.type === 'furtka')).toHaveLength(1)
    expect(stoi.every(o => o.owner === p.id && o.color === '#aa3322')).toBe(true)
    expect(p.money).toBe(100_000 - 557)
    // Nauka jak za jedną robotę, a nie za trzydzieści
    expect(p.xp - xp).toBeLessThan(5)
    expect(g.events('ozdoby').at(-1)![1]).toHaveLength(33)
    expect(g.refusal(p, ciag(at))).toBe('Tu już stoi płot')
    g.do(p, {t: 'zabierz-ciag', ids: stoi.map(o => o.id)})
    expect(g.world.ozdoby.size).toBe(0)
    expect(p.money).toBe(100_000 - 557 + 32 * 8 + 23)
  })

  it('nie bierze więcej, niż było na ekranie, i nie przyjmuje byle czego', () => {
    const {g, p, at} = gospodarz()
    expect(g.refusal(p, ciag(at, {cena: 556}))).toBe('Coś się tu przed chwilą zmieniło. Spójrz na cenę jeszcze raz.')
    expect(g.refusal(p, ciag(at, {type: 'latarnia'}))).toBe('Nie ma takiej rzeczy')
    expect(g.refusal(p, ciag(at, {ksztalt: 'serce'}))).toBe('Nie ma takiej rzeczy')
    expect(g.refusal(p, ciag(at, {x2: at.x + 0.3}))).toBe('Złe pole')
    expect(g.refusal(p, ciag(at, {x2: at.x + 207.875}))).toBe('Za daleko, trzeba podejść bliżej')
    p.money = 500
    expect(g.refusal(p, ciag(at))).toContain('Brakuje')
    p.money = 1e5
    p.level = 1
    for (let i = 0; i < trinketLimit(1) - 10; i++)
      g.world.addOzdoba({id: g.world.newId(), type: 'donica', x: at.x + 300 + i, y: at.y, turn: 0, owner: p.id})
    expect(g.refusal(p, ciag(at))).toContain('masz miejsce na 10')
    expect(p.money).toBe(1e5)
  })

  it('cudzego płotu nie rozbierze nikt, ani w całości, ani po kawałku', () => {
    const {g, p, at} = gospodarz()
    g.do(p, ciag(at))
    const q = g.join('wandal')
    g.put(q, at.x + 1, at.y + 1)
    const ids = [...g.world.ozdoby.keys()]
    expect(g.refusal(q, {t: 'zabierz-ciag', ids})).toBe('To nie twoje')
    expect(g.refusal(p, {t: 'zabierz-ciag', ids: [...ids, ...Array.from({length: 200}, () => 1)]})).toBe('Złe pole')
    expect(g.world.ozdoby.size).toBe(33)
  })

  it('brama stoi na torze tylko w poprzek, a rozjazd pod nią ją zabiera', () => {
    const {g, p, at} = gospodarz()
    const [x, y] = [at.x + 3.5, at.y + 3.5]
    const brama = {t: 'postaw', type: 'brama-torowa', x, y} as const
    expect(g.refusal(p, {...brama, turn: 2})).toBe('Ta brama staje w poprzek prostego toru')
    g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: 7}, (_, i) => [at.x + i, at.y + 3])})
    expect(g.refusal(p, {...brama, turn: 0})).toBe('Źle obrócone')
    expect(g.refusal(p, {t: 'postaw', type: 'plot-sztachety', x, y, turn: 2})).toBe('Tędy jeździ pociąg. Zabrałby to ze sobą.')
    const {id} = g.do(p, {...brama, turn: 2})
    expect(placeError(g.world, p.id, ozdobaType('brama'), x, y)).toBe('Ta brama staje w poprzek prostej, wąskiej ulicy')
    g.do(p, {
      t: 'tor',
      layer: 'rail',
      path: [
        [at.x + 3, at.y + 3],
        [at.x + 4, at.y + 4],
        [at.x + 5, at.y + 4]
      ]
    })
    expect(g.world.ozdoby.has(id!)).toBe(false)
  })

  it('nowy tor przez środek płotu zabiera tylko kawałek na swojej drodze', () => {
    const {g, p, at} = gospodarz()
    g.do(p, ciag(at, {ksztalt: 'rog', y2: at.y + 0.125, x1: at.x + 0.125, cena: 128}))
    const bylo = g.world.ozdoby.size
    g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: 5}, (_, i) => [at.x + 3, at.y + i])})
    expect(bylo - g.world.ozdoby.size).toBe(1)
  })
})