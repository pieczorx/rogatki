import {beforeEach, describe, expect, it} from 'vitest'
import {blend} from '../src/server/laczenie.ts'
import {oczysc} from '../src/server/fotki.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {FOTEK_RAZEM, FOTKA_BAJTOW, FOTKA_CO_MS, LIMIT_DNIA, naPrezent, RZECZY_NA_DZIEN, SZTUK, wartosc} from '../src/shared/dary.ts'
import {ITEMS} from '../src/shared/catalog/rzeczy.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {SMS_KEPT} from '../src/shared/handel.ts'
import type {NowyDar, PhoneState} from '../src/shared/protocol.ts'
import {jpeg, TestGame} from './pomoc.ts'

// Prezenty z telefonu: nic nie może zginąć po drodze ani rozmnożyć się po powrocie

let g: TestGame
let a: Player
let b: Player

beforeEach(() => {
  g = new TestGame()
  a = g.join('ala')
  b = g.join('bolek')
  for (const p of [a, b]) Object.assign(p, {items: {telefon: 1}, money: 1000})
  a.friends = [b.id]
  b.friends = [a.id]
})

const wyslij = (dar: NowyDar, od = a, komu = b): unknown => g.do(od, {t: 'podaruj', to: komu.id, dar})
const odmowa = (dar: NowyDar): string => g.refusal(a, {t: 'podaruj', to: b.id, dar})
const paczka = (p: Player): Player['sms'][number] => p.sms.findLast(s => s.dar && !s.mine)!
const rozpakuj = (p: Player): unknown => g.do(p, {t: 'rozpakuj', from: paczka(p).with, at: paczka(p).at})

describe('prezent z telefonu', () => {
  it('pieniądze czekają na nieobecnego, a po rozpakowaniu nadawca widzi, że dotarły', () => {
    g.game.leave(b.id)
    wyslij({money: 50})
    expect(a.money).toBe(950)
    expect(b.money).toBe(1000)
    expect(b.unread).toBe(1)
    expect(JSON.stringify(b.news)).toContain('czeka w telefonie')
    g.join('bolek')
    expect((g.do(b, {t: 'telefon'}) as {phone: PhoneState}).phone.sms[0]).toMatchObject({dar: {t: 'pieniadze', ile: 50}, czeka: true})
    rozpakuj(b)
    expect(b.money).toBe(1050)
    expect(a.sms[0]!.czeka).toBeUndefined()
    expect(g.refusal(b, {t: 'rozpakuj', from: a.id, at: b.sms[0]!.at})).toBe('Ta paczka jest już pusta')
    expect(b.money).toBe(1050)
  })

  it('znalezisko, jedzenie i towar znikają nadawcy od razu i trafiają do właściwej kieszeni', () => {
    a.pocket = {borowik: 1}
    a.items.kawa = 2
    a.bag = {deski: 7}
    wyslij({find: 'borowik'})
    expect(a.pocket).toEqual({})
    rozpakuj(b)
    expect(b.pocket).toEqual({borowik: 1})
    g.run(1)
    wyslij({item: 'kawa'})
    expect(a.items.kawa).toBe(1)
    rozpakuj(b)
    expect(b.items.kawa).toBe(1)
    g.run(1)
    wyslij({goods: 'deski', n: 3})
    expect(a.bag).toEqual({deski: 4})
    rozpakuj(b)
    expect(b.bag).toEqual({deski: 3})
  })

  it('pełny plecak nie gubi towaru', () => {
    a.bag = {deski: 3}
    b.bag = {stal: 500}
    wyslij({goods: 'deski', n: 3})
    expect(g.refusal(b, {t: 'rozpakuj', from: a.id, at: paczka(b).at})).toMatch('Plecak pełny')
    b.bag = {}
    rozpakuj(b)
    expect(b.bag).toEqual({deski: 3})
  })

  it('nie da się wysłać tego, czego się nie ma, ani tego, co nie mieści się w paczce', () => {
    a.items['zegar-kieszonkowy'] = 1
    a.bag = {deski: 50}
    expect(odmowa({money: 51})).toBe('Taka suma nie wchodzi w grę')
    expect(odmowa({find: 'borowik'})).toBe('Tego nie masz w kieszeni')
    expect(odmowa({item: 'kawa'})).toBe('Tego nie masz')
    expect(odmowa({item: 'zegar-kieszonkowy'})).toMatch('nie zmieści się')
    expect(odmowa({item: 'telefon'})).toMatch('nie zmieści się')
    expect(odmowa({goods: 'deski', n: SZTUK + 1})).toMatch('Do paczki')
    expect(odmowa({goods: 'deski', n: -3})).toMatch('Do paczki')
    expect(odmowa({goods: 'constructor' as never, n: 1})).toBe('Nie ma takiego towaru')
    expect(odmowa({item: 'constructor'})).toBe('Tego nie masz')
    a.money = 5
    expect(odmowa({money: 10})).toMatch('Brakuje')
    expect([a.sms, b.sms]).toEqual([[], []])
  })

  it('postaci nie da się hodować: pieniądze, towary i znaleziska mają jeden dzienny limit', () => {
    for (const n of [100, 100, 50]) wyslij({money: n})
    a.pocket = {bursztyn: 9}
    wyslij({find: 'bursztyn'})
    expect(odmowa({find: 'bursztyn'})).toMatch('Na dziś koniec hojności')
    expect(odmowa({money: 10})).toMatch('Na dziś koniec hojności')
    expect(a.gave.sum).toBeLessThanOrEqual(LIMIT_DNIA)
    // Ten sam limit widzi prezent dawany z ręki do ręki
    g.put(a, b.x, b.y)
    expect(g.refusal(a, {t: 'daj', player: b.id, money: 10})).toBe('Na dziś koniec hojności')
    expect(wartosc({t: 'towar', co: 'obsydian', ile: 1})).toBeGreaterThan(GOODS.obsydian.price * 2)
  })

  it('jedzenia nikt nie odsprzeda, więc liczy się tylko sztuki', () => {
    a.items.kawa = 99
    for (let i = 0; i < RZECZY_NA_DZIEN; i++) {
      wyslij({item: 'kawa'})
      g.run(6)
    }
    expect(odmowa({item: 'kawa'})).toBe('Na dziś koniec hojności')
    expect([...ITEMS.values()].filter(i => naPrezent(i) && ['luksus', 'ubranie', 'pojazd'].includes(i.kind))).toEqual([])
  })

  it('obcy, zablokowany i ktoś bez telefonu odpadają', () => {
    const c = g.join('celina')
    c.items = {telefon: 1}
    expect(g.refusal(a, {t: 'podaruj', to: c.id, dar: {money: 10}})).toBe('Nie masz tego numeru')
    expect(g.refusal(c, {t: 'podaruj', to: a.id, dar: {photo: jpeg()}})).toBe('Nie masz tego numeru')
    delete b.items.telefon
    expect(odmowa({money: 10})).toMatch('nie ma telefonu')
    b.items.telefon = 1
    g.do(b, {t: 'zablokuj', player: a.id, on: true})
    expect(odmowa({money: 10})).toBe('Nie masz tego numeru')
    expect(b.sms).toEqual([])
  })

  it('koniec znajomości oddaje nierozpakowane prezenty nadawcy', () => {
    a.items.kawa = 1
    wyslij({money: 100})
    wyslij({item: 'kawa'})
    g.do(b, {t: 'zablokuj', player: a.id, on: true})
    expect(a.money).toBe(1000)
    expect(a.items.kawa).toBe(1)
    expect([a.sms, b.sms]).toEqual([[], []])
    expect(b.money).toBe(1000)
    // Zerwanie jeszcze raz niczego nie dokłada
    g.do(a, {t: 'usun-znajomego', player: b.id})
    expect(a.money).toBe(1000)
  })

  it('gdy rozmowa się nie mieści, stary prezent rozpakowuje się sam', () => {
    wyslij({money: 100})
    for (let i = 0; i < SMS_KEPT; i++) {
      g.do(a, {t: 'sms', to: b.id, text: `nr ${i}`})
      g.run(6)
    }
    expect(b.sms.some(s => s.dar)).toBe(false)
    expect(b.money).toBe(1100)
    expect(a.money).toBe(900)
  })

  it('łączenie i usuwanie postaci niczego nie gubi', () => {
    wyslij({money: 100})
    // Obie postacie należą do jednej osoby: prezent od samego siebie zostaje w kieszeni
    expect(blend(g.game, b, a, b).money).toBeGreaterThanOrEqual(blendBez())
    eraseEverything(g.game, a)
    expect(b.money).toBe(1100)
    expect(b.sms).toEqual([])
  })
  /** To samo połączenie, ale bez paczki w rozmowie */
  const blendBez = (): number => {
    const czysta = {...b, sms: []}
    return blend(g.game, czysta, {...a, sms: []}, czysta).money + 100
  }
})

describe('zdjęcie w rozmowie', () => {
  it('dochodzi bez dopisków i widzą je tylko te dwie osoby', () => {
    const c = g.join('celina')
    wyslij({photo: jpeg({dopisek: true, ogon: [1, 2, 3]})})
    const {dar, czeka} = paczka(b)
    expect(czeka).toBeUndefined()
    const id = dar!.t === 'zdjecie' ? dar!.id : 0
    for (const p of [a, b]) {
      const {fotka} = g.do(p, {t: 'fotka', id}) as {fotka: Uint8Array}
      expect(Buffer.from(fotka).includes('Kowalski')).toBe(false)
      expect(fotka.at(-2)).toBe(0xff)
      expect(fotka.at(-1)).toBe(0xd9)
    }
    expect(g.refusal(c, {t: 'fotka', id})).toBe('Nie ma takiego zdjęcia')
    // Kto skończył znajomość, ten nie zagląda już do albumu
    g.do(b, {t: 'usun-znajomego', player: a.id})
    expect(g.refusal(b, {t: 'fotka', id})).toBe('Nie ma takiego zdjęcia')
  })

  it('byle co nie przechodzi: za duże, za szerokie, ucięte i nie obrazek', () => {
    expect(oczysc(jpeg())).not.toBeNull()
    for (const [co, zle] of Object.entries({
      napis: 'data:image/jpeg;base64,AAAA',
      nic: undefined,
      png: new Uint8Array(400).fill(0x89),
      wielkie: jpeg({dlugi: FOTKA_BAJTOW}),
      szerokie: jpeg({w: 2000}),
      puste: jpeg({w: 0}),
      uciete: jpeg().slice(0, -2),
      polowa: jpeg().slice(0, 210)
    }))
      expect(oczysc(zle), co).toBeNull()
    expect(odmowa({photo: 'hej' as never})).toBe('To nie wygląda na zdjęcie')
    expect(odmowa(null as never)).toBe('Pusta paczka')
  })

  it('klisza przewija się chwilę, a najstarsze zdjęcia bledną', () => {
    wyslij({photo: jpeg()})
    expect(odmowa({photo: jpeg()})).toBe('Klisza się przewija')
    g.run(FOTKA_CO_MS / 1000 + 0.2)
    wyslij({photo: jpeg()})
    const store = new Store(':memory:')
    const dodaj = (id: number, od: number, at: number, osoby = 3, razem = 5, ms = 1e9): void =>
      store.dodajFotke({id, od, at, data: jpeg()}, {osoby, razem, ms})
    const sa = (): number[] => Array.from({length: 12}, (_, i) => i).filter(i => store.fotka(i))
    dodaj(1, 7, 1000)
    // Ósemka wysyła bez opamiętania, a blednie tylko to, co jej własne
    for (let i = 2; i <= 7; i++) dodaj(i, 8, i * 1000)
    expect(sa()).toEqual([1, 5, 6, 7])
    for (let i = 8; i <= 9; i++) dodaj(i, 9, i * 1000)
    expect(sa()).toEqual([5, 6, 7, 8, 9])
    dodaj(10, 9, 20_000, 3, FOTEK_RAZEM, 13_500)
    expect(sa()).toEqual([7, 8, 9, 10])
    store.fotkiOsoby(9, null)
    expect(sa()).toEqual([7])
    store.close()
  })
})
