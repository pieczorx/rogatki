import type {Trait} from './catalog/rzeczy.ts'
import type {Point} from './geo.ts'
import {type NaPokladzie, wSwiecie} from './poklady.ts'
import type {Pose} from './zegluga.ts'

/**
 * Zajęcia na pokładzie w czasie rejsu: karmienie mew i bar. Wędkę z burty zarzuca się tą samą czynnością co z brzegu.
 * Mewa nurkuje według wspólnego zegara, więc każdy na pokładzie widzi to samo, a serwer może sprawdzić rzut bez przesyłania mewy.
 */

/** Co tyle milisekund mewa schodzi do relingu */
export const NURKUJE_MS = 2600
/** W tej części nurkowania jest najbliżej ręki */
export const PRZY_RELINGU = 0.55
/** Tyle złapanych kawałków bułki, licząc całą załogę, robi z rejsu eskortę mew */
export const ESKORTA = 10
/** Za tyle złapanych kawałków w jednym rejsie dostaje się doświadczenie */
export const NAJEDZONE = 15
export const ESKORTA_XP = 12
const [PIERWSZE, NAJWIECEJ] = [2, 9]

const chwila = (statek: number, time: number): number => time + (statek % 97) * 977
/** Numer nurkowania: w jednym rzuca się tylko raz */
export const ktoreNurkowanie = (statek: number, time: number): number => Math.floor(chwila(statek, time) / NURKUJE_MS)
/** 0-1: gdzie w swoim nurkowaniu jest teraz mewa */
export const nurkowanie = (statek: number, time: number): number => (chwila(statek, time) % NURKUJE_MS) / NURKUJE_MS
/** Połowa czasu, w którym mewa złapie rzut. Każdy trafiony rzut z rzędu robi ją wybredniejszą. */
export const okno = (seria: number): number => Math.max(0.055, 0.125 - seria * 0.007)
export const zlapie = (statek: number, time: number, seria: number): boolean =>
  Math.abs(nurkowanie(statek, time) - PRZY_RELINGU) <= okno(seria)
/** Ile mew leci za statkiem, gdy załoga nakarmiła już tyle razy */
export const stado = (razem: number): number => Math.min(NAJWIECEJ, PIERWSZE + Math.floor(razem / 2))

/** Punkt na wodzie za bliższą burtą: tam pływa spławik i tam wpada nietrafiona bułka */
export const zaBurta = (s: Pose, width: number, {u, v}: NaPokladzie, dalej = 0.55): Point =>
  wSwiecie(s, u, (v < 0 ? -1 : 1) * (width / 2 + dalej))

/** Wynik rzutu dla tego, kto rzucał */
export interface Mewa {
  trafiona: boolean
  /** Trafione z rzędu */
  seria: number
  zlapane: number
  /** Cała załoga w tym rejsie */
  razem: number
}

interface ZBaru {
  name: string
  price: number
  buff: {trait: Trait; k: number; s: number}
  joke: string
}
export const BAR = {
  herbata: {name: 'Herbata z sokiem', price: 8, buff: {trait: 'bieg', k: 1.2, s: 180}, joke: 'Kołysze się sama, więc nie trzeba mieszać.'},
  gofr: {
    name: 'Gofr z bitą śmietaną',
    price: 14,
    buff: {trait: 'branie', k: 0.65, s: 240},
    joke: 'Okruchy lecą za burtę, a ryby za okruchami.'
  }
} as const satisfies Record<string, ZBaru>
export type ZBaruId = keyof typeof BAR
export const BAR_IDS = Object.keys(BAR) as ZBaruId[]
