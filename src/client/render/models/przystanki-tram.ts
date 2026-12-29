import {hash} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {GAUGE} from './rails.ts'
import {bin, PERON, post, screen, type Work} from './stations-czesci.ts'
import {beam, decal, flat, stick} from './tools.ts'

/**
 * Przystanki, które mieszczą się na samej ulicy: peron zabiera tylko chodnik, więc nikomu nie trzeba burzyć domu.
 * Tor biegnie wzdłuż X przez z = 0, peron leży po stronie +Z, a y = 0 to jezdnia.
 */

const OD = 0.275
const DO = 0.5

const LIVERY = ['#d8433a', '#e0a92e', '#2f7f9a', '#3f9a6a'] as const
const PLYTY = ['#c9c5bc', '#bdb9b0', '#d3cfc6'] as const
const STAL = '#39424e'

/** Jeden jest pojedynczym torem, `para` ma drugi tor obok, `drugi` to peron po jego stronie, a `wyspa` stoi między torem a pasami */
export type Waski = 'jeden' | 'para' | 'drugi' | 'wyspa'

function peron(w: Work, pola: number): void {
  const {s} = w
  const LONG = pola - 0.04
  s.look({season: 'odsniezany'})
  s.box(0, -0.2, (OD + DO) / 2, LONG, 0.2 + PERON - 0.003, DO - OD, '#8d8a84', {top: '#a5a199'})
  // Krawężnik peronowy, żółta linia i pas z wypustkami
  flat(s, 0, PERON, OD + 0.014, LONG - 0.006, 0.026, '#eeeae0')
  flat(s, 0, PERON + 0.001, OD + 0.04, LONG - 0.02, 0.018, '#f6c915')
  const n = 16 * pola
  for (let i = 0; i < n; i++) flat(s, -LONG / 2 + (LONG * (i + 0.5)) / n, PERON + 0.001, OD + 0.064, 0.03, 0.02, '#efe9dc')
  const cols = 8 * pola
  for (let i = 0; i < cols; i++)
    for (const [j, z] of [0.379, 0.459].entries())
      flat(
        s,
        -LONG / 2 + (LONG * (i + 0.5)) / cols,
        PERON + 0.0005,
        z,
        LONG / cols - 0.007,
        0.073,
        shade(PLYTY[(i + j) % 3]!, 0.95 + (hash(i, j, w.v) % 5) * 0.025)
      )
  // Rampy na chodnik, żeby wózek też wsiadł
  for (const k of [-1, 1])
    s.quad(
      [k * (LONG / 2), PERON - 0.002, k > 0 ? DO : 0.31],
      [k * 0.5, 0.056, k > 0 ? DO : 0.31],
      [k * 0.5, 0.056, k > 0 ? 0.31 : DO],
      [k * (LONG / 2), PERON - 0.002, k > 0 ? 0.31 : DO],
      '#b3afa6'
    )
  s.look()
}

/** Wiata bez głębokości: szyba stoi na krawężniku, a dach trzyma się na słowo honoru */
export function wiata(w: Work, x: number, wide: number, color: string, reklama = 'KAPCIE'): void {
  const {s} = w
  const back = 0.482
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1]) s.box(x + (k * wide) / 2, PERON, back, 0.02, 0.56, 0.02, STAL)
  s.as({gloss: 1}, q => {
    const n = Math.max(2, Math.round(wide / 0.18))
    for (let i = 0; i < n; i++)
      q.box(x - wide / 2 + (wide * (i + 0.5)) / n, PERON + 0.06, back, wide / n - 0.016, 0.42, 0.008, i % 2 ? '#a9d3e0' : '#98c6d6', {
        bottom: true
      })
  })
  // Boczna gablota: plakat świeci, a reklamuje to, czego i tak nikt nie potrzebuje
  s.box(x + wide / 2, PERON + 0.05, 0.425, 0.026, 0.42, 0.13, STAL, {bottom: true})
  s.as({neon: 0.6, season: 'czysty'}, q => {
    for (const side of [1, 3] as const)
      decal(q, side, x + wide / 2 + (side === 1 ? 0.013 : -0.013), PERON + 0.26, 0.425, 0.11, 0.37, color, 0, 0.004)
  })
  for (const side of [1, 3] as const)
    write(s, side, x + wide / 2 + (side === 1 ? 0.013 : -0.013), PERON + 0.33, 0.425, reklama, 0.034, '#fffaf0', {
      lift: 0.008,
      fit: 0.095,
      bold: 1.2
    })
  s.box(x, PERON + 0.56, 0.4, wide + 0.1, 0.028, 0.22, color, {top: shade(color, 1.12), bottom: true})
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, PERON + 0.547, 0.4, wide * 0.7, 0.012, 0.022, '#fff0cc', {bottom: true}))
  // Ławka na trzy osoby albo na jedną z zakupami
  s.box(x - wide * 0.1, PERON + 0.085, 0.452, wide * 0.6, 0.012, 0.045, '#b07a42', {bottom: true})
  for (const k of [-0.22, 0.05]) s.box(x + k * wide, PERON, 0.455, 0.012, 0.085, 0.03, STAL)
  s.look()
  w.lamps.push({x, z: 0.34, r: 1.5, color: '#ffe3b0', power: 0.85})
}

const tablica = (w: Work, x: number, y: number, z: number, wide: number, h = 0.1): void => {
  w.boards.push({x, y, z, w: wide, h})
  for (const k of [-0.38, 0.38]) stick(w.s, [x + k * wide, y - h / 2, z], [x + k * wide, PERON, z], 0.008, STAL)
}

const PLOT = '#d9a13a'

/** Wysepka w alei: płotek od strony aut i pachołek ze strzałką na każdym końcu. Zebrę maluje jezdnia, bo wie, ile ma pasów. */
function wysepka(w: Work, pola: number): void {
  const {s} = w
  const half = pola / 2
  const z = 0.49
  s.look({season: 'odsniezany'})
  // Płotek ma przerwę tam, gdzie zaczyna się zebra
  for (const [a, b] of [
    [0.04 - half, 0.14],
    [0.4, half - 0.04]
  ] as const) {
    for (const y of [0.09, 0.19]) stick(s, [a, PERON + y, z], [b, PERON + y, z], 0.007, PLOT)
    const n = Math.max(1, Math.round((b - a) / 0.15))
    for (let i = 0; i <= n; i++) stick(s, [a + ((b - a) * i) / n, PERON, z], [a + ((b - a) * i) / n, PERON + 0.2, z], 0.008, STAL)
  }
  for (const k of [-1, 1]) {
    const x = k * (half - 0.03)
    s.cylinder(x, PERON - 0.01, 0.38, 0.045, 0.16, '#f6c915', {r2: 0.038, sides: 8})
    s.cylinder(x, PERON + 0.15, 0.38, 0.012, 0.14, STAL, {sides: 5})
    for (const side of [1, 3] as const) {
      const face = x + (side === 1 ? 0.008 : -0.008)
      s.as({neon: 0.35, season: 'czysty'}, q => decal(q, side, face, PERON + 0.33, 0.38, 0.11, 0.11, '#2467b0', 0, 0.003))
      decal(s, side, face, PERON + 0.33, 0.38, 0.018, 0.075, '#f6f3ea', 0, 0.006)
    }
  }
  s.look()
}

/** Podniesiona jezdnia jak w Wiedniu: auto przejedzie po niej powoli, a pasażer wysiada na równe */
function jezdniaWiedenska(w: Work, mid = 0): void {
  const s = new Shape()
  s.look({season: 'odsniezany'})
  const up = 0.0342
  const cegla = ['#b5553f', '#a84c39', '#c0634a', '#9f4836'] as const
  const row = (from: number, to: number): void => {
    const cols = 13
    const rows = Math.max(1, Math.round((to - from) / 0.05))
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const wide = 0.86 / cols
        const deep = (to - from) / rows
        flat(s, -0.43 + wide * (i + 0.5), up, from + deep * (j + 0.5), wide - 0.005, deep - 0.005, cegla[hash(i, j, w.v + 3) & 3]!)
      }
  }
  row(-0.285, -GAUGE - 0.04)
  row(-GAUGE + 0.04, GAUGE - 0.04)
  row(GAUGE + 0.04, OD)
  // Zęby rekina: tu się zwalnia
  for (const k of [-1, 1])
    for (const z of [-0.24, -0.08, 0.08, 0.24]) {
      const [a, b, c]: Vec[] = [
        [k * 0.445, up + 0.001, z + 0.032 * k],
        [k * 0.445, up + 0.001, z - 0.032 * k],
        [k * 0.497, up + 0.001, z]
      ] as [Vec, Vec, Vec]
      s.tri(a!, b!, c!, '#f6f3ea').tri(b!, a!, c!, '#f6f3ea')
    }
  w.s.add(s, mid)
}

function slupek(w: Work): void {
  w.s.add(post(), 0.36, PERON, 0.45)
  w.s.add(bin(), 0.22, PERON, 0.455, 0, 0.8)
  tablica(w, -0.12, PERON + 0.42, 0.475, 0.44)
  w.lamps.push({x: 0.2, z: 0.34, r: 1.2, color: '#ffce86', power: 0.6})
}

function zWiata(w: Work): void {
  wiata(w, -0.1, 0.58, LIVERY[w.v]!)
  w.s.add(post(), 0.42, PERON, 0.45)
  w.s.add(bin(), 0.3, PERON, 0.455, 0, 0.8)
  w.boards.push({x: -0.1, y: PERON + 0.655, z: 0.4, w: 0.5, h: 0.1})
  for (const k of [-0.18, 0.18]) stick(w.s, [-0.1 + k, PERON + 0.58, 0.4], [-0.1 + k, PERON + 0.61, 0.4], 0.006, STAL)
}

function wiedenski(w: Work): void {
  const c = LIVERY[w.v]!
  wiata(w, -0.24, 0.4, c)
  wiata(w, 0.22, 0.3, c)
  w.s.add(screen(), -0.005, PERON, 0.44, 0, 0.86)
  w.boards.push({x: -0.24, y: PERON + 0.655, z: 0.4, w: 0.44, h: 0.1})
  for (const k of [-0.16, 0.16]) stick(w.s, [-0.24 + k, PERON + 0.58, 0.4], [-0.24 + k, PERON + 0.61, 0.4], 0.006, STAL)
  // Świecące pachołki przy krawędzi jezdni
  for (const x of [-0.46, 0.46]) {
    w.s.look({season: 'odsniezany'}).cylinder(x, PERON, 0.31, 0.014, 0.12, STAL, {sides: 6})
    w.s.as({neon: 1, season: 'czysty'}, q => q.cylinder(x, PERON + 0.12, 0.31, 0.015, 0.018, '#ffd25a', {sides: 6}))
  }
  w.s.look()
}

/** Daszek jak fala wzdłuż całego peronu, na słupach rozgałęzionych jak drzewa */
function fala(w: Work, color: string): void {
  const {s} = w
  const [x0, x1, n] = [-0.48, 0.48, 10]
  const [f, b] = [0.28, 0.505]
  const top = (x: number): number => 0.8 + Math.sin((x / 0.96) * Math.PI * 2) * 0.05
  s.look({season: 'odsniezany'})
  for (let i = 0; i < n; i++) {
    const [p, q] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
    const [yp, yq] = [top(p), top(q)]
    s.quad([p, yp + 0.03, b], [q, yq + 0.03, b], [q, yq + 0.03, f], [p, yp + 0.03, f], shade(color, i % 2 ? 1.1 : 1.02))
    s.quad([p, yp, f], [q, yq, f], [q, yq, b], [p, yp, b], i % 2 ? '#e9dcc0' : '#dccdae')
    s.quad([p, yp, f], [p, yp + 0.03, f], [q, yq + 0.03, f], [q, yq, f], shade(color, 0.85))
    s.quad([q, yq, b], [q, yq + 0.03, b], [p, yp + 0.03, b], [p, yp, b], shade(color, 0.85))
    if (i % 3 === 1)
      s.as({neon: 0.9, season: 'czysty'}, o => o.box((p + q) / 2, (yp + yq) / 2 - 0.014, 0.4, 0.07, 0.01, 0.02, '#fff0cc', {bottom: true}))
  }
  for (const x of [-0.32, 0.32]) {
    s.cylinder(x, PERON, 0.46, 0.017, 0.46, '#f3efe4', {sides: 6})
    for (const k of [-0.13, 0.13]) stick(s, [x, PERON + 0.44, 0.46], [x + k, top(x + k), 0.4], 0.009, '#f3efe4')
    w.lamps.push({x, z: 0.32, r: 1.4, color: '#ffe3b0', power: 0.75})
  }
  s.look()
}

function wezel(w: Work): void {
  fala(w, LIVERY[w.v]!)
  w.s.add(screen(), -0.2, PERON, 0.44, 0, 0.8).add(screen(), 0.35, PERON, 0.44, 0, 0.8)
  w.s.add(post(), -0.44, PERON, 0.44, 0, 0.9).add(bin(), 0.2, PERON, 0.46, 0, 0.8)
  w.s.look({season: 'odsniezany'})
  for (const x of [-0.02, 0.2]) w.s.box(x, PERON + 0.085, 0.46, 0.17, 0.012, 0.045, '#b07a42', {bottom: true})
  w.s.look()
  w.boards.push({x: 0, y: 0.95, z: 0.4, w: 0.58, h: 0.13})
  for (const k of [-0.22, 0.22]) stick(w.s, [k, 0.84, 0.4], [k, 0.9, 0.4], 0.007, STAL)
}

const WITRAZ = ['#e8433a', '#f08a2c', '#f6c915', '#7fb83f', '#2f9f8a', '#3f8fd0', '#7a5fc0', '#e0508f'] as const

/** Jednorożec na dachu, pozłacany z budżetu na nierówne chodniki */
function jednorozec(s: Shape, x: number, y: number, z: number): void {
  s.look({season: 'odsniezany', gloss: 0.8})
  const zloto = ['#e8bd4a', '#d8a936', '#f3cf68']
  s.ico(x, y + 0.16, z, 0.07, zloto, {seed: 1, squash: 0.75})
  s.ico(x + 0.06, y + 0.17, z, 0.055, zloto, {seed: 2, squash: 0.8})
  beam(s, [x + 0.08, y + 0.18, z], [x + 0.13, y + 0.28, z], 0.034, 0.03, zloto[0]!)
  s.ico(x + 0.155, y + 0.285, z, 0.036, zloto, {seed: 3, squash: 0.75})
  for (const [px, pz, lean] of [
    [-0.05, 0.025, -0.02],
    [-0.04, -0.025, 0],
    [0.07, 0.025, 0.06],
    [0.08, -0.025, 0]
  ] as const)
    stick(s, [x + px, y + 0.14, z + pz], [x + px + lean, y, z + pz], 0.01, zloto[1]!)
  s.as({neon: 0.7}, q => q.cylinder(x + 0.165, y + 0.31, z, 0.009, 0.1, '#fff2c8', {r2: 0, sides: 5}))
  for (const [i, c] of (['#e8508a', '#7a5fc0', '#3f8fd0'] as const).entries()) {
    stick(s, [x + 0.12 - i * 0.02, y + 0.3 - i * 0.03, z], [x + 0.07 - i * 0.02, y + 0.27 - i * 0.035, z], 0.013, c)
    stick(s, [x - 0.06, y + 0.17, z], [x - 0.12, y + 0.08 + i * 0.02, z + (i - 1) * 0.015], 0.009, c)
  }
  s.look()
}

/** Wielki witraż nad torami. Stoi na białych drzewach i nocą świeci jak kalejdoskop. */
function witraz(w: Work, od: number, half: number): void {
  const {s} = w
  const [nx, nz] = [half > 1 ? 16 : 6, od < -1 ? 10 : 6]
  const mid = (od + DO) / 2
  const deep = (DO - od) / 2
  const at = (i: number, j: number): Vec => {
    const [u, v] = [(i / nx) * 2 - 1, (j / nz) * 2 - 1]
    return [u * half, 1.46 + 0.36 * (1 - v * v) + 0.1 * Math.cos(u * Math.PI * 2) - 0.05 * u * u, mid + v * deep]
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      const color = WITRAZ[(i + j * 3 + (hash(i, j, 5) & 1)) % WITRAZ.length]!
      s.look({season: 'czysty', gloss: 0.9, neon: 0.42})
      if ((i + j) & 1) s.tri(d, c, b, color).tri(d, b, a, shade(color, 1.18))
      else s.tri(d, c, a, shade(color, 1.12)).tri(c, b, a, color)
      s.look({season: 'czysty', neon: 0.3})
      const low = (p: Vec): Vec => [p[0], p[1] - 0.012, p[2]]
      s.quad(low(a), low(b), low(c), low(d), shade(color, 0.85))
    }
  s.look({season: 'odsniezany'})
  for (let i = 0; i <= nx; i += 2) for (let j = 0; j < nz; j++) stick(s, at(i, j), at(i, j + 1), 0.011, '#f7f5ee')
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) stick(s, at(i, j), at(i + 1, j), j % nz ? 0.007 : 0.014, '#f7f5ee')
  // Białe drzewa po obu stronach torów
  for (const z of [0.455, od + 0.045])
    for (const x of half > 1 ? [-1.02, 0, 1.02] : [-0.2, 0.2]) {
      s.cylinder(x, 0.05, z, 0.034, 0.82, '#f7f5ee', {r2: 0.022, sides: 7})
      for (const [px, pj] of [
        [-0.26, 0],
        [0.26, 0],
        [-0.14, 1],
        [0.14, 1]
      ] as const) {
        const j = z > mid ? nz - pj * 2 : pj * 2
        const p = at(((x + px) / half / 2 + 0.5) * nx, j)
        s.tube([[x, 0.84, z], [x + px * 0.4, 1.12, z + (p[2] - z) * 0.3], p], 0.018, '#f7f5ee', {sides: 5, r2: 0.009})
      }
      w.lamps.push({
        x,
        z: z > mid ? 0.2 : od + 0.3,
        r: 2.1,
        color: ['#ffb0d0', '#b0d8ff', '#ffe08a', '#b8f0c0'][w.lamps.length & 3]!,
        power: 1
      })
    }
  jednorozec(s, 0, at(nx / 2, nz / 2)[1], mid)
  s.look({neon: 1, season: 'czysty'})
  for (const [side, z] of [
    [0, DO + 0.004],
    [2, od - 0.004]
  ] as const)
    write(s, side, 0, 1.4, z, 'STAJNIA JEDNOROŻCÓW', half > 1 ? 0.13 : 0.1, '#ff8fc4', {fit: half * 1.7, bold: 1.3})
  s.look()
}

function stajnia(w: Work): void {
  w.s.add(screen(), -0.12, PERON, 0.44, 0, 0.86).add(bin(), 0.28, PERON, 0.46, 0, 0.8).add(post(), 0.16, PERON, 0.45, 0, 0.9)
  w.s.look({season: 'odsniezany'})
  for (const x of [-0.28, 0.04]) w.s.box(x, PERON + 0.085, 0.462, 0.17, 0.012, 0.045, '#b07a42', {bottom: true})
  w.s.look()
  w.boards.push({x: 0, y: 0.82, z: 0.44, w: 0.66, h: 0.13})
  for (const k of [-0.24, 0.24]) stick(w.s, [k, 0.88, 0.44], [k, 1.42, 0.44], 0.006, STAL)
}

/** Czerwony grzybek na słupku. Kto go wciśnie, tego tramwaj zauważy. */
export function naZadanie(w: Work, x: number, z: number, napis: string): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  s.cylinder(x, top, z, 0.03, 0.04, STAL, {sides: 7})
  s.box(x, top + 0.03, z, 0.05, 0.3, 0.05, '#f6c915')
  for (const y of [0.1, 0.18, 0.26]) s.box(x, top + y, z, 0.053, 0.035, 0.053, '#23262e', {bottom: true})
  s.cylinder(x, top + 0.33, z, 0.036, 0.018, STAL, {sides: 8})
  s.as({neon: 0.7, gloss: 0.8, season: 'czysty'}, q =>
    q.lathe(
      x,
      top + 0.348,
      z,
      [
        [0.034, 0],
        [0.032, 0.014],
        [0.018, 0.028],
        [0, 0.032]
      ],
      '#ff3b30',
      8
    )
  )
  s.bevel(x, top + 0.42, z, 0.23, 0.12, 0.02, '#23262e', {r: 0.008, bottom: true})
  for (const k of [-0.09, 0.09]) stick(s, [x + k, top + 0.3, z], [x + k, top + 0.43, z], 0.006, STAL)
  for (const side of [0, 2] as const)
    s.as({neon: 0.8, season: 'czysty'}, q =>
      write(q, side, x, top + 0.48, z + (side ? -0.01 : 0.01), napis, 0.05, '#ffd25a', {fit: 0.19, lift: 0.004, bold: 1.2})
    )
  s.look()
}

function machajTramwajowi(w: Work): void {
  naZadanie(w, 0.1, 0.45, 'NACIŚNIJ')
  w.s.add(post(), 0.38, PERON, 0.45).add(bin(), -0.42, PERON, 0.455, 0, 0.8)
  tablica(w, -0.2, PERON + 0.42, 0.478, 0.36)
  w.s.look({season: 'odsniezany'})
  // Parkowa ławka na jedną osobę i jeden żal
  w.s.box(-0.2, PERON + 0.085, 0.46, 0.22, 0.012, 0.045, '#b07a42', {bottom: true})
  for (const k of [-0.08, 0.08]) w.s.box(-0.2 + k, PERON, 0.46, 0.012, 0.085, 0.03, STAL)
  w.s.look()
  w.lamps.push({x: 0.1, z: 0.34, r: 1.3, color: '#ffce86', power: 0.7})
}

/** Trzy pola peronu: dwie wiaty, tablice i płotek, za którym jadą auta */
function dluga(w: Work): void {
  const c = LIVERY[w.v]!
  wiata(w, -0.92, 0.62, c)
  wiata(w, 0.86, 0.62, c)
  w.s.add(screen(), -0.36, PERON, 0.445, 0, 0.9).add(screen(), 1.34, PERON, 0.445, 0, 0.9)
  w.s.add(post(), -1.4, PERON, 0.45).add(bin(), -0.5, PERON, 0.46, 0, 0.8).add(bin(), 0.44, PERON, 0.46, 0, 0.8)
  for (const x of [-0.92, 0.86]) {
    w.boards.push({x, y: PERON + 0.665, z: 0.4, w: 0.6, h: 0.12})
    for (const k of [-0.2, 0.2]) stick(w.s, [x + k, PERON + 0.58, 0.4], [x + k, PERON + 0.61, 0.4], 0.006, STAL)
  }
  w.s.look({season: 'odsniezany'})
  // Świecące pachołki prowadzą wzdłuż krawędzi
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) {
    w.s.cylinder(x, PERON, 0.302, 0.012, 0.07, STAL, {sides: 6})
    w.s.as({neon: 1, season: 'czysty'}, q => q.cylinder(x, PERON + 0.07, 0.302, 0.013, 0.014, '#ffd25a', {sides: 6}))
  }
  w.s.look()
}

/** Szklane zejście do podziemia; `k` mówi, w którą stronę się schodzi */
function zejscie(w: Work, x: number, k: 1 | -1, color: string): void {
  const {s} = w
  const [long, z0, z1] = [0.92, 0.312, 0.488]
  const mid = (z0 + z1) / 2
  const end = x + (k * long) / 2
  s.look({season: 'odsniezany'})
  s.box(x, PERON, z1, long, 0.12, 0.018, '#b9b3a8').box(x, PERON, z0, long, 0.12, 0.018, '#b9b3a8')
  // W głębi świeci, bo tam zawsze jest dzień
  for (let i = 0; i < 6; i++) {
    const t = i / 6
    s.as({neon: 0.55, season: 'czysty'}, q =>
      flat(q, x - k * (long / 2 - 0.08 - t * 0.62), PERON + 0.012 - t * 0.008, mid, 0.05, z1 - z0 - 0.03, shade('#ffdf9c', 1 - t * 0.5))
    )
    flat(s, x - k * (long / 2 - 0.13 - t * 0.62), PERON + 0.008, mid, 0.05, z1 - z0 - 0.03, shade('#4a4e59', 1 - t * 0.4))
  }
  // Dach opada razem ze schodami
  const h = (px: number): number => PERON + 0.62 - 0.32 * (0.5 + ((px - x) * k) / long)
  const n = 5
  for (let i = 0; i < n; i++) {
    const [a, b] = [x - long / 2 + (long * i) / n, x - long / 2 + (long * (i + 1)) / n]
    const [ya, yb] = [h(a), h(b)]
    s.as({gloss: 0.95, neon: 0.12}, q => {
      const c = i % 2 ? '#a9d3e0' : '#98c6d6'
      q.quad([a, ya, z1], [b, yb, z1], [b, yb, z0], [a, ya, z0], c).quad(
        [a, ya - 0.01, z0],
        [b, yb - 0.01, z0],
        [b, yb - 0.01, z1],
        [a, ya - 0.01, z1],
        shade(c, 0.8)
      )
      for (const [z, side] of [
        [z1, 1],
        [z0, -1]
      ] as const) {
        const p: Vec[] = [
          [a, PERON + 0.12, z],
          [b, PERON + 0.12, z],
          [b, yb, z],
          [a, ya, z]
        ]
        q.quad(p[0]!, p[1]!, p[2]!, p[3]!, side > 0 ? c : shade(c, 0.9)).quad(p[3]!, p[2]!, p[1]!, p[0]!, side > 0 ? shade(c, 0.9) : c)
      }
    })
    for (const z of [z0, z1]) stick(s, [a, PERON + 0.1, z], [a, ya, z], 0.008, STAL)
  }
  for (const z of [z0, z1]) beam(s, [x - long / 2, h(x - long / 2), z], [x + long / 2, h(x + long / 2), z], 0.016, 0.022, color)
  s.box(end - k * 0.01, PERON, mid, 0.02, h(end) - PERON, z1 - z0, color)
  const gate = x - (k * long) / 2
  s.box(gate, h(gate) - 0.02, mid, 0.05, 0.09, z1 - z0 + 0.02, color, {bottom: true})
  for (const side of [1, 3] as const) {
    const face = gate + (side === 1 ? 0.025 : -0.025)
    s.as({neon: 0.9, season: 'czysty'}, q =>
      write(q, side, face, h(gate) + 0.026, mid, 'TUNEL', 0.05, '#fff2c8', {fit: 0.15, lift: 0.004, bold: 1.3})
    )
  }
  w.lamps.push({x: gate - k * 0.12, z: 0.36, r: 1.5, color: '#ffdf9c', power: 1})
  s.look()
}

function podPlacem(w: Work): void {
  const {s} = w
  const c = LIVERY[(w.v + 2) % 4]!
  zejscie(w, -0.82, 1, c)
  zejscie(w, 0.82, -1, c)
  // Świetliki w chodniku: z dołu widać buty
  s.as({neon: 0.6, season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++) flat(q, -0.24 + i * 0.12, PERON + 0.004, 0.44, 0.08, 0.06, i % 2 ? '#ffe9b0' : '#bfe6f2')
  })
  // Słup, który widać z drugiego końca alei
  s.look({season: 'odsniezany'}).box(0, PERON, 0.47, 0.05, 0.95, 0.035, STAL)
  s.bevel(0, PERON + 0.72, 0.47, 0.24, 0.24, 0.04, c, {r: 0.02, bottom: true})
  for (const side of [0, 2] as const)
    s.as({neon: 1, season: 'czysty'}, q =>
      write(q, side, 0, PERON + 0.84, 0.47 + (side ? -0.02 : 0.02), 'T', 0.18, '#fffaf0', {lift: 0.004, bold: 1.6})
    )
  s.look()
  w.boards.push({x: 0, y: PERON + 0.58, z: 0.47, w: 0.56, h: 0.13})
  w.s.add(bin(), 0.22, PERON, 0.46, 0, 0.8)
}

function wielkaStajnia(w: Work): void {
  stajnia(w)
  for (const k of [-1, 1]) {
    w.s.add(screen(), k * 1.24, PERON, 0.44, 0, 0.86)
    w.s.look({season: 'odsniezany'})
    for (const x of [0.62, 0.86]) w.s.box(k * x, PERON + 0.085, 0.462, 0.2, 0.012, 0.045, '#b07a42', {bottom: true})
    for (const x of [0.54, 0.7, 0.78, 0.94]) w.s.box(k * x, PERON, 0.462, 0.012, 0.085, 0.03, STAL)
    w.s.look()
  }
}

/** Co stoi na wąskim peronie i czy jezdnia obok podnosi się do jego wysokości */
const WYPOSAZENIE: Record<string, {wieden?: true; co: (w: Work) => void}> = {
  'tram-1': {co: slupek},
  'tram-2': {co: zWiata},
  'tram-3': {wieden: true, co: wiedenski},
  'tram-4': {wieden: true, co: wezel},
  'tram-5': {wieden: true, co: stajnia},
  'tram-zadanie': {co: machajTramwajowi},
  'tram-wiata': {co: zWiata},
  'tram-wieden': {wieden: true, co: wiedenski},
  'tram-wysepka': {co: dluga},
  'tram-podplacem': {co: podPlacem},
  'tram-jednorozce': {wieden: true, co: wielkaStajnia}
}

/** Przystanek z budynkiem po drugiej stronie torów ma zwykły peron: słupek albo dwie wiaty, zależnie od długości */
export function waskiPrzystanek(w: Work, id: string, pola: number, kind: Waski): void {
  const {wieden, co} = WYPOSAZENIE[id] ?? {co: pola < 3 ? slupek : dluga}
  // Pod wysepką nie ma jezdni, więc nie ma czego podnosić
  if (kind === 'wyspa') wysepka(w, pola)
  else if (wieden) for (let i = 0; i < pola; i++) jezdniaWiedenska(w, i - (pola >> 1))
  peron(w, pola)
  co(w)
  // Dach nad torami jest jeden, nawet gdy perony są dwa
  if (kind !== 'drugi' && (co === stajnia || co === wielkaStajnia)) witraz(w, kind === 'para' ? -1.5 : -0.5, pola / 2 - 0.02)
}
