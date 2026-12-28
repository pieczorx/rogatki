import type {AnimalId} from '../../../shared/characters.ts'
import {shade} from '../kit.ts'
import {arms, CALM, type Dress, ear, earShift, eyes, type Fur, joints, legs, mirrorPivots, mouth, oval, type Rig, trunk} from './anatomy.ts'
import {B} from './bones.ts'
import {bend, Clay, type P2, type P3, type Ring} from './clay.ts'

type Furs = readonly [Fur, Fur, Fur, Fur, Fur, Fur]
export interface Animal {
  furs: Furs
  make: (f: Fur, dress: Dress) => Rig
}

const INK = '#241c2c'
const f = (main: string, dark: string, light: string, skin: string): Fur => ({main, dark, light, skin})

/** Ogon z trzech członów: kości biegną wzdłuż niego, więc może się wlec i machać końcem */
function tail(
  c: Clay,
  pivot: P3[],
  points: readonly {p: P3; r: number | readonly [number, number]}[],
  color: string | readonly string[],
  o: {sides?: number; tip?: P3; up?: P3} = {}
): void {
  const n = points.length - 1
  const spot = (t: number): P3 => {
    const i = Math.min(n - 1, Math.floor(t * n))
    const k = t * n - i
    const [a, b] = [points[i]!.p, points[i + 1]!.p]
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  }
  pivot[B.TAIL1] = points[0]!.p
  pivot[B.TAIL2] = spot(0.36)
  pivot[B.TAIL3] = spot(0.68)
  // Udział kości liczymy z odległości do kolejnych punktów, bo ogon się zawija
  c.bone(p => {
    let [best, at] = [Infinity, 0]
    for (let k = 0; k <= 24; k++) {
      const q = spot(k / 24)
      const far = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
      if (far < best) [best, at] = [far, k / 24]
    }
    if (at < 0.26) return [B.TAIL1, B.TAIL1, 0]
    if (at < 0.46) return [B.TAIL1, B.TAIL2, (at - 0.26) / 0.2]
    if (at < 0.58) return [B.TAIL2, B.TAIL2, 0]
    if (at < 0.78) return [B.TAIL2, B.TAIL3, (at - 0.58) / 0.2]
    return [B.TAIL3, B.TAIL3, 0]
  }).limb(points, color, {sides: o.sides ?? 7, ...(o.tip ? {tip: o.tip} : {}), ...(o.up ? {up: o.up} : {})})
}

/** Głowa z poziomych przekrojów na kości głowy */
const skull = (c: Clay, rings: readonly Ring[], color: string, o: {tip?: number; base?: number; sides?: number} = {}) => {
  c.skull = rings
  return c.part(() => c.bone(B.HEAD).stack(rings, o.sides ?? 10, color, o))
}

/** Nos: guzik z lekkim połyskiem i odbiciem światła */
function nose(c: Clay, at: P3, size: P3, color: string): void {
  c.bone(B.HEAD).as({gloss: 0.55}, () => c.ball(at, size, color, {sides: 6, rings: 4, pow: 2.4}))
}

// --- Szop: maska włamywacza, bokobrody i ogon w paski ---

function szop(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 11, 0], CHEST: [0, 17, 0], HEAD: [0, 28, 0]})
  const torso: Ring[] = [
    {y: 7.5, x: 7, f: 6, b: 6.4},
    {y: 11.5, x: 9.2, f: 8.2, b: 8},
    {y: 17, x: 8.8, f: 7.8, b: 7.2},
    {y: 23, x: 6.8, f: 5.6, b: 5.6},
    {y: 29, x: 4.6, f: 4, b: 4.2}
  ]
  const body = trunk(c, torso, 17, fur.main)
  c.stain(body, oval(0, 15.5, 5.6, 7.6), fur.light)
  const hold = arms(c, pivot, {at: [7, 25, 0], r: 2.5, length: 13, fur: fur.main, hand: fur.dark, paw: [2.5, 2.6, 2.7], dress})
  legs(c, pivot, {at: [4.6, 10.5, 0], r: 3.3, fur: fur.main, foot: fur.dark, size: [3, 3.2, 4.4], dress})

  const head = skull(
    c,
    [
      {y: 27.2, x: 6.4, f: 6, b: 6},
      {y: 31, x: 12, f: 9.4, b: 8.8},
      {y: 35.4, x: 14, f: 10.4, b: 10},
      {y: 40.6, x: 12.8, f: 10.2, b: 10},
      {y: 45.4, x: 9.6, f: 8, b: 8.4},
      {y: 48.6, x: 5, f: 4.4, b: 4.6}
    ],
    fur.main,
    {tip: 49.4, base: 26.4}
  )
  c.stain(
    head,
    [
      [-1.5, 39],
      [1.5, 39],
      [2.2, 50],
      [-2.2, 50]
    ],
    fur.dark
  )
  c.stain(
    head,
    [
      [1.4, 40.6],
      [8.6, 41.6],
      [12.4, 38.6],
      [12.2, 43.4],
      [8, 45.4],
      [3, 44.4]
    ],
    fur.light,
    'przod',
    true
  )
  c.stain(
    head,
    [
      [1.2, 34.6],
      [7, 32.2],
      [13, 32.6],
      [13.4, 38.2],
      [8.6, 41.6],
      [1.4, 40.6]
    ],
    fur.dark,
    'przod',
    true
  )
  c.stain(
    head,
    [
      [-12.6, 26],
      [12.6, 26],
      [12.6, 32.4],
      [7, 32.2],
      [1.2, 34.4],
      [-1.2, 34.4],
      [-7, 32.2],
      [-12.6, 32.4]
    ],
    fur.light
  )
  // Bokobrody: dwa kanciaste kosmyki z każdej strony
  c.pair(() => {
    c.bone(B.HEAD)
    c.spike([11.6, 34.6, -0.4], [18.2, 33.2, -2], 3.2, fur.light, 4)
    c.spike([10.8, 31.4, 0], [15.8, 28.6, -1], 2.8, fur.light, 4)
  })
  const snout = c.part(() =>
    c.bone(B.HEAD).limb(
      [
        {p: [0, 33.4, 7], r: [5.4, 4]},
        {p: [0, 33.2, 11.4], r: [4, 3.2]},
        {p: [0, 33.4, 14], r: [2.6, 2.2]}
      ],
      fur.light,
      {sides: 8}
    )
  )
  nose(c, [0, 35.2, 13.8], [2.2, 1.6, 1.5], INK)
  const face = [...head, ...snout]
  const z = eyes(c, pivot, head, {x: 5.9, y: 37.6, r: [2.9, 3.3], white: '#fffdf6', look: 0.66, lid: fur.light, brow: null})
  brows(c, pivot, head, fur.main, 5.9, 42.4, 2.8)
  mouth(c, pivot, face, {y: 31.6, w: 2.6, curve: 1.3, open: [2.3, 1.9]})
  ear(c, pivot, {
    at: [8.2, 45, -0.6],
    outline: [
      [-3.4, -1.5],
      [3.6, -1.5],
      [4.4, 4],
      [2.8, 8.4],
      [0.4, 10],
      [-2.6, 7.4]
    ],
    inner: [
      [-2, -0.6],
      [2.4, -0.6],
      [2.9, 4],
      [1.7, 7],
      [0.4, 8],
      [-1.4, 6]
    ],
    color: fur.dark,
    light: fur.light,
    dress
  })
  tail(
    c,
    pivot,
    [
      {p: [0, 9.5, -6], r: 2.6},
      {p: [0, 8.4, -10], r: 4},
      {p: [0, 9.2, -13.6], r: 4.8},
      {p: [0, 12, -17], r: 5.2},
      {p: [0, 16.4, -19], r: 5.2},
      {p: [0, 21, -19.4], r: 4.6},
      {p: [0, 25, -18.4], r: 3.2}
    ],
    [fur.main, fur.dark, fur.main, fur.dark, fur.main, fur.dark],
    {tip: [0, 28.6, -17]}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 9, waist: 15, high: 27},
    shoulder: [7, 25, 0],
    arm: {length: 13, r: 2.5},
    leg: {at: [4.6, 10.5, 0], r: 3.3},
    hold,
    crown: {at: [0, 46, -0.4], r: 8.8, tilt: -0.1},
    eye: {x: 5.9, y: 37.6, z, r: 3.3, side: 13.8, back: -1},
    gait: {...CALM, tail: 1.2}
  }
}

/** Brwi osobno, gdy mają stać wyżej niż zwykle, np. nad maską */
function brows(c: Clay, pivot: P3[], head: ReturnType<Clay['part']>, color: string, x: number, y: number, w: number, r = 0.75): void {
  c.pair(() => {
    const at = (px: number, py: number): P3 => [px, py, c.front(head, px, py).z + 0.3]
    c.bone(B.BROW_L).stripe([at(x - w * 0.9, y - 0.3), at(x, y + 0.4), at(x + w * 0.9, y - 0.5)], r, color)
    pivot[B.BROW_L] = at(x, y)
  })
}

// --- Kret: jajko z różowym ryjkiem i łopatami zamiast rąk ---

function kret(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 9, 0], CHEST: [0, 15, 0], HEAD: [0, 27, 0]})
  const torso: Ring[] = [
    {y: 3.2, x: 7.4, f: 6.6, b: 7},
    {y: 8.5, x: 11, f: 9.4, b: 9.8},
    {y: 15, x: 11.6, f: 9.8, b: 10},
    {y: 22, x: 10.4, f: 8.6, b: 9},
    {y: 28.5, x: 8.8, f: 7, b: 8}
  ]
  const body = trunk(c, torso, 15, fur.main)
  c.stain(body, oval(0, 13.4, 6.4, 8.2), fur.light)
  // Łapy to łopaty z pazurami, dlatego nie mają zwykłych dłoni
  const hold = arms(c, pivot, {
    at: [10.2, 23, 0.4],
    r: 2.7,
    length: 11.4,
    fur: fur.main,
    hand: fur.skin,
    paw: [2, 3.8, 4],
    claws: {color: '#fff6e8', length: 2.6, n: 4},
    dress
  })
  legs(c, pivot, {at: [5.2, 6, 0.6], r: 3, fur: fur.main, foot: fur.skin, size: [3, 2.6, 4.6], toes: {color: fur.skin, n: 3}, dress})
  const head = skull(
    c,
    [
      {y: 25.4, x: 8.6, f: 6.8, b: 7.6},
      {y: 30, x: 10.6, f: 8.8, b: 9.2},
      {y: 35, x: 10.8, f: 9, b: 9.2},
      {y: 40, x: 8.8, f: 7.4, b: 7.8},
      {y: 43.6, x: 5, f: 4.2, b: 4.6}
    ],
    fur.main,
    {tip: 44.8, base: 25}
  )
  c.stain(
    head,
    [
      [-5, 27],
      [5, 27],
      [6.4, 31.6],
      [3.4, 34.8],
      [-3.4, 34.8],
      [-6.4, 31.6]
    ],
    fur.light
  )
  const snout = c.part(() =>
    c.bone(B.HEAD).limb(
      [
        {p: [0, 32.4, 6.4], r: [4.6, 3.8]},
        {p: [0, 32.2, 11], r: [3.2, 2.8]},
        {p: [0, 32.8, 15.2], r: [2.2, 2]},
        {p: [0, 33.4, 17.4], r: [2.4, 2.3]}
      ],
      [fur.light, fur.skin, fur.skin],
      {sides: 8}
    )
  )
  // Nos gwiazda: wianuszek małych macek
  c.bone(B.HEAD)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.17
    c.spike(
      [Math.sin(a) * 1.5, 33.6 + Math.cos(a) * 1.5, 17.6],
      [Math.sin(a) * 4.1, 33.7 + Math.cos(a) * 4.1, 19],
      0.95,
      shade(fur.skin, i % 2 ? 1.06 : 0.92),
      4
    )
  }
  c.ball([0, 33.6, 18.2], [1.5, 1.5, 0.9], shade(fur.skin, 0.72), {sides: 6, rings: 3})
  const z = eyes(c, pivot, head, {x: 5.3, y: 36.8, r: [2, 2.2], rim: fur.light, lid: fur.light, brow: fur.dark, browAt: 1.7, wrap: 0.7})
  mouth(c, pivot, [...head, ...snout], {y: 28.6, w: 2.8, curve: 1.2, open: [2.4, 1.8], teeth: true})
  // Sterczący czub, żeby od tyłu też było wiadomo, gdzie przód
  c.bone(B.HEAD)
  if (dress.ears === 0)
    for (const [x, h, z0] of [
      [-1.4, 48.6, -1.6],
      [0.4, 50.4, -0.4],
      [1.8, 48.2, -2]
    ] as const)
      c.spike([x * 0.8, 43.6, z0], [x * 1.8, h, z0 - 1.4], 1.1, fur.dark, 4)
  tail(
    c,
    pivot,
    [
      {p: [0, 6, -9], r: 1.5},
      {p: [0, 6.4, -12.4], r: 1.1},
      {p: [0, 8, -15.4], r: 0.8}
    ],
    fur.skin,
    {sides: 5, tip: [0, 9.6, -17]}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 5.4, waist: 13, high: 26.6},
    shoulder: [10.2, 23, 0.4],
    arm: {length: 11.4, r: 2.7},
    leg: {at: [5.2, 6, 0.6], r: 3},
    hold,
    crown: {at: [0, 40.6, -0.4], r: 8.4, tilt: -0.08},
    eye: {x: 5.4, y: 36.6, z, r: 2.9, side: 10.6, back: -1},
    gait: {...CALM, waddle: 1.7, swing: 0.7, tail: 0.6, pace: 1.12}
  }
}

// --- Bóbr: wielkie siekacze i ogon jak rakieta ---

function bobr(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 10, 0], CHEST: [0, 16, 0], HEAD: [0, 27, 0]})
  const torso: Ring[] = [
    {y: 4.6, x: 8.2, f: 7.6, b: 7.4},
    {y: 9.6, x: 11.8, f: 10.6, b: 9.6},
    {y: 15.5, x: 11.2, f: 10, b: 8.8},
    {y: 22, x: 8.4, f: 7, b: 6.6},
    {y: 28, x: 5.6, f: 4.8, b: 5}
  ]
  const body = trunk(c, torso, 16, fur.main)
  c.stain(body, oval(0, 13, 7.2, 8.4), fur.light)
  const hold = arms(c, pivot, {at: [8.4, 24, 0.6], r: 2.8, length: 12.4, fur: fur.main, hand: fur.dark, paw: [2.6, 2.7, 2.8], dress})
  legs(c, pivot, {
    at: [5.6, 7.6, 0.6],
    r: 3.6,
    fur: fur.main,
    foot: fur.dark,
    size: [3.7, 2.8, 5.2],
    toes: {color: shade(fur.dark, 1.15), n: 3},
    dress
  })
  const head = skull(
    c,
    [
      {y: 26.4, x: 6.6, f: 6, b: 6},
      {y: 30, x: 11.4, f: 9.2, b: 9},
      {y: 35, x: 12.6, f: 10, b: 10},
      {y: 40.5, x: 11.8, f: 9.6, b: 9.8},
      {y: 45, x: 8.8, f: 7.4, b: 7.8},
      {y: 47.6, x: 4.6, f: 4, b: 4.4}
    ],
    fur.main,
    {tip: 48.4, base: 25.8}
  )
  // Poduszki na wąsy
  const pads = c.part(() => c.pair(() => c.bone(B.HEAD).ball([3.4, 33, 9.4], [4.5, 3.7, 4.4], fur.light, {sides: 7, rings: 4, pow: 2.3})))
  const chin = c.part(() => c.bone(B.HEAD).ball([0, 29.8, 8], [3.6, 2.2, 3.2], fur.light, {sides: 7, rings: 3}))
  // Siekacze widać z drugiego końca peronu
  c.pair(() => c.slab([1.42, 28.6, 12.6], [2.5, 5, 1.1], '#f3a23b', {r: 0.4, taper: 1.06}))
  c.pair(() => {
    for (const [y, dz] of [
      [33.6, 0],
      [31.9, 0.4]
    ] as const)
      c.bone(B.HEAD).spike([6.6, y, 10.4 + dz], [13.6, y + (dz ? -1.4 : 1.2), 12.4], 0.22, '#fff6e8', 3)
  })
  nose(c, [0, 36.8, 12.4], [3.1, 2.2, 1.9], INK)
  const face = [...head, ...pads, ...chin]
  const z = eyes(c, pivot, head, {x: 5.8, y: 39.4, r: [2.5, 2.9], white: '#fffdf6', look: 0.68, lid: fur.dark, brow: fur.dark, browAt: 1.1})
  mouth(c, pivot, face, {y: 31.4, w: 3.6, curve: 1.3, open: [2.9, 2.4]})
  ear(c, pivot, {
    at: [9.2, 43.4, -1],
    outline: oval(0.4, 2.4, 3.6, 3.7, 7),
    inner: oval(0.5, 2.5, 2.2, 2.3, 6),
    color: fur.dark,
    light: fur.light,
    thick: 2,
    lean: -0.5,
    fold: 0.4,
    dress
  })
  // Ogon: płaska łopata w kratkę, wlecze się po ziemi i klepie
  const paddle = [
    {p: [0, 6, -8], r: [2.6, 1.8]},
    {p: [0, 3.6, -11.6], r: [4, 1.3]},
    {p: [0, 2.8, -15.6], r: [6.2, 1.15]},
    {p: [0, 3.4, -20], r: [6.8, 1.05]},
    {p: [0, 4.6, -24], r: [5.4, 0.9]},
    {p: [0, 5.6, -26.6], r: [2.8, 0.7]}
  ] as const
  tail(c, pivot, paddle as unknown as {p: P3; r: readonly [number, number]}[], [fur.main, fur.dark], {sides: 8, up: [0, 1, 0]})
  c.bone(bend(B.TAIL2, B.TAIL3, 2, -16, -20))
  const grid = shade(fur.dark, 0.72)
  for (const [z0, y, w] of [
    [-14, 4.1, 4.4],
    [-17, 4.2, 5.8],
    [-20, 4.7, 6.2],
    [-23, 5.4, 5]
  ] as const)
    c.slab([0, y, z0], [w * 2, 0.5, 0.5], grid, {r: 0.1})
  for (const x of [-2.6, 0, 2.6])
    c.limb(
      [
        {p: [x * 0.7, 4.1, -13], r: 0.3},
        {p: [x, 4.3, -18], r: 0.3},
        {p: [x * 0.8, 5.7, -24], r: 0.3}
      ],
      grid,
      {sides: 4}
    )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 6.6, waist: 14, high: 26},
    shoulder: [8.4, 24, 0.6],
    arm: {length: 12.4, r: 2.8},
    leg: {at: [5.6, 7.6, 0.6], r: 3.6},
    hold,
    crown: {at: [0, 44.6, -0.4], r: 9.2, tilt: -0.1},
    eye: {x: 5.8, y: 39.4, z, r: 3.1, side: 12, back: -1},
    gait: {...CALM, waddle: 1.6, hop: 0.8, tail: 0.7}
  }
}

// --- Chomik: kulka z policzkami pełnymi zapasów ---

function chomik(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 9, 0], CHEST: [0, 14, 0], HEAD: [0, 24, 0]})
  const torso: Ring[] = [
    {y: 2.4, x: 7.4, f: 6.8, b: 6.8},
    {y: 7, x: 11.6, f: 10.4, b: 10},
    {y: 13, x: 12.4, f: 11, b: 10.4},
    {y: 19.5, x: 10.4, f: 8.8, b: 8.6},
    {y: 25.5, x: 7.6, f: 6.4, b: 6.8}
  ]
  const body = trunk(c, torso, 14, fur.main)
  c.stain(body, oval(0, 11.6, 7.8, 9), fur.light)
  const hold = arms(c, pivot, {at: [9.8, 20.6, 1], r: 2.4, length: 9.2, fur: fur.main, hand: fur.skin, paw: [2.1, 2.1, 2.3], dress})
  legs(c, pivot, {at: [5.4, 5, 1.4], r: 3, fur: fur.main, foot: fur.skin, size: [2.6, 2.2, 4], toes: {color: fur.skin, n: 3}, dress})
  const head = skull(
    c,
    [
      {y: 23, x: 8, f: 7, b: 7},
      {y: 27, x: 14, f: 10.4, b: 9.8},
      {y: 32, x: 16, f: 11.4, b: 11},
      {y: 37.6, x: 14, f: 11, b: 11},
      {y: 43, x: 10.6, f: 8.8, b: 9},
      {y: 46.4, x: 5.6, f: 4.8, b: 5}
    ],
    fur.main,
    {tip: 47.4, base: 22}
  )
  c.stain(
    head,
    [
      [-2.2, 33],
      [2.2, 33],
      [3, 41],
      [1.4, 47],
      [-1.4, 47],
      [-3, 41]
    ],
    fur.light
  )
  c.stain(
    head,
    [
      [-10, 23],
      [10, 23],
      [10.5, 29],
      [4, 34.4],
      [-4, 34.4],
      [-10.5, 29]
    ],
    fur.light
  )
  const cheeks = c.part(() => {
    c.pair(() => c.bone(B.HEAD).ball([9.4, 29.6, 5.6], [6.4, 5.4, 5.6], fur.light, {sides: 8, rings: 5, pow: 2.2}))
    c.ball([0, 31, 9.4], [3.8, 3, 3.6], fur.light, {sides: 7, rings: 4})
  })
  c.pair(() => c.bone(B.HEAD).disc([12.4, 30.6, 10], [0.65, 0.05, 1], 1.7, 0.3, shade(fur.skin, 1.02), {sides: 7}))
  nose(c, [0, 33.4, 12.6], [1.6, 1.1, 1.1], shade(fur.skin, 0.82))
  c.pair(() => c.bone(B.HEAD).slab([0.8, 27.6, 11.9], [1.4, 2, 0.6], '#fffaf0', {r: 0.2}))
  const z = eyes(c, pivot, head, {x: 6.6, y: 36.6, r: [2.9, 3.3], lid: fur.dark, brow: fur.dark, browAt: 1.2, wrap: 0.75})
  mouth(c, pivot, [...head, ...cheeks], {y: 29.6, w: 2.4, curve: 1.2, open: [2.1, 1.8]})
  ear(c, pivot, {
    at: [9.8, 42, -0.6],
    outline: oval(0.6, 3, 4.2, 4.6, 8),
    inner: oval(0.7, 3, 2.8, 3.1, 7),
    color: fur.dark,
    light: fur.skin,
    thick: 1.8,
    lean: -0.4,
    fold: 0.5,
    dress
  })
  tail(
    c,
    pivot,
    [
      {p: [0, 6, -9.4], r: 1.8},
      {p: [0, 7, -11.6], r: 1.6},
      {p: [0, 8.6, -13], r: 1.1}
    ],
    fur.light,
    {sides: 5}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 4.6, waist: 12, high: 23.4},
    shoulder: [9.8, 20.6, 1],
    arm: {length: 9.2, r: 2.4},
    leg: {at: [5.4, 5, 1.4], r: 3},
    hold,
    crown: {at: [0, 42.8, -0.4], r: 10.6, tilt: -0.08},
    eye: {x: 6.6, y: 36.6, z, r: 3.7, side: 14.8, back: -1},
    gait: {...CALM, waddle: 2, hop: 1.1, swing: 0.8, tail: 0.5, pace: 1.2}
  }
}

// --- Lis: wielkie uszy, wąski pysk i ogon większy od niego samego ---

function lis(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 12, 0], CHEST: [0, 18, 0], HEAD: [0, 28.4, 0]})
  const torso: Ring[] = [
    {y: 9.4, x: 5.2, f: 4.8, b: 5},
    {y: 13, x: 7, f: 6.2, b: 6.4},
    {y: 18, x: 6.6, f: 5.8, b: 5.6},
    {y: 24, x: 6, f: 5, b: 4.8},
    {y: 29.4, x: 3.8, f: 3.4, b: 3.6}
  ]
  const body = trunk(c, torso, 18, fur.main)
  c.stain(
    body,
    [
      [-3.4, 9],
      [3.4, 9],
      [4, 16],
      [5, 24],
      [3, 30],
      [-3, 30],
      [-5, 24],
      [-4, 16]
    ],
    fur.light
  )
  // Futrzany kołnierz pod brodą
  c.bone(B.CHEST)
  if (!dress.sleeve) for (const x of [-2.6, 0, 2.6]) c.spike([x, 26, 3.4], [x * 1.3, 21 - (x ? 0 : 1.4), 7], 2, fur.light, 4)
  const hold = arms(c, pivot, {at: [6.6, 25.4, 0], r: 2, length: 13.6, fur: fur.main, hand: fur.dark, paw: [2, 2.3, 2.3], dress})
  legs(c, pivot, {at: [3.7, 12, 0], r: 2.5, fur: fur.dark, foot: fur.dark, size: [2.4, 2.8, 4.2], dress})
  const head = skull(
    c,
    [
      {y: 28, x: 4.6, f: 5.4, b: 5},
      {y: 31.4, x: 9.2, f: 8.4, b: 7.6},
      {y: 35.6, x: 13, f: 9.4, b: 9},
      {y: 40.4, x: 11.4, f: 8.8, b: 9},
      {y: 44.4, x: 8, f: 6.4, b: 7},
      {y: 46.8, x: 4, f: 3.4, b: 4}
    ],
    fur.main,
    {tip: 47.4, base: 27.2}
  )
  c.stain(
    head,
    [
      [1.4, 27],
      [9, 27],
      [14, 34.6],
      [9.4, 37],
      [4.6, 34.8],
      [1.4, 33]
    ],
    fur.light,
    'przod',
    true
  )
  c.pair(() => {
    c.bone(B.HEAD).spike([10.6, 35.4, -0.6], [17.6, 32, -2.4], 3.6, fur.light, 4)
    c.spike([9, 32, 0], [13.4, 27.4, -1], 2.8, fur.light, 4)
  })
  const snout = c.part(() => {
    c.bone(B.HEAD).limb(
      [
        {p: [0, 33.8, 6], r: [5.6, 4.2]},
        {p: [0, 33, 11.6], r: [3.4, 2.9]},
        {p: [0, 33.2, 17], r: [1.7, 1.6]}
      ],
      fur.main,
      {sides: 8}
    )
  })
  c.stain(
    snout,
    [
      [6, 28],
      [18, 28],
      [18, 33],
      [11.6, 33.4],
      [6, 33.6]
    ],
    fur.light,
    'bok'
  )
  nose(c, [0, 34.4, 17.6], [1.7, 1.4, 1.4], INK)
  const z = eyes(c, pivot, head, {
    x: 5.6,
    y: 38,
    r: [2.7, 3],
    white: '#fffdf6',
    iris: '#7a4a1c',
    look: 0.72,
    lid: fur.dark,
    brow: fur.dark,
    browAt: 0.9
  })
  mouth(c, pivot, [...head, ...snout], {y: 30.9, w: 2.6, curve: 1.2, open: [2, 1.8]})
  ear(c, pivot, {
    at: [7.6, 42.6, -1],
    outline: [
      [-4.2, -1],
      [4.4, -1.4],
      [3.6, 6],
      [1.2, 14.4],
      [-1.6, 9]
    ],
    inner: [
      [-2.6, 0],
      [2.8, -0.2],
      [2.3, 5.4],
      [1, 10.4],
      [-0.8, 7]
    ],
    color: fur.main,
    light: fur.light,
    thick: 2,
    lean: -0.2,
    dress
  })
  if (dress.ears !== 3) {
    c.pair(() => {
      const tip = c.part(() =>
        c.bone(B.EAR_L).plate(
          [
            [-1.2, 9.4],
            [2.7, 9.2],
            [1.3, 15.4]
          ],
          [7.6, 42.6, -1.2],
          [1, 0, 0],
          [0, 1, 0],
          2.8,
          fur.dark
        )
      )
      const out = -0.2 - (dress.ears === 2 ? 0.75 : dress.ears === 1 ? 0.26 : 0)
      c.move(tip, earShift(dress), [-0.1, 0.25, out], 1, [7.6, 42.6, -1])
    })
  }
  tail(
    c,
    pivot,
    [
      {p: [0, 12.4, -4.6], r: 1.8},
      {p: [0, 10.4, -9], r: 3.4},
      {p: [0, 10.4, -14], r: 5.6},
      {p: [0, 13, -19], r: 6.8},
      {p: [0, 18.4, -22.4], r: 6.6},
      {p: [0, 24, -23], r: 4.8}
    ],
    [fur.main, fur.main, fur.main, fur.main, fur.light],
    {tip: [0, 31.4, -20.6], sides: 8}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 10.6, waist: 16.4, high: 27.4},
    shoulder: [6.6, 25.4, 0],
    arm: {length: 13.6, r: 2},
    leg: {at: [3.7, 12, 0], r: 2.5},
    hold,
    crown: {at: [0, 43.6, -0.6], r: 8, tilt: -0.1},
    eye: {x: 5.6, y: 38, z, r: 3.1, side: 12.4, back: -1},
    gait: {...CALM, waddle: 0.6, hop: 1.1, swing: 1.15, lean: 1.3, tail: 1.5}
  }
}

// --- Dzik: byczy kark, ryj i irokez ---

function dzik(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 11, 0], CHEST: [0, 17, 0], HEAD: [0, 29, 1]})
  const torso: Ring[] = [
    {y: 7.6, x: 6.8, f: 6, b: 6.2},
    {y: 12, x: 8.6, f: 7.6, b: 7.6},
    {y: 18.5, x: 11.2, f: 8.8, b: 9.6, z: -0.4},
    {y: 25, x: 11, f: 7.8, b: 10, z: -0.8},
    {y: 30, x: 6.6, f: 5, b: 6.6, z: -0.6}
  ]
  const body = trunk(c, torso, 17, fur.main)
  c.stain(body, oval(0, 15.6, 5.8, 7.4), fur.light)
  const hold = arms(c, pivot, {at: [10.4, 25, 0], r: 3.2, length: 13.4, fur: fur.main, hand: fur.dark, paw: [2.7, 2.6, 2.8], dress})
  legs(c, pivot, {at: [4.8, 10.4, 0], r: 3.1, fur: fur.main, foot: fur.dark, size: [2.8, 3.2, 3.6], dress})
  const head = skull(
    c,
    [
      {y: 26.4, x: 6.6, f: 7, b: 6.6, z: 1},
      {y: 30, x: 10.6, f: 9.6, b: 9, z: 1},
      {y: 35, x: 12, f: 10.2, b: 10, z: 1},
      {y: 40.6, x: 10.8, f: 9, b: 9.6, z: 0.6},
      {y: 45, x: 7.6, f: 6, b: 7.4, z: 0},
      {y: 47.4, x: 4, f: 3.2, b: 4.4, z: -0.4}
    ],
    fur.main,
    {tip: 48, base: 25.6}
  )
  // Długi ryj z tarczą na końcu
  const snout = c.part(() => {
    c.bone(B.HEAD).limb(
      [
        {p: [0, 33.6, 8], r: [6.6, 5.2]},
        {p: [0, 32.6, 13], r: [5, 4.2]},
        {p: [0, 32.4, 17], r: [4.4, 3.8]}
      ],
      [fur.main, fur.dark],
      {sides: 8}
    )
  })
  c.as({gloss: 0.25}, () =>
    c.disc([0, 32.6, 17.6], [0, 0.05, 1], [5, 4.3], 0.9, fur.skin, {sides: 10, bevel: 0.8, edge: shade(fur.skin, 0.86)})
  )
  c.pair(() => c.disc([1.7, 32.8, 18.4], [0, 0.05, 1], [0.85, 1.35], 0.2, shade(fur.skin, 0.4), {sides: 6, bevel: 0.1}))
  // Szable wystają z dolnej szczęki i zaginają się do góry
  c.pair(() =>
    c.bone(B.HEAD).limb(
      [
        {p: [4.2, 29.6, 12.4], r: 1.3},
        {p: [6.6, 30.2, 13.8], r: 1.15},
        {p: [7.8, 32.6, 14], r: 0.8}
      ],
      '#fff6e0',
      {sides: 5, tip: [7.6, 35.8, 13.2]}
    )
  )
  const z = eyes(c, pivot, head, {x: 6, y: 39, r: [2.3, 2.5], white: '#fffdf6', look: 0.68, lid: fur.dark, brow: fur.dark, browAt: 0.6})
  mouth(c, pivot, [...head, ...snout], {y: 28.6, w: 3.4, curve: 1.2, open: [2.8, 2]})
  ear(c, pivot, {
    at: [8.4, 42.2, -0.6],
    outline: [
      [-2.8, -1],
      [3.4, -1.2],
      [4.2, 4],
      [2.6, 9.6],
      [-1.2, 5.6]
    ],
    inner: [
      [-1.6, 0],
      [2.2, 0],
      [2.8, 3.8],
      [1.9, 7],
      [-0.4, 4.6]
    ],
    color: fur.dark,
    light: fur.skin,
    lean: -0.55,
    dress
  })
  // Irokez od czoła po lędźwie
  c.bone(B.HEAD)
  const crest: [number, number, number][] = [
    [48.6, 0.6, 7],
    [46.6, -4.6, 7.4],
    [41.6, -9, 7]
  ]
  if (dress.ears === 0) for (const [y, z0, h] of crest.slice(0, 2)) hair(c, y, z0, h, fur.dark)
  hair(c, 41.6, -9, 7, fur.dark, 1)
  c.bone(B.CHEST)
  if (!dress.sleeve) {
    hair(c, 28.6, -7.4, 6, fur.dark, 1.6)
    hair(c, 23.6, -9.6, 5.4, fur.dark, 1.8)
  }
  tail(
    c,
    pivot,
    [
      {p: [0, 13, -6.4], r: 1},
      {p: [0, 13.6, -10], r: 0.8},
      {p: [0, 11, -13], r: 0.7},
      {p: [0, 8.6, -14.4], r: 1.7}
    ],
    [fur.main, fur.main, fur.dark],
    {sides: 5, tip: [0, 4.6, -15.4]}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 9.4, waist: 16, high: 28.4},
    shoulder: [10.4, 25, 0],
    arm: {length: 13.4, r: 3.2},
    leg: {at: [4.8, 10.4, 0], r: 3.1},
    hold,
    crown: {at: [0, 43.8, -0.4], r: 8.6, tilt: -0.12},
    eye: {x: 6, y: 39, z, r: 3, side: 11.4, back: -1},
    gait: {...CALM, waddle: 0.9, hop: 0.75, nod: 0.8, lean: 1.6, tail: 1.3, pace: 1.05}
  }
}

/** Kępa sztywnej sierści: trzy klingi obok siebie. `way` 0 = do góry, 1 = w tył */
function hair(c: Clay, y: number, z: number, h: number, color: string, way = 0.3): void {
  const [up, back] = [Math.cos(way), Math.sin(way)]
  for (const x of [-1.7, 1.7, 0]) {
    const k = x ? 0.82 : 1.08
    c.limb(
      [
        {p: [x, y - up * 1.6, z + back * 1.6], r: [0.9, 1.9]},
        {p: [x * 1.25, y + up * h * 0.45 * k, z - back * h * 0.45 * k], r: [0.7, 1.5]}
      ],
      shade(color, x ? 1.12 : 0.95),
      {sides: 4, tip: [x * 1.6, y + up * h * k, z - back * h * k - 1.4], up: [1, 0, 0]}
    )
  }
}

// --- Bocian: szczudła, skrzydła i dziób jak marchew ---

function bocian(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 19, 0], CHEST: [0, 24, 0], HEAD: [0, 38.6, 2.6]})
  const torso: Ring[] = [
    {y: 15, x: 4.4, f: 4, b: 5.4, z: -1},
    {y: 18.4, x: 7.4, f: 6.6, b: 8.2, z: -0.8},
    {y: 23.4, x: 8, f: 7.4, b: 7.8},
    {y: 28.4, x: 6.4, f: 6.2, b: 5.6, z: 0.6},
    {y: 33, x: 3.4, f: 3.4, b: 3, z: 1.6}
  ]
  trunk(c, torso, 24, fur.main)
  // Szyja idzie od piersi po głowę, więc zgina się razem z nią
  c.bone(bend(B.CHEST, B.HEAD, 1, 33, 38)).limb(
    [
      {p: [0, 30, 1.4], r: 3.6},
      {p: [0, 34.6, 2.4], r: 2.8},
      {p: [0, 41, 2.8], r: 2.7}
    ],
    fur.main,
    {sides: 7, up: [0, 0, 1]}
  )
  // Skrzydła zamiast rąk: biały bark i czarne lotki, które robią za palce
  const at: P3 = [7.4, 28.6, 0]
  const {sleeve} = dress
  c.pair(() => {
    c.bone(bend(B.ARM_L, B.HAND_L, 1, 23.4, 21.4)).limb(
      [
        {p: [7, 30, 0], r: [2.6, 1.4]},
        {p: [7.6, 27, -0.2], r: [4, 1.7]},
        {p: [7.8, 22, -0.4], r: [4, 1.5]},
        {p: [7.8, 18.4, -0.4], r: [3.4, 1.2]}
      ],
      sleeve ? [sleeve.color, sleeve.color, sleeve.cuff ?? sleeve.color] : fur.main,
      {sides: 6, up: [1, 0, 0]}
    )
    // Lotki zawijają się na drążku jak palce
    c.bone(bend(B.HAND_L, B.FINGERS_L, 1, 16.6, 14.8))
    for (const [i, dz] of [-2.6, -0.9, 0.8, 2.4].entries()) {
      c.limb(
        [
          {p: [8 - i * 0.1, 19, dz - 0.4], r: [1.1, 0.7]},
          {p: [8.4, 15.4 + i * 0.5, dz * 1.35 - 0.5], r: [1.25, 0.6]}
        ],
        dress.gloves ?? fur.dark,
        {sides: 4, up: [1, 0, 0], tip: [8.8, 11.6 + i * 1.1, dz * 1.6 - 0.6]}
      )
    }
  })
  pivot[B.ARM_L] = at
  pivot[B.HAND_L] = [7.7, 22.4, -0.3]
  pivot[B.FINGERS_L] = [8, 15.7, -0.4]
  // Szczudła z guzem w kolanie
  const {trousers, shoes} = dress
  c.pair(() => {
    c.bone(B.LEG_L)
    c.limb(
      [
        {p: [3.4, 18.4, -0.4], r: 2.4},
        {p: [3.4, 14.6, -0.2], r: 1.4}
      ],
      trousers?.color ?? fur.main,
      {sides: 6, up: [0, 0, 1]}
    )
    c.limb(
      [
        {p: [3.4, 15.4, -0.2], r: 0.95},
        {p: [3.4, 9, 0], r: 0.9},
        {p: [3.4, 2, 0], r: 0.95}
      ],
      fur.skin,
      {sides: 5, up: [0, 0, 1]}
    )
    c.ball([3.4, 8.8, 0], [1.45, 1.5, 1.5], shade(fur.skin, 0.9), {sides: 6, rings: 3})
    if (trousers)
      c.limb(
        [
          {p: [3.4, 15.4, -0.2], r: 2.1},
          {p: [3.4, 9.8, 0], r: 1.9}
        ],
        trousers.color,
        {sides: 6, up: [0, 0, 1]}
      )
    c.bone(B.FOOT_L)
    if (shoes) {
      c.ball([3.4, 1.5, 1.4], [2.2, 1.9, 4], shoes.color, {sides: 8, rings: 4, pow: 2.6})
      c.slab([3.4, 0.35, 1.4], [4.6, 0.8, 8.2], shoes.sole, {r: 0.9})
    } else {
      for (const [dx, l] of [
        [-2.2, 4.6],
        [0, 5.8],
        [2.2, 4.6]
      ] as const)
        c.spike([3.4, 0.9, 0], [3.4 + dx, 0.35, l], 0.85, shade(fur.skin, 1.04), 4)
      c.spike([3.4, 0.8, 0], [3.4, 0.3, -2.8], 0.7, fur.skin, 4)
    }
  })
  pivot[B.LEG_L] = [3.4, 17.6, 0]
  pivot[B.FOOT_L] = [3.4, 1.6, 0]
  const head = skull(
    c,
    [
      {y: 39.8, x: 4.4, f: 4.4, b: 4.4, z: 2.8},
      {y: 42.6, x: 7, f: 6.6, b: 6.8, z: 2.8},
      {y: 46.4, x: 7.4, f: 7, b: 7.2, z: 2.6},
      {y: 50, x: 5.6, f: 5.2, b: 5.6, z: 2.4},
      {y: 52, x: 2.8, f: 2.6, b: 3, z: 2}
    ],
    fur.main,
    {tip: 52.8, base: 39.2}
  )
  c.stain(
    head,
    [
      [1.6, 44.6],
      [5.4, 43.6],
      [7.2, 45.4],
      [7.6, 47.6],
      [5, 49.6],
      [2, 48.6]
    ],
    fur.dark,
    'przod',
    true
  )
  // Górna połowa dzioba na stałe, dolna otwiera się przy krzyku i klekocie
  c.bone(B.HEAD).limb(
    [
      {p: [0, 45, 8], r: [2.4, 1.9]},
      {p: [0, 44, 15], r: [1.5, 1.2]}
    ],
    fur.skin,
    {sides: 6, tip: [0, 41.8, 25]}
  )
  c.limb(
    [
      {p: [0, 43.4, 8], r: [1.9, 1]},
      {p: [0, 42.6, 15], r: [1.1, 0.7]}
    ],
    shade(fur.skin, 0.82),
    {sides: 6, tip: [0, 41.2, 23]}
  )
  const eyeZ = eyes(c, pivot, head, {x: 4.3, y: 46.6, r: [2.3, 2.6], white: '#fffdf6', look: 0.62, lid: fur.main, brow: null, wrap: 0.75})
  brows(c, pivot, head, fur.main, 4.3, 50, 2, 0.6)
  c.bone(B.GAPE).limb(
    [
      {p: [0, 41.6, 8.4], r: [1.9, 1]},
      {p: [0, 38.8, 14], r: [1.2, 0.7]}
    ],
    shade(fur.skin, 0.74),
    {sides: 6, tip: [0, 35.4, 21]}
  )
  c.limb(
    [
      {p: [0, 42, 8.6], r: [1.1, 0.5]},
      {p: [0, 40.2, 13], r: [0.7, 0.4]}
    ],
    '#ef7f92',
    {sides: 5}
  )
  pivot[B.GAPE] = [0, 43, 7]
  pivot[B.MOUTH] = [0, 42, 8]
  if (dress.ears === 0)
    for (const x of [-1.2, 0.2, 1.4]) c.bone(B.HEAD).spike([x * 0.8, 51.4, 1], [x * 1.8, 56.4 - Math.abs(x), -3.4], 0.9, fur.main, 4)
  // Czarny kuper
  tail(
    c,
    pivot,
    [
      {p: [0, 19, -7], r: [4.2, 1.6]},
      {p: [0, 16.8, -11], r: [4.4, 1.3]},
      {p: [0, 14.4, -14.6], r: [3.4, 0.9]}
    ],
    fur.dark,
    {sides: 6, tip: [0, 12.6, -17.6], up: [0, 1, 0]}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 16.4, waist: 21, high: 31.4},
    shoulder: at,
    arm: {length: 15, r: 3},
    leg: {at: [3.4, 17.6, 0], r: 2},
    hold: [7.8, 14.6, 1],
    grip: [6.2, 17.1, -0.4],
    crown: {at: [0, 49.6, 2], r: 6, tilt: -0.08},
    eye: {x: 4.3, y: 46.6, z: eyeZ, r: 2.7, side: 7.4, back: 1},
    gait: {...CALM, waddle: 0.4, hop: 0.7, swing: 0.95, nod: 2.4, lean: 0.8, tail: 0.6, pace: 0.85}
  }
}

// --- Żubr: garb, broda i rogi, pół tony spokoju ---

function zubr(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 11, 0], CHEST: [0, 17, 0], HEAD: [0, 29, 2]})
  const torso: Ring[] = [
    {y: 7, x: 7, f: 6.4, b: 6},
    {y: 11.6, x: 9, f: 8, b: 7.4},
    {y: 18.4, x: 12, f: 9, b: 10.6, z: -0.6},
    {y: 26, x: 13, f: 8.6, b: 13, z: -1.2},
    {y: 32.4, x: 9.4, f: 5.4, b: 11.4, z: -2}
  ]
  const body = trunk(c, torso, 17, [fur.main, fur.main, fur.dark, fur.dark])
  c.stain(body, oval(0, 13.6, 5.6, 6.4), fur.light)
  // Wełna na garbie
  c.bone(B.CHEST)
  if (!dress.sleeve) {
    for (const [x, y, z0, r] of [
      [0, 34, -8, 6],
      [-6.4, 31.4, -6, 5.2],
      [6.4, 31.4, -6, 5.2],
      [0, 28, -12, 5.4]
    ] as const) {
      c.ball([x, y, z0], [r, r * 0.8, r * 0.9], shade(fur.dark, 1 + (x ? 0.1 : 0)), {sides: 7, rings: 4})
    }
  }
  const hold = arms(c, pivot, {at: [11.8, 25.4, 0.4], r: 3.6, length: 14, fur: fur.dark, hand: '#3b2f33', paw: [2.9, 2.7, 3], dress})
  legs(c, pivot, {at: [5, 10, 0], r: 3.3, fur: fur.main, foot: '#3b2f33', size: [3, 3.4, 3.6], dress})
  const head = skull(
    c,
    [
      {y: 26, x: 6, f: 7, b: 6, z: 3},
      {y: 30, x: 9.6, f: 9.6, b: 8, z: 3},
      {y: 36, x: 11.4, f: 9.6, b: 9.4, z: 2},
      {y: 42, x: 10.8, f: 8.4, b: 9, z: 1},
      {y: 46.4, x: 7, f: 5.6, b: 6.6, z: 0.4}
    ],
    fur.dark,
    {tip: 47.6, base: 25}
  )
  const snout = c.part(() => {
    c.bone(B.HEAD).limb(
      [
        {p: [0, 33.8, 9], r: [7.4, 5.8]},
        {p: [0, 32.4, 14.4], r: [6.4, 4.8]},
        {p: [0, 32, 17], r: [5.4, 3.8]}
      ],
      [fur.main, fur.light],
      {sides: 8}
    )
  })
  c.as({gloss: 0.4}, () => c.bone(B.HEAD).ball([0, 34, 17], [3.8, 2, 1.8], '#3b2f33', {sides: 8, rings: 4, pow: 2.6}))
  c.pair(() => c.disc([1.8, 34, 18.7], [0.2, 0, 1], [0.7, 0.8], 0.15, '#1c1518', {sides: 5, bevel: 0.1}))
  // Broda
  c.bone(B.HEAD)
  for (const [x, y, z0, l] of [
    [0, 27.4, 10.4, 9.4],
    [-3.2, 28, 8.6, 7.4],
    [3.2, 28, 8.6, 7.4]
  ] as const)
    c.limb(
      [
        {p: [x, y + 1.4, z0], r: 2.7},
        {p: [x * 1.1, y - l * 0.4, z0 + 0.4], r: 2}
      ],
      fur.dark,
      {sides: 5, up: [0, 0, 1], tip: [x * 0.9, y - l, z0 + 1]}
    )
  // Kędzierzawa grzywka chowa się pod czapką
  if (dress.ears === 0) {
    for (const [x, y, z0, r] of [
      [0, 46.6, 4.4, 4.6],
      [-4.8, 45.6, 2.4, 4],
      [4.8, 45.6, 2.4, 4],
      [0, 47.6, -1.6, 4.6]
    ] as const)
      c.ball([x, y, z0], [r, r * 0.78, r * 0.9], shade(fur.dark, x ? 1.12 : 0.94), {sides: 7, rings: 4})
  }
  const horn = dress.ears === 2 || dress.ears === 3 ? -5.6 : 0
  c.pair(() => {
    c.limb(
      [
        {p: [9.6, 42.4 + horn, 0], r: 2.3},
        {p: [14.2, 42 + horn, 0.6], r: 2},
        {p: [17, 45 + horn, 1.2], r: 1.5}
      ],
      ['#5b4a45', '#d9c8a8'],
      {sides: 6, tip: [16, 50.8 + horn, 1.8]}
    )
  })
  const z = eyes(c, pivot, head, {
    x: 6.6,
    y: 38.6,
    r: [2.3, 2.5],
    white: '#fffdf6',
    iris: '#6b3d1a',
    look: 0.74,
    lid: fur.light,
    brow: shade(fur.dark, 0.7),
    browAt: 0.7
  })
  mouth(c, pivot, [...head, ...snout], {y: 29.6, w: 3.6, curve: 1.1, open: [3, 1.9]})
  ear(c, pivot, {
    at: [11, 38.4, -0.8],
    outline: [
      [-1, -2],
      [4, -2.2],
      [7, 0],
      [4.4, 2],
      [-1, 1.8]
    ],
    inner: [
      [0.4, -1],
      [3.6, -1.2],
      [5.4, 0],
      [3.8, 1],
      [0.4, 0.9]
    ],
    color: fur.main,
    light: fur.skin,
    lean: -0.25,
    fold: 0,
    dress: {...dress, ears: 0}
  })
  tail(
    c,
    pivot,
    [
      {p: [0, 13.4, -6], r: 1.1},
      {p: [0, 13, -10], r: 0.9},
      {p: [0, 8.8, -12.4], r: 0.8},
      {p: [0, 6.4, -12.8], r: 1.9}
    ],
    [fur.main, fur.main, fur.dark],
    {sides: 5, tip: [0, 2, -13.4]}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 8.8, waist: 16, high: 29.6},
    shoulder: [11.8, 25.4, 0.4],
    arm: {length: 14, r: 3.6},
    leg: {at: [5, 10, 0], r: 3.3},
    hold,
    crown: {at: [0, 43.6, 0.8], r: 9.6, tilt: -0.05},
    eye: {x: 6.6, y: 38.6, z, r: 3, side: 11.2, back: 0},
    gait: {...CALM, waddle: 1.3, hop: 0.5, swing: 0.85, nod: 0.9, lean: 1.5, pace: 0.88}
  }
}

// --- Borsuk: dwa czarne pasy od nosa po uszy ---

function borsuk(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 10, 0], CHEST: [0, 16, 0], HEAD: [0, 27, 1]})
  const torso: Ring[] = [
    {y: 6, x: 8, f: 7, b: 7.2},
    {y: 10.4, x: 11, f: 9, b: 9.4},
    {y: 16.4, x: 11.2, f: 9, b: 9.4},
    {y: 22.6, x: 9.4, f: 7.4, b: 7.8},
    {y: 28, x: 6, f: 5, b: 5.4}
  ]
  const body = trunk(c, torso, 16, fur.main)
  c.stain(body, oval(0, 14.4, 6.8, 9), fur.dark)
  const hold = arms(c, pivot, {
    at: [9.4, 24, 0.2],
    r: 3,
    length: 12.8,
    fur: fur.dark,
    hand: fur.dark,
    paw: [2.6, 2.6, 2.9],
    claws: {color: '#efe6d6', length: 2, n: 3},
    dress
  })
  legs(c, pivot, {at: [5.2, 8.4, 0.2], r: 3.5, fur: fur.dark, foot: fur.dark, size: [3.2, 2.9, 4.8], toes: {color: '#efe6d6', n: 3}, dress})
  const head = skull(
    c,
    [
      {y: 26, x: 6.4, f: 6.4, b: 6, z: 1},
      {y: 29.8, x: 10.6, f: 9.4, b: 8.8, z: 1},
      {y: 34.6, x: 12.4, f: 10, b: 9.8, z: 0.8},
      {y: 39.6, x: 11.4, f: 9.2, b: 9.6, z: 0.4},
      {y: 43.8, x: 8, f: 6.6, b: 7.4},
      {y: 46, x: 4.2, f: 3.4, b: 4.4}
    ],
    fur.light,
    {tip: 46.8, base: 25.2}
  )
  const snout = c.part(() => {
    c.bone(B.HEAD).limb(
      [
        {p: [0, 32.8, 8], r: [5.8, 4.4]},
        {p: [0, 31.8, 13.4], r: [4, 3.2]},
        {p: [0, 31.8, 17], r: [2.7, 2.2]}
      ],
      fur.light,
      {sides: 8}
    )
  })
  // Pasy lecą przez oczy i uszy aż na kark; ta sama łata maluje głowę i pysk
  const band: P2[] = [
    [1.5, 31.4],
    [4.4, 30.4],
    [9.4, 34.8],
    [10.4, 40],
    [8.4, 46],
    [4.2, 48],
    [3, 40]
  ]
  c.stain(head, band, INK, 'przod', true)
  c.stain(
    snout,
    [
      [1.6, 32],
      [3.2, 30.6],
      [7.4, 32.4],
      [7.4, 37],
      [3.2, 37]
    ],
    INK,
    'przod',
    true
  )
  c.stain(
    head,
    [
      [4, 48],
      [10, 45],
      [11.4, 40],
      [9, 36],
      [4, 40]
    ],
    INK,
    'tyl',
    true
  )
  nose(c, [0, 33.2, 17.4], [2.4, 1.7, 1.6], '#1b1520')
  const z = eyes(c, pivot, head, {
    x: 6.1,
    y: 37.8,
    r: [2.4, 2.7],
    white: '#fffdf6',
    look: 0.62,
    lid: fur.light,
    brow: fur.light,
    browAt: 0.9
  })
  mouth(c, pivot, [...head, ...snout], {y: 29.2, w: 2.9, curve: 1.2, open: [2.3, 1.8]})
  ear(c, pivot, {
    at: [9.4, 42.4, -1.4],
    outline: oval(0.2, 1.8, 3, 3.2, 7),
    inner: oval(0.2, 1.4, 1.9, 2, 6),
    color: fur.light,
    light: INK,
    thick: 2,
    lean: -0.5,
    fold: 0.35,
    dress
  })
  tail(
    c,
    pivot,
    [
      {p: [0, 9.6, -8], r: 1.8},
      {p: [0, 9, -11.4], r: 3},
      {p: [0, 8.8, -14.8], r: 2.8}
    ],
    [fur.main, fur.light],
    {sides: 6, tip: [0, 8.6, -19]}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 7.6, waist: 14.6, high: 26.4},
    shoulder: [9.4, 24, 0.2],
    arm: {length: 12.8, r: 3},
    leg: {at: [5.2, 8.4, 0.2], r: 3.5},
    hold,
    crown: {at: [0, 42.6, -0.6], r: 8.8, tilt: -0.1},
    eye: {x: 6.1, y: 37.8, z, r: 3.1, side: 11.8, back: -1},
    gait: {...CALM, waddle: 1.4, hop: 0.8, nod: 0.6, lean: 1.2, tail: 0.8}
  }
}

// --- Jeż: buzia w wielkiej kuli kolców ---

function jez(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 8.4, 0], CHEST: [0, 14, 0], HEAD: [0, 24.6, 0]})
  const torso: Ring[] = [
    {y: 4.2, x: 7, f: 6.6, b: 6.4},
    {y: 8.6, x: 9.6, f: 9, b: 8.6},
    {y: 14, x: 9.6, f: 8.8, b: 8.4},
    {y: 20, x: 7.8, f: 6.8, b: 6.8},
    {y: 26, x: 5.8, f: 5, b: 5.4}
  ]
  trunk(c, torso, 14, fur.light)
  const hold = arms(c, pivot, {at: [8, 21.4, 1], r: 2.2, length: 10.6, fur: fur.light, hand: fur.skin, paw: [2, 2.1, 2.2], dress})
  legs(c, pivot, {at: [4.4, 6.6, 0.8], r: 2.7, fur: fur.light, foot: fur.skin, size: [2.6, 2.4, 4.2], toes: {color: fur.skin, n: 3}, dress})
  const head = skull(
    c,
    [
      {y: 24.4, x: 7.4, f: 6.6, b: 6.6},
      {y: 28, x: 11, f: 9.2, b: 9},
      {y: 33, x: 12, f: 9.8, b: 10},
      {y: 38, x: 10.6, f: 9, b: 9.6},
      {y: 42, x: 7, f: 6, b: 7}
    ],
    fur.light,
    {tip: 43.6, base: 23.6}
  )
  c.pair(() => c.bone(B.HEAD).disc([8.6, 30.4, 6.6], [0.8, 0, 1], 1.5, 0.25, '#ef9d96', {sides: 7}))
  const snout = c.part(() =>
    c.bone(B.HEAD).limb(
      [
        {p: [0, 31.4, 7], r: [4.4, 3.6]},
        {p: [0, 31.2, 12], r: [2.6, 2.2]},
        {p: [0, 32.2, 15.4], r: [1.4, 1.3]}
      ],
      fur.light,
      {sides: 8}
    )
  )
  nose(c, [0, 33.2, 16.2], [1.9, 1.7, 1.6], INK)
  const z = eyes(c, pivot, head, {x: 5.2, y: 35.6, r: [2.5, 2.9], lid: fur.dark, brow: fur.dark, browAt: 0.8, wrap: 0.7})
  mouth(c, pivot, [...head, ...snout], {y: 28.4, w: 2.8, curve: 1.3, open: [2.2, 1.8]})
  // Kolce: gęsta czapa za twarzą i płaszcz na plecach, od przodu układają się w promienie
  const spikes = (centre: P3, size: P3, rows: number, from: number, len: number, keep: (n: P3) => boolean): void => {
    c.ball(centre, size, fur.dark, {sides: 10, rings: 6})
    for (let k = 0; k < rows; k++) {
      const lat = from + ((Math.PI / 2 - from) * k) / rows
      const n = Math.max(3, Math.round(15 * Math.cos(lat)))
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) / 2) / n) * Math.PI * 2
        const d: P3 = [Math.sin(a) * Math.cos(lat), Math.sin(lat), -Math.cos(a) * Math.cos(lat)]
        if (!keep(d)) continue
        const root: P3 = [centre[0] + d[0] * size[0] * 0.9, centre[1] + d[1] * size[1] * 0.9, centre[2] + d[2] * size[2] * 0.9]
        const l = len * (0.86 + ((i * 7 + k * 3) % 5) * 0.08)
        const tint = (i + k) % 3
        c.limb(
          [
            {p: root, r: 2},
            {p: [root[0] + d[0] * l * 0.62, root[1] + d[1] * l * 0.62 + 0.3, root[2] + d[2] * l * 0.62 - 0.6], r: 1.05}
          ],
          tint ? fur.main : shade(fur.main, 0.86),
          {sides: 4, tip: [root[0] + d[0] * l, root[1] + d[1] * l + 0.8, root[2] + d[2] * l - 1.2], caps: 'gora'}
        )
      }
    }
  }
  const low = dress.ears === 0 ? 2 : 0.62
  c.bone(B.HEAD)
  spikes([0, 34.4, -3.4], [13.4, 12.6, 11], 5, -0.55, 6.4, d => d[2] < 0.34 && d[1] < low)
  c.bone(B.CHEST)
  if (!dress.sleeve) spikes([0, 15.4, -3.6], [10.4, 10.4, 8], 4, -0.5, 5.2, d => d[2] < -0.18 && d[1] < 0.8)
  tail(
    c,
    pivot,
    [
      {p: [0, 7, -9], r: 1.2},
      {p: [0, 7, -11], r: 1},
      {p: [0, 7.6, -13], r: 0.7}
    ],
    fur.skin,
    {sides: 5}
  )
  pivot[B.EAR_L] = [9, 40, 0]
  if (dress.ears < 3) {
    c.pair(() => {
      const made = c.part(() => {
        c.bone(B.EAR_L).plate(oval(0, 1.6, 2.4, 2.6, 7), [8.2, 40, 4.2], [1, 0, 0], [0, 1, 0], 1.4, fur.light)
        c.plate(oval(0, 1.6, 1.5, 1.7, 6), [8.2, 40, 5], [1, 0, 0], [0, 1, 0], 0.3, fur.skin)
      })
      c.move(made, [0, 0, 0], [0, 0.3, -0.5], 1, [8.2, 40, 4.2])
    })
  }
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 6.2, waist: 12, high: 24.4},
    shoulder: [8, 21.4, 1],
    arm: {length: 10.6, r: 2.2},
    leg: {at: [4.4, 6.6, 0.8], r: 2.7},
    hold,
    crown: {at: [0, 41.6, -1.6], r: 10.6, tilt: -0.14},
    eye: {x: 5.2, y: 35.6, z, r: 3, side: 11.4, back: 1},
    gait: {...CALM, waddle: 1.5, swing: 0.8, tail: 0.4, pace: 1.18}
  }
}

// --- Żaba: oczy na dachu, usta na całą szerokość, skoki zamiast kroków ---

function zaba(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 10, 0], CHEST: [0, 15, 0], HEAD: [0, 25, 0]})
  const torso: Ring[] = [
    {y: 5.4, x: 7, f: 6, b: 6.4},
    {y: 9.4, x: 9.4, f: 8, b: 8},
    {y: 15, x: 9, f: 8, b: 7},
    {y: 21, x: 7.4, f: 6.4, b: 5.6},
    {y: 26.4, x: 6.4, f: 5.4, b: 5}
  ]
  const body = trunk(c, torso, 15, fur.main)
  c.stain(
    body,
    [
      [-5.4, 5],
      [5.4, 5],
      [7.2, 11],
      [6.4, 20],
      [4.4, 27],
      [-4.4, 27],
      [-6.4, 20],
      [-7.2, 11]
    ],
    fur.light
  )
  const hold = arms(c, pivot, {at: [7.8, 22.4, 0.4], r: 1.8, length: 12.6, fur: fur.main, hand: fur.main, paw: [1.6, 1.5, 1.9], dress})
  // Palce z przylgami
  pivot[B.FINGERS_L] = [7.4, 8.6, 0.6]
  if (!dress.gloves) {
    c.pair(() => {
      c.bone(B.FINGERS_L)
      for (const dz of [-1.7, 0.2, 2.1]) {
        c.limb(
          [
            {p: [7.8, 9.4, 0.6 + dz * 0.5], r: 0.6},
            {p: [8.2, 7.4, 0.6 + dz], r: 0.55}
          ],
          fur.main,
          {sides: 4}
        )
        c.ball([8.3, 6.8, 0.6 + dz * 1.1], [0.95, 0.9, 0.95], fur.light, {sides: 5, rings: 3})
      }
    })
  }
  legs(c, pivot, {at: [5.6, 8.6, 0], r: 2.5, fur: fur.main, foot: fur.main, size: [2.6, 1.8, 4.2], dress})
  c.pair(() => {
    if (!dress.trousers) c.bone(B.LEG_L).ball([6.6, 8, -0.6], [3.9, 3.8, 4.4], fur.main, {sides: 7, rings: 4})
    if (dress.shoes) return
    c.bone(B.FOOT_L)
    for (const dx of [-2.8, 0, 2.8]) {
      c.limb(
        [
          {p: [5.6, 0.8, 3], r: [1.2, 0.6]},
          {p: [5.6 + dx, 0.6, 8], r: [0.9, 0.5]}
        ],
        fur.main,
        {sides: 4, up: [0, 1, 0]}
      )
      c.ball([5.6 + dx * 1.1, 0.7, 8.8], [1.3, 0.7, 1.3], fur.light, {sides: 6, rings: 3})
    }
  })
  const head = skull(
    c,
    [
      {y: 24.4, x: 9, f: 7.4, b: 6.4},
      {y: 27.6, x: 14.6, f: 11, b: 9},
      {y: 31.6, x: 16.2, f: 12.2, b: 10},
      {y: 34.4, x: 15.4, f: 11.8, b: 10},
      {y: 38.4, x: 12, f: 8.8, b: 9},
      {y: 41, x: 7, f: 5, b: 6}
    ],
    fur.main,
    {tip: 41.8, base: 23.4, sides: 12}
  )
  c.stain(
    head,
    [
      [-17, 23],
      [17, 23],
      [17, 31],
      [9, 30.2],
      [0, 29.8],
      [-9, 30.2],
      [-17, 31]
    ],
    fur.light
  )
  for (const [x, y, r] of [
    [6.4, 37.4, 1.7],
    [-9, 36.6, 1.4],
    [-3.4, 40, 1.5],
    [11.6, 34.6, 1.3]
  ] as const)
    c.stain(head, oval(x, y, r, r, 6), fur.dark)
  c.stain(head, oval(4, 3, 2.2, 2, 6), fur.dark, 'gora')
  c.stain(head, oval(-6, 4.6, 1.8, 1.8, 6), fur.dark, 'gora')
  c.pair(() => c.bone(B.HEAD).disc([1.4, 34.6, 11.7], [0.1, 0.3, 1], 0.45, 0.12, fur.dark, {sides: 5, bevel: 0.1}))
  // Oczy to dwie wieżyczki
  const bulbs = c.part(() => c.pair(() => c.bone(B.HEAD).ball([8, 42, 3.4], [5.4, 5.6, 5], fur.main, {sides: 9, rings: 5, pow: 2.2})))
  const z = eyes(c, pivot, bulbs, {
    x: 8,
    y: 42.6,
    r: [3.9, 4],
    white: '#ffe27a',
    slit: 'poziom',
    look: 0.7,
    lid: fur.dark,
    brow: null,
    wrap: 0.3
  })
  brows(c, pivot, bulbs, fur.dark, 8, 46.4, 2.8, 0.7)
  // Usta od ucha do ucha, których nie ma
  mouth(c, pivot, head, {y: 30.6, w: 11.4, curve: 2, open: [6.6, 3], r: 0.46})
  pivot[B.EAR_L] = [10, 40, 0]
  pivot[B.TAIL1] = pivot[B.TAIL2] = pivot[B.TAIL3] = [0, 8, -7]
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 7.2, waist: 13, high: 25},
    shoulder: [7.8, 22.4, 0.4],
    arm: {length: 12.6, r: 1.8},
    leg: {at: [5.6, 8.6, 0], r: 2.5},
    hold,
    ...(dress.gloves ? {} : {grip: [5.5, 10, 0.6]}),
    // Czapka kładzie się na oczach, bo głowa jest płaska
    crown: {at: [0, 45, -1.4], r: 9.8, tilt: -0.3},
    eye: {x: 8, y: 42.6, z, r: 4.2, side: 13.4, back: 0},
    gait: {...CALM, waddle: 0.3, hop: 3.2, swing: 1.1, nod: 0.6, lean: 1.2, tail: 0, pace: 0.72}
  }
}

// --- Ryś: pędzelki na uszach, bokobrody w paski, krótki ogon ---

function rys(fur: Fur, dress: Dress): Rig {
  const c = new Clay()
  const pivot = joints({ROOT: [0, 11.6, 0], CHEST: [0, 17.6, 0], HEAD: [0, 28.4, 0]})
  const torso: Ring[] = [
    {y: 8.4, x: 6.4, f: 5.8, b: 6},
    {y: 12.6, x: 8.2, f: 7.2, b: 7.4},
    {y: 18, x: 8, f: 6.8, b: 6.8},
    {y: 24, x: 7, f: 5.6, b: 5.6},
    {y: 29.4, x: 4.6, f: 4, b: 4.2}
  ]
  const body = trunk(c, torso, 17.6, fur.main)
  c.stain(
    body,
    [
      [-3.8, 8],
      [3.8, 8],
      [4.8, 15],
      [4.4, 24],
      [3, 30],
      [-3, 30],
      [-4.4, 24],
      [-4.8, 15]
    ],
    fur.light
  )
  for (const [z0, y] of [
    [-3.6, 12],
    [0.6, 15],
    [-3, 18.6],
    [1.4, 21],
    [-2.4, 24.4],
    [2.6, 11]
  ] as const)
    c.stain(body, oval(z0, y, 1.1, 1.3, 5), fur.dark, 'bok')
  for (const [x, y] of [
    [-3, 13],
    [2.6, 15.4],
    [-1, 19],
    [3.4, 21],
    [-3.4, 23.4]
  ] as const)
    c.stain(body, oval(x, y, 1.2, 1.3, 5), fur.dark, 'tyl')
  const hold = arms(c, pivot, {at: [7.4, 25.4, 0], r: 2.6, length: 13.4, fur: fur.main, hand: fur.light, paw: [2.8, 2.8, 3], dress})
  legs(c, pivot, {at: [4.2, 11, 0], r: 3.2, fur: fur.main, foot: fur.light, size: [3.3, 3.2, 4.8], toes: {color: fur.light, n: 3}, dress})
  const head = skull(
    c,
    [
      {y: 27.6, x: 6, f: 6.4, b: 6},
      {y: 31, x: 10.4, f: 9.2, b: 8.4},
      {y: 35.6, x: 12.4, f: 9.8, b: 9.6},
      {y: 40.4, x: 11.6, f: 9.2, b: 9.4},
      {y: 44.6, x: 8.6, f: 7, b: 7.4},
      {y: 47.2, x: 4.4, f: 3.8, b: 4.2}
    ],
    fur.main,
    {tip: 48, base: 26.8}
  )
  c.stain(
    head,
    [
      [-8.6, 26],
      [8.6, 26],
      [8.6, 32.6],
      [3.4, 35.4],
      [-3.4, 35.4],
      [-8.6, 32.6]
    ],
    fur.light
  )
  c.stain(
    head,
    [
      [2.4, 39.6],
      [9.4, 40.4],
      [8.6, 43],
      [3, 42]
    ],
    fur.light,
    'przod',
    true
  )
  c.stain(
    head,
    [
      [-0.7, 41.6],
      [0.7, 41.6],
      [0.9, 48],
      [-0.9, 48]
    ],
    fur.dark
  )
  c.stain(
    head,
    [
      [2.2, 43],
      [3.4, 43],
      [3.6, 47.4],
      [2.2, 47.4]
    ],
    fur.dark,
    'przod',
    true
  )
  const pads = c.part(() => {
    c.pair(() => c.bone(B.HEAD).ball([2.8, 33.2, 9.2], [3.9, 3, 3.9], fur.light, {sides: 7, rings: 4}))
    c.ball([0, 30.6, 8.4], [3, 1.9, 2.8], fur.light, {sides: 7, rings: 3})
  })
  // Bokobrody: jasny klin i ciemna krawędź
  c.pair(() => {
    c.bone(B.HEAD)
    c.limb(
      [
        {p: [10.4, 35, 0.4], r: [2, 3]},
        {p: [13.6, 30.6, 0], r: [1.5, 2.6]}
      ],
      fur.light,
      {sides: 5, up: [0, 0, 1], tip: [13.2, 23.6, -0.4]}
    )
    c.limb(
      [
        {p: [11.6, 36, -2.2], r: [1.4, 1.8]},
        {p: [15.4, 31, -2.6], r: [1, 1.5]}
      ],
      fur.dark,
      {sides: 5, up: [0, 0, 1], tip: [15.6, 25, -3]}
    )
    for (const [y, t] of [
      [33.8, 1],
      [32.2, -1.4]
    ] as const)
      c.spike([5.8, y, 10.2], [13.4, y + t, 12.2], 0.2, '#fff6e8', 3)
  })
  nose(c, [0, 35.8, 12], [1.9, 1.3, 1.2], fur.skin)
  const z = eyes(c, pivot, head, {
    x: 5.8,
    y: 38.2,
    r: [2.8, 2.9],
    white: '#d9e36a',
    pupil: '#1d1a24',
    slit: 'pion',
    look: 1,
    lid: fur.dark,
    brow: fur.dark,
    browAt: 0.7
  })
  mouth(c, pivot, [...head, ...pads], {y: 31.4, w: 3, curve: 1.3, open: [2.4, 1.9]})
  ear(c, pivot, {
    at: [7.8, 43.2, -1],
    outline: [
      [-3.8, -1],
      [4, -1.4],
      [3.8, 5],
      [2, 10],
      [-1.4, 7]
    ],
    inner: [
      [-2.4, 0],
      [2.6, -0.2],
      [2.4, 4.6],
      [1.5, 7.8],
      [-0.6, 5.6]
    ],
    color: fur.main,
    light: fur.light,
    thick: 2,
    lean: -0.25,
    dress
  })
  if (dress.ears !== 3) {
    c.pair(() => {
      const brush = c.part(() =>
        c.bone(B.EAR_L).limb(
          [
            {p: [9.4, 51, -1], r: 1.3},
            {p: [9.9, 54.4, -1.2], r: 1.15}
          ],
          fur.dark,
          {sides: 5, tip: [10.8, 60, -2]}
        )
      )
      const out = -0.25 - (dress.ears === 2 ? 0.75 : dress.ears === 1 ? 0.26 : 0)
      c.move(brush, earShift(dress), [-0.1, 0.25, out], 1, [7.8, 43.2, -1])
    })
  }
  tail(
    c,
    pivot,
    [
      {p: [0, 11.6, -6], r: 2},
      {p: [0, 12.6, -9.4], r: 2.5},
      {p: [0, 15.4, -11.6], r: 2.6},
      {p: [0, 18, -12], r: 2.2}
    ],
    [fur.main, fur.main, fur.dark],
    {sides: 6}
  )
  mirrorPivots(pivot)
  return {
    c,
    pivot,
    torso,
    wear: {low: 9.8, waist: 16, high: 27.6},
    shoulder: [7.4, 25.4, 0],
    arm: {length: 13.4, r: 2.6},
    leg: {at: [4.2, 11, 0], r: 3.2},
    hold,
    crown: {at: [0, 44, -0.4], r: 8.8, tilt: -0.1},
    eye: {x: 5.8, y: 38.2, z, r: 3.1, side: 12, back: -1},
    gait: {...CALM, waddle: 0.5, swing: 1.05, hop: 0.9, lean: 1.1, tail: 1.6}
  }
}

const NOSE = '#e79aa0'

export const ANIMAL_KIT: Record<AnimalId, Animal> = {
  szop: {
    make: szop,
    furs: [
      f('#9aa0ae', '#443f54', '#f3ede2', INK),
      f('#b98a5e', '#54362a', '#f8e6c8', INK),
      f('#6e7fa6', '#29345a', '#dfe8f5', INK),
      f('#d9c7b0', '#705445', '#fff8ea', INK),
      f('#c77a8f', '#57283f', '#fbe3e6', INK),
      f('#6f9c7c', '#26443a', '#e6f2dc', INK)
    ]
  },
  kret: {
    make: kret,
    furs: [
      f('#5a5472', '#37314a', '#b9adc4', '#f09a96'),
      f('#745a4d', '#44322c', '#cdb096', '#f2a48c'),
      f('#e6d8be', '#a58871', '#fff9ec', '#f3a5a0'),
      f('#44659f', '#253a66', '#b9d0ea', '#f5a59a'),
      f('#8a5db8', '#4f317b', '#d6bdee', '#ffaf9e'),
      f('#33918c', '#195450', '#bce3d3', '#f6a48f')
    ]
  },
  bobr: {
    make: bobr,
    furs: [
      f('#a66e42', '#5b3a28', '#f2d3a4', INK),
      f('#75513f', '#40302c', '#ddbb98', INK),
      f('#de9a50', '#8a4f22', '#ffe9c2', INK),
      f('#5e8fbf', '#2c4f7c', '#e2f0fa', INK),
      f('#c9566e', '#742840', '#ffdde0', INK),
      f('#93b84e', '#4d6b26', '#f1f6cf', INK)
    ]
  },
  chomik: {
    make: chomik,
    furs: [
      f('#f2a24a', '#b5672e', '#fff6e4', '#f3a39a'),
      f('#a5a3af', '#5a566a', '#fbf7f0', '#eda6a6'),
      f('#a36c48', '#5e3724', '#fbe8cf', '#e99a8c'),
      f('#6fc3a4', '#2b7562', '#f1fbe9', '#f3a39a'),
      f('#9a8bd8', '#4f3d8c', '#f4eeff', '#f3a8b8'),
      f('#ec7f9a', '#a33e62', '#fff1ec', '#ffb3a6')
    ]
  },
  lis: {
    make: lis,
    furs: [
      f('#ea742c', '#3f2630', '#fff5e6', INK),
      f('#737b90', '#2a2839', '#eef1f6', INK),
      f('#ddaf6c', '#74472f', '#fff7e3', INK),
      f('#a9c4de', '#43597f', '#ffffff', INK),
      f('#8d63c8', '#37235f', '#f6e9ff', INK),
      f('#3da596', '#164456', '#e6faec', INK)
    ]
  },
  dzik: {
    make: dzik,
    furs: [
      f('#8f6548', '#45302b', '#dcbb92', '#e6988c'),
      f('#7f8b9e', '#363b55', '#dfe4ea', '#e3a0a4'),
      f('#db8550', '#79342a', '#ffe4be', '#f3b09a'),
      f('#f0a9b4', '#99405f', '#ffece4', '#f7808f'),
      f('#9a78bc', '#46306b', '#f0e1f6', '#eaa0c4'),
      f('#52a0a6', '#1f4860', '#daf2e7', '#f0a89a')
    ]
  },
  bocian: {
    make: bocian,
    furs: [
      f('#f8f5ee', '#2b2833', '#ffffff', '#e8492e'),
      f('#5b5668', '#24212e', '#efe9de', '#d8432f'),
      f('#f7d9c6', '#a34a4f', '#fff4ea', '#e87a2e'),
      f('#bcd9ea', '#2c4a78', '#ffffff', '#f08a2e'),
      f('#f5e08a', '#6b4a20', '#fffbe0', '#e8592e'),
      f('#e3c4ee', '#5d3a86', '#ffffff', '#f2a02e')
    ]
  },
  zubr: {
    make: zubr,
    furs: [
      f('#96653f', '#553526', '#d9b88c', NOSE),
      f('#6f5c55', '#35292b', '#c9b5a2', NOSE),
      f('#d9b184', '#8c5f3c', '#fff0d6', NOSE),
      f('#8fa2b8', '#4a5a78', '#eaf0f6', NOSE),
      f('#7f9a56', '#3f5533', '#e4edc6', NOSE),
      f('#b0708a', '#5f2f4c', '#f6dbe2', NOSE)
    ]
  },
  borsuk: {
    make: borsuk,
    furs: [
      f('#8b8d98', '#3a3743', '#f8f5ec', INK),
      f('#a98d6c', '#4b382f', '#fbf0da', INK),
      f('#c8ccd4', '#5a5f70', '#ffffff', INK),
      f('#6d87ae', '#2c3c60', '#edf4fc', INK),
      f('#b56a4a', '#4f2a26', '#ffeedd', INK),
      f('#75a07c', '#2d4a3c', '#f0f8e6', INK)
    ]
  },
  jez: {
    make: jez,
    furs: [
      f('#a8825a', '#4c3730', '#f6dfbb', '#e2a37e'),
      f('#8d8a94', '#3b3844', '#f0e4d6', '#e3a08e'),
      f('#e4cfa4', '#8a6a4a', '#fff4de', '#eeb08c'),
      f('#5f8fc4', '#26406e', '#f3e6d6', '#eeaa90'),
      f('#e07a8c', '#6e2c48', '#ffe9dc', '#f0a08c'),
      f('#7fb060', '#35542c', '#f8ecd0', '#e6a77e')
    ]
  },
  zaba: {
    make: zaba,
    furs: [
      f('#6fb23f', '#3b7a2c', '#eef0b4', '#e88a7a'),
      f('#9a8a4a', '#5d5126', '#f0e4b8', '#e88a7a'),
      f('#2f9f8f', '#15605c', '#d2f2dc', '#e88a7a'),
      f('#3f8fd8', '#1d4f94', '#dff0fb', '#e88a7a'),
      f('#e8703c', '#9c3424', '#ffe6b8', '#e88a7a'),
      f('#e6b32e', '#8f6512', '#fff6cf', '#e88a7a')
    ]
  },
  rys: {
    make: rys,
    furs: [
      f('#cf9a62', '#4a3229', '#fff3dd', '#d98280'),
      f('#a7a3a4', '#3c3942', '#f8f5ef', '#d98b8b'),
      f('#e8dcc4', '#6d5a4c', '#ffffff', '#e39a94'),
      f('#c0663c', '#46241f', '#ffe8cf', '#d9776c'),
      f('#7f9fd0', '#28386a', '#eef5ff', '#e59aa6'),
      f('#b98ad0', '#4a2c68', '#fbeeff', '#ee9ab0')
    ]
  }
}
