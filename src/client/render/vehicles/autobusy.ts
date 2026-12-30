import type {Body} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {graffiti} from './coaches.ts'
import {cabWindow, display, lamps, windscreen} from './faces.ts'
import {type End, flatEnd, Hull, type Levels, type Nose, type Profile} from './hull.ts'
import {write} from './letters.ts'
import {tabliczka, wkladana} from './napis.ts'
import {decorate, glassFor, has, paintLook, type Part, ribs, skinOf} from './livery.ts'
import {gangway} from './multiple.ts'
import {
  antenna,
  beam,
  both,
  circle,
  CHROME,
  cooler,
  DARK,
  drum,
  exhaust,
  flag,
  flat,
  type Frame,
  frame,
  GLASS,
  GOLD,
  headlight,
  horns,
  mirror,
  pane,
  place,
  plate,
  RED,
  rim,
  roofBox,
  RUBBER,
  slat,
  vent,
  WHITE,
  wire
} from './parts.ts'

/**
 * Autobusy i trolejbusy. Te same klocki co pociągi, tylko węższe pudło, koła w nadkolach i drzwi po prawej stronie.
 * Koła stoją na y = 0, czyli na jezdni.
 */

/** Na tej wysokości nad jezdnią wisi sieć trolejbusowa; dotąd sięgają pałąki */
export const SIEC = 0.84
/** O tyle w prawo od osi pasa rysuje się autobus: szersze pudło mieści się obok tego z naprzeciwka */
export const W_PRAWO = 0.013

/** Wysokość dachu nad jezdnią: tu staje flaga i siada gracz */
export const DACH_AUTOBUSU: Partial<Record<Body, number>> = {
  ogorek: 0.43,
  'autobus-kanciasty': 0.42,
  'autobus-niski': 0.42,
  autokar: 0.468,
  pietrus: 0.6,
  szkolny: 0.42,
  busik: 0.35,
  jeepney: 0.366,
  malowany: 0.42,
  akwarium: 0.42,
  camello: 0.495,
  lodowiec: 0.563,
  szczudla: 0.86,
  skrzyniowa: 0.36,
  wywrotka: 0.36,
  plandeka: 0.47,
  'cysterna-drogowa': 0.36,
  klonicowa: 0.412,
  kontenerowa: 0.46,
  betoniarka: 0.37,
  taczka: 0.36
}

/** Połowa szerokości pudła */
export const W = 0.15
const LV: Levels = {belt: 2, top: 3, eave: 4, edge: 5}
const LV_PIETRO: Levels = {belt: 4, top: 5, eave: 6, edge: 7}

const MIEJSKI: Profile = [
  [0.147, 0.045],
  [W, 0.085],
  [W, 0.212],
  [0.147, 0.352],
  [0.142, 0.384],
  [0.114, 0.411],
  [0, 0.42]
]
const TURYSTYCZNY: Profile = [
  [0.147, 0.05],
  [W, 0.09],
  [W, 0.262],
  [0.145, 0.396],
  [0.139, 0.43],
  [0.108, 0.458],
  [0, 0.468]
]
const OBLY: Profile = [
  [0.138, 0.05],
  [W, 0.1],
  [W, 0.224],
  [0.142, 0.342],
  [0.128, 0.384],
  [0.08, 0.418],
  [0, 0.43]
]
const VAN: Profile = [
  [0.128, 0.045],
  [0.137, 0.08],
  [0.137, 0.186],
  [0.124, 0.286],
  [0.114, 0.314],
  [0.082, 0.336],
  [0, 0.344]
]
const PIETROWY: Profile = [
  [0.147, 0.045],
  [W, 0.085],
  [W, 0.19],
  [W, 0.3],
  [W, 0.392],
  [0.147, 0.512],
  [0.141, 0.556],
  [0.108, 0.59],
  [0, 0.6]
]

const PRZOD_PLASKI: Nose = {
  length: 0.045,
  rings: [
    {back: [0.012, 0, 0, 0.006, 0.012, 0.03, 0.045], w: 0},
    {back: [0.012, 0, 0, 0.006, 0.012, 0.03, 0.045], w: 0.86}
  ]
}
const PRZOD_NISKI: Nose = {
  length: 0.105,
  rings: [
    {back: [0.02, 0, 0, 0.048, 0.06, 0.08, 0.098], w: 0},
    {back: [0.022, 0.004, 0.006, 0.053, 0.065, 0.084, 0.098], w: 0.7},
    {back: [0.056, 0.038, 0.042, 0.08, 0.087, 0.097, 0.102], w: 0.93}
  ]
}
const PRZOD_OBLY: Nose = {
  length: 0.21,
  rings: [
    {back: [0.035, 0, 0.004, 0.06, 0.095, 0.155, 0.195], w: 0, drop: [0, 0, 0, 0, 0.006, 0.012, 0.01]},
    {back: [0.055, 0.022, 0.026, 0.08, 0.112, 0.165, 0.195], w: 0.55, drop: [0, 0, 0, 0, 0.006, 0.012, 0.01]},
    {back: [0.115, 0.088, 0.092, 0.13, 0.15, 0.182, 0.2], w: 0.88}
  ]
}
const TYL_OBLY: Nose = {
  length: 0.13,
  rings: [
    {back: [0.03, 0, 0, 0.03, 0.05, 0.09, 0.12], w: 0},
    {back: [0.04, 0.012, 0.012, 0.042, 0.06, 0.096, 0.12], w: 0.6},
    {back: [0.075, 0.055, 0.055, 0.075, 0.088, 0.11, 0.124], w: 0.9}
  ]
}
const PIETRO_PRZOD: Nose = {
  length: 0.06,
  rings: [
    {back: [0.012, 0, 0, 0.004, 0.008, 0.016, 0.022, 0.04, 0.056], w: 0},
    {back: [0.014, 0.002, 0.002, 0.006, 0.01, 0.018, 0.024, 0.042, 0.056], w: 0.84}
  ]
}

const seedOf = (p: Part): number => (p.v.price ^ (p.v.id.length * 53) ^ (p.i * 11)) & 255

// --- Podwozie ---

interface Kolo {
  r?: number
  /** Połowa rozstawu; koło wystaje odrobinę poza burtę */
  z?: number
  /** Skręca na łuku */
  skret?: boolean
  felga?: string
  /** Nadkole wycięte w burcie */
  nadkole?: string | null
}

/** Oś autobusu: czarne nadkole, opona i felga ze śrubami, po których widać, że się toczy */
export function os(s: Bryla, x: number, o: Kolo = {}): void {
  const r = o.r ?? 0.066
  const z = o.z ?? W + 0.003
  const felga = o.felga ?? '#b9bfc6'
  const n = 11
  if (o.nadkole !== null)
    both(side => {
      const f = frame([x, 0, side * (W + 0.0016)], [0, 0, side])
      const arch: [number, number][] = [[-r - 0.02, 0.044]]
      for (let i = 0; i <= 7; i++) {
        const a = Math.PI - (i / 7) * Math.PI
        arch.push([Math.cos(a) * (r + 0.02), r + Math.sin(a) * (r + 0.02)])
      }
      arch.push([r + 0.02, 0.044])
      flat(s, f, arch.toReversed(), o.nadkole ?? '#17181c')
    })
  s.look({gloss: 0.2})
  s.ruch('kolo', x, r, o.skret ? 1 : 0, () =>
    both(side => {
      const f = frame([x, r, side * z], [0, 0, side])
      drum(s, f, r, 0.006, n, '#1b1c20', '#2a2c32', 0, r * 0.94, -0.05)
      s.as({gloss: 0.6}, () => drum(s, f, r * 0.62, 0.009, 9, shade(felga, 0.75), felga, 0, r * 0.56))
      s.drobne(() => {
        drum(s, f, r * 0.24, 0.016, 6, shade(felga, 0.7), shade(felga, 1.15))
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2
          pane(s, f, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 0.01, 0.01, '#4a4e57', 0.0098)
        }
      })
    })
  )
  s.look({gloss: 0.55})
  s.box(x, r - 0.012, 0, 0.024, 0.024, 0.26, '#2a2c31')
}

/** Ciemna podłoga i skrzynki między osiami, żeby pod autobusem nie było pustki */
function spod(s: Bryla, x0: number, x1: number, y = 0.045): void {
  s.box((x0 + x1) / 2, 0.024, 0, x1 - x0, y - 0.016, 0.24, '#24262b', {bottom: true})
}

// --- Burty ---

interface Okna {
  pane: number
  gap?: number
  s0?: number
  s1?: number
  frame?: string
  /** Pochylenie szyb, w polach na całą wysokość */
  skos?: number
  /** Przesuwana górna szybka */
  lufcik?: boolean
  color?: string
}

function szyba(hull: Hull, side: End, x0: number, x1: number, o: Okna, color: string): void {
  const s = hull.shape
  const {belt, top} = hull.lv
  const [s0, s1] = [o.s0 ?? belt + 0.1, o.s1 ?? top - 0.08]
  const mid = (x0 + x1) / 2
  const w = x1 - x0
  const f = hull.onSide(mid, (s0 + s1) / 2, side)
  const [low, high] = [hull.sideAt(mid, s0, 1), hull.sideAt(mid, s1, 1)]
  const h = Math.hypot(high[1] - low[1], high[2] - low[2])
  const lean = (o.skos ?? 0) * side
  s.as({gloss: 0.92}, () =>
    lean
      ? flat(
          s,
          f,
          [
            [-w / 2 - lean / 2, -h / 2],
            [w / 2 - lean / 2, -h / 2],
            [w / 2 + lean / 2, h / 2],
            [-w / 2 + lean / 2, h / 2]
          ],
          color,
          0.006,
          1
        )
      : pane(s, f, 0, 0, w, h, color, o.frame ? 0.0015 : 0.0065, 1)
  )
  s.drobne(() => {
    if (o.frame && !lean) rim(s, f, 0, 0, w, h, 0.008, 0.006, o.frame)
    if (o.lufcik) pane(s, f, 0, h * 0.2, w, 0.005, o.frame ?? '#2b2d34', 0.008)
  })
  if (side > 0)
    s.openings.push({
      x: mid,
      y: (low[1] + high[1]) / 2,
      z: hull.sideAt(mid, s0 + (s1 - s0) * 0.62, 1)[2],
      w,
      h: high[1] - low[1],
      door: false,
      key: Math.round(mid * 200) + Math.round(low[1] * 90) * 7
    })
}

/** Okna w równych odstępach; `przerwy` to drzwi, które są tylko po prawej */
function okna(
  hull: Hull,
  side: End,
  x0: number,
  x1: number,
  przerwy: readonly (readonly [number, number])[],
  o: Okna,
  color: string
): void {
  const gap = o.gap ?? 0.018
  let from = x0
  for (const [a, b] of [...przerwy, [x1 + gap, x1 + gap] as const].toSorted((p, q) => p[0] - q[0])) {
    const to = a - gap
    if (to - from > 0.05) {
      const n = Math.max(1, Math.round((to - from + gap) / (o.pane + gap)))
      const wide = (to - from - gap * (n - 1)) / n
      for (let i = 0; i < n; i++) szyba(hull, side, from + i * (wide + gap), from + i * (wide + gap) + wide, o, color)
    }
    from = b + gap
  }
}

interface Drzwi {
  wide?: number
  s0?: number
  s1?: number
  color: string
  glass?: string
  leaves?: 1 | 2
}

/** Drzwi po stronie krawężnika: ciepłe wnętrze za skrzydłami, które odjeżdżają na przystanku */
function drzwi(hull: Hull, x: number, o: Drzwi): void {
  const s = hull.shape
  const {top} = hull.lv
  const wide = o.wide ?? 0.13
  const [s0, s1] = [o.s0 ?? 0.3, o.s1 ?? top + 0.1]
  const right = {only: 1} as const
  hull.rect(x - wide / 2 - 0.008, x + wide / 2 + 0.008, s0 - 0.05, s1 + 0.08, RUBBER, {lift: 0.0025, ...right})
  hull.rect(x - wide / 2, x + wide / 2, s0 + 0.05, s1, '#7a5f40', {lift: 0.0045, glow: 0.55, ...right})
  const leaves = o.leaves === 1 ? [0] : [-1, 1]
  const w = wide / leaves.length
  const [low, high] = [hull.sideAt(x, s0 + 0.5, 1), hull.sideAt(x, s1 - 0.1, 1)]
  s.openings.push({
    x,
    y: (low[1] + high[1]) / 2 + 0.02,
    z: high[2],
    w: wide * 0.8,
    h: (high[1] - low[1]) * 0.8,
    door: true,
    key: Math.round(x * 200) + 3
  })
  for (const e of leaves) {
    const cx = x + (e * w) / 2
    s.ruch('drzwi', e === 0 ? w * 0.92 : e * w * 0.9, 0, 0, () => {
      hull.rect(cx - w / 2 + 0.002, cx + w / 2 - 0.002, s0, s1, o.color, {lift: 0.0075, ...right})
      s.as({gloss: 0.92}, () =>
        hull.rect(cx - w * 0.34, cx + w * 0.34, s0 + 0.35, s1 - 0.12, o.glass ?? GLASS, {lift: 0.0092, glow: 1, ...right})
      )
    })
  }
  s.drobne(() => {
    const p = hull.sideAt(x, s0, 1)
    s.box(x, p[1] - 0.014, p[2] + 0.004, wide * 0.94, 0.008, 0.03, '#5b6069', {top: '#e0b23a', bottom: true})
  })
}

// --- Światła ---

/** Czerwone tylne, stopy i kierunkowskazy; `z` to odległość od osi */
function tylne(hull: Hull, z: number, level: number, o: {r?: number; pionowo?: boolean} = {}): void {
  const s = hull.shape
  const r = o.r ?? 0.014
  for (const side of [1, -1] as const) {
    const at = (k: number): Frame => {
      const p = hull.noseAt(-1, z * side, level + (o.pionowo ? k * 0.26 : 0))
      return frame([p[0] - 0.002, p[1], p[2] - (o.pionowo ? 0 : k * side * r * 2.3)], [-1, 0.05, side * 0.1])
    }
    s.drobne(() => drum(s, at(0), r * 1.2, r * 0.3, 8, DARK, null))
    s.ruch('czerwona', -1, 0, 0, () => flat(s, at(0), circle(r, 8), RED, r * 0.35))
    s.ruch('stop', 0, 0, 0, () => flat(s, at(1), circle(r, 8), '#8f1f18', r * 0.35))
    s.ruch('migacz', 0, 0, side, () => flat(s, at(2), circle(r * 0.9, 8), '#a8641a', r * 0.35))
  }
}

/** Pomarańczowe kierunkowskazy z przodu i na burcie */
function migacze(hull: Hull, z: number, level: number): void {
  const s = hull.shape
  for (const side of [1, -1] as const) {
    const p = hull.noseAt(1, z * side, level)
    s.ruch('migacz', 0, 0, side, () => {
      flat(s, frame([p[0] + 0.002, p[1], p[2]], [1, 0.05, side * 0.35]), circle(0.011, 7), '#c9761f', 0.004)
      pane(s, hull.onSide(hull.front - 0.03, hull.lv.belt - 0.35, side), 0, 0, 0.018, 0.009, '#c9761f', 0.005)
    })
  }
}

/** Para pałąków z odgięciem w tył: prawy do prawego drutu, lewy do lewego */
function palaki(s: Bryla, x: number, y: number, long: number): void {
  s.bevel(x, y - 0.012, 0, 0.13, 0.034, 0.15, '#4a4e57', {r: 0.012, top: '#6d737e'})
  s.drobne(() => {
    for (const z of [0.035, -0.035]) s.cylinder(x, y + 0.02, z, 0.013, 0.02, '#8f3f2c', {sides: 5, r2: 0.009})
  })
  const base = y + 0.034
  s.ruch('palak', base, SIEC, 0, () => {
    for (const z of [0.032, -0.032]) {
      beam(s, [x, base, z], [x - long, SIEC - 0.012, z * 0.9], 0.011, '#c9ced4', 4)
      s.box(x - long, SIEC - 0.016, z * 0.9, 0.028, 0.014, 0.012, '#c9a24a', {bottom: true, top: '#7a4a2c'})
    }
  })
  s.marks.push({kind: 'drut', at: [x - long, SIEC, 0]})
}

/** Zwinięte linki i drabinka z tyłu: po tym też poznaje się trolejbus */
function linki(hull: Hull): void {
  const s = hull.shape
  s.drobne(() => {
    for (const z of [0.05, -0.05]) {
      const p = hull.noseAt(-1, z, hull.lv.top + 0.5)
      wire(
        s,
        [
          [p[0] - 0.012, p[1] + 0.03, z],
          [p[0] - 0.014, p[1] - 0.11, z]
        ],
        0.004,
        '#e4d9b8'
      )
      s.cylinder(p[0] - 0.012, p[1] - 0.15, z, 0.014, 0.036, '#3a3d45', {sides: 6})
    }
  })
}

// --- Czoła ---

interface Czolo {
  q?: number
  s0?: number
  s1?: number
  mask?: string
  /** Wyświetlacz nad szybą: poziom środka i wysokość */
  tablica?: number | null
  lampy?: {z: number; s: number; r: number}
  /** Ile brakuje do czoła na pochyłym dachu */
  dzielona?: boolean
}

function czolo(p: Part, hull: Hull, o: Czolo = {}): void {
  const s = hull.shape
  const {belt, top, eave} = hull.lv
  const [s0, s1] = [o.s0 ?? belt - 0.35, o.s1 ?? top + 0.02]
  if (o.dzielona)
    for (const z of [-0.064, 0.064]) cabWindow(hull, 1, z, s0, s1, 0.112, {frame: '#cfd4da', driver: z < 0, wiper: z > 0 ? -1 : 1})
  else {
    windscreen(hull, 1, o.q ?? 0.98, s0, s1, {mask: o.mask ?? '#15181d', inset: 0.05, driver: false})
    // Kierowca siedzi po lewej
    s.drobne(() => kierowca(s, hull.onNose(1, -0.07, s0 + 0.42)))
  }
  const f = hull.onNose(1, 0, o.tablica ?? (top + eave) / 2 + 0.12)
  if (o.tablica !== null) display(s, f, p.look.sign ?? '', 0.2, 0.03)
  else if (!o.dzielona) wkladana(s, f, 0.2, 0.028)
  const l = o.lampy ?? {z: 0.108, s: 1.32, r: 0.02}
  lamps(hull, 1, {...l, red: false, up: 0.04})
  migacze(hull, l.z * 0.72, l.s)
  s.as({gloss: 0.3}, () => hull.noseRect(1, 0, hull.rings(1) - 0.04, 0.1, 0.8, shade(p.c.front, 0.45), {lift: 0.007}))
  tablicaRej(s, hull, 1)
}

/** Popiersie w czapce za szybą; znika, gdy nikt nie prowadzi */
export function kierowca(s: Bryla, f: Frame): void {
  s.ruch('pasazer', 0, 0, 2, () => {
    flat(
      s,
      f,
      [
        [-0.034, -0.03],
        [0.034, -0.03],
        [0.026, 0.002],
        [-0.026, 0.002]
      ],
      '#35506e',
      0.0085
    )
    flat(s, f, circle(0.022, 8, 0, 0.02), '#b0774a', 0.009)
    flat(
      s,
      f,
      [
        [-0.024, 0.026],
        [0.024, 0.026],
        [0.019, 0.044],
        [-0.019, 0.044]
      ],
      '#22304a',
      0.0095
    )
  })
}

function tablicaRej(s: Bryla, hull: Hull, end: End): void {
  s.drobne(() => {
    const f = hull.onNose(end, 0, 0.62)
    pane(s, f, 0, 0, 0.066, 0.017, '#f4f1e8', 0.0095)
    pane(s, f, -0.029, 0, 0.008, 0.017, '#2f5ab0', 0.0105)
  })
}

function tyl(p: Part, hull: Hull, o: {okno?: boolean; lampy?: {z: number; s: number; pionowo?: boolean}; krata?: boolean} = {}): void {
  const s = hull.shape
  const {belt, top} = hull.lv
  if (o.okno !== false) windscreen(hull, -1, 0.92, belt + 0.12, top - 0.06, {mask: '#15181d', inset: 0.05, driver: false, wipers: false})
  if (o.krata !== false)
    s.drobne(() => {
      for (const k of [1.25, 1.42, 1.59]) slat(s, hull.onNose(-1, 0, k), 0, 0, 0.16, 0.006, 0.006, shade(p.c.body, 0.5))
    })
  tylne(hull, o.lampy?.z ?? 0.122, o.lampy?.s ?? 1.12, {pionowo: o.lampy?.pionowo ?? true})
  s.as({gloss: 0.3}, () => hull.noseRect(-1, 0, hull.rings(-1) - 0.04, 0.1, 0.72, shade(p.c.body, 0.4), {lift: 0.007}))
  tablicaRej(s, hull, -1)
}

function lusterka(s: Bryla, hull: Hull, y: number, color = '#22252b', out = 0.03): void {
  mirror(s, hull.front + out, y, W - 0.004, 1, color)
}

// --- Składanie ---

interface Kroj {
  profile: Profile
  lv?: Levels
  przod: Nose
  tyl: Nose
  /** Ile brakuje do końca członu z przodu, na lampy i zderzak */
  zapas?: number
}

function kadlub(s: Bryla, p: Part, k: Kroj): Hull {
  const gap = 0.05
  return new Hull(
    s,
    k.profile,
    k.lv ?? LV,
    -p.h + (p.cabRear ? 0.014 : gap),
    p.h - (p.cabFront ? (k.zapas ?? 0.014) : gap),
    p.cabRear ? k.tyl : flatEnd(k.profile.length),
    p.cabFront ? k.przod : flatEnd(k.profile.length)
  )
}

/** Harmonia przegubu */
function przegub(s: Bryla, p: Part, y0: number, y1: number): void {
  const o = {d: 0.27, y0, y1, folds: 3}
  if (!p.cabFront) gangway(s, p.h - 0.052, p.h, 1, o)
  if (!p.cabRear) gangway(s, -p.h + 0.052, -p.h, -1, o)
}

/** Osie i drzwi członu o długości 2h; przód ma drzwi przed kołem */
interface Uklad {
  osie: {x: number; skret: boolean}[]
  drzwi: number[]
}
function uklad(p: Part, wejscie = 0.12, kolo = 0.29): Uklad {
  const {h} = p
  if (p.n === 1) {
    const [a, b] = [h - kolo, -h + 0.34]
    const mid = (a + b) / 2
    return {
      osie: [
        {x: a, skret: true},
        {x: b, skret: false}
      ],
      drzwi: 2 * h < 1.02 ? [h - wejscie, mid] : [h - wejscie, mid + 0.02, -h + 0.16]
    }
  }
  if (p.cabFront)
    return {
      osie: [
        {x: h - kolo, skret: true},
        {x: -h + 0.2, skret: false}
      ],
      drzwi: [h - wejscie, -0.06]
    }
  return {osie: [{x: p.cabRear ? -0.06 : -h + 0.24, skret: false}], drzwi: p.cabRear ? [h - 0.2, -h + 0.18] : [h - 0.2]}
}

/** Dach zależnie od wieku i napędu */
function dach(s: Bryla, p: Part, hull: Hull): void {
  const y = hull.roof
  const light = shade(p.c.roof, 1.2)
  const mid = (hull.front + hull.rear) / 2
  const trolej = has(p, 'palaki') && p.i === p.n - 1
  if (has(p, 'baterie') && (p.n === 1 || p.i > 0)) {
    roofBox(s, trolej ? hull.front - 0.2 : mid + 0.12, y, 0.32, 0.042, 0.2, light)
    s.drobne(() => {
      const f = frame([trolej ? hull.front - 0.2 : mid + 0.12, y + 0.0425, 0], [0, 1, 0], [0, 0, -1])
      flat(
        s,
        f,
        [
          [0.012, 0.03],
          [-0.02, -0.006],
          [0.002, -0.006],
          [-0.012, -0.034],
          [0.02, 0.006],
          [-0.002, 0.006]
        ],
        '#f2c41c',
        0.002
      )
    })
  }
  if (has(p, 'klimatyzator'))
    cooler(s, p.cabFront ? hull.front - (trolej ? 0.12 : 0.34) : mid, y, '#e4e7ea', {w: 0.24, d: 0.19, h: 0.036, fans: 2})
  else if (!has(p, 'baterie') && !has(p, 'bagaznik')) {
    for (const x of p.n > 1 ? [mid] : [mid - 0.26, mid + 0.24]) vent(s, x, y - 0.004, 0, light)
  }
  if (trolej) {
    const x = p.n > 1 ? hull.front - 0.34 : mid - 0.02
    palaki(s, x, y, Math.min(0.62, x - hull.rear + 0.16))
    linki(hull)
  }
  if (p.v.traction === 'spalinowy' && p.cabRear) s.marks.push({kind: 'spaliny', at: [-p.h - 0.01, 0.06, -0.09]})
}

/** Zawartość bagażnika dachowego: walizki, kury i jeden dywan */
function bagaz(s: Bryla, x0: number, x1: number, y: number, seed: number, wide = 0.2): void {
  const n = Math.max(3, Math.round((x1 - x0) / 0.12))
  both(side => {
    beam(s, [x0, y + 0.03, (side * wide) / 2], [x1, y + 0.03, (side * wide) / 2], 0.008, '#c9ced4')
    s.drobne(() => {
      for (let i = 0; i <= n; i++)
        beam(
          s,
          [x0 + ((x1 - x0) * i) / n, y - 0.015, (side * wide) / 2],
          [x0 + ((x1 - x0) * i) / n, y + 0.03, (side * wide) / 2],
          0.006,
          '#c9ced4'
        )
    })
  })
  const colors = ['#c2362c', '#3f73b0', '#8a5a32', '#4f9a64', '#e0a83a', '#8a66b8']
  for (let i = 0; i < n; i++) {
    const k = hash(seed, i, 7)
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n
    const c = colors[k % colors.length]!
    if (k % 7 === 3) s.barrel(x, y + 0.03, 0, 0.024, wide * 0.9, c, {along: 'z', sides: 7, cap: WHITE})
    else {
      const z = (((k >>> 5) % 5) - 2) * 0.012
      s.bevel(x, y, z, 0.07 + (k % 4) * 0.01, 0.036 + ((k >>> 3) % 3) * 0.012, wide * 0.62, c, {r: 0.007, top: shade(c, 1.2)})
      s.drobne(() => s.box(x, y + 0.034, z, 0.012, 0.012 + ((k >>> 3) % 3) * 0.012, wide * 0.63, shade(c, 0.6)))
    }
  }
}

// --- Rodzaje ---

/** Ikarus, Jelcz, Autosan, Karosa: pudełko z wielkimi szybami */
export function kanciasty(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look, v} = p
  const hull = kadlub(s, p, {profile: MIEJSKI, przod: PRZOD_PLASKI, tyl: PRZOD_PLASKI})
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const low = look.pattern === 'dol' ? c.accent : c.body
  ribs(hull, [1.2, 1.55], shade(low, 0.86), 0.005, 0.0035)
  ribs(hull, [LV.edge - 0.1], shade(c.roof, 0.8), 0.007, 0.006)
  const u = uklad(p, 0.137, 0.3)
  const color = glassFor(look.pattern)
  const style: Okna = {pane: 0.135, gap: 0.016, frame: '#33363d', lufcik: true}
  const leaf = shade(low, 0.8)
  for (const x of u.drzwi) drzwi(hull, x, {color: leaf, wide: 0.13})
  const [x0, x1] = [hull.rear + 0.02, hull.front - 0.015]
  okna(
    hull,
    1,
    x0,
    x1,
    u.drzwi.map(x => [x - 0.07, x + 0.07] as const),
    style,
    color
  )
  okna(hull, -1, x0, x1, [], style, color)
  for (const o of u.osie) os(s, o.x, {skret: o.skret})
  spod(s, -p.h + 0.03, p.h - 0.03)
  if (p.cabFront) {
    czolo(p, hull, {dzielona: !v.id.startsWith('ikarus') && v.id !== 'gimbus'})
    if (v.id === 'gimbus') szkola(s, hull)
    // Ikarus patrzy dwiema parami lamp
    if (v.id.startsWith('ikarus') || v.id === 'karosa') lamps(hull, 1, {z: 0.066, s: 1.32, r: 0.017, red: false, up: 0.04})
    lusterka(s, hull, 0.33)
  }
  if (p.cabRear) tyl(p, hull)
  przegub(s, p, 0.06, 0.405)
  dach(s, p, hull)
  if (v.id === 'autosan-h9') s.drobne(() => slat(s, hull.onSide(-0.1, 1.3, -1), 0, 0, 0.09, 0.03, 0.004, '#8a5a3a'))
  if (has(p, 'graffiti')) graffiti(hull, 0, -1, 2)
  return s
}

/** Tabliczki szkolne i błyskające lampy: dzieci wysiadają */
function szkola(s: Bryla, hull: Hull): void {
  for (const z of [0.07, -0.07]) {
    const x = hull.front - 0.02
    s.cylinder(x, hull.roof - 0.02, z, 0.02, 0.018, DARK, {sides: 7})
    s.ruch('lampka', 0, 0, z > 0 ? 0 : 1, () => s.cylinder(x, hull.roof - 0.004, z, 0.016, 0.026, '#ff9a1f', {sides: 7, r2: 0.012}))
  }
}

/** Solaris, MAN, Volvo: szkło prawie do ziemi, fala na boku i wszystko ciężkie na dachu */
export function niski(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.7})
  const {c, v} = p
  const jamnik = v.look.nose === 'skosny'
  const hull = kadlub(s, p, {profile: MIEJSKI, przod: PRZOD_NISKI, tyl: PRZOD_PLASKI})
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  s.as({gloss: 0.85}, () => hull.rect(hull.rear, hull.front, LV.belt - 0.28, LV.top + 0.02, '#15181d', {lift: 0.0042}))
  const u = uklad(p, 0.194, 0.354)
  const color = glassFor('okna')
  const style: Okna = {pane: 0.2, gap: 0.009, s0: LV.belt - 0.2, s1: LV.top - 0.04}
  for (const x of u.drzwi) drzwi(hull, x, {color: '#23272d', wide: 0.13, s0: 0.2, glass: color})
  const [x0, x1] = [hull.rear + 0.02, hull.front - 0.004]
  okna(
    hull,
    1,
    x0,
    x1,
    u.drzwi.map(x => [x - 0.07, x + 0.07] as const),
    style,
    color
  )
  okna(hull, -1, x0, x1, [], style, color)
  for (const o of u.osie) os(s, o.x, {skret: o.skret, felga: '#d3d8dd'})
  spod(s, -p.h + 0.03, p.h - 0.03)
  if (p.cabFront) {
    czolo(p, hull, {q: 2.35, s0: LV.belt - 0.62, s1: LV.top + 0.45, tablica: LV.top + 0.7, lampy: {z: 0.112, s: 1.16, r: 0.019}})
    if (jamnik) {
      // Szyba schodząca niżej po stronie krawężnika to jego znak rozpoznawczy
      s.as({gloss: 0.9}, () => {
        const f = hull.onNose(1, 0.085, 1.34)
        flat(
          s,
          f,
          [
            [-0.05, 0.035],
            [-0.03, -0.022],
            [0.045, -0.018],
            [0.045, 0.035]
          ],
          '#15181d',
          0.0075
        )
      })
    }
    // Lusterka jak uszy, zwieszone do przodu
    s.drobne(() =>
      both(side => {
        beam(s, [hull.front + 0.02, 0.375, side * 0.13], [hull.front + 0.125, 0.36, side * 0.155], 0.012, '#22252b', 4)
        s.bevel(hull.front + 0.125, 0.285, side * 0.158, 0.02, 0.078, 0.03, c.front === c.body ? '#22252b' : c.front, {r: 0.008})
      })
    )
  }
  if (p.cabRear) tyl(p, hull, {lampy: {z: 0.13, s: 1.1, pionowo: true}})
  s.as({neon: 0.35}, () =>
    both(side =>
      slat(
        s,
        hull.onSide((hull.front + hull.rear) / 2, LV.top + 0.5, side),
        0,
        0,
        (hull.front - hull.rear) * 0.9,
        0.004,
        0.003,
        shade(c.accent, 1.3)
      )
    )
  )
  przegub(s, p, 0.05, 0.408)
  dach(s, p, hull)
  if (v.id === 'nocny-marek' && p.cabFront) ksiezyc(s, 0.1, hull.roof)
  if (jamnik && p.cabRear) ogon(s, hull, c.body)
  return s
}

/** Merdający ogonek jamnika */
function ogon(s: Bryla, hull: Hull, color: string): void {
  const at = hull.noseAt(-1, 0, LV.edge - 0.2)
  s.ruch('wahacz', at[0], at[1], 0.25, () =>
    beam(s, [at[0] + 0.01, at[1], 0], [at[0] - 0.05, at[1] + 0.07, 0], 0.018, shade(color, 0.85), 5)
  )
}

function ksiezyc(s: Bryla, x: number, y: number): void {
  const f = frame([x, y + 0.1, 0], [0.2, 0.4, 0.9])
  beam(s, [x, y - 0.01, 0], [x, y + 0.05, 0], 0.012, '#3a3d45')
  const at = (r: number, a: number, dx: number): [number, number] => [Math.cos(a) * r + dx, Math.sin(a) * r]
  s.as({neon: 0.8}, () => {
    for (const g of [f, {...f, r: [-f.r[0], -f.r[1], -f.r[2]] as Vec, n: [-f.n[0], -f.n[1], -f.n[2]] as Vec}])
      for (let i = 0; i < 6; i++) {
        const [a, b] = [1.05 + (i / 6) * 4.18, 1.05 + ((i + 1) / 6) * 4.18]
        const k = (t: number): number => 0.058 * Math.sin((t - 1.05) * (Math.PI / 4.18)) * 0.62
        flat(s, g, [at(0.058, a, 0), at(0.058, b, 0), at(0.058 - k(b), b, 0), at(0.058 - k(a), a, 0)], '#ffe27a', 0.003)
      }
  })
}

/** Autosan H10, autokar weselny, zastępczy: wysoko się siedzi i ma kufer na walizki */
export function autokar(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.65})
  const {c, look, v} = p
  const hull = kadlub(s, p, {profile: TURYSTYCZNY, przod: PRZOD_NISKI, tyl: PRZOD_PLASKI})
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const x1 = hull.front - 0.12
  okna(hull, 1, hull.rear + 0.02, x1, [], {pane: 0.17, gap: 0.014, frame: '#2b2e35'}, glassFor(look.pattern))
  okna(hull, -1, hull.rear + 0.02, hull.front - 0.01, [], {pane: 0.17, gap: 0.014, frame: '#2b2e35'}, glassFor(look.pattern))
  drzwi(hull, hull.front - 0.055, {color: shade(c.body, 0.8), wide: 0.1, leaves: 1, s1: LV.top - 0.05})
  const u = uklad(p, 0, 0.34)
  for (const o of u.osie) os(s, o.x, {skret: o.skret, felga: '#d3d8dd'})
  spod(s, -p.h + 0.03, p.h - 0.03)
  // Klapy kufrów
  s.drobne(() =>
    both(side => {
      for (const x of [0.04, -0.12]) rim(s, hull.onSide(x, 1.22, side), 0, 0, 0.14, 0.062, 0.004, 0.003, shade(c.body, 0.7))
    })
  )
  czolo(p, hull, {q: 2.35, s0: LV.belt - 0.55, s1: LV.top + 0.35, tablica: 1.62, lampy: {z: 0.112, s: 1.1, r: 0.02}})
  lusterka(s, hull, 0.4, '#22252b', 0.08)
  tyl(p, hull)
  dach(s, p, hull)
  if (v.id === 'weselny') wesele(s, hull)
  if (v.id === 'za-pociag') zaPociag(s, hull)
  return s
}

/** Bukiet z przodu, wstążki i puszki na sznurku */
function wesele(s: Bryla, hull: Hull): void {
  const at = hull.noseAt(1, 0, 1.75)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    s.ico(at[0] + 0.012, at[1] + Math.sin(a) * 0.026, Math.cos(a) * 0.026, 0.018, ['#f7a3b8', '#ffffff', '#e5607a'][i % 3]!, {seed: i})
  }
  s.ico(at[0] + 0.022, at[1], 0, 0.02, '#ffffff')
  s.drobne(() => {
    for (const side of [1, -1]) {
      const e = hull.noseAt(1, side * 0.12, LV.eave)
      beam(s, [at[0] + 0.01, at[1], side * 0.02], [e[0] + 0.006, e[1], e[2]], 0.008, '#ffffff')
    }
    for (let i = 0; i < 3; i++) {
      const x = hull.rear - 0.07 - i * 0.035
      beam(s, [hull.rear - 0.03, 0.05, (i - 1) * 0.05], [x, 0.018, (i - 1) * 0.07], 0.004, '#d9d2c0')
      s.barrel(x, 0.018, (i - 1) * 0.07, 0.013, 0.03, ['#c9ced4', '#d0342a', '#8fb05a'][i]!, {along: 'z', sides: 7})
    }
  })
}

/** Szlaban na dachu, żeby pasażerowie czuli się jak w pociągu */
function zaPociag(s: Bryla, hull: Hull): void {
  const y = hull.roof
  for (let i = 0; i < 6; i++) s.box(-0.28 + i * 0.09, y + 0.012, 0.03, 0.09, 0.02, 0.02, i % 2 ? RED : WHITE, {bottom: true})
  s.box(-0.36, y - 0.01, 0.03, 0.05, 0.05, 0.05, '#3a3d45')
}

/** Ogórek, ŁAZ, Saurer, Ikarus 55, Škoda 9 Tr: wszystko okrągłe, nawet narożne szyby */
export function ogorek(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.66})
  const {c, look, v} = p
  const maska = v.id === 'paryski-balkon'
  const balkon = has(p, 'balkon')
  const zapasTyl = balkon ? 0.2 : 0.014
  const hull = new Hull(
    s,
    OBLY,
    LV,
    -p.h + zapasTyl,
    p.h - (maska ? 0.24 : 0.014),
    balkon ? flatEnd(OBLY.length) : TYL_OBLY,
    maska ? PRZOD_PLASKI : PRZOD_OBLY
  )
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const low = look.pattern === 'dol' ? c.accent : c.body
  const chrom = ['karosa', 'dyskobus'].includes(v.id) ? GOLD : '#dfe3e7'
  ribs(hull, [LV.belt - 0.06], chrom, 0.006, 0.006)
  ribs(hull, [0.96], shade(low, 0.8), 0.006, 0.005)
  const trolej = has(p, 'palaki')
  const cygaro = v.id === 'cygaro'
  const drzwiNa = balkon
    ? []
    : trolej
      ? [hull.front - 0.05, (hull.front + hull.rear) / 2 - 0.02, hull.rear + 0.06]
      : [hull.front - 0.04, hull.rear + 0.1]
  const style: Okna = {pane: cygaro ? 0.115 : 0.13, gap: 0.02, frame: chrom, lufcik: !cygaro}
  const color = glassFor(look.pattern)
  for (const x of drzwiNa) drzwi(hull, x, {color: shade(low, 0.85), wide: 0.11, s1: LV.top + 0.02})
  okna(
    hull,
    1,
    hull.rear + 0.02,
    hull.front - 0.015,
    drzwiNa.map(x => [x - 0.06, x + 0.06] as const),
    style,
    color
  )
  okna(hull, -1, hull.rear + 0.02, hull.front - 0.015, [], style, color)
  // Świetliki w krawędzi dachu
  if (!balkon)
    s.as({gloss: 0.9}, () => {
      const n = Math.max(3, Math.round((hull.front - hull.rear) / 0.17))
      for (let i = 0; i < n; i++) {
        const x = hull.rear + ((hull.front - hull.rear) * (i + 0.5)) / n
        hull.rect(x - 0.052, x + 0.052, LV.eave + 0.2, LV.eave + 0.75, '#7fb0c4', {lift: 0.004, glow: 0.7})
      }
    })
  os(s, maska ? p.h - 0.15 : p.h - 0.31, {skret: true, felga: c.accent, nadkole: maska ? null : undefined})
  os(s, -p.h + (balkon ? 0.42 : 0.33), {felga: c.accent})
  spod(s, hull.rear - (balkon ? 0 : 0.03), hull.front + 0.02)
  if (maska) maskaSilnika(p, hull, 0.24)
  else {
    czolo(p, hull, {
      dzielona: false,
      q: 1.92,
      s0: LV.belt - 0.08,
      s1: LV.top + 0.08,
      mask: chrom,
      tablica: LV.top + 0.52,
      lampy: {z: 0.1, s: 1.3, r: 0.026}
    })
    // Słupek na środku szyby i wąsy z chromu
    s.as({gloss: 0.8}, () => {
      hull.noseRect(1, 0, 0.05, LV.belt - 0.06, LV.top + 0.06, chrom, {lift: 0.012})
      hull.nose(
        1,
        [
          [0, 1.52],
          [0, 1.62],
          [2.6, 1.94],
          [2.6, 1.86]
        ],
        chrom,
        {lift: 0.01}
      )
    })
    lusterka(s, hull, 0.31, chrom, 0.1)
    if (has(p, 'zderzaki')) krata(s, hull)
  }
  if (balkon) pomost(p, hull, zapasTyl)
  else tyl(p, hull, {krata: v.id === 'laz-695' || cygaro, lampy: {z: 0.105, s: 1.2, pionowo: true}})
  if (v.id === 'laz-695')
    // Wloty powietrza jak uszy
    both(side => {
      s.bevel(hull.rear + 0.05, 0.355, side * 0.128, 0.12, 0.04, 0.03, shade(c.accent, 0.9), {r: 0.01})
      s.drobne(() => plate(s, hull.rear + 0.111, 1, side * 0.128 - 0.01, side * 0.128 + 0.01, 0.362, 0.386, DARK))
    })
  const y = hull.roof
  if (has(p, 'bagaznik')) bagaz(s, hull.rear + 0.1, hull.front - 0.16, y - 0.008, seedOf(p), 0.17)
  else dach(s, p, hull)
  if (v.id === 'postauto') trabka(s, hull)
  if (v.id === 'dyskobus') kula(s, 0, y)
  if (has(p, 'dzwonek')) horns(s, hull.front - 0.05, y - 0.01, 1, 0)
  return s
}

function krata(s: Bryla, hull: Hull): void {
  s.as({gloss: 0.8}, () => {
    for (const k of [0.9, 1.08, 1.26]) hull.noseRect(1, 0, 0.62, k, k + 0.09, CHROME, {lift: 0.012})
  })
}

/** Maska z silnikiem przed budą: szkolny i paryski */
function maskaSilnika(p: Part, hull: Hull, long: number): void {
  const s = hull.shape
  const {c} = p
  const x = hull.front + 0.045 + long / 2 - 0.02
  const top = 0.215
  s.bevel(x, 0.07, 0, long, top - 0.07, 0.2, c.front, {r: 0.025, top: shade(c.front, 1.08), edge: shade(c.front, 1.15)})
  // Błotniki nad kołami
  both(side => {
    s.bevel(p.h - 0.15, 0.125, side * 0.122, 0.19, 0.034, 0.066, p.v.id === 'szkolny-usa' ? '#1f1f22' : shade(c.front, 0.8), {r: 0.014})
  })
  const tip = x + long / 2
  const f = frame([tip + 0.001, 0.14, 0], [1, 0.05, 0])
  s.as({gloss: 0.7}, () => pane(s, f, 0, 0, 0.12, 0.09, '#2b2d33', 0.001))
  s.drobne(() => {
    rim(s, f, 0, 0, 0.12, 0.09, 0.008, 0.008, CHROME)
    for (let i = -2; i <= 2; i++) pane(s, f, i * 0.021, 0, 0.007, 0.086, CHROME, 0.004)
  })
  s.box(tip + 0.012, 0.045, 0, 0.022, 0.034, 0.28, p.v.id === 'szkolny-usa' ? '#1f1f22' : CHROME, {bottom: true})
  for (const side of [1, -1] as const) {
    headlight(s, [tip - 0.008, 0.155, side * 0.086], [1, 0.05, 0], 0.022, 1)
    s.ruch('migacz', 0, 0, side, () => flat(s, frame([tip + 0.004, 0.118, side * 0.088], [1, 0, 0]), circle(0.009, 6), '#c9761f', 0.003))
  }
  for (const z of [-0.064, 0.064])
    cabWindow(hull, 1, z, LV.belt - 0.02, LV.top + 0.02, 0.112, {frame: '#2b2d33', driver: z < 0, wiper: z > 0 ? -1 : 1})
  display(s, hull.onNose(1, 0, LV.eave + 0.06), p.look.sign ?? '', 0.21, 0.034, p.v.id === 'szkolny-usa' ? '#1f1f22' : undefined)
  mirror(s, hull.front + 0.03, 0.3, W - 0.004, 1, '#22252b')
}

/** Otwarty pomost z tyłu: schodek, słupek i poręcz, przy której się stoi */
function pomost(p: Part, hull: Hull, long: number): void {
  const s = hull.shape
  const {c} = p
  const [x1, x0] = [hull.rear, hull.rear - long + 0.014]
  const mid = (x0 + x1) / 2
  const tall = hull.lv === LV_PIETRO
  const y = tall ? 0.3 : hull.roof - 0.03
  s.box(mid, 0.05, 0, x1 - x0, 0.03, 0.28, '#6b4a30', {top: '#8a6a48', bottom: true})
  if (!tall) s.bevel(mid, y - 0.004, 0, x1 - x0 + 0.02, 0.026, 0.26, c.roof, {r: 0.01, bottom: true})
  s.box(x0 + 0.006, 0.08, 0, 0.012, 0.09, 0.28, c.accent, {bottom: true})
  s.box(mid, 0.08, -0.137, x1 - x0, 0.09, 0.008, c.accent, {bottom: true})
  beam(s, [x0 + 0.012, 0.08, 0.13], [x0 + 0.012, y, 0.13], 0.011, '#e8e2c8', 5)
  beam(s, [x0 + 0.012, 0.08, -0.13], [x0 + 0.012, y, -0.13], 0.011, '#e8e2c8', 5)
  s.drobne(() => {
    beam(s, [mid + 0.03, 0.08, 0.12], [mid + 0.03, y, 0.12], 0.009, '#e8e2c8', 4)
    beam(s, [x0 + 0.01, 0.2, -0.13], [x0 + 0.01, 0.2, 0.13], 0.009, '#e8e2c8', 4)
  })
  for (const side of [1, -1]) {
    const f = frame([x0 - 0.001, 0.12, side * 0.115], [-1, 0, 0])
    s.ruch('czerwona', -1, 0, 0, () => flat(s, f, circle(0.013, 8), RED, 0.003))
    s.ruch('stop', 0, 0, 0, () => flat(s, {...f, o: place(f, 0, 0.032)}, circle(0.013, 8), '#8f1f18', 0.003))
    s.ruch('migacz', 0, 0, side, () => flat(s, {...f, o: place(f, 0, -0.03)}, circle(0.011, 8), '#a8641a', 0.003))
  }
  s.open.push({right: {x: mid, y: 0.08, z: 0.02, turn: Math.PI / 2, r: 0.036}, pose: 1})
}

function trabka(s: Bryla, hull: Hull): void {
  const y = hull.roof + 0.03
  s.as({gloss: 0.85}, () => {
    for (const [z, l] of [
      [0.05, 0.13],
      [0, 0.16],
      [-0.05, 0.1]
    ] as const) {
      const x = hull.front - 0.06
      beam(s, [x - l, y, z], [x, y, z], 0.012, GOLD, 5)
      s.barrel(x + 0.008, y, z, 0.02, 0.018, GOLD, {sides: 7, cap: '#7a5210'})
    }
  })
}

function kula(s: Bryla, x: number, y: number): void {
  beam(s, [x, y - 0.01, 0], [x, y + 0.05, 0], 0.014, '#3a3d45')
  s.ruch('wiatrak', x, 0, 0, () =>
    s.as({gloss: 1, neon: 0.35}, () =>
      s.ico(x, y + 0.1, 0, 0.062, ['#f4f7fb', '#b8d8ff', '#ffc4ec', '#fff3b0', '#c9ced4'], {seed: 3, jag: 0})
    )
  )
}

/** Żółty szkolny z Ameryki: długa maska, czarne pasy i znak stop na wysięgniku */
export function szkolny(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c} = p
  const hull = new Hull(s, MIEJSKI, LV, -p.h + 0.014, p.h - 0.285, PRZOD_PLASKI, PRZOD_PLASKI)
  hull.skin(skinOf(p, hull, {mask: false}))
  ribs(hull, [1.1, 1.5, 1.9], c.accent, 0.009, 0.006)
  const door = hull.front - 0.05
  const style: Okna = {pane: 0.085, gap: 0.014, frame: '#2b2d33', lufcik: true}
  drzwi(hull, door, {color: shade(c.body, 0.85), wide: 0.1})
  okna(hull, 1, hull.rear + 0.02, hull.front - 0.012, [[door - 0.055, door + 0.055]], style, GLASS)
  okna(hull, -1, hull.rear + 0.02, hull.front - 0.012, [], style, GLASS)
  os(s, p.h - 0.15, {skret: true, felga: '#2b2d33', nadkole: null, r: 0.07})
  os(s, -p.h + 0.4, {felga: '#2b2d33', r: 0.07})
  spod(s, -p.h + 0.03, hull.front)
  maskaSilnika(p, hull, 0.29)
  tyl(p, hull, {krata: false})
  // Błyskające lampy z przodu i z tyłu, po dwie
  for (const [x, end] of [
    [hull.front + 0.03, 1],
    [hull.rear - 0.03, -1]
  ] as const)
    for (const z of [0.1, -0.1]) {
      const f = frame([x, 0.392, z], [end, 0, 0])
      drum(s, f, 0.02, 0.012, 8, DARK, null)
      s.ruch('lampka', 0, 0, z > 0 ? 0 : 2, () => flat(s, f, circle(0.016, 8), '#ff2a1a', 0.01))
    }
  // Znak stop wychyla się z lewej burty razem z drzwiami, ale widać go zawsze
  const f = frame([hull.front - 0.12, 0.17, -W - 0.05], [-0.2, 0, -1])
  beam(s, [hull.front - 0.12, 0.17, -W], [hull.front - 0.12, 0.17, -W - 0.05], 0.01, '#2b2d33')
  flat(s, f, circle(0.045, 8, 0, 0, Math.PI / 8), '#f4f1e8', 0.001)
  flat(s, f, circle(0.039, 8, 0, 0, Math.PI / 8), '#c8231c', 0.002)
  s.drobne(() => write(s, f, 'STOP', 0.022, '#ffffff', {lift: 0.003, bold: 1.4}))
  vent(s, 0.1, hull.roof - 0.004, 0, c.roof)
  vent(s, -0.35, hull.roof - 0.004, 0, c.roof)
  s.marks.push({kind: 'spaliny', at: [-p.h - 0.01, 0.05, 0.08]})
  return s
}

/** Nyska, ogórkowy Volkswagen, matatu i pesero: busik, który myśli, że jest autobusem */
export function busik(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.66})
  const {c, look, v} = p
  const hipis = look.nose === 'oply'
  const duzy = ['matatu', 'pesero', 'busik-tatry'].includes(v.id)
  const profile = duzy ? VAN.map(([z, y]) => [z * 1.08, y * 1.1] as const) : VAN
  const hull = kadlub(s, p, {profile, przod: hipis ? PRZOD_OBLY : duzy ? PRZOD_NISKI : TYL_OBLY, tyl: hipis ? TYL_OBLY : PRZOD_PLASKI})
  const w = profile[1]![0]
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  ribs(hull, [LV.belt - 0.05], hipis ? '#f7f1e1' : '#dfe3e7', 0.006, 0.005)
  const door = hull.front - (hipis ? 0.12 : 0.2)
  drzwi(hull, door, {color: shade(look.pattern === 'dol' ? c.accent : c.body, 0.92), wide: 0.12, s1: LV.top - 0.02, leaves: 1})
  const style: Okna = {pane: 0.115, gap: 0.018, frame: hipis ? '#e8ecef' : '#33363d'}
  okna(hull, 1, hull.rear + 0.025, hull.front - 0.01, [[door - 0.065, door + 0.065]], style, GLASS)
  okna(hull, -1, hull.rear + 0.025, hull.front - 0.01, [], style, GLASS)
  const r = duzy ? 0.062 : 0.054
  for (const [x, skret] of [
    [p.h - 0.21, true],
    [-p.h + 0.24, false]
  ] as const)
    os(s, x, {skret, r, z: w + 0.003, nadkole: null, felga: hipis ? '#f7f1e1' : '#c9ced4'})
  both(side => {
    // Własne nadkola, bo burta jest węższa niż w dużym autobusie
    for (const x of [p.h - 0.21, -p.h + 0.24]) {
      const f = frame([x, 0, side * (w + 0.0016)], [0, 0, side])
      const arch = Array.from({length: 8}, (_, i): [number, number] => {
        const a = (i / 7) * Math.PI
        return [Math.cos(a) * (r + 0.016), r + Math.sin(a) * (r + 0.016)]
      })
      flat(s, f, [[-r - 0.016, 0.044], [r + 0.016, 0.044], ...arch], '#17181c')
    }
  })
  spod(s, hull.rear - 0.02, hull.front + 0.01, 0.05)
  if (hipis) {
    czolo(p, hull, {q: 1.9, s0: LV.belt - 0.02, s1: LV.top - 0.04, mask: '#f7f1e1', tablica: null, lampy: {z: 0.088, s: 1.35, r: 0.026}})
    // Jasne V z przodu
    hull.nose(
      1,
      [
        [0, 0.95],
        [0, 1.6],
        [2.4, 1.98],
        [1.7, 1.98]
      ],
      '#f7f1e1',
      {lift: 0.004}
    )
    pacyfka(s, hull)
    for (const [x, side, col] of [
      [0.12, 1, '#ff7aa8'],
      [-0.2, 1, '#ffd23a'],
      [0.05, -1, '#ffd23a'],
      [-0.18, -1, '#ff8a3a']
    ] as const)
      s.drobne(() => kwiat(s, hull.onSide(x, 1.35, side), col))
    bagaz(s, -0.2, 0.12, hull.roof - 0.008, 5, 0.15)
  } else {
    czolo(p, hull, {
      q: duzy ? 2.2 : 1.6,
      s0: LV.belt - 0.12,
      s1: LV.top + 0.06,
      tablica: duzy ? LV.eave + 0.1 : null,
      lampy: {z: 0.092, s: 1.3, r: 0.021}
    })
  }
  lusterka(s, hull, 0.24)
  tyl(p, hull, {krata: false, lampy: {z: 0.105, s: 1.2, pionowo: true}})
  if (v.id === 'nysa') {
    // Różno na dachu: kiełbasa kręci się razem z kołami
    const y = hull.roof + 0.06
    for (const x of [-0.14, 0.14]) beam(s, [x, hull.roof - 0.01, 0], [x, y, 0], 0.012, '#5b6069')
    s.ruch('beben', 0, y, 0, () => {
      s.as({gloss: 0.7}, () => {
        s.barrel(0, y + 0.012, 0, 0.028, 0.2, '#b5452c', {sides: 7, cap: '#8a2f1e'})
        for (const x of [-0.06, 0, 0.06]) s.barrel(x, y + 0.013, 0, 0.0285, 0.012, '#7a2a1a', {sides: 7})
      })
    })
  }
  if (v.id === 'matatu') {
    // Głośniki na dachu i neony pod progiem
    for (const x of [-0.18, 0.02]) {
      s.bevel(x, hull.roof - 0.01, 0, 0.14, 0.1, 0.17, '#1b1c22', {r: 0.012})
      const f = frame([x + 0.071, hull.roof + 0.042, 0], [1, 0, 0])
      s.ruch('lampka', 0, 0, x > -0.1 ? 0 : 2, () => flat(s, f, circle(0.03, 9), '#28d3c8', 0.002))
      flat(s, f, circle(0.018, 8), '#0f1013', 0.004)
    }
    s.as({neon: 1}, () => both(side => slat(s, hull.onSide(-0.02, 0.15, side), 0, 0, 0.7, 0.008, 0.004, '#ff3f7f')))
  }
  if (has(p, 'graffiti') && !hipis) graffiti(hull, -0.1, -1, 4)
  if (v.id === 'pesero') {
    const y = hull.roof
    s.cylinder(-0.1, y - 0.01, 0, 0.04, 0.05, '#c96a3a', {sides: 8, r2: 0.052})
    s.cylinder(-0.1, y + 0.04, 0, 0.026, 0.13, '#3f8f4e', {sides: 7, r2: 0.022, top: '#58b068'})
    for (const e of [1, -1]) {
      beam(s, [-0.1, y + 0.1, e * 0.02], [-0.1, y + 0.1, e * 0.055], 0.022, '#3f8f4e', 5)
      beam(s, [-0.1, y + 0.095, e * 0.052], [-0.1, y + 0.145, e * 0.052], 0.02, '#58b068', 5)
    }
  }
  s.marks.push({kind: 'spaliny', at: [-p.h - 0.01, 0.05, 0.06]})
  return s
}

function pacyfka(s: Bryla, hull: Hull): void {
  const f = hull.onNose(1, 0, 1.42)
  flat(s, f, circle(0.03, 12), '#2f8a7d', 0.0068)
  flat(s, f, circle(0.024, 12), '#f7f1e1', 0.0076)
  pane(s, f, 0, 0, 0.006, 0.048, '#2f8a7d', 0.0084)
  for (const e of [1, -1]) {
    const [a, b] = [Math.cos(-0.8), Math.sin(-0.8)]
    flat(
      s,
      f,
      e > 0
        ? [
            [0, -0.002],
            [a * 0.024, b * 0.024],
            [a * 0.024 + 0.004, b * 0.024 + 0.005],
            [0.002, 0.004]
          ]
        : [
            [0, -0.002],
            [-0.002, 0.004],
            [-a * 0.024 - 0.004, b * 0.024 + 0.005],
            [-a * 0.024, b * 0.024]
          ],
      '#2f8a7d',
      0.0086
    )
  }
}

function kwiat(s: Bryla, f: Frame, color: string): void {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    flat(s, f, circle(0.013, 6, Math.cos(a) * 0.015, Math.sin(a) * 0.015), color, 0.006)
  }
  flat(s, f, circle(0.009, 6), '#fff3cf', 0.0075)
}

/** Król drogi z Manili: chrom, konik na masce, otwarte boki i chorągiewki */
export function jeepney(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.85})
  const {c} = p
  const profile = VAN.map(([z, y]) => [z * 1.06, y * 1.06] as const)
  const hull = new Hull(s, profile, LV, -p.h + 0.05, p.h - 0.27, PRZOD_PLASKI, PRZOD_PLASKI)
  hull.skin(skinOf(p, hull, {mask: false}))
  ribs(hull, [1.15], c.accent, 0.014, 0.006)
  ribs(hull, [1.45], c.front, 0.014, 0.006)
  ribs(hull, [1.75], c.roof, 0.014, 0.006)
  // Boki bez szyb: długie otwory, a w nich dwie ławki ludzi
  for (const side of [1, -1] as const)
    okna(hull, side, hull.rear + 0.02, hull.front - 0.02, [], {pane: 0.21, gap: 0.014, frame: '#e8ecef'}, '#2a2220')
  const x = hull.front + 0.03 + 0.12
  s.bevel(x, 0.07, 0, 0.25, 0.13, 0.17, c.body, {r: 0.02, top: '#eef2f5', edge: '#ffffff'})
  const tip = x + 0.125
  const f = frame([tip + 0.001, 0.13, 0], [1, 0, 0])
  s.drobne(() => {
    for (let i = -3; i <= 3; i++) pane(s, f, i * 0.02, 0, 0.011, 0.09, i % 2 ? '#8b919b' : '#f4f7fa', 0.003)
    rim(s, f, 0, 0, 0.15, 0.096, 0.008, 0.01, '#ffffff')
  })
  both(side => {
    s.bevel(p.h - 0.15, 0.115, side * 0.115, 0.18, 0.03, 0.07, c.accent, {r: 0.013})
    headlight(s, [tip - 0.012, 0.15, side * 0.096], [1, 0.05, 0], 0.022, 1)
    s.ruch('migacz', 0, 0, side, () => flat(s, frame([tip + 0.004, 0.105, side * 0.092], [1, 0, 0]), circle(0.01, 6), '#c9761f', 0.003))
  })
  s.box(tip + 0.014, 0.04, 0, 0.022, 0.034, 0.27, '#f4f7fa', {bottom: true})
  // Konik na masce
  s.as({gloss: 1}, () => {
    s.box(x + 0.05, 0.205, 0, 0.05, 0.022, 0.018, '#f4f7fa')
    beam(s, [x + 0.07, 0.215, 0], [x + 0.092, 0.25, 0], 0.016, '#f4f7fa', 5)
    s.box(x + 0.1, 0.243, 0, 0.026, 0.014, 0.012, '#f4f7fa')
    for (const e of [0.03, 0.068]) beam(s, [x + e, 0.195, 0], [x + e + 0.01, 0.21, 0], 0.008, '#c9ced4')
  })
  for (const z of [-0.058, 0.058])
    cabWindow(hull, 1, z, LV.belt - 0.02, LV.top, 0.1, {frame: '#e8ecef', driver: z < 0, wiper: z > 0 ? -1 : 1})
  // Tablica z imieniem i korona nad szybą
  const g = frame([hull.front + 0.035, hull.roof + 0.012, 0], [1, 0.1, 0])
  pane(s, g, 0, 0, 0.27, 0.06, c.accent, 0)
  pane(s, {...g, r: [-g.r[0], -g.r[1], -g.r[2]], n: [-g.n[0], -g.n[1], -g.n[2]]}, 0, 0, 0.27, 0.06, shade(c.accent, 0.7), 0)
  s.drobne(() => {
    rim(s, g, 0, 0, 0.27, 0.06, 0.006, 0.006, GOLD)
    tabliczka(s, {f: g, h: 0.034, w: 0.25, color: '#fff3cf', neon: 0, lift: 0.004, bold: 1.5}, p.look.sign ?? '')
    for (let i = 0; i < 7; i++) {
      const z = -0.12 + i * 0.04
      const col = ['#e0322f', '#ffd23a', '#2f6fc0', '#58b068'][i % 4]!
      s.tri(
        [hull.front + 0.04, hull.roof - 0.02, z - 0.014],
        [hull.front + 0.046, hull.roof - 0.05, z],
        [hull.front + 0.04, hull.roof - 0.02, z + 0.014],
        col
      )
      s.tri(
        [hull.front + 0.04, hull.roof - 0.02, z + 0.014],
        [hull.front + 0.046, hull.roof - 0.05, z],
        [hull.front + 0.04, hull.roof - 0.02, z - 0.014],
        col
      )
    }
    // Lusterek nigdy za wiele
    for (const e of [1, -1])
      for (let i = 0; i < 3; i++) {
        beam(s, [x - 0.02 + i * 0.05, 0.19, e * 0.08], [x - 0.01 + i * 0.05, 0.235, e * 0.12], 0.006, '#c9ced4')
        s.box(x - 0.01 + i * 0.05, 0.232, e * 0.124, 0.012, 0.022, 0.018, '#f4f7fa')
      }
  })
  bagaz(s, hull.rear + 0.04, hull.front - 0.1, hull.roof - 0.008, seedOf(p), 0.18)
  flag(s, hull.front - 0.03, hull.roof, 0.1, {h: 0.14, top: '#2f6fc0', low: '#e0322f'})
  flag(s, hull.front - 0.03, hull.roof, -0.1, {h: 0.14, top: '#ffd23a', low: '#e0322f'})
  os(s, p.h - 0.15, {skret: true, r: 0.06, nadkole: null, z: 0.142, felga: '#f4f7fa'})
  os(s, -p.h + 0.28, {r: 0.06, nadkole: null, z: 0.147, felga: '#f4f7fa'})
  spod(s, -p.h + 0.06, hull.front, 0.05)
  tyl(p, hull, {krata: false, okno: false, lampy: {z: 0.11, s: 1.2, pionowo: true}})
  // Wejście z tyłu: schodek i daszek
  s.box(hull.rear - 0.06, 0.045, 0, 0.05, 0.012, 0.16, '#c9ced4', {bottom: true})
  const back = frame([hull.rear - 0.046, 0.2, 0], [-1, 0, 0])
  pane(s, back, 0, -0.01, 0.11, 0.2, '#2a2220', 0.002, 0.5)
  s.marks.push({kind: 'spaliny', at: [-p.h, 0.05, 0.08]})
  return s
}

/** Autobusy malowane ręcznie: Jaipur i Karaczi. Im bliżej, tym więcej widać. */
export function malowany(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.6})
  const {c, v} = p
  const korona = v.id === 'karaczi'
  const hull = kadlub(s, p, {profile: MIEJSKI, przod: PRZOD_PLASKI, tyl: PRZOD_PLASKI, zapas: 0.03})
  hull.skin(skinOf(p, hull, {mask: false}))
  hull.rect(hull.rear, hull.front, 1.62, 1.95, c.accent)
  hull.rect(hull.rear, hull.front, LV.top + 0.1, LV.eave - 0.05, c.roof)
  const door = [hull.front - 0.07, hull.rear + 0.14]
  for (const x of door) drzwi(hull, x, {color: c.front, wide: 0.11, leaves: 1})
  const style: Okna = {pane: 0.12, gap: 0.02, frame: c.front}
  okna(
    hull,
    1,
    hull.rear + 0.02,
    hull.front - 0.015,
    door.map(x => [x - 0.06, x + 0.06] as const),
    style,
    GLASS
  )
  okna(hull, -1, hull.rear + 0.02, hull.front - 0.015, [], style, GLASS)
  // Medaliony na burcie: co drugi inny
  const kolory = korona ? ['#f2c230', '#d63a3a', '#f4f1e8', '#e58fc0'] : ['#f5b52e', '#ffffff', '#1f9e8f', '#d63a7a']
  s.drobne(() =>
    both(side => {
      for (let i = 0; i < 8; i++) {
        const x = hull.rear + 0.09 + i * ((hull.front - hull.rear - 0.16) / 7)
        const f = hull.onSide(x, 1.32, side)
        if (Math.abs(x - (p.h - 0.29)) < 0.11 || Math.abs(x + p.h - 0.34) < 0.11) continue
        const a = kolory[i % 4]!
        const b = kolory[(i + 1) % 4]!
        flat(s, f, circle(0.026, 8, 0, 0, Math.PI / 8), a, 0.004)
        for (let k = 0; k < 4; k++) {
          const t = (k / 4) * Math.PI * 2
          flat(s, f, circle(0.009, 5, Math.cos(t) * 0.014, Math.sin(t) * 0.014), b, 0.0052)
        }
      }
      for (let i = 0; i < 14; i++) {
        const x = hull.rear + 0.03 + i * ((hull.front - hull.rear - 0.06) / 13)
        const f = hull.onSide(x, 1.79, side)
        flat(
          s,
          f,
          [
            [0, -0.012],
            [0.012, 0],
            [0, 0.012],
            [-0.012, 0]
          ],
          kolory[i % 4]!,
          0.006
        )
      }
    })
  )
  const u = uklad(p)
  for (const o of u.osie) os(s, o.x, {skret: o.skret, felga: kolory[0]})
  spod(s, -p.h + 0.03, p.h - 0.03)
  czolo(p, hull, {dzielona: true, tablica: null, lampy: {z: 0.106, s: 1.25, r: 0.022}})
  const y = hull.roof
  if (korona) {
    // Dziób nad szoferką, na nim paw, a pod zderzakiem dzwoneczki
    const f = frame([p.h - 0.03, y + 0.035, 0], [1, 0.12, 0])
    const arch: [number, number][] = [
      [-0.15, -0.05],
      [0.15, -0.05],
      [0.15, 0.03],
      [0.07, 0.075],
      [0, 0.095],
      [-0.07, 0.075],
      [-0.15, 0.03]
    ]
    flat(s, f, arch, c.accent, 0)
    flat(s, {...f, r: [-f.r[0], -f.r[1], -f.r[2]], n: [-f.n[0], -f.n[1], -f.n[2]]}, arch, shade(c.accent, 0.7), 0)
    s.drobne(() => {
      for (let i = -3; i <= 3; i++)
        flat(s, f, circle(0.013, 7, i * 0.036, 0.046 - Math.abs(i) * 0.008), i % 2 ? '#1f6f5c' : '#2a4fa0', 0.003)
      for (let i = -3; i <= 3; i++) flat(s, f, circle(0.006, 6, i * 0.036, 0.046 - Math.abs(i) * 0.008), '#f2c230', 0.004)
      const pole = {f: {...f, o: place(f, 0, -0.022)}, h: 0.034, w: 0.27, color: c.front, neon: 0, lift: 0.004, bold: 1.6}
      tabliczka(s, pole, p.look.sign ?? '')
      for (let i = 0; i < 9; i++) {
        const z = -0.13 + i * 0.0325
        beam(s, [p.h - 0.016, 0.075, z], [p.h - 0.016, 0.04, z], 0.004, GOLD)
        s.ico(p.h - 0.016, 0.034, z, 0.009, GOLD)
      }
    })
  } else {
    const f = hull.onNose(1, 0, LV.eave + 0.05)
    s.drobne(() => {
      pane(s, f, 0, 0, 0.24, 0.036, '#f4f1e8', 0.005)
      tabliczka(s, {f, h: 0.026, w: 0.22, color: '#c8231c', neon: 0, lift: 0.007, bold: 1.5}, p.look.sign ?? '')
    })
    // Wianek z aksamitek
    for (let i = 0; i < 7; i++) {
      const z = -0.09 + i * 0.03
      s.ico(p.h - 0.022, 0.2 - (1 - ((i - 3) / 3) ** 2) * 0.035, z, 0.012, i % 2 ? '#ff9a1f' : '#ffd23a', {seed: i})
    }
  }
  lusterka(s, hull, 0.32, c.accent)
  tyl(p, hull, {krata: false})
  bagaz(s, hull.rear + 0.06, hull.front - 0.12, y - 0.008, seedOf(p))
  s.marks.push({kind: 'spaliny', at: [-p.h - 0.01, 0.06, -0.09]})
  return s
}

/** Akwarium z Manhattanu i babcia z Valparaíso: szyba jak kula i pochylone okna */
export function akwarium(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.72})
  const {c, look} = p
  const hull = kadlub(s, p, {profile: MIEJSKI, przod: PRZOD_OBLY, tyl: TYL_OBLY})
  hull.skin(skinOf(p, hull, {mask: false}))
  const low = look.pattern === 'dol' ? c.accent : c.body
  if (look.pattern === 'dol') decorate(p, hull)
  // Ryflowana blacha
  ribs(hull, [1.05, 1.2, 1.35, 1.5, 1.65], shade(low, 1.16), 0.004, 0.004)
  hull.rect(hull.rear, hull.front, LV.belt - 0.12, LV.belt + 0.02, c.accent, {lift: 0.004})
  const u = uklad(p)
  const doors = [hull.front - 0.03, (u.osie[0]!.x + u.osie[1]!.x) / 2 - 0.08]
  for (const x of doors) drzwi(hull, x, {color: shade(low, 0.9), wide: 0.12})
  const style: Okna = {pane: 0.13, gap: 0.02, skos: 0.045}
  okna(
    hull,
    1,
    hull.rear + 0.05,
    hull.front - 0.02,
    doors.map(x => [x - 0.085, x + 0.085] as const),
    style,
    GLASS
  )
  okna(hull, -1, hull.rear + 0.05, hull.front - 0.03, [], style, GLASS)
  for (const o of u.osie) os(s, o.x, {skret: o.skret})
  spod(s, hull.rear - 0.02, hull.front + 0.03)
  czolo(p, hull, {q: 2.72, s0: LV.belt - 0.55, s1: LV.top + 0.3, tablica: LV.eave + 0.05, lampy: {z: 0.098, s: 1.1, r: 0.019}})
  lamps(hull, 1, {z: 0.06, s: 1.1, r: 0.017, red: false, up: 0.04})
  s.as({gloss: 0.8}, () => hull.noseRect(1, 0, 0.05, LV.belt - 0.55, LV.top + 0.28, CHROME, {lift: 0.012}))
  if (has(p, 'zderzaki')) krata(s, hull)
  lusterka(s, hull, 0.3, CHROME, 0.1)
  tyl(p, hull, {lampy: {z: 0.105, s: 1.15, pionowo: true}})
  dach(s, p, hull)
  return s
}

/** Wielbłąd z Hawany: ciągnik, a za nim naczepa z dwoma garbami */
export function camello(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c} = p
  const cab = p.cabFront ? 0.3 : 0
  const [x0, x1] = [-p.h + (p.cabRear ? 0.014 : 0.004), p.h - (p.cabFront ? cab + 0.05 : 0.004)]
  const garb: Profile = MIEJSKI.map(([z, y], i) => [z, i < 2 ? y + 0.03 : y + 0.075] as const)
  const niz: Profile = MIEJSKI.map(([z, y], i) => [z, i < 2 ? y : y * 0.96] as const)
  // Garb jest nad osiami, a między nimi podłoga leży nisko
  const split = p.cabFront ? x1 - 0.42 : x0 + 0.42
  const parts: [number, number, Profile, boolean][] = p.cabFront
    ? [
        [split, x1, garb, true],
        [x0, split, niz, false]
      ]
    : [
        [split, x1, niz, false],
        [x0, split, garb, true]
      ]
  let tylny: Hull | null = null
  for (const [a, b, profile, wysoko] of parts) {
    const hull = new Hull(s, profile, LV, a, b, flatEnd(7), flatEnd(7))
    hull.skin((part, _ring, band) =>
      part !== 'bok' ? shade(c.body, 0.85) : band >= LV.edge ? c.roof : band === 0 ? shade(c.body, 0.6) : c.body
    )
    hull.rect(a, b, 1.5, 1.9, c.accent)
    const door = wysoko ? [] : [(a + b) / 2]
    for (const x of door) drzwi(hull, x, {color: shade(c.body, 0.75), wide: 0.15})
    const style: Okna = {pane: 0.13, gap: 0.03, frame: '#3a3d45', s0: LV.belt + 0.3}
    okna(
      hull,
      1,
      a + 0.025,
      b - 0.02,
      door.map(x => [x - 0.08, x + 0.08] as const),
      style,
      GLASS
    )
    okna(hull, -1, a + 0.025, b - 0.02, [], style, GLASS)
    if (wysoko) tylny = hull
    vent(s, (a + b) / 2, hull.roof - 0.004, 0, shade(c.roof, 1.2))
  }
  if (p.cabRear && tylny) {
    for (const x of [-p.h + 0.17, -p.h + 0.32]) os(s, x)
    tyl(p, tylny, {krata: false})
  }
  if (p.cabFront) {
    // Ciągnik siodłowy
    const mid = p.h - cab / 2 - 0.02
    s.bevel(mid + 0.06, 0.09, 0, 0.17, 0.25, 0.27, c.front, {r: 0.025, top: shade(c.front, 1.1)})
    s.box(mid - 0.08, 0.075, 0, 0.3, 0.05, 0.16, '#33363d', {bottom: true})
    const tip = mid + 0.146
    const f = frame([tip, 0.255, 0], [1, 0.03, 0])
    s.as({gloss: 0.92}, () => pane(s, f, 0, 0, 0.22, 0.085, GLASS, 0.002, 0.2))
    s.drobne(() => {
      rim(s, f, 0, 0, 0.22, 0.085, 0.008, 0.007, '#2b2d33')
      pane(s, f, 0, 0, 0.007, 0.085, '#2b2d33', 0.005)
      kierowca(s, {...f, o: place(f, -0.055, -0.012, -0.004)})
      for (const k of [-0.075, -0.09, -0.105]) pane(s, f, 0, k, 0.14, 0.007, '#2b2d33', 0.004)
      both(side => {
        const g = frame([mid + 0.07, 0.255, side * 0.1351], [0, 0, side])
        pane(s, g, 0, 0, 0.1, 0.075, GLASS, 0.002, 0.3)
        rim(s, g, 0, 0, 0.1, 0.075, 0.006, 0.005, '#2b2d33')
      })
    })
    for (const side of [1, -1] as const) {
      headlight(s, [tip - 0.006, 0.125, side * 0.1], [1, 0.03, 0], 0.02, 1)
      s.ruch('migacz', 0, 0, side, () => flat(s, frame([tip, 0.158, side * 0.108], [1, 0, 0]), circle(0.01, 6), '#c9761f', 0.004))
    }
    s.box(tip + 0.004, 0.05, 0, 0.024, 0.04, 0.29, shade(c.front, 0.5), {bottom: true})
    display(s, frame([tip - 0.004, 0.318, 0], [1, 0.1, 0]), p.look.sign ?? '', 0.18, 0.028)
    os(s, mid + 0.05, {skret: true, nadkole: null, r: 0.064, z: 0.142})
    os(s, mid - 0.15, {nadkole: null, r: 0.064, z: 0.142})
    exhaust(s, mid - 0.045, 0.33, 0.115, 0.13, 0.012, '#aab1ba')
    mirror(s, tip, 0.29, 0.135, 1, '#22252b')
  } else s.box(0, 0.03, 0, 2 * p.h - 0.5, 0.03, 0.24, '#24262b', {bottom: true})
  return s
}

/** Londyn, Berlin, Hongkong: dwa piętra, a na górze z przodu najlepsze miejsca */
export function pietrus(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.66})
  const {c, look, v} = p
  const londyn = has(p, 'balkon')
  const nowy = has(p, 'klimatyzator')
  const zapasTyl = londyn ? 0.17 : 0.014
  const hull = new Hull(s, PIETROWY, LV_PIETRO, -p.h + 0.014, p.h - 0.014, PIETRO_PRZOD, PIETRO_PRZOD)
  const base = skinOf(p, hull, {mask: false})
  hull.skin((part, ring, band) => {
    if (part === 'bok' && band >= 2 && band < 3) return look.pattern === 'pas' ? c.body : base(part, ring, band)
    return band >= LV_PIETRO.edge ? c.roof : part === 'bok' ? c.body : base(part, ring, band)
  })
  if (look.pattern === 'skos') decorate(p, hull)
  // Listwa między piętrami: po niej liczy się, ile to ma pięter
  hull.rect(hull.rear, hull.front, 3.3, 3.62, c.accent, {lift: 0.004})
  if (!nowy) hull.rect(hull.rear, hull.front, 1.86, 1.98, c.accent, {lift: 0.004})
  const style: Okna = {
    pane: nowy ? 0.2 : 0.125,
    gap: nowy ? 0.01 : 0.02,
    frame: nowy ? undefined : londyn ? c.body : '#2b2d33',
    lufcik: !nowy
  }
  if (nowy)
    for (const [a, b] of [
      [2, 3.02],
      [3.98, 5.02]
    ] as const)
      hull.rect(hull.rear, hull.front, a, b, '#15181d', {lift: 0.0042})
  const doors = londyn ? [] : [hull.front - 0.07, -0.02]
  for (const x of doors) drzwi(hull, x, {color: nowy ? '#23272d' : shade(c.body, 0.85), wide: 0.13, s0: 0.25, s1: 3})
  const x0 = hull.rear + (londyn ? zapasTyl + 0.02 : 0.02)
  okna(
    hull,
    1,
    x0,
    hull.front - 0.015,
    doors.map(x => [x - 0.07, x + 0.07] as const),
    {...style, s0: 2.1, s1: 2.94},
    GLASS
  )
  okna(hull, -1, x0, hull.front - 0.015, [], {...style, s0: 2.1, s1: 2.94}, GLASS)
  for (const side of [1, -1] as const) okna(hull, side, hull.rear + 0.02, hull.front - 0.015, [], {...style, s0: 4.1, s1: 4.92}, GLASS)
  const u = uklad(p)
  for (const o of u.osie) os(s, o.x, {skret: o.skret, felga: londyn ? c.accent : '#c9ced4'})
  spod(s, -p.h + 0.03, p.h - 0.03)
  // Przód: na dole kierowca, na górze turyści
  if (londyn) {
    // Pół szoferki: silnik stoi obok kierowcy pod własną maską
    s.box(hull.front + 0.028, 0.08, 0.075, 0.06, 0.14, 0.11, c.body, {top: shade(c.body, 1.15), bottom: true})
    s.drobne(() => {
      const f = frame([hull.front + 0.0585, 0.145, 0.075], [1, 0, 0])
      for (let i = -2; i <= 2; i++) pane(s, f, i * 0.016, 0, 0.007, 0.1, CHROME, 0.002)
      rim(s, f, 0, 0, 0.09, 0.11, 0.006, 0.006, CHROME)
    })
    cabWindow(hull, 1, -0.07, 1.9, 2.98, 0.118, {frame: '#2b2d33', driver: true})
  } else {
    windscreen(hull, 1, 0.98, 1.7, 3, {mask: '#15181d', inset: 0.05, driver: false})
    s.drobne(() => kierowca(s, hull.onNose(1, -0.07, 2.3)))
  }
  display(s, hull.onNose(1, 0, 3.48), look.sign ?? '', 0.22, londyn ? 0.05 : 0.036, londyn ? '#fff3d0' : undefined)
  windscreen(hull, 1, 0.98, 4.02, 5, {mask: nowy ? '#15181d' : shade(c.body, 0.8), inset: 0.06, driver: false, wipers: false})
  lamps(hull, 1, {z: 0.112, s: 1.2, r: 0.02, red: false, up: 0.04})
  migacze(hull, 0.075, 1.2)
  s.as({gloss: 0.3}, () => hull.noseRect(1, 0, 1.96, 0.1, 0.8, shade(c.body, 0.45), {lift: 0.007}))
  tablicaRej(s, hull, 1)
  mirror(s, hull.front + 0.04, 0.28, W - 0.004, 1, '#22252b')
  // Tył
  if (londyn) {
    // Wejście jest wycięte w narożniku: ciemna wnęka, słupek i schodki na piętro
    hull.rect(hull.rear, hull.rear + zapasTyl, 0.3, 2.98, '#3a2a20', {lift: 0.005, only: 1})
    hull.rect(hull.rear + zapasTyl - 0.045, hull.rear + zapasTyl - 0.004, 0.6, 2.6, '#8a6a48', {lift: 0.0062, only: 1, glow: 0.4})
    beam(s, [hull.rear + 0.012, 0.06, W + 0.004], [hull.rear + 0.012, 0.3, W + 0.004], 0.013, '#f2e6c4', 5)
    s.box(hull.rear + zapasTyl / 2, 0.045, W + 0.004, zapasTyl, 0.014, 0.02, '#c9a24a', {bottom: true})
    s.open.push({right: {x: hull.rear + 0.07, y: 0.075, z: W - 0.02, turn: 0, r: 0.034}, pose: 1})
  }
  windscreen(hull, -1, 0.7, 4.1, 4.92, {mask: shade(c.body, 0.8), inset: 0.06, driver: false, wipers: false})
  if (!londyn) windscreen(hull, -1, 0.7, 2.1, 2.92, {mask: '#15181d', inset: 0.06, driver: false, wipers: false})
  tylne(hull, 0.122, 1.1, {pionowo: true})
  s.as({gloss: 0.3}, () => hull.noseRect(-1, 0, 1.96, 0.1, 0.72, shade(c.body, 0.4), {lift: 0.007}))
  tablicaRej(s, hull, -1)
  const y = hull.roof
  if (nowy) cooler(s, -0.25, y, '#e4e7ea', {w: 0.26, d: 0.2, h: 0.034})
  else for (const x of [-0.25, 0.22]) vent(s, x, y - 0.004, 0, shade(c.roof, 1.15))
  if (londyn) {
    // Parasol, bo na górze zawsze pada
    beam(s, [-0.06, y - 0.01, 0], [-0.06, y + 0.12, 0], 0.01, '#2b2d33')
    s.cylinder(-0.06, y + 0.1, 0, 0.1, 0.045, '#1f2430', {sides: 8, r2: 0.012})
  }
  if (v.id === 'berlinski') antenna(s, 0.3, y)
  s.marks.push({kind: 'spaliny', at: [-p.h - 0.01, 0.06, -0.09]})
  return s
}

/** Autokar po lodowcu: zwykłe pudło na kołach od ładowarki */
export function lodowiec(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.6})
  const {c} = p
  const wyzej: Profile = TURYSTYCZNY.map(([z, y]) => [z, y + 0.095] as const)
  const hull = kadlub(s, p, {profile: wyzej, przod: PRZOD_NISKI, tyl: PRZOD_PLASKI})
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  okna(hull, 1, hull.rear + 0.02, hull.front - 0.12, [], {pane: 0.17, gap: 0.014, frame: '#2b2e35'}, GLASS)
  okna(hull, -1, hull.rear + 0.02, hull.front - 0.01, [], {pane: 0.17, gap: 0.014, frame: '#2b2e35'}, GLASS)
  drzwi(hull, hull.front - 0.055, {color: shade(c.body, 0.8), wide: 0.1, leaves: 1, s1: LV.top - 0.05})
  // Schodki, bo do drzwi trzeba się wspiąć
  s.drobne(() => {
    for (const k of [0.05, 0.1]) s.box(hull.front - 0.055, k, W + 0.012, 0.09, 0.008, 0.03, '#e0b23a', {bottom: true})
  })
  for (const [x, skret] of [
    [p.h - 0.27, true],
    [-p.h + 0.3, false]
  ] as const) {
    os(s, x, {r: 0.125, skret, z: W + 0.024, felga: '#e0b23a', nadkole: '#17181c'})
    // Bieżnik jak w traktorze
    s.ruch('kolo', x, 0.125, skret ? 1 : 0, () =>
      both(side => {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2
          s.box(x + Math.cos(a) * 0.121, 0.125 + Math.sin(a) * 0.121 - 0.008, side * (W + 0.002), 0.016, 0.016, 0.044, '#2f3138', {
            bottom: true
          })
        }
      })
    )
  }
  s.box(0, 0.075, 0, 2 * p.h - 0.16, 0.06, 0.18, '#2a2c31', {bottom: true})
  czolo(p, hull, {q: 2.35, s0: LV.belt - 0.55, s1: LV.top + 0.35, tablica: 1.62, lampy: {z: 0.112, s: 1.1, r: 0.021}})
  // Szperacze na dachu
  for (const z of [-0.09, -0.03, 0.03, 0.09])
    headlight(s, [hull.front + 0.004, hull.roof + 0.012, z], [1, -0.05, 0], 0.02, 1, {rim: '#2b2d33'})
  s.box(hull.front - 0.004, hull.roof - 0.012, 0, 0.018, 0.012, 0.24, '#2b2d33')
  lusterka(s, hull, 0.5, '#22252b', 0.08)
  tyl(p, hull)
  bagaz(s, hull.rear + 0.1, hull.front - 0.25, hull.roof - 0.008, 9, 0.18)
  s.marks.push({kind: 'spaliny', at: [-p.h - 0.01, 0.12, -0.09]})
  return s
}

/** Autobus na szczudłach: stoi okrakiem nad całą jezdnią, a auta przejeżdżają pod nim */
export function szczudla(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.75})
  const {c} = p
  // Środek jezdni jest na lewo od pasa, którym jedzie
  const os0 = -0.138 - W_PRAWO
  const half = 0.4
  const [y0, y1] = [0.52, 0.86]
  const [x0, x1] = [-p.h + (p.cabRear ? 0.03 : 0.045), p.h - (p.cabFront ? 0.03 : 0.045)]
  const mid = (x0 + x1) / 2
  const l = x1 - x0
  s.bevel(mid, y0, os0, l, y1 - y0, half * 2, c.body, {r: 0.06, top: c.roof, edge: shade(c.body, 1.05), bottom: true})
  both(side => {
    const z = os0 + side * half
    const f = frame([mid, (y0 + y1) / 2 + 0.03, z], [0, 0, side])
    s.as({gloss: 0.92}, () => {
      pane(s, f, 0, 0, l - 0.14, 0.15, '#15181d', 0.001)
      const n = 5
      for (let i = 0; i < n; i++) pane(s, f, ((i + 0.5) / n - 0.5) * (l - 0.16), 0, (l - 0.16) / n - 0.012, 0.13, '#4d7690', 0.003, 1)
    })
    pane(s, f, 0, -0.115, l - 0.13, 0.03, c.accent, 0.002)
    // Nogi z kołami w skarpetkach
    for (const e of [1, -1]) {
      const x = mid + e * (l / 2 - 0.2)
      s.bevel(x, 0.075, z - side * 0.028, 0.34, y0 - 0.06, 0.05, c.body, {r: 0.014, bottom: true})
      pane(s, frame([x, 0.2, z - side * 0.0025], [0, 0, side]), 0, 0, 0.3, 0.05, c.accent, 0.001)
      s.drobne(() => pane(s, frame([x, 0.36, z - side * 0.0025], [0, 0, side]), 0, 0, 0.2, 0.09, '#2b2e35', 0.001))
      for (const k of [-0.09, 0.09])
        s.ruch('kolo', x + k, 0.045, 0, () =>
          drum(s, frame([x + k, 0.045, z - side * 0.012], [0, 0, side]), 0.045, 0.014, 10, '#1b1c20', '#9aa1ab', 0, 0.036, -0.03)
        )
    }
  })
  for (let i = 0; i < 5; i++) {
    const x = mid + ((i + 0.5) / 5 - 0.5) * (l - 0.16)
    s.openings.push({x, y: (y0 + y1) / 2 + 0.03, z: os0 + half, w: 0.2, h: 0.13, door: false, key: i * 31})
  }
  if (p.cabFront || p.cabRear) {
    for (const end of [...(p.cabFront ? [1 as const] : []), ...(p.cabRear ? [-1 as const] : [])]) {
      const x = end > 0 ? x1 : x0
      wkladana(s, frame([x - end * 0.02, y1 + 0.03, os0], [end, 0.6, 0]), 0.5, 0.075)
      const f = frame([x, (y0 + y1) / 2 + 0.035, os0], [end, 0, 0])
      s.as({gloss: 0.95}, () => pane(s, f, 0, 0, half * 2 - 0.16, 0.15, '#22384a', 0.002, 0.15))
      s.drobne(() => {
        rim(s, f, 0, 0, half * 2 - 0.16, 0.15, 0.01, 0.01, '#15181d')
        if (end > 0) kierowca(s, {...f, o: place(f, 0, -0.03, -0.004)})
      })
      for (const side of [1, -1]) {
        const z = os0 + side * (half - 0.1)
        if (end > 0) headlight(s, [x - 0.004, y0 + 0.06, z], [1, 0, 0], 0.026, 1)
        else s.ruch('czerwona', -1, 0, 0, () => flat(s, frame([x - 0.002, y0 + 0.06, z], [-1, 0, 0]), circle(0.022, 8), RED, 0.003))
        s.ruch('migacz', 0, 0, side, () =>
          flat(s, frame([x + end * 0.002, y0 + 0.06, z - side * 0.06], [end, 0, 0]), circle(0.015, 7), '#c9761f', 0.003)
        )
        if (end < 0)
          s.ruch('stop', 0, 0, 0, () =>
            flat(s, frame([x - 0.002, y0 + 0.06, z - side * 0.12], [-1, 0, 0]), circle(0.02, 8), '#8f1f18', 0.003)
          )
      }
    }
  }
  if (!p.cabFront) for (const z of [-0.2, 0, 0.2]) s.box(p.h - 0.025, y0 + 0.05, os0 + z, 0.06, y1 - y0 - 0.1, 0.21, '#2b2d33')
  if (!p.cabRear) for (const z of [-0.2, 0, 0.2]) s.box(-p.h + 0.025, y0 + 0.05, os0 + z, 0.06, y1 - y0 - 0.1, 0.21, '#2b2d33')
  s.drobne(() => {
    const f = frame([mid, y1 + 0.001, os0], [0, 1, 0], [0, 0, -1])
    pane(s, f, 0, 0, l - 0.3, 0.3, '#22384a', 0.002)
    for (let i = 0; i < 4; i++) pane(s, f, ((i + 0.5) / 4 - 0.5) * (l - 0.32), 0, (l - 0.32) / 4 - 0.02, 0.26, '#2f5a80', 0.004)
  })
  return s
}
