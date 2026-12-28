/** Kości postaci. Rodzic ma zawsze mniejszy numer, więc szkielet liczy się jednym przejściem po tablicy. */
export const B = {
  ROOT: 0,
  CHEST: 1,
  HEAD: 2,
  EAR_L: 3,
  EAR_R: 4,
  ARM_L: 5,
  HAND_L: 6,
  ARM_R: 7,
  HAND_R: 8,
  LEG_L: 9,
  FOOT_L: 10,
  LEG_R: 11,
  FOOT_R: 12,
  TAIL1: 13,
  TAIL2: 14,
  TAIL3: 15,
  HAT: 16,
  /** Ruchoma część czapki: śmigło, ramię semafora, pompon */
  SPIN: 17,
  SPIN2: 18,
  CAPE1: 19,
  CAPE2: 20,
  EYES: 21,
  PUPILS: 22,
  /** Łuki zamkniętych oczu: normalnie ukryte */
  LIDS: 23,
  BROW_L: 24,
  BROW_R: 25,
  MOUTH: 26,
  /** Otwarta paszcza: normalnie ukryta */
  GAPE: 27,
  /** Tył spódnicy: na siedząco kładzie się pod udami */
  HEM: 28,
  /** Cztery palce naraz: zaciskają się na drążku. Kciuk zostaje na dłoni. */
  FINGERS_L: 29,
  FINGERS_R: 30
} as const

export const BONES = 31

export const PARENT: readonly number[] = [
  -1, // ROOT
  B.ROOT,
  B.CHEST,
  B.HEAD,
  B.HEAD,
  B.CHEST,
  B.ARM_L,
  B.CHEST,
  B.ARM_R,
  B.ROOT,
  B.LEG_L,
  B.ROOT,
  B.LEG_R,
  B.ROOT,
  B.TAIL1,
  B.TAIL2,
  B.HEAD,
  B.HAT,
  B.HAT,
  B.CHEST,
  B.CAPE1,
  B.HEAD,
  B.EYES,
  B.HEAD,
  B.HEAD,
  B.HEAD,
  B.HEAD,
  B.HEAD,
  B.ROOT,
  B.HAND_L,
  B.HAND_R
]

/** U człowieka kości ogona trzymają kucyk albo warkocz, więc wiszą na głowie */
export const HUMAN_PARENT: readonly number[] = PARENT.map((p, i) => (i === B.TAIL1 ? B.HEAD : p))

/** Lewa kość na prawą i odwrotnie */
export const MIRROR: readonly number[] = Array.from({length: BONES}, (_, i) => {
  const pairs: readonly (readonly [number, number])[] = [
    [B.EAR_L, B.EAR_R],
    [B.ARM_L, B.ARM_R],
    [B.HAND_L, B.HAND_R],
    [B.FINGERS_L, B.FINGERS_R],
    [B.LEG_L, B.LEG_R],
    [B.FOOT_L, B.FOOT_R],
    [B.BROW_L, B.BROW_R]
  ]
  for (const [a, b] of pairs) {
    if (i === a) return b
    if (i === b) return a
  }
  return i
})
