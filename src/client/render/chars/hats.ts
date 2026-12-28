import type {HatId} from '../../../shared/characters.ts'
import {shade} from '../kit.ts'
import {type Dress, oval, type Rig} from './anatomy.ts'
import {B} from './bones.ts'
import {add3, type Clay, type P2, type P3, type Ring, ringAt} from './clay.ts'

/** Co robi ruchoma część czapki */
export type HatMove = 'smiglo' | 'semafor' | 'majta' | 'rondo' | 'kogut' | 'piskle'

export interface Hat {
  /** Co czapka robi z uszami, patrz `Dress` */
  ears: Dress['ears']
  move?: HatMove
  /** Rysunek dla głowy o promieniu 9 z podstawą w y = 0; `wide` to połowa szerokości głowy poniżej czapki, dla klap i pasków */
  make: (c: Clay, pin: Pin, wide: number) => void
}
/** Zaczepia ruchomą część czapki w danym punkcie */
type Pin = (bone: typeof B.SPIN | typeof B.SPIN2, at: P3) => void

const NAVY = '#1d3766'
const RED = '#d23a30'
const GOLD = '#f0b52e'
const CREAM = '#f7f1e2'
const BLACK = '#2a2632'

const round = (y: number, r: number, squash = 0.92, z = 0): Ring => ({y, x: r, f: r * squash, b: r * squash, z, pow: 2})
/** Pierścień z grubą ścianką: rondo kapelusza, wianek, opaska */
export function band(
  c: Clay,
  y: number,
  h: number,
  r: number,
  wide: number,
  color: string | readonly string[],
  sides = 12,
  squash = 0.92
): void {
  c.stack(
    [round(y, r - 0.4, squash), round(y, r + wide, squash), round(y + h, r + wide, squash), round(y + h, r - 0.4, squash)],
    sides,
    color
  )
}

/** Daszek: łuk z przodu, lekko opadający */
export function visor(
  c: Clay,
  y: number,
  r: number,
  out: number,
  color: string,
  o: {drop?: number; wide?: number; dir?: 1 | -1; thick?: number} = {}
): void {
  const {drop = 1.6, wide = 1.05, dir = 1, thick = 0.7} = o
  const n = 6
  const at = (i: number, k: number, up: number): P3 => {
    const a = ((i / n) * 2 - 1) * wide
    const rr = r + out * k * Math.cos(a * 0.8)
    return [Math.sin(a) * (r + out * k * 0.25), y - drop * k * k + up, dir * Math.cos(a) * rr * 0.96]
  }
  c.as({gloss: 0.6}, () => {
    for (let i = 0; i < n; i++) {
      const q = (a: P3, b: P3, d: P3, e: P3): void => void (dir > 0 ? c.quad(a, b, d, e, color) : c.quad(b, a, e, d, color))
      for (const [k0, k1] of [
        [0, 0.55],
        [0.55, 1]
      ] as const) {
        q(at(i, k1, thick), at(i + 1, k1, thick), at(i + 1, k0, thick), at(i, k0, thick))
        q(at(i, k0, 0), at(i + 1, k0, 0), at(i + 1, k1, 0), at(i, k1, 0))
      }
      q(at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1, thick), at(i, 1, thick))
    }
  })
}

const star = (r: number, k = 0.45, n = 5): P2[] =>
  Array.from({length: n * 2}, (_, i): P2 => {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2
    const q = i % 2 ? r * k : r
    return [Math.cos(a) * q, Math.sin(a) * q]
  })

const HATS_3D: Record<Exclude<HatId, 'brak'>, Hat> = {
  konduktor: {
    ears: 1,
    make: c => {
      c.stack([round(-0.6, 9.9), round(2.8, 10.2)], 12, RED, {tip: 2.8})
      band(c, -0.7, 0.8, 9.9, 0.35, GOLD)
      // Talerz unosi się z przodu, jak u kogoś, kto lubi mieć rację
      const plate = c.part(() =>
        c.stack(
          [round(2.6, 10), round(5.6, 12.8), round(7.2, 12.4), round(8.2, 8.4)],
          12,
          [NAVY, shade(NAVY, 1.18), NAVY, shade(NAVY, 1.1)],
          {tip: 8.6}
        )
      )
      c.warp(plate, p => [p[0], p[1] + (p[1] > 3 ? p[2] * 0.14 : 0), p[2]])
      visor(c, 0.4, 9.4, 5, '#1c1a24')
      c.as({gloss: 0.7}, () => {
        c.disc([0, 4.4, 11.4], [0, -0.25, 1], 1.7, 0.5, GOLD, {sides: 8})
        for (const s of [1, -1])
          c.plate(
            s > 0
              ? [
                  [1.4, -0.5],
                  [4.8, 0.4],
                  [4, 1.3],
                  [1.4, 0.8]
                ]
              : [
                  [-1.4, 0.8],
                  [-4, 1.3],
                  [-4.8, 0.4],
                  [-1.4, -0.5]
                ],
            [0, 4.4, 11.3],
            [1, 0, 0],
            [0, 1, 0.2],
            0.5,
            GOLD
          )
      })
    }
  },
  beret: {
    ears: 1,
    make: c => {
      band(c, -0.6, 1.6, 9.2, 0.4, shade(RED, 0.75))
      const puff = c.part(() =>
        c.stack([round(0.6, 9.2), round(2.4, 12.6), round(4.6, 12.8), round(6.6, 8.6)], 11, [RED, shade(RED, 1.1), shade(RED, 0.95), RED], {
          tip: 7.2
        })
      )
      c.warp(puff, p => [p[0] - Math.max(0, p[1]) * 0.42, p[1] + p[0] * 0.16, p[2]])
      c.limb(
        [
          {p: [-3, 6.4, 0], r: 0.8},
          {p: [-2.6, 9, 0.2], r: 0.6}
        ],
        shade(RED, 0.7),
        {sides: 5, tip: [-2, 10, 0.4]}
      )
    }
  },
  kask: {
    ears: 2,
    make: c => {
      c.as({gloss: 0.5}, () => {
        c.stack(
          [round(-1, 11.6), round(0.2, 11.6), round(0.6, 10.4), round(3.6, 9.9), round(6.6, 7.6), round(8.6, 3.8)],
          12,
          ['#d99e10', '#f6c915', '#f6c915', '#ffd63d', '#f6c915', '#ffd63d'],
          {tip: 9.2, base: 0}
        )
        visor(c, -0.6, 10.6, 3, '#f6c915', {drop: 0.8, wide: 0.9})
        for (const x of [-2.4, 0, 2.4]) {
          c.limb(
            [
              {p: [x, 3.4, 9.2], r: [0.7, 0.6]},
              {p: [x, 7.6, 6], r: [0.7, 0.6]},
              {p: [x, 9.2 - Math.abs(x) * 0.12, 0], r: [0.7, 0.6]},
              {p: [x, 7.6, -6], r: [0.7, 0.6]},
              {p: [x, 3.4, -9.2], r: [0.7, 0.6]}
            ],
            x ? '#e8b80f' : '#fff0a8',
            {sides: 4, up: [1, 0, 0]}
          )
        }
      })
      // Czołówka
      c.slab([0, 3.4, 10.4], [4.2, 3, 1.6], '#39404d', {r: 0.5})
      c.as({neon: 0.75}, () => c.disc([0, 3.4, 11.3], [0, 0, 1], 1.2, 0.35, '#fff3c4', {sides: 8}))
    }
  },
  uszanka: {
    ears: 3,
    make: (c, _pin, wide) => {
      const fur = '#b98a5c'
      const cloth = '#5a6b52'
      c.stack([round(1.4, 10.4), round(5.8, 10.2), round(8.6, 7)], 11, [cloth, shade(cloth, 1.12)], {tip: 9.4, base: 1})
      // Futro jest z krzywych kostek, żeby się puszyło
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        c.ball([Math.sin(a) * 10.2, 1.4 + (i % 2) * 0.5, Math.cos(a) * 9.4], [3.6, 2.8, 2.6], shade(fur, i % 2 ? 1.08 : 0.94), {
          sides: 6,
          rings: 3,
          pow: 2.6
        })
      }
      c.slab([0, 4.6, 9.8], [11, 6, 2.6], fur, {r: 1.2, taper: 0.92})
      c.slab([0, 4.8, 11.2], [9, 4.2, 0.8], shade(fur, 1.15), {r: 0.3})
      c.as({gloss: 0.7}, () => c.plate(star(1.6, 0.5, 6), [0, 4.8, 11.9], [1, 0, 0], [0, 1, 0], 0.4, GOLD))
      // Klapy wiszą z rogów i majtają przy każdym kroku
      c.pair(() => {
        c.bone(B.EAR_L)
        const x = Math.max(wide + 0.8, 11)
        c.slab([x, -4.4, -0.6], [3.2, 11, 7.8], fur, {r: 1.4, taper: 1.1, turn: [0, 0, 0.06]})
        c.slab([x + 1.5, -4.6, -0.6], [0.7, 8.6, 5.6], shade(fur, 1.2), {r: 0.3, turn: [0, 0, 0.06]})
        c.limb(
          [
            {p: [x + 0.4, -9.4, 0], r: 0.35},
            {p: [x + 0.8, -14, 0.4], r: 0.3}
          ],
          cloth,
          {sides: 4}
        )
      })
      c.bone(B.HAT)
    }
  },
  czako: {
    ears: 1,
    move: 'majta',
    make: (c, pin) => {
      c.stack([round(-0.8, 9.8), round(8.6, 9.6), round(9.6, 10.4), round(10.4, 10.4)], 12, [BLACK, '#3a3544', BLACK, BLACK], {tip: 10.4})
      band(c, -0.9, 1.3, 9.8, 0.4, '#17141d')
      band(c, 7.2, 0.8, 9.6, 0.35, GOLD)
      visor(c, 0, 9.4, 3, '#17141d', {drop: 1})
      c.as({gloss: 0.7}, () => {
        c.disc([0, 4.6, 9.2], [0, 0, 1], 2.8, 0.5, GOLD, {sides: 8})
        // Skrzyżowane młotki
        for (const s of [1, -1]) {
          c.limb(
            [
              {p: [-1.5 * s, 3.2, 10], r: 0.32},
              {p: [1.3 * s, 6, 10], r: 0.32}
            ],
            '#7a4f14',
            {sides: 4}
          )
          c.slab([1.3 * s, 6, 10], [1.7, 0.9, 0.6], '#7a4f14', {r: 0.15, turn: [0, 0, -0.78 * s]})
        }
      })
      pin(B.SPIN, [0, 10, 5.4])
      c.bone(B.SPIN)
      c.stack(
        [
          {y: 9.8, x: 1.4, f: 1.4, b: 1.4, z: 5.4},
          {y: 12, x: 2.4, f: 2.2, b: 2.2, z: 5.4},
          {y: 16, x: 2.9, f: 2.6, b: 2.6, z: 5},
          {y: 19, x: 2, f: 1.8, b: 1.8, z: 4}
        ],
        7,
        [RED, RED, CREAM, CREAM],
        {tip: 21}
      )
      c.bone(B.HAT)
    }
  },
  goralski: {
    ears: 1,
    move: 'majta',
    make: (c, pin) => {
      const felt = '#2c2833'
      const brim = c.part(() =>
        c.stack([round(-0.4, 8.8), round(-0.6, 14.4), round(0.3, 14.6), round(0.8, 9.6)], 12, [felt, '#4a4454', felt])
      )
      c.warp(brim, p => [p[0], p[1] + Math.abs(p[0]) * 0.13 - Math.max(0, p[2]) * 0.03, p[2]])
      c.stack([round(0.2, 9.6), round(4.4, 9.4), round(6.4, 7.6)], 12, ['#38323f', felt], {tip: 6.6})
      band(c, 0.8, 1.8, 9.5, 0.4, RED)
      // Muszelki na wstążce
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) / 12) * Math.PI * 2
        c.ball([Math.sin(a) * 10.1, 1.7, Math.cos(a) * 9.3], [0.75, 0.6, 0.6], CREAM, {sides: 5, rings: 3})
      }
      pin(B.SPIN, [8.8, 2, 2])
      c.bone(B.SPIN)
      c.plate(
        [
          [-0.6, 0],
          [0.6, 0],
          [1.9, 6],
          [1.6, 12],
          [0, 16],
          [-1.4, 11],
          [-1.6, 5]
        ],
        [9.6, 2, 1.6],
        [0, 0.05, 1],
        [0.1, 1, -0.42],
        0.4,
        CREAM
      )
      c.plate(
        [
          [-1.4, 11],
          [1.6, 12],
          [0, 16.2]
        ],
        [9.6, 2, 1.6],
        [0, 0.05, 1],
        [0.1, 1, -0.42],
        0.7,
        '#5b4634'
      )
      c.ball([9.6, 2, 1.8], [1, 1, 1.3], GOLD, {sides: 6, rings: 3})
      c.bone(B.HAT)
    }
  },
  wianek: {
    ears: 1,
    move: 'majta',
    make: (c, pin) => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        const p: P3 = [Math.sin(a) * 9.4, 1.1, Math.cos(a) * 8.8]
        c.limb(
          [
            {p, r: [1.5, 0.5]},
            {p: [Math.sin(a + 0.24) * 11.4, 1.6 + (i % 3) * 0.7, Math.cos(a + 0.24) * 10.8], r: [0.9, 0.3]}
          ],
          i % 2 ? '#4f8f3c' : '#6fae48',
          {sides: 4}
        )
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        const n: P3 = [Math.sin(a), 0.5, Math.cos(a)]
        const p: P3 = [Math.sin(a) * 10.4, 2.4, Math.cos(a) * 9.8]
        const color = i % 3 === 2 ? '#d8463a' : '#3f6fe0'
        c.plate(star(2.7, 0.5, 6), p, [Math.cos(a), 0, -Math.sin(a)], [-Math.sin(a) * 0.45, 0.9, -Math.cos(a) * 0.45], 0.6, color)
        c.disc(add3(p, n, 0.4), n, 0.95, 0.4, i % 3 === 2 ? '#2b2130' : '#24408f', {sides: 6})
      }
      // Wstążki z tyłu
      pin(B.SPIN, [0, 1, -9.4])
      c.bone(B.SPIN)
      for (const [x, color, l] of [
        [-2, RED, 12],
        [0.2, CREAM, 14],
        [2.2, '#3f6fe0', 11]
      ] as const)
        c.plate(
          [
            [-0.8, 0],
            [-0.7, -l],
            [0, -l + 1],
            [0.8, -l],
            [0.8, 0]
          ],
          [x, 1, -9.8],
          [1, 0, 0],
          [x * 0.03, 1, 0.12],
          0.3,
          color
        )
      c.bone(B.HAT)
    }
  },
  cylinder: {
    ears: 1,
    make: c => {
      c.as({gloss: 0.45}, () => {
        const brim = c.part(() => c.stack([round(-0.7, 8.6), round(-0.7, 13), round(0.2, 13.2), round(0.4, 9)], 14, '#25212e'))
        c.warp(brim, p => [p[0], p[1] + p[0] * p[0] * 0.012, p[2]])
        c.stack([round(0, 9.2), round(8, 8.8), round(15, 10), round(15.6, 9.4)], 14, ['#25212e', '#2f2a3a', '#25212e'], {tip: 15.4})
      })
      band(c, 0.2, 3, 9.1, 0.35, '#a92f3c', 14)
      c.slab([9, 1.8, 3], [1, 2.2, 2.2], '#c94652', {r: 0.3})
    }
  },
  korona: {
    ears: 1,
    make: c => {
      const tin = '#c7ced8'
      c.as({gloss: 0.75}, () => {
        const n = 7
        const p = (i: number, y: number, r: number): P3 => {
          const a = (i / (n * 2)) * Math.PI * 2
          return [Math.sin(a) * r, y, Math.cos(a) * r * 0.94]
        }
        for (let i = 0; i < n * 2; i++) {
          const [h0, h1] = [i % 2 ? 5.4 : 10, i % 2 ? 10 : 5.4]
          c.quad(p(i, -0.6, 9.8), p(i + 1, -0.6, 9.8), p(i + 1, h1, 10.9), p(i, h0, 10.9), tin)
          c.quad(p(i + 1, -0.6, 9.2), p(i, -0.6, 9.2), p(i, h0, 10.5), p(i + 1, h1, 10.5), shade(tin, 0.8))
          c.quad(p(i, h0, 10.9), p(i + 1, h1, 10.9), p(i + 1, h1, 10.5), p(i, h0, 10.5), '#e9edf2')
          if (i % 2 === 0) c.ball(p(i, 10.8, 10.8), [1.1, 1.1, 1.1], '#7fc241', {sides: 6, rings: 3})
        }
      })
      band(c, 0.6, 3.4, 9.8, 0.5, '#3f8f3c', 14, 0.94)
      band(c, 0.2, 0.6, 9.8, 0.65, CREAM, 14, 0.94)
      band(c, 3.8, 0.6, 9.9, 0.65, CREAM, 14, 0.94)
      for (const x of [-2.4, 0, 2.4]) c.ball([x, 2.4, 10 - Math.abs(x) * 0.12], [1.05, 1.05, 0.7], '#a9dd5c', {sides: 6, rings: 3})
    }
  },
  garnek: {
    ears: 2,
    make: c => {
      const enamel = '#2f6fb5'
      c.as({gloss: 0.7}, () => {
        // Garnek stoi do góry dnem: rant na dole, dno u góry
        band(c, -1.6, 1.2, 10.6, 0.7, '#1f2f4c', 14)
        c.stack([round(-1, 10.8), round(8, 10.4), round(9.4, 9.2)], 14, [enamel, shade(enamel, 1.12)], {tip: 9.4})
        for (const s of [1, -1])
          c.limb(
            [
              {p: [10.4 * s, 4.6, -2], r: 0.8},
              {p: [13.6 * s, 4.4, -1.8], r: 0.8},
              {p: [13.6 * s, 4.4, 1.8], r: 0.8},
              {p: [10.4 * s, 4.6, 2], r: 0.8}
            ],
            '#1f2f4c',
            {sides: 5}
          )
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.2
          const n: P3 = [Math.sin(a), 0, Math.cos(a)]
          c.disc([n[0] * 10.6, 2.4 + (i % 2) * 3, n[2] * 9.8], n, 1.1, 0.25, CREAM, {sides: 6})
        }
      })
    }
  },
  pacholek: {
    ears: 1,
    make: c => {
      c.slab([0, -0.2, 0], [21, 1.8, 19.4], '#2b2833', {r: 1.6})
      c.stack(
        [round(0.6, 8.8, 1), round(4.6, 7, 1), round(8.4, 5.4, 1), round(11.6, 4, 1), round(14.8, 2.7, 1), round(18, 1.7, 1)],
        12,
        ['#f0632a', CREAM, '#f0632a', CREAM, '#f0632a'],
        {tip: 18.2}
      )
    }
  },
  kucharz: {
    ears: 2,
    make: c => {
      c.stack([round(-0.8, 9.6), round(5, 9.4)], 12, '#e9e6de', {tip: 5})
      // Bułka z fałdami: na przemian grubszy i cieńszy bok
      const puff = c.part(() =>
        c.stack(
          [round(4.6, 9.2), round(7.6, 13.2), round(12, 13.8), round(15.6, 10.6), round(17, 6)],
          14,
          ['#f4f1ea', '#ffffff', '#f7f4ee', '#ffffff'],
          {tip: 17.2}
        )
      )
      c.warp(puff, p => {
        const a = Math.atan2(p[0], p[2])
        const k = 1 + (Math.round((a / (Math.PI * 2)) * 14 + 0.5) % 2 ? 0.07 : -0.07)
        return [p[0] * k + (p[1] - 5) * 0.14, p[1], p[2] * k]
      })
    }
  },
  kaszkiet: {
    ears: 1,
    make: c => {
      const tweed = '#8a7a5c'
      band(c, -0.6, 1.6, 9.3, 0.3, shade(tweed, 0.8))
      const cap = c.part(() =>
        c.stack(
          [round(0.6, 9.4), round(2.6, 11.6), round(4.6, 11), round(6, 7)],
          10,
          [tweed, shade(tweed, 1.12), shade(tweed, 0.95), tweed],
          {tip: 6.4}
        )
      )
      c.warp(cap, p => [p[0], p[1] - Math.max(0, p[2]) * 0.16 + Math.max(0, -p[2]) * 0.06, p[2] + (p[1] > 1.5 ? 1.4 : 0)])
      visor(c, 0.2, 9.2, 4.6, shade(tweed, 0.86), {drop: 1.2, wide: 0.95})
      c.ball([0, 6.2, 1.2], [1, 0.6, 1], shade(tweed, 0.7), {sides: 6, rings: 3})
    }
  },
  smiglo: {
    ears: 1,
    move: 'smiglo',
    make: (c, pin) => {
      const colors = [RED, '#f6c915', '#2f78b7', '#2f9f5f']
      const n = 12
      const rings = [round(-0.6, 9.8), round(3, 9.4), round(6, 7), round(8, 3)]
      const loop = rings.map(r =>
        Array.from({length: n}, (_, i): P3 => [Math.sin((i / n) * Math.PI * 2) * r.x, r.y, Math.cos((i / n) * Math.PI * 2) * r.f])
      )
      for (let k = 0; k < 3; k++)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          c.quad(loop[k]![i]!, loop[k]![j]!, loop[k + 1]![j]!, loop[k + 1]![i]!, colors[Math.floor(i / 3)]!)
        }
      for (let i = 0; i < n; i++) c.tri(loop[3]![i]!, loop[3]![(i + 1) % n]!, [0, 8.6, 0], colors[Math.floor(i / 3)]!)
      visor(c, -0.2, 9.4, 4, RED, {drop: 1})
      c.limb(
        [
          {p: [0, 8, 0], r: 0.6},
          {p: [0, 11.4, 0], r: 0.5}
        ],
        '#39404d',
        {sides: 5}
      )
      pin(B.SPIN, [0, 11.6, 0])
      c.bone(B.SPIN)
      for (const s of [1, -1])
        c.limb(
          [
            {p: [0.6 * s, 11.6, 0], r: [0.8, 0.35]},
            {p: [4.6 * s, 11.9, 0.3 * s], r: [1.7, 0.35]},
            {p: [8.4 * s, 11.7, 0], r: [1.4, 0.3]}
          ],
          s > 0 ? '#f6c915' : RED,
          {sides: 5, up: [0, 1, 0.35 * s]}
        )
      c.ball([0, 11.8, 0], [1.1, 1.1, 1.1], CREAM, {sides: 6, rings: 3})
      c.bone(B.HAT)
    }
  },
  bejsbolowka: {
    ears: 1,
    make: c => {
      const blue = '#c8353f'
      c.stack([round(-0.6, 9.8), round(3.2, 9.6), round(6.4, 7.2), round(8, 3.4)], 12, [blue, shade(blue, 1.08), blue, blue], {tip: 8.6})
      visor(c, -0.2, 9.4, 6, shade(blue, 0.78), {dir: -1, drop: 0.8, wide: 0.95})
      // Z przodu jest wycięcie z paskiem
      const hole = oval(0, 1.6, 3, 2.4)
      c.plate(hole, [0, 0, 9.05], [1, 0, 0], [0, 1, -0.22], 0.5, shade(blue, 0.5))
      c.slab([0, 0.1, 9.4], [6.6, 1.1, 0.5], CREAM, {r: 0.2})
      c.ball([0, 8.4, 0], [1, 0.6, 1], CREAM, {sides: 6, rings: 3})
    }
  },
  mikolaj: {
    ears: 1,
    move: 'majta',
    make: (c, pin) => {
      c.stack([round(0.4, 9.7), round(4, 9), round(7.6, 6.8)], 11, [RED, shade(RED, 1.08)], {tip: 7.8})
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        c.ball([Math.sin(a) * 9.8, 0.6, Math.cos(a) * 9.1], [3.7, 2.1, 2.3], i % 2 ? '#ffffff' : '#ece8e0', {sides: 6, rings: 3, pow: 2.5})
      }
      pin(B.SPIN, [0, 7, 0])
      c.bone(p => (p[1] < 9 ? [B.HAT, B.SPIN, Math.max(0, (p[1] - 6) / 3)] : [B.SPIN, B.SPIN, 0]))
      c.limb(
        [
          {p: [0, 6.6, 0], r: 7},
          {p: [-1.4, 10.4, -0.6], r: 5.2},
          {p: [-5.4, 13.6, -1.6], r: 3.6},
          {p: [-10.4, 13, -2.4], r: 2}
        ],
        [RED, shade(RED, 1.08), RED],
        {sides: 9, up: [0, 0, 1]}
      )
      c.bone(B.SPIN).ball([-12.6, 11.8, -2.8], [2.7, 2.7, 2.7], '#ffffff', {sides: 7, rings: 4})
      c.bone(B.HAT)
    }
  },
  pierog: {
    ears: 1,
    make: c => {
      const dough = '#f3deb0'
      // Pół koła ciasta z brzuszkiem, na wierzchu falbanka z zagniecionego brzegu
      const body = c.part(() => c.ball([0, 0, 0], [15, 10.5, 6.8], dough, {sides: 14, rings: 8, pow: 2.2}))
      c.warp(body, p => [p[0], p[1] < 0 ? p[1] * 0.16 : p[1], p[2] * (1 - (0.42 * Math.max(0, p[1])) / 10.5)])
      for (let i = 0; i <= 10; i++) {
        const a = -1.5 + (i / 10) * 3
        const p: P3 = [Math.sin(a) * 14.6, 0.6 + Math.cos(a) * 10, 0]
        c.ball(p, [2.3, 2.1, 1.6 + (i % 2) * 0.5], i % 2 ? '#ffeec6' : shade(dough, 0.94), {sides: 6, rings: 3, pow: 2.4})
      }
      // Skwarki i cebulka
      for (const [x, y, z] of [
        [-5, 5.4, 5.2],
        [2, 7.2, 4.2],
        [6.4, 3.6, 5.8],
        [-1.4, 3, 6.6]
      ] as const)
        c.slab([x, y, z], [1.7, 1.2, 1.4], x % 2 ? '#a8602c' : '#8a4a22', {r: 0.3, turn: [0.5, x, 0.4]})
    }
  },
  semafor: {
    ears: 1,
    move: 'semafor',
    make: (c, pin) => {
      c.stack([round(-0.4, 9.4), round(1.4, 8.8)], 10, '#5d6674', {tip: 1.8})
      c.slab([0, 2.6, 0], [6.4, 2.4, 6.4], '#8d97a5', {r: 0.6})
      c.limb(
        [
          {p: [0, 3, 0], r: 1.1},
          {p: [0, 25, 0], r: 0.8}
        ],
        '#39404d',
        {sides: 6, up: [0, 0, 1]}
      )
      for (const s of [1, -1])
        c.limb(
          [
            {p: [s * 0.1 + 1.9, 3, -1.6 * s - 0.2], r: 0.25},
            {p: [1.6, 24, -0.9 * s - 0.2], r: 0.25}
          ],
          '#5d6674',
          {sides: 4}
        )
      for (let y = 6; y < 23; y += 3)
        c.limb(
          [
            {p: [1.8, y, -1.6], r: 0.25},
            {p: [1.8, y, 1.2], r: 0.25}
          ],
          '#5d6674',
          {sides: 4}
        )
      c.spike([0, 25, 0], [0, 28.4, 0], 1.3, RED, 5)
      // Dwa światła; zasłonka na osobnej kości zawsze zakrywa jedno z nich
      c.slab([0, 13.4, 1], [4.4, 7.4, 2.2], '#1f1c28', {r: 0.7})
      c.as({neon: 1}, () => {
        c.disc([0, 15.2, 2.2], [0, 0, 1], 1.3, 0.35, '#ff3b30', {sides: 8})
        c.disc([0, 11.6, 2.2], [0, 0, 1], 1.3, 0.35, '#35d073', {sides: 8})
      })
      pin(B.SPIN2, [0, 11.6, 2.4])
      c.bone(B.SPIN2).disc([0, 11.6, 2.5], [0, 0, 1], 1.5, 0.45, '#2c2836', {sides: 8})
      pin(B.SPIN, [0, 22, 1.2])
      c.bone(B.SPIN)
      for (const [x0, x1, color] of [
        [-0.8, 3, RED],
        [3, 7, CREAM],
        [7, 11, RED]
      ] as const)
        c.slab([-(x0 + x1) / 2, 22, 1.5], [x1 - x0, 2.6, 0.7], color, {r: 0.1})
      c.disc([-12, 22, 1.5], [0, 0, 1], 2.2, 0.5, RED, {sides: 9})
      c.disc([-12, 22, 1.95], [0, 0, 1], 1.2, 0.3, CREAM, {sides: 9})
      c.disc([-12, 22, 1.05], [0, 0, -1], 2.2, 0.4, CREAM, {sides: 9})
      c.disc([0, 22, 2.1], [0, 0, 1], 0.9, 0.4, '#8d97a5', {sides: 6})
      c.bone(B.HAT)
    }
  },
  slomkowy: {
    ears: 1,
    make: c => {
      const straw = '#e8c566'
      const brim = c.part(() =>
        c.stack([round(-0.4, 8.6), round(-0.8, 12), round(-1, 16), round(-0.3, 16.2), round(0.6, 9.4)], 14, [
          shade(straw, 0.8),
          shade(straw, 0.86),
          shade(straw, 1.05),
          straw
        ])
      )
      c.warp(brim, p => [p[0], p[1] + Math.sin(Math.atan2(p[0], p[2]) * 3) * Math.max(0, Math.hypot(p[0], p[2]) - 10) * 0.16, p[2]])
      c.stack([round(0, 9.4), round(4.6, 9), round(7, 6.6)], 12, [straw, shade(straw, 1.08)], {tip: 7.4})
      band(c, 0.6, 1.7, 9.2, 0.35, '#c8353f')
      // Słoma wyłazi tu i tam
      for (const [x, y, z] of [
        [13, 0, 9],
        [-15, 0.4, 3],
        [4, 7, -3],
        [-3, 0, -15.6]
      ] as const)
        c.spike([x, y, z], [x * 1.18, y + 1.6, z * 1.18], 0.35, shade(straw, 1.15), 3)
      c.plate(star(2, 0.5, 6), [6.4, 1.6, 7.4], [0.75, 0, -0.65], [0, 1, 0], 0.5, CREAM)
      c.disc([6.6, 1.6, 7.7], [0.65, 0, 0.75], 0.8, 0.4, GOLD, {sides: 6})
    }
  },
  gniazdo: {
    ears: 1,
    move: 'piskle',
    make: (c, pin) => {
      const twigs = ['#7a5636', '#94704a', '#5f422c', '#a9865a']
      c.stack(
        [round(-0.6, 8.8, 1), round(1.4, 12, 1), round(4.6, 13, 1), round(4.8, 10, 1), round(2.6, 7, 1)],
        11,
        [twigs[0]!, twigs[1]!, twigs[3]!, twigs[2]!, '#c9a874'],
        {tip: 2}
      )
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4
        const y = 0.4 + (i % 5) * 1
        const r = 11.4 + (i % 3) * 0.7
        c.limb(
          [
            {p: [Math.sin(a) * r, y, Math.cos(a) * r], r: 0.38},
            {p: [Math.sin(a + 0.75) * (r + 0.6), y + 1.8 - (i % 4), Math.cos(a + 0.75) * (r + 0.6)], r: 0.2}
          ],
          twigs[i % 4]!,
          {sides: 3}
        )
      }
      for (const [x, z] of [
        [-4.4, 3.4],
        [-3.4, -3.6]
      ] as const)
        c.ball([x, 4.6, z], [2.3, 3, 2.3], '#f3ead6', {sides: 7, rings: 4})
      pin(B.SPIN, [3, 3, 0])
      c.bone(B.SPIN)
      c.ball([3, 6.4, 0.4], [3.4, 3.8, 3.2], '#ffd84a', {sides: 7, rings: 5})
      c.ball([3, 10.4, 1], [2.7, 2.6, 2.6], '#ffe06a', {sides: 7, rings: 4})
      c.spike([3, 10.2, 3.2], [3, 9.8, 5.8], 1, '#f0812e', 4)
      for (const s of [1, -1]) c.as({gloss: 0.8}, () => c.disc([3 + s * 1.2, 11, 3.1], [s * 0.4, 0, 1], 0.55, 0.3, BLACK, {sides: 6}))
      for (const x of [2.4, 3.4]) c.spike([x, 12.6, 0.6], [x + (x - 2.9) * 2, 15, -0.4], 0.4, '#ffd84a', 3)
      c.bone(B.HAT)
    }
  },
  rondo: {
    ears: 1,
    move: 'rondo',
    make: (c, pin) => {
      c.stack([round(-0.8, 9, 1), round(1.2, 13, 1), round(2.6, 13.4, 1)], 16, ['#8f8a86', '#c9c3b8'], {tip: 2.6})
      band(c, 2.6, 0.25, 7, 5.6, '#4a4c58', 16, 1)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        c.slab([Math.sin(a) * 9.8, 2.95, Math.cos(a) * 9.8], [0.5, 0.15, 2.2], CREAM, {r: 0.05, turn: [0, a + Math.PI / 2, 0]})
      }
      c.stack([round(2.6, 6.8, 1), round(3.6, 6.8, 1), round(3.7, 6.2, 1), round(5, 3, 1)], 12, [CREAM, CREAM, '#6fae48', '#7fbf52'], {
        tip: 5.4
      })
      // Palma, bo każde szanujące się rondo ma palmę
      c.limb(
        [
          {p: [0, 5, 0], r: 0.75},
          {p: [0.5, 9, 0], r: 0.6},
          {p: [0.2, 12.6, 0], r: 0.5}
        ],
        '#9a744a',
        {sides: 5}
      )
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3
        c.limb(
          [
            {p: [0.2, 12.4, 0], r: [0.7, 0.25]},
            {p: [Math.sin(a) * 3 + 0.2, 13.6, Math.cos(a) * 3], r: [1.3, 0.25]}
          ],
          i % 2 ? '#3f8f3c' : '#5aa845',
          {sides: 4, tip: [Math.sin(a) * 6 + 0.2, 11.4, Math.cos(a) * 6]}
        )
      }
      pin(B.SPIN, [0, 3, 0])
      c.bone(B.SPIN)
      c.slab([9.8, 4.1, 0], [2.8, 1.5, 5], '#e8492e', {r: 0.4})
      c.slab([9.8, 5.4, -0.2], [2.4, 1.4, 2.6], '#ffd9cf', {r: 0.4, taper: 0.8})
      for (const [x, z] of [
        [8.5, 1.5],
        [11.1, 1.5],
        [8.5, -1.5],
        [11.1, -1.5]
      ] as const)
        c.ball([x, 3.5, z], [0.4, 0.75, 0.75], BLACK, {sides: 6, rings: 3})
      c.as({neon: 0.8}, () => {
        for (const x of [9, 10.6]) c.slab([x, 4.1, 2.55], [0.7, 0.5, 0.2], '#fff3c4', {r: 0.05})
      })
      c.bone(B.HAT)
    }
  },
  kogut: {
    ears: 1,
    move: 'kogut',
    make: (c, pin) => {
      c.stack([round(-0.6, 9.2), round(1.8, 8)], 12, '#39404d', {tip: 2.2})
      c.stack([round(2, 6.4, 1), round(3.6, 6.4, 1)], 12, '#f7f5ee', {tip: 3.6})
      c.as({neon: 0.55, gloss: 0.8}, () =>
        c.stack([round(3.6, 5.8, 1), round(8.4, 5.4, 1), round(10.4, 3.2, 1)], 10, ['#2468ff', '#4d8bff'], {tip: 11})
      )
      pin(B.SPIN, [0, 7, 0])
      c.bone(B.SPIN).as({neon: 1}, () => {
        c.slab([0, 6.6, 5.7], [4.6, 3.6, 0.7], '#e4f0ff', {r: 0.3})
        c.slab([0, 6.6, -5.7], [4.6, 3.6, 0.7], '#e4f0ff', {r: 0.3})
      })
      c.bone(B.HAT)
      // Pasek pod brodę
      c.pair(() =>
        c.limb(
          [
            {p: [9.2, 0, 0], r: [0.5, 0.25]},
            {p: [11.8, -7, 0.4], r: [0.5, 0.25]}
          ],
          '#39404d',
          {sides: 4}
        )
      )
    }
  },
  sloik: {
    ears: 1,
    move: 'majta',
    make: (c, pin) => {
      c.stack([round(-0.8, 8.6), round(0.8, 9.4)], 12, '#d8b36a', {tip: 1})
      c.as({gloss: 0.8}, () =>
        c.stack([round(0.8, 8, 1), round(1.8, 8.8, 1), round(12, 8.8, 1), round(13.8, 7, 1)], 12, ['#b9cf8a', '#a8c777', '#c5dc96'], {
          tip: 13.8
        })
      )
      // Ogórki przyklejone do szkła
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const n: P3 = [Math.sin(a), 0, Math.cos(a)]
        c.limb(
          [
            {p: [n[0] * 8.3, 3.4 + (i % 2), n[2] * 8.3], r: [1.5, 1]},
            {p: [n[0] * 8.4, 9.4 + (i % 3) * 0.7, n[2] * 8.4], r: [1.7, 1.1]}
          ],
          i % 2 ? '#4f7f2c' : '#5f9436',
          {sides: 6, up: n}
        )
      }
      c.as({gloss: 0.6}, () => c.stack([round(13.6, 7.8, 1), round(16, 7.8, 1), round(16.4, 7, 1)], 14, [GOLD, '#ffd25a'], {tip: 16.4}))
      c.slab([0, 6.6, 9.9], [8.4, 4.6, 0.7], CREAM, {r: 0.5})
      c.limb(
        [
          {p: [-2, 6.4, 10.4], r: 0.85},
          {p: [2, 6.9, 10.4], r: 0.85}
        ],
        '#5f9436',
        {sides: 5}
      )
      // Koper wystający spod nakrętki
      pin(B.SPIN, [6.6, 13, 2])
      c.bone(B.SPIN)
      for (const t of [-0.5, 0, 0.5])
        c.limb(
          [
            {p: [6.8, 13.4, 2], r: 0.3},
            {p: [10.4, 16.4 + t * 3, 2 + t * 6], r: 0.25}
          ],
          '#6fae48',
          {sides: 3, tip: [12, 16 + t * 5, 2 + t * 8]}
        )
      c.bone(B.HAT)
    }
  }
}

export const hatOf = (id: HatId): Hat | null => (id === 'brak' ? null : HATS_3D[id])

export function putHat(rig: Rig, id: HatId): void {
  const hat = hatOf(id)
  const {at} = rig.crown
  rig.pivot[B.HAT] = at
  rig.pivot[B.SPIN] = rig.pivot[B.SPIN2] = at
  if (hat) putCap(rig, hat.make)
}

/** Pierścień czapki: wysokość nad jej brzegiem, promień, spłaszczenie i przesunięcie w przód */
export type Round = typeof round

/**
 * Zakłada czapkę narysowaną dla głowy o promieniu 9: skaluje ją, kładzie na niej i pochyla razem ze stawami ruchomych części.
 * `wide` to połowa szerokości głowy poniżej czapki, dla klap i pasków.
 */
export function putCap(rig: Rig, make: (c: Clay, pin: Pin, wide: number, round: Round) => void): void {
  const {at, r, tilt} = rig.crown
  const k = r / 9
  // Na małej głowie bociana czapka nie może zmaleć do naparstka
  const size: P3 = [k, k * 0.45 + 0.55, k]
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
  const go = (p: P3): P3 => {
    const [x, y, z] = [p[0] * size[0], p[1] * size[1], p[2] * size[2]]
    return [x + at[0], y * cos - z * sin + at[1], y * sin + z * cos + at[2]]
  }
  const {c} = rig
  const made = c.part(() => {
    c.bone(B.HAT)
    make(c, (bone, p) => (rig.pivot[bone] = go(p)), ringAt(c.skull, at[1] - 5).x / k, round)
  })
  c.move(made, at, [tilt, 0, 0], size)
}
