import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import type {Building, Player} from '../src/server/types.ts'
import {BUILDING_LIST, type BuildingType, buildingType} from '../src/shared/catalog/buildings.ts'
import {Z_MATERIALOW_OD} from '../src/shared/catalog/budynki/materialy.ts'
import {STATEK_LIST} from '../src/shared/catalog/statki.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import {REGION_LIST} from '../src/shared/handel.ts'
import {miejsceNa, PODRECZNY} from '../src/shared/surowce.ts'
import {zHurtowni} from '../src/shared/zamawianie.ts'
import {rozpocznij, TestGame} from './pomoc.ts'
import {Kraina} from './surowce-pomoc.ts'

/** Buduje się tylko ze swojego: skład podręczny i własne magazyny, a hurtownia zostaje dla zakładów */

function bogaty(store = new Store(':memory:')): {g: TestGame; p: Player; t: {x: number; y: number}} {
  const g = new TestGame(store)
  const p = g.join('ala')
  p.goal = 999
  p.money = 1e6
  p.level = 30
  const {x, y} = g.world.towns.get(g.world.spawnTown!)!
  return {g, p, t: {x, y}}
}

/** Puste miejsce na taki budynek: pokazuje je budowa, która zaraz znika */
function miejsce(g: TestGame, p: Player, type: string, t: {x: number; y: number}): {x: number; y: number} {
  const {x, y, id} = rozpocznij(g, p, type, t)
  g.do(p, {t: 'zburz-budynek', id})
  p.depot = {}
  return {x, y}
}

describe('budowa bez własnych materiałów', () => {
  it('nie zaczyna się, a wycena mówi, czego i ile brakuje', () => {
    const {g, p, t} = bogaty()
    const at = miejsce(g, p, 'blok', t)
    p.depot = {cegly: 20}
    const wycena = g.do(p, {t: 'wycena-budowy', type: 'blok', ...at}).wycena!
    expect(wycena.brak).toEqual([{goods: 'cegly', trzeba: 45, ma: 20}])
    expect(wycena.pozycje).toMatchObject([{goods: 'cegly', n: 20, skad: {podreczny: true}}])
    const [kasa, budynki] = [p.money, p.stats.budynki]
    expect(g.refusal(p, {t: 'budynek', type: 'blok', ...at, dostawa: 1e6})).toMatch(/^Brakuje: Cegły 25\./)
    expect([p.money, p.stats.budynki, p.depot]).toEqual([kasa, budynki, {cegly: 20}])
    expect(g.world.blocked(at.x, at.y)).toBe(false)
    p.depot.cegly = 45
    expect(g.do(p, {t: 'wycena-budowy', type: 'blok', ...at}).wycena!.brak).toBeUndefined()
    g.do(p, {t: 'budynek', type: 'blok', ...at})
    expect(p.depot).toEqual({})
  })

  it('wymienia wszystko, czego brakuje, także towar z dalekiej krainy', () => {
    const {g, p, t} = bogaty()
    const igloo = miejsce(g, p, 'igloo', t)
    expect(g.refusal(p, {t: 'budynek', type: 'igloo', ...igloo})).toMatch(/^Brakuje: Lód z lodowca 25\./)
    const torii = miejsce(g, p, 'torii', t)
    p.depot = {drewno: 150}
    expect(g.refusal(p, {t: 'budynek', type: 'torii', ...torii})).toMatch(/^Brakuje: Drewno 50, Bambus 60\./)
  })

  it('przebudowa też czeka na materiały, a stary dom stoi dalej', () => {
    const {g, p, t} = bogaty()
    const {id} = rozpocznij(g, p, 'dom', t)
    g.run(60)
    const {upgrades} = g.do(p, {t: 'budynek-info', id}).building!
    expect(upgrades.find(u => u.to === 'kamienica')!.wycena!.brak).toEqual([{goods: 'cegly', trzeba: 10, ma: 0}])
    expect(g.refusal(p, {t: 'ulepsz-budynek', id, to: 'kamienica'})).toMatch(/^Brakuje: Cegły 10\./)
    expect(g.world.buildings.get(id)).toMatchObject({type: 'dom'})
    p.depot = {cegly: 10}
    g.do(p, {t: 'ulepsz-budynek', id, to: 'kamienica'})
    expect(g.world.buildings.get(id)).toMatchObject({type: 'kamienica', budowa: {z: 'dom'}})
  })
})

describe('to, co kupiono przed zmianą', () => {
  it('leży w magazynie i dalej nadaje się na budowy', () => {
    const {g, p, t} = bogaty()
    const plac = rozpocznij(g, p, 'plac-skladowy', t)
    g.run(60)
    const at = miejsce(g, p, 'blok', t)
    plac.stock = {cegly: 50}
    plac.naBudowe = {cegly: 50}
    g.put(p, at.x, at.y - 1)
    g.do(p, {t: 'budynek', type: 'blok', ...at})
    expect([plac.stock, plac.naBudowe]).toEqual([{cegly: 5}, {cegly: 5}])
  })

  it('dostawa z hurtowni w drodze do magazynu dojeżdża i też jest na budowy', () => {
    const g = new Kraina()
    const plac = g.budynek('plac-skladowy', 0, 0)
    g.world.addTransport({
      id: g.world.newId(),
      player: g.p.id,
      do: plac.id,
      goods: 'cegly',
      n: 80,
      skad: {hurtownia: true},
      x: plac.x + 200,
      y: plac.y,
      wyjazd: g.now,
      przyjazd: g.now + 30_000,
      koszt: 100,
      naBudowe: 80
    })
    g.run(35)
    expect([plac.stock, plac.naBudowe, plac.naZaklady]).toEqual([{cegly: 80}, {cegly: 80}, undefined])
  })

  it('budowa z ciężarówką z hurtowni kończy się po restarcie, a przerwana oddaje materiał', () => {
    const store = new Store(':memory:')
    const {g, p, t} = bogaty(store)
    const [a, b] = [rozpocznij(g, p, 'blok', t), rozpocznij(g, p, 'blok', t)]
    for (const {budowa} of [a, b])
      budowa!.dostawy = [{goods: 'cegly', n: 45, skad: {hurtownia: true}, x: 0, y: 0, wyjazd: g.now, przyjazd: g.now + 20_000, koszt: 2199}]
    g.world.touch('budynek', a)
    g.world.touch('budynek', b)
    g.world.save()
    const po = new TestGame(store)
    po.now = g.now
    const {id} = po.join('ala')
    const ja = po.world.players.get(id)!
    po.put(ja, b.x, b.y - 1)
    po.do(ja, {t: 'zburz-budynek', id: b.id})
    expect(ja.depot.cegly).toBe(45)
    po.run((a.budowa!.do - po.now) / 1000 + 1)
    expect(po.world.buildings.get(a.id)!.budowa).toBeUndefined()
  })
})

describe('hurtownia wozi tylko dla zakładów', () => {
  /** Hałda, a za płotem cegielnia, która czeka na węgiel */
  function cegielnia(store = new Store(':memory:')): {g: Kraina; halda: Building; zaklad: Building} {
    const g = new Kraina(1, store)
    g.p.money = 1e6
    g.p.level = 30
    return {g, halda: g.budynek('halda', 0, 0), zaklad: g.budynek('cegielnia', 4, 0)}
  }
  const zamow = (g: Kraina, b: Building, goods: Goods, n: number): void =>
    void g.do(g.p, {t: 'zamow-towar', do: b.id, z: null, goods, n, price: zHurtowni(goods, n).koszt})

  it('nie przyjeżdża tam, gdzie nie ma kto tego zużyć', () => {
    const {g, halda} = cegielnia()
    const sam = g.budynek('halda', 60, 0)
    const plac = g.budynek('plac-skladowy', 0, 4)
    const odmowa = /tylko to, co zużyje zakład połączony z tym magazynem/
    const nie = (b: Building, goods: Goods): string => g.refusal(g.p, {t: 'zamow-towar', do: b.id, z: null, goods, n: 10, price: 1e6})
    expect(nie(plac, 'cegly')).toMatch(odmowa)
    expect(nie(halda, 'ruda')).toMatch(odmowa)
    expect(nie(sam, 'wegiel')).toMatch(odmowa)
    const {magazyny} = g.do(g.p, {t: 'surowce'}).surowce!
    expect(magazyny.map(m => m.hurt)).toEqual([['wegiel'], undefined, undefined])
    zamow(g, halda, 'wegiel', 40)
  })

  it('takiego węgla nie weźmie budowa, a cegielnia robi z niego cegły, z których już wolno budować', () => {
    const {g, halda, zaklad} = cegielnia()
    const {p} = g
    zaklad.staff = 0
    zamow(g, halda, 'wegiel', 200)
    g.run(120)
    expect((halda.naZaklady?.wegiel ?? 0) + (zaklad.naZaklady?.wegiel ?? 0)).toBe(200)
    expect(halda.stock.wegiel).toBe(halda.naZaklady!.wegiel)
    g.put(p, halda.x + 12, halda.y)
    const {brak} = g.do(p, {t: 'wycena-budowy', type: 'familok', x: halda.x + 12, y: halda.y + 2}).wycena!
    expect(brak).toEqual([{goods: 'wegiel', trzeba: 10, ma: 0}])
    g.run(4)
    expect(p.depot).toEqual({})
    const plac = g.budynek('plac-skladowy', 4, 4)
    zaklad.staff = 1
    g.run(900)
    expect(plac.stock.cegly).toBeGreaterThan(50)
    expect([plac.naZaklady, plac.naBudowe]).toEqual([undefined, undefined])
    expect(g.do(p, {t: 'wycena-budowy', type: 'blok', x: halda.x + 12, y: halda.y + 2}).wycena!.brak).toBeUndefined()
  })

  it('nie da się go wynieść z placu, z magazynu ani odzyskać z rozbiórki', () => {
    const {g, halda, zaklad} = cegielnia()
    const {p} = g
    zaklad.staff = 0
    zamow(g, halda, 'wegiel', 300)
    g.run(120)
    expect(zaklad.stock.wegiel).toBeGreaterThan(50)
    for (const b of [halda, zaklad]) {
      g.put(p, b.x, b.y - 1)
      expect(g.refusal(p, {t: 'wez-towar', id: b.id, goods: 'wegiel', count: 1})).toMatch(/czeka na budowy i zakłady/)
    }
    const [reszta, naPlacu] = [halda.stock.wegiel!, zaklad.stock.wegiel!]
    const inna = g.budynek('halda', 30, 0, {stock: {wegiel: 800 - naPlacu}})
    for (const b of [zaklad, halda]) {
      g.put(p, b.x, b.y - 1)
      g.do(p, {t: 'zburz-budynek', id: b.id})
    }
    // Plac zakładu trafia do drugiej hałdy ze znakiem, a gdy ta jest pełna, resztę bierze skup, nigdy skład podręczny
    expect(reszta).toBeGreaterThan(0)
    expect(inna.stock.wegiel).toBe(800)
    expect(inna.naZaklady).toEqual({wegiel: naPlacu})
    expect(p.depot).toEqual({})
  })

  it('przewieziony do drugiego magazynu i po restarcie dalej jest tylko dla zakładów', () => {
    const store = new Store(':memory:')
    const {g, halda, zaklad} = cegielnia(store)
    halda.stock = {wegiel: 100}
    halda.naZaklady = {wegiel: 70}
    zaklad.stock = {wegiel: 120}
    zaklad.staff = 0
    const druga = g.budynek('halda', 60, 0)
    g.do(g.p, {t: 'zamow-towar', do: druga.id, z: halda.id, goods: 'wegiel', n: 50, price: 1e6})
    // Najpierw jadą swoje: hurtowe i tak czekają na zakład, który stoi tutaj
    expect([halda.stock, halda.naZaklady]).toEqual([{wegiel: 50}, {wegiel: 50}])
    g.world.save()
    const po = new Kraina(1, store)
    po.now = g.now
    po.run(60)
    const nowa = po.world.buildings.get(druga.id)!
    expect([nowa.stock, nowa.naZaklady]).toEqual([{wegiel: 50}, {wegiel: 20}])
  })

  it('pociąg go nie rusza, nawet gdy na końcu trasy czeka zakład', () => {
    const g = new Kraina()
    g.tor([
      [0, 0],
      [120, 0]
    ])
    const [a, b] = [g.stop('Hałda', 6), g.stop('Cegielnia', 114)]
    const halda = g.budynek('halda', 6, 3, {stock: {wegiel: 300}})
    const cel = g.budynek('cegielnia', 114, 3)
    halda.naZaklady = {wegiel: 200}
    const t = g.towarowy(8, 0, 2)
    g.zatrudnij(t, [a, b])
    g.run(500)
    expect(cel.naZaklady).toBeUndefined()
    expect([halda.stock, halda.naZaklady]).toEqual([{wegiel: 200}, {wegiel: 200}])
  })

  it('zapas na budowy liczy się bez niego', () => {
    const {g, halda, zaklad} = cegielnia()
    zaklad.stock = {wegiel: 120}
    zaklad.staff = 0
    halda.stock = {wegiel: 150}
    halda.naZaklady = {wegiel: 150}
    halda.ustaw = {wegiel: {zapas: 100}}
    zaklad.stock = {}
    g.run(60)
    // Zapasu pilnuje się dla budów, więc towaru, z którego i tak nic nie zbudują, zakład nie musi zostawiać
    expect(zaklad.stock.wegiel).toBe(120)
    expect(halda.naZaklady).toEqual({wegiel: 30})
  })

  it('statku też się z niego nie zbuduje', () => {
    const {g, p, t} = bogaty()
    const hala = rozpocznij(g, p, 'hala-magazyn', t)
    g.run(120)
    hala.stock = {stal: 100}
    hala.naZaklady = {stal: 90}
    g.run(4)
    // Ekran i serwer liczą to samo: tyle, ile naprawdę da się zużyć
    expect(g.events('ja').findLast(([, ja]) => ja.zapasy)?.[1].zapasy).toEqual({stal: 10})
  })
})

// --- Nikt nie utyka ---

const naSprzedaz = BUILDING_LIST.filter(b => b.price !== null)

/**
 * Od którego poziomu da się samemu mieć ten towar. Kram każdej krainy sprzedaje swój od razu, a resztę robi zakład, który
 * trzeba najpierw postawić z tego, co już się ma. Brak wpisu = nigdy, bo zakład czeka na własny wyrób.
 */
function odPoziomu(): Map<Goods, number> {
  const znane = new Map<Goods, number>(REGION_LIST.map(g => [g, 1]))
  for (let zmiana = true; zmiana;) {
    zmiana = false
    for (const b of naSprzedaz) {
      if (!b.makes) continue
      const trzeba = [...(b.needs ?? []), ...(Object.keys(b.materials ?? {}) as Goods[])]
      const poziom = Math.max(b.level, ...trzeba.map(g => znane.get(g) ?? Infinity))
      if (poziom >= (znane.get(b.makes) ?? Infinity)) continue
      znane.set(b.makes, poziom)
      zmiana = true
    }
  }
  return znane
}

describe('każdą rzecz z katalogu da się zbudować ze swojego', () => {
  const znane = odPoziomu()

  it('każdy towar da się zdobyć, zanim cokolwiek go zechce', () => {
    expect((Object.keys(GOODS) as Goods[]).filter(g => !znane.has(g))).toEqual([])
    const zaWczesnie = [...naSprzedaz, ...STATEK_LIST].flatMap(r =>
      (Object.keys(r.materials ?? {}) as Goods[]).filter(g => znane.get(g)! > r.level).map(g => `${r.id}: ${g}`)
    )
    expect(zaWczesnie).toEqual([])
  })

  it('przed czwartym poziomem nic nie chce materiałów, także z przepisu wpisanego ręcznie', () => {
    const zaWczesnie = BUILDING_LIST.filter(b => b.level < Z_MATERIALOW_OD && b.materials)
    expect(zaWczesnie.map(b => b.id)).toEqual([])
  })

  it('zakłady na deski, cegły i stal stoją bez niczego albo z tego, co jest wcześniej', () => {
    const z = (id: string): Goods[] => Object.keys(buildingType(id).materials ?? {}) as Goods[]
    for (const id of ['wyrab', 'traczka', 'kopalnia', 'cegielnia', 'plac-skladowy', 'halda']) expect(z(id), id).toEqual([])
    expect(z('odkrywka').toSorted()).toEqual(['cegly', 'deski'])
    expect(z('huta')).toEqual(['cegly'])
  })

  it('na każdy towar jest magazyn, który nie potrzebuje go do budowy, a pierwszy wystarczy na skład podręczny', () => {
    const magazyny = naSprzedaz.filter(b => b.magazyn)
    const wczesny = (g: Goods): BuildingType | undefined =>
      magazyny.filter(m => miejsceNa(m, g) && !m.materials?.[g]).toSorted((a, b) => a.level - b.level)[0]
    for (const g of Object.keys(GOODS) as Goods[]) {
      const m = wczesny(g)
      expect(m, g).toBeDefined()
      expect(m!.level, g).toBeLessThanOrEqual(6)
      for (const n of Object.values(m!.materials ?? {})) expect(n, m!.id).toBeLessThanOrEqual(PODRECZNY)
    }
    // Czego trzeba więcej niż zmieści skład podręczny, na to magazyn musi być dostępny wcześniej niż sam budynek
    for (const b of naSprzedaz)
      for (const [g, n] of Object.entries(b.materials ?? {}) as [Goods, number][])
        if (n > PODRECZNY) expect(wczesny(g)!.level, `${b.id}: ${g}`).toBeLessThanOrEqual(b.level)
  })
})
