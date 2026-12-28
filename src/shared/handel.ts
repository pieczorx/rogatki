import type {BiomeId} from './biomy.ts'
import {GOODS, type Goods, type RegionGoods} from './catalog/types.ts'
import {clamp} from './geo.ts'

/** Z czego słynie kraina. Tylko tutejszy targ to sprzedaje. */
export const REGION_GOODS: Readonly<Record<BiomeId, RegionGoods>> = {
  laki: 'miod',
  puszcza: 'borowiki',
  bor: 'jagody',
  bagna: 'zurawina',
  wrzosowiska: 'wrzos',
  lawenda: 'lawenda',
  step: 'slonecznik',
  sawanna: 'kawa',
  pustynia: 'szklo',
  kanion: 'marmur',
  tundra: 'futra',
  tajga: 'bale',
  lodowiec: 'lod',
  dzungla: 'kakao',
  bambus: 'bambus',
  sakura: 'herbata',
  wulkan: 'obsydian',
  solnisko: 'sol',
  tropiki: 'kokosy',
  jesienny: 'dynie'
}

/**
 * Ile płacą za sztukę towaru przywiezionego z tak daleka. Na miejscu grosze, a na drugim końcu świata majątek:
 * dlatego opłaca się budować kolej dalej niż do sąsiedniej wsi.
 */
export const tradePrice = (goods: Goods, far: number): number => GOODS[goods].price * clamp(0.5 + far / 220, 0.5, 9)
