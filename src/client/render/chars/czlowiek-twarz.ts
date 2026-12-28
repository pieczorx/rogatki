import {FACES} from '../../../shared/ludzie.ts'
import {shade} from '../kit.ts'
import {eyes, mouth, oval} from './anatomy.ts'
import {B} from './bones.ts'
import {add3, type Clay, type P2, type P3, unit} from './clay.ts'
import type {HumanRig} from './krawiec.ts'

type Part = ReturnType<Clay['part']>

interface Nose {
  /** Pół szerokości skrzydełek, ile wystaje, wysokość czubka i nasady nad brodą */
  w: number
  l: number
  tip: number
  top: number
  /** Garb w połowie: dodatni u orła, ujemny u zadartego */
  hump?: number
  /** Zadarty czubek */
  up?: number
  /** Kartofel na końcu: promień */
  bulb?: number
  red?: number
}

type Extra = 'piegi' | 'blizna' | 'zmarszczki' | 'pieprzyk' | 'rzesy' | 'szczerba' | 'sliwa' | 'cienie' | 'zeby'

interface Face {
  eye: {x?: number; r: readonly [number, number]; iris: string; look?: number}
  /** Jaką część oka zasłania powieka i jak opada: dodatnia do środka (groźna), ujemna na zewnątrz (senna) */
  lid: number
  tilt?: number
  /** Pół długości, grubość, uniesienie i pochylenie brwi; dodatnie pochylenie marszczy */
  brow: {w: number; r: number; up: number; tilt?: number; inner?: number}
  nose: Nose
  mouth: {w: number; curve: number; lip?: number; open?: readonly [number, number]}
  ear?: number
  blush?: number
  extras?: readonly Extra[]
}

const NOSE = {
  prosty: {w: 1.7, l: 2.6, tip: 8, top: 12.4},
  maly: {w: 1.35, l: 1.7, tip: 8.2, top: 10.8, up: 0.5},
  zadarty: {w: 1.5, l: 2.4, tip: 8.4, top: 11.6, hump: -0.7, up: 0.9},
  kartofel: {w: 2, l: 2.4, tip: 7.8, top: 11.4, bulb: 1.9, red: 0.2},
  orli: {w: 1.8, l: 3.4, tip: 7.4, top: 13, hump: 1.5},
  szeroki: {w: 2.7, l: 2.2, tip: 8, top: 11.8, hump: -0.3},
  dlugi: {w: 1.7, l: 4.2, tip: 7, top: 12.8, hump: 0.2},
  zlamany: {w: 2.1, l: 2.7, tip: 7.7, top: 12.2, hump: 0.9}
} satisfies Record<string, Nose>

const BROWN = '#7a4a26'
const DARK = '#4a2c1c'
const GREEN = '#5d9152'
const BLUE = '#4b8fc4'
const GREY = '#7b93a3'
const HAZEL = '#a8762c'

const MADE: Record<(typeof FACES)[number], Face> = {
  Pogodna: {
    eye: {r: [2.35, 2.75], iris: BROWN},
    lid: 0.12,
    brow: {w: 2.4, r: 0.72, up: 1.1},
    nose: NOSE.prosty,
    mouth: {w: 2.9, curve: 1.6},
    blush: 0.16
  },
  Zaspana: {
    eye: {r: [2.4, 2.5], iris: GREY, look: 0.66},
    lid: 0.46,
    tilt: -0.12,
    brow: {w: 2.3, r: 0.7, up: 1.5, tilt: -0.14},
    nose: NOSE.maly,
    mouth: {w: 1.9, curve: 0.3},
    extras: ['cienie']
  },
  Groźna: {
    eye: {r: [2.3, 2.3], iris: DARK},
    lid: 0.3,
    tilt: 0.34,
    brow: {w: 2.9, r: 1.15, up: 0.35, tilt: 0.36},
    nose: NOSE.zlamany,
    mouth: {w: 2.6, curve: -0.9}
  },
  Zdziwiona: {
    eye: {r: [2.65, 3.15], iris: BLUE, look: 0.5},
    lid: 0,
    brow: {w: 2.2, r: 0.62, up: 2.3, tilt: -0.08},
    nose: NOSE.zadarty,
    mouth: {w: 1.3, curve: 0.2, lip: 0.5},
    ear: 1.15,
    blush: 0.14
  },
  Piegowata: {
    eye: {r: [2.45, 2.75], iris: GREEN},
    lid: 0.1,
    brow: {w: 2.2, r: 0.62, up: 1.3, tilt: -0.06},
    nose: NOSE.zadarty,
    mouth: {w: 2.8, curve: 1.8},
    ear: 1.12,
    blush: 0.2,
    extras: ['piegi']
  },
  'Z blizną': {
    eye: {r: [2.3, 2.5], iris: GREY},
    lid: 0.26,
    tilt: 0.14,
    brow: {w: 2.5, r: 0.86, up: 0.8, tilt: 0.16},
    nose: NOSE.zlamany,
    mouth: {w: 2.5, curve: 0.5},
    extras: ['blizna']
  },
  Pomarszczona: {
    eye: {r: [2.15, 2.25], iris: BLUE},
    lid: 0.26,
    tilt: -0.2,
    brow: {w: 2.6, r: 1, up: 1.2, tilt: -0.16},
    nose: NOSE.kartofel,
    mouth: {w: 2.8, curve: 1.1},
    ear: 1.3,
    blush: 0.14,
    extras: ['zmarszczki']
  },
  Królewska: {
    eye: {r: [2.25, 2.4], iris: HAZEL},
    lid: 0.32,
    tilt: 0.04,
    brow: {w: 2.5, r: 0.62, up: 1.9, tilt: -0.02},
    nose: NOSE.orli,
    mouth: {w: 1.8, curve: -0.3, lip: 0.55}
  },
  Zalotna: {
    eye: {r: [2.5, 2.7], iris: GREEN},
    lid: 0.28,
    tilt: -0.05,
    brow: {w: 2.4, r: 0.5, up: 1.8, tilt: -0.05},
    nose: NOSE.maly,
    mouth: {w: 2.1, curve: 0.9, lip: 0.85},
    blush: 0.24,
    extras: ['rzesy', 'pieprzyk']
  },
  Szczerbata: {
    eye: {r: [2.5, 2.8], iris: BROWN},
    lid: 0.06,
    brow: {w: 2.3, r: 0.8, up: 1.6, tilt: -0.1},
    nose: NOSE.szeroki,
    mouth: {w: 3.1, curve: 1.9},
    ear: 1.25,
    blush: 0.16,
    extras: ['szczerba']
  },
  Krzaczasta: {
    eye: {r: [2.2, 2.35], iris: DARK},
    lid: 0.22,
    tilt: 0.1,
    brow: {w: 3.3, r: 1.35, up: 0.7, tilt: 0.06, inner: 0.9},
    nose: NOSE.dlugi,
    mouth: {w: 2.4, curve: 0.4}
  },
  'Po weselu': {
    eye: {r: [2.35, 2.45], iris: BLUE},
    lid: 0.4,
    tilt: -0.1,
    brow: {w: 2.4, r: 0.8, up: 1.2, tilt: -0.24},
    nose: NOSE.kartofel,
    mouth: {w: 2.5, curve: 0.9},
    blush: 0.3,
    extras: ['sliwa', 'zeby']
  },
  Podejrzliwa: {
    eye: {r: [2.45, 1.9], iris: HAZEL},
    lid: 0.34,
    tilt: 0.06,
    brow: {w: 2.6, r: 0.8, up: 0.5, tilt: 0.12},
    nose: NOSE.dlugi,
    mouth: {w: 1.9, curve: -0.6}
  },
  Uśmiechnięta: {
    eye: {r: [2.45, 2.6], iris: DARK},
    lid: 0.16,
    tilt: -0.06,
    brow: {w: 2.4, r: 0.78, up: 1.5, tilt: -0.08},
    nose: NOSE.szeroki,
    mouth: {w: 3.4, curve: 2.1, lip: 0.5},
    blush: 0.18,
    extras: ['zeby']
  }
}

const channel = (color: string, i: number): number => Number.parseInt(color.slice(1 + i * 2, 3 + i * 2), 16)
/** Kolor pomiędzy: 0 = pierwszy, 1 = drugi */
export const blend = (a: string, b: string, t: number): string =>
  `#${[0, 1, 2]
    .map(i =>
      Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`

/** Nos z czterech przekrojów: spód, skrzydełka z czubkiem, grzbiet i nasada */
function nose(rig: HumanRig, skull: Part, k: number, o: Nose): void {
  const {c, chin} = rig
  const [y, top] = [chin + o.tip * k, chin + o.top * k]
  const z0 = c.front(skull, 0, y).z
  const zt = c.front(skull, 0, top).z
  const mid = y + (top - y) * 0.48
  const zm = z0 + (zt - z0) * 0.48
  const [w, l] = [o.w * k, o.l * k]
  const loop = (h: number, half: number, front: number, base: number, back: number): P3[] => [
    [half, h, front],
    [base, h, back],
    [0, h, back - 1],
    [-base, h, back],
    [-half, h, front]
  ]
  const color = blend(rig.tone.skin, '#d0503f', 0.1 + (o.red ?? 0))
  const up = (o.up ?? 0) * k
  c.bone(B.HEAD).loft(
    [
      loop(y - 1.1 * k + up * 0.4, w * 0.5, z0 + l * 0.42, w * 0.78, z0 - 1),
      loop(y - 0.15 * k + up, w * 0.56, z0 + l, w, z0 - 1),
      loop(mid, w * 0.36, zm + l * 0.55 + (o.hump ?? 0) * k * 0.6, w * 0.56, zm - 1),
      loop(top, w * 0.28, zt + 0.35, w * 0.42, zt - 1)
    ],
    [shade(color, 0.78), color, shade(color, 1.05), shade(color, 1.05)]
  )
  if (o.bulb) c.ball([0, y + 0.1, z0 + l * 0.75], [o.bulb * k, o.bulb * 0.86 * k, o.bulb * 0.8 * k], color, {sides: 7, rings: 4, pow: 2.2})
}

/** Górna powieka: wycinek oka w kolorze skóry, na tej samej kości co białko, więc mruga razem z nim */
function eyelid(rig: HumanRig, skull: Part, at: P2, r: P2, f: Face): void {
  if (f.lid <= 0) return
  const {c, tone} = rig
  const hit = c.front(skull, at[0], at[1])
  const n: P3 = [hit.n[0] * 0.55, hit.n[1] * 0.28, 1]
  const spot = add3([at[0], at[1], hit.z + 0.1], n, 1.06)
  const u = unit([n[2], 0, -n[0]])
  const [rx, ry] = [r[0] * 1.13, r[1] * 1.12]
  const cut = (x: number): number => ry * (1 - 2 * f.lid) + x * (f.tilt ?? 0)
  const arc = Array.from({length: 9}, (_, i): P2 => [Math.cos((i / 8) * Math.PI) * rx, Math.sin((i / 8) * Math.PI) * ry])
  const outline = [
    ...arc.filter(([x, y]) => y > cut(x) + 0.1),
    [-rx * 0.96, Math.max(cut(-rx), -ry * 0.2)] as P2,
    [rx * 0.96, Math.max(cut(rx), -ry * 0.2)] as P2
  ]
  if (outline.length < 4) return
  c.pair(() => c.bone(B.EYES).plate(outline, spot, u, [0, 1, 0], 0.4, shade(tone.skin, 0.9), {edge: shade(tone.skin, 0.72)}))
}

function brows(rig: HumanRig, skull: Part, k: number, at: P2, r: P2, f: Face): void {
  const {c, pivot, tone} = rig
  const {w, r: thick, up, tilt = 0, inner} = f.brow
  // Czapka wciśnięta na czoło spycha uniesione brwi nad same oczy
  const y = Math.min(at[1] + r[1] + up * k, rig.hides('wlosy-gora') ? rig.chin + 14.5 * k : Infinity)
  const from = inner ?? at[0] - w * 0.92 * k
  const to = at[0] + w * k
  const p = (t: number, dy: number): P3 => {
    const x = from + (to - from) * t
    const h = y + dy * k + (t - 0.5) * tilt * w * 2 * k
    return [x, h, c.front(skull, x, Math.min(h, at[1] + r[1] + 2)).z + 0.25]
  }
  c.pair(() => c.bone(B.BROW_L).stripe([p(0, -0.1), p(0.36, 0.4), p(0.7, 0.34), p(1, -0.45)], thick * k, tone.shadow, 0.8))
  pivot[B.BROW_L] = p(0.5, 0)
}

function ears(rig: HumanRig, k: number, size: number): void {
  const {c, chin, pivot, tone} = rig
  const at: P3 = [rig.eye.side * 0.97, chin + 9.2 * k, -0.9]
  // Na tych stawach wiszą klapy uszanki i warkocze; ludzkie uszy nie strzygą
  pivot[B.EAR_L] = at
  if (rig.hides('uszy')) return
  const s = k * size
  const outline: P2[] = [
    [-1.5, -1.6],
    [-0.3, -2.7],
    [0.7, -1.9],
    [1.6, 0],
    [2, 1.7],
    [1.1, 2.8],
    [-0.5, 2.6],
    [-1.5, 1.2]
  ]
  const u: P3 = [0.52, 0, -0.85]
  c.pair(() => {
    c.bone(B.HEAD).plate(
      outline.map(([x, y]): P2 => [x * s, y * s]),
      at,
      u,
      [0.12, 1, 0],
      1.1,
      blend(tone.skin, '#d0503f', 0.08),
      {
        edge: tone.dark
      }
    )
    c.plate(
      outline.map(([x, y]): P2 => [x * s * 0.56 + 0.1, y * s * 0.6 + 0.15]),
      add3(at, [0.46, 0, 0.3]),
      u,
      [0.12, 1, 0],
      0.3,
      shade(tone.skin, 0.74)
    )
  })
}

function extras(rig: HumanRig, skull: Part, k: number, at: P2, r: P2, f: Face): void {
  const {c, chin, tone} = rig
  const lip = chin + 4.5 * k
  const over = (x: number, y: number, out = 0.2): P3 => [x, y, c.front(skull, x, y).z + out]
  c.bone(B.HEAD)
  for (const extra of f.extras ?? []) {
    switch (extra) {
      case 'piegi': {
        const spot = shade(blend(tone.skin, '#a84a1c', 0.5), 0.92)
        for (const [x, y] of [
          [2.7, 7.4],
          [3.9, 8.1],
          [4.9, 7.1],
          [5.9, 8],
          [3.8, 6.5],
          [6.6, 6.9]
        ] as const)
          c.pair(() => c.disc(over(x * k, chin + y * k, 0), c.front(skull, x * k, chin + y * k).n, 0.34, 0.14, spot, {sides: 5, bevel: 0}))
        break
      }
      case 'blizna': {
        const pale = blend(tone.skin, '#ffd9d2', 0.62)
        const x = -at[0] - 0.4
        c.stripe([over(x - 1.1, at[1] + r[1] + 3.4), over(x - 0.3, at[1] + r[1] + 0.8, 0.5)], 0.42, pale)
        c.stripe([over(x + 0.2, at[1] - r[1] - 0.3), over(x + 0.7, at[1] - r[1] - 2.2), over(x + 0.9, at[1] - r[1] - 3.6)], 0.42, pale)
        for (const dy of [-1.2, -2.6])
          c.stripe([over(x - 0.4, at[1] - r[1] + dy + 0.3), over(x + 1.6, at[1] - r[1] + dy - 0.3)], 0.26, pale)
        break
      }
      case 'zmarszczki': {
        const line = shade(tone.skin, 0.72)
        for (const [y, w] of [
          [17, 3.6],
          [15.7, 4.2]
        ] as const)
          c.stripe(
            [-1, -0.4, 0.4, 1].map((t): P3 => over(t * w * k, chin + (y + (1 - t * t) * 0.4) * k, 0.06)),
            0.26,
            line
          )
        c.pair(() => {
          // Kurze łapki i bruzdy od nosa do ust
          for (const dy of [0.9, 0, -0.9])
            c.stripe([over(at[0] + r[0] + 0.5, at[1] + dy * 0.5, 0.05), over(at[0] + r[0] + 2, at[1] + dy * 1.4, 0.05)], 0.22, line)
          c.stripe(
            [over(2.3 * k, chin + 7.4 * k, 0.05), over(3.6 * k, chin + 5.8 * k, 0.05), over(3.7 * k, chin + 4.2 * k, 0.05)],
            0.28,
            line
          )
        })
        break
      }
      case 'cienie':
      case 'sliwa': {
        const bruise = extra === 'sliwa' ? blend(tone.skin, '#5b3a86', 0.62) : blend(tone.skin, '#6a5a86', 0.34)
        const patch = oval(at[0], at[1] - 0.7 * k, r[0] * 1.5, r[1] * 1.42, 9)
        c.stain(skull, patch, bruise)
        if (extra === 'cienie') c.stain(skull, patch.map(([x, y]): P2 => [-x, y]).toReversed(), bruise)
        break
      }
      case 'pieprzyk':
        c.disc(over(3.7 * k, lip + 1.2 * k, 0.02), c.front(skull, 3.7 * k, lip + 1.2 * k).n, 0.38, 0.2, '#3a2320', {sides: 6, bevel: 0.1})
        break
      case 'rzesy':
        c.pair(() => {
          c.bone(B.EYES)
          for (const [dx, dy, tx, ty] of [
            [0.55, 0.78, 1.15, 1.25],
            [0.9, 0.45, 1.6, 0.85],
            [1.02, 0.1, 1.72, 0.38]
          ] as const) {
            const z = c.front(skull, at[0], at[1]).z
            c.spike([at[0] + r[0] * dx, at[1] + r[1] * dy, z + 0.6], [at[0] + r[0] * tx, at[1] + r[1] * ty, z + 0.1], 0.32, '#241c2c', 3)
          }
        })
        c.bone(B.HEAD)
        break
      case 'szczerba':
      case 'zeby': {
        const list = extra === 'zeby' ? [-1.5, -0.5, 0.5, 1.5] : [-1.6, 0.9]
        const w = extra === 'zeby' ? 1 : 1.25
        const {curve} = f.mouth
        c.bone(B.MOUTH)
        for (const i of list) {
          const x = i * 0.98 * k
          const y = lip + ((x / (f.mouth.w * k)) ** 2 - 0.35) * curve * k
          c.slab(over(x, y - 0.42 * k, 0.2), [w * 0.92 * k, 1.05 * k, 0.4], '#fffaf0', {r: 0.12})
        }
        c.bone(B.HEAD)
        break
      }
    }
  }
}

/** Cała twarz na gotowej czaszce: oczy z powiekami, brwi, nos, usta, uszy i znaki szczególne */
export function face(rig: HumanRig, skull: Part, k: number): void {
  const f = MADE[FACES[rig.look.face]!]
  const {c, chin, pivot, tone} = rig
  const at: P2 = [(f.eye.x ?? 4.3) * k, chin + 11 * k]
  const r: P2 = [f.eye.r[0] * k, f.eye.r[1] * k]
  if (f.blush) c.stain(skull, oval(6.3 * k, chin + 7.2 * k, 1.9 * k, 1.25 * k, 7), blend(tone.skin, '#e2483c', f.blush), 'przod', true)
  extras(rig, skull, k, at, r, f)
  const before = c.facets.length
  const z = eyes(c, pivot, skull, {
    x: at[0],
    y: at[1],
    r,
    white: '#fffdf6',
    iris: f.eye.iris,
    look: f.eye.look ?? 0.6,
    lid: shade(tone.skin, 0.62),
    brow: null
  })
  rig.eye = {...rig.eye, x: at[0], y: at[1], z, r: Math.max(...r)}
  eyelid(rig, skull, at, r, f)
  // Okulary potrzebują miar oka, ale samych oczu za ciemnym szkłem już nie
  if (rig.hides('oczy')) c.facets.length = before
  brows(rig, skull, k, at, r, f)
  nose(rig, skull, k, f.nose)
  const lips = blend(tone.skin, '#8c2f38', 0.62)
  const {w, curve, lip = 0.36} = f.mouth
  const y = chin + 4.5 * k
  mouth(c, pivot, skull, {
    y,
    w: w * k,
    curve: curve * k,
    color: shade(lips, 0.72),
    open: f.mouth.open ?? [Math.max(1.9, w * 0.72) * k, 1.9 * k],
    teeth: true
  })
  // Dolna warga: jaśniejszy wałek pod linią ust
  c.bone(B.MOUTH).stripe(
    [-0.62, 0, 0.62].map((t): P3 => {
      const x = t * w * k
      const h = y - (0.72 + lip * 0.5) * k + (t * t - 0.35) * curve * k
      return [x, h, c.front(skull, x, h).z + 0.12]
    }),
    (0.3 + lip * 0.55) * k,
    blend(tone.skin, '#c24a4a', 0.3 + lip * 0.3)
  )
  ears(rig, k, f.ear ?? 1)
}
