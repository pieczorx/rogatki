import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bush,
  gableRoof,
  hipRoof,
  lawn,
  letters,
  neon,
  nth,
  on,
  patch,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  tree,
  type Wall,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../../tools.ts'
import {
  arch,
  around,
  buttresses,
  column,
  crux,
  dial,
  dome,
  flood,
  lamp,
  pierced,
  pinnacle,
  plaza,
  polar,
  pond,
  relief,
  ringSide,
  rose,
  rough,
  spot,
  stairs,
  statue,
  tourist
} from './czesci.ts'

// Włochy, Grecja, Hiszpania i Portugalia

/** Cyprys: ciemna świeca przy drodze */
const cypress = (s: Shape, x: number, z: number, h: number, seed = 1, y = 0): Shape =>
  s.as({season: 'igly', sway: 0.12}, q =>
    q.lathe(
      x,
      y,
      z,
      [
        [0.05, 0],
        [0.12, h * 0.18],
        [0.1, h * 0.6],
        [0, h]
      ],
      ['#2f5638', '#386543', '#427149'],
      6,
      seed
    )
  )
/** Pinia: parasol na wysokim pniu */
const pine = (s: Shape, x: number, z: number, h: number, seed = 1, y = 0): Shape => {
  s.tube(
    [
      [x, y, z],
      [x + 0.03, y + h * 0.5, z],
      [x, y + h * 0.84, z]
    ],
    0.04,
    '#7a5638',
    {sides: 5, r2: 0.025}
  )
  return s.as({season: 'igly', sway: 0.15}, q =>
    q.ico(x, y + h * 0.9, z, h * 0.34, ['#3f6f42', '#4a7c49', '#386543'], {squash: 0.42, jag: 0.12, seed})
  )
}

// --- Kolosalneum ---

/** Odcinek muru między dwoma kątami elipsy */
function span(A: number, B: number, a: number, b: number, y = 0): {w: Wall; l: number} {
  const [p, q] = [
    [Math.sin(a) * A, Math.cos(a) * B],
    [Math.sin(b) * A, Math.cos(b) * B]
  ] as const
  const turn = Math.atan2(-(q[1] - p[1]), q[0] - p[0])
  return {w: wall((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, turn, y), l: Math.hypot(q[0] - p[0], q[1] - p[1])}
}

export const kolosalneum = variants(1, (_v, random) => {
  const s = new Shape()
  const [stone, trim, brick] = ['#d8c096', '#e8d6b0', '#bd8a62']
  const [A, B, gate] = [4.34, 4.1, 0.56]
  plaza(s, 9, (x, z) =>
    Math.hypot(x / 2.35, z / 2.2) < 1 ? '#e0c898' : Math.abs(x) < 0.5 ? '#c4b79c' : Math.hypot(x, z) > 4.6 ? null : '#cfc2a6'
  )
  // Kąty od bramy do bramy, osobno prawa i lewa strona
  const cut = (k: number): number => Math.asin(gate / (k * A))
  const steps = Array.from({length: 17}, (_, i) => ((18 + i * 9) * Math.PI) / 180)
  const row = (k: number): number[] => [cut(k), ...steps, Math.PI - cut(k)]
  const outer = [Math.asin(0.78 / A), ...steps, Math.PI - Math.asin(0.78 / A)]
  for (const m of [1, -1]) {
    for (let i = 0; i < outer.length - 1; i++) {
      const [a, b] = m > 0 ? [outer[i]!, outer[i + 1]!] : [-outer[i + 1]!, -outer[i]!]
      const {w, l} = span(A, B, a, b)
      // Od północy mur sięga czterech pięter, od południa zostały dwa i pół
      const deep = Math.cos((a + b) / 2)
      const tiers = deep < 0.12 ? 4 : deep < 0.28 ? 3 : 2
      const top = [0, 0.92, 1.8, 2.66, 3.42][tiers]! + (tiers < 4 ? random() * 0.16 : 0)
      const paint = nth([stone, shade(stone, 0.97), shade(stone, 1.03)], i)
      flood(s, 0.16, q => {
        q.quad(on(w, -l / 2, 0, 0), on(w, l / 2, 0, 0), on(w, l / 2, top, 0), on(w, -l / 2, top, 0), paint)
        q.quad(on(w, l / 2, 0.8, -0.16), on(w, -l / 2, 0.8, -0.16), on(w, -l / 2, top, -0.16), on(w, l / 2, top, -0.16), brick)
        q.quad(on(w, -l / 2, top, 0), on(w, l / 2, top, 0), on(w, l / 2, top, -0.16), on(w, -l / 2, top, -0.16), trim)
        for (const e of [-1, 1]) {
          const [x, y] = e > 0 ? [0, -0.16] : [-0.16, 0]
          q.quad(on(w, (e * l) / 2, 1.6, x), on(w, (e * l) / 2, 1.6, y), on(w, (e * l) / 2, top, y), on(w, (e * l) / 2, top, x), brick)
        }
        for (let t = 0; t < tiers; t++) {
          const y = t * 0.88
          if (t < 3) {
            arch(q, w, 0, y + 0.12, l * 0.58, 0.6, '#4a3324', {glow: 1, n: 5, frame: trim, edge: 0.03, gloss: 0})
            slab(q, w, -l / 2, y + 0.06, 0.1, 0.74, 0.05, trim, {bottom: false})
          } else {
            slab(q, w, -l / 2, y + 0.04, 0.08, 0.66, 0.03, trim, {bottom: false})
            if (i % 2) plate(q, w, 0, y + 0.24, 0.13, 0.17, '#4a3324', 0.01, 0.8)
          }
          slab(q, w, 0, y + 0.8, l + 0.04, 0.075, 0.075, trim)
        }
      })
    }
    // Widownia schodzi stopniami do areny
    const rings = [0.93, 0.87, 0.81, 0.75, 0.69, 0.63, 0.57, 0.52]
    const high = (r: number): number => 0.34 + ((r - 0.52) / 0.41) * 1.62
    flood(s, 0.14, q => {
      for (let k = 0; k < rings.length - 1; k++) {
        const [o, n] = [rings[k]!, rings[k + 1]!]
        const [ao, an] = [row(o), row(n)]
        for (let i = 0; i < ao.length - 1; i++) {
          const at = (r: number, a: number, y: number): Vec => [m * Math.sin(a) * A * r, y, Math.cos(a) * B * r]
          const y = high(n) + 0.1
          const c = nth(['#cbb48a', '#bfa67c', '#d6c196', '#b89a70'], i * 3 + k * 5)
          const [p, u, v, t] = [at(o, ao[i]!, y), at(o, ao[i + 1]!, y), at(n, an[i + 1]!, y), at(n, an[i]!, y)]
          const low = k === rings.length - 2 ? 0 : high(rings[k + 2]!) + 0.1
          const [e, f] = [at(n, an[i + 1]!, low), at(n, an[i]!, low)]
          if (m < 0) q.quad(p, t, v, u, c).quad(t, f, e, v, shade(c, 0.84))
          else q.quad(u, v, t, p, c).quad(v, e, f, t, shade(c, 0.84))
        }
        // Ściana wykopu przy torze
        for (const e of [1, -1]) {
          const y = high(n) + 0.1
          const [z0, z1] = [Math.cos(cut(n)) * B * n * e, Math.cos(cut(o)) * B * o * e]
          const g = m * gate
          if (m * e > 0) q.quad([g, 0, z0], [g, 0, z1], [g, y, z1], [g, y, z0], brick)
          else q.quad([g, 0, z1], [g, 0, z0], [g, y, z0], [g, y, z1], brick)
        }
      }
    })
    // Podziemia odsłonięte po bokach areny
    for (let i = 0; i < 4; i++) {
      const x = m * (0.82 + i * 0.34)
      const z = Math.sqrt(1 - (x / 2.25) ** 2) * 2
      s.box(x, 0, 0, 0.09, 0.16 + (i % 2) * 0.05, z * 1.7, brick, {top: '#d2a47c'})
      if (i < 3) for (let j = -3; j <= 3; j++) if ((i + j) % 2) s.box(x + m * 0.17, 0, j * 0.3, 0.26, 0.13, 0.07, brick, {top: '#d2a47c'})
    }
  }
  // Dwie bramy na przestrzał, z tunelem pod widownią
  for (const k of [0, 2] as const) {
    const w = wallOf(0, 0, 9, B * 2, k)
    const back = k === 2
    const top = back ? 3.42 : 1.92
    flood(s, 0.18, q => {
      pierced(q, w, -0.8, 0.8, 0, top, 0.95, [{a: 0, wide: 1.06, h: 1.42}], trim, {inner: stone, n: 8})
      slab(q, w, 0, 1.5, 1.7, 0.08, 0.08, stone)
      for (const m of [-1, 1]) slab(q, w, m * 0.68, 0, 0.16, 1.5, 0.07, trim, {bottom: false})
      if (back) {
        arch(q, w, 0, 1.88, 0.5, 0.62, '#4a3324', {glow: 1, frame: trim, gloss: 0})
        slab(q, w, 0, 2.6, 1.7, 0.08, 0.08, stone)
      }
    })
  }
  // Lew na emeryturze drzemie przy arenie
  const [lx, lz] = [1.45, 1.55]
  s.as({season: 'czysty'}, q => {
    q.box(lx, 0.012, lz, 0.46, 0.16, 0.2, '#d9a24a', {taper: 0.85})
    q.ico(lx + 0.27, 0.17, lz + 0.02, 0.13, ['#9a5f2a', '#a86b30'], {jag: 0.1})
    q.box(lx + 0.35, 0.08, lz + 0.04, 0.12, 0.13, 0.14, '#e0ae58')
    q.tube(
      [
        [lx - 0.22, 0.05, lz],
        [lx - 0.4, 0.03, lz + 0.1],
        [lx - 0.46, 0.05, lz + 0.24]
      ],
      0.018,
      '#d9a24a',
      {sides: 4}
    )
  })
  for (const a of [0.55, -0.55, 1.35, -1.35, 2.3, -2.3]) spot(s, ...polar(4.42, a, 4.22), 1.5, '#ffb86a', 0.9)
  shine(s, 0, 0, 2.4, '#ffb86a', 0.7)
  for (const [x, z, h] of [
    [4.1, 4.1, 1.5],
    [-4.15, 4.0, 1.3],
    [4.15, -4.1, 1.4],
    [-4.1, -4.15, 1.6]
  ] as const)
    pine(s, x, z, h, Math.round(h * 10))
  for (let i = 0; i < 7; i++) tourist(s, 1.0 + i * 0.27, 4.36 - i * 0.05, 120 + i)
  return s
})

// --- Krzywa Wieża w Pizzy ---

export const piza = variants(1, () => {
  const s = new Shape()
  lawn(s, 0, 0, 2.98, 2.98, '#83b549')
  // Rabata jak placek: rumiany brzeg, ser i czerwone krążki kwiatów
  const n = 20
  s.cylinder(0, 0, 0, 1.34, 0.07, '#c98f4a', {sides: n, r2: 1.28, top: '#d9a55c'})
  s.cylinder(0, 0.02, 0, 1.17, 0.055, '#e9cf83', {sides: n})
  around(9, (a, i) => {
    const [x, z] = polar(1.0 - (i % 2) * 0.09, a)
    s.as({season: 'kwiat'}, q => q.cylinder(x, 0.07, z, 0.1, 0.035, '#5f9636', {sides: 7, top: '#c8372e'}))
    const [u, v] = polar(1.04, a + 0.34)
    s.as({season: 'lisc'}, q => q.ico(u, 0.09, v, 0.04, '#4f8a3a'))
  })
  patch(s, 0, 1.36, 0.4, 0.28, '#d8cdb4', 13)
  const [marble, trim, shadow] = ['#ece5d6', '#f7f2e6', '#b8ab94']
  const t = new Shape()
  const r = 0.62
  flood(t, 0.24, q => {
    q.lathe(
      0,
      0,
      0,
      [
        [r + 0.06, 0],
        [r + 0.06, 0.06],
        [r, 0.08],
        [r, 0.76],
        [r + 0.05, 0.79],
        [r + 0.05, 0.84]
      ],
      [trim, trim, marble, trim, trim],
      15
    )
    around(15, a => {
      const w = ringSide(0, 0, r * Math.cos(Math.PI / 15), a, 0)
      arch(q, w, 0, 0.1, 0.17, 0.6, '#cfc3ad', {n: 4, gloss: 0, frame: trim, edge: 0.02, out: 0.008})
      const [x, z] = polar(r + 0.015, a + Math.PI / 15)
      q.box(x, 0.08, z, 0.045, 0.68, 0.045, trim)
    })
    // Sześć pięter galerii: rdzeń w cieniu, a przed nim kolumny
    for (let f = 0; f < 6; f++) {
      const y = 0.84 + f * 0.44
      q.lathe(
        0,
        y,
        0,
        [
          [r - 0.11, 0],
          [r - 0.11, 0.38]
        ],
        shadow,
        15
      )
      q.lathe(
        0,
        y + 0.31,
        0,
        [
          [r - 0.03, 0],
          [r + 0.02, 0.07],
          [r + 0.05, 0.09],
          [r + 0.05, 0.13],
          [r - 0.12, 0.13]
        ],
        [marble, trim, trim, '#d8cdb8'],
        15
      )
      around(15, a => {
        const [x, z] = polar(r - 0.015, a)
        q.lathe(
          x,
          y,
          z,
          [
            [0.024, 0],
            [0.02, 0.28],
            [0.034, 0.32]
          ],
          trim,
          5
        )
      })
    }
    // Dzwonnica
    q.lathe(
      0,
      3.48,
      0,
      [
        [r - 0.14, 0],
        [r - 0.14, 0.62],
        [r - 0.08, 0.66],
        [r - 0.08, 0.74],
        [r - 0.2, 0.74]
      ],
      [marble, trim, trim, '#d8cdb8'],
      12
    )
    around(6, a =>
      arch(q, ringSide(0, 0, (r - 0.14) * 0.985, a, 3.48), 0, 0.08, 0.2, 0.44, '#4a4338', {frame: trim, gloss: 0, glow: 0.7, n: 5})
    )
  })
  t.lathe(
    0,
    4.22,
    0,
    [
      [0.43, 0],
      [0, 0.03]
    ],
    '#c9bda6',
    12
  )
  // Pochylona akurat tyle, żeby urzędnik nadzoru zaczął się pocić
  const wieza = new Shape().add(turned(t, 0, 0, -0.095))
  wieza.add(
    new Shape()
      .box(0, 0, 0, 0.02, 0.4, 0.02, '#c9d0d6')
      .quad([0.01, 0.24, 0], [0.24, 0.22, 0.02], [0.24, 0.36, 0.02], [0.01, 0.38, 0], '#c8372e')
      .quad([0.24, 0.22, 0.02], [0.01, 0.24, 0], [0.01, 0.38, 0], [0.24, 0.36, 0.02], '#c8372e'),
    0.42,
    4.16,
    0
  )
  // Gdy ktoś się o nią oprze, przechyli się jeszcze trochę
  spin(s, {shape: wieza, x: -0.1, y: 0.04, z: 0, axis: 'y', spins: 0, chwieje: true})
  // Turysta podpiera wieżę do zdjęcia
  tourist(s, 1.28, 0.95, 131)
  for (const m of [-1, 1]) stick(s, [1.24, 0.2, 0.95 + m * 0.05], [1.1, 0.33, 0.95 + m * 0.05], 0.02, '#f0c39a')
  tourist(s, -0.2, 1.4, 133)
  tourist(s, 0.45, 1.38, 137)
  for (const [x, z] of [
    [-1.28, -1.28],
    [1.28, -1.28],
    [-1.3, 1.26]
  ] as const)
    cypress(s, x, z, 1.05 + z * 0.1, z > 0 ? 3 : 5)
  lamp(s, 1.32, 1.36, 0.55)
  bench(s, -0.86, 1.38, Math.PI)
  for (const a of [0.5, 2.1, 3.7, 5.4]) spot(s, ...polar(1.2, a), 1.1, '#ffe0a8', 0.9)
  return s
})

// --- Bazylia Świętego Piotra ---

export const bazylia = variants(1, () => {
  const s = new Shape()
  const [stone, trim, lead, gold] = ['#e0d2b2', '#f0e6cc', '#8fa0a8', '#e0b04a']
  plaza(s, 9, (x, z) => {
    if (z < -0.4) return Math.abs(x) < 3 ? '#cfc4ab' : null
    const a = Math.atan2(x, z - 2.1)
    const r = Math.hypot(x / 3.2, (z - 2.1) / 1.9)
    return r < 0.16
      ? '#eee6d2'
      : r < 1 && Math.abs((((a / Math.PI) * 8 + 16.5) % 1) - 0.5) < 0.16
        ? '#eee6d2'
        : r < 1
          ? '#a9a196'
          : '#c4b9a2'
  })
  // Korpus: nawa, ramiona krzyża i apsyda
  flood(s, 0.14, q => {
    for (const [x, z, w, d, h, m] of [
      [0, -2.55, 2.5, 3.6, 1.92, 6],
      [0, -2.72, 4.1, 1.5, 1.92, 2]
    ] as const) {
      shell(q, x, 0, z, w, h, d, stone)
      for (const k of [1, 2, 3] as const) {
        const f = wallOf(x, z, w, d, k)
        const l = k % 2 ? d : w
        const c = k % 2 ? m : 4
        for (const a of spread(c, l)) {
          arch(q, f, a, 0.24, 0.2, 0.46, '#6a7f8f', {glow: 1, frame: trim, n: 4})
          arch(q, f, a, 0.98, 0.18, 0.36, '#6a7f8f', {glow: 1, frame: trim, kind: 'prosty'})
        }
        for (const a of spread(c + 1, l + l / c))
          slab(q, f, Math.max(-l / 2 + 0.06, Math.min(l / 2 - 0.06, a)), 0, 0.12, 1.5, 0.05, trim, {bottom: false})
        slab(q, f, 0, 1.5, l + 0.04, 0.12, 0.07, trim)
        slab(q, f, 0, h - 0.06, l + 0.02, 0.08, 0.05, trim)
      }
    }
    for (const a of [Math.PI]) {
      const [x, z] = polar(4.3, a)
      q.lathe(
        x,
        0,
        z + 0.62,
        [
          [0.72, 0],
          [0.72, 1.86]
        ],
        stone,
        12
      )
    }
  })
  s.lathe(
    0,
    1.86,
    -3.68,
    [
      [0.76, 0],
      [0.5, 0.26],
      [0, 0.4]
    ],
    [lead, shade(lead, 1.1)],
    12
  )
  gableRoof(s, 0, 1.92, -2.55, 1.5, 0.42, 3.6, lead, {along: 'z', wall: stone, verge: 0})
  gableRoof(s, 0, 1.92, -2.72, 4.1, 0.42, 1.1, lead, {wall: stone, verge: 0})
  s.quad([-2.05, 1.915, -1.97], [2.05, 1.915, -1.97], [2.05, 1.915, -3.47], [-2.05, 1.915, -3.47], shade(stone, 0.9))
  s.quad([-1.25, 1.917, -0.75], [1.25, 1.917, -0.75], [1.25, 1.917, -4.35], [-1.25, 1.917, -4.35], shade(stone, 0.9))
  // Wielka kopuła na bębnie z podwójnymi kolumnami
  const cz = -2.55
  flood(s, 0.24, q => {
    q.cylinder(0, 1.9, cz, 1.42, 0.55, stone, {sides: 16, top: trim})
    q.cylinder(0, 2.45, cz, 1.1, 1.12, stone, {sides: 16})
    around(
      16,
      a => {
        const f = ringSide(0, cz, 1.1 * Math.cos(Math.PI / 16), a, 2.5)
        arch(q, f, 0, 0.16, 0.2, 0.52, '#6a7f8f', {glow: 1, frame: trim, kind: 'prosty', edge: 0.035})
        for (const d of [-0.06, 0.06]) {
          const [x, z] = polar(1.23, a + Math.PI / 16 + d)
          q.lathe(
            x,
            2.45,
            cz + z,
            [
              [0.045, 0],
              [0.038, 0.9]
            ],
            trim,
            5
          )
        }
        const [x, z] = polar(1.2, a + Math.PI / 16)
        q.add(new Shape().box(0, 0, 0, 0.3, 0.14, 0.24, trim, {bottom: true}), x, 3.35, cz + z, a + Math.PI / 16)
      },
      0.5
    )
    q.cylinder(0, 3.49, cz, 1.2, 0.1, trim, {sides: 16})
    q.cylinder(0, 3.59, cz, 1.14, 0.22, stone, {sides: 16})
    const top = dome(q, 0, 3.81, cz, 1.14, 1.5, lead, {sides: 16, rib: trim, lantern: 1.05, stone: trim, ball: gold, tip: 0.2})
    crux(q, 0, top, cz, 0.36, gold)
  })
  around(8, a => {
    const f = ringSide(0, cz, 1.05, a + 0.1, 4.32)
    s.as({season: 'czysty'}, q => q.box(...on(f, 0, 0, 0.02), 0.1, 0.13, 0.08, trim, {glow: 0.7}))
  })
  for (const m of [-1, 1]) {
    flood(s, 0.2, q => {
      q.cylinder(m * 1.42, 1.9, -1.35, 0.42, 0.5, stone, {sides: 8, turn: Math.PI / 8})
      around(8, a => arch(q, ringSide(m * 1.42, -1.35, 0.39, a, 1.95), 0, 0.06, 0.15, 0.34, '#6a7f8f', {glow: 1, n: 4}))
      dome(q, m * 1.42, 2.4, -1.35, 0.44, 0.46, lead, {sides: 8, lantern: 0.34, stone: trim, ball: gold, steps: 3})
    })
  }
  // Fasada: osiem olbrzymich kolumn, loggia, attyka, dwa zegary i trzynaście posągów
  const [fz, fw, fd] = [-0.72, 4.5, 0.62]
  flood(s, 0.22, q => {
    shell(q, 0, 0.16, fz, fw, 1.86, fd, stone)
    q.quad(
      [-fw / 2, 2.02, fz + fd / 2],
      [fw / 2, 2.02, fz + fd / 2],
      [fw / 2, 2.02, fz - fd / 2],
      [-fw / 2, 2.02, fz - fd / 2],
      shade(stone, 0.9)
    )
    const f = wallOf(0, fz, fw, fd, 0, 0.16)
    for (const a of [-1.72, -1.28, -0.84, -0.4, 0.4, 0.84, 1.28, 1.72])
      column(q, a, 0.16, fz + fd / 2 + 0.06, 0.105, 1.22, trim, {sides: 8, cap: 0.1})
    for (const a of [-2.02, -1.5, -0.62, 0, 0.62, 1.5, 2.02]) {
      const main = Math.abs(a) < 0.1
      arch(q, f, a, 0.02, main ? 0.4 : 0.24, main ? 0.62 : 0.5, '#4a3a2c', {
        kind: Math.abs(a) > 2 ? 'okragly' : 'prosty',
        frame: trim,
        gloss: 0,
        glow: 0.7
      })
      arch(q, f, a, 0.78, main ? 0.26 : 0.18, 0.36, '#6a7f8f', {glow: 1, frame: trim, n: 4})
      slab(q, f, a, 0.7, 0.32, 0.04, 0.06, trim)
      plate(q, f, a, 1.52, 0.18, 0.2, '#6a7f8f', 0.012, 1)
    }
    plate(q, f, 0, 0.56, 0.36, 0.16, '#b5342a', 0.075)
    slab(q, f, 0, 1.22, fw + 0.08, 0.17, 0.15, trim)
    slab(q, f, 0, 1.8, fw + 0.06, 0.08, 0.08, trim)
    // Tympanon nad wejściem
    q.tri(on(f, -0.98, 1.39, 0.2), on(f, 0.98, 1.39, 0.2), on(f, 0, 1.72, 0.2), stone)
    for (const m of [-1, 1]) beam(q, on(f, m * 1.05, 1.4, 0.13), on(f, 0, 1.75, 0.13), 0.2, 0.05, trim)
    q.box(0, 0, fz + 0.1, fw + 0.16, 0.16, fd + 0.3, trim)
    for (const k of [1, 3] as const) {
      const side = wallOf(0, fz, fw, fd, k, 0.16)
      slab(q, side, 0, 1.22, fd, 0.17, 0.1, trim)
      slab(q, side, 0, 1.8, fd, 0.08, 0.08, trim)
    }
    for (const a of spread(13, fw - 0.5)) statue(q, a, 2.04, fz + fd / 2 - 0.08, Math.abs(a) < 0.1 ? 0.34 : 0.28, trim)
    for (const m of [-1, 1]) q.box(m * 2.02, 2.02, fz + 0.12, 0.42, 0.34, 0.3, trim, {taper: 0.9})
  })
  for (const m of [-1, 1]) dial(s, wall(m * 2.02, fz + 0.27, 0), 0, 2.2, 0.12, gold, undefined, 10)
  stairs(s, wall(0, fz + fd / 2 + 0.25, 0), 0, 3.0, 0.16, 4, 0.12, trim)
  // Kolumnada: dwa ramiona w cztery rzędy, tu w dwa, żeby nogi nie bolały od liczenia
  const wing = (m: number): void => {
    const [ex, ez] = [m * 0.72, 2.1]
    const at = (a: number, r: number): [number, number] => [ex + m * Math.sin(a) * r, ez + Math.cos(a) * r * 0.86]
    const [from, to, n] = [0.62, 2.62, 13]
    flood(s, 0.18, q => {
      for (let i = 0; i <= n; i++) {
        const a = from + ((to - from) * i) / n
        for (const r of [2.72, 3.1])
          q.lathe(
            ...((([x, z]) => [x, 0.04, z])(at(a, r)) as [number, number, number]),
            [
              [0.066, 0],
              [0.056, 0.62]
            ],
            trim,
            6
          )
        if (i === n) continue
        const b = from + ((to - from) * (i + 1)) / n
        const p = [at(a, 2.62), at(b, 2.62), at(b, 3.2), at(a, 3.2)] as [number, number][]
        q.prism(m > 0 ? p : [...p].reverse(), 0.66, 0.13, stone, {top: '#c9bda6', bottom: true})
        q.prism(m > 0 ? p : [...p].reverse(), 0, 0.04, trim)
        const [x, z] = at((a + b) / 2, 2.72)
        statue(q, x, 0.79, z, 0.2, trim)
      }
      // Korytarz od kolumnady do fasady
      const [x0, z0] = at(to, 2.9)
      beam(q, [x0 - m * 0.05, 0.36, z0 + 0.05], [m * 2.1, 0.36, fz + fd / 2], 0.34, 0.72, stone)
    })
  }
  wing(1)
  wing(-1)
  // Obelisk i dwie fontanny
  s.box(0, 0, 2.1, 0.5, 0.1, 0.5, trim)
    .box(0, 0.1, 2.1, 0.28, 0.26, 0.28, stone)
    .box(0, 0.36, 2.1, 0.2, 1.42, 0.2, '#c98f74', {taper: 0.62})
  s.lathe(
    0,
    1.78,
    2.1,
    [
      [0.088, 0],
      [0, 0.14]
    ],
    '#c98f74',
    4,
    Math.PI / 4
  )
  crux(s, 0, 1.9, 2.1, 0.2, gold)
  for (const m of [-1, 1]) {
    s.cylinder(m * 1.62, 0, 2.1, 0.34, 0.09, trim, {sides: 10})
    s.as({gloss: 0.95, neon: 0.2, season: 'czysty'}, q => {
      q.cylinder(m * 1.62, 0.02, 2.1, 0.29, 0.075, '#4fa3c4', {sides: 10})
      q.lathe(
        m * 1.62,
        0.09,
        2.1,
        [
          [0.04, 0],
          [0.03, 0.3],
          [0.13, 0.34],
          [0.05, 0.4],
          [0.02, 0.58],
          [0, 0.62]
        ],
        '#dff1f6',
        7
      )
    })
    shine(s, m * 1.62, 2.1, 0.8, '#a8dcff', 0.6)
    lamp(s, m * 0.8, 1.2)
    lamp(s, m * 0.8, 3.2)
    for (const [x, z, h] of [
      [4.05, -1.3, 1.3],
      [3.3, -2.2, 1.0],
      [4.0, -3.3, 1.4],
      [3.2, -3.9, 1.1]
    ] as const)
      (z < -3 ? pine : cypress)(s, m * x, z, h, Math.round(h * 9))
    for (const x of [0.7, 1.7]) spot(s, m * x, 0.35, 1.2, '#ffd9a0', 0.9)
  }
  for (const [i, [x, z]] of (
    [
      [0.5, 1.6],
      [0.75, 1.75],
      [-0.5, 2.9],
      [-1.0, 0.9],
      [0.2, 3.9],
      [-0.2, 4.1],
      [1.2, 3.1]
    ] as const
  ).entries())
    tourist(s, x, z, 141 + i)
  return s
})

// --- Duomek we Florencji ---

/** Marmurowa okładzina: białe pole, zielone ramy, różowy środek */
function inlay(s: Shape, w: Wall, l: number, y: number, h: number, n: number): void {
  for (const a of spread(n, l)) {
    plate(s, w, a, y + 0.03, (l / n) * 0.82, h - 0.06, '#4f7564', 0.004)
    plate(s, w, a, y + 0.055, (l / n) * 0.82 - 0.05, h - 0.11, '#f0e9dc', 0.008)
    plate(s, w, a, y + 0.09, (l / n) * 0.82 - 0.12, h - 0.18, '#d9a092', 0.012)
  }
}

export const duomek = variants(1, () => {
  const s = new Shape()
  const [white, green, tile] = ['#efe7d8', '#4f7564', '#c0603c']
  plaza(s, 8, (x, z) => ((Math.floor(x) + Math.floor(z)) % 2 ? '#c4bbab' : '#b8ae9d'))
  const [nw, nz, nl] = [1.9, 0.85, 2.6]
  flood(s, 0.16, q => {
    // Nawa: niższe boki i wyższy środek
    shell(q, 0, 0, nz, nw, 1.02, nl, white)
    shell(q, 0, 1.02, nz, 0.98, 0.86, nl, white)
    for (const m of [-1, 1]) {
      const [a, b] = [m * 0.49, m * (nw / 2 + 0.05)]
      const [f, n] = [nz + nl / 2, nz - nl / 2]
      if (m > 0) q.quad([b, 1.0, f], [b, 1.0, n], [a, 1.26, n], [a, 1.26, f], tile)
      else q.quad([b, 1.0, n], [b, 1.0, f], [a, 1.26, f], [a, 1.26, n], tile)
      const side = wallOf(0, nz, nw, nl, m > 0 ? 1 : 3)
      const high = wallOf(0, nz, 0.98, nl, m > 0 ? 1 : 3)
      inlay(q, side, nl, 0.08, 0.34, 9)
      inlay(q, side, nl, 0.44, 0.4, 9)
      for (const y of [0.05, 0.42, 0.86, 0.96]) slab(q, side, 0, y, nl, 0.035, 0.03, y > 0.8 ? white : green)
      for (const a2 of spread(4, nl)) {
        arch(q, side, a2, 0.3, 0.15, 0.5, '#5a6f82', {kind: 'ostry', glow: 1, frame: white, n: 4, edge: 0.04, out: 0.022})
        rose(q, high, a2, 1.56, 0.14, white, ['#5a6f82', '#8a4a5a'], 8)
      }
      slab(q, high, 0, 1.82, nl, 0.06, 0.04, white)
    }
    // Trzy apsydy pod kopułą
    for (const [a, r] of [
      [Math.PI / 2, 0.86],
      [-Math.PI / 2, 0.86],
      [Math.PI, 0.86]
    ] as const) {
      const [cx, cz] = [Math.sin(a) * 1.42, -1.75 + Math.cos(a) * 1.42]
      q.lathe(
        cx,
        0,
        cz,
        [
          [r, 0],
          [r, 1.36],
          [r + 0.05, 1.4],
          [r + 0.05, 1.48]
        ],
        [white, white, white],
        10,
        Math.PI / 10
      )
      for (let i = -2; i <= 2; i++) {
        const t = a + (i / 10) * Math.PI * 2
        const f = ringSide(cx, cz, r * Math.cos(Math.PI / 10), t)
        inlay(q, f, 0.5, 0.06, 0.5, 2)
        inlay(q, f, 0.5, 0.6, 0.56, 1)
        arch(q, f, 0, 0.66, 0.14, 0.46, '#5a6f82', {kind: 'ostry', glow: 1, frame: white, n: 4, out: 0.022})
      }
      q.lathe(
        cx,
        1.48,
        cz,
        [
          [r + 0.02, 0],
          [r * 0.62, 0.36],
          [0, 0.55]
        ],
        [tile, shade(tile, 1.08)],
        10,
        Math.PI / 10
      )
    }
    // Bęben i kopuła: osiem połaci, białe żebra
    const t8 = Math.PI / 8
    q.lathe(
      0,
      0,
      -1.75,
      [
        [1.5, 1.2],
        [1.5, 2.75],
        [1.6, 2.8],
        [1.6, 2.92]
      ],
      [white, white, white],
      8,
      t8
    )
    around(8, a => {
      const f = ringSide(0, -1.75, 1.5 * Math.cos(t8), a)
      inlay(q, f, 1.12, 1.62, 1.06, 3)
      rose(q, f, 0, 2.18, 0.24, white, ['#5a6f82', '#3f5468'], 10)
      slab(q, f, 0, 2.66, 1.14, 0.05, 0.05, green)
    })
  })
  gableRoof(s, 0, 1.88, nz, 0.98, 0.3, nl, tile, {along: 'z', wall: white, eave: 0.05, verge: 0})
  const eight = new Shape()
  flood(eight, 0.14, q => {
    const top = dome(q, 0, 0, 0, 1.52, 1.95, tile, {
      sides: 8,
      rib: '#f4eee0',
      steps: 7,
      tip: 0.24,
      lantern: 1.1,
      stone: '#f4eee0',
      ball: '#e0b04a'
    })
    crux(q, 0, top, 0, 0.24)
  })
  s.add(eight, 0, 2.92, -1.75, Math.PI / 8)
  // Fasada
  flood(s, 0.2, q => {
    const fz = nz + nl / 2 + 0.04
    const f = wall(0, fz + 0.06, 0)
    q.box(0, 0, fz, nw + 0.14, 1.22, 0.12, white)
    q.box(0, 1.22, fz, 1.12, 0.88, 0.12, white)
    q.tri(on(f, -0.56, 2.1, 0), on(f, 0.56, 2.1, 0), on(f, 0, 2.4, 0), white)
    inlay(q, f, nw, 0.06, 0.34, 9)
    inlay(q, f, nw, 0.78, 0.36, 8)
    for (const [a, w, h] of [
      [-0.66, 0.26, 0.5],
      [0, 0.34, 0.64],
      [0.66, 0.26, 0.5]
    ] as const) {
      arch(q, f, a, 0, w + 0.14, h + 0.12, white, {kind: 'ostry', out: 0.02, gloss: 0})
      arch(q, f, a, 0, w, h, green, {kind: 'ostry', out: 0.026, gloss: 0})
      arch(q, f, a, 0, w * 0.7, h * 0.74, '#6b4a2c', {kind: 'prosty', out: 0.032, gloss: 0.2})
      q.tri(on(f, a - w * 0.7, h + 0.1, 0.03), on(f, a + w * 0.7, h + 0.1, 0.03), on(f, a, h + 0.42, 0.03), '#d9a092')
    }
    for (const a of [-0.98, -0.42, 0.42, 0.98]) slab(q, f, a, 0, 0.13, Math.abs(a) > 0.9 ? 1.4 : 2.2, 0.06, white, {bottom: false})
    for (const a of spread(11, 1.7)) statue(q, ...on(f, a, 1.24, 0.04), 0.15, '#e2d5bf')
    slab(q, f, 0, 1.18, nw + 0.16, 0.05, 0.07, green)
    slab(q, f, 0, 2.06, 1.16, 0.05, 0.06, green)
    rose(q, f, 0, 1.72, 0.24, white, ['#3f62a8', '#b23a4c', '#d08a3a'], 12)
    for (const m of [-1, 1]) rose(q, f, m * 0.7, 1.0, 0.1, white, ['#3f62a8', '#b23a4c'], 8)
    // Dzwonnica Giotta
    const [cx, cz, cw] = [1.72, 1.92, 0.72]
    shell(q, cx, 0, cz, cw, 4.72, cw, white)
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(cx, cz, cw, cw, k)
      for (const [y, h, n] of [
        [0.05, 0.42, 3],
        [0.5, 0.42, 3]
      ] as const)
        inlay(q, w, cw - 0.1, y, h, n)
      for (const m of [-1, 1]) slab(q, w, m * (cw / 2 - 0.01), 0, 0.13, 4.72, 0.05, white, {bottom: false})
      for (const y of [0.96, 1.92, 2.88]) {
        inlay(q, w, cw - 0.14, y + 0.06, 0.86, 2)
        for (const d of y > 2.8 ? [0] : [-0.13, 0.13])
          arch(q, w, d, y + 0.16, y > 2.8 ? 0.3 : 0.13, 0.66, '#4a4338', {
            kind: 'ostry',
            frame: white,
            bars: y > 2.8 ? 2 : 1,
            n: 4,
            out: 0.024,
            gloss: 0,
            glow: 0.6
          })
        slab(q, w, 0, y, cw + 0.08, 0.05, 0.06, green)
      }
      inlay(q, w, cw - 0.14, 3.94, 0.6, 2)
      slab(q, w, 0, 4.62, cw + 0.18, 0.12, 0.1, white)
      slab(q, w, 0, 4.86, cw + 0.18, 0.03, 0.02, white, {from: 0.08})
      for (const a of spread(6, cw + 0.14)) slab(q, w, a, 4.72, 0.03, 0.15, 0.02, white, {from: 0.08})
    }
    q.box(cx, 4.7, cz, cw + 0.14, 0.05, cw + 0.14, white)
    hipRoof(q, cx, 4.75, cz, cw - 0.12, 0.2, cw - 0.12, tile, 0, 0)
    // Baptysterium ze złotymi drzwiami
    q.lathe(
      -0.1,
      0,
      3.25,
      [
        [0.66, 0],
        [0.66, 0.92],
        [0.7, 0.95],
        [0.7, 1.0]
      ],
      white,
      8,
      Math.PI / 8
    )
    around(8, (a, i) => {
      const w = ringSide(-0.1, 3.25, 0.66 * Math.cos(Math.PI / 8), a)
      inlay(q, w, 0.48, 0.06, 0.38, 2)
      inlay(q, w, 0.48, 0.5, 0.36, 3)
      if (i % 2 === 0) arch(q, w, 0, 0, 0.18, 0.4, '#e0b04a', {kind: 'prosty', frame: green, out: 0.022, gloss: 0.9})
    })
    q.lathe(
      -0.1,
      1.0,
      3.25,
      [
        [0.7, 0],
        [0.12, 0.42],
        [0.12, 0.6],
        [0, 0.72]
      ],
      ['#d8d2c8', white, green],
      8,
      Math.PI / 8
    )
  })
  // Florencja na co dzień
  for (const [x, z, h] of [
    [-3.5, -3.4, 1.3],
    [-2.8, -3.6, 1.0],
    [3.5, -3.4, 1.35],
    [2.85, -3.65, 1.1],
    [-3.6, 0.4, 1.2],
    [-3.55, 2.2, 1.0],
    [3.6, -0.6, 1.2]
  ] as const)
    cypress(s, x, z, h, Math.round(h * 10))
  for (const [x, z, w, d] of [
    [-3.3, -3.4, 1.2, 1.0],
    [3.3, -3.4, 1.2, 1.0]
  ] as const)
    lawn(s, x, z, w, d)
  s.box(2.95, 0, 3.1, 0.5, 0.34, 0.36, '#f2eee4', {top: '#6fa592'})
  neon(s, q => letters(q, wall(2.95, 3.28, 0), 'LODY', 0, 0.24, 0.13, '#e98fa8'), 0.8)
  s.box(2.95, 0.42, 3.2, 0.66, 0.03, 0.56, '#6fa592', {bottom: true})
    .box(2.7, 0.3, 3.42, 0.02, 0.13, 0.02, '#8d97a5')
    .box(3.2, 0.3, 3.42, 0.02, 0.13, 0.02, '#8d97a5')
  for (const [x, z] of [
    [-1.4, 2.9],
    [1.2, 3.1],
    [-2.3, -0.2],
    [2.4, 0.3],
    [-2.4, 3.4]
  ] as const)
    lamp(s, x, z)
  for (const [x, z] of [
    [-0.75, 2.45],
    [0.6, 2.6],
    [1.7, 2.55],
    [-1.3, 0.9],
    [2.7, -1.75],
    [-2.7, -1.75],
    [0, -3.3]
  ] as const)
    spot(s, x, z, 1.3, '#ffd9a0', 0.8)
  for (const [i, [x, z]] of (
    [
      [2.6, 3.55],
      [2.85, 3.6],
      [3.05, 3.72],
      [0.9, 2.7],
      [-1.1, 2.75],
      [-1.7, 3.5]
    ] as const
  ).entries())
    tourist(s, x, z, 151 + i)
  bench(s, -2.6, 2.4, Math.PI / 2)
  return s
})

// --- Partenonsens ---

export const partenonsens = variants(1, (_v, random) => {
  const s = new Shape()
  const [marble, trim, dark] = ['#e8dcc0', '#f4ecd8', '#cbbd9d']
  // Skała Akropolu
  relief(
    s,
    3,
    14,
    (x, z) => (Math.max(Math.abs(x), Math.abs(z)) > 2.98 ? 0 : Math.abs(x) < 1.75 && Math.abs(z) < 2.75 ? 0.2 : 0.1 + rough(x, z, 5) * 0.2),
    (x, _y, z, up) => (up < 0.85 ? '#b8a98c' : rough(x, z, 8) > 0.6 ? '#a8b070' : '#cbbd9d')
  )
  const [W, L, y0, H] = [2.72, 5.1, 0.44, 1.3]
  flood(s, 0.22, q => {
    for (let i = 0; i < 3; i++) q.box(0, 0.12 + i * 0.1, 0, W + 0.42 - i * 0.14, 0.12, L + 0.42 - i * 0.14, i % 2 ? marble : trim)
    const drum = (x: number, z: number, h: number): void => {
      q.lathe(
        x,
        y0,
        z,
        [
          [0.118, 0],
          [0.112, h * 0.5],
          [0.095, h]
        ],
        [marble, trim],
        9
      )
      if (h >= H - 0.1)
        q.lathe(
          x,
          y0 + h,
          z,
          [
            [0.095, 0],
            [0.145, 0.05]
          ],
          trim,
          9
        ).box(x, y0 + h + 0.05, z, 0.29, 0.05, 0.29, trim, {bottom: true})
      else
        q.lathe(
          x,
          y0 + h,
          z,
          [
            [0.095, 0],
            [0, 0.03]
          ],
          dark,
          9
        )
    }
    const h = H - 0.1
    const spot8 = spread(8, W + 0.32).map(a => a * 0.95)
    const spot15 = spread(15, L + 0.3).map(a => a * 0.96)
    for (const x of spot8) {
      drum(x, spot15[0]!, h)
      drum(x, spot15.at(-1)!, h)
    }
    // Długie boki: środek południowego wyleciał w powietrze w 1687
    for (const [i, z] of spot15.entries()) {
      if (i === 0 || i === 14) continue
      drum(spot8[0]!, z, i > 5 && i < 9 ? 0.2 + random() * 0.4 : h)
      drum(spot8.at(-1)!, z, i > 6 && i < 9 ? 0.3 + random() * 0.5 : h)
    }
    const top = y0 + H
    const entab = (x: number, z: number, w: number, d: number): void => {
      q.box(x, top, z, w, 0.14, d, marble, {bottom: true}).box(x, top + 0.14, z, w * 1 + 0.02, 0.15, d + 0.02, trim)
      q.box(x, top + 0.29, z, w + 0.12, 0.05, d + 0.12, trim, {bottom: true})
      for (const k of [0, 1, 2, 3] as const) {
        const f = wallOf(x, z, w + 0.02, d + 0.02, k, top + 0.14)
        const l = k % 2 ? d : w
        if (l < 0.5) continue
        for (const a of spread(Math.round(l / 0.19), l)) slab(q, f, a, 0.01, 0.075, 0.13, 0.018, dark, {bottom: false})
      }
    }
    const [ex, ez] = [Math.abs(spot8[0]!), Math.abs(spot15[0]!)]
    entab(0, ez, ex * 2 + 0.28, 0.28)
    entab(0, -ez, ex * 2 + 0.28, 0.28)
    entab(-ex, (spot15[2]! + spot15[5]!) / 2 - 0.35, 0.28, 1.75)
    entab(-ex, (spot15[10]! + spot15[13]!) / 2 + 0.1, 0.28, 1.6)
    entab(ex, (spot15[2]! + spot15[5]!) / 2 - 0.12, 0.28, 2.2)
    entab(ex, (spot15[10]! + spot15[13]!) / 2 + 0.1, 0.28, 1.6)
    // Frontony: przedni cały, tylny nadgryziony
    for (const m of [1, -1]) {
      const f = wall(0, m * (ez + 0.06), m > 0 ? 0 : Math.PI, top + 0.34)
      const half = ex + 0.2
      const peak = 0.5
      const cut = m > 0 ? 1 : 0.55
      const r = half * (1 - cut) * -1
      q.tri(on(f, -half, 0, 0), on(f, m > 0 ? half : -r * 0.2, 0, 0), on(f, m > 0 ? 0 : -half * 0.3, peak * (m > 0 ? 1 : 0.7), 0), marble)
      q.tri(
        on(f, m > 0 ? half : -r * 0.2, 0, -0.16),
        on(f, -half, 0, -0.16),
        on(f, m > 0 ? 0 : -half * 0.3, peak * (m > 0 ? 1 : 0.7), -0.16),
        dark
      )
      beam(q, on(f, -half - 0.06, 0.02, -0.05), on(f, m > 0 ? 0 : -half * 0.3, peak * (m > 0 ? 1 : 0.7) + 0.03, -0.05), 0.3, 0.06, trim, {
        caps: true
      })
      if (m > 0) {
        beam(q, on(f, half + 0.06, 0.02, -0.05), on(f, 0, peak + 0.03, -0.05), 0.3, 0.06, trim, {caps: true})
        for (const [a, sh] of [
          [-0.72, 0.18],
          [-0.45, 0.26],
          [-0.16, 0.36],
          [0.14, 0.38],
          [0.44, 0.26],
          [0.74, 0.16]
        ] as const)
          statue(q, ...on(f, a, 0.02, 0.05), sh, trim)
      }
    }
    // Resztki celli
    q.box(-0.72, y0, 0.55, 0.12, 0.86, 1.7, dark)
      .box(-0.72, y0, -1.25, 0.12, 0.5, 1.0, dark)
      .box(0.72, y0, 0.9, 0.12, 0.62, 1.1, dark)
      .box(0, y0, 1.72, 1.3, 0.72, 0.12, dark)
  })
  // Bębny kolumn czekają na swoją kolej
  for (const [x, z, t] of [
    [2.35, 0.5, 0.3],
    [2.6, 0.05, 1.2],
    [2.3, -0.4, 0.8]
  ] as const) {
    const q = new Shape().barrel(0, 0.13, 0, 0.13, 0.26, marble, {sides: 8, cap: trim})
    s.add(q, x, 0.2, z, t)
  }
  // Żuraw i rusztowanie: jedyne elementy, które działają nieprzerwanie
  const [cx, cz] = [2.4, -1.6]
  s.box(cx, 0.1, cz, 0.44, 0.16, 0.44, '#8f8a84')
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    beam(s, [cx + a * 0.07, 0.26, cz + b * 0.07], [cx + a * 0.07, 3.0, cz + b * 0.07], 0.03, 0.03, '#f0bf2a')
  for (let i = 0; i < 9; i++)
    for (const m of [-1, 1])
      stick(
        s,
        [cx - 0.07 * (i % 2 ? 1 : -1), 0.3 + i * 0.3, cz + m * 0.07],
        [cx + 0.07 * (i % 2 ? 1 : -1), 0.6 + i * 0.3, cz + m * 0.07],
        0.01,
        '#d9a51f'
      )
  const jib = new Shape()
  for (const m of [-1, 1]) beam(jib, [-0.7, 0, m * 0.06], [2.0, 0, m * 0.06], 0.026, 0.026, '#f0bf2a')
  beam(jib, [-0.7, 0.17, 0], [1.9, 0.12, 0], 0.024, 0.024, '#f0bf2a')
  for (let i = 0; i < 13; i++) stick(jib, [-0.65 + i * 0.2, 0, i % 2 ? 0.06 : -0.06], [-0.55 + i * 0.2, 0.15, 0], 0.009, '#d9a51f')
  jib
    .box(-0.62, -0.14, 0, 0.22, 0.16, 0.16, '#8f8a84', {bottom: true})
    .box(0.02, -0.18, 0.09, 0.16, 0.18, 0.12, '#f2eee4', {bottom: true, glow: 0.4})
  stick(jib, [1.55, 0, 0], [1.55, -0.55, 0], 0.007, '#3b3f49')
  jib.box(1.55, -0.72, 0, 0.26, 0.17, 0.2, trim, {bottom: true})
  s.add(jib, cx, 3.0, cz, 2.6)
  neon(s, q => q.box(cx, 3.16, cz, 0.04, 0.05, 0.04, '#ff5a3c'), 0.9)
  for (const x of [1.72, 1.96]) for (const z of [-0.5, 0, 0.5]) stick(s, [x, 0.2, z], [x, 1.9, z], 0.012, '#8d97a5')
  for (const y of [0.8, 1.35, 1.88]) s.box(1.84, y, 0, 0.28, 0.025, 1.1, '#c9a878', {bottom: true})
  for (const [x, z] of [
    [-1.8, 2.5],
    [1.8, 2.5],
    [0, 2.86],
    [-1.85, 0],
    [1.9, 1.6],
    [-1.8, -2.5],
    [1.5, -2.85]
  ] as const)
    shine(s, x, z, 1.3, '#ffca82', 0.8)
  for (const [i, [x, z]] of (
    [
      [-0.6, 2.86],
      [-0.35, 2.82],
      [0.7, 2.86],
      [-2.3, 1.4]
    ] as const
  ).entries())
    tourist(s, x, z, 161 + i, 0.2)
  for (const [x, z] of [
    [-2.55, 2.4],
    [-2.6, -2.3],
    [2.6, 2.5]
  ] as const) {
    s.as({season: 'igly', sway: 0.1}, q => q.ico(x, 0.62, z, 0.3, ['#7f8f5f', '#8d9c6a', '#6f8052'], {detail: 1, jag: 0.14}))
    s.tube(
      [
        [x, 0.1, z],
        [x + 0.05, 0.3, z],
        [x, 0.5, z]
      ],
      0.05,
      '#7a6248',
      {sides: 5}
    )
  }
  return s
})

// --- Sagrada Familiada ---

/** Wieża jak zamek z mokrego piasku: smukła parabola z okienkami wijącymi się w górę i kolorowym czubkiem */
function sand(s: Shape, x: number, z: number, r: number, h: number, color: string, tip: string, y = 0): void {
  const sides = 9
  const profile = (t: number): number => r * (1 - t ** 2.1 * 0.8)
  const rings: [number, number][] = [0, 0.18, 0.38, 0.56, 0.72, 0.86, 0.95].map(t => [profile(t), t * h * 0.88])
  flood(s, 0.2, q => {
    q.lathe(x, y, z, rings, [shade(color, 0.92), color, shade(color, 1.04), color, shade(color, 1.05), shade(color, 0.96)], sides, r)
    const top = y + rings.at(-1)![1]
    const e = rings.at(-1)![0]
    q.lathe(
      x,
      top,
      z,
      [
        [e * 1.25, 0],
        [e * 1.1, h * 0.02],
        [e * 0.5, h * 0.05],
        [e * 0.72, h * 0.075],
        [e * 0.3, h * 0.1],
        [0, h * 0.165]
      ],
      [tip, '#f2ead8', tip, '#e0b04a', tip],
      6,
      r
    )
  })
  const n = Math.round(h * 4)
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) {
      const t = 0.3 + (i / n) * 0.62
      const a = i * 0.72
      for (const m of [0, Math.PI]) {
        const w = ringSide(x, z, profile(t) * 0.965 + 0.004, a + m, y + t * h * 0.88)
        plate(q, w, 0, 0, Math.max(0.035, r * 0.2), h * 0.032, '#5a4632', 0.01, 0.8)
      }
    }
  })
  neon(s, q => q.box(x, y + h * 0.985, z, 0.035, 0.035, 0.035, '#ffd98a'), 0.8)
}

export const familiada = variants(1, (_v, random) => {
  const s = new Shape()
  const [stone, sandy, trim] = ['#d3bb92', '#c4a57a', '#e6d5b0']
  plaza(s, 6, (x, z) => ((Math.round(x * 2) + Math.round(z * 2)) % 3 ? '#c9c0ae' : '#bdb29d'))
  // Bryła kościoła: nawa, transept i strzępiaste szczyty z owocami
  flood(s, 0.14, q => {
    shell(q, 0, 0, 0, 2.3, 1.75, 4.3, stone)
    shell(q, 0, 1.75, 0, 1.35, 0.75, 4.1, trim)
    shell(q, 0, 0, 0, 4.0, 1.9, 1.5, stone)
    q.quad([-1.15, 1.75, 2.15], [1.15, 1.75, 2.15], [1.15, 1.75, -2.15], [-1.15, 1.75, -2.15], sandy)
    q.quad([-2, 1.9, 0.75], [2, 1.9, 0.75], [2, 1.9, -0.75], [-2, 1.9, -0.75], sandy)
    for (const k of [1, 3] as const) {
      const w = wallOf(0, 0, 2.3, 4.3, k)
      for (const a of spread(8, 4.1)) {
        if (Math.abs(a) < 0.9) continue
        arch(q, w, a, 0.3, 0.24, 1.0, nth(['#b2523a', '#d08a3a', '#4f8a7a', '#3f62a8'], Math.round(a * 4)), {
          kind: 'ostry',
          glow: 1,
          frame: trim,
          n: 5,
          bars: 1
        })
        rose(q, w, a, 1.5, 0.1, trim, ['#d08a3a', '#3f62a8', '#4f8a7a'], 7)
        pinnacle(q, ...on(w, a, 1.72, -0.05), 0.12, 0.5, sandy, nth(['#d8752a', '#7aa04a', '#c8372e', '#e0b04a'], Math.round(a * 5)))
      }
      buttresses(
        q,
        w,
        spread(9, 4.3).filter(a => Math.abs(a) > 0.8),
        1.7,
        0.18,
        trim,
        {wide: 0.09}
      )
      const high = wallOf(0, 0, 1.35, 4.1, k, 1.75)
      for (const a of spread(8, 3.9))
        if (Math.abs(a) > 0.5) arch(q, high, a, 0.14, 0.22, 0.46, '#d08a3a', {kind: 'ostry', glow: 1, frame: stone, n: 4})
    }
  })
  gableRoof(s, 0, 2.5, 0, 1.35, 0.5, 4.1, '#b08a62', {along: 'z', wall: trim, verge: 0.02})
  // Trzy fasady po cztery dzwonnice
  const tips = ['#d8453a', '#e0b04a', '#d8752a', '#e0b04a'] as const
  const faces = [
    [0, 2.28, 6.3],
    [Math.PI, 2.28, 5.9]
  ] as const
  for (const [turn, out, tall] of faces) {
    const [c, n] = [Math.cos(turn), Math.sin(turn)]
    for (const [i, a] of [-0.98, -0.36, 0.36, 0.98].entries())
      sand(s, a * c + out * n, out * c - a * n, 0.3, Math.abs(a) < 0.5 ? tall : tall - 0.7, i % 2 ? stone : sandy, tips[i]!)
  }
  for (const m of [-1, 1])
    for (const [i, z] of [-0.42, 0.42].entries()) sand(s, m * 1.98, z, 0.3, 5.5 + i * 0.3, i ? stone : sandy, tips[i + 1]!)
  // Fasada Narodzenia: groty, z których kapie kamień
  flood(s, 0.2, q => {
    const w = wall(0, 2.42, 0)
    for (const [a, wide, h] of [
      [-0.68, 0.42, 0.72],
      [0, 0.6, 1.0],
      [0.68, 0.42, 0.72]
    ] as const) {
      arch(q, w, a, 0, wide + 0.18, h + 0.24, sandy, {kind: 'ostry', out: 0.14, gloss: 0})
      arch(q, w, a, 0, wide, h, '#8a6a48', {kind: 'ostry', out: 0.15, gloss: 0})
      arch(q, w, a, 0, wide * 0.5, h * 0.6, '#4a3524', {kind: 'ostry', out: 0.16, glow: 0.8, gloss: 0})
      q.lathe(
        ...on(w, a, h * 0.95, 0.08),
        [
          [wide * 0.46, 0],
          [wide * 0.36, 0.3],
          [wide * 0.16, 0.7],
          [0, 1.0]
        ],
        [sandy, stone, sandy],
        6
      )
      for (let i = 0; i < 9; i++) {
        const t = (i / 8) * 2 - 1
        q.ico(
          ...on(w, a + t * wide * 0.6, h * (1.05 - Math.abs(t) * 0.6) + random() * 0.1, 0.16),
          0.05 + random() * 0.035,
          i % 2 ? sandy : trim,
          {jag: 0.3, seed: i}
        )
      }
    }
    for (const a of [-0.36, 0.36]) for (const y of [0.45, 0.8]) statue(q, ...on(w, a, y, 0.16), 0.24, trim, {arms: 0.6})
    // Zielony cyprys z gołębiami
    q.as({season: 'czysty', neon: 0.1}, g =>
      g.lathe(
        ...on(w, 0, 1.92, 0.08),
        [
          [0.05, 0],
          [0.13, 0.12],
          [0.09, 0.5],
          [0, 0.8]
        ],
        '#3f8a5a',
        6
      )
    )
    for (const [a, y] of [
      [-0.09, 2.2],
      [0.1, 2.36],
      [0.02, 2.55]
    ] as const)
      q.box(...on(w, a, y, 0.17), 0.05, 0.03, 0.035, '#f7f5ee')
  })
  // Środek: ewangeliści, Maria z gwiazdą i najwyższa wieża z krzyżem na cztery strony
  for (const [i, [a, b]] of (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const
  ).entries())
    sand(s, a * 0.72, b * 0.72, 0.36, 5.4, i % 2 ? trim : stone, '#f2ead8', 1.9)
  sand(s, 0, -1.6, 0.4, 5.9, trim, '#8fc4dc', 1.6)
  neon(
    s,
    q => {
      for (let i = 0; i < 6; i++) {
        const p = (k: number, r: number): Vec => [Math.sin((k / 6) * Math.PI) * r, 7.62 + Math.cos((k / 6) * Math.PI) * r, -1.6]
        q.tri(p(i * 2, 0.22), p(i * 2 - 1, 0.09), p(i * 2 + 1, 0.09), '#fff3c4').tri(
          p(i * 2, 0.22),
          p(i * 2 + 1, 0.09),
          p(i * 2 - 1, 0.09),
          '#fff3c4'
        )
      }
    },
    0.95
  )
  sand(s, 0, 0, 0.6, 7.2, trim, '#f2ead8', 2.0)
  s.as({gloss: 0.8, neon: 0.6, season: 'czysty'}, q => {
    q.box(0, 9.0, 0, 0.13, 0.86, 0.13, '#eef4f6')
    q.box(0, 9.38, 0, 0.56, 0.13, 0.13, '#eef4f6', {bottom: true}).box(0, 9.38, 0, 0.13, 0.13, 0.56, '#eef4f6', {bottom: true})
  })
  // Dwa dźwigi, bo jeden to by było za mało optymizmu
  const crane = (x: number, z: number, h: number, turn: number, reach: number): void => {
    s.box(x, 0, z, 0.36, 0.12, 0.36, '#8f8a84')
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      beam(s, [x + a * 0.06, 0.1, z + b * 0.06], [x + a * 0.06, h, z + b * 0.06], 0.024, 0.024, '#f0bf2a')
    const n = Math.round(h / 0.42)
    for (let i = 0; i < n; i++)
      for (const m of [-1, 1])
        stick(
          s,
          [x - 0.06 * (i % 2 ? 1 : -1), 0.12 + (i * h) / n, z + m * 0.06],
          [x + 0.06 * (i % 2 ? 1 : -1), 0.12 + ((i + 0.9) * h) / n, z + m * 0.06],
          0.009,
          '#d9a51f'
        )
    const jib = new Shape()
    for (const m of [-1, 1]) beam(jib, [-0.6, 0, m * 0.05], [reach, 0, m * 0.05], 0.022, 0.022, '#f0bf2a')
    beam(jib, [-0.5, 0.14, 0], [reach, 0.05, 0], 0.02, 0.02, '#f0bf2a')
    jib
      .box(0, 0, 0, 0.1, 0.42, 0.1, '#f0bf2a', {taper: 0.3})
      .box(-0.52, -0.16, 0, 0.2, 0.18, 0.14, '#8f8a84', {bottom: true})
      .box(0.08, -0.17, 0, 0.14, 0.16, 0.13, '#f2eee4', {bottom: true, glow: 0.5})
    stick(jib, [reach * 0.8, 0, 0], [reach * 0.8, -0.8, 0], 0.006, '#3b3f49')
    jib.box(reach * 0.8, -0.92, 0, 0.16, 0.12, 0.12, trim, {bottom: true})
    neon(jib, q => q.box(0, 0.42, 0, 0.04, 0.04, 0.04, '#ff5a3c'), 0.95)
    s.add(jib, x, h, z, turn)
  }
  crane(2.42, -2.1, 7.6, 2.7, 1.9)
  crane(-2.44, 1.95, 6.7, -0.5, 1.6)
  // Tablica z teleturnieju: „kiedy koniec” i trzy błędne odpowiedzi
  s.box(1.9, 0, 2.72, 0.05, 0.4, 0.05, '#3b3f49').box(2.7, 0, 2.72, 0.05, 0.4, 0.05, '#3b3f49')
  s.box(2.3, 0.36, 2.72, 1.12, 0.52, 0.07, '#1d2433', {top: '#e0b04a', bottom: true})
  neon(
    s,
    q => {
      letters(q, wall(2.3, 2.755, 0), 'KONIEC', 0, 0.75, 0.16, '#ffd24a')
      letters(q, wall(2.3, 2.755, 0), 'XXX', 0, 0.51, 0.18, '#ff4a3a', {bold: 1.8})
    },
    0.95
  )
  for (const [x, z] of [
    [-1.4, 2.8],
    [1.35, 2.8],
    [2.7, 0.9],
    [-2.75, 0.6],
    [2.75, -0.8]
  ] as const)
    lamp(s, x, z)
  for (const [x, z] of [
    [-0.7, 2.85],
    [0.7, 2.85],
    [1.55, 1.5],
    [-1.55, 1.5],
    [1.55, -1.5],
    [-1.55, -1.5],
    [0, -2.85]
  ] as const)
    spot(s, x, z, 1.4, '#ffca82', 0.9)
  for (const [x, z, seed] of [
    [-2.6, -2.6, 5],
    [-2.65, -1.2, 7],
    [2.7, 2.0, 8]
  ] as const)
    tree(s, x, z, 0.85, seed)
  for (const [i, [x, z]] of (
    [
      [0.3, 2.78],
      [-0.3, 2.86],
      [1.9, 2.92],
      [2.2, 2.9],
      [-2.0, 2.7]
    ] as const
  ).entries())
    tourist(s, x, z, 171 + i)
  bush(s, -2.2, -2.7, 0.16, 3)
  return s
})

// --- Wieża Belemele ---

export const belem = variants(1, () => {
  const s = new Shape()
  const [stone, trim, dark] = ['#e6dcc4', '#f4eddb', '#b9ab90']
  pond(s, 0, 0, 3.98, 3.98, '#4f97b0', 0.016)
  patch(s, 0, -1.62, 3.98, 0.72, '#dcc89c', 3)
  const shield = (q: Shape, w: Wall, l: number, y: number): void => {
    // Krenelaż z tarcz z krzyżem
    const n = Math.round(l / 0.21)
    for (const a of spread(n, l)) {
      slab(q, w, a, y, 0.16, 0.18, 0.05, trim, {from: -0.05})
      plate(q, w, a, y + 0.03, 0.026, 0.12, '#c8372e', 0.004)
      plate(q, w, a, y + 0.08, 0.09, 0.026, '#c8372e', 0.005)
    }
  }
  const pepper = (q: Shape, x: number, y: number, z: number, r: number, h: number): void => {
    q.lathe(
      x,
      y - 0.22,
      z,
      [
        [0.01, 0],
        [r * 0.9, 0.2],
        [r, 0.24],
        [r, h],
        [r * 1.16, h + 0.03],
        [r * 1.05, h + 0.12],
        [r * 0.6, h + 0.24],
        [0, h + 0.33]
      ],
      [dark, trim, stone, trim, trim, stone, trim],
      8
    )
    around(4, a =>
      arch(q, ringSide(x, z, r * 0.93, a + Math.PI / 4, y), 0, 0.05, r * 0.5, h * 0.5, '#4a4338', {n: 3, gloss: 0, glow: 0.7, out: 0.006})
    )
    q.ico(x, y + h + 0.14, z, 0.028, '#e0b04a')
  }
  flood(s, 0.22, q => {
    // Bastion wysunięty w rzekę
    const p: [number, number][] = [
      [-0.98, -0.2],
      [-1.05, 1.02],
      [-0.55, 1.62],
      [0.55, 1.62],
      [1.05, 1.02],
      [0.98, -0.2]
    ]
    q.prism(p, 0, 0.12, dark)
    q.prism(
      p.map(([x, z]) => [x * 0.96, z * 0.97] as const),
      0.12,
      0.62,
      stone,
      {top: '#cfc2a6'}
    )
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i]!, p[i + 1]!]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.96
      const w = wall(((a[0] + b[0]) / 2) * 0.96, ((a[1] + b[1]) / 2) * 0.97, Math.atan2(-(b[1] - a[1]), b[0] - a[0]))
      for (const d of spread(Math.max(2, Math.round(l / 0.4)), l))
        arch(q, w, d, 0.24, 0.15, 0.22, '#3c352a', {gloss: 0, frame: trim, n: 4, glow: 0.7})
      slab(q, w, 0, 0.62, l + 0.03, 0.05, 0.04, trim)
      shield(q, w, l - 0.06, 0.74)
    }
    for (const [x, z] of p.slice(1, 5)) pepper(q, x * 0.96, 0.72, z * 0.97, 0.13, 0.3)
    // Czteropiętrowa wieża
    const [tz, tw] = [-0.66, 1.18]
    shell(q, 0, 0, tz, tw, 2.36, tw, stone)
    q.quad([-tw / 2, 2.36, tz + tw / 2], [tw / 2, 2.36, tz + tw / 2], [tw / 2, 2.36, tz - tw / 2], [-tw / 2, 2.36, tz - tw / 2], '#cfc2a6')
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(0, tz, tw, tw, k)
      slab(q, w, 0, 1.0, tw + 0.02, 0.045, 0.035, trim)
      slab(q, w, 0, 2.3, tw + 0.1, 0.07, 0.07, trim)
      if (k !== 0) arch(q, w, 0, 1.16, 0.2, 0.4, '#54708a', {glow: 1, frame: trim, bars: 1})
      for (const a of [-0.3, 0.3]) arch(q, w, a, 1.76, 0.15, 0.34, '#54708a', {glow: 1, frame: trim, bars: 1, n: 4})
      shield(q, w, tw + 0.02, 2.37)
    }
    // Loggia nad bastionem
    const f = wallOf(0, tz, tw, tw, 0)
    slab(q, f, 0, 1.06, 0.86, 0.07, 0.2, trim)
    for (const a of spread(8, 0.8)) slab(q, f, a, 1.13, 0.03, 0.12, 0.03, trim, {from: 0.17})
    slab(q, f, 0, 1.24, 0.86, 0.03, 0.05, trim, {from: 0.15})
    for (const a of spread(5, 0.82))
      q.lathe(
        ...on(f, a * 0.98, 1.26, 0.16),
        [
          [0.02, 0],
          [0.018, 0.32]
        ],
        trim,
        5
      )
    for (const a of spread(4, 0.68)) arch(q, f, a, 1.14, 0.14, 0.42, '#4a4338', {gloss: 0, glow: 0.8, n: 4})
    slab(q, f, 0, 1.56, 0.92, 0.06, 0.24, trim)
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      pepper(q, (a * tw) / 2, 2.4, tz + (b * tw) / 2, 0.14, 0.32)
    // Węższe piętro na górze
    shell(q, 0, 2.36, tz, 0.78, 0.5, 0.78, stone)
    q.box(0, 2.86, tz, 0.82, 0.04, 0.82, '#cfc2a6')
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(0, tz, 0.78, 0.78, k)
      arch(q, w, 0, 2.5, 0.16, 0.28, '#54708a', {glow: 1, frame: trim, n: 4})
      shield(q, w, 0.8, 2.87)
    }
  })
  const [fx, fz] = [0, -0.66]
  s.box(fx, 2.9, fz, 0.018, 0.62, 0.018, '#dfe2e4')
  s.as({sway: 0.4, season: 'czysty'}, q => {
    for (const [c, l, r] of [
      ['#2f8a5c', 0.01, 0.13],
      ['#c8372e', 0.13, 0.32]
    ] as const)
      q.quad([l, 3.3, fz], [r, 3.28, fz + 0.02], [r, 3.48, fz + 0.02], [l, 3.5, fz], c).quad(
        [r, 3.28, fz + 0.02],
        [l, 3.3, fz],
        [l, 3.5, fz],
        [r, 3.48, fz + 0.02],
        c
      )
  })
  // Kładka na brzeg i karawela, która wróciła z paragonem
  s.box(0, 0.1, -1.44, 0.3, 0.04, 0.5, '#a8753f', {bottom: true})
  for (const m of [-1, 1]) for (const z of [-1.3, -1.6]) s.box(m * 0.14, 0, z, 0.025, 0.28, 0.025, '#6f4a2c')
  const ship = new Shape()
  ship.prism(
    [
      [-0.42, 0.1],
      [-0.1, 0.15],
      [0.3, 0.12],
      [0.5, 0],
      [0.3, -0.12],
      [-0.1, -0.15],
      [-0.42, -0.1]
    ],
    0,
    0.17,
    '#7a4a2a',
    {top: '#c9a878'}
  )
  ship.box(-0.33, 0.17, 0, 0.2, 0.12, 0.2, '#8a5a34', {top: '#c9a878'})
  for (const [x, h, w] of [
    [0.18, 0.72, 0.3],
    [-0.16, 0.86, 0.36]
  ] as const) {
    ship.box(x, 0.17, 0, 0.022, h, 0.022, '#5a3a26')
    ship.as({season: 'czysty', sway: 0.15}, q => {
      const [b, t] = [0.32, 0.12 + h]
      q.quad([x + 0.03, b, w / 2], [x + 0.03, b, -w / 2], [x + 0.08, t, -w / 2.4], [x + 0.08, t, w / 2.4], '#f2ead8').quad(
        [x + 0.02, b, -w / 2],
        [x + 0.02, b, w / 2],
        [x + 0.07, t, w / 2.4],
        [x + 0.07, t, -w / 2.4],
        '#e2d8c0'
      )
      q.box(x + 0.075, (b + t) / 2 - 0.09, 0, 0.012, 0.18, 0.035, '#c8372e').box(
        x + 0.075,
        (b + t) / 2 - 0.02,
        0,
        0.012,
        0.035,
        0.14,
        '#c8372e'
      )
    })
  }
  s.add(ship, -1.42, 0, 1.45, 2.3)
  for (const [x, z, h] of [
    [-1.7, -1.68, 0.9],
    [1.65, -1.7, 1.0]
  ] as const)
    pine(s, x, z, h, Math.round(h * 10))
  lamp(s, 0.7, -1.72, 0.55)
  for (const [i, [x, z]] of (
    [
      [-0.6, -1.66],
      [0.3, -1.76],
      [1.1, -1.6]
    ] as const
  ).entries())
    tourist(s, x, z, 181 + i, 0.03)
  for (const a of [0, 1.1, -1.1, 2.3, -2.3]) shine(s, ...polar(1.5, a), 1.2, '#ffd49a', 0.75)
  return s
})
