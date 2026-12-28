import type {CutId} from '../../../shared/catalog/ubrania.ts'
import type {Cut} from './krawiec.ts'
import {WHOLES} from './kroje-calosc.ts'
import {BOTTOMS} from './kroje-nogi.ts'
import {TOPS} from './kroje-tors.ts'
import {OUTER} from './kroje-wierzch.ts'

/** Tors, nogi, całość i wierzch */
export const CLOTHES_CUTS: Readonly<Partial<Record<CutId, Cut>>> = {...TOPS, ...BOTTOMS, ...WHOLES, ...OUTER}
