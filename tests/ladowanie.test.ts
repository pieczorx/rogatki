import {describe, expect, it} from 'vitest'
import {demolish} from '../src/server/do/budynki.ts'
import {merge} from '../src/server/laczenie.ts'
import {fleetOf, own, parkingNear} from '../src/server/sim/auta.ts'
import {ladowarkaInfo, zajeta} from '../src/server/sim/ladowanie.ts'
import {przestaw} from '../src/server/sim/tramwaje.ts'
import {nearestRoad} from '../src/server/sim/trasa.ts'
import {Store} from '../src/server/store.ts'
import type {Auto, Building, Player} from '../src/server/types.ts'
import {AUTO_LIST, autoType} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {drogaPod} from '../src/shared/drogi.ts'
import {distance, type Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {farFrom, fillCost, footing, FUELS, HOSE, PICK_MS} from '../src/shared/jazda.ts'
import {
  czasDo,
  doLimitu,
  goscie,
  GOSCIE,
  KOLEJ_MS,
  LADOWARKI,
  type Ladowarka,
  ladowarka,
  naleznosc,
  poLadowaniu,
  type Przerwa,
  stanLadowania,
  trwa,
  W_KOLEJCE,
  widoczni,
  wizyty
} from '../src/shared/ladowanie.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {naLinii, rzut} from '../src/shared/pasy.ts'
import {raise, TestGame} from './pomoc.ts'

const MIN = 60_000
const EV = 'teslunia-3'
const typy = Object.keys(LADOWARKI) as (keyof typeof LADOWARKI)[]

interface Setup {
  g: TestGame
  p: Player
  road: Point
}

function start(store = new Store(':memory:')): Setup {
  const g = new TestGame(store)
  const p = g.join('kierowca')
  p.money = 50_000
  p.level = 20
  const road = nearestRoad(g.world, g.world.towns.get(g.world.spawnTown!)!, 12)!
  g.put(p, road.x, road.y)
  return {g, p, road}
}

function put(g: TestGame, owner: number, at: Point, fuel = 0.1, type = EV): Auto {
  const spot = parkingNear(g.game, at.x, at.y, type)!
  const a: Auto = {id: g.world.newId(), type, color: '#fff', plate: 'KR OWA 11', owner, ...spot, v: 0, fuel, driver: null, siren: false}
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  return a
}

/** Ładowarka na najbliższym wolnym polu, do której sięga kabel z auta */
function build(g: TestGame, type: string, a: Point, owner: number | null, margin?: number): Building {
  const pola: Point[] = []
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) pola.push({x: Math.floor(a.x) + dx, y: Math.floor(a.y) + dy})
  pola.sort((q, r) => distance(q.x + 0.5, q.y + 0.5, a.x, a.y) - distance(r.x + 0.5, r.y + 0.5, a.x, a.y))
  for (const {x, y} of pola) {
    if (g.world.road(x, y) || g.world.blocked(x, y) || footing(g.world, x, y) !== 'jedzie') continue
    if (Math.floor(a.x) === x && Math.floor(a.y) === y) continue
    if (farFrom(buildingType(type), {x, y}, a.x, a.y) > HOSE) continue
    const b: Building = {id: g.world.newId(), type, x, y, town: null, owner, stock: {}, staff: 0, ...(margin !== undefined && {margin})}
    g.world.addBuilding(b)
    return b
  }
  throw new Error('Nie ma gdzie postawić ładowarki')
}

const seat = (g: TestGame, p: Player, a: Auto): void => {
  g.put(p, Math.floor(a.x), Math.floor(a.y))
  ;[p.x, p.y] = [a.x, a.y]
  g.do(p, {t: 'wsiadz-auto', auto: a.id})
}

/** Mija tyle minut na zegarze, a gra liczy się raz na pół minuty */
function mija(g: TestGame, minuty: number): void {
  const koniec = g.now + minuty * MIN
  while (g.now < koniec) {
    g.now = Math.min(koniec, g.now + 30_000)
    do g.game.step()
    while (g.game.tick % 10)
  }
}

/** Auto pod ładowarką, już podłączone, a gracz stoi obok */
function podlaczone(
  type: string,
  o: {fuel?: number; owner?: number | null | 'ja'; margin?: number; store?: Store} = {}
): Setup & {a: Auto; b: Building} {
  const s = start(o.store)
  const a = put(s.g, s.p.id, s.road, o.fuel ?? 0.1)
  const owner = o.owner === 'ja' ? s.p.id : (o.owner ?? null)
  const b = build(s.g, type, a, owner, o.margin)
  bezObcych(s.g, b)
  seat(s.g, s.p, a)
  s.g.do(s.p, {t: 'tankuj', stand: b.id})
  s.g.do(s.p, {t: 'wysiadz-auto'})
  return {...s, a, b}
}

/** Przesuwa zegar do chwili, w której przy gminnej ładowarce nikogo nie ma i nikt się nie zapowiada */
function bezObcych(g: TestGame, b: Building, spokoj = 10): void {
  if (b.owner !== null) return
  for (let i = 0; i < 2000; i++, g.now += MIN) {
    let wolne = true
    for (let k = 0; k <= spokoj && wolne; k++) wolne = !goscie(b.id, g.now + k * MIN, []).length
    if (wolne) break
  }
  g.run(0.1)
}
/** Do chwili, w której obcy właśnie się ładuje i zostało mu trochę czasu */
function obcyStoi(g: TestGame, b: Building): void {
  for (let i = 0; i < 20_000; i++, g.now += MIN / 2) {
    const w = goscie(b.id, g.now, [])
    if (w.length === 1 && w[0]!.do - g.now > 2 * MIN && goscie(b.id, w[0]!.do + 1000, []).length === 0) break
  }
  g.run(0.1)
}

const dymki = (g: TestGame, p: Player): string[] =>
  g.sent.filter(s => s.to === `gracz:${p.id}` && s.event[0] === 'dymek').map(s => say((s.event[1] as {text: string}).text))

describe('czas ładowania', () => {
  const ile = (l: Ladowarka, od: number, cel: number): number => Math.round(czasDo(l, od, cel) / MIN)

  it('każda ładowarka z katalogu ma swój wiersz w tabeli, a tabela nie zna innych', () => {
    expect(new Set(BUILDING_LIST.filter(b => b.fuel === 'prad').map(b => b.id))).toEqual(new Set(typy))
  })

  it('od zera do pełna: gniazdko 10 godzin, słupek 4, superładowajka ponad godzinę, megapasek trzy kwadranse', () => {
    expect(typy.map(t => ile(LADOWARKI[t], 0, 1))).toEqual([600, 240, 81, 43])
    expect(typy.map(t => ile(LADOWARKI[t], 0.1, 0.8))).toEqual([420, 168, 40, 20])
    expect(typy.map(t => say(trwa(czasDo(LADOWARKI[t], 0))))).toEqual(['10 h', '4 h', '1 h 21 min', '43 min'])
  })

  it('szybkie wyraźnie zwalniają powyżej 80%, a wolne ładują cały czas tak samo', () => {
    const zwalnia = (l: Ladowarka): number => l.do100 / 0.2 / (l.do80 / 0.7)
    expect(typy.map(t => zwalnia(LADOWARKI[t]) > 2)).toEqual([false, false, true, true])
    expect(zwalnia(LADOWARKI.gniazdko)).toBeCloseTo(1)
    expect(zwalnia(LADOWARKI['slupek-miejski'])).toBeCloseTo(1)
  })

  it('ile przybędzie i ile to potrwa to ten sam rachunek w obie strony', () => {
    for (const t of typy)
      for (const od of [0, 0.35, 0.79, 0.8, 0.93])
        for (const cel of [0.5, 0.8, 0.95, 1]) {
          if (cel <= od) continue
          expect(poLadowaniu(LADOWARKI[t], od, czasDo(LADOWARKI[t], od, cel)), `${t} ${od} ${cel}`).toBeCloseTo(cel, 9)
        }
  })

  it('benzyna i wodór leją się tak szybko jak dotąd', () => {
    expect([FUELS.benzyna.seconds, FUELS.wodor.seconds]).toEqual([12, 5])
  })

  it.each(typy)('%s w grze trwa tyle, ile obiecuje tabela, i kosztuje tyle co pełny bak', type => {
    const {g, p, a, b} = podlaczone(type, {owner: 'ja'})
    const {money} = p
    const l = LADOWARKI[type]
    mija(g, l.do80)
    expect(a.fuel).toBeCloseTo(0.8, 1)
    expect(a.lad!.koniec).toBeUndefined()
    mija(g, l.do100 - 1)
    expect(a.fuel).toBeLessThan(1)
    mija(g, 2)
    expect(a.fuel).toBe(1)
    expect(Math.abs(money - p.money - fillCost(autoType(EV), 0.9))).toBeLessThan(2)
    expect(zajeta(g.game, b)?.auto).toBe(a)
  })
})

describe('zostawione auto', () => {
  it('ładuje się, gdy gracz odejdzie i gdy wyjdzie z gry, a po powrocie czeka na niego wiadomość', () => {
    const {g, p, a, b} = podlaczone('slupek-miejski')
    expect(dymki(g, p).at(-1)).toMatch(/się ładuje. Do pełna 3 h 36 min/)
    g.put(p, p.x + 30, p.y)
    mija(g, 60)
    expect(a.fuel).toBeCloseTo(0.35, 2)
    g.game.leave(p.id)
    mija(g, 160)
    expect(a.fuel).toBe(1)
    expect(a.lad?.stand).toBe(b.id)
    expect(p.news.map(say).join('\n')).toMatch(/Naładowane do pełna: Teslunia Trójka/)
  })

  it('po restarcie w połowie ładowania ma tyle, jakby serwer nie stał, a za przerwę nikt nie płaci postoju', () => {
    const store = new Store(':memory:')
    const {g, p, a, b} = podlaczone('superladowajka', {store})
    const {money} = p
    mija(g, 20)
    const przed = a.fuel
    g.world.save()
    const g2 = new TestGame(store)
    g2.now = g.now + 20 * MIN
    g2.game.step()
    const a2 = g2.world.autos.get(a.id)!
    const p2 = g2.world.players.get(p.id)!
    expect(przed).toBeCloseTo(0.45, 1)
    expect(a2.fuel).toBeCloseTo(0.8, 1)
    expect(zajeta(g2.game, g2.world.buildings.get(b.id)!)?.auto).toBe(a2)
    g2.world.save()

    // Drugi raz serwer wstaje dopiero po trzech dniach
    const g3 = new TestGame(store)
    g3.now = g2.now + 3 * 24 * 60 * MIN
    g3.game.step()
    const a3 = g3.world.autos.get(a.id)!
    const p3 = g3.world.players.get(p.id)!
    expect(a3.fuel).toBe(1)
    expect(a3.lad).toMatchObject({stand: b.id, postoj: 0})
    expect(Math.abs(money - p3.money - fillCost(autoType(EV), 0.9))).toBeLessThan(2)
    expect(p2.money).toBeGreaterThan(p3.money)
    mija(g3, LADOWARKI.superladowajka.zapas - 1)
    expect(a3.lad!.postoj).toBe(0)
  })

  it('kto zniknął razem z ładowarką podczas przerwy w pracy serwera, ten po prostu stoi bez kabla', () => {
    const store = new Store(':memory:')
    const {g, a, b} = podlaczone('gniazdko', {store})
    mija(g, 30)
    g.world.removeBuilding(b)
    g.world.save()
    const g2 = new TestGame(store)
    g2.now = g.now + MIN
    g2.game.step()
    expect(g2.world.autos.get(a.id)!.lad).toBeUndefined()
    expect(g2.world.autos.get(a.id)!.fuel).toBeGreaterThan(0.1)
  })

  it('auto sprzed tej wersji nie ma żadnego nowego pola i stoi tak, jak stało', () => {
    const store = new Store(':memory:')
    const {g, p, road} = start(store)
    const a = put(g, p.id, road, 0.4)
    const {id, type, x, y, fuel} = a
    g.world.save()
    const g2 = new TestGame(store)
    g2.now = g.now + 1000
    g2.game.step()
    const jest = g2.world.autos.get(id)!
    expect(jest).toMatchObject({type, x, y, fuel})
    expect(jest).not.toHaveProperty('lad')
  })

  it('odłączyć może tylko właściciel i tylko stojąc przy aucie', () => {
    const {g, p, a, b} = podlaczone('slupek-miejski')
    const obcy = g.join('obcy')
    g.put(obcy, Math.floor(a.x), Math.floor(a.y))
    ;[obcy.x, obcy.y] = [a.x, a.y]
    expect(g.refusal(obcy, {t: 'tankuj', stand: b.id, auto: a.id})).toMatch(/tylko właściciel/)
    g.put(p, a.x + 20, a.y)
    expect(g.refusal(p, {t: 'tankuj', stand: b.id, auto: a.id})).toMatch(/Podejdź do auta/)
    ;[p.x, p.y] = [a.x, a.y]
    g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
    expect(a.lad).toBeUndefined()
    expect(dymki(g, p).at(-1)).toMatch(/^Odłączone przy 10%/)
    // Podłączyć też można z zewnątrz
    g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
    expect(a.lad?.stand).toBe(b.id)
  })

  it('sąsiedzi widzą kabel także przy pustym aucie, ale bez rachunków serwera', () => {
    const {g, a, b} = podlaczone('slupek-miejski', {margin: 0.2})
    const info = g.game.autoInfo(a)
    expect(info.driver).toBeNull()
    expect(info.lad).toEqual({stand: b.id, typ: 'slupek-miejski', at: a.lad!.at, prad: 0, postoj: 0})
    mija(g, 42)
    const teraz = g.game.autoInfo(a)
    // Przeglądarka liczy dalej sama i wychodzi jej to samo
    g.now += 20_000
    const u = stanLadowania(teraz.fuel, teraz.lad!, g.now).fuel
    g.run(1)
    expect(a.fuel).toBeCloseTo(u, 2)
  })

  it('odjazd odpina kabel, a rachunek zamyka się na tym, co wpłynęło', () => {
    const {g, p, a, b} = podlaczone('superladowajka')
    const {money} = p
    mija(g, 20)
    seat(g, p, a)
    // Kierowca rusza o pół metra
    const [x, y] = [a.x + Math.cos(a.angle) * 0.1, a.y + Math.sin(a.angle) * 0.1]
    g.run(1, () => g.game.steer(p.id, x, y, a.angle, 0.4))
    expect(a.lad).toBeUndefined()
    expect(zajeta(g.game, b)).toBeNull()
    const zaplacone = money - p.money
    expect(Math.abs(zaplacone - fillCost(autoType(EV), a.fuel - 0.1))).toBeLessThan(2)
    mija(g, 30)
    expect(money - p.money).toBe(zaplacone)
  })
})

describe('opłata za zajmowanie miejsca', () => {
  /** Prawie pełne auto, więc postój zaczyna się od razu */
  const pelne = (type: keyof typeof LADOWARKI, o: Parameters<typeof podlaczone>[1] = {}): ReturnType<typeof podlaczone> => {
    const s = podlaczone(type, {fuel: 0.985, ...o})
    while (s.a.lad!.koniec === undefined) mija(s.g, 0.5)
    return s
  }

  it.each(typy)('%s: najpierw za darmo, potem za minutę, najwyżej do limitu, a po nim laweta zwalnia miejsce', type => {
    const {g, p, a, b} = pelne(type)
    const l: Ladowarka = LADOWARKI[type]
    const {koniec} = a.lad!
    const poKoncu = (min: number): void => mija(g, (koniec! + min * MIN - g.now) / MIN)
    poKoncu(l.zapas)
    expect(a.lad!.postoj).toBe(0)
    const {money} = p
    poKoncu(l.zapas + 10.1)
    expect(a.lad!.postoj).toBe(10 * l.stawka)
    expect(money - p.money).toBe(10 * l.stawka)
    poKoncu(l.zapas + doLimitu(l) - 1)
    expect(a.lad!.postoj).toBeLessThan(l.limit)
    poKoncu(l.zapas + doLimitu(l) + 1)
    expect(a.lad).toBeUndefined()
    expect(money - p.money).toBe(l.limit)
    expect(zajeta(g.game, b)?.auto ?? null).toBeNull()
    expect(farFrom(buildingType(type), b, a.x, a.y)).toBeGreaterThan(HOSE)
    expect(distance(a.x, a.y, b.x, b.y)).toBeLessThan(25)
    mija(g, 120)
    expect(money - p.money).toBe(l.limit)
    expect(dymki(g, p).join('\n')).toMatch(/Laweta zdjęła auto z ładowarki/)
  })

  it('gracz zna stawkę, zanim zapłaci: przy końcu ładowania, tuż przed opłatą i gdy się zacznie', () => {
    const {g, p} = pelne('superladowajka')
    mija(g, 16)
    const all = dymki(g, p)
    const at = (re: RegExp): number => all.findIndex(t => re.test(t))
    expect(at(/Naładowane do pełna.*2 zł za minutę, najwyżej 200 zł/)).toBeGreaterThan(-1)
    expect(at(/Za 5 min zacznie się opłata: 2 zł za minutę/)).toBeGreaterThan(at(/Naładowane do pełna/))
    expect(at(/Od teraz płacisz 2 zł za minutę/)).toBeGreaterThan(at(/zacznie się opłata/))
    expect(all.filter(t => /płacisz/.test(t))).toHaveLength(1)
  })

  it('nieobecny dostaje wszystko na piśmie, a do limitu dochodzi tak samo', () => {
    const {g, p, a} = pelne('superladowajka')
    const {money} = p
    g.game.leave(p.id)
    mija(g, 15 + 100 + 1)
    expect(a.lad).toBeUndefined()
    expect(money - p.money).toBe(200)
    expect(p.news.map(say).join('\n')).toMatch(/Laweta.*Za postój: 200 zł/)
  })

  it('nie robi długów, a miejsce i tak się w końcu zwalnia', () => {
    const {g, p, a} = pelne('megapasek')
    p.money = 7
    mija(g, 10 + 3)
    expect(p.money).toBe(0)
    mija(g, 80)
    expect(p.money).toBe(0)
    expect(a.lad).toBeUndefined()
  })

  it('bez pieniędzy prąd przestaje płynąć i nikt nie jest nic winien', () => {
    const {g, p, a} = podlaczone('superladowajka', {fuel: 0.1})
    p.money = 5
    mija(g, 25)
    expect(p.money).toBe(0)
    expect(a.lad!.brak).toBe(true)
    expect(a.fuel - 0.1).toBeCloseTo(5 / fillCost(autoType(EV), 1), 1)
    const stoi = a.fuel
    p.money = 1000
    mija(g, 5)
    expect(a.fuel).toBe(stoi)
    expect(dymki(g, p).join('\n')).toMatch(/Karta odrzucona/)
  })

  it('na własnej ładowarce stoi się za darmo i bez końca', () => {
    const {g, p, a, b} = pelne('megapasek', {owner: 'ja', margin: 0.5})
    const {money} = p
    mija(g, 24 * 60)
    expect(a.lad?.stand).toBe(b.id)
    expect(a.lad!.postoj).toBe(0)
    expect(p.money).toBe(money)
    expect(dymki(g, p).join('\n')).not.toMatch(/opłata|płacisz/)
  })

  it('pieniądze za prąd i za postój dostaje właściciel ładowarki: prowizję i całą opłatę', () => {
    const s = start()
    const boss = s.g.join('nafciarz')
    boss.money = 0
    const a = put(s.g, s.p.id, s.road, 0.1)
    const b = build(s.g, 'superladowajka', a, boss.id, 0.3)
    seat(s.g, s.p, a)
    const {money} = s.p
    s.g.do(s.p, {t: 'tankuj', stand: b.id})
    s.g.do(s.p, {t: 'wysiadz-auto'})
    mija(s.g, 76)
    expect(a.fuel).toBe(1)
    const prad = fillCost(autoType(EV), 0.9, 0.3)
    const zysk = fillCost(autoType(EV), 0.9) * 0.3
    expect(Math.abs(money - s.p.money - prad)).toBeLessThan(2)
    expect(Math.abs(boss.money - zysk)).toBeLessThan(2)
    mija(s.g, 15 + 20)
    const postoj = a.lad!.postoj
    expect(postoj).toBeGreaterThan(30)
    ;[s.p.x, s.p.y] = [a.x, a.y]
    s.g.do(s.p, {t: 'tankuj', stand: b.id, auto: a.id})
    expect(Math.abs(boss.money - zysk - postoj)).toBeLessThan(2)
    const zarobek = s.g.events('efekt').findLast(e => e[1].t === 'zarobek')![1] as {amount: number; player: number}
    expect(zarobek).toMatchObject({player: boss.id, amount: boss.money})
  })

  it('prowizji podniesionej w trakcie nikt nie płaci, a obniżka działa od razu', () => {
    const s = start()
    const boss = s.g.join('nafciarz')
    const a = put(s.g, s.p.id, s.road, 0.1)
    const b = build(s.g, 'superladowajka', a, boss.id, 0.1)
    seat(s.g, s.p, a)
    s.g.do(s.p, {t: 'tankuj', stand: b.id})
    b.margin = 0.5
    mija(s.g, 1)
    expect(a.lad!.marza).toBeCloseTo(0.1)
    b.margin = 0
    mija(s.g, 1)
    expect(a.lad!.marza).toBe(0)
  })

  it('rachunek liczony z ekranu zgadza się z tym, co bierze serwer', () => {
    const {g, a} = pelne('megapasek')
    mija(g, 10 + 7)
    expect(naleznosc(g.game.autoInfo(a).lad!, g.now)).toBe(a.lad!.postoj)
    const s = stanLadowania(a.fuel, a.lad!, g.now)
    expect(s.gratis).toBe(0)
    expect(s.laweta / MIN).toBeCloseTo(doLimitu(LADOWARKI.megapasek) - 7, 0)
  })
})

describe('obcy przy ładowarkach', () => {
  it('kolejki są rzadkie: przez dwa miesiące ładowarka jest zajęta przez niecałą dziesiątą część czasu', () => {
    const doba = 24 * 60
    let [razem, zajete, czekaja, wiecej] = [0, 0, 0, 0]
    const zmiany: number[] = []
    for (let stand = 1000; stand < 1040; stand++) {
      let ostatnie = 0
      for (let m = 0; m < 60 * doba; m += 3) {
        const n = goscie(stand, 1_800_000_000_000 + m * MIN, []).length
        razem++
        if (n) zajete++
        if (n > 1) czekaja++
        if (n > 2) wiecej++
        if (n && !ostatnie) zmiany.push(m)
        ostatnie = n
      }
    }
    const [busy, dwoch] = [zajete / razem, czekaja / razem]
    expect(busy).toBeGreaterThan(0.05)
    expect(busy).toBeLessThan(0.1)
    expect(dwoch).toBeGreaterThan(0.001)
    expect(dwoch).toBeLessThan(0.01)
    expect(wiecej).toBe(0)
    // Kto podjedzie do dziesięciu ładowarek, ten trafi najwyżej na jedną zajętą
    expect(zmiany.length / 40 / 60).toBeLessThan(18)
  })

  it('nikt nie stoi dłużej niż kilka minut, więc na swoją kolej czeka się krótko', () => {
    let widziane = 0
    for (let stand = 1; stand < 60; stand++)
      for (let okno = 38_000_000 / GOSCIE.okno; okno < 38_000_000 / GOSCIE.okno + 60; okno++) {
        const all = wizyty(stand, Math.floor(okno))
        widziane += all.length
        for (const w of all) {
          expect(w.do - w.od).toBeGreaterThanOrEqual(GOSCIE.minuty[0] * MIN)
          expect(w.do - w.od).toBeLessThanOrEqual(GOSCIE.minuty[1] * MIN)
          expect(w.przyjazd).toBeLessThanOrEqual(w.od)
        }
        if (all[1]) expect(all[1].od).toBeGreaterThan(all[0]!.do)
      }
    expect(widziane).toBeGreaterThan(100)
  })

  it('wizyta mieści się w swoim oknie, więc nikt nie znika w pół ładowania', () => {
    for (let stand = 1; stand < 40; stand++)
      for (let okno = 900_000; okno < 900_060; okno++)
        for (const w of wizyty(stand, okno))
          for (const t of [w.od + 1, w.do - 1]) expect(goscie(stand, t, []).map(q => q.id)).toContain(w.id)
  })

  it('prywatnej ładowarki gracza nie zajmie nigdy, a gminną czasem', () => {
    const {g, p, road} = start()
    const [moja, gminna] = [build(g, 'slupek-miejski', road, p.id), build(g, 'slupek-miejski', road, null)]
    obcyStoi(g, gminna)
    expect(zajeta(g.game, gminna)).toMatchObject({auto: null})
    // Ta sama chwila i ten sam los, tylko właściciel inny
    const {owner} = moja
    gminna.owner = p.id
    expect(zajeta(g.game, gminna)).toBeNull()
    gminna.owner = null
    for (let i = 0; i < 3000; i++, g.now += MIN) {
      g.game.time = g.now
      expect(zajeta(g.game, moja)).toBeNull()
    }
    expect(owner).toBe(p.id)
  })

  it('przeglądarka i serwer zgadzają się co do minuty, także po tym, jak zjawiał się tu gracz', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road, 0.1)
    const b = build(g, 'slupek-miejski', a, null)
    seat(g, p, a)
    // Tyle wie przeglądarka: ostatnia wiadomość o ładowarce
    let przerwy: readonly Przerwa[] = ladowarkaInfo(g.game, b.id)?.przerwy ?? []
    let [roznice, obcych, moich] = [0, 0, 0]
    for (let i = 0; i < 4000; i++) {
      g.sent.length = 0
      mija(g, 0.5)
      if (i % 700 === 300 && !zajeta(g.game, b)) g.do(p, {t: 'tankuj', stand: b.id})
      if (i % 700 === 500 && a.lad) g.do(p, {t: 'tankuj', stand: b.id})
      if (a.fuel > 0.9) a.fuel = 0.1
      p.money = 50_000
      for (const [, {id, stan}] of g.events('ladowarka')) if (id === b.id) przerwy = structuredClone(stan?.przerwy ?? [])
      const [serwer, ekran] = [zajeta(g.game, b), goscie(b.id, g.now, przerwy)]
      if (serwer?.auto) moich++
      else if (serwer) obcych++
      if (ekran.length > 0 !== (serwer !== null && serwer.auto === null)) roznice++
    }
    expect(roznice).toBe(0)
    expect(obcych).toBeGreaterThan(20)
    expect(moich).toBeGreaterThan(100)
  })

  it('kto ma się pokazać na ekranie chwilę przed i po postoju, ten jest tym samym autem', () => {
    const {g, road} = start()
    const b = build(g, 'slupek-miejski', road, null)
    obcyStoi(g, b)
    const [w] = goscie(b.id, g.now, [])
    expect(widoczni(b.id, w!.przyjazd - 3000, [], 5000).map(q => q.id)).toContain(w!.id)
    expect(goscie(b.id, w!.przyjazd - 3000, []).map(q => q.id)).not.toContain(w!.id)
  })
})

describe('kolejka', () => {
  it('przy zajętej ładowarce słychać, ile czekać, a gdy przyjdzie kolej, auto podłącza się samo', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road, 0.3)
    const b = build(g, 'slupek-miejski', a, null)
    obcyStoi(g, b)
    seat(g, p, a)
    expect(g.refusal(p, {t: 'tankuj', stand: b.id})).toMatch(/^Zajęte. Zwolni się najpóźniej za \d min/)
    g.do(p, {t: 'kolejka', stand: b.id, auto: a.id, stan: true})
    expect(ladowarkaInfo(g.game, b.id)!.kolejka.map(q => q.name)).toEqual(['kierowca'])
    // Przez całe ładowanie obcego gracz czeka, a żaden następny obcy się nie wciska
    const {do: koniec} = zajeta(g.game, b)!
    mija(g, (koniec - g.now) / MIN - 0.6)
    expect(a.lad).toBeUndefined()
    mija(g, 1.5)
    expect(a.lad?.stand).toBe(b.id)
    expect(ladowarkaInfo(g.game, b.id)!.kolejka).toEqual([])
  })

  it('drugi gracz się nie wepchnie, a kto nie podjedzie w porę, traci kolejkę', () => {
    const {g, p, a, b} = podlaczone('superladowajka', {fuel: 0.9})
    const [ala, ola] = ['ala', 'ola'].map(n => g.join(n)) as [Player, Player]
    const auta = [ala, ola].map(q => {
      q.money = 1000
      const one = put(g, q.id, {x: b.x + 5, y: b.y}, 0.2)
      expect(farFrom(buildingType(b.type), b, one.x, one.y)).toBeGreaterThan(HOSE)
      expect(distance(one.x, one.y, b.x + 0.5, b.y + 0.5)).toBeLessThan(W_KOLEJCE)
      seat(g, q, one)
      g.do(q, {t: 'kolejka', stand: b.id, auto: one.id, stan: true})
      return one
    }) as [Auto, Auto]
    expect(ladowarkaInfo(g.game, b.id)!.kolejka.map(q => q.name)).toEqual(['ala', 'ola'])
    mija(g, 2)
    ;[p.x, p.y] = [a.x, a.y]
    g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
    mija(g, 0.5)
    expect(dymki(g, ala).at(-1)).toMatch(/Twoja kolej/)
    expect(ladowarkaInfo(g.game, b.id)!.kolejka[0]).toMatchObject({name: 'ala', do: expect.any(Number)})
    // Kto dopiero odjechał, też musi stanąć w kolejce
    expect(g.refusal(p, {t: 'tankuj', stand: b.id, auto: a.id})).toMatch(/kolej na kogoś innego: ala/)
    mija(g, KOLEJ_MS / MIN + 0.6)
    expect(dymki(g, ala).at(-1)).toMatch(/kolej minęła/)
    expect(ladowarkaInfo(g.game, b.id)!.kolejka.map(q => q.name)).toEqual(['ola'])
    expect(auta.map(q => q.lad)).toEqual([undefined, undefined])
  })

  it('kto wyjdzie z gry albo odjedzie, ten zwalnia miejsce w kolejce', () => {
    const {g, b} = podlaczone('slupek-miejski')
    const ala = g.join('ala')
    ala.money = 1000
    const one = put(g, ala.id, {x: b.x + 3, y: b.y}, 0.2)
    seat(g, ala, one)
    g.do(ala, {t: 'kolejka', stand: b.id, auto: one.id, stan: true})
    g.do(ala, {t: 'kolejka', stand: b.id, auto: one.id, stan: false})
    expect(ladowarkaInfo(g.game, b.id)!.kolejka).toEqual([])
    g.do(ala, {t: 'kolejka', stand: b.id, auto: one.id, stan: true})
    g.game.leave(ala.id)
    g.run(1)
    expect(ladowarkaInfo(g.game, b.id)!.kolejka).toEqual([])
  })

  it('przy wolnej ładowarce kolejki nie ma, a z daleka się w niej nie stanie', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road, 0.3)
    const b = build(g, 'gniazdko', a, null)
    bezObcych(g, b)
    seat(g, p, a)
    expect(g.refusal(p, {t: 'kolejka', stand: b.id, auto: a.id, stan: true})).toMatch(/Wolne/)
    obcyStoi(g, b)
    g.world.moveAuto(a, b.x + 20, b.y)
    expect(g.refusal(p, {t: 'kolejka', stand: b.id, auto: a.id, stan: true})).toMatch(/za daleko/)
  })
})

describe('co może przerwać ładowanie', () => {
  it('auta na kablu nikt nie spycha z ulicy, a na jezdni nie zostaje', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road, 0.1)
    g.world.moveAuto(a, road.x + 0.5, road.y + 0.5)
    expect(drogaPod(g.world, a.x, a.y)).toBeTruthy()
    const b = build(g, 'gniazdko', a, p.id)
    seat(g, p, a)
    g.do(p, {t: 'tankuj', stand: b.id})
    g.do(p, {t: 'wysiadz-auto'})
    expect(farFrom(buildingType(b.type), b, a.x, a.y)).toBeLessThanOrEqual(HOSE)
    const {x, y} = a
    mija(g, 30)
    expect([a.x, a.y]).toEqual([x, y])
    expect(a.lad?.stand).toBe(b.id)
    // Tramwaj, który by je odsuwał, też zostawia je w zasięgu kabla
    expect(przestaw(g.game, a)).toBe(true)
    g.run(1)
    expect(a.lad?.stand).toBe(b.id)
  })

  it('kto wysiada, zostawia auto po tej samej stronie ulicy co ładowarka, więc kabel nie leży na jezdni', () => {
    const g = new TestGame()
    const p = g.join('kierowca')
    p.money = 50_000
    const spawn = g.world.towns.get(g.world.spawnTown!)!
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) g.put(p, spawn.x + dx * 60, spawn.y + dy * 60)
    const gminne = [...g.world.buildings.values()].filter(b => buildingType(b.type).fuel === 'prad')
    expect(gminne.length).toBeGreaterThan(5)
    let bezBrudu = 0
    for (const b of gminne) {
      bezObcych(g, b)
      const srodek = {x: b.x + 0.5, y: b.y + 0.5}
      const pasy = [-1, 0, 1].flatMap(dx => [-1, 0, 1].flatMap(dy => g.world.mapa.ziemia(b.x + dx, b.y + dy)?.odcinki ?? []))
      const auta = pasy.filter(o => o.rodzaj === 'auto' && !o.skret && !o.krzyz)
      const pas = auta.toSorted(
        (m, n) => Math.abs(rzut(m.linia, srodek.x, srodek.y)!.bok) - Math.abs(rzut(n.linia, srodek.x, srodek.y)!.bok)
      )[0]!
      const przy = naLinii(pas.linia, rzut(pas.linia, srodek.x, srodek.y)!.s, {x: 0, y: 0, z: 0, angle: 0})
      const a = put(g, p.id, przy)
      ;[a.x, a.y, a.angle] = [przy.x, przy.y, przy.angle]
      seat(g, p, a)
      g.do(p, {t: 'tankuj', stand: b.id})
      g.do(p, {t: 'wysiadz-auto'})
      expect(a.lad?.stand).toBe(b.id)
      expect(farFrom(buildingType(b.type), b, a.x, a.y)).toBeLessThanOrEqual(HOSE)
      const kabel = Array.from({length: 9}, (_, i) => (i + 1) / 10).map(
        t => [srodek.x + (a.x - srodek.x) * t, srodek.y + (a.y - srodek.y) * t] as const
      )
      if (kabel.every(([x, y]) => auta.every(o => Math.abs(rzut(o.linia, x, y)!.bok) > 0.1))) bezBrudu++
      g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
      g.world.removeAuto(a)
    }
    expect(bezBrudu / gminne.length).toBeGreaterThan(0.9)
  })

  it('kradzież kończy ładowanie, a właściciel płaci tylko do tej chwili', () => {
    const {g, p, a, b} = podlaczone('superladowajka')
    const thief = g.join('złodziej')
    thief.money = 500
    // Kradnie się poza miastem, więc wszystko przenosi się w pole
    const pole = nearestRoad(g.world, {x: a.x + 60, y: a.y}, 60)!
    const c = put(g, p.id, pole, 0.1)
    const d = build(g, 'superladowajka', c, null)
    bezObcych(g, d)
    ;[p.x, p.y] = [c.x, c.y]
    g.do(p, {t: 'tankuj', stand: d.id, auto: c.id})
    expect([a.lad?.stand, c.lad?.stand]).toEqual([b.id, d.id])
    mija(g, 10)
    g.put(thief, Math.floor(c.x), Math.floor(c.y))
    ;[thief.x, thief.y] = [c.x, c.y]
    g.do(thief, {t: 'ukradnij', auto: c.id})
    g.run(PICK_MS / 1000 + 1)
    expect(c.stolen?.by).toBe(thief.id)
    expect(c.lad).toBeUndefined()
    expect(zajeta(g.game, d)).toBeNull()
    expect(c.stolen!.fuel).toBeCloseTo(0.1 + (10 / 40) * 0.7, 1)
  })

  it('laweta zabiera auto z kabla, a pustego nie zawozi pod zajętą ładowarkę', () => {
    const {g, p, a, b} = podlaczone('superladowajka', {fuel: 0.5})
    mija(g, 5)
    g.do(p, {t: 'laweta', auto: a.id})
    expect(a.lad).toBeUndefined()
    expect(zajeta(g.game, b)).toBeNull()
    const zajete = put(g, p.id, {x: b.x, y: b.y}, 0.1)
    ;[zajete.x, zajete.y].forEach(Number)
    const daleko = nearestRoad(g.world, {x: b.x + 40, y: b.y}, 40)!
    const inne = put(g, p.id, daleko, 0.1)
    const c = build(g, 'gniazdko', inne, p.id)
    ;[p.x, p.y] = [inne.x, inne.y]
    g.do(p, {t: 'tankuj', stand: c.id, auto: inne.id})
    const puste = put(g, p.id, {x: c.x + 2, y: c.y}, 0)
    g.run(6)
    for (const one of g.world.buildings.values())
      if (buildingType(one.type).fuel === 'prad' && one !== c && one !== b) g.world.removeBuilding(one)
    bezObcych(g, b)
    g.do(p, {t: 'laweta', auto: puste.id})
    expect(distance(puste.x, puste.y, b.x, b.y)).toBeLessThan(distance(puste.x, puste.y, c.x, c.y))
  })

  it('sprzedaż auta zamyka rachunek i zwalnia miejsce', () => {
    const {g, p, a, b} = podlaczone('superladowajka')
    mija(g, 10)
    g.do(p, {t: 'sprzedaj-auto', auto: a.id})
    expect(g.world.autos.has(a.id)).toBe(false)
    expect(zajeta(g.game, b)).toBeNull()
    const {money} = p
    mija(g, 60)
    expect(p.money).toBe(money)
  })

  it('zburzona ładowarka oddaje auto właścicielowi, z wiadomością i bez opłat', () => {
    const {g, p, road} = start()
    const boss = g.join('nafciarz')
    boss.level = 20
    boss.money = 100_000
    const b = raise(g, boss, 'superladowajka', road)
    const a = put(g, p.id, b, 0.1)
    if (farFrom(buildingType(b.type), b, a.x, a.y) > HOSE) g.world.moveAuto(a, b.x + 0.5, b.y - 0.4)
    ;[p.x, p.y] = [a.x, a.y]
    g.do(p, {t: 'tankuj', stand: b.id, auto: a.id})
    mija(g, 10)
    g.put(boss, b.x, b.y - 1)
    demolish(g.game, boss, b.id)
    expect(a.lad).toBeUndefined()
    expect(a.fuel).toBeCloseTo(0.1 + (10 / 40) * 0.7, 1)
    expect(dymki(g, p).at(-1)).toMatch(/zburzył ładowarkę/)
    expect(fleetOf(g.game).prad.size).toBe(0)
    const {money} = p
    mija(g, 60)
    expect(p.money).toBe(money)
  })

  it('po zmianie właściciela ładowarki pieniądze idą do nowego, a kto ją kupił sam, stoi za darmo', () => {
    const s = start()
    const [stary, nowy] = ['stary', 'nowy'].map(n => s.g.join(n)) as [Player, Player]
    const a = put(s.g, s.p.id, s.road, 0.985)
    const b = build(s.g, 'megapasek', a, stary.id, 0)
    ;[s.p.x, s.p.y] = [a.x, a.y]
    s.g.do(s.p, {t: 'tankuj', stand: b.id, auto: a.id})
    mija(s.g, 2 + 10 + 5)
    const [bylo, potem] = [stary.money, nowy.money]
    expect(a.lad!.postoj).toBeGreaterThan(0)
    s.g.world.giveBuilding(b, nowy.id)
    mija(s.g, 5)
    expect(stary.money).toBe(bylo)
    expect(nowy.money - potem).toBe(20)
    s.g.world.giveBuilding(b, s.p.id)
    const {money} = s.p
    mija(s.g, 600)
    expect(s.p.money).toBe(money)
    expect(a.lad?.swoja).toBe(true)
  })

  it('połączenie kont w trakcie: auto ładuje się dalej, a płaci już to jedno konto', () => {
    const {g, p, a, b} = podlaczone('superladowajka')
    mija(g, 10)
    const glowne = g.join('glowne')
    glowne.money = 1000
    Object.assign(p, {grane: 1e6})
    const razem = glowne.money + p.money
    merge(g.game, glowne, p, glowne)
    expect(a.owner).toBe(glowne.id)
    expect(zajeta(g.game, b)?.auto).toBe(a)
    const przed = glowne.money
    expect(przed).toBeLessThanOrEqual(razem)
    mija(g, 10)
    expect(a.fuel).toBeCloseTo(0.1 + (20 / 40) * 0.7, 1)
    expect(Math.abs(przed - glowne.money - fillCost(autoType(EV), (10 / 40) * 0.7))).toBeLessThan(2.5)
  })

  it('powerbank dolewa także na kablu i niczego nie gubi', () => {
    const {g, p, a} = podlaczone('gniazdko')
    mija(g, 60)
    const {fuel} = a
    p.items.powerbank = 1
    ;[p.x, p.y] = [a.x, a.y]
    g.do(p, {t: 'uzyj', item: 'powerbank'})
    expect(a.fuel).toBeCloseTo(fuel + 0.15, 2)
    expect(a.lad).toBeDefined()
  })

  it('ani jeden cel nie każe czekać pod ładowarką: każdy elektryk ma też powerbank i lawetę', () => {
    expect(FUELS.prad.can).toBe('powerbank')
    const {g, p, road} = start()
    const a = put(g, p.id, road, 0)
    g.do(p, {t: 'laweta', auto: a.id})
    expect(a.fuel).toBeCloseTo(0.1)
  })
})

describe('gminne ładowarki', () => {
  const gminne = (g: TestGame): Building[] =>
    [...g.world.buildings.values()].filter(b => buildingType(b.type).fuel === 'prad' && b.owner === null)

  it('stoją w części wsi nowego świata, a w tej, w której się zaczyna, ich nie ma', () => {
    const {g} = start()
    const wsie = [...g.world.towns.values()].filter(t => t.site !== null)
    const all = gminne(g)
    expect(all.length).toBeGreaterThan(0)
    expect(all.length).toBeLessThan(wsie.length)
    expect(new Set(all.map(b => b.type))).toEqual(new Set(['slupek-miejski', 'superladowajka']))
    expect(all.some(b => b.town === g.world.spawnTown)).toBe(false)
  })

  it('do starego świata dochodzą raz, na niczyją ziemię, i nie ruszają niczego, co już stoi', () => {
    const store = new Store(':memory:')
    const {g: old} = start(store)
    for (const b of gminne(old)) old.world.removeBuilding(b)
    old.world.note('gminne', ['kram', 'szopa', 'ciucholand', 'komis', 'dystrybutor-prl', 'elektronika'])
    const wiersz = (b: Building): string => `${b.id} ${b.type} ${b.x} ${b.y} ${b.owner}`
    const bylo = [...old.world.buildings.values()].map(wiersz)
    old.world.save()
    const now = new TestGame(store)
    const jest = new Set([...now.world.buildings.values()].map(wiersz))
    expect(bylo.filter(b => !jest.has(b))).toEqual([])
    const ile = gminne(now).length
    expect(ile).toBeGreaterThan(0)
    now.world.save()
    expect(gminne(new TestGame(store)).length).toBe(ile)
  })
})

describe('elektryki w katalogu', () => {
  it('nieznana ładowarka zachowuje się jak zwykły słupek', () => {
    expect(ladowarka('proba-prad')).toBe(LADOWARKI['slupek-miejski'])
    expect(ladowarka('toString')).toBe(LADOWARKI['slupek-miejski'])
  })

  it('każdy elektryk da się naładować do pełna za mniej niż 100 zł', () => {
    for (const a of AUTO_LIST) if (a.fuel === 'prad' && a.price !== null) expect(fillCost(a, 1), a.id).toBeLessThan(100)
  })
})
