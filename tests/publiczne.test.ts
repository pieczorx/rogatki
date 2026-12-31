import {beforeEach, describe, expect, it} from 'vitest'
import {MODELE_PUBLICZNE} from '../src/client/render/models/budynki/publiczne.ts'
import {collide} from '../src/server/sim/kraksy.ts'
import {stepIndustry} from '../src/server/sim/industry.ts'
import {payOut} from '../src/server/sim/passengers.ts'
import {effectOf, schooling} from '../src/server/sim/skutki.ts'
import {runOver} from '../src/server/sim/wypadki.ts'
import {incomeOf, usualIncome} from '../src/server/sim/ziemia.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {DRIVER_SHARE} from '../src/shared/balance.ts'
import {PUBLICZNE} from '../src/shared/catalog/budynki/publiczne.ts'
import {BUILDING_LIST, buildingType, type EffectKind} from '../src/shared/catalog/buildings.ts'
import {CHUNK, distance} from '../src/shared/geo.ts'
import {courierMs, deliveryMs} from '../src/shared/handel.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {farFrom} from '../src/shared/jazda.ts'
import {VIEW} from '../src/shared/protocol.ts'
import {wreckMs} from '../src/shared/semafory.ts'
import {effectAt, effectText, isOpen, type Standing, strongest, theftBan} from '../src/shared/skutki-budynkow.ts'
import {layLine, LINE, raise, TestGame} from './pomoc.ts'
import {steps} from './sklepy-pomoc.ts'
import {skutek} from '../src/shared/skutki.ts'

const {visit} = steps
/** Budynek od razu z ludźmi w środku */
const place = (...how: Parameters<typeof steps.addShop>): Building => Object.assign(steps.addShop(...how), {staff: 1})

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
  const standing = (type: string, x: number, owner: number | null = null, staff = 1): Standing => ({type, x, y: 0, owner, staff})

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

  it('gdzie nikt nie pracuje, tam nic się nie dzieje, a panel pokazuje wtedy zero pracowników', () => {
    for (const {id, jobs, effect} of BUILDING_LIST) {
      if (!effect) continue
      for (const staff of [0, 0.02, 0.05, 0.5, 1]) {
        const open = !jobs || Math.round(jobs * staff) > 0
        expect(isOpen({type: id, staff}), `${id} ${staff}`).toBe(open)
        expect(effectAt(effect.kind, 0.5, 0.5, [standing(id, 0, null, staff)]) > 0, `${id} ${staff}`).toBe(open)
      }
      // Przeglądarka zera nie dostaje
      expect(isOpen({type: id})).toBe(!jobs)
    }
    const b = place(g, 'liceum', ala.id)
    b.staff = 0
    expect(g.do(ala, {t: 'budynek-info', id: b.id}).building!.people).toBe(0)
    expect(g.game.buildingInfo(b).staff).toBeUndefined()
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
    // Przeglądarka zna tylko budynki z okolicy i na nich liczy to samo
    const button = (id: number): string | null => {
      const a = g.world.autos.get(id)!
      return theftBan(
        a.x,
        a.y,
        [...g.world.buildings.values()].map(o => g.game.buildingInfo(o))
      )
    }
    const near = car(b.x - 3.5, b.y + 0.5)
    expect(button(near)).toMatch(/komisariatu/)
    expect(g.refusal(ala, {t: 'ukradnij', auto: near})).toBe(button(near))
    const {reach} = buildingType('komisariat').effect!
    // Podpowiedź musi widzieć komisariat, zanim auto znajdzie się w jego zasięgu
    expect(reach + buildingType('komisariat').size).toBeLessThan(VIEW * CHUNK)
    const far = car(b.x - reach - 4.5, b.y + 0.5)
    expect(button(far)).toBeNull()
    expect(g.game.act(ala.id, {t: 'ukradnij', auto: far}).ok).toBe(true)
  })

  it('pusty komisariat nikogo nie pilnuje', () => {
    const b = place(g, 'komisariat', ola.id)
    b.staff = 0
    expect(theftBan(b.x - 3.5, b.y, [g.game.buildingInfo(b)])).toBeNull()
    expect(effectOf(g.game, 'ochrona', b.x - 3.5, b.y)).toBe(0)
  })

  it('obserwatorium odkrywa kawałek mapy, a za cudze oczy nie ma nagrody za zwiedzanie', () => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    // Pierwszy budynek znajduje miejsce, więc drugi stawia się już w odkrytej okolicy
    raise(g, ala, 'kaplica', {x: town.x + 6, y: town.y})
    const before = ala.explored.length
    g.sent.length = 0
    const b = raise(g, ala, 'obserwatorium', {x: town.x + 6, y: town.y})
    // Dopóki nikt nie pracuje, nikt też nie patrzy przez lunetę
    expect(b.staff).toBe(0)
    g.game.step()
    expect(ala.explored.length).toBe(before)
    const [money, walked] = [ala.money, ala.stats.odkryte]
    expect(g.run(60, () => b.surveyed)).toBe(true)
    const {reach} = buildingType('obserwatorium').effect!
    expect(ala.explored.length - before).toBeGreaterThan((Math.PI * reach ** 2) / 32 ** 2 / 2)
    expect(toasts(ala).some(t => t.startsWith('Nowe kawałki na mapie'))).toBe(true)
    expect(new Set(ala.explored).size).toBe(ala.explored.length)
    expect(ala.stats.odkryte).toBe(walked)
    expect(ala.money - money).toBeLessThan(1000)
    // Kawałki przychodzą pojedynczo, a nie całym kołem naraz
    expect(Math.max(...g.events('odkryte').map(([, keys]) => keys.length))).toBe(1)
  })

  it('odkrywanie mapy przeżywa restart serwera i niczego nie liczy dwa razy', () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    ala = g.join('ala')
    const b = place(g, 'obserwatorium', ala.id)
    const before = ala.explored.length
    g.run(60, () => ala.explored.length >= before + 5)
    const half = ala.explored.length
    expect(b.surveyed).toBeUndefined()
    g.world.save()

    const again = new TestGame(store)
    const [saved, me] = [again.world.buildings.get(b.id)!, again.world.players.get(ala.id)!]
    expect(me.explored.length).toBe(half)
    // Właściciela nie ma w grze, a luneta kręci się dalej
    expect(again.run(60, () => saved.surveyed)).toBe(true)
    expect(me.explored.length).toBeGreaterThan(half + 30)
    expect(new Set(me.explored).size).toBe(me.explored.length)
    again.world.save()

    // Skończona praca nie zaczyna się od nowa
    expect(new TestGame(store).world.lookouts.size).toBe(0)
  })

  it('zburzone w połowie obserwatorium przestaje odkrywać', () => {
    const b = place(g, 'obserwatorium', ala.id)
    const before = ala.explored.length
    g.run(60, () => ala.explored.length >= before + 5)
    g.world.removeBuilding(b)
    const half = ala.explored.length
    g.run(3)
    expect(ala.explored.length).toBe(half)
  })

  it('własna szkoła podnosi doświadczenie z czynszu tylko z domów w zasięgu', () => {
    const school = place(g, 'liceum', ala.id)
    const near = place(g, 'dom', ala.id, {x: school.x - 6, y: school.y})
    near.people = buildingType('dom').housing!
    // Szkoła też zarabia, ale sama siebie nie uczy
    const {power} = buildingType('liceum').effect!
    const taught = incomeOf(g.game, near) / (incomeOf(g.game, near) + incomeOf(g.game, school))
    const premium = (p: Player): number => schooling(g.game, p, incomeOf)
    const alone = premium(ala)
    expect(alone).toBeCloseTo(1 + power * taught)
    const far = place(g, 'dom', ala.id, {x: school.x - 70, y: school.y})
    far.people = near.people
    expect(premium(ala)).toBeGreaterThan(1)
    expect(premium(ala)).toBeLessThan(alone)
    expect(premium(ola)).toBe(1)
    school.staff = 0
    expect(premium(ala)).toBe(1)
  })

  it('szkoła uczy też przez noc: czynsz pod nieobecność daje samą jej premię', () => {
    const home = place(g, 'dom', ala.id)
    home.people = buildingType('dom').housing!
    const night = (): {xp: number; paid: number} => {
      const {xp, money} = ala
      g.game.leave(ala.id)
      g.now += 3 * 60 * 60_000
      g.game.step()
      g.join('ala')
      return {xp: ala.xp - xp, paid: ala.money - money}
    }
    const plain = night()
    expect(plain.paid).toBeGreaterThan(0)
    expect(plain.xp).toBe(0)
    const school = place(g, 'liceum', ala.id, {x: home.x + 6, y: home.y})
    const taught = night()
    expect(taught.xp).toBeCloseTo((taught.paid / 25) * (schooling(g.game, ala, usualIncome) - 1))
    expect(taught.xp).toBeGreaterThan(0)
    school.staff = 0
    expect(night().xp).toBe(0)
  })

  it('poczta główna skraca drogę paczki', () => {
    const shop = place(g, 'dyskont', ola.id)
    const home = place(g, 'papowka', ala.id, {x: shop.x - 40, y: shop.y})
    ala.items.telefon = 1
    ala.money = 1000
    g.put(ala, shop.x, shop.y - 1)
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

  it('telefon pokazuje dokładnie taki czas dostawy, jaki naprawdę wyjdzie: z pocztą i bez, w deszczu i bez deszczu', () => {
    const shop = place(g, 'dyskont', ola.id)
    const home = place(g, 'papowka', ala.id, {x: shop.x - 40, y: shop.y})
    ala.items.telefon = 1
    ala.money = 10_000
    g.put(ala, shop.x, shop.y - 1)
    visit(g, ala, shop)
    const land = g.world.biome(home.x, home.y)
    const skyAt = (t: number): number => skutek('kurier', land, t)
    const waitFor = (ok: (sky: number) => boolean): void => {
      for (let i = 0; !ok(skyAt(g.now)); i++) {
        if (i > 20_000) throw new Error('Pogoda się nie zmienia')
        g.now += 10 * 60_000
      }
      g.game.step()
    }
    /** To samo, co liczy ekran sklepu w telefonie, z tego, co telefon dostał */
    const shown = (): number => {
      const phone = g.do(ala, {t: 'telefon'}).phone!
      return courierMs(
        phone.shops.find(s => s.id === shop.id)!,
        phone.homes.find(h => h.id === home.id)!,
        land,
        g.game.time
      )
    }
    const real = (): number => {
      const {id} = g.do(ala, {t: 'zamow', shop: shop.id, item: 'kawa', count: 1, to: home.id})
      const d = g.world.deliveries.get(id!)!
      g.world.removeDelivery(d)
      return d.arrives - g.game.time
    }
    const times: number[] = []
    const both = (): void => {
      times.push(shown())
      expect(real()).toBe(times.at(-1))
    }
    waitFor(sky => sky === 1)
    both()
    waitFor(sky => sky < 0.95)
    both()
    const post = place(g, 'pocztaglowna', null, {x: home.x - 8, y: home.y})
    both()
    waitFor(sky => sky === 1)
    both()
    const [dry, wet, wetPost, dryPost] = times as [number, number, number, number]
    expect(wet).toBeGreaterThan(dry)
    expect(wetPost).toBeLessThan(wet)
    expect(dryPost).toBeLessThan(dry)
    post.staff = 0
    both()
    expect(times.at(-1)).toBe(dry)
  })

  it('palmiarnia i szkółka palą w piecu, a bez opału nic się nie psuje', () => {
    const b: Building = place(g, 'palmiarnia', ola.id)
    b.staff = 1
    b.stock = {wegiel: 1}
    stepIndustry(g.game, 5)
    expect(b.stock.wegiel).toBeCloseTo(1 - (buildingType('palmiarnia').rate! / 60) * 5)
    for (let i = 0; i < 30; i++) stepIndustry(g.game, 5)
    expect(b.stock.wegiel ?? 0).toBeCloseTo(0)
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
