import type {CutId} from '../../../shared/catalog/ubrania.ts'
import {BUTY} from './buty.ts'
import {DROBIAZGI} from './drobiazgi.ts'
import type {Cut} from './krawiec.ts'
import {NAKRYCIA} from './nakrycia.ts'
import {OKULARY} from './okulary.ts'

export {shoe} from './buty.ts'

/** Buty, czapki, okulary, szaliki, rękawice i plecaki. Te pliki należą do części `ubrania`. */
export const EXTRA_CUTS: Readonly<Partial<Record<CutId, Cut>>> = {...BUTY, ...NAKRYCIA, ...OKULARY, ...DROBIAZGI}
