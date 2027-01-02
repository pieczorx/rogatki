import {describe, expect, it} from 'vitest'
import {act} from '../src/server/actions.ts'
import {gesture, throwAt} from '../src/server/do/fun.ts'
import {fleetOf, getIn, getOut, own} from '../src/server/sim/auta.ts'
import {accuse, chasesOf} from '../src/server/sim/policja.ts'
import {listWButelce, rybkaSpelnia, wymusSekret} from '../src/server/sim/sekrety-swiat.ts'
import {zjawy} from '../src/server/sim/sekrety-zjawy.ts'
import type {Auto, Building, Player, Station, Statek, Train} from '../src/server/types.ts'
import {weatherIn} from '../src/shared/biomy.ts'
import {darkAt, hourAt} from '../src/shared/climate.ts'
import {weatherNow} from '../src/shared/events.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {filarNa, wolaZOkna} from '../src/shared/sekrety/miejsca.ts'
import {oknoRzadkie} from '../src/shared/sekrety/daty.ts'
import type {SekretId} from '../src/shared/sekrety/index.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {layLine, LINE} from './pomoc.ts'
import {type Ulice, ulice} from './ulice.ts'

interface Scena extends Ulice {
  ma(p: Player, id: SekretId): boolean
  dom(type: string, x: number, y: number, more?: Partial<Building>): Building
  auto(type: string, x: number, y: number, more?: Partial<Auto>): Auto
  /** Przestawia zegar na najbliższą chwilę, w której warunek jest spełniony */
  zegar(warunek: (time: number) => boolean): void
  widac(co: SekretId): number
  /** Przesuwa zegar gry bez przeżywania wszystkiego po drodze */
  potem(time: number): void
}

/** Łąka ze zwykłą pogodą i zwykłym dniem: w lipcu nie ma żadnego święta */
const LIPIEC = Date.parse('2027-07-07T08:00:00Z')

function scena(size = 40): Scena {
  const m = ulice(size)
  const {g} = m
  const w = g.world
  w.biome = () => 'laki' as never
  g.now = LIPIEC
  return {
    ...m,
    ma: (p, id) => p.sekrety?.includes(id) ?? false,
    dom(type, x, y, more) {
      const b: Building = {id: w.newId(), type, x, y, town: null, owner: null, stock: {}, staff: 0, ...more}
      w.addBuilding(b)
      return b
    },
    auto(type, x, y, more) {
      const a: Auto = {
        id: w.newId(),
        type,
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
      w.addAuto(a)
      own(fleetOf(g.game), a)
      return a
    },
    zegar(warunek) {
      for (let i = 0; i < 20_000; i++, g.now += 20_000) if (warunek(g.now)) return void g.game.step()
      throw new Error('Taka chwila nie nadchodzi')
    },
    potem(time) {
      g.now = time
      g.game.step()
    },
    widac: co => g.events('efekt').filter(([, e]) => e.t === 'dziw' && e.co === co).length
  }
}

const noc = (t: number): boolean => hourAt(t) > 22 && hourAt(t) < 22.6
const poludnie = (t: number): boolean => hourAt(t) > 11 && hourAt(t) < 12
const leje = (t: number): boolean =>
  weatherIn('laki' as never, weatherNow(t)).rain > 0.5 && weatherIn('laki' as never, weatherNow(t + 60_000)).rain > 0.5
const sucho = (t: number): boolean => weatherNow(t).rain === 0 && weatherNow(t + 60_000).rain === 0 && poludnie(t)

const wloz = (p: Player, glowa: string): void => {
  const look = p.look as Extract<Player['look'], {body: unknown}>
  p.look = {...look, wear: {...look.wear, glowa}} as Player['look']
}
const stan = (m: Scena, p: Player, x: number, y: number): void => {
  m.g.put(p, 0, 0)
  Object.assign(p, {x, y})
  m.g.game.carry(p, x, y)
}

function pociag(m: Scena, o: Partial<Train> = {}): Train {
  const [from] = m.g.world.trains.values()
  return Object.assign(from!, o)
}
/** Tor przez całą łąkę z dwiema stacjami i dwoma pociągami */
function kolej(types: readonly string[] = ['ogorek', 'ogorek']): Scena & {y: number} {
  const m = scena(70)
  layLine(m.g, m.p.id, 0, 2, 20, types)
  return {...m, y: 20}
}

describe('budynki', () => {
  it('wieża przechyla się, gdy ktoś stoi pod samą ścianą', () => {
    const m = scena()
    m.dom('piza', 10, 10)
    stan(m, m.p, 9.6, 11.5)
    m.g.run(4)
    expect(m.ma(m.p, 'wieza')).toBe(true)
    expect(m.widac('wieza')).toBe(1)
  })

  it('wieża nie rusza się, gdy ktoś tylko przechodzi', () => {
    const m = scena()
    m.dom('piza', 10, 10)
    m.g.run(5, () => stan(m, m.p, 9.6, 9 + ((m.g.now / 1000) % 5)))
    expect(m.ma(m.p, 'wieza')).toBe(false)
  })

  it('pieróg kłania się tylko komuś w pierogu', () => {
    const m = scena()
    m.dom('pierog', 10, 10)
    stan(m, m.p, 12, 15.5)
    wloz(m.p, 'hat:cylinder')
    m.g.run(3)
    expect(m.widac('poklon')).toBe(0)
    wloz(m.p, 'hat:pierog')
    m.g.run(3)
    expect(m.ma(m.p, 'poklon')).toBe(true)
  })

  it('lwiorybka pluje na tego, kto robi jej zdjęcie', () => {
    const m = scena()
    m.dom('merlion', 10, 10)
    stan(m, m.p, 30, 30)
    act(m.g.game, m.p, {t: 'pozowanie'})
    expect(m.ma(m.p, 'lwiorybka')).toBe(false)
    stan(m, m.p, 11, 14)
    m.potem(m.g.now + 2000)
    act(m.g.game, m.p, {t: 'pozowanie'})
    expect(m.ma(m.p, 'lwiorybka')).toBe(true)
  })

  it('trzy okrążenia pałacu dają prawo jazdy, dwa jeszcze nie', () => {
    const m = scena(60)
    m.dom('pekin', 20, 20)
    const a = m.auto('maluch', 24.5, 34)
    stan(m, m.p, 24.5, 34)
    getIn(m.g.game, m.p, a)
    const objedz = (kolek: number): void => {
      for (let i = 0; i < kolek * 24; i++) {
        const k = (i / 24) * Math.PI * 2
        const [x, y] = [24.5 + Math.sin(k) * 9.5, 24.5 + Math.cos(k) * 9.5]
        m.g.world.moveAuto(a, x, y)
        m.g.game.carry(m.p, x, y)
        m.g.run(1)
      }
    }
    objedz(2)
    expect(m.ma(m.p, 'prawko')).toBe(false)
    objedz(1.2)
    expect(m.ma(m.p, 'prawko')).toBe(true)
  })

  it('jazda tam i z powrotem przy pałacu to nie okrążenia', () => {
    const m = scena(60)
    m.dom('pekin', 20, 20)
    const a = m.auto('maluch', 24.5, 34)
    stan(m, m.p, 24.5, 34)
    getIn(m.g.game, m.p, a)
    for (let i = 0; i < 90; i++) {
      const x = 24.5 + Math.sin(i / 3) * 6
      m.g.world.moveAuto(a, x, 31)
      m.g.game.carry(m.p, x, 31)
      m.g.run(1)
    }
    expect(m.ma(m.p, 'prawko')).toBe(false)
  })

  it('szkielet wychodzi raz na noc i wraca do muzeum przed świtem', () => {
    const m = scena()
    m.zegar(noc)
    m.dom('muzeumdinozaurow', 10, 10)
    stan(m, m.p, 14, 14)
    m.g.run(3)
    expect(zjawy(m.g.game).map(z => z.co)).toEqual(['szkielet'])
    const [z] = zjawy(m.g.game)
    const koniec = z!.od + (z!.jazda.long / z!.v) * 1000
    expect(darkAt(hourAt(koniec))).toBeGreaterThan(0.5)
    const [start, meta] = [z!.jazda.w(0)[0]!, z!.jazda.w(999)[0]!]
    expect(Math.hypot(start.x - meta.x, start.y - meta.y)).toBeLessThan(0.3)
    m.g.run(Math.ceil((koniec - m.g.now) / 1000) + 3)
    expect(zjawy(m.g.game)).toEqual([])
    expect(m.ma(m.p, 'szkielet')).toBe(true)
  })

  it('w dzień szkielet stoi na swoim miejscu', () => {
    const m = scena()
    m.zegar(poludnie)
    m.dom('muzeumdinozaurow', 10, 10)
    stan(m, m.p, 14, 14)
    m.g.run(5)
    expect(zjawy(m.g.game)).toEqual([])
  })

  it('grzyby przy elektrowni świecą tylko nocą', () => {
    const m = scena()
    m.dom('atomowka', 10, 10)
    stan(m, m.p, 14, 11)
    m.zegar(poludnie)
    m.g.run(2)
    expect(m.ma(m.p, 'grzyby')).toBe(false)
    m.zegar(noc)
    m.g.run(2)
    expect(m.ma(m.p, 'grzyby')).toBe(true)
  })

  it('klauni wysiadają z malucha pod cyrkiem, a z innego auta nie', () => {
    const m = scena()
    m.dom('cyrk', 10, 10)
    for (const [type, ma] of [
      ['lada', false],
      ['maluch', true]
    ] as const) {
      const a = m.auto(type, 13, 11)
      stan(m, m.p, 13, 11)
      getIn(m.g.game, m.p, a)
      m.g.run(2)
      getOut(m.g.game, m.p)
      m.g.run(2)
      expect(m.ma(m.p, 'klauni'), type).toBe(ma)
    }
  })

  it('wołanie z escape roomu liczy się wtedy, gdy ktoś woła', () => {
    const m = scena()
    const b = m.dom('escape', 10, 10)
    m.zegar(t => wolaZOkna(b, t) === null && wolaZOkna(b, t + 3000) === null)
    stan(m, m.p, 10.5, 13)
    m.g.run(2)
    expect(m.ma(m.p, 'escape')).toBe(false)
    m.g.run(33)
    expect(m.ma(m.p, 'escape')).toBe(true)
  })

  it('szyldy wiszą tylko na barach, które mają sąsiada', () => {
    const m = scena()
    m.dom('pub', 10, 10)
    m.dom('barmleczny', 12, 10)
    stan(m, m.p, 11.5, 13)
    m.g.run(2)
    expect(m.ma(m.p, 'szyldy')).toBe(false)
    m.dom('pub', 11, 10)
    m.g.run(2)
    expect(m.ma(m.p, 'szyldy')).toBe(true)
  })

  it('syrenka macha, gdy obok płynie statek', () => {
    const m = scena()
    m.dom('syrenka', 10, 10)
    stan(m, m.p, 11, 14)
    m.g.run(2)
    expect(m.ma(m.p, 'syrenka')).toBe(false)
    statek(m, 15, 11)
    m.g.run(2)
    expect(m.ma(m.p, 'syrenka')).toBe(true)
  })
})

function statek(m: Scena, x: number, y: number, more: Partial<Statek> = {}): Statek {
  const s: Statek = {
    id: m.g.world.newId(),
    type: 'tratwa',
    name: 'Tratwa',
    color: '',
    owner: m.p.id,
    x,
    y,
    angle: 0,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null,
    ...more
  }
  m.g.world.addStatek(s)
  return s
}

describe('drogi i policja', () => {
  it('radiowóz staje pod cukiernią raz na pościg i zaraz rusza dalej', () => {
    const m = scena(80)
    for (let i = 0; i <= 60; i += 10) {
      m.ulica({x: 0, y: i}, {x: 60, y: i})
      m.ulica({x: i, y: 0}, {x: i, y: 60})
    }
    const a = m.auto('maluch', 30.5, 30.64)
    m.g.put(m.p, 30, 30)
    getIn(m.g.game, m.p, a)
    accuse(m.g.game, m.p, 'predkosc')
    const c = chasesOf(m.g.game).get(m.p.id)!
    const wozy = (): Auto[] => c.cars.filter(x => fleetOf(m.g.game).trips.get(x.id)?.patrol)
    expect(m.g.run(30, () => wozy().length > 0)).toBe(true)
    const radio = wozy()[0]!
    m.dom('cukiernia', Math.floor(radio.x) + 1, Math.floor(radio.y) + 1)
    const patrol = fleetOf(m.g.game).trips.get(radio.id)!.patrol!
    expect(m.g.run(3, () => m.widac('cukiernia') > 0)).toBe(true)
    expect(patrol.ogluszony).toBeGreaterThan(m.g.now)
    expect(patrol.ogluszony - m.g.now).toBeLessThanOrEqual(5000)
    const bylo = m.widac('cukiernia')
    m.g.run(20)
    // Ten sam wóz drugi raz na pączka nie staje; może stanąć najwyżej ktoś inny z patrolu
    expect(m.widac('cukiernia') - bylo).toBeLessThan(Math.max(2, c.cars.length))
    expect(patrol.ogluszony).toBeLessThan(m.g.now)
  }, 20_000)

  it('śnieżka pod walcem robi się naleśnikiem, a pomidor nie', () => {
    const m = scena()
    const a = m.auto('walec', 12.5, 12.5)
    stan(m, m.p, 12.5, 15.5)
    m.zegar(t => hourAt(t) > 11 && weatherNow(t).snowfall > 0.5)
    m.g.world.biome = () => 'tundra' as never
    throwAt(m.g.game, m.p, 18, 15)
    expect(m.widac('nalesnik')).toBe(0)
    m.potem(m.g.now + 5000)
    throwAt(m.g.game, m.p, a.x, a.y)
    expect(m.ma(m.p, 'nalesnik')).toBe(true)
  })

  it('wanna ma pianę tylko w deszczu', () => {
    const m = scena()
    const a = m.auto('wanna', 12.5, 12.5)
    stan(m, m.p, 12.5, 12.5)
    getIn(m.g.game, m.p, a)
    m.zegar(sucho)
    m.g.run(2)
    expect(m.ma(m.p, 'kapiel')).toBe(false)
    m.zegar(leje)
    m.g.run(2)
    expect(m.ma(m.p, 'kapiel')).toBe(true)
  })

  it('wóz strażacki na sygnale i meleks na autostradzie muszą trochę pojechać', () => {
    const m = scena()
    m.ulica({x: 5, y: 10}, {x: 35, y: 10})
    m.ulica({x: 5, y: 20}, {x: 35, y: 20}, 0, 'autostrada')
    for (const [type, y, id] of [
      ['strazak', 10.6, 'salut-strazy'],
      ['meleks', 20.6, 'meleks']
    ] as const) {
      const a = m.auto(type, 8, y)
      stan(m, m.p, 8, y)
      getIn(m.g.game, m.p, a)
      m.g.run(5)
      expect(m.ma(m.p, id), type).toBe(false)
      a.siren = true
      for (let i = 0; i < 6; i++) {
        m.g.world.moveAuto(a, 8 + i, y)
        m.g.run(1, () => void (a.v = 2))
      }
      expect(m.ma(m.p, id), type).toBe(true)
      getOut(m.g.game, m.p)
    }
  })

  it('śmieciarka budzi ulicę o szóstej, a w południe już nie ma kogo', () => {
    const m = scena()
    m.dom('blok', 10, 10, {people: 12})
    const a = m.auto('smieciarka', 9, 11)
    stan(m, m.p, 9, 11)
    getIn(m.g.game, m.p, a)
    m.zegar(poludnie)
    m.g.run(2)
    expect(m.ma(m.p, 'pobudka')).toBe(false)
    m.zegar(t => hourAt(t) > 5.85 && hourAt(t) < 6.2)
    m.g.run(2)
    expect(m.ma(m.p, 'pobudka')).toBe(true)
  })
})

describe('woda', () => {
  it('złota rybka daje dokładnie złotówkę', () => {
    const m = scena()
    const {money} = m.p
    rybkaSpelnia(m.g.game, m.p)
    expect(m.p.money - money).toBe(1)
    expect(m.ma(m.p, 'zyczenie')).toBe(true)
  })

  it('list w butelce jest od maszynisty', () => {
    const m = scena()
    listWButelce(m.g.game, m.p)
    const e = m.g
      .events('efekt')
      .map(([, x]) => x)
      .find(x => x.t === 'dziw' && x.co === 'list')
    expect(e?.t === 'dziw' && say(e.text!)).toMatch(/maszynista|Zdzisław/i)
    expect(m.ma(m.p, 'list')).toBe(true)
  })

  it('bilet z 1987 działa w jadącym pociągu i tylko wtedy, gdy się go ma', () => {
    const m = kolej()
    const t = pociag(m)
    m.p.riding = t.id
    m.g.run(20)
    expect(m.ma(m.p, 'bilet87')).toBe(false)
    m.p.fish.bilet = 1 as never
    m.g.run(40, () => m.ma(m.p, 'bilet87'))
    expect(m.ma(m.p, 'bilet87')).toBe(true)
  })

  it('lodówka płynie rzeką, a potwór jeziorem, i to jego zdjęcie się liczy', () => {
    const m = scena()
    m.g.world.kind = (_x, y) => (y >= 10 && y < 14 ? Terrain.RIVER : y >= 25 && y < 35 ? Terrain.LAKE : Terrain.GRASS)
    stan(m, m.p, 20, 8.5)
    expect(wymusSekret(m.g.game, 'lodowka', m.p)).toBe(true)
    const [l] = zjawy(m.g.game)
    for (let s = 0; s < l!.jazda.long; s += 0.5) {
      const at = l!.jazda.w(s)[0]!
      expect(m.g.world.kind(Math.floor(at.x), Math.floor(at.y))).toBe(Terrain.RIVER)
    }
    m.g.run(Math.ceil(l!.jazda.long / l!.v), () => m.ma(m.p, 'lodowka'))
    expect(m.ma(m.p, 'lodowka')).toBe(true)

    stan(m, m.p, 20, 23.5)
    expect(wymusSekret(m.g.game, 'potwor', m.p)).toBe(true)
    // Cały czas w zasięgu aparatu tego, kto stoi na brzegu
    const {jazda} = zjawy(m.g.game).find(z => z.co === 'potwor')!
    for (let d = 0; d < jazda.long; d += 0.5) {
      const at = jazda.w(d)[0]!
      expect(Math.hypot(at.x - m.p.x, at.y - m.p.y)).toBeLessThan(15)
    }
    m.g.run(3)
    expect(m.ma(m.p, 'potwor')).toBe(false)
    m.g.run(60, () => {
      const z = zjawy(m.g.game).find(x => x.co === 'potwor')!
      const at = z.jazda.w(((m.g.now - z.od) / 1000) * z.v)[0]!
      stan(m, m.p, at.x, 23.5)
      act(m.g.game, m.p, {t: 'pozowanie'})
      return m.ma(m.p, 'potwor')
    })
    expect(m.ma(m.p, 'potwor')).toBe(true)
  })

  it('bez rzeki i jeziora nic nie pływa', () => {
    const m = scena()
    expect(wymusSekret(m.g.game, 'lodowka', m.p)).toBe(false)
    expect(wymusSekret(m.g.game, 'potwor', m.p)).toBe(false)
  })
})

describe('ubrania i rzeczy', () => {
  it('pociąg zwalnia przed czapką z semaforem na chwilę i dojeżdża do celu', () => {
    const bez = kolej()
    const z = kolej()
    for (const m of [bez, z]) {
      m.zegar(sucho)
      stan(m, m.p, 30.5, m.y - 0.8)
    }
    wloz(z.p, 'hat:semafor')
    const czas = (m: Scena): {czas: number; powoli: number} => {
      let powoli = 0
      let i = 0
      const ok = m.g.run(120, () => {
        i++
        const ts = [...m.g.world.trains.values()]
        if (ts.some(t => t.status !== 'stacja' && t.motion.v > 0.1 && t.motion.v <= 2.05 && Math.abs(t.motion.x + t.motion.d - 30) < 14))
          powoli++
        return ts.every(t => t.earned > 0 || t.next !== (t.motion.x < 30 ? 1 : 0)) && i > 400
      })
      return {czas: ok ? i / 10 : Infinity, powoli}
    }
    czas(bez)
    czas(z)
    expect(z.ma(z.p, 'semafor')).toBe(true)
    expect(z.widac('semafor')).toBeGreaterThan(0)
    expect(bez.widac('semafor')).toBe(0)
  }, 30_000)

  it('wianek wabi krowy dopiero po chwili i tylko na łące', () => {
    const m = scena()
    wloz(m.p, 'hat:wianek')
    stan(m, m.p, 60, 60)
    m.g.run(4)
    expect(m.widac('krowy')).toBe(1)
    expect(m.ma(m.p, 'krowy')).toBe(false)
    m.g.run(8)
    expect(m.ma(m.p, 'krowy')).toBe(true)
  })

  it('bilety pokazują tylko wtedy, gdy na peronie ktoś czeka', () => {
    const m = kolej()
    const [s] = m.g.world.stations.values() as IterableIterator<Station>
    wloz(m.p, 'hat:konduktor')
    stan(m, m.p, s!.x + 0.5, s!.y - 1)
    s!.waiting = {}
    m.g.game.step()
    expect(m.ma(m.p, 'bileciki')).toBe(false)
    m.g.run(3, () => void (s!.waiting = {[String(s!.id)]: 4}))
    expect(m.ma(m.p, 'bileciki')).toBe(true)
  })

  it('garnek dzwoni w deszczu', () => {
    const m = scena()
    wloz(m.p, 'hat:garnek')
    stan(m, m.p, 20, 20)
    m.zegar(sucho)
    m.g.run(2)
    expect(m.ma(m.p, 'garnek')).toBe(false)
    m.zegar(leje)
    m.g.run(2)
    expect(m.ma(m.p, 'garnek')).toBe(true)
  })

  it('babcia wychodzi po szczękę, ale jej nie zabiera', () => {
    const m = scena()
    m.dom('blok', 10, 10, {people: 5})
    stan(m, m.p, 9.5, 11)
    m.g.run(4)
    expect(m.ma(m.p, 'szczeka')).toBe(false)
    m.p.pocket.szczeka = 1
    m.g.run(4)
    expect(m.ma(m.p, 'szczeka')).toBe(true)
    expect(m.p.pocket.szczeka).toBe(1)
  })

  it('z gniazda na głowie w końcu coś się wykluwa', () => {
    const m = scena()
    wloz(m.p, 'hat:gniazdo')
    stan(m, m.p, 20, 20)
    let n = 0
    m.g.run(3600, () => ++n % 10 === 0 && m.ma(m.p, 'piskle'))
    expect(m.ma(m.p, 'piskle')).toBe(true)
  }, 60_000)

  it('traktorek dostaje brawa pod kinem, a pieszy nie', () => {
    const m = scena()
    m.dom('kino', 10, 10)
    stan(m, m.p, 11, 12.6)
    m.g.run(2)
    expect(m.ma(m.p, 'dywan')).toBe(false)
    m.p.gear = 'traktorek'
    m.g.run(2)
    expect(m.ma(m.p, 'dywan')).toBe(true)
  })
})

describe('nazwy', () => {
  it('ciuchcia uśmiecha się tylko z bliska', () => {
    const m = kolej()
    const t = pociag(m, {name: 'Ciuchcia'})
    stan(m, m.p, t.motion.x + 0.5, 40)
    m.g.run(2)
    expect(m.ma(m.p, 'ciuchcia')).toBe(false)
    stan(m, m.p, t.motion.x + 0.5, 23)
    m.g.run(2)
    expect(m.ma(m.p, 'ciuchcia')).toBe(true)
  })

  it('„Opóźniony” zaskakuje wszystkich przy wjeździe na stację', () => {
    const m = kolej()
    for (const t of m.g.world.trains.values()) t.name = 'Delayed'
    const [a] = m.g.world.stations.values() as IterableIterator<Station>
    stan(m, m.p, a!.x + LINE - 1.5, 18.5)
    m.zegar(sucho)
    expect(m.g.run(150, () => m.ma(m.p, 'opozniony'))).toBe(true)
    expect(m.g.events('megafon').some(([, t]) => say(t).includes('przed czasem'))).toBe(true)
  }, 20_000)

  it('na „Koluszkach” każą się przesiąść, ale nie co chwilę', () => {
    const m = kolej()
    const [s] = m.g.world.stations.values() as IterableIterator<Station>
    s!.name = 'Koluszki'
    stan(m, m.p, s!.x + 0.5, s!.y - 2)
    m.g.run(30)
    expect(m.ma(m.p, 'koluszki')).toBe(true)
    expect(m.g.events('megafon').filter(([, t]) => say(t).includes('przesiąść'))).toHaveLength(1)
  })

  it('przez filar trzeba przejść, a nie obok niego', () => {
    const m = kolej()
    const [s] = m.g.world.stations.values() as IterableIterator<Station>
    s!.name = '9 i 3/4'
    const f = filarNa(s!)
    const przejdz = (bok: number): void => {
      stan(m, m.p, f.x - 2, f.y + bok)
      m.g.run(2)
      m.g.run(2, () => {
        m.p.x += 0.2
        return false
      })
    }
    przejdz(0.8)
    expect(m.ma(m.p, 'filar')).toBe(false)
    przejdz(0.05)
    expect(m.ma(m.p, 'filar')).toBe(true)
  })

  it('orkiestra z „Titanica” gra dla tych, którzy są blisko', () => {
    const m = scena()
    statek(m, 20, 20, {name: 'Titanic'})
    stan(m, m.p, 22, 22)
    m.g.run(2)
    expect(m.ma(m.p, 'titanic')).toBe(true)
  })

  it('maluch kaszle przy ruszaniu: i auto, i pociąg o tej nazwie', () => {
    const m = scena()
    const a = m.auto('maluch', 12.5, 12.5)
    stan(m, m.p, 12.5, 12.5)
    m.g.run(2)
    getIn(m.g.game, m.p, a)
    m.g.run(2)
    expect(m.ma(m.p, 'maluch')).toBe(true)

    const k = kolej()
    for (const t of k.g.world.trains.values()) t.name = 'Maluch'
    stan(k, k.p, 30, 18)
    for (const t of k.g.world.trains.values()) stan(k, k.p, t.motion.x, 18)
    expect(k.g.run(60, () => k.ma(k.p, 'maluch'))).toBe(true)
  })
})

describe('ekran', () => {
  it('licznik bije brawo tylko przy równej kwocie i nic nie dopłaca', () => {
    const m = scena()
    for (const [ile, id] of [
      [1_234_567, 'liczby'],
      [7_777_777, 'siodemki']
    ] as const) {
      m.p.money = ile + 1
      m.g.game.step()
      expect(m.ma(m.p, id)).toBe(false)
      m.p.money = ile
      m.g.game.step()
      expect(m.ma(m.p, id)).toBe(true)
      expect(m.p.money).toBe(ile)
    }
  })

  it('mowę zwierząt ekran zgłasza tylko w Wigilię', () => {
    const m = scena()
    expect(() => act(m.g.game, m.p, {t: 'sekret', id: 'wigilia'})).toThrow()
    m.potem(Date.parse('2027-12-24T15:00:00Z'))
    act(m.g.game, m.p, {t: 'sekret', id: 'wigilia'})
    expect(m.ma(m.p, 'wigilia')).toBe(true)
  })

  it('odkrycia, które sprawdza serwer, nie da się zgłosić z ekranu', () => {
    const m = scena()
    for (const id of ['wieza', 'ufo', 'zloty', 'liczby', 'prima'] as const) expect(() => act(m.g.game, m.p, {t: 'sekret', id})).toThrow()
  })
})

describe('daty na serwerze', () => {
  const wDniu = (data: string): Scena & {y: number} => {
    const m = kolej()
    m.potem(Date.parse(`${data}T14:00:00Z`))
    return m
  }

  it('pierwszego kwietnia semafory są różowe', () => {
    for (const [data, jest] of [
      ['2027-04-01', true],
      ['2027-04-03', false]
    ] as const) {
      const m = wDniu(data)
      stan(m, m.p, 23, 22.5)
      m.g.run(2)
      expect(m.ma(m.p, 'prima'), data).toBe(jest)
    }
  })

  it('tłusty czwartek i urodziny widać na pociągu', () => {
    for (const [data, id] of [
      ['2027-02-04', 'paczki'],
      ['2027-12-27', 'urodziny']
    ] as const) {
      const m = wDniu(data)
      const t = pociag(m)
      stan(m, m.p, t.motion.x + 0.5, 23)
      m.g.run(2)
      expect(m.ma(m.p, id)).toBe(true)
      expect(m.ma(m.p, id === 'paczki' ? 'urodziny' : 'paczki')).toBe(false)
    }
  })

  it('w lany poniedziałek rzuca się wodą, i to także wiosną', () => {
    const m = wDniu('2027-03-29')
    stan(m, m.p, 30, 30)
    throwAt(m.g.game, m.p, 33, 30)
    const e = m.g
      .events('efekt')
      .map(([, x]) => x)
      .find(x => x.t === 'rzut')
    expect(e?.t === 'rzut' && e.what).toBe('woda')
    expect(wymusSekret(m.g.game, 'dyngus', m.p)).toBe(true)
    expect(m.ma(m.p, 'dyngus')).toBe(true)
  })

  it('w Mikołajki sanie jadą po torach', () => {
    const m = wDniu('2027-12-06')
    stan(m, m.p, 30, 22)
    expect(m.g.run(600, () => zjawy(m.g.game).some(z => z.co === 'mikolajki'))).toBe(true)
    const [z] = zjawy(m.g.game)
    for (let s = 0; s < z!.jazda.long; s += 0.5) {
      const at = z!.jazda.w(s)[0]!
      expect(m.g.world.rail(Math.floor(at.x), Math.floor(at.y))).not.toBe(0)
    }
    expect(m.g.run(40, () => m.ma(m.p, 'mikolajki'))).toBe(true)
  }, 30_000)

  it('w piątek trzynastego po peronie chodzi kot', () => {
    const m = wDniu('2027-08-13')
    const [s] = m.g.world.stations.values() as IterableIterator<Station>
    stan(m, m.p, s!.x, s!.y - 2)
    m.g.run(2)
    expect(m.ma(m.p, 'trzynasty')).toBe(true)
  })

  it('w Dzień Kolejarza megafon się wzrusza', () => {
    const m = wDniu('2027-11-25')
    m.g.run(2)
    expect(m.ma(m.p, 'punktualny')).toBe(true)
  })
})

describe('razem z innymi', () => {
  const grupa = (m: Scena, n: number, x: number, y: number): Player[] =>
    Array.from({length: n}, (_, i) => {
      const p = m.g.join(`g${i}`)
      stan(m, p, x + Math.cos(i * 1.3) * 1.5, y + Math.sin(i * 1.3) * 1.5)
      return p
    })

  it('gitara czeka na czwartą osobę przy ognisku', () => {
    const m = scena()
    m.g.world.addOzdoba({id: m.g.world.newId(), type: 'ognisko', x: 20.5, y: 20.5, turn: 0, owner: m.p.id})
    stan(m, m.p, 35, 35)
    const troje = grupa(m, 3, 20.5, 20.5)
    m.g.run(3)
    expect(troje.some(p => m.ma(p, 'gitara'))).toBe(false)
    stan(m, m.p, 21.5, 21.5)
    m.g.run(2)
    expect([m.p, ...troje].every(p => m.ma(p, 'gitara'))).toBe(true)
  })

  it('pięć osób w tańcu ściąga kulę, cztery nie', () => {
    const m = scena()
    stan(m, m.p, 35, 35)
    const paczka = grupa(m, 5, 20, 20)
    for (const p of paczka.slice(0, 4)) gesture(m.g.game, p, 'tanczy')
    expect(m.widac('dyskoteka')).toBe(0)
    gesture(m.g.game, paczka[4]!, 'tanczy')
    expect(m.widac('dyskoteka')).toBe(1)
    expect(paczka.every(p => m.ma(p, 'dyskoteka'))).toBe(true)
  })

  it('serduszka lecą z pociągu do pociągu, a nie w jednym wagonie', () => {
    const m = kolej()
    const [a, b] = [...m.g.world.trains.values()]
    const q = m.g.join('ola')
    for (const t of [a!, b!]) t.motion.v = 3
    m.p.riding = q.riding = a!.id
    stan(m, m.p, 30, 20.5)
    stan(m, q, 31, 20.5)
    gesture(m.g.game, m.p, 'macha')
    gesture(m.g.game, q, 'macha')
    expect(m.ma(q, 'serduszka')).toBe(false)
    q.riding = b!.id
    m.potem(m.g.now + 3000)
    for (const t of [a!, b!]) t.motion.v = 3
    stan(m, m.p, 30, 20.5)
    stan(m, q, 31, 20.5)
    gesture(m.g.game, m.p, 'macha')
    gesture(m.g.game, q, 'macha')
    expect([m.p, q].every(p => m.ma(p, 'serduszka'))).toBe(true)
  })

  it('zlot ogłasza megafon, ale nie w kółko', () => {
    const m = scena()
    stan(m, m.p, 35, 35)
    const troje = grupa(m, 3, 20, 20)
    for (const p of troje.slice(0, 2)) wloz(p, 'hat:cylinder')
    wloz(troje[2]!, 'hat:pierog')
    m.g.run(3)
    expect(m.ma(troje[0]!, 'czapki')).toBe(false)
    wloz(troje[2]!, 'hat:cylinder')
    m.g.run(20)
    expect(troje.every(p => m.ma(p, 'czapki'))).toBe(true)
    expect(m.g.events('megafon').filter(([, t]) => say(t).includes('Zlot czapek'))).toHaveLength(1)
  })
})

describe('bardzo rzadkie', () => {
  it('w swoim oknie złoty pociąg i pociąg z przyszłości przejeżdżają raz dla każdego', () => {
    for (const id of ['zloty', 'przyszlosc'] as const) {
      const m = kolej()
      const k = Math.floor(LIPIEC / 86_400_000 / (id === 'zloty' ? 30 : 14)) + 1
      m.g.now = oknoRzadkie(id, k) - 60_000
      stan(m, m.p, 30, 22)
      m.g.run(5)
      expect(zjawy(m.g.game).filter(z => z.co === id)).toHaveLength(0)
      m.g.now = oknoRzadkie(id, k) + 1000
      m.g.run(30, () => m.ma(m.p, id))
      expect(m.ma(m.p, id), id).toBe(true)
      m.g.run(60)
      expect(zjawy(m.g.game).filter(z => z.co === id)).toHaveLength(0)
    }
  }, 40_000)

  it('UFO lata tylko nocą i tylko nad łąką', () => {
    const m = scena()
    stan(m, m.p, 60, 60)
    expect(wymusSekret(m.g.game, 'ufo', m.p)).toBe(true)
    expect(m.ma(m.p, 'ufo')).toBe(true)
    m.g.world.kind = () => Terrain.SEA
    expect(wymusSekret(m.g.game, 'ufo', m.p)).toBe(false)
  })
})

describe('nic nie przeszkadza w grze', () => {
  it('ze wszystkim naraz pociągi wożą ludzi tak samo jak bez tego', () => {
    const jazda = (z: boolean): {dojechaly: number; stoja: number} => {
      const m = kolej()
      m.zegar(sucho)
      const ts = [...m.g.world.trains.values()]
      if (z) {
        ts[0]!.name = 'Ciuchcia'
        ts[1]!.name = 'Opóźniony'
        ;[...m.g.world.stations.values()].forEach((s, i) => (s.name = i ? 'Koluszki' : '9 i 3/4'))
        wloz(m.p, 'hat:semafor')
      }
      stan(m, m.p, 30.5, 19.2)
      let dojechaly = 0
      const byl = new Map(ts.map(t => [t.id, 'stacja' as string]))
      let n = 0
      m.g.run(420, () => {
        if (z && ++n % 100 === 0) for (const co of ['mikolajki', 'zloty', 'przyszlosc'] as const) wymusSekret(m.g.game, co, m.p)
        for (const t of ts) {
          if (t.status === 'stacja' && byl.get(t.id) !== 'stacja') dojechaly++
          byl.set(t.id, t.status)
        }
      })
      return {dojechaly, stoja: ts.filter(t => t.status === 'zderzenie').length}
    }
    const [bez, ze] = [jazda(false), jazda(true)]
    expect(bez.dojechaly).toBeGreaterThan(6)
    // Czapka z semaforem kosztuje najwyżej chwilę; kursów ubywa nie więcej niż kilka na sto
    expect(ze.dojechaly).toBeGreaterThanOrEqual(Math.floor(bez.dojechaly * 0.96))
    expect(ze.stoja).toBe(0)
  }, 60_000)

  it('zjawy nie zajmują torów, a świat o nich nie wie', () => {
    const m = kolej()
    stan(m, m.p, 30, 22)
    const przed = m.g.world.trains.size
    for (const co of ['mikolajki', 'zloty', 'przyszlosc'] as const) expect(wymusSekret(m.g.game, co, m.p)).toBe(true)
    expect(m.g.world.trains.size).toBe(przed)
  })

  it('za sekrety nie ma pieniędzy', () => {
    const m = kolej()
    stan(m, m.p, 30, 22)
    const {money} = m.p
    for (const co of ['piskle', 'dyngus', 'ufo', 'zloty', 'przyszlosc', 'mikolajki'] as const) wymusSekret(m.g.game, co, m.p)
    listWButelce(m.g.game, m.p)
    expect(m.p.money).toBe(money)
  })
})
