import {Shape, shade, type Vec} from '../kit.ts'
import {ball, peg, shed, stack, tube} from './bits.ts'
import {beam, C, carved, decal, disc, flat, roof, stick, turned, variants, walls, wheel, windows} from './tools.ts'

const YARD = '#b3a78f'

/** Hałda: niski, nierówny stożek */
const heap = (s: Shape, x: number, z: number, r: number, h: number, dark: string, light: string, seed = 1): Shape =>
  s.add(
    carved(
      new Shape().lathe(
        0,
        0,
        0,
        [
          [r, 0],
          [r * 0.55, h * 0.62],
          [0, h]
        ],
        [dark, light],
        6,
        seed
      ),
      r * 0.09,
      seed
    ),
    x,
    0.02,
    z
  )

const logs = (s: Shape, x: number, z: number, rows: readonly number[], r: number, length: number, along: 'x' | 'z'): Shape => {
  for (const [row, n] of rows.entries()) {
    for (let i = 0; i < n; i++) {
      const k = (i - (n - 1) / 2) * r * 2.02
      const y = r + row * r * 1.75
      s.barrel(along === 'z' ? x + k : x, y, along === 'x' ? z + k : z, r, length, (i + row) % 2 ? '#8a5a34' : '#7a4d2c', {
        along,
        sides: 6,
        cap: '#edc88c'
      })
    }
  }
  return s
}

// --- Fabryki ---

/** Fabryka meblościanek: przed halą stoi jej największy wyrób, z telewizorem i kryształami */
export const stolarnia = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, YARD)
  const wall = v ? '#e5c98f' : '#cfd8c4'
  const z = -0.42
  walls(s, 0, 0, z, 1.8, 0.5, 0.9, wall)
  // Dach pilasty: szyby w pionie, blacha w skosie
  for (let i = 0; i < 3; i++) {
    const l = -0.9 + i * 0.6
    const r = l + 0.6
    const n = z - 0.45
    const f = z + 0.45
    s.tri([l, 0.5, f], [r, 0.5, f], [l, 0.84, f], wall).tri([r, 0.5, n], [l, 0.5, n], [l, 0.84, n], wall)
    s.quad([r, 0.5, f], [r, 0.5, n], [l, 0.84, n], [l, 0.84, f], v ? '#7a3b35' : '#4d5566')
    s.quad([l, 0.5, n], [l, 0.5, f], [l, 0.84, f], [l, 0.84, n], '#8fc0d6', 1)
  }
  windows(s, 1, 0.9, [z - 0.24, z + 0.05], [0.28], 0.2, 0.2, random)
  windows(s, 2, 0.87, [-0.6, -0.2, 0.2, 0.6], [0.28], 0.24, 0.2, random)
  stack(s, 0.76, -0.76, 0.085, 1.3)

  const wood = v ? '#8f4a24' : '#7d3f1e'
  const door = shade(wood, 1.35)
  const front = 0.4
  const g = front + 0.11
  s.box(0, 0.03, front, 1.62, 0.86, 0.22, wood, {top: shade(wood, 1.5)})
  for (const x of [-0.6, 0.6]) {
    for (const k of [-0.095, 0.095]) decal(s, 0, x + k, 0.55, g, 0.17, 0.56, door)
    decal(s, 0, x, 0.14, g, 0.36, 0.13, door)
    for (const k of [-0.03, 0.03]) decal(s, 0, x + k, 0.52, g, 0.018, 0.09, C.gold, 0, 0.012)
  }
  // Witryna na kryształy świeci, w środku telewizor
  decal(s, 0, 0, 0.7, g, 0.72, 0.22, '#ffe6a6', 1)
  for (let i = 0; i < 5; i++)
    decal(s, 0, -0.26 + i * 0.13, 0.665 + (i % 2) * 0.02, g, 0.06, 0.1 + (i % 2) * 0.04, i % 2 ? '#b7e4f2' : '#f7fbff', 0, 0.012)
  decal(s, 0, 0, 0.36, g, 0.72, 0.32, shade(wood, 0.6))
  s.box(-0.08, 0.24, g + 0.03, 0.38, 0.25, 0.1, '#3a3a44')
  decal(s, 0, -0.11, 0.37, g + 0.08, 0.26, 0.18, '#7fb8d8', 1)
  decal(s, 0, 0.27, 0.34, g, 0.09, 0.16, C.red, 0, 0.012)
  decal(s, 0, 0, 0.11, g, 0.72, 0.08, door)
  // Na górze serwetka i flakon
  s.box(-0.5, 0.89, front, 0.3, 0.015, 0.2, C.white)
  s.cylinder(-0.5, 0.9, front, 0.045, 0.16, '#3f7fc0', {sides: 5, r2: 0.07, top: C.black})
  s.box(0.45, 0.89, front, 0.36, 0.1, 0.18, '#c9a06a')

  logs(s, -0.62, 0.75, [3, 2], 0.075, 0.56, 'x')
  for (let i = 0; i < 3; i++) s.box(0.55, i * 0.065, 0.78, 0.66 - i * 0.05, 0.055, 0.2, i % 2 ? '#e3bd83' : '#d5a765')
  peg(s, 0.02, 0, 0.8, 0.3, C.blue)
  return s
})

/** Pieróg stojący na zgięciu, z karbowaną falbanką i skwarkami */
function pierog(r: number): Shape {
  const s = new Shape()
  const n = 9
  const dough = '#f3cf86'
  const edge = '#c98f42'
  const rim = (i: number): Vec => {
    const a = (i / n) * Math.PI
    const k = i % 2 ? 1.04 : 0.9
    return [Math.cos(a) * r * k, Math.sin(a) * r * 0.86 * k, (i % 2 ? 0.05 : -0.05) * r]
  }
  const seam = (i: number, side: number): Vec => {
    const a = (i / n) * Math.PI
    return [Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.62, side * r * 0.1]
  }
  for (const side of [1, -1]) {
    const top: Vec = [0, r * 0.3, side * r * 0.4]
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [rim(i), rim(i + 1), seam(i + 1, side), seam(i, side)]
      const pick = i % 2 ? dough : '#f8dca0'
      if (side > 0) s.quad(a, b, c, d, i % 2 ? edge : '#e6b566').tri(d, c, top, pick)
      else s.quad(b, a, d, c, i % 2 ? edge : '#e6b566').tri(c, d, top, pick)
    }
    const [p, q] = [seam(0, side), seam(n, side)]
    if (side > 0) s.tri(q, p, top, edge)
    else s.tri(p, q, top, edge)
  }
  for (const [x, y] of [
    [-0.32, 0.3],
    [0.08, 0.36],
    [0.34, 0.2],
    [-0.06, 0.14]
  ] as const)
    ball(s, x * r, y * r - 0.02, r * (0.33 - Math.abs(x) * 0.4), r * 0.07, '#a85a24', 4)
  return s
}

/** Pierogarnia: hala jak hala, ale na dachu leży pieróg wielkości autobusu, już na widelcu */
export const pierogarnia = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, YARD)
  const z = -0.26
  const f = z + 0.55
  const accent = v ? C.green : C.red
  s.box(-0.1, 0, z, 1.6, 0.56, 1.1, '#f7ecd2', {top: '#c9c4ba'})
  s.box(-0.1, 0.56, f - 0.02, 1.6, 0.06, 0.05, accent)
  s.box(-0.1, 0.56, z - 0.53, 1.6, 0.06, 0.05, accent)
  decal(s, 0, -0.1, 0.44, f, 1.6, 0.09, accent)
  windows(s, 0, f, [-0.72, -0.44, -0.16], [0.26], 0.2, 0.2, random, {frame: C.white, lit: 1})
  windows(s, 1, 0.7, [z - 0.3, z, z + 0.3], [0.28], 0.18, 0.18, random)
  windows(s, 3, 0.9, [z - 0.3, z, z + 0.3], [0.28], 0.18, 0.18, random)
  windows(s, 2, 0.83, [-0.5, 0, 0.5], [0.28], 0.26, 0.18, random)
  decal(s, 0, 0.36, 0.18, f, 0.34, 0.34, C.steelDark)
  s.box(0.36, 0, f + 0.1, 0.46, 0.09, 0.2, C.concrete)
  // Talerz, widelec i bohater dnia
  s.cylinder(-0.1, 0.57, z + 0.02, 0.62, 0.06, '#4f8fc7', {sides: 10, r2: 0.78, top: '#cfe0ef'})
  s.add(turned(pierog(0.74), -0.72), -0.1, 0.74, z + 0.3)
  beam(s, [0.42, 1.14, z + 0.2], [0.88, 1.62, z + 0.12], 0.07, 0.06, '#aeb9c8', {caps: true})
  beam(s, [0.3, 1.0, z + 0.22], [0.44, 1.16, z + 0.2], 0.05, 0.22, '#c9d0da', {caps: true})
  for (const k of [-0.075, 0, 0.075]) beam(s, [0.31 + k, 1.01 - k, z + 0.22], [0.2 + k, 0.88 - k, z + 0.24], 0.035, 0.035, '#c9d0da')
  // Silos z mąką
  s.cylinder(0.83, 0, z - 0.32, 0.14, 0.86, '#eef0f3', {sides: 7})
  s.cylinder(0.83, 0.86, z - 0.32, 0.16, 0.16, accent, {sides: 7, r2: 0})
  // Babcia nadzoruje linię produkcyjną
  peg(s, -0.36, 0, 0.62, 0.42, v ? '#7a4aa0' : '#2f6f9c')
  s.lathe(
    -0.36,
    0.3,
    0.62,
    [
      [0.085, 0],
      [0.09, 0.09],
      [0, 0.16]
    ],
    accent,
    5
  )
  decal(s, 0, -0.36, 0.17, 0.7, 0.1, 0.17, C.white)
  s.barrel(-0.18, 0.2, 0.7, 0.028, 0.24, '#d5a765', {sides: 5})
  for (let i = 0; i < 2; i++) s.box(0.62, i * 0.1, 0.62, 0.24 - i * 0.04, 0.1, 0.2, i ? '#e8d9b8' : '#f3e6c8')
  s.box(0.25, 0, 0.8, 0.3, 0.1, 0.2, C.wood, {top: '#f7dfa6'})
  return s
})

/** Huta: wielki piec, trzy kominy, hala i rozlana surówka, która świeci nocą */
export const huta = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 2.94, 2.94, '#857b78')
  const brick = v ? '#a8503a' : '#8f6a5c'
  const z = -0.72
  walls(s, 0.42, 0, z, 1.9, 0.76, 1, brick)
  roof(s, 0.42, 0.76, z, 2, 0.3, 1.1, C.steelDark, {wall: brick})
  // Nadstawka z oknami, przez którą widać, że w środku się pali
  s.box(0.42, 0.95, z, 1.5, 0.2, 0.3, '#ffb14a', {glow: 1, top: C.steelDark})
  roof(s, 0.42, 1.13, z, 1.6, 0.1, 0.42, '#3a414f')
  windows(s, 0, z + 0.5, [-0.3, 0.06, 0.42, 0.78, 1.14], [0.42], 0.2, 0.34, random, {glass: '#f0a040', lit: 0.8})
  windows(s, 1, 1.37, [z - 0.25, z + 0.25], [0.4], 0.24, 0.34, random, {glass: '#f0a040'})
  windows(s, 2, 1.22, [-0.1, 0.42, 0.94], [0.4], 0.26, 0.3, random, {lit: 0.5})
  for (const [i, x] of [-0.36, 0.3, 0.96].entries()) stack(s, x, -1.3, 0.14, 2.1 + (i % 2) * 0.3, brick, 5)

  // Wielki piec z pierścieniami, nagrzewnicami i skośnym wyciągiem
  const px = -0.92
  const pz = 0.02
  s.lathe(
    px,
    0,
    pz,
    [
      [0.36, 0],
      [0.35, 0.28],
      [0.29, 0.38],
      [0.33, 0.74],
      [0.19, 1.34],
      [0, 1.6]
    ],
    ['#6f4a42', '#ff9a3a', '#7d5a50', '#9a6a5c', C.steel],
    6
  )
  s.cylinder(px, 0.72, pz, 0.36, 0.05, C.yellow, {sides: 6})
  for (const [i, dz] of [-0.55, -0.9].entries()) {
    s.lathe(
      -1.12 + i * 0.05,
      0,
      dz,
      [
        [0.14, 0],
        [0.14, 0.84],
        [0, 1]
      ],
      ['#7f8794', '#b4bcc8'],
      6
    )
  }
  tube(
    s,
    [
      [px, 1.42, pz],
      [px - 0.04, 1.6, pz - 0.3],
      [-1.1, 0.96, -0.56]
    ],
    0.05,
    C.steel,
    4
  )
  beam(s, [px + 0.1, 1.42, pz + 0.1], [0.1, 0.04, 1.12], 0.16, 0.05, C.steelDark)
  s.box(-0.36, 0.72, 0.6, 0.17, 0.12, 0.13, C.yellow)
  // Surówka płynie rynną do kadzi
  flat(s, -0.42, 0.02, 0.03, 0.7, 0.1, '#ff8a2a', 1)
  flat(s, -0.1, 0.022, 0.24, 0.1, 0.5, '#ffb347', 1)
  s.cylinder(-0.1, 0, 0.56, 0.15, 0.22, C.steelDark, {sides: 7, r2: 0.18, top: '#ffb347'})
  disc(s, -0.1, 0.225, 0.56, 0.14, '#ffc25a', 7, 0.14, 1)

  heap(s, 0.62, 0.86, 0.34, 0.36, '#383642', '#55535f', 2)
  heap(s, 1.12, 0.62, 0.28, 0.3, '#9c4028', '#c9643a', 5)
  // Stal na wysyłkę: kręgi i szyny
  for (const x of [-1.05, -0.72]) s.barrel(x, 0.13, 1.16, 0.13, 0.2, '#aab4c2', {sides: 6, cap: '#5d6673'})
  for (let i = 0; i < 2; i++) s.box(1, i * 0.06, 1.24, 0.7, 0.055, 0.2 - i * 0.05, i % 2 ? '#8d97a5' : '#a9b3c0')
  return s
})

/** Pracownia bursztynu: na dachu bryła z komarem, który podnosi cenę */
export const jubiler = variants(2, (v, random) => {
  const s = new Shape()
  const wall = v ? '#f6e7cf' : '#e8dff0'
  const z = -0.08
  flat(s, 0, 0.006, 0, 0.98, 0.98, '#d8cdb8')
  s.box(0, 0, z, 0.8, 0.08, 0.68, '#a59a90')
  s.box(0, 0.08, z, 0.72, 0.46, 0.6, wall)
  s.box(0, 0.54, z, 0.82, 0.07, 0.7, C.navy, {top: '#33496f'})
  const f = z + 0.3
  decal(s, 0, -0.19, 0.29, f, 0.24, 0.26, '#ffd98a', 1)
  decal(s, 0, 0.19, 0.29, f, 0.24, 0.26, '#ffd98a', 1)
  decal(s, 0, 0, 0.22, f, 0.1, 0.27, C.navy)
  for (const x of [-0.24, -0.15, 0.14, 0.23]) ball(s, x, 0.17, f + 0.02, 0.028, '#f0941f', 4)
  for (const x of [-0.35, -0.065, 0.065, 0.35]) s.box(x, 0.08, f + 0.04, 0.045, 0.46, 0.045, C.white)
  windows(s, 1, 0.36, [z], [0.3], 0.2, 0.2, random)
  windows(s, 3, 0.36, [z], [0.3], 0.2, 0.2, random)
  windows(s, 2, 0.38, [-0.18, 0.18], [0.3], 0.16, 0.2, random)
  s.cylinder(0, 0.61, z, 0.2, 0.05, C.gold, {sides: 7})
  const gem = new Shape()
  const color = ['#d9780f', '#f39a1c', '#ffb938', '#ffd169']
  gem.lathe(
    0,
    0,
    0,
    [
      [0.17, 0],
      [0.31, 0.17],
      [0.27, 0.36],
      [0.13, 0.5],
      [0, 0.52]
    ],
    color,
    7
  )
  for (let i = 0; i < gem.fx.length; i += 4) gem.fx[i] = 127
  s.add(carved(gem, 0.03, v + 3), 0, 0.64, z)
  // Komar od frontu, wielki, bo i cena jest wielka
  const m = z + 0.29
  beam(s, [-0.02, 0.86, m], [0.05, 0.98, m - 0.05], 0.035, 0.035, '#3a1d0c', {caps: true})
  stick(s, [-0.02, 0.86, m], [-0.09, 0.8, m + 0.03], 0.009, '#3a1d0c')
  for (const k of [-1, 1]) {
    s.tri([0.02, 0.92, m + 0.012], [0.05 + k * 0.13, 0.98 - k * 0.06, m], [0.07 + k * 0.05, 1.05 - k * 0.03, m - 0.03], '#fff3cf')
    for (const t of [0, 0.05]) stick(s, [t, 0.88 + t, m + 0.01], [t + k * 0.11, 0.8 + t, m + 0.03], 0.007, '#3a1d0c')
  }
  return s
})

// --- Wydobycie ---

/** Tartak: kłody z jednej strony, deski z drugiej, piła pośrodku */
export const wyrab = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, '#c2a474')
  const z = -0.3
  for (const x of [-0.42, 0.72]) for (const k of [-0.36, 0.36]) s.box(x, 0, z + k, 0.06, 0.56, 0.06, C.woodDark)
  walls(s, 0.15, 0, z - 0.38, 1.2, 0.56, 0.02, C.wood)
  roof(s, 0.15, 0.56, z, 1.34, 0.36, 0.98, v ? '#a8432f' : '#5f7a52', {wall: C.woodLight})
  // Traki przecinają kłodę na pół; piła jest większa od traktu, bo ma być ją widać
  s.box(0.15, 0, z + 0.2, 0.95, 0.16, 0.2, '#5d6673')
  s.barrel(0.0, 0.25, z + 0.2, 0.09, 0.8, '#8a5a34', {sides: 6, cap: '#edc88c'})
  const blade = new Shape()
  for (let i = 0; i < 12; i++) {
    const at = (k: number, r: number): Vec => [Math.cos((k / 12) * Math.PI * 2) * r, Math.sin((k / 12) * Math.PI * 2) * r, 0]
    const lift = (p: Vec, d: number): Vec => [p[0], p[1], d]
    const [a, b] = [at(i, i % 2 ? 0.27 : 0.19), at(i + 1, i % 2 ? 0.19 : 0.27)]
    blade
      .tri([0, 0, 0.012], lift(a, 0.012), lift(b, 0.012), i % 2 ? '#9fabb9' : '#7f8b9b')
      .tri([0, 0, -0.012], lift(b, -0.012), lift(a, -0.012), '#aab4c0')
  }
  decal(blade, 0, 0, 0, 0.012, 0.09, 0.09, C.red)
  s.add(blade, 0.32, 0.34, z + 0.5)
  logs(s, -0.6, 0.52, [4, 3, 2], 0.095, 0.62, 'z')
  // Deski na przekładkach
  for (let i = 0; i < 4; i++) s.box(0.5, 0.02 + i * 0.075, 0.44, 0.7, 0.05, 0.22, i % 2 ? '#edc88c' : '#dcb06c')
  for (let i = 0; i < 3; i++) s.box(0.5, 0.02 + i * 0.075, 0.76, 0.7, 0.05, 0.22, i % 2 ? '#dcb06c' : '#edc88c')
  heap(s, 0.02, 0.62, 0.2, 0.2, '#e0b76c', '#f0cf8e', 3)
  walls(s, -0.72, 0, z - 0.22, 0.42, 0.36, 0.4, '#d9c9a4')
  shed(s, -0.72, 0, z - 0.22, 0.5, 0.48, 0.36, 0.48, '#8d4a36')
  windows(s, 0, z - 0.02, [-0.78], [0.2], 0.14, 0.14, random, {frame: C.white, lit: 1})
  peg(s, -0.05, 0, 0.2, 0.3, '#3f6b3a')
  for (const x of [-0.86, -0.36]) s.cylinder(x, 0, 0.9, 0.07, 0.1, '#8a5a34', {sides: 6, top: '#edc88c'})
  return s
})

/** Kopalnia węgla: wieża szybowa z dwoma kołami, hałda i orkiestra dęta w czakach */
export const kopalnia = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, '#8f867f')
  const steel = v ? '#3f6f5a' : '#a83f34'
  const x = -0.3
  const z = -0.36
  // Wieża na czterech nogach i zastrzał do maszynowni
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    beam(s, [x + a * 0.24, 0, z + b * 0.24], [x + a * 0.13, 1.5, z + b * 0.13], 0.055, 0.055, steel)
  for (const y of [0.5, 0.95]) {
    const k = 0.24 - (y / 1.5) * 0.11
    for (const side of [-1, 1]) {
      beam(s, [x - k, y, z + side * k], [x + k, y, z + side * k], 0.035, 0.035, steel)
      beam(s, [x - k - 0.02, y - 0.42, z + side * (k + 0.02)], [x + k, y, z + side * k], 0.028, 0.028, steel)
    }
  }
  for (const b of [-0.1, 0.1]) beam(s, [x + 0.12, 1.46, z + b], [x + 0.84, 0.42, z + b], 0.055, 0.055, steel)
  s.box(x, 1.48, z, 0.44, 0.05, 0.4, C.steelDark, {bottom: true})
  for (const b of [-0.1, 0.1]) {
    // Koło szybowe: obręcz i szprychy w jednym, na przemian jasne i ciemne kliny
    s.barrel(x + 0.02, 1.72, z + b, 0.24, 0.05, C.black, {along: 'z', sides: 9, cap: '#d9dee6'})
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + 0.3
      const [c, n] = [Math.cos(a), Math.sin(a)]
      const at = (r: number, w: number, k: number): Vec => [x + 0.02 + c * r - n * w, 1.72 + n * r + c * w, z + b + k * 0.03]
      s.quad(at(-0.2, -0.014, 1), at(0.2, -0.014, 1), at(0.2, 0.014, 1), at(-0.2, 0.014, 1), C.black)
      s.quad(at(0.2, -0.014, -1), at(-0.2, -0.014, -1), at(-0.2, 0.014, -1), at(0.2, 0.014, -1), C.black)
    }
  }
  walls(s, x, 0, z, 0.42, 0.4, 0.42, C.brick)
  flat(s, x, 0.4, z, 0.42, 0.42, C.steelDark)
  // Maszynownia
  walls(s, 0.62, 0, z, 0.56, 0.44, 0.72, C.brick)
  roof(s, 0.62, 0.44, z, 0.62, 0.22, 0.8, C.steelDark, {along: 'z', wall: C.brick})
  windows(s, 0, z + 0.36, [0.5, 0.74], [0.25], 0.13, 0.22, random, {frame: C.cream, lit: 1})
  windows(s, 1, 0.9, [z - 0.18, z + 0.18], [0.24], 0.16, 0.22, random, {frame: C.cream})
  stack(s, 0.8, -0.86, 0.08, 1.15)
  // Taśmociąg na hałdę
  beam(s, [x, 0.36, z + 0.2], [-0.5, 0.52, 0.44], 0.12, 0.06, C.yellow)
  stick(s, [-0.46, 0, 0.3], [-0.46, 0.46, 0.3], 0.022, C.steelDark)
  heap(s, -0.56, 0.6, 0.34, 0.4, '#33313c', '#4e4c58', 4)
  // Orkiestra dęta gra za darmo
  for (let i = 0; i < 3; i++) {
    const px = 0.14 + i * 0.26
    const pz = 0.64 + (i % 2) * 0.12
    peg(s, px, 0, pz, 0.36, '#2a2a34')
    s.box(px, 0.33, pz, 0.075, 0.06, 0.075, C.black)
    s.cylinder(px, 0.39, pz, 0.035, 0.11, i === 1 ? C.red : C.white, {sides: 3, r2: 0})
    s.cylinder(px + 0.02, 0.14, pz + 0.09, 0.015, 0.16, '#f0b83a', {sides: 4, r2: 0.075, top: '#a8741a'})
  }
  return s
})

/** Kopalnia rudy: rudy krater z tarasami, a w nim koparka większa od miasta */
export const odkrywka = variants(2, v => {
  const s = new Shape()
  const earth = v ? ['#b8653c', '#a8532f', '#c9774a'] : ['#a85236', '#96452c', '#bf6a44']
  const terrace = new Shape().lathe(
    0,
    0,
    0,
    [
      [0.94, 0],
      [0.88, 0.24],
      [0.74, 0.27],
      [0.69, 0.14],
      [0.55, 0.13],
      [0.5, 0.03],
      [0, 0.02]
    ],
    ['#8f9a4c', '#c9a86a', earth[0]!, earth[2]!, earth[1]!, earth[0]!],
    12
  )
  s.add(carved(terrace, 0.016, v + 2))
  // Koparka na gąsienicach
  const e = new Shape()
  for (const k of [-0.1, 0.1]) e.box(0, 0, k, 0.32, 0.09, 0.07, C.black, {taper: 0.85, top: C.steelDark})
  e.box(-0.02, 0.09, 0, 0.28, 0.13, 0.22, C.yellow)
  e.box(0.05, 0.22, 0.05, 0.13, 0.11, 0.11, '#7fb0c6', {top: C.yellow, taper: 0.85})
  e.box(-0.13, 0.22, 0, 0.09, 0.06, 0.2, C.steelDark)
  beam(e, [0.08, 0.2, -0.05], [0.34, 0.5, -0.05], 0.05, 0.06, C.yellow)
  beam(e, [0.33, 0.51, -0.05], [0.53, 0.26, -0.05], 0.045, 0.05, '#e0a516')
  e.box(0.52, 0.15, -0.05, 0.13, 0.12, 0.14, C.steelDark, {taper: 1.2, bottom: true})
  s.add(e, -0.2, 0.03, 0.05, 0.5, 1.15)
  // Wywrotka zjeżdża po rampie
  const t = new Shape()
  t.box(0.13, 0.07, 0, 0.12, 0.15, 0.17, C.blue).box(-0.06, 0.09, 0, 0.26, 0.11, 0.2, C.steel, {taper: 1.12, top: '#c9643a'})
  decal(t, 1, 0.19, 0.17, 0, 0.13, 0.07, C.glass, 1)
  for (const x of [0.12, -0.1]) t.barrel(x, 0.06, 0, 0.06, 0.2, C.black, {along: 'z', sides: 6, cap: C.steel})
  s.add(t, 0.28, 0.035, 0.32, 2.4)
  heap(s, 0.3, -0.2, 0.17, 0.2, '#8f3d2a', '#c9643a', 6)
  // Na krawędzi budka z tabliczką i dumny mieszkaniec
  s.box(0.6, 0.24, -0.6, 0.24, 0.2, 0.2, '#e8d9b8', {top: C.red})
  decal(s, 0, 0.6, 0.35, -0.5, 0.1, 0.1, C.glass, 1)
  peg(s, -0.62, 0.26, -0.5, 0.28, C.blue)
  for (let i = 0; i < 5; i++) {
    const a = 1.2 + i * 0.35
    s.box(Math.cos(a) * 0.82, 0.25, Math.sin(a) * 0.82, 0.03, 0.13, 0.03, i % 2 ? C.white : C.red)
  }
  return s
})

/** Kombajn Bizon rocznik 1978, z przodu motowidło na całe podwórko */
function bizon(): Shape {
  const s = new Shape()
  const body = '#d8432f'
  s.box(-0.04, 0.13, 0, 0.44, 0.2, 0.24, body, {top: '#b8352a'})
  s.box(-0.2, 0.33, 0, 0.2, 0.07, 0.2, '#e9ded0')
  s.box(0.12, 0.33, 0, 0.15, 0.14, 0.2, C.glass, {top: C.white, taper: 0.9})
  s.box(-0.3, 0.16, 0, 0.1, 0.12, 0.2, '#e9ded0')
  for (const k of [-1, 1] as const) {
    wheel(s, 0.1, 0.11, k * 0.15, 0.11, 0.06, k, C.black, C.yellow, 7)
    wheel(s, -0.22, 0.07, k * 0.12, 0.07, 0.05, k, C.black, C.yellow, 6)
  }
  beam(s, [0.16, 0.18, 0], [0.33, 0.07, 0], 0.18, 0.08, body)
  s.box(0.36, 0.02, 0, 0.09, 0.07, 0.6, body)
  // Motowidło
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    beam(
      s,
      [0.42 + Math.cos(a) * 0.08, 0.14 + Math.sin(a) * 0.08, -0.29],
      [0.42 + Math.cos(a) * 0.08, 0.14 + Math.sin(a) * 0.08, 0.29],
      0.02,
      0.02,
      C.yellow
    )
  }
  beam(s, [-0.08, 0.36, 0.1], [-0.3, 0.44, 0.34], 0.05, 0.05, C.yellow, {caps: true})
  return s
}

export const kombajn = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, '#c9b06f')
  // Stodoła, dom i silos wokół podwórka
  const red = v ? '#7a5a3a' : '#a83f34'
  walls(s, -0.42, 0, -0.56, 0.96, 0.46, 0.66, red)
  roof(s, -0.42, 0.46, -0.56, 1.06, 0.42, 0.78, '#6b6470', {wall: red})
  decal(s, 0, -0.42, 0.2, -0.23, 0.34, 0.4, shade(red, 0.7))
  for (const k of [-1, 1]) beam(s, [-0.42 - 0.15 * k, 0.02, -0.21], [-0.42 + 0.15 * k, 0.38, -0.21], 0.025, 0.025, C.white)
  decal(s, 0, -0.74, 0.24, -0.23, 0.13, 0.13, C.glass, 1)
  decal(s, 0, -0.1, 0.24, -0.23, 0.13, 0.13, C.glass, 1)
  walls(s, 0.62, 0, -0.62, 0.52, 0.34, 0.5, '#f7f0dc')
  roof(s, 0.62, 0.34, -0.62, 0.6, 0.3, 0.6, '#b8452f', {wall: '#f7f0dc'})
  windows(s, 0, -0.37, [0.5, 0.76], [0.19], 0.12, 0.13, random, {frame: C.blue, lit: 1})
  s.cylinder(0.24, 0, -0.76, 0.13, 0.86, '#c9d0d8', {sides: 7})
  s.cylinder(0.24, 0.86, -0.76, 0.14, 0.14, '#8d97a5', {sides: 7, r2: 0})
  // Łan, z którego kombajn zdążył już skosić pas
  for (let i = 0; i < 7; i++) {
    const long = i < 4 ? 0.62 : 1.34
    s.box(-0.94 + long / 2, 0, 0.06 + i * 0.135, long, 0.15, 0.1, '#d79f3c', {taper: 1, taperZ: 0.7, top: i % 2 ? '#efc55c' : '#f7d67a'})
  }
  s.add(bizon(), 0.36, 0.01, 0.24, Math.PI, 1.25)
  for (const [x, z] of [
    [0.82, 0.62],
    [0.7, 0.84]
  ] as const)
    s.barrel(x, 0.1, z, 0.1, 0.17, '#e3b85a', {sides: 7, cap: '#f3d68c'})
  for (let i = 0; i < 3; i++) {
    const x = 0.24 + i * 0.13
    const z = -0.2 + (i % 2) * 0.1
    s.box(x, 0.02, z, 0.06, 0.05, 0.04, i % 2 ? '#fbf7ea' : '#b8642f', {taper: 0.7}).box(
      x + 0.03,
      0.055,
      z,
      0.022,
      0.04,
      0.022,
      i % 2 ? '#fbf7ea' : '#b8642f',
      {top: C.red}
    )
  }
  return s
})

/** Poławiacze: chata na palach, cztery wodery na sznurku i jedna latarka */
export const polawiacz = variants(2, (v, random) => {
  const s = new Shape()
  const wood = v ? '#6f8f9c' : '#b0793f'
  disc(s, 0, 0.006, 0, 0.49, '#e3cb8f', 9)
  for (const x of [-0.36, 0.12]) for (const z of [-0.38, -0.04]) s.box(x, 0, z, 0.04, 0.16, 0.04, C.woodDark)
  s.box(-0.12, 0.14, -0.19, 0.62, 0.035, 0.52, C.woodLight, {bottom: true})
  walls(s, -0.14, 0.17, -0.23, 0.46, 0.28, 0.34, wood)
  roof(s, -0.14, 0.45, -0.23, 0.56, 0.22, 0.44, v ? '#a8432f' : '#4d6a5c', {wall: wood})
  windows(s, 0, -0.06, [-0.26], [0.32], 0.1, 0.11, random, {frame: C.white, lit: 1})
  decal(s, 0, -0.06, 0.28, -0.06, 0.11, 0.2, '#3a2a20')
  windows(s, 1, 0.09, [-0.23], [0.32], 0.12, 0.11, random, {frame: C.white})
  beam(s, [-0.06, 0.15, 0.04], [-0.06, 0.02, 0.2], 0.13, 0.025, C.woodLight)
  // Wodery schną zawsze parami i zawsze tyłem do wiatru
  for (const x of [-0.42, 0.42]) stick(s, [x, 0, 0.3], [x, 0.44, 0.3], 0.018, C.woodDark)
  stick(s, [-0.42, 0.42, 0.3], [0.42, 0.42, 0.3], 0.008, C.black)
  for (let i = 0; i < 4; i++) {
    const x = -0.3 + i * 0.2
    s.box(x, 0.28, 0.3, 0.11, 0.13, 0.05, '#4f7a4a', {bottom: true})
    for (const k of [-0.03, 0.03]) {
      s.box(x + k, 0.13, 0.3, 0.042, 0.16, 0.045, '#5d8a55')
      s.box(x + k, 0.09, 0.315, 0.045, 0.05, 0.08, '#2f4a38', {bottom: true})
    }
  }
  s.box(0.34, 0.17, -0.02, 0.05, 0.1, 0.05, C.yellow, {glow: 1})
  s.box(0.34, 0, -0.02, 0.1, 0.17, 0.1, C.wood)
  for (const [x, z, r] of [
    [0.28, -0.26, 0.055],
    [0.38, -0.2, 0.04],
    [0.3, -0.14, 0.035],
    [-0.32, 0.14, 0.04],
    [0.14, 0.14, 0.035]
  ] as const)
    ball(s, x, 0, z, r, ['#c96a12', '#f0941f', '#ffc04a'], 5)
  return s
})
