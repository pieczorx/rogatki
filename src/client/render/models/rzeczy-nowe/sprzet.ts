import {Shape, shade, type Vec} from '../../kit.ts'
import {obwarzanek, plomien} from '../budynki/uslugi/klocki.ts'
import {beam, stick, turned} from '../tools.ts'
import {cos, CZERWONY, DREWNO, GRAFIT, KREM, kula, napis, nowy, oczy, PI, posypka, sin, STAL, TAU, ZLOTO} from './klocki.ts'

/** Snop światła z latarki: krótki, przezroczystego i tak nie ma */
const snop = (s: Shape, x: number, y: number, z: number, r: number, kolor: string): Shape =>
  s.as({neon: 1}, q => q.barrel(x, y, z, r, 0.02, kolor, {along: 'z', sides: 11}))

const but = (s: Shape, z: number, cholewa: string, podeszwa: string, h: number): Shape =>
  s
    .bevel(0.03, 0, z, 0.34, 0.05, 0.15, podeszwa, {r: 0.02})
    .bevel(-0.06, 0.04, z, 0.16, h, 0.14, cholewa, {r: 0.035, top: shade(cholewa, 0.6)})
    .bevel(0.08, 0.04, z, 0.22, 0.12, 0.14, cholewa, {r: 0.045, top: shade(cholewa, 1.1)})

export const SPRZET: Record<string, () => Shape> = {
  pochodnia: () => {
    const s = nowy(0.05)
    const p = nowy(0.05)
    p.cylinder(0, 0, 0, 0.035, 0.4, '#7a5230', {sides: 7, r2: 0.045})
    p.cylinder(0, 0.32, 0, 0.065, 0.12, '#d8c49a', {sides: 8, r2: 0.075}).cylinder(0, 0.35, 0, 0.072, 0.02, '#8a6a42', {sides: 8})
    plomien(p, 0, 0.42, 0, 0.13)
    return s.add(turned(p.look({season: 'czysty'}), 0, 0, 0.18), 0.03, 0, 0)
  },
  'lampa-naftowa': () => {
    const s = nowy(0.5)
    s.cylinder(0, 0, 0, 0.17, 0.03, '#b8452f', {sides: 12}).lathe(
      0,
      0.03,
      0,
      [
        [0.16, 0],
        [0.16, 0.08],
        [0.07, 0.13]
      ],
      ['#c9563a', '#e06a4a'],
      12
    )
    s.as({neon: 0.8}, q =>
      q.lathe(
        0,
        0.16,
        0,
        [
          [0.07, 0],
          [0.12, 0.08],
          [0.1, 0.17],
          [0.06, 0.22]
        ],
        ['#ffd27a', '#ffe8b0', '#ffd27a'],
        10
      )
    )
    s.lathe(
      0,
      0.38,
      0,
      [
        [0.1, 0],
        [0.08, 0.04],
        [0.04, 0.09]
      ],
      '#b8452f',
      10
    )
    for (const x of [-1, 1]) s.box(x * 0.135, 0.09, 0, 0.018, 0.31, 0.018, '#8a3424')
    return obwarzanek(s, 0, 0.4, 0, 0.135, 0.01, () => GRAFIT, 9, 4, PI)
  },
  'czolowka-gornika': () => {
    const s = nowy(0.4)
    s.lathe(
      0,
      0.06,
      0,
      [
        [0.27, 0],
        [0.29, 0.02],
        [0.24, 0.05],
        [0.22, 0.14],
        [0.13, 0.24],
        [0, 0.27]
      ],
      ['#c98a14', '#e8a81f', '#f0b41c', '#f7c23a', '#ffd05a'],
      13
    )
    s.box(0, 0.14, 0, 0.05, 0.2, 0.44, '#e0a01a', {taper: 0.6})
    s.box(0, 0.16, 0.21, 0.16, 0.13, 0.07, GRAFIT, {bottom: true}).barrel(0, 0.225, 0.26, 0.075, 0.06, STAL, {along: 'z', sides: 11})
    snop(s, 0, 0.225, 0.295, 0.06, '#fff6cf')
    for (const x of [-1, 1])
      s.tube(
        [
          [x * 0.22, 0.1, 0],
          [x * 0.17, 0.01, 0.06],
          [0, 0.0, 0.1]
        ],
        0.012,
        '#33363f'
      )
    return s
  },
  'latarka-uv': () => {
    const s = nowy(0.5)
    const l = nowy(0.5)
    l.cylinder(0, 0, 0, 0.055, 0.28, '#3a2a55', {sides: 9}).cylinder(0, 0.28, 0, 0.055, 0.1, '#54407a', {sides: 9, r2: 0.1})
    for (const y of [0.05, 0.11, 0.17]) l.cylinder(0, y, 0, 0.06, 0.018, '#6a5694', {sides: 9})
    l.box(0, 0.22, 0.055, 0.03, 0.045, 0.02, '#ffd24a')
    l.as({neon: 1}, q =>
      q.cylinder(0, 0.378, 0, 0.088, 0.012, '#b86aff', {sides: 11}).cylinder(0, 0.39, 0, 0.09, 0.26, '#7a3fd8', {sides: 9, r2: 0.0})
    )
    s.add(turned(l, 0.35, 0, -0.75), -0.14, 0.04, 0)
    // Grzyb, który nagle świeci
    return s.as({neon: 0.9}, q =>
      q.cylinder(0.24, 0, 0.1, 0.028, 0.09, '#d8ffe8', {sides: 7}).lathe(
        0.24,
        0.08,
        0.1,
        [
          [0.08, 0],
          [0.06, 0.05],
          [0, 0.07]
        ],
        ['#4affc0', '#8affdc'],
        9
      )
    )
  },
  sandaly: () => {
    const s = nowy(0)
    for (const [z, a] of [
      [-0.13, 0.1],
      [0.13, -0.08]
    ] as const) {
      const b = nowy(0)
      b.bevel(0.02, 0, 0, 0.46, 0.05, 0.2, '#a87c40', {r: 0.03, top: '#8a6230'})
      b.bevel(0.12, 0.04, 0, 0.24, 0.085, 0.18, '#c49a56', {r: 0.045})
      // Plecionka z łyka: co drugi pasek przechodzi górą
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 3; k++)
          b.box(0.055 + i * 0.044, 0.118, -0.045 + k * 0.045, 0.04, (i + k) % 2 ? 0.02 : 0.01, 0.041, (i + k) % 2 ? '#eccb8a' : '#b98a4a')
      for (const m of [-1, 1])
        for (let i = 0; i < 3; i++)
          b.box(-0.15 + i * 0.065, 0.045, m * 0.08, 0.06, 0.05 + (i % 2) * 0.012, 0.03, i % 2 ? '#eccb8a' : '#c49a56')
      b.bevel(-0.185, 0.045, 0, 0.04, 0.11, 0.17, '#d4ab66', {r: 0.015})
      // Rzemyk zawiązany nad kostką, której tu akurat nie ma
      b.tube(
        Array.from({length: 10}, (_, i): Vec => [
          -0.09 + cos((i / 9) * TAU + PI) * 0.09,
          0.15 - cos((i / 9) * TAU) * 0.012,
          sin((i / 9) * TAU + PI) * 0.08
        ]),
        0.01,
        '#6a4526',
        {sides: 4}
      )
      for (const m of [-1, 1])
        b.tube(
          [
            [0.0, 0.145, 0],
            [0.045, 0.165, m * 0.04],
            [0.07, 0.15, m * 0.055],
            [0.0, 0.145, 0]
          ],
          0.008,
          '#6a4526',
          {sides: 4}
        )
      s.add(b, 0, 0, z, a)
    }
    return s
  },
  rolki: () => {
    const s = nowy(0.4)
    for (const [z, y, a] of [
      [-0.13, 0.2, 0.12],
      [0.13, 0.13, -0.1]
    ] as const) {
      const b = but(nowy(0.4), 0, '#f0503a', '#ffffff', 0.2)
      b.box(0.02, 0.1, 0, 0.09, 0.03, 0.146, '#ffd24a').box(0.08, 0.075, 0, 0.05, 0.03, 0.146, '#ffd24a')
      b.box(-0.06, 0.21, 0, 0.166, 0.035, 0.146, '#33507a')
      s.add(b, 0, y, z, a)
      // Sprężyna, przez którą sąsiad z dołu zna rozkład dnia
      const n = 4 * 8
      s.as({gloss: 1}, q =>
        q.tube(
          Array.from({length: n + 1}, (_, i): Vec => [
            0.02 + cos((i / 8) * TAU) * 0.07,
            0.03 + (i / n) * (y - 0.035),
            z + sin((i / 8) * TAU) * 0.055
          ]),
          0.013,
          STAL,
          {sides: 4}
        )
      )
      s.cylinder(0.02, 0, z, 0.095, 0.03, GRAFIT, {sides: 10})
    }
    return s
  },
  'buty-odrzutowe': () => {
    const s = nowy(0.7)
    for (const z of [-0.13, 0.13]) {
      but(s.look({gloss: 0.7}), z, '#d8dee6', GRAFIT, 0.3)
      s.box(-0.06, 0.24, z, 0.17, 0.05, 0.15, CZERWONY)
      s.lathe(
        -0.19,
        0.1,
        z,
        [
          [0.035, 0],
          [0.055, 0.03],
          [0.045, 0.17],
          [0, 0.23]
        ],
        ['#5a626f', CZERWONY, '#f7f5ee'],
        8
      )
      plomien(s.look({season: 'czysty'}), -0.19, -0.0, z, 0.055, ['#3fb0ff', '#dff6ff'])
      for (const m of [-1, 1])
        s.look({gloss: 0.6, season: 'czysty'})
          .tri([-0.1, 0.16, z + m * 0.075], [-0.2, 0.22, z + m * 0.075], [-0.16, 0.14, z + m * 0.15], CZERWONY)
          .tri([-0.2, 0.22, z + m * 0.075], [-0.1, 0.16, z + m * 0.075], [-0.16, 0.14, z + m * 0.15], CZERWONY)
    }
    return s
  },
  kalosze: () => {
    const s = nowy(0.8)
    for (const [z, a] of [
      [-0.12, 0.08],
      [0.12, -0.08]
    ] as const) {
      const b = but(nowy(0.8), 0, '#f7c81f', '#c98a14', 0.33)
      b.box(-0.06, 0.34, 0, 0.17, 0.035, 0.15, '#ffffff')
      // Kaczuszka na cholewie
      for (const m of [-1, 1]) {
        b.ico(-0.06, 0.21, m * 0.072, 0.034, '#ffffff', {squash: 0.8})
          .ico(-0.035, 0.25, m * 0.074, 0.02, '#ffffff')
          .box(-0.008, 0.245, m * 0.078, 0.022, 0.012, 0.012, '#f0801f', {bottom: true})
      }
      s.add(b, 0, 0, z, a)
    }
    return s.as({gloss: 1}, q => q.cylinder(0.12, 0, 0.0, 0.27, 0.006, '#8accdc', {sides: 11}))
  },
  'parasol-groszki': () => {
    const s = nowy(0.3)
    const p = nowy(0.3)
    p.cylinder(0, 0.02, 0, 0.012, 0.5, DREWNO, {sides: 6})
    obwarzanek(p, 0.035, 0.03, 0, 0.035, 0.014, () => '#7a4e2c', 7, 5, -PI)
    const n = 8
    const v = (i: number, r: number, y: number): Vec => [cos((i / n) * TAU) * r, y, -sin((i / n) * TAU) * r]
    for (let i = 0; i < n; i++) {
      const k = i % 2 ? '#d8342a' : '#e84a3f'
      p.quad(v(i, 0.34, 0.34), v(i + 1, 0.34, 0.34), v(i + 1, 0.2, 0.48), v(i, 0.2, 0.48), k).tri(
        v(i, 0.2, 0.48),
        v(i + 1, 0.2, 0.48),
        [0, 0.54, 0],
        shade(k, 1.1)
      )
      p.quad(v(i + 1, 0.34, 0.338), v(i, 0.34, 0.338), v(i, 0.2, 0.47), v(i + 1, 0.2, 0.47), '#8a1f1a').tri(
        v(i + 1, 0.2, 0.47),
        v(i, 0.2, 0.47),
        [0, 0.53, 0],
        '#8a1f1a'
      )
      const a = ((i + 0.5) / n) * TAU
      p.ico(cos(a) * 0.255, 0.415, -sin(a) * 0.255, 0.035, '#ffffff', {squash: 0.6}).ico(
        cos(a) * 0.11,
        0.51,
        -sin(a) * 0.11,
        0.026,
        '#ffffff',
        {squash: 0.6}
      )
    }
    p.cylinder(0, 0.53, 0, 0.01, 0.06, DREWNO, {sides: 5})
    return s.add(turned(p, 0.22, 0, -0.2), -0.04, 0, -0.04)
  },
  raki: () => {
    const s = nowy(0.6)
    for (const z of [-0.12, 0.12]) {
      but(s, z, '#b8452f', '#33363f', 0.22)
      s.box(-0.06, 0.26, z, 0.17, 0.03, 0.15, '#f4ead0')
      s.as({gloss: 0.9}, q => {
        q.box(0.03, 0.045, z, 0.36, 0.024, 0.165, STAL)
        for (const x of [-0.12, -0.02, 0.08, 0.17])
          for (const m of [-0.07, 0.07])
            q.add(turned(nowy(0.9).cylinder(0, 0, 0, 0.026, 0.08, '#e8eef4', {sides: 4, r2: 0}), PI), x, 0.05, z + m)
        for (const m of [-0.05, 0.05]) stick(q, [0.17, 0.05, z + m], [0.26, 0.01, z + m], 0.014, '#e8eef4')
      })
      s.box(0.06, 0.1, z, 0.05, 0.085, 0.16, '#f0b41c')
    }
    return s
  },
  'kolo-flaming': () => {
    const s = nowy(0.65)
    const r = nowy(0.65)
    obwarzanek(r, 0, 0, 0, 0.25, 0.085, i => (i % 2 ? '#f58ab0' : '#f79cbd'), 14, 7)
    s.add(turned(r, -PI / 2), 0, 0.085, 0)
    s.tube(
      [
        [0.24, 0.12, 0],
        [0.34, 0.28, 0],
        [0.26, 0.42, 0],
        [0.32, 0.53, 0]
      ],
      0.05,
      '#f58ab0',
      {sides: 7}
    )
    kula(s, 0.34, 0.54, 0, 0.068, '#f79cbd')
      .box(0.42, 0.5, 0, 0.1, 0.04, 0.045, '#ffffff', {bottom: true})
      .box(0.475, 0.48, 0, 0.045, 0.05, 0.045, '#2a2c3a', {bottom: true})
    for (const z of [-1, 1])
      s.box(0.36, 0.55, z * 0.06, 0.024, 0.026, 0.014, '#1f2230', {bottom: true}).ico(-0.13, 0.2, z * 0.24, 0.085, '#ffb3cd', {squash: 0.6})
    return s.add(turned(nowy().box(0, 0, 0, 0.12, 0.13, 0.06, '#ffb3cd', {taper: 0.4}), 0, 0, 0.8), -0.3, 0.12, 0)
  },
  pletwy: () => {
    const s = nowy(0.6)
    for (const [z, a, y] of [
      [-0.1, 0.15, 0],
      [0.11, -0.2, 0]
    ] as const) {
      const p = nowy(0.6)
      p.prism(
        [
          [-0.05, 0.07],
          [0.32, 0.15],
          [0.36, 0.05],
          [0.31, 0],
          [0.36, -0.05],
          [0.32, -0.15],
          [-0.05, -0.07]
        ],
        0,
        0.03,
        '#1f8a9a',
        {top: '#2fb0c4', bottom: true}
      )
      for (const m of [-0.08, 0, 0.08]) p.add(nowy().box(0, 0, 0, 0.3, 0.02, 0.018, '#167282'), 0.15, 0.028, m, -m * 0.8)
      p.bevel(-0.13, 0, 0, 0.22, 0.12, 0.15, '#f0b41c', {r: 0.04, top: '#ffc83a'}).box(-0.2, 0.1, 0, 0.1, 0.03, 0.11, '#33363f')
      s.add(p, 0, y, z, a)
    }
    return s
  },
  silniczek: () => {
    // Podwodny skuter z uchwytami
    const k = nowy(0.65)
    k.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.09, 0.04],
        [0.14, 0.16],
        [0.14, 0.34],
        [0.1, 0.44]
      ],
      ['#ffd24a', '#f7b41c', '#f7b41c', GRAFIT],
      11
    )
    for (const m of [-1, 1])
      k.tube(
        [
          [m * 0.12, 0.3, 0],
          [m * 0.24, 0.3, 0],
          [m * 0.24, 0.18, 0]
        ],
        0.022,
        GRAFIT,
        {sides: 6}
      )
    for (let i = 0; i < 3; i++) k.add(nowy(0.8).box(0.055, 0, 0, 0.1, 0.018, 0.06, STAL, {bottom: true}), 0, 0.47, 0, (i / 3) * TAU)
    k.cylinder(0, 0.44, 0, 0.03, 0.06, STAL, {sides: 7})
    const g = nowy()
    g.add(turned(k, 0, 0, PI / 2), 0.24, 0.26, 0)
    g.as({neon: 0.9}, q => q.ico(0.25, 0.26, 0, 0.05, '#dff6ff', {squash: 0.9}))
    g.box(0, 0, 0, 0.3, 0.05, 0.16, DREWNO).box(0, 0.05, 0, 0.12, 0.08, 0.1, DREWNO)
    return g.add(turned(nowy().box(0, 0, 0, 0.14, 0.1, 0.02, CZERWONY, {taper: 0.6, taperZ: 1}), 0, 0, 0.1), 0.02, 0.32, 0)
  },
  gwizdek: () => {
    const s = nowy(0.8)
    s.barrel(-0.06, 0.2, 0, 0.13, 0.13, '#c3ccd8', {along: 'z', sides: 13, cap: '#dfe5ec'})
    s.box(0.12, 0.22, 0, 0.28, 0.1, 0.13, '#c3ccd8', {bottom: true, top: '#e8eef4'}).box(0.02, 0.32, 0, 0.07, 0.012, 0.09, '#3a3f4a')
    s.ico(-0.06, 0.2, 0.068, 0.045, '#a87a3a', {squash: 0.9})
    obwarzanek(s, -0.2, 0.27, 0, 0.04, 0.012, () => '#8f9aa5', 8, 4)
    return s.tube(
      [
        [-0.23, 0.29, 0],
        [-0.3, 0.14, 0.05],
        [-0.12, 0.02, 0.12],
        [0.1, 0.02, 0.16],
        [0.26, 0.03, 0.08]
      ],
      0.018,
      CZERWONY
    )
  },
  wuwuzela: () => {
    const s = nowy(0.5)
    const w = nowy(0.5)
    for (const [y, r, r2, h, k] of [
      [0, 0.024, 0.03, 0.2, '#f7c81f'],
      [0.2, 0.03, 0.04, 0.2, '#3f9a4a'],
      [0.4, 0.04, 0.052, 0.12, '#d8342a'],
      [0.52, 0.052, 0.13, 0.13, '#f7c81f']
    ] as const)
      w.cylinder(0, y, 0, r, h, k, {r2, sides: 10, top: '#7a5a14'})
    w.cylinder(0, -0.02, 0, 0.04, 0.03, '#2a2c3a', {sides: 8})
    return s.add(turned(w, 0.25, 0, -0.95), -0.27, 0.06, 0)
  },
  megafon: () => {
    const s = nowy(0.4)
    const m = nowy(0.4)
    m.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.07, 0.12],
        [0.2, 0.36],
        [0.22, 0.37],
        [0.19, 0.36],
        [0.05, 0.16],
        [0, 0.16]
      ],
      ['#e8eaec', '#ffffff', CZERWONY, '#8a241f', '#6a1a16', '#3a3f4a'],
      13
    )
    m.cylinder(0, -0.09, 0, 0.09, 0.1, CZERWONY, {sides: 11, top: CZERWONY})
    s.add(turned(m, 0.35, 0, -1.25), -0.12, 0.26, 0)
    s.add(turned(nowy().bevel(0, 0, 0, 0.055, 0.2, 0.06, GRAFIT, {r: 0.02}), 0, 0, 0.15), -0.05, 0.02, 0)
    s.as({neon: 0.6}, q => {
      for (const [r, y] of [
        [0.07, 0],
        [0.12, 0]
      ] as const)
        obwarzanek(q, 0.29, 0.36 + y, 0.05, r, 0.01, () => '#ffd24a', 6, 4, 1.3)
    })
    return s
  },
  termos: () => {
    const s = nowy(0.7)
    s.cylinder(0, 0, 0, 0.12, 0.4, '#a8342e', {sides: 12})
      .cylinder(0, 0, 0, 0.125, 0.04, STAL, {sides: 12})
      .cylinder(0, 0.36, 0, 0.125, 0.05, STAL, {sides: 12, r2: 0.1})
    s.cylinder(0, 0.41, 0, 0.09, 0.1, STAL, {sides: 11, r2: 0.082, top: '#e4e9ee'})
    // Krata, jak na termosach z wycieczek szkolnych
    for (const y of [0.1, 0.19, 0.28])
      s.lathe(
        0,
        y,
        0,
        [
          [0.122, 0],
          [0.122, 0.02]
        ],
        '#f4e4b8',
        12
      )
    for (let i = 0; i < 6; i++) s.box(cos(i * 1.047) * 0.118, 0.04, sin(i * 1.047) * 0.118, 0.016, 0.32, 0.016, '#2f4a3a')
    s.tube(
      [
        [0.11, 0.33, 0],
        [0.2, 0.28, 0],
        [0.2, 0.12, 0],
        [0.11, 0.08, 0]
      ],
      0.018,
      GRAFIT
    )
    return s.as({neon: 0.2}, q =>
      q.tube(
        Array.from({length: 5}, (_, i): Vec => [sin(i * 1.6) * 0.03 - 0.02, 0.52 + i * 0.04, 0]),
        0.012,
        '#ffffff',
        {sides: 4, r2: 0.004}
      )
    )
  },
  'lodowka-turystyczna': () => {
    const s = nowy(0.4)
    s.bevel(0, 0, 0, 0.5, 0.27, 0.32, '#2f86b8', {r: 0.035}).bevel(0, 0.27, 0, 0.53, 0.07, 0.35, '#f4f6f8', {r: 0.03})
    s.box(0, 0.09, 0.162, 0.3, 0.09, 0.004, '#f4f6f8')
    napis(s, 0, 0.135, 0.166, 'ZIMNO', 0.055, '#2f86b8', 0.27)
    for (const x of [-0.27, 0.27]) s.box(x, 0.2, 0, 0.035, 0.05, 0.12, '#f4f6f8', {bottom: true})
    obwarzanek(s, 0, 0.32, 0, 0.17, 0.018, () => '#f4f6f8', 9, 5, PI)
    s.ico(-0.19, 0.05, 0.22, 0.045, '#dff4fc').box(0.18, 0, 0.23, 0.07, 0.07, 0.07, '#dff4fc')
    return s
  },
  chwytak: () => {
    const s = nowy(0.45)
    const c = nowy(0.45)
    c.cylinder(0, 0.1, 0, 0.018, 0.46, STAL, {sides: 7})
    c.bevel(0, 0, 0, 0.07, 0.15, 0.05, '#3f9a4a', {r: 0.02}).tube(
      [
        [0.03, 0.12, 0],
        [0.12, 0.1, 0],
        [0.11, 0, 0]
      ],
      0.014,
      '#3f9a4a'
    )
    for (const m of [-1, 1])
      c.tube(
        [
          [0, 0.55, 0],
          [m * 0.1, 0.62, 0],
          [m * 0.08, 0.72, 0],
          [m * 0.015, 0.77, 0]
        ],
        0.022,
        '#3f9a4a',
        {sides: 6}
      ).ico(m * 0.025, 0.77, 0, 0.026, GRAFIT)
    s.add(turned(c, 0, 0, -0.85), -0.28, 0.07, 0)
    return s.add(turned(nowy(0.7).cylinder(0, 0, 0, 0.05, 0.12, CZERWONY, {sides: 9, top: STAL}), 0, 0, 0.3), 0.32, 0.45, 0)
  },
  neodym: () => {
    const s = nowy(0.6)
    const n = 9
    const p = (i: number, r: number, z: number): Vec => [cos((i / n) * PI) * r, 0.24 + sin((i / n) * PI) * r, z]
    // Podkowa stojąca nogami w dół
    for (let i = 0; i < n; i++)
      s.quad(p(i, 0.13, 0.07), p(i, 0.25, 0.07), p(i + 1, 0.25, 0.07), p(i + 1, 0.13, 0.07), CZERWONY)
        .quad(p(i + 1, 0.13, -0.07), p(i + 1, 0.25, -0.07), p(i, 0.25, -0.07), p(i, 0.13, -0.07), CZERWONY)
        .quad(p(i, 0.25, 0.07), p(i, 0.25, -0.07), p(i + 1, 0.25, -0.07), p(i + 1, 0.25, 0.07), shade(CZERWONY, 1.15))
        .quad(p(i + 1, 0.13, 0.07), p(i + 1, 0.13, -0.07), p(i, 0.13, -0.07), p(i, 0.13, 0.07), shade(CZERWONY, 0.7))
    for (const x of [-0.19, 0.19]) s.box(x, 0.11, 0, 0.12, 0.13, 0.14, CZERWONY).box(x, 0, 0, 0.12, 0.11, 0.14, '#e4e9ee')
    s.as({gloss: 0.9}, q => {
      for (const [x, y, a] of [
        [0.03, 0.03, 0.4],
        [-0.05, 0.06, 1.2],
        [0, 0.11, 2.3]
      ] as const)
        q.add(
          turned(nowy(0.9).cylinder(0, 0, 0, 0.012, 0.12, STAL, {sides: 5}).cylinder(0, 0.12, 0, 0.03, 0.016, STAL, {sides: 6}), 0, 0, a),
          x,
          y,
          0.03
        )
    })
    return s
  },
  'worek-ziemniaki': () => {
    const s = nowy(0.05)
    s.lathe(
      0,
      0,
      0,
      [
        [0.17, 0],
        [0.24, 0.06],
        [0.23, 0.24],
        [0.13, 0.34],
        [0.17, 0.42],
        [0.12, 0.4]
      ],
      ['#a8834e', '#c49a5e', '#cfa86c', '#b88c52', '#8a6a3c'],
      10
    )
    s.lathe(
      0,
      0.325,
      0,
      [
        [0.136, 0],
        [0.136, 0.03]
      ],
      '#6b4a2a',
      9
    )
    s.add(turned(nowy().box(0, 0, 0, 0.12, 0.12, 0.008, '#5f7a4a'), -0.12, 0, 0.3), 0.06, 0.1, 0.23)
    for (const [x, z, r] of [
      [0.27, 0.12, 0.06],
      [0.19, 0.24, 0.05],
      [-0.25, 0.18, 0.055]
    ] as const)
      s.ico(x, r * 0.8, z, r, '#c9a05a', {jag: 0.12, detail: 1, squash: 0.8, seed: 3})
    return s
  },
  'walizka-kolka': () => {
    const s = nowy(0.55)
    s.bevel(0, 0.05, 0, 0.34, 0.4, 0.18, '#f0701f', {r: 0.05, bottom: true, top: '#ff8a3a'})
    for (const x of [-0.1, 0, 0.1]) s.box(x, 0.09, 0.09, 0.03, 0.32, 0.014, '#d85a14')
    for (const x of [-0.12, 0.12]) for (const z of [-0.06, 0.06]) s.barrel(x, 0.03, z, 0.03, 0.03, '#23262e', {sides: 8})
    for (const x of [-0.08, 0.08]) s.box(x, 0.45, -0.04, 0.014, 0.17, 0.014, STAL)
    s.box(0, 0.61, -0.04, 0.2, 0.03, 0.035, GRAFIT, {bottom: true})
    return s
      .add(turned(nowy().cylinder(0, 0, 0, 0.055, 0.008, '#3f9ab0', {sides: 9}), PI / 2, 0), 0.07, 0.33, 0.094)
      .add(turned(nowy().box(0, 0, 0, 0.09, 0.06, 0.006, '#f7e84a'), 0, 0, -0.2), -0.08, 0.15, 0.1)
  },
  taczka: () => {
    const s = nowy(0.3)
    s.barrel(0.26, 0.09, 0, 0.09, 0.05, '#23262e', {along: 'z', sides: 11, cap: CZERWONY})
    const b: [number, number][] = [
      [-0.17, 0.15],
      [0.2, 0.12],
      [0.2, -0.12],
      [-0.17, -0.15]
    ]
    // Niecka szersza u góry
    for (let i = 0; i < 4; i++) {
      const [p, q] = [b[i]!, b[(i + 1) % 4]!]
      const g = (w: [number, number]): Vec => [w[0] * 1.35, 0.33, w[1] * 1.35]
      const d = (w: [number, number]): Vec => [w[0], 0.16, w[1]]
      s.quad(d(p), d(q), g(q), g(p), '#3f8a5a').quad(d(q), d(p), g(p), g(q), '#2f6a45')
    }
    s.prism(
      b.map(([x, z]) => [x * 1.2, z * 1.2]),
      0.25,
      0.01,
      '#6b4a33',
      {top: '#7a5638'}
    )
    posypka(s, 9, 0.16, () => 0.26, ['#8a6a4a', '#6b4a33'], 0.06)
    for (const z of [-0.13, 0.13]) {
      beam(s, [0.26, 0.09, z * 0.35], [-0.42, 0.26, z], 0.03, 0.03, DREWNO, {caps: true})
      s.box(-0.14, 0, z, 0.03, 0.17, 0.03, GRAFIT).box(-0.4, 0.24, z, 0.09, 0.04, 0.04, CZERWONY, {bottom: true})
    }
    return listki(s, 0.05, 0.28)
  },
  luneta: () => {
    const s = nowy(0.65)
    const l = nowy(0.65)
    for (const [y, r, h, k] of [
      [0, 0.045, 0.18, '#6b3f22'],
      [0.18, 0.06, 0.18, '#7a4828'],
      [0.36, 0.076, 0.2, '#6b3f22']
    ] as const)
      l.cylinder(0, y, 0, r, h, k, {sides: 11}).cylinder(0, y + h - 0.03, 0, r + 0.012, 0.035, ZLOTO, {sides: 11})
    l.cylinder(0, -0.02, 0, 0.055, 0.03, ZLOTO, {sides: 10}).as({gloss: 1}, q =>
      q.cylinder(0, 0.562, 0, 0.072, 0.006, '#8fd0e4', {sides: 11})
    )
    s.add(turned(l, 0.2, 0, -1.05), -0.24, 0.12, 0)
    s.box(-0.12, 0, 0, 0.12, 0.14, 0.12, DREWNO).box(0.12, 0, 0, 0.1, 0.27, 0.1, DREWNO)
    return s.box(0, 0, 0, 0.46, 0.03, 0.2, '#7a5530')
  },
  teleskop: () => {
    const s = nowy(0.55)
    for (const a of [0.5, 2.6, 4.7]) stick(s, [cos(a) * 0.26, 0, sin(a) * 0.26], [0, 0.32, 0], 0.018, GRAFIT)
    s.ico(0, 0.33, 0, 0.05, STAL, {detail: 1})
    const t = nowy(0.6)
    t.cylinder(0, -0.2, 0, 0.085, 0.46, '#f4f6f8', {sides: 12})
      .cylinder(0, 0.22, 0, 0.105, 0.09, '#2f5fa0', {sides: 12})
      .cylinder(0, -0.22, 0, 0.09, 0.04, '#2f5fa0', {sides: 12})
    t.as({gloss: 1}, q => q.cylinder(0, 0.306, 0, 0.09, 0.006, '#23304a', {sides: 12}))
    t.box(0.1, -0.16, 0, 0.06, 0.05, 0.05, GRAFIT, {bottom: true}).cylinder(0, 0, 0.11, 0.02, 0.18, '#2f5fa0', {sides: 7})
    s.add(turned(t, 0.25, 0, -0.75), 0, 0.42, 0)
    return s.as({neon: 1}, q => {
      for (const [x, y, k] of [
        [0.36, 0.6, 0.03],
        [0.22, 0.68, 0.02],
        [0.4, 0.45, 0.016]
      ] as const)
        q.ico(x, y, 0, k, '#ffe89a')
    })
  },
  notes: () => {
    const s = nowy(0.15)
    const n = nowy(0.15)
    n.box(0, 0, 0, 0.3, 0.38, 0.05, '#2f3f6a').box(0.008, 0.012, 0.004, 0.29, 0.356, 0.05, '#fbf6e4')
    n.box(0, 0, 0.028, 0.3, 0.38, 0.01, '#2f3f6a').box(0.0, 0.2, 0.036, 0.2, 0.09, 0.004, ZLOTO)
    n.box(0.11, 0, 0.036, 0.022, 0.38, 0.006, CZERWONY)
    for (let i = 0; i < 6; i++) n.box(-0.15, 0.04 + i * 0.056, 0, 0.03, 0.02, 0.07, STAL, {bottom: true})
    s.add(turned(n, -0.18, 0.2), 0, 0, 0)
    // Kasownik
    s.as({gloss: 0.7}, q =>
      q
        .box(0.26, 0, 0.14, 0.05, 0.05, 0.17, STAL)
        .box(0.26, 0.09, 0.13, 0.05, 0.03, 0.15, STAL, {bottom: true})
        .box(0.26, 0.04, 0.05, 0.05, 0.07, 0.03, GRAFIT)
    )
    return s
  },
  encyklopedia: () => {
    const s = nowy(0.25)
    for (const [y, a, k] of [
      [0, 0.12, '#7a2f34'],
      [0.12, -0.1, '#2f5a4a'],
      [0.24, 0.2, '#33456a']
    ] as const) {
      const t = nowy(0.25)
      t.box(0, 0, 0, 0.46, 0.115, 0.32, k).box(0.012, 0.016, 0.01, 0.448, 0.083, 0.322, '#fbf3df')
      t.box(-0.228, 0, 0, 0.02, 0.115, 0.32, shade(k, 0.8)).box(-0.24, 0.03, 0, 0.004, 0.05, 0.2, ZLOTO)
      s.add(t, 0, y, 0, a)
    }
    // Rozłożona na wierzchu, z okularami
    for (const m of [-1, 1])
      s.add(turned(nowy().box(m * 0.1, 0, 0, 0.2, 0.012, 0.26, '#fffdf4', {bottom: true}), 0, 0, m * 0.18), 0, 0.37, 0)
    s.as({gloss: 0.8}, q => {
      for (const m of [-1, 1]) obwarzanek(q, m * 0.06, 0.45, 0.06, 0.045, 0.009, () => GRAFIT, 9, 4)
    })
    return s
  },
  dyplom: () => {
    const s = nowy(0.15)
    const d = nowy(0.15)
    d.box(0, 0, 0, 0.52, 0.38, 0.03, '#c98a2a').box(0, 0.025, 0.004, 0.47, 0.33, 0.03, '#fbf3dc')
    napis(d, 0, 0.27, 0.02, 'MGR', 0.09, '#7a2f34', 0.35)
    for (const [y, w] of [
      [0.17, 0.32],
      [0.13, 0.26]
    ] as const)
      d.box(0, y, 0.02, w, 0.014, 0.004, '#a89a84', {bottom: true})
    d.barrel(0.15, 0.09, 0.028, 0.045, 0.02, CZERWONY, {along: 'z', sides: 10})
      .box(0.135, 0.0, 0.026, 0.022, 0.07, 0.008, CZERWONY)
      .box(0.17, 0.01, 0.026, 0.022, 0.06, 0.008, CZERWONY)
    s.add(turned(d, -0.2), 0, 0.02, 0)
    // Biret
    s.box(-0.17, 0.41, -0.06, 0.13, 0.06, 0.13, '#23262e')
    s.add(turned(nowy().box(0, 0, 0, 0.24, 0.018, 0.24, '#23262e', {top: '#33363f'}), 0, 0.5), -0.17, 0.47, -0.06)
    return s.tube(
      [
        [-0.17, 0.49, -0.06],
        [-0.05, 0.48, 0.02],
        [-0.04, 0.39, 0.04]
      ],
      0.008,
      ZLOTO
    )
  },
  robaki: () => {
    const s = nowy(0.35)
    s.cylinder(0, 0, 0, 0.23, 0.13, '#f4f6f8', {sides: 13, r2: 0.25, top: '#4a3222'})
    s.lathe(
      0,
      0.04,
      0,
      [
        [0.243, 0],
        [0.249, 0.05]
      ],
      '#3f9a4a',
      13
    )
    for (const [i, a] of [0.2, 1.3, 2.5, 3.7, 4.9].entries()) {
      const r = nowy(0.5).tube(
        Array.from({length: 6}, (_, k): Vec => [k * 0.035 - 0.08, 0.04 + sin(k * 1.3 + i) * 0.04, cos(k * 1.4) * 0.03]),
        0.024,
        i % 2 ? '#e88a9a' : '#d8707f',
        {sides: 6, r2: 0.014}
      )
      s.add(r, cos(a) * 0.11, 0.13, sin(a) * 0.11, a)
    }
    // Jeden wygląda, dokąd jedziemy
    s.tube(
      [
        [0, 0.13, 0],
        [0.03, 0.26, 0.02],
        [0, 0.37, 0.04]
      ],
      0.034,
      '#e88a9a',
      {sides: 7}
    ).ico(0, 0.385, 0.045, 0.036, '#e88a9a', {detail: 1})
    oczy(s, 0, 0.395, 0.078, 0.014, 0.01)
    return s.add(turned(nowy(0.4).cylinder(0, 0, 0, 0.25, 0.03, '#3f9a4a', {sides: 13}), -1.15), 0, 0.235, -0.27)
  },
  echosonda: () => {
    const s = nowy(0.35)
    s.box(0, 0, 0, 0.2, 0.05, 0.16, GRAFIT).cylinder(0, 0.05, 0, 0.03, 0.09, STAL, {sides: 7})
    const e = nowy(0.35)
    e.bevel(0, 0, 0, 0.5, 0.36, 0.08, '#2a2d38', {r: 0.03, bottom: true})
    e.as({neon: 0.7}, q => {
      q.box(-0.04, 0.05, 0.041, 0.36, 0.26, 0.004, '#0f3a5a', {bottom: true}).box(-0.04, 0.05, 0.044, 0.36, 0.06, 0.004, '#c98a3a', {
        bottom: true
      })
      for (const [x, y, k] of [
        [-0.1, 0.2, 1],
        [0.04, 0.15, 1.5]
      ] as const)
        q.box(x, y, 0.047, 0.07 * k, 0.03 * k, 0.004, '#8affc0', {bottom: true}).tri(
          [x - 0.03 * k, y + 0.015 * k, 0.05],
          [x - 0.065 * k, y - 0.01, 0.05],
          [x - 0.065 * k, y + 0.04 * k, 0.05],
          '#8affc0'
        )
    })
    for (const [y, k] of [
      [0.24, CZERWONY],
      [0.17, ZLOTO],
      [0.1, '#3f9a4a']
    ] as const)
      e.barrel(0.2, y, 0.044, 0.022, 0.014, k, {along: 'z', sides: 7})
    return s.add(turned(e, -0.2), 0, 0.12, 0)
  },
  wykrywacz: () => {
    const s = nowy(0.35)
    s.lathe(
      0.22,
      0.03,
      0.06,
      [
        [0.17, 0],
        [0.18, 0.02],
        [0.14, 0.035],
        [0.09, 0.02],
        [0.09, 0]
      ],
      ['#23262e', '#3a3f4a', '#2f3540', '#23262e'],
      13
    )
    s.box(0.22, 0.04, 0.06, 0.24, 0.02, 0.05, '#23262e')
    beam(s, [0.22, 0.06, 0.06], [-0.24, 0.56, -0.05], 0.03, 0.03, STAL, {caps: true})
    s.bevel(-0.13, 0.42, -0.03, 0.14, 0.09, 0.1, '#f0b41c', {r: 0.02, bottom: true})
    s.as({neon: 0.9}, q => q.box(-0.13, 0.512, -0.03, 0.08, 0.006, 0.06, '#8affa0'))
    s.tube(
      [
        [-0.18, 0.5, -0.04],
        [-0.16, 0.58, -0.04],
        [-0.09, 0.56, -0.03]
      ],
      0.016,
      GRAFIT
    )
    // Kapsel, a może jednak nie kapsel
    s.lathe(
      -0.12,
      0,
      0.18,
      [
        [0.11, 0],
        [0.07, 0.04],
        [0, 0.05]
      ],
      '#8a6a42',
      8
    )
    return s.as({gloss: 0.9, neon: 0.25}, q =>
      q.add(
        turned(nowy(0.9).look({neon: 0.25, season: 'czysty'}).cylinder(0, 0, 0, 0.055, 0.016, ZLOTO, {sides: 10}), 0.9),
        -0.12,
        0.08,
        0.18
      )
    )
  },
  namiot: () => {
    const s = nowy(0.15)
    const [a, h, l] = [0.27, 0.36, 0.24]
    const f = (x: number, y: number, z: number): Vec => [x, y, z]
    s.quad(f(-a, 0, l), f(-a, 0, -l), f(0, h, -l), f(0, h, l), '#e8702a').quad(f(a, 0, -l), f(a, 0, l), f(0, h, l), f(0, h, -l), '#f0853a')
    s.quad(f(-a, 0, -l), f(-a, 0, l), f(0, h - 0.01, l), f(0, h - 0.01, -l), '#8a3f14').quad(
      f(a, 0, l),
      f(a, 0, -l),
      f(0, h - 0.01, -l),
      f(0, h - 0.01, l),
      '#8a3f14'
    )
    s.tri(f(a, 0, -l), f(-a, 0, -l), f(0, h, -l), '#d85f1f')
    // Odchylone poły, a w środku śpiwór i nogi drugiej osoby
    s.tri(f(-a, 0, l), f(-0.1, 0, l + 0.05), f(0, h, l), '#ffa35a').tri(f(0.1, 0, l + 0.05), f(a, 0, l), f(0, h, l), '#ffa35a')
    s.bevel(0, 0, 0.02, 0.2, 0.08, 0.42, '#3f78a8', {r: 0.03}).ico(0, 0.1, -0.12, 0.05, '#e0b080')
    for (const x of [-0.045, 0.045]) s.bevel(x, 0, 0.32, 0.05, 0.09, 0.09, '#f2f2ec', {r: 0.02})
    for (const [x, z] of [
      [-0.4, 0.3],
      [0.4, 0.3],
      [-0.4, -0.3],
      [0.4, -0.3]
    ] as const)
      s.tube(
        [
          [0, h, z * 0.8],
          [x, 0.01, z]
        ],
        0.006,
        KREM,
        {sides: 3}
      ).box(x, 0, z, 0.02, 0.05, 0.02, DREWNO)
    return s
  },
  lina: () => {
    const s = nowy(0.15)
    for (let i = 0; i < 4; i++) {
      const r = nowy(0.15)
      obwarzanek(r, 0, 0, 0, 0.21 - (i % 2) * 0.02, 0.042, k => ((k + i) % 2 ? '#d8b070' : '#c49a58'), 14, 5)
      s.add(turned(r, -PI / 2), 0, 0.042 + i * 0.07, 0, i)
    }
    s.tube(
      [
        [0.2, 0.3, 0.05],
        [0.33, 0.25, 0.12],
        [0.35, 0.09, 0.18],
        [0.3, 0.05, 0.2]
      ],
      0.034,
      '#d8b070',
      {sides: 6}
    )
    const h = nowy(0.85)
    obwarzanek(h, 0, 0, 0, 0.075, 0.022, () => STAL, 9, 5, 4.6)
    return s.add(turned(h, -0.3, 0, 0.6), 0.3, 0.12, 0.22)
  },
  apteczka: () => {
    const s = nowy(0.3)
    s.bevel(0, 0, 0, 0.5, 0.36, 0.2, '#f4f6f8', {r: 0.04}).box(0, 0.16, 0, 0.504, 0.02, 0.204, '#b8c0ca')
    s.box(0, 0.09, 0.102, 0.07, 0.2, 0.008, CZERWONY).box(0, 0.155, 0.102, 0.2, 0.07, 0.008, CZERWONY)
    obwarzanek(s, 0, 0.35, 0, 0.085, 0.02, () => CZERWONY, 8, 5, PI)
    for (const x of [-0.17, 0.17]) s.box(x, 0.14, 0.104, 0.045, 0.055, 0.014, '#8f9aa5')
    // Plaster w dinozaury
    return s.add(
      turned(nowy().bevel(0, 0, 0, 0.17, 0.02, 0.06, '#8fc05a', {r: 0.01}).box(0, 0.02, 0, 0.055, 0.004, 0.045, '#e4f0c8'), 0, 0.5),
      0.17,
      0,
      0.2
    )
  },
  polisa: () => {
    const s = nowy(0.1)
    const p = nowy(0.1)
    p.box(0, 0, -0.01, 0.34, 0.46, 0.024, '#e4dccb').box(0, 0.005, 0.006, 0.33, 0.45, 0.012, '#fffdf6')
    napis(p, 0, 0.385, 0.014, 'POLISA', 0.055, '#2f5a8a', 0.26)
    for (let i = 0; i < 6; i++) p.box(-0.02, 0.32 - i * 0.032, 0.014, 0.26 - (i % 3) * 0.04, 0.01, 0.003, '#b8b0a0', {bottom: true})
    // Gwiazdka z drobnym drukiem i parasol ochronny
    p.barrel(0.1, 0.07, 0.018, 0.045, 0.012, CZERWONY, {along: 'z', sides: 11, cap: '#e85a4a'})
    s.add(turned(p, -0.16), -0.06, 0.01, 0)
    const u = nowy(0.3)
    for (let i = 0; i < 8; i++) {
      const v = (k: number): Vec => [cos((k / 8) * TAU) * 0.2, 0, -sin((k / 8) * TAU) * 0.2]
      u.tri(v(i), v(i + 1), [0, 0.13, 0], i % 2 ? '#2f86b8' : '#f4f6f8').tri(v(i + 1), v(i), [0, 0.12, 0], '#1f5a80')
    }
    u.cylinder(0, -0.24, 0, 0.01, 0.36, GRAFIT, {sides: 5})
    return s.add(turned(u, 0.25, 0, -0.35), 0.17, 0.31, 0.14)
  }
}

/** Trawa w taczce */
function listki(s: Shape, x: number, y: number): Shape {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05
    s.tri([x + 0.02, y, 0], [x - 0.02, y, 0.01], [x + cos(a) * 0.07, y + 0.13, sin(a) * 0.07], '#6fa53c').tri(
      [x - 0.02, y, 0.01],
      [x + 0.02, y, 0],
      [x + cos(a) * 0.07, y + 0.13, sin(a) * 0.07],
      '#5f9a3f'
    )
  }
  return s
}
