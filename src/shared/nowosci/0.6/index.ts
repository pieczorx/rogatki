import panel from './panel.ts'
import wiki from './wiki.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.6',
  nazwa: 'Wszystko pod ręką',
  dzien: '2026-12-31',
  opis: 'Wiki otwiera się obok świata, a przyciski mają porządek: kilka na wierzchu, reszta w szufladach i w menu.',
  nowosci: [...wiki, ...panel] satisfies readonly Nowosc[]
} satisfies Wersja
