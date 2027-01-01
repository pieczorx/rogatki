import type {Wersja} from '../typy.ts'
import bilet from './bilet.ts'
import prywatnosc from './prywatnosc.ts'
import tabor from './tabor.ts'

export default {
  id: '0.11',
  nazwa: 'Dla tych, co grają długo',
  dzien: '2027-01-01',
  opis: 'Bilet miesięczny daje więcej budowli, pociągów, tramwajów, aut i statków od poziomu 20. Grać nadal można za darmo.',
  nowosci: [...bilet, ...tabor, ...prywatnosc]
} satisfies Wersja
