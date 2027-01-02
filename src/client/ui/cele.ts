import {type Tool, TOOL_LEVEL} from '../../shared/balance.ts'
import type {Vehicle} from '../../shared/catalog/types.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import type {Stat} from '../../shared/goals.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {garageLimit, stopLimit, taskLimit, vehicleLimit} from '../../shared/limity.ts'
import {plotLimit} from '../../shared/ziemia.ts'
import {bezBiletu} from '../bilet.ts'
import {OD_KIEDY} from '../odkrywanie.ts'
import type {NazwaBryly} from './bryly.ts'
import {liczba} from './slowa.ts'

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
  unie: 'miasto',
  szczyty: 'szczyt',
  golebie: 'megafon',
  misje: 'misja',
  'misje:wyczyny': 'hulajnoga',
  rejsy: 'prom',
  ucieczki: 'osoba',
  plywanie: 'statek',
  stemple: 'album',
  okazy: 'wedka',
  krainy: 'mapa',
  'krainy-stacje': 'stacja',
  'cuda-natury': 'oko',
  trojki: 'misja',
  'rodzaje-budynkow': 'budynki',
  modele: 'pociagi',
  'rodzaje-towarow': 'towary',
  mieszkancy: 'miasto',
  uczelnie: 'praca',
  'dluga-linia': 'tory',
  'zarobek-pojazdu': 'moneta',
  wezel: 'stacja',
  'linie-przystanku': 'znak',
  spokoj: 'semafor',
  gwiazdki: 'ranking',
  'wspolne-linie': 'ludzie',
  ekspres: 'kompas',
  'miasta-linii': 'miasto',
  morza: 'statek',
  'lod-palmy': 'kurort',
  'pelne-kursy': 'ludzie',
  turysci: 'kurort',
  podwozka: 'ludzie',
  gminy: 'zlecenie',
  wyzwania: 'kalendarz'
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

/** Limity, którymi warto się pochwalić przy awansie, od najważniejszego */
const LIMITY: readonly {ile: (poziom: number) => number; bryla: NazwaBryly; nazwa: (n: string) => string}[] = [
  {ile: vehicleLimit, bryla: 'pociagi', nazwa: n => tr('pojazdy: do {n}', {n})},
  {ile: stopLimit, bryla: 'stacja', nazwa: n => tr('przystanki: do {n}', {n})},
  {ile: plotLimit, bryla: 'granica', nazwa: n => tr('działki: do {n}', {n})},
  {ile: garageLimit, bryla: 'auto', nazwa: n => tr('auta i statki: po {n}', {n})},
  {ile: taskLimit, bryla: 'zlecenie', nazwa: n => tr('zlecenia i misje: po {n}', {n})}
]

interface Rzecz {
  nazwa: string
  bryla: NazwaBryly
}
/** Co daje wejście na poziom: narzędzia, pojazdy od najdroższego i limity, które właśnie urosły */
export function nowosci(poziom: number): {narzedzia: Rzecz[]; pojazdy: Vehicle[]; limity: Rzecz[]} {
  return {
    limity: LIMITY.filter(l => l.ile(poziom) > l.ile(poziom - 1)).map(l => ({nazwa: l.nazwa(liczba(l.ile(poziom))), bryla: l.bryla})),
    // Tramwaj wolno kłaść wcześniej, niż wchodzi na półkę, a plakat nie może chwalić się czymś, czego nie widać
    narzedzia: (Object.keys(TOOL_LEVEL) as Tool[])
      .filter(t => Math.max(TOOL_LEVEL[t], OD_KIEDY[t]?.poziom ?? 0) === poziom)
      .map(t => NARZEDZIA[t]),
    pojazdy: VEHICLE_LIST.filter(v => v.level === poziom && v.price > 0 && !bezBiletu('pojazd', v.id)).toSorted((a, b) => b.price - a.price)
  }
}
