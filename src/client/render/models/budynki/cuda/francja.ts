import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bush,
  flowers,
  gableRoof,
  hedge,
  hipRoof,
  lawn,
  on,
  patch,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, variants} from '../../tools.ts'
import {
  arch,
  around,
  buttresses,
  cottage,
  flood,
  lamp,
  pierced,
  pinnacle,
  plaza,
  polar,
  pond,
  relief,
  rose,
  rough,
  spot,
  statue,
  tourist,
  turret
} from './czesci.ts'

// Francja i Benelux

// --- Wieża Ajfla ---

/** Odległość lica nogi od osi wieży i szerokość samej nogi na kolejnych wysokościach */
const LEG: readonly (readonly [number, number, number])[] = [
  [0.3, 3.22, 1.3],
  [0.95, 2.84, 1.17],
  [1.6, 2.5, 1.05],
  [2.25, 2.21, 0.94],
  [2.85, 1.97, 0.85],
  [3.05, 1.9, 0.82],
  [3.95, 1.58, 0.7],
  [4.85, 1.31, 0.6],
  [5.7, 1.1, 0.52]
]
const NECK: readonly (readonly [number, number])[] = [
  [5.9, 1.05],
  [6.7, 0.87],
  [7.6, 0.72],
  [8.6, 0.6],
  [9.6, 0.51],
  [10.6, 0.44],
  [11.6, 0.385],
  [12.6, 0.34],
  [13.6, 0.3]
]
const legAt = (y: number): number => {
  const i = Math.max(
    1,
    LEG.findIndex(l => l[0] >= y)
  )
  const [a, b] = [LEG[i - 1]!, LEG[i]!]
  return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0])
}
const IRON = '#8f6d4a'

/** Krata: krzyżulec i poprzeczka między dwoma krawężnikami */
function braces(s: Shape, a0: Vec, b0: Vec, a1: Vec, b1: Vec, r: number, color: string): void {
  stick(s, a0, b1, r, color)
  stick(s, b0, a1, r, color)
  stick(s, a1, b1, r, color)
}

export const ajfel = variants(1, () => {
  const s = new Shape()
  plaza(s, 7, (x, z) => {
    const r = Math.hypot(x, z)
    return Math.abs(r - 1.1) < 0.24 || Math.abs(r - 2.6) < 0.2 ? '#c9b48c' : Math.abs(x) < 0.3 !== Math.abs(z) < 0.3 ? '#e6dcc4' : '#d8cdb4'
  })
  const corners = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1]
  ] as const
  for (const [sx, sz] of corners) {
    // Kamienny postument, a na nim cztery skośne buty
    s.bevel(sx * 2.52, 0, sz * 2.52, 1.86, 0.14, 1.86, '#cbbd9d', {r: 0.04, top: '#ddd1b4'})
    for (const [kx, kz] of corners)
      s.box(sx * 2.57 + kx * 0.6, 0.14, sz * 2.57 + kz * 0.6, 0.52, 0.24, 0.52, '#c4b492', {taper: 0.7, top: '#8b7a5c'})
    s.box(sx * 2.57, 0.14, sz * 2.57, 0.44, 0.34, 0.44, '#e9dfc6', {top: IRON})
    spot(s, sx * 1.72, sz * 1.72, 1.8, '#ffb65c', 1)
    lamp(s, sx * 3.38, sz * 1.64, 0.6, 0.8)
    lamp(s, sx * 1.64, sz * 3.38, 0.6, 0.8)
  }
  shine(s, 0, 0, 2.8, '#ffb65c', 0.7)

  flood(s, 0.42, q => {
    for (const [sx, sz] of corners) {
      const node = (i: number, k: number): Vec => {
        const [y, o, w] = LEG[i]!
        const [dx, dz] = [k === 1 || k === 2 ? w : 0, k >= 2 ? w : 0]
        return [sx * (o - dx), y, sz * (o - dz)]
      }
      for (let i = 0; i < LEG.length - 1; i++) {
        if (i === 4) continue
        for (let k = 0; k < 4; k++) {
          beam(q, node(i, k), node(i + 1, k), 0.105, 0.105, IRON)
          braces(q, node(i, k), node(i, (k + 1) % 4), node(i + 1, k), node(i + 1, (k + 1) % 4), 0.027, k % 2 ? '#a07a52' : '#977250')
        }
      }
    }
    // Trzon powyżej drugiego piętra
    for (let i = 0; i < NECK.length - 1; i++) {
      const [[y0, a], [y1, b]] = [NECK[i]!, NECK[i + 1]!]
      const lines = i < 3 ? [-1, -0.36, 0.36, 1] : [-1, 0, 1]
      for (let k = 0; k < 4; k++) {
        const side = wall(0, 0, (k * Math.PI) / 2)
        beam(q, on(side, a, y0, a), on(side, b, y1, b), 0.085 - i * 0.004, 0.085 - i * 0.004, IRON)
        for (let m = 1; m < lines.length; m++) {
          const [l, r] = [lines[m - 1]!, lines[m]!]
          if (m < lines.length - 1) stick(q, on(side, r * a, y0, a), on(side, r * b, y1, b), 0.026, '#977250')
          // Przy dwóch przęsłach krzyżulce schodzą się w jodełkę
          if (lines.length === 4 && m === 2) continue
          braces(q, on(side, l * a, y0, a), on(side, r * a, y0, a), on(side, l * b, y1, b), on(side, r * b, y1, b), 0.02, '#a07a52')
        }
      }
    }
    q.box(0, 5.8, 0, 0.16, 7.9, 0.16, '#7f6142')
    for (let k = 0; k < 4; k++) {
      const side = wall(0, 0, (k * Math.PI) / 2)
      // Wielki łuk między nogami; zaczyna się nad skrajnią pociągu z drutem
      const n = 12
      const point = (i: number, r: number): Vec => {
        const a = Math.PI * (0.1 + (0.8 * i) / n)
        const y = 0.52 + Math.sin(a) * r
        return on(side, -Math.cos(a) * r, y, legAt(y) - 0.02)
      }
      for (let i = 0; i < n; i++) {
        beam(q, point(i, 1.92), point(i + 1, 1.92), 0.07, 0.07, IRON)
        beam(q, point(i, 1.7), point(i + 1, 1.7), 0.05, 0.05, IRON)
        stick(q, point(i, i % 2 ? 1.7 : 1.92), point(i + 1, i % 2 ? 1.92 : 1.7), 0.02, '#a07a52')
      }
      for (const a of [-1, -0.72, -0.44, 0.44, 0.72, 1]) {
        const y = 0.52 + Math.sqrt(1.92 ** 2 - a * a)
        stick(q, on(side, a, y, legAt(y) - 0.02), on(side, a, 2.85, legAt(2.85)), 0.02, '#a07a52')
      }
      // Pierwsze piętro: fryz z arkadami, balustrada i pawilon ze szkła
      slab(q, side, 0, 2.8, 4.3, 0.2, 0.9, '#94714d', {from: 1.25})
      slab(q, side, 0, 3.0, 4.42, 0.045, 0.98, '#ab8359', {from: 1.23})
      for (const a of spread(14, 4.2)) arch(q, side, a, 2.815, 0.17, 0.15, '#5d452e', {out: 2.156, n: 3, gloss: 0})
      for (const a of spread(9, 4.3)) stick(q, on(side, a, 3.04, 2.18), on(side, a, 3.2, 2.18), 0.012, IRON)
      slab(q, side, 0, 3.19, 4.38, 0.025, 0.025, IRON, {from: 2.17})
      // Drugie piętro
      slab(q, side, 0, 5.66, 2.5, 0.17, 0.75, '#94714d', {from: 0.5})
      slab(q, side, 0, 5.83, 2.62, 0.035, 0.8, '#ab8359', {from: 0.5})
      for (const a of spread(9, 2.4)) arch(q, side, a, 5.675, 0.15, 0.13, '#5d452e', {out: 1.256, n: 3, gloss: 0})
      slab(q, side, 0, 5.99, 2.56, 0.022, 0.022, IRON, {from: 1.27})
      for (const a of spread(5, 2.5)) stick(q, on(side, a, 5.86, 1.28), on(side, a, 6.0, 1.28), 0.011, IRON)
    }
  })
  for (let k = 0; k < 4; k++) {
    const side = wall(0, 0, (k * Math.PI) / 2)
    s.as({gloss: 0.85, season: 'czysty', glow: 1}, q => slab(q, side, 0, 3.045, 1.9, 0.34, 0.42, '#6f98ab', {from: 1.36}))
    slab(s, side, 0, 3.385, 2.04, 0.035, 0.54, '#7c3f31', {from: 1.3})
    for (const a of spread(6, 1.9)) plate(s, side, a + 0.15, 3.045, 0.02, 0.34, '#5d452e', 1.786)
    s.as({gloss: 0.85, season: 'czysty', glow: 1}, q => slab(q, side, 0, 5.865, 0.8, 0.24, 0.3, '#6f98ab', {from: 0.66}))
  }
  // Szczyt: taras, gabinet pana Ajfla, latarnia i antena
  flood(s, 0.42, q => {
    q.box(0, 13.6, 0, 0.66, 0.1, 0.66, '#94714d', {taper: 1.35, bottom: true})
    q.box(0, 13.7, 0, 0.9, 0.04, 0.9, '#ab8359', {bottom: true})
    for (const [sx, sz] of corners) stick(q, [sx * 0.42, 13.74, sz * 0.42], [sx * 0.42, 13.95, sz * 0.42], 0.014, IRON)
    for (let k = 0; k < 4; k++) slab(q, wall(0, 0, (k * Math.PI) / 2), 0, 13.93, 0.86, 0.02, 0.02, IRON, {from: 0.41})
  })
  s.as({gloss: 0.8, season: 'czysty', glow: 1}, q => q.box(0, 13.74, 0, 0.5, 0.27, 0.5, '#6f98ab'))
  s.box(0, 14.01, 0, 0.62, 0.05, 0.62, IRON, {taper: 0.8, bottom: true})
  s.lathe(
    0,
    14.06,
    0,
    [
      [0.2, 0],
      [0.18, 0.14],
      [0.1, 0.25],
      [0.07, 0.3]
    ],
    ['#94714d', '#ab8359', '#94714d'],
    8
  )
  s.lathe(
    0,
    14.62,
    0,
    [
      [0.13, 0],
      [0.09, 0.09],
      [0.035, 0.13],
      [0.03, 0.9],
      [0.014, 0.92],
      [0.01, 1.9]
    ],
    ['#94714d', '#ab8359', '#d8d2c4', '#c94b3a', '#e9e4d8'],
    6
  )
  for (const y of [14.95, 15.2, 15.42]) s.box(0, y, 0, 0.22 - (y - 14.95) * 0.2, 0.012, 0.03, '#e9e4d8', {bottom: true})
  s.as({neon: 1, season: 'czysty'}, q => {
    q.box(0, 16.5, 0, 0.05, 0.05, 0.05, '#ff5a3c')
    // Żarówka to ostrosłup czubkiem na zewnątrz: od środka i tak nikt jej nie widzi
    const bulb = (sx: number, sz: number, o: number, y: number, r: number): void => {
      const tip: Vec = [sx * (o + r), y, sz * (o + r)]
      const rim: Vec[] = [
        [sx * (o - r), y, sz * (o + r)],
        [sx * o, y + r, sz * o],
        [sx * (o + r), y, sz * (o - r)],
        [sx * o, y - r, sz * o]
      ]
      for (let i = 0; i < 4; i++) {
        const [a, b] = [rim[i]!, rim[(i + 1) % 4]!]
        if (sx * sz > 0) q.tri(tip, a, b, '#fff0c0')
        else q.tri(tip, b, a, '#fff0c0')
      }
    }
    // Żarówki na krawężnikach: z daleka wieża cała się skrzy
    for (const [sx, sz] of corners) {
      for (let i = 0; i < 17; i++) {
        const y = 0.45 + i * 0.31
        const o = legAt(y) + 0.06
        bulb(sx, sz, o, y, 0.022)
      }
      for (let i = 0; i < 13; i++) {
        const t = i / 13
        const n = Math.floor(t * (NECK.length - 1))
        const k = t * (NECK.length - 1) - n
        const o = NECK[n]![1] + (NECK[n + 1]![1] - NECK[n]![1]) * k + 0.05
        bulb(sx, sz, o, 5.9 + t * 7.7, 0.02)
      }
    }
  })
  // Reflektor na szczycie krąży jak latarnia morska
  const beacon = new Shape()
  beacon.cylinder(0, 0, 0, 0.075, 0.2, '#5d452e', {sides: 8})
  beacon.barrel(0, 0.11, 0, 0.075, 0.36, '#8b7a5c', {sides: 8})
  beacon.as({neon: 1, season: 'czysty'}, q => {
    for (const m of [-1, 1]) q.barrel(m * 0.19, 0.11, 0, 0.068, 0.02, '#fff6d8', {sides: 8})
  })
  spin(s, {shape: beacon, x: 0, y: 14.38, z: 0, axis: 'y', spins: 140})
  return s
})

// --- Łuk Triumfalski ---

export const triumfalski = variants(1, () => {
  const s = new Shape()
  const [stone, trim] = ['#dccfae', '#eee4c9']
  plaza(s, 5, (x, z) =>
    Math.abs(((Math.atan2(x, z) / Math.PI) * 6 + 12.5) % 1) - 0.5 > 0 ? '#c9bda3' : Math.hypot(x, z) > 2.1 ? '#a39c90' : '#d6ccb4'
  )
  const [W, D, H] = [1.5, 1.1, 2.62]
  const front = [wallOf(0, 0, W * 2, D * 2, 0), wallOf(0, 0, W * 2, D * 2, 2)]
  const sides = [wallOf(0, 0, W * 2, D * 2, 1), wallOf(0, 0, W * 2, D * 2, 3)]
  flood(s, 0.2, q => {
    for (const w of front)
      pierced(q, w, -W, W, 0, H, D - 0.5, [{a: 0, wide: 1, h: 2.12}], stone, {inner: shade(stone, 0.94), n: 10, ends: false})
    for (const w of sides)
      pierced(q, w, -D, D, 0, H, W - 0.5, [{a: 0, wide: 1, h: 1.46}], stone, {inner: shade(stone, 0.94), n: 8, ends: false})
    // Sklepienie nad środkiem i jego kasetony
    q.quad([-0.5, 2.14, -0.5], [0.5, 2.14, -0.5], [0.5, 2.14, 0.5], [-0.5, 2.14, 0.5], shade(stone, 0.8))
    for (const w of [...front, ...sides]) {
      const long = front.includes(w)
      const [half, open] = [long ? W : D, 0.5]
      for (const m of [-1, 1]) {
        const mid = (m * (half + open)) / 2
        slab(q, w, mid, 0, half - open + 0.05, 0.16, 0.06, trim)
        slab(q, w, mid, long ? 1.56 : 0.9, half - open + 0.03, 0.05, 0.04, trim)
        if (long) {
          // Rzeźby na filarach: Marsylianka i trzy koleżanki
          slab(q, w, mid, 0.16, 0.62, 0.24, 0.16, stone)
          for (const [dx, h] of [
            [-0.17, 0.52],
            [0, 0.72],
            [0.17, 0.5]
          ] as const) {
            const [x, y, z] = on(w, mid + dx, 0.4, 0.09)
            statue(q, x, y, z, h, trim, {turn: Math.atan2(w.ox, w.oz), ...(dx ? {} : {arms: 1.4})})
          }
          plate(q, w, mid, 1.72, 0.66, 0.4, shade(stone, 0.86))
          for (const dx of spread(6, 0.6)) slab(q, w, mid + dx, 1.76, 0.05, 0.22 + Math.abs(dx) * 0.3, 0.03, trim, {bottom: false})
        } else {
          plate(q, w, mid, 1.05, 0.36, 0.42, shade(stone, 0.86))
          plate(q, w, mid, 1.72, 0.4, 0.4, shade(stone, 0.9))
        }
      }
      const l = half * 2
      slab(q, w, 0, H - 0.34, l + 0.1, 0.2, 0.035, trim)
      for (const a of spread(long ? 26 : 18, l))
        slab(q, w, a, H - 0.32, 0.05, 0.13, 0.025, shade(stone, 0.92), {from: 0.036, bottom: false})
      slab(q, w, 0, H - 0.14, l + 0.24, 0.1, 0.12, trim)
      slab(q, w, 0, H - 0.04, l + 0.3, 0.05, 0.15, shade(trim, 1.02))
    }
    // Attyka z tarczami
    shell(q, 0, H, 0, W * 2 - 0.1, 0.66, D * 2 - 0.1, stone)
    for (const [k, l] of [W * 2 - 0.1, D * 2 - 0.1, W * 2 - 0.1, D * 2 - 0.1].entries()) {
      const w = wallOf(0, 0, W * 2 - 0.1, D * 2 - 0.1, k as 0 | 1 | 2 | 3, H)
      for (const a of spread(k % 2 ? 6 : 9, l - 0.12)) {
        slab(q, w, a - (l - 0.12) / (k % 2 ? 12 : 18), 0.1, 0.05, 0.42, 0.03, trim)
        q.as({gloss: 0.4}, g => slab(g, w, a, 0.2, 0.17, 0.22, 0.035, '#cdbd95'))
      }
      slab(q, w, 0, 0.54, l + 0.14, 0.12, 0.08, trim)
    }
    q.box(0, H + 0.6, 0, W * 2 + 0.04, 0.1, D * 2 + 0.04, trim, {top: '#c4b795'})
    q.box(0, H + 0.7, 0, W * 2 - 0.3, 0.07, D * 2 - 0.3, stone, {top: '#b3a888'})
  })
  for (const x of [-0.7, 0, 0.7]) tourist(s, x, 0.86 - Math.abs(x) * 0.6, 5 + x * 10, H + 0.7)
  // Flaga pod sklepieniem, wysoko nad drutem
  for (const [i, c] of ['#2b4a8c', '#f2eee4', '#c8372e'].entries())
    s.as({sway: 0.35, season: 'czysty'}, q => {
      const [l, r] = [-0.27 + i * 0.18, -0.09 + i * 0.18]
      q.quad([l, 1.24, 0], [r, 1.24, 0], [r, 1.96, 0], [l, 1.96, 0], c).quad([r, 1.24, 0], [l, 1.24, 0], [l, 1.96, 0], [r, 1.96, 0], c)
    })
  s.box(0, 1.96, 0, 0.6, 0.02, 0.02, '#c9a45a', {bottom: true})
  stick(s, [0, 1.98, 0], [0, 2.14, 0], 0.01, '#8b7a5c')
  s.as({neon: 0.9, season: 'czysty'}, q => patch(q, 0, 0, 0.16, 0.16, '#ff9a3c', 1, 'czysty'))
  shine(s, 0, 0, 1.6, '#ffb765', 0.9)
  for (const m of [-1, 1]) {
    for (const k of [-1, 1]) {
      lawn(s, m * 2.02, k * 2.02, 0.9, 0.9)
      hedge(s, m * 1.62, k * 1.62, m * 2.42, k * 1.62, 0.12, 0.07)
      flowers(s, m * 2.02, k * 2.3, 0.7, 0.26, 3 + m + k, ['#d8453a', '#f2eee4', '#3f62a8'])
      lamp(s, m * 1.64, k * 2.4, 0.66)
      spot(s, m * 1.1, k * 1.32, 1.3, '#ffca82', 1)
    }
  }
  return s
})

// --- Notre-Drama ---

const WITRAZ = ['#3f62a8', '#b23a4c', '#5a8fc4', '#8a4a9a', '#d08a3a'] as const

export const notredrama = variants(1, () => {
  const s = new Shape()
  const [stone, trim, lead] = ['#d9ccae', '#ebe1c8', '#6f7d88']
  plaza(s, 6, (_x, z) => (z > 1.9 ? '#d3c8b0' : '#c9bea6'))
  for (const m of [-1, 1]) lawn(s, m * 2.35, -0.9, 1.1, 3.9)
  const [front, w, nave] = [1.95, 2.7, 1.12]
  // Fasada: trzy portale, galeria królów, rozeta i dwie wieże bez hełmów
  flood(s, 0.17, q => {
    const [fz, fd] = [front - 0.36, 0.78]
    shell(q, 0, 0, fz, w, 2.5, fd, stone)
    q.quad([-w / 2, 2.5, fz + fd / 2], [w / 2, 2.5, fz + fd / 2], [w / 2, 2.5, fz - fd / 2], [-w / 2, 2.5, fz - fd / 2], shade(stone, 0.9))
    const f = wallOf(0, fz, w, fd, 0)
    for (const [a, wide, h] of [
      [-0.88, 0.5, 0.78],
      [0, 0.6, 0.9],
      [0.88, 0.5, 0.78]
    ] as const) {
      for (const [k, c] of [trim, shade(stone, 0.88), trim, shade(stone, 0.8)].entries())
        arch(q, f, a, 0, wide - k * 0.09, h - k * 0.075, c, {kind: 'ostry', out: 0.012 + k * 0.004, n: 8, gloss: 0})
      arch(q, f, a, 0, wide * 0.4, h * 0.52, '#6b2f28', {kind: 'prosty', out: 0.032, gloss: 0.2})
    }
    for (const a of [-1.3, -0.44, 0.44, 1.3]) buttresses(q, f, [a], 2.45, 0.09, stone, {wide: 0.14})
    slab(q, f, 0, 0.98, w, 0.05, 0.05, trim)
    for (const a of spread(26, w - 0.1)) {
      const [x, y, z] = on(f, a, 1.04, 0.03)
      q.box(x, y, z, 0.045, 0.2, 0.045, a % 2 ? trim : shade(trim, 0.95), {taper: 0.7})
    }
    slab(q, f, 0, 1.27, w + 0.02, 0.045, 0.06, trim)
    for (const m of [-1, 1]) {
      for (const d of [-0.12, 0.12]) arch(q, f, m * 0.87 + d, 1.42, 0.17, 0.5, '#3d4a63', {kind: 'ostry', glow: 1, frame: trim, n: 6})
    }
    slab(q, f, 0, 2.06, w + 0.02, 0.04, 0.05, trim)
    for (const a of spread(17, w - 0.12))
      arch(q, f, a, 2.12, 0.1, 0.32, '#8c8068', {kind: 'ostry', n: 4, gloss: 0, frame: trim, edge: 0.015})
    slab(q, f, 0, 2.48, w + 0.05, 0.06, 0.06, trim)
    // Boki korpusu wież
    for (const k of [1, 3] as const) {
      const side = wallOf(0, fz, w, fd, k)
      buttresses(q, side, [-0.32, 0.32], 2.45, 0.08, stone, {wide: 0.13})
      arch(q, side, 0, 1.42, 0.2, 0.5, '#3d4a63', {kind: 'ostry', glow: 1, frame: trim})
      slab(q, side, 0, 2.48, fd + 0.05, 0.06, 0.06, trim)
    }
    for (const m of [-1, 1]) {
      const [tx, tw, th] = [m * 0.87, 0.92, 1.32]
      shell(q, tx, 2.52, fz, tw, th, fd - 0.02, stone)
      q.box(tx, 2.52 + th, fz, tw + 0.1, 0.09, fd + 0.08, trim, {top: shade(lead, 0.95), bottom: true})
      for (const k of [0, 1, 2, 3] as const) {
        const side = wallOf(tx, fz, tw, fd - 0.02, k, 2.52)
        const long = k % 2 ? fd : tw
        for (const d of [-1, 1]) {
          arch(q, side, d * long * 0.19, 0.12, 0.2, 0.98, '#4a4338', {kind: 'ostry', frame: trim, bars: 1, gloss: 0.1, n: 6})
          slab(q, side, d * (long / 2 - 0.05), 0, 0.1, th, 0.045, shade(stone, 1.04), {bottom: false})
          const [x, y, z] = on(side, d * (long / 2 - 0.05), th + 0.09, -0.03)
          q.box(x, y, z, 0.07, 0.09, 0.07, trim, {taper: 0.4})
        }
      }
      // Gargulce na zastępstwie
      for (const k of [-1, 1])
        beam(q, [tx + k * 0.4, 3.78, front - 0.02], [tx + k * 0.56, 3.8, front + 0.16], 0.05, 0.05, shade(stone, 0.75), {
          tip: 0.5,
          caps: true
        })
    }
  })
  const f = wallOf(0, front - 0.36, w, 0.78, 0)
  rose(s, f, 0, 1.68, 0.29, trim, WITRAZ, 14)
  // Nawa z nawami bocznymi, transept i prezbiterium
  const back = -2.0
  const long = front - 0.75 - back
  const mid = (front - 0.75 + back) / 2
  flood(s, 0.1, q => {
    shell(q, 0, 0, mid + 0.2, w - 0.5, 0.92, long - 0.4, stone)
    for (const m of [-1, 1]) {
      const [a, b] = [(m * nave) / 2, (m * (w - 0.5)) / 2 + m * 0.05]
      const [n, e] = [mid + 0.2 - (long - 0.4) / 2, mid + 0.2 + (long - 0.4) / 2]
      if (m > 0) q.quad([b, 0.9, e], [b, 0.9, n], [a, 1.16, n], [a, 1.16, e], lead)
      else q.quad([b, 0.9, n], [b, 0.9, e], [a, 1.16, e], [a, 1.16, n], lead)
    }
    shell(q, 0, 0.9, mid + 0.2, nave, 1.05, long - 0.4, stone)
    // Półkoliste prezbiterium
    q.lathe(
      0,
      0,
      back + 0.4,
      [
        [(w - 0.5) / 2, 0],
        [(w - 0.5) / 2, 0.92],
        [nave / 2, 1.16],
        [nave / 2, 1.95],
        [0, 2.55]
      ],
      [stone, lead, stone, lead],
      14
    )
    for (const m of [-1, 1] as const) {
      const side = wallOf(0, mid + 0.2, w - 0.5, long - 0.4, m > 0 ? 1 : 3)
      const high = wallOf(0, mid + 0.2, nave, long - 0.4, m > 0 ? 1 : 3)
      const at = spread(8, long - 0.5).filter(a => Math.abs(m * a - 0.55) > 0.3)
      buttresses(q, side, at, 1.35, 0.3, stone, {wide: 0.09, pin: 0.4})
      for (const a of spread(8, long - 0.5, 0.2))
        if (Math.abs(m * a - 0.55) > 0.38) arch(q, side, a, 0.2, 0.18, 0.55, '#46587c', {kind: 'ostry', glow: 1, frame: trim, n: 4})
      for (const a of spread(8, long - 0.5, 0.2))
        if (Math.abs(m * a - 0.55) > 0.38) arch(q, high, a, 0.45 + 0.9, 0.2, 0.5, '#46587c', {kind: 'ostry', glow: 1, frame: trim, n: 4})
      slab(q, high, 0, 1.9, long - 0.4, 0.05, 0.04, trim)
      // Łuki przyporowe
      for (const a of at)
        q.tube([on(side, a, 1.32, 0.12), on(side, a, 1.62, -0.12), on(high, a, 1.74, 0)], 0.032, trim, {sides: 4, caps: false})
      around(5, (_t, i) => {
        const a = Math.PI + m * (0.3 + i * 0.28)
        const [px, pz] = polar(1.42, a)
        const [hx, hz] = polar(nave / 2, a)
        pinnacle(q, px, 0, back + 0.4 + pz, 0.1, 1.75, stone)
        q.tube(
          [
            [px, 1.1, back + 0.4 + pz],
            [(px + hx) / 2, 1.6, back + 0.4 + (pz + hz) / 2],
            [hx, 1.72, back + 0.4 + hz]
          ],
          0.028,
          trim,
          {sides: 4, caps: false}
        )
        if (i > 3) return
        const wn = wall(polar((w - 0.5) / 2, a + 0.14 * m)[0], back + 0.4 + polar((w - 0.5) / 2, a + 0.14 * m)[1], a + 0.14 * m)
        arch(q, wn, 0, 0.2, 0.18, 0.55, '#46587c', {kind: 'ostry', glow: 1, frame: trim, n: 4, out: 0.03})
      })
    }
    // Transept z własnymi rozetami
    const tz = mid + 0.2 - 0.55
    shell(q, 0, 0, tz, w + 0.12, 1.95, 0.72, stone)
    gableRoof(q, 0, 1.95, tz, w + 0.12, 0.62, 0.72, lead, {wall: stone, eave: 0.04, verge: 0.03})
    for (const m of [-1, 1] as const) {
      const end = wallOf(0, tz, w + 0.12, 0.72, m > 0 ? 1 : 3)
      arch(q, end, 0, 0, 0.34, 0.6, trim, {kind: 'ostry', gloss: 0})
      arch(q, end, 0, 0, 0.2, 0.42, '#6b2f28', {kind: 'ostry', out: 0.02, gloss: 0.2})
      for (const d of [-0.33, 0.33]) buttresses(q, end, [d], 1.95, 0.07, stone, {wide: 0.09, pin: 0.45})
      rose(q, end, 0, 1.42, 0.24, trim, WITRAZ, 12)
    }
  })
  gableRoof(s, 0, 1.95, mid + 0.2, nave + 0.02, 0.66, long - 0.4, lead, {along: 'z', eave: 0.05, verge: 0, wall: stone})
  s.box(0, 2.66, mid + 0.2, 0.03, 0.07, long - 0.5, '#8fa39a')
  // Iglica z kogutem i zieloni apostołowie na schodkach
  const tz = mid + 0.2 - 0.55
  s.lathe(
    0,
    2.5,
    tz,
    [
      [0.17, 0],
      [0.13, 0.5],
      [0.16, 0.54],
      [0.09, 0.9],
      [0.1, 0.94],
      [0, 2.55]
    ],
    ['#7d8b94', '#94a3ab', '#7d8b94', '#94a3ab', '#6f7d88'],
    8
  )
  for (let i = 0; i < 8; i++) for (const m of [-1, 1]) s.box(m * (0.085 - i * 0.009), 3.6 + i * 0.16, tz, 0.035, 0.035, 0.02, '#94a3ab')
  s.as({gloss: 0.8}, q => q.box(0, 5.02, tz, 0.09, 0.07, 0.02, '#e0b04a').box(0.03, 5.08, tz, 0.03, 0.05, 0.02, '#e0b04a'))
  for (const a of [0.8, 2.35, 3.95, 5.5])
    for (const k of [0, 1]) statue(s, polar(0.3 + k * 0.17, a)[0], 2.52 - k * 0.2, tz + polar(0.3 + k * 0.17, a)[1], 0.2, '#6fa592')
  // Plac przed katedrą
  for (const x of [-2.4, 2.4]) {
    lamp(s, x, 2.6)
    tree(s, x, 1.1, 0.95, x > 0 ? 3 : 4)
    tree(s, x, -2.4, 1.05, x > 0 ? 7 : 9)
    bush(s, x, -0.6, 0.2, 5)
    bush(s, x + 0.25, 0.1, 0.16, 6)
    bench(s, x * 0.76, 2.55, Math.PI)
  }
  for (const x of [-1.2, 0, 1.2]) spot(s, x, 2.32, 1.2, '#ffca82', 0.9)
  for (const x of [-1.9, 1.9]) spot(s, x, -0.7, 1.5, '#ffca82', 0.7)
  for (const [i, x] of [-0.5, 0.35, 0.9].entries()) tourist(s, x, 2.62 + (i % 2) * 0.14, 20 + i)
  return s
})

// --- Piramida Luzu ---

/** Szklana piramida: romby szyb i cienkie linki stelaża */
function pyramid(s: Shape, x: number, z: number, half: number, h: number, n: number, y = 0): void {
  for (let k = 0; k < 4; k++) {
    const side = wall(x, z, (k * Math.PI) / 2, y)
    const at = (u: number, v: number): Vec => on(side, (u - (n - v) / 2) * ((half * 2) / n), (h * v) / n, half * (1 - v / n))
    s.as({gloss: 0.95, season: 'czysty', glow: 0.75}, q => {
      for (let v = 0; v < n; v++) {
        for (let u = 0; u < n - v; u++) {
          q.tri(at(u, v), at(u + 1, v), at(u, v + 1), (u + v) % 2 ? '#8fb9c9' : '#a4cad6')
          if (u < n - v - 1) q.tri(at(u + 1, v), at(u + 1, v + 1), at(u, v + 1), (u + v) % 2 ? '#9cc4d1' : '#86b0c1')
        }
      }
    })
    const lift = (p: Vec): Vec => [p[0] + side.ox * 0.012, p[1] + 0.008, p[2] + side.oz * 0.012]
    for (let i = 0; i < n; i++) {
      stick(s, lift(at(i, 0)), lift(at(i, n - i)), 0.0085, '#e8ecee')
      stick(s, lift(at(i + 1, 0)), lift(at(0, i + 1)), 0.0085, '#e8ecee')
      if (i && i % 2 === 0) stick(s, lift(at(0, i)), lift(at(n - i, i)), 0.007, '#e8ecee')
    }
    stick(s, on(side, half, 0, half), on(side, 0, h, 0), 0.02, '#dfe5e8')
    slab(s, side, 0, 0, half * 2 + 0.06, 0.045, 0.05, '#d8d4c8', {from: half - 0.02})
  }
}

export const luzu = variants(1, () => {
  const s = new Shape()
  const [stone, trim, slate] = ['#e2d3ac', '#f1e7cb', '#5d6b7c']
  plaza(s, 7, (x, z) => (Math.abs(x) < 0.5 || Math.abs(z - 0.55) < 0.5 ? '#ded5c1' : '#cfc5ae'))
  // Skrzydło pałacu od północy, z mansardą i trzema pawilonami
  const [pz, pd, ph] = [-2.98, 0.94, 1.12]
  flood(s, 0.18, q => {
    shell(q, 0, 0, pz, 6.7, ph, pd, stone)
    const f = wallOf(0, pz, 6.7, pd, 0)
    for (const a of spread(22, 6.5)) {
      if (Math.min(Math.abs(a), Math.abs(Math.abs(a) - 2.85)) < 0.42) continue
      arch(q, f, a, 0.08, 0.15, 0.38, '#5a6f82', {glow: 1, frame: trim, n: 4})
      arch(q, f, a, 0.6, 0.12, 0.34, '#5a6f82', {glow: 1, frame: trim, kind: 'prosty'})
    }
    for (const y of [0.52, 1.06]) slab(q, f, 0, y, 6.72, 0.04, 0.04, trim)
    slab(q, f, 0, ph, 6.76, 0.05, 0.06, trim)
  })
  const mansard = (x: number, w: number, y: number, d: number, h: number): void => {
    s.box(x, y, pz, w, h * 0.72, d, slate, {taper: 1 - 0.3 / w, taperZ: 0.62, top: shade(slate, 0.85)})
  }
  mansard(0, 6.72, ph + 0.05, pd + 0.04, 0.42)
  for (const a of spread(12, 6))
    if (Math.abs(Math.abs(a) - 2.85) > 0.3 && Math.abs(a) > 0.4)
      s.as({glow: 1, season: 'czysty', gloss: 0.5}, q => q.box(a, ph + 0.08, pz + pd / 2 - 0.05, 0.11, 0.17, 0.1, '#5a6f82', {top: slate}))
  for (const x of [-2.85, 0, 2.85]) {
    const [w, h, d] = [x ? 0.82 : 1.05, x ? 1.36 : 1.52, pd + 0.24]
    flood(s, 0.2, q => {
      shell(q, x, 0, pz, w, h, d, shade(stone, 1.03))
      const f = wallOf(x, pz, w, d, 0)
      arch(q, f, 0, 0, w * 0.36, 0.5, '#4a3a2c', {frame: trim, gloss: 0, glow: 0.8})
      for (const m of [-1, 1]) {
        for (const y of [0.1, 0.72])
          q.lathe(
            ...on(f, m * w * 0.34, y, 0.05),
            [
              [0.035, 0],
              [0.028, 0.44]
            ],
            trim,
            6
          )
        arch(q, f, m * w * 0.12, 0.72, 0.13, 0.42, '#5a6f82', {glow: 1, frame: trim, n: 4})
      }
      for (const y of [0.56, 0.64, h - 0.12]) slab(q, f, 0, y, w + 0.05, 0.05, 0.07, trim)
      slab(q, f, 0, h, w * 0.62, 0.03, 0.07, trim)
      q.tri(on(f, -w * 0.34, h + 0.03, 0.05), on(f, w * 0.34, h + 0.03, 0.05), on(f, 0, h + 0.2, 0.05), trim)
      for (const m of [-1, 0, 1]) statue(q, ...on(f, m * w * 0.36, h + 0.02, 0.02), m ? 0.2 : 0.24, trim)
    })
    s.box(x, h, pz, w + 0.02, 0.5, d, slate, {taper: 0.66, taperZ: 0.6, top: shade(slate, 0.85)})
    s.box(x, h + 0.5, pz, w * 0.62, 0.035, d * 0.55, '#b99a55')
  }
  // Wielka piramida, trzy małe i trójkątne baseny z fontannami
  pyramid(s, 0, 0.55, 1.72, 2.12, 9)
  for (const [x, z] of [
    [-2.62, 0.55],
    [2.62, 0.55],
    [0, -1.86]
  ] as const)
    pyramid(s, x, z, 0.36, 0.46, 3)
  // Wejście
  s.box(0, 0, 2.36, 0.62, 0.44, 0.2, '#d8dde0', {top: '#b9c2c8'})
  s.as({glow: 1, gloss: 0.9, season: 'czysty'}, q => plate(q, wall(0, 2.46, 0), 0, 0, 0.5, 0.36, '#8fb9c9', 0.006))
  s.box(0, 0, 2.47, 0.025, 0.36, 0.02, '#c9d0d4')
  for (const mx of [-1, 1]) {
    for (const mz of [-1, 1]) {
      const [cx, cz] = [mx * 2.25, 0.55 + mz * 1.72]
      const p: [number, number][] = [
        [cx + mx * 0.95, cz + mz * 0.55],
        [cx + mx * 0.95, cz - mz * 0.62],
        [cx - mx * 0.42, cz + mz * 0.55]
      ]
      const ring = mx * mz > 0 ? p : [p[0]!, p[2]!, p[1]!]
      s.prism(ring, 0, 0.075, '#b9b2a4')
      const [gx, gz] = [(p[0]![0] + p[1]![0] + p[2]![0]) / 3, (p[0]![1] + p[1]![1] + p[2]![1]) / 3]
      s.as({gloss: 0.95, season: 'czysty', neon: 0.12}, q =>
        q.prism(
          ring.map(([x, z]) => [gx + (x - gx) * 0.86, gz + (z - gz) * 0.86] as const),
          0.01,
          0.075,
          '#3f86a8'
        )
      )
      s.as({season: 'czysty', gloss: 0.8, neon: 0.25}, q =>
        q.lathe(
          gx,
          0.08,
          gz,
          [
            [0.028, 0],
            [0.02, 0.34],
            [0.055, 0.4],
            [0, 0.46]
          ],
          '#dff1f6',
          5
        )
      )
      shine(s, gx, gz, 0.8, '#8fd0ff', 0.5)
    }
    lamp(s, mx * 1.3, 3.2, 0.62)
    lamp(s, mx * 3.2, -1.75, 0.62)
  }
  shine(s, 0, 0.55, 2.8, '#ffcf8a', 0.9)
  for (const x of [-2.85, 0, 2.85]) spot(s, x + 0.55, -2.1, 1.1, '#ffca82', 0.9)
  for (const [i, [x, z]] of (
    [
      [-0.7, 2.75],
      [-0.45, 2.95],
      [0.6, 2.8],
      [1.9, 3.1],
      [-2.5, 3.0],
      [2.2, -1.3]
    ] as const
  ).entries())
    tourist(s, x, z, 31 + i)
  return s
})

// --- Mont Saint-Misiek ---

export const misiek = variants(1, (_v, random) => {
  const s = new Shape()
  const [stone, trim, slate] = ['#cbb994', '#e2d5b6', '#6a7684']
  // Odpływ: mokry piasek i to, co zostało z morza
  plaza(s, 8, (x, z) => (rough(Math.round(x * 2), Math.round(z * 2), 4) < 0.35 && Math.hypot(x, z) > 2.9 ? null : '#d9c69a'), 2)
  for (const [x, z, w, d] of [[0, 0, 7.96, 7.96]] as const) pond(s, x, z, w, d, '#5a9fb5', 0.008)
  const height = (x: number, z: number): number => {
    const r = Math.hypot(x * 1.02, z * 1.1)
    if (r > 2.75) return 0
    const t = 1 - r / 2.75
    return 0.42 + 2.5 * t ** 1.05 + (rough(x, z, 9) - 0.5) * 0.34 * (r < 0.9 ? 0 : 1)
  }
  relief(s, 3, 22, height, (x, y, z, up) => (up > 0.72 ? (y > 0.8 ? '#7fa552' : '#94a869') : rough(x, z, 2) > 0.5 ? '#9c8f7c' : '#8a7e6e'))
  // Mury z basztami dookoła
  flood(s, 0.1, q => {
    around(
      14,
      (a, i) => {
        const [r, n] = [2.86, 14]
        const w = wall(Math.sin(a) * r * Math.cos(Math.PI / n), Math.cos(a) * r * Math.cos(Math.PI / n), a)
        const l = 2 * r * Math.sin(Math.PI / n)
        if (i) slab(q, w, 0, 0, l, 0.62, 0.16, stone, {from: -0.16})
        else pierced(q, w, -l / 2, l / 2, 0, 0.72, 0.18, [{a: 0, wide: 0.4, h: 0.46}], stone)
        for (const d of spread(5, l)) slab(q, w, d, i ? 0.62 : 0.72, 0.12, 0.09, 0.06, trim, {from: -0.07})
      },
      0
    )
    around(
      7,
      a => {
        const [x, z] = polar(2.86, a)
        turret(q, x, 0, z, 0.24, 0.86, stone, a % 2 > 1 ? {roof: slate, cone: 0.42} : {merlons: true})
      },
      0.25
    )
  })
  // Miasteczko w pętli ulicy wspina się na skałę
  const plaster = ['#efe4cb', '#e2cfa8', '#d8c3a0', '#f2ead8']
  for (let i = 0; i < 38; i++) {
    const ring = i < 17 ? 0 : i < 30 ? 1 : 2
    const [from, n, r] = [
      [0, 17, 2.42],
      [17, 13, 1.92],
      [30, 8, 1.52]
    ][ring] as [number, number, number]
    const a = ((i - from + 0.5) / n) * Math.PI * 2 + ring * 0.2
    if (ring === 0 && Math.abs(Math.sin(a)) < 0.14 && Math.cos(a) > 0) continue
    // Północny stok zostaje dziki
    if (ring && Math.cos(a) < -0.55) continue
    const [x, z] = polar(r, a)
    const h = 0.24 + random() * 0.16
    cottage(s, x, height(x, z) - 0.12, z, 0.3 + random() * 0.08, h, 0.3, a, plaster[i % 4]!, i % 3 ? slate : '#7d8794')
  }
  for (let i = 0; i < 12; i++) {
    const [x, z] = polar(1.3 + random() * 0.9, Math.PI + (random() - 0.5) * 1.6)
    bush(s, x, z, 0.13 + random() * 0.08, i, undefined, height(x, z) - 0.03)
  }
  // Opactwo: krypty, klasztor, kościół z iglicą i złotym archaniołem
  flood(s, 0.2, q => {
    q.box(0, 1.7, -0.1, 2.3, 1.15, 1.7, stone, {taper: 0.96, top: trim})
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(0, -0.1, 2.26, 1.66, k, 1.7)
      const l = k % 2 ? 1.6 : 2.2
      buttresses(q, w, spread(k % 2 ? 6 : 8, l), 1.12, 0.16, stone, {wide: 0.09})
      for (const a of spread(k % 2 ? 5 : 7, l * 0.86)) {
        arch(q, w, a, 0.62, 0.11, 0.36, '#4d5a6c', {glow: 1, frame: trim, n: 4, kind: 'ostry'})
        arch(q, w, a, 0.2, 0.09, 0.24, '#4d5a6c', {glow: 1, n: 4})
      }
    }
    q.box(-0.72, 2.85, -0.3, 0.7, 0.62, 1.1, stone)
    q.box(0.86, 2.85, -0.35, 0.5, 0.46, 0.9, trim)
    shell(q, 0.08, 2.85, -0.1, 0.62, 0.95, 1.7, trim)
    for (const k of [1, 3] as const) {
      const w = wallOf(0.08, -0.1, 0.62, 1.7, k, 2.85)
      buttresses(q, w, spread(6, 1.6), 0.95, 0.12, stone, {wide: 0.07, pin: 0.3})
      for (const a of spread(5, 1.34)) arch(q, w, a, 0.4, 0.13, 0.42, '#4d5a6c', {glow: 1, kind: 'ostry', n: 4})
    }
    const f = wallOf(0.08, -0.1, 0.62, 1.7, 0, 2.85)
    arch(q, f, 0, 0, 0.22, 0.42, '#5a3a26', {frame: stone, kind: 'ostry'})
    arch(q, f, 0, 0.52, 0.18, 0.34, '#4d5a6c', {frame: stone, glow: 1})
    q.box(0.08, 3.6, -0.32, 0.5, 0.92, 0.5, trim)
    for (const k of [0, 1, 2, 3] as const)
      for (const d of [-0.11, 0.11]) arch(q, wallOf(0.08, -0.32, 0.5, 0.5, k, 3.9), d, 0.1, 0.12, 0.42, '#4a4338', {frame: stone, n: 4})
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      pinnacle(q, 0.08 + a * 0.24, 4.5, -0.32 + b * 0.24, 0.09, 0.42, trim)
  })
  gableRoof(s, 0.08, 3.8, 0.3, 0.64, 0.42, 0.9, slate, {along: 'z', wall: trim, eave: 0.03, verge: 0.02})
  gableRoof(s, 0.08, 3.8, -0.76, 0.64, 0.42, 0.4, slate, {along: 'z', wall: trim, eave: 0.03, verge: 0.02})
  hipRoof(s, -0.72, 3.47, -0.3, 0.7, 0.4, 1.1, slate, -0.5, 0.03)
  hipRoof(s, 0.86, 3.31, -0.35, 0.5, 0.32, 0.9, slate, -0.4, 0.03)
  s.lathe(
    0.08,
    4.5,
    -0.32,
    [
      [0.33, 0],
      [0.24, 0.16],
      [0.17, 0.5],
      [0.05, 1.7],
      [0, 2.1]
    ],
    [slate, shade(slate, 1.1), slate, shade(slate, 1.12)],
    8,
    Math.PI / 8
  )
  s.as({gloss: 0.9, neon: 0.35, season: 'czysty'}, q => {
    statue(q, 0.08, 6.56, -0.32, 0.24, '#f0bf4a')
    q.tri([0.08, 6.7, -0.33], [0.2, 6.84, -0.34], [0.12, 6.66, -0.33], '#f0bf4a').tri(
      [0.08, 6.7, -0.33],
      [0.04, 6.66, -0.33],
      [-0.04, 6.84, -0.34],
      '#f0bf4a'
    )
  })
  // Grobla na suchy ląd, z omnibusem bez rozkładu
  s.box(0, 0, 3.42, 0.62, 0.05, 1.14, '#b8a988', {top: '#cfc2a4'})
  for (const m of [-1, 1]) for (let i = 0; i < 4; i++) s.box(m * 0.29, 0.05, 2.98 + i * 0.3, 0.035, 0.1, 0.035, '#8a7e6e')
  lamp(s, 0.42, 3.1, 0.5, 0.8)
  for (const [i, [x, z]] of (
    [
      [-0.1, 3.3],
      [0.12, 3.62],
      [-1.9, 3.5],
      [2.2, 3.3]
    ] as const
  ).entries())
    tourist(s, x, z, 44 + i, z < 3.4 && Math.abs(x) < 1 ? 0.05 : 0.012)
  // Łódka czeka na przypływ
  s.add(boat(), -2.9, 0.02, 3.1, 0.7)
  s.add(boat(), 3.1, 0.02, 2.6, -0.5)
  for (const a of [0.5, -0.5, 1.6, -1.6, 2.7, -2.7]) shine(s, ...polar(2.95, a), 1.1, '#ffca82', 0.55)
  return s
})

function boat(): Shape {
  const s = new Shape()
  s.prism(
    [
      [-0.34, 0],
      [-0.2, 0.11],
      [0.24, 0.11],
      [0.3, 0],
      [0.24, -0.11],
      [-0.2, -0.11]
    ],
    0,
    0.1,
    '#3f6f9a',
    {top: '#c9a878'}
  )
  s.box(0.02, 0.1, 0, 0.014, 0.5, 0.014, '#6f4a2c')
  s.tri([0.03, 0.16, 0], [0.26, 0.18, 0.02], [0.03, 0.56, 0], '#f2eee4').tri(
    [0.26, 0.18, 0.02],
    [0.03, 0.16, 0],
    [0.03, 0.56, 0],
    '#e2dccd'
  )
  return s
}

// --- Kulkomium ---

export const kulkomium = variants(1, () => {
  const s = new Shape()
  plaza(s, 6, (x, z) =>
    Math.hypot(x, z) < 1.3
      ? '#dcd6c8'
      : (Math.floor(Math.atan2(x, z) * 3.82 + 20) + Math.floor(Math.hypot(x, z))) % 2
        ? '#cfc8b8'
        : '#c3bba9'
  )
  const [low, tall, r, wide] = [0.66, 5.02, 0.56, 2.37]
  const ring = (y: number, shift: number): Vec[] =>
    [0, 1, 2].map(i => {
      const [x, z] = polar(wide, ((i * 2 + shift) / 3) * Math.PI)
      return [x, y, z]
    })
  const [B, T, C]: [Vec, Vec, Vec] = [
    [0, low, 0],
    [0, low + tall, 0],
    [0, low + tall / 2, 0]
  ]
  const [near, far] = [ring(low + tall / 3, 0), ring(low + (tall * 2) / 3, 1)]
  const pipe = (a: Vec, b: Vec, thick = 0.1): void => {
    s.as({gloss: 0.8, neon: 0.06}, q => q.tube([a, b], thick, '#c3ccd4', {sides: 8, caps: false}))
  }
  for (const p of near) {
    pipe(B, p)
    pipe(C, p)
    for (const q of far) if (Math.hypot(p[0] - q[0], p[2] - q[2]) < wide * 1.2) pipe(p, q)
  }
  for (const p of far) {
    pipe(T, p)
    pipe(C, p)
  }
  pipe(B, T, 0.12)
  for (const p of [B, T, C, ...near, ...far]) {
    const rings: [number, number][] = Array.from({length: 8}, (_, i) => {
      const t = -Math.PI / 2 + (i / 7) * Math.PI
      return [i % 7 ? Math.cos(t) * r : 0, Math.sin(t) * r]
    })
    s.as({gloss: 0.95, neon: 0.09}, q =>
      q.lathe(...p, rings, ['#8f9aa6', '#aab4be', '#c8d0d7', '#dbe1e6', '#cfd7dd', '#e4e9ec', '#f0f3f5'], 14, 0.1)
    )
    // Okrągłe okienka w pasie i światełka, które nocą obiegają kulę
    s.as({season: 'czysty', gloss: 0.9}, q =>
      around(7, a => {
        const w = wall(p[0] + Math.sin(a) * r * 0.985, p[2] + Math.cos(a) * r * 0.985, a, p[1])
        q.quad(on(w, -0.075, -0.07, 0), on(w, 0.075, -0.07, 0), on(w, 0.075, 0.07, 0), on(w, -0.075, 0.07, 0), '#3d5468', 1)
      })
    )
    s.as({neon: 1, season: 'czysty'}, q =>
      around(9, a => {
        const [x, z] = polar(r * 0.86, a)
        q.box(p[0] + x, p[1] + r * 0.52, p[2] + z, 0.032, 0.032, 0.032, '#e8f4ff')
        q.box(p[0] + x, p[1] - r * 0.56, p[2] + z, 0.032, 0.032, 0.032, '#e8f4ff')
      })
    )
  }
  // Podpory: dwunogi pod trzema dolnymi kulami, reszta pola zostaje wolna dla torów
  for (const [p, feet] of [
    [
      near[0]!,
      [
        [-0.5, 2.62],
        [0.5, 2.62]
      ]
    ],
    [
      near[1]!,
      [
        [2.45, -1.75],
        [2.45, -1.2]
      ]
    ],
    [
      near[2]!,
      [
        [-2.45, -1.75],
        [-2.45, -1.2]
      ]
    ]
  ] as const) {
    for (const [x, z] of feet) {
      s.as({gloss: 0.7}, q =>
        q.tube(
          [
            [x, 0.1, z],
            [p[0] * 0.98, p[1] - r * 0.7, p[2] * 0.98]
          ],
          0.06,
          '#aab4be',
          {sides: 6, caps: false}
        )
      )
      s.box(x, 0, z, 0.26, 0.12, 0.26, '#a9a294', {taper: 0.8})
    }
  }
  // Pawilon wejściowy pod dolną kulą
  s.cylinder(0, 0, 0, 0.94, 0.08, '#b9b2a4', {sides: 16})
  s.as({glow: 1, gloss: 0.9, season: 'czysty'}, q => q.cylinder(0, 0.08, 0, 0.72, 0.28, '#7fa3b5', {sides: 16}))
  s.cylinder(0, 0.36, 0, 0.92, 0.06, '#e8ecee', {sides: 16, top: '#c3ccd4'})
  around(16, a => s.box(polar(0.74, a)[0], 0.08, polar(0.74, a)[1], 0.03, 0.28, 0.03, '#dfe5e8'), 0.5)
  for (const [x, z] of [
    [-0.8, 2.7],
    [0.82, 2.7]
  ] as const) {
    flowers(s, x, z, 0.3, 0.36, 5, ['#f0bf2a', '#d8453a', '#26262e'])
    lamp(s, x, 2.3, 0.55)
  }
  for (const m of [-1, 1]) {
    s.box(m * 2.72, 0, -1.5, 0.3, 0.32, 0.36, '#f0bf2a', {top: '#26262e'})
    shine(s, m * 2.2, 0, 1.3, '#cfe4ff', 0.5)
  }
  shine(s, 0, 0, 2.6, '#dcecff', 0.9)
  return s
})

// --- Wiatraki z Kinderdajka ---

function mill(s: Shape, x: number, z: number, h: number, turn: number, brick: boolean): void {
  const q = new Shape().look({neon: 0.14})
  const body = brick ? '#a5644a' : '#7d6a4c'
  const k = h / 1.9
  q.cylinder(0, 0, 0, 0.5 * k, 0.05, '#8f8a84', {sides: 8, turn: Math.PI / 8})
  q.lathe(
    0,
    0.04,
    0,
    [
      [0.47 * k, 0],
      [0.43 * k, 0.4 * k],
      [0.45 * k, 0.42 * k],
      [0.29 * k, 1.42 * k]
    ],
    brick ? [body, shade(body, 0.8), shade(body, 1.05)] : ['#a5644a', '#5d4c34', body],
    8,
    Math.PI / 8
  )
  for (const [a, y] of [
    [0, 0.62],
    [0, 1.02],
    [2, 0.7],
    [1, 0.8],
    [3, 0.95]
  ] as const) {
    const r = (0.46 - (y - 0.4) * 0.16) * k * Math.cos(Math.PI / 8)
    const w = wall(Math.sin((a * Math.PI) / 2) * r, Math.cos((a * Math.PI) / 2) * r, (a * Math.PI) / 2)
    q.as({season: 'czysty', gloss: 0.6, neon: 0}, g =>
      plate(plate(g, w, 0, y * k - 0.015, 0.15 * k, 0.17 * k, '#f2eee4', 0.02), w, 0, y * k, 0.12 * k, 0.14 * k, '#4a6a80', 0.026, 1)
    )
  }
  const door = wall(0, 0.43 * k * Math.cos(Math.PI / 8) + 0.015, 0)
  plate(plate(q, door, 0, 0.04, 0.22 * k, 0.36 * k, '#f2eee4', 0.01), door, 0, 0.04, 0.17 * k, 0.33 * k, '#2f7a4f', 0.016)
  // Czapa ze strzechy i dyszel do obracania za wiatrem
  q.lathe(
    0,
    1.46 * k,
    0,
    [
      [0.29 * k, -0.02],
      [0.35 * k, 0],
      [0.33 * k, 0.12 * k],
      [0.2 * k, 0.3 * k],
      [0, 0.38 * k]
    ],
    ['#4a3a28', '#f2eee4', '#6b573a', '#7d6a4c'],
    8,
    Math.PI / 8
  )
  for (const m of [-1, 1]) beam(q, [m * 0.22 * k, 1.56 * k, -0.2 * k], [m * 0.1 * k, 0.12, -0.78 * k], 0.03, 0.03, '#f2eee4')
  beam(q, [0, 1.6 * k, -0.3 * k], [0, 0.1, -0.8 * k], 0.045, 0.045, '#f2eee4')
  q.barrel(0, 1.62 * k, 0.36 * k, 0.05 * k, 0.22 * k, '#4a3a28', {along: 'z', sides: 6})
  s.add(q, x, 0, z, turn)
  const sails = new Shape().look({neon: 0.14})
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    const [c, n] = [Math.cos(a), Math.sin(a)]
    const at = (u: number, v: number, w = 0): Vec => [c * u - n * v, n * u + c * v, w]
    const L = 1.32 * k
    beam(sails, at(0, 0), at(L, 0), 0.032, 0.032, '#6f4a2c')
    for (let j = 0; j <= 7; j++)
      stick(sails, at(0.22 * k + ((L - 0.22 * k) * j) / 7, 0), at(0.22 * k + ((L - 0.22 * k) * j) / 7, 0.2 * k), 0.007, '#8a6242')
    stick(sails, at(0.22 * k, 0.2 * k), at(L, 0.2 * k), 0.008, '#8a6242')
    const cloth = i % 2 ? '#c9574b' : '#f2ead8'
    const [p0, p1, p2, p3] = [
      at(0.3 * k, 0.02, 0.008),
      at(L * 0.96, 0.02, 0.008),
      at(L * 0.96, 0.17 * k, 0.012),
      at(0.3 * k, 0.17 * k, 0.012)
    ]
    sails.as({season: 'czysty'}, g => g.quad(p0, p1, p2, p3, cloth).quad(p1, p0, p3, p2, shade(cloth, 0.86)))
  }
  sails.barrel(0, 0, 0.02, 0.06 * k, 0.09, '#d8453a', {along: 'z', sides: 6})
  const out = 0.5 * k
  spin(s, {
    shape: sails,
    x: x + Math.sin(turn) * out,
    y: 1.62 * k,
    z: z + Math.cos(turn) * out,
    axis: 'z',
    spins: 55 + Math.round(h * 10),
    turn
  })
}

export const kinderdajk = variants(1, (_v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 5.98, 5.98, '#86b84c')
  // Kanał z trzcinami między groblami
  pond(s, 0, -0.15, 5.98, 0.86, '#4f93ad', 0.016)
  for (const z of [-0.63, 0.33]) s.box(0, 0, z, 5.98, 0.06, 0.1, '#7d6a4c', {top: '#8fae5a'})
  for (let i = 0; i < 34; i++) {
    const [x, z] = [(random() - 0.5) * 5.8, random() < 0.5 ? -0.52 : 0.23]
    if (Math.abs(x - 1) < 0.5) continue
    s.as({season: 'trawa', sway: 0.5}, q =>
      q.box(x, 0.01, z, 0.03, 0.16 + random() * 0.14, 0.03, i % 3 ? '#8a9c4a' : '#a88a4a', {taper: 0.3})
    )
  }
  mill(s, -1.66, -1.85, 2.15, 0.22, false)
  mill(s, 0.2, -2.1, 1.95, 0.1, true)
  mill(s, 1.92, -1.7, 1.75, -0.2, false)
  // Zwodzony mostek
  const bx = 1
  s.box(bx, 0.1, -0.15, 0.42, 0.045, 1.1, '#c9a878', {bottom: true})
  for (const m of [-1, 1]) {
    s.box(bx + m * 0.22, 0, 0.42, 0.05, 0.86, 0.05, '#f2eee4')
    beam(s, [bx + m * 0.22, 0.86, 0.72], [bx + m * 0.22, 0.94, -0.42], 0.045, 0.045, '#f2eee4', {caps: true})
    stick(s, [bx + m * 0.22, 0.93, -0.38], [bx + m * 0.22, 0.14, -0.6], 0.008, '#3b3f49')
    stick(s, [bx + m * 0.22, 0.32, 0.4], [bx + m * 0.22, 0.32, -0.66], 0.012, '#f2eee4')
  }
  s.box(bx, 0.86, 0.42, 0.52, 0.05, 0.05, '#f2eee4', {bottom: true}).box(bx, 0.76, 0.74, 0.5, 0.1, 0.07, '#d8453a', {bottom: true})
  // Droga na grobli i tulipany w pasach
  patch(s, 0, 0.95, 5.98, 0.9, '#cfc2a4', 1)
  for (const [i, c] of ['#d8453a', '#f0bf2a', '#e98fa8', '#f2eee4', '#8a4a9a'].entries())
    for (const m of [-1, 1]) flowers(s, m * 1.52, 1.64 + i * 0.27, 2.7, 0.17, i + 3, [c])
  s.add(boat(), -1.6, 0.0, -0.15, 0.1)
  for (const [x, z, seed] of [
    [-2.7, -0.95, 3],
    [2.75, -2.75, 5],
    [-2.7, -2.75, 8],
    [-0.75, -2.8, 6]
  ] as const)
    tree(s, x, z, 0.8, seed, 'topola')
  for (const x of [-2.4, 0, 2.4]) lamp(s, x, 0.42, 0.55, 0.9)
  for (const [x, z] of [
    [-1.66, -1.1],
    [0.2, -1.35],
    [1.85, -1]
  ] as const)
    spot(s, x, z, 1, '#ffca82', 0.6)
  bench(s, -1.1, 0.45, 0)
  for (const [i, [x, z]] of (
    [
      [1.75, 0.44],
      [0.02, 1.6],
      [0.02, 2.5]
    ] as const
  ).entries())
    tourist(s, x, z, 61 + i)
  return s
})
