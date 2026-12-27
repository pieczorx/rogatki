import type {Shape} from '../kit.ts'
import {flat, type Frame} from './parts.ts'

/** Litery z kresek na siatce 4×6: "x,y x,y; x,y x,y" to dwie kreski */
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
  A: '0,0 0,4 2,6 4,4 4,0;0,2.4 4,2.4',
  B: '0,0 0,6 3.4,6 3.4,3.2 0,3.2;3.4,3.2 4,2.6 4,0 0,0',
  C: '4,6 0,6 0,0 4,0',
  D: '0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0',
  E: '4,6 0,6 0,0 4,0;0,3.1 3.2,3.1',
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
  W: '0,6 0.8,0 2,3.4 3.2,0 4,6',
  Y: '0,6 2,3 4,6;2,3 2,0',
  Z: '0,6 4,6 0,0 4,0',
  k: '0,0 0,6;3.4,3.8 0,1.8;1.2,2.4 3.4,0',
  l: '1,6 1,0 2.4,0',
  '+': '0,3 4,3;2,5 2,1',
  '-': '0.4,3 3.6,3',
  '.': '1,0 1,1',
  '°': '0.6,4.4 0.6,6 2.2,6 2.2,4.4 0.6,4.4'
}
/** Ogonki i kreski znikają: przy tej wielkości byłyby plamą */
const PLAIN: Readonly<Record<string, string>> = {Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ż: 'Z', Ź: 'Z'}

const glyph = (c: string): string | undefined => STROKES[PLAIN[c] ?? c]
const NARROW = 0.55

/** Szerokość napisu, gdy litera ma wysokość 1 */
export const textWidth = (text: string): number => {
  let w = 0
  for (const c of text) w += c === ' ' || c === 'I' || c === '.' ? NARROW : 0.9
  return w - 0.2
}

/** Napis z płaskich kresek na powierzchni `f`, wyśrodkowany */
export function write(
  s: Shape,
  f: Frame,
  text: string,
  h: number,
  color: string,
  o: {lift?: number; bold?: number; glow?: number} = {}
): void {
  const k = h / 6
  const t = ((o.bold ?? 1.15) * k) / 2
  const lift = o.lift ?? 0.004
  let x = (-textWidth(text) * h) / 2
  for (const c of text) {
    const narrow = c === ' ' || c === 'I' || c === '.'
    const shift = narrow ? -k * 0.9 : 0
    for (const line of glyph(c)?.split(';') ?? []) {
      const points = line.split(' ').map(p => p.split(',').map(Number) as [number, number])
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1]!
        const [bx, by] = points[i]!
        const l = Math.hypot(bx - ax, by - ay)
        // Kreska wydłużona o pół grubości zamyka narożniki
        const dx = ((bx - ax) / l) * t
        const dy = ((by - ay) / l) * t
        const x0 = x + shift + ax * k - dx
        const y0 = ay * k - h / 2 - dy
        const x1 = x + shift + bx * k + dx
        const y1 = by * k - h / 2 + dy
        flat(
          s,
          f,
          [
            [x0 + dy, y0 - dx],
            [x1 + dy, y1 - dx],
            [x1 - dy, y1 + dx],
            [x0 - dy, y0 + dx]
          ],
          color,
          lift,
          o.glow ?? 0
        )
      }
    }
    x += (narrow ? NARROW : 0.9) * h
  }
}
