import {leafOf} from '../../../../shared/zwodzone.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {write} from '../napisy.ts'
import {beam, C, decal, stick} from '../tools.ts'
import {BOTTOM, type Span, WATER} from './klocki.ts'

// Mosty z tego, co leżało w stodole: patyki, kamienie, deski, bale i cegła

export const WOOD = ['#b98a55', '#a87a48', '#c39763', '#9d7244'] as const
const OLD = ['#a39178', '#96856d', '#b09d82', '#8a7a64'] as const

/** Tabliczka na kołku, napis patrzy na obie strony */
function notice(s: Shape, x: number, y: number, z: number, lines: readonly string[], board: string, ink: string, wide = 0.42): Shape {
  const h = 0.075 * lines.length + 0.05
  stick(s, [x, y, z], [x, y + 0.3 + h, z], 0.016, '#7d5f3f')
  s.box(x, y + 0.26, z, wide, h, 0.026, board, {bottom: true})
  lines.forEach((text, i) => {
    const up = y + 0.26 + h - 0.06 - i * 0.075
    for (const side of [0, 2] as const) write(s, side, x, up, z + (side ? -0.013 : 0.013), text, 0.055, ink, {fit: wide - 0.05})
  })
  return s
}

export function patyki(b: Span): void {
  const {s, end} = b
  const bark = ['#8a6a48', '#7a5b3c', '#997850'] as const
  for (const z of [-0.13, 0.12]) {
    const bend = b.knots().map((x, i): Vec => [x * 1.05, b.deck(x) - 0.02 + (i % 2 ? -0.015 : 0.01), z + (i % 2 ? 0.03 : -0.02)])
    s.tube([[-end - 0.25, 0.03, z], ...bend, [end + 0.25, 0.04, z]], 0.026, bark[0], {sides: 5, r2: 0.017})
  }
  for (const x of b.every(0.13)) {
    if (b.random() < 0.2) continue
    const [r, q] = [b.random() - 0.5, b.random() - 0.5]
    const y = b.deck(x) + 0.018
    stick(
      s,
      [x + r * 0.12, y + r * 0.02, -0.22 - q * 0.08],
      [x - r * 0.12, y - r * 0.02, 0.22 + r * 0.08],
      0.013 + q * 0.006,
      bark[Math.floor(b.random() * 3)]!
    )
  }
  // Podpórki, które niczego nie podpierają
  for (const x of b.every(0.8)) {
    stick(s, [x - 0.05, BOTTOM, 0.17], [x + 0.04, b.deck(x), 0.12], 0.016, bark[1])
    stick(s, [x + 0.06, BOTTOM, -0.2], [x - 0.03, b.deck(x), -0.13], 0.016, bark[2])
  }
  notice(s, -end - 0.2, 0, 0.33, ['MAX 1 MOTYL'], '#c9a56d', '#4a3524', 0.4)
  // Ten jeden
  s.as({season: 'czysty'}, q => {
    const [x, y, z] = [-end - 0.2, 0.42, 0.33]
    for (const m of [-1, 1]) {
      q.tri([x, y, z], [x + m * 0.07, y + 0.07, z + 0.02], [x + m * 0.02, y + 0.075, z], '#f08a3c').tri(
        [x, y, z],
        [x + m * 0.02, y + 0.075, z],
        [x + m * 0.07, y + 0.07, z + 0.02],
        '#f08a3c'
      )
      q.tri([x, y, z], [x + m * 0.06, y + 0.01, z + 0.02], [x + m * 0.07, y + 0.07, z + 0.02], '#f6c04a').tri(
        [x, y, z],
        [x + m * 0.07, y + 0.07, z + 0.02],
        [x + m * 0.06, y + 0.01, z + 0.02],
        '#f6c04a'
      )
    }
  })
}

export function kamienie(b: Span): void {
  const {s, end} = b
  const tones = ['#a9a5a8', '#98949c', '#b7b2ae'] as const
  const at = b.every(0.36, -end - 0.06, end + 0.06)
  at.forEach((x, i) => {
    const y = b.deck(x) + 0.03
    const r = 0.165 + b.random() * 0.03
    const z = (i % 2 ? 1 : -1) * 0.05
    const c = tones[i % 3]!
    s.lathe(
      x,
      y,
      z,
      [
        [r * 1.25, BOTTOM - y],
        [r * 1.15, -0.16],
        [r, -0.035],
        [r * 0.82, 0],
        [0, 0.004]
      ],
      [shade(c, 0.7), shade(c, 0.86), shade(c, 0.98), shade(c, 1.12)],
      7,
      i * 1.3
    )
    // Mech od północy, ślad buta od południa
    if (i % 2) s.as({season: 'trawa'}, q => q.ico(x - 0.05, y - 0.03, z - r * 0.8, 0.075, '#7f9f4b', {squash: 0.55, seed: i, jag: 0.2}))
  })
  const [fx, fz] = [at[Math.floor(at.length / 2)]!, 0.02]
  const y = b.deck(fx) + 0.034
  s.as({season: 'czysty', gloss: 0.4}, q => {
    q.box(fx, y, fz + 0.12, 0.09, 0.05, 0.08, '#5fa845', {taper: 0.75})
    q.box(fx + 0.03, y + 0.045, fz + 0.12, 0.055, 0.035, 0.075, '#6fbd50', {taper: 0.8})
    for (const m of [-1, 1]) {
      q.box(fx - 0.03, y, fz + 0.12 + m * 0.055, 0.06, 0.028, 0.03, '#4d9139')
      q.box(fx + 0.045, y + 0.075, fz + 0.12 + m * 0.025, 0.02, 0.024, 0.02, '#f7f5ee').box(
        fx + 0.056,
        y + 0.08,
        fz + 0.12 + m * 0.025,
        0.006,
        0.012,
        0.01,
        '#26262e'
      )
    }
  })
}

export function kladka(b: Span): void {
  const {s, end} = b
  for (const z of [-0.2, 0.2]) b.bar(z, -0.06, 0.05, 0.07, '#7d5f3f', {from: -end - 0.2, to: end + 0.2})
  b.planks(0.29, OLD, {wide: 0.115, from: -end - 0.22, to: end + 0.22})
  for (const x of b.every(0.95)) {
    for (const z of [-0.24, 0.24]) {
      const top = z > 0 ? b.deck(x) + 0.36 : b.deck(x) + 0.1
      s.cylinder(x, BOTTOM, z, 0.034, top - BOTTOM, '#8a6d4c', {sides: 5, r2: 0.028, top: '#c7a878'})
    }
    beam(s, [x, b.deck(x) - 0.08, -0.3], [x, b.deck(x) - 0.08, 0.3], 0.05, 0.05, '#7d5f3f', {caps: true})
  }
  // Linka zamiast poręczy, zwisa między palami
  const posts = [-end, ...b.every(0.95), end]
  for (let i = 1; i < posts.length; i++) {
    const [x0, x1] = [posts[i - 1]!, posts[i]!]
    b.cable(
      [x0, b.deck(x0) + (i === 1 ? 0.12 : 0.34), 0.24],
      [x1, b.deck(x1) + (i === posts.length - 1 ? 0.12 : 0.34), 0.24],
      0.045,
      0.01,
      '#dccba4',
      3
    )
  }
  // Kot pilnuje spławika
  const [x, y, z] = [end * 0.35, b.deck(end * 0.35) + 0.032, -0.19]
  s.as({season: 'czysty'}, q => {
    q.box(x, y, z, 0.075, 0.085, 0.07, '#e08a3c', {taper: 0.7}).box(x, y + 0.075, z - 0.012, 0.062, 0.05, 0.055, '#ea9a4c')
    for (const m of [-1, 1])
      q.tri([x + m * 0.03, y + 0.12, z], [x + m * 0.008, y + 0.12, z], [x + m * 0.024, y + 0.155, z], '#c9742c').tri(
        [x + m * 0.008, y + 0.12, z],
        [x + m * 0.03, y + 0.12, z],
        [x + m * 0.024, y + 0.155, z],
        '#c9742c'
      )
    stick(q, [x + 0.03, y + 0.01, z + 0.03], [x + 0.11, y + 0.03, z + 0.05], 0.011, '#e08a3c')
    stick(q, [x - 0.08, y, z + 0.02], [x - 0.02, y + 0.22, z - 0.34], 0.007, '#6f4a2c')
    stick(q, [x - 0.02, y + 0.22, z - 0.34], [x - 0.01, WATER, z - 0.42], 0.003, '#e8e4da')
    q.box(x - 0.01, WATER - 0.01, z - 0.42, 0.028, 0.035, 0.028, '#d8322a')
  })
}

export function linowa(b: Span): void {
  const {s, end} = b
  const rope = '#cdb483'
  b.planks(0.2, OLD, {wide: 0.15, gap: 0.34, y: 0, thick: 0.014})
  for (const z of [-0.2, 0.2]) b.bar(z, -0.012, 0.022, 0.024, shade(rope, 0.8))
  b.both(side => {
    const z = side * 0.23
    const hand = b.cable(
      [-end - 0.05, 0.6, side * 0.27],
      [end + 0.05, 0.6, side * 0.27],
      0.11 + (0.12 - b.deck(0)) * 0.9,
      0.014,
      rope,
      Math.max(6, b.n * 2)
    )
    for (const [i, x] of b.every(0.25).entries()) {
      const next = Math.min(end, x + 0.125)
      stick(s, [x, b.deck(x), z * 0.87], [i % 2 ? next : x - 0.12, hand(i % 2 ? next : x - 0.12), side * 0.268], 0.0065, rope)
    }
    for (const x of [-end - 0.05, end + 0.05]) {
      s.cylinder(x, BOTTOM * 0.6, side * 0.27, 0.052, 0.66 - BOTTOM * 0.6, '#7a5b3c', {sides: 6, r2: 0.042, top: '#c7a878'})
      s.cylinder(x, 0.55, side * 0.27, 0.058, 0.06, rope, {sides: 6})
      // Odciąg do kołka w ziemi
      const out = Math.sign(x)
      stick(s, [x, 0.58, side * 0.27], [x + out * 0.4, 0, side * 0.36], 0.011, rope)
      s.box(x + out * 0.4, -0.05, side * 0.36, 0.045, 0.1, 0.045, '#6f4a2c')
    }
  })
  // Czyjś kapelusz. Właściciel zdążył wrócić po bat.
  const [x, y, z] = [-end - 0.05, 0.66, 0.27]
  s.as({season: 'czysty'}, q =>
    q
      .cylinder(x, y, z, 0.1, 0.012, '#7a5230', {sides: 9})
      .cylinder(x, y + 0.012, z, 0.058, 0.055, '#8a5e38', {r2: 0.045, sides: 7})
      .cylinder(x, y + 0.012, z, 0.061, 0.016, '#3a2a1c', {sides: 7})
  )
  notice(s, end + 0.22, 0, -0.42, ['NIE PATRZ W DÓŁ'], '#c9a56d', '#4a3524', 0.44)
}

/** Kozioł z bali: nogi rozstawione, zastrzał na krzyż */
export function trestle(b: Span, x: number, half: number, color: string, o: {spread?: number; r?: number; low?: number} = {}): void {
  const {s} = b
  const top = b.deck(x) - 0.12
  const foot = half + (o.spread ?? 0.12)
  const r = o.r ?? 0.034
  const low = o.low ?? WATER - 0.02
  for (const side of [-1, 1]) {
    const at = (y: number): number => side * (foot + ((half - 0.05 - foot) * (y - BOTTOM)) / (top - BOTTOM))
    s.tube(
      [
        [x, BOTTOM, side * foot],
        [x, top, side * (half - 0.05)]
      ],
      r,
      color,
      {sides: 6, caps: false}
    )
    if (top - low > 0.18)
      stick(s, [x + side * 0.03, low + 0.05, at(low + 0.05)], [x + side * 0.03, top - 0.02, -at(top - 0.02)], r * 0.6, shade(color, 0.85))
  }
  beam(s, [x, top + 0.02, -half - 0.03], [x, top + 0.02, half + 0.03], 0.08, 0.08, shade(color, 1.08), {caps: true})
}

export function drewniany(b: Span): void {
  const {s, end} = b
  for (const x of b.every(0.78)) trestle(b, x, 0.4, '#8a6440')
  for (const z of [-0.3, 0, 0.3]) b.joist(z, -0.08, 0.07, 0.08, '#805c3a', {from: -end - 0.15, to: end + 0.15})
  b.planks(0.41, WOOD, {wide: 0.14, from: -end - 0.2, to: end + 0.2})
  // Poręcz na krzyż z ociosanych belek
  const posts = [
    -end,
    ...Array.from({length: Math.round(b.long / 0.78) - 1}, (_, i) => -end + ((i + 1) * b.long) / Math.round(b.long / 0.78)),
    end
  ]
  b.both(side => {
    const z = side * 0.405
    b.bar(z, 0.235, 0.05, 0.035, '#c39763', {from: -end - 0.05, to: end + 0.05})
    posts.forEach((x, i) => {
      s.box(x, b.deck(x) - 0.05, z, 0.05, 0.31, 0.05, '#9d7244', {top: '#d2ab78'})
      const next = posts[i + 1]
      if (next === undefined) return
      const [y0, y1] = [b.deck(x), b.deck(next)]
      beam(s, [x + 0.02, y0 + 0.05, z], [next - 0.02, y1 + 0.225, z], 0.022, 0.03, '#b98a55')
      beam(s, [x + 0.02, y0 + 0.225, z], [next - 0.02, y1 + 0.05, z], 0.022, 0.03, '#b98a55')
    })
  })
  b.banks(0.4, '#9b948c')
  // Okrągły znak z nośnością
  const [x, y, z] = [-end - 0.22, 0.42, 0.47]
  stick(s, [x, 0, z], [x, y, z], 0.014, '#8d97a5')
  s.as({season: 'czysty'}, q => {
    const plate = new Shape()
      .cylinder(0, 0, 0, 0.115, 0.014, C.red, {sides: 10, top: C.red})
      .cylinder(0, 0.014, 0, 0.088, 0.002, C.white, {sides: 10})
    for (let i = 0; i < plate.position.length; i += 9) {
      const v = (k: number): Vec => [
        x + 0.008 + plate.position[i + k * 3 + 1]!,
        y + plate.position[i + k * 3]!,
        z + plate.position[i + k * 3 + 2]!
      ]
      q.tri(v(0), v(2), v(1), plate.color[i]! > 0.8 && plate.color[i + 1]! > 0.7 ? C.white : C.red).tri(v(0), v(1), v(2), '#9aa1a8')
    }
    write(q, 1, x + 0.026, y, z, '3 T', 0.075, C.black)
  })
  s.as({season: 'czysty'}, q =>
    q
      .cylinder(end + 0.2, 0, -0.5, 0.085, 0.2, '#a87a48', {sides: 8, top: '#46abd0'})
      .cylinder(end + 0.2, 0.045, -0.5, 0.09, 0.02, '#4d5566', {sides: 8})
      .cylinder(end + 0.2, 0.14, -0.5, 0.09, 0.02, '#4d5566', {sides: 8})
  )
}

export function zwodzony(b: Span): void {
  const {s, end} = b
  const beamC = '#d9973f'
  const blue = '#4f86a8'
  // Skrzydła nad środkiem, murowane dojazdy po bokach
  const leaf = Math.min(end, leafOf(b.type, b.n).half)
  if (end > leaf + 0.05)
    for (const side of [-1, 1]) {
      const [from, to] = side < 0 ? [-end, -leaf] : [leaf, end]
      b.arcade([[from + (side < 0 ? 0 : 0.14), to - (side < 0 ? 0.14 : 0)]], 0.42, '#c9b79a', {ring: '#ded0b6', cover: 0.12, seg: 6})
      b.run([[0.43, -0.09], ...b.top(0.43), [-0.43, -0.09]], '#d8c8ab', {
        from: side < 0 ? from - 0.1 : from,
        to: side < 0 ? to : to + 0.1,
        loop: true
      })
      b.both(m => b.wall(m * 0.4, 0.17, '#cbb99c', {from, to, cap: '#e2d5bb'}))
      s.box(side * (leaf + 0.07), BOTTOM, 0, 0.16, 0.06 - BOTTOM, 0.94, '#b8a688')
    }
  b.banks(0.42, '#b8a688')
  for (const side of [-1, 1] as const) {
    const x = side * (leaf + 0.05)
    const y = b.deck(x)
    // Belka jest na tyle wysoko, żeby pod nią zmieściły się głowy tych, którzy wiszą na krawędzi
    const top = y + 1.2
    const [hinge, pivot] = [
      {x, y: y - 0.03, side},
      {x, y: y + 1.05, side}
    ]
    // Skrzydło i wahacz mają to samo ramię, więc łańcuch między nimi zawsze wisi prosto
    const reach = leaf - 0.05
    const hook = [-side * reach, b.deck(side * 0.1) + 0.05 - y] as const
    b.part({...hinge, road: true}, () => {
      const [from, to] = side < 0 ? [-leaf - 0.06, 0] : [0, leaf + 0.06]
      b.planks(0.36, WOOD, {wide: 0.125, from, to})
      // Spód i czoło widać dopiero wtedy, gdy przęsło wstaje
      b.run(
        [
          [-0.37, -0.045],
          [0.37, -0.045]
        ],
        i => shade(WOOD[i % 4]!, 0.72),
        {from, to, max: 0.125}
      )
      b.s.box(side * 0.012, b.deck(0) - 0.045, 0, 0.02, 0.02, 0.72, '#8a6440')
      b.both(m => b.s.box(side * 0.012, b.deck(0) - 0.045, m * 0.33, 0.02, 0.07, 0.07, '#8a6440'))
      b.both(m => b.bar(m * 0.375, -0.045, 0.035, 0.085, '#7a5634', {from, to}))
      b.both(m => b.fence(m * 0.36, '#f2ead8', {h: 0.17, gap: 0.25, bars: 2, from: Math.max(from, -leaf), to: Math.min(to, leaf)}))
    })
    const tipAt = (m: number): Vec => [x + hook[0], pivot.y + hook[1], m * 0.4]
    b.part(pivot, () => {
      // Wahacz: z przodu łańcuch do skrzydła, z tyłu przeciwwaga
      const tail = pivot.y - (hook[1] * 0.46) / reach
      b.both(m => void beam(b.s, [x + side * 0.46, tail, m * 0.4], tipAt(m), 0.05, 0.06, blue, {caps: true}))
      // Skrzynia z kamieniami, żeby dwie osoby dały radę podnieść most
      b.s.box(x + side * 0.46, tail - 0.13, 0, 0.15, 0.15, 0.84, '#8a6440', {bottom: true, top: '#a9a5a8'})
    })
    b.part({...hinge, at: hook}, () => b.both(m => void stick(b.s, tipAt(m), [x + hook[0], hinge.y + hook[1], m * 0.37], 0.009, '#3a3d45')))
    b.both(m => {
      s.box(x, y - 0.2, m * 0.44, 0.08, 1.4, 0.08, beamC, {top: '#f0b45c'})
      beam(s, [x - side * 0.02, y + 0.42, m * 0.44], [x + side * 0.24, y - 0.05, m * 0.44], 0.05, 0.05, shade(beamC, 0.85))
    })
    beam(s, [x, top + 0.02, -0.5], [x, top + 0.02, 0.5], 0.09, 0.08, '#e8a94c', {caps: true})
  }
  // Bocian uważa, że to dla niego
  const [x, y] = [-leaf - 0.05, b.deck(-leaf) + 1.3]
  s.as({season: 'czysty'}, q => {
    for (const m of [-0.02, 0.02]) stick(q, [x, y, m], [x, y + 0.13, m], 0.007, '#d8322a')
    q.box(x, y + 0.13, 0, 0.13, 0.075, 0.075, '#f7f5ee', {taper: 0.8}).box(x + 0.065, y + 0.14, 0, 0.06, 0.05, 0.07, '#26262e')
    beam(q, [x - 0.05, y + 0.18, 0], [x - 0.08, y + 0.29, 0], 0.03, 0.03, '#f7f5ee')
    q.box(x - 0.085, y + 0.275, 0, 0.05, 0.045, 0.04, '#f7f5ee')
    stick(q, [x - 0.1, y + 0.3, 0], [x - 0.22, y + 0.27, 0], 0.009, '#e2542c')
  })
}

export function kryty(b: Span): void {
  const {s, end} = b
  const red = ['#a8402f', '#9a3a2b', '#b54a37'] as const
  const [half, eave, top] = [0.42, 0.72, 1.08]
  const low = Math.min(...b.knots().map(x => b.deck(x)))
  b.banks(half + 0.02, '#8f8a86')
  for (const x of b.n > 1 ? b.every(1.35) : []) b.pier(x, 0.26, 0.4, '#a5a09b', {nose: 0.14})
  b.slab(half, 0.1, '#6f4a2c')
  b.planks(0.35, WOOD, {wide: 0.16})
  const [x0, x1] = [-end - 0.08, end + 0.08]
  // Deski ścian z pasem okien w środku
  b.both(side => {
    const z = side * half
    b.every(0.2, x0, x1).forEach((x, i) => {
      const c = red[(i * 7) % 3]!
      const w = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 0.2))
      for (const m of [1, -1]) decal(s, m > 0 ? 0 : 2, x, low + 0.17, z, w - 0.012, 0.4, m === side ? c : shade(c, 0.6), 0, 0.012)
      for (const m of [1, -1])
        decal(s, m > 0 ? 0 : 2, x, low + 0.65, z, w - 0.012, 0.14, m === side ? shade(c, 0.94) : shade(c, 0.6), 0, 0.012)
    })
    for (const x of b.every(0.8, x0, x1)) s.box(x, low - 0.04, z, 0.05, eave + 0.04, 0.04, '#efe3cb')
    s.box(0, low + 0.36, z, x1 - x0, 0.025, 0.05, '#efe3cb', {bottom: true}).box(0, low + 0.56, z, x1 - x0, 0.025, 0.05, '#efe3cb', {
      bottom: true
    })
  })
  const roof = ['#6a7482', '#737d8b', '#626c7a'] as const
  const [e, r, over] = [low + eave - 0.04, low + top, half + 0.1]
  b.every(0.34, x0 - 0.1, x1 + 0.1).forEach((x, i, all) => {
    const w = (x1 - x0 + 0.2) / all.length / 2
    const c = roof[i % 3]!
    s.quad([x - w, e, over], [x + w, e, over], [x + w, r, 0], [x - w, r, 0], c).quad(
      [x + w, e, -over],
      [x - w, e, -over],
      [x - w, r, 0],
      [x + w, r, 0],
      c
    )
    s.quad([x - w, r - 0.03, 0], [x + w, r - 0.03, 0], [x + w, e - 0.03, over], [x - w, e - 0.03, over], '#4a3526').quad(
      [x - w, e - 0.03, -over],
      [x + w, e - 0.03, -over],
      [x + w, r - 0.03, 0],
      [x - w, r - 0.03, 0],
      '#4a3526'
    )
  })
  for (const side of [-1, 1] as const) {
    const x = side > 0 ? x1 : x0
    const face = side > 0 ? 1 : 3
    // Szczyt nad wjazdem i biała rama bramy
    for (const m of [1, -1]) {
      const p: Vec[] = [
        [x, low + eave, half],
        [x, low + eave, -half],
        [x, r - 0.03, 0]
      ]
      if (m * side > 0) s.tri(p[0]!, p[1]!, p[2]!, red[0])
      else s.tri(p[1]!, p[0]!, p[2]!, shade(red[0], 0.6))
    }
    for (const z of [-half, half]) s.box(x + side * 0.01, low - 0.05, z, 0.05, eave + 0.06, 0.09, '#efe3cb')
    beam(s, [x + side * 0.02, low + eave, -half - 0.04], [x + side * 0.02, low + eave, half + 0.04], 0.05, 0.09, '#efe3cb', {caps: true})
    for (const m of [-1, 1]) beam(s, [x + side * 0.1, e, m * over], [x + side * 0.1, r + 0.01, 0], 0.03, 0.06, '#efe3cb')
    write(s, face, x + side * 0.02, low + eave + 0.12, 0, 'CAŁUSY 2 ZŁ', 0.075, '#f7f0dc', {lift: 0.02, fit: 0.5})
  }
  b.lamps.push({x: 0, z: 0, r: 2.2, color: '#ffc978', power: 0.7})
}

export function kamienny(b: Span): void {
  const {s, end} = b
  const stone = '#b5a892'
  const holes = b.openings(Math.max(1, Math.round(b.n / 1.7)), 0.24)
  b.arcade(holes, 0.44, stone, {ring: '#d6c9b0', cover: 0.12, nose: 0.17, spring: WATER + 0.02, seg: 10})
  b.banks(0.45, '#a3967f', {long: 0.36})
  b.floor((i, f) => shade('#b9ad98', 0.92 + ((i * 7 + f * 3) % 5) * 0.035), {walk: '#c5b9a2'})
  b.strip(0.44, 0.012, '#a89b85')
  b.both(side => {
    b.wall(side * 0.44, 0.17, '#bcae96', {w: 0.085, cap: '#d8ccb4', from: -end - 0.3, to: end + 0.3, y: 0.01})
    // Pojedyncze ciosy odcinają się od muru
    for (const x of b.every(0.24)) {
      const r = b.random()
      const hole = holes.find(([p, q]) => x > p - 0.02 && x < q + 0.02)
      const y = b.deck(x) - (hole ? 0.075 : 0.1 + r * 0.25)
      decal(s, side > 0 ? 0 : 2, x + r * 0.08, y, side * 0.44, 0.1 + r * 0.06, 0.05, shade(stone, r > 0.5 ? 1.12 : 0.88), 0, 0.004)
    }
    for (const x of [-end - 0.3, end + 0.3])
      s.box(x, -0.1, side * 0.44, 0.15, 0.4, 0.15, '#c5b89f', {top: '#e0d5be'}).box(x, 0.3, side * 0.44, 0.1, 0.05, 0.1, '#d8ccb4', {
        taper: 0.4
      })
  })
  // Bluszcz i kot, który nie ustąpi
  s.as({season: 'lisc', hue: 9}, q => {
    for (let i = 0; i < 5; i++)
      q.ico(end - 0.1 - i * 0.075, 0.14 - i * 0.055 + (i % 2) * 0.03, 0.485, 0.075 - i * 0.006, i % 2 ? '#5f8a3f' : '#6f9a48', {
        seed: i,
        jag: 0.3,
        squash: 0.8
      })
  })
  const [x, y, z] = [-end * 0.3, b.deck(-end * 0.3) + 0.2, 0.44]
  s.as({season: 'czysty'}, q => {
    q.box(x, y, z, 0.13, 0.055, 0.06, '#3b3a44', {taper: 0.8}).box(x - 0.075, y + 0.025, z, 0.05, 0.05, 0.05, '#3b3a44')
    for (const m of [-1, 1]) q.box(x - 0.075, y + 0.07, z + m * 0.016, 0.014, 0.022, 0.012, '#3b3a44', {taper: 0.2})
    stick(q, [x + 0.06, y + 0.03, z], [x + 0.1, y - 0.07, z + 0.055], 0.01, '#3b3a44')
  })
}

export function zelbet(b: Span): void {
  const {s, end} = b
  const grey = '#b5b2aa'
  b.banks(0.46, '#a5a29a')
  b.slab(0.46, 0.13, grey, {top: '#c2bfb6'})
  for (const z of [-0.24, 0.24]) b.bar(z, -0.23, 0.11, 0.12, '#a5a29a')
  for (const x of b.n > 1 ? b.every(1.5) : []) {
    const top = b.deck(x) - 0.22
    s.box(x, BOTTOM, 0, 0.2, top - 0.12 - BOTTOM, 0.42, grey).box(x, top - 0.12, 0, 0.24, 0.12, 0.76, '#bfbcb3', {bottom: true})
    s.box(x, BOTTOM, 0, 0.34, WATER + 0.07 - BOTTOM, 0.56, '#8f8c86')
    // Zacieki: jedyna ozdoba
    b.both(side => decal(s, side > 0 ? 0 : 2, x + 0.04, top - 0.27, side * 0.21, 0.05, 0.3, '#8d8a82', 0, 0.004))
  }
  b.floor((i, f) => shade('#c2bfb6', 0.96 + ((i + f) % 2) * 0.05), {bed: '#a8a49b', walk: '#cbc8bf', edge: 0.45})
  b.both(side => b.fence(side * 0.435, '#4d86a5', {h: 0.21, gap: 0.3, bars: 3, r: 0.012, y: 0.04}))
  b.both(side => b.bar(side * 0.46, -0.05, 0.02, 0.05, (i, f) => (f === 1 ? '#d5d2c9' : i % 2 ? '#c9c6bc' : '#bfbcb2'), {max: 0.5}))
  const wide = Math.min(b.long * 0.9, 1.5)
  write(s, 0, -end + b.long / 2, b.deck(0) - 0.062, 0.473, 'WÓJCIE GDZIE ASFALT?', 0.09, '#c9403a', {lift: 0.004, fit: wide, bold: 1.6})
  write(s, 2, 0, b.deck(0) - 0.062, -0.473, 'KOCHAM ANETĘ Z KASY', 0.09, '#3b62a8', {lift: 0.004, fit: wide, bold: 1.6})
  if (b.load !== 'tor') for (const x of b.every(2.6)) b.lantern(x, -0.435, 0.62, '#7d8794')
}
