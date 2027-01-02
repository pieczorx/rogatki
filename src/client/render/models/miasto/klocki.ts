import {hash, type Random} from '../../../../shared/random.ts'
import {type Look3D, Shape, shade, type Vec} from '../../kit.ts'
import {yardShape} from '../cars.ts'
import {linesOf} from '../litery.ts'

// Wspólne części domów, sklepów i podwórek: ściana jako układ współrzędnych, okna, daszki, dachy, płoty i zieleń

export const T = {
  krem: '#eadfc6',
  biel: '#f2eee4',
  piasek: '#dcc190',
  musztarda: '#d3a549',
  terakota: '#c67c5b',
  roz: '#d8a497',
  szalwia: '#a4b89d',
  blekit: '#93acc2',
  lawenda: '#aea3c4',
  szary: '#b9b4aa',
  grafit: '#4b505b',
  cegla: '#a5563f',
  ceglaC: '#84402f',
  beton: '#bdb8ad',
  betonC: '#938f88',
  asfalt: '#5f636f',
  papa: '#8f8e95',
  blacha: '#8b94a1',
  stal: '#5a626f',
  czern: '#2a2b33',
  drewno: '#a8753f',
  drewnoC: '#6f4a2c',
  drewnoJ: '#cfa268',
  trawa: '#7fae45',
  trawnik: '#8aba4c',
  ziemia: '#7d5d40',
  sciezka: '#cfc2a4',
  plyta: '#dad5c9',
  szyba: '#5a7f98',
  szybaC: '#38536a',
  czerwien: '#cf3a2e',
  zielen: '#2f8a5c',
  blekitM: '#2f78b0',
  zolty: '#f0bf2a',
  pomarancz: '#e5822c',
  woda: '#46abd0',
  granat: '#1d3157'
} as const

export const TYNKI = [T.krem, T.piasek, T.terakota, T.szalwia, T.blekit, T.roz, T.biel, T.musztarda, T.lawenda, T.szary] as const
export const DACHY = ['#c65f3b', '#d98a52', '#8b95a1', '#b8613f', '#a8846a', '#6a7482', '#8d9c76'] as const

export const nth = <V>(list: readonly V[], i: number): V => list[((Math.trunc(i) % list.length) + list.length) % list.length]!

// --- Ściana ---

/** Ściana jako kartka: a = w prawo patrząc z zewnątrz, y = w górę, wysunięcie = na zewnątrz */
export interface Wall {
  x: number
  y: number
  z: number
  rx: number
  rz: number
  ox: number
  oz: number
}

export const wall = (x: number, pz: number, turn: number, y = 0): Wall => ({
  x,
  y,
  z: pz,
  rx: Math.cos(turn),
  rz: -Math.sin(turn),
  ox: Math.sin(turn),
  oz: Math.cos(turn)
})

/** Ściana prostopadłościanu: 0 przód (+Z), 1 prawo (+X), 2 tył, 3 lewo */
export const wallOf = (cx: number, cz: number, w: number, d: number, side: 0 | 1 | 2 | 3, y = 0): Wall =>
  side === 0
    ? wall(cx, cz + d / 2, 0, y)
    : side === 1
      ? wall(cx + w / 2, cz, Math.PI / 2, y)
      : side === 2
        ? wall(cx, cz - d / 2, Math.PI, y)
        : wall(cx - w / 2, cz, -Math.PI / 2, y)

export const on = (w: Wall, a: number, y: number, out: number): Vec => [w.x + w.rx * a + w.ox * out, w.y + y, w.z + w.rz * a + w.oz * out]

/** Płaski prostokąt na ścianie: `a` to środek, `y` dół */
export function plate(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, color: string, out = 0.006, glow = 0): Shape {
  const l = a - wide / 2
  const r = a + wide / 2
  return s.quad(on(w, l, y, out), on(w, r, y, out), on(w, r, y + h, out), on(w, l, y + h, out), color, glow)
}

/** Klocek przyklejony do ściany i wystający na `deep`; spód istnieje, bo z ulicy go widać */
export function slab(
  s: Shape,
  w: Wall,
  a: number,
  y: number,
  wide: number,
  h: number,
  deep: number,
  color: string,
  o: {top?: string; from?: number; glow?: number; bottom?: boolean} = {}
): Shape {
  const l = a - wide / 2
  const r = a + wide / 2
  const f = o.from ?? 0
  const e = f + deep
  const g = o.glow ?? 0
  s.quad(on(w, l, y, e), on(w, r, y, e), on(w, r, y + h, e), on(w, l, y + h, e), color, g)
  s.quad(on(w, r, y, e), on(w, r, y, f), on(w, r, y + h, f), on(w, r, y + h, e), color, g)
  s.quad(on(w, l, y, f), on(w, l, y, e), on(w, l, y + h, e), on(w, l, y + h, f), color, g)
  s.quad(on(w, l, y + h, e), on(w, r, y + h, e), on(w, r, y + h, f), on(w, l, y + h, f), o.top ?? color, g)
  if (o.bottom !== false) s.quad(on(w, l, y, f), on(w, r, y, f), on(w, r, y, e), on(w, l, y, e), shade(color, 0.8), g)
  if (f > 0.001) s.quad(on(w, r, y, f), on(w, l, y, f), on(w, l, y + h, f), on(w, r, y + h, f), color, g)
  return s
}

export const glass = (s: Shape, draw: (s: Shape) => void, look: Partial<Look3D> = {}): Shape =>
  s.as({gloss: 0.85, season: 'czysty', ...look}, draw)

export interface Pane {
  /** Rama; brak = goła dziura jak w bloku */
  frame?: string
  glass?: string
  /** Udział okien, które zapalą się nocą */
  lit?: number
  /** Parapet */
  sill?: string
  /** Gzyms nad oknem */
  brow?: string
  /** Szprosy: ile pionowych i poziomych */
  bars?: readonly [number, number]
  shutters?: string
  /** Skrzynka z kwiatami */
  flowers?: boolean
}

const BLOOMS = ['#d8453a', '#e98fa8', '#f0bf2a', '#f2eee4'] as const

/** Okno: rama, szyba z cieniem nadproża, czasem zasłona. `a` to środek, `y` dół. */
export function pane(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, random: Random, o: Pane = {}): Shape {
  const e = 0.018
  const lit = random() < (o.lit ?? 0.7) ? 1 : 0
  if (o.frame) plate(s, w, a, y - e, wide + e * 2, h + e * 2, o.frame, 0.007)
  glass(s, q => plate(q, w, a, y, wide, h, o.glass ?? T.szyba, 0.012, lit))
  // Cień pod nadprożem udaje, że okno siedzi w murze
  s.as({season: 'czysty', gloss: 0.4}, q => plate(q, w, a, y + h * 0.86, wide, h * 0.14, T.szybaC, 0.0135, 0))
  if (random() < 0.3) {
    const c = nth(['#efe6d2', '#e2c9a0', '#d9b7a8', '#c3cfd2'], Math.floor(random() * 4))
    const left = random() < 0.5 ? -1 : 1
    s.as({season: 'czysty'}, q => plate(q, w, a + left * wide * 0.31, y, wide * 0.38, h * 0.86, c, 0.0145, lit * 0.7))
  }
  const [v, k] = o.bars ?? [0, 0]
  const bar = o.frame ?? T.biel
  for (let i = 1; i <= v; i++) plate(s, w, a - wide / 2 + (wide * i) / (v + 1), y, 0.011, h, bar, 0.017)
  for (let i = 1; i <= k; i++) plate(s, w, a, y + (h * i) / (k + 1) - 0.005, wide, 0.011, bar, 0.0175)
  if (o.sill) slab(s, w, a, y - e - 0.022, wide + 0.06, 0.022, 0.035, o.sill)
  if (o.brow) slab(s, w, a, y + h + e, wide + 0.06, 0.026, 0.035, o.brow)
  if (o.shutters)
    for (const m of [-1, 1]) slab(s, w, a + m * (wide / 2 + 0.034), y - 0.008, 0.045, h + 0.016, 0.014, o.shutters, {bottom: false})
  if (o.flowers) {
    slab(s, w, a, y - 0.05, wide, 0.04, 0.05, T.drewnoC)
    for (let i = 0; i < 3; i++) {
      const [px, py, pz] = on(w, a - wide * 0.32 + i * wide * 0.32, y - 0.012, 0.028)
      s.as({season: 'kwiat'}, q => q.box(px, py, pz, 0.036, 0.034, 0.036, nth(BLOOMS, i + Math.floor(random() * 4)), {taper: 0.6}))
    }
  }
  return s
}

/** Okna w kratę; `y` to doły rzędów */
export function panes(
  s: Shape,
  w: Wall,
  at: readonly number[],
  rows: readonly number[],
  wide: number,
  h: number,
  random: Random,
  o: Pane = {}
): Shape {
  for (const y of rows) for (const a of at) pane(s, w, a, y, wide, h, random, o)
  return s
}

/** Równe odstępy na odcinku o podanej szerokości */
export const spread = (n: number, wide: number, shift = 0): number[] =>
  Array.from({length: n}, (_, i) => shift + ((i + 0.5) / n - 0.5) * wide)

export function door(
  s: Shape,
  w: Wall,
  a: number,
  color: string,
  o: {wide?: number; h?: number; y?: number; frame?: string; step?: boolean; roof?: string; pane?: boolean; lamp?: boolean} = {}
): Shape {
  const wide = o.wide ?? 0.18
  const h = o.h ?? 0.4
  const y = o.y ?? 0
  if (o.frame) plate(s, w, a, y, wide + 0.05, h + 0.025, o.frame, 0.007)
  slab(s, w, a, y, wide, h, 0.014, color, {bottom: false})
  if (o.pane !== false) glass(s, q => plate(q, w, a, y + h * 0.55, wide * 0.56, h * 0.32, T.szyba, 0.018, 1))
  plate(s, w, a + wide * 0.34, y + h * 0.4, 0.016, 0.03, T.zolty, 0.019)
  if (o.step !== false) {
    slab(s, w, a, 0, wide + 0.12, Math.max(0.03, y), 0.09, T.beton, {bottom: false})
    if (y > 0.05) slab(s, w, a, 0, wide + 0.12, y / 2, 0.07, T.beton, {from: 0.09, bottom: false})
  }
  if (o.roof) canopy(s, w, a, y + h + 0.05, wide + 0.18, 0.15, o.roof)
  if (o.lamp) neon(s, q => slab(q, w, a + wide / 2 + 0.05, y + h * 0.82, 0.026, 0.04, 0.026, '#ffd9a0'), 0.7)
  return s
}

/** Pochyły daszek na wspornikach */
export function canopy(s: Shape, w: Wall, a: number, y: number, wide: number, deep: number, color: string): Shape {
  const l = a - wide / 2
  const r = a + wide / 2
  const up = deep * 0.45
  const t = 0.022
  s.quad(on(w, l, y, deep), on(w, r, y, deep), on(w, r, y + up, 0), on(w, l, y + up, 0), color)
  s.quad(on(w, l, y - t, 0), on(w, r, y - t, 0), on(w, r, y - t, deep), on(w, l, y - t, deep), shade(color, 0.7))
  s.quad(on(w, l, y - t, deep), on(w, r, y - t, deep), on(w, r, y, deep), on(w, l, y, deep), shade(color, 1.12))
  s.quad(on(w, r, y - t, deep), on(w, r, y - t, 0), on(w, r, y + up, 0), on(w, r, y, deep), shade(color, 0.9))
  return s.quad(on(w, l, y - t, 0), on(w, l, y - t, deep), on(w, l, y, deep), on(w, l, y + up, 0), shade(color, 0.9))
}

/** Markiza w pasy z falbanką */
export function awning(s: Shape, w: Wall, a: number, y: number, wide: number, a1: string, a2: string = T.biel, deep = 0.17, n = 6): Shape {
  const drop = deep * 0.55
  const step = wide / n
  for (let i = 0; i < n; i++) {
    const l = a - wide / 2 + i * step
    const r = l + step
    const c = i % 2 ? a2 : a1
    s.quad(on(w, l, y - drop, deep), on(w, r, y - drop, deep), on(w, r, y, 0), on(w, l, y, 0), c)
    s.quad(
      on(w, l, y - drop - 0.035, deep),
      on(w, r, y - drop - 0.035, deep),
      on(w, r, y - drop, deep),
      on(w, l, y - drop, deep),
      shade(c, 0.94)
    )
  }
  const l = a - wide / 2
  const r = a + wide / 2
  s.quad(
    on(w, l, y - 0.008, 0),
    on(w, r, y - 0.008, 0),
    on(w, r, y - drop - 0.008, deep),
    on(w, l, y - drop - 0.008, deep),
    shade(a1, 0.62)
  )
  s.tri(on(w, r, y - drop, deep), on(w, r, y - drop, 0), on(w, r, y, 0), shade(a1, 0.9))
  return s.tri(on(w, l, y - drop, 0), on(w, l, y - drop, deep), on(w, l, y, 0), shade(a1, 0.9))
}

/** Balkon: płyta i barierka z prętów, płyty albo szkła */
export function balcony(
  s: Shape,
  w: Wall,
  a: number,
  y: number,
  wide: number,
  color: string,
  o: {deep?: number; rail?: 'prety' | 'plyta' | 'szklo'; h?: number; stuff?: number} = {}
): Shape {
  const deep = o.deep ?? 0.13
  const h = o.h ?? 0.13
  slab(s, w, a, y - 0.03, wide, 0.03, deep, T.beton)
  const rail = o.rail ?? 'prety'
  if (rail === 'prety') {
    slab(s, w, a, y + h - 0.014, wide, 0.014, 0.014, color, {from: deep - 0.014})
    const n = Math.max(3, Math.round(wide / 0.07))
    for (let i = 0; i <= n; i++) plate(s, w, a - wide / 2 + 0.006 + (i * (wide - 0.012)) / n, y, 0.011, h, color, deep - 0.004)
    for (const m of [-1, 1]) {
      const side = a + m * (wide / 2 - 0.004)
      for (const t of [0.3, 0.7]) {
        const [p, q] = [on(w, side, y, deep * t - 0.006), on(w, side, y, deep * t + 0.006)]
        const [r, u] = [on(w, side, y + h, deep * t + 0.006), on(w, side, y + h, deep * t - 0.006)]
        s.quad(p, q, r, u, color).quad(q, p, u, r, color)
      }
    }
  } else {
    const paint = (q: Shape): void => {
      slab(q, w, a, y, wide, h, 0.016, color, {from: deep - 0.016})
      for (const m of [-1, 1]) slab(q, w, a + m * (wide / 2 - 0.007), y, 0.014, h, deep - 0.016, color)
    }
    if (rail === 'szklo') glass(s, paint)
    else paint(s)
  }
  if (o.stuff === 1) {
    for (const t of [-0.3, 0.05, 0.32]) {
      const [px, py, pz] = on(w, a + wide * t, y + h * 0.7, deep * 0.72)
      s.as({season: 'kwiat'}, q => q.box(px, py, pz, 0.05, 0.06, 0.04, t > 0 ? '#d8453a' : '#6fa544', {taper: 0.6}))
    }
  } else if (o.stuff === 2) {
    // Pranie suszy się od frontu, bo od podwórka jest cień
    for (const [i, t] of [-0.28, 0, 0.27].entries())
      plate(
        s,
        w,
        a + wide * t,
        y - 0.03,
        wide * 0.2,
        h + 0.03,
        nth(['#f2eee4', '#c95b4f', '#6f93b8', '#e6c65a'], i + Math.floor(a * 9)),
        deep + 0.006
      )
  } else if (o.stuff === 3) {
    dish(s, ...on(w, a + wide * 0.34, y + h + 0.05, deep + 0.03), 0.07)
  } else if (o.stuff === 4) {
    const [px, py, pz] = on(w, a - wide * 0.2, y, deep * 0.5)
    s.box(px, py, pz, 0.09, 0.13, 0.06, '#5b7f9c')
  }
  return s
}

export const neon = (s: Shape, draw: (s: Shape) => void, power = 1): Shape => s.as({neon: power, season: 'czysty'}, draw)
/** Żywy ogień: jak neon, ale świeci też wtedy, gdy burza zabierze prąd. `shine` w kolorze `OGIEN` robi to samo na ziemi. */
export const ogien = (s: Shape, draw: (s: Shape) => void, power = 1): Shape => s.as({neon: power, season: 'czysty', hue: 31}, draw)
export const OGIEN = '#ff9a4a'

// --- Napisy ---

const slim = (c: string): boolean => c === ' ' || c === 'I' || c === '.'

export const textWidth = (text: string): number => {
  let w = 0
  for (const c of text) w += slim(c) ? 0.55 : 0.9
  return w - 0.2
}

/** Napis z płaskich kresek; (a, y) to środek */
export function letters(
  s: Shape,
  w: Wall,
  text: string,
  a: number,
  y: number,
  h: number,
  color: string,
  o: {out?: number; bold?: number} = {}
): Shape {
  const k = h / 6
  const t = ((o.bold ?? 1.2) * k) / 2
  const out = o.out ?? 0.012
  let x = a - (textWidth(text) * h) / 2
  for (const c of text) {
    const shift = slim(c) ? -k * 0.9 : 0
    for (const points of linesOf(c)) {
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1]!
        const [bx, by] = points[i]!
        const l = Math.hypot(bx - ax, by - ay)
        const dx = ((bx - ax) / l) * t
        const dy = ((by - ay) / l) * t
        const [x0, y0] = [x + shift + ax * k - dx, y + ay * k - h / 2 - dy]
        const [x1, y1] = [x + shift + bx * k + dx, y + by * k - h / 2 + dy]
        s.quad(
          on(w, x0 + dy, y0 - dx, out),
          on(w, x1 + dy, y1 - dx, out),
          on(w, x1 - dy, y1 + dx, out),
          on(w, x0 - dy, y0 + dx, out),
          color
        )
      }
    }
    x += (slim(c) ? 0.55 : 0.9) * h
  }
  return s
}

/** Szyld: deska i podświetlone litery */
export function sign(
  s: Shape,
  w: Wall,
  text: string,
  a: number,
  y: number,
  h: number,
  board: string | null,
  color: string,
  o: {wide?: number; deep?: number; neon?: number; pad?: number} = {}
): Shape {
  const wide = o.wide ?? textWidth(text) * h + h * 0.9
  const pad = o.pad ?? h * 0.35
  const deep = o.deep ?? 0.03
  if (board) slab(s, w, a, y - h / 2 - pad, wide, h + pad * 2, deep, board)
  return neon(s, q => letters(q, w, text, a, y, h, color, {out: (board ? deep : 0) + 0.006}), o.neon ?? 0.55)
}

/** Napis stojący na dachu na stelażu, czytelny z obu stron */
export function roofSign(
  s: Shape,
  x: number,
  y: number,
  pz: number,
  text: string,
  h: number,
  color: string,
  o: {turn?: number; board?: string} = {}
): Shape {
  const turn = o.turn ?? 0
  const w = wall(x, pz, turn, y)
  const wide = textWidth(text) * h
  const n = Math.max(2, Math.round(wide / 0.35))
  for (let i = 0; i <= n; i++) slab(s, w, -wide / 2 + (wide * i) / n, 0, 0.016, h + 0.09, 0.016, T.stal, {from: -0.02})
  if (o.board) slab(s, w, 0, 0.05, wide + h * 0.7, h + 0.1, 0.03, o.board, {from: -0.02})
  else for (const t of [0.1, 0.1 + h * 0.75]) slab(s, w, 0, t, wide, 0.014, 0.014, T.stal, {from: -0.02})
  const back = wall(x, pz, turn + Math.PI, y)
  neon(
    s,
    q =>
      letters(letters(q, w, text, 0, 0.1 + h / 2, h, color, {out: 0.016, bold: 1.35}), back, text, 0, 0.1 + h / 2, h, shade(color, 0.6), {
        out: 0.026,
        bold: 1.35
      }),
    0.9
  )
  return s
}

/** Witryna sklepu: cokół, szyby ze słupkami i jasne wnętrze */
export function shopfront(
  s: Shape,
  w: Wall,
  a: number,
  y: number,
  wide: number,
  h: number,
  frame: string,
  o: {door?: number; goods?: readonly string[]; glass?: string} = {}
): Shape {
  plate(s, w, a, y, wide + 0.04, h + 0.03, frame, 0.008)
  glass(s, q => plate(q, w, a, y + 0.07, wide, h - 0.07, o.glass ?? '#86aebd', 0.013, 1))
  slab(s, w, a, y, wide + 0.04, 0.06, 0.02, shade(frame, 0.85), {bottom: false})
  const n = Math.max(1, Math.round(wide / 0.22))
  for (let i = 1; i < n; i++) plate(s, w, a - wide / 2 + (wide * i) / n, y + 0.06, 0.014, h - 0.06, frame, 0.019)
  s.as({season: 'czysty'}, q => {
    for (const [i, c] of (o.goods ?? []).entries()) {
      const t = a - wide / 2 + (wide * (i + 0.5)) / o.goods!.length
      plate(q, w, t, y + 0.075, 0.07, 0.06 + ((i * 7) % 3) * 0.025, c, 0.016, 0.5)
    }
  })
  if (o.door !== undefined) {
    slab(s, w, o.door, y, 0.19, h, 0.022, frame, {bottom: false})
    glass(s, q => plate(q, w, o.door!, y + 0.05, 0.13, h - 0.09, '#8fb6c4', 0.027, 1))
    plate(s, w, o.door + 0.05, y + h * 0.4, 0.012, 0.06, T.biel, 0.031)
    slab(s, w, o.door, 0, 0.24, 0.025, 0.08, T.beton, {bottom: false})
  }
  return s
}

// --- Dachy ---

/** Mury pudełka bez wieka i dna */
export function shell(s: Shape, x: number, y: number, pz: number, w: number, h: number, d: number, color: string, sides?: string): Shape {
  const [l, r, f, n, t] = [x - w / 2, x + w / 2, pz + d / 2, pz - d / 2, y + h]
  const c = sides ?? color
  return s
    .quad([l, y, f], [r, y, f], [r, t, f], [l, t, f], color)
    .quad([r, y, f], [r, y, n], [r, t, n], [r, t, f], c)
    .quad([r, y, n], [l, y, n], [l, t, n], [r, t, n], color)
    .quad([l, y, n], [l, y, f], [l, t, f], [l, t, n], c)
}

/** Płaski dach z murkiem dookoła */
export function flatRoof(
  s: Shape,
  x: number,
  y: number,
  pz: number,
  w: number,
  d: number,
  edge: string,
  o: {h?: number; t?: number; floor?: string; over?: number} = {}
): Shape {
  const h = o.h ?? 0.07
  const t = o.t ?? 0.04
  const over = o.over ?? 0.015
  const [W, D] = [w / 2 + over, d / 2 + over]
  const [wi, di] = [w / 2 + over - t, d / 2 + over - t]
  const top = y + h
  const ring = (k: number, a: number, b: number, py: number): Vec => {
    const [sx, sz] = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ][k % 4] as [number, number]
    return [x + sx * a, py, pz + sz * b]
  }
  const floor = y + 0.012
  for (let k = 0; k < 4; k++) {
    s.quad(ring(k, W, D, y - 0.03), ring(k + 1, W, D, y - 0.03), ring(k + 1, W, D, top), ring(k, W, D, top), edge)
    s.quad(ring(k, W, D, top), ring(k + 1, W, D, top), ring(k + 1, wi, di, top), ring(k, wi, di, top), shade(edge, 1.08))
    s.quad(ring(k + 1, wi, di, floor), ring(k, wi, di, floor), ring(k, wi, di, top), ring(k + 1, wi, di, top), shade(edge, 0.86))
    if (over > 0.02)
      s.quad(
        ring(k + 1, W, D, y - 0.03),
        ring(k, W, D, y - 0.03),
        ring(k, w / 2, d / 2, y - 0.03),
        ring(k + 1, w / 2, d / 2, y - 0.03),
        shade(edge, 0.7)
      )
  }
  return s.quad(ring(0, wi, di, floor), ring(1, wi, di, floor), ring(2, wi, di, floor), ring(3, wi, di, floor), o.floor ?? T.papa)
}

interface Pitch {
  along?: 'x' | 'z'
  /** Okap poza ścianę */
  eave?: number
  /** Wysunięcie na szczytach */
  verge?: number
  wall?: string
  thick?: number
  ridge?: string
}

/**
 * Dach dwuspadowy z grubą połacią, okapem i pasami dachówek. (x, y, pz) to środek górnej krawędzi murów w × d,
 * `h` to wysokość kalenicy nad murem.
 */
export function gableRoof(
  s: Shape,
  x: number,
  y: number,
  pz: number,
  w: number,
  h: number,
  d: number,
  color: string,
  o: Pitch = {}
): Shape {
  const eave = o.eave ?? 0.07
  const verge = o.verge ?? 0.05
  const t = o.thick ?? 0.035
  const alongX = (o.along ?? 'x') === 'x'
  const half = (alongX ? d : w) / 2
  const len = (alongX ? w : d) / 2 + verge
  const rise = h / half
  // u w poprzek dachu, v wzdłuż kalenicy
  const at = (u: number, py: number, v: number): Vec => (alongX ? [x + v, y + py, pz + u] : [x + u, y + py, pz - v])
  const wallLen = len - verge
  const gable = o.wall
  if (gable) {
    s.tri(at(half, 0, wallLen), at(-half, 0, wallLen), at(0, h, wallLen), gable)
    s.tri(at(-half, 0, -wallLen), at(half, 0, -wallLen), at(0, h, -wallLen), gable)
  }
  const out = half + eave
  const low = -eave * rise
  for (const m of [1, -1]) {
    const p = (k: number, lift: number, v: number): Vec => at(m * out * (1 - k), low + (h - low) * k + lift, m * v)
    for (const [i, [a, b, c]] of (
      [
        [0, 0.36, 0.94],
        [0.36, 0.7, 1.02],
        [0.7, 1, 1.08]
      ] as const
    ).entries()) {
      // Każdy pas dachówek zachodzi na poprzedni, więc połać nie jest gołą deską
      const up = t + i * 0.004
      s.quad(p(a, up, -len), p(a, up, len), p(b, up, len), p(b, up, -len), shade(color, c))
      s.quad(p(a, up - 0.012, -len), p(a, up - 0.012, len), p(a, up, len), p(a, up, -len), shade(color, 0.8))
    }
    s.quad(p(0, 0, -len), p(0, 0, len), p(0, t, len), p(0, t, -len), shade(color, 0.78))
    s.quad(p(1, 0, -len), p(1, 0, len), p(0, 0, len), p(0, 0, -len), shade(color, 0.6))
    s.quad(p(0, 0, len), p(1, 0, len), p(1, t, len), p(0, t, len), shade(color, 0.85))
    s.quad(p(1, 0, -len), p(0, 0, -len), p(0, t, -len), p(1, t, -len), shade(color, 0.85))
  }
  const ridge = o.ridge ?? shade(color, 0.86)
  const r = 0.024
  const top = h + t + 0.012
  for (const m of [1, -1])
    s.quad(
      at(m * r * 1.6, top - r, m * -len),
      at(m * r * 1.6, top - r, m * len),
      at(0, top + r * 0.4, m * len),
      at(0, top + r * 0.4, m * -len),
      ridge
    )
  return s
}

/** Dach kopertowy z grubą krawędzią i dwoma pasami dachówek; `ridge` to długość kalenicy wzdłuż X (ujemna: wzdłuż Z) */
export function hipRoof(
  s: Shape,
  x: number,
  y: number,
  pz: number,
  w: number,
  h: number,
  d: number,
  color: string,
  ridge = 0,
  eave = 0.07
): Shape {
  const W = w / 2 + eave
  const D = d / 2 + eave
  const t = 0.04
  const rx = Math.max(0, ridge) / 2
  const rz = Math.max(0, -ridge) / 2
  const corner = (k: number, m: number, py: number): Vec => {
    const [sx, sz] = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ][k % 4] as [number, number]
    return [x + sx * (W + (rx - W) * m), y + py, pz + sz * (D + (rz - D) * m)]
  }
  const lift = (m: number): number => t + h * m
  for (let k = 0; k < 4; k++) {
    s.quad(corner(k, 0, 0), corner(k + 1, 0, 0), corner(k + 1, 0, t), corner(k, 0, t), shade(color, 0.8))
    s.quad(
      corner(k, 0, lift(0)),
      corner(k + 1, 0, lift(0)),
      corner(k + 1, 0.45, lift(0.45)),
      corner(k, 0.45, lift(0.45)),
      shade(color, 0.95)
    )
    const [a, b, c, e] = [corner(k, 0.45, lift(0.45)), corner(k + 1, 0.45, lift(0.45)), corner(k + 1, 1, lift(1)), corner(k, 1, lift(1))]
    if (Math.hypot(c[0] - e[0], c[2] - e[2]) < 0.001) s.tri(a, b, c, shade(color, 1.06))
    else s.quad(a, b, c, e, shade(color, 1.06))
  }
  return s.quad(corner(3, 0, 0), corner(2, 0, 0), corner(1, 0, 0), corner(0, 0, 0), shade(color, 0.6))
}

/** Dach stożkowy albo ostrosłup na wieżyczce */
export function spire(
  s: Shape,
  x: number,
  y: number,
  pz: number,
  r: number,
  h: number,
  color: string,
  sides = 8,
  ball: string | null = T.zolty
): Shape {
  s.lathe(
    x,
    y,
    pz,
    [
      [0, -0.001],
      [r, 0],
      [r * 0.52, h * 0.42],
      [0, h]
    ],
    [shade(color, 0.6), shade(color, 0.96), shade(color, 1.08)],
    sides,
    Math.PI / sides
  )
  if (ball) s.box(x, y + h - 0.03, pz, 0.035, 0.05, 0.035, ball)
  return s
}

export function chimney(s: Shape, x: number, y: number, pz: number, h: number, color: string = T.cegla, w = 0.09): Shape {
  s.box(x, y, pz, w, h, w * 0.8, color)
  s.box(x, y + h, pz, w + 0.03, 0.025, w * 0.8 + 0.03, shade(color, 0.8), {bottom: true})
  const list = chimneys.get(s)
  if (list) list.push([x, y + h + 0.06, pz])
  else chimneys.set(s, [[x, y + h + 0.06, pz]])
  return s.box(x, y + h + 0.025, pz, w * 0.5, 0.03, w * 0.4, T.czern)
}
const chimneys = new WeakMap<Shape, Vec[]>()
/** Wyloty kominów modelu; zimą leci z nich dym */
export const chimneysOf = (s: Shape): readonly Vec[] => chimneys.get(s) ?? []

/** Lukarna: ściana z oknem i dwuspadowym daszkiem, frontem do +Z */
export function dormer(
  s: Shape,
  x: number,
  y: number,
  pz: number,
  w: number,
  h: number,
  deep: number,
  color: string,
  roof: string,
  random: Random
): Shape {
  shell(s, x, y, pz - deep / 2, w, h, deep, color)
  gableRoof(s, x, y + h, pz - deep / 2, w, w * 0.42, deep, roof, {along: 'z', eave: 0.025, verge: 0.03, wall: color, thick: 0.022})
  return pane(s, wall(x, pz, 0, y), 0, h * 0.2, w * 0.56, h * 0.66, random, {frame: T.biel, lit: 0.8})
}

/** Antena satelitarna: czasza widoczna z obu stron, zwrócona na południe i w niebo */
export function dish(s: Shape, x: number, y: number, pz: number, r: number, color = '#dfe3e6'): Shape {
  const n = 7
  const at = (i: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, pz - Math.sin(a) * r * 0.6]
  }
  const mid: Vec = [x, y - r * 0.18, pz - r * 0.24]
  for (let i = 0; i < n; i++)
    s.tri(mid, at(i), at(i + 1), i % 2 ? color : shade(color, 0.93)).tri(mid, at(i + 1), at(i), shade(color, 0.62))
  s.tube([mid, [x, y + r * 0.35, pz + r * 0.62]], 0.006, T.stal, {sides: 3, caps: false})
  return s.box(x, y + r * 0.3, pz + r * 0.6, 0.025, 0.025, 0.025, T.czern)
}

export function antenna(s: Shape, x: number, y: number, pz: number, h: number): Shape {
  s.box(x, y, pz, 0.014, h, 0.014, T.stal)
  for (const [k, w] of [
    [0.95, 0.2],
    [0.82, 0.15],
    [0.7, 0.1]
  ] as const)
    s.box(x, y + h * k, pz, w, 0.01, 0.01, T.stal, {bottom: true})
  return s
}

/** Klimatyzator dachowy z wentylatorem */
export function ac(s: Shape, x: number, y: number, pz: number, w = 0.2, turn = 0): Shape {
  const one = new Shape()
  one.box(0, 0.015, 0, w, w * 0.5, w * 0.62, '#c3c7c9')
  one.cylinder(-w * 0.2, 0.015 + w * 0.5, 0, w * 0.2, 0.012, T.stal, {sides: 7, top: T.czern})
  one.cylinder(w * 0.24, 0.015 + w * 0.5, 0, w * 0.2, 0.012, T.stal, {sides: 7, top: T.czern})
  for (const k of [-0.25, 0, 0.25]) plate(one, wallOf(0, 0, w, w * 0.62, 0), k * w, 0.03, w * 0.18, w * 0.36, '#9aa1a6')
  return s.add(one, x, y, pz, turn)
}

/** Panele słoneczne na stelażach: rzędy pochylone na południe */
export function solar(s: Shape, x: number, y: number, pz: number, w: number, rows: number, gap = 0.17, deep = 0.13): Shape {
  const n = Math.max(1, Math.round(w / 0.14))
  for (let r = 0; r < rows; r++) {
    const c = pz + (r - (rows - 1) / 2) * gap
    const [f, b] = [c + deep / 2, c - deep / 2]
    const up = deep * 0.55
    s.quad([x + w / 2, y, b], [x - w / 2, y, b], [x - w / 2, y + up, b], [x + w / 2, y + up, b], T.blacha)
    s.tri([x + w / 2, y, f], [x + w / 2, y, b], [x + w / 2, y + up, b], T.blacha).tri(
      [x - w / 2, y, b],
      [x - w / 2, y, f],
      [x - w / 2, y + up, b],
      T.blacha
    )
    s.as({gloss: 0.9, season: 'odsniezany'}, q => {
      for (let i = 0; i < n; i++) {
        const [l, e] = [x - w / 2 + (w * i) / n + 0.006, x - w / 2 + (w * (i + 1)) / n - 0.006]
        const m = (t: number): Vec[] => [
          [l, y + up * t + 0.006, f - deep * t],
          [e, y + up * t + 0.006, f - deep * t]
        ]
        const [[a, a2], [c1, c2], [d, d2]] = [m(0.02), m(0.49), m(0.98)] as [[Vec, Vec], [Vec, Vec], [Vec, Vec]]
        q.quad(a, a2, c2, c1, '#1f3f78').quad(c1, c2, d2, d, '#2a5194')
      }
    })
    s.quad([x - w / 2, y + 0.002, f], [x + w / 2, y + 0.002, f], [x + w / 2, y + up + 0.003, b], [x - w / 2, y + up + 0.003, b], '#d5dade')
  }
  return s
}

/** Panele przyklejone do połaci dachu z `gableRoof`; `k0`-`k1` od okapu do kalenicy */
export function slopePanels(
  s: Shape,
  x0: number,
  x1: number,
  y: number,
  pz: number,
  half: number,
  h: number,
  k0: number,
  k1: number
): Shape {
  const n = Math.max(1, Math.round((x1 - x0) / 0.14))
  const at = (px: number, k: number): Vec => [px, y + h * k + 0.056, pz + half * (1 - k) + 0.006]
  return s.as({gloss: 0.9, season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 2; j++) {
        const [l, r] = [x0 + ((x1 - x0) * i) / n + 0.005, x0 + ((x1 - x0) * (i + 1)) / n - 0.005]
        const [a, b] = [k0 + ((k1 - k0) * j) / 2 + 0.01, k0 + ((k1 - k0) * (j + 1)) / 2 - 0.01]
        q.quad(at(l, a), at(r, a), at(r, b), at(l, b), (i + j) % 2 ? '#1f3f78' : '#2a5194')
      }
    }
  })
}

export function skylight(s: Shape, x: number, y: number, pz: number, w: number, d: number): Shape {
  s.box(x, y, pz, w, 0.05, d, T.biel)
  return glass(s, q =>
    q.quad(
      [x - w * 0.42, y + 0.056, pz + d * 0.42],
      [x + w * 0.42, y + 0.056, pz + d * 0.42],
      [x + w * 0.42, y + 0.056, pz - d * 0.42],
      [x - w * 0.42, y + 0.056, pz - d * 0.42],
      '#7ea6b8',
      1
    )
  )
}

/** Zbiornik wody na nogach, jak na dachach z filmów */
export function tank(s: Shape, x: number, y: number, pz: number, r: number, h: number, color: string = T.drewno): Shape {
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(x + a * r * 0.6, y, pz + b * r * 0.6, 0.02, h * 0.5, 0.02, T.stal)
  s.cylinder(x, y + h * 0.45, pz, r, h * 0.6, color, {sides: 8, r2: r * 0.94})
  s.cylinder(x, y + h * 0.7, pz, r * 1.02, 0.018, T.stal, {sides: 8})
  return s.lathe(
    x,
    y + h * 1.05,
    pz,
    [
      [0, 0],
      [r * 1.12, 0],
      [0, h * 0.28]
    ],
    T.stal,
    8
  )
}

export function helipad(s: Shape, x: number, y: number, pz: number, r: number): Shape {
  s.cylinder(x, y, pz, r, 0.05, T.beton, {sides: 10, top: '#6d717c'})
  const t = y + 0.054
  const n = 10
  const p = (i: number, k: number): Vec => [x + Math.cos((i / n) * Math.PI * 2) * r * k, t, pz - Math.sin((i / n) * Math.PI * 2) * r * k]
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) q.quad(p(i, 0.74), p(i, 0.84), p(i + 1, 0.84), p(i + 1, 0.74), T.zolty)
    q.box(x - r * 0.25, t - 0.01, pz, r * 0.13, 0.014, r * 0.8, T.biel).box(x + r * 0.25, t - 0.01, pz, r * 0.13, 0.014, r * 0.8, T.biel)
    q.box(x, t - 0.01, pz, r * 0.5, 0.014, r * 0.14, T.biel)
  })
  neon(s, q => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      q.box(x + Math.cos(a) * r * 0.95, y + 0.05, pz + Math.sin(a) * r * 0.95, 0.03, 0.02, 0.03, '#ff5a3c')
    }
  })
  return s
}

/** Drobiazgi na płaskim dachu, rozłożone w kratce, żeby na siebie nie wchodziły */
export function clutter(s: Shape, x: number, y: number, pz: number, w: number, d: number, random: Random, much = 0.6): Shape {
  const nx = Math.max(1, Math.round(w / 0.32))
  const nz = Math.max(1, Math.round(d / 0.32))
  let last = -1
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      if (random() > much) continue
      const px = x + ((i + 0.5) / nx - 0.5) * w * 0.9
      const p = pz + ((j + 0.5) / nz - 0.5) * d * 0.9
      let kind = Math.floor(random() * 8)
      if (kind === last) kind = (kind + 3) % 8
      last = kind
      if (kind < 2) ac(s, px, y, p, 0.19, random() < 0.5 ? 0 : Math.PI / 2)
      else if (kind === 2) skylight(s, px, y, p, 0.18, 0.14)
      else if (kind === 3) {
        s.box(px, y, p, 0.012, 0.13, 0.012, T.stal)
        dish(s, px, y + 0.17, p, 0.09)
      } else if (kind === 4) solar(s, px, y, p, 0.26, 1)
      else if (kind === 5) {
        for (const k of [-0.05, 0.05])
          s.cylinder(px + k, y, p, 0.022, 0.1 + k, T.blacha, {sides: 5}).cylinder(px + k, y + 0.1 + k, p, 0.036, 0.025, T.stal, {
            sides: 5,
            r2: 0.01
          })
      } else if (kind === 6) {
        // Właz z drabinką, przez który dozorca wychodzi na papierosa
        s.box(px, y, p, 0.17, 0.13, 0.15, T.beton, {top: T.stal})
        plate(s, wall(px, p + 0.075, 0, y), 0, 0.01, 0.08, 0.1, '#7d5a3a')
      } else antenna(s, px, y, p, 0.3 + random() * 0.15)
    }
  }
  return s
}

// --- Podwórko ---

/** Płaska plama na ziemi; `lift` rozdziela warstwy */
export function patch(
  s: Shape,
  x: number,
  pz: number,
  w: number,
  d: number,
  color: string,
  lift = 1,
  season: Look3D['season'] = 'odsniezany'
): Shape {
  const y = 0.006 + lift * 0.005
  return s.as({season}, q =>
    q.quad([x - w / 2, y, pz + d / 2], [x + w / 2, y, pz + d / 2], [x + w / 2, y, pz - d / 2], [x - w / 2, y, pz - d / 2], color)
  )
}
export const lawn = (s: Shape, x: number, pz: number, w: number, d: number, color: string = T.trawnik): Shape =>
  patch(s, x, pz, w, d, color, 0, 'trawa')

/** Płyty chodnikowe: co druga odrobinę ciemniejsza */
export function paving(s: Shape, x: number, pz: number, w: number, d: number, size = 0.24, color: string = T.plyta, lift = 0): Shape {
  const nx = Math.max(1, Math.round(w / size))
  const nz = Math.max(1, Math.round(d / size))
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const k = 0.94 + (hash(i, j, nx * 7 + nz) % 5) * 0.022
      patch(s, x + ((i + 0.5) / nx - 0.5) * w, pz + ((j + 0.5) / nz - 0.5) * d, w / nx, d / nz, shade(color, k), lift)
    }
  }
  return s
}

const LISC = ['#6fa53c', '#7fb347', '#5f9636'] as const
const LISC_C = ['#4f8a3a', '#5c983f', '#457c35'] as const

/** Kanciaste drzewo z kilku brył */
export function tree(
  s: Shape,
  x: number,
  pz: number,
  h: number,
  seed = 1,
  kind: 'kula' | 'topola' | 'swierk' | 'owoc' = 'kula',
  y = 0
): Shape {
  const hue = hash(seed, 5) & 31
  if (kind === 'swierk') {
    s.cylinder(x, y, pz, 0.035, h * 0.2, T.drewnoC, {sides: 5})
    s.as({season: 'igly'}, q => {
      for (let i = 0; i < 3; i++) {
        const r = h * (0.27 - i * 0.065)
        q.lathe(
          x,
          y + h * (0.14 + i * 0.25),
          pz,
          [
            [0, 0.01],
            [r, 0],
            [0, h * 0.42]
          ],
          ['#2c5a3f', i % 2 ? '#3c7550' : '#356a48'],
          7,
          seed + i
        )
      }
    })
    return s
  }
  s.cylinder(x, y, pz, h * 0.045, h * 0.5, '#7a5638', {sides: 5, r2: h * 0.03})
  s.as({season: kind === 'owoc' ? 'kwiat' : 'lisc', hue, sway: 0.25}, q => {
    if (kind === 'topola') {
      q.ico(x, y + h * 0.62, pz, h * 0.24, LISC_C, {jag: 0.12, squash: 1.65, seed})
      return
    }
    const r = h * 0.27
    // Drzewko owocowe jest małe i stoi ich wiele obok siebie, więc wystarczy mu prostsza bryła
    q.ico(x, y + h * 0.7, pz, r, nth([LISC, LISC_C], seed), {detail: kind === 'owoc' ? 0 : 1, jag: 0.13, squash: 0.95, seed})
    q.ico(x + r * 0.72, y + h * 0.55, pz + r * 0.35, r * 0.62, LISC, {jag: 0.12, seed: seed + 3})
    q.ico(x - r * 0.62, y + h * 0.52, pz - r * 0.42, r * 0.66, LISC_C, {jag: 0.12, seed: seed + 5})
  })
  return s
}

export const bush = (s: Shape, x: number, pz: number, r: number, seed = 1, color: readonly string[] = LISC_C, y = 0): Shape =>
  s.as({season: 'lisc', hue: hash(seed, 9) & 31, sway: 0.1}, q =>
    q.ico(x, y + r * 0.62, pz, r, color, {jag: 0.16, squash: 0.85, flat: 0.72, seed})
  )

/** Tuja: wysoki stożek, narodowy żywopłot */
export const thuja = (s: Shape, x: number, pz: number, h: number, seed = 1, y = 0): Shape =>
  s.as({season: 'igly', sway: 0.12}, q =>
    q.lathe(
      x,
      y,
      pz,
      [
        [0.045, 0],
        [0.085, h * 0.22],
        [0.055, h * 0.65],
        [0, h]
      ],
      ['#2f5f3a', seed % 2 ? '#3a7046' : '#417a48', '#4a8450'],
      6,
      seed
    )
  )

export function hedge(s: Shape, x0: number, z0: number, x1: number, z1: number, h = 0.17, t = 0.09): Shape {
  const [w, d] = [Math.abs(x1 - x0) + t, Math.abs(z1 - z0) + t]
  // Strzyżony żywopłot jest zimozielony: liściasty zimą chudnie o więcej, niż ma grubości, i wychodził na lewą stronę
  return s.as({season: 'igly'}, q =>
    q.bevel((x0 + x1) / 2, 0, (z0 + z1) / 2, w, h, d, '#4c8239', {r: 0.025, top: '#5b9540', edge: '#558d3c'})
  )
}

export function flowers(
  s: Shape,
  x: number,
  pz: number,
  w: number,
  d: number,
  seed = 1,
  colors: readonly string[] = ['#d8453a', '#f0bf2a', '#e98fa8', '#f2eee4']
): Shape {
  patch(s, x, pz, w, d, T.ziemia, 2, 'zwykly')
  const nx = Math.max(1, Math.round(w / 0.085))
  const nz = Math.max(1, Math.round(d / 0.085))
  s.as({season: 'kwiat', sway: 0.15}, q => {
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const k = hash(i, j, seed)
        const px = x + ((i + 0.5) / nx - 0.5) * w
        const p = pz + ((j + 0.5) / nz - 0.5) * d
        q.box(px, 0.01, p, 0.05, 0.045 + (k % 3) * 0.008, 0.05, k & 1 ? '#5f9636' : nth(colors, k >> 3), {
          taper: 0.72,
          top: nth(colors, k >> 3)
        })
      }
    }
  })
  return s
}

type Fence = 'sztachety' | 'siatka' | 'prety' | 'mur' | 'deski'
/** Płot od punktu do punktu wzdłuż jednej osi */
export function fence(
  s: Shape,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  kind: Fence = 'sztachety',
  color: string = T.biel,
  h = 0.17
): Shape {
  const l = Math.hypot(x1 - x0, z1 - z0)
  if (l < 0.03) return s
  const turn = -Math.atan2(z1 - z0, x1 - x0)
  const one = new Shape()
  const mid = wall(0, 0, 0)
  if (kind === 'mur') {
    one.box(0, 0, 0, l, h * 0.7, 0.05, color, {top: shade(color, 1.1)})
    for (let i = 0; i <= Math.max(1, Math.round(l / 0.42)); i++)
      one.box(-l / 2 + (l * i) / Math.max(1, Math.round(l / 0.42)), 0, 0, 0.065, h, 0.065, shade(color, 0.9), {top: shade(color, 1.12)})
  } else if (kind === 'deski') {
    one.box(0, 0.015, 0, l, h, 0.018, color, {top: shade(color, 1.15)})
    const n = Math.round(l / 0.09)
    for (let i = 1; i < n; i++)
      for (const w of [wall(0, 0.009, 0), wall(0, -0.009, Math.PI)])
        plate(one, w, -l / 2 + (l * i) / n, 0.015, 0.008, h, shade(color, 0.72), 0.002)
  } else {
    const step = kind === 'siatka' ? 0.4 : kind === 'prety' ? 0.055 : 0.065
    const n = Math.max(1, Math.round(l / step))
    const wide = kind === 'sztachety' ? 0.034 : 0.012
    for (let i = 0; i <= n; i++) {
      const a = -l / 2 + (l * i) / n
      if (kind === 'siatka') one.box(a, 0, 0, 0.016, h, 0.016, color)
      else {
        const top = h * (kind === 'sztachety' && i % 2 ? 1.06 : 1)
        const w = Math.min(wide / 2, l / 2)
        const [p, q] = [Math.max(-l / 2, a - w), Math.min(l / 2, a + w)]
        one
          .quad([p, 0.01, 0.008], [q, 0.01, 0.008], [q, top, 0.008], [p, top, 0.008], color)
          .quad([q, 0.01, -0.008], [p, 0.01, -0.008], [p, top, -0.008], [q, top, -0.008], color)
      }
    }
    for (const y of kind === 'siatka' ? [h * 0.45, h - 0.01] : [h * 0.28, h * 0.72])
      slab(one, mid, 0, y, l, 0.012, 0.01, shade(color, 0.85), {from: -0.005})
  }
  return s.add(one, (x0 + x1) / 2, 0, (z0 + z1) / 2, turn)
}

/** Płot dookoła prostokąta z przerwą na furtkę w przedniej ścianie */
export function fenced(
  s: Shape,
  x: number,
  pz: number,
  w: number,
  d: number,
  kind: Fence,
  color: string,
  gate: readonly [number, number] | null,
  h = 0.17
): Shape {
  const [l, r, f, n] = [x - w / 2, x + w / 2, pz + d / 2, pz - d / 2]
  fence(s, l, n, l, f, kind, color, h)
  fence(s, r, n, r, f, kind, color, h)
  fence(s, l, n, r, n, kind, color, h)
  if (!gate) return fence(s, l, f, r, f, kind, color, h)
  fence(s, l, f, gate[0], f, kind, color, h)
  return fence(s, gate[1], f, r, f, kind, color, h)
}

export function parked(s: Shape, x: number, pz: number, turn: number, variant: number, scale = 0.92, y = 0.012): Shape {
  // Podwórka zostały zmierzone, gdy auta były o szóstą część za duże
  return s.add(yardShape(variant), x, y, pz, turn, Math.min(1, scale * 1.15))
}

/** Rząd miejsc parkingowych prostopadle do osi X; auta stoją w części z nich */
export function bays(
  s: Shape,
  x: number,
  pz: number,
  n: number,
  step: number,
  deep: number,
  random: Random,
  full = 0.7,
  variants: readonly number[] = [0, 1, 2, 3, 8, 9, 10, 11, 13]
): Shape {
  const w = n * step
  patch(s, x, pz, w, deep, '#5a5d67', 1)
  for (let i = 0; i <= n; i++) patch(s, x - w / 2 + i * step, pz, 0.014, deep, T.biel, 2)
  for (let i = 0; i < n; i++) {
    if (random() > full) continue
    parked(
      s,
      x - w / 2 + (i + 0.5) * step,
      pz,
      random() < 0.5 ? Math.PI / 2 : -Math.PI / 2,
      nth(variants, Math.floor(random() * 99)),
      Math.min(0.9, deep / 0.7),
      0.016
    )
  }
  return s
}

export function table(s: Shape, x: number, pz: number, color: string = T.biel, y = 0): Shape {
  s.box(x, y, pz, 0.02, 0.1, 0.02, T.stal)
  s.cylinder(x, y + 0.1, pz, 0.07, 0.012, color, {sides: 7})
  for (const m of [-1, 1]) {
    s.box(x + m * 0.12, y, pz, 0.05, 0.065, 0.05, T.drewno)
    s.box(x + m * 0.143, y + 0.065, pz, 0.01, 0.06, 0.05, T.drewno)
  }
  return s
}

export function parasol(s: Shape, x: number, pz: number, r: number, a: string, b: string = T.biel, h = 0.34, y = 0): Shape {
  s.box(x, y, pz, 0.014, h, 0.014, T.biel)
  const n = 8
  const at = (i: number, k: number, py: number): Vec => [
    x + Math.cos((i / n) * Math.PI * 2) * r * k,
    py,
    pz - Math.sin((i / n) * Math.PI * 2) * r * k
  ]
  const low = y + h - r * 0.34
  for (let i = 0; i < n; i++) {
    s.tri(at(i, 1, low), at(i + 1, 1, low), [x, y + h + 0.015, pz], i % 2 ? b : a)
    s.tri(at(i + 1, 1, low), at(i, 1, low), [x, y + h - 0.01, pz], shade(i % 2 ? b : a, 0.62))
  }
  return s
}

export function bench(s: Shape, x: number, pz: number, turn = 0, color: string = T.drewno): Shape {
  const one = new Shape()
  for (const k of [-0.022, 0.022]) one.box(0, 0.075, k, 0.27, 0.014, 0.034, color, {bottom: true})
  for (const y of [0.115, 0.15]) one.box(0, y, -0.052, 0.27, 0.026, 0.012, color, {bottom: true})
  for (const k of [-0.1, 0.1]) one.box(k, 0, 0, 0.018, 0.075, 0.08, T.stal).box(k, 0.075, -0.047, 0.016, 0.1, 0.014, T.stal)
  return s.add(one, x, 0.01, pz, turn)
}

export function bin(s: Shape, x: number, pz: number, color: string = T.zielen): Shape {
  s.cylinder(x, 0.01, pz, 0.034, 0.1, color, {sides: 6, r2: 0.042, top: T.czern})
  return s.cylinder(x, 0.11, pz, 0.046, 0.014, shade(color, 1.2), {sides: 6, r2: 0.04, top: T.czern})
}

/** Kontenery do segregacji, z których jeden jest zawsze przepełniony */
export function dumpsters(s: Shape, x: number, pz: number, n = 3, turn = 0): Shape {
  const one = new Shape()
  for (let i = 0; i < n; i++) {
    const px = (i - (n - 1) / 2) * 0.17
    const c = nth(['#2f78b0', '#e0b32c', '#3f9a58', '#6d6f76'], i)
    one.box(px, 0.02, 0, 0.14, 0.12, 0.11, c, {taper: 1.1})
    one.box(px, 0.14, 0, 0.16, 0.022, 0.13, shade(c, 0.8), {taperZ: 0.7})
  }
  one.box((n / 2) * 0.17 + 0.02, 0, 0.04, 0.08, 0.06, 0.07, '#33343c', {taper: 0.6})
  return s.add(one, x, 0, pz, turn)
}

/** Lampa ogrodowa albo parkowa: kula na słupku */
export function globe(s: Shape, x: number, pz: number, h = 0.5): Shape {
  s.box(x, 0, pz, 0.05, 0.03, 0.05, T.czern).box(x, 0.03, pz, 0.018, h, 0.018, T.czern)
  return neon(s, q => q.ico(x, h + 0.06, pz, 0.042, '#ffe0a8'), 0.85)
}

export function trampoline(s: Shape, x: number, pz: number, r = 0.15): Shape {
  const n = 9
  s.cylinder(x, 0.09, pz, r, 0.022, T.blekitM, {sides: n, top: '#3f8fd0'})
  s.cylinder(x, 0.1, pz, r * 0.8, 0.014, T.czern, {sides: n})
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2
    const [px, p] = [x + Math.cos(a) * r, pz - Math.sin(a) * r]
    if (i % 3 === 0) s.box(px, 0, p, 0.012, 0.32, 0.012, T.stal)
    const b = ((i + 1) / n) * Math.PI * 2
    const [qx, q] = [x + Math.cos(b) * r, pz - Math.sin(b) * r]
    s.quad([px, 0.31, p], [qx, 0.31, q], [qx, 0.322, q], [px, 0.322, p], T.zolty).quad(
      [qx, 0.31, q],
      [px, 0.31, p],
      [px, 0.322, p],
      [qx, 0.322, q],
      T.zolty
    )
  }
  return s
}

/** Suszarka z praniem: skarpety zawsze nie do pary */
export function laundry(s: Shape, x: number, pz: number, w = 0.42, turn = 0): Shape {
  const one = new Shape()
  for (const k of [-1, 1]) one.box((k * w) / 2, 0, 0, 0.016, 0.3, 0.016, T.stal).box((k * w) / 2, 0.29, 0, 0.014, 0.014, 0.12, T.stal)
  const list = ['#f2eee4', '#c9574b', '#6f93b8', '#f2eee4', '#e3c055', '#8fae8a']
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 4; i++) {
      const a = -w / 2 + (w * (i + 0.5)) / 4
      const h = 0.09 + ((i * 5 + j * 3) % 4) * 0.022
      const [l, r, zz] = [a - w * 0.09, a + w * 0.09, j ? 0.045 : -0.045]
      const c = nth(list, i + j * 4)
      one.as({sway: 0.3}, q =>
        q
          .quad([l, 0.296 - h, zz], [r, 0.296 - h, zz], [r, 0.296, zz], [l, 0.296, zz], c)
          .quad([r, 0.296 - h, zz], [l, 0.296 - h, zz], [l, 0.296, zz], [r, 0.296, zz], c)
      )
    }
  }
  return s.add(one, x, 0, pz, turn)
}

/** Grządki z warzywami */
export function beds(s: Shape, x: number, pz: number, w: number, d: number, seed = 1): Shape {
  const n = Math.max(2, Math.round(w / 0.11))
  for (let i = 0; i < n; i++) {
    const px = x + ((i + 0.5) / n - 0.5) * w
    s.box(px, 0, pz, (w / n) * 0.72, 0.03, d, T.ziemia, {taper: 0.85, top: '#8c6a49'})
    const kind = hash(i, seed) % 3
    const m = Math.round(d / 0.085)
    s.as({season: 'lisc', sway: 0.15}, q => {
      for (let j = 0; j < m; j++) {
        const p = pz + ((j + 0.5) / m - 0.5) * d
        if (kind === 0) q.box(px, 0.025, p, 0.055, 0.045, 0.055, '#76ad4a', {taper: 0.62, top: '#8cbf5a'})
        else if (kind === 1) q.box(px, 0.03, p, 0.026, 0.08, 0.026, '#5f9636', {taper: 0.3})
        else q.box(px, 0.03, p, 0.045, 0.035, 0.045, '#6fa53c', {taper: 0.5, top: '#d8453a'})
      }
    })
  }
  return s
}

export function shedHouse(s: Shape, x: number, pz: number, w: number, d: number, h: number, color: string, roof: string, turn = 0): Shape {
  const one = new Shape()
  shell(one, 0, 0, 0, w, h, d, color)
  gableRoof(one, 0, h, 0, w, w * 0.35, d, roof, {along: 'z', eave: 0.03, verge: 0.03, wall: color, thick: 0.02})
  slab(one, wallOf(0, 0, w, d, 0), 0, 0, w * 0.42, h * 0.85, 0.01, shade(color, 0.7), {bottom: false})
  return s.add(one, x, 0, pz, turn)
}

export function pool(s: Shape, x: number, pz: number, w: number, d: number): Shape {
  s.box(x, 0, pz, w + 0.07, 0.03, d + 0.07, T.biel)
  return s.as({gloss: 0.9, season: 'czysty'}, q =>
    q.quad(
      [x - w / 2, 0.035, pz + d / 2],
      [x + w / 2, 0.035, pz + d / 2],
      [x + w / 2, 0.035, pz - d / 2],
      [x - w / 2, 0.035, pz - d / 2],
      T.woda
    )
  )
}

const FUTRA = new Set(['#5a3f2c', '#c98a3f', '#33343c', '#cfd0cc'])

/** Mieszkaniec przy sklepie: zwierzak z pyskiem w stronę +z, a z podaną głową posąg */
export function figure(
  s: Shape,
  x: number,
  pz: number,
  h: number,
  color: string,
  o: {y?: number; head?: string; hair?: string} = {}
): Shape {
  const y = o.y ?? 0.012
  return s.as({season: 'czysty'}, q => {
    q.box(x, y, pz, h * 0.24, h * 0.34, h * 0.16, '#3f4757', {taper: 0.95})
    q.box(x, y + h * 0.34, pz, h * 0.32, h * 0.36, h * 0.2, color, {taper: 0.82})
    const hair = o.hair ?? '#5a3f2c'
    const fur = FUTRA.has(hair) ? hair : '#8a6242'
    q.box(x, y + h * 0.7, pz, h * 0.25, h * 0.24, h * 0.23, o.head ?? fur)
    if (o.head || fur !== hair) q.box(x, y + h * 0.9, pz - h * 0.02, h * 0.27, h * 0.1, h * 0.25, hair, {taper: 0.85})
    if (o.head) return
    q.box(x, y + h * 0.72, pz + h * 0.14, h * 0.13, h * 0.1, h * 0.08, '#eadfc6', {taper: 0.8})
    for (const m of [-1, 1]) {
      q.box(x + m * h * 0.1, y + h * 0.93, pz - h * 0.01, h * 0.08, h * 0.12, h * 0.05, shade(fur, 0.8), {taper: 0.5})
      const [a, b, front] = [x + m * h * 0.07, y + h * 0.84, pz + h * 0.118]
      const r = h * 0.02
      q.quad([a - r, b - r, front], [a + r, b - r, front], [a + r, b + r, front], [a - r, b + r, front], '#1d1d22')
    }
  })
}

/** Flaga na maszcie, powiewa z wiatrem */
export function flagpole(
  s: Shape,
  x: number,
  pz: number,
  h: number,
  y = 0,
  colors: readonly [string, string] = [T.biel, T.czerwien]
): Shape {
  s.box(x, y, pz, 0.018, h, 0.018, '#dfe2e4').box(x, y + h, pz, 0.028, 0.028, 0.028, T.zolty)
  const w = 0.24
  for (const [i, c] of colors.entries()) {
    const top = y + h - 0.02 - i * 0.075
    s.as({sway: 0.5, season: 'czysty'}, q =>
      q
        .quad([x + 0.01, top - 0.075, pz], [x + w, top - 0.095, pz + 0.03], [x + w, top - 0.02, pz + 0.03], [x + 0.01, top, pz], c)
        .quad([x + w, top - 0.095, pz + 0.03], [x + 0.01, top - 0.075, pz], [x + 0.01, top, pz], [x + w, top - 0.02, pz + 0.03], c)
    )
  }
  return s
}

/** Zegar na ścianie; stoi, ale dwa razy na dobę ma rację */
export function clockFace(s: Shape, w: Wall, a: number, y: number, r: number, frame: string = T.czern): Shape {
  const n = 10
  const at = (i: number, k: number, out: number): Vec =>
    on(w, a + Math.cos((i / n) * Math.PI * 2) * r * k, y + Math.sin((i / n) * Math.PI * 2) * r * k, out)
  for (let i = 0; i < n; i++) {
    s.tri(on(w, a, y, 0.01), at(i, 1.16, 0.01), at(i + 1, 1.16, 0.01), frame)
    s.as({glow: 0.8, season: 'czysty'}, q => q.tri(on(w, a, y, 0.016), at(i, 1, 0.016), at(i + 1, 1, 0.016), '#fbf3dc', 0.8))
  }
  plate(s, w, a, y, r * 0.13, r * 0.78, T.czern, 0.022)
  return plate(s, w, a + r * 0.26, y - r * 0.05, r * 0.56, r * 0.12, T.czern, 0.022)
}

// --- Światła i ruchome części modelu ---

export interface Spot {
  x: number
  z: number
  r: number
  color: string
  power: number
}
export interface Part {
  shape: Shape
  x: number
  y: number
  z: number
  axis: 'x' | 'y' | 'z'
  /** Obrotów na tysiąc sekund, całkowite, bo zegar shadera zawija się po tysiącu */
  spins: number
  /** Obrót całej części wokół pionu, zanim zacznie się kręcić */
  turn: number
  /** Sama się nie rusza: kiwa nią dopiero easter egg, patrz chwiejne.ts */
  chwieje?: true
}

const spots = new WeakMap<Shape, Spot[]>()
const parts = new WeakMap<Shape, Part[]>()

/** Plama światła na ziemi przy budynku: witryna, neon, latarnia na podwórku */
export function shine(s: Shape, x: number, pz: number, r: number, color = '#ffb765', power = 0.8): Shape {
  const list = spots.get(s)
  if (list) list.push({x, z: pz, r, color, power})
  else spots.set(s, [{x, z: pz, r, color, power}])
  return s
}
export const spotsOf = (s: Shape): readonly Spot[] => spots.get(s) ?? []

export function spin(s: Shape, part: Omit<Part, 'turn'> & {turn?: number}): Shape {
  const full = {turn: 0, ...part}
  const list = parts.get(s)
  if (list) list.push(full)
  else parts.set(s, [full])
  return s
}
export const partsOf = (s: Shape): readonly Part[] => parts.get(s) ?? []
