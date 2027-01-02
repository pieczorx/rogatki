import {msg} from './i18n/tlumacz.ts'
import type {Point} from './geo.ts'

/**
 * Taksówka na telefon: dojedzie szybciej niż każde kupione auto, ale za jeden dłuższy kurs płaci się tyle, co za kilkanaście
 * baków. Ma ratować w potrzebie, a nie zastępować własne auto i kolej.
 */
export const TAXI_TYP = 'taksowka'

/** Opłata startowa, a potem za każde pole; im dalej, tym pole droższe, bo kierowca musi jeszcze wrócić */
const START = 25
const ZA_POLE = 0.9
const DALEKO = 0.0006
export const cenaTaxi = (pola: number): number => Math.round(START + pola * ZA_POLE + pola * pola * DALEKO)
/** Kto wysiadł wcześniej, ten płaci za to, co przejechał */
export const zwrotTaxi = (cena: number, przejechane: number): number => Math.max(0, cena - cenaTaxi(przejechane))

/** Tak blisko szybciej jest dojść */
export const ZA_BLISKO = 15
/** Dalej żaden kierowca nie pojedzie, bo nie zna tam ani jednego skrótu */
export const ZA_DALEKO = 2500
/** Tyle pól gracz może podejść do drogi, na której stanie taksówka */
export const DOJSCIE = 60
/** Tyle taksówka czeka na miejscu, zanim zabierze ją ktoś inny */
export const CZEKA_MS = 90_000
/** Tyle od zamknięcia drzwi do ruszenia: samemu i gdy obok stoi jeszcze ktoś znajomy */
export const PASY_MS = 2500
export const CZEKA_NA_ZNAJOMEGO_MS = 12_000
/** Wycena jest ważna tyle czasu i tylko w pobliżu miejsca, z którego ktoś o nią pytał */
export const WYCENA_MS = 120_000
export const WYCENA_POL = 14

export interface Wycena {
  cena: number
  /** Ile się jedzie, razem z ruszaniem i hamowaniem */
  s: number
  pola: number
  /** Gdzie taksówka podjedzie i ile tam trzeba dojść */
  skad: Point
  dojscie: number
  /** Gdzie wysadzi i ile pól zostanie pieszo do celu */
  dokad: Point
  reszta: number
  /** Kolejne x i y drogi, tylko tam, gdzie skręca */
  trasa: number[]
}

export type StanTaxi = 'podjezdza' | 'czeka' | 'pasy' | 'wiezie' | 'staje'

/** Zamówiona taksówka, tak jak widzi ją pasażer */
export interface TaxiInfo extends Wycena {
  auto: number
  /** Kto zamówił i zapłacił */
  dla: number
  stan: StanTaxi
  /** Kiedy ten stan się skończy, w zegarze serwera: przyjazd, odjazd bez gracza, ruszenie albo koniec kursu */
  do: number
  cel: Point
  /** Numer z `ZARTY` */
  zart: number
}

/** Co mówi kierowca po ruszeniu. Jeden żart na kurs. */
export const ZARTY = [
  msg('Skrót? Znam wszystkie. Dwa nawet działają.'),
  msg('Klimatyzacja jest. Trzeba szybciej jechać.'),
  msg('Proszę nie trzaskać. Te drzwi trzyma farba.'),
  msg('Spojler z deski do prasowania. Koszule też robię.'),
  msg('Pociąg? Jeździłem. Za mało zakrętów.'),
  msg('Gwiazdki dajemy po kursie. Mandaty przed.'),
  msg('Ta walizka na dachu? Była tu, zanim kupiłem auto.'),
  msg('Radio łapie jedną stację. Kolejową.'),
  msg('Kiedyś wiozłem gołębia. Napiwek zostawił na szybie.'),
  msg('Pasy zapięte? Moje też. Na spodniach.')
]
