import wiki from './wiki.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.6',
  nazwa: 'Wiki pod ręką',
  dzien: '2026-12-31',
  opis: 'Poradniki i cała baza otwierają się obok świata, bez wychodzenia z gry.',
  nowosci: [...wiki] satisfies readonly Nowosc[]
} satisfies Wersja
