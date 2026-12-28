import {hash} from '../../../shared/random.ts'
import {type Seasonal, Shape, shade, type Vec} from '../kit.ts'
import {type Leaves, Plant, range, skirt} from './nature.ts'
import {beam, carved, stick, turned, variants, warp} from './tools.ts'

/**
 * Roślinność, skały i drobiazgi krain. Prawie wszystko ma cechę `czysty`, bo tu nie rządzi pora roku, tylko kraina:
 * palma nie żółknie, a świerk z tajgi ma śnieg namalowany na stałe.
 */
const clean = (): Shape => new Shape().look({season: 'czysty'})

/** Kępa liści, która nie opada na zimę */
function crown(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  leaves: Leaves,
  seed: number,
  o: {tall?: number; sides?: number; jag?: number; season?: Seasonal} = {}
): void {
  s.add(new Plant().bulb(x, y, z, r, leaves, seed, {season: 'czysty', ...o}))
}

/** Pień przez kolejne punkty z promieniem */
const trunk = (s: Shape, points: readonly (readonly [number, number, number, number])[], colors: readonly string[], sides = 6): void =>
  void s.add(new Plant().look({season: 'czysty'}).bole(points, colors, sides))

/** Długi liść wygięty łukiem i złamany wzdłuż nerwu, widoczny z obu stron: palma, bananowiec, paproć */
function frond(
  s: Shape,
  [x, y, z]: Vec,
  a: number,
  long: number,
  wide: number,
  rise: number,
  drop: number,
  color: string,
  parts = 3,
  fold = 0.35
): void {
  const [c, d] = [Math.cos(a), Math.sin(a)]
  const spine = (t: number): Vec => [x + c * long * t, y + rise * Math.sin(t * 2.2) - drop * t * t, z + d * long * t]
  const half = (t: number): number => (t >= 1 ? 0 : wide * Math.sin(Math.PI * (0.16 + t * 0.78)))
  for (let k = 0; k < parts; k++) {
    const [t, u] = [k / parts, (k + 1) / parts]
    const [p, q] = [spine(t), spine(u)]
    for (const side of [1, -1]) {
      const edge = (at: Vec, w: number): Vec => [at[0] - d * w * side, at[1] - w * fold, at[2] + c * w * side]
      const [e, f] = [edge(p, half(t)), edge(q, half(u))]
      const top = shade(color, side > 0 ? 1.08 : 0.94)
      const low = shade(color, 0.72)
      if (side > 0) {
        s.tri(p, e, q, top).tri(p, q, e, low)
        if (half(u)) s.tri(e, f, q, top).tri(e, q, f, low)
      } else {
        s.tri(p, q, e, top).tri(p, e, q, low)
        if (half(u)) s.tri(e, q, f, top).tri(e, f, q, low)
      }
    }
  }
}

/** Kanciasty głaz o podanych barwach, wkopany w ziemię */
const lump = (r: number, h: number, seed: number, colors: readonly [string, string, string], sides = 6): Shape =>
  carved(
    clean().lathe(
      0,
      0,
      0,
      [
        [r * 1.02, -0.06],
        [r, h * 0.42],
        [r * 0.62, h * 0.88],
        [0, h]
      ],
      colors,
      sides,
      seed
    ),
    r * 0.17,
    seed
  )

// --- Sawanna i step ---

const ACACIA = range('#5f7434', '#a9ab52')
const akacja = variants(5, (v, random) => {
  const s = clean()
  const tall = 1.05 + random() * 0.35
  const fork = tall * 0.45
  trunk(
    s,
    [
      [0, -0.02, 0, 0.085],
      [0.03, fork * 0.5, 0, 0.055],
      [0.02, fork, 0, 0.05]
    ],
    ['#6a5140', '#7b5f49']
  )
  const n = 3 + (v % 2)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + v
    const r = 0.36 + random() * 0.14
    const top: Vec = [Math.cos(a) * r, tall - random() * 0.12, Math.sin(a) * r]
    s.tube([[0.02, fork - 0.03, 0], [top[0] * 0.55, fork + (top[1] - fork) * 0.7, top[2] * 0.55], top], 0.034, '#7b5f49', {
      sides: 4,
      r2: 0.012,
      caps: false
    })
    crown(s, top[0], top[1] + 0.05, top[2], 0.36 + random() * 0.08, ACACIA, v * 9 + i, {tall: 0.27, sides: 7, jag: 0.18})
  }
  crown(s, 0, tall + 0.08, 0, 0.34, ACACIA, v * 9 + 7, {tall: 0.3, sides: 7})
  return s.bend(0.25, 1.6, 0.5)
})

/** Baobab: beczka z patykami na czubku, jakby ktoś posadził go do góry nogami */
const baobab = variants(4, (v, random) => {
  const s = clean()
  const tall = 1.25 + random() * 0.45
  const fat = 0.3 + random() * 0.08
  const bark = ['#a58a74', '#947a66', '#b29a82'] as const
  trunk(
    s,
    [
      [0, -0.02, 0, fat * 1.25],
      [0, tall * 0.16, 0, fat],
      [0.02, tall * 0.55, 0, fat * 0.98],
      [0, tall * 0.82, 0, fat * 0.55]
    ],
    bark,
    8
  )
  const g = range('#6f8a3c', '#a4b356')
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + v
    const r = 0.42 + random() * 0.18
    const tip: Vec = [Math.cos(a) * r, tall * (1.02 + random() * 0.16), Math.sin(a) * r]
    s.tube([[0, tall * 0.76, 0], [tip[0] * 0.6, tall * 0.9, tip[2] * 0.6], tip], 0.075, bark[1], {sides: 4, r2: 0.015, caps: false})
    crown(s, tip[0], tip[1] + 0.03, tip[2], 0.15 + random() * 0.05, g, v * 7 + i, {tall: 0.55, sides: 5})
  }
  return s.bend(0.12, 2, 0.8)
})

/** Kopiec termitów */
const termitiera = variants(3, (v, random) => {
  const s = clean()
  for (let i = 0; i < 3; i++) {
    const h = (i ? 0.32 : 0.72) * (0.8 + random() * 0.4)
    s.add(
      lump(0.11 + (i ? 0 : 0.05), h, v * 3 + i, ['#a9623a', '#bd7446', '#cf8755'], 5),
      i ? Math.cos(i * 2.6 + v) * 0.16 : 0,
      0,
      i ? Math.sin(i * 2.6) * 0.16 : 0
    )
  }
  return s
})

/** Kępa wysokiej trawy z piórami: ostnica na stepie, trawa słoniowa na sawannie */
const plume = (tones: readonly string[], feather: string, tall: number): ((seed: number) => Shape) =>
  variants(4, (v, random) => {
    const s = clean()
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + v
      const r = Math.sqrt(i / 11) * 0.12
      const [c, d] = [Math.cos(a), Math.sin(a)]
      const h = tall * (0.65 + random() * 0.45)
      const lean = 0.08 + random() * 0.14
      const w = 0.016
      const [px, pz] = [c * r, d * r]
      const tip: Vec = [px + c * lean, h, pz + d * lean]
      const color = tones[i % tones.length]!
      s.tri([px - d * w, 0, pz + c * w], [px + d * w, 0, pz - c * w], tip, color)
      s.tri([px + d * w, 0, pz - c * w], [px - d * w, 0, pz + c * w], tip, shade(color, 0.86))
      if (i % 3) continue
      const f: Vec = [tip[0] + c * 0.05, tip[1] + 0.12, tip[2] + d * 0.05]
      s.tri([tip[0] - d * 0.022, tip[1] - 0.03, tip[2] + c * 0.022], [tip[0] + d * 0.022, tip[1] - 0.03, tip[2] - c * 0.022], f, feather)
      s.tri([tip[0] + d * 0.022, tip[1] - 0.03, tip[2] - c * 0.022], [tip[0] - d * 0.022, tip[1] - 0.03, tip[2] + c * 0.022], f, feather)
    }
    return s.bend(1, tall)
  })
const ostnica = plume(['#cdbb63', '#b9a854', '#ddcc7c'], '#f4ecd2', 0.42)
const sloniowa = plume(['#cf9f43', '#b98a3a', '#dfb45a'], '#e9cf8e', 0.5)
const pampas = plume(['#a9b26a', '#c3c07c', '#94a05c'], '#fbf2e0', 0.62)

// --- Pustynia ---

/** Żebrowany słup kaktusa */
function column(s: Shape, points: readonly Vec[], r: number, seed: number): void {
  const g = seed % 2 ? '#4f8a4a' : '#5b9450'
  s.tube(points, r, g, {sides: 7, caps: false})
  const [x, y, z] = points.at(-1)!
  s.lathe(
    x,
    y,
    z,
    [
      [r, 0],
      [r * 0.7, r * 0.75],
      [0, r * 1.05]
    ],
    [shade(g, 1.08), shade(g, 1.2)],
    7
  )
}
const saguaro = variants(5, (v, random) => {
  const s = clean()
  const tall = 0.85 + random() * 0.5
  column(
    s,
    [
      [0, -0.02, 0],
      [0, tall, 0]
    ],
    0.095,
    v
  )
  const arms = [2, 3, 1, 2, 0][v]!
  for (let i = 0; i < arms; i++) {
    const a = i * 2.7 + v
    const y = tall * (0.34 + i * 0.16)
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const up = y + 0.24 + random() * 0.18
    column(
      s,
      [
        [c * 0.06, y, d * 0.06],
        [c * 0.2, y + 0.015, d * 0.2],
        [c * 0.235, y + 0.09, d * 0.235],
        [c * 0.235, up, d * 0.235]
      ],
      0.055,
      v
    )
  }
  if (v % 2)
    for (let i = 0; i < 3; i++) s.ico(Math.cos(i * 2.1) * 0.05, tall + 0.085, Math.sin(i * 2.1) * 0.05, 0.034, ['#f3a5b8', '#e8748f'])
  return s
})
const opuncja = variants(4, (v, random) => {
  const s = clean()
  const pad = (x: number, y: number, z: number, r: number, turn: number, tilt: number): void => {
    const one = clean().ico(0, r, 0, r, ['#6a9a4c', '#7dab58', '#5c8a44'], {jag: 0.05, seed: v})
    s.add(
      turned(
        warp(one, ([px, py, pz]) => [px, py * 1.12, pz * 0.3]),
        0,
        0,
        tilt
      ),
      x,
      y,
      z,
      turn
    )
  }
  pad(0, -0.02, 0, 0.13, v, 0)
  pad(0.03, 0.2, 0, 0.1, v + 0.5, -0.5)
  pad(-0.03, 0.2, 0.01, 0.105, v + 0.2, 0.45)
  if (v % 2) pad(0.1, 0.36, 0, 0.075, v + 1, -0.25)
  for (let i = 0; i < 4; i++) s.ico(-0.09 + i * 0.06, 0.4 + random() * 0.06, (random() - 0.5) * 0.05, 0.024, i % 2 ? '#d8436a' : '#f0b03c')
  return s
})
const beczka = variants(3, v => {
  const s = clean()
  for (let i = 0; i < 1 + v; i++) {
    const [x, z, r] = [i * 0.2 - v * 0.08, (i % 2) * 0.12, 0.13 - i * 0.025]
    for (let k = 0; k < 8; k++) {
      const [a, b] = [(k / 8) * 6.2832, ((k + 1) / 8) * 6.2832]
      const at = (t: number, q: number, y: number): Vec => [x + Math.cos(t) * r * q, y * r * 1.7, z + Math.sin(t) * r * q]
      const m = (a + b) / 2
      for (const [t, u, tone] of [
        [a, m, '#5c8f4c'],
        [m, b, '#7bab5c']
      ] as const) {
        const [q, w] = t === a ? [0.86, 1.06] : [1.06, 0.86]
        s.quad(at(u, w * 0.8, 0), at(t, q * 0.8, 0), at(t, q, 0.5), at(u, w, 0.5), tone)
        s.tri(at(t, q, 0.5), [x, r * 1.75, z], at(u, w, 0.5), shade(tone, 1.12))
      }
    }
    s.cylinder(x, r * 1.6, z, r * 0.34, 0.05, '#ee7aa0', {sides: 5, r2: r * 0.5, top: '#f7cf5a'})
  }
  return s
})
const DATE = ['#5f8a42', '#6f9a4a', '#527a3a'] as const
/** Palma: pierścieniowaty pień, pióropusz i coś okrągłego, co kiedyś spadnie */
const palm = (kind: 'kokos' | 'daktyl'): ((seed: number) => Shape) =>
  variants(5, (v, random) => {
    const s = clean()
    const tall = (kind === 'kokos' ? 1.25 : 1.05) + random() * 0.45
    const lean = kind === 'kokos' ? 0.2 + random() * 0.3 : random() * 0.08
    const at = (t: number): readonly [number, number, number, number] => [lean * t * t, tall * t, 0, 0.062 - t * 0.024]
    trunk(
      s,
      [0, 0.12, 0.3, 0.48, 0.66, 0.84, 1].map(at),
      kind === 'kokos' ? ['#a98b66', '#93754f', '#a98b66', '#93754f'] : ['#8d6f4c', '#75593c']
    )
    const top: Vec = [lean, tall, 0]
    const n = 8
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + v
      const green = kind === 'kokos' ? ['#5fa544', '#74b64c', '#4c9440'][i % 3]! : DATE[i % 3]!
      frond(s, top, a, 0.58 + random() * 0.14, 0.11, 0.16 + (i % 2) * 0.12, 0.3 + random() * 0.18, green, 3)
    }
    for (let i = 0; i < 4; i++) {
      const [c, d] = [Math.cos(i * 1.6 + v), Math.sin(i * 1.6 + v)]
      if (kind === 'kokos') s.ico(top[0] + c * 0.07, tall - 0.05, d * 0.07, 0.046, ['#7a5434', '#8d6440'])
      else s.cylinder(top[0] + c * 0.09, tall - 0.14, d * 0.09, 0.012, 0.13, '#c9782e', {sides: 4, r2: 0.035})
    }
    return s.bend(0.35, tall + 0.4, 0.3)
  })
const palma = palm('kokos')
const daktylowiec = palm('daktyl')

/** Czaszka z rogami albo klatka z żeber: klasyka pustyni */
const kosci = variants(3, v => {
  const s = clean()
  const bone = '#efe6d2'
  if (v < 2) {
    s.add(turned(clean().ico(0, 0, 0, 0.1, [bone, shade(bone, 0.93)], {jag: 0.06, seed: v}), 0.3), 0, 0.075, 0)
    s.box(0.13, 0.02, 0, 0.13, 0.07, 0.09, bone, {taper: 0.8})
    for (const k of [-1, 1]) {
      s.box(0.055, 0.09, k * 0.062, 0.045, 0.045, 0.02, '#3a3230')
      s.tube(
        [
          [-0.02, 0.12, k * 0.08],
          [-0.04, 0.17, k * 0.19],
          [0.02, 0.27, k * 0.24]
        ],
        0.024,
        shade(bone, 0.95),
        {sides: 4, r2: 0.004}
      )
    }
    return s
  }
  s.tube(
    [
      [-0.34, 0.05, 0],
      [0, 0.17, 0],
      [0.32, 0.12, 0]
    ],
    0.028,
    bone,
    {sides: 5, r2: 0.018}
  )
  for (let i = 0; i < 5; i++)
    for (const k of [-1, 1]) {
      const x = -0.22 + i * 0.11
      s.tube(
        [
          [x, 0.14, 0],
          [x + 0.02, 0.2, k * 0.12],
          [x + 0.03, -0.01, k * 0.17]
        ],
        0.014,
        bone,
        {sides: 3, r2: 0.008, caps: false}
      )
    }
  return s
})

/** Zmarszczki piasku nawiane pod wiatr */
const wydma = variants(4, (v, random) => {
  const s = clean()
  const long = 0.5 + random() * 0.25
  for (let i = 0; i < 6; i++) {
    const [t, u] = [i / 6, (i + 1) / 6]
    const h = (k: number): number => Math.sin(k * Math.PI) * (0.1 + v * 0.02)
    const x = (k: number): number => (k - 0.5) * long * 2
    const bow = (k: number): number => Math.sin(k * Math.PI) * 0.16
    s.quad(
      [x(t), -0.01, bow(t) + 0.34],
      [x(u), -0.01, bow(u) + 0.34],
      [x(u), h(u), bow(u)],
      [x(t), h(t), bow(t)],
      i % 2 ? '#f0cf8c' : '#ebc680'
    )
    s.quad([x(u), -0.01, bow(u) - 0.14], [x(t), -0.01, bow(t) - 0.14], [x(t), h(t), bow(t)], [x(u), h(u), bow(u)], '#d5a962')
  }
  return s
})

// --- Czerwone kaniony ---

const RED = ['#8f3a28', '#c25a36', '#e29a66', '#b5482c', '#d9774a', '#a34530'] as const
/** Skalna wieża z poziomych warstw; `shape` podaje promień na danej wysokości 0-1 */
function layers(h: number, seed: number, radius: (t: number) => number, tones: readonly string[] = RED, sides = 7): Shape {
  const n = Math.max(4, Math.round(h / 0.17))
  const rings: [number, number][] = []
  const colors: string[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const bump = 1 + ((hash(seed, i, 6) & 255) / 255 - 0.5) * 0.22
    rings.push([radius(t) * bump, h * t - (i ? 0 : 0.05)])
    colors.push(tones[hash(seed, i, 7) % tones.length]!)
  }
  rings.push([0, h * 1.02])
  colors[n] = shade(tones[2 % tones.length]!, 1.05)
  return carved(clean().lathe(0, 0, 0, rings, colors, sides, seed), 0.028, seed)
}
const iglica = variants(5, (v, random) => {
  const s = clean()
  s.add(layers(1.3 + random() * 0.8, v + 3, t => 0.24 - t * 0.13 + Math.max(0, t - 0.8) * 0.35))
  if (v % 2)
    s.add(
      layers(0.7 + random() * 0.4, v + 13, t => 0.17 - t * 0.08),
      0.3,
      0,
      0.1
    )
  s.add(lump(0.1, 0.1, v, [RED[0], RED[3], RED[4]]), -0.24, 0, 0.2)
  return s
})
/** Kamień na nóżce, którą wiatr podgryza od lat */
const grzybek = variants(4, (v, random) => {
  const s = clean()
  const h = 0.75 + random() * 0.35
  s.add(layers(h, v + 21, t => (t < 0.55 ? 0.2 - t * 0.16 : 0.12 + Math.sin((t - 0.55) * 6) * 0.26)))
  return s
})
const lukSkalny = variants(3, (v, random) => {
  const s = clean()
  const wide = 0.42 + random() * 0.1
  const high = 0.72 + random() * 0.25
  const points = Array.from({length: 8}, (_, i): Vec => {
    const a = Math.PI * (i / 7)
    return [Math.cos(a) * wide, Math.sin(a) * high - 0.04, Math.sin(i * 1.7 + v) * 0.03]
  })
  for (let i = 0; i < 7; i++)
    s.tube([points[i]!, points[i + 1]!], 0.17 - Math.sin((i + 0.5) * 0.449) * 0.06, RED[(i + v) % 6]!, {
      sides: 6,
      r2: 0.17 - Math.sin((i + 1.5) * 0.449) * 0.06
    })
  return carved(s, 0.03, v)
})
const glazCzerwony = variants(5, (v, random) => {
  const s = clean().add(lump(0.24 + random() * 0.1, 0.24 + random() * 0.16, v + 5, [RED[0], RED[1], RED[2]]))
  if (v % 2) s.add(lump(0.13, 0.14, v + 9, [RED[3], RED[4], RED[2]]), 0.27, 0, 0.12)
  return s
})
const krzakSuchy = variants(3, (v, random) => {
  const s = clean()
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + v
    const r = 0.14 + random() * 0.08
    const tip: Vec = [Math.cos(a) * r, 0.14 + random() * 0.14, Math.sin(a) * r]
    stick(s, [0, 0, 0], tip, 0.008, '#9a7a56')
    stick(s, tip, [tip[0] * 1.25 + 0.04, tip[1] + 0.07, tip[2] * 1.2], 0.005, '#b0906a')
  }
  return s
})

// --- Zimne strony ---

const SNOWY = [
  ['#1f4433', '#2f5f45', '#eef4fa'],
  ['#24493a', '#37684c', '#f5f9fc'],
  ['#2a4a44', '#3f6a5a', '#e6eff7']
] as const
/** Świerk w czapach śniegu: co druga ścianka jest biała, więc zieleń zostaje w cieniu */
const swierkSnieg = variants(6, (v, random) => {
  const s = clean()
  const tall = 1.3 + (v % 3) * 0.32 + random() * 0.15
  s.cylinder(0, -0.02, 0, 0.05, tall * 0.36, '#4a372c', {sides: 5, r2: 0.03})
  const tiers = v % 3 === 2 ? 5 : 4
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers
    const y = 0.18 + t * (tall - 0.26)
    const r = (0.36 + (v % 2) * 0.05) * (1 - t * 0.8)
    const h = ((tall - y) * 1.25) / (tiers - i * 0.72)
    skirt(s, y, r, h, SNOWY[v % 3]!, v * 9 + i, i > 2 ? 5 : 6)
    // Czapa śniegu leży na piętrze i jest od niego odrobinę mniejsza
    skirt(s, y + h * 0.16 + 0.02, r * 0.78, h * 0.86, ['#c9d8e8', '#f4f8fc', '#e4edf6'], v * 9 + i + 40, 5)
  }
  return s.bend(0.18, 2, 0.4)
})
const mrowisko = variants(2, v => {
  const s = clean().add(lump(0.24, 0.26, v, ['#6a4a32', '#7d5a3c', '#8f6c48']))
  for (let i = 0; i < 6; i++)
    stick(
      s,
      [Math.cos(i) * 0.16, 0.08 + (i % 3) * 0.04, Math.sin(i) * 0.16],
      [Math.cos(i + 0.5) * 0.24, 0.04, Math.sin(i + 0.5) * 0.24],
      0.007,
      '#a98a5c'
    )
  return s
})
/** Brzózka karłowata: krzaczek po kostki, czerwony jak ognisko */
const karzelek = variants(4, (v, random) => {
  const s = clean()
  const g = [range('#8a3a26', '#d9743c'), range('#a5602c', '#e0a448'), range('#6f6a34', '#aaa652'), range('#7a2f2c', '#c4524a')][v]!
  for (let i = 0; i < 3; i++)
    crown(s, Math.cos(i * 2.1 + v) * 0.13, 0.07 + random() * 0.03, Math.sin(i * 2.1 + v) * 0.13, 0.12, g, v * 5 + i, {tall: 0.6, sides: 5})
  return s
})
/** Poduchy mchów i porostów */
const porost = variants(4, v => {
  const s = clean()
  const tones = [
    ['#b8c4a0', '#d3dbbd'],
    ['#c98a3c', '#e2aa55'],
    ['#7f9460', '#9db07a'],
    ['#b35a48', '#cf7c62']
  ] as const
  for (let i = 0; i < 4; i++) {
    const [a, b] = tones[(v + i) % 4]!
    s.ico(Math.cos(i * 2.4) * 0.17 * Math.sqrt(i), 0, Math.sin(i * 2.4) * 0.17 * Math.sqrt(i), 0.12 - i * 0.012, [a, b], {
      squash: 0.45,
      jag: 0.12,
      seed: v + i,
      flat: 0.1
    })
  }
  return s
})
/** Kopczyk z kamieni, po którym pasterz poznaje drogę; co trzeci ma ręce */
const kopiec = variants(3, (v, random) => {
  const s = clean()
  const tone = (): string => ['#8d8a86', '#a19c94', '#77757a'][Math.floor(random() * 3)]!
  if (v === 2) {
    for (const k of [-1, 1]) s.box(k * 0.09, 0, 0, 0.09, 0.24, 0.1, tone(), {taper: 0.85})
    s.box(0, 0.24, 0, 0.32, 0.08, 0.12, tone())
      .box(0, 0.32, 0, 0.17, 0.16, 0.11, tone())
      .box(0.01, 0.48, 0, 0.44, 0.07, 0.11, tone())
      .box(0, 0.55, 0, 0.12, 0.11, 0.1, tone(), {taper: 0.8})
    return carved(s, 0.018, 3)
  }
  let y = 0
  for (let i = 0; i < 6; i++) {
    const r = 0.17 - i * 0.022
    s.ico((random() - 0.5) * 0.03, y + r * 0.42, (random() - 0.5) * 0.03, r, [tone(), tone()], {squash: 0.46, jag: 0.14, seed: v * 7 + i})
    y += r * 0.72
  }
  return s
})
const ICE = ['#8fc3e4', '#b9dcf0', '#e2f2fb'] as const
const lodowaBryla = variants(5, (v, random) => {
  const s = clean().look({gloss: 0.55})
  s.add(
    carved(
      clean()
        .look({gloss: 0.55})
        .box(0, -0.05, 0, 0.42 + random() * 0.2, 0.34 + random() * 0.35, 0.34 + random() * 0.14, ICE[0], {taper: 0.72, top: '#f6fafd'}),
      0.07,
      v
    )
  )
  if (v % 2)
    s.add(
      carved(clean().look({gloss: 0.55}).box(0, -0.04, 0, 0.24, 0.26, 0.22, ICE[1], {taper: 0.6, top: '#f6fafd'}), 0.05, v + 5),
      0.32,
      0,
      0.14,
      0.6
    )
  return s
})
/** Kolce lodu wyrastające z jednego miejsca */
const lodowaIglica = variants(4, (v, random) => {
  const s = clean().look({gloss: 0.7})
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + v
    const h = (i ? 0.45 : 1.05) * (0.7 + random() * 0.6)
    const r = i ? 0.13 : 0
    const lean = i ? 0.3 : 0.04
    const spike = clean()
      .look({gloss: 0.7})
      .lathe(
        0,
        -0.05,
        0,
        [
          [0.085, 0],
          [0.075, h * 0.45],
          [0, h]
        ],
        [ICE[0], ICE[2]],
        5,
        i
      )
    s.add(
      warp(spike, ([x, y, z]) => [x + y * lean * Math.cos(a), y, z + y * lean * Math.sin(a)]),
      Math.cos(a) * r,
      0,
      Math.sin(a) * r
    )
  }
  return s
})
const zaspa = variants(4, (v, random) => {
  const s = clean()
  for (let i = 0; i < 3; i++)
    s.ico((i - 1) * 0.24, 0, (random() - 0.5) * 0.2, 0.2 + random() * 0.08, ['#f7fafd', '#e8f0f7', '#dbe7f2'], {
      squash: 0.42,
      jag: 0.08,
      seed: v * 3 + i,
      flat: 0.05
    })
  return s
})
const kra = variants(3, v => {
  const s = clean().look({gloss: 0.35})
  for (let i = 0; i < 2 + v; i++) {
    const [x, z, r] = [Math.cos(i * 2.2 + v) * 0.24 * i, Math.sin(i * 2.2 + v) * 0.24 * i, 0.26 - i * 0.05]
    s.add(
      carved(
        clean()
          .look({gloss: 0.35})
          .cylinder(0, -0.04, 0, r, 0.09, ICE[1], {sides: 6, r2: r * 0.94, top: '#f4f9fd'}),
        0.03,
        v + i
      ),
      x,
      0,
      z
    )
  }
  return s
})
const balwan = variants(2, v => {
  const s = clean()
    .ico(0, 0.17, 0, 0.2, ['#ffffff', '#eef4fa'], {detail: 1})
    .ico(0, 0.42, 0, 0.14, ['#ffffff', '#eef4fa'])
    .ico(0, 0.6, 0, 0.1, ['#ffffff', '#eef4fa'])
  s.add(turned(clean().cylinder(0, 0, 0, 0.022, 0.12, '#ee7f2c', {sides: 5, r2: 0}), Math.PI / 2), 0, 0.6, 0.09)
  for (const k of [-1, 1]) {
    s.box(k * 0.036, 0.63, 0.085, 0.02, 0.02, 0.02, '#26262e')
    stick(s, [k * 0.12, 0.44, 0], [k * 0.32, 0.56, 0.03], 0.01, '#6b4d36')
  }
  // Kolejarska czapka albo wiadro, zależnie od stanowiska
  if (v) s.cylinder(0, 0.67, 0, 0.1, 0.07, '#14284b', {sides: 8, r2: 0.12, top: '#1d3868'}).box(0, 0.67, 0.1, 0.14, 0.014, 0.08, '#26262e')
  else s.cylinder(0, 0.66, 0, 0.1, 0.13, '#c4452f', {sides: 8, r2: 0.075})
  return s.box(0, 0.51, 0, 0.22, 0.045, 0.22, v ? '#d8322a' : '#2f78b7')
})
const iglo = variants(1, () => {
  const s = clean()
  s.lathe(
    0,
    0,
    0,
    [
      [0.44, 0],
      [0.42, 0.16],
      [0.32, 0.32],
      [0.17, 0.42],
      [0, 0.45]
    ],
    ['#e9f1f8', '#f6fafd', '#e2ecf5', '#fbfdff'],
    9
  )
  s.barrel(0.42, 0.06, 0, 0.17, 0.26, '#eaf2f9', {sides: 8, cap: '#2b3a55'})
  return s
})

// --- Mokro ---

/** Cypryśnik: pień rozlany u dołu i siwe brody mchu */
const cyprysnik = variants(5, (v, random) => {
  const s = clean()
  const tall = 1.25 + random() * 0.4
  trunk(
    s,
    [
      [0, -0.25, 0, 0.24],
      [0, 0.08, 0, 0.13],
      [0.02, 0.4, 0, 0.07],
      [0, tall, 0, 0.03]
    ],
    ['#5c4d3e', '#6b5a48', '#77654f'],
    7
  )
  const g = range('#3f5a34', '#7f9250')
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + v
    const r = 0.26 + random() * 0.12
    const [x, y, z] = [Math.cos(a) * r, tall * (0.68 + i * 0.1), Math.sin(a) * r]
    crown(s, x, y, z, 0.24, g, v * 5 + i, {tall: 0.5, sides: 6, jag: 0.2})
    for (let k = 0; k < 3; k++) {
      const [mx, mz] = [x + Math.cos(k * 2.1) * 0.13, z + Math.sin(k * 2.1) * 0.13]
      const low = y - 0.26 - random() * 0.2
      for (const f of [1, -1])
        s.tri([mx - 0.03 * f, y - 0.03, mz], [mx + 0.03 * f, y - 0.03, mz], [mx, low, mz + 0.01], f > 0 ? '#a5ad8a' : '#8d957a')
    }
  }
  return s.bend(0.3, 1.7, 0.4)
})
/** Namorzyn stoi na szczudłach, bo nie lubi mokrych stóp */
const namorzyn = variants(4, (v, random) => {
  const s = clean()
  const up = 0.34
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + v
    const r = 0.26 + random() * 0.1
    s.tube(
      [
        [0, up + 0.05, 0],
        [Math.cos(a) * r * 0.65, up * 0.75, Math.sin(a) * r * 0.65],
        [Math.cos(a) * r, -0.3, Math.sin(a) * r]
      ],
      0.024,
      '#7d6450',
      {sides: 3, r2: 0.014, caps: false}
    )
  }
  trunk(
    s,
    [
      [0, up, 0, 0.055],
      [0.02, up + 0.35, 0, 0.04]
    ],
    ['#8b715b'],
    5
  )
  const g = range('#2f6a3c', '#86b04c')
  for (let i = 0; i < 4; i++)
    crown(s, Math.cos(i * 1.7 + v) * 0.24, up + 0.42 + (i % 2) * 0.12, Math.sin(i * 1.7 + v) * 0.24, 0.24, g, v * 6 + i, {
      tall: 0.66,
      sides: 6
    })
  return s.bend(0.3, 1.2, 0.4)
})
/** But, który ktoś zostawił bagnu */
const kalosz = variants(1, () => {
  const s = clean().look({gloss: 0.5})
  s.cylinder(0, 0.02, 0, 0.07, 0.2, '#e0b72c', {sides: 7, r2: 0.08, top: '#2b2a26'}).bevel(0.07, 0, 0, 0.2, 0.09, 0.13, '#e0b72c', {
    r: 0.03
  })
  return turned(s, 0.25, 0.4, -0.2)
})

// --- Dżungla, bambus, tropiki ---

const JUNGLE = [range('#1f5a2c', '#6fae3f'), range('#256634', '#86bf4a'), range('#1c4f33', '#4f9a45')]
/** Olbrzym z korzeniami jak płetwy, piętrową koroną i lianami */
const olbrzym = variants(6, (v, random) => {
  const s = clean()
  const tall = 1.7 + random() * 0.6
  trunk(
    s,
    [
      [0, -0.02, 0, 0.13],
      [0, 0.35, 0, 0.085],
      [0.03, tall, 0, 0.05]
    ],
    ['#8a7763', '#9b8872'],
    6
  )
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + v
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const fin: [Vec, Vec, Vec] = [
      [c * 0.3, -0.02, d * 0.3],
      [c * 0.05, -0.02, d * 0.05],
      [c * 0.06, 0.46, d * 0.06]
    ]
    s.tri(fin[0], fin[1], fin[2], '#857259').tri(fin[1], fin[0], fin[2], '#74634d')
  }
  const g = JUNGLE[v % 3]!
  crown(s, 0.03, tall + 0.08, 0, 0.42, g, v * 8, {tall: 0.5, sides: 7})
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + v
    const r = 0.38 + random() * 0.1
    const [x, y, z] = [Math.cos(a) * r, tall - 0.1 - (i % 2) * 0.22, Math.sin(a) * r]
    s.tube(
      [
        [0.02, y - 0.25, 0],
        [x, y, z]
      ],
      0.028,
      '#8a7763',
      {sides: 3, r2: 0.01, caps: false}
    )
    crown(s, x, y, z, 0.3 + random() * 0.05, g, v * 8 + i + 1, {tall: 0.5, sides: 6, jag: 0.18})
    if (i % 2) continue
    const low = 0.25 + random() * 0.4
    s.tube(
      [
        [x, y - 0.1, z],
        [x * 0.8, (y + low) / 2, z * 1.05],
        [x * 0.9, low, z]
      ],
      0.01,
      '#4f7a35',
      {sides: 3, caps: false}
    )
    crown(s, x * 0.9, low, z, 0.05, g, i, {sides: 5})
  }
  return s.bend(0.22, 2.4, 0.8)
})
const bananowiec = variants(4, (v, random) => {
  const s = clean()
  const tall = 0.5 + random() * 0.2
  s.cylinder(0, -0.02, 0, 0.06, tall, '#8fa552', {sides: 6, r2: 0.045})
  for (let i = 0; i < 7; i++)
    frond(
      s,
      [0, tall - 0.03, 0],
      i * 0.93 + v,
      0.5 + random() * 0.14,
      0.12,
      0.36,
      0.22 + random() * 0.2,
      ['#6db33f', '#83c34c', '#58a03a'][i % 3]!,
      3,
      0.25
    )
  if (v % 2)
    for (let i = 0; i < 6; i++)
      s.tube(
        [
          [0.08 + (i % 2) * 0.03, tall - 0.12 - (i >> 1) * 0.045, (i % 2 ? 1 : -1) * 0.015],
          [0.15, tall - 0.08 - (i >> 1) * 0.045, (i % 2 ? 1 : -1) * 0.04]
        ],
        0.014,
        '#f3cf3c',
        {sides: 4, r2: 0.008}
      )
  return s.bend(0.5, 1, 0.2)
})
const paproc = variants(4, (v, random) => {
  const s = clean()
  const tall = v % 2 ? 0.45 + random() * 0.25 : 0.03
  if (v % 2) s.cylinder(0, -0.02, 0, 0.05, tall, '#5b4636', {sides: 5, r2: 0.035})
  for (let i = 0; i < 8; i++)
    frond(s, [0, tall, 0], i * 0.785 + v, 0.36 + random() * 0.08, 0.075, 0.2, 0.18, i % 2 ? '#4f9a3c' : '#69b048', 3)
  return s.bend(0.5, tall + 0.3)
})
/** Krzak o liściach jak parasole, z kwiatem, na który szkoda słów */
const monstera = variants(5, (v, random) => {
  const s = clean()
  for (let i = 0; i < 6; i++)
    frond(s, [0, 0.02, 0], i * 1.05 + v, 0.24 + random() * 0.09, 0.1, 0.26, 0.05, ['#2f7a3a', '#3f8f42', '#56a34a'][i % 3]!, 2, 0.15)
  const petal = ['#f0436a', '#ff9a2e', '#f7e04a', '#d45ae0', '#ff6a4a'][v]!
  for (let i = 0; i < 2; i++) {
    const [x, z, y] = [Math.cos(i * 2.8 + v) * 0.1, Math.sin(i * 2.8 + v) * 0.1, 0.24 + i * 0.05]
    stick(s, [0, 0, 0], [x, y, z], 0.009, '#4f8a3a')
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257
      const [p, q, t]: [Vec, Vec, Vec] = [
        [x, y, z],
        [x + Math.cos(a) * 0.075, y + 0.04, z + Math.sin(a) * 0.075],
        [x + Math.cos(a + 0.9) * 0.05, y + 0.03, z + Math.sin(a + 0.9) * 0.05]
      ]
      s.tri(p, t, q, petal).tri(p, q, t, shade(petal, 0.8))
    }
  }
  return s.bend(0.4, 0.4)
})
/** Kamienna głowa zapomnianego boga, porośnięta mchem */
const posag = variants(3, v => {
  const s = clean()
  const [a, b] = v === 1 ? ['#8f8f80', '#a5a592'] : ['#7f8a78', '#97a08a']
  s.box(0, -0.03, 0, 0.42, 0.68, 0.36, a, {taper: 0.86, top: b})
    .box(0, 0.4, 0.17, 0.38, 0.09, 0.08, b)
    .box(0, 0.2, 0.2, 0.09, 0.24, 0.1, b, {taper: 0.7})
  for (const k of [-1, 1]) s.box(k * 0.1, 0.33, 0.165, 0.09, 0.05, 0.03, '#3d4438').box(k * 0.22, 0.22, 0, 0.07, 0.24, 0.14, b)
  s.box(0, 0.09, 0.165, 0.2, 0.05, 0.04, '#4a5244')
  const out = carved(s, 0.022, v + 2)
  crown(out, 0.04, 0.68, 0, 0.18, JUNGLE[1]!, v, {tall: 0.35})
  crown(out, -0.2, 0.05, 0.1, 0.12, JUNGLE[0]!, v + 3, {tall: 0.6, sides: 5})
  return out
})

const bambus = variants(6, (v, random) => {
  const s = clean()
  const n = 6 + (v % 3)
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + v
    const r = Math.sqrt(i / n) * 0.36
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const tall = 1.35 + random() * 0.95
    const lean = (random() - 0.5) * 0.24
    const green = ['#8fbf4a', '#a6cd5c', '#7aad42', '#c2cf62'][Math.floor(random() * 4)]!
    const at = (t: number): Vec => [x + lean * t * t, tall * t, z + lean * 0.6 * t * t]
    for (let k = 0; k < 3; k++)
      s.tube([at(k / 3), at((k + 0.97) / 3)], 0.026 - k * 0.004, k % 2 ? shade(green, 1.07) : green, {
        sides: 4,
        r2: 0.023 - k * 0.004,
        caps: false
      })
    for (let k = 0; k < 4; k++) {
      const p = at(0.6 + k * 0.13)
      const b = k * 2.3 + i
      const [c, d] = [Math.cos(b) * 0.2, Math.sin(b) * 0.2]
      const tone = k % 2 ? '#7db043' : '#9cc957'
      s.tri(p, [p[0] + c - d * 0.22, p[1] + 0.03, p[2] + d + c * 0.22], [p[0] + c * 1.2, p[1] - 0.09, p[2] + d * 1.2], tone)
      s.tri(p, [p[0] + c * 1.2, p[1] - 0.09, p[2] + d * 1.2], [p[0] + c - d * 0.22, p[1] + 0.03, p[2] + d + c * 0.22], shade(tone, 0.82))
    }
  }
  return s.bend(0.6, 2.2, 0.3)
})
const ped = variants(3, (v, random) => {
  const s = clean()
  for (let i = 0; i < 3; i++)
    s.lathe(
      (random() - 0.5) * 0.4,
      0,
      (random() - 0.5) * 0.4,
      [
        [0.045, 0],
        [0.036, 0.1 + v * 0.03],
        [0, 0.22 + v * 0.05]
      ],
      ['#b08a4a', '#8fae4c'],
      5,
      i
    )
  return s
})
const lezak = variants(3, v => {
  const s = clean()
  const cloth = ['#e8543c', '#2f9fc4', '#f3b72e'][v]!
  for (const z of [-0.11, 0.11]) {
    beam(s, [-0.2, 0.02, z], [0.2, 0.2, z], 0.024, 0.024, '#c49a63')
    beam(s, [0.17, 0.02, z], [-0.1, 0.24, z], 0.024, 0.024, '#c49a63')
  }
  s.quad([-0.17, 0.05, 0.1], [0.19, 0.2, 0.1], [0.19, 0.2, -0.1], [-0.17, 0.05, -0.1], cloth).quad(
    [-0.17, 0.045, -0.1],
    [0.19, 0.195, -0.1],
    [0.19, 0.195, 0.1],
    [-0.17, 0.045, 0.1],
    shade(cloth, 0.8)
  )
  // Parasol jest większy niż leżak, bo oparzenia też
  s.cylinder(0.02, 0, -0.26, 0.014, 0.66, '#efe6d2', {sides: 4})
  for (let i = 0; i < 8; i++) {
    const at = (k: number): Vec => [0.02 + Math.cos(k * 0.785) * 0.34, 0.56, -0.26 + Math.sin(k * 0.785) * 0.34]
    s.tri(at(i + 1), at(i), [0.02, 0.72, -0.26], i % 2 ? '#fff6e4' : cloth).tri(at(i), at(i + 1), [0.02, 0.7, -0.26], shade(cloth, 0.7))
  }
  return s
})
const wrak = variants(2, v => {
  const s = clean()
  for (let i = 0; i < 6; i++) {
    const x = -0.45 + i * 0.17
    const w = Math.sin((i + 1) * 0.45) * 0.24
    for (const k of [-1, 1])
      if ((i + k + v) % 5)
        s.tube(
          [
            [x, 0, 0],
            [x, 0.06, k * w],
            [x + 0.02, 0.26 + (i % 2) * 0.07, k * w * 1.2]
          ],
          0.018,
          '#7d6248',
          {sides: 3, caps: false}
        )
  }
  beam(s, [-0.55, 0.02, 0], [0.52, 0.06, 0], 0.05, 0.05, '#6b523c')
  for (let i = 0; i < 3; i++)
    beam(s, [-0.42, 0.06 + i * 0.07, 0.17 + i * 0.03], [0.3, 0.05 + i * 0.07, 0.2 + i * 0.02], 0.02, 0.055, i % 2 ? '#8f7455' : '#7d6248')
  beam(s, [-0.05, 0.04, 0], [0.16, 0.85, -0.08], 0.035, 0.035, '#8f7455', {tip: 0.6})
  return turned(s, v ? 0.22 : -0.18)
})

// --- Wiśnie, klony, lawenda, wrzosy ---

const PINK = [range('#d77a98', '#ffdbe4'), range('#e08fa8', '#fff0f3'), range('#cf6a8e', '#f9c3d2')]
const blossom = (tones: readonly Leaves[], bark: readonly [string, string]): ((seed: number) => Shape) =>
  variants(6, (v, random) => {
    const s = clean()
    const tall = 0.42 + random() * 0.18
    const lean = (random() - 0.5) * 0.26
    trunk(
      s,
      [
        [0, -0.02, 0, 0.1],
        [lean * 0.4, tall * 0.5, 0, 0.06],
        [lean, tall, 0, 0.05]
      ],
      bark
    )
    const g = tones[v % tones.length]!
    const n = 4
    for (let i = 0; i < n; i++) {
      const a = i * (6.28 / n) + v
      const r = 0.33 + random() * 0.14
      const e: Vec = [lean + Math.cos(a) * r, tall + 0.22 + random() * 0.26, Math.sin(a) * r]
      s.tube([[lean, tall - 0.03, 0], [lean + Math.cos(a) * r * 0.5, tall + 0.1, Math.sin(a) * r * 0.5], e], 0.034, bark[1], {
        sides: 4,
        r2: 0.01,
        caps: false
      })
      crown(s, e[0], e[1] + 0.04, e[2], 0.26 + random() * 0.07, g, v * 9 + i, {tall: 0.72, sides: 6, jag: 0.17})
    }
    crown(s, lean, tall + 0.55, 0, 0.31, g, v * 9 + 7, {tall: 0.74, sides: 7})
    return s.bend(0.35, 1.4, 0.4)
  })
const kwitnaca = blossom(PINK, ['#4a3734', '#5d4640'])
const klon = blossom(
  [range('#a5301c', '#f07a34'), range('#c4581c', '#f7b23c'), range('#8f2420', '#dd4a30'), range('#b5801e', '#f5d04c')],
  ['#4f3a2c', '#654a37']
)

const torii = variants(1, () => {
  const s = clean()
  const red = '#d8442e'
  for (const x of [-0.34, 0.34])
    s.cylinder(x, 0, 0, 0.05, 0.92, red, {sides: 7, r2: 0.04}).cylinder(x, 0, 0, 0.065, 0.08, '#2b2a30', {sides: 7})
  s.box(0, 0.7, 0, 0.86, 0.06, 0.06, red, {bottom: true}).box(0, 0.86, 0, 1.0, 0.06, 0.08, red, {bottom: true})
  s.box(0, 0.92, 0, 1.12, 0.05, 0.12, '#2b2a30', {bottom: true, top: '#3a3942'}).box(0, 0.76, 0, 0.1, 0.1, 0.03, '#f3e6c8')
  return s
})
const lampionKamienny = variants(2, v => {
  const s = clean()
  const [a, b] = ['#9a9a92', '#83837e']
  s.cylinder(0, 0, 0, 0.12, 0.06, b, {sides: 6}).cylinder(0, 0.06, 0, 0.045, 0.24 + v * 0.08, a, {sides: 6})
  const y = 0.3 + v * 0.08
  s.cylinder(0, y, 0, 0.07, 0.03, b, {sides: 6, r2: 0.1}).cylinder(0, y + 0.03, 0, 0.065, 0.09, '#ffd98a', {sides: 6, glow: 1})
  return s.cylinder(0, y + 0.12, 0, 0.17, 0.08, a, {sides: 6, r2: 0.04}).cylinder(0, y + 0.2, 0, 0.025, 0.04, b, {sides: 5})
})

const LAV = ['#7a5cc0', '#8f73d1', '#a58be0', '#6a4eae'] as const
/** Trzy rzędy lawendy na pole, od krawędzi do krawędzi, więc z sąsiednim polem robią jeden długi sznur */
const lawenda = variants(6, (_v, random) => {
  const s = new Shape().look({season: 'zwykly'})
  const n = 5
  for (let row = 0; row < 3; row++) {
    const z = -0.333 + row * 0.333
    // Na krawędziach pola grzbiet ma zawsze tę samą wysokość, więc łączy się z sąsiednim
    const tops = Array.from({length: n + 1}, (_, i) => (i % n ? 0.17 + random() * 0.06 : 0.19))
    const wide = Array.from({length: n + 1}, (_, i) => (i % n ? 0.1 + random() * 0.035 : 0.115))
    for (let i = 0; i < n; i++) {
      const [x, u] = [i / n - 0.5, (i + 1) / n - 0.5]
      const [h, k, a, b] = [tops[i]!, tops[i + 1]!, wide[i]!, wide[i + 1]!]
      const tone = LAV[Math.floor(random() * 4)]!
      s.quad([x, 0, z + a], [u, 0, z + b], [u, k * 0.45, z + b], [x, h * 0.45, z + a], '#7f9560')
      s.quad([u, 0, z - b], [x, 0, z - a], [x, h * 0.45, z - a], [u, k * 0.45, z - b], '#758b58')
      s.quad([x, h * 0.45, z + a], [u, k * 0.45, z + b], [u, k, z], [x, h, z], shade(tone, 1.08))
      s.quad([u, k * 0.45, z - b], [x, h * 0.45, z - a], [x, h, z], [u, k, z], shade(tone, 0.92))
    }
  }
  return s.bend(0.3, 0.2)
})

const krzakLawendy = variants(3, (v, random) => {
  const s = new Shape().look({season: 'zwykly'})
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + v
    const r = 0.05 + (i % 3) * 0.04
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const h = 0.17 + random() * 0.08
    stick(s, [x * 0.5, 0, z * 0.5], [x * 1.4, h, z * 1.4], 0.008, '#8a9f64')
    s.cylinder(x * 1.4, h - 0.02, z * 1.4, 0.022, 0.08, LAV[i % 4]!, {sides: 4, r2: 0.006})
  }
  return s.bend(0.6, 0.25)
})
const cyprys = variants(4, (v, random) => {
  const s = clean()
  const tall = 1.4 + random() * 0.6
  s.cylinder(0, -0.02, 0, 0.045, 0.2, '#6b5240', {sides: 5})
  const g = range('#2c4a34', '#5f7f4a')
  crown(s, 0, tall * 0.42, 0, 0.19, g, v * 3, {tall: (tall * 0.36) / 0.19, sides: 7})
  crown(s, 0.01, tall * 0.68, 0, 0.13, g, v * 3 + 1, {tall: (tall * 0.34) / 0.13, sides: 6})
  return s.bend(0.35, 2, 0.4)
})
const oliwka = variants(4, (v, random) => {
  const s = clean()
  trunk(
    s,
    [
      [0, -0.02, 0, 0.11],
      [0.05, 0.16, 0.02, 0.075],
      [-0.02, 0.36, 0, 0.06]
    ],
    ['#7d6f60', '#8f8070']
  )
  const g = range('#5d7050', '#a9b48c')
  for (let i = 0; i < 4; i++)
    crown(s, Math.cos(i * 1.7 + v) * 0.22, 0.56 + random() * 0.14, Math.sin(i * 1.7 + v) * 0.22, 0.22, g, v * 5 + i, {
      tall: 0.72,
      sides: 6,
      jag: 0.2
    })
  return s.bend(0.35, 1, 0.3)
})

const wrzos = variants(5, (v, random) => {
  const s = new Shape().look({season: 'zwykly'})
  const g = [range('#6a4a72', '#c583bd'), range('#7a4f78', '#d99ac8'), range('#5f5a48', '#a87fa8')][v % 3]!
  for (let i = 0; i < 4; i++) {
    const r = 0.13 + random() * 0.07
    crown(s, Math.cos(i * 2.4 + v) * 0.2 * Math.sqrt(i), r * 0.3, Math.sin(i * 2.4 + v) * 0.2 * Math.sqrt(i), r, g, v * 4 + i, {
      tall: 0.72,
      sides: 5,
      jag: 0.2,
      season: 'zwykly'
    })
  }
  return s
})
const menhir = variants(4, (v, random) => {
  const h = 0.75 + random() * 0.5
  const s = new Shape().lathe(
    0,
    0,
    0,
    [
      [0.17, -0.05],
      [0.16, h * 0.4],
      [0.13, h * 0.82],
      [0, h]
    ],
    ['#8c8a88', '#97948f', '#a5a29c'],
    5,
    v
  )
  const out = warp(carved(s, 0.035, v + 2), ([x, y, z]) => [x + y * 0.08 * (v - 1.5), y, z * 0.68])
  return out.ico(0.12, 0.02, 0.08, 0.09, ['#7f9460', '#94a870'], {squash: 0.5, seed: v})
})

/** Dynie z pnączem; co czwarta patrzy */
const dynia = variants(4, (v, random) => {
  const s = clean()
  for (let i = 0; i < 1 + (v % 3); i++) {
    const [x, z] = [i ? Math.cos(i * 2.6 + v) * 0.26 : 0, i ? Math.sin(i * 2.6 + v) * 0.26 : 0]
    const r = (i ? 0.1 : 0.17) + random() * 0.04
    const tone = ['#ee7f22', '#f29a34', '#d9681c'][(v + i) % 3]!
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.2832
      s.ico(x + Math.cos(a) * r * 0.5, r * 0.66, z + Math.sin(a) * r * 0.5, r * 0.62, k % 2 ? tone : shade(tone, 0.92), {squash: 1.05})
    }
    s.cylinder(x, r * 1.2, z, 0.022, 0.07, '#6f8a3a', {sides: 4, r2: 0.014})
    if (v === 3 && !i) {
      for (const k of [-1, 1])
        s.tri([k * 0.05 - 0.03, r * 0.72, r * 1.13], [k * 0.05 + 0.03, r * 0.72, r * 1.13], [k * 0.05, r * 1.02, r * 1.08], '#ffd45c', 1)
      s.quad([-0.08, r * 0.35, r * 1.12], [0.08, r * 0.35, r * 1.12], [0.05, r * 0.52, r * 1.15], [-0.05, r * 0.52, r * 1.15], '#ffd45c', 1)
    }
  }
  return s
})

// --- Wulkan i solnisko ---

const BASALT = ['#3d373c', '#4c4549', '#5d5357', '#332e33'] as const
/** Sześciokątne słupy, jakby ktoś układał organy i nie skończył */
const bazalt = variants(5, (v, random) => {
  const s = clean()
  const r = 0.115
  const tops = 0.35 + random() * 0.6
  for (let q = -2; q <= 2; q++) {
    for (let p = -2; p <= 2; p++) {
      const x = (p + (q & 1) * 0.5) * r * 1.76
      const z = q * r * 1.53
      const far = Math.hypot(x, z)
      if (far > 0.4) continue
      const h = Math.max(0.07, tops * (1.25 - far * 2) * (0.6 + random() * 0.7))
      s.cylinder(x, -0.04, z, r, h, BASALT[Math.floor(random() * 4)]!, {sides: 6, turn: Math.PI / 6, top: '#7a6e70'})
    }
  }
  return v % 2 ? warp(s, ([x, y, z]) => [x + y * 0.12, y, z]) : s
})
/** Zastygła lawa z żarem w szparach */
const zuzel = variants(4, (v, random) => {
  const s = clean()
  s.add(lump(0.24 + random() * 0.1, 0.2 + random() * 0.14, v + 3, [BASALT[3], BASALT[0], BASALT[2]]))
  s.look({neon: 0.9})
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + v
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const long = 0.4 + random() * 0.12
    s.quad(
      [c * 0.18 + d * 0.035, 0.022, d * 0.18 - c * 0.035],
      [c * 0.18 - d * 0.035, 0.022, d * 0.18 + c * 0.035],
      [c * long - d * 0.02, 0.018, d * long + c * 0.02],
      [c * long + d * 0.03, 0.018, d * long - c * 0.03],
      i % 2 ? '#ff7a1c' : '#ffb03a'
    )
  }
  return s
})

const fumarola = variants(3, v => {
  const s = clean()
  const h = 0.3 + v * 0.08
  s.add(
    carved(
      clean().lathe(
        0,
        0,
        0,
        [
          [0.34, -0.03],
          [0.2, h * 0.55],
          [0.12, h],
          [0.07, h],
          [0.05, h * 0.7]
        ],
        ['#5a5054', '#6d6163', '#d8b84a', '#c99a2c'],
        8,
        v
      ),
      0.025,
      v
    )
  )
  s.look({neon: 0.7})
    .cylinder(0, h * 0.66, 0, 0.055, 0.01, '#ff8a2a', {sides: 6})
    .look({neon: 0})
  // Para, która nigdzie się nie spieszy
  for (let i = 0; i < 3; i++)
    s.look({sway: 0.4 + i * 0.3}).ico(0.02 * i, h + 0.12 + i * 0.17, 0, 0.07 + i * 0.03, ['#e9e4e0', '#d8d2ce'], {jag: 0.12, seed: i + v})
  return s
})
const zweglone = variants(3, (v, random) => {
  const s = clean()
  const h = 0.55 + random() * 0.4
  s.tube(
    [
      [0, -0.02, 0],
      [0.03, h * 0.6, 0],
      [0.01, h, 0.03]
    ],
    0.05,
    '#2b2729',
    {sides: 5, r2: 0.018}
  )
  for (let i = 0; i < 3; i++)
    s.tube(
      [
        [0.02, h * (0.45 + i * 0.16), 0],
        [Math.cos(i * 2.2 + v) * 0.2, h * (0.62 + i * 0.17), Math.sin(i * 2.2 + v) * 0.2]
      ],
      0.016,
      '#383235',
      {sides: 3, r2: 0.005, caps: false}
    )
  return s
})
const SALT = ['#fbf6f2', '#f0e4df', '#f6d8d4', '#e6d9d6'] as const
const solnaWieza = variants(5, (v, random) => {
  const s = clean()
  s.add(layers(0.75 + random() * 0.75, v + 31, t => 0.2 - t * 0.13 + Math.sin(t * 9 + v) * 0.025, SALT, 6))
  if (v % 2)
    s.add(
      layers(0.4 + random() * 0.2, v + 37, t => 0.14 - t * 0.09, SALT, 6),
      0.24,
      0,
      0.12
    )
  return s
})
/** Kopczyki, które ktoś usypał i odjechał */
const solnaKupa = variants(3, v =>
  clean().add(carved(clean().cylinder(0, -0.02, 0, 0.26 + v * 0.05, 0.3 + v * 0.05, SALT[0], {sides: 8, r2: 0.02}), 0.02, v))
)
/** Popękana skorupa: brzegi płyt podnoszą się jak naleśnik */
const solnaPlyta = variants(5, v => {
  const s = clean()
  const r = 0.46
  const n = 6
  const at = (i: number, k: number, y: number): Vec => {
    const j = 1 + ((hash(v, i % n, 3) & 255) / 255 - 0.5) * 0.24
    const a = (i / n) * 6.2832 + v
    return [Math.cos(a) * r * k * j, y, Math.sin(a) * r * k * j]
  }
  for (let i = 0; i < n; i++) {
    s.quad(at(i, 1, 0), at(i, 0.95, 0.045), at(i + 1, 0.95, 0.045), at(i + 1, 1, 0), '#ffffff')
    s.quad(at(i, 0.95, 0.045), at(i, 0.86, 0.006), at(i + 1, 0.86, 0.006), at(i + 1, 0.95, 0.045), SALT[2])
  }
  return s
})

// --- Las i step: ludzkie ślady ---

/** Muchomor wielkości krasnala */
const muchomor = variants(4, (v, random) => {
  const s = clean()
  for (let i = 0; i < 1 + (v % 3); i++) {
    const k = i ? 0.55 : 1
    const [x, z] = [i ? Math.cos(i * 2.4 + v) * 0.24 : 0, i ? Math.sin(i * 2.4 + v) * 0.24 : 0]
    const h = (0.34 + random() * 0.16) * k
    const r = 0.23 * k
    const cap = v === 2 ? '#8a5a34' : '#d23a2a'
    s.cylinder(x, 0, z, 0.06 * k, h, '#f1e7d2', {sides: 7, r2: 0.045 * k})
    s.lathe(
      x,
      h - 0.03,
      z,
      [
        [0.04, 0],
        [r, 0.02],
        [r * 0.8, r * 0.5],
        [0, r * 0.75]
      ],
      ['#e8dcc2', cap, shade(cap, 1.14)],
      8
    )
    if (v !== 2)
      for (let j = 0; j < 6; j++)
        s.ico(x + Math.cos(j * 1.9) * r * 0.62, h + r * 0.46, z + Math.sin(j * 1.9) * r * 0.62, 0.024 * k, '#fbf5e6', {squash: 0.6})
  }
  return s
})
const namiot = variants(3, v => {
  const s = new Shape()
  const c = ['#d9662c', '#3f8f7a', '#e0b23a'][v]!
  s.gable(0, 0, 0, 0.72, 0.44, 0.6, c, {along: 'z', wall: shade(c, 0.86)})
  s.tri([-0.13, 0.005, 0.305], [0.13, 0.005, 0.305], [0, 0.34, 0.305], '#2b2a30')
  // Ognisko tli się i nocą widać je z daleka
  for (let i = 0; i < 7; i++)
    s.ico(0.42 + Math.cos(i * 0.9) * 0.12, 0.02, 0.42 + Math.sin(i * 0.9) * 0.12, 0.035, ['#8d8a86', '#77757a'], {seed: i})
  s.look({neon: 0.9}).lathe(
    0.42,
    0.01,
    0.42,
    [
      [0.06, 0],
      [0.045, 0.07],
      [0, 0.17]
    ],
    ['#ff8a2a', '#ffd04a'],
    5
  )
  return s
})
const kamienStepowy = variants(3, v => {
  // Kamienna baba: stoi na stepie dłużej niż ktokolwiek pamięta
  const s = new Shape()
  s.box(0, -0.04, 0, 0.24, 0.5, 0.17, '#a39a86', {taper: 0.86})
    .ico(0, 0.56, 0, 0.12, ['#b0a792', '#978e7a'], {seed: v})
    .box(0, 0.2, 0.09, 0.2, 0.05, 0.03, '#8b826f')
  for (const k of [-1, 1]) s.box(k * 0.04, 0.57, 0.105, 0.025, 0.02, 0.02, '#5b5446')
  return carved(s, 0.018, v)
})
/** Bela siana jak na westernie, tylko że turla się naprawdę rzadko */
const biegacz = variants(3, (_v, random) => {
  const s = clean()
  for (let i = 0; i < 12; i++) {
    const a = random() * 6.28
    const b = random() * 3.14
    const p = (t: number): Vec => [
      Math.cos(a + t) * Math.sin(b) * 0.17,
      0.17 + Math.cos(b + t * 0.4) * 0.16,
      Math.sin(a + t) * Math.sin(b) * 0.17
    ]
    s.tube([p(0), p(0.9), p(1.8)], 0.009, i % 2 ? '#b5945c' : '#9a7a48', {sides: 3, caps: false})
  }
  return s
})
const herbata = variants(3, (v, random) => {
  const s = clean()
  const g = range('#3f7a3a', '#8fbf52')
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 4; i++)
      crown(s, -0.375 + i * 0.25, 0.09 + random() * 0.015, -0.25 + row * 0.5, 0.17, g, v * 9 + row * 4 + i, {
        tall: 0.72,
        sides: 5,
        jag: 0.1
      })
  return s
})

const FLORA = {
  akacja,
  baobab,
  termitiera,
  ostnica,
  sloniowa,
  pampas,
  saguaro,
  opuncja,
  beczka,
  palma,
  daktylowiec,
  kosci,
  wydma,
  iglica,
  grzybek,
  lukSkalny,
  glazCzerwony,
  krzakSuchy,
  swierkSnieg,
  mrowisko,
  karzelek,
  porost,
  kopiec,
  lodowaBryla,
  lodowaIglica,
  zaspa,
  kra,
  balwan,
  iglo,
  cyprysnik,
  namorzyn,
  kalosz,
  olbrzym,
  bananowiec,
  paproc,
  monstera,
  posag,
  bambus,
  ped,
  lezak,
  wrak,
  kwitnaca,
  klon,
  torii,
  lampionKamienny,
  lawenda,
  krzakLawendy,
  cyprys,
  oliwka,
  wrzos,
  menhir,
  dynia,
  bazalt,
  zuzel,
  fumarola,
  zweglone,
  solnaWieza,
  solnaKupa,
  solnaPlyta,
  muchomor,
  namiot,
  kamienStepowy,
  biegacz,
  herbata
} as const satisfies Record<string, (seed: number) => Shape>

export type FloraKind = keyof typeof FLORA
export const FLORA_KINDS = Object.keys(FLORA) as FloraKind[]
export const floraShape = (kind: FloraKind, seed: number): Shape => FLORA[kind](seed)
