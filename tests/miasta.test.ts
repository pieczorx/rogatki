import {say} from '../src/shared/i18n/tlumacz.ts'
import {describe, expect, it} from 'vitest'
import {VILLAGE_HOMES} from '../src/shared/catalog/budynki/chaty.ts'
import {pierwszy} from '../src/shared/catalog/przystanki.ts'
import {details} from '../src/server/do/town.ts'
import {unite} from '../src/server/do/unia.ts'
import {areaAt, areaOf} from '../src/server/sim/okolica.ts'
import {moveIn, paceOf, stepTowns, sumsOf, welcomeArrivals} from '../src/server/sim/towns.ts'
import type {Building, Player, Station, Town} from '../src/server/types.ts'
import {fare, NEXT_VILLAGE, SETTLE_SHARE, townRank, WALK_TOWN} from '../src/shared/balance.ts'
import {distance, DX, DY, SIDES, tileKey, tileOf, toChunk} from '../src/shared/geo.ts'
import {nameCost, NAME_PAUSE} from '../src/shared/nazwy.ts'
import {keenness, mergeCost, MIN_TRIP, OFFER_MS, type Rozeznanie} from '../src/shared/miasta.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {buyFirst, firstLine, raise, TestGame} from './pomoc.ts'

function start(): {g: TestGame; t: Town} {
  const g = new TestGame()
  g.join('ala')
  return {g, t: g.world.towns.get(g.world.spawnTown!)!}
}

/** Tyle minut miejscowość żyje sama, a co sekundę przyjeżdża do niej tylu ludzi */
function live(g: TestGame, t: Town, minutes: number, arrivals: number): number {
  const before = t.population
  for (let i = 0; i < minutes * 60; i++) {
    if (arrivals) welcomeArrivals(g.game, t, arrivals)
    stepTowns(g.game, 1)
  }
  return t.population - before
}

const tenants = (g: TestGame, t: Town): number =>
  [...g.world.townBuildings.get(t.id)!].reduce((sum, id) => sum + (g.world.buildings.get(id)!.people ?? 0), 0)

describe('ludność', () => {
  it('nowy świat to same wsie i przysiółki z chat z papy', () => {
    const {g} = start()
    expect(g.world.towns.size).toBeGreaterThan(1)
    for (const t of g.world.towns.values()) {
      expect(townRank(t.population)).toBeLessThanOrEqual(1)
      expect(tenants(g, t)).toBe(t.population)
    }
    // Do tego gminne sklepy: bez nich nikt nie kupiłby pierwszego auta ani telefonu
    const shops = ['kram', 'szopa', 'ciucholand', 'komis', 'dystrybutor-prl', 'elektronika', 'slupek-miejski', 'superladowajka']
    for (const b of g.world.buildings.values()) expect([...VILLAGE_HOMES, ...shops]).toContain(b.type)
  })

  it('nic nie buduje się samo, choćby ludzie walili drzwiami i oknami', () => {
    const {g, t} = start()
    const roads = (): string => {
      let out = ''
      for (let x = t.x - 40; x <= t.x + 40; x++) for (let y = t.y - 40; y <= t.y + 40; y++) out += g.world.road(x, y) ? '1' : '0'
      return out
    }
    const [houses, plots, before] = [g.world.buildings.size, t.plots.length, roads()]
    live(g, t, 60, 3)
    expect(g.world.buildings.size).toBe(houses)
    expect(t.plots.length).toBe(plots)
    expect(roads()).toBe(before)
    expect(t.population).toBe(sumsOf(g.game, t).housing)
    expect(tenants(g, t)).toBe(t.population)
  })

  it('co czwarty przyjezdny zostaje, dopóki jest gdzie mieszkać, a potem już nikt', () => {
    const {g, t} = start()
    const p = g.join('ola')
    for (let i = 0; i < 4; i++) raise(g, p, 'blok', t)
    moveIn(g.game, t, WALK_TOWN)
    // Do tak dużej wsi nikt już nie przychodzi piechotą
    expect(live(g, t, 5, 0)).toBe(0)
    const stayed = live(g, t, 2, 1)
    expect(stayed).toBeGreaterThanOrEqual(Math.floor(120 * SETTLE_SHARE) - 1)
    expect(stayed).toBeLessThanOrEqual(120 * SETTLE_SHARE * 1.2)
    live(g, t, 60, 2)
    expect(t.population).toBe(sumsOf(g.game, t).housing)
    expect(paceOf(g.game, t)).toBe(0)
  })

  it('do małej wsi ludzie przychodzą też piechotą i najpierw zajmują domy graczy', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const home = raise(g, p, 'papowka', t)
    expect(home.people).toBe(0)
    const before = t.population
    live(g, t, 1.5, 0)
    expect(home.people).toBeGreaterThan(1)
    const mine = [...g.world.estates.get(p.id)!].map(id => g.world.buildings.get(id)!)
    // Z ziemią mogła przyjść też chata gminy, w której mieszka już pięć osób, albo sklep, w którym nie mieszka nikt
    const homes = mine.filter(b => b.people !== undefined)
    expect(homes.reduce((sum, b) => sum + b.people! - (b === home ? 0 : 5), 0)).toBe(t.population - before)
  })

  it('po rozbiórce lokatorzy idą tam, gdzie jest miejsce, a reszta wyjeżdża', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const [one, two] = [raise(g, p, 'blok', t), raise(g, p, 'papowka', t)]
    moveIn(g.game, t, sumsOf(g.game, t).housing)
    expect(one.people).toBe(120)
    g.put(p, one.x, one.y - 1)
    g.do(p, {t: 'zburz-budynek', id: one.id})
    expect(two.people).toBe(6)
    expect(t.population).toBe(sumsOf(g.game, t).housing)
    expect(tenants(g, t)).toBe(t.population)
  })

  it('o nowej randze słychać na miejscu tylko raz', () => {
    const {g, t} = start()
    const p = g.join('ola')
    raise(g, p, 'blok', t)
    raise(g, p, 'blok', t)
    moveIn(g.game, t, 149 - t.population)
    live(g, t, 3, 2)
    expect(townRank(t.population)).toBe(2)
    const heard = g.events('dymek').filter(([, toast]) => say(toast.text) === `${t.name}: to już miasteczko`)
    expect(heard.length).toBe(g.game.sessions.size)
  })

  it('usługi cieszą, ale nie w nieskończoność', () => {
    const {g, t} = start()
    for (let i = 0; i < 60; i++)
      g.world.addBuilding({id: g.world.newId(), type: 'park', x: 5000 + i * 3, y: 5000, town: t.id, owner: 1, stock: {}, staff: 0})
    const {mood} = details(g.game, t.id)
    expect(mood).toBeGreaterThan(1)
    expect(mood).toBeLessThanOrEqual(1.5)
  })

  it('panel liczy obsadzone miejsca pracy, a nie ułamek', () => {
    const {g, t} = start()
    g.world.addBuilding({id: g.world.newId(), type: 'huta', x: 5000, y: 5000, town: t.id, owner: 1, stock: {}, staff: 0})
    const {jobs} = sumsOf(g.game, t)
    t.commuters = jobs * 2
    expect(details(g.game, t.id).staff).toBe(jobs)
    t.commuters = 0
    t.population = 10
    expect(details(g.game, t.id).staff).toBe(5)
  })
})

describe('burmistrz', () => {
  it('rządzi ten, kto ma w miejscowości najwięcej, i tylko ta osoba zmienia nazwę', () => {
    const {g, t} = start()
    const [ola, olek] = [g.join('ola'), g.join('olek')]
    // Gminny sklep przechodzi razem z działką i sam wystarczyłby na urząd, a tu mają się liczyć tylko domy
    for (const b of [...g.world.townBuildings.get(t.id)!].map(id => g.world.buildings.get(id)!))
      if (!VILLAGE_HOMES.includes(b.type)) g.world.removeBuilding(b)
    expect(t.owner).toBeNull()
    raise(g, ola, 'papowka', t)
    // Jedna chata to jeszcze nie urząd
    expect(t.owner).toBeNull()
    raise(g, ola, 'kamienica', t)
    expect(t.owner).toBe(ola.id)
    expect(ola.stats.miasta).toBe(1)
    expect(g.refusal(olek, {t: 'nazwij-miasto', town: t.id, name: 'Olkowo', price: 1e6})).toMatch(/burmistrz/)
    g.do(ola, {t: 'nazwij-miasto', town: t.id, name: 'Olowo', price: (ola.money = 1e6)})
    expect(t.name).toBe('Olowo')
    raise(g, olek, 'blok', t)
    expect(details(g.game, t.id).shares.map(s => s.id)).toEqual([olek.id, ola.id])
  })

  it('nowa osada zawsze dostaje własną nazwę: zajęta dostaje numer, pusta losuje się sama, a brzydka nie przejdzie', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const [x, y] = wilderness(g)
    expect(() => house(g, p, x, y, 'Kurwid0łek')).toThrow(/Dzieci/)
    expect(g.world.towns.get(house(g, p, x, y, t.name.toUpperCase()).town!)!.name).toBe(`${t.name.toUpperCase()} II`)
    const [x2, y2] = wilderness(g)
    expect(g.world.towns.get(house(g, p, x2, y2, '').town!)!.name).not.toBe('')
  })
})

/** Puste miejsce, z którego do najbliższej granicy jest co najmniej tyle działek */
function wilderness(g: TestGame, away = 8): [number, number] {
  const free = (x: number, y: number): boolean => {
    for (let dx = -4; dx < 12; dx++)
      for (let dy = -4; dy < 12; dy++) if (!isBuildable(g.world.kind(x + dx, y + dy)) || g.world.blocked(x + dx, y + dy)) return false
    const {x: px, y: py} = tileOf(plotAt(x, y))
    for (let dx = -away; dx <= away + 3; dx++)
      for (let dy = -away; dy <= away; dy++) if (g.world.plots.has(tileKey(px + dx, py + dy))) return false
    return true
  }
  const {x, y} = g.world.towns.get(g.world.spawnTown!)!
  for (let r = 6; r < 60; r++) {
    for (const [dx, dy] of [
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
      [r, r],
      [-r, r],
      [r, -r],
      [-r, -r]
    ] as const) {
      const at: [number, number] = [Math.floor(x / 4 + dx) * 4, Math.floor(y / 4 + dy) * 4]
      if (free(...at)) return at
    }
  }
  throw new Error('Wszędzie ktoś mieszka')
}

function house(g: TestGame, p: Player, x: number, y: number, name?: string, type = 'papowka'): Building {
  p.money = 1e7
  p.level = 30
  g.put(p, x, y - 1)
  return g.world.buildings.get(g.do(p, {t: 'budynek', type, x, y, ...(name !== undefined && {name})}).id!)!
}

const plotsOf = (g: TestGame, t: Town): number[] => [...g.world.plots].flatMap(([plot, town]) => (town === t.id ? [plot] : []))

describe('do której miejscowości trafi dom', () => {
  it('przy cudzej wsi ją powiększa, w jednym kawałku, a lokatorzy przychodzą od razu', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const before = new Set(t.plots)
    /** Ile działek dzieli tę od granicy */
    const far = (plot: number): number =>
      Math.min(...t.plots.map(q => Math.max(Math.abs(tileOf(q).x - tileOf(plot).x), Math.abs(tileOf(q).y - tileOf(plot).y))))
    // Dwie działki za granicą, więc jedna po drodze też musi wejść do wsi
    let home: Building | undefined
    for (let i = 0; i < 4000 && !home; i++) {
      const [x, y] = [t.x - 60 + (i % 40) * 4, t.y - 60 + Math.floor(i / 40) * 4]
      if (far(plotAt(x, y)) !== 2) continue
      p.money = 1e6
      g.put(p, x, y)
      const r = g.game.act(p.id, {t: 'budynek', type: 'papowka', x, y})
      if (r.ok) home = g.world.buildings.get(r.id!)
    }
    if (!home) throw new Error('Nie ma gdzie postawić domu za granicą')
    expect(home.town).toBe(t.id)
    const fresh = t.plots.filter(plot => !before.has(plot))
    expect(fresh.length).toBeGreaterThan(0)
    // Z każdej nowej działki da się przejść po działkach wsi do starej granicy
    const all = new Set(t.plots)
    const reach = new Set(before)
    for (let more = true; more;) {
      more = false
      for (const plot of all) {
        const {x, y} = tileOf(plot)
        if (reach.has(plot) || !SIDES.some(d => reach.has(tileKey(x + DX[d], y + DY[d])))) continue
        reach.add(plot)
        more = true
      }
    }
    expect(reach.size).toBe(all.size)
    expect(plotsOf(g, t).toSorted()).toEqual([...t.plots].toSorted())
    g.run(90)
    expect(home.people).toBeGreaterThan(0)
  })

  it('z dala od innych zakłada osadę z wpisaną nazwą, a kto ją stawia, od razu rządzi', () => {
    const {g} = start()
    const p = g.join('ola')
    const [x, y] = wilderness(g)
    // Po drodze mogą się odkryć nowe wsie, więc najpierw się tam idzie
    g.put(p, x, y - 1)
    const count = g.world.towns.size
    const home = house(g, p, x, y, 'Wykolejkowo')
    const town = g.world.towns.get(home.town!)!
    expect(g.world.towns.size).toBe(count + 1)
    expect(town).toMatchObject({name: 'Wykolejkowo', owner: p.id, population: 0})
    expect(town.plots).toHaveLength(9)
    expect(p.stats.miasta).toBe(1)
    // Drugi dom obok już tylko powiększa, choćby ktoś dalej wpisywał nazwę
    expect(house(g, p, x + 5, y, 'Inna').town).toBe(town.id)
    g.run(60)
    expect(home.people).toBeGreaterThan(0)
    // Gdy znikną wszystkie domy, znika i osada, a pasażerowie do niej wysiądą gdzie indziej
    for (const id of g.world.townBuildings.get(town.id)!) g.do(p, {t: 'zburz-budynek', id})
    expect(g.world.towns.has(town.id)).toBe(false)
    expect(plotsOf(g, town)).toHaveLength(0)
    expect(g.events('bez-miasta')).toEqual([['bez-miasta', town.id, null]])
  })

  it('sklep i ławka na pustkowiu nie zakładają miejscowości', () => {
    const {g} = start()
    const p = g.join('ola')
    const [x, y] = wilderness(g)
    expect(house(g, p, x, y, 'Sklepowo', 'park').town).toBeNull()
  })
})

describe('dwie miejscowości, które się zetkną', () => {
  /** Dwie osady obok siebie: pierwsza należy do ali, a druga do tego, kogo podano */
  function pair(other?: string): {g: TestGame; ala: Player; ola: Player; a: Town; b: Town} {
    const {g} = start()
    const ala = [...g.world.players.values()][0]!
    const ola = other ? g.join(other) : ala
    const [x, y] = wilderness(g, 12)
    const a = g.world.towns.get(house(g, ala, x, y, 'Lewkowo').town!)!
    // Osada kończy się rząd działek od domu; co stoi trzy dalej, jest już osobno
    const b = g.world.towns.get(house(g, ola, x + 16, y, 'Prawkowo').town!)!
    expect(a).not.toBe(b)
    return {g, ala, ola, a, b}
  }
  const join = (g: TestGame, p: Player, t: Town, w: Town, name: string, cost = mergeCost(t.population + w.population)): string | null => {
    const r = g.game.act(p.id, {t: 'polacz-miasta', town: t.id, with: w.id, name, cost})
    return r.ok ? null : say(r.error)
  }

  it('nie zlewają się same, a działka należy tylko do jednej', () => {
    const {g, ala, a, b} = pair()
    expect(details(g.game, a.id).neighbours).toEqual([])
    const {x, y} = [...g.world.buildings.values()].find(one => one.town === a.id)!
    // Dom w połowie drogi idzie do bliższej, a granice się schodzą
    house(g, ala, x + 8, y)
    expect(details(g.game, a.id).neighbours.map(n => n.id)).toEqual([b.id])
    expect(details(g.game, b.id).neighbours.map(n => n.id)).toEqual([a.id])
    expect(a.plots.filter(plot => b.plots.includes(plot))).toEqual([])
    g.run(30)
    expect(g.world.towns.has(a.id) && g.world.towns.has(b.id)).toBe(true)
  })

  it('burmistrz obu łączy je od razu, za cenę z ekranu, a dawna nazwa zostaje dzielnicą', () => {
    const {g, ala, a, b} = pair()
    expect(join(g, ala, a, b, 'Wielkie')).toMatch(/nie stykają/)
    const {x, y} = [...g.world.buildings.values()].find(one => one.town === a.id)!
    house(g, ala, x + 8, y)
    moveIn(g.game, a, 10)
    moveIn(g.game, b, 5)
    const [people, plots, money] = [a.population + b.population, a.plots.length + b.plots.length, ala.money]
    const cost = details(g.game, a.id).neighbours[0]!.cost
    expect(cost).toBe(mergeCost(people))
    expect(join(g, ala, a, b, 'Wielkie', 10)).toMatch(/Cena wzrosła/)
    ala.goal = 999
    expect(join(g, ala, a, b, 'Wielkie', cost)).toBeNull()
    expect(ala.money).toBe(money - cost)
    expect(g.world.towns.has(b.id)).toBe(false)
    expect(a).toMatchObject({name: 'Wielkie', owner: ala.id, population: people})
    expect(a.plots).toHaveLength(plots)
    expect(plotsOf(g, a)).toHaveLength(plots)
    expect(tenants(g, a)).toBe(people)
    expect(details(g.game, a.id).districts.toSorted()).toEqual(['Lewkowo', 'Prawkowo'])
    expect(g.events('bez-miasta')).toEqual([['bez-miasta', b.id, a.id]])
    expect(ala.stats.unie).toBe(1)
  })

  it('nazwa jest w cenie połączenia, przystanki zostają przy swoich, a za następną nazwę już się płaci', () => {
    const {g, ala, a, b} = pair()
    const {x, y} = [...g.world.buildings.values()].find(one => one.town === a.id)!
    house(g, ala, x + 8, y)
    ala.goal = 999
    const place = {x: 0, y: 0, name: 'Prawkowo'}
    ala.orders = [
      {id: 'x', kind: 'kurier', title: '', task: '', joke: '', need: 1, done: 0, reward: 1, time: 1, until: 1, town: b.id, place}
    ]
    const id = g.do(ala, {t: 'stacja', layer: 'rail', x: x + 5, y: y - 3}).id!
    const stop = g.world.stations.get(id)!
    const old = stop.name
    const shown = details(g.game, a.id).neighbours[0]!.cost
    expect(join(g, ala, a, b, 'Kurwid0łek', shown)).toMatch(/Dzieci/)
    expect(join(g, ala, a, b, '   ', shown)).toMatch(/Pusta/)
    expect(join(g, ala, a, b, 'Wielkie', shown)).toBeNull()
    expect(stop.name).toBe(old)
    expect(ala.orders[0]).toMatchObject({town: a.id, place: {name: 'Wielkie'}})

    // Darmowa poprawka należy się tylko nowej osadzie
    g.now += NAME_PAUSE.miasto
    g.game.step()
    expect(g.refusal(ala, {t: 'nazwij-miasto', town: a.id, name: 'Większe', price: 0})).toContain('Cena wzrosła')
    const price = nameCost({co: 'miasto', population: Math.floor(a.population)})
    const {money} = ala
    g.do(ala, {t: 'nazwij-miasto', town: a.id, name: 'Większe', price})
    expect(money - ala.money).toBe(price)
  })

  it('serwer nigdy nie bierze więcej, niż było na ekranie', () => {
    const {g, ala, a, b} = pair()
    const {x, y} = [...g.world.buildings.values()].find(one => one.town === a.id)!
    house(g, ala, x + 8, y)
    const shown = details(g.game, a.id).neighbours[0]!.cost
    a.population += 4
    expect(mergeCost(a.population + b.population)).toBeGreaterThan(shown)
    ala.goal = 999
    const {money} = ala
    expect(join(g, ala, a, b, 'Razem', shown)).toBeNull()
    expect(ala.money).toBe(money - shown)
  })

  it('dwóch burmistrzów: jeden proponuje, drugi odmawia albo się zgadza, a płaci ten, kto proponował', () => {
    const {g, ala, ola, a, b} = pair('ola')
    const {x, y} = [...g.world.buildings.values()].find(one => one.town === a.id)!
    house(g, ala, x + 8, y)
    ala.goal = ola.goal = 999
    const cost = details(g.game, a.id).neighbours[0]!.cost
    const [mine, hers] = [ala.money, ola.money]
    expect(join(g, ola, a, b, 'Podstęp')).toMatch(/burmistrz/)
    expect(join(g, ala, a, b, 'Zgoda', cost)).toBeNull()
    // Samo pytanie nic nie kosztuje i niczego nie zmienia
    expect(ala.money).toBe(mine)
    expect(g.world.towns.has(b.id)).toBe(true)
    expect(details(g.game, b.id).neighbours[0]!.theirs).toEqual({name: 'Zgoda', cost})
    expect(details(g.game, a.id).neighbours[0]!.ours).toEqual({name: 'Zgoda', cost, until: g.game.time + OFFER_MS})
    expect(g.refusal(ala, {t: 'unia', town: a.id, ok: true})).toMatch(/burmistrz/)
    g.do(ola, {t: 'unia', town: a.id, ok: false})
    expect(details(g.game, b.id).neighbours[0]!.theirs).toBeUndefined()
    expect(g.refusal(ola, {t: 'unia', town: a.id, ok: true})).toMatch(/już nie ma/)

    g.now += 60_000
    g.run(1)
    expect(join(g, ala, a, b, 'Zgoda', cost)).toBeNull()
    ala.money = 5
    expect(g.refusal(ola, {t: 'unia', town: a.id, ok: true})).toMatch(/nie ma teraz/)
    ala.money = mine
    // Kto odda urząd, wie to przed zgodą, i z obu stron granicy widać to samo
    const {mayor} = details(g.game, b.id).neighbours[0]!
    expect(details(g.game, a.id).neighbours[0]!.mayor).toEqual(mayor)
    g.do(ola, {t: 'unia', town: a.id, ok: true})
    const [left] = [a, b].filter(t => g.world.towns.has(t.id))
    expect(left!.name).toBe('Zgoda')
    expect(left!.owner).toBe(mayor!.id)
    expect(ala.money).toBe(mine - cost)
    expect(ola.money).toBe(hers)
    // Nikomu nic nie ubyło: domy stoją i mają swoich właścicieli
    for (const p of [ala, ola]) for (const id of g.world.estates.get(p.id)!) expect(g.world.buildings.get(id)!.town).toBe(left!.id)
  })

  describe('propozycja, która czeka', () => {
    /** Ala właśnie zaproponowała oli połączenie, a obok stoi ktoś trzeci */
    function proposed(): ReturnType<typeof pair> & {ewa: Player; cost: number} {
      const all = pair('ola')
      const {g, ala, a, b} = all
      const {x, y} = [...g.world.buildings.values()].find(one => one.town === a.id)!
      house(g, ala, x + 8, y)
      const ewa = g.join('ewa')
      const {cost} = details(g.game, a.id).neighbours[0]!
      expect(join(g, ala, a, b, 'Zgoda', cost)).toBeNull()
      return {...all, ewa, cost}
    }
    const heard = (g: TestGame, p: Player): string[] =>
      g.sent.filter(s => s.to === `gracz:${p.id}` && s.event[0] === 'dymek').map(s => say((s.event[1] as {text: string}).text))

    it('wisi na liście spraw, a jej treść zna tylko burmistrz', () => {
      const {g, ala, ola, ewa, a, b, cost} = proposed()
      const until = g.game.time + OFFER_MS
      expect(g.game.townInfo(b).asked).toEqual({id: a.id, name: a.name, until})
      expect(g.game.townInfo(a).asked).toBeUndefined()
      const seen = (p: Player, t: Town): unknown => {
        const {ours, theirs} = g.do(p, {t: 'miasto', town: t.id}).town!.neighbours[0]!
        return {ours, theirs}
      }
      expect(seen(ola, b)).toEqual({ours: undefined, theirs: {name: 'Zgoda', cost}})
      expect(seen(ala, a)).toEqual({ours: {name: 'Zgoda', cost, until}, theirs: undefined})
      for (const t of [a, b]) expect(seen(ewa, t)).toEqual({ours: undefined, theirs: undefined})
      for (const ok of [true, false]) expect(g.refusal(ewa, {t: 'unia', town: a.id, ok})).toMatch(/burmistrz/)
    })

    it('bez odpowiedzi wygasa: proponujący dostaje wiadomość, pieniądze zostają, a zgodzić się już nie da', () => {
      const {g, ala, ola, a, b} = proposed()
      const {money} = ala
      g.now += OFFER_MS - 60_000
      g.run(11)
      expect(g.game.townInfo(b).asked).toBeDefined()
      g.now += 60_000
      g.run(0.1)
      expect(g.refusal(ola, {t: 'unia', town: a.id, ok: true})).toMatch(/już nie ma/)
      g.run(11)
      expect(heard(g, ala).filter(text => text.includes('„Zgoda” wygasła'))).toHaveLength(1)
      expect(heard(g, ola).some(text => text.includes('wygasła'))).toBe(false)
      expect(g.game.townInfo(b).asked).toBeUndefined()
      expect(a.offer).toBeUndefined()
      expect(ala.money).toBeGreaterThanOrEqual(money)
      expect(g.world.towns.has(a.id) && g.world.towns.has(b.id)).toBe(true)
    })

    it('przeżywa restart, a znika razem z miejscowością i po wycofaniu', () => {
      const {g, ala, a, b} = proposed()
      expect(g.world.proposing).toEqual(new Set([a]))
      g.do(ala, {t: 'unia', town: a.id, ok: false})
      expect(g.game.townInfo(b).asked).toBeUndefined()
      expect(g.world.proposing.size).toBe(0)
      g.now += 60_000
      g.run(1)
      expect(join(g, ala, a, b, 'Zgoda')).toBeNull()
      g.world.save()
      const next = new TestGame(g.world.store)
      expect(next.game.townInfo(next.world.towns.get(b.id)!).asked).toMatchObject({id: a.id})
      for (const id of g.world.townBuildings.get(a.id)!) g.do(ala, {t: 'zburz-budynek', id})
      expect(g.world.towns.has(a.id)).toBe(false)
      expect(g.game.townInfo(b).asked).toBeUndefined()
    })

    it('gdy proponują sobie nawzajem, wystarczy jedna zgoda, a płaci tylko ten, czyja propozycja przeszła', () => {
      const {g, ala, ola, a, b, cost} = proposed()
      const back = details(g.game, b.id).neighbours[0]!.cost
      expect(join(g, ola, b, a, 'Jedność', back)).toBeNull()
      const [mine, hers] = [ala.money, ola.money]
      g.do(ola, {t: 'unia', town: a.id, ok: true})
      expect([mine - ala.money, hers - ola.money]).toEqual([cost, 0])
      const [left] = [a, b].filter(t => g.world.towns.has(t.id))
      expect(left).toMatchObject({name: 'Zgoda'})
      expect(left!.offer).toBeUndefined()
      expect(g.world.proposing.size).toBe(0)
      expect(g.refusal(ala, {t: 'unia', town: left!.id, ok: true})).toMatch(/już nie ma/)
    })
  })

  it('przystanki, kursy, pasażerowie i zapis przeżywają połączenie', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 30
    p.money = 1e6
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    g.run(60)
    const crowd = (): number =>
      [line.a, line.b].reduce((sum, s) => sum + Object.values(s.waiting).reduce((a, b) => a + b, 0), 0) +
      t.groups.reduce((sum, group) => sum + group.count, 0)
    // Zapis sprzed tych zasad: ludzie jechali do miejscowości, a nie na przystanek
    line.a.waiting = {[line.to.id]: 5}
    line.b.waiting = {[line.from.id]: 4}
    t.groups = [{from: line.a.id, to: line.to.id, count: 3}]
    const before = crowd()
    const old = [line.from.name, line.to.name]
    unite(g.game, line.from, line.to, 'Trójmieście', p)
    expect(crowd()).toBe(before)
    expect(line.a.waiting).toEqual({[line.b.id]: 5})
    expect(line.b.waiting).toEqual({[line.a.id]: 4})
    expect(t.groups).toEqual([{from: line.a.id, to: line.b.id, count: 3}])
    expect(line.a.town).toBe(line.b.town)
    expect(t.stops).toEqual([line.a.id, line.b.id])
    const {earned} = t
    g.run(200)
    expect(t.earned).toBeGreaterThan(earned)
    // Generator nie postawi drugi raz wsi, która weszła do miasta
    g.world.save()
    const again = new TestGame(g.world.store)
    const names = [...again.world.towns.values()].map(one => one.name)
    expect(names.filter(name => old.includes(name))).toEqual([])
    expect(names).toContain('Trójmieście')
    for (const one of [line.from, line.to]) again.world.chunk(toChunk(one.x), toChunk(one.y))
    expect(again.world.towns.size).toBe(g.world.towns.size)
  })
})

describe('przystanek i jego okolica', () => {
  it('dwa przystanki obok siebie dzielą się domami, a nie liczą ich podwójnie', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    p.level = 30
    p.money = 1e6
    const alone = areaOf(g.game, line.a)
    expect(alone.people).toBeGreaterThan(0)
    const spot = {layer: 'rail' as const, x: line.a.x + 5, y: line.a.y, reach: pierwszy('rail').reach}
    const beside = areaAt(g.game, spot)
    const everyone = [...g.world.buildings.values()].filter(
      b =>
        distance(b.x + 0.5, b.y + 0.5, line.a.x + 0.5, line.a.y + 0.5) <= pierwszy('rail').reach ||
        distance(b.x + 0.5, b.y + 0.5, spot.x + 0.5, spot.y + 0.5) <= pierwszy('rail').reach
    )
    expect(alone.people + beside.people).toBeLessThanOrEqual(everyone.reduce((sum, b) => sum + (b.people ?? 0), 0) + alone.people)
    expect(beside.people).toBeLessThan(alone.people + 1)
  })

  it('w polu tuż za wsią wskazuje tę wieś, a nie dalszą, do której dopiero by się jechało', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const fields = [16, 18, 20, 24].flatMap(far => [
      {x: t.x + far, y: t.y},
      {x: t.x - far, y: t.y},
      {x: t.x, y: t.y + far},
      {x: t.x, y: t.y - far}
    ])
    let close = 0
    for (const at of fields) {
      const r = g.do(p, {t: 'rozeznanie', layer: 'rail', ...at}).rozeznanie!
      if (r.verdict !== 'pusto') continue
      const [nearest] = [...g.world.towns.values()]
        .filter(o => o.population >= 5)
        .sort((a, b) => distance(a.x, a.y, at.x, at.y) - distance(b.x, b.y, at.x, at.y))
      expect(r.to?.name).toBe(nearest!.name)
      if (r.to!.far < 22) close++
    }
    // Dawniej wsie bliżej niż 22 pola wypadały z odpowiedzi
    expect(close).toBeGreaterThan(0)
  })

  it('zdanie przed budową: pustka, za blisko i gdzie czeka najbliższa wieś', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const t = g.world.towns.get(g.world.spawnTown!)!
    const ask = (x: number, y: number): Rozeznanie => g.do(p, {t: 'rozeznanie', layer: 'rail', x, y}).rozeznanie!
    const near = ask(t.x + 6, t.y + 1)
    expect(near.people).toBeGreaterThan(10)
    expect(near.from).toBe(t.name)
    expect(near.verdict).toBe('sam')
    expect(near.to).toMatchObject({stop: false, linked: false})
    expect(near.to!.far).toBeGreaterThan(20)
    const [x, y] = wilderness(g, 6)
    expect(ask(x, y).verdict).toBe('pusto')

    const line = firstLine(g, p)
    expect(ask(line.a.x, line.a.y)).toMatchObject({verdict: 'dobrze', to: {name: line.b.name, stop: true, linked: true}})
  })

  it('za róg jeździ się za grosze, do sąsiedniej wsi za parę złotych, a na drugi koniec świata za fortunę', () => {
    expect(fare(MIN_TRIP, 1)).toBeLessThanOrEqual(2)
    expect(fare(NEXT_VILLAGE, 1)).toBeGreaterThanOrEqual(7)
    expect(fare(44, 1)).toBeGreaterThanOrEqual(9)
    expect(fare(600, 1)).toBeGreaterThan(100)
    expect(keenness(10)).toBe(0)
    expect(keenness(MIN_TRIP)).toBeGreaterThan(0)
    expect(keenness(NEXT_VILLAGE)).toBe(1)
  })

  it('w jednej małej wsi dwa przystanki stoją puste, a w dużym mieście tramwaj ma kogo wozić', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.level = 30
    p.money = 1e8
    const [x, y] = wilderness(g, 10)
    const home = house(g, p, x, y - 8, 'Tramwajowo', 'papowka')
    const town = g.world.towns.get(home.town!)!
    g.world.link('tram', x, y, 2)
    const lay = (n: number): void => {
      for (let i = 0; i < n; i++) g.world.link('tram', x + i, y, 2)
      g.game.network.joined(
        'tram',
        Array.from({length: n + 1}, (_, i) => ({x: x + i, y}))
      )
    }
    lay(30)
    const stop = (i: number): Station => {
      const s: Station = {
        id: g.world.newId(),
        name: `T${i}`,
        layer: 'tram',
        x: x + i,
        y,
        axis: 2,
        side: 0,
        level: 1,
        owner: p.id,
        town: town.id,
        waiting: {},
        cargo: {}
      }
      g.world.addStation(s)
      return s
    }
    const settle = (i: number, people: number): void => {
      g.world.addBuilding({
        id: g.world.newId(),
        type: 'blok',
        x: x + i,
        y: y + 3,
        turn: 0,
        town: town.id,
        owner: p.id,
        stock: {},
        staff: 1,
        people
      })
    }
    const [one, two] = [stop(1), stop(9)]
    settle(1, 100)
    settle(8, 100)
    g.run(60)
    expect(one.waiting).toEqual({})
    expect(two.waiting).toEqual({})
    // To samo miasto, tylko większe: na drugi koniec idzie się już kwadrans
    const far = stop(28)
    settle(27, 100)
    g.run(60)
    expect(one.waiting[far.id]).toBeGreaterThan(0)
    expect(one.waiting[two.id]).toBeUndefined()
  })
})
