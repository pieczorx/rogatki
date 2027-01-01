import {type Tool, TOOL_LEVEL} from '../../shared/balance.ts'
import type {Vehicle} from '../../shared/catalog/types.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import type {Stat} from '../../shared/goals.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {plotLimit} from '../../shared/ziemia.ts'
import {bezBiletu} from '../bilet.ts'
import {OD_KIEDY} from '../odkrywanie.ts'
import type {NazwaBryly} from './bryly.ts'

/** Figurka do celu: po niej poznaje się zadanie, zanim się je przeczyta */
const DO_LICZNIKA: Partial<Record<Stat, NazwaBryly>> = {
  tory: 'tory',
  mosty: 'most',
  tunele: 'tunel',
  trakcja: 'trakcja',
  siec: 'siec',
  autobusy: 'autobus',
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
  znajomi: 'ludzie',
  skup: 'moneta',
  gacie: 'sklep',
  pary: 'stacja',
  linia: 'tory',
  unie: 'miasto'
}
export const brylaCelu = (stat: string): NazwaBryly => DO_LICZNIKA[stat as Stat] ?? 'cel'

const NARZEDZIA: Record<Tool, {nazwa: string; bryla: NazwaBryly}> = {
  tunel: {nazwa: tr('tunele'), bryla: 'tunel'},
  trakcja: {nazwa: tr('trakcja'), bryla: 'trakcja'},
  trolejbus: {nazwa: tr('trolejbusy'), bryla: 'siec'},
  tramwaj: {nazwa: tr('tramwaje'), bryla: 'tramwaj'},
  maszynista: {nazwa: tr('maszyniści'), bryla: 'maszynista'},
  przejazd: {nazwa: tr('rogatki'), bryla: 'przejazd'},
  droga: {nazwa: tr('drogi'), bryla: 'droga'}
}

/** Co daje wejście na poziom: narzędzia, pojazdy od najdroższego i ile działek wolno odtąd mieć */
export function nowosci(poziom: number): {narzedzia: {nazwa: string; bryla: NazwaBryly}[]; pojazdy: Vehicle[]; dzialki: number} {
  return {
    dzialki: plotLimit(poziom),
    // Tramwaj wolno kłaść wcześniej, niż wchodzi na półkę, a plakat nie może chwalić się czymś, czego nie widać
    narzedzia: (Object.keys(TOOL_LEVEL) as Tool[])
      .filter(t => Math.max(TOOL_LEVEL[t], OD_KIEDY[t]?.poziom ?? 0) === poziom)
      .map(t => NARZEDZIA[t]),
    pojazdy: VEHICLE_LIST.filter(v => v.level === poziom && v.price > 0 && !bezBiletu('pojazd', v.id)).toSorted((a, b) => b.price - a.price)
  }
}
