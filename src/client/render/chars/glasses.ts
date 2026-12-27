import type {GlassesId} from '../../../shared/characters.ts'
import {oval, type Rig} from './anatomy.ts'
import {B} from './bones.ts'
import {add3, type Clay, type P2, type P3, type Ring, ringAt, ringLoop, unit} from './clay.ts'

const BLACK = '#25212e'
const GOLD = '#eab13a'

/** Miejsce jednego szkła: środek przed okiem i kierunek, w który patrzy */
interface Lens {
  at: P3
  n: P3
  r: number
  u: P3
}

/** Rysuje w układzie szkła: płytka z obrysu, przodem do świata */
function lens(c: Clay, l: Lens, outline: readonly P2[], out: number, thick: number, color: string, edge?: string): void {
  c.plate(outline, add3(l.at, l.n, out), l.u, [0, 1, 0], thick, color, edge ? {edge} : {})
}

/** Sama oprawka: pierścień z krótkich prętów, przez środek widać oko */
function rim(c: Clay, l: Lens, r: number, thick: number, color: string, n = 10): void {
  const p = (i: number): P3 => {
    const a = (i / n) * Math.PI * 2
    return add3(add3(l.at, l.u, Math.cos(a) * r), [0, 1, 0], Math.sin(a) * r)
  }
  c.limb(
    Array.from({length: n + 1}, (_, i) => ({p: p(i), r: thick})),
    color,
    {sides: 4, caps: 'brak', up: l.n}
  )
}

const heart = (r: number): P2[] =>
  (
    [
      [0, -1.15],
      [0.75, -0.35],
      [1.15, 0.3],
      [0.95, 0.85],
      [0.5, 1],
      [0, 0.55],
      [-0.5, 1],
      [-0.95, 0.85],
      [-1.15, 0.3],
      [-0.75, -0.35]
    ] as const
  ).map(([x, y]): P2 => [x * r, y * r])
const star = (r: number): P2[] =>
  Array.from({length: 10}, (_, i): P2 => {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const q = i % 2 ? r * 0.52 : r
    return [Math.cos(a) * q, Math.sin(a) * q]
  })
const box = (w: number, h: number, cut: number): P2[] => [
  [-w + cut, -h],
  [w - cut, -h],
  [w, -h + cut],
  [w, h],
  [-w, h],
  [-w, -h + cut]
]

export function putGlasses(rig: Rig, id: GlassesId): void {
  if (id === 'brak') return
  const {c, eye} = rig
  c.bone(B.HEAD)
  const {x, y, r, side, back} = eye
  const n = unit([0.16, 0, 1])
  const l: Lens = {at: [x, y, eye.z + 1.5], n, r, u: unit([n[2], 0, -n[0]])}
  const mid = eye.z + 1.6

  /** Zauszniki od szkła do ucha */
  const arms = (color: string, thick = 0.4, up = 0.3): void =>
    c.pair(() =>
      c.limb(
        [
          {p: add3(l.at, l.u, r * 1.05), r: thick},
          {p: [side + 0.5, y + r * up, back + 5], r: thick},
          {p: [side + 0.3, y + r * up - 0.2, back - 1], r: thick}
        ],
        color,
        {sides: 4}
      )
    )
  const bridge = (color: string, thick = 0.45, up = 0.25): void =>
    void c.limb(
      [
        {p: add3(l.at, l.u, -r), r: thick},
        {p: [0, y + r * up, mid + 0.3], r: thick},
        {p: [-l.at[0] + l.u[0] * r, y, l.at[2] - l.u[2] * r], r: thick}
      ],
      color,
      {sides: 4}
    )
  const belt = (q: Ring, g: number): P3[] => ringLoop({...q, x: Math.max(q.x, side - 0.2)}, 12, g)
  /** Pasek dookoła głowy */
  const strap = (h: number, color: string, grow = 0.45, at = y): void => {
    const a = ringAt(c.skull, at - h / 2)
    const b = ringAt(c.skull, at + h / 2)
    c.loft([belt(a, grow - 0.6), belt(a, grow), belt(b, grow), belt(b, grow - 0.6)], color, {caps: 'brak'})
  }

  switch (id) {
    case 'lotnik': {
      strap(2.4, '#6b4630', 0.5)
      c.pair(() => {
        c.disc(add3(l.at, l.n, -0.9), l.n, r + 1.1, 1.3, '#8a5a3a', {sides: 10, bevel: 0.5})
        c.as({gloss: 0.7}, () => c.disc(add3(l.at, l.n, 0.6), l.n, r + 0.7, 0.6, GOLD, {sides: 10, bevel: 0.5}))
        c.as({gloss: 0.95}, () => {
          c.disc(add3(l.at, l.n, 1.2), l.n, r - 0.1, 0.3, '#6fb7c9', {sides: 10, bevel: 0.3, dome: 0.4})
          lens(
            c,
            l,
            [
              [-r * 0.5, r * 0.1],
              [-r * 0.2, r * 0.1],
              [r * 0.3, r * 0.6],
              [0, r * 0.62]
            ],
            1.75,
            0.1,
            '#e4f7fb'
          )
        })
      })
      bridge(GOLD, 0.7, 0)
      break
    }
    case 'sloneczne': {
      c.as({gloss: 0.95}, () =>
        c.pair(() => {
          lens(c, l, box(r * 1.12, r * 0.92, r * 0.5), 0.1, 0.9, BLACK)
          lens(
            c,
            l,
            [
              [-r * 0.7, -r * 0.1],
              [-r * 0.35, -r * 0.1],
              [r * 0.1, r * 0.6],
              [-r * 0.25, r * 0.6]
            ],
            0.62,
            0.1,
            '#6b7394'
          )
        })
      )
      c.pair(() => lens(c, {...l, at: add3(l.at, [0, r * 0.92, 0])}, box(r * 1.2, 0.5, 0.2), 0.2, 1.1, '#3a3446'))
      bridge(BLACK, 0.6, 0.7)
      arms(BLACK, 0.55, 0.6)
      break
    }
    case 'serca':
      c.pair(() => {
        lens(c, l, heart(r * 1.18), 0, 0.9, '#d93a6a')
        c.as({gloss: 0.9}, () => lens(c, l, heart(r * 0.86), 0.5, 0.4, '#ff8fb4'))
        c.as({gloss: 0.9}, () => lens(c, l, oval(-r * 0.36, r * 0.4, r * 0.2, r * 0.16, 6), 0.74, 0.1, '#ffe4ee'))
      })
      bridge('#d93a6a', 0.5)
      arms('#d93a6a')
      break
    case 'monokl':
      c.as({gloss: 0.8}, () => rim(c, l, r + 0.5, 0.42, GOLD, 12))
      c.as({gloss: 0.9}, () =>
        lens(
          c,
          l,
          [
            [-r * 0.55, r * 0.35],
            [-r * 0.25, r * 0.35],
            [r * 0.15, r * 0.8],
            [-r * 0.15, r * 0.8]
          ],
          0.2,
          0.1,
          '#f2fbff'
        )
      )
      // Łańcuszek opada na pierś
      for (let i = 0; i < 9; i++) {
        const t = i / 8
        c.bone(t < 0.6 ? B.HEAD : B.CHEST).ball(
          [
            x + r + 0.6 + Math.sin(t * 3) * 1.6,
            y - r * 0.4 - t * (y - rig.wear.high + 1.5),
            l.at[2] - t * (l.at[2] - ringAt(rig.torso, rig.wear.high - 2).f - 0.8)
          ],
          [0.42, 0.55, 0.42],
          GOLD,
          {sides: 4, rings: 3}
        )
      }
      break
    case 'babcia':
      c.pair(() => {
        c.as({gloss: 0.6}, () => rim(c, l, r + 0.7, 0.55, '#b5563c', 9))
        // Kocie rogi oprawki
        c.spike(add3(add3(l.at, l.u, r * 0.8), [0, r * 0.6, 0]), add3(add3(l.at, l.u, r * 1.7), [0, r * 1.45, 0]), 0.8, '#b5563c', 4)
        c.as({gloss: 0.8}, () =>
          c.ball(add3(add3(l.at, l.u, r * 1.36), [0, r * 1.05, 0.4]), [0.5, 0.5, 0.4], '#ffe9a8', {sides: 5, rings: 3})
        )
      })
      bridge('#b5563c', 0.45)
      arms('#b5563c')
      // Sznureczek z koralików
      c.pair(() => {
        for (let i = 0; i < 5; i++)
          c.ball([side + 0.8 - i * 0.5, y - 1.4 - i * 1.5, back - 1 - i * 0.6], [0.5, 0.5, 0.5], i % 2 ? GOLD : '#d8dbe6', {
            sides: 5,
            rings: 3
          })
      })
      break
    case 'opaska': {
      strap(1.1, BLACK, 0.5, y + r * 0.5)
      c.disc(add3(l.at, l.n, -0.7), l.n, [r + 0.9, r + 0.7], 1, BLACK, {sides: 8, bevel: 0.7})
      c.plate(oval(0, 0.2, 0.75, 0.75, 6), add3(l.at, l.n, 0.5), l.u, [0, 1, 0], 0.4, '#f7f5ee')
      for (const t of [0.78, -0.78]) {
        const made = c.part(() => c.slab([0, 0, 0], [2.6, 0.45, 0.3], '#f7f5ee', {r: 0.1}))
        c.move(made, add3(add3(l.at, l.n, 0.5), [0, -0.7, 0]), [0, 0, t])
      }
      break
    }
    case 'kino': {
      c.pair(() => {
        lens(c, l, box(r * 1.3, r * 1.02, 0.2), 0, 0.5, '#f7f5ee')
      })
      c.slab([0, y + r * 0.35, mid], [x * 0.9, r * 1.1, 0.5], '#f7f5ee', {r: 0.1})
      // Lewe czerwone, prawe niebieskie: tu odbicie zepsułoby żart
      c.as({neon: 0.2, gloss: 0.6}, () => {
        lens(c, l, box(r * 0.98, r * 0.68, 0.2), 0.32, 0.2, '#e5352e')
        lens(
          c,
          {...l, at: [-l.at[0], l.at[1], l.at[2]], n: [-n[0], 0, n[2]], u: [l.u[0], 0, -l.u[2]]},
          box(r * 0.98, r * 0.68, 0.2),
          0.32,
          0.2,
          '#1fb6e0'
        )
      })
      arms('#f7f5ee', 0.6, 0.4)
      break
    }
    case 'gwiazdy':
      c.pair(() => {
        c.as({gloss: 0.8}, () => lens(c, l, star(r * 1.55), 0, 0.9, GOLD))
        c.as({gloss: 0.95, neon: 0.12}, () => lens(c, l, star(r * 1.1), 0.5, 0.4, '#8f5be0'))
        c.as({neon: 0.3}, () =>
          lens(
            c,
            l,
            [
              [-0.35, -0.35],
              [0.35, -0.35],
              [0.35, 0.35],
              [-0.35, 0.35]
            ],
            0.8,
            0.1,
            '#ffffff'
          )
        )
      })
      bridge(GOLD, 0.5, 0)
      arms(GOLD)
      break
    case 'nurek': {
      strap(2, '#1f6a9c', 0.5)
      const w = x + r * 1.15
      c.slab([0, y, mid - 0.6], [w * 2, r * 2.5, 2.6], '#f0b52e', {r: 1.1})
      c.as({gloss: 0.95}, () => {
        c.slab([0, y + 0.1, mid + 0.7], [w * 2 - 2, r * 2.5 - 2, 0.8], '#8fd4ea', {r: 0.9})
        c.slab([-w * 0.45, y + r * 0.4, mid + 1.15], [2.4, r * 0.7, 0.1], '#e9fbff', {r: 0.04, turn: [0, 0, -0.5]})
      })
      // Fajka sterczy z boku nad głowę
      c.limb(
        [
          {p: [side + 0.8, y - r * 2, back + 6], r: 0.9},
          {p: [side + 2, y - r, back + 2], r: 0.9},
          {p: [side + 2.2, y + 8, back + 0.6], r: 0.9},
          {p: [side + 2.2, y + 13, back + 0.4], r: 0.9}
        ],
        ['#1f6a9c', '#1f6a9c', '#e8492e'],
        {sides: 6}
      )
      break
    }
    case 'drzemka': {
      const w = x + r * 1.2
      strap(1.4, '#5a4a86', 0.5)
      c.slab([0, y, mid - 0.5], [w * 2, r * 2.1, 1.8], '#7a67b8', {r: 1})
      c.slab([0, y - r * 0.85, mid - 0.4], [3, 1.6, 2.2], '#7a67b8', {r: 0.5})
      c.pair(() => {
        c.stripe(
          [-1, -0.5, 0, 0.5, 1].map((k): P3 => [x + k * r * 0.8, y - 0.2 - (1 - k * k) * r * 0.45, mid + 0.5]),
          0.36,
          '#f7f5ee'
        )
        for (const k of [-0.7, 0, 0.7])
          c.stripe(
            [
              [x + k * r * 0.8, y - 0.4 - (1 - k * k) * r * 0.45, mid + 0.5],
              [x + k * r * 1.15, y - 1.4 - (1 - k * k) * r * 0.45, mid + 0.5]
            ],
            0.3,
            '#f7f5ee'
          )
      })
      break
    }
  }
}
