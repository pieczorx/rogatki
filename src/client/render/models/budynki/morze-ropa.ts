import type {Random} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {kontener} from '../../statki/ladunek.ts'
import {beczka, kolo, reling} from '../../statki/osprzet.ts'
import {
  antenna,
  awning,
  bush,
  door,
  figure,
  flagpole,
  flatRoof,
  glass,
  globe,
  letters,
  neon,
  nth,
  OGIEN,
  on,
  pane,
  panes,
  patch,
  plate,
  shell,
  shine,
  sign,
  slab,
  spin,
  spread,
  T,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {SKLADY} from '../sklady.ts'
import {beam, stick, variants} from '../tools.ts'
import {
  cysterna,
  drabina,
  dystrybutor,
  hamak,
  kapsula,
  kask,
  klab,
  kolnierz,
  krata,
  ladowisko,
  miedzy,
  naObwodzie,
  opona,
  plomien,
  podest,
  rura,
  schodnia,
  smiglowiec,
  tablica,
  TAU,
  wrobel,
  zawor,
  zbiornik
} from './morze-ropa-czesci.ts'
import {DECHY, DESKI, lampaMorska, mewa, poler, szyld, zwoj} from './port-klocki.ts'

// Ropa: platforma ją wyciąga, rafineria gotuje, zbiorniki udają, że mają dno, a stacja sprzedaje ją z powrotem na wodzie.
// Front na +Z. Na morzu (`naMorzu`) deski są na wysokości lądu, a tafla leży 0.22 niżej.

const DNO = -0.98
const STAL = '#7d8894'
const STAL_C = '#4b5663'

// --- Platforma ---

/** Wierzch głównego pokładu: wysoko, bo sztormowa fala nie pyta o zgodę */
const POKLAD = 1.5

/** Przystanek na dole: stalowy podest, do którego dobija pirs, i schodnia na górę */
function zejscie(s: Shape, x0: number, x1: number, kolor: string, wiesza = false): void {
  const [z0, z1] = [1.44, 2.0]
  s.as({season: 'odsniezany'}, q => {
    q.box(0, DESKI - 0.08, (z0 + z1) / 2, 2.3, 0.08, z1 - z0, STAL_C, {bottom: true, top: '#8c969f'})
    for (let i = 0; i < 9; i++) q.box(-1.0 + i * 0.25, DESKI, (z0 + z1) / 2, 0.2, 0.008, z1 - z0 - 0.08, i % 2 ? '#9aa4ac' : '#a5aeb5')
    q.box(0, DESKI - 0.05, z1 - 0.01, 2.32, 0.065, 0.03, kolor, {bottom: true})
  })
  for (const x of [-1.05, 1.05]) {
    s.cylinder(x, DNO, 1.84, 0.055, DESKI - DNO - 0.06, kolor, {sides: 6})
    // Podest trzyma się nóg, a gdy są za daleko, wisi na cięgnach pod kadłubem
    if (wiesza) stick(s, [x, DESKI - 0.04, 1.47], [x, POKLAD - 0.48, 1.34], 0.028, kolor)
    else stick(s, [x, -0.5, 1.84], [x * 1.1, 0.1, 1.16], 0.03, kolor)
  }
  poler(s, -1.02, 1.9)
  schodnia(s, [x0, DESKI, 1.57], [x1, POKLAD, 1.57], 0.24, STAL, kolor)
  // Spocznik na górze: stąd wchodzi się na pokład bokiem
  const k = Math.sign(x1 - x0)
  const gora = x1 + k * 0.17
  s.box(gora, POKLAD - 0.05, 1.54, 0.34, 0.05, 0.3, kolor, {bottom: true, top: '#a5aeb5'})
  for (const [x, z] of [
    [x1, 1.68],
    [gora + k * 0.16, 1.68],
    [gora + k * 0.16, 1.4]
  ] as const)
    stick(s, [x, POKLAD, z], [x, POKLAD + 0.19, z], 0.01, kolor)
  stick(s, [x1, POKLAD + 0.19, 1.68], [gora + k * 0.16, POKLAD + 0.19, 1.68], 0.01, kolor)
  stick(s, [gora + k * 0.16, POKLAD + 0.19, 1.68], [gora + k * 0.16, POKLAD + 0.19, 1.4], 0.01, kolor)
  for (const x of [-0.95, 0.95]) opona(s, x + Math.sign(x) * 0.2, -0.06, 1.72, 0.11, (Math.sign(x) * Math.PI) / 2)
}

/** Wieża wiertnicza na podmurówce z belek: po niej platformę widać z drugiego brzegu */
function wieza(
  s: Shape,
  x: number,
  z: number,
  o: {a: number; h: number; pola: number; colors: string | readonly string[]; oslona: string; y?: number}
): void {
  const y = o.y ?? POKLAD
  const {a, h} = o
  const pod = 0.38
  // Prewentery: czerwone beczki, które mają nie wybuchnąć
  s.cylinder(x, y, z, 0.1, pod, '#c4392c', {sides: 8}).cylinder(x, y + 0.1, z, 0.15, 0.08, '#e0502c', {sides: 8})
  for (const m of [-1, 1]) {
    s.box(x + m * (a + 0.06), y, z, 0.1, pod, a * 2 + 0.3, STAL_C)
    stick(s, [x + m * (a + 0.02), y + 0.02, z + a], [x - m * (a + 0.02), y + pod, z + a], 0.022, STAL)
  }
  const [f, w] = [y + pod, a * 2 + 0.44]
  s.box(x, f, z, w, 0.06, w, o.oslona, {bottom: true, top: '#99a3aa'})
  // Ściany z blachy chronią kark wiertacza od wiatru
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w - 0.05, w - 0.05, side, f + 0.06)
    const long = side ? w - 0.03 : w * 0.3
    const mid = side ? 0 : -w * 0.34
    slab(s, q, mid, 0, long, 0.24, 0.016, o.oslona, {from: 0.002, bottom: false})
    for (const k of spread(Math.round(long / 0.2), long)) plate(s, q, mid + k, 0, 0.018, 0.24, shade(o.oslona, 0.82), 0.021)
  }
  const [y0, y1] = [f + 0.06, f + 0.06 + h]
  krata(s, [x, y0, z], [x, y1, z], a, 0.115, o.pola, o.colors, {pas: 0.052, r: 0.015})
  // Krążki na czubku, lampa dla samolotów i flaga
  s.box(x, y1, z, 0.36, 0.05, 0.36, STAL_C, {bottom: true}).box(x, y1 + 0.05, z, 0.16, 0.12, 0.1, '#f0bf2a')
  stick(s, [x + 0.12, y1 + 0.05, z + 0.12], [x + 0.12, y1 + 0.3, z + 0.12], 0.012, STAL)
  neon(s, q => q.ico(x + 0.12, y1 + 0.33, z + 0.12, 0.045, '#ff4a35'))
  flagpole(s, x - 0.1, z - 0.1, 0.42, y1 + 0.05)
  // Lampy robocze na narożnikach: nocą wieżę widać tak samo daleko jak w dzień
  neon(s, q => {
    for (const k of [0.02, 0.3, 0.62]) {
      const r = a * (1 - k) + 0.115 * k + 0.03
      for (const m of [-1, 1]) q.box(x + m * r, y0 + h * k + 0.1, z + r, 0.045, 0.04, 0.045, '#fff0c4', {bottom: true})
    }
  })
  // Półka pomostowego i rury, które czekają na swoją kolej
  const g = y0 + h * 0.5
  const r = a * 0.56 + 0.1
  s.box(x + r, g, z, 0.2, 0.03, 0.44, '#f0bf2a', {bottom: true})
  for (let i = 0; i < 4; i++) stick(s, [x + a * 0.62, y0, z - 0.16 + i * 0.1], [x + r - 0.1, g + 0.2, z - 0.1 + i * 0.06], 0.014, '#9aa5ad')
  // Wielokrążek wisi na linach, a pod nim kręci się żerdź
  const k = y0 + h * 0.36
  s.box(x, k, z, 0.15, 0.2, 0.11, '#f0bf2a', {bottom: true}).box(x, k - 0.06, z, 0.07, 0.06, 0.07, T.czern, {bottom: true})
  for (const m of [-0.04, 0.04]) stick(s, [x + m, k + 0.2, z], [x + m * 0.6, y1, z], 0.007, '#3a3f4a')
  const zerdz = new Shape().look({season: 'czysty', gloss: 0.5})
  const dl = k - 0.06 - y0
  for (let i = 0; i < 6; i++) zerdz.box(0, (dl * i) / 6, 0, 0.045, dl / 6, 0.045, i % 2 ? '#e8ecee' : '#8b94a1')
  zerdz.box(0, 0.05, 0, 0.26, 0.035, 0.05, '#f0bf2a', {bottom: true}).box(0, 0.05, 0, 0.05, 0.035, 0.26, '#f0bf2a', {bottom: true})
  spin(s, {shape: zerdz, x, y: y0, z, axis: 'y', spins: 420})
  kask(s, x - a * 0.5, y0, z + a * 0.55)
  shine(s, x, z, 1.6, '#ffe6b8', 0.8)
}

/** Kontenery mieszkalne: piętro na piętrze, a w każdym oknie ktoś, kto właśnie skończył zmianę */
function bytowka(s: Shape, x: number, z: number, w: number, d: number, pietra: readonly string[], random: Random, balkon: 1 | 3): number {
  const h = 0.42
  for (const [i, c] of pietra.entries()) {
    const y = POKLAD + i * h
    shell(s, x, y, z, w, h, d, c, shade(c, 0.95))
    s.box(x, y + h - 0.035, z, w + 0.07, 0.035, d + 0.07, '#e9ecec', {bottom: true, top: '#b9c1c6'})
    for (const side of [0, 1, 2, 3] as const) {
      const q = wallOf(x, z, w, d, side, y)
      const long = side % 2 ? d : w
      const n = Math.round(long / 0.3)
      for (let k = 0; k <= n; k++) plate(s, q, (k / n - 0.5) * (long - 0.03), 0.01, 0.022, h - 0.05, shade(c, 0.82), 0.004)
      if (side === balkon) {
        // Galeria ze schodami przeciwpożarowymi
        slab(s, q, 0, -0.015, long, 0.025, 0.17, '#f0bf2a')
        for (const a of [-long / 2 + 0.02, 0, long / 2 - 0.02])
          slab(s, q, a, 0.01, 0.014, 0.14, 0.014, '#f0bf2a', {from: 0.15, bottom: false})
        slab(s, q, 0, 0.14, long, 0.014, 0.014, '#f0bf2a', {from: 0.15})
        slab(s, q, -long * 0.3, 0.01, 0.15, 0.32, 0.012, '#c4392c', {bottom: false})
        for (const a of [0.02, long * 0.32]) pane(s, q, a, 0.14, 0.15, 0.14, random, {frame: T.biel, lit: 0.8})
      } else for (const a of spread(n, long)) pane(s, q, a, 0.14, 0.14, 0.14, random, {frame: T.biel, lit: 0.75})
    }
  }
  return POKLAD + pietra.length * h
}

/** Żuraw pokładowy z kratowym wysięgnikiem i tym, co dziś przypłynęło */
function zuraw(s: Shape, x: number, z: number, tip: Vec, kolor: string, ladunek: number): void {
  const y = POKLAD
  s.cylinder(x, y, z, 0.14, 0.46, '#e9ecec', {sides: 8}).cylinder(x, y + 0.46, z, 0.2, 0.05, STAL_C, {sides: 8})
  const t = Math.atan2(-(tip[2] - z), tip[0] - x)
  const one = new Shape()
  one
    .box(-0.06, 0, 0, 0.44, 0.22, 0.26, kolor, {bottom: true, top: shade(kolor, 1.1)})
    .box(-0.26, 0.02, 0, 0.12, 0.18, 0.3, STAL_C, {bottom: true})
  one.box(0.06, 0.02, 0.2, 0.2, 0.24, 0.15, T.biel, {bottom: true})
  glass(one, q => {
    plate(q, wallOf(0.06, 0.2, 0.2, 0.15, 1), 0, 0.09, 0.12, 0.13, T.szyba, 0.005, 1)
    plate(q, wallOf(0.06, 0.2, 0.2, 0.15, 0), 0, 0.09, 0.16, 0.13, T.szyba, 0.005, 1)
  })
  const g = y + 0.51
  s.add(one, x, g, z, t)
  const [c, n] = [Math.cos(t), -Math.sin(t)]
  const pieta: Vec = [x + c * 0.12, g + 0.16, z + n * 0.12]
  const maszt: Vec = [x - c * 0.14, g + 0.62, z - n * 0.14]
  krata(s, pieta, tip, 0.06, 0.035, 7, kolor, {pas: 0.026, r: 0.01, skosy: 'z'})
  stick(s, [x - c * 0.02, g + 0.2, z - n * 0.02], maszt, 0.025, kolor)
  stick(s, [x - c * 0.24, g + 0.18, z - n * 0.24], maszt, 0.018, kolor)
  for (const f of [0.55, 0.98]) stick(s, maszt, miedzy(pieta, tip, f), 0.007, '#3a3f4a')
  // Hak i siatka z zaopatrzeniem: herbata, cukier, skarpety
  const dol = tip[1] - 0.8
  stick(s, tip, [tip[0], dol + 0.2, tip[2]], 0.007, '#3a3f4a')
  s.box(tip[0], dol + 0.18, tip[2], 0.05, 0.07, 0.05, '#f0bf2a', {bottom: true})
  if (ladunek) {
    for (const m of [-1, 1])
      for (const k of [-1, 1]) stick(s, [tip[0], dol + 0.2, tip[2]], [tip[0] + m * 0.12, dol, tip[2] + k * 0.09], 0.005, '#3a3f4a')
    s.box(tip[0], dol - 0.2, tip[2], 0.3, 0.2, 0.22, '#2f78b0', {bottom: true}).box(tip[0], dol - 0.14, tip[2], 0.305, 0.06, 0.225, T.biel)
  } else {
    s.ico(tip[0], dol + 0.02, tip[2], 0.14, ['#a8753f', '#8fae6a', '#c9a04a'], {jag: 0.18, seed: 4})
    for (let i = 0; i < 4; i++)
      stick(s, [tip[0], dol + 0.2, tip[2]], [tip[0] + Math.cos(i * 1.57) * 0.13, dol, tip[2] + Math.sin(i * 1.57) * 0.13], 0.006, '#d8c8a0')
  }
}

/** Pochodnia na wysięgniku: co zbędne, to w ogień, a mewy mają ciepło */
function pochodnia(s: Shape, od: Vec, kon: Vec, kolor: string | readonly string[], k = 0.62): void {
  krata(s, od, kon, 0.13, 0.05, 6, kolor, {boki: 3, pas: 0.034, r: 0.012, skosy: 'z'})
  rura(s, [[od[0], od[1] - 0.1, od[2]], kon, [kon[0], kon[1] + 0.16, kon[2]]], 0.026, '#9aa5ad', 5)
  s.cylinder(kon[0], kon[1] + 0.12, kon[2], 0.05, 0.1, T.czern, {sides: 7, r2: 0.07})
  plomien(s, kon[0], kon[1] + 0.2, kon[2], k)
  shine(s, kon[0], kon[2], 2.4, OGIEN, 1)
}

/** Stos rur wiertniczych w ramie */
function rury(s: Shape, x: number, y: number, z: number, l: number, n: number, r = 0.05): void {
  for (let w = 0; w < 3; w++)
    for (let i = 0; i < n - w; i++)
      s.barrel(
        x,
        y + 0.04 + r + w * r * 1.72,
        z + (i - (n - w - 1) / 2) * r * 2.02,
        r,
        l - ((i * 3 + w) % 3) * 0.05,
        (i + w) % 3 ? '#8f9aa3' : '#a5836a',
        {
          sides: 6,
          cap: '#3a3f4a'
        }
      )
  for (const m of [-0.36, 0.36]) {
    s.box(x + m * l, y, z, 0.05, 0.04, n * r * 2.1 + 0.1, '#f0bf2a')
    for (const k of [-1, 1]) s.box(x + m * l, y, z + k * (n * r + 0.06), 0.05, 0.3, 0.035, '#f0bf2a')
  }
}

/** Silosy na cement: trzy białe butle na nóżkach */
function silosy(s: Shape, x: number, y: number, z: number, n: number, along: 'x' | 'z', pas: string): void {
  for (let i = 0; i < n; i++) {
    const k = (i - (n - 1) / 2) * 0.3
    const [px, pz] = along === 'x' ? [x + k, z] : [x, z + k]
    s.as({gloss: 0.3}, q =>
      q.lathe(
        px,
        y,
        pz,
        [
          [0.04, 0.03],
          [0.13, 0.17],
          [0.13, 0.42],
          [0.13, 0.5],
          [0.13, 0.66],
          [0.04, 0.74]
        ],
        ['#c9d0d4', '#eef0ef', pas, '#eef0ef', '#dfe3e4'],
        8
      )
    )
    for (const a of [-0.1, 0.1]) s.box(px + a, y, pz, 0.022, 0.2, 0.022, STAL_C)
  }
}

/** Kapsuła ratunkowa na żurawikach przy prawej burcie */
function ratunek(s: Shape, z: number, kolor: string): void {
  kapsula(s, 1.87, POKLAD + 0.2, z, 0.62, Math.PI / 2)
  for (const k of [-0.2, 0.2]) {
    stick(s, [1.7, POKLAD, z + k], [1.72, POKLAD + 0.46, z + k], 0.02, kolor)
    stick(s, [1.72, POKLAD + 0.46, z + k], [1.9, POKLAD + 0.42, z + k], 0.016, kolor)
  }
}

interface Poklad {
  x: number
  z0: number
  z1: number
  rant: string
  wierzch: string
  rail: string
  /** Przerwa w barierce na końcu schodni */
  brama: readonly [number, number]
}
function poklad(s: Shape, o: Poklad): void {
  const {x, z0, z1} = o
  const [mid, d] = [(z0 + z1) / 2, z1 - z0]
  // Dźwigary pod spodem, bo z pirsu patrzy się właśnie tam
  s.box(0, POKLAD - 0.26, mid, x * 2 - 0.3, 0.16, d - 0.3, STAL_C, {bottom: true})
  for (const k of [-0.34, 0, 0.34]) s.box(k * x * 2, POKLAD - 0.33, mid, 0.1, 0.08, d - 0.34, shade(STAL_C, 0.8), {bottom: true})
  s.as({season: 'odsniezany'}, q => q.box(0, POKLAD - 0.1, mid, x * 2, 0.1, d, o.rant, {bottom: true, top: o.wierzch}))
  for (const side of [0, 1, 2, 3] as const)
    plate(s, wallOf(0, mid, x * 2, d, side, POKLAD - 0.1), 0, 0.074, side % 2 ? d : x * 2, 0.026, T.biel, 0.003)
  const e = 0.035
  const [l, r, f, n] = [-x + e, x - e, z1 - e, z0 + e]
  reling(
    s,
    [
      [o.brama[1], POKLAD, f],
      [r, POKLAD, f],
      [r, POKLAD, n],
      [l, POKLAD, n],
      [l, POKLAD, f],
      [o.brama[0], POKLAD, f]
    ],
    0.19,
    o.rail,
    {step: 0.42, r: 0.01}
  )
}

/** Stężenia między nogami: romby jak na prawdziwym fundamencie z rur */
function stezenia(s: Shape, nogi: readonly ((y: number) => Vec)[], r: number, color: string): void {
  for (const [i, a] of nogi.entries()) {
    const b = nogi[(i + 1) % nogi.length]!
    const [A, B] = [a(0.16), b(0.16)]
    const t = (p: Vec, q: Vec, g = r): void => void s.tube([p, q], g, color, {sides: 5, caps: false})
    t(A, B)
    for (const p of [A, B]) {
      t(p, miedzy(a(1.2), b(1.2), 0.5))
      t(p, miedzy(a(-0.9), b(-0.9), 0.5))
    }
  }
}

/** Platforma na kratowym fundamencie: żółte nogi z rur, wieża w biało-czerwone pasy */
function kratowa(random: Random): Shape {
  const s = new Shape()
  const zolty = '#eeb022'
  const [z0, z1] = [-1.95, 1.4]
  const zc = (z0 + z1) / 2
  const nogi = (
    [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ] as const
  ).map(([mx, mz]) => (y: number): Vec => {
    const k = (y - DNO) / (1.3 - DNO)
    return [mx * (1.58 - 0.26 * k), y, zc + mz * (1.46 - 0.24 * k)]
  })
  for (const noga of nogi) {
    s.tube([noga(DNO), noga(1.28)], 0.11, zolty, {sides: 8, caps: false})
    s.tube([noga(-0.34), noga(-0.13)], 0.122, '#55703f', {sides: 8, caps: false})
    s.tube([noga(0.62), noga(0.78)], 0.118, '#2f323b', {sides: 8, caps: false})
  }
  stezenia(s, nogi, 0.05, zolty)
  poklad(s, {x: 1.8, z0, z1, rant: '#c4392c', wierzch: '#7f8f8b', rail: zolty, brama: [0.66, 1.0]})
  // Dolny pokład: pompy, lampy i ciepły kąt na papierosa, którego nie wolno zapalić
  s.box(-0.3, 0.68, -0.5, 1.9, 0.06, 1.7, STAL, {bottom: true, top: '#98a2a9'})
  for (const [x, z] of [
    [-1.2, 0.3],
    [0.6, 0.3],
    [0.6, -1.3],
    [-1.2, -1.3]
  ] as const)
    stick(s, [x, 0.7, z], [x, 1.26, z], 0.022, zolty)
  for (const [i, x] of [-0.95, 0.3].entries()) {
    s.barrel(x, 0.86, 0.1, 0.1, 0.34, i ? '#2f8a5c' : '#2f78b0', {sides: 8, cap: '#c9ced6'}).box(x, 0.74, 0.1, 0.3, 0.05, 0.14, STAL_C)
  }
  neon(s, q => {
    for (const x of [-1, 0.4]) q.box(x, 1.2, 0.28, 0.24, 0.03, 0.05, '#ffe9b8', {bottom: true})
  })
  // Rury do złoża: środkową idzie wszystko, co ważne
  const [dx, dz] = [-0.62, -0.62]
  s.cylinder(dx, DNO, dz, 0.12, 2.2, '#c9d0d4', {sides: 8})
  for (const [x, z] of [
    [-0.25, -0.3],
    [-0.98, -0.3],
    [-0.98, -0.95],
    [-0.25, -0.95]
  ] as const)
    s.cylinder(x, DNO, z, 0.05, 1.7, '#d5602c', {sides: 6})
  zejscie(s, -0.78, 0.68, zolty)
  wieza(s, dx, dz, {a: 0.46, h: 3.2, pola: 7, colors: ['#d23a2c', '#f2eee4'], oslona: '#3f7f9c'})
  const gora = bytowka(s, 1.02, -1.1, 1.16, 1.2, ['#e9e4d6', '#e9e4d6', '#d8d2c4'], random, 3)
  // Lądowisko wystaje za burtę na zastrzałach
  for (const [x, z] of [
    [0.5, -1.6],
    [1.5, -1.6],
    [1.5, -0.6],
    [0.5, -0.6]
  ] as const)
    stick(s, [x, gora - 0.02, z], [x, gora + 0.16, z], 0.025, STAL_C)
  ladowisko(s, 1.14, gora + 0.14, -1.06, 0.84, '#4f7f6f', -0.4)
  antenna(s, 0.52, gora, -0.56, 0.5)
  zuraw(s, 1.38, 0.72, [1.92, 3.74, 1.5], '#f07a2a', 1)
  pochodnia(s, [-1.5, POKLAD, -1.66], [-1.95, 3.5, -1.95], ['#d23a2c', '#f2eee4'])
  // Na pokładzie: rury, pochylnia do wieży, silosy i kontener z kanapkami
  rury(s, -1.0, POKLAD, 0.86, 1.24, 5)
  s.quad([-0.8, POKLAD + 0.26, 0.56], [-0.44, POKLAD + 0.26, 0.56], [-0.44, POKLAD + 0.44, 0.06], [-0.8, POKLAD + 0.44, 0.06], zolty)
  silosy(s, -1.5, POKLAD, -0.62, 3, 'z', '#d5602c')
  kontener(s, 0.42, POKLAD, 0.1, 0.5, '#2f78b0')
  kontener(s, 0.42, POKLAD + 0.212, 0.1, 0.5, '#d8d2c4', 0.06)
  rura(
    s,
    [
      [-0.62, POKLAD + 0.12, -1.0],
      [-0.62, POKLAD + 0.12, -1.72],
      [0.32, POKLAD + 0.12, -1.72],
      [0.32, POKLAD + 0.5, -1.72]
    ],
    0.045,
    '#e0a02a'
  )
  rura(
    s,
    [
      [-1.5, POKLAD + 0.08, -0.2],
      [-1.5, POKLAD + 0.08, 0.3],
      [0.1, POKLAD + 0.08, 0.3]
    ],
    0.035,
    '#3f7f9c'
  )
  zawor(s, -0.4, POKLAD + 0.1, 0.32, 0.07)
  hamak(s, 0.1, POKLAD, 0.9, 0.35, '#2f78b0')
  ratunek(s, 0, T.biel)
  kask(s, 1.05, POKLAD, 0.1)
  kask(s, 0.84, POKLAD, 1.2, '#2f78b0', 0.3)
  szyld(s, -1.02, 1.42, 'KOŁYSANKA', 0, POKLAD - 0.17, 0.17, '#1d3157', '#ffe9b0', {deep: 0.03, pad: 0.05, neon: 0.9})
  mewa(s, -1.76, POKLAD + 0.22, 0.6, 2.4)
  mewa(s, 0.62, 0.05 + DESKI, 1.88, 0.6)
  shine(s, 0, 1.7, 1.6, '#ffe0a8', 0.8)
  return s
}

/** Półzanurzalna: cztery grube kolumny, żółta wieża i śmigłowiec, który został na obiad */
function polzanurzalna(random: Random): Shape {
  const s = new Shape()
  const czerwony = '#d4472b'
  const [z0, z1] = [-1.95, 1.4]
  const zc = (z0 + z1) / 2
  const rogi = [
    [-1.3, zc + 1.18],
    [1.3, zc + 1.18],
    [1.3, zc - 1.18],
    [-1.3, zc - 1.18]
  ] as const
  // Pontony leżą pod wodą, więc widać je tylko wtedy, gdy morze jest w humorze
  for (const m of [-1, 1]) s.bevel(m * 1.3, DNO, zc, 0.72, 0.44, 3.1, '#8f3a2c', {r: 0.1})
  for (const [x, z] of rogi) {
    s.lathe(
      x,
      DNO + 0.3,
      z,
      [
        [0.34, 0],
        [0.3, 0.3],
        [0.3, 0.56],
        [0.3, 1.24],
        [0.3, 1.42],
        [0.36, 1.9]
      ],
      ['#8f3a2c', '#5f6f3f', czerwony, T.biel, czerwony],
      10
    )
    for (let i = 0; i < 4; i++) plate(s, wall(x, z + 0.288, 0), 0, -0.02 + i * 0.13, 0.1, 0.03, T.biel, 0.006)
  }
  for (const [i, a] of rogi.entries()) {
    const b = rogi[(i + 1) % 4]!
    s.tube(
      [
        [a[0], 0.12, a[1]],
        [b[0], 0.12, b[1]]
      ],
      0.08,
      czerwony,
      {sides: 7, caps: false}
    )
    for (const [p, q] of [
      [a, b],
      [b, a]
    ] as const)
      s.tube([[p[0], 0.2, p[1]], miedzy([p[0], 1.28, p[1]], [q[0], 1.28, q[1]], 0.5)], 0.055, czerwony, {sides: 6, caps: false})
  }
  poklad(s, {x: 1.8, z0, z1, rant: '#f2eee4', wierzch: '#6f8a80', rail: '#f2eee4', brama: [-1.0, -0.66]})
  zejscie(s, 0.78, -0.68, '#eeb022')
  const [dx, dz] = [0.3, -0.5]
  s.cylinder(dx, DNO, dz, 0.13, 2.2, '#e9ecec', {sides: 8})
  for (const [i, y] of [0.0, 0.34, 0.68].entries()) s.cylinder(dx, y, dz, 0.17, 0.12, i % 2 ? '#2f323b' : '#eeb022', {sides: 8})
  wieza(s, dx, dz, {a: 0.52, h: 3.0, pola: 6, colors: '#f0b224', oslona: '#c4392c'})
  const gora = bytowka(s, -1.08, -0.98, 1.06, 1.44, ['#f07a2a', '#efe9dc', '#efe9dc'], random, 1)
  for (const [x, z] of [
    [-1.5, -1.6],
    [-0.65, -1.6],
    [-0.65, -0.4],
    [-1.5, -0.4]
  ] as const)
    stick(s, [x, gora - 0.02, z], [x, gora + 0.16, z], 0.025, STAL_C)
  ladowisko(s, -1.16, gora + 0.14, -1.0, 0.86, '#46616f', 0.5)
  smiglowiec(s, -1.14, gora + 0.2, -1.02, 2.3, '#d4472b')
  zuraw(s, 1.42, 0.5, [1.94, 3.5, 1.56], '#3f7fb0', 0)
  pochodnia(s, [1.5, POKLAD, -1.66], [1.93, 3.3, -1.93], '#eeb022', 0.7)
  rury(s, 0.72, POKLAD, 0.94, 1.1, 4)
  s.quad([0.12, POKLAD + 0.26, 0.66], [0.48, POKLAD + 0.26, 0.66], [0.48, POKLAD + 0.44, 0.24], [0.12, POKLAD + 0.44, 0.24], '#eeb022')
  silosy(s, 1.5, POKLAD, -0.7, 3, 'z', '#3f7fb0')
  kontener(s, -0.3, POKLAD, 0.36, 0.5, '#2f8a5c', Math.PI / 2)
  rura(
    s,
    [
      [0.3, POKLAD + 0.12, -1.05],
      [0.3, POKLAD + 0.12, -1.74],
      [-0.5, POKLAD + 0.12, -1.74]
    ],
    0.05,
    '#eeb022'
  )
  hamak(s, -1.3, POKLAD, 0.36, 0.5, '#c4392c')
  ratunek(s, -0.14, '#eeb022')
  kask(s, -0.84, POKLAD, 1.16)
  kask(s, -0.7, POKLAD, 0.84, '#2f78b0', 0.3)
  szyld(s, 1.02, 1.42, 'KOŁYSANKA', 0, POKLAD - 0.17, 0.17, '#1d3157', '#ffe9b0', {deep: 0.03, pad: 0.05, neon: 0.9})
  mewa(s, 1.76, POKLAD + 0.22, 1.1, 0.4)
  mewa(s, -0.5, DESKI + 0.05, 1.88, 2)
  shine(s, 0, 1.7, 1.6, '#ffe0a8', 0.8)
  return s
}

/** Samopodnośna: przypływa jak barka, opuszcza trzy nogi i udaje, że zawsze tu stała */
function samopodnosna(random: Random): Shape {
  const s = new Shape()
  const [granat, pomarancz] = ['#2f5f86', '#ee7a2a']
  const nogi = [
    [-1.42, 0.78],
    [1.42, 0.78],
    [0.0, -1.58]
  ] as const
  for (const [x, z] of nogi) {
    krata(s, [x, DNO, z], [x, 4.3, z], 0.17, 0.17, 8, ['#e9ecec', '#d23a2c'], {boki: 3, pas: 0.05, r: 0.016, skosy: 'z'})
    s.cylinder(x, 4.3, z, 0.2, 0.05, STAL_C, {sides: 6})
    neon(s, q => q.ico(x, 4.4, z, 0.05, '#ff4a35'))
    // Domki z zębatkami: nimi platforma wspina się po własnych nogach
    s.bevel(x, POKLAD, z, 0.62, 0.34, 0.58, pomarancz, {r: 0.04})
    s.box(x, POKLAD + 0.34, z, 0.5, 0.05, 0.46, STAL_C)
  }
  // Kadłub jak żelazko
  const obrys: [number, number][] = [
    [-1.8, 1.4],
    [1.8, 1.4],
    [1.8, 0.2],
    [0.85, -1.95],
    [-0.85, -1.95],
    [-1.8, 0.2]
  ]
  s.prism(obrys, POKLAD - 0.5, 0.42, granat, {bottom: true})
  s.as({season: 'odsniezany'}, q => q.prism(obrys, POKLAD - 0.08, 0.08, '#eef0ef', {top: '#7f8f96'}))
  const e = 0.97
  reling(
    s,
    [
      [1.0, POKLAD, 1.36],
      [1.8 * e, POKLAD, 1.36],
      [1.8 * e, POKLAD, 0.2],
      [0.85 * e, POKLAD, -1.95 * e],
      [-0.85 * e, POKLAD, -1.95 * e],
      [-1.8 * e, POKLAD, 0.2],
      [-1.8 * e, POKLAD, 1.36],
      [0.66, POKLAD, 1.36]
    ],
    0.19,
    '#f0bf2a',
    {step: 0.46, r: 0.01}
  )
  zejscie(s, -0.78, 0.68, '#eeb022', true)
  const [dx, dz] = [0.62, -0.5]
  s.cylinder(dx, DNO, dz, 0.12, 2.0, '#e9ecec', {sides: 8})
  for (const y of [-0.1, 0.3, 0.7]) s.cylinder(dx, y, dz, 0.15, 0.1, '#eeb022', {sides: 8})
  wieza(s, dx, dz, {a: 0.4, h: 2.5, pola: 6, colors: pomarancz, oslona: '#e9ecec'})
  const gora = bytowka(s, -0.72, -0.42, 0.94, 1.1, ['#efe9dc', '#efe9dc'], random, 3)
  for (const [x, z] of [
    [-1.05, -0.8],
    [-0.4, -0.8],
    [-0.4, -0.05],
    [-1.05, -0.05]
  ] as const)
    stick(s, [x, gora - 0.02, z], [x, gora + 0.16, z], 0.025, STAL_C)
  ladowisko(s, -0.98, gora + 0.14, -0.5, 0.8, '#3f6f62', 0.3)
  pochodnia(s, [0.9, POKLAD, -1.5], [1.9, 3.1, -1.96], ['#e9ecec', '#d23a2c'])
  zuraw(s, 0.3, 0.78, [0.5, 3.3, 1.9], '#f0bf2a', 1)
  rury(s, -0.52, POKLAD, 0.72, 0.98, 4)
  silosy(s, 1.28, POKLAD, -0.1, 2, 'z', granat)
  hamak(s, 0.86, POKLAD, 0.5, -0.4, '#2f8a5c')
  kapsula(s, -1.62, POKLAD + 0.2, -0.3, 0.6, Math.PI / 2 + 0.42)
  kask(s, 0.84, POKLAD, 1.16)
  kask(s, -1.0, POKLAD, 1.16, '#2f78b0', 0.3)
  sign(s, wall(-0.92, 1.4, 0), 'KOŁYSANKA', 0, POKLAD - 0.3, 0.22, null, '#fff4d6', {neon: 0.8})
  mewa(s, -1.4, POKLAD + 0.42, 0.8, 2)
  mewa(s, 0.6, DESKI + 0.05, 1.88, 0.5)
  shine(s, 0, 1.7, 1.6, '#ffe0a8', 0.8)
  return s
}

const platforma = variants(3, (v, random) => nth([kratowa, polzanurzalna, samopodnosna], v)(random))

// --- Rafineria ---

const RURY = ['#d23a2c', '#f0bf2a', '#3f8f5f', '#dfe3e6', '#3f7fb0'] as const

interface Kolumna {
  color: string
  pas: string
  podesty: readonly number[]
  /** Szyjka: od jakiej części wysokości kolumna jest cieńsza i o ile */
  szyjka?: readonly [number, number]
  stal?: string
}
/** Kolumna destylacyjna: na dole smoła, na górze benzyna, a po drodze podesty z widokiem na powiat */
function kolumna(s: Shape, x: number, z: number, r: number, h: number, o: Kolumna): void {
  const [od, k] = o.szyjka ?? [0.97, 1]
  const stal = o.stal ?? '#f0bf2a'
  s.lathe(
    x,
    0,
    z,
    [
      [r * 1.3, 0],
      [r * 1.3, 0.1],
      [r * 1.05, 0.1],
      [r * 1.05, 0.3]
    ],
    [T.betonC, T.beton, shade(o.color, 0.62)],
    9
  )
  const y = 0.3
  const g = h - y
  s.as({gloss: 0.55}, q =>
    q.lathe(
      x,
      y,
      z,
      [
        [r, 0],
        [r, g * 0.3],
        [r, g * 0.35],
        [r, g * (od - 0.04)],
        [r * k, g * od],
        [r * k, g * 0.97],
        [r * k * 0.7, g * 0.97 + r * k * 0.4],
        [0, g * 0.97 + r * k * 0.52]
      ],
      [o.color, o.pas, o.color, shade(o.color, 0.85), shade(o.color, 1.03), o.color, shade(o.color, 1.05)],
      10
    )
  )
  const w = wall(x, z + r * 0.97, 0)
  let dol = 0.1
  for (const f of o.podesty) {
    const at = y + g * f
    podest(s, x, at, z, f > od ? r * k : r, 0.12, stal)
    drabina(s, w, r * (o.podesty.indexOf(f) % 2 ? 0.45 : -0.45), dol, at + 0.1, '#c9d0d4', 0.012)
    dol = at
  }
  neon(s, q => q.box(x, h + r * 0.18, z, 0.035, 0.05, 0.035, '#ff4a35'))
}

/** Kulisty zbiornik na gaz: stoi na nóżkach i wygląda, jakby zaraz miał się potoczyć */
function kula(s: Shape, x: number, z: number, r: number, color: string, pas: string): void {
  const h = r + 0.26
  const n = 5
  for (let i = 0; i < n; i++) {
    const [a, b] = [naObwodzie(x, 0, z, r * 0.94, (i / n) * TAU + 0.5), naObwodzie(x, h, z, r * 0.94, (i / n) * TAU + 0.5)]
    s.tube([a, b], 0.028, '#9fa9b0', {sides: 4, caps: false})
    stick(s, [a[0], 0.06, a[2]], naObwodzie(x, h * 0.72, z, r * 0.94, ((i + 1) / n) * TAU + 0.5), 0.009, '#9fa9b0')
  }
  s.as({gloss: 0.6}, q => q.ico(x, h, z, r, [color, shade(color, 0.95), shade(color, 1.04)], {detail: 1}))
  s.tube(
    [
      [x, h - 0.035, z],
      [x, h + 0.035, z]
    ],
    r * 1.01,
    pas,
    {sides: 14, caps: false}
  )
  s.cylinder(x, h + r * 0.86, z, r * 0.5, 0.04, '#f0bf2a', {sides: 8}).cylinder(x, h + r * 0.94, z, 0.045, 0.14, STAL, {sides: 6})
}

/** Komin w biało-czerwone pasy: cienki, wysoki, z parą na czubku */
function komin(s: Shape, x: number, y: number, z: number, h: number, r: number, base: string): void {
  const k = (t: number): number => r * (1 - 0.3 * t)
  s.lathe(
    x,
    y,
    z,
    [
      [k(0), 0],
      [k(0.5), h * 0.5],
      [k(0.64), h * 0.64],
      [k(0.78), h * 0.78],
      [k(0.9), h * 0.9],
      [k(1), h],
      [k(1) * 0.6, h],
      [0, h - 0.05]
    ],
    [base, T.biel, T.czerwien, T.biel, T.czerwien, T.czern, T.czern],
    8
  )
  neon(s, q => q.box(x + k(1), y + h - 0.02, z, 0.03, 0.035, 0.03, '#ff4a35'))
  klab(s, x, y + h, z, r * 1.25, Math.round(h * 10), 2)
}

/** Piec rurowy: tu ropa robi się gorąca, a zimą schodzi się tu cały zakład */
function piec(s: Shape, x: number, z: number, w: number, kominy: readonly number[], color: string): void {
  const d = 0.46
  for (const m of [-1, 1]) for (const k of [-1, 1]) s.box(x + m * (w / 2 - 0.05), 0, z + k * (d / 2 - 0.05), 0.07, 0.2, 0.07, STAL_C)
  s.box(x, 0.2, z, w, 0.46, d, color, {bottom: true})
  s.box(x, 0.66, z, w, 0.18, d, shade(color, 0.9), {taper: 0.55, top: STAL_C})
  for (const side of [0, 2] as const) {
    const q = wallOf(x, z, w, d, side, 0.2)
    for (const a of spread(4, w)) {
      if (!side) plate(s, q, a, 0.08, 0.1, 0.13, '#33343c', 0.006)
      neon(s, g => plate(g, q, a, 0.1, 0.066, 0.09, '#ff9a3a', 0.01), 0.9)
    }
    for (const y of [0.0, 0.43]) slab(s, q, 0, y, w, 0.03, 0.02, shade(color, 0.7))
  }
  for (const k of kominy) komin(s, x + k, 0.82, z, 1.55, 0.095, '#c9c2b4')
  shine(s, x, z + 0.4, 0.9, '#ffb05a', 0.7)
}

/** Estakada: stalowe bramki, a na nich wszystkie kolory świata, tylko w rurach */
function estakada(s: Shape, x0: number, x1: number, z: number, n: number): void {
  const d = 0.46
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1)
    for (const m of [-1, 1]) s.box(x, 0, z + (m * d) / 2, 0.05, 1.12, 0.05, STAL_C)
    for (const y of [0.72, 1.04]) s.box(x, y, z, 0.05, 0.045, d + 0.14, STAL, {bottom: true})
    if (i) stick(s, [x0 + ((x1 - x0) * (i - 1)) / (n - 1), 0.1, z + d / 2], [x, 0.72, z + d / 2], 0.014, STAL_C)
  }
}

/** Nalewak: daszek z rękawem nad cysterną i ktoś, kto patrzy, czy już się przelewa */
function nalewak(s: Shape, x: number, z: number, kolor: string, auto: string, turn: number): void {
  for (const m of [-1, 1]) s.box(x + m * 0.5, 0, z - 0.32, 0.06, 0.92, 0.06, '#e9ecec')
  s.box(x, 0.9, z - 0.08, 1.2, 0.07, 0.66, kolor, {bottom: true, top: '#d9dee0'})
  neon(s, q => {
    plate(q, wall(x, z + 0.25, 0), 0, 0.925, 1.14, 0.022, '#ffd23f', 0.004)
    for (const m of [-0.3, 0.3]) q.box(x + m, 0.89, z, 0.3, 0.012, 0.06, '#fff3d4', {bottom: true})
  })
  s.box(x, 0.46, z - 0.3, 0.9, 0.03, 0.18, '#f0bf2a', {bottom: true})
  stick(s, [x - 0.44, 0.62, z - 0.22], [x + 0.44, 0.62, z - 0.22], 0.01, '#f0bf2a')
  rura(
    s,
    [
      [x - 0.1, 0.1, z - 0.34],
      [x - 0.1, 0.74, z - 0.34],
      [x - 0.1, 0.74, z],
      [x - 0.1, 0.5, z]
    ],
    0.026,
    '#2b2c33',
    5
  )
  cysterna(s, x, z, turn, auto, '#e9ecec')
  kask(s, x + 0.18, 0.49, z - 0.3, '#e5822c', 0.28)
  shine(s, x, z + 0.3, 1.3, '#ffe9c0', 0.9)
}

/** Siatka na rzadkich słupkach: zakład jest wielki, a słupki kosztują */
function siatka(s: Shape, a: readonly [number, number], b: readonly [number, number]): void {
  const h = 0.27
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6))
  const at = (i: number, y: number): Vec => [a[0] + ((b[0] - a[0]) * i) / n, y, a[1] + ((b[1] - a[1]) * i) / n]
  for (let i = 0; i <= n; i++) stick(s, at(i, 0), at(i, h), 0.014, '#8b94a1')
  for (const y of [h * 0.45, h]) stick(s, at(0, y), at(n, y), 0.008, '#9fa8b2')
}

/** Płot, szlaban i budka, w której zawsze brakuje jednej listy */
function brama(s: Shape, m: number, od: number, kat: number): void {
  const e = 1.94
  const [l, r] = m > 0 ? [od, kat] : [-kat, -od]
  for (const k of [-1, 1]) siatka(s, [k * e, -e], [k * e, e])
  siatka(s, [-e, -e], [e, -e])
  siatka(s, [-e, e], [l, e])
  siatka(s, [r, e], [e, e])
  const b = kat * m + m * 0.16
  s.box(b, 0, 1.66, 0.24, 0.42, 0.26, '#e9e4d6').box(b, 0.42, 1.66, 0.32, 0.045, 0.34, '#c4392c', {bottom: true})
  glass(s, q => {
    for (const side of [0, 1, 3] as const) plate(q, wallOf(b, 1.66, 0.24, 0.26, side), 0, 0.2, 0.17, 0.15, T.szyba, 0.006, 1)
  })
  s.box(kat * m - m * 0.02, 0, 1.86, 0.07, 0.2, 0.07, '#f0bf2a')
  const dl = kat - od - 0.1
  for (let i = 0; i < 5; i++)
    s.box((kat - 0.05) * m - m * dl * ((i + 0.5) / 5), 0.165, 1.86, dl / 5, 0.035, 0.03, i % 2 ? T.biel : '#d23a2c', {bottom: true})
}

const rafineria = variants(2, (v, random) => {
  const s = new Shape()
  const m = v ? -1 : 1
  const X = (x: number): number => x * m
  patch(s, 0, 0, 3.98, 3.98, '#a19c92', 0)
  for (let i = 0; i < 7; i++) patch(s, -1.3 + (i % 4) * 0.86, -1.3 + ((i * 3) % 5) * 0.62, 0.7, 0.5, i % 2 ? '#969188' : '#aaa59a', 1)
  patch(s, X(-0.06), 1.1, 0.86, 1.78, '#5f636f', 2)
  patch(s, X(0.96), 1.0, 1.5, 0.56, '#5f636f', 2)
  for (let i = 0; i < 4; i++) patch(s, X(-0.06), 1.86 - i * 0.28, 0.03, 0.14, T.biel, 3)

  // Kolumny z tyłu, bo wszystko inne jest od nich niższe
  const jasna = v ? '#e6e9e4' : '#dfe3e6'
  const pas = v ? '#3f8f5f' : '#d23a2c'
  const wieze = v
    ? ([
        [-0.5, -1.4, 0.2, 2.9, [0.46, 0.9], undefined],
        [0.06, -1.4, 0.2, 2.9, [0.46, 0.9], undefined],
        [0.74, -1.36, 0.27, 3.7, [0.28, 0.56, 0.93], [0.6, 0.66]]
      ] as const)
    : ([
        [-0.44, -1.36, 0.27, 3.75, [0.28, 0.58, 0.93], [0.62, 0.68]],
        [0.2, -1.46, 0.17, 2.85, [0.45, 0.88], undefined],
        [0.78, -1.3, 0.25, 2.05, [0.42, 0.84], undefined]
      ] as const)
  for (const [x, z, r, h, podesty, szyjka] of wieze) kolumna(s, X(x), z, r, h, {color: jasna, pas, podesty, szyjka})
  if (v) s.box(X(-0.22), 0.3 + 2.6 * 0.46, -1.3, 0.3, 0.03, 0.12, '#f0bf2a', {bottom: true})

  // Estakada i rury: każda skądś wychodzi i dokądś wchodzi
  const ez = -0.55
  estakada(s, X(-0.86), X(1.1), ez, 4)
  for (const [i, c] of RURY.entries()) {
    const z = ez - 0.18 + i * 0.09
    const [x0, x1] = [-1.02 + i * 0.05, 1.2 - i * 0.06]
    rura(
      s,
      [
        [X(x0), 0.14, z + (i - 2) * 0.05],
        [X(x0), 0.8, z],
        [X(x1), 0.8, z],
        [X(x1), i % 2 ? 0.12 : 0.34, z]
      ],
      0.033,
      c,
      5
    )
  }
  for (const [i, [x, z, r, h]] of wieze.entries()) {
    const k = ez - 0.14 + i * 0.13
    const bok = x + (i === 2 ? -1 : 1) * (r + 0.14)
    const gora = h + 0.14
    rura(
      s,
      [
        [X(x), h - 0.02, z],
        [X(x), gora, z],
        [X(bok), gora, z + 0.02],
        [X(bok), 1.14, z + 0.02],
        [X(bok), 1.14, k],
        [X(bok + 0.3), 1.14, k]
      ],
      0.04,
      nth(['#c9d0d4', '#f0bf2a', '#c9d0d4'], i),
      5
    )
  }
  // Chłodnica na estakadzie
  s.as({gloss: 0.5}, q => q.barrel(X(0.5), 1.25, ez, 0.14, 0.86, '#e9ecec', {sides: 10, cap: '#c9d0d4'}))
  for (const k of [0.2, 0.75])
    s.tube(
      [
        [X(k), 1.25, ez],
        [X(k + 0.05), 1.25, ez]
      ],
      0.146,
      pas,
      {sides: 10, caps: false}
    )

  piec(s, X(-0.42), 0.22, 0.78, v ? [-0.18, 0.18] : [0], '#b5a58c')
  for (const x of [-0.6, -0.24])
    rura(
      s,
      [
        [X(x), 0.5, 0.0],
        [X(x), 0.5, -0.18],
        [X(x), 0.72, -0.34]
      ],
      0.03,
      '#8b94a1',
      5
    )

  // Zbiorniki z jednej strony, gaz z drugiej
  zbiornik(s, X(-1.42), -1.36, 0.44, 0.92, {
    color: '#eceeec',
    pas,
    dach: 'kopula',
    sides: 12
  })
  drabina(s, wall(X(-1.42), -1.36 + 0.44 * Math.cos(Math.PI / 12), 0), 0, 0.05, 1.0, '#f0bf2a', 0.014)
  zbiornik(s, X(-1.42), -0.28, 0.44, 0.62, {
    color: '#eceeec',
    pas: '#f0bf2a',
    dach: 'plywa',
    sides: 12,
    schody: [X(2.3), X(0.5)]
  })
  if (v) {
    // Leżące butle na siodłach: dwie na dole, jedna na górze, żadna się nie rusza
    for (const [x, y, c] of [
      [1.2, 0.34, '#eceeec'],
      [1.66, 0.34, '#eceeec'],
      [1.43, 0.74, '#dfe3e6']
    ] as const) {
      s.as({gloss: 0.5}, q =>
        q.barrel(X(x), y, -0.42, 0.205, 1.16, c, {along: 'z', sides: 10}).barrel(X(x), y, -0.42, 0.14, 1.3, c, {along: 'z', sides: 8})
      )
      for (const k of [-0.8, -0.1])
        s.tube(
          [
            [X(x), y, k],
            [X(x), y, k + 0.06]
          ],
          0.211,
          pas,
          {sides: 10, caps: false}
        )
    }
    for (const z of [-0.76, -0.08]) s.box(X(1.43), 0, z, 0.9, 0.2, 0.1, T.betonC)
  } else {
    kula(s, X(1.42), -0.9, 0.38, '#eceeec', '#3f7fb0')
    kula(s, X(1.42), -0.02, 0.38, '#eceeec', '#d23a2c')
  }
  rura(
    s,
    [
      [X(1.14), 0.2, -0.5],
      [X(1.0), 0.2, -0.5],
      [X(1.0), 0.2, 0.4],
      [X(0.9), 0.2, 0.6]
    ],
    0.035,
    '#f0bf2a'
  )
  zawor(s, X(1.0), 0.26, 0.1, 0.08, T.czerwien, m > 0 ? -Math.PI / 2 : Math.PI / 2)

  // Pochodnia wyżej od wszystkich kolumn
  const [px, pz] = [X(1.74), -1.74]
  krata(s, [px, 0, pz], [px, 4.0, pz], 0.15, 0.07, 6, ['#d23a2c', '#eceeec'], {boki: 3, pas: 0.034, r: 0.012, skosy: 'z'})
  s.cylinder(px, 0, pz, 0.035, 4.1, '#aab3b9', {sides: 6}).cylinder(px, 4.04, pz, 0.05, 0.12, T.czern, {sides: 7, r2: 0.075})
  plomien(s, px, 4.14, pz, 0.7)
  shine(s, px, pz, 2.6, OGIEN, 1)

  // Biuro z prezesem na dachu
  const [bx, bz, w, d, h] = [X(-1.2), 1.32, 1.24, 0.74, 0.98]
  const mur = v ? '#dfe6dc' : '#efe6d0'
  s.box(bx, 0, bz, w + 0.06, 0.06, d + 0.06, T.betonC)
  shell(s, bx, 0, bz, w, h, d, mur)
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(bx, bz, w, d, side)
    const long = side % 2 ? d : w
    plate(s, q, 0, 0.47, long, 0.06, pas, 0.004)
    const at = spread(side % 2 ? 2 : 4, long * 0.96)
    panes(s, q, side ? at : at.filter((_, i) => i !== (v ? 1 : 2)), side ? [0.16, 0.62] : [0.16], 0.17, 0.2, random, {
      frame: T.biel,
      sill: side ? undefined : T.biel
    })
    if (!side) panes(s, q, at, [0.62], 0.17, 0.2, random, {frame: T.biel, sill: T.biel})
  }
  const front = wallOf(bx, bz, w, d, 0)
  door(s, front, v ? -0.15 : 0.15, pas, {wide: 0.19, h: 0.36, frame: T.biel, roof: '#4b5663', lamp: true})
  flatRoof(s, bx, h, bz, w, d, pas, {h: 0.07})
  tablica(s, bx, h + 0.11, bz + d / 2 - 0.05, 'WRÓBLEN', 0.19, '#1d3157', '#ffd23f')
  s.box(bx - m * 0.1, h, bz - 0.1, 0.34, 0.2, 0.3, T.beton, {top: T.plyta})
  wrobel(s, bx - m * 0.1, h + 0.2, bz - 0.12, 1.12, 0.3)
  shine(s, bx, 1.85, 1.2, '#ffd9a0', 0.9)
  bush(s, bx - m * 0.52, 1.8, 0.1, 3)
  bush(s, bx + m * 0.48, 1.8, 0.08, 6)

  nalewak(s, X(1.08), 1.0, pas, v ? '#2f78b0' : '#d23a2c', v ? 0 : Math.PI)
  brama(s, m, -0.5, 0.38)
  for (const [x, c] of [
    [1.5, '#3f7fb0'],
    [1.66, '#d23a2c'],
    [1.58, '#f0bf2a']
  ] as const)
    s.cylinder(X(x), 0, x === 1.58 ? 1.56 : 1.7, 0.075, 0.17, c, {sides: 6, top: shade(c, 1.2)})
  s.box(X(1.1), 0, 1.84, 0.03, 0.36, 0.03, STAL_C)
  sign(s, wall(X(1.1), 1.855, 0), 'NIE KICHAĆ', 0, 0.38, 0.065, '#f0bf2a', '#26262e', {neon: 0.2, deep: 0.02, pad: 0.03})
  kask(s, X(0.12), 0.02, 0.62)
  lampaMorska(s, X(-0.58), 1.84, 0, 0.82)
  return s
})

// --- Zbiorniki paliw ---

/** Dwa wielkie zbiorniki stoją zawsze w tym samym miejscu, bo na ich ściankach leżą słupki poziomu ze `SKLADY` */
const WIELKIE = [
  [-0.47, -0.42, 0.45, 1.06],
  [0.5, -0.46, 0.41, 1.34]
] as const

const zbiornikiPaliw = variants(3, v => {
  const s = new Shape()
  const [pa, pb] = nth(
    [
      ['#f0bf2a', '#d23a2c'],
      ['#3f8f5f', '#e5822c'],
      ['#3f7fb0', '#f0bf2a']
    ] as const,
    v
  )
  const biel = '#f1f1ec'
  patch(s, 0, 0, 1.98, 1.98, '#a8a398', 0)
  patch(s, 0, -0.42, 1.84, 1.02, '#8f8b82', 1)
  // Murek: gdyby dno jednak się znalazło
  const [x0, z0, z1] = [0.94, -0.95, 0.16]
  const mur = (x: number, z: number, w: number, d: number): void => void s.box(x, 0, z, w, 0.13, d, '#c9c4b8', {top: '#dcd7cb'})
  mur(0, z0, x0 * 2 + 0.07, 0.07)
  for (const m of [-1, 1]) mur(m * x0, (z0 + z1) / 2, 0.07, z1 - z0)
  for (const [a, b] of [
    [-x0, -0.16],
    [0.16, x0]
  ] as const)
    mur((a + b) / 2, z1, b - a + 0.07, 0.07)
  for (const m of [-1, 1]) for (let i = 0; i < 4; i++) s.box(m * (0.17 + i * 0.09), 0.13, z1, 0.05, 0.004, 0.072, '#e0a92e')

  for (const [i, [x, z, r, h]] of WIELKIE.entries()) {
    const m = i ? 1 : -1
    zbiornik(s, x, z, r, h, {
      color: biel,
      pas: i ? pb : pa,
      dach: v === 1 ? 'kopula' : 'stozek',
      schody: [m * 2.7, m * 0.42]
    })
    // Rama słupka poziomu: szyba, za którą stoi towar
    const p = SKLADY['zbiorniki-paliw']!.slupki![i]!
    const w = wall(x, z + r * Math.cos(Math.PI / 16), 0)
    slab(s, w, 0, p.y - 0.035, p.w + 0.05, p.h + 0.07, 0.012, '#33363f')
    plate(s, w, 0, p.y, p.w, p.h, '#d3dee2', 0.0135)
    for (let k = 0; k <= 5; k++) plate(s, w, p.w / 2 + 0.014, p.y + (p.h * k) / 5 - 0.004, 0.018, 0.008, T.biel, 0.014)
  }
  // Numer i kropla na sąsiednich ściankach
  for (const [i, [x, z, r]] of WIELKIE.entries()) {
    const m = i ? -1 : 1
    const sciana = (k: number): Wall => {
      const g = (k * TAU) / 16
      const p = naObwodzie(x, 0, z, r * Math.cos(Math.PI / 16), g)
      return wall(p[0], p[2], g)
    }
    letters(s, sciana(-m), i ? '2' : '1', 0, 0.58, 0.15, '#33506b', {bold: 1.5})
    const w = sciana(m)
    const n = 7
    const at = (k: number): Vec =>
      on(w, Math.cos((k / n) * TAU - Math.PI / 2) * 0.056, 0.5 + Math.sin((k / n) * TAU - Math.PI / 2) * 0.056, 0.008)
    const kropla = i ? pb : pa
    for (let k = 1; k < n - 1; k++) s.tri(at(0), at(k), at(k + 1), kropla)
    s.tri(on(w, -0.05, 0.522, 0.0075), on(w, 0.05, 0.522, 0.0075), on(w, 0, 0.66, 0.0075), kropla)
  }
  // Wędkarz na dachu łowi dno
  const [ax, az, , ah] = WIELKIE[0]
  const dach = ah + (v === 1 ? 0.13 : 0.08)
  s.cylinder(ax + 0.02, dach + 0.02, az, 0.09, 0.07, STAL, {sides: 8, top: '#14171d'})
  figure(s, ax - 0.2, az + 0.02, 0.3, '#3f6fa0', {y: dach - 0.01, hair: '#8a5a33'})
  stick(s, [ax - 0.16, dach + 0.14, az + 0.07], [ax + 0.02, dach + 0.46, az], 0.008, '#8a5a33')
  stick(s, [ax + 0.02, dach + 0.46, az], [ax + 0.02, dach + 0.08, az], 0.003, T.biel)
  const [bx, bz, , bh] = WIELKIE[1]
  s.cylinder(bx, bh + 0.1, bz, 0.05, 0.12, STAL, {sides: 6}).cylinder(bx, bh + 0.2, bz, 0.09, 0.03, pb, {sides: 8, r2: 0.03})

  // Rury z obu zbiorników do pompowni, z zaworami wielkimi jak kierownice
  rura(
    s,
    [
      [ax + 0.26, 0.16, az + 0.3],
      [ax + 0.26, 0.16, 0.42],
      [-0.02, 0.16, 0.42]
    ],
    0.045,
    pa
  )
  rura(
    s,
    [
      [bx - 0.24, 0.16, bz + 0.28],
      [bx - 0.24, 0.16, 0.34],
      [bx - 0.24, 0.16, 0.5],
      [0.1, 0.16, 0.5]
    ],
    0.045,
    pb
  )
  for (const [x, c] of [
    [ax + 0.26, pa],
    [bx - 0.24, pb]
  ] as const) {
    kolnierz(s, x, 0.19, 0.28, 0.05, STAL_C)
    s.cylinder(x, 0.2, 0.28, 0.03, 0.13, STAL_C, {sides: 6})
    zawor(s, x, 0.34, 0.25, 0.085, c === '#d23a2c' ? '#f0bf2a' : T.czerwien)
  }
  if (v === 2) {
    // Trzeci, leżący, dla tych, którym dwa to mało
    for (const k of [-0.2, 0.2]) s.box(0.54 + k, 0, 0.62, 0.08, 0.12, 0.3, T.betonC)
    s.as({gloss: 0.4}, q =>
      q.barrel(0.54, 0.27, 0.62, 0.17, 0.66, biel, {sides: 12}).barrel(0.54, 0.27, 0.62, 0.12, 0.74, biel, {sides: 10})
    )
    s.barrel(0.54, 0.27, 0.62, 0.177, 0.08, pa, {sides: 12})
  } else if (v) kula(s, 0.58, 0.6, 0.24, biel, pa)
  else {
    zbiornik(s, 0.58, 0.58, 0.24, 0.4, {color: biel, pas: pa, dach: 'kopula', sides: 12})
    drabina(s, wall(0.58, 0.58 + 0.235, 0), 0, 0.05, 0.5, '#f0bf2a', 0.012)
  }
  // Pompownia: dwa silniki i budka z okienkiem
  s.box(0.03, 0, 0.46, 0.36, 0.06, 0.34, T.betonC)
  for (const [k, c] of [
    [0.38, '#2f78b0'],
    [0.54, '#3f8f5f']
  ] as const) {
    s.as({gloss: 0.4}, q => q.barrel(0.05, 0.15, k, 0.06, 0.2, c, {sides: 8, cap: '#c9ced6'}))
    s.barrel(-0.07, 0.15, k, 0.075, 0.05, STAL_C, {sides: 8})
  }
  const [kx, kz] = [-0.56, 0.62]
  shell(s, kx, 0, kz, 0.5, 0.42, 0.36, '#e9dcc0')
  s.box(kx, 0.42, kz, 0.6, 0.045, 0.46, pb, {bottom: true, top: shade(pb, 1.1)})
  const f = wallOf(kx, kz, 0.5, 0.36, 0)
  door(s, f, -0.13, STAL_C, {wide: 0.14, h: 0.32, step: false, frame: T.biel})
  glass(s, q => plate(q, f, 0.1, 0.18, 0.18, 0.14, T.szyba, 0.008, 1))
  slab(s, f, 0.1, 0.16, 0.22, 0.018, 0.04, T.biel)
  tablica(s, kx, 0.49, kz + 0.16, 'BEZ DNA', 0.1, '#1d3157', '#ffe9b0', 0.03)
  // Gaśnica, piasek i tabliczka
  s.box(kx + 0.36, 0, 0.72, 0.15, 0.1, 0.12, '#d23a2c', {top: '#e0c88a'})
  s.cylinder(kx - 0.31, 0.05, 0.74, 0.03, 0.14, '#d23a2c', {sides: 6}).cylinder(kx - 0.31, 0.19, 0.74, 0.014, 0.04, T.czern, {sides: 5})
  kask(s, 0.12, 0.012, 0.82)
  beczka(s, 0.84, 0, 0.86, 0.065, pb)
  beczka(s, 0.84, 0, 0.69, 0.065, '#3a3340')
  lampaMorska(s, -0.9, 0.3, 0, 0.9)
  return shine(shine(s, kx, 0.95, 0.9, '#ffd9a0', 0.8), 0, 0.3, 1.1, '#fff0cc', 0.6)
})

// --- Stacja na wodzie ---

const PONTON = 1.36

/** Ponton: stalowa skrzynia z deskami na wierzchu i oponami dookoła, każda z innego auta */
function ponton(s: Shape, burta: string, pas: string, opony: readonly string[]): void {
  const c = 0.42
  const P = PONTON
  // Tylny prawy róg jest ścięty: tam kołysze się boja
  const obrys = (k: number): [number, number][] => [
    [-P * k, P * k],
    [P * k, P * k],
    [P * k, (-P + c) * k],
    [(P - c) * k, -P * k],
    [-P * k, -P * k]
  ]
  const [dol, gora] = [obrys(0.93), obrys(1)]
  for (const [i, a] of dol.entries()) {
    const j = (i + 1) % dol.length
    const [b, d, e] = [dol[j]!, gora[j]!, gora[i]!]
    s.quad([a[0], -0.72, a[1]], [b[0], -0.72, b[1]], [d[0], -0.13, d[1]], [e[0], -0.13, e[1]], burta)
  }
  s.prism(obrys(1.012), -0.13, 0.1, pas)
  // Deski wzdłuż frontu, krótsze tam, gdzie róg jest ścięty
  const n = 15
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      const z = P - ((i + 0.5) * P * 2) / n
      const brak = Math.max(0, -P + c - z)
      q.box(-brak / 2, -0.02, z, P * 2 - brak, 0.02 + DESKI, ((P * 2) / n) * 0.93, nth(DECHY, i * 3 + (i >> 2)))
    }
    // Trap do pirsu
    q.box(0, -0.03, 1.43, 0.9, 0.03 + DESKI, 0.15, DECHY[1], {bottom: true})
  })
  let i = 0
  const nast = (): string => nth(opony, i++)
  for (const z of [-0.95, -0.32, 0.32, 0.95]) opona(s, -P - 0.01, -0.1, z, 0.13, -Math.PI / 2, nast())
  for (const z of [-0.42, 0.2, 0.84]) opona(s, P + 0.01, -0.1, z, 0.13, Math.PI / 2, nast())
  for (const x of [-0.9, -0.2, 0.5]) opona(s, x, -0.1, -P - 0.01, 0.13, Math.PI, nast())
  for (const x of [-0.98, 0.98]) opona(s, x, -0.1, P + 0.01, 0.13, 0, nast())
}

/** Boja z lampką, która wie o falach wszystko */
function boja(s: Shape, x: number, z: number, color: string): void {
  s.lathe(
    x,
    -0.42,
    z,
    [
      [0.05, 0],
      [0.15, 0.1],
      [0.15, 0.26],
      [0.075, 0.44],
      [0.05, 0.62],
      [0, 0.62]
    ],
    [shade(color, 0.7), color, T.biel, color],
    9
  )
  for (let i = 0; i < 3; i++) stick(s, naObwodzie(x, 0.2, z, 0.045, (i / 3) * TAU), [x, 0.4, z], 0.01, T.czern)
  neon(s, q => q.ico(x, 0.43, z, 0.04, '#ff5a3c'))
  shine(s, x, z, 0.9, '#ff8a6a', 0.6)
}

/** Cennik: nogi, tablica i liczby, od których robi się zimno */
function cennik(s: Shape, x: number, z: number, kolor: string, v: number): void {
  const y = DESKI
  for (const m of [-1, 1]) s.box(x + m * 0.19, y, z, 0.035, 1.16, 0.05, '#e9ecec')
  s.box(x, y + 0.42, z, 0.44, 0.74, 0.07, '#2b2f38', {bottom: true}).box(x, y + 1.12, z, 0.5, 0.17, 0.09, kolor, {bottom: true})
  const wiersze = [
    ['PB', nth(['7.99', '8.19', '7.77'], v), '#2f8a5c'],
    ['ON', nth(['8.49', '8.05', '8.88'], v), '#16181d'],
    ['H2O', '0.00', '#8a3f5a']
  ] as const
  for (const [turn, d] of [
    [0, 1],
    [Math.PI, -1]
  ] as const) {
    const w = wall(x, z + d * 0.035, turn, y)
    wiersze.forEach(([co, ile, c], i) => {
      const at = 0.9 - i * 0.22
      s.as({season: 'czysty'}, q => plate(q, w, -0.105, at, 0.18, 0.19, c, 0.004))
      sign(s, w, co, -0.105, at + 0.095, co.length > 2 ? 0.055 : 0.075, null, '#fdf8ea', {neon: 0.7})
      sign(s, w, ile, 0.1, at + 0.095, 0.062, null, '#ffb84a', {neon: 1})
    })
    sign(s, wall(x, z + d * 0.045, turn, y), 'CENY', 0, 1.205, 0.085, null, '#fff6dc', {neon: 1})
  }
  shine(s, x, z + 0.3, 1, '#ffd9a0', 0.8)
}

/** Budka sprzedawcy: okienko, markiza i kółka ratunkowe na wypadek rachunku */
function budkaPaliwowa(s: Shape, x: number, z: number, kolor: string, dach: string, random: Random): void {
  const [w, d, h, y] = [0.86, 0.6, 0.62, DESKI]
  shell(s, x, y, z, w, h, d, '#f2eee4')
  for (const side of [0, 1, 2, 3] as const) plate(s, wallOf(x, z, w, d, side, y), 0, 0, side % 2 ? d : w, 0.12, kolor, 0.004)
  const f = wallOf(x, z, w, d, 0, y)
  glass(s, q => plate(q, f, -0.14, 0.25, 0.42, 0.22, '#9fc4cf', 0.008, 1))
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++)
      plate(q, f, -0.3 + i * 0.08, 0.255, 0.05, 0.06 + (i % 3) * 0.03, nth(['#cf3a2e', '#f0bf2a', '#2f78b0', '#7fb347'], i), 0.011, 0.5)
  })
  slab(s, f, -0.14, 0.215, 0.5, 0.025, 0.09, T.drewnoJ)
  awning(s, f, -0.14, 0.56, 0.54, kolor, T.biel, 0.16, 6)
  door(s, f, 0.29, dach, {wide: 0.17, h: 0.42, step: false, frame: T.biel})
  pane(s, wallOf(x, z, w, d, 3, y), 0, 0.24, 0.22, 0.2, random, {frame: T.biel, lit: 1})
  s.box(x, y + h, z, w + 0.12, 0.05, d + 0.12, dach, {bottom: true, top: shade(dach, 1.1)})
  const bok = wallOf(x, z, w, d, 1, y)
  slab(s, bok, 0, 0.14, 0.3, 0.3, 0.012, '#d9d3c4')
  s.box(x + 0.16, y + h + 0.05, z - 0.1, 0.2, 0.1, 0.16, '#c3c7c9')
  antenna(s, x - 0.3, y + h + 0.05, z - 0.18, 0.36)
  shine(s, x, z + 0.6, 1, '#ffd9a0', 0.9)
}

/** Koło ratunkowe na stojaku, twarzą do +Z */
function stojak(s: Shape, x: number, z: number): void {
  for (const m of [-1, 1]) stick(s, [x + m * 0.07, DESKI, z - 0.03], [x, DESKI + 0.44, z - 0.02], 0.012, '#d23a2c')
  kolo(s, x, DESKI + 0.27, z, 0.1)
}

/** Kaczka do pływania, rozmiar XXL. Pompka nie wchodzi w skład zestawu. */
function kaczka(s: Shape, x: number, y: number, z: number, k: number, turn: number): void {
  const one = new Shape().look({season: 'odsniezany', gloss: 0.5, neon: 0.12})
  const c = ['#ffd23f', '#ffdb5c', '#f7c62e'] as const
  one.ico(0, 0.15, 0, 0.24, c, {detail: 1, squash: 0.72}).ico(0, 0.42, 0.13, 0.15, c, {detail: 1})
  beam(one, [0, 0.2, -0.14], [0, 0.36, -0.4], 0.24, 0.08, c[0], {tip: 0.3, caps: true})
  for (const m of [-1, 1]) {
    one.ico(m * 0.19, 0.18, -0.03, 0.12, c[2], {squash: 0.7})
    one.box(m * 0.062, 0.45, 0.262, 0.03, 0.05, 0.016, '#17181d').box(m * 0.055, 0.478, 0.268, 0.012, 0.014, 0.014, T.biel)
  }
  one.box(0, 0.385, 0.29, 0.14, 0.028, 0.12, '#f07a2a', {bottom: true}).box(0, 0.41, 0.275, 0.11, 0.022, 0.08, '#ff8f3a', {bottom: true})
  s.add(one, x, y, z, turn, k)
}

/** Chorągiewki na sznurku, bo otwarcie było wczoraj i jutro też będzie */
function choragiewki(s: Shape, a: Vec, b: Vec, n: number, colors: readonly string[]): void {
  const at = (t: number): Vec => {
    const p = miedzy(a, b, t)
    return [p[0], p[1] - 0.5 * t * (1 - t), p[2]]
  }
  s.as({season: 'czysty', sway: 0.15}, q => {
    for (let i = 0; i < n; i++) {
      const [l, r] = [at(i / n), at((i + 1) / n)]
      stick(q, l, r, 0.005, T.biel)
      const [e, f] = [miedzy(l, r, 0.15), miedzy(l, r, 0.85)]
      const dol: Vec = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2 - 0.13, (e[2] + f[2]) / 2 + 0.01]
      const c = nth(colors, i)
      q.tri(e, dol, f, c).tri(f, dol, e, shade(c, 0.85))
    }
  })
}

/** Lód w rożku, trochę większy niż na zdjęciu */
function lod(s: Shape, x: number, y: number, z: number): void {
  s.as({season: 'czysty'}, q => {
    q.lathe(
      x,
      y,
      z,
      [
        [0.008, 0],
        [0.055, 0.15],
        [0, 0.151]
      ],
      '#d9a04a',
      7
    )
    q.ico(x - 0.025, y + 0.18, z, 0.052, '#fbeef0')
      .ico(x + 0.03, y + 0.185, z, 0.048, '#e98fa8')
      .ico(x, y + 0.24, z, 0.05, '#8a5a3c')
  })
}

/** Daszek jak fala: trzyma się czterech słupów i dobrego humoru */
function dachFala(s: Shape, x: number, z: number, w: number, d: number, kolor: string, linia: string): number {
  const n = 14
  const y = (i: number): number => 1.02 + Math.sin((i / n) * TAU * 1.25 + 0.5) * 0.11
  const px = (i: number): number => x - w / 2 + (w * i) / n
  const [f, b, g] = [z + d / 2, z - d / 2, 0.13]
  for (let i = 0; i < n; i++) {
    const [l, r, a, c] = [px(i), px(i + 1), y(i), y(i + 1)]
    s.quad([l, a + g, f], [r, c + g, f], [r, c + g, b], [l, a + g, b], i % 2 ? '#e9e5d9' : '#f4f1e8')
    s.quad([l, a, b], [r, c, b], [r, c, f], [l, a, f], '#f2eee4')
    for (const m of [1, -1]) {
      const pas = (q: Shape, lo: number, hi: number, c0: string, out: number): void => {
        const k = (m > 0 ? f : b) + m * out
        const p: [Vec, Vec, Vec, Vec] = [
          [l, a + lo, k],
          [r, c + lo, k],
          [r, c + hi, k],
          [l, a + hi, k]
        ]
        if (m > 0) q.quad(...p, c0)
        else q.quad(p[1], p[0], p[3], p[2], c0)
      }
      s.as({gloss: 0.4}, q => pas(q, 0, g, kolor, 0))
      neon(s, q => pas(q, 0.035, 0.065, linia, 0.004), 0.9)
      pas(s, g - 0.022, g, T.biel, 0.004)
    }
  }
  for (const [i, side] of [
    [0, 3],
    [n, 1]
  ] as const)
    s.as({gloss: 0.4}, q => plate(q, wall(px(i), z, side === 1 ? Math.PI / 2 : -Math.PI / 2, y(i)), 0, 0, d, g, kolor, 0))
  for (const i of [2, n - 2]) for (const m of [-1, 1]) s.box(px(i), DESKI, z + m * (d / 2 - 0.1), 0.055, y(i) - DESKI, 0.055, '#e9ecec')
  neon(s, q => {
    for (const i of [4, 7, 10]) q.box(px(i), y(i) - 0.03, z, 0.1, 0.03, 0.5, '#fff3d4', {bottom: true})
  })
  shine(s, x, z, 2.1, '#fff0cc', 1.1)
  // Najwyższy grzbiet: dopiero nad nim napis nie tonie
  return Math.max(...Array.from({length: n + 1}, (_, i) => y(i))) + g
}

/** Parasol nad dystrybutorem: lato trwa tu cały rok */
function parasolina(s: Shape, x: number, z: number, r: number, h: number, a: string, b: string): void {
  const n = 12
  const at = (i: number, k: number, y: number): Vec => naObwodzie(x, y, z, r * k, (i / n) * TAU)
  s.cylinder(x, DESKI, z, 0.035, h + 0.2, '#e9ecec', {sides: 7})
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? a : b
    s.quad(at(i, 1, h), at(i + 1, 1, h), at(i + 1, 0.5, h + 0.2), at(i, 0.5, h + 0.2), c)
    s.tri(at(i, 0.5, h + 0.2), at(i + 1, 0.5, h + 0.2), [x, h + 0.3, z], shade(c, 1.06))
    s.tri(at(i + 1, 1, h), at(i, 1, h), [x, h + 0.16, z], shade(c, 0.66))
    // Falbanka
    s.quad(at(i, 1, h - 0.07), at(i + 1, 1, h - 0.07), at(i + 1, 1, h), at(i, 1, h), shade(c, 0.94))
    s.quad(at(i + 1, 1, h - 0.07), at(i, 1, h - 0.07), at(i, 1, h), at(i + 1, 1, h), shade(c, 0.7))
  }
  neon(s, q => q.cylinder(x, h - 0.02, z, 0.09, 0.05, '#fff3d4', {sides: 8}))
  s.ico(x, h + 0.33, z, 0.045, '#ffd23f')
  shine(s, x, z, 1.3, '#fff0cc', 0.9)
}

const stacjaPlywajaca = variants(3, (v, random) => {
  const s = new Shape()
  const [burta, pas, kolor, dach] = nth(
    [
      ['#a8402f', '#f2eee4', '#d13a2c', '#2f78b0'],
      ['#2f6f9c', '#ffd23f', '#2fa39a', '#e5822c'],
      ['#3f7f5a', '#f2eee4', '#e5822c', '#8a3f5a']
    ] as const,
    v
  )
  const m = v === 1 ? -1 : 1
  ponton(s, burta, pas, ['#2b2c33', '#2b2c33', nth(['#d13a2c', '#ffd23f', '#e5822c'], v), '#2b2c33', '#33353f'])
  boja(s, 1.3, -1.3, nth(['#d13a2c', '#2f8a5c', '#d13a2c'], v))
  const bx = -0.78
  budkaPaliwowa(s, bx, -0.94, kolor, dach, random)
  // Od morza też widać, że tu taniej
  const tyl = wallOf(bx, -0.94, 0.86, 0.6, 2, DESKI)
  sign(s, tyl, 'TU TANIEJ', 0, 0.48, 0.085, dach, '#fff6dc', {neon: 0.8, deep: 0.02, pad: 0.03})
  plate(s, tyl, -0.22, 0.14, 0.26, 0.26, dach, 0.006)
  kolo(s, bx + 0.22, DESKI + 0.27, -1.256, 0.11)
  pane(s, tyl, 0.16, 0.2, 0.2, 0.16, random, {frame: T.biel, lit: 1})
  const pz = 0.12
  if (v === 1) {
    for (const x of [-0.62, 0.62]) parasolina(s, x, pz, 0.72, 1.0, kolor, T.biel)
    tablica(s, 0, 1.2, pz + 0.1, 'NA FALI', 0.2, '#1d3157', '#ffe27a', 0.12)
  } else {
    const gora = dachFala(s, 0, pz, 2.3, 1.06, kolor, '#ffd23f')
    tablica(s, v ? -0.34 : 0, gora + 0.01, pz + 0.3, 'NA FALI', v ? 0.2 : 0.24, '#1d3157', '#ffe27a', 0.2)
  }
  // Wysepka i dystrybutory: dwa na benzynę, trzeci na ładny widok
  s.as({season: 'odsniezany'}, q => q.bevel(0, DESKI, pz, 1.72, 0.05, 0.34, '#d8d2c4', {r: 0.015, edge: '#f0bf2a'}))
  for (const [i, x] of (v === 1 ? [-0.3, 0.3] : [-0.56, 0, 0.56]).entries())
    dystrybutor(s, x, DESKI + 0.05, pz, nth([kolor, '#2f8a5c', '#2f78b0'], i), '#ffb84a')
  cennik(s, m * 1.06, 1.0, kolor, v)
  if (v === 1) kaczka(s, 0.92, DESKI, -0.74, 1.05, 0.5)
  else if (v === 2) {
    // Kaczka surfuje po daszku i ani myśli zejść
    kaczka(s, 0.74, 1.2, 0.02, 0.95, 0.5)
    flagpole(s, 0.5, -1.16, 0.9, DESKI, ['#e5822c', '#f2eee4'])
  } else flagpole(s, 0.3, -1.14, 1.0, DESKI)
  stojak(s, -m * 1.2, 0.5)
  // Lody stoją przy samym trapie, bo kto przypłynął po paliwo, ten ma i na lody
  const lx = -m * 0.98
  const roz = nth(['#e98fa8', '#f2eee4', '#7fc4d8'], v)
  s.as({gloss: 0.5}, q => q.bevel(lx, DESKI, 1.0, 0.44, 0.24, 0.26, roz, {r: 0.02, top: '#dff0f5'}))
  sign(s, wall(lx, 1.13, 0), 'LODY', 0, 0.15, 0.1, null, v === 1 ? '#d13a2c' : '#fff6dc', {neon: 0.8})
  lod(s, lx + 0.1, DESKI + 0.24, 0.98)
  s.box(lx - m * 0.26, DESKI, 1.0, 0.03, 1.16, 0.03, '#e9ecec')
  choragiewki(s, [lx - m * 0.26, 1.16, 1.0], [m * 0.86, 1.2, 1.0], 12, [kolor, '#ffd23f', '#f2eee4', dach])
  stojak(s, 0.22, -0.84)
  poler(s, -1.24, 0.6)
  poler(s, 1.24, 0.5)
  poler(s, 1.24, -0.5)
  zwoj(s, 1.14, 0.1, 0.09)
  for (const [x, z, c] of [
    [0.62, -1.06, '#d9402f'],
    [0.8, -1.12, '#3f7fb0'],
    [0.72, -0.94, '#d9402f']
  ] as const)
    if (v !== 1) beczka(s, x, DESKI, z, 0.075, c)
  figure(s, -0.3, 0.74, 0.33, nth(['#2f78b0', '#e98fa8', '#6fa53c'], v), {y: DESKI + 0.005})
  figure(s, 0.34, -0.52, 0.32, kolor, {y: DESKI + 0.005, hair: '#f2eee4'})
  globe(s, -1.22, -0.36, 0.56)
  mewa(s, 1.24, DESKI + 0.12, 0.5, 2.6)
  mewa(s, bx + 0.2, DESKI + 0.82, -1.04, 0.7)
  return shine(s, 0, 1.3, 1, '#ffd9a0', 0.6)
})

/** Zakłady naftowe: platforma, rafineria, baza paliw i stacja na pontonie */
export const MODELE_ROPA: Record<string, (seed: number) => Shape> = {
  platforma,
  rafineria,
  'zbiorniki-paliw': zbiornikiPaliw,
  'stacja-plywajaca': stacjaPlywajaca
}
