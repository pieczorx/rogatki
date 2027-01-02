import type {BuildingType} from './catalog/buildings.ts'
import {GOODS, type Goods} from './catalog/types.ts'
import {clamp} from './geo.ts'
import {MARGIN} from './jazda.ts'
import {placOf} from './surowce.ts'

/**
 * Paliwo na stacjach benzynowych. Dystrybutor sam niczego nie produkuje: ma zbiornik i nalewa z niego tyle, ile ktoś przywiózł.
 * Opis całości jest w docs/PALIWO.md, a te same liczby biorą serwer, panele i wiki. Prąd i wodór rządzą się po staremu.
 */

/** Czy to stanowisko nalewa z własnego zbiornika */
export const maZbiornik = (type: Pick<BuildingType, 'zbiornik' | 'needs'>): boolean =>
  type.zbiornik !== undefined && !!type.needs?.includes('paliwo')

/** Tyle sztuk schodzi ze zbiornika, gdy ktoś zatankuje za tyle złotych, licząc bez prowizji */
export const sztukZa = (zl: number): number => zl / GOODS.paliwo.price
/** I odwrotnie: ile kosztuje tyle sztuk */
export const cenaPaliwa = (sztuk: number, margin = 0): number => sztuk * GOODS.paliwo.price * (1 + margin)

/** Tyle wleje się do nowego zbiornika na otwarcie: na pierwsze kółko wystarczy, a resztę trzeba dowieźć */
export const NA_START = 10
/** Gminny dystrybutor zaczyna z pełnym zbiornikiem: we wsi nikt jeszcze nie ma czym dowieźć */
export const pelnyZbiornik = (type: BuildingType): Partial<Record<Goods, number>> => (maZbiornik(type) ? {paliwo: placOf(type)} : {})
/** Tyle mieszkańcy zostawiają w zbiorniku stacji, żeby gracz nie został z pustym bakiem */
export const DLA_GRACZY = 10
/** Gmina doleje do tylu baku każdemu, nawet gdy jej zbiornik jest pusty: nikt ma nie utknąć na dobre */
export const Z_GMINY = 0.25
/** Stanowiska jednego właściciela, między którymi jest najwyżej tyle pól, mają pod ziemią wspólny zbiornik */
export const WSPOLNY_ZBIORNIK = 6

// --- Mieszkańcy ---

/** Kierowca z miasteczka bierze tyle sztuk naraz, od i do */
export const BIERZE = [2, 4] as const
/** Ile aut na minutę chce zatankować w miejscowości o tylu mieszkańcach, na wszystkich stacjach razem */
export const klientow = (mieszkancow: number): number => 0.3 + mieszkancow / 400
/** Na pustkowiu staje tylko ten, kto akurat przejeżdżał, a na morzu zawija tu co druga łódka */
export const PRZEJEZDNYCH = 0.3
export const NA_MORZU = 0.6
/** Jedno stanowisko obsłuży na minutę najwyżej tyle aut razy swoja szybkość */
export const NA_STANOWISKO = 1

/** Jak chętnie mieszkańcy tu zajeżdżają: zwykła prowizja nikogo nie dziwi, a przy najwyższej co drugi jedzie dalej */
export const chec = (margin = MARGIN): number => clamp(1 - (margin - MARGIN) * 1.5, 0.3, 1.25)
