import {TRACK_FEE} from './balance.ts'

/**
 * Opłaty, które ustala jeden gracz, a płaci drugi: za jazdę cudzymi torami i za bramki na autostradzie. Granice,
 * zaokrąglenia i to, kto jedzie za darmo, są tylko tutaj, żeby cena pokazana przed drogą była tą samą, którą pobierze serwer.
 */

// --- Tory ---

/** Ile razy zwykła stawka: od zera, czyli za darmo, do trzech */
export const MAX_STAWKA = 3
export const KROK_STAWKI = 0.25
/** Kto już jeździ, płaci więcej dopiero po takim czasie od wiadomości */
export const PODWYZKA_MS = 24 * 60 * 60_000
/** Tyle trzeba odczekać między jedną zmianą ceny a drugą, przy torach i przy bramkach */
export const ZMIANA_MS = 5 * 60_000
/** Cena na ekranie ustawień dotyczy składu tej długości: takiego jak zwykły EN57 */
export const WZOR_DLUGOSCI = 4.8
/** Na tylu polach pokazuje się stawkę, bo za jedno pole wychodzą grosze */
export const WZOR_POL = 100

/** Stawka z wiadomości; null, gdy jest ujemna, za wysoka albo w ogóle nie jest liczbą */
export function stawkaZ(n: unknown): number | null {
  if (typeof n !== 'number' || !(n >= 0 && n <= MAX_STAWKA)) return null
  return Math.round(n / KROK_STAWKI) * KROK_STAWKI
}

/** Ile kosztuje przejazd tylu pól składem tej długości */
export const cenaTorow = (pol: number, dlugosc: number, razy: number): number => TRACK_FEE * pol * dlugosc * razy

/** Kwota podana z góry nigdy nie jest niższa od tej, która potem zejdzie z konta */
export const wGore = (ile: number): number => Math.ceil(ile - 1e-6)

/** Stawka za cudze tory, o której wie właściciel pociągu */
export interface ZnanaStawka {
  /** Ile razy zwykła, teraz */
  razy: number
  /** Zapowiedziana podwyżka i chwila, od której obowiązuje */
  nowa?: number
  od?: number
}

/** Więcej niż zwykłą stawkę płaci tylko ten, kto o niej wie */
const NIEZNANA = 1

/**
 * Co obowiązuje pociąg, gdy właściciel torów bierze dziś `dzis`. Obniżka działa od razu, a podwyżka dopiero po dobie od
 * chwili, w której właściciel pociągu się o niej dowiedział. Gdy nic się nie zmienia, oddaje to samo, co dostała.
 */
export function obowiazuje(znana: ZnanaStawka | undefined, dzis: number, teraz: number): ZnanaStawka {
  const stara = znana?.razy ?? Math.min(NIEZNANA, dzis)
  if (dzis <= stara) return znana?.razy === dzis && znana.od === undefined ? znana : {razy: dzis}
  const nowa = {nowa: dzis, od: teraz + PODWYZKA_MS}
  if (znana?.od === undefined || znana.nowa === undefined) return {razy: stara, ...nowa}
  if (teraz >= znana.od) return dzis <= znana.nowa ? {razy: dzis} : {razy: znana.nowa, ...nowa}
  // Druga podwyżka przed końcem pierwszej zaczyna dobę od nowa, a zmniejszona nie musi
  if (dzis > znana.nowa) return {razy: stara, ...nowa}
  return dzis === znana.nowa ? znana : {...znana, nowa: dzis}
}
