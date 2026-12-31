import type {Wersja} from '../typy.ts'
import dojada from './dojada.ts'
import mam from './mam.ts'
import nawigacja from './nawigacja.ts'

export default {
  id: '0.8',
  nazwa: 'Prowadź mnie',
  dzien: '2026-12-31',
  opis: 'Mapa prowadzi do pineski wszystkimi liniami, sklep mówi, ile czego masz, a przystanek, co do niego dojedzie.',
  nowosci: [...nawigacja, ...mam, ...dojada]
} satisfies Wersja
