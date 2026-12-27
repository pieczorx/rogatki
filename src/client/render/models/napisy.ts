import type {Shape, Vec} from '../kit.ts'
import {linesOf} from './litery.ts'
import type {Side} from './tools.ts'

const NARROW = new Set([' ', 'I', '.', '!', ':', '1'])
const widthOf = (c: string): number => (NARROW.has(c) ? 0.6 : 0.99)

/** Szerokość napisu, gdy litera ma wysokość 1 */
export const textWidth = (text: string): number => [...text].reduce((w, c) => w + widthOf(c), 0) - 0.3

const RIGHT: readonly Vec[] = [
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 0, 1]
]
const OUT: readonly Vec[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0]
]

/** Napis na pionowej ścianie, wyśrodkowany w (x, y, z), licem w stronę `side` jak w `decal` */
export function write(
  s: Shape,
  side: Side,
  x: number,
  y: number,
  z: number,
  text: string,
  h: number,
  color: string,
  o: {lift?: number; bold?: number; glow?: number; fit?: number} = {}
): Shape {
  // Długa nazwa ściska się, zamiast wychodzić poza tablicę
  const squeeze = o.fit ? Math.min(1, o.fit / (textWidth(text) * h)) : 1
  const k = h / 6
  const t = ((o.bold ?? 1.1) * k) / 2
  const lift = o.lift ?? 0.004
  const r = RIGHT[side]!
  const n = OUT[side]!
  const at = (a: number, b: number): Vec => [x + r[0] * a * squeeze + n[0] * lift, y + b, z + r[2] * a * squeeze + n[2] * lift]
  let left = (-textWidth(text) * h) / 2
  for (const c of text) {
    const shift = NARROW.has(c) ? -k * 1.1 : 0
    for (const points of linesOf(c)) {
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1]!
        const [bx, by] = points[i]!
        const l = Math.hypot(bx - ax, by - ay)
        // Kreska wydłużona o pół grubości zamyka narożniki
        const dx = ((bx - ax) / l) * t
        const dy = ((by - ay) / l) * t
        const x0 = left + shift + ax * k - dx
        const y0 = ay * k - h / 2 - dy
        const x1 = left + shift + bx * k + dx
        const y1 = by * k - h / 2 + dy
        s.quad(at(x0 + dy, y0 - dx), at(x1 + dy, y1 - dx), at(x1 - dy, y1 + dx), at(x0 - dy, y0 + dx), color, o.glow ?? 0)
      }
    }
    left += widthOf(c) * h
  }
  return s
}
