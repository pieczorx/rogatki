import type {Shape} from '../../kit.ts'
import * as handel from './uslugi/handel.ts'
import * as jedzenie from './uslugi/jedzenie.ts'
import * as noclegi from './uslugi/noclegi.ts'
import * as rozrywka from './uslugi/rozrywka.ts'
import * as technika from './uslugi/technika.ts'

export const MODELE_USLUGI: Record<string, (seed: number) => Shape> = {...jedzenie, ...handel, ...rozrywka, ...noclegi, ...technika}
