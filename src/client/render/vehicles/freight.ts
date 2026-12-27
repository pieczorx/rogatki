import type {Vehicle} from '../../../shared/catalog/types.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {graffiti} from './coaches.ts'
import {flatEnd, Hull, type Profile} from './hull.ts'
import {write} from './letters.ts'
import {decorate, has, type Part, skinOf} from './livery.ts'
import {against, axle, beam, bogie, buffers, cooler, DARK, flag, FRAME, frame, STEEL} from './parts.ts'
import {LV} from './profiles.ts'

const FLOOR = 0.17
const long = (p: Part): boolean => p.h >= 0.6

function chassis(s: Shape, p: Part, color: string): void {
  const l = p.h - 0.055
  for (const end of [1, -1] as const) {
    s.box(end * (l - 0.012), 0.1, 0, 0.028, 0.08, 0.44, shade(color, 0.7))
    if (p.n === 1 || (end > 0 ? p.i === 0 : p.i === p.n - 1)) buffers(s, end * p.h, end, {y: 0.14, reach: 0.06})
    else s.box(end * (p.h - 0.03), 0.11, 0, 0.06, 0.04, 0.05, FRAME)
  }
  s.box(0, 0.115, 0, 2 * l, 0.05, 0.3, FRAME)
  if (long(p)) for (const x of [p.h - 0.28, 0.28 - p.h]) bogie(s, x, {base: 0.2})
  else for (const x of [p.h - 0.3, 0.3 - p.h]) axle(s, x, {r: 0.07})
}

/** Ściana z grubością: zewnętrzna, wewnętrzna i górny brzeg */
function sideWall(
  s: Shape,
  x0: number,
  x1: number,
  z: number,
  y0: number,
  y1: number,
  color: string,
  inside: string,
  rim: string,
  lean = 0
): void {
  const t = 0.018
  for (const side of [1, -1]) {
    const o0: Vec = [x0, y0, side * (z - lean)]
    const o1: Vec = [x1, y0, side * (z - lean)]
    const o2: Vec = [x1, y1, side * z]
    const o3: Vec = [x0, y1, side * z]
    const i = (v: Vec): Vec => [v[0], v[1], v[2] - side * t]
    if (side > 0) {
      s.quad(o0, o1, o2, o3, color).quad(i(o1), i(o0), i(o3), i(o2), inside).quad(o3, o2, i(o2), i(o3), rim)
    } else {
      s.quad(o1, o0, o3, o2, color).quad(i(o0), i(o1), i(o2), i(o3), inside).quad(o2, o3, i(o3), i(o2), rim)
    }
  }
}

function endWall(s: Shape, x: number, z: number, y0: number, y1: number, color: string, inside: string, rim: string, slope = 0): void {
  const t = 0.018
  for (const end of [1, -1]) {
    const top = end * x
    const low = end * (x - slope)
    const o: Vec[] = [
      [low, y0, z],
      [low, y0, -z],
      [top, y1, -z],
      [top, y1, z]
    ]
    const i = o.map((v): Vec => [v[0] - end * t, v[1], v[2]])
    if (end > 0) {
      s.quad(o[0]!, o[1]!, o[2]!, o[3]!, color).quad(i[1]!, i[0]!, i[3]!, i[2]!, inside).quad(o[3]!, o[2]!, i[2]!, i[3]!, rim)
    } else {
      s.quad(o[1]!, o[0]!, o[3]!, o[2]!, color).quad(i[0]!, i[1]!, i[2]!, i[3]!, inside).quad(o[2]!, o[3]!, i[3]!, i[2]!, rim)
    }
  }
}

interface Tub {
  /** Połowa długości i szerokości wnętrza u góry */
  x: number
  z: number
  y0: number
  y1: number
  slope: number
}

function tubOf(v: Vehicle): Tub {
  const h = v.look.length / 2
  const hopper = v.look.nose === 'skosny'
  if (v.id === 'towarowy-dumpcar') return {x: h - 0.09, z: 0.235, y0: 0.25, y1: 0.47, slope: 0}
  return hopper
    ? {x: h - 0.07, z: 0.24, y0: 0.26, y1: 0.58, slope: 0.2}
    : {x: h - 0.07, z: 0.24, y0: FLOOR, y1: h < 0.6 ? 0.44 : 0.5, slope: 0}
}

/** Węglarka, lej i wywrotka: z góry widać puste, ciemne wnętrze */
export function openWagon(p: Part): Shape {
  const s = new Shape()
  const {c, look, v} = p
  chassis(s, p, c.body)
  const t = tubOf(v)
  const inside = shade(c.body, 0.55)
  const rim = look.pattern === 'gladki' ? shade(c.body, 1.35) : c.accent
  const dump = v.id === 'towarowy-dumpcar'
  sideWall(s, -t.x, t.x, t.z, t.y0, t.y1, c.body, inside, rim, t.slope ? 0.02 : 0)
  endWall(s, t.x, t.z, t.y0, t.y1, shade(c.body, 0.92), shade(inside, 0.85), rim, t.slope)
  s.quad([-t.x, t.y0 + 0.02, t.z], [t.x, t.y0 + 0.02, t.z], [t.x, t.y0 + 0.02, -t.z], [-t.x, t.y0 + 0.02, -t.z], '#39322e')
  const z = t.z + 0.004
  const strip = (x0: number, x1: number, y0: number, y1: number, color: string): void => {
    s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color).quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z], color)
  }
  if (t.slope) {
    // Lej: żebra, siodło w środku i klapy wysypowe na dole
    s.gable(0, t.y0 + 0.02, 0, (t.x - t.slope) * 1.5, 0.12, 0.16, shade(c.body, 0.75))
    s.box(0, 0.12, 0, (t.x - t.slope) * 1.7, 0.14, 0.3, shade(c.body, 0.8))
    for (const side of [1, -1]) {
      s.quad(
        [-side * (t.x - t.slope), 0.14, side * 0.2],
        [side * (t.x - t.slope), 0.14, side * 0.2],
        [side * (t.x - t.slope), 0.28, side * 0.235],
        [-side * (t.x - t.slope), 0.28, side * 0.235],
        look.pattern === 'dol' ? c.accent : shade(c.body, 1.2)
      )
    }
  }
  if (look.pattern === 'dol') strip(-t.x + t.slope, t.x - t.slope, t.y0, t.y0 + 0.13, c.accent)
  if (look.pattern === 'pas') strip(-t.x + 0.02, t.x - 0.02, t.y1 - 0.085, t.y1 - 0.045, c.accent)
  if (dump) {
    // Skośne pasy ostrzegawcze i siłowniki, które przechylają skrzynię
    for (let i = 0; i < 5; i++) {
      const x = -t.x + 0.06 + i * ((2 * t.x - 0.12) / 5)
      s.quad([x, t.y0 + 0.02, z], [x + 0.07, t.y0 + 0.02, z], [x + 0.13, t.y1 - 0.02, z], [x + 0.06, t.y1 - 0.02, z], c.accent)
      s.quad([x + 0.07, t.y0 + 0.02, -z], [x, t.y0 + 0.02, -z], [x + 0.06, t.y1 - 0.02, -z], [x + 0.13, t.y1 - 0.02, -z], c.accent)
    }
    for (const x of [-0.28, 0.28]) for (const side of [1, -1]) beam(s, [x, 0.13, side * 0.12], [x, 0.27, side * 0.2], 0.045, STEEL, 5)
    s.box(0, 0.16, 0, 1, 0.06, 0.2, FRAME)
  } else {
    const ribs = long(p) ? 7 : 5
    for (let i = 0; i < ribs; i++) {
      const x = ((i + 0.5) / ribs - 0.5) * 2 * (t.x - (t.slope ? 0.1 : 0.02))
      const y0 = t.slope ? t.y0 + 0.08 : t.y0
      for (const side of [1, -1])
        s.box(x, y0, side * (t.z + 0.006), 0.026, t.y1 - y0 - 0.01, 0.014, shade(c.body, i % 3 === 1 ? 1.35 : 1.18))
    }
  }
  if (has(p, 'graffiti')) wagonTag(s, z + 0.012)
  return s
}

/** Mazaja na burcie bez pudła, więc na zwykłych prostokątach */
function wagonTag(s: Shape, z: number): void {
  const colors = ['#ff5fa2', '#37c8e0', '#ffd23a', '#7bd651']
  for (const side of [1, -1]) {
    for (const [i, color] of colors.entries()) {
      const x = side * (-0.3 + i * 0.13)
      const y = 0.22 + (i % 2) * 0.03
      const w = side * 0.12
      s.quad([x, y, side * z], [x + w, y + 0.01, side * z], [x + w * 1.15, y + 0.17, side * z], [x + w * 0.1, y + 0.18, side * z], color)
      s.quad(
        [x + w * 0.3, y + 0.05, side * (z + 0.003)],
        [x + w * 0.75, y + 0.05, side * (z + 0.003)],
        [x + w * 0.8, y + 0.09, side * (z + 0.003)],
        [x + w * 0.35, y + 0.09, side * (z + 0.003)],
        '#1d1d22'
      )
    }
  }
}

const KRYTY: Profile = [
  [0.232, 0.15],
  [0.24, 0.17],
  [0.24, 0.34],
  [0.24, 0.45],
  [0.24, 0.49],
  [0.17, 0.575],
  [0, 0.605]
]
const PIEROG: Profile = [
  [0.2, 0.15],
  [0.24, 0.19],
  [0.25, 0.33],
  [0.235, 0.44],
  [0.205, 0.51],
  [0.12, 0.59],
  [0, 0.615]
]

/** Wagon kryty: szafa z odsuwanymi drzwiami; chłodnia, zbożowiec i pierogowóz to jego kuzyni */
export function boxWagon(p: Part): Shape {
  const s = new Shape()
  const {c, look, v} = p
  chassis(s, p, c.body)
  const pierogi = v.id === 'towarowy-pierogi'
  const grain = v.id === 'towarowy-zboze'
  const end = p.h - 0.07
  const hull = new Hull(s, pierogi ? PIEROG : KRYTY, LV, -end, end, flatEnd(7), flatEnd(7))
  hull.skin(skinOf(p, hull, {skirt: shade(c.body, 0.75)}))
  decorate(p, hull)
  const planks = 6
  if (grain) {
    // Zbożowiec: leje pod spodem i klapy na dachu
    for (const x of [-0.36, 0, 0.36]) {
      s.box(x, 0.605, 0, 0.2, 0.03, 0.16, shade(c.roof, 0.85), {top: shade(c.roof, 1.2)})
      for (const side of [1, -1]) hull.rect(x - 0.13, x + 0.13, 0.3, 1.6, shade(c.accent, 0.8), {lift: 0.005, only: side as 1 | -1})
    }
    s.box(0, 0.61, 0.09, 2 * end - 0.1, 0.012, 0.04, FRAME)
  } else if (!pierogi) {
    for (let i = 1; i < planks; i++) {
      const x = -end + (2 * end * i) / planks
      if (Math.abs(x) > 0.2) hull.rect(x - 0.009, x + 0.009, 0.4, 4, shade(c.body, 0.8), {lift: 0.005})
    }
    const doorColor = look.pattern === 'pas' ? shade(c.body, 0.9) : shade(c.body, 1.28)
    hull.rect(-0.18, 0.18, 0.5, 3.7, doorColor, {lift: 0.008})
    // Rygiel w kształcie Z
    hull.side(
      [
        [-0.16, 0.8],
        [-0.12, 0.8],
        [0.16, 3.4],
        [0.12, 3.4]
      ],
      shade(c.body, 0.7),
      {lift: 0.011}
    )
    hull.rect(-0.38, 0.36, 3.62, 3.86, FRAME, {lift: 0.012})
    if (look.pattern === 'gladki')
      for (const side of [-1, 1]) hull.rect(side * 0.48 - 0.05, side * 0.48 + 0.05, 2.5, 3.2, DARK, {lift: 0.006})
  }
  if (has(p, 'klimatyzator')) {
    cooler(s, end - 0.2, 0.6, '#ffffff', {w: 0.24, d: 0.24, fans: 1})
    if (!pierogi) snowflake(s, hull)
  }
  if (pierogi) {
    dumpling(s, -0.12, 0.6, 1)
    for (const side of [1, -1] as const) {
      const at = hull.sideAt(0, 2.5, side)
      write(s, frame(at, [0, 0.13, side]), 'PIEROGI', 0.115, against(c.body, '#a3161d', '#fff3cf'), {lift: 0.006, bold: 1.4})
    }
  }
  if (has(p, 'graffiti')) graffiti(hull, 0.3, 1, 1)
  return s
}

function snowflake(s: Shape, hull: Hull): void {
  for (const side of [1, -1] as const) {
    const at = hull.sideAt(-0.5, 2.1, side)
    const f = frame(at, [0, 0, side])
    for (const a of [0, 1, 2]) {
      const t = (a / 3) * Math.PI
      const x = Math.cos(t) * 0.075
      const y = Math.sin(t) * 0.075
      const o = side * 0.012
      beam(s, [at[0] - x, at[1] - y, at[2] + o], [at[0] + x, at[1] + y, at[2] + o], 0.016, '#2f86b5')
    }
    if (f.n[2] === 0) return
  }
}

/** Pieróg z falbanką, wielkości połowy wagonu */
export function dumpling(s: Shape, x: number, y: number, k: number): void {
  const dough = '#e9ab4e'
  const n = 6
  const spine = (i: number): Vec => {
    const t = -1 + (2 * i) / n
    return [x + t * 0.32 * k, y + (0.02 + 0.14 * Math.sqrt(1 - t * t * 0.94)) * k, 0]
  }
  for (let i = 0; i < n; i++) {
    const a = spine(i)
    const b = spine(i + 1)
    const ta = Math.sqrt(1 - (-1 + (2 * i) / n) ** 2) * 0.13 * k
    const tb = Math.sqrt(1 - (-1 + (2 * (i + 1)) / n) ** 2) * 0.13 * k
    s.quad([a[0], y, ta], [b[0], y, tb], [b[0], b[1], 0.02], [a[0], a[1], 0.02], dough)
    s.quad([b[0], y, -tb], [a[0], y, -ta], [a[0], a[1], -0.02], [b[0], b[1], -0.02], shade(dough, 0.95))
    // Falbanka
    const crimp = i % 2 ? '#ffe0a0' : '#fff0c4'
    s.box((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.005, i % 2 ? 0.01 : -0.01, Math.abs(b[0] - a[0]) * 1.02, 0.05 * k, 0.05 * k, crimp)
  }
}

/** Cysterna: beczka na siodłach, kołpak, drabinka i pomost */
export function tankWagon(p: Part): Shape {
  const s = new Shape()
  const {c, look, v} = p
  chassis(s, p, FRAME)
  const l = p.h - 0.1
  const y = 0.375
  const r = 0.2
  s.barrel(0, y, 0, r, 2 * l - 0.06, c.body, {sides: 12, cap: shade(c.body, 0.9)})
  for (const end of [1, -1]) {
    const f = frame([end * (l - 0.031), y, 0], [end, 0, 0])
    const ring = (radius: number, depth: number): Vec[] =>
      Array.from({length: 12}, (_, i): Vec => {
        const a = (i / 12) * Math.PI * 2
        return [f.o[0] + end * depth, y + Math.sin(a) * radius, -end * Math.cos(a) * radius]
      })
    const outer = ring(r, 0)
    const inner = ring(r * 0.6, 0.05)
    for (let i = 0; i < 12; i++) s.quad(outer[i]!, outer[(i + 1) % 12]!, inner[(i + 1) % 12]!, inner[i]!, shade(c.body, 0.95))
    for (let i = 1; i < 11; i++) s.tri(inner[0]!, inner[i]!, inner[i + 1]!, shade(c.body, 0.88))
  }
  // Pas idzie dookoła beczki, więc widać go i z boku, i z góry
  const stripe = (x: number, w: number): void => {
    for (let i = -2; i < 8; i++) {
      const at = (k: number, dx: number): Vec => {
        const a = (k / 12) * Math.PI * 2
        return [x + dx, y + Math.sin(a) * (r + 0.004), Math.cos(a) * (r + 0.004)]
      }
      s.quad(at(i, -w / 2), at(i, w / 2), at(i + 1, w / 2), at(i + 1, -w / 2), c.accent)
    }
  }
  const compote = v.id === 'towarowy-kompot'
  if (compote) {
    stripe(l - 0.1, 0.05)
    stripe(-l + 0.1, 0.05)
  } else stripe(0, 0.17)
  for (const x of [-l + 0.12, l - 0.12]) s.box(x, 0.16, 0, 0.07, 0.09, 0.34, FRAME)
  s.cylinder(0, y + r - 0.02, 0, 0.075, 0.065, shade(c.body, 0.92), {sides: 8, top: shade(c.body, 1.15)})
  s.box(0, y + r + 0.004, 0.115, 0.7, 0.012, 0.05, STEEL)
  s.box(0, y + r + 0.004, -0.115, 0.7, 0.012, 0.05, STEEL)
  for (const side of [1, -1]) {
    for (const dx of [-0.03, 0.03]) beam(s, [0.2 + dx, 0.14, side * 0.222], [0.2 + dx, y + r * 0.85, side * 0.15], 0.012, STEEL)
    for (const k of [0.2, 0.28, 0.36, 0.44]) s.box(0.2, k, side * (0.222 - Math.max(0, k - 0.3) * 0.25), 0.06, 0.01, 0.01, STEEL)
  }
  if (look.sign && compote)
    for (const side of [1, -1] as const)
      write(s, frame([-0.12, y + 0.045, side * 0.198], [0, 0.18, side]), 'KOMPOT', 0.13, '#fff0dc', {lift: 0.012, bold: 1.4})
  return s
}

/** Platforma: deski i kłonice, a dalej zależy od wagonu */
export function flatWagon(p: Part): Shape {
  const s = new Shape()
  const {c, v} = p
  chassis(s, p, c.body)
  const l = p.h - 0.065
  if (v.id === 'towarowy-laaers') return carCarrier(s, p, l)
  if (v.id === 'towarowy-sgs') return containerFrame(s, p, l)
  s.box(0, FLOOR - 0.03, 0, 2 * l, 0.05, 0.47, c.body, {top: c.accent})
  const y = FLOOR + 0.02
  for (let i = 1; i < 8; i++) {
    const x = -l + (2 * l * i) / 8
    s.box(x, y, 0, 0.012, 0.004, 0.46, shade(c.accent, 0.68))
  }
  if (v.id === 'towarowy-mebloscianka') {
    wallUnit(s, c, y)
    flag(s, -l + 0.03, y, 0.18, {h: 0.34, way: 1, top: '#d8322a', low: '#d8322a'})
    return s
  }
  for (const x of [-l + 0.08, -l * 0.36, l * 0.36, l - 0.08])
    for (const side of [1, -1]) s.box(x, FLOOR - 0.01, side * 0.232, 0.03, 0.19, 0.022, STEEL)
  for (const end of [1, -1]) s.box(end * (l - 0.012), y, 0, 0.024, 0.08, 0.46, shade(c.body, 1.15))
  return s
}

/** Meblościanka na wysoki połysk: witryna z kryształami, szafa, barek i telewizor */
function wallUnit(s: Shape, c: Part['c'], y: number): void {
  const wood = '#a4602c'
  const gloss = '#c98a4b'
  s.box(-0.02, y, -0.02, 1.16, 0.12, 0.26, wood, {top: gloss})
  s.box(-0.44, y + 0.12, -0.05, 0.32, 0.3, 0.2, wood, {top: gloss})
  s.box(0.42, y + 0.12, -0.05, 0.28, 0.3, 0.2, wood, {top: gloss})
  s.box(-0.01, y + 0.34, -0.05, 0.54, 0.08, 0.2, wood, {top: gloss})
  s.box(-0.01, y + 0.12, -0.13, 0.54, 0.22, 0.03, shade(wood, 0.6))
  // Telewizor z kineskopem i serwetką
  s.box(0.02, y + 0.12, -0.02, 0.2, 0.15, 0.14, '#33353b', {top: '#f3ead6'})
  for (const [z, turn] of [
    [0.052, 1],
    [-0.152, -1]
  ] as const) {
    const pane = (x0: number, x1: number, y0: number, y1: number, color: string, glow = 0): void => {
      if (turn > 0) s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color, glow)
      else s.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], color, glow)
    }
    if (turn > 0) {
      pane(-0.06, 0.08, y + 0.14, y + 0.25, '#9fd3e8', 1)
      for (const [x, color] of [
        [-0.2, '#e8f6fb'],
        [-0.14, '#ffd23a'],
        [0.18, '#e8627a']
      ] as const)
        s.cylinder(x, y + 0.12, -0.02, 0.018, 0.08, color, {sides: 5, r2: 0.026})
    }
    pane(-0.58, -0.45, y + 0.14, y + 0.4, turn > 0 ? '#8fc7dc' : c.accent, turn > 0 ? 1 : 0)
    pane(-0.43, -0.3, y + 0.14, y + 0.4, turn > 0 ? '#8fc7dc' : c.accent, turn > 0 ? 1 : 0)
    pane(0.3, 0.41, y + 0.14, y + 0.4, gloss)
    pane(0.43, 0.54, y + 0.14, y + 0.4, gloss)
  }
  for (const x of [-0.44, 0.42]) beam(s, [x, 0.13, 0.236], [x, y + 0.43, 0.02], 0.014, '#d8322a')
}

function containerFrame(s: Shape, p: Part, l: number): Shape {
  const {c} = p
  // Sama rama: widać, że bez kontenerów nic na niej nie ma
  for (const side of [1, -1]) s.box(0, FLOOR - 0.03, side * 0.17, 2 * l, 0.06, 0.07, c.body, {top: shade(c.body, 1.2)})
  s.box(0, FLOOR - 0.03, 0, 2 * l, 0.045, 0.1, shade(c.body, 0.85))
  for (const x of [-l + 0.05, -0.03, 0.03, l - 0.05]) {
    s.box(x, FLOOR - 0.025, 0, 0.045, 0.05, 0.44, c.body, {top: shade(c.body, 1.2)})
    for (const side of [1, -1]) s.box(x, FLOOR + 0.02, side * 0.2, 0.04, 0.03, 0.04, c.accent)
  }
  for (const end of [1, -1]) s.box(end * (l - 0.014), FLOOR - 0.03, 0, 0.028, 0.09, 0.45, c.accent)
  return s
}

const DECK = 0.42

function carCarrier(s: Shape, p: Part, l: number): Shape {
  const {c} = p
  for (const [y, color] of [
    [FLOOR - 0.03, shade(c.body, 0.8)],
    [DECK, c.body]
  ] as const) {
    s.box(0, y, 0, 2 * l, 0.03, 0.46, c.accent, {top: color, bottom: y > 0.3})
    for (const side of [1, -1]) s.box(0, y + 0.032, side * 0.12, 2 * l, 0.006, 0.05, shade(c.body, 0.62))
  }
  for (const side of [1, -1]) {
    const z = side * 0.222
    for (const x of [-l + 0.02, -l / 3, l / 3, l - 0.02]) s.box(x, FLOOR, z, 0.026, DECK - FLOOR, 0.02, c.accent)
    // Zastrzały i niska poręcz górnego pokładu
    beam(s, [-l + 0.03, FLOOR, z], [-l / 3, DECK, z], 0.018, c.body)
    beam(s, [l - 0.03, FLOOR, z], [l / 3, DECK, z], 0.018, c.body)
    s.box(0, DECK + 0.075, z, 2 * l, 0.014, 0.014, c.accent)
    for (const x of [-l + 0.02, 0, l - 0.02]) s.box(x, DECK + 0.03, z, 0.016, 0.05, 0.016, c.accent)
  }
  return s
}

/** Autko z klocka, szybami dookoła */
export function toyCar(s: Shape, x: number, y: number, color: string, turn: 1 | -1 = 1): void {
  s.box(x, y + 0.02, 0, 0.3, 0.06, 0.17, color, {top: shade(color, 1.1)})
  s.box(x - turn * 0.02, y + 0.08, 0, 0.18, 0.055, 0.15, '#33485c', {top: color, taper: 0.76, taperZ: 0.86})
  for (const dx of [0.09, -0.09]) s.box(x + dx, y, 0, 0.055, 0.045, 0.18, '#222226')
}

/** Materiał ładunku rozpoznajemy po kolorze, bo to jedyne, co o nim wiemy */
const WOOD = new Set(['#a8703d', '#c98a4b'])

/**
 * Ładunek do położenia na wagonie zapełnionym w `fill` (0..1), w tym samym układzie co człon.
 * W wagonie wieloczłonowym ten sam ładunek pasuje do każdego członu.
 */
export function cargoLoad(v: Vehicle, color: string, fill: number): Shape {
  const s = new Shape()
  const f = Math.max(0, Math.min(1, fill))
  if (f <= 0.02 || v.class !== 'towarowy') return s
  const h = v.look.length / 2
  const l = h - 0.065
  switch (v.look.body) {
    case 'weglarka': {
      const t = tubOf(v)
      const x = t.x - 0.022
      const z = t.z - 0.022
      const y = t.y0 + 0.03 + (t.y1 - t.y0 - 0.075) * f
      const reach = t.slope ? x - t.slope * (1 - (y - t.y0) / (t.y1 - t.y0)) : x
      if (WOOD.has(color)) {
        // Kłody leżą wzdłuż, rzędami
        const rows = Math.max(1, Math.round(f * 3))
        for (let r = 0; r < rows; r++) logs(s, reach * 0.96, t.y0 + 0.055 + r * 0.085, 4 - (r % 2), 0.048, color)
        return s
      }
      const n = 5
      const step = (2 * reach) / n
      const bump = 0.05 + 0.05 * f
      s.quad([-reach, y, z], [reach, y, z], [reach, y, -z], [-reach, y, -z], shade(color, 0.85))
      for (let i = 0; i < n; i++) {
        const cx = -reach + step * (i + 0.5)
        const k = [0.8, 1, 0.72, 0.95, 0.78][i]!
        s.box(cx, y, (i % 2 ? 0.02 : -0.02) * 1, step * 1.02, bump * k, z * 1.86, color, {
          top: shade(color, i % 2 ? 1.35 : 1.15),
          taper: 0.42
        })
      }
      return s
    }
    case 'platforma': {
      if (v.id === 'towarowy-laaers') {
        const paints = ['#d8322a', '#f6c915', '#3f9fc7', '#f7f5ee']
        const count = Math.max(1, Math.round(f * 6))
        for (let i = 0; i < count; i++)
          toyCar(s, -0.36 + (i % 3) * 0.36, i < 3 ? FLOOR : DECK + 0.036, paints[(i * 3 + 1) % 4]!, i % 2 ? -1 : 1)
        return s
      }
      if (v.id === 'towarowy-sgs') {
        const boxes = f > 0.5 ? 2 : 1
        for (let i = 0; i < boxes; i++) container(s, i ? l / 2 : -l / 2, FLOOR + 0.05, l - 0.05, i ? shade(color, 1.15) : color)
        return s
      }
      if (v.id === 'towarowy-mebloscianka') {
        const count = Math.max(1, Math.round(f * 3))
        for (let i = 0; i < count; i++) s.box(-0.44 + i * 0.44, FLOOR + 0.45, -0.05, 0.26, 0.09, 0.18, color, {top: shade(color, 1.2)})
        return s
      }
      const y = FLOOR + 0.02
      if (WOOD.has(color) || color === '#8d9bb0') {
        const rows = Math.max(1, Math.round(f * 3))
        for (let r = 0; r < rows; r++) logs(s, l * 0.93, y + 0.052 + r * 0.086, 4 - r, 0.052, color)
        return s
      }
      const crates = Math.max(1, Math.round(f * 8))
      for (let i = 0; i < crates; i++) {
        const row = i % 4
        const high = i >= 4
        s.box(-0.5 + row * 0.33 + (high ? 0.04 : 0), y + (high ? 0.17 : 0), 0, 0.27, 0.16, 0.36, shade(color, row % 2 ? 0.92 : 1), {
          top: shade(color, 1.15)
        })
      }
      return s
    }
    default: {
      // Pudło i beczka są zamknięte, więc ładunek zdradza tylko przywieszka na burcie
      const tank = v.look.body === 'cysterna'
      const tag = tank ? 0.203 : 0.254
      for (const side of [1, -1]) s.box(h - 0.2, tank ? 0.33 : 0.23, side * tag, 0.1, 0.1 * f + 0.02, 0.006, color)
      return s
    }
  }
}

function logs(s: Shape, half: number, y: number, count: number, r: number, color: string): void {
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * r * 2.04
    s.barrel(i % 2 ? 0.02 : -0.02, y, z, r, half * 1.94, shade(color, i % 2 ? 0.9 : 1.05), {sides: 6, cap: shade(color, 1.45)})
  }
}

function container(s: Shape, x: number, y: number, w: number, color: string): void {
  s.box(x, y, 0, w, 0.34, 0.42, color, {top: shade(color, 1.18)})
  for (let i = 1; i < 6; i++)
    for (const side of [1, -1]) s.box(x - w / 2 + (w * i) / 6, y + 0.03, side * 0.212, 0.03, 0.28, 0.006, shade(color, 0.82))
}
