import {describe, expect, it} from 'vitest'
import {incomeOf, totalIncome} from '../src/server/sim/ziemia.ts'
import {details as miasto} from '../src/server/do/town.ts'
import {sumsOf} from '../src/server/sim/towns.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Town} from '../src/server/types.ts'
import {REFUND} from '../src/shared/balance.ts'
import {cenaPrzebudowy, czynny, gotowy, materialyNa} from '../src/shared/budowy.ts'
import {wartoscMaterialow, Z_MATERIALOW_OD} from '../src/shared/catalog/budynki/materialy.ts'
import {BUILDING_LIST, buildingType, wartoscOf} from '../src/shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import {distance} from '../src/shared/geo.ts'
import {cenaHurtowa, czasDostawy, czasRoboty, HURTOWNIA_DALEKO, kosztDostawy, type WycenaBudowy} from '../src/shared/surowce.ts'
import {effectAt} from '../src/shared/skutki-budynkow.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {raise, rozpocznij, TestGame} from './pomoc.ts'

function start(store = new Store(':memory:')): {g: TestGame; p: Player; t: Town} {
  const g = new TestGame(store)
  const p = g.join('ala')
  p.goal = 999
  return {g, p, t: g.world.towns.get(g.world.spawnTown!)!}
}

/** Bogaty gracz na wysokim poziomie, żeby mówić tylko o budowaniu */
function bogaty(p: Player, money = 1e6): void {
  p.money = money
  p.level = 30
}

/** Wolne miejsce na budynek w tej okolicy */
function gdzie(g: TestGame, p: Player, type: string, t: {x: number; y: number}): {x: number; y: number} {
  const {size} = buildingType(type)
  for (let r = 4; r < 40; r++)
    for (let dx = -r; dx <= r; dx++)
      for (const dy of [-r, r]) {
        const [x, y] = [t.x + dx, t.y + dy]
        const wolne = cellsOf({...buildingType(type), id: `wolne${size}`, plan: undefined} as never).every(c =>
          g.world.vacant(x + c.x, y + c.y)
        )
        if (!wolne) continue
        g.put(p, x, y - 1)
        return {x, y}
      }
  throw new Error('Nie ma wolnego miejsca')
}

const wycen = (g: TestGame, p: Player, type: string, at: {x: number; y: number}, id?: number): WycenaBudowy =>
  g.do(p, {t: 'wycena-budowy', type, x: at.x, y: at.y, ...(id !== undefined && {id})}).wycena!

describe('czas budowy', () => {
  it('dom stoi na mapie od razu, a działa dopiero po otwarciu', () => {
    const {g, p, t} = start()
    const xp = p.xp
    const b = rozpocznij(g, p, 'dom', t)
    expect(b.budowa).toMatchObject({od: g.now, do: g.now + czasRoboty(420), dostawy: []})
    expect(gotowy(b)).toBe(false)
    expect(g.world.blocked(b.x, b.y)).toBe(true)
    // Cel „postaw dom” zalicza się od pierwszej łopaty, a doświadczenie jest za gotowy dom
    expect(p.stats.budynki).toBe(1)
    expect(p.xp).toBe(xp)
    expect(sumsOf(g.game, t).homes).not.toContain(b)
    const miejsca = sumsOf(g.game, t).housing
    g.run(czasRoboty(420) / 1000 - 2)
    expect(b.budowa).toBeDefined()
    expect([b.people, incomeOf(g.game, b)]).toEqual([0, 0])
    g.run(4)
    expect(b.budowa).toBeUndefined()
    expect(p.xp).toBeGreaterThan(xp)
    expect(sumsOf(g.game, t).housing).toBe(miejsca + 10)
    g.run(120)
    expect(b.people).toBeGreaterThan(0)
    expect(incomeOf(g.game, b)).toBeGreaterThan(0)
  })

  it('pierwszy dach nowego gracza stoi w kilkanaście sekund', () => {
    const {g, p, t} = start()
    const b = rozpocznij(g, p, 'papowka', t)
    expect(b.budowa!.do - g.now).toBeLessThanOrEqual(15_000)
    g.run(16)
    expect(gotowy(b)).toBe(true)
  })

  it('plac budowy nie daje nastroju, skutków, pracy ani wartości, a gotowy budynek daje wszystko', () => {
    const {g, p, t} = start()
    const dom = raise(g, p, 'papowka', t)
    const szpital = rozpocznij(g, p, 'szpital', dom)
    const w = g.world
    const moc = (): number => effectAt('leczenie', dom.x, dom.y, w.buildings.values())
    const majatek = (): number => miasto(g.game, t.id).shares.find(s => s.id === p.id)?.value ?? 0
    const przed = {jobs: sumsOf(g.game, t).jobs, moc: moc(), majatek: majatek()}
    expect(przed.moc).toBe(0)
    expect(czynny(szpital)).toMatchObject({price: 0, size: 3})
    expect(czynny(szpital).jobs).toBeUndefined()
    expect(w.townBuildings.get(t.id)!.has(szpital.id)).toBe(true)
    // Do urzędu niegotowy szpital się nie liczy, bo za chwilę można go zwinąć i odzyskać pieniądze
    expect(przed.majatek).toBeLessThan(10_000)
    g.now = szpital.budowa!.do
    g.run(1)
    expect(sumsOf(g.game, t).jobs).toBe(przed.jobs + buildingType('szpital').jobs!)
    expect(majatek() - przed.majatek).toBe(wartoscOf(buildingType('szpital')))
    t.population = 5000
    g.run(2)
    expect(moc()).toBeGreaterThan(0)
  })

  it('w sklepie w budowie niczego się nie kupi', () => {
    const {g, p, t} = start()
    const kram = rozpocznij(g, p, 'ciucholand', t)
    g.put(p, kram.x, kram.y - 1)
    expect(g.refusal(p, {t: 'sklep', id: kram.id})).toBe('Tu jeszcze trwa budowa')
    g.run(60)
    expect(g.do(p, {t: 'sklep', id: kram.id}).ok).toBe(true)
  })

  it('restart serwera i nieobecność właściciela niczego nie gubią', () => {
    const store = new Store(':memory:')
    const {g, p, t} = start(store)
    const b = rozpocznij(g, p, 'blok', t)
    const koniec = b.budowa!.do
    g.game.leave(p.id)
    g.world.save()
    const po = new TestGame(store)
    po.now = koniec - 1000
    po.run(0.5)
    const dalej = po.world.buildings.get(b.id)!
    expect(dalej.budowa).toEqual(b.budowa)
    po.run(2)
    expect(dalej.budowa).toBeUndefined()
    // Serwer stał dłużej, niż trwała budowa: dom jest gotowy zaraz po starcie
    const pozniej = new TestGame(store)
    pozniej.now = koniec + 3_600_000
    pozniej.run(1)
    expect(gotowy(pozniej.world.buildings.get(b.id)!)).toBe(true)
    pozniej.world.save()
    expect(store.all<Building>('budynek').find(o => o.id === b.id)!.budowa).toBeUndefined()
  })

  it('opis budowy idzie siecią dwa razy: na początku i na końcu', () => {
    const {g, p, t} = start()
    const b = rozpocznij(g, p, 'szpital', t)
    t.population = 500
    g.sent.length = 0
    const ile = (): number => g.events('budynek').filter(([, info]) => info.id === b.id).length
    g.run((b.budowa!.do - g.now) / 1000 - 1)
    expect(ile()).toBe(0)
    g.run(2.5)
    const [gotowe] = g.events('budynek').filter(([, info]) => info.id === b.id)
    expect(gotowe![1].budowa).toBeUndefined()
  })

  it('stary zapis bez budowy to gotowy dom', () => {
    const store = new Store(':memory:')
    const {g, p, t} = start(store)
    const b = raise(g, p, 'dom', t)
    expect('budowa' in b).toBe(false)
    g.world.save()
    expect(gotowy(new TestGame(store).world.buildings.get(b.id)!)).toBe(true)
  })
})

describe('materiały', () => {
  it('jadą najpierw ze składu podręcznego, potem z najbliższego magazynu, a reszta z hurtowni', () => {
    const {g, p, t} = start()
    const plac = raise(g, p, 'plac-skladowy', t)
    const dalszy = raise(g, p, 'plac-skladowy', {x: t.x + 25, y: t.y})
    plac.stock = {cegly: 20}
    dalszy.stock = {cegly: 10}
    p.depot = {cegly: 5}
    bogaty(p)
    const at = gdzie(g, p, 'blok', plac)
    const w = wycen(g, p, 'blok', at)
    const [cegly] = materialyNa(buildingType('blok'))
    expect(cegly).toEqual(['cegly', 45])
    const far = (b: Building): number => distance(b.x + 1, b.y + 1, at.x + 1, at.y + 1)
    expect(w.pozycje.map(q => [q.n, q.skad])).toEqual([
      [5, {podreczny: true}],
      [20, {magazyn: plac.id}],
      [10, {magazyn: dalszy.id}],
      [10, {hurtownia: true}]
    ])
    expect(w.pozycje.map(q => q.dostawa)).toEqual([
      0,
      kosztDostawy(far(plac), 20),
      kosztDostawy(far(dalszy), 10),
      kosztDostawy(HURTOWNIA_DALEKO, 10)
    ])
    expect(w.pozycje.map(q => q.towar)).toEqual([0, 0, 0, cenaHurtowa('cegly', 10)])
    expect(w.pozycje[1]).toMatchObject({typ: 'plac-skladowy', nazwa: t.name})
    expect(w.koszt).toBe(w.pozycje.reduce((sum, q) => sum + q.dostawa + q.towar, 0))
    expect(w.czas).toBeGreaterThan(czasDostawy(HURTOWNIA_DALEKO))
    // Sama wycena niczego nie zabiera
    expect([p.depot, plac.stock, dalszy.stock]).toEqual([{cegly: 5}, {cegly: 20}, {cegly: 10}])

    const kasa = p.money
    const id = g.do(p, {t: 'budynek', type: 'blok', ...at, dostawa: w.koszt}).id!
    const {budowa, town} = g.world.buildings.get(id)!
    expect(town).not.toBeNull()
    expect(kasa - p.money).toBeGreaterThanOrEqual(buildingType('blok').price! + w.koszt)
    expect([p.depot, plac.stock, dalszy.stock]).toEqual([{}, {}, {}])
    expect(budowa!.do - budowa!.od).toBe(w.czas)
    for (const d of budowa!.dostawy) expect(d.przyjazd).toBeLessThanOrEqual(budowa!.do)
  })

  it('dwa towary z jednego miejsca jadą razem i płacą za drogę raz', () => {
    const {g, p, t} = start()
    bogaty(p)
    const at = gdzie(g, p, 'lesniczowka', t)
    const w = wycen(g, p, 'lesniczowka', at)
    expect(w.pozycje.length).toBe(2)
    expect(w.pozycje.reduce((sum, q) => sum + q.dostawa, 0)).toBe(kosztDostawy(HURTOWNIA_DALEKO, 6))
  })

  it('kto nie ma niczego, i tak zbuduje, tylko drożej', () => {
    const {g, p, t} = start()
    bogaty(p, 20_000)
    const at = gdzie(g, p, 'blok', t)
    const w = wycen(g, p, 'blok', at)
    expect(w.pozycje).toEqual([expect.objectContaining({goods: 'cegly', n: 45, skad: {hurtownia: true}})])
    g.do(p, {t: 'budynek', type: 'blok', ...at, dostawa: w.koszt})
  })

  it('bez pieniędzy na dostawę budowa się nie zaczyna i nic nie znika', () => {
    const {g, p, t} = start()
    const plac = raise(g, p, 'plac-skladowy', t)
    plac.stock = {cegly: 20}
    bogaty(p)
    const at = gdzie(g, p, 'blok', plac)
    const {koszt} = wycen(g, p, 'blok', at)
    p.money = buildingType('blok').price! + koszt - 1
    expect(g.refusal(p, {t: 'budynek', type: 'blok', ...at, dostawa: koszt})).toMatch(/Brakuje/)
    expect(plac.stock).toEqual({cegly: 20})
    expect(g.world.blocked(at.x, at.y)).toBe(false)
  })

  it('dwie budowy nie dostaną tych samych cegieł: druga pyta jeszcze raz o wyższą cenę', () => {
    const {g, p, t} = start()
    const plac = raise(g, p, 'plac-skladowy', t)
    plac.stock = {cegly: 45}
    bogaty(p)
    const jeden = gdzie(g, p, 'blok', plac)
    const w = wycen(g, p, 'blok', jeden)
    expect(w.pozycje.length).toBe(1)
    g.do(p, {t: 'budynek', type: 'blok', ...jeden, dostawa: w.koszt})
    const drugi = gdzie(g, p, 'blok', plac)
    const kasa = p.money
    expect(g.refusal(p, {t: 'budynek', type: 'blok', ...drugi, dostawa: w.koszt})).toMatch(/kosztują teraz/)
    expect(p.money).toBe(kasa)
    const nowa = wycen(g, p, 'blok', drugi)
    expect(nowa.koszt).toBeGreaterThan(w.koszt)
    g.do(p, {t: 'budynek', type: 'blok', ...drugi, dostawa: nowa.koszt})
    expect(plac.stock).toEqual({})
  })
})

describe('rozbiórka i przebudowa', () => {
  it('przerwana budowa oddaje całą cenę, a materiały wracają tam, skąd wyjechały', () => {
    const {g, p, t} = start()
    const plac = raise(g, p, 'plac-skladowy', t)
    plac.stock = {cegly: 20}
    // Część kupiona w hurtowni: po powrocie nadal nie będzie na sprzedaż
    plac.naBudowe = {cegly: 12}
    p.depot = {cegly: 5}
    bogaty(p)
    const at = gdzie(g, p, 'blok', plac)
    const id = g.do(p, {t: 'budynek', type: 'blok', ...at}).id!
    const [kasa, budynki] = [p.money, p.stats.budynki]
    g.run(5)
    p.money = kasa
    g.do(p, {t: 'zburz-budynek', id})
    expect(p.money - kasa).toBe(buildingType('blok').price!)
    expect(plac.stock).toEqual({cegly: 20})
    expect(plac.naBudowe).toEqual({cegly: 12})
    // Zapłacone w hurtowni też jest już twoje
    expect(p.depot).toEqual({cegly: 25})
    // Postaw i zwiń w kółko nie nabija ani celu, ani doświadczenia
    expect(p.stats.budynki).toBe(budynki! - 1)
    const {xp} = p
    g.now += 600_000
    g.run(1)
    expect(p.xp).toBe(xp)
  })

  it('przebudowa zostawia lokatorów i czynsz do samego końca', () => {
    const {g, p, t} = start()
    const b = raise(g, p, 'dom', t)
    g.run(200)
    const ludzi = b.people!
    expect(ludzi).toBeGreaterThan(0)
    const czynsz = totalIncome(g.game, p.id)
    bogaty(p)
    g.put(p, b.x, b.y - 1)
    const w = wycen(g, p, 'kamienica', b, b.id)
    expect(w.pozycje.map(q => [q.goods, q.n])).toEqual([['cegly', 10]])
    const kasa = p.money
    const {upgrades} = g.do(p, {t: 'budynek-info', id: b.id}).building!
    const [, cena] = [0, upgrades.find(u => u.to === 'kamienica')!.price]
    expect(cena).toBe(1700 - 420 - 10 * GOODS.cegly.price)
    g.do(p, {t: 'ulepsz-budynek', id: b.id, to: 'kamienica', dostawa: w.koszt})
    expect(kasa - p.money).toBe(cena + w.koszt)
    expect(b).toMatchObject({type: 'kamienica', people: ludzi, budowa: {z: 'dom'}})
    expect(totalIncome(g.game, p.id)).toBeCloseTo(czynsz)
    expect(g.do(p, {t: 'budynek-info', id: b.id}).building).toMatchObject({type: 'dom', room: 10, upgrades: []})
    expect(g.refusal(p, {t: 'ulepsz-budynek', id: b.id, to: 'blizniak'})).toMatch(/trwa budowa/)
    g.now = b.budowa!.do
    g.run(1)
    expect(b.budowa).toBeUndefined()
    expect(b.people).toBeGreaterThanOrEqual(ludzi)
    expect(g.do(p, {t: 'budynek-info', id: b.id}).building).toMatchObject({type: 'kamienica', room: 22})
  })

  it('przerwana przebudowa zostawia stary dom i oddaje dopłatę', () => {
    const {g, p, t} = start()
    const b = raise(g, p, 'dom', t)
    g.run(200)
    const ludzi = b.people!
    bogaty(p)
    p.depot = {cegly: 10}
    g.put(p, b.x, b.y - 1)
    g.do(p, {t: 'ulepsz-budynek', id: b.id, to: 'kamienica'})
    const kasa = p.money
    g.do(p, {t: 'zburz-budynek', id: b.id})
    expect(p.money - kasa).toBe(cenaPrzebudowy(buildingType('dom'), buildingType('kamienica')))
    expect(b).toMatchObject({type: 'dom', people: ludzi})
    expect(b.budowa).toBeUndefined()
    expect(p.depot).toEqual({cegly: 10})
    expect(g.world.buildings.get(b.id)).toBe(b)
    // Drugie kliknięcie burzy już sam dom
    g.do(p, {t: 'zburz-budynek', id: b.id})
    expect(g.world.buildings.has(b.id)).toBe(false)
  })

  it('zwrot za gotowy budynek liczy się razem z materiałami', () => {
    const {g, p, t} = start()
    const b = raise(g, p, 'blok', t)
    g.put(p, b.x, b.y - 1)
    const kasa = p.money
    g.do(p, {t: 'zburz-budynek', id: b.id})
    expect(p.money - kasa).toBe(7800 * REFUND)
  })
})

describe('katalog materiałów', () => {
  const nowe = BUILDING_LIST.filter(b => b.wartosc !== undefined)

  it('od poziomu 4 wszystko buduje się z czegoś, a wcześniej z niczego', () => {
    for (const b of BUILDING_LIST) {
      if (b.price === null) continue
      if (b.level >= Z_MATERIALOW_OD) expect(Object.keys(b.materials ?? {}).length, b.id).toBeGreaterThan(0)
      else expect(b.wartosc, b.id).toBeUndefined()
    }
    expect(nowe.length).toBeGreaterThan(150)
  })

  it('cena i materiały dają razem dawną cenę, a materiały to około jednej ósmej', () => {
    for (const b of nowe) {
      const m = wartoscMaterialow(b.materials)
      expect(Math.abs(b.price! + m - b.wartosc!) / b.wartosc!, b.id).toBeLessThan(0.02)
      expect(m / b.wartosc!, b.id).toBeGreaterThan(0.09)
      expect(m / b.wartosc!, b.id).toBeLessThan(0.15)
      expect(b.price! % 10, b.id).toBe(0)
    }
  })

  it('żaden zakład nie wymaga tego, co dopiero sam zrobi', () => {
    for (const b of nowe) for (const co of Object.keys(b.materials!) as Goods[]) expect(co, b.id).not.toBe(b.makes)
  })

  it('każda przebudowa kosztuje tyle, co różnica, choć część przyjeżdża w cegłach', () => {
    for (const from of BUILDING_LIST)
      for (const id of from.into ?? []) {
        const to = buildingType(id)
        const razem = cenaPrzebudowy(from, to) + wartoscMaterialow(Object.fromEntries(materialyNa(to, from)))
        if (to.wartosc !== undefined) expect(razem, `${from.id} → ${id}`).toBeGreaterThanOrEqual(wartoscOf(to) - wartoscOf(from) - 1)
      }
  })
})
