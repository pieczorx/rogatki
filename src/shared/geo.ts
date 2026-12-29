export const CHUNK = 32
export const CHUNK_TILES = CHUNK * CHUNK
/** Świat ma pola od -LIMIT do LIMIT - 1 */
export const LIMIT = 8192
const SPAN = LIMIT * 2
const CHUNK_LIMIT = LIMIT / CHUNK
const CHUNK_SPAN = CHUNK_LIMIT * 2

/** 0 = północ (y maleje), dalej zgodnie z ruchem wskazówek zegara co 45° */
export type Dir = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
export const DIRS: readonly Dir[] = [0, 1, 2, 3, 4, 5, 6, 7]
/** Cztery strony, bez skosów */
export const SIDES: readonly Dir[] = [0, 2, 4, 6]
export const DX = [0, 1, 1, 1, 0, -1, -1, -1] as const
export const DY = [-1, -1, 0, 1, 1, 1, 0, -1] as const
/** To samo o długości jeden: krok po skosie jest dłuższy, a szerokość jezdni nie może */
export const UX: readonly number[] = DX.map((v, d) => (d & 1 ? v * Math.SQRT1_2 : v))
export const UY: readonly number[] = DY.map((v, d) => (d & 1 ? v * Math.SQRT1_2 : v))

export interface Point {
  x: number
  y: number
}

export const inWorld = (x: number, y: number): boolean => x >= -LIMIT && y >= -LIMIT && x < LIMIT && y < LIMIT

/** Mieści się w 28 bitach, więc działa jako klucz mapy i kolumna w bazie */
export const tileKey = (x: number, y: number): number => (x + LIMIT) * SPAN + (y + LIMIT)
/** Dodane do klucza pola znaczy tor na wiadukcie nad tym polem */
export const PIETRO_TORU = 1 << 28
/** Pole o tym kluczu, także kluczu toru na wiadukcie */
export const tileOf = (key: number): Point => ({x: ((key >> 14) & (SPAN - 1)) - LIMIT, y: (key & (SPAN - 1)) - LIMIT})

export const toChunk = (v: number): number => Math.floor(v / CHUNK)
export const chunkKey = (cx: number, cy: number): number => (cx + CHUNK_LIMIT) * CHUNK_SPAN + (cy + CHUNK_LIMIT)
export const chunkAt = (x: number, y: number): number => chunkKey(toChunk(x), toChunk(y))
export const chunkOf = (key: number): Point => ({x: Math.floor(key / CHUNK_SPAN) - CHUNK_LIMIT, y: (key % CHUNK_SPAN) - CHUNK_LIMIT})
export const inChunks = (cx: number, cy: number): boolean =>
  cx >= -CHUNK_LIMIT && cy >= -CHUNK_LIMIT && cx < CHUNK_LIMIT && cy < CHUNK_LIMIT
/** Numer pola wewnątrz jego kawałka */
export const tileIndex = (x: number, y: number): number => (y & (CHUNK - 1)) * CHUNK + (x & (CHUNK - 1))

export const opposite = (d: Dir): Dir => ((d + 4) & 7) as Dir
export const turn = (d: Dir, by: number): Dir => ((d + by) & 7) as Dir
/** Skręt od -4 do 3; dodatni to w prawo */
export const turnBetween = (from: Dir, to: Dir): number => ((to - from + 12) & 7) - 4
export const isDiagonal = (d: Dir): boolean => (d & 1) === 1
export const stepLength = (d: Dir): number => (isDiagonal(d) ? Math.SQRT2 : 1)
/** Kierunki na skos w masce */
export const SKOSY = 0b10101010

/** Kierunek do sąsiada albo null, gdy to nie sąsiad */
export function dirTo(ax: number, ay: number, bx: number, by: number): Dir | null {
  for (const d of DIRS) if (ax + DX[d] === bx && ay + DY[d] === by) return d
  return null
}

export const bit = (d: Dir): number => 1 << d
export const hasDir = (mask: number, d: Dir): boolean => (mask & (1 << d)) !== 0
export const dirsOf = (mask: number): Dir[] => DIRS.filter(d => hasDir(mask, d))
export function countDirs(mask: number): number {
  let n = 0
  for (let m = mask; m; m &= m - 1) n++
  return n
}

export const distance = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(ax - bx, ay - by)
export const clamp = (v: number, min: number, max: number): number => (v < min ? min : v > max ? max : v)
export const smooth = (from: number, to: number, v: number): number => {
  const t = clamp((v - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}
