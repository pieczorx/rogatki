import type {EfektId} from '../swiatlo.ts'
import {LAMPKI} from './ozdoby/lampki.ts'
import {LATARNIE} from './ozdoby/latarnie.ts'
import {NAPISY} from './ozdoby/napisy.ts'
import {NEONY} from './ozdoby/neony.ts'
import {NA_ZYWIOLY} from './ozdoby/ochrona.ts'
import {OGIEN} from './ozdoby/ogien.ts'
import {OGROD} from './ozdoby/ogrod.ts'
import {POMNIKI} from './ozdoby/pomniki.ts'
import {SWIETA} from './ozdoby/swieta.ts'
import {ULICA} from './ozdoby/ulica.ts'
import {TABLICE} from './tablice.ts'

/**
 * Drobne rzeczy stawiane w świecie: latarnie, świece, lampki, ławki, tabliczki, banery. Nie zajmują pola, więc kilka
 * mieści się na jednym, a chodzi się między nimi.
 */
export type OzdobaGroup = 'latarnie' | 'lampki' | 'ogien' | 'neony' | 'ulica' | 'ogrod' | 'swieta' | 'pomniki' | 'ochrona' | 'tablice'

export interface OzdobaType {
  id: string
  name: string
  group: OzdobaGroup
  price: number
  level?: number
  /** Światło w nocy; `r` to zasięg w polach, `cone` pół kąta reflektora, a `effect` to, jak świeci fabrycznie */
  light?: {color: string; r: number; power: number; cone?: number; effect?: EfektId}
  /** Kolor (światła albo rzeczy) wybiera się przy stawianiu i zmienia potem za darmo */
  tint?: boolean
  /** Kolor na start, gdy to nie lampa; bez tego biały */
  color?: string
  /** Najdłuższy napis, który się zmieści */
  text?: number
  /** Miejsce na własną grafikę: szerokość do wysokości */
  image?: number
  /** Promień, w którym nie da się postawić drugiej rzeczy i przez który się nie przechodzi, w polach */
  solid?: number
  /** Przechodzi się pod tym albo przez to */
  gap?: true
  /** Połowa długości wzdłuż frontu, gdy rzecz jest długa jak ławka albo płot: `solid` to wtedy połowa jej grubości */
  wide?: number
  /** Stawia się ją całym ciągiem: od początku do końca, także wzdłuż toru i drogi */
  ciag?: true
  /** Brama nad torem albo nad wąską ulicą: stoi tam, gdzie zwykłej rzeczy nie wolno, ale tylko w poprzek */
  nad?: 'tor' | 'droga'
  /** Wisi na ścianie własnego budynku albo stoi na jego dachu, zamiast na ziemi */
  mount?: 'sciana' | 'dach'
  /** Na jakiej wysokości wisi na ścianie; bez tego nad drzwiami */
  up?: number
  joke: string
}

export const OZDOBA_LIST: readonly OzdobaType[] = [
  ...LATARNIE,
  ...LAMPKI,
  ...OGIEN,
  ...NEONY,
  ...ULICA,
  ...OGROD,
  ...SWIETA,
  ...POMNIKI,
  ...NA_ZYWIOLY,
  ...NAPISY,
  ...TABLICE
]
export const OZDOBY: ReadonlyMap<string, OzdobaType> = new Map(OZDOBA_LIST.map(o => [o.id, o]))
export function ozdobaType(id: string): OzdobaType {
  const type = OZDOBY.get(id)
  if (!type) throw new Error(`Nieznana ozdoba: ${id}`)
  return type
}

/** Kolor, który rzecz ma od nowości */
export const colorOf = (type: OzdobaType): string => type.color ?? type.light?.color ?? '#ffffff'
