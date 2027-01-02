import {describe, expect, it} from 'vitest'
import {fleetOf, getIn, own, putRobot, steerAuto} from '../src/server/sim/auta.ts'
import {accuse, type Chase, chasesOf, HIDDEN, hideFor, sees} from '../src/server/sim/policja.ts'
import {TARAN} from '../src/server/sim/radiowozy.ts'
import {driveRoute} from '../src/server/sim/trasa.ts'
import type {Auto, Building, Player} from '../src/server/types.ts'
import {fineFor, STOLEN_MS} from '../src/shared/jazda.ts'
import {type Point, tileKey} from '../src/shared/geo.ts'
import {sequence} from '../src/shared/random.ts'
import {TITLES} from '../src/shared/titles.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {LEKKO, TWARDO, zderz} from '../src/shared/zderzenie.ts'
import {kierowca} from './kierowca.ts'
import {type Ulice, ulice} from './ulice.ts'

interface Miasto extends Ulice {
  a: Auto
  /** Prędkość, którą serwer ma za prawdziwą */
  jedzie(pace: number): void
}

const auto = (m: Ulice, x: number, y: number, more: Partial<Auto> = {}): Auto => {
  const a: Auto = {
    id: m.g.world.newId(),
    type: 'maluch',
    color: '#fff',
    plate: 'KR OWA 1',
    owner: m.p.id,
    x,
    y,
    angle: 0,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false,
    ...more
  }
  m.g.world.addAuto(a)
  own(fleetOf(m.g.game), a)
  return a
}

let domy = 5e6
const dom = (m: Ulice, x: number, y: number): void =>
  m.g.world.addBuilding({id: domy++, type: 'papowka', x, y, town: null, owner: null, stock: {}, staff: 0} as Building)

/** Kwartały po dziesięć pól, a przy ulicach domy, za którymi da się zniknąć */
function miasto(type = 'maluch'): Miasto {
  const m = ulice(80)
  for (let i = 0; i <= 60; i += 10) {
    m.ulica({x: 0, y: i}, {x: 60, y: i})
    m.ulica({x: i, y: 0}, {x: i, y: 60})
  }
  for (let x = 1; x < 60; x++)
    for (let y = 1; y < 60; y++) if (x % 10 && y % 10 && (x % 10 === 1 || y % 10 === 1) && (x + y) % 3) dom(m, x, y)
  const a = auto(m, 30.5, 30.64, {type})
  m.p.money = 5000
  m.g.put(m.p, 30, 30)
  getIn(m.g.game, m.p, a)
  return {...m, a, jedzie: pace => void Object.assign(fleetOf(m.g.game).wheels.get(a.id)!, {pace, at: m.g.game.time})}
}

const poscig = (m: Ulice): Chase => chasesOf(m.g.game).get(m.p.id)!
/** Wszystkie patrole mają rozbite chłodnice, więc nikt ściganego nie widzi */
const oslep = (m: Ulice): void => {
  for (const t of fleetOf(m.g.game).trips.values()) if (t.patrol) t.patrol.ogluszony = Infinity
}

/** Radiowóz stoi tuż obok, na wysokości `z`, a ścigany na wiadukcie na wysokości `gdzie` */
const obok = (z: number, gdzie: number): {m: Miasto; c: Chase; pasek: number[]} => {
  const m = miasto()
  accuse(m.g.game, m.p, 'kradziez')
  const c = poscig(m)
  const pasek: number[] = []
  for (let n = 0; n < 80 && poscig(m); n++) {
    m.g.run(0.1, () => {
      m.jedzie(0)
      m.p.z = gdzie
      for (const a of c.cars) Object.assign(a, {x: m.p.x + 0.6, y: m.p.y + 0.3, z, v: 0})
    })
    if (m.p.wanted?.lapie !== undefined && m.p.wanted.lapie !== pasek.at(-1)) pasek.push(m.p.wanted.lapie)
  }
  return {m, c, pasek}
}

describe('złapanie', () => {
  it('kto stoi przy radiowozie, ten widzi rosnący pasek, a na końcu dostaje mandat', () => {
    const {m, pasek} = obok(0, 0)
    expect(m.p.stats.mandaty).toBe(1)
    expect(pasek.length).toBeGreaterThanOrEqual(3)
    expect(pasek).toEqual(pasek.toSorted((a, b) => a - b))
    expect(pasek.at(-1)).toBe(1)
  })

  it('radiowóz pod wiaduktem nie złapie nikogo na wiadukcie', () => {
    const {m, c, pasek} = obok(0, 1.1)
    expect(m.p.stats.mandaty ?? 0).toBe(0)
    expect(c.held).toBe(0)
    expect(pasek).toEqual([])
    // Na początku najazdu stoją jeszcze obok siebie
    expect(obok(0, 0.3).m.p.stats.mandaty).toBe(1)
  })
})

describe('zgubienie pościgu', () => {
  it('kto stoi albo grzecznie jedzie przed siebie, ten nie ucieknie', () => {
    for (const styl of [
      {ostro: 2, gaz: 0, skreca: 0},
      {ostro: 1.8, gaz: 0.6, skreca: 0}
    ]) {
      const m = miasto()
      const jedz = kierowca(m.g, m.p, m.a, styl, sequence(4))
      m.g.run(3, jedz)
      accuse(m.g.game, m.p, 'predkosc')
      expect(
        m.g.run(185, () => {
          jedz()
          m.a.fuel = 1
          return m.p.wanted === null
        })
      ).toBe(true)
      expect(m.p.stats.mandaty).toBe(1)
      expect(m.p.stats.ucieczki ?? 0).toBe(0)
    }
  }, 30_000)

  it('kto zniknie im z oczu na dość długo, nie płaci nic, także pocztą, i ma się czym chwalić', () => {
    const m = miasto()
    accuse(m.g.game, m.p, 'predkosc')
    const c = poscig(m)
    expect(m.g.run(30, () => c.kontakt)).toBe(true)
    const {money} = m.p
    const postep: number[] = []
    const from = m.g.game.time
    expect(
      m.g.run(40, () => {
        oslep(m)
        m.jedzie(3)
        if (m.p.wanted?.gubi) postep.push(m.p.wanted.gubi)
        return m.p.wanted === null
      })
    ).toBe(true)
    const trwalo = (m.g.game.time - from) / 1000
    expect(trwalo).toBeGreaterThan(HIDDEN - 1)
    expect(trwalo).toBeLessThan(HIDDEN + 8)
    // Gracz widzi, jak pasek rośnie
    expect(postep.length).toBeGreaterThan(20)
    expect(postep).toEqual(postep.toSorted((a, b) => a - b))
    expect(m.p.stats).toMatchObject({ucieczki: 1})
    expect(m.p.stats.mandaty ?? 0).toBe(0)
    expect(m.p.money).toBe(money)
    expect(m.g.events('efekt').map(e => e[1])).toContainEqual(expect.objectContaining({t: 'mandat', escaped: true, amount: 0}))
    m.g.run(120)
    expect(m.p.stats.mandaty ?? 0).toBe(0)
    expect(m.p.money).toBeGreaterThanOrEqual(money)
  })

  it('im dłuższy pościg i im więcej na sumieniu, tym dłużej trzeba się chować', () => {
    expect(hideFor(2, 10, false)).toBeGreaterThan(hideFor(1, 10, false))
    expect(hideFor(1, 90, false)).toBeGreaterThan(hideFor(1, 10, false))
    expect(hideFor(1, 10, true)).toBeGreaterThan(hideFor(1, 10, false))
    expect(hideFor(9, 1e4, true)).toBeLessThan(30)
  })

  it('gdy znowu go zobaczą, zgubione sekundy szybko przepadają', () => {
    const m = miasto()
    accuse(m.g.game, m.p, 'kradziez')
    const c = poscig(m)
    m.g.run(30, () => c.kontakt)
    m.g.run(7, () => {
      oslep(m)
      m.jedzie(3)
    })
    const bylo = c.zguba
    expect(bylo).toBeGreaterThan(0.3)
    for (const t of fleetOf(m.g.game).trips.values()) if (t.patrol) t.patrol.ogluszony = 0
    expect(m.g.run(30, () => (m.jedzie(3), c.zguba === 0))).toBe(true)
    expect(c.widac).toBe(true)
    expect(m.p.wanted?.widza).toBe(true)
  })

  it('wyjście z gry, karetka i jezioro to nie są sposoby na ucieczkę', () => {
    const uciekinier = (jak: (m: Miasto) => void): Player => {
      const m = miasto()
      accuse(m.g.game, m.p, 'predkosc')
      const c = poscig(m)
      m.g.run(30, () => c.kontakt)
      m.g.run(6, () => {
        oslep(m)
        m.jedzie(3)
      })
      expect(c.zguba).toBeGreaterThan(0.2)
      jak(m)
      m.g.run(2.5)
      expect(chasesOf(m.g.game).size).toBe(0)
      return m.p
    }
    for (const jak of [
      (m: Miasto) => m.g.game.leave(m.p.id),
      (m: Miasto) => m.g.game.carry(m.p, m.p.x + 60, m.p.y),
      (m: Miasto) => {
        const kind = m.g.world.kind
        m.g.world.kind = (x, y) => (x > 62 ? Terrain.LAKE : kind(x, y))
        m.g.world.moveAuto(m.a, 61.7, 30.5)
        m.g.game.carry(m.p, 61.7, 30.5)
        steerAuto(m.g.game, m.p, 62.1, 30.5, 0, 1)
      }
    ]) {
      const p = uciekinier(jak)
      expect(p.stats.mandaty).toBe(1)
      expect(p.stats.ucieczki ?? 0).toBe(0)
      expect(p.money).toBeLessThan(5000)
    }
  })

  it('kto po zgubieniu patrolu dalej łamie ograniczenie, na tego ktoś doniesie', () => {
    const m = miasto()
    accuse(m.g.game, m.p, 'predkosc')
    const c = poscig(m)
    m.g.run(30, () => c.kontakt)
    let spadlo = false
    let bylo = 0
    m.g.run(25, () => {
      oslep(m)
      m.jedzie(9)
      fleetOf(m.g.game).wheels.get(m.a.id)!.excess = 1
      // Patrole nic nie widzą, więc każdy spadek to donos. Gdy donosy idą jeden po drugim, pasek stoi przy zerze i spada po trochu.
      spadlo ||= c.zguba < bylo
      bylo = c.zguba
      return spadlo
    })
    expect(spadlo).toBe(true)
  })

  it('samą prędkością nikt nie ucieka: kto pędzi, temu pasek rośnie o wiele wolniej', () => {
    const chowa = (szybko: boolean): number => {
      const m = miasto()
      accuse(m.g.game, m.p, 'predkosc')
      const c = poscig(m)
      m.g.run(30, () => c.kontakt)
      // Bez donosów, żeby było widać samo tempo
      Object.assign(m.g.game, {random: () => 0.999})
      m.g.run(6, () => {
        oslep(m)
        m.jedzie(szybko ? 9 : 3)
        fleetOf(m.g.game).wheels.get(m.a.id)!.excess = szybko ? 1 : 0
      })
      return c.zguba
    }
    expect(chowa(true)).toBeLessThan(chowa(false) / 2)
  })

  it('jest za co dać tytuł', () => {
    expect(TITLES.ucieczki.stat).toBe('ucieczki')
  })
})

describe('wzrok radiowozu', () => {
  const m = ulice(60)
  m.ulica({x: 0, y: 20}, {x: 50, y: 20})
  const radiowoz = auto(m, 10.5, 20.6, {type: 'radiowoz', owner: 0})
  const widac = (x: number, y: number): boolean => {
    m.g.game.carry(m.p, x, y)
    return sees(m.g.game, radiowoz, m.p)
  }

  it('sięga wzdłuż pustej ulicy, ale nie na koniec świata', () => {
    expect(widac(16.5, 20.5)).toBe(true)
    expect(widac(45.5, 20.5)).toBe(false)
  })

  it('dom zasłania, a las dopiero wtedy, gdy jest gęsty', () => {
    expect(widac(10.5, 26.5)).toBe(true)
    dom(m, 10, 23)
    expect(widac(10.5, 26.5)).toBe(false)
    const kind = m.g.world.kind
    m.g.world.kind = (x, y) => (x > 13 && x < 18 && y > 21 && y < 40 ? Terrain.FOREST : kind(x, y))
    m.p.auto = 1
    expect(widac(14.2, 22.2)).toBe(true)
    expect(widac(17.5, 27.5)).toBe(false)
    // Na piechotę w lesie widać kogoś dopiero z paru kroków
    m.p.auto = null
    expect(widac(14.2, 22.2)).toBe(false)
    m.g.world.kind = kind
  })
})

describe('radiowozy na ulicy', () => {
  it('hamują przed zakrętem, mieszczą się w nim i nie wjeżdżają w domy', () => {
    const m = miasto()
    m.g.put(m.p, 300, 300)
    const path = driveRoute(m.g.world, {x: 1, y: 0}, {x: 60, y: 44}, 9000)!
    const a = putRobot(m.g.game, 'radiowoz', 'policja', path, null, m.p)
    const t = fleetOf(m.g.game).trips.get(a.id)!
    t.patrol!.szybko = 12
    let [obrot, szybko, wScianie, od] = [0, 0, 0, 0]
    let kat = a.angle
    expect(
      m.g.run(60, () => {
        od += 0.1
        obrot = Math.max(obrot, Math.abs(Math.atan2(Math.sin(a.angle - kat), Math.cos(a.angle - kat))))
        kat = a.angle
        szybko = Math.max(szybko, a.v)
        if (m.g.world.blocked(Math.floor(a.x), Math.floor(a.y))) wScianie++
        return t.i >= path.length
      })
    ).toBe(true)
    expect(wScianie).toBe(0)
    expect(szybko).toBeGreaterThan(8)
    // Nikt nie obraca się w miejscu jak bączek: najwyżej tyle, ile pozwalają koła
    expect(obrot).toBeLessThan(0.5)
    expect(path.length / od).toBeGreaterThan(3)
  })

  it('jeden trzyma się zderzaka, a drugi próbuje zajechać drogę, i nikt nie jedzie w nikim', () => {
    const m = miasto()
    const jedz = kierowca(m.g, m.p, m.a, {ostro: 2, gaz: 0.9, skreca: 0}, sequence(2))
    m.g.run(3, jedz)
    accuse(m.g.game, m.p, 'kradziez')
    const c = poscig(m)
    const role = new Set<string>()
    let [wSobie, przedMaska, razem] = [0, false, 0]
    m.g.run(60, () => {
      jedz()
      m.a.fuel = 1
      c.held = 0
      for (const [i, one] of c.cars.entries()) {
        const p = fleetOf(m.g.game).trips.get(one.id)?.patrol
        if (!p) continue
        role.add(p.rola)
        const przed = (one.x - m.a.x) * Math.cos(m.a.angle) + (one.y - m.a.y) * Math.sin(m.a.angle)
        przedMaska ||= p.rola === 'zajazd' && p.widzi && przed > 0.4 && Math.hypot(one.x - m.a.x, one.y - m.a.y) < 2
        for (const other of c.cars.slice(i + 1)) {
          razem++
          if (Math.hypot(one.x - other.x, one.y - other.y) < 0.22) wSobie++
        }
      }
      return !m.p.wanted
    })
    expect([...role].toSorted()).toEqual(expect.arrayContaining(['ogon', 'zajazd']))
    expect(przedMaska).toBe(true)
    expect(wSobie / razem).toBeLessThan(0.03)
  }, 20_000)
})

describe('zderzenie z radiowozem', () => {
  /** Radiowóz stoi w poprzek, a gracz jedzie prosto na niego */
  function taran(v: number): Miasto & {radiowoz: Auto} {
    const m = miasto()
    m.g.world.moveAuto(m.a, 33, 30.64)
    m.g.game.carry(m.p, 33, 30.64)
    accuse(m.g.game, m.p, 'predkosc')
    for (const a of poscig(m).cars) m.g.world.removeAuto(a)
    const radiowoz = putRobot(
      m.g.game,
      'radiowoz',
      'policja',
      [
        {x: 34, y: 30},
        {x: 33, y: 30}
      ],
      null,
      m.p
    )
    m.g.world.moveAuto(radiowoz, 34.2, 30.64)
    Object.assign(radiowoz, {angle: Math.PI, v: 0})
    poscig(m).cars = [radiowoz]
    m.g.world.moveAuto(m.a, 33.66, 30.64)
    Object.assign(m.a, {angle: 0, v})
    m.jedzie(v)
    return {...m, radiowoz}
  }

  it('mocne wyłącza go na kilka sekund i dopisuje przewinienie, a uderzenie widzą wszyscy obok', () => {
    const m = taran(TARAN + 2)
    const x = m.radiowoz.x
    m.g.run(0.1)
    expect(m.radiowoz).toMatchObject({rozbity: true, siren: false})
    expect(m.g.game.autoInfo(m.radiowoz).rozbity).toBe(true)
    expect(m.p.wanted?.crime).toBe('staranowanie')
    expect(m.g.events('efekt').map(e => e[1])).toContainEqual(expect.objectContaining({t: 'stluczka', player: m.p.id}))
    m.g.run(1.5)
    // Odskoczył w stronę, w którą go popchnięto, i stoi
    expect(m.radiowoz.x).toBeGreaterThan(x + 0.1)
    const stoi = {x: m.radiowoz.x, y: m.radiowoz.y}
    m.g.run(1)
    expect(Math.hypot(m.radiowoz.x - stoi.x, m.radiowoz.y - stoi.y)).toBeLessThan(0.05)
    m.g.run(4)
    expect(m.radiowoz.rozbity).toBeUndefined()
  })

  it('lekkie to tylko stłuczka: jedzie dalej i nikt nie mówi o taranowaniu', () => {
    const m = taran(2)
    m.g.run(0.3)
    expect(m.radiowoz.rozbity).toBeUndefined()
    expect(poscig(m).crimes.has('staranowanie')).toBe(false)
  })

  it('kto wjeżdża w coś lekkiego, zachowuje część pędu, a kto dostaje w bagażnik, ten przyspiesza', () => {
    const m = ulice(20)
    const body = {front: 0.3, back: -0.3, half: 0.14}
    const po = (v: number, jego: number, przed: number, oddaje: number): number => {
      const r = {x: 10, y: 10, angle: 0, v, side: 0, wheel: 0}
      zderz(r, body, {x: 10 + przed, y: 10, angle: 0, v: jego, body}, m.g.world, oddaje)
      return r.v
    }
    expect(po(6, 0, 0.5, TWARDO)).toBeLessThan(0)
    expect(po(6, 0, 0.5, LEKKO)).toBeCloseTo(2.4)
    expect(po(2, 6, -0.5, LEKKO)).toBeGreaterThan(4)
    // Kto jedzie szybciej przed maską, w tego się nie wjeżdża
    expect(po(3, 5, 0.5, LEKKO)).toBe(3)
  })

  it('staranowanie kosztuje', () => {
    expect(fineFor(['predkosc', 'staranowanie'], 5000)).toBeGreaterThan(fineFor(['predkosc'], 5000) + 300)
  })
})

it('w skradzionym aucie też da się zniknąć, ale auto i tak wraca do właściciela', () => {
  const m = miasto()
  const zlodziej = m.g.join('zlodziej')
  zlodziej.money = 3000
  const a = auto(m, 40.5, 30.64)
  const home: Point = {x: a.x, y: a.y}
  Object.assign(a, {stolen: {by: zlodziej.id, at: m.g.game.time, ...home, angle: 0, fuel: 1}})
  fleetOf(m.g.game).stolen.add(a)
  getIn(m.g.game, zlodziej, a)
  accuse(m.g.game, zlodziej, 'kradziez')
  const c = chasesOf(m.g.game).get(zlodziej.id)!
  m.g.run(30, () => c.kontakt)
  m.g.run(40, () => {
    oslep(m)
    Object.assign(fleetOf(m.g.game).wheels.get(a.id)!, {pace: 3, at: m.g.game.time})
    return zlodziej.wanted === null
  })
  expect(zlodziej.stats.ucieczki).toBe(1)
  expect(a.stolen).toBeDefined()
  a.stolen!.at -= STOLEN_MS
  m.g.run(6)
  expect(a.stolen).toBeUndefined()
  expect(tileKey(Math.floor(a.x), Math.floor(a.y))).toBe(tileKey(Math.floor(home.x), Math.floor(home.y)))
})
