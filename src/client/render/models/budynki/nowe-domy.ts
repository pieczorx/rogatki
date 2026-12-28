import {NOWE_DOMY} from '../../../../shared/catalog/budynki/nowe-domy.ts'
import type {Shape} from '../../kit.ts'
import * as chaty from './nowe-domy/chaty.ts'
import * as domki from './nowe-domy/domki.ts'
import * as kamienice from './nowe-domy/kamienice.ts'
import * as wieze from './nowe-domy/wieze.ts'
import * as wille from './nowe-domy/wille.ts'
import {przytnij} from './uslugi/klocki.ts'

const MODELE: Record<string, (seed: number) => Shape> = {...chaty, ...domki, ...kamienice, ...wille, ...wieze}

export const MODELE_NOWE_DOMY: Record<string, (seed: number) => Shape> = Object.fromEntries(
  NOWE_DOMY.map(b => [b.id, (seed: number) => przytnij(MODELE[b.id]!(seed), b.size)])
)
