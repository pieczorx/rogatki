import {Shape, shade, type Vec} from '../../kit.ts'
import {wycinanka} from '../budynki/uslugi/klocki.ts'
import {write} from '../napisy.ts'

/** Naczynia i części wspólne dla nowych rzeczy: stoją na y = 0, przodem do +Z, mają około pół pola wysokości */

export const {cos, PI, sin} = Math
export const TAU = PI * 2

export const ZLOTO = '#f3bb34'
export const ZLOTO_C = '#c98a1a'
export const STAL = '#c3ccd8'
export const GRAFIT = '#343a4a'
export const DREWNO = '#a8753f'
export const KREM = '#fbf3df'
export const CZERWONY = '#d8382c'
export const ZIELEN = '#5f9a3f'

export const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})

export const talerz = (s: Shape, r = 0.3, kolor = '#ffffff', y = 0): Shape =>
  s.lathe(
    0,
    y,
    0,
    [
      [r * 0.55, 0],
      [r, 0.045],
      [r * 0.9, 0.05],
      [r * 0.6, 0.025],
      [0, 0.025]
    ],
    [shade(kolor, 0.88), kolor, shade(kolor, 0.93), shade(kolor, 0.97)],
    11
  )

/** Miska z zupą albo sosem; oddaje wysokość lustra */
export function miska(s: Shape, r: number, h: number, kolor: string, wsad: string, sides = 12): number {
  s.lathe(
    0,
    0,
    0,
    [
      [r * 0.5, 0],
      [r * 0.55, h * 0.12],
      [r, h],
      [r * 0.9, h],
      [r * 0.86, h * 0.84],
      [0, h * 0.84]
    ],
    [shade(kolor, 0.8), kolor, shade(kolor, 1.15), shade(kolor, 0.8), wsad],
    sides
  )
  return h * 0.84
}

export const kula = (s: Shape, x: number, y: number, z: number, r: number, kolor: string, squash = 1): Shape =>
  s.ico(x, y, z, r, [kolor, shade(kolor, 1.07), shade(kolor, 0.93)], {detail: 1, squash})

/** Oczy z przodu: bez nich figurka jest kamieniem */
export function oczy(s: Shape, x: number, y: number, z: number, rozstaw: number, r = 0.022): Shape {
  for (const k of [-rozstaw, rozstaw]) s.box(x + k, y - r, z, r * 1.7, r * 2, 0.012, '#1f2230', {bottom: true})
  return s
}

/** Ziarenka, okruszki i posypka rozsypane po kole na wysokości `y(odległość)` */
export function posypka(
  s: Shape,
  n: number,
  r: number,
  y: (d: number) => number,
  kolory: readonly string[],
  k = 0.03,
  x = 0,
  z = 0
): Shape {
  for (let i = 0; i < n; i++) {
    const d = r * Math.sqrt((i + 0.5) / n)
    const a = i * 2.4
    s.add(nowy().box(0, 0, 0, k, k * 0.6, k * 0.7, kolory[i % kolory.length]!), x + cos(a) * d, y(d), z + sin(a) * d, a)
  }
  return s
}

/** Butelka z etykietą; korek decyduje, czy to wino, czy oranżada */
export function butelka(
  s: Shape,
  kolor: string,
  etykieta: string,
  korek: string,
  o: {r?: number; h?: number; szyjka?: number} = {}
): Shape {
  const {r = 0.1, h = 0.5, szyjka = 0.34} = o
  s.as({gloss: 0.8}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [r * 0.9, 0],
        [r, 0.02],
        [r, h * 0.55],
        [r * szyjka, h * 0.75],
        [r * szyjka, h * 0.95]
      ],
      [shade(kolor, 0.8), kolor, shade(kolor, 1.12), kolor],
      11
    )
  )
  s.cylinder(0, h * 0.93, 0, r * szyjka * 1.18, h * 0.09, korek, {sides: 9})
  return s.lathe(
    0,
    h * 0.16,
    0,
    [
      [r + 0.004, 0],
      [r + 0.004, h * 0.28]
    ],
    etykieta,
    11
  )
}

/** Szklanka albo puchar z napojem */
export function szklanka(s: Shape, r: number, h: number, napoj: string, o: {dol?: number; pelna?: number} = {}): number {
  const dol = o.dol ?? r * 0.75
  const pelna = o.pelna ?? 0.85
  const w = dol + (r - dol) * pelna
  s.as({gloss: 0.9}, q => {
    q.cylinder(0, 0, 0, dol, 0.02, '#e3eef4', {sides: 11})
    q.cylinder(0, 0.02, 0, dol * 0.96, h * pelna, napoj, {r2: w * 0.96, sides: 11, top: shade(napoj, 1.15)})
    q.lathe(
      0,
      0.02 + h * pelna,
      0,
      [
        [w, 0],
        [r, h * (1 - pelna)],
        [r * 0.93, h * (1 - pelna)],
        [w * 0.92, 0]
      ],
      ['#eaf4f8', '#ffffff', '#d5e4ec'],
      11
    )
  })
  return 0.02 + h * pelna
}

/** Papierowy rożek, tacka albo kubek z czymś w środku */
export const kubek = (s: Shape, r: number, h: number, kolor: string, pasek: string): Shape => {
  const n = 12
  const p = (i: number, k: number): Vec => {
    const a = (i / n) * TAU
    const q = r * (0.72 + 0.28 * k)
    return [cos(a) * q, h * k, -sin(a) * q]
  }
  for (let i = 0; i < n; i++) s.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), i % 2 ? kolor : pasek)
  return s
}

/** Płaska wycinanka na sezon „czysty”, bo na towarze nie leży śnieg */
export const plaska = (
  points: readonly (readonly [number, number])[],
  grub: number,
  kolor: string,
  brzeg = shade(kolor, 0.85),
  gloss = 0
): Shape => wycinanka(points, grub, kolor, brzeg, {season: 'czysty', gloss})

/** Napis z przodu, wyśrodkowany */
export const napis = (s: Shape, x: number, y: number, z: number, text: string, h: number, kolor: string, fit = 0.4): Shape =>
  write(s, 0, x, y, z, text, h, kolor, {lift: 0.004, bold: 1.5, fit})

/** Podstawka pod trofeum */
export const cokol = (s: Shape, kolor = '#3b2a55', w = 0.34): Shape =>
  s.bevel(0, 0, 0, w, 0.07, w * 0.8, kolor, {r: 0.02, top: shade(kolor, 1.25)})
