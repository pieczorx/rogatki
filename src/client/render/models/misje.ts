import type {Rzecz, Zwierz} from '../../../shared/misje.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {parkedShape} from './cars.ts'
import {faunaShape} from './fauna.ts'
import {propShape} from './props.ts'
import {parcelShape} from './rzeczy.ts'
import {beam, disc, stick, turned} from './tools.ts'
import {gate} from './zabawy.ts'

/**
 * Rekwizyty misji. Niesione mają około 0,3 pola i stoją na y = 0, bo wiszą nad głową albo przy łapie;
 * stojące są w skali świata, trochę przerysowane, żeby z góry było widać, dokąd iść.
 */

const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})
const DREWNO = '#b98650'
const PAPIER = '#fbf6e6'

const garnek = (): Shape => {
  const s = nowy(0.6)
  s.lathe(
    0,
    0,
    0,
    [
      [0.11, 0],
      [0.145, 0.03],
      [0.15, 0.17],
      [0.165, 0.185],
      [0.14, 0.185],
      [0.13, 0.08],
      [0, 0.07]
    ],
    ['#c9382e', '#d8453a', '#f4ead2', '#f4ead2', '#8e2a22', '#6f201a'],
    9
  )
  for (const x of [-0.19, 0.19]) s.box(x, 0.11, 0, 0.07, 0.035, 0.1, '#2c3040', {bottom: true})
  return s
}

const pokrywka = (): Shape =>
  nowy(0.6)
    .lathe(
      0,
      0,
      0,
      [
        [0.17, 0],
        [0.16, 0.03],
        [0.06, 0.075],
        [0, 0.08]
      ],
      ['#f4ead2', '#d8453a', '#c9382e'],
      9
    )
    .ico(0, 0.105, 0, 0.035, '#2c3040')

/** Kanciasty stos kartek z opaską */
const listy = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 4; i++)
    s.add(nowy().box(0, i * 0.03, 0, 0.27, 0.026, 0.18, i % 2 ? PAPIER : '#efe2c2', {bottom: true}), 0, 0, 0, i * 0.13)
  s.quad([-0.1, 0.119, 0.07], [0.1, 0.119, 0.07], [0.1, 0.119, -0.05], [-0.1, 0.119, -0.05], '#fff')
  return s.box(0.07, 0.119, -0.035, 0.05, 0.004, 0.05, '#d8453a')
}

const tort = (): Shape => {
  const s = nowy(0.3)
  const layers = [
    [0.19, '#f7d9df'],
    [0.14, '#fbf3df'],
    [0.09, '#f7b9c6']
  ] as const
  disc(s, 0, 0.002, 0, 0.22, '#e9e4d8', 10)
  layers.forEach(([r, color], i) => {
    s.cylinder(0, 0.01 + i * 0.085, 0, r, 0.085, color, {sides: 10, top: shade(color, 1.08)})
    for (let k = 0; k < 6; k++) s.ico(Math.cos(k) * r * 0.86, 0.1 + i * 0.085, Math.sin(k) * r * 0.86, 0.02, '#d8322a')
  })
  s.cylinder(0, 0.265, 0, 0.012, 0.07, '#6db7dc', {sides: 5})
  return s.as({neon: 0.9}, q => q.ico(0, 0.355, 0, 0.022, '#ffd23f', {squash: 1.6}))
}

const kwiatek = (s: Shape, x: number, z: number, h: number, color: string): void => {
  stick(s, [x * 0.35, 0.04, z * 0.35], [x, h, z], 0.009, '#5c9a3f')
  s.ico(x, h, z, 0.045, color, {squash: 0.75})
  s.ico(x, h + 0.03, z, 0.018, '#ffd23f')
}

const bukiet = (): Shape => {
  const s = nowy()
  s.cylinder(0, 0, 0, 0.03, 0.15, '#f1dcc0', {r2: 0.09, sides: 7})
  for (const [i, color] of ['#e2453c', '#ef8fb0', '#ffc83d', '#8c6bb8', '#e2453c', '#fff'].entries()) {
    const a = i * 1.05
    kwiatek(s, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.24 + (i % 2) * 0.03, color)
  }
  kwiatek(s, 0, 0, 0.3, '#ef8fb0')
  return s
}

const walizka = (): Shape => {
  const s = nowy(0.2)
  s.bevel(0, 0, 0, 0.36, 0.24, 0.13, '#8a5a34', {r: 0.03, bottom: true})
  for (const x of [-0.1, 0.1]) s.box(x, -0.002, 0, 0.03, 0.246, 0.138, '#5e3a20', {bottom: true})
  s.box(0, 0.24, 0, 0.12, 0.035, 0.03, '#2c3040')
  return s.box(0.05, 0.1, 0.067, 0.07, 0.06, 0.004, '#ffc83d')
}

const klucze = (): Shape => {
  const s = nowy(0.8)
  const klucz = (color: string): Shape => {
    const k = nowy(0.8)
    k.lathe(
      0,
      0,
      0,
      [
        [0.03, 0],
        [0.055, 0.012],
        [0.03, 0.024]
      ],
      color,
      8
    )
    k.box(0.12, 0, 0, 0.15, 0.022, 0.026, color, {bottom: true})
    for (const x of [0.15, 0.185]) k.box(x, 0, 0.026, 0.018, 0.022, 0.035, color, {bottom: true})
    return k
  }
  s.add(klucz('#e0b13a'), 0, 0.1, 0, 0.4, 1.3)
  s.add(klucz('#c9d2de'), 0, 0.12, 0, -0.5, 1.15)
  return s.add(klucz('#c98a4a'), 0, 0.14, 0, 1.4, 1.05)
}

const kosz = (): Shape => {
  const s = nowy()
  s.lathe(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.17, 0.13],
      [0.19, 0.14],
      [0.15, 0.13],
      [0, 0.1]
    ],
    ['#c08a4c', '#d9a860', '#a8763c', '#8a5f3c'],
    9
  )
  for (const [x, z, color] of [
    [-0.06, 0.04, '#fff'],
    [0.07, 0.02, '#6db7dc'],
    [0, -0.07, '#ef8fb0']
  ] as const)
    s.ico(x, 0.14, z, 0.06, color, {squash: 0.6, jag: 0.2})
  return s.tube(
    [
      [-0.17, 0.13, 0],
      [-0.12, 0.27, 0],
      [0, 0.32, 0],
      [0.12, 0.27, 0],
      [0.17, 0.13, 0]
    ],
    0.012,
    '#a8763c'
  )
}

const wiadro = (): Shape => {
  const s = nowy(0.7)
  s.lathe(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.15, 0.2],
      [0.16, 0.21],
      [0.14, 0.2],
      [0.13, 0.15]
    ],
    ['#8d9aac', '#c9d2de', '#aab5c4', '#6b7687'],
    9
  )
  disc(s, 0, 0.16, 0, 0.135, '#5fb4dc', 9)
  return s.tube(
    [
      [-0.15, 0.2, 0],
      [-0.1, 0.3, 0],
      [0.1, 0.3, 0],
      [0.15, 0.2, 0]
    ],
    0.009,
    '#5a6474'
  )
}

const ul = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 4; i++)
    s.cylinder(0, i * 0.065, 0, 0.15 - i * 0.022, 0.065, i % 2 ? '#e8b545' : '#d79a2c', {r2: 0.135 - i * 0.03, sides: 9})
  s.ico(0, 0.03, 0.14, 0.032, '#3a2a1c', {squash: 0.7})
  for (const [x, y, z] of [
    [0.17, 0.2, 0.05],
    [-0.13, 0.27, 0.08],
    [0.05, 0.33, -0.1]
  ] as const)
    s.ico(x, y, z, 0.02, ['#ffc83d', '#2a2118'], {squash: 0.8})
  return s
}

const patyki = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 7; i++) {
    const y = 0.03 + Math.floor(i / 3) * 0.045
    stick(
      s,
      [-0.19 + (i % 2) * 0.03, y, -0.06 + (i % 3) * 0.055],
      [0.18, y + 0.02, -0.04 + ((i * 2) % 3) * 0.05],
      0.02,
      i % 2 ? '#8a5f3c' : '#a37446'
    )
  }
  return s
}

const deski = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 6; i++)
    s.add(
      nowy().box(0, 0, 0, 0.44, 0.03, 0.09, i % 2 ? DREWNO : '#cf9d63', {bottom: true}),
      0,
      0.034 * Math.floor(i / 2),
      i % 2 ? 0.055 : -0.055,
      (i - 2) * 0.05
    )
  return s
}

const latarka = (): Shape => {
  const s = nowy(0.4)
  s.cylinder(0, 0, 0, 0.09, 0.03, '#2c3040', {sides: 8})
  s.cylinder(0, 0.18, 0, 0.09, 0.05, '#2c3040', {r2: 0.03, sides: 8})
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    stick(s, [Math.cos(a) * 0.075, 0.03, Math.sin(a) * 0.075], [Math.cos(a) * 0.075, 0.18, Math.sin(a) * 0.075], 0.008, '#2c3040')
  }
  s.as({neon: 1}, q => q.ico(0, 0.1, 0, 0.05, '#ffd98a', {squash: 1.3}))
  return s.tube(
    [
      [-0.05, 0.22, 0],
      [-0.05, 0.29, 0],
      [0.05, 0.29, 0],
      [0.05, 0.22, 0]
    ],
    0.008,
    '#2c3040'
  )
}

const parasol = (): Shape => {
  const s = nowy(0.3)
  stick(s, [0, 0, 0], [0, 0.34, 0], 0.011, '#5e3a20')
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]
    const rim = (t: number): Vec => [Math.cos(t) * 0.23, 0.24, -Math.sin(t) * 0.23]
    const color = i % 2 ? '#e2453c' : '#fbf3df'
    s.tri(rim(a), rim(b), [0, 0.35, 0], color).tri(rim(b), rim(a), [0, 0.35, 0], shade(color, 0.75))
  }
  return s
}

const szafa = (): Shape => {
  const s = nowy(0.25)
  s.bevel(0, 0.03, 0, 0.42, 0.62, 0.22, '#7a4a28', {r: 0.02, bottom: true})
  s.box(0, 0.65, 0, 0.47, 0.05, 0.27, '#8f5a32', {taper: 1.05, bottom: true})
  for (const x of [-0.1, 0.1]) {
    s.box(x, 0.08, 0.112, 0.17, 0.52, 0.012, '#94603a')
    s.ico(x * 0.25, 0.34, 0.128, 0.016, '#e0b13a')
  }
  s.as({gloss: 1}, q => q.box(-0.1, 0.2, 0.12, 0.1, 0.32, 0.006, '#bfe4f2'))
  for (const x of [-0.17, 0.17]) s.box(x, 0, 0, 0.05, 0.04, 0.18, '#5e3a20')
  return s
}

const ksiazka = (): Shape =>
  nowy()
    .box(0, 0, 0, 0.24, 0.018, 0.3, '#2f6b4a', {bottom: true})
    .box(0.005, 0.018, 0, 0.215, 0.04, 0.275, PAPIER)
    .box(0, 0.058, 0, 0.24, 0.018, 0.3, '#2f6b4a')
    .box(0.02, 0.076, -0.03, 0.12, 0.004, 0.08, '#ffc83d')

const worek = (): Shape =>
  nowy()
    .lathe(
      0,
      0,
      0,
      [
        [0.12, 0],
        [0.17, 0.06],
        [0.15, 0.18],
        [0.05, 0.24],
        [0.09, 0.29],
        [0, 0.27]
      ],
      ['#c2a474', '#cfb384', '#b99a68', '#a88957', '#8d7146'],
      8
    )
    .cylinder(0, 0.232, 0, 0.056, 0.022, '#8a3b2e', {sides: 8})

const ryba = (): Shape => {
  const s = nowy(0.7)
  s.add(
    turned(
      nowy(0.7).lathe(
        0,
        0,
        0,
        [
          [0, -0.2],
          [0.07, -0.06],
          [0.075, 0.05],
          [0.02, 0.17],
          [0, 0.18]
        ],
        ['#7f98a3', '#9fb6bf', '#8aa4af', '#6f8894'],
        7
      ),
      0,
      0,
      Math.PI / 2
    ),
    0,
    0.09,
    0
  )
  for (const [y, z] of [
    [0.17, 0],
    [0.01, 0]
  ] as const)
    s.tri([-0.15, 0.09, 0], [-0.26, y, z], [-0.21, 0.09, 0.012], '#6f8894').tri(
      [-0.15, 0.09, 0],
      [-0.21, 0.09, -0.012],
      [-0.26, y, z],
      '#5f7884'
    )
  for (const z of [-0.045, 0.045]) s.ico(0.13, 0.11, z, 0.014, '#1d1a1c')
  return s
}

const chochla = (): Shape => {
  const s = nowy(0.8)
  stick(s, [0, 0.05, 0], [0.05, 0.34, 0], 0.013, '#c9d2de')
  return s.lathe(
    0,
    0,
    0,
    [
      [0, 0],
      [0.07, 0.02],
      [0.085, 0.07],
      [0.07, 0.07],
      [0, 0.03]
    ],
    ['#aab5c4', '#c9d2de', '#dfe6ee', '#8d9aac'],
    8
  )
}

const aparat = (): Shape => {
  const s = nowy(0.5)
  s.bevel(0, 0, 0, 0.26, 0.17, 0.1, '#2c3040', {r: 0.02, bottom: true})
  s.box(0, 0.17, 0, 0.09, 0.04, 0.07, '#3a4152')
  s.barrel(0, 0.085, 0.08, 0.06, 0.07, '#565c6e', {along: 'z', cap: '#6db7dc'})
  return s.box(0.09, 0.17, 0, 0.04, 0.02, 0.04, '#e2453c')
}

const zaba = (): Shape => {
  const s = nowy(0.5)
  s.ico(0, 0.06, 0, 0.09, ['#5fae45', '#6fbf52', '#529b3b'], {squash: 0.7})
  for (const z of [-0.045, 0.045]) {
    s.ico(0.05, 0.125, z, 0.028, '#7acb5c')
    s.ico(0.068, 0.13, z, 0.013, '#1d1a1c')
    s.ico(-0.03, 0.03, z * 2, 0.045, '#4c9238', {squash: 0.6})
  }
  return s
}

const butelka = (): Shape => {
  const s = nowy(0.9)
  s.lathe(
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.065, 0.15],
      [0.025, 0.21],
      [0.025, 0.27],
      [0, 0.27]
    ],
    ['#4f9f7a', '#62b48c', '#4f9f7a', '#3d8262'],
    8
  )
  s.cylinder(0, 0.26, 0, 0.022, 0.035, '#c99a5f', {sides: 6})
  return s.box(0, 0.05, 0.05, 0.06, 0.09, 0.03, PAPIER)
}

const kamien = (): Shape =>
  nowy(0.3)
    .ico(0, 0.09, 0, 0.13, ['#8a8d98', '#9ea2ae', '#777a86'], {jag: 0.25, squash: 0.8, seed: 4, flat: 0.8})
    .as({gloss: 1, neon: 0.25}, q => q.ico(0.05, 0.17, 0.04, 0.04, '#9fe0ea', {jag: 0.4, seed: 2}))

const skrzynka = (): Shape => {
  const s = nowy(0.3)
  stick(s, [0, 0, 0], [0, 0.3, 0], 0.022, '#7a5533')
  s.bevel(0, 0.29, 0, 0.15, 0.14, 0.22, '#d8453a', {r: 0.03, bottom: true})
  s.box(0.078, 0.37, 0, 0.004, 0.02, 0.13, '#3a1512')
  return s.box(0, 0.4, 0.13, 0.02, 0.1, 0.02, '#ffc83d')
}

const pranie = (): Shape => {
  const s = nowy()
  // Kalesony w groszki, rozłożone na trawie
  for (const z of [-0.055, 0.055]) s.box(-0.06, 0.02, z, 0.26, 0.03, 0.09, '#fff', {bottom: true})
  s.box(0.11, 0.02, 0, 0.1, 0.035, 0.21, '#f5f2ea', {bottom: true})
  for (const [x, z] of [
    [-0.12, -0.06],
    [-0.04, 0.05],
    [0.03, -0.04],
    [0.1, 0.05],
    [-0.15, 0.06],
    [0.11, -0.05]
  ] as const)
    disc(s, x, 0.057, z, 0.018, '#e2453c', 6)
  return s
}

const karmnik = (): Shape => {
  const s = nowy()
  stick(s, [0, 0, 0], [0, 0.3, 0], 0.025, '#7a5533')
  s.box(0, 0.3, 0, 0.3, 0.025, 0.24, DREWNO, {bottom: true})
  for (const [x, z] of [
    [-0.12, -0.09],
    [0.12, -0.09],
    [-0.12, 0.09],
    [0.12, 0.09]
  ] as const)
    stick(s, [x, 0.32, z], [x, 0.44, z], 0.012, '#8a5f3c')
  s.gable(0, 0.44, 0, 0.36, 0.12, 0.3, '#a8382a', {wall: DREWNO})
  return s.ico(0, 0.33, 0, 0.06, ['#e8c15a', '#d9a83a'], {squash: 0.4, jag: 0.2})
}

const kopiec = (): Shape =>
  nowy()
    .ico(0, 0.02, 0, 0.24, ['#8a6a43', '#a9835a', '#7a5a36'], {squash: 0.55, jag: 0.22, seed: 5, flat: 0.1})
    .add(turned(nowy().box(0, 0, 0, 0.34, 0.012, 0.06, '#d8322a', {bottom: true}), 0, 0.8), 0, 0.14, 0)
    .add(turned(nowy().box(0, 0, 0, 0.34, 0.012, 0.06, '#d8322a', {bottom: true}), 0, -0.8), 0, 0.145, 0)

/** Coś małego błyszczy w trawie */
const lupa = (): Shape => {
  const s = nowy(0.9)
  s.as({neon: 0.5}, q => q.ico(0, 0.09, 0, 0.055, ['#fff3b0', '#ffc83d'], {squash: 1.5}))
  return s.box(0, 0.005, 0, 0.17, 0.012, 0.12, PAPIER, {bottom: true})
}

const slad = (): Shape => {
  const s = nowy()
  for (const [x, z] of [
    [-0.14, -0.08],
    [0.1, 0.08]
  ] as const) {
    disc(s, x + 0.05, 0.012, z, 0.075, '#4a3524', 8, 0.05)
    disc(s, x - 0.07, 0.012, z, 0.045, '#4a3524', 8, 0.04)
  }
  return s
}

const tarcza = (): Shape => {
  const s = nowy()
  for (const z of [-0.2, 0.2]) stick(s, [-0.03, 0, z], [0.02, 0.62, z * 0.7], 0.02, '#8a5f3c')
  ;[0.27, 0.2, 0.13, 0.06].forEach((r, i) =>
    s.add(turned(disc(nowy(), 0, 0, 0, r, i % 2 ? PAPIER : '#d8322a', 12), 0, 0, -Math.PI / 2), 0.03 + i * 0.006, 0.42, 0)
  )
  s.add(turned(disc(nowy(), 0, 0, 0, 0.27, DREWNO, 12), 0, 0, Math.PI / 2), 0.026, 0.42, 0)
  return s
}

const szlaban = (): Shape => {
  const s = nowy(0.2)
  s.bevel(-0.7, 0, 0, 0.16, 0.36, 0.16, '#3a4152', {r: 0.03})
  s.bevel(0.72, 0, 0, 0.08, 0.27, 0.08, '#3a4152', {r: 0.02})
  for (let i = 0; i < 10; i++) s.box(-0.62 + i * 0.145, 0.27, 0, 0.145, 0.055, 0.045, i % 2 ? '#fbf3df' : '#d8322a', {bottom: true})
  return s.as({neon: 0.8}, q => q.ico(-0.7, 0.4, 0, 0.045, '#ff4a34'))
}

const pacholek = (): Shape => {
  const s = nowy(0.2)
  s.bevel(0, 0, 0, 0.26, 0.03, 0.26, '#c85a1e', {r: 0.02})
  return s
    .cylinder(0, 0.03, 0, 0.095, 0.13, '#ef6f2a', {r2: 0.066, sides: 8})
    .cylinder(0, 0.16, 0, 0.066, 0.09, '#fff', {r2: 0.045, sides: 8})
    .cylinder(0, 0.25, 0, 0.045, 0.1, '#ef6f2a', {r2: 0.02, sides: 8})
}

const latarnia = (pali: boolean): Shape => {
  const s = nowy(0.3)
  s.cylinder(0, 0, 0, 0.07, 0.06, '#2c3040', {r2: 0.04, sides: 7})
  stick(s, [0, 0.05, 0], [0, 0.72, 0], 0.022, '#2c3040')
  // Zgaszona ma szare szkło: z daleka widać, której brakuje światła
  s.as(pali ? {neon: 1} : {gloss: 0.5}, q => q.ico(0, 0.8, 0, 0.075, pali ? '#ffe2a0' : '#59606f'))
  return s.cylinder(0, 0.86, 0, 0.1, 0.06, '#2c3040', {r2: 0.02, sides: 7})
}
const lampa = (): Shape => latarnia(true)
export const zgaszona = (): Shape => latarnia(false)

const ognisko = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    s.ico(Math.cos(a) * 0.24, 0.02, Math.sin(a) * 0.24, 0.06, '#8a8d98', {jag: 0.2, seed: i})
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3
    stick(s, [Math.cos(a) * 0.18, 0.02, Math.sin(a) * 0.18], [0, 0.17, 0], 0.025, '#6e4526')
  }
  return s.as({neon: 1}, q => {
    q.cylinder(0, 0.06, 0, 0.1, 0.27, '#ff8a2a', {r2: 0, sides: 6})
    q.cylinder(0.05, 0.05, 0.03, 0.06, 0.19, '#ffd23f', {r2: 0, sides: 5})
    q.cylinder(-0.05, 0.05, -0.02, 0.05, 0.16, '#ff5a2a', {r2: 0, sides: 5})
  })
}

const balwan = (): Shape => {
  const s = nowy()
  for (const [y, r] of [
    [0.13, 0.16],
    [0.34, 0.12],
    [0.5, 0.085]
  ] as const)
    s.ico(0, y, 0, r, ['#fff', '#eaf2fb', '#dbe8f6'], {detail: 1, jag: 0.05, seed: 3})
  s.add(turned(nowy().cylinder(0, 0, 0, 0.018, 0.12, '#ef7a2a', {r2: 0, sides: 6}), 0, 0, -Math.PI / 2), 0.075, 0.5, 0)
  for (const z of [-0.03, 0.03]) s.ico(0.075, 0.53, z, 0.012, '#1d1a1c')
  s.cylinder(0, 0.56, 0, 0.09, 0.015, '#2c3040', {sides: 8}).cylinder(0, 0.575, 0, 0.055, 0.09, '#2c3040', {sides: 8})
  for (const z of [-1, 1]) stick(s, [0, 0.36, z * 0.1], [0.04, 0.45, z * 0.28], 0.01, '#6e4526')
  return s
}

const plot = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 6; i++) {
    const [x, tilt] = [-0.42 + i * 0.165, i === 3 ? 0.42 : i === 4 ? -0.2 : 0]
    s.add(turned(nowy().box(0, 0, 0, 0.09, 0.34, 0.025, i % 2 ? DREWNO : '#cf9d63', {taperZ: 1}), 0, 0, tilt), x, 0, 0)
  }
  beam(s, [-0.46, 0.12, -0.03], [0.44, 0.12, -0.03], 0.03, 0.03, '#8a5f3c')
  return s
}

const kram = (): Shape => {
  const s = nowy()
  for (const [x, z] of [
    [-0.34, -0.2],
    [0.34, -0.2],
    [-0.34, 0.2],
    [0.34, 0.2]
  ] as const)
    stick(s, [x, 0, z], [x, 0.56, z], 0.02, '#8a5f3c')
  s.box(0, 0, 0.18, 0.68, 0.22, 0.08, DREWNO).box(0, 0.22, 0.17, 0.74, 0.025, 0.16, '#cf9d63')
  for (let i = 0; i < 6; i++) {
    const x = -0.34 + i * 0.136
    const color = i % 2 ? '#fbf3df' : '#e2453c'
    s.quad([x, 0.5, 0.32], [x + 0.136, 0.5, 0.32], [x + 0.136, 0.64, -0.22], [x, 0.64, -0.22], color)
    s.quad([x, 0.64, -0.22], [x + 0.136, 0.64, -0.22], [x + 0.136, 0.5, 0.32], [x, 0.5, 0.32], shade(color, 0.72))
  }
  for (const [x, color] of [
    [-0.2, '#ffc83d'],
    [0, '#e2453c'],
    [0.2, '#6fae45']
  ] as const)
    s.ico(x, 0.28, 0.17, 0.05, color, {squash: 0.7})
  return s
}

const dziura = (): Shape => {
  const s = nowy()
  disc(s, 0, 0.012, 0, 0.27, '#5a4632', 9, 0.2)
  disc(s, 0.02, 0.016, 0.01, 0.17, '#3a2c20', 8, 0.12)
  for (let i = 0; i < 5; i++) s.ico(Math.cos(i * 1.3) * 0.26, 0.02, Math.sin(i * 1.3) * 0.2, 0.035, '#7d6a52', {jag: 0.3, seed: i})
  return s
}

const lawka = (): Shape => {
  const s = nowy()
  for (const x of [-0.24, 0.24]) s.box(x, 0, 0, 0.035, 0.13, 0.17, '#2c3040')
  for (let i = 0; i < 3; i++) s.box(0, 0.13, -0.06 + i * 0.06, 0.62, 0.02, 0.05, i % 2 ? '#cf9d63' : DREWNO, {bottom: true})
  for (let i = 0; i < 2; i++) s.box(0, 0.2 + i * 0.07, -0.1 - i * 0.015, 0.62, 0.05, 0.02, i ? '#cf9d63' : DREWNO, {bottom: true})
  return s
}

const plakat = (): Shape => {
  const s = nowy()
  for (const x of [-0.13, 0.13]) stick(s, [x, 0, 0], [x, 0.5, 0], 0.016, '#7a5533')
  s.box(0, 0.2, 0.015, 0.36, 0.28, 0.015, PAPIER, {bottom: true})
  s.box(0, 0.4, 0.024, 0.28, 0.045, 0.004, '#d8322a').box(0, 0.33, 0.024, 0.2, 0.025, 0.004, '#3a4152')
  return s.box(0, 0.24, 0.024, 0.24, 0.05, 0.004, '#ffc83d')
}

export const MODELE: Record<Rzecz, () => Shape> = {
  garnek,
  pokrywka,
  termos: () => garnek().add(pokrywka(), 0, 0.18, 0, 0, 0.95),
  listy,
  tort,
  bukiet,
  walizka,
  klucze,
  kosz,
  paczka: () => nowy().add(parcelShape(), 0, 0, 0, 0.3),
  wiadro,
  ul,
  patyki,
  deski,
  latarka,
  parasol,
  szafa,
  ksiazka,
  worek,
  ryba,
  chochla,
  aparat,
  zaba,
  butelka,
  kamien,
  skrzynka,
  pranie,
  karmnik,
  kopiec,
  lupa,
  slad,
  tarcza,
  szlaban,
  auto: () => parkedShape(3),
  pacholek,
  lampa,
  ognisko,
  balwan,
  plot,
  kram,
  dziura,
  lawka,
  plakat,
  meta: () => gate(true)
}

const koza = (): Shape => {
  const s = nowy()
  s.bevel(0, 0.16, 0, 0.3, 0.16, 0.15, '#f1ebdf', {r: 0.04, bottom: true})
  s.box(0.17, 0.26, 0, 0.09, 0.13, 0.09, '#f1ebdf', {taper: 0.9, bottom: true})
  s.bevel(0.24, 0.33, 0, 0.16, 0.09, 0.09, '#e6dcc8', {r: 0.025, bottom: true})
  s.box(0.27, 0.26, 0, 0.03, 0.07, 0.03, '#cbbfa6', {taper: 1.4, bottom: true})
  for (const z of [-0.032, 0.032]) {
    stick(s, [0.2, 0.42, z], [0.14, 0.52, z * 1.7], 0.013, '#8d7a5c')
    s.ico(0.285, 0.385, z * 1.35, 0.011, '#1d1a1c')
    for (const x of [-0.11, 0.1]) s.box(x, 0, z * 1.7, 0.038, 0.17, 0.038, '#d9ceb6')
  }
  s.box(-0.17, 0.28, 0, 0.05, 0.05, 0.03, '#d9ceb6', {bottom: true})
  return s.cylinder(0.17, 0.285, 0, 0.066, 0.02, '#d8322a', {sides: 8}).as({gloss: 0.9}, q => q.ico(0.2, 0.265, 0, 0.022, '#ffc83d'))
}

const kura = (): Shape => {
  const s = nowy()
  s.ico(0, 0.13, 0, 0.11, ['#c8763a', '#b8652c', '#d98a4a'], {squash: 0.85})
  s.ico(0.09, 0.23, 0, 0.055, '#d98a4a')
  s.add(turned(nowy().cylinder(0, 0, 0, 0.015, 0.05, '#ffb52e', {r2: 0, sides: 5}), 0, 0, -Math.PI / 2), 0.135, 0.225, 0)
  for (const x of [0.06, 0.09, 0.12]) s.ico(x, 0.29, 0, 0.02, '#d8322a')
  for (const z of [-0.035, 0.035]) {
    s.ico(0.125, 0.24, z, 0.01, '#1d1a1c')
    stick(s, [0, 0.06, z], [0.01, 0, z], 0.009, '#ffb52e')
  }
  s.tri([-0.08, 0.15, 0.03], [-0.2, 0.27, 0], [-0.08, 0.2, -0.03], '#7a3f1c').tri(
    [-0.08, 0.2, -0.03],
    [-0.2, 0.27, 0],
    [-0.08, 0.15, 0.03],
    '#7a3f1c'
  )
  return s
}

/** Kaczuszki są jedną bryłą: pięć sztuk gęsiego */
const kaczki = (): Shape => {
  const s = nowy()
  for (let i = 0; i < 5; i++) s.add(faunaShape('kaczatko'), 0.25 - i * 0.2, 0, i % 2 ? 0.035 : -0.035, i % 2 ? 0.15 : -0.1, 1.5)
  return s
}

/** Zwierzęta, które idą za graczem; przodem w +X */
export const ZWIERZETA: Record<Zwierz, () => Shape> = {krowa: () => propShape('krowa', 1), koza, kura, kaczki}

/** Wykrzyknik nad głową kogoś, kto ma sprawę; `czeka` to ktoś, do kogo właśnie się idzie */
export function wykrzyknik(czeka: boolean): Shape {
  const [a, b] = czeka ? ['#7ed957', '#4aa52c'] : ['#ffd23f', '#e09a1c']
  const s = new Shape().look({season: 'czysty', neon: 0.75})
  s.cylinder(0, 0.13, 0, 0.032, 0.22, a!, {r2: 0.062, sides: 6, top: '#fff6dc'})
  return s.ico(0, 0.06, 0, 0.042, [a!, b!])
}
