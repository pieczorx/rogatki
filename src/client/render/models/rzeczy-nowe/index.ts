import type {Shape} from '../../kit.ts'
import {JEDZENIE} from './jedzenie.ts'
import {PAMIATKI} from './pamiatki.ts'
import {SPRZET} from './sprzet.ts'
import {ZABAWKI} from './zabawki.ts'

/** Obrazki rzeczy z `catalog/rzeczy-nowe.ts` */
export const NOWE_RZECZY_3D: Record<string, () => Shape> = {...JEDZENIE, ...SPRZET, ...ZABAWKI, ...PAMIATKI}
