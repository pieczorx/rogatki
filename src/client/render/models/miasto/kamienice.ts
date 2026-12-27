import type {Random} from '../../../../shared/random.ts'
import {Shape, shade} from '../../kit.ts'
import {variants} from '../tools.ts'
import {
  ac,
  antenna,
  awning,
  balcony,
  bin,
  bush,
  chimney,
  clockFace,
  clutter,
  dish,
  door,
  dormer,
  flatRoof,
  gableRoof,
  glass,
  letters,
  neon,
  nth,
  on,
  type Pane,
  pane,
  panes,
  parked,
  patch,
  paving,
  plate,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  solar,
  spire,
  spread,
  T,
  table,
  type Wall,
  wall,
  wallOf
} from './klocki.ts'

// Kamienice stoją ściana w ścianę, więc mają prawie całe pole szerokości, a boki są ślepe: na malowidła i reklamy.

const PARTER = 0.58
const STEP = 0.43
const W = 0.985
const FRONT = 0.36
const BACK = -0.3

interface House {
  floors: number
  paint: string
  trim: string
  /** Parter w innym kolorze */
  ground: string
  roof: string
  top: 'mansarda' | 'spadzisty' | 'plaski' | 'szczyt' | 'schodki'
  shop?: readonly [name: string, accent: string, board: string]
  bay?: 'srodek' | 'boki'
  balconies?: 'srodek' | 'boki' | 'wszedzie'
  window: Pane
  columns: number
  brick?: boolean
  mural?: 0 | 1 | 2 | 3 | 4
}

/** Rysunek na ślepej ścianie: `w` to ściana, `h` jej wysokość */
function mural(s: Shape, w: Wall, h: number, kind: number): void {
  const m = h * 0.56
  if (kind === 0) {
    // Pociąg jedzie po ścianie i też jest opóźniony
    plate(s, w, 0, h * 0.2, 0.56, h * 0.62, '#8fb6c4')
    for (let i = 0; i < 3; i++) plate(s, w, 0, h * 0.2 + i * 0.1, 0.56, 0.1, nth(['#4f7a5c', '#6f9a5c', '#9cb86a'], i), 0.008)
    plate(s, w, 0.02, m - 0.1, 0.44, 0.16, T.czerwien, 0.011)
    plate(s, w, 0.02, m - 0.12, 0.44, 0.05, T.krem, 0.012)
    for (const a of [-0.12, 0, 0.12]) plate(s, w, a + 0.02, m, 0.08, 0.05, T.granat, 0.013)
    s.tri(on(w, 0.12, m + 0.32, 0.01), on(w, 0.2, m + 0.32, 0.01), on(w, 0.16, m + 0.42, 0.01), T.zolty)
    plate(s, w, 0.16, m + 0.24, 0.11, 0.11, T.zolty, 0.011)
  } else if (kind === 1) {
    // Reklama proszku sprzed trzech ustrojów
    plate(s, w, 0, h * 0.3, 0.54, h * 0.5, T.granat)
    plate(s, w, 0, h * 0.3 + 0.025, 0.49, h * 0.5 - 0.05, '#e6c65a', 0.008)
    letters(s, w, 'PROSZEK', 0, m + 0.22, 0.075, T.granat, {bold: 1.6})
    letters(s, w, 'BIAŁY', 0, m + 0.08, 0.095, T.czerwien, {bold: 1.7})
    letters(s, w, 'JAK NIC', 0, m - 0.06, 0.06, T.granat)
  } else if (kind === 2) {
    // Wielki kot patrzy na podwórko
    plate(s, w, 0, h * 0.16, 0.58, h * 0.68, '#3f5f8f')
    const c = '#e59a4a'
    plate(s, w, 0, h * 0.16, 0.36, h * 0.3, c, 0.009)
    plate(s, w, 0, h * 0.44, 0.42, 0.34, c, 0.0095)
    for (const k of [-1, 1]) {
      s.tri(
        on(w, k * 0.14 - 0.07, h * 0.44 + 0.34, 0.0095),
        on(w, k * 0.14 + 0.07, h * 0.44 + 0.34, 0.0095),
        on(w, k * 0.17, h * 0.44 + 0.47, 0.0095),
        c
      )
      plate(s, w, k * 0.1, h * 0.44 + 0.17, 0.09, 0.1, '#f2eee4', 0.012)
      plate(s, w, k * 0.1 + 0.015, h * 0.44 + 0.17, 0.035, 0.1, T.czern, 0.014)
    }
    plate(s, w, 0, h * 0.44 + 0.1, 0.06, 0.04, '#c9574b', 0.013)
    for (const y of [0.2, 0.28, 0.36]) plate(s, w, 0, h * y, 0.36, 0.035, shade(c, 0.8), 0.011)
  } else if (kind === 3) {
    // Mozaika z trójkątów, zostało farby z trzech remontów
    const list = ['#c95b4f', '#e6b84a', '#4f8a8b', '#f2e6cf', '#2f4a6b', '#d88a5a']
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 6; j++) {
        const [l, r, b, t] = [-0.29 + i * 0.145, -0.145 + i * 0.145, h * 0.12 + (j * h * 0.76) / 6, h * 0.12 + ((j + 1) * h * 0.76) / 6]
        if ((i + j) % 2) {
          s.tri(on(w, l, b, 0.007), on(w, r, b, 0.007), on(w, r, t, 0.007), nth(list, i * 5 + j * 2))
          s.tri(on(w, l, b, 0.007), on(w, r, t, 0.007), on(w, l, t, 0.007), nth(list, i * 3 + j + 3))
        } else {
          s.tri(on(w, l, b, 0.007), on(w, r, b, 0.007), on(w, l, t, 0.007), nth(list, i * 5 + j * 2))
          s.tri(on(w, r, b, 0.007), on(w, r, t, 0.007), on(w, l, t, 0.007), nth(list, i * 3 + j + 3))
        }
      }
    }
  } else {
    plate(s, w, 0, h * 0.4, 0.5, h * 0.36, T.biel)
    letters(s, w, 'TU BĘDZIE', 0, m + 0.09, 0.055, T.czerwien, {bold: 1.5})
    letters(s, w, 'BASEN', 0, m - 0.05, 0.09, T.czerwien, {bold: 1.6})
    s.quad(on(w, -0.23, h * 0.42, 0.014), on(w, -0.2, h * 0.42, 0.014), on(w, 0.23, h * 0.74, 0.014), on(w, 0.2, h * 0.74, 0.014), T.czern)
  }
}

function cornice(s: Shape, f: Wall, y: number, wide: number, color: string, deep = 0.055): void {
  slab(s, f, 0, y, wide, 0.03, deep * 0.55, shade(color, 0.95))
  slab(s, f, 0, y + 0.03, wide, 0.026, deep, color)
}

/** Podwórko studnia: oficyna, komórki i auto na dwóch kołach */
function backyard(s: Shape, h: number, paint: string, random: Random): void {
  patch(s, 0, -0.4, 0.99, 0.2, '#a19c92', 0)
  const kind = Math.floor(random() * 3)
  if (kind === 0) {
    shell(s, -0.29, 0, -0.39, 0.38, h * 0.62, 0.19, shade(paint, 0.88))
    flatRoof(s, -0.29, h * 0.62, -0.39, 0.38, 0.19, '#8a857c', {h: 0.03, over: 0.005})
    panes(
      s,
      wall(-0.29, -0.485, Math.PI),
      [-0.09, 0.09],
      [0.16, 0.56, 0.96].filter(y => y < h * 0.62 - 0.2),
      0.1,
      0.17,
      random
    )
    parked(s, 0.24, -0.4, 0, 1, 0.55)
  } else if (kind === 1) {
    s.box(-0.32, 0, -0.41, 0.24, 0.2, 0.13, T.drewno, {top: T.papa})
    s.box(0.12, 0, -0.41, 0.2, 0.17, 0.12, T.beton, {top: '#7a5c48'})
    bush(s, 0.38, -0.41, 0.075, 3)
  } else {
    for (const x of [-0.3, 0]) s.box(x, 0, -0.42, 0.018, 0.27, 0.018, T.stal)
    s.box(-0.15, 0.26, -0.42, 0.31, 0.016, 0.016, T.stal)
    plate(s, wall(-0.15, -0.43, Math.PI), 0, 0.05, 0.18, 0.21, '#a8433a')
    plate(s, wall(-0.15, -0.41, 0), 0, 0.05, 0.18, 0.21, '#a8433a')
    bin(s, 0.32, -0.41, '#3f7a9a')
    bin(s, 0.41, -0.41, T.zolty)
  }
}

function build(s: Shape, o: House, random: Random): void {
  const d = FRONT - BACK
  const z = (FRONT + BACK) / 2
  const h = PARTER + o.floors * STEP
  const f = wallOf(0, z, W, d, 0)
  const back = wallOf(0, z, W, d, 2)
  const blind = o.brick ? o.paint : '#a8674f'
  shell(s, 0, 0, z, W, h, d, o.paint, blind)
  plate(s, back, 0, 0, W, h, shade(o.paint, 0.86), 0.002)
  paving(s, 0, 0.43, 0.99, 0.14, 0.14, '#c2bdb1')
  backyard(s, h, o.paint, random)
  // Parter
  plate(s, f, 0, 0, W, PARTER, o.ground, 0.003)
  slab(s, f, 0, 0, W, 0.06, 0.018, shade(o.ground, 0.72), {bottom: false})
  slab(s, f, 0, PARTER - 0.03, W, 0.035, 0.03, o.trim)
  if (o.shop) {
    const [name, accent, board] = o.shop
    shopfront(s, f, 0.12, 0.01, 0.62, 0.4, accent, {door: 0.12, goods: [accent, '#e0b04a', '#f2eee4', '#c9574b', '#7fb347']})
    sign(s, f, name, 0.12, 0.48, Math.min(0.066, 0.66 / (name.length * 0.9)), board, accent, {
      wide: 0.68,
      deep: 0.03,
      pad: 0.022,
      neon: 0.6
    })
    if (random() < 0.6) awning(s, f, 0.12, 0.43, 0.64, accent, T.biel, 0.12, 8)
    shine(s, 0.12, 0.46, 1.5, '#ffc27a', 1)
  } else {
    panes(s, f, [0.02, 0.32], [0.16], 0.18, 0.26, random, {...o.window, bars: [1, 1], brow: o.trim})
    shine(s, 0, 0.46, 1, '#ffb765', 0.45)
  }
  // Brama
  const gate = -0.36
  plate(s, f, gate, 0, 0.2, 0.42, o.trim, 0.008)
  slab(s, f, gate, 0, 0.15, 0.36, 0.012, nth(['#5a3a26', '#3f5a4a', '#4a3040'], o.floors + o.columns), {bottom: false})
  plate(s, f, gate, 0, 0.008, 0.36, '#2a2019', 0.014)
  glass(s, q => plate(q, f, gate, 0.27, 0.12, 0.07, T.szyba, 0.015, 1))
  neon(s, q => slab(q, f, gate + 0.13, 0.38, 0.03, 0.05, 0.03, '#ffd9a0'), 0.7)
  // Piętra
  const cols = spread(o.columns, W * 0.94)
  const mid = (o.columns - 1) / 2
  const isBay = (i: number): boolean =>
    o.bay === 'srodek' ? Math.abs(i - mid) < 0.6 : o.bay === 'boki' ? i === 0 || i === o.columns - 1 : false
  const isBalcony = (i: number, row: number): boolean => {
    if (isBay(i)) return false
    // Balkon nad sklepem zasłaniałby szyld
    if (o.shop && row === 0) return false
    if (o.balconies === 'wszedzie') return true
    if (o.balconies === 'srodek') return Math.abs(i - mid) < 0.6
    return o.balconies === 'boki' && row > 0 && (i === 0 || i === o.columns - 1)
  }
  const wide = Math.min(0.15, (W / o.columns) * 0.56)
  for (let row = 0; row < o.floors; row++) {
    const y = PARTER + row * STEP
    if (row > 0 && !o.brick) slab(s, f, 0, y - 0.01, W, 0.018, 0.014, o.trim)
    for (const [i, a] of cols.entries()) {
      if (isBay(i)) continue
      const isDoor = isBalcony(i, row)
      const look: Pane = {...o.window, flowers: !isDoor && random() < 0.16}
      if (isDoor) delete look.sill
      pane(s, f, a, y + (isDoor ? 0.03 : 0.1), wide, isDoor ? 0.3 : 0.235, random, look)
      if (isDoor) balcony(s, f, a, y + 0.02, wide + 0.12, '#2f3338', {deep: 0.12, stuff: Math.floor(random() * 6)})
    }
    panes(s, back, [-0.28, 0, 0.28], [y + 0.1], 0.13, 0.2, random, {lit: 0.6})
  }
  // Wykusz przez wszystkie piętra
  if (o.bay) {
    for (const a of o.bay === 'srodek' ? [0] : [cols[0]!, cols.at(-1)!]) {
      const bw = o.bay === 'srodek' ? 0.32 : 0.24
      const top = o.top === 'plaski' ? h + 0.12 : h - 0.06
      slab(s, f, a, PARTER + 0.04, bw, top - PARTER - 0.04, 0.09, shade(o.paint, 1.07))
      slab(s, f, a, PARTER - 0.01, bw * 0.8, 0.05, 0.05, o.trim)
      const b = wall(a, FRONT + 0.09, 0)
      for (let row = 0; row < o.floors; row++)
        pane(s, b, 0, PARTER + row * STEP + 0.1, bw * 0.62, 0.235, random, {...o.window, bars: [2, 1], sill: o.trim})
      slab(s, f, a, top, bw + 0.02, 0.03, 0.115, o.trim)
      if (o.top === 'plaski') spire(s, a, top + 0.03, FRONT - 0.02, bw * 0.5, 0.26, o.roof, 6)
    }
  }
  roofing(s, o, h, z, d, f, random)
  if (o.mural !== undefined) {
    mural(s, wallOf(0, z, W, d, 1), h, o.mural)
    mural(s, wallOf(0, z, W, d, 3), h, (o.mural + 2) % 5)
  }
}

function roofing(s: Shape, o: House, h: number, z: number, d: number, f: Wall, random: Random): void {
  if (o.top === 'plaski') {
    cornice(s, f, h - 0.07, W, o.trim, 0.07)
    flatRoof(s, 0, h, z, W, d, o.trim, {h: 0.09, over: 0.004})
    clutter(s, 0, h + 0.012, z - 0.03, W - 0.1, d - 0.16, random, 0.75)
  } else if (o.top === 'mansarda') {
    cornice(s, f, h - 0.055, W, o.trim)
    // Łamany dach: stroma połać z lukarnami, a na górze prawie płasko
    const [y1, y2] = [h + 0.36, h + 0.5]
    const [f0, f1, b0, b1] = [FRONT + 0.03, FRONT - 0.12, BACK - 0.02, BACK + 0.12]
    const [l, r] = [-W / 2, W / 2]
    const c = o.roof
    s.quad([l, h, f0], [r, h, f0], [r, y1, f1], [l, y1, f1], c).quad([r, h, b0], [l, h, b0], [l, y1, b1], [r, y1, b1], shade(c, 0.9))
    for (const k of [0.33, 0.66]) {
      const [y, p] = [h + 0.36 * k, f0 + (f1 - f0) * k + 0.008]
      s.quad([l, y - 0.012, p + 0.004], [r, y - 0.012, p + 0.004], [r, y + 0.006, p], [l, y + 0.006, p], shade(c, 0.8))
    }
    s.quad([l, y1, f1], [r, y1, f1], [r, y2, z], [l, y2, z], shade(c, 1.12)).quad(
      [r, y1, b1],
      [l, y1, b1],
      [l, y2, z],
      [r, y2, z],
      shade(c, 1.02)
    )
    for (const [x, m] of [
      [r, 1],
      [l, -1]
    ] as const) {
      const p = [
        [x, h, f0],
        [x, h, b0],
        [x, y1, b1],
        [x, y2, z],
        [x, y1, f1]
      ] as const
      for (let i = 1; i < 4; i++) {
        if (m > 0) s.tri(p[0], p[i]!, p[i + 1]!, '#a8674f')
        else s.tri(p[0], p[i + 1]!, p[i]!, '#a8674f')
      }
    }
    slab(s, wall(0, f1, 0), 0, y1 - 0.012, W, 0.024, 0.02, shade(c, 0.7))
    for (const x of o.bay === 'srodek' ? [-0.33, 0, 0.33] : [-0.24, 0.24])
      dormer(s, x, h + 0.05, FRONT, 0.18, 0.2, 0.2, o.trim, shade(c, 0.9), random)
    chimney(s, 0.38, y1 - 0.05, z - 0.12, 0.34)
    chimney(s, -0.36, y1 - 0.05, z - 0.14, 0.28)
    if (random() < 0.5) antenna(s, 0.1, y2 - 0.05, z - 0.05, 0.34)
    else dish(s, 0.12, y2 + 0.09, z - 0.02, 0.08)
  } else if (o.top === 'spadzisty') {
    cornice(s, f, h - 0.055, W, o.trim)
    gableRoof(s, 0, h, z, W, 0.42, d, o.roof, {wall: '#a8674f', verge: 0, eave: 0.06})
    for (const x of [-0.27, 0.02, 0.3].slice(0, 2 + Math.floor(random() * 2))) {
      const at = (dx: number, k: number): readonly [number, number, number] => [x + dx, h + 0.42 * k + 0.05, z + (d / 2) * (1 - k)]
      s.quad(at(-0.06, 0.36), at(0.06, 0.36), at(0.06, 0.64), at(-0.06, 0.64), '#8fb0be', 1)
    }
    chimney(s, 0.36, h + 0.2, z - 0.1, 0.4)
    chimney(s, -0.12, h + 0.3, z - 0.07, 0.26)
    dish(s, -0.36, h + 0.34, z + 0.18, 0.08)
    antenna(s, 0.2, h + 0.4, z, 0.3)
  } else {
    // Szczyt od ulicy: falisty albo schodkowy jak w Gdańsku
    gableRoof(s, 0, h, z - 0.02, W, 0.5, d - 0.08, o.roof, {along: 'z', wall: '#a8674f', eave: 0, verge: 0.01})
    const deep = 0.09
    if (o.top === 'schodki') {
      const steps = [
        [0.96, 0.16],
        [0.72, 0.15],
        [0.48, 0.15],
        [0.24, 0.14]
      ] as const
      let y = h
      for (const [w, k] of steps) {
        slab(s, f, 0, y - 0.01, w, k + 0.01, deep, o.paint, {from: -deep + 0.004, bottom: false})
        slab(s, wall(0, FRONT - deep, Math.PI), 0, y - 0.01, w, k + 0.01, 0.004, shade(o.paint, 0.85), {bottom: false})
        slab(s, f, 0, y + k - 0.02, Math.min(W, w + 0.03), 0.028, deep + 0.025, o.trim, {from: -deep - 0.008})
        y += k
      }
      s.box(0, y, FRONT - 0.04, 0.05, 0.1, 0.05, o.trim, {taper: 0.4})
    } else {
      const g = 0.62
      const wl = wall(0, FRONT + 0.004, 0)
      const wb = wall(0, FRONT - deep, Math.PI)
      const line = [
        [-0.46, 0.1],
        [-0.4, 0.13],
        [-0.27, 0.22],
        [-0.2, 0.4],
        [0, g],
        [0.2, 0.4],
        [0.27, 0.22],
        [0.4, 0.13],
        [0.46, 0.1]
      ] as const
      for (let i = 1; i < line.length; i++) {
        const [[a, y0], [b, y1]] = [line[i - 1]!, line[i]!]
        s.quad(on(wl, a, h - 0.01, 0), on(wl, b, h - 0.01, 0), on(wl, b, h + y1, 0), on(wl, a, h + y0, 0), o.paint)
        s.quad(on(wb, -b, h - 0.01, 0), on(wb, -a, h - 0.01, 0), on(wb, -a, h + y0, 0), on(wb, -b, h + y1, 0), shade(o.paint, 0.85))
        s.quad(
          on(wl, a, h + y0, 0.02),
          on(wl, b, h + y1, 0.02),
          on(wl, b, h + y1 + 0.02, -deep - 0.02),
          on(wl, a, h + y0 + 0.02, -deep - 0.02),
          o.trim
        )
        s.quad(
          on(wl, a, h + y0 - 0.035, 0.02),
          on(wl, b, h + y1 - 0.035, 0.02),
          on(wl, b, h + y1, 0.02),
          on(wl, a, h + y0, 0.02),
          shade(o.trim, 0.92)
        )
      }
      s.ico(0, h + g + 0.05, FRONT - 0.045, 0.045, T.zolty)
    }
    cornice(s, f, h - 0.055, W, o.trim, 0.05)
    pane(s, f, 0, h + 0.14, 0.15, 0.22, random, {...o.window, bars: [1, 1]})
    if (o.top === 'szczyt') plate(s, f, 0, h + 0.42, 0.07, 0.07, T.zolty, 0.012)
    chimney(s, 0.33, h + 0.16, z - 0.14, 0.42)
    chimney(s, -0.32, h + 0.16, z - 0.02, 0.36)
  }
}

const biel: Pane = {frame: T.biel, sill: T.biel, bars: [1, 1]}
const HOUSES: readonly House[] = [
  {
    floors: 3,
    paint: '#cf9a6a',
    trim: '#f0e6d2',
    ground: '#8a5a44',
    roof: '#d98a52',
    top: 'mansarda',
    shop: ['KSIĘGARNIA', '#6a3f2c', '#f3e3c0'],
    bay: 'srodek',
    balconies: 'boki',
    window: {...biel, brow: '#f0e6d2'},
    columns: 3,
    mural: 0
  },
  {
    floors: 3,
    paint: '#a4b89d',
    trim: '#eef0e2',
    ground: '#6f8570',
    roof: '#8b95a1',
    top: 'szczyt',
    window: {...biel, shutters: '#4f6f5a'},
    columns: 3,
    balconies: 'srodek',
    mural: 3
  },
  {
    floors: 4,
    paint: '#a5563f',
    trim: '#dcd2c2',
    ground: '#5d5650',
    roof: '#5a626f',
    top: 'plaski',
    shop: ['PUB SEMAFOR', '#c9a23a', '#24302c'],
    window: {frame: '#dcd2c2', sill: '#dcd2c2', bars: [1, 2]},
    columns: 4,
    brick: true,
    mural: 1
  },
  {
    floors: 3,
    paint: '#93acc2',
    trim: '#f2eee4',
    ground: '#f2eee4',
    roof: '#c65f3b',
    top: 'schodki',
    shop: ['KAWIARNIA', '#7a4a30', '#f2e2c4'],
    window: {...biel, sill: '#f2eee4'},
    columns: 3,
    mural: 2
  },
  {
    floors: 3,
    paint: '#e2cf9f',
    trim: '#b98a55',
    ground: '#b98a55',
    roof: '#b8613f',
    top: 'spadzisty',
    window: {...biel, brow: '#b98a55', shutters: '#7a5a3a'},
    columns: 4,
    balconies: 'srodek',
    mural: 4
  },
  {
    floors: 4,
    paint: '#d8a497',
    trim: '#f4ebe0',
    ground: '#a86f66',
    roof: '#6a7482',
    top: 'mansarda',
    shop: ['KWIATY', '#4f8a5c', '#f7f0e4'],
    bay: 'boki',
    balconies: 'srodek',
    window: {...biel, brow: '#f4ebe0'},
    columns: 4,
    mural: 3
  },
  {
    floors: 3,
    paint: '#f0ebe0',
    trim: '#4b505b',
    ground: '#4b505b',
    roof: '#4b505b',
    top: 'plaski',
    shop: ['ZEGARMISTRZ', '#33363f', '#e6c65a'],
    window: {frame: '#33363f', bars: [1, 0]},
    columns: 3,
    balconies: 'wszedzie',
    mural: 0
  },
  {
    floors: 4,
    paint: '#d3a549',
    trim: '#f6ecd0',
    ground: '#8f6a34',
    roof: '#c65f3b',
    top: 'szczyt',
    shop: ['BAR', '#cf3a2e', '#fbe7c0'],
    window: {...biel, sill: '#f6ecd0'},
    columns: 3,
    balconies: 'boki',
    mural: 1
  },
  {
    floors: 3,
    paint: '#aea3c4',
    trim: '#f2eef6',
    ground: '#7a6f95',
    roof: '#a8846a',
    top: 'mansarda',
    window: {...biel, brow: '#f2eef6'},
    columns: 4,
    balconies: 'boki',
    mural: 2
  },
  {
    floors: 4,
    paint: '#8d4634',
    trim: '#cbb79c',
    ground: '#6b3528',
    roof: '#8d9c76',
    top: 'schodki',
    shop: ['ANTYKI', '#3f6f5a', '#ead9b4'],
    window: {frame: '#cbb79c', sill: '#cbb79c', bars: [1, 1]},
    columns: 3,
    brick: true,
    mural: 4
  },
  {
    floors: 3,
    paint: '#cdbfa6',
    trim: '#7a6a55',
    ground: '#7a6a55',
    roof: '#d98a52',
    top: 'spadzisty',
    shop: ['SZEWC', '#5a4030', '#e9d6b0'],
    window: {...biel, shutters: '#5f7f8f'},
    columns: 3,
    balconies: 'boki',
    mural: 3
  },
  {
    floors: 4,
    paint: '#7fa3a0',
    trim: '#eef2ec',
    ground: '#4f6f6c',
    roof: '#6a7482',
    top: 'plaski',
    shop: ['GALERIA', '#c95b4f', '#f7f3ea'],
    bay: 'srodek',
    window: {...biel, brow: '#eef2ec'},
    columns: 3,
    balconies: 'boki',
    mural: 2
  }
]

/** Kamienica w pierzei, frontem do +Z */
export const kamienica = variants(HOUSES.length, (v, random) => {
  const s = new Shape()
  build(s, HOUSES[v]!, random)
  return s
})

interface Corner {
  paint: string
  trim: string
  ground: string
  roof: string
  floors: number
  name: string
  accent: string
  board: string
  tower: 'okragla' | 'zegar' | 'kopula'
}
const CORNERS: readonly Corner[] = [
  {
    paint: '#d9b27c',
    trim: '#f4ead4',
    ground: '#8a5a44',
    roof: '#d98a52',
    floors: 3,
    name: 'CUKIERNIA',
    accent: '#a8506a',
    board: '#fbe9dc',
    tower: 'okragla'
  },
  {
    paint: '#93acc2',
    trim: '#f2eee4',
    ground: '#4f6478',
    roof: '#6a7482',
    floors: 3,
    name: 'APTEKA',
    accent: '#2f8a5c',
    board: '#f2eee4',
    tower: 'zegar'
  },
  {
    paint: '#a5563f',
    trim: '#e2d6c0',
    ground: '#5d4038',
    roof: '#4f7a68',
    floors: 4,
    name: 'HOTEL',
    accent: '#f0bf2a',
    board: '#3a2620',
    tower: 'kopula'
  },
  {
    paint: '#bccaa8',
    trim: '#f4f2e4',
    ground: '#6f8060',
    roof: '#b8613f',
    floors: 3,
    name: 'BANK',
    accent: '#1d3157',
    board: '#e9ecf0',
    tower: 'zegar'
  },
  {
    paint: '#e0a48c',
    trim: '#f7eee2',
    ground: '#9c5f50',
    roof: '#8b95a1',
    floors: 4,
    name: 'RESTAURACJA',
    accent: '#cf3a2e',
    board: '#fff0d6',
    tower: 'okragla'
  },
  {
    paint: '#efe6d2',
    trim: '#a8794c',
    ground: '#a8794c',
    roof: '#8d9c76',
    floors: 3,
    name: 'JAZZ KLUB',
    accent: '#e58ad0',
    board: '#2a2340',
    tower: 'kopula'
  }
]

/** Kamienica narożna: dwa fronty, +Z i +X, a na rogu między nimi wieżyczka */
export const kamienicaRog = variants(CORNERS.length, (v, random) => {
  const s = new Shape()
  const o = CORNERS[v]!
  const h = PARTER + o.floors * STEP
  const [lo, hi] = [-0.49, 0.36]
  const c = (lo + hi) / 2
  const long = hi - lo
  const cut = 0.2
  paving(s, 0, 0, 0.99, 0.99, 0.165, '#c2bdb1')
  s.prism(
    [
      [lo, hi],
      [hi - cut, hi],
      [hi, hi - cut],
      [hi, lo],
      [lo, lo]
    ],
    0,
    h,
    o.paint,
    {top: T.papa}
  )
  const f = wall(c - cut / 2, hi, 0)
  const r = wall(hi, c - cut / 2, Math.PI / 2)
  const k = wall(hi - cut / 2, hi - cut / 2, Math.PI / 4)
  const wide = long - cut
  const win: Pane = {frame: T.biel, bars: [1, 1], brow: o.trim}
  const letter = Math.min(0.066, 0.54 / (o.name.length * 0.9))
  for (const w of [f, r]) {
    plate(s, w, 0, 0, wide, PARTER, o.ground, 0.003)
    slab(s, w, 0, 0, wide, 0.06, 0.016, shade(o.ground, 0.72), {bottom: false})
    slab(s, w, 0, PARTER - 0.03, wide, 0.035, 0.03, o.trim)
    shopfront(s, w, 0, 0.01, wide * 0.8, 0.4, o.accent === '#f0bf2a' ? '#6a4a34' : o.accent, {
      goods: [o.accent, '#f2eee4', '#e0b04a', '#7fb347']
    })
    awning(s, w, 0, 0.445, wide * 0.84, o.accent, T.biel, 0.12, 7)
    sign(s, w, o.name, 0, 0.5, letter, o.board, o.accent, {wide: wide * 0.9, deep: 0.025, pad: 0.02, neon: 0.8})
    for (let row = 0; row < o.floors; row++) {
      const y = PARTER + row * STEP
      slab(s, w, 0, y - 0.01, wide, 0.018, 0.014, o.trim)
      for (const [i, a] of spread(3, wide * 0.94).entries()) {
        const isDoor = i === 1 && row > 0
        pane(s, w, a, y + (isDoor ? 0.03 : 0.1), 0.115, isDoor ? 0.3 : 0.235, random, isDoor ? win : {...win, sill: o.trim})
        if (isDoor) balcony(s, w, a, y + 0.02, 0.24, '#2f3338', {deep: 0.12, stuff: Math.floor(random() * 6)})
      }
    }
    slab(s, w, 0, h - 0.06, wide, 0.03, 0.035, shade(o.trim, 0.95))
    slab(s, w, 0, h - 0.03, wide, 0.04, 0.065, o.trim)
    slab(s, w, 0, h + 0.01, wide, 0.05, 0.02, o.trim, {bottom: false})
  }
  // Wejście ze ściętego rogu
  plate(s, k, 0, 0, cut * 1.41, PARTER, o.ground, 0.003)
  door(s, k, 0, shade(o.accent, 0.8), {wide: 0.17, h: 0.36, frame: o.trim})
  shine(shine(s, 0.05, 0.45, 1.5, '#ffc27a', 1), 0.45, 0.05, 1.5, '#ffc27a', 0.8)
  // Tylne ściany i dach
  for (const w of [wall(c, lo, Math.PI), wall(lo, c, -Math.PI / 2)]) {
    plate(s, w, 0, 0, long, h, '#a8674f', 0.002)
    panes(
      s,
      w,
      [-0.22, 0.22],
      Array.from({length: o.floors}, (_, i) => PARTER + i * STEP + 0.1),
      0.12,
      0.2,
      random,
      {lit: 0.5}
    )
  }
  const [y1, f1] = [h + 0.34, hi - 0.13]
  const roofPlan = (m: number): [number, number][] => {
    const e = hi + 0.03 + (f1 - hi - 0.03) * m
    const g = cut * (1 - m * 0.5)
    return [
      [lo, e],
      [e - g, e],
      [e, e - g],
      [e, lo]
    ]
  }
  const [a, b] = [roofPlan(0), roofPlan(1)]
  for (let i = 0; i < 3; i++)
    s.quad(
      [a[i]![0], h + 0.05, a[i]![1]],
      [a[i + 1]![0], h + 0.05, a[i + 1]![1]],
      [b[i + 1]![0], y1, b[i + 1]![1]],
      [b[i]![0], y1, b[i]![1]],
      shade(o.roof, i === 1 ? 1.1 : 1)
    )
  s.quad([lo, h, lo], [lo, h, a[0]![1]], [lo, y1, b[0]![1]], [lo, y1, lo], '#a8674f').quad(
    [a[3]![0], h, lo],
    [lo, h, lo],
    [lo, y1, lo],
    [b[3]![0], y1, lo],
    '#a8674f'
  )
  s.prism([...b, [lo, lo]], y1 - 0.01, 0.03, shade(o.roof, 0.7), {top: T.papa})
  for (const x of [-0.32, -0.04]) dormer(s, x, h + 0.06, hi - 0.01, 0.16, 0.18, 0.18, o.trim, o.roof, random)
  const side = dormer(new Shape(), 0, 0, 0, 0.16, 0.18, 0.18, o.trim, o.roof, random)
  for (const p of [-0.32, -0.04]) s.add(side, hi - 0.01, h + 0.06, p, Math.PI / 2)
  ac(s, -0.3, y1 + 0.02, -0.3, 0.18)
  chimney(s, -0.1, y1, -0.38, 0.26)
  chimney(s, -0.4, y1, 0.02, 0.24)
  solar(s, -0.12, y1 + 0.02, -0.12, 0.3, 1)
  // Wieżyczka
  const [tx, tz] = [hi - 0.075, hi - 0.075]
  const from = PARTER + 0.02
  const top = h + (o.tower === 'zegar' ? 0.62 : 0.42)
  const tr = 0.168
  s.lathe(
    tx,
    from - 0.16,
    tz,
    [
      [0.03, 0],
      [tr, 0.16]
    ],
    shade(o.trim, 0.85),
    8,
    Math.PI / 8
  )
  s.cylinder(tx, from, tz, tr, top - from, shade(o.paint, 1.07), {sides: 8, turn: Math.PI / 8})
  const face = (t: number): Wall => wall(tx + Math.sin(t) * tr * 0.924, tz + Math.cos(t) * tr * 0.924, t)
  for (let row = 0; row <= o.floors; row++) {
    const y = PARTER + row * STEP
    if (y + 0.36 > top) break
    s.cylinder(tx, y - 0.01, tz, tr + 0.012, 0.022, o.trim, {sides: 8, turn: Math.PI / 8})
    for (const t of [0, Math.PI / 4, Math.PI / 2]) pane(s, face(t), 0, y + 0.09, 0.075, 0.25, random, {frame: T.biel, lit: 0.85})
  }
  s.cylinder(tx, top - 0.02, tz, tr + 0.03, 0.045, o.trim, {sides: 8, turn: Math.PI / 8})
  if (o.tower === 'zegar') {
    for (const t of [0, Math.PI / 4, Math.PI / 2]) clockFace(s, face(t), 0, top - 0.12, 0.055, '#5a4a34')
    spire(s, tx, top + 0.025, tz, tr + 0.04, 0.5, o.roof, 8)
  } else if (o.tower === 'okragla') spire(s, tx, top + 0.025, tz, tr + 0.04, 0.42, o.roof, 8)
  else {
    s.lathe(
      tx,
      top + 0.025,
      tz,
      [
        [tr + 0.02, 0],
        [tr + 0.035, 0.1],
        [tr * 0.72, 0.24],
        [0.05, 0.32],
        [0.05, 0.4],
        [0.07, 0.42],
        [0, 0.56]
      ],
      [o.roof, shade(o.roof, 1.1), shade(o.roof, 1.2), o.trim, o.trim, T.zolty],
      8,
      Math.PI / 8
    )
  }
  table(s, -0.3, 0.43, o.accent)
  bin(s, 0.44, -0.42, '#33363f')
  return s
})
