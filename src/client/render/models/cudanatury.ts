import type {SightKind} from '../../../shared/cudanatury.ts'
import {chance, noise2, type Random, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {floraShape} from './krainy.ts'
import {type Leaves, Plant, range} from './nature.ts'
import {carved} from './tools.ts'

/**
 * Cuda natury: każdy stoi na płaskim kwadracie i jest od niego odrobinę mniejszy, żeby obok zmieścił się tor.
 * Środek w zerze. To, co się rusza (para, dym, tryskająca woda), dokłada `cechy/krainy.ts`.
 */
const clean = (): Shape => new Shape().look({season: 'czysty'})
const rough = noise2(4711)

const bush = (s: Shape, x: number, y: number, z: number, r: number, leaves: Leaves, seed: number, tall = 0.7): void =>
  void s.add(new Plant().bulb(x, y, z, r, leaves, seed, {season: 'czysty', tall, sides: 7, jag: 0.16}))

/** Kawałek terenu z funkcji wysokości. Kolor dostaje środek ścianki i jej nachylenie: 1 to równina. */
function land(
  s: Shape,
  half: number,
  step: number,
  high: (x: number, z: number) => number,
  tone: (x: number, z: number, y: number, flat: number) => string,
  seed: number
): void {
  const n = Math.round((half * 2) / step)
  const at = (i: number, j: number): Vec => {
    const loose = i > 0 && j > 0 && i < n && j < n ? step * 0.3 : 0
    const x = -half + i * step + (chance(seed, i, j) - 0.5) * loose * 2
    const z = -half + j * step + (chance(seed + 7, j, i) - 0.5) * loose * 2
    return [x, Math.max(-0.03, high(x, z)), z]
  }
  const points = Array.from({length: (n + 1) * (n + 1)}, (_, k) => at(k % (n + 1), Math.floor(k / (n + 1))))
  const face = (a: Vec, b: Vec, c: Vec): void => {
    if (a[1] < 0.01 && b[1] < 0.01 && c[1] < 0.01) return
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const [nx, ny, nz] = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]
    s.tri(a, b, c, tone((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3, (a[1] + b[1] + c[1]) / 3, ny / (Math.hypot(nx, ny, nz) || 1)))
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [
        points[j * (n + 1) + i]!,
        points[j * (n + 1) + i + 1]!,
        points[(j + 1) * (n + 1) + i]!,
        points[(j + 1) * (n + 1) + i + 1]!
      ]
      if (Math.abs(a[1] - d[1]) < Math.abs(b[1] - c[1])) {
        face(a, c, d)
        face(a, d, b)
      } else {
        face(a, c, b)
        face(b, c, d)
      }
    }
  }
}
const ramp = (from: number, to: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** Krąg wody z jaśniejszym brzegiem */
function pool(s: Shape, x: number, y: number, z: number, r: number, tones: readonly string[], seed: number, sides = 12): void {
  s.look({gloss: 0.8})
  tones.forEach((tone, k) => {
    const own = r * (1 - k / tones.length)
    for (let i = 0; i < sides; i++) {
      const at = (j: number): Vec => {
        const a = ((j % sides) / sides) * 6.2832
        const w = own * (0.9 + chance(seed, j % sides) * 0.2)
        return [x + Math.cos(a) * w, y + k * 0.006, z + Math.sin(a) * w]
      }
      s.tri([x, y + k * 0.006, z], at(i + 1), at(i), i % 2 ? tone : shade(tone, 1.05))
    }
  })
  s.look({gloss: 0})
}
/** Głazy dookoła */
function boulders(s: Shape, n: number, r: number, size: number, tones: readonly string[], random: Random, squash = 0.7): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + random() * 0.3
    const far = r * (0.92 + random() * 0.16)
    s.ico(
      Math.cos(a) * far,
      0.02,
      Math.sin(a) * far,
      size * (0.6 + random() * 0.7),
      [tones[i % tones.length]!, tones[(i + 1) % tones.length]!],
      {
        squash,
        jag: 0.16,
        seed: i,
        flat: 0.2
      }
    )
  }
}

const RED = ['#8f3a28', '#c25a36', '#e29a66', '#b5482c', '#d9774a', '#a34530', '#eab080', '#bd5434'] as const
const layerOf = (tones: readonly string[], y: number, thick: number): string => tones[Math.max(0, Math.floor(y / thick)) % tones.length]!

const MODELS: Record<SightKind, (random: Random, seed: number) => Shape> = {
  gejzer(random, seed) {
    const s = clean()
    s.lathe(
      0,
      0,
      0,
      [
        [2.3, -0.02],
        [2.1, 0.07],
        [1.62, 0.1],
        [1.56, 0.2],
        [1.1, 0.24],
        [1.04, 0.36],
        [0.6, 0.42],
        [0.44, 0.72],
        [0.26, 0.74],
        [0.2, 0.5]
      ],
      ['#e9dcc4', '#e8a04a', '#f0c25a', '#e07a34', '#f6dc8a', '#d8d6b4', '#f7efdc', '#efe2c6', '#7ac8c8'],
      13,
      seed
    )
    pool(s, 0, 0.62, 0, 0.27, ['#4fc0cc', '#2f9fb8'], seed, 8)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + seed
      const [x, z] = [Math.cos(a) * 1.82, Math.sin(a) * 1.82]
      pool(s, x, 0.1, z, 0.26 + random() * 0.12, ['#f2b04a', '#6fd0c8', '#3fb0c0'], seed + i, 7)
    }
    boulders(s, 7, 2.2, 0.16, ['#d9cbb0', '#c4b498'], random)
    return s
  },

  wodospad(random, seed) {
    const s = clean()
    const rim = (x: number, z: number): number => {
      // Podkowa otwarta na południe
      const d = Math.hypot(x * 0.95, z + 0.3)
      const open = ramp(0.9, 0.25, Math.atan2(Math.abs(x), z) / 1.2) * (z > 0 ? 1 : 0)
      return ramp(1.7, 2.4, d) * ramp(4.35, 3.6, Math.max(Math.abs(x), Math.abs(z))) * (1 - open)
    }
    land(
      s,
      4.4,
      0.55,
      (x, z) =>
        rim(x, z) * (5.4 + rough(x / 2, z / 2) * 1.1 - Math.max(0, z) * 0.7) + (rim(x, z) > 0.05 ? rough(x * 1.4, z * 1.4) * 0.22 : 0),
      (x, z, y, flat) =>
        flat > 0.72 && y > 1
          ? chance(Math.round(x * 9), Math.round(z * 9)) > 0.5
            ? '#6f9a42'
            : '#83ac4c'
          : layerOf(['#8a8278', '#9d9284', '#7a746e', '#b0a28e'], y + rough(x, z) * 0.4, 0.62),
      seed
    )
    // Trzy pasma wody, środkowe najszersze
    s.look({gloss: 0.6})
    for (const [x, w, top] of [
      [0, 0.72, 5.3],
      [-0.95, 0.3, 4.9],
      [0.98, 0.36, 5]
    ] as const) {
      const n = 6
      const at = (i: number, k: number): Vec => {
        const t = i / n
        return [x + k * w * (1 + t * 0.25), top * (1 - t) + 0.06, -2.15 + Math.sqrt(t) * 0.75 - Math.abs(k) * 0.12]
      }
      for (let i = 0; i < n; i++) {
        for (const [k, m] of [
          [-1, -0.3],
          [-0.3, 0.35],
          [0.35, 1]
        ] as const)
          s.quad(
            at(i + 1, k),
            at(i + 1, m),
            at(i, m),
            at(i, k),
            ['#e8f8fc', '#bfe6f2', '#f8fdff', '#9fd8ea'][(i + Math.round((k + 1) * 3)) % 4]!
          )
      }
      s.quad([x - w, top + 0.07, -3.2], [x - w, top + 0.07, -2.1], [x + w, top + 0.07, -2.1], [x + w, top + 0.07, -3.2], '#7fcbe0')
    }
    pool(s, 0, 0.04, 0.2, 2, ['#bfeaf0', '#6fcbd8', '#3fa8c4'], seed, 14)
    pool(s, 0, 0.05, -1.1, 0.95, ['#f4fdff', '#d8f4fa'], seed + 3, 9)
    // Strumyk ucieka na południe, do oczka na skraju
    pool(s, 0.03, 0.035, 3.7, 0.62, ['#a9dce4', '#5fc0d4'], seed + 5, 9)
    s.look({gloss: 0.7}).quad([-0.5, 0.045, 1.7], [-0.3, 0.05, 3.6], [0.36, 0.05, 3.6], [0.56, 0.045, 1.7], '#5fc0d4').look({gloss: 0})
    boulders(s, 9, 2.25, 0.3, ['#8a8278', '#a09586'], random)
    for (let i = 0; i < 9; i++) {
      const a = -2.9 + i * 0.32
      const [x, z] = [Math.cos(a) * 3.2, Math.sin(a) * 3.1]
      bush(s, x, 5.2 + random() * 0.4, z, 0.45 + random() * 0.25, range('#3d6f2f', '#9cc455'), seed + i)
    }
    return s
  },

  wulkan(_random, seed) {
    const s = clean()
    const top = 12.5
    const lavaAt = (x: number, z: number): number => {
      const a = Math.atan2(z, x) + rough(x / 2.4, z / 2.4) * 0.45
      const d = Math.hypot(x, z)
      return Math.min(...[0.4, 2.5, 4.4].map(w => Math.abs(Math.sin((a - w - seed) / 2)) * 2 * d))
    }
    const high = (x: number, z: number): number => {
      const d = Math.hypot(x, z)
      const slope = ramp(6.35, 1.1, d) ** 1.55 * top
      const ribs = Math.sin(Math.atan2(z, x) * 9 + seed) * 0.3 * ramp(6.2, 4, d) * ramp(0.8, 2.4, d)
      return (d < 1.35 ? 10.6 - (1.35 - d) * 1.1 : slope) + ribs + rough(x * 0.9, z * 0.9) * 0.35 * ramp(6.3, 5, d)
    }
    s.look({neon: 0})
    land(
      s,
      6.4,
      0.64,
      high,
      (x, z, y) => {
        const hot = Math.hypot(x, z) < 1.25 || (lavaAt(x, z) < 0.42 + y * 0.02 && y > 0.7)
        if (hot) s.look({neon: 0.95})
        else s.look({neon: 0})
        const n = chance(Math.round(x * 7), Math.round(z * 7), seed)
        if (hot) return n > 0.6 ? '#ffb43a' : n > 0.25 ? '#ff7a1c' : '#f0480f'
        return y > 9.2 ? '#8a4a3a' : layerOf(['#4a4248', '#5c5054', '#40393e', '#6a5a5a'], y + n, 1.1)
      },
      seed
    )
    s.look({neon: 0.95})
    for (let i = 0; i < 9; i++) {
      const at = (k: number): Vec => [Math.cos(k * 0.698) * 1.3, 10.4, Math.sin(k * 0.698) * 1.3]
      s.tri([0, 10.45, 0], at(i + 1), at(i), i % 2 ? '#ffc04a' : '#ff8a22')
    }
    return s.look({neon: 0})
  },

  luk(random, seed) {
    const s = clean()
    const n = 13
    const spine = Array.from({length: n + 1}, (_, i): Vec => {
      const a = Math.PI * (i / n)
      return [Math.cos(a) * 3.05 + Math.sin(i) * 0.12, Math.sin(a) * 6.6 - 0.3, Math.sin(i * 0.9 + seed) * 0.28]
    })
    const thick = (i: number): number => 1.15 - Math.sin((i / n) * Math.PI) * 0.42 + (chance(seed, i) - 0.5) * 0.12
    for (let i = 0; i < n; i++)
      s.tube([spine[i]!, spine[i + 1]!], thick(i), RED[(i * 3 + seed) % RED.length]!, {sides: 8, r2: thick(i + 1)})
    const arch = carved(s, 0.14, seed)
    // Odłamane piętra przy nogach
    for (const k of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        arch.add(
          carved(
            clean().cylinder(0, 0, 0, 1.25 - i * 0.2, 0.42, RED[(i + 2) % 8]!, {sides: 8, r2: 1.18 - i * 0.2, top: RED[(i + 4) % 8]!}),
            0.07,
            i + seed
          ),
          k * 3.05,
          i * 0.4 - 0.02,
          0
        )
    }
    boulders(arch, 10, 3.8, 0.34, ['#a34530', '#c25a36', '#d9774a'], random)
    return arch
  },

  kanion(_random, seed) {
    const s = clean()
    const mid = (z: number): number => Math.sin(z * 0.62 + seed) * 1.5 + Math.sin(z * 1.4) * 0.35
    const high = (x: number, z: number): number => {
      const edge = ramp(6.35, 5.5, Math.max(Math.abs(x), Math.abs(z)) + rough(x / 1.6, z / 1.6) * 0.4)
      const gap = Math.abs(x - mid(z)) - 0.95 + rough(x * 0.8, z * 0.8) * 0.3
      // Ściany schodzą stopniami, jak w prawdziwym kanionie
      const t = Math.max(0, gap) * 1.5
      const steps = Math.min(5.4, (Math.floor(t) + ramp(0.55, 1, t % 1)) * 1.45)
      return edge * (steps + rough(x / 3, z / 3) * 0.5)
    }
    land(
      s,
      6.4,
      0.56,
      high,
      (x, z, y, flat) =>
        flat > 0.9 && y > 4.4
          ? chance(Math.round(x * 5), Math.round(z * 5)) > 0.4
            ? '#dc9462'
            : '#cd7c4c'
          : layerOf(RED, y + rough(x / 4, z / 4) * 0.5, 0.52),
      seed
    )
    s.look({gloss: 0.75})
    for (let i = 0; i < 22; i++) {
      const [z, w] = [-6.2 + i * 0.564, -6.2 + (i + 1) * 0.564]
      s.quad(
        [mid(z) - 0.5, 0.05, z],
        [mid(w) - 0.5, 0.05, w],
        [mid(w) + 0.5, 0.05, w],
        [mid(z) + 0.5, 0.05, z],
        i % 2 ? '#3fa8b8' : '#4fb8c4'
      )
    }
    return s.look({gloss: 0})
  },

  tecza(_random, seed) {
    const s = clean()
    const bands = ['#b8443a', '#d9774a', '#eab45c', '#f2dc94', '#9cba84', '#5f9f9a', '#6f8fb8', '#a07fb4', '#d99aa4', '#f0d8c0'] as const
    const ridge = (x: number, z: number): number => {
      const a = Math.abs(rough(x / 5 + seed, z / 7))
      return ramp(6.35, 4.2, Math.hypot(x * 0.92, z)) * (2.2 + (1 - a * 1.8) * 4.6 + rough(x / 1.7, z / 1.7) * 0.5)
    }
    land(
      s,
      6.4,
      0.53,
      ridge,
      (x, z, y) => {
        const v = x * 0.62 + z * 0.34 + y * 0.85 + rough(x / 2.6, z / 2.6) * 0.8 + 20
        return bands[Math.floor(v / 0.62) % bands.length]!
      },
      seed
    )
    return s
  },

  jaskinia(random, seed) {
    const s = clean().look({gloss: 0.6})
    const tones = ['#8fc3e4', '#b9dcf0', '#e2f2fb', '#6fb0dc', '#d2eaf7']
    // Coraz mniejsze i coraz ciemniejsze łuki: wejście, które wciąga
    for (let k = 0; k < 5; k++) {
      const [r, h, z] = [3 - k * 0.24, 4.4 - k * 0.42, 2.3 - k * 1.05]
      const n = 9
      const at = (i: number): Vec => {
        const a = Math.PI * (i / n)
        return [Math.cos(a) * r, Math.sin(a) * h - 0.2, z + Math.sin(i * 1.3 + k) * 0.16]
      }
      const own = shade(tones[k % 5]!, 1.05 - k * 0.1)
      for (let i = 0; i < n; i++) s.tube([at(i), at(i + 1)], 0.86 - k * 0.03, i % 2 ? own : shade(own, 1.08), {sides: 6})
    }
    const ice = carved(s, 0.13, seed)
    ice.look({neon: 0.35, gloss: 0}).quad([-1.9, 0, -2.1], [1.9, 0, -2.1], [1.5, 2.9, -2.1], [-1.5, 2.9, -2.1], '#1f5fa8')
    ice.look({neon: 0, gloss: 0.7})
    pool(ice, 0, 0.03, 0.6, 1.9, ['#d8f0fa', '#a8dcf0', '#7cc4e4'], seed, 11)
    ice.look({gloss: 0.7})
    // Sople u wejścia i kryształy po bokach
    for (let i = 0; i < 9; i++) {
      const a = 0.5 + (i / 8) * 2.14
      const [x, y] = [Math.cos(a) * 2.25, Math.sin(a) * 3.5 - 0.15]
      const long = 0.5 + random() * 0.8
      ice.tube(
        [
          [x, y, 2.75],
          [x, y - long, 2.8]
        ],
        0.11,
        '#eaf7fd',
        {sides: 4, r2: 0.004}
      )
    }
    for (let i = 0; i < 12; i++) {
      const a = 0.4 + i * 0.52
      const [x, z] = [Math.cos(a) * 3.85, Math.sin(a) * 3.7]
      if (z > 2.4 && Math.abs(x) < 2.2) continue
      const h = 1 + random() * 1.7
      ice.tube(
        [
          [x, -0.1, z],
          [x * 1.04, h, z * 1.04]
        ],
        0.32,
        tones[i % 5]!,
        {sides: 5, r2: 0.02}
      )
    }
    ice.look({gloss: 0})
    for (let i = 0; i < 6; i++)
      ice.ico(Math.cos(i * 1.1 + 2) * 2.6, 3.4 + random() * 0.8, -0.8 + (i % 3) * 0.7, 0.75, ['#fbfdff', '#eef5fb'], {
        squash: 0.45,
        jag: 0.1,
        seed: i
      })
    return ice
  },

  gora(_random, seed) {
    const s = clean()
    const high = (x: number, z: number): number => {
      const d = Math.hypot(x, z)
      const a = Math.atan2(z, x)
      // Granie schodzą ze szczytu jak ramiona rozgwiazdy
      const arms = Math.abs(Math.sin(a * 2.5 + seed + Math.sin(d * 0.5) * 0.4))
      const cone = ramp(7.45, 0, d) ** 1.35
      return cone * (17.5 - arms * 4.2 * ramp(0, 3, d)) + rough(x * 0.7, z * 0.7) * 0.7 * ramp(7.3, 5.5, d) * ramp(0, 1.5, d)
    }
    land(
      s,
      7.45,
      0.68,
      high,
      (x, z, y, flat) => {
        const n = chance(Math.round(x * 6), Math.round(z * 6), seed)
        if (y + n * 1.6 + flat * 2.4 > 9.6) return n > 0.5 ? '#f8fbfe' : '#e6eef7'
        if (y < 3 && flat > 0.34) return n > 0.5 ? '#7d9a4a' : '#6c8a44'
        return layerOf(['#8d8580', '#a0958a', '#7a7573', '#938778', '#6f6a6a'], y + n * 0.7, 1.05)
      },
      seed
    )
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4
      const d = 5 + chance(seed, i) * 1.8
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
      s.add(floraShape(i % 3 ? 'cyprys' : 'swierkSnieg', i), x, Math.max(0, high(x, z)) - 0.15, z, a, 0.62)
    }
    return s
  },

  drzewo(random, seed) {
    const s = clean()
    const bark = ['#7a5c44', '#8c6b50', '#6b4f3a'] as const
    s.lathe(
      0,
      0,
      0,
      [
        [1.5, -0.05],
        [1.02, 0.6],
        [0.84, 2],
        [0.78, 4.4],
        [0.95, 5.6]
      ],
      bark,
      10,
      seed
    )
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + seed
      s.tube(
        [
          [Math.cos(a) * 0.7, 1.15, Math.sin(a) * 0.7],
          [Math.cos(a) * 1.5, 0.35, Math.sin(a) * 1.5],
          [Math.cos(a) * 2.7, -0.08, Math.sin(a) * 2.7]
        ],
        0.4,
        bark[i % 3]!,
        {
          sides: 5,
          r2: 0.08,
          caps: false
        }
      )
    }
    const g = [range('#34622c', '#8fbc48'), range('#2c5830', '#76ac44'), range('#3f6c2c', '#a4c850')]
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + seed
      const far = 1.3 + (i % 3) * 0.55
      const [x, y, z] = [Math.cos(a) * far, 6.3 + (i % 4) * 0.95 + random() * 0.4, Math.sin(a) * far]
      s.tube(
        [
          [0, 4.8, 0],
          [x * 0.5, y - 0.9, z * 0.5],
          [x, y, z]
        ],
        0.3,
        bark[1],
        {sides: 5, r2: 0.09, caps: false}
      )
      bush(s, x, y + 0.3, z, 1.2 + random() * 0.3, g[i % 3]!, seed + i, 0.72)
    }
    bush(s, 0, 9.8, 0, 1.75, g[0]!, seed + 30, 0.74)
    bush(s, 0.7, 11.1, -0.3, 1.1, g[2]!, seed + 31, 0.74)
    // Ktoś się wprowadził: drzwi, okrągłe okna, huśtawka i pomost
    s.look({season: 'czysty'}).box(0, 0, 1.03, 0.52, 0.86, 0.12, '#c4452f').cylinder(0.16, 0.42, 1.1, 0.03, 0.03, '#f2c53a', {sides: 5})
    for (const [x, y, z] of [
      [-0.42, 2.1, 0.8],
      [0.38, 3.2, 0.72]
    ] as const)
      s.box(x, y, z, 0.42, 0.42, 0.1, '#5a4030').box(x, y + 0.06, z + 0.05, 0.3, 0.3, 0.06, '#ffd98a', {glow: 1})
    s.cylinder(0, 4.3, 0, 1.75, 0.09, '#b58a58', {sides: 10, top: '#c89c66'})
    for (let i = 0; i < 10; i++) s.box(Math.cos(i * 0.628) * 1.68, 4.39, Math.sin(i * 0.628) * 1.68, 0.06, 0.34, 0.06, '#9a7448')
    for (const x of [2, 2.4])
      s.tube(
        [
          [x, 6.4, 0.9],
          [x, 0.62, 0.9]
        ],
        0.02,
        '#d8c49a',
        {sides: 3}
      )
    return s.box(2.2, 0.56, 0.9, 0.56, 0.05, 0.24, '#b5834f', {bottom: true})
  },

  rafa(random, seed) {
    const s = clean()
    const tones = ['#ff6f91', '#ff9a4a', '#ffd23f', '#a86fe0', '#4fd6c0', '#ff5a5a', '#f59ad4']
    // Tafla jest w zerze: większość rafy prześwituje spod wody, a czubki wystają
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4 + seed
      const r = Math.sqrt((i + 0.4) / 46) * 4.1
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      const tone = tones[Math.floor(random() * tones.length)]!
      const up = 0.12 - r * 0.09 + random() * 0.2
      if (i % 4 === 0) s.ico(x, up - 0.42, z, 0.42 + random() * 0.24, [tone, shade(tone, 1.12)], {jag: 0.1, seed: i, squash: 0.8})
      else if (i % 4 === 1)
        for (let k = 0; k < 5; k++) {
          const b = k * 1.257 + i
          s.tube(
            [
              [x, up - 0.8, z],
              [x + Math.cos(b) * 0.16, up - 0.3, z + Math.sin(b) * 0.16],
              [x + Math.cos(b) * 0.27, up + 0.06 + (k % 2) * 0.14, z + Math.sin(b) * 0.27]
            ],
            0.055,
            tone,
            {sides: 4, r2: 0.03}
          )
        }
      else if (i % 4 === 2)
        s.lathe(
          x,
          up - 0.7,
          z,
          [
            [0.08, 0],
            [0.1, 0.34],
            [0.5, 0.56],
            [0.44, 0.62],
            [0, 0.52]
          ],
          [shade(tone, 0.8), shade(tone, 0.9), shade(tone, 1.1), tone],
          8,
          i
        )
      else
        for (let k = 0; k < 3; k++)
          s.cylinder(x + (k - 1) * 0.16, up - 0.8, z + (k % 2) * 0.14, 0.07, 0.62 + random() * 0.3, tone, {
            sides: 6,
            r2: 0.1,
            top: shade(tone, 0.55)
          })
    }
    // Boja, żeby kapitan wiedział, co go czeka
    s.cylinder(3.3, -0.12, -2.6, 0.26, 0.3, '#e0452f', {sides: 9})
      .cylinder(3.3, 0.18, -2.6, 0.2, 0.5, '#fbf3e2', {sides: 9, r2: 0.09})
      .ico(3.3, 0.8, -2.6, 0.11, ['#ffd23f'])
    return s
  },

  szkielet(_random, seed) {
    const s = clean()
    const bone = '#efe6d0'
    const back = (t: number): Vec => [
      -3.9 + t * 6.2,
      0.35 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 1.9 + t * 0.9,
      Math.sin(t * 5 + seed) * 0.22
    ]
    const n = 17
    for (let i = 0; i < n; i++) {
      s.tube([back(i / n), back((i + 0.82) / n)], 0.1 + Math.sin((i / n) * Math.PI) * 0.11, i % 2 ? bone : shade(bone, 0.94), {sides: 6})
      const p = back((i + 0.4) / n)
      s.tube([p, [p[0] - 0.12, p[1] + 0.26 + Math.sin((i / n) * Math.PI) * 0.26, p[2]]], 0.06, bone, {sides: 4, r2: 0.015})
    }
    for (let i = 0; i < 7; i++) {
      const p = back(0.36 + i * 0.062)
      const wide = 0.72 + Math.sin((i / 6) * Math.PI) * 0.42
      for (const k of [-1, 1])
        s.tube(
          [p, [p[0] + 0.08, p[1] - 0.3, k * wide], [p[0] + 0.16, p[1] * 0.42, k * wide * 1.12], [p[0] + 0.2, 0.12, k * wide * 0.5]],
          0.08,
          i % 2 ? bone : shade(bone, 0.95),
          {sides: 5, r2: 0.03}
        )
    }
    const leg = (x: number, y: number, k: number, long: number): void => {
      s.tube(
        [
          [x, y, k * 0.42],
          [x + long * 0.34, y * 0.52, k * 0.8],
          [x - long * 0.1, 0.1, k * 0.86],
          [x + long * 0.42, 0.02, k * 0.94]
        ],
        0.13,
        bone,
        {sides: 5, r2: 0.07}
      )
    }
    for (const k of [-1, 1]) {
      leg(-1.1, 1.9, k, 1)
      const p = back(0.84)
      s.tube(
        [
          [p[0], p[1] - 0.3, k * 0.4],
          [p[0] + 0.4, p[1] - 0.95, k * 0.5],
          [p[0] + 0.72, p[1] - 0.75, k * 0.44]
        ],
        0.07,
        bone,
        {sides: 4, r2: 0.03}
      )
    }
    // Czaszka: łeb, żuchwa i zęby, których nikt już nie myje
    const [hx, hy] = [2.85, 1.02]
    s.add(carved(clean().box(0, 0, 0, 1.35, 0.62, 0.78, bone, {taper: 0.74, top: shade(bone, 1.04)}), 0.06, seed), hx, hy, 0)
    s.add(carved(clean().box(0, 0, 0, 1.15, 0.18, 0.62, shade(bone, 0.95), {taper: 0.9}), 0.03, seed + 1), hx + 0.1, hy - 0.44, 0)
    for (const k of [-1, 1]) {
      s.box(hx - 0.2, hy + 0.3, k * 0.35, 0.3, 0.24, 0.1, '#4a4036').box(hx + 0.42, hy + 0.34, k * 0.28, 0.12, 0.1, 0.08, '#4a4036')
      for (let i = 0; i < 6; i++) {
        const x = hx - 0.3 + i * 0.17
        s.tri([x - 0.05, hy + 0.02, k * 0.33], [x + 0.05, hy + 0.02, k * 0.33], [x, hy - 0.2, k * 0.31], '#fffaf0').tri(
          [x + 0.05, hy + 0.02, k * 0.33],
          [x - 0.05, hy + 0.02, k * 0.33],
          [x, hy - 0.2, k * 0.31],
          '#e8dcc4'
        )
      }
    }
    return s
  },

  oaza(random, seed) {
    const s = clean()
    s.lathe(
      0,
      0,
      0,
      [
        [4.2, -0.03],
        [3.5, 0.05],
        [2.7, 0.06],
        [2.5, 0.01]
      ],
      ['#efd298', '#9ab552', '#7fa246'],
      15,
      seed
    )
    pool(s, 0, 0.03, 0, 2.5, ['#bfe8d8', '#5fcfd0', '#2fa8c0', '#2388ac'], seed, 15)
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + seed
      const r = 2.85 + random() * 0.7
      s.add(floraShape(i % 3 ? 'daktylowiec' : 'palma', i + seed), Math.cos(a) * r, 0.03, Math.sin(a) * r, a * 2, 1.35 + random() * 0.5)
      s.add(floraShape('sloniowa', i), Math.cos(a + 0.3) * 2.75, 0.04, Math.sin(a + 0.3) * 2.75, a, 1.2)
      if (i % 2) s.add(floraShape('monstera', i), Math.cos(a + 0.5) * 3.1, 0.03, Math.sin(a + 0.5) * 3.1, a, 1.1)
    }
    // Namiot karawany z dywanem przed wejściem
    s.gable(-2.9, 0, 2.7, 1.5, 0.95, 1.2, '#d8643c', {along: 'z', wall: '#f3e2bd'})
    return s.box(-2.9, 0.01, 1.85, 0.9, 0.02, 0.55, '#8c2f3f').box(-2.9, 0.03, 1.85, 0.7, 0.01, 0.36, '#e8b04a')
  },

  krag(random, seed) {
    const s = new Shape()
    const tones = ['#8c8a88', '#9a9791', '#7d7b7c']
    const n = 11
    const stone = (x: number, z: number, h: number, turn: number, k: number): void =>
      void s.add(
        carved(new Shape().box(0, -0.06, 0, 0.72, h, 0.42, tones[k % 3]!, {taper: 0.84, top: '#a8a59e'}), 0.07, seed + k),
        x,
        0,
        z,
        turn
      )
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832
      const [x, z] = [Math.cos(a) * 3.35, Math.sin(a) * 3.35]
      // Jeden leży, bo druidom też zdarza się poniedziałek
      if (i === 4) s.add(carved(new Shape().box(0, 0, 0, 1.9, 0.4, 0.66, tones[1]!, {taper: 0.95}), 0.07, 5), x, 0, z, -a)
      else stone(x, z, 1.75 + random() * 0.35, Math.PI / 2 - a, i)
      if (i % 3 !== 0 || i === 3) continue
      const b = ((i + 1) / n) * 6.2832
      const m = (a + b) / 2
      if (i !== 9)
        s.add(
          carved(new Shape().box(0, 0, 0, 2.35, 0.34, 0.5, tones[2]!, {bottom: true}), 0.05, i),
          Math.cos(m) * 3.22,
          1.86,
          Math.sin(m) * 3.22,
          Math.PI / 2 - m
        )
    }
    for (const k of [-1, 1]) {
      stone(k * 0.62, -1.1, 2.7, 0, k + 3)
    }
    s.add(carved(new Shape().box(0, 0, 0, 2.2, 0.42, 0.62, tones[1]!, {bottom: true}), 0.06, 9), 0, 2.6, -1.1)
    s.add(carved(new Shape().box(0, 0, 0, 1.5, 0.36, 0.8, tones[0]!, {top: '#b0ada6'}), 0.05, 11), 0, 0, 0.6)
    for (let i = 0; i < 9; i++)
      s.ico(Math.cos(i * 0.7) * 3.6, 0.02, Math.sin(i * 0.7) * 3.7, 0.14, ['#7f9460', '#94a870'], {squash: 0.5, seed: i})
    return s
  },

  meteoryt(random, seed) {
    const s = clean()
    s.lathe(
      0,
      0,
      0,
      [
        [4.3, -0.03],
        [3.5, 0.62],
        [3, 0.78],
        [2.5, 0.42],
        [1.5, 0.06],
        [0, 0.05]
      ],
      ['#8a7458', '#75604a', '#5a4a40', '#453a38', '#3a3032'],
      15,
      seed
    )
    const crater = carved(s, 0.17, seed)
    crater.add(
      carved(clean().look({gloss: 0.4}).ico(0, 0.85, 0, 1.15, ['#3b3440', '#4a4250', '#2e2934'], {detail: 1, jag: 0.12, seed}), 0.12, seed)
    )
    crater.look({neon: 0.8})
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + seed
      const up = 0.25 + random() * 0.9
      const [x, y, z] = [Math.cos(a) * Math.cos(up) * 0.95, 0.85 + Math.sin(up) * 0.95, Math.sin(a) * Math.cos(up) * 0.95]
      crater.tube(
        [
          [x, y, z],
          [x * 1.55, 0.85 + (y - 0.85) * 1.6, z * 1.55]
        ],
        0.13,
        i % 2 ? '#7af0c8' : '#a88aff',
        {sides: 5, r2: 0.01}
      )
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + seed
      crater.quad(
        [Math.cos(a) * 1.3, 0.1, Math.sin(a) * 1.3],
        [Math.cos(a - 0.05) * 2.4, 0.44, Math.sin(a - 0.05) * 2.4],
        [Math.cos(a + 0.05) * 2.4, 0.44, Math.sin(a + 0.05) * 2.4],
        [Math.cos(a + 0.1) * 1.3, 0.1, Math.sin(a + 0.1) * 1.3],
        '#6ae0bc'
      )
    }
    crater.look({neon: 0})
    boulders(crater, 8, 3.9, 0.26, ['#6a5a4c', '#7f6c58'], random)
    // Tabliczka „nie dotykać”, czyli zaproszenie
    return crater
      .box(2.6, 0.5, 2.9, 0.07, 0.95, 0.07, '#9a7448')
      .box(2.6, 1.2, 2.94, 0.74, 0.42, 0.05, '#f7ecd2')
      .box(2.6, 1.36, 2.98, 0.5, 0.09, 0.02, '#c4452f')
  },

  zrodla(random, seed) {
    const s = clean()
    const water = ['#e8f6f0', '#8fe0dc', '#4fc4d0']
    const stones = ['#8f8a86', '#a39d96', '#7a7674']
    for (const [i, [x, z, r, y]] of (
      [
        [-1.6, -1.5, 1.5, 0.42],
        [1.7, -1.3, 1.2, 0.3],
        [-1.9, 1.7, 1.15, 0.12],
        [0.9, 1.2, 1.45, 0.06]
      ] as const
    ).entries()) {
      s.lathe(
        x,
        0,
        z,
        [
          [r * 1.24, -0.03],
          [r * 1.14, y + 0.08],
          [r * 1.02, y + 0.08],
          [r * 0.98, y - 0.05]
        ],
        ['#b8aa94', '#d8ccb4', '#c4e0d8'],
        12,
        seed + i
      )
      pool(s, x, y, z, r, water, seed + i, 12)
      const n = Math.round(r * 9)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.2832
        s.ico(
          x + Math.cos(a) * r * 1.12,
          y + 0.06,
          z + Math.sin(a) * r * 1.12,
          0.15 + random() * 0.09,
          [stones[k % 3]!, stones[(k + 1) % 3]!],
          {squash: 0.7, jag: 0.14, seed: k}
        )
      }
    }
    s.add(floraShape('lampionKamienny', 1), 0.1, 0, -0.3, 0, 2)
      .add(floraShape('kwitnaca', 2), 3.2, 0, 2.7, 1, 1.5)
      .add(floraShape('bambus', 1), -3.6, 0, 0.1, 0, 1.2)
    // Wiaderko, ręcznik i kaczuszka na wodzie
    s.cylinder(2.7, 0, 0.4, 0.2, 0.28, '#c49a63', {sides: 8, r2: 0.24, top: '#7fd0dc'})
      .box(3.1, 0, 0.9, 0.4, 0.12, 0.28, '#fbf3e2')
      .box(3.1, 0.12, 0.9, 0.36, 0.08, 0.24, '#e8738f')
    return s
      .ico(0.7, 0.14, 1.4, 0.13, ['#ffd23f', '#ffdf6a'])
      .ico(0.8, 0.3, 1.4, 0.08, ['#ffd23f'])
      .box(0.9, 0.27, 1.4, 0.07, 0.03, 0.06, '#ee7f2c')
  },

  bursztyn(random, seed) {
    const s = clean().look({gloss: 0.9, neon: 0.22})
    const tones = ['#f0a31c', '#ffc544', '#d97c12', '#ffd978']
    const rock = clean()
      .look({gloss: 0.9, neon: 0.22})
      .lathe(
        0,
        0,
        0,
        [
          [1.55, -0.1],
          [2.05, 1.1],
          [1.75, 2.7],
          [0.95, 4.1],
          [0, 4.7]
        ],
        tones,
        8,
        seed
      )
    s.add(carved(rock, 0.24, seed))
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + seed
      s.add(
        carved(
          clean()
            .look({gloss: 0.9, neon: 0.22})
            .ico(0, 0, 0, 0.42 + random() * 0.3, [tones[i % 4]!, tones[(i + 1) % 4]!], {jag: 0.16, seed: i}),
          0.05,
          i
        ),
        Math.cos(a) * 2.45,
        0.2,
        Math.sin(a) * 2.45
      )
    }
    // Komar, który miał inne plany na te miliony lat
    s.look({gloss: 0, neon: 0})
    const [x, y, z] = [0, 1.9, 2.02]
    s.ico(x, y, z, 0.17, ['#2b1c14', '#3a261a'], {squash: 1.6}).ico(x, y + 0.34, z, 0.11, ['#2b1c14'])
    s.tube(
      [
        [x, y + 0.4, z],
        [x + 0.1, y + 0.72, z + 0.06]
      ],
      0.022,
      '#2b1c14',
      {sides: 3, r2: 0.006}
    )
    for (const k of [-1, 1]) {
      s.tri([x, y + 0.14, z + 0.06], [x + k * 0.62, y + 0.5, z - 0.02], [x + k * 0.5, y + 0.06, z - 0.02], '#f8e6b0').tri(
        [x, y + 0.14, z + 0.06],
        [x + k * 0.5, y + 0.06, z - 0.02],
        [x + k * 0.62, y + 0.5, z - 0.02],
        '#f8e6b0'
      )
      for (let i = 0; i < 3; i++)
        s.tube(
          [
            [x, y - 0.06 + i * 0.12, z],
            [x + k * 0.36, y - 0.02 + i * 0.12, z + 0.05],
            [x + k * 0.46, y - 0.42 + i * 0.12, z]
          ],
          0.018,
          '#2b1c14',
          {sides: 3}
        )
    }
    boulders(s, 9, 2.9, 0.22, ['#6f6250', '#83745e'], random)
    return s
  }
}

const made = new Map<string, Shape>()
/** Kilka odmian na rodzaj wystarczy: dwóch wulkanów naraz i tak nikt nie zobaczy */
export function sightShape(kind: SightKind, seed: number): Shape {
  const v = Math.abs(seed) % 3
  const key = `${kind}${v}`
  let s = made.get(key)
  if (!s) made.set(key, (s = MODELS[kind](sequence(v * 977 + 13), v + 1)))
  return s
}
