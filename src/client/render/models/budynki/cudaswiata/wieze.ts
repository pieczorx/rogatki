import {Shape, shade, type Vec} from '../../../kit.ts'
import {bush, flowers, lawn, letters, patch, paving, plate, shine, slab, tree, wall, wallOf} from '../../miasto/klocki.ts'
import {beam, flat, stick, variants} from '../../tools.ts'
import {
  beacon,
  columns,
  cut,
  field,
  flood,
  lattice,
  type Level,
  lit,
  loft,
  ngon,
  niche,
  palm,
  type Pt,
  rect,
  tourists,
  tower,
  water
} from './klocki.ts'

// Wieże i wieżowce z całego świata: tu liczy się sylwetka, bo widać je zza trzech krain

/** Dwie odmiany z reflektorami na całej elewacji; zieleń, woda i ludzie na dole zostają w cieniu */
const floodlit = (power: number, make: (v: number) => Shape): ((seed: number) => Shape) =>
  variants(2, v => {
    const s = make(v)
    for (let i = 0; i < s.vertices; i++)
      if (!s.fx[i * 4] && s.fx[i * 4 + 1]! < 128 && s.position[i * 3 + 1]! > 1.2) s.fx[i * 4] = 128 + Math.round(power * 127)
    return s
  })

/** Bliźniaki z gwiaździstym rzutem, mostek nad torem i jeszcze jeden powód, żeby podnieść głowę */
export const petronas = floodlit(0.09, v => {
  const s = new Shape()
  const [steel, glass] = ['#dfe5e8', '#7d9fae']
  for (const m of [-1, 1]) paving(s, m * 2, 0, 2.94, 6.94, 0.7, '#d2cbbf')
  patch(s, 0, 0, 1.08, 6.94, '#c3bbae', 0)
  const star = (r: number, x: number, z: number): Pt[] =>
    Array.from({length: 16}, (_, i): Pt => {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 16
      const k = i % 2 ? r : r * 0.86
      return [x + Math.cos(a) * k, z - Math.sin(a) * k]
    })
  const cz = -0.7
  for (const m of [-1, 1]) {
    const cx = m * 2.02
    const skin = {glass, wall: steel, part: 0.52, lit: 0.6, pane: 2, seed: 20 + m + v}
    const steps: [number, number, number][] = [
      [0, 8.4, 1.24],
      [8.4, 10.2, 1.1],
      [10.2, 11.6, 0.93],
      [11.6, 12.7, 0.73],
      [12.7, 13.4, 0.5]
    ]
    for (const [y0, y1, r] of steps) {
      tower(s, star(r, cx, cz), star(r * 0.985, cx, cz), y0, y1, {...skin, floors: Math.round((y1 - y0) / 0.42)})
      s.prism(star(r * 1.02, cx, cz), y1 - 0.02, 0.08, steel)
      lit(
        s,
        q =>
          loft(
            q,
            [
              {y: y1 + 0.02, p: star(r * 1.03, cx, cz)},
              {y: y1 + 0.055, p: star(r * 1.03, cx, cz)}
            ],
            '#fff1cf'
          ),
        0.55
      )
    }
    // Iglica z pierścieni i kula, na której siada tylko bardzo ambitny gołąb
    s.lathe(
      cx,
      13.45,
      cz,
      [
        [0.42, 0],
        [0.36, 0.3],
        [0.22, 0.75],
        [0.12, 1.05],
        [0.05, 1.15]
      ],
      [steel, '#c2ccd1', steel, '#c2ccd1'],
      12
    )
    for (let i = 0; i < 4; i++) s.cylinder(cx, 13.62 + i * 0.24, cz, 0.38 - i * 0.075, 0.035, '#f3f6f7', {sides: 12})
    s.ico(cx, 14.68, cz, 0.11, '#f3f6f7', {detail: 1})
    s.tube(
      [
        [cx, 14.7, cz],
        [cx, 16, cz]
      ],
      0.035,
      steel,
      {sides: 5, r2: 0.01}
    )
    beacon(s, cx, 15.94, cz, 0.05)
    // Niższy walec doklejony do boku
    const [bx, bz] = [cx + m * 0.55, cz + 1.25]
    tower(s, ngon(10, 0.56, 0, bx, bz), ngon(10, 0.55, 0, bx, bz), 0, 6.3, {...skin, floors: 15})
    s.prism(ngon(10, 0.58, 0, bx, bz), 6.3, 0.08, steel)
    s.lathe(
      bx,
      6.38,
      bz,
      [
        [0.4, 0],
        [0.32, 0.18],
        [0, 0.26]
      ],
      '#c2ccd1',
      10
    )
    // Podium z galerią handlową i zadaszonym wejściem
    s.box(m * 2.08, 0, 0.3, 2.7, 0.62, 2.5, '#cfc7ba', {top: '#b3bfc4'})
    s.box(m * 2.08, 0.62, 0.3, 2.78, 0.07, 2.58, steel, {bottom: true})
    for (const side of [0, m > 0 ? 1 : 3] as const) {
      const f = wallOf(m * 2.08, 0.3, 2.7, 2.5, side)
      s.as({gloss: 0.8, season: 'czysty'}, q => {
        for (let i = 0; i < 7; i++) plate(q, f, -1.08 + i * 0.36, 0.1, 0.3, 0.42, '#6f96a8', 0.01, 1)
      })
    }
    slab(s, wall(m * 2.08, 1.55, 0), 0, 0.42, 1, 0.05, 0.4, steel)
    s.box(m * 2.3, 0, 2.55, 1.7, 0.06, 1.05, '#e6e0d5')
    water(s, q => field(q, rect(1.54, 0.9, m * 2.3, 2.55), 0.066, '#3f9fbf'))
    s.as({neon: 0.3, season: 'czysty'}, q => {
      for (let i = 0; i < 5; i++)
        q.lathe(
          m * 2.3 - 0.6 + i * 0.3,
          0.06,
          2.55,
          [
            [0.03, 0],
            [0.02, 0.3],
            [0.06, 0.42 + (i % 2) * 0.16],
            [0, 0.5 + (i % 2) * 0.18]
          ],
          '#eefaff',
          4
        )
    })
    for (const [i, z] of [2.1, 3.05, -2.7, -3.1].entries())
      palm(s, m * (i < 2 ? 1.05 : 2.6 - (i - 2) * 1.4), z, 0.95 + (i % 2) * 0.15, i + m * 3 + v)
  }
  // Łącznik na wysokości, z której widać dwa rozkłady jazdy naraz
  const y = 5.9
  s.box(0, y, cz, 2, 0.5, 0.34, steel, {bottom: true})
  for (const k of [0.07, 0.29])
    for (const w of [wall(0, cz + 0.17, 0), wall(0, cz - 0.17, Math.PI)])
      s.as({gloss: 0.8, season: 'czysty'}, q => {
        for (let i = 0; i < 5; i++) plate(q, w, -0.66 + i * 0.33, y + k, 0.28, 0.14, glass, 0.01, 1)
      })
  for (const m of [-1, 1]) for (const e of [-0.1, 0.1]) beam(s, [0, y + 0.02, cz + e], [m * 0.92, y - 1.55, cz + e], 0.07, 0.07, steel)
  lit(s, q => q.box(0, y - 0.03, cz, 1.9, 0.03, 0.2, '#ffe2a8', {bottom: true}), 0.7)
  tourists(
    s,
    [
      [-1, 1.95],
      [1.2, 1.95],
      [2.7, 1.9],
      [-3.1, 1.85]
    ],
    210 + v
  )
  shine(s, -2, 0.8, 2.6, '#ffe6c0', 0.9)
  return shine(s, 2, 0.8, 2.6, '#ffe6c0', 0.9)
})

/** Osiem kielichów jeden na drugim, każdy szerszy u góry */
export const tajpej = floodlit(0.07, v => {
  const s = new Shape()
  const [glass, frame, gold] = ['#5f9e94', '#a9c4bb', '#d9b24a']
  paving(s, 0, 0, 3.94, 3.94, 0.66, '#cdc6b8')
  const p = (w: number): Pt[] => cut(w, w, w * 0.11)
  const skin = {glass, wall: frame, part: 0.66, lit: 0.5, pane: 0.55, seed: 30 + v}
  s.box(0.95, 0, 0.35, 1.9, 0.72, 2.9, '#b9b3a6', {top: '#9aa8a2'})
  for (const side of [0, 1] as const) {
    const f = wallOf(0.95, 0.35, 1.9, 2.9, side)
    s.as({gloss: 0.8, season: 'czysty'}, q => {
      for (let i = 0; i < 5; i++) plate(q, f, (i - 2) * (side ? 0.54 : 0.35), 0.1, side ? 0.42 : 0.28, 0.46, '#7fb0a8', 0.01, 1)
    })
  }
  const cz = -0.25
  const at = (w: number): Pt[] => p(w).map(([x, z]): Pt => [x - 0.35, z + cz])
  tower(s, at(2.75), at(2.02), 0, 4.3, {...skin, floors: 13})
  s.prism(at(2.16), 4.28, 0.14, frame)
  // Cztery wielkie monety na szczęście
  for (const side of [0, 1, 2, 3] as const) {
    const f = wallOf(-0.35, cz, 2.1, 2.1, side)
    const [x, z] = [f.x + f.ox * 0.02, f.z + f.oz * 0.02]
    s.barrel(x, 4.05, z, 0.3, 0.09, gold, {along: side % 2 ? 'x' : 'z', sides: 12, cap: '#e6c566'})
    slab(s, f, 0, 3.97, 0.17, 0.17, 0.075, '#7f6a2e')
  }
  let y = 4.42
  for (let k = 0; k < 8; k++) {
    const h = 1.17
    tower(s, at(1.62), at(2.02), y, y + h - 0.1, {...skin, floors: 4, seed: k + v * 9})
    s.prism(at(2.1), y + h - 0.1, 0.1, frame, {bottom: true})
    lit(
      s,
      q =>
        loft(
          q,
          [
            {y: y + h - 0.075, p: at(2.115)},
            {y: y + h - 0.035, p: at(2.115)}
          ],
          v ? '#ffb0d0' : '#a8ffe0'
        ),
      0.5
    )
    for (const side of [0, 1, 2, 3] as const) {
      // Zawijas ruyi pośrodku każdego gzymsu i głowy smoków na narożnikach
      const f = wallOf(-0.35, cz, 2.1, 2.1, side)
      slab(s, f, 0, y + h - 0.2, 0.34, 0.2, 0.06, gold)
      slab(s, f, 0, y + h - 0.32, 0.16, 0.12, 0.045, gold)
    }
    y += h
  }
  tower(s, at(1.42), at(1.36), y, y + 0.85, {...skin, floors: 3})
  s.prism(at(1.56), y + 0.85, 0.08, frame, {bottom: true})
  tower(s, at(0.86), at(0.8), y + 0.93, y + 1.45, {...skin, floors: 2})
  s.prism(at(0.96), y + 1.45, 0.07, frame, {bottom: true})
  s.lathe(
    -0.35,
    y + 1.5,
    cz,
    [
      [0.26, 0],
      [0.2, 0.3],
      [0.13, 0.42],
      [0.12, 1],
      [0.05, 1.08],
      [0.015, 2.02]
    ],
    [frame, '#8fb0a6', frame, '#8fb0a6', '#dfe9e6'],
    8
  )
  for (let i = 0; i < 4; i++) s.cylinder(-0.35, y + 1.92 + i * 0.16, cz, 0.18, 0.04, gold, {sides: 8})
  beacon(s, -0.35, y + 3.46, cz, 0.05)
  slab(s, wall(-0.35, cz + 1.37, 0), 0, 0.5, 1, 0.06, 0.34, frame)
  s.as({gloss: 0.8, season: 'czysty'}, q => plate(q, wall(-0.35, cz + 1.37, 0), 0, 0.03, 0.8, 0.44, '#8fc0b6', 0.012, 1))
  // Napis z czerwonych liter jak na słynnym placu przed wieżą
  for (const [i, c] of ['L', 'O', 'L'].entries())
    letters(s, wall(-1.45 + i * 0.26, 1.72, 0), c, 0, 0.17, 0.28, '#d8452f', {bold: 2, out: 0}).box(
      -1.45 + i * 0.26,
      0,
      1.68,
      0.2,
      0.03,
      0.08,
      '#d8452f'
    )
  for (const [i, [x, z]] of (
    [
      [-1.65, 1.2],
      [-1.7, -1.75],
      [1.65, -1.6],
      [0.6, -1.7]
    ] as const
  ).entries())
    tree(s, x, z, 0.75 + (i % 2) * 0.12, i + 2 + v)
  tourists(
    s,
    [
      [-0.75, 1.5],
      [0.1, 1.6],
      [-1.2, 1.45],
      [-0.45, 1.75]
    ],
    220 + v
  )
  shine(s, 0, 0.6, 2.4, '#d6fff0', 0.8)
  return shine(s, -0.35, 1.7, 1.2, '#ffe0a8', 0.7)
})

/** Trzy wieżowce niosą statek z basenem; dwa tory przejeżdżają między nimi */
export const marina = floodlit(0.07, v => {
  const s = new Shape()
  const [glass, white] = ['#5b93b5', '#eceeec']
  for (const [x, w] of [
    [-3, 1.96],
    [0, 1.96],
    [3, 1.96]
  ] as const) {
    field(s, rect(w, 4.6, x, -1.64), 0.01, '#d6cfc1')
    // Zatoka od frontu; tory mają swoje groble
    water(s, q => field(q, rect(w, 3.2, x, 2.34), 0.022, '#2f93b5'))
    s.box(x, 0, 0.72, w, 0.07, 0.12, white)
  }
  for (const x of [-1.5, 1.5]) patch(s, x, 0, 1.08, 7.94, '#cbc3b4', 0)
  const H = 7.1
  for (const [k, x] of [-2.95, 0, 2.95].entries()) {
    const N = 5
    const face = (t: number): number => 0.02 + 0.78 * (1 - t) ** 2.1
    const back = (t: number): number => -0.62 - 0.42 * (1 - t) ** 2
    for (let i = 0; i < N; i++) {
      const [a, b] = [i / N, (i + 1) / N]
      const skin = {glass, wall: white, floors: 4, part: 0.58, lit: 0.55, pane: 0.44, seed: k * 7 + i + v}
      tower(s, rect(1.56, 0.42, x, face(a) - 0.21), rect(1.56, 0.42, x, face(b) - 0.21), H * a, H * b, skin)
      tower(s, rect(1.56, 0.42, x, back(a) + 0.05), rect(1.56, 0.42, x, back(b) + 0.05), H * a, H * b, {
        ...skin,
        glass: '#4d7f9c',
        seed: k * 7 + i + 40
      })
    }
    // Szklane atrium między pochylonymi skrzydłami
    s.as({gloss: 0.8, season: 'czysty'}, q => {
      for (const m of [-1, 1]) {
        const w = x + m * 0.72
        const [p, r, t]: Vec[] = [
          [w, 0, 0.6],
          [w, 0, -0.8],
          [w, 3.4, -0.1]
        ]
        q.tri(...((m > 0 ? [p, r, t] : [r, p, t]) as [Vec, Vec, Vec]), '#8fb9cb', 0.8)
      }
    })
  }
  // Pokład: burta z faz, dziób wystaje poza ostatnią wieżę
  const deck = H + 0.05
  const hull = (k: number, dy: number): Level => ({
    y: deck + dy,
    p: [
      [-3.98 * k, -0.34 + 0.12 * k],
      [-3.4 * k, -0.34 + 0.62 * k],
      [3.2 * k, -0.34 + 0.66 * k],
      [3.98 * k, -0.34 + 0.3 * k],
      [3.98 * k, -0.34 - 0.3 * k],
      [3.2 * k, -0.34 - 0.66 * k],
      [-3.4 * k, -0.34 - 0.62 * k],
      [-3.98 * k, -0.34 - 0.12 * k]
    ]
  })
  s.prism([...hull(0.9, 0).p].reverse(), deck, 0, shade(white, 0.75))
  loft(s, [hull(0.9, 0), hull(0.985, 0.16), hull(1, 0.34)], (k, i) => shade(white, 0.92 + k * 0.05 + (i % 2) * 0.02), '#c9a877')
  lit(s, q => loft(q, [hull(0.996, 0.15), hull(0.998, 0.19)], v ? '#7fd8ff' : '#ffd9a0'), 0.8)
  const top = deck + 0.345
  // Basen, z którego widać cudze biurka
  s.box(-0.6, top, -0.02, 3.4, 0.035, 0.42, '#f7f7f3')
  s.as({gloss: 0.9, neon: 0.12, season: 'czysty'}, q => flat(q, -0.6, top + 0.04, -0.02, 3.3, 0.32, '#4cc4dc'))
  for (let i = 0; i < 9; i++) palm(s, -2.6 + i * 0.62, -0.72 + (i % 2) * 0.12, 0.42 + (i % 3) * 0.06, i + v, top)
  for (let i = 0; i < 7; i++) s.box(-2.1 + i * 0.5, top, 0.24, 0.2, 0.03, 0.06, i % 2 ? '#ffffff' : '#e08a4a')
  s.cylinder(2.7, top, -0.34, 0.42, 0.2, white, {sides: 12})
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(2.7, top + 0.04, -0.34, 0.435, 0.11, '#5b93b5', {sides: 12, glow: 1}))
  s.lathe(
    2.7,
    top + 0.2,
    -0.34,
    [
      [0.5, 0],
      [0.4, 0.05],
      [0, 0.09]
    ],
    white,
    12
  )
  // Muzeum jak lilia wodna
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const long = 0.62 + ((i * 7) % 4) * 0.08
    const [px, pz] = [-d, c]
    const p = (r: number, w: number, y: number): Vec => [c * r + px * w, y, 2.55 + d * r + pz * w]
    const [b0, b1, m0, m1, e0, e1] = [
      p(0.12, -0.06, 0.1),
      p(0.12, 0.06, 0.1),
      p(long * 0.7, -0.14, 0.3),
      p(long * 0.7, 0.14, 0.3),
      p(long, -0.08, 0.58 + (i % 3) * 0.09),
      p(long, 0.08, 0.58 + (i % 3) * 0.09)
    ]
    s.as({neon: 0.12}, q => {
      q.quad(b0, m0, m1, b1, shade(white, 0.88)).quad(m0, e0, e1, m1, shade(white, 0.94))
      q.quad(b1, m1, m0, b0, white).quad(m1, e1, e0, m0, white)
    })
  }
  s.cylinder(0, 0.02, 2.55, 0.32, 0.1, white, {sides: 10})
  // Kryształowy pawilon i łódki
  s.as({gloss: 0.95, season: 'czysty'}, q =>
    q.lathe(
      3.05,
      0.02,
      2.2,
      [
        [0.5, 0],
        [0.56, 0.24],
        [0.3, 0.46],
        [0, 0.62]
      ],
      ['#7fb7cf', '#a9d4e2', '#c9e6ee'],
      6
    )
  )
  for (const [x, z, c] of [
    [-3.3, 2, '#d8452f'],
    [-2.7, 3, '#ffffff'],
    [3.3, 3.3, '#e3b23c']
  ] as const) {
    s.box(x, 0.02, z, 0.36, 0.08, 0.15, c, {taper: 1.2}).box(x - 0.04, 0.1, z, 0.02, 0.34, 0.02, '#6f4a2c')
    s.tri([x - 0.02, 0.14, z + 0.01], [x + 0.16, 0.14, z + 0.01], [x - 0.02, 0.42, z + 0.01], '#ffffff').tri(
      [x + 0.16, 0.14, z],
      [x - 0.02, 0.14, z],
      [x - 0.02, 0.42, z],
      '#e6e6e6'
    )
  }
  for (const [i, [x, z]] of (
    [
      [-3.6, -2.4],
      [-2.85, -2.9],
      [-0.2, -2.6],
      [0.25, -3.1],
      [2.8, -2.5],
      [3.5, -3],
      [-3.6, -3.5],
      [3.4, -1.7]
    ] as const
  ).entries())
    palm(s, x, z, 0.95 + (i % 3) * 0.13, i + v * 4)
  for (const x of [-3, 0, 3]) flowers(s, x, -3.5, 1.1, 0.25, 4 + x)
  tourists(
    s,
    [
      [-3.2, -1.9],
      [0.2, -1.9],
      [3.1, -2.1],
      [0.75, 0.55]
    ],
    230 + v
  )
  for (const x of [-3, 0, 3]) shine(s, x, 0.5, 1.7, '#ffe0b0', 0.8)
  return shine(s, 0, 2.5, 1.6, '#a8dcff', 0.8)
})

/** Czerwona kratownica na czterech nogach: pod spodem mieści się i tor, i przystanek */
export const tokio = variants(2, v => {
  const s = new Shape()
  const [red, white] = ['#ee5230', '#f6f3ec']
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      paving(s, a * 1.98, b * 1.98, 0.94, 0.94, 0.47, '#c9c1b3')
      s.box(a * 1.92, 0, b * 1.92, 0.78, 0.12, 0.78, '#b3aa9c', {top: '#cfc7b9'})
    }
  patch(s, 0, 0, 2.98, 4.9, '#cfc8bb', 0)
  patch(s, 0, 0, 4.9, 2.98, '#cfc8bb', 0)
  const half = (y: number): number => 0.3 + 1.95 * Math.max(0, 1 - y / 9.6) ** 1.75 - (y > 9 ? (y - 9) * 0.09 : 0)
  const leg = (y: number): number => 0.31 - y * 0.035
  s.look({neon: 0.13})
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const at = (y: number): Level => {
        const c = half(y) - leg(y) * 0.5
        return {y, p: rect(leg(y), leg(y), a * c, b * c)}
      }
      for (let k = 0; k < 5; k++) lattice(s, at(0.12 + k * 0.66), at(0.12 + (k + 1) * 0.66), 0.06, k === 3 ? white : red)
    }
  const square = (y: number): Level => ({y, p: rect(half(y) * 2, half(y) * 2)})
  const levels = [3.42, 4.05, 4.7, 5.35, 6, 6.65, 7.3, 7.95, 8.6, 9.2, 9.8]
  for (let k = 0; k < levels.length - 1; k++)
    lattice(s, square(levels[k]!), square(levels[k + 1]!), k < 4 ? 0.085 : 0.06, Math.floor(k / 2) % 2 ? white : red)
  // Łuki spinające nogi, wysoko nad drutem
  for (let side = 0; side < 4; side++) {
    const w = wallOf(0, 0, half(2.5) * 2, half(2.5) * 2, side as 0 | 1 | 2 | 3)
    const pts = Array.from({length: 9}, (_, i): Vec => {
      const t = (i / 8) * 2 - 1
      const y = 1.95 + (1 - t * t) * 1.15
      const r = half(y) * 0.99
      return [w.ox * r + w.rx * t * r * 0.93, y, w.oz * r + w.rz * t * r * 0.93]
    })
    for (let i = 0; i < 8; i++) beam(s, pts[i]!, pts[i + 1]!, 0.05, 0.07, red)
    for (const i of [2, 4, 6])
      stick(s, pts[i]!, [pts[i]![0] * (half(3.42) / half(pts[i]![1])), 3.42, pts[i]![2] * (half(3.42) / half(pts[i]![1]))], 0.022, red)
  }
  const w2 = half(3.42) * 2
  for (const e of [-1, 1]) {
    beam(s, [-w2 / 2, 3.42, (e * w2) / 2], [w2 / 2, 3.42, (e * w2) / 2], 0.09, 0.12, red)
    beam(s, [(e * w2) / 2, 3.42, -w2 / 2], [(e * w2) / 2, 3.42, w2 / 2], 0.09, 0.12, red)
  }
  s.look()
  // Główny taras: dwa piętra szkła, sklep z magnesami i szyba w podłodze
  s.box(0, 4.32, 0, 1.98, 0.09, 1.98, white, {bottom: true})
  tower(s, rect(1.86, 1.86), rect(1.92, 1.92), 4.41, 4.97, {
    glass: '#5b8aa3',
    wall: white,
    floors: 2,
    part: 0.66,
    lit: 0.9,
    pane: 0.32,
    seed: v
  })
  s.box(0, 4.97, 0, 2.02, 0.09, 2.02, white, {bottom: true, top: '#c9c4b8'})
  s.cylinder(0, 8.42, 0, 0.62, 0.07, white, {sides: 12})
  s.lathe(
    0,
    8.36,
    0,
    [
      [0.4, 0],
      [0.62, 0.06]
    ],
    '#cfcac0',
    12
  )
  tower(s, ngon(12, 0.56), ngon(12, 0.58), 8.49, 8.76, {glass: '#5b8aa3', wall: white, floors: 1, part: 0.72, lit: 1, pane: 1, seed: v})
  s.lathe(
    0,
    8.76,
    0,
    [
      [0.62, 0],
      [0.62, 0.06],
      [0.3, 0.14]
    ],
    white,
    12
  )
  s.box(0, 3.42, 0, 0.42, 1, 0.42, '#c9c4b8')
  // Antena w pasy
  for (let k = 0; k < 6; k++) s.cylinder(0, 9.8 + k * 0.42, 0, 0.13 - k * 0.012, 0.42, k % 2 ? white : red, {sides: 6})
  s.tube(
    [
      [0, 12.3, 0],
      [0, 13, 0]
    ],
    0.03,
    white,
    {sides: 5, r2: 0.01}
  )
  beacon(s, 0, 12.94, 0)
  beacon(s, 0, 9.76, 0.24)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      if (a * b > 0) bush(s, a * 2.3, b * 1.66, 0.12, 5 + a * 2 + b)
      if (a + b || v) tree(s, a * 2.25, b * 2.25, 0.55, 3 + a + b, 'owoc')
    }
  tourists(
    s,
    [
      [-2.34, 1.62],
      [2.34, -1.62]
    ],
    240 + v
  )
  return shine(s, 0, 0, 3, '#ff9a5a', 1.1)
})

/** Różowe kule nabite na beton; pod największą przejeżdża pociąg */
export const perla = floodlit(0.08, v => {
  const s = new Shape()
  const [pink, concrete] = [['#c4527f', '#b3466f', '#d2648f', '#a83d66', '#cf5a86'] as const, '#d9d4cc']
  for (const m of [-1, 1]) {
    field(s, rect(1.96, 4.94, m * 1.5, 0), 0.012, '#cfc8bb')
    s.box(m * 1.5, 0, 0, 1.5, 0.1, 3.6, '#a8b98a', {top: '#8fb653'})
  }
  patch(s, 0, 0, 1.08, 4.94, '#c3bbae', 0)
  const ball = (y: number, r: number, detail: 0 | 1): void => {
    s.as({gloss: 0.7, neon: 0.16}, q => q.ico(0, y, 0, r, pink, {detail}))
  }
  // Cztery słupy po bokach toru i skośne podpory
  for (const m of [-1, 1]) {
    for (const e of [-1, 1]) {
      s.cylinder(m * 0.78, 0, e * 0.48, 0.21, 9.2, concrete, {sides: 10, r2: 0.17})
      beam(s, [m * 2.05, 0.14, e * 1.7], [m * 0.72, 3.1, e * 0.42], 0.26, 0.26, shade(concrete, 0.95))
      s.box(m * 2.05, 0, e * 1.7, 0.5, 0.2, 0.5, '#b3aa9c')
      lit(s, q => q.box(m * 0.78, 1.35, e * 0.48, 0.45, 0.04, 0.45, '#ff9ac0', {bottom: true}), 0.5)
    }
    // Okrągły pawilon wejściowy na każdej połowie
    s.cylinder(m * 1.52, 0.1, 0, 0.46, 0.4, '#e6e1d8', {sides: 12})
    s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(m * 1.52, 0.18, 0, 0.475, 0.2, '#7fa9ba', {sides: 12, glow: 1}))
    s.lathe(
      m * 1.52,
      0.5,
      0,
      [
        [0.56, 0],
        [0.4, 0.09],
        [0, 0.16]
      ],
      pink[0],
      12
    )
  }
  ball(3.55, 1.22, 1)
  s.cylinder(0, 3.34, 0, 1.27, 0.14, '#e6e1d8', {sides: 18})
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(0, 3.48, 0, 1.225, 0.16, '#5b7f98', {sides: 18, glow: 1}))
  s.cylinder(0, 3.64, 0, 1.25, 0.05, '#e6e1d8', {sides: 18})
  // Pięć pokoików hotelowych nanizanych między słupami
  for (let i = 0; i < 4; i++) {
    const y = 5.45 + i * 0.82
    ball(y, 0.33, 1)
    for (const m of [-1, 1]) beam(s, [m * 0.78, y - 0.02, m * 0.48], [-m * 0.78, y - 0.02, -m * 0.48], 0.07, 0.07, '#c3bdb3')
    for (const e of [-1, 1]) beam(s, [-0.78, y + 0.4, e * 0.48], [0.78, y + 0.4, e * 0.48], 0.09, 0.09, '#c3bdb3')
  }
  ball(9.35, 0.98, 1)
  s.cylinder(0, 9.14, 0, 1.03, 0.12, '#e6e1d8', {sides: 16})
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(0, 9.26, 0, 0.99, 0.15, '#5b7f98', {sides: 16, glow: 1}))
  s.cylinder(0, 10.2, 0, 0.27, 1.7, concrete, {sides: 10, r2: 0.2})
  s.cylinder(0, 11.7, 0, 0.36, 0.08, '#e6e1d8', {sides: 10})
  ball(12.15, 0.42, 1)
  s.lathe(
    0,
    12.45,
    0,
    [
      [0.2, 0],
      [0.14, 0.9],
      [0.09, 0.95],
      [0.075, 2.1],
      [0.04, 2.15],
      [0.012, 3.9]
    ],
    [concrete, '#c4527f', concrete, '#c4527f', concrete],
    8
  )
  for (const y of [13.4, 14.6]) beacon(s, 0, y, 0.1)
  beacon(s, 0, 16.3, 0)
  for (const m of [-1, 1])
    for (const e of [-1, 1]) {
      tree(s, m * 1.55, e * 2.1, 0.72, 4 + m + e * 2 + v)
      bush(s, m * 0.95, e * 2.1, 0.14, 6 + e)
    }
  tourists(
    s,
    [
      [-1.1, 1.15],
      [1.15, 1.2],
      [1.5, 0.85],
      [-1.7, -1]
    ],
    250 + v,
    0.1
  )
  for (const m of [-1, 1]) shine(s, m * 1.6, 0, 1.9, '#ff9ac0', 0.9)
  return s
})

/** Proste pręty, a wieża i tak skręcona: dlatego nie ma ani jednego kantu */
export const kanton = floodlit(0.05, v => {
  const s = new Shape()
  paving(s, 0, 0, 3.94, 3.94, 0.66, '#cdc6ba')
  const [H, n, twist] = [15.1, 18, 1.95]
  const at = (i: number, t: number): Vec => {
    const a = (i / n) * Math.PI * 2
    const low = [1.42 * Math.cos(a), 1.12 * Math.sin(a)] as const
    const [x, z] = [0.98 * Math.cos(a + twist), 0.76 * Math.sin(a + twist)]
    // Górny pierścień leży na skos, jak kapelusz na bakier
    const y = H + x * 0.42
    return [low[0] + (x - low[0]) * t, 0.05 + (y - 0.05) * t, low[1] + (z - low[1]) * t]
  }
  const steel = '#e3e6e8'
  const parts = 7
  const neon = v
    ? ['#4aa8ff', '#5f7dff', '#8f5fff', '#c45fe8', '#ff5fb0', '#ff7a7a', '#ffb05f']
    : ['#ff5f7a', '#ff8f4a', '#ffd04a', '#7fe06a', '#4ad0c0', '#4aa0ff', '#8a6aff']
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < parts; k++) {
      beam(s, at(i, k / parts), at(i, (k + 1) / parts), 0.075, 0.075, steel)
      // Pasek diod po zewnętrznej stronie każdego pręta
      const [a, b] = [at(i, k / parts), at(i, (k + 1) / parts)]
      const out = (p: Vec): Vec => {
        const l = Math.hypot(p[0], p[2])
        return [p[0] * (1 + 0.045 / l), p[1], p[2] * (1 + 0.045 / l)]
      }
      lit(s, q => stick(q, out(a), out(b), 0.02, neon[k]!), 0.55)
    }
  }
  const rings = 17
  for (let r = 1; r <= rings; r++)
    for (let i = 0; i < n; i++) {
      const bend = (j: number): number => Math.min(1, r / rings + 0.012 * Math.cos((j / n) * Math.PI * 2))
      if (r === rings) beam(s, at(i, 1), at((i + 1) % n, 1), 0.09, 0.14, steel)
      else stick(s, at(i, bend(i)), at((i + 1) % n, bend(i + 1)), 0.022, '#c3c9cd')
    }
  // Rdzeń z windami i pięć brył z piętrami
  s.cylinder(0, 0, 0, 0.24, H, '#b9bfc3', {sides: 8})
  for (const [y0, y1, r] of [
    [0.1, 1.5, 0.95],
    [3.4, 4.6, 0.68],
    [7.2, 8.1, 0.5],
    [9.6, 10.8, 0.46],
    [13, 15, 0.56]
  ] as const) {
    const p = ngon(10, r, 0.3)
    tower(s, p, p, y0, y1, {
      glass: '#6fa3bd',
      wall: '#dfe4e6',
      floors: Math.round((y1 - y0) / 0.3),
      part: 0.6,
      lit: 0.6,
      pane: 1,
      seed: Math.round(y0) + v
    })
    s.prism(p, y1, 0.05, '#dfe4e6')
    s.prism([...p].reverse(), y0, 0, '#9aa1a5')
  }
  // Taras na skos z gondolami, które jeżdżą po krawędzi
  const rim = Array.from({length: n}, (_, i) => at(i, 1))
  for (let i = 0; i < n; i++)
    s.tri(rim[(i + 1) % n]!, rim[i]!, [0, H, 0], '#cfd5d8').tri(rim[i]!, rim[(i + 1) % n]!, [0, H - 0.02, 0], '#9aa1a5')
  for (let i = 0; i < n; i += 3) {
    const [x, y, z] = rim[i]!
    lit(s, q => q.ico(x, y + 0.11, z, 0.08, '#e8f6ff'), 0.4)
  }
  for (let k = 0; k < 4; k++) {
    const p = (y: number, r: number): Level => ({y, p: ngon(4, r, 0.4)})
    lattice(s, p(H + k * 0.55, 0.26 - k * 0.045), p(H + (k + 1) * 0.55, 0.26 - (k + 1) * 0.045), 0.04, k % 2 ? '#ffffff' : '#d8452f')
  }
  s.tube(
    [
      [0, H + 2.2, 0],
      [0, 19.4, 0]
    ],
    0.06,
    '#e3e6e8',
    {sides: 5, r2: 0.012}
  )
  beacon(s, 0, H + 2.2, 0.08)
  beacon(s, 0, 19.34, 0)
  s.cylinder(0, 0, 0, 1.5, 0.12, '#b9b1a4', {sides: 20, top: '#dcd5c8'})
  for (const [i, [a, b]] of (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const
  ).entries()) {
    lawn(s, a * 1.6, b * 1.6, 0.62, 0.62)
    palm(s, a * 1.62, b * 1.62, 0.8 + (i % 2) * 0.14, i + 3 + v)
  }
  tourists(
    s,
    [
      [0.25, 1.75],
      [-0.5, 1.8],
      [1.75, 0.2]
    ],
    260 + v
  )
  shine(s, 0, 0, 2.8, neon[1]!, 1)
  return s
})

/** Goryl na szczycie; `banana` to jego wypłata */
function gorilla(s: Shape, x: number, y: number, z: number, turn: number, banana: boolean): void {
  const g = new Shape()
  const [fur, skin] = ['#3a3436', '#7a665c']
  g.ico(0, 0.3, 0, 0.24, [fur, '#443d3f', '#322d2f'], {detail: 1, squash: 1.15, jag: 0.06, seed: 3})
  g.ico(0, 0.63, 0.05, 0.145, fur, {detail: 1, squash: 1.1})
  g.box(0, 0.55, 0.14, 0.15, 0.11, 0.08, skin, {taper: 0.8})
  for (const m of [-1, 1]) {
    g.box(m * 0.045, 0.665, 0.165, 0.028, 0.028, 0.02, '#ffffff').box(m * 0.045, 0.668, 0.176, 0.012, 0.018, 0.014, '#1d1d22')
    g.tube(
      [
        [m * 0.1, 0.14, 0.02],
        [m * 0.26, 0.05, -0.02],
        [m * 0.18, -0.12, -0.12]
      ],
      0.075,
      fur,
      {sides: 5}
    )
  }
  // Jedną łapą trzyma iglicę, drugą macha do helikoptera
  g.tube(
    [
      [-0.18, 0.44, 0],
      [-0.32, 0.36, -0.16],
      [-0.12, 0.5, -0.32]
    ],
    0.065,
    fur,
    {sides: 5}
  )
  g.tube(
    [
      [0.18, 0.44, 0],
      [0.36, 0.58, 0.06],
      [0.42, 0.88, 0.08]
    ],
    0.065,
    fur,
    {sides: 5}
  )
  g.box(0.42, 0.86, 0.08, 0.12, 0.1, 0.1, skin)
  if (banana)
    g.tube(
      [
        [0.34, 0.95, 0.1],
        [0.42, 1.03, 0.1],
        [0.53, 1.03, 0.1]
      ],
      0.03,
      '#f2c72e',
      {sides: 5}
    )
  s.add(g, x, y, z, turn)
}

export const empir = floodlit(0.07, v => {
  const s = new Shape()
  const [lime, glass, metal] = ['#d5cab4', '#5f7482', '#aab1b6']
  paving(s, 0, 0, 3.94, 3.94, 0.56, '#c9c2b5')
  const skin = {glass, wall: lime, part: 0.5, lit: 0.55, pane: 0.3, ribs: '#e3d9c4', rib: 0.075, seed: 50 + v}
  const cz = -0.15
  const block = (w: number, d: number, y0: number, y1: number, cap = true, x = 0): void => {
    const p = rect(w, d, x, cz)
    tower(s, p, p, y0, y1, {...skin, floors: Math.max(1, Math.round((y1 - y0) / 0.42))})
    if (cap) s.box(x, y1, cz, w + 0.05, 0.07, d + 0.05, '#e3d9c4', {bottom: true, top: '#a59c8b'})
  }
  block(3.3, 2.5, 0, 1.05)
  block(2.75, 2.05, 1.05, 2.75)
  block(2.4, 1.75, 2.75, 3.9)
  // Trzon z niższymi ramionami po bokach
  block(1.55, 1.42, 3.9, 11.1)
  block(2.05, 1.12, 3.9, 9.9)
  block(1.35, 1.2, 11.1, 11.9)
  block(1.1, 0.95, 11.9, 12.5)
  // Korona świeci w kolorach święta, którego akurat nikt nie pamięta
  const glow = v ? ['#ff6a5a', '#ffffff', '#5f8aff'] : ['#ffe2a0', '#ffd070', '#ffe2a0']
  lit(
    s,
    q => {
      q.box(0, 11.18, cz, 1.39, 0.05, 1.24, glow[0]!, {bottom: true})
      q.box(0, 11.98, cz, 1.14, 0.05, 0.99, glow[1]!, {bottom: true})
    },
    0.7
  )
  // Maszt dla sterowców: cztery skrzydła, walec i kopułka
  s.box(0, 12.57, cz, 0.72, 0.28, 0.72, metal)
  for (const k of [0, 1]) s.box(0, 12.85, cz, k ? 0.62 : 0.11, 0.85, k ? 0.11 : 0.62, '#cfd5d8', {taper: k ? 0.5 : 1, taperZ: k ? 1 : 0.5})
  s.cylinder(0, 12.85, cz, 0.2, 1.05, metal, {sides: 10})
  for (let i = 0; i < 4; i++) lit(s, q => q.cylinder(0, 13 + i * 0.22, cz, 0.215, 0.08, glow[2]!, {sides: 10}), 0.6)
  s.lathe(
    0,
    13.9,
    cz,
    [
      [0.25, 0],
      [0.24, 0.1],
      [0.14, 0.24],
      [0.06, 0.3],
      [0.055, 0.9],
      [0.02, 0.95],
      [0.01, 1.4]
    ],
    ['#dfe4e6', metal, '#dfe4e6', metal, '#dfe4e6'],
    8
  )
  beacon(s, 0, 15.28, cz, 0.05)
  gorilla(s, v ? 0.12 : -0.12, 12.75, cz + 0.55, v ? 0.35 : -0.35, v === 1)
  // Wejście na trzy kondygnacje i markizy
  const f = wall(0, cz + 1.25, 0)
  slab(s, f, 0, 0, 0.72, 1.12, 0.08, '#e3d9c4')
  s.as({gloss: 0.7, season: 'czysty'}, q => plate(q, f, 0, 0.42, 0.42, 0.6, '#8fa9b8', 0.09, 1))
  s.as({gloss: 0.7, season: 'czysty'}, q => plate(q, f, 0, 0.02, 0.5, 0.32, '#c9a24a', 0.09, 1))
  for (const m of [-1, 1]) slab(s, f, m * 1.02, 0.36, 0.8, 0.04, 0.17, '#a5352b')
  // Żółte taksówki, obie zajęte
  for (const [x, z] of [
    [-1.1, 1.62],
    [0.85, 1.72]
  ] as const) {
    s.bevel(x, 0.05, z, 0.5, 0.1, 0.23, '#f2bd1d', {r: 0.03, bottom: true}).box(x - 0.02, 0.15, z, 0.28, 0.09, 0.19, '#f2bd1d', {
      taper: 0.8
    })
    s.box(x - 0.02, 0.17, z, 0.29, 0.05, 0.16, '#3a4a58', {taper: 0.9}).box(x - 0.02, 0.24, z, 0.07, 0.03, 0.05, '#ffffff', {glow: 1})
    for (const a of [-0.15, 0.15]) s.box(x + a, 0.01, z, 0.1, 0.09, 0.24, '#26262e')
  }
  for (const [x, z] of [
    [-1.75, 1.4],
    [1.78, 1.35],
    [-1.78, -1.7],
    [1.78, -1.7]
  ] as const)
    tree(s, x, z, 0.62, 6 + Math.round(x * 2 + z) + v)
  tourists(
    s,
    [
      [-0.35, 1.45],
      [0.3, 1.5],
      [1.55, 0.95],
      [-1.75, 0.4]
    ],
    270 + v
  )
  return shine(s, 0, 1, 2.2, '#ffd9a0', 0.9)
})

/** Stalowe łuki jedne na drugich, a w nich trójkątne okna: z daleka wygląda jak piła tarczowa */
export const krajzler = floodlit(0.08, v => {
  const s = new Shape()
  const [brick, dark, steel, glass] = ['#dcdad2', '#8f949b', '#d3dade', '#566a78']
  paving(s, 0, 0, 2.94, 2.94, 0.58, '#c9c2b5')
  const skin = {glass, wall: brick, part: 0.5, lit: 0.5, pane: 0.24, ribs: '#efede6', rib: 0.07, seed: 60 + v}
  const block = (w: number, y0: number, y1: number): void => {
    tower(s, rect(w, w), rect(w, w), y0, y1, {...skin, floors: Math.max(1, Math.round((y1 - y0) / 0.42))})
    s.box(0, y1, 0, w + 0.05, 0.07, w + 0.05, dark, {bottom: true, top: '#a5a196'})
  }
  block(2.6, 0, 1.45)
  block(2.2, 1.45, 2.6)
  block(1.85, 2.6, 3.5)
  block(1.42, 3.5, 9.15)
  // Orły na narożnikach i fryz z kół samochodowych
  for (const y of [9])
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const) {
      s.as({gloss: 0.8}, q => {
        beam(q, [a * 0.68, y, b * 0.68], [a * 0.98, y + 0.05, b * 0.98], 0.12, 0.12, steel, {tip: 0.35, caps: true})
        for (const m of [-1, 1])
          q.tri(
            [a * 0.72, y + 0.08, b * 0.72],
            [a * 0.72 + m * b * 0.2, y + 0.04, b * 0.72 - m * a * 0.2],
            [a * 0.86, y + 0.22, b * 0.86],
            steel
          )
      })
    }
  for (const side of [0, 1, 2, 3] as const)
    for (let i = 0; i < 6; i++) plate(s, wallOf(0, 0, 1.42, 1.42, side), -0.55 + i * 0.22, 5.4, 0.13, 0.13, dark, 0.02)
  // Korona: krzyżujące się łuki, coraz węższe i coraz wyżej
  s.look({gloss: 0.9})
  const tiers = 6
  for (let k = 0; k < tiers; k++) {
    const w = 1.42 * (1 - k * 0.138)
    const y0 = 9.2 + k * 0.4
    const rise = w * 0.72
    const N = 10
    const p = (i: number): Pt => [Math.cos(Math.PI * (1 - i / N)) * (w / 2), Math.sin((Math.PI * i) / N) * rise]
    for (const turn of [0, 1]) {
      const at = (i: number, z: number): Vec => {
        const [x, y] = p(i)
        return turn ? [z, y0 + y, -x] : [x, y0 + y, z]
      }
      for (let i = 0; i < N; i++) {
        s.quad(at(i, w / 2), at(i + 1, w / 2), at(i + 1, -w / 2), at(i, -w / 2), i % 2 ? steel : shade(steel, 0.93))
        for (const e of [1, -1]) {
          const mid: Vec = turn ? [(e * w) / 2, y0, 0] : [0, y0, (e * w) / 2]
          const [a, b] = e > 0 ? [at(i + 1, w / 2), at(i, w / 2)] : [at(i, -w / 2), at(i + 1, -w / 2)]
          s.tri(mid, a, b, shade(steel, 0.9 + (i % 2) * 0.08))
        }
      }
    }
    // Trójkątne okienka wzdłuż łuku świecą całą noc
    s.as({gloss: 0, neon: 0.75, season: 'czysty'}, q => {
      for (const side of [0, 1, 2, 3] as const) {
        const f = wallOf(0, 0, w, w, side)
        const m = k < 5 ? 7 : 3
        for (let i = 0; i < m; i++) {
          const a = Math.PI * (1 - (i + 0.5) / m)
          const [c, d] = [Math.cos(a), Math.sin(a)]
          const tip: Pt = [c * w * 0.46, d * rise * 0.92]
          const base: Pt = [c * w * 0.35, d * rise * 0.66]
          const [ux, uy] = [-d * 0.05, c * 0.05]
          const on = (x: number, y: number): Vec => [f.x + f.rx * x + f.ox * 0.012, y0 + y, f.z + f.rz * x + f.oz * 0.012]
          q.tri(on(base[0] + ux, base[1] + uy), on(base[0] - ux, base[1] - uy), on(...tip), '#ffe9b0')
        }
      }
    })
  }
  s.lathe(
    0,
    11.65,
    0,
    [
      [0.3, 0],
      [0.13, 0.42],
      [0.06, 0.85],
      [0.012, 1.5]
    ],
    [steel, shade(steel, 0.9), steel],
    8
  )
  s.look()
  beacon(s, 0, 13.1, 0, 0.04)
  const f = wall(0, 1.3, 0)
  slab(s, f, 0, 0, 0.62, 0.95, 0.06, '#3a3a40')
  s.as({gloss: 0.8, season: 'czysty'}, q => {
    niche(q, wall(0, 1.36, 0), {a: 0, wide: 0.44, spring: 0.55, rise: 0.24, kind: 'ostry'}, 0, '#c98a3a', 0.008, 1)
  })
  for (const m of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      s.as({gloss: 0.7, season: 'czysty'}, q => plate(q, f, m * (0.6 + i * 0.42), 0.06, 0.32, 0.32, '#8fa9b8', 0.012, 1))
    slab(s, f, m * 0.82, 0.41, 0.9, 0.035, 0.13, '#2f6f6a')
  }
  tourists(
    s,
    [
      [-0.45, 1.42],
      [0.6, 1.44],
      [1.42, 0.6]
    ],
    280 + v
  )
  return shine(s, 0, 1.1, 1.9, '#ffd9a0', 0.9)
})

/** Spodek na trzech wygiętych nogach */
export const szpilka = variants(2, v => {
  const s = new Shape()
  const [white, core, amber] = ['#f3f3ee', '#c9cdcb', '#f0a03a']
  paving(s, 0, 0, 2.94, 2.94, 0.58, '#cfc8bb')
  s.cylinder(0, 0, 0, 1.02, 0.36, '#dcd8cf', {sides: 18, top: '#b9c0be'})
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(0, 0.07, 0, 1.035, 0.22, '#6f9bb0', {sides: 18, glow: 1}))
  s.lathe(
    0,
    0.36,
    0,
    [
      [1.14, 0],
      [1.1, 0.06],
      [0.5, 0.14]
    ],
    white,
    18
  )
  s.box(0, 0.2, 0, 0.32, 7, 0.32, core)
  for (const side of [0, 1, 2, 3] as const)
    for (let i = 0; i < 11; i++) plate(s, wallOf(0, 0, 0.32, 0.32, side), 0, 0.8 + i * 0.58, 0.12, 0.34, '#5f8296', 0.01, i % 3 ? 1 : 0)
  const spread = (t: number): number => (t < 0.62 ? 0.3 + 0.86 * ((0.62 - t) / 0.62) ** 1.7 : 0.3 + 0.62 * ((t - 0.62) / 0.38) ** 1.8)
  flood(
    s,
    q => {
      for (let k = 0; k < 3; k++) {
        const a = Math.PI / 2 + (k * Math.PI * 2) / 3
        const [c, d] = [Math.cos(a), Math.sin(a)]
        for (const m of [-1, 1]) {
          const p = (t: number): Vec => {
            const r = spread(t)
            const side = m * (0.055 + 0.1 * (1 - t))
            return [c * r - d * side, t * 7, d * r + c * side]
          }
          for (let i = 0; i < 12; i++) beam(q, p(i / 12), p((i + 1) / 12), 0.085, 0.085, white)
          for (let i = 2; i < 12; i += 2)
            if (m > 0) {
              const [x, y, z] = p(i / 12)
              beam(
                q,
                [x, y, z],
                [x + d * 2 * m * (0.055 + 0.1 * (1 - i / 12)), y, z - c * 2 * m * (0.055 + 0.1 * (1 - i / 12))],
                0.05,
                0.05,
                white
              )
              stick(q, [c * spread(i / 12), y, d * spread(i / 12)], [c * 0.15, y, d * 0.15], 0.025, white)
            }
        }
      }
      // Taras w jednej trzeciej wysokości
      q.cylinder(0, 2.3, 0, 0.55, 0.08, white, {sides: 14})
      q.lathe(
        0,
        2.24,
        0,
        [
          [0.4, 0],
          [0.55, 0.06]
        ],
        '#c3c7c4',
        14
      )
      // Spodek: aureola z żeber, obrotowa restauracja i płaski dach
      q.lathe(
        0,
        6.72,
        0,
        [
          [0.34, 0],
          [0.92, 0.26]
        ],
        '#c3c7c4',
        24
      )
      q.cylinder(0, 6.98, 0, 1.0, 0.07, white, {sides: 24})
      for (const [x, z] of ngon(24, 1)) beam(q, [x * 0.95, 7, z * 0.95], [x * 1.34, 7.1, z * 1.34], 0.04, 0.035, white)
      q.lathe(
        0,
        7.06,
        0,
        [
          [1.3, 0],
          [1.4, 0.03],
          [1.4, 0.07],
          [1.3, 0.1]
        ],
        white,
        24
      )
      q.lathe(
        0,
        7.16,
        0,
        [
          [1.3, 0],
          [1.3, -0.1]
        ],
        white,
        24
      )
      q.lathe(
        0,
        7.32,
        0,
        [
          [0.8, 0],
          [1.13, 0.02],
          [1.16, 0.06],
          [0.72, 0.16],
          [0.42, 0.3],
          [0.4, 0.46]
        ],
        [white, white, amber, '#e8933a', white],
        24
      )
    },
    0.12
  )
  tower(s, ngon(24, 0.93), ngon(24, 1.02), 7.05, 7.33, {glass: '#5b8aa3', wall: white, floors: 1, part: 0.76, lit: 1, pane: 1, seed: v})
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(0, 7.66, 0, 0.43, 0.13, '#5b8aa3', {sides: 14, glow: 1}))
  s.lathe(
    0,
    7.79,
    0,
    [
      [0.5, 0],
      [0.42, 0.06],
      [0.14, 0.16],
      [0.07, 0.5],
      [0.012, 1.02]
    ],
    [white, white, core, white],
    12
  )
  beacon(s, 0, 8.76, 0)
  lit(
    s,
    q => {
      for (const [x, z] of ngon(12, 1.41, 0.13)) q.box(x, 7.09, z, 0.035, 0.035, 0.035, '#ffe2a0')
    },
    0.8
  )
  for (const [i, [x, z]] of (
    [
      [-1.2, 1.15],
      [1.22, 1.05],
      [-1.2, -1.15],
      [1.2, -1.2]
    ] as const
  ).entries())
    tree(s, x, z, 0.72 + (i % 2) * 0.1, i + 4 + v, i % 2 ? 'swierk' : 'kula')
  slab(s, wall(0, 1.02, 0), 0, 0, 0.44, 0.34, 0.16, white)
  s.as({gloss: 0.8, season: 'czysty'}, q => plate(q, wall(0, 1.18, 0), 0, 0.02, 0.34, 0.27, '#8fb6c4', 0.008, 1))
  tourists(
    s,
    [
      [-0.5, 1.3],
      [0.45, 1.38],
      [1.35, 0.1]
    ],
    290 + v
  )
  return shine(s, 0, 0.6, 2, '#ffe0b0', 0.9)
})

/** Betonowa świeca z obwarzankiem; im wyżej, tym drożej */
export const cenowa = floodlit(0.07, v => {
  const s = new Shape()
  const [concrete, pale, dark] = ['#c9c5bc', '#dcd8cf', '#4d5a66']
  paving(s, 0, 0, 3.94, 3.94, 0.66, '#cbc4b7')
  // Trójnóg: przekrój gwiazdy, który ku górze zwęża się do sześciokąta
  const star = (y: number): Level => {
    const t = Math.min(1, y / 11.6)
    const arm = 0.27 + 1.18 * (1 - t) ** 2.4
    const waist = 0.24 + 0.2 * (1 - t) ** 2
    const p: Pt[] = []
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 3
      const w = 0.12 / arm
      p.push([Math.cos(a - w) * arm, -Math.sin(a - w) * arm], [Math.cos(a + w) * arm, -Math.sin(a + w) * arm])
      const b = a + Math.PI / 3
      p.push([Math.cos(b) * waist, -Math.sin(b) * waist])
    }
    return {y, p}
  }
  flood(s, q => loft(q, [0, 1, 2, 3, 4.2, 5.6, 7.2, 9, 11.6].map(star), (_, i) => (i % 3 ? shade(concrete, 0.97) : pale)), 0.07)
  // Windy ze szklaną ścianą: nocą jadą światła
  const neon = v ? '#5f9aff' : '#ff5a4a'
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 3 + Math.PI / 3
    const dir: Pt = [Math.cos(a), -Math.sin(a)]
    lit(
      s,
      q => {
        for (let i = 0; i < 12; i++) {
          const y = 0.6 + i * 0.92
          const p = (yy: number): Vec => {
            const l = star(yy).p[2]!
            const r = Math.hypot(l[0], l[1]) + 0.025
            return [dir[0] * r, yy, dir[1] * r]
          }
          beam(q, p(y), p(y + 0.74), 0.07, 0.03, i % 4 === v ? '#ffffff' : neon)
        }
      },
      0.5
    )
  }
  // Obwarzanek z tarasem, restauracją i szklaną podłogą
  s.lathe(
    0,
    11.35,
    0,
    [
      [0.34, 0],
      [0.62, 0.22],
      [0.92, 0.3]
    ],
    '#b3afa6',
    20
  )
  s.as({neon: 0.12}, q =>
    q.lathe(
      0,
      11.62,
      0,
      [
        [0.86, 0],
        [1.02, 0.08],
        [1.05, 0.2],
        [0.96, 0.32],
        [0.86, 0.36]
      ],
      '#f7f7f4',
      20
    )
  )
  tower(s, ngon(20, 0.92), ngon(20, 0.98), 11.98, 12.38, {glass: dark, wall: '#eceae4', floors: 2, part: 0.62, lit: 0.9, pane: 1, seed: v})
  s.lathe(
    0,
    12.38,
    0,
    [
      [1.04, 0],
      [1.04, 0.07],
      [0.74, 0.12],
      [0.72, 0.34],
      [0.4, 0.42],
      [0.36, 0.7]
    ],
    ['#eceae4', '#c9c5bc', '#eceae4', '#c9c5bc', concrete],
    20
  )
  lit(s, q => q.cylinder(0, 12.44, 0, 1.055, 0.035, neon, {sides: 20}), 0.9)
  s.cylinder(0, 12.9, 0, 0.27, 2.1, concrete, {sides: 8, r2: 0.2})
  s.lathe(
    0,
    14.85,
    0,
    [
      [0.2, 0],
      [0.42, 0.14],
      [0.44, 0.34],
      [0.3, 0.46],
      [0.16, 0.5]
    ],
    ['#c9c5bc', '#f0eee8', '#dcd8cf', '#c9c5bc'],
    14
  )
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(0, 15.02, 0, 0.445, 0.12, dark, {sides: 14, glow: 1}))
  for (let k = 0; k < 7; k++) s.cylinder(0, 15.3 + k * 0.36, 0, 0.135 - k * 0.014, 0.36, k % 2 ? '#d8452f' : '#f3f1ea', {sides: 7})
  s.tube(
    [
      [0, 17.8, 0],
      [0, 18.3, 0]
    ],
    0.025,
    '#f3f1ea',
    {sides: 4, r2: 0.01}
  )
  beacon(s, 0, 18.24, 0, 0.05)
  beacon(s, 0, 15.36, 0.12, 0.05)
  // Kasy na dole
  s.cylinder(0, 0, 1.15, 0.62, 0.42, '#dcd8cf', {sides: 14, top: '#b9c0be'})
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(0, 0.07, 1.15, 0.635, 0.24, '#6f9bb0', {sides: 14, glow: 1}))
  s.lathe(
    0,
    0.42,
    1.15,
    [
      [0.7, 0],
      [0.66, 0.05],
      [0, 0.14]
    ],
    '#f3f1ea',
    14
  )
  // Metka wisi na wieży, bo wszystko ma swoją cenę
  const tag = wall(-1.25, 1.6, 0.25)
  s.box(-1.25, 0, 1.57, 0.03, 0.42, 0.03, '#6f4a2c')
  slab(s, tag, 0, 0.36, 0.72, 0.34, 0.03, '#f2c21a')
  letters(s, tag, '-5%', 0, 0.53, 0.19, '#c0322a', {out: 0.036, bold: 1.5})
  for (const [i, [x, z]] of (
    [
      [-1.6, -1.55],
      [1.6, -1.6],
      [1.65, 1.5],
      [-1.7, 0.5],
      [1.7, 0.1]
    ] as const
  ).entries())
    tree(s, x, z, 0.7 + (i % 3) * 0.1, i + 8 + v, i % 2 ? 'swierk' : 'kula')
  columns(s, [0.95, 1.75], [1.35, 1.75], 2, 0, 0.3, 0.015, dark, {sides: 4})
  tourists(
    s,
    [
      [-0.6, 1.75],
      [0.8, 1.6],
      [-1.65, 1.35],
      [0.2, 1.88]
    ],
    300 + v
  )
  shine(s, 0, 1, 2, '#ffe0b0', 0.8)
  return shine(s, 0, -0.6, 1.8, neon, 0.6)
})
