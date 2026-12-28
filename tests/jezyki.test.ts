import {expect, it} from 'vitest'
import {bestLanguage, LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import en from '../src/shared/i18n/en/index.ts'
import {install, keyOf, msg, translate} from '../src/shared/i18n/tlumacz.ts'

it('wybiera język z nagłówka według wagi', () => {
  expect(bestLanguage('de-DE,de;q=0.9,pl;q=0.8,en;q=0.7')).toBe('pl')
  expect(bestLanguage('en-US,en;q=0.9,pl;q=0.95')).toBe('en')
  expect(bestLanguage('pl;q=0,en;q=0.1')).toBe('en')
  expect(bestLanguage('de')).toBeNull()
  expect(bestLanguage(undefined)).toBeNull()
})

it('odmienia, formatuje i wkleja przetłumaczone nazwy', () => {
  const pola = 'Za {n} {n|pole|pola|pól}'
  expect([1, 3, 5, 22].map(n => translate('pl', pola, {n}))).toEqual(['Za 1 pole', 'Za 3 pola', 'Za 5 pól', 'Za 22 pola'])
  install('en', {
    [pola]: 'In {n} {n|tile|tiles}',
    'Brakuje {ile:zl}': 'You are {ile:zl} short',
    chata: 'hut',
    'Masz: {co}': 'You own: {co}',
    [keyOf('zamek', 'drzwi')]: 'lock'
  })
  expect([1, 5].map(n => translate('en', pola, {n}))).toEqual(['In 1 tile', 'In 5 tiles'])
  expect(translate('en', 'Brakuje {ile:zl}', {ile: 12500})).toBe('You are 12,500 zł short')
  expect(translate('en', 'Masz: {co}', {co: msg('chata')})).toBe('You own: hut')
  expect(translate('en', 'Masz: {co}', {co: 'chata'})).toBe('You own: chata')
  expect(translate('en', 'zamek', undefined, 'drzwi')).toBe('lock')
  // Bez tłumaczenia całe zdanie zostaje polskie, razem z odmianą
  expect(translate('en', '{n} {n|krowa|krowy|krów}', {n: 5})).toBe('5 krów')
})

it('tłumaczenia mają te same wstawki co oryginał', () => {
  const holes = (text: string): string[] => [...new Set([...text.matchAll(/\{(\w+)/g)].map(m => m[1]!))].sort()
  const forms = LANGUAGES.find(l => l.id === 'en')!.plurals.length
  for (const [key, text] of Object.entries(en as Record<string, string>)) {
    expect(holes(text), key).toEqual(holes(key.split('##')[0]!))
    for (const [, list] of text.matchAll(/\{\w+((?:\|[^|{}]*)+)\}/g)) expect(list!.split('|').length - 1, key).toBe(forms)
  }
})
