import {MAX_LEVEL, type Tool, TOOL_LEVEL} from '../../shared/balance.ts'
import type {Vehicle} from '../../shared/catalog/types.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import type {Stat} from '../../shared/goals.ts'
import type {NazwaBryly} from './bryly.ts'

/** Figurka do celu: po niej poznaje się zadanie, zanim się je przeczyta */
const DO_LICZNIKA: Partial<Record<Stat, NazwaBryly>> = {
  tory: 'tory',
  mosty: 'most',
  tunele: 'tunel',
  trakcja: 'trakcja',
  stacje: 'stacja',
  pasazerowie: 'ludzie',
  zarobek: 'moneta',
  pojazdy: 'pociagi',
  wagony: 'pociagi',
  maszynisci: 'maszynista',
  miasta: 'miasto',
  budynki: 'budynki',
  kurorty: 'kurort',
  towary: 'towary',
  odkryte: 'mapa',
  przejazdy: 'przejazd',
  uratowani: 'przejazd',
  tramwaje: 'tramwaj',
  ludnosc: 'dom',
  znaleziska: 'grzyb',
  grzyby: 'grzyb',
  ryby: 'wedka',
  zdjecia: 'album',
  sensacje: 'megafon',
  zlecenia: 'zlecenie',
  gesty: 'dlon',
  prezenty: 'prezent',
  osobiste: 'hulajnoga',
  wyscigi: 'hulajnoga',
  wygrane: 'ranking',
  dzialki: 'granica',
  czynsz: 'dom',
  wiezowce: 'miasto',
  cuda: 'kurort',
  drogi: 'droga',
  zakupy: 'sklep',
  handel: 'towary',
  semafory: 'przejazd',
  znajomi: 'ludzie'
}
export const brylaCelu = (stat: string): NazwaBryly => DO_LICZNIKA[stat as Stat] ?? 'cel'

const NARZEDZIA: Record<Tool, {nazwa: string; bryla: NazwaBryly}> = {
  tunel: {nazwa: 'tunele', bryla: 'tunel'},
  trakcja: {nazwa: 'trakcja', bryla: 'trakcja'},
  tramwaj: {nazwa: 'tramwaje', bryla: 'tramwaj'},
  maszynista: {nazwa: 'maszyniści', bryla: 'maszynista'},
  miasto: {nazwa: 'miasta', bryla: 'miasto'},
  przejazd: {nazwa: 'rogatki', bryla: 'przejazd'},
  droga: {nazwa: 'drogi', bryla: 'droga'}
}

/** Co odblokowuje wejście na poziom: narzędzia i pojazdy, najdroższe na początku */
export function nowosci(poziom: number): {narzedzia: {nazwa: string; bryla: NazwaBryly}[]; pojazdy: Vehicle[]} | null {
  if (poziom > MAX_LEVEL) return null
  return {
    narzedzia: (Object.keys(TOOL_LEVEL) as Tool[]).filter(t => TOOL_LEVEL[t] === poziom).map(t => NARZEDZIA[t]),
    pojazdy: VEHICLE_LIST.filter(v => v.level === poziom && v.price > 0).toSorted((a, b) => b.price - a.price)
  }
}
