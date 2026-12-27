import type {Shape, Vec} from '../kit.ts'
import {linesOf} from '../models/litery.ts'
import {flat, type Frame} from './parts.ts'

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
    for (const points of linesOf(c)) {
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

const SPRAY = ['#ff5fa2', '#37c8e0', '#ffd23a', '#7bd651', '#b46cf0', '#ff8a3a']
const WORDS = ['KOTEK', 'BIGOS', 'ELO', 'HEJKA', 'MNIAM', 'ZUPA'] as const

/** Mazaja: grube litery w czarnym konturze, każda w innym kolorze i trochę krzywo */
export function tag(s: Shape, f: Frame, seed: number, h: number, lift: number): void {
  const word = WORDS[seed % WORDS.length]!
  const step = h * 0.92
  for (const [i, c] of [...word].entries()) {
    const a = (i - (word.length - 1) / 2) * step
    const b = ((i * 2 + seed) % 3) * h * 0.08 - h * 0.08
    const o: Vec = [f.o[0] + f.r[0] * a + f.u[0] * b, f.o[1] + f.r[1] * a + f.u[1] * b, f.o[2] + f.r[2] * a + f.u[2] * b]
    const g = {...f, o}
    write(s, g, c, h, '#1d1d22', {lift, bold: 3.5})
    write(s, g, c, h, SPRAY[(i + seed) % SPRAY.length]!, {lift: lift + 0.0016, bold: 1.9})
  }
}
