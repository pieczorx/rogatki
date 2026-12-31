import budowa from './budowa.ts'
import lokomotywy from './lokomotywy.ts'
import nazwy from './nazwy.ts'
import pojazdy from './pojazdy.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.7',
  nazwa: 'Pełna lokomotywownia',
  dzien: '2026-12-31',
  opis: 'Dwanaście nowych lokomotyw, lista pojazdów, która nie skacze, budowa ze swoich towarów i miliony nazw miejscowości.',
  nowosci: [...lokomotywy, ...pojazdy, ...budowa, ...nazwy] satisfies readonly Nowosc[]
} satisfies Wersja
