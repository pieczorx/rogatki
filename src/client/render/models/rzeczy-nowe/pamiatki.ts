import {Shape, shade, type Vec} from '../../kit.ts'
import {gwiazda, obwarzanek} from '../budynki/uslugi/klocki.ts'
import {beam, stick, turned} from '../tools.ts'
import {
  cokol,
  cos,
  CZERWONY,
  DREWNO,
  GRAFIT,
  KREM,
  kula,
  napis,
  nowy,
  oczy,
  PI,
  plaska,
  posypka,
  sin,
  STAL,
  TAU,
  ZLOTO,
  ZLOTO_C
} from './klocki.ts'

/** Jamnik w dowolnym kolorze i materiale */
function jamnik(s: Shape, kolor: string, uszy: string, dl = 0.5): Shape {
  s.bevel(0, 0.09, 0, dl, 0.14, 0.15, kolor, {r: 0.05, bottom: true})
  for (const x of [-dl * 0.4, dl * 0.36]) for (const z of [-0.045, 0.045]) s.bevel(x, 0, z, 0.06, 0.12, 0.055, kolor, {r: 0.02})
  s.ico(dl * 0.52, 0.29, 0, 0.09, kolor, {detail: 1})
    .bevel(dl * 0.52 + 0.1, 0.24, 0, 0.14, 0.07, 0.08, kolor, {r: 0.025, bottom: true})
    .ico(dl * 0.52 + 0.175, 0.3, 0, 0.022, '#1f2230')
  s.tube(
    [
      [dl * 0.4, 0.17, 0],
      [dl * 0.5, 0.26, 0]
    ],
    0.06,
    kolor,
    {sides: 7}
  )
  for (const m of [-1, 1])
    s.ico(dl * 0.5, 0.24, m * 0.085, 0.052, uszy, {squash: 1.6}).box(dl * 0.52 + 0.07, 0.31, m * 0.04, 0.018, 0.024, 0.014, '#1f2230', {
      bottom: true
    })
  return s.tube(
    [
      [-dl * 0.48, 0.18, 0],
      [-dl * 0.6, 0.27, 0],
      [-dl * 0.6, 0.35, 0]
    ],
    0.022,
    kolor,
    {sides: 6, r2: 0.008}
  )
}

export const PAMIATKI: Record<string, () => Shape> = {
  pocztowka: () => {
    const s = nowy(0.2)
    const p = nowy(0.2)
    p.box(0, 0, 0, 0.56, 0.38, 0.02, '#fffdf6').box(0, 0.02, 0.006, 0.52, 0.34, 0.012, '#8accec')
    p.box(0, 0.02, 0.013, 0.52, 0.12, 0.004, '#7fae45').barrel(0.17, 0.28, 0.014, 0.045, 0.006, '#ffd24a', {along: 'z', sides: 11})
    // Tory uciekające w dal i rogatka
    p.quad([-0.14, 0.022, 0.0185], [0.02, 0.022, 0.0185], [-0.03, 0.14, 0.0185], [-0.06, 0.14, 0.0185], '#6a5a4a')
    for (let i = 0; i < 5; i++) p.box(-0.055, 0.03 + i * 0.022, 0.02, 0.13 - i * 0.022, 0.008, 0.003, '#c3ccd8', {bottom: true})
    for (let i = 0; i < 5; i++)
      p.add(
        turned(nowy().box(0.03 + i * 0.055, 0, 0, 0.055, 0.024, 0.008, i % 2 ? '#ffffff' : CZERWONY, {bottom: true}), 0, 0, 0.35),
        0.0,
        0.1,
        0.024
      )
    p.box(0, 0.05, 0.024, 0.03, 0.08, 0.012, '#6b7280')
    s.add(turned(p, -0.22), 0, 0.01, 0.04)
    return s.add(turned(nowy().box(0, 0, 0, 0.3, 0.3, 0.012, '#e4dccb'), 0.45), 0, 0, -0.14)
  },
  'bilet-stary': () => {
    const s = nowy(0.05)
    const b = nowy(0.05)
    b.add(
      plaska(
        [
          [-0.3, 0],
          [0.3, 0],
          [0.3, 0.1],
          [0.27, 0.13],
          [0.3, 0.16],
          [0.3, 0.26],
          [-0.3, 0.26],
          [-0.3, 0.16],
          [-0.27, 0.13],
          [-0.3, 0.1]
        ],
        0.03,
        '#e8cf9a',
        '#c9a868'
      )
    )
    napis(b, -0.04, 0.17, 0.016, 'BILET', 0.085, '#7a3a24', 0.34)
    b.box(-0.04, 0.055, 0.016, 0.34, 0.012, 0.004, '#a8703a').box(-0.07, 0.03, 0.016, 0.28, 0.012, 0.004, '#a8703a')
    for (const [x, y] of [
      [0.21, 0.19],
      [0.24, 0.07]
    ] as const)
      b.barrel(x, y, 0.014, 0.026, 0.008, '#4a3a2a', {along: 'z', sides: 9})
    return s.add(turned(b, -0.2, 0, 0.12), 0.0, 0.05, 0)
  },
  'muszla-szum': () => {
    const s = nowy(0.45)
    const n = 9
    const p = (i: number, r: number, z: number): Vec => {
      const a = PI * (0.12 + (i / n) * 0.76)
      return [cos(a) * r, 0.03 + sin(a) * r, z]
    }
    for (let i = 0; i < n; i++) {
      const k = i % 2 ? '#f7b8a0' : '#fbd4c0'
      const z = (j: number): number => 0.07 + (j % 2) * 0.03
      s.quad(p(i, 0.08, 0.05), p(i, 0.4, z(i)), p(i + 1, 0.4, z(i + 1)), p(i + 1, 0.08, 0.05), k)
      s.quad(p(i + 1, 0.08, -0.02), p(i + 1, 0.4, -0.02), p(i, 0.4, -0.02), p(i, 0.08, -0.02), '#e8a088')
      s.quad(p(i, 0.4, z(i)), p(i, 0.4, -0.02), p(i + 1, 0.4, -0.02), p(i + 1, 0.4, z(i + 1)), '#fff0e4')
    }
    s.ico(0, 0.07, 0.02, 0.1, '#f0a088', {squash: 0.7, detail: 1})
    s.cylinder(0, 0, 0.02, 0.24, 0.025, '#ecd9a4', {sides: 11})
    s.as({neon: 0.3}, q => {
      for (const r of [0.05, 0.09]) obwarzanek(q, 0.38, 0.28, 0.05, r, 0.008, () => '#5fb8d8', 6, 4, 1.4)
    })
    return s
  },
  'kubek-szef': () => {
    const s = nowy(0.55)
    s.cylinder(0, 0, 0, 0.17, 0.33, '#ffffff', {sides: 13, top: '#4a2818'}).lathe(
      0,
      0.33,
      0,
      [
        [0.17, 0],
        [0.17, 0.02],
        [0.15, 0.02]
      ],
      '#ffffff',
      13
    )
    obwarzanek(s, 0.2, 0.17, 0, 0.085, 0.024, () => '#ffffff', 10, 5)
    napis(s, 0, 0.13, 0.172, 'SZEF', 0.08, '#2f5a8a', 0.24)
    s.add(plaska(gwiazda(0.055), 0.012, ZLOTO), 0, 0.26, 0.17)
    // Krawat, bo to jednak szef
    return s.add(
      plaska(
        [
          [-0.02, 0.0],
          [0.02, 0],
          [0.03, -0.07],
          [0, -0.1],
          [-0.03, -0.07]
        ],
        0.014,
        CZERWONY
      ),
      -0.1,
      0.33,
      0.14
    )
  },
  'dzwonek-owcy': () => {
    const s = nowy(0.7)
    s.lathe(
      0,
      0.04,
      0,
      [
        [0.2, 0],
        [0.18, 0.05],
        [0.13, 0.22],
        [0.08, 0.28],
        [0, 0.29]
      ],
      ['#b87a1f', '#d8982f', '#e8b04a', '#d8982f'],
      12
    )
    s.lathe(
      0,
      0.09,
      0,
      [
        [0.186, 0],
        [0.18, 0.025]
      ],
      '#a8641a',
      12
    )
    s.ico(0.03, 0.04, 0, 0.055, GRAFIT, {detail: 1})
    obwarzanek(s, 0, 0.36, 0, 0.05, 0.016, () => '#a8641a', 9, 5)
    s.look({gloss: 0.05})
    obwarzanek(s, 0, 0.5, 0, 0.13, 0.022, i => (i % 4 ? '#7a4a2a' : '#5f9a3f'), 12, 5)
    for (const [x, y, z] of [
      [-0.26, 0.05, 0.12],
      [-0.2, 0.1, 0.14],
      [-0.31, 0.1, 0.1]
    ] as const)
      s.ico(x, y, z, 0.055, '#fbf8f0', {detail: 1})
    return s
  },
  krasnal: () => {
    const s = nowy(0.45)
    s.bevel(0, 0.0, 0, 0.13, 0.05, 0.14, '#5a3a22', {r: 0.02})
    s.lathe(
      0,
      0.04,
      0,
      [
        [0.11, 0],
        [0.13, 0.05],
        [0.12, 0.15],
        [0.07, 0.22]
      ],
      ['#2f6fb0', '#3a7cc0', '#2f6fb0'],
      10
    )
    s.box(0, 0.12, 0, 0.255, 0.03, 0.25, '#33363f', {taper: 0.98}).box(0, 0.115, 0.125, 0.05, 0.04, 0.012, ZLOTO)
    kula(s, 0, 0.3, 0, 0.085, '#f0c09a').ico(0, 0.29, 0.085, 0.026, '#e89a80')
    s.add(
      turned(
        nowy().lathe(
          0,
          0,
          0,
          [
            [0, 0],
            [0.05, 0.08],
            [0.085, 0.16]
          ],
          '#ffffff',
          8
        ),
        0.3
      ),
      0,
      0.13,
      0.05
    )
    s.lathe(
      0,
      0.335,
      0,
      [
        [0.1, 0],
        [0.085, 0.05],
        [0.04, 0.17],
        [0, 0.26]
      ],
      [CZERWONY, '#e04a3a', CZERWONY],
      9
    )
    oczy(s, 0, 0.325, 0.078, 0.032, 0.012)
    // Łopatka i muchomor
    s.cylinder(0.17, 0, 0.05, 0.01, 0.28, DREWNO, {sides: 5}).box(0.17, 0.0, 0.05, 0.07, 0.09, 0.012, STAL)
    s.cylinder(-0.2, 0, 0.06, 0.025, 0.07, '#fbf6ea', {sides: 7}).lathe(
      -0.2,
      0.06,
      0.06,
      [
        [0.07, 0],
        [0.05, 0.045],
        [0, 0.06]
      ],
      CZERWONY,
      9
    )
    return posypka(s, 4, 0.04, () => 0.1, ['#ffffff'], 0.02, -0.2, 0.06)
  },
  matrioszka: () => {
    const s = nowy(0.6)
    const lala = (k: number, c: string, f: string): Shape => {
      const q = nowy(0.6)
      q.lathe(
        0,
        0,
        0,
        [
          [0.11, 0],
          [0.155, 0.08],
          [0.14, 0.2],
          [0.095, 0.29],
          [0.105, 0.36],
          [0, 0.45]
        ],
        [c, c, shade(c, 1.1), f, f],
        10
      )
      q.barrel(0, 0.35, 0.085, 0.066, 0.03, '#f7d8b8', {along: 'z', sides: 11})
      oczy(q, 0, 0.365, 0.1, 0.026, 0.01)
      q.box(0, 0.325, 0.101, 0.024, 0.01, 0.006, CZERWONY)
        .box(-0.04, 0.335, 0.1, 0.02, 0.014, 0.004, '#f4a0a0')
        .box(0.04, 0.335, 0.1, 0.02, 0.014, 0.004, '#f4a0a0')
      for (let i = 0; i < 5; i++) q.ico(cos(i * 1.257) * 0.045, 0.14 + sin(i * 1.257) * 0.045, 0.145, 0.024, '#ffd24a')
      q.ico(0, 0.14, 0.152, 0.022, CZERWONY)
      const r = nowy()
      return r.add(q, 0, 0, 0, 0, k)
    }
    s.add(lala(1.05, '#d8342a', '#f0b41c'), -0.17, 0, -0.03)
    s.add(lala(0.75, '#2f7ab0', '#e85a80'), 0.09, 0, 0.02)
    return s.add(lala(0.48, '#3f9a4a', '#f0801f'), 0.27, 0, 0.06)
  },
  'wieza-mini': () => {
    const s = nowy(0.6)
    const c = '#8a6a4a'
    cokol(s, '#4a4f5a', 0.4)
    const n = (y: number): number => 0.17 * Math.exp(-y * 4.2) + 0.012
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const [a, b] = [i * 0.075, (i + 1) * 0.075]
          beam(s, [x * n(a), 0.07 + a, z * n(a)], [x * n(b), 0.07 + b, z * n(b)], 0.035 - i * 0.003, 0.035 - i * 0.003, c)
        }
    for (const y of [0.09, 0.22]) s.box(0, 0.07 + y, 0, n(y) * 2 + 0.05, 0.024, n(y) * 2 + 0.05, shade(c, 1.2), {bottom: true})
    for (let i = 0; i < 4; i++)
      s.add(
        obwarzanek(nowy(0.6), 0, 0.075, 0.13, 0.085, 0.012, () => c, 7, 4, PI),
        0,
        0,
        0,
        (i * PI) / 2
      )
    s.box(0, 0.5, 0, 0.05, 0.03, 0.05, shade(c, 1.2)).cylinder(0, 0.53, 0, 0.01, 0.11, c, {sides: 5})
    // Beret, żeby nikt nie miał wątpliwości
    return s.lathe(
      0.03,
      0.6,
      0,
      [
        [0.06, 0],
        [0.08, 0.02],
        [0.05, 0.045],
        [0, 0.05]
      ],
      '#c9342e',
      10
    )
  },
  ciupaga: () => {
    const s = nowy(0.35)
    const c = nowy(0.35)
    c.cylinder(0, 0, 0, 0.02, 0.62, '#a8703a', {sides: 7}).cylinder(0, -0.03, 0, 0.012, 0.04, STAL, {sides: 5})
    for (const y of [0.12, 0.22, 0.32]) c.cylinder(0, y, 0, 0.023, 0.02, '#6b3f22', {sides: 7})
    c.as({gloss: 0.8}, q => {
      q.box(-0.02, 0.56, 0, 0.16, 0.06, 0.045, ZLOTO, {bottom: true})
      q.add(
        plaska(
          [
            [0, -0.03],
            [0.1, -0.08],
            [0.12, 0],
            [0.1, 0.08],
            [0, 0.035]
          ],
          0.024,
          '#dfe5ec',
          STAL,
          0.8
        ),
        0.05,
        0.59,
        0
      )
    })
    // Termometr i góralska wstążka
    c.box(0, 0.38, 0.025, 0.035, 0.13, 0.01, '#fffdf6').box(0, 0.39, 0.032, 0.008, 0.07, 0.004, CZERWONY)
    s.add(turned(c, 0, 0, -0.55), -0.18, 0.04, 0)
    s.lathe(
      -0.05,
      0,
      0.13,
      [
        [0.09, 0],
        [0.07, 0.05],
        [0.03, 0.1],
        [0, 0.13]
      ],
      ['#8f9aa5', '#a8b2bc', '#ffffff'],
      6
    )
    return s.lathe(
      0.09,
      0,
      0.15,
      [
        [0.07, 0],
        [0.04, 0.05],
        [0, 0.09]
      ],
      ['#8f9aa5', '#ffffff'],
      6
    )
  },
  globus: () => {
    const s = nowy(0.55)
    s.cylinder(0, 0, 0, 0.15, 0.03, '#6b3f22', {sides: 13, r2: 0.12}).cylinder(0, 0.03, 0, 0.022, 0.07, ZLOTO, {sides: 7})
    kula(s, 0, 0.29, 0, 0.18, '#3f8ec4')
    // Polska na całą półkulę, z przodu i z tyłu
    const PL: [number, number][] = [
      [-0.11, 0.07],
      [-0.1, -0.03],
      [-0.06, -0.08],
      [0.02, -0.11],
      [0.09, -0.1],
      [0.11, -0.03],
      [0.1, 0.06],
      [0.03, 0.09],
      [-0.03, 0.1]
    ]
    for (const t of [0, PI])
      s.add(
        nowy(0.4)
          .add(
            plaska(
              PL.map(([x, y]) => [x, y]),
              0.05,
              '#f7f5ee',
              '#dcd8cc'
            )
          )
          .add(
            plaska(
              PL.filter(([, y]) => y < 0.02).concat([
                [0.106, 0],
                [-0.105, 0]
              ]),
              0.056,
              '#d8342a',
              '#b8241f'
            )
          ),
        sin(t) * 0.16,
        0.29,
        cos(t) * 0.16,
        t
      )
    obwarzanek(s, 0, 0.29, 0, 0.21, 0.012, () => ZLOTO, 12, 4, PI * 1.05)
    return s.ico(0, 0.5, 0, 0.022, ZLOTO)
  },
  koziolki: () => {
    const s = nowy(0.3)
    s.bevel(0, 0, 0, 0.56, 0.08, 0.22, '#3f7a6a', {r: 0.02, top: '#5fa08a'})
    for (const m of [-1, 1]) {
      const k = nowy(0.25)
      const c = m > 0 ? '#fbf6ea' : '#a8784a'
      k.bevel(0, 0.1, 0, 0.17, 0.11, 0.1, c, {r: 0.03, bottom: true})
      for (const x of [-0.055, 0.055]) for (const z of [-0.03, 0.03]) k.box(x, 0, z, 0.026, 0.12, 0.026, shade(c, 0.85))
      k.tube(
        [
          [0.07, 0.17, 0],
          [0.12, 0.23, 0]
        ],
        0.036,
        c,
        {sides: 6}
      ).bevel(0.145, 0.2, 0, 0.1, 0.06, 0.06, c, {r: 0.02, bottom: true})
      for (const z of [-0.02, 0.02])
        k.tube(
          [
            [0.12, 0.26, z],
            [0.09, 0.33, z * 1.6],
            [0.04, 0.34, z * 2]
          ],
          0.012,
          '#6b4a2a',
          {sides: 5, r2: 0.005}
        )
      k.box(0.17, 0.16, 0, 0.025, 0.045, 0.016, '#e4dcc8', {bottom: true}).box(0.15, 0.235, 0.032, 0.012, 0.014, 0.004, '#1f2230', {
        bottom: true
      })
      // Sprężyna pod kopytami
      for (let i = 0; i < 3; i++) s.cylinder(-m * 0.15, 0.08 + i * 0.03, 0, 0.04, 0.012, STAL, {sides: 8})
      s.add(k, -m * 0.145, 0.165, 0, m > 0 ? 0 : PI)
    }
    return s.as({neon: 0.8}, q => q.add(plaska(gwiazda(0.05, 6), 0.012, '#ffd24a'), 0, 0.47, 0))
  },
  'jamnik-szkatulka': () => {
    const s = jamnik(nowy(0.25), '#a8602f', '#6b3a1e', 0.54)
    for (let i = 0; i < 7; i++) {
      const x = -0.2 + i * 0.062
      s.add(
        turned(
          nowy(0.2)
            .cylinder(0, 0, 0, 0.014, 0.2, ['#f0b41c', '#3f78c0', CZERWONY, '#3f9a4a'][i % 4]!, {sides: 6})
            .cylinder(0, 0.2, 0, 0.014, 0.04, '#f0d8b0', {sides: 6, r2: 0.002}),
          0,
          0,
          ((i % 3) - 1) * 0.12
        ),
        x,
        0.21,
        (i % 2) * 0.03 - 0.015
      )
    }
    return s.box(-0.02, 0.228, 0, 0.44, 0.008, 0.09, '#5a3018')
  },
  'smok-fontanna': () => {
    const s = nowy(0.4)
    const z = '#5a8a4a'
    s.ico(0, 0.07, 0, 0.2, '#b0a89a', {squash: 0.4, jag: 0.12, seed: 3, detail: 1})
    s.lathe(
      0,
      0.06,
      0,
      [
        [0.13, 0],
        [0.14, 0.08],
        [0.09, 0.2],
        [0.05, 0.3]
      ],
      [z, shade(z, 1.08), z],
      9
    )
    s.box(0.07, 0.08, 0, 0.09, 0.18, 0.12, '#d8cc8a', {taper: 0.6})
    s.tube(
      [
        [0, 0.33, 0],
        [0.03, 0.44, 0]
      ],
      0.055,
      z,
      {sides: 7}
    ).bevel(0.08, 0.42, 0, 0.18, 0.08, 0.1, z, {r: 0.03, bottom: true})
    for (const m of [-1, 1]) {
      s.tri([-0.02, 0.3, m * 0.05], [-0.2, 0.46, m * 0.28], [-0.14, 0.2, m * 0.16], shade(z, 0.8)).tri(
        [-0.2, 0.46, m * 0.28],
        [-0.02, 0.3, m * 0.05],
        [-0.14, 0.2, m * 0.16],
        shade(z, 0.8)
      )
      s.box(0.06, 0.49, m * 0.04, 0.03, 0.035, 0.02, '#ffe08a').tube(
        [
          [0.0, 0.48, m * 0.03],
          [-0.05, 0.56, m * 0.04]
        ],
        0.014,
        '#d8cc8a',
        {sides: 5, r2: 0.003}
      )
      s.tube(
        [
          [0.08, 0.24, m * 0.09],
          [0.16, 0.24, m * 0.09]
        ],
        0.02,
        z
      )
    }
    s.tube(
      [
        [-0.1, 0.1, 0],
        [-0.24, 0.08, 0.05],
        [-0.28, 0.15, 0.08]
      ],
      0.045,
      z,
      {sides: 6, r2: 0.008}
    )
    return s.as({neon: 1}, q =>
      q.add(
        turned(
          new Shape().look({neon: 1, season: 'czysty'}).cylinder(0, 0, 0, 0.02, 0.17, '#ff8a2a', {sides: 7, r2: 0.055, top: '#ffd24a'}),
          0,
          0,
          -1.35
        ),
        0.16,
        0.45,
        0
      )
    )
  },
  'ryba-spiewa': () => {
    const s = nowy(0.35)
    const t = nowy(0.3)
    t.add(
      plaska(
        [
          [-0.33, 0],
          [0.33, 0],
          [0.36, 0.05],
          [0.36, 0.24],
          [0.33, 0.29],
          [-0.33, 0.29],
          [-0.36, 0.24],
          [-0.36, 0.05]
        ],
        0.04,
        '#8a5a34',
        '#5a3820',
        0.3
      )
    )
    const r = nowy(0.55)
    r.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.07, 0.05],
        [0.095, 0.18],
        [0.06, 0.33],
        [0.02, 0.41]
      ],
      ['#7f9a6a', '#8fae76', '#6f8f5a', '#5f7f4c'],
      9
    )
    r.box(0, 0.4, 0, 0.17, 0.1, 0.02, '#5f7f4c', {taper: 1.5, taperZ: 1})
    t.add(turned(r, 0, 0, -PI / 2), -0.22, 0.15, 0.08)
    // Głowa odwrócona do widowni, z otwartym pyskiem
    t.ico(-0.2, 0.17, 0.13, 0.085, '#8fae76', {detail: 1}).barrel(-0.2, 0.15, 0.205, 0.04, 0.02, '#c9574b', {along: 'z', sides: 9})
    for (const m of [-1, 1])
      t.ico(-0.2 + m * 0.05, 0.225, 0.17, 0.026, '#ffffff').box(-0.2 + m * 0.05, 0.215, 0.195, 0.014, 0.018, 0.006, '#1f2230')
    t.box(0.02, 0.22, 0.08, 0.13, 0.06, 0.016, '#5f7f4c', {taper: 0.5, taperZ: 1})
    s.add(turned(t, -0.2), 0, 0.06, 0)
    s.as({neon: 0.6}, q =>
      q
        .ico(-0.33, 0.44, 0.03, 0.026, '#ffd24a', {squash: 0.8})
        .box(-0.31, 0.44, 0.03, 0.01, 0.1, 0.01, '#ffd24a')
        .ico(-0.22, 0.5, 0.03, 0.026, '#ff7aa0', {squash: 0.8})
        .box(-0.2, 0.5, 0.03, 0.01, 0.1, 0.01, '#ff7aa0')
    )
    return s.barrel(0.24, 0.1, 0.05, 0.024, 0.03, CZERWONY, {along: 'z', sides: 8})
  },
  'ciuchcia-mini': () => {
    const s = nowy(0.85)
    cokol(s, '#4a2a1c', 0.56)
    s.look({gloss: 0.9})
    s.barrel(0.05, 0.22, 0, 0.085, 0.3, ZLOTO, {sides: 11, cap: '#ffe08a'})
      .box(-0.16, 0.13, 0, 0.14, 0.24, 0.19, ZLOTO_C)
      .box(-0.16, 0.37, 0, 0.18, 0.025, 0.23, ZLOTO, {bottom: true})
    s.box(0.0, 0.11, 0, 0.44, 0.03, 0.15, ZLOTO_C, {bottom: true})
      .cylinder(0.14, 0.28, 0, 0.026, 0.12, ZLOTO_C, {sides: 8, r2: 0.045, top: '#3a2a18'})
      .ico(0.03, 0.31, 0, 0.035, '#ffe08a')
    for (const x of [-0.16, -0.02, 0.12])
      for (const m of [-1, 1]) s.barrel(x, 0.12, m * 0.09, 0.055, 0.022, '#a8641a', {along: 'z', sides: 10, cap: ZLOTO})
    s.look({gloss: 0})
    for (const [x, y, r] of [
      [0.13, 0.45, 0.035],
      [0.08, 0.51, 0.05],
      [-0.02, 0.56, 0.06]
    ] as const)
      s.ico(x, y, 0, r, '#fbf8f0', {detail: 1})
    return s
  },
  totem: () => {
    const s = nowy(0.15)
    const maska = (y: number, c: string, o: string, zly: number): void => {
      s.cylinder(0, y, 0, 0.12, 0.17, c, {sides: 8, turn: PI / 8})
      for (const m of [-1, 1]) {
        s.box(m * 0.05, y + 0.095, 0.112, 0.05, 0.04, 0.014, '#ffffff', {bottom: true}).box(
          m * 0.05,
          y + 0.1,
          0.12,
          0.018,
          0.024,
          0.006,
          '#1f2230',
          {bottom: true}
        )
        s.add(turned(nowy().box(0, 0, 0, 0.065, 0.016, 0.02, '#1f2230', {bottom: true}), 0, 0, m * zly), m * 0.05, y + 0.145, 0.112)
      }
      s.box(0, y + 0.06, 0.125, 0.03, 0.05, 0.035, o, {bottom: true}).box(0, y + 0.022, 0.112, 0.1, 0.03, 0.014, '#7a1f1a', {bottom: true})
      for (const x of [-0.03, 0, 0.03]) s.box(x, y + 0.036, 0.12, 0.018, 0.014, 0.006, '#ffffff', {bottom: true})
    }
    s.cylinder(0, 0, 0, 0.15, 0.03, '#5a3820', {sides: 8})
    maska(0.03, '#b8452f', '#f0b41c', 0.3)
    maska(0.2, '#3f8a7a', '#e8c070', -0.3)
    maska(0.37, '#c98a3a', '#d8342a', 0.1)
    for (const m of [-1, 1])
      s.add(
        plaska(
          [
            [0, 0],
            [m * 0.22, 0.06],
            [m * 0.24, 0.13],
            [m * 0.1, 0.12],
            [0, 0.09]
          ]
            .map(([x, y]) => [x!, y!] as [number, number])
            .toSorted((a, b) => Math.atan2(a[1] - 0.06, a[0] - m * 0.11) - Math.atan2(b[1] - 0.06, b[0] - m * 0.11)),
          0.03,
          '#2f5a8a'
        ),
        m * 0.1,
        0.4,
        -0.02
      )
    return s.cylinder(0, 0.54, 0, 0.12, 0.05, '#6b3f22', {sides: 8, r2: 0.05, turn: PI / 8})
  },

  // --- Luksusy ---
  powietrze: () => {
    const s = nowy(0.75)
    s.cylinder(0, 0, 0, 0.16, 0.3, '#cfe8f7', {sides: 14})
      .cylinder(0, 0, 0, 0.165, 0.02, STAL, {sides: 14})
      .cylinder(0, 0.29, 0, 0.165, 0.025, STAL, {sides: 14, top: '#e4e9ee'})
    s.cylinder(0, 0.09, 0, 0.162, 0.03, '#2f6fa8', {sides: 14})
    s.add(
      plaska(
        [
          [-0.12, 0],
          [0.12, 0],
          [0.04, 0.12],
          [0.0, 0.07],
          [-0.05, 0.14]
        ],
        0.02,
        '#5f8ab0',
        '#3f6a90'
      ),
      0,
      0.12,
      0.155
    ).add(
      plaska(
        [
          [-0.075, 0.1],
          [-0.025, 0.1],
          [-0.05, 0.14]
        ],
        0.026,
        '#ffffff'
      ),
      0,
      0.12,
      0.156
    )
    obwarzanek(s, 0.03, 0.335, 0.02, 0.03, 0.009, () => STAL, 8, 4)
    s.look({gloss: 0})
    for (const [x, y, z, r] of [
      [0.2, 0.36, 0.05, 0.05],
      [0.27, 0.33, 0.04, 0.04],
      [-0.2, 0.42, 0, 0.055],
      [-0.12, 0.45, 0.02, 0.045]
    ] as const)
      s.ico(x, y, z, r, '#f4fbff', {detail: 1, squash: 0.7})
    return s
  },
  'mikrofon-zloty': () => {
    const s = nowy(0.95)
    const m = nowy(0.95)
    m.cylinder(0, 0, 0, 0.045, 0.36, ZLOTO_C, {sides: 10, r2: 0.065}).cylinder(0, 0.36, 0, 0.08, 0.05, '#ffe08a', {sides: 11})
    m.ico(0, 0.49, 0, 0.115, [ZLOTO, '#ffd86a', '#e0a02a'], {detail: 1}).lathe(
      0,
      0.475,
      0,
      [
        [0.118, 0],
        [0.118, 0.025]
      ],
      '#a8641a',
      12
    )
    m.box(0, 0.2, 0.055, 0.026, 0.05, 0.016, CZERWONY)
    s.add(turned(m, 0.1, 0, -0.6), -0.16, 0.1, 0)
    s.look({gloss: 0.2}).bevel(-0.1, 0, 0, 0.22, 0.1, 0.18, '#3b2a55', {r: 0.03, top: '#54407a'})
    return s.as({neon: 0.5}, q =>
      q
        .add(plaska(gwiazda(0.05, 4, 0.3), 0.01, '#fff3b0'), 0.26, 0.6, 0.05)
        .add(plaska(gwiazda(0.035, 4, 0.3), 0.01, '#fff3b0'), 0.0, 0.52, 0.06)
    )
  },
  'zloty-paczek': () => {
    const s = nowy(0.95)
    s.look({gloss: 0.3}).cylinder(0, 0, 0, 0.2, 0.06, '#5a1f3a', {sides: 13, r2: 0.17, top: '#7a2f50'})
    s.look({gloss: 0.95})
    s.lathe(
      0,
      0.06,
      0,
      [
        [0.1, 0],
        [0.2, 0.06],
        [0.21, 0.13],
        [0.15, 0.22],
        [0, 0.25]
      ],
      [ZLOTO_C, ZLOTO, '#ffd05a', '#ffe08a'],
      13
    )
    s.lathe(
      0,
      0.165,
      0,
      [
        [0.215, 0],
        [0.213, 0.022]
      ],
      '#fff0b8',
      13
    )
    s.look({gloss: 0.8, neon: 0.15}).lathe(
      0,
      0.21,
      0,
      [
        [0.187, 0],
        [0.12, 0.085],
        [0, 0.11]
      ],
      ['#fff6da', '#ffffff'],
      11
    )
    s.look({neon: 0.2, gloss: 1})
    for (const [x, zz, k] of [
      [0.06, 0.07, '#e0305a'],
      [-0.07, 0.05, '#3f9fe0'],
      [0, -0.06, '#4fc07a'],
      [0.1, -0.02, '#b07ae8']
    ] as const)
      s.ico(x, 0.31 - Math.hypot(x, zz) * 0.3, zz, 0.024, k)
    return s
  },
  'butelka-statek': () => {
    const s = nowy(0.2)
    for (const x of [-0.17, 0.13]) s.box(x, 0, 0, 0.05, 0.08, 0.2, '#6b3f22')
    // Szkło tylko od tyłu i z dołu, żeby jacht było widać
    s.as({gloss: 1}, q => {
      const n = 12
      const p = (i: number, x: number, r: number): Vec => [x, 0.21 + cos((i / n) * TAU) * r, sin((i / n) * TAU) * r]
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n
        if (a > 0.04 && a < 0.4) continue
        q.quad(p(i, -0.27, 0.15), p(i + 1, -0.27, 0.15), p(i + 1, 0.14, 0.15), p(i, 0.14, 0.15), '#bfe4ee').quad(
          p(i + 1, -0.27, 0.148),
          p(i, -0.27, 0.148),
          p(i, 0.14, 0.148),
          p(i + 1, 0.14, 0.148),
          '#d8f0f6'
        )
      }
      q.barrel(-0.275, 0.21, 0, 0.15, 0.015, '#a8d4e0', {sides: 12})
      for (let i = 0; i < n; i++) q.quad(p(i, 0.14, 0.15), p(i + 1, 0.14, 0.15), p(i + 1, 0.26, 0.05), p(i, 0.26, 0.05), '#a8d4e0')
      q.barrel(0.31, 0.21, 0, 0.05, 0.12, '#a8d4e0', {sides: 10}).barrel(0.38, 0.21, 0, 0.042, 0.06, '#c99a58', {sides: 9})
      q.box(-0.07, 0.1, 0, 0.38, 0.05, 0.19, '#2f8ab8')
    })
    s.look({gloss: 0.5})
    s.add(
      plaska(
        [
          [-0.14, 0.05],
          [-0.1, 0],
          [0.09, 0],
          [0.16, 0.05]
        ],
        0.07,
        '#ffffff',
        '#dfe5ec'
      ),
      -0.07,
      0.14,
      0.02
    )
    s.box(-0.09, 0.19, 0.02, 0.13, 0.035, 0.05, '#f4f6f8')
      .box(-0.09, 0.2, 0.046, 0.11, 0.015, 0.002, '#23304a')
      .box(-0.1, 0.225, 0.02, 0.08, 0.03, 0.045, '#ffffff')
    return s.box(-0.12, 0.25, 0.02, 0.008, 0.07, 0.008, GRAFIT).box(-0.1, 0.29, 0.02, 0.04, 0.025, 0.004, CZERWONY)
  },
  skrzypce: () => {
    const s = nowy(0.7)
    const k = nowy(0.7)
    const pudlo: [number, number][] = [
      [0, 0],
      [0.1, 0.01],
      [0.14, 0.07],
      [0.12, 0.13],
      [0.07, 0.17],
      [0.08, 0.21],
      [0.11, 0.26],
      [0.08, 0.33],
      [0, 0.35]
    ]
    k.add(
      plaska(
        [
          ...pudlo,
          ...pudlo
            .slice(1, -1)
            .toReversed()
            .map(([x, y]) => [-x, y] as [number, number])
        ],
        0.06,
        '#b8602a',
        '#8a3f1a',
        0.75
      )
    )
    k.box(0, 0.17, 0.034, 0.035, 0.36, 0.014, '#23262e')
      .box(0, 0.35, 0.0, 0.034, 0.2, 0.03, '#a8562a')
      .ico(0, 0.57, 0, 0.034, '#8a3f1a', {detail: 1})
    k.box(0, 0.03, 0.036, 0.045, 0.09, 0.012, '#23262e', {taper: 0.6}).box(0, 0.13, 0.034, 0.08, 0.016, 0.03, '#ecd0a0')
    for (const m of [-1, 1]) {
      k.box(m * 0.055, 0.12, 0.032, 0.01, 0.07, 0.004, '#23262e')
      for (const y of [0.49, 0.53]) k.box(m * 0.035, y, 0, 0.04, 0.012, 0.012, '#23262e', {bottom: true})
    }
    s.add(turned(k, -0.12, 0, 0.35), 0.06, 0.03, 0)
    beam(s, [-0.3, 0.02, 0.12], [0.26, 0.5, 0.09], 0.016, 0.016, '#8a3f1a', {caps: true})
    return beam(s, [-0.28, 0.0, 0.125], [0.27, 0.47, 0.095], 0.006, 0.02, '#fbf6ea')
  },
  'klucz-miasta': () => {
    const s = nowy(0.95)
    s.look({gloss: 0.3}).bevel(0, 0, 0, 0.62, 0.08, 0.26, '#7a1f34', {r: 0.03, top: '#a82f4a'})
    const k = nowy(0.95)
    obwarzanek(k, 0, 0, 0, 0.09, 0.028, () => ZLOTO, 12, 6)
    for (const a of [0, PI / 2, PI]) k.ico(cos(a + PI / 2) * 0.13, sin(a + PI / 2) * 0.13, 0, 0.034, '#ffe08a')
    k.barrel(0.29, 0, 0, 0.026, 0.38, ZLOTO, {sides: 9}).barrel(0.12, 0, 0, 0.04, 0.03, '#ffe08a', {sides: 9})
    k.box(0.41, -0.1, 0, 0.035, 0.1, 0.03, ZLOTO, {bottom: true})
      .box(0.46, -0.13, 0, 0.035, 0.13, 0.03, ZLOTO, {bottom: true})
      .box(0.36, -0.07, 0, 0.03, 0.07, 0.03, ZLOTO, {bottom: true})
    s.look({gloss: 0.95}).add(turned(k, -0.6), -0.2, 0.25, 0)
    s.look({gloss: 0.2})
    for (const m of [-1, 1])
      s.add(turned(nowy().box(0, 0, 0, 0.09, 0.14, 0.012, CZERWONY, {bottom: true}), 0.2, 0, m * 0.5), 0.0 + m * 0.05, 0.1, 0.09)
    return s
  },
  'czarna-karta': () => {
    const s = nowy(0.9)
    const k = nowy(0.9)
    k.bevel(0, 0, 0, 0.58, 0.36, 0.022, '#16181f', {r: 0.01, bottom: true, top: '#2a2d38'})
    k.box(-0.19, 0.17, 0.012, 0.1, 0.075, 0.006, ZLOTO, {bottom: true})
      .box(-0.19, 0.203, 0.016, 0.1, 0.008, 0.004, ZLOTO_C, {bottom: true})
      .box(-0.19, 0.17, 0.016, 0.008, 0.075, 0.004, ZLOTO_C, {bottom: true})
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) k.box(-0.22 + i * 0.13 + j * 0.03, 0.105, 0.012, 0.018, 0.03, 0.005, '#d8dee6', {bottom: true})
    napis(k, 0.12, 0.28, 0.012, 'VIP', 0.075, ZLOTO, 0.2)
    k.box(-0.14, 0.04, 0.012, 0.24, 0.02, 0.004, '#8f9aa5', {bottom: true})
    s.add(turned(k, -0.25, 0, 0.1), 0, 0.06, 0)
    return s.as({neon: 0.6}, q => q.add(plaska(gwiazda(0.06, 4, 0.25), 0.01, '#ffffff'), 0.27, 0.42, 0.02))
  },
  malpa: () => {
    const s = nowy(0.3)
    const r = nowy(0.3)
    r.box(0, 0, 0, 0.48, 0.54, 0.04, ZLOTO, {top: '#ffe08a'}).box(0, 0.035, 0.006, 0.41, 0.47, 0.04, '#8ad0b8')
    const m = nowy(0.2)
    m.bevel(0, 0.0, 0, 0.24, 0.12, 0.05, '#e85a7a', {r: 0.02}).ico(0, 0.22, 0, 0.115, '#a8784a', {detail: 1})
    for (const k of [-1, 1]) m.ico(k * 0.125, 0.23, 0, 0.042, '#a8784a').ico(k * 0.128, 0.23, 0.02, 0.026, '#e8c090')
    m.ico(0, 0.18, 0.06, 0.075, '#e8c090', {squash: 0.8, detail: 1})
    // Znudzone oczy, czapka i złoty ząb
    for (const k of [-1, 1])
      m.box(k * 0.045, 0.235, 0.095, 0.055, 0.04, 0.012, '#ffffff', {bottom: true})
        .box(k * 0.045, 0.235, 0.103, 0.02, 0.022, 0.006, '#1f2230', {bottom: true})
        .box(k * 0.045, 0.26, 0.1, 0.06, 0.022, 0.014, '#8a5e36', {bottom: true})
    m.box(0, 0.145, 0.12, 0.09, 0.01, 0.006, '#7a3a2a').box(0.02, 0.145, 0.124, 0.018, 0.016, 0.004, ZLOTO)
    m.lathe(
      0,
      0.28,
      0,
      [
        [0.11, 0],
        [0.1, 0.04],
        [0, 0.08]
      ],
      '#3f5fb0',
      10
    ).box(0, 0.285, 0.12, 0.13, 0.014, 0.09, '#2f4a90', {bottom: true})
    r.add(m, 0, 0.06, 0.05)
    return s.add(turned(r, -0.14), 0, 0.02, 0)
  },
  'perla-gigant': () => {
    const s = nowy(0.55)
    for (const [t, m] of [
      [0.12, 1],
      [-1.05, -1]
    ] as const) {
      const q = nowy(0.5)
      const n = 10
      for (let i = 0; i < n; i++) {
        const p = (k: number, r: number, y: number): Vec => [cos((k / n) * PI) * r, y, sin((k / n) * PI) * r * 0.9 - 0.02]
        const f = (k: number): number => 0.3 + (k % 2) * 0.03
        const c = i % 2 ? '#8a6ab0' : '#a484c8'
        q.quad(p(i + 1, f(i + 1), 0.05), p(i, f(i), 0.05), p(i, 0.05, 0), p(i + 1, 0.05, 0), c).quad(
          p(i, f(i), 0.05),
          p(i + 1, f(i + 1), 0.05),
          p(i + 1, 0.05, 0.012),
          p(i, 0.05, 0.012),
          '#fbe4f0'
        )
      }
      s.add(turned(q, t), 0, m > 0 ? 0.06 : 0.08, -0.12)
    }
    s.look({gloss: 1, neon: 0.12})
    kula(s, 0, 0.2, 0.03, 0.14, '#fbf4ff')
    return s.box(-0.05, 0.25, 0.13, 0.05, 0.04, 0.008, '#ffffff', {bottom: true})
  },
  sztabka: () => {
    const s = nowy(0.95)
    const b = (): Shape => {
      const q = nowy(0.95).box(0, 0, 0, 0.4, 0.13, 0.2, ZLOTO, {taper: 0.82, top: '#ffe08a'})
      return q
    }
    s.add(b(), -0.12, 0, 0.0, PI / 2 + 0.05).add(b(), 0.12, 0, 0.0, PI / 2 - 0.05)
    const g = b()
    s.add(g, 0, 0.13, 0.02)
    s.add(turned(napis(nowy(0.9), 0, 0, 0, '999', 0.075, ZLOTO_C, 0.25), -PI / 2), 0, 0.262, 0.02)
    return s.as({neon: 0.7}, q => q.add(plaska(gwiazda(0.06, 4, 0.25), 0.01, '#fff6cf'), 0.2, 0.33, 0.08))
  },
  obraz: () => {
    const s = nowy(0.5)
    const r = nowy(0.5)
    r.bevel(0, 0, 0, 0.46, 0.58, 0.05, ZLOTO_C, {r: 0.02, bottom: true})
      .box(0, 0.03, 0.012, 0.4, 0.52, 0.03, '#ffe08a')
      .box(0, 0.055, 0.02, 0.34, 0.47, 0.02, '#1f1c22')
    const d = nowy(0.15)
    // Dama z profilu i borsuk na rękach
    d.bevel(0, 0, 0, 0.27, 0.2, 0.03, '#a82f34', {r: 0.014}).box(0.05, 0.02, 0.012, 0.13, 0.16, 0.02, '#2f4a8a')
    d.box(0, 0.18, 0, 0.07, 0.09, 0.03, '#f0c8a0')
      .ico(0, 0.31, 0.0, 0.07, '#f4d0a8', {detail: 1, squash: 1.15})
      .ico(0.015, 0.345, -0.012, 0.075, '#6b3f22', {detail: 1})
    d.box(0, 0.355, 0.045, 0.12, 0.01, 0.03, '#23262e')
      .box(-0.04, 0.31, 0.055, 0.014, 0.014, 0.01, '#33262a')
      .box(0.01, 0.31, 0.062, 0.014, 0.014, 0.01, '#33262a')
      .box(-0.02, 0.27, 0.06, 0.03, 0.008, 0.008, '#b8504a')
    const b = nowy(0.2)
      .bevel(0, 0, 0, 0.24, 0.075, 0.05, '#8f9298', {r: 0.024, bottom: true})
      .bevel(-0.14, 0.02, 0, 0.1, 0.06, 0.055, '#f7f5ee', {r: 0.02, bottom: true})
    for (const y of [0.035, 0.06]) b.box(-0.14, y, 0.03, 0.09, 0.012, 0.004, '#23262e', {bottom: true})
    b.ico(-0.195, 0.045, 0.01, 0.014, '#23262e')
    d.add(b, 0, 0.09, 0.035)
    r.add(d, 0, 0.06, 0.03)
    s.add(turned(r, -0.13), 0, 0.02, 0)
    return s
  },
  meteoryt: () => {
    const s = nowy(0.35)
    cokol(s, '#33363f', 0.42)
    s.look({gloss: 0.25}).ico(0, 0.28, 0, 0.2, ['#4a4450', '#5a5260', '#3a3540', '#6a6070'], {jag: 0.24, seed: 8, detail: 1})
    s.as({neon: 1}, q => {
      for (const [x, y, z, r] of [
        [0.08, 0.32, 0.15, 0.03],
        [-0.1, 0.25, 0.14, 0.036],
        [0.02, 0.17, 0.16, 0.024],
        [0.16, 0.24, 0.07, 0.026],
        [-0.04, 0.42, 0.08, 0.024]
      ] as const)
        q.ico(x, y, z, r, '#8affd0')
      q.add(plaska(gwiazda(0.05, 4, 0.3), 0.01, '#d8fff0'), 0.21, 0.47, 0.05).add(
        plaska(gwiazda(0.035, 4, 0.3), 0.01, '#d8fff0'),
        -0.24,
        0.42,
        0.03
      )
    })
    return s
  },
  berlo: () => {
    const s = nowy(0.95)
    s.look({gloss: 0.3}).bevel(0, 0, 0, 0.5, 0.09, 0.26, '#7a1f34', {r: 0.035, top: '#a82f4a'})
    const b = nowy(0.95)
    b.cylinder(0, 0, 0, 0.022, 0.46, ZLOTO, {sides: 9}).ico(0, 0, 0, 0.04, ZLOTO_C, {detail: 1})
    for (const y of [0.12, 0.3, 0.42]) b.cylinder(0, y, 0, 0.036, 0.024, '#ffe08a', {sides: 9})
    for (let i = 0; i < 4; i++)
      b.add(
        nowy(0.95).add(
          plaska(
            [
              [0.02, 0],
              [0.08, 0.03],
              [0.09, 0.1],
              [0.05, 0.13],
              [0.05, 0.07]
            ],
            0.02,
            ZLOTO
          )
        ),
        0,
        0.45,
        0,
        (i * PI) / 2
      )
    b.as({neon: 0.4, gloss: 1}, q => q.ico(0, 0.55, 0, 0.055, ['#e0305a', '#ff6a8a', '#b01f44']))
    b.box(0, 0.6, 0, 0.018, 0.07, 0.018, ZLOTO).box(0, 0.62, 0, 0.06, 0.018, 0.018, ZLOTO, {bottom: true})
    return s.look({gloss: 0.95}).add(turned(b, 0.15, 0, -0.95), -0.24, 0.14, 0)
  },
  tron: () => {
    const s = nowy(0.8)
    // Nożyce krzesła turystycznego, a na nich majestat
    for (const z of [-0.15, 0.15]) {
      beam(s, [-0.17, 0, z], [0.17, 0.21, z], 0.03, 0.026, STAL, {caps: true})
      beam(s, [0.17, 0, z], [-0.17, 0.21, z], 0.03, 0.026, STAL, {caps: true})
    }
    s.bevel(0, 0.2, 0, 0.4, 0.08, 0.36, '#a8243a', {r: 0.03, bottom: true, top: '#c8344e'})
    s.look({gloss: 0.9})
    s.add(
      plaska(
        [
          [-0.2, 0],
          [0.2, 0],
          [0.2, 0.3],
          [0.13, 0.36],
          [0.08, 0.32],
          [0, 0.42],
          [-0.08, 0.32],
          [-0.13, 0.36],
          [-0.2, 0.3]
        ],
        0.05,
        ZLOTO,
        ZLOTO_C,
        0.9
      ),
      0,
      0.24,
      -0.17
    )
    s.look({gloss: 0.3}).bevel(0, 0.29, -0.135, 0.28, 0.24, 0.04, '#a8243a', {r: 0.015, top: '#c8344e'})
    for (const x of [-0.07, 0.07]) for (const y of [0.36, 0.45]) s.ico(x, y, -0.112, 0.014, ZLOTO)
    for (const x of [-0.21, 0.21])
      s.look({gloss: 0.9})
        .bevel(x, 0.36, -0.01, 0.055, 0.04, 0.32, ZLOTO, {r: 0.015, bottom: true})
        .box(x, 0.27, 0.12, 0.03, 0.1, 0.03, ZLOTO_C)
    s.as({neon: 0.3, gloss: 1}, q => q.ico(0, 0.59, -0.14, 0.03, '#4fd0ff'))
    // Uchwyt na napój
    return s.look({gloss: 0.4}).cylinder(0.27, 0.33, 0.1, 0.045, 0.08, GRAFIT, {sides: 9, top: '#7fc04f'})
  },
  'jamnik-krysztal': () => {
    const s = nowy(1)
    cokol(s, '#23304a', 0.62)
    const j = jamnik(new Shape().look({season: 'czysty', gloss: 1, neon: 0.12}), '#c4ecfa', '#8fd0ec', 0.44)
    s.add(j, -0.03, 0.07, 0, 0, 0.95)
    return s.as({neon: 0.8}, q => {
      for (const [x, y, r] of [
        [0.2, 0.52, 0.055],
        [-0.14, 0.37, 0.04],
        [-0.31, 0.48, 0.03]
      ] as const)
        q.add(plaska(gwiazda(r, 4, 0.25), 0.01, '#ffffff'), x, y, 0.09)
    })
  },
  kometa: () => {
    const s = nowy(0.6)
    s.cylinder(0, 0, 0, 0.21, 0.03, '#3b2a55', {sides: 13})
    // Słoik zaznaczony obręczami, bo szkła i tak nie widać
    s.as({gloss: 1}, q => {
      for (const y of [0.03, 0.4])
        q.lathe(
          0,
          y,
          0,
          [
            [0.2, 0],
            [0.2, 0.02],
            [0.185, 0.02]
          ],
          '#cfe8f0',
          14
        )
      for (let i = 0; i < 7; i++) q.box(cos(i * 0.9) * 0.195, 0.04, sin(i * 0.9) * 0.195, 0.012, 0.37, 0.012, '#bfe0ec')
    })
    s.cylinder(0, 0.42, 0, 0.19, 0.06, ZLOTO, {sides: 13, top: '#ffe08a'})
    return s.as({neon: 1, gloss: 0}, q => {
      q.ico(0.07, 0.17, 0.03, 0.062, '#ffffff', {detail: 1})
      for (const [k, r, c] of [
        [0, 0.06, '#8ae0ff'],
        [1, 0.048, '#5ab8ff'],
        [2, 0.036, '#8a8aff'],
        [3, 0.022, '#c08aff']
      ] as const)
        q.ico(0.02 - k * 0.045, 0.21 + k * 0.045, 0.01 - k * 0.01, r, c)
      for (const [x, y, z] of [
        [-0.1, 0.12, 0.08],
        [0.1, 0.33, 0.05],
        [-0.03, 0.09, -0.08],
        [0.12, 0.28, -0.05]
      ] as const)
        q.ico(x, y, z, 0.012, '#fff6cf')
    })
  },
  ksiezyc: () => {
    const s = nowy(0.2)
    const p = nowy(0.1)
    p.box(0, 0, 0, 0.36, 0.44, 0.014, '#f4e8c8', {bottom: true})
    for (const y of [-0.0, 0.43]) p.barrel(0, y, 0.005, 0.026, 0.42, '#d8c08a', {sides: 8, cap: DREWNO})
    napis(p, 0, 0.35, 0.009, 'AKT', 0.075, '#7a2f34', 0.25)
    for (let i = 0; i < 4; i++) p.box(-0.02, 0.27 - i * 0.035, 0.009, 0.24 - (i % 2) * 0.05, 0.01, 0.003, '#b8a478', {bottom: true})
    p.barrel(0.11, 0.075, 0.012, 0.042, 0.016, CZERWONY, {along: 'z', sides: 11})
    s.add(turned(p, -0.18), -0.1, 0.03, -0.02)
    // Księżyc z tabliczką „sprzedane”
    s.look({neon: 0.35, gloss: 0})
    s.ico(0.2, 0.2, 0.12, 0.16, ['#f4f0dc', '#e8e2c8', '#fbf8ea'], {detail: 1})
    for (const [x, y, z, r] of [
      [0.16, 0.27, 0.255, 0.034],
      [0.26, 0.2, 0.255, 0.026],
      [0.17, 0.14, 0.262, 0.022]
    ] as const)
      s.barrel(x, y, z, r, 0.02, '#cfc8a8', {along: 'z', sides: 9})
    s.look({neon: 0, gloss: 0.1})
    stick(s, [0.22, 0.34, 0.12], [0.24, 0.52, 0.12], 0.008, GRAFIT)
    return s.box(0.3, 0.45, 0.12, 0.13, 0.08, 0.006, CZERWONY, {bottom: true}).box(0.3, 0.45, 0.12, 0.13, 0.04, 0.008, KREM, {bottom: true})
  }
}
