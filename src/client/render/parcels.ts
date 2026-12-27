import {hash} from '../../shared/random.ts'
import type {Crop} from './models/nature.ts'

/** Pole uprawne: działki o różnej szerokości, a między nimi miedze. Z samych współrzędnych, bo pytają o to teren, trawa i drzewa. */
export interface Parcel {
  crop: Crop | 'laka' | 'sad'
  /** Rzędy wzdłuż osi X */
  along: boolean
  /** Trawiasta miedza zamiast uprawy */
  balk: boolean
  /** Które pole działki, od rogu */
  u: number
  v: number
  seed: number
}

const PLAN: readonly Parcel['crop'][] = [
  'zboze',
  'rzepak',
  'zboze',
  'kukurydza',
  'sloneczniki',
  'laka',
  'kapusta',
  'rzepak',
  'sad',
  'zboze',
  'sciernisko'
]
export function parcel(x: number, y: number): Parcel {
  // Dwie wielkości pasów na zmianę, żeby działki nie układały się w kratę
  const belt = Math.floor(y / 15)
  const inside = y - belt * 15
  const row = belt * 2 + (inside < 8 ? 0 : 1)
  const v = inside < 8 ? inside : inside - 8
  const wide = 7 + (hash(row, 3, 19) % 6)
  const shifted = x + (hash(row, 5, 19) % wide)
  const column = Math.floor(shifted / wide)
  const u = shifted - column * wide
  const seed = hash(column, row, 29)
  return {crop: PLAN[seed % PLAN.length]!, along: (seed >>> 8) % 3 !== 0, balk: v === 0 || (u === 0 && (seed >>> 12) % 3 !== 0), u, v, seed}
}
