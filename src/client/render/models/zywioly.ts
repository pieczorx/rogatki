import {autoModel} from '../auta/index.ts'
import {Shape} from '../kit.ts'
import {propShape} from './props.ts'

/** Małe figurki groźnej pogody na kafelki i do nowości. To, co lata po świecie, jest w render/zywioly. */

/** Lej z krową: pod figurkę wchodzi na wysokość jednego domu */
export function lejek(): Shape {
  const s = new Shape().look({season: 'czysty'})
  const N = 9
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1)
    const r = 0.06 + t ** 1.5 * 0.3
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + i * 0.5
      s.ico(
        Math.sin(i * 0.9) * 0.05 + Math.cos(a) * r * 0.8,
        0.07 + t * 0.92,
        Math.cos(i * 0.9) * 0.05 + Math.sin(a) * r * 0.8,
        0.05 + r * 0.42,
        ['#d5c6ab', '#a7adb8', '#78818f'],
        {squash: 0.6, jag: 0.16, seed: i * 8 + k}
      )
    }
  }
  return s.add(propShape('krowa', 1), 0.3, 0.3, 0.3, 0.7, 0.5)
}

/** Auto, które spotkało pociąg */
export function plonacaTeslunia(): Shape {
  const s = new Shape().look({season: 'czysty'}).add(autoModel('teslunia-3', '#4a4038'), 0, 0, 0, 0.5, 1.7)
  const o = new Shape().look({season: 'czysty', glow: 0.9})
  for (const [x, y, z, h] of [
    [0.02, 0.3, 0, 0.42],
    [-0.14, 0.26, 0.08, 0.3],
    [0.15, 0.26, -0.08, 0.32],
    [0.1, 0.24, 0.14, 0.22],
    [-0.1, 0.25, -0.13, 0.24]
  ] as const) {
    plomien(o, x, y, z, h, '#f0593f', '#ff8a2a')
    plomien(o, x + 0.03, y, z + 0.05, h * 0.62, '#ffb52e', '#ffe08a')
  }
  for (const [i, r] of [0.1, 0.13, 0.16].entries())
    s.ico(-0.08 - i * 0.09, 0.78 + i * 0.17, -0.06, r, ['#3a3840', '#4b4952', '#5d5b64'], {jag: 0.15, seed: i})
  return s.add(o, 0, 0, 0)
}

function plomien(s: Shape, x: number, y: number, z: number, h: number, dol: string, gora: string): void {
  const r = h * 0.28
  for (let i = 0; i < 5; i++) {
    const [a, b] = [(i / 5) * Math.PI * 2, ((i + 1) / 5) * Math.PI * 2]
    const p = [x + Math.cos(a) * r, y + h * 0.3, z - Math.sin(a) * r] as const
    const q = [x + Math.cos(b) * r, y + h * 0.3, z - Math.sin(b) * r] as const
    s.tri(p, q, [x, y + h, z], gora).tri(q, p, [x, y, z], dol)
  }
}
