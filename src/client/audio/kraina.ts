/** Co słychać w krainie zamiast swojskich ptaków, kaczek i świerszczy. Same rachunki bez WebAudio, żeby dało się je sprawdzić testem. */
import type {BiomeId} from '../../shared/biomy.ts'

type Bed = 'jungle' | 'desert' | 'swamp' | 'volcano' | 'coast' | 'wind'

/** Krainy, których tu nie ma, brzmią jak łąki i lasy na starcie */
const LANDS: Partial<Record<BiomeId, Partial<Record<Bed, number>>>> = {
  dzungla: {jungle: 1},
  bambus: {jungle: 0.4},
  pustynia: {desert: 1},
  solnisko: {desert: 0.8},
  kanion: {desert: 0.7},
  sawanna: {desert: 0.4},
  bagna: {swamp: 1},
  wulkan: {volcano: 1},
  tropiki: {coast: 1, jungle: 0.3},
  lodowiec: {wind: 0.6},
  tundra: {wind: 0.5},
  step: {wind: 0.4}
}

export type LandSounds = Record<Bed, number> & {
  /** 0..1: ile zostaje głosów łąki i lasu */
  homely: number
}

/**
 * `shares` to część widocznych pól w każdej krainie, razem najwyżej 1.
 * `shore` 0..1: ile widać wody, bo mewy i fale są tylko nad brzegiem.
 */
export function landSounds(shares: ReadonlyMap<BiomeId, number>, shore: number): LandSounds {
  const out: LandSounds = {jungle: 0, desert: 0, swamp: 0, volcano: 0, coast: 0, wind: 0, homely: 1}
  for (const [land, share] of shares) {
    const own = LANDS[land]
    if (!own) continue
    for (const [bed, volume] of Object.entries(own) as [Bed, number][]) out[bed] += share * volume * (bed === 'coast' ? shore : 1)
    out.homely -= share * Math.max(...Object.values(own))
  }
  out.homely = Math.max(0, out.homely)
  return out
}
