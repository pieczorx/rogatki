import type {Dir} from '../../../shared/geo.ts'
import {UX, UY} from '../../../shared/geo.ts'
import {hash} from '../../../shared/random.ts'
import {type Shape, shade, type Vec} from '../kit.ts'
import {ramie} from './ukos.ts'

// Styk dwóch dróg: szerokości schodzą się krzywą, a nawierzchnie wchodzą jedna w drugą. Każde pole rysuje swoją połowę
// i zna tylko to, co leży tuż za krawędzią, więc sąsiad nie musi czekać, aż ktoś go przerysuje.

export interface Styk {
  /** Połowa jezdni i połowa razem z poboczem dokładnie na krawędzi; tyle samo liczy sobie sąsiad */
  half: number
  skraj: number
  /** Materiał po tej i po tamtej stronie krawędzi, gdy są różne */
  tu?: string | undefined
  tam?: string | undefined
  /** Wszystko, co wystaje ponad jezdnię, schodzi do ziemi: za krawędzią nie ma ani chodnika, ani bariery */
  nizej?: boolean
  /** O ile wyżej kończy się wierzch, żeby zejść się z chodnikiem ulicy */
  up?: number
  /** Na jakiej długości to się dzieje */
  long: number
  /** O ile za krawędź pola sięga ramię */
  dalej?: number
  /** Ramię skrzyżowania: tuż przy przekątnej punkt należy do dwóch ramion naraz, więc żadne go nie rusza */
  bok?: boolean
}
export type Styki = readonly (Styk | undefined)[]

const lagodnie = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** Krzywa ma tyle prostych kawałków; wszystko, co leży na polu, łamie się w tych samych miejscach, więc nie robią się szpary */
const ODCINKI = 4

/** Jak daleko punkt leży od miejsca, w którym rysunek ma się wygiąć do końca, i z jakiej odległości się zaczyna */
export interface Miara {
  e(x: number, z: number): number
  long: number
}

/**
 * Wygina gotowy rysunek: `ruch` przesuwa wierzchołek (x, y, z zaczynają się w `p[i]`), tym mocniej, im bliżej jedynki jest
 * `k`. Tak samo wyginają się asfalt, kamienie, krawężnik i bariera, i żaden rysunek nie musi nic o tym wiedzieć.
 */
export function ugnij(s: Shape, od: number, miary: readonly Miara[], ruch: (p: number[], i: number, k: number) => void): void {
  for (const m of miary) potnij(s, od, m)
  const p = s.position
  for (let i = od * 3; i < p.length; i += 3) {
    let k = 1
    for (const {e, long} of miary) {
      const g = Math.max(0, (e(p[i]!, p[i + 2]!) / long) * ODCINKI)
      const j = Math.floor(g)
      k *= j < ODCINKI ? PRZY[j]! + (PRZY[j + 1]! - PRZY[j]!) * (g - j) : 0
    }
    if (k > 0) ruch(p, i, k)
  }
}
const PRZY = Array.from({length: ODCINKI + 1}, (_, j) => 1 - lagodnie(j / ODCINKI))

/** Dzieli trójkąty wzdłuż linii, na których krzywa się łamie */
function potnij(s: Shape, od: number, {e, long}: Miara): void {
  const {position: p, normal: n, color: c, fx} = s
  const ile = p.length
  for (let i = od * 3; i < ile; i += 9) {
    const [a, b, q] = [e(p[i]!, p[i + 2]!), e(p[i + 3]!, p[i + 5]!), e(p[i + 6]!, p[i + 8]!)]
    const [lo, hi] = [Math.min(a, b, q), Math.max(a, b, q)]
    if (lo >= long - 1e-6 || hi - lo < 1e-6) continue
    let reszta: [number, number, number, number][] | null = null
    const czesci: [number, number, number, number][][] = []
    for (let j = 1; j <= ODCINKI; j++) {
      const g = (long * j) / ODCINKI
      if (g < lo + 1e-4 || g > hi - 1e-4) continue
      reszta ??= [
        [p[i]!, p[i + 1]!, p[i + 2]!, a],
        [p[i + 3]!, p[i + 4]!, p[i + 5]!, b],
        [p[i + 6]!, p[i + 7]!, p[i + 8]!, q]
      ]
      const [bliza, dalsza]: [typeof reszta, typeof reszta] = [[], []]
      for (let m = 0; m < reszta.length; m++) {
        const [u, v] = [reszta[m]!, reszta[(m + 1) % reszta.length]!]
        if (u[3] <= g) bliza.push(u)
        if (u[3] >= g) dalsza.push(u)
        if (u[3] < g === v[3] < g || u[3] === g || v[3] === g) continue
        const f = (g - u[3]) / (v[3] - u[3])
        const w: (typeof reszta)[number] = [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f, u[2] + (v[2] - u[2]) * f, g]
        bliza.push(w)
        dalsza.push(w)
      }
      czesci.push(bliza)
      reszta = dalsza
    }
    if (!reszta) continue
    czesci.push(reszta)
    let pierwszy = true
    const f = (i / 3) * 4
    for (const list of czesci)
      for (let m = 2; m < list.length; m++) {
        const tri = [list[0]!, list[m - 1]!, list[m]!]
        if (pierwszy) tri.forEach((v, j) => ([p[i + j * 3], p[i + j * 3 + 1], p[i + j * 3 + 2]] = v))
        else
          for (const v of tri) {
            p.push(v[0], v[1], v[2])
            n.push(n[i]!, n[i + 1]!, n[i + 2]!)
            c.push(c[i]!, c[i + 1]!, c[i + 2]!)
            fx.push(fx[f]!, fx[f + 1]!, fx[f + 2]!, fx[f + 3]!)
          }
        pierwszy = false
      }
  }
}

/** Ponad to nie wystaje żadna jezdnia, a krawężnik, chodnik, bariera i ekran owszem */
export const WYSTAJE = 0.0395
const PLYTY = 0.05
/** Chodnik i bariera schodzą na wysokość `do_`, a to, co leżało na wierzchu, na wierzchu zostaje */
export function schodzi(up: number, k: number, do_ = 0.02): number {
  if (up <= WYSTAJE) return up
  const cel = up < PLYTY ? WYSTAJE + ((do_ - WYSTAJE) * (up - WYSTAJE)) / (PLYTY - WYSTAJE) : do_ + Math.min(0.012, (up - PLYTY) * 0.5)
  return up + (cel - up) * k
}

/** Dociąga pole do szerokości i wysokości na krawędziach; `half` i `skraj` to jego własne wymiary, a `poziom` grunt */
export function dociagnij(
  s: Shape,
  od: number,
  x: number,
  y: number,
  half: number,
  skraj: number,
  styki: Styki,
  poziom: (u: number, v: number) => number
): void {
  styki.forEach((q, i) => {
    if (!q || (!q.nizej && !q.up && Math.abs(q.half - half) < 1e-4 && Math.abs(q.skraj - skraj) < 1e-4)) return
    const d = i as Dir
    const [cx, cz, ux, uz] = [x + 0.5, y + 0.5, UX[d]!, UY[d]!]
    const koniec = ramie(d) + (q.dalej ?? 0)
    const pobocze = skraj - half > 0.01
    ugnij(s, od, [{e: (px, pz) => koniec - (px - cx) * ux - (pz - cz) * uz, long: q.long}], (p, j, k) => {
      const [u, v] = [p[j]! - cx, p[j + 2]! - cz]
      const grunt = poziom(u, v)
      const up = p[j + 1]! - grunt
      if (q.nizej) p[j + 1] = grunt + schodzi(up, k)
      else if (q.up && up > 0.004) p[j + 1] = p[j + 1]! + q.up * k
      const side = v * ux - u * uz
      const m = Math.abs(side)
      const cel =
        m <= half
          ? (m * q.half) / half
          : pobocze && m <= skraj
            ? q.half + ((m - half) * (q.skraj - q.half)) / (skraj - half)
            : m + (pobocze ? q.skraj - skraj : q.half - half)
      const by = (cel - m) * Math.sign(side) * (q.bok ? k * lagodnie((u * ux + v * uz - m) / 0.12 + 0.2) : k)
      p[j] = p[j]! - uz * by
      p[j + 2] = p[j + 2]! + ux * by
    })
  })
}
/**
 * Krawężnik po stronie `d` schodzi do jezdni, żeby dało się na nią zjechać wózkiem. `daleko` to odległość krawężnika od
 * punktu (cx, cz) na osi, a `waski` pół szerokości tego, co schodzi do samego dołu.
 */
export function obnizKraweznik(
  s: Shape,
  od: number,
  cx: number,
  cz: number,
  d: Dir,
  daleko: number,
  waski: number,
  poziom: (x: number, z: number) => number
): void {
  const bok = (x: number, z: number): number => (z - cz) * UX[d]! - (x - cx) * UY[d]!
  const dal = (x: number, z: number): number => (x - cx) * UX[d]! + (z - cz) * UY[d]!
  ugnij(
    s,
    od,
    [
      {e: (x, z) => bok(x, z) - waski, long: 0.09},
      {e: (x, z) => -bok(x, z) - waski, long: 0.09},
      {e: (x, z) => dal(x, z) - daleko - 0.026, long: 0.18}
    ],
    (p, i, k) => {
      if (dal(p[i]!, p[i + 2]!) < daleko - 0.05) return
      const grunt = poziom(p[i]!, p[i + 2]!)
      p[i + 1] = grunt + schodzi(p[i + 1]! - grunt, k, 0.034)
    }
  )
}

// --- Nawierzchnia w nawierzchnię ---

type Rodzaj = 'sypkie' | 'drewno' | 'kostka' | 'asfalt'
interface Material {
  rodzaj: Rodzaj
  kolory: readonly string[]
  /** Kostka: ile zajmuje w poprzek i wzdłuż drogi */
  w?: number
  l?: number
  /** Tyle nad ziemią leży wierzch */
  top: number
}
const MATERIALY: Readonly<Record<string, Material>> = {
  polna: {rodzaj: 'sypkie', kolory: ['#b0905f', '#a5855a', '#bb9c6b'], top: 0.026},
  szutrowa: {rodzaj: 'sypkie', kolory: ['#bda882', '#c9b691', '#ae9973'], top: 0.026},
  zwirek: {rodzaj: 'sypkie', kolory: ['#d3c4a0', '#dfd1b0', '#c4b48f'], top: 0.026},
  // Kamyki leżą w koszonej trawie i to ona wchodzi na sąsiada
  kamyki: {rodzaj: 'sypkie', kolory: ['#6d8f3c', '#7a9c44', '#628236'], top: 0.026},
  kamienna: {rodzaj: 'kostka', kolory: ['#a39c96', '#918b89', '#b3aca2', '#857f80'], w: 0.1, l: 0.1, top: 0.048},
  kostka: {rodzaj: 'kostka', kolory: ['#bd6a50', '#9a4a38', '#c97a5e', '#b05f49'], w: 0.125, l: 0.065, top: 0.032},
  trylinka: {rodzaj: 'kostka', kolory: ['#aaa59c', '#9d988f', '#b6b1a6', '#a39a8c'], w: 0.15, l: 0.13, top: 0.035},
  plyty: {rodzaj: 'kostka', kolory: ['#c3beb2', '#b7b2a7', '#cbc6b9'], w: 0.19, l: 0.12, top: 0.036},
  asfalt: {rodzaj: 'asfalt', kolory: ['#646671'], top: 0.03},
  ulica: {rodzaj: 'asfalt', kolory: ['#696d7a'], top: 0.03},
  ekspresowka: {rodzaj: 'asfalt', kolory: ['#555863'], top: 0.03},
  autostrada: {rodzaj: 'asfalt', kolory: ['#4b4e59'], top: 0.03},
  bale: {rodzaj: 'drewno', kolory: ['#a67d50', '#95704a', '#b48b5c'], top: 0.038},
  deski: {rodzaj: 'drewno', kolory: ['#b98f5f', '#a87f52', '#c69b69'], top: 0.037},
  plytki: {rodzaj: 'kostka', kolory: ['#cfcac0', '#c4bfb5', '#d8d3c8'], w: 0.2, l: 0.1, top: 0.036},
  klasy: {rodzaj: 'kostka', kolory: ['#cfcac0', '#d8d3c8', '#f08ba0', '#7dc0e8', '#f6d256', '#97d07c'], w: 0.2, l: 0.1, top: 0.036},
  szara: {rodzaj: 'kostka', kolory: ['#a5a4a2', '#b3b2ae', '#979694', '#b0604c'], w: 0.125, l: 0.065, top: 0.036},
  bruk: {rodzaj: 'kostka', kolory: ['#a29b92', '#aea69b', '#8a847d', '#b5ad9f'], w: 0.085, l: 0.085, top: 0.042},
  // Środkowy pas nabrzeża: po jednym jeżdżą auta, a po drugim chodzą ludzie (stations-woda.ts)
  rampa: {rodzaj: 'asfalt', kolory: ['#5f616c'], top: 0.03},
  port: {rodzaj: 'kostka', kolory: ['#a29b92', '#aea69b', '#8a847d', '#b5ad9f'], w: 0.17, l: 0.12, top: 0.036},
  rowerowa: {rodzaj: 'asfalt', kolory: ['#b65a47'], top: 0.03},
  chodnik: {rodzaj: 'kostka', kolory: ['#d0c9bc', '#c6bfb2', '#dad3c6'], w: 0.115, l: 0.1, top: 0.055},
  deptak: {rodzaj: 'kostka', kolory: ['#ddd5c6', '#d3cabb', '#e6dfd1', '#8c8279'], w: 0.25, l: 0.12, top: 0.038}
}

const SZYBKIE: ReadonlySet<string> = new Set(['ekspresowka', 'autostrada'])

/** Miejsce na drodze: `m` w bok od osi, `e` w głąb pola od krawędzi, na której się stykają */
export type Gdzie = (m: number, e: number, up: number) => Vec

/**
 * Kawałki nawierzchni sąsiada, które zaszły na tę: język piachu na asfalcie, pojedyncze kostki, wylany asfalt. Sąsiad robi
 * u siebie to samo, więc granica przestaje być linią.
 */
export function wejdzNa(
  s: Shape,
  at: Gdzie,
  m0: number,
  m1: number,
  tu: string,
  tam: string,
  seed: number,
  high: boolean,
  /** Odcień asfaltu zmienił się już po drodze, więc zostaje sama zalewa na złączu */
  bezPasow = false
): void {
  const [a, b] = [MATERIALY[tu], MATERIALY[tam]]
  if (!a || !b || tu === tam) return
  const up = a.top + 0.0025
  const wide = m1 - m0
  const los = (i: number, sol: number): number => (hash(seed, i, sol) & 255) / 255
  /** Wielokąt licem do góry, bez względu na to, z której strony drogi patrzy */
  const plat = (points: readonly (readonly [number, number])[], h: number, color: string): void => {
    const p = points.map(([m, e]) => at(m, e, h))
    for (let i = 2; i < p.length; i++) {
      const [q, r, t] = [p[0]!, p[i - 1]!, p[i]!]
      if ((r[2] - q[2]) * (t[0] - q[0]) - (r[0] - q[0]) * (t[2] - q[2]) > 0) s.tri(q, r, t, color)
      else s.tri(q, t, r, color)
    }
  }
  /** Poszarpany brzeg głębokości od `lo` do `hi` */
  const jezyk = (n: number, lo: number, hi: number, h: number, color: string, sol: number): void => {
    const far = (i: number): number => (i === 0 || i === n ? lo : lo + (hi - lo) * los(i, sol) ** 1.4)
    for (let i = 0; i < n; i++) {
      const [p, q] = [m0 + (wide * i) / n, m0 + (wide * (i + 1)) / n]
      plat(
        [
          [p, 0],
          [q, 0],
          [q, far(i + 1)],
          [p, far(i)]
        ],
        h,
        color
      )
    }
  }
  const n = Math.max(4, Math.round(wide / (high ? 0.075 : 0.15)))
  if (b.rodzaj === 'sypkie') {
    s.look({season: 'zwykly'})
    const miekko = a.rodzaj === 'sypkie'
    jezyk(n, 0.05, miekko ? 0.4 : 0.3, up, b.kolory[0]!, 61)
    if (high) {
      jezyk(n, 0.02, miekko ? 0.24 : 0.16, up + 0.0015, b.kolory[1]!, 62)
      // Dalej wywożą go już tylko koła
      for (let i = 0; i < 6; i++) {
        const [m, e, r] = [m0 + wide * (0.08 + los(i, 63) * 0.84), 0.16 + los(i, 64) * 0.28, 0.012 + los(i, 65) * 0.014]
        plat(
          [
            [m - r, e],
            [m, e - r * 1.5],
            [m + r, e],
            [m, e + r * 1.5]
          ],
          up,
          b.kolory[i % b.kolory.length]!
        )
      }
    }
  } else if (b.rodzaj === 'asfalt') {
    s.look({season: 'odsniezany'})
    if (a.rodzaj === 'asfalt') {
      // Dwa odcienie asfaltu przechodzą w siebie pasami, a na samym złączu jest zalewa
      // Szybka droga sama dochodzi do odcienia zwykłej, więc zwykła niczego u siebie nie zmienia
      const [szybko, tamSzybko] = [SZYBKIE.has(tu), SZYBKIE.has(tam)]
      const steps = bezPasow || (tamSzybko && !szybko) ? 0 : high ? 5 : 3
      const ile = szybko && !tamSzybko ? 1 : 0.5
      for (let i = 0; i < steps; i++)
        plat(
          [
            [m0, (i * 0.42) / steps],
            [m1, (i * 0.42) / steps],
            [m1, ((i + 1) * 0.42) / steps],
            [m0, ((i + 1) * 0.42) / steps]
          ],
          a.top + 0.0006,
          mieszany(a.kolory[0]!, b.kolory[0]!, ile * (1 - (i + 0.5) / steps))
        )
      jezyk(n, 0.006, 0.02, a.top + 0.0012, '#3d404a', 66)
    } else jezyk(n, 0.02, a.rodzaj === 'sypkie' ? 0.13 : 0.09, up, b.kolory[0]!, 67)
  } else if (b.rodzaj === 'drewno') {
    s.look({season: 'odsniezany'})
    // Próg z jednej deski, położonej trochę krzywo; druga robiłaby już wrażenie zebry
    const krok = (los(0, 69) - 0.5) * 0.02
    plat(
      [
        [m0, -0.002],
        [m1, -0.002],
        [m1, 0.07 + krok],
        [m0, 0.07 - krok]
      ],
      up + 0.004,
      shade(b.kolory[hash(seed, 72) % b.kolory.length]!, 0.96)
    )
  } else if (a.rodzaj !== 'drewno') {
    s.look({season: 'odsniezany'})
    const [w, l] = [b.w!, b.l!]
    const cols = Math.max(2, Math.round(wide / w))
    const dw = wide / cols
    // Pierwszy rząd prawie pełny, dalej coraz rzadziej
    for (const [row, ile] of (high ? [0.8, 0.45, 0.16] : [0.6, 0.2]).entries())
      for (let i = 0; i < cols; i++) {
        const k = row * 32 + i
        if (los(k, 73) > ile) continue
        const g = 0.004
        const [p, q] = [m0 + dw * i + g, m0 + dw * (i + 1) - g]
        const [e0, e1] = [row * l + g, (row + 1) * l - g]
        plat(
          [
            [p, e0],
            [q, e0],
            [q, e1],
            [p, e1]
          ],
          up + 0.0015,
          shade(b.kolory[(hash(seed, k, 74) >>> 3) % b.kolory.length]!, 0.95 + los(k, 75) * 0.1)
        )
      }
  }
  s.look()
}

const mieszane = new Map<string, string>()
/** Kolor między dwoma: 0 to pierwszy, 1 drugi */
export function mieszany(a: string, b: string, k: number): string {
  const key = `${a}${b}${k.toFixed(2)}`
  let out = mieszane.get(key)
  if (!out) {
    const [m, n] = [a, b].map(c => Number.parseInt(c.slice(1), 16)) as [number, number]
    const part = (by: number): string =>
      Math.round(((m >> by) & 255) + (((n >> by) & 255) - ((m >> by) & 255)) * k)
        .toString(16)
        .padStart(2, '0')
    mieszane.set(key, (out = `#${part(16)}${part(8)}${part(0)}`))
  }
  return out
}
