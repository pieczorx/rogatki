import type {GearId} from '../../../shared/characters.ts'
import {Shape, shade} from '../kit.ts'
import type {Clay, P3} from './clay.ts'
import {CREAM, DARK, GOLD, type Joints, type Maker, RED, RUBBER, STEEL, type Thing, thing, type Turn, wheel} from './things.ts'

// Osobiste pojazdy. Ten sam model jedzie pod postacią, stoi na wystawie salonu i pozuje do obrazka w panelu.
// Jak się na nich siedzi, mówi `SEATS` w moves.ts.

/** Ile razy wolniej od kół kręcą się korby, a z nimi nogi */
export const CRANK = 2.4

/** Tak daleko od osi ciała wyrzeźbione są rolki; na postaci przesuwają się pod jej stopy */
export const SKATE = 4.6

const tube = (c: Clay, a: P3, b: P3, r: number, color: string, sides = 6): void =>
  void c.limb(
    [
      {p: a, r},
      {p: b, r}
    ],
    color,
    {sides}
  )

const lampka = (c: Clay, at: P3, r: number, dir: 1 | -1 = 1): void =>
  void c.as({neon: dir > 0 ? 0.75 : 0.6}, () => c.disc(at, [0, 0, dir], r, 0.3, dir > 0 ? '#fff3c4' : '#ff4a3a', {sides: 8}))

/** Łuk nad kołem o środku (y, z); `x` różny od zera przesuwa go w bok */
const blotnik = (c: Clay, y: number, z: number, r: number, color: string, x = 0, half = 1.4): void =>
  void c.limb(
    Array.from({length: 6}, (_, i) => {
      const a = -1.25 + (2.4 * i) / 5
      return {p: [x, y + Math.cos(a) * r, z + Math.sin(a) * r] as P3, r: [half, 0.35] as const}
    }),
    color,
    {sides: 4, up: [1, 0, 0], turn: Math.PI / 2}
  )

/** Wygięta kierownica roweru z rączkami; każdy rower ma ją w tym samym miejscu, więc i łapy sięgają tak samo */
const kierownik = (c: Clay, grip: string): void =>
  void c.pair(() => {
    c.limb(
      [
        {p: [0, 21.8, 6.4], r: 0.6},
        {p: [5, 22.6, 6.4], r: 0.6},
        {p: [7.5, 21.6, 3], r: 0.6}
      ],
      STEEL,
      {sides: 5}
    )
    tube(c, [7, 21.9, 5.2], [7.8, 21.5, 2.2], 0.95, grip)
  })

/** Podnóżek na poprzeczce */
const podnozek = (c: Clay, [x, y, z]: P3): void =>
  void c.pair(() => {
    tube(c, [x * 0.3, y - 0.5, z], [x, y - 0.5, z], 0.5, STEEL, 4)
    c.slab([x, y - 0.4, z], [3.6, 0.8, 2.6], RUBBER, {r: 0.2})
  })

const korby = (c: Clay, joint: Joints, at: P3, x = 1.8, long = 2): void => {
  joint(at)
  c.disc([x * 0.5, at[1], at[2]], [1, 0, 0], 1.8, 0.25, STEEL, {sides: 8, bevel: 0.1})
  for (const s of [1, -1]) {
    tube(c, [x * s, at[1], at[2]], [(x + 0.2) * s, at[1] + long * s, at[2]], 0.4, STEEL, 4)
    c.slab([(x + 1.8) * s, at[1] + long * s, at[2]], [3, 0.7, 1.8], RUBBER, {r: 0.2})
  }
}

/** Gruba opona z klockami, taka, po której zostaje rolnikowi płacz */
const kostka = (c: Clay, at: P3, r: number, wide: number): void => {
  wheel(c, at, r, wide, STEEL, 4)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    c.slab([at[0], at[1] + Math.cos(a) * r, at[2] + Math.sin(a) * r], [wide, 0.9, 1.3], RUBBER, {r: 0.1, turn: [a, 0, 0]})
  }
}

const GEAR: Record<GearId, Maker> = {
  // --- Pierwsze cztery ---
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
    tube([0, 7, 1.4], [0, 12.6, -5])
    tube([0, 12.6, -5], [0, 14.2, -5.8], 0.55, STEEL)
    tube([0, 7, 1.4], [0, 11, 8.6], 1)
    tube([0, 11, 8.6], [0, 17, 7.4], 1)
    c.pair(() => {
      tube([0.8, 7, 1.4], [1.3, 5.2, -11.6], 0.4)
      tube([0.7, 11.4, -4.2], [1.3, 5.2, -11.6], 0.35)
    })
    c.slab([0, 14.6, -6.2], [5, 1.4, 6.4], RUBBER, {r: 0.6, taper: 0.8})
    // Bagażnik z koszykiem na bułki
    c.slab([0, 11.2, -13.4], [4.4, 0.5, 8], DARK, {r: 0.1})
    c.slab([0, 13.6, -14.8], [6.6, 4.4, 6], '#b98a50', {r: 0.5, taper: 1.12, edge: '#8f6636'})
    for (const [x, z, t] of [
      [-1.4, -15.2, 0.3],
      [1, -14, -0.4],
      [0.2, -15.8, 0.1]
    ] as const)
      c.limb(
        [
          {p: [x, 14.4, z], r: 1},
          {p: [x + t * 4, 18.6, z - 1 - t * 2], r: 0.8}
        ],
        '#d99a4a',
        {sides: 6}
      )
    c.as({neon: 0.6}, () => c.disc([0, 11, -17.6], [0, 0, -1], 1, 0.3, '#ff4a3a', {sides: 6}))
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
    tube([0, 17, 7.4], [0, 21.8, 6.4], 0.6, STEEL)
    c.pair(() => tube([0, 11, 8.6], [1.2, 5.2, 12.4], 0.45))
    kierownik(c, '#7a4a30')
    c.slab([0, 17.4, 9.6], [2.6, 2.6, 2.2], STEEL, {r: 0.5})
    c.as({neon: 0.75}, () => c.disc([0, 17.4, 10.9], [0, 0, 1], 1.1, 0.3, '#fff3c4', {sides: 8}))
    joint([0, 5.2, 12.4])
    wheel(c, [0, 5.2, 12.4], 5.2, 1.3, STEEL, 7)
    joint([0, 5.2, -11.6])
    wheel(c, [0, 5.2, -11.6], 5.2, 1.3, STEEL, 7)
    korby(c, joint, [0, 7, 1.4])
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
      c.slab([5.4, 8.4, 3], [7, 1, 8], '#4a5160', {r: 0.2})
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
    joint([0, 20.8, 5.2])
    c.limb(
      [
        {p: [0, 15, 8.6], r: 0.6},
        {p: [0, 20.4, 5.4], r: 0.55}
      ],
      DARK,
      {sides: 5}
    )
    const ring = Array.from({length: 11}, (_, i) => {
      const a = (i / 10) * Math.PI * 2
      return {p: [Math.sin(a) * 4, 20.8 + Math.cos(a) * 3.2, 5.2 + Math.cos(a) * 2.4] as P3, r: 0.55}
    })
    c.limb(ring, RUBBER, {sides: 4, caps: 'brak', up: [1, 0, 0]})
    c.limb(
      [
        {p: [-3.8, 20.8, 5.2], r: 0.4},
        {p: [3.8, 20.8, 5.2], r: 0.4}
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
  }),

  // --- Nowe ---

  // Kości 1 i 2 to stopy postaci: rolki rysuje się na nich, a nie pod całą postacią (actor.ts)
  rolki: thing((c, joint) => {
    for (const s of [1, -1]) {
      joint([0, 0, 0])
      const x = s * SKATE
      // But zakrywa całą stopę i kostkę, bo boso w rolkach nikt nie dojechał daleko
      c.slab([x, 1.4, 1.6], [6, 3.4, 12], '#e85a8a', {r: 1.2, taper: 0.9})
      c.slab([x, 4.4, -1.4], [6.2, 5.6, 6], '#e85a8a', {r: 1.2, taper: 0.96})
      c.slab([x, 3, 3.4], [6.3, 1.1, 2], CREAM, {r: 0.3})
      c.slab([x, -0.2, 1.6], [6.2, 0.7, 12.2], '#8f2f52', {r: 0.2})
      c.slab([x, -1.2, 1.4], [1.8, 1.8, 10.6], STEEL, {r: 0.3})
      for (const z of [-2.8, 0, 2.8, 5.6])
        c.limb(
          [
            {p: [x - 0.75, -1.9, z], r: 1.45},
            {p: [x + 0.75, -1.9, z], r: 1.45}
          ],
          z % 5.6 ? '#4fe0c0' : '#f4d35e',
          {sides: 7}
        )
      // Hamulec, którego nikt nie używa
      c.slab([x, -1.2, -5], [2, 2.2, 1.6], RUBBER, {r: 0.4})
    }
  }),

  // Części: 1 przednie kółka, 2 tylne
  deskorolka: thing((c, joint) => {
    const wood = '#d9a05a'
    c.slab([0, 3.7, 0], [7.4, 0.9, 21], wood, {r: 0.3})
    c.slab([0, 4.25, 0], [7, 0.3, 20.6], '#2b2f3a', {r: 0.1})
    for (const s of [1, -1]) {
      c.slab([0, 4.5, s * 12.2], [6.8, 0.9, 4.8], wood, {r: 0.3, turn: [-s * 0.34, 0, 0], taper: 0.9})
      c.slab([0, 5.05, s * 12.1], [6.3, 0.3, 4.4], '#2b2f3a', {r: 0.1, turn: [-s * 0.34, 0, 0], taper: 0.9})
      c.slab([0, 2.6, s * 7.4], [5.6, 1, 1.4], STEEL, {r: 0.3})
    }
    // Naklejki na spodzie i tak nikt nie zobaczy, więc pasek jest na boku
    c.pair(() => c.slab([3.75, 3.7, 0], [0.2, 0.5, 18], '#e8432e', {r: 0.05}))
    for (const s of [1, -1]) {
      joint([0, 1.7, s * 7.4])
      c.pair(() =>
        c.limb(
          [
            {p: [2.1, 1.7, s * 7.4], r: 1.7},
            {p: [3.9, 1.7, s * 7.4], r: 1.7}
          ],
          '#4fc0e0',
          {sides: 7}
        )
      )
    }
  }),

  // Części: 1 koło, 2 korby
  monocykl: thing((c, joint) => {
    const paint = '#8f3fa0'
    c.pair(() => {
      tube(c, [2, 6.6, 0], [1.6, 13.9, 0], 0.7, paint)
      c.ball([2, 6.6, 0], [0.9, 1.2, 1.2], STEEL, {sides: 6, rings: 3})
    })
    c.slab([0, 14.2, 0], [4.6, 1.4, 2.4], paint, {r: 0.6})
    tube(c, [0, 14.2, 0], [0, 15.6, -0.2], 0.8, STEEL)
    // Siodełko w kształcie banana, bo i tak nic już nie jest poważne
    c.limb(
      [
        {p: [0, 17.1, -4.4], r: [1.8, 0.8]},
        {p: [0, 15.9, -0.8], r: [2.2, 1]},
        {p: [0, 16.6, 3.6], r: [1.2, 0.9]}
      ],
      '#f4cf2e',
      {sides: 6}
    )
    // Klakson z cyrku, dla tych z tyłu
    c.ball([0, 14.4, -2.6], [1.2, 1.2, 1.2], RED, {sides: 6, rings: 4})
    c.spike([0, 14, -7.4], [0, 14.4, -2.8], 1.6, GOLD, 7)
    joint([0, 6.6, 0])
    wheel(c, [0, 6.6, 0], 6.6, 1.9, STEEL, 9)
    korby(c, joint, [0, 6.6, 0], 2.6, 1.8)
  }),

  // Części: 1 kierownica, 2 przednie koło, 3 tylne, 4 korby
  miejski: thing((c, joint) => {
    const paint = '#e8702a'
    // Rama opuszczona tak nisko, że wsiada się w sukience i w zbroi
    c.limb(
      [
        {p: [0, 12.8, -5.4], r: 1},
        {p: [0, 7.2, 0], r: 1.2},
        {p: [0, 6.8, 3.6], r: 1.4},
        {p: [0, 10, 7.4], r: 1.4},
        {p: [0, 17, 7.6], r: 1.1}
      ],
      paint,
      {sides: 6}
    )
    c.pair(() => tube(c, [0.8, 7, 1.4], [1.4, 5.4, -11.8], 0.5, paint))
    c.slab([1.9, 6.6, -4.6], [0.8, 2.8, 13], CREAM, {r: 0.4})
    c.slab([0, 14.6, -6.2], [5.6, 1.6, 6.8], '#2b2f3a', {r: 0.7, taper: 0.8})
    // Reklama na tylnym kole płaci za cały rower
    c.pair(() => c.disc([1, 6.4, -12.6], [1, 0, 0], [5, 4.4], 0.35, '#3f8fd0', {sides: 7, edge: CREAM}))
    c.slab([0, 12.2, -13.4], [5, 0.6, 8], '#2b2f3a', {r: 0.1})
    blotnik(c, 5.4, -11.8, 6.5, paint)
    blotnik(c, 5.4, 12.6, 6.5, paint)
    lampka(c, [0, 11, -18.4], 1, -1)
    joint([0, 17, 7.4])
    tube(c, [0, 17, 7.4], [0, 21.8, 6.4], 0.7, STEEL)
    c.pair(() => tube(c, [0.5, 11, 8.6], [1.3, 5.4, 12.6], 0.5, paint))
    kierownik(c, '#2b2f3a')
    // Kosz, a w nim ktoś, kto nie płacił za przejazd
    c.slab([0, 16, 14.4], [9, 6.4, 7], '#3a3f4c', {r: 0.7, taper: 1.14, edge: '#23262f'})
    c.ball([0, 21, 14.6], [2.7, 2.4, 2.4], '#e8973a', {sides: 7, rings: 5})
    c.pair(() => c.spike([1.5, 22.4, 14.6], [2.2, 25.2, 14.4], 1, '#d9822a', 4))
    c.pair(() => c.ball([1, 21.6, 16.7], [0.45, 0.55, 0.3], '#23262f', {sides: 5, rings: 3}))
    lampka(c, [0, 12.4, 13], 1.1)
    joint([0, 5.4, 12.6])
    wheel(c, [0, 5.4, 12.6], 5.4, 1.6, STEEL, 6)
    joint([0, 5.4, -11.8])
    wheel(c, [0, 5.4, -11.8], 5.4, 1.6, STEEL, 6)
    korby(c, joint, [0, 7, 1.4])
  }),

  // Części: 1 kierownica, 2 przednie koło, 3 tylne, 4 korby
  kolarka: thing((c, joint) => {
    const [paint, dark] = ['#d8322a', '#23262f']
    tube(c, [0, 7.4, 0.8], [0, 13.4, -5], 0.9, dark)
    tube(c, [0, 13.4, -5], [0, 15.6, -6.4], 0.55, STEEL)
    tube(c, [0, 7.4, 0.8], [0, 13, 8.2], 1.3, paint)
    tube(c, [0, 13.4, -4.8], [0, 15, 7.6], 0.9, CREAM)
    tube(c, [0, 12.6, 8.3], [0, 16.4, 7.4], 1.2, paint)
    c.pair(() => {
      tube(c, [0.8, 7.4, 0.8], [1.2, 6.4, -12], 0.45, paint)
      tube(c, [0.6, 12.8, -4.8], [1.2, 6.4, -12], 0.4, dark)
    })
    c.slab([0, 16.2, -6.6], [3.4, 0.9, 7.6], dark, {r: 0.4, taper: 0.7})
    // Bidon z napisem, że w środku jest woda
    c.limb(
      [
        {p: [0, 10.2, 2], r: 1.2},
        {p: [0, 13, 5.4], r: 1.2}
      ],
      '#f4d35e',
      {sides: 6}
    )
    c.slab([0, 12.6, -8], [3.6, 3.2, 0.4], CREAM, {r: 0.1, turn: [-0.3, 0, 0]})
    joint([0, 16, 7.4])
    c.pair(() => {
      tube(c, [0.4, 12.6, 8.5], [1, 6.4, 13.2], 0.5, dark)
      c.limb(
        [
          {p: [0, 18, 8.4], r: 0.6},
          {p: [5.6, 18, 8.2], r: 0.65},
          {p: [6, 17.8, 11.4], r: 0.75},
          {p: [6, 15, 12.4], r: 0.8},
          {p: [6, 13.6, 10], r: 0.8}
        ],
        dark,
        {sides: 5}
      )
      c.slab([6, 18.4, 12.2], [0.9, 2.4, 1.2], STEEL, {r: 0.3})
    })
    tube(c, [0, 16, 7.4], [0, 18, 8.4], 0.8, dark)
    joint([0, 6.4, 13.2])
    wheel(c, [0, 6.4, 13.2], 6.4, 1.1, CREAM, 4, dark)
    joint([0, 6.4, -12])
    wheel(c, [0, 6.4, -12], 6.4, 1.1, CREAM, 4, dark)
    korby(c, joint, [0, 7.4, 0.8], 1.8, 2.2)
  }),

  // Części: 1 kierownica, 2 przednie koło, 3 tylne, 4 korby; drugie korby stoją, bo pasażer odpoczywa
  tandem: thing((c, joint) => {
    const paint = '#3f7fc0'
    tube(c, [0, 7, 1.4], [0, 12.6, -5], 0.9, paint)
    tube(c, [0, 7, 1.4], [0, 12.4, 13], 1.1, paint)
    tube(c, [0, 11.8, -4], [0, 14.4, 12.6], 0.8, CREAM)
    tube(c, [0, 7, 1.4], [0, 7, -13], 1.1, paint)
    tube(c, [0, 7, -13], [0, 12.6, -18.4], 0.9, paint)
    tube(c, [0, 7.4, -12.4], [0, 11.6, -4.4], 0.8, paint)
    tube(c, [0, 11.6, -17.4], [0, 11.6, -4.4], 0.7, CREAM)
    c.pair(() => tube(c, [0.8, 7, -13], [1.3, 5.4, -22], 0.5, paint))
    c.pair(() => tube(c, [0.7, 11.2, -17.8], [1.3, 5.4, -22], 0.4, paint))
    for (const z of [-5.8, -19.2]) {
      tube(c, [0, 12.2, z + 0.8], [0, 14, z], 0.55, STEEL)
      c.slab([0, 14.6, z - 0.4], [5, 1.4, 6.2], '#7a4a30', {r: 0.6, taper: 0.8})
    }
    // Druga kierownica trzyma się ramy za plecami pierwszego
    tube(c, [0, 11.6, -10], [0, 17, -13.4], 0.5, STEEL)
    tube(c, [-5, 17.4, -13.6], [5, 17.4, -13.6], 0.6, STEEL)
    // Krasnal: waży tyle co nic i tyle samo pomaga
    c.ball([0, 18.6, -19.4], [4, 4.6, 3.6], '#2f8a5c', {sides: 8, rings: 5})
    c.ball([0, 24.8, -19], [2.9, 2.8, 2.7], '#f2c9a2', {sides: 8, rings: 5})
    c.ball([0, 23, -17.4], [2.5, 3, 1.6], '#f7f5ee', {sides: 7, rings: 4})
    c.ball([0, 25, -16.2], [0.7, 0.7, 0.7], '#e89a80', {sides: 5, rings: 3})
    c.spike([0, 26, -19.2], [0, 34.6, -20.4], 3.3, RED, 8)
    c.pair(() => {
      c.ball([1.1, 25.6, -16.7], [0.4, 0.5, 0.3], '#23262f', {sides: 5, rings: 3})
      tube(c, [3.4, 20.4, -18.6], [4, 17.8, -14], 1, '#2f8a5c')
      tube(c, [2, 15.6, -17.4], [2.8, 10.4, -13.6], 1.3, '#4a5160')
      c.slab([3, 9.6, -12.6], [2.2, 1.8, 4], '#2b2f3a', {r: 0.6})
    })
    c.disc([0.9, 7, -13], [1, 0, 0], 1.8, 0.25, STEEL, {sides: 8, bevel: 0.1})
    joint([0, 15.4, 12.8])
    tube(c, [0, 14, 13], [0, 21.8, 6.4], 0.7, STEEL)
    c.pair(() => tube(c, [0.4, 13, 13], [1.2, 5.4, 18], 0.5, paint))
    kierownik(c, '#7a4a30')
    lampka(c, [0, 17.4, 13.4], 1.1)
    joint([0, 5.4, 18])
    wheel(c, [0, 5.4, 18], 5.4, 1.3, STEEL, 7)
    joint([0, 5.4, -22])
    wheel(c, [0, 5.4, -22], 5.4, 1.3, STEEL, 7)
    korby(c, joint, [0, 7, 1.4])
  }),

  // Części: 1 kierownica, 2 przednie koło, 3 tylne koła, 4 korby
  riksza: thing((c, joint) => {
    const [paint, cloth] = ['#c8322e', '#f0b52e']
    tube(c, [0, 7, 1.4], [0, 12.6, -5], 0.9, paint)
    tube(c, [0, 7, 1.4], [0, 13, 11.4], 1.2, paint)
    tube(c, [0, 7.4, 1], [0, 8, -12], 1.1, paint)
    tube(c, [0, 12.6, -5], [0, 14.2, -5.6], 0.55, STEEL)
    c.slab([0, 14.6, -6], [5, 1.4, 6], RUBBER, {r: 0.6, taper: 0.8})
    // Kanapa dla dwojga, którym się nie spieszy
    c.slab([0, 8.6, -20], [17, 1.6, 15], paint, {r: 0.5})
    c.slab([0, 11.4, -20.6], [15, 4, 9.6], '#7a2330', {r: 1.4})
    c.slab([0, 18, -25.6], [15, 11, 2.6], '#7a2330', {r: 1.2, turn: [-0.14, 0, 0]})
    c.pair(() => {
      c.slab([8, 13, -20], [1.4, 9, 12], paint, {r: 0.6})
      c.slab([8, 17.8, -20], [2, 0.9, 12.6], GOLD, {r: 0.3})
      tube(c, [7.8, 9, -26], [7.8, 36, -26.6], 0.55, GOLD)
      tube(c, [7.8, 9, -14], [7.8, 36, -13.4], 0.55, GOLD)
    })
    // Baldachim z frędzlami
    for (let i = 0; i < 6; i++)
      c.slab([-7.5 + i * 3, 37 + (i === 2 || i === 3 ? 0.7 : i === 1 || i === 4 ? 0.4 : 0), -20], [3.05, 1.4, 17], i % 2 ? CREAM : paint, {
        r: 0.2
      })
    for (let i = 0; i < 6; i++) c.slab([-7.5 + i * 3, 35.6, -11.6], [2.2, 1.6, 0.4], i % 2 ? paint : cloth, {r: 0.1})
    c.as({neon: 0.75}, () => c.pair(() => c.ball([8.6, 33.4, -11.8], [1.5, 1.8, 1.5], '#ff8a3a', {sides: 7, rings: 5})))
    lampka(c, [0, 10, -28.4], 1.1, -1)
    joint([0, 15.4, 11])
    tube(c, [0, 12.6, 11.6], [0, 21.8, 6.4], 0.8, STEEL)
    c.pair(() => tube(c, [0.5, 12.6, 11.6], [1.4, 5.6, 16.4], 0.6, paint))
    kierownik(c, '#7a4a30')
    lampka(c, [0, 16, 12.6], 1.4)
    joint([0, 5.6, 16.4])
    wheel(c, [0, 5.6, 16.4], 5.6, 1.5, STEEL, 7)
    joint([0, 6.6, -20])
    c.pair(() => wheel(c, [10.4, 6.6, -20], 6.6, 1.5, GOLD, 8))
    korby(c, joint, [0, 7, 1.4])
  }),

  // Części: 1 kierownica z przednim kołem, 2 przednie koło, 3 tylne
  'hulajnoga-pro': thing((c, joint) => {
    const [deck, glow] = ['#2b2f3a', '#6cf08a']
    c.slab([0, 5.8, -3], [7.6, 2.2, 23], deck, {r: 0.8})
    c.slab([0, 7, -3], [6.2, 0.4, 19], '#4a5160', {r: 0.15})
    c.as({neon: 0.9}, () => c.pair(() => c.slab([3.9, 5.4, -3], [0.4, 0.8, 19], glow, {r: 0.1})))
    c.slab([0, 7.4, -13.4], [4.4, 1, 6], deck, {r: 0.4, turn: [0.24, 0, 0]})
    lampka(c, [0, 7, -16.6], 1.1, -1)
    c.limb(
      [
        {p: [0, 6.4, 7.6], r: [2.4, 1.1]},
        {p: [0, 11, 11.4], r: [1.9, 1.3]}
      ],
      deck,
      {sides: 6}
    )
    joint([0, 11, 11.6])
    c.pair(() => {
      tube(c, [1.7, 3.8, 14.6], [1.7, 11.4, 12.2], 0.8, STEEL)
      // Sprężyny w kolorze drogich rzeczy
      tube(c, [1.7, 6.4, 13.8], [1.7, 10, 12.7], 1.25, glow)
    })
    tube(c, [0, 10.8, 12.2], [0, 30, 9], 1.3, deck)
    tube(c, [-8.6, 30.4, 8.6], [8.6, 30.4, 8.6], 0.9, STEEL)
    c.pair(() => tube(c, [5, 30.4, 8.6], [9, 30.4, 8.4], 1.3, '#23262f'))
    c.slab([0, 31.6, 9.4], [5.4, 3.4, 1.4], '#23262f', {r: 0.4, turn: [0.5, 0, 0]})
    c.as({neon: 0.8}, () => c.slab([0, 32, 8.7], [4.2, 2.2, 0.4], '#5fd0f0', {r: 0.1, turn: [0.5, 0, 0]}))
    lampka(c, [0, 27.4, 11], 1.7)
    joint([0, 3.8, 14.6])
    wheel(c, [0, 3.8, 14.6], 3.8, 2.4, STEEL, 5)
    joint([0, 3.8, -13.4])
    wheel(c, [0, 3.8, -13.4], 3.8, 2.4, STEEL, 5)
  }),

  // Części: 1 drążek, 2 koła
  segway: thing((c, joint) => {
    const paint = '#f4f1e8'
    c.slab([0, 4.6, 0], [13, 2, 10.4], '#3a3f4c', {r: 0.7})
    c.slab([0, 5.8, 0], [11, 0.4, 9], '#23262f', {r: 0.15})
    c.pair(() => {
      blotnik(c, 6.6, 0, 7.6, paint, 9.2, 2.6)
      c.slab([7, 7.6, 0], [1, 3.6, 8], paint, {r: 0.4})
    })
    c.as({neon: 0.6}, () => c.pair(() => c.slab([4, 4.8, -5.4], [2.6, 0.9, 0.5], '#ff4a3a', {r: 0.1})))
    joint([0, 5, 3.6])
    tube(c, [0, 5, 4], [0, 28, 10], 1.1, STEEL)
    tube(c, [-7.4, 28.6, 9.8], [7.4, 28.6, 9.8], 0.8, '#3a3f4c')
    c.pair(() => tube(c, [4.4, 28.6, 9.8], [8, 28.6, 9.6], 1.2, '#23262f'))
    lampka(c, [0, 25.6, 11], 1.3)
    c.slab([0, 18.6, 9.6], [6, 7, 3], '#d8322a', {r: 0.8})
    // Chorągiewka przewodnika: grupa idzie za nią nawet do kiosku
    tube(c, [-5.4, 28, 10.4], [-6, 47, 10.4], 0.35, STEEL, 4)
    c.plate(
      [
        [0, 0],
        [0, 6.4],
        [-9, 3.2]
      ],
      [-6, 40.4, 10.4],
      [0, 0, 1],
      [0, 1, 0],
      0.4,
      '#f0862a'
    )
    joint([0, 6.4, 0])
    c.pair(() => wheel(c, [9.2, 6.4, 0], 6.4, 3, STEEL, 5))
  }),

  // Części: 1 koń, 2 przednie kółka, 3 tylne
  kon: thing((c, joint) => {
    const [fur, wood, mane] = ['#b9763f', '#d8322a', '#f3e6c8']
    c.pair(() => {
      c.limb(
        [
          {p: [5.4, 5.6, -15], r: [0.9, 0.7]},
          {p: [5.4, 3.8, -9], r: [0.9, 0.7]},
          {p: [5.4, 3.4, 0], r: [0.9, 0.7]},
          {p: [5.4, 3.8, 10], r: [0.9, 0.7]},
          {p: [5.4, 6.2, 16.4], r: [0.9, 0.7]}
        ],
        wood,
        {sides: 5}
      )
    })
    for (const z of [-9, 10]) c.slab([0, 3.4, z], [11, 1.2, 1.8], wood, {r: 0.4})
    joint([0, 4, 0])
    c.ball([0, 13, -1], [4.8, 4.8, 9.6], fur, {sides: 9, rings: 6, pow: 2.3})
    c.pair(() => {
      tube(c, [2.6, 11, 5], [4.6, 4, 9.6], 1.4, fur)
      tube(c, [2.6, 11, -7], [4.6, 4, -9.6], 1.5, fur)
      c.slab([4.7, 4.8, 9.8], [2.6, 1.8, 3], '#3a2f2a', {r: 0.4})
      c.slab([4.7, 4.8, -9.8], [2.6, 1.8, 3], '#3a2f2a', {r: 0.4})
      c.spike([1.6, 28, 9.6], [2.4, 31.4, 9.2], 1, fur, 4)
      c.ball([2.3, 25.8, 13], [0.5, 0.8, 0.8], '#23262f', {sides: 5, rings: 4})
      tube(c, [2.4, 23.4, 14], [3.4, 20.6, 6.4], 0.3, wood, 4)
    })
    c.limb(
      [
        {p: [0, 13.6, 5.4], r: [3, 3.6]},
        {p: [0, 20, 8.6], r: [2.4, 2.8]},
        {p: [0, 25.4, 10.6], r: [2.2, 2.4]}
      ],
      fur,
      {sides: 7}
    )
    c.slab([0, 25, 13.4], [4.4, 4.8, 9], fur, {r: 1.4, turn: [0.5, 0, 0], taper: 0.92})
    c.slab([0, 22.4, 17], [4, 3.4, 2.4], mane, {r: 0.9, turn: [0.5, 0, 0]})
    for (const [y, z, h] of [
      [28.2, 9, 3],
      [25.4, 7.4, 3.8],
      [22, 5.8, 4],
      [18.6, 4.2, 3.8]
    ] as const)
      c.slab([0, y, z], [1.8, h, 3], mane, {r: 0.6, turn: [-0.4, 0, 0]})
    c.limb(
      [
        {p: [0, 15.4, -10], r: 1.2},
        {p: [0, 14, -14], r: 1.9},
        {p: [0, 7.6, -15.4], r: 0.7}
      ],
      mane,
      {sides: 6}
    )
    c.slab([0, 17.4, -2.4], [7.6, 1.6, 8.4], '#2f6fb5', {r: 0.7, taper: 0.9})
    c.slab([0, 15.4, -2.4], [9.8, 2.6, 6.4], GOLD, {r: 0.6})
    // Uchwyty przechodzą przez szyję na wylot. Koń się przyzwyczaił.
    tube(c, [-7.4, 22.6, 8.6], [7.4, 22.6, 8.6], 0.8, wood)
    c.pair(() => {
      tube(c, [4.6, 15.4, -1], [6.2, 9.2, 1], 0.35, '#3a2f2a', 4)
      c.slab([6.4, 9, 1], [3.4, 0.7, 2.4], GOLD, {r: 0.2})
    })
    joint([0, 2.4, 10])
    c.pair(() => wheel(c, [6.6, 2.4, 10], 2.4, 1.4, GOLD, 3))
    joint([0, 2.4, -9])
    c.pair(() => wheel(c, [6.6, 2.4, -9], 2.4, 1.4, GOLD, 3))
  }),

  // Części: 1 kierownica, 2 przednie koło, 3 tylne
  komarek: thing((c, joint) => {
    const [paint, dark] = ['#3f9f8f', '#39404d']
    tube(c, [0, 6.6, -1], [0, 14, -5], 1, paint)
    tube(c, [0, 8, 0], [0, 14.6, 8], 1.3, paint)
    tube(c, [0, 14, -4.6], [0, 15.4, 7.6], 1, paint)
    // Bak jak kropla, silnik jak garnek
    c.ball([0, 14.8, 3], [2.5, 2.5, 5.2], paint, {sides: 8, rings: 5})
    c.pair(() => c.slab([2.3, 14.8, 3.4], [0.5, 1.6, 4.6], CREAM, {r: 0.2}))
    c.slab([0, 6.4, 0.6], [5.4, 4.6, 6.4], STEEL, {r: 1})
    for (const y of [9, 10.1, 11.2]) c.slab([0, y, 2], [4.6, 0.5, 4.4], dark, {r: 0.1})
    c.limb(
      [
        {p: [-2.8, 7.6, 2.4], r: 0.7},
        {p: [-3.4, 4.8, 0], r: 0.8},
        {p: [-3.4, 4.8, -14], r: 1.2}
      ],
      STEEL,
      {sides: 6}
    )
    c.slab([0, 15.4, -5.6], [5.4, 2.2, 10], RUBBER, {r: 0.9, taper: 0.88})
    podnozek(c, [5, 7.8, 2.8])
    c.pair(() => {
      tube(c, [1, 6.6, -1], [1.6, 5.6, -12], 0.7, paint)
      tube(c, [1.4, 14.4, -7], [1.8, 6.4, -12], 0.6, STEEL)
    })
    blotnik(c, 5.6, -12, 6.8, CREAM)
    // Kanka z mlekiem przypięta sznurkiem od snopowiązałki
    c.slab([0, 14, -14], [6, 0.6, 7.4], dark, {r: 0.1})
    c.limb(
      [
        {p: [0, 14.4, -14.4], r: 2.7},
        {p: [0, 19.6, -14.4], r: 2.7},
        {p: [0, 21.4, -14.4], r: 1.6},
        {p: [0, 22.6, -14.4], r: 1.9}
      ],
      '#c9ced6',
      {sides: 8, up: [0, 0, 1]}
    )
    c.slab([0, 10.6, -18.8], [3.8, 2.8, 0.4], CREAM, {r: 0.1})
    lampka(c, [0, 13.2, -18.6], 1, -1)
    joint([0, 16, 8])
    tube(c, [0, 14, 8.6], [0, 21.8, 6.4], 0.8, STEEL)
    c.pair(() => tube(c, [1.4, 15, 9], [1.6, 5.6, 13.4], 0.7, paint))
    blotnik(c, 5.6, 13.4, 6.8, CREAM)
    kierownik(c, dark)
    c.ball([0, 18, 10.2], [2.2, 2.2, 2.2], paint, {sides: 8, rings: 5})
    lampka(c, [0, 18, 12.2], 1.6)
    joint([0, 5.6, 13.4])
    wheel(c, [0, 5.6, 13.4], 5.6, 1.7, STEEL, 8)
    joint([0, 5.6, -12])
    wheel(c, [0, 5.6, -12], 5.6, 1.7, STEEL, 8)
  }),

  // Części: 1 kierownica, 2 przednie koło, 3 tylne
  wespa: thing((c, joint) => {
    const [paint, seat] = ['#8fd0c0', '#8a4f2a']
    c.slab([0, 5.4, 3], [10.4, 1.4, 11], paint, {r: 0.5})
    for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) c.slab([x, 6.2, 3], [0.7, 0.4, 9], '#3a3f4c', {r: 0.1})
    // Tył jak dwie bułki, przód jak fartuch kelnera
    c.pair(() => c.ball([3, 8.8, -8.6], [3.4, 4.6, 7.6], paint, {sides: 9, rings: 6}))
    c.slab([0, 10, -8], [6, 6.4, 12], paint, {r: 1.6, taper: 0.86})
    c.pair(() => c.slab([6.2, 9, -8.4], [0.5, 0.8, 7], CREAM, {r: 0.2}))
    c.slab([0, 13.8, -6.6], [6.8, 2.4, 13], seat, {r: 1, taper: 0.92})
    c.slab([0, 11.6, 9.4], [11.6, 13.6, 1.5], paint, {r: 1.6, turn: [-0.2, 0, 0], taper: 0.8})
    c.slab([0, 11.6, 10.3], [2, 12, 0.6], CREAM, {r: 0.4, turn: [-0.2, 0, 0]})
    c.slab([0, 9.6, -16.6], [3.8, 2.6, 0.5], CREAM, {r: 0.1})
    lampka(c, [0, 12.6, -15.6], 1.2, -1)
    // Dwie pizze na wynos: jedna dla sąsiada, jedna dla lisa
    c.slab([0, 14.6, -16.4], [6, 0.6, 5.4], STEEL, {r: 0.1})
    c.slab([0, 16, -16.4], [7.6, 1.5, 7.4], '#e9d8a8', {r: 0.2})
    c.slab([0.3, 17.5, -16.2], [7.6, 1.5, 7.4], '#f4ead0', {r: 0.2, turn: [0, 0.2, 0]})
    c.slab([0.3, 18.3, -16.2], [3.4, 0.2, 3.4], RED, {r: 0.05, turn: [0, 0.2, 0]})
    joint([0, 17, 8.6])
    tube(c, [0, 15, 9], [0, 22, 7.4], 1.2, paint)
    c.ball([0, 7, 13.6], [2.5, 3.6, 5], paint, {sides: 8, rings: 5})
    c.pair(() => {
      c.limb(
        [
          {p: [0, 22.4, 7.6], r: [1.3, 1.1]},
          {p: [5, 22.8, 7], r: [0.9, 0.8]}
        ],
        paint,
        {sides: 6}
      )
      tube(c, [4.8, 22.8, 7], [8, 22.8, 6.2], 1.05, '#3a3f4c')
      tube(c, [5, 23, 7], [7.6, 28, 7.6], 0.3, STEEL, 4)
      c.disc([7.6, 28.6, 7.5], [0, 0, -1], 1.6, 0.4, '#c3d8e6', {sides: 8, edge: STEEL})
    })
    c.ball([0, 23, 8.6], [2.4, 2.2, 2.2], paint, {sides: 8, rings: 5})
    lampka(c, [0, 23, 10.6], 1.8)
    joint([0, 4, 14])
    wheel(c, [0, 4, 14], 4, 2, CREAM, 4)
    joint([0, 4, -10])
    wheel(c, [0, 4, -10], 4, 2.2, CREAM, 4)
  }),

  // Części: 1 kierownica z widelcem, 2 przednie koło, 3 tylne
  motocykl: thing((c, joint) => {
    const [paint, dark] = ['#1f2128', '#39404d']
    c.pair(() => {
      tube(c, [2, 5.4, -2], [2, 6.4, -12], 1, dark)
      tube(c, [1.8, 5, 6], [1, 17, 9], 0.9, dark)
      tube(c, [1.8, 5, 6], [2, 5, -3], 0.9, dark)
      // Rury tak długie, że echo dojeżdża dzień później
      c.limb(
        [
          {p: [3.4, 9, 4.6], r: 0.9},
          {p: [4.4, 5.4, 1.6], r: 1},
          {p: [4.6, 5.4, -10], r: 1.1},
          {p: [4.8, 6.4, -18], r: 1.5}
        ],
        STEEL,
        {sides: 6}
      )
    })
    c.slab([0, 6.6, 1.4], [6.4, 5, 8], STEEL, {r: 1.2})
    for (const [z, lean] of [
      [-0.6, -3],
      [3.8, 3]
    ] as const) {
      tube(c, [0, 8.6, z], [0, 14, z + lean], 2, '#8b94a1')
      for (const k of [0.35, 0.6, 0.85]) c.slab([0, 8.6 + 5.4 * k, z + lean * k], [5.2, 0.5, 5], STEEL, {r: 0.2, turn: [lean * 0.12, 0, 0]})
    }
    c.ball([0, 17, 4], [3.2, 2.8, 6.2], paint, {sides: 9, rings: 6})
    c.pair(() => {
      c.slab([2.9, 17, 6], [0.7, 1.9, 4.6], '#f0642a', {r: 0.4})
      c.slab([3.1, 17.2, 3], [0.6, 1, 3.4], '#ffb52e', {r: 0.3})
      c.slab([3.8, 10.6, -11.4], [2.4, 5, 7], '#7a4a30', {r: 0.8})
      c.slab([5.1, 10.8, -11.4], [0.4, 1, 4], GOLD, {r: 0.1})
    })
    c.slab([0, 13.4, -5.4], [6.6, 2.2, 9], '#7a4a30', {r: 1})
    c.slab([0, 14.8, -12.8], [5.2, 1.8, 6], '#7a4a30', {r: 0.8})
    podnozek(c, [6.4, 8, 3.6])
    c.pair(() => tube(c, [2.2, 13, -14], [1.8, 24, -16.4], 0.5, STEEL))
    c.slab([0, 21.6, -15.8], [4.4, 5, 1.4], '#7a4a30', {r: 0.6, turn: [-0.2, 0, 0]})
    blotnik(c, 6.6, -12, 8, paint, 0, 2.6)
    lampka(c, [0, 12.6, -20], 1.3, -1)
    joint([0, 18, 9])
    c.pair(() => {
      tube(c, [1.7, 19, 9.4], [1.7, 6.2, 22], 0.9, STEEL)
      c.limb(
        [
          {p: [1, 19.4, 9], r: 0.7},
          {p: [3.4, 27, 10], r: 0.7},
          {p: [7.4, 28.8, 7.6], r: 0.7},
          {p: [8.6, 28.4, 4.6], r: 0.7}
        ],
        STEEL,
        {sides: 5}
      )
      tube(c, [8, 28.6, 6.4], [8.8, 28.3, 3.4], 1.15, '#23262f')
      for (const dx of [0, 0.6, 1.2])
        c.limb(
          [
            {p: [8.2 + dx * 0.4, 27.8, 4.4], r: 0.25},
            {p: [8.4 + dx * 0.6, 23.4 - dx, 2.6 - dx], r: 0.2}
          ],
          '#7a4a30',
          {sides: 3}
        )
    })
    c.ball([0, 20, 11.8], [2.6, 2.6, 2.4], STEEL, {sides: 9, rings: 5})
    lampka(c, [0, 20, 14.1], 2)
    blotnik(c, 6.2, 22, 7.2, paint, 0, 1.5)
    joint([0, 6.2, 22])
    wheel(c, [0, 6.2, 22], 6.2, 1.9, STEEL, 9)
    joint([0, 6.6, -12])
    wheel(c, [0, 6.6, -12], 6.6, 3.6, STEEL, 6)
  }),

  // Części: 1 kierownica, 2 przednie koła, 3 tylne
  quad: thing((c, joint) => {
    const [paint, dark] = ['#4f9a3a', '#2b2f3a']
    c.slab([0, 7.4, 0], [7, 4, 24], dark, {r: 0.8})
    c.slab([0, 13, 9.6], [8.4, 5.6, 11], paint, {r: 1.6, taper: 0.8})
    c.slab([0, 14.4, -6], [7.6, 3, 15], dark, {r: 1.2, taper: 0.9})
    c.pair(() => {
      c.slab([8, 12.6, 11.6], [7, 1.4, 11.4], paint, {r: 0.6})
      c.slab([8, 11.4, 5.6], [7, 1.3, 4.6], paint, {r: 0.5, turn: [-0.7, 0, 0]})
      c.slab([8, 12.8, -10.6], [7, 1.4, 11.4], paint, {r: 0.6})
      c.slab([7, 7.2, 0.4], [7, 1.2, 9], dark, {r: 0.4})
      c.as({neon: 0.75}, () => c.disc([3, 13.6, 15.4], [0.1, 0.1, 1], 1.4, 0.4, '#fff3c4', {sides: 8}))
      c.as({neon: 0.5}, () => c.slab([6.4, 12.4, -16.5], [3, 1, 0.5], '#ff4a3a', {r: 0.1}))
    })
    // Bagażniki z rurek, a z tyłu lodówka z oranżadą
    for (const [z, y] of [
      [12.6, 16.6],
      [-13, 16.6]
    ] as const) {
      for (const dz of [-3, 0, 3]) tube(c, [-6.6, y, z + dz], [6.6, y, z + dz], 0.45, STEEL, 4)
      c.pair(() => tube(c, [6.6, y, z - 3.6], [6.6, y, z + 3.6], 0.5, STEEL, 4))
    }
    c.slab([0, 19.4, -14.4], [10, 5, 6], '#d8322a', {r: 0.6})
    c.slab([0, 22.4, -14.4], [10.4, 1.4, 6.4], CREAM, {r: 0.4})
    tube(c, [-3.6, 8.4, -12], [-3.6, 8.4, -18.6], 1.4, STEEL)
    c.slab([0, 9, 17.4], [8, 1.2, 1.4], STEEL, {r: 0.4})
    joint([0, 16, 6.4])
    tube(c, [0, 14, 7.6], [0, 23, 6], 1, dark)
    c.pair(() => {
      c.limb(
        [
          {p: [0, 23, 6], r: 0.7},
          {p: [5, 24, 6], r: 0.7},
          {p: [8, 23.4, 4], r: 0.7}
        ],
        STEEL,
        {sides: 5}
      )
      tube(c, [6.6, 23.8, 5], [8.6, 23.2, 3.4], 1.15, '#23262f')
    })
    c.slab([0, 24, 6.6], [4.4, 2.6, 2], paint, {r: 0.6})
    joint([0, 5.4, 11.6])
    c.pair(() => kostka(c, [9, 5.4, 11.6], 5.4, 5))
    joint([0, 5.4, -10.6])
    c.pair(() => kostka(c, [9, 5.4, -10.6], 5.4, 5.6))
  }),

  // Części: 1 kierownica, 2 narty, 3 gąsienica
  'skuter-sniezny': thing((c, joint) => {
    const [paint, dark] = ['#f0b52e', '#23262f']
    c.slab([0, 9, -7], [9, 3.4, 24], dark, {r: 0.8})
    c.slab([0, 13, -6], [7, 5, 15], '#3a3f4c', {r: 1.4, taper: 0.84})
    c.slab([0, 14.6, -14], [6.4, 4, 3], paint, {r: 0.8})
    c.slab([0, 10.4, 10], [13.4, 7.4, 13.6], paint, {r: 2.2, taper: 0.72})
    c.slab([0, 8, 16.8], [10, 3.4, 3], dark, {r: 1})
    c.pair(() => {
      c.slab([5.8, 10.4, 9], [0.6, 2, 9], '#d8322a', {r: 0.3})
      c.as({neon: 0.8}, () => c.disc([3, 12, 16], [0.15, 0.35, 1], [1.8, 1.1], 0.4, '#fff3c4', {sides: 7}))
      c.slab([6.4, 6.4, -4], [3.6, 1, 16], dark, {r: 0.3})
      tube(c, [4.4, 8, 12], [8.6, 2.4, 13.4], 0.8, STEEL)
    })
    // Szybka, za którą chowa się tylko nos
    c.slab([0, 17.6, 8.6], [9, 6.6, 0.8], '#8fd0ea', {r: 0.4, turn: [-0.5, 0, 0], taper: 0.76})
    lampka(c, [0, 14.6, -16], 1.4, -1)
    tube(c, [3.6, 11.4, -18], [3.6, 32, -19.4], 0.3, STEEL, 4)
    c.plate(
      [
        [0, 0],
        [0, 5],
        [-7, 2.5]
      ],
      [3.6, 26.8, -19.2],
      [0, 0, 1],
      [0, 1, 0],
      0.4,
      '#f0642a'
    )
    joint([0, 16, 6])
    tube(c, [0, 13, 7], [0, 21.8, 5], 1, dark)
    c.pair(() => {
      c.limb(
        [
          {p: [0, 22, 5], r: 0.7},
          {p: [5, 22.8, 5.4], r: 0.7},
          {p: [8, 22.4, 4], r: 0.7}
        ],
        dark,
        {sides: 5}
      )
      tube(c, [6.4, 22.7, 4.8], [8.6, 22.3, 3.6], 1.2, '#d8322a')
    })
    joint([0, 2, 12])
    c.pair(() => {
      c.slab([8.6, 0.8, 11], [3.4, 0.9, 18], '#d8322a', {r: 0.3})
      c.limb(
        [
          {p: [8.6, 0.9, 19.4], r: [1.7, 0.45]},
          {p: [8.6, 2.4, 23], r: [1.6, 0.45]},
          {p: [8.6, 5.4, 24.6], r: [1.2, 0.45]}
        ],
        '#d8322a',
        {sides: 4}
      )
    })
    joint([0, 3.4, -7])
    c.slab([0, 3.8, -7], [7.6, 7, 25], RUBBER, {r: 3})
    for (let i = 0; i < 8; i++) c.slab([0, 0.4, -16.6 + i * 2.8], [7.8, 0.8, 1], '#4a5160', {r: 0.1})
    c.pair(() => {
      for (const z of [-15, -7, 1]) c.disc([3.9, 3.8, z], [1, 0, 0], 2.3, 0.4, STEEL, {sides: 8})
    })
  })
}

/** Promień kół w polach: tyle drogi zamienia się w obrót */
const RADIUS: Record<GearId, number> = {
  rolki: 0.0145,
  deskorolka: 0.017,
  hulajnoga: 0.026,
  kon: 0.024,
  monocykl: 0.066,
  rower: 0.052,
  miejski: 0.054,
  sanki: 0.05,
  traktorek: 0.07,
  tandem: 0.054,
  riksza: 0.056,
  'hulajnoga-pro': 0.038,
  segway: 0.064,
  kolarka: 0.064,
  komarek: 0.056,
  wespa: 0.04,
  quad: 0.054,
  'skuter-sniezny': 0.05,
  motocykl: 0.062
}

export interface Gear extends Thing {
  radius: number
}
export const gearOf = (id: GearId): Gear => ({...GEAR[id](), radius: RADIUS[id]})

const shapes = new Map<GearId, Shape>()
/** Ten sam pojazd bez kierowcy, przodem w +X, w skali rzeźby: do obrazków i na wystawy */
export function gearShape(id: GearId): Shape {
  let s = shapes.get(id)
  if (!s) shapes.set(id, (s = new Shape().add(GEAR[id].shape(), 0, id === 'rolki' ? 0.034 : 0, 0, Math.PI / 2)))
  return s
}

/** Te nie mają lampy, więc nocą nie świecą przed siebie */
export const UNLIT: ReadonlySet<GearId> = new Set(['rolki', 'deskorolka', 'monocykl', 'kolarka', 'kon', 'sanki'])

/** Kołysanie konia: tak samo przechyla się jeździec */
export const rocking = (f: number): number => Math.sin(f * 0.35) * 0.14

/** Obroty części pojazdu: `f` to przejechana droga w obrotach kół, `t` sekundy */
export function gearTurns(id: GearId, f: number, t: number, steer: number, speed: number): Turn[] {
  const jolt = Math.sin(t * 40) * 0.25
  switch (id) {
    case 'rolki':
      return []
    case 'deskorolka':
    case 'monocykl':
      return [{x: f}, {x: f}]
    case 'hulajnoga':
    case 'hulajnoga-pro':
      return [{y: steer * 0.5}, {x: f}, {x: f}]
    case 'segway':
      return [{x: 0.06 + speed * 0.12, z: -steer * 0.25}, {x: f}]
    case 'kon':
      return [{x: rocking(f)}, {x: f}, {x: f}]
    case 'sanki':
      return [{up: jolt, z: jolt * 0.06}, {z: t * (9 + speed * 26), up: jolt}, {y: steer * 0.5}]
    case 'traktorek':
      return [{z: -steer * 0.8}, {x: f * 1.66}, {x: f}, {x: -Math.abs(Math.sin(t * 17)) * (0.3 + speed * 0.7), up: jolt}]
    case 'skuter-sniezny':
      return [{y: steer * 0.5}, {y: steer * 0.35}, {up: jolt * 0.5}]
    default:
      return [{y: steer * 0.45}, {x: f}, {x: f}, {x: f / CRANK}]
  }
}
