import {globSync, readFileSync} from 'node:fs'
import {describe, expect, test} from 'vitest'
import {idZdjecia, KOLEJNOSC, poKolei, slowoZ} from '../src/client/kolejnosc.ts'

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
    // Rozmowa o misji i tak ma pierwszeństwo przed jeżem, a sensacja przed rozmową, bo zaraz zniknie
    expect(kolej(jez, 'misja5')[0]).toBe('misja5')
    const widmo = idZdjecia('widmo', false)
    expect(kolej('misja5', 'kram12', widmo)[0]).toBe(widmo)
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

  test('nieznane słowo ląduje na końcu, a nie pod głównym przyciskiem', () => {
    expect(kolej('cosnowego1', 'miasto')).toEqual(['miasto', 'cosnowego1'])
  })
})
