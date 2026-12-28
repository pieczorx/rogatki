import {USLUGI} from '../../../../shared/catalog/budynki/uslugi.ts'
import type {Shape} from '../../kit.ts'
import * as handel from './uslugi/handel.ts'
import * as jedzenie from './uslugi/jedzenie.ts'
import {przytnij} from './uslugi/klocki.ts'
import * as noclegi from './uslugi/noclegi.ts'
import * as rozrywka from './uslugi/rozrywka.ts'
import * as technika from './uslugi/technika.ts'

const MODELE: Record<string, (seed: number) => Shape> = {...jedzenie, ...handel, ...rozrywka, ...noclegi, ...technika}

export const MODELE_USLUGI: Record<string, (seed: number) => Shape> = Object.fromEntries(
  USLUGI.map(b => [b.id, (seed: number) => przytnij(MODELE[b.id]!(seed), b.size)])
)
