import type {OutfitId} from '../../../shared/characters.ts'
import {shade} from '../kit.ts'
import {type Dress, oval, type Rig, waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {bend, type P2, type P3, type Ring, ringAt, ringLoop} from './clay.ts'

export interface Outfit {
  dress: Omit<Dress, 'ears'>
  /** Peleryna i szalik mają własne kości, które łopoczą */
  flaps?: boolean
  make: (rig: Rig) => void
}

const RED = '#d23a30'
const WHITE = '#f7f5ee'
const GOLD = '#f0b52e'
const NAVY = '#1f3a68'
const BLACK = '#2b2734'

/** Punkt na tułowiu pod dowolnym kątem: 0 = przód, π/2 = lewy bok */
export function on(rig: Rig, y: number, a: number, grow: number): P3 {
  const r = ringAt(rig.torso, y)
  const k = 2 / (r.pow ?? 2.3)
  const pow = (v: number): number => Math.sign(v) * Math.abs(v) ** k
  const s = pow(Math.cos(a))
  return [pow(Math.sin(a)) * (r.x + grow), y, (r.z ?? 0) + s * ((s > 0 ? r.f : r.b) + grow)]
}

/** Ubranie dookoła tułowia. Przekroje bierze z ciała, więc leży tak samo dobrze na bocianie i na żubrze. */
export function shell(
  rig: Rig,
  from: number,
  to: number,
  grow: number | ((t: number) => number),
  color: string | readonly string[],
  o: {steps?: number; sides?: number} = {}
) {
  const {c, torso} = rig
  const at = typeof grow === 'number' ? (): number => grow : grow
  const ys = o.steps
    ? Array.from({length: o.steps + 1}, (_, i) => from + ((to - from) * i) / o.steps!)
    : [from, ...torso.map(r => r.y).filter(y => y > from + 0.8 && y < to - 0.8), to]
  const loop = (y: number, extra = 0) => ringLoop(ringAt(torso, y), o.sides ?? 10, at((y - from) / (to - from)) + extra)
  const paint = typeof color === 'string' ? color : [color[0]!, ...color, color.at(-1)!]
  return c.part(() => c.bone(waistSkin(c)).loft([loop(from, -1), ...ys.map(y => loop(y)), loop(to, -1)], paint, {caps: 'brak'}))
}

/** Kawałek ubrania między dwoma kątami, z grubością: przód ogrodniczek, klapa, plecak */
export function panel(rig: Rig, y0: number, y1: number, a0: number, a1: number, grow: number, color: string, thick = 0.7): void {
  const {c} = rig
  c.bone(waistSkin(c))
  const [rows, cols] = [3, Math.max(2, Math.ceil((a1 - a0) / 0.4))]
  const p = (i: number, k: number, g: number): P3 => on(rig, y0 + ((y1 - y0) * k) / rows, a0 + ((a1 - a0) * i) / cols, g)
  for (let i = 0; i < cols; i++) {
    for (let k = 0; k < rows; k++) c.quad(p(i, k, grow), p(i + 1, k, grow), p(i + 1, k + 1, grow), p(i, k + 1, grow), color)
    c.quad(p(i, rows, grow), p(i + 1, rows, grow), p(i + 1, rows, grow - thick), p(i, rows, grow - thick), color)
    c.quad(p(i, 0, grow - thick), p(i + 1, 0, grow - thick), p(i + 1, 0, grow), p(i, 0, grow), color)
  }
  for (let k = 0; k < rows; k++) {
    c.quad(p(cols, k, grow), p(cols, k, grow - thick), p(cols, k + 1, grow - thick), p(cols, k + 1, grow), color)
    c.quad(p(0, k, grow - thick), p(0, k, grow), p(0, k + 1, grow), p(0, k + 1, grow - thick), color)
  }
}

/** Taśma po ciele przez kolejne [wysokość, kąt]: szelki, zamek, łańcuch */
export function strap(rig: Rig, way: readonly P2[], wide: number, color: string, grow = 0.7, thick = 0.35): void {
  const {c} = rig
  c.bone(waistSkin(c)).limb(
    way.map(([y, a]) => ({p: on(rig, y, a, grow), r: [wide, thick] as const})),
    color,
    {sides: 4, turn: 0}
  )
}

export const button = (rig: Rig, y: number, a: number, r: number, color = GOLD, grow = 0.9): void => {
  const {c} = rig
  c.bone(waistSkin(c)).as({gloss: 0.7}, () => c.disc(on(rig, y, a, grow), [Math.sin(a), 0.05, Math.cos(a)], r, 0.35, color, {sides: 6}))
}

/** Kołnierz: pierścień pod szyją */
const collar = (rig: Rig, color: string, h = 2, grow = 1, flare = 0.8) =>
  shell(rig, rig.wear.high - h, rig.wear.high + 0.6, t => grow + (1 - t) * flare, color, {steps: 1})

const trousers = (rig: Rig, color: string, top = rig.wear.waist, grow = 0.6) =>
  shell(rig, Math.max(rig.torso[0]!.y, rig.wear.low - 2.6), top, grow, color)

/** Trójkąt koszuli i klapy marynarki */
function shirt(rig: Rig, list: ReturnType<typeof shell>, color: string, down: number): void {
  const {high} = rig.wear
  const w = ringAt(rig.torso, high).x * 0.62
  rig.c.stain(
    list,
    [
      [0, down],
      [w, high + 1.5],
      [-w, high + 1.5]
    ],
    color
  )
}

const OUTFITS_3D: Record<Exclude<OutfitId, 'brak'>, Outfit> = {
  maszynista: {
    dress: {trousers: {color: '#3a68a8', cuff: '#5f8cc8'}, shoes: {color: '#5b4030', sole: '#2e2430'}},
    make: rig => {
      const blue = '#3a68a8'
      const {waist, high} = rig.wear
      trousers(rig, blue, waist + 1.5, 0.7)
      shell(rig, waist + 0.7, waist + 1.9, 0.95, shade(blue, 0.78))
      panel(rig, waist + 1.2, high - 4, -0.72, 0.72, 0.85, blue)
      panel(rig, waist + 2.6, high - 7, -0.4, 0.4, 1.25, shade(blue, 1.16))
      for (const s of [1, -1]) {
        strap(
          rig,
          [
            [high - 5, 0.55 * s],
            [high - 1, 0.75 * s],
            [high + 0.4, 1.3 * s],
            [high - 0.6, 2.2 * s],
            [high - 5, 2.7 * s],
            [waist + 1.6, 2.9 * s]
          ],
          0.95,
          shade(blue, 0.86),
          0.8
        )
        button(rig, high - 4.6, 0.55 * s, 0.95, GOLD, 1.3)
      }
      // Klucz francuski w kieszeni
      const p = on(rig, high - 7, 0.18, 1.6)
      rig.c.as({gloss: 0.7}, () =>
        rig.c
          .slab(p, [0.8, 3.4, 0.5], '#aeb6c2', {r: 0.15, turn: [0, 0, -0.2]})
          .slab([p[0] + 0.45, p[1] + 1.9, p[2]], [2, 1.2, 0.6], '#aeb6c2', {r: 0.2, turn: [0, 0, -0.2]})
      )
    }
  },
  kamizelka: {
    dress: {},
    make: rig => {
      const {low, waist, high} = rig.wear
      const lime = '#d6f03a'
      const bottom = Math.min(waist - 2, low + 2.5)
      rig.c.as({neon: 0.1}, () => {
        const vest = shell(rig, bottom, high, 1, lime)
        rig.c.stain(
          vest,
          [
            [-0.7, 0],
            [0.7, 0],
            [2.6, high + 2],
            [-2.6, high + 2]
          ],
          '#ef6a2c'
        )
      })
      // Odblaski świecą mocniej niż sam materiał
      const y = bottom + (high - bottom) * 0.42
      rig.c.as({neon: 0.42, gloss: 0.6}, () => {
        shell(rig, y - 1.1, y + 1.1, 1.3, '#e9eef2', {steps: 1})
        for (const s of [1, -1])
          strap(
            rig,
            [
              [y, 0.62 * s],
              [high - 1.5, 0.78 * s],
              [high + 0.4, 1.35 * s],
              [high - 1.5, 2.3 * s],
              [y, 2.5 * s]
            ],
            1,
            '#e9eef2',
            1.25
          )
      })
    }
  },
  szalik: {
    dress: {},
    flaps: true,
    make: rig => {
      const {c, wear, pivot} = rig
      const y = wear.high - 0.6
      const r = ringAt(rig.torso, y)
      // Gruby zwój z biało-czerwonych odcinków
      c.bone(B.CHEST)
      const n = 10
      for (const [lift, wide] of [
        [0.2, 2.1],
        [2, 1.7]
      ] as const) {
        for (let i = 0; i < n; i++) {
          const p = (k: number): P3 => {
            const a = (k / n) * Math.PI * 2
            return [Math.sin(a) * (r.x + 1.3), y + lift + Math.cos(a) * -0.7, (r.z ?? 0) + Math.cos(a) * ((r.f + r.b) / 2 + 1.4)]
          }
          c.limb(
            [
              {p: p(i), r: wide},
              {p: p(i + 1), r: wide}
            ],
            (i + (lift > 1 ? 1 : 0)) % 2 ? RED : WHITE,
            {sides: 6, caps: 'brak'}
          )
        }
      }
      // Koniec szalika wisi na plecach i łopocze w biegu
      const at: P3 = [3.4, y + 0.6, (r.z ?? 0) - r.b - 1.8]
      pivot[B.CAPE1] = at
      pivot[B.CAPE2] = [at[0], at[1] - 7, at[2] - 0.5]
      c.bone(bend(B.CAPE1, B.CAPE2, 1, at[1] - 5.4, at[1] - 8.4))
      for (let i = 0; i < 6; i++) c.slab([at[0], at[1] - 1 - i * 2.4, at[2] - 0.4], [4.4, 2.45, 1.1], i % 2 ? WHITE : RED, {r: 0.3})
      for (const x of [-1.5, 0, 1.5])
        c.limb(
          [
            {p: [at[0] + x, at[1] - 14, at[2] - 0.4], r: 0.4},
            {p: [at[0] + x * 1.2, at[1] - 16.4, at[2] - 0.4], r: 0.3}
          ],
          x ? RED : WHITE,
          {sides: 4}
        )
      // Krótszy z przodu
      const f = on(rig, y - 1, 0.42, 1.6)
      c.bone(B.CHEST)
      for (let i = 0; i < 4; i++)
        c.slab([f[0] + 0.3 * i, f[1] - 1 - i * 2.2, on(rig, y - 2 - i * 2.2, 0.4, 1.3)[2]], [3.8, 2.25, 1], i % 2 ? RED : WHITE, {
          r: 0.3,
          turn: [0, 0.2, 0.1]
        })
    }
  },
  dres: {
    dress: {
      sleeve: {color: '#2d3f86', cuff: '#1d2a5e', stripe: WHITE},
      trousers: {color: '#2d3f86', cuff: '#1d2a5e', stripe: WHITE},
      shoes: {color: WHITE, sole: '#e0573a'}
    },
    make: rig => {
      const {waist, high} = rig.wear
      const blue = '#2d3f86'
      trousers(rig, blue, waist + 1, 0.6)
      const top = shell(rig, waist - 0.6, high, 1.1, blue)
      shell(rig, waist - 1.2, waist + 0.6, 1.2, '#1d2a5e', {steps: 1})
      const y = waist + (high - waist) * 0.72
      rig.c.stain(
        top,
        [
          [-20, y],
          [20, y],
          [20, y + 1.3],
          [-20, y + 1.3]
        ],
        WHITE
      )
      rig.c.stain(
        top,
        [
          [-20, y + 2.2],
          [20, y + 2.2],
          [20, y + 3.5],
          [-20, y + 3.5]
        ],
        WHITE
      )
      collar(rig, blue, 1.6, 1.3)
      strap(
        rig,
        [
          [waist, 0],
          [waist + 5, 0],
          [high + 0.4, 0]
        ],
        0.35,
        '#e6e9ee',
        1.3,
        0.2
      )
      button(rig, high - 1.8, 0, 0.6, '#e6e9ee', 1.5)
    }
  },
  garnitur: {
    dress: {sleeve: {color: '#3b3f56', cuff: WHITE}, trousers: {color: '#3b3f56'}, shoes: {color: '#241f2b', sole: '#15121a'}},
    make: rig => {
      const {c} = rig
      const {waist, high} = rig.wear
      const cloth = '#3b3f56'
      trousers(rig, cloth, waist + 1, 0.5)
      const coat = shell(rig, waist - 3, high + 0.4, t => 1.1 + (1 - t) * 0.7, cloth)
      const down = waist + (high - waist) * 0.22
      shirt(rig, coat, WHITE, down)
      collar(rig, WHITE, 1.2, 0.9, 0.2)
      // Klapy
      const w = ringAt(rig.torso, high).x
      for (const s of [1, -1]) {
        c.bone(B.CHEST).limb(
          [
            {p: on(rig, high, s * 0.72, 1.4), r: [1.5, 0.35]},
            {p: on(rig, (high + down) / 2 + 0.6, s * 0.34, 1.6), r: [1.6, 0.35]},
            {p: on(rig, down, s * 0.04, 1.6), r: [0.5, 0.3]}
          ],
          shade(cloth, 1.32),
          {sides: 4}
        )
      }
      // Krawat
      const k = on(rig, high - 0.6, 0, 1.6)
      c.slab([0, k[1], k[2]], [1.9, 1.6, 1], RED, {r: 0.3, taper: 1.2})
      c.limb(
        [
          {p: [0, k[1] - 0.6, k[2]], r: [0.8, 0.35]},
          {p: on(rig, down + 1.4, 0, 1.7), r: [1.5, 0.35]}
        ],
        RED,
        {sides: 4, tip: on(rig, down - 0.6, 0, 1.7)}
      )
      button(rig, down - 1.4, 0, 0.6, '#15121a', 1.8)
      // Poszetka
      c.plate(
        [
          [-1, 0],
          [1, 0],
          [0.9, 1.4],
          [0.1, 0.8],
          [-0.7, 1.7]
        ],
        on(rig, high - 4.4, w > 6 ? 0.8 : 0.75, 1.5),
        [0.8, 0, -0.55],
        [0, 1, 0],
        0.3,
        WHITE
      )
    }
  },
  goralski: {
    dress: {sleeve: {color: '#f3ead6', cuff: RED}, trousers: {color: '#f3ead6', stripe: RED}, shoes: {color: '#8a5a34', sole: '#4c3020'}},
    make: rig => {
      const {c} = rig
      const {waist, high} = rig.wear
      trousers(rig, '#f3ead6', waist + 1, 0.6)
      const vest = shell(rig, waist - 1.6, high, 1.1, '#8a5a34')
      c.stain(
        vest,
        [
          [-1.3, 0],
          [1.3, 0],
          [3, high + 2],
          [-3, high + 2]
        ],
        '#f3ead6'
      )
      // Haftowane kwiatki
      for (const s of [1, -1]) {
        for (const [y, a, color] of [
          [high - 4, 0.85, RED],
          [high - 7.4, 0.72, GOLD],
          [high - 10.4, 0.8, RED]
        ] as const) {
          if (y < waist + 1) continue
          c.bone(waistSkin(c)).disc(on(rig, y, a * s, 1.3), [Math.sin(a * s), 0, Math.cos(a)], 1.05, 0.25, color, {sides: 6})
          c.disc(on(rig, y, a * s, 1.6), [Math.sin(a * s), 0, Math.cos(a)], 0.45, 0.2, WHITE, {sides: 5})
        }
      }
      // Barani brzeg
      c.bone(B.CHEST)
      const r = ringAt(rig.torso, high)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.35
        c.ball(
          [Math.sin(a) * (r.x + 1.4), high + 0.2, (r.z ?? 0) + Math.cos(a) * (r.f + 1.3)],
          [2, 1.4, 1.5],
          i % 2 ? '#fffaf0' : '#e6dcc8',
          {sides: 5, rings: 3}
        )
      }
      // Szeroki pas z klamrami
      shell(rig, waist - 1.4, waist + 1.4, 1.5, '#5b3822', {steps: 1})
      for (const a of [-0.5, 0, 0.5]) button(rig, waist, a, 1.1, GOLD, 1.7)
    }
  },
  muszka: {
    dress: {},
    make: rig => {
      const {c, wear} = rig
      shell(rig, wear.high - 1.4, wear.high + 0.5, 0.7, WHITE, {steps: 1})
      const p = on(rig, wear.high - 0.8, 0, 1.5)
      c.bone(B.CHEST)
      c.pair(() => {
        c.plate(
          [
            [0.4, -0.8],
            [5.4, -2.5],
            [5.9, 0],
            [5.4, 2.5],
            [0.4, 0.8]
          ],
          p,
          [1, 0, -0.22],
          [0, 1, 0],
          1.5,
          RED
        )
        for (const [x, y] of [
          [2.2, 0.2],
          [4, 1.1],
          [4.2, -1],
          [5.2, 0.1]
        ] as const)
          c.disc([p[0] + x, p[1] + y, p[2] + 0.75 - x * 0.22], [0.2, 0, 1], 0.42, 0.2, WHITE, {sides: 5})
      })
      c.slab([0, p[1], p[2] + 0.3], [1.9, 2, 1.7], shade(RED, 0.82), {r: 0.4})
    }
  },
  sweter: {
    dress: {sleeve: {color: '#b8323a', cuff: WHITE}},
    make: rig => {
      const {c} = rig
      const {low, waist, high} = rig.wear
      const wool = '#b8323a'
      const bottom = Math.min(waist - 2, low + 2.5)
      const s = shell(rig, bottom, high, 1.1, wool)
      shell(rig, bottom - 0.8, bottom + 1, 1.3, WHITE, {steps: 1})
      collar(rig, WHITE, 1.8, 1.2)
      const y = bottom + (high - bottom) * 0.34
      // Zygzak dookoła
      const zig = high - 3.6
      for (let i = -4; i < 4; i++)
        c.stain(
          s,
          [
            [i * 3, zig],
            [i * 3 + 1.5, zig + 1.7],
            [i * 3 + 3, zig],
            [i * 3 + 1.5, zig + 0.7]
          ],
          WHITE
        )
      for (let i = -4; i < 4; i++)
        c.stain(
          s,
          [
            [i * 3, zig],
            [i * 3 + 1.5, zig + 1.7],
            [i * 3 + 3, zig]
          ],
          WHITE,
          'tyl'
        )
      // Renifer z kwadracików
      const px = (x: number, dy: number, w: number, h: number, color = WHITE): void =>
        c.stain(
          s,
          [
            [x, y + dy],
            [x + w, y + dy],
            [x + w, y + dy + h],
            [x, y + dy + h]
          ],
          color
        )
      px(-3, 0.6, 5, 2.2)
      px(-3, -1.6, 0.9, 2.3)
      px(1.1, -1.6, 0.9, 2.3)
      px(1.4, 2.6, 1.3, 2)
      px(1.8, 3.9, 2.4, 1.4)
      px(1.6, 5.2, 0.6, 1.8)
      px(3, 5.2, 0.6, 1.8)
      px(4, 4, 0.8, 0.9, '#ff6a4a')
    }
  },
  peleryna: {
    dress: {},
    flaps: true,
    make: rig => {
      const {c, wear, pivot} = rig
      const y = wear.high
      const r = ringAt(rig.torso, y)
      const back = (r.z ?? 0) - r.b
      const wide = Math.max(rig.shoulder[0] + 1.6, 8)
      const bottom = Math.max(3.5, wear.low - 5)
      const deep = Math.max(...rig.torso.map(q => q.b - (q.z ?? 0)))
      const mid = (y + bottom) / 2
      pivot[B.CAPE1] = [0, y, back]
      pivot[B.CAPE2] = [0, mid + 1, -deep - 1.4]
      c.bone(bend(B.CAPE1, B.CAPE2, 1, mid + 3.5, mid - 1.5))
      const color = '#c22f3a'
      const [rows, cols] = [6, 6]
      const p = (i: number, k: number, g: number): P3 => {
        const u = (i / cols) * 2 - 1
        const t = k / rows
        const w = wide * 0.72 + t * wide * 0.55
        const z = back - 0.4 - (deep - r.b + 1.6) * Math.min(1, t * 2.4) - t * 1.6
        // Fałdy: na przemian w przód i w tył
        return [
          u * w,
          y + 0.2 - t * (y - bottom) + (k === rows ? (i % 2) * 0.9 : 0),
          z + Math.abs(u) ** 2 * (3.4 - t) + (i % 2 ? 0.7 : -0.5) * t * 1.3 + g
        ]
      }
      for (let k = 0; k < rows; k++) {
        for (let i = 0; i < cols; i++) {
          c.quad(p(i + 1, k + 1, -0.35), p(i, k + 1, -0.35), p(i, k, -0.35), p(i + 1, k, -0.35), i % 2 ? shade(color, 1.1) : color)
          c.quad(p(i, k + 1, 0.2), p(i + 1, k + 1, 0.2), p(i + 1, k, 0.2), p(i, k, 0.2), '#f0b52e')
        }
      }
      c.bone(B.CHEST)
      shell(rig, y - 1.2, y + 0.9, t => 1.1 + t * 1.2, color, {steps: 1})
      c.as({gloss: 0.8}, () => c.disc(on(rig, y - 1.2, 0, 1.6), [0, -0.1, 1], 1.7, 0.5, GOLD, {sides: 8}))
      // Gwiazda bohatera na piersi
      const s = on(rig, y - 6.4, 0, 0.5)
      c.plate(
        Array.from({length: 10}, (_, i): P2 => {
          const a = (i / 10) * Math.PI * 2 + Math.PI / 2
          return [Math.cos(a) * (i % 2 ? 1.6 : 3.4), Math.sin(a) * (i % 2 ? 1.6 : 3.4)]
        }),
        s,
        [1, 0, 0],
        [0, 1, -0.1],
        0.9,
        GOLD
      )
    }
  },
  ponczo: {
    dress: {},
    make: rig => {
      const {c} = rig
      const {waist, high} = rig.wear
      const bottom = waist - 2
      const colors = ['#e08a2e', '#2f9f8f', '#d23a30', '#f0c94a', '#2f6fb5']
      // Koc musi przykryć barki, więc rozchodzi się na szerokość rąk
      const reach = rig.shoulder[0] + rig.arm.r * 1.5
      const loop = (y: number, extra: number, z = 0) => {
        const t = (high + 0.6 - y) / (high - bottom)
        const r = ringAt(rig.torso, y)
        const k = Math.min(1, t * 2.1)
        return ringLoop(
          {
            y,
            x: r.x + 0.9 + (Math.max(reach, r.x + 1.4) - r.x) * k + extra,
            f: r.f + 1 + t * 2 + extra,
            b: r.b + 1 + t * 1.6 + extra,
            z: (r.z ?? 0) + z,
            pow: 2.2
          },
          12
        )
      }
      const ys = Array.from({length: 6}, (_, i) => high + 0.6 - ((high - bottom) * i) / 5)
      c.bone(B.CHEST).loft(
        [loop(bottom, -0.9), ...ys.toReversed().map(y => loop(y, 0)), loop(high + 0.6, -0.8)],
        [colors[0]!, ...colors, colors[4]!],
        {caps: 'brak'}
      )
      const hem = loop(bottom, -0.2)
      hem.forEach((p, i) => {
        const q = hem[(i + 1) % hem.length]!
        for (const t of [0.15, 0.5, 0.85]) {
          const m: P3 = [p[0] + (q[0] - p[0]) * t, bottom + 0.3, p[2] + (q[2] - p[2]) * t]
          c.spike(m, [m[0] * 1.03, bottom - 2, m[2] * 1.03], 0.42, WHITE, 3)
        }
      })
      collar(rig, '#8a3f2c', 1, 1.4, 0.3)
    }
  },
  lancuch: {
    dress: {},
    make: rig => {
      const {c, wear, torso} = rig
      const {high} = wear
      const drop = Math.min(9.5, (high - torso[0]!.y) * 0.5)
      c.bone(B.CHEST).as({gloss: 0.9}, () => {
        const n = 20
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2
          const front = Math.max(0, Math.cos(a)) ** 1.6
          const p = on(rig, high + 0.2 - front * drop, a * (1 - front * 0.55), 1)
          c.ball(p, i % 2 ? [1.15, 0.85, 0.9] : [0.85, 1.15, 0.9], i % 2 ? GOLD : '#ffd466', {sides: 5, rings: 3})
        }
        const m = on(rig, high - drop - 2.4, 0, 1.3)
        c.disc(m, [0, 0.05, 1], 3.4, 0.6, GOLD, {sides: 10, bevel: 0.5})
        c.disc([m[0], m[1], m[2] + 0.55], [0, 0.05, 1], 2.6, 0.25, '#ffd466', {sides: 10, bevel: 0.2})
      })
      // Na medalu parowóz, jak u każdego poważnego gapowicza
      const z = on(rig, high - drop - 2.4, 0, 1.3)[2] + 0.95
      const y = high - drop - 2.6
      const dark = '#8a5a12'
      c.slab([-0.2, y, z], [3.2, 1.1, 0.4], dark, {r: 0.1})
        .slab([-1.2, y + 0.9, z], [1.1, 1.3, 0.4], dark, {r: 0.1})
        .slab([0.9, y + 0.9, z], [0.5, 1.1, 0.4], dark, {r: 0.1})
      for (const x of [-1.3, 0, 1.2]) c.disc([x, y - 0.9, z], [0, 0, 1], 0.5, 0.2, dark, {sides: 6})
    }
  },
  mundur: {
    dress: {
      sleeve: {color: NAVY, cuff: GOLD},
      trousers: {color: '#2a2f42', stripe: RED},
      shoes: {color: '#241f2b', sole: '#15121a'},
      gloves: WHITE
    },
    make: rig => {
      const {c, shoulder, arm} = rig
      const {waist, high} = rig.wear
      trousers(rig, '#2a2f42', waist, 0.5)
      const coat = shell(rig, waist - 3.4, high + 0.6, t => 1.1 + (1 - t) * 0.6, NAVY)
      c.stain(
        coat,
        [
          [-0.25, 0],
          [0.25, 0],
          [0.25, 60],
          [-0.25, 60]
        ],
        shade(NAVY, 0.7)
      )
      collar(rig, RED, 1.8, 1.2, 0.5)
      shell(rig, waist - 0.9, waist + 0.9, 1.9, BLACK, {steps: 1})
      c.bone(waistSkin(c)).as({gloss: 0.8}, () => c.slab(on(rig, waist, 0, 2.1), [2.8, 2.2, 0.8], GOLD, {r: 0.3}))
      for (const s of [1, -1]) for (let y = waist + 2.4; y < high - 1.4; y += 2.6) button(rig, y, 0.36 * s, 0.75, GOLD, 1.5)
      // Pagony z frędzlami
      c.pair(() => {
        c.bone(B.CHEST).slab([shoulder[0] - 0.4, shoulder[1] + arm.r * 1.1, shoulder[2]], [arm.r * 2.4, 0.8, arm.r * 2], GOLD, {
          r: 0.4,
          turn: [0, 0, -0.25]
        })
        for (const z of [-1.4, 0, 1.4])
          c.spike(
            [shoulder[0] + arm.r * 0.9, shoulder[1] + arm.r * 0.7, shoulder[2] + z],
            [shoulder[0] + arm.r * 1.5, shoulder[1] - arm.r * 0.5, shoulder[2] + z],
            0.5,
            '#ffd466',
            3
          )
      })
      // Gwizdek na sznurku
      strap(
        rig,
        [
          [high - 0.4, 0.7],
          [high - 4, 0.62],
          [high - 6.4, 0.4]
        ],
        0.3,
        RED,
        1.6,
        0.3
      )
      c.as({gloss: 0.8}, () => c.ball(on(rig, high - 7, 0.36, 2), [1.2, 0.9, 0.9], '#d5dae2', {sides: 6, rings: 3}))
    }
  },
  plecak: {
    dress: {shoes: {color: '#a8602c', sole: '#4c3020'}},
    make: rig => {
      const {c} = rig
      const {waist, high} = rig.wear
      const deep = Math.max(...rig.torso.filter(r => r.y > waist - 2).map(r => r.b - (r.z ?? 0)))
      const pack = '#d9622b'
      const y = (waist + high) / 2 + 1
      const h = Math.max(12, high - waist + 2)
      c.bone(B.CHEST)
      c.slab([0, y, -deep - 3.4], [12.6, h, 7], pack, {r: 1.6, taper: 0.92})
      c.slab([0, y + h * 0.46, -deep - 3.6], [13, 2.4, 7.8], shade(pack, 0.78), {r: 0.9})
      c.slab([0, y - h * 0.16, -deep - 7.4], [8.4, h * 0.48, 2], shade(pack, 1.14), {r: 0.7})
      c.pair(() => c.slab([2.4, y + h * 0.2, -deep - 7.2], [0.9, h * 0.6, 0.6], '#3b2f2c', {r: 0.15}))
      // Karimata i kubek
      c.limb(
        [
          {p: [-8.6, y + h * 0.5 + 2.8, -deep - 3], r: 2.3},
          {p: [8.6, y + h * 0.5 + 2.8, -deep - 3], r: 2.3}
        ],
        '#3f9fc7',
        {sides: 8}
      )
      c.pair(() => c.disc([8.7, y + h * 0.5 + 2.8, -deep - 3], [1, 0, 0], 1.3, 0.2, '#ffffff', {sides: 8}))
      c.pair(() =>
        c.limb(
          [
            {p: [4.6, y + h * 0.5 + 5, -deep - 3], r: [0.6, 0.4]},
            {p: [4.6, y + h * 0.5 + 0.6, -deep - 6.4], r: [0.6, 0.4]}
          ],
          '#3b2f2c',
          {sides: 4}
        )
      )
      c.as({gloss: 0.7}, () =>
        c.limb(
          [
            {p: [7.4, y - h * 0.3, -deep - 4], r: 1.3},
            {p: [7.4, y - h * 0.3 + 2.6, -deep - 4], r: 1.4}
          ],
          '#c7ced8',
          {sides: 7}
        )
      )
      for (const s of [1, -1])
        strap(
          rig,
          [
            [high - 1, 2.2 * s],
            [high + 0.5, 1.35 * s],
            [high - 2, 0.78 * s],
            [waist + 3, 0.86 * s],
            [waist + 1.6, 1.7 * s]
          ],
          1.1,
          shade(pack, 0.78),
          0.8,
          0.5
        )
      strap(
        rig,
        [
          [high - 5, 0.8],
          [high - 5.2, 0],
          [high - 5, -0.8]
        ],
        0.5,
        '#3b2f2c',
        1.1,
        0.35
      )
    }
  },
  pizama: {
    dress: {
      sleeve: {color: '#a9cbe8', cuff: WHITE, stripe: '#5f8fc4'},
      trousers: {color: '#a9cbe8', cuff: WHITE, stripe: '#5f8fc4'},
      shoes: {color: '#ef8fa6', sole: '#ffffff'}
    },
    make: rig => {
      const {c} = rig
      const {waist, high} = rig.wear
      const t = trousers(rig, '#a9cbe8', waist + 1, 0.5)
      const s = shell(rig, waist - 3, high, u => 1 + (1 - u) * 0.8, '#a9cbe8')
      for (const x of [-9.2, -6.4, -3.6, 3.6, 6.4, 9.2])
        for (const v of ['przod', 'tyl'] as const)
          for (const list of [t, s])
            c.stain(
              list,
              [
                [x - 0.55, 0],
                [x + 0.55, 0],
                [x + 0.55, 60],
                [x - 0.55, 60]
              ],
              '#5f8fc4',
              v
            )
      c.stain(
        s,
        [
          [-0.6, 0],
          [0.6, 0],
          [0.6, 60],
          [-0.6, 60]
        ],
        '#5f8fc4',
        'tyl'
      )
      collar(rig, WHITE, 1.8, 1.2, 1)
      for (let y = waist - 0.6; y < high - 2; y += 3) button(rig, y, 0, 0.7, WHITE, 1.6)
      // Księżyc na kieszonce
      const p = on(rig, high - 5.6, 0.7, 1.35)
      c.plate(oval(0, 0, 2, 2, 8), p, [0.8, 0, -0.55], [0, 1, 0], 0.4, WHITE)
      c.plate(
        [
          [-0.2, -1.3],
          [0.9, -0.9],
          [1.2, 0],
          [0.9, 0.9],
          [-0.2, 1.3],
          [0.4, 0]
        ],
        [p[0] + 0.1, p[1], p[2] + 0.15],
        [0.8, 0, -0.55],
        [0, 1, 0],
        0.4,
        GOLD
      )
    }
  },
  kapok: {
    dress: {},
    make: rig => {
      const {c} = rig
      const {waist, high} = rig.wear
      const orange = '#f0632a'
      c.as({neon: 0.08}, () => {
        for (const s of [1, -1]) {
          // Dwie poduchy z przodu i jedna z tyłu
          panel(rig, waist - 1.4, high - 1.2, s > 0 ? 0.08 : -1.25, s > 0 ? 1.25 : -0.08, 2.4, orange, 2)
        }
        panel(rig, waist - 1.4, high - 0.6, 1.9, 4.38, 1.9, orange, 1.6)
      })
      shell(rig, high - 1.6, high + 0.8, 1.8, shade(orange, 1.12), {steps: 1})
      for (const y of [waist + 1.4, waist + (high - waist) * 0.62]) {
        shell(rig, y - 0.7, y + 0.7, 2.75, BLACK, {steps: 1})
        c.bone(waistSkin(c)).slab(on(rig, y, 0, 2.9), [2.6, 2, 0.8], '#e6e9ee', {r: 0.3})
      }
      // Kaczka na szczęście
      const p = on(rig, high - 3.4, 0.72, 2.9)
      c.bone(B.CHEST).ball([p[0], p[1], p[2]], [1.8, 1.2, 1], GOLD, {sides: 6, rings: 3})
      c.ball([p[0] - 0.9, p[1] + 1.4, p[2] + 0.2], [0.9, 0.9, 0.8], GOLD, {sides: 6, rings: 3})
      c.spike([p[0] - 1.4, p[1] + 1.3, p[2] + 0.5], [p[0] - 2.6, p[1] + 1.2, p[2] + 0.9], 0.4, '#e8492e', 4)
    }
  },
  pszczola: {
    dress: {sleeve: {color: BLACK}, trousers: {color: BLACK}, shoes: {color: BLACK, sole: GOLD}},
    flaps: true,
    make: rig => {
      const {c, wear, pivot, torso} = rig
      const {waist, high} = wear
      const bottom = Math.max(torso[0]!.y, wear.low - 2.6)
      const steps = 6
      const colors = Array.from({length: steps}, (_, i) => (i % 2 ? '#f6c32a' : BLACK))
      shell(rig, bottom, high, t => 1.4 + Math.sin(t * Math.PI) * 1.4, colors, {steps, sides: 12})
      c.bone(B.CHEST)
      const r = ringAt(torso, high)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        c.ball([Math.sin(a) * (r.x + 1.2), high, (r.z ?? 0) + Math.cos(a) * (r.f + 1.1)], [2, 1.5, 1.5], i % 2 ? '#ffe07a' : '#f6c32a', {
          sides: 5,
          rings: 3
        })
      }
      // Żądło
      const tail = ringAt(torso, bottom + 3)
      c.bone(B.ROOT).spike([0, bottom + 3, (tail.z ?? 0) - tail.b - 1.6], [0, bottom + 2, (tail.z ?? 0) - tail.b - 6], 1.1, BLACK, 5)
      // Skrzydełka na kościach peleryny, więc bzyczą
      const at: P3 = [0, (waist + high) / 2 + 3, (r.z ?? 0) - ringAt(torso, (waist + high) / 2 + 3).b - 1.4]
      pivot[B.CAPE1] = pivot[B.CAPE2] = at
      c.pair(() => {
        c.bone(B.CAPE1).as({gloss: 0.8}, () => {
          c.plate(
            [
              [0.6, 0],
              [6, 1.6],
              [11, 5.6],
              [11.6, 9.4],
              [8, 10.6],
              [3, 7]
            ],
            at,
            [1, 0, -0.45],
            [0, 1, -0.15],
            0.5,
            '#dff1fb',
            {edge: '#8fb6cc'}
          )
          c.plate(
            [
              [0.6, -0.4],
              [2, -5.6],
              [5.6, -6.6],
              [7.4, -3.6],
              [5.4, 0]
            ],
            at,
            [1, 0, -0.45],
            [0, 1, 0.1],
            0.5,
            '#c8e4f3',
            {edge: '#8fb6cc'}
          )
        })
      })
    }
  }
}

export const outfitOf = (id: OutfitId): Outfit | null => (id === 'brak' ? null : OUTFITS_3D[id])

/** Domyślne miejsce na poły, gdy ubranie ich nie ma: kości i tak muszą gdzieś być */
export function putOutfit(rig: Rig, id: OutfitId): void {
  const r: Ring = ringAt(rig.torso, rig.wear.high)
  rig.pivot[B.CAPE1] = rig.pivot[B.CAPE2] = [0, rig.wear.high, (r.z ?? 0) - r.b]
  outfitOf(id)?.make(rig)
}
