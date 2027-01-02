import type {BuildingType} from './catalog/buildings.ts'

/** Obrót budynku co 90°, zgodnie ze wskazówkami zegara; 0 = front na południe. Od 4 w górę stoi na skos, zasady w naSkosie.ts. */
export type Turn = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

export interface Cell {
  x: number
  y: number
  /** False = da się przejść i przejechać pod spodem */
  solid: boolean
}

/** Obrót modelu wokół pionowej osi; ten sam, którym obracają się pola w `cellsOf` */
export const angleOf = (turn: number): number => (-(turn < 4 ? turn : turn - 3.5) * Math.PI) / 2

const cache = new Map<string, readonly Cell[]>()

/** Pola budynku względem jego lewego górnego rogu, po obrocie */
export function cellsOf(type: BuildingType, turn: number = 0): readonly Cell[] {
  const key = `${type.id}${turn}`
  const known = cache.get(key)
  if (known) return known
  const n = type.size
  const out: Cell[] = []
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      // Pole po obrocie pytamy o to, gdzie leżało przed nim
      const [sx, sy] = turn === 1 ? [y, n - 1 - x] : turn === 2 ? [n - 1 - x, n - 1 - y] : turn === 3 ? [n - 1 - y, x] : [x, y]
      const mark = type.plan?.[sy]?.[sx] ?? '#'
      // Spacja to pole poza budynkiem: może tam stać coś innego
      if (mark !== ' ') out.push({x, y, solid: mark !== '.'})
    }
  }
  cache.set(key, out)
  return out
}

/**
 * Pod dach innego budynku niczego się nie wstawia, z jednym wyjątkiem: stację paliw układa się z kawałków, więc
 * dystrybutor albo kiosk wchodzi pod daszek, a daszek nad dystrybutor.
 */
export const fitsUnder = (small: BuildingType, roof: BuildingType): boolean =>
  small.group === 'paliwo' && small.size === 1 && !small.plan && roof.group === 'paliwo'
