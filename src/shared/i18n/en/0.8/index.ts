import mam from './mam.ts'
import nawigacja from './nawigacja.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.8, każda część w swoim pliku */
export default {
  'Prowadź mnie': 'Show me the way',
  'Mapa prowadzi do pineski wszystkimi liniami, a sklep mówi, ile czego masz i gdzie to stoi.':
    'The map guides you to a pin using every line there is, and the shop tells you how many of each thing you own and where.',
  ...nawigacja,
  ...mam
} satisfies Dict
