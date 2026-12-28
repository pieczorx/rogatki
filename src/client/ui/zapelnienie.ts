import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Fill} from '../../shared/zapelnienie.ts'

/** Ludzik i skrzynia w polu 16×18: te same kształty rysuje Vue i tabliczka nad pociągiem */
export const OSOBA = 'M8 .8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM.8 17.400c0-5 3-7.400 7.200-7.400s7.200 2.400 7.200 7.400z'
export const SKRZYNIA = 'M.8 2.500h14.400v4.300H.8zM2 8.400h12v8.800H2z'

/** Stopień widać po liczbie wypełnionych ludzików, więc kolor jest tylko dodatkiem */
export const STOPNIE: Record<Fill, {ile: 0 | 1 | 2 | 3; barwa: string; slowo: string}> = {
  pusto: {ile: 0, barwa: '#a9b8d2', slowo: tr('pusto', undefined, 'pociąg')},
  luzno: {ile: 1, barwa: '#6fd394', slowo: tr('luźno', undefined, 'pociąg')},
  duzo: {ile: 2, barwa: '#ffc83d', slowo: tr('dużo', undefined, 'pociąg')},
  pelno: {ile: 3, barwa: '#ff7a5c', slowo: tr('pełno', undefined, 'pociąg')}
}
