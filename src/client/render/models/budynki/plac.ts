import {FLOOR} from '../../../../shared/skala.ts'
import {Shape, shade} from '../../kit.ts'
import {ac, figure, nth, paving, T} from '../miasto/klocki.ts'
import {attyka, drzewko, type Fasada, type Pierscien, type Plan} from './czesci.ts'

// Wspólne dla wieżowców: plac przed wejściem, przechodzień dla skali, dach techniczny

export const SZKLO = ['#6f9fb8', '#6694ae', '#7aa9c0'] as const
export const HOL: Omit<Fasada, 'mur'> = {szklo: '#9cc4d0', co: 0.3, okno: 0.88, wys: 0.86, lit: 1}

/** Plac przed wejściem: płyty, drzewa i ktoś dla skali */
export function plac(s: Shape, size: number, color: string, trees: readonly (readonly [number, number])[], v = 0): void {
  paving(s, 0, 0, size - 0.01, size - 0.01, size > 1 ? 0.4 : 0.33, color, 0)
  for (const [i, [x, z]] of trees.entries()) {
    s.box(x, 0, z, 0.2, 0.07, 0.2, T.grafit, {top: T.ziemia})
    drzewko(s, x, z, 0.62 + ((i * 3 + v) % 4) * 0.06, i + v * 5 + 2, 0.05)
  }
}
export const przechodzien = (s: Shape, x: number, z: number, i: number): Shape =>
  figure(s, x, z, 0.33, nth(['#33506b', '#c9574b', '#d3a549', '#5a7f5a'], i), {hair: nth(['#33343c', '#c98a3f', '#5a3f2c'], i)})

/** Pierścienie co piętro: `plan` mówi, jak wygląda rzut na danej wysokości (0 = dół, 1 = góra) */
export const pietrami = (y: number, n: number, plan: (t: number) => Plan, step: number = FLOOR): Pierscien[] =>
  Array.from({length: n + 1}, (_, i) => ({y: y + i * step, plan: plan(i / n)}))

/** Dach techniczny: murek, nadbudówka i klimatyzatory */
export function technika(s: Shape, plan: Plan, y: number, w: number, d: number, x: number, z: number, color: string): void {
  attyka(s, plan, y, color, {h: 0.09})
  s.box(x, y, z, w, 0.3, d, shade(color, 0.9), {top: '#66656c'})
  ac(s, x + w * 0.1, y + 0.3, z, Math.min(0.24, w * 0.7))
}
