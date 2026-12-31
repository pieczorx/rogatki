import type {Wersja} from '../typy.ts'
import przyjmowanie from './przyjmowanie.ts'

export default {
  id: '0.9',
  nazwa: 'Tego tu nie przyjmujemy',
  dzien: '2026-12-31',
  opis: 'Każdy przystanek z rampą ma listę towarów, a ty odklikujesz te, których nie chcesz tam widzieć.',
  nowosci: [...przyjmowanie]
} satisfies Wersja
