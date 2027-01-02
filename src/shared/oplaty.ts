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

// --- Bramki na autostradzie ---

/**
 * Najwyższa cena przejazdu. To ma być drobna opłata za dobrą drogę: najwyżej tyle, ile paliwo na kilkaset pól, a nigdy
 * majątek, nawet gdy ktoś nie spojrzy na tablicę.
 */
export const MYTO_MAX = 30
export const MYTO_NA_START = 8
/** Tyle najwyżej zbierze jedna osoba od drugiej przez dobę gry. Dalej szlaban podnosi się za darmo, więc nie ma po co jeździć w kółko. */
export const MYTO_NA_DZIEN = 150
/** Powrót tymi samymi bramkami w tym czasie jest na tym samym bilecie */
export const BILET_MS = 5 * 60_000
/** Kto tuż przed podwyżką widział na tablicy starą cenę, ten ją zapłaci */
export const NA_TABLICY_MS = 60_000
/** Jedne bramki od drugich: bliżej byłby to płot, a nie autostrada */
export const MYTO_ODSTEP = 30

/** Cennik bramek */
export interface Myto {
  zl: number
  /** Także znajomi płacą; zwykle jadą za darmo */
  znajomi?: true
  /** Kiedy ostatnio zmieniono cenę i jaka była przedtem */
  od: number
  bylo?: number
  /** Tylko dla właściciela i tylko na serwerze */
  kasa?: KasaMyta
}
export interface KasaMyta {
  razem: number
  /** Ile aut zapłaciło, a ile razy kasa tylko machnęła ręką */
  aut: number
  gratis: number
  /** Doba, której dotyczy `dzis` */
  dzien: number
  dzis: number
}

/** Cena z wiadomości; null, gdy jest ujemna, za wysoka, z groszami albo w ogóle nie jest liczbą */
export const mytoZ = (n: unknown): number | null => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MYTO_MAX ? n : null)

/**
 * Ile zapłaci ten, kto ostatnio zgodził się na `zgoda`. Null = najpierw musi zobaczyć cenę i się zgodzić. Obniżka działa od razu,
 * a po podwyżce przez chwilę obowiązuje jeszcze to, co wisiało na tablicy.
 */
export function mytoDla(m: Myto, zgoda: number | undefined, teraz: number): number | null {
  if (!m.zl) return 0
  if (zgoda === undefined) return null
  if (m.zl <= zgoda) return m.zl
  return m.bylo !== undefined && m.bylo <= zgoda && teraz < m.od + NA_TABLICY_MS ? m.bylo : null
}

/** Czy cena, na którą ktoś się zgadza, naprawdę wisi na tablicy albo wisiała tam przed chwilą */
export const naTablicy = (m: Myto, zl: number, teraz: number): boolean =>
  zl === m.zl || (zl === m.bylo && teraz < m.od + NA_TABLICY_MS)

// --- Tory, na których ktoś już jeździ ---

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
