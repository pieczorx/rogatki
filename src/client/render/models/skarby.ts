import type {FindId} from '../../../shared/finds.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {floraShape} from './krainy.ts'
import {beam, carved, disc, stick, turned} from './tools.ts'

/**
 * Znaleziska: grzyby, owoce, zguby. Są przerysowane, mniej więcej do kolan postaci,
 * bo w prawdziwej skali z góry nie byłoby ich widać. Stoją na y = 0, środkiem w początku układu.
 */

const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})

/** Grzyb: beczułkowaty trzon i kapelusz z ciemniejszym spodem */
function grzyb(trzon: string, kapelusz: string, r: number, h: number, o: {gruby?: number; gloss?: number; spod?: string} = {}): Shape {
  const s = nowy()
  const g = o.gruby ?? 0.09
  s.lathe(
    0,
    0,
    0,
    [
      [g * 0.9, 0],
      [g * 1.25, h * 0.2],
      [g * 0.85, h * 0.62]
    ],
    [trzon, shade(trzon, 0.94)],
    7
  )
  s.lathe(
    0,
    h * 0.56,
    0,
    [
      [g * 0.8, 0],
      [r * 0.98, h * 0.02]
    ],
    o.spod ?? shade(trzon, 0.86),
    8
  )
  return s.as({gloss: o.gloss ?? 0.12}, q =>
    q.lathe(
      0,
      h * 0.58,
      0,
      [
        [r * 0.98, 0],
        [r, h * 0.1],
        [r * 0.72, h * 0.32],
        [0, h * 0.44]
      ],
      [shade(kapelusz, 0.82), kapelusz, shade(kapelusz, 1.12)],
      8
    )
  )
}

const listek = (s: Shape, x: number, y: number, z: number, a: number, dl: number, szer: number, wznios: number, kolor: string): void => {
  const c = Math.cos(a)
  const n = Math.sin(a)
  const p = (u: number, v: number, up: number): Vec => [x + c * u - n * v, y + up, z + n * u + c * v]
  const srodek = p(dl * 0.5, 0, wznios * 0.75)
  const czubek = p(dl, 0, wznios)
  // Obie strony, bo listek widać i z góry, i z dołu
  for (const [l, r, k] of [
    [p(dl * 0.45, szer, wznios * 0.55), p(0, 0, 0), kolor],
    [p(dl * 0.45, -szer, wznios * 0.55), p(0, 0, 0), shade(kolor, 0.86)]
  ] as const) {
    s.tri(r, l, srodek, k).tri(r, srodek, l, shade(k, 0.7))
    s.tri(l, czubek, srodek, k).tri(l, srodek, czubek, shade(k, 0.7))
  }
}

/** Kwiat na łodydze z rozetą liści */
function lodyga(s: Shape, x: number, z: number, h: number, lisci: number, kolor = '#5c9a3f'): void {
  stick(s, [x, 0, z], [x, h, z], 0.018, shade(kolor, 0.8))
  for (let i = 0; i < lisci; i++) listek(s, x, 0.01, z, (i / lisci) * Math.PI * 2 + x * 9, 0.2, 0.045, 0.16, kolor)
}

const SKARBY: Record<FindId, () => Shape> = {
  borowik: () => grzyb('#f0e2c4', '#8a4f2a', 0.21, 0.44, {gruby: 0.11, spod: '#d9c98e'}),
  kurka: () => {
    const s = nowy()
    for (const [x, z, k] of [
      [0, 0, 1],
      [0.16, 0.09, 0.66],
      [-0.12, 0.13, 0.55]
    ] as const)
      s.lathe(
        x,
        0,
        z,
        [
          [0.045 * k, 0],
          [0.07 * k, 0.13 * k],
          [0.2 * k, 0.27 * k],
          [0.17 * k, 0.31 * k],
          [0.05 * k, 0.22 * k],
          [0, 0.2 * k]
        ],
        ['#e8a92c', '#f2b52f', '#ffcf52', '#f5bd3a', '#d99a22'],
        7,
        x * 9
      )
    return s
  },
  maslak: () => {
    const s = grzyb('#f3e3a4', '#a8622c', 0.18, 0.34, {gloss: 0.9, spod: '#f0d86a'})
    return s.add(grzyb('#f3e3a4', '#94521f', 0.12, 0.22, {gloss: 0.9, spod: '#f0d86a'}), 0.2, 0, 0.07, 1)
  },
  muchomor: () => {
    const s = grzyb('#fbf6ea', '#d8322a', 0.21, 0.46, {gloss: 0.4, spod: '#f7efd9'})
    for (const [a, r, y] of [
      [0.3, 0.17, 0.33],
      [1.5, 0.16, 0.34],
      [2.7, 0.17, 0.32],
      [3.9, 0.165, 0.335],
      [5.2, 0.17, 0.33],
      [0.9, 0.08, 0.42],
      [3.2, 0.085, 0.42]
    ] as const)
      s.ico(Math.cos(a) * r, y, Math.sin(a) * r, 0.034, '#fffaf0', {squash: 0.6})
    return s.lathe(
      0,
      0.19,
      0,
      [
        [0.13, 0],
        [0.07, 0.05]
      ],
      '#fffaf0',
      7
    )
  },
  truskawka: () => {
    const s = nowy(0.35)
    s.lathe(
      0,
      0.02,
      0,
      [
        [0, 0],
        [0.1, 0.08],
        [0.16, 0.2],
        [0.12, 0.29],
        [0, 0.31]
      ],
      ['#b51f1f', '#d62a26', '#e8372f', '#ef4a3c'],
      7
    )
    s.look({gloss: 0})
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const y = 0.09 + (i % 3) * 0.065
      const r = 0.1 + (y - 0.09) * 0.42
      s.box(Math.cos(a) * r, y, Math.sin(a) * r, 0.022, 0.03, 0.022, '#ffe08a')
    }
    for (let i = 0; i < 6; i++) listek(s, 0, 0.31, 0, (i / 6) * Math.PI * 2, 0.15, 0.035, 0.03, '#5aa03c')
    stick(s, [0, 0.3, 0], [0.03, 0.42, 0.02], 0.016, '#6fae45')
    return s
  },
  jagody: () => {
    const s = nowy()
    for (let i = 0; i < 7; i++)
      listek(s, 0, 0.02, 0, (i / 7) * Math.PI * 2 + 0.2, 0.27, 0.075, 0.12 + (i % 2) * 0.09, i % 2 ? '#4f8f3c' : '#6bab47')
    s.look({gloss: 0.3})
    for (const [x, y, z] of [
      [0.09, 0.15, 0.04],
      [-0.08, 0.17, 0.06],
      [0, 0.21, -0.07],
      [0.02, 0.13, 0.14],
      [-0.12, 0.12, -0.07],
      [0.14, 0.12, -0.09]
    ] as const)
      s.ico(x, y, z, 0.066, ['#3b4f9e', '#33448c', '#4a60b8'])
    return s
  },
  jablko: () => {
    const s = nowy(0.45)
    s.lathe(
      0,
      0,
      0,
      [
        [0.07, 0],
        [0.17, 0.09],
        [0.18, 0.2],
        [0.11, 0.29],
        [0, 0.26]
      ],
      ['#c23a28', '#dd4a30', '#e8683a', '#b5442c'],
      8
    )
    s.look({gloss: 0})
    stick(s, [0, 0.25, 0], [0.04, 0.38, 0.01], 0.016, '#6b4a2c')
    listek(s, 0.03, 0.33, 0.01, 0.4, 0.17, 0.05, 0.05, '#6fb045')
    return s
  },
  krokus: () => {
    const s = nowy()
    for (const [x, z, h, kolor] of [
      [0, 0, 0.17, '#8a5fd0'],
      [0.14, 0.08, 0.12, '#a57be0'],
      [-0.1, 0.12, 0.1, '#f3ecff']
    ] as const) {
      lodyga(s, x, z, h, 3)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        const b = a + Math.PI / 3
        const dol: Vec = [x, h - 0.01, z]
        const l: Vec = [x + Math.cos(a) * 0.07, h + 0.09, z + Math.sin(a) * 0.07]
        const r: Vec = [x + Math.cos(b) * 0.07, h + 0.09, z + Math.sin(b) * 0.07]
        const m = (a + b) / 2
        const t: Vec = [x + Math.cos(m) * 0.085, h + 0.2, z + Math.sin(m) * 0.085]
        const c = i % 2 ? kolor : shade(kolor, 0.86)
        s.tri(dol, r, l, c).tri(dol, l, r, shade(c, 0.8)).tri(l, r, t, c).tri(l, t, r, shade(c, 0.8))
      }
      s.box(x, h + 0.02, z, 0.03, 0.12, 0.03, '#ff9d2e')
    }
    return s
  },
  tulipan: () => {
    const s = nowy()
    for (const [x, z, h, kolor] of [
      [0, 0, 0.3, '#e2453c'],
      [0.15, 0.06, 0.22, '#ffc83d']
    ] as const) {
      lodyga(s, x, z, h, 2, '#5fa348')
      s.lathe(
        x,
        h - 0.02,
        z,
        [
          [0.02, 0],
          [0.085, 0.06],
          [0.09, 0.13],
          [0.055, 0.21]
        ],
        [shade(kolor, 0.85), kolor, shade(kolor, 1.1)],
        6
      )
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5
        s.box(x + Math.cos(a) * 0.045, h + 0.17, z + Math.sin(a) * 0.045, 0.07, 0.07, 0.07, kolor, {taper: 0.1})
      }
    }
    return s
  },
  chaber: () => {
    const s = nowy()
    for (const [x, z, h] of [
      [0, 0, 0.32],
      [0.13, -0.07, 0.23],
      [-0.1, 0.11, 0.2]
    ] as const) {
      lodyga(s, x, z, h, 2, '#7a9a5c')
      for (let i = 0; i < 9; i++) listek(s, x, h, z, (i / 9) * Math.PI * 2, 0.12, 0.034, 0.05, i % 2 ? '#3f6fe0' : '#5a86f0')
      s.ico(x, h + 0.025, z, 0.034, '#4a3a9a')
    }
    return s
  },
  szyszka: () => {
    const s = nowy()
    for (let k = 0; k < 6; k++) {
      const r = [0.09, 0.15, 0.165, 0.145, 0.1, 0.05][k]!
      s.lathe(
        0,
        k * 0.062,
        0,
        [
          [r * 0.55, 0],
          [r, 0.045],
          [r * 0.5, 0.085]
        ],
        k % 2 ? ['#7a4f2f', '#a8733f'] : ['#8a5a34', '#b98249'],
        7,
        k * 0.45
      )
    }
    return turned(s, 0.42)
  },
  kasztan: () => {
    const s = nowy()
    s.as({gloss: 0.85}, q =>
      q
        .ico(0.07, 0.13, 0.06, 0.13, ['#7a3a1c', '#8c4624'], {squash: 0.92, detail: 1})
        .ico(0.1, 0.235, 0.09, 0.05, '#d9b98a', {squash: 0.35})
    )
    s.ico(-0.13, 0.1, -0.04, 0.12, ['#8fbf4a', '#7bab3c'], {squash: 0.8})
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4
      const e = 0.2 + (i % 4) * 0.35
      const d: Vec = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]
      beam(
        s,
        [-0.13 + d[0] * 0.1, 0.1 + d[1] * 0.08, -0.04 + d[2] * 0.1],
        [-0.13 + d[0] * 0.18, 0.1 + d[1] * 0.16, -0.04 + d[2] * 0.18],
        0.03,
        0.03,
        '#b5d86a',
        {tip: 0}
      )
    }
    return s
  },
  muszla: () => {
    const s = nowy(0.3)
    const n = 7
    // Dwie warstwy wachlarza, żeby miała wypukłość
    for (let i = 0; i < n; i++) {
      const at = (k: number): [number, number] => {
        const a = -1.15 + (k / n) * 2.3
        return [Math.sin(a), Math.cos(a)]
      }
      const [ax, ay] = at(i)
      const [bx, by] = at(i + 1)
      const [mx, my] = at(i + 0.5)
      const c = i % 2 ? '#ffd9c2' : '#f2a58c'
      const dol: Vec = [0, 0.03, 0.02]
      const l: Vec = [ax * 0.22, 0.04 + ay * 0.3, 0]
      const r: Vec = [bx * 0.22, 0.04 + by * 0.3, 0]
      const g: Vec = [mx * 0.17, 0.04 + my * 0.22, 0.08]
      s.tri(dol, r, g, c).tri(dol, g, l, shade(c, 0.93)).tri(l, g, r, shade(c, 1.06)).tri(dol, l, r, '#e8c6b0')
    }
    s.box(0, 0, 0.01, 0.12, 0.05, 0.06, '#f2a58c')
    return turned(s, -0.35)
  },
  bursztyn: () =>
    nowy(0.9).as({neon: 0.28}, s =>
      s
        .ico(0, 0.15, 0, 0.17, ['#f09a1e', '#ffb52e', '#e08412', '#ffc95a'], {jag: 0.22, seed: 4, squash: 0.85})
        .ico(0.19, 0.07, 0.07, 0.08, ['#ffb52e', '#e08412'], {jag: 0.25, seed: 9})
    ),
  jajko: () => {
    const s = nowy()
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      beam(
        s,
        [Math.cos(a) * 0.14, 0.02, Math.sin(a) * 0.14],
        [Math.cos(a + 0.7) * 0.24, 0.08, Math.sin(a + 0.7) * 0.24],
        0.03,
        0.03,
        i % 2 ? '#d9b25a' : '#c39a44'
      )
    }
    return s.as({gloss: 0.3}, q =>
      q.lathe(
        0,
        0.03,
        0,
        [
          [0.05, 0],
          [0.14, 0.09],
          [0.155, 0.17],
          [0.135, 0.25],
          [0.09, 0.33],
          [0, 0.38]
        ],
        ['#45a7d8', '#fff6e0', '#ef6a7a', '#ffd24a', '#45a772'],
        9
      )
    )
  },
  prezent: () => {
    const s = nowy()
    s.bevel(0, 0, 0, 0.36, 0.26, 0.36, '#c8382e', {r: 0.02, top: '#dd4a3a'})
    s.box(0, 0, 0, 0.375, 0.268, 0.08, '#ffd24a').box(0, 0, 0, 0.08, 0.268, 0.375, '#ffd24a')
    for (const a of [0.5, 2.6, 3.7, 5.8]) {
      const c = Math.cos(a)
      const n = Math.sin(a)
      const l: Vec = [c * 0.14 - n * 0.045, 0.37, n * 0.14 + c * 0.045]
      const r: Vec = [c * 0.14 + n * 0.045, 0.37, n * 0.14 - c * 0.045]
      const o: Vec = [0, 0.27, 0]
      s.tri(o, l, r, '#ffe07a').tri(o, r, l, '#d9a92e')
    }
    return s.ico(0, 0.29, 0, 0.045, '#ffd24a')
  },
  parasol: () => {
    const s = nowy()
    s.lathe(
      0,
      0.42,
      0,
      [
        [0.3, 0],
        [0.24, 0.09],
        [0, 0.18]
      ],
      ['#2f78b7', '#3f8fd0'],
      8
    )
    s.lathe(
      0,
      0.42,
      0,
      [
        [0.02, 0.1],
        [0.3, 0]
      ],
      '#1f5688',
      8
    )
    stick(s, [0, 0.05, 0], [0, 0.66, 0], 0.016, '#4d5566')
    beam(s, [0, 0.06, 0], [0.07, 0.02, 0], 0.035, 0.035, '#a8753f').box(0.08, 0.02, 0, 0.035, 0.07, 0.035, '#a8753f')
    return turned(s, 0, 0, -0.5)
  },
  walizka: () => {
    const s = nowy(0.15)
    s.bevel(0, 0, 0, 0.46, 0.32, 0.17, '#a5673a', {r: 0.03, edge: '#7a4a28', top: '#b8794a'})
    for (const x of [-0.13, 0.13]) s.box(x, 0, 0, 0.045, 0.328, 0.182, '#6b3f22')
    for (const x of [-0.13, 0.13]) s.box(x, 0.2, 0.092, 0.05, 0.05, 0.012, '#e0b84a')
    s.box(0, 0.31, 0, 0.17, 0.05, 0.035, '#4a2c1a', {taper: 0.8})
    s.box(0.02, 0.08, 0.087, 0.11, 0.08, 0.006, '#45a7d8').box(-0.05, 0.19, 0.087, 0.07, 0.07, 0.006, '#ffd24a')
    return s
  },
  szczeka: () => {
    const s = nowy(0.4)
    for (const [y, k] of [
      [0.03, 1],
      [0.2, -1]
    ] as const) {
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI
        const x = Math.cos(a) * 0.17
        const z = Math.sin(a) * 0.17 - 0.06
        s.box(x, k > 0 ? y : y - 0.02, z, 0.085, 0.06, 0.085, '#ef8f9f', {top: '#f7a8b5'})
        s.box(x * 1.03, k > 0 ? y + 0.055 : y - 0.075, z * 1.03, 0.055, 0.062, 0.055, '#fffdf4', {taper: k > 0 ? 0.85 : 1})
      }
    }
    return turned(s, -0.12)
  },
  rekawiczka: () => {
    const s = nowy()
    s.bevel(0, 0.12, 0, 0.22, 0.26, 0.11, '#d8443a', {r: 0.05, bottom: true})
    beam(s, [0.09, 0.18, 0], [0.19, 0.3, 0], 0.09, 0.08, '#c23a30', {tip: 0.7, caps: true})
    s.bevel(0, 0.02, 0, 0.2, 0.12, 0.13, '#fbf3df', {r: 0.03})
    for (const x of [-0.05, 0.05]) s.box(x, 0.24, 0.056, 0.035, 0.035, 0.006, '#fbf3df')
    return s
  },
  kanapka: () => {
    const s = nowy()
    const trojkat = (k: number): [number, number][] => [
      [-0.2 * k, 0.12 * k],
      [0.2 * k, 0.12 * k],
      [0, -0.2 * k]
    ]
    s.prism(trojkat(1), 0, 0.06, '#c98d4a', {top: '#f3dcae'})
    s.prism(trojkat(1.12), 0.06, 0.02, '#6fae45')
    s.prism(trojkat(1), 0.08, 0.035, '#fffaf0')
    s.prism(trojkat(0.8), 0.115, 0.02, '#ffc83d')
    s.prism(trojkat(1.06), 0.135, 0.02, '#ef7a6a')
    s.prism(trojkat(1), 0.155, 0.06, '#c98d4a', {top: '#f3dcae'})
    disc(s, 0, 0.005, 0, 0.27, '#eef3f7', 8)
    return s
  },
  zoladz: () => {
    const s = nowy(0.4)
    for (const [x, z, k] of [
      [0, 0, 1],
      [0.17, 0.08, 0.75]
    ] as const) {
      s.lathe(
        x,
        0,
        z,
        [
          [0, 0],
          [0.09 * k, 0.07 * k],
          [0.11 * k, 0.2 * k]
        ],
        ['#c98a44', '#b5763a'],
        8
      )
      s.lathe(
        x,
        0.19 * k,
        z,
        [
          [0.13 * k, 0],
          [0.12 * k, 0.07 * k],
          [0, 0.12 * k]
        ],
        ['#7a5a38', '#8f6c46'],
        8
      )
      stick(s, [x, 0.3 * k, z], [x + 0.02, 0.38 * k, z], 0.016, '#6b4a2c')
    }
    return s
  },
  zurawina: () => {
    const s = nowy()
    for (let i = 0; i < 8; i++) listek(s, 0, 0.02, 0, i * 0.785, 0.22, 0.04, 0.05 + (i % 2) * 0.09, i % 2 ? '#4f7f3c' : '#6b9a47')
    s.look({gloss: 0.5})
    for (let i = 0; i < 6; i++)
      s.ico(Math.cos(i * 1.9) * 0.12, 0.1 + (i % 3) * 0.05, Math.sin(i * 1.9) * 0.12, 0.055, ['#c4203a', '#dc3048'])
    return s
  },
  kalosz: () => nowy().add(floraShape('kalosz', 0), 0, 0.02, 0, 0, 1.35),
  wrzos: () => nowy().add(floraShape('wrzos', 1), 0, 0, 0, 0, 0.95),
  lawenda: () => {
    const s = nowy().add(floraShape('krzakLawendy', 1), 0, 0, 0, 0, 1.35)
    return s.cylinder(0, 0.08, 0, 0.09, 0.05, '#f3e2bd', {sides: 7})
  },
  podkowa: () => {
    const s = nowy(0.6)
    for (let i = 0; i < 8; i++) {
      const at = (k: number): Vec => [Math.cos(0.5 + (k / 8) * 5.28 + 1.57) * 0.17, 0.2 + Math.sin(0.5 + (k / 8) * 5.28 + 1.57) * 0.18, 0]
      beam(s, at(i), at(i + 1), 0.06, 0.04, i % 2 ? '#8d95a3' : '#a5adba')
    }
    return turned(s, -0.35)
  },
  strusie: () =>
    nowy(0.35).lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.17, 0.1],
        [0.185, 0.2],
        [0.14, 0.32],
        [0, 0.4]
      ],
      ['#efe4c8', '#f8f0da', '#f3e8cd', '#fbf6e6'],
      9
    ),
  maska: () => {
    const s = nowy()
    s.add(carved(nowy().box(0, 0, 0, 0.3, 0.42, 0.09, '#a8642e', {taper: 0.8, top: '#c07a3a'}), 0.014, 3))
    for (const k of [-1, 1])
      s.box(k * 0.07, 0.24, 0.05, 0.07, 0.05, 0.02, '#fff4d9')
        .box(k * 0.07, 0.25, 0.062, 0.03, 0.03, 0.01, '#2b1c14')
        .box(k * 0.1, 0.14, 0.05, 0.05, 0.02, 0.02, '#e0452f')
    s.box(0, 0.15, 0.055, 0.05, 0.12, 0.04, '#8c4f22').box(0, 0.07, 0.05, 0.15, 0.05, 0.02, '#2b1c14')
    for (let i = 0; i < 5; i++) listek(s, -0.1 + i * 0.05, 0.41, 0, 1.57, 0.02, 0.03, 0.17, ['#e0452f', '#f2c53a', '#2fa8c0'][i % 3]!)
    return turned(s, -0.2)
  },
  daktyl: () => {
    const s = nowy(0.45)
    for (let i = 0; i < 7; i++)
      s.ico(
        Math.cos(i * 2.4) * 0.1 * Math.sqrt(i * 0.5),
        0.08 + (i < 3 ? 0.1 : 0),
        Math.sin(i * 2.4) * 0.1 * Math.sqrt(i * 0.5),
        0.075,
        ['#8a4a22', '#a85f2c'],
        {squash: 1.3}
      )
    return s
  },
  roza: () => {
    const s = nowy(0.2)
    for (let i = 0; i < 11; i++) {
      const [a, e] = [i * 2.4, 0.25 + (i % 4) * 0.33]
      listek(s, 0, 0.05, 0, a, 0.2 - (i % 4) * 0.025, 0.09, 0.06 + e * 0.16, ['#d9a77a', '#e8bf94', '#c98f62'][i % 3]!)
    }
    return s
  },
  geoda: () => {
    const s = nowy()
    s.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.2, 0.1],
        [0.19, 0.22],
        [0.14, 0.23]
      ],
      ['#8a7a6c', '#9a8878', '#e6dcd2'],
      8
    )
    s.look({gloss: 0.8, neon: 0.3})
    for (let i = 0; i < 9; i++) {
      const [x, z] = [Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), Math.sin(i * 2.4) * 0.045 * Math.sqrt(i)]
      s.cylinder(x, 0.12, z, 0.036, 0.1 + (i % 3) * 0.04, i % 2 ? '#a86fe0' : '#c99af2', {sides: 5, r2: 0})
    }
    return turned(s, 0.4)
  },
  szarotka: () => {
    const s = nowy()
    stick(s, [0, 0, 0], [0.02, 0.2, 0], 0.016, '#8fa07a')
    for (let i = 0; i < 4; i++) listek(s, 0, 0.03, 0, i * 1.6 + 0.4, 0.17, 0.05, 0.08, '#a3b38c')
    for (const [n, far, up] of [
      [7, 0.19, 0.2],
      [6, 0.13, 0.225]
    ] as const)
      for (let i = 0; i < n; i++) listek(s, 0.02, up, 0, (i / n) * 6.283 + far * 3, far, 0.07, 0.015, i % 2 ? '#f6f4ea' : '#e6e6d8')
    for (let i = 0; i < 6; i++)
      s.ico(0.02 + Math.cos(i * 1.05) * 0.035, 0.245, Math.sin(i * 1.05) * 0.035, 0.022, i % 2 ? '#e3c34a' : '#cda93a')
    return s
  },
  krysztal: () => {
    const s = nowy()
    s.ico(0, 0.03, 0, 0.17, ['#8f8579', '#a39683'], {seed: 4, squash: 0.45})
    s.look({gloss: 0.95, neon: 0.18})
    for (const [x, z, r, h, k] of [
      [0, 0, 0.05, 0.34, 0],
      [0.09, 0.03, 0.036, 0.22, 0.35],
      [-0.08, 0.04, 0.034, 0.2, -0.4],
      [0.01, -0.09, 0.03, 0.16, 0.2]
    ] as const) {
      const one = new Shape().look({season: 'czysty', gloss: 0.95, neon: 0.18})
      one.cylinder(0, 0, 0, r, h * 0.72, '#dff0f7', {sides: 6})
      one.cylinder(0, h * 0.72, 0, r, h * 0.28, '#f6fbff', {sides: 6, r2: 0})
      s.add(turned(one, 0, 0, -k), x, 0.05, z)
    }
    return s
  },
  kijek: () => {
    const s = nowy(0.4)
    stick(s, [-0.24, 0.03, 0.02], [0.24, 0.12, -0.02], 0.014, '#c9ced6')
    stick(s, [0.02, 0.08, 0], [0.24, 0.12, -0.02], 0.018, '#d8322a')
    s.look({gloss: 0})
    stick(s, [0.22, 0.117, -0.018], [0.33, 0.138, -0.026], 0.026, '#26262e')
    s.cylinder(-0.19, 0.03, 0.017, 0.055, 0.012, '#26262e', {sides: 8})
    s.tube(
      [
        [0.33, 0.138, -0.026],
        [0.37, 0.06, 0.02],
        [0.31, 0.03, 0.05],
        [0.29, 0.125, -0.02]
      ],
      0.007,
      '#4d5566',
      {sides: 4}
    )
    return s
  },
  moroszka: () => {
    const s = nowy()
    for (let i = 0; i < 5; i++) listek(s, 0, 0.02, 0, i * 1.257, 0.24, 0.09, 0.07, i % 2 ? '#7a9a4a' : '#8fae58')
    stick(s, [0, 0, 0], [0, 0.18, 0], 0.014, '#8a6a4a')
    s.look({gloss: 0.4})
    for (let i = 0; i < 9; i++)
      s.ico(Math.cos(i * 2.4) * 0.065, 0.2 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.065, 0.05, ['#ffb23a', '#f59a22'])
    return s
  },
  poroze: () => {
    const s = nowy()
    const c = ['#d9c3a0', '#c9b08a']
    for (const k of [-1, 1]) {
      s.tube(
        [
          [0, 0.02, 0],
          [k * 0.13, 0.14, 0.02],
          [k * 0.2, 0.34, 0]
        ],
        0.032,
        c[0]!,
        {sides: 5, r2: 0.012}
      )
      for (const [t, x, y] of [
        [0.1, 0.06, 0.3],
        [0.16, 0.28, 0.27],
        [0.19, 0.12, 0.43]
      ] as const)
        s.tube(
          [
            [k * t, 0.12 + t * 0.7, 0.01],
            [k * x, y, 0.03]
          ],
          0.02,
          c[1]!,
          {sides: 4, r2: 0.005}
        )
    }
    return s
  },
  sopel: () => {
    const s = nowy(0.8)
    for (const [x, z, h] of [
      [0, 0, 0.44],
      [0.1, 0.05, 0.28],
      [-0.09, 0.06, 0.22]
    ] as const)
      s.cylinder(x, 0, z, 0.06, h, '#bfe4f6', {sides: 5, r2: 0})
    return s
  },
  kiel: () => {
    const s = nowy(0.3)
    return s.tube(
      [
        [-0.2, 0.04, 0],
        [0, 0.1, 0.05],
        [0.17, 0.26, 0.03],
        [0.2, 0.45, -0.03]
      ],
      0.068,
      '#f3e6c8',
      {sides: 7, r2: 0.008}
    )
  },
  pioro: () => {
    const s = nowy()
    stick(s, [0, 0, 0], [0.03, 0.5, 0], 0.01, '#fff6e0')
    for (let i = 0; i < 8; i++)
      for (const k of [0, 3.14])
        listek(
          s,
          0.004 * i,
          0.09 + i * 0.05,
          0,
          k,
          0.11 - Math.abs(i - 3) * 0.012,
          0.035,
          0.07,
          i < 3 ? '#2f9fd8' : i < 6 ? '#e0452f' : '#f2c53a'
        )
    return turned(s, 0, 0, -0.25)
  },
  mango: () => {
    const s = nowy(0.4)
    s.ico(0, 0.16, 0, 0.16, ['#f2a02e', '#f7bc3a', '#e8683a'], {detail: 1, squash: 1.08})
    s.look({gloss: 0})
    stick(s, [0, 0.31, 0], [0.02, 0.4, 0], 0.014, '#6b4a2c')
    listek(s, 0.01, 0.36, 0, 0.6, 0.2, 0.045, 0.02, '#5fa03c')
    return s
  },
  orchidea: () => {
    const s = nowy()
    lodyga(s, 0, 0, 0.36, 4, '#4f8a3a')
    for (const [x, y, z] of [
      [0, 0.36, 0],
      [0.05, 0.26, 0.05],
      [-0.05, 0.2, 0.04]
    ] as const) {
      for (let i = 0; i < 5; i++) listek(s, x, y, z, i * 1.257, 0.12, 0.05, 0.05, i % 2 ? '#e858b0' : '#f58ac8')
      s.ico(x, y + 0.03, z, 0.028, '#ffe04a')
    }
    return s
  },
  ped: () => nowy().add(floraShape('ped', 2), 0, 0, 0, 0, 1.25),
  wisnia: () => {
    const s = nowy()
    s.tube(
      [
        [-0.16, 0.02, 0],
        [0, 0.16, 0],
        [0.14, 0.4, 0.02]
      ],
      0.022,
      '#5a3c34',
      {sides: 4, r2: 0.01}
    )
    for (const [x, y, z] of [
      [0, 0.19, 0.02],
      [0.07, 0.29, -0.03],
      [0.14, 0.4, 0.02],
      [-0.08, 0.12, 0.04]
    ] as const) {
      for (let i = 0; i < 5; i++) listek(s, x, y, z, i * 1.257 + x * 9, 0.085, 0.04, 0.035, i % 2 ? '#ffd3e0' : '#f7a8c0')
      s.ico(x, y + 0.02, z, 0.02, '#e0567a')
    }
    return s
  },
  moneta: () => {
    const s = nowy(0.9)
    for (let i = 0; i < 12; i++) {
      const at = (k: number, r: number): [number, number] => [Math.cos((k / 12) * 6.2832) * r, 0.2 + Math.sin((k / 12) * 6.2832) * r]
      const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [at(i, 0.2), at(i + 1, 0.2), at(i + 1, 0.07), at(i, 0.07)]
      const c = i % 2 ? '#e8b53a' : '#f5cc58'
      s.quad([ax, ay, 0.02], [bx, by, 0.02], [cx, cy, 0.02], [dx, dy, 0.02], c).quad(
        [bx, by, -0.02],
        [ax, ay, -0.02],
        [dx, dy, -0.02],
        [cx, cy, -0.02],
        shade(c, 0.86)
      )
      s.quad([ax, ay, -0.02], [bx, by, -0.02], [bx, by, 0.02], [ax, ay, 0.02], '#c9942a')
    }
    return turned(s, -0.15)
  },
  // Czarny kamień z kosmosu: z pęknięć jeszcze świeci
  meteoryt: () => {
    const s = nowy(0.6)
    s.ico(0, 0.17, 0, 0.2, ['#2b2730', '#3d3742', '#1f1c24'], {jag: 0.2, seed: 6})
    s.look({neon: 0.9})
    for (const [x, y, z, r] of [
      [0.1, 0.24, 0.12, 0.05],
      [-0.12, 0.16, 0.12, 0.042],
      [0.02, 0.33, -0.02, 0.045],
      [0.15, 0.13, -0.06, 0.04]
    ] as const)
      s.ico(x, y, z, r, '#ff8a3c', {squash: 0.6, jag: 0.2, seed: 2})
    return s
  },
  obsydian: () => {
    const s = nowy(0.95)
    return s
      .ico(0, 0.15, 0, 0.18, ['#2a2433', '#3c3348', '#1e1a26'], {jag: 0.24, seed: 3})
      .ico(0.17, 0.07, 0.06, 0.09, ['#3c3348', '#2a2433'], {jag: 0.24, seed: 8})
  },
  sol: () => {
    const s = nowy(0.7)
    return s
      .box(0, 0, 0, 0.22, 0.24, 0.22, '#fff6f4', {top: '#ffffff'})
      .box(0.13, 0, 0.1, 0.15, 0.13, 0.15, '#f7dcd8')
      .box(-0.12, 0, 0.09, 0.12, 0.17, 0.12, '#fbe8e4')
  },
  kokos: () => {
    const s = nowy()
    s.ico(0, 0.17, 0, 0.18, ['#7a5434', '#8d6440', '#6b4729'], {detail: 1, jag: 0.05, seed: 2})
    for (let i = 0; i < 3; i++) s.ico(Math.cos(i * 2.1) * 0.05, 0.3 + (i ? 0 : 0.02), 0.09 + Math.sin(i * 2.1) * 0.05, 0.026, '#33211a')
    return s
  },
  rozgwiazda: () => {
    const s = nowy()
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 1.57
      const at = (r: number, t: number, z: number): Vec => [Math.cos(t) * r, 0.2 + Math.sin(t) * r, z]
      const c = i % 2 ? '#f2703a' : '#f58a4a'
      const [m, l, r, t] = [at(0, 0, 0.06), at(0.08, a + 0.63, 0), at(0.08, a - 0.63, 0), at(0.21, a, 0)]
      s.tri(m, t, l, c).tri(m, r, t, shade(c, 1.08)).tri(l, t, r, shade(c, 0.7))
      s.ico(Math.cos(a) * 0.1, 0.2 + Math.sin(a) * 0.1, 0.035, 0.014, '#ffe2b0')
    }
    return turned(s, -0.35)
  },
  perla: () => {
    const s = nowy(0.3)
    for (const [y, k] of [
      [0.04, 0],
      [0.09, 1]
    ] as const)
      for (let i = 0; i < 7; i++)
        listek(
          s,
          0,
          y,
          k ? -0.12 : 0,
          k ? 1.0 + i * 0.19 : 0.4 + i * 0.4,
          k ? 0.05 : 0.22,
          0.08,
          k ? 0.26 : 0.03,
          i % 2 ? '#b8a0c0' : '#d3bfd8'
        )
    return s.as({gloss: 1, neon: 0.2}, q => q.ico(0, 0.13, 0.05, 0.085, ['#fffaf2', '#f6ecf4'], {detail: 1}))
  },
  butelka: () => {
    const s = nowy(0.95)
    s.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.125, 0.05],
        [0.125, 0.22],
        [0.05, 0.31],
        [0.045, 0.4]
      ],
      ['#2f7f62', '#4fae86', '#6cc49c', '#3f9672'],
      8
    )
    s.as({gloss: 0}, q => {
      q.cylinder(0, 0.39, 0, 0.038, 0.07, '#c99a5f', {r2: 0.045, sides: 7, top: '#dcb27a'})
      // Zwinięty list widać przez szkło; w tej skali szkło i tak jest umowne
      q.bevel(0, 0.055, 0.102, 0.11, 0.17, 0.05, '#fff3d6', {r: 0.015}).box(0, 0.12, 0.115, 0.115, 0.035, 0.05, '#e2543c')
    })
    return turned(s, -0.1, 0, 0.42)
  },
  dynia: () => nowy().add(floraShape('dynia', 0), 0, 0, 0, 0, 1)
}

const zrobione = new Map<FindId, Shape>()
export function findShape(id: FindId): Shape {
  let s = zrobione.get(id)
  if (!s) zrobione.set(id, (s = SKARBY[id]()))
  return s
}

/** Iskra nad znaleziskiem: po niej widać je z daleka */
export function sparkShape(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 1})
  const r = 0.085
  const w = 0.026
  for (const [dx, dy, dz] of [
    [0, 1, 0],
    [0, -1, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1]
  ] as const)
    beam(s, [0, 0, 0], [dx * r * (dy ? 1.5 : 1), dy * r * 1.5, dz * r], w, w, '#fff3b0', {tip: 0})
  return s
}
