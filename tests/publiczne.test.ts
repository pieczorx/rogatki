import {beforeEach, describe, expect, it} from 'vitest'
import {MODELE_PUBLICZNE} from '../src/client/render/models/budynki/publiczne.ts'
import {collide} from '../src/server/sim/kraksy.ts'
import {stepIndustry} from '../src/server/sim/industry.ts'
import {payOut} from '../src/server/sim/passengers.ts'
import {effectOf, schooling} from '../src/server/sim/skutki.ts'
import {runOver} from '../src/server/sim/wypadki.ts'
import {incomeOf} from '../src/server/sim/ziemia.ts'
import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {DRIVER_SHARE} from '../src/shared/balance.ts'
import {PUBLICZNE} from '../src/shared/catalog/budynki/publiczne.ts'
import {BUILDING_LIST, buildingType, type EffectKind} from '../src/shared/catalog/buildings.ts'
import {distance} from '../src/shared/geo.ts'
import {deliveryMs} from '../src/shared/handel.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {farFrom} from '../src/shared/jazda.ts'
import {wreckMs} from '../src/shared/semafory.ts'
import {effectAt, effectText, type Standing, strongest} from '../src/shared/skutki-budynkow.ts'
import {layLine, LINE, raise, TestGame} from './pomoc.ts'
import {steps} from './sklepy-pomoc.ts'
import {skutek} from '../src/shared/skutki.ts'

const {addShop: place, visit} = steps

let g: TestGame
let ala: Player
let ola: Player
beforeEach(() => {
  g = new TestGame()
  ala = g.join('ala')
  ola = g.join('ola')
})

const toasts = (p: Player): string[] =>
  g.sent.flatMap(s => (s.to === `gracz:${p.id}` && s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))

describe('katalog budynków publicznych', () => {
  it('jest ich co najmniej pięćdziesiąt i każdy ma własny model', () => {
    expect(PUBLICZNE.length).toBeGreaterThanOrEqual(50)
    expect(Object.keys(MODELE_PUBLICZNE).toSorted()).toEqual(PUBLICZNE.map(b => b.id).toSorted())
  })

  it('w półce droższe nie bywa dostępne wcześniej niż tańsze', () => {
    for (const shelf of new Set(PUBLICZNE.map(b => b.shelf))) {
      const row = PUBLICZNE.filter(b => b.shelf === shelf).toSorted((a, b) => a.level - b.level || a.price! - b.price!)
      const prices = row.map(b => b.price!)
      expect(prices, shelf).toEqual(prices.toSorted((a, b) => a - b))
    }
  })

  it('każdy coś daje: pracę, nastrój albo gości', () => {
    for (const b of PUBLICZNE) expect((b.jobs ?? 0) + (b.mood ?? 0) + (b.visitors ?? 0), b.id).toBeGreaterThan(0)
  })

  it('kto czegoś potrzebuje, ten to zużywa', () => {
    for (const b of PUBLICZNE) if (b.needs) expect(b.rate, b.id).toBeGreaterThan(0)
  })

  it('każdy rodzaj skutku ma budynek i zdanie, które mówi, jak daleko sięga', () => {
    const withEffect = BUILDING_LIST.filter(b => b.effect)
    expect(withEffect.length).toBeGreaterThanOrEqual(12)
    const kinds: EffectKind[] = ['leczenie', 'nauka', 'sprzatanie', 'ochrona', 'mapa', 'maszynisci', 'kurier']
    expect(new Set(withEffect.map(b => b.effect!.kind))).toEqual(new Set(kinds))
    for (const b of withEffect) {
      expect(b.effect!.power).toBeGreaterThan(0)
      expect(b.effect!.power).toBeLessThanOrEqual(1)
      expect(say(effectText(b.effect!)), b.id).toContain(`${b.effect!.reach} pól`)
    }
  })
})

describe('zasięg skutku', () => {
  const standing = (type: string, x: number, owner: number | null = null): Standing => ({type, x, y: 0, owner})

  it('liczy się od ściany i kończy tam, gdzie mówi panel', () => {
    const b = standing('szpitalik', 0)
    const {size, effect} = buildingType('szpitalik')
    const edge = size + effect!.reach
    expect(effectAt('leczenie', edge - 0.1, 0.5, [b])).toBe(effect!.power)
    expect(effectAt('leczenie', edge + 0.1, 0.5, [b])).toBe(0)
  })

  it('dwa szpitale nie leczą podwójnie, wygrywa mocniejszy', () => {
    const weak = standing('pogotowie', 0)
    const strong = standing('szpital', 6)
    expect(strongest('leczenie', 4, 0, [weak, strong])).toBe(strong)
    expect(effectAt('leczenie', 4, 0, [weak, strong, weak])).toBe(buildingType('szpital').effect!.power)
  })

  it('z właścicielem liczą się tylko jego budynki', () => {
    const b = standing('liceum', 0, 7)
    expect(effectAt('nauka', 1, 1, [b], 7)).toBeGreaterThan(0)
    expect(effectAt('nauka', 1, 1, [b], 8)).toBe(0)
  })

  it('w grze znika razem z budynkiem', () => {
    const b = place(g, 'komisariat', ola.id)
    expect(effectOf(g.game, 'ochrona', b.x - 5, b.y)).toBe(1)
    g.world.removeBuilding(b)
    expect(effectOf(g.game, 'ochrona', b.x - 5, b.y)).toBe(0)
  })
})

describe('skutki w grze', () => {
  it('szpital: niższy rachunek i pobudka pod jego drzwiami', () => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    const b = place(g, 'szpital', ola.id, {x: town.x + 70, y: town.y})
    g.put(ala, b.x - 12, b.y)
    ala.money = 10_000
    runOver(g.game, ala, 0, 9)
    expect(ala.money).toBe(10_000 - 800 * 0.4)
    expect(farFrom(buildingType('szpital'), b, ala.x, ala.y)).toBeLessThan(5)
    expect(toasts(ala).some(t => t.includes('Szpital') && t.includes('60%'))).toBe(true)
  })

  it('własny dom bliżej niż szpital dalej wygrywa, ale rachunek i tak jest niższy', () => {
    const b = place(g, 'szpital', ola.id)
    const home = place(g, 'dom', ala.id, {x: b.x - 20, y: b.y})
    g.put(ala, home.x - 2, home.y)
    ala.money = 10_000
    runOver(g.game, ala, 0, 9)
    expect(ala.money).toBe(9680)
    expect(distance(ala.x, ala.y, home.x, home.y)).toBeLessThan(4)
  })

  it('komisariat: auta w okolicy nikt nie ukradnie, a dalej już tak', () => {
    const b = place(g, 'komisariat', ola.id)
    const car = (x: number, y: number): number => {
      const id = g.world.newId()
      g.world.addAuto({
        id,
        type: 'maluch',
        color: '#fff',
        plate: `KR ${id}`,
        owner: ola.id,
        x,
        y,
        angle: 0,
        v: 0,
        fuel: 0.5,
        driver: null,
        siren: false
      })
      g.put(ala, Math.floor(x), Math.floor(y))
      return id
    }
    expect(g.refusal(ala, {t: 'ukradnij', auto: car(b.x - 3.5, b.y + 0.5)})).toMatch(/komisariatu/)
    const reach = buildingType('komisariat').effect!.reach
    expect(g.game.act(ala.id, {t: 'ukradnij', auto: car(b.x - reach - 4.5, b.y + 0.5)}).ok).toBe(true)
  })

  it('obserwatorium odkrywa kawałek mapy, a za cudze oczy nie ma nagrody za zwiedzanie', () => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    // Pierwszy budynek znajduje miejsce, więc drugi stawia się już w odkrytej okolicy
    raise(g, ala, 'kaplica', {x: town.x + 6, y: town.y})
    const before = ala.explored.length
    g.sent.length = 0
    raise(g, ala, 'obserwatorium', {x: town.x + 6, y: town.y})
    // Mapa rozwija się od środka, po kawałku na takt
    g.run(1)
    const soon = ala.explored.length
    g.run(15)
    expect(ala.explored.length).toBeGreaterThan(soon)
    const {reach} = buildingType('obserwatorium').effect!
    expect(ala.explored.length - before).toBeGreaterThan((Math.PI * reach ** 2) / 32 ** 2 / 2)
    expect(toasts(ala).some(t => t.startsWith('Nowe kawałki na mapie'))).toBe(true)
    expect(new Set(ala.explored).size).toBe(ala.explored.length)
  })

  it('własna szkoła podnosi doświadczenie z czynszu tylko z domów w zasięgu', () => {
    const school = place(g, 'liceum', ala.id)
    const near = place(g, 'dom', ala.id, {x: school.x - 6, y: school.y})
    near.people = buildingType('dom').housing!
    // Szkoła też zarabia, ale sama siebie nie uczy
    const {power} = buildingType('liceum').effect!
    const taught = incomeOf(g.game, near) / (incomeOf(g.game, near) + incomeOf(g.game, school))
    const alone = schooling(g.game, ala)
    expect(alone).toBeCloseTo(1 + power * taught)
    const far = place(g, 'dom', ala.id, {x: school.x - 70, y: school.y})
    far.people = near.people
    expect(schooling(g.game, ala)).toBeGreaterThan(1)
    expect(schooling(g.game, ala)).toBeLessThan(alone)
    expect(schooling(g.game, ola)).toBe(1)
  })

  it('poczta główna skraca drogę paczki', () => {
    const shop = place(g, 'dyskont', ola.id)
    const home = place(g, 'papowka', ala.id, {x: shop.x - 40, y: shop.y})
    ala.items.telefon = 1
    ala.money = 1000
    visit(g, ala, shop)
    // Kurier jedzie też przez pogodę, więc skrót liczy się od czasu na dziś, a nie od czasu przy bezchmurnym niebie
    const sky = skutek('kurier', g.world.biome(home.x, home.y), g.game.time)
    const full = deliveryMs(distance(shop.x, shop.y, home.x, home.y), sky)
    const ms = (): number => {
      const {id} = g.do(ala, {t: 'zamow', shop: shop.id, item: 'kawa', count: 1, to: home.id})
      return g.world.deliveries.get(id!)!.arrives - g.now
    }
    expect(ms()).toBeCloseTo(full, -2)
    place(g, 'pocztaglowna', null, {x: home.x - 8, y: home.y})
    expect(ms()).toBeCloseTo(full * (1 - buildingType('pocztaglowna').effect!.power), -2)
  })

  it('palmiarnia i szkółka palą w piecu, a bez opału nic się nie psuje', () => {
    const b: Building = place(g, 'palmiarnia', ola.id)
    b.staff = 1
    b.stock = {wegiel: 1}
    stepIndustry(g.game, 5)
    expect(b.stock.wegiel).toBeCloseTo(1 - (buildingType('palmiarnia').rate! / 60) * 5)
    for (let i = 0; i < 30; i++) stepIndustry(g.game, 5)
    expect(b.stock.wegiel).toBeCloseTo(0)
  })
})

describe('skutki na torach', () => {
  let trains: Train[]
  let stations: Station[]
  let at: {x: number; y: number}
  beforeEach(() => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    at = steps.flatSpot(g, 3, {x: town.x, y: town.y + 40})
    layLine(g, ala.id, town.id, at.x, at.y, ['sa133', 'sa133'])
    trains = [...g.world.trains.values()].filter(t => t.name === 'Pomiar')
    stations = [...g.world.stations.values()].filter(s => s.name === 'Linia')
  })

  it('technikum wychowuje tańszych maszynistów, ale tylko dla swojego właściciela', () => {
    const [t, s] = [trains[0]!, stations[0]!]
    const pay = (): number => payOut(g.game, t, s, 10_000)
    const plain = pay()
    place(g, 'technikum', ola.id, {x: s.x, y: s.y + 6})
    expect(pay()).toBe(plain)
    place(g, 'technikum', ala.id, {x: s.x, y: s.y + 6})
    const {power} = buildingType('technikum').effect!
    expect(pay() / plain).toBeCloseTo((1 - DRIVER_SHARE * (1 - power)) / (1 - DRIVER_SHARE), 3)
  })

  it('remiza szybciej sprząta kraksę, ale dźwig i tak musi dojechać', () => {
    const crash = (): number => {
      const [a, b] = trains as [Train, Train]
      const v = 10
      for (const [t, x, d] of [
        [a, LINE / 2 - 2, 2],
        [b, LINE / 2 + 2, 6]
      ] as const) {
        t.motion = {x: at.x + x, y: at.y, dirs: Array(6).fill(d), seg: 6, d: 0.5, v, target: v, acc: 1, brake: 3}
        t.status = 'jazda'
      }
      collide(g.game, a, {foe: b, at: 0, v: v * 2, how: 'czolo', spot: {x: at.x + LINE / 2, y: at.y, angle: 0}})
      expect(a.status).toBe('wykolejony')
      return a.waitUntil - g.now
    }
    const plain = crash()
    expect(plain).toBeGreaterThanOrEqual(wreckMs(0))
    place(g, 'straz', null, {x: at.x + LINE / 2, y: at.y + 6})
    const quick = crash()
    expect(quick).toBeLessThan(plain)
    expect(quick).toBeGreaterThanOrEqual(12_000)
  })
})
