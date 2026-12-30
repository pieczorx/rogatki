import poprawki from './poprawki.ts'
import szybkosc from './szybkosc.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.4.1',
  nazwa: 'Rozkład się zgadza',
  dzien: '2026-12-30',
  opis: 'Powrót do postaci kodem, płynniejsza jazda i poprawki po wielkim wydaniu.',
  nowosci: [...szybkosc, ...poprawki] satisfies readonly Nowosc[]
} satisfies Wersja
