import type {Stat} from '../goals.ts'

/** Kamienie milowe: milion, dwa, pięć, dziesięć i tak dalej, bez ostatniego */

interface Kamien {
  nazwa: string
  /** Pierwszy próg */
  od: number
  /** Licznik w złotych */
  zl?: true
}

export const KAMIENIE: Partial<Record<Stat, Kamien>> = {
  pasazerowie: {nazwa: 'Pasażerowie', od: 1000},
  zarobek: {nazwa: 'Zarobek z przewozów', od: 100_000, zl: true},
  towary: {nazwa: 'Towary', od: 1000},
  czynsz: {nazwa: 'Czynsz', od: 100_000, zl: true},
  tory: {nazwa: 'Pola toru', od: 1000},
  trakcja: {nazwa: 'Pola trakcji', od: 1000},
  drogi: {nazwa: 'Pola dróg', od: 1000},
  stacje: {nazwa: 'Przystanki', od: 20},
  budynki: {nazwa: 'Budynki', od: 50},
  turysci: {nazwa: 'Turyści pod cudami', od: 500},
  odkryte: {nazwa: 'Kawałki mapy', od: 200},
  znaleziska: {nazwa: 'Znaleziska', od: 100},
  ryby: {nazwa: 'Ryby', od: 20},
  handel: {nazwa: 'Towary z innych krain', od: 50},
  misje: {nazwa: 'Misje', od: 20},
  zlecenia: {nazwa: 'Zlecenia', od: 10},
  uratowani: {nazwa: 'Uratowani kierowcy', od: 10},
  golebie: {nazwa: 'Przekonane gołębie', od: 20}
}
export const KAMIENIE_STAT = Object.keys(KAMIENIE) as Stat[]

const KROKI = [1, 2, 5]
/** Próg o tym numerze: 1, 2, 5, 10, 20, 50… razy pierwszy */
export const prog = (stat: Stat, nr: number): number => (KAMIENIE[stat]?.od ?? 1) * KROKI[nr % 3]! * 10 ** Math.floor(nr / 3)

/** Ile progów ma za sobą ktoś z takim licznikiem */
export function ktoryProg(stat: Stat, jest: number): number {
  let nr = 0
  while (prog(stat, nr) <= jest) nr++
  return nr
}
