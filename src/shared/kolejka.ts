import type {StopType} from './catalog/przystanki.ts'
import {rampaOf} from './surowce.ts'

/**
 * Kolejka na przystanku. Peron mówi tylko, ilu się zmieści, a ilu naprawdę stoi, zależy od ludzi:
 * wieś z pięćdziesięcioma mieszkańcami nie wystawi czterystu pasażerów, choćby dostała dworzec główny.
 */

/** Tylu naraz czeka z każdych stu, którzy tu mieszkają albo pracują. Reszta śpi, gotuje i szuka kapci. */
const STOI_NARAZ = 0.7
/** Goście kurortów i targów oraz turyści spod cudów: tylu, ilu przyjeżdża przez tyle minut */
const GOSCIE_MIN = 3
const TURYSCI_MIN = 8

export interface Skad {
  people: number
  workers: number
  /** Goście na minutę: kurorty, targi, pomniki */
  visitors: number
}

/** Sam towar: nikt tu nie czeka, nie wsiada i nie wysiada */
export const tylkoTowar = (kind: StopType): boolean => rampaOf(kind)?.tylko === true

/**
 * Ilu ludzi może stać tu naraz, zanim skończą się chętni. `udzial` to część okolicy, która nie woli innej linii pod tym
 * samym domem, a `cud` to turyści na minutę. Przesiadający się i goście ze zleceń są ponad to.
 */
export const chetnych = (kind: StopType, {people, workers, visitors}: Skad, cud: number, udzial = 1): number =>
  tylkoTowar(kind)
    ? 0
    : Math.ceil((people + workers) * STOI_NARAZ * udzial * (1 + (kind.perk?.przyciaga ?? 0)) + visitors * GOSCIE_MIN + cud * TURYSCI_MIN)

/** Tylu maruderów zostaje na peronie zawsze, a nadwyżka ponad to rozchodzi się do domów: co tyle sekund połowa */
export const MARUDERZY = 6
export const ROZCHODZA_S = 90
