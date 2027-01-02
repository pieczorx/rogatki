import {type Kwoty, razem, zsumuj} from '../../shared/finanse.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Kategoria, Minuta} from '../../shared/surowce.ts'

/** Słowa i rachunki panelu ze statystykami pieniędzy. Wszystko liczy się z księgi, którą przysyła serwer. */

type Strona = 'plus' | 'minus'

/** Ta sama kategoria co innego znaczy przy wpływie, a co innego przy wydatku */
const NAZWY: Record<Kategoria, {ikona: string; plus: string; minus: string}> = {
  bilety: {ikona: 'ludzie', plus: tr('Bilety'), minus: tr('Bilety na przejazd')},
  towary: {ikona: 'towary', plus: tr('Towary'), minus: tr('Towar na handel')},
  czynsz: {ikona: 'dom', plus: tr('Czynsz'), minus: tr('Czynsz')},
  sklepy: {ikona: 'sklep', plus: tr('Twoje sklepy'), minus: tr('Twoje sklepy')},
  oplaty: {ikona: 'tory', plus: tr('Opłaty od innych'), minus: tr('Jazda po cudzych torach')},
  myto: {ikona: 'bilet', plus: tr('Twoje bramki na autostradzie'), minus: tr('Bramki na autostradzie')},
  misje: {ikona: 'gwiazda', plus: tr('Misje i nagrody'), minus: tr('Misje i nagrody')},
  budowa: {ikona: 'miasto', plus: tr('Zwrot za budynki'), minus: tr('Budynki')},
  pojazdy: {ikona: 'pociag', plus: tr('Sprzedane pojazdy'), minus: tr('Pojazdy i paliwo')},
  tory: {ikona: 'stacja', plus: tr('Zwrot za rozbiórkę'), minus: tr('Tory, drogi i przystanki')},
  ziemia: {ikona: 'granica', plus: tr('Sprzedana ziemia'), minus: tr('Ziemia')},
  dostawy: {ikona: 'laweta', plus: tr('Zwrot za dostawy'), minus: tr('Dostawy towaru')},
  tragarze: {ikona: 'tragarz', plus: tr('Tragarze'), minus: tr('Tragarze')},
  zakupy: {ikona: 'kosz', plus: tr('Zwrot za zakupy'), minus: tr('Zakupy dla siebie')},
  kary: {ikona: 'krzyk', plus: tr('Odszkodowania'), minus: tr('Mandaty i naprawy')},
  inne: {ikona: 'ryba', plus: tr('Ryby, skarby i drobiazgi'), minus: tr('Drobiazgi')}
}
export const nazwaKategorii = (co: Kategoria, strona: Strona): string => NAZWY[co]?.[strona] ?? co
export const ikonaKategorii = (co: Kategoria): string => NAZWY[co]?.ikona ?? 'cel'

export interface Slupek {
  co: Kategoria
  ile: number
  /** Część największego, 0-1 */
  czesc: number
}
/** Od największej kwoty. Długość liczy się od największej pozycji po tej samej stronie. */
export function slupki(kwoty: Kwoty): Slupek[] {
  const lista = (Object.entries(kwoty) as [Kategoria, number][]).filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1])
  const maks = lista[0]?.[1] ?? 1
  return lista.map(([co, ile]) => ({co, ile, czesc: ile / maks}))
}

export interface Kosz {
  /** Numery pierwszej i ostatniej minuty */
  od: number
  do: number
  plus: number
  minus: number
  /** Na czym najwięcej wpadło i na co najwięcej wyszło */
  naj: Record<Strona, Kategoria | null>
}

/**
 * Minuty zebrane po `po` w jeden słupek, licząc od teraz wstecz, żeby najnowszy był zawsze pełnej szerokości.
 * Są to minuty gry: nocy, w której nikogo nie było, na wykresie nie ma.
 */
export function kosze(minuty: readonly Minuta[], po: number): Kosz[] {
  const out: Kosz[] = []
  for (let koniec = minuty.length; koniec > 0; koniec -= po) {
    const czesc = minuty.slice(Math.max(0, koniec - po), koniec)
    const [plus, minus] = [zsumuj(czesc, 'plus'), zsumuj(czesc, 'minus')]
    out.unshift({
      od: czesc[0]!.t,
      do: czesc.at(-1)!.t,
      plus: razem(plus),
      minus: razem(minus),
      naj: {plus: slupki(plus)[0]?.co ?? null, minus: slupki(minus)[0]?.co ?? null}
    })
  }
  return out
}

/** Okrągła liczba nie mniejsza od `n`, do podpisania skali */
export function okragla(n: number): number {
  if (n <= 10) return 10
  const rzad = 10 ** Math.floor(Math.log10(n))
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(k => k * rzad).find(k => k >= n)!
}
