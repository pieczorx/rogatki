import {beforeEach, describe, expect, it} from 'vitest'
import {steps} from './sklepy-pomoc.ts'
import {Store} from '../src/server/store.ts'
import {krokOf} from '../src/server/sim/pogoda.ts'
import type {Building, Player} from '../src/server/types.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {ITEM_LIST, ITEMS, SHELVES, shelfOf, whatFor} from '../src/shared/catalog/rzeczy.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {DEFAULT_LOOK, GLASSES, HATS, type Look, OUTFITS} from '../src/shared/characters.ts'
import {CAVE_WEAR, DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import {bagRoom, deliveryFee, deliveryMs, demand, PARCEL_MS, POOR, REGION_GOODS, SMS_KEPT, tradePrice} from '../src/shared/handel.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {carsAt} from '../src/shared/jazda.ts'
import {TestGame} from './pomoc.ts'

const {addShop, flatSpot, desertEast, visit} = steps

let g: TestGame
let ala: Player
let ola: Player
let shop: Building
beforeEach(() => {
  g = new TestGame()
  ala = g.join('ala')
  ola = g.join('ola')
  shop = addShop(g, 'dyskont', ola.id)
  g.put(ala, shop.x - 1, shop.y)
  ala.money = 1000
  ola.money = 0
})

describe('katalog rzeczy', () => {
  it('każda rzecz leży na jakiejś półce, a każda półka ma tylko znane rzeczy', () => {
    const sold = new Set(Object.values(SHELVES).flat())
    expect(ITEM_LIST.filter(i => !sold.has(i.id)).map(i => i.id)).toEqual([])
    expect([...sold].filter(id => !ITEMS.has(id))).toEqual([])
    expect(new Set(ITEM_LIST.map(i => i.id)).size).toBe(ITEM_LIST.length)
  })

  it('w każdym sklepie da się coś kupić', () => {
    const empty = BUILDING_LIST.filter(b => b.group === 'sklep' && !SHELVES[b.id] && !carsAt(b.id).length)
    expect(empty.map(b => b.id)).toEqual([])
  })

  it('nie ma rzeczy, z których nic nie wynika', () => {
    for (const i of ITEM_LIST) expect(i.kind === 'ubranie' || whatFor(i) !== null, i.id).toBe(true)
  })

  it('ubrania odpowiadają prawdziwym przebraniom, a strój startowy jest darmowy', () => {
    for (const i of ITEM_LIST.filter(o => o.kind === 'ubranie')) {
      const [slot, id] = i.id.split(':') as [string, string]
      expect(id in {hat: HATS, glasses: GLASSES, outfit: OUTFITS}[slot]!, i.id).toBe(true)
    }
    expect(ITEMS.has(`hat:${DEFAULT_LOOK.hat}`) || ITEMS.has(`outfit:${DEFAULT_LOOK.outfit}`)).toBe(false)
  })

  it('pamiątkę krainy ma tylko sklep w tej krainie, a drogie sklepy mają coś, czego nie ma nigdzie indziej', () => {
    const local = shelfOf('pamiatki', 'pustynia').filter(i => i.biome)
    expect(local.map(i => i.biome)).toEqual(['pustynia'])
    for (const id of ['jubiler-lux', 'dom-mody', 'delikatesy', 'zegarmistrz']) {
      const elsewhere = new Set(Object.entries(SHELVES).flatMap(([k, list]) => (k === id ? [] : list)))
      expect(
        SHELVES[id]!.some(i => !elsewhere.has(i)),
        id
      ).toBe(true)
    }
  })
})

describe('sklep', () => {
  it('obcy płaci prowizję, a właściciel dostaje ją od razu', () => {
    shop.margin = 0.5
    const {price} = visit(g, ala, shop).items.find(i => i.id === 'kawa')!
    expect(price).toBe(18)
    g.do(ala, {t: 'kup', shop: shop.id, item: 'kawa', count: 2})
    expect(ala.money).toBe(1000 - 36)
    expect(ala.items.kawa).toBe(2)
    expect(ola.money).toBe(12)
    expect(ala.stats.zakupy).toBe(1)
  })

  it('u siebie kupuje się bez prowizji', () => {
    shop.margin = 0.6
    g.put(ola, shop.x - 1, shop.y)
    ola.money = 100
    expect(visit(g, ola, shop).items.find(i => i.id === 'kawa')!.price).toBe(12)
    g.do(ola, {t: 'kup', shop: shop.id, item: 'kawa', count: 1})
    expect(ola.money).toBe(88)
  })

  it('nieobecny właściciel też zarabia, a po powrocie dowiaduje się ile, jednym napisem', () => {
    shop.margin = 0.5
    g.game.leave(ola.id)
    g.do(ala, {t: 'kup', shop: shop.id, item: 'kawa', count: 1})
    g.do(ala, {t: 'kup', shop: shop.id, item: 'kawa', count: 1})
    expect(ola.money).toBe(12)
    g.run(10)
    const said = (): string[] => g.sent.flatMap(s => (s.to === `gracz:${ola.id}` && s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))
    expect(said().filter(t => t.includes('Prowizja'))).toHaveLength(0)
    g.game.join('ola', {name: 'ola', look: null})
    g.run(2)
    const paid = said().filter(t => t.includes('Prowizja'))
    expect(paid).toHaveLength(1)
    expect(paid[0]).toContain('+12')
  })

  it('prowizja spoza zakresu nie działa', () => {
    shop.margin = 9
    expect(visit(g, ala, shop).margin).toBe(0.6)
    shop.margin = -1
    expect(visit(g, ala, shop).items.find(i => i.id === 'kawa')!.price).toBe(12)
  })

  it('z daleka, bez pieniędzy i bez poziomu nic z tego', () => {
    g.put(ala, shop.x - 30, shop.y)
    expect(g.refusal(ala, {t: 'sklep', id: shop.id})).toMatch(/daleko/)
    expect(g.refusal(ala, {t: 'kup', shop: shop.id, item: 'kawa', count: 1})).toMatch(/daleko/)
    g.put(ala, shop.x - 1, shop.y)
    ala.money = 5
    expect(g.refusal(ala, {t: 'kup', shop: shop.id, item: 'kawa', count: 1})).toMatch(/Brakuje/)
    expect(ala.items.kawa).toBeUndefined()
    const mall = addShop(g, 'galeria', null)
    g.put(ala, mall.x - 1, mall.y)
    ala.money = 1e6
    expect(g.refusal(ala, {t: 'kup', shop: mall.id, item: 'hat:semafor', count: 1})).toMatch(/poziomu 6/)
    expect(g.refusal(ala, {t: 'kup', shop: mall.id, item: 'korona-prawdziwa', count: 1})).toMatch(/nie mają/)
  })

  it('zła liczba sztuk z sieci nie dodaje pieniędzy', () => {
    for (const count of [0, -5, 1.5, 1e9, '2' as unknown as number])
      expect(g.refusal(ala, {t: 'kup', shop: shop.id, item: 'kawa', count})).toBe('Zła liczba')
    expect(ala.money).toBe(1000)
  })

  it('trwałą rzecz kupuje się raz, a ubranie ląduje w szafie', () => {
    g.do(ala, {t: 'kup', shop: shop.id, item: 'outfit:pizama', count: 1})
    expect(ala.wardrobe).toEqual(['outfit:pizama'])
    expect(g.refusal(ala, {t: 'kup', shop: shop.id, item: 'outfit:pizama', count: 1})).toBe('To już masz')
    expect(g.refusal(ala, {t: 'kup', shop: shop.id, item: 'stelaz', count: 2})).toMatch(/jedna/)
  })
})

describe('szafa', () => {
  it('niekupionego ubrania nie da się założyć, a kupione tak', () => {
    const look = {...ala.look, wear: {glowa: 'hat:korona', calosc: 'outfit:pizama'}} as Look
    g.game.setProfile(ala.id, {name: 'ala', look})
    expect(ala.look).toMatchObject({wear: CAVE_WEAR})
    ala.wardrobe.push('outfit:pizama')
    g.game.setProfile(ala.id, {name: 'ala', look})
    expect(ala.look).toMatchObject({wear: {calosc: 'outfit:pizama'}})
    expect(ala.look).not.toHaveProperty('wear.glowa')
  })

  it('nowa osoba zaczyna w skórze, choćby przyszła w koronie', () => {
    const p = g.game.join('nowy', {name: 'nowy', look: {...DEFAULT_HUMAN, skin: 5, wear: {glowa: 'hat:korona'}}})
    expect(p.look).toEqual({...DEFAULT_HUMAN, skin: 5, wear: CAVE_WEAR})
  })

  it('kto grał zwierzęciem, wraca jako człowiek, a jego czapki i stroje wiszą w szafie', () => {
    const store = new Store(':memory:')
    const before = new TestGame(store)
    const p = before.join('dawny')
    p.look = {...DEFAULT_LOOK, hat: 'cylinder', outfit: 'peleryna'}
    delete (p as Partial<Player>).wardrobe
    before.world.touch('gracz', p)
    before.world.save()
    const after = new TestGame(store)
    const same = after.join('dawny')
    expect(same.look).toMatchObject({body: DEFAULT_HUMAN.body, wear: CAVE_WEAR})
    // Kupione i noszone, i to, co zwierzęta miały za darmo, ale nie reszta sklepu
    expect(same.wardrobe).toEqual(expect.arrayContaining(['hat:cylinder', 'outfit:peleryna', 'outfit:dres']))
    expect(same.wardrobe).not.toContain('hat:korona')
    after.game.setProfile(same.id, {name: 'dawny', look: {...same.look, wear: {glowa: 'hat:cylinder'}} as Look})
    expect(same.look).toMatchObject({wear: {glowa: 'hat:cylinder'}})
  })
})

describe('używanie', () => {
  it('kawa przyspiesza na minutę i znika', () => {
    ala.items.kawa = 1
    const reach = (): number => {
      g.now += 5000
      g.game.step()
      const s = g.game.sessions.get(ala.id)!
      g.game.walk(ala.id, ala.x, ala.y, true)
      // Pogoda zmienia krok z sekundy na sekundę, a tu chodzi o samą kawę
      return s.stride / krokOf(g.game, ala)
    }
    const before = reach()
    g.do(ala, {t: 'uzyj', item: 'kawa'})
    expect(ala.items.kawa).toBeUndefined()
    expect(reach() / before).toBeCloseTo(1.35, 2)
    g.now += 60_000
    expect(reach() / before).toBeCloseTo(1, 2)
    expect(g.refusal(ala, {t: 'uzyj', item: 'kawa'})).toBe('Tego nie masz')
  })

  it('luksusem można się chwalić i przestać', () => {
    ala.items.sygnet = 1
    g.do(ala, {t: 'uzyj', item: 'sygnet'})
    expect(g.game.playerInfo(ala).show).toBe('sygnet')
    g.do(ala, {t: 'uzyj', item: 'sygnet'})
    expect(g.game.playerInfo(ala).show).toBeUndefined()
    expect(ala.items.sygnet).toBe(1)
  })
})

describe('towary krain', () => {
  let here: Building
  let far: Building
  beforeEach(() => {
    desertEast(g, shop.x + 60)
    here = addShop(g, 'targ-krainy', null)
    far = addShop(g, 'targ-krainy', null, {x: shop.x + 700, y: shop.y})
    g.put(ala, here.x - 1, here.y)
    ala.money = 10_000
  })

  it('cena rośnie z odległością, a popyt się nasyca', () => {
    expect(tradePrice('miod', 0)).toBeLessThan(tradePrice('miod', 300))
    expect(tradePrice('miod', 300)).toBeLessThan(tradePrice('miod', 1500))
    expect(demand(0, 100)).toBe(1)
    expect(demand(50, 100)).toBeLessThan(1)
    expect(demand(1e6, 100)).toBe(POOR)
  })

  it('kupiony tutaj miód sprzedaje się daleko z zyskiem, a tutaj wcale', () => {
    g.run(20)
    expect(REGION_GOODS[g.world.gen.biome(here.x, here.y)]).toBe('miod')
    g.do(ala, {t: 'kup-towar', shop: here.id, goods: 'miod', count: 10})
    expect(ala.bag.miod).toBe(10)
    expect(g.refusal(ala, {t: 'sprzedaj-towar', shop: here.id, goods: 'miod', count: 1})).toMatch(/po uszy/)
    const spent = 10_000 - ala.money
    g.put(ala, far.x - 1, far.y)
    const offer = visit(g, ala, far).goods!.find(o => o.goods === 'miod')!
    expect(offer.sell).toBeNull()
    const {money} = g.do(ala, {t: 'sprzedaj-towar', shop: far.id, goods: 'miod', count: 10})
    expect(money).toBeGreaterThan(spent)
    expect(ala.bag.miod).toBeUndefined()
    expect(ala.stats.handel).toBe(10)
  })

  it('hurt psuje cenę, a po kilku minutach popyt wraca', () => {
    g.put(ala, far.x - 1, far.y)
    const price = (): number => visit(g, ala, far).goods!.find(o => o.goods === 'miod')!.buy
    const fresh = price()
    ala.bag.miod = 200
    const first = g.do(ala, {t: 'sprzedaj-towar', shop: far.id, goods: 'miod', count: 40}).money!
    const second = g.do(ala, {t: 'sprzedaj-towar', shop: far.id, goods: 'miod', count: 40}).money!
    expect(second).toBeLessThan(first)
    expect(price()).toBeLessThan(fresh / 2)
    g.now += 60 * 60_000
    g.game.step()
    expect(price()).toBe(fresh)
  })

  it('drugi targ obok nie ma osobnego popytu', () => {
    const next = addShop(g, 'targ-krainy', null, {x: far.x + 6, y: far.y})
    g.put(ala, far.x - 1, far.y)
    ala.bag.miod = 80
    g.do(ala, {t: 'sprzedaj-towar', shop: far.id, goods: 'miod', count: 80})
    g.put(ala, next.x - 1, next.y)
    const price = visit(g, ala, next).goods!.find(o => o.goods === 'miod')!.buy
    expect(price).toBeLessThan(tradePrice('miod', 600) * 0.3)
  })

  it('plecak ma dno, a stelaż je pogłębia', () => {
    here.stock.miod = 80
    expect(g.refusal(ala, {t: 'kup-towar', shop: here.id, goods: 'miod', count: 11})).toMatch(/miejsce na 10/)
    g.do(ala, {t: 'kup-towar', shop: here.id, goods: 'miod', count: 10})
    expect(g.refusal(ala, {t: 'kup-towar', shop: here.id, goods: 'miod', count: 1})).toBe('Plecak pełny')
    ala.items.stelaz = 1
    expect(bagRoom(ala.items)).toBe(16)
    g.do(ala, {t: 'kup-towar', shop: here.id, goods: 'miod', count: 6})
    expect(g.refusal(ala, {t: 'kup-towar', shop: here.id, goods: 'szklo', count: 1})).toMatch(/nie mają/)
  })

  it('towar odkłada się do składu w swoim budynku', () => {
    ala.bag = {miod: 4, szklo: 3}
    expect(g.refusal(ala, {t: 'do-skladu', id: here.id})).toMatch(/swoim budynku/)
    here.owner = ala.id
    g.do(ala, {t: 'do-skladu', id: here.id})
    expect(ala.depot).toEqual({miod: 4, szklo: 3})
    expect(ala.bag).toEqual({})
  })

  it('pociąg ładuje towar krainy przy targu i sprzedaje go w innej', () => {
    const {a, b, train} = steps.railway(g, ala, here, VEHICLE_LIST)
    g.do(ala, {t: 'podlacz', id: here.id})
    here.stock.miod = 80
    expect(g.run(120, () => (g.world.stations.get(a)!.cargo.miod ?? 0) >= 20)).toBe(true)
    // Tylko koniec linii leży w innej krainie
    g.world.gen.biome = x => (x > (here.x + g.world.stations.get(b)!.x) / 2 ? 'pustynia' : 'laki')
    g.do(ala, {t: 'zatrudnij', train, stops: [a, b]})
    expect(g.run(400, () => (ala.stats.handel ?? 0) > 0)).toBe(true)
    expect(g.world.trains.get(train)!.earned).toBeGreaterThan(0)
  })
})

describe('telefon', () => {
  beforeEach(() => {
    ala.items.telefon = 1
    g.put(ola, shop.x - 2, shop.y)
  })

  it('numerami wymieniają się tylko osoby, które stoją obok siebie', () => {
    g.put(ola, shop.x - 20, shop.y)
    expect(g.refusal(ala, {t: 'zapros', player: ola.id})).toMatch(/spotkać/)
    g.put(ola, shop.x - 2, shop.y)
    g.do(ala, {t: 'zapros', player: ola.id})
    expect(ola.asks).toEqual([ala.id])
    expect(ola.unread).toBe(1)
    g.put(ola, shop.x - 20, shop.y)
    expect(g.refusal(ola, {t: 'przyjmij', player: ala.id, ok: true})).toMatch(/spotkać/)
    g.put(ola, shop.x - 2, shop.y)
    g.do(ola, {t: 'przyjmij', player: ala.id, ok: true})
    expect([ala.friends, ola.friends]).toEqual([[ola.id], [ala.id]])
    expect([ala.stats.znajomi, ola.stats.znajomi]).toEqual([1, 1])
    expect(ola.asks).toEqual([])
  })

  it('bez telefonu można przyjąć zaproszenie, ale nie napisać ani zaprosić', () => {
    expect(g.refusal(ola, {t: 'zapros', player: ala.id})).toMatch(/telefon/)
    // Druga strona i tak dowiaduje się, że ktoś chciał, ale nie sto razy
    expect(g.refusal(ola, {t: 'zapros', player: ala.id})).toMatch(/telefon/)
    expect(g.sent.filter(s => s.to === `gracz:${ala.id}` && JSON.stringify(s.event).includes('nie ma telefonu'))).toHaveLength(1)
    steps.befriend(g, ala, ola)
    expect(g.refusal(ola, {t: 'sms', to: ala.id, text: 'hej'})).toMatch(/telefon/)
  })

  it('wiadomość dochodzi także do nieobecnego i czeka na przeczytanie', () => {
    expect(g.refusal(ala, {t: 'sms', to: ola.id, text: 'hej'})).toMatch(/numeru/)
    steps.befriend(g, ala, ola)
    g.game.leave(ola.id)
    g.do(ala, {t: 'sms', to: ola.id, text: '  <b>hej</b>\u0007  ty '})
    expect(ola.sms).toMatchObject([{with: ala.id, mine: false, text: '<b>hej</b> ty', fresh: true}])
    expect(ala.sms).toMatchObject([{with: ola.id, mine: true, text: '<b>hej</b> ty'}])
    g.game.join('ola', {name: 'ola', look: null})
    expect(ola.unread).toBe(1)
    const {phone} = g.do(ola, {t: 'telefon', read: ala.id})
    expect(phone!.sms).toHaveLength(1)
    expect(ola.unread).toBe(0)
  })

  it('ma limit długości, częstości i pamięci', () => {
    steps.befriend(g, ala, ola)
    g.do(ala, {t: 'sms', to: ola.id, text: 'a'.repeat(900)})
    expect(ola.sms[0]!.text).toHaveLength(200)
    for (let i = 0; i < 11; i++) g.do(ala, {t: 'sms', to: ola.id, text: `${i}`})
    expect(g.refusal(ala, {t: 'sms', to: ola.id, text: 'jeszcze'})).toMatch(/przerwy/)
    g.now += 60_000
    for (let i = 0; i < 60; i++) {
      g.now += 10_000
      g.game.step()
      g.do(ala, {t: 'sms', to: ola.id, text: `nr ${i}`})
    }
    expect(ola.sms).toHaveLength(SMS_KEPT)
    expect(ola.sms.at(-1)!.text).toBe('nr 59')
  })

  it('zablokowana osoba nie napisze i nie zaprosi, a sama się o tym nie dowie', () => {
    steps.befriend(g, ala, ola)
    g.do(ola, {t: 'zablokuj', player: ala.id, on: true})
    expect([ala.friends, ola.friends]).toEqual([[], []])
    expect(g.refusal(ala, {t: 'sms', to: ola.id, text: 'hej'})).toMatch(/numeru/)
    g.now += 5000
    g.game.step()
    g.do(ala, {t: 'zapros', player: ola.id})
    expect(ola.asks).toEqual([])
    g.do(ola, {t: 'zablokuj', player: ala.id, on: false})
    g.now += 5000
    g.game.step()
    g.do(ala, {t: 'zapros', player: ola.id})
    expect(ola.asks).toEqual([ala.id])
  })

  it('pokazuje, gdzie są znajomi w grze, i nic o nieobecnych', () => {
    steps.befriend(g, ala, ola)
    expect(g.do(ala, {t: 'gdzie-znajomi'}).friends![0]).toMatchObject({online: true, at: {x: ola.x, y: ola.y}})
    g.game.leave(ola.id)
    const [gone] = g.do(ala, {t: 'gdzie-znajomi'}).friends!
    expect(gone!.online).toBe(false)
    expect(gone!.at).toBeUndefined()
  })
})

describe('dostawa', () => {
  let home: Building
  beforeEach(() => {
    home = addShop(g, 'papowka', ala.id, {x: shop.x - 40, y: shop.y})
    shop.margin = 0.5
    ala.items.telefon = 1
    visit(g, ala, shop)
  })
  /** Prowizja bez czynszu, który sklep płaci swoją drogą */
  const cut = (): number => ola.money - (ola.stats.czynsz ?? 0)
  const send = (item = 'kawa', count = 2): number => g.do(ala, {t: 'zamow', shop: shop.id, item, count, to: home.id}).id!

  it('od zamówienia do odebrania: płaci się z góry, a paczka przyjeżdża po czasie', () => {
    const far = Math.hypot(shop.x - home.x, shop.y - home.y)
    const before = ala.money
    const id = send()
    expect(before - ala.money).toBe(36 + deliveryFee(far))
    const d = g.world.deliveries.get(id)!
    expect(d.state).toBe('pakowanie')
    expect(g.refusal(ala, {t: 'odbierz', id})).toMatch(/jedzie/)
    g.run(deliveryMs(far) / 1000 / 2)
    expect(d.state).toBe('w-drodze')
    expect(g.run(deliveryMs(far) / 1000 + 90, () => d.state === 'czeka')).toBe(true)
    expect(g.events('efekt').some(e => e[1].t === 'kurier')).toBe(true)
    // Prowizja należy się dopiero po odebraniu
    expect(cut()).toBe(0)
    g.put(ala, home.x + 30, home.y)
    expect(g.refusal(ala, {t: 'odbierz', id})).toMatch(/podejść/)
    ala.x = d.x
    ala.y = d.y
    g.do(ala, {t: 'odbierz', id})
    expect(ala.items.kawa).toBe(2)
    expect(cut()).toBe(12)
    expect(g.world.deliveries.size).toBe(0)
    expect(g.refusal(ala, {t: 'odbierz', id})).toMatch(/Nie ma/)
  })

  it('nieodebrana paczka wraca razem z pieniędzmi za towar, ale bez opłaty za kurs', () => {
    const before = ala.money
    const id = send()
    const fee = before - ala.money - 36
    expect(g.run(200, () => g.world.deliveries.get(id)?.state === 'czeka')).toBe(true)
    g.now += PARCEL_MS + 1000
    g.run(2)
    expect(g.world.deliveries.size).toBe(0)
    expect(ala.money).toBe(before - fee)
    expect(cut()).toBe(0)
  })

  it('zburzony dom też oddaje pieniądze', () => {
    const before = ala.money
    send()
    g.world.removeBuilding(home)
    g.run(2)
    expect(g.world.deliveries.size).toBe(0)
    expect(ala.money).toBeGreaterThan(before - 60)
  })

  it('pilnuje telefonu, adresu, odwiedzin i liczby paczek', () => {
    const other = addShop(g, 'zapiekanki', null, {x: shop.x + 12, y: shop.y + 8})
    const ask = {t: 'zamow', shop: shop.id, item: 'kawa', count: 1, to: home.id} as const
    expect(g.refusal(ala, {...ask, shop: other.id, item: 'zapiekanka'})).toMatch(/już było/)
    expect(g.refusal(ala, {...ask, to: shop.id})).toMatch(/twój budynek/)
    delete ala.items.telefon
    expect(g.refusal(ala, ask)).toMatch(/telefon/)
    ala.items.telefon = 1
    send('stelaz', 1)
    expect(g.refusal(ala, {...ask, item: 'stelaz'})).toMatch(/już do ciebie/)
    send()
    send()
    expect(g.refusal(ala, ask)).toMatch(/już 3 paczki.*10\. poziomu/)
  })

  it('zamówienie przeżywa restart serwera', () => {
    const store = new Store(':memory:')
    const a = new TestGame(store)
    const p = a.join('ula')
    const s = addShop(a, 'dyskont', null)
    const h = addShop(a, 'papowka', p.id, {x: s.x - 20, y: s.y})
    p.items.telefon = 1
    a.put(p, s.x - 1, s.y)
    visit(a, p, s)
    const id = a.do(p, {t: 'zamow', shop: s.id, item: 'kawa', count: 1, to: h.id}).id!
    a.world.save()
    const b = new TestGame(store)
    b.join('ula')
    b.now = a.now
    expect(b.run(200, () => b.world.deliveries.get(id)?.state === 'czeka')).toBe(true)
  })

  it('opłata i czas rosną z odległością i mają sufit', () => {
    expect(deliveryFee(400)).toBeGreaterThan(deliveryFee(20))
    expect(deliveryFee(1e6)).toBe(450)
    expect(deliveryMs(0)).toBe(40_000)
    expect(deliveryMs(1e6)).toBe(360_000)
  })
})

describe('pole pod sklep w teście', () => {
  it('jest płaskie i wolne', () => {
    const q = flatSpot(g, 2)
    expect(g.world.blocked(q.x, q.y)).toBe(false)
  })
})
