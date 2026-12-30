import type {Vehicle} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'

/** Strony świata, pod którymi autobusy leżą na półce sklepu */
export const STRONY: readonly (readonly [string, string])[] = [
  ['polska', tr('Polska')],
  ['europa', tr('Europa')],
  ['ameryka', tr('Obie Ameryki')],
  ['reszta', tr('Azja i Afryka')],
  ['australia', tr('Australia')],
  ['tutejsze', tr('Wynalazki')]
]
const AMERYKA = new Set(['US', 'MX', 'CU', 'BR', 'CL'])
const RESZTA = new Set(['CN', 'HK', 'IN', 'JP', 'PH', 'PK', 'KE'])

export function stronaSwiata(v: Pick<Vehicle, 'country' | 'model'>): string {
  if (!v.model) return 'tutejsze'
  const kraj = v.country ?? 'PL'
  return kraj === 'PL' ? 'polska' : kraj === 'AU' ? 'australia' : AMERYKA.has(kraj) ? 'ameryka' : RESZTA.has(kraj) ? 'reszta' : 'europa'
}
