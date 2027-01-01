import en from '../shared/i18n/en/index.ts'
import type {LangId} from '../shared/i18n/jezyki.ts'
import type {Dict} from '../shared/i18n/tlumacz.ts'
import {najwieksze, WERSJE} from '../shared/nowosci/index.ts'
import type {Zajawka} from '../shared/protocol.ts'

const TYTULOW = 3

export function zajawka(slownik: Dict, w = WERSJE[0]!): Zajawka {
  // O bilecie gra mówi dopiero od pewnego poziomu, a ta plansza nie wie, kto na nią patrzy
  const nowosci = w.nowosci.filter(n => !n.oBilecie)
  return {wersja: w.id, tytuly: najwieksze({nowosci}, TYTULOW).map(n => slownik[n.tytul] ?? n.tytul)}
}

/**
 * Co stara karta przeczyta o nowej wersji, zanim ją pobierze. Tłumaczy to serwer, bo w słowniku tamtej karty jeszcze
 * tego nie ma, a wątek sieci dostaje gotowe zdania zamiast całego słownika.
 */
export const ZAJAWKI: Readonly<Record<LangId, Zajawka>> = {pl: zajawka({}), en: zajawka(en)}
