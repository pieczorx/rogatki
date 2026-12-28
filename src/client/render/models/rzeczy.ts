import {Matrix4} from 'three'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import type {RegionGoods} from '../../../shared/catalog/types.ts'
import type {GearId} from '../../../shared/characters.ts'
import {gearShape} from '../chars/jednoslady.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {NOWE_RZECZY_3D} from './rzeczy-nowe/index.ts'
import {findShape} from './skarby.ts'
import {beam, decal, disc, stick, turned} from './tools.ts'

/**
 * Rzeczy ze sklepów i towary krain. Stoją na y = 0 przodem do +Z i mają około pół pola wysokości:
 * na ladzie widać je z bliska, a nad głową właściciela z góry, więc szczegółów jest mało i są duże.
 */

const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})
const {cos, PI, sin} = Math
const TAU = PI * 2

const ZLOTO = '#f3bb34'
const ZLOTO_C = '#c98a1a'
const STAL = '#c3ccd8'
const GRAFIT = '#343a4a'
const DREWNO = '#a8753f'
const KREM = '#fbf3df'
const CZERWONY = '#d8382c'

/** Talerz, na którym leży całe jedzenie */
const talerz = (s: Shape, r = 0.3): Shape =>
  s.lathe(
    0,
    0,
    0,
    [
      [r * 0.55, 0],
      [r, 0.045],
      [r * 0.9, 0.05],
      [r * 0.6, 0.025],
      [0, 0.025]
    ],
    ['#dfe6ee', '#ffffff', '#e8eef4', '#f6f9fc'],
    10
  )

const kula = (s: Shape, x: number, y: number, z: number, r: number, kolor: string, squash = 1): Shape =>
  s.ico(x, y, z, r, [kolor, shade(kolor, 1.07), shade(kolor, 0.93)], {detail: 1, squash})

/** Oczy z przodu: bez nich figurka jest kamieniem */
function oczy(s: Shape, y: number, z: number, rozstaw: number, r = 0.022): Shape {
  for (const x of [-rozstaw, rozstaw]) s.box(x, y - r, z, r * 1.7, r * 2, 0.012, '#1f2230')
  return s
}

/** Pierścień leżący w pionie, przodem do +Z */
function obrecz(s: Shape, x: number, y: number, z: number, r: number, grub: number, kolor: string, n = 12): Shape {
  const p = (i: number): Vec => [x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r, z]
  for (let i = 0; i < n; i++) s.tube([p(i), p(i + 1)], grub, kolor, {sides: 5, caps: false})
  return s
}

const but = (s: Shape, z: number, gora: string, podeszwa: string, pasek: string): Shape =>
  s
    .bevel(0.02, 0, z, 0.44, 0.06, 0.16, podeszwa, {r: 0.02})
    .bevel(-0.09, 0.05, z, 0.2, 0.2, 0.14, gora, {r: 0.03, top: shade(gora, 0.7)})
    .bevel(0.1, 0.05, z, 0.24, 0.11, 0.14, gora, {r: 0.04, top: shade(gora, 1.12)})
    .box(0.02, 0.13, z, 0.09, 0.05, 0.09, KREM)
    .box(-0.06, 0.09, z + 0.071, 0.035, 0.12, 0.008, pasek)
    .box(0.01, 0.08, z + 0.071, 0.035, 0.09, 0.008, pasek)

/** Mała rogatka: raz z drewna, raz ze złota */
function rogatka(zlota: boolean): Shape {
  const s = nowy(zlota ? 0.95 : 0.15)
  const [a, b, slup, stopa] = zlota ? [ZLOTO, '#ffe08a', ZLOTO_C, '#3b2a55'] : [CZERWONY, KREM, '#6b7280', DREWNO]
  s.bevel(0, 0, 0, 0.62, 0.07, 0.24, stopa, {r: 0.025, top: shade(stopa, 1.15)})
  s.bevel(-0.2, 0.07, 0, 0.1, 0.27, 0.1, slup, {r: 0.02})
  const ramie = nowy(zlota ? 0.95 : 0.15)
  for (let i = 0; i < 5; i++) ramie.box(0.02 + i * 0.1, -0.025, 0, 0.1, 0.05, 0.045, i % 2 ? b : a)
  ramie.box(-0.09, -0.045, 0, 0.12, 0.09, 0.08, slup)
  s.add(turned(ramie, 0, 0, 0.5), -0.2, 0.3, 0.06)
  s.look({neon: 0.8}).ico(-0.2, 0.38, 0, 0.04, zlota ? '#8fe3ff' : '#ff5a3c')
  return s
}

const szmaragd = (s: Shape, x: number, y: number, z: number, r: number, kolor: string): Shape =>
  s.as({gloss: 1, neon: 0.25}, q => q.ico(x, y, z, r, [kolor, shade(kolor, 1.3), shade(kolor, 0.8)]))

/** Cztery łapy, tułów i głowa: z tego są wszystkie stojące zwierzęta na półce */
function czworonog(s: Shape, kolor: string, nogi: string, o: {h?: number; dl?: number; gr?: number} = {}): Shape {
  const h = o.h ?? 0.14
  const dl = o.dl ?? 0.36
  const gr = o.gr ?? 0.2
  for (const x of [-dl * 0.36, dl * 0.36]) for (const z of [-gr * 0.3, gr * 0.3]) s.box(x, 0, z, 0.06, h + 0.03, 0.06, nogi)
  return s.bevel(0, h, 0, dl, gr, gr, kolor, {r: 0.05, bottom: true})
}

const RZECZY: Record<string, () => Shape> = {
  // --- Jedzenie ---
  kawa: () => {
    const s = nowy(0.1)
    s.cylinder(0, 0, 0, 0.12, 0.34, '#fbf6ea', {r2: 0.165, sides: 10})
    s.cylinder(0, 0.1, 0, 0.138, 0.14, '#8a5a36', {r2: 0.158, sides: 10})
    s.cylinder(0, 0.34, 0, 0.175, 0.035, GRAFIT, {sides: 10}).cylinder(0, 0.375, 0, 0.145, 0.03, GRAFIT, {sides: 10, top: '#4a5164'})
    return s.box(0.07, 0.4, 0.05, 0.05, 0.012, 0.03, '#12141c')
  },
  paczek: () => {
    const s = talerz(nowy(0.15), 0.27)
    kula(s, 0, 0.15, 0, 0.19, '#b8692c', 0.72)
    s.lathe(
      0,
      0.13,
      0,
      [
        [0.192, 0],
        [0.192, 0.035]
      ],
      '#f0d29a',
      12
    )
    s.as({gloss: 0.8}, q => kula(q, 0, 0.2, 0, 0.165, '#fbeef0', 0.6))
    for (const [x, z, a] of [
      [0.05, 0.05, 0.4],
      [-0.06, 0.03, 1.9],
      [0, -0.07, 2.8]
    ] as const)
      s.add(nowy().box(0, 0, 0, 0.07, 0.014, 0.022, '#ee8a2c'), x, 0.295, z, a)
    return s
  },
  'pierogi-talerz': () => {
    const s = talerz(nowy(0.2), 0.36)
    // Pieróg leży na płasko: wypukły brzuch i karbowany brzeg po łuku
    const jeden = nowy(0.3)
    const luk = (i: number, r: number, y: number): Vec => [cos((i / 8) * PI) * r, y, -sin((i / 8) * PI) * r * 0.85]
    for (let i = 0; i < 8; i++) {
      jeden.quad(luk(i, 0.13, 0.03), luk(i + 1, 0.13, 0.03), luk(i + 1, 0.06, 0.1), luk(i, 0.06, 0.1), i % 2 ? '#f3cf86' : '#e8bd6c')
      jeden.tri(luk(i, 0.06, 0.1), luk(i + 1, 0.06, 0.1), [0, 0.105, 0.01], '#f8dc9c')
      jeden.quad(luk(i, 0.165, 0.02), luk(i + 1, 0.165, 0.02), luk(i + 1, 0.13, 0.035), luk(i, 0.13, 0.035), i % 2 ? '#d99c48' : '#c4853a')
    }
    jeden.quad([-0.13, 0, 0.03], [0.13, 0, 0.03], [0.05, 0.1, 0.0], [-0.05, 0.1, 0.0], '#e2b05c')
    for (const [x, z, a] of [
      [-0.13, 0.12, 0.3],
      [0.14, 0.11, -0.4],
      [-0.16, -0.08, 1.2],
      [0.13, -0.12, -1.1],
      [0, -0.02, 0.1]
    ] as const)
      s.add(jeden, x, z > -0.05 && x === 0 ? 0.09 : 0.03, z, a, 1.05)
    for (const [x, z] of [
      [0.03, 0.03],
      [-0.05, -0.04],
      [0.04, -0.08],
      [-0.1, 0.1],
      [0.15, 0.08]
    ] as const)
      s.box(x, 0.2 - Math.hypot(x, z) * 0.55, z, 0.04, 0.026, 0.034, '#b9702f')
    return s
  },
  zapiekanka: () => {
    const s = nowy(0.15)
    s.bevel(0, 0, 0, 0.74, 0.09, 0.2, '#c5873f', {r: 0.035, top: '#e8c27c'})
    s.bevel(0, 0.085, 0, 0.7, 0.03, 0.17, '#f7c64a', {r: 0.012, top: '#ffd76a'})
    for (let i = 0; i < 7; i++) s.box(-0.28 + i * 0.093, 0.112, (i % 2 ? 1 : -1) * 0.04, 0.05, 0.022, 0.045, i % 3 ? '#8a5f3c' : '#5f9a3f')
    s.as({gloss: 0.8}, q =>
      q.tube(
        Array.from({length: 9}, (_, i): Vec => [-0.3 + i * 0.075, 0.14, i % 2 ? 0.05 : -0.05]),
        0.017,
        CZERWONY
      )
    )
    return turned(s, 0, 0.5)
  },
  lody: () => {
    const s = nowy(0.15)
    s.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.12, 0.3],
        [0.135, 0.31],
        [0.1, 0.33]
      ],
      ['#d99a4a', '#e8b166', '#c98a3c'],
      9
    )
    kula(s, -0.06, 0.38, 0.03, 0.1, '#ff9db0')
    kula(s, 0.07, 0.38, 0.01, 0.1, '#7a4a30')
    kula(s, 0.01, 0.5, 0.01, 0.1, '#fff3cf')
    return s.add(nowy().box(0, 0, 0, 0.035, 0.18, 0.03, '#c98a3c'), 0.08, 0.5, -0.04, 0.4)
  },
  burger: () => {
    const s = nowy(0.1)
    s.cylinder(0, 0, 0, 0.21, 0.07, '#d18a3e', {sides: 11})
    s.cylinder(0, 0.07, 0, 0.235, 0.03, '#6fb045', {sides: 9, turn: 0.2})
    s.cylinder(0, 0.1, 0, 0.215, 0.06, '#6b3d25', {sides: 10})
    s.cylinder(0, 0.16, 0, 0.24, 0.02, '#ffc83d', {sides: 4, turn: 0.5})
    s.cylinder(0, 0.18, 0, 0.21, 0.035, '#e0452f', {sides: 10})
    s.lathe(
      0,
      0.215,
      0,
      [
        [0.22, 0],
        [0.215, 0.07],
        [0.14, 0.14],
        [0, 0.165]
      ],
      ['#c27a30', '#dc9444', '#e8a656'],
      11
    )
    for (const [x, z] of [
      [0.06, 0.08],
      [-0.07, 0.07],
      [0, -0.05],
      [0.12, 0],
      [-0.12, -0.02]
    ] as const)
      s.box(x, 0.38 - Math.hypot(x, z) * 0.42, z, 0.022, 0.014, 0.034, KREM)
    return s
  },
  pizza: () => {
    const s = nowy(0.15)
    s.cylinder(0, 0, 0, 0.34, 0.045, '#d0904a', {sides: 14, top: '#e2a85c'})
    s.cylinder(0, 0.03, 0, 0.29, 0.025, '#d9402c', {sides: 14, top: '#f7cc58'})
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      s.cylinder(cos(a) * 0.18, 0.05, sin(a) * 0.18, 0.052, 0.018, i % 2 ? '#c8382c' : '#f8e9bd', {
        sides: 7,
        top: i % 2 ? '#de4c3c' : '#fff6da'
      })
    }
    s.cylinder(0, 0.05, 0, 0.05, 0.02, '#de4c3c', {sides: 7})
    for (let i = 0; i < 8; i++)
      s.box(cos(i * 2.4) * (0.08 + i * 0.022), 0.056, sin(i * 2.4) * (0.08 + i * 0.022), 0.03, 0.014, 0.03, '#4f8f3c')
    return turned(s, 0.55)
  },
  energetyk: () => {
    const s = nowy(0.8)
    s.cylinder(0, 0.03, 0, 0.13, 0.34, '#2b2f45', {sides: 10}).cylinder(0, 0, 0, 0.105, 0.03, STAL, {r2: 0.13, sides: 10})
    s.cylinder(0, 0.37, 0, 0.13, 0.035, STAL, {r2: 0.105, sides: 10, top: '#e2e8f0'})
    s.look({gloss: 0.2, neon: 0.6})
    s.tri([-0.03, 0.2, 0.135], [0.03, 0.2, 0.135], [0.035, 0.34, 0.135], '#ffe03a').tri(
      [-0.03, 0.22, 0.137],
      [-0.035, 0.08, 0.137],
      [0.05, 0.22, 0.137],
      '#ffe03a'
    )
    return s
  },
  kremowka: () => {
    const s = talerz(nowy(0.1), 0.29)
    s.box(0, 0.035, 0, 0.32, 0.04, 0.24, '#c98d44').box(0, 0.075, 0, 0.3, 0.11, 0.22, '#ffe9a6', {top: '#ffe9a6'})
    s.box(0, 0.185, 0, 0.3, 0.05, 0.22, '#fffaf0').box(0, 0.235, 0, 0.33, 0.035, 0.25, '#c98d44', {top: '#fdf6e6'})
    return s
  },
  sernik: () => {
    const s = talerz(nowy(0.12), 0.3)
    const klin: [number, number][] = [
      [-0.2, 0.13],
      [0.2, 0.13],
      [0, -0.22]
    ]
    s.prism(klin, 0.03, 0.045, '#8a5630').prism(klin, 0.075, 0.15, '#fbe08c', {top: '#e0a24a'})
    for (const [x, y] of [
      [-0.1, 0.13],
      [0.03, 0.17],
      [0.11, 0.11],
      [-0.03, 0.1]
    ] as const)
      s.box(x, y, 0.132, 0.034, 0.026, 0.008, '#5a3220')
    return kula(s, 0, 0.25, 0.03, 0.035, CZERWONY)
  },
  kompot: () => {
    const s = nowy(0.7)
    s.cylinder(0, 0, 0, 0.15, 0.27, '#b04a30', {sides: 10}).cylinder(0, 0.27, 0, 0.15, 0.04, '#e9d9c9', {r2: 0.11, sides: 10})
    s.look({gloss: 0.1}).cylinder(0, 0.31, 0, 0.175, 0.045, '#fbf3df', {r2: 0.12, sides: 8, top: CZERWONY})
    for (const [x, y] of [
      [-0.05, 0.05],
      [0.05, 0.07],
      [0, 0.12]
    ] as const)
      s.ico(x, y, 0.125, 0.038, '#4b2030')
    return decal(s, 0, 0, 0.2, 0.148, 0.16, 0.07, KREM)
  },
  homar: () => {
    const s = nowy(0.35)
    s.bevel(0, 0, 0, 0.56, 0.12, 0.22, '#cf9348', {r: 0.05, top: '#e5b56c'})
    for (let i = 0; i < 4; i++)
      s.bevel(0.14 - i * 0.1, 0.08, 0, 0.1, 0.13 - i * 0.012, 0.17 - i * 0.02, i % 2 ? '#e2452e' : '#f05a3a', {r: 0.03})
    for (const z of [-1, 1]) {
      s.tube(
        [
          [0.18, 0.15, z * 0.06],
          [0.3, 0.17, z * 0.14]
        ],
        0.028,
        '#d63d28'
      )
      beam(s, [0.3, 0.17, z * 0.14], [0.42, 0.26, z * 0.09], 0.1, 0.07, '#f05a3a', {tip: 0.15, caps: true})
      beam(s, [0.3, 0.17, z * 0.14], [0.42, 0.21, z * 0.2], 0.07, 0.06, '#d63d28', {tip: 0.15, caps: true})
      s.ico(0.2, 0.235, z * 0.045, 0.02, '#1f2230')
    }
    return turned(s, 0, 0.45)
  },
  trufle: () => {
    const s = nowy(0.3)
    s.lathe(
      0,
      0,
      0,
      [
        [0.12, 0],
        [0.26, 0.12],
        [0.24, 0.13],
        [0.1, 0.05]
      ],
      ['#eceff6', '#ffffff', '#d5dbe8'],
      10
    )
    for (const [x, y, z, r] of [
      [0, 0.16, 0.04, 0.11],
      [-0.11, 0.15, -0.03, 0.09],
      [0.11, 0.15, -0.04, 0.095],
      [0.01, 0.23, -0.05, 0.08]
    ] as const)
      s.ico(x, y, z, r, ['#2e211c', '#443129', '#241915'], {jag: 0.16, seed: Math.round(x * 90), detail: 1})
    return s.as({gloss: 0.9}, q =>
      q.lathe(
        0,
        0.1,
        0,
        [
          [0.262, 0.012],
          [0.262, 0.03]
        ],
        ZLOTO,
        10
      )
    )
  },
  kawior: () => {
    const s = nowy(0.8)
    s.cylinder(0, 0, 0, 0.23, 0.1, '#2f5aa8', {sides: 14, top: '#12141c'}).lathe(
      0,
      0.09,
      0,
      [
        [0.235, 0],
        [0.235, 0.03],
        [0.2, 0.03]
      ],
      ZLOTO,
      14
    )
    for (let i = 0; i < 24; i++)
      s.ico(
        cos(i * 2.4) * 0.036 * Math.sqrt(i),
        0.115 + (i % 3) * 0.006,
        sin(i * 2.4) * 0.036 * Math.sqrt(i),
        0.03,
        i % 4 ? '#1c1f2b' : '#3a4054'
      )
    s.tube(
      [
        [0.06, 0.16, 0],
        [0.34, 0.33, -0.06]
      ],
      0.013,
      ZLOTO
    )
    return s.ico(0.05, 0.155, 0, 0.05, ZLOTO, {squash: 0.4})
  },

  // --- Sprzęt ---
  telefon: () => {
    const s = nowy(0.7)
    s.bevel(0, 0, 0, 0.25, 0.48, 0.045, GRAFIT, {r: 0.018, bottom: true})
    s.look({neon: 0.45})
    decal(s, 0, 0, 0.245, 0.0225, 0.21, 0.4, '#3d8fd0')
    const kolory = ['#ffc83d', '#45a772', '#e2543c', '#fbf6ea', '#8c6bb8', '#ef8a3a']
    kolory.forEach((k, i) => decal(s, 0, -0.06 + (i % 3) * 0.06, 0.33 - Math.floor(i / 3) * 0.07, 0.0225, 0.045, 0.05, k, 0, 0.01))
    decal(s, 0, 0, 0.09, 0.0225, 0.16, 0.05, '#fbf6ea', 0, 0.01)
    return turned(s, -0.16, 0.1)
  },
  kanister: () => {
    const s = nowy(0.35)
    s.bevel(0, 0, 0, 0.34, 0.38, 0.16, CZERWONY, {r: 0.04, top: '#e8503f'})
    for (const k of [-1, 1]) beam(s, [-0.1, 0.19 + k * 0.1, 0.083], [0.1, 0.19 - k * 0.1, 0.083], 0.02, 0.03, '#a8281e')
    for (const x of [-0.07, 0.04]) s.box(x, 0.38, 0, 0.03, 0.05, 0.05, '#a8281e')
    s.box(-0.015, 0.42, 0, 0.16, 0.03, 0.05, '#a8281e')
    return beam(s, [0.12, 0.37, 0], [0.2, 0.47, 0], 0.06, 0.06, '#ffc83d', {caps: true})
  },
  powerbank: () => {
    const s = nowy(0.3)
    s.bevel(0, 0, 0, 0.42, 0.3, 0.2, '#2f7d5a', {r: 0.03, top: '#3c9a70'})
    s.box(-0.12, 0.3, 0, 0.07, 0.04, 0.07, '#e2543c').box(0.12, 0.3, 0, 0.07, 0.04, 0.07, GRAFIT)
    s.look({neon: 0.7})
    s.tri([-0.05, 0.13, 0.103], [0.03, 0.13, 0.103], [0.05, 0.26, 0.103], '#ffe03a').tri(
      [-0.04, 0.17, 0.105],
      [-0.05, 0.04, 0.105],
      [0.06, 0.17, 0.105],
      '#ffe03a'
    )
    s.look({neon: 0, gloss: 0.2}).tube(
      [
        [0.12, 0.34, 0],
        [0.2, 0.42, 0.03],
        [0.29, 0.34, 0.07],
        [0.27, 0.1, 0.1],
        [0.3, 0.02, 0.14]
      ],
      0.016,
      GRAFIT
    )
    return s
  },
  butla: () => {
    const s = nowy(0.5)
    s.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.13, 0.36],
        [0.09, 0.43],
        [0.04, 0.46]
      ],
      ['#2f9fb8', '#4cc0d6', '#8fdbe8'],
      11
    )
    s.cylinder(0, 0.46, 0, 0.035, 0.05, STAL, {sides: 6}).box(0, 0.5, 0, 0.14, 0.03, 0.04, CZERWONY)
    s.box(0, 0.13, 0.115, 0.17, 0.14, 0.03, '#ffffff')
    write(s, 0, 0, 0.2, 0.13, 'H2', 0.085, '#1f6f86')
    return s.box(0, 0, 0, 0.3, 0.03, 0.3, GRAFIT)
  },
  latarka: () => {
    const s = nowy(0.2)
    s.lathe(
      0,
      0.1,
      0,
      [
        [0.2, 0],
        [0.2, 0.07],
        [0.185, 0.07],
        [0.185, 0],
        [0.2, 0]
      ],
      ['#e2543c', '#ff7a5c', '#8d2f22', '#8d2f22'],
      14
    )
    s.bevel(0, 0.06, 0.21, 0.16, 0.15, 0.09, GRAFIT, {r: 0.025, bottom: true})
    s.barrel(0, 0.135, 0.27, 0.062, 0.05, STAL, {along: 'z', sides: 10})
    return s.look({neon: 0.9}).barrel(0, 0.135, 0.29, 0.048, 0.02, '#fff3b0', {along: 'z', sides: 10})
  },
  reflektor: () => {
    const s = nowy(0.7)
    s.bevel(0, 0, 0, 0.3, 0.06, 0.22, GRAFIT, {r: 0.02}).box(0, 0.05, -0.02, 0.09, 0.1, 0.09, GRAFIT)
    s.barrel(0, 0.3, -0.02, 0.19, 0.24, '#2c3242', {along: 'z', sides: 12}).barrel(0, 0.3, 0.11, 0.21, 0.05, ZLOTO, {along: 'z', sides: 12})
    s.cylinder(0, 0.47, -0.04, 0.06, 0.08, ZLOTO_C, {r2: 0.045, sides: 8})
    return s.look({neon: 0.9}).barrel(0, 0.3, 0.135, 0.165, 0.02, '#fff0a8', {along: 'z', sides: 12, cap: '#fff6cf'})
  },
  kompas: () => {
    const s = nowy(0.75)
    s.barrel(0, 0.25, 0, 0.23, 0.1, ZLOTO, {along: 'z', sides: 8, cap: ZLOTO_C})
    s.barrel(0, 0.25, 0.05, 0.195, 0.02, ZLOTO_C, {along: 'z', sides: 8, cap: KREM})
    obrecz(s, 0, 0.525, 0, 0.05, 0.016, ZLOTO_C, 8)
    s.look({gloss: 0.1})
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      s.box(sin(a) * 0.155, 0.25 + cos(a) * 0.155 - 0.012, 0.062, 0.024, 0.024, 0.008, i % 2 ? '#c9bc9a' : GRAFIT)
    }
    const igla = nowy(0.3)
    const szczyt: Vec = [0, 0, 0.035]
    for (const [y, jasny, ciemny] of [
      [0.15, '#e8483a', '#a8261c'],
      [-0.15, '#48536b', '#2b3345']
    ] as const) {
      const [a, b]: [Vec, Vec] =
        y > 0
          ? [
              [-0.045, 0, 0],
              [0.045, 0, 0]
            ]
          : [
              [0.045, 0, 0],
              [-0.045, 0, 0]
            ]
      igla.tri([0, y, 0], a, szczyt, jasny).tri([0, y, 0], szczyt, b, ciemny)
    }
    s.place(igla, new Matrix4().makeRotationZ(-0.6).setPosition(0, 0.25, 0.064))
    return turned(s, -0.12, 0.3)
  },
  lornetka: () => {
    const s = nowy(0.35)
    for (const x of [-0.11, 0.11]) {
      s.barrel(x, 0.13, 0.02, 0.08, 0.26, '#3d4a35', {along: 'z', sides: 10}).barrel(x, 0.13, 0.16, 0.1, 0.09, '#2c3627', {
        along: 'z',
        sides: 10
      })
      s.barrel(x, 0.13, -0.15, 0.06, 0.08, '#22281f', {along: 'z', sides: 10})
      s.as({gloss: 1, neon: 0.2}, q => q.barrel(x, 0.13, 0.205, 0.078, 0.01, '#6fb8dc', {along: 'z', sides: 10}))
    }
    s.box(0, 0.12, 0, 0.1, 0.06, 0.12, '#2c3627').barrel(0, 0.19, 0, 0.035, 0.08, ZLOTO, {along: 'z', sides: 8})
    return turned(s, -0.25, 0.35)
  },
  wedka: () => {
    const s = nowy(0.5)
    s.tube(
      [
        [-0.36, 0.02, 0],
        [-0.16, 0.2, 0]
      ],
      0.026,
      '#c99a5f'
    ).tube(
      [
        [-0.16, 0.2, 0],
        [0.12, 0.46, 0],
        [0.38, 0.64, 0]
      ],
      0.014,
      '#23283a',
      {r2: 0.005}
    )
    s.barrel(-0.17, 0.12, 0.05, 0.075, 0.05, CZERWONY, {along: 'z', sides: 10, cap: STAL}).box(-0.1, 0.11, 0.09, 0.07, 0.02, 0.02, GRAFIT)
    stick(s, [0.38, 0.64, 0], [0.4, 0.28, 0], 0.005, '#e8eef6')
    s.ico(0.4, 0.25, 0, 0.045, CZERWONY).ico(0.4, 0.225, 0, 0.04, '#ffffff')
    return s
  },
  zaneta: () => {
    const s = nowy(0.1)
    s.cylinder(0, 0, 0, 0.15, 0.24, '#3f8fd0', {r2: 0.19, sides: 10}).cylinder(0, 0.24, 0, 0.2, 0.03, '#2f6fae', {
      sides: 10,
      top: '#e0b45c'
    })
    for (let i = 0; i < 12; i++)
      s.ico(
        cos(i * 2.4) * 0.05 * Math.sqrt(i),
        0.27 + 0.05 - i * 0.003,
        sin(i * 2.4) * 0.05 * Math.sqrt(i),
        0.045,
        i % 3 ? '#f0cc7a' : '#d99a4a'
      )
    s.box(0, 0.07, 0.165, 0.2, 0.11, 0.02, KREM)
    return s.prism(
      [
        [-0.05, 0.02],
        [0.03, 0.02],
        [0.07, 0],
        [0.03, -0.02],
        [-0.05, -0.02]
      ].map(([x, z]) => [x!, z!] as [number, number]),
      0.34,
      0.02,
      '#ef8a3a'
    )
  },
  stelaz: () => {
    const s = nowy()
    s.bevel(0, 0.05, 0, 0.34, 0.4, 0.2, '#3f7d5c', {r: 0.05, top: '#4f9670', bottom: true})
    s.bevel(0, 0.07, 0.12, 0.24, 0.17, 0.08, '#2f6248', {r: 0.03}).bevel(0, 0.36, 0.03, 0.36, 0.1, 0.24, '#2f6248', {r: 0.04})
    s.barrel(0, 0.53, 0, 0.075, 0.44, '#ef8a3a', {sides: 9, cap: '#ffc89a'})
    for (const x of [-0.12, 0.12]) s.box(x, 0.445, 0, 0.035, 0.165, 0.17, '#4a3424').box(x, 0.28, 0.155, 0.035, 0.12, 0.012, '#c99a5f')
    for (const x of [-0.19, 0.19]) stick(s, [x, 0, -0.1], [x, 0.62, -0.1], 0.016, STAL)
    return s
  },
  wozek: () => {
    const s = nowy()
    const krata = ['#c8382e', '#e9d9b0', '#2f4f7d']
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 3; x++) s.box(-0.1 + x * 0.1, 0.09 + y * 0.095, 0, 0.1, 0.095, 0.22, krata[(x + y) % 3]!)
    s.box(0, 0.47, 0.01, 0.32, 0.05, 0.25, '#a82c24', {taper: 0.86})
    for (const x of [-0.17, 0.17]) s.barrel(x, 0.08, -0.08, 0.08, 0.035, GRAFIT, {sides: 10, cap: STAL})
    s.tube(
      [
        [0, 0.45, -0.13],
        [0, 0.66, -0.17]
      ],
      0.016,
      STAL
    ).tube(
      [
        [-0.09, 0.67, -0.17],
        [0.09, 0.67, -0.17]
      ],
      0.024,
      GRAFIT
    )
    return s
  },
  trampki: () => {
    const s = nowy(0.1)
    but(s, 0.1, '#3f7fc4', '#ffffff', '#ffffff')
    return turned(s.add(but(nowy(0.1), 0, '#3f7fc4', '#ffffff', '#ffffff'), -0.07, 0, -0.12, 0.25), 0, -0.35)
  },
  kolce: () => {
    const s = nowy(0.8)
    but(s, 0.02, ZLOTO, '#ffffff', CZERWONY)
    for (let i = 0; i < 5; i++)
      s.lathe(
        -0.14 + i * 0.08,
        -0.05,
        0.02,
        [
          [0, 0],
          [0.022, 0.05]
        ],
        STAL,
        5
      )
    // Skrzydełka jak u Hermesa
    for (let i = 0; i < 3; i++)
      beam(s, [-0.13, 0.16 + i * 0.03, 0.1], [-0.3 - i * 0.02, 0.27 + i * 0.07, 0.13], 0.012, 0.055, '#ffffff', {tip: 0.3, caps: true})
    return turned(s, 0, -0.35)
  },
  gasnica: () => {
    const s = nowy(0.55)
    s.lathe(
      0,
      0,
      0,
      [
        [0.12, 0],
        [0.12, 0.34],
        [0.08, 0.41],
        [0.035, 0.43]
      ],
      ['#d2301f', '#e2483a', '#c02c1e'],
      11
    )
    s.cylinder(0, 0.43, 0, 0.035, 0.05, GRAFIT, {sides: 6})
    beam(s, [-0.02, 0.49, 0], [0.14, 0.54, 0], 0.04, 0.025, GRAFIT, {caps: true}).box(0.05, 0.455, 0, 0.12, 0.02, 0.035, GRAFIT)
    s.tube(
      [
        [-0.03, 0.46, 0],
        [-0.17, 0.42, 0.04],
        [-0.17, 0.2, 0.08]
      ],
      0.018,
      '#22252f'
    ).lathe(
      -0.17,
      0.08,
      0.08,
      [
        [0.04, 0],
        [0.02, 0.13]
      ],
      '#22252f',
      7
    )
    return decal(s, 0, 0, 0.2, 0.117, 0.13, 0.14, KREM)
  },

  // --- Zabawki ---
  konfetti: () => {
    const s = nowy(0.1)
    const tuba = nowy(0.2)
    for (let i = 0; i < 4; i++)
      tuba.cylinder(0, i * 0.075, 0, 0.07 + i * 0.012, 0.075, i % 2 ? '#ffc83d' : '#8c4fc0', {r2: 0.082 + i * 0.012, sides: 9})
    s.add(turned(tuba, 0, 0, -0.45), -0.12, 0, 0)
    const kolory = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0']
    for (let i = 0; i < 20; i++) {
      const a = 0.35 + ((i * 0.37) % 1) * 1.1
      const r = 0.36 + ((i * 0.61) % 1) * 0.3
      s.add(nowy().box(0, 0, 0, 0.04, 0.014, 0.05, kolory[i % 6]!), -0.12 + sin(a) * r, cos(a) * r, sin(i * 2.1) * 0.14, i)
    }
    return s
  },
  banki: () => {
    const s = nowy(0.4)
    s.cylinder(-0.08, 0, 0, 0.1, 0.24, '#ef7fa4', {sides: 9}).cylinder(-0.08, 0.24, 0, 0.1, 0.05, '#ef7fa4', {
      r2: 0.06,
      sides: 9,
      top: '#d9608a'
    })
    decal(s, 0, -0.08, 0.13, 0.096, 0.1, 0.11, '#fff6da')
    s.tube(
      [
        [-0.08, 0.28, 0],
        [-0.04, 0.43, 0]
      ],
      0.014,
      '#ffc83d'
    )
    obrecz(s, -0.03, 0.5, 0, 0.065, 0.014, '#ffc83d', 10)
    s.look({gloss: 1, neon: 0.25})
    for (const [x, y, z, r, k] of [
      [0.14, 0.44, 0.02, 0.085, '#b7e6f7'],
      [0.27, 0.27, 0.05, 0.06, '#e6cdf7'],
      [0.13, 0.22, 0.08, 0.045, '#cdf3df'],
      [0.28, 0.52, -0.03, 0.045, '#fbe3c2']
    ] as const)
      s.ico(x, y, z, r, [k, shade(k, 1.08), shade(k, 0.92)], {detail: 1})
    return s
  },
  fajerwerk: () => {
    const s = nowy(0.2)
    s.cylinder(0, 0.2, 0, 0.075, 0.26, CZERWONY, {sides: 9}).lathe(
      0,
      0.46,
      0,
      [
        [0.095, 0],
        [0, 0.16]
      ],
      '#ffc83d',
      9
    )
    s.cylinder(0, 0.29, 0, 0.078, 0.05, KREM, {sides: 9}).cylinder(0, 0.39, 0, 0.078, 0.03, KREM, {sides: 9})
    stick(s, [0.07, 0, 0], [0.07, 0.34, 0], 0.014, '#d5a765')
    s.look({neon: 0.9}).lathe(
      0,
      0.06,
      0,
      [
        [0, 0],
        [0.05, 0.09],
        [0.03, 0.14]
      ],
      ['#ff9d2e', '#ffe07a'],
      6
    )
    return turned(s, 0, 0, -0.32)
  },
  balon: () => {
    const s = nowy(0.7)
    kula(s, 0, 0.5, 0, 0.17, '#b9785c', 0.82)
    kula(s, 0, 0.5, 0.13, 0.11, '#b9785c')
    s.barrel(0, 0.48, 0.25, 0.05, 0.05, '#efa79a', {along: 'z', sides: 8})
    for (const x of [-0.07, 0.07]) {
      s.lathe(
        x,
        0.59,
        0.08,
        [
          [0.035, 0],
          [0, 0.08]
        ],
        '#8f5540',
        5
      )
      beam(s, [x * 0.7, 0.45, 0.23], [x * 1.1, 0.52, 0.26], 0.018, 0.018, '#fffaf0', {tip: 0.2})
    }
    oczy(s, 0.54, 0.225, 0.045, 0.017)
    for (const x of [-0.09, 0.09]) for (const z of [-0.07, 0.06]) kula(s, x, 0.37, z, 0.04, '#a86a50')
    return s.look({gloss: 0}).tube(
      [
        [0, 0.36, 0],
        [0.03, 0.22, 0],
        [-0.02, 0.1, 0],
        [0.01, 0, 0]
      ],
      0.007,
      '#f4f4f0',
      {sides: 3}
    )
  },
  kaczka: () => {
    const s = nowy(0.55)
    kula(s, 0, 0.13, -0.02, 0.19, '#ffcf3a', 0.68)
    kula(s, 0, 0.32, 0.08, 0.125, '#ffd84f')
    beam(s, [0, 0.16, -0.14], [0, 0.27, -0.27], 0.12, 0.07, '#ffcf3a', {tip: 0.2, caps: true})
    s.bevel(0, 0.275, 0.21, 0.12, 0.035, 0.09, '#f08a2c', {r: 0.012, bottom: true})
    for (const x of [-0.17, 0.17]) s.add(nowy(0.5).ico(0, 0, 0, 0.1, ['#f5bd2a', '#ffcf3a'], {squash: 0.6}), x, 0.15, -0.03)
    return oczy(s, 0.355, 0.187, 0.05, 0.019)
  },
  latawiec: () => {
    const s = nowy(0.1)
    const [g, d, l, p]: [Vec, Vec, Vec, Vec] = [
      [0, 0.62, 0],
      [0, 0.14, 0],
      [-0.19, 0.44, 0],
      [0.19, 0.44, 0]
    ]
    const o: Vec = [0, 0.44, 0.05]
    for (const [a, b, k] of [
      [g, l, '#e2543c'],
      [l, d, '#ffc83d'],
      [d, p, '#3f9fc7'],
      [p, g, '#45a772']
    ] as const)
      s.tri(a, b, o, k).tri(b, a, o, shade(k, 0.7))
    s.tube([d, [0.06, 0.06, 0.03], [-0.03, 0, 0.02]], 0.008, KREM, {sides: 3})
    for (const [x, y, k] of [
      [0.05, 0.08, '#e2543c'],
      [0.02, 0.03, '#45a772']
    ] as const)
      s.box(x, y, 0.03, 0.09, 0.03, 0.015, k)
    return s
  },
  pluszak: () => {
    const s = nowy()
    kula(s, 0, 0.17, -0.02, 0.18, '#7a4d2f', 0.95)
    kula(s, 0, 0.26, -0.06, 0.15, '#8c5b39')
    kula(s, 0, 0.33, 0.1, 0.12, '#5f3a24')
    s.ico(0, 0.29, 0.2, 0.06, '#d9b48c', {squash: 0.75})
    for (const x of [-1, 1]) {
      s.tube(
        [
          [x * 0.09, 0.4, 0.08],
          [x * 0.17, 0.43, 0.08],
          [x * 0.17, 0.5, 0.08]
        ],
        0.025,
        '#e8dcc4',
        {r2: 0.008}
      )
      kula(s, x * 0.13, 0.05, 0.14, 0.065, '#5f3a24')
      s.ico(x * 0.13, 0.05, 0.195, 0.03, '#e6c39c')
    }
    oczy(s, 0.36, 0.2, 0.05)
    return s.box(0, 0.19, 0.155, 0.09, 0.05, 0.03, CZERWONY)
  },

  // --- Pamiątki ---
  magnes: () => {
    const s = nowy(0.3)
    s.bevel(0, 0.04, 0, 0.44, 0.34, 0.05, KREM, {r: 0.02, bottom: true})
    decal(s, 0, 0, 0.21, 0.025, 0.37, 0.27, '#8fd0ea')
    s.box(0, 0.075, 0.03, 0.37, 0.09, 0.015, '#6fb045').ico(0.11, 0.27, 0.03, 0.045, '#ffc83d', {squash: 1})
    s.box(-0.04, 0.13, 0.045, 0.16, 0.08, 0.03, CZERWONY)
      .box(-0.09, 0.2, 0.045, 0.06, 0.05, 0.03, '#a8281e')
      .box(0.02, 0.2, 0.045, 0.03, 0.05, 0.02, GRAFIT)
    for (const x of [-0.09, -0.02, 0.05]) s.barrel(x, 0.12, 0.062, 0.025, 0.02, GRAFIT, {along: 'z', sides: 7})
    return s
  },
  kula: () => {
    const s = nowy(0.5)
    s.lathe(
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.18, 0.08],
        [0.15, 0.1]
      ],
      [DREWNO, '#c99a5f'],
      12
    )
    disc(s, 0, 0.13, 0, 0.17, '#ffffff', 12)
    // Pierścienie z góry na dół odwracają ścianki, więc przez szkło widać tylko tył kuli
    s.as({gloss: 0.6, neon: 0.15}, q =>
      q.lathe(
        0,
        0.1,
        0,
        [
          [0, 0.4],
          [0.12, 0.36],
          [0.2, 0.24],
          [0.2, 0.13],
          [0.15, 0]
        ],
        ['#e8f6fc', '#cdeaf6', '#b7dff0', '#a4d3e8'],
        12
      )
    )
    s.box(-0.04, 0.13, 0, 0.11, 0.08, 0.09, '#e08a6a').gable(-0.04, 0.21, 0, 0.14, 0.07, 0.12, '#ffffff')
    s.lathe(
      0.08,
      0.13,
      0.03,
      [
        [0.05, 0],
        [0, 0.15]
      ],
      '#3f8f5c',
      6
    )
    for (let i = 0; i < 9; i++) s.ico(cos(i * 2.4) * 0.12, 0.26 + (i % 4) * 0.05, sin(i * 2.4) * 0.1, 0.013, '#ffffff')
    return s
  },
  rogatka: () => rogatka(false),
  'z-laki': () => {
    const s = czworonog(nowy(0.7), '#fbfdff', '#e8eef6', {dl: 0.38, gr: 0.22})
    s.bevel(0.24, 0.24, 0, 0.15, 0.15, 0.15, '#fbfdff', {r: 0.03, bottom: true}).box(0.32, 0.25, 0, 0.05, 0.07, 0.12, '#9cc0ea')
    for (const [x, y] of [
      [-0.09, 0.2],
      [0.05, 0.27],
      [-0.02, 0.18]
    ] as const)
      s.ico(x, y + 0.02, 0.108, 0.045, '#2f62b8', {squash: 0.8})
    for (const z of [-0.09, 0.09])
      s.box(0.22, 0.35, z, 0.05, 0.03, 0.06, '#2f62b8').box(0.323, 0.33, z * 0.45, 0.01, 0.03, 0.025, '#1c2f5c')
    s.as({gloss: 0.9}, q =>
      q.lathe(
        0.2,
        0.15,
        0,
        [
          [0.04, 0],
          [0.02, 0.06]
        ],
        ZLOTO,
        7
      )
    )
    return turned(s, 0, -0.7)
  },
  'z-puszcza': () => {
    const s = nowy(0.6)
    const luk = Array.from({length: 7}, (_, i): Vec => [-0.24 + i * 0.075, 0.08 + sin((i / 6) * 1.5) * 0.36, 0])
    s.tube(luk.slice(0, 4), 0.085, '#e6d6b8', {sides: 9, r2: 0.06}).tube(luk.slice(3), 0.06, '#4a3426', {sides: 9, r2: 0.006})
    s.tube(
      [
        [-0.25, 0.075, 0],
        [-0.21, 0.13, 0]
      ],
      0.096,
      ZLOTO,
      {sides: 9}
    ).tube([luk[3]!, [luk[3]![0] + 0.03, luk[3]![1] + 0.03, 0]], 0.07, ZLOTO, {sides: 9})
    return s.look({gloss: 0}).tube(
      [
        [-0.2, 0.15, 0],
        [0, 0.6, 0.02],
        [0.12, 0.45, 0]
      ],
      0.012,
      '#7a3b2a',
      {sides: 4}
    )
  },
  'z-bor': () => {
    const s = nowy()
    for (let k = 0; k < 7; k++) {
      const r = [0.08, 0.14, 0.165, 0.16, 0.135, 0.1, 0.055][k]!
      for (let i = 0; i < 8; i++) {
        const a = ((i + (k % 2) / 2) / 8) * TAU
        beam(
          s,
          [cos(a) * r * 0.4, 0.05 + k * 0.058, sin(a) * r * 0.4],
          [cos(a) * r, 0.02 + k * 0.058, sin(a) * r],
          0.085,
          0.032,
          k % 2 ? '#a8733f' : '#8a5a34',
          {tip: 0.7, caps: true}
        )
      }
    }
    s.lathe(
      0,
      0.02,
      0,
      [
        [0.05, 0],
        [0.09, 0.15],
        [0.07, 0.32],
        [0, 0.44]
      ],
      '#6b4526',
      7
    )
    return s.tube(
      [
        [0, 0.44, 0],
        [0.07, 0.56, 0],
        [0, 0.66, 0],
        [-0.07, 0.56, 0],
        [0, 0.44, 0]
      ],
      0.012,
      CZERWONY,
      {sides: 4}
    )
  },
  'z-bagna': () => {
    const s = nowy(0.35)
    for (const x of [-0.09, 0.09]) s.bevel(x, 0, 0.03, 0.12, 0.13, 0.17, '#ffc83d', {r: 0.03}).box(x, 0.12, 0, 0.11, 0.04, 0.11, '#e0a01c')
    kula(s, 0, 0.27, 0, 0.17, '#6cab3f', 0.8)
    kula(s, 0, 0.24, 0.06, 0.12, '#d9e59a', 0.75)
    for (const x of [-0.09, 0.09]) kula(s, x, 0.41, 0.04, 0.06, '#7dbf4a').box(x, 0.395, 0.093, 0.035, 0.045, 0.014, '#1f2230')
    return s.box(0, 0.315, 0.142, 0.16, 0.014, 0.02, '#3f6b24')
  },
  'z-wrzosowiska': () => {
    const s = nowy()
    s.tube(
      [
        [0, 0.2, 0],
        [0.02, 0.45, 0],
        [-0.01, 0.72, 0]
      ],
      0.02,
      '#8a5f3c'
    )
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU
      const r = i % 2 ? 0.15 : 0.1
      beam(s, [cos(a) * 0.03, 0.3, sin(a) * 0.03], [cos(a) * r, 0, sin(a) * r], 0.034, 0.034, i % 3 ? '#c99a4a' : '#a87a34', {tip: 0.5})
    }
    s.cylinder(0, 0.24, 0, 0.065, 0.05, '#8c4fa8', {r2: 0.045, sides: 8})
    for (let i = 0; i < 5; i++) s.ico(cos(i * 1.3) * 0.06, 0.28, sin(i * 1.3) * 0.06, 0.028, '#c77fd6')
    return turned(s, 0, 0, -0.18)
  },
  'z-lawenda': () => {
    const s = nowy()
    s.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.19, 0.09],
        [0.15, 0.2],
        [0.06, 0.26],
        [0.12, 0.34]
      ],
      ['#efe3cb', '#f7eeda', '#e8dabd', '#f7eeda'],
      9
    )
    s.cylinder(0, 0.245, 0, 0.068, 0.03, '#7d5fc0', {sides: 9})
    for (let i = 0; i < 7; i++) {
      const [x, z] = [cos(i * 0.9) * 0.06, sin(i * 0.9) * 0.05]
      stick(s, [x * 0.5, 0.28, z * 0.5], [x * 1.6, 0.46, z * 1.6], 0.008, '#6f9a4a')
      for (let k = 0; k < 3; k++)
        s.ico(x * (1.6 + k * 0.12), 0.46 + k * 0.045, z * (1.6 + k * 0.12), 0.032 - k * 0.006, k % 2 ? '#a48ae0' : '#8465cc')
    }
    return s
  },
  'z-step': () => {
    const s = nowy()
    stick(s, [0, 0, 0], [0, 0.42, 0], 0.024, '#d5a765')
    s.bevel(0, 0.36, 0, 0.13, 0.22, 0.14, '#b9703a', {r: 0.03, bottom: true})
    beam(s, [0.02, 0.52, 0], [0.24, 0.43, 0], 0.11, 0.12, '#c98048', {tip: 0.75, caps: true})
    for (let i = 0; i < 5; i++) s.box(-0.075, 0.4 + i * 0.045, 0, 0.05, 0.05, 0.05, i % 2 ? '#f4e6c4' : '#e3cf9c')
    for (const z of [-0.045, 0.045])
      s.lathe(
        0,
        0.57,
        z,
        [
          [0.025, 0],
          [0, 0.07]
        ],
        '#b9703a',
        5
      ).box(0.09, 0.51, z * 1.35, 0.03, 0.035, 0.01, '#1f2230')
    beam(s, [0.13, 0.38, 0], [0.13, 0.54, 0], 0.13, 0.02, CZERWONY)
    return turned(s, 0, -0.6)
  },
  'z-sawanna': () => {
    const s = nowy(0.2)
    s.lathe(
      0,
      0,
      0,
      [
        [0.03, 0],
        [0.13, 0.1],
        [0.17, 0.3],
        [0.13, 0.48],
        [0, 0.55]
      ],
      ['#7a4526', '#8f542f', '#9c6036', '#7a4526'],
      8,
      PI / 8
    )
    for (const x of [-0.07, 0.07]) s.box(x, 0.31, 0.15, 0.075, 0.03, 0.03, '#1f1a18').box(x, 0.36, 0.14, 0.1, 0.02, 0.04, KREM)
    s.box(0, 0.18, 0.165, 0.045, 0.17, 0.05, '#6b3b20').bevel(0, 0.1, 0.13, 0.1, 0.05, 0.05, '#e2543c', {r: 0.015, bottom: true})
    for (let i = -2; i <= 2; i++)
      beam(s, [i * 0.045, 0.5, 0], [i * 0.1, 0.68 - Math.abs(i) * 0.03, 0], 0.035, 0.02, ['#e2543c', '#ffc83d', '#45a772'][(i + 2) % 3]!, {
        tip: 0.4,
        caps: true
      })
    for (const x of [-0.115, 0.115]) for (const y of [0.2, 0.25]) s.box(x, y, 0.115, 0.03, 0.025, 0.03, KREM)
    return s
  },
  'z-pustynia': () => {
    const s = nowy(0.7)
    const warstwy = ['#e8a04a', '#f7d98c', '#d97f45', '#fbe9b8', '#c9643a']
    warstwy.forEach((k, i) => s.cylinder(0, i * 0.055, 0, 0.13, 0.055, k, {sides: 10}))
    s.lathe(
      0,
      0.275,
      0,
      [
        [0.13, 0],
        [0.13, 0.03],
        [0.045, 0.11],
        [0.045, 0.17]
      ],
      ['#dff1f6', '#cfe8f0', '#e6f5f9'],
      10
    )
    return s.look({gloss: 0}).cylinder(0, 0.44, 0, 0.05, 0.07, '#a8753f', {r2: 0.056, sides: 8, top: '#c99a5f'})
  },
  'z-kanion': () => {
    const s = nowy()
    s.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.14, 0.14],
        [0.165, 0.14],
        [0.165, 0.19],
        [0.12, 0.19]
      ],
      ['#c9643a', '#b5552f', '#d97a4c', '#6f4a2c'],
      9
    )
    s.cylinder(0, 0.16, 0, 0.085, 0.3, '#4f9a57', {sides: 8}).lathe(
      0,
      0.46,
      0,
      [
        [0.085, 0],
        [0, 0.07]
      ],
      '#66b36c',
      8
    )
    s.tube(
      [
        [0.07, 0.28, 0],
        [0.17, 0.3, 0],
        [0.17, 0.42, 0]
      ],
      0.042,
      '#4f9a57',
      {sides: 6}
    ).tube(
      [
        [-0.07, 0.24, 0],
        [-0.15, 0.25, 0],
        [-0.15, 0.33, 0]
      ],
      0.036,
      '#5aa862',
      {sides: 6}
    )
    for (let i = 0; i < 9; i++) s.box(cos(i * 2.4) * 0.082, 0.22 + (i % 4) * 0.06, sin(i * 2.4) * 0.082, 0.014, 0.014, 0.014, KREM)
    for (let i = 0; i < 5; i++) s.ico(cos(i * 1.26) * 0.035, 0.54, sin(i * 1.26) * 0.035, 0.03, '#ef6f9a')
    return s
  },
  'z-tundra': () => {
    const s = czworonog(nowy(0.1), '#a87b55', '#7f5a3c', {h: 0.17, dl: 0.32, gr: 0.17})
    beam(s, [0.13, 0.3, 0], [0.2, 0.43, 0], 0.09, 0.09, '#efe3cf', {caps: true}).bevel(0.24, 0.4, 0, 0.17, 0.1, 0.1, '#a87b55', {
      r: 0.03,
      bottom: true
    })
    s.as({neon: 0.6}, q => q.ico(0.335, 0.445, 0, 0.03, '#e2352a'))
    for (const z of [-1, 1]) {
      s.tube(
        [
          [0.19, 0.49, z * 0.03],
          [0.14, 0.58, z * 0.1],
          [0.19, 0.68, z * 0.13]
        ],
        0.014,
        '#efe3cf',
        {sides: 4}
      ).tube(
        [
          [0.14, 0.58, z * 0.1],
          [0.06, 0.65, z * 0.13]
        ],
        0.012,
        '#efe3cf',
        {sides: 4}
      )
      s.box(0.285, 0.46, z * 0.052, 0.022, 0.026, 0.008, '#1f2230')
    }
    s.box(0.155, 0.3, 0, 0.1, 0.04, 0.14, CZERWONY)
    return turned(s, 0, -0.7)
  },
  'z-tajga': () => {
    const s = nowy()
    s.bevel(0, 0, 0, 0.32, 0.05, 0.26, '#7a5233', {r: 0.015, top: '#d5a765'})
    s.ico(0, 0.2, 0, 0.16, ['#b07a45', '#a06c3a', '#bd8851'], {jag: 0.1, detail: 1, squash: 1.05}).ico(
      0,
      0.41,
      0.03,
      0.115,
      ['#b07a45', '#a06c3a'],
      {jag: 0.08, detail: 1}
    )
    s.ico(0, 0.385, 0.13, 0.05, '#dcb37e', {squash: 0.8}).box(0, 0.395, 0.17, 0.03, 0.02, 0.02, '#2c1f18')
    for (const x of [-0.08, 0.08])
      s.ico(x, 0.5, 0.02, 0.038, '#a06c3a')
        .ico(x * 1.5, 0.23, 0.11, 0.05, '#bd8851')
        .ico(x * 1.2, 0.07, 0.12, 0.06, '#a06c3a')
    return oczy(s, 0.435, 0.128, 0.042, 0.016)
  },
  'z-lodowiec': () => {
    const s = nowy(0.35)
    kula(s, 0, 0.23, 0, 0.17, '#2c3446', 1.25)
    kula(s, 0, 0.21, 0.05, 0.14, '#ffffff', 1.2)
    kula(s, 0, 0.45, 0.01, 0.12, '#2c3446')
    for (const x of [-0.045, 0.045]) kula(s, x, 0.46, 0.09, 0.05, '#ffffff')
    s.box(0, 0.415, 0.14, 0.05, 0.03, 0.07, '#ef8a3a', {taperZ: 0.5})
    for (const x of [-0.07, 0.07]) s.bevel(x, 0, 0.08, 0.1, 0.035, 0.13, '#ef8a3a', {r: 0.012})
    beam(s, [-0.15, 0.32, 0], [-0.24, 0.15, 0.03], 0.035, 0.1, '#2c3446', {tip: 0.5, caps: true})
    beam(s, [0.15, 0.32, 0], [0.22, 0.2, 0.06], 0.035, 0.1, '#2c3446', {tip: 0.5, caps: true})
    s.bevel(0.26, 0.02, 0.07, 0.08, 0.14, 0.17, '#a5673a', {r: 0.02, bottom: true}).box(0.26, 0.16, 0.07, 0.025, 0.03, 0.07, '#4a2c1a')
    return oczy(s, 0.47, 0.138, 0.042, 0.015)
  },
  'z-dzungla': () => {
    const s = nowy(0.25)
    s.cylinder(0, 0, 0, 0.13, 0.04, DREWNO, {sides: 9, top: '#c99a5f'})
    stick(s, [0, 0.04, -0.02], [0, 0.2, -0.02], 0.024, '#8a5f3c').tube(
      [
        [-0.17, 0.2, 0],
        [0.17, 0.2, 0]
      ],
      0.022,
      '#8a5f3c'
    )
    kula(s, 0, 0.35, 0, 0.12, '#e2382c', 1.3)
    kula(s, 0, 0.53, 0.03, 0.095, '#ef4a3a')
    for (const x of [-1, 1]) {
      beam(s, [x * 0.1, 0.43, 0], [x * 0.13, 0.2, -0.05], 0.05, 0.11, '#2f7fd0', {tip: 0.4, caps: true}).box(
        x * 0.115,
        0.38,
        0.0,
        0.035,
        0.06,
        0.1,
        '#ffc83d'
      )
      s.ico(x * 0.055, 0.55, 0.095, 0.034, '#ffffff').box(x * 0.055, 0.538, 0.127, 0.02, 0.026, 0.008, '#1f2230')
    }
    beam(s, [0, 0.54, 0.11], [0, 0.46, 0.18], 0.055, 0.06, '#2c3040', {tip: 0.25})
    return beam(s, [0, 0.27, -0.06], [0, 0.04, -0.16], 0.09, 0.03, '#2f7fd0', {tip: 0.5, caps: true})
  },
  'z-bambus': () => {
    const s = nowy(0.05)
    kula(s, 0, 0.17, 0, 0.17, '#fbfaf5')
    kula(s, 0, 0.41, 0.03, 0.14, '#ffffff', 0.9)
    for (const x of [-1, 1]) {
      kula(s, x * 0.11, 0.53, 0.01, 0.05, '#262b38')
      kula(s, x * 0.12, 0.06, 0.12, 0.07, '#262b38')
      kula(s, x * 0.145, 0.24, 0.06, 0.06, '#262b38')
      s.ico(x * 0.055, 0.43, 0.143, 0.038, '#262b38').box(x * 0.052, 0.43, 0.18, 0.016, 0.018, 0.008, '#ffffff')
    }
    s.box(0, 0.375, 0.16, 0.035, 0.022, 0.02, '#262b38')
    s.tube(
      [
        [0.1, 0.14, 0.16],
        [0.15, 0.32, 0.15],
        [0.2, 0.52, 0.13]
      ],
      0.02,
      '#7cb84a'
    )
      .box(0.21, 0.5, 0.13, 0.1, 0.02, 0.04, '#9bd45c')
      .box(0.15, 0.4, 0.15, 0.09, 0.02, 0.035, '#9bd45c')
    return s
  },
  'z-sakura': () => {
    const s = nowy(0.55)
    s.bevel(0, 0, 0, 0.32, 0.05, 0.26, CZERWONY, {r: 0.02, top: '#e8503f'})
    kula(s, 0, 0.18, 0, 0.15, '#fffaf0', 1.05)
    kula(s, 0, 0.39, 0.02, 0.135, '#ffffff', 0.9)
    for (const x of [-0.08, 0.08])
      s.lathe(
        x,
        0.47,
        0.01,
        [
          [0.045, 0],
          [0, 0.09]
        ],
        '#ffffff',
        5
      ).lathe(
        x,
        0.475,
        0.03,
        [
          [0.025, 0],
          [0, 0.06]
        ],
        '#ef8f9f',
        5
      )
    s.tube(
      [
        [0.12, 0.25, 0.03],
        [0.2, 0.36, 0.05],
        [0.19, 0.5, 0.07]
      ],
      0.045,
      '#ffffff',
      {sides: 7}
    ).ico(0.19, 0.52, 0.08, 0.055, '#ffffff')
    kula(s, -0.09, 0.13, 0.13, 0.05, '#ffffff')
    s.lathe(
      0,
      0.255,
      0.01,
      [
        [0.12, 0],
        [0.12, 0.03]
      ],
      CZERWONY,
      10
    )
    s.as({gloss: 1}, q => q.ico(0, 0.25, 0.14, 0.035, ZLOTO).cylinder(-0.02, 0.09, 0.16, 0.06, 0.012, ZLOTO, {sides: 9}))
    oczy(s, 0.41, 0.14, 0.05, 0.016)
    return s.box(0, 0.375, 0.15, 0.026, 0.016, 0.012, '#ef8f9f')
  },
  'z-wulkan': () => {
    const s = nowy()
    s.lathe(
      0,
      0,
      0,
      [
        [0.3, 0],
        [0.2, 0.15],
        [0.11, 0.34],
        [0.07, 0.34],
        [0.06, 0.28]
      ],
      ['#5a4a4c', '#6b5558', '#4a3c40', '#3a2f33'],
      9
    )
    s.look({neon: 0.9})
    disc(s, 0, 0.31, 0, 0.075, '#ff8a2a', 8)
    for (const [a, dl] of [
      [1.1, 0.8],
      [2.3, 0.55],
      [0.1, 0.4],
      [4, 0.6]
    ] as const) {
      const p = (k: number): Vec => [cos(a) * (0.1 + k * 0.2) * 1.03, 0.35 - k * 0.35, sin(a) * (0.1 + k * 0.2) * 1.03]
      s.tube([[cos(a) * 0.07, 0.345, sin(a) * 0.07], p(0.05), p(dl * 0.5), p(dl)], 0.024, a > 2 ? '#ff6a1e' : '#ff9d2e', {r2: 0.012})
    }
    s.look({neon: 0})
    for (const [x, y, z, r] of [
      [0, 0.42, 0, 0.06],
      [0.05, 0.5, 0.01, 0.075],
      [0, 0.6, -0.02, 0.06]
    ] as const)
      s.ico(x, y, z, r, ['#e9e4e0', '#d5cdc8'], {jag: 0.1})
    return s
  },
  'z-solnisko': () => {
    const s = nowy(0.2)
    s.bevel(0, 0, 0, 0.32, 0.06, 0.26, DREWNO, {r: 0.02, top: '#c99a5f'})
    return s.as({neon: 0.55, gloss: 0.4}, q =>
      q.ico(0, 0.27, 0, 0.21, ['#ffb48a', '#ff9d6e', '#ffc9a6', '#f78a5c'], {jag: 0.16, squash: 1.15, seed: 5, flat: 0.9, detail: 1})
    )
  },
  'z-tropiki': () => {
    const s = nowy()
    s.lathe(
      0,
      0.02,
      0,
      [
        [0.07, 0],
        [0.19, 0.1],
        [0.2, 0.2],
        [0.185, 0.24],
        [0.16, 0.24],
        [0.13, 0.2],
        [0, 0.2]
      ],
      ['#6b4526', '#7f5532', '#8c6239', '#fffaf0', '#fffaf0', '#e8f6f2'],
      11
    )
    s.tube(
      [
        [-0.02, 0.18, 0.02],
        [-0.11, 0.42, 0.05]
      ],
      0.014,
      CZERWONY
    )
    stick(s, [0.06, 0.2, 0], [0.13, 0.5, 0], 0.008, '#d5a765')
    s.add(
      turned(
        nowy()
          .lathe(
            0,
            0,
            0,
            [
              [0.16, 0],
              [0, 0.08]
            ],
            ['#ef6f9a'],
            8
          )
          .lathe(
            0,
            0,
            0,
            [
              [0, 0.078],
              [0.16, 0]
            ],
            '#b84a72',
            8
          ),
        0,
        0,
        -0.25
      ),
      0.12,
      0.45,
      0
    )
    return kula(s, -0.02, 0.24, 0.13, 0.04, '#e2352a')
  },
  'z-jesienny': () => {
    const s = nowy(0.15)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      s.ico(cos(a) * 0.1, 0.17, sin(a) * 0.1, 0.14, i % 2 ? '#ef8226' : '#e06f1a', {squash: 1.1, detail: 1})
    }
    s.tube(
      [
        [0, 0.3, 0],
        [0.01, 0.38, 0],
        [0.05, 0.42, 0]
      ],
      0.03,
      '#5f8a3a',
      {r2: 0.02}
    )
    s.look({neon: 0.8})
    const p = (x: number, y: number): Vec => [x, y, 0.255 - Math.abs(x) * 0.35]
    for (const x of [-0.08, 0.08]) s.tri(p(x - 0.04, 0.19), p(x + 0.04, 0.19), p(x, 0.26), '#ffe07a')
    for (let i = -2; i <= 2; i++)
      if (i !== 1)
        s.quad(
          p(i * 0.045 - 0.022, 0.09 + Math.abs(i) * 0.012),
          p(i * 0.045 + 0.022, 0.09 + Math.abs(i) * 0.012),
          p(i * 0.045 + 0.022, 0.14),
          p(i * 0.045 - 0.022, 0.14),
          '#ffe07a'
        )
    return s
  },

  // --- Luksusy ---
  'zegar-kieszonkowy': () => {
    const s = nowy(0.95)
    s.barrel(0, 0.2, 0, 0.2, 0.06, ZLOTO, {along: 'z', sides: 14, cap: ZLOTO_C}).barrel(0, 0.2, 0.03, 0.165, 0.012, '#fffaf0', {
      along: 'z',
      sides: 14
    })
    for (let i = 0; i < 12; i += 3)
      s.box(cos((i / 12) * TAU) * 0.13, 0.19 + sin((i / 12) * TAU) * 0.13, 0.037, 0.02, 0.022, 0.006, '#1f2230')
    beam(s, [0, 0.2, 0.042], [0.05, 0.3, 0.042], 0.012, 0.018, '#1f2230').box(-0.035, 0.193, 0.04, 0.08, 0.016, 0.006, '#1f2230')
    s.cylinder(0, 0.39, 0, 0.03, 0.045, ZLOTO_C, {sides: 7})
    obrecz(s, 0, 0.46, 0, 0.035, 0.01, ZLOTO, 8)
    for (let i = 0; i < 13; i++) s.ico(0.03 + sin(i * 0.23) * 0.27, 0.48 - (i / 12) ** 2 * 0.46, 0.02, 0.021, i % 2 ? ZLOTO : ZLOTO_C)
    return s
  },
  'zloty-gwizdek': () => {
    const s = nowy(0.95)
    s.barrel(-0.05, 0.16, 0, 0.15, 0.15, ZLOTO, {along: 'z', sides: 14, cap: '#ffd766'}).box(0.13, 0.2, 0, 0.28, 0.1, 0.13, ZLOTO, {
      top: '#ffe08a'
    })
    s.box(0.03, 0.29, 0, 0.07, 0.02, 0.1, '#5a3a10').barrel(-0.05, 0.16, 0, 0.06, 0.16, ZLOTO_C, {along: 'z', sides: 10})
    obrecz(s, -0.2, 0.26, 0, 0.04, 0.012, STAL, 8)
    return s.look({gloss: 0}).tube(
      [
        [-0.23, 0.28, 0],
        [-0.3, 0.42, 0.03],
        [-0.12, 0.5, 0.02],
        [0.06, 0.42, 0]
      ],
      0.014,
      CZERWONY
    )
  },
  sygnet: () => {
    const s = nowy(0.95)
    obrecz(s, 0, 0.19, 0, 0.15, 0.035, ZLOTO, 14)
    s.bevel(0, 0.31, 0, 0.17, 0.08, 0.14, ZLOTO_C, {r: 0.02, bottom: true})
    return szmaragd(s, 0, 0.42, 0, 0.075, '#2f5fd0')
  },
  zegarek: () => {
    const s = nowy(0.9)
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++)
        s.bevel(0, 0.24 + k * (0.17 + i * 0.045) - 0.02, -0.02 - i * i * 0.012, 0.14 - i * 0.008, 0.04, 0.03, i % 2 ? STAL : ZLOTO, {
          r: 0.008,
          bottom: true
        })
    s.barrel(0, 0.24, 0, 0.16, 0.07, ZLOTO, {along: 'z', sides: 12, cap: ZLOTO_C}).barrel(0, 0.24, 0.035, 0.125, 0.012, '#1f6b4a', {
      along: 'z',
      sides: 12
    })
    for (let i = 0; i < 12; i++) s.box(cos((i / 12) * TAU) * 0.1, 0.234 + sin((i / 12) * TAU) * 0.1, 0.042, 0.013, 0.013, 0.006, '#fffaf0')
    beam(s, [0, 0.24, 0.047], [-0.045, 0.3, 0.047], 0.012, 0.016, '#fffaf0')
    beam(s, [0, 0.24, 0.047], [0.06, 0.27, 0.047], 0.01, 0.012, '#fffaf0')
    return s.box(0.175, 0.225, 0, 0.03, 0.03, 0.03, ZLOTO)
  },
  'zloty-ziemniak': () => {
    const s = nowy(0.2)
    s.bevel(0, 0, 0, 0.42, 0.11, 0.34, '#7a2f86', {r: 0.05, top: '#94429f'})
    for (const x of [-0.2, 0.2]) for (const z of [-0.16, 0.16]) s.ico(x, 0.04, z, 0.03, ZLOTO)
    return s.as({gloss: 1}, q =>
      q.add(
        nowy(1).ico(0, 0, 0, 0.16, [ZLOTO, '#ffd45c', ZLOTO_C, '#f7c545'], {jag: 0.12, seed: 3, detail: 1, squash: 0.78}),
        0,
        0.22,
        0,
        0.5,
        1.15
      )
    )
  },
  torebka: () => {
    const s = nowy(0.55)
    s.bevel(0, 0, 0, 0.36, 0.25, 0.14, '#b8245a', {r: 0.03, top: '#d13a72'})
    s.prism(
      [
        [-0.19, 0.075],
        [0.19, 0.075],
        [0.19, -0.075],
        [-0.19, -0.075]
      ],
      0.24,
      0.03,
      '#98194a',
      {top: '#b8245a'}
    ).box(0, 0.13, 0.076, 0.3, 0.12, 0.018, '#98194a')
    s.as({gloss: 1}, q => q.bevel(0, 0.11, 0.09, 0.075, 0.06, 0.025, ZLOTO, {r: 0.012, bottom: true}))
    for (const x of [-0.11, 0.11]) s.box(x, 0.26, 0.03, 0.03, 0.03, 0.03, ZLOTO)
    return s.tube(
      [
        [-0.11, 0.28, 0.03],
        [-0.09, 0.42, 0.03],
        [0, 0.47, 0.03],
        [0.09, 0.42, 0.03],
        [0.11, 0.28, 0.03]
      ],
      0.016,
      '#98194a'
    )
  },
  'zlota-rogatka': () => rogatka(true),
  diament: () => {
    const s = nowy(1)
    s.look({gloss: 1, neon: 0.3})
    s.lathe(
      0,
      0.02,
      0,
      [
        [0, 0],
        [0.26, 0.27],
        [0.25, 0.3],
        [0.15, 0.39],
        [0, 0.39]
      ],
      ['#7fd3f2', '#d8f4ff', '#b4e8fb', '#ecfbff'],
      8,
      PI / 8
    )
    // Co druga fasetka jaśniejsza, bo kamień o jednym kolorze to szkło z butelki
    for (let i = 0; i < 8; i += 2) {
      const at = (k: number, r: number, y: number): Vec => [
        cos((k / 8) * TAU + PI / 8) * r * 1.01,
        y,
        -sin((k / 8) * TAU + PI / 8) * r * 1.01
      ]
      s.tri([0, 0.018, 0], at(i, 0.26, 0.29), at(i + 1, 0.26, 0.29), '#c4efff').tri(
        at(i, 0.255, 0.32),
        at(i + 1, 0.255, 0.32),
        at(i + 0.5, 0.15, 0.412),
        '#ffffff'
      )
    }
    return s
  },
  jajo: () => {
    const s = nowy(0.95)
    s.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.12, 0.03],
        [0.04, 0.07],
        [0.06, 0.12],
        [0.1, 0.14]
      ],
      [ZLOTO_C, ZLOTO, ZLOTO_C, ZLOTO],
      9
    )
    s.lathe(
      0,
      0.11,
      0,
      [
        [0.05, 0],
        [0.15, 0.1],
        [0.17, 0.2],
        [0.145, 0.32],
        [0.08, 0.42],
        [0, 0.46]
      ],
      ['#1f7f8c', '#2c9aa8', '#35adbb', '#2c9aa8', '#1f7f8c'],
      12
    )
    s.lathe(
      0,
      0.29,
      0,
      [
        [0.176, 0],
        [0.176, 0.03]
      ],
      ZLOTO,
      12
    )
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3
      szmaragd(s, cos(a) * 0.178, 0.305, sin(a) * 0.178, 0.026, '#e2352a')
      s.tube(
        [
          [cos(a) * 0.172, 0.32, sin(a) * 0.172],
          [cos(a) * 0.15, 0.43, sin(a) * 0.15],
          [cos(a) * 0.06, 0.55, sin(a) * 0.06]
        ],
        0.01,
        ZLOTO,
        {sides: 4}
      )
    }
    return szmaragd(s, 0, 0.6, 0, 0.04, '#e2352a')
  },
  'korona-prawdziwa': () => {
    const s = nowy(0.95)
    s.lathe(
      0,
      0.02,
      0,
      [
        [0.2, 0],
        [0.215, 0.12],
        [0.195, 0.12],
        [0.18, 0]
      ],
      [ZLOTO, '#ffe08a', ZLOTO_C],
      12
    )
    s.look({gloss: 0}).ico(0, 0.17, 0, 0.17, ['#a8242f', '#bd3340'], {squash: 0.8})
    s.look({gloss: 0.95})
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + PI / 2
      const [c, n] = [cos(a), sin(a)]
      beam(s, [c * 0.21, 0.12, n * 0.21], [c * 0.23, 0.29, n * 0.23], 0.09, 0.02, ZLOTO, {tip: 0.25, caps: true})
      s.ico(c * 0.235, 0.31, n * 0.235, 0.028, '#fff6e0')
      szmaragd(s, c * 0.212, 0.08, n * 0.212, 0.03, ['#e2352a', '#2f8fd0', '#2fa85c'][i % 3]!)
      s.tube(
        [
          [c * 0.2, 0.14, n * 0.2],
          [c * 0.15, 0.32, n * 0.15],
          [0, 0.36, 0]
        ],
        0.012,
        ZLOTO,
        {sides: 4}
      )
    }
    return s.box(0, 0.37, 0, 0.025, 0.1, 0.025, ZLOTO).box(0, 0.41, 0, 0.075, 0.025, 0.025, ZLOTO)
  }
}

// --- Towary krain ---

/** Skrzynka z desek, z której wystaje towar */
function skrzynka(): Shape {
  const s = nowy()
  s.box(0, 0, 0, 0.52, 0.03, 0.36, '#8a5f3c')
  for (const y of [0.03, 0.12]) {
    for (const z of [-0.17, 0.17]) s.box(0, y, z, 0.54, 0.075, 0.025, y > 0.1 ? '#d5a765' : '#c4934f')
    for (const x of [-0.255, 0.255]) s.box(x, y, 0, 0.025, 0.075, 0.34, y > 0.1 ? '#c99a5f' : '#b98a4c')
  }
  for (const x of [-0.24, 0.24]) for (const z of [-0.178, 0.178]) s.box(x, 0, z, 0.05, 0.21, 0.022, '#a8753f')
  return s
}

/** Kopiec okrągłych rzeczy w skrzynce */
function kopiec(s: Shape, r: number, zrob: (x: number, y: number, z: number, i: number) => void): Shape {
  const nx = Math.floor(0.46 / (r * 1.7))
  const nz = Math.floor(0.3 / (r * 1.7))
  let i = 0
  for (let w = 0; w < 2; w++)
    for (let a = 0; a < nx - w; a++)
      for (let b = 0; b < nz - w; b++)
        zrob((a - (nx - w - 1) / 2) * r * 1.75, 0.13 + r * 0.6 + w * r * 1.15, (b - (nz - w - 1) / 2) * r * 1.75, i++)
  return s
}
const kulki = (r: number, kolory: readonly string[], gloss = 0.2): Shape => {
  const s = skrzynka().look({season: 'czysty', gloss})
  return kopiec(s, r, (x, y, z, i) => s.ico(x + sin(i * 5) * r * 0.2, y, z + cos(i * 7) * r * 0.2, r, kolory[i % kolory.length]!))
}
/** Pęki kwiatów i ziół */
function pek(lodyga: string, kwiat: readonly string[]): Shape {
  const s = skrzynka()
  for (let i = 0; i < 22; i++) {
    const [x, z] = [((i % 6) - 2.5) * 0.08, (Math.floor(i / 6) - 1.5) * 0.08]
    const gora: Vec = [x * 1.25, 0.36 + (i % 4) * 0.035, z * 1.3]
    stick(s, [x, 0.1, z], gora, 0.009, lodyga)
    for (let k = 0; k < 3; k++) s.ico(gora[0], gora[1] - 0.035 + k * 0.04, gora[2], 0.034 - k * 0.007, kwiat[(i + k) % kwiat.length]!)
  }
  return s
}

const TOWARY: Record<RegionGoods, () => Shape> = {
  miod: () => {
    const s = skrzynka()
    for (const x of [-0.15, 0.02, 0.18])
      for (const z of [-0.08, 0.08])
        s.as({gloss: 0.8, neon: 0.15}, q => q.cylinder(x, 0.05, z, 0.072, 0.24, '#f0a01c', {sides: 8})).cylinder(
          x,
          0.29,
          z,
          0.08,
          0.04,
          x > 0 ? KREM : CZERWONY,
          {sides: 8}
        )
    return s
  },
  borowiki: () => {
    const s = skrzynka()
    for (const [x, z, a, k] of [
      [-0.15, 0.05, 0, 0.75],
      [0.03, 0.06, 1, 0.85],
      [0.17, 0.03, 2, 0.7],
      [-0.07, -0.08, 3, 0.8],
      [0.12, -0.09, 4, 0.75]
    ] as const)
      s.add(findShape('borowik'), x, 0.08, z, a, k)
    return s
  },
  jagody: () => kulki(0.045, ['#3b4f9e', '#33448c', '#4a60b8'], 0.35),
  zurawina: () => kulki(0.045, ['#b81f36', '#cf2f45', '#a01830'], 0.6),
  wrzos: () => pek('#6b7f45', ['#c06fc9', '#a857b5', '#d994dd']),
  lawenda: () => pek('#7f9a5c', ['#8465cc', '#a48ae0', '#7355bd']),
  slonecznik: () => {
    const s = skrzynka()
    for (const [x, z, h] of [
      [-0.14, 0.04, 0.42],
      [0.05, 0.07, 0.36],
      [0.17, -0.02, 0.45],
      [-0.03, -0.08, 0.5]
    ] as const) {
      stick(s, [x, 0.08, z], [x, h, z], 0.014, '#5c9a3f')
      const k = nowy()
      for (let i = 0; i < 10; i++)
        beam(k, [0, 0, 0], [cos((i / 10) * TAU) * 0.13, sin((i / 10) * TAU) * 0.13, 0], 0.015, 0.05, i % 2 ? '#ffc21f' : '#ffd84a', {
          tip: 0.4,
          caps: true
        })
      k.barrel(0, 0, 0.005, 0.06, 0.04, '#6b4224', {along: 'z', sides: 9})
      s.add(turned(k, -0.3), x, h, z + 0.02)
    }
    return s
  },
  kawa: () => {
    const s = nowy()
    s.lathe(
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.25, 0.1],
        [0.22, 0.27],
        [0.19, 0.33],
        [0.22, 0.37],
        [0.17, 0.35],
        [0, 0.35]
      ],
      ['#c9a873', '#d5b680', '#c2a06a', '#dcc08c', '#b8955f', '#5a3420'],
      11
    )
    for (let i = 0; i < 16; i++)
      s.ico(
        cos(i * 2.4) * 0.042 * Math.sqrt(i),
        0.375 - i * 0.002,
        sin(i * 2.4) * 0.042 * Math.sqrt(i),
        0.032,
        i % 2 ? '#6b3f26' : '#4f2d1b',
        {squash: 0.7}
      )
    return s.box(0, 0.12, 0.232, 0.13, 0.1, 0.02, '#6b3f26')
  },
  szklo: () => {
    const s = skrzynka()
    const k = ['#7fd0c4', '#8fc4e8', '#e8b46a', '#9fd68c', '#d99ad0']
    for (let i = 0; i < 5; i++)
      s.as({gloss: 1, neon: 0.2}, q =>
        q.lathe(
          -0.18 + i * 0.09,
          0.05,
          i % 2 ? 0.07 : -0.06,
          [
            [0.05, 0],
            [0.055, 0.2],
            [0.02, 0.29],
            [0.026, 0.36],
            [0, 0.36]
          ],
          k[i]!,
          8
        )
      )
    return s
  },
  marmur: () => {
    const s = nowy(0.75)
    s.bevel(-0.03, 0, 0, 0.5, 0.17, 0.32, '#f1eeea', {r: 0.02, top: '#fbf9f6'}).bevel(0.05, 0.17, -0.02, 0.36, 0.15, 0.26, '#e6e1dc', {
      r: 0.02,
      top: '#f7f4f0'
    })
    beam(s, [-0.25, 0.04, 0.162], [0.05, 0.13, 0.162], 0.01, 0.014, '#a8a2a4')
    beam(s, [-0.05, 0.2, 0.112], [0.2, 0.3, 0.112], 0.01, 0.014, '#b5adb0')
    return s
  },
  futra: () => {
    const s = nowy()
    const k = ['#a87b55', '#efe6d8', '#7f5a3c', '#c9b294']
    k.forEach((c, i) =>
      s.bevel(sin(i * 2) * 0.03, i * 0.085, cos(i * 3) * 0.02, 0.5 - i * 0.03, 0.09, 0.36 - i * 0.02, c, {r: 0.04, top: shade(c, 1.08)})
    )
    for (const x of [-0.12, 0.12]) s.box(x, 0, 0, 0.03, 0.352, 0.375, '#5a3a24')
    return s
  },
  bale: () => {
    const s = nowy()
    for (const [y, z] of [
      [0.09, -0.18],
      [0.09, 0],
      [0.09, 0.18],
      [0.24, -0.09],
      [0.24, 0.09],
      [0.39, 0]
    ] as const)
      s.barrel(0, y, z, 0.09, 0.62, '#8a5f3c', {sides: 8, cap: '#e8c890'})
    return turned(s, 0, -0.9)
  },
  lod: () => {
    const s = nowy(1).look({season: 'czysty', gloss: 1, neon: 0.2})
    s.bevel(-0.1, 0, 0.03, 0.28, 0.26, 0.26, '#a9def0', {r: 0.03, top: '#e0f6fd'}).bevel(0.17, 0, -0.03, 0.22, 0.2, 0.24, '#93cfe6', {
      r: 0.03,
      top: '#cfeffa'
    })
    return s.bevel(0, 0.25, 0, 0.24, 0.2, 0.22, '#bde8f6', {r: 0.03, top: '#f2fcff'})
  },
  kakao: () => {
    const s = skrzynka()
    for (const [x, z, a] of [
      [-0.14, 0.05, 0.3],
      [0.05, 0.07, -0.4],
      [0.16, -0.04, 0.9],
      [-0.04, -0.07, 0.1]
    ] as const)
      s.add(
        turned(
          nowy(0.3).lathe(
            0,
            -0.15,
            0,
            [
              [0, 0],
              [0.075, 0.08],
              [0.085, 0.17],
              [0.04, 0.28],
              [0, 0.31]
            ],
            ['#a8451f', '#c9642a', '#d97a34', '#a8451f'],
            7
          ),
          0,
          0,
          PI / 2 - 0.2
        ),
        x,
        0.24,
        z,
        a
      )
    return s.ico(0.02, 0.32, 0.02, 0.06, '#5a3220')
  },
  bambus: () => {
    const s = nowy(0.2)
    for (let i = 0; i < 9; i++) {
      const [x, z] = [((i % 3) - 1) * 0.085, (Math.floor(i / 3) - 1) * 0.085]
      const h = 0.5 + ((i * 7) % 4) * 0.045
      s.cylinder(x, 0, z, 0.04, h, i % 2 ? '#86b84a' : '#9bcb5c', {sides: 7, top: '#e3edb8'})
      for (const y of [0.13, 0.3, 0.45]) s.cylinder(x, y, z, 0.045, 0.02, '#5f8f34', {sides: 7})
    }
    return s.look({gloss: 0}).box(0, 0.2, 0, 0.29, 0.045, 0.29, '#d5a765')
  },
  herbata: () => {
    const s = nowy(0.4)
    for (const [x, z, k] of [
      [-0.13, 0, '#2f7d5a'],
      [0.13, 0.03, '#c8382e']
    ] as const) {
      s.bevel(x, 0, z, 0.22, 0.27, 0.2, k, {r: 0.02, top: shade(k, 1.2)}).cylinder(x, 0.27, z, 0.075, 0.05, ZLOTO, {sides: 9})
      decal(s, 0, x, 0.14, z + 0.1, 0.13, 0.13, KREM)
      s.ico(x, 0.14, z + 0.105, 0.035, '#6fb045', {squash: 1.3})
    }
    return s
  },
  obsydian: () => {
    const s = skrzynka().look({season: 'czysty', gloss: 1})
    for (const [x, y, z, r] of [
      [-0.13, 0.2, 0.02, 0.12],
      [0.1, 0.21, 0.04, 0.13],
      [0, 0.31, -0.03, 0.11],
      [0.18, 0.16, -0.09, 0.08]
    ] as const)
      s.ico(x, y, z, r, ['#1c1a26', '#2f2b42', '#443c5e', '#15131d'], {jag: 0.3, seed: Math.round(x * 100)})
    return s
  },
  sol: () => {
    const s = nowy()
    s.lathe(
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.25, 0.1],
        [0.22, 0.25],
        [0.24, 0.3],
        [0.19, 0.29]
      ],
      ['#b9c7d8', '#c9d5e2', '#a9b9cc', '#dfe7ef'],
      11
    )
    s.look({gloss: 0.6}).lathe(
      0,
      0.27,
      0,
      [
        [0.2, 0],
        [0.1, 0.12],
        [0, 0.17]
      ],
      ['#ffffff', '#f4f8fc'],
      10
    )
    return decal(s, 0, 0, 0.16, 0.225, 0.15, 0.1, '#ffffff')
  },
  kokosy: () => {
    const s = kulki(0.088, ['#7f5532', '#6b4526', '#8c6239'], 0)
    s.lathe(
      0.02,
      0.36,
      0.05,
      [
        [0, 0],
        [0.09, 0.05],
        [0.095, 0.08],
        [0.075, 0.08],
        [0, 0.04]
      ],
      ['#6b4526', '#7f5532', '#fffaf0', '#f4f8f4'],
      9
    )
    return s
  },
  dynie: () => {
    const s = skrzynka()
    for (const [x, y, z, k] of [
      [-0.14, 0.2, 0.02, 1],
      [0.12, 0.21, 0.02, 1.1],
      [0, 0.35, -0.02, 0.85]
    ] as const) {
      for (let i = 0; i < 6; i++)
        s.ico(x + cos((i / 6) * TAU) * 0.055 * k, y, z + sin((i / 6) * TAU) * 0.055 * k, 0.085 * k, i % 2 ? '#ef8226' : '#e06f1a', {
          squash: 0.95
        })
      stick(s, [x, y + 0.06, z], [x + 0.02, y + 0.13 * k, z], 0.017, '#5f8a3a')
    }
    return s
  }
}

/** Paczka od kuriera: karton z taśmą i naklejką */
export function parcelShape(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.5, 0.34, 0.4, '#c99a62', {r: 0.012, edge: '#a87b48', top: '#d9ad76'})
  s.box(0, 0, 0, 0.085, 0.346, 0.408, '#e9d3a4').box(0.13, 0.14, 0.196, 0.15, 0.12, 0.012, '#fffaf0')
  for (const y of [0.175, 0.205]) s.box(0.13, y, 0.203, 0.1, 0.012, 0.004, '#3a4152')
  for (const x of [-0.17, -0.12]) beam(s, [x, 0.12, 0.202], [x, 0.24, 0.202], 0.006, 0.014, CZERWONY)
  beam(s, [-0.2, 0.2, 0.203], [-0.17, 0.245, 0.203], 0.006, 0.014, CZERWONY)
  beam(s, [-0.14, 0.2, 0.203], [-0.17, 0.245, 0.203], 0.006, 0.014, CZERWONY)
  return s
}

const gotowe = new Map<string, Shape>()
const raz = (klucz: string, zrob: () => Shape): Shape => {
  let s = gotowe.get(klucz)
  if (!s) gotowe.set(klucz, (s = zrob()))
  return s
}

/** Czy da się to narysować jako osobną rzecz; ubrania wiszą na postaci */
export const hasShape = (id: string): boolean =>
  Object.hasOwn(RZECZY, id) || Object.hasOwn(NOWE_RZECZY_3D, id) || ITEMS.get(id)?.kind === 'pojazd'
export const itemShape = (id: string): Shape =>
  raz(id, () => (id.startsWith('gear:') ? gearShape(id.slice(5) as GearId) : (RZECZY[id] ?? NOWE_RZECZY_3D[id])!()))
export const goodsShape = (id: RegionGoods): Shape => raz(`towar:${id}`, TOWARY[id])
