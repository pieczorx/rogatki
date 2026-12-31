import budowa from './budowa.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.7',
  nazwa: 'Ze swojego',
  dzien: '2026-12-31',
  opis: 'Domy, cuda i statki powstają z twoich towarów, a katalog mówi, czego brakuje i kto to zrobi.',
  nowosci: [...budowa] satisfies readonly Nowosc[]
} satisfies Wersja
