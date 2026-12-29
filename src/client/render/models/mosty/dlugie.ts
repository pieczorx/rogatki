import {shade, type Vec} from '../../kit.ts'
import {write} from '../napisy.ts'
import {beam, hip, stick} from '../tools.ts'
import {flag, OVERHEAD, type Span, WATER} from './klocki.ts'
import {stays, suspended} from './wiszace.ts'

// Mosty przez całe jezioro. Mają do 40 pól, więc każdy szczegół powtarza się rzadko, a między filarami jest prosto.

const TEAK = ['#8a6a4c', '#7b5d42', '#96745a', '#6f5440'] as const

/** Tablica na dwóch słupkach przy wjeździe, czytelna z obu stron */
function board(b: Span, x: number, z: number, text: string, back: string, ink: string, wide: number): void {
  const y = b.deck(x)
  for (const m of [-0.4, 0.4]) stick(b.s, [x + m * wide, y, z], [x + m * wide, y + 0.36, z], 0.013, '#8d97a5')
  b.s.box(x, y + 0.34, z, wide, 0.16, 0.022, back, {bottom: true})
  for (const side of [0, 2] as const) write(b.s, side, x, y + 0.42, z + (side ? -0.011 : 0.011), text, 0.085, ink, {fit: wide - 0.06})
}

export function ubein(b: Span): void {
  const {s, end} = b
  const dark = '#5c4632'
  b.planks(0.27, TEAK, {wide: 0.2, gap: 0.09, y: 0, thick: 0.016})
  for (const z of [-0.2, 0.2]) b.bar(z, -0.07, 0.05, 0.055, dark)
  // Słupy z rozebranego pałacu: każdy innej wysokości, bo nikt ich nie przycinał
  for (const x of b.every(1)) {
    const y = b.deck(x)
    b.both(side => {
      const top = y + 0.08 + b.random() * 0.2
      s.cylinder(x, b.bottom, side * 0.31, 0.038, top - b.bottom, TEAK[Math.floor(b.random() * 4)]!, {sides: 5, r2: 0.03, top: '#a98c6d'})
    })
    stick(s, [x, y - 0.09, -0.36], [x, y - 0.09, 0.36], 0.026, dark)
  }
  // Altanki, w których czeka się, aż przejdzie upał
  for (const x of b.long > 9 ? b.every(10) : []) {
    const y = b.deck(x)
    b.both(side => {
      s.box(x, y - 0.03, side * 0.4, 1.1, 0.045, 0.26, TEAK[0], {bottom: true})
      for (const m of [-0.48, 0.48]) s.box(x + m, b.bottom, side * 0.48, 0.05, y + 0.72 - b.bottom, 0.05, dark)
      s.box(x, y + 0.1, side * 0.46, 0.8, 0.03, 0.12, TEAK[2], {bottom: true})
    })
    hip(s, x, y + 0.7, 0, 1.3, 0.3, 1.24, '#a4553a', 0.6, 0.05)
    hip(s, x, y + 0.94, 0, 0.72, 0.2, 0.5, '#b8643f', 0.3)
  }
  // Ktoś z parasolem siedzi tu od wschodu słońca i łowi widoki
  const [x, y] = [b.every(1)[Math.floor(b.n * 0.3)]! + 0.45, b.deck(0)]
  s.as({season: 'czysty'}, q => {
    q.box(x, y + 0.02, 0.2, 0.09, 0.15, 0.09, '#d8732a').box(x, y + 0.17, 0.2, 0.07, 0.08, 0.07, '#d9a47c')
    q.box(x, y + 0.02, 0.27, 0.08, 0.04, 0.1, '#c9651f')
    stick(q, [x + 0.05, y + 0.1, 0.2], [x + 0.05, y + 0.42, 0.2], 0.008, '#6f5440')
    q.cylinder(x + 0.05, y + 0.36, 0.2, 0.2, 0.09, '#c9403a', {r2: 0.01, sides: 8})
  })
  b.lamps.push({x: -end, z: 0, r: 1.8, color: '#ffc978', power: 0.5})
}

export function pontony(b: Span): void {
  const {s, end} = b
  const steel = '#8b968c'
  const orange = '#df7a35'
  b.banks(0.5, '#9a958c', {cap: '#b9b4aa', long: 0.4})
  b.slab(0.46, 0.05, '#6f7a70', {top: '#a5aca2'})
  b.floor((i, f) => shade('#aab0a5', 0.94 + ((i + f) % 2) * 0.07), {walk: '#b9bfb4', edge: 0.44})
  for (const [i, x] of b.every(1).entries()) {
    const paint = i % 2 ? '#5b7f8f' : orange
    // Pływak ma dziób z obu stron, bo prąd nie pyta, z której płynie
    s.box(x, WATER - 0.2, 0, 0.56, 0.34, 1.06, paint, {top: shade(paint, 1.14), bottom: true})
    b.both(side => {
      const [near, tip] = [side * 0.53, side * 0.74]
      const [low, top] = [WATER - 0.06, WATER + 0.14]
      const p = (dx: number, y: number, z: number): Vec => [x + dx * 0.28, y, z]
      const face = (a: Vec, c: Vec, d: Vec, e: Vec, k: number): void =>
        void (side > 0 ? s.quad(a, c, d, e, shade(paint, k)) : s.quad(c, a, e, d, shade(paint, k)))
      face(p(-1, WATER - 0.2, near), p(1, WATER - 0.2, near), p(0.6, low, tip), p(-0.6, low, tip), 0.8)
      face(p(-0.6, low, tip), p(0.6, low, tip), p(0.6, top, tip), p(-0.6, top, tip), 1)
      face(p(-0.6, top, tip), p(0.6, top, tip), p(1, top, near), p(-1, top, near), 1.14)
      for (const m of [-1, 1]) {
        const [a, c, d, e] = [p(m, WATER - 0.2, near), p(m * 0.6, low, tip), p(m * 0.6, top, tip), p(m, top, near)]
        if (m * side > 0) s.quad(c, a, e, d, shade(paint, 0.9))
        else s.quad(a, c, d, e, shade(paint, 0.9))
      }
    })
    s.box(x, WATER + 0.14, 0, 0.3, b.deck(x) - 0.05 - WATER - 0.14, 0.86, steel)
    // Co czwarty trzyma się dna łańcuchem
    if (i % 4 === 1) b.both(side => stick(s, [x, WATER + 0.12, side * 0.7], [x + 0.4, WATER - 0.7, side * 1.5], 0.014, '#4a4f55'))
  }
  b.both(side => {
    b.fence(side * 0.44, '#ebe7da', {h: 0.13, gap: 0.55, bars: 1, r: 0.011, y: 0.03, post: '#c9403a'})
    b.bar(side * 0.47, -0.07, 0.03, 0.07, '#4a4f55')
  })
  for (const [i, x] of b.every(5).entries()) {
    b.lantern(x, (i % 2 ? 1 : -1) * 0.45, 0.62, '#6f7a70')
    s.as({season: 'czysty'}, q => q.cylinder(x + 0.6, WATER - 0.06, i % 2 ? -1.1 : 1.1, 0.1, 0.2, '#d8322a', {r2: 0.03, sides: 7}))
  }
  board(b, -end - 0.3, 0.6, 'NIE BUJAĆ', '#f0bf2a', '#26262e', 0.62)
  board(b, end + 0.3, -0.6, 'NIE BUJAĆ', '#f0bf2a', '#26262e', 0.62)
}

export function grobla(b: Span): void {
  const {s, end} = b
  const [rock, grass, stone] = ['#8f8a80', '#8fae58', '#b0a899']
  const half = b.type.blocks!.half * b.step
  const holes = b.stands
  const cuts = [-end - 0.2, ...holes.flatMap(x => [x - half, x + half]), end + 0.2]
  for (let i = 0; i < cuts.length; i += 2)
    b.run(
      [
        [0.86, b.bottom],
        [0.68, WATER - 0.06],
        [0.47, -0.065],
        [-0.47, -0.065],
        [-0.68, WATER - 0.06],
        [-0.86, b.bottom]
      ],
      (_, f) => (f === 0 || f === 4 ? rock : f === 2 ? stone : grass),
      {from: cuts[i], to: cuts[i + 1], loop: true}
    )
  b.slab(0.47, 0.07, stone, {top: '#c3bcae'})
  b.floor((i, f) => shade('#b9b1a2', 0.95 + ((i + f) % 3) * 0.04), {walk: '#cbc4b5', edge: 0.45, bed: '#9d958a'})
  for (const x of holes) b.arcade([[x - half, x + half]], 0.52, stone, {cover: 0.1, ring: '#d6cebd'})
  // Kamienie zsypano z wywrotki, więc każdy leży, jak chciał
  for (const x of b.every(0.9)) {
    if (holes.some(h => Math.abs(h - x) < half + 0.15)) continue
    b.both(side => {
      const r = b.random()
      s.ico(x + r * 0.4, WATER + 0.01, side * (0.7 + r * 0.06), 0.1 + r * 0.07, shade(rock, 0.88 + r * 0.24), {
        jag: 0.25,
        squash: 0.75,
        seed: Math.floor(r * 90)
      })
    })
  }
  b.both(side => b.fence(side * 0.46, '#e9e4d6', {h: 0.12, gap: 0.8, bars: 1, r: 0.012, y: 0.03}))
  for (const [i, x] of b.every(4.5).entries()) b.lantern(x, (i % 2 ? 1 : -1) * 0.45, 0.6, '#7d8794')
}

/** Kratownica o wygiętym pasie: tyle ma nad pomostem w ułamku `t` przęsła */
const arch = (t: number): number => 0.5 + 1.06 * (1 - (2 * t - 1) ** 2)

export function fordon(b: Span): void {
  const {s, end} = b
  const [iron, light, brick, pale] = ['#4f6b86', '#7592ab', '#a4604a', '#d3c6ae']
  const z = 0.46
  const spans = Math.max(2, Math.round(b.long / 4.2))
  const wide = b.long / spans
  const CELLS = 6
  b.banks(0.54, '#a99b86', {cap: '#c9bca6', long: 0.5})
  b.slab(0.45, 0.1, shade(iron, 0.8), {top: '#8d8a86'})
  b.floor((i, f) => shade('#a39c90', 0.94 + ((i + f) % 3) * 0.04), {walk: '#b3aa9b', edge: 0.42, bed: '#958c83'})
  b.both(side => {
    b.bar(side * z, -0.12, 0.08, 0.16, iron)
    b.fence(side * 0.41, light, {h: 0.16, gap: wide / CELLS, bars: 1, r: 0.01, y: 0.03})
  })
  for (let k = 0; k < spans; k++) {
    const x = (i: number): number => -end + (k + i / CELLS) * wide
    const top = (i: number): number => b.deck(x(i)) + arch(i / CELLS)
    for (let i = 0; i < CELLS; i++) {
      b.twin([x(i), top(i), z], [x(i + 1), top(i + 1), z], 0.07, 0.08, light)
      const back = i < CELLS / 2
      const [from, to] = back ? [i, i + 1] : [i + 1, i]
      b.both(side => stick(s, [x(from), top(from), side * z], [x(to), b.deck(x(to)) + 0.02, side * z], 0.02, iron))
      if (!i) continue
      b.twin([x(i), b.deck(x(i)), z], [x(i), top(i), z], 0.04, 0.05, iron)
      if (arch(i / CELLS) > OVERHEAD + 0.03) beam(s, [x(i), top(i), -z], [x(i), top(i), z], 0.05, 0.05, iron)
    }
    // Skrajne słupy stoją na filarze razem z sąsiednim przęsłem
    b.twin([x(0), b.deck(x(0)), z], [x(0), top(0), z], 0.09, 0.06, light)
    if (k) b.pier(x(0), 0.36, 0.52, '#a99b86', {nose: 0.24, top: b.deck(x(0)) - 0.11})
  }
  b.twin([end, b.deck(end), z], [end, b.deck(end) + arch(1), z], 0.09, 0.06, light)
  // Ceglane bramy z 1893 roku
  for (const side of [-1, 1]) {
    const x = side * (end + 0.12)
    const y = b.deck(x)
    b.both(m => {
      s.box(x, y - 0.1, m * 0.6, 0.3, 1.72, 0.24, brick, {top: pale})
      s.box(x, y + 0.44, m * 0.6, 0.33, 0.05, 0.27, pale, {bottom: true}).box(x, y + 1.62, m * 0.6, 0.36, 0.07, 0.3, pale, {bottom: true})
      hip(s, x, y + 1.69, m * 0.6, 0.32, 0.26, 0.28, '#5d6b78')
    })
    const low = y + OVERHEAD
    s.box(x, low, 0, 0.2, 0.2, 0.98, brick, {bottom: true, top: pale})
    write(s, side < 0 ? 3 : 1, x + side * 0.1, low + 0.1, 0, 'ANNO 1893', 0.1, '#f7f1e2', {fit: 0.8, lift: 0.006})
    b.lamps.push({x, z: 0, r: 2, color: '#ffc978', power: 0.7})
  }
  flag(s, -end - 0.12, b.deck(-end) + 1.95, 0.6, 0.36, ['#f7f5ee', '#d8322a'])
  flag(s, end + 0.12, b.deck(end) + 1.95, -0.6, 0.36, ['#f7f5ee', '#d8322a'])
}

/** Pelikan z całym obiadem w dziobie */
function pelican(b: Span, x: number, y: number, z: number, turn: 1 | -1): void {
  b.s.as({season: 'czysty'}, q => {
    q.ico(x, y + 0.07, z, 0.075, '#cbbfae', {squash: 0.8, seed: 3})
    stick(q, [x + turn * 0.05, y + 0.09, z], [x + turn * 0.07, y + 0.2, z], 0.022, '#f2ece0')
    q.box(x + turn * 0.075, y + 0.19, z, 0.05, 0.045, 0.045, '#f2ece0')
    q.box(x + turn * 0.15, y + 0.17, z, 0.12, 0.04, 0.03, '#e8a53a', {bottom: true})
  })
}

export function siedem(b: Span): void {
  const {s, end} = b
  const pale = '#dcd6c6'
  const shadow = '#b9b3a4'
  b.banks(0.5, '#c4bba6', {cap: '#ded6c2', long: 0.4})
  b.slab(0.47, 0.07, pale)
  for (const z of [-0.27, 0.27]) b.joist(z, -0.2, 0.13, 0.14, shadow)
  for (const x of b.every(2.1)) {
    const y = b.deck(x) - 0.19
    s.box(x, y - 0.13, 0, 0.24, 0.13, 0.86, pale, {bottom: true})
    b.both(side => {
      s.cylinder(x, b.bottom, side * 0.28, 0.1, y - 0.12 - b.bottom, shadow, {sides: 7})
      s.cylinder(x, WATER - 0.1, side * 0.28, 0.15, 0.17, '#9c9789', {sides: 7})
    })
  }
  b.floor((i, f) => shade('#b7b2a6', 0.96 + ((i + f) % 2) * 0.05), {walk: '#cdc7b8', edge: 0.43})
  b.both(side => {
    b.bar(side * 0.455, 0.02, 0.04, 0.09, pale)
    b.bar(side * 0.455, 0.15, 0.022, 0.022, '#aeb7bd')
  })
  const poles = b.every(4.2)
  for (const [i, x] of poles.entries()) {
    const side = i % 2 ? 1 : -1
    b.lantern(x, side * 0.45, 0.8, '#9aa3ab', {y: 0.1})
    if (i % 3 !== 2) pelican(b, x, b.deck(x) + 0.98, side * 0.45, i % 2 ? 1 : -1)
  }
  // Obok sterczy kawałek starego mostu, a na nim drzewo, którego nikt nie sadził i wszyscy pilnują
  const x = -end + Math.min(3.2, b.long * 0.3)
  const z = 1.05
  for (const m of [-0.34, 0.34]) s.box(x + m, b.bottom, z, 0.16, -0.1 - b.bottom, 0.3, '#a0937c')
  s.box(x, -0.1, z, 1.05, 0.11, 0.42, '#b8a98d', {top: '#c9b999', bottom: true})
  stick(s, [x, 0, z], [x + 0.05, 0.4, z], 0.03, '#6f5440')
  s.ico(x + 0.05, 0.46, z, 0.2, ['#5f8f4a', '#6d9f55'], {squash: 0.8, jag: 0.12, seed: 5})
  s.ico(x + 0.16, 0.36, z + 0.05, 0.13, '#6d9f55', {squash: 0.8, jag: 0.12, seed: 8})
}

export function rion(b: Span): void {
  const {s, end} = b
  const [white, grey] = ['#f2f1eb', '#cfcdc6']
  const towers = b.stands
  const far = b.long / towers.length / 2
  const rise = 1.75 + far * 0.24
  b.banks(0.5, '#b9b7b1', {cap: '#d3d1ca', long: 0.4})
  b.slab(0.47, 0.1, '#dfddd6')
  b.floor((i, f) => shade('#a9aaae', 0.96 + ((i + f) % 2) * 0.05), {walk: '#d3d1ca', edge: 0.44})
  b.both(side => b.fence(side * 0.455, '#7fa9c9', {h: 0.14, gap: 0.7, bars: 2, r: 0.011, y: 0.03}))
  for (const x of towers) {
    const y = b.deck(x)
    // Stopa wielka jak boisko leży na żwirze i nikt jej do dna nie przykręcił
    s.cylinder(x, b.bottom, 0, 0.86, WATER - 0.1 - b.bottom, '#b3b1aa', {r2: 0.44, sides: 12})
    s.cylinder(x, WATER - 0.12, 0, 0.42, 0.24, grey, {sides: 12, top: '#e4e2db'})
    s.cylinder(x, WATER + 0.1, 0, 0.32, Math.max(0.05, y - 0.62 - WATER), white, {r2: 0.27, sides: 10})
    s.cylinder(x, y - 0.52, 0, 0.27, 0.4, white, {r2: 0.66, sides: 8, top: grey})
    // Cztery nogi schodzą się nad jezdnią w jedną iglicę
    const join = y + rise * 0.74
    for (const m of [-1, 1]) b.twin([x + m * 0.36, y - 0.14, 0.56], [x + m * 0.05, join, 0.05], 0.11, 0.11, white)
    s.box(x, join - 0.08, 0, 0.17, y + rise - join + 0.2, 0.17, white, {taper: 0.7})
    s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, y + rise + 0.12, 0, 0.04, 0.04, 0.04, '#ff5a4a'))
    stays(b, x, y + rise + 0.05, [far - 0.08, far - 0.08], 0.45, {color: '#eef3f6', gap: 0.55, r: 0.012, harp: rise * 0.26, from: 0.04})
    b.lamps.push({x, z: 0, r: 2.6, color: '#d8e8ff', power: 0.9})
  }
  flag(s, -end - 0.25, 0, 0.62, 0.72, ['#3f77b5', '#f7f5ee', '#3f77b5', '#f7f5ee', '#3f77b5'], 0.3)
  flag(s, end + 0.25, 0, -0.62, 0.72, ['#3f77b5', '#f7f5ee', '#3f77b5', '#f7f5ee', '#3f77b5'], 0.3)
}

export function czanakkale(b: Span): void {
  const {s, end} = b
  const [red, dark, white] = ['#cf3a31', '#a52c26', '#f4f1ea']
  const towers = b.stands
  const rise = 1.75 + b.long * 0.05
  const z = 0.47
  b.banks(0.52, '#b6b3ab', {cap: '#d2cfc7', long: 0.46})
  b.slab(0.47, 0.07, '#d5d8da')
  b.both(side => {
    b.bar(side * 0.4, -0.15, 0.1, 0.09, '#a9b0b5')
    b.fence(side * 0.45, white, {h: 0.13, gap: 0.8, bars: 1, r: 0.011, y: 0.03})
  })
  b.floor((i, f) => shade('#9a9ca3', 0.95 + ((i + f) % 2) * 0.05), {walk: '#c9cbc9', edge: 0.43, bed: '#9b9994'})
  for (const x of towers) {
    const y = b.deck(x)
    s.box(x, b.bottom, 0, 0.8, WATER + 0.14 - b.bottom, 1.56, '#b6b3ab', {top: '#d2cfc7', taper: 0.9})
    const leg = (up: number): number => 0.62 - (0.13 * up) / rise
    const low = WATER + 0.1
    b.twin([x, low, leg(0)], [x, y + rise * 0.78, leg(rise * 0.78)], 0.18, 0.17, red)
    b.twin([x, y + rise * 0.78, leg(rise * 0.78)], [x, y + rise, leg(rise)], 0.17, 0.16, white)
    b.twin([x, y + rise, leg(rise)], [x, y + rise + 0.12, leg(rise)], 0.2, 0.19, red)
    for (const [up, c] of [
      [-0.34, red],
      [OVERHEAD + 0.06, red],
      [rise * 0.9, white]
    ] as const)
      beam(s, [x, y + up, -leg(up)], [x, y + up, leg(up)], 0.13, 0.14, c)
    s.as({neon: 0.9, season: 'czysty'}, q => {
      for (const side of [-1, 1]) q.box(x, y + rise + 0.18, side * leg(rise), 0.045, 0.05, 0.045, '#ff5a4a')
    })
    b.lamps.push({x, z: 0, r: 2.6, color: '#ffb8a0', power: 0.9})
  }
  // Dojazd do wieży idzie po filarach, bo tam lina jeszcze nic nie trzyma
  for (const side of [-1, 1])
    for (const at of b.every(2.4, end * 0.5 + 0.9, end)) {
      const x = side * at
      const y = b.deck(x)
      s.box(x, y - 0.28, 0, 0.2, 0.12, 0.92, '#c4c1b8', {bottom: true})
      b.both(m => s.box(x, b.bottom, m * 0.3, 0.16, y - 0.27 - b.bottom, 0.16, '#b6b3ab'))
    }
  suspended(b, towers, x => b.deck(x) + rise + 0.1, z + 0.02, {r: 0.03, color: white, gap: 0.55, hanger: '#dfe3e4', low: 0.24})
  b.both(side => b.bar(side * 0.475, -0.05, 0.02, 0.05, dark))
  board(b, -end - 0.36, 0.64, 'EUROPA', '#2f62a8', '#f7f5ee', 0.56)
  board(b, end + 0.36, -0.64, 'AZJA', '#2f62a8', '#f7f5ee', 0.56)
}
