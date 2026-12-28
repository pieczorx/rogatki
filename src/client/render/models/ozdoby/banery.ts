import {Matrix4} from 'three'
import {tr} from '../../../../shared/i18n/tlumacz.ts'
import {type Shape, shade, Shape as Klocki} from '../../kit.ts'
import type {Ekran} from '../../tablice.ts'
import type {Forma, Model} from './forma.ts'

const STEEL = '#69727f'
const DARK = '#333b48'
const ZINC = '#a9b1b8'
const WOOD = '#a8753f'
const CONCRETE = '#b8b2a4'
const BRASS = '#d9b45a'
const PAPER = '#f4f1e8'

/** Grafika od przodu, a przy `back` także od tyłu; `z` to odległość lica od środka płyty */
function face(f: Forma, y: number, z: number, w: number, o: Partial<Ekran> & {back?: boolean} = {}): void {
  const {back, ...rest} = o
  const e: Ekran = {x: 0, y, z, w, h: w / f.type.image!, paper: PAPER, ink: '#a39b88', empty: tr('Tu będzie baner'), ...rest}
  f.screen(e)
  if (back) f.screen({...e, z: -z, turn: Math.PI})
}

/** Metalowe oczko w każdym rogu płachty */
function eyelets(s: Shape, y: number, z: number, w: number, h: number): void {
  s.look({gloss: 0.6})
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) s.box(sx * (w / 2 - 0.018), y + sy * (h / 2 - 0.018) - 0.007, z, 0.014, 0.014, 0.006, BRASS)
  s.look()
}

const plot: Model = f => {
  const {s} = f
  const [w, h] = [1.02, 0.34]
  for (let i = 0; i < 12; i++) {
    const x = -0.55 + i * 0.1
    const tall = 0.5 + (i % 3) * 0.012
    s.box(x, 0.03, 0, 0.078, tall, 0.016, shade(WOOD, 0.9 + ((i * 7) % 5) * 0.05))
    s.box(x, 0.03 + tall, 0, 0.078, 0.045, 0.016, shade(WOOD, 1.08), {taper: 0.05, taperZ: 1})
  }
  for (const y of [0.12, 0.42]) s.box(0, y, -0.016, 1.2, 0.035, 0.016, shade(WOOD, 0.7), {bottom: true})
  for (const x of [-0.6, 0.6]) {
    s.box(x, 0, -0.004, 0.055, 0.6, 0.055, shade(WOOD, 0.75))
    s.box(x, 0.6, -0.004, 0.075, 0.035, 0.075, shade(WOOD, 0.6), {taper: 0.3, bottom: true})
  }
  s.box(0, 0.11, 0.014, w + 0.03, h + 0.03, 0.006, '#e8e3d4', {bottom: true})
  eyelets(s, 0.295, 0.021, w + 0.03, h + 0.03)
  face(f, 0.295, 0.0185, w - 0.02)
}

const stojak: Model = f => {
  const lean = 0.24
  const [w, h] = [0.36, 0.54]
  const [bw, bh, cy] = [w + 0.045, h + 0.045, 0.06 + h / 2]
  const depth = Math.sin(lean) * (bh / 2) + 0.014
  for (const side of [1, -1]) {
    const board = new Klocki()
    board.box(0, -bh / 2, 0, bw, bh, 0.016, DARK, {bottom: true})
    for (const x of [-1, 1]) board.box(x * (bw / 2 - 0.012), -bh / 2 - 0.045, 0, 0.022, 0.05, 0.02, DARK)
    const m = new Matrix4().makeRotationY(side > 0 ? 0 : Math.PI).setPosition(0, cy * Math.cos(lean) + 0.02, side * depth)
    f.s.place(board, m.multiply(new Matrix4().makeRotationX(-lean)))
    const out = 0.0095
    f.screen({
      x: 0,
      y: cy * Math.cos(lean) + 0.02 + out * Math.sin(lean),
      z: side * (depth + out * Math.cos(lean)),
      w,
      h,
      lean,
      ...(side < 0 && {turn: Math.PI}),
      paper: PAPER,
      ink: '#a39b88',
      empty: tr('Tu będzie baner')
    })
  }
  f.s.barrel(0, cy * Math.cos(lean) + 0.02 + (bh / 2) * Math.cos(lean), 0, 0.016, bw * 0.9, STEEL, {sides: 6})
}

const tablica: Model = f => {
  const {s} = f
  const w = 0.96
  const h = w / 1.5
  for (const x of [-1, 1]) {
    s.box(x * 0.36, 0, 0, 0.14, 0.035, 0.14, CONCRETE, {taper: 0.8})
    s.box(x * 0.36, 0.03, 0, 0.05, 0.4 + h, 0.04, STEEL)
  }
  s.box(0, 0.4, 0, w + 0.07, h + 0.07, 0.05, DARK, {bottom: true})
  s.box(0, 0.47 + h, 0, w + 0.13, 0.03, 0.13, shade(STEEL, 1.15), {taperZ: 0.4, bottom: true})
  face(f, 0.435 + h / 2, 0.0265, w, {back: true})
}

const billboard: Model = f => {
  const {s} = f
  const [w, h, low] = [1.8, 0.9, 0.86]
  s.box(0, 0, 0, 0.42, 0.05, 0.42, CONCRETE, {taper: 0.85})
  s.look({gloss: 0.25})
  s.cylinder(0, 0.04, 0, 0.075, low + 0.3, STEEL, {r2: 0.06, sides: 10})
  s.box(0, low + 0.06, -0.001, w * 0.8, 0.07, 0.1, shade(STEEL, 0.8), {bottom: true})
  s.look()
  s.box(0, low - 0.03, 0, w + 0.08, h + 0.08, 0.09, DARK, {bottom: true, top: shade(DARK, 1.3)})
  // Pomost dla kogoś, kto to wszystko przykleja
  for (const side of [1, -1]) {
    s.box(0, low - 0.09, side * 0.14, w, 0.014, 0.17, ZINC, {bottom: true})
    s.tube(
      [
        [-w / 2, low - 0.0, side * 0.22],
        [w / 2, low - 0.0, side * 0.22]
      ],
      0.006,
      ZINC,
      {sides: 4}
    )
    for (let i = 0; i <= 4; i++) s.box(-w / 2 + (i * w) / 4, low - 0.08, side * 0.22, 0.01, 0.08, 0.01, ZINC)
    for (const x of [-0.6, 0, 0.6]) {
      s.tube(
        [
          [x, low + h + 0.04, side * 0.04],
          [x, low + h + 0.13, side * 0.1],
          [x, low + h + 0.12, side * 0.21]
        ],
        0.008,
        STEEL,
        {sides: 4}
      )
      f.neon(q => q.box(x, low + h + 0.095, side * 0.215, 0.12, 0.022, 0.05, f.c, {bottom: true}), 0.9)
    }
  }
  f.bulb(-0.6, low + h + 0.1, 0.215, 0.5)
    .bulb(0, low + h + 0.1, 0.215, 0.5)
    .bulb(0.6, low + h + 0.1, 0.215, 0.5)
  face(f, low + 0.01 + h / 2, 0.0465, w, {back: true})
}

const flaga: Model = f => {
  const {s} = f
  const [w, h, top] = [0.75, 0.5, 1.78]
  s.cylinder(0, 0, 0, 0.13, 0.05, CONCRETE, {r2: 0.1, sides: 8})
  s.look({gloss: 0.5})
  s.cylinder(0, 0.05, 0, 0.022, top, '#e9ecee', {r2: 0.013, sides: 8})
  s.ico(0, top + 0.075, 0, 0.034, BRASS, {detail: 1})
  s.look()
  const y = top - h / 2 - 0.03
  s.box(0.03 + w / 2, y - h / 2, 0, w, h, 0.005, PAPER, {bottom: true})
  for (const dy of [-1, 0, 1]) s.box(0.02, y + dy * (h / 2 - 0.03) - 0.006, 0, 0.03, 0.012, 0.012, BRASS)
  face(f, y, 0.0045, w, {x: 0.03 + w / 2, back: true})
}

/** Wisi na murze, więc środek płachty jest na wysokości zawieszenia, a za nią nie ma już nic */
const sciana: Model = f => {
  const [w, h] = [0.72, 0.48]
  const {s} = f
  s.box(0, -h / 2 - 0.02, 0.008, w + 0.04, h + 0.04, 0.012, '#e8e3d4', {bottom: true})
  for (const y of [h / 2 + 0.012, -h / 2 - 0.012]) s.barrel(0, y, 0.014, 0.014, w + 0.1, STEEL, {sides: 6})
  eyelets(s, 0, 0.016, w + 0.03, h + 0.03)
  face(f, 0, 0.0165, w - 0.01)
}

const ekran: Model = f => {
  const {s} = f
  const w = 1.36
  const h = w / f.type.image!
  const low = 0.5
  s.box(0, 0, 0, 0.62, 0.05, 0.3, CONCRETE, {taper: 0.92})
  s.look({gloss: 0.35})
  s.bevel(0, 0.04, 0, 0.3, low, 0.12, shade(DARK, 0.8), {r: 0.02})
  s.bevel(0, low, 0, w + 0.09, h + 0.09, 0.13, '#1e232c', {r: 0.02, bottom: true})
  s.look()
  for (let i = 0; i < 7; i++) s.box(-0.45 + i * 0.15, low + h * 0.25, -0.067, 0.09, h * 0.5, 0.006, '#10141a', {bottom: true})
  s.box(0, low + h + 0.09, 0, w * 0.3, 0.03, 0.08, '#1e232c')
  f.bulb(0, low + h / 2, 0.1, 1.5)
  face(f, low + 0.045 + h / 2, 0.0665, w, {neon: 0.5, paper: '#0d1117', ink: '#8fb7ff', font: 'led'})
}

const balon: Model = f => {
  const {s} = f
  const [w, h] = [1.02, 0.51]
  const y = 1.24
  s.box(0, 0, 0, 0.26, 0.09, 0.26, CONCRETE, {taper: 0.85})
  s.barrel(0, 0.13, 0, 0.05, 0.16, STEEL, {sides: 8})
  const rope = '#efe7d2'
  for (const x of [-1, 1])
    s.tube(
      [
        [0, 0.15, 0],
        [x * (w / 2), y - h / 2, 0]
      ],
      0.006,
      rope,
      {sides: 3, caps: false}
    ).tube(
      [
        [x * (w / 2), y + h / 2, 0],
        [x * 0.2, y + h / 2 + 0.32, 0]
      ],
      0.006,
      rope,
      {sides: 3, caps: false}
    )
  for (const dy of [-1, 1]) s.barrel(0, y + (dy * h) / 2, 0, 0.014, w + 0.06, WOOD, {sides: 6})
  s.box(0, y - h / 2, 0, w, h, 0.006, PAPER)
  // Powłoka z klinów w dwóch kolorach
  s.look({gloss: 0.3, season: 'czysty'})
  const rings: [number, number][] = [
    [0.05, 0],
    [0.24, 0.13],
    [0.4, 0.34],
    [0.44, 0.52],
    [0.38, 0.72],
    [0.22, 0.87],
    [0, 0.93]
  ]
  const at = y + h / 2 + 0.28
  const sides = 12
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < sides; i++) {
      const p = (n: number, j: number): [number, number, number] => {
        const a = (n / sides) * Math.PI * 2
        return [Math.cos(a) * rings[j]![0], at + rings[j]![1], -Math.sin(a) * rings[j]![0]]
      }
      const c = i % 4 < 2 ? '#d8402f' : '#fbf3e2'
      s.tri(p(i, k), p(i + 1, k), p(i + 1, k + 1), c)
      if (rings[k + 1]![0]) s.tri(p(i, k), p(i + 1, k + 1), p(i, k + 1), c)
    }
  s.look()
  face(f, y, 0.0055, w, {back: true})
}

const slup: Model = f => {
  const {s} = f
  const [half, w] = [0.2, 0.36]
  s.box(0, 0, 0, 0.56, 0.05, 0.56, CONCRETE, {taper: 0.92})
  s.bevel(0, 0.05, 0, half * 2, 0.86, half * 2, '#3f6b57', {r: 0.03})
  s.bevel(0, 0.05, 0, half * 2 + 0.06, 0.16, half * 2 + 0.06, '#2f5243', {r: 0.03})
  s.bevel(0, 0.88, 0, half * 2 + 0.09, 0.06, half * 2 + 0.09, '#2f5243', {r: 0.02, bottom: true})
  s.lathe(
    0,
    0.94,
    0,
    [
      [0.25, 0],
      [0.24, 0.04],
      [0.18, 0.12],
      [0.06, 0.18],
      [0.03, 0.2],
      [0.035, 0.25],
      [0, 0.32]
    ],
    ['#2f5243', '#3f6b57', '#4a7b65', '#2f5243', BRASS, BRASS],
    10
  )
  const e: Ekran = {x: 0, y: 0.56, z: 0, w, h: w, paper: PAPER, ink: '#a39b88', empty: tr('Tu będzie baner')}
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2
    f.screen({...e, x: Math.sin(turn) * (half + 0.0025), z: Math.cos(turn) * (half + 0.0025), turn})
  }
}

const most: Model = f => {
  const {s} = f
  const [span, deck] = [1.72, 0.86]
  for (const x of [-1, 1]) {
    s.box(x * 0.98, 0, 0, 0.3, 0.04, 0.34, CONCRETE)
    for (const z of [-0.11, 0.11]) s.box(x * 0.88, 0.03, z, 0.05, deck - 0.03, 0.05, STEEL)
    // Schody, po których nikt nie wejdzie, bo i nie ma po co
    for (let i = 0; i < 8; i++) s.box(x * (1.36 - i * 0.058), i * (deck / 8), 0, 0.075, 0.03, 0.22, ZINC, {bottom: true})
    for (const z of [-0.12, 0.12])
      s.tube(
        [
          [x * 1.4, 0, z],
          [x * 0.92, deck, z]
        ],
        0.014,
        STEEL,
        {sides: 4}
      )
  }
  s.box(0, deck, 0, span + 0.2, 0.05, 0.3, shade(CONCRETE, 1.05), {bottom: true})
  for (const z of [-0.14, 0.14]) {
    for (const y of [deck + 0.2, deck + 0.42])
      s.tube(
        [
          [-span / 2 - 0.08, y, z],
          [span / 2 + 0.08, y, z]
        ],
        0.011,
        '#c8402f',
        {sides: 4}
      )
    for (let i = 0; i <= 6; i++) s.box(-span / 2 + (i * span) / 6, deck + 0.05, z, 0.018, 0.375, 0.018, '#c8402f')
  }
  s.box(0, deck + 0.02, 0.158, span - 0.02, 0.42, 0.006, '#e8e3d4', {bottom: true})
  s.box(0, deck + 0.02, -0.158, span - 0.02, 0.42, 0.006, '#e8e3d4', {bottom: true})
  face(f, deck + 0.23, 0.1625, 1.64, {back: true})
}

const gablota: Model = f => {
  const {s} = f
  const [w, h, low] = [0.44, 0.66, 0.16]
  s.box(0, 0, 0, 0.34, 0.03, 0.18, CONCRETE)
  s.look({gloss: 0.55})
  s.box(0, 0.02, 0, 0.12, low, 0.07, DARK)
  s.bevel(0, low, 0, w + 0.075, h + 0.09, 0.1, DARK, {r: 0.025, bottom: true})
  s.box(0, low + h + 0.09, 0, w * 0.7, 0.02, 0.06, STEEL)
  s.look()
  f.bulb(0, low + h / 2, 0.08, 0.95)
  face(f, low + 0.045 + h / 2, 0.0515, w, {neon: 0.32, back: true})
}

const zagiel: Model = f => {
  const {s} = f
  const [w, h, low] = [0.3, 0.9, 0.22]
  for (const turn of [0, Math.PI / 2]) {
    const foot = new Klocki()
    foot.box(0, 0, 0, 0.42, 0.022, 0.05, DARK)
    s.add(foot, 0, 0, 0, turn + Math.PI / 4)
  }
  s.cylinder(0, 0.01, 0, 0.055, 0.06, DARK, {r2: 0.035, sides: 8})
  const x0 = -w / 2 - 0.012
  s.tube(
    [
      [0, 0.05, 0],
      [x0, low - 0.02, 0],
      [x0, low + h * 0.75, 0],
      [x0 + 0.02, low + h + 0.02, 0],
      [x0 + 0.1, low + h + 0.075, 0],
      [w / 2, low + h + 0.05, 0]
    ],
    0.012,
    '#e9ecee',
    {sides: 5, r2: 0.006}
  )
  s.box(0, low, 0, w + 0.012, h + 0.012, 0.006, '#e8e3d4', {bottom: true})
  face(f, low + 0.006 + h / 2, 0.0045, w, {back: true})
}

const przyczepka: Model = f => {
  const {s} = f
  const [w, h, low] = [1.2, 0.6, 0.25]
  s.look({gloss: 0.35})
  s.box(0, 0.16, 0, 1.06, 0.045, 0.42, ZINC, {bottom: true})
  s.tube(
    [
      [0.5, 0.18, 0.12],
      [0.86, 0.17, 0],
      [0.5, 0.18, -0.12]
    ],
    0.016,
    ZINC,
    {sides: 4}
  )
  s.box(0.88, 0.15, 0, 0.07, 0.035, 0.04, DARK, {bottom: true})
  s.box(0.74, 0, 0, 0.022, 0.18, 0.022, STEEL)
  s.look()
  for (const z of [-0.235, 0.235]) {
    s.barrel(-0.12, 0.105, z, 0.105, 0.055, '#23262c', {along: 'z', sides: 12, cap: '#2f333b'})
    s.barrel(-0.12, 0.105, z, 0.05, 0.062, ZINC, {along: 'z', sides: 8})
    s.box(-0.12, 0.215, z, 0.27, 0.018, 0.075, DARK, {bottom: true})
  }
  for (const x of [-0.42, 0.42])
    for (const z of [-1, 1])
      s.tube(
        [
          [x, 0.2, z * 0.18],
          [x, low + 0.3, z * 0.02]
        ],
        0.012,
        STEEL,
        {sides: 4}
      )
  s.box(0, low, 0, w + 0.06, h + 0.06, 0.05, DARK, {bottom: true})
  for (const z of [-0.2, 0.2]) s.box(-0.54, 0.165, z, 0.012, 0.035, 0.06, '#d8402f')
  face(f, low + 0.03 + h / 2, 0.0265, w, {back: true})
}

/** Własne modele banerów z catalog/tablice.ts. Baner bez wpisu tutaj dostaje zwykłą ramę na dwóch słupach. */
export const MODELE_BANERY: Record<string, Model> = {
  'baner-plot': plot,
  'baner-stojak': stojak,
  'baner-tablica': tablica,
  'baner-billboard': billboard,
  'baner-flaga': flaga,
  'baner-sciana': sciana,
  'baner-ekran': ekran,
  'baner-balon': balon,
  'baner-slup': slup,
  'baner-most': most,
  'baner-gablota': gablota,
  'baner-zagiel': zagiel,
  'baner-przyczepka': przyczepka
}
