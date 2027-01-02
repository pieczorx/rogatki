import {describe, expect, it} from 'vitest'
import {keysUnder} from '../src/server/sim/trains.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {wiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {countDirs, type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {headingAt} from '../src/shared/motion.ts'
import {type PlanPary, planujPare, ROZJAZD_KOLEI, semaforyPary, wycen, type Zasady} from '../src/shared/pary.ts'
import {naPrzeciw, stronaWyspy} from '../src/shared/przystanki.ts'
import {WIRE_COST} from '../src/shared/rail.ts'
import {SIGNAL_COST} from '../src/shared/semafory.ts'
import {gruntDla, gruntPodTor, quoteLand} from '../src/shared/ziemia.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const KOLEJ: Zasady = {
  layer: 'rail',
  limits: {tunnels: true},
  laczy: true,
  rozjazd: ROZJAZD_KOLEI
}

interface Plac {
  g: TestGame
  p: Player
  x: number
  y: number
}

/** Płaska, pusta łąka w okolicy startu i ktoś, kogo na wszystko stać */
function plac(w = 70, h = 40): Plac {
  const g = new TestGame()
  const p = g.join('ala')
  p.level = 30
  p.money = 1e8
  const home = g.world.towns.get(g.world.spawnTown!)!
  const ok = (x: number, y: number): boolean =>
    isBuildable(g.world.kind(x, y)) && !g.world.stok(x, y) && !g.world.blocked(x, y) && !g.world.road(x, y)
  for (let r = 0; r < 160; r++)
    for (let i = 0; i < 32; i++) {
      const x = Math.round(home.x + Math.cos((i / 32) * 6.283) * r * 5)
      const y = Math.round(home.y + Math.sin((i / 32) * 6.283) * r * 5)
      let good = true
      for (let dx = 0; dx < w && good; dx++) for (let dy = 0; dy < h && good; dy++) good = ok(x + dx, y + dy)
      if (!good) continue
      for (const t of g.world.trains.values()) g.do(p, {t: 'sprzedaj-pociag', train: t.id})
      g.put(p, x + Math.floor(w / 2), y + Math.floor(h / 2))
      return {g, p, x, y}
    }
  throw new Error('Nigdzie nie ma tak dużej łąki')
}

const odcinek = (x: number, y: number, d: Dir, n: number): Point[] =>
  Array.from({length: n}, (_, i) => ({x: x + DX[d] * i, y: y + DY[d] * i}))
const flat = (path: readonly Point[]): [number, number][] => path.map(q => [q.x, q.y])

function poloz({g, p}: Plac, plan: PlanPary, {drut = false, semafory = true} = {}): number {
  const przed = p.money
  const znaki = semafory ? semaforyPary(g.world, 'rail', plan) : []
  const {nowe} = wycen(g.world, 'rail', plan.tory, KOLEJ.limits, drut)
  for (const t of nowe) g.do(p, {t: 'tor', layer: 'rail', path: flat(t.path), drut, wiadukty: t.wiadukty})
  for (const s of znaki) g.do(p, {t: 'semafor', x: s.x, y: s.y, dir: s.dir})
  return przed - p.money
}

const para = ({g}: Plac, from: Point, to: Point, z: Zasady = KOLEJ): PlanPary => planujPare(g.world, from, to, z, true)!

const stacja = ({g, p}: Plac, x: number, y: number, type?: string): Station => {
  g.put(p, x, y)
  return g.world.stations.get(g.do(p, {t: 'stacja', layer: 'rail', x, y, ...(type && {type})}).id!)!
}

const pociag = ({g, p}: Plac, s: Station, type = 'sa133'): Train => {
  g.put(p, s.x, s.y)
  return g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: type, station: s.id}).id!)!
}

const kraksy = (g: TestGame): number => g.events('efekt').filter(([, e]) => e.t === 'czolowka').length

describe('dwa tory naraz', () => {
  it('kładzie drugi tor obok pierwszego i łączy je przy obu ślepych końcach', () => {
    const m = plac()
    const {g, x, y} = m
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 50, y: y + 10})
    expect(plan.ciasno).toBe(false)
    // Po dwa przejazdy na koniec: każdy prowadzi na inny tor
    expect(plan.tory).toHaveLength(6)
    const [right, left] = plan.strony!
    // Prawy tor leży po prawej ręce jadących: jadąc na wschód, o jedno pole niżej na mapie
    expect(right[0]!.x).toBeLessThan(right.at(-1)!.x)
    expect(left[0]!.x).toBeGreaterThan(left.at(-1)!.x)
    expect(right[5]!.y - left[5]!.y).toBe(1)
    poloz(m, plan)
    const {network} = g.game
    expect(network.component('rail', right[0]!.x, right[0]!.y)).toBe(network.component('rail', left[0]!.x, left[0]!.y))
    // Za przejazdem mieści się skład, który zmienia kabinę
    const zwrotnice = [...right, ...left].filter(q => countDirs(g.world.rail(q.x, q.y)) > 2)
    expect(zwrotnice).toHaveLength(8)
    for (const q of zwrotnice) expect(Math.min(q.x - x - 2, x + 50 - q.x)).toBeGreaterThanOrEqual(8)
  })

  it('cena w podglądzie zgadza się z tym, co weźmie serwer, razem z drutem i semaforami', () => {
    const m = plac()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: flat(odcinek(x + 30, y, 4, 30))})
    for (const nad of [null, {type: wiaduktType('krata'), grunt: gruntDla(g.world, p.id)}]) {
      const row = nad ? y + 20 : y + 10
      const plan = para(m, {x: x + 2, y: row}, {x: x + 60, y: row}, {...KOLEJ, nad})
      const wycena = wycen(g.world, 'rail', plan.tory, KOLEJ.limits, true)
      const znaki = semaforyPary(g.world, 'rail', plan)
      expect(wycena.error).toBeNull()
      expect(wycena.wiadukty).toHaveLength(nad ? 2 : 0)
      const pola = plan.tory.flatMap(tor => gruntPodTor(g.world, tor.path, wycena.wiadukty))
      const ziemia = quoteLand(g.world, p.id, pola).cost
      expect(poloz(m, plan, {drut: true})).toBe(wycena.cost + wycena.drut * WIRE_COST + znaki.length * SIGNAL_COST + ziemia)
      const wisi = new Set(
        plan.tory
          .flatMap(t => t.path)
          .filter(q => g.world.wire(q.x, q.y))
          .map(q => tileKey(q.x, q.y))
      )
      expect(wisi.size).toBe(new Set(plan.tory.flatMap(t => t.path).map(q => tileKey(q.x, q.y))).size)
    }
  })

  it('przedłuża parę po tych samych stronach', () => {
    const m = plac()
    const {x, y} = m
    const first = para(m, {x: x + 2, y: y + 10}, {x: x + 30, y: y + 10})
    poloz(m, first)
    const [right, left] = first.strony!
    const next = para(m, right.at(-1)!, {x: right.at(-1)!.x + 30, y: y + 25})
    expect(next.strony![0][0]).toEqual(right.at(-1))
    expect(next.strony![1].at(-1)).toEqual(left[0])
  })

  it('dorabia drugi tor wzdłuż linii, która już leży, i wpina go w nią na końcach', () => {
    const m = plac()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: flat(odcinek(x + 1, y + 10, 2, 66))})
    const plan = para(m, {x: x + 12, y: y + 10}, {x: x + 50, y: y + 10})
    expect(plan.tory).toHaveLength(2)
    const twin = plan.tory[1]!.path
    expect([twin[0], twin.at(-1)]).toEqual([
      {x: x + 12, y: y + 10},
      {x: x + 50, y: y + 10}
    ])
    expect(wycen(g.world, 'rail', plan.tory.slice(0, 1), KOLEJ.limits).cost).toBe(0)
    poloz(m, plan)
    expect(countDirs(g.world.rail(x + 12, y + 10))).toBe(3)
    expect(countDirs(g.world.rail(x + 50, y + 10))).toBe(3)
  })

  it('gdy na drugi tor nie ma miejsca, kładzie jeden i mówi o tym', () => {
    const m = plac()
    const {g, p, x, y} = m
    for (const dy of [-1, 1]) g.do(p, {t: 'tor', layer: 'rail', path: flat(odcinek(x + 20, y + 10 + dy, 2, 6))})
    // Obce tory po obu stronach da się przeciąć tylko w poprzek, a para szłaby po nich wzdłuż
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 50, y: y + 10}, {...KOLEJ, omija: (px, py) => py !== y + 10 && px === x + 23})
    expect(plan.ciasno).toBe(true)
    expect(plan.tory).toHaveLength(1)
  })
})

describe('perony przy dwóch torach', () => {
  const zWyspa = ({g}: Plac): Zasady => ({
    ...KOLEJ,
    wyspa: (x, y) => stronaWyspy(g.world.stations.get(g.world.stationAt.get(tileKey(x, y)) ?? -1))
  })

  /** Pociągi jeżdżą wahadłem między dwoma przystankami, a każdy z nich obsługuje oba tory */
  function jezdzi(m: Plac, a: Station, b: Station, types: readonly string[]): void {
    const {g, p} = m
    const trains = types.map((type, i) => pociag(m, i % 2 ? b : a, type))
    for (const t of trains) g.do(p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})
    const trips = new Map(trains.map(t => [t, 0]))
    const next = new Map(trains.map(t => [t, t.next]))
    g.run(600, () => {
      p.seen = g.now
      for (const t of trains) {
        if (next.get(t) !== t.next) trips.set(t, trips.get(t)! + 1)
        next.set(t, t.next)
      }
    })
    expect(kraksy(g)).toBe(0)
    for (const t of trains) expect(trips.get(t)).toBeGreaterThan(4)
  }

  it('kładka staje przy obu końcach nowej pary i w środku, a pociągi zawracają przy niej bez kraksy', () => {
    const m = plac()
    const {g, x, y} = m
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 66, y: y + 10})
    poloz(m, plan)
    const [right] = plan.strony!
    const [a, srodek, b] = [right[4]!, right[32]!, right.at(-5)!].map(q => stacja(m, q.x, q.y, 'rail-kladka')) as [
      Station,
      Station,
      Station
    ]
    for (const s of [a, srodek, b]) expect(naPrzeciw(g.world, s)).not.toBeNull()
    jezdzi(m, a, b, ['maluch', 'maluch'])
  }, 120_000)

  it('przystanek przy torze, na który nic nie wjeżdża, mówi, po której stronie stanął źle', () => {
    const m = plac()
    const {g, p, x, y} = m
    // Tak wyglądały pary sprzed drugiego przejazdu na końcu, a stoi ich w świecie pełno
    const dawna = {...KOLEJ, rozjazd: {od: ROZJAZD_KOLEI.od, daleko: ROZJAZD_KOLEI.daleko}}
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 66, y: y + 10}, dawna)
    poloz(m, plan)
    const [right, left] = plan.strony!
    const a = stacja(m, right[4]!.x, right[4]!.y, 'rail-kladka')
    // Pociąg dojeżdża prawym torem, a po zmianie kabiny jeszcze przed tym miejscem wraca na lewy
    const b = stacja(m, left[4]!.x, left[4]!.y, 'rail-wiata')
    const t = pociag(m, a)
    expect(g.refusal(p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toContain(`tylko na tor obok przystanku ${b.name}`)
    // Ten sam pociąg od razu wie, że w tym samym miejscu są już perony przy obu torach
    g.do(p, {t: 'zburz-stacje', id: b.id})
    const c = stacja(m, left[4]!.x, left[4]!.y, 'rail-kladka')
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [a.id, c.id]})
  })

  it('na końcu nowej pary peron może stać przy dowolnym z dwóch torów', () => {
    const m = plac()
    const {g, p, x, y} = m
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 66, y: y + 10})
    poloz(m, plan)
    const [right, left] = plan.strony!
    const perony = [right[4]!, left.at(-5)!, right.at(-5)!, left[4]!]
    for (const [i, a] of perony.entries()) {
      const b = perony[(i + 2) % 4]!
      const [s, k] = [stacja(m, a.x, a.y, 'rail-wiata'), stacja(m, b.x, b.y, 'rail-wiata')]
      const t = pociag(m, s)
      g.do(p, {t: 'zatrudnij', train: t.id, stops: [s.id, k.id]})
      g.do(p, {t: 'sprzedaj-pociag', train: t.id})
      for (const one of [s, k]) {
        g.put(p, one.x, one.y)
        g.do(p, {t: 'zburz-stacje', id: one.id})
      }
    }
  })

  it('za przejazdem między torami zmieści się nawet najdłuższy peron', () => {
    const m = plac()
    const {g, p, x, y} = m
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 66, y: y + 10})
    poloz(m, plan)
    for (const path of plan.strony!)
      for (const q of [path[5]!, path.at(-6)!]) {
        const s = stacja(m, q.x, q.y, 'rail-dlugi')
        expect(s.type).toBe('rail-dlugi')
        g.do(p, {t: 'zburz-stacje', id: s.id})
      }
  })

  it('drugi tor sam omija peron wyspowy z drugiej strony, na końcach linii i w środku', () => {
    const m = plac()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: flat(odcinek(x + 2, y + 10, 2, 65))})
    // Wyspa z dawnych zapisów stoi przy jednym torze; nowa przyniosłaby drugi ze sobą
    const stops = [6, 34, 62].map(dx => {
      const s = stacja(m, x + dx, y + 10, 'rail-zegar')
      g.world.moveStation(s, {layer: 'rail', x: s.x, y: s.y, axis: s.axis, side: s.side, type: 'rail-wyspa', level: 3})
      return s
    })
    const strony = new Set(stops.map(s => s.side))
    expect(strony.size).toBe(1)
    for (const s of stops) expect(naPrzeciw(g.world, s)).toBeNull()
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 66, y: y + 10}, zWyspa(m))
    expect(plan.ciasno).toBe(false)
    poloz(m, plan)
    const [a, , b] = stops as [Station, Station, Station]
    for (const s of stops) expect(naPrzeciw(g.world, s)).toEqual({x: s.x, y: s.y + 2 * DY[s.side]})
    const {network} = g.game
    const other = naPrzeciw(g.world, a)!
    expect(network.component('rail', a.x, a.y)).toBe(network.component('rail', other.x, other.y))
    jezdzi(m, a, b, ['maluch', 'maluch'])
  }, 120_000)

  it('dorabiany między stacjami nie wpina zwrotnicy przy peronie, tylko łączy tory przejazdem', () => {
    const m = plac()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: flat(odcinek(x + 2, y + 10, 2, 65))})
    const [a, b] = [6, 62].map(dx => stacja(m, x + dx, y + 10, 'rail-wiata')) as [Station, Station]
    const plan = para(m, a, b, zWyspa(m))
    expect(plan.tory).toHaveLength(6)
    poloz(m, plan)
    const {network} = g.game
    const twin = plan.tory[1]!.path[0]!
    expect(network.component('rail', a.x, a.y)).toBe(network.component('rail', twin.x, twin.y))
    for (const s of [a, b]) expect(countDirs(g.world.rail(s.x, s.y))).toBe(2)
  })
})

describe('semafory przy parze', () => {
  it('stoją po jednym kierunku na tor, przed zwrotnicami, i nigdy na przejeździe ani wiadukcie', () => {
    const m = plac()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: flat(odcinek(x + 30, y, 4, 30))})
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 60, y: y + 10}, {...KOLEJ, nad: {type: wiaduktType('bale')}})
    const znaki = semaforyPary(g.world, 'rail', plan)
    expect(znaki.length).toBeGreaterThanOrEqual(4)
    const [right] = plan.strony!
    for (const s of znaki) expect(s.dir).toBe(right.some(q => q.x === s.x && q.y === s.y) ? 2 : 6)
    poloz(m, plan)
    for (const s of znaki) {
      expect(countDirs(g.world.rail(s.x, s.y))).toBe(2)
      expect(g.world.wiadukt(s.x, s.y)).toBeUndefined()
    }
  })

  /** Kilka pociągów wahadłem po parze: każdy trzyma się prawej, więc nikt na nikogo nie czeka czoło w czoło */
  it('pociągi mijają się na parze przez wiele minut bez kraksy i bez korka', () => {
    const m = plac()
    const {g, p, x, y} = m
    const plan = para(m, {x: x + 2, y: y + 10}, {x: x + 66, y: y + 10})
    poloz(m, plan)
    const [right, left] = plan.strony!
    // Pociąg zawraca na przystanku, więc oba krańcowe stoją za przejazdami między torami
    const [a, b, srodek] = [right.at(-5)!, left.at(-5)!, right[30]!].map(q => stacja(m, q.x, q.y)) as [Station, Station, Station]
    const trains = [pociag(m, a, 'maluch'), pociag(m, b, 'maluch'), pociag(m, srodek, 'maluch')]
    for (const t of trains) g.do(p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})
    const trips = new Map(trains.map(t => [t, 0]))
    const next = new Map(trains.map(t => [t, t.next]))
    let podPrad = 0
    let krokow = 0
    const naPrawym = new Set(right.slice(16, -16).map(q => tileKey(q.x, q.y)))
    const naLewym = new Set(left.slice(16, -16).map(q => tileKey(q.x, q.y)))
    g.run(900, () => {
      p.seen = g.now
      for (const t of trains) {
        if (next.get(t) !== t.next) trips.set(t, trips.get(t)! + 1)
        next.set(t, t.next)
        const h = headingAt(t.motion, t.motion.seg)
        for (const key of keysUnder(g.game, t)) {
          krokow++
          if ((naPrawym.has(key) && h === 6) || (naLewym.has(key) && h === 2)) podPrad++
        }
      }
    })
    expect(kraksy(g)).toBe(0)
    for (const t of trains) expect(trips.get(t)).toBeGreaterThan(8)
    // Zawracanie na peronie to chwila, a nie jazda pod prąd przez całą linię
    expect(podPrad / krokow).toBeLessThan(0.02)
  }, 120_000)
})
