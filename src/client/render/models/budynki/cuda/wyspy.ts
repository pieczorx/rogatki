import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bush,
  flagpole,
  flowers,
  hipRoof,
  lawn,
  letters,
  neon,
  on,
  patch,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, carved, stick, variants} from '../../tools.ts'
import {arch, around, buttresses, curtain, dial, flood, lamp, pinnacle, plaza, polar, pond, rough, spot, swirl, tourist} from './czesci.ts'

// Wielka Brytania

/** Czerwona budka: zasięg ma do dziś */
export function phoneBox(s: Shape, x: number, z: number, turn = 0): Shape {
  const q = new Shape()
  q.box(0, 0, 0, 0.19, 0.42, 0.19, '#c8281e')
  q.box(0, 0.42, 0, 0.205, 0.04, 0.205, '#a81f18', {bottom: true}).box(0, 0.46, 0, 0.18, 0.03, 0.18, '#c8281e', {taper: 0.7})
  for (const k of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, 0.19, 0.19, k)
    q.as({gloss: 0.8, season: 'czysty'}, g => plate(g, w, 0, 0.09, 0.12, 0.29, '#cfe0e4', 0.004, 1))
    for (const a of [-0.02, 0.02]) plate(q, w, a, 0.09, 0.008, 0.29, '#c8281e', 0.007)
    for (const y of [0.16, 0.23, 0.3]) plate(q, w, 0, y, 0.12, 0.008, '#c8281e', 0.007)
    plate(q, w, 0, 0.427, 0.13, 0.026, '#f2eee4', 0.01)
  }
  return s.add(q, x, 0, z, turn)
}

/** Piętrowy autobus, przodem do +X */
export function doubleDecker(s: Shape, x: number, z: number, turn = 0): Shape {
  const q = new Shape().look({season: 'czysty'})
  q.as({gloss: 0.6}, g => g.bevel(0, 0.06, 0, 0.86, 0.5, 0.27, '#c8281e', {r: 0.03, bottom: true, top: '#e9e4d8'}))
  for (const k of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, 0.86, 0.27, k)
    const l = k % 2 ? 0.22 : 0.76
    q.as({gloss: 0.9}, g => {
      plate(g, w, 0, 0.19, l, 0.12, '#54809f', 0.004, 1)
      plate(g, w, 0, 0.38, l, 0.11, '#54809f', 0.004, 1)
    })
    if (k % 2 === 0) for (const a of spread(5, 0.86)) plate(q, w, a, 0.19, 0.02, 0.3, '#c8281e', 0.007)
    plate(q, w, 0, 0.335, k % 2 ? 0.2 : 0.8, 0.026, k % 2 ? '#26262e' : '#f0bf2a', 0.006)
  }
  for (const a of [-0.27, 0.27])
    for (const m of [-1, 1]) q.barrel(a, 0.065, m * 0.115, 0.065, 0.05, '#26262e', {along: 'z', sides: 8, cap: '#8d97a5'})
  q.as({neon: 0.8}, g => g.box(0.432, 0.1, 0.09, 0.012, 0.035, 0.04, '#fff0c0').box(0.432, 0.1, -0.09, 0.012, 0.035, 0.04, '#fff0c0'))
  return s.add(q, x, 0.012, z, turn)
}

// --- Duży Benek ---

export const duzybenek = variants(1, () => {
  const s = new Shape()
  const [stone, trim, slate, gold] = ['#cdb685', '#e2d0a4', '#5f6a72', '#d9a93c']
  plaza(s, 7, (_x, z) => (z > 1.9 ? null : z > 1 ? '#c9c0ac' : '#b9b09c'))
  lawn(s, -0.5, -2.6, 5.7, 1.5)
  // Tamiza z nabrzeżem
  pond(s, 0, 2.72, 6.98, 1.5, '#5c8794', 0.016)
  s.box(0, 0, 1.93, 6.98, 0.16, 0.12, '#a99e88', {top: '#c9c0ac'})
  for (const x of spread(8, 6.8)) lamp(s, x, 1.93, 0.62, 0.7)
  const body = (x: number, z: number, w: number, d: number, h: number, n: number, m: number, hidden: readonly number[] = []): void => {
    flood(s, 0.16, q => {
      shell(q, x, 0, z, w, h, d, stone)
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w, d, k)
        const [l, c] = k % 2 ? [d, m] : [w, n]
        if (!c || hidden.includes(k)) continue
        for (const a of spread(c, l)) {
          arch(q, f, a, 0.1, 0.12, 0.3, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4, edge: 0.018})
          arch(q, f, a, 0.54, 0.12, 0.42, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4, bars: 1, edge: 0.018})
        }
        buttresses(q, f, spread(c + 1, l + l / c), h + 0.02, 0.06, trim, {wide: 0.055, pin: 0.3})
        slab(q, f, 0, 0.46, l, 0.045, 0.03, trim)
        slab(q, f, 0, h - 0.07, l + 0.02, 0.08, 0.04, trim)
      }
    })
    hipRoof(s, x, h, z, w - 0.14, 0.34, d - 0.14, slate, w > d ? w - d * 0.8 : d - w * 0.8 > 0 ? -(d - w * 0.8) : 0, 0.02)
    s.box(x, h + 0.36, z, Math.max(0.05, w > d ? w - d * 0.8 : 0.04), 0.06, 0.02, gold)
  }
  // Skrzydła i ryzality od strony rzeki
  body(-0.55, 0.2, 5.0, 1.0, 1.16, 17, 0, [2])
  body(-0.55, -0.82, 4.2, 0.9, 1.06, 13, 3, [0])
  for (const x of [-2.55, 0.62, 1.62]) body(x, 0.34, 0.62, 1.14, 1.42, 2, 0, [2])
  // Wieża Wiktorii
  const victoria = (x: number, z: number, w: number, h: number): void => {
    flood(s, 0.18, q => {
      shell(q, x, 0, z, w, h, w, stone)
      q.quad([x - w / 2, h, z + w / 2], [x + w / 2, h, z + w / 2], [x + w / 2, h, z - w / 2], [x - w / 2, h, z - w / 2], slate)
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w, w, k)
        arch(q, f, 0, 0, w * 0.44, 1.0, '#6b5a40', {kind: 'ostry', frame: trim, gloss: 0})
        for (const y of [1.3, 2.2, 3.05]) {
          for (const a of [-0.2, 0, 0.2])
            arch(q, f, a * w, y, w * 0.14, 0.68, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4, bars: 1, edge: 0.016})
          slab(q, f, 0, y - 0.12, w, 0.05, 0.03, trim)
        }
        slab(q, f, 0, h - 0.1, w + 0.02, 0.12, 0.05, trim)
        for (const a of spread(5, w * 0.8)) pinnacle(q, ...on(f, a, h, -0.02), 0.05, 0.24, trim)
      }
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ] as const) {
        q.lathe(
          x + (a * w) / 2,
          0,
          z + (b * w) / 2,
          [
            [0.12, 0],
            [0.115, h + 0.12],
            [0.145, h + 0.16],
            [0.145, h + 0.24],
            [0.1, h + 0.3],
            [0, h + 0.72]
          ],
          [stone, trim, trim, slate, slate],
          8
        )
        q.box(x + (a * w) / 2, h + 0.7, z + (b * w) / 2, 0.02, 0.1, 0.02, gold)
      }
    })
  }
  victoria(-2.95, -0.55, 0.98, 4.05)
  flagpole(s, -2.95, -0.55, 0.95, 4.05, ['#c8372e', '#2b4a8c'])
  // Środkowa wieża z ośmiokątną iglicą
  flood(s, 0.18, q => {
    q.lathe(
      -0.5,
      0.9,
      -0.4,
      [
        [0.46, 0],
        [0.44, 1.05],
        [0.48, 1.1],
        [0.48, 1.18],
        [0.3, 1.36],
        [0.28, 1.9],
        [0.32, 1.95],
        [0.05, 3.1],
        [0, 3.35]
      ],
      [stone, trim, trim, slate, stone, trim, slate, gold],
      8,
      Math.PI / 8
    )
    around(8, a => {
      const f = wall(-0.5 + Math.sin(a) * 0.415, -0.4 + Math.cos(a) * 0.415, a, 0.9)
      arch(q, f, 0, 0.42, 0.15, 0.54, '#4d6478', {kind: 'ostry', glow: 1, frame: trim, n: 4})
      const p = polar(0.46, a + Math.PI / 8)
      pinnacle(q, -0.5 + p[0], 2.0, -0.4 + p[1], 0.06, 0.4, trim)
      arch(q, wall(-0.5 + Math.sin(a) * 0.27, -0.4 + Math.cos(a) * 0.27, a, 2.26), 0, 0.08, 0.1, 0.38, '#4a4338', {
        kind: 'ostry',
        n: 4,
        gloss: 0,
        out: 0.006
      })
    })
  })
  // Sam Benek
  const [bx, bz, bw] = [2.72, 0.05, 0.82]
  flood(s, 0.22, q => {
    q.box(bx, 0, bz, bw + 0.12, 0.2, bw + 0.12, trim)
    shell(q, bx, 0.2, bz, bw, 3.42, bw, stone)
    for (const k of [0, 1, 2, 3] as const) {
      const f = wallOf(bx, bz, bw, bw, k, 0.2)
      for (const a of [-0.24, -0.08, 0.08, 0.24]) {
        plate(q, f, a, 0.12, 0.1, 3.16, shade(stone, 0.86), 0.006)
        for (const y of [0.5, 1.16, 1.82, 2.48])
          arch(q, f, a, y, 0.05, 0.34, '#4d6478', {kind: 'ostry', glow: a * a < 0.01 ? 1 : 0, n: 3, out: 0.014})
      }
      for (const y of [0.98, 1.64, 2.3, 2.96]) slab(q, f, 0, y, bw, 0.05, 0.025, trim)
      for (const m of [-1, 1]) slab(q, f, m * (bw / 2 - 0.035), 0, 0.09, 3.42, 0.03, trim, {bottom: false})
      // Piętro zegara wystaje na wspornikach
      const g = wallOf(bx, bz, bw + 0.14, bw + 0.14, k, 3.62)
      slab(q, f, 0, 3.3, bw + 0.08, 0.12, 0.05, trim)
      slab(q, g, 0, 0.98, bw + 0.2, 0.08, 0.05, trim)
      for (const a of spread(9, bw + 0.1)) slab(q, g, a, 0.03, 0.05, 0.07, 0.02, gold)
      for (const m of [-1, 1]) slab(q, g, m * 0.44, 0, 0.09, 0.98, 0.025, trim, {bottom: false})
      const b = wallOf(bx, bz, bw, bw, k, 4.68)
      for (const a of spread(5, bw * 0.92))
        arch(q, b, a, 0.03, 0.11, 0.36, '#3c352a', {kind: 'ostry', n: 4, frame: trim, gloss: 0, edge: 0.02})
      slab(q, b, 0, 0.44, bw + 0.06, 0.07, 0.06, gold)
    }
    q.box(bx, 3.62, bz, bw + 0.14, 1.06, bw + 0.14, stone, {top: trim, bottom: true})
    shell(q, bx, 4.68, bz, bw, 0.46, bw, stone)
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      pinnacle(q, bx + a * 0.46, 4.68, bz + b * 0.46, 0.09, 0.62, trim, gold)
  })
  for (const k of [0, 1, 2, 3] as const) dial(s, wallOf(bx, bz, bw + 0.14, bw + 0.14, k, 3.62), 0, 0.52, 0.36, '#2f4a5c')
  s.lathe(
    bx,
    5.16,
    bz,
    [
      [0.62, 0],
      [0.4, 0.42],
      [0.33, 0.62]
    ],
    [slate, shade(slate, 1.12)],
    4,
    Math.PI / 4
  )
  s.box(bx, 5.78, bz, 0.42, 0.05, 0.42, gold)
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(bx + a * 0.16, 5.83, bz + b * 0.16, 0.05, 0.2, 0.05, gold)
  neon(s, q => q.box(bx, 5.83, bz, 0.2, 0.18, 0.2, '#ffe2a0'), 0.7)
  s.lathe(
    bx,
    6.02,
    bz,
    [
      [0.31, 0],
      [0.12, 0.3],
      [0.035, 0.62],
      [0, 0.95]
    ],
    [gold, slate, gold],
    4,
    Math.PI / 4
  )
  for (const k of [0, 1, 2, 3] as const)
    for (const a of [-0.2, 0.2]) s.box(...on(wall(bx, bz, (k * Math.PI) / 2), a, 5.32, 0.4), 0.09, 0.12, 0.09, gold, {taper: 0.3})
  // Westminster na co dzień: autobus, budka, statek wycieczkowy
  doubleDecker(s, 2.55, 1.3, 0.05)
  phoneBox(s, 1.72, 1.56, 0.2)
  s.add(steamer(), -1.2, 0.0, 2.75, 0.04)
  for (const [x, z, seed] of [
    [-2.9, -2.7, 4],
    [-1.6, -2.9, 6],
    [0.3, -2.7, 8],
    [1.7, -2.9, 5],
    [3, -2.6, 7]
  ] as const)
    tree(s, x, z, 1.05, seed)
  for (const x of [2.1, 3.3]) spot(s, x, 0.85, 1.4, '#ffca82', 1)
  for (const x of [-2.5, -1.2, 0.2, 1.4]) spot(s, x, 1.15, 1.2, '#ffca82', 0.8)
  for (const [i, [x, z]] of (
    [
      [1.2, 1.5],
      [1.36, 1.64],
      [-0.4, 1.5],
      [-2.2, 1.6],
      [3.2, -0.9]
    ] as const
  ).entries())
    tourist(s, x, z, 71 + i)
  return s
})

function steamer(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.prism(
    [
      [-0.9, 0.16],
      [0.7, 0.18],
      [1.0, 0],
      [0.7, -0.18],
      [-0.9, -0.16]
    ],
    0,
    0.13,
    '#f2eee4',
    {top: '#c9a878'}
  )
  s.prism(
    [
      [-0.91, 0.165],
      [0.7, 0.185],
      [1.01, 0],
      [0.7, -0.185],
      [-0.91, -0.165]
    ],
    0,
    0.045,
    '#2b4a8c'
  )
  s.as({gloss: 0.8}, q => q.box(-0.12, 0.13, 0, 1.2, 0.13, 0.26, '#7fa3b5', {glow: 1}))
  s.box(-0.12, 0.26, 0, 1.26, 0.025, 0.3, '#f2eee4', {bottom: true})
  s.box(0.32, 0.285, 0, 0.2, 0.1, 0.18, '#f2eee4', {top: '#d8453a'})
  for (let i = 0; i < 5; i++)
    s.box(-0.62 + i * 0.16, 0.285, (i % 2) * 0.1 - 0.05, 0.05, 0.12, 0.05, ['#d8453a', '#f0bf2a', '#2f78b0', '#2f8a5c', '#e98fa8'][i]!)
  return s
}

// --- Łypiące Oko Londynu ---

export const okolondynu = variants(1, () => {
  const s = new Shape()
  const [hub, R, zw] = [4.66, 3.18, 0.35]
  plaza(s, 8, (x, z) => (z > 1.9 ? '#cdc4b0' : Math.abs(z) < 2 ? '#d6cebc' : Math.abs(x) < 2 ? '#c9c0ac' : null))
  lawn(s, -3, -3, 1.96, 1.96)
  lawn(s, 3, -3, 1.96, 1.96)
  // Koło: trzy obręcze w trójkątnej kratownicy, szprychy z linek i 32 kapsuły
  const n = 32
  const wheel = new Shape()
  const at = (i: number, r: number, z: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, z]
  wheel.as({neon: 0.22, gloss: 0.4}, q => {
    for (let i = 0; i < n; i++) {
      for (const [r, z, t] of [
        [R, 0.13, 0.03],
        [R, -0.13, 0.03],
        [R - 0.2, 0, 0.026]
      ] as const)
        stick(q, at(i, r, z), at(i + 1, r, z), t, '#eef1f4')
      stick(q, at(i, R, 0.13), at(i, R, -0.13), 0.016, '#dfe5e8')
      stick(q, at(i, R, i % 2 ? 0.13 : -0.13), at(i + 1, R - 0.2, 0), 0.014, '#dfe5e8')
      stick(q, at(i + 0.5, R - 0.2, 0), at(i + 1, R, i % 2 ? -0.13 : 0.13), 0.014, '#dfe5e8')
      stick(q, at(i, R - 0.2, 0), at(i + 2, 0.13, i % 2 ? 0.2 : -0.2), 0.0055, '#c9d0d6')
    }
    q.barrel(0, 0, 0, 0.14, 0.52, '#e4e9ec', {along: 'z', sides: 10})
    for (const z of [-0.21, 0.21]) q.barrel(0, 0, z, 0.2, 0.05, '#c3ccd4', {along: 'z', sides: 10})
  })
  wheel.as({season: 'czysty', gloss: 0.95}, q => {
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i + 0.5, R + 0.15, 0)
      q.ico(x, y, 0, 0.145, ['#8fb9c9', '#a4cad6', '#7ba7b9'], {seed: i})
      q.barrel(x, y, 0, 0.152, 0.045, '#f2f4f6', {along: 'z', sides: 7})
    }
  })
  neon(wheel, q => {
    for (let i = 0; i < n; i++) {
      q.box(...at(i, R + 0.02, 0.15), 0.05, 0.05, 0.02, i % 4 ? '#ff4f9a' : '#7ab8ff')
      q.box(...at(i, R + 0.02, -0.15), 0.05, 0.05, 0.02, i % 4 ? '#ff4f9a' : '#7ab8ff')
    }
  })
  spin(s, {shape: wheel, x: 0, y: hub, z: zw, axis: 'z', spins: 11})
  // Dwie nogi tylko z jednej strony i liny, które wszystko trzymają
  s.as({gloss: 0.5, neon: 0.14}, q => {
    for (const m of [-1, 1]) {
      q.tube(
        [
          [m * 1.5, 0.1, -2.62],
          [m * 0.85, 2.4, -1.35],
          [m * 0.1, hub, zw - 0.42]
        ],
        0.13,
        '#eef1f4',
        {sides: 8, r2: 0.09}
      )
      for (const d of [0.12, 0.3]) stick(q, [m * d, hub - 0.02, zw - 0.5], [m * (0.35 + d), 0.2, -3.62], 0.014, '#c9d0d6')
    }
    q.barrel(0, hub, zw - 0.36, 0.1, 0.5, '#dfe5e8', {along: 'z', sides: 8})
    stick(q, [-0.86, 2.4, -1.36], [0.86, 2.4, -1.36], 0.04, '#eef1f4')
  })
  for (const m of [-1, 1]) {
    s.box(m * 1.5, 0, -2.64, 0.5, 0.14, 0.44, '#b9b2a4', {taper: 0.85})
    s.box(m * 0.55, 0, -3.62, 0.5, 0.24, 0.42, '#b9b2a4', {taper: 0.85})
    tree(s, m * 3.1, -3.2, 1.0, m + 5)
    tree(s, m * 2.5, -2.5, 0.8, m + 8)
    bush(s, m * 3.5, -2.35, 0.17, 4)
  }
  // Kasa, kolejka i bulwar nad rzeką
  pond(s, 0, 3.72, 7.98, 0.54, '#5c8794', 0.016)
  s.box(0, 0, 3.42, 7.98, 0.14, 0.09, '#a99e88', {top: '#c9c0ac'})
  s.box(-0.6, 0, 2.62, 1.3, 0.42, 0.56, '#e8ecee', {top: '#c3ccd4'})
  s.as({glow: 1, gloss: 0.9, season: 'czysty'}, q => plate(q, wall(-0.6, 2.9, 0), 0, 0.12, 1.1, 0.24, '#8fb9c9'))
  s.box(-0.6, 0.42, 2.7, 1.5, 0.04, 0.86, '#d8453a', {bottom: true})
  neon(s, q => letters(q, wall(-0.6, 3.14, 0), 'BILETY', 0, 0.56, 0.17, '#ff5a8a'), 0.9)
  for (const x of [-1.15, -0.05]) stick(s, [x, 0.46, 3.1], [x, 0.52, 3.12], 0.02, '#8d97a5')
  for (let i = 0; i < 6; i++) tourist(s, 0.35 + i * 0.22, 2.95 + (i % 2) * 0.1, 80 + i)
  phoneBox(s, 1.86, 2.4)
  for (const x of [-3.6, -1.9, 1.9, 3.6]) {
    lamp(s, x, 3.2, 0.62)
    if (Math.abs(x) > 2) bench(s, x * 0.86, 3.22, Math.PI)
  }
  shine(s, 0, 0.35, 2.2, '#ff8ab8', 0.8)
  shine(s, -2.2, 0.35, 1.8, '#ff8ab8', 0.5)
  shine(s, 2.2, 0.35, 1.8, '#ff8ab8', 0.5)
  return s
})

// --- Stołhendż ---

export const stolhendz = variants(1, () => {
  const s = new Shape()
  const tones = ['#a9a39a', '#9a948c', '#b5afa4', '#918c86']
  // Wydeptana trawa w kole i rów dookoła
  plaza(s, 7, (x, z) => {
    const r = Math.hypot(x, z)
    return r < 1.1 ? '#a3a85c' : r < 3.1 ? (Math.floor(rough(x, z, 3) * 9) % 3 ? '#8fae4f' : '#9aa956') : '#86b04a'
  })
  const stone = (x: number, y: number, z: number, w: number, h: number, d: number, turn: number, i: number, lean = 0): void => {
    const q = carved(
      new Shape().bevel(0, 0, 0, w, h, d, tones[i % 4]!, {
        r: 0.07,
        top: shade(tones[i % 4]!, 1.08),
        edge: shade(tones[i % 4]!, 0.95),
        bottom: y > 0
      }),
      0.035,
      i + 3
    )
    const [c, n] = [Math.cos(lean), Math.sin(lean)]
    const t = new Shape().look({neon: 0.13})
    for (let k = 0; k < q.position.length; k += 9) {
      const v = [0, 3, 6].map((o): Vec => [
        q.position[k + o]!,
        q.position[k + o + 1]! * c - q.position[k + o + 2]! * n,
        q.position[k + o + 1]! * n + q.position[k + o + 2]! * c
      ]) as [Vec, Vec, Vec]
      const col = i % 5 === 0 && v[0][1] > h * 0.7 ? '#8f9a62' : k % 27 === 0 ? shade(tones[i % 4]!, 0.93) : tones[i % 4]!
      t.tri(...v, col)
    }
    s.add(t, x, y, z, turn)
  }
  const [r, up] = [2.78, 1.28]
  // Krąg: dwanaście stojących, a na nich blaty, których część dawno spadła
  const gone = new Set([4, 7, 8])
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2
    if (i === 7) continue
    stone(...((([x, z]) => [x, 0, z])(polar(r, a)) as [number, number, number]), 0.42, up, 0.28, a, i)
    const b = ((i + 1) / 12) * Math.PI * 2
    if (!gone.has(i) && !gone.has(i + 1) && i !== 6) {
      const [x, z] = polar(r * Math.cos(Math.PI / 12), b)
      stone(x, up - 0.02, z, 1.52, 0.26, 0.32, b, i + 2)
    }
  }
  // Wewnętrzne trylity, wyższe i jeszcze mniej zrozumiałe
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * Math.PI * 2
    const [cx, cz] = polar(1.42, a)
    for (const m of [-1, 1]) stone(cx + Math.cos(a) * m * 0.31, 0, cz - Math.sin(a) * m * 0.31, 0.34, 1.78, 0.3, a, i * 2 + (m > 0 ? 1 : 0))
    if (i !== 2) stone(cx, 1.76, cz, 1.0, 0.27, 0.36, a, i + 1)
  }
  // Leżące, bo grawitacja działa nawet na kosmitów
  stone(-2.0, 0, -2.0, 0.78, 0.26, 0.36, 0.7, 5)
  stone(-1.22, 0, -1.22, 0.36, 0.3, 0.32, 1.2, 6)
  stone(-3.02, 0.02, -1.0, 0.78, 0.2, 0.32, 1.3, 9)
  // Klucz imbusowy został po montażu
  s.as({gloss: 0.8}, q =>
    q.tube(
      [
        [2.12, 0.05, -1.62],
        [1.94, 1.05, -1.86],
        [1.7, 1.16, -1.86]
      ],
      0.045,
      '#c3ccd4',
      {sides: 6}
    )
  )
  for (const [x, z] of [
    [1.05, 2.3],
    [-1.05, 2.3],
    [1.05, -2.3],
    [-1.05, -2.3],
    [2.3, 1.05],
    [-2.3, 1.05]
  ] as const)
    spot(s, x, z, 1.4, '#ffbf73', 0.8)
  const sheep = (x: number, z: number, t: number): void => {
    const q = new Shape()
      .ico(0, 0.16, 0, 0.13, ['#f2eee4', '#e6e0d2'], {squash: 0.8, jag: 0.1})
      .box(0, 0.15, 0.13, 0.07, 0.09, 0.08, '#33343c')
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      q.box(a * 0.06, 0, b * 0.06, 0.022, 0.09, 0.022, '#33343c')
    s.add(q, x, 0, z, t)
  }
  sheep(-2.27, 1.74, 0.8)
  sheep(-3.1, 1.24, 2.2)
  for (const [i, [x, z]] of (
    [
      [2.34, 2.34],
      [1.64, 2.36],
      [3.1, 1.2]
    ] as const
  ).entries())
    tourist(s, x, z, 90 + i)
  return s
})

// --- Londyńska Drzazga ---

export const drzazga = variants(1, (_v, random) => {
  const s = new Shape()
  plaza(s, 5, (x, z) => ((Math.floor(x * 2) + Math.floor(z * 2)) % 2 ? '#bfc3c4' : '#cfd2d1'))
  const glassy = ['#7fa6b8', '#8db4c4', '#9cc0cd', '#a9cbd6'] as const
  // Osiem tafli opartych o siebie; każda kończy się na innej wysokości i u góry się rozchodzą
  const base: readonly (readonly [number, number])[] = [
    [-1.05, 1.72],
    [0.75, 1.78],
    [1.72, 0.95],
    [1.78, -0.85],
    [0.95, -1.74],
    [-0.8, -1.78],
    [-1.74, -0.95],
    [-1.78, 0.8]
  ]
  const tops = [14.7, 13.4, 15.5, 13.9, 14.9, 13.2, 15.1, 14.1]
  const from = 0.5
  for (let i = 0; i < 8; i++) {
    const [a, b] = [base[i]!, base[(i + 1) % 8]!]
    const h = tops[i]!
    // Tafla wystaje za krawędź sąsiada, stąd drzazgi
    const [ex, ez] = [(b[0] - a[0]) * 0.035, (b[1] - a[1]) * 0.035]
    const k = 1 - h / 16.6
    const lean = (p: readonly [number, number], m: number, y: number, c: number): Vec => [(p[0] + ex * m) * c, y, (p[1] + ez * m) * c]
    const [A, B, C, D] = [lean(a, -1, from, 0.985), lean(b, 1, from, 0.985), lean(b, 0.4, h, k * 1.16), lean(a, -0.4, h, k * 1.16)]
    const rows = 34
    const cols = i % 2 ? 3 : 4
    s.as({gloss: 0.95, season: 'czysty'}, q => {
      curtain(q, A, B, C, D, cols, rows, (u, v) => [glassy[(u + v * 2 + i) % 4]!, v > 30 ? 0.9 : random() < 0.42 ? 1 : 0])
      // Druga strona tafli, bo na szczycie widać ją od środka
      q.quad(
        lean(b, 0.4, h, k * 1.15),
        lean(b, 0, h * 0.86, (1 - (h * 0.86) / 16.6) * 1.1),
        lean(a, 0, h * 0.86, (1 - (h * 0.86) / 16.6) * 1.1),
        lean(a, -0.4, h, k * 1.15),
        '#5f8496'
      )
    })
    beam(s, A, D, 0.035, 0.035, '#e4eaec')
    beam(s, B, C, 0.035, 0.035, '#e4eaec')
  }
  // Pasy techniczne co kilkanaście pięter
  for (const y of [3.4, 6.6, 9.8]) {
    const c = (1 - y / 16.6) * 1.004
    for (let i = 0; i < 8; i++) {
      const [a, b] = [base[i]!, base[(i + 1) % 8]!]
      s.quad([a[0] * c, y, a[1] * c], [b[0] * c, y, b[1] * c], [b[0] * c, y + 0.1, b[1] * c], [a[0] * c, y + 0.1, a[1] * c], '#dfe6e9')
    }
  }
  s.box(0, 12.6, 0, 0.36, 0.05, 0.36, '#dfe6e9', {bottom: true})
  neon(s, q => q.box(0, 12.65, 0, 0.16, 1.5, 0.16, '#cfeaff', {taper: 0.3}).box(0.1, 15.46, -0.02, 0.05, 0.05, 0.05, '#ff5a3c'), 0.85)
  // Podcień z wejściem na dworzec, więc wieżowiec od razu czuje się na miejscu
  s.as({gloss: 0.8, season: 'czysty', glow: 1}, q => q.cylinder(0, 0, 0, 1.62, from, '#8db4c4', {sides: 8, turn: Math.PI / 8 + 0.12}))
  for (const p of base) beam(s, [p[0] * 1.02, 0, p[1] * 1.02], [p[0] * 0.985, from + 0.02, p[1] * 0.985], 0.09, 0.09, '#e4eaec')
  s.box(0, 0.36, 2.0, 1.7, 0.05, 0.66, '#e8ecee', {bottom: true})
  neon(s, q => letters(q, wall(0, 2.34, 0), 'DWORZEC', 0, 0.5, 0.17, '#3a7fe0', {bold: 1.5}), 0.8)
  for (const x of [-0.78, 0.78]) s.box(x, 0, 2.26, 0.04, 0.36, 0.04, '#8d97a5')
  doubleDecker(s, -1.55, 2.28, 0)
  phoneBox(s, 2.2, 2.1, -0.4)
  phoneBox(s, 2.22, 1.82, -0.2)
  for (const [x, z] of [
    [-2.2, -2.2],
    [2.2, -2.2],
    [-2.25, 1.3]
  ] as const) {
    s.box(x, 0, z, 0.4, 0.1, 0.4, '#a9adae')
    tree(s, x, z, 0.95, x > 0 ? 4 : 7, 'kula', 0.08)
  }
  lamp(s, 1.35, 2.3)
  lamp(s, -2.3, -0.2)
  lamp(s, 2.3, 0)
  for (const [x, z] of [
    [-1.4, 1.95],
    [1.4, 1.95],
    [0, -2.1]
  ] as const)
    spot(s, x, z, 1.5, '#cfe4ff', 0.7)
  for (const [i, [x, z]] of (
    [
      [0.2, 2.16],
      [-0.3, 2.42],
      [0.6, 2.4],
      [1.8, 2.36]
    ] as const
  ).entries())
    tourist(s, x, z, 100 + i)
  return s
})

// --- Korniszon ---

export const korniszon = variants(1, (_v, random) => {
  const s = new Shape()
  plaza(s, 4, (x, z) => (Math.hypot(x, z) < 1.75 ? '#cfd2d1' : '#bdb7ab'))
  const [n, H, y0] = [24, 9.95, 0.62]
  const radius = (t: number): number =>
    1.36 + 0.3 * Math.sin(Math.min(1, t / 0.62) * Math.PI * 0.62) - (t > 0.36 ? 1.62 * ((t - 0.36) / 0.64) ** 2.3 : 0)
  const rings: [number, number][] = Array.from({length: 27}, (_, i) => {
    const t = i / 26
    return [t === 1 ? 0 : Math.max(0.05, radius(t)), t * (H - y0)]
  })
  // Romby szyb i ciemne wstęgi, które wiją się ku górze
  s.as({gloss: 0.95, season: 'czysty'}, q =>
    swirl(
      q,
      0,
      y0,
      0,
      rings,
      (i, k) => {
        const band = (i + (k >> 1)) % 4 === 0
        return k > 23
          ? ['#b8dbe2', 1]
          : [band ? (k % 2 ? '#2f5a55' : '#376660') : (i + k) % 3 ? '#8fbfc4' : '#a3cdd0', random() < (band ? 0.15 : 0.45) ? 1 : 0]
      },
      n,
      0.5
    )
  )
  const at = (i: number, k: number): Vec => {
    const a = (i / n) * Math.PI * 2
    const r = rings[k]![0] + 0.012
    return [Math.cos(a) * r, y0 + rings[k]![1], -Math.sin(a) * r]
  }
  for (let i = 0; i < 12; i++) {
    for (let k = 0; k < 24; k += 2) {
      stick(s, at(i * 2 + k * 0.5, k), at(i * 2 + (k + 2) * 0.5, k + 2), 0.013, '#eef1f0')
      stick(s, at(i * 2 - k * 0.5, k), at(i * 2 - (k + 2) * 0.5, k + 2), 0.013, '#eef1f0')
    }
  }
  s.lathe(
    0,
    y0 + rings[24]![1],
    0,
    [
      [rings[24]![0] + 0.02, 0],
      [rings[24]![0] + 0.02, 0.06]
    ],
    '#eef1f0',
    16
  )
  neon(s, q => q.ico(0, H + 0.02, 0, 0.05, '#ff5a3c'), 0.9)
  // Parter: nogi w jodełkę i szklany hol
  s.as({glow: 1, gloss: 0.9, season: 'czysty'}, q => q.cylinder(0, 0, 0, 1.12, y0, '#9cc0cd', {sides: 16}))
  for (let i = 0; i < 12; i++) {
    const top = at(i * 2, 0)
    for (const m of [-1, 1]) {
      const a = ((i * 2 + m) / n) * Math.PI * 2
      beam(s, [Math.cos(a) * 1.37, 0, -Math.sin(a) * 1.37], top, 0.055, 0.055, '#eef1f0')
    }
  }
  s.cylinder(0, y0 - 0.03, 0, 1.38, 0.04, '#dfe5e4', {sides: 24})
  s.lathe(
    0,
    y0 - 0.03,
    0,
    [
      [0, 0.001],
      [1.38, 0]
    ],
    '#a9b3b4',
    24
  )
  // Słoik ze wzorcem korniszona
  const [jx, jz] = [1.62, 1.6]
  s.cylinder(jx, 0, jz, 0.27, 0.08, '#8f8a84', {sides: 10})
  for (const [a, h] of [
    [0.4, 0.42],
    [2.4, 0.36],
    [4.4, 0.46]
  ] as const)
    s.as({season: 'czysty'}, q =>
      q.ico(jx + Math.cos(a) * 0.09, 0.09 + h / 2, jz + Math.sin(a) * 0.09, 0.075, ['#5f8f3a', '#6fa544', '#4f7f34'], {
        squash: h / 0.16,
        jag: 0.12
      })
    )
  around(8, a =>
    stick(s, [jx + polar(0.2, a)[0], 0.08, jz + polar(0.2, a)[1]], [jx + polar(0.2, a)[0], 0.58, jz + polar(0.2, a)[1]], 0.01, '#cfe4e4')
  )
  s.as({gloss: 0.8}, q =>
    q.cylinder(jx, 0.58, jz, 0.22, 0.08, '#d9b24a', {sides: 12}).cylinder(jx, 0.3, jz, 0.212, 0.12, '#f2eee4', {sides: 12})
  )
  shine(s, jx, jz, 0.8, '#b8f08a', 0.6)
  lamp(s, -1.7, 1.7)
  lamp(s, 1.7, -1.7)
  tree(s, -1.65, -1.65, 0.9, 6)
  bench(s, -1.62, 1.25, Math.PI / 2)
  flowers(s, -1.72, 0, 0.24, 0.9, 7)
  for (const a of [0.3, 1.9, 3.5, 5.1]) spot(s, ...polar(1.62, a), 1.2, '#cfeedd', 0.7)
  for (const [i, [x, z]] of (
    [
      [0.3, 1.78],
      [-0.4, 1.72],
      [1.2, 1.82]
    ] as const
  ).entries())
    tourist(s, x, z, 110 + i)
  patch(s, 0, 1.6, 0.5, 0.6, '#a9adae', 2)
  return s
})
