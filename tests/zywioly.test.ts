import {beforeAll, describe, expect, it} from 'vitest'
import {own, fleetOf} from '../src/server/sim/auta.ts'
import {bump} from '../src/server/sim/crossings.ts'
import {zapal} from '../src/server/sim/plonace.ts'
import {incomeOf, usualIncome} from '../src/server/sim/ziemia.ts'
import {mojeSzkody, oslona, stanOf, wybierz, wywolaj} from '../src/server/sim/zywioly.ts'
import {merge} from '../src/server/laczenie.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import {Store} from '../src/server/store.ts'
import type {Auto, Building, Obstacle, Player} from '../src/server/types.ts'
import {CAR_VARIANTS} from '../src/client/render/models/cars.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {buildingType, wartoscOf} from '../src/shared/catalog/buildings.ts'
import {OZDOBY} from '../src/shared/catalog/ozdoby.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {distance, type Point, tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {auraAt} from '../src/shared/skutki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {
  AUT_NA_PRZEJAZDACH,
  chroniPrzed,
  DROGA_TORNADA,
  fazaOgnia,
  gdzieTornado,
  koniecOgnia,
  najwyzejZl,
  NAJWYZEJ_CZESC,
  NAJWYZEJ_RZECZY,
  OCHRONA,
  OD_POZIOMU,
  OSTRZEZENIE_METEO_MS,
  OSTRZEZENIE_MS,
  pasuje,
  PRZERWA_H,
  SAMO_MS,
  teslunia,
  TESLUNIA_MS,
  WOLNO_PO_TORZE,
  ZYWIOL_IDS,
  ZYWIOLY,
  type ZywiolId,
  type ZywiolTeraz
} from '../src/shared/zywioly.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const H = 60 * 60_000

/** Gra z doświadczonym graczem i kawałkiem ziemi daleko od wszystkich początkujących */
function gra(store?: Store): {g: TestGame; p: Player; x: number; y: number} {
  const g = new TestGame(store)
  const p = g.join('ala')
  p.level = 20
  p.money = 1e6
  const home = g.world.towns.get(g.world.spawnTown!)!
  const [x, y] = [home.x + 120, home.y + 120]
  // Równa łąka bez wsi i złóż: testuje się żywioły, a nie generator
  g.world.kind = () => Terrain.GRASS
  return {g, p, x, y}
}

function dom(g: TestGame, owner: number, x: number, y: number, type = 'wiezowiec'): Building {
  const b: Building = {id: g.world.newId(), type, x, y, town: null, owner, stock: {}, staff: 1, people: 100}
  g.world.addBuilding(b)
  return b
}
function autko(g: TestGame, owner: number, x: number, y: number, type = 'maluch'): Auto {
  const a: Auto = {
    id: g.world.newId(),
    type,
    color: '#c33333',
    plate: 'WPI 1',
    owner,
    x,
    y,
    angle: 0,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  return a
}
const postaw = (g: TestGame, owner: number, type: string, x: number, y: number): void =>
  OZDOBY.has(type) ? g.world.addOzdoba({id: g.world.newId(), type, x, y, turn: 0, owner}) : void dom(g, owner, x, y, type)

/** Prawdziwy czas ostrzeżenia i zjawiska, aż po nim zostanie cisza */
const przeczekaj = (g: TestGame): void => void g.run(600, () => !stanOf(g.game).teraz)

/** To, w co trafia dany żywioł, ustawione wokół (x, y) */
function cel(g: TestGame, p: Player, co: ZywiolId, x: number, y: number): () => boolean {
  if (co === 'powodz' || co === 'lawina') {
    const obok = co === 'powodz' ? Terrain.RIVER : Terrain.MOUNTAIN
    g.world.kind = (_x, ty) => (ty === y + 2 ? obok : Terrain.GRASS)
    g.world.link('rail', x, y, 2)
    for (const tx of [x, x + 1]) g.world.setTrackOwner(tx, y, p.id)
    return () => stanOf(g.game).pola.length > 0
  }
  if (co === 'grad') {
    const a = autko(g, p.id, x + 0.5, y + 0.5)
    return () => a.szkoda !== undefined
  }
  const b = dom(g, p.id, x, y)
  return () => b.szkoda !== undefined
}

describe('kiedy przychodzi', () => {
  it('raz na kilkanaście godzin prawdziwego czasu, a nie częściej', () => {
    const {g, p, x, y} = gra()
    for (let i = 0; i < 4; i++) dom(g, p.id, x + i * 3, y)
    autko(g, p.id, x + 1.5, y + 3.5)
    g.run(0.2)
    const s = stanOf(g.game)
    const start = g.now
    const kiedy: number[] = []
    // Dwa tygodnie, skokami do chwili, w której coś miało się stać
    while (g.now < start + 14 * 24 * H) {
      expect(s.nastepny - g.now).toBeLessThanOrEqual(PRZERWA_H[1] * H)
      g.now = s.nastepny - 1000
      g.run(1.1)
      // Gdy pogoda do niczego nie pasuje, próbuje za minutę
      if (!s.teraz) continue
      kiedy.push(s.teraz.od)
      przeczekaj(g)
      for (const one of mojeSzkody(g.game, p.id)) g.do(p, {t: 'napraw-szkode', co: one.co, id: one.id})
    }
    expect(kiedy.length).toBeGreaterThan(10)
    expect(kiedy.length).toBeLessThan(30)
    for (let i = 1; i < kiedy.length; i++) expect(kiedy[i]! - kiedy[i - 1]!).toBeGreaterThanOrEqual(PRZERWA_H[0] * H)
    expect(kiedy[0]! - start).toBeGreaterThanOrEqual(PRZERWA_H[0] * H - 1000)
  })

  it('pasuje do pory roku, krainy i pogody', () => {
    const doba = Array.from({length: 2000}, (_, i) => auraAt('laki', 1_800_000_000_000 + i * 61_000))
    for (const a of doba) {
      if (pasuje('lawina', a)) expect(a.year.snow).toBeGreaterThan(0.6)
      if (pasuje('piorun', a)) expect(a.weather.storm).toBeGreaterThan(0.5)
      if (pasuje('grad', a)) expect(a.temp).toBeGreaterThan(8)
      if (pasuje('tornado', a) || pasuje('pozar', a)) expect(a.year.snow).toBeLessThanOrEqual(0.3)
    }
    for (const co of ZYWIOL_IDS)
      expect(
        doba.some(a => pasuje(co, a)),
        co
      ).toBe(true)
    expect(Array.from({length: 2000}, (_, i) => auraAt('pustynia', i * 61_000)).some(a => pasuje('lawina', a))).toBe(false)
  })

  it('megafon ostrzega dwie minuty wcześniej, a ze stacją meteo pięć', () => {
    for (const meteo of [false, true]) {
      const {g, p, x, y} = gra()
      for (let i = 0; i < 6; i++) dom(g, p.id, x + i * 2, y)
      if (meteo) dom(g, p.id, x + 20, y, 'stacjameteo')
      g.run(0.2)
      const s = stanOf(g.game)
      for (let i = 0; i < 600 && !s.teraz; i++) {
        g.now = s.nastepny
        g.run(1)
      }
      expect(s.teraz!.start - s.teraz!.od).toBe(meteo ? OSTRZEZENIE_METEO_MS : OSTRZEZENIE_MS)
      const slowa = g.events('megafon').map(([, text]) => say(text))
      expect(slowa.at(-1)).toContain(s.teraz!.miejsce)
      expect(slowa.at(-1)).toContain(meteo ? '5 minut' : '2 minuty')
      g.run(60)
      expect(mojeSzkody(g.game, p.id)).toEqual([])
    }
  })

  it('żadna czynność z sieci go nie wywoła', () => {
    const {g, p} = gra()
    for (const t of ['zywiol', 'wywolaj', 'tornado', 'cios'])
      expect(g.game.act(p.id, {t, co: 'tornado', x: 1, y: 1} as never).ok).toBe(false)
    expect(stanOf(g.game).teraz).toBeNull()
  })
})

describe('kogo omija', () => {
  it('początkujących, nieobecnych i wieś, w której się zaczyna', () => {
    const {g, p, x, y} = gra()
    const mlody = g.join('olek')
    mlody.level = OD_POZIOMU - 1
    const nieobecny = g.join('ola')
    nieobecny.level = 40
    g.game.leave(nieobecny.id)
    const home = g.world.towns.get(g.world.spawnTown!)!
    const [moj, jego, jej, wies] = [
      dom(g, p.id, x, y),
      dom(g, mlody.id, x + 2, y),
      dom(g, nieobecny.id, x, y + 2),
      dom(g, p.id, home.x + 15, home.y + 15)
    ]
    wywolaj(g.game, 'tornado', x + 1, y + 1)
    przeczekaj(g)
    expect(moj.szkoda?.przez).toBe('tornado')
    expect(jego.szkoda).toBeUndefined()
    expect(jej.szkoda).toBeUndefined()
    wywolaj(g.game, 'pozar', wies.x + 0.5, wies.y + 0.5)
    przeczekaj(g)
    expect(wies.szkoda).toBeUndefined()
  })

  it('a gdy nie ma kogo ruszyć, nie dzieje się nic', () => {
    const {g, p, x, y} = gra()
    dom(g, p.id, x, y)
    p.level = OD_POZIOMU - 1
    for (let i = 0; i < 200; i++) expect(wybierz(g.game)).toBeNull()
  })
})

describe('ochrona', () => {
  it.each(ZYWIOL_IDS)('%s: bez ochrony psuje, a z ochroną w zasięgu nie', co => {
    for (const tarcza of [null, ...chroniPrzed(co)]) {
      const {g, p, x, y} = gra()
      const sasiad = g.join('sasiadka')
      sasiad.level = 20
      const zepsute = cel(g, p, co, x, y)
      // Stoi u sąsiadki, a chroni też tutaj
      if (tarcza) {
        const r = OCHRONA[tarcza]!.r - 2
        postaw(g, sasiad.id, tarcza, x + r, y)
        expect(oslona(g.game, co, x + 0.5, y + 0.5)?.type).toBe(tarcza)
      }
      wywolaj(g.game, co, x + 0.5, y + 0.5)
      przeczekaj(g)
      expect(zepsute(), `${co}, ${tarcza ?? 'bez ochrony'}`).toBe(!tarcza)
    }
  })

  it('poza zasięgiem nie chroni, a ochrona postawiona po ostrzeżeniu już tak', () => {
    const daleko = gra()
    const zepsute = cel(daleko.g, daleko.p, 'pozar', daleko.x, daleko.y)
    postaw(daleko.g, daleko.p.id, 'hydrant', daleko.x + OCHRONA.hydrant!.r + 2, daleko.y)
    wywolaj(daleko.g.game, 'pozar', daleko.x + 0.5, daleko.y + 0.5)
    przeczekaj(daleko.g)
    expect(zepsute()).toBe(true)

    const {g, p, x, y} = gra()
    const spalone = cel(g, p, 'pozar', x, y)
    wywolaj(g.game, 'pozar', x + 0.5, y + 0.5, 60_000)
    g.run(40)
    postaw(g, p.id, 'hydrant', x + 3, y)
    przeczekaj(g)
    expect(spalone()).toBe(false)
    expect(g.events('efekt').some(([, e]) => e.t === 'cios' && e.tarcza?.type === 'hydrant')).toBe(true)
  })

  it('tornado trafia w cel, a wentylator spycha je poza swój zasięg', () => {
    for (let ziarno = 0; ziarno < 40; ziarno++) {
      const z: ZywiolTeraz = {
        id: 1,
        co: 'tornado',
        x: 100,
        y: 50,
        miejsce: '',
        od: 0,
        start: 0,
        koniec: 90_000,
        kat: ziarno * 0.7,
        ziarno,
        oslony: []
      }
      const droga = (one: ZywiolTeraz): Point[] => Array.from({length: 900}, (_, i) => gdzieTornado(one, i * 100))
      expect(Math.min(...droga(z).map(q => distance(q.x, q.y, 100, 50)))).toBeLessThan(0.2)
      const o = {id: 2, type: 'wentylator', x: 100 + (ziarno % 7) - 3, y: 50 + (ziarno % 5) - 2, r: OCHRONA.wentylator!.r}
      const obok = droga({...z, oslony: [o]})
      expect(Math.min(...obok.map(q => distance(q.x, q.y, o.x, o.y)))).toBeGreaterThan(o.r * 0.95)
      // Omija łukiem, a nie przeskakuje
      for (let i = 1; i < obok.length; i++) expect(distance(obok[i]!.x, obok[i]!.y, obok[i - 1]!.x, obok[i - 1]!.y)).toBeLessThan(0.5)
      expect(distance(obok[0]!.x, obok[0]!.y, 100, 50)).toBeGreaterThan(DROGA_TORNADA * 0.8)
    }
  })
})

describe('szkody i naprawa', () => {
  it('jedno zjawisko psuje jednemu graczowi najwyżej kilka rzeczy i za rozsądną kwotę', () => {
    for (const co of ['tornado', 'grad'] as const) {
      const {g, p, x, y} = gra()
      p.level = 10
      for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) dom(g, p.id, x + i * 2, y + k * 2)
      wywolaj(g.game, co, x + 0.5, y + 0.5)
      przeczekaj(g)
      const szkody = mojeSzkody(g.game, p.id)
      expect(szkody.length).toBeGreaterThan(0)
      expect(szkody.length).toBeLessThanOrEqual(NAJWYZEJ_RZECZY)
      expect(szkody.reduce((sum, s) => sum + s.koszt, 0)).toBeLessThanOrEqual(najwyzejZl(p.level))
    }
  })

  it('uszkodzony dom stoi i nie zarabia, a naprawa kosztuje najwyżej jedną piątą ceny', () => {
    const {g, p, x, y} = gra()
    const b = dom(g, p.id, x, y, 'blok')
    expect(usualIncome(g.game, b)).toBeGreaterThan(0)
    wywolaj(g.game, 'pozar', b.x + 1, b.y + 1)
    g.run(10)
    expect(incomeOf(g.game, b)).toBe(0)
    expect(g.world.buildings.has(b.id)).toBe(true)
    const koszt = b.szkoda!.koszt
    expect(koszt).toBeLessThanOrEqual(wartoscOf(buildingType('blok')) * NAJWYZEJ_CZESC)
    expect(g.events('dymek').some(([, d]) => d.szkody)).toBe(true)
    const obcy = g.join('olek')
    expect(g.refusal(obcy, {t: 'napraw-szkode', co: 'budynek', id: b.id})).toContain('nic nie trzeba')
    p.money = koszt - 1
    expect(g.refusal(p, {t: 'napraw-szkode', co: 'budynek', id: b.id})).toContain('Brakuje')
    p.money = koszt
    g.do(p, {t: 'napraw-szkode', co: 'budynek', id: b.id})
    expect(p.money).toBe(0)
    expect(b.szkoda).toBeUndefined()
    expect(usualIncome(g.game, b)).toBeGreaterThan(0)
    expect(mojeSzkody(g.game, p.id)).toEqual([])
  })

  it('wszystkie ceny napraw mieszczą się w jednej piątej', () => {
    for (const z of Object.values(ZYWIOLY)) expect(z.czesc).toBeLessThanOrEqual(NAJWYZEJ_CZESC)
  })

  it('jeden przycisk naprawia wszystko, a bez niego wszystko naprawia się samo', () => {
    const {g, p, x, y} = gra()
    const a = autko(g, p.id, x + 0.5, y + 3.5)
    const b = dom(g, p.id, x, y)
    wywolaj(g.game, 'grad', x + 0.5, y + 1.5)
    przeczekaj(g)
    expect(mojeSzkody(g.game, p.id)).toHaveLength(2)
    expect(g.refusal(p, {t: 'sprzedaj-auto', auto: a.id})).toContain('napraw')
    g.do(p, {t: 'napraw-wszystko'})
    expect(mojeSzkody(g.game, p.id)).toEqual([])

    wywolaj(g.game, 'grad', x + 0.5, y + 1.5)
    przeczekaj(g)
    const money = p.money
    g.now = a.szkoda!.do
    g.run(6)
    expect(a.szkoda).toBeUndefined()
    expect(b.szkoda).toBeDefined()
    g.now = b.szkoda!.do
    g.run(6)
    expect(b.szkoda).toBeUndefined()
    expect(p.money).toBeGreaterThanOrEqual(money)
  })

  it('tornado kładzie stojący skład, a dźwig sam stawia go z powrotem', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 20
    g.run(2)
    t.driver = null
    g.world.setSpawn(
      [...g.world.towns.values()].toSorted((a, b) => distance(b.x, b.y, line.a.x, line.a.y) - distance(a.x, a.y, line.a.x, line.a.y))[0]!
    )
    delete p.start
    const spot = g.game.trainSpot(t)
    wywolaj(g.game, 'tornado', spot.x, spot.y)
    expect(g.run(95, () => t.status === 'wykolejony')).toBe(true)
    expect(g.run(400, () => t.status !== 'wykolejony')).toBe(true)
    expect(t.garaz ?? t.motion).toBeTruthy()
  })

  it('pociąg przejeżdża po uszkodzonym torze powoli, ale przejeżdża', () => {
    const czas = (zepsuty: boolean): {s: number; wolno: number} => {
      const g = new TestGame()
      const p = g.join('ala')
      const line = firstLine(g, p)
      const t = buyFirst(g, p, line)
      const pole = line.path[Math.floor(line.path.length / 2)]!
      if (zepsuty) {
        stanOf(g.game).pola.push({id: tileKey(pole.x, pole.y), ...pole, co: 'tor', przez: 'powodz', do: g.now + SAMO_MS.tor})
        g.world.uszkodzTor(pole.x, pole.y, true)
      }
      t.stops = [line.a.id, line.b.id]
      t.next = 1
      t.driver = {kind: 'maszynista', name: 'Zdzisław'}
      t.throttle = 1
      let wolno = Infinity
      const start = g.now
      const dojechal = g.run(400, () => {
        const at = g.game.trainSpot(t)
        if (t.motion.v > 0 && distance(at.x, at.y, pole.x + 0.5, pole.y + 0.5) < 0.5) wolno = Math.min(wolno, t.motion.v)
        return t.next === 0
      })
      expect(dojechal).toBe(true)
      return {s: g.now - start, wolno}
    }
    const [dobry, zly] = [czas(false), czas(true)]
    expect(zly.s).toBeGreaterThan(dobry.s)
    expect(dobry.wolno).toBeGreaterThan(3)
    expect(zly.wolno).toBeLessThanOrEqual(vehicle('drezyna').speed * WOLNO_PO_TORZE + 0.01)
    expect(zly.wolno).toBeGreaterThan(0)
  })
})

describe('restart serwera', () => {
  it('zjawisko trwa dalej, a szkody zostają i nie liczą się drugi raz', () => {
    const store = new Store(':memory:')
    const {g, p, x, y} = gra(store)
    const domy = [0, 1, 2, 3, 4, 5].map(i => dom(g, p.id, x + i * 2, y))
    wywolaj(g.game, 'grad', x + 5, y + 0.5)
    g.run(40)
    const przed = mojeSzkody(g.game, p.id)
    expect(przed.length).toBeGreaterThan(0)
    const {teraz, nastepny} = stanOf(g.game)
    g.world.save()

    const drugi = new TestGame(store)
    drugi.now = g.now + 3000
    const q = drugi.join('ala')
    expect(stanOf(drugi.game).teraz).toEqual(teraz)
    expect(stanOf(drugi.game).nastepny).toBe(nastepny)
    expect(mojeSzkody(drugi.game, q.id)).toEqual(przed)
    // Kto wraca, słyszy, co się stało, i dostaje przycisk
    const wiesc = drugi.events('dymek').find(([, d]) => d.szkody)
    expect(say(wiesc![1].text)).toContain(String(przed.length))
    expect(drugi.game.meOf(q).szkody).toEqual(przed)
    przeczekaj(drugi)
    expect(mojeSzkody(drugi.game, q.id).length).toBeLessThanOrEqual(NAJWYZEJ_RZECZY)
    expect(stanOf(drugi.game).nastepny).toBeGreaterThanOrEqual(drugi.now + PRZERWA_H[0] * H - 1000)
    expect(domy.length).toBe(6)
  })

  it('uszkodzony tor dalej jest uszkodzony, a potem naprawia się sam', () => {
    const store = new Store(':memory:')
    const {g, p, x, y} = gra(store)
    cel(g, p, 'powodz', x, y)
    wywolaj(g.game, 'powodz', x + 0.5, y + 0.5)
    przeczekaj(g)
    const ile = stanOf(g.game).pola.length
    expect(ile).toBeGreaterThan(0)
    g.world.save()
    const drugi = new TestGame(store)
    drugi.now = g.now
    drugi.run(1)
    expect(drugi.world.tempoMostu('rail', x, y, 2)).toBe(WOLNO_PO_TORZE)
    drugi.now += SAMO_MS.tor
    drugi.run(6)
    expect(stanOf(drugi.game).pola).toEqual([])
    expect(drugi.world.tempoMostu('rail', x, y, 2)).toBe(1)
  })
})

describe('rachunek szkód należy do człowieka', () => {
  it('po połączeniu postaci liczy się dalej, a po usunięciu konta znika', () => {
    const {g, p} = gra()
    const druga = g.join('ola')
    Object.assign(druga, {level: 5, grane: 1200})
    const s = stanOf(g.game)
    s.rachunki = {[p.id]: {n: 1, zl: 100}, [druga.id]: {n: 2, zl: 50}}
    merge(g.game, p, druga, p)
    expect(stanOf(g.game).rachunki).toEqual({[p.id]: {n: 3, zl: 150}})
    eraseEverything(g.game, p)
    expect(stanOf(g.game).rachunki).toEqual({})
    expect(JSON.stringify(g.world.noted('zywioly', {}))).toContain('"rachunki":{}')
  })
})

describe('meteoryt', () => {
  it('robi krater i zostawia jeden kamień dla tego, kto przyjdzie pierwszy', () => {
    const {g, p, x, y} = gra()
    const drugi = g.join('olek')
    dom(g, p.id, x, y)
    wywolaj(g.game, 'meteoryt', x + 0.5, y + 0.5)
    przeczekaj(g)
    const [k] = stanOf(g.game).kratery
    expect(k!.kamien).toBe(true)
    expect(g.refusal(p, {t: 'kamien-z-nieba', id: k!.id})).toContain('bliżej')
    for (const kto of [p, drugi]) g.put(kto, Math.floor(k!.x), Math.floor(k!.y) + 1)
    g.do(p, {t: 'kamien-z-nieba', id: k!.id})
    expect(p.pocket.meteoryt).toBe(1)
    expect(g.refusal(drugi, {t: 'kamien-z-nieba', id: k!.id})).toContain('szybszy')
    g.now = stanOf(g.game).kratery[0]!.do
    g.run(6)
    expect(stanOf(g.game).kratery).toEqual([])
  })
})

describe('płonąca Teslunia', () => {
  let w: {g: TestGame; p: Player; x: number; y: number}
  beforeAll(() => {
    w = gra()
  })

  it('pali się dziesięć minut, przygasa, zapala się jeszcze raz i wraca okopcona', () => {
    const {g, p, x, y} = w
    g.put(p, x + 3, y)
    const a = autko(g, p.id, x + 3.5, y + 0.5, 'teslunia-3')
    zapal(g.game, a)
    expect(a.plonie).toBeDefined()
    expect(p.sekrety).toContain('teslunia')
    expect(g.refusal(p, {t: 'wsiadz-auto', auto: a.id})).toContain('palić')
    const fazy: string[] = []
    const start = g.now
    g.run(TESLUNIA_MS / 1000 + 5, () => {
      const faza = a.plonie ? fazaOgnia(a.plonie, g.now) : 'po wszystkim'
      if (fazy.at(-1) !== faza) fazy.push(faza)
      return !a.plonie
    })
    expect(fazy.filter(f => f !== 'koniec')).toEqual(['pali', 'dymi', 'pali', 'po wszystkim'])
    expect(g.now - start).toBeGreaterThan(TESLUNIA_MS - 1000)
    expect(a.szkoda?.przez).toBe('teslunia')
    expect(a.szkoda!.koszt).toBeLessThanOrEqual(autoType('teslunia-3').price! * NAJWYZEJ_CZESC)
    g.do(p, {t: 'napraw-szkode', co: 'auto', id: a.id})
    expect(a.szkoda).toBeUndefined()
  })

  it('straż, hydrant albo wóz strażacki w pobliżu skraca pożar', () => {
    for (const pomoc of ['remiza', 'hydrant', 'strazak']) {
      const {g, p, x, y} = gra()
      const a = autko(g, p.id, x + 3.5, y + 0.5, 'teslunia-y')
      zapal(g.game, a)
      g.run(10)
      if (pomoc === 'strazak') autko(g, p.id, x + 8.5, y + 0.5, pomoc)
      else postaw(g, p.id, pomoc, x + 6, y + 3)
      g.run(2)
      expect(a.plonie!.pomoc, pomoc).toBeDefined()
      expect(koniecOgnia(a.plonie!) - a.plonie!.od).toBeLessThan(TESLUNIA_MS / 2)
    }
  })

  it('zwykłe auto się nie pali', () => {
    const {g, p, x, y} = w
    const a = autko(g, p.id, x + 9.5, y + 0.5)
    zapal(g.game, a)
    expect(a.plonie).toBeUndefined()
  })

  it('auto mieszkańca z przejazdu pali się obok toru, a po wszystkim znika', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    const pole = line.path[5]!
    const wjedz = (variant: number): void => {
      const o: Obstacle = {x: pole.x, y: pole.y, kind: 'auto', variant, nerve: 1, until: g.now + 9999, by: null}
      bump(g.game, t, o)
    }
    wjedz(0)
    expect(stanOf(g.game).plonace).toHaveLength(0)
    wjedz([...Array(1000).keys()].find(teslunia)!)
    const [auto] = stanOf(g.game).plonace
    expect(g.world.rail(Math.floor(auto!.x), Math.floor(auto!.y))).toBe(0)
    expect(g.events('zywiol').at(-1)![1].plonace).toHaveLength(1)
    g.now += TESLUNIA_MS
    g.run(2)
    expect(stanOf(g.game).plonace).toHaveLength(0)
  })

  it('lista aut na prąd zgadza się z modelami aut na przejazdach', () => {
    expect(CAR_VARIANTS).toBe(AUT_NA_PRZEJAZDACH)
    expect([...Array(AUT_NA_PRZEJAZDACH).keys()].filter(teslunia)).toHaveLength(2)
  })
})
