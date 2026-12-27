import type {GearId} from '../../../shared/characters.ts'
import type {FishId} from '../../../shared/fish.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {ball, tube} from './bits.ts'
import {beam, disc, stick, turned} from './tools.ts'

/** Ryby, śmieci z wody i osobiste pojazdy do obrazków w panelach. Przodem w +X, bokiem do aparatu (+Z). */

const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})

interface Build {
  /** Grzbiet, bok, brzuch */
  color: readonly [string, string, string]
  fin: string
  /** Wysokość i grubość ciała przy długości 1 */
  tall: number
  wide?: number
  /** Jak daleko z tyłu wypada najgrubsze miejsce, 0-1 */
  belly?: number
  /** Długość pyska */
  snout?: number
  /** Kształt płetwy grzbietowej: wysokość, początek, koniec */
  back?: readonly [number, number, number]
  tail?: number
  stripes?: string
  dots?: string
  whiskers?: string
}

/** Ryba jako rura o zmiennym przekroju: grzbiet, bok i brzuch mają własne kolory */
function swimmer(b: Build): Shape {
  const s = nowy(0.45)
  const n = 9
  const sides = 8
  const belly = b.belly ?? 0.36
  const wide = b.wide ?? 0.5
  const radius = (t: number): number => {
    const u = t < belly ? t / belly : 1 - (t - belly) / (1 - belly)
    return (
      b.tall *
      0.5 *
      Math.max(t > 0.93 ? 0.2 : 0.1, Math.sin((Math.max(0.03, u) * Math.PI) / 2) ** (t < belly ? 0.62 + (b.snout ?? 0) : 0.95))
    )
  }
  const ring = (i: number): Vec[] => {
    const t = i / n
    const r = radius(t)
    return Array.from({length: sides}, (_, k) => {
      const a = (k / sides) * Math.PI * 2 + Math.PI / sides
      return [0.5 - t, Math.sin(a) * r, Math.cos(a) * r * wide]
    })
  }
  for (let i = 0; i < n; i++) {
    const a = ring(i)
    const c = ring(i + 1)
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides
      const up = Math.sin(((k + 1) / sides) * Math.PI * 2)
      let color = up > 0.5 ? b.color[0] : up < -0.5 ? b.color[2] : b.color[1]
      if (b.stripes && i % 2 && i < 8 && up > -0.4) color = b.stripes
      s.quad(a[k]!, a[m]!, c[m]!, c[k]!, shade(color, 0.96 + (i % 3) * 0.035))
    }
  }
  const flap = (p: Vec, q: Vec, r: Vec, color: string): void => {
    s.tri(p, q, r, color).tri(p, r, q, shade(color, 0.92))
  }
  const tail = (b.tail ?? 1) * 0.2
  flap([-0.46, 0.02, 0], [-0.46 - tail, tail * 0.95, 0], [-0.5 - tail * 0.45, 0, 0], b.fin)
  flap([-0.46, -0.02, 0], [-0.46 - tail, -tail * 0.95, 0], [-0.5 - tail * 0.45, 0, 0], shade(b.fin, 0.88))
  const [h, from, to] = b.back ?? [0.11, 0.32, 0.62]
  const top = (t: number): number => radius(t) * 0.86
  flap([0.5 - from, top(from), 0], [0.5 - from - 0.06, top(from) + h, 0], [0.5 - to, top(to), 0], b.fin)
  flap([0.5 - 0.58, -top(0.58), 0], [0.5 - 0.7, -top(0.7) - h * 0.7, 0], [0.5 - 0.78, -top(0.78), 0], shade(b.fin, 0.9))
  for (const k of [-1, 1]) {
    const z = radius(0.3) * wide * k
    flap([0.22, -0.02, z], [0.06, -0.09, z + 0.07 * k], [0.1, 0.02, z * 1.02], b.fin)
    const e = radius(0.12)
    ball(s, 0.385, e * 0.12, e * wide * 0.72 * k, 0.034 + b.tall * 0.02, '#fffdf4', 6)
    ball(s, 0.395, e * 0.12 + 0.012, e * wide * 0.72 * k + 0.018 * k, 0.018 + b.tall * 0.012, '#1b2338', 5)
  }
  if (b.dots) {
    for (let i = 0; i < 12; i++) {
      const t = 0.24 + (i % 6) * 0.1
      const r = radius(t)
      const a = 0.25 + ((i * 5) % 7) * 0.14
      for (const k of [-1, 1]) s.box(0.5 - t, Math.sin(a) * r - 0.012, Math.cos(a) * r * wide * k, 0.028, 0.028, 0.014, b.dots)
    }
  }
  if (b.whiskers) {
    for (const k of [-1, 1]) {
      stick(s, [0.46, -0.02, 0.04 * k], [0.56, -0.12, 0.16 * k], 0.008, b.whiskers)
      stick(s, [0.44, -0.05, 0.03 * k], [0.46, -0.17, 0.08 * k], 0.007, b.whiskers)
    }
  }
  return s
}

const RYBY: Record<FishId, () => Shape> = {
  plotka: () => swimmer({color: ['#5f7f8c', '#c9d8de', '#f3f6f4'], fin: '#e2643c', tall: 0.34}),
  okon: () => swimmer({color: ['#4d6b3a', '#a8b85a', '#f2ecd0'], fin: '#e2543c', tall: 0.36, stripes: '#3f5632', back: [0.17, 0.26, 0.56]}),
  leszcz: () => swimmer({color: ['#7a6a48', '#c9ab68', '#efe0b8'], fin: '#5c5648', tall: 0.5, wide: 0.34, back: [0.17, 0.36, 0.56]}),
  karp: () =>
    swimmer({
      color: ['#6b5228', '#c08f3c', '#f0d592'],
      fin: '#a8582c',
      tall: 0.44,
      wide: 0.6,
      back: [0.11, 0.28, 0.72],
      dots: '#8a6428',
      whiskers: '#d9a94e'
    }),
  lin: () => swimmer({color: ['#3c4f28', '#7a8f3a', '#d3c868'], fin: '#33421f', tall: 0.36, wide: 0.6, back: [0.12, 0.36, 0.58]}),
  szczupak: () =>
    swimmer({
      color: ['#3f5a34', '#7c9a4c', '#efe9c8'],
      fin: '#c2743a',
      tall: 0.22,
      belly: 0.4,
      snout: 0.5,
      back: [0.12, 0.68, 0.86],
      dots: '#e2e2a0'
    }),
  sandacz: () =>
    swimmer({
      color: ['#5a6458', '#a9b08c', '#f2efdf'],
      fin: '#7d8468',
      tall: 0.25,
      stripes: '#6c7560',
      back: [0.14, 0.28, 0.5],
      snout: 0.2
    }),
  pstrag: () => swimmer({color: ['#5b7148', '#e2a08a', '#f6ead2'], fin: '#d9824e', tall: 0.29, dots: '#c23a2c'}),
  sum: () =>
    swimmer({
      color: ['#3a3f4c', '#5f6676', '#d9d3c0'],
      fin: '#2e333f',
      tall: 0.32,
      wide: 0.85,
      belly: 0.2,
      back: [0.07, 0.3, 0.4],
      tail: 0.6,
      whiskers: '#24272f'
    }),
  wegorz: () => {
    const s = nowy(0.7)
    const points = Array.from({length: 12}, (_, i): Vec => {
      const t = i / 11
      return [0.52 - t * 1.05, Math.sin(t * 7.2) * 0.13, 0]
    })
    tube(s, points, 0.062, ['#3f4a2f', '#4f5c39', '#5d6b42'], 7)
    const [hx, hy] = points[0]!
    s.ico(hx + 0.02, hy, 0, 0.085, '#4a5636', {squash: 0.8})
    for (const k of [-1, 1]) {
      ball(s, hx + 0.045, hy + 0.005, 0.058 * k, 0.03, '#fffdf4', 6)
      ball(s, hx + 0.055, hy + 0.012, 0.078 * k, 0.016, '#1b2338', 5)
    }
    return s
  },
  mietus: () =>
    swimmer({
      color: ['#5a4630', '#96784a', '#e2d2a8'],
      fin: '#6e5636',
      tall: 0.25,
      wide: 0.75,
      belly: 0.24,
      back: [0.07, 0.36, 0.9],
      dots: '#3f3020',
      tail: 0.6,
      whiskers: '#5a4630'
    }),
  sledz: () => swimmer({color: ['#2f5f86', '#b8d2e2', '#f4f8fa'], fin: '#5f7f96', tall: 0.25}),
  fladra: () => {
    const s = nowy(0.2)
    const n = 14
    const at = (i: number, k: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return [Math.cos(a) * 0.42 * k, Math.sin(a) * 0.3 * k, k < 1 ? 0.05 : 0]
    }
    for (let i = 0; i < n; i++) {
      s.tri([0, 0, 0.07], at(i, 0.72), at(i + 1, 0.72), i % 2 ? '#b08a58' : '#a57f4e')
      s.quad(at(i, 0.72), at(i, 1), at(i + 1, 1), at(i + 1, 0.72), i % 2 ? '#8a673c' : '#94703f')
      s.tri([0, 0, -0.02], at(i + 1, 1), at(i, 1), '#efe4cc')
    }
    s.tri([-0.36, 0, 0.02], [-0.62, 0.15, 0], [-0.62, -0.15, 0], '#8a673c').tri(
      [-0.36, 0, 0.02],
      [-0.62, -0.15, 0],
      [-0.62, 0.15, 0],
      '#8a673c'
    )
    for (const [x, y] of [
      [-0.12, 0.1],
      [0.02, -0.12],
      [-0.2, -0.04],
      [0.1, 0.14]
    ] as const)
      s.box(x, y, 0.055, 0.045, 0.045, 0.016, '#e2643c')
    for (const y of [0.05, -0.05]) {
      ball(s, 0.27, y - 0.02, 0.075, 0.042, '#fffdf4', 6)
      ball(s, 0.285, y - 0.005, 0.105, 0.022, '#1b2338', 5)
    }
    return s
  },
  dorsz: () =>
    swimmer({
      color: ['#6a6b48', '#a9a878', '#f4f1e2'],
      fin: '#7c7a54',
      tall: 0.3,
      wide: 0.6,
      belly: 0.3,
      back: [0.12, 0.28, 0.48],
      dots: '#7c7448',
      whiskers: '#c9c39a'
    }),
  zlota: () => {
    const s = new Shape()
    s.add(swimmer({color: ['#f08a1c', '#ffb52e', '#ffe08a'], fin: '#ff7a2e', tall: 0.46, wide: 0.62, tail: 1.7, back: [0.2, 0.26, 0.62]}))
    const k = nowy(0.8)
    k.cylinder(0.33, 0.2, 0, 0.075, 0.05, '#ffd23c', {sides: 7})
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      k.box(0.33 + Math.cos(a) * 0.065, 0.24, Math.sin(a) * 0.065, 0.035, 0.07, 0.035, '#ffd23c', {taper: 0.1})
    }
    return s.add(k)
  },
  but: () => {
    const s = nowy(0.15)
    s.bevel(0.04, -0.28, 0, 0.62, 0.07, 0.24, '#2e2b30', {r: 0.03, bottom: true})
    s.bevel(0.12, -0.21, 0, 0.46, 0.16, 0.22, '#7a4f33', {r: 0.06})
    s.bevel(-0.13, -0.21, 0, 0.28, 0.5, 0.23, '#8a5a3a', {r: 0.04, top: '#3a2a20'})
    for (let i = 0; i < 4; i++) s.box(0.02, -0.06 + i * 0.085, 0, 0.03, 0.022, 0.19, '#f3e6c8')
    beam(s, [-0.24, 0.26, 0.05], [-0.34, 0.36, 0.1], 0.03, 0.03, '#5fa050')
    beam(s, [-0.1, 0.29, -0.04], [-0.02, 0.42, 0.02], 0.03, 0.03, '#4f8f45')
    return s
  },
  bilet: () => {
    const s = nowy()
    s.box(0, -0.22, 0, 0.74, 0.44, 0.03, '#e2c288', {bottom: true})
    s.box(0, -0.16, 0.012, 0.66, 0.32, 0.012, '#f0d8a4', {bottom: true})
    s.box(-0.1, 0.05, 0.02, 0.36, 0.05, 0.012, '#7a4f33', {bottom: true})
    for (const [y, w] of [
      [-0.03, 0.4],
      [-0.1, 0.28]
    ] as const)
      s.box(-0.32 + w / 2, y, 0.02, w, 0.025, 0.012, '#a87f52', {bottom: true})
    s.box(0.22, -0.11, 0.02, 0.12, 0.12, 0.012, '#c8382e', {bottom: true})
    ball(s, 0.29, 0.12, 0.012, 0.035, '#5c4a34', 6)
    return turned(s, 0, 0, 0.12)
  },
  opona: () => {
    const s = nowy(0.1)
    const n = 14
    const at = (i: number, r: number, z: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, z]
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? '#2b2d36' : '#363944'
      s.quad(at(i, 0.36, -0.11), at(i, 0.36, 0.11), at(i + 1, 0.36, 0.11), at(i + 1, 0.36, -0.11), c)
      s.quad(at(i, 0.22, 0.09), at(i + 1, 0.22, 0.09), at(i + 1, 0.36, 0.11), at(i, 0.36, 0.11), shade(c, 1.35))
      s.quad(at(i + 1, 0.22, -0.09), at(i, 0.22, -0.09), at(i, 0.36, -0.11), at(i + 1, 0.36, -0.11), shade(c, 1.2))
      s.quad(at(i + 1, 0.22, -0.09), at(i + 1, 0.22, 0.09), at(i, 0.22, 0.09), at(i, 0.22, -0.09), '#1d1f26')
    }
    beam(s, [0.1, 0.36, 0], [0.24, 0.24, 0.14], 0.05, 0.03, '#4f8f45')
    return s
  },
  ogorki: () => {
    const s = nowy(0.7)
    s.cylinder(0, -0.32, 0, 0.21, 0.5, '#8fb05a', {sides: 9})
    s.look({gloss: 0.2})
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2
      s.bevel(Math.cos(a) * 0.185, -0.28 + (i % 2) * 0.05, Math.sin(a) * 0.185, 0.075, 0.36, 0.075, i % 2 ? '#5c8a35' : '#6d9c40', {
        r: 0.025
      })
    }
    s.box(0, -0.14, 0.2, 0.2, 0.15, 0.05, '#fbf3df', {bottom: true}).box(0, -0.1, 0.228, 0.12, 0.06, 0.008, '#c8382e', {bottom: true})
    return s.cylinder(0, 0.18, 0, 0.2, 0.09, '#e0b84a', {sides: 9})
  },
  skladak: () => {
    const s = gearShape('rower')
    beam(s, [0.1, 0.34, 0.03], [0.22, 0.05, 0.12], 0.05, 0.03, '#4f8f45')
    beam(s, [-0.3, 0.52, 0], [-0.4, 0.2, 0.06], 0.05, 0.03, '#5fa050')
    return s
  }
}

const POJAZDY: Record<GearId, () => Shape> = {
  hulajnoga: () => {
    const s = nowy(0.3)
    s.bevel(0, 0.09, 0, 0.62, 0.05, 0.17, '#2f3a52', {r: 0.02, bottom: true, top: '#45a772'})
    for (const x of [-0.36, 0.38]) s.barrel(x, 0.09, 0, 0.09, 0.07, '#22252e', {along: 'z', sides: 9, cap: '#c9d2de'})
    beam(s, [0.36, 0.12, 0], [0.26, 0.78, 0], 0.05, 0.05, '#c9d2de')
    beam(s, [0.26, 0.78, -0.19], [0.26, 0.78, 0.19], 0.045, 0.045, '#2f3a52', {caps: true})
    s.as({neon: 1}, q => q.box(0.33, 0.6, 0, 0.05, 0.06, 0.06, '#fff0b0'))
    return s.bevel(-0.32, 0.18, 0, 0.18, 0.03, 0.13, '#e2543c', {r: 0.01})
  },
  rower: () => {
    const s = nowy(0.3)
    for (const x of [-0.36, 0.36]) {
      const n = 12
      const at = (i: number, r: number, z: number): Vec => [
        x + Math.cos((i / n) * Math.PI * 2) * r,
        0.2 + Math.sin((i / n) * Math.PI * 2) * r,
        z
      ]
      for (let i = 0; i < n; i++) {
        for (const k of [1, -1]) {
          const [a, b, c, d] = [at(i, 0.15, 0.025 * k), at(i + 1, 0.15, 0.025 * k), at(i + 1, 0.2, 0.025 * k), at(i, 0.2, 0.025 * k)]
          if (k > 0) s.quad(a, d, c, b, '#24272f')
          else s.quad(a, b, c, d, '#24272f')
        }
        s.quad(at(i, 0.2, -0.025), at(i, 0.2, 0.025), at(i + 1, 0.2, 0.025), at(i + 1, 0.2, -0.025), '#2f323c')
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI + 0.3
        stick(
          s,
          [x - Math.cos(a) * 0.16, 0.2 - Math.sin(a) * 0.16, 0],
          [x + Math.cos(a) * 0.16, 0.2 + Math.sin(a) * 0.16, 0],
          0.008,
          '#c9d2de'
        )
      }
    }
    const rama = '#3f8fd0'
    beam(s, [-0.36, 0.2, 0], [-0.05, 0.2, 0], 0.04, 0.04, rama)
    beam(s, [-0.05, 0.2, 0], [0.28, 0.44, 0], 0.06, 0.06, rama)
    beam(s, [-0.05, 0.2, 0], [-0.17, 0.6, 0], 0.045, 0.045, rama)
    beam(s, [-0.36, 0.2, 0], [-0.15, 0.48, 0], 0.03, 0.03, rama)
    beam(s, [0.36, 0.2, 0], [0.25, 0.7, 0], 0.045, 0.045, '#c9d2de')
    beam(s, [0.24, 0.7, -0.19], [0.24, 0.7, 0.19], 0.04, 0.04, '#24272f', {caps: true})
    s.bevel(-0.19, 0.59, 0, 0.22, 0.06, 0.13, '#8a4f2a', {r: 0.03, bottom: true})
    s.barrel(-0.05, 0.2, 0, 0.07, 0.05, '#ffc83d', {along: 'z', sides: 8})
    s.box(-0.36, 0.44, 0, 0.26, 0.03, 0.14, '#c9d2de', {bottom: true})
    return s.as({neon: 1}, q => q.box(0.33, 0.52, 0, 0.06, 0.07, 0.07, '#fff0b0'))
  },
  sanki: () => {
    const s = nowy(0.3)
    for (const z of [-0.16, 0.16]) {
      beam(s, [-0.42, 0.03, z], [0.36, 0.03, z], 0.05, 0.04, '#c9d2de')
      beam(s, [0.36, 0.03, z], [0.52, 0.2, z], 0.05, 0.04, '#c9d2de')
      for (const x of [-0.26, 0.2]) stick(s, [x, 0.04, z], [x, 0.2, z * 0.9], 0.022, '#8a5f3c')
    }
    for (const z of [-0.14, -0.045, 0.05, 0.145]) s.box(-0.04, 0.2, z, 0.72, 0.035, 0.075, z > 0 ? '#d9a566' : '#c99a5f', {bottom: true})
    s.bevel(-0.32, 0.23, 0, 0.24, 0.22, 0.26, '#e2543c', {r: 0.04})
    s.barrel(-0.32, 0.38, 0, 0.07, 0.3, '#3a4152', {along: 'z', sides: 8, cap: '#c9d2de'})
    const n = 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.5
      beam(s, [-0.47, 0.36, 0], [-0.48, 0.36 + Math.sin(a) * 0.19, Math.cos(a) * 0.19], 0.07, 0.02, '#ffc83d', {tip: 1.3, caps: true})
    }
    return s.bevel(0.06, 0.235, 0, 0.3, 0.05, 0.26, '#2f5190', {r: 0.02})
  },
  traktorek: () => {
    const s = nowy(0.3)
    s.bevel(0.2, 0.16, 0, 0.42, 0.24, 0.26, '#d8322a', {r: 0.04, bottom: true, top: '#ea4a3a'})
    s.box(0.415, 0.2, 0, 0.02, 0.15, 0.19, '#24272f', {bottom: true})
    for (const z of [-0.08, 0.08]) s.as({neon: 1}, q => q.box(0.42, 0.33, z, 0.03, 0.04, 0.05, '#fff0b0', {bottom: true}))
    s.bevel(-0.18, 0.14, 0, 0.42, 0.1, 0.34, '#b82a22', {r: 0.03, bottom: true})
    s.bevel(-0.22, 0.27, 0, 0.2, 0.06, 0.22, '#24272f', {r: 0.02}).bevel(-0.32, 0.3, 0, 0.06, 0.2, 0.22, '#24272f', {r: 0.02})
    for (const z of [-0.21, 0.21]) s.barrel(-0.24, 0.17, z, 0.17, 0.1, '#22252e', {along: 'z', sides: 10, cap: '#ffc83d'})
    for (const z of [-0.18, 0.18]) s.barrel(0.28, 0.1, z, 0.1, 0.07, '#22252e', {along: 'z', sides: 9, cap: '#ffc83d'})
    beam(s, [0.02, 0.38, 0], [-0.07, 0.54, 0], 0.03, 0.03, '#24272f')
    disc(s, -0.07, 0.55, 0, 0.09, '#24272f', 9)
    s.cylinder(0.3, 0.4, 0.07, 0.022, 0.18, '#7f8b9c', {sides: 6})
    // Kosiarka z przodu zbiera znaleziska szerzej
    s.bevel(0.03, 0.05, 0, 0.3, 0.07, 0.46, '#ffc83d', {r: 0.02, bottom: true})
    return s
  }
}

const ryby = new Map<FishId, Shape>()
/** Ryba wychodzi pyskiem w lewo, jak na każdej tabliczce wędkarskiej */
export function fishShape(id: FishId): Shape {
  let s = ryby.get(id)
  if (!s) ryby.set(id, (s = RYBY[id]()))
  return s
}

const pojazdy = new Map<GearId, Shape>()
export function gearShape(id: GearId): Shape {
  let s = pojazdy.get(id)
  if (!s) pojazdy.set(id, (s = POJAZDY[id]()))
  // Składak z rzeki dokłada wodorosty do kopii, a nie do roweru w sklepie
  return new Shape().add(s)
}
