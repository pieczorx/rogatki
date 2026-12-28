import {Shape} from '../kit.ts'
import {C, stick} from './tools.ts'

// Dźwig drogowy po kraksie: jedzie w stronę +X, wieżyczka obraca się wokół pionu, a wysięgnik rośnie razem ze skalą X.

const PAINT = '#f2b51d'
const DARK = '#2a2b32'
/** Gdzie na podwoziu stoi wieżyczka i na jakiej wysokości wychodzi z niej wysięgnik */
export const TURRET_AT = -0.12
export const BOOM_AT = 0.62

let truck: Shape | null = null
export function craneTruck(): Shape {
  if (truck) return truck
  const s = new Shape().look({season: 'czysty'})
  s.bevel(0, 0.13, 0, 1.7, 0.12, 0.42, DARK, {r: 0.02, bottom: true})
  s.look({gloss: 0.4}).bevel(-0.12, 0.25, 0, 1.36, 0.08, 0.46, PAINT, {r: 0.02})
  // Kabina z szybą i pasami, których nie da się przegapić
  s.bevel(0.7, 0.18, 0, 0.32, 0.36, 0.44, PAINT, {r: 0.05, bottom: true})
  s.look({gloss: 1, glow: 0.5}).box(0.862, 0.36, 0, 0.012, 0.13, 0.36, '#9ccfe0', {bottom: true})
  s.look({glow: 0, gloss: 0.6})
  for (const z of [-0.224, 0.224]) s.box(0.72, 0.37, z, 0.18, 0.11, 0.008, '#9ccfe0', {bottom: true})
  s.look({gloss: 0})
  for (let i = 0; i < 6; i++) s.box(-0.74 + i * 0.22, 0.33, 0, 0.1, 0.004, 0.462, i % 2 ? DARK : C.white)
  for (const x of [-0.66, -0.4, 0.18, 0.66])
    for (const z of [-0.19, 0.19]) {
      s.barrel(x, 0.1, z, 0.1, 0.09, DARK, {along: 'z', sides: 10})
      s.barrel(x, 0.1, z, 0.045, 0.1, '#c3c9d2', {along: 'z', sides: 6})
    }
  // Podpory rozstawione na boki, żeby się nie przewrócił razem z wagonem
  for (const x of [-0.8, 0.42]) {
    s.box(x, 0.18, 0, 0.07, 0.05, 1.02, '#c3c9d2', {bottom: true})
    for (const z of [-0.5, 0.5]) {
      s.box(x, 0, z, 0.05, 0.2, 0.05, '#c3c9d2')
      s.box(x, 0, z, 0.15, 0.025, 0.15, C.red)
    }
  }
  s.look({neon: 1}).cylinder(0.66, 0.54, 0, 0.035, 0.05, '#ff9a1f', {sides: 6})
  return (truck = s.look())
}

let turret: Shape | null = null
/** Oś obrotu przechodzi przez początek układu */
export function craneTurret(): Shape {
  if (turret) return turret
  const s = new Shape().look({season: 'czysty', gloss: 0.4})
  s.cylinder(0, 0.33, 0, 0.19, 0.06, DARK, {sides: 12})
  s.bevel(-0.08, 0.38, 0, 0.44, 0.2, 0.34, PAINT, {r: 0.03, bottom: true})
  // Przeciwwaga
  s.bevel(-0.35, 0.38, 0, 0.17, 0.24, 0.4, '#6d7684', {r: 0.03, bottom: true})
  s.bevel(0.15, 0.4, 0.13, 0.17, 0.21, 0.14, PAINT, {r: 0.03, bottom: true})
  s.look({gloss: 1}).box(0.238, 0.46, 0.13, 0.01, 0.12, 0.11, '#9ccfe0', {bottom: true})
  return (turret = s.look())
}

let boom: Shape | null = null
/** Wysięgnik długości 1 wzdłuż +X; skala rozciąga go do haka */
export function craneBoom(): Shape {
  if (boom) return boom
  const s = new Shape().look({season: 'czysty', gloss: 0.3})
  const [a, b] = [0.06, 0.035]
  for (const y of [-1, 1]) for (const z of [-1, 1]) stick(s, [0, y * a, z * a], [1, y * b, z * b], 0.011, PAINT)
  const n = 9
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [i / n, (i + 1) / n]
    const [w0, w1] = [a + (b - a) * x0, a + (b - a) * x1]
    const k = i % 2 ? 1 : -1
    for (const z of [-1, 1]) stick(s, [x0, -w0 * k, z * w0], [x1, w1 * k, z * w1], 0.006, C.red)
    for (const y of [-1, 1]) stick(s, [x0, y * w0, -w0 * k], [x1, y * w1, w1 * k], 0.006, C.red)
  }
  return (boom = s.look())
}

let rope: Shape | null = null
/** Lina długości 1 w dół od początku układu */
export function craneRope(): Shape {
  if (rope) return rope
  const s = new Shape().look({season: 'czysty'})
  for (const z of [-0.02, 0.02]) s.box(0, -1, z, 0.012, 1, 0.012, DARK, {bottom: true})
  return (rope = s.look())
}

let hook: Shape | null = null
export function craneHook(): Shape {
  if (hook) return hook
  const s = new Shape().look({season: 'czysty', gloss: 0.4})
  s.bevel(0, -0.02, 0, 0.09, 0.11, 0.08, PAINT, {r: 0.02, bottom: true})
  s.tube(
    [
      [0, -0.02, 0],
      [0, -0.08, 0],
      [0.045, -0.12, 0],
      [0.03, -0.17, 0],
      [-0.03, -0.17, 0],
      [-0.045, -0.13, 0]
    ],
    0.014,
    DARK
  )
  return (hook = s.look())
}
