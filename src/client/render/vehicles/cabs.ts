import {Group, Matrix4, Mesh, Quaternion, Vector3} from 'three'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {env} from '../env.ts'
import {Shape, shade, type Vec, WORLD} from '../kit.ts'
import {textWidth, write} from './letters.ts'
import {
  beam,
  circle,
  DARK,
  donut,
  drum,
  flat,
  type Frame,
  frame,
  GOLD,
  IRON,
  luminance,
  pane,
  place,
  RED,
  slat,
  STEEL,
  turned,
  WHITE,
  wire
} from './parts.ts'
import {PCHELKA} from './locos.ts'
import {steamCab} from './steam.ts'
import {okoKierowcy, okoPasazera, szoferka, wnetrzeOf, zMiejsca} from './szoferka.ts'
import {ROWER} from './wahacz.ts'

// Wnętrza widziane z oczu maszynisty i pasażera. Oko jest w początku układu, +X patrzy do przodu, +Z w prawo.

export type CabKind = 'parowoz' | 'klasyczny' | 'nowoczesny' | 'tramwaj' | 'autobus' | 'otwarty'

export interface CabPlan {
  kind: CabKind
  /** Oczy maszynisty w układzie pierwszego członu */
  eye: Vec
  /** Czy pojazd rysuje się dalej (bez samej budki), bo z kabiny widać maskę, kocioł albo wahacz */
  self: boolean
  /** Głowa pochylona w radianach, żeby w kadrze zmieściły się własne dłonie */
  tilt?: number
}

export function cabOf(v: Vehicle): CabPlan {
  const h = v.look.length / 2
  const bus = wnetrzeOf(v)
  if (bus) return {kind: 'autobus', eye: okoKierowcy(v, bus), self: false, tilt: -0.1}
  switch (v.look.body) {
    case 'drezyna':
      return {
        kind: 'otwarty',
        // Oczy trochę za własną głową, bo tułowia i tak nie widać, a dłonie na drążku mają być w kadrze
        ...(v.traction === 'spalinowy'
          ? {eye: [-0.02, 0.6, 0], tilt: -0.2}
          : v.id === 'drezyna-rowerowa'
            ? {eye: [-0.3, 0.56, ROWER.z], tilt: -0.13}
            : {eye: [-0.7, 0.62, 0], tilt: -0.22}),
        self: true
      }
    case 'taczka':
      return {kind: 'otwarty', eye: [-0.37, 0.41, 0], self: true, tilt: -0.12}
    case 'tramwaj-linowy':
      return {kind: 'otwarty', eye: [h - 0.13, 0.46, 0], self: true}
    case 'parowoz': {
      const c = steamCab(v.id, h)
      // Otulina zasłania pół okna, więc maszynista wychyla się na bok
      if (v.id === 'pm36-1' || v.id === 'mallard') return {kind: 'parowoz', eye: [c.front - 0.18, 0.53, 0.165], self: true}
      return {kind: 'parowoz', eye: [c.front - 0.18, h < 0.65 ? 0.485 : 0.51, 0.13], self: true}
    }
    case 'maska':
      if (v.id === 'sm03') return {kind: 'klasyczny', eye: [PCHELKA.cab - 0.03, 0.53, 0.1], self: true}
      if (v.id === 'traktor') return {kind: 'otwarty', eye: [-0.2, 0.52, 0], self: true}
      if (v.look.nose !== 'skosny') return {kind: 'klasyczny', eye: [(h > 0.72 ? -0.29 : -0.06) - 0.19, 0.555, 0.11], self: true}
      return {kind: 'nowoczesny', eye: [h - 0.28, 0.47, 0.1], self: false}
    case 'skrzynia':
      return {
        kind: v.look.nose === 'szpic' || /160|44|ACT|Vectron/i.test(v.model ?? '') ? 'nowoczesny' : 'klasyczny',
        eye: [h - 0.27, 0.47, 0.11],
        self: false
      }
    case 'kibel':
      return {kind: 'klasyczny', eye: [h - 0.26, 0.45, 0.11], self: false}
    case 'szybki':
      return {kind: v.look.nose === 'oply' ? 'klasyczny' : 'nowoczesny', eye: [h - 0.55, 0.42, 0], self: false}
    case 'tramwaj-stary':
      return {kind: 'tramwaj', eye: [h - 0.24, 0.42, 0], self: false}
    case 'tramwaj-kanciasty':
      return {kind: 'klasyczny', eye: [h - 0.25, 0.42, 0.05], self: false}
    case 'tramwaj-pietrowy':
      return {kind: 'tramwaj', eye: [h - 0.24, 0.35, 0], self: false}
    case 'tramwaj-niski':
      return {kind: 'nowoczesny', eye: [h - 0.32, 0.41, 0], self: false}
    default:
      return {kind: v.id === 'maluch' ? 'klasyczny' : 'nowoczesny', eye: [h - 0.35, 0.44, 0.08], self: false}
  }
}

type MoveKind = 'predkosc' | 'kierownica' | 'cisnienie' | 'drzaca' | 'nastawnik' | 'hamulec' | 'wycieraczka' | 'choinka' | 'zar' | 'dlon'

export interface Move {
  kind: MoveKind
  /** Środek obrotu i płaszczyzna, w której część się obraca */
  f: Frame
  shape: Shape
  from: number
  to: number
}

export interface Room {
  shape: Shape
  moves: Move[]
}

/** Belka na płaszczyźnie: przód i cztery boki, od (a0, b0) do (a1, b1), wystająca o `out` */
export function bar(
  s: Shape,
  f: Frame,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
  out: number,
  color: string,
  side = shade(color, 0.8)
): void {
  const p = (a: number, b: number, c: number): Vec => place(f, a, b, c)
  s.quad(p(a0, b0, out), p(a1, b0, out), p(a1, b1, out), p(a0, b1, out), color)
  s.quad(p(a1, b0, out), p(a1, b0, 0), p(a1, b1, 0), p(a1, b1, out), side)
  s.quad(p(a0, b0, 0), p(a0, b0, out), p(a0, b1, out), p(a0, b1, 0), side)
  s.quad(p(a0, b1, out), p(a1, b1, out), p(a1, b1, 0), p(a0, b1, 0), shade(color, 1.15))
  s.quad(p(a0, b0, 0), p(a1, b0, 0), p(a1, b0, out), p(a0, b0, out), side)
}

/** Ściana z rzędem otworów na jednej wysokości: `opens` to przedziały na osi a */
export function wall(
  s: Shape,
  f: Frame,
  [a0, a1]: readonly [number, number],
  [b0, b1]: readonly [number, number],
  opens: readonly (readonly [number, number])[],
  [o0, o1]: readonly [number, number],
  color: string,
  o: {trim?: string; t?: number} = {}
): void {
  const t = o.t ?? 0.014
  const trim = o.trim ?? shade(color, 0.7)
  bar(s, f, a0, a1, b0, o0, t, color)
  bar(s, f, a0, a1, o1, b1, t, color)
  let at = a0
  for (const [from, to] of [...opens, [a1, a1] as const]) {
    if (from - at > 0.001) bar(s, f, at, from, o0, o1, t, color)
    at = to
  }
  // Uszczelka dookoła każdego otworu
  for (const [from, to] of opens) {
    const w = 0.0045
    bar(s, f, from - w, to + w, o0 - w, o0 + w, t + 0.003, trim)
    bar(s, f, from - w, to + w, o1 - w, o1 + w, t + 0.003, trim)
    bar(s, f, from - w, from + w, o0, o1, t + 0.003, trim)
    bar(s, f, to - w, to + w, o0, o1, t + 0.003, trim)
  }
}

/** Zegar z podziałką; wskazówka jest osobno, bo się rusza */
export function gauge(s: Shape, f: Frame, r: number, o: {rim?: string; face?: string; red?: boolean; marks?: number} = {}): void {
  s.as({gloss: 0.8}, () => drum(s, f, r * 1.16, r * 0.4, 12, o.rim ?? '#2a2d34', null, 0, r * 1.1))
  s.as({gloss: 0.8}, () => {
    turned(
      s,
      f,
      [
        [r * 1.1, r * 0.4],
        [r * 0.98, r * 0.3]
      ],
      12,
      [shade(o.rim ?? '#2a2d34', 1.3)]
    )
  })
  const face = o.face ?? '#f7f3e4'
  s.as({neon: 0.14}, () => flat(s, f, circle(r, 12), face, r * 0.3))
  const n = o.marks ?? 9
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 1.25 - (i / (n - 1)) * Math.PI * 1.5
    const [c, q] = [Math.cos(a), Math.sin(a)]
    const w = r * 0.045
    const hot = o.red && i >= n - 2
    const [k0, k1] = [r * (i % 2 ? 0.78 : 0.68), r * 0.92]
    flat(
      s,
      f,
      [
        [c * k0 + q * w, q * k0 - c * w],
        [c * k1 + q * w, q * k1 - c * w],
        [c * k1 - q * w, q * k1 + c * w],
        [c * k0 - q * w, q * k0 + c * w]
      ],
      hot ? RED : luminance(face) > 0.4 ? '#23252b' : '#f7f3e4',
      r * 0.31
    )
  }
}

export const needle = (r: number, color = '#d8322a'): Shape => {
  const s = new Shape()
  const up = frame([0, 0, 0], [0, 0, 1])
  s.look({season: 'czysty', neon: 0.1})
  flat(
    s,
    up,
    [
      [-r * 0.06, -r * 0.22],
      [r * 0.06, -r * 0.22],
      [r * 0.02, r * 0.84],
      [-r * 0.02, r * 0.84]
    ],
    color,
    r * 0.36
  )
  flat(s, up, circle(r * 0.12, 6), '#23252b', r * 0.38)
  return s
}

/** Kąt wskazówki rośnie zgodnie z zegarem od „siódmej” do „piątej” */
export const DIAL = {from: Math.PI * 0.75, to: -Math.PI * 0.75}

/** Święty obrazek przyklejony krzywo na dwa paski taśmy */
export function icon(s: Shape, f: Frame, a: number, b: number, k = 1): void {
  const tilt = 0.14
  const p = (x: number, y: number): [number, number] => [
    a + (x * Math.cos(tilt) - y * Math.sin(tilt)) * k,
    b + (x * Math.sin(tilt) + y * Math.cos(tilt)) * k
  ]
  const box = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)]
  flat(s, f, box(-0.016, -0.021, 0.016, 0.021), '#e8c25a', 0.002)
  flat(s, f, box(-0.0135, -0.0185, 0.0135, 0.0185), '#2f5a8c', 0.0026)
  flat(s, f, circle(0.0088 * k, 9, ...p(0, 0.0075)), '#ffd84a', 0.0032)
  flat(s, f, [p(-0.0095, -0.0165), p(0.0095, -0.0165), p(0.004, 0.004), p(-0.004, 0.004)], '#b3372f', 0.0036)
  flat(s, f, circle(0.0048 * k, 7, ...p(0, 0.0068)), '#f0c8a0', 0.0042)
  flat(s, f, box(-0.02, 0.0155, 0.004, 0.0205), '#e9e3c8', 0.005)
  flat(s, f, box(0.006, -0.0225, 0.022, -0.0175), '#e9e3c8', 0.005)
}

/** Choinka zapachowa na sznurku; wisi od zera w dół */
export function freshener(): Shape {
  const s = new Shape().look({season: 'czysty'})
  beam(s, [0, 0, 0], [0, -0.026, 0], 0.0014, WHITE)
  for (const [y, w] of [
    [-0.04, 0.0095],
    [-0.05, 0.0125],
    [-0.0605, 0.0155]
  ] as const) {
    s.tri([-w, y, 0.001], [w, y, 0.001], [0, y + 0.0165, 0.001], '#2fa05a')
    s.tri([w, y, -0.001], [-w, y, -0.001], [0, y + 0.0165, -0.001], '#268a4c')
  }
  s.box(0, -0.0675, 0, 0.004, 0.0075, 0.003, '#7a5433')
  return s
}

export const thermos = (s: Shape, x: number, y: number, z: number, k = 1): void => {
  s.as({gloss: 0.75}, () => {
    s.cylinder(x, y, z, 0.013 * k, 0.05 * k, '#c2362c', {sides: 9})
    s.cylinder(x, y + 0.016 * k, z, 0.0134 * k, 0.012 * k, '#f3ead6', {sides: 9})
    s.cylinder(x, y + 0.05 * k, z, 0.0105 * k, 0.016 * k, '#c4c9d1', {sides: 9, top: '#eef1f4'})
  })
}

export const sandwich = (s: Shape, x: number, y: number, z: number, k = 1): void => {
  s.quad(
    [x - 0.028 * k, y + 0.0008, z + 0.022 * k],
    [x + 0.026 * k, y + 0.0008, z + 0.027 * k],
    [x + 0.03 * k, y + 0.0008, z - 0.02 * k],
    [x - 0.024 * k, y + 0.0008, z - 0.026 * k],
    '#f4f1e8'
  )
  const slice = (h: number, t: number, color: string, w = 1): void =>
    void s.box(x, y + h * k, z, 0.034 * k * w, t * k, 0.028 * k * w, color, {top: shade(color, 1.12)})
  slice(0.001, 0.006, '#c98a4b')
  slice(0.007, 0.002, '#6fae4a', 1.12)
  slice(0.009, 0.0025, '#e89a8a', 1.04)
  slice(0.0115, 0.002, '#f6d24a', 1.06)
  slice(0.0135, 0.007, '#d9a05a')
  s.box(x + 0.012 * k, y + 0.0135 * k, z + 0.01 * k, 0.014 * k, 0.0078 * k, 0.014 * k, '#f4f1e8')
}

const mug = (s: Shape, x: number, y: number, z: number): void => {
  s.as({gloss: 0.6}, () => {
    s.cylinder(x, y, z, 0.011, 0.02, '#f7f3e4', {sides: 9, r2: 0.012, top: '#4a2a1a'})
    wire(
      s,
      [
        [x, y + 0.016, z + 0.011],
        [x, y + 0.013, z + 0.018],
        [x, y + 0.005, z + 0.011]
      ],
      0.003,
      '#f7f3e4'
    )
  })
}

/** Pełna obwódka kabiny: podłoga, sufit, tył z drzwiami */
function shell(
  s: Shape,
  o: {
    left: number
    right: number
    front: number
    back: number
    floor: number
    top: number
    wall: string
    ceiling: string
    floorColor: string
  }
): void {
  s.quad([o.back, o.floor, o.right], [o.front, o.floor, o.right], [o.front, o.floor, o.left], [o.back, o.floor, o.left], o.floorColor)
  s.quad([o.back, o.top, o.left], [o.front, o.top, o.left], [o.front, o.top, o.right], [o.back, o.top, o.right], o.ceiling)
  const f = frame([o.back, 0, 0], [1, 0, 0])
  // r tej ściany patrzy w lewo, więc a = -z
  const mid = -(o.left + o.right) / 2
  pane(s, f, mid, (o.floor + o.top) / 2, o.right - o.left, o.top - o.floor, o.wall)
  bar(s, f, mid - 0.06, mid + 0.06, o.floor, o.top - 0.035, 0.006, shade(o.wall, 0.85))
  bar(s, f, mid - 0.042, mid + 0.042, -0.05, o.top - 0.055, 0.009, '#8fb0c4')
  bar(s, f, mid + 0.044, mid + 0.052, -0.1, -0.07, 0.014, GOLD)
  // Kurtka na haczyku i gaśnica
  const coat = mid - 0.105
  bar(s, f, coat - 0.022, coat + 0.022, -0.12, 0.05, 0.022, '#e8762a')
  bar(s, f, coat - 0.023, coat + 0.023, -0.055, -0.043, 0.0235, '#f4f1c0')
  s.cylinder(o.back + 0.022, o.floor, -(mid + 0.105), 0.018, 0.09, RED, {sides: 8, r2: 0.016})
  s.cylinder(o.back + 0.022, o.floor + 0.09, -(mid + 0.105), 0.007, 0.018, DARK, {sides: 6})
}

/** Rozkład jazdy na klipsie i długopis na sznurku */
function timetable(s: Shape, f: Frame, a: number, b: number): void {
  flat(
    s,
    f,
    [
      [a - 0.026, b - 0.019],
      [a + 0.026, b - 0.017],
      [a + 0.025, b + 0.021],
      [a - 0.027, b + 0.019]
    ],
    '#8a6a3f',
    0.002
  )
  flat(
    s,
    f,
    [
      [a - 0.023, b - 0.017],
      [a + 0.023, b - 0.015],
      [a + 0.022, b + 0.017],
      [a - 0.024, b + 0.015]
    ],
    '#fbf7ea',
    0.004
  )
  for (let i = 0; i < 5; i++)
    slat(s, f, a - 0.003, b + 0.01 - i * 0.0055, 0.03 - (i % 3) * 0.006, 0.0014, 0.0045, i === 1 ? RED : '#5a6070')
  slat(s, f, a, b + 0.0185, 0.016, 0.005, 0.008, STEEL)
}

/** Kabina z blachy: dwie szyby, seledynowy pulpit, zegary jak talerze, koło nastawnika */
function classic(v: Vehicle, zc: number): Room {
  const s = new Shape().look({season: 'czysty', gloss: 0.25, neon: 0.035})
  const moves: Move[] = []
  const paint = '#7fa894'
  const panel = '#5d8a78'
  const [left, right] = [zc - 0.235, zc + 0.235]
  const [front, back, floor, top] = [0.215, -0.17, -0.3, 0.125]
  shell(s, {left, right, front, back, floor, top, wall: paint, ceiling: '#e9e4d2', floorColor: '#5b4a3c'})
  const face = frame([front, 0, 0], [-1, 0, 0])
  const [o0, o1] = [-0.05, 0.088]
  const post = zc
  wall(
    s,
    face,
    [left, right],
    [floor, top],
    [
      [left + 0.02, post - 0.009],
      [post + 0.009, right - 0.02]
    ],
    [o0, o1],
    paint,
    {trim: '#26282e'}
  )
  const rightWall = frame([0, 0, right], [0, 0, -1])
  const leftWall = frame([0, 0, left], [0, 0, 1])
  wall(s, rightWall, [-front, -back], [floor, top], [[-0.165, 0.05]], [-0.055, 0.08], paint, {trim: '#26282e'})
  wall(s, leftWall, [back, front], [floor, top], [[-0.05, 0.165]], [-0.055, 0.08], paint, {trim: '#26282e'})

  // Pulpit: pochyła płyta z zegarami i półka
  const [x0, y0, x1, y1] = [front - 0.012, -0.056, 0.128, -0.106]
  s.quad([x1, y1, left], [x1, y1, right], [x0, y0, right], [x0, y0, left], panel)
  s.quad([x1, y1 - 0.02, left], [x1, y1 - 0.02, right], [x1, y1, right], [x1, y1, left], shade(panel, 0.7))
  s.quad([x1 + 0.03, floor, left], [x1 + 0.03, floor, right], [x1, y1 - 0.02, right], [x1, y1 - 0.02, left], shade(panel, 0.55))
  const desk = frame([(x0 + x1) / 2, (y0 + y1) / 2, 0], [-(y0 - y1), x0 - x1, 0], [1, 0, 0])
  // Na pulpicie: a rośnie w prawo, b od siebie
  const spot = (a: number, b: number): Frame => ({...desk, o: place(desk, a, b)})
  const clocks = [
    [-0.052, 0.004, 0.0235, 'predkosc'],
    [0.004, 0.008, 0.0185, 'cisnienie'],
    [-0.105, 0.01, 0.0165, 'drzaca']
  ] as const
  for (const [a, b, r, kind] of clocks) {
    const g = spot(a, b)
    gauge(s, g, r, {red: kind !== 'predkosc'})
    moves.push({kind, f: g, shape: needle(r), ...DIAL})
  }
  // Lampki i pstryczki
  for (let i = 0; i < 6; i++) {
    const g = spot(-0.145 - (i % 3) * 0.017, 0.012 - Math.floor(i / 3) * 0.02)
    s.as({neon: i % 4 === 1 ? 0.7 : 0.25, gloss: 0.8}, () =>
      drum(s, g, 0.0052, 0.004, 7, IRON, ['#ff4a3a', '#5fe07a', '#ffc23a'][i % 3]!, 0, 0.0042)
    )
  }
  for (let i = 0; i < 5; i++) {
    const g = spot(0.046 + i * 0.012, 0.018)
    slat(s, g, 0, 0, 0.006, 0.009, 0.0025, '#23252b')
    beam(s, place(g, 0, 0, 0.002), place(g, 0, i % 2 ? 0.004 : -0.004, 0.011), 0.003, STEEL)
  }
  // Nastawnik jak kierownica i hamulec na słupku
  const helm = frame([0.118, -0.088, -0.024], [-0.35, 1, 0], [1, 0, 0])
  beam(s, [0.128, floor, -0.024], place(helm, 0, 0, -0.002), 0.018, IRON, 6)
  const wheel = new Shape().look({season: 'czysty', gloss: 0.6})
  donut(wheel, 0, 0, 0, 0.035, 0.0045, ['#2b2d34', '#3a3d46'], 12)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    beam(wheel, [0, 0, 0], [Math.cos(a) * 0.034, 0, Math.sin(a) * 0.034], 0.006, STEEL, 4)
  }
  wheel.cylinder(0, -0.004, 0, 0.009, 0.01, GOLD, {sides: 7})
  wheel.cylinder(0.034, 0.002, 0, 0.0055, 0.018, '#c2362c', {sides: 7})
  moves.push({kind: 'nastawnik', f: helm, shape: lying(wheel), from: 1.6, to: -2.2})
  const brake = frame([0.122, -0.094, 0.078], [-0.2, 1, 0], [1, 0, 0])
  s.as({gloss: 0.8}, () => drum(s, {...brake, o: place(brake, 0, 0, -0.022)}, 0.0125, 0.022, 8, GOLD, '#ffce5a'))
  const lever = new Shape().look({season: 'czysty', gloss: 0.8})
  beam(lever, [0, 0.004, 0], [0, 0.008, 0.036], 0.0055, STEEL, 5)
  lever.cylinder(0, 0.002, 0.038, 0.0048, 0.014, '#23252b', {sides: 7})
  moves.push({kind: 'hamulec', f: brake, shape: lying(lever), from: 0.7, to: -0.5})

  // Rzeczy, bez których się nie jeździ
  thermos(s, 0.187, -0.058, zc - 0.055)
  sandwich(s, 0.152, -0.087, zc - 0.115)
  timetable(s, spot(0.088, -0.014), 0, 0)
  icon(s, face, post + 0.042, o0 + 0.03, 0.85)
  phone(s, [0.205, 0.03, right - 0.006])
  visor(s, front - 0.014, o1, post + 0.012, right - 0.022, '#3f6a5a')
  bulb(s, 0.05, top, zc)
  if (v.look.body !== 'tramwaj-kanciasty') fan(s, [0.2, 0.062, left + 0.05])
  moves.push({kind: 'choinka', f: frame([front - 0.02, o1 + 0.004, post - 0.035], [-1, 0, 0]), shape: freshener(), from: -1, to: 1})
  addWipers(moves, front + 0.004, o0, [(post + right) / 2, (left + post) / 2], 0.105)
  return {shape: s, moves}
}

/** Koła i dźwignie rysuję leżąc na ziemi (góra to oś Y), a obracają się wokół osi Z układu */
export function lying(s: Shape): Shape {
  // (x, y, z) -> (x, -z, y)
  return new Shape().place(s, new Matrix4().makeRotationX(Math.PI / 2))
}

function phone(s: Shape, [x, y, z]: Vec): void {
  s.box(x - 0.012, y - 0.03, z - 0.004, 0.022, 0.056, 0.01, '#2b2d34')
  s.box(x - 0.012, y - 0.026, z - 0.014, 0.01, 0.048, 0.012, '#3a3d46', {top: '#565b66', bottom: true})
  const cord: Vec[] = Array.from({length: 7}, (_, i): Vec => [
    x - 0.012 + (i % 2 ? 0.004 : -0.004),
    y - 0.026 - i * 0.012,
    z - 0.014 - (i % 2) * 0.004
  ])
  wire(s, cord, 0.0028, '#23252b')
}

function visor(s: Shape, x: number, y: number, z0: number, z1: number, color: string): void {
  s.quad([x - 0.004, y - 0.026, z0], [x - 0.004, y - 0.026, z1], [x + 0.004, y + 0.002, z1], [x + 0.004, y + 0.002, z0], color)
  s.box(x - 0.004, y - 0.0275, (z0 + z1) / 2, 0.003, 0.0025, z1 - z0, shade(color, 0.6), {bottom: true})
}

function bulb(s: Shape, x: number, y: number, z: number): void {
  s.box(x, y - 0.006, z, 0.05, 0.006, 0.09, '#d9d4c4', {bottom: true})
  s.as({neon: 0.3}, () => s.box(x, y - 0.0085, z, 0.042, 0.0035, 0.08, '#fff6dc', {bottom: true}))
}

/** Wiatraczek w drucianym koszyku */
function fan(s: Shape, at: Vec): void {
  const f = frame(at, [-1, -0.2, 0.35])
  beam(s, place(f, 0, 0, -0.006), place(f, 0, 0.03, -0.016), 0.005, IRON)
  s.as({gloss: 0.8}, () => {
    for (let i = 0; i < 10; i++) {
      const [p, q] = [circle(0.021, 10)[i]!, circle(0.021, 10)[(i + 1) % 10]!]
      beam(s, place(f, ...p, 0.006), place(f, ...q, 0.006), 0.002, STEEL)
      if (i % 2) beam(s, place(f, 0, 0, 0.012), place(f, ...p, 0.006), 0.0015, STEEL)
    }
  })
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2
    flat(
      s,
      f,
      [
        [0, 0],
        [Math.cos(a) * 0.018, Math.sin(a) * 0.018],
        [Math.cos(a + 0.8) * 0.018, Math.sin(a + 0.8) * 0.018]
      ],
      '#5fa8c4',
      0.003
    )
  }
  drum(s, f, 0.004, 0.008, 6, IRON, GOLD)
}

export function addWipers(moves: Move[], x: number, y: number, zs: readonly number[], l: number): void {
  for (const z of zs) {
    const s = new Shape().look({season: 'czysty'})
    beam(s, [0, 0, 0], [0, l * 0.55, 0], 0.0032, '#1d1f24')
    beam(s, [0, l * 0.25, 0.001], [0, l, 0.001], 0.0044, '#1d1f24')
    // Od strony kabiny widać ją przez szybę, więc płaszczyzna patrzy do środka
    moves.push({kind: 'wycieraczka', f: frame([x, y - 0.004, z], [-1, 0, 0]), shape: s, from: 1.48, to: -0.55})
  }
}

/** Nowa kabina: panorama, ekrany i jedna dźwignia */
function sleek(v: Vehicle, zc: number): Room {
  const s = new Shape().look({season: 'czysty', gloss: 0.3, neon: 0.035})
  const moves: Move[] = []
  const {accent} = v.look.colors
  const glow = luminance(accent) > 0.25 && accent !== '#ffffff' ? accent : '#4fc0d8'
  const paint = '#d5d9dc'
  const dark = '#2c3038'
  const [left, right] = [zc - 0.23, zc + 0.23]
  const [front, back, floor, top] = [0.3, -0.17, -0.3, 0.115]
  shell(s, {left, right, front: 0.19, back, floor, top, wall: paint, ceiling: '#eceeee', floorColor: '#4a4f58'})
  // Pochyła szyba na całą szerokość, słupki po bokach i belka u góry
  const sill: Vec = [front, -0.062, 0]
  const head: Vec = [0.185, 0.082, 0]
  const slope = frame([(sill[0] + head[0]) / 2, (sill[1] + head[1]) / 2, 0], [-(head[1] - sill[1]), -(sill[0] - head[0]), 0])
  const long = Math.hypot(sill[0] - head[0], head[1] - sill[1])
  for (const z of [left + 0.01, right - 0.01]) bar(s, slope, z - 0.013, z + 0.013, -long / 2 - 0.02, long / 2 + 0.03, 0.012, dark)
  bar(s, slope, left, right, long / 2 - 0.004, long / 2 + 0.05, 0.012, dark)
  s.quad([head[0], top, left], [0.15, top, left], [0.15, top, right], [head[0], top, right], '#eceeee')
  for (const [z, way] of [
    [right, -1],
    [left, 1]
  ] as const) {
    const f = frame([0, 0, z], [0, 0, way])
    // Trójkątne okienko i boczna szyba, przedzielone słupkiem
    const at = (x: number): number => (way > 0 ? x : -x)
    const span = (x0: number, x1: number): [number, number] => (way > 0 ? [x0, x1] : [-x1, -x0])
    wall(s, f, span(back, 0.17), [floor, top], [span(-0.05, 0.14)], [-0.062, 0.078], paint, {trim: dark})
    const p = (x: number, y: number): [number, number] => [at(x), y]
    const low: [number, number][] = [p(0.17, floor), p(front, floor), p(front, -0.062), p(0.17, -0.062)]
    flat(s, f, way > 0 ? low : [...low].reverse(), paint, 0.004)
  }
  // Pulpit w podkowę: miękki brzeg i świecąca kreska
  const rim: [number, number][] = []
  for (let i = 0; i <= 10; i++) {
    const z = left + ((right - left) * i) / 10
    const u = Math.abs((z - 0) / 0.24)
    rim.push([0.135 - Math.min(1, u) ** 2 * 0.05, z])
  }
  for (let i = 0; i < 10; i++) {
    const [[xa, za], [xb, zb]] = [rim[i]!, rim[i + 1]!]
    s.quad([xa, -0.112, za], [xb, -0.112, zb], [0.215, -0.078, zb], [0.215, -0.078, za], dark)
    s.quad([0.215, -0.078, za], [0.215, -0.078, zb], [front, -0.064, zb], [front, -0.064, za], shade(dark, 0.8))
    s.quad([xa, -0.13, za], [xb, -0.13, zb], [xb, -0.112, zb], [xa, -0.112, za], '#8b919b')
    s.quad([xa + 0.03, floor, za], [xb + 0.03, floor, zb], [xb, -0.13, zb], [xa, -0.13, za], shade(paint, 0.8))
    s.as({neon: 0.55}, () =>
      s.quad([xa - 0.0005, -0.119, za], [xb - 0.0005, -0.119, zb], [xb - 0.0005, -0.1165, zb], [xa - 0.0005, -0.1165, za], glow)
    )
  }
  // Trzy ekrany pod daszkiem
  const screen = (z: number, w: number, draw: (f: Frame) => void): void => {
    const f = frame([0.215, -0.068, z], [-1, 0.75, -z * 0.8])
    s.as({gloss: 0.8}, () => bar(s, {...f, o: place(f, 0, 0, -0.008)}, -w / 2 - 0.005, w / 2 + 0.005, -0.03, 0.03, 0.007, '#15171c'))
    s.as({neon: 0.18}, () => pane(s, f, 0, 0, w, 0.05, '#17324a', 0.0008))
    s.as({neon: 0.5}, () => draw(f))
  }
  screen(0, 0.078, f => {
    // Prędkościomierz: łuk kresek i cyfry ukryte pod wskazówką
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * 1.15 - (i / 12) * Math.PI * 1.3
      const [c, q] = [Math.cos(a), Math.sin(a)]
      const o = 0.0205
      flat(
        s,
        f,
        [
          [c * o * 0.82 + q * 0.0009, q * o * 0.82 - c * 0.0009 - 0.002],
          [c * o + q * 0.0009, q * o - c * 0.0009 - 0.002],
          [c * o - q * 0.0009, q * o + c * 0.0009 - 0.002],
          [c * o * 0.82 - q * 0.0009, q * o * 0.82 + c * 0.0009 - 0.002]
        ],
        i > 9 ? '#ff6a4a' : '#e8f6ff',
        0.0016
      )
    }
    for (const [a, h, color] of [
      [-0.031, 0.03, '#5fe07a'],
      [0.031, 0.02, '#ffc23a']
    ] as const)
      pane(s, f, a, h / 2 - 0.019, 0.006, h, color, 0.0016)
    moves.push({
      kind: 'predkosc',
      f: {...f, o: place(f, 0, -0.002, 0.001)},
      shape: needle(0.018, '#ffffff'),
      from: Math.PI * 0.65,
      to: -Math.PI * 0.65
    })
  })
  screen(-0.092, 0.062, f => {
    // Mapa trasy: kreska z przystankami
    slat(s, f, 0, 0.004, 0.05, 0.0016, 0.0016, '#7fd0ff')
    for (let i = 0; i < 5; i++)
      flat(s, f, circle(i === 2 ? 0.0042 : 0.0026, 7, -0.022 + i * 0.011, 0.004), i === 2 ? '#ffc23a' : '#e8f6ff', 0.0022)
    for (let i = 0; i < 3; i++) pane(s, f, -0.006 - i * 0.003, -0.008 - i * 0.005, 0.032 - i * 0.006, 0.0018, '#8fb8d0', 0.0016)
  })
  screen(0.092, 0.062, f => {
    for (let i = 0; i < 7; i++)
      pane(
        s,
        f,
        -0.021 + i * 0.007,
        -0.016 + (hash(i, 5) % 20) / 2000,
        0.0046,
        0.012 + (hash(i, 5) % 20) / 1000,
        i === 5 ? '#ffc23a' : '#5fe0a0',
        0.0016
      )
    slat(s, f, 0, 0.019, 0.046, 0.0014, 0.0014, '#e8f6ff')
  })
  // Zadajnik jazdy po prawej, hamulec po lewej: chodzą w przód i w tył
  for (const [z, kind, color] of [
    [0.062, 'nastawnik', glow],
    [-0.062, 'hamulec', RED]
  ] as const) {
    s.box(0.155, -0.105, z, 0.05, 0.012, 0.022, '#15171c', {taper: 0.85})
    const f = frame([0.155, -0.098, z], [0, 0, 1])
    const lever = new Shape().look({season: 'czysty', gloss: 0.7})
    beam(lever, [0, 0, 0], [0, 0.03, 0], 0.006, STEEL, 5)
    lever.box(0, 0.026, 0, 0.013, 0.014, 0.02, '#15171c', {top: color, taper: 0.9, bottom: true})
    moves.push({kind, f, shape: lever, from: kind === 'nastawnik' ? 0.55 : -0.5, to: kind === 'nastawnik' ? -0.6 : 0.35})
  }
  for (let i = 0; i < 8; i++) {
    const x = 0.17 - (i % 2) * 0.014
    const z = (i < 4 ? -1 : 1) * (0.115 + ((i % 4) >> 1) * 0.016)
    s.as({neon: i % 3 ? 0.2 : 0.6}, () =>
      s.box(x, -0.098 + (x - 0.135) * 0.4, z, 0.009, 0.005, 0.01, ['#5fe07a', '#ff5a4a', '#ffc23a', '#7fd0ff'][i % 4]!)
    )
  }
  mug(s, 0.232, -0.076, zc - 0.075)
  sandwich(s, 0.247, -0.074, zc + 0.155, 0.95)
  icon(s, slope, left + 0.05, long / 2 + 0.018, 0.75)
  bulb(s, 0.03, top, zc)
  s.box(0.17, 0.078, zc, 0.02, 0.02, 0.05, dark, {bottom: true})
  s.as({neon: 0.6}, () => s.box(0.1595, 0.083, zc, 0.001, 0.008, 0.03, '#5fe07a'))
  moves.push({kind: 'choinka', f: frame([0.178, 0.077, left + 0.09], [-1, 0, 0]), shape: freshener(), from: -1, to: 1})
  {
    const w = new Shape().look({season: 'czysty'})
    beam(w, [0, 0, 0], [0, 0.09, 0], 0.0042, '#1d1f24')
    beam(w, [0, 0.05, 0.001], [0, 0.155, 0.001], 0.005, '#1d1f24')
    moves.push({kind: 'wycieraczka', f: {...slope, o: place(slope, zc, -long / 2 + 0.004, -0.004)}, shape: w, from: 1.35, to: -1.2})
  }
  return {shape: s, moves}
}

/** Pomost starego tramwaju: drewno, mosiężny nastawnik z korbą i sznurek od dzwonka */
function vintage(v: Vehicle, zc: number): Room {
  const s = new Shape().look({season: 'czysty', gloss: 0.45, neon: 0.035})
  const moves: Move[] = []
  const wood = '#8a5a32'
  const paint = v.look.colors.body
  const [left, right] = [zc - 0.205, zc + 0.205]
  const [front, back, floor, top] = [0.2, -0.16, -0.28, 0.12]
  shell(s, {left, right, front, back, floor, top, wall: wood, ceiling: luminance(paint) > 0.5 ? paint : '#efe6cc', floorColor: '#6b4a30'})
  const face = frame([front, 0, 0], [-1, 0, 0])
  const [o0, o1] = [-0.07, 0.082]
  wall(
    s,
    face,
    [left, right],
    [floor, top],
    [
      [left + 0.016, zc - 0.066],
      [zc - 0.052, zc + 0.052],
      [zc + 0.066, right - 0.016]
    ],
    [o0, o1],
    wood,
    {trim: '#5e3a1e'}
  )
  wall(s, frame([0, 0, right], [0, 0, -1]), [-front, -back], [floor, top], [[-0.18, 0.06]], [-0.07, 0.078], wood, {trim: '#5e3a1e'})
  wall(s, frame([0, 0, left], [0, 0, 1]), [back, front], [floor, top], [[-0.06, 0.18]], [-0.07, 0.078], wood, {trim: '#5e3a1e'})
  // Nastawnik: żeliwny walec z mosiężną pokrywą i korbą
  const cz = -0.052
  s.cylinder(0.135, floor, cz, 0.034, 0.18, '#2f3b36', {sides: 10})
  s.as({gloss: 0.9}, () => {
    s.cylinder(0.135, floor + 0.18, cz, 0.037, 0.012, '#d9a53a', {sides: 12, top: '#f2c65a'})
    for (let i = 0; i < 9; i++) {
      const a = 0.4 + (i / 8) * 4.4
      s.box(0.135 + Math.cos(a) * 0.029, floor + 0.192, cz + Math.sin(a) * 0.029, 0.004, 0.0024, 0.004, '#5e3a1e')
    }
  })
  const crank = new Shape().look({season: 'czysty', gloss: 0.9})
  crank.cylinder(0, 0, 0, 0.009, 0.01, '#d9a53a', {sides: 8, top: '#ffe08a'})
  beam(crank, [0, 0.007, 0], [0.034, 0.012, 0], 0.007, '#d9a53a', 5)
  crank.cylinder(0.034, 0.008, 0, 0.0065, 0.026, '#3a2418', {sides: 8, r2: 0.0075, top: '#5e3a1e'})
  moves.push({kind: 'nastawnik', f: frame([0.135, floor + 0.192, cz], [0, 1, 0], [1, 0, 0]), shape: lying(crank), from: 2.4, to: -1.7})
  // Korba hamulca postojowego
  beam(s, [0.14, floor, 0.075], [0.14, -0.098, 0.075], 0.013, '#2b2d34', 6)
  const hand = new Shape().look({season: 'czysty', gloss: 0.8})
  donut(hand, 0, 0, 0, 0.03, 0.004, ['#d9a53a', '#e8b84a'], 12)
  for (let i = 0; i < 3; i++) beam(hand, [0, 0, 0], [Math.cos(i * 2.09) * 0.029, 0, Math.sin(i * 2.09) * 0.029], 0.005, '#d9a53a')
  moves.push({kind: 'hamulec', f: frame([0.14, -0.096, 0.075], [-0.25, 1, 0], [1, 0, 0]), shape: lying(hand), from: 0.9, to: -1.4})
  // Dwa zegary na belce i sznurek od dzwonka
  for (const [z, r, kind] of [
    [0.03, 0.0185, 'predkosc'],
    [-0.014, 0.0145, 'cisnienie']
  ] as const) {
    const f = frame([front - 0.014, -0.0935, z], [-1, 0.35, 0])
    gauge(s, f, r, {rim: '#d9a53a', red: kind === 'cisnienie'})
    moves.push({kind, f, shape: needle(r, '#23252b'), ...DIAL})
  }
  wire(
    s,
    [
      [back, 0.1, zc - 0.05],
      [0.05, 0.088, zc - 0.05],
      [0.16, 0.1, zc - 0.05]
    ],
    0.003,
    '#e8d9b0'
  )
  wire(
    s,
    [
      [0.05, 0.088, zc - 0.05],
      [0.05, 0.045, zc - 0.05]
    ],
    0.003,
    '#e8d9b0'
  )
  s.ico(0.05, 0.04, zc - 0.05, 0.006, RED)
  s.box(0.192, -0.085, zc - 0.13, 0.03, 0.008, 0.12, shade(wood, 1.2), {bottom: true})
  thermos(s, 0.188, -0.077, zc - 0.165, 0.9)
  sandwich(s, 0.184, -0.077, zc - 0.115, 0.85)
  icon(s, face, zc + 0.059, o1 + 0.019, 0.75)
  for (const [z, text] of [[zc, 'NIE ROZMAWIAĆ']] as const) {
    const f = frame([front - 0.0135, o1 + 0.02, z], [-1, 0, 0])
    pane(s, f, 0, 0, 0.082, 0.013, '#f4ead0', 0.001)
    write(s, f, text, 0.0068, '#7a2a22', {lift: 0.002, bold: 1})
  }
  bulb(s, 0.02, top, zc)
  moves.push({kind: 'choinka', f: frame([front - 0.02, o1, zc - 0.059], [-1, 0, 0]), shape: freshener(), from: -1, to: 1})
  addWipers(moves, front + 0.004, o0, [zc], 0.1)
  return {shape: s, moves}
}

/** Budka parowozu: ściana kotła z zegarami, zaworami i ogniem, a obok okienko wzdłuż kotła */
function footplate(v: Vehicle, zc: number): Room {
  const s = new Shape().look({season: 'czysty', gloss: 0.35, neon: 0.035})
  const moves: Move[] = []
  const paint = '#8f9c74'
  const [left, right] = [zc - 0.218, zc + 0.218]
  const [front, back, floor, top] = [0.173, -0.09, v.look.length < 1.3 ? -0.215 : -0.245, 0.08]
  const color = '#5b4636'
  s.quad([back, floor, right], [front, floor, right], [front, floor, left], [back, floor, left], color)
  for (let i = 1; i < 6; i++)
    s.box((front + back) / 2, floor, left + ((right - left) * i) / 6, front - back, 0.0015, 0.003, shade(color, 0.6))
  const face = frame([front, 0, 0], [-1, 0, 0])
  const [o0, o1] = [-0.04, 0.068]
  wall(
    s,
    face,
    [left, right],
    [floor, top],
    [
      [left + 0.016, left + 0.106],
      [-0.056, right - 0.012]
    ],
    [o0, o1],
    paint,
    {trim: '#c9a23a', t: 0.008}
  )
  for (const [z, way] of [
    [right, -1],
    [left, 1]
  ] as const) {
    const f = frame([0, 0, z], [0, 0, way])
    const span = (x0: number, x1: number): [number, number] => (way > 0 ? [x0, x1] : [-x1, -x0])
    wall(s, f, span(back, front), [floor, top], [span(-0.07, 0.14)], [-0.085, 0.064], paint, {trim: '#c9a23a', t: 0.008})
    s.box(0.035, -0.091, z + way * 0.006, 0.21, 0.009, 0.026, '#8a5a32', {top: '#b07a48', bottom: true})
  }
  // Dach od spodu: łuk z desek
  const n = 8
  for (let i = 0; i < n; i++) {
    const at = (k: number): Vec => {
      const u = -1 + (2 * k) / n
      return [0, top + (1 - u * u) * 0.055, zc + u * (right - zc)]
    }
    const [a, b] = [at(i), at(i + 1)]
    s.quad([back - 0.03, a[1], a[2]], [front, a[1], a[2]], [front, b[1], b[2]], [back - 0.03, b[1], b[2]], i % 2 ? '#a8794a' : '#9a6c40')
    s.quad([front, top - 0.002, a[2]], [front, top - 0.002, b[2]], [front, b[1], b[2]], [front, a[1], a[2]], paint)
  }
  // Ściana kotła
  const by = -0.105
  const boiler = frame([front - 0.004, by, zc], [-1, 0, 0])
  s.look({gloss: 0.55})
  turned(
    s,
    boiler,
    [
      [0.128, 0],
      [0.126, 0.03],
      [0.108, 0.038],
      [0, 0.04]
    ],
    14,
    ['#2f323b', '#4a4e59', '#3a3d47']
  )
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2
    s.ico(front - 0.004 - 0.036, by + Math.sin(a) * 0.116, zc + Math.cos(a) * 0.116, 0.0045, '#8b919b')
  }
  // Drzwiczki paleniska i żar, który pulsuje
  const door: Vec = [front - 0.045, by - 0.055, zc]
  const mouth = frame(door, [-1, 0, 0])
  drum(s, mouth, 0.04, 0.008, 10, '#5a5e6a', '#1a1210')
  moves.push({kind: 'zar', f: {...mouth, o: place(mouth, 0, 0, 0.0085)}, shape: ember(), from: 0.85, to: 1})
  s.as({gloss: 0.4}, () => {
    const leaf = {...mouth, o: place(mouth, -0.05, 0, 0.012)}
    bar(s, leaf, -0.018, 0.016, -0.034, 0.034, 0.006, '#4a4e59')
    beam(s, place(leaf, 0.008, 0, 0.006), place(leaf, -0.012, 0.024, 0.014), 0.005, GOLD)
  })
  s.look({gloss: 0.85})
  // Zegary na mosiądzu
  for (const [a, b, r, kind] of [
    [-0.052, 0.05, 0.021, 'drzaca'],
    [0.004, 0.072, 0.0245, 'cisnienie'],
    [0.106, 0.077, 0.0215, 'predkosc']
  ] as const) {
    const f = frame(place(boiler, a, b, 0.048), [-1, 0.12, 0])
    gauge(s, f, r, {rim: '#d9a53a', red: kind !== 'predkosc'})
    moves.push({kind, f, shape: needle(r, '#23252b'), ...DIAL})
    wire(
      s,
      [place(boiler, a, b - r, 0.046), place(boiler, a * 0.8, b - r - 0.02, 0.05), place(boiler, a * 0.8, 0, 0.042)],
      0.005,
      '#b5713a',
      5
    )
  }
  // Wodowskaz: szklana rurka
  s.as({neon: 0.2}, () => s.cylinder(...place(boiler, -0.088, -0.03, 0.05), 0.0042, 0.03, '#7fd0e8', {sides: 6}))
  s.cylinder(...place(boiler, -0.088, 0, 0.05), 0.0042, 0.028, '#e8f6fb', {sides: 6})
  for (const b of [-0.034, 0.028]) s.ico(...place(boiler, -0.088, b, 0.05), 0.0075, GOLD)
  // Rury i pokrętła
  for (const [a, b, r, c] of [
    [0.06, 0.012, 0.0135, RED],
    [0.088, -0.03, 0.011, RED],
    [-0.03, 0.006, 0.01, '#2f6fb0'],
    [0.02, 0.012, 0.0095, '#3f9a5a']
  ] as const) {
    const f = frame(place(boiler, a, b, 0.056), [-1, 0, 0])
    beam(s, place(boiler, a, b, 0.036), place(boiler, a, b, 0.056), 0.006, '#b5713a', 5)
    for (let i = 0; i < 8; i++) beam(s, place(f, ...circle(r, 8)[i]!), place(f, ...circle(r, 8)[(i + 1) % 8]!), 0.0042, c, 4)
    for (const [p, q] of [
      [0, 4],
      [2, 6]
    ] as const)
      beam(s, place(f, ...circle(r, 8)[p]!), place(f, ...circle(r, 8)[q]!), 0.003, c)
  }
  wire(
    s,
    [place(boiler, 0.13, -0.09, 0.02), place(boiler, 0.125, 0.03, 0.02), place(boiler, 0.08, 0.1, 0.02), place(boiler, -0.06, 0.105, 0.02)],
    0.007,
    '#b5713a',
    5
  )
  // Przepustnica: długa dźwignia z czerwonym uchwytem, w zasięgu lewej ręki
  const lever = new Shape().look({season: 'czysty', gloss: 0.9})
  beam(lever, [0, 0, 0], [0.105, 0.012, 0], 0.0075, STEEL, 5)
  beam(lever, [0.088, 0.01, 0], [0.128, 0.0145, 0], 0.012, RED, 6)
  lever.ico(0, 0, 0.002, 0.011, GOLD)
  moves.push({kind: 'nastawnik', f: frame(place(boiler, 0.012, 0.034, 0.066), [-1, 0, 0]), shape: lever, from: -0.75, to: 0.45})
  const valve = new Shape().look({season: 'czysty', gloss: 0.9})
  beam(valve, [0, 0, 0], [-0.034, 0.004, 0], 0.006, '#d9a53a', 5)
  valve.ico(-0.036, 0.004, 0, 0.0075, '#23252b')
  beam(s, [front - 0.03, floor, 0.045], [front - 0.03, -0.075, 0.045], 0.011, '#b5713a', 6)
  drum(s, frame([front - 0.034, -0.07, 0.045], [-1, 0.3, 0]), 0.012, 0.01, 9, '#d9a53a', '#ffce5a')
  moves.push({kind: 'hamulec', f: frame([front - 0.047, -0.067, 0.045], [-1, 0.3, 0]), shape: valve, from: -0.7, to: 0.8})
  // Śniadanie grzeje się na kotle, łopata czeka pod ścianą
  s.look({gloss: 0.3})
  s.box(front - 0.028, by + 0.115, zc - 0.035, 0.045, 0.006, 0.1, '#5a5e6a', {bottom: true})
  thermos(s, front - 0.026, by + 0.121, zc - 0.068, 0.85)
  sandwich(s, front - 0.03, by + 0.121, zc - 0.025, 0.7)
  beam(s, [-0.02, floor + 0.01, left + 0.03], [0.06, -0.03, left + 0.02], 0.008, '#a8794a', 5)
  s.box(-0.035, floor + 0.002, left + 0.035, 0.05, 0.01, 0.05, STEEL, {taper: 0.8})
  icon(s, face, right - 0.026 - 0.05, o1 + 0.012, 0.62)
  bulb(s, -0.03, top + 0.052, zc)
  moves.push({kind: 'choinka', f: frame([front - 0.014, o1 + 0.002, -0.047], [-1, 0, 0]), shape: freshener(), from: -1, to: 1})
  return {shape: s, moves}
}

function ember(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 1})
  const f = frame([0, 0, 0], [0, 0, 1])
  flat(s, f, circle(0.031, 9), '#e8481a', 0)
  flat(s, f, circle(0.022, 8, 0.002, -0.004), '#ff8a2a', 0.001)
  flat(s, f, circle(0.012, 7, -0.003, -0.008), '#ffd85a', 0.002)
  return s
}

const FUR = ['#d0702f', '#9a6a42', '#a3a5b3', '#e6d8c4', '#c79a5e'] as const
const COATS = ['#c2414a', '#3f73b0', '#4f9a64', '#e0a83a', '#8a66b8'] as const

/** Ktoś na siedzeniu, od pasa w górę, przodem do `way` */
export function sitter(s: Shape, x: number, y: number, z: number, way: number, seed: number): void {
  const h = hash(seed, 23)
  const fur = FUR[h % FUR.length]!
  const coat = COATS[(h >>> 5) % COATS.length]!
  s.as({gloss: 0}, () => {
    s.box(x, y, z, 0.075, 0.1, 0.1, coat, {taper: 0.8})
    const hy = y + 0.142
    s.ico(x, hy, z, 0.05, [fur, shade(fur, 1.1)])
    s.box(x + way * 0.044, hy - 0.022, z, 0.032, 0.024, 0.034, shade(fur, 1.45), {taper: 0.75, bottom: true})
    s.box(x + way * 0.06, hy - 0.004, z, 0.01, 0.01, 0.012, '#2a2024')
    for (const e of [1, -1]) {
      s.box(x + way * 0.041, hy + 0.002, z + e * 0.021, 0.01, 0.015, 0.01, '#1d1a20')
      s.box(x - way * 0.008, hy + 0.034, z + e * 0.03, 0.018, (h >>> 9) % 3 ? 0.03 : 0.065, 0.02, shade(fur, 0.85), {taper: 0.4})
    }
  })
}

/** Przedział przy oknie: oko pasażera w zerze, okno po prawej. `mirror` sadza po drugiej stronie. */
function compartment(v: Vehicle, folk: number, seed: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.12, neon: 0.065})
  const {look} = v
  const old = look.body === 'kibel' || look.pattern === 'gladki' || look.pattern === 'pas' || look.body === 'tramwaj-stary'
  const warm = ['wagon-boazeria', 'wagon-ci28', 'luxtorpeda'].includes(v.id) || look.body === 'tramwaj-stary'
  const paint = warm ? '#a8703d' : old ? '#d8cfae' : '#e4e7e8'
  const seat = warm
    ? '#8e2230'
    : old
      ? '#6d5a3a'
      : shade(luminance(look.colors.accent) > 0.75 ? look.colors.body : look.colors.accent, 0.85)
  const [right, left] = [0.098, -0.362]
  const [x0, x1] = [-0.62, 0.62]
  const [floor, top] = [-0.255, 0.155]
  const mid = (left + right) / 2
  s.quad([x0, floor, right], [x1, floor, right], [x1, floor, left], [x0, floor, left], warm ? '#6b4a30' : '#6a6f78')
  s.quad([x0, top, left], [x1, top, left], [x1, top, right], [x0, top, right], '#efece2')
  // Okna co 0.2, takie same jak na zewnątrz
  const opens: [number, number][] = []
  for (let i = -3; i <= 3; i++) opens.push([i * 0.2 - 0.081 + 0.02, i * 0.2 + 0.081 + 0.02])
  const holes = opens.filter(([a, b]) => a > x0 && b < x1)
  const level = [-0.068, 0.07] as const
  wall(s, frame([0, 0, left], [0, 0, 1]), [x0, x1], [floor, top], holes, level, paint, {trim: warm ? '#6b4226' : '#8b919b'})
  wall(s, frame([0, 0, right], [0, 0, -1]), [-x1, -x0], [floor, top], holes.map(([a, b]) => [-b, -a] as const).reverse(), level, paint, {
    trim: warm ? '#6b4226' : '#8b919b'
  })
  // Ściany szczytowe z drzwiami i wyświetlaczem
  for (const [x, way] of [
    [x1, -1],
    [x0, 1]
  ] as const) {
    const f = frame([x, 0, 0], [way, 0, 0])
    const c = way < 0 ? mid : -mid
    pane(s, f, c, (floor + top) / 2, right - left, top - floor, paint)
    bar(s, f, c - 0.055, c + 0.055, floor, 0.095, 0.006, shade(paint, 0.8))
    bar(s, f, c - 0.038, c + 0.038, -0.06, 0.075, 0.009, '#8fb0c4')
    s.as({neon: 0.4}, () => pane(s, f, c, 0.122, 0.14, 0.024, '#14161a', 0.004))
  }
  // Zasłonki, półka na bagaże i świetlówka
  if (old || warm)
    for (const [z, way] of [
      [right - 0.016, -1],
      [left + 0.016, 1]
    ] as const)
      for (const [a, b] of holes)
        for (const [p, q] of [
          [a, a + 0.028],
          [b - 0.028, b]
        ] as const)
          for (let k = 0; k < 3; k++) {
            const u = p + ((q - p) * k) / 3
            const w = (q - p) / 3
            const deep = (k % 2) * 0.004 * way
            const c = warm ? (k % 2 ? '#a83a48' : '#8e2230') : k % 2 ? '#e8c87a' : '#d9b45a'
            const quad: Vec[] = [
              [u, level[0] - 0.012, z + deep],
              [u + w, level[0] - 0.012, z - deep + 0.004 * way],
              [u + w, level[1] + 0.012, z - deep + 0.004 * way],
              [u, level[1] + 0.012, z + deep]
            ]
            if (way > 0) s.quad(quad[0]!, quad[1]!, quad[2]!, quad[3]!, c)
            else s.quad(quad[1]!, quad[0]!, quad[3]!, quad[2]!, c)
          }
  for (const [z, way] of [
    [right, -1],
    [left, 1]
  ] as const) {
    for (const k of [0.02, 0.045, 0.07]) beam(s, [x0, 0.112, z + way * k], [x1, 0.112, z + way * k], 0.005, STEEL)
    for (let i = 0; i < 5; i++) beam(s, [x0 + 0.1 + i * 0.26, 0.106, z], [x0 + 0.1 + i * 0.26, 0.112, z + way * 0.075], 0.006, STEEL)
    for (let i = 0; i < 4; i++) {
      const h = hash(seed, i, way > 0 ? 1 : 2)
      if (h % 3 === 0) continue
      const c = ['#c2362c', '#3f73b0', '#8a5a32', '#4f9a64', '#e0a83a'][h % 5]!
      const x = x0 + 0.17 + i * 0.29 + (h % 7) * 0.008
      s.bevel(x, 0.115, z + way * 0.044, 0.12 + (h % 5) * 0.01, 0.034, 0.058, c, {r: 0.01, top: shade(c, 1.2), bottom: true})
      s.box(x, 0.12, z + way * 0.0755, 0.03, 0.012, 0.004, DARK)
    }
  }
  s.as({neon: 0.6}, () => s.box(0, top - 0.008, mid, x1 - x0 - 0.1, 0.006, 0.034, '#fffaf0', {bottom: true}))
  // Siedzenia: z przodu tyłem do mnie i naprzeciwko, po obu stronach przejścia
  let someone = 0
  for (let row = -2; row <= 2; row++) {
    for (const z of [right - 0.075, left + 0.075]) {
      const x = row * 0.3 + 0.02
      const mine = row === 0 && z > 0
      const way = row % 2 ? -1 : 1
      const cushion = (px: number, w: number): void => {
        s.bevel(px, floor + 0.075, z, w, 0.035, 0.128, seat, {r: 0.01, top: shade(seat, 1.18)})
        s.box(px, floor, z, 0.02, 0.075, 0.08, IRON)
      }
      cushion(x + way * 0.01, 0.11)
      const bx = x - way * 0.055
      s.bevel(bx, floor + 0.09, z, 0.032, 0.21, 0.128, seat, {r: 0.012, top: shade(seat, 1.25), edge: shade(seat, 1.1)})
      if (!old) s.bevel(bx, floor + 0.285, z, 0.03, 0.045, 0.07, shade(seat, 1.12), {r: 0.012})
      s.box(bx, floor + 0.17, z, 0.036, 0.012, 0.13, STEEL)
      if (mine || someone >= folk) continue
      if (hash(seed, row + 9, z > 0 ? 1 : 2) % 10 < 7) {
        sitter(s, x + way * 0.005, floor + 0.11, z, way, seed + row * 3 + (z > 0 ? 1 : 0))
        someone++
      }
    }
  }
  // Stolik pod oknem: termos, kubek, książka i jajko na twardo
  s.box(0.155, -0.098, right - 0.05, 0.085, 0.006, 0.08, warm ? '#8a5a32' : '#d9dcde', {top: warm ? '#b07a48' : '#f0f2f3', bottom: true})
  s.box(0.155, floor, right - 0.03, 0.012, 0.155, 0.012, STEEL)
  thermos(s, 0.178, -0.092, right - 0.03, 0.9)
  mug(s, 0.135, -0.092, right - 0.035)
  s.box(0.155, -0.092, right - 0.072, 0.036, 0.006, 0.026, '#3f73b0', {top: '#f4f1e8'})
  s.ico(0.182, -0.085, right - 0.07, 0.0075, '#fbf4e4', {squash: 1.3})
  return s
}

export const cabinFor = (v: Vehicle, eye: Vec, kind: CabKind): Room | null =>
  kind === 'otwarty'
    ? null
    : kind === 'autobus'
      ? szoferka(v, wnetrzeOf(v)!)
      : kind === 'parowoz'
        ? footplate(v, -eye[2])
        : kind === 'klasyczny'
          ? classic(v, -eye[2])
          : kind === 'tramwaj'
            ? vintage(v, -eye[2])
            : sleek(v, -eye[2])

const spin = new Quaternion()
const FORWARD = new Vector3(0, 0, 1)

/** Wnętrze kabiny, które żyje: wskazówki, dźwignie, wycieraczka, żar i choinka zapachowa */
export class Cabin {
  readonly root = new Group()
  readonly type: string
  readonly #parts: {move: Move; mesh: Mesh; rest: Quaternion}[] = []
  #throttle = 0
  #brake = 0
  #swing = 0
  #push = 0
  #wipe = 0
  #ster = 0

  constructor(v: Vehicle) {
    this.type = v.id
    this.root.rotation.order = 'YZX'
    const plan = cabOf(v)
    const room = cabinFor(v, plan.eye, plan.kind)
    if (!room) return
    const mesh = new Mesh(room.shape.build(), WORLD)
    mesh.castShadow = mesh.receiveShadow = true
    this.root.add(mesh)
    for (const move of room.moves) {
      const part = new Mesh(move.shape.build(), WORLD)
      part.position.set(...(move.f.o as [number, number, number]))
      const {r, u, n} = move.f
      part.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(...r), new Vector3(...u), new Vector3(...n)))
      part.receiveShadow = true
      this.root.add(part)
      this.#parts.push({move, mesh: part, rest: part.quaternion.clone()})
    }
  }

  /** speed i throttle w ułamku pełnych; `turn` to przyspieszenie na boki, które wychyla choinkę, a `curve` skręt kół */
  update(dt: number, speed: number, throttle: number, turn: number, curve = 0): void {
    const time = env.time.value
    const go = Math.max(0, throttle)
    const stop = throttle < 0 || (throttle === 0 && speed > 0.02) ? 1 : 0
    this.#throttle += (go - this.#throttle) * Math.min(1, dt * 9)
    this.#brake += (stop - this.#brake) * Math.min(1, dt * 7)
    this.#ster += (Math.max(-1, Math.min(1, curve * 1.6)) - this.#ster) * Math.min(1, dt * 8)
    // Wahadło: ciągnie do pionu, a łuk i szarpnięcia je rozbujają
    this.#push += (-this.#swing * 70 - this.#push * 1.6 + turn * 40 + Math.sin(time * 9) * speed * 2.4) * dt
    this.#swing = Math.max(-1.1, Math.min(1.1, this.#swing + this.#push * dt))
    const raining = env.wet.value > 0.25
    if (raining || this.#wipe % (Math.PI * 2) > 0.12) this.#wipe += dt * 4.4
    const shiver = Math.sin(time * 31) * 0.012
    for (const {move, mesh, rest} of this.#parts) {
      const {kind, from, to} = move
      if (kind === 'zar') {
        mesh.scale.setScalar(0.94 + 0.06 * Math.sin(time * 7) + 0.05 * Math.sin(time * 13) + this.#throttle * 0.06)
        continue
      }
      const k =
        kind === 'predkosc'
          ? speed + shiver * speed
          : kind === 'cisnienie'
            ? 0.62 + 0.05 * Math.sin(time * 0.4) - this.#brake * 0.16
            : kind === 'drzaca'
              ? 0.25 + this.#throttle * 0.5 + shiver
              : kind === 'nastawnik'
                ? this.#throttle
                : kind === 'hamulec'
                  ? this.#brake
                  : kind === 'wycieraczka'
                    ? 0.5 - 0.5 * Math.cos(this.#wipe)
                    : kind === 'kierownica'
                      ? 0.5 + this.#ster / 2
                      : 0
      const angle = kind === 'choinka' ? this.#swing : from + (to - from) * Math.min(1.04, Math.max(-0.02, k))
      mesh.quaternion.copy(rest).multiply(spin.setFromAxisAngle(FORWARD, angle))
    }
  }

  dispose(): void {
    for (const o of this.root.children) (o as Mesh).geometry.dispose()
  }
}

/** Wnętrze wagonu dla pasażera; side = 1 okno po prawej, -1 po lewej, a `tablica` to numer linii i cel */
export function seatRoom(v: Vehicle, side: 1 | -1, folk: number, seed: number, tablica = (v.look.sign ?? 'WYKOLEJKA').slice(0, 10)): Mesh {
  const bus = wnetrzeOf(v)
  let shape = bus ? zMiejsca(v, bus, side, folk, seed, tablica) : compartment(v, folk, seed)
  if (bus) return wnetrze(shape)
  if (side < 0) shape = new Shape().place(shape, new Matrix4().makeScale(1, 1, -1))
  // Napisy dopiero po odbiciu lustrzanym, bo inaczej po lewej stronie wagonu czytałoby się je wspak
  shape.look({season: 'czysty', neon: 0.45})
  for (const way of [1, -1] as const)
    write(shape, frame([-way * 0.62, 0.122, -0.132 * side], [way, 0, 0]), tablica, Math.min(0.014, 0.112 / textWidth(tablica)), '#ffb52e', {
      lift: 0.006
    })
  return wnetrze(shape)
}

function wnetrze(shape: Shape): Mesh {
  const mesh = new Mesh(shape.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.rotation.order = 'YZX'
  return mesh
}

/** Oczy pasażera w układzie członu */
export const seatEye = (v: Vehicle, side: 1 | -1): Vec => {
  const bus = wnetrzeOf(v)
  if (bus) return okoPasazera(v, bus, side)
  return [0, v.look.body === 'tramwaj-niski' ? 0.37 : v.look.body === 'wagon-pietrowy' ? 0.58 : 0.4, side * 0.128]
}
