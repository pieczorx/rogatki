import type {Goods, RegionGoods} from '../../shared/catalog/types.ts'
import {Shape, shade} from '../render/kit.ts'

/**
 * Surowce i wyroby na obrazkach interfejsu. Dawniej wszystkie były tą samą skrzynią w innym kolorze,
 * a węgla od rudy i cegieł od desek nie dało się odróżnić bez czytania nazwy.
 */
const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})

/** Kopczyk z większymi bryłami na wierzchu: węgiel i ruda */
function kopiec(kolor: string, jasny: string): Shape {
  const s = nowy(0.25)
  s.lathe(
    0,
    0,
    0,
    [
      [0.36, 0],
      [0.31, 0.12],
      [0.17, 0.27],
      [0.05, 0.34]
    ],
    [shade(kolor, 0.86), kolor, shade(kolor, 1.14)],
    9
  )
  for (const [x, y, z, w, c] of [
    [-0.16, 0.13, 0.17, 0.17, jasny],
    [0.17, 0.1, 0.18, 0.2, kolor],
    [0.02, 0.24, 0.1, 0.16, jasny],
    [0.28, 0, 0.22, 0.13, jasny],
    [-0.3, 0, 0.2, 0.12, kolor]
  ] as const)
    s.bevel(x, y, z, w, w * 0.8, w, c, {r: w * 0.28, top: shade(c, 1.3)})
  return s
}

/** Sztaple jak na placu: warstwy na przemian, żeby było widać osobne sztuki */
const deski = (): Shape => {
  const s = nowy()
  for (const [i, z] of [0, 1, 2].flatMap(w => [-0.16, 0, 0.16].map(q => [w, q] as const)))
    s.box(i % 2 ? 0.02 : -0.02, i * 0.12, z, 0.78, 0.09, 0.14, i % 2 ? '#c99455' : '#dcae6e', {top: '#ecc98f'})
  for (const x of [-0.24, 0.24]) for (const y of [0.09, 0.21]) s.box(x, y, 0, 0.06, 0.03, 0.48, '#8a5f3c')
  return s
}
const cegly = (): Shape => {
  const s = nowy()
  for (let w = 0; w < 3; w++)
    for (let i = 0; i < 3 - (w === 2 ? 1 : 0); i++)
      for (const z of [-0.12, 0.12])
        s.box(-0.24 + i * 0.25 + (w % 2 ? 0.05 : 0), w * 0.135, z, 0.225, 0.12, 0.21, (i + w) % 2 ? '#c2553a' : '#ae4730', {top: '#dd7a5c'})
  return s
}
const stal = (): Shape => {
  const s = nowy(0.8)
  for (const [y, z] of [
    [0, -0.21],
    [0, 0],
    [0, 0.21],
    [0.15, -0.1],
    [0.15, 0.11]
  ] as const)
    s.box(0, y, z, 0.74, 0.13, 0.18, '#8d9bb0', {top: '#c3cede', taper: 0.94, taperZ: 0.7})
  return s
}

const drewno = (): Shape => {
  const s = nowy()
  for (const [y, z] of [
    [0.13, -0.14],
    [0.13, 0.14],
    [0.37, 0]
  ] as const)
    s.barrel(0, y, z, 0.13, 0.6, '#a8703d', {along: 'x', sides: 9, cap: '#f0d29c'})
  return s
}

const maszyny = (): Shape => {
  const s = nowy(0.4)
  s.bevel(0, 0, 0, 0.7, 0.12, 0.46, '#3a4152', {r: 0.03})
  s.bevel(-0.12, 0.12, 0, 0.36, 0.3, 0.36, '#4d8c9e', {r: 0.04, top: '#76b4c4'})
  s.barrel(-0.12, 0.27, 0.2, 0.11, 0.08, '#ffc83d', {along: 'z', sides: 10, cap: '#3a4152'})
  s.barrel(0.2, 0.26, 0, 0.14, 0.24, '#8d9bb0', {along: 'x', sides: 10, cap: '#e2543c'})
  return s.box(-0.2, 0.42, -0.08, 0.08, 0.16, 0.08, '#3a4152')
}

const meble = (): Shape => {
  const s = nowy()
  for (const x of [-0.24, 0.24]) for (const z of [-0.18, 0.18]) s.box(x, 0, z, 0.06, 0.1, 0.06, '#5e3d24')
  s.bevel(0, 0.1, 0.02, 0.56, 0.16, 0.44, '#c98a4b', {r: 0.04, top: '#e2a869'})
  s.bevel(0, 0.24, -0.18, 0.56, 0.34, 0.13, '#b87a3e', {r: 0.04, top: '#e2a869'})
  for (const x of [-0.28, 0.28]) s.bevel(x, 0.14, 0.02, 0.12, 0.24, 0.42, '#a96d34', {r: 0.03, top: '#d89a5a'})
  return s
}

const zboze = (): Shape => {
  const s = nowy()
  s.lathe(
    0,
    0,
    0,
    [
      [0.24, 0],
      [0.31, 0.12],
      [0.29, 0.3],
      [0.31, 0.37],
      [0.25, 0.36]
    ],
    ['#c9a671', '#dcbb86', '#c9a671', '#efd7aa'],
    11
  )
  return s.lathe(
    0,
    0.33,
    0,
    [
      [0.26, 0],
      [0.18, 0.11],
      [0.05, 0.17]
    ],
    ['#e0b23a', '#f2cb58'],
    11
  )
}

const bursztyn = (): Shape => {
  const s = nowy(1)
  for (const [x, z, k, c] of [
    [-0.15, 0.05, 1.15, '#f08a1c'],
    [0.2, 0.12, 0.8, '#ffb03d'],
    [0.09, -0.19, 0.95, '#d9720f']
  ] as const)
    s.lathe(
      x,
      0,
      z,
      [
        [0.13 * k, 0],
        [0.21 * k, 0.13 * k],
        [0.15 * k, 0.3 * k],
        [0.04 * k, 0.37 * k]
      ],
      [shade(c, 0.85), c, shade(c, 1.25)],
      6,
      x * 4
    )
  return s
}

const pierogi = (): Shape => {
  const s = nowy()
  s.lathe(
    0,
    0,
    0,
    [
      [0.22, 0],
      [0.42, 0.07],
      [0.43, 0.1],
      [0.36, 0.09]
    ],
    ['#cfd6e0', '#ffffff', '#2f5190'],
    16
  )
  for (const [x, z, y] of [
    [-0.16, 0.06, 0.08],
    [0.15, 0.08, 0.08],
    [0, -0.13, 0.08],
    [0, 0.03, 0.2]
  ] as const)
    s.lathe(
      x,
      y,
      z,
      [
        [0.17, 0],
        [0.18, 0.04],
        [0.1, 0.13],
        [0.03, 0.15]
      ],
      ['#e3c98f', '#f4e3bd', '#fbf1d8'],
      9
    )
  return s
}

const bizuteria = (): Shape => {
  const s = nowy(1)
  s.bevel(0, 0, 0.04, 0.56, 0.2, 0.44, '#7d3f8f', {r: 0.04, top: '#a45fb8'})
  const kolo = Array.from({length: 13}, (_, i): [number, number, number] => [
    Math.cos((i / 12) * Math.PI * 2) * 0.17,
    0.36 + Math.sin((i / 12) * Math.PI * 2) * 0.17,
    0.04
  ])
  s.tube(kolo, 0.035, '#ffc72e', {sides: 6})
  return s.bevel(0, 0.5, 0.04, 0.13, 0.12, 0.13, '#7fdcf2', {r: 0.05, top: '#d6f6ff'})
}

/** Dwie beczki stojące i jedna na boku: ropa ma czarną plamę, paliwo biały pas */
function beczki(kolor: string, pas: string, plama?: string): Shape {
  const s = nowy(0.5)
  if (plama) s.cylinder(0.1, 0, 0.26, 0.34, 0.02, plama, {sides: 9, top: plama})
  for (const [x, z] of [
    [-0.2, -0.08],
    [0.16, -0.14]
  ] as const) {
    s.cylinder(x, 0, z, 0.16, 0.46, kolor, {sides: 12, top: shade(kolor, 1.35)})
    for (const y of [0.13, 0.3]) s.cylinder(x, y, z, 0.172, 0.03, pas, {sides: 12, top: pas})
    s.cylinder(x + 0.06, 0.46, z + 0.04, 0.03, 0.025, pas, {sides: 7, top: pas})
  }
  return s.barrel(0.06, 0.14, 0.24, 0.14, 0.42, kolor, {along: 'x', sides: 12, cap: pas})
}

const ryby = (): Shape => {
  const s = nowy(0.5)
  s.bevel(0, 0, 0, 0.72, 0.2, 0.46, '#3f7fb0', {r: 0.03, top: '#dff1f8'})
  for (const [x, z, c] of [
    [-0.2, -0.06, '#8fb4cc'],
    [0.02, 0.05, '#b5cfdd'],
    [0.22, -0.04, '#7fa3bd']
  ] as const) {
    s.lathe(
      x,
      0.18,
      z,
      [
        [0.05, 0],
        [0.1, 0.08],
        [0.09, 0.2],
        [0.03, 0.3]
      ],
      [shade(c, 0.9), c, shade(c, 1.2)],
      8,
      x * 3
    )
    s.bevel(x, 0.45, z, 0.16, 0.08, 0.05, shade(c, 0.8), {r: 0.02, top: c})
  }
  return s
}

const paprykarz = (): Shape => {
  const s = nowy(0.6)
  for (const [x, y, z] of [
    [-0.18, 0, 0],
    [0.18, 0, 0.02],
    [0, 0.23, 0]
  ] as const) {
    s.cylinder(x, y, z, 0.17, 0.22, '#d9622b', {sides: 14, top: '#e6ecf2'})
    for (const h of [0, 0.195]) s.cylinder(x, y + h, z, 0.178, 0.025, '#c3cede', {sides: 14, top: '#e6ecf2'})
    s.cylinder(x, y + 0.07, z, 0.173, 0.07, '#ffe3a3', {sides: 14})
  }
  return s
}

export const SKRZYNIE: Record<Exclude<Goods, RegionGoods>, () => Shape> = {
  drewno,
  wegiel: () => kopiec('#33303b', '#4d4957'),
  ruda: () => kopiec('#a14f36', '#c98058'),
  zboze,
  bursztyn,
  meble,
  stal,
  pierogi,
  bizuteria,
  deski,
  cegly,
  maszyny,
  ropa: () => beczki('#3a3340', '#8a8394', '#1d1926'),
  paliwo: () => beczki('#d9402f', '#ffffff'),
  ryby,
  paprykarz
}
