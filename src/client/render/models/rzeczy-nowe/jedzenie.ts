import {Shape, shade, type Vec} from '../../kit.ts'
import {obwarzanek, plomien} from '../budynki/uslugi/klocki.ts'
import {stick, turned} from '../tools.ts'
import {
  butelka,
  cos,
  CZERWONY,
  DREWNO,
  GRAFIT,
  KREM,
  kubek,
  kula,
  miska,
  napis,
  nowy,
  oczy,
  PI,
  plaska,
  posypka,
  sin,
  STAL,
  szklanka,
  talerz,
  TAU,
  ZIELEN,
  ZLOTO
} from './klocki.ts'

/** Listek z dwóch trójkątów, widoczny z obu stron */
const listek = (s: Shape, x: number, y: number, z: number, d: number, a: number, kolor = ZIELEN): Shape => {
  const [k, m] = [cos(a), sin(a)]
  const [p, q, l, r]: Vec[] = [
    [x, y, z],
    [x + k * d, y + d * 0.35, z + m * d],
    [x + k * d * 0.5 - m * d * 0.3, y + d * 0.3, z + m * d * 0.5 + k * d * 0.3],
    [x + k * d * 0.5 + m * d * 0.3, y + d * 0.3, z + m * d * 0.5 - k * d * 0.3]
  ]
  return s.tri(p!, l!, q!, kolor).tri(q!, l!, p!, shade(kolor, 0.8)).tri(p!, q!, r!, shade(kolor, 1.12)).tri(r!, q!, p!, shade(kolor, 0.8))
}

const palemka = (s: Shape, x: number, y: number, z: number, r: number, a: string, b: string): Shape => {
  s.cylinder(x, y, z, 0.007, r * 1.4, DREWNO, {sides: 4})
  for (let i = 0; i < 8; i++) {
    const p = (k: number): Vec => [x + cos((k / 8) * TAU) * r, y + r * 0.95, z - sin((k / 8) * TAU) * r]
    const t: Vec = [x, y + r * 1.4, z]
    s.tri(p(i), p(i + 1), t, i % 2 ? a : b).tri(p(i + 1), p(i), t, shade(i % 2 ? a : b, 0.75))
  }
  return s
}

const slomka = (s: Shape, x: number, y: number, z: number, h: number, kolor = CZERWONY): Shape =>
  s.tube(
    [
      [x, y, z],
      [x + h * 0.15, y + h * 0.75, z],
      [x + h * 0.4, y + h, z]
    ],
    0.014,
    kolor,
    {sides: 5}
  )

/** Pręty, patyki i makarony rozrzucone w stosik */
const frytka = (s: Shape, x: number, y: number, z: number, h: number, a: number, kolor: string, gr = 0.035): Shape =>
  s.add(turned(nowy(0.1).box(0, 0, 0, gr, h, gr, kolor), sin(a) * 0.28, 0, cos(a) * 0.28), x, y, z)

const ryz = '#fbfaf2'

export const JEDZENIE: Record<string, () => Shape> = {
  jablko: () => {
    const s = nowy(0.55)
    s.lathe(
      0,
      0,
      0,
      [
        [0.07, 0],
        [0.17, 0.06],
        [0.21, 0.19],
        [0.17, 0.32],
        [0.07, 0.35],
        [0, 0.3]
      ],
      ['#b3202a', '#d8302f', '#e23c34', '#f0693f', '#8a2a20'],
      10
    )
    s.tube(
      [
        [0, 0.3, 0],
        [0.02, 0.44, 0]
      ],
      0.014,
      '#6b4526',
      {sides: 5}
    )
    return listek(s, 0.02, 0.4, 0, 0.15, 0.3)
  },
  guma: () => {
    const s = nowy(0.7)
    kula(s, 0, 0.28, 0, 0.2, '#ff8fc0')
    s.box(-0.07, 0.36, 0.13, 0.05, 0.05, 0.05, '#ffd9ea')
    return s.add(turned(nowy(0.2).bevel(0, 0, 0, 0.3, 0.05, 0.1, '#f0518f', {r: 0.015, top: '#ffd24a'}), 0, 0.4), 0.05, 0, 0.16)
  },
  jagody: () => {
    const s = nowy(0.5)
    miska(s, 0.2, 0.15, '#c98a4b', '#2f3f86')
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4
      const d = 0.15 * Math.sqrt((i + 0.4) / 8)
      s.ico(cos(a) * d, 0.17 + (0.15 - d) * 0.6, sin(a) * d, 0.062, ['#3b4f9e', '#33448c', '#4a60b8'], {detail: 1})
    }
    listek(s, 0.05, 0.25, 0.03, 0.12, 0.5)
    return listek(s, 0.05, 0.25, 0.03, 0.12, 2.6)
  },
  banan: () => {
    const s = nowy(0.35)
    for (const [z, a] of [
      [-0.07, -0.22],
      [0, 0],
      [0.07, 0.22]
    ] as const) {
      const b = nowy(0.35)
      b.tube(
        Array.from({length: 7}, (_, i): Vec => {
          const t = PI * (0.08 + (i / 6) * 0.72)
          return [cos(t) * 0.24, 0.32 - sin(t) * 0.24, 0]
        }),
        0.052,
        z ? '#f7cf3a' : '#ffdf55',
        {sides: 6, r2: 0.03}
      )
      b.ico(cos(PI * 0.08) * 0.24, 0.32 - sin(PI * 0.08) * 0.24, 0, 0.04, '#5a4322')
      s.add(turned(b, a), 0, -0.04, z)
    }
    return s.box(-0.2, 0.11, 0, 0.07, 0.1, 0.12, '#8a7a2c')
  },
  oranzada: () => {
    const s = nowy(0.8)
    // Woreczek jak poduszka, ze słomką na wylot
    s.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.19, 0.08],
        [0.17, 0.24],
        [0.09, 0.33]
      ],
      ['#f08a2a', '#ffa23a', '#ffb95c'],
      8
    )
    s.box(0, 0.32, 0, 0.3, 0.08, 0.02, '#dff0f6', {taper: 1.1})
    for (const [x, y] of [
      [-0.05, 0.12],
      [0.06, 0.18],
      [0, 0.23]
    ] as const)
      s.ico(x, y, 0.17, 0.018, '#fff3d8')
    return slomka(s, 0.05, 0.12, 0.05, 0.42, '#ffffff')
  },
  'woda-ogorki': () => {
    const s = nowy(0.8)
    s.cylinder(0, 0, 0, 0.15, 0.32, '#b9cf7a', {sides: 11, top: '#c9dc8e'})
    s.cylinder(0, 0.32, 0, 0.13, 0.05, '#e6efe0', {sides: 11})
    for (const [x, z, y] of [
      [-0.06, 0.1, 0.03],
      [0.06, 0.11, 0.08]
    ] as const)
      s.add(turned(nowy().barrel(0, 0, 0, 0.04, 0.2, '#5f8a35', {sides: 7}), 0, 0, 1.3), x, y + 0.08, z)
    s.add(turned(nowy().cylinder(0, 0, 0, 0.155, 0.04, '#3f7a42', {sides: 11, top: '#e7efe0'}), 0.5), 0.1, 0.36, -0.1)
    listek(s, 0, 0.3, 0.13, 0.12, 1.2, '#3f7a42')
    return napis(s, 0, 0.24, 0.152, 'KAC', 0.055, '#ffffff', 0.2)
  },
  'lemoniada-szklanka': () => {
    const s = nowy(0.3)
    const y = szklanka(s, 0.14, 0.34, '#f7e26a')
    s.box(0.03, y - 0.03, 0.02, 0.07, 0.06, 0.07, '#f4fbff').box(-0.05, y - 0.02, -0.03, 0.06, 0.06, 0.06, '#e6f4fb')
    s.add(turned(nowy().cylinder(0, 0, 0, 0.09, 0.025, '#f4d02a', {sides: 10, top: '#fff3a0'}), 0, 0, 1.35), 0.14, 0.38, 0.02)
    return slomka(s, -0.03, 0.2, 0, 0.32)
  },
  mleko: () => {
    const s = nowy(0.6)
    s.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.14, 0.02],
        [0.14, 0.26],
        [0.075, 0.38],
        [0.085, 0.45]
      ],
      ['#dfe6ec', '#ffffff', '#f4f8fb', '#ffffff'],
      11
    )
    s.cylinder(0, 0.45, 0, 0.092, 0.025, '#3f86c0', {sides: 11})
    for (const [x, y, r] of [
      [-0.05, 0.15, 0.05],
      [0.06, 0.09, 0.035],
      [0.03, 0.22, 0.03]
    ] as const)
      s.ico(x, y, 0.125, r, '#33343c', {squash: 0.8})
    return s
  },
  kefir: () => {
    const s = nowy(0.35)
    s.box(0, 0, 0, 0.24, 0.32, 0.2, '#f7f9fb').box(0, 0.05, 0, 0.246, 0.09, 0.206, '#3f86c0')
    s.gable(0, 0.32, 0, 0.24, 0.11, 0.2, '#e4ebf1', {wall: '#d3dce4'}).box(0, 0.42, 0, 0.24, 0.05, 0.03, '#3f86c0')
    return napis(s, 0, 0.23, 0.102, 'KEFIR', 0.06, '#3f86c0', 0.2)
  },
  ogorek: () => {
    const s = nowy(0.45)
    const o = nowy(0.45)
    o.tube(
      Array.from({length: 6}, (_, i): Vec => [-0.26 + i * 0.105, 0.1 + sin((i / 5) * PI) * 0.05, 0]),
      0.085,
      '#5f8a35',
      {sides: 8, r2: 0.06}
    )
    o.ico(-0.27, 0.1, 0, 0.082, '#5f8a35', {detail: 1}).ico(0.27, 0.1, 0, 0.058, '#7fa84a', {detail: 1})
    for (let i = 0; i < 9; i++) o.ico(-0.22 + i * 0.055, 0.17 + sin(i * 0.4) * 0.03, (i % 3) * 0.05 - 0.05, 0.016, '#a8c86a')
    s.add(o, 0, 0, 0, 0.5)
    s.tube(
      [
        [0.1, 0.02, 0.2],
        [0.16, 0.14, 0.24],
        [0.13, 0.27, 0.25]
      ],
      0.01,
      '#4f7a35'
    )
    for (let i = 0; i < 6; i++) listek(s, 0.13, 0.27, 0.25, 0.09, i * 1.05, '#8fae3a')
    return s
  },
  lizak: () => {
    const s = nowy(0.8)
    s.cylinder(0, 0, 0, 0.014, 0.3, '#fbf6ea', {sides: 6})
    const kogut: [number, number][] = [
      [-0.05, 0],
      [0.06, 0],
      [0.13, 0.07],
      [0.21, 0.2],
      [0.12, 0.17],
      [0.05, 0.14],
      [-0.02, 0.17],
      [-0.04, 0.26],
      [-0.08, 0.31],
      [-0.12, 0.3],
      [-0.14, 0.24],
      [-0.21, 0.21],
      [-0.14, 0.19],
      [-0.14, 0.09]
    ]
    s.add(plaska(kogut, 0.06, '#e8342a', '#b8241f', 0.9), 0, 0.22, 0)
    return s.box(-0.1, 0.45, 0.032, 0.025, 0.025, 0.006, '#fff3d8')
  },
  obwarzanek: () => {
    const s = nowy(0.3)
    const o = nowy(0.3)
    obwarzanek(o, 0, 0, 0, 0.17, 0.06, i => (i % 2 ? '#c9853a' : '#dd9d4c'), 14, 7)
    for (let i = 0; i < 18; i++) {
      const a = i * 0.36
      o.box(cos(a) * (0.15 + (i % 3) * 0.02), sin(a) * (0.15 + (i % 3) * 0.02), 0.057, 0.014, 0.022, 0.008, i % 4 ? KREM : '#3a2a20')
    }
    return s.add(turned(o, -0.35), 0, 0.225, 0)
  },
  'chleb-smalec': () => {
    const s = nowy(0.1)
    const kromka = (k: number): [number, number][] =>
      [
        [-0.24, 0.12],
        [-0.26, -0.06],
        [-0.14, -0.16],
        [0.14, -0.16],
        [0.26, -0.06],
        [0.24, 0.12]
      ].map(([x, z]) => [x! * k, z! * k] as [number, number])
    s.prism(kromka(1), 0, 0.08, '#8a5327', {top: '#d9a862'}).prism(kromka(0.86), 0.078, 0.035, '#f4ead0', {top: '#fdf6e4'})
    posypka(s, 9, 0.15, () => 0.112, ['#a8693a', '#c98a4b'], 0.034)
    const o = nowy(0.4)
    o.barrel(0, 0, 0, 0.042, 0.2, '#6f9a3a', {sides: 7, cap: '#c8dc8a'})
    return s.add(o, 0.05, 0.15, 0.03, 0.5).add(o, -0.07, 0.15, -0.04, -0.4)
  },
  'udko-mamuta': () => {
    const s = nowy(0.35)
    const m = nowy(0.35)
    m.lathe(
      0,
      0,
      0,
      [
        [0.06, 0],
        [0.17, 0.07],
        [0.2, 0.2],
        [0.13, 0.34],
        [0.055, 0.4]
      ],
      ['#7a3a20', '#9a4b28', '#b05a30', '#8a4224'],
      10
    )
    m.cylinder(0, 0.38, 0, 0.038, 0.18, '#f4ecd8', {sides: 7})
    m.ico(-0.035, 0.57, 0, 0.055, '#fbf5e6', {detail: 1}).ico(0.04, 0.58, 0, 0.055, '#fbf5e6', {detail: 1})
    m.box(0.1, 0.16, 0.15, 0.09, 0.02, 0.02, '#5a2a16').box(-0.03, 0.22, 0.17, 0.09, 0.02, 0.02, '#5a2a16')
    return s.add(turned(m, 0, 0, -0.65), -0.16, 0.1, 0)
  },
  zelki: () => {
    const s = nowy(0.8)
    for (const [i, [x, z, k]] of (
      [
        [-0.17, 0.02, '#e8342a'],
        [0, 0.08, '#4faa3f'],
        [0.17, 0, '#f0a02a'],
        [-0.08, -0.12, '#f7d84a'],
        [0.1, -0.13, '#e85a9a']
      ] as const
    ).entries()) {
      const m = nowy(0.8)
      m.cylinder(0, 0, 0, 0.062, 0.17, k, {sides: 7}).ico(0, 0.21, 0, 0.065, k, {detail: 1})
      for (const d of [-1, 1]) {
        m.ico(d * 0.045, 0.27, 0, 0.024, k)
          .ico(d * 0.06, 0.12, 0.04, 0.026, shade(k, 1.15))
          .ico(d * 0.045, 0.03, 0.055, 0.03, shade(k, 1.1))
        m.box(d * 0.022, 0.21, 0.058, 0.012, 0.016, 0.01, shade(k, 0.5))
      }
      s.add(m, x, 0, z, (i - 2) * 0.2)
    }
    return s
  },
  bagietka: () => {
    const s = nowy(0.1)
    for (const [a, z] of [
      [0.12, -0.04],
      [-0.1, 0.05]
    ] as const) {
      const b = nowy(0.15)
      b.lathe(
        0,
        0,
        0,
        [
          [0, 0],
          [0.05, 0.03],
          [0.07, 0.14],
          [0.07, 0.5],
          [0.05, 0.62],
          [0, 0.66]
        ],
        ['#b8762f', '#cf8f42', '#dba050', '#cf8f42', '#b8762f'],
        8
      )
      for (let i = 0; i < 5; i++) b.add(turned(nowy().box(0, 0, 0, 0.1, 0.022, 0.012, '#f4dba4'), 0, 0, 0.5), 0, 0.12 + i * 0.1, 0.066)
      s.add(turned(b, 0, 0, a), a * -0.5, 0, z)
    }
    s.box(0, 0.12, 0, 0.26, 0.16, 0.2, KREM, {taper: 1.1}).box(0, 0.17, 0.106, 0.19, 0.05, 0.006, '#3f6fb0')
    return s
  },
  herbata: () => {
    const s = nowy(0.3)
    szklanka(s, 0.13, 0.3, '#a8501c', {dol: 0.115})
    // Metalowy koszyczek z uchem i błyskawica
    s.as({gloss: 0.8}, q => {
      q.cylinder(0, 0, 0, 0.14, 0.03, STAL, {sides: 11}).cylinder(0, 0.13, 0, 0.138, 0.03, STAL, {sides: 11})
      for (let i = 0; i < 8; i++) q.box(cos(i * 0.785) * 0.132, 0.02, sin(i * 0.785) * 0.132, 0.018, 0.12, 0.018, STAL)
    })
    obwarzanek(s, 0.19, 0.12, 0, 0.06, 0.014, () => STAL, 9, 4)
    s.box(-0.02, 0.24, 0.02, 0.06, 0.03, 0.1, '#f7d84a')
    return s.as({neon: 0.7}, q =>
      q.add(
        plaska(
          [
            [-0.03, 0.02],
            [0.0, 0.02],
            [-0.02, -0.08],
            [0.05, 0.05],
            [0.015, 0.05],
            [0.04, 0.13],
            [-0.01, 0.13]
          ],
          0.03,
          '#ffe03a'
        ),
        0,
        0.42,
        0
      )
    )
  },
  // --- Kuchnia polska ---
  kielbasa: () => {
    const s = nowy(0.5)
    const k = nowy(0.55)
    k.tube(
      Array.from({length: 8}, (_, i): Vec => {
        const t = PI * (i / 7)
        return [cos(t) * 0.23, sin(t) * 0.2, 0]
      }),
      0.062,
      '#a8402a',
      {sides: 8}
    )
    for (let i = 1; i < 7; i++) {
      const t = PI * (i / 7)
      k.add(
        turned(nowy().box(0, 0, 0, 0.016, 0.1, 0.012, '#5a2016', {bottom: true}), 0, 0, t + 0.6),
        cos(t) * 0.23,
        sin(t) * 0.2 - 0.04,
        0.058
      )
    }
    k.ico(0.23, -0.02, 0, 0.045, '#8a3020').ico(-0.23, -0.02, 0, 0.045, '#8a3020')
    s.add(k, 0, 0.17, 0)
    stick(s, [-0.32, 0.02, 0.1], [0.32, 0.32, -0.06], 0.016, '#7a5530')
    s.box(0.16, 0, 0.18, 0.17, 0.03, 0.12, KREM).ico(0.16, 0.05, 0.18, 0.045, '#e0b02a', {squash: 0.6})
    return s
  },
  oscypek: () => {
    const s = talerz(nowy(0.2), 0.3, '#d9b98a')
    const o = nowy(0.25)
    o.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.05, 0.03],
        [0.11, 0.17],
        [0.12, 0.23],
        [0.11, 0.29],
        [0.05, 0.43],
        [0, 0.46]
      ],
      ['#d89a45', '#e8b25c', '#c9853a', '#c9853a', '#e8b25c', '#d89a45'],
      9
    )
    for (let i = 0; i < 9; i++) o.box(cos(i * 0.7) * 0.12, 0.21, sin(i * 0.7) * 0.12, 0.03, 0.04, 0.03, '#f4d08a')
    s.add(turned(o, 0, 0, 1.45), 0.2, 0.15, -0.02)
    for (const [x, z] of [
      [-0.12, 0.17],
      [-0.05, 0.2],
      [0.03, 0.17],
      [-0.03, 0.14]
    ] as const)
      s.ico(x, 0.07, z, 0.036, '#c01f36')
    return s
  },
  placki: () => {
    const s = talerz(nowy(0.15), 0.32)
    for (let i = 0; i < 4; i++) {
      const [x, z] = [cos(i * 2) * 0.035, sin(i * 2) * 0.035]
      s.lathe(
        x,
        0.04 + i * 0.05,
        z,
        [
          [0.2, 0],
          [0.225, 0.02],
          [0.19, 0.045],
          [0, 0.045]
        ],
        ['#a8662a', '#8a5020', i === 3 ? '#e0a84a' : '#d0913a'],
        9,
        i
      )
    }
    s.lathe(
      0,
      0.235,
      0,
      [
        [0.11, 0],
        [0.09, 0.04],
        [0, 0.07]
      ],
      '#fffaf0',
      8
    )
    return posypka(s, 6, 0.06, () => 0.29, [ZIELEN], 0.022)
  },
  barszcz: () => {
    const s = nowy(0.55)
    const y = miska(s, 0.3, 0.2, '#f7f3ea', '#a8123a')
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.3
      const u = nowy(0.3).ico(0, 0, 0, 0.055, '#f0dcae', {squash: 0.7}).box(0, 0.02, -0.02, 0.05, 0.05, 0.03, '#e4c890', {taper: 0.3})
      s.add(u, cos(a) * 0.14, y + 0.025, sin(a) * 0.14, a)
    }
    return posypka(s, 7, 0.2, () => y + 0.004, ['#5f9a3f'], 0.02)
  },
  rosol: () => {
    const s = nowy(0.55)
    const y = miska(s, 0.3, 0.19, '#f7f3ea', '#eeb93a')
    // Oka, makaron, marchewka i łyżka
    for (const [x, z, r] of [
      [0.1, 0.1, 0.03],
      [-0.12, 0.08, 0.022],
      [0.02, -0.15, 0.026]
    ] as const)
      s.cylinder(x, y, z, r, 0.004, '#ffdc78', {sides: 8})
    for (let i = 0; i < 6; i++)
      s.tube(
        Array.from({length: 5}, (_, k): Vec => [-0.16 + k * 0.07, y + 0.008, -0.06 + i * 0.025 + sin(k * 1.8 + i) * 0.03]),
        0.009,
        '#fbeeb4',
        {sides: 4}
      )
    for (const [x, z] of [
      [0.14, -0.03],
      [-0.08, 0.14],
      [0.06, 0.16]
    ] as const)
      s.cylinder(x, y, z, 0.035, 0.02, '#f0812a', {sides: 8, top: '#ff9d4a'})
    posypka(s, 6, 0.18, () => y + 0.014, [ZIELEN], 0.02)
    return s.as({gloss: 0.9}, q => stick(q, [0.12, y, 0.05], [0.36, 0.36, 0.12], 0.014, STAL))
  },
  knedle: () => {
    const s = talerz(nowy(0.25), 0.32)
    for (const [x, z] of [
      [-0.13, 0.05],
      [0.13, 0.03],
      [0, -0.12]
    ] as const)
      kula(s, x, 0.12, z, 0.1, '#f7ecd2', 0.9)
    // Rozkrojony na wierzchu, ze śliwką w środku
    s.lathe(
      0,
      0.18,
      0.03,
      [
        [0.07, 0],
        [0.1, 0.05],
        [0.09, 0.09],
        [0, 0.09]
      ],
      ['#e8d8b0', '#f7ecd2', '#5a2050'],
      10
    )
    s.ico(0, 0.275, 0.03, 0.045, '#7a2a68', {squash: 0.6})
    return posypka(s, 10, 0.2, d => 0.24 - d * 0.5, ['#c98a4b', '#a8693a'], 0.022)
  },
  golabki: () => {
    const s = talerz(nowy(0.3), 0.34)
    for (const [x, z, y] of [
      [-0.09, 0.08, 0.09],
      [0.1, 0.05, 0.09],
      [0, -0.1, 0.1]
    ] as const) {
      const g = nowy(0.25).bevel(0, -0.06, 0, 0.17, 0.13, 0.28, '#9dbb5e', {r: 0.05, top: '#b2cc78', bottom: true})
      g.box(0, 0.068, 0.02, 0.012, 0.01, 0.2, '#e4eec0').box(0.04, 0.066, -0.03, 0.07, 0.01, 0.012, '#e4eec0')
      s.add(g, x, y, z, x * 2)
    }
    return s.as({gloss: 0.8}, q => {
      for (const [x, z, r] of [
        [-0.05, 0.02, 0.09],
        [0.08, 0.06, 0.07],
        [0, -0.09, 0.07]
      ] as const)
        q.ico(x, 0.17, z, r, '#d8482a', {squash: 0.35, detail: 1})
    })
  },
  bigos: () => {
    const s = nowy(0.3)
    s.cylinder(0, 0, 0, 0.24, 0.24, '#3f6f9a', {sides: 12, r2: 0.25}).cylinder(0, 0.24, 0, 0.265, 0.03, '#2f5578', {
      sides: 12,
      top: '#a8763a'
    })
    for (const x of [-0.29, 0.29]) s.box(x, 0.16, 0, 0.09, 0.035, 0.1, '#2f5578', {bottom: true})
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4
      const d = 0.2 * Math.sqrt((i + 0.5) / 12)
      s.ico(cos(a) * d, 0.285, sin(a) * d, 0.05, ['#b8863f', '#8a4a2a', '#c99a52', '#a03a28'][i % 4]!, {squash: 0.7, seed: i})
    }
    s.cylinder(0.05, 0.31, 0.06, 0.045, 0.03, '#c8523a', {sides: 8, top: '#e88a6a'})
    return s.add(
      turned(nowy().box(0, 0, 0, 0.035, 0.36, 0.02, DREWNO).ico(0, 0, 0, 0.05, DREWNO, {squash: 1.2}), 0, 0, -0.5),
      -0.05,
      0.3,
      -0.06
    )
  },
  zurek: () => {
    const s = nowy(0.1)
    s.lathe(
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.27, 0.07],
        [0.28, 0.16],
        [0.23, 0.24],
        [0.18, 0.24],
        [0.17, 0.2],
        [0, 0.2]
      ],
      ['#8a5226', '#a8682f', '#b87a3c', '#ecd09a', '#d8b478', '#f2e6c4'],
      12
    )
    // Połówki jajka i plaster białej kiełbasy
    for (const [x, z] of [
      [-0.06, 0.05],
      [0.07, 0.06]
    ] as const)
      s.ico(x, 0.21, z, 0.055, '#fffdf6', {squash: 0.5, detail: 1}).ico(x, 0.232, z, 0.028, '#f5b52a', {squash: 0.5})
    for (const [x, z] of [
      [0, -0.07],
      [0.09, -0.04]
    ] as const)
      s.cylinder(x, 0.2, z, 0.04, 0.025, '#d8b49a', {sides: 8, top: '#ecd0ba'})
    posypka(s, 5, 0.12, () => 0.205, [ZIELEN], 0.02)
    return s.add(
      turned(
        nowy().lathe(
          0,
          0,
          0,
          [
            [0.2, 0],
            [0.16, 0.05],
            [0, 0.08]
          ],
          ['#a8682f', '#b87a3c'],
          11
        ),
        0,
        0,
        -1.1
      ),
      -0.33,
      0.16,
      -0.02
    )
  },
  schabowy: () => {
    const s = talerz(nowy(0.15), 0.3)
    s.lathe(
      0.02,
      0.05,
      0,
      [
        [0.34, 0],
        [0.36, 0.03],
        [0.32, 0.055],
        [0, 0.06]
      ],
      ['#b8762c', '#c98836', '#dba04a'],
      13,
      0.2
    )
    posypka(s, 16, 0.3, () => 0.105, ['#e8b864', '#b8762c'], 0.034)
    for (const [x, z] of [
      [-0.17, -0.12],
      [-0.08, -0.17],
      [-0.12, -0.06]
    ] as const)
      kula(s, x, 0.15, z, 0.06, '#f4dc8a')
    s.add(turned(nowy(0.4).cylinder(0, 0, 0, 0.07, 0.024, '#f4d02a', {sides: 10, top: '#fff3a0'}), 0.2), 0.12, 0.11, 0.06)
    return posypka(s, 6, 0.08, () => 0.21, [ZIELEN], 0.02, -0.12, -0.11)
  },
  nalewka: () => {
    const s = nowy(0.3)
    butelka(s, '#8a1a30', '#fbf3df', '#c9a06a', {r: 0.13, h: 0.46, szyjka: 0.3})
    s.lathe(
      0,
      0.41,
      0,
      [
        [0.09, 0],
        [0.05, 0.05],
        [0, 0.07]
      ],
      CZERWONY,
      8
    )
    for (const [x, y] of [
      [-0.03, 0.14],
      [0.035, 0.13],
      [0, 0.18]
    ] as const)
      s.ico(x, y, 0.134, 0.024, '#c01f36')
    return s.as({gloss: 0.9}, q =>
      q
        .cylinder(0.22, 0, 0.1, 0.05, 0.012, '#e8f2f6', {sides: 9})
        .cylinder(0.22, 0.01, 0.1, 0.01, 0.07, '#e8f2f6', {sides: 5})
        .cylinder(0.22, 0.08, 0.1, 0.025, 0.08, '#a8203a', {sides: 9, r2: 0.05, top: '#c8344e'})
    )
  },
  tort: () => {
    const s = nowy(0.2)
    s.cylinder(0, 0, 0, 0.32, 0.02, '#fbf6ea', {sides: 14})
    s.cylinder(0, 0.02, 0, 0.27, 0.16, '#f7c9d4', {sides: 14}).cylinder(0, 0.18, 0, 0.18, 0.13, '#fff6e8', {sides: 12})
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      s.ico(cos(a) * 0.265, 0.18, sin(a) * 0.265, 0.032, i % 2 ? '#ffffff' : '#e85a80', {squash: 0.8})
      if (i % 2) s.box(cos(a) * 0.18, 0.24, sin(a) * 0.18, 0.05, 0.07, 0.05, '#7a4326', {taper: 0.6})
    }
    for (const [i, x] of [-0.08, 0, 0.08].entries()) {
      s.cylinder(x, 0.31, i === 1 ? -0.05 : 0.04, 0.014, 0.1, ['#4fb0d0', '#f0bf2a', '#6fc04a'][i]!, {sides: 6})
      plomien(s, x, 0.4, i === 1 ? -0.05 : 0.04, 0.03)
    }
    return s.look({season: 'czysty'})
  },
  // --- Z budki ---
  czekolada: () => {
    const s = nowy(0.35)
    const t = nowy(0.35)
    t.box(0, 0, 0, 0.3, 0.4, 0.045, '#5a3220')
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 2; k++)
        t.bevel(-0.095 + i * 0.095, 0.24 + k * 0.08, 0.02, 0.085, 0.07, 0.035, '#6b3d27', {r: 0.012, bottom: true})
    t.box(0, -0.01, 0, 0.32, 0.22, 0.06, '#7a3fa0').box(0, 0.2, 0, 0.32, 0.03, 0.055, '#e4e8ee', {taper: 0.94})
    napis(t, 0, 0.1, 0.031, 'MNIAM', 0.06, '#ffe08a', 0.26)
    return s.add(turned(t, -0.15, 0.25), 0, 0.02, 0)
  },
  kakao: () => {
    const s = nowy(0.35)
    s.cylinder(0, 0, 0, 0.17, 0.27, '#e85a4a', {sides: 12, top: '#5a3220'})
    s.lathe(
      0,
      0.27,
      0,
      [
        [0.17, 0],
        [0.17, 0.02],
        [0.15, 0.02]
      ],
      '#f47a68',
      12
    )
    obwarzanek(s, 0.2, 0.14, 0, 0.07, 0.022, () => '#e85a4a', 10, 5)
    for (const [x, z, a] of [
      [-0.06, 0.05, 0.3],
      [0.06, 0.03, 1],
      [0, -0.07, 0.6],
      [0.0, 0.06, 1.6]
    ] as const)
      s.add(nowy(0.1).bevel(0, 0, 0, 0.07, 0.06, 0.07, '#fff6f4', {r: 0.02}), x, 0.27 + (a > 1.2 ? 0.05 : 0), z, a)
    s.box(-0.03, 0.1, 0.168, 0.05, 0.05, 0.01, '#fff3d8')
      .box(0.03, 0.1, 0.168, 0.05, 0.05, 0.01, '#fff3d8')
      .box(0, 0.07, 0.17, 0.06, 0.05, 0.01, '#fff3d8')
    return s
  },
  croissant: () => {
    const s = nowy(0.25)
    // Segmenty rogala na łuku, najgrubsze pośrodku
    for (let i = 0; i < 7; i++) {
      const t = PI * (0.1 + (i / 6) * 0.8)
      const r = 0.055 + sin((i / 6) * PI) * 0.075
      const k = nowy(0.25)
      k.barrel(0, 0, 0, r, 0.105, i % 2 ? '#d8953f' : '#c07a2c', {sides: 9, cap: '#a8641f'})
      s.add(k, cos(t) * 0.24, r * 0.92, 0.12 - sin(t) * 0.22, t + PI / 2)
    }
    return s
  },
  wata: () => {
    const s = nowy(0.05)
    s.cylinder(0, 0, 0, 0.02, 0.24, '#fbf6ea', {sides: 6, r2: 0.03})
    for (const [x, y, z, r, k] of [
      [0, 0.38, 0, 0.19, '#ffb3d6'],
      [-0.12, 0.32, 0.04, 0.12, '#ffc6e2'],
      [0.13, 0.35, 0.02, 0.12, '#ff9fcb'],
      [0.03, 0.52, 0, 0.13, '#ffd2e8'],
      [-0.07, 0.46, 0.08, 0.1, '#ffb3d6'],
      [0.05, 0.3, 0.1, 0.09, '#ffc6e2']
    ] as const)
      s.ico(x, y, z, r, [k, shade(k, 1.05), shade(k, 0.95)], {detail: 1, jag: 0.07, seed: 3})
    return s
  },
  hotdog: () => {
    const s = nowy(0.2)
    for (const z of [-0.075, 0.075]) s.bevel(0, 0, z, 0.52, 0.13, 0.11, '#d8963f', {r: 0.045, top: '#e8b05c'})
    s.as({gloss: 0.6}, q => {
      q.barrel(0, 0.13, 0, 0.055, 0.56, '#b8452a', {sides: 9})
      q.ico(-0.28, 0.13, 0, 0.055, '#b8452a', {detail: 1}).ico(0.28, 0.13, 0, 0.055, '#b8452a', {detail: 1})
      q.tube(
        Array.from({length: 11}, (_, i): Vec => [-0.24 + i * 0.048, 0.188, i % 2 ? 0.026 : -0.026]),
        0.014,
        '#f7c81f'
      )
    })
    return turned(s, 0, 0.45)
  },
  arbuz: () => {
    const s = nowy(0.4)
    const n = 10
    const p = (i: number, r: number, z: number): Vec => [cos(PI + (i / n) * PI) * r, 0.33 + sin(PI + (i / n) * PI) * r, z]
    for (let i = 0; i < n; i++) {
      for (const [z, m] of [
        [0.07, 1],
        [-0.07, -1]
      ] as const) {
        const w = (a: Vec, b: Vec, c: Vec, d: Vec, k: string): Shape => (m > 0 ? s.quad(a, b, c, d, k) : s.quad(d, c, b, a, k))
        s.tri(
          ...((m > 0 ? [[0, 0.33, z], p(i, 0.25, z), p(i + 1, 0.25, z)] : [[0, 0.33, z], p(i + 1, 0.25, z), p(i, 0.25, z)]) as [
            Vec,
            Vec,
            Vec
          ]),
          '#ee4048'
        )
        w(p(i, 0.25, z), p(i, 0.275, z), p(i + 1, 0.275, z), p(i + 1, 0.25, z), '#e8f4c8')
        w(p(i, 0.275, z), p(i, 0.31, z), p(i + 1, 0.31, z), p(i + 1, 0.275, z), '#3f8a3a')
      }
      s.quad(p(i, 0.31, 0.07), p(i, 0.31, -0.07), p(i + 1, 0.31, -0.07), p(i + 1, 0.31, 0.07), i % 2 ? '#2f7a35' : '#57a84a')
    }
    s.quad([-0.31, 0.33, 0.07], [0.31, 0.33, 0.07], [0.31, 0.33, -0.07], [-0.31, 0.33, -0.07], '#f4585c')
    for (const [x, y] of [
      [-0.13, 0.27],
      [0, 0.25],
      [0.13, 0.27],
      [-0.07, 0.18],
      [0.07, 0.18],
      [0, 0.12]
    ] as const)
      s.box(x, y, 0.074, 0.018, 0.034, 0.008, '#2a1a1c')
    return s
  },
  popcorn: () => {
    const s = nowy(0.1)
    kubek(s, 0.19, 0.32, '#ffffff', '#d8342a')
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4
      const d = 0.17 * Math.sqrt((i + 0.3) / 16)
      s.ico(cos(a) * d, 0.33 + (0.17 - d) * 0.7, sin(a) * d, 0.058, i % 4 ? '#fff3c4' : '#f7d87a', {jag: 0.3, seed: i})
    }
    return s.ico(0.27, 0.04, 0.12, 0.04, '#fff3c4', {jag: 0.3}).ico(-0.24, 0.04, 0.16, 0.035, '#f7d87a', {jag: 0.3, seed: 4})
  },
  ananas: () => {
    const s = nowy(0.2)
    s.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.16, 0.07],
        [0.175, 0.18],
        [0.15, 0.3],
        [0.08, 0.36]
      ],
      ['#c9851f', '#e0a02a', '#ecb53a', '#e0a02a'],
      10
    )
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 8; i++) {
        const a = ((i + (r % 2) * 0.5) / 8) * TAU
        const q = [0.158, 0.176, 0.168, 0.138][r]!
        s.ico(cos(a) * q, 0.07 + r * 0.075, sin(a) * q, 0.022, '#9a6416')
      }
    for (let i = 0; i < 10; i++) listek(s, 0, 0.34 + (i > 5 ? 0.04 : 0), 0, i > 5 ? 0.2 : 0.18, i * 1.1, i % 2 ? '#4f8f3a' : '#6aa84a')
    return s.cylinder(0, 0.34, 0, 0.04, 0.2, '#5f9a3f', {sides: 5, r2: 0})
  },
  frytki: () => {
    const s = nowy(0.15)
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4
      const d = 0.1 * Math.sqrt(i / 15)
      frytka(s, cos(a) * d, 0.16, sin(a) * d * 0.7, 0.24 + (i % 4) * 0.035, a, i % 3 ? '#f7c948' : '#ffdc74')
    }
    s.lathe(
      0,
      0,
      0,
      [
        [0.02, 0],
        [0.17, 0.27],
        [0.16, 0.27]
      ],
      ['#d8342a', '#f4e6d8'],
      10
    )
    s.ico(0.1, 0.4, 0.08, 0.06, '#fff3d8', {squash: 0.6, detail: 1})
    return s
  },
  izotonik: () => {
    const s = nowy(0.5)
    s.lathe(
      0,
      0,
      0,
      [
        [0.11, 0],
        [0.12, 0.03],
        [0.1, 0.14],
        [0.12, 0.26],
        [0.06, 0.35]
      ],
      ['#1f78c8', '#2f92e8', '#3fa6f4', '#5cb8fa'],
      11
    )
    s.cylinder(0, 0.35, 0, 0.065, 0.045, '#f08a1f', {sides: 9}).cylinder(0, 0.395, 0, 0.03, 0.05, '#ffffff', {sides: 7})
    s.lathe(
      0,
      0.09,
      0,
      [
        [0.112, 0],
        [0.103, 0.05],
        [0.115, 0.12]
      ],
      '#ffffff',
      11
    )
    return s.add(
      plaska(
        [
          [-0.03, 0.01],
          [0, 0.01],
          [-0.015, -0.05],
          [0.04, 0.03],
          [0.012, 0.03],
          [0.03, 0.08],
          [-0.01, 0.08]
        ],
        0.012,
        '#f08a1f'
      ),
      0,
      0.145,
      0.112
    )
  },
  gofr: () => {
    const s = nowy(0.15)
    const g = nowy(0.15)
    g.box(0, 0, 0, 0.4, 0.4, 0.05, '#d9a04a')
    for (let i = 0; i <= 4; i++)
      g.box(-0.19 + i * 0.095, 0, 0.032, 0.022, 0.4, 0.024, '#b87a2c').box(0, i * 0.095, 0.032, 0.4, 0.022, 0.024, '#b87a2c', {
        bottom: true
      })
    for (const [x, y, r] of [
      [0, 0.24, 0.13],
      [-0.08, 0.17, 0.09],
      [0.09, 0.18, 0.09],
      [0.02, 0.35, 0.07]
    ] as const)
      g.ico(x, y, 0.07, r, '#fffaf4', {detail: 1, squash: 0.8})
    for (const [x, y] of [
      [-0.06, 0.29],
      [0.09, 0.24],
      [0, 0.16]
    ] as const)
      g.ico(x, y, 0.17, 0.038, '#e0283a', {squash: 1.2})
    s.add(turned(g, -0.42), 0, 0.02, 0.1)
    return s
  },
  papryczka: () => {
    const s = nowy(0.75)
    s.tube(
      [
        [0.02, 0.36, 0],
        [-0.03, 0.25, 0.01],
        [-0.02, 0.13, 0.03],
        [0.09, 0.05, 0.05],
        [0.2, 0.07, 0.05]
      ],
      0.095,
      '#e0201f',
      {sides: 8, r2: 0.01}
    )
    s.ico(0.02, 0.37, 0, 0.09, '#e0201f', {detail: 1, squash: 0.7})
    s.cylinder(0.02, 0.4, 0, 0.075, 0.03, '#4f8f3a', {sides: 6, r2: 0.03})
    s.tube(
      [
        [0.02, 0.42, 0],
        [0.05, 0.52, 0]
      ],
      0.018,
      '#4f8f3a',
      {sides: 5}
    )
    plomien(s, -0.17, 0.0, 0.05, 0.07)
    plomien(s, 0.2, 0.12, -0.06, 0.05)
    oczy(s, -0.02, 0.27, 0.095, 0.03, 0.02)
    return s
  },
  nalesniki: () => {
    const s = talerz(nowy(0.2), 0.32)
    for (let i = 0; i < 6; i++)
      s.lathe(
        cos(i * 2.2) * 0.012,
        0.04 + i * 0.042,
        sin(i * 2.2) * 0.012,
        [
          [0.2, 0],
          [0.215, 0.02],
          [0.2, 0.04],
          [0, 0.04]
        ],
        ['#c98a3c', '#a8662a', '#e0a552'],
        11
      )
    s.as({gloss: 0.9}, q => {
      q.lathe(
        0,
        0.292,
        0,
        [
          [0.16, 0],
          [0.13, 0.014],
          [0, 0.014]
        ],
        '#b8641a',
        10
      )
      for (const [a, h] of [
        [0.4, 0.16],
        [1.9, 0.1],
        [3.3, 0.18],
        [4.9, 0.12]
      ] as const)
        q.box(cos(a) * 0.205, 0.29 - h, sin(a) * 0.205, 0.045, h, 0.045, '#b8641a')
    })
    return s.box(0, 0.306, 0, 0.09, 0.04, 0.09, '#ffe884')
  },
  'kebab-rollo': () => {
    const s = nowy(0.15)
    const r = nowy(0.15)
    r.cylinder(0, 0, 0, 0.1, 0.42, '#ecd0a0', {sides: 10, r2: 0.13, top: '#8a4a2a'})
    for (const [i, a] of [0.2, 1.2, 2.4, 3.4, 4.5, 5.5].entries())
      r.ico(cos(a) * 0.075, 0.43, sin(a) * 0.075, 0.055, ['#8a4a2a', '#6fb045', '#d8342a', '#a85a34', '#7fc04f', '#f4ecd8'][i]!, {
        jag: 0.2,
        seed: i
      })
    r.cylinder(0, -0.005, 0, 0.115, 0.24, '#d8dee4', {sides: 10, r2: 0.13}).cylinder(0, 0.08, 0, 0.127, 0.05, CZERWONY, {sides: 10})
    r.as({gloss: 0.7}, q =>
      q.tube(
        [
          [0.03, 0.46, 0.06],
          [0.1, 0.42, 0.1],
          [0.12, 0.32, 0.1]
        ],
        0.018,
        '#fff6e8'
      )
    )
    return s.add(turned(r, -0.2, 0, -0.18), -0.04, 0.02, 0)
  },
  ser: () => {
    const s = nowy(0.25)
    const klin: [number, number][] = [
      [-0.28, 0.15],
      [0.28, 0.15],
      [0.05, -0.24]
    ]
    s.prism(klin, 0, 0.26, '#f7c832', {top: '#ffdc62'})
    s.prism(
      klin.map(([x, z]) => [x * 1.02, z * 1.02]),
      0.0,
      0.03,
      '#e0a01f'
    )
    for (const [x, y, r] of [
      [-0.17, 0.16, 0.05],
      [0.03, 0.1, 0.042],
      [0.18, 0.17, 0.045],
      [-0.06, 0.2, 0.024],
      [0.1, 0.05, 0.022]
    ] as const)
      s.barrel(x, y, 0.149, r, 0.008, '#c98a12', {along: 'z', sides: 9})
    for (const [x, z, r] of [
      [-0.1, 0.06, 0.04],
      [0.1, 0.02, 0.05],
      [0.03, -0.1, 0.03]
    ] as const)
      s.cylinder(x, 0.258, z, r, 0.006, '#d89a1c', {sides: 9})
    // Mysz z interesem
    const m = nowy()
      .ico(0, 0.05, 0, 0.06, '#9aa0a8', {squash: 0.85, detail: 1})
      .ico(0.055, 0.075, 0, 0.038, '#a8aeb6')
      .ico(0.05, 0.11, 0.025, 0.022, '#e0a8b0')
      .ico(0.05, 0.11, -0.025, 0.022, '#e0a8b0')
      .ico(0.095, 0.07, 0, 0.01, '#2a2a30')
    m.tube(
      [
        [-0.05, 0.03, 0],
        [-0.12, 0.02, 0.02],
        [-0.16, 0.05, 0]
      ],
      0.008,
      '#e0a8b0',
      {sides: 4}
    )
    return s.add(m, -0.18, 0, 0.25, 0.3)
  },
  piwo: () => {
    const s = nowy(0.8)
    s.cylinder(0, 0, 0, 0.16, 0.34, '#eaa01f', {sides: 10, r2: 0.165})
    for (let i = 0; i < 5; i++) s.box(cos(i * 1.257 + 0.63) * 0.158, 0.03, sin(i * 1.257 + 0.63) * 0.158, 0.035, 0.28, 0.035, '#ffc84a')
    obwarzanek(s, 0.22, 0.18, 0, 0.09, 0.024, () => '#e8f2f6', 11, 5)
    s.look({gloss: 0})
    for (const [x, z, r] of [
      [0, 0, 0.13],
      [-0.09, 0.05, 0.08],
      [0.09, 0.04, 0.085],
      [0.02, -0.09, 0.08],
      [-0.04, 0.12, 0.06]
    ] as const)
      s.ico(x, 0.37, z, r, '#fffaf0', {detail: 1, squash: 0.65})
    return s.box(-0.09, 0.23, 0.15, 0.05, 0.13, 0.03, '#fffaf0', {taper: 1.3})
  },
  miod: () => {
    const s = nowy(0.75)
    s.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.17, 0.05],
        [0.17, 0.24],
        [0.13, 0.3]
      ],
      ['#d8871a', '#f0a52a', '#f7bc4a'],
      11
    )
    s.look({gloss: 0.1}).cylinder(0, 0.3, 0, 0.15, 0.05, '#fbf3df', {sides: 11, top: '#e8b040'})
    s.lathe(
      0,
      0.08,
      0,
      [
        [0.174, 0],
        [0.174, 0.13]
      ],
      KREM,
      11
    )
    napis(s, 0, 0.145, 0.172, 'MIÓD', 0.07, '#a8641a', 0.2)
    // Pszczoła pilnuje zakrętki
    const p = nowy()
      .ico(0, 0, 0, 0.055, '#f7c82a', {squash: 0.85, detail: 1})
      .ico(0.05, 0.01, 0, 0.035, '#33262a')
      .box(-0.015, -0.046, 0, 0.02, 0.092, 0.1, '#33262a', {bottom: true})
    for (const z of [-1, 1]) p.add(turned(nowy(0.6).ico(0, 0, 0, 0.05, '#e4f4fa', {squash: 0.3}), z * 0.5), -0.01, 0.06, z * 0.035)
    return s.add(p, 0.03, 0.41, 0, -0.5)
  },
  // --- Kuchnie świata ---
  samosa: () => {
    const s = talerz(nowy(0.2), 0.3, '#c9d8b0')
    for (const [x, z, a] of [
      [-0.12, 0.05, 0.2],
      [0.12, 0.06, 1.1],
      [0, -0.1, 2.2]
    ] as const) {
      const t = nowy(0.2)
      t.lathe(
        0,
        0,
        0,
        [
          [0.14, 0],
          [0.13, 0.03],
          [0.05, 0.15],
          [0, 0.2]
        ],
        ['#b8742c', '#d89a48', '#e8b268'],
        3
      )
      for (let i = 0; i < 5; i++) t.box(0.065, 0.005, -0.09 + i * 0.045, 0.03, 0.03, 0.03, '#a8641f')
      s.add(t, x, 0.04, z, a)
    }
    s.cylinder(0, 0.04, 0.2, 0.06, 0.04, '#fbf6ea', {sides: 9, top: '#7fae3a'})
    return s
  },
  onigiri: () => {
    const s = nowy(0.1)
    const kolo = (k: number): [number, number][] =>
      [
        [-0.2, 0.02],
        [-0.16, 0],
        [0.16, 0],
        [0.2, 0.02],
        [0.21, 0.07],
        [0.06, 0.34],
        [0, 0.37],
        [-0.06, 0.34],
        [-0.21, 0.07]
      ].map(([x, y]) => [x! * k, y! * k] as [number, number])
    s.add(plaska(kolo(1), 0.15, ryz, '#eceae0'), 0, 0, 0)
    s.box(0, 0, 0, 0.17, 0.15, 0.162, '#1f3a2e')
    oczy(s, 0, 0.21, 0.078, 0.045, 0.02)
    return s
      .box(0, 0.165, 0.078, 0.03, 0.012, 0.008, '#c9574b')
      .ico(-0.085, 0.18, 0.074, 0.018, '#f4a8b0', {squash: 0.7})
      .ico(0.085, 0.18, 0.074, 0.018, '#f4a8b0', {squash: 0.7})
  },
  sledz: () => {
    const s = talerz(nowy(0.25), 0.33, '#dfe8ee')
    // Kołdra z buraków i śmietany, spod której wystaje głowa i ogon
    const f = nowy(0.7)
    f.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.06, 0.05],
        [0.085, 0.18],
        [0.03, 0.4]
      ],
      ['#7a94a8', '#8fb0c4', '#a8c8d8'],
      8
    )
    f.box(0, 0.38, 0, 0.16, 0.1, 0.02, '#7a94a8', {taper: 1.5, taperZ: 1})
    s.add(turned(f, 0, 0, -PI / 2), -0.27, 0.11, 0)
    oczy(s, -0.23, 0.14, 0.05, 0, 0.018)
    s.bevel(0.04, 0.05, 0, 0.32, 0.13, 0.27, '#c0305a', {r: 0.05, top: '#d8486e'}).bevel(0.04, 0.16, 0, 0.3, 0.05, 0.25, '#fff6ee', {
      r: 0.024
    })
    s.bevel(-0.17, 0.05, 0, 0.1, 0.08, 0.24, '#fff6ee', {r: 0.03})
    for (const [x, z] of [
      [0, 0.05],
      [0.1, -0.05],
      [0.14, 0.07]
    ] as const)
      s.ico(x, 0.215, z, 0.03, '#f5c22a', {squash: 0.6})
    return s
  },
  hummus: () => {
    const s = nowy(0.2)
    const y = miska(s, 0.27, 0.13, '#3f78a8', '#e8cf9a')
    for (const [r, k] of [
      [0.18, '#dfc288'],
      [0.12, '#f0dcb0'],
      [0.06, '#dfc288']
    ] as const)
      s.lathe(
        0,
        y,
        0,
        [
          [r, 0],
          [r - 0.02, 0.02],
          [r - 0.04, 0.004]
        ],
        k,
        12
      )
    s.as({gloss: 0.9}, q => q.cylinder(0.02, y + 0.004, 0.01, 0.05, 0.012, '#d8a01f', {sides: 9}))
    posypka(s, 6, 0.17, () => y + 0.018, ['#c8342a', ZIELEN], 0.022)
    for (const [x, z, a] of [
      [0.2, -0.12, 0.4],
      [0.12, -0.2, 0.9]
    ] as const)
      s.add(
        turned(
          nowy().prism(
            [
              [-0.09, 0.06],
              [0.09, 0.06],
              [0, -0.1]
            ],
            0,
            0.02,
            '#c98f48',
            {top: '#e8c07c', bottom: true}
          ),
          0.9,
          a
        ),
        x,
        y + 0.06,
        z
      )
    return s
  },
  sajgonki: () => {
    const s = talerz(nowy(0.3), 0.31, '#3f4a5a')
    for (const [x, y, z] of [
      [-0.1, 0.09, 0.02],
      [0.02, 0.09, 0.02],
      [0.14, 0.09, 0.02],
      [-0.04, 0.18, 0.02],
      [0.08, 0.18, 0.02]
    ] as const)
      s.barrel(x, y, z, 0.056, 0.3, y > 0.1 ? '#e0a04a' : '#cf8f3c', {along: 'z', sides: 8, cap: '#8a5a2a'})
    s.cylinder(-0.23, 0.04, 0.12, 0.06, 0.04, '#fbf6ea', {sides: 9, top: '#c8281f'})
    return listek(s, 0.22, 0.06, 0.12, 0.13, 0.6)
  },
  currywurst: () => {
    const s = nowy(0.15)
    s.box(0, 0, 0, 0.5, 0.09, 0.28, '#f7f3ea', {taper: 1.12, top: '#e4dccb'})
    for (let i = 0; i < 7; i++)
      s.add(
        turned(nowy(0.4).cylinder(0, 0, 0, 0.065, 0.055, '#a8482a', {sides: 9, top: '#d8926a'}), 0.35, 0, 0.3),
        -0.17 + (i % 4) * 0.11,
        0.08 + (i > 3 ? 0.03 : 0),
        i > 3 ? -0.06 : 0.05
      )
    s.as({gloss: 0.8}, q => {
      for (const [x, z, r] of [
        [-0.1, 0, 0.09],
        [0.05, 0.02, 0.1],
        [0.15, -0.03, 0.06]
      ] as const)
        q.ico(x, 0.15, z, r, '#c8281f', {squash: 0.35, detail: 1})
    })
    posypka(s, 10, 0.17, () => 0.183, ['#e0a01f'], 0.02)
    return stick(s, [0.1, 0.14, 0.0], [0.24, 0.36, 0.05], 0.012, '#f0c890')
  },
  mochi: () => {
    const s = talerz(nowy(0.2), 0.3, '#4a5a52')
    for (const [x, y, z, k] of [
      [-0.12, 0.12, 0.06, '#f7b8cc'],
      [0.13, 0.12, 0.05, '#c6dfa0'],
      [0, 0.12, -0.1, '#fbf6ea'],
      [0, 0.27, 0, '#f7b8cc']
    ] as const)
      kula(s, x, y, z, 0.11, k, 0.8)
    oczy(s, 0, 0.28, 0.105, 0.035, 0.016)
    return s.box(0, 0.255, 0.108, 0.02, 0.01, 0.008, '#c9574b')
  },
  churros: () => {
    const s = nowy(0.15)
    kubek(s, 0.13, 0.24, '#fbf3df', '#c9574b')
    for (const [x, z, a, h] of [
      [-0.05, 0, 0.25, 0.42],
      [0.05, 0.02, -0.2, 0.46],
      [0, -0.05, 0.05, 0.5],
      [0.02, 0.06, -0.02, 0.4]
    ] as const)
      s.add(
        turned(
          nowy()
            .cylinder(0, 0, 0, 0.035, h, '#c07a30', {sides: 5, top: '#dca054'})
            .cylinder(0, h * 0.7, 0, 0.039, h * 0.31, '#5a3220', {sides: 5}),
          0,
          0,
          a
        ),
        x,
        0.06,
        z
      )
    s.cylinder(0.24, 0, 0.1, 0.07, 0.07, '#fbf6ea', {sides: 9, top: '#4a2818'})
    return s
  },
  falafel: () => {
    const s = nowy(0.12)
    // Pita jak kieszeń, z kulkami i sałatą
    s.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.24, 0.12],
        [0.26, 0.2]
      ],
      ['#d8a862', '#ecc88a'],
      12
    )
    for (let i = 0; i < 6; i++) listek(s, cos(i * 1.05) * 0.14, 0.17, sin(i * 1.05) * 0.14, 0.17, i * 1.05, i % 2 ? '#7fc04f' : '#5f9a3f')
    for (const [x, z] of [
      [-0.1, 0.07],
      [0.1, 0.08],
      [0, -0.09],
      [0.01, 0.04]
    ] as const)
      s.ico(x, x === 0.01 ? 0.3 : 0.22, z, 0.085, ['#8a5a28', '#9a6832', '#7a4c20'], {detail: 1, jag: 0.08, seed: 2})
    s.ico(-0.02, 0.25, 0.15, 0.04, '#d8342a').ico(0.12, 0.27, -0.04, 0.04, '#d8342a')
    return s.as({gloss: 0.7}, q => q.ico(0.01, 0.37, 0.04, 0.05, '#fff6e8', {squash: 0.5, detail: 1}))
  },
  langosz: () => {
    const s = nowy(0.2)
    s.lathe(
      0,
      0,
      0,
      [
        [0.27, 0],
        [0.31, 0.04],
        [0.28, 0.08],
        [0.2, 0.06],
        [0, 0.06]
      ],
      ['#b8742c', '#d8953f', '#e8b05c', '#f2d8a0'],
      12
    )
    s.lathe(
      0,
      0.062,
      0,
      [
        [0.22, 0],
        [0.19, 0.02],
        [0, 0.02]
      ],
      '#fffaf0',
      10
    )
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4
      const d = 0.19 * Math.sqrt((i + 0.4) / 18)
      s.add(nowy().box(0, 0, 0, 0.09, 0.014, 0.018, i % 2 ? '#f7c832' : '#ffdc62'), cos(a) * d, 0.085 + (i % 3) * 0.01, sin(a) * d, i)
    }
    return s
  },
  yerba: () => {
    const s = nowy(0.25)
    s.lathe(
      0,
      0,
      0,
      [
        [0.08, 0],
        [0.17, 0.07],
        [0.19, 0.16],
        [0.14, 0.27],
        [0.15, 0.31],
        [0.12, 0.31],
        [0, 0.28]
      ],
      ['#6b3f22', '#8a5430', '#7a4828', STAL, STAL, '#7f9a3a'],
      11
    )
    for (let i = 0; i < 6; i++) s.box(cos(i * 1.05) * 0.18, 0.12, sin(i * 1.05) * 0.18, 0.04, 0.04, 0.04, '#e8c070')
    s.as({gloss: 0.9}, q => {
      q.tube(
        [
          [-0.02, 0.26, 0],
          [0.08, 0.46, 0],
          [0.17, 0.54, 0]
        ],
        0.014,
        STAL
      )
      q.ico(0.18, 0.545, 0, 0.022, ZLOTO)
    })
    return posypka(s, 7, 0.09, () => 0.285, ['#5f7a2a', '#a8b85a'], 0.026)
  },
  chinczyk: () => {
    const s = nowy(0.15)
    // Pudełko z klapkami i makaronem
    s.box(0, 0, 0, 0.25, 0.27, 0.21, '#fbf6ee', {taper: 1.3})
    for (const m of [-1, 1])
      s.add(turned(nowy().box(0, 0, 0, 0.3, 0.08, 0.01, '#fbf6ee', {taper: 0.8, taperZ: 1}), m * 0.7), 0, 0.27, m * 0.135)
    s.add(
      plaska(
        [
          [-0.05, -0.05],
          [0.05, -0.05],
          [0.06, 0],
          [0.09, 0.01],
          [0, 0.07],
          [-0.09, 0.01],
          [-0.06, 0]
        ],
        0.012,
        '#d8342a'
      ),
      0,
      0.15,
      0.125
    )
    for (let i = 0; i < 9; i++)
      s.tube(
        Array.from({length: 4}, (_, k): Vec => [-0.11 + k * 0.07 + (i % 3) * 0.01, 0.28 + sin(k * 2 + i) * 0.035, -0.09 + i * 0.023]),
        0.013,
        i % 2 ? '#f0c868' : '#e0b04a',
        {sides: 4}
      )
    s.ico(0.06, 0.32, 0.03, 0.035, '#e88a5a').ico(-0.06, 0.32, -0.02, 0.03, ZIELEN)
    stick(s, [0.02, 0.26, 0], [0.16, 0.58, 0.03], 0.012, '#b8452f')
    return stick(s, [0.05, 0.26, 0], [0.22, 0.56, -0.02], 0.012, '#b8452f')
  },
  baklawa: () => {
    const s = talerz(nowy(0.25), 0.3, '#e4b85a')
    for (const [x, z, y] of [
      [-0.11, 0.05, 0.04],
      [0.11, 0.05, 0.04],
      [0, -0.11, 0.04],
      [0, 0.02, 0.15]
    ] as const) {
      const romb: [number, number][] = [
        [-0.11, 0],
        [0, 0.075],
        [0.11, 0],
        [0, -0.075]
      ]
      const b = nowy(0.35)
      for (let i = 0; i < 5; i++)
        b.prism(
          romb.map(([a, c]) => [a * (i % 2 ? 0.95 : 1), c * (i % 2 ? 0.95 : 1)]),
          i * 0.022,
          0.022,
          i % 2 ? '#8a5a26' : '#e0a54a',
          {top: '#f0be62'}
        )
      b.box(0, 0.108, 0, 0.05, 0.015, 0.04, '#7fae3a')
      s.add(b, x, y, z)
    }
    return s
  },
  bubbletea: () => {
    const s = nowy(0.3)
    s.as({gloss: 0.8}, q => {
      q.cylinder(0, 0, 0, 0.11, 0.33, '#d9a878', {sides: 11, r2: 0.15}).cylinder(0, 0, 0, 0.112, 0.09, '#b87f50', {sides: 11, r2: 0.122})
      q.lathe(
        0,
        0.33,
        0,
        [
          [0.155, 0],
          [0.155, 0.02],
          [0.12, 0.09],
          [0.03, 0.12]
        ],
        ['#ffffff', '#e8f4f8', '#f4fbfd'],
        11
      )
    })
    for (let i = 0; i < 12; i++) s.ico(cos(i * 1.05) * 0.112, 0.035 + (i > 5 ? 0.05 : 0), sin(i * 1.05) * 0.112, 0.024, '#2a1a1c')
    s.tube(
      [
        [0, 0.4, 0],
        [0.03, 0.6, 0]
      ],
      0.024,
      '#ef5f9a',
      {sides: 7}
    )
    oczy(s, 0, 0.21, 0.135, 0.04, 0.018)
    return s.box(0, 0.18, 0.135, 0.025, 0.012, 0.01, '#8a4a30')
  },
  taco: () => {
    const s = nowy(0.15)
    const n = 8
    for (const m of [-1, 1])
      for (let i = 0; i < n; i++) {
        const p = (k: number, r: number): Vec => [
          cos((k / n) * PI) * 0.27,
          sin((k / n) * PI) * 0.27 * r + 0.02,
          m * (0.02 + sin((k / n) * PI) * 0.1 * r)
        ]
        const [a, b, c, d] = [p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)]
        const k = i % 2 ? '#f0be4a' : '#e4ab38'
        if (i === 0) s.tri(a, b, c, k).tri(c, b, a, shade(k, 0.85))
        else if (i === n - 1) s.tri(a, b, d, k).tri(d, b, a, shade(k, 0.85))
        else s.quad(a, b, c, d, k).quad(d, c, b, a, shade(k, 0.85))
      }
    for (let i = 0; i < 11; i++) {
      const t = PI * (0.1 + (i / 10) * 0.8)
      s.ico(
        cos(t) * 0.2,
        0.04 + sin(t) * 0.23,
        (i % 2 ? 1 : -1) * 0.02,
        0.055,
        ['#6fb045', '#d8342a', '#8a4a2a', '#7fc04f', '#f7d84a'][i % 5]!,
        {jag: 0.2, seed: i}
      )
    }
    return turned(s, 0, 0.35)
  },
  nachos: () => {
    const s = talerz(nowy(0.15), 0.33, '#c9683f')
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4
      const d = 0.24 * Math.sqrt((i + 0.4) / 13)
      const t = nowy().prism(
        [
          [-0.075, 0.05],
          [0.075, 0.05],
          [0, -0.08]
        ],
        0,
        0.014,
        '#e8a52a',
        {top: '#f7c04a', bottom: true}
      )
      s.add(turned(t, 0.3 + (i % 3) * 0.25, i * 1.3), cos(a) * d, 0.07 + (0.24 - d) * 0.35, sin(a) * d)
    }
    s.cylinder(0, 0.1, 0.03, 0.1, 0.09, '#5a4a3a', {sides: 10, r2: 0.12, top: '#7fae3a'})
    kula(s, 0, 0.19, 0.03, 0.08, '#8fbe4a', 0.5)
    return s.ico(0.03, 0.235, 0.05, 0.02, '#d8342a').ico(-0.04, 0.23, 0.02, 0.018, '#fff6e8')
  },
  pulpety: () => {
    const s = talerz(nowy(0.25), 0.33)
    for (const [x, y, z] of [
      [-0.12, 0.1, 0.06],
      [0, 0.1, 0.12],
      [0.12, 0.1, 0.05],
      [-0.05, 0.1, -0.07],
      [0.08, 0.1, -0.08],
      [0, 0.2, 0.02]
    ] as const)
      s.ico(x, y, z, 0.072, ['#7a4526', '#8a5230', '#6b3a1e'], {detail: 1})
    s.ico(-0.2, 0.09, -0.05, 0.05, '#c01f36').ico(-0.22, 0.08, 0.02, 0.04, '#c01f36')
    // Chorągiewka i kluczyk imbusowy
    stick(s, [0, 0.24, 0.02], [0, 0.46, 0.02], 0.008, '#e0b070')
    s.box(0.065, 0.36, 0.02, 0.13, 0.09, 0.008, '#2f6fb0', {bottom: true})
      .box(0.065, 0.395, 0.02, 0.134, 0.02, 0.012, '#f7d02a', {bottom: true})
      .box(0.04, 0.358, 0.02, 0.02, 0.094, 0.012, '#f7d02a', {bottom: true})
    return s.as({gloss: 0.8}, q =>
      q.tube(
        [
          [0.18, 0.07, 0.2],
          [0.26, 0.07, 0.12],
          [0.24, 0.07, 0.08]
        ],
        0.012,
        '#5a626f',
        {sides: 6}
      )
    )
  },
  szakszuka: () => {
    const s = nowy(0.35)
    s.lathe(
      0,
      0,
      0,
      [
        [0.25, 0],
        [0.3, 0.08],
        [0.28, 0.08],
        [0.26, 0.05],
        [0, 0.05]
      ],
      ['#33363f', '#4a4f5a', '#33363f', '#c8381f'],
      13
    )
    s.box(0.38, 0.06, 0, 0.18, 0.03, 0.06, '#33363f', {bottom: true})
    for (const [x, z] of [
      [-0.11, 0.06],
      [0.1, 0.08],
      [0, -0.11]
    ] as const)
      s.ico(x, 0.055, z, 0.085, '#fffdf6', {squash: 0.25, detail: 1, jag: 0.08, seed: 3}).ico(x, 0.08, z, 0.04, '#f7a81f', {
        squash: 0.7,
        detail: 1
      })
    posypka(s, 9, 0.22, () => 0.056, [ZIELEN, '#7a1f14'], 0.026)
    return s
  },
  matcha: () => {
    const s = nowy(0.3)
    const y = miska(s, 0.22, 0.2, '#5a6a72', '#9cc24a')
    s.lathe(
      0,
      y,
      0,
      [
        [0.14, 0],
        [0.12, 0.012],
        [0, 0.012]
      ],
      '#b8d870',
      10
    )
    // Miotełka z bambusa
    const m = nowy(0.1).cylinder(0, 0.14, 0, 0.035, 0.12, '#e0c080', {sides: 8})
    m.cylinder(0, 0, 0, 0.065, 0.14, '#ecd49a', {sides: 9, r2: 0.036})
    s.add(turned(m, 0, 0, -0.55), 0.2, 0.05, 0.08)
    return listek(s, -0.02, y + 0.012, 0.02, 0.1, 2.4, '#4f8f3a')
  },
  fishchips: () => {
    const s = nowy(0.15)
    s.lathe(
      0,
      0,
      0,
      [
        [0.08, 0],
        [0.27, 0.13],
        [0.3, 0.12]
      ],
      ['#dcd8cc', '#f0ece0'],
      9
    )
    for (let i = 0; i < 10; i++)
      frytka(s, -0.12 + (i % 5) * 0.06, 0.08, -0.08 + (i > 4 ? 0.06 : 0), 0.24, i * 2, i % 2 ? '#f7c948' : '#ffdc74')
    const r = nowy(0.2)
    r.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.07, 0.05],
        [0.1, 0.18],
        [0.05, 0.32]
      ],
      ['#b8742c', '#d8953f', '#c98534'],
      7
    )
    r.box(0, 0.3, 0, 0.17, 0.1, 0.03, '#c98534', {taper: 1.4, taperZ: 1})
    s.add(turned(r, 0.35, 0, -0.9), -0.14, 0.13, 0.1)
    return s.add(turned(nowy(0.4).ico(0, 0, 0, 0.06, '#f4d02a', {squash: 0.7}), 0.3), 0.18, 0.17, 0.1)
  },
  tiramisu: () => {
    const s = talerz(nowy(0.15), 0.3)
    for (const [y, h, k] of [
      [0.035, 0.05, '#a8743c'],
      [0.085, 0.045, '#fff3d8'],
      [0.13, 0.05, '#a8743c'],
      [0.18, 0.05, '#fff3d8'],
      [0.23, 0.02, '#4a2a1a']
    ] as const)
      s.box(0, y, 0, 0.32, h, 0.21, k)
    for (const x of [-0.08, 0.08]) s.ico(x, 0.26, 0, 0.026, '#3a2016', {squash: 0.7})
    return listek(s, 0, 0.25, 0, 0.11, 1.2, '#5fa84a')
  },
  dimsum: () => {
    const s = nowy(0.1)
    s.cylinder(0, 0, 0, 0.29, 0.13, '#d8a85c', {sides: 14})
      .cylinder(0, 0.03, 0, 0.296, 0.025, '#a8743a', {sides: 14})
      .cylinder(0, 0.125, 0, 0.3, 0.03, '#c08a44', {sides: 14, top: '#e8c888'})
    for (const [x, z] of [
      [-0.11, 0.07],
      [0.11, 0.07],
      [0, -0.12],
      [0, 0.0]
    ] as const) {
      const y = x === 0 && z === 0 ? 0.24 : 0.155
      s.lathe(
        x,
        y,
        z,
        [
          [0.06, 0],
          [0.09, 0.04],
          [0.06, 0.09],
          [0.02, 0.11],
          [0.035, 0.13]
        ],
        ['#f0e4cc', '#fbf3e0', '#f4e8d0', '#fbf3e0'],
        8
      )
    }
    for (const m of [0, 1]) stick(s, [0.18, 0.2, 0.2 - m * 0.03], [0.4, 0.42, 0.05 - m * 0.04], 0.011, '#8a3a2a')
    return s
  },
  koktajl: () => {
    const s = nowy(0.3)
    s.as({gloss: 0.95}, q => {
      q.cylinder(0, 0, 0, 0.1, 0.015, '#e8f2f6', {sides: 11}).cylinder(0, 0.01, 0, 0.012, 0.12, '#e8f2f6', {sides: 6})
      q.lathe(
        0,
        0.12,
        0,
        [
          [0.02, 0],
          [0.14, 0.07],
          [0.12, 0.18],
          [0.16, 0.29]
        ],
        ['#f0508a', '#f78a4a', '#ffc24a'],
        12
      )
      q.cylinder(0, 0.4, 0, 0.158, 0.008, '#ffe08a', {sides: 12})
    })
    s.add(turned(nowy(0.4).cylinder(0, 0, 0, 0.07, 0.022, '#f08a1c', {sides: 10, top: '#ffb95c'}), 0, 0, 1.3), 0.17, 0.41, 0.02)
    palemka(s, -0.06, 0.38, 0.03, 0.12, '#4fb0d0', '#fff3c4')
    return slomka(s, 0.03, 0.36, -0.04, 0.24, '#6fc04a')
  },
  szaszlyk: () => {
    const s = nowy(0.3)
    for (const [z, y] of [
      [-0.09, 0.09],
      [0.09, 0.09]
    ] as const) {
      const k = nowy(0.35)
      k.barrel(0, 0, 0, 0.011, 0.76, '#d8b070', {sides: 5})
      for (let i = 0; i < 6; i++) {
        const c = ['#8a4326', '#e0382a', '#9a5030', '#6fb045', '#8a4326', '#f0c02a'][i]!
        if (i % 2) k.cylinder(-0.24 + i * 0.096, -0.07, 0, 0.065, 0.14, c, {sides: 4})
        else k.bevel(-0.24 + i * 0.096, -0.07, 0, 0.085, 0.14, 0.13, c, {r: 0.028, bottom: true})
      }
      s.add(k, 0, y, z, z * 1.5)
    }
    return s.cylinder(0.26, 0, 0.24, 0.07, 0.05, '#fbf6ea', {sides: 9, top: '#c8281f'})
  },
  gulasz: () => {
    const s = nowy(0.3)
    // Kociołek na trójnogu nad ogniem
    for (const a of [0.5, 2.6, 4.7]) stick(s, [cos(a) * 0.3, 0, sin(a) * 0.3], [0, 0.62, 0], 0.014, '#7a5a34')
    s.box(0, 0.42, 0, 0.012, 0.18, 0.012, GRAFIT)
    s.lathe(
      0,
      0.13,
      0,
      [
        [0.06, 0],
        [0.17, 0.07],
        [0.18, 0.17],
        [0.15, 0.22],
        [0.16, 0.24],
        [0.13, 0.2],
        [0, 0.2]
      ],
      ['#23262e', '#33363f', '#2c2f38', '#4a4f5a', '#23262e', '#a8341c'],
      11
    )
    for (const [i, a] of [0.3, 1.5, 2.8, 4, 5.2].entries()) s.ico(cos(a) * 0.08, 0.34, sin(a) * 0.08, 0.04, i % 2 ? '#7a3a20' : '#e0701f')
    obwarzanek(s, 0, 0.36, 0, 0.15, 0.01, () => GRAFIT, 8, 4, PI)
    plomien(s, 0, 0.0, 0, 0.09)
    return s.look({season: 'czysty'})
  },
  makaroniki: () => {
    const s = nowy(0.25)
    const KOL = ['#f2a0b8', '#a8d08a', '#f7d87a', '#b8a0dc', '#8accd8', '#c98a5a']
    const jeden = (k: string): Shape =>
      nowy(0.3)
        .lathe(
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.1, 0.035],
            [0.105, 0.05]
          ],
          [shade(k, 0.9), k],
          11
        )
        .cylinder(0, 0.05, 0, 0.09, 0.025, '#fff6e8', {sides: 11})
        .lathe(
          0,
          0.075,
          0,
          [
            [0.105, 0],
            [0.1, 0.02],
            [0.05, 0.055],
            [0, 0.06]
          ],
          [k, shade(k, 1.05), shade(k, 1.1)],
          11
        )
    for (const [i, [x, y, z]] of (
      [
        [-0.13, 0, 0.06],
        [0.12, 0, 0.08],
        [0, 0, -0.12],
        [-0.03, 0.135, 0.0],
        [0.1, 0.135, -0.02]
      ] as const
    ).entries())
      s.add(jeden(KOL[i]!), x, y, z)
    return s.add(turned(jeden(KOL[5]!), 0, 0, 1.2), -0.2, 0.12, 0.15)
  },
  burrito: () => {
    const s = nowy(0.12)
    const b = nowy(0.12)
    b.barrel(0, 0, 0, 0.13, 0.56, '#ecd2a0', {sides: 10, cap: '#c9a468'})
    for (const [x, y, z] of [
      [-0.12, 0.12, 0.03],
      [0.04, 0.12, -0.03],
      [0.16, 0.115, 0.05],
      [-0.02, 0.08, 0.1]
    ] as const)
      b.ico(x, y, z, 0.03, '#b8803c', {squash: 0.5})
    b.barrel(-0.13, 0, 0, 0.138, 0.32, '#cfd6dd', {sides: 10}).barrel(0.01, 0, 0, 0.139, 0.04, '#e0702a', {sides: 10})
    for (let i = 0; i < 7; i++)
      b.ico(0.285, sin(i * 0.9) * 0.07, cos(i * 0.9) * 0.07, 0.042, ['#5a2a1c', '#6fb045', '#fbf6ea', '#d8342a'][i % 4]!, {
        jag: 0.2,
        seed: i
      })
    return s.add(turned(b, 0, 0.5, 0.12), 0, 0.17, 0)
  },
  spaghetti: () => {
    const s = talerz(nowy(0.25), 0.33)
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4
      const r = 0.07 + (i % 4) * 0.037
      s.tube(
        Array.from({length: 5}, (_, k): Vec => [
          cos(a + k * 1.1) * r,
          0.06 + (0.2 - r) * 0.8 + sin(k * 2 + i) * 0.015,
          sin(a + k * 1.1) * r
        ]),
        0.018,
        i % 2 ? '#f4d88a' : '#ecc868',
        {sides: 4}
      )
    }
    s.as({gloss: 0.6}, q => q.ico(0, 0.21, 0, 0.12, '#c8341f', {squash: 0.45, detail: 1, jag: 0.08}))
    for (const [x, z] of [
      [-0.05, 0.03],
      [0.06, 0.01],
      [0, -0.05]
    ] as const)
      s.ico(x, 0.27, z, 0.05, '#7a3a20', {detail: 1})
    listek(s, 0, 0.31, 0, 0.12, 0.4, '#4f9a3a')
    return listek(s, 0, 0.31, 0, 0.12, 2.6, '#4f9a3a')
  },
  wino: () => {
    const s = nowy(0.3)
    butelka(s, '#3a1a2c', '#f4ead0', '#8a1f34', {r: 0.1, h: 0.58, szyjka: 0.36})
    s.add(
      plaska(
        [
          [-0.05, -0.03],
          [0.05, -0.03],
          [0.05, 0.02],
          [0, 0.05],
          [-0.05, 0.02]
        ],
        0.01,
        '#8a1f34'
      ),
      0,
      0.17,
      0.104
    )
    return s.as({gloss: 0.95}, q => {
      q.cylinder(0.24, 0, 0.08, 0.07, 0.012, '#e8f2f6', {sides: 11}).cylinder(0.24, 0.01, 0.08, 0.009, 0.14, '#e8f2f6', {sides: 6})
      q.lathe(
        0.24,
        0.14,
        0.08,
        [
          [0.015, 0],
          [0.075, 0.05],
          [0.08, 0.1],
          [0, 0.1]
        ],
        ['#6a1428', '#8a1f34', '#a8304a'],
        11
      )
      q.lathe(
        0.24,
        0.24,
        0.08,
        [
          [0.08, 0],
          [0.065, 0.07],
          [0.058, 0.07]
        ],
        '#eaf4f8',
        11
      )
    })
  },
  curry: () => {
    const s = nowy(0.4)
    const y = miska(s, 0.3, 0.17, '#a8552f', '#e09a1f')
    // Pół miski ryżu, pół sosu
    kula(s, -0.1, y, -0.02, 0.15, ryz, 0.6)
    for (const [x, z] of [
      [0.12, 0.08],
      [0.16, -0.05],
      [0.05, 0.16],
      [0.08, -0.14]
    ] as const)
      s.bevel(x, y - 0.01, z, 0.09, 0.05, 0.08, '#d87a1c', {r: 0.02, top: '#f0a23a'})
    s.add(turned(nowy(0.7).cylinder(0, 0, 0, 0.022, 0.13, '#e0201f', {sides: 6, r2: 0.004}), 0, 0, 1.2), 0.18, y + 0.06, 0.02)
    listek(s, -0.1, y + 0.09, 0, 0.12, 0.8, '#4f9a3a')
    return posypka(s, 6, 0.1, d => y + 0.09 - d * 0.4, ['#7fae3a'], 0.02, -0.1, -0.02)
  },
  padthai: () => {
    const s = talerz(nowy(0.25), 0.33, '#2f4a56')
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      const r = 0.06 + (i % 4) * 0.04
      s.tube(
        Array.from({length: 5}, (_, k): Vec => [cos(a + k) * r, 0.06 + (0.2 - r) * 0.55, sin(a + k) * r]),
        0.02,
        i % 2 ? '#d8984a' : '#c98238',
        {sides: 4}
      )
    }
    // Krewetki, limonka i orzeszki
    for (const [x, z, a] of [
      [-0.08, 0.05, 0.4],
      [0.09, 0, 2],
      [0, -0.1, 3.8]
    ] as const) {
      const k = nowy(0.5).tube(
        Array.from({length: 6}, (_, i): Vec => [cos((i / 5) * 4) * 0.055, 0, sin((i / 5) * 4) * 0.055]),
        0.03,
        '#f7946a',
        {sides: 6, r2: 0.012}
      )
      s.add(k, x, 0.17, z, a)
    }
    s.add(turned(nowy(0.5).cylinder(0, 0, 0, 0.075, 0.03, '#5f9a2f', {sides: 9, top: '#c8e07a'}), 0.5), 0.2, 0.08, 0.16)
    return posypka(s, 10, 0.17, d => 0.17 - d * 0.35, ['#e8c890', ZIELEN], 0.024)
  },
  ramen: () => {
    const s = nowy(0.4)
    const y = miska(s, 0.32, 0.22, '#c8302a', '#c98a3a')
    for (let i = 0; i < 7; i++)
      s.tube(
        Array.from({length: 5}, (_, k): Vec => [-0.2 + k * 0.07, y + 0.012 + sin(k * 2 + i) * 0.008, 0.0 + i * 0.024]),
        0.012,
        '#f7e0a0',
        {sides: 4}
      )
    for (const x of [-0.1, 0.0])
      s.ico(x, y + 0.02, -0.12, 0.062, '#fffdf6', {squash: 0.5, detail: 1}).ico(x, y + 0.045, -0.12, 0.034, '#f59a1f', {
        squash: 0.5,
        detail: 1
      })
    s.cylinder(0.14, y, -0.04, 0.09, 0.025, '#d8a888', {sides: 10, top: '#ecc8b0'}).cylinder(
      0.14,
      y + 0.024,
      -0.04,
      0.05,
      0.006,
      '#c0785a',
      {sides: 9}
    )
    // Narutomaki z różowym ślimakiem i glony na baczność
    s.cylinder(0.02, y + 0.01, 0.05, 0.055, 0.02, '#ffffff', {sides: 10}).cylinder(0.02, y + 0.03, 0.05, 0.028, 0.004, '#f27aa0', {
      sides: 8
    })
    for (const x of [-0.2, -0.13]) s.add(turned(nowy().box(0, 0, 0, 0.12, 0.17, 0.008, '#1f3a2e'), -0.3, 0.3), x, y - 0.02, -0.17)
    for (const m of [0, 0.03]) stick(s, [-0.26, y + 0.05, 0.19 + m], [0.34, y + 0.08, 0.1 + m], 0.011, '#e0b070')
    return posypka(s, 6, 0.2, () => y + 0.02, ['#6fb045'], 0.024)
  },
  'sushi-zestaw': () => {
    const s = nowy(0.2)
    s.box(0, 0.04, 0, 0.66, 0.035, 0.36, '#6b4226', {top: '#8a5a34', bottom: true})
    for (const x of [-0.22, 0.22]) s.box(x, 0, 0, 0.05, 0.04, 0.3, '#5a3620')
    for (const [i, x] of [-0.22, -0.075, 0.07].entries()) {
      s.bevel(x, 0.075, -0.07, 0.11, 0.07, 0.2, ryz, {r: 0.03})
      s.as({gloss: 0.6}, q => q.bevel(x, 0.14, -0.07, 0.125, 0.045, 0.23, ['#f7825a', '#e0384a', '#f7a07a'][i]!, {r: 0.018}))
      for (let k = 0; k < 3; k++) s.box(x, 0.184, -0.14 + k * 0.065, 0.115, 0.004, 0.012, '#ffd0b8')
    }
    for (const [i, x] of [-0.24, -0.12, 0].entries())
      s.cylinder(x, 0.075, 0.12, 0.052, 0.09, '#1f3a2e', {sides: 10, top: ryz}).cylinder(
        x,
        0.165,
        0.12,
        0.022,
        0.004,
        ['#f7825a', '#6fb045', '#e0384a'][i]!,
        {sides: 7}
      )
    s.ico(0.14, 0.1, 0.12, 0.035, '#8fbe4a', {squash: 0.8}).ico(0.23, 0.1, 0.0, 0.05, '#f7b8b0', {squash: 0.6, jag: 0.2})
    for (const m of [0, 0.028]) stick(s, [0.22, 0.1, 0.16 + m], [0.3, 0.1, -0.18 + m], 0.01, '#c8302a')
    return s
  },
  tadzin: () => {
    const s = nowy(0.45)
    s.lathe(
      0,
      0,
      0,
      [
        [0.22, 0],
        [0.31, 0.06],
        [0.31, 0.1],
        [0.27, 0.1]
      ],
      ['#b8502a', '#d8683a', '#a84424'],
      13
    )
    s.lathe(
      0,
      0.1,
      0,
      [
        [0.27, 0],
        [0.24, 0.06],
        [0.13, 0.26],
        [0.045, 0.4],
        [0.075, 0.45],
        [0.05, 0.5],
        [0, 0.5]
      ],
      ['#d8683a', '#e0784a', '#d8683a', '#c05a30', '#d8683a', '#e88a5a'],
      13
    )
    for (const [r, y, k] of [
      [0.253, 0.14, '#fbf3df'],
      [0.186, 0.265, '#3f78a8']
    ] as const)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU
        s.ico(cos(a) * r, y, sin(a) * r, 0.022, k)
      }
    return s
  },
  paella: () => {
    const s = nowy(0.3)
    s.lathe(
      0,
      0,
      0,
      [
        [0.31, 0],
        [0.36, 0.06],
        [0.34, 0.06],
        [0.32, 0.04],
        [0, 0.045]
      ],
      ['#4a4f5a', '#6a7078', '#4a4f5a', '#f0b02a'],
      14
    )
    for (const x of [-0.38, 0.38]) s.box(x, 0.04, 0, 0.07, 0.02, 0.1, '#c8342a', {bottom: true})
    posypka(s, 26, 0.29, () => 0.046, ['#ffcc4a', '#e09a1f', '#6fb045', '#d8342a'], 0.034)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257
      const k = nowy(0.5).tube(
        Array.from({length: 6}, (_, q): Vec => [cos((q / 5) * 4) * 0.06, 0, sin((q / 5) * 4) * 0.06]),
        0.034,
        '#f07a4a',
        {sides: 6, r2: 0.012}
      )
      s.add(k, cos(a) * 0.18, 0.08, sin(a) * 0.18, -a)
      const m = nowy(0.6).ico(0, 0, 0, 0.05, '#2a2c3a', {squash: 0.5}).ico(0, 0.02, 0, 0.032, '#f0a03a', {squash: 0.6})
      s.add(m, cos(a + 0.63) * 0.23, 0.07, sin(a + 0.63) * 0.23)
    }
    return s.add(turned(nowy(0.4).cylinder(0, 0, 0, 0.07, 0.03, '#f4d02a', {sides: 9, top: '#fff3a0'}), 0.4), 0, 0.07, 0)
  },
  fondue: () => {
    const s = nowy(0.35)
    for (const a of [0.5, 2.6, 4.7]) stick(s, [cos(a) * 0.2, 0, sin(a) * 0.2], [cos(a) * 0.13, 0.2, sin(a) * 0.13], 0.016, GRAFIT)
    plomien(s, 0, 0.02, 0, 0.055)
    s.look({season: 'czysty'})
    s.lathe(
      0,
      0.18,
      0,
      [
        [0.14, 0],
        [0.21, 0.05],
        [0.21, 0.17],
        [0.19, 0.17],
        [0.18, 0.14],
        [0, 0.14]
      ],
      ['#a8281f', '#c8342a', '#e04a3a', '#a8281f', '#f7cf4a'],
      12
    )
    s.box(-0.28, 0.28, 0, 0.16, 0.03, 0.05, DREWNO, {bottom: true})
    for (const [x, z, a] of [
      [0.06, 0.04, -0.6],
      [-0.03, -0.06, -0.35]
    ] as const) {
      const w = nowy(0.3)
        .cylinder(0, 0.05, 0, 0.009, 0.34, STAL, {sides: 5})
        .cylinder(0, 0.34, 0, 0.018, 0.1, z > 0 ? '#3f78a8' : '#6fa53c', {sides: 6})
        .bevel(0, 0, 0, 0.075, 0.07, 0.07, '#d8a052', {r: 0.02, bottom: true})
      s.add(turned(w, 0, 0, a), x, 0.31, z)
    }
    return s.as({gloss: 0.7}, q => q.box(0.2, 0.24, 0.05, 0.04, 0.12, 0.04, '#f7cf4a', {taper: 1.2}))
  },
  indyk: () => {
    const s = talerz(nowy(0.4), 0.36, '#e8dcc0')
    s.lathe(
      0,
      0.03,
      0,
      [
        [0.13, 0],
        [0.24, 0.07],
        [0.25, 0.15],
        [0.17, 0.25],
        [0, 0.29]
      ],
      ['#8a4a20', '#a85c28', '#c07434', '#d08a44'],
      11
    )
    for (const m of [-1, 1]) {
      const u = nowy(0.4).lathe(
        0,
        0,
        0,
        [
          [0.03, 0],
          [0.09, 0.05],
          [0.1, 0.13],
          [0.035, 0.23]
        ],
        ['#8a4a20', '#b46a2e', '#a85c28'],
        8
      )
      u.cylinder(0, 0.22, 0, 0.022, 0.08, '#f4ecd8', {sides: 6}).cylinder(0, 0.28, 0, 0.04, 0.05, '#ffffff', {sides: 7, r2: 0.05})
      s.add(turned(u, 0.9, 0, m * -0.5), m * 0.16, 0.12, 0.08)
      s.ico(m * 0.24, 0.15, -0.06, 0.07, '#a85c28', {squash: 0.7, detail: 1})
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2
      s.ico(cos(a) * 0.3, 0.07, sin(a) * 0.3, 0.04, i % 2 ? '#c01f36' : '#e8a02a')
    }
    return s
  },
  'kaczka-pekinska': () => {
    const s = talerz(nowy(0.6), 0.36, '#2f4a56')
    s.lathe(
      0,
      0.03,
      0,
      [
        [0.1, 0],
        [0.19, 0.06],
        [0.2, 0.13],
        [0.12, 0.21],
        [0, 0.23]
      ],
      ['#8a2f14', '#a83c18', '#c04a20', '#d05a2a'],
      10
    )
    s.tube(
      [
        [0.13, 0.15, 0],
        [0.25, 0.2, 0],
        [0.24, 0.33, 0]
      ],
      0.042,
      '#b04018',
      {sides: 7}
    )
    s.ico(0.245, 0.37, 0, 0.06, '#b04018', {detail: 1}).box(0.33, 0.345, 0, 0.1, 0.022, 0.05, '#e8a02a', {bottom: true})
    s.box(0.265, 0.385, 0.05, 0.02, 0.02, 0.012, '#1f2230', {bottom: true})
    for (const m of [-1, 1]) s.ico(-0.03, 0.13, m * 0.18, 0.08, '#a83c18', {squash: 0.6, detail: 1})
    for (let i = 0; i < 5; i++)
      s.add(nowy(0.2).cylinder(0, 0, 0, 0.06, 0.014, '#fbf0d8', {sides: 9}), -0.24 + i * 0.012, 0.06 + i * 0.014, 0.17)
    for (let i = 0; i < 5; i++) stick(s, [0.05 + i * 0.03, 0.06, 0.25], [0.12 + i * 0.03, 0.08, 0.16], 0.011, i % 2 ? '#8fc05a' : '#e4f0c8')
    return s
  },
  stek: () => {
    const s = nowy(0.25)
    s.box(0, 0, 0, 0.62, 0.04, 0.38, '#8a5a34', {top: '#a87040'})
    const obrys = (k: number): [number, number][] =>
      [
        [-0.22, 0.02],
        [-0.17, 0.12],
        [0.02, 0.14],
        [0.18, 0.1],
        [0.2, -0.03],
        [0.08, -0.12],
        [-0.08, -0.11],
        [-0.19, -0.09]
      ].map(([x, z]) => [x! * k, z! * k] as [number, number])
    s.prism(obrys(1), 0.04, 0.08, '#6b3220', {top: '#5a2a1c'}).prism(obrys(0.9), 0.118, 0.008, '#8a3a26', {top: '#8a3a26'})
    for (let i = 0; i < 4; i++) s.add(nowy().box(0, 0, 0, 0.018, 0.006, 0.2, '#3a1a12'), -0.12 + i * 0.085, 0.127, 0.01, 0.5)
    s.box(0.03, 0.127, 0.02, 0.06, 0.03, 0.06, '#ffe884')
    // Kość w kształcie T
    s.box(-0.17, 0.05, 0.02, 0.03, 0.085, 0.16, '#f7eed8')
    for (let i = 0; i < 4; i++)
      s.add(
        nowy(0.1).box(0, 0, 0, 0.13, 0.035, 0.035, i % 2 ? '#f7c948' : '#ffdc74'),
        0.24,
        0.04 + (i > 1 ? 0.035 : 0),
        -0.1 + (i % 2) * 0.06,
        i
      )
    return listek(s, 0.22, 0.05, 0.12, 0.13, 0.4)
  },
  slimaki: () => {
    const s = talerz(nowy(0.45), 0.34)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3
      const m = nowy(0.45)
      // Muszla: trzy zwoje coraz mniejsze
      m.ico(0, 0.08, 0, 0.085, '#b8763a', {detail: 1, squash: 0.9})
        .ico(0.03, 0.14, 0, 0.062, '#d8a05a')
        .ico(0.05, 0.185, 0, 0.034, '#8a5226')
      m.ico(-0.07, 0.045, 0.02, 0.045, '#7fae3a', {squash: 0.7})
      s.add(m, cos(a) * 0.19, 0.03, sin(a) * 0.19, -a)
    }
    // Szósty nie czekał na widelec
    const u = nowy(0.3)
    u.tube(
      [
        [-0.13, 0.025, 0],
        [0.1, 0.025, 0],
        [0.15, 0.1, 0]
      ],
      0.03,
      '#d8c49a',
      {sides: 6}
    )
      .ico(-0.02, 0.1, 0, 0.075, '#a8642f', {detail: 1})
      .ico(0.01, 0.15, 0, 0.047, '#d8a05a')
    for (const z of [-0.02, 0.02])
      stick(u, [0.15, 0.11, z], [0.18, 0.18, z * 2], 0.007, '#d8c49a').ico(0.18, 0.185, z * 2, 0.014, '#33262a')
    return s.add(u, 0, 0.04, 0, -0.5)
  },
  // --- Drożej ---
  'szampan-butelka': () => {
    const s = nowy(0.3)
    s.as({gloss: 0.7}, q =>
      q
        .cylinder(0, 0, 0, 0.17, 0.24, STAL, {sides: 13, r2: 0.21, top: '#e4f4fa'})
        .cylinder(0, 0.22, 0, 0.225, 0.03, '#e4e9ee', {sides: 13, top: '#e4f4fa'})
    )
    for (let i = 0; i < 7; i++)
      s.add(
        turned(nowy(1).box(0, 0, 0, 0.07, 0.07, 0.07, i % 2 ? '#d4eef8' : '#f4fbff'), 0.4, i),
        cos(i * 0.9) * 0.14,
        0.24,
        sin(i * 0.9) * 0.14
      )
    const b = nowy(0.7)
    b.lathe(
      0,
      0,
      0,
      [
        [0.09, 0],
        [0.09, 0.2],
        [0.04, 0.32],
        [0.038, 0.4]
      ],
      ['#2f5f42', '#3a704e', '#f3bb34'],
      10
    )
    b.cylinder(0, 0.33, 0, 0.044, 0.1, ZLOTO, {sides: 9}).ico(0, 0.45, 0, 0.045, '#d8b070', {squash: 0.8})
    b.lathe(
      0,
      0.1,
      0,
      [
        [0.094, 0],
        [0.094, 0.1]
      ],
      '#fbf4dc',
      10
    )
    return s.add(turned(b, 0, 0, -0.25), -0.03, 0.18, 0)
  },
  ostrygi: () => {
    const s = talerz(nowy(0.5), 0.34, STAL)
    for (let i = 0; i < 9; i++)
      s.add(
        nowy(0.9).box(0, 0, 0, 0.06, 0.04, 0.05, '#dff2fa'),
        cos(i * 2.4) * 0.1 * Math.sqrt(i / 3),
        0.03,
        sin(i * 2.4) * 0.1 * Math.sqrt(i / 3),
        i
      )
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      const o = nowy(0.5)
      o.lathe(
        0,
        0,
        0,
        [
          [0.03, 0],
          [0.095, 0.04],
          [0.085, 0.045],
          [0.05, 0.028],
          [0, 0.028]
        ],
        ['#5f6a6a', '#8a9494', '#e8eeec', '#f4f0ea'],
        8
      )
      o.ico(0.01, 0.04, 0, 0.042, '#c8ccc0', {squash: 0.5})
      if (i === 1) o.as({gloss: 1}, q => q.ico(0.0, 0.07, 0, 0.026, '#ffffff', {detail: 1}))
      s.add(turned(o, 0, 0, 0.12), cos(a) * 0.21, 0.06, sin(a) * 0.21, -a)
    }
    return s.add(turned(nowy(0.5).cylinder(0, 0, 0, 0.07, 0.03, '#f4d02a', {sides: 9, top: '#fff3a0'}), 0.4), 0, 0.09, 0)
  },
  wagyu: () => {
    const s = nowy(0.3)
    s.box(0, 0, 0, 0.6, 0.05, 0.36, '#33363f', {top: '#4a4f5a'})
    for (let i = 0; i < 5; i++) {
      const p = nowy(0.4).bevel(0, 0, 0, 0.075, 0.15, 0.24, '#d8506a', {r: 0.02, top: '#6b3220'})
      for (const [y, z] of [
        [0.04, -0.05],
        [0.08, 0.04],
        [0.11, -0.02],
        [0.05, 0.08]
      ] as const)
        p.box(0.04, y, z, 0.004, 0.012, 0.07, '#ffe4e4', {bottom: true}).box(z * 0.3, y, 0.122, 0.04, 0.01, 0.004, '#ffe4e4', {
          bottom: true
        })
      s.add(turned(p, 0, 0, 0.3), -0.2 + i * 0.09, 0.05, 0)
    }
    s.as({neon: 0.2, gloss: 0.8}, q => posypka(q, 6, 0.06, () => 0.055, [ZLOTO], 0.02, 0.24, 0.1))
    return s.add(turned(nowy().box(0, 0, 0, 0.06, 0.12, 0.008, '#e8342a'), 0, 0.3), 0.24, 0.05, -0.1)
  },
  fugu: () => {
    const s = nowy(0.45)
    s.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.12, 0.03],
        [0.04, 0.05]
      ],
      '#2f4a56',
      10
    )
    s.ico(0, 0.27, 0, 0.21, ['#e8c878', '#f0d48a', '#e0bc68'], {detail: 1})
    s.ico(0, 0.215, 0.03, 0.19, '#fbf6ea', {detail: 1})
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4
      const y = 0.9 - (i / 17) * 1.5
      const r = Math.sqrt(1 - Math.min(1, y * y))
      const d: Vec = [cos(a) * r, y, sin(a) * r]
      stick(s, [d[0] * 0.19, 0.27 + d[1] * 0.19, d[2] * 0.19], [d[0] * 0.27, 0.27 + d[1] * 0.27, d[2] * 0.27], 0.011, '#c98f3a')
    }
    for (const m of [-1, 1]) {
      s.ico(m * 0.09, 0.34, 0.17, 0.05, '#ffffff', {detail: 1}).ico(m * 0.095, 0.345, 0.21, 0.025, '#1f2230')
      s.box(m * 0.24, 0.25, 0, 0.1, 0.08, 0.02, '#e0a03a', {taper: 1.3, taperZ: 1, bottom: true})
    }
    s.ico(0, 0.25, 0.215, 0.035, '#e88a7a', {squash: 0.7})
    return s.box(0, 0.24, -0.24, 0.02, 0.12, 0.1, '#e0a03a', {bottom: true})
  },
  'zloty-burger': () => {
    const s = nowy(0.95)
    s.cylinder(0, 0, 0, 0.22, 0.07, '#e0a52a', {sides: 11})
    s.look({gloss: 0.3})
      .cylinder(0, 0.07, 0, 0.24, 0.03, '#6fb045', {sides: 9, turn: 0.2})
      .cylinder(0, 0.1, 0, 0.215, 0.07, '#6b3d25', {sides: 10})
      .cylinder(0, 0.17, 0, 0.24, 0.025, '#ffe08a', {sides: 4, turn: 0.4})
    s.look({gloss: 1, neon: 0.15}).lathe(
      0,
      0.195,
      0,
      [
        [0.23, 0],
        [0.225, 0.08],
        [0.14, 0.16],
        [0, 0.185]
      ],
      ['#e8ab2a', '#ffcf4a', '#ffe08a'],
      11
    )
    posypka(s, 9, 0.15, d => 0.375 - d * d * 4, ['#fff3c4'], 0.026)
    // Korona na wykałaczce
    s.cylinder(0, 0.36, 0, 0.007, 0.12, KREM, {sides: 4})
    for (let i = 0; i < 5; i++)
      s.tri(
        [cos(i * 1.257) * 0.06, 0.46, sin(i * 1.257) * 0.06],
        [cos(i * 1.257 + 1.257) * 0.06, 0.46, sin(i * 1.257 + 1.257) * 0.06],
        [cos(i * 1.257 + 0.63) * 0.075, 0.54, sin(i * 1.257 + 0.63) * 0.075],
        ZLOTO
      ).tri(
        [cos(i * 1.257 + 1.257) * 0.06, 0.46, sin(i * 1.257 + 1.257) * 0.06],
        [cos(i * 1.257) * 0.06, 0.46, sin(i * 1.257) * 0.06],
        [cos(i * 1.257 + 0.63) * 0.075, 0.54, sin(i * 1.257 + 0.63) * 0.075],
        '#c98a1a'
      )
    return s.cylinder(0, 0.44, 0, 0.062, 0.03, ZLOTO, {sides: 10})
  },
  'kiszony-sledz': () => {
    const s = nowy(0.6)
    s.cylinder(0, 0, 0, 0.24, 0.12, '#d8a01f', {sides: 14}).cylinder(0, 0.03, 0, 0.244, 0.06, '#c8342a', {sides: 14})
    s.lathe(
      0,
      0.12,
      0,
      [
        [0.24, 0],
        [0.24, 0.02],
        [0.21, 0.02],
        [0.2, -0.01],
        [0, -0.01]
      ],
      [STAL, STAL, '#8f9aa5', '#a8b070'],
      14
    )
    s.add(turned(nowy(0.7).cylinder(0, 0, 0, 0.22, 0.012, STAL, {sides: 14, top: '#dfe5ec'}), -1.0), 0, 0.17, -0.22)
    const f = nowy(0.6)
    f.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.05, 0.05],
        [0.06, 0.14],
        [0.02, 0.26]
      ],
      ['#7a94a8', '#8fb0c4', '#a8c8d8'],
      7
    ).box(0, 0.25, 0, 0.11, 0.07, 0.016, '#7a94a8', {taper: 1.4, taperZ: 1})
    s.add(turned(f, 0, 0, 0.5), 0.02, 0.1, 0.02).add(turned(f, 0, 0, -0.6), 0.05, 0.1, -0.05)
    // Zapach ma kolor
    return s.as({neon: 0.5, gloss: 0}, q => {
      for (const [x, z] of [
        [-0.13, 0.05],
        [0.16, 0.06],
        [0, -0.1]
      ] as const)
        q.tube(
          Array.from({length: 6}, (_, i): Vec => [x + sin(i * 1.6) * 0.035, 0.2 + i * 0.07, z]),
          0.016,
          '#9ccc3a',
          {sides: 4, r2: 0.005}
        )
    })
  }
}
