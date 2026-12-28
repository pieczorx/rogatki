import {afterEach, expect, it} from 'vitest'
import {ile, kwota, liczba, odmien, zl} from '../src/client/ui/slowa.ts'
import {toast, ui} from '../src/client/state.ts'
import en from '../src/shared/i18n/en/index.ts'
import {install, msg, setLang} from '../src/shared/i18n/tlumacz.ts'

const KWOTY = [87, 1200, 9_999_999, 12_340_000, 999_949_999, 999_950_000, 1_234_000_000]
/** Polskie liczby dzieli twarda spacja */
const zwykle = (s: string): string => s.replaceAll(/\s/g, ' ')

afterEach(() => setLang('pl'))

it('kwoty i liczby skracają się i odmieniają po polsku', () => {
  expect(KWOTY.map(n => zwykle(kwota(n)))).toEqual([
    '87 zł',
    '1 200 zł',
    '9 999 999 zł',
    '12,3 mln zł',
    '999,9 mln zł',
    '1 mld zł',
    '1,2 mld zł'
  ])
  expect([1, 3, 5].map(n => ile(n, 'osoba', 'osoby', 'osób'))).toEqual(['1 osoba', '3 osoby', '5 osób'])
  expect(odmien(22, 'pole', 'pola', 'pól')).toBe('pola')
})

it('to samo po angielsku', () => {
  install('en', en)
  setLang('en')
  expect(KWOTY.map(kwota)).toEqual(['87 zł', '1,200 zł', '9,999,999 zł', '12.3m zł', '999.9m zł', '1bn zł', '1.2bn zł'])
  expect([liczba(48_250), zl(1234.4)]).toEqual(['48,250', '1,234 zł'])
})

it('dymek mówi w języku gracza, ale pamięta polski klucz dla dźwięków', () => {
  install('en', {...en, 'Brakuje {ile:zl}': 'You are {ile:zl} short'})
  setLang('en')
  toast(msg('Brakuje {ile:zl}', {ile: 1200}), 'zle')
  expect(ui.toasts.at(-1)).toMatchObject({text: 'You are 1,200 zł short', key: 'Brakuje {ile:zl}'})
})
