import {type Shape, shade, type Vec} from '../../kit.ts'
import {write} from '../napisy.ts'
import {beam, decal, stick} from '../tools.ts'
import {battlement, BOTTOM, flag, OVERHEAD, type Span, WATER} from './klocki.ts'
import {trestle, WOOD} from './proste.ts'

// Mosty, po których jedzie pociąg

/** Sowa ma list i dużo czasu */
function owl(s: Shape, x: number, y: number, z: number): void {
  s.as({season: 'czysty'}, q => {
    q.cylinder(x, y, z, 0.045, 0.1, '#f2ede0', {r2: 0.038, sides: 7}).ico(x, y + 0.115, z, 0.05, '#f7f3e8')
    for (const m of [-1, 1]) {
      q.box(x + m * 0.046, y + 0.02, z, 0.014, 0.075, 0.055, '#cfc6b3')
      decal(q, 0, x + m * 0.02, y + 0.125, z + 0.046, 0.026, 0.026, '#f0bf2a').box(
        x + m * 0.02,
        y + 0.12,
        z + 0.05,
        0.01,
        0.012,
        0.008,
        '#26262e'
      )
    }
    q.box(x, y + 0.03, z + 0.05, 0.06, 0.04, 0.01, '#f7f5ee').box(x, y + 0.044, z + 0.056, 0.014, 0.014, 0.006, '#c9403a')
  })
}

export function kozlowy(b: Span): void {
  const {s, end} = b
  const log = '#7d5b3c'
  const at = b.every(0.52)
  for (const x of at) trestle(b, x, 0.36, log, {spread: 0.2, r: 0.04})
  for (const z of [-0.2, 0.2]) b.bar(z, -0.06, 0.1, 0.1, '#6f4f33', {from: -end - 0.2, to: end + 0.2})
  // Mostownice wystają poza tor, a na ich końcach leży odbojnica
  for (const x of b.every(0.2)) s.box(x, b.deck(x) + 0.012, 0, 0.09, 0.034, 0.78, WOOD[Math.floor(b.random() * 4)]!)
  b.both(side => {
    b.bar(side * 0.36, 0.045, 0.045, 0.04, '#8a6440')
    b.fence(side * 0.4, '#a87a48', {h: 0.24, gap: 0.52, bars: 2, r: 0.014, y: 0.03})
    // Podłużne zastrzały między kozłami
    at.forEach((x, i) => {
      const next = at[i + 1]
      if (next !== undefined) stick(s, [x, WATER + 0.03, side * 0.5], [next, b.deck(next) - 0.16, side * 0.35], 0.018, '#6b4c31')
    })
  })
  b.banks(0.4, '#8d8780')
  if (b.load === 'goly') b.planks(0.2, WOOD, {wide: 0.12, y: 0.03, thick: 0.012})
  // Bóbr nie jest zatrudniony, pracuje społecznie
  const [x, z] = [at[Math.floor(at.length / 2)]! + 0.12, 0.62]
  s.as({season: 'czysty'}, q => {
    const y = WATER
    q.ico(x + 0.03, y + 0.02, z, 0.1, '#7a4f30', {squash: 0.85, seed: 3}).ico(x - 0.03, y + 0.12, z - 0.02, 0.062, '#8a5c38', {seed: 4})
    q.box(x - 0.09, y + 0.085, z - 0.03, 0.02, 0.035, 0.022, '#f7f0dc')
    q.box(x + 0.16, y - 0.01, z + 0.02, 0.12, 0.022, 0.08, '#4a3526')
  })
}

export function kratownica(b: Span): void {
  const {s, end} = b
  const paint = '#3f8078'
  const light = '#57998f'
  const z = 0.43
  const high = OVERHEAD
  const panels = Math.max(2, Math.round(b.long / 0.92))
  const wide = b.long / panels
  b.banks(0.48, '#a39a90', {cap: '#c2b9ad'})
  b.both(side => {
    b.bar(side * 0.42, -0.14, 0.1, 0.15, paint)
    b.bar(side * z, high, 0.1, 0.09, light, {from: -end + wide - 0.05, to: end - wide + 0.05})
  })
  for (const zz of [-0.17, 0.17]) b.bar(zz, -0.08, 0.06, 0.09, shade(paint, 0.8))
  const x = (i: number): number => -end + i * wide
  for (let i = 0; i <= panels; i++) {
    const y = b.deck(x(i))
    beam(s, [x(i), y - 0.07, -0.42], [x(i), y - 0.07, 0.42], 0.06, 0.09, shade(paint, 0.8))
    if (i === 0 || i === panels) continue
    b.twin([x(i), y, z], [x(i), y + high, z], 0.045, 0.05, paint)
    beam(s, [x(i), y + high + 0.05, -z], [x(i), y + high + 0.05, z], 0.05, 0.06, paint)
  }
  for (let i = 0; i < panels; i++) {
    const [y0, y1] = [b.deck(x(i)), b.deck(x(i + 1))]
    // Skrajne pola to ukośne wrota kratownicy, w środku krzyżulce schodzą ku filarom
    if (i === 0) b.twin([x(0), y0, z], [x(1), y1 + high + 0.03, z], 0.08, 0.09, light)
    else if (i === panels - 1) b.twin([x(i + 1), y1, z], [x(i), y0 + high + 0.03, z], 0.08, 0.09, light)
    else {
      const down = i < panels / 2
      b.twin([x(down ? i : i + 1), (down ? y0 : y1) + high, z], [x(down ? i + 1 : i), down ? y1 : y0, z], 0.035, 0.05, light)
      const top = (m: number): Vec => [x(m > 0 ? i : i + 1), y0 + high + 0.05, m * z]
      stick(s, top(1), [x(i + 1), y1 + high + 0.05, -z], 0.014, paint)
      stick(s, [x(i), y0 + high + 0.05, -z], [x(i + 1), y1 + high + 0.05, z], 0.014, paint)
    }
  }
  // Blachy węzłowe z nitami
  for (let i = 1; i < panels; i++)
    b.both(side => {
      for (const up of [0.02, high]) {
        decal(s, side > 0 ? 0 : 2, x(i), b.deck(x(i)) + up + 0.03, side * (z + 0.052), 0.2, 0.15, light, 0, 0.004)
        for (const m of [-1, 1])
          decal(s, side > 0 ? 0 : 2, x(i) + m * 0.065, b.deck(x(i)) + up + 0.03, side * (z + 0.052), 0.022, 0.022, '#c9d6cf', 0, 0.008)
      }
    })
  if (b.n > 4)
    for (const px of b.n > 7 ? [-b.long / 6, b.long / 6] : [0]) b.pier(px, 0.34, 0.46, '#aaa196', {nose: 0.16, top: b.deck(px) - 0.14})
  for (const xx of b.every(0.2)) s.box(xx, b.deck(xx) + 0.01, 0, 0.09, 0.036, 0.62, WOOD[Math.floor(b.random() * 4)]!)
  if (b.load === 'goly') b.planks(0.2, WOOD, {wide: 0.14, y: 0.032, thick: 0.01})
  // Kłódki zakochanych. Klucze leżą na dnie.
  s.as({season: 'czysty', gloss: 0.7}, q => {
    for (let i = 0; i < 7; i++)
      q.box(
        -end * 0.45 + i * 0.045,
        b.deck(-end * 0.45) + 0.015 - (i % 3) * 0.03,
        0.482,
        0.026,
        0.03,
        0.014,
        ['#e0a92e', '#d8322a', '#d9dde2', '#ef8f9f'][i % 4]!
      )
  })
}

export function stanczyki(b: Span): void {
  const {s, end} = b
  const wall = '#cdbfa6'
  const holes = b.openings(Math.max(2, Math.round(b.long / 1.25)), 0.2)
  b.arcade(holes, 0.42, wall, {ring: '#ded2bb', cover: 0.17, spring: WATER + 0.3, seg: 10, under: '#a99c86'})
  b.banks(0.44, '#b9ac94', {cap: '#d5c8b0'})
  b.floor(i => shade('#bdb09a', 0.94 + (i % 3) * 0.04), {bed: '#a49b92'})
  b.strip(0.42, 0.012, '#b8ab94')
  b.both(side => {
    b.bar(side * 0.43, -0.055, 0.07, 0.07, '#ded2bb')
    b.wall(side * 0.415, 0.16, wall, {w: 0.055, cap: '#e6dbc5', from: -end - 0.25, to: end + 0.25})
    // Okrągłe „nakrętki” nad filarami, jak w Stańczykach
    holes.forEach(([, x1], i) => {
      const next = holes[i + 1]
      if (!next) return
      const x = (x1 + next[0]) / 2
      const y = b.deck(x) - 0.2
      for (const [r, c, lift] of [
        [0.1, '#e6dbc5', 0.008],
        [0.064, '#a99c86', 0.013],
        [0.03, '#e6dbc5', 0.018]
      ] as const)
        for (let k = 0; k < 8; k++) {
          const p = (n: number): Vec => [
            x + Math.cos((n / 8) * Math.PI * 2) * r,
            y + Math.sin((n / 8) * Math.PI * 2) * r,
            side * (0.42 + lift)
          ]
          if (side > 0) s.tri([x, y, side * (0.42 + lift)], p(k), p(k + 1), c)
          else s.tri([x, y, side * (0.42 + lift)], p(k + 1), p(k), c)
        }
      s.box(x, b.deck(x) - 0.02, side * 0.45, 0.24, 0.24, 0.06, '#d5c8b0', {bottom: true, top: '#e6dbc5'})
    })
  })
  // Ktoś skacze na linie. Pociąg trąbi z uznania.
  const x = (holes[0]![0] + holes[0]![1]) / 2
  s.as({season: 'czysty', sway: 0.1}, q => {
    const y = b.deck(x)
    beam(q, [x, y + 0.17, 0.4], [x, y + 0.17, 0.72], 0.1, 0.02, '#c39763', {caps: true})
    stick(q, [x, y + 0.17, 0.7], [x + 0.02, y - 0.22, 0.7], 0.008, '#f0bf2a')
    q.box(x + 0.02, y - 0.35, 0.7, 0.05, 0.12, 0.04, '#2f78b7', {bottom: true}).box(
      x + 0.02,
      y - 0.415,
      0.7,
      0.05,
      0.055,
      0.05,
      '#f0c9a4',
      {bottom: true}
    )
    for (const m of [-1, 1]) stick(q, [x + 0.02 + m * 0.025, y - 0.33, 0.7], [x + 0.02 + m * 0.1, y - 0.42, 0.7], 0.011, '#f0c9a4')
  })
}

export function glenfajnal(b: Span): void {
  const {s, end} = b
  const wall = '#a9a6a4'
  const holes = b.openings(Math.max(4, Math.round(b.long / 0.72)), 0.15)
  b.arcade(holes, 0.38, wall, {ring: '#c4c0bb', cover: 0.15, spring: WATER + 0.34, seg: 8, under: '#817e7e', foot: '#7d7a78'})
  b.banks(0.42, '#94918f', {cap: '#b4b1ad'})
  b.strip(0.38, 0.012, '#9c9996')
  b.floor(i => shade('#a5a29f', 0.94 + (i % 3) * 0.04), {bed: '#968f88'})
  b.both(side => {
    b.bar(side * 0.385, -0.05, 0.08, 0.06, '#bcb8b3')
    b.wall(side * 0.385, 0.13, wall, {w: 0.05, cap: '#c9c5bf', from: -end - 0.25, to: end + 0.25})
    b.fence(side * 0.385, '#4d5566', {h: 0.1, gap: 0.4, bars: 1, r: 0.009, y: 0.15})
    // Porosty i zieleń w spoinach
    s.as({season: 'trawa'}, q => {
      for (const x of b.every(0.7))
        if (b.random() < 0.6)
          decal(
            q,
            side > 0 ? 0 : 2,
            x + b.random() * 0.2,
            b.deck(x) - 0.09,
            side * 0.38,
            0.1 + b.random() * 0.12,
            0.045,
            '#8a9a5a',
            0,
            0.014
          )
    })
  })
  owl(s, end * 0.32, b.deck(end * 0.32) + 0.155, 0.385)
  // Rozkład ma jeden kurs
  const [x, y, z] = [-end - 0.2, 0.62, 0.52]
  stick(s, [x, 0, z], [x, y + 0.16, z], 0.02, '#26262e')
  s.box(x, y, z, 0.26, 0.17, 0.05, '#7a2430', {bottom: true})
  for (const side of [0, 2] as const) write(s, side, x, y + 0.085, z + (side ? -0.026 : 0.026), '11:00', 0.085, '#f0d9a0')
}

export function fort(b: Span): void {
  const {s, end} = b
  const red = '#b8412c'
  const dark = '#96321f'
  const lit = '#cc5238'
  const count = b.n >= 7 ? 3 : 2
  const towers = Array.from({length: count}, (_, i) => -end + (b.long * (i + 0.5)) / count)
  const reach = b.long / count / 2
  const up = 0.95 + reach * 0.45
  const z = 0.42
  b.banks(0.46, '#a59b8e', {cap: '#c4b9a8'})
  b.both(side => b.bar(side * 0.4, -0.1, 0.07, 0.11, dark))
  for (const x of b.every(0.2)) s.box(x, b.deck(x) + 0.01, 0, 0.09, 0.036, 0.62, WOOD[Math.floor(b.random() * 4)]!)
  if (b.load === 'goly') b.planks(0.2, WOOD, {wide: 0.14, y: 0.032, thick: 0.01})
  b.both(side => b.fence(side * 0.36, lit, {h: 0.16, gap: 0.5, bars: 1, r: 0.01}))
  for (const x of towers) {
    const y = b.deck(x)
    const top = y + OVERHEAD + up * 0.35
    const w = Math.min(0.3, reach * 0.25)
    for (const m of [-1, 1]) {
      // Okrągłe kamienne stopy, każda pod swoją nogą
      for (const k of [-1, 1])
        s.cylinder(x + m * w * 1.15, BOTTOM, k * 0.46, 0.15, WATER + 0.13 - BOTTOM, '#a59b8e', {sides: 8, r2: 0.13, top: '#c4b9a8'})
      b.both(
        k =>
          void s.tube(
            [
              [x + m * w * 1.15, WATER + 0.1, k * 0.46],
              [x + m * w * 0.75, top, k * 0.36]
            ],
            0.052,
            red,
            {sides: 6, caps: false}
          )
      )
      beam(s, [x + m * w * 0.75, top, -0.36], [x + m * w * 0.75, top, 0.36], 0.05, 0.07, red)
    }
    b.twin([x - w * 0.8, top, 0.36], [x + w * 0.8, top, 0.36], 0.05, 0.07, lit)
    b.twin([x - w * 1.1, WATER + 0.25, 0.45], [x + w * 0.78, top - 0.1, 0.37], 0.03, 0.04, dark)
    b.twin([x + w * 1.1, WATER + 0.25, 0.45], [x - w * 0.78, top - 0.1, 0.37], 0.03, 0.04, dark)
    for (const m of [-1, 1]) {
      const tip = m * (reach - 0.03)
      const upper = (t: number): Vec => [
        x + m * w * 0.75 + (tip - m * w * 0.75) * t,
        top + (b.deck(x + tip) + 0.24 - top) * t,
        0.36 + (z - 0.36) * t
      ]
      // Dolny pas to rura wygięta w łuk
      const lower = (t: number): Vec => [
        x + m * w * 1.15 + (tip - m * w * 1.15) * t,
        WATER + 0.12 + (b.deck(x + tip) - 0.1 - WATER - 0.12) * Math.sin((t * Math.PI) / 2),
        0.46 + (z - 0.46) * t
      ]
      const seg = Math.max(2, Math.round(reach / 0.55))
      b.both(k => {
        const side = (p: Vec): Vec => [p[0], p[1], p[2] * k]
        s.tube(
          Array.from({length: seg + 1}, (_, i) => side(lower(i / seg))),
          0.046,
          red,
          {sides: 6, r2: 0.032, caps: false}
        )
        beam(s, side(upper(0)), side(upper(1)), 0.045, 0.06, lit)
        for (let i = 0; i < seg; i++) {
          beam(s, side(lower(i / seg)), side(upper((i + 0.55) / seg)), 0.028, 0.035, red)
          beam(s, side(upper((i + 0.55) / seg)), side(lower((i + 1) / seg)), 0.028, 0.035, dark)
        }
      })
    }
  }
  // Kratowy łącznik między dinozaurami
  for (let i = 1; i < count; i++) {
    const x = (towers[i - 1]! + towers[i]!) / 2
    b.twin([x - 0.2, b.deck(x) + 0.26, z], [x + 0.2, b.deck(x) + 0.26, z], 0.04, 0.05, lit)
  }
  // Pierwszy z nich patrzy, czy coś nie jedzie
  const x = towers[0]! - Math.min(0.3, reach * 0.25) * 0.75
  const top = b.deck(towers[0]!) + OVERHEAD + up * 0.35
  s.as({season: 'czysty'}, q => {
    for (const m of [-1, 1])
      q.ico(x - 0.02, top + 0.09, m * 0.2, 0.07, '#f7f5ee', {seed: 1}).box(x - 0.075, top + 0.065, m * 0.2, 0.03, 0.05, 0.05, '#26262e')
  })
}

export function tczew(b: Span): void {
  const {s, end} = b
  const brick = '#a9634a'
  const pale = '#c98a68'
  const iron = '#5d6b78'
  const z = 0.45
  b.slab(0.46, 0.1, '#8b7f74')
  b.banks(0.52, '#94705e', {cap: '#b48a73', long: 0.4})
  b.floor((i, f) => shade('#a39788', 0.94 + ((i + f) % 3) * 0.04), {bed: '#958c83', walk: '#b0a494', edge: 0.4})
  const spans = Math.max(1, Math.round(b.long / 3))
  const piers = Array.from({length: spans + 1}, (_, i) => -end + (i * b.long) / spans)
  // Gęsta krata z płaskowników
  const high = 0.62
  b.both(side => {
    b.bar(side * z, 0, 0.07, 0.06, iron)
    b.bar(side * z, high, 0.08, 0.06, shade(iron, 1.15))
    const cells = Math.round(b.long / 0.34)
    for (let i = 0; i < cells; i++) {
      const [x0, x1] = [-end + (i * b.long) / cells, -end + ((i + 1) * b.long) / cells]
      stick(s, [x0, b.deck(x0) + 0.05, side * z], [x1, b.deck(x1) + high, side * z], 0.015, iron)
      stick(s, [x0, b.deck(x0) + high, side * z], [x1, b.deck(x1) + 0.05, side * z], 0.015, shade(iron, 1.12))
    }
  })
  piers.forEach((px, i) => {
    const bank = i === 0 || i === spans
    const x = bank ? px - Math.sign(px) * -0.02 : px
    const y = b.deck(x)
    if (!bank) b.pier(x, 0.34, 0.5, '#9d6b56', {nose: 0.2, top: y - 0.09})
    const top = y + (bank ? 1.62 : 1.12)
    b.both(side => {
      const [r, zz] = [0.13, side * 0.55]
      s.cylinder(x, bank ? BOTTOM : WATER, zz, r + 0.02, y + 0.02 - (bank ? BOTTOM : WATER), '#8f5440', {sides: 8})
      s.cylinder(x, y, zz, r, top - y - 0.14, brick, {sides: 8})
      s.cylinder(x, y + 0.36, zz, r + 0.008, 0.05, pale, {sides: 8})
      s.cylinder(x, top - 0.16, zz, r, 0.07, pale, {sides: 8, r2: r + 0.04}).cylinder(x, top - 0.09, zz, r + 0.04, 0.09, brick, {
        sides: 8,
        top: '#7d8088'
      })
      battlement(s, x, top, zz, r + 0.045, pale)
      decal(s, side > 0 ? 0 : 2, x, top - 0.36, zz + side * r * 0.94, 0.035, 0.14, '#3a2f33')
    })
    if (!bank) return
    // Brama zamkowa nad wjazdem
    const low = y + OVERHEAD - 0.08
    s.box(x, low, 0, 0.2, 0.16, 0.92, brick, {bottom: true, top: pale})
    for (const m of [-0.3, -0.1, 0.1, 0.3]) s.box(x, low + 0.16, m, 0.2, 0.075, 0.1, pale)
    const face = px < 0 ? 3 : 1
    decal(s, face, x + (px < 0 ? -0.1 : 0.1), low + 0.08, 0, 0.13, 0.12, '#d8322a').box(
      x + (px < 0 ? -0.112 : 0.112),
      low + 0.045,
      0,
      0.012,
      0.07,
      0.06,
      '#f7f5ee'
    )
  })
  flag(s, -end, b.deck(-end) + 1.62, 0.55, 0.42, ['#f7f5ee', '#d8322a'])
  flag(s, end, b.deck(end) + 1.62, -0.55, 0.42, ['#f7f5ee', '#d8322a'])
}
