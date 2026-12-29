import type {BuildingType} from './catalog/buildings.ts'
import {isBoutique, SHELVES} from './catalog/rzeczy.ts'
import {carsAt, isSalon} from './jazda.ts'
import type {PlaceInfo} from './protocol.ts'
import {isYard} from './zegluga.ts'

/** Sklepy, których szuka każdy. Kolejność jest kolejnością na liście. */
export const RODZAJE_SKLEPOW = ['kram', 'ubrania', 'telefon', 'komis', 'salon', 'stocznia'] as const
export type RodzajSklepu = (typeof RODZAJE_SKLEPOW)[number]

/** Stare auta stoją u Mietka i na giełdzie, a w salonie nowe */
const KOMISY = new Set(['komis', 'komis-mietka', 'gielda'])

const JEST: Record<RodzajSklepu, (b: BuildingType) => boolean> = {
  kram: b => b.id === 'kram',
  telefon: b => SHELVES[b.id]?.includes('telefon') ?? false,
  // W kramie też wisi głównie odzież, ale chodzi się tam po wszystko inne
  ubrania: b => b.id !== 'kram' && isBoutique(b.id),
  komis: b => KOMISY.has(b.id),
  salon: b => isSalon(b) && carsAt(b.id).length > 0 && !KOMISY.has(b.id),
  stocznia: b => isYard(b.id)
}

const znane = new Map<string, readonly RodzajSklepu[]>()
/** Galeria ma i telefony, i ubrania, więc rodzajów bywa kilka; pierwszy z nich widać na mapie */
export function rodzajeSklepu(b: BuildingType): readonly RodzajSklepu[] {
  let r = znane.get(b.id)
  if (!r) znane.set(b.id, (r = RODZAJE_SKLEPOW.filter(co => JEST[co](b))))
  return r
}

/** Najwyżej tyle znanych sklepów jednego rodzaju trafia na mapę */
export const NA_MAPIE = 12

export interface SklepyObok {
  co: RodzajSklepu
  /** Te, które gracz już widział, od najbliższego */
  znane: PlaceInfo[]
  /** Bliżej jest jeszcze jeden, nieodkryty. Ludzie mówią tylko, w którą to stronę, jako numer z `windOf`. */
  wiatr?: number
}
