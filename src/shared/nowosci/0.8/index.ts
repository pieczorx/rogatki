import dojada from './dojada.ts'
import type {Wersja} from '../typy.ts'

export default {
  id: '0.8',
  nazwa: 'Kto tu dojedzie',
  dzien: '2026-12-31',
  opis: 'Panel przystanku pokazuje wszystkie pojazdy, które mają do niego drogę.',
  nowosci: [...dojada]
} satisfies Wersja
