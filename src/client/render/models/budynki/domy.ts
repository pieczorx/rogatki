import type {Shape} from '../../kit.ts'
import * as polskie from './domy-polskie.ts'
import * as swiata from './domy-swiata.ts'
import * as wielkie from './domy-wielkie.ts'

/** Domy, od drewnianych po bloki. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_DOMY: Record<string, (seed: number) => Shape> = {...polskie, ...swiata, ...wielkie}
