import {globSync, readFileSync} from 'node:fs'
import {describe, expect, test} from 'vitest'
import {idZdjecia, KOLEJNOSC, poKolei, slowoZ, zmiesc, zolta} from '../src/client/kolejnosc.ts'

const SLOWA = Object.values(KOLEJNOSC).flat() as string[]
const kolej = (...ids: string[]): string[] => poKolei(ids.map(id => ({id}))).map(p => p.id)

/** Pliki, które podsuwają graczowi podpowiedzi */
const zrodla = globSync('src/client/**/*.ts')
  .filter(f => !f.endsWith('kolejnosc.ts'))
  .map(f => readFileSync(f, 'utf8'))
  .filter(t => /\bPrompt\b|\boffers\b/.test(t))
  .join('\n')

describe('kolejność podpowiedzi', () => {
  test('każda podpowiedź w grze ma swoje miejsce na liście', () => {
    const uzyte = [
      ...zrodla.matchAll(/(?<![.\w])add\(\s*['`]([a-z]+(?:-[a-z]+)*)/g),
      ...zrodla.matchAll(/\bid: ['`]([a-z]+(?:-[a-z]+)*)[^,]*,\s*icon:/g)
    ].map(m => m[1]!)
    expect(uzyte.length).toBeGreaterThan(40)
    expect([...new Set(uzyte)].filter(s => !SLOWA.includes(s))).toEqual([])
  })

  test('na liście nie ma powtórek ani słów, których nikt nie używa', () => {
    expect(new Set(SLOWA).size).toBe(SLOWA.length)
    expect(SLOWA.filter(s => !s.startsWith('zdjecie') && !new RegExp(`['\`]${s}(?![a-z-])`).test(zrodla))).toEqual([])
  })

  test('numer i miejsce w id nie zmieniają kolejności', () => {
    expect(['zbierz-12,-7', 'kram-salon31', 'auto-wysiadz', 'zdjecie:misja-kolej'].map(slowoZ)).toEqual([
      'zbierz',
      'kram-salon',
      'auto-wysiadz',
      'zdjecie'
    ])
  })

  test('zdjęcie zająca jest ostatnie, a główne zostaje to, po co gracz przyszedł', () => {
    const zajac = idZdjecia('zajac', false)
    for (const cel of ['budynek', 'budynek7', 'ozdoba4', 'kram12', 'stacja', 'lowisko', 'miasto', 'dzialka', 'billboard', 'statekport'])
      expect(kolej(zajac, cel)).toEqual([cel, zajac])
    expect(kolej(zajac)[0]).toBe(zajac)
  })

  test('zdjęcie jest główne podczas polowania na zdjęcia i podczas sensacji', () => {
    const jez = idZdjecia('jez', true)
    expect(kolej('kram12', 'zbierz3,4', jez)[0]).toBe(jez)
    // Rozmowa o misji ma pierwszeństwo także przed sensacją: ta wisi parę minut i zabierałaby przycisk krokom misji i celu
    expect(kolej(jez, 'misja5')[0]).toBe('misja5')
    const widmo = idZdjecia('widmo', false)
    expect(kolej('jedz', 'kram12', widmo, 'cel', 'misja5')).toEqual(['misja5', 'cel', widmo, 'jedz', 'kram12'])
  })

  test('człowiek obok mieści się na ekranie także między czterema sklepami, a poza tym nikogo nie wypycha', () => {
    const ids = (lista: string[]): string[] => zmiesc(lista.map(id => ({id}))).map(p => p.id)
    expect(ids(['kram1', 'kram2', 'kram3', 'stacja', 'budynek', 'telefon7'])).toEqual(['kram1', 'kram2', 'kram3', 'telefon7'])
    expect(ids(['kram1', 'telefon7', 'miasto', 'dzialka', 'zdjecie'])).toEqual(['kram1', 'telefon7', 'miasto', 'dzialka'])
    expect(ids(['kram1', 'kram2', 'kram3', 'stacja', 'miasto'])).toEqual(['kram1', 'kram2', 'kram3', 'stacja'])
  })

  test('najpierw strata, potem misja, potem to, co przed nosem, a na końcu ozdobniki', () => {
    expect(kolej('reklamy', 'miasto', 'kram3', 'cel', 'misja9', 'krzyk')).toEqual(['krzyk', 'misja9', 'cel', 'kram3', 'miasto', 'reklamy'])
    expect(kolej('misja-nie', 'krzyk', 'misja-tak')).toEqual(['misja-tak', 'misja-nie', 'krzyk'])
    // Pod czerwonym „Jedź!” nic nie da, a kierowca na torach jest pilniejszy od semafora
    expect(kolej('jedz', 'zawroc', 'wysiadz', 'czerwone', 'trab')).toEqual(['trab', 'czerwone', 'jedz', 'zawroc', 'wysiadz'])
  })

  test('na otwartej wodzie główny przycisk nigdy nie zrzuca za burtę', () => {
    expect(kolej('statekskok')).toEqual([])
    expect(kolej('statekskok', idZdjecia('morze', false), 'statekogien')).toEqual(['statekogien', 'zdjecie:morze', 'statekskok'])
    // Przy brzegu zejście jest tym, po co się przypłynęło
    expect(kolej(idZdjecia('morze', false), 'statekwysiadz')[0]).toBe('statekwysiadz')
  })

  test('na żółto woła tylko następny krok i to, przed czym gracz stoi', () => {
    for (const id of ['misja5', 'cel:tor', 'zbierz3,4', 'kram12', 'wsiadz3', 'stacja', 'kram-salon7', 'cel:lowisko'])
      expect(zolta({id}), id).toBe(true)
    for (const id of ['miasto', 'dzialka', 'lowisko', 'przejazd', 'zdjecie:zajac', 'reklamy']) expect(zolta({id}), id).toBe(false)
    // Salon, w którym nie stać na nic
    expect(zolta({id: 'kram-salon7', ciemna: true})).toBe(false)
  })

  test('w gęstym mieście tablica zleceń mieści się w czterech podpowiedziach', () => {
    expect(kolej('budynek410', 'zlecenia', 'kram410', 'stacja', 'kram505', 'miasto').slice(0, 4)).toContain('zlecenia')
  })

  test('nieznane słowo ląduje na końcu, a nie pod głównym przyciskiem', () => {
    expect(kolej('cosnowego1', 'miasto')).toEqual(['miasto', 'cosnowego1'])
  })
})
