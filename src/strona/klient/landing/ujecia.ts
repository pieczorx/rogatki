import {gladko, mix} from './klocki.ts'
import {DZIEN, mieszaj, type Nastroj, NOC, RANEK, ZLOTA} from './plan.ts'

const {sin, cos, PI} = Math

/** Kamera kręci się wokół celu: azymut (0 = od morza), kąt w górę, odległość, cel x, y, z i kąt widzenia */
export type Klucz = readonly [azymut: number, wzwyz: number, dal: number, x: number, y: number, z: number, kat: number]

/** Po jednym ujęciu na krok opowieści */
const POZIOMO: readonly Klucz[] = [
  [28, 2, 2.9, 0.37, 0.36, 0.82, 32],
  [28, 3, 1.75, 0.98, 0.24, 1.7, 32],
  [-30, 7, 5, -0.16, 0.72, 0.3, 32],
  [10, 5, 3.9, 0.72, 0.68, 1.7, 32],
  [24, 17, 14.8, -2.5, 1.3, 2.7, 32],
  [-20, 34, 29, -4.8, 0.6, -46.8, 32],
  [30, 17, 9.6, -1.1, 0.95, 3.2, 32],
  [36, 7, 9.5, 4.1, 1.35, 20.6, 32],
  [4, 5, 40, -4.5, 5.2, 8, 32]
]
const PIONOWO: readonly Klucz[] = [
  [26, 3, 3.6, 0.7, 0.66, 0.95, 40],
  [3, 4, 2.35, 1.25, 0.24, 1.5, 40],
  [-24, 11, 6.2, 0.15, 0.4, 0.2, 40],
  [8, 7, 5.4, 1.24, 0.62, 1.8, 40],
  [22, 21, 16.4, -0.9, 0.4, 0.9, 40],
  [-24, 44, 46, -1, 0, -44, 40],
  [26, 20, 11.5, -0.3, 0.5, 2.7, 40],
  [38, 9, 19, 4.6, 1.2, 20, 40],
  [4, 5, 52, 4, 6.4, 8, 40]
]

/** Ujęcie dla miejsca opowieści: na środku kroku kamera stoi, a między krokami płynie */
export function kamera(pion: boolean, u: number): Klucz {
  const klucze = pion ? PIONOWO : POZIOMO
  const i = Math.max(0, Math.min(klucze.length - 2, Math.floor(u - 0.5)))
  const [a, b] = [klucze[i]!, klucze[i + 1]!]
  const t = gladko(i + 0.68, i + 1.3, u)
  const out = a.map((v, k) => mix(v, b[k]!, t)) as unknown as [number, number, number, number, number, number, number]
  // Odległość mnoży się, a nie dodaje, więc odjazd ma stałe tempo
  out[2] = a[2] * (b[2] / a[2]) ** t
  return out
}

export function okoZ([az, wzwyz, dal, x, y, z]: Klucz, mx: number, my: number, kolysze: number): [number, number, number] {
  const a = ((az + mx * 4 + kolysze) * PI) / 180
  const w = ((wzwyz - my * 2) * PI) / 180
  return [x + sin(a) * cos(w) * dal, Math.max(0.3, y + sin(w) * dal), z + cos(a) * cos(w) * dal]
}

// --- Światło ---

const SWIT: Nastroj = {...RANEK, azymut: -14, wysokosc: 30, gora: '#2a9aea', dol: '#fdf1de', nasycenie: 1.12, ekspozycja: 1.1}
const PRZED_POLUDNIEM: Nastroj = {...DZIEN, azymut: -34, wysokosc: 40, gora: '#3f97e8', nasycenie: 1.08}
const POPOLUDNIE: Nastroj = {...mieszaj(DZIEN, ZLOTA, 0.36), azymut: -52, wysokosc: 32, gora: '#4f9ade', dol: '#fbe3c2'}
const NAD_MORZEM: Nastroj = {...ZLOTA, azymut: -64, wysokosc: 17, gora: '#5b8fd8', dol: '#ffd3a2'}
/** Niebo jeszcze świeci na dole, a miasto już całe w oknach */
const WIECZOR: Nastroj = {
  ...NOC,
  azymut: -50,
  wysokosc: 34,
  slonce: '#a9a6ff',
  moc: 1.25,
  niebo: '#6f7dd6',
  ziemia: '#5f5590',
  tlo: 1.35,
  gora: '#0b1650',
  dol: '#54509e',
  noc: 0.97,
  ekspozycja: 1.16,
  blask: 0.7
}

const PORY: readonly (readonly [number, Nastroj])[] = [
  [0.5, SWIT],
  [1.6, mieszaj(SWIT, PRZED_POLUDNIEM, 0.6)],
  [2.5, PRZED_POLUDNIEM],
  [3.6, PRZED_POLUDNIEM],
  [4.4, POPOLUDNIE],
  [5.5, POPOLUDNIE],
  [6.1, NAD_MORZEM],
  [6.66, NAD_MORZEM],
  [7.12, WIECZOR]
]
export function pora(u: number): Nastroj {
  let i = 1
  while (i < PORY.length - 1 && PORY[i]![0] < u) i++
  const [[a, od], [b, dokad]] = [PORY[i - 1]!, PORY[i]!]
  return mieszaj(od, dokad, gladko(a, b, u))
}

export const SNIEZYCA: Nastroj = {
  ...DZIEN,
  azymut: -50,
  wysokosc: 26,
  slonce: '#e8f0ff',
  moc: 1.9,
  niebo: '#dbe7fb',
  ziemia: '#b9c6dc',
  tlo: 2.1,
  gora: '#8fa9c9',
  dol: '#dbe6f2',
  tarcza: '#f4f8ff',
  nasycenie: 0.98,
  ekspozycja: 1.02,
  blask: 0.3
}
export const PIASKOWA: Nastroj = {
  ...DZIEN,
  azymut: -56,
  wysokosc: 24,
  slonce: '#ffb35c',
  moc: 2.6,
  niebo: '#e9a35a',
  ziemia: '#b0713a',
  tlo: 1.7,
  gora: '#b0672c',
  dol: '#dc9a52',
  tarcza: '#ffd9a0',
  nasycenie: 1.05,
  ekspozycja: 1.02
}
/** Nad węzłem: granat z góry, a od dołu ciepłe latarnie */
export const ZIMOWA_NOC: Nastroj = {
  ...NOC,
  azymut: 40,
  wysokosc: 42,
  slonce: '#8fb0ff',
  moc: 1.05,
  niebo: '#5672cc',
  ziemia: '#3c3c74',
  tlo: 0.95,
  nasycenie: 0.94,
  gora: '#081034',
  dol: '#2a3a7a',
  noc: 1,
  ekspozycja: 1.16,
  blask: 0.7
}
/** Miasto bez prądu: zostaje księżyc i telefony */
export const BEZ_PRADU: Nastroj = {...NOC, moc: 1.35, tlo: 1.35, gora: '#070d2c', dol: '#1b2b63', ekspozycja: 1.12}
