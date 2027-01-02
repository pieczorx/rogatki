import ruch from './ruch.ts'
import swiat from './swiat.ts'
import type {Sekret} from './typy.ts'

export {DZIALY_SEKRETOW, type DzialSekretow, type Sekret} from './typy.ts'

/** Easter eggi, które trafiają do dziennika. Numer zostaje na zawsze, bo stoi w zapisie gracza. */
export const SEKRETY = {...ruch, ...swiat}
export type SekretId = keyof typeof SEKRETY
export const SEKRET_IDS = Object.keys(SEKRETY) as SekretId[]
export const sekretOf = (id: SekretId): Sekret => SEKRETY[id]
export const isSekret = (id: unknown): id is SekretId => typeof id === 'string' && Object.hasOwn(SEKRETY, id)

/** Punkty za jedno odkrycie: miło, ale nikt nie zrobi na tym poziomu */
export const PUNKTY_ZA_SEKRET = 50
