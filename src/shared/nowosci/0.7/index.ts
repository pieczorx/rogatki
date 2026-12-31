import lokomotywy from './lokomotywy.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.7',
  nazwa: 'Pełna lokomotywownia',
  dzien: '2026-12-31',
  opis: 'Dwanaście nowych lokomotyw, od manewrowej Pchełki po maszynę, która ciągnie czternaście wagonów.',
  nowosci: [...lokomotywy] satisfies readonly Nowosc[]
} satisfies Wersja
