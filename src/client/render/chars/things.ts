import type {GearId} from '../../../shared/characters.ts'
import {shade} from '../kit.ts'
import type {Cast, Model} from './cast.ts'
import {Clay, type P2, type P3} from './clay.ts'
import {matrix, multiply, type Place} from './pose.ts'

/** Rzecz z kilkoma ruchomymi częściami: rower, wędka, parasol. Początek układu to miejsce, za które się ją trzyma albo stawia. */
export interface Thing {
  model: Model
  pivot: readonly P3[]
}

type Joints = (at: P3) => number
function thing(draw: (c: Clay, joint: Joints) => void): () => Thing {
  let made: Thing | null = null
  return () => {
    if (!made) {
      const c = new Clay()
      c.body = false
      const pivot: P3[] = [[0, 0, 0]]
      c.bone(0)
      draw(c, at => {
        pivot.push(at)
        c.bone(pivot.length - 1)
        return pivot.length - 1
      })
      made = {model: {geometry: c.build(), triangles: c.count}, pivot: pivot.map(p => [p[0] / 100, p[1] / 100, p[2] / 100])}
    }
    return made
  }
}

const frame = new Float32Array(12)
const local = new Float32Array(12)
const world = new Float32Array(12)

export interface Turn {
  x?: number
  y?: number
  z?: number
  /** Przesunięcie w setnych pola */
  up?: number
  /** Skala części; 0 chowa */
  size?: number
  /** Skala tylko w pionie, np. napięta żyłka */
  tall?: number
}

/** Ustawia rzecz w świecie; `turns[i]` rusza częścią i + 1 */
export function put(cast: Cast, t: Thing, place: Place, turns: readonly Turn[] = []): void {
  const at = cast.put(t.model)
  const {data} = cast
  matrix(frame, 0, place.x, place.y, place.z, place.pitch ?? 0, place.yaw, place.roll ?? 0, place.scale ?? 1)
  data.set(frame, at)
  for (let i = 1; i < t.pivot.length; i++) {
    const p = t.pivot[i]!
    const q = turns[i - 1]
    const s = q?.size ?? 1
    matrix(local, 0, p[0], p[1] + (q?.up ?? 0) / 100, p[2], q?.x ?? 0, q?.y ?? 0, q?.z ?? 0, s, s * (q?.tall ?? 1), s)
    multiply(world, 0, frame, 0, local, 0)
    for (let r = 0; r < 12; r += 4) world[r + 3]! -= world[r]! * p[0] + world[r + 1]! * p[1] + world[r + 2]! * p[2]
    data.set(world, at + i * 12)
  }
}

const RUBBER = '#26232c'
const STEEL = '#aeb6c2'
const DARK = '#39404d'
const RED = '#d23a30'
const CREAM = '#f7f1e2'
const GOLD = '#f0b52e'

/** Koło ze szprychami, oś wzdłuż X */
function wheel(c: Clay, at: P3, r: number, wide: number, color: string, spokes = 5, tyre = RUBBER): void {
  const n = 12
  const p = (i: number, rr: number, x: number): P3 => {
    const a = (i / n) * Math.PI * 2
    return [at[0] + x, at[1] + Math.cos(a) * rr, at[2] + Math.sin(a) * rr]
  }
  const inner = r * 0.74
  for (let i = 0; i < n; i++) {
    const j = i + 1
    const [a, b] = [wide / 2, -wide / 2]
    c.quad(p(i, r, a), p(i, r, b), p(j, r, b), p(j, r, a), tyre)
    c.quad(p(i, inner, a), p(i, r, a), p(j, r, a), p(j, inner, a), tyre)
    c.quad(p(i, r, b), p(i, inner, b), p(j, inner, b), p(j, r, b), tyre)
    c.quad(p(i, inner, b), p(i, inner, a), p(j, inner, a), p(j, inner, b), color)
  }
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2
    c.limb(
      [
        {p: at, r: 0.35},
        {p: [at[0], at[1] + Math.cos(a) * inner, at[2] + Math.sin(a) * inner], r: 0.35}
      ],
      color,
      {sides: 3, caps: 'brak'}
    )
  }
  c.limb(
    [
      {p: [at[0] - wide * 0.8, at[1], at[2]], r: r * 0.16},
      {p: [at[0] + wide * 0.8, at[1], at[2]], r: r * 0.16}
    ],
    color,
    {sides: 6}
  )
}

export interface Gear extends Thing {
  /** Promień kół w polach: tyle drogi zamienia się w obrót */
  radius: number
}

const GEAR: Record<GearId, () => Thing> = {
  // Części: 1 kierownica z przednim kołem, 2 przednie koło, 3 tylne
  hulajnoga: thing((c, joint) => {
    const deck = '#2f6fb5'
    c.slab([0, 4.6, -3], [6, 1.6, 21], deck, {r: 0.6})
    c.slab([0, 5.5, -3], [4.8, 0.4, 18], '#2b2f3a', {r: 0.15})
    c.slab([0, 3.4, -3], [4.4, 1.4, 15], DARK, {r: 0.4})
    c.as({neon: 0.5}, () => c.slab([0, 4.2, -13.8], [3.4, 0.9, 0.5], '#ff4a3a', {r: 0.1}))
    c.limb(
      [
        {p: [0, 5.4, 7], r: [1.8, 0.8]},
        {p: [0, 9, 10.4], r: [1.3, 0.9]}
      ],
      deck,
      {sides: 5}
    )
    joint([0, 9, 10.6])
    c.limb(
      [
        {p: [0, 3, 13], r: 1},
        {p: [0, 9, 11], r: 1.1},
        {p: [0, 28.4, 8.8], r: 0.9}
      ],
      STEEL,
      {sides: 6}
    )
    c.limb(
      [
        {p: [-8, 28.6, 8.4], r: 0.8},
        {p: [8, 28.6, 8.4], r: 0.8}
      ],
      DARK,
      {sides: 6}
    )
    c.pair(() =>
      c.limb(
        [
          {p: [5, 28.6, 8.4], r: 1.15},
          {p: [8.6, 28.6, 8.2], r: 1.15}
        ],
        RED,
        {sides: 6}
      )
    )
    c.slab([0, 28.8, 9.8], [3.4, 2.4, 1.6], DARK, {r: 0.4})
    c.as({neon: 0.7}, () => c.disc([0, 28.4, 10.8], [0, 0, 1], 0.95, 0.3, '#fff3c4', {sides: 8}))
    // Dzwonek i smutna chorągiewka z naklejką „do zwrotu”
    c.ball([-3.4, 29.8, 8.6], [1, 0.8, 1], GOLD, {sides: 6, rings: 3})
    joint([0, 2.6, 13.2])
    wheel(c, [0, 2.6, 13.2], 2.6, 1.8, STEEL, 3)
    joint([0, 2.6, -11.6])
    wheel(c, [0, 2.6, -11.6], 2.6, 1.8, STEEL, 3)
  }),
  // Części: 1 kierownica, 2 przednie koło, 3 tylne, 4 korby
  rower: thing((c, joint) => {
    const paint = '#2f9f6f'
    const tube = (a: P3, b: P3, r = 0.75, color = paint): void =>
      void c.limb(
        [
          {p: a, r},
          {p: b, r}
        ],
        color,
        {sides: 6}
      )
    tube([0, 7, -1], [0, 15, -5.4])
    tube([0, 15, -5.4], [0, 17, -6], 0.55, STEEL)
    tube([0, 7, -1], [0, 11, 8.6], 1)
    tube([0, 11, 8.6], [0, 17, 7.4], 1)
    c.pair(() => {
      tube([0.8, 7, -1], [1.3, 5.2, -11.6], 0.4)
      tube([0.7, 13, -4.6], [1.3, 5.2, -11.6], 0.35)
    })
    c.slab([0, 17.6, -6.4], [5, 1.4, 6.4], RUBBER, {r: 0.6, taper: 0.8})
    // Bagażnik z koszykiem na bułki
    c.slab([0, 11.6, -12.4], [4.4, 0.5, 8], DARK, {r: 0.1})
    c.slab([0, 14.4, -12.6], [6.6, 5, 7], '#b98a50', {r: 0.5, taper: 1.12, edge: '#8f6636'})
    for (const [x, z, t] of [
      [-1.4, -13.4, 0.3],
      [1, -12.2, -0.4],
      [0.2, -14, 0.1]
    ] as const)
      c.limb(
        [
          {p: [x, 15.4, z], r: 1},
          {p: [x + t * 4, 20, z - t * 2], r: 0.8}
        ],
        '#d99a4a',
        {sides: 6}
      )
    c.as({neon: 0.6}, () => c.disc([0, 11.4, -16.6], [0, 0, -1], 1, 0.3, '#ff4a3a', {sides: 6}))
    // Błotniki
    for (const [z, a0, a1] of [
      [-11.6, -1.3, 1.1],
      [12.4, -1.1, 1.3]
    ] as const)
      c.limb(
        Array.from({length: 6}, (_, i) => {
          const a = a0 + ((a1 - a0) * i) / 5
          return {p: [0, 5.2 + Math.cos(a) * 6.2, z + Math.sin(a) * 6.2] as P3, r: [1.3, 0.3] as const}
        }),
        paint,
        {sides: 4, up: [1, 0, 0], turn: Math.PI / 2}
      )
    joint([0, 17, 7.4])
    tube([0, 17, 7.4], [0, 22.6, 6.4], 0.6, STEEL)
    c.pair(() => {
      tube([0, 11, 8.6], [1.2, 5.2, 12.4], 0.45)
      c.limb(
        [
          {p: [0, 22.8, 6.4], r: 0.6},
          {p: [5, 23.6, 5.6], r: 0.6},
          {p: [7, 22.6, 1.8], r: 0.6}
        ],
        STEEL,
        {sides: 5}
      )
      c.limb(
        [
          {p: [6.6, 22.9, 3], r: 0.95},
          {p: [7.2, 22.5, 0], r: 0.95}
        ],
        '#7a4a30',
        {sides: 6}
      )
    })
    c.slab([0, 17.4, 9.6], [2.6, 2.6, 2.2], STEEL, {r: 0.5})
    c.as({neon: 0.75}, () => c.disc([0, 17.4, 10.9], [0, 0, 1], 1.1, 0.3, '#fff3c4', {sides: 8}))
    joint([0, 5.2, 12.4])
    wheel(c, [0, 5.2, 12.4], 5.2, 1.3, STEEL, 7)
    joint([0, 5.2, -11.6])
    wheel(c, [0, 5.2, -11.6], 5.2, 1.3, STEEL, 7)
    joint([0, 6, -1])
    c.disc([0.9, 6, -1], [1, 0, 0], 1.8, 0.25, STEEL, {sides: 8, bevel: 0.1})
    for (const s of [1, -1]) {
      c.limb(
        [
          {p: [1.8 * s, 6, -1], r: 0.4},
          {p: [2 * s, 6 + 3 * s, -1], r: 0.4}
        ],
        STEEL,
        {sides: 4}
      )
      c.slab([3.6 * s, 6 + 3 * s, -1], [3, 0.7, 1.8], RUBBER, {r: 0.2})
    }
  }),
  // Części: 1 kierownica, 2 silnik, 3 śmigło
  sanki: thing((c, joint) => {
    const wood = '#c98f4e'
    // Płozy zawijają się z przodu jak wąsy
    c.pair(() => {
      c.limb(
        [
          {p: [5.4, 0.7, -15], r: [0.8, 0.6]},
          {p: [5.4, 0.7, 10], r: [0.8, 0.6]},
          {p: [5.4, 2.6, 15], r: [0.8, 0.6]},
          {p: [5.4, 6.6, 16.6], r: [0.7, 0.6]},
          {p: [5.4, 8.6, 14], r: [0.6, 0.5]}
        ],
        STEEL,
        {sides: 5}
      )
      for (const z of [-11, -2, 7])
        c.limb(
          [
            {p: [5.4, 0.8, z], r: 0.55},
            {p: [4.8, 6.4, z], r: 0.55}
          ],
          DARK,
          {sides: 5}
        )
    })
    for (const x of [-4.6, -1.55, 1.55, 4.6]) c.slab([x, 7, -2.4], [2.7, 1.1, 25], x > 0 ? wood : shade(wood, 1.1), {r: 0.3})
    c.slab([0, 8.3, -4], [10, 1.7, 11], RED, {r: 0.7})
    // Silnik z kosiarki, bo z górki nie zawsze jest z górki
    joint([0, 9, -14])
    c.slab([0, 10, -13.6], [8, 5, 6], '#5d6674', {r: 0.8})
    for (const y of [9, 10.2, 11.4]) c.slab([0, y, -13.6], [8.6, 0.5, 6.6], STEEL, {r: 0.1})
    c.slab([0, 13.6, -13.4], [5.6, 2.4, 4.6], '#e8a42e', {r: 0.7})
    c.limb(
      [
        {p: [3.6, 10, -14], r: 0.8},
        {p: [6.6, 10.4, -15], r: 0.8},
        {p: [6.8, 14.4, -16.6], r: 1.05}
      ],
      DARK,
      {sides: 6}
    )
    joint([0, 10.6, -17.6])
    c.ball([0, 10.6, -17.6], [1.1, 1.1, 1.3], RED, {sides: 6, rings: 3})
    for (const s of [1, -1])
      c.limb(
        [
          {p: [0, 10.6 + s * 0.8, -17.6], r: [0.9, 0.3]},
          {p: [s * 0.4, 10.6 + s * 6.4, -17.6], r: [1.5, 0.3]}
        ],
        CREAM,
        {sides: 4, up: [1, 0, 0.5 * s]}
      )
    // Kierownica na sznurku
    c.bone(0)
    joint([0, 7.6, 9])
    c.limb(
      [
        {p: [0, 7.6, 9], r: 0.7},
        {p: [0, 18.6, 7], r: 0.6}
      ],
      DARK,
      {sides: 5}
    )
    c.limb(
      [
        {p: [-6.4, 19, 6.6], r: 0.7},
        {p: [6.4, 19, 6.6], r: 0.7}
      ],
      DARK,
      {sides: 6}
    )
    c.pair(() =>
      c.limb(
        [
          {p: [4, 19, 6.6], r: 1.05},
          {p: [7, 19, 6.6], r: 1.05}
        ],
        RED,
        {sides: 6}
      )
    )
    c.as({neon: 0.75}, () => c.disc([0, 17, 8.6], [0, 0.1, 1], 1.3, 0.4, '#fff3c4', {sides: 8}))
  }),
  // Części: 1 kierownica, 2 przednie koła, 3 tylne koła, 4 grzybek na kominie
  traktorek: thing((c, joint) => {
    const paint = '#d8452e'
    // Rama, maska i błotniki
    c.slab([0, 8, 3], [7, 4, 26], DARK, {r: 0.6})
    c.slab([0, 12.4, 11], [9.4, 7.4, 13], paint, {r: 1.4, taper: 0.88})
    c.slab([0, 11.6, 17.9], [7.4, 5.4, 0.8], '#2b2f3a', {r: 0.4})
    for (const y of [10.2, 11.8, 13.4]) c.slab([0, y, 18.3], [6.4, 0.5, 0.5], STEEL, {r: 0.1})
    c.as({neon: 0.75}, () => c.pair(() => c.disc([3.4, 14.6, 17.9], [0, 0, 1], 1, 0.4, '#fff3c4', {sides: 8})))
    c.pair(() => {
      c.slab([8.4, 14.8, -8], [4.8, 1.4, 14], paint, {r: 0.6})
      c.slab([8.4, 11.6, -14.6], [4.8, 6, 1.4], paint, {r: 0.5})
      c.slab([3.7, 9.8, 0], [3.4, 1, 8], '#4a5160', {r: 0.2})
    })
    // Siodełko z oparciem
    c.slab([0, 12.6, -8], [7.4, 2.4, 7.4], '#2b2630', {r: 0.9})
    c.slab([0, 17, -11.6], [7, 7, 1.8], '#2b2630', {r: 0.8, turn: [-0.12, 0, 0]})
    c.slab([0, 9.4, -7], [5, 5, 5], DARK, {r: 0.5})
    // Kosz na trawę z tyłu, a na nim rejestracja
    c.slab([0, 10, -17.4], [11, 8.4, 5], '#6fae48', {r: 0.8, taper: 1.08})
    c.slab([0, 9, -20.1], [5.4, 1.9, 0.4], CREAM, {r: 0.1})
    c.limb(
      [
        {p: [3, 15.6, 13], r: 0.8},
        {p: [3, 21.6, 13], r: 0.7}
      ],
      '#2b2f3a',
      {sides: 6}
    )
    joint([0, 16, 4])
    c.limb(
      [
        {p: [0, 14.6, 5.4], r: 0.6},
        {p: [0, 20.4, 1.4], r: 0.55}
      ],
      DARK,
      {sides: 5}
    )
    const ring = Array.from({length: 11}, (_, i) => {
      const a = (i / 10) * Math.PI * 2
      return {p: [Math.sin(a) * 4, 20.8 + Math.cos(a) * 3.2, 1.2 + Math.cos(a) * 2.4] as P3, r: 0.55}
    })
    c.limb(ring, RUBBER, {sides: 4, caps: 'brak', up: [1, 0, 0]})
    c.limb(
      [
        {p: [-3.8, 20.8, 1.2], r: 0.4},
        {p: [3.8, 20.8, 1.2], r: 0.4}
      ],
      STEEL,
      {sides: 4}
    )
    joint([0, 4.2, 12.4])
    c.pair(() => wheel(c, [6.6, 4.2, 12.4], 4.2, 3, GOLD, 5))
    joint([0, 7, -8])
    c.pair(() => {
      wheel(c, [8.6, 7, -8], 7, 4.2, GOLD, 6)
      // Bieżnik w jodełkę
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        c.slab([8.6, 7 + Math.cos(a) * 7, -8 + Math.sin(a) * 7], [4.2, 0.9, 1.2], RUBBER, {r: 0.1, turn: [a, 0, 0]})
      }
    })
    joint([3, 21.8, 11.8])
    c.slab([3, 22, 12.8], [2, 0.5, 2.2], STEEL, {r: 0.1})
  })
}

const RADIUS: Record<GearId, number> = {hulajnoga: 0.026, rower: 0.052, sanki: 0.05, traktorek: 0.07}
export const gearOf = (id: GearId): Gear => ({...GEAR[id](), radius: RADIUS[id]})

/** Obroty części pojazdu: `f` to przejechana droga w obrotach kół, `t` sekundy */
export function gearTurns(id: GearId, f: number, t: number, steer: number, speed: number): Turn[] {
  const jolt = Math.sin(t * 40) * 0.25
  switch (id) {
    case 'hulajnoga':
      return [{y: steer * 0.5}, {x: f}, {x: f}]
    case 'rower':
      return [{y: steer * 0.45}, {x: f}, {x: f}, {x: f * 0.42}]
    case 'sanki':
      return [{up: jolt, z: jolt * 0.06}, {z: t * (9 + speed * 26), up: jolt}, {y: steer * 0.5}]
    default:
      return [{z: -steer * 0.8}, {x: f * 1.66}, {x: f}, {x: -Math.abs(Math.sin(t * 17)) * (0.3 + speed * 0.7), up: jolt}]
  }
}

// --- Rekwizyty ---

const fan = (n: number, r: number, k = 1): P2[] =>
  Array.from({length: n}, (_, i): P2 => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r * k])

/** Wędka w dłoni; 1 = szczyt, od którego idzie żyłka, 2 = spławik */
export const rod = thing((c, joint) => {
  c.limb(
    [
      {p: [0, 0, -4], r: 0.95},
      {p: [0, 0, 4], r: 0.9}
    ],
    '#c98f4e',
    {sides: 6}
  )
  c.limb(
    [
      {p: [0, 0, 4], r: 0.55},
      {p: [0, 0.6, 26], r: 0.4},
      {p: [0, 0, 46], r: 0.22}
    ],
    '#7a4a30',
    {sides: 5}
  )
  c.ball([0, -1.6, 2.4], [0.9, 1.3, 1.3], STEEL, {sides: 7, rings: 4})
  c.limb(
    [
      {p: [0.8, -1.6, 2.4], r: 0.25},
      {p: [2, -1.6, 3.4], r: 0.35}
    ],
    DARK,
    {sides: 4}
  )
  joint([0, 0, 46])
  c.as({neon: 0.1}, () =>
    c.limb(
      [
        {p: [0, 0, 46], r: 0.14},
        {p: [0, -10, 46], r: 0.14}
      ],
      CREAM,
      {sides: 3, up: [0, 0, 1]}
    )
  )
})
export const bobber = thing(c => {
  c.ball([0, 0.6, 0], [1.5, 1.4, 1.5], CREAM, {sides: 7, rings: 4})
  c.stack(
    [
      {y: 0.8, x: 1.5, f: 1.5, b: 1.5},
      {y: 2.2, x: 1, f: 1, b: 1}
    ],
    7,
    RED,
    {tip: 2.8}
  )
  c.limb(
    [
      {p: [0, 2, 0], r: 0.25},
      {p: [0, 4.4, 0], r: 0.25}
    ],
    RED,
    {sides: 4}
  )
})
/** Ryba na haczyku: pokazuje się, gdy bierze */
export const fish = thing(c => {
  c.as({gloss: 0.7}, () => {
    c.ball([0, -3.4, 0], [1.1, 3.4, 1.9], '#7fa8b8', {sides: 7, rings: 5})
    c.plate(
      [
        [-1.6, 0],
        [1.6, 0],
        [2.4, -2.6],
        [0, -1.4],
        [-2.4, -2.6]
      ],
      [0, -6.2, 0],
      [0, 0, 1],
      [0, 1, 0],
      0.4,
      '#5d8496'
    )
    c.pair(() => c.disc([0.9, -1.6, 0.6], [1, 0, 0.3], 0.5, 0.15, '#ffffff', {sides: 6}))
    c.pair(() => c.disc([1.05, -1.6, 0.65], [1, 0, 0.3], 0.26, 0.15, RUBBER, {sides: 5}))
  })
})
/** Aparat przed oczami; 1 = błysk lampy */
export const camera = thing((c, joint) => {
  c.slab([0, 0, 0], [10, 6.4, 3.4], '#33303c', {r: 0.6})
  c.slab([0, 1.8, 0.2], [10.2, 1.8, 3.5], STEEL, {r: 0.4})
  c.slab([0, 3.9, 0], [3.6, 2, 2.8], STEEL, {r: 0.4, taper: 0.8})
  c.as({gloss: 0.9}, () => {
    c.limb(
      [
        {p: [0, -0.2, 1.4], r: 2.6},
        {p: [0, -0.2, 4.6], r: 2.3}
      ],
      '#1d1b24',
      {sides: 10}
    )
    c.disc([0, -0.2, 4.7], [0, 0, 1], 1.7, 0.2, '#5a7fc4', {sides: 10, dome: 0.3})
  })
  c.slab([3.4, 3.4, 0], [1.6, 0.9, 1.6], RED, {r: 0.2})
  joint([-3.6, 1.8, 2])
  c.as({neon: 1}, () => c.ball([-3.6, 1.9, 2.4], [3.4, 2.6, 0.9], '#ffffff', {sides: 8, rings: 4}))
})
export const phone = thing(c => {
  c.slab([0, 1.6, 0], [3, 5.4, 0.7], '#25222c', {r: 0.3})
  c.as({neon: 0.6}, () => c.slab([0, 1.7, -0.4], [2.5, 4.6, 0.1], '#bfe3ff', {r: 0.04}))
})
export const coffee = thing(c => {
  c.stack(
    [
      {y: -2, x: 1.3, f: 1.3, b: 1.3},
      {y: 3, x: 1.8, f: 1.8, b: 1.8}
    ],
    9,
    CREAM
  )
  c.stack(
    [
      {y: -0.8, x: 1.62, f: 1.62, b: 1.62},
      {y: 1.6, x: 1.86, f: 1.86, b: 1.86}
    ],
    9,
    '#a8602c'
  )
  c.stack(
    [
      {y: 3, x: 2.05, f: 2.05, b: 2.05},
      {y: 3.7, x: 1.9, f: 1.9, b: 1.9}
    ],
    9,
    '#4a2f24'
  )
})
export const paper = thing(c => {
  c.pair(() => {
    c.plate(
      [
        [0, -5],
        [7, -5],
        [7, 5],
        [0, 5]
      ],
      [0, 0, 0],
      [0.94, 0, 0.34],
      [0, 0.98, -0.18],
      0.3,
      '#efe9da'
    )
    // Druk z obu stron, bo z ulicy widać głównie okładkę
    for (const side of [1.5, 0.95])
      for (const y of [3, 1.4, 0.2, -1, -2.2, -3.4])
        c.slab([3.4, y, side - y * 0.18], [y > 2 ? 5 : 4.4, y > 2 ? 1.1 : 0.45, 0.2], y > 2 ? '#3a3744' : '#a9a498', {
          r: 0.03,
          turn: [0, -0.34, 0]
        })
  })
})
/** Parasole w pięciu kolorach, trzymane za rączkę */
export const umbrellas = [
  ['#d23a30', CREAM],
  ['#2f6fb5', '#7fb2e8'],
  ['#f0b52e', '#ffe08a'],
  ['#2f9f6f', '#a9dd9c'],
  ['#4a3f5c', '#7a6a94']
].map(([a, b]) =>
  thing(c => {
    c.limb(
      [
        {p: [0, -3, 0], r: 0.45},
        {p: [0, 33, 0], r: 0.35}
      ],
      DARK,
      {sides: 5, up: [0, 0, 1]}
    )
    c.limb(
      [
        {p: [0, -3, 0], r: 0.8},
        {p: [0.4, -5, 0], r: 0.75},
        {p: [1.8, -5.4, 0], r: 0.6}
      ],
      '#7a4a30',
      {sides: 5}
    )
    const n = 8
    const p = (i: number, r: number, y: number): P3 => [Math.sin((i / n) * Math.PI * 2) * r, y, Math.cos((i / n) * Math.PI * 2) * r]
    for (let i = 0; i < n; i++) {
      const color = i % 2 ? a! : b!
      const m = i + 0.5
      c.tri(p(i, 11, 31.4), p(i + 1, 11, 31.4), [0, 34.6, 0], color)
      c.quad(p(i, 18, 26.2), p(m, 17.2, 27), p(m, 10.8, 31.4), p(i, 11, 31.4), color)
      c.quad(p(m, 17.2, 27), p(i + 1, 18, 26.2), p(i + 1, 11, 31.4), p(m, 10.8, 31.4), color)
      c.quad(p(i + 1, 18, 26.2), p(i, 18, 26.2), p(i, 10.6, 30.8), p(i + 1, 10.6, 30.8), shade(color, 0.7))
      c.tri(p(i + 1, 10.6, 30.8), p(i, 10.6, 30.8), [0, 33.6, 0], shade(color, 0.7))
    }
    c.spike([0, 34.2, 0], [0, 37.4, 0], 0.7, DARK, 5)
  })
)
/** Walizki do siedzenia: brązowa z naklejkami, kraciasta na kółkach i pudło po bananach */
export const cases = [
  thing(c => {
    c.slab([0, 5.4, 0], [15, 10.8, 7.6], '#9a5f34', {r: 1})
    for (const x of [-4.6, 4.6]) c.slab([x, 5.4, 0], [1.4, 11.1, 7.9], '#5f3a22', {r: 0.3})
    c.limb(
      [
        {p: [-2.4, 10.8, 0], r: 0.5},
        {p: [-1.8, 12.4, 0], r: 0.5},
        {p: [1.8, 12.4, 0], r: 0.5},
        {p: [2.4, 10.8, 0], r: 0.5}
      ],
      '#5f3a22',
      {sides: 5}
    )
    c.disc([1.4, 6.6, 3.8], [0, 0, 1], 1.7, 0.15, '#3f9fc7', {sides: 7})
    c.slab([-1.6, 3.6, 3.85], [2.8, 1.9, 0.2], GOLD, {r: 0.05, turn: [0, 0, 0.3]})
  }),
  thing(c => {
    c.slab([0, 6.6, 0], [10.4, 11.8, 6.8], '#b8323a', {r: 1.2})
    for (const y of [3.4, 6.6, 9.8]) c.slab([0, y, 0], [10.7, 0.7, 7.1], '#7a1f2c', {r: 0.1})
    for (const x of [-2.6, 2.6]) c.slab([x, 6.6, 0], [0.7, 12, 7.1], '#efe0c0', {r: 0.1})
    c.pair(() => c.ball([4, 0.9, 0], [0.7, 1, 1], RUBBER, {sides: 7, rings: 3}))
    c.pair(() =>
      c.limb(
        [
          {p: [2.6, 12.4, -2], r: 0.35},
          {p: [2.6, 17.6, -2.6], r: 0.35},
          {p: [0, 17.6, -2.6], r: 0.45}
        ],
        STEEL,
        {sides: 4}
      )
    )
  }),
  thing(c => {
    c.slab([0, 5, 0], [14, 10, 10], '#c9a06a', {r: 0.3})
    c.slab([0, 9.2, 0], [14.4, 1.8, 10.4], '#d9b27c', {r: 0.2})
    c.slab([0, 5, 0], [1.6, 10.4, 10.3], '#e9d9b0', {r: 0.1})
    c.slab([4, 5, 5.05], [3.6, 2.2, 0.2], '#f2cf2e', {r: 0.05, turn: [0, 0, 0.2]})
  })
]
/** Właz, z którego wystaje kierowca albo pasażer */
export const hatch = thing(c => {
  const n = 10
  const ring = (r: number, y: number): P3[] => fan(n, r).map(([x, z]): P3 => [x, y, -z])
  c.loft(
    [ring(9.4, -4), ring(13, -3), ring(13, 1), ring(11.6, 2), ring(9.8, 2), ring(9.4, -4)],
    ['#5d6674', '#8d97a5', '#aeb6c2', '#c7ced8', '#2b2f3a'],
    {caps: 'brak'}
  )
  // Klapa odchylona do tyłu
  c.disc([0, 6.6, -15.4], [0, 0.45, 1], 10.8, 0.7, '#8d97a5', {sides: 10})
  c.disc([0, 6.4, -16], [0, -0.45, -1], 10.4, 0.5, '#5d6674', {sides: 10})
})

/** Miejsce zerwania: czerwona skórka i kość jak z kreskówki, zwrócone do góry */
export const stump = thing(c => {
  c.as({gloss: 0.7}, () => c.ball([0, -0.2, 0], [3.5, 1.2, 3.5], '#c8141f', {sides: 8, rings: 3}))
  c.limb(
    [
      {p: [0, 0, 0], r: 0.95},
      {p: [0, 3.2, 0], r: 0.85}
    ],
    '#f1e8d4',
    {sides: 6}
  )
  for (const x of [-0.85, 0.85]) c.ball([x, 3.6, 0], [1.15, 1.05, 1.1], '#fffaf0', {sides: 6, rings: 3})
})

/** Drobinki, które wyskakują i znikają: śnieżka, pomidor, chlapnięcia, łzy, nutki, Z-etki, gwiazdki */
export const BITS = {
  sniezka: thing(c => c.ball([0, 0, 0], [3, 2.9, 3], '#f4f8ff', {sides: 7, rings: 5})),
  pomidor: thing(c => {
    c.as({gloss: 0.6}, () => c.ball([0, 0, 0], [3.2, 2.7, 3.2], '#e0392c', {sides: 8, rings: 5}))
    for (let i = 0; i < 5; i++) c.spike([0, 2.4, 0], [Math.sin(i * 1.26) * 2.2, 2.9, Math.cos(i * 1.26) * 2.2], 0.6, '#4f8f3c', 3)
  }),
  snieg: thing(c => c.ball([0, 0, 0], [1.2, 1.1, 1.2], '#ffffff', {sides: 5, rings: 3})),
  sok: thing(c => c.as({gloss: 0.6}, () => c.ball([0, 0, 0], [1.2, 1, 1.2], '#d8322a', {sides: 5, rings: 3}))),
  plamaSniegu: thing(c => {
    c.stack(
      [
        {y: 0, x: 5.4, f: 4.6, b: 5},
        {y: 0.8, x: 4.2, f: 3.6, b: 4}
      ],
      8,
      '#f4f8ff',
      {tip: 1.4}
    )
    for (const [x, z] of [
      [6, 2],
      [-5.4, -3.6],
      [1, -6.4],
      [-3, 5.8]
    ] as const)
      c.disc([x, 0.2, z], [0, 1, 0], 1.4, 0.4, '#ffffff', {sides: 5})
  }),
  plamaSoku: thing(c => {
    c.as({gloss: 0.8}, () => {
      c.stack(
        [
          {y: 0, x: 5.6, f: 4.4, b: 5.2},
          {y: 0.4, x: 4.6, f: 3.6, b: 4.2}
        ],
        9,
        '#d8322a',
        {tip: 0.7}
      )
      for (const [x, z] of [
        [6.4, 2],
        [-5.8, -3.6],
        [1, -6.8],
        [-3, 6],
        [5, -4.6]
      ] as const)
        c.disc([x, 0.1, z], [0, 1, 0], 1.1, 0.3, '#d8322a', {sides: 6})
      for (const [x, z] of [
        [1, 1],
        [-2, -1],
        [2.4, -1.6]
      ] as const)
        c.disc([x, 0.6, z], [0, 1, 0], 0.4, 0.25, '#ffe3a0', {sides: 5})
    })
  }),
  lza: thing(c =>
    c.as({gloss: 0.95, neon: 0.1}, () =>
      c.ball([0, 0, 0], [0.8, 1, 0.8], '#7cc6f0', {sides: 6, rings: 3}).spike([0, 0.6, 0], [0, 2.4, 0], 0.55, '#a9defa', 5)
    )
  ),
  zet: thing(c =>
    c.as({neon: 0.35}, () => {
      c.slab([0, 2.2, 0], [4.6, 1.1, 1], '#ffffff', {r: 0.15})
      c.slab([0, -2.2, 0], [4.6, 1.1, 1], '#ffffff', {r: 0.15})
      c.limb(
        [
          {p: [1.6, 1.9, 0], r: 0.55},
          {p: [-1.6, -1.9, 0], r: 0.55}
        ],
        '#ffffff',
        {sides: 4}
      )
    })
  ),
  nuta: thing(c =>
    c.as({neon: 0.3}, () => {
      c.ball([-1, -2, 0], [1.6, 1.2, 0.8], GOLD, {sides: 7, rings: 3})
      c.slab([0.4, 0.8, 0], [0.7, 6, 0.6], GOLD, {r: 0.1})
      c.limb(
        [
          {p: [0.4, 3.6, 0], r: 0.6},
          {p: [2.8, 1.8, 0], r: 0.4}
        ],
        GOLD,
        {sides: 4}
      )
    })
  ),
  gwiazda: thing(c =>
    c.as({neon: 0.4}, () =>
      c.plate(
        Array.from({length: 10}, (_, i): P2 => {
          const a = (i / 10) * Math.PI * 2 + Math.PI / 2
          return [Math.cos(a) * (i % 2 ? 1 : 2.2), Math.sin(a) * (i % 2 ? 1 : 2.2)]
        }),
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        0.9,
        '#ffd84a'
      )
    )
  ),
  serce: thing(c =>
    c.as({neon: 0.25, gloss: 0.6}, () =>
      c.plate(
        [
          [0, -2.2],
          [2.2, 0.2],
          [1.8, 1.6],
          [0.8, 1.8],
          [0, 1],
          [-0.8, 1.8],
          [-1.8, 1.6],
          [-2.2, 0.2]
        ],
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        1,
        '#ef4a6a'
      )
    )
  ),
  /** Kropla po skoku do wody */
  kropla: thing(c => c.as({gloss: 0.95, neon: 0.12}, () => c.ball([0, 0, 0], [1.3, 1.5, 1.3], '#d3f1fb', {sides: 5, rings: 3}))),
  /** Kłębek kurzu spod nóg */
  kurz: thing(c => c.ball([0, 0, 0], [2.4, 2.1, 2.4], '#d9cbb0', {sides: 6, rings: 4}))
} as const
export type BitKind = keyof typeof BITS
