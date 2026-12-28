import {DORECZENIA} from './doreczenia.ts'
import {LUDZIE} from './ludzie.ts'
import type {Rodzaj} from './rodzaj.ts'
import {RUCH} from './ruch.ts'
import {TROPY} from './tropy.ts'

/** Wszystkie rodzaje misji. Nowa misja to jeden wpis w pliku swojej rodziny. */
export const RODZAJE: Readonly<Record<string, Rodzaj>> = {...DORECZENIA, ...TROPY, ...RUCH, ...LUDZIE}
export const RODZAJ_IDS = Object.keys(RODZAJE)
export const PEWNE = RODZAJ_IDS.filter(id => RODZAJE[id]!.pewna)
