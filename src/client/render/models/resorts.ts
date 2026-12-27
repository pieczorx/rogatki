import {Shape, shade, type Vec} from '../kit.ts'
import {bench, fish, parasol, peg, tube} from './bits.ts'
import {treeShape} from './nature.ts'
import {beam, C, decal, disc, flat, roof, stick, turned, variants, walls, windows} from './tools.ts'

/** Leżak w paski, widziany głównie z góry */
function lounger(s: Shape, x: number, z: number, color: string): void {
  s.quad([x - 0.045, 0.05, z + 0.12], [x + 0.045, 0.05, z + 0.12], [x + 0.045, 0.05, z - 0.02], [x - 0.045, 0.05, z - 0.02], color)
  s.quad([x - 0.045, 0.05, z - 0.02], [x + 0.045, 0.05, z - 0.02], [x + 0.045, 0.12, z - 0.12], [x - 0.045, 0.12, z - 0.12], C.white)
}

/** Parawan: płótno w pionowe pasy na palikach, z obu stron takie samo */
export function windbreak(
  s: Shape,
  points: readonly (readonly [number, number])[],
  colors: readonly string[],
  h = 0.22,
  strips = 3
): Shape {
  let k = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]!
    const [bx, bz] = points[i]!
    for (let j = 0; j < strips; j++) {
      const at = (t: number, y: number): Vec => [ax + (bx - ax) * t, y, az + (bz - az) * t]
      const [t, u] = [j / strips, (j + 1) / strips]
      const c = colors[k++ % colors.length]!
      s.quad(at(t, 0.03), at(u, 0.03), at(u, h), at(t, h), c).quad(at(u, 0.03), at(t, 0.03), at(t, h), at(u, h), c)
    }
  }
  for (const [x, z] of points) stick(s, [x, 0, z], [x, h + 0.05, z], 0.012, C.woodLight)
  return s
}

/** Ośrodek wczasowy: pawilon z balkonami, domki jak trójkąty i głośnik, z którego woła kaowiec */
export const osrodek = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, C.lawn)
  const z = -0.66
  const f = z + 0.24
  const accent = v ? ['#e58a1f', '#3f9fc7', '#f2d24a'] : ['#d8522f', '#f2c12e', '#3f9f8a']
  s.box(-0.14, 0, z, 1.56, 0.94, 0.48, '#f3ecdc', {top: '#9a958f'})
  for (let row = 0; row < 3; row++) {
    const y = 0.06 + row * 0.3
    for (let i = 0; i < 5; i++) {
      const x = -0.76 + i * 0.31
      decal(s, 0, x, y + 0.16, f, 0.2, 0.2, C.glass, random() < 0.7 ? 1 : 0)
      if (row) s.box(x, y - 0.01, f + 0.05, 0.27, 0.11, 0.1, accent[(i + row) % 3]!)
    }
  }
  windows(s, 2, 0.9, [-0.5, -0.2, 0.1, 0.4], [0.2, 0.5, 0.8], 0.16, 0.14, random, {lit: 0.4})
  s.box(-0.14, 0.94, f - 0.02, 1.6, 0.05, 0.08, C.white)
  // Napis-słońce na dachu, żeby było wiadomo, po co się przyjechało
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI
    const c = Math.cos(a)
    const n = Math.sin(a)
    beam(s, [-0.14 + c * 0.13, 0.98 + n * 0.13, z + 0.1], [-0.14 + c * 0.27, 0.98 + n * 0.27, z + 0.1], 0.03, 0.05, C.yellow, {tip: 0})
  }
  s.barrel(-0.14, 0.99, z + 0.1, 0.12, 0.05, C.yellow, {along: 'z', sides: 9, cap: '#ffd94a'})
  // Domki typu „namiot z desek”
  for (const [i, x] of [-0.7, -0.2, 0.3].entries()) {
    const c = accent[i]!
    const d = 0.02
    roof(s, x, 0.02, d + 0.12, 0.38, 0.42, 0.42, c, {along: 'z', wall: C.woodLight})
    decal(s, 0, x, 0.1, d + 0.33, 0.1, 0.16, C.woodDark)
    s.tri([x - 0.06, 0.21, d + 0.337], [x + 0.06, 0.21, d + 0.337], [x, 0.34, d + 0.337], C.glass, 1)
  }
  flat(s, 0, 0.012, 0.54, 1.96, 0.14, C.path)
  parasol(s, -0.66, 0, 0.8, 0.19, accent[0]!)
  parasol(s, -0.16, 0, 0.82, 0.19, accent[1]!)
  lounger(s, -0.42, 0.8, accent[2]!)
  lounger(s, 0.1, 0.8, accent[0]!)
  // Rower wodny czeka na zmiłowanie
  for (const k of [-0.08, 0.08]) s.box(0.62 + k, 0, 0.8, 0.07, 0.07, 0.36, C.white, {taperZ: 0.8, top: accent[1]!})
  s.box(0.62, 0.07, 0.78, 0.2, 0.05, 0.12, C.red)
  stick(s, [0.82, 0, 0.2], [0.82, 0.86, 0.2], 0.018, C.white)
  s.cylinder(0.82, 0.8, 0.24, 0.02, 0.12, C.steel, {sides: 6, r2: 0.08, top: C.steelDark})
  s.add(treeShape('swierk', 1), 0.78, 0, -0.62, 0, 0.55)
  s.add(treeShape('swierk', 6), 0.8, 0, -0.16, 0, 0.5)
  peg(s, 0.36, 0, 0.62, 0.27, accent[0]!)
  return s
})

/** Smażalnia: buda, a na niej flądra na wagę; waga tajna */
export const smazalnia = variants(3, (v, random) => {
  const s = new Shape()
  const paint = ['#5fb0c9', '#f0d489', '#e98f7a'][v]!
  const stripe = [C.red, C.blue, C.green][v]!
  const z = -0.2
  const f = z + 0.22
  flat(s, 0, 0.006, 0, 0.98, 0.98, '#d9c08c')
  walls(s, -0.02, 0, z, 0.8, 0.42, 0.44, paint)
  s.box(-0.02, 0.42, z, 0.88, 0.05, 0.52, C.white)
  decal(s, 0, -0.1, 0.25, f, 0.5, 0.18, '#ffdf9a', 1)
  s.box(-0.1, 0.13, f + 0.04, 0.56, 0.03, 0.08, C.woodLight)
  decal(s, 0, 0.29, 0.18, f, 0.12, 0.3, C.woodDark)
  windows(s, 1, 0.38, [z], [0.24], 0.16, 0.14, random)
  windows(s, 3, 0.42, [z], [0.24], 0.16, 0.14, random)
  windows(s, 2, 0.42, [-0.15, 0.15], [0.25], 0.14, 0.12, random)
  for (let i = 0; i < 6; i++) {
    const l = -0.42 + i * 0.133
    s.quad([l, 0.34, f + 0.2], [l + 0.133, 0.34, f + 0.2], [l + 0.133, 0.44, f], [l, 0.44, f], i % 2 ? C.white : stripe)
  }
  // Ryba większa od budy
  const big = fish(0.37, v === 1 ? ['#c07a3a', '#e0a04a', '#a85f2a'] : ['#6f8fa8', '#a9c3d3', '#e0793a'])
  s.add(turned(big, -0.35, 0, 0.12), -0.09, 0.73, z + 0.02)
  for (const x of [-0.2, 0.16]) stick(s, [x, 0.46, z], [x, 0.64, z], 0.022, C.steelDark)
  // Stolik, parasol, mewa na czatach
  s.cylinder(0.24, 0.13, 0.3, 0.1, 0.02, C.white, {sides: 6})
  parasol(s, 0.24, 0, 0.3, 0.2, stripe, C.white, 0.36)
  for (const [x, dz] of [
    [0.08, 0.34],
    [0.4, 0.26]
  ] as const)
    s.box(x, 0, dz, 0.07, 0.09, 0.07, C.wood)
  s.box(-0.3, 0, 0.3, 0.16, 0.24, 0.03, C.wood, {top: C.woodDark})
  decal(s, 0, -0.3, 0.13, 0.315, 0.13, 0.18, '#2f3a36')
  s.box(-0.38, 0.47, z + 0.2, 0.08, 0.05, 0.05, C.white, {taper: 0.6, top: '#aeb8c4'}).box(
    -0.35,
    0.51,
    z + 0.2,
    0.035,
    0.04,
    0.035,
    C.white
  )
  return s
})

/** Hotel schodzi tarasami ku morzu, a z każdego balkonu widać parawan */
export const hotel = variants(2, (v, random) => {
  const s = new Shape()
  flat(s, 0, 0.006, 0, 1.96, 1.96, '#ead596')
  const wall = v ? '#fff1dc' : '#f4f7f7'
  const accent = v ? '#e08a4a' : '#3f8fbf'
  const floors = 7
  for (let i = 0; i < floors; i++) {
    const y = 0.26 + (i - 1) * 0.27
    const w = 1.8 - Math.max(0, i - 3) * 0.22
    const d = 0.94 - i * 0.075
    const back = -0.92
    const z = back + d / 2
    const f = back + d
    if (i === 0) {
      s.box(0, 0, z, 1.8, 0.26, d, accent, {top: wall})
      decal(s, 0, 0, 0.13, f, 1.5, 0.17, '#ffe0a0', 1)
      continue
    }
    s.box(0, y, z, w, 0.27, d, wall, {top: i === floors - 1 ? '#a9a9b2' : '#dcd4c6'})
    const n = Math.round(w / 0.3)
    for (let k = 0; k < n; k++) decal(s, 0, (k - (n - 1) / 2) * (w / n), y + 0.15, f, 0.19, 0.18, C.glass, random() < 0.65 ? 1 : 0)
    // Balkon na całą szerokość: kolorowa balustrada na krawędzi tarasu
    s.quad(
      [-w / 2, y, f + 0.055],
      [w / 2, y, f + 0.055],
      [w / 2, y + 0.09, f + 0.055],
      [-w / 2, y + 0.09, f + 0.055],
      i % 2 ? accent : C.white
    )
    s.quad([w / 2, y, f + 0.05], [-w / 2, y, f + 0.05], [-w / 2, y + 0.09, f + 0.05], [w / 2, y + 0.09, f + 0.05], shade(accent, 0.7))
    for (const side of [1, 3] as const)
      decal(s, side, side === 1 ? w / 2 : -w / 2, y + 0.15, z, d * 0.5, 0.14, C.glass, random() < 0.5 ? 1 : 0)
    if (i % 2) for (const x of [-0.5, 0, 0.5]) decal(s, 2, x, y + 0.15, back, 0.3, 0.14, C.glass, random() < 0.5 ? 1 : 0)
  }
  // Trzy gwiazdki, w tym jedna na wyrost
  const top = 0.26 + (floors - 1) * 0.27
  s.box(0, top, -0.72, 0.9, 0.06, 0.06, C.navy)
  for (let i = 0; i < 3; i++) {
    const x = -0.3 + i * 0.3
    for (const side of [1, -1]) {
      for (let k = 0; k < 5; k++) {
        const at = (j: number, r: number): Vec => [
          x + Math.sin((j / 5) * Math.PI) * r * side,
          top + 0.19 + Math.cos((j / 5) * Math.PI) * r,
          -0.72 + side * 0.02
        ]
        s.quad(
          [x, top + 0.19, -0.72 + side * 0.03],
          at(k * 2 + 1, 0.055),
          at(k * 2, 0.14),
          at(k * 2 - 1, 0.055),
          i === 2 ? '#d9cfae' : C.gold,
          i === 2 ? 0 : 1
        )
      }
    }
  }
  s.box(0, 0.24, 0.12, 0.5, 0.04, 0.26, accent)
  for (const x of [-0.2, 0.2]) stick(s, [x, 0, 0.22], [x, 0.24, 0.22], 0.018, C.white)
  // Plaża zajęta od szóstej rano
  windbreak(
    s,
    [
      [-0.86, 0.5],
      [-0.6, 0.38],
      [-0.3, 0.44],
      [-0.12, 0.62]
    ],
    [C.red, C.white, C.blue, C.yellow]
  )
  windbreak(
    s,
    [
      [0.2, 0.6],
      [0.42, 0.42],
      [0.76, 0.46]
    ],
    [C.green, C.white, '#e58a1f']
  )
  flat(s, -0.55, 0.014, 0.66, 0.14, 0.26, C.red)
  flat(s, -0.34, 0.014, 0.7, 0.14, 0.26, '#5fb0d9')
  flat(s, 0.52, 0.014, 0.68, 0.14, 0.26, C.yellow)
  parasol(s, 0.76, 0, 0.72, 0.17, accent)
  return s
})

/** Śruba: punkty rury, którą się zjeżdża */
const spiral = (x: number, z: number, r: number, from: number, to: number, turns: number, n: number, start: number): Vec[] =>
  Array.from({length: n + 1}, (_, i) => {
    const t = i / n
    const a = start + t * turns * Math.PI * 2
    return [x + Math.cos(a) * r, from + (to - from) * t, z + Math.sin(a) * r]
  })

/** Aquapark: wieża ze zjeżdżalniami, szklana hala i basen, w którym nikogo nie ma */
export const aquapark = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? ['#e0428a', '#ffc22e'] : ['#f2742b', '#2fb5a8']
  flat(s, 0, 0.006, 0, 2.94, 2.94, '#e6dcc4')
  // Hala: szklany łuk na białych żebrach
  const n = 6
  const arc = (i: number, x: number, k = 1): Vec => {
    const t = (i / n) * Math.PI
    return [x, Math.sin(t) * 0.86 * k, -0.78 - Math.cos(t) * -0.56 * k]
  }
  for (let j = 0; j < 4; j++) {
    const l = -1.34 + j * 0.42
    for (let i = 0; i < n; i++)
      s.quad(arc(i, l), arc(i, l + 0.42), arc(i + 1, l + 0.42), arc(i + 1, l), (i + j) % 2 ? '#8fcbe0' : '#a9dbea', i % 2)
  }
  for (const [x, turn] of [
    [0.34, 1],
    [-1.34, -1]
  ] as const) {
    for (let i = 0; i < n; i++) {
      if (turn > 0) s.tri([x, 0, -0.78], arc(i + 1, x), arc(i, x), '#6fb3cf', 1)
      else s.tri([x, 0, -0.78], arc(i, x), arc(i + 1, x), '#6fb3cf', 1)
    }
  }
  for (const x of [-1.32, -0.92, -0.5, -0.08, 0.32]) {
    for (let i = 0; i < n; i++)
      s.quad(arc(i, x - 0.025, 1.02), arc(i, x + 0.025, 1.02), arc(i + 1, x + 0.025, 1.02), arc(i + 1, x - 0.025, 1.02), C.white)
  }
  s.box(-0.5, 0, -0.16, 0.5, 0.3, 0.12, a, {top: C.white})
  decal(s, 0, -0.5, 0.14, -0.1, 0.34, 0.22, '#ffe0a0', 1)

  // Basen w kształcie nerki, bo prostokątny był nudny
  disc(s, -0.4, 0.014, 0.72, 0.98, C.white, 12, 0.64)
  disc(s, -0.4, 0.022, 0.72, 0.9, '#36b3dc', 12, 0.56)
  disc(s, -0.66, 0.028, 0.66, 0.3, '#74d2ec', 7, 0.2)
  // Wieża startowa
  const x = 0.94
  const z = -0.5
  for (const [p, q] of [
    [-0.2, -0.2],
    [0.2, -0.2],
    [0.2, 0.2],
    [-0.2, 0.2]
  ] as const)
    stick(s, [x + p, 0, z + q], [x + p, 1.62, z + q], 0.03, C.white)
  s.box(x, 1.36, z, 0.5, 0.05, 0.5, a, {bottom: true})
  s.lathe(
    x,
    1.6,
    z,
    [
      [0, 0],
      [0.38, 0],
      [0, 0.32]
    ],
    b,
    6
  )
  for (let i = 0; i < 4; i++) s.box(x + (i % 2 ? 0.08 : -0.08), 0.16 + i * 0.3, z - 0.26, 0.16, 0.03, 0.1, C.steel)
  // Dwie rury: jedna kręci, druga tylko straszy
  tube(s, spiral(0.72, 0.28, 0.36, 1.3, 0.14, 1.75, 13, -1.2), 0.1, [a, shade(a, 1.2)], 4)
  tube(
    s,
    [
      [x + 0.05, 1.38, z + 0.2],
      [1.24, 1.12, 0.3],
      [1.2, 0.72, 0.86],
      [0.86, 0.38, 1.2],
      [0.34, 0.14, 1.1]
    ],
    0.1,
    [b, shade(b, 1.18)]
  )
  stick(s, [1.22, 0, 0.6], [1.22, 0.9, 0.6], 0.022, C.white)
  stick(s, [0.72, 0, 0.28], [0.72, 1.1, 0.28], 0.03, C.white)
  // Kółko-kaczka i leżaki
  s.cylinder(-0.3, 0.02, 0.86, 0.12, 0.06, C.yellow, {sides: 7, top: '#ffe07a'})
  s.box(-0.24, 0.06, 0.86, 0.07, 0.12, 0.07, C.yellow)
  s.tri([-0.2, 0.12, 0.89], [-0.12, 0.13, 0.86], [-0.2, 0.17, 0.86], '#f2742b')
  parasol(s, -1.24, 0, 1.2, 0.2, b)
  parasol(s, 0.12, 0, 1.3, 0.2, a)
  lounger(s, -1.0, 1.32, a)
  lounger(s, -0.12, 1.36, b)
  bench(s, -1.12, 0.06)
  return s
})
