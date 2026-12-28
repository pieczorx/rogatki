import {CRANE_MS} from '../../shared/semafory.ts'
import {hash} from '../../shared/random.ts'

/** Jak leżą wagony po kraksie i kiedy zabiera je dźwig. Same liczby, bez obrazu. */

export interface Lying {
  /** Przesunięcie w bok od osi toru (dodatnie w prawo) i do przodu, w stronę czoła */
  side: number
  along: number
  yaw: number
  roll: number
  pitch: number
}

/** Harmonijka: człony stają na przemian ukosem, najmocniej przy czole, a co któryś kładzie się na bok */
export function lying(id: number, i: number, length: number): Lying {
  const dice = (salt: number): number => (hash(id, i, salt) & 1023) / 1023
  const zig = i % 2 ? -1 : 1
  const force = 0.3 + 0.7 * Math.exp(-i * 0.3)
  const yaw = zig * (0.42 + dice(1) * 0.3) * force
  const falls = i > 0 && dice(2) < 0.42 * force + 0.1
  return {
    // Prawa strona jazdy, więc przy czołówce każdy skład ląduje po swojej stronie toru
    side: 0.34 * force + zig * 0.1,
    along: i * length * (1 - Math.cos(yaw)) * 0.8,
    yaw,
    roll: falls ? (dice(3) < 0.5 ? -1.38 : 1.38) : (dice(3) - 0.5) * 0.5 * force + 0.12,
    pitch: i ? 0 : 0.1 + dice(4) * 0.08
  }
}

const COMES = 2400
const LEAVES = CRANE_MS - 1900

/** Dźwig nadjeżdża (0-1), podnosi wagony po kolei i odjeżdża. `left` to czas do końca sprzątania w ms. */
export interface CraneShift {
  here: number
  gone: number
  /** Który człon właśnie wisi na haku, licząc od czoła, i jak daleko z nim jest */
  hook: number
  k: number
}

const part = (x: number): number => Math.max(0, Math.min(1, x))

export function craneShift(left: number, sections: number): CraneShift | null {
  const at = CRANE_MS - left
  if (at <= 0 || left <= 0) return null
  const work = part((at - COMES) / (LEAVES - COMES)) * sections
  const hook = Math.min(sections - 1, Math.floor(work))
  return {here: part(at / COMES), gone: part((at - LEAVES) / (CRANE_MS - LEAVES)), hook, k: part(work - hook)}
}

/** Jak wysoko wisi człon i ile z niego zostało */
export function hoisted(shift: CraneShift | null, i: number): {up: number; size: number} {
  if (!shift || i > shift.hook || (i === shift.hook && !shift.k)) return {up: 0, size: 1}
  const k = i < shift.hook ? 1 : shift.k
  const lift = part(k / 0.7)
  return {up: lift * lift * (3 - 2 * lift), size: 1 - part((k - 0.78) / 0.22)}
}
