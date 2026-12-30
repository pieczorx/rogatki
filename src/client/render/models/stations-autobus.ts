import {hash} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {naZadanie, wiata} from './przystanki-tram.ts'
import * as K from './stations-czesci.ts'
import {beam, decal, disc, flat, stick} from './tools.ts'

/**
 * Przystanki autobusowe i trolejbusowe. Jezdnia biegnie wzdłuż X, jej prawy krawężnik leży na z = 0.29, a dalej jest chodnik.
 * Te z zatoką odsuwają chodnik w głąb i autobus zjeżdża z drogi.
 */

const {PERON, LIVERY, set} = K
type Work = K.Work

/** Krawężnik zwykłej ulicy; w alei całość przysuwa się do jej krawędzi */
export const KRAWEZNIK = 0.29
/** Tu kończy się zatoka, a zaczyna chodnik */
export const ZATOKA = 0.72
const STAL = '#39424e'
const PLYTY = ['#a5a199', '#c9c5bc', '#bdb9b0', '#d3cfc6']

/** Chodnik z krawężnikiem; przy zatoce wcina się w niego jezdnia z kostki */
export function chodnik(w: Work, long: number, back: number, zatoka = false): void {
  const {s, random} = w
  const h = long / 2
  const [skos, dno] = [0.62, 0.1]
  s.look({season: 'odsniezany'})
  const plan: [number, number][] = [
    [-h, back],
    [h, back],
    [h, KRAWEZNIK],
    ...(zatoka
      ? ([
          [h - dno, KRAWEZNIK],
          [h - skos, ZATOKA],
          [skos - h, ZATOKA],
          [dno - h, KRAWEZNIK]
        ] as [number, number][])
      : []),
    [-h, KRAWEZNIK]
  ]
  s.prism(plan, -0.2, 0.2 + PERON - 0.003, '#8d8a84', {top: PLYTY[0]!})
  const [cw, ch] = [0.155, 0.12]
  const [cols, rows] = [Math.round(long / cw), Math.max(1, Math.round((back - KRAWEZNIK - 0.07) / ch))]
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const [x, z] = [-h + (long * (c + 0.5)) / cols, KRAWEZNIK + 0.07 + ((back - KRAWEZNIK - 0.07) * (r + 0.5)) / rows]
      if (
        zatoka &&
        z - 0.06 < ZATOKA + 0.05 &&
        Math.abs(x) - 0.08 < h - dno - ((z - 0.06 - KRAWEZNIK) / (ZATOKA - KRAWEZNIK)) * (skos - dno) + 0.05
      )
        continue
      flat(
        s,
        x,
        PERON,
        z,
        long / cols - 0.007,
        (back - KRAWEZNIK - 0.07) / rows - 0.007,
        PLYTY[1 + ((r + c + (random() < 0.15 ? 1 : 0)) % 3)]!
      )
    }
  // Biały krawężnik i pas z wypustkami tam, gdzie się wsiada
  const line = zatoka
    ? plan.slice(2)
    : ([
        [h, KRAWEZNIK],
        [-h, KRAWEZNIK]
      ] as [number, number][])
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1]!, line[i]!]
    beam(s, [ax, PERON - 0.012, az + 0.016], [bx, PERON - 0.012, bz + 0.016], 0.032, 0.03, '#eeeae0')
  }
  const [z, wide] = zatoka ? [ZATOKA + 0.06, long - 2 * skos - 0.04] : [KRAWEZNIK + 0.052, long - 0.06]
  flat(s, 0, PERON + 0.001, z, wide, 0.026, '#f6c915')
  if (zatoka) {
    // Kostka w zatoce i żółty zygzak: tu stoi autobus, a nie „tylko na chwilkę"
    const y = 0.061
    const deep = ZATOKA - KRAWEZNIK
    const n = 5
    for (let r = 0; r < n; r++) {
      const [z0, z1] = [KRAWEZNIK + (deep * r) / n, KRAWEZNIK + (deep * (r + 1)) / n]
      const half = h - dno - ((r + 1) / n) * (skos - dno)
      const m = Math.round((half * 2) / 0.12)
      for (let c = 0; c < m; c++)
        flat(
          s,
          -half + ((c + 0.5) * half * 2) / m,
          y,
          (z0 + z1) / 2,
          (half * 2) / m - 0.005,
          z1 - z0 - 0.005,
          shade('#7d7a80', 0.88 + (hash(r, c, 5) % 6) * 0.035)
        )
    }
    const half = h - skos
    s.quad(
      [-h + dno, y - 0.002, KRAWEZNIK],
      [h - dno, y - 0.002, KRAWEZNIK],
      [half, y - 0.002, ZATOKA],
      [-half, y - 0.002, ZATOKA],
      '#55545c'
    )
    const zig = Math.max(4, Math.round(half * 2) * 4)
    for (let i = 0; i < zig; i++) {
      const [x0, x1] = [-half + (half * 2 * i) / zig, -half + (half * 2 * (i + 1)) / zig]
      const [za, zb] = i % 2 ? [ZATOKA - 0.05, KRAWEZNIK + 0.1] : [KRAWEZNIK + 0.1, ZATOKA - 0.05]
      beam(s, [x0, y + 0.0015, za], [x1, y + 0.0015, zb], 0.02, 0.002, '#f6c915')
    }
  }
  s.look()
}

const znak = (w: Work, x: number, z: number): void => {
  w.s.add(K.postBus(), x, w.top, z)
  w.lamps.push({x: x - 0.1, z: z - 0.1, r: 1.2, color: '#ffce86', power: 0.6})
}
const tablica = (w: Work, x: number, y: number, z: number, wide: number, h = 0.1): void => {
  w.boards.push({x, y, z, w: wide, h})
  for (const k of [-0.38, 0.38]) stick(w.s, [x + k * wide, y - h / 2, z], [x + k * wide, PERON, z], 0.008, STAL)
}
/** Ławeczka na szerokość chodnika */
const lawka = (w: Work, x: number, z: number, wide: number): void => {
  w.s.look({season: 'odsniezany'}).box(x, PERON + 0.085, z, wide, 0.012, 0.05, '#b07a42', {bottom: true})
  for (const k of [-0.36, 0.36]) w.s.box(x + k * wide, PERON, z, 0.012, 0.085, 0.03, STAL)
  w.s.look()
}

// --- Na samym chodniku ---

function slupek(w: Work): void {
  chodnik(w, 0.96, 0.5)
  znak(w, 0.34, 0.44)
  w.s.add(K.bin(), 0.2, PERON, 0.45, 0, 0.8)
  lawka(w, -0.18, 0.45, 0.3)
  tablica(w, -0.14, PERON + 0.42, 0.48, 0.42)
}

function naZadanieBus(w: Work): void {
  chodnik(w, 0.96, 0.5)
  naZadanie(w, 0.02, 0.44, 'POMACHAJ')
  znak(w, 0.38, 0.44)
  lawka(w, -0.28, 0.45, 0.26)
  tablica(w, -0.28, PERON + 0.42, 0.48, 0.32)
}

const REKLAMY = ['SERNIK', 'KRASNALE', 'KISIEL', 'GALOTY'] as const

function szklana(w: Work): void {
  chodnik(w, 0.96, 0.5)
  wiata(w, -0.12, 0.6, LIVERY[(w.v + 1) % 4]!, REKLAMY[w.v])
  znak(w, 0.41, 0.44)
  w.boards.push({x: -0.12, y: PERON + 0.655, z: 0.4, w: 0.52, h: 0.1})
  for (const k of [-0.18, 0.18]) stick(w.s, [-0.12 + k, PERON + 0.58, 0.4], [-0.12 + k, PERON + 0.61, 0.4], 0.006, STAL)
}

/** To, co stoi po drugiej stronie ulicy, gdy przystanek z budynkiem jest tylko po jednej */
export function naprzeciwko(w: Work, long: number): void {
  chodnik(w, long, 0.5)
  znak(w, long / 2 - 0.12, 0.44)
  if (long < 3) {
    lawka(w, -0.16, 0.45, 0.3)
    tablica(w, -0.14, PERON + 0.42, 0.48, 0.42)
    return
  }
  wiata(w, -0.3, 0.8, LIVERY[(w.v + 2) % 4]!, REKLAMY[(w.v + 1) % 4])
  w.s.add(K.bin(), 0.36, PERON, 0.45, 0, 0.8)
  tablica(w, 0.78, PERON + 0.42, 0.48, 0.46)
}

// --- Jedno pole w głąb ---

/** Prefabrykat z PKS-u: okrągłe okno, pasek z dawnych czasów i wyznania na ścianach */
function pks(w: Work): void {
  const {s, v} = w
  chodnik(w, 0.96, 1.3)
  const pas = ['#4f7fae', '#c4703a', '#5f9a6a', '#b0584a'][v]!
  const [x, z0, z1] = [-0.04, 0.72, 1.24]
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1]) {
    const px = x + k * 0.38
    // Bok ścięty jak żelazko, z okrągłym oknem
    const bok = [
      [z0 + 0.06, 0],
      [z1, 0],
      [z1, 0.6],
      [z0 - 0.08, 0.68]
    ] as const
    for (const dx of [-0.03, 0.03]) {
      const p = bok.map(([z, y]): Vec => [px + dx, PERON + y, z])
      if (dx > 0) s.quad(p[1]!, p[0]!, p[3]!, p[2]!, '#c9c2b4')
      else s.quad(p[0]!, p[1]!, p[2]!, p[3]!, '#c9c2b4')
    }
    s.quad(
      [px - 0.03, PERON, z0 + 0.06],
      [px - 0.03, PERON + 0.68, z0 - 0.08],
      [px + 0.03, PERON + 0.68, z0 - 0.08],
      [px + 0.03, PERON, z0 + 0.06],
      '#dcd5c8'
    )
    for (const side of [1, 3] as const) {
      const at = K.onWall(side, px + (side === 1 ? 0.03 : -0.03), PERON + 0.36, 0.96, 0.004)
      for (let i = 0; i < 10; i++) {
        const p = (j: number, r: number): Vec => at(Math.cos((j / 10) * Math.PI * 2) * r, Math.sin((j / 10) * Math.PI * 2) * r)
        s.quad(p(i, 0.115), p(i + 1, 0.115), p(i + 1, 0.09), p(i, 0.09), '#e8e1d3')
        s.as({gloss: 0.6}, q => q.tri(at(0, 0), p(i, 0.09), p(i + 1, 0.09), '#8fb9c4'))
      }
    }
  }
  s.box(x, PERON, z1, 0.8, 0.6, 0.05, '#c9c2b4')
  for (const side of [0, 2] as const) decal(s, side, x, PERON + 0.42, z1 + (side ? -0.025 : 0.025), 0.7, 0.09, pas, 0, 0.003)
  // Dach z trzech korytek
  for (let i = 0; i < 6; i++) {
    const [a, b] = [x - 0.44 + i * 0.1467, x - 0.44 + (i + 1) * 0.1467]
    const [ya, yb] = i % 2 ? [0.05, 0] : [0, 0.05]
    K.plat(
      s.look({season: 'zwykly'}),
      [a, PERON + 0.6 + ya, z1 + 0.05],
      [b, PERON + 0.6 + yb, z1 + 0.05],
      [b, PERON + 0.7 + yb, z0 - 0.18],
      [a, PERON + 0.7 + ya, z0 - 0.18],
      i % 2 ? '#b9b2a4' : '#a9a294',
      '#8d867a'
    )
  }
  s.look({season: 'odsniezany'}).box(x, PERON + 0.68, z0 - 0.18, 0.88, 0.06, 0.02, pas, {bottom: true})
  s.box(x, PERON + 0.1, 1.13, 0.66, 0.022, 0.13, '#b98a55', {bottom: true})
  for (const k of [-0.24, 0.24]) s.box(x + k, PERON, 1.13, 0.04, 0.1, 0.1, '#a9a294')
  write(s, 2, x + 0.05, PERON + 0.3, z1 - 0.025, ['KOCHAM ZOŚKĘ', 'WIDZEW? A CO TO', 'BYŁO NUDNO', 'KOCHAM ZOŚKĘ'][v]!, 0.05, '#a4392f', {
    fit: 0.54,
    lift: 0.005
  })
  s.look()
  K.wisi(w, x, PERON + 0.57, 0.6, 0.5, PERON + 0.7, 0.1)
  znak(w, 0.42, 0.56)
  w.s.add(K.tyre(), 0.42, PERON, 0.95, 0, 0.8)
  w.lamps.push({x, z: 0.8, r: 1.3, color: '#ffce86', power: 0.7})
  K.birds(w, 2, 0.8)
}

/** Pani Helena siedzi tu od otwarcia przystanku. Nikt nie wie, dokąd jedzie. */
function helena(w: Work): void {
  const {s, v} = w
  chodnik(w, 0.96, 1.34)
  const z = 0.98
  const c = ['#8a5fc0', '#3f8f7a', '#c4513a', '#3f6fa8'][v]!
  // Ławeczka z falbankami z kutego żelaza
  s.look({season: 'odsniezany'})
  for (const y of [0, 0.028, 0.056]) s.box(-0.02, PERON + 0.12, z - 0.05 + y, 0.72, 0.016, 0.024, '#c08a50', {bottom: true})
  for (const y of [0.19, 0.24, 0.29]) s.box(-0.02, PERON + y, z + 0.07, 0.72, 0.034, 0.014, '#c89458', {bottom: true})
  for (const k of [-1, 1]) {
    const x = -0.02 + k * 0.34
    s.tube(
      [
        [x, PERON, z - 0.07],
        [x, PERON + 0.12, z - 0.06],
        [x, PERON + 0.21, z - 0.08],
        [x, PERON + 0.21, z + 0.07]
      ],
      0.012,
      '#2c4a40',
      {sides: 4}
    )
    s.tube(
      [
        [x, PERON, z + 0.09],
        [x, PERON + 0.34, z + 0.085]
      ],
      0.012,
      '#2c4a40',
      {sides: 4}
    )
  }
  // Pani Helena
  const x = -0.16
  s.look({season: 'czysty'})
  s.lathe(
    x,
    PERON + 0.13,
    z - 0.01,
    [
      [0.105, 0],
      [0.115, 0.05],
      [0.095, 0.16],
      [0.05, 0.23],
      [0, 0.24]
    ],
    [c, c, shade(c, 1.12), shade(c, 1.12)],
    9
  )
  for (const k of [-1, 1]) {
    s.box(x + k * 0.045, PERON + 0.03, z - 0.115, 0.05, 0.11, 0.045, '#e8c4a4').box(
      x + k * 0.045,
      PERON,
      z - 0.13,
      0.055,
      0.035,
      0.085,
      '#5a3a2c'
    )
    s.tube(
      [
        [x + k * 0.09, PERON + 0.3, z],
        [x + k * 0.12, PERON + 0.22, z - 0.06],
        [x + k * 0.03, PERON + 0.2, z - 0.13]
      ],
      0.024,
      shade(c, 1.12),
      {sides: 5}
    )
  }
  s.ico(x, PERON + 0.44, z - 0.01, 0.095, ['#f0ccac', '#eac2a0'], {seed: 2, detail: 1})
  s.ico(x, PERON + 0.462, z + 0.008, 0.108, ['#f6c915', '#eeb82a', '#e8653a'], {seed: 4, squash: 0.95}).ico(
    x,
    PERON + 0.35,
    z - 0.075,
    0.03,
    '#f6c915',
    {seed: 1}
  )
  for (const k of [-1, 1])
    s.ico(x + k * 0.034, PERON + 0.45, z - 0.1, 0.012, '#26262e', {seed: 1}).ico(x + k * 0.05, PERON + 0.42, z - 0.092, 0.016, '#ef9f98', {
      seed: 2,
      squash: 0.7
    })
  s.ico(x, PERON + 0.43, z - 0.107, 0.014, '#e0a88a', {seed: 3})
  // Druty, sweter i kłębek, który ucieka od wtorku
  for (const k of [-1, 1]) stick(s, [x + k * 0.05, PERON + 0.19, z - 0.15], [x - k * 0.05, PERON + 0.27, z - 0.17], 0.005, '#d9dee5')
  s.box(x, PERON + 0.13, z - 0.15, 0.1, 0.06, 0.02, '#e8508a', {bottom: true})
  s.ico(0.2, PERON + 0.035, z - 0.24, 0.036, ['#e8508a', '#f07aa8'], {seed: 5})
  s.tube(
    [
      [0.2, PERON + 0.01, z - 0.24],
      [0.1, PERON + 0.006, z - 0.2],
      [0.02, PERON + 0.006, z - 0.26],
      [x + 0.04, PERON + 0.13, z - 0.16]
    ],
    0.004,
    '#e8508a',
    {sides: 3}
  )
  // Kot. Też wie.
  s.ico(0.2, PERON + 0.19, z, 0.062, ['#e8a24a', '#d98f38'], {seed: 1, squash: 0.95}).ico(0.2, PERON + 0.265, z - 0.035, 0.042, '#e8a24a', {
    seed: 2
  })
  for (const k of [-1, 1])
    s.cylinder(0.2 + k * 0.022, PERON + 0.295, z - 0.03, 0.014, 0.03, '#d98f38', {r2: 0, sides: 4}).ico(
      0.2 + k * 0.016,
      PERON + 0.27,
      z - 0.074,
      0.007,
      '#26262e'
    )
  s.tube(
    [
      [0.24, PERON + 0.15, z + 0.02],
      [0.31, PERON + 0.17, z],
      [0.32, PERON + 0.24, z - 0.02]
    ],
    0.014,
    '#d98f38',
    {sides: 4, r2: 0.008}
  )
  s.look()
  // Lipa zamiast dachu i skrzynki ze słonecznikami
  s.look({season: 'zwykly'}).tube(
    [
      [-0.38, PERON, 1.2],
      [-0.36, PERON + 0.5, 1.19],
      [-0.2, PERON + 0.86, 1.13]
    ],
    0.042,
    '#6f4a2c',
    {r2: 0.02, sides: 6}
  )
  s.look({season: 'lisc', sway: 0.12})
  s.ico(-0.2, PERON + 0.86, 1.13, 0.2, ['#6aa84a', '#5a9a45', '#7ab456'], {seed: v, jag: 0.14})
    .ico(0.06, PERON + 0.92, 1.14, 0.15, ['#6aa84a', '#7ab456'], {seed: v + 3, jag: 0.16})
    .ico(-0.3, PERON + 1.04, 1.16, 0.14, ['#7ab456', '#86bd60'], {seed: v + 5, jag: 0.16})
  s.look()
  for (const px of [0.2, 0.36]) {
    s.look({season: 'trawa', sway: 0.15})
      .cylinder(px, PERON, 1.26, 0.008, 0.36 + px * 0.2, '#5f8f42', {sides: 4})
      .ico(px + 0.02, PERON + 0.18, 1.26, 0.03, '#74a04a', {squash: 0.5})
    s.look({season: 'czysty', sway: 0.15})
      .barrel(px, PERON + 0.4 + px * 0.2, 1.245, 0.055, 0.012, '#f2b233', {along: 'z', sides: 9, cap: '#f6c915'})
      .barrel(px, PERON + 0.4 + px * 0.2, 1.24, 0.028, 0.016, '#6f4a2c', {along: 'z', sides: 7})
  }
  s.look()
  znak(w, 0.42, 0.62)
  K.posted(w, 0.2, PERON + 0.56, 1.32, 0.44, 0.11)
  w.lamps.push({x: -0.1, z: 0.8, r: 1.5, color: '#ffce86', power: 0.9})
  K.birds(w, 4, 0.8)
}

/** Truskawka wielkości garażu, z pestkami, przez które wpada światło */
function truskawka(w: Work): void {
  const {s, v} = w
  chodnik(w, 0.96, 1.42)
  const z = 0.97
  const [skin, dark] = (
    [
      ['#e23b3b', '#c42f34'],
      ['#e8485a', '#cc3348'],
      ['#e23b3b', '#c42f34'],
      ['#f2a03a', '#d98428']
    ] as const
  )[v]!
  const profil = [
    [0.2, 0],
    [0.33, 0.1],
    [0.42, 0.3],
    [0.45, 0.5],
    [0.4, 0.7],
    [0.24, 0.84],
    [0.05, 0.88]
  ] as const
  const n = 14
  s.look({season: 'odsniezany', gloss: 0.5})
  for (let k = 0; k < profil.length - 1; k++)
    for (let i = 0; i < n; i++) {
      // Wejście od strony jezdni
      const front = i === 3 || i === 4 || i === 2
      if (front && k < 3) continue
      const [[r0, y0], [r1, y1]] = [profil[k]!, profil[k + 1]!]
      const at = (j: number, r: number, y: number, inn = 0): Vec => {
        const a = (j / n) * Math.PI * 2
        return [Math.cos(a) * (r - inn), PERON + y, z - Math.sin(a) * (r - inn)]
      }
      s.quad(at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1), (i + k) % 2 ? skin : shade(skin, 1.06))
      s.quad(at(i + 1, r0, y0, 0.03), at(i, r0, y0, 0.03), at(i, r1, y1, 0.03), at(i + 1, r1, y1, 0.03), '#f7d9c8')
      if (k > 4 || (k + i) % 2) continue
      const a = ((i + 0.5) / n) * Math.PI * 2
      const [r, y] = [(r0 + r1) / 2 + 0.004, (y0 + y1) / 2]
      s.as({neon: 0.8, season: 'czysty'}, q =>
        q.ico(Math.cos(a) * r, PERON + y, z - Math.sin(a) * r, 0.024, '#ffe08a', {seed: i, squash: 1.5})
      )
    }
  // Framuga wejścia
  for (const i of [2, 5]) {
    const a = (i / n) * Math.PI * 2
    for (let k = 0; k < 3; k++) {
      const [[r0, y0], [r1, y1]] = [profil[k]!, profil[k + 1]!]
      beam(
        s,
        [Math.cos(a) * r0, PERON + y0, z - Math.sin(a) * r0],
        [Math.cos(a) * r1, PERON + y1, z - Math.sin(a) * r1],
        0.05,
        0.05,
        dark,
        {caps: true}
      )
    }
  }
  for (let i = 2; i < 5; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
    beam(
      s,
      [Math.cos(a) * 0.45, PERON + 0.5, z - Math.sin(a) * 0.45],
      [Math.cos(b) * 0.45, PERON + 0.5, z - Math.sin(b) * 0.45],
      0.05,
      0.05,
      dark,
      {caps: true}
    )
  }
  // Szypułka: beton, nie jeść
  s.look({season: 'odsniezany'})
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const side = (r: number, y: number, k: number): Vec => [cos * r - sin * k, PERON + y, z - sin * r - cos * k]
    const c = i % 2 ? '#4f9a4a' : '#5fae56'
    s.quad(side(0.06, 0.91, -0.06), side(0.06, 0.91, 0.06), side(0.26, 0.88, 0.07), side(0.26, 0.88, -0.07), c).quad(
      side(0.26, 0.88, -0.07),
      side(0.26, 0.88, 0.07),
      side(0.06, 0.91, 0.06),
      side(0.06, 0.91, -0.06),
      shade(c, 0.7)
    )
    s.tri(side(0.26, 0.88, -0.07), side(0.26, 0.88, 0.07), side(0.42, 0.75, 0), c).tri(
      side(0.26, 0.88, 0.07),
      side(0.26, 0.88, -0.07),
      side(0.42, 0.75, 0),
      shade(c, 0.7)
    )
  }
  s.tube(
    [
      [0, PERON + 0.88, z],
      [0.01, PERON + 1.0, z],
      [0.06, PERON + 1.08, z]
    ],
    0.035,
    '#4f9a4a',
    {sides: 6, r2: 0.026}
  )
  // Ławka w środku
  s.box(0, PERON + 0.09, z + 0.16, 0.44, 0.02, 0.13, '#f7f5ee', {bottom: true})
    .box(0, PERON, z + 0.16, 0.36, 0.09, 0.08, '#e8c4b4')
    .look()
  znak(w, 0.42, 0.5)
  K.posted(w, -0.02, PERON + 0.24, 1.4, 0.5, 0.11)
  w.lamps.push({x: 0, z: 0.7, r: 1.5, color: '#ffd0a0', power: 1.1})
  K.birds(w, 2, 0.8)
}

/** Betonowa muszla z epoki, w której każda wieś miała widok na kosmos */
function kosmiczny(w: Work): void {
  const {s, v} = w
  chodnik(w, 2.96, 1.4)
  const [beton, akcent, drugi] = (
    [
      ['#ece5d8', '#2f8fa8', '#f2b233'],
      ['#e8dccb', '#d8553a', '#f6c915'],
      ['#efe9df', '#7a5fc0', '#5fe0c8'],
      ['#e6e0d4', '#3f9a6a', '#f2a03a']
    ] as const
  )[v]!
  // Trzy łuki: środkowy sięga najwyżej i wychyla się nad jezdnię jak dziób rakiety
  const luk = (x: number, half: number, h: number, zf: number, zb: number): void => {
    const n = 12
    const at = (i: number, t: number): Vec => {
      const a = (i / n) * Math.PI
      const k = 1 - t * 0.42
      return [x + Math.cos(a) * half * k, PERON + Math.sin(a) ** 0.82 * h * (1 - t * 0.5), zf + (zb - zf) * t - (1 - t) * Math.sin(a) * 0.1]
    }
    for (let i = 0; i < n; i++)
      for (const [t0, t1] of [
        [0, 0.5],
        [0.5, 1]
      ] as const) {
        const [a, b, c, d] = [at(i, t0), at(i + 1, t0), at(i + 1, t1), at(i, t1)]
        s.look({season: 'zwykly'}).quad(d, c, b, a, i % 2 ? beton : shade(beton, 0.94))
        s.look({season: 'odsniezany'}).quad(a, b, c, d, i % 3 ? akcent : shade(akcent, 1.2))
      }
    for (let i = 0; i < n; i++) beam(s, at(i, 0), at(i + 1, 0), 0.05, 0.045, drugi, {caps: true})
    // Tył domyka mozaika z gwiazdami
    for (let i = 0; i < n; i++) {
      const [p, q]: Vec[] = [at(i, 1), at(i + 1, 1)]
      const c: Vec = [x, PERON, zb]
      s.tri(c, q!, p!, i % 2 ? '#24406b' : '#2b4c7d').tri(c, p!, q!, beton)
    }
    s.as({neon: 0.85, season: 'czysty'}, q => {
      for (let i = 0; i < 9; i++) {
        const [px, py] = [
          x + (((hash(i, h * 100, v) % 100) / 100) * 2 - 1) * half * 0.4,
          PERON + 0.12 + ((hash(i, 7, v) % 100) / 100) * h * 0.27
        ]
        q.ico(px, py, zb - 0.012, 0.012 + (i % 3) * 0.004, i % 3 ? '#fff6d8' : '#ffd25a', {seed: i})
      }
    })
  }
  luk(-0.9, 0.52, 0.72, 0.56, 1.28)
  luk(0.9, 0.52, 0.72, 0.56, 1.28)
  luk(0, 0.62, 1.12, 0.5, 1.3)
  s.look({season: 'odsniezany'})
  for (const [x, wide] of [
    [-0.9, 0.5],
    [0, 0.62],
    [0.9, 0.5]
  ] as const)
    s.bevel(x, PERON, 1.12, wide, 0.1, 0.16, beton, {r: 0.03, top: akcent})
  // Sputnik na maszcie, prosto z remizy
  s.tube(
    [
      [0, PERON + 0.98, 0.7],
      [0.03, PERON + 1.2, 0.72],
      [0.02, PERON + 1.36, 0.74]
    ],
    0.014,
    '#8d97a5',
    {sides: 5}
  )
  s.as({gloss: 1}, q => q.ico(0.02, PERON + 1.44, 0.74, 0.085, ['#d9dee5', '#c2c9d2', '#eef1f5'], {detail: 1}))
  for (const [dx, dz] of [
    [-0.2, 0.1],
    [-0.18, -0.12],
    [0.2, 0.1],
    [0.18, -0.12]
  ] as const)
    stick(s, [0.02, PERON + 1.45, 0.74], [0.02 + dx, PERON + 1.36, 0.74 + dz], 0.006, '#d9dee5')
  s.as({neon: 1, season: 'czysty'}, q => q.ico(0.02, PERON + 1.54, 0.74, 0.016, '#ff5a48'))
  s.look()
  znak(w, 1.38, 0.5)
  K.posted(w, 0.02, PERON + 0.5, 1.38, 0.62, 0.13)
  w.s.add(K.bin(), -1.38, PERON, 0.6).add(K.planter(), 1.32, PERON, 1.26)
  for (const x of [-0.9, 0, 0.9]) w.lamps.push({x, z: 0.8, r: 1.5, color: x ? '#ffd594' : '#bfe6ff', power: 1})
  K.birds(w, 4, 2.6)
}

// --- Z zatoką ---

function zatoczka(w: Work): void {
  chodnik(w, 2.96, 1.36, true)
  const c = LIVERY[(w.v + 1) % 4]!
  K.glassShelter(w, -0.3, 1.12, 1.0, c)
  w.boards.push({x: -0.3, y: PERON + 0.66, z: 1.0, w: 0.62, h: 0.13})
  w.s.add(K.screen(), 0.52, PERON, 1.02, 0, 1.05)
  set(w, K.timetable(), 0.82, 1.16)
  set(w, K.bin(), 0.36, 1.18)
  set(w, K.planter(), -1.2, 1.14)
  set(w, K.planter(), 1.24, 1.16)
  znak(w, 1.06, 0.92)
  K.lampAt(w, K.newLamp(), -1.04, 1.0)
  K.birds(w, 4, 2.4)
}

/** Kółko do zawracania, budka z zapiekankami i dyżurka, w której kierowca jest przez cztery minuty szczęśliwy */
function petelka(w: Work): void {
  const {s, v} = w
  const st = K.STYLES[v]!
  chodnik(w, 2.96, 2.37, true)
  // Bruk wokół klombu z zegarem słonecznym
  s.look({season: 'odsniezany'})
  disc(s, 0.62, PERON + 0.002, 1.78, 0.56, '#7d7a80', 18)
  for (let i = 0; i < 18; i++) {
    const [a, b] = [(i / 18) * Math.PI * 2, ((i + 0.86) / 18) * Math.PI * 2]
    for (const [r0, r1] of [
      [0.3, 0.42],
      [0.43, 0.55]
    ] as const) {
      const at = (t: number, r: number): Vec => [0.62 + Math.cos(t) * r, PERON + 0.0035, 1.78 - Math.sin(t) * r]
      s.quad(at(a, r0), at(a, r1), at(b, r1), at(b, r0), shade('#8f8c92', 0.88 + (hash(i, r0 * 100, v) % 6) * 0.04))
    }
  }
  s.cylinder(0.62, PERON, 1.78, 0.28, 0.07, '#d8d0c1', {sides: 14, top: '#5a4030'})
  K.flowers(s, 0.62, 1.78, 0.34, 0.34, PERON + 0.09, w.random)
  K.drzewko(s, 0.62, PERON + 0.07, 1.78, 0.9, v)
  set(w, K.snack(), -0.98, 1.3)
  K.stolik(s, -0.5, PERON, 1.16, '#d8433a')
  K.stolik(s, -1.24, PERON, 0.98, '#2f7f9a')
  w.lamps.push({x: -0.98, z: 1.0, r: 1.5, color: '#ffb765', power: 1.2})
  // Dyżurka z gankiem
  K.block(s, -0.84, 2.0, PERON, 0.9, 0.52, 0.56, st, false)
  K.tiled(s, -0.84, PERON + 0.52, 2.0, 1.02, 0.26, 0.7, st.roof, st.wall)
  for (const side of [0, 2] as const) {
    const zz = side ? 1.72 : 2.28
    K.pane(s, side, -1.08, PERON + 0.18, zz, 0.2, 0.2, st.trim, {bars: 2})
    K.door(s, side, -0.62, PERON, zz, 0.17, 0.4, st, false)
  }
  K.chimney(s, -1.12, PERON + 0.64, 2.06, 0.24)
  s.as({neon: 0.75, season: 'czysty'}, q =>
    write(q, 2, -0.84, PERON + 0.46, 1.72, 'DYŻURKA', 0.05, '#ffcf6a', {fit: 0.4, bold: 1.3, lift: 0.01})
  )
  // Kubek z kawą, z której jeszcze paruje
  s.look({season: 'odsniezany'})
    .box(-0.32, PERON, 2.0, 0.05, 0.15, 0.05, '#7a5638')
    .box(-0.32, PERON + 0.15, 2.0, 0.16, 0.015, 0.16, '#b07a42', {bottom: true})
    .cylinder(-0.32, PERON + 0.165, 2.0, 0.026, 0.05, '#fbf8ee', {sides: 7, top: '#5a3a2c'})
    .look()
  K.glassShelter(w, 0.34, 1.06, 0.66, LIVERY[(v + 2) % 4]!)
  w.boards.push({x: 0.34, y: PERON + 0.66, z: 0.96, w: 0.58, h: 0.12})
  znak(w, 1.02, 0.92)
  set(w, K.timetable(), 0.94, 1.12)
  set(w, K.bin(), -0.18, 1.1)
  K.lampAt(w, K.newLamp(), 1.34, 1.0)
  K.lampAt(w, K.oldLamp(), -0.2, 1.66)
  K.birds(w, 6, 2.4)
}

/** Zaparkowane auto z daleka: tyle, żeby było widać, że miejsca już nie ma */
function auto(s: Shape, x: number, z: number, c: string, back: boolean): void {
  const a = new Shape().look({season: 'zwykly', gloss: 0.6})
  a.bevel(0, 0.03, 0, 0.21, 0.095, 0.44, c, {r: 0.028, bottom: true}).bevel(0, 0.115, 0.02, 0.18, 0.085, 0.25, '#35506b', {r: 0.03, top: c})
  a.look({season: 'czysty'})
  for (const kx of [-0.095, 0.095])
    for (const kz of [-0.13, 0.13]) a.barrel(kx, 0.042, kz, 0.042, 0.035, '#26262e', {along: 'x', sides: 7, cap: '#8d97a5'})
  for (const kx of [-0.07, 0.07])
    a.box(kx, 0.07, -0.222, 0.035, 0.025, 0.01, '#fff2c8').box(kx, 0.075, 0.222, 0.035, 0.022, 0.01, '#d8322a')
  s.add(a.look(), x, PERON, z, back ? Math.PI : 0)
}

/** Parking z kompletem aut i jednym wolnym miejscem dla niepełnosprawnych ambicji */
function parkuj(w: Work): void {
  const {s, v} = w
  chodnik(w, 2.96, 2.37, true)
  s.look({season: 'odsniezany'}).box(0, 0, 1.94, 2.9, PERON + 0.003, 0.8, '#55585f', {top: '#5d6069'})
  for (let i = 0; i <= 9; i++) flat(s, -1.35 + i * 0.3, PERON + 0.005, 1.98, 0.016, 0.56, '#f3efe4')
  flat(s, 0, PERON + 0.005, 2.26, 2.72, 0.016, '#f3efe4')
  const KOLORY = ['#c4392f', '#e9e4d8', '#3f6fa8', '#8d97a5', '#e0a92e', '#2f5f4a', '#26262e', '#7fa8b8', '#b0584a'] as const
  const wolne = (v * 3 + 2) % 9
  for (let i = 0; i < 9; i++) {
    const x = -1.2 + i * 0.3
    if (i === wolne) {
      // Na wolnym miejscu stoi krzesło: zajęte
      s.look({season: 'odsniezany'})
        .box(x, PERON + 0.08, 1.96, 0.09, 0.012, 0.09, '#b07a42', {bottom: true})
        .box(x, PERON + 0.09, 2.0, 0.09, 0.1, 0.01, '#b07a42')
      for (const kx of [-0.038, 0.038])
        for (const kz of [-0.038, 0.038]) stick(s, [x + kx, PERON, 1.96 + kz], [x + kx, PERON + 0.08, 1.96 + kz], 0.005, '#7a5638')
      s.look()
      continue
    }
    auto(s, x + ((hash(i, v, 3) % 5) - 2) * 0.006, 1.97, KOLORY[(i * 4 + v) % 9]!, hash(i, v, 9) % 3 === 0)
  }
  // Wielkie P+R widać z obwodnicy
  s.look({season: 'odsniezany'})
  for (const k of [-0.2, 0.2]) s.box(1.12 + k, PERON, 1.36, 0.045, 1.0, 0.045, '#8d97a5')
  s.bevel(1.12, PERON + 0.78, 1.36, 0.62, 0.42, 0.07, '#2467b0', {r: 0.03, bottom: true})
  s.as({neon: 0.9, season: 'czysty'}, q => {
    for (const side of [0, 2] as const)
      write(q, side, 1.12, PERON + 0.99, 1.36 + (side ? -0.035 : 0.035), 'P+R', 0.24, '#fffaf0', {fit: 0.52, lift: 0.004, bold: 1.5})
  })
  // Szlaban, który ktoś kiedyś wziął na zderzak
  s.box(-1.38, PERON, 1.46, 0.07, 0.17, 0.07, '#e0a92e')
  for (let i = 0; i < 5; i++) {
    const at = (t: number): Vec => [-1.36 + t * 0.62, PERON + 0.15 + t * 0.32 + (t > 0.7 ? (t - 0.7) * -0.5 : 0), 1.46]
    beam(s, at(i / 5), at((i + 1) / 5), 0.02, 0.03, i % 2 ? '#d8322a' : '#fbf8ee', {caps: true})
  }
  s.look()
  K.glassShelter(w, -0.42, 1.08, 1.0, LIVERY[v]!)
  w.boards.push({x: -0.42, y: PERON + 0.66, z: 0.98, w: 0.62, h: 0.13})
  w.s.add(K.screen(), 0.36, PERON, 1.0, 0, 1.05)
  set(w, K.tickets(), 0.6, 1.14)
  set(w, K.bin(), 0.16, 1.12)
  znak(w, 1.02, 0.92)
  K.lampAt(w, K.newLamp(), -1.06, 1.0)
  K.lampAt(w, K.newLamp(), 1.4, 1.5)
  w.lamps.push({x: -0.6, z: 1.9, r: 1.8, color: '#fff0cc', power: 0.8}, {x: 0.6, z: 1.9, r: 1.8, color: '#fff0cc', power: 0.8})
  K.birds(w, 4, 2.4)
}

/** Szklana tuba na nóżkach: wsiada się na równe, a w kasowniku mieszka duch kanara */
function tuba(w: Work): void {
  const {s, v} = w
  chodnik(w, 2.96, 1.4)
  const c = ['#e0a92e', '#d8433a', '#3f9a6a', '#2f7f9a'][v]!
  const [z, R, y0] = [0.86, 0.36, PERON + 0.1]
  const [x0, x1] = [-1.15, 1.15]
  s.look({season: 'odsniezany'})
  s.box(0, y0 - 0.03, z, x1 - x0, 0.05, 0.56, '#6d7684', {top: '#a5a9b0', bottom: true})
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) s.box(-0.96 + i * 0.48, PERON, z + k * 0.2, 0.05, 0.08, 0.05, STAL)
  const n = 14
  const bays = 10
  // Dolna część tuby chowa się pod podłogą, od strony jezdni są dwie pary drzwi
  const at = (i: number, a: number, r = R): Vec => [x0 + ((x1 - x0) * i) / bays, y0 + 0.24 + Math.sin(a) * r, z + Math.cos(a) * r]
  const from = -0.72
  const to = Math.PI + 0.72
  for (let i = 0; i < bays; i++)
    for (let k = 0; k < n; k++) {
      const [a, b] = [from + ((to - from) * k) / n, from + ((to - from) * (k + 1)) / n]
      const drzwi = k > 8 && (i === 2 || i === 7)
      if (drzwi) continue
      const roof = k > 5 && k < 8
      const col = roof ? c : (i + k) % 2 ? '#a9d6e2' : '#bfe3ec'
      s.as({gloss: roof ? 0.4 : 1, season: roof ? 'zwykly' : 'odsniezany'}, q =>
        q
          .quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), col, roof ? 0 : 0.6)
          .quad(at(i, b), at(i + 1, b), at(i + 1, a), at(i, a), shade(col, 0.9), roof ? 0 : 0.6)
      )
    }
  for (let i = 0; i <= bays; i++)
    for (let k = 0; k < n; k++)
      beam(
        s,
        at(i, from + ((to - from) * k) / n, R + 0.008),
        at(i, from + ((to - from) * (k + 1)) / n, R + 0.008),
        i % bays ? 0.022 : 0.05,
        i % bays ? 0.018 : 0.035,
        i % bays ? '#eef1f5' : c
      )
  for (const i of [2, 7]) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / bays
    s.box(x, y0 - 0.02, z - 0.36, 0.22, 0.03, 0.16, '#f6c915', {bottom: true})
    s.as({neon: 1, season: 'czysty'}, q => q.box(x, y0 + 0.5, z - 0.29, 0.2, 0.02, 0.02, '#5fe0a0', {bottom: true}))
  }
  // Schodki i pochylnia, bramka i kanar w środku
  for (let i = 0; i < 3; i++) s.box(x0 - 0.05 - i * 0.05, PERON, z, 0.05, 0.09 - i * 0.03, 0.4, '#bdb9b0')
  beam(s, [x1, y0 - 0.005, z], [x1 + 0.28, PERON + 0.005, z], 0.4, 0.012, '#bdb9b0', {caps: true})
  s.box(x0 + 0.16, y0 + 0.02, z - 0.08, 0.05, 0.16, 0.08, '#d8433a')
  for (let i = 0; i < 3; i++)
    stick(
      s,
      [x0 + 0.16, y0 + 0.13, z - 0.04],
      [x0 + 0.16, y0 + 0.13 + Math.cos(i * 2.1) * 0.1, z + 0.02 + Math.sin(i * 2.1) * 0.08],
      0.007,
      '#d9dee5'
    )
  s.look()
  s.add(K.seat(), -0.36, y0 + 0.02, z + 0.12, 0, 0.9).add(K.seat(), 0.3, y0 + 0.02, z + 0.12, 0, 0.9)
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(0, y0 + 0.56, z, 1.9, 0.015, 0.04, '#fff0cc', {bottom: true}))
  K.wisi(w, 0, y0 + 0.45, z, 0.56, y0 + 0.56, 0.11)
  K.neon(w, 0, y0 + 0.74, z, 'TUBA', 0.14, 0.7, ['#ffb13d', '#ff7a5a', '#7fe0a8', '#7fd0f0'][v]!)
  znak(w, 1.42, 0.52)
  set(w, K.bin(), -1.38, 1.24)
  set(w, K.planter(), 0.4, 1.33)
  set(w, K.planter(), -0.4, 1.33)
  for (const x of [-0.8, 0, 0.8]) w.lamps.push({x, z: 0.62, r: 1.5, color: '#eaf6ff', power: 0.9})
  K.birds(w, 3, 2.6)
}

/** Łąka na dachu, pod dachem przesiadka */
function zielony(w: Work): void {
  const {s, v} = w
  const c = LIVERY[(v + 3) % 4]!
  chodnik(w, 4.96, 1.4, true)
  K.wave(w, -2.1, 2.1, 1.0, c, 4, 0.56, 1.37)
  for (const x of [-1.6, -0.7, 0.6, 1.5]) set(w, K.seat(), x, 1.08)
  for (const x of [-1.16, 1.06]) w.s.add(K.screen(), x, PERON, 1.04, 0, 1.1)
  set(w, K.vending(), 0.16, 1.2)
  set(w, K.tickets(), -0.26, 1.2)
  set(w, K.bikes(), 2.14, 1.22)
  set(w, K.timetable(), -2.02, 1.18)
  set(w, K.bin(), 0.98, 1.2)
  for (const x of [-1.4, 0, 1.4]) K.wisi(w, x, 0.88, 0.9, 0.6, 1.03)
  // Ule na dachu, bo pszczoły też dojeżdżają
  s.look({season: 'odsniezany'})
  for (const [x, col] of [
    [-1.0, '#f6c915'],
    [1.2, '#5fa8b4']
  ] as const) {
    s.box(x, 1.08, 1.1, 0.13, 0.12, 0.13, col, {top: '#f7f5ee'}).box(x, 1.2, 1.1, 0.16, 0.02, 0.16, '#8d97a5', {bottom: true})
    decal(s, 2, x, 1.11, 1.035, 0.06, 0.018, '#26262e', 0, 0.003)
  }
  s.look()
  znak(w, 1.98, 0.86)
  znak(w, -1.94, 0.86)
  set(w, K.planter(), -2.34, 1.2)
  K.birds(w, 7, 4.2)
}

/** Latający spodek na szklanym pierścieniu. Dyspozytor ma zielone uszy i nikt nie pyta. */
function spodek(w: Work): void {
  const {s, v} = w
  chodnik(w, 4.96, 3.37, true)
  const z = 2.12
  const c = ['#e8653a', '#2f8fa8', '#d9a12e', '#7a5fc0'][v]!
  const n = 24
  const ring = (i: number, r: number, y: number): Vec => [
    Math.cos((i / n) * Math.PI * 2) * r,
    PERON + y,
    z - Math.sin((i / n) * Math.PI * 2) * r
  ]
  s.look({season: 'odsniezany'})
  s.cylinder(0, PERON, z, 1.0, 0.07, '#6d7684', {sides: n})
  for (let i = 0; i < n; i++) {
    const wej = i % 6 === 0 || i % 6 === 5
    s.as({gloss: 1}, q =>
      q.quad(
        ring(i, 0.92, 0.07),
        ring(i + 1, 0.92, 0.07),
        ring(i + 1, 0.92, 0.62),
        ring(i, 0.92, 0.62),
        wej ? '#ffdf9c' : i % 2 ? '#8fc0d2' : '#a9d6e2',
        1
      )
    )
    beam(s, ring(i, 0.93, 0.05), ring(i, 0.93, 0.64), 0.03, 0.03, '#eef1f5')
  }
  // Spodek: spód, świecący rant z iluminatorami i kopuła
  s.look({season: 'odsniezany', gloss: 0.5})
  s.lathe(
    0,
    PERON + 0.6,
    z,
    [
      [0.9, 0],
      [1.16, 0.12],
      [1.24, 0.2]
    ],
    ['#c9ced6', '#aeb6c1'],
    n
  )
  s.look({season: 'zwykly', gloss: 0.4})
  s.lathe(
    0,
    PERON + 0.8,
    z,
    [
      [1.24, 0],
      [1.24, 0.05],
      [1.12, 0.13],
      [0.78, 0.26],
      [0.5, 0.33]
    ],
    [c, shade(c, 1.1), '#e8ecf0', '#d9dee5'],
    n
  )
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2
    s.as({neon: 1, season: 'czysty'}, q =>
      q.ico(Math.cos(a) * 1.21, PERON + 0.75, z - Math.sin(a) * 1.21, 0.03, i % 2 ? '#ffd25a' : '#7fe0f0', {seed: i, squash: 0.8})
    )
    if (i % 2) continue
    s.look({season: 'odsniezany'})
    beam(
      s,
      [Math.cos(a) * 1.1, PERON + 0.95, z - Math.sin(a) * 1.1],
      [Math.cos(a) * 0.52, PERON + 1.14, z - Math.sin(a) * 0.52],
      0.02,
      0.02,
      '#aeb6c1'
    )
  }
  s.as({gloss: 1, season: 'odsniezany'}, q =>
    q.lathe(
      0,
      PERON + 1.12,
      z,
      [
        [0.5, 0],
        [0.47, 0.16],
        [0.34, 0.32],
        [0.14, 0.41],
        [0, 0.42]
      ],
      ['#8fc0d2', '#a9d6e2', '#bfe3ec', '#d8eff5'],
      12
    )
  )
  s.look({season: 'odsniezany'}).cylinder(0, PERON + 1.1, z, 0.54, 0.05, '#eef1f5', {sides: 12})
  // Kosmita przy mikrofonie
  s.look({season: 'czysty'}).ico(0, PERON + 1.34, z - 0.3, 0.1, ['#7fc05a', '#8fd068'], {seed: 2, squash: 1.1})
  for (const k of [-1, 1])
    s.ico(k * 0.04, PERON + 1.36, z - 0.385, 0.03, '#26262e', {seed: 1, squash: 1.3}).tube(
      [
        [k * 0.05, PERON + 1.43, z - 0.3],
        [k * 0.09, PERON + 1.52, z - 0.3]
      ],
      0.008,
      '#7fc05a',
      {sides: 4}
    )
  s.look({season: 'odsniezany'}).cylinder(0, PERON + 1.54, z, 0.03, 0.34, '#8d97a5', {r2: 0.012, sides: 6})
  for (const y of [1.64, 1.72, 1.8]) s.cylinder(0, PERON + y, z, 0.07 - (y - 1.64) * 0.2, 0.012, '#d9dee5', {sides: 8})
  s.as({neon: 1, season: 'czysty'}, q => q.ico(0, PERON + 1.9, z, 0.03, '#ff5a48'))
  s.look({neon: 1, season: 'czysty'})
  for (const [side, zz] of [
    [2, z - 1.26],
    [0, z + 1.26]
  ] as const)
    write(s, side, 0, PERON + 0.84, zz, 'DWORZEC PKS', 0.15, '#fff6de', {fit: 1.3, bold: 1.35})
  s.look({season: 'odsniezany', neon: 0})
  for (const zz of [z - 1.25, z + 1.24]) s.box(0, PERON + 0.75, zz, 1.4, 0.18, 0.02, c, {bottom: true})
  s.look()
  // Stanowiska pod daszkami i plac z tyłu
  for (const k of [-1, 1]) {
    K.glassShelter(w, k * 1.72, 1.1, 0.78, c)
    w.boards.push({x: k * 1.72, y: PERON + 0.66, z: 1.0, w: 0.6, h: 0.13})
    set(w, K.timetable(), k * 1.2, 1.0)
    set(w, K.planter(), k * 2.26, 1.24)
    K.lampAt(w, K.newLamp(), k * 2.3, 0.96)
    K.drzewko(s, k * 1.7, PERON, 2.9, 0.9, v + k + 1)
    K.drzewko(s, k * 2.2, PERON, 2.0, 0.8, v + k + 3)
    s.add(K.bikes(), k * 1.0, PERON, 3.22)
    w.lamps.push({x: k * 1.6, z: 2.3, r: 2, color: '#dff3ff', power: 0.9})
  }
  set(w, K.snack(), -1.72, 2.36)
  for (const [x, zz] of [
    [-1.3, 2.84],
    [-2.1, 2.76]
  ] as const)
    K.stolik(s, x, PERON, zz, c)
  set(w, K.vending(), 0.66, 1.14)
  set(w, K.tickets(), -0.66, 1.14)
  set(w, K.bin(), 0.86, 0.96)
  set(w, K.seat(), 1.66, 2.36)
  znak(w, 1.9, 0.84)
  w.lamps.push(
    {x: 0, z: 0.9, r: 2.4, color: '#eaf6ff', power: 1.2},
    {x: 0, z: 3.2, r: 2, color: '#eaf6ff', power: 1},
    {x: -1.72, z: 2.0, r: 1.4, color: '#ffb765', power: 1.1}
  )
  K.birds(w, 9, 4.2)
}

export const AUTOBUS: Record<string, (w: Work) => void> = {
  'bus-1': slupek,
  'bus-zadanie': naZadanieBus,
  'bus-pks': pks,
  'bus-szklana': szklana,
  'bus-helena': helena,
  'bus-zatoka': zatoczka,
  'bus-petla': petelka,
  'bus-truskawka': truskawka,
  'bus-kosmos': kosmiczny,
  'bus-parking': parkuj,
  'bus-tuba': tuba,
  'bus-wezel': zielony,
  'bus-spodek': spodek
}
