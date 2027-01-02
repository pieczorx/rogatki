import {DAY_MS} from '../climate.ts'
import type {Point} from '../geo.ts'
import type ruch from './ruch.ts'

/** Zwierzęta przechodzące przez ulicę potrzebują tyle na dojście z jednego chodnika na drugi */
export const PRZEZ_ULICE_MS = 11_000
/** Auta, po których zderzeniu dzieje się coś innego niż zwykle. Na przejeździe mają numery od `SPECJALNE`. */
export const SPECJALNE = 1000
export const SPECJALNE_AUTA = ['cyberklocek', 'tirowicz', 'bananowoz', 'betoniarka', 'maluch'] as const
export type SpecjalneAuto = (typeof SPECJALNE_AUTA)[number]
/** Mniej więcej co dziewiąte auto na przejeździe ma w zanadrzu coś więcej niż klakson */
const CO_KTORE = 0.11
export const losujAuto = (los: number): number =>
  los < CO_KTORE
    ? SPECJALNE + Math.floor((los / CO_KTORE) * SPECJALNE_AUTA.length)
    : Math.floor(((los - CO_KTORE) / (1 - CO_KTORE)) * SPECJALNE)
export const specjalne = (variant: number): SpecjalneAuto | undefined => SPECJALNE_AUTA[variant - SPECJALNE]

/** Co się dzieje na scence: easter egg z dziennika albo jego dalszy ciąg, za który nic się już nie dostaje */
export type ScenkaCo = Exclude<keyof typeof ruch, 'teslunia'> | 'goni-pociag' | 'krowa-wysiada' | 'slizg'

/**
 * Easter egg rozgrywający się w świecie. Serwer mówi tylko, co, gdzie i od kiedy, a każdy ekran liczy z zegara tę samą chwilę,
 * więc wszyscy widzą to samo, także ten, kto przyszedł w połowie.
 */
export interface Scenka extends Point {
  nr: number
  co: ScenkaCo
  /** Od kiedy do kiedy trwa, na zegarze serwera */
  od: number
  do: number
  los: number
  /** Kierunek w radianach: dokąd idzie albo gdzie patrzy */
  kat: number
  /** Pociąg, stacja, auto albo gracz, z którym to się dzieje */
  ref?: number
  /** Pociąg, do którego ktoś wsiada */
  pociag?: number
  /** Auto gracza, z którym to się dzieje; brak = auto z tła, którego poza scenką już nie ma */
  auto?: number
  /** Kolejna odsłona i kiedy się zaczęła */
  etap?: number
  zmiana?: number
  /** Droga po kolejnych punktach */
  tor?: readonly (readonly [number, number])[]
}

/** Gdzie jest ktoś, kto przeszedł `far` pól po drodze `tor`, i w którą stronę idzie */
export function naDrodze(tor: NonNullable<Scenka['tor']>, far: number): {x: number; y: number; kat: number; koniec: boolean} {
  let left = Math.max(0, far)
  let kat = 0
  for (let i = 1; i < tor.length; i++) {
    const [[ax, ay], [bx, by]] = [tor[i - 1]!, tor[i]!]
    const long = Math.hypot(bx - ax, by - ay)
    kat = Math.atan2(by - ay, bx - ax)
    if (left < long) return {x: ax + ((bx - ax) * left) / long, y: ay + ((by - ay) * left) / long, kat, koniec: false}
    left -= long
  }
  const [x, y] = tor.at(-1) ?? [0, 0]
  return {x, y, kat, koniec: true}
}
export const dlugoscDrogi = (tor: NonNullable<Scenka['tor']>): number =>
  tor.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - tor[i - 1]![0], y - tor[i - 1]![1]) : 0), 0)

/** O 3:33 zegary na stacjach przez kwadrans gry idą do tyłu, a potem po cichu nadrabiają */
const COFKA = 3.55
const KWADRANS = 0.25
export const cofaSie = (hour: number): boolean => hour >= COFKA && hour < COFKA + KWADRANS
export const zegarStacji = (hour: number): number =>
  cofaSie(hour)
    ? COFKA - (hour - COFKA)
    : hour >= COFKA + KWADRANS && hour < COFKA + 2 * KWADRANS
      ? COFKA - KWADRANS + (hour - COFKA - KWADRANS) * 3
      : hour

/** Dwa razy w roku noc ma pełnię: księżyc jest wtedy większy, a na wzgórzu ktoś wyje */
export const pelnia = (time: number): boolean => Math.floor(time / DAY_MS) % 4 === 2
