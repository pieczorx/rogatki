import poprawki from './poprawki.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.4.1',
  nazwa: 'Rozkład się zgadza',
  dzien: '2026-12-30',
  opis: 'Powrót do postaci kodem i poprawki po wielkim wydaniu.',
  nowosci: [...poprawki] satisfies readonly Nowosc[]
} satisfies Wersja