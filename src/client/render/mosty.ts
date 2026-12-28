import type {ClientChunk} from '../world.ts'
import type {Built} from './ground.ts'

/** Mosty, które zaczynają się w tym kawałku: cała przeprawa jest jedną bryłą */
export const bridgesLayer = (_c: ClientChunk): Built => ({geometry: null})
