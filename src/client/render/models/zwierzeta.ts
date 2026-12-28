import {Shape, shade, type Vec} from '../kit.ts'
import {eyes, flap, hull, leg, type Ring, wing} from './fauna.ts'
import {beam} from './tools.ts'

/**
 * Zwierzęta krain. Czworonóg to tułów, szyja z głową i cztery takie same nogi zawieszone w biodrach, więc opisuje go
 * kilkanaście liczb. Przód patrzy w stronę +X, stopy stoją na zerze.
 */
const beast = (): Shape => new Shape().look({season: 'czysty'})
const DARK = '#1d1a1c'

type Patch = (k: number, i: number) => string | null

/** Te same przekroje pocięte gęściej, żeby wzór był w paski, a nie w wielkie łaty */
function finer(rings: readonly Ring[], [n, uneven]: readonly [number, number]): Ring[] {
  const [first, last] = [rings[0]!, rings.at(-1)!]
  return Array.from({length: n + 1}, (_, k) => {
    const u = (k + (k % 2 && k < n ? uneven : 0)) / n
    const x = first[0] + (last[0] - first[0]) * u
    const j = Math.max(
      1,
      rings.findIndex(r => r[0] >= x - 1e-6)
    )
    const [a, b] = [rings[j - 1]!, rings[j]!]
    const t = (x - a[0]) / (b[0] - a[0])
    return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]
  })
}

export interface Body {
  /** Długość nogi i tym samym wysokość brzucha */
  legs: number
  /** Połowa długości tułowia, połowa szerokości i wysokości */
  long: number
  wide: number
  high: number
  /** Skąd rusza się głowa z szyją: x i wysokość */
  neck: readonly [number, number]
  legWidth: number
  colors: {back: string; side: string; belly: string; leg: string; hoof: string}
  /** Łaty na tułowiu: numer przekroju i ścianki dają kolor albo nic */
  patch?: Patch
  /** Na ile pasków pociąć tułów pod wzór i o ile parzyste mają być szersze od nieparzystych */
  bands?: readonly [number, number]
  /** Dodatki na tułowiu: garb, ogon, grzywa */
  extra?: (s: Shape) => void
  /** Szyja i głowa względem punktu `neck` */
  head: (s: Shape) => void
}

const torso = (b: Body): Shape => {
  const {legs, long, wide, high, colors: c} = b
  const y = legs + high * 0.72
  const rings: Ring[] = [
    [-long, y + high * 0.12, wide * 0.42, high * 0.42],
    [-long * 0.76, y, wide * 0.95, high * 0.95],
    [-long * 0.1, y - high * 0.05, wide, high],
    [long * 0.6, y + high * 0.04, wide * 0.94, high * 0.98],
    [long * 0.98, y + high * 0.14, wide * 0.5, high * 0.55]
  ]
  // Parzysta liczba ścianek, bo przy nieparzystej lewy bok ma inny kolor niż prawy
  const s = hull(beast(), b.bands ? finer(rings, b.bands) : rings, c.back, c.side, c.belly, wide > 0.1 ? 8 : 6, b.patch)
  b.extra?.(s)
  return s
}

/** Szyja od stawu do głowy i łeb z pyskiem */
function skull(
  s: Shape,
  o: {
    neck: readonly (readonly [number, number, number, number])[]
    at: readonly [number, number]
    /** Długość, połowa szerokości i wysokości czaszki, długość pyska i jego grubość względem czaszki */
    size: readonly [number, number, number]
    snout: readonly [number, number]
    colors: readonly [string, string, string]
    nose?: string
    ear?: readonly [number, number, string]
    eye?: number
  }
): void {
  const [c, side, belly] = o.colors
  if (o.neck.length > 1) hull(s, o.neck, c, side, belly, 6)
  const [x, y] = o.at
  const [long, wide, high] = o.size
  const [out, thin] = o.snout
  hull(
    s,
    [
      [x - long * 0.5, y, wide * 0.6, high * 0.7],
      [x, y + high * 0.1, wide, high],
      [x + long * 0.5, y - high * 0.08, wide * 0.82, high * 0.8],
      [x + long * 0.5 + out * 0.55, y - high * 0.3, wide * thin, high * thin],
      [x + long * 0.5 + out, y - high * 0.36, wide * thin * 0.72, high * thin * 0.72]
    ],
    c,
    side,
    belly,
    6
  )
  if (o.nose) s.box(x + long * 0.5 + out + 0.004, y - high * 0.42, 0, 0.018, high * thin * 0.7, wide * thin * 0.9, o.nose)
  const e = o.eye ?? 0.014
  eyes(s, x + long * 0.3, y + high * 0.22, wide * 0.86, e)
  if (!o.ear) return
  const [tall, span, tone] = o.ear
  for (const k of [-1, 1])
    flap(
      s,
      [x - long * 0.2, y + high * 0.6, k * wide * 0.4],
      [x + long * 0.08, y + high * 0.55, k * wide * 0.85],
      [x - long * 0.16, y + high * 0.6 + tall, k * (wide * 0.7 + span)],
      tone
    )
}

const tube = (s: Shape, points: readonly Vec[], r: number, color: string, r2 = r * 0.4): void =>
  void s.tube(points, r, color, {sides: 4, r2})
/** Ogon z pędzelkiem */
const tail = (s: Shape, x: number, y: number, drop: number, color: string, tuft: string | null, r = 0.012): void => {
  tube(
    s,
    [
      [x, y, 0],
      [x - 0.05, y - drop * 0.4, 0],
      [x - 0.04, y - drop, 0]
    ],
    r,
    color,
    r * 0.7
  )
  if (tuft) s.ico(x - 0.04, y - drop, 0, r * 2.4, [tuft], {squash: 1.6})
}
/** Rozgałęzione poroże */
const antlers = (s: Shape, x: number, y: number, k: number, size: number, color: string): void => {
  tube(
    s,
    [
      [x, y, k * 0.02],
      [x - 0.05 * size, y + 0.12 * size, k * 0.09 * size],
      [x + 0.01, y + 0.27 * size, k * 0.13 * size]
    ],
    0.012 * size,
    color
  )
  for (const [t, a, b] of [
    [0.35, 0.07, 0.06],
    [0.65, 0.06, 0.05],
    [0.9, -0.06, 0.07]
  ] as const)
    tube(
      s,
      [
        [x - 0.05 * size * t, y + 0.27 * size * t, k * 0.12 * size * t + k * 0.02],
        [x + a * size, y + 0.27 * size * t + b * size, k * (0.12 * t + 0.05) * size]
      ],
      0.008 * size,
      color
    )
}

/** Grzywa wzdłuż karku */
const crest = (
  s: Shape,
  from: readonly [number, number],
  to: readonly [number, number],
  n: number,
  tall: number,
  colors: readonly string[]
): void => {
  const at = (k: number): Vec => [from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n, 0]
  for (let i = 0; i < n; i++) beam(s, at(i), at(i + 1), 0.018, tall, colors[i % colors.length]!)
}

/** Paski na grzbiecie i bokach; brzuch (ścianki 3 i 4 z sześciu) zostaje czysty */
const stripes =
  (tone: string): Patch =>
  (k, i) =>
    k % 2 && i !== 3 && i !== 4 ? tone : null
const spots =
  (tone: string): Patch =>
  (k, i) =>
    k % 2 && (i + (k >> 1)) % 2 && i !== 3 && i !== 4 ? tone : null
/** Wielkie łaty z jasną siatką między nimi */
const tiles =
  (tone: string): Patch =>
  (k, i) =>
    k % 2 === 0 && (i + (k >> 1)) % 2 === 0 ? tone : null

const deerish = (o: {
  scale: number
  colors: Body['colors']
  horns?: (s: Shape) => void
  patch?: Patch
  bands?: Body['bands']
  rump?: string
}): Body => ({
  legs: 0.3 * o.scale,
  long: 0.2 * o.scale,
  wide: 0.068 * o.scale,
  high: 0.082 * o.scale,
  neck: [0.16 * o.scale, 0.4 * o.scale],
  legWidth: 0.016 * o.scale,
  colors: o.colors,
  patch: o.patch,
  bands: o.bands,
  extra: s => void s.box(-0.205 * o.scale, 0.34 * o.scale, 0, 0.022, 0.06 * o.scale, 0.045 * o.scale, o.rump ?? '#f0e6d4'),
  head: s => {
    const k = o.scale
    skull(s, {
      neck: [
        [-0.03 * k, -0.03 * k, 0.04 * k, 0.055 * k],
        [0.05 * k, 0.1 * k, 0.026 * k, 0.034 * k],
        [0.07 * k, 0.17 * k, 0.024 * k, 0.03 * k]
      ],
      at: [0.1 * k, 0.19 * k],
      size: [0.07 * k, 0.03 * k, 0.033 * k],
      snout: [0.06 * k, 0.6],
      colors: [o.colors.back, o.colors.side, o.colors.belly],
      nose: DARK,
      ear: [0.05 * k, 0.03 * k, shade(o.colors.back, 0.86)]
    })
    o.horns?.(s)
  }
})

const bearish = (o: {
  scale: number
  back: string
  side: string
  belly: string
  leg: string
  ear: string
  patch?: Patch
  face?: (s: Shape) => void
}): Body => {
  const k = o.scale
  return {
    legs: 0.15 * k,
    long: 0.27 * k,
    wide: 0.135 * k,
    high: 0.145 * k,
    neck: [0.22 * k, 0.3 * k],
    legWidth: 0.042 * k,
    colors: {back: o.back, side: o.side, belly: o.belly, leg: o.leg, hoof: shade(o.leg, 0.7)},
    patch: o.patch,
    extra: s => void s.ico(-0.27 * k, 0.3 * k, 0, 0.035 * k, [o.back]),
    head: s => {
      skull(s, {
        neck: [
          [-0.05 * k, -0.02 * k, 0.1 * k, 0.11 * k],
          [0.06 * k, 0.02 * k, 0.08 * k, 0.085 * k]
        ],
        at: [0.1 * k, 0.03 * k],
        size: [0.14 * k, 0.082 * k, 0.08 * k],
        snout: [0.07 * k, 0.55],
        colors: [o.back, o.side, o.belly],
        nose: DARK,
        eye: 0.017 * k
      })
      for (const z of [-1, 1]) s.ico(0.05 * k, 0.12 * k, z * 0.06 * k, 0.032 * k, [o.ear], {squash: 1.1})
      o.face?.(s)
    }
  }
}

const catish = (o: {scale: number; back: string; side: string; belly: string; patch?: Patch; mane?: string; tuft?: string}): Body => {
  const k = o.scale
  return {
    legs: 0.2 * k,
    long: 0.23 * k,
    wide: 0.068 * k,
    high: 0.078 * k,
    neck: [0.2 * k, 0.28 * k],
    legWidth: 0.022 * k,
    colors: {back: o.back, side: o.side, belly: o.belly, leg: o.side, hoof: shade(o.side, 0.8)},
    patch: o.patch,
    bands: o.patch ? [13, 0.35] : undefined,
    extra: s => {
      tube(
        s,
        [
          [-0.22 * k, 0.28 * k, 0],
          [-0.34 * k, 0.2 * k, 0.02],
          [-0.42 * k, 0.27 * k, 0]
        ],
        0.014 * k,
        o.back,
        0.01 * k
      )
      if (o.tuft) s.ico(-0.43 * k, 0.28 * k, 0, 0.026 * k, [o.tuft])
    },
    head: s => {
      if (o.mane)
        s.ico(0.02 * k, 0.03 * k, 0, 0.125 * k, [o.mane, shade(o.mane, 0.88), shade(o.mane, 1.1)], {jag: 0.16, seed: 3, squash: 1.08})
      skull(s, {
        neck: [
          [-0.04 * k, -0.02 * k, 0.05 * k, 0.06 * k],
          [0.04 * k, 0.03 * k, 0.045 * k, 0.05 * k]
        ],
        at: [0.1 * k, 0.05 * k],
        size: [0.09 * k, 0.052 * k, 0.052 * k],
        snout: [0.035 * k, 0.62],
        colors: [o.back, o.side, o.belly],
        nose: '#5a3a34',
        ear: [0.032 * k, 0.012 * k, shade(o.back, 0.8)],
        eye: 0.013 * k
      })
    }
  }
}

const dogish = (o: {scale: number; back: string; side: string; belly: string; leg: string; ear?: number; tail: string}): Body => {
  const k = o.scale
  return {
    legs: 0.13 * k,
    long: 0.125 * k,
    wide: 0.038 * k,
    high: 0.045 * k,
    neck: [0.1 * k, 0.17 * k],
    legWidth: 0.012 * k,
    colors: {back: o.back, side: o.side, belly: o.belly, leg: o.leg, hoof: shade(o.leg, 0.7)},
    extra: s =>
      void hull(
        s,
        [
          [-0.33 * k, 0.12 * k, 0.006, 0.006],
          [-0.27 * k, 0.125 * k, 0.033 * k, 0.033 * k],
          [-0.19 * k, 0.15 * k, 0.034 * k, 0.034 * k],
          [-0.11 * k, 0.165 * k, 0.015 * k, 0.015 * k]
        ],
        o.tail,
        o.tail,
        o.belly,
        5
      ),
    head: s =>
      skull(s, {
        neck: [
          [-0.03 * k, -0.01 * k, 0.03 * k, 0.035 * k],
          [0.02 * k, 0.03 * k, 0.026 * k, 0.03 * k]
        ],
        at: [0.05 * k, 0.045 * k],
        size: [0.06 * k, 0.036 * k, 0.035 * k],
        snout: [0.05 * k, 0.4],
        colors: [o.back, o.side, o.belly],
        nose: DARK,
        ear: [(o.ear ?? 0.045) * k, 0.012 * k, shade(o.back, 0.8)],
        eye: 0.01 * k
      })
  }
}

export const BODIES = {
  los: {
    ...deerish({
      scale: 1.75,
      colors: {back: '#4f3a2c', side: '#5f4836', belly: '#7a6450', leg: '#8a7a6a', hoof: '#2d2420'},
      rump: '#6a5442'
    }),
    head: (s: Shape): void => {
      skull(s, {
        neck: [
          [-0.05, -0.05, 0.07, 0.1],
          [0.1, 0.04, 0.055, 0.075],
          [0.18, 0.09, 0.045, 0.055]
        ],
        at: [0.23, 0.1],
        size: [0.13, 0.05, 0.056],
        snout: [0.16, 0.86],
        colors: ['#4f3a2c', '#5f4836', '#7a6450'],
        nose: '#2d2420',
        ear: [0.07, 0.05, '#3f2e24']
      })
      // Łopaty: znak rozpoznawczy i utrapienie sieci trakcyjnej
      for (const k of [-1, 1]) {
        flap(s, [0.18, 0.15, k * 0.03], [0.1, 0.24, k * 0.3], [0.26, 0.26, k * 0.27], '#c9b088')
        for (let i = 0; i < 4; i++)
          flap(
            s,
            [0.09 + i * 0.05, 0.235, k * 0.24],
            [0.13 + i * 0.05, 0.24, k * 0.25],
            [0.1 + i * 0.055, 0.35, k * (0.34 + (i % 2) * 0.03)],
            '#d9c39c'
          )
      }
      s.box(0.22, -0.02, 0, 0.03, 0.07, 0.02, '#3f2e24')
    }
  },
  renifer: deerish({
    scale: 1.15,
    colors: {back: '#8a7460', side: '#a08a74', belly: '#e6dccb', leg: '#6f5c4c', hoof: '#2d2420'},
    horns: s => {
      for (const k of [-1, 1]) antlers(s, 0.1, 0.24, k, 1.05, '#d9c39c')
    }
  }),
  jelen: deerish({
    scale: 1.3,
    colors: {back: '#8a5330', side: '#a0663c', belly: '#cda67a', leg: '#7f4e30', hoof: '#2d2420'},
    horns: s => {
      for (const k of [-1, 1]) antlers(s, 0.11, 0.28, k, 1.25, '#c9b088')
    }
  }),
  sika: deerish({
    scale: 0.95,
    colors: {back: '#b06a34', side: '#c27c42', belly: '#f0dfc4', leg: '#a8683a', hoof: '#3a2a22'},
    patch: spots('#fbeed6'),
    bands: [11, 0.35]
  }),
  antylopa: deerish({
    scale: 1,
    colors: {back: '#c08a4c', side: '#d6a263', belly: '#fbf0da', leg: '#c99658', hoof: '#3a2a22'},
    horns: s => {
      for (const k of [-1, 1])
        tube(
          s,
          [
            [0.09, 0.22, k * 0.014],
            [0.05, 0.32, k * 0.04],
            [0.09, 0.42, k * 0.035]
          ],
          0.009,
          '#3a2a22'
        )
    }
  }),
  zyrafa: {
    legs: 0.68,
    long: 0.27,
    wide: 0.105,
    high: 0.13,
    neck: [0.24, 0.84],
    legWidth: 0.03,
    colors: {back: '#e2b260', side: '#eabf74', belly: '#f6e2b4', leg: '#ecc884', hoof: '#6a4a34'},
    patch: tiles('#a8622c'),
    bands: [9, 0.55],
    extra: s => tail(s, -0.27, 0.8, 0.3, '#d9a855', '#4a3224'),
    head: s => {
      hull(
        s,
        finer(
          [
            [-0.06, -0.06, 0.07, 0.1],
            [0.06, 0.24, 0.05, 0.062],
            [0.16, 0.56, 0.038, 0.046],
            [0.22, 0.8, 0.034, 0.04]
          ],
          [13, 0.5]
        ),
        '#eabf74',
        '#eabf74',
        '#f6e2b4',
        6,
        tiles('#a8622c')
      )
      crest(s, [-0.04, 0.07], [0.19, 0.83], 4, 0.05, ['#8a4f24'])
      skull(s, {
        neck: [],
        at: [0.27, 0.86],
        size: [0.11, 0.042, 0.044],
        snout: [0.09, 0.6],
        colors: ['#d9a04c', '#eabf74', '#f6e2b4'],
        nose: '#6a4a34',
        ear: [0.02, 0.07, '#d9a04c'],
        eye: 0.016
      })
      for (const k of [-1, 1])
        s.cylinder(0.24, 0.89, k * 0.02, 0.008, 0.06, '#c98a3e', {sides: 4}).ico(0.24, 0.96, k * 0.02, 0.014, ['#4a3224'])
    }
  },
  slon: {
    legs: 0.36,
    long: 0.42,
    wide: 0.22,
    high: 0.26,
    neck: [0.38, 0.64],
    legWidth: 0.075,
    colors: {back: '#8b8791', side: '#9a96a0', belly: '#aaa6ae', leg: '#8f8b95', hoof: '#6c6872'},
    extra: s => tail(s, -0.42, 0.62, 0.32, '#8b8791', '#4a4650', 0.016),
    head: s => {
      hull(
        s,
        [
          [-0.08, 0, 0.14, 0.17],
          [0.08, 0.05, 0.15, 0.17],
          [0.2, 0.02, 0.1, 0.12]
        ],
        '#8b8791',
        '#9a96a0',
        '#aaa6ae',
        7
      )
      tube(
        s,
        [
          [0.2, -0.02, 0],
          [0.33, -0.18, 0],
          [0.34, -0.38, 0],
          [0.43, -0.46, 0]
        ],
        0.062,
        '#938f99',
        0.03
      )
      eyes(s, 0.17, 0.07, 0.1, 0.02)
      for (const k of [-1, 1]) {
        // Uszy, które słyszą pociąg dwa dni wcześniej
        for (const [a, b] of [
          [
            [0.02, 0.2, k * 0.12],
            [-0.12, 0.2, k * 0.36]
          ],
          [
            [-0.12, 0.2, k * 0.36],
            [-0.12, -0.08, k * 0.37]
          ],
          [
            [-0.12, -0.08, k * 0.37],
            [0, -0.18, k * 0.16]
          ]
        ] as const)
          flap(s, [0.04, 0.02, k * 0.12], a as unknown as Vec, b as unknown as Vec, '#a29aa6')
        tube(
          s,
          [
            [0.19, -0.06, k * 0.07],
            [0.3, -0.16, k * 0.1],
            [0.42, -0.12, k * 0.1]
          ],
          0.022,
          '#fbf3e0',
          0.006
        )
      }
    }
  },
  zebra: {
    legs: 0.29,
    long: 0.235,
    wide: 0.082,
    high: 0.095,
    neck: [0.2, 0.42],
    legWidth: 0.022,
    colors: {back: '#f6f2ea', side: '#f6f2ea', belly: '#e9e4da', leg: '#f0ebe2', hoof: '#26242a'},
    patch: k => (k % 2 ? '#26242a' : null),
    bands: [13, 0.12],
    extra: s => tail(s, -0.23, 0.4, 0.2, '#e9e4da', '#26242a'),
    head: s => {
      hull(
        s,
        finer(
          [
            [-0.04, -0.05, 0.05, 0.08],
            [0.02, 0.05, 0.042, 0.062],
            [0.08, 0.14, 0.036, 0.05]
          ],
          [7, 0.12]
        ),
        '#f6f2ea',
        '#f6f2ea',
        '#f6f2ea',
        6,
        k => (k % 2 ? '#26242a' : null)
      )
      skull(s, {
        neck: [],
        at: [0.13, 0.17],
        size: [0.1, 0.036, 0.042],
        snout: [0.08, 0.72],
        colors: ['#f6f2ea', '#e6e0d6', '#f6f2ea'],
        nose: '#26242a',
        ear: [0.055, 0.008, '#26242a']
      })
      crest(s, [-0.05, 0.03], [0.09, 0.215], 6, 0.05, ['#26242a', '#f6f2ea'])
    }
  },
  lew: catish({scale: 1.35, back: '#cf9a4c', side: '#dcab60', belly: '#f0d6a4', mane: '#8a4f24', tuft: '#6a3a1c'}),
  tygrys: catish({scale: 1.35, back: '#e0782a', side: '#ea8a3a', belly: '#fbeedd', patch: stripes('#2a2024')}),
  puma: catish({scale: 1.1, back: '#a8784c', side: '#ba8a5c', belly: '#e6cdaa'}),
  irbis: catish({scale: 1.15, back: '#b8b6b8', side: '#cfccca', belly: '#f3f0ea', patch: spots('#6a686e')}),
  wielblad: {
    legs: 0.42,
    long: 0.29,
    wide: 0.105,
    high: 0.12,
    neck: [0.25, 0.54],
    legWidth: 0.026,
    colors: {back: '#b98a54', side: '#c99a62', belly: '#dcb580', leg: '#c2935c', hoof: '#6f5236'},
    extra: s => {
      s.lathe(
        0.02,
        0.58,
        0,
        [
          [0.14, 0],
          [0.11, 0.09],
          [0, 0.19]
        ],
        ['#b07f48', '#a5743e'],
        7
      )
      tail(s, -0.28, 0.54, 0.2, '#b98a54', '#7a5632')
    },
    head: s => {
      hull(
        s,
        [
          [-0.05, -0.03, 0.06, 0.08],
          [0.09, -0.06, 0.045, 0.055],
          [0.19, 0.06, 0.038, 0.045],
          [0.23, 0.21, 0.034, 0.04]
        ],
        '#b98a54',
        '#c99a62',
        '#a5743e',
        6
      )
      skull(s, {
        neck: [],
        at: [0.28, 0.25],
        size: [0.1, 0.04, 0.042],
        snout: [0.08, 0.82],
        colors: ['#b98a54', '#c99a62', '#dcb580'],
        nose: '#8a6440',
        ear: [0.03, 0.02, '#9a7040']
      })
    }
  },
  bizon: {
    legs: 0.24,
    long: 0.33,
    wide: 0.14,
    high: 0.16,
    neck: [0.3, 0.36],
    legWidth: 0.034,
    colors: {back: '#5a3f2c', side: '#6b4c36', belly: '#5a3f2c', leg: '#4a3324', hoof: '#26201c'},
    extra: s => {
      s.ico(0.13, 0.46, 0, 0.17, ['#4a3324', '#54392a'], {jag: 0.12, seed: 2, squash: 0.86})
      tail(s, -0.33, 0.4, 0.22, '#5a3f2c', '#2d211a')
    },
    head: s => {
      s.ico(0.04, 0, 0, 0.13, ['#3f2b20', '#4a3324'], {jag: 0.14, seed: 5})
      skull(s, {
        neck: [],
        at: [0.12, -0.02],
        size: [0.12, 0.072, 0.075],
        snout: [0.05, 0.62],
        colors: ['#4a3324', '#5a3f2c', '#4a3324'],
        nose: DARK,
        eye: 0.015
      })
      s.tri([0.08, -0.08, 0.04], [0.16, -0.08, 0], [0.1, -0.22, 0], '#33241b')
        .tri([0.16, -0.08, 0], [0.08, -0.08, -0.04], [0.1, -0.22, 0], '#33241b')
        .tri([0.08, -0.08, -0.04], [0.08, -0.08, 0.04], [0.1, -0.22, 0], '#3f2b20')
      for (const k of [-1, 1])
        tube(
          s,
          [
            [0.08, 0.05, k * 0.07],
            [0.08, 0.08, k * 0.15],
            [0.1, 0.17, k * 0.15]
          ],
          0.02,
          '#d9cbb0',
          0.004
        )
    }
  },
  kon: {
    legs: 0.32,
    long: 0.25,
    wide: 0.082,
    high: 0.098,
    neck: [0.21, 0.45],
    legWidth: 0.021,
    colors: {back: '#9a5a30', side: '#a8683a', belly: '#b87a4a', leg: '#7a4526', hoof: '#26201c'},
    extra: s => {
      for (const z of [-0.02, 0.02]) flap(s, [-0.24, 0.45, z], [-0.27, 0.42, -z], [-0.33, 0.14, z * 0.6], '#3a241a')
    },
    head: s => {
      hull(
        s,
        [
          [-0.05, -0.05, 0.05, 0.085],
          [0.04, 0.07, 0.042, 0.065],
          [0.11, 0.2, 0.034, 0.05]
        ],
        '#9a5a30',
        '#a8683a',
        '#a8683a',
        6
      )
      skull(s, {
        neck: [],
        at: [0.16, 0.23],
        size: [0.1, 0.036, 0.044],
        snout: [0.09, 0.7],
        colors: ['#9a5a30', '#a8683a', '#b87a4a'],
        nose: '#5a3524',
        ear: [0.045, 0.004, '#7a4526']
      })
      crest(s, [-0.06, 0.04], [0.12, 0.28], 4, 0.06, ['#3a241a', '#45291d'])
    }
  },
  wilk: dogish({scale: 1.75, back: '#6a6a72', side: '#84848c', belly: '#cfcac2', leg: '#8a8890', tail: '#5f5f67'}),
  lisPolarny: dogish({scale: 1.25, back: '#f6f8fb', side: '#eef2f7', belly: '#ffffff', leg: '#e6ebf2', tail: '#f9fbfd'}),
  fenek: dogish({scale: 0.95, back: '#e0b878', side: '#ecca90', belly: '#fbf0dc', leg: '#e6c288', tail: '#dcb070', ear: 0.1}),
  niedzwiedz: bearish({scale: 1.35, back: '#5f4028', side: '#6f4c32', belly: '#7f5a3e', leg: '#543822', ear: '#543822'}),
  niedzwiedzPolarny: bearish({scale: 1.5, back: '#f7f9fb', side: '#eef2f6', belly: '#e6ebf1', leg: '#eaeff4', ear: '#e0e6ee'}),
  panda: bearish({
    scale: 1.15,
    back: '#f8f6f0',
    side: '#f4f1ea',
    belly: '#e9e5dc',
    leg: '#26242a',
    ear: '#26242a',
    patch: k => (k === 2 || k === 3 ? '#2b292f' : null),
    face: s => {
      for (const k of [-1, 1]) s.ico(0.175, 0.055, k * 0.075, 0.032, ['#26242a'], {squash: 1.1})
    }
  }),
  pandaRuda: dogish({scale: 1.2, back: '#b8501e', side: '#c8602a', belly: '#33201a', leg: '#33201a', tail: '#d98a4a', ear: 0.035}),
  bobr: {
    legs: 0.06,
    long: 0.14,
    wide: 0.075,
    high: 0.07,
    neck: [0.11, 0.12],
    legWidth: 0.018,
    colors: {back: '#6a4730', side: '#7a5438', belly: '#9a7352', leg: '#4a3324', hoof: '#33241b'},
    extra: s =>
      void hull(
        s,
        [
          [-0.32, 0.03, 0.03, 0.008],
          [-0.26, 0.032, 0.058, 0.012],
          [-0.17, 0.05, 0.034, 0.02],
          [-0.12, 0.08, 0.02, 0.03]
        ],
        '#33302e',
        '#3d3936',
        '#33302e',
        6
      ),
    head: s => {
      skull(s, {
        neck: [
          [-0.03, 0, 0.06, 0.055],
          [0.03, 0.02, 0.05, 0.05]
        ],
        at: [0.055, 0.03],
        size: [0.075, 0.046, 0.045],
        snout: [0.03, 0.62],
        colors: ['#6a4730', '#7a5438', '#9a7352'],
        nose: DARK,
        eye: 0.01
      })
      s.box(0.12, -0.022, 0, 0.012, 0.03, 0.024, '#f7c04a')
    }
  },
  jaszczurka: {
    legs: 0.035,
    long: 0.12,
    wide: 0.034,
    high: 0.026,
    neck: [0.11, 0.055],
    legWidth: 0.01,
    colors: {back: '#c0622e', side: '#d67f42', belly: '#f0c890', leg: '#c0622e', hoof: '#8a4220'},
    patch: stripes('#8a4220'),
    bands: [9, 0.3],
    extra: s =>
      tube(
        s,
        [
          [-0.11, 0.055, 0],
          [-0.22, 0.03, 0.03],
          [-0.33, 0.02, -0.02]
        ],
        0.022,
        '#c0622e',
        0.004
      ),
    head: s =>
      skull(s, {
        neck: [],
        at: [0.02, 0.01],
        size: [0.05, 0.026, 0.02],
        snout: [0.025, 0.7],
        colors: ['#c0622e', '#d67f42', '#f0c890'],
        eye: 0.009
      })
  },
  tapir: {
    legs: 0.16,
    long: 0.22,
    wide: 0.09,
    high: 0.1,
    neck: [0.19, 0.24],
    legWidth: 0.026,
    colors: {back: '#2f2b33', side: '#3a353f', belly: '#3a353f', leg: '#2b2830', hoof: '#1d1a20'},
    patch: k => (k === 0 || k === 1 ? '#e9e4dc' : null),
    head: s => {
      skull(s, {
        neck: [
          [-0.04, 0, 0.07, 0.075],
          [0.05, 0.03, 0.05, 0.055]
        ],
        at: [0.09, 0.03],
        size: [0.1, 0.045, 0.048],
        snout: [0.09, 0.5],
        colors: ['#2f2b33', '#3a353f', '#3a353f'],
        ear: [0.03, 0.02, '#e9e4dc']
      })
    }
  }
} satisfies Record<string, Body>
export type BodyKind = keyof typeof BODIES

// --- Bez czterech nóg pod spodem ---

const penguin = (): Shape => {
  const s = beast()
  s.lathe(
    0,
    0.02,
    0,
    [
      [0.06, 0],
      [0.095, 0.08],
      [0.085, 0.2],
      [0.05, 0.28]
    ],
    ['#26262e', '#2d2d37', '#26262e'],
    8
  )
  s.add(
    new Shape().look({season: 'czysty'}).lathe(
      0.022,
      0.03,
      0,
      [
        [0.05, 0],
        [0.082, 0.08],
        [0.07, 0.19],
        [0.03, 0.25]
      ],
      '#fbf7ee',
      7
    )
  )
  s.ico(0, 0.33, 0, 0.062, ['#26262e', '#2d2d37']).ico(0.018, 0.32, 0, 0.05, ['#fbf7ee'])
  s.box(0.075, 0.31, 0, 0.055, 0.018, 0.022, '#f0932c')
  eyes(s, 0.05, 0.342, 0.036, 0.012)
  for (const k of [-1, 1]) {
    s.box(0.03, 0, k * 0.036, 0.08, 0.02, 0.045, '#f0932c')
    flap(s, [0.02, 0.26, k * 0.07], [-0.03, 0.26, k * 0.07], [-0.02, 0.09, k * 0.125], '#26262e')
  }
  return s
}
const seal = (): Shape => {
  const rings: Ring[] = [
    [-0.27, 0.04, 0.02, 0.02],
    [-0.18, 0.07, 0.055, 0.05],
    [0, 0.095, 0.1, 0.09],
    [0.15, 0.13, 0.075, 0.085],
    [0.21, 0.2, 0.05, 0.055]
  ]
  const s = hull(beast(), finer(rings, [9, 0.3]), '#77808c', '#8e97a3', '#c4cad2', 6, spots('#646d79'))
  skull(s, {
    neck: [],
    at: [0.23, 0.24],
    size: [0.1, 0.055, 0.052],
    snout: [0.03, 0.66],
    colors: ['#77808c', '#8e97a3', '#c4cad2'],
    nose: DARK,
    eye: 0.018
  })
  for (const k of [-1, 1]) {
    flap(s, [0.12, 0.06, k * 0.08], [0.03, 0.05, k * 0.09], [0.04, 0.01, k * 0.19], '#646d79')
    flap(s, [-0.24, 0.045, k * 0.01], [-0.27, 0.05, k * 0.02], [-0.38, 0.03, k * 0.08], '#646d79')
  }
  return s
}
/** Ptak brodzący: długie nogi, szyja w esa */
const wader = (o: {
  body: string
  wing: string
  neck: string
  leg: string
  beak: string
  cap?: string
  scale: number
  bent?: boolean
}): Shape => {
  const k = o.scale
  const s = hull(
    beast(),
    [
      [-0.15 * k, 0.25 * k, 0.012 * k, 0.014 * k],
      [-0.07 * k, 0.275 * k, 0.045 * k, 0.045 * k],
      [0.03 * k, 0.29 * k, 0.048 * k, 0.05 * k],
      [0.09 * k, 0.31 * k, 0.02 * k, 0.026 * k]
    ],
    o.body,
    o.wing,
    o.body
  )
  s.tube(
    [
      [0.08 * k, 0.31 * k, 0],
      [0.13 * k, 0.4 * k, 0],
      [0.09 * k, 0.48 * k, 0],
      [0.12 * k, 0.55 * k, 0]
    ],
    0.018 * k,
    o.neck,
    {sides: 5, r2: 0.013 * k}
  )
  s.ico(0.13 * k, 0.565 * k, 0, 0.028 * k, [o.neck])
  if (o.cap) s.ico(0.125 * k, 0.588 * k, 0, 0.02 * k, [o.cap], {squash: 0.6})
  tube(
    s,
    o.bent
      ? [
          [0.15 * k, 0.565 * k, 0],
          [0.19 * k, 0.56 * k, 0],
          [0.205 * k, 0.525 * k, 0]
        ]
      : [
          [0.15 * k, 0.565 * k, 0],
          [0.24 * k, 0.55 * k, 0]
        ],
    0.011 * k,
    o.beak,
    0.004
  )
  eyes(s, 0.143 * k, 0.572 * k, 0.022 * k, 0.008 * k)
  for (const z of [-1, 1])
    tube(
      s,
      [
        [-0.005, 0.26 * k, z * 0.018 * k],
        [-0.015 * k, 0.13 * k, z * 0.018 * k],
        [0, 0, z * 0.018 * k]
      ],
      0.008 * k,
      o.leg,
      0.007 * k
    )
  return s
}
const ostrich = (): Shape => {
  const s = beast()
  s.ico(-0.02, 0.56, 0, 0.17, ['#2d2a30', '#38343c'], {jag: 0.1, seed: 4, squash: 0.8})
  for (let i = 0; i < 4; i++)
    flap(s, [-0.14, 0.6, (i - 1.5) * 0.04], [-0.12, 0.54, (i - 1.5) * 0.04], [-0.29, 0.64 - i * 0.02, (i - 1.5) * 0.07], '#f6f2ea')
  s.tube(
    [
      [0.1, 0.58, 0],
      [0.17, 0.75, 0],
      [0.16, 0.95, 0]
    ],
    0.032,
    '#e0b0a0',
    {sides: 5, r2: 0.022}
  ).ico(0.18, 0.98, 0, 0.042, ['#e0b0a0'])
  s.box(0.235, 0.96, 0, 0.06, 0.02, 0.035, '#d98a5c')
  eyes(s, 0.195, 0.993, 0.034, 0.014)
  for (const z of [-1, 1])
    tube(
      s,
      [
        [0, 0.48, z * 0.07],
        [-0.05, 0.25, z * 0.07],
        [0.02, 0.01, z * 0.07]
      ],
      0.024,
      '#e0b0a0',
      0.016
    )
  return s
}
const crab = (): Shape => {
  const s = beast()
  s.ico(0, 0.06, 0, 0.075, ['#e8502e', '#f0663c'], {squash: 0.55, detail: 1})
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      tube(
        s,
        [
          [-0.03 + i * 0.03, 0.05, k * 0.06],
          [-0.05 + i * 0.045, 0.08, k * 0.11],
          [-0.06 + i * 0.055, 0, k * 0.15]
        ],
        0.01,
        '#d9441f',
        0.005
      )
    tube(
      s,
      [
        [0.04, 0.06, k * 0.06],
        [0.1, 0.08, k * 0.1]
      ],
      0.016,
      '#e8502e',
      0.014
    )
    s.ico(0.125, 0.095, k * 0.1, 0.034, ['#f0663c'], {squash: 0.7})
    s.cylinder(0.045, 0.085, k * 0.022, 0.005, 0.035, '#d9441f', {sides: 3}).ico(0.045, 0.125, k * 0.022, 0.012, [DARK])
  }
  return s
}
const turtle = (): Shape => {
  const s = beast()
  s.lathe(
    0,
    0.04,
    0,
    [
      [0.17, 0],
      [0.15, 0.06],
      [0.08, 0.11],
      [0, 0.125]
    ],
    ['#7f9a4a', '#5f7f3a', '#8fae58'],
    8
  )
  s.lathe(
    0,
    0.02,
    0,
    [
      [0.15, 0],
      [0.17, 0.025]
    ],
    '#e0c88a',
    8
  )
  s.ico(0.2, 0.08, 0, 0.042, ['#9ab05c'])
  eyes(s, 0.222, 0.09, 0.03, 0.01)
  for (const k of [-1, 1]) {
    flap(s, [0.12, 0.04, k * 0.1], [0.05, 0.04, k * 0.13], [0.1, 0.01, k * 0.26], '#8aa050')
    flap(s, [-0.1, 0.04, k * 0.1], [-0.13, 0.04, k * 0.06], [-0.2, 0.01, k * 0.14], '#8aa050')
  }
  return s
}
const frog = (): Shape => {
  const s = beast()
  s.ico(0, 0.045, 0, 0.055, ['#6fae3a', '#86c44a'], {squash: 0.75, detail: 1}).ico(0.03, 0.03, 0, 0.044, ['#e6e6a4'], {squash: 0.6})
  for (const k of [-1, 1]) {
    s.ico(0.03, 0.09, k * 0.026, 0.017, ['#f5d43a']).box(0.042, 0.088, k * 0.026, 0.008, 0.012, 0.012, DARK)
    tube(
      s,
      [
        [-0.03, 0.04, k * 0.04],
        [-0.01, 0.05, k * 0.085],
        [-0.05, 0.005, k * 0.09],
        [0.01, 0.005, k * 0.1]
      ],
      0.014,
      '#6fae3a',
      0.008
    )
  }
  return s
}
const monkey = (): Shape => {
  const s = beast()
  s.lathe(
    0,
    0.02,
    0,
    [
      [0.07, 0],
      [0.085, 0.08],
      [0.06, 0.19]
    ],
    ['#6a4730', '#7a5438'],
    7
  ).ico(0.045, 0.1, 0, 0.055, ['#d9b48c'], {squash: 1.2})
  s.ico(0.02, 0.26, 0, 0.075, ['#6a4730', '#7a5438']).ico(0.058, 0.25, 0, 0.05, ['#e6c49c'], {squash: 0.9})
  eyes(s, 0.1, 0.268, 0.024, 0.014)
  s.box(0.108, 0.238, 0, 0.012, 0.01, 0.034, '#8a5a40')
  tube(
    s,
    [
      [-0.06, 0.05, 0],
      [-0.17, 0.05, 0],
      [-0.2, 0.19, 0],
      [-0.12, 0.25, 0]
    ],
    0.014,
    '#6a4730',
    0.01
  )
  for (const k of [-1, 1]) {
    s.ico(0.01, 0.27, k * 0.08, 0.026, ['#e6c49c'])
    tube(
      s,
      [
        [0.01, 0.18, k * 0.06],
        [0.07, 0.11, k * 0.1],
        [0.11, 0.02, k * 0.06]
      ],
      0.018,
      '#6a4730',
      0.014
    )
    tube(
      s,
      [
        [0, 0.05, k * 0.05],
        [0.08, 0.09, k * 0.09],
        [0.1, 0.01, k * 0.09]
      ],
      0.022,
      '#6a4730',
      0.016
    )
  }
  return s
}
const peacock = (): Shape => {
  const s = hull(
    beast(),
    [
      [-0.1, 0.17, 0.02, 0.02],
      [-0.03, 0.18, 0.05, 0.05],
      [0.06, 0.2, 0.034, 0.04]
    ],
    '#1f6fb8',
    '#1f8a9a',
    '#1f6fb8'
  )
  s.tube(
    [
      [0.05, 0.21, 0],
      [0.09, 0.3, 0],
      [0.09, 0.38, 0]
    ],
    0.022,
    '#1f5fc0',
    {sides: 5, r2: 0.014}
  )
    .ico(0.1, 0.4, 0, 0.026, ['#1f5fc0'])
    .box(0.14, 0.395, 0, 0.035, 0.012, 0.016, '#e8b53a')
  eyes(s, 0.112, 0.408, 0.02, 0.008)
  // Rozłożony ogon: jedyny ptak, który sam sobie jest fajerwerkiem
  for (let i = 0; i < 11; i++) {
    const a = -1.35 + i * 0.27
    const [y, z] = [Math.cos(a), Math.sin(a)]
    const tip: Vec = [-0.16, 0.19 + y * 0.34, z * 0.36]
    flap(s, [-0.09, 0.19, 0], [-0.12, 0.19 + y * 0.24 + z * 0.045, z * 0.25 - y * 0.045], tip, i % 2 ? '#2f9a5a' : '#3fae6a')
    flap(s, [-0.09, 0.19, 0], tip, [-0.12, 0.19 + y * 0.24 - z * 0.045, z * 0.25 + y * 0.045], '#2a8a50')
    s.box(-0.142, 0.17 + y * 0.3, z * 0.315, 0.016, 0.04, 0.04, '#f2c53a').box(
      -0.132,
      0.18 + y * 0.3,
      z * 0.315,
      0.016,
      0.022,
      0.022,
      '#1f5fc0'
    )
  }
  for (const k of [-1, 1])
    tube(
      s,
      [
        [0, 0.14, k * 0.02],
        [0.01, 0, k * 0.02]
      ],
      0.007,
      '#8a7a5a',
      0.007
    )
  return s
}
/** Krążący albo przelatujący ptak bez skrzydeł; skrzydła dokłada się osobno, bo machają */
const flier = (back: string, belly: string, head: string, beak: string, k: number, fan: string): Shape => {
  const s = hull(
    beast(),
    [
      [-0.11 * k, 0, 0.012 * k, 0.012 * k],
      [-0.04 * k, 0, 0.036 * k, 0.034 * k],
      [0.05 * k, 0.004, 0.034 * k, 0.034 * k],
      [0.09 * k, 0.012 * k, 0.018 * k, 0.02 * k]
    ],
    back,
    back,
    belly,
    6
  )
  s.ico(0.115 * k, 0.018 * k, 0, 0.026 * k, [head])
  tube(
    s,
    [
      [0.135 * k, 0.018 * k, 0],
      [0.165 * k, 0.012 * k, 0],
      [0.17 * k, -0.006 * k, 0]
    ],
    0.011 * k,
    beak,
    0.003
  )
  return flap(s, [-0.09 * k, 0, -0.022 * k], [-0.09 * k, 0, 0.022 * k], [-0.24 * k, -0.004, 0], fan)
}

const HEADS = Object.fromEntries(
  (Object.keys(BODIES) as BodyKind[]).flatMap(kind => {
    const b: Body = BODIES[kind]
    return [
      [kind, () => torso(b)],
      [
        `${kind}Glowa`,
        () => {
          const s = beast()
          b.head(s)
          return s
        }
      ],
      [`${kind}Noga`, () => leg(b.legs * 1.02, b.legWidth, b.colors.leg, b.colors.hoof)]
    ]
  })
) as Record<BodyKind | `${BodyKind}Glowa` | `${BodyKind}Noga`, () => Shape>

const SINGLES = {
  pingwin: penguin,
  foka: seal,
  zuraw: () => wader({body: '#b8bcc4', wing: '#8a8f99', neck: '#5a5f6a', leg: '#4a4a52', beak: '#8a8478', cap: '#d8322a', scale: 1.25}),
  flaming: () => wader({body: '#f79ab0', wing: '#f27a98', neck: '#f9aec0', leg: '#f0889f', beak: '#33272c', scale: 1.15, bent: true}),
  czapla: () => wader({body: '#f6f6f2', wing: '#e6e8ea', neck: '#fbfbf8', leg: '#3f4a3a', beak: '#f0b32c', scale: 1.05}),
  strus: ostrich,
  krab: crab,
  zolw: turtle,
  zaba: frog,
  malpa: monkey,
  paw: peacock,
  sep: () => flier('#4a3a34', '#5a463c', '#e6b8a4', '#4a4038', 1.5, '#3a2d28'),
  sepLewe: () => wing(-1, 0.52, 0.2, '#4a3a34', '#2d2320'),
  sepPrawe: () => wing(1, 0.52, 0.2, '#4a3a34', '#2d2320'),
  papuga: () => flier('#d8322a', '#e8553a', '#d8322a', '#f3e6c8', 1.05, '#2f78d8'),
  papugaLewe: () => wing(-1, 0.22, 0.11, '#f2c53a', '#2f78d8'),
  papugaPrawe: () => wing(1, 0.22, 0.11, '#f2c53a', '#2f78d8'),
  ara: () => flier('#2f7fd8', '#f2c53a', '#2f7fd8', '#26242a', 1.05, '#1f5fb0'),
  araLewe: () => wing(-1, 0.22, 0.11, '#2fa8d8', '#1f5fb0'),
  araPrawe: () => wing(1, 0.22, 0.11, '#2fa8d8', '#1f5fb0'),
  mewa: () => flier('#d8dde4', '#fbfbf8', '#fbfbf8', '#f0b32c', 0.95, '#fbfbf8'),
  mewaLewe: () => wing(-1, 0.3, 0.09, '#d8dde4', '#33363d'),
  mewaPrawe: () => wing(1, 0.3, 0.09, '#d8dde4', '#33363d')
} as const satisfies Record<string, () => Shape>

export const ZOO = {...HEADS, ...SINGLES}
export type ZooPart = keyof typeof ZOO
