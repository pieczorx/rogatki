import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {Store} from '../src/server/store.ts'
import {World} from '../src/server/world.ts'
import {placeAuto} from '../src/server/sim/auta.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {stationOf} from '../src/server/sim/passengers.ts'
import {isDiagonal, tileKey} from '../src/shared/geo.ts'
import {advance, headTile, poseAt, posesBehind} from '../src/shared/motion.ts'
import {W_ZATOCE} from '../src/shared/nawigacja.ts'
import {swiatloDla} from '../src/shared/pasy.ts'
import {bokOf} from '../src/shared/szlak.ts'
import {joinWire, readWire, WireWriter} from '../src/shared/wire.ts'
import {losoweMiasto, przenikaja, ulice, type Ulice} from './ulice.ts'

const AT = (t: Train): {x: number; y: number; angle: number} => poseAt(t.motion)

/** Każdy autobus dostaje trzy losowe przystanki */
function wypusc(m: Ulice & {przystanki: Station[]}, ile: number, types: readonly string[]): Train[] {
  const out: Train[] = []
  for (let i = 0; out.length < ile && i < ile * 4; i++) {
    const [a, b, c] = [0, 7, 13].map(n => m.przystanki[(i * 5 + n) % m.przystanki.length]!)
    m.g.put(m.p, a!.x, a!.y)
    const bought = m.g.game.act(m.p.id, {t: 'kup-pociag', vehicle: types[i % types.length]!, station: a!.id})
    if (!bought.ok) continue
    const t = m.g.world.trains.get(bought.id!)!
    const hired = m.g.game.act(m.p.id, {t: 'zatrudnij', train: t.id, stops: [a!.id, b!.id, c!.id]})
    if (hired.ok) out.push(t)
    else m.g.do(m.p, {t: 'sprzedaj-pociag', train: t.id})
  }
  return out
}

const TYPY = ['ikarus-280', 'gimbus', 'solaris-18', 'kurytyba', 'routemaster', 'jeepney', 'solaris-12', 'camello']

describe('autobusy w mieście', () => {
  for (const seed of [1, 5, 8])
    it(`trzydzieści autobusów przez dziesięć minut nie robi korka bez wyjścia (miasto ${seed})`, () => {
      const m = losoweMiasto(seed, 5)
      const all = wypusc(m, 30, TYPY)
      expect(m.skosy).toBeGreaterThan(5)
      expect(m.ronda).toBeGreaterThan(0)
      expect(all.length).toBeGreaterThan(23)
      const seen = new Map(all.map(t => [t, {next: t.next, kursy: 0, x: 0, y: 0, od: m.g.now, stal: 0}]))
      let razem = 0
      let probek = 0
      m.g.run(600, () => {
        for (const [t, s] of seen) {
          if (t.next !== s.next) s.kursy++
          s.next = t.next
          const p = AT(t)
          if (Math.hypot(p.x - s.x, p.y - s.y) > 0.3) Object.assign(s, {x: p.x, y: p.y, od: m.g.now})
          s.stal = Math.max(s.stal, m.g.now - s.od)
        }
        if (m.g.now % 500) return
        probek++
        razem += przenikaja(m).length
      })
      for (const [t, s] of seen) {
        expect(s.kursy, `${t.name} ${JSON.stringify(headTile(t.motion))}`).toBeGreaterThan(8)
        expect(s.stal).toBeLessThan(45_000)
      }
      // Ocieranie się przy zmianie pasa zdarza się rzadko i trwa chwilę
      expect(razem / probek).toBeLessThan(0.05)
    })

  it('z naprzeciwka mijają się bez zwalniania, każdy po swojej stronie', () => {
    const m = ulice(50)
    m.ulica({x: 2, y: 10}, {x: 44, y: 10})
    const [a, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 10, 2, 4)]
    const [t, u] = [m.autobus('solaris-12', a), m.autobus('ikarus-280', b)]
    m.kurs(t, a, b)
    m.g.run(14)
    m.kurs(u, b, a)
    let passed = 0
    let slowest = Infinity
    m.g.run(240, () => {
      expect(przenikaja(m)).toEqual([])
      const [p, q] = [AT(t), AT(u)]
      if (Math.abs(p.x - q.x) > 2.5 || p.x < 12 || p.x > 34) return
      passed++
      slowest = Math.min(slowest, t.motion.v, u.motion.v)
      expect(Math.sign(Math.cos(p.angle)) * (p.y - 10.5)).toBeGreaterThan(0.1)
    })
    expect(passed).toBeGreaterThan(5)
    expect(slowest).toBeGreaterThan(4)
  })

  it('skrzyżowanie w środku zatoki nie zawiesza kursu', () => {
    // Reguły budowania na to nie pozwalają, więc przystanek staje z ich pominięciem
    for (const boki of [[19], [21], [20, 22]]) {
      const m = ulice(60)
      m.ulica({x: 2, y: 20}, {x: 44, y: 20})
      for (const x of boki) m.ulica({x, y: 20}, {x, y: 12})
      const [a, b] = [m.przystanek(8, 20, 2, 4), m.przystanek(20, 20, 2, 4, 'bus-wezel')]
      const t = m.autobus('ogorek', a)
      m.kurs(t, a, b)
      const byl = new Set<number>()
      const oba = (): boolean => {
        const s = t.status === 'stacja' && stationOf(m.g.game, t)
        if (s) byl.add(s.id)
        return byl.size === 2
      }
      expect(m.g.run(90, oba), `ulica przy ${boki}`).toBe(true)
      byl.clear()
      expect(m.g.run(120, oba), `drugi raz, ulica przy ${boki}`).toBe(true)
    }
  })

  it('nowa ulica obok przystanków, o które nikt jeszcze nie pytał, nie przewraca serwera i od razu je łączy', () => {
    const m = ulice(50)
    m.ulica({x: 2, y: 10}, {x: 16, y: 10})
    m.ulica({x: 24, y: 10}, {x: 44, y: 10})
    const [a, b, c] = [m.przystanek(6, 10, 2, 4), m.przystanek(32, 10, 2, 4), m.przystanek(40, 10, 2, 4)]
    const {network} = m.g.game
    const sam = network.component('bus', a.x, a.y)
    m.ulica({x: 16, y: 10}, {x: 24, y: 10})
    m.g.run(3)
    expect(sam).toBe(a.id)
    expect(new Set([a, b, c].map(s => network.component('bus', s.x, s.y))).size).toBe(1)
  })

  it('ulepszenie kupione w biegu montuje się na najbliższym przystanku i autobus jedzie dalej', () => {
    const m = ulice(50)
    m.ulica({x: 2, y: 10}, {x: 44, y: 10})
    const [a, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 10, 2, 4)]
    const t = m.autobus('solaris-18', a)
    m.kurs(t, a, b)
    m.g.run(30, () => t.motion.v > 2)
    for (const upgrade of ['silnik', 'fotele'] as const) m.g.do(m.p, {t: 'ulepsz-pociag', train: t.id, upgrade})
    expect(t.zamowienia).toHaveLength(2)
    expect(m.g.run(60, () => !t.zamowienia)).toBe(true)
    expect(t.cars[0]!.upgrades).toEqual(['silnik', 'fotele'])
    const {next} = t
    expect(m.g.run(90, () => t.next !== next && t.motion.v > 2)).toBe(true)
    expect(przenikaja(m)).toEqual([])
  })

  it('klient z samego zapisu w bajtach liczy to samo miejsce co serwer', () => {
    const m = losoweMiasto(3, 4)
    const all = wypusc(m, 12, TYPY)
    let checked = 0
    m.g.run(60, () => {
      if (m.g.now % 700) return
      for (const t of all) {
        const w = new WireWriter()
        w.train(t.id, t.motion)
        const raw = joinWire(m.g.now, [w.take()])
        // Bez mapy, czyli za krawędzią wczytanego świata, zgadza się przynajmniej to, gdzie autobus stoi teraz
        for (const [mapa, blad] of [
          [m.g.world.mapa, 0.05],
          [null, 1.2]
        ] as const) {
          const got = readWire(raw, mapa).trains[0]!.motion
          const [here, there] = [posesBehind(t.motion, 2, 0.5), posesBehind(got, 2, 0.5)]
          here.forEach((p, i) => {
            expect(Math.hypot(p.x - there[i]!.x, p.y - there[i]!.y)).toBeLessThan(blad)
            if (mapa) expect(Math.cos(p.angle - there[i]!.angle)).toBeGreaterThan(0.99)
          })
          // I jedzie dalej tak samo
          const ahead = structuredClone({...t.motion, szlak: undefined})
          const own = {...ahead, szlak: t.motion.szlak!}
          for (let k = 0; k < 10; k++) {
            advance(own, 0.1)
            advance(got, 0.1)
          }
          const [p, q] = [poseAt(own), poseAt(got)]
          expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(blad)
          checked++
        }
      }
    })
    expect(checked).toBeGreaterThan(100)
  })

  it('po restarcie serwera autobus stoi tam, gdzie stał, i jedzie dalej', () => {
    const m = losoweMiasto(3, 4)
    const all = wypusc(m, 6, TYPY)
    m.g.run(47)
    for (const t of all) m.g.world.touch('pociag', t)
    for (const t of all) {
      const text = JSON.stringify(t)
      const again = JSON.parse(text) as Train
      expect(typeof again.motion.szlak).toBe('string')
      // Droga jedzie jako kilkadziesiąt bajtów, a nie jako spis punktów
      expect(String(again.motion.szlak).length).toBeLessThan(220)
    }
    m.g.world.save()
    const {store} = m.g.world
    const back = new World(store, 1)
    for (const t of all) {
      const u = back.trains.get(t.id)!
      const [p, q] = [poseAt(t.motion), poseAt(u.motion)]
      expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(0.05)
    }
  })

  it('zapis sprzed autobusów wczytuje się bez zmian, a drut nad torem dalej jest drutem', () => {
    const store = new Store(':memory:')
    const w = new World(store, 1)
    w.setTile('rail', 5, 5, 0b100010)
    w.setTile('wire', 5, 5, 1)
    w.save()
    const again = new World(store, 1)
    expect(again.wire(5, 5)).toBe(1)
    expect(again.siec(5, 5)).toBe(false)
  })
})

describe('przepisy', () => {
  /** Skrzyżowanie w kształcie plusa ze światłami albo bez */
  function plus(przekroj = 0): Ulice & {a: Station; b: Station; c: Station} {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20}, przekroj)
    m.ulica({x: 26, y: 2}, {x: 26, y: 44}, przekroj)
    return {...m, a: m.przystanek(8, 20, 2, 4), b: m.przystanek(44, 20, 2, 4), c: m.przystanek(26, 40, 4, 6)}
  }

  it('na czerwonym stoi przed linią', () => {
    const m = plus(4)
    const lights = m.g.world.mapa.ziemia(26, 20)!
    expect(lights.ramiona!.some(r => r.znak === 'swiatla')).toBe(true)
    const t = m.autobus('solaris-12', m.a)
    m.kurs(t, m.a, m.b)
    let red = 0
    let was = headTile(t.motion)
    m.g.run(200, () => {
      const now = headTile(t.motion)
      if (t.status === 'czerwone') red++
      const inside = (q: {x: number; y: number}): boolean =>
        q.x >= lights.x && q.x < lights.x + lights.w && q.y >= lights.y && q.y < lights.y + lights.h
      if (!inside(was) && inside(now)) {
        const d = Math.cos(AT(t).angle) > 0 ? 2 : 6
        // Wjeżdża się na zielonym albo na samym początku żółtego
        expect([swiatloDla(lights.x, lights.y, d, m.g.now), swiatloDla(lights.x, lights.y, d, m.g.now - 1500)]).toContain('zielone')
      }
      was = now
    })
    expect(red).toBeGreaterThan(10)
  })

  it.each([
    ['', false],
    [', także gdy tor położono w poprzek trasy, którą już jeździ', true]
  ])('czeka przed zamkniętym przejazdem, a na torach nigdy nie staje%s', (_, potem) => {
    const m = ulice(60)
    const {g, p} = m
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    const kolej = (): void => {
      g.put(p, 26, 20)
      g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: 40}, (_, i) => [26, i])})
      expect(g.world.crossings.size).toBe(1)
      const stacje = [2, 37].map(y => {
        g.put(p, 26, y)
        return g.do(p, {t: 'stacja', layer: 'rail', x: 26, y}).id!
      })
      g.put(p, 26, 2)
      const train = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: 'sa109', station: stacje[0]!}).id!)!
      g.do(p, {t: 'zatrudnij', train: train.id, stops: stacje})
    }
    if (!potem) kolej()
    const [a, b] = [m.przystanek(12, 20, 2, 4), m.przystanek(40, 20, 2, 4)]
    const buses = ['solaris-18', 'gimbus', 'kurytyba'].map(id => m.autobus(id, a))
    for (const t of buses) m.kurs(t, a, b)
    if (potem) {
      g.run(120)
      while (buses.some(t => posesBehind(t.motion, 3, 0.25).some(q => Math.abs(q.x - 26.5) < 2))) g.run(1)
      kolej()
    }
    let waited = 0
    let crossed = 0
    const przejazd = tileKey(26, 20)
    g.run(400, () => {
      const na = g.world.trains
      const pociag = g.game.track.on.get(przejazd)?.length ?? 0
      for (const t of buses) {
        const under = posesBehind(t.motion, 3, 0.25).some(q => Math.floor(q.x) === 26 && Math.floor(q.y) === 20)
        if (under && na.size) crossed++
        if (pociag) expect(posesBehind(t.motion, 1, 0.25).some(q => Math.floor(q.x) === 26 && Math.floor(q.y) === 20)).toBe(false)
        if (t.status === 'czerwone') waited++
      }
    })
    expect(crossed).toBeGreaterThan(20)
    expect(waited).toBeGreaterThan(20)
  })

  it.each([
    ['', false],
    [', także gdy tory położono na ulicy, którą już jeździ', true]
  ])('zjeżdża tramwajowi do krawężnika, a za stojącym czeka%s', (_, potem) => {
    const m = ulice(70)
    const {g, p} = m
    m.ulica({x: 2, y: 20}, {x: 60, y: 20})
    const tramwaj = (): Train => {
      for (const x of [3, 31]) {
        g.put(p, x + 14, 20)
        g.do(p, {t: 'tor', layer: 'tram', path: Array.from({length: 29}, (_, i) => [x + i, 20])})
      }
      const stacje = [6, 56].map(x => {
        g.put(p, x, 20)
        return g.do(p, {t: 'stacja', layer: 'tram', x, y: 20}).id!
      })
      g.put(p, 6, 20)
      const id = g.do(p, {t: 'kup-pociag', vehicle: 'lodz-5n', station: stacje[0]!}).id!
      g.do(p, {t: 'zatrudnij', train: id, stops: stacje})
      return g.world.trains.get(id)!
    }
    let tram = potem ? null : tramwaj()
    const [a, b] = [m.przystanek(14, 20, 2, 4), m.przystanek(48, 20, 2, 4)]
    const t = m.autobus('solaris-12', a)
    m.kurs(t, a, b)
    if (potem) {
      g.run(200)
      tram = tramwaj()
    }
    let zjechal = 0
    g.run(200, () => void (zjechal += Number(t.motion.szlak!.odc.some(o => bokOf(o) > 0.05))))
    expect(zjechal).toBeGreaterThan(50)

    // Motorniczy wysiada na środku ulicy, a autobus nadjeżdża z tyłu
    const {motion} = tram!
    const przed = (): number => (AT(tram!).x - AT(t).x) * Math.cos(AT(tram!).angle)
    const zaNim = (): boolean => Math.abs(AT(tram!).x - 31) < 4 && przed() > 8 && Math.cos(AT(t).angle - AT(tram!).angle) > 0.9
    for (let i = 0; i < 6000 && !zaNim(); i++) g.run(0.1)
    expect(zaNim()).toBe(true)
    tram!.driver = null
    Object.assign(motion, {v: 0, target: 0})
    g.run(8)
    expect(t.motion.v).toBe(0)
    expect(przed()).toBeGreaterThan(0)
  })
  it('przez skosy i widełki jedzie swoim pasem, nawet najdłuższy przegubowiec', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 10}, {x: 12, y: 10})
    m.ulica({x: 12, y: 10}, {x: 24, y: 22})
    m.ulica({x: 24, y: 22}, {x: 44, y: 22})
    // Widełki: skos rozchodzi się na dwie ulice
    m.ulica({x: 24, y: 22}, {x: 24, y: 40})
    const [a, b, c] = [m.przystanek(5, 10, 2, 4), m.przystanek(40, 22, 2, 4), m.przystanek(24, 36, 4, 6)]
    const t = m.autobus('kurytyba', a)
    m.kurs(t, a, b, c)
    let naSkosie = 0
    m.g.run(120, () => {
      for (const p of osPojazdu(t)) {
        // Na końcach ślepych ulic zawraca się w poprzek jezdni
        if (p.x < 7 || p.x > 40 || p.y > 36) continue
        const hit = m.g.world.mapa.pod(p.x, p.y)
        expect(hit, `${p.x} ${p.y}`).not.toBeNull()
        expect(Math.abs(hit!.bok)).toBeLessThan(0.04)
        if (isDiagonal(hit!.odcinek.wjazd)) naSkosie++
      }
    })
    expect(naSkosie).toBeGreaterThan(50)
  })

  it('zawraca na rondzie, a na końcu ślepej ulicy w miejscu', () => {
    const m = ulice(40)
    m.ulica({x: 2, y: 20}, {x: 34, y: 20})
    const [a, b] = [m.przystanek(8, 20, 2, 4), m.przystanek(28, 20, 2, 4)]
    const t = m.autobus('solaris-18', a)
    m.kurs(t, a, b)
    const sides = new Set<string>()
    m.g.run(180, () => {
      if (t.status === 'stacja' && t.motion.v === 0) sides.add(`${headTile(t.motion).x}:${Math.round(Math.cos(AT(t).angle))}`)
    })
    expect([...sides].sort()).toEqual(['28:1', '8:-1'])
  })
})

describe('na jezdni nie jest się samemu', () => {
  function prosta(): Ulice & {a: Station; b: Station} {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    return {...m, a: m.przystanek(8, 20, 2, 4), b: m.przystanek(44, 20, 2, 4)}
  }

  it('wymija auto zaparkowane na pasie i wraca na swój', () => {
    const m = prosta()
    const t = m.autobus('solaris-12', m.a)
    m.kurs(t, m.a, m.b)
    m.g.run(3)
    const car = {
      id: m.g.world.newId(),
      type: 'maluch',
      color: '#c33',
      plate: 'X',
      owner: m.p.id,
      x: 26.5,
      y: 20.64,
      angle: 0,
      v: 0,
      fuel: 1
    }
    const a = {...car, driver: null, siren: false}
    m.g.world.addAuto(a)
    placeAuto(m.g.game, a, a.x, a.y)
    let lewa = 0
    const done = m.g.run(60, () => {
      const p = AT(t)
      if (Math.abs(p.x - 26.5) < 0.9 && Math.cos(p.angle) > 0) {
        lewa++
        expect(p.y).toBeLessThan(20.5)
      }
      return t.next === 0
    })
    expect(done).toBe(true)
    expect(lewa).toBeGreaterThan(2)
    expect(a.x).toBe(26.5)
    expect(AT(t).y).toBeGreaterThan(20.6)
  })

  it('wymija autobus, który wymienia pasażerów na cudzym przystanku, a ten czeka, aż go miną', () => {
    const m = prosta()
    const c = m.przystanek(26, 20, 2, 4)
    const [t, u] = [m.autobus('solaris-12', c), m.autobus('solaris-18', m.a)]
    m.kurs(u, m.a, m.b)
    // Bez kursu stoi na przystanku przy krawężniku i nikomu nie przeszkadza
    const done = m.g.run(60, () => {
      expect(przenikaja(m)).toEqual([])
      return u.next === 0
    })
    expect(done).toBe(true)
    expect(t.motion.v).toBe(0)
  })

  it('kierowca hamuje przed człowiekiem, a gracz za kierownicą musi pomyśleć o tym sam', () => {
    const m = prosta()
    const pieszy = m.g.join('pieszy')
    const t = m.autobus('solaris-12', m.a)
    m.kurs(t, m.a, m.b)
    m.g.run(3)
    const stoi = (): void => {
      m.g.put(pieszy, 26, 20)
      pieszy.y = 20.64
      m.g.game.carry(pieszy, pieszy.x, pieszy.y)
    }
    stoi()
    let near = Infinity
    m.g.run(12, () => void (near = Math.min(near, Math.hypot(AT(t).x - pieszy.x, AT(t).y - pieszy.y))))
    expect(near).toBeGreaterThan(0.2)
    expect(pieszy.x).toBe(26.5)
    // W końcu ktoś kogoś przestawia, bo miasto musi jechać dalej
    expect(m.g.run(40, () => t.next === 0)).toBe(true)
  })
})

describe('gracz za kierownicą', () => {
  function wsiadz(): {m: Ulice; t: Train; a: Station} {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    m.ulica({x: 26, y: 2}, {x: 26, y: 44})
    const a = m.przystanek(12, 20, 2, 4)
    const t = m.autobus('solaris-12', a)
    m.g.put(m.p, 12, 21)
    m.g.do(m.p, {t: 'wsiadz', train: t.id})
    return {m, t, a}
  }

  for (const [steer, want] of [
    [0, {x: 1, y: 0}],
    [1, {x: 0, y: 1}],
    [-1, {x: 0, y: -1}]
  ] as const)
    it(`gaz i kierownica (${steer}) prowadzą przez skrzyżowanie tam, gdzie się skręci`, () => {
      const {m, t} = wsiadz()
      m.g.game.drive(m.p.id, {throttle: 1, steer: 0})
      m.g.run(2)
      m.g.game.drive(m.p.id, {throttle: 1, steer})
      m.g.run(4)
      const p = AT(t)
      expect(Math.cos(p.angle) * want.x + Math.sin(p.angle) * want.y).toBeGreaterThan(0.95)
      m.g.game.drive(m.p.id, {throttle: -1, steer: 0})
      m.g.run(6)
      expect(t.motion.v).toBe(0)
      m.g.do(m.p, {t: 'wysiadz'})
      expect(m.g.game.canStand(m.p.x, m.p.y)).toBe(true)
      expect(Math.hypot(m.p.x - AT(t).x, m.p.y - AT(t).y)).toBeLessThan(2)
    })

  it('zawraca na zwykłej ulicy i jedzie z powrotem swoim pasem', () => {
    const {m, t} = wsiadz()
    m.g.game.drive(m.p.id, {throttle: 1, steer: 0})
    m.g.run(2)
    m.g.game.drive(m.p.id, {throttle: -1, steer: 0})
    m.g.run(4)
    const was = Math.round(Math.cos(AT(t).angle))
    m.g.do(m.p, {t: 'zawroc'})
    m.g.game.drive(m.p.id, {throttle: 1, steer: 0})
    m.g.run(5)
    expect(Math.round(Math.cos(AT(t).angle))).toBe(-was)
    expect((AT(t).y - 20.5) * -was).toBeGreaterThan(0.1)
  })
})

describe('kurs', () => {
  /** Ulica w kształcie litery L i trzy przystanki, a obok kwadrat, który da się objechać */
  it('układa się sam: tam i z powrotem po ślepej ulicy, a w kółko wokół kwartału', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 5}, {x: 40, y: 5})
    const prosto = [6, 20, 36].map(x => m.przystanek(x, 5, 2, 4))
    const t = m.autobus('solaris-12', prosto[1]!)
    const uloz = (id: number): {stops: number[]; tryb: string} => {
      for (let i = 0; i < 50; i++) {
        const {uklad, powod} = m.g.do(m.p, {t: 'uloz-kurs', train: id}) as unknown as {
          uklad?: {stops: {id: number}[]; tryb: string}
          powod?: unknown
        }
        if (uklad) return {stops: uklad.stops.map(s => s.id), tryb: uklad.tryb}
        expect(powod ?? null).toBeNull()
      }
      throw new Error('kurs się nie ułożył')
    }
    expect(uloz(t.id)).toMatchObject({tryb: 'wahadlo', stops: expect.arrayContaining(prosto.map(s => s.id))})

    for (const [a, b] of [
      [
        {x: 2, y: 25},
        {x: 30, y: 25}
      ],
      [
        {x: 30, y: 25},
        {x: 30, y: 45}
      ],
      [
        {x: 30, y: 45},
        {x: 2, y: 45}
      ],
      [
        {x: 2, y: 45},
        {x: 2, y: 25}
      ]
    ] as const)
      m.ulica(a, b)
    const kolo = [m.przystanek(16, 25, 2, 4), m.przystanek(30, 35, 4, 6), m.przystanek(16, 45, 6, 0), m.przystanek(2, 35, 0, 2)]
    const u = m.autobus('solaris-12', kolo[0]!)
    const k = uloz(u.id)
    expect(k.tryb).toBe('petla')
    expect(new Set(k.stops)).toEqual(new Set(kolo.map(s => s.id)))
  })
})

describe('przystanki', () => {
  it('do zatoki zjeżdża z jezdni, inni przejeżdżają obok bez zwalniania, a potem wraca na pas', () => {
    const m = ulice(80)
    m.ulica({x: 2, y: 10}, {x: 74, y: 10})
    const [a, zatoka, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 10, 2, 4, 'bus-zatoka'), m.przystanek(70, 10, 2, 4)]
    const t = m.autobus('solaris-12', a)
    m.kurs(t, a, zatoka, b)
    expect(m.g.run(60, () => t.motion.x > 9)).toBe(true)
    const u = m.autobus('ikarus-260', a)
    m.kurs(u, a, b)
    let [bok, obok, slowest] = [0, false, Infinity]
    m.g.run(60, () => {
      expect(przenikaja(m)).toEqual([])
      const [p, q] = [AT(t), AT(u)]
      if (stationOf(m.g.game, t) === zatoka && !t.motion.v) bok = Math.max(bok, p.y - 10.5)
      if (t.motion.v === 0 && Math.abs(q.x - p.x) < 0.5 && p.x > 30) obok = true
      if (q.x > 30 && q.x < 50 && Math.cos(q.angle) > 0) slowest = Math.min(slowest, u.motion.v)
    })
    expect(bok).toBeCloseTo(0.5, 1)
    expect(obok).toBe(true)
    expect(slowest).toBeGreaterThan(4)
    expect(m.g.run(60, () => AT(t).x > 45)).toBe(true)
    expect(AT(t).y - 10.5).toBeCloseTo(0.138, 2)
  })

  it('autobus w zatoce przeżywa restart serwera i wyjeżdża z niej jak gdyby nigdy nic', () => {
    const m = ulice(80)
    m.ulica({x: 2, y: 10}, {x: 74, y: 10})
    const [a, b] = [m.przystanek(40, 10, 2, 4, 'bus-zatoka'), m.przystanek(70, 10, 2, 4)]
    const t = m.autobus('solaris-12', a)
    m.g.world.touch('pociag', t)
    m.g.world.save()
    const u = new World(m.g.world.store, 1).trains.get(t.id)!
    expect(AT(u).y).toBeCloseTo(AT(t).y, 2)
    expect(bokOf(u.motion.szlak!.odc.at(-1))).toBeCloseTo(W_ZATOCE, 1)
    m.kurs(t, a, b)
    expect(m.g.run(60, () => stationOf(m.g.game, t) === b)).toBe(true)
  })

  it('przystanek na żądanie mija, dopóki nikt na nim nie czeka', () => {
    const m = ulice(80)
    m.ulica({x: 2, y: 10}, {x: 74, y: 10})
    const [a, machanie, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 10, 2, 4, 'bus-zadanie'), m.przystanek(70, 10, 2, 4)]
    const t = m.autobus('solaris-12', a)
    const stanal = (): boolean => {
      let seen = false
      m.g.run(40, () => {
        machanie.waiting = czeka
        seen ||= stationOf(m.g.game, t) === machanie && t.motion.v === 0
      })
      return seen
    }
    let czeka: Station['waiting'] = {}
    m.kurs(t, a, machanie, b)
    expect(stanal()).toBe(false)
    czeka = {[b.id]: 3, [a.id]: 3}
    expect(stanal()).toBe(true)
  })
})
