import type {Wersja} from '../typy.ts'
import mam from './mam.ts'
import nawigacja from './nawigacja.ts'

export default {
  id: '0.7',
  nazwa: 'Prowadź mnie',
  dzien: '2026-12-31',
  opis: 'Mapa prowadzi do pineski wszystkimi liniami, a sklep mówi, ile czego masz i gdzie to stoi.',
  nowosci: [...nawigacja, ...mam]
} satisfies Wersja
