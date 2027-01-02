import {describe, expect, it} from 'vitest'
import * as ekran from '../src/client/ui/poziom.ts'
import {ZRODLA_PUNKTOW} from '../src/shared/punkty.ts'
import type {Rada} from '../src/shared/rady.ts'
import {msg} from '../src/shared/i18n/tlumacz.ts'

/** Liczby mają w środku twardą spację, a tu chodzi o same znaki */
const zwykle = (text: string | null): string | null => text?.replace(/\s/g, ' ') ?? null

describe('skąd są punkty', () => {
  it('każde źródło trafia do dokładnie jednej grupy', () => {
    expect(ekran.GRUPY.flatMap(g => g.zrodla).toSorted()).toEqual(Object.keys(ZRODLA_PUNKTOW).toSorted())
  })

  it('wagony sumują się do całości i nie ma pustych', () => {
    const k = ekran.kawalki({pasazerowie: 60, budowa: 20, ziemia: 10, sekrety: 10, czynsz: 0})
    expect(k.map(x => [x.id, x.ile])).toEqual([
      ['pasazerowie', 60],
      ['budowa', 30],
      ['inne', 10]
    ])
    expect(k.reduce((sum, x) => sum + x.czesc, 0)).toBeCloseTo(1)
    expect(ekran.kawalki({})).toEqual([])
  })

  it('drobny udział nie udaje zera', () => {
    expect(ekran.procent(0.004)).toBe('<1%')
    expect(ekran.procent(0.356)).toBe('36%')
  })
})

describe('ile potrwa awans', () => {
  it.each([
    [1000, 20_000, 'kilka minut'],
    [10_000, 20_000, 'ok. 30 min'],
    [177_740, 80_000, 'ok. 2 h 10 min'],
    [120_000, 60_000, 'ok. 2 h'],
    [2_000_000, 80_000, 'ok. 25 h'],
    [5_000_000, 1000, 'ponad 200 h']
  ])('%i punktów przy %i na godzinę to %s', (brakuje, tempo, ile) => expect(zwykle(ekran.zaIle(brakuje, tempo))).toBe(ile))

  it('bez tempa nie zgaduje', () => {
    expect(ekran.zaIle(1000, null)).toBeNull()
    expect(ekran.zaIle(1000, 0)).toBeNull()
  })

  it('zaokrągla do dwóch cyfr', () => expect([7.4, 80_412, 5350, 99.6].map(ekran.okolo)).toEqual([7, 80_000, 5400, 100]))
})

describe('słowa rad', () => {
  const sklep = null
  const rady: Rada[] = [
    {co: 'rzecz', id: 'dyplom', cena: 16_000, sklep, ile: 16_000, na: 'godzina'},
    {co: 'jedzenie', id: 'trufle', cena: 780, k: 2, minut: 4, sklep, ile: 5400, na: 'raz'},
    {co: 'szkola', typ: 'szkolka', cena: 1000, x: 1, y: 2, domy: 5, ile: 300, na: 'godzina'},
    {co: 'pojazdy', garaz: 1, bezMaszynisty: 0, bezPunktow: 2, ile: 900, na: 'godzina'},
    {co: 'miejsce', wolne: 3, ile: 300, na: 'godzina'},
    {co: 'kasa', kwota: 7_312_000, zaraz: 49_200, ile: 31_400, na: 'godzina'},
    {co: 'cel', cel: msg('Pozbieraj, co leży'), brakuje: 2, ile: 100, na: 'raz'},
    {co: 'linia', ile: 0, na: 'godzina'},
    {co: 'maszynista', ile: 0, na: 'godzina'},
    {co: 'dom', ile: 0, na: 'godzina'}
  ]

  it.each(rady.map(r => [r.co, r] as const))('%s ma tytuł i opis bez dziur', (_, r) => {
    const s = ekran.slowaRady(r)
    for (const text of [s.tytul, s.opis]) {
      expect(text.length).toBeGreaterThan(3)
      expect(text).not.toMatch(/[{}]|undefined|NaN/)
    }
  })

  it('odmienia domy i pojazdy', () => {
    const domy = (n: number): string => ekran.slowaRady({...rady[2]!, domy: n} as Rada).opis
    expect(domy(1)).toContain('Skorzysta 1 dom.')
    expect(domy(3)).toContain('Skorzystają 3 domy.')
    expect(domy(5)).toContain('Skorzysta 5 domów.')
    expect(ekran.slowaRady(rady[3]!)).toMatchObject({
      tytul: '3 pojazdy stoją bez zajęcia',
      opis: '1 w garażu, 2 od godziny nic nie dowożą.'
    })
  })

  it('plakietka mówi, czy zysk jest raz, za sztukę czy co godzinę', () => {
    expect(rady.slice(0, 7).map(r => zwykle(ekran.zysk(r)))).toEqual([
      '+16 000 / h',
      '+5 400 za sztukę',
      '+300 / h',
      '+900 / h',
      '+300 / h',
      'do +31 000 / h',
      '+100 od razu'
    ])
    // Zanim ruszy pierwsza linia, nie ma czego liczyć, więc nie ma i plakietki
    expect(rady.slice(7).map(ekran.zysk)).toEqual(['', '', ''])
  })
})

describe('co dalej', () => {
  it('pokazuje kolejne poziomy i ile do nich brakuje', () => {
    const p = ekran.przystanki(1, 50, 4)
    expect(p.map(x => x.poziom)).toEqual([2, 3, 4, 5])
    expect(p[0]!.za).toBe(150)
    expect(p.every((x, i) => i === 0 || x.za > p[i - 1]!.za)).toBe(true)
    expect(p.every(x => x.rzeczy.length > 0)).toBe(true)
  })
})
