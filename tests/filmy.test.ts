import {describe, expect, it} from 'vitest'
// @ts-expect-error zwykły moduł Node bez typów
import {naOko, slowaZeZnakow} from '../scripts/film/lektor.mjs'
// @ts-expect-error zwykły moduł Node bez typów
import {scenariusze, slowaW} from '../scripts/film/scenariusze.mjs'

interface Scenariusz {
  id: string
  hooki: string[]
  wybrany: number
  dlaczego: string
  opis: string
  hashtagi: string[]
  okladka: {tekst: string}
  kwestie: {tekst?: string; grupy?: number[]; ujecia?: unknown[]}[]
}
const lista = scenariusze() as Scenariusz[]
const mowione = (s: Scenariusz): string => s.kwestie.map(k => k.tekst ?? '').join(' ')

describe('scenariusze filmów', () => {
  it('dziesięć różnych początków, każdy wybrany z trzech', () => {
    expect(lista).toHaveLength(10)
    expect(new Set(lista.map(s => s.hooki[s.wybrany])).size).toBe(10)
    for (const s of lista) {
      expect(s.hooki, s.id).toHaveLength(3)
      expect(s.dlaczego, s.id).not.toBe('')
      // Film zaczyna się dokładnie tym hookiem, który wybrano
      expect((slowaW(mowione(s)) as string[]).join(' ').startsWith((slowaW(s.hooki[s.wybrany]!) as string[]).join(' ')), s.id).toBe(true)
    }
  })

  it('każdy mówi o AI, kończy się nazwą i ma komplet do publikacji', () => {
    for (const s of lista) {
      expect(mowione(s), s.id).toMatch(/\bAI\b/)
      expect(s.kwestie.at(-1)!.tekst, s.id).toBe('Wykolejka. Za darmo, w przeglądarce.')
      expect(s.kwestie[0]!.ujecia?.length, s.id).toBeGreaterThan(0)
      expect(s.hashtagi.length, s.id).toBeGreaterThanOrEqual(3)
      expect(s.hashtagi.length, s.id).toBeLessThanOrEqual(5)
      expect(s.opis && s.okladka.tekst, s.id).toBeTruthy()
    }
  })

  it('ręczny podział napisów obejmuje wszystkie słowa', () => {
    for (const s of lista)
      for (const k of s.kwestie)
        if (k.grupy)
          expect(
            k.grupy.reduce((a, n) => a + n, 0),
            k.tekst
          ).toBe((slowaW(k.tekst!) as string[]).length)
  })
})

describe('czasy słów z lektora', () => {
  it('znaczniki znikają, a interpunkcja nie wydłuża słowa', () => {
    const znaki = [...'[whispers] Ciii… Nie – spłoszmy go.']
    const od = znaki.map((_, i) => i / 10)
    const slowa = slowaZeZnakow({
      characters: znaki,
      character_start_times_seconds: od,
      character_end_times_seconds: od.map(t => t + 0.1)
    }) as {s: string; od: number; do: number}[]
    expect(slowa.map(w => w.s)).toEqual(['Ciii…', 'Nie', 'spłoszmy', 'go.'])
    expect(slowa[0]!.od).toBeCloseTo(1.1)
    expect(slowa[0]!.do).toBeCloseTo(1.5)
  })

  it('cisza próbna ma te same słowa co napisy', () => {
    const {slowa, dlugosc} = naOko('[whispers] Pociąg jedzie. Pan Zenek nie.') as {
      slowa: {s: string; od: number; do: number}[]
      dlugosc: number
    }
    expect(slowa.map(w => w.s)).toEqual(['Pociąg', 'jedzie.', 'Pan', 'Zenek', 'nie.'])
    expect(slowa.every((w, i) => w.do > w.od && (!i || w.od >= slowa[i - 1]!.do))).toBe(true)
    expect(dlugosc).toBeGreaterThan(1)
    expect(dlugosc).toBeLessThan(4)
  })
})
