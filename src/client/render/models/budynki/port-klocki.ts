import {hash} from '../../../../shared/random.ts'
import {Shape, shade} from '../../kit.ts'
import {letters, neon, nth, shine, T, textWidth, wall} from '../miasto/klocki.ts'
import {stick} from '../tools.ts'

// Port: wszystko na palach, przy linie i pod mewami. Front na +Z, czyli od lądu; woda zaczyna się z tyłu.
// Budynki na wodzie (`onWater`) mają deski na wysokości lądu, a tafla leży 0.22 niżej.

/** Wierzch desek: tyle nad brzegiem, żeby but nie zahaczał */
export const DESKI = 0.024
const DNO = -0.62
const PAL = '#6f5a44'
export const DECHY = ['#b98e5c', '#a97d4e', '#c49a68', '#9f7950'] as const

export const pal = (s: Shape, x: number, z: number, top = DESKI, r = 0.045, color = PAL): Shape => {
  s.cylinder(x, DNO, z, r, top - DNO, color, {sides: 6, top: shade(color, 1.35)})
  // Glony kończą się tam, gdzie sięga woda
  return s.cylinder(x, -0.3, z, r * 1.12, 0.12, '#4f6b3f', {sides: 6})
}

/** Pomost z desek ułożonych w poprzek, na legarach i palach. `along` to kierunek chodzenia. */
export function pomostZDesek(
  s: Shape,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  o: {along?: 'x' | 'z'; seed?: number; step?: number; pale?: number; board?: number; colors?: readonly string[]; y?: number} = {}
): Shape {
  const along = o.along ?? 'z'
  const y = o.y ?? DESKI
  const colors = o.colors ?? DECHY
  const [u0, u1, v0, v1] = along === 'z' ? [z0, z1, x0, x1] : [x0, x1, z0, z1]
  const n = Math.max(1, Math.round((u1 - u0) / (o.board ?? 0.11)))
  const w = (u1 - u0) / n
  const mid = (v0 + v1) / 2
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      const h = hash(i, o.seed ?? 1, 17)
      const long = v1 - v0 - 0.02 + ((h & 7) / 7) * 0.05
      const u = u0 + (i + 0.5) * w
      const c = nth(colors, h >> 4)
      const lift = ((h >> 8) & 3) * 0.0015
      if (along === 'z') q.box(mid, y - 0.03, u, long, 0.03 + lift, w * 0.88, c, {bottom: true})
      else q.box(u, y - 0.03, mid, w * 0.88, 0.03 + lift, long, c, {bottom: true})
    }
  })
  for (const v of [v0 + 0.1, v1 - 0.1])
    if (along === 'z') s.box(v, y - 0.09, (u0 + u1) / 2, 0.06, 0.06, u1 - u0, shade(PAL, 0.9), {bottom: true})
    else s.box((u0 + u1) / 2, y - 0.09, v, u1 - u0, 0.06, 0.06, shade(PAL, 0.9), {bottom: true})
  const m = Math.max(1, Math.round((u1 - u0) / (o.pale ?? 0.9)))
  for (let i = 0; i <= m; i++) {
    const u = u0 + 0.08 + ((u1 - u0 - 0.16) * i) / m
    for (const v of [v0 + 0.07, v1 - 0.07]) {
      const tall = i === m || (i + (v > mid ? 1 : 0)) % 2 ? y - 0.02 : y + 0.16
      if (along === 'z') pal(s, v, u, tall)
      else pal(s, u, v, tall)
    }
  }
  return s
}

/** Knaga albo polerek z obłożoną liną */
export function poler(s: Shape, x: number, z: number, y = DESKI, color = '#2f3a4a'): Shape {
  s.cylinder(x, y, z, 0.028, 0.07, color, {sides: 6}).cylinder(x, y + 0.07, z, 0.042, 0.02, shade(color, 1.5), {sides: 6})
  return s.cylinder(x, y + 0.02, z, 0.036, 0.03, '#d8c8a0', {sides: 6})
}

/** Zwinięta lina */
export const zwoj = (s: Shape, x: number, z: number, r = 0.07, y = DESKI): Shape => {
  for (let i = 0; i < 3; i++) s.cylinder(x, y + i * 0.016, z, r * (1 - i * 0.16), 0.016, i % 2 ? '#c9b88c' : '#d8c8a0', {sides: 8})
  return s
}

export function lampaMorska(s: Shape, x: number, z: number, y = DESKI, h = 0.62): Shape {
  s.box(x, y, z, 0.03, h, 0.03, '#33506b')
  stick(s, [x, y + h, z], [x + 0.09, y + h - 0.01, z], 0.01, '#33506b')
  s.lathe(
    x + 0.09,
    y + h - 0.05,
    z,
    [
      [0.045, 0],
      [0.012, 0.04]
    ],
    '#33506b',
    7
  )
  neon(s, q => q.ico(x + 0.09, y + h - 0.06, z, 0.028, '#ffe0a8'))
  return shine(s, x + 0.09, z, 1.1, '#ffd9a0', 0.8)
}

/** Mewa: jedna noga, zero skrupułów */
export function mewa(s: Shape, x: number, y: number, z: number, turn = 0): Shape {
  const one = new Shape().look({season: 'czysty'})
  one.box(0, 0.03, 0, 0.016, 0.03, 0.006, T.pomarancz)
  one.box(0, 0.05, 0, 0.085, 0.045, 0.045, T.biel, {taper: 0.8, bottom: true})
  one.box(-0.03, 0.078, 0, 0.09, 0.016, 0.05, '#9aa7b3', {taper: 0.7})
  one.box(0.045, 0.085, 0, 0.034, 0.036, 0.032, T.biel)
  one.box(0.071, 0.095, 0, 0.026, 0.012, 0.012, '#f0b32a')
  for (const m of [-1, 1]) one.box(0.052, 0.104, m * 0.0165, 0.008, 0.008, 0.002, T.czern)
  return s.add(one, x, y - 0.03, z, turn)
}

export const drabinka = (s: Shape, x: number, z: number, side: 1 | -1 = 1): Shape => {
  for (const k of [-0.05, 0.05]) stick(s, [x, DESKI + 0.12, z + k], [x, -0.45, z + k], 0.01, '#c3cad0')
  for (let i = 0; i < 5; i++) stick(s, [x, -0.38 + i * 0.09, z - 0.05], [x, -0.38 + i * 0.09, z + 0.05], 0.008, '#c3cad0')
  return stick(s, [x, DESKI + 0.12, z + 0.05], [x - side * 0.07, DESKI + 0.01, z + 0.05], 0.01, '#c3cad0')
}

/** Szyld z plecami: w porcie patrzy się na niego także od wody. Napis na +Z. */
export function szyld(
  s: Shape,
  x: number,
  z: number,
  text: string,
  a: number,
  y: number,
  h: number,
  board: string,
  color: string,
  o: {wide?: number; pad?: number; neon?: number; deep?: number} = {}
): Shape {
  const [pad, deep] = [o.pad ?? h * 0.35, o.deep ?? 0.03]
  s.box(x + a, y - h / 2 - pad, z + deep / 2, o.wide ?? textWidth(text) * h + h * 0.9, h + pad * 2, deep, board, {bottom: true})
  return neon(s, q => letters(q, wall(x, z, 0), text, a, y, h, color, {out: deep + 0.006}), o.neon ?? 0.55)
}
