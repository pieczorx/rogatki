import {describe, expect, it} from 'vitest'
import {DAY_MS, hourAt, YEAR_MS, yearAt} from '../src/shared/climate.ts'
import {weatherNow} from '../src/shared/events.ts'
import type {Effect} from '../src/shared/protocol.ts'
import {troubleAt} from '../src/shared/seasons.ts'
import ruch from '../src/shared/sekrety/ruch.ts'
import {losujAuto, pelnia, SPECJALNE, SPECJALNE_AUTA, specjalne, zegarStacji} from '../src/shared/sekrety/scenki.ts'
import swiat from '../src/shared/sekrety/swiat.ts'
import {SEKRET_IDS, type SekretId} from '../src/shared/sekrety/index.ts'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import {distance, type Point} from '../src/shared/geo.ts'
import {stationModel} from '../src/client/render/models/stations.ts'
import {bump, honk} from '../src/server/sim/crossings.ts'
import {relocate} from '../src/server/sim/trains.ts'
import {gest, rusza} from '../src/server/sim/sekrety/ludzie.ts'
import * as ludzie from '../src/server/sim/sekrety/ludzie.ts'
import {naPrzystanku, poZderzeniu} from '../src/server/sim/sekrety/pociagi.ts'
import * as pogoda from '../src/server/sim/sekrety/pogoda.ts'
import {wszystkiePlany} from '../src/server/sim/sekrety/rezyser.ts'
import {scenaOf, type Trwa, wystaw, zajetePrzezScenke} from '../src/server/sim/sekrety/scenki.ts'
import * as zwierzeta from '../src/server/sim/sekrety/zwierzeta.ts'
import type {Auto, Player, Station, Train} from '../src/server/types.ts'
import {LINE, layLine, TestGame} from './pomoc.ts'

/** Gracz przy linii z pociągami położonej wprost na mapie */
function linia(types: readonly string[] = ['drezyna', 'drezyna']): {
  g: TestGame
  p: Player
  a: Station
  b: Station
  t: Train[]
  x: number
  y: number
} {
  const g = new TestGame()
  const p = g.join('ala')
  const town = g.world.towns.get(g.world.spawnTown!)!
  const [x, y] = [town.x - 20, town.y + 14]
  layLine(g, p.id, town.id, x, y, types)
  const [a, b] = [...g.world.stations.values()].filter(s => s.y === y && s.owner === p.id) as [Station, Station]
  g.put(p, x + LINE / 2, y + 2)
  return {g, p, a, b, t: [...g.world.trains.values()].filter(q => q.owner === p.id && q.name === 'Pomiar'), x, y}
}
const scenki = (g: TestGame, co?: string): Trwa[] => [...scenaOf(g.game).lista.values()].filter(s => !co || s.co === co)
const wyslane = (g: TestGame, co: string): Extract<Effect, {t: 'scenka'}>['s'][] =>
  g
    .events('efekt')
    .map(e => e[1])
    .flatMap(e => (e.t === 'scenka' && e.s.co === co ? [e.s] : []))
const zna = (p: Player, id: SekretId): boolean => p.sekrety?.includes(id) ?? false
/** Przesuwa zegar, aż warunek się spełni, bez liczenia świata po drodze */
function poczekajNa(g: TestGame, warunek: (time: number) => boolean): void {
  for (let i = 0; i < 20_000; i++) {
    if (warunek(g.now)) {
      g.game.step()
      return
    }
    g.now += 5000
  }
  throw new Error('Taka chwila nie nadeszła')
}
const auto = (g: TestGame, p: Player, type: string, at: Point): Auto => {
  const a = {
    id: g.world.newId(),
    type,
    color: '#fff',
    plate: 'XX 1',
    owner: p.id,
    x: at.x,
    y: at.y,
    angle: 0,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  } as Auto
  g.world.addAuto(a)
  return a
}

describe('scenki', () => {
  it('numery obu połów dziennika się nie nakładają', () => {
    expect(Object.keys(ruch).filter(id => id in swiat)).toEqual([])
    expect(SEKRET_IDS.length).toBe(Object.keys(ruch).length + Object.keys(swiat).length)
    expect(Object.keys(ruch).length).toBe(42)
  })

  it('każdy w zasięgu dowiaduje się raz, a spóźniony też, i każdy odkrywa to samo', () => {
    const {g, p, a} = linia()
    a.waiting = {1: 5}
    g.put(p, a.x, a.y + 2)
    expect(ludzie.pytaOKoluszki(g.game, p)).not.toBeNull()
    g.run(3)
    expect(wyslane(g, 'do-koluszek')).toHaveLength(1)
    const olek = g.join('olek')
    g.put(olek, a.x + 2, a.y + 2)
    g.run(6)
    expect(wyslane(g, 'do-koluszek')).toHaveLength(2)
    expect(zna(p, 'do-koluszek')).toBe(true)
    expect(zna(olek, 'do-koluszek')).toBe(true)
    expect(wyslane(g, 'do-koluszek')[0]).not.toHaveProperty('komu')
  })

  it('reżyser po kilku minutach coś pokazuje, a potem daje odpocząć', () => {
    const {g, p, a} = linia()
    a.waiting = {1: 6}
    g.put(p, a.x, a.y + 2)
    g.run(60)
    const losowe = new Set<string>(wszystkiePlany().map(q => q.co))
    const ile = (): number =>
      new Set(g.events('efekt').flatMap(e => (e[1].t === 'scenka' && losowe.has(e[1].s.co) ? [e[1].s.nr] : []))).size
    expect(ile()).toBeLessThanOrEqual(1)
    g.run(11 * 60)
    expect(ile()).toBeGreaterThanOrEqual(1)
    expect(ile()).toBeLessThanOrEqual(6)
  })

  it('plany są tylko dla wpisów z dziennika', () => {
    for (const q of wszystkiePlany()) expect(ruch).toHaveProperty(q.co)
    expect(new Set(wszystkiePlany().map(q => q.co)).size).toBe(wszystkiePlany().length)
  })
})

describe('pociągi i auta', () => {
  it.each([
    ['cyberklocek', 'cyberklocek-caly'],
    ['maluch', 'maluch-sam'],
    ['tirowicz', 'deszcz-pierogow'],
    ['bananowoz', 'skorki-banana'],
    ['betoniarka', 'gruszka-pomnik']
  ] as const)('%s po zderzeniu', (type, co) => {
    const {g, p, t, x, y} = linia()
    g.put(p, x + 8, y + 2)
    const a = auto(g, p, type, {x: x + 6.5, y: y + 1.5})
    const {money} = p
    poZderzeniu(g.game, t[0]!, a)
    poZderzeniu(g.game, t[0]!, a)
    expect(scenki(g, co)).toHaveLength(1)
    g.run(4)
    expect(zna(p, co)).toBe(true)
    expect(p.money).toBe(money)
  })

  it('na przejeździe trafiają się auta z niespodzianką, a rachunek zostaje ten sam', () => {
    expect(specjalne(losujAuto(0))).toBe('cyberklocek')
    expect(specjalne(losujAuto(0.1099))).toBe('maluch')
    expect(losujAuto(0.9999)).toBeLessThan(SPECJALNE)
    const rachunek = (variant: number): number => {
      const {g, p, t, x, y} = linia()
      g.put(p, x + 8, y + 2)
      const przed = (p.money = 1000)
      bump(g.game, t[0]!, {x: x + 8, y, kind: 'auto', variant, nerve: 1, until: g.now + 1e5, by: null})
      if (variant >= SPECJALNE) expect(scenki(g)).toHaveLength(1)
      return przed - p.money
    }
    expect(rachunek(SPECJALNE + SPECJALNE_AUTA.indexOf('tirowicz'))).toBe(rachunek(3))
  })

  it('Delorian znika dopiero przy 88 km/h', () => {
    const {g, p, x, y} = linia()
    const a = auto(g, p, 'delorean', {x: x + 9, y: y + 3})
    a.driver = {kind: 'gracz', id: p.id}
    p.auto = a.id
    a.v = 8.2
    g.run(2)
    expect(scenki(g, 'delorian-88')).toHaveLength(0)
    a.v = 8.8
    g.run(2)
    expect(wyslane(g, 'delorian-88').length).toBeGreaterThan(0)
  })

  it('równy rytm podchwytują inni, a walenie w przycisk nie', () => {
    const {g, p, t} = linia()
    const spot = g.game.trainSpot(t[0]!)
    g.put(p, spot.x, spot.y + 2)
    for (let i = 0; i < 12; i++) {
      honk(g.game, t[0]!, p)
      g.run(0.4)
    }
    expect(scenki(g, 'rytm-trabienia')).toHaveLength(0)
    for (const przerwa of [1, 1.6, 0.9, 1.9, 1.2, 0.8]) {
      g.run(przerwa)
      honk(g.game, t[0]!, p)
    }
    expect(scenki(g, 'rytm-trabienia')).toHaveLength(0)
    g.run(3)
    for (let i = 0; i < 5; i++) {
      honk(g.game, t[0]!, p)
      g.run(1)
    }
    const przed = g.events('efekt').filter(e => e[1].t === 'trabi' && e[1].train === t[1]!.id).length
    g.run(8)
    expect(g.events('efekt').filter(e => e[1].t === 'trabi' && e[1].train === t[1]!.id).length).toBeGreaterThan(przed)
    expect(zna(p, 'rytm-trabienia')).toBe(true)
  })

  it('drezyna wyprzedza ekspres na sąsiednim torze', () => {
    const {g, p, t, x, y} = linia(['drezyna', 'ep07p'])
    const [d, e] = t as [Train, Train]
    // Oba jadą na wschód; ekspres stoi na mijance
    const dirs = Array(20).fill(2)
    relocate(g.game, e, {x: x + 21, y: y + 1, dirs: Array(8).fill(2), seg: 4, d: 0.5, v: 0, target: 0, acc: 1, brake: 3})
    e.status = 'czerwone'
    e.waitUntil = g.now + 1e6
    relocate(g.game, d, {x: x + 14, y, dirs, seg: 3, d: 0.5, v: 4, target: 4, acc: 1, brake: 3})
    d.status = 'jazda'
    d.driver = {kind: 'gracz', id: p.id}
    d.throttle = 1
    g.put(p, x + 26, y + 3)
    g.run(6, () => zna(p, 'drezyna-ekspres'))
    expect(zna(p, 'drezyna-ekspres')).toBe(true)
  })

  it('trzy równe kursy, a nierówne nie', () => {
    const {g, p, a, t} = linia()
    g.put(p, a.x, a.y + 2)
    const kurs = (...przerwy: number[]): void => {
      naPrzystanku(g.game, t[0]!, a)
      for (const ms of przerwy) {
        g.game.time += ms
        naPrzystanku(g.game, t[0]!, a)
      }
    }
    kurs(40_000, 42_000, 40_000)
    expect(scenki(g, 'trzy-co-do-sekundy')).toHaveLength(0)
    kurs(40_000, 40_600, 40_200)
    expect(scenki(g, 'trzy-co-do-sekundy')).toHaveLength(1)
  })

  it('miś wsiada po dziesięciu pustych kółkach i wysiada przy pierwszym pasażerze', () => {
    const {g, p, a, b, t} = linia()
    const d = t[0]!
    d.stops = [a.id, b.id]
    d.waitUntil = g.now + 1e6
    a.waiting = b.waiting = {}
    const spot = g.game.trainSpot(d)
    g.put(p, spot.x, spot.y + 2)
    // Dziewiąte kółko dolicza sam pociąg, który stoi przy peronie
    for (let i = 0; i < 8; i++) naPrzystanku(g.game, d, a)
    g.run(1)
    expect(scenki(g, 'mis-pasazer')).toHaveLength(0)
    naPrzystanku(g.game, d, a)
    g.run(3)
    expect(scenki(g, 'mis-pasazer').length).toBe(1)
    expect(zna(p, 'mis-pasazer')).toBe(true)
  })

  it('w deszczu przejazd bez zatrzymania ochlapuje peron, a w słońcu nie', () => {
    const {g, p, a, t, x, y} = linia()
    const d = t[1]!
    const przejedz = (): void => {
      a.waiting = {1: 9}
      relocate(g.game, d, {x: x - 0, y, dirs: Array(12).fill(2), seg: 0, d: 0, v: 5, target: 5, acc: 1, brake: 3})
      d.status = 'jazda'
      d.driver = {kind: 'gracz', id: p.id}
      d.throttle = 1
      g.put(p, a.x + 3, a.y + 2)
      g.run(1.2)
    }
    poczekajNa(g, time => weatherNow(time).rain < 0.01)
    przejedz()
    expect(scenki(g, 'ochlapani')).toHaveLength(0)
    poczekajNa(g, time => weatherNow(time).rain > 0.6)
    przejedz()
    expect(scenki(g, 'ochlapani')).toHaveLength(1)
    expect(Object.values(a.waiting).reduce((q, n) => q + n, 0)).toBeGreaterThan(0)
  })
})

describe('ludzie', () => {
  it('leżaki po pięciu minutach, grill po dziesięciu, a pociąg wszystko zwija', () => {
    const {g, p, a, t} = linia()
    for (const q of t) q.driver = null
    g.put(p, a.x, a.y + 2)
    const czekaj = (s: number): void => void g.run(s, () => void (a.waiting = {1: 6}))
    czekaj(4.5 * 60)
    expect(scenki(g, 'lezaki-na-peronie')).toHaveLength(0)
    czekaj(50)
    expect(scenki(g, 'lezaki-na-peronie')[0]?.etap).toBe(1)
    expect(zna(p, 'lezaki-na-peronie')).toBe(true)
    czekaj(5 * 60)
    expect(scenki(g, 'lezaki-na-peronie')[0]?.etap).toBe(2)
    ludzie.podjechal(g.game, t[0]!, a)
    czekaj(4)
    expect(scenki(g, 'lezaki-na-peronie')).toHaveLength(0)
  }, 60_000)

  it('fala dopiero przy trzydziestu osobach', () => {
    const {g, p, a} = linia()
    g.put(p, a.x, a.y + 2)
    g.run(3, () => void (a.waiting = {1: 29}))
    expect(scenki(g, 'fala-na-peronie')).toHaveLength(0)
    g.run(4, () => void (a.waiting = {1: 20, 2: 10}))
    expect(zna(p, 'fala-na-peronie')).toBe(true)
  })

  it('za każdym pociągiem ktoś biegnie, a raz na sto razy zdąży', () => {
    const {g, p, a, t} = linia()
    g.put(p, a.x, a.y + 2)
    let [gonil, zdazyl] = [0, 0]
    for (let i = 0; i < 3000; i++) {
      g.game.time += 30_000
      rusza(g.game, t[0]!, a)
      const s = scenki(g).at(-1)!
      if (s.co === 'goni-pociag') gonil++
      if (s.co === 'jednak-zdazyl') zdazyl++
      scenaOf(g.game).lista.clear()
    }
    expect(gonil + zdazyl).toBe(3000)
    expect(zdazyl).toBeGreaterThan(10)
    expect(zdazyl).toBeLessThan(65)
  })

  it('taniec na peronie porywa podróżnych, a na pustym polu nikogo', () => {
    const {g, p, a} = linia()
    a.waiting = {1: 5}
    gest(g.game, p, 'tanczy')
    expect(scenki(g, 'potancowka')).toHaveLength(0)
    g.put(p, a.x, a.y + 2)
    g.do(p, {t: 'gest', gesture: 'tanczy'})
    g.run(3)
    expect(zna(p, 'potancowka')).toBe(true)
  })

  it('gołąb po pięciu minutach bez ruchu, turyści po dziesięciu, a krok wszystko kończy', () => {
    const {g, p} = linia()
    g.run(4.8 * 60)
    expect(zna(p, 'golab-na-glowie')).toBe(false)
    g.run(30)
    expect(zna(p, 'golab-na-glowie')).toBe(true)
    expect(zna(p, 'zywy-pomnik')).toBe(false)
    g.run(5 * 60)
    expect(zna(p, 'zywy-pomnik')).toBe(true)
    g.put(p, Math.floor(p.x) + 1, Math.floor(p.y))
    g.run(5)
    expect(scenki(g).filter(s => s.ref === p.id)).toEqual([])
  }, 60_000)

  it('machanie to już ruch, więc gołąb zaczyna liczyć od nowa', () => {
    const {g, p} = linia()
    g.run(4 * 60)
    g.do(p, {t: 'gest', gesture: 'macha'})
    g.run(90)
    expect(zna(p, 'golab-na-glowie')).toBe(false)
  }, 60_000)

  it('maszynista odtrąbia na salut, ale tylko z bliska', () => {
    const {g, p, t} = linia()
    const spot = g.game.trainSpot(t[0]!)
    g.put(p, spot.x, spot.y + 20)
    g.do(p, {t: 'gest', gesture: 'salutuje'})
    g.run(2)
    expect(zna(p, 'salut')).toBe(false)
    g.put(p, spot.x, spot.y + 3)
    g.do(p, {t: 'gest', gesture: 'salutuje'})
    g.run(2)
    expect(zna(p, 'salut')).toBe(true)
    expect(g.events('efekt').some(e => e[1].t === 'trabi')).toBe(true)
  })

  it('gazeta tylko przy peronie albo ławce', () => {
    const {g, p, a} = linia()
    g.put(p, a.x + 12, a.y + 4)
    gest(g.game, p, 'spi')
    expect(scenki(g, 'gazeta-na-drzemke')).toHaveLength(0)
    g.put(p, a.x, a.y + 2)
    gest(g.game, p, 'spi')
    g.run(10)
    expect(zna(p, 'gazeta-na-drzemke')).toBe(true)
  })

  it('babcia wsiada do pociągu, który podjechał, i zatrzymuje go najwyżej na pięć sekund', () => {
    const {g, p, a, b, t} = linia()
    const d = t[0]!
    d.stops = [a.id, b.id]
    g.put(p, a.x, a.y + 2)
    expect(ludzie.babcia(g.game, p)).not.toBeNull()
    g.run(2)
    expect(zna(p, 'babcia-z-lodowka')).toBe(false)
    d.motion.v = 0
    ludzie.podjechal(g.game, d, a)
    expect(d.waitUntil - g.game.time).toBeLessThanOrEqual(5000)
    g.run(3)
    expect(zna(p, 'babcia-z-lodowka')).toBe(true)
  })

  it.each([
    ['czeka-na-tramwaj', ludzie.czekaNaTramwaj],
    ['pan-z-laptopem', ludzie.laptop],
    ['do-koluszek', ludzie.pytaOKoluszki]
  ] as const)('%s', (co, graj) => {
    const {g, p, a} = linia()
    a.waiting = {1: 5}
    g.put(p, a.x, a.y + 2)
    expect(graj(g.game, p)).not.toBeNull()
    // Na jednym peronie jedno dziwowisko naraz
    expect(ludzie.laptop(g.game, p)).toBeNull()
    g.run(7)
    expect(zna(p, co)).toBe(true)
  })
})

describe('zwierzęta', () => {
  it('krowa wsiada na jednej stacji, a wysiada na następnej', () => {
    const {g, p, a, b, t} = linia()
    const d = t[0]!
    d.stops = [a.id, b.id]
    d.motion.v = 0
    g.put(p, a.x, a.y + 2)
    expect(zwierzeta.krowa(g.game, p)).not.toBeNull()
    g.run(3)
    expect(zna(p, 'krowa-pasazerka')).toBe(false)
    d.motion.v = 0
    zwierzeta.zwierzetaNaPeronie(g.game, d, a)
    g.run(3)
    expect(zna(p, 'krowa-pasazerka')).toBe(true)
    zwierzeta.zwierzetaNaPeronie(g.game, d, a)
    expect(scenki(g, 'krowa-wysiada')).toHaveLength(0)
    zwierzeta.zwierzetaNaPeronie(g.game, d, b)
    expect(scenki(g, 'krowa-wysiada')[0]?.ref).toBe(b.id)
  })

  it('kaczki i jeż zamykają jedno pole ulicy na kilkanaście sekund', () => {
    for (const graj of [zwierzeta.kaczki, zwierzeta.jez]) {
      const g = new TestGame()
      const p = g.join('ala')
      const town = g.world.towns.get(g.world.spawnTown!)!
      g.put(p, town.x, town.y)
      let s: Trwa | null = null
      for (let i = 0; i < 40 && !s; i++) s = graj(g.game, p)
      expect(s, 'w miasteczku jest prosta ulica').not.toBeNull()
      const [key] = s!.pola!
      expect(zajetePrzezScenke(g.game, key!)).toBe(true)
      g.run(3)
      expect(p.sekrety).toHaveLength(1)
      g.run(11)
      expect(zajetePrzezScenke(g.game, key!)).toBe(false)
    }
  })

  const zZubrem = (): ReturnType<typeof linia> & {z: Trwa} => {
    const all = linia()
    const {g, p, t, x, y} = all
    for (const q of t) q.driver = null
    relocate(g.game, t[1]!, {x: x + 50, y, dirs: Array(5).fill(2), seg: 5, d: 0, v: 0, target: 0, acc: 1, brake: 3})
    g.put(p, x + 42, y + 2)
    let z: Trwa | null = null
    for (let i = 0; i < 60 && !z; i++) z = zwierzeta.zubr(g.game, p)
    expect(z).not.toBeNull()
    return {...all, z: z!}
  }

  it('żubr zatrzymuje pociąg najwyżej na kilkanaście sekund i nikt go nie potrąca', () => {
    const {g, p, t, z, x, y} = zZubrem()
    const d = t[0]!
    relocate(g.game, d, {x: x + 22, y, dirs: Array(30).fill(2), seg: 4, d: 0.5, v: 4, target: 4, acc: 1, brake: 3})
    d.driver = {kind: 'gracz', id: p.id}
    d.throttle = 1
    d.status = 'jazda'
    g.run(9)
    expect(d.motion.v).toBe(0)
    const dystans = z.x - g.game.trainSpot(d).x
    expect(dystans).toBeGreaterThan(0.3)
    expect(dystans).toBeLessThan(3)
    expect(d.status).not.toBe('zderzenie')
    expect(g.run(15, () => d.motion.v > 1)).toBe(true)
    // Kto nie zatańczył, ten widział tylko upartego żubra
    expect(zna(p, 'zubr-na-torach')).toBe(false)
  })

  it('żubr schodzi, gdy mu zatańczyć', () => {
    const {g, p, z} = zZubrem()
    g.put(p, Math.floor(z.x), Math.floor(z.y) + 2)
    gest(g.game, p, 'tanczy')
    g.run(3)
    expect(zna(p, 'zubr-na-torach')).toBe(true)
    g.run(4)
    expect(z.pola).toBeUndefined()
  })

  it('kot jeździ na dachu pociągu, który jest obok', () => {
    const {g, p, t} = linia()
    const spot = g.game.trainSpot(t[0]!)
    g.put(p, spot.x, spot.y + 3)
    for (const q of t) q.waitUntil = g.now + 1e6
    expect(zwierzeta.kot(g.game, p)?.ref).toBeDefined()
    g.run(5)
    expect(zna(p, 'kot-na-dachu')).toBe(true)
  })

  it('bocian, lis i dzik mają swoje miejsca', () => {
    const {g, p, a} = linia()
    const town = g.world.towns.get(g.world.spawnTown!)!
    g.put(p, a.x, a.y + 2)
    for (const q of g.world.trains.values()) q.stops = [a.id]
    expect(zwierzeta.dzik(g.game, p)).not.toBeNull()
    g.put(p, town.x, town.y)
    const szukaj = (graj: typeof zwierzeta.lis): Trwa | null => {
      for (let i = 0; i < 40; i++) {
        const s = graj(g.game, p)
        if (s) return s
      }
      return null
    }
    expect(szukaj(zwierzeta.bocian)).not.toBeNull()
    const l = szukaj(zwierzeta.lis)
    expect(l?.tor?.length).toBe(10)
    for (const [i, [x, y]] of l!.tor!.entries()) if (i) expect(distance(x, y, ...l!.tor![i - 1]!)).toBeLessThan(1.8)
  })

  it('bóbr ogląda tylko mosty z drewna', () => {
    for (const [type, ile] of [
      ['drewniany', 1],
      ['bruklin', 0]
    ] as const) {
      const {g, p, x, y} = linia()
      g.put(p, x + 10, y + 6)
      g.world.addBridge({id: g.world.newId(), type, owner: p.id, x: x + 10, y: y + 8, dir: 2, n: 2})
      let s: Trwa | null = null
      for (let i = 0; i < 5 && !s; i++) s = zwierzeta.bobr(g.game, p)
      expect(s ? 1 : 0, type).toBe(ile)
    }
  })

  it('kret wychodzi tylko tam, gdzie tor wchodzi w górę', () => {
    const {g, p} = linia()
    expect(zwierzeta.kret(g.game, p)).toBeNull()
  })
})

describe('pogoda i pora dnia', () => {
  it('warunki naprawdę się zdarzają, a każdy w ciągu kilku lat gry', () => {
    const g = new TestGame()
    const razy: Record<string, number> = {}
    for (let i = 0; i < 3 * 8 * 16 * 4; i++) {
      g.game.time = g.now + i * 15_000
      for (const [co, jest] of Object.entries({
        burza: pogoda.burza(g.game),
        tecza: pogoda.poDeszczu(g.game),
        upal: pogoda.upal(g.game),
        mgla: pogoda.mglisto(g.game),
        wilk: pogoda.wyje(g.game),
        wiatr: pogoda.wieje(g.game)
      }))
        if (jest) razy[co] = (razy[co] ?? 0) + 1
    }
    for (const co of ['burza', 'tecza', 'upal', 'mgla', 'wilk', 'wiatr']) expect(razy[co] ?? 0, co).toBeGreaterThan(3)
  })

  it('w semaforze miga tylko obraz, a sygnał zostaje prawdziwy', () => {
    const {g, p, t, x, y} = linia()
    for (const q of t) q.driver = null
    g.put(p, x + 20, y + 2)
    g.run(1)
    const przed = [...g.world.signals.values()].map(s => s.red)
    const s = pogoda.semafor(g.game, p)
    expect(g.world.signals.has(s!.ref!)).toBe(true)
    g.run(3)
    expect([...g.world.signals.values()].map(q => q.red)).toEqual(przed)
    expect(zna(p, 'semafor-dyskoteka')).toBe(true)
  })

  it('bałwan stoi do wiosny', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const town = g.world.towns.get(g.world.spawnTown!)!
    g.put(p, town.x + 5, town.y + 5)
    poczekajNa(g, time => yearAt(time).snow > 0.9)
    expect(pogoda.sniezno(g.game, p)).toBe(true)
    const s = pogoda.balwan(g.game, p)!
    expect(s).not.toBeNull()
    expect(s.do % YEAR_MS).toBeLessThan(DAY_MS)
    expect(s.do).toBeGreaterThan(g.now)
  })

  it('na końcu tęczy czeka jedna złotówka, i to tylko raz', () => {
    const {g, p} = linia()
    const t = pogoda.tecza(g.game, p)!
    expect(t).not.toBeNull()
    g.run(2)
    expect(zna(p, 'koniec-teczy')).toBe(false)
    const olek = g.join('olek')
    for (const q of [p, olek]) {
      g.put(q, Math.floor(t.x), Math.floor(t.y))
      g.run(3)
      expect(zna(q, 'koniec-teczy')).toBe(true)
    }
    expect(g.sent.filter(s => JSON.stringify(s.event).includes('Na końcu tęczy'))).toHaveLength(1)
    expect(t.etap).toBe(1)
  })

  it('jajko smaży się obok toru, a nie na nim', () => {
    const {g, p, x, y} = linia()
    poczekajNa(g, time => troubleAt(time) === 'upal')
    expect(pogoda.upal(g.game)).toBe(true)
    g.put(p, x + 12, y + 3)
    const s = pogoda.jajko(g.game, p)!
    expect(s).not.toBeNull()
    expect(s.pola).toBeUndefined()
    expect(Math.abs(s.y - y - 0.5)).toBeGreaterThan(0.4)
  })

  it('o 3:33 zegar idzie do tyłu, a pół godziny później znowu się zgadza', () => {
    expect(zegarStacji(3.5)).toBe(3.5)
    expect(zegarStacji(3.7)).toBeLessThan(3.55)
    expect(zegarStacji(3.7)).toBeGreaterThan(zegarStacji(3.75))
    expect(zegarStacji(4.0499)).toBeCloseTo(4.05, 2)
    const {g, p, a} = linia()
    a.type = 'rail-zegar'
    g.put(p, a.x, a.y + 2)
    poczekajNa(g, time => hourAt(time) > 3.56 && hourAt(time) < 3.7)
    g.run(1)
    expect(zna(p, 'trzecia-trzydziesci-trzy')).toBe(true)
  })

  it('lista zegarów zgadza się z modelami', () => {
    const maja = [...STOPS.values()].filter(s => s.layers[0] === 'rail' && stationModel(s.id, 0).dials.length).map(s => s.id)
    expect([...pogoda.MAJA_ZEGAR].filter(id => id.startsWith('rail')).sort()).toEqual(maja.sort())
  })

  it('wilk czeka z dala, a york jest dopiero z bliska', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const town = g.world.towns.get(g.world.spawnTown!)!
    g.put(p, town.x + 14, town.y + 14)
    let s: Trwa | null = null
    for (let i = 0; i < 20 && !s; i++) s = pogoda.wilk(g.game, p)
    expect(s).not.toBeNull()
    g.run(2)
    expect(zna(p, 'wilk-czy-york')).toBe(false)
    g.put(p, Math.floor(s!.x) + 2, Math.floor(s!.y))
    g.run(2)
    expect(zna(p, 'wilk-czy-york')).toBe(true)
    expect([0, 1, 2, 3].filter(d => pelnia(d * DAY_MS + 1))).toHaveLength(1)
  })

  it('parasol ląduje na lądzie', () => {
    const {g, p, x, y} = linia()
    g.put(p, x + 12, y + 5)
    let s: Trwa | null = null
    for (let i = 0; i < 20 && !s; i++) s = pogoda.parasol(g.game, p)
    const [ladowanie] = [s!.tor!.at(-1)!]
    expect(g.game.canStand(...ladowanie)).toBe(true)
    g.run(7)
    expect(zna(p, 'odlot-z-parasolem')).toBe(true)
  })
})

describe('blisko znaczy blisko', () => {
  /** Kawałek mapy ma kilkanaście pól, więc dwie osoby na jednym kawałku mogą stać daleko od siebie */
  const naKawalku = (g: TestGame, p: Player): Point => {
    g.put(p, 1601, 1601)
    return {x: 1611.5, y: 1611.5}
  }

  it('złotówkę z garnka dostaje ten, kto do niego dojdzie, i tylko jedną', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const garnek = naKawalku(g, p)
    wystaw(g.game, {co: 'koniec-teczy', ...garnek, do: g.now + 200_000, widac: {po: 0, zasieg: 2.4}})
    const {money} = p
    g.run(5)
    expect(p.money).toBe(money)
    expect(scenki(g, 'koniec-teczy')[0]!.etap).toBeUndefined()
    g.put(p, garnek.x, garnek.y)
    // Za odkryty po drodze kawałek mapy też się płaci
    const naMiejscu = p.money
    g.run(5)
    expect(p.money).toBe(naMiejscu + 1)
    expect(zna(p, 'koniec-teczy')).toBe(true)
  })

  it('wilk okazuje się yorkiem dopiero z bliska', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const wilk = naKawalku(g, p)
    wystaw(g.game, {co: 'wilk-czy-york', ...wilk, do: g.now + 200_000, widac: null})
    g.run(5)
    expect(scenki(g, 'wilk-czy-york')[0]!.etap).toBeUndefined()
    g.put(p, wilk.x, wilk.y)
    g.run(3)
    expect(scenki(g, 'wilk-czy-york')[0]!.etap).toBe(1)
  })
})
