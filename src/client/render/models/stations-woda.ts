import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import * as K from './stations-czesci.ts'
import {beam, C, decal, disc, flat, stick, turned} from './tools.ts'

/**
 * Przystanie promów i statków. Pomost leży na wodzie między z = -0.5 a 0.5, a za nim zaczyna się ląd. Środkowym pasem
 * (|x| < 0.5) idzie się i jedzie na pokład, więc nic na nim nie stoi, a nad nim wolno wisieć dopiero powyżej głowy i dachu busa.
 */

/** Wierzch nabrzeża po bokach; środkowy pas leży prawie na ziemi, bo jeżdżą po nim auta */
export const NABRZEZE = 0.045
const PAS = 0.012
const DESKI = 0.03
const DNO = -0.75
const ASFALT = '#5f616c'
const ZOLTY = '#f6c915'
const STAL = '#39424e'
const {set, posted, lampAt} = K
type Work = K.Work

const DREWNO = ['#8a6238', '#b98a55', '#c79a63', '#ad7f4b'] as const
const BETON = ['#a5a199', '#c9c5bc', '#bdb9b0', '#d3cfc6'] as const

// --- Wspólne części ---

/** Nabrzeże: ściana z kamienia od wody i płyty na wierzchu */
export function bruk(w: Work, x0: number, x1: number, z0: number, z1: number, tony: readonly string[], y = NABRZEZE): void {
  const {s, random} = w
  s.look({season: 'odsniezany'})
  s.box((x0 + x1) / 2, -0.42, (z0 + z1) / 2, x1 - x0, 0.42 + y - 0.003, z1 - z0, shade(tony[0]!, 0.86), {top: tony[0]!})
  const [n, m] = [Math.max(1, Math.round((x1 - x0) / 0.25)), Math.max(1, Math.round((z1 - z0) / 0.25))]
  const [dx, dz] = [(x1 - x0) / n, (z1 - z0) / m]
  for (let r = 0; r < m; r++)
    for (let c = 0; c < n; c++) {
      const ton = tony[1 + ((r + c + (random() < 0.2 ? 1 : 0)) % (tony.length - 1))]!
      flat(s, x0 + dx * (c + 0.5), y, z0 + dz * (r + 0.5), dx - 0.008, dz - 0.008, ton)
    }
  s.look()
}

/** Boki nabrzeża po obu stronach przejścia */
export function boki(w: Work, long: number, deep: number, tony: readonly string[]): void {
  if (long < 2) return
  for (const m of [-1, 1]) bruk(w, m < 0 ? -long / 2 : 0.5, m < 0 ? -0.5 : long / 2, 0.5, deep + 0.5, tony)
  // Belka odbojowa i opony wzdłuż wody
  w.s.look({season: 'odsniezany'})
  for (const m of [-1, 1]) {
    w.s.box((m * (long / 2 + 0.5)) / 2, NABRZEZE - 0.02, 0.53, long / 2 - 0.5, 0.05, 0.05, '#6f4a2c')
    for (let x = 0.8; x < long / 2; x += 0.6) w.s.add(turned(K.tyre(), Math.PI / 2), m * x, -0.09, 0.49, 0, 0.6)
  }
  w.s.look()
}

/** Pale wbite w dno, z czapką z mewiego punktu widzenia idealną */
function pal(s: Shape, x: number, z: number, top: number, color = '#5a3a24', r = 0.042): void {
  s.cylinder(x, DNO, z, r, top - DNO, color, {sides: 6, top: '#d8c8a0'})
}

/** Pomost z desek na palach */
function deski(w: Work, half: number, o: {jasne?: boolean; dziury?: boolean} = {}): void {
  const {s, random} = w
  s.look({season: 'odsniezany'})
  const tony = o.jasne ? ['#cfc7b8', '#f3eee2', '#e9e3d5', '#f7f3ea'] : DREWNO
  for (const m of [-1, 1]) {
    s.box(m * (half - 0.07), DESKI - 0.1, 0, 0.06, 0.075, 0.98, shade(tony[0]!, 0.8), {bottom: true})
    for (const z of [-0.44, 0, 0.42]) pal(s, m * (half - 0.03), z, z < 0.4 ? 0.13 : DESKI - 0.02, o.jasne ? '#e9e3d5' : '#5a3a24')
  }
  const n = 13
  for (let i = 0; i < n; i++) {
    const z = -0.5 + (i + 0.5) / n
    const luz = o.dziury && random() < 0.25 ? 0.02 : 0
    s.box(luz, DESKI - 0.026, z, half * 2 - luz * 2, 0.026, 1 / n - 0.012, tony[1 + Math.floor(random() * 3)]!, {bottom: true})
  }
  s.look()
}

/** Rampa dla aut: blacha z żółtymi krawędziami, a pod nią beton schodzący w wodę */
export function rampa(w: Work, beton = '#9d958a'): void {
  const {s} = w
  s.look({season: 'odsniezany'})
  s.quad([-0.5, 0.0, 0.5], [0.5, 0.0, 0.5], [0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], shade(beton, 0.8))
  for (const m of [-1, 1]) {
    s.box(m * 0.47, DESKI - 0.09, 0, 0.05, 0.09, 0.98, STAL, {bottom: true})
    s.box(m * 0.47, DESKI, 0, 0.05, 0.012, 0.98, ZOLTY)
    pal(s, m * 0.45, -0.42, 0.2, '#4d5566', 0.05)
    s.cylinder(m * 0.45, 0.2, -0.42, 0.056, 0.03, '#d8322a', {sides: 6})
  }
  s.box(0, DESKI - 0.03, 0, 0.9, 0.028, 0.98, '#7b808c', {bottom: true})
  for (let i = 0; i < 9; i++) flat(s, 0, DESKI + 0.0015, -0.42 + i * 0.105, 0.8, 0.02, i % 2 ? '#8f95a2' : '#6a6f7b')
  flat(s, 0, DESKI + 0.003, -0.47, 0.9, 0.035, ZOLTY)
  s.look()
}

/** Pas jezdni od rampy do drogi, z linią zatrzymania */
export function jezdnia(w: Work, deep: number, x0 = -0.5, x1 = 0.5): void {
  const {s} = w
  s.look({season: 'odsniezany'})
  s.box((x0 + x1) / 2, -0.42, (deep + 1) / 2, x1 - x0, 0.42 + PAS, deep, '#7d7a80', {top: ASFALT})
  s.look()
}
const linia = (s: Shape, x: number, z: number, long: number, y = PAS): void => {
  for (let i = 0; i < Math.round(long / 0.26); i++) flat(s, x, y + 0.002, z + 0.08 + i * 0.26, 0.022, 0.15, '#f7f5ee')
}
const stop = (s: Shape, x: number, z: number, wide: number, y = PAS): void => {
  flat(s, x, y + 0.002, z, wide, 0.05, '#f7f5ee')
}
/** Strzałka na pasie, w stronę wody */
function strzalka(s: Shape, x: number, z: number, y = PAS): void {
  flat(s, x, y + 0.002, z, 0.045, 0.26, '#f7f5ee')
  s.tri([x - 0.075, y + 0.002, z - 0.12], [x + 0.075, y + 0.002, z - 0.12], [x, y + 0.002, z - 0.26], '#f7f5ee')
}

function barierka(s: Shape, x0: number, z0: number, x1: number, z1: number, color: string, y = NABRZEZE, h = 0.2): void {
  s.look({season: 'odsniezany'})
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.26))
  const at = (t: number, up: number): Vec => [x0 + (x1 - x0) * t, y + up, z0 + (z1 - z0) * t]
  for (let i = 0; i <= n; i++) stick(s, at(i / n, 0), at(i / n, h), 0.009, color)
  for (const k of [0.55, 1]) stick(s, at(0, h * k), at(1, h * k), 0.007, color)
  s.look()
}

export const kolo = K.cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  s.box(0, 0, 0.012, 0.03, 0.42, 0.02, '#f7f5ee')
  for (let i = 0; i < 10; i++) {
    const [a, b] = [(i / 10) * Math.PI * 2, ((i + 1) / 10) * Math.PI * 2]
    const at = (g: number): Vec => [Math.cos(g) * 0.07, 0.3 + Math.sin(g) * 0.07, -0.012]
    beam(s, at(a), at(b), 0.028, 0.03, i % 2 ? '#f7f5ee' : '#e0502c')
  }
  return s.look()
})

export const poler = K.cached(() => {
  const s = new Shape().look({season: 'odsniezany', gloss: 0.4})
  s.cylinder(0, 0, 0, 0.04, 0.07, '#2c2f38', {sides: 7, r2: 0.03}).cylinder(0, 0.07, 0, 0.05, 0.025, '#3d414c', {sides: 7})
  s.look({season: 'czysty'})
  for (const y of [0.012, 0.032]) s.cylinder(0, y, 0, 0.052, 0.016, '#d8c8a0', {sides: 7})
  return s.look()
})

export const beczka = K.cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  const rings = [
    [0.06, 0],
    [0.076, 0.07],
    [0.06, 0.14],
    [0.05, 0.135]
  ] as const
  s.lathe(0, 0, 0, rings, ['#a8753f', '#b5814a', '#8a6238'], 8)
  for (const y of [0.03, 0.105]) s.cylinder(0, y, 0, 0.075, 0.012, '#4d5566', {sides: 8})
  return s.look()
})

/** Mewa, która widziała twoją kanapkę */
export const mewa = K.cached(() => {
  const s = new Shape().look({season: 'czysty'})
  s.ico(0, 0.05, 0, 0.042, ['#f7f5ee', '#e9e6dc'], {squash: 0.8, seed: 1}).ico(-0.036, 0.09, 0, 0.022, '#fbf9f2', {seed: 2})
  s.tri([-0.055, 0.092, 0.008], [-0.055, 0.092, -0.008], [-0.085, 0.082, 0], '#f0a020')
  for (const z of [-1, 1]) {
    s.tri([-0.01, 0.07, 0.03 * z], [0.075, 0.055, 0.014 * z], [0.01, 0.04, 0.038 * z], '#9aa3b0')
    s.tri([0.01, 0.04, 0.038 * z], [0.075, 0.055, 0.014 * z], [-0.01, 0.07, 0.03 * z], '#9aa3b0')
    stick(s, [0, 0, 0.012 * z], [0, 0.02, 0.012 * z], 0.004, '#f0a020')
  }
  return s.look()
})

/** Sygnalizator przy wjeździe na prom */
function swiatla(w: Work, x: number, z: number, wolno: boolean): void {
  const {s, top} = w
  s.look({season: 'odsniezany'}).box(x, top, z, 0.024, 0.46, 0.024, STAL)
  s.box(x, top + 0.42, z, 0.075, 0.17, 0.05, '#23262e', {bottom: true})
  for (const side of [0, 2] as const)
    for (const [y, c, on] of [
      [0.55, '#ff4b3e', !wolno],
      [0.475, '#35d07a', wolno]
    ] as const)
      s.look({season: 'czysty', neon: on ? 1 : 0}).add(
        turned(
          new Shape().look({season: 'czysty', neon: on ? 1 : 0}).cylinder(0, 0, 0, 0.022, 0.008, on ? c : shade(c, 0.35), {sides: 7}),
          Math.PI / 2
        ),
        x,
        top + y,
        z + (side ? -0.034 : 0.026)
      )
  s.look()
}

/** Budka biletera z okienkiem w stronę pasa */
function budka(w: Work, x: number, z: number, color: string, napis: string, wide = 0.42, deep = 0.36): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  s.box(x, top, z, wide, 0.52, deep, color)
  s.box(x, top, z, wide + 0.02, 0.06, deep + 0.02, shade(color, 0.7))
  for (const side of [0, 1, 2, 3] as const) {
    const bok = side % 2 ? wide / 2 : deep / 2
    const [px, pz] = side === 0 ? [x, z + bok] : side === 2 ? [x, z - bok] : [x + (side === 1 ? bok : -bok), z]
    s.as({gloss: 0.7}, q => decal(q, side, px, top + 0.33, pz, (side % 2 ? deep : wide) * 0.72, 0.17, '#6fa3bd', 1, 0.005))
  }
  s.look({season: 'zwykly'}).box(x, top + 0.52, z, wide + 0.12, 0.035, deep + 0.12, '#4d5566', {bottom: true})
  s.look({season: 'odsniezany'})
  for (const side of [0, 2] as const) {
    decal(s, side, x, top + 0.47, z + (side ? -deep / 2 : deep / 2), wide * 0.86, 0.075, '#f7f5ee', 0, 0.006)
    write(s, side, x, top + 0.47, z + (side ? -deep / 2 : deep / 2), napis, 0.05, '#c4302a', {lift: 0.011, fit: wide * 0.78, bold: 1.3})
  }
  s.look()
  w.lamps.push({x, z: z - deep / 2 - 0.1, r: 1.2, color: '#ffce86', power: 0.7})
}

/** Szlaban w biało-czerwone pasy; podniesiony stoi pionowo */
export function szlaban(w: Work, x: number, z: number, long: number, otwarty: boolean, bok: 1 | -1 = 1): void {
  const {s, top} = w
  s.look({season: 'odsniezany'}).box(x, top, z, 0.07, 0.2, 0.07, ZOLTY, {top: STAL})
  const n = 6
  const at = (t: number): Vec => (otwarty ? [x, top + 0.17 + long * t, z] : [x + bok * long * t, top + 0.17, z])
  for (let i = 0; i < n; i++) beam(s, at(i / n), at((i + 1) / n), 0.026, 0.026, i % 2 ? '#f7f5ee' : '#d8322a', {caps: true})
  s.look()
}

/** Brama nad pasami z tablicą nazwy i strzałkami nad każdym pasem */
function bramka(w: Work, x0: number, x1: number, z: number, y: number, pasy: readonly (readonly [number, boolean])[]): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  for (const x of [x0, x1]) s.box(x, top, z, 0.05, y - top + 0.1, 0.05, '#8d97a5')
  beam(s, [x0, y + 0.08, z], [x1, y + 0.08, z], 0.05, 0.05, '#8d97a5', {caps: true})
  for (const [x, wolno] of pasy) {
    s.box(x, y - 0.1, z, 0.15, 0.15, 0.035, '#23262e', {bottom: true})
    for (const side of [0, 2] as const)
      s.as({neon: 1, season: 'czysty'}, q =>
        write(q, side, x, y - 0.025, z + (side ? -0.018 : 0.018), wolno ? 'V' : 'X', 0.085, wolno ? '#35d07a' : '#ff4b3e', {
          lift: 0.004,
          bold: 1.6
        })
      )
  }
  s.look()
  w.boards.push({x: (x0 + x1) / 2, y: y + 0.21, z, w: Math.min(1.9, x1 - x0 - 0.1), h: 0.18})
}

// --- Rodzaje ---

function pomost(w: Work): void {
  const {s, v} = w
  deski(w, 0.4, {dziury: true})
  s.look({season: 'odsniezany'})
  // Ścieżka z desek rzuconych na piasek
  for (let i = 0; i < 6; i++) s.box((i % 2) * 0.03 - 0.015, -0.03, 0.58 + i * 0.16, 0.6, 0.045, 0.12, DREWNO[1 + (i % 3)]!)
  set(w, K.seat(), 0.36, 1.14, -Math.PI / 2)
  posted(w, 0, 0.62, 1.42, 0.84, 0.14, v % 2 ? 0.05 : -0.04)
  lampAt(w, K.oldLamp(), -0.42, 1.3)
  s.add(kolo(), -0.37, 0.13, 0, Math.PI / 2, 0.8)
  // Wędka, wiadro i nadzieja
  s.look({season: 'czysty'})
  s.cylinder(0.3, DESKI, -0.2, 0.034, 0.07, ['#3f86c4', '#d8433a', '#4fa26a', '#e0a92e'][v]!, {sides: 7, r2: 0.045, top: '#2f5f7a'})
  stick(s, [0.33, 0.1, -0.05], [0.44, 0.42, -0.46], 0.006, '#8a6238')
  s.add(mewa(), 0.37, 0.13, -0.44, 0.6, 0.9)
  s.look()
}

function ponton(w: Work): void {
  const {s, v} = w
  const kolor = ['#f0bf2a', '#e8743b', '#3f9fc7', '#4fa26a'][v]!
  s.look({season: 'odsniezany'})
  // Pływak, podłoga i dach na słupkach: cały pokój na wodzie
  s.box(0, -0.34, -0.02, 0.98, 0.34, 0.92, '#4d5566', {top: '#8f95a2'})
  s.box(0, -0.12, -0.02, 1, 0.08, 0.94, kolor)
  s.box(0, 0, -0.02, 0.96, DESKI, 0.9, '#9aa0ab')
  for (let i = 0; i < 6; i++) flat(s, 0, DESKI + 0.002, -0.4 + i * 0.15, 0.9, 0.05, '#aab0ba')
  for (const m of [-1, 1]) {
    for (const z of [-0.42, 0.0, 0.38]) s.box(m * 0.46, DESKI, z, 0.03, 0.78, 0.03, '#f7f5ee')
    s.as({gloss: 0.8}, q =>
      K.plat(q, [m * 0.46, 0.18, -0.4], [m * 0.46, 0.18, 0.36], [m * 0.46, 0.62, 0.36], [m * 0.46, 0.62, -0.4], '#a9d3e2', '#a9d3e2')
    )
    s.box(m * 0.36, DESKI + 0.09, -0.02, 0.1, 0.02, 0.6, '#b07a42', {bottom: true})
  }
  s.look({season: 'zwykly'}).box(0, 0.81, -0.02, 1.02, 0.05, 0.94, '#f7f5ee', {bottom: true})
  s.look({season: 'odsniezany'})
  for (const side of [0, 2] as const) s.box(0, 0.8, side ? -0.49 : 0.45, 1.02, 0.12, 0.02, kolor, {bottom: true})
  w.boards.push({x: 0, y: 0.97, z: -0.02, w: 0.96, h: 0.15})
  for (const k of [-0.3, 0.3]) stick(s, [k, 0.85, -0.02], [k, 0.93, -0.02], 0.009, STAL)
  // Pale w paski: do nich cumują gondole, a czasem cała reszta
  for (const [x, z] of [
    [-0.47, -0.47],
    [0.47, -0.47]
  ] as const)
    for (let i = 0; i < 7; i++) s.cylinder(x, -0.6 + i * 0.27, z, 0.03, 0.27, i % 2 ? '#f7f5ee' : '#d8322a', {sides: 6})
  // Trap na brzeg i kasownik
  s.box(0, -0.03, 0.72, 0.78, 0.045, 0.52, '#8f95a2')
  for (let i = 0; i < 4; i++) flat(s, 0, 0.017, 0.54 + i * 0.12, 0.7, 0.03, '#b6bcc6')
  s.box(0, -0.03, 1.22, 0.96, 0.05, 0.5, '#c9c5bc')
  set(w, K.tickets(), -0.36, 1.3, 0)
  set(w, K.planter(), 0.34, 1.38)
  lampAt(w, K.oldLamp(), 0.44, 1.2)
  w.lamps.push({x: 0, z: 0, r: 1.5, color: '#ffe2a8', power: 0.9})
  s.look()
}

function wiataNadWoda(w: Work): void {
  const {s, v} = w
  boki(w, 3, 1, BETON)
  bruk(w, -0.5, 0.5, 0.5, 1.5, BETON, PAS)
  deski(w, 0.44)
  K.glassShelter(w, -0.98, 1.24, 0.86, K.LIVERY[v]!)
  set(w, K.timetable(), 0.72, 1.38)
  set(w, K.bikes(), 1.18, 1.3)
  set(w, K.bin(), -0.44 - 0.12, 1.36)
  lampAt(w, K.newLamp(), 0.56, 1.42)
  posted(w, 1.06, 0.66, 1.46, 0.8)
  set(w, poler(), -1.3, 0.62)
  set(w, poler(), 1.3, 0.62)
  // „U Mewy”: na słupie gospodyni, pod słupem dowody
  s.look({season: 'odsniezany'}).cylinder(-0.6, NABRZEZE, 1.0, 0.03, 0.42, '#6f4a2c', {sides: 6, r2: 0.024})
  s.add(mewa(), -0.6, NABRZEZE + 0.42, 1.0, -0.5, 1.7)
  s.look({season: 'czysty'})
    .box(-0.52, NABRZEZE, 1.1, 0.07, 0.02, 0.045, '#e0b060')
    .box(-0.52, NABRZEZE + 0.02, 1.1, 0.06, 0.008, 0.04, '#ef9f98')
  s.look()
  s.add(kolo(), 0.42, DESKI, -0.3, -Math.PI / 2, 0.85)
}

function rampaZDesek(w: Work): void {
  const {s, v} = w
  boki(w, 3, 1, ['#8f7a58', '#c9b58a', '#bda97e', '#d3c096'])
  jezdnia(w, 1)
  rampa(w)
  linia(s, 0, 0.75, 0.75)
  stop(s, 0, 0.62, 0.86)
  for (const m of [-1, 1]) barierka(s, m * 0.55, 0.98, m * 0.55, 1.46, m > 0 ? '#d8322a' : '#f7f5ee')
  swiatla(w, 0.6, 0.94, true)
  budka(w, -1.12, 1.24, ['#e0a92e', '#4fa26a', '#d8433a', '#3f86c4'][v]!, 'PROM')
  posted(w, 1.06, 0.6, 1.44, 0.78, 0.14, 0.03)
  lampAt(w, K.oldLamp(), 1.42, 1.3)
  for (const [x, z] of [
    [0.9, 1.18],
    [1.06, 1.12],
    [0.98, 1.02]
  ] as const)
    set(w, beczka(), x, z)
  s.add(K.tyre(), -0.66, NABRZEZE, 1.36, 0, 0.8)
  // Hamulec ręczny: kliny na sznurku
  s.look({season: 'czysty'})
  for (const x of [-0.74, -0.62]) s.box(x, NABRZEZE, 1.06, 0.07, 0.05, 0.05, '#c79a63', {taper: 0.3})
  s.look()
  set(w, poler(), -1.32, 0.62)
  set(w, poler(), 1.32, 0.62)
}

function latarnia(w: Work): void {
  const {s, v} = w
  boki(w, 3, 1, K.STONE)
  bruk(w, -0.5, 0.5, 0.5, 1.5, K.STONE, PAS)
  deski(w, 0.44)
  const [x, z] = [1.06, 1.1]
  const pasy = ['#d8322a', '#2f5f9a', '#23262e', '#d8322a'][v]!
  s.look({season: 'zwykly'})
  s.cylinder(x, NABRZEZE, z, 0.37, 0.14, '#b9aea0', {sides: 10, r2: 0.36, top: '#d3cabb'})
  const [n, h] = [7, 2.1]
  for (let i = 0; i < n; i++) {
    const r = (t: number): number => 0.3 - t * 0.12
    s.cylinder(x, 0.18 + (h * i) / n, z, r(i / n), h / n, v === 3 ? (i % 2 ? '#c96a4a' : '#b5533a') : i % 2 ? pasy : '#f7f5ee', {
      sides: 10,
      r2: r((i + 1) / n)
    })
  }
  s.look({season: 'odsniezany'})
  for (const [y, side] of [
    [0.75, 2],
    [1.3, 3],
    [1.75, 2]
  ] as const)
    K.pane(s, side, x + (side === 3 ? -0.26 + y * 0.05 : 0), y, z + (side === 2 ? -0.26 + y * 0.05 : 0), 0.09, 0.14, '#fdf7e8', {
      bars: 0,
      sill: false
    })
  const y = 0.18 + h
  s.cylinder(x, y, z, 0.27, 0.05, '#39424e', {sides: 10, top: '#5a6270'})
  for (let i = 0; i < 10; i++) {
    const g = (i / 10) * Math.PI * 2
    const at = (k: number): Vec => [x + Math.cos(g) * 0.25, y + 0.05 + k, z + Math.sin(g) * 0.25]
    const [a, b] = [((i + 1) / 10) * Math.PI * 2, 0.16]
    stick(s, at(0), at(0.16), 0.007, '#f7f5ee')
    stick(s, at(b), [x + Math.cos(a) * 0.25, y + 0.05 + b, z + Math.sin(a) * 0.25], 0.007, '#f7f5ee')
  }
  s.as({neon: 1, season: 'czysty'}, q => q.cylinder(x, y + 0.05, z, 0.12, 0.26, '#ffe9a8', {sides: 8}))
  for (let i = 0; i < 4; i++) {
    const g = (i / 4) * Math.PI * 2 + 0.4
    stick(
      s,
      [x + Math.cos(g) * 0.14, y + 0.05, z + Math.sin(g) * 0.14],
      [x + Math.cos(g) * 0.14, y + 0.31, z + Math.sin(g) * 0.14],
      0.01,
      '#39424e'
    )
  }
  s.look({season: 'zwykly'}).cylinder(x, y + 0.31, z, 0.18, 0.16, v === 3 ? '#4a7d70' : pasy, {sides: 10, r2: 0.02})
  s.look({season: 'odsniezany'}).ico(x, y + 0.49, z, 0.025, C.gold, {seed: 1})
  K.door(s, 3, x - 0.355, NABRZEZE, z, 0.17, 0.3, K.STYLES[v]!)
  w.lamps.push({x: x - 0.2, z: z - 0.5, r: 4.5, color: '#fff1bf', power: 1.5})
  // Domek latarnika z ogródkiem w skrzynkach
  K.glassShelter(w, -0.98, 1.26, 0.8, pasy)
  set(w, K.planter(), -1.34, 1.04, Math.PI / 2)
  set(w, K.oldLamp(), -0.58, 1.38)
  w.lamps.push({x: -0.58, z: 1.2, r: 1.6, color: '#ffce86', power: 0.9})
  posted(w, 0, 1.06, 1.46, 0.94)
  set(w, poler(), -1.3, 0.62)
  s.add(mewa(), -1.3, NABRZEZE + 0.095, 0.62, 0.9, 1.1)
  s.look()
}

function gofry(w: Work, x: number, z: number): void {
  const {s, top, v} = w
  const kolor = ['#ef8fae', '#7fc4d8', '#f0bf2a', '#9ccf8a'][v]!
  s.look({season: 'odsniezany'})
  s.bevel(x, top, z, 0.62, 0.44, 0.42, '#fbf6ea', {r: 0.02})
  s.box(x, top, z, 0.64, 0.09, 0.44, kolor)
  for (const side of [2, 0] as const) {
    const zz = z + (side ? -0.21 : 0.21)
    s.as({neon: 0.45, season: 'czysty'}, q => decal(q, side, x, top + 0.27, zz, 0.46, 0.17, '#ffdf9c', 0, 0.004))
    s.box(x, top + 0.165, z + (side ? -0.24 : 0.24), 0.52, 0.018, 0.07, '#b98a55', {bottom: true})
    for (let i = 0; i < 8; i++) {
      const [a, b] = [x - 0.32 + i * 0.08, x - 0.24 + i * 0.08]
      const k = side ? -1 : 1
      const c = i % 2 ? '#fbf6ea' : kolor
      K.plat(s, [a, top + 0.41, zz], [b, top + 0.41, zz], [b, top + 0.36, zz + k * 0.1], [a, top + 0.36, zz + k * 0.1], c)
    }
  }
  s.box(x, top + 0.44, z, 0.66, 0.03, 0.46, '#e6dcc6', {bottom: true})
  // Gofr na dachu: bita śmietana trzyma się nawet w sztormie
  const g = new Shape().look({season: 'czysty'})
  g.bevel(0, 0, 0, 0.5, 0.36, 0.07, '#d99a4e', {r: 0.02, bottom: true})
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      for (const side of [0, 2] as const)
        decal(g, side, -0.17 + c * 0.113, 0.07 + r * 0.11, side ? -0.035 : 0.035, 0.075, 0.075, '#b5742f', 0, 0.003)
  g.ico(-0.08, 0.37, 0, 0.075, '#fffaf0', {seed: 1, squash: 0.8})
    .ico(0.05, 0.38, 0, 0.085, '#fffaf0', {seed: 2, squash: 0.85})
    .ico(0.16, 0.36, 0, 0.055, '#fffaf0', {seed: 3})
  for (const [i, c] of ['#d8322a', '#5a3f9a', '#d8322a'].entries()) g.ico(-0.09 + i * 0.11, 0.44, 0.01, 0.026, c, {seed: i})
  s.add(turned(g, -0.12), x, top + 0.46, z)
  s.look({neon: 0.85, season: 'czysty'})
  for (const side of [0, 2] as const)
    write(s, side, x, top + 0.435, z + (side ? -0.235 : 0.235), 'GOFRY', 0.07, '#ff7fa8', {fit: 0.5, bold: 1.4})
  s.look()
  w.lamps.push({x, z: z - 0.4, r: 1.6, color: '#ffd9a0', power: 1})
}

function molo(w: Work): void {
  const {s} = w
  const biale = ['#cfc7b8', '#f3eee2', '#e9e3d5', '#f7f3ea']
  boki(w, 3, 1, biale)
  bruk(w, -0.5, 0.5, 0.5, 1.5, biale, PAS)
  deski(w, 0.48, {jasne: true})
  for (const m of [-1, 1]) {
    barierka(s, m * 0.6, 0.53, m * 1.46, 0.53, '#f7f3ea', NABRZEZE, 0.19)
    lampAt(w, K.oldLamp(), m * 0.6, 1.4)
    s.add(kolo(), m * 0.455, DESKI, 0.1, (-m * Math.PI) / 2, 0.8)
  }
  gofry(w, -1.06, 1.2)
  set(w, K.seat(), 0.96, 1.38)
  set(w, K.planter(), 1.36, 1.38)
  set(w, K.bin(), 0.68, 1.12)
  K.flagShape(s, 1.3, NABRZEZE, 1.08, 0.95)
  s.look({season: 'odsniezany'})
  // Łuk z żarówek nad wejściem
  for (const m of [-1, 1]) s.box(m * 0.52, 0, 1.46, 0.045, 1.02, 0.045, '#f7f3ea')
  for (let i = 0; i < 8; i++) {
    const at = (k: number): Vec => [-0.52 + (k / 8) * 1.04, 1.02 + Math.sin((k / 8) * Math.PI) * 0.16, 1.46]
    beam(s, at(i), at(i + 1), 0.04, 0.03, '#f7f3ea')
    const [x, y, z] = at(i + 0.5)
    s.as({neon: 1, season: 'czysty'}, q => q.ico(x, y - 0.03, z, 0.018, '#ffe2a3', {seed: 1}))
  }
  w.boards.push({x: 0, y: 0.97, z: 1.46, w: 0.94, h: 0.14})
  K.birds(w, 3, 2.4)
  s.look()
}

function przeprawa(w: Work): void {
  const {s, v} = w
  boki(w, 3, 2, ['#8d8f98', '#6b6d78', '#666873', '#70727d'])
  jezdnia(w, 2)
  rampa(w)
  for (const m of [-1, 1]) {
    strzalka(s, m * 0.95, 1.95, NABRZEZE)
    stop(s, m * 0.95, 1.28, 0.72, NABRZEZE)
    // Wysepka między pasami, a na niej szlaban
    s.look({season: 'odsniezany'}).box(m * 0.53, 0, 1.62, 0.09, 0.07, 1.6, '#d3cfc6')
  }
  strzalka(s, 0, 2.05)
  linia(s, 0, 0.8, 0.8)
  szlaban(w, -0.53, 1.12, 0.78, true)
  szlaban(w, -0.62, 1.12, 0.72, false, -1)
  szlaban(w, 0.62, 1.12, 0.6, false, 1)
  swiatla(w, 0.55, 0.92, true)
  bramka(w, -1.4, 1.4, 2.3, 1.12, [
    [-0.95, false],
    [0, true],
    [0.95, false]
  ])
  budka(w, 1.24, 1.62, ['#2f7f9a', '#d8433a', '#3f9a6a', '#e0a92e'][v]!, 'BILETY', 0.36, 0.34)
  // Osobne wejście dla ludzi wzdłuż prawej krawędzi
  for (let i = 0; i < 7; i++) flat(s, 1.36, NABRZEZE + 0.003, 0.95 + i * 0.09, 0.2, 0.045, '#f7f5ee')
  lampAt(w, K.newLamp(), -1.42, 1.0)
  lampAt(w, K.newLamp(), 1.42, 2.1)
  set(w, poler(), -1.32, 0.62)
  set(w, poler(), 1.32, 0.62)
  s.add(kolo(), -1.4, NABRZEZE, 1.5, Math.PI / 2, 0.9)
  s.look()
}

/** Średniowieczny dźwig portowy: dwie baszty z cegły i drewniany wyciąg, który dźwigał maszty i piwo */
function zuraw(w: Work, x: number, z: number): void {
  const {s, top} = w
  const cegla = ['#b5533a', '#a84c35', '#c0603f']
  s.look({season: 'zwykly'})
  for (const m of [-1, 1]) {
    for (let i = 0; i < 6; i++) s.cylinder(x + m * 0.3, top + i * 0.17, z, 0.19, 0.17, cegla[i % 3]!, {sides: 9})
    s.cylinder(x + m * 0.3, top + 1.02, z, 0.215, 0.05, '#e0d2b8', {sides: 9})
    s.cylinder(x + m * 0.3, top + 1.07, z, 0.21, 0.22, '#7a3b35', {sides: 9, r2: 0.08})
  }
  s.box(x, top, z + 0.05, 0.5, 1.05, 0.3, '#a84c35')
  // Drewniany wyciąg wystaje nad nabrzeże
  const drewno = ['#5a3a24', '#6a4630', '#4f321e']
  s.box(x, top + 0.72, z - 0.06, 0.36, 0.66, 0.42, drewno[1]!, {bottom: true})
  s.box(x, top + 1.38, z - 0.16, 0.4, 0.34, 0.62, drewno[0]!, {bottom: true})
  for (let i = 0; i < 6; i++) decal(s, 2, x - 0.165 + i * 0.066, top + 1.55, z - 0.47, 0.012, 0.32, drewno[2]!, 0, 0.004)
  s.gable(x, top + 1.72, z - 0.14, 0.5, 0.36, 0.78, '#7a3b35')
  for (const side of [1, 3] as const)
    for (const k of [0, 1]) decal(s, side, x + (side === 1 ? 0.2 : -0.2), top + 1.56, z - 0.3 + k * 0.26, 0.1, 0.13, '#ffdf9c', 1, 0.005)
  s.look({season: 'odsniezany'})
  for (const y of [0.14, 0.42])
    for (const m of [-1, 1]) K.pane(s, 2, x + m * 0.3, top + y + 0.2, z - 0.185, 0.07, 0.13, '#e0d2b8', {bars: 0, sill: false})
  decal(s, 2, x, top + 0.2, z - 0.1, 0.22, 0.38, '#3a2618', 0, 0.004)
  // Lina, hak i beczka, która wisi od remontu
  stick(s, [x, top + 1.4, z - 0.42], [x, top + 0.98, z - 0.42], 0.006, '#d8c8a0')
  s.add(beczka(), x, top + 0.84, z - 0.42)
  s.look()
}

function keja(w: Work): void {
  const {s, v} = w
  const kamien = ['#8f887c', '#c2b8a6', '#b3a997', '#cdc4b3']
  boki(w, 3, 2, kamien)
  bruk(w, -0.5, 0.5, 0.5, 2.5, kamien, PAS)
  deski(w, 0.46)
  zuraw(w, -0.99, 1.62)
  // Kamieniczka z Długiego Pobrzeża: wąska, bo podatek był od szerokości
  const st = K.STYLES[v]!
  const [x, z, top] = [1.0, 2.0, w.top]
  K.block(s, x, z, top, 0.84, 1.0, 0.84, st)
  const szczyt = [
    [0.84, 0.16],
    [0.6, 0.16],
    [0.36, 0.16],
    [0.14, 0.12]
  ] as const
  let y = top + 1.0
  for (const [wide, h] of szczyt) {
    for (const zz of [z - 0.39, z + 0.39]) {
      s.box(x, y, zz, wide, h, 0.06, st.wall)
      s.box(x, y + h - 0.02, zz, wide + 0.04, 0.025, 0.08, st.trim, {bottom: true})
    }
    y += h
  }
  s.ico(x, y + 0.03, z - 0.39, 0.03, C.gold, {seed: 1})
  K.tiled(s, x, top + 1.0, z, 0.7, 0.5, 0.8, st.roof, st.wall)
  for (const k of [-0.24, 0, 0.24]) K.pane(s, 2, x + k, top + 0.62, z - 0.42, 0.13, 0.24, st.trim, {arch: true})
  K.door(s, 2, x + 0.22, top, z - 0.42, 0.2, 0.36, st)
  for (const k of [-0.24, 0]) K.pane(s, 2, x + k, top + 0.16, z - 0.42, 0.15, 0.22, st.trim)
  K.pane(s, 2, x, top + 1.08, z - 0.42, 0.12, 0.17, st.trim, {arch: true})
  s.look({season: 'odsniezany'}).box(x - 0.12, top + 0.48, z - 0.48, 0.5, 0.012, 0.14, shade(st.roof, 1.1), {bottom: true})
  write(s, 2, x, top + 0.94, z - 0.42, 'POD ŻURAWIEM', 0.05, '#e0a92e', {fit: 0.7, lift: 0.006, bold: 1.3})
  for (const [bx, bz] of [
    [1.32, 1.1],
    [1.2, 1.2],
    [1.38, 1.26]
  ] as const)
    set(w, beczka(), bx, bz)
  lampAt(w, K.oldLamp(), 0.58, 1.2)
  lampAt(w, K.oldLamp(), -0.56, 2.36)
  set(w, K.seat(), -1.2, 2.34, Math.PI)
  posted(w, 0, 1.0, 2.46, 0.94)
  set(w, poler(), -1.32, 0.62)
  set(w, poler(), 1.32, 0.62)
  s.look()
}

/** Szklana hala z dachem jak fala */
function hala(w: Work, x0: number, x1: number, z0: number, z1: number, h: number, kolor: string): void {
  const {s, top} = w
  const [x, z, wide, deep] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0]
  s.look({season: 'odsniezany'}).box(x, top, z, wide, h, deep, '#e6e2d8')
  for (const side of [0, 1, 2, 3] as const) {
    const bok = side % 2 ? wide / 2 : deep / 2
    const [px, pz] = side === 0 ? [x, z + bok] : side === 2 ? [x, z - bok] : [x + (side === 1 ? bok : -bok), z]
    const dl = side % 2 ? deep : wide
    const n = Math.max(2, Math.round(dl / 0.24))
    for (let i = 0; i < n; i++) {
      const [rx, , rz] = K.onWall(side, px, 0, pz, 0)(-dl / 2 + (dl * (i + 0.5)) / n, 0)
      s.as({gloss: 0.85}, q => decal(q, side, rx, top + h * 0.5, rz, dl / n - 0.02, h * 0.82, i % 3 ? '#7fb2c6' : '#92c2d3', 1, 0.005))
    }
  }
  const n = 9
  const up = (t: number): number => top + h + 0.1 + Math.sin(t * Math.PI * 1.5) * 0.08
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 - 0.04 + ((wide + 0.08) * i) / n, x0 - 0.04 + ((wide + 0.08) * (i + 1)) / n]
    const [ya, yb] = [up(i / n), up((i + 1) / n)]
    s.look({season: 'zwykly'})
    K.plat(s, [a, ya, z1 + 0.04], [b, yb, z1 + 0.04], [b, yb, z0 - 0.12], [a, ya, z0 - 0.12], i % 2 ? kolor : shade(kolor, 1.08), '#f0ece2')
    s.quad([a, ya - 0.035, z0 - 0.12], [a, ya, z0 - 0.12], [b, yb, z0 - 0.12], [b, yb - 0.035, z0 - 0.12], '#f7f5ee')
    s.quad([b, yb - 0.035, z1 + 0.04], [b, yb, z1 + 0.04], [a, ya, z1 + 0.04], [a, ya - 0.035, z1 + 0.04], '#f7f5ee')
  }
  s.look()
}

function terminal(w: Work): void {
  const {s, v} = w
  const kolor = K.LIVERY[(v + 1) % 4]!
  boki(w, 5, 2, ['#8d8f98', '#c9c5bc', '#b9b6ae', '#d3cfc6'])
  jezdnia(w, 2)
  rampa(w)
  linia(s, 0, 0.85, 1.6)
  hala(w, -2.42, -0.66, 1.26, 2.42, 0.86, kolor)
  K.neon(w, -1.54, w.top + 1.24, 1.5, 'TERMINAL', 0.2, 1.5, '#7fe0ff')
  // Dwie kasy: obie odsyłają do drugiej
  for (const [i, x] of [-2.0, -1.1].entries()) {
    decal(s, 2, x, w.top + 0.3, 1.26, 0.3, 0.32, i ? '#ffdf9c' : '#5a5f6b', i, 0.012)
    s.look({season: 'odsniezany'}).box(x, w.top + 0.5, 1.2, 0.34, 0.09, 0.03, '#23262e', {bottom: true})
    write(s, 2, x, w.top + 0.545, 1.185, i ? 'KASA 1' : 'KASA 2', 0.045, '#ffcf6a', {fit: 0.3, lift: 0.004})
  }
  // Plac z pasami dla aut
  s.look({season: 'odsniezany'}).box(1.5, NABRZEZE - 0.02, 1.62, 1.86, 0.024, 1.66, ASFALT)
  for (const x of [0.66, 1.22, 1.78, 2.34]) flat(s, x, NABRZEZE + 0.006, 1.6, 0.024, 1.6, '#f7f5ee')
  for (const [i, x] of [0.94, 1.5, 2.06].entries()) {
    strzalka(s, x, 2.0, NABRZEZE + 0.004)
    stop(s, x, 1.02, 0.44, NABRZEZE + 0.004)
    write(s, 2, x, NABRZEZE + 0.001, 0.98, String(i + 1), 0.001, '#f7f5ee')
  }
  bramka(w, 0.62, 2.4, 2.36, 1.02, [
    [0.94, true],
    [1.5, true],
    [2.06, false]
  ])
  swiatla(w, 0.58, 0.96, true)
  lampAt(w, K.newLamp(), -0.56, 0.98)
  lampAt(w, K.newLamp(), 2.44, 1.4)
  lampAt(w, K.newLamp(), -2.44, 1.0)
  set(w, K.screen(), -1.54, 1.04)
  set(w, K.luggage(), -0.74, 1.08)
  set(w, K.bin(), -2.3, 1.12)
  for (const x of [-2.3, 2.3, 1.3]) set(w, poler(), x, 0.62)
  s.look()
}

/** Kotwica wyższa od bosmana */
function kotwica(s: Shape, x: number, y: number, z: number, k: number, color: string): void {
  beam(s, [x, y + 0.1 * k, z], [x, y + 0.9 * k, z], 0.09 * k, 0.07 * k, color, {caps: true})
  beam(s, [x - 0.24 * k, y + 0.74 * k, z], [x + 0.24 * k, y + 0.74 * k, z], 0.06 * k, 0.06 * k, color, {caps: true})
  for (let i = 0; i < 8; i++) {
    const [a, b] = [((i / 8) * Math.PI) / 1 + Math.PI, (((i + 1) / 8) * Math.PI) / 1 + Math.PI]
    const at = (g: number): Vec => [x + Math.cos(g) * 0.36 * k, y + 0.42 * k + Math.sin(g) * 0.36 * k, z]
    beam(s, at(a), at(b), 0.07 * k, 0.07 * k, color, {caps: true})
  }
  for (const m of [-1, 1])
    s.tri([x + m * 0.44 * k, y + 0.4 * k, z], [x + m * 0.24 * k, y + 0.42 * k, z], [x + m * 0.38 * k, y + 0.6 * k, z], color).tri(
      [x + m * 0.38 * k, y + 0.6 * k, z],
      [x + m * 0.24 * k, y + 0.42 * k, z],
      [x + m * 0.44 * k, y + 0.4 * k, z],
      color
    )
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]
    const at = (g: number): Vec => [x + Math.cos(g) * 0.09 * k, y + 0.98 * k + Math.sin(g) * 0.09 * k, z]
    beam(s, at(a), at(b), 0.035 * k, 0.035 * k, color)
  }
}

function dworzec(w: Work): void {
  const {s, v} = w
  const top = w.top
  const sciana = ['#efe8d8', '#e8dcc4', '#dfe3e0', '#f0e2d0'][v]!
  const ciemny = '#5a4a40'
  boki(w, 5, 3, K.GRANITE)
  bruk(w, -0.5, 0.5, 0.5, 3.5, K.GRANITE, PAS)
  bruk(w, -0.5, 0.5, -0.5, 0.5, K.GRANITE, DESKI)
  for (const m of [-1, 1]) pal(s, m * 0.46, -0.45, 0.12, '#4d5566')
  // Dwa skrzydła i nadwieszone przejście z zegarem, pod którym wychodzi się prosto na statek
  s.look({season: 'odsniezany'})
  for (const m of [-1, 1]) {
    const x = m * 1.52
    s.box(x, top, 2.5, 1.84, 1.05, 1.76, sciana)
    s.box(x, top, 2.5, 1.86, 0.12, 1.78, ciemny)
    s.box(x, top + 1.05, 2.5, 1.9, 0.05, 1.82, '#d8cdb8', {bottom: true})
    const n = 7
    for (const [side, z] of [
      [2, 1.62],
      [0, 3.38]
    ] as const)
      for (let i = 0; i < n; i++)
        s.as({gloss: 0.8}, q =>
          decal(q, side, x - 0.78 + (i * 1.56) / (n - 1), top + 0.6, z, 0.13, 0.72, i % 3 ? '#6fa3bd' : '#82b4ca', 1, 0.005)
        )
    for (let i = 0; i < 5; i++)
      s.as({gloss: 0.8}, q => decal(q, m > 0 ? 1 : 3, m * 2.44, top + 0.6, 1.9 + i * 0.3, 0.13, 0.72, '#6fa3bd', 1, 0.005))
    // Orzeł na narożniku pilnuje portu i parkingu
    s.box(m * 0.72, top + 1.1, 1.72, 0.22, 0.12, 0.2, '#c9bda8')
    s.look({season: 'czysty'})
      .ico(m * 0.72, top + 1.32, 1.72, 0.09, ['#c9bda8', '#d8cdb8'], {seed: 2, squash: 1.3})
      .ico(m * 0.72, top + 1.46, 1.68, 0.045, '#d8cdb8', {seed: 1})
    for (const k of [-1, 1])
      K.plat(
        s,
        [m * 0.72 + k * 0.05, top + 1.4, 1.74],
        [m * 0.72 + k * 0.05, top + 1.22, 1.74],
        [m * 0.72 + k * 0.17, top + 1.26, 1.78],
        [m * 0.72 + k * 0.19, top + 1.48, 1.78],
        '#c9bda8'
      )
    s.look({season: 'odsniezany'})
  }
  s.box(0, top + 0.94, 2.5, 1.24, 0.72, 1.5, sciana, {bottom: true})
  s.box(0, top + 1.66, 2.5, 1.3, 0.06, 1.56, '#d8cdb8', {bottom: true})
  s.box(0, top + 0.9, 2.5, 1.24, 0.05, 1.52, ciemny, {bottom: true})
  K.dial(w, 2, 0, top + 1.32, 1.75, 0.2)
  K.dial(w, 0, 0, top + 1.32, 3.25, 0.2)
  s.look({season: 'czysty', gloss: 0.5})
  kotwica(s, 0, top + 1.72, 2.5, 0.72, '#2f3a4a')
  s.look()
  w.boards.push({x: 0, y: top + 1.03, z: 1.7, w: 1.14, h: 0.15}, {x: 0, y: top + 1.03, z: 3.3, w: 1.14, h: 0.15})
  for (const m of [-1, 1]) {
    K.flagShape(s, m * 2.3, top + 1.1, 1.8, 0.7)
    lampAt(w, K.newLamp(), m * 0.62, 1.2)
    lampAt(w, K.oldLamp(), m * 2.36, 1.24)
    set(w, K.seat(), m * 1.5, 1.44)
    set(w, poler(), m * 1.2, 0.62)
    set(w, poler(), m * 2.3, 0.62)
    w.lamps.push({x: m * 1.5, z: 1.3, r: 2, color: '#ffe2a8', power: 0.9})
  }
  set(w, K.luggage(), 1.06, 1.36)
  set(w, K.bin(), -1.92, 1.42)
  K.birds(w, 3, 4)
}

/** Tir, którego kierowca stoi tu od wtorku */
function tir(s: Shape, x: number, z: number, kabina: string, plandeka: string, napis: string): void {
  const y = NABRZEZE
  s.look({season: 'zwykly', gloss: 0.3})
  s.box(x, y + 0.1, z + 0.22, 0.34, 0.42, 1.02, plandeka)
  s.box(x, y + 0.06, z + 0.22, 0.3, 0.05, 1.0, '#2c2f38')
  s.bevel(x, y + 0.05, z - 0.47, 0.32, 0.36, 0.26, kabina, {r: 0.03})
  s.look({season: 'czysty', gloss: 0.8})
  decal(s, 2, x, y + 0.29, z - 0.6, 0.26, 0.12, '#35506b', 1, 0.004)
  for (const side of [1, 3] as const) {
    const px = x + (side === 1 ? 0.17 : -0.17)
    s.look({season: 'czysty'})
    write(s, side, px, y + 0.33, z + 0.22, napis, 0.12, shade(plandeka, 0.45), {fit: 0.84, lift: 0.006, bold: 1.3})
    for (const zz of [-0.5, -0.1, 0.5, 0.62])
      s.barrel(x + (side === 1 ? 0.13 : -0.13), y + 0.055, z + zz, 0.055, 0.05, '#23262e', {along: 'x', sides: 7, cap: '#8d97a5'})
  }
  s.look()
}

function baza(w: Work): void {
  const {s, v} = w
  const top = w.top
  boki(w, 5, 3, ['#8d8f98', '#6f717c', '#6a6c77', '#747681'])
  jezdnia(w, 3)
  rampa(w)
  linia(s, 0, 0.85, 2.4)
  for (const x of [0.62, 1.24, 1.86, 2.46]) flat(s, x, NABRZEZE + 0.003, 2.1, 0.026, 2.5, '#f7f5ee')
  for (const x of [0.94, 1.55, 2.16]) stop(s, x, 1.0, 0.5, NABRZEZE)
  tir(s, 0.94, 1.9, ['#d8433a', '#2f78b7', '#4fa26a', '#e0a92e'][v]!, '#e9e3d5', 'OD WTORKU')
  tir(s, 2.16, 2.55, '#f7f5ee', ['#3f86c4', '#e8743b', '#d8433a', '#4fa26a'][v]!, 'SERNIK')
  strzalka(s, 1.55, 2.3, NABRZEZE)
  // Poczekalnia i wieża kapitanatu
  hala(w, -2.42, -0.68, 1.5, 3.4, 0.92, '#2f5f9a')
  s.look({season: 'odsniezany'})
  s.box(-2.08, top + 0.9, 2.95, 0.42, 1.05, 0.42, '#e6e2d8')
  s.cylinder(-2.08, top + 1.95, 2.95, 0.3, 0.05, '#c9c5bc', {sides: 8})
  s.as({gloss: 0.85}, q => q.cylinder(-2.08, top + 2.0, 2.95, 0.3, 0.24, '#7fb2c6', {sides: 8, r2: 0.36, glow: 1}))
  s.look({season: 'zwykly'}).cylinder(-2.08, top + 2.24, 2.95, 0.39, 0.05, '#2f5f9a', {sides: 8})
  s.look({season: 'odsniezany'})
  stick(s, [-2.08, top + 2.29, 2.95], [-2.08, top + 2.75, 2.95], 0.014, '#8d97a5')
  s.as({neon: 1, season: 'czysty'}, q => q.ico(-2.08, top + 2.77, 2.95, 0.026, '#ff4b3e', {seed: 1}))
  K.neon(w, -1.45, top + 1.26, 1.72, 'BAZA PROMOWA', 0.17, 1.5, '#ffcf6a')
  bramka(w, 0.58, 2.44, 3.36, 1.05, [
    [0.94, true],
    [1.55, true],
    [2.16, false]
  ])
  w.boards.push({x: -1.54, y: top + 0.78, z: 1.36, w: 1.3, h: 0.16})
  swiatla(w, 0.58, 0.96, true)
  // Maszty oświetleniowe: noc na tym placu nie istnieje
  for (const [x, z] of [
    [-0.58, 1.1],
    [2.38, 1.2]
  ] as const) {
    s.look({season: 'odsniezany'}).box(x, top, z, 0.045, 1.7, 0.045, '#8d97a5', {taper: 0.6})
    s.box(x, top + 1.7, z, 0.24, 0.03, 0.08, '#6d7684', {bottom: true})
    s.as({neon: 1, season: 'czysty'}, q => q.box(x, top + 1.69, z, 0.2, 0.012, 0.06, '#fff0cc', {bottom: true}))
    w.lamps.push({x, z, r: 3.4, color: '#fff0cc', power: 1.2})
  }
  set(w, K.screen(), -1.3, 1.16)
  set(w, K.vending(), -2.26, 1.38)
  set(w, K.luggage(), -0.86, 1.3)
  for (const x of [-2.3, -1.2, 1.2, 2.3]) set(w, poler(), x, 0.62)
  disc(s, 1.55, NABRZEZE + 0.004, 1.4, 0.07, '#4a4c56', 8)
  s.look()
}

/** Stojąca obręcz twarzą do wody: z gumy albo w paski, zależnie od tego, kogo ma ratować */
function obrecz(s: Shape, R: number, r: number, colors: readonly string[]): void {
  const [n, m] = [10, 4]
  const at = (i: number, k: number): Vec => {
    const [a, b] = [(i / n) * Math.PI * 2, ((k + 0.5) / m) * Math.PI * 2]
    const q = R + Math.cos(b) * r
    return [Math.cos(a) * q, Math.sin(a) * q, Math.sin(b) * r]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), colors[i % colors.length]!)
}

/** Opona na linie: tak ją widzą burty, które się z nią witają */
const opona = K.cached(() => {
  const s = new Shape().look({season: 'odsniezany'})
  obrecz(s, 0.075, 0.034, ['#31343d', '#26282f', '#26282f'])
  for (const x of [-0.03, 0.03]) stick(s, [x, 0.09, 0], [x * 0.5, 0.2, 0.02], 0.007, '#d8c8a0')
  return s.look()
})

/** Szczudło: stalowa rura z pasem glonów, kołnierzem i czapką na mewę */
function szczudlo(s: Shape, x: number, z: number, top: number, kolor: string, r = 0.05): void {
  s.cylinder(x, DNO, z, r, top - DNO, kolor, {sides: 7})
  s.cylinder(x, -0.31, z, r * 1.14, 0.13, '#4f6b3f', {sides: 7, top: '#5f7d4a'})
  if (top > DESKI) s.cylinder(x, top, z, r * 1.25, 0.022, shade(kolor, 1.35), {sides: 7, r2: r * 0.8})
}

/** Pirs na otwartym morzu: od wody kładka na pokład, od +Z przejście wprost do budynku na palach */
function pirs(w: Work): void {
  const {s, v, random} = w
  const top = NABRZEZE
  const [farba, akcent] = (
    [
      ['#33566f', '#d8433a'],
      ['#4d5566', '#e0a92e'],
      ['#3f6a5c', '#e8743b'],
      ['#5a4f6a', '#3f9fc7']
    ] as const
  )[v]!
  s.look({season: 'odsniezany'})
  // Stalowy ruszt: podłużnice, poprzecznice i stężenia na krzyż, które widać z łódki
  for (const z of [0.58, 1.0, 1.42]) s.box(0, top - 0.11, z, 2.94, 0.075, 0.05, farba, {bottom: true})
  for (const x of [-1.38, -0.5, 0.5, 1.38]) {
    s.box(x, top - 0.1, 1, 0.06, 0.06, 0.96, shade(farba, 0.85), {bottom: true})
    for (const z of [0.6, 1.4]) szczudlo(s, x, z, top - 0.08, farba)
    beam(s, [x, -0.1, 0.62], [x, -0.55, 1.38], 0.022, 0.022, shade(farba, 1.15))
    beam(s, [x, -0.55, 0.62], [x, -0.1, 1.38], 0.022, 0.022, shade(farba, 1.15))
  }
  for (const [a, b] of [
    [-1.38, -0.5],
    [0.5, 1.38]
  ] as const)
    for (const k of [1, -1]) beam(s, [a, -0.33 + 0.22 * k, 0.6], [b, -0.33 - 0.22 * k, 0.6], 0.022, 0.022, shade(farba, 1.15))
  // Deski w poprzek, każda z innego lasu
  const n = 25
  for (let i = 0; i < n; i++) {
    const x = -1.5 + ((i + 0.5) * 3) / n
    const long = 0.99 - random() * 0.03
    s.box(x, top - 0.032, 1 - (random() - 0.5) * 0.012, 3 / n - 0.014, 0.032, long, DREWNO[Math.floor(random() * 4)]!, {bottom: true})
  }
  // Kładka na pokład: deski wzdłuż burty i niski krawężnik po bokach
  for (const m of [-1, 1]) {
    s.box(m * 0.38, DESKI - 0.1, 0, 0.05, 0.075, 1, farba, {bottom: true})
    szczudlo(s, m * 0.43, -0.42, 0.17, akcent)
    szczudlo(s, m * 0.43, 0.1, DESKI - 0.03, farba)
    s.box(m * 0.46, DESKI, 0.04, 0.035, 0.03, 0.8, ZOLTY)
  }
  for (let i = 0; i < 9; i++)
    s.box(0, DESKI - 0.028, -0.5 + (i + 0.5) / 9, 0.88, 0.028, 1 / 9 - 0.013, DREWNO[Math.floor(random() * 4)]!, {bottom: true})
  flat(s, 0, DESKI + 0.002, -0.46, 0.8, 0.045, ZOLTY)
  // Krawędź od wody: krawężnik, opony, drabinka i polery
  for (const m of [-1, 1]) {
    s.box(m * 0.98, top, 0.525, 1.0, 0.045, 0.045, '#6f4a2c')
    for (const x of [0.72, 1.22]) s.add(opona(), m * x, -0.09, 0.478)
    set(w, poler(), m * 1.0, 0.6)
  }
  const [dx, dz] = [-1.455, 0.84]
  for (const k of [-0.055, 0.055]) stick(s, [dx - 0.035, top + 0.17, dz + k], [dx - 0.035, -0.52, dz + k], 0.011, '#d5dade')
  for (let i = 0; i < 7; i++) {
    const y = top + 0.06 - i * 0.085
    stick(s, [dx - 0.035, y, dz - 0.055], [dx - 0.035, y, dz + 0.055], 0.009, '#d5dade')
  }
  for (const k of [-0.055, 0.055]) stick(s, [dx - 0.035, top + 0.17, dz + k], [dx + 0.05, top, dz + k], 0.01, '#d5dade')

  // Brama z nazwą nad przejściem: dwa słupy w paski, widoczne z daleka
  for (const m of [-1, 1]) {
    for (let i = 0; i < 6; i++) s.box(m * 0.6, top + i * 0.18, 0.95, 0.055, 0.18, 0.055, i % 2 ? '#f7f5ee' : akcent)
    s.box(m * 0.6, top, 0.95, 0.11, 0.05, 0.11, STAL)
    const ratunek = new Shape().look({season: 'odsniezany'})
    obrecz(ratunek, 0.07, 0.022, ['#e0502c', '#f7f5ee'])
    s.add(ratunek, m * 0.6, top + 0.4, 0.95 - 0.046)
  }
  beam(s, [-0.68, top + 1.1, 0.95], [0.68, top + 1.1, 0.95], 0.05, 0.05, STAL, {caps: true})
  for (const k of [-0.36, 0.36]) stick(s, [k, top + 1.08, 0.95], [k, top + 1.0, 0.95], 0.008, STAL)
  w.boards.push({x: 0, y: top + 0.95, z: 0.95, w: 1.1, h: 0.17})
  s.as({neon: 1, season: 'czysty'}, q => q.box(0, top + 1.066, 0.95, 0.5, 0.014, 0.03, '#fff0cc', {bottom: true}))
  s.add(mewa(), 0.3, top + 1.125, 0.95, 1.2 + v, 1.35)
  w.lamps.push({x: 0, z: 0.9, r: 1.8, color: '#ffe2a8', power: 1})

  // Wiata zbita z tego, co przypłynęło: blacha falista na dachu i bulaj zamiast okna
  const bok = v % 2 ? -1 : 1
  const [x, z, wide] = [-1.0 * bok, 1.24, 0.8]
  for (const k of [-1, 1]) {
    s.box(x + (k * wide) / 2, top, z + 0.17, 0.04, 0.5, 0.04, '#6f4a2c')
    s.box(x + (k * wide) / 2, top, z - 0.14, 0.04, 0.56, 0.04, '#6f4a2c')
  }
  for (let i = 0; i < 6; i++) s.box(x, top + 0.05 + i * 0.073, z + 0.17, wide, 0.066, 0.02, [akcent, '#f3eee2'][i % 2]!, {bottom: true})
  for (const side of [0, 2] as const) {
    const zz = z + 0.17 + (side ? -0.012 : 0.012)
    const krag = (r: number, lift: number, color: string): void => {
      const at = K.onWall(side, x - 0.16, top + 0.34, zz, lift)
      for (let i = 0; i < 9; i++) {
        const [a, b] = [(i / 9) * Math.PI * 2, ((i + 1) / 9) * Math.PI * 2]
        s.tri(at(0, 0), at(Math.cos(a) * r, Math.sin(a) * r), at(Math.cos(b) * r, Math.sin(b) * r), color, lift > 0.006 ? 1 : 0)
      }
    }
    krag(0.095, 0.004, C.gold)
    s.as({gloss: 0.9}, () => krag(0.07, 0.008, '#8fc0d2'))
  }
  for (const k of [-1, 1]) s.box(x + (k * wide) / 2, top + 0.06, z + 0.03, 0.016, 0.3, 0.26, '#c79a63', {bottom: true})
  // Dach pochyły: fale blachy i okap na tyle szeroki, żeby kapało komuś innemu
  const fala = 9
  for (let i = 0; i < fala; i++) {
    const [a, b] = [x - wide / 2 - 0.07 + ((wide + 0.14) * i) / fala, x - wide / 2 - 0.07 + ((wide + 0.14) * (i + 1)) / fala]
    const up = (k: number): number => (k % 2 ? 0.018 : 0)
    const [f, t] = [
      [top + 0.5, z + 0.235],
      [top + 0.6, z - 0.25]
    ] as const
    const [p, q] = [up(i), up(i + 1)]
    K.plat(s, [a, f[0] + p, f[1]], [b, f[0] + q, f[1]], [b, t[0] + q, t[1]], [a, t[0] + p, t[1]], i % 2 ? '#aab4bd' : '#bcc5cc', '#5f6873')
  }
  s.add(K.seat(), x + 0.05, top, z + 0.07)
  s.as({neon: 1, season: 'czysty'}, q => q.ico(x + 0.22, top + 0.5, z - 0.05, 0.03, '#ffe2a3', {seed: 1}))
  w.lamps.push({x, z: z - 0.1, r: 1.5, color: '#ffd59a', power: 0.9})

  // Po drugiej stronie żurawik, skrzynki i lina, która czeka na węzeł
  const [cx, cz] = [1.3 * bok, 1.3]
  s.box(cx, top, cz, 0.13, 0.05, 0.13, STAL)
  s.cylinder(cx, top, cz, 0.032, 0.62, ZOLTY, {sides: 7})
  s.tube(
    [
      [cx, top + 0.6, cz],
      [cx - 0.02 * bok, top + 0.74, cz - 0.03],
      [cx - 0.12 * bok, top + 0.83, cz - 0.14],
      [cx - 0.28 * bok, top + 0.86, cz - 0.32]
    ],
    0.022,
    ZOLTY,
    {sides: 5}
  )
  const [hx, hz] = [cx - 0.26 * bok, cz - 0.3]
  stick(s, [hx, top + 0.86, hz], [hx, top + 0.36, hz], 0.005, '#26262e')
  s.box(cx + 0.05 * bok, top + 0.2, cz, 0.07, 0.08, 0.1, STAL)
  // Ładunek na haku: arbuz, kaktus, beczka albo fotel prezesa, każdy „tylko na chwilę”
  s.look({season: 'czysty', gloss: 0.4})
  if (v === 0) s.ico(hx, top + 0.27, hz, 0.085, ['#3f8f45', '#5fae4a', '#2f7a3a'], {detail: 1, squash: 0.9})
  else if (v === 1) {
    s.cylinder(hx, top + 0.1, hz, 0.055, 0.09, '#c67c5b', {sides: 7, r2: 0.07, top: '#5a4030'})
    s.cylinder(hx, top + 0.18, hz, 0.04, 0.17, '#4f8f45', {sides: 6, r2: 0.034, top: '#5fa050'})
    s.box(hx + 0.055, top + 0.23, hz, 0.07, 0.034, 0.034, '#4f8f45', {bottom: true})
    s.box(hx + 0.078, top + 0.25, hz, 0.034, 0.065, 0.034, '#5fa050')
  } else if (v === 2) s.add(beczka(), hx, top + 0.19, hz, 0, 1.2)
  else {
    s.box(hx, top + 0.15, hz, 0.17, 0.07, 0.16, '#a84c35', {bottom: true})
    s.box(hx, top + 0.2, hz + 0.07, 0.17, 0.17, 0.04, '#b5533a', {bottom: true})
    for (const m of [-1, 1]) s.box(hx + m * 0.09, top + 0.15, hz, 0.04, 0.12, 0.16, '#b5533a', {bottom: true})
  }
  s.look({season: 'odsniezany'})
  for (const [i, [bx, bz, by, k]] of (
    [
      [0.86, 1.34, 0, 0.19],
      [1.04, 1.36, 0, 0.15],
      [0.88, 1.35, 0.16, 0.14]
    ] as const
  ).entries()) {
    s.box(bx * bok, top + by, bz, k, k * 0.82, k, ['#c79a63', '#b98a55', '#ad7f4b'][i]!, {top: '#d8b07a'})
    for (const side of [0, 1, 2, 3] as const) {
      const [ox, oz] = [side === 1 ? k / 2 : side === 3 ? -k / 2 : 0, side === 0 ? k / 2 : side === 2 ? -k / 2 : 0]
      decal(s, side, bx * bok + ox, top + by + k * 0.41, bz + oz, k * 0.94, 0.022, '#8a6238', 0, 0.003)
    }
  }
  for (let i = 0; i < 4; i++) {
    s.cylinder(0.78 * bok, top + i * 0.016, 1.02, 0.085 - i * 0.012, 0.016, i % 2 ? '#c9b88c' : '#d8c8a0', {sides: 9})
  }
  lampAt(w, K.oldLamp(), 1.4 * bok, 0.98)
  // Jedno szczudło po ostatnim sztormie chodzi w gipsie
  s.look({season: 'czysty'})
  s.cylinder(1.38, -0.17, 0.6, 0.066, 0.11, '#fbf7ee', {sides: 7})
  for (const y of [-0.15, -0.09]) s.cylinder(1.38, y, 0.6, 0.069, 0.012, '#d9d2c2', {sides: 7})
  decal(s, 2, 1.38, -0.115, 0.535, 0.035, 0.012, '#d8322a', 0, 0.006)
  decal(s, 2, 1.38, -0.115, 0.535, 0.012, 0.035, '#d8322a', 0, 0.006)
  s.look()
}

export const WODA: Record<string, (w: Work) => void> = {
  'woda-pomost': pomost,
  'woda-ponton': ponton,
  'woda-wiata': wiataNadWoda,
  'woda-rampa': rampaZDesek,
  'woda-latarnia': latarnia,
  'woda-molo': molo,
  'woda-przeprawa': przeprawa,
  'woda-keja': keja,
  'woda-terminal': terminal,
  'woda-dworzec': dworzec,
  'woda-baza': baza,
  'woda-pirs': pirs
}
