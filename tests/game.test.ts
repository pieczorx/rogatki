import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach, describe, expect, it} from 'vitest'
import {refit, specOf} from '../src/server/sim/trains.ts'
import {Store} from '../src/server/store.ts'
import {PRICE_MAX, PROTECTION_MS, START_MONEY, xpForLevel} from '../src/shared/balance.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {distance, tileKey} from '../src/shared/geo.ts'
import {headTile} from '../src/shared/motion.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const onboard = (groups: {count: number}[]): number => groups.reduce((sum, g) => sum + g.count, 0)
/** Pieniądze w całym świecie */
const wealth = (g: TestGame): number => [...g.world.players.values()].reduce((sum, p) => sum + p.money, 0)

describe('pierwsza linia', () => {
  it.each([1, 7, 2026, 5, 88])('nową osobę stać na tor i dwa przystanki bez mostów, ziarno %i', seed => {
    const g = new TestGame(new Store(':memory:'), seed)
    const p = g.join('ala')
    const line = firstLine(g, p)
    expect(p.money).toBeGreaterThanOrEqual(0)
    expect(line.a.town).toBe(line.from.id)
    expect(line.b.town).toBe(line.to.id)
  })

  it('drezyna wozi ludzi i zarabia, a druga osoba widzi to na żywo', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const other = g.join('olek')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    const before = p.money
    expect(g.world.players.get(other.id)).toBe(other)

    g.do(p, {t: 'wsiadz', train: t.id})
    expect(g.run(120, () => onboard(t.groups) >= 2)).toBe(true)
    // Przystanek jest na końcu toru, więc drezyna musi umieć ruszyć w stronę drugiej wsi
    const goal = line.b
    const start = headTile(t.motion)
    g.game.drive(p.id, {throttle: 1, steer: 0})
    g.run(3)
    if (distance(headTile(t.motion).x, headTile(t.motion).y, start.x, start.y) < 1.5) {
      g.game.drive(p.id, {throttle: -1, steer: 0})
      g.run(3)
      g.do(p, {t: 'zawroc'})
      g.game.drive(p.id, {throttle: 1, steer: 0})
    }
    const arrived = g.run(180, () => {
      const head = headTile(t.motion)
      if (distance(head.x, head.y, goal.x, goal.y) < 2) g.game.drive(p.id, {throttle: -1, steer: 0})
      return t.motion.v === 0 && distance(head.x, head.y, goal.x, goal.y) < 3
    })
    expect(arrived).toBe(true)
    expect(g.run(20, () => (p.stats.pasazerowie ?? 0) >= 2)).toBe(true)
    g.run(3)
    expect(p.money).toBeGreaterThan(before)
    expect(p.stats.zarobek).toBeGreaterThan(0)
    // Gracz jedzie razem z pociągiem
    expect(distance(p.x, p.y, goal.x, goal.y)).toBeLessThan(5)
    expect(g.events('efekt').some(([, e]) => e.t === 'zarobek' && e.amount > 0)).toBe(true)
  })
})

describe('maszynista', () => {
  const setup = () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 5
    p.money = 50_000
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    return {g, p, line, t}
  }

  it('sam kursuje w obie strony i zatrzymuje się przy peronie', () => {
    const {g, p, line, t} = setup()
    const visits: number[] = []
    g.run(400, () => {
      const head = headTile(t.motion)
      if (t.status !== 'stacja') return
      const here = [line.a, line.b].find(s => s.x === head.x && s.y === head.y)
      if (here && visits.at(-1) !== here.id) visits.push(here.id)
    })
    expect(visits.length).toBeGreaterThanOrEqual(4)
    expect(visits.slice(0, 4).every((id, i) => i === 0 || id !== visits[i - 1])).toBe(true)
    expect(p.stats.pasazerowie).toBeGreaterThan(10)
    expect(t.earned).toBeGreaterThan(0)
  })

  it('nie wozi więcej ludzi, niż ma miejsc', () => {
    const {g, t} = setup()
    let most = 0
    g.run(200, () => void (most = Math.max(most, onboard(t.groups))))
    expect(most).toBeGreaterThan(0)
    expect(most).toBeLessThanOrEqual(specOf(t).seats)
  })

  it('gdy ktoś rozbierze tor, staje i mówi dlaczego, a po naprawie rusza', () => {
    const {g, p, line, t} = setup()
    const gap = line.path[Math.floor(line.path.length / 2)]!
    g.run(60, () => distance(headTile(t.motion).x, headTile(t.motion).y, line.a.x, line.a.y) < 3 && t.motion.v === 0)
    g.put(p, gap.x, gap.y)
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: [[gap.x, gap.y]]})
    expect(g.run(120, () => t.status === 'brak-trasy')).toBe(true)
    expect(t.motion.v).toBe(0)
    g.do(p, {t: 'tor', layer: 'rail', path: line.path.map(q => [q.x, q.y])})
    expect(g.run(30, () => t.status === 'jazda')).toBe(true)
  })

  it('pod nieobecność właściciela jeździ, ale po ośmiu godzinach zjeżdża na bocznicę', () => {
    const {g, p, t} = setup()
    g.game.leave(p.id)
    const before = t.earned
    g.run(200)
    expect(t.earned).toBeGreaterThan(before)
    g.now += 9 * 60 * 60 * 1000
    expect(g.run(60, () => t.status === 'bocznica')).toBe(true)
  })
})

describe('przejazd kolejowy', () => {
  it('pierwszy kurs ma bohatera na torach, a trąbienie go przegania', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    g.do(p, {t: 'wsiadz', train: t.id})
    g.game.drive(p.id, {throttle: 1, steer: 0})
    // Droga w poprzek toru, daleko przed pociągiem
    p.level = 5
    p.money = 5000
    const spot = line.path.slice(8, -3).find(q => {
      const mask = g.world.rail(q.x, q.y)
      // Droga idzie na północ i południe, więc wystarczy tor w poprzek albo na skos
      const [dx, dy] = [0, 1]
      if (![0b01000100, 0b00100010, 0b10001000].includes(mask)) return false
      return g.game.act(p.id, {t: 'droga', path: [-1, 0, 1].map(i => [q.x + dx * i, q.y + dy * i])}).ok
    })
    expect(spot).toBeDefined()
    expect(g.world.crossings.has(tileKey(spot!.x, spot!.y))).toBe(true)
    if (!g.run(60, () => g.world.obstacles.size > 0)) {
      g.game.drive(p.id, {throttle: -1, steer: 0})
      g.run(5)
      g.do(p, {t: 'zawroc'})
      g.game.drive(p.id, {throttle: 1, steer: 0})
      expect(g.run(60, () => g.world.obstacles.size > 0)).toBe(true)
    }
    const honkUntilClear = (): void => {
      for (let i = 0; i < 5 && g.world.obstacles.size; i++) {
        g.game.honk(p.id)
        g.run(1.2)
      }
    }
    honkUntilClear()
    expect(p.stats.uratowani ?? 0).toBeGreaterThanOrEqual(1)
  })

  it.each([0, 1])('od wjazdu pod szlaban do pociągu mijają co najmniej cztery sekundy, pociąg %i', i => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    const fastest = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction === 'spalinowy').toSorted((a, b) => b.speed - a.speed)[0]!
    if (i) t.cars = [{type: fastest.id}]
    refit(t)
    const spot = line.path[Math.floor(line.path.length * 0.7)]!
    g.world.addCrossing({x: spot.x, y: spot.y, category: 'D', sign: false, owner: p.id, accidents: 0})
    g.do(p, {t: 'wsiadz', train: t.id})
    g.game.drive(p.id, {throttle: 1, steer: 0})
    if (!g.run(20, () => distance(headTile(t.motion).x, headTile(t.motion).y, line.a.x, line.a.y) > 4)) {
      g.do(p, {t: 'zawroc'})
      g.game.drive(p.id, {throttle: 1, steer: 0})
    }
    expect(g.run(60, () => g.world.obstacles.size > 0)).toBe(true)
    const seen = g.now
    // Sam z siebie nie ucieknie przed końcem próby
    for (const o of g.world.obstacles.values()) o.until = Infinity
    expect(g.run(60, () => t.status === 'zderzenie')).toBe(true)
    expect(g.now - seen).toBeGreaterThan(4000)
  })

  it('zderzenie to postój i rachunek, ale pociąg jedzie dalej', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.money = 5000
    p.level = 3
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    const middle = line.path[Math.floor(line.path.length / 2)]!
    const money = p.money
    g.world.obstacles.set(tileKey(middle.x, middle.y), {...middle, kind: 'auto', variant: 1, nerve: 99, until: g.now + 9e6, by: null})
    expect(g.run(120, () => t.status === 'zderzenie')).toBe(true)
    expect(p.money).toBeLessThan(money + t.earned)
    expect(g.world.obstacles.size).toBe(0)
    expect(g.events('efekt').some(([, e]) => e.t === 'bum')).toBe(true)
    expect(g.run(20, () => t.status === 'jazda')).toBe(true)
  })
})

describe('pieniądze', () => {
  it('odmowa niczego nie zabiera i niczego nie buduje', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    p.money = 5
    const before = JSON.stringify([...g.world.stations.values()])
    expect(g.refusal(p, {t: 'ulepsz-stacje', id: line.a.id})).toMatch(/Brakuje/)
    expect(g.refusal(p, {t: 'zatrudnij', train: 1, stops: [line.a.id, line.b.id]})).toMatch(/poziomu/)
    expect(p.money).toBe(5)
    expect(JSON.stringify([...g.world.stations.values()])).toBe(before)
  })

  it('budowanie i burzenie w kółko nie zarabia', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    p.money = 10_000
    // Nagrody za cele są jednorazowe, a tu chodzi o samą cenę i zwrot
    p.goal = 99
    const free = line.path[4]!
    g.put(p, free.x, free.y)
    g.do(p, {t: 'zburz-stacje', id: line.a.id})
    const before = p.money
    const all = line.path.slice(0, Math.floor(line.path.length / 2)).map(q => [q.x, q.y] as [number, number])
    for (let i = 0; i < 3; i++) {
      g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: all})
      g.do(p, {t: 'tor', layer: 'rail', path: all})
    }
    expect(p.money).toBeLessThan(before)
  })

  it('wykup miasta przenosi pieniądze, a nie tworzy ich, i nie zabiera ostatniego miasta', () => {
    const g = new TestGame()
    const seller = g.join('ala')
    const buyer = g.join('olek')
    const [first, second] = [...g.world.towns.values()]
    for (const p of [seller, buyer]) p.money = 100_000
    for (const t of [first!, second!]) {
      g.put(seller, t.x, t.y)
      g.do(seller, {t: 'kup-miasto', town: t.id, price: g.game.townPrice(t)!})
    }
    g.do(seller, {t: 'cena-miasta', town: first!.id, factor: PRICE_MAX})
    g.put(buyer, first!.x, first!.y)
    expect(g.refusal(buyer, {t: 'kup-miasto', town: first!.id, price: 1e6})).toMatch(/ochroną/)
    g.now += PROTECTION_MS + 1000
    g.run(0.1)
    const price = g.game.townPrice(first!)!
    expect(g.refusal(buyer, {t: 'kup-miasto', town: first!.id, price: Math.floor(price * 0.9)})).toMatch(/wzrosła/)
    const total = wealth(g)
    // Panel pokazuje cenę sprzed paru sekund, a miasto rośnie cały czas
    const money = buyer.money
    g.do(buyer, {t: 'kup-miasto', town: first!.id, price: price - 5})
    expect(money - buyer.money).toBe(price - 5)
    expect(first!.owner).toBe(buyer.id)
    expect(wealth(g)).toBe(total)
    g.now += PROTECTION_MS + 1000
    g.run(0.1)
    expect(g.game.townPrice(second!)).toBeNull()
  })

  it('miasto rośnie od przyjezdnych', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 5
    p.money = 50_000
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    const people = line.from.population + line.to.population
    const houses = g.world.buildings.size
    g.run(900)
    expect(line.from.population + line.to.population).toBeGreaterThan(people + 5)
    expect(g.world.buildings.size).toBeGreaterThan(houses)
  })
})

describe('zapis', () => {
  const folders: string[] = []
  afterEach(() => {
    for (const f of folders.splice(0)) rmSync(f, {recursive: true, force: true})
  })

  it('po restarcie serwera wszystko jest na swoim miejscu, a pociąg jedzie dalej', () => {
    const folder = mkdtempSync(join(tmpdir(), 'rogatki-'))
    folders.push(folder)
    const path = join(folder, 'swiat.db')
    const store = new Store(path)
    const g = new TestGame(store)
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 5
    p.xp = xpForLevel(5)
    p.money = 50_000
    g.do(p, {t: 'kup-miasto', town: line.from.id, price: 1e6})
    g.do(p, {t: 'nazwij-miasto', town: line.from.id, name: 'Nowa Łódź'})
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    g.run(33)
    g.world.touch('pociag', t)
    g.game.leave(p.id)
    g.world.save()
    expect(g.world.unsaved).toBe(0)
    const kinds = ['towns', 'buildings', 'stations', 'trains', 'crossings', 'players'] as const
    const dump = (w: TestGame['world']): string =>
      JSON.stringify(kinds.map(k => [...w[k].values()].sort((a, b) => ('id' in a && 'id' in b ? a.id - b.id : 0))))
    const before = dump(g.world)
    const rails = line.path.map(q => g.world.tileRecord(q.x, q.y))
    store.close()

    const again = new TestGame(new Store(path), 999)
    again.now = g.now
    expect(again.world.gen.seed).toBe(1)
    expect(dump(again.world)).toBe(before)
    expect(line.path.map(q => again.world.tileRecord(q.x, q.y))).toEqual(rails)
    expect(again.world.trackOwner(line.path[3]!.x, line.path[3]!.y)).toBe(p.id)

    const back = again.join('ala')
    expect(back.id).toBe(p.id)
    expect(back.money).toBe(p.money)
    expect(again.world.towns.get(line.from.id)!.name).toBe('Nowa Łódź')
    const train = again.world.trains.get(t.id)!
    const earned = train.earned
    again.run(200)
    expect(train.earned).toBeGreaterThan(earned)
    // Nowe rzeczy nie dostają numerów, które ktoś już ma
    expect(again.world.newId()).toBeGreaterThan(Math.max(...again.world.buildings.keys(), ...again.world.trains.keys()))
    again.world.store.close()
  })

  it('nieudany zapis nie gubi zmian', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store)
    g.join('ala')
    const waiting = g.world.unsaved
    const save = store.save.bind(store)
    store.save = () => {
      throw new Error('dysk pełny')
    }
    expect(() => g.world.save()).toThrow('dysk pełny')
    expect(g.world.unsaved).toBe(waiting)
    store.save = save
    g.world.save()
    expect(g.world.unsaved).toBe(0)
  })
})

describe('gracz', () => {
  it('ten sam klucz to ta sama postać, a nowa osoba pojawia się przy ostatnio założonym mieście', () => {
    const g = new TestGame()
    const p = g.join('ala')
    expect(p.money).toBe(START_MONEY)
    g.game.leave(p.id)
    expect(g.join('ala').id).toBe(p.id)

    p.level = 5
    p.money = 50_000
    const spots = Array.from({length: 4000}, (_, i) => ({x: (i % 80) * 4 - 160, y: Math.floor(i / 80) * 6 - 150}))
    const spot = spots.find(q => {
      g.put(p, q.x, q.y)
      return g.game.act(p.id, {t: 'zaloz-miasto', x: q.x, y: q.y, name: 'Rogatkowo'}).ok
    })
    expect(spot).toBeDefined()
    const fresh = g.join('nowy')
    expect(distance(fresh.x, fresh.y, spot!.x, spot!.y)).toBeLessThan(15)
  })

  it('nie przejdzie przez wodę ani skałę i nie teleportuje się', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const {x, y} = p
    g.game.walk(p.id, x + 60, y, true)
    expect(p.x).toBe(x)
    g.game.walk(p.id, Number.NaN, y, true)
    expect(p.x).toBe(x)
    g.run(0.5)
    g.game.walk(p.id, x + 0.5, y, true)
    expect(p.x).toBe(x + 0.5)
  })

  it('popsuta wiadomość dostaje odmowę, a świat gra dalej', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const bad = [
      {t: 'tor', path: 'x'},
      {t: 'tor', layer: 'rail', path: [[1.5, 'a']]},
      {t: 'stacja', x: 1e99, y: 0},
      {t: 'nie-ma'},
      null,
      {t: 'zatrudnij', train: 1}
    ]
    for (const action of bad) expect(g.game.act(p.id, action as never)).toMatchObject({ok: false})
    g.run(1)
  })
})
