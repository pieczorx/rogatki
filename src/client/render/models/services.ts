import {Shape, shade, type Vec} from '../kit.ts'
import {bench, clock, flag, lamp, peg} from './bits.ts'
import {treeShape} from './nature.ts'
import {beam, C, decal, disc, flat, stick, turned, under, variants, walls, wheel, windows} from './tools.ts'

/** Alejki, staw z kaczkami, altana i drzewa po rogach */
export const park = variants(2, v => {
  const s = new Shape()
  const m = v ? -1 : 1
  flat(s, 0, 0.006, 0, 1.96, 1.96, C.lawn)
  flat(s, 0, 0.012, 0, 0.2, 1.96, C.path)
  flat(s, 0, 0.014, 0.05, 1.96, 0.18, C.path)
  disc(s, m * 0.52, 0.018, 0.55, 0.42, '#d9cfae', 9, 0.36)
  disc(s, m * 0.52, 0.026, 0.55, 0.36, C.water, 9, 0.3)
  for (const [i, [x, z]] of (
    [
      [0.4, 0.5],
      [0.62, 0.62],
      [0.66, 0.42]
    ] as const
  ).entries()) {
    const duck = new Shape()
    duck.box(0, 0.02, 0, 0.13, 0.055, 0.075, i ? '#fbf7ea' : '#8a6a4a', {taper: 0.7})
    duck.box(0.06, 0.06, 0, 0.05, 0.065, 0.045, i ? '#fbf7ea' : '#1f7a4c')
    duck
      .tri([0.085, 0.075, 0.02], [0.13, 0.08, 0], [0.085, 0.1, 0], '#f39a1f')
      .tri([0.085, 0.075, -0.02], [0.085, 0.1, 0], [0.13, 0.08, 0], '#f39a1f')
    s.add(duck, m * x, 0.01, z, i * 2 + v)
  }
  // Altana z orkiestrą, gdy akurat gra
  const ax = -m * 0.5
  const az = 0.56
  s.cylinder(ax, 0, az, 0.27, 0.06, C.concrete, {sides: 6})
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    stick(
      s,
      [ax + Math.cos(a) * 0.23, 0.06, az + Math.sin(a) * 0.23],
      [ax + Math.cos(a) * 0.23, 0.36, az + Math.sin(a) * 0.23],
      0.016,
      C.white
    )
  }
  s.lathe(
    ax,
    0.35,
    az,
    [
      [0, 0],
      [0.32, 0],
      [0, 0.22]
    ],
    v ? '#3f7f78' : '#b8452f',
    6
  )
  s.add(treeShape('lisciaste', 2), -0.62, 0, -0.55, 0, 0.95)
  s.add(treeShape('brzoza', 3), -0.26, 0, -0.76, 1, 0.9)
  s.add(treeShape('lisciaste', 5), 0.6, 0, -0.6, 2, 0.9)
  s.add(treeShape('krzak', v + 2), 0.25, 0, -0.3, 0, 0.8)
  s.add(treeShape('krzak', v + 9), 0.78, 0, -0.16, 0, 0.7)
  bench(s, -0.55, -0.1)
  bench(s, 0.45, -0.1)
  lamp(s, 0.17, 0.24, 0.48)
  lamp(s, -0.17, -0.42, 0.48)
  return s
})

/** Stragany w paski, a nad wejściem skarpetki: trzy pary za dychę */
export const targ = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, '#b7b0a4')
  const paint = [C.red, C.blue, C.green, '#e58a1f', '#8a3b8a']
  for (const [i, [x, z]] of (
    [
      [-0.62, -0.62],
      [0.02, -0.62],
      [0.66, -0.62],
      [-0.62, 0.14],
      [0.66, 0.14]
    ] as const
  ).entries()) {
    const color = paint[(i + v * 2) % 5]!
    s.box(x, 0, z + 0.12, 0.5, 0.17, 0.2, C.wood)
    s.box(x - 0.12, 0.17, z + 0.12, 0.2, 0.06, 0.15, ['#e2352b', '#f3a72c', '#6aa53a', '#7b4aa0', '#f6d13a'][i]!)
    s.box(x + 0.12, 0.17, z + 0.12, 0.2, 0.05, 0.15, ['#f6d13a', '#5f9a3f', '#e88fa8', '#f7f5ee', '#c9502f'][i]!)
    for (const k of [-0.25, 0.25]) stick(s, [x + k, 0, z + 0.24], [x + k, 0.42, z + 0.24], 0.014, C.white)
    for (let j = 0; j < 4; j++) {
      const l = x - 0.29 + j * 0.145
      const r = l + 0.145
      const c = j % 2 ? C.white : color
      s.quad([l, 0.4, z + 0.31], [r, 0.4, z + 0.31], [r, 0.56, z + 0.02], [l, 0.56, z + 0.02], c)
      s.quad([r, 0.42, z - 0.25], [l, 0.42, z - 0.25], [l, 0.56, z + 0.02], [r, 0.56, z + 0.02], c)
    }
    under(s, x, 0.4, z + 0.03, 0.58, 0.54, shade(color, 0.6))
  }
  // Skarpetki wielkości człowieka, żeby było je widać z pociągu
  for (const x of [-0.46, 0.46]) stick(s, [x, 0, 0.86], [x, 0.78, 0.86], 0.022, C.woodDark)
  stick(s, [-0.46, 0.75, 0.86], [0.46, 0.75, 0.86], 0.01, C.black)
  for (let i = 0; i < 6; i++) {
    const x = -0.38 + i * 0.145
    const c = [C.red, C.blue, '#f0a51f'][Math.floor(i / 2)]!
    const z = 0.86
    const front = (a: Vec, b: Vec, d: Vec, e: Vec, color: string, lift: number): void => {
      s.quad([a[0], a[1], z + lift], [b[0], b[1], z + lift], [d[0], d[1], z + lift], [e[0], e[1], z + lift], color)
      s.quad([b[0], b[1], z - lift], [a[0], a[1], z - lift], [e[0], e[1], z - lift], [d[0], d[1], z - lift], color)
    }
    front([x - 0.045, 0.42, 0], [x + 0.03, 0.42, 0], [x + 0.03, 0.75, 0], [x - 0.045, 0.75, 0], c, 0.006)
    front([x - 0.045, 0.34, 0], [x + 0.09, 0.34, 0], [x + 0.09, 0.43, 0], [x - 0.045, 0.43, 0], shade(c, 0.75), 0.008)
  }
  for (let i = 0; i < 3; i++) peg(s, -0.2 + i * 0.24, 0, 0.36 + (i % 2) * 0.2, 0.3 + random() * 0.05, ['#2f5f9c', '#a8352a', '#5a7a3f'][i]!)
  return s
})

/** Tysiąclatka: rząd okien, sala gimnastyczna i wielka paprotka na klatce schodowej */
export const szkola = variants(2, (v, random) => {
  const s = new Shape()
  const wall = v ? '#f2dfae' : '#f3ece0'
  const accent = v ? '#3f8a9c' : '#d9663a'
  flat(s, 0, 0.006, 0, 1.96, 1.96, C.lawn)
  const z = -0.62
  const f = z + 0.25
  s.box(0, 0, z, 1.86, 1.02, 0.5, wall, {top: '#8f8f97'})
  for (const y of [0.09, 0.39, 0.69]) {
    // Pas pod oknami w kolorze, na jaki akurat była farba
    decal(s, 0, -0.42, y + 0.02, f, 0.96, 0.09, accent)
    decal(s, 0, 0.7, y + 0.02, f, 0.4, 0.09, accent)
  }
  windows(s, 0, f, [-0.82, -0.62, -0.42, -0.22, -0.02, 0.6, 0.8], [0.24, 0.54, 0.84], 0.15, 0.17, random, {lit: 0.6})
  windows(s, 2, 0.87, [-0.7, -0.35, 0, 0.35, 0.7], [0.24, 0.54, 0.84], 0.26, 0.15, random, {lit: 0.5})
  // Klatka schodowa ze szkła, a w niej paprotka na parapecie
  const x = 0.29
  s.box(x, 0, f + 0.05, 0.42, 1.12, 0.12, C.white)
  decal(s, 0, x, 0.7, f + 0.11, 0.34, 0.68, '#a9d3e2', 1)
  const g = f + 0.13
  s.box(x, 0.36, g + 0.02, 0.38, 0.03, 0.08, C.white)
  s.box(x, 0.39, g + 0.02, 0.13, 0.1, 0.07, '#c4603a', {taper: 1.25})
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.35
    const l = 0.58 - Math.abs(i - 4) * 0.05
    const bx = x
    const by = 0.48
    const tip: Vec = [bx + Math.sin(a) * l * 0.55, by + Math.cos(a) * l * 0.95, g + 0.03 + (i % 2) * 0.02]
    const mid: Vec = [bx + Math.sin(a) * l * 0.32, by + Math.cos(a) * l * 0.55, g + 0.03 + (i % 2) * 0.02]
    const nx = Math.cos(a) * 0.055
    const ny = -Math.sin(a) * 0.055
    s.quad([bx, by, g + 0.03], [mid[0] + nx, mid[1] + ny, mid[2]], tip, [mid[0] - nx, mid[1] - ny, mid[2]], i % 2 ? '#2f8a3f' : '#56b04a')
  }
  decal(s, 0, x, 0.15, f + 0.11, 0.26, 0.28, C.navy)
  s.box(x, 0, f + 0.2, 0.42, 0.05, 0.18, C.concrete)
  // Sala gimnastyczna o zapachu szatni
  walls(s, 0.62, 0, 0.12, 0.6, 0.52, 0.86, shade(wall, 0.96))
  s.quad([0.32, 0.52, 0.55], [0.92, 0.52, 0.55], [0.92, 0.52, -0.31], [0.32, 0.52, -0.31], '#8f8f97')
  windows(s, 3, -0.32, [-0.12, 0.12, 0.36], [0.36], 0.18, 0.14, random)
  windows(s, 0, 0.55, [0.44, 0.62, 0.8], [0.36], 0.13, 0.15, random)
  decal(s, 0, 0.62, 0.14, 0.55, 0.56, 0.1, accent)
  // Boisko z koszem bez siatki
  flat(s, -0.36, 0.012, 0.42, 1.06, 0.92, '#c4694a')
  for (const k of [-0.86, 0.14]) flat(s, k, 0.018, 0.42, 0.025, 0.84, C.white)
  for (const k of [0.01, 0.42, 0.83]) flat(s, -0.36, 0.018, k, 1, 0.025, C.white)
  stick(s, [-0.36, 0, 0.02], [-0.36, 0.42, 0.02], 0.018, C.steel)
  s.box(-0.36, 0.38, 0.03, 0.24, 0.16, 0.02, C.white, {bottom: true})
  decal(s, 0, -0.36, 0.44, 0.04, 0.09, 0.07, C.red)
  peg(s, -0.62, 0.01, 0.56, 0.24, C.blue)
  peg(s, -0.1, 0.01, 0.66, 0.24, C.red)
  stick(s, [-0.93, 0, -0.2], [-0.93, 0.86, -0.2], 0.014, C.white)
  flag(s, -0.92, 0.66, -0.2, 0.26, 0.18)
  // Tysiąc na dachu, bo tyle szkół miało powstać
  let at = -0.72
  for (const digit of [1, 0, 0, 0]) {
    if (digit) s.box(at, 1.02, z + 0.12, 0.06, 0.26, 0.05, C.red)
    else {
      for (const k of [-0.06, 0.06]) s.box(at + k, 1.02, z + 0.12, 0.05, 0.26, 0.05, C.red)
      s.box(at, 1.23, z + 0.12, 0.08, 0.05, 0.05, C.red)
      s.box(at, 1.02, z + 0.12, 0.08, 0.05, 0.05, C.red)
    }
    at += digit ? 0.15 : 0.2
  }
  return s
})

/** Pomnik Opóźnionego Pociągu: parowóz rwie się w górę, a zegar mówi swoje */
export const pomnik = variants(2, v => {
  const s = new Shape()
  const metal = v ? '#c79a3c' : '#5fa58c'
  const dark = shade(metal, 0.72)
  s.box(0, 0, 0, 0.96, 0.05, 0.9, '#cfc8bb')
  s.box(-0.04, 0.05, -0.08, 0.78, 0.07, 0.5, '#bdb5a8')
  s.box(-0.04, 0.12, -0.08, 0.68, 0.24, 0.34, '#8f8790', {taper: 0.94, top: '#a9a1aa'})
  decal(s, 0, -0.04, 0.25, 0.085, 0.3, 0.1, C.gold)
  const e = new Shape()
  e.box(0, 0, 0, 0.6, 0.025, 0.2, dark, {bottom: true})
  e.box(0.02, 0.09, 0, 0.5, 0.05, 0.16, dark)
  e.barrel(0.09, 0.2, 0, 0.088, 0.34, metal, {sides: 8, cap: dark})
  e.box(-0.17, 0.12, 0, 0.17, 0.22, 0.21, metal)
  e.box(-0.17, 0.34, 0, 0.22, 0.03, 0.25, dark, {bottom: true})
  for (const side of [0, 2] as const) decal(e, side, -0.17, 0.26, side ? -0.105 : 0.105, 0.09, 0.09, C.black)
  e.cylinder(0.2, 0.27, 0, 0.032, 0.13, dark, {sides: 5, r2: 0.05, top: C.black})
  e.cylinder(0.07, 0.27, 0, 0.04, 0.05, dark, {sides: 5, r2: 0.02})
  for (const x of [-0.16, 0, 0.16]) for (const k of [-1, 1] as const) wheel(e, x, 0.08, k * 0.095, 0.062, 0.03, k, dark, metal, 6)
  e.box(0.3, 0.03, 0, 0.08, 0.07, 0.19, C.red, {taper: 0.5})
  s.add(turned(e, 0, 0, 0.2), -0.06, 0.42, -0.02)
  beam(s, [-0.2, 0.33, -0.08], [-0.14, 0.42, -0.08], 0.14, 0.12, dark)
  beam(s, [0.14, 0.33, -0.08], [0.16, 0.48, -0.08], 0.14, 0.12, dark)
  const x = 0.32
  const z = -0.33
  s.cylinder(x, 0.05, z, 0.026, 0.9, C.navy, {sides: 4})
  clock(s, x, 1.02, z, 0.17, 10)
  for (const [px, pz, c] of [
    [-0.36, 0.3, '#e2352b'],
    [-0.24, 0.33, '#f7f5ee'],
    [-0.12, 0.3, '#e2352b'],
    [0, 0.33, '#f7f5ee']
  ] as const)
    s.cylinder(px, 0.05, pz, 0.055, 0.09, c, {sides: 5, r2: 0})
  // Gołąb wie, gdzie usiąść
  s.box(-0.36, 0.86, -0.1, 0.08, 0.05, 0.05, '#aeb4c0', {taper: 0.6}).box(-0.33, 0.9, -0.1, 0.035, 0.045, 0.035, '#8d94a4')
  return s
})

/** Orlik: murawa, trybuna w kolorowych krzesełkach i cztery jupitery */
export const stadion = variants(2, v => {
  const s = new Shape()
  const [home, away] = v ? [C.blue, C.yellow] : [C.red, C.white]
  flat(s, 0, 0.006, 0, 2.94, 2.94, '#a89f94')
  const z = 0.32
  for (let i = 0; i < 6; i++) flat(s, -1 + i * 0.4, 0.014, z, 0.4, 1.7, i % 2 ? '#4fa04a' : '#5fb155')
  const line = (x: number, pz: number, w: number, d: number): Shape => flat(s, x, 0.022, pz, w, d, C.white)
  line(0, z - 0.76, 2.24, 0.03)
  line(0, z + 0.76, 2.24, 0.03)
  for (const x of [-1.12, 0, 1.12]) line(x, z, 0.03, 1.52)
  for (const k of [-1, 1]) {
    line(k * 0.86, z, 0.03, 0.76)
    line(k * 0.99, z - 0.38, 0.26, 0.03)
    line(k * 0.99, z + 0.38, 0.26, 0.03)
    // Bramka z siatką, za którą zawsze wpada piłka do sąsiada
    const x = k * 1.13
    for (const g of [-0.17, 0.17]) stick(s, [x, 0, z + g], [x, 0.24, z + g], 0.015, C.white)
    stick(s, [x, 0.24, z - 0.17], [x, 0.24, z + 0.17], 0.015, C.white)
  }
  const ring = (i: number, r: number): Vec => [Math.cos((i / 10) * Math.PI * 2) * r, 0.023, z - Math.sin((i / 10) * Math.PI * 2) * r]
  for (let i = 0; i < 10; i++) s.quad(ring(i, 0.2), ring(i, 0.23), ring(i + 1, 0.23), ring(i + 1, 0.2), C.white)
  for (const [i, [x, pz]] of (
    [
      [-0.5, 0.1],
      [-0.28, 0.6],
      [0.18, 0.25],
      [0.6, 0.55],
      [0.4, 0]
    ] as const
  ).entries())
    peg(s, x, 0.02, pz, 0.24, i % 2 ? home : away === C.white ? C.navy : away)
  // Trybuna: cztery rzędy, w każdym sektory na zmianę
  for (let row = 0; row < 4; row++) {
    const y = 0.1 + row * 0.12
    const pz = -0.76 - row * 0.15
    s.box(-0.15, 0, pz, 2.2, y, 0.15, C.concrete)
    for (let i = 0; i < 4; i++) {
      const x = -0.97 + i * 0.547
      s.quad(
        [x - 0.25, y, pz + 0.03],
        [x + 0.25, y, pz + 0.03],
        [x + 0.25, y + 0.08, pz - 0.04],
        [x - 0.25, y + 0.08, pz - 0.04],
        (i + row) % 2 ? home : away
      )
    }
  }
  s.box(-0.15, 0.96, -1.2, 2.3, 0.04, 0.46, C.steelDark, {bottom: true, top: home})
  for (const x of [-1.2, 0.9]) stick(s, [x, 0, -1.38], [x, 0.98, -1.38], 0.025, C.steelDark)
  // Tablica z wynikiem, którego nikt nie chce pamiętać
  s.box(1.24, 0.3, -1.06, 0.36, 0.26, 0.06, C.black, {bottom: true})
  decal(s, 0, 1.15, 0.43, -1.03, 0.1, 0.15, '#ffb02e', 1)
  decal(s, 0, 1.33, 0.43, -1.03, 0.1, 0.15, '#ffb02e', 1)
  stick(s, [1.24, 0, -1.07], [1.24, 0.3, -1.07], 0.025, C.steel)
  for (const [x, pz] of [
    [-1.36, -0.6],
    [1.36, -0.6],
    [-1.36, 1.36],
    [1.36, 1.36]
  ] as const) {
    stick(s, [x, 0, pz], [x, 1.25, pz], 0.024, C.steel)
    const face = pz > 0 ? 2 : 0
    s.box(x, 1.2, pz, 0.24, 0.17, 0.05, C.steelDark)
    decal(s, face, x, 1.285, pz + (pz > 0 ? -0.025 : 0.025), 0.2, 0.13, C.lamp, 1)
    decal(s, face ? 0 : 2, x, 1.285, pz + (pz > 0 ? 0.025 : -0.025), 0.2, 0.13, C.steel)
  }
  return s
})
