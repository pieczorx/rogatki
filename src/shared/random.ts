/** Dobrze wymieszany skrót trzech liczb całkowitych, 0..2^32-1. Ten sam wynik na serwerze i w przeglądarce. */
export function hash(a: number, b: number, c = 0): number {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ Math.imul(c | 0, 0xc2b2ae3d)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return (h ^ (h >>> 15)) >>> 0
}

/** 0..1 dla pary liczb i soli */
export const chance = (a: number, b: number, c = 0): number => hash(a, b, c) / 0x100000000

export type Random = () => number

/** Powtarzalny ciąg liczb 0..1 (mulberry32) */
export function sequence(seed: number): Random {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
  }
}

export const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!

export type Noise = (x: number, y: number) => number

const GX = [1, -1, 1, -1, Math.SQRT2, -Math.SQRT2, 0, 0]
const GY = [1, 1, -1, -1, 0, 0, Math.SQRT2, -Math.SQRT2]

/** Szum Perlina 2D, w przybliżeniu -1..1 */
export function noise2(seed: number): Noise {
  const perm = new Uint8Array(512)
  const random = sequence(seed)
  for (let i = 0; i < 256; i++) perm[i] = i
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const swap = perm[i]!
    perm[i] = perm[j]!
    perm[j] = swap
  }
  perm.copyWithin(256, 0, 256)
  const grad = (h: number, x: number, y: number): number => GX[h & 7]! * x + GY[h & 7]! * y
  return (x, y) => {
    const fx = Math.floor(x)
    const fy = Math.floor(y)
    const X = fx & 255
    const Y = fy & 255
    const dx = x - fx
    const dy = y - fy
    const u = dx * dx * dx * (dx * (dx * 6 - 15) + 10)
    const v = dy * dy * dy * (dy * (dy * 6 - 15) + 10)
    const a = perm[X]! + Y
    const b = perm[X + 1]! + Y
    const n00 = grad(perm[a]!, dx, dy)
    const n10 = grad(perm[b]!, dx - 1, dy)
    const n01 = grad(perm[a + 1]!, dx, dy - 1)
    const n11 = grad(perm[b + 1]!, dx - 1, dy - 1)
    const top = n00 + u * (n10 - n00)
    return top + v * (n01 + u * (n11 - n01) - top)
  }
}

/** Kilka oktaw szumu, wynik dalej w przybliżeniu -1..1 */
export function fbm(noise: Noise, octaves: number): Noise {
  return (x, y) => {
    let sum = 0
    let amp = 1
    let total = 0
    let fx = x
    let fy = y
    for (let i = 0; i < octaves; i++) {
      sum += noise(fx, fy) * amp
      total += amp
      amp *= 0.5
      // Przesunięcie, żeby zera oktaw nie wypadały w tych samych punktach
      fx = fx * 2 + 17.3
      fy = fy * 2 - 9.1
    }
    return sum / total
  }
}
