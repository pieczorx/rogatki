import {TOWN_RANKS, townRank} from '../../shared/balance.ts'
import type {TrainStatus} from '../../shared/protocol.ts'

/** Polska odmiana przez liczby: 1 osoba, 2 osoby, 5 osób */
export function odmien(n: number, jeden: string, kilka: string, wiele: string): string {
  const reszta = Math.abs(n) % 100
  if (n === 1) return jeden
  return reszta % 10 >= 2 && reszta % 10 <= 4 && (reszta < 12 || reszta > 14) ? kilka : wiele
}
export const ile = (n: number, jeden: string, kilka: string, wiele: string): string => `${liczba(n)} ${odmien(n, jeden, kilka, wiele)}`

const FORMAT = new Intl.NumberFormat('pl-PL', {maximumFractionDigits: 0, useGrouping: 'always'})
export const liczba = (n: number): string => FORMAT.format(Math.round(n))
/** Kwota do przycisku. Milion skracamy, bo w bilecie nie ma na niego miejsca. */
export const kwota = (n: number): string =>
  n >= 10_000_000 ? `${(n / 1_000_000).toLocaleString('pl-PL', {maximumFractionDigits: 1})} mln zł` : `${liczba(n)} zł`

/** 7 pól na sekundę to w tej grze 110 km/h */
export const naKmh = (speed: number): number => Math.round((speed * 110) / 7 / 5) * 5

export const STATUS: Record<TrainStatus, {tekst: string; ton: 'dobrze' | 'stoi' | 'zle'}> = {
  jazda: {tekst: 'W drodze', ton: 'dobrze'},
  stacja: {tekst: 'Stoi na stacji', ton: 'stoi'},
  postoj: {tekst: 'Stoi w polu', ton: 'stoi'},
  bocznica: {tekst: 'Na bocznicy', ton: 'stoi'},
  zderzenie: {tekst: 'Po zderzeniu', ton: 'zle'},
  'brak-trasy': {tekst: 'Nie ma dokąd jechać', ton: 'zle'},
  'brak-pradu': {tekst: 'Brakuje drutu', ton: 'zle'},
  czerwone: {tekst: 'Czeka na zielone', ton: 'stoi'},
  wykolejony: {tekst: 'Leży i czeka na dźwig', ton: 'zle'}
}

export const rangaMiasta = (ludnosc: number): string => TOWN_RANKS[townRank(ludnosc)]![1]
/** Próg następnej rangi albo null, gdy większej nie ma */
export function nastepnaRanga(ludnosc: number): {prog: number; nazwa: string; od: number} | null {
  const r = townRank(ludnosc)
  const next = TOWN_RANKS[r + 1]
  return next ? {prog: next[0], nazwa: next[1], od: TOWN_RANKS[r]![0]} : null
}

/** W dopełniaczu, do zdań „do miasteczka brakuje 30 osób” */
export const DO_RANGI: Record<string, string> = {
  wieś: 'wsi',
  miasteczko: 'miasteczka',
  miasto: 'miasta',
  'duże miasto': 'dużego miasta',
  metropolia: 'metropolii'
}

/** Kąt dla ikony `strzalka`, która na rysunku pokazuje północ */
export const kat = (dx: number, dy: number): number => (Math.atan2(dx, -dy) * 180) / Math.PI

export const godzina = (h: number): string => {
  const minuty = Math.floor((h * 60) / 5) * 5
  return `${Math.floor(minuty / 60) % 24}:${String(minuty % 60).padStart(2, '0')}`
}
