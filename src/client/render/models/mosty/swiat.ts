import {leafOf} from '../../../../shared/zwodzone.ts'
import {type Shape, shade, type Vec} from '../../kit.ts'
import {write} from '../napisy.ts'
import {beam, decal, roof, stick} from '../tools.ts'
import {BOTTOM, flag, type Span, WATER} from './klocki.ts'

// Mosty z pocztówek, na których coś stoi: sklepy, święci, wieże, dłonie i smok

/** Święty na cokole. Każdy trzyma co innego, jeden telefon. */
function saint(s: Shape, x: number, y: number, z: number, side: number, i: number): void {
  const tones = ['#8a8274', '#776f64', '#9a9284'] as const
  const c = tones[i % 3]!
  s.box(x, y, z, 0.15, 0.13, 0.12, '#c7b48f', {taper: 0.88}).box(x, y + 0.13, z, 0.16, 0.025, 0.13, '#d8c7a4', {bottom: true})
  const f = y + 0.155
  s.box(x, f, z, 0.1, 0.17, 0.075, c, {taper: 0.72}).ico(x, f + 0.205, z, 0.035, c, {seed: i})
  const out = side * 0.05
  if (i % 4 === 0) {
    // Krzyż
    stick(s, [x + 0.06, f + 0.03, z], [x + 0.075, f + 0.32, z], 0.01, c)
    stick(s, [x + 0.03, f + 0.26, z], [x + 0.115, f + 0.27, z], 0.01, c)
  } else if (i % 4 === 1) {
    // Selfie z Pragą
    stick(s, [x, f + 0.13, z], [x + 0.11, f + 0.24, z + out], 0.013, c)
    s.as({season: 'czysty', neon: 0.4}, q => q.box(x + 0.12, f + 0.23, z + out, 0.012, 0.05, 0.028, '#7fd0f0'))
  } else if (i % 4 === 2) {
    for (const m of [-1, 1]) stick(s, [x + m * 0.03, f + 0.14, z], [x + m * 0.085, f + 0.24, z + out * 0.6], 0.013, c)
    s.as({season: 'czysty', gloss: 0.9}, q => q.cylinder(x, f + 0.25, z, 0.05, 0.008, '#e0b23c', {sides: 7}))
  } else {
    // Gołąb wie, gdzie usiąść
    s.as({season: 'czysty'}, q =>
      q.box(x, f + 0.235, z, 0.05, 0.032, 0.03, '#aab4c0', {taper: 0.7}).box(x + 0.03, f + 0.255, z, 0.02, 0.022, 0.02, '#8f9bab')
    )
    stick(s, [x - 0.03, f + 0.13, z], [x - 0.06, f + 0.04, z + out], 0.013, c)
  }
}

export function karola(b: Span): void {
  const {s, end} = b
  const stone = '#b39e78'
  const holes = b.openings(Math.max(2, Math.round(b.long / 1.4)), 0.26)
  b.arcade(holes, 0.45, stone, {ring: '#cbb891', cover: 0.12, nose: 0.2, spring: WATER + 0.02, seg: 9})
  b.banks(0.47, '#a08c69', {long: 0.44, cap: '#bba884'})
  b.strip(0.45, 0.012, '#a8956f')
  b.floor((i, f) => shade('#b7a582', 0.9 + ((i * 7 + f * 3) % 5) * 0.045), {walk: '#c2b08b', edge: 0.44, max: 0.16})
  b.both(side => b.wall(side * 0.45, 0.15, '#b8a47e', {w: 0.07, cap: '#d2c19c', from: -end - 0.2, to: end + 0.2, y: 0.01}))
  // Święci stoją nad filarami, a latarnie między nimi
  const seats = holes.slice(1).map(([x0]) => x0 - 0.13)
  seats.forEach((x, i) => b.both(side => saint(s, x, b.deck(x) + 0.16, side * 0.47, side, i * 2 + (side > 0 ? 0 : 1))))
  holes.forEach(([x0, x1], i) => b.lantern((x0 + x1) / 2, (i % 2 ? -1 : 1) * 0.45, 0.42, '#3a3d45', {y: 0.17}))
  // Wieża mostecka z bramą, dachem i czterema wieżyczkami
  const x = -end - 0.1
  const y = b.deck(x)
  const dark = '#8f7d60'
  b.both(side => s.box(x, BOTTOM, side * 0.49, 0.42, y + 0.72 - BOTTOM, 0.22, dark))
  s.box(x, y + 0.72, 0, 0.42, 0.72, 1.2, dark)
  // Ostrołuk w bramie
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      const px = x + face * 0.21
      const p = (yy: number, zz: number): Vec => [px, yy, zz]
      const [a, c, d] = [p(y + 0.6, side * 0.38), p(y + 0.72, 0), p(y + 0.72, side * 0.38)]
      if (face * side > 0) s.tri(a, d, c, shade(dark, 1.08))
      else s.tri(a, c, d, shade(dark, 1.08))
    }
  s.quad(
    [x - 0.21, y + 0.718, 0.38],
    [x - 0.21, y + 0.718, -0.38],
    [x + 0.21, y + 0.718, -0.38],
    [x + 0.21, y + 0.718, 0.38],
    shade(dark, 0.55)
  )
  for (const face of [1, 3] as const) {
    const fx = x + (face === 1 ? 0.21 : -0.21)
    for (const m of [-0.3, 0, 0.3]) {
      decal(s, face, fx, y + 1.08, m, 0.16, 0.34, '#a8946f')
      decal(s, face, fx, y + 1.1, m, 0.075, 0.2, '#3a2f33', 0, 0.012)
    }
    decal(s, face, fx, y + 0.86, 0, 1.1, 0.035, '#cbb891')
  }
  for (const side of [0, 2] as const) for (const m of [-0.1, 0.1]) decal(s, side, x + m, y + 1.1, side ? -0.6 : 0.6, 0.07, 0.2, '#3a2f33')
  s.box(x, y + 1.44, 0, 0.5, 0.06, 1.28, '#b8a47e', {bottom: true})
  const slate = '#4d5566'
  for (const [dx, dz] of [
    [-0.2, -0.58],
    [-0.2, 0.58],
    [0.2, -0.58],
    [0.2, 0.58]
  ] as const)
    s.box(x + dx, y + 1.4, dz, 0.1, 0.2, 0.1, dark).cylinder(x + dx, y + 1.6, dz, 0.085, 0.24, slate, {r2: 0, sides: 4, turn: Math.PI / 4})
  // Kopertowy dach z kulami na kalenicy
  const [base, top] = [y + 1.5, y + 2.12]
  s.quad([x + 0.22, base, 0.56], [x + 0.22, base, -0.56], [x, top, -0.22], [x, top, 0.22], slate).quad(
    [x - 0.22, base, -0.56],
    [x - 0.22, base, 0.56],
    [x, top, 0.22],
    [x, top, -0.22],
    slate
  )
  s.tri([x - 0.22, base, 0.56], [x + 0.22, base, 0.56], [x, top, 0.22], shade(slate, 0.9)).tri(
    [x + 0.22, base, -0.56],
    [x - 0.22, base, -0.56],
    [x, top, -0.22],
    shade(slate, 0.9)
  )
  s.as({season: 'czysty', gloss: 0.9}, q => {
    for (const m of [-0.22, 0.22]) q.ico(x, top + 0.05, m, 0.04, '#e0b23c')
  })
}

export function rialto(b: Span): void {
  const {s, end} = b
  const white = '#e9e2d3'
  const pier = 0.12
  b.arcade([[-end + pier, end - pier]], 0.5, '#ddd5c4', {ring: '#f2ecdf', cover: 0.11, spring: WATER, seg: 12})
  b.banks(0.54, '#c9c0ae', {long: 0.42, cap: '#ddd5c4'})
  b.both(side => {
    s.box(-end + pier / 2, BOTTOM, 0, pier, b.deck(-end) - BOTTOM, 1, '#d0c7b5')
    s.box(side * (end - pier / 2), BOTTOM, 0, pier, b.deck(end) - BOTTOM, 1, '#d0c7b5')
    b.bar(side * 0.5, -0.03, 0.06, 0.05, white)
    b.fence(side * 0.5, '#f2ecdf', {h: 0.13, gap: 0.14, bars: 1, r: 0.014, y: 0.02})
  })
  // Schody w środku, sklepiki po bokach
  b.run(
    [
      [0.2, 0.03],
      [-0.2, 0.03]
    ],
    i => shade('#c9bda8', i % 2 ? 1.06 : 0.92),
    {from: -end - 0.25, to: end + 0.25, max: 0.08}
  )
  b.strip(0.5, 0.014, '#cfc5b2')
  const wide = 0.3
  const half = Math.max(1, Math.floor((end - 0.22) / wide))
  const tiles = ['#b9694a', '#c0714f', '#a95d42'] as const
  const wares = ['#d8453a', '#f0bf2a', '#4f86c0', '#5fa845', '#b05a9a', '#e5822c'] as const
  for (let i = 1; i <= half; i++)
    for (const m of [-1, 1]) {
      const x = m * (0.22 + (i - 0.5) * wide)
      const y = b.deck(x) - 0.03
      b.both(side => {
        const z = side * 0.335
        s.box(x, y, z, wide - 0.02, 0.34, 0.2, white)
        for (const face of [0, 2] as const) {
          const plane = z + (face ? -0.1 : 0.1)
          decal(s, face, x, y + 0.17, plane, 0.16, 0.24, '#5a4a40', 0.5)
          decal(s, face, x, y + 0.31, plane, 0.2, 0.025, '#cfc5b2', 0, 0.01)
        }
        // Magnesy, maski i jeszcze raz magnesy
        const inner = side > 0 ? 2 : 0
        for (let k = 0; k < 4; k++)
          decal(
            s,
            inner,
            x - 0.054 + k * 0.036,
            y + 0.12 + (k % 2) * 0.05,
            z - side * 0.1,
            0.026,
            0.03,
            wares[(i * 3 + k + (m > 0 ? 2 : 0)) % 6]!,
            0,
            0.014
          )
        s.gable(x, y + 0.34, z, wide + 0.015, 0.09, 0.26, tiles[(i + (side > 0 ? 1 : 0)) % 3]!, {wall: white})
      })
    }
  // Na szczycie brama, pod którą każdy musi mieć zdjęcie
  const y = b.deck(0)
  for (const dx of [-0.15, 0.15]) b.both(side => s.box(dx, y - 0.02, side * 0.3, 0.09, 0.52, 0.3, white))
  for (const face of [-1, 1]) {
    const x = face * 0.195
    beam(s, [x, y + 0.52, -0.47], [x, y + 0.52, 0.47], 0.07, 0.07, '#f2ecdf', {caps: true})
  }
  roof(s, 0, y + 0.55, 0, 0.5, 0.2, 0.98, '#b9694a', {along: 'x', wall: white})
  b.lamps.push({x: 0, z: 0, r: 2.4, color: '#ffc978', power: 0.9})
  // Gondola czeka na resztę
  if (b.n > 1) {
    const [gx, gz] = [end * 0.2, 0.86]
    s.as({season: 'czysty', gloss: 0.5}, q => {
      const hull: Vec[] = [
        [gx - 0.42, WATER + 0.16, gz],
        [gx - 0.3, WATER + 0.03, gz],
        [gx + 0.25, WATER + 0.03, gz],
        [gx + 0.4, WATER + 0.2, gz]
      ]
      q.tube(hull, 0.045, '#26262e', {sides: 5, r2: 0.03})
      q.box(gx, WATER + 0.05, gz, 0.4, 0.045, 0.12, '#26262e', {top: '#b8322a'})
      q.box(gx - 0.27, WATER + 0.08, gz, 0.045, 0.15, 0.045, '#f7f5ee')
        .box(gx - 0.27, WATER + 0.1, gz, 0.048, 0.022, 0.048, '#d8322a')
        .box(gx - 0.27, WATER + 0.15, gz, 0.048, 0.022, 0.048, '#d8322a')
      q.box(gx - 0.27, WATER + 0.23, gz, 0.045, 0.045, 0.045, '#f0c9a4').cylinder(gx - 0.27, WATER + 0.272, gz, 0.05, 0.016, '#e8cf8a', {
        sides: 7
      })
      stick(q, [gx - 0.22, WATER + 0.22, gz + 0.03], [gx - 0.38, WATER - 0.06, gz + 0.15], 0.009, '#a87a48')
    })
  }
}

export function wekio(b: Span): void {
  const {s, end} = b
  const walls = ['#e0b45c', '#d99a5a', '#ead08c', '#cf8a55', '#e6c07a', '#d9a888'] as const
  const holes = b.openings(Math.max(1, Math.round(b.long / 1.7)), 0.3)
  b.arcade(holes, 0.42, '#b89a72', {ring: '#cdb189', cover: 0.12, nose: 0.2, spring: WATER + 0.03, seg: 9})
  b.banks(0.46, '#a58a66', {long: 0.4, cap: '#bfa47d'})
  b.strip(0.42, 0.012, '#a99676')
  b.run(
    [
      [0.2, 0.03],
      [-0.2, 0.03]
    ],
    i => shade('#b3a184', i % 2 ? 1.05 : 0.93),
    {from: -end - 0.25, to: end + 0.25, max: 0.14}
  )
  // Kamieniczki wiszą nad wodą na zastrzałach, a w połowie zostaje prześwit na zdjęcie
  const gap = b.n > 2 ? 0.24 : 0
  const parts: [number, number][] = [
    [-end, -gap],
    [gap, end]
  ]
  b.both(side => {
    let k = side > 0 ? 0 : 3
    for (const [from, to] of parts)
      for (const x of b.every(0.36, from, to)) {
        k++
        const w = (to - from) / Math.max(1, Math.round((to - from) / 0.36))
        const h = 0.42 + b.random() * 0.2
        const deep = 0.3 + (k % 3) * 0.035
        const z = side * (0.22 + deep / 2)
        const y = b.deck(x) - 0.02
        const c = walls[k % 6]!
        s.box(x, y, z, w - 0.008, h, deep, c, {bottom: true})
        roof(s, x, y + h, z, w + 0.02, 0.1, deep + 0.08, ['#b8573a', '#c56a48', '#a94f36'][k % 3]!, {along: 'x', wall: c})
        const [inner, outer] = side > 0 ? ([2, 0] as const) : ([0, 2] as const)
        // Od strony wody okiennice, od ulicy witryna ze złotem
        for (const m of w > 0.3 ? [-0.08, 0.08] : [0]) {
          decal(s, outer, x + m, y + h - 0.13, side * (0.22 + deep), 0.062, 0.1, '#54707f', 0.8)
          decal(s, outer, x + m, y + h - 0.075, side * (0.22 + deep), 0.09, 0.016, '#6f8a5c', 0, 0.012)
        }
        decal(s, outer, x, y + 0.13, side * (0.22 + deep), 0.09, 0.08, '#6f5a48', 0.4)
        decal(s, inner, x, y + 0.16, side * 0.22, w * 0.66, 0.2, '#5a3d2a')
        s.as({season: 'czysty', gloss: 0.9}, q => {
          for (const m of [-0.07, 0, 0.07]) decal(q, inner, x + m, y + 0.13, side * 0.22, 0.026, 0.026, '#f0c52a', 0.5, 0.014)
        })
        for (const m of [-w * 0.32, w * 0.32])
          stick(s, [x + m, y - 0.22, side * 0.42], [x + m, y, side * (0.22 + deep - 0.02)], 0.014, '#6f4a2c')
      }
  })
  // Korytarz książąt biegnie górą po jednej stronie
  const top = 0.72
  b.run(
    [
      [-0.24, top - 0.04],
      [-0.24, top + 0.12],
      [-0.48, top + 0.12],
      [-0.48, top - 0.04]
    ],
    (_, f) => (f === 1 ? '#b8573a' : '#ead9ac'),
    {loop: true}
  )
  b.run(
    [
      [-0.21, top + 0.11],
      [-0.36, top + 0.2],
      [-0.51, top + 0.11]
    ],
    '#b8573a'
  )
  for (const x of b.every(0.32))
    for (const side of [0, 2] as const) decal(s, side, x, b.deck(x) + top + 0.045, side ? -0.48 : -0.24, 0.055, 0.055, '#54707f', 0.8)
  if (gap)
    for (const x of [-gap + 0.04, 0, gap - 0.04]) {
      s.box(x, b.deck(x), -0.44, 0.05, top - 0.04, 0.05, '#ead9ac')
      s.box(x, b.deck(x), 0.4, 0.04, 0.17, 0.04, '#cdb189')
    }
  if (gap) b.bar(0.4, 0.17, 0.06, 0.03, '#d8c39a', {from: -gap, to: gap})
  b.lamps.push({x: 0, z: 0.1, r: 2.4, color: '#ffc978', power: 0.9})
}

export function dlonie(b: Span): void {
  const {s, end} = b
  const gold = '#e0a93a'
  b.banks(0.38, '#9a968e', {cap: '#b5b1a8'})
  b.run(
    [
      [0.3, -0.07],
      [0.34, 0.012],
      [-0.34, 0.012],
      [-0.3, -0.07]
    ],
    (_, f) => (f === 1 ? '#c98a3f' : gold),
    {from: -end - 0.15, to: end + 0.15, loop: true}
  )
  b.floor((i, f) => shade('#b9803f', 0.92 + ((i * 3 + f) % 4) * 0.05), {half: 0.24, max: 0.14})
  s.as({season: 'czysty', gloss: 0.85}, () => b.both(side => b.fence(side * 0.33, '#f0c04a', {h: 0.17, gap: 0.26, bars: 2, r: 0.014})))
  s.as({season: 'kwiat'}, q => {
    for (const x of b.every(0.16))
      b.both(
        side =>
          void q.ico(x, b.deck(x) + 0.045, side * 0.275, 0.042, b.random() < 0.5 ? '#a56ac0' : '#c08ad8', {
            squash: 0.8,
            seed: Math.floor(x * 50)
          })
      )
  })
  const at = b.n >= 5 ? [-end * 0.42, end * 0.42] : [0]
  at.forEach((x, i) => hand(b, x, i % 2 ? -1 : 1))
}

/** Kamienna dłoń wyrasta z wody i podpiera pomost od spodu; `side` mówi, z której strony jest kciuk */
function hand(b: Span, x: number, side: 1 | -1): void {
  const {s} = b
  const y = b.deck(x)
  const stone = ['#a8a59b', '#9a978d', '#b5b2a8'] as const
  const moss = '#8a9a62'
  const p = (dx: number, yy: number, z: number): Vec => [x + dx, yy, z * side]
  // Przedramię w kamiennym rękawie
  s.tube([p(0, BOTTOM, 0.56), p(0, y - 0.62, 0.42), p(0, y - 0.3, 0.2)], 0.24, stone[0], {sides: 8, r2: 0.2, caps: false})
  s.box(x, y - 0.34, side * 0.03, 0.54, 0.2, 0.62, stone[2], {bottom: true, taper: 1.06})
  // Cztery palce zaginają się nad poręcz z drugiej strony, kciuk trzyma od tej
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 0.15
    const tall = [0.3, 0.38, 0.36, 0.26][i]!
    s.tube(
      [p(dx * 0.9, y - 0.22, -0.2), p(dx, y - 0.16, -0.42), p(dx * 1.05, y + tall * 0.55, -0.47), p(dx * 1.05, y + tall, -0.36)],
      0.068,
      stone[i % 3]!,
      {sides: 6, r2: 0.05}
    )
    // Paznokieć, starannie
    s.box(x + dx * 1.05, y + tall - 0.02, side * -0.33, 0.055, 0.06, 0.03, '#c9c6bc')
  }
  s.tube([p(-0.2, y - 0.24, 0.24), p(-0.3, y - 0.1, 0.42), p(-0.27, y + 0.2, 0.43), p(-0.2, y + 0.3, 0.34)], 0.08, stone[1], {
    sides: 6,
    r2: 0.055
  })
  s.as({season: 'trawa'}, q => {
    for (const [dx, yy, z] of [
      [0.1, y - 0.55, 0.62],
      [-0.12, y - 0.4, 0.46],
      [0.18, y - 0.18, 0.33],
      [-0.05, WATER + 0.1, 0.74]
    ] as const)
      q.ico(x + dx, yy, side * z, 0.075, moss, {squash: 0.6, jag: 0.25, seed: Math.floor(dx * 90)})
  })
}

export function taler(b: Span): void {
  const {s, end} = b
  const stone = '#d2c19e'
  const pale = '#e6d9bb'
  const blue = '#6fb0cf'
  const slate = '#5f6f86'
  const z = 0.45
  const pier = 0.62
  const towers = [-1, 1].map(side => side * (leafOf(b.type, b.n).half + pier / 2))
  // Skrzydła zaczynają się w bramach wież
  const leaf = towers[1]! - 0.25
  b.banks(0.52, '#b9a884', {long: 0.42, cap: '#cfbf9c'})
  const deck = (o: {from?: number; to?: number}): void => {
    b.slab(0.46, 0.09, '#5f8fae', o)
    b.floor((i, f) => shade('#a59c90', 0.95 + ((i + f) % 2) * 0.05), {walk: '#c3b79f', edge: 0.43, ...o})
    b.both(side => {
      b.fence(side * 0.445, blue, {h: 0.15, gap: 0.24, bars: 2, r: 0.012, y: 0.03, post: '#f2f0ea', ...o})
      b.bar(side * 0.465, -0.06, 0.02, 0.05, '#f2f0ea', o)
    })
  }
  deck({to: -leaf})
  deck({from: leaf})
  const low = 0.92
  for (const x of towers) {
    const y = b.deck(x)
    b.pier(x, pier, 0.56, '#b9a884', {top: y - 0.06, nose: 0.24})
    b.both(side => s.box(x, y - 0.08, side * 0.46, 0.5, low + 0.08, 0.2, stone))
    s.box(x, y + low - 0.1, 0, 0.5, 0.78, 1.12, stone, {bottom: true})
    for (const [up, h] of [
      [low - 0.12, 0.05],
      [low + 0.28, 0.04],
      [low + 0.66, 0.05]
    ] as const)
      s.box(x, y + up, 0, 0.53, h, 1.15, pale, {bottom: true})
    for (const face of [1, 3] as const)
      for (const m of [-0.24, 0, 0.24]) {
        decal(s, face, x + (face === 1 ? 0.25 : -0.25), y + low + 0.13, m, 0.13, 0.2, '#54707f', 0.8)
        decal(s, face, x + (face === 1 ? 0.25 : -0.25), y + low + 0.48, m, 0.1, 0.22, '#54707f', 0.8)
      }
    for (const face of [0, 2] as const)
      for (const m of [-0.1, 0.1]) {
        decal(s, face, x + m, y + low + 0.48, face ? -0.56 : 0.56, 0.09, 0.22, '#54707f', 0.8)
        decal(s, face, x + m, y + low + 0.13, face ? -0.56 : 0.56, 0.09, 0.2, '#54707f', 0.8)
        decal(s, face, x + m, y + 0.42, face ? -0.56 : 0.56, 0.08, 0.26, '#54707f', 0.8)
      }
    const top = y + low + 0.68
    for (const dx of [-0.23, 0.23])
      for (const dz of [-0.53, 0.53]) {
        s.cylinder(x + dx, y - 0.05, dz, 0.075, top + 0.16 - y, pale, {sides: 6}).cylinder(x + dx, top + 0.11, dz, 0.095, 0.28, slate, {
          r2: 0,
          sides: 6
        })
        s.as({season: 'czysty', gloss: 0.9}, q => void stick(q, [x + dx, top + 0.38, dz], [x + dx, top + 0.45, dz], 0.012, '#e0b23c'))
      }
    // Stromy dach
    const [a, h] = [top + 0.02, 0.52]
    s.quad([x + 0.2, a, 0.42], [x + 0.2, a, -0.42], [x + 0.03, a + h, -0.16], [x + 0.03, a + h, 0.16], slate).quad(
      [x - 0.2, a, -0.42],
      [x - 0.2, a, 0.42],
      [x - 0.03, a + h, 0.16],
      [x - 0.03, a + h, -0.16],
      slate
    )
    s.quad([x - 0.2, a, 0.42], [x + 0.2, a, 0.42], [x + 0.03, a + h, 0.16], [x - 0.03, a + h, 0.16], shade(slate, 0.9)).quad(
      [x + 0.2, a, -0.42],
      [x - 0.2, a, -0.42],
      [x - 0.03, a + h, -0.16],
      [x + 0.03, a + h, -0.16],
      shade(slate, 0.9)
    )
    s.box(x, a + h - 0.01, 0, 0.08, 0.035, 0.34, '#e0b23c')
    b.lamps.push({x, z: 0, r: 2.4, color: '#ffc978', power: 0.9})
  }
  const up = b.deck(leaf) + low + 0.32
  for (const side of [-1, 1] as const) {
    const o = side < 0 ? {from: -leaf, to: 0} : {from: 0, to: leaf}
    b.part({x: side * leaf, y: b.deck(side * leaf) - 0.06, side, road: true}, () => {
      deck(o)
      // Skrzydła nie domykają się o jeden palec
      decal(b.s, side > 0 ? 3 : 1, side * 0.012, b.deck(0) + 0.03, 0, 0.9, 0.02, '#3a3d45')
    })
    // Górne pomosty też wstają. W Londynie by się nie zgodzili, ale tam nie pływa galeon.
    b.part({x: side * leaf, y: up, side}, () =>
      b.both(m => {
        const mid = (side * leaf) / 2
        b.s.box(mid, up, m * 0.3, leaf, 0.045, 0.16, blue, {bottom: true})
        b.s.box(mid, up + 0.2, m * 0.3, leaf, 0.035, 0.18, '#f2f0ea', {bottom: true})
        const cells = Math.max(2, Math.round(leaf / 0.17))
        for (let i = 0; i < cells; i++) {
          const [p, q] = [o.from + (leaf * i) / cells, o.from + (leaf * (i + 1)) / cells]
          stick(b.s, [p, up + 0.04, m * 0.375], [q, up + 0.2, m * 0.375], 0.011, '#f2f0ea')
          stick(b.s, [p, up + 0.2, m * 0.375], [q, up + 0.04, m * 0.375], 0.011, blue)
        }
      })
    )
  }
  b.both(side => {
    // Zwisające wstęgi do brzegów
    for (const [t, m] of [
      [towers[0]!, -1],
      [towers[1]!, 1]
    ] as const) {
      const a: Vec = [t + m * 0.25, b.deck(t) + low + 0.05, side * z]
      const c: Vec = [m * (end + 0.1), 0.4, side * z]
      const y = b.cable(a, c, 0.16, 0.026, blue, 6)
      for (const x of b.every(0.22, Math.min(a[0], c[0]), Math.max(a[0], c[0])))
        if (Math.abs(x) < end) stick(s, [x, b.deck(x), side * z], [x, y(x), side * z], 0.009, '#f2f0ea')
    }
  })
  for (const side of [-1, 1]) {
    const x = side * (end + 0.1)
    b.both(m => {
      s.box(x, BOTTOM, m * 0.52, 0.2, 0.46 - BOTTOM, 0.16, stone, {top: pale}).cylinder(x, 0.46, m * 0.52, 0.11, 0.14, slate, {
        r2: 0,
        sides: 4,
        turn: Math.PI / 4
      })
    })
  }
  flag(s, towers[0]!, b.deck(towers[0]!) + low + 1.22, 0, 0.26, ['#2f4a8f', '#f7f5ee', '#d8322a'], 0.22)
}

export function smok(b: Span): void {
  const {s, end} = b
  const gold = '#e6a92c'
  const deep = '#c9811f'
  const z = -0.47
  b.banks(0.5, '#a8a49b', {cap: '#c4c0b6'})
  b.slab(0.47, 0.1, '#cfd3d6', {top: '#b9bdc0'})
  b.floor((i, f) => shade('#93959c', 0.95 + ((i + f) % 2) * 0.05), {walk: '#c9ccce', edge: 0.44})
  b.fence(0.45, '#e0a92e', {h: 0.15, gap: 0.36, bars: 2, r: 0.011, y: 0.04})
  const waves = Math.max(2, Math.round(b.long / 2))
  const w = b.long / waves
  for (let i = 1; i < waves; i++) b.pier(-end + i * w, 0.24, 0.5, '#b5b1a7', {nose: 0.16})
  // Grzbiet faluje: zanurza się przy filarach i wynurza nad jezdnią
  const spine = (t: number): Vec => {
    const x = -end - 0.12 + (b.long + 0.1) * t
    const hump = Math.sin(((x + end) / w) * Math.PI) ** 2
    return [x, b.deck(x) - 0.12 + hump * 0.72, z - 0.02]
  }
  const seg = waves * 7
  const points = Array.from({length: seg + 1}, (_, i) => spine(i / seg))
  s.as({season: 'czysty', gloss: 0.6}, q => {
    q.tube(points, 0.05, gold, {sides: 7, r2: 0.105, caps: false})
    for (let i = 1; i < seg; i++) {
      const [px, py, pz] = points[i]!
      const r = 0.05 + (0.055 * i) / seg
      // Grzebień i pręty, na których wisi pomost
      q.tri([px - 0.05, py + r * 0.9, pz + 0.004], [px + 0.05, py + r * 0.9, pz + 0.004], [px - 0.03, py + r + 0.085, pz], '#e2542c').tri(
        [px + 0.05, py + r * 0.9, pz - 0.004],
        [px - 0.05, py + r * 0.9, pz - 0.004],
        [px - 0.03, py + r + 0.085, pz],
        '#e2542c'
      )
      if (py > b.deck(px) + 0.2) stick(q, [px, b.deck(px), z], [px, py - r, pz], 0.012, deep)
    }
    const [tx, ty, tz] = points[0]!
    q.tri([tx + 0.05, ty, tz], [tx - 0.16, ty + 0.16, tz], [tx - 0.02, ty + 0.03, tz + 0.03], '#e2542c').tri(
      [tx + 0.05, ty, tz],
      [tx - 0.02, ty + 0.03, tz + 0.03],
      [tx - 0.16, ty + 0.16, tz],
      '#e2542c'
    )
    // Szyja i łeb patrzą na wjazd
    const [hx, hy, hz] = points[seg]!
    q.tube(
      [
        [hx - 0.02, hy, hz],
        [hx + 0.12, hy + 0.3, hz],
        [hx + 0.1, hy + 0.62, hz + 0.02],
        [hx + 0.2, hy + 0.78, hz + 0.05]
      ],
      0.105,
      gold,
      {sides: 7, r2: 0.09, caps: false}
    )
    const [x, y, zz] = [hx + 0.27, hy + 0.74, hz + 0.06]
    q.box(x, y, zz, 0.24, 0.16, 0.2, gold, {taper: 0.82, bottom: true})
      .box(x + 0.18, y + 0.02, zz, 0.2, 0.085, 0.15, '#f0bd48', {taper: 0.86, bottom: true})
      .box(x + 0.16, y - 0.05, zz, 0.18, 0.04, 0.12, deep, {bottom: true})
    for (const m of [-1, 1]) {
      q.tube(
        [
          [x - 0.08, y + 0.14, zz + m * 0.07],
          [x - 0.2, y + 0.24, zz + m * 0.1],
          [x - 0.24, y + 0.36, zz + m * 0.09]
        ],
        0.026,
        '#f7ecd0',
        {sides: 5, r2: 0.006}
      )
      q.box(x + 0.25, y + 0.1, zz + m * 0.045, 0.03, 0.03, 0.03, deep)
      q.tri([x - 0.1, y + 0.1, zz + m * 0.1], [x - 0.02, y + 0.02, zz + m * 0.1], [x - 0.2, y + 0.02, zz + m * 0.24], '#e2542c').tri(
        [x - 0.1, y + 0.1, zz + m * 0.1],
        [x - 0.2, y + 0.02, zz + m * 0.24],
        [x - 0.02, y + 0.02, zz + m * 0.1],
        '#e2542c'
      )
    }
    // W soboty zieje ogniem, na co dzień nosi okulary
    q.box(x + 0.09, y + 0.1, zz, 0.05, 0.055, 0.215, '#26262e')
  })
  s.as({neon: 1, season: 'czysty'}, q => {
    const [hx, hy, hz] = points[seg]!
    q.tube(
      [
        [hx + 0.53, hy + 0.75, hz + 0.06],
        [hx + 0.66, hy + 0.72, hz + 0.07],
        [hx + 0.84, hy + 0.78, hz + 0.08]
      ],
      0.035,
      '#ff8a2a',
      {sides: 5, r2: 0.09}
    )
    q.ico(hx + 0.88, hy + 0.79, hz + 0.08, 0.1, ['#ffcf4a', '#ff9a2e'], {jag: 0.35, seed: 4})
  })
  b.lamps.push({x: end + 0.7, z, r: 2.6, color: '#ff9a4a', power: 1})
  write(s, 0, 0, b.deck(0) - 0.045, 0.473, 'NIE KARMIĆ', 0.075, '#c9403a', {lift: 0.004, fit: 0.8, bold: 1.5})
}
