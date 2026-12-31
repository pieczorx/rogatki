import pojazdy from './pojazdy.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.6.2',
  nazwa: 'Porządek na liście',
  dzien: '2026-12-31',
  opis: 'Lista „Moje pojazdy” stoi w miejscu, mieści kilka razy więcej i nie krzyczy o każdym czerwonym świetle.',
  nowosci: [...pojazdy] satisfies readonly Nowosc[]
} satisfies Wersja
