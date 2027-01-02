import {describe, expect, it} from 'vitest'
import {wDrodze} from '../src/server/sim/przewozy.ts'
import {dowiezWszystko} from '../src/server/sim/transport.ts'
import {przeniesZasieg} from '../src/server/sim/trasy.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player} from '../src/server/types.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {cenaNoszenia, type StanTransportu} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

/** Łąka bez niczego, na której nikt sam nie zatrudnia tragarzy */
function laka(store?: Store): Kraina {
  const g = new Kraina(1, store)
  g.dopinaj = false
  g.world.kind = () => Terrain.GRASS
  return g
}
type Kto = {p?: Player; towary?: Goods[] | null; zostaw?: number | null; ile?: number; id?: number}
const zatrudnij = (g: Kraina, z: {id: number}, cel: {id: number}, {p = g.p, towary = null, zostaw = null, ile = 5, id}: Kto = {}): void =>
  void g.do(p, {t: 'tragarze', ...(id !== undefined && {id}), z: z.id, do: cel.id, ile, towary, zostaw})
const stan = (g: Kraina, b: {id: number}, p = g.p): StanTransportu => g.do(p, {t: 'transport', id: b.id}).transport!
const wydane = (g: Kraina): number => g.p.ksiega?.razem.minus.tragarze ?? 0

describe('tragarze', () => {
  it('bez nich nic się samo nie rusza, a z nimi towar idzie tam, gdzie kazano, i to widać', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 300}})
    const huta = g.budynek('huta', 10, 0)
    huta.staff = 0
    g.run(60)
    expect(huta.stock.wegiel).toBeUndefined()
    zatrudnij(g, halda, huta)
    expect(g.run(60, () => wDrodze(g.game).size > 0)).toBe(true)
    const [trasa] = g.world.tragarze.values()
    expect(trasa!.droga!.length).toBeGreaterThan(6)
    expect(g.run(200, () => (huta.stock.wegiel ?? 0) >= 100)).toBe(true)
    expect(g.razem('wegiel')).toBe(300)
  })

  it('kosztują tylko przeniesione sztuki, tym więcej, im dalej, a kto stoi, nic nie bierze', () => {
    const ile = (far: number): number => {
      const g = laka()
      const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
      const plac = g.budynek('hala-magazyn', far, 0)
      g.run(30)
      expect(wydane(g)).toBe(0)
      zatrudnij(g, halda, plac, {ile: 20})
      expect(g.run(300, () => (plac.stock.wegiel ?? 0) >= 100)).toBe(true)
      g.run(10)
      const razem = wydane(g)
      const [trasa] = stan(g, halda).trasy
      expect(Math.abs(razem - cenaNoszenia(trasa!.pol, 100))).toBeLessThan(1.1)
      // Wszystko już przeniesione: kolejne minuty nic nie kosztują
      g.run(120)
      expect(wydane(g) - razem).toBeLessThan(1.1)
      return razem
    }
    expect(ile(14)).toBeGreaterThan(ile(5) + 15)
  })

  it('chodzą najdalej piętnaście pól od ściany do ściany i jest ich najwyżej dwudziestu na trasie', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0)
    const daleka = g.budynek('hala-magazyn', 30, 0)
    const akcja = {t: 'tragarze', z: halda.id, do: daleka.id, ile: 1, towary: null, zostaw: null} as const
    expect(g.refusal(g.p, akcja)).toMatch(/najdalej 15 pól/)
    const bliska = g.budynek('hala-magazyn', 10, 0)
    expect(g.refusal(g.p, {...akcja, do: bliska.id, ile: 21})).toBe('Zła liczba')
    expect(g.refusal(g.p, {...akcja, do: bliska.id, ile: 0})).toBe('Zła liczba')
    expect(g.refusal(g.p, {...akcja, do: halda.id})).toMatch(/dwa różne/)
    zatrudnij(g, halda, bliska, {ile: 20})
    expect(g.refusal(g.p, {...akcja, do: bliska.id})).toMatch(/już tu jest/)
    expect(stan(g, halda).sasiedzi.map(s => s.id)).toEqual([bliska.id])
  })

  it('filtr puszcza tylko wybrane towary, a wpisana liczba zostaje w środku', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 200, ruda: 200}})
    const hala = g.budynek('hala-magazyn', 8, 0)
    zatrudnij(g, halda, hala, {towary: ['ruda'], zostaw: 100, ile: 20})
    g.run(200)
    expect(hala.stock).toEqual({ruda: 100})
    expect(halda.stock).toEqual({wegiel: 200, ruda: 100})
    expect(say(stan(g, halda).trasy[0]!.stoi!.powod)).toMatch(/zostać w środku/)
    expect(g.refusal(g.p, {t: 'tragarze', z: halda.id, do: hala.id, ile: 1, towary: ['meble'], zostaw: null})).toMatch(
      /nie da się tu nosić/
    )
    expect(g.refusal(g.p, {t: 'tragarze', z: halda.id, do: hala.id, ile: 1, towary: [], zostaw: null})).toMatch(/choć jeden/)
  })

  it('kierunek da się odwrócić na istniejącej trasie, a to, co było w drodze, nie ginie', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    zatrudnij(g, halda, hala, {ile: 10})
    g.run(60, () => wDrodze(g.game).size > 3)
    const [trasa] = g.world.tragarze.values()
    zatrudnij(g, hala, halda, {id: trasa!.id, ile: 7})
    expect(g.razem('wegiel')).toBe(100)
    expect(wDrodze(g.game).size).toBe(0)
    g.run(200)
    expect(halda.stock.wegiel).toBe(100)
    expect(g.world.tragarze.size).toBe(1)
    expect(stan(g, halda).trasy[0]).toMatchObject({kierunek: 'tu', ile: 7})
  })

  it('dwa magazyny, które noszą do siebie nawzajem, wyrównują się, zamiast przerzucać towar w kółko', () => {
    const g = laka()
    const a = g.budynek('halda', 0, 0, {stock: {wegiel: 600}})
    const b = g.budynek('halda', 8, 0)
    zatrudnij(g, a, b, {ile: 20})
    zatrudnij(g, b, a, {ile: 20})
    g.run(300)
    expect(Math.abs((a.stock.wegiel ?? 0) - (b.stock.wegiel ?? 0))).toBeLessThan(120)
    const przed = wydane(g)
    g.run(120)
    expect(wydane(g) - przed).toBeLessThan(2)
    // Tego samego towaru nie da się wskazać w obie strony: chodziliby bez końca i bez sensu
    const [tam, zPowrotem] = [...g.world.tragarze.values()]
    zatrudnij(g, a, b, {id: tam!.id, towary: ['wegiel']})
    expect(g.refusal(g.p, {t: 'tragarze', id: zPowrotem!.id, z: b.id, do: a.id, ile: 1, towary: ['wegiel'], zostaw: null})).toMatch(
      /w drugą stronę/
    )
  })

  it('najpierw idzie tam, gdzie stoi praca, a dopiero potem do magazynu', () => {
    const g = laka()
    const kopalnia = g.budynek('odkrywka', 0, 0)
    kopalnia.staff = 0
    const halda = g.budynek('halda', 0, 5)
    const huta = g.budynek('huta', 12, 0)
    huta.staff = 0
    zatrudnij(g, kopalnia, halda, {ile: 20})
    zatrudnij(g, kopalnia, huta, {ile: 3})
    g.run(3)
    kopalnia.stock.ruda = 20
    g.run(60)
    expect([huta.stock.ruda, halda.stock.ruda]).toEqual([20, undefined])
  })

  it('bez pieniędzy stają, mówią czemu i nikt nie wpada w długi', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 700}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    g.p.money = 20
    zatrudnij(g, halda, hala, {ile: 20})
    g.run(200)
    expect(g.p.money).toBeGreaterThanOrEqual(0)
    expect(g.p.money).toBeLessThan(1)
    expect(hala.stock.wegiel).toBeLessThan(200)
    expect(stan(g, halda).trasy[0]!.stoi).toMatchObject({zle: true})
    g.p.money = 1000
    expect(g.run(300, () => hala.stock.wegiel === 700)).toBe(true)
  })

  it('nie przejdą przez mur, ale gdy tylko zrobi się przejście, ruszają', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    g.world.kind = (x: number) => (x === X + 8 ? Terrain.LAKE : Terrain.GRASS)
    zatrudnij(g, halda, hala)
    g.run(30)
    expect(hala.stock.wegiel).toBeUndefined()
    expect(say(stan(g, halda).trasy[0]!.stoi!.powod)).toMatch(/Nie ma tędy przejścia/)
    g.world.kind = () => Terrain.GRASS
    expect(g.run(60, () => (hala.stock.wegiel ?? 0) > 0)).toBe(true)
  })

  it('kto zabudował się dookoła, tego tragarze przechodzą przez jego budynki, ale nigdy przez cudze', () => {
    const g = laka()
    const obca = Object.assign(g.join('obca'), {money: 1e6})
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    // Mur przez całą okolicę, postawiony z jednego budynku
    const mur = (czyj: Player): void => {
      const b = g.budynek('halda', 0, 200, {owner: czyj})
      for (let y = -60; y < 60; y++) g.world.occupied.set(tileKey(X + 8, Y + y), b.id)
    }
    mur(obca)
    zatrudnij(g, halda, hala)
    g.run(30)
    expect(hala.stock.wegiel).toBeUndefined()
    expect(say(stan(g, halda).trasy[0]!.stoi!.powod)).toMatch(/Nie ma tędy przejścia/)
    mur(g.p)
    expect(g.run(60, () => (hala.stock.wegiel ?? 0) > 0)).toBe(true)
    // Gdy tylko da się przejść obok, nikt nie chodzi przez środek
    for (let y = -3; y < 0; y++) g.world.occupied.delete(tileKey(X + 8, Y + y))
    g.world.wezlyVersion++
    g.run(20)
    const droga = [...g.world.tragarze.values()][0]!.droga!
    for (let i = 2; i < droga.length - 2; i += 2) expect(g.world.occupied.has(tileKey(droga[i]!, droga[i + 1]!))).toBe(false)
  })

  it('gdy na ich drodze powstanie taśma, idą obok niej, a nie po niej', () => {
    const g = laka()
    g.world.gen.height = () => 0
    g.put(g.p, X + 8, Y + 1)
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 400}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    zatrudnij(g, halda, hala)
    g.run(20)
    const [trasa] = g.world.tragarze.values()
    const pola = (): string[] => trasa!.droga!.flatMap((v, i, d) => (i % 2 ? [] : [v + ' ' + d[i + 1]])).slice(1, -1)
    const dawna = pola()
    const path = dawna.map(p => p.split(' ').map(Number) as [number, number])
    g.do(g.p, {t: 'tasma', path, z: halda.id, do: hala.id})
    g.run(10)
    expect(pola().filter(p => dawna.includes(p)).length).toBeLessThan(3)
    expect(g.razem('wegiel')).toBe(400)
  })

  it('z cudzego magazynu nikt niczego nie wyniesie, ale do cudzej huty surowiec zanieść wolno', () => {
    const g = laka()
    const ola = g.join('ola')
    ola.money = 1e6
    const moja = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const jej = g.budynek('halda', 8, 0, {owner: ola})
    const huta = g.budynek('huta', 0, 8, {owner: ola})
    huta.staff = 0
    const akcja = {t: 'tragarze', z: moja.id, do: jej.id, ile: 2, towary: null, zostaw: null} as const
    expect(g.refusal(ola, akcja)).toMatch(/cudze miejsce/)
    expect(g.refusal(g.p, akcja)).toMatch(/cudze miejsce/)
    zatrudnij(g, moja, huta)
    expect(g.run(100, () => huta.stock.wegiel === 100)).toBe(true)
    // Właścicielka huty może takich gości odprawić
    const [trasa] = g.world.tragarze.values()
    g.do(ola, {t: 'zwolnij-tragarzy', id: trasa!.id})
    expect(g.world.tragarze.size).toBe(0)
  })

  it('zburzony budynek zwalnia swoich tragarzy, a to, co nieśli, wraca', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    zatrudnij(g, halda, hala, {ile: 10})
    g.run(60, () => wDrodze(g.game).size > 3)
    const przed = g.razem('wegiel') - (hala.stock.wegiel ?? 0)
    g.world.removeBuilding(hala)
    g.run(2)
    expect(g.world.tragarze.size).toBe(0)
    expect(halda.stock.wegiel).toBe(przed)
  })

  it('wyłączenie serwera dostarcza wszystko, a po starcie ci sami ludzie wracają do pracy', () => {
    const store = new Store(':memory:')
    const g = laka(store)
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 400}})
    const hala = g.budynek('hala-magazyn', 12, 0)
    zatrudnij(g, halda, hala, {ile: 12, towary: ['wegiel'], zostaw: 50})
    g.run(60, () => wDrodze(g.game).size > 3)
    dowiezWszystko(g.game)
    g.world.save()
    const po = laka(store)
    po.now = g.now
    expect(po.razem('wegiel')).toBe(400)
    expect([...po.world.tragarze.values()][0]).toMatchObject({ile: 12, towary: ['wegiel'], zostaw: 50})
    const halaPo = po.world.buildings.get(hala.id)!
    expect(po.run(300, () => halaPo.stock.wegiel === 350)).toBe(true)
  })
})

describe('„Podłącz, co trzeba”', () => {
  it('huta dostaje węgiel z rampy i oddaje stal do magazynu po jednym kliknięciu', () => {
    const g = laka()
    const rampa = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 4, 3, {stock: {ruda: 60}})
    const hala = g.budynek('hala-magazyn', 10, 3)
    rampa.cargo.wegiel = 60
    const przed = stan(g, huta)
    expect(przed.trasy).toEqual([])
    expect(przed.rady.map(r => [r.kierunek, r.drugi.id]).sort()).toContainEqual(['tu', rampa.id])
    expect(przed.rady.map(r => [r.kierunek, r.drugi.id]).sort()).toContainEqual(['stad', hala.id])
    g.do(g.p, {t: 'podlacz', id: huta.id})
    expect(stan(g, huta).rady).toEqual([])
    expect(g.run(600, () => (hala.stock.stal ?? 0) >= 10)).toBe(true)
    expect(g.refusal(g.p, {t: 'podlacz', id: huta.id})).toMatch(/nie ma już czego/)
  })
})

describe('zwalnianie i cofanie', () => {
  /** Huta, która ma z kim handlować: rampa, hałda i magazyn na wyroby */
  function zaklad(store?: Store) {
    const g = laka(store)
    const rampa = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 4, 3, {stock: {ruda: 60}})
    const hala = g.budynek('hala-magazyn', 10, 3)
    return {g, rampa, huta, hala}
  }
  const pary = (g: Kraina): string[] => [...g.world.tragarze.values()].map(t => `${t.z} ${t.do}`).sort()

  it('„Cofnij” zwalnia tylko tych, których zatrudniło ostatnie kliknięcie, i gra podpowiada ich dalej', () => {
    const {g, huta, hala} = zaklad()
    zatrudnij(g, huta, hala, {ile: 2})
    const przed = pary(g)
    const {trasy} = g.do(g.p, {t: 'podlacz', id: huta.id})
    expect(trasy!.length).toBeGreaterThan(0)
    g.do(g.p, {t: 'zwolnij-wszystkich', id: huta.id, trasy: trasy!, cofam: true})
    expect(pary(g)).toEqual(przed)
    expect(stan(g, huta).rady.every(r => !r.zwolnieni)).toBe(true)
    expect(g.refusal(g.p, {t: 'zwolnij-wszystkich', id: huta.id, trasy: trasy!})).toMatch(/żadnych tragarzy/)
  })

  it('zwolnieni nie wracają z „Podłącz, co trzeba”, dopóki gracz sam o nich nie poprosi, także po restarcie', () => {
    const store = new Store(':memory:')
    const {g, huta, hala} = zaklad(store)
    g.do(g.p, {t: 'podlacz', id: huta.id})
    const doHali = [...g.world.tragarze.values()].find(t => t.z === huta.id && t.do === hala.id)!
    g.do(g.p, {t: 'zwolnij-tragarzy', id: doHali.id})
    expect(stan(g, huta).rady.filter(r => r.drugi.id === hala.id)).toMatchObject([{kierunek: 'stad', zwolnieni: true}])
    expect(g.refusal(g.p, {t: 'podlacz', id: huta.id})).toMatch(/nie ma już czego/)
    g.world.save()
    const po = laka(store)
    po.now = g.now
    expect(stan(po, huta).rady.some(r => r.zwolnieni)).toBe(true)
    expect(po.do(po.p, {t: 'podlacz', id: huta.id, zwolnieni: true}).trasy).toHaveLength(1)
    expect(pary(po)).toContain(`${huta.id} ${hala.id}`)
    expect(po.p.odprawieni).toBeUndefined()
  })

  it('jednym kliknięciem odchodzą wszyscy moi, a cudzy zostają', () => {
    const {g, rampa, huta, hala} = zaklad()
    const ola = Object.assign(g.join('ola'), {money: 1e6, level: 30})
    const jej = g.budynek('halda', 4, 8, {owner: ola, stock: {wegiel: 50}})
    zatrudnij(g, jej, huta, {p: ola})
    g.do(g.p, {t: 'podlacz', id: huta.id})
    zatrudnij(g, rampa, hala)
    g.do(g.p, {t: 'zwolnij-wszystkich', id: huta.id})
    // Trasa z rampy do hali omija hutę, więc jej to nie dotyczy
    expect(pary(g)).toEqual([`${jej.id} ${huta.id}`, `${rampa.id} ${hala.id}`].sort())
    expect(g.refusal(ola, {t: 'zwolnij-wszystkich', id: hala.id})).toMatch(/żadnych tragarzy/)
  })

  it('kto zatrudni kogoś ręcznie, temu gra przestaje pamiętać zwolnienie, a zburzony budynek znika z pamięci', () => {
    const {g, huta, hala} = zaklad()
    g.do(g.p, {t: 'podlacz', id: huta.id})
    g.do(g.p, {t: 'zwolnij-wszystkich', id: huta.id})
    expect(g.p.odprawieni).toContain(`${huta.id} ${hala.id}`)
    zatrudnij(g, huta, hala)
    expect(g.p.odprawieni).not.toContain(`${huta.id} ${hala.id}`)
    g.world.removeBuilding(hala)
    g.do(g.p, {t: 'podlacz', id: huta.id, zwolnieni: true})
    expect(g.p.odprawieni ?? []).toEqual([])
  })
})

describe('stare światy', () => {
  it('po aktualizacji każde połączenie, które działało samo, ma tragarzy, a dzieje się to raz', () => {
    const store = new Store(':memory:')
    const g = laka(store)
    const s = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 0, 3, {stock: {wegiel: 50, ruda: 50}})
    const hala: Building = g.budynek('hala-magazyn', 6, 3)
    const daleka = g.budynek('hala-magazyn', 40, 3)
    g.world.note('tragarze-za-zasieg', false)
    przeniesZasieg(g.game)
    const trasy = [...g.world.tragarze.values()].map(t => `${t.z} ${t.do}`)
    expect(trasy).toContain(`${s.id} ${huta.id}`)
    expect(trasy).toContain(`${huta.id} ${hala.id}`)
    expect(trasy).toContain(`${s.id} ${hala.id}`)
    expect(trasy).toContain(`${hala.id} ${s.id}`)
    expect(trasy.some(t => t.includes(String(daleka.id)))).toBe(false)
    const n = g.world.tragarze.size
    przeniesZasieg(g.game)
    expect(g.world.tragarze.size).toBe(n)
    expect(g.events('dymek').some(([, e]) => /tragarze/.test(say(e.text)))).toBe(true)
    expect(g.run(300, () => (hala.stock.stal ?? 0) > 5)).toBe(true)
    expect([X, Y]).toEqual([3000, 3000])
  })
})
