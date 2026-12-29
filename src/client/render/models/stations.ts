import {Euler, Matrix4, Quaternion, Vector3} from 'three'
import type {Layer} from '../../../shared/rail.ts'
import {hash, type Random, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {type Waski, waskiPrzystanek} from './przystanki-tram.ts'
import {beam, C, decal, flat, hip, roof, type Side, stick, turned} from './tools.ts'

// Tor biegnie wzdłuż X przez z = 0, peron leży po stronie +Z. Podróżni stoją na z = 0.44-0.74, więc tam nic nie rośnie.

/** Peron zaczyna się tuż za skrajnią wagonu; bliżej toru nie wolno niczego postawić */
const EDGE = 0.36
const TOP = 0.17
const LENGTH = [0.96, 1.5, 2.1, 2.6, 2.96] as const

/** Tablica z nazwą; napis dokłada `nameBoards`, bo nazwę zna dopiero gra */
interface Board {
  x: number
  y: number
  z: number
  w: number
  h: number
  turn?: number
  /** Krzywo przybita */
  tilt?: number
}
/** Tarcza zegara, na której gra rysuje wskazówki */
export interface Dial {
  x: number
  y: number
  z: number
  r: number
  side: Side
}
/** Lampa w układzie modelu */
export interface Spot {
  x: number
  z: number
  r: number
  color: string
  power: number
}
interface Station {
  shape: Shape
  boards: Board[]
  dials: Dial[]
  lamps: Spot[]
}
export interface Work {
  s: Shape
  v: number
  random: Random
  boards: Board[]
  dials: Dial[]
  lamps: Spot[]
}
interface Style {
  wall: string
  trim: string
  roof: string
  door: string
}
const STYLES: readonly Style[] = [
  {wall: '#b7644c', trim: '#f0e5cc', roof: '#56636f', door: '#3f6b58'},
  {wall: '#ecc983', trim: '#fdf7e8', roof: '#a4493a', door: '#7a4a34'},
  {wall: '#a9cdb8', trim: '#fdf8ea', roof: '#8b3f3a', door: '#3d5a78'},
  {wall: '#e6d3b4', trim: '#fffaf0', roof: '#4a7d70', door: '#8a3f38'}
]

const cached = (make: () => Shape): (() => Shape) => {
  let s: Shape | null = null
  return () => (s ??= make())
}

// --- Ściany ---

const RIGHT: readonly Vec[] = [
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 0, 1]
]
const OUT: readonly Vec[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0]
]
const onWall =
  (side: Side, x: number, y: number, z: number, lift: number) =>
  (a: number, b: number): Vec => [x + RIGHT[side]![0] * a + OUT[side]![0] * lift, y + b, z + RIGHT[side]![2] * a + OUT[side]![2] * lift]

/** Okno albo brama z łukiem; y to dolna krawędź */
function arched(
  s: Shape,
  side: Side,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: string,
  glow: number,
  lift: number
): void {
  const at = onWall(side, x, y, z, lift)
  const r = w / 2
  const spring = h - r
  s.quad(at(-r, 0), at(r, 0), at(r, spring), at(-r, spring), color, glow)
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6) * Math.PI, ((i + 1) / 6) * Math.PI]
    s.tri(at(0, spring), at(Math.cos(a) * r, spring + Math.sin(a) * r), at(Math.cos(b) * r, spring + Math.sin(b) * r), color, glow)
  }
}

/** Okno z ramą, szprosami i parapetem; y to dolna krawędź */
function pane(
  s: Shape,
  side: Side,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: string,
  o: {arch?: boolean; glass?: string; bars?: number; sill?: boolean} = {}
): void {
  const e = Math.min(0.022, w * 0.16)
  const glass = o.glass ?? '#6fa3bd'
  if (o.arch) {
    arched(s, side, x, y - e, z, w + e * 2, h + e * 2, frame, 0, 0.004)
    s.as({gloss: 0.7}, q => arched(q, side, x, y, z, w, h, glass, 1, 0.009))
  } else {
    decal(s, side, x, y + h / 2, z, w + e * 2, h + e * 2, frame, 0, 0.004)
    s.as({gloss: 0.7}, q => decal(q, side, x, y + h / 2, z, w, h, glass, 1, 0.009))
  }
  const bars = o.bars ?? 1
  const at = onWall(side, x, y, z, 0)
  for (let i = 1; i <= bars; i++) {
    const [bx, , bz] = at(-w / 2 + (w * i) / (bars + 1), 0)
    decal(s, side, bx, y + h / 2, bz, 0.009, h, frame, 0, 0.014)
  }
  decal(s, side, x, y + (o.arch ? h - w / 2 : h * 0.62), z, w, 0.009, frame, 0, 0.014)
  if (o.sill !== false) {
    const [px, py, pz] = onWall(side, x, y, z, 0.014)(0, -e - 0.016)
    const flatSide = side === 0 || side === 2
    s.box(px, py, pz, flatSide ? w + 0.07 : 0.032, 0.016, flatSide ? 0.032 : w + 0.07, shade(frame, 0.95), {bottom: true})
  }
}

function door(s: Shape, side: Side, x: number, y: number, z: number, w: number, h: number, st: Style, arch = true): void {
  if (arch) {
    arched(s, side, x, y, z, w + 0.05, h + 0.03, st.trim, 0, 0.004)
    arched(s, side, x, y, z, w, h, '#ffdf9c', 1, 0.008)
  } else decal(s, side, x, y + h / 2, z, w + 0.05, h + 0.03, st.trim, 0, 0.004)
  const tall = arch ? h - w / 2 : h
  const at = onWall(side, x, y, z, 0)
  for (const k of [-1, 1]) {
    const [dx, , dz] = at((k * w) / 4, 0)
    decal(s, side, dx, y + tall / 2, dz, w / 2 - 0.008, tall - 0.008, st.door, 0, 0.012)
    decal(s, side, dx, y + tall * 0.68, dz, w / 4, tall * 0.4, '#8fbccc', 1, 0.016)
    decal(s, side, dx, y + tall * 0.24, dz, w / 4, tall * 0.24, shade(st.door, 0.8), 0, 0.016)
  }
}

/** Bryła z cokołem, gzymsem i boniami w narożnikach */
function block(s: Shape, x: number, z: number, y: number, w: number, h: number, d: number, st: Style, quoins = true): void {
  s.box(x, y, z, w, h, d, st.wall)
  s.box(x, y, z, w + 0.026, 0.055, d + 0.026, shade(st.trim, 0.72))
  s.box(x, y + h - 0.035, z, w + 0.034, 0.035, d + 0.034, st.trim, {bottom: true})
  if (!quoins) return
  for (const kx of [-1, 1])
    for (const kz of [-1, 1])
      for (let i = 0; i < Math.floor((h - 0.1) / 0.075); i++) {
        const long = i % 2 ? 0.05 : 0.034
        s.box(
          x + kx * (w / 2 - long / 2 + 0.006),
          y + 0.06 + i * 0.075,
          z + kz * (d / 2 - (0.084 - long) / 2 + 0.006),
          long,
          0.066,
          0.084 - long,
          st.trim
        )
      }
}

/** Dachówka w pasy: spokojniejsza niż gładka płaszczyzna, tańsza niż prawdziwe dachówki */
function tiled(s: Shape, x: number, y: number, z: number, w: number, h: number, d: number, color: string, wall: string): void {
  roof(s, x, y, z, w, h, d, color, {along: 'x', wall})
  const rows = 4
  for (let i = 0; i < rows; i++)
    for (const k of [-1, 1]) {
      const t = i / rows
      const zz = z + k * (d / 2) * (1 - t)
      const yy = y + h * t
      const zn = z + k * (d / 2) * (1 - t - 0.13)
      const yn = y + h * (t + 0.13)
      const lift = 0.008
      const [l, r] = [x - w / 2, x + w / 2]
      if (k > 0) s.quad([l, yy + lift, zz], [r, yy + lift, zz], [r, yn + lift, zn], [l, yn + lift, zn], shade(color, i % 2 ? 1.16 : 0.86))
      else s.quad([r, yy + lift, zz], [l, yy + lift, zz], [l, yn + lift, zn], [r, yn + lift, zn], shade(color, i % 2 ? 1.16 : 0.86))
    }
  s.box(x, y + h - 0.012, z, w + 0.02, 0.03, 0.045, shade(color, 0.75), {bottom: true})
}

function chimney(s: Shape, x: number, y: number, z: number, h: number): void {
  s.box(x, y, z, 0.08, h, 0.08, '#9a4b38')
  s.box(x, y + h, z, 0.105, 0.025, 0.105, '#d3c8b7', {bottom: true})
  for (const k of [-0.022, 0.022]) s.cylinder(x + k, y + h + 0.025, z, 0.014, 0.04, '#c06d50', {sides: 5, top: '#2a2628'})
}

/** Tarcza zegara; wskazówki kręci gra */
function dial(w: Work, side: Side, x: number, y: number, z: number, r: number): void {
  const {s} = w
  const ring = (k: number, lift: number, color: string): void => {
    const at = onWall(side, x, y, z, lift)
    const p = (i: number): Vec => at(Math.cos((i / 12) * Math.PI * 2) * r * k, Math.sin((i / 12) * Math.PI * 2) * r * k)
    for (let i = 1; i < 11; i++) s.tri(p(0), p(i), p(i + 1), color)
  }
  ring(1.18, 0.005, '#3b3f49')
  s.as({neon: 0.34, season: 'czysty'}, () => ring(1, 0.009, '#fff6de'))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const at = onWall(side, x, y, z, 0.013)
    const long = i % 3 ? 0.88 : 0.76
    const [cx, cy] = [Math.sin(a), Math.cos(a)]
    const t = r * 0.035
    s.quad(
      at(cx * r * long - cy * t, cy * r * long + cx * t),
      at(cx * r * long + cy * t, cy * r * long - cx * t),
      at(cx * r * 0.97 + cy * t, cy * r * 0.97 - cx * t),
      at(cx * r * 0.97 - cy * t, cy * r * 0.97 + cx * t),
      '#2a2d36'
    )
  }
  w.dials.push({x: x + OUT[side]![0] * 0.018, y, z: z + OUT[side]![2] * 0.018, r, side})
}

// --- Peron ---

function apron(w: Work, long: number, back: number, tones: readonly string[], worn = false): void {
  const {s, random} = w
  s.look({season: 'odsniezany'})
  s.box(0, -0.28, (EDGE + 0.02 + back) / 2, long, 0.28 + TOP - 0.004, back - EDGE - 0.02, '#9d958a', {top: tones[0]!})
  // Ścianka od toru: prefabrykaty z ciemną szczeliną pod okapem
  const n = Math.round(long / 0.24)
  const step = long / n
  for (let i = 0; i < n; i++) {
    const x = -long / 2 + step * (i + 0.5)
    const sunk = worn && random() < 0.3 ? 0.014 : 0
    s.box(x, TOP - 0.05 - sunk, EDGE + 0.04, step - 0.01, 0.052, 0.08, ['#dbd4c7', '#cfc7b8', '#d5cdbf'][i % 3]!, {bottom: true})
    decal(s, 2, x, 0.045, EDGE + 0.02, step - 0.035, 0.1, i % 2 ? '#88807a' : '#928a80', 0, 0.002)
  }
  // Płyty chodnikowe
  const cols = Math.round(long / 0.15)
  const rows = Math.round((back - EDGE - 0.08) / 0.15)
  const [cw, ch] = [long / cols, (back - EDGE - 0.08) / rows]
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (worn && random() < 0.1) continue
      flat(
        s,
        -long / 2 + cw * (c + 0.5),
        TOP + 0.001,
        EDGE + 0.08 + ch * (r + 0.5),
        cw - 0.008,
        ch - 0.008,
        tones[1 + ((r + c + (random() < 0.15 ? 1 : 0)) % (tones.length - 1))]!
      )
    }
  // Żółta linia, za którą i tak wszyscy stoją, i pas z wypustkami
  if (worn)
    for (let i = 0; i < 6; i++)
      flat(s, -long / 2 + (long * (i + 0.5)) / 6, TOP + 0.006, EDGE + 0.1, long / 6 - 0.03 - random() * 0.05, 0.026, '#dcb93a')
  else {
    flat(s, 0, TOP + 0.006, EDGE + 0.1, long - 0.02, 0.03, '#f6c915')
    for (let i = 0; i < Math.round(long / 0.06); i++)
      flat(s, -long / 2 + 0.03 + i * 0.06, TOP + 0.005, EDGE + 0.145, 0.028, 0.028, '#efe9dc')
  }
  s.look()
}

// --- Drobiazgi na peronie, przodem do toru (-Z) ---

const seat = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  for (const x of [-0.12, 0.12]) {
    s.box(x, 0, 0, 0.018, 0.075, 0.085, '#39424e')
    stick(s, [x, 0.07, 0.04], [x, 0.17, 0.058], 0.007, '#39424e')
  }
  for (const [y, z] of [
    [0.075, -0.03],
    [0.075, 0.002],
    [0.075, 0.034]
  ] as const)
    s.box(0, y, z, 0.32, 0.013, 0.026, '#b07a42', {bottom: true})
  for (const y of [0.112, 0.146]) s.box(0, y, 0.055 + (y - 0.11) * 0.2, 0.32, 0.024, 0.011, '#c08a50', {bottom: true})
  return s.look()
})

export const bin = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.cylinder(0, 0, 0, 0.032, 0.1, '#2f7a5b', {r2: 0.042, sides: 7, top: '#23262e'})
  s.cylinder(0, 0.1, 0, 0.046, 0.012, '#225a43', {sides: 7, top: '#23262e'})
  s.cylinder(0, 0.112, 0, 0.034, 0.002, '#23262e', {sides: 7})
  stick(s, [0.01, 0.1, 0], [0.03, 0.15, 0.01], 0.008, '#efe9dc')
  s.box(-0.05, 0, 0.03, 0.03, 0.006, 0.02, '#efe9dc')
  return s.look()
})

/** Stara latarnia z kloszem jak kapelusz */
const oldLamp = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.cylinder(0, 0, 0, 0.035, 0.07, '#2c4a40', {r2: 0.02, sides: 6})
  s.cylinder(0, 0.07, 0, 0.014, 0.62, '#2c4a40', {sides: 5})
  for (const y of [0.2, 0.6]) s.cylinder(0, y, 0, 0.02, 0.02, '#c9a24a', {sides: 6})
  s.tube(
    [
      [0, 0.66, 0],
      [0, 0.76, 0],
      [0, 0.79, -0.05],
      [0, 0.76, -0.1]
    ],
    0.009,
    '#2c4a40',
    {sides: 4}
  )
  s.cylinder(0, 0.715, -0.1, 0.062, 0.045, '#2c4a40', {r2: 0.014, sides: 8})
  s.as({neon: 1, season: 'czysty'}, q => q.cylinder(0, 0.69, -0.1, 0.022, 0.03, '#ffe2a3', {r2: 0.04, sides: 7}))
  return s.look()
})

const newLamp = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, 0, 0, 0.05, 0.02, 0.05, '#6d7684')
  s.box(0, 0.02, 0, 0.022, 0.78, 0.022, '#8d97a5', {taper: 0.7})
  beam(s, [0, 0.79, 0.02], [0, 0.82, -0.17], 0.03, 0.016, '#8d97a5', {caps: true})
  s.as({neon: 1, season: 'czysty'}, q => q.box(0, 0.792, -0.11, 0.024, 0.008, 0.1, '#fff0cc', {bottom: true}))
  return s.look()
})

const SPLASH = ['#e8508a', '#f6c915', '#f7f5ee', '#8a5fc0', '#e0502c'] as const
function flowers(s: Shape, x: number, z: number, w: number, d: number, y: number, random: Random): void {
  const n = Math.max(3, Math.round(w * d * 420))
  for (let i = 0; i < n; i++) {
    const [px, pz] = [x + (random() - 0.5) * w, z + (random() - 0.5) * d]
    s.look({season: 'trawa', sway: 0.12}).ico(px, y, pz, 0.026, ['#5f8f42', '#74a04a'], {seed: i, squash: 1.1})
    s.look({season: 'czysty', sway: 0.12}).ico(px, y + 0.03, pz, 0.015, SPLASH[Math.floor(random() * 5)]!, {seed: i + 3, squash: 0.8})
  }
  s.look()
}

const planter = cached(() => {
  const s = new Shape()
  s.look({season: 'odsniezany'}).box(0, 0, 0, 0.24, 0.075, 0.1, '#a87444', {taper: 1.08, top: '#5a4030'})
  for (const y of [0.018, 0.05]) s.box(0, y, 0, 0.25, 0.008, 0.108, '#8a5c34', {bottom: true})
  s.look()
  flowers(s, 0, 0, 0.19, 0.06, 0.09, sequence(4))
  return s
})

/** Opona po traktorze, czyli kwietnik */
const tyre = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.lathe(
    0,
    0,
    0,
    [
      [0.085, 0],
      [0.1, 0.025],
      [0.09, 0.055],
      [0.055, 0.05]
    ],
    ['#f0ede4', '#2f3138', '#3b3d45'],
    9
  )
  s.cylinder(0, 0.03, 0, 0.058, 0.015, '#5a4030', {sides: 8}).look()
  flowers(s, 0, 0, 0.09, 0.09, 0.06, sequence(9))
  return s
})

const pigeon = cached(() => {
  const s = new Shape().look({season: 'czysty'})
  s.ico(0, 0.03, 0, 0.026, ['#8d97a8', '#a3adbd'], {squash: 0.8, seed: 1})
  s.ico(-0.022, 0.056, 0, 0.013, '#5f7f8a', {seed: 2})
  s.tri([-0.034, 0.058, 0.004], [-0.034, 0.058, -0.004], [-0.048, 0.053, 0], '#e8a13a')
  s.tri([0.018, 0.036, 0.012], [0.018, 0.036, -0.012], [0.056, 0.03, 0], '#6d7788').tri(
    [0.018, 0.036, -0.012],
    [0.018, 0.036, 0.012],
    [0.056, 0.03, 0],
    '#6d7788'
  )
  for (const z of [-0.008, 0.008]) stick(s, [0, 0, z], [0, 0.014, z], 0.003, '#d8604a')
  return s.look()
})

const speaker = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, 0, 0.02, 0.03, 0.03, 0.04, '#6d7684', {bottom: true})
  s.add(
    turned(
      new Shape().look({season: 'odsniezany'}).cylinder(0, 0, 0, 0.014, 0.075, '#b9c2cc', {r2: 0.05, sides: 8, top: '#3b404a'}),
      -Math.PI / 2 - 0.25
    ),
    0,
    0.02,
    0
  )
  return s.look()
})

function machine(front: string, label: string, ink: string): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  s.bevel(0, 0, 0, 0.17, 0.33, 0.12, front, {r: 0.014})
  s.as({neon: 0.5, season: 'czysty'}, q => decal(q, 2, 0, 0.18, -0.06, 0.13, 0.17, '#fff3d0', 0, 0.003))
  write(s, 2, 0, 0.295, -0.06, label, 0.03, ink, {lift: 0.005, fit: 0.14, bold: 1.3})
  return s
}
/** Automat, który przyjmuje tylko odliczoną kwotę i oddaje tylko złość */
const vending = cached(() => {
  const s = machine('#d8433a', 'SIORB', '#fff6de')
  s.look({season: 'czysty'})
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      s.cylinder(-0.045 + c * 0.03, 0.105 + r * 0.055, -0.066, 0.01, 0.034, ['#3f86c4', '#e0a92e', '#4fa26a', '#8a5fc0'][(r + c) % 4]!, {
        sides: 5
      })
  decal(s, 2, 0, 0.055, -0.06, 0.1, 0.035, '#23262e', 0, 0.004)
  return s.look()
})
const tickets = cached(() => {
  const s = machine('#2f6f8f', 'BILETY', '#fff6de')
  s.look({season: 'czysty'})
  decal(s, 2, 0, 0.21, -0.06, 0.1, 0.075, '#2b4a5c', 0, 0.006)
  for (let i = 0; i < 3; i++) decal(s, 2, 0, 0.23 - i * 0.02, -0.06, 0.07 - i * 0.015, 0.008, '#9fe0c0', 0, 0.009)
  decal(s, 2, 0.03, 0.13, -0.06, 0.03, 0.02, '#e0a92e', 0, 0.006)
  decal(s, 2, -0.025, 0.13, -0.06, 0.04, 0.008, '#23262e', 0, 0.006)
  // Kartka mówi wszystko
  decal(s, 2, 0.01, 0.165, -0.062, 0.075, 0.035, '#fbf8ee', 0, 0.008)
  write(s, 2, 0.01, 0.165, -0.062, 'AWARIA', 0.018, '#c4302a', {lift: 0.011, fit: 0.065})
  return s.look()
})

/** Rozkład jazdy w gablocie */
const timetable = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  for (const x of [-0.09, 0.09]) s.box(x, 0, 0, 0.014, 0.36, 0.014, '#39424e')
  s.box(0, 0.13, 0, 0.2, 0.2, 0.02, '#39424e', {bottom: true})
  s.as({neon: 0.22, season: 'czysty'}, q => decal(q, 2, 0, 0.23, -0.01, 0.17, 0.165, '#fbf3d4', 0, 0.003))
  for (let i = 0; i < 7; i++)
    decal(s, 2, -0.03, 0.285 - i * 0.018, -0.01, 0.075 + (i % 3) * 0.01, 0.006, i % 3 ? '#5a5f6b' : '#c4302a', 0, 0.006)
  decal(s, 2, 0.055, 0.2, -0.01, 0.045, 0.06, '#f2d7c4', 0, 0.006)
  s.box(0, 0.33, 0, 0.23, 0.018, 0.05, '#2f7a5b', {bottom: true})
  return s.look()
})

const luggage = cached(() => {
  const s = new Shape().look({season: 'czysty'})
  s.bevel(0, 0, 0, 0.11, 0.085, 0.05, '#a3563c', {r: 0.012})
  for (const x of [-0.03, 0.03]) s.box(x, 0, 0, 0.012, 0.088, 0.053, '#6f3a2a')
  s.bevel(0.02, 0.085, 0, 0.075, 0.05, 0.045, '#3f7f78', {r: 0.01})
  s.box(0.02, 0.135, 0, 0.03, 0.01, 0.008, '#26262e', {bottom: true})
  s.bevel(-0.085, 0, 0.012, 0.045, 0.06, 0.04, '#d9a62e', {r: 0.01})
  return s.look()
})

/** Budka z zapiekankami: jedyny powód, żeby tu wysiadać. Okienko w stronę -Z. */
const snack = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.bevel(0, 0, 0, 0.44, 0.38, 0.3, '#f2d9a6', {r: 0.018})
  s.box(0, 0, 0, 0.45, 0.07, 0.31, '#c4513a')
  for (const side of [2, 0] as const) {
    const z = side ? -0.15 : 0.15
    s.as({neon: 0.45, season: 'czysty'}, q => decal(q, side, -0.03, 0.225, z, 0.28, 0.15, '#ffdf9c', 0, 0.004))
    s.box(-0.03, 0.135, z * 1.12, 0.32, 0.016, 0.05, '#b98a55', {bottom: true})
    // Markiza w pasy
    for (let i = 0; i < 8; i++) {
      const [a, b] = [-0.235 + i * 0.05875, -0.235 + (i + 1) * 0.05875]
      const k = side ? -1 : 1
      const c = i % 2 ? '#f7f5ee' : '#d8322a'
      const [p, q, r, t]: Vec[] = [
        [a, 0.345, k * 0.15],
        [b, 0.345, k * 0.15],
        [b, 0.3, k * 0.255],
        [a, 0.3, k * 0.255]
      ]
      if (k > 0) s.quad(t!, r!, q!, p!, c).quad(p!, q!, r!, t!, shade(c, 0.7))
      else s.quad(p!, q!, r!, t!, c).quad(t!, r!, q!, p!, shade(c, 0.7))
    }
  }
  // Sprzedaje kret, bo dobrze zna się na podziemiu gastronomicznym
  s.look({season: 'czysty'})
  s.ico(-0.05, 0.215, -0.09, 0.045, ['#5b5560', '#6a636f'], {seed: 2, squash: 1.1})
  s.ico(-0.05, 0.205, -0.135, 0.014, '#ef8f9f', {seed: 1})
  s.cylinder(-0.05, 0.25, -0.09, 0.036, 0.034, '#fbf8ee', {r2: 0.045, sides: 7})
  decal(s, 2, 0.155, 0.2, -0.15, 0.08, 0.17, '#33413a', 0, 0.004)
  for (let i = 0; i < 4; i++) decal(s, 2, 0.155, 0.255 - i * 0.03, -0.15, 0.055 - (i % 2) * 0.012, 0.009, '#f3efe2', 0, 0.007)
  s.box(0, 0.38, 0, 0.47, 0.025, 0.33, '#d9cdb5', {bottom: true})
  // Zapiekanka na dachu w skali jeden do wielu
  s.add(
    turned(new Shape().look({season: 'czysty'}).bevel(0, 0, 0, 0.42, 0.06, 0.12, '#d99a4e', {r: 0.028, bottom: true}), 0, 0, 0.12),
    0,
    0.42,
    0
  )
  s.add(turned(new Shape().look({season: 'czysty'}).bevel(0, 0.05, 0, 0.38, 0.025, 0.1, '#f6cf5e', {r: 0.012}), 0, 0, 0.12), 0, 0.42, 0)
  for (let i = 0; i < 6; i++)
    s.ico(-0.14 + i * 0.056, 0.487 + i * 0.0068, (i % 2 ? 1 : -1) * 0.02, 0.018, i % 3 ? '#8a5f3c' : '#5f9a4a', {seed: i, squash: 0.5})
  s.tube(
    [
      [-0.17, 0.485, -0.02],
      [-0.1, 0.5, 0.03],
      [-0.02, 0.51, -0.03],
      [0.06, 0.52, 0.03],
      [0.15, 0.53, -0.02]
    ],
    0.011,
    '#d8322a',
    {sides: 4}
  )
  s.look({neon: 0.85, season: 'czysty'})
  write(s, 2, 0, 0.368, -0.262, 'ZAPIEKANKI', 0.045, '#ffb13d', {fit: 0.4, bold: 1.3})
  write(s, 0, 0, 0.368, 0.262, 'ZAPIEKANKI', 0.045, '#ffb13d', {fit: 0.4, bold: 1.3})
  return s.look()
})

const flagShape = (s: Shape, x: number, y: number, z: number, h: number): void => {
  stick(s, [x, y, z], [x, y + h, z], 0.008, '#d9dee5')
  s.ico(x, y + h + 0.01, z, 0.014, C.gold, {seed: 1})
  const at = (a: number, b: number): Vec => [x + 0.01 + a * 0.17, y + h - 0.02 - b * 0.11, z + Math.sin(a * 5) * 0.018]
  s.look({season: 'czysty', sway: 0.25})
  for (let i = 0; i < 3; i++)
    for (const [b, c] of [
      [0, '#f7f5ee'],
      [0.5, '#d8322a']
    ] as const) {
      const q = [at(i / 3, b + 0.5), at((i + 1) / 3, b + 0.5), at((i + 1) / 3, b), at(i / 3, b)] as const
      s.quad(q[0], q[1], q[2], q[3], c).quad(q[3], q[2], q[1], q[0], shade(c, 0.88))
    }
  s.look()
}

/** Zadaszenie peronu na żeliwnych słupach: szkło między żebrami i falbanka pod okapem */
function canopy(
  w: Work,
  x0: number,
  x1: number,
  y: number,
  color: string,
  o: {front?: number; back?: number; modern?: boolean} = {}
): void {
  const {s} = w
  const front = o.front ?? 0.4
  const back = o.back ?? 0.9
  const mid = 0.79
  const long = x1 - x0
  const n = Math.max(2, Math.round(long / 0.2))
  const rise = o.modern ? 0.1 : 0.07
  s.look({season: o.modern ? 'zwykly' : 'odsniezany'})
  const at = (x: number, t: number, up: number): Vec => {
    const z = front + (back - front) * t
    return [x, y + up + (o.modern ? rise * (1 - t) ** 2 : z < mid ? (rise * (mid - z)) / (mid - front) : 0.02), z]
  }
  const fold = o.modern ? 0.5 : (mid - front) / (back - front)
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + (long * i) / n, x0 + (long * (i + 1)) / n]
    const glass = !o.modern && i % 2 === 0
    for (const [t0, t1] of [
      [0, fold],
      [fold, 1]
    ] as const) {
      const c = glass && t0 === 0 ? '#a9d3e0' : i % 2 ? color : shade(color, 1.08)
      s.as({gloss: glass && t0 === 0 ? 0.9 : 0}, q => {
        q.quad(at(a, t1, 0), at(b, t1, 0), at(b, t0, 0), at(a, t0, 0), c)
        q.quad(at(a, t0, -0.018), at(b, t0, -0.018), at(b, t1, -0.018), at(a, t1, -0.018), shade(c, 0.72))
      })
    }
    // Falbanka
    if (!o.modern)
      for (let k = 0; k < 2; k++) {
        const [p, q] = [a + ((b - a) * k) / 2, a + ((b - a) * (k + 1)) / 2]
        const m = (p + q) / 2
        s.tri([q, y + rise, front], [p, y + rise, front], [m, y + rise - 0.045, front], '#f7f2e4').tri(
          [p, y + rise, front],
          [q, y + rise, front],
          [m, y + rise - 0.045, front],
          '#ddd6c6'
        )
      }
  }
  s.box((x0 + x1) / 2, y + rise - 0.012, front, long + 0.01, 0.028, 0.02, o.modern ? '#f3efe4' : '#f7f2e4', {bottom: true})
  for (const x of [x0, x1]) beam(s, at(x, 0, -0.006), at(x, fold, -0.006), 0.018, 0.026, '#39424e')
  const posts = Math.max(2, Math.round(long / 0.62))
  for (let i = 0; i < posts; i++) {
    const x = x0 + (long * (i + 0.5)) / posts
    const c = o.modern ? '#8d97a5' : '#2c4a40'
    if (o.modern) beam(s, [x, TOP, mid + 0.02], [x, y + 0.02, mid - 0.03], 0.035, 0.035, c)
    else {
      s.cylinder(x, TOP, mid, 0.036, 0.07, c, {r2: 0.022, sides: 6})
      s.cylinder(x, TOP + 0.07, mid, 0.015, y - TOP - 0.08, c, {sides: 6})
      s.cylinder(x, y - 0.14, mid, 0.024, 0.025, '#c9a24a', {sides: 6})
      // Wsporniki wygięte jak wąs zawiadowcy
      s.tube(
        [
          [x, y - 0.13, mid],
          [x, y - 0.05, mid - 0.06],
          [x, y + 0.02, mid - 0.17]
        ],
        0.008,
        c,
        {sides: 4}
      )
      stick(s, [x, y - 0.13, mid], [x, y, mid + 0.09], 0.008, c)
    }
    s.as({neon: 0.9, season: 'czysty'}, q =>
      q.box(x + long / posts / 2 - (i === posts - 1 ? long / posts : 0), y + 0.004, 0.6, 0.09, 0.016, 0.022, '#fff0cc', {bottom: true})
    )
    w.lamps.push({x, z: 0.6, r: 1.5, color: '#ffd594', power: 0.7})
  }
  s.look()
}

/** Dodaje rzecz stojącą na peronie */
const set = (w: Work, thing: Shape, x: number, z: number, turn = 0): void => void w.s.add(thing, x, TOP, z, turn)
const birds = (w: Work, count: number, long: number): void => {
  for (let i = 0; i < count; i++)
    w.s.add(pigeon(), (w.random() - 0.5) * long * 0.9, TOP, 0.4 + w.random() * 0.02 + (i % 2) * 0.46, w.random() * 6)
}
const lampAt = (w: Work, thing: Shape, x: number, z = 0.82): void => {
  set(w, thing, x, z)
  w.lamps.push({x, z: z - 0.12, r: 1.7, color: '#ffce86', power: 0.95})
}
/** Tablica z nazwą na dwóch słupkach */
const posted = (w: Work, x: number, y: number, z: number, width: number, h = 0.13, tilt = 0): void => {
  for (const k of [-1, 1])
    stick(w.s, [x + k * width * 0.38, TOP, z], [x + k * width * 0.38, y + h * 0.4 + k * tilt * width * 0.38, z], 0.011, '#39424e')
  w.boards.push({x, y, z, w: width, h, tilt})
}

// --- Kolej ---

const WORN = ['#8f877c', '#b5ac9e', '#a9a092', '#bdb4a6']
const STONE = ['#a59c8e', '#cbc2b2', '#c1b7a6']
const GRANITE = ['#9c948a', '#d3cabb', '#b9aea0', '#c8beae']

/** Przystanek na żądanie, przy czym nikt nie wie czyje */
function halt(w: Work): void {
  const {s, v, random} = w
  apron(w, LENGTH[0], 1.18, WORN, true)
  const paint = ['#5f8f7a', '#c98a4a', '#6d86a8', '#b0584a'][v % 4]!
  const [x, z] = [-0.14, 0.95]
  // Wiata z desek: jedna już odpadła, druga się zastanawia
  for (let i = 0; i < 8; i++) {
    if (i === 5) continue
    const px = x - 0.24 + i * 0.0686
    s.box(px, TOP + (i === 6 ? -0.02 : 0), z + 0.13, 0.062, 0.4 - (i === 2 ? 0.05 : 0), 0.016, shade(paint, 0.9 + (i % 3) * 0.09))
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) s.box(x + k * 0.27, TOP, z - 0.02 + i * 0.062, 0.014, 0.36, 0.056, shade(paint, 0.84 + i * 0.07))
    s.box(x + k * 0.27, TOP, z - 0.1, 0.03, 0.5, 0.03, '#7a5638')
    s.box(x + k * 0.27, TOP, z + 0.13, 0.03, 0.41, 0.03, '#7a5638')
  }
  // Blacha falista, trochę krzywo
  s.look({season: 'zwykly'})
  for (let i = 0; i < 12; i++) {
    const [a, b] = [x - 0.33 + i * 0.055, x - 0.33 + (i + 1) * 0.055]
    const up = (px: number): number => TOP + 0.5 + (px - x) * 0.07
    const c = i % 2 ? '#a4553f' : i % 5 === 0 ? '#8d8f94' : '#8f4633'
    const lift = i % 2 ? 0.012 : 0
    s.quad(
      [a, up(a) - 0.09 + lift, z + 0.2],
      [b, up(b) - 0.09 + lift, z + 0.2],
      [b, up(b) + 0.02 + lift, z - 0.19],
      [a, up(a) + 0.02 + lift, z - 0.19],
      c
    )
    s.quad(
      [a, up(a) + 0.008, z - 0.19],
      [b, up(b) + 0.008, z - 0.19],
      [b, up(b) - 0.102, z + 0.2],
      [a, up(a) - 0.102, z + 0.2],
      shade(c, 0.6)
    )
  }
  s.look({season: 'odsniezany'})
  // Cegła pilnuje dachu, żeby nie odleciał
  s.box(x + 0.12, TOP + 0.5, z + 0.02, 0.07, 0.04, 0.045, '#b5533a')
  s.box(x, TOP + 0.09, z + 0.07, 0.44, 0.02, 0.09, '#b98a55', {bottom: true})
  for (const k of [-0.16, 0.16]) s.box(x + k, TOP, z + 0.07, 0.03, 0.09, 0.06, '#8a5c34')
  write(s, 2, x + 0.05, TOP + 0.29, z + 0.122, ['KASIA', 'WCZORAJ', 'NUDY', 'ECH'][v % 4]!, 0.05, '#f3efe2', {fit: 0.26})
  decal(s, 2, x - 0.15, TOP + 0.28, z + 0.122, 0.1, 0.13, '#f2dfa0', 0, 0.006)
  for (let i = 0; i < 4; i++) decal(s, 2, x - 0.15, TOP + 0.32 - i * 0.025, z + 0.122, 0.07 - (i % 2) * 0.02, 0.008, '#8a5638', 0, 0.01)
  s.look()
  posted(w, 0.3, TOP + 0.42, 0.86, 0.3, 0.12, 0.13)
  set(w, tyre(), 0.36, 1.02)
  set(w, bin(), 0.2, 0.98)
  lampAt(w, oldLamp(), 0.43, 0.92)
  birds(w, 2, 0.8)
  for (let i = 0; i < 5; i++) {
    const [px, pz] = [(random() - 0.5) * 0.9, 0.84 + random() * 0.3]
    s.look({season: 'trawa', sway: 0.2})
    for (const k of [-1, 0, 1])
      s.tri([px + k * 0.012 - 0.008, TOP, pz], [px + k * 0.012 + 0.008, TOP, pz], [px + k * 0.03, TOP + 0.07, pz - 0.01], '#7d9a48').tri(
        [px + k * 0.012 + 0.008, TOP, pz],
        [px + k * 0.012 - 0.008, TOP, pz],
        [px + k * 0.03, TOP + 0.07, pz - 0.01],
        '#6b8a3f'
      )
    s.look()
  }
}

/** Mały przystanek: wiata z cegły, biletomat i ambicje */
function stop(w: Work): void {
  const {s, v} = w
  const st = STYLES[v % 4]!
  apron(w, LENGTH[1], 1.3, STONE)
  const [x, z] = [-0.26, 1.02]
  s.box(x, TOP, z + 0.18, 0.78, 0.5, 0.05, st.wall)
  s.box(x, TOP, z + 0.18, 0.8, 0.06, 0.07, shade(st.trim, 0.72))
  for (const k of [-1, 1]) {
    s.box(x + k * 0.38, TOP, z + 0.06, 0.05, 0.5, 0.24, st.wall)
    s.box(x + k * 0.38, TOP, z - 0.2, 0.045, 0.56, 0.045, st.trim)
    beam(s, [x + k * 0.38, TOP + 0.42, z - 0.2], [x + k * 0.26, TOP + 0.55, z - 0.2], 0.022, 0.022, st.trim)
    pane(s, k > 0 ? 1 : 3, x + k * 0.405, TOP + 0.17, z + 0.06, 0.12, 0.2, st.trim, {arch: true, sill: false})
  }
  for (const px of [-0.2, 0, 0.2]) pane(s, 0, x + px, TOP + 0.17, z + 0.205, 0.12, 0.2, st.trim, {arch: true})
  tiled(s, x, TOP + 0.54, z, 0.96, 0.24, 0.56, st.roof, st.trim)
  // Szczyt z zegarem od strony peronu
  s.box(x, TOP + 0.52, z - 0.17, 0.26, 0.17, 0.2, st.wall)
  roof(s, x, TOP + 0.69, z - 0.17, 0.32, 0.1, 0.26, st.roof, {along: 'z', wall: st.wall})
  dial(w, 2, x, TOP + 0.62, z - 0.27, 0.062)
  s.add(seat(), x - 0.17, TOP, z + 0.08).add(seat(), x + 0.17, TOP, z + 0.08)
  w.lamps.push({x, z: z - 0.1, r: 1.5, color: '#ffce86', power: 0.8})
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, TOP + 0.52, z, 0.2, 0.014, 0.04, '#fff0cc', {bottom: true}))
  s.look()
  posted(w, 0.42, TOP + 0.47, 0.84, 0.42, 0.13)
  set(w, tickets(), 0.27, 1.05)
  set(w, timetable(), 0.5, 1.08)
  set(w, planter(), 0.55, 1.22)
  set(w, bin(), 0.14, 0.86)
  lampAt(w, oldLamp(), 0.68)
  lampAt(w, oldLamp(), -0.7)
  s.add(speaker(), 0.68, TOP + 0.56, 0.8)
  birds(w, 3, 1.4)
}

/** Stacyjka jak z pocztówki: ceglany domek, kasa i peron pod dachem */
function country(w: Work): void {
  const {s, v} = w
  const st = STYLES[v % 4]!
  apron(w, LENGTH[2], 1.46, STONE)
  const [x, z] = [-0.42, 1.14]
  block(s, x, z, TOP, 1.12, 0.6, 0.52, st)
  tiled(s, x, TOP + 0.6, z, 1.26, 0.38, 0.68, st.roof, st.wall)
  // Ryzalit z zegarem po obu stronach
  s.box(x, TOP, z, 0.36, 0.86, 0.58, st.wall)
  roof(s, x, TOP + 0.86, z, 0.46, 0.25, 0.68, shade(st.roof, 1.08), {along: 'z', wall: st.wall})
  for (const side of [0, 2] as const) {
    const zz = side ? z - 0.29 : z + 0.29
    const wall = side ? z - 0.26 : z + 0.26
    dial(w, side, x, TOP + 0.735, zz, 0.088)
    door(s, side, x, TOP, zz, 0.17, 0.36, st)
    decal(s, side, x, TOP + 0.53, zz, 0.3, 0.075, st.trim, 0, 0.004)
    write(s, side, x, TOP + 0.53, zz, side ? 'WYJŚCIE' : 'WEJŚCIE', 0.045, '#4b3a30', {lift: 0.008, fit: 0.26})
    for (const px of [-0.44, -0.29, 0.29, 0.44]) {
      pane(s, side, x + px, TOP + 0.18, wall, 0.095, 0.25, st.trim, {arch: true})
      // Skrzynka z pelargoniami
      const k = side ? -1 : 1
      s.box(x + px, TOP + 0.115, wall + k * 0.035, 0.12, 0.035, 0.045, '#8a5c34', {bottom: true})
      for (const dx of [-0.035, 0, 0.035])
        s.look({season: 'czysty'})
          .ico(x + px + dx, TOP + 0.163, wall + k * 0.035, 0.02, dx ? '#e8508a' : '#d8322a', {seed: 1})
          .look()
    }
    for (const k of [-1, 1]) {
      // Koronka z desek pod szczytem
      beam(
        s,
        [x + k * 0.23, TOP + 0.855, side ? z - 0.345 : z + 0.345],
        [x, TOP + 1.11, side ? z - 0.345 : z + 0.345],
        0.022,
        0.035,
        st.trim,
        {caps: true}
      )
    }
  }
  for (const side of [1, 3] as const) {
    pane(s, side, side === 1 ? x + 0.56 : x - 0.56, TOP + 0.2, z, 0.11, 0.24, st.trim, {arch: true})
    pane(s, side, side === 1 ? x + 0.56 : x - 0.56, TOP + 0.66, z, 0.09, 0.12, st.trim, {sill: false})
  }
  chimney(s, x + 0.36, TOP + 0.78, z + 0.05, 0.28)
  chimney(s, x - 0.4, TOP + 0.76, z - 0.06, 0.26)
  canopy(w, 0.22, 1.02, 0.98, st.roof)
  w.boards.push({x: 0.62, y: 0.9, z: 0.6, w: 0.44, h: 0.12})
  for (const k of [-0.16, 0.16]) stick(s, [0.62 + k, 0.95, 0.6], [0.62 + k, 1.03, 0.6], 0.006, '#39424e')
  posted(w, -0.78, TOP + 0.5, 0.8, 0.4)
  set(w, seat(), 0.44, 0.84)
  set(w, seat(), 0.82, 0.84)
  set(w, tickets(), 0.26, 1.04)
  set(w, vending(), 0.46, 1.06)
  set(w, timetable(), 0.72, 1.1)
  set(w, bin(), 0.6, 0.86)
  set(w, planter(), 0.9, 1.12)
  set(w, planter(), 0.42, 1.36)
  set(w, planter(), 0.76, 1.36)
  set(w, luggage(), 0.98, 0.85)
  lampAt(w, oldLamp(), -0.18, 0.82)
  lampAt(w, oldLamp(), -0.98, 0.86)
  s.add(speaker(), -0.18, TOP + 0.56, 0.8)
  birds(w, 4, 2)
  w.lamps.push({x, z: 1.6, r: 1.6, color: '#ffce86', power: 0.8})
}

/** Dworzec miejski: dwa piętra, skrzydła, szklany dach i bar */
function town(w: Work): void {
  const {s, v} = w
  const st = STYLES[(v + 1) % 4]!
  apron(w, LENGTH[3], 1.48, GRANITE)
  const [x, z] = [-0.3, 1.155]
  // Skrzydła z balustradą na dachu
  for (const k of [-1, 1]) {
    const cx = x + k * 0.67
    block(s, cx, z, TOP, 0.52, 0.56, 0.5, st)
    s.box(cx, TOP + 0.56, z, 0.54, 0.02, 0.52, '#8a857c')
    for (const zz of [z - 0.245, z + 0.245]) {
      s.box(cx, TOP + 0.655, zz, 0.54, 0.02, 0.03, st.trim, {bottom: true})
      for (let i = 0; i < 7; i++) s.box(cx - 0.24 + i * 0.08, TOP + 0.56, zz, 0.022, 0.1, 0.022, st.trim)
    }
    for (const side of [0, 2] as const)
      for (const px of [-0.15, 0, 0.15]) pane(s, side, cx + px, TOP + 0.15, side ? z - 0.25 : z + 0.25, 0.095, 0.3, st.trim, {arch: true})
    pane(s, k > 0 ? 1 : 3, cx + k * 0.26, TOP + 0.15, z, 0.12, 0.3, st.trim, {arch: true})
    s.ico(cx + k * 0.24, TOP + 0.74, z + 0.22, 0.05, ['#6d8f3f', '#7c9e48'], {seed: 3, jag: 0.2})
  }
  // Część środkowa
  block(s, x, z, TOP, 0.84, 1, 0.58, st)
  s.box(x, TOP + 0.5, z, 0.87, 0.03, 0.61, st.trim, {bottom: true})
  hip(s, x, TOP + 1, z, 0.94, 0.26, 0.68, st.roof, 0.5, 0.03)
  for (const side of [0, 2] as const) {
    const zz = side ? z - 0.29 : z + 0.29
    const k = side ? -1 : 1
    for (const px of [-0.27, 0, 0.27]) door(s, side, x + px, TOP, zz, 0.17, 0.42, st)
    for (const px of [-0.3, -0.15, 0.15, 0.3]) pane(s, side, x + px, TOP + 0.62, zz, 0.085, 0.24, st.trim, {arch: true})
    // Naczółek z zegarem
    s.box(x, TOP + 0.56, zz, 0.2, 0.62, 0.05, st.wall)
    s.box(x, TOP + 1.18, zz, 0.25, 0.025, 0.066, st.trim, {bottom: true})
    roof(s, x, TOP + 1.205, zz, 0.25, 0.1, 0.066, st.trim, {along: 'z', wall: st.trim})
    dial(w, side, x, TOP + 1.03, zz + k * 0.025, 0.085)
    pane(s, side, x, TOP + 0.62, zz + k * 0.025, 0.1, 0.25, st.trim, {arch: true})
  }
  for (const k of [-1, 1]) {
    chimney(s, x + k * 0.3, TOP + 1.12, z, 0.24)
    flagShape(s, x + k * 0.42, TOP + 1.03, z + 0.29, 0.34)
  }
  // Szyld świeci w stronę miasta
  s.look({neon: 0.75, season: 'czysty'})
  write(s, 0, x, TOP + 0.49, z + 0.325, 'DWORZEC', 0.09, '#ffcf6a', {fit: 0.74, bold: 1.3})
  s.look()
  s.box(x, TOP + 0.43, z + 0.31, 0.8, 0.012, 0.04, '#39424e', {bottom: true})
  canopy(w, -1.26, 1.26, 1, '#5f7a86', {back: 0.88})
  for (const bx of [-0.86, 0.66]) {
    w.boards.push({x: bx, y: 0.91, z: 0.6, w: 0.5, h: 0.12})
    for (const k of [-0.18, 0.18]) stick(s, [bx + k, 0.96, 0.6], [bx + k, 1.05, 0.6], 0.006, '#39424e')
  }
  // Po prawej bar i ogródek
  set(w, snack(), 0.96, 1.16)
  w.lamps.push({x: 0.96, z: 0.86, r: 1.3, color: '#ffb765', power: 1.1}, {x: 0.96, z: 1.5, r: 1.3, color: '#ffb765', power: 0.9})
  for (const bx of [-1.02, -0.4, 0.3]) set(w, seat(), bx, 0.83)
  set(w, vending(), 0.7, 0.98)
  set(w, tickets(), -1.18, 0.96)
  set(w, bin(), -0.7, 0.83)
  set(w, bin(), 1.23, 0.98)
  set(w, planter(), -0.02, 0.84)
  set(w, luggage(), 0.52, 0.83)
  birds(w, 6, 2.5)
  w.lamps.push({x, z: 1.65, r: 2, color: '#ffce86', power: 1})
}

/** Główny. Wieża, hala z łukiem, neon i duma całego województwa. */
function grand(w: Work): void {
  const {s, v} = w
  const st = STYLES[(v + 3) % 4]!
  const copper = '#5fa08c'
  apron(w, LENGTH[4], 1.5, GRANITE)
  const z = 1.13
  const [hx, hw, hd] = [0.02, 1.12, 0.6]
  // Hala: wielki łuk po obu stronach i kolebkowy dach
  block(s, hx, z, TOP, hw, 0.72, hd, st)
  const r = hw / 2
  const spring = TOP + 0.72
  const arc = (i: number, n: number): [number, number] => [
    hx + Math.cos((i / n) * Math.PI) * r,
    spring + Math.sin((i / n) * Math.PI) * r * 0.82
  ]
  for (let i = 0; i < 12; i++) {
    const [a, b] = [arc(i, 12), arc(i + 1, 12)]
    const f = z + hd / 2 + 0.03
    const n = z - hd / 2 - 0.03
    const glass = i > 3 && i < 8
    s.as({gloss: glass ? 0.9 : 0.15}, q =>
      q.quad(
        [a[0], a[1], f],
        [a[0], a[1], n],
        [b[0], b[1], n],
        [b[0], b[1], f],
        glass ? '#a9d3e0' : i % 2 ? copper : shade(copper, 1.1),
        glass ? 0.5 : 0
      )
    )
    for (const zz of [n, z - 0.1, z + 0.1, f])
      beam(s, [a[0], a[1], zz], [b[0], b[1], zz], 0.024, 0.03, zz === f || zz === n ? st.trim : '#39424e', {caps: true})
    for (const [side, zz] of [
      [0, z + hd / 2],
      [2, z - hd / 2]
    ] as const) {
      const c: Vec = [hx, spring, zz]
      const [p, q]: Vec[] = [
        [a[0], a[1], zz],
        [b[0], b[1], zz]
      ]
      if (side) s.tri(c, q!, p!, st.wall)
      else s.tri(c, p!, q!, st.wall)
    }
  }
  for (const side of [0, 2] as const) {
    const k = side ? -1 : 1
    const zz = z + (k * hd) / 2
    // Okno wielkości małego kościoła
    arched(s, side, hx, TOP + 0.47, zz, 0.82, 0.62, st.trim, 0, 0.006)
    s.as({gloss: 0.8}, q => arched(q, side, hx, TOP + 0.5, zz, 0.75, 0.555, '#7fb3cc', 1, 0.011))
    for (const px of [-0.25, -0.125, 0, 0.125, 0.25])
      decal(s, side, hx + px, TOP + 0.5 + (0.53 - px * px * 1.6) / 2, zz, 0.014, 0.53 - px * px * 1.6, st.trim, 0, 0.017)
    for (const y of [0.63, 0.77]) decal(s, side, hx, TOP + y, zz, 0.75, 0.014, st.trim, 0, 0.017)
    for (const px of [-0.36, -0.12, 0.12, 0.36]) {
      door(s, side, hx + px, TOP, zz, 0.16, 0.36, st)
      // Kolumny między drzwiami
      const cx = hx + px + 0.12
      if (px < 0.3) {
        s.cylinder(cx, TOP, zz + k * 0.035, 0.026, 0.4, st.trim, {sides: 7, r2: 0.021})
        s.box(cx, TOP + 0.4, zz + k * 0.03, 0.065, 0.03, 0.065, st.trim, {bottom: true})
      }
    }
    s.box(hx, TOP + 0.43, zz + k * 0.03, 0.94, 0.035, 0.075, st.trim, {bottom: true})
  }
  // Skrzydło z arkadami
  const wx = 1.03
  block(s, wx, z, TOP, 0.84, 0.7, 0.54, st)
  tiled(s, wx, TOP + 0.7, z, 0.9, 0.2, 0.6, copper, st.wall)
  for (const side of [0, 2] as const) {
    const zz = side ? z - 0.27 : z + 0.27
    for (const px of [-0.28, 0, 0.28]) {
      pane(s, side, wx + px, TOP + 0.08, zz, 0.18, 0.3, st.trim, {arch: true, bars: 2})
      for (const dx of [-0.055, 0.055]) pane(s, side, wx + px + dx, TOP + 0.47, zz, 0.07, 0.14, st.trim, {bars: 0})
    }
  }
  pane(s, 1, wx + 0.42, TOP + 0.1, z, 0.2, 0.34, st.trim, {arch: true, bars: 2})
  for (const px of [-0.24, 0.24]) {
    // Lukarny
    s.box(wx + px, TOP + 0.74, z + 0.17, 0.11, 0.12, 0.12, st.wall)
    roof(s, wx + px, TOP + 0.86, z + 0.16, 0.15, 0.06, 0.16, copper, {along: 'z', wall: st.wall})
    pane(s, 0, wx + px, TOP + 0.77, z + 0.23, 0.05, 0.07, st.trim, {bars: 0, sill: false})
  }
  // Wieża z zegarem na cztery strony; każda pokazuje to samo, co jest nowością
  const [tx, tw] = [-0.86, 0.42]
  block(s, tx, z, TOP, tw, 1.5, tw, st)
  for (const y of [0.52, 1.02]) s.box(tx, TOP + y, z, tw + 0.03, 0.03, tw + 0.03, st.trim, {bottom: true})
  s.box(tx, TOP + 1.5, z, tw + 0.09, 0.05, tw + 0.09, st.trim, {bottom: true})
  s.box(tx, TOP + 1.55, z, tw - 0.04, 0.3, tw - 0.04, st.wall)
  for (const side of [0, 1, 2, 3] as const) {
    const [ox, oz] = [OUT[side]![0], OUT[side]![2]]
    dial(w, side, tx + (ox * tw) / 2, TOP + 1.28, z + (oz * tw) / 2, 0.135)
    pane(s, side, tx + (ox * tw) / 2, TOP + 0.62, z + (oz * tw) / 2, 0.1, 0.32, st.trim, {arch: true})
    if (side !== 1) pane(s, side, tx + (ox * tw) / 2, TOP + 0.14, z + (oz * tw) / 2, 0.14, 0.3, st.trim, {arch: true})
    const g = (tw - 0.04) / 2
    arched(s, side, tx + ox * g, TOP + 1.58, z + oz * g, 0.17, 0.22, '#3b3440', 0, 0.006)
  }
  s.box(tx, TOP + 1.85, z, tw + 0.05, 0.035, tw + 0.05, st.trim, {bottom: true})
  s.lathe(
    tx,
    TOP + 1.885,
    z,
    [
      [0.29, 0],
      [0.24, 0.07],
      [0.13, 0.22],
      [0.09, 0.3],
      [0.1, 0.33],
      [0.05, 0.42],
      [0.012, 0.6],
      [0, 0.61]
    ],
    [shade(copper, 0.92), copper, shade(copper, 1.1), st.trim, copper, shade(copper, 1.1), C.gold],
    8,
    Math.PI / 8
  )
  s.ico(tx, TOP + 2.51, z, 0.03, C.gold, {seed: 2})
  for (const kx of [-1, 1])
    for (const kz of [-1, 1])
      s.lathe(
        tx + kx * 0.2,
        TOP + 1.55,
        z + kz * 0.2,
        [
          [0.034, 0],
          [0.04, 0.05],
          [0.012, 0.12],
          [0, 0.17]
        ],
        st.trim,
        5
      )
  // Domek między wieżą a halą
  s.box(-0.6, TOP, z, 0.16, 0.62, 0.46, st.wall, {top: '#8a857c'})
  // Neon na dachu, w obie strony, żeby było go widać z autostrady
  s.look({season: 'odsniezany'})
  const ny = spring + r * 0.82
  for (const k of [-0.36, -0.12, 0.12, 0.36]) stick(s, [hx + k, ny - 0.1, z], [hx + k, ny + 0.2, z], 0.009, '#39424e')
  for (const y of [0.05, 0.22]) s.box(hx, ny + y, z, 0.98, 0.012, 0.014, '#39424e', {bottom: true})
  s.look({neon: 1, season: 'czysty'})
  for (const side of [0, 2] as const)
    write(s, side, hx, ny + 0.135, z + (side ? -0.012 : 0.012), 'DWORZEC', 0.15, '#ff5a48', {fit: 0.92, bold: 1.25})
  s.look()
  for (const k of [-1, 1]) flagShape(s, hx + k * 0.5, TOP + 0.95, z + 0.31, 0.42)
  canopy(w, -1.45, 1.45, 1.02, '#5f7a86', {back: 0.87})
  for (const bx of [-0.95, 0.05, 1.02]) {
    w.boards.push({x: bx, y: 0.93, z: 0.6, w: 0.54, h: 0.13})
    for (const k of [-0.2, 0.2]) stick(s, [bx + k, 0.98, 0.6], [bx + k, 1.07, 0.6], 0.006, '#39424e')
  }
  for (const bx of [-1.24, -0.56, 0.36, 0.78]) set(w, seat(), bx, 0.83)
  set(w, vending(), -1.33, 1.02)
  set(w, tickets(), -1.33, 1.24)
  for (const bx of [-0.92, 0.58]) set(w, bin(), bx, 0.83)
  for (const bx of [-0.3, 1.24]) set(w, planter(), bx, 0.835)
  set(w, luggage(), 1.38, 0.83)
  birds(w, 8, 2.8)
  for (const bx of [-1.2, -0.5, 0.55]) s.add(planter(), bx, TOP, 1.4, 0, 0.9)
  w.lamps.push({x: hx, z: 1.75, r: 2.4, color: '#ffce86', power: 1.2}, {x: wx, z: 1.7, r: 1.8, color: '#ffce86', power: 0.9})
}

// --- Tramwaj ---

const PAVING = ['#8d8f98', '#c9c5bc', '#b9b6ae', '#d3cfc6']

export const post = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.cylinder(0, 0, 0, 0.03, 0.03, '#39424e', {sides: 6})
  s.cylinder(0, 0.03, 0, 0.011, 0.66, '#f6c915', {sides: 6})
  s.bevel(0, 0.62, 0, 0.17, 0.17, 0.02, '#f6c915', {r: 0.007, bottom: true})
  for (const side of [0, 2] as const) {
    decal(s, side, 0, 0.705, side ? -0.01 : 0.01, 0.13, 0.13, '#23262e', 0, 0.003)
    write(s, side, 0, 0.705, side ? -0.01 : 0.01, 'T', 0.1, '#f6c915', {lift: 0.006, bold: 1.5})
  }
  s.box(0, 0.3, -0.015, 0.09, 0.14, 0.01, '#39424e', {bottom: true})
  decal(s, 2, 0, 0.37, -0.02, 0.075, 0.12, '#fbf3d4', 0, 0.003)
  for (let i = 0; i < 5; i++) decal(s, 2, 0, 0.41 - i * 0.02, -0.02, 0.05 - (i % 2) * 0.012, 0.007, i ? '#5a5f6b' : '#c4302a', 0, 0.006)
  return s.look()
})

/** Szklana wiata; plakat świeci, a szyba jest już trzecia w tym miesiącu */
function glassShelter(w: Work, x: number, z: number, wide: number, color: string): void {
  const {s} = w
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1]) {
    s.box(x + (k * wide) / 2, TOP, z + 0.13, 0.022, 0.52, 0.022, '#39424e')
    s.box(x + (k * wide) / 2, TOP, z - 0.13, 0.022, 0.55, 0.022, '#39424e')
  }
  s.as({gloss: 1}, q => {
    const n = Math.round(wide / 0.2)
    for (let i = 0; i < n; i++) {
      const cx = x - wide / 2 + (wide * (i + 0.5)) / n
      q.box(cx, TOP + 0.07, z + 0.13, wide / n - 0.02, 0.4, 0.008, i % 2 ? '#a9d3e0' : '#98c6d6', {bottom: true})
    }
    q.box(x - wide / 2, TOP + 0.07, z, 0.008, 0.4, 0.2, '#98c6d6', {bottom: true})
  })
  s.box(x + wide / 2, TOP + 0.05, z, 0.035, 0.44, 0.2, '#39424e', {bottom: true})
  s.as({neon: 0.6, season: 'czysty'}, q => {
    for (const side of [1, 3] as const)
      decal(q, side, x + wide / 2 + (side === 1 ? 0.0175 : -0.0175), TOP + 0.27, z, 0.165, 0.38, color, 0, 0.004)
  })
  for (const side of [1, 3] as const) {
    const px = x + wide / 2 + (side === 1 ? 0.0175 : -0.0175)
    write(s, side, px, TOP + 0.38, z, 'MYDŁO', 0.05, '#fffaf0', {lift: 0.008, fit: 0.14, bold: 1.3})
    write(s, side, px, TOP + 0.31, z, 'SZARE', 0.035, '#fffaf0', {lift: 0.008, fit: 0.12})
    s.ico(px + (side === 1 ? 0.01 : -0.01), TOP + 0.17, z, 0.04, ['#f3e6b8', '#fff6de'], {seed: 2, squash: 0.6})
  }
  s.bevel(x, TOP + 0.55, z + 0.01, wide + 0.12, 0.035, 0.36, color, {r: 0.014, bottom: true, top: shade(color, 1.1)})
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, TOP + 0.535, z - 0.03, wide * 0.7, 0.014, 0.03, '#fff0cc', {bottom: true}))
  s.add(seat(), x - wide * 0.12, TOP, z + 0.05).look()
  w.lamps.push({x, z: z - 0.1, r: 1.6, color: '#ffe3b0', power: 0.85})
}

/** Tablica, która od rana pokazuje, że tramwaj będzie za minutę */
export const screen = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, 0, 0, 0.03, 0.62, 0.03, '#39424e')
  s.bevel(0, 0.6, 0, 0.32, 0.17, 0.05, '#23262e', {r: 0.012, bottom: true})
  for (const side of [0, 2] as const) {
    const z = side ? -0.025 : 0.025
    s.look({neon: 0.8, season: 'czysty'})
    write(s, side, 0, 0.72, z, '7 KOZY 1 MIN', 0.042, '#ffb13d', {fit: 0.27, lift: 0.004})
    write(s, side, 0, 0.655, z, '12 RYNEK ???', 0.042, '#ffb13d', {fit: 0.27, lift: 0.004})
    s.look({neon: 0, season: 'odsniezany'})
  }
  return s.look()
})

const bikes = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, 0, 0.08, 0.4, 0.03, 0.03, '#8d97a5')
  for (let i = 0; i < 3; i++) {
    const [x, c] = [-0.13 + i * 0.13, ['#d8433a', '#3f86c4', '#4fa26a'][i]!]
    for (const z of [-0.07, 0.08]) s.barrel(x, 0.05, z, 0.05, 0.01, '#2b2c33', {sides: 8, cap: '#8d97a5'})
    s.tube(
      [
        [x, 0.05, 0.08],
        [x, 0.12, 0.04],
        [x, 0.12, -0.04],
        [x, 0.05, -0.07]
      ],
      0.007,
      c,
      {sides: 4}
    )
    stick(s, [x, 0.12, 0.04], [x, 0.05, 0], 0.006, c)
    stick(s, [x - 0.03, 0.15, 0.05], [x + 0.03, 0.15, 0.05], 0.006, '#39424e')
    s.box(x, 0.13, -0.045, 0.02, 0.012, 0.04, '#3a2a28', {bottom: true})
  }
  return s.look()
})

const LIVERY = ['#d8433a', '#2f7f9a', '#e0a92e', '#3f9a6a'] as const

function tramStop(w: Work): void {
  apron(w, LENGTH[0], 0.98, PAVING, true)
  w.s.add(post(), 0.36, TOP, 0.83)
  set(w, seat(), -0.05, 0.86)
  set(w, bin(), 0.2, 0.86)
  set(w, tyre(), -0.36, 0.87)
  posted(w, -0.06, TOP + 0.43, 0.93, 0.36, 0.11, -0.07)
  w.lamps.push({x: 0.2, z: 0.7, r: 1.2, color: '#ffce86', power: 0.6})
  birds(w, 2, 0.8)
}

function tramShelter(w: Work): void {
  const c = LIVERY[w.v % 4]!
  apron(w, LENGTH[1], 1.12, PAVING)
  glassShelter(w, -0.2, 0.93, 0.72, c)
  w.s.add(post(), 0.62, TOP, 0.82)
  posted(w, 0.4, TOP + 0.46, 0.98, 0.34, 0.12)
  set(w, tickets(), 0.36, 0.86)
  set(w, bin(), 0.24, 0.84)
  lampAt(w, newLamp(), -0.68, 0.88)
  birds(w, 3, 1.4)
}

function tramHub(w: Work): void {
  const c = LIVERY[w.v % 4]!
  apron(w, LENGTH[2], 1.24, PAVING)
  glassShelter(w, -0.6, 0.95, 0.66, c)
  glassShelter(w, 0.34, 0.95, 0.66, c)
  w.s.add(screen(), -0.13, TOP, 0.86)
  w.s.add(post(), 0.96, TOP, 0.82)
  posted(w, 0.82, TOP + 0.47, 1.06, 0.38, 0.12)
  set(w, vending(), 0.8, 0.9)
  set(w, tickets(), -0.13, 1.04)
  set(w, planter(), -0.9, 1.17)
  set(w, planter(), 0.1, 1.17)
  set(w, bin(), -0.98, 0.84)
  lampAt(w, newLamp(), -1, 0.94)
  lampAt(w, newLamp(), 0.02, 0.9)
  birds(w, 5, 2)
}

/** Dach jak fala, a na nim łąka: ptaki mają tam lepszy widok niż pasażerowie */
function wave(w: Work, x0: number, x1: number, y: number, color: string, waves: number): void {
  const {s} = w
  const n = Math.round((x1 - x0) / 0.13)
  const top = (x: number): number => y + 0.06 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI * waves) * 0.075
  const [f, b] = [0.4, 1.14]
  for (let i = 0; i < n; i++) {
    const [a, c] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
    const [ya, yc] = [top(a), top(c)]
    s.look({season: 'trawa'}).quad(
      [a, ya + 0.035, b - 0.03],
      [c, yc + 0.035, b - 0.03],
      [c, yc + 0.035, f + 0.03],
      [a, ya + 0.035, f + 0.03],
      ['#86a84a', '#94b456', '#7a9c44'][i % 3]!
    )
    s.look({season: 'odsniezany'})
    s.quad([a, ya - 0.02, f], [c, yc - 0.02, f], [c, yc - 0.02, b], [a, ya - 0.02, b], i % 2 ? '#e9dcc0' : '#dccdae')
    s.quad([c, yc - 0.02, f], [a, ya - 0.02, f], [a, ya + 0.045, f], [c, yc + 0.045, f], color)
    s.quad([a, ya - 0.02, b], [c, yc - 0.02, b], [c, yc + 0.045, b], [a, ya + 0.045, b], color)
    if (i % 3 === 1) flowers(s, (a + c) / 2, (f + b) / 2 + (w.random() - 0.5) * 0.4, 0.08, 0.2, ya + 0.04, w.random)
    if (i % 4 === 2)
      s.as({neon: 0.9, season: 'czysty'}, q =>
        q.box((a + c) / 2, (ya + yc) / 2 - 0.034, 0.62, 0.09, 0.012, 0.022, '#fff0cc', {bottom: true})
      )
  }
  for (const [x, k] of [
    [x0, -1],
    [x1, 1]
  ] as const) {
    const h = top(x)
    if (k > 0) s.quad([x, h - 0.02, b], [x, h - 0.02, f], [x, h + 0.045, f], [x, h + 0.045, b], color)
    else s.quad([x, h - 0.02, f], [x, h - 0.02, b], [x, h + 0.045, b], [x, h + 0.045, f], color)
  }
  const posts = Math.round((x1 - x0) / 0.6)
  for (let i = 0; i < posts; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / posts
    // Słupy rozwidlone jak drzewa
    s.look({season: 'odsniezany'}).cylinder(x, TOP, 0.84, 0.024, 0.45, '#b98a55', {sides: 6})
    for (const [dx, dz] of [
      [-0.16, -0.17],
      [0.16, -0.17],
      [-0.14, 0.17],
      [0.14, 0.17]
    ] as const)
      s.tube(
        [
          [x, TOP + 0.43, 0.84],
          [x + dx, top(x + dx) - 0.02, 0.84 + dz]
        ],
        0.016,
        '#c79a62',
        {sides: 4, r2: 0.01}
      )
    w.lamps.push({x, z: 0.66, r: 1.5, color: '#ffe3b0', power: 0.8})
  }
  s.look()
}

function tramTown(w: Work): void {
  const c = LIVERY[w.v % 4]!
  apron(w, LENGTH[3], 1.36, PAVING)
  wave(w, -1.26, 1.26, 0.98, c, 3)
  for (const x of [-0.9, -0.3, 0.32]) set(w, seat(), x, 0.95)
  w.s.add(screen(), 0.02, TOP, 0.92)
  set(w, snack(), 0.92, 1.16)
  set(w, vending(), 0.6, 1.1)
  set(w, tickets(), -0.6, 1.06)
  set(w, bikes(), -0.95, 1.2)
  set(w, timetable(), -0.32, 1.12)
  set(w, planter(), 0.22, 1.26)
  set(w, bin(), -0.12, 0.92)
  w.s.add(post(), 1.2, TOP, 0.81)
  for (const x of [-0.62, 0.62]) {
    w.boards.push({x, y: 0.88, z: 0.6, w: 0.5, h: 0.12})
    for (const k of [-0.18, 0.18]) stick(w.s, [x + k, 0.93, 0.6], [x + k, 1.02, 0.6], 0.006, '#39424e')
  }
  w.lamps.push({x: 0.92, z: 0.86, r: 1.3, color: '#ffb765', power: 1})
  birds(w, 6, 2.5)
}

/** Centrum przesiadkowe: szklana kopuła, w której zawsze pachnie bułkami */
function tramCentre(w: Work): void {
  const {s, v} = w
  const c = LIVERY[v % 4]!
  apron(w, LENGTH[4], 1.48, PAVING)
  wave(w, -1.46, -0.42, 0.98, c, 1.5)
  wave(w, 0.42, 1.46, 0.98, c, 1.5)
  const z = 1.105
  const R = 0.33
  s.look({season: 'odsniezany'})
  s.cylinder(0, TOP, z, R + 0.01, 0.06, '#8d8f98', {sides: 12})
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
    const at = (t: number, r: number, y: number): Vec => [Math.cos(t) * r, y, z - Math.sin(t) * r]
    const wayIn = i === 2 || i === 3 || i === 8 || i === 9
    s.as({gloss: 1}, q =>
      q.quad(
        at(a, R, TOP + 0.06),
        at(b, R, TOP + 0.06),
        at(b, R, TOP + 0.74),
        at(a, R, TOP + 0.74),
        wayIn ? '#ffdf9c' : i % 2 ? '#8fc0d2' : '#a3d0de',
        1
      )
    )
    beam(s, at(a, R + 0.005, TOP + 0.04), at(a, R + 0.005, TOP + 0.76), 0.022, 0.022, '#f3efe4')
    // Kopuła
    let [r0, y0] = [R + 0.03, TOP + 0.78]
    for (const [k, h] of [
      [0.86, 0.16],
      [0.56, 0.3],
      [0.18, 0.38]
    ] as const) {
      const [r1, y1] = [(R + 0.03) * k, TOP + 0.78 + h]
      s.as({gloss: 1}, q => q.quad(at(a, r0, y0), at(b, r0, y0), at(b, r1, y1), at(a, r1, y1), i % 2 ? '#8fc0d2' : '#a9d6e2', 0.7))
      stick(s, at(a, r0, y0), at(a, r1, y1), 0.008, '#f3efe4')
      r0 = r1
      y0 = y1
    }
  }
  s.cylinder(0, TOP + 0.73, z, R + 0.06, 0.06, c, {sides: 12})
  s.cylinder(0, TOP + 1.14, z, 0.08, 0.05, c, {sides: 8, r2: 0.05})
  stick(s, [0, TOP + 1.19, z], [0, TOP + 1.46, z], 0.01, '#8d97a5')
  s.look({neon: 1, season: 'czysty'})
  for (const side of [0, 2] as const)
    write(s, side, 0, TOP + 1.36, z + (side ? -0.012 : 0.012), 'TRAMWAJE', 0.13, '#5fe0c8', {fit: 0.74, bold: 1.25})
  s.look({season: 'odsniezany', neon: 0})
  s.box(0, TOP + 1.27, z, 0.78, 0.012, 0.014, '#39424e', {bottom: true})
  // Zegar na wysokim słupie, pod którym wszyscy się umawiają
  s.box(-0.56, TOP, 0.98, 0.04, 0.98, 0.04, '#39424e')
  s.bevel(-0.56, TOP + 0.94, 0.98, 0.24, 0.24, 0.24, '#39424e', {r: 0.02, bottom: true})
  for (const side of [0, 1, 2, 3] as const) dial(w, side, -0.56 + OUT[side]![0] * 0.12, TOP + 1.06, 0.98 + OUT[side]![2] * 0.12, 0.09)
  s.look()
  for (const x of [-1.2, -0.84, 0.84, 1.2]) set(w, seat(), x, 0.96)
  s.add(screen(), 0.52, TOP, 0.9).add(screen(), -1.02, TOP, 1.02)
  set(w, vending(), -1.32, 1.24)
  set(w, tickets(), 0.62, 1.18)
  set(w, snack(), 1.14, 1.23)
  set(w, bikes(), -0.92, 1.27)
  for (const x of [-0.45, 0.45]) set(w, planter(), x, 1.38)
  set(w, bin(), 0.66, 0.96)
  for (const x of [-0.94, 0.94]) {
    w.boards.push({x, y: 0.87, z: 0.6, w: 0.52, h: 0.12})
    for (const k of [-0.19, 0.19]) stick(s, [x + k, 0.92, 0.6], [x + k, 1.02, 0.6], 0.006, '#39424e')
  }
  w.lamps.push({x: 0, z: 0.7, r: 1.8, color: '#ffe3b0', power: 1.1}, {x: 0, z: 1.7, r: 1.8, color: '#ffe3b0', power: 1})
  birds(w, 8, 2.8)
}

const MAKE: Record<Layer, readonly ((w: Work) => void)[]> = {
  rail: [halt, stop, country, town, grand],
  tram: [tramStop, tramShelter, tramHub, tramTown, tramCentre],
  bus: [tramStop, tramShelter, tramHub, tramTown, tramCentre]
}

/** Na dworcu nikt nie gasi światła: te okna są zawsze wśród ostatnich, które świecą */
function awake(s: Shape): void {
  for (let i = 0; i < s.fx.length; i += 4) if (s.fx[i]! > 0 && s.fx[i]! < 128) s.fx[i + 3] = (s.fx[i + 3]! & 0xe0) | 31
}

const models = new Map<string, Station>()
export function stationModel(level: number, layer: Layer, seed: number, waski?: Waski): Station {
  const v = hash(Math.trunc(seed), 41) % 4
  const n = Math.max(1, Math.min(5, level))
  const key = `${layer}${n}${v}${waski ?? ''}`
  let m = models.get(key)
  if (!m) {
    const w: Work = {s: new Shape(), v, random: sequence(hash(v, n, 97)), boards: [], dials: [], lamps: []}
    if (waski) waskiPrzystanek(w, n, waski)
    else MAKE[layer][n - 1]!(w)
    awake(w.s)
    models.set(key, (m = {shape: w.s, boards: w.boards, dials: w.dials, lamps: w.lamps}))
  }
  return m
}

/** Peron z całym dobytkiem, na poziomach 1-5 */
export const stationShape = (level: number, layer: Layer, seed: number, waski?: Waski): Shape => stationModel(level, layer, seed, waski).shape

/** Tablice z prawdziwą nazwą stacji */
export function nameBoards(level: number, layer: Layer, seed: number, name: string, waski?: Waski): Shape {
  const all = new Shape()
  const back = layer === 'rail' ? '#1d3a66' : '#23262e'
  const spin = new Quaternion()
  for (const b of stationModel(level, layer, seed, waski).boards) {
    const s = new Shape().look({season: 'odsniezany'})
    s.bevel(0, -b.h / 2, 0, b.w, b.h, 0.022, '#f4f1e8', {r: 0.008, bottom: true})
    for (const side of [0, 2] as const) {
      const z = side ? -0.011 : 0.011
      s.as({neon: 0.16}, q => decal(q, side, 0, 0, z, b.w - 0.022, b.h - 0.022, back, 0, 0.002))
      s.as({neon: 0.4}, q => write(q, side, 0, 0, z, name.toUpperCase(), b.h * 0.5, '#fbf8ee', {lift: 0.005, fit: b.w * 0.84, bold: 1.2}))
    }
    all.place(
      s,
      new Matrix4().compose(new Vector3(b.x, b.y, b.z), spin.setFromEuler(new Euler(0, b.turn ?? 0, b.tilt ?? 0)), new Vector3(1, 1, 1))
    )
  }
  return all
}
