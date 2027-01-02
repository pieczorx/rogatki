import {Scene, Sprite} from 'three'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {auta} from '../src/client/cechy/auta.ts'
import type {Cecha, Miejsce} from '../src/client/cechy/cecha.ts'
import {poKolei} from '../src/client/kolejnosc.ts'
import {ktoStoi, mojaKolej, wBaku} from '../src/client/ladowanie.ts'
import {autoModelMid} from '../src/client/render/auta/index.ts'
import {TABLICA} from '../src/client/render/auta/nadwozie.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import {Floats} from '../src/client/render/floats.ts'
import {Goscie} from '../src/client/render/ladowarki.ts'
import {CITY, EV, VILLAGE} from '../src/client/render/traffic.ts'
import {ui, wheel} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {fleetOf, own, parkingNear} from '../src/server/sim/auta.ts'
import {zajeta} from '../src/server/sim/ladowanie.ts'
import type {Auto, Building, Player} from '../src/server/types.ts'
import {AUTO_LIST, zielona} from '../src/shared/catalog/auta.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {CHUNK, chunkAt, type Point} from '../src/shared/geo.ts'
import {farFrom, HOSE} from '../src/shared/jazda.ts'
import {goscie, stanLadowania, type Wizyta} from '../src/shared/ladowanie.ts'
import {naLinii, rzut} from '../src/shared/pasy.ts'
import {Shape} from '../src/client/render/kit.ts'
import {TestGame} from './pomoc.ts'

// Ładowanie po stronie gracza: kto stoi przy ładowarce, co mówi ekran i jak podjeżdżają obcy

vi.mock('../src/client/render/labels.ts', async original => ({
  ...(await original<object>()),
  label: () => new Sprite(),
  setLabel: () => {},
  sizeLabel: () => {}
}))

// Moduł reklam pyta przeglądarkę o zgodę zaraz po wczytaniu
vi.mock('../src/client/ui/uklad.ts', () => ({uklad: {ciasno: false, dotyk: false, lezy: false}}))
vi.mock('../src/client/reklamy.ts', () => ({reklama: {trwa: false}, przerwa: () => {}}))

const MIN = 60_000
let g: TestGame
let p: Player
let gminne: Building[]

/** Przeglądarka widzi okolicę tak, jak opisuje ją serwer */
function pokaz(at: Point): void {
  world.reset(g.world.gen.seed)
  world.putTowns([...g.world.towns.values()].map(t => g.game.townInfo(t)))
  for (const dx of [-CHUNK, 0, CHUNK]) for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(at.x + dx, at.y + dy)))
  ui.me = g.game.welcome(p).me
  ui.clockShift = 0
}
/** Na pasie naprzeciw ładowarki, czyli tam, gdzie naprawdę staje się po prąd */
function naprzeciw(b: Building, d = 0): Point & {angle: number} {
  const srodek = {x: b.x + 0.5, y: b.y + 0.5}
  const pasy = [-1, 0, 1].flatMap(dx => [-1, 0, 1].flatMap(dy => g.world.mapa.ziemia(b.x + dx, b.y + dy)?.odcinki ?? []))
  const auto = pasy.filter(o => o.rodzaj === 'auto' && !o.skret && !o.krzyz)
  const bok = (o: (typeof auto)[number]): number => Math.abs(rzut(o.linia, srodek.x, srodek.y)!.bok)
  const pas = auto.toSorted((m, n) => bok(m) - bok(n))[0]!
  const {x, y, angle} = naLinii(pas.linia, rzut(pas.linia, srodek.x, srodek.y)!.s + d, {x: 0, y: 0, z: 0, angle: 0})
  return {x, y, angle}
}
function postaw(b: Building, o: {fuel?: number; type?: string; owner?: number; d?: number} = {}): Auto {
  const at = naprzeciw(b, o.d)
  const type = o.type ?? 'teslunia-3'
  const spot = parkingNear(g.game, at.x, at.y, type)!
  const a: Auto = {
    id: g.world.newId(),
    type,
    color: '#fff',
    plate: 'KR 0WA11',
    owner: o.owner ?? p.id,
    ...spot,
    ...at,
    v: 0,
    fuel: o.fuel ?? 0.2,
    driver: null,
    siren: false
  }
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  return a
}
/** Chwila, w której przy ładowarce nic się nie dzieje i przez pół godziny nic się nie zapowiada */
function cisza(b: Building): void {
  for (; ; g.now += MIN) if (Array.from({length: 60}, (_, k) => k / 2).every(k => !goscie(b.id, g.now + k * MIN, []).length)) break
  g.run(0.1)
}
/** Następny obcy przy tej ładowarce; `drugi` to ten, który przyjeżdża, gdy ktoś już stoi */
function wizyta(b: Building, drugi = false): Wizyta {
  for (let t = g.now + 2 * MIN; ; t += MIN / 2) {
    const w = goscie(b.id, t, []).find(one => one.przyjazd > g.now + MIN && one.od > one.przyjazd === drugi)
    if (w) return w
  }
}

beforeEach(() => {
  g = new TestGame()
  p = g.join('kierowca')
  p.money = 50_000
  p.level = 20
  const spawn = g.world.towns.get(g.world.spawnTown!)!
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) g.put(p, spawn.x + dx * 60, spawn.y + dy * 60)
  gminne = [...g.world.buildings.values()].filter(b => buildingType(b.type).fuel === 'prad')
  vi.spyOn(Date, 'now').mockImplementation(() => g.now)
  vi.stubGlobal('addEventListener', () => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  wheel.prad = wheel.pump = null
  ui.me = null
})

describe('co widać przy ładowarce', () => {
  it('ekran i serwer mówią to samo o tym, kto stoi, także po tym, jak zajmował ją gracz', () => {
    const b = gminne[0]!
    let zajete = 0
    let auto: Auto | null = null
    for (let minuta = 0; minuta < 900; minuta++) {
      g.now += MIN
      g.run(0.1)
      if (minuta === 300) cisza(b)
      if (minuta === 300) {
        auto = postaw(b)
        g.put(p, Math.floor(auto.x), Math.floor(auto.y))
        ;[p.x, p.y] = [auto.x, auto.y]
        g.do(p, {t: 'tankuj', stand: b.id, auto: auto.id})
      }
      if (minuta === 420) {
        ;[p.x, p.y] = [auto!.x, auto!.y]
        g.do(p, {t: 'tankuj', stand: b.id, auto: auto!.id})
        g.world.removeAuto(auto!)
      }
      if (minuta % 60 === 0 || minuta === 300 || minuta === 420) pokaz(b)
      const [serwer, ekran] = [zajeta(g.game, b), ktoStoi(world.buildings.get(b.id)!)]
      expect(ekran === null, `minuta ${minuta}`).toBe(serwer === null)
      expect(ekran?.auto?.info.id ?? null).toBe(serwer?.auto?.id ?? null)
      if (serwer && !serwer.auto) expect(ekran!.do).toBe(serwer.do)
      if (serwer) zajete++
    }
    expect(zajete).toBeGreaterThan(120)
  })

  it('procent na ekranie rośnie sam, bez wiadomości z serwera, i zgadza się z tym, co naprawdę jest w baterii', () => {
    const b = gminne[0]!
    cisza(b)
    const a = postaw(b)
    ;[p.x, p.y] = [a.x, a.y]
    g.game.carry(p, p.x, p.y)
    g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
    pokaz(b)
    const info = world.autos.get(a.id)!.info
    expect(wBaku(info)).toBeCloseTo(0.2, 2)
    for (let i = 0; i < 30; i++) {
      g.now += MIN / 2
      g.run(1)
    }
    expect(wBaku(info)).toBeGreaterThan(0.24)
    expect(wBaku(info)).toBeCloseTo(stanLadowania(a.fuel, a.lad!, g.now).fuel, 5)
  })
})

describe('podpowiedzi przy ładowarce', () => {
  let cecha: Cecha
  const przed = (a: Auto): string[] => {
    ;[p.x, p.y] = [a.x + 0.2, a.y]
    pokaz(a)
    cecha = auta({self: {x: p.x, y: p.y, z: 0}, view: {}} as unknown as Miejsce)
    return poKolei(cecha.offers!()).map(o => o.id.split(':')[0]!)
  }

  it('przy wolnej można podłączyć, a kartka wie, o którym aucie i ładowarce mówi', () => {
    const b = gminne[0]!
    cisza(b)
    const a = postaw(b)
    expect(przed(a)[0]).toBe('tankuj')
    expect(wheel.prad).toEqual({auto: a.id, stand: b.id})
    const kartka = wheel.prad
    cecha.offers!()
    expect(wheel.prad).toBe(kartka)
  })

  it('na kablu pierwsze jest wsiadanie, a odłączenie nigdy nie czeka pod odruchowym klawiszem', () => {
    const b = gminne[0]!
    cisza(b)
    const a = postaw(b)
    ;[p.x, p.y] = [a.x, a.y]
    g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
    const ids = przed(a)
    expect(ids).toContain('odlacz')
    expect(ids[0]).not.toBe('odlacz')
    // Pętla reklam patrzy na `pump`, więc wielogodzinne ładowanie nie jest dla niej przerwą na reklamę
    expect(wheel.pump).toBeNull()
  })

  it('przy zajętej jest kolejka, a kto w niej stoi, może z niej wyjść', () => {
    const b = gminne[0]!
    const w = wizyta(b)
    g.now = w.od + 20_000
    g.run(0.1)
    const a = postaw(b, {d: 0.9})
    const ids = przed(a)
    expect(ids).toContain('do-kolejki')
    expect(ids).not.toContain('tankuj')
    g.do(p, {t: 'kolejka', stand: b.id, auto: a.id, stan: true})
    expect(przed(a)).toContain('z-kolejki')
    expect(mojaKolej(world.buildings.get(b.id)!)).toBe(1)
  })

  it('cudzego elektryka nikt nie podłączy ani nie odłączy, a pełnemu kabel się nie przyda', () => {
    const b = gminne[0]!
    cisza(b)
    const cudzy = g.join('sąsiad')
    const a = postaw(b, {owner: cudzy.id})
    expect(przed(a).filter(id => ['tankuj', 'odlacz', 'do-kolejki'].includes(id))).toEqual([])
    expect(wheel.prad).toBeNull()
    g.world.removeAuto(a)
    expect(przed(postaw(b, {fuel: 1})).filter(id => ['tankuj', 'odlacz', 'do-kolejki'].includes(id))).toEqual([])
  })
})

describe('obcy przy ładowarkach', () => {
  const klatka = (b: Building): Frame =>
    ({dt: 0.05, now: 0, time: g.now, x: b.x, y: b.y, grow: 1, riding: null, stage: {high: true}}) as Frame

  /** Od podjazdu do odjazdu; czekanie w środku się przewija */
  function obejrzyj(b: Building, w: Wizyta): {stal: Point | null; najdalej: number; skok: number; scena: Scene} {
    const scena = new Scene()
    const obcy = new Goscie(scena, new Floats(scena))
    let stal: Point | null = null
    let last: Point | null = null
    let [najdalej, skok] = [0, 0]
    for (g.now = w.przyjazd - 7000; g.now < w.do + 6500; g.now += 50) {
      if (g.now > w.od + 4000 && g.now < w.do - 4000) {
        g.now = w.do - 4000
        last = null
      }
      obcy.update(klatka(b))
      const auto = obcy.lista[0]
      if (!auto) continue
      const at = {x: auto.px, y: auto.pz}
      if (last) skok = Math.max(skok, Math.hypot(at.x - last.x, at.y - last.y))
      last = at
      if (g.now > w.od && g.now < w.do) stal = at
      if (stal) najdalej = Math.max(najdalej, Math.hypot(at.x - stal.x, at.y - stal.y))
      expect(EV).toContain(auto.variant)
    }
    expect(obcy.lista).toHaveLength(0)
    return {stal, najdalej, skok, scena}
  }

  it('podjeżdżają ulicą bez skoków, stają tam, gdzie sięga kabel, i odjeżdżają, a po nich nic nie zostaje', () => {
    expect(gminne.length).toBeGreaterThan(5)
    for (const b of gminne.slice(0, 8)) {
      g.now += MIN
      pokaz(b)
      const {stal, najdalej, skok, scena} = obejrzyj(b, wizyta(b))
      expect(stal, `${b.type} ${b.x},${b.y}`).not.toBeNull()
      expect(farFrom(buildingType(b.type), b, stal!.x, stal!.y)).toBeLessThanOrEqual(HOSE)
      expect(skok).toBeLessThan(0.25)
      expect(najdalej).toBeGreaterThan(0.5)
      expect(scena.children).toHaveLength(0)
    }
  }, 30_000)

  it('nikt nie wjeżdża w auto gracza, które tam stoi', () => {
    for (const b of gminne.slice(0, 6)) {
      const a = postaw(b)
      g.now += MIN
      const w = wizyta(b)
      pokaz(b)
      const {stal} = obejrzyj(b, w)
      expect(Math.hypot(stal!.x - a.x, stal!.y - a.y), `${b.x},${b.y}`).toBeGreaterThan(0.45)
      g.world.removeAuto(a)
    }
  }, 30_000)

  it('kto przyjedzie jako drugi, ten staje za pierwszym', () => {
    const b = gminne[0]!
    const w = wizyta(b, true)
    pokaz(b)
    g.now = w.przyjazd + 1000
    const obcy = new Goscie(new Scene(), new Floats(new Scene()))
    obcy.update(klatka(b))
    expect(obcy.lista).toHaveLength(2)
    const [m, n] = obcy.lista
    expect(Math.hypot(m!.px - n!.px, m!.pz - n!.pz)).toBeGreaterThan(0.6)
  })

  it('przy ładowarce gracza nie ma nikogo', () => {
    const b = gminne[0]!
    const w = wizyta(b)
    b.owner = p.id
    pokaz(b)
    g.now = w.od + 5000
    const obcy = new Goscie(new Scene(), new Floats(new Scene()))
    obcy.update(klatka(b))
    expect(obcy.lista).toHaveLength(0)
    expect(ktoStoi(world.buildings.get(b.id)!)).toBeNull()
  })
})

describe('zielone tablice', () => {
  /** Ile razy w modelu jest ten kolor, bez względu na odcień ścianki */
  const ile = (id: string, hex: string): number => {
    const {color} = autoModelMid(id, '#777777')
    const wzor = new Shape().box(0, 0, 0, 1, 1, 1, hex).color.slice(0, 3)
    let n = 0
    for (let i = 0; i < color.length; i += 3) if (wzor.every((c, k) => Math.abs(c - color[i + k]!) < 0.02)) n++
    return n
  }

  it('ma je każde auto na prąd i na wodór, a benzynowe żadne', () => {
    // Widlak jeździ po magazynie, więc tablic nie ma wcale
    const auta = AUTO_LIST.filter(a => a.id !== 'widlak')
    expect(auta.filter(a => zielona(a.fuel)).length).toBeGreaterThan(10)
    expect(auta.filter(a => zielona(a.fuel) && !ile(a.id, TABLICA.zielona)).map(a => a.id)).toEqual([])
    expect(auta.filter(a => !zielona(a.fuel) && ile(a.id, TABLICA.zielona)).map(a => a.id)).toEqual([])
  })

  it('w ruchu z tła elektrykiem jest mniej więcej co kilkunaste auto', () => {
    for (const lista of [CITY, VILLAGE]) {
      const co = lista.length / lista.filter(v => (EV as readonly number[]).includes(v)).length
      expect(co).toBeGreaterThan(11)
      expect(co).toBeLessThan(18)
    }
  })
})
