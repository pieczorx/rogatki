import {Shape, shade} from '../kit.ts'
import {write} from './napisy.ts'
import {beam, C, decal, stick} from './tools.ts'

// Sygnalizatory stoją na y = 0 i patrzą w +Z, czyli na maszynistę, który nadjeżdża z tej strony.

/** Środki świateł: górne „jedź” i dolne „stój” */
export const LIGHTS = {go: [0, 1.0, 0.052], stop: [0, 0.88, 0.052]} as const
/** Oś ramienia semafora */
export const ARM_AT = [0.02, 1.12, 0.03] as const
/** Okulary semafora: kolorowe szkło przed lampą */
export const LENS_AT = [-0.045, 1.1, 0.05] as const

let modern: Shape | null = null
/** Sygnalizator świetlny na maszcie w biało-czerwone pasy */
export function lightSignal(): Shape {
  if (modern) return modern
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, -0.2, 0, 0.13, 0.25, 0.13, '#b9b3a8', {taper: 0.85})
  for (let i = 0; i < 6; i++) s.cylinder(0, 0.05 + i * 0.115, 0, 0.02, 0.115, i % 2 ? C.white : C.red, {sides: 6})
  // Czarna tarcza z białą obwódką, żeby nikt nie mówił, że nie widział
  s.bevel(0, 0.74, 0.012, 0.17, 0.42, 0.018, '#f4f1e8', {r: 0.007, bottom: true})
  s.bevel(0, 0.753, 0.022, 0.145, 0.394, 0.024, '#1f2128', {r: 0.01, bottom: true})
  for (const [y, c] of [
    [1.0, '#1d4a34'],
    [0.94, '#4d3c17'],
    [0.88, '#4a1719']
  ] as const) {
    const big = c !== '#4d3c17'
    s.barrel(0, y + (big ? 0 : 0), 0.042, big ? 0.028 : 0.018, 0.014, '#14151a', {along: 'z', sides: 8, cap: c})
    s.box(0, y + (big ? 0.026 : 0.016), 0.06, big ? 0.062 : 0.04, 0.007, 0.05, '#14151a', {bottom: true})
  }
  // Drabinka i skrzynka z bezpiecznikami, w której mieszka mysz
  for (const x of [-0.028, 0.028]) stick(s, [x, 0.05, -0.05], [x, 0.98, -0.04], 0.004, '#8d97a5')
  for (let i = 0; i < 8; i++)
    stick(s, [-0.028, 0.14 + i * 0.105, -0.049 + i * 0.001], [0.028, 0.14 + i * 0.105, -0.049 + i * 0.001], 0.0035, '#8d97a5')
  s.box(0, 0.5, 0.028, 0.075, 0.09, 0.008, C.white, {bottom: true})
  write(s, 0, 0, 0.545, 0.032, 'S7', 0.045, '#26262e', {lift: 0.003})
  s.bevel(0.1, 0, -0.02, 0.09, 0.15, 0.07, '#8d97a5', {r: 0.01})
  decal(s, 0, 0.1, 0.09, 0.015, 0.03, 0.035, C.yellow, 0, 0.003)
  return (modern = s.look())
}

const wide = (y: number): number => 0.045 - y * 0.017

let old: Shape | null = null
/** Kratowy maszt starego semafora; ramię rusza się osobno */
export function semaphoreMast(): Shape {
  if (old) return old
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, -0.2, 0, 0.16, 0.24, 0.16, '#b9b3a8', {taper: 0.85})
  const paint = '#e9e4d8'
  for (const x of [-1, 1])
    for (const z of [-1, 1]) stick(s, [x * wide(0), 0.03, z * wide(0)], [x * wide(1.2), 1.2, z * wide(1.2)], 0.007, paint)
  for (let i = 0; i < 9; i++) {
    const [y0, y1] = [0.06 + i * 0.12, 0.18 + i * 0.12]
    const [a, b] = [wide(y0), wide(y1)]
    const k = i % 2 ? 1 : -1
    const c = i < 2 ? '#c4452f' : paint
    stick(s, [-a * k, y0, a], [b * k, y1, b], 0.004, c)
    stick(s, [a * k, y0, -a], [-b * k, y1, -b], 0.004, c)
    stick(s, [a, y0, -a * k], [b, y1, b * k], 0.004, c)
    stick(s, [-a, y0, a * k], [-b, y1, -b * k], 0.004, c)
  }
  s.box(0, 1.2, 0, 0.07, 0.02, 0.07, '#c4452f', {bottom: true})
  s.lathe(
    0,
    1.22,
    0,
    [
      [0.02, 0],
      [0.028, 0.03],
      [0, 0.085]
    ],
    '#c4452f',
    6
  )
  // Lampa naftowa za okularami i pręt, który zimą zamarza
  s.box(LENS_AT[0], LENS_AT[1] - 0.03, 0.012, 0.05, 0.06, 0.03, '#33363f', {bottom: true})
  s.cylinder(LENS_AT[0], LENS_AT[1] + 0.03, 0.012, 0.02, 0.025, '#33363f', {r2: 0.01, sides: 6})
  stick(s, [0.05, 0.1, -0.02], [0.03, 1.08, -0.01], 0.004, '#6d7684')
  s.box(0.07, 0, -0.02, 0.06, 0.12, 0.08, '#4d5566')
  s.box(0, 0.42, 0.045, 0.085, 0.09, 0.008, C.white, {bottom: true})
  write(s, 0, 0, 0.465, 0.049, 'B', 0.055, '#26262e', {lift: 0.003})
  return (old = s.look())
}

let arm: Shape | null = null
/** Ramię semafora od osi w prawo; poziomo znaczy „stój” */
export function semaphoreArm(): Shape {
  if (arm) return arm
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0.13, -0.026, 0, 0.27, 0.052, 0.012, '#d8322a', {bottom: true})
  for (const side of [0, 2] as const) {
    const z = side ? -0.006 : 0.006
    if (side) decal(s, side, 0.13, 0, z, 0.27, 0.052, C.white, 0, 0.002)
    decal(s, side, 0.21, 0, z, 0.028, 0.052, side ? C.black : C.white, 0, 0.004)
  }
  // Okrągły koniec, po którym poznaje się semafor pierwszy
  s.barrel(0.285, 0, 0, 0.05, 0.012, '#d8322a', {along: 'z', sides: 9, cap: '#d8322a'})
  s.barrel(0.285, 0, 0.0075, 0.03, 0.002, C.white, {along: 'z', sides: 9, cap: C.white})
  s.barrel(0, 0, 0, 0.02, 0.03, '#4d5566', {along: 'z', sides: 7, cap: '#8d97a5'})
  s.box(-0.055, -0.012, 0, 0.09, 0.024, 0.01, '#4d5566', {bottom: true})
  for (const y of [-0.02, -0.075])
    s.barrel(-0.066, y, 0, 0.026, 0.008, '#33363f', {along: 'z', sides: 7, cap: y < -0.05 ? '#2f7a55' : '#8a2a28'})
  return (arm = s.look())
}

/** Strzałka na białym tle, w płaszczyźnie tarczy */
function wGore(s: Shape, y: number, z: number, color: string): void {
  beam(s, [0, y - 0.07, z], [0, y + 0.05, z], 0.034, 0.012, color, {caps: true})
  for (const k of [-1, 1]) beam(s, [k * 0.055, y + 0.012, z], [k * 0.004, y + 0.07, z], 0.034, 0.012, color, {caps: true})
}

let arrow: Shape | null = null
/**
 * Znak kierunku. Maszynista, który jedzie dobrze, widzi białą strzałkę na niebieskim, a jadący pod prąd czerwony zakaz.
 * Żółta deska na czubku wskazuje drogę także komuś, kto patrzy z góry.
 */
export function directionSign(): Shape {
  if (arrow) return arrow
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, -0.2, 0, 0.14, 0.24, 0.14, '#b9b3a8', {taper: 0.85})
  s.cylinder(0, 0.04, 0, 0.018, 0.9, '#8d97a5', {sides: 7})
  s.barrel(0, 0.72, 0.024, 0.135, 0.012, C.white, {along: 'z', sides: 14, cap: C.white})
  s.barrel(0, 0.72, 0.032, 0.12, 0.012, '#2b6fc2', {along: 'z', sides: 14, cap: '#2b6fc2'})
  wGore(s, 0.72, 0.043, C.white)
  s.barrel(0, 0.72, -0.024, 0.135, 0.012, C.white, {along: 'z', sides: 14, cap: C.white})
  s.barrel(0, 0.72, -0.032, 0.12, 0.012, '#d8322a', {along: 'z', sides: 14, cap: '#d8322a'})
  s.box(0, 0.7, -0.042, 0.16, 0.04, 0.012, C.white, {bottom: true})
  // Deska wycięta z tego samego kawałka co ławka pod lasem
  for (const [k, y, h, c] of [
    [1, 0.93, 0.03, '#33363f'],
    [0.84, 0.96, 0.012, '#ffc83d']
  ] as const) {
    const [w, tyl, szyja, czub, ucho] = [0.055 * k, 0.24 * k, -0.06, -0.06 - 0.24 * k, 0.15 * k]
    s.prism(
      [
        [-w, szyja],
        [-w, tyl],
        [w, tyl],
        [w, szyja]
      ],
      y,
      h,
      c,
      {top: c, bottom: true}
    )
    s.prism(
      [
        [0, czub],
        [-ucho, szyja],
        [ucho, szyja]
      ],
      y,
      h,
      c,
      {top: c, bottom: true}
    )
  }
  return (arrow = s.look())
}

let glow: Shape | null = null
/** Zapalone światło; kolor nadaje kopia */
export function glowDot(): Shape {
  if (glow) return glow
  const s = new Shape().look({neon: 1, season: 'czysty'})
  s.barrel(0, 0, 0, 0.027, 0.01, '#ffffff', {along: 'z', sides: 8, cap: shade('#ffffff', 1)})
  return (glow = s.look())
}
