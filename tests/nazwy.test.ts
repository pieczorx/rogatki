import {expect, test} from 'vitest'
import {OFFICE_MS} from '../src/shared/miasta.ts'
import {nameCost, nameQuote, NAME_FREE_MS} from '../src/shared/nazwy.ts'
import {decentName, vulgar} from '../src/shared/slownictwo.ts'

test('porządne nazwy przechodzą, choćby brzmiały podejrzanie', () => {
  const fine = [
    'Krótka',
    'Dupin',
    'Scunthorpe',
    'Pszczyna',
    'Pyzdry',
    'Osram',
    'Bielsko-Biała',
    'Szczaniec',
    'Cyców',
    'Zadupie Dolne',
    'Fukushima',
    'Nigeria',
    'Niger',
    'Yamashita',
    'Shiitake',
    'Jebel Ali',
    'Thuja',
    'Penistone',
    'Cockfosters',
    'Dickens',
    'Hancock',
    'Wankdorf',
    'Heilbronn',
    'Kurvenweg',
    'Izrael',
    'Nasrallah',
    'Ahuja',
    'Rapping',
    'Assisi',
    'Stok urwany',
    'Peron 9 i 3/4',
    'A co ty na to',
    'EP07-1135',
    'Kutno Główna',
    'Suchy Las',
    'Huta Jabłonka',
    'Dupnica',
    'Stacja 69!',
    'Rupcin'
  ]
  expect(fine.filter(vulgar)).toEqual([])
})

test('wulgaryzmy nie przejdą, także w przebraniu', () => {
  const nasty = [
    'Kurwidołek',
    'KURWA',
    'kuuurrrwa',
    'k u r w a',
    'ku.rw.a',
    'kur-wa',
    'kurw4',
    'k*rwa',
    'Nowa Kurwa Wola',
    'qrwa',
    'Skurwysyn',
    'Chujowo',
    'ch.uj',
    'huj',
    'c h u j',
    'Zajebista',
    'zaj3bista',
    'jebać',
    'Wypierdalaj',
    'P1zda',
    'dupa',
    'Dupa 2',
    'dup4!',
    'gówno',
    'fuck',
    'F.U.C.K',
    'fuuuck off',
    'f*ck',
    'sh1t',
    '$hit',
    'Bullshit',
    'cunt',
    'n1gger',
    'Hitler',
    'Sieg Heil',
    'dup@',
    'кurwa',
    'Assholeville',
    'a$$hole',
    'wanker',
    'whore',
    'pierdolnik',
    'spierdalaj'
  ]
  expect(nasty.filter(t => !vulgar(t))).toEqual([])
  expect(decentName('  Kurwix ', 'Gapowicz')).toBe('Gapowicz')
  expect(decentName('  Zenek   z Pyzdr ', 'Gapowicz')).toBe('Zenek z Pyzdr')
})

test('im większe miejsce, tym droższe tablice', () => {
  const towns = [0, 40, 150, 500, 2000, 8000].map(population => nameCost({co: 'miasto', population}))
  expect(towns).toEqual([1200, 2000, 4300, 12_000, 61_000, 480_000])
  const stations = [1, 2, 3, 4, 5].map(level => nameCost({co: 'stacja', level, served: 0}))
  expect(stations).toEqual([250, 700, 2000, 6000, 18_000])
  expect(nameCost({co: 'stacja', level: 1, served: 2500})).toBe(500)
  expect(nameCost({co: 'stacja', level: 5, served: 1e9})).toBe(90_000)
  expect(nameCost({co: 'pociag'})).toBeLessThan(100)
})

test('pierwsza nazwa po postawieniu jest w cenie, ale tylko raz i tylko przez chwilę', () => {
  const what = {co: 'stacja', level: 1, served: 0} as const
  const built = 1_000_000
  expect(nameQuote(what, {built}, built + 1000).cost).toBe(0)
  expect(nameQuote(what, {built}, built + NAME_FREE_MS).cost).toBe(250)
  expect(nameQuote(what, {built, renamed: built + 1000}, built + 2000)).toEqual({cost: 250, wait: 299_000, office: 0})
  // Nowy burmistrz czeka dłużej, choćby farba dawno wyschła
  expect(nameQuote({co: 'miasto', population: 40}, {built: 0, took: built}, built + 1000).office).toBe(OFFICE_MS - 1000)
  // Wsie, które stały od początku świata, nie mają daty budowy
  expect(nameQuote({co: 'miasto', population: 40}, {built: 0}, built).cost).toBe(2000)
})
