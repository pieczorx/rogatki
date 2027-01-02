import {GOODS, type Goods, type Vehicle} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {SZYBCIEJ} from '../../shared/wagony.ts'
import {towarMalymi} from './budynki.ts'
import {nazwaTowaru} from './surowce.ts'

/** Półka w sklepie: towar, pod który zrobiono wagon, albo jedna z dwóch wspólnych */
export interface Grupa {
  id: string
  nazwa: string
  towar?: Goods
}
export const OSOBOWE = 'osobowe'
export const MIESZANE = 'mieszane'

export const grupaWagonu = (v: Vehicle): string => (v.class === 'wagon' ? OSOBOWE : (v.wozi ?? MIESZANE))

const polka = (g: Goods): Grupa => ({id: g, nazwa: nazwaTowaru(g), towar: g})

/** Półki z tymi wagonami: najpierw towary, o które tu chodzi, dalej wagony na wszystko, a reszta towarów na końcu */
export function grupyWagonow(wagony: readonly Vehicle[], najpierw: readonly Goods[] = []): Grupa[] {
  const sa = new Set(wagony.map(grupaWagonu))
  const towary = [...new Set([...najpierw, ...(Object.keys(GOODS) as Goods[])])].filter(g => sa.has(g))
  const wspolne = [
    {id: OSOBOWE, nazwa: tr('Osobowe', undefined, 'wagony')},
    {id: MIESZANE, nazwa: tr('Mieszane', undefined, 'wagony')}
  ].filter(g => sa.has(g.id))
  return [...towary.filter(g => najpierw.includes(g)).map(polka), ...wspolne, ...towary.filter(g => !najpierw.includes(g)).map(polka)]
}

/** Czym ten wagon różni się od drugiego rodzaju; null, gdy to nie wagon na towar */
export function oWagonie({wozi, przegrody}: Vehicle): {co: string; opis: string} | null {
  if (wozi)
    return {
      co: tr('Tylko: {towar}', {towar: towarMalymi(wozi)}),
      opis: tr('Ładuje się i wyładowuje {n} razy szybciej niż wagon mieszany.', {n: SZYBCIEJ})
    }
  return przegrody
    ? {
        co: tr('{n} {n|przegroda|przegrody|przegród}', {n: przegrody}),
        opis: tr('W każdej jedzie jeden towar, więc zmieści {n} {n|rodzaj|rodzaje|rodzajów} naraz.', {n: przegrody})
      }
    : null
}
