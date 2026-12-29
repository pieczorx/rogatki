import {hash} from '../../../shared/random.ts'
import {metry, type Szczyt} from '../../../shared/szczyty.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {beam, C, roof, stick, walls} from './tools.ts'

// Rzeczy ze szlaku. Każda stoi na y = 0, a co ma stać na pochyłym, to schodzi niżej, żeby nie wisiało jednym bokiem.

const GREY = ['#9b9186', '#8d8378', '#a89e91', '#7f766c'] as const
const STEEL = '#7d8794'
const RUST = '#8f6a55'

/** Kupa kamieni: szeroka na dole, węższa u góry */
function pile(s: Shape, r: number, high: number, deep: number, seed: number): void {
  const rings = Math.max(2, Math.round(high / 0.09))
  for (let k = 0; k <= rings; k++) {
    const t = k / rings
    const far = r * (1 - t * 0.72)
    const n = Math.max(1, Math.round(far * 26))
    for (let i = 0; i < n; i++) {
      const h = hash(seed + k * 40, i, 3)
      const a = (i / n) * Math.PI * 2 + (h & 7) * 0.09
      const size = 0.062 + ((h >>> 4) & 7) * 0.006
      s.ico(Math.cos(a) * far * 0.86, -deep * (1 - t) + t * high, Math.sin(a) * far * 0.86, size, GREY[h & 3]!, {
        seed: h & 63,
        squash: 0.72
      })
    }
  }
  s.cylinder(0, -deep, 0, r * 0.84, deep + high * 0.8, GREY[1], {r2: r * 0.3, sides: 7})
}

/** Znak szlaku: biały, czerwony, biały pasek na płaskim boku */
function mark(s: Shape, x: number, y: number, z: number, turn = 0): void {
  const plate = new Shape()
  for (const [i, c] of [C.white, C.red, C.white].entries()) plate.box(0, i * 0.026, 0, 0.1, 0.026, 0.012, c, {bottom: true})
  s.add(plate, x, y, z, turn)
}

/** Kopczyk z paskiem farby co kilka pól, żeby we mgle było za czym iść */
export function kopczyk(seed: number): Shape {
  const s = new Shape()
  pile(s, 0.15, 0.2 + (seed & 3) * 0.03, 0.14, seed)
  stick(s, [0, 0.1, 0], [0.012, 0.5, 0], 0.014, C.woodDark)
  for (const side of [0, Math.PI]) mark(s, 0.006, 0.4, side ? -0.018 : 0.018, side)
  return s
}

/** Płaski kamień pod nogę */
export function stopien(seed: number): Shape {
  const s = new Shape()
  const h = hash(seed, 9)
  const [w, d] = [0.24 + (h & 7) * 0.014, 0.15 + ((h >>> 3) & 7) * 0.01]
  s.bevel(0, -0.09, 0, w, 0.125, d, shade(GREY[(h >>> 6) & 3]!, 1.12), {r: 0.03})
  return s
}

/** Kawałek urwiska na szlaku: punkt na skale i kierunek (x, z), w którym skała patrzy */
export type Uchwyt = readonly [at: Vec, out: readonly [number, number]]

/** Klamry w skale i łańcuch obok nich, od dołu do góry */
export function lancuch(s: Shape, grips: readonly Uchwyt[]): void {
  const side = ([[x, y, z], [nx, nz]]: Uchwyt, wide: number, out: number, up = 0): Vec => [
    x + nx * out - nz * wide,
    y + up,
    z + nz * out + nx * wide
  ]
  s.look({gloss: 0.4})
  for (const g of grips) {
    beam(s, side(g, -0.12, 0.07), side(g, 0.12, 0.07), 0.022, 0.022, RUST, {caps: true})
    for (const k of [-0.11, 0.11]) stick(s, side(g, k, -0.04), side(g, k, 0.07), 0.01, RUST)
  }
  s.look({gloss: 0.5})
  let last: Vec | null = null
  for (const [i, g] of grips.entries()) {
    if (i % 3 && i < grips.length - 1) continue
    const ring = side(g, 0.24, 0.09)
    stick(s, side(g, 0.24, -0.04), ring, 0.013, STEEL)
    if (last) {
      const sag: Vec = [(last[0] + ring[0]) / 2 + g[1][0] * 0.03, (last[1] + ring[1]) / 2 - 0.04, (last[2] + ring[2]) / 2 + g[1][1] * 0.03]
      s.tube([last, sag, ring], 0.01, '#a9b1bb', {sides: 4, caps: false})
    }
    last = ring
  }
  s.look()
}
/** Drogowskaz u stóp góry. Strzałka pokazuje w stronę +X. */
export function drogowskaz(to: Szczyt, minutes: number): Shape {
  const s = new Shape()
  s.cylinder(0, -0.05, 0, 0.026, 0.92, C.woodDark, {r2: 0.022, sides: 6, top: C.wood})
  const arrow = (y: number, color: string): void => {
    for (const side of [1, -1] as const) {
      const z = side * 0.034
      const p: Vec[] = [
        [-0.09, y, z],
        [0.42, y, z],
        [0.52, y + 0.07, z],
        [0.42, y + 0.14, z],
        [-0.09, y + 0.14, z]
      ]
      const face = side > 0 ? p : p.toReversed()
      for (let i = 1; i < 4; i++) s.tri(face[0]!, face[i]!, face[i + 1]!, color)
    }
    s.box(0.165, y, 0, 0.51, 0.14, 0.066, shade(color, 0.86), {bottom: true})
  }
  arrow(0.66, C.yellow)
  arrow(0.48, C.white)
  for (const side of [0, 2] as const) {
    const z = side ? -0.034 : 0.034
    write(s, side, 0.16, 0.705, z, tr(to.name), 0.055, C.black, {fit: 0.47})
    write(s, side, 0.16, 0.525, z, tr('{m} m, {t} min', {m: metry(to.high), t: minutes}), 0.05, C.black, {fit: 0.47})
  }
  mark(s, 0, 0.36, 0.03)
  mark(s, 0, 0.36, -0.03, Math.PI)
  pile(s, 0.13, 0.08, 0.08, 5)
  return s
}

/** Tabliczka z nazwą, czytana od strony +Z */
function plaque(s: Shape, top: Szczyt, y: number, z: number, wide: number): void {
  s.box(0, y, z, wide, 0.2, 0.02, '#2f6b45', {bottom: true})
  s.box(0, y + 0.008, z + 0.004, wide - 0.024, 0.184, 0.016, '#3f8258', {bottom: true})
  write(s, 0, 0, y + 0.12, z + 0.013, tr(top.name), 0.062, C.white, {fit: wide - 0.06})
  write(s, 0, 0, y + 0.03, z + 0.013, `${metry(top.high)} m`, 0.05, C.yellow, {fit: wide - 0.06})
}

/** Stalowy krzyż z kratownicy na kopcu; ramiona wzdłuż X */
export function krzyz(top: Szczyt): Shape {
  const s = new Shape()
  pile(s, 0.42, 0.2, 0.5, top.id)
  const [high, arm, bar] = [1.85, 0.52, 1.32]
  const half = 0.055
  s.look({gloss: 0.35})
  for (const [x, z] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half]
  ] as const) {
    beam(s, [x * 1.5, 0.1, z * 1.5], [x, high, z], 0.022, 0.022, STEEL)
    beam(s, [-arm, bar + x, z], [arm, bar + x, z], 0.02, 0.02, STEEL)
  }
  const lace = (from: (t: number, side: number, z: number) => Vec, n: number): void => {
    for (const z of [-half, half])
      for (let i = 0; i < n; i++) stick(s, from(i / n, i % 2 ? 1 : -1, z), from((i + 1) / n, i % 2 ? -1 : 1, z), 0.008, shade(STEEL, 0.9))
  }
  lace((t, side, z) => [side * half * (1.5 - t * 0.5), 0.15 + t * (high - 0.15), z * (1.5 - t * 0.5)], 12)
  lace((t, side, z) => [-arm + t * arm * 2, bar + side * half, z], 8)
  s.box(0, high - 0.01, 0, 0.13, 0.03, 0.13, STEEL, {bottom: true})
  for (const x of [-arm, arm]) s.box(x, bar - 0.065, 0, 0.03, 0.13, 0.13, STEEL, {bottom: true})
  s.look()
  plaque(s, top, 0.42, 0.1, 0.6)
  // Zeszyt wejść w skrzynce i czyjś zapomniany kubek
  s.box(0, 0.25, 0.12, 0.15, 0.1, 0.08, '#b8452f', {top: '#c9553d', bottom: true})
  s.cylinder(-0.03, 0.35, 0.12, 0.02, 0.045, '#3f86c4', {sides: 6, top: '#5a3a22'})
  return s
}

/** Drewniane schronisko na kamiennej podmurówce; drzwi od strony +Z */
export function schronisko(top: Szczyt): Shape {
  const s = new Shape()
  const [w, d] = [1.1, 0.78]
  const logs = ['#8a5a36', '#7d5030', '#94633d'] as const
  // Podmurówka schodzi głęboko, bo szczyt opada na wszystkie strony
  s.box(0, -1.1, 0, w + 0.16, 1.22, d + 0.16, GREY[1], {top: GREY[2], taper: 0.94, taperZ: 0.94})
  for (let i = 0; i < 26; i++) {
    const h = hash(top.id, i, 8)
    const a = (i / 26) * Math.PI * 2
    const [x, z] = [clampTo(Math.cos(a) * 1.3, w / 2 + 0.06), clampTo(Math.sin(a) * 1.3, d / 2 + 0.06)]
    s.ico(x, -0.12 + ((h >>> 5) & 7) * 0.02, z, 0.075, GREY[h & 3]!, {seed: h & 31, squash: 0.7})
  }
  for (let i = 0; i < 6; i++) walls(s, 0, 0.12 + i * 0.075, 0, w, 0.075, d, logs[i % 3]!)
  roof(s, 0, 0.57, 0, w + 0.22, 0.46, d + 0.24, '#a03d2c', {along: 'x', wall: logs[0]})
  for (const side of [1, -1]) {
    s.box(side * 0.33, 0.27, d / 2, 0.2, 0.17, 0.02, C.white)
    s.box(side * 0.33, 0.285, d / 2 + 0.004, 0.17, 0.14, 0.02, C.glass, {glow: 1})
    for (const k of [-1, 1]) s.box(side * 0.33 + k * 0.125, 0.27, d / 2 + 0.004, 0.045, 0.17, 0.014, '#2f6b45')
    s.box(side * (w / 2), 0.27, 0, 0.02, 0.17, 0.2, C.glass, {glow: 1})
  }
  s.box(0, 0.12, d / 2, 0.21, 0.34, 0.024, '#5a3a22')
  s.box(0, 0.13, d / 2 + 0.006, 0.17, 0.31, 0.02, '#a8753f')
  s.cylinder(0.06, 0.27, d / 2 + 0.022, 0.012, 0.012, C.gold, {sides: 5})
  s.box(0, 0.06, d / 2 + 0.12, 0.34, 0.06, 0.16, GREY[2])
  // Komin z dymem, flaga i ławka, na której wszyscy mówią, że to już ostatnia kanapka
  s.box(0.3, 0.72, -0.12, 0.13, 0.44, 0.13, GREY[0], {top: C.black})
  stick(s, [-w / 2 - 0.16, -0.1, d / 2], [-w / 2 - 0.16, 1.3, d / 2], 0.014, C.wood)
  s.as({sway: 0.25}, q => {
    for (const [i, c] of [C.white, C.red].entries())
      q.box(-w / 2 - 0.16 - 0.17, 1.2 - i * 0.09, d / 2, 0.32, 0.09, 0.006, c, {bottom: true})
  })
  s.box(-0.38, 0.17, d / 2 + 0.16, 0.36, 0.025, 0.1, C.woodLight, {bottom: true})
  for (const x of [-0.52, -0.24]) s.box(x, 0, d / 2 + 0.16, 0.03, 0.17, 0.08, C.woodDark)
  plaque(s, top, 0.62, d / 2 + 0.125, 0.52)
  return s
}
const clampTo = (v: number, most: number): number => Math.max(-most, Math.min(most, v))
