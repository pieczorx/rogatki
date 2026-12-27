import type {Shape, Vec} from '../kit.ts'
import type {Side} from './tools.ts'

/** Litery z kresek na siatce 4×6: "x,y x,y; x,y x,y" to dwie kreski. Tekstur nie ma, więc napisy to zwykłe trójkąty. */
const STROKES: Readonly<Record<string, string>> = {
  '0': '0,0 0,6 4,6 4,0 0,0',
  '1': '0.8,4.6 2.4,6 2.4,0',
  '2': '0,6 4,6 4,3 0,3 0,0 4,0',
  '3': '0,6 4,6 4,0 0,0;0.8,3 4,3',
  '4': '0,6 0,2.4 4,2.4;3,4.4 3,0',
  '5': '4,6 0,6 0,3.2 4,3.2 4,0 0,0',
  '6': '4,6 0,6 0,0 4,0 4,3.2 0,3.2',
  '7': '0,6 4,6 1.6,0',
  '8': '0,0 0,6 4,6 4,0 0,0;0,3.1 4,3.1',
  '9': '4,2.8 0,2.8 0,6 4,6 4,0 0,0',
  A: '0,0 2,6 4,0;0.7,2 3.3,2',
  B: '0,0 0,6 3.2,6 3.2,3.2 0,3.2;3.2,3.2 4,2.6 4,0 0,0',
  C: '4,6 0,6 0,0 4,0',
  D: '0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0',
  E: '4,6 0,6 0,0 4,0;0,3.1 3.2,3.1',
  F: '4,6 0,6 0,0;0,3.1 3.2,3.1',
  G: '4,6 0,6 0,0 4,0 4,2.8 2.2,2.8',
  H: '0,0 0,6;4,0 4,6;0,3.1 4,3.1',
  I: '2,0 2,6',
  J: '4,6 4,0 0,0 0,2',
  K: '0,0 0,6;4,6 0,2.8;1.2,3.6 4,0',
  L: '0,6 0,0 4,0',
  M: '0,0 0,6 2,3 4,6 4,0',
  N: '0,0 0,6 4,0 4,6',
  O: '0,0 0,6 4,6 4,0 0,0',
  P: '0,0 0,6 4,6 4,2.8 0,2.8',
  R: '0,0 0,6 4,6 4,3 0,3;1.6,3 4,0',
  S: '4,6 0,6 0,3.2 4,3.2 4,0 0,0',
  T: '0,6 4,6;2,6 2,0',
  U: '0,6 0,0 4,0 4,6',
  V: '0,6 2,0 4,6',
  W: '0,6 0.8,0 2,3.4 3.2,0 4,6',
  X: '0,0 4,6;0,6 4,0',
  Y: '0,6 2,3 4,6;2,3 2,0',
  Z: '0,6 4,6 0,0 4,0',
  '-': '0.4,3 3.6,3',
  '!': '2,6 2,2;2,0.9 2,0',
  '?': '0,4.6 0,6 4,6 4,3.4 2,3.2 2,2;2,0.9 2,0',
  '.': '1.6,0 1.6,0.9',
  ':': '2,1 2,1.9;2,4 2,4.9'
}
/** Znaki nad i pod literą, żeby było widać, że to po polsku */
const MARKS: Readonly<Record<string, readonly [string, string]>> = {
  Ą: ['A', '4,0 4.4,-1.3'],
  Ć: ['C', '1.8,6.9 2.8,7.9'],
  Ę: ['E', '3.4,0 4,-1.3'],
  Ł: ['L', '-0.7,2.4 1.5,3.8'],
  Ń: ['N', '1.8,6.9 2.8,7.9'],
  Ó: ['O', '1.8,6.9 2.8,7.9'],
  Ś: ['S', '1.8,6.9 2.8,7.9'],
  Ź: ['Z', '1.8,6.9 2.8,7.9'],
  Ż: ['Z', '1.6,7.2 2.4,7.2']
}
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
    const [base, mark] = MARKS[c] ?? [c, '']
    const shift = NARROW.has(c) ? -k * 1.1 : 0
    for (const line of `${STROKES[base] ?? ''};${mark}`.split(';')) {
      if (!line) continue
      const points = line.split(' ').map(p => p.split(',').map(Number) as [number, number])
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
