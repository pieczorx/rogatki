import {REFUND} from './balance.ts'
import {type BuildingType, buildingType, wartoscOf} from './catalog/buildings.ts'
import {wartoscMaterialow} from './catalog/budynki/materialy.ts'
import type {Goods} from './catalog/types.ts'
import {type Budowa, czasRoboty, type Dostawa} from './surowce.ts'

/**
 * Budynki w budowie: czym taki budynek jest, zanim go skończą, i ile kosztuje postawienie go albo przebudowanie.
 * Zasady w docs/SUROWCE.md. Każdy, kto pyta, co budynek daje, pyta o `czynny(b)`, a nie o `buildingType(b.type)`.
 */

/** Budynek na tyle, na ile trzeba wiedzieć, czy już działa */
export interface Stoi {
  type: string
  budowa?: Budowa
}

/** Czy ktoś tu mieszka albo pracuje. Przebudowa niczego nie zamyka: stary budynek działa do końca. */
export const gotowy = (b: Stoi): boolean => b.budowa === undefined || b.budowa.z !== undefined

const place = new Map<string, BuildingType>()

/** Sam plac: te same pola co budynek, który na nim stanie, i nic poza tym */
function placPod(type: BuildingType): BuildingType {
  let plac = place.get(type.id)
  if (!plac) {
    const {id, name, size, plan, level, joke, onWater, naMorzu, deck} = type
    const ksztalt = {...(plan && {plan}), ...(onWater && {onWater}), ...(naMorzu && {naMorzu}), ...(deck && {deck})}
    plac = {id: `plac:${id}`, name, group: 'dom', size, price: 0, level, joke, ...ksztalt}
    place.set(id, plac)
  }
  return plac
}

/**
 * Jako co budynek teraz działa: plac budowy jako nic, a przebudowywany jako to, co stało tu przedtem. Kształt i miejsce bierze
 * się dalej z `buildingType(b.type)`, bo te są te same przez całą budowę.
 */
export const czynny = (b: Stoi): BuildingType =>
  b.budowa === undefined ? buildingType(b.type) : b.budowa.z === undefined ? placPod(buildingType(b.type)) : buildingType(b.budowa.z)

/** Czego trzeba, żeby to postawić. Przy przebudowie tylko tego, czego nie ma w ścianach starego budynku. */
export function materialyNa(to: BuildingType, from?: BuildingType): [Goods, number][] {
  const out: [Goods, number][] = []
  for (const [goods, need] of Object.entries(to.materials ?? {}) as [Goods, number][]) {
    const n = need - (from?.materials?.[goods] ?? 0)
    if (n > 0) out.push([goods, n])
  }
  return out
}

/** Dopłata do przebudowy: różnica wartości bez materiałów, które i tak trzeba przywieźć */
export const cenaPrzebudowy = (from: BuildingType, to: BuildingType): number =>
  Math.max(
    0,
    wartoscOf(to) - wartoscOf(from) - (to.wartosc === undefined ? 0 : wartoscMaterialow(Object.fromEntries(materialyNa(to, from))))
  )

/** Ile wróci za zburzenie: za gotowy budynek połowa wartości, a za przerwaną budowę wszystko; materiały wracają osobno */
export function zwrotZa(b: Stoi): number {
  const type = buildingType(b.type)
  if (b.budowa?.z !== undefined) return cenaPrzebudowy(buildingType(b.budowa.z), type)
  return b.budowa ? (type.price ?? 0) : wartoscOf(type) * REFUND
}

/** Po rozładunku trzeba jeszcze wnieść to na górę */
const WNOSZENIE_MS = 4000

/** Ile trwa cała budowa: robota, a gdy materiały jadą z daleka, to czekanie na nie */
export const czasBudowy = (cena: number, dostawy: readonly number[]): number =>
  Math.max(czasRoboty(cena), ...dostawy.filter(ms => ms > 0).map(ms => ms + WNOSZENIE_MS))

/** Towar wzięty z ręki nie jedzie żadną ciężarówką */
export const jedzie = (d: Pick<Dostawa, 'skad'>): boolean => !('podreczny' in d.skad)
