import type {ClientChunk} from '../world.ts'
import type {Built} from './ground.ts'

/** Granice kupionych działek w kolorze właściciela i tabliczki: czyje to i czy na sprzedaż */
export const landLayer = (_c: ClientChunk): Built => ({geometry: null})
