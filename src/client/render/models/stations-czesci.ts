import {type Random, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {beam, C, decal, flat, roof, type Side, stick, turned} from './tools.ts'

/**
 * Z czego buduje się przystanki: ściany, okna, perony, daszki i drobiazgi. Tor albo jezdnia biegnie wzdłuż X przez z = 0,
 * a peron leży po stronie +Z. Podróżni stoją na z = 0.42-0.74, więc tam nic nie rośnie.
 */

/** Peron zaczyna się tuż za skrajnią wagonu; bliżej toru nie wolno niczego postawić */
export const EDGE = 0.36
/** Wierzch peronu przy własnym torze */
export const TOP = 0.17
/** Peron w ulicy: zrównany z podłogą tramwaju i autobusu, które jadą po asfalcie */
export const PERON = 0.09

/** Tablica z nazwą; napis dokłada `nameBoards`, bo nazwę zna dopiero gra */
export interface Board {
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
export interface Work {
  s: Shape
  v: number
  random: Random
  /** Wysokość, na której stoi się na tym peronie */
  top: number
  boards: Board[]
  dials: Dial[]
  lamps: Spot[]
}
export interface Style {
  wall: string
  trim: string
  roof: string
  door: string
}
export const STYLES: readonly Style[] = [
  {wall: '#b7644c', trim: '#f0e5cc', roof: '#56636f', door: '#3f6b58'},
  {wall: '#ecc983', trim: '#fdf7e8', roof: '#a4493a', door: '#7a4a34'},
  {wall: '#a9cdb8', trim: '#fdf8ea', roof: '#8b3f3a', door: '#3d5a78'},
  {wall: '#e6d3b4', trim: '#fffaf0', roof: '#4a7d70', door: '#8a3f38'}
]

/** Część zbudowana osobno, w swojej skali i w swoim miejscu, razem z zegarami, tablicami i lampami. `back` obraca ją tyłem do przodu. */
export function wstaw(w: Work, x: number, y: number, z: number, k: number, co: (w: Work) => void, back = false): void {
  const part: Work = {...w, s: new Shape(), top: (w.top - y) / k, boards: [], dials: [], lamps: []}
  co(part)
  const m = back ? -k : k
  w.s.add(part.s, x, y, z, back ? Math.PI : 0, k)
  for (const b of part.boards) w.boards.push({...b, x: x + b.x * m, y: y + b.y * k, z: z + b.z * m, w: b.w * k, h: b.h * k})
  for (const d of part.dials)
    w.dials.push({x: x + d.x * m, y: y + d.y * k, z: z + d.z * m, r: d.r * k, side: (back ? (d.side + 2) % 4 : d.side) as Side})
  for (const l of part.lamps) w.lamps.push({...l, x: x + l.x * m, z: z + l.z * m, r: l.r * Math.max(1, k)})
}

/** Cienka płyta widoczna z obu stron: a, b, c, d idą tak, żeby lico było na wierzchu */
export const plat = (s: Shape, a: Vec, b: Vec, c: Vec, d: Vec, color: string, low = shade(color, 0.75)): Shape =>
  s.quad(a, b, c, d, color).quad(d, c, b, a, low)

export const cached = (make: () => Shape): (() => Shape) => {
  let s: Shape | null = null
  return () => (s ??= make())
}

// --- Ściany ---

export const RIGHT: readonly Vec[] = [
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 0, 1]
]
export const OUT: readonly Vec[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0]
]
export const onWall =
  (side: Side, x: number, y: number, z: number, lift: number) =>
  (a: number, b: number): Vec => [x + RIGHT[side]![0] * a + OUT[side]![0] * lift, y + b, z + RIGHT[side]![2] * a + OUT[side]![2] * lift]

/** Okno albo brama z łukiem; y to dolna krawędź */
export function arched(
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
export function pane(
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

export function door(s: Shape, side: Side, x: number, y: number, z: number, w: number, h: number, st: Style, arch = true): void {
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
export function block(s: Shape, x: number, z: number, y: number, w: number, h: number, d: number, st: Style, quoins = true): void {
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
export function tiled(s: Shape, x: number, y: number, z: number, w: number, h: number, d: number, color: string, wall: string): void {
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

export function chimney(s: Shape, x: number, y: number, z: number, h: number): void {
  s.box(x, y, z, 0.08, h, 0.08, '#9a4b38')
  s.box(x, y + h, z, 0.105, 0.025, 0.105, '#d3c8b7', {bottom: true})
  for (const k of [-0.022, 0.022]) s.cylinder(x + k, y + h + 0.025, z, 0.014, 0.04, '#c06d50', {sides: 5, top: '#2a2628'})
}

/** Tarcza zegara; wskazówki kręci gra */
export function dial(w: Work, side: Side, x: number, y: number, z: number, r: number): void {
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

export function apron(w: Work, long: number, back: number, tones: readonly string[], worn = false): void {
  const {s, random} = w
  // Na wielkim dworcu nikt nie liczy płytek, więc są tam większe
  const slab = long > 3.2 ? 0.31 : 0.15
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
  const cols = Math.round(long / slab)
  const rows = Math.max(1, Math.round((back - EDGE - 0.08) / slab))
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
    const dots = Math.round(long / (slab * 0.4))
    for (let i = 0; i < dots; i++) flat(s, -long / 2 + (long * (i + 0.5)) / dots, TOP + 0.005, EDGE + 0.145, slab * 0.19, 0.028, '#efe9dc')
  }
  s.look()
}

// --- Drobiazgi na peronie, przodem do toru (-Z) ---

export const seat = cached(() => {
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
export const oldLamp = cached(() => {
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

export const newLamp = cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, 0, 0, 0.05, 0.02, 0.05, '#6d7684')
  s.box(0, 0.02, 0, 0.022, 0.78, 0.022, '#8d97a5', {taper: 0.7})
  beam(s, [0, 0.79, 0.02], [0, 0.82, -0.17], 0.03, 0.016, '#8d97a5', {caps: true})
  s.as({neon: 1, season: 'czysty'}, q => q.box(0, 0.792, -0.11, 0.024, 0.008, 0.1, '#fff0cc', {bottom: true}))
  return s.look()
})

export const SPLASH = ['#e8508a', '#f6c915', '#f7f5ee', '#8a5fc0', '#e0502c'] as const
export function flowers(s: Shape, x: number, z: number, w: number, d: number, y: number, random: Random): void {
  const n = Math.max(3, Math.round(w * d * 420))
  for (let i = 0; i < n; i++) {
    const [px, pz] = [x + (random() - 0.5) * w, z + (random() - 0.5) * d]
    s.look({season: 'trawa', sway: 0.12}).ico(px, y, pz, 0.026, ['#5f8f42', '#74a04a'], {seed: i, squash: 1.1})
    s.look({season: 'czysty', sway: 0.12}).ico(px, y + 0.03, pz, 0.015, SPLASH[Math.floor(random() * 5)]!, {seed: i + 3, squash: 0.8})
  }
  s.look()
}

export const planter = cached(() => {
  const s = new Shape()
  s.look({season: 'odsniezany'}).box(0, 0, 0, 0.24, 0.075, 0.1, '#a87444', {taper: 1.08, top: '#5a4030'})
  for (const y of [0.018, 0.05]) s.box(0, y, 0, 0.25, 0.008, 0.108, '#8a5c34', {bottom: true})
  s.look()
  flowers(s, 0, 0, 0.19, 0.06, 0.09, sequence(4))
  return s
})

/** Opona po traktorze, czyli kwietnik */
export const tyre = cached(() => {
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

export const pigeon = cached(() => {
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

export const speaker = cached(() => {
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

export function machine(front: string, label: string, ink: string): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  s.bevel(0, 0, 0, 0.17, 0.33, 0.12, front, {r: 0.014})
  s.as({neon: 0.5, season: 'czysty'}, q => decal(q, 2, 0, 0.18, -0.06, 0.13, 0.17, '#fff3d0', 0, 0.003))
  write(s, 2, 0, 0.295, -0.06, label, 0.03, ink, {lift: 0.005, fit: 0.14, bold: 1.3})
  return s
}
/** Automat, który przyjmuje tylko odliczoną kwotę i oddaje tylko złość */
export const vending = cached(() => {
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
export const tickets = cached(() => {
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
export const timetable = cached(() => {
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

export const luggage = cached(() => {
  const s = new Shape().look({season: 'czysty'})
  s.bevel(0, 0, 0, 0.11, 0.085, 0.05, '#a3563c', {r: 0.012})
  for (const x of [-0.03, 0.03]) s.box(x, 0, 0, 0.012, 0.088, 0.053, '#6f3a2a')
  s.bevel(0.02, 0.085, 0, 0.075, 0.05, 0.045, '#3f7f78', {r: 0.01})
  s.box(0.02, 0.135, 0, 0.03, 0.01, 0.008, '#26262e', {bottom: true})
  s.bevel(-0.085, 0, 0.012, 0.045, 0.06, 0.04, '#d9a62e', {r: 0.01})
  return s.look()
})

/** Budka z zapiekankami: jedyny powód, żeby tu wysiadać. Okienko w stronę -Z. */
export const snack = cached(() => {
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

export const flagShape = (s: Shape, x: number, y: number, z: number, h: number): void => {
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
export function canopy(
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
export const set = (w: Work, thing: Shape, x: number, z: number, turn = 0): void => void w.s.add(thing, x, w.top, z, turn)
export const birds = (w: Work, count: number, long: number): void => {
  for (let i = 0; i < count; i++)
    w.s.add(
      pigeon(),
      (w.random() - 0.5) * long * 0.9,
      w.top,
      (w.top === TOP ? 0.4 : 0.32) + w.random() * 0.02 + (i % 2) * 0.46,
      w.random() * 6
    )
}
export const lampAt = (w: Work, thing: Shape, x: number, z = 0.82): void => {
  set(w, thing, x, z)
  w.lamps.push({x, z: z - 0.12, r: 1.7, color: '#ffce86', power: 0.95})
}
/** Tablica z nazwą na dwóch słupkach */
export const posted = (w: Work, x: number, y: number, z: number, width: number, h = 0.13, tilt = 0): void => {
  for (const k of [-1, 1])
    stick(w.s, [x + k * width * 0.38, w.top, z], [x + k * width * 0.38, y + h * 0.4 + k * tilt * width * 0.38, z], 0.011, '#39424e')
  w.boards.push({x, y, z, w: width, h, tilt})
}

export const WORN = ['#8f877c', '#b5ac9e', '#a9a092', '#bdb4a6']
export const STONE = ['#a59c8e', '#cbc2b2', '#c1b7a6']
export const GRANITE = ['#9c948a', '#d3cabb', '#b9aea0', '#c8beae']

export const PAVING = ['#8d8f98', '#c9c5bc', '#b9b6ae', '#d3cfc6']

const znak = (litera: string) => (): Shape => {
  const s = new Shape().look({season: 'odsniezany'})
  s.cylinder(0, 0, 0, 0.03, 0.03, '#39424e', {sides: 6})
  s.cylinder(0, 0.03, 0, 0.011, 0.66, '#f6c915', {sides: 6})
  s.bevel(0, 0.62, 0, 0.17, 0.17, 0.02, '#f6c915', {r: 0.007, bottom: true})
  for (const side of [0, 2] as const) {
    decal(s, side, 0, 0.705, side ? -0.01 : 0.01, 0.13, 0.13, '#23262e', 0, 0.003)
    write(s, side, 0, 0.705, side ? -0.01 : 0.01, litera, 0.1, '#f6c915', {lift: 0.006, bold: 1.5})
  }
  s.box(0, 0.3, -0.015, 0.09, 0.14, 0.01, '#39424e', {bottom: true})
  decal(s, 2, 0, 0.37, -0.02, 0.075, 0.12, '#fbf3d4', 0, 0.003)
  for (let i = 0; i < 5; i++) decal(s, 2, 0, 0.41 - i * 0.02, -0.02, 0.05 - (i % 2) * 0.012, 0.007, i ? '#5a5f6b' : '#c4302a', 0, 0.006)
  return s.look()
}
/** Słupek tramwajowy i autobusowy */
export const post = cached(znak('T'))
export const postBus = cached(znak('A'))

/** Szklana wiata; plakat świeci, a szyba jest już trzecia w tym miesiącu */
export function glassShelter(w: Work, x: number, z: number, wide: number, color: string): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1]) {
    s.box(x + (k * wide) / 2, top, z + 0.13, 0.022, 0.52, 0.022, '#39424e')
    s.box(x + (k * wide) / 2, top, z - 0.13, 0.022, 0.55, 0.022, '#39424e')
  }
  s.as({gloss: 1}, q => {
    const n = Math.round(wide / 0.2)
    for (let i = 0; i < n; i++) {
      const cx = x - wide / 2 + (wide * (i + 0.5)) / n
      q.box(cx, top + 0.07, z + 0.13, wide / n - 0.02, 0.4, 0.008, i % 2 ? '#a9d3e0' : '#98c6d6', {bottom: true})
    }
    q.box(x - wide / 2, top + 0.07, z, 0.008, 0.4, 0.2, '#98c6d6', {bottom: true})
  })
  s.box(x + wide / 2, top + 0.05, z, 0.035, 0.44, 0.2, '#39424e', {bottom: true})
  s.as({neon: 0.6, season: 'czysty'}, q => {
    for (const side of [1, 3] as const)
      decal(q, side, x + wide / 2 + (side === 1 ? 0.0175 : -0.0175), top + 0.27, z, 0.165, 0.38, color, 0, 0.004)
  })
  for (const side of [1, 3] as const) {
    const px = x + wide / 2 + (side === 1 ? 0.0175 : -0.0175)
    write(s, side, px, top + 0.38, z, 'MYDŁO', 0.05, '#fffaf0', {lift: 0.008, fit: 0.14, bold: 1.3})
    write(s, side, px, top + 0.31, z, 'SZARE', 0.035, '#fffaf0', {lift: 0.008, fit: 0.12})
    s.ico(px + (side === 1 ? 0.01 : -0.01), top + 0.17, z, 0.04, ['#f3e6b8', '#fff6de'], {seed: 2, squash: 0.6})
  }
  s.bevel(x, top + 0.55, z + 0.01, wide + 0.12, 0.035, 0.36, color, {r: 0.014, bottom: true, top: shade(color, 1.1)})
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, top + 0.535, z - 0.03, wide * 0.7, 0.014, 0.03, '#fff0cc', {bottom: true}))
  s.add(seat(), x - wide * 0.12, top, z + 0.05).look()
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

export const bikes = cached(() => {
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

export const LIVERY = ['#d8433a', '#2f7f9a', '#e0a92e', '#3f9a6a'] as const

/** Dach jak fala, a na nim łąka: ptaki mają tam lepszy widok niż pasażerowie */
export function wave(w: Work, x0: number, x1: number, y: number, color: string, waves: number, f = 0.4, b = 1.14): void {
  const {s} = w
  const n = Math.round((x1 - x0) / 0.13)
  const up = (x: number): number => y + 0.06 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI * waves) * 0.075
  const mid = (f + b) / 2 + 0.07
  const arm = (b - f) * 0.23
  for (let i = 0; i < n; i++) {
    const [a, c] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
    const [ya, yc] = [up(a), up(c)]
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
        q.box((a + c) / 2, (ya + yc) / 2 - 0.034, f + 0.22, 0.09, 0.012, 0.022, '#fff0cc', {bottom: true})
      )
  }
  for (const [x, k] of [
    [x0, -1],
    [x1, 1]
  ] as const) {
    const h = up(x)
    if (k > 0) s.quad([x, h - 0.02, b], [x, h - 0.02, f], [x, h + 0.045, f], [x, h + 0.045, b], color)
    else s.quad([x, h - 0.02, f], [x, h - 0.02, b], [x, h + 0.045, b], [x, h + 0.045, f], color)
  }
  const posts = Math.round((x1 - x0) / 0.6)
  for (let i = 0; i < posts; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / posts
    // Słupy rozwidlone jak drzewa
    s.look({season: 'odsniezany'}).cylinder(x, w.top, mid, 0.024, y - w.top - 0.36, '#b98a55', {sides: 6})
    for (const [dx, dz] of [
      [-0.16, -arm],
      [0.16, -arm],
      [-0.14, arm],
      [0.14, arm]
    ] as const)
      s.tube(
        [
          [x, y - 0.38, mid],
          [x + dx, up(x + dx) - 0.02, mid + dz]
        ],
        0.016,
        '#c79a62',
        {sides: 4, r2: 0.01}
      )
    w.lamps.push({x, z: f + 0.26, r: 1.5, color: '#ffe3b0', power: 0.8})
  }
  s.look()
}

// --- Wokół dworca ---

/** Plac za dworcem leży niżej niż peron */
export const NISKO = 0.045

export function plac(w: Work, long: number, z0: number, z1: number, tones: readonly string[]): void {
  const {s, random} = w
  s.look({season: 'odsniezany'})
  s.box(0, -0.28, (z0 + z1) / 2, long, 0.276 + NISKO, z1 - z0, '#8d867c', {top: tones[0]!})
  const [cols, rows] = [Math.round(long / 0.3), Math.max(1, Math.round((z1 - z0) / 0.3))]
  const [cw, ch] = [long / cols, (z1 - z0) / rows]
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      flat(
        s,
        -long / 2 + cw * (c + 0.5),
        NISKO,
        z0 + ch * (r + 0.5),
        cw - 0.012,
        ch - 0.012,
        tones[1 + ((r * 2 + c + (random() < 0.2 ? 1 : 0)) % (tones.length - 1))]!
      )
  s.look()
}

/** Stopnie z peronu na plac, w dół w stronę +Z */
export function schody(s: Shape, x: number, z: number, wide: number): void {
  s.look({season: 'odsniezany'})
  for (let i = 0; i < 3; i++)
    s.box(x, NISKO - 0.01, z + 0.03 + i * 0.05, wide, (TOP - NISKO) * (1 - (i + 1) / 4) + 0.01, 0.05, i % 2 ? '#d8d0c1' : '#cbc2b2')
  s.look()
}

/** Miejskie drzewko w żeliwnej kracie */
export function drzewko(s: Shape, x: number, y: number, z: number, h: number, seed: number): void {
  s.look({season: 'odsniezany'}).box(x, y - 0.004, z, 0.17, 0.01, 0.17, '#4d5566')
  s.look({season: 'zwykly'}).cylinder(x, y, z, 0.02, h * 0.55, '#7a5638', {r2: 0.013, sides: 5})
  s.look({season: 'lisc', sway: 0.12, hue: seed * 9})
  s.ico(x, y + h * 0.72, z, h * 0.27, ['#5a9a45', '#68a84f', '#4f8c3e'], {seed, jag: 0.16, squash: 1.1})
  s.ico(x + h * 0.1, y + h * 0.9, z - h * 0.05, h * 0.17, ['#68a84f', '#76b45a'], {seed: seed + 1, jag: 0.16})
  s.look()
}

/** Napis na stelażu, czytelny z obu stron i świecący nocą */
export function neon(w: Work, x: number, y: number, z: number, text: string, size: number, wide: number, color: string): void {
  const {s} = w
  s.look({season: 'odsniezany'})
  const n = Math.max(2, Math.round(wide / 0.4))
  for (let i = 0; i < n; i++) {
    const px = x - wide / 2 + (wide * (i + 0.5)) / n
    stick(s, [px, y - size * 0.8, z], [px, y + size * 0.6, z], 0.009, '#39424e')
  }
  for (const k of [-0.62, 0.55]) s.box(x, y + size * k, z, wide * 1.04, 0.012, 0.014, '#39424e', {bottom: true})
  s.look({neon: 1, season: 'czysty'})
  for (const side of [0, 2] as const) write(s, side, x, y, z + (side ? -0.012 : 0.012), text, size, color, {fit: wide, bold: 1.25})
  s.look()
}

/** Parasol nad stolikiem, pod którym kawa kosztuje tyle co bilet */
export function stolik(s: Shape, x: number, y: number, z: number, color: string): void {
  s.look({season: 'odsniezany'})
  s.cylinder(x, y, z, 0.03, 0.012, '#39424e', {sides: 6}).cylinder(x, y, z, 0.008, 0.36, '#d9dee5', {sides: 4})
  s.cylinder(x, y + 0.125, z, 0.07, 0.01, '#f7f5ee', {sides: 8})
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]
    const at = (t: number, r: number, h: number): Vec => [x + Math.cos(t) * r, y + h, z - Math.sin(t) * r]
    plat(s, at(a, 0.19, 0.31), at(b, 0.19, 0.31), at(b, 0.02, 0.39), at(a, 0.02, 0.39), i % 2 ? '#f7f5ee' : color)
  }
  for (const k of [-1, 1]) {
    s.box(x + k * 0.115, y + 0.06, z, 0.05, 0.01, 0.05, color, {bottom: true}).box(x + k * 0.137, y + 0.06, z, 0.008, 0.075, 0.05, color)
    for (const dz of [-0.02, 0.02]) stick(s, [x + k * 0.115, y, z + dz], [x + k * 0.115, y + 0.06, z + dz], 0.004, '#39424e')
  }
  s.look()
}

/** Tablica z nazwą wisząca pod dachem */
export function wisi(w: Work, x: number, y: number, z: number, wide: number, hook: number, h = 0.12): void {
  w.boards.push({x, y, z, w: wide, h})
  for (const k of [-0.36, 0.36]) stick(w.s, [x + k * wide, y + h * 0.4, z], [x + k * wide, hook, z], 0.006, '#39424e')
}

/** Falista blacha wygięta w łuk albo pochylona: `up` mówi, jak wysoko leży w punkcie t = 0 (przód) do 1 (tył) */
export function blacha(
  s: Shape,
  x0: number,
  x1: number,
  f: number,
  b: number,
  up: (t: number, x: number) => number,
  colors: readonly string[],
  steps = 1,
  wave = 0.055
): void {
  s.look({season: 'zwykly'})
  const n = Math.round((x1 - x0) / wave)
  for (let i = 0; i < n; i++) {
    const [p, q] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
    const lift = i % 2 ? 0.012 : 0
    const c = colors[(i * 7 + (i >> 2)) % colors.length]!
    for (let k = 0; k < steps; k++) {
      const [t, u] = [k / steps, (k + 1) / steps]
      const [zt, zu] = [f + (b - f) * t, f + (b - f) * u]
      plat(s, [p, up(u, p) + lift, zu], [q, up(u, q) + lift, zu], [q, up(t, q) + lift, zt], [p, up(t, p) + lift, zt], c, shade(c, 0.6))
    }
  }
  s.look()
}
