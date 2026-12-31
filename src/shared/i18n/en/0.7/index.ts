import budowa from './budowa.ts'
import lokomotywy from './lokomotywy.ts'
import nazwy from './nazwy.ts'
import pojazdy from './pojazdy.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.7, każda część w swoim pliku */
export default {
  'Pełna lokomotywownia': 'A full engine shed',
  'Dwanaście nowych lokomotyw, lista pojazdów, która nie skacze, budowa ze swoich towarów i miliony nazw miejscowości.':
    'Twelve new locomotives, a vehicle list that stays put, building with your own goods and millions of place names.',
  ...lokomotywy,
  ...pojazdy,
  ...budowa,
  ...nazwy
} satisfies Dict
