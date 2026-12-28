import {shade, type Vec} from '../../kit.ts'
import {write} from '../napisy.ts'
import {beam, decal, stick} from '../tools.ts'
import {BOTTOM, flag, OVERHEAD, type Span, WATER} from './klocki.ts'

// Mosty, które wiszą: na linach, na łukach i na słowie honoru

/** Lina od brzegu przez wieże do brzegu i wieszaki co `gap` */
function suspended(
  b: Span,
  towers: readonly number[],
  top: (x: number) => number,
  z: number,
  o: {r: number; color: string; gap: number; hanger?: string; low?: number}
): void {
  const {s, end} = b
  const [first, last] = [towers[0]!, towers.at(-1)!]
  b.both(side => {
    const curves: [number, number, (x: number) => number][] = []
    for (let i = 1; i < towers.length; i++) {
      const [x0, x1] = [towers[i - 1]!, towers[i]!]
      const mid = (x0 + x1) / 2
      const drop = (top(x0) + top(x1)) / 2 - (b.deck(mid) + (o.low ?? 0.24))
      curves.push([x0, x1, b.cable([x0, top(x0), side * z], [x1, top(x1), side * z], drop, o.r, o.color, 10)])
    }
    for (const [from, to] of [
      [first, -end - 0.2],
      [last, end + 0.2]
    ] as const)
      curves.push([
        Math.min(from, to),
        Math.max(from, to),
        b.cable([from, top(from), side * z], [to, 0.05, side * z], 0.05, o.r, o.color, 3)
      ])
    for (const [x0, x1, y] of curves)
      for (const x of b.every(o.gap, x0, x1))
        if (Math.abs(x) < end && y(x) > b.deck(x) + 0.1)
          stick(s, [x, b.deck(x), side * z], [x, y(x), side * z], o.r * 0.36, o.hanger ?? o.color)
  })
}

/** Wachlarz albo harfa want z jednego punktu wieży */
function stays(
  b: Span,
  x: number,
  top: number,
  reach: readonly [number, number],
  z: number,
  o: {color: string; gap: number; r?: number; harp?: number; from?: number}
): void {
  for (const [m, far] of [
    [-1, reach[0]],
    [1, reach[1]]
  ] as const) {
    const n = Math.max(1, Math.round(far / o.gap))
    for (let i = 1; i <= n; i++) {
      const at = x + (m * far * i) / n
      const up = top - (1 - i / n) * (o.harp ?? 0.25)
      b.both(side => stick(b.s, [x, up, side * (o.from ?? z)], [at, b.deck(at) + 0.03, side * z], o.r ?? 0.0095, o.color))
    }
  }
}

export function golden(b: Span): void {
  const {s, end} = b
  const orange = '#d2502f'
  const dark = '#a93c22'
  const light = '#e4683f'
  const towers = [-end * 0.56, end * 0.56]
  const rise = 1.0 + b.long * 0.11
  const z = 0.45
  const top = (x: number): number => b.deck(x) + rise
  b.banks(0.5, '#b3a89a', {cap: '#cbc1b2', long: 0.4})
  b.slab(0.47, 0.035, dark)
  // Kratowy dźwigar pod jezdnią
  b.both(side => {
    b.bar(side * 0.45, -0.16, 0.03, 0.03, dark).bar(side * 0.46, -0.035, 0.04, 0.05, orange)
    const cells = Math.round(b.long / 0.32)
    for (let i = 0; i < cells; i++) {
      const [x0, x1] = [-end + (i * b.long) / cells, -end + ((i + 1) * b.long) / cells]
      stick(
        s,
        [i % 2 ? x0 : x1, b.deck(i % 2 ? x0 : x1) - 0.02, side * 0.45],
        [i % 2 ? x1 : x0, b.deck(i % 2 ? x1 : x0) - 0.15, side * 0.45],
        0.013,
        orange
      )
    }
    b.fence(side * 0.42, light, {h: 0.12, gap: 0.42, bars: 1, r: 0.01, y: 0.05})
  })
  b.floor((i, f) => shade('#8c8a92', 0.95 + ((i + f) % 2) * 0.05), {walk: '#b6aca4', edge: 0.44})
  for (const x of towers) {
    const y = b.deck(x)
    // Betonowa stopa jak wanna
    s.box(x, BOTTOM, 0, 0.42, WATER + 0.16 - BOTTOM, 1.24, '#bdb3a4', {top: '#d0c7b8', taper: 0.94})
    b.both(side => {
      const zz = side * (z + 0.03)
      // Nogi zwężają się skokami, w stylu lat trzydziestych
      let at = WATER + 0.1
      for (const [to, w, d] of [
        [y + 0.04, 0.23, 0.19],
        [y + rise * 0.42, 0.2, 0.165],
        [y + rise * 0.74, 0.17, 0.145],
        [y + rise + 0.03, 0.14, 0.125]
      ] as const) {
        s.box(x, at, zz, w, to - at, d, orange, {top: light})
        s.box(x, at, zz, w * 0.42, to - at, d + 0.022, dark)
        at = to
      }
      s.box(x, at, zz, 0.18, 0.035, 0.15, light)
    })
    for (const [up, h] of [
      [Math.max(0.98, rise * 0.42 - 0.06), 0.13],
      [rise * 0.74 - 0.07, 0.12],
      [rise - 0.09, 0.11]
    ] as const) {
      if (up < 0.95) continue
      s.box(x, y + up, 0, 0.13, h, z * 2 - 0.06, orange, {bottom: true, top: light})
      for (const m of [-0.22, 0, 0.22])
        for (const face of [1, 3] as const) decal(s, face, x + (face === 1 ? 0.065 : -0.065), y + up + h / 2, m, 0.12, h * 0.55, dark)
    }
    b.lamps.push({x, z: 0, r: 2, color: '#ffb27a', power: 0.7})
  }
  suspended(b, towers, top, z + 0.02, {r: 0.026, color: light, gap: 0.24, hanger: '#c65a3a'})
  // Malarz kończy przy jednym brzegu i zaczyna przy drugim
  const [x, y] = [towers[1]! + 0.13, b.deck(towers[1]!) + rise * 0.6]
  s.as({season: 'czysty', sway: 0.06}, q => {
    for (const m of [-0.09, 0.09]) stick(q, [x + 0.04, y, z + 0.03 + m], [x - 0.03, y + rise * 0.4, z + 0.03 + m * 0.4], 0.005, '#e8e4da')
    q.box(x + 0.04, y - 0.02, z + 0.03, 0.1, 0.022, 0.24, '#c39763', {bottom: true})
    q.box(x + 0.04, y, z - 0.01, 0.06, 0.12, 0.06, '#f7f5ee')
      .box(x + 0.04, y + 0.12, z - 0.01, 0.055, 0.055, 0.055, '#f0c9a4')
      .box(x + 0.04, y + 0.165, z - 0.01, 0.065, 0.025, 0.065, '#2f78b7')
    q.cylinder(x + 0.04, y, z + 0.1, 0.028, 0.05, '#8d97a5', {sides: 6, top: orange})
    stick(q, [x + 0.03, y + 0.09, z - 0.01], [x - 0.03, y + 0.15, z - 0.01], 0.012, '#f7f5ee')
  })
}

export function akaszi(b: Span): void {
  const {s, end} = b
  const steel = '#8fb3a8'
  const dark = '#5f8c82'
  const towers = [-end * 0.6, end * 0.6]
  const rise = 1.15 + b.long * 0.12
  const z = 0.45
  b.banks(0.5, '#b7b6b2', {cap: '#d0cfca', long: 0.42})
  b.slab(0.47, 0.03, dark)
  b.both(side => {
    b.bar(side * 0.45, -0.19, 0.03, 0.035, dark).bar(side * 0.46, -0.03, 0.04, 0.05, '#dfe6e2')
    const cells = Math.round(b.long / 0.36)
    for (let i = 0; i < cells; i++) {
      const [x0, x1] = [-end + (i * b.long) / cells, -end + ((i + 1) * b.long) / cells]
      stick(s, [x0, b.deck(x0) - 0.02, side * 0.45], [(x0 + x1) / 2, b.deck((x0 + x1) / 2) - 0.18, side * 0.45], 0.012, steel)
      stick(s, [(x0 + x1) / 2, b.deck((x0 + x1) / 2) - 0.18, side * 0.45], [x1, b.deck(x1) - 0.02, side * 0.45], 0.012, steel)
    }
    b.fence(side * 0.43, '#dfe6e2', {h: 0.12, gap: 0.45, bars: 1, r: 0.009, y: 0.04})
  })
  b.floor((i, f) => shade('#93959c', 0.95 + ((i + f) % 2) * 0.05), {walk: '#c3c7c4', edge: 0.44, bed: '#9b9994'})
  for (const x of towers) {
    const y = b.deck(x)
    s.cylinder(x, BOTTOM, 0, 0.66, WATER + 0.14 - BOTTOM, '#b7b6b2', {sides: 12, top: '#d0cfca'})
    const leg = (up: number): number => z + 0.09 - 0.05 * (up / rise)
    b.twin([x, WATER + 0.1, leg(0) + 0.01], [x, y + rise, leg(rise)], 0.13, 0.13, steel)
    for (const side of [-1, 1]) s.box(x, y + rise, side * leg(rise), 0.15, 0.05, 0.15, '#dfe6e2')
    // Krzyżowe stężenia nad torem i jedno pod pomostem
    const bays = [
      [WATER + 0.12, y - 0.24],
      [y + OVERHEAD, y + (OVERHEAD + rise) / 2],
      [y + (OVERHEAD + rise) / 2, y + rise - 0.04]
    ] as const
    for (const [low, high] of bays) {
      if (high - low < 0.1) continue
      beam(s, [x, low, -leg(0)], [x, high, leg(0)], 0.05, 0.05, dark)
      beam(s, [x, high, -leg(0)], [x, low, leg(0)], 0.05, 0.05, dark)
      beam(s, [x, high, -leg(0)], [x, high, leg(0)], 0.07, 0.07, steel)
    }
    beam(s, [x, y + OVERHEAD, -leg(0)], [x, y + OVERHEAD, leg(0)], 0.07, 0.07, steel)
    s.as({neon: 0.9, season: 'czysty'}, q =>
      q.box(x, y + rise + 0.05, z + 0.02, 0.035, 0.04, 0.035, '#ff5a4a').box(x, y + rise + 0.05, -z - 0.02, 0.035, 0.04, 0.035, '#ff5a4a')
    )
  }
  suspended(b, towers, x => b.deck(x) + rise + 0.04, z + 0.02, {r: 0.024, color: '#e8efeb', gap: 0.26, hanger: '#c4d2cc', low: 0.2})
  // Kot szczęścia macha tym, którzy zapłacili za przejazd
  const [x, y, zz] = [towers[0]!, WATER + 0.14, 0.72]
  s.as({season: 'czysty', gloss: 0.5}, q => {
    q.ico(x, y + 0.09, zz - 0.14, 0.11, '#f7f5ee', {squash: 0.95, seed: 2}).ico(x, y + 0.24, zz - 0.14, 0.095, '#f7f5ee', {seed: 5})
    for (const m of [-1, 1])
      q.box(x + m * 0.05, y + 0.29, zz - 0.14, 0.04, 0.06, 0.03, '#d8322a', {taper: 0.2}).box(
        x + m * 0.035,
        y + 0.245,
        zz - 0.05,
        0.018,
        0.02,
        0.012,
        '#26262e'
      )
    q.box(x, y + 0.14, zz - 0.07, 0.13, 0.024, 0.05, '#d8322a').box(x, y + 0.09, zz - 0.045, 0.05, 0.06, 0.02, '#f0bf2a')
    stick(q, [x + 0.08, y + 0.12, zz - 0.12], [x + 0.13, y + 0.33, zz - 0.1], 0.03, '#f7f5ee')
  })
  flag(s, end + 0.2, 0, 0.6, 0.62, ['#f7f5ee', '#e2542c', '#f7f5ee'], 0.24)
}

export function bruklin(b: Span): void {
  const {s, end} = b
  const stone = '#bda184'
  const pale = '#d3b999'
  const towers = [-end * 0.54, end * 0.54]
  const rise = 1.62 + b.long * 0.06
  const z = 0.45
  b.banks(0.52, '#a89078', {cap: '#c8b093', long: 0.42})
  b.slab(0.47, 0.08, '#8d7a68')
  b.both(side => {
    b.bar(side * 0.45, 0.012, 0.05, 0.06, '#c9b59a')
    b.fence(side * 0.45, '#7d6b58', {h: 0.16, gap: 0.3, bars: 2, r: 0.01, y: 0.06})
  })
  b.floor((i, f) => (b.load === 'goly' ? shade('#b98a55', 0.9 + ((i * 3 + f) % 4) * 0.06) : '#a49b92'), {
    walk: '#c2a27a',
    edge: 0.43,
    max: 0.12
  })
  for (const x of towers) {
    const y = b.deck(x)
    b.pier(x, 0.4, 0.58, '#a89078', {top: y - 0.08, nose: 0.12})
    const lintel = y + OVERHEAD - 0.12
    b.both(side => {
      s.box(x, y - 0.1, side * 0.5, 0.32, lintel - y + 0.1, 0.24, stone)
      s.box(x, y + 0.5, side * 0.5, 0.35, 0.045, 0.27, pale, {bottom: true})
      s.box(x, y - 0.1, side * 0.635, 0.12, lintel - y + 0.1, 0.05, pale)
    })
    // Dwa ostrołuki, po których poznaje się ten most z drugiego brzegu
    const head = y + rise
    s.box(x, lintel, 0, 0.32, 0.07, 1.24, pale, {bottom: true})
    const [low, crown] = [lintel + 0.07, head - 0.16]
    for (const side of [-1, 1]) s.box(x, low, side * 0.53, 0.3, head - low, 0.18, stone)
    s.box(x, low, 0, 0.3, head - low, 0.13, stone)
    for (const side of [-1, 1]) {
      const [za, zb] = [side * 0.065, side * 0.44]
      const mid = (za + zb) / 2
      const spring = low + (crown - low) * 0.35
      for (const face of [-1, 1]) {
        const px = x + face * 0.15
        const p = (yy: number, zz: number): Vec => [px, yy, zz]
        // Ściana nad ostrołukiem z obu stron otworu
        for (const zz of [za, zb]) {
          const flip = face * Math.sign(zz - mid) > 0
          const [a, c, d] = [p(spring, zz), p(crown, mid), p(head, zz)]
          const e = p(head, mid)
          if (flip) s.quad(a, d, e, c, stone)
          else s.quad(a, c, e, d, stone)
        }
      }
      for (const zz of [za, zb]) {
        const [a, c]: Vec[] = [
          [x - 0.15, spring, zz],
          [x - 0.15, crown, mid]
        ]
        const [a2, c2]: Vec[] = [
          [x + 0.15, spring, zz],
          [x + 0.15, crown, mid]
        ]
        if (zz < mid) s.quad(a!, a2!, c2!, c!, shade(stone, 0.72))
        else s.quad(a2!, a!, c!, c2!, shade(stone, 0.72))
      }
    }
    s.box(x, head, 0, 0.38, 0.055, 1.32, pale, {bottom: true}).box(x, head + 0.055, 0, 0.3, 0.05, 1.22, stone, {top: pale})
    // Ukośne wanty krzyżują się z wieszakami w pajęczynę
    stays(b, x, head - 0.02, [Math.min(1.5, end - Math.abs(x)), Math.min(1.5, end - Math.abs(x))], z, {
      color: '#8f8577',
      gap: 0.42,
      r: 0.007,
      harp: 0.02
    })
    flag(s, x, head + 0.1, 0, 0.36, ['#d8322a', '#f7f5ee', '#d8322a', '#f7f5ee'], 0.26)
    b.lamps.push({x, z: 0, r: 2.2, color: '#ffc978', power: 0.7})
  }
  suspended(b, towers, x => b.deck(x) + rise + 0.03, z, {r: 0.021, color: '#8a7f70', gap: 0.26, hanger: '#9a9082'})
  // Okazja
  const [x, y] = [-end - 0.2, 0.34]
  for (const m of [-0.22, 0.22]) stick(s, [x + m, 0, 0.62], [x + m, y + 0.24, 0.62], 0.017, '#7d5f3f')
  s.box(x, y, 0.62, 0.56, 0.24, 0.03, '#f7f5ee', {bottom: true})
  for (const side of [0, 2] as const) {
    write(s, side, x, y + 0.165, 0.62 + (side ? -0.015 : 0.015), 'NA SPRZEDAŻ', 0.075, '#d8322a', {fit: 0.5})
    write(s, side, x, y + 0.065, 0.62 + (side ? -0.015 : 0.015), 'TANIO', 0.06, '#26262e')
  }
}

export function podwieszany(b: Span): void {
  const {s, end} = b
  const white = '#f0eee8'
  const towers = b.n >= 6 ? [-end * 0.5, end * 0.5] : [0]
  const rise = 1.75 + (b.long / towers.length) * 0.12
  const z = 0.44
  b.banks(0.49, '#b9b7b1', {cap: '#d3d1ca'})
  b.slab(0.47, 0.09, '#d9d7d0')
  b.floor((i, f) => shade('#b9b8b2', 0.96 + ((i + f) % 2) * 0.05), {walk: '#d3d1ca', edge: 0.45})
  b.both(side => b.fence(side * 0.455, '#c9403a', {h: 0.15, gap: 0.4, bars: 2, r: 0.01, y: 0.04}))
  for (const x of towers) {
    const y = b.deck(x)
    b.pier(x, 0.3, 0.52, '#c9c7c0', {top: y - 0.14, nose: 0.15})
    // Diament: nogi rozchodzą się przy jezdni, a nad nią schodzą w jedną iglicę
    const knee = y + 0.05
    const join = y + rise * 0.8
    b.twin([x, y - 0.34, 0.3], [x, knee, 0.55], 0.15, 0.13, shade(white, 0.92))
    b.twin([x, knee - 0.04, 0.55], [x, join, 0.07], 0.14, 0.12, white)
    s.box(x, join - 0.08, 0, 0.14, y + rise + 0.18 - join + 0.08, 0.17, white, {taper: 0.7})
    s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, y + rise + 0.18, 0, 0.035, 0.04, 0.035, '#ff5a4a'))
    const far = b.long / towers.length / 2
    stays(b, x, y + rise + 0.1, [far - 0.05, far - 0.05], z, {color: '#d8453a', gap: 0.36, r: 0.0105, harp: rise * 0.24, from: 0.05})
    b.lamps.push({x, z: 0, r: 2, color: '#ffe2c0', power: 0.6})
  }
  const x = towers[0]!
  for (const side of [1, 3] as const)
    write(s, side, x + (side === 1 ? 0.075 : -0.075), b.deck(x) + rise * 0.8 + 0.12, 0, 'NIE BUJAĆ', 0.05, '#26262e', {
      fit: 0.15,
      lift: 0.006
    })
}

export function eresund(b: Span): void {
  const {s, end} = b
  const pale = '#dcdcd6'
  const steel = '#3f4a5c'
  const towers = [-end * 0.45, end * 0.45]
  const rise = 1.5 + b.long * 0.12
  const z = 0.46
  b.banks(0.5, '#b0b0ab', {cap: '#cfcfc8'})
  b.slab(0.47, 0.05, '#c9c9c2', {top: '#b9b9b3'})
  b.both(side => {
    // Dolne piętro: czarna krata z wielkich trójkątów
    b.bar(side * 0.43, -0.34, 0.06, 0.05, steel)
    const cells = Math.round(b.long / 0.5)
    for (let i = 0; i < cells; i++) {
      const [x0, x1] = [-end + (i * b.long) / cells, -end + ((i + 1) * b.long) / cells]
      const m = (x0 + x1) / 2
      beam(s, [x0, b.deck(x0) - 0.04, side * 0.43], [m, b.deck(m) - 0.32, side * 0.43], 0.03, 0.035, steel)
      beam(s, [m, b.deck(m) - 0.32, side * 0.43], [x1, b.deck(x1) - 0.04, side * 0.43], 0.03, 0.035, steel)
    }
    b.fence(side * 0.455, '#e8e8e2', {h: 0.13, gap: 0.45, bars: 1, r: 0.01, y: 0.03})
  })
  b.run(
    [
      [0.4, -0.33],
      [-0.4, -0.33]
    ],
    '#6b7485'
  ).run(
    [
      [-0.4, -0.335],
      [0.4, -0.335]
    ],
    '#4d5566'
  )
  b.floor((i, f) => shade('#8f9198', 0.95 + ((i + f) % 2) * 0.05), {walk: '#c4c4bd', edge: 0.44, bed: '#9b9994'})
  for (const x of towers) {
    const y = b.deck(x)
    s.box(x, BOTTOM, 0, 0.44, WATER + 0.16 - BOTTOM, 1.36, '#b0b0ab', {top: '#cfcfc8', taper: 0.92})
    // Dwie igły bez żadnej poprzeczki nad jezdnią
    b.twin([x, WATER + 0.1, 0.56], [x, y + rise, 0.52], 0.13, 0.13, pale)
    for (const side of [-1, 1]) s.box(x, y + rise - 0.005, side * 0.52, 0.09, 0.09, 0.09, '#eeeee8', {taper: 0.5})
    beam(s, [x, y - 0.42, -0.55], [x, y - 0.42, 0.55], 0.13, 0.1, pale)
    const far = Math.min(end - Math.abs(x), Math.abs(x)) - 0.06
    const n = Math.max(3, Math.round(far / 0.3))
    // Harfa: wszystkie wanty równoległe
    for (let i = 1; i <= n; i++) {
      const t = i / n
      for (const m of [-1, 1]) {
        const at = x + m * far * t
        b.both(side => stick(s, [x, y + 0.32 + (rise - 0.38) * t, side * 0.52], [at, b.deck(at) + 0.02, side * z], 0.0105, '#26303f'))
      }
    }
  }
  // Granica państwa. Bułka zmienia cenę o trzy korony.
  for (const [text, x, colors] of [
    ['DK', -0.16, ['#c9303a', '#f7f5ee', '#c9303a']],
    ['SE', 0.16, ['#2f62a8', '#f0c52a', '#2f62a8']]
  ] as const) {
    const y = b.deck(x) + 0.05
    stick(s, [x, y, 0.45], [x, y + 0.34, 0.45], 0.012, '#8d97a5')
    s.box(x, y + 0.34, 0.45, 0.25, 0.17, 0.02, colors[0], {bottom: true})
    for (const side of [0, 2] as const) write(s, side, x, y + 0.425, 0.45 + (side ? -0.01 : 0.01), text, 0.1, '#f7f5ee')
    flag(s, x * (end / 0.16 + 1.4), 0, -0.6, 0.6, colors, 0.24)
  }
}

export function mijo(b: Span): void {
  const {s, end} = b
  const white = '#ebe9e4'
  const count = b.n >= 8 ? 3 : 2
  const masts = Array.from({length: count}, (_, i) => -end + (b.long * (i + 0.5)) / count)
  const far = b.long / count / 2 - 0.06
  b.banks(0.46, '#b9b7b1', {cap: '#d3d1ca', long: 0.4})
  b.run(
    [
      [0.46, -0.01],
      [0.46, 0.012],
      [-0.46, 0.012],
      [-0.46, -0.01],
      [-0.2, -0.13],
      [0.2, -0.13]
    ],
    (_, f) => (f < 3 ? '#dedcd6' : '#a9a7a2'),
    {from: -end - 0.15, to: end + 0.15, loop: true}
  )
  b.floor((i, f) => shade('#8b8d95', 0.96 + ((i + f) % 2) * 0.05))
  // Szklany ekran od wiatru
  b.both(side => {
    b.bar(side * 0.445, 0.012, 0.03, 0.05, white)
    s.as({season: 'czysty', gloss: 0.8}, () => b.bar(side * 0.45, 0.06, 0.012, 0.11, '#a9cbd6'))
  })
  masts.forEach((x, i) => {
    const y = b.deck(x)
    s.box(x, BOTTOM, 0, 0.5, WATER + 0.12 - BOTTOM, 0.86, '#a9a7a2', {top: '#c9c7c0', taper: 0.9})
    // Filar pęka na dwoje tuż pod jezdnią
    s.box(x, WATER + 0.1, 0, 0.24, y - 0.42 - WATER - 0.1, 0.4, white, {taper: 0.86, taperZ: 0.9})
    for (const m of [-1, 1]) beam(s, [x + m * 0.05, y - 0.46, 0], [x + m * 0.1, y - 0.12, 0], 0.32, 0.07, white)
    // Nogi masztu obejmują jezdnię, wyżej jest już jedna igła
    const join = y + 1.02
    b.twin([x, y, 0.42], [x, y + 0.52, 0.31], 0.075, 0.075, white)
    b.twin([x, y + 0.5, 0.315], [x, join, 0.05], 0.075, 0.075, white)
    const top = y + 1.75 + b.long * 0.03
    s.box(x, join - 0.06, 0, 0.09, top - join + 0.06, 0.14, white, {taper: 0.6})
    stays(b, x, top - 0.06, [far, far], 0.41, {color: '#f7f6f2', gap: 0.26, r: 0.0085, harp: 0.52, from: 0.02})
    // Chmury mają tu przystanek
    s.as({season: 'czysty', sway: 0.04}, q => {
      for (const [k, dx, dy, dz, r] of [
        [0, 0.2, 0.3, 0.42, 0.13],
        [1, 0.36, 0.27, 0.45, 0.1],
        [2, 0.05, 0.27, 0.46, 0.1]
      ] as const)
        q.ico(x + (i % 2 ? -dx : dx), WATER + dy, (i % 2 ? -1 : 1) * dz, r, ['#fdfdfb', '#eef3f5'], {squash: 0.62, seed: k + i, jag: 0.12})
    })
    b.lamps.push({x, z: 0, r: 2, color: '#fff0d8', power: 0.6})
  })
}

export function swietokrzyzak(b: Span): void {
  const {s, end} = b
  const pale = '#e2dccf'
  const x = -end * 0.42
  const z = 0.45
  const rise = 1.7 + b.long * 0.14
  const y = b.deck(x)
  b.banks(0.5, '#b3aa9a', {cap: '#cfc6b5'})
  b.slab(0.47, 0.09, '#cbc3b4')
  b.floor((i, f) => shade('#b0a99c', 0.96 + ((i + f) % 2) * 0.05), {walk: '#cfc6b5', edge: 0.45})
  b.both(side => b.fence(side * 0.455, '#5a7d94', {h: 0.16, gap: 0.36, bars: 2, r: 0.01, y: 0.04}))
  for (const px of b.every(2.2, x + 0.6, end)) if (end - px > 0.5) b.pier(px, 0.18, 0.4, '#bdb5a5', {nose: 0.12})
  s.box(x, BOTTOM, 0, 0.52, WATER + 0.18 - BOTTOM, 1.34, '#b3aa9a', {top: '#cfc6b5', taper: 0.94})
  // Wielka litera A
  const join = y + rise * 0.78
  b.twin([x, WATER + 0.12, 0.6], [x, join, 0.06], 0.17, 0.14, pale)
  beam(s, [x, y + 1.16, -0.3], [x, y + 1.16, 0.3], 0.12, 0.08, shade(pale, 0.94))
  s.box(x, join - 0.1, 0, 0.16, y + rise - join + 0.1, 0.2, pale, {taper: 0.72})
  // Długa strona trzyma most, krótka trzyma pylon
  stays(b, x, y + rise - 0.03, [x + end + 0.12, end - x - 0.2], z, {color: '#f0e9da', gap: 0.38, r: 0.0125, harp: rise * 0.16, from: 0.04})
  b.lamps.push({x, z: 0, r: 2.4, color: '#ffe2b0', power: 0.8})
  // Syrenka z mieczem i kanapką
  const [mx, my, mz] = [x + 0.02, WATER + 0.18, 0.68]
  s.as({season: 'czysty'}, q => {
    q.box(mx, my - 0.02, mz - 0.03, 0.2, 0.05, 0.16, '#8f897e')
    q.tube(
      [
        [mx + 0.13, my + 0.06, mz],
        [mx + 0.07, my + 0.05, mz],
        [mx, my + 0.08, mz],
        [mx - 0.01, my + 0.17, mz]
      ],
      0.022,
      '#4f9a86',
      {sides: 5, r2: 0.042}
    )
    q.tri([mx + 0.12, my + 0.06, mz], [mx + 0.21, my + 0.02, mz + 0.02], [mx + 0.2, my + 0.13, mz], '#5fb09a').tri(
      [mx + 0.12, my + 0.06, mz],
      [mx + 0.2, my + 0.13, mz],
      [mx + 0.21, my + 0.02, mz + 0.02],
      '#5fb09a'
    )
    q.box(mx - 0.01, my + 0.16, mz, 0.065, 0.085, 0.05, '#e9b98e')
      .ico(mx - 0.01, my + 0.285, mz, 0.042, '#e9b98e')
      .box(mx + 0.012, my + 0.22, mz - 0.012, 0.055, 0.1, 0.06, '#c9842c')
    stick(q, [mx - 0.03, my + 0.23, mz], [mx - 0.1, my + 0.29, mz], 0.012, '#e9b98e')
    beam(q, [mx - 0.1, my + 0.27, mz], [mx - 0.13, my + 0.47, mz], 0.022, 0.01, '#d9dde2', {tip: 0.3})
    q.cylinder(mx + 0.03, my + 0.15, mz + 0.035, 0.05, 0.016, '#c9403a', {sides: 7})
  })
}

export function sydnej(b: Span): void {
  const {s, end} = b
  const steel = '#6a7684'
  const light = '#8794a2'
  const z = 0.44
  const span = end - 0.12
  const tall = 0.75 + b.long * 0.17
  b.banks(0.52, '#b99f78', {cap: '#d6bf97', long: 0.42})
  b.slab(0.46, 0.09, steel, {top: '#7a8592'})
  b.floor((i, f) => shade('#8f9198', 0.95 + ((i + f) % 2) * 0.05), {walk: '#aeb4bb', edge: 0.43, bed: '#9b9994'})
  b.both(side => b.fence(side * 0.44, light, {h: 0.14, gap: 0.45, bars: 1, r: 0.01, y: 0.04}))
  // Dolny pas wychodzi spod pomostu, górny zamyka się u szczytu
  const low = (t: number): number => WATER + 0.2 + (b.deck(0) + tall - 0.2 - WATER) * (1 - (t * 2 - 1) ** 2)
  const high = (t: number): number => Math.max(low(t) + 0.13 + 0.17 * Math.abs(t * 2 - 1) ** 1.5, b.deck(0) + 0.3)
  const seg = Math.max(6, Math.round(b.long * 1.5) & ~1)
  const at = (t: number): number => -span + 2 * span * t
  b.both(side => {
    for (let i = 0; i < seg; i++) {
      const [t, u] = [i / seg, (i + 1) / seg]
      beam(s, [at(t), low(t), side * z], [at(u), low(u), side * z], 0.075, 0.07, steel)
      beam(s, [at(t), high(t), side * z], [at(u), high(u), side * z], 0.065, 0.055, light)
      const back = i < seg / 2
      beam(s, [at(back ? t : u), high(back ? t : u), side * z], [at(back ? u : t), low(back ? u : t), side * z], 0.03, 0.035, steel)
      if (i) stick(s, [at(t), low(t), side * z], [at(t), high(t), side * z], 0.017, light)
      if (i && low(t) > b.deck(at(t)) + 0.1) stick(s, [at(t), b.deck(at(t)), side * z], [at(t), low(t), side * z], 0.014, light)
    }
  })
  for (let i = 1; i < seg; i++) {
    const t = i / seg
    if (low(t) > b.deck(at(t)) + OVERHEAD - 0.08) beam(s, [at(t), high(t), -z], [at(t), high(t), z], 0.045, 0.045, steel)
  }
  // Piaskowcowe wieże, które niczego nie dźwigają, ale ładnie stoją
  for (const side of [-1, 1]) {
    const x = side * (end + 0.05)
    b.both(m => {
      s.box(x, BOTTOM, m * 0.57, 0.3, 1.12 - BOTTOM, 0.2, '#cfb48a', {taper: 0.86, top: '#e2cda6'})
      s.box(x, 0.2, m * 0.57, 0.32, 0.05, 0.22, '#e2cda6', {bottom: true})
        .box(x, 1.12, m * 0.57, 0.31, 0.05, 0.21, '#e2cda6', {bottom: true})
        .box(x, 1.17, m * 0.57, 0.2, 0.06, 0.13, '#cfb48a')
      for (const face of [1, 3] as const) decal(s, face, x + (face === 1 ? 0.139 : -0.139), 0.78, m * 0.57, 0.05, 0.26, '#8a7452')
    })
  }
  // Skoro wieszak, to wieszak
  const x = at(0.5)
  const y = low(0.5) - 0.03
  s.as({season: 'czysty', sway: 0.12}, q => {
    for (const [dx, c] of [
      [-0.2, '#d8453a'],
      [0.05, '#f0bf2a'],
      [0.3, '#4f86c0']
    ] as const) {
      const p = x + dx
      q.box(p, y - 0.2, z, 0.12, 0.17, 0.02, c, {bottom: true})
      for (const m of [-1, 1]) q.box(p + m * 0.075, y - 0.105, z, 0.05, 0.07, 0.02, c, {bottom: true})
    }
  })
  flag(s, 0, high(0.5), z, 0.34, ['#2f4a8f', '#2f4a8f', '#d8322a'], 0.24)
  flag(s, 0, high(0.5), -z, 0.34, ['#2f8a5c', '#f0bf2a'], 0.24)
  // Wycieczka na szczyt: kaski, linki i jedno zdjęcie za wszystkich
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++) {
      const t = 0.3 + i * 0.035
      const [px, py] = [at(t), high(t) + 0.03]
      q.box(px, py, z, 0.035, 0.085, 0.035, ['#5b7f9c', '#5b7f9c', '#e5822c', '#5b7f9c'][i]!).box(
        px,
        py + 0.085,
        z,
        0.038,
        0.04,
        0.038,
        '#f0c9a4'
      )
    }
  })
}
