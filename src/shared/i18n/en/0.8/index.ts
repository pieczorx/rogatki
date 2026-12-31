import dojada from './dojada.ts'
import mam from './mam.ts'
import nawigacja from './nawigacja.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.8, każda część w swoim pliku */
export default {
  'Prowadź mnie': 'Show me the way',
  'Mapa prowadzi do pineski wszystkimi liniami, sklep mówi, ile czego masz, a przystanek, co do niego dojedzie.':
    'The map guides you to a pin using every line there is, the shop tells you how many of each thing you own, and a stop knows what can reach it.',
  ...nawigacja,
  ...mam,
  ...dojada
} satisfies Dict
