import {say} from '../src/shared/i18n/tlumacz.ts'
import {describe, expect, it} from 'vitest'
import {POLKI} from '../src/client/ui/budynki.ts'
import {incomeOf, totalIncome} from '../src/server/sim/ziemia.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Town} from '../src/server/types.ts'
import {fare, REFUND} from '../src/shared/balance.ts'
import {BUILDING_LIST, type BuildingType, buildingType, BUILDINGS} from '../src/shared/catalog/buildings.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {fullIncome, paybackMinutes, tradeOf} from '../src/shared/czynsz.ts'
import {distance, DX, DY, type Point, SIDES, tileKey, tileOf, toChunk} from '../src/shared/geo.ts'
import {GOALS} from '../src/shared/goals.ts'
import {DEPOT_ROOM} from '../src/shared/handel.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {DEED_MS, landPrice, plotAt, plotCorner, plotLimit, plotsUnder, priceOf, RENEW_MS, sellable} from '../src/shared/ziemia.ts'
import {firstLine, raise, TestGame} from './pomoc.ts'

/** Budynki, których nie ma jeszcze w katalogu: wieża na czterech nogach i coś, co wymaga towaru */
const add = (type: BuildingType): void => void (BUILDINGS as Map<string, BuildingType>).set(type.id, type)
add({
  id: 'proba-wieza',
  name: 'Wieża próbna',
  group: 'cud',
  size: 4,
  plan: ['#..#', '....', '....', '#..#'],
  price: 9000,
  level: 1,
  visitors: 20,
  joke: ''
})
add({id: 'proba-stal', name: 'Dom ze stali', group: 'dom', size: 1, price: 100, level: 1, housing: 4, materials: {stal: 5}, joke: ''})

function start(seed = 1): {g: TestGame; p: Player; t: Town} {
  const g = new TestGame(new Store(':memory:'), seed)
  const p = g.join('ala')
  p.goal = 999
  return {g, p, t: g.world.towns.get(g.world.spawnTown!)!}
}

/** Działki gminy bez chat, od najbliższej rynku */
const freePlots = (g: TestGame, t: Town): number[] =>
  Array.from({length: 13 * 13}, (_, i) => plotAt(t.x + ((i % 13) - 6) * 4, t.y + (Math.floor(i / 13) - 6) * 4))
    .filter(plot => sellable(g.world, plot) && !g.world.buildingsOn(plot).length && !g.world.parcel(plot))
    .sort((a, b) => Math.hypot(plotCorner(a).x - t.x, plotCorner(a).y - t.y) - Math.hypot(plotCorner(b).x - t.x, plotCorner(b).y - t.y))

const visit = (g: TestGame, p: Player, plot: number): void => {
  const o = plotCorner(plot)
  g.put(p, o.x, o.y)
}
const buy = (g: TestGame, p: Player, plot: number): number => {
  visit(g, p, plot)
  const price = priceOf(g.world, plot)!
  g.do(p, {t: 'kup-dzialke', plot, price})
  return price
}

describe('działki', () => {
  it('pustą kupuje się po cenie z ziarna, a z chatą drożej o tę chatę', () => {
    const {g, p, t} = start()
    const [plot] = freePlots(g, t)
    visit(g, p, plot!)
    const price = landPrice(g.world.gen, plot!)
    const money = p.money
    expect(g.refusal(p, {t: 'kup-dzialke', plot: plot!, price: price - 1})).toMatch(/Cena wzrosła/)
    g.do(p, {t: 'kup-dzialke', plot: plot!, price})
    expect(p.money).toBe(money - price)
    expect(g.world.parcel(plot!)).toMatchObject({owner: p.id, until: g.game.time + DEED_MS, price: null})
    expect(g.refusal(p, {t: 'kup-dzialke', plot: plot!, price})).toMatch(/już twoja/)

    const hut = [...g.world.buildings.values()].find(b => b.town === t.id)!
    const lived = plotAt(hut.x, hut.y)
    const huts = [...g.world.buildingsOn(lived)].reduce((sum, b) => sum + buildingType(b.type).price!, 0)
    expect(priceOf(g.world, lived)).toBe(landPrice(g.world.gen, lived) + huts)
    p.money = 10_000
    buy(g, p, lived)
    expect(hut.owner).toBe(p.id)
    expect(totalIncome(g.game, p.id)).toBeGreaterThan(0)
  })

  it('cudzą da się kupić tylko, gdy jest wystawiona, a pieniądze dostaje też ktoś, kogo nie ma', () => {
    const {g, p, t} = start()
    const other = g.join('olek')
    const [plot] = freePlots(g, t)
    buy(g, p, plot!)
    visit(g, other, plot!)
    expect(g.refusal(other, {t: 'kup-dzialke', plot: plot!, price: 1e6})).toMatch(/nie jest na sprzedaż/)
    expect(g.refusal(other, {t: 'wystaw', plot: plot!, price: 5})).toMatch(/nie twoja/)
    g.do(p, {t: 'wystaw', plot: plot!, price: 340})
    g.game.leave(p.id)
    const before = p.money
    g.do(other, {t: 'kup-dzialke', plot: plot!, price: 340})
    expect(p.money).toBe(before + 340)
    expect(g.world.parcel(plot!)).toMatchObject({owner: other.id, price: null})
    g.sent.length = 0
    g.join('ala')
    expect(g.events('dymek').some(([, toast]) => /340/.test(say(toast.text)))).toBe(true)
  })

  it('po 30 dniach sama idzie na sprzedaż po wycenie, ale zostaje przy właścicielu, dopóki ktoś jej nie kupi', () => {
    const {g, p, t} = start()
    const home = raise(g, p, 'dom', t)
    const plot = plotAt(home.x, home.y)
    const worth = landPrice(g.world.gen, plot) + g.world.buildingsOn(plot).reduce((sum, b) => sum + buildingType(b.type).price!, 0)
    g.now += DEED_MS - 5000
    g.run(1)
    expect(g.world.parcel(plot)!.price).toBeNull()
    g.now += 6000
    g.run(1)
    expect(g.world.parcel(plot)).toMatchObject({owner: p.id, price: worth})
    expect(g.refusal(p, {t: 'wystaw', plot, price: 5})).toMatch(/przedłuż/i)
    const other = g.join('olek')
    other.money = 10_000
    buy(g, other, plot)
    expect(home.owner).toBe(other.id)
  })

  it('przedłużyć można w ostatnim tygodniu i po terminie, jedną albo wszystkie naraz', () => {
    const {g, p, t} = start()
    p.money = 5000
    const plots = freePlots(g, t).slice(0, 3)
    for (const plot of plots) buy(g, p, plot)
    expect(g.refusal(p, {t: 'przedluz', plot: plots[0]!})).toMatch(/ostatnim tygodniu/)
    g.now += DEED_MS - RENEW_MS + 60_000
    g.run(0.1)
    const until = g.world.parcel(plots[0]!)!.until
    let money = p.money
    g.do(p, {t: 'przedluz', plot: plots[0]!})
    expect(money - p.money).toBe(Math.max(5, Math.round(landPrice(g.world.gen, plots[0]!) * 0.2)))
    expect(g.world.parcel(plots[0]!)!.until).toBe(until + DEED_MS)
    g.now += RENEW_MS + 60_000
    g.run(1)
    expect(g.world.parcel(plots[1]!)!.price).toBeGreaterThan(0)
    money = p.money
    g.do(p, {t: 'przedluz', plot: null})
    expect(p.money).toBeLessThan(money)
    for (const plot of plots) {
      expect(g.world.parcel(plot)!.price).toBeNull()
      expect(g.world.parcel(plot)!.until).toBeGreaterThan(g.now + DEED_MS / 2)
    }
  })

  it('wygasanie nie przegląda wszystkich działek', () => {
    const {g, p} = start()
    for (let i = 0; i < 40_000; i++)
      g.world.setParcel({id: tileKey(2000 + (i % 200), 2000 + Math.floor(i / 200)), owner: p.id, until: g.now + DEED_MS + i, price: null})
    const from = performance.now()
    let looked = 0
    const parcel = g.world.parcels.get.bind(g.world.parcels)
    g.world.parcels.get = key => {
      looked++
      return parcel(key)
    }
    p.x = 1e4
    g.game.leave(p.id)
    g.run(5)
    expect(looked).toBeLessThan(10)
    expect(performance.now() - from).toBeLessThan(500)
  })

  it('na pierwszym poziomie trzy działki, a tory do limitu się nie liczą', () => {
    const {g, p, t} = start()
    firstLine(g, p)
    expect(g.world.land.get(p.id)!.size).toBeGreaterThan(plotLimit(1))
    p.level = 1
    p.money = 50_000
    const plots = freePlots(g, t)
    for (const plot of plots.slice(0, plotLimit(1))) buy(g, p, plot)
    visit(g, p, plots[3]!)
    expect(g.refusal(p, {t: 'kup-dzialke', plot: plots[3]!, price: 1e6})).toMatch(/najwyżej 3/)
    p.level = 2
    buy(g, p, plots[3]!)
    expect(plotLimit(10)).toBeGreaterThan(plotLimit(5) * 2)
  })
})

describe('budynki', () => {
  it('stawia się na swoim, a brakującą wolną ziemię dolicza do ceny; na cudzej nie da rady', () => {
    const {g, p, t} = start()
    const other = g.join('olek')
    const [plot, next] = freePlots(g, t)
    const spot = (n: number): Point =>
      Array.from({length: 16}, (_, i) => ({x: plotCorner(n).x + (i % 4), y: plotCorner(n).y + Math.floor(i / 4)})).find(
        q => !g.world.road(q.x, q.y) && !g.world.blocked(q.x, q.y) && isBuildable(g.world.kind(q.x, q.y))
      )!
    visit(g, p, plot!)
    let money = p.money
    g.do(p, {t: 'budynek', type: 'papowka', ...spot(plot!)})
    expect(money - p.money).toBe(160 + landPrice(g.world.gen, plot!))
    money = p.money
    g.do(p, {t: 'budynek', type: 'papowka', ...spot(plot!)})
    expect(money - p.money).toBe(160)
    visit(g, other, plot!)
    expect(g.refusal(other, {t: 'budynek', type: 'papowka', ...spot(plot!)})).toMatch(/nie jest na sprzedaż: ala/)
    expect(g.refusal(other, {t: 'budynek', type: 'kamienica', ...spot(next!)})).toMatch(/poziomu 4/)
  })

  it('daleko od wsi domu nie będzie, a blisko dom sam poszerza jej granice', () => {
    const {g, p, t} = start()
    p.money = 1e6
    p.level = 30
    const before = t.plots.length
    /** Ile działek dzieli tę od najbliższej w granicach miejscowości */
    const far = (px: number, py: number, plots: Iterable<number>): number =>
      Math.min(...[...plots].map(plot => Math.max(Math.abs(tileOf(plot).x - px), Math.abs(tileOf(plot).y - py))))
    const others = [...g.world.plots].flatMap(([plot, town]) => (town === t.id ? [] : [plot]))
    const put = (away: number): string | null => {
      for (let px = -20; px < 40; px++) {
        for (let py = -30; py < 20; py++) {
          if (far(px, py, t.plots) !== away || far(px, py, others) < 4) continue
          const [x, y] = [px * 4 + 1, py * 4 + 1]
          g.put(p, x, y)
          const r = g.game.act(p.id, {t: 'budynek', type: 'papowka', x, y})
          if (r.ok) return null
          if (/Za daleko/.test(say(r.error))) return say(r.error)
        }
      }
      return 'zajęte'
    }
    expect(put(3)).toMatch(/załóż osadę/)
    expect(put(2)).toBeNull()
    // Razem z działkami po drodze, żeby wieś została w jednym kawałku
    expect(t.plots.length).toBeGreaterThanOrEqual(before + 2)
    expect(g.events('dzialki').length).toBeGreaterThan(0)
  })
  it('duży budynek stoi na kilku działkach i sprzedaje się z nimi razem, za jedną cenę', () => {
    const {g, p, t} = start()
    const other = g.join('olek')
    const tower = raise(g, p, 'stadion', t)
    const plots = plotsUnder(tower)
    expect(plots.length).toBeGreaterThan(1)
    for (const plot of plots) expect(g.world.parcel(plot)?.owner).toBe(p.id)
    g.do(p, {t: 'wystaw', plot: plots[0]!, price: 20_000})
    for (const plot of plots) expect(priceOf(g.world, plot)).toBe(20_000)
    other.level = 20
    visit(g, other, plots.at(-1)!)
    other.money = 25_000
    g.do(other, {t: 'kup-dzialke', plot: plots.at(-1)!, price: 20_000})
    expect(other.money).toBe(5000)
    for (const plot of plots) expect(g.world.parcel(plot)).toMatchObject({owner: other.id, price: null})
    expect(tower.owner).toBe(other.id)
  })

  it('pod łukiem wieży zmieści się tor, który już jest, i taki, który dopiero powstanie', () => {
    const {g, p} = start()
    p.level = 30
    p.money = 1e6
    const free = (x: number, y: number): boolean => {
      for (let dx = -2; dx < 7; dx++)
        for (let dy = -2; dy < 7; dy++)
          if (!isBuildable(g.world.kind(x + dx, y + dy)) || g.world.blocked(x + dx, y + dy) || g.world.road(x + dx, y + dy)) return false
      return true
    }
    const spots = Array.from({length: 6400}, (_, i) => ({x: (i % 80) * 3 - 120, y: Math.floor(i / 80) * 3 - 120})).filter(q =>
      free(q.x, q.y)
    )
    const {x, y} = spots[0]!
    const line = (row: number): [number, number][] => Array.from({length: 8}, (_, i) => [x - 2 + i, row])
    g.put(p, x, y)
    g.do(p, {t: 'tor', layer: 'rail', path: line(y + 1)})
    // Ściana na torze się nie zmieści, a prześwit tak
    expect(g.refusal(p, {t: 'budynek', type: 'proba-wieza', x, y: y + 1})).toMatch(/pod łukiem/)
    const id = g.do(p, {t: 'budynek', type: 'proba-wieza', x, y}).id!
    g.do(p, {t: 'tor', layer: 'rail', path: line(y + 2)})
    expect(g.world.rail(x + 1, y + 2)).not.toBe(0)
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: line(y)})).toMatch(/Coś tu stoi/)
    expect(g.world.buildings.get(id)!.town).toBeNull()
    expect(p.stats.cuda).toBe(1)
  })

  it('pod cudzym dachem nie stanie dom, za to stację paliw układa się z kawałków w dowolnej kolejności', () => {
    const {g, p, t} = start()
    const put = (type: string, x: number, y: number) => ({t: 'budynek', type, x, y}) as const
    // Z dala od rynku, żeby pod dachem nie biegła ulica
    const roof = raise(g, p, 'wiata-2', {x: t.x + 14, y: t.y + 14})
    p.money = 1e9
    p.level = 30
    expect(g.refusal(p, put('dom', roof.x, roof.y))).toContain('dach')
    expect(g.refusal(p, put('wiata-1', roof.x, roof.y))).toContain('dach')
    g.do(p, put('dystrybutor', roof.x, roof.y))
    g.do(p, put('kiosk-stacja', roof.x + 1, roof.y))
    expect(g.refusal(p, put('gniazdko', roof.x, roof.y))).toContain('stoi')

    const pump = raise(g, p, 'dystrybutor', {x: t.x + 12, y: t.y})
    p.money = 1e9
    p.level = 30
    g.do(p, put('wiata-1', pump.x, pump.y))
    const home = raise(g, p, 'papowka', t)
    p.money = 1e9
    p.level = 30
    expect(g.refusal(p, put('wiata-1', home.x, home.y))).toContain('stoi')
    // Po rozbiórce dachu dystrybutor zostaje i dalej zajmuje swoje pole
    g.do(p, {t: 'zburz-budynek', id: g.world.roofed.get(tileKey(pump.x, pump.y))!})
    expect(g.world.occupied.get(tileKey(pump.x, pump.y))).toBe(pump.id)
    expect(g.world.roofed.has(tileKey(pump.x, pump.y))).toBe(false)
  })

  it('daszek może stanąć nad peronem, a dom nie', () => {
    const {g, p} = start()
    p.money = 1e6
    const {a} = firstLine(g, p)
    p.money = 1e9
    p.level = 30
    const [x, y] = [a.x + DX[a.side], a.y + DY[a.side]]
    g.put(p, x, y)
    expect(g.refusal(p, {t: 'budynek', type: 'papowka', x, y})).toContain('stoi')
    g.do(p, {t: 'budynek', type: 'wiata-1', x, y})
  })
  it('obrót decyduje, które pola są zajęte', () => {
    const {g, p, t} = start()
    add({...buildingType('proba-wieza'), id: 'proba-brama', size: 2, plan: ['##', '..']})
    const gate = raise(g, p, 'proba-brama', t, 1)
    expect(gate.turn).toBe(1)
    // Ściana północna po obrocie zgodnie z zegarem staje się wschodnią
    expect([0, 1].map(dy => g.world.occupied.get(tileKey(gate.x + 1, gate.y + dy)))).toEqual([gate.id, gate.id])
    expect([0, 1].map(dy => g.world.roofed.get(tileKey(gate.x, gate.y + dy)))).toEqual([gate.id, gate.id])
    expect(g.refusal(p, {t: 'budynek', type: 'papowka', x: gate.x, y: gate.y, turn: 7})).toMatch(/obrócone/)
  })

  it('bez materiałów w składzie nie da rady, a z nimi zużywa dokładnie tyle, ile trzeba', () => {
    const {g, p, t} = start()
    expect(() => raise(g, p, 'proba-stal', t)).toThrow()
    p.money = 1e6
    p.depot = {stal: 3}
    const home = [...g.world.buildings.values()].find(b => b.town === t.id)!
    const near = Array.from({length: 121}, (_, i) => ({x: home.x - 5 + (i % 11), y: home.y - 5 + Math.floor(i / 11)}))
    const errors = near.map(q => g.game.act(p.id, {t: 'budynek', type: 'proba-stal', ...q})).flatMap(r => (r.ok ? [] : [say(r.error)]))
    expect(errors.some(e => e === 'W składzie brakuje: Stal 2')).toBe(true)
    p.depot = {stal: 7}
    raise(g, p, 'proba-stal', t)
    expect(p.depot).toEqual({stal: 2})
  })

  it('każdy budynek na sprzedaż leży na dokładnie jednej półce katalogu', () => {
    for (const b of BUILDING_LIST) {
      const shelves = POLKI[b.group]
      if (b.price !== null && shelves) expect(shelves.filter(s => s.ma(b)).length, b.id).toBe(1)
    }
  })

  it('materiały na każdy budynek mieszczą się w składzie', () => {
    for (const b of BUILDING_LIST)
      for (const [goods, n] of Object.entries(b.materials ?? {})) expect(n, `${b.id}: ${goods}`).toBeLessThanOrEqual(DEPOT_ROOM)
  })

  it('przebudowa kosztuje różnicę i zostawia lokatorów, a rozbiórka oddaje połowę', () => {
    const {g, p, t} = start()
    const hut = raise(g, p, 'papowka', t)
    g.run(120)
    const people = g.world.buildings.get(hut.id)!.people!
    expect(people).toBeGreaterThan(0)
    p.level = 2
    p.money = 5000
    g.put(p, hut.x, hut.y - 1)
    const info = g.do(p, {t: 'budynek-info', id: hut.id}).building!
    const gain = buildingType('chalupa').price! - buildingType('papowka').price!
    expect(info.upgrades).toContainEqual({to: 'chalupa', price: gain})
    g.do(p, {t: 'ulepsz-budynek', id: hut.id, to: 'chalupa'})
    expect(p.money).toBe(5000 - gain)
    const home = g.world.buildings.get(hut.id)!
    expect(home).toMatchObject({type: 'chalupa', x: hut.x, y: hut.y, people})
    expect(g.refusal(p, {t: 'ulepsz-budynek', id: hut.id, to: 'blok'})).toMatch(/nie da się tak/)
    g.do(p, {t: 'zburz-budynek', id: hut.id})
    expect(p.money).toBe(5000 - gain + buildingType('chalupa').price! * REFUND)
    // Zapis nie może zgubić ani wskrzesić budynku, który zmienił rodzaj pod tym samym numerem
    g.world.save()
    expect([...g.world.store.all<{id: number}>('budynek')].some(b => b.id === hut.id)).toBe(false)
  })

  it('kto stoi na placu budowy, przechodzi obok', () => {
    const {g, p, t} = start()
    const other = g.join('olek')
    const near = raise(g, p, 'papowka', t)
    const [x, y] = [near.x, near.y]
    g.do(p, {t: 'zburz-budynek', id: near.id})
    g.put(other, x, y)
    p.money = 5000
    g.do(p, {t: 'budynek', type: 'papowka', x, y})
    expect([Math.floor(other.x), Math.floor(other.y)]).not.toEqual([x, y])
    expect(g.world.blocked(Math.floor(other.x), Math.floor(other.y))).toBe(false)
  })
})

describe('czynsz', () => {
  it('rośnie z liczbą lokatorów, a park, sklep i stacja w okolicy podnoszą go jeszcze', () => {
    const {g, p, t} = start()
    const home = raise(g, p, 'papowka', t)
    expect(incomeOf(g.game, home)).toBe(0)
    g.run(200)
    expect(home.people).toBe(6)
    const alone = incomeOf(g.game, home)
    expect(alone).toBeGreaterThanOrEqual(fullIncome(buildingType('papowka')))
    raise(g, p, 'skwer', home)
    const withPark = incomeOf(g.game, home)
    expect(withPark).toBeGreaterThan(alone)
    raise(g, p, 'sklepik', home)
    expect(incomeOf(g.game, home)).toBeGreaterThan(withPark)
  })

  it('wpada co kwadrans minuty bez gubienia groszy, a nieobecnym czwarta część przy powrocie', () => {
    const {g, p, t} = start()
    for (let i = 0; i < 3; i++) raise(g, p, 'papowka', t)
    g.run(600)
    const income = totalIncome(g.game, p.id)
    const before = p.money
    const paid = p.stats.czynsz!
    g.sent.length = 0
    g.run(240)
    const gained = p.money - before
    expect(gained).toBe(p.stats.czynsz! - paid)
    expect(gained).toBeGreaterThan(income * 4 * 0.95)
    expect(gained).toBeLessThan(income * 4 * 1.05)
    expect(g.events('efekt').filter(([, e]) => e.t === 'zarobek').length).toBe(16)

    g.game.leave(p.id)
    const money = p.money
    g.now += 60 * 60_000
    g.run(0.1)
    g.join('ala')
    expect((p.money - money) / (income * 60)).toBeCloseTo(0.25, 1)
  })

  it('zwrot z domu to 25-40 minut, a droższe budynki zwracają się dłużej', () => {
    expect(paybackMinutes(buildingType('papowka'))).toBeGreaterThanOrEqual(25)
    expect(paybackMinutes(buildingType('kamienica'))).toBeLessThanOrEqual(40)
    for (const b of BUILDING_LIST) {
      if (!tradeOf(b) || b.price === null) continue
      expect(b.price / fullIncome(b), b.id).toBeGreaterThanOrEqual(25)
      expect(b.price / fullIncome(b), b.id).toBeLessThanOrEqual(260)
    }
  })
})

/**
 * Przeciętna osoba przez pierwsze pół godziny: chodzi, zbiera i robi zdjęcia tak, jak podpowiadają cele, a za to, co ma,
 * stawia chaty i odkłada na tor. Ruch jest skrócony do zdarzeń, bo chodzenie sprawdza się gdzie indziej.
 */
/** Najbliższy startu gminny budynek tego rodzaju, razem z drogą do niego */
function nearestShop(g: TestGame, type: string): {b: Building; far: number} {
  const home = g.world.towns.get(g.world.spawnTown!)!
  for (const v of g.world.gen.villagesIn(home.x - 120, home.y - 120, home.x + 120, home.y + 120)) g.world.chunk(toChunk(v.x), toChunk(v.y))
  const far = (b: Building): number => distance(b.x, b.y, home.x, home.y)
  const b = [...g.world.buildings.values()].filter(b => b.type === type && b.owner === null).toSorted((a, b) => far(a) - far(b))[0]!
  return {b, far: far(b)}
}

function firstHalfHour(seed: number, car = false): {g: TestGame; p: Player; log: string[]; gaps: number[]} {
  const g = new TestGame(new Store(':memory:'), seed)
  const p = g.join('ala')
  const home = g.world.towns.get(g.world.spawnTown!)!
  const log: string[] = []
  const news = [0]
  let goal = 0
  let railAt = 0
  // firstLine dolicza ziemię w prezencie, więc cała linia to szyny, dwa przystanki i działki po drodze
  const trial = new TestGame(new Store(':memory:'), seed)
  const q = trial.join('proba')
  const line = firstLine(trial, q)
  const need = line.cost + 180 + [...trial.world.land.get(q.id)!].reduce((sum, plot) => sum + landPrice(trial.world.gen, plot), 0)
  for (let second = 0; second < 30 * 60; second++) {
    g.run(1)
    if (p.goal !== goal) {
      goal = p.goal
      news.push(second)
      log.push(`${(second / 60).toFixed(1)} min: ${GOALS[goal - 1]!.text}, ${p.money} zł, poziom ${p.level}`)
    }
    const m = second / 60
    // Znajdzka średnio co 25 sekund po 9 zł i nowy kawałek mapy co minutę od piątej
    if (second % 25 === 20) {
      g.game.earn(p, 9)
      g.game.experience(p, 2)
      g.game.bump(p, 'znaleziska')
    }
    if (m >= 5 && second % 60 === 0) {
      g.game.earn(p, 6)
      g.game.experience(p, 1)
      g.game.bump(p, 'odkryte')
    }
    if (second === 6 * 60) g.game.bump(p, 'gesty')
    if (second === 11 * 60) g.game.bump(p, 'zdjecia')
    if (second === 90) buy(g, p, freePlots(g, home)[0]!)
    const wantsHut = (p.stats.budynki ?? 0) < 4 && second >= 150 && second % 45 === 0
    if (wantsHut && p.money >= 170) {
      const plot = [...g.world.land.get(p.id)!][0]!
      const o = plotCorner(plot)
      g.put(p, o.x, o.y)
      for (let i = 0; i < 16; i++) {
        const [x, y] = [o.x + (i % 4), o.y + Math.floor(i / 4)]
        if (!g.game.act(p.id, {t: 'budynek', type: 'papowka', x, y}).ok) continue
        log.push(`${m.toFixed(1)} min: chata, zostaje ${p.money} zł`)
        break
      }
    }
    if (car && !p.stats.auta && (p.stats.budynki ?? 0) >= 4 && p.level >= 2 && p.money >= 1900) {
      const {b, far} = nearestShop(g, 'komis')
      g.put(p, b.x + 1, b.y + 2)
      g.do(p, {t: 'kup-auto', shop: b.id, type: 'maluch', color: ''})
      log.push(`${m.toFixed(1)} min: maluch, ${Math.round(far)} pól od startu, zostaje ${p.money} zł, poziom ${p.level}`)
    }
    if (!car && !railAt && (p.stats.budynki ?? 0) >= 4 && second % 30 === 0) {
      if (p.money >= need) {
        railAt = m
        p.money -= need
        log.push(`${m.toFixed(1)} min: tor za ${need} zł, zostaje ${p.money} zł`)
        g.game.bump(p, 'tory', line.path.length)
        g.game.bump(p, 'stacje', 2)
        news.push(second)
      } else if (second % 300 === 0) log.push(`${m.toFixed(1)} min: na tor trzeba ${need} zł, jest ${p.money} zł`)
    }
  }
  log.push(
    `po 30 min: ${p.money} zł, poziom ${p.level}, czynsz ${totalIncome(g.game, p.id).toFixed(1)} zł/min, tor po ${railAt.toFixed(1)} min`
  )
  return {g, p, log, gaps: news.slice(1).map((s, i) => (s - news[i]!) / 60)}
}

describe('kolej a domy', () => {
  it('duży zespół z kompletem na 120 polach zwraca się w 3-90 minut', () => {
    for (const v of VEHICLE_LIST.filter(v => v.class === 'zespol' && (v.price ?? 0) >= 10_000)) {
      // Komplet w jedną stronę, a na końcu dwanaście sekund postoju
      const income = (v.seats! * fare(120, v.comfort!) * 60) / (120 / v.speed + 12)
      expect(v.price! / income, v.id).toBeGreaterThan(3)
      expect(v.price! / income, v.id).toBeLessThan(90)
    }
  })
})

describe('pierwsze pół godziny', () => {
  it.each([1, 7, 2026])(
    'kto woli auto od kolei, kupuje malucha i tankuje go u gminy, ziarno %i',
    seed => {
      const {g, p, log} = firstHalfHour(seed, true)
      if (process.env.GADAJ) console.log(log.join('\n'))
      const at = Number(/([\d.]+) min: maluch/.exec(log.join('\n'))![1])
      expect(at).toBeGreaterThan(8)
      expect(at).toBeLessThan(25)
      const a = [...g.world.autos.values()].find(a => a.owner === p.id)!
      const {b: pump} = nearestShop(g, 'dystrybutor-prl')
      const d = SIDES.find(d => g.world.road(pump.x + DX[d], pump.y + DY[d]))!
      a.x = p.x = pump.x + 0.5 + DX[d]
      a.y = p.y = pump.y + 0.5 + DY[d]
      a.fuel = 0.1
      g.do(p, {t: 'wsiadz-auto', auto: a.id})
      g.do(p, {t: 'tankuj', stand: pump.id})
      g.run(20)
      expect(a.fuel).toBeGreaterThan(0.2)
    },
    30_000
  )

  it('kram stoi w pierwszej wsi, a komis, dystrybutor i telefony w sąsiednich', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = new TestGame(new Store(':memory:'), seed)
      g.join('ala')
      expect(nearestShop(g, 'kram').far, `ziarno ${seed}`).toBeLessThan(10)
      for (const type of ['komis', 'dystrybutor-prl', 'elektronika'])
        expect(nearestShop(g, type).far, `ziarno ${seed}: ${type}`).toBeLessThan(95)
    }
  }, 30_000)

  it.each([1, 7, 2026])(
    'przeciętna osoba ma swoje chaty, czynsz i pierwszy tor, ziarno %i',
    seed => {
      const {g, p, log, gaps} = firstHalfHour(seed)
      if (process.env.GADAJ) console.log(log.join('\n'))
      expect(p.stats.budynki).toBe(4)
      expect(totalIncome(g.game, p.id)).toBeGreaterThan(15)
      expect(totalIncome(g.game, p.id)).toBeLessThan(80)
      const rail = Number(/tor po ([\d.]+)/.exec(log.at(-1)!)![1])
      expect(rail).toBeGreaterThan(10)
      expect(rail).toBeLessThan(24)
      // W pierwszym kwadransie coś nowego co parę minut
      expect(Math.max(...gaps.slice(0, 6))).toBeLessThan(5.5)
    },
    30_000
  )
})
