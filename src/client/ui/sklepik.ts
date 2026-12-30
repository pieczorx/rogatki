import type {VehicleClass} from '../../shared/catalog/types.ts'

/** Pociąg, po który ktoś przyszedł do sklepu z panelu „Dodaj wagon”, i dział, na którym sklep ma się otworzyć. Panel sklepu zna tylko stację. */
export const sklepik: {pociag: number | null; dzial: VehicleClass | null} = {pociag: null, dzial: null}
