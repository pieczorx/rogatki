import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {chassis, dataPlate, FLOOR, KUBLY, tubOf} from './freight.ts'
import {write} from './letters.ts'
import {paintLook, type Part} from './livery.ts'
import {
  against,
  beam,
  bogie,
  both,
  buffers,
  circle,
  DARK,
  fan,
  flat,
  frame,
  FRAME,
  headlight,
  IRON,
  ladder,
  pane,
  RED,
  rim,
  slat,
  STEEL,
  turned
} from './parts.ts'

// Wagony towarowe z wersji 0.5. Każdy ma inną sylwetkę, żeby w długim składzie było widać, co jedzie.

/** Dwie wanny na kozłach: przechylają się na bok i po robocie */
function koleba(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.3})
  const {c} = p
  chassis(s, p, c.accent)
  const t = tubOf(p.v)
  const dol = 0.095
  const inside = shade(c.body, 0.5)
  for (const cx of KUBLY) {
    const [x0, x1] = [cx - 0.215, cx + 0.215]
    // Przekrój w literę V z płaskim dnem
    both(side => {
      const at = (x: number, y: number, z: number): Vec => [x, y, side * z]
      const out = [at(x0, t.y0, dol), at(x1, t.y0, dol), at(x1, t.y1, t.z), at(x0, t.y1, t.z)] as const
      const inn = out.map(([x, y, z]): Vec => [x, y + 0.012, z - side * 0.016]) as [Vec, Vec, Vec, Vec]
      if (side > 0) s.quad(out[0], out[1], out[2], out[3], c.body).quad(inn[1], inn[0], inn[3], inn[2], inside)
      else s.quad(out[1], out[0], out[3], out[2], c.body).quad(inn[0], inn[1], inn[2], inn[3], inside)
      s.box(cx, t.y1 - 0.01, side * (t.z + 0.002), 0.46, 0.022, 0.024, shade(c.body, 1.25), {bottom: true})
      // Żebro w połowie i zaczep, na którym wanna leży na koźle
      s.drobne(() => {
        for (const x of [cx - 0.13, cx, cx + 0.13])
          beam(s, at(x, t.y0 + 0.02, dol + 0.01), at(x, t.y1 - 0.01, t.z + 0.006), 0.018, shade(c.body, 1.15), 4)
      })
    })
    s.quad([x0, t.y0, -dol], [x1, t.y0, -dol], [x1, t.y0, dol], [x0, t.y0, dol], shade(c.body, 0.6))
    s.quad([x0, t.y0 + 0.014, dol], [x1, t.y0 + 0.014, dol], [x1, t.y0 + 0.014, -dol], [x0, t.y0 + 0.014, -dol], '#39322e')
    for (const end of [1, -1] as const) {
      const x = end > 0 ? x1 : x0
      const szczyt: Vec[] = [
        [x, t.y0, end * dol],
        [x, t.y0, -end * dol],
        [x, t.y1, -end * t.z],
        [x, t.y1, end * t.z]
      ]
      fan(s, szczyt, shade(c.body, 0.92))
      fan(s, szczyt.map(([a, b, z]): Vec => [a - end * 0.014, b, z * 0.95]).toReversed(), inside)
      s.box(x, t.y1 - 0.01, 0, 0.024, 0.022, t.z * 2 + 0.02, shade(c.body, 1.25), {bottom: true})
      // Kozioł i czop obrotu
      both(side => beam(s, [x + end * 0.018, 0.165, side * 0.15], [x + end * 0.018, 0.33, side * 0.02], 0.026, c.accent, 4))
      s.barrel(x + end * 0.014, 0.335, 0, 0.032, 0.036, STEEL, {sides: 8, cap: '#5b6069'})
    }
  }
  s.box(0, FLOOR - 0.012, 0, 2 * p.h - 0.14, 0.02, 0.4, FRAME, {top: '#5b6069', bottom: true})
  dataPlate(s, p.h - 0.16, 0.145, 0.2, c.accent)
  return s
}

/** Same kłonice i ławy: bez towaru wygląda jak szkielet ryby */
function klonice(p: Part): Bryla {
  const s = new Bryla()
  s.look({gloss: 0.3, season: 'czysty'})
  const {c} = p
  chassis(s, p, c.body)
  const l = p.h - 0.07
  s.box(0, FLOOR - 0.028, 0, 2 * l, 0.034, 0.2, c.body, {top: shade(c.body, 1.25), bottom: true})
  for (let i = 0; i < 6; i++) {
    const x = -l + 0.1 + (i * (2 * l - 0.2)) / 5
    s.box(x, FLOOR - 0.012, 0, 0.06, 0.034, 0.47, shade(c.body, 1.1), {top: '#a8b0a4', bottom: true})
    both(side => {
      const z = side * 0.224
      beam(s, [x, FLOOR + 0.01, z], [x, 0.61, side * 0.236], 0.034, c.roof, 4)
      s.box(x, 0.6, side * 0.236, 0.034, 0.02, 0.034, RED)
      s.drobne(() => beam(s, [x + 0.05, FLOOR + 0.02, z * 0.98], [x, 0.3, z], 0.014, shade(c.body, 1.3)))
    })
  }
  // Szczyty z siatki, żeby żadna kłoda nie weszła do sąsiada
  for (const end of [1, -1] as const) {
    const x = end * (l - 0.012)
    both(side => beam(s, [x, FLOOR, side * 0.21], [x, 0.56, side * 0.21], 0.03, c.body, 4))
    for (const y of [0.24, 0.4, 0.55]) s.box(x, y, 0, 0.022, 0.024, 0.43, c.body, {bottom: true, top: shade(c.body, 1.3)})
    s.drobne(() => {
      for (const z of [-0.12, -0.04, 0.04, 0.12]) beam(s, [x, FLOOR, z], [x, 0.55, z], 0.011, STEEL)
    })
  }
  dataPlate(s, l - 0.3, FLOOR - 0.01, 0.216, c.body)
  return s
}

/** Karp: tułów z pierścieni, ogon i płetwy. Buja się jak w wodzie. */
function karp(s: Bryla, x: number, y: number, k: number): void {
  s.as({gloss: 0.9, sway: 0.05}, () => {
    const zloty = ['#e89a2c', '#f6b84a', '#f0a838', '#d9832a']
    const f = frame([x, y, 0], [1, 0.12, 0])
    turned(
      s,
      f,
      [
        [0.012 * k, -0.15 * k],
        [0.045 * k, -0.08 * k],
        [0.062 * k, 0.01 * k],
        [0.05 * k, 0.09 * k],
        [0.022 * k, 0.135 * k],
        [0, 0.145 * k]
      ],
      7,
      zloty
    )
    const pletwa = (points: readonly Vec[], c: string): void => {
      fan(s, points, c)
      fan(s, points.toReversed(), shade(c, 0.85))
    }
    pletwa(
      [
        [x - 0.14 * k, y - 0.016 * k, 0],
        [x - 0.22 * k, y + 0.04 * k, 0],
        [x - 0.215 * k, y - 0.085 * k, 0]
      ],
      '#d8662a'
    )
    pletwa(
      [
        [x + 0.05 * k, y + 0.05 * k, 0],
        [x - 0.02 * k, y + 0.115 * k, 0],
        [x - 0.09 * k, y + 0.03 * k, 0]
      ],
      '#d8662a'
    )
    both(side => {
      s.ico(x + 0.1 * k, y + 0.03 * k, side * 0.036 * k, 0.012 * k, '#17181d')
      pletwa(
        side > 0
          ? [
              [x + 0.03 * k, y - 0.02 * k, 0.05 * k],
              [x - 0.05 * k, y - 0.03 * k, 0.05 * k],
              [x - 0.04 * k, y - 0.06 * k, 0.1 * k]
            ]
          : [
              [x - 0.05 * k, y - 0.03 * k, -0.05 * k],
              [x + 0.03 * k, y - 0.02 * k, -0.05 * k],
              [x - 0.04 * k, y - 0.06 * k, -0.1 * k]
            ],
        '#d8662a'
      )
    })
  })
}

/** Szklana skrzynia: towar widać przez ścianę, a karp siedzi na górze, bo na dole jest węgiel */
function akwarium(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.4})
  const {c} = p
  chassis(s, p, c.body)
  const t = tubOf(p.v)
  s.box(0, t.y0 - 0.035, 0, 2 * t.x + 0.05, 0.045, 2 * t.z + 0.05, c.body, {top: '#e6c98a', bottom: true})
  // Żwirek i roślinki z plastiku na pustym dnie
  s.drobne(() => {
    for (let i = 0; i < 9; i++) {
      const h = hash(i, 71)
      const x = ((h & 255) / 255 - 0.5) * 1.8 * t.x
      const z = (((h >>> 8) & 255) / 255 - 0.5) * 1.6 * t.z
      s.ico(x, t.y0 + 0.012, z, 0.022, ['#d8b06a', '#f0d79c', '#b98a55'][i % 3]!, {squash: 0.6})
    }
    for (const [x, z] of [
      [-0.3, 0.08],
      [0.34, -0.07]
    ] as const)
      for (const k of [-1, 0, 1])
        s.as({sway: 0.1}, () =>
          beam(s, [x + k * 0.02, t.y0, z], [x + k * 0.05, t.y0 + 0.17 - Math.abs(k) * 0.04, z + k * 0.02], 0.016, k ? '#4fae5a' : '#7fc05a')
        )
  })
  // Rama z narożników; szkło zdradzają tylko ukośne odblaski
  for (const x of [-t.x, -t.x / 3, t.x / 3, t.x]) both(side => s.box(x, t.y0, side * t.z, 0.022, t.y1 - t.y0, 0.022, '#e8f4f8'))
  for (const y of [t.y0 + 0.004, t.y1 - 0.018]) {
    both(side => s.box(0, y, side * t.z, 2 * t.x + 0.024, 0.02, 0.024, c.body, {top: shade(c.body, 1.3), bottom: true}))
    for (const end of [1, -1]) s.box(end * t.x, y, 0, 0.024, 0.02, 2 * t.z, c.body, {top: shade(c.body, 1.3), bottom: true})
  }
  s.as({gloss: 1}, () =>
    both(side => {
      const f = frame([0, (t.y0 + t.y1) / 2, side * (t.z + 0.004)], [0, 0, side])
      for (const [a, w] of [
        [-0.42, 0.05],
        [-0.33, 0.02],
        [0.03, 0.05],
        [0.12, 0.02],
        [0.47, 0.05]
      ] as const)
        flat(
          s,
          f,
          [
            [a - 0.05, -0.15],
            [a - 0.05 + w, -0.15],
            [a + 0.05 + w, 0.15],
            [a + 0.05, 0.15]
          ],
          '#d6f0f8'
        )
    })
  )
  for (const end of [1, -1] as const) {
    const f = frame([end * (t.x + 0.004), (t.y0 + t.y1) / 2, 0], [end, 0, 0])
    s.as({gloss: 1}, () =>
      flat(
        s,
        f,
        [
          [-0.1, -0.15],
          [-0.05, -0.15],
          [0.05, 0.15],
          [0, 0.15]
        ],
        '#d6f0f8'
      )
    )
  }
  // Półka karpia: kawałek szyby z kałużą
  s.box(t.x - 0.2, t.y1 - 0.002, 0, 0.36, 0.014, 2 * t.z, '#7cc4dc', {bottom: true})
  s.as({gloss: 1}, () => s.box(t.x - 0.2, t.y1 + 0.012, 0, 0.3, 0.012, 0.34, '#3f9fc7'))
  karp(s, t.x - 0.19, t.y1 + 0.085, 1.05)
  s.drobne(() =>
    both(side =>
      write(s, frame([0, t.y0 - 0.013, side * (t.z + 0.026)], [0, 0, side]), 'NIE KARMIĆ', 0.034, against(c.body, '#1d2a3a', '#fff3cf'), {
        lift: 0.002,
        bold: 1.3
      })
    )
  )
  dataPlate(s, t.x - 0.14, 0.142, 0.206, c.body)
  return s
}

/** Trzy stojące zbiorniki z lejami i pomostem na górze */
function garnki(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.5})
  const {c} = p
  chassis(s, p, c.roof)
  s.box(0, FLOOR - 0.02, 0, 2 * p.h - 0.16, 0.024, 0.3, c.roof, {top: shade(c.roof, 1.2), bottom: true})
  for (const x of [-0.46, 0, 0.46]) {
    s.lathe(
      x,
      0.13,
      0,
      [
        [0.05, 0],
        [0.075, 0.03],
        [0.196, 0.115],
        [0.198, 0.4],
        [0.18, 0.43],
        [0.09, 0.46],
        [0.06, 0.465],
        [0.06, 0.49],
        [0, 0.49]
      ],
      [IRON, shade(c.body, 0.78), c.body, shade(c.body, 1.05), shade(c.body, 1.1), shade(c.body, 1.1), c.accent, shade(c.accent, 1.2)],
      12,
      Math.PI / 12
    )
    s.cylinder(x, 0.255, 0, 0.2005, 0.024, c.accent, {sides: 12, turn: Math.PI / 12})
    s.cylinder(x, 0.49, 0, 0.2005, 0.024, c.accent, {sides: 12, turn: Math.PI / 12})
    // Stelaż pod lejem
    for (const e of [1, -1]) both(side => beam(s, [x + e * 0.15, FLOOR, side * 0.15], [x + e * 0.14, 0.29, side * 0.13], 0.022, c.roof, 4))
  }
  // Pomost, na który i tak nikt nie wchodzi bez kasku
  s.box(0, 0.585, 0.1, 1.24, 0.012, 0.075, FRAME, {top: '#9aa1ab', bottom: true})
  s.drobne(() => {
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) beam(s, [x, 0.59, 0.14], [x, 0.68, 0.14], 0.01, '#f2c41c')
    beam(s, [-0.6, 0.68, 0.14], [0.6, 0.68, 0.14], 0.011, '#f2c41c')
    s.tube(
      [
        [-0.46, 0.1, 0.02],
        [0.46, 0.1, 0.02]
      ],
      0.018,
      STEEL
    )
  })
  ladder(s, 0.23, 0.1, 0.59, 0.19, 0.14, STEEL, 0.05)
  dataPlate(s, p.h - 0.17, 0.15, 0.2, c.roof)
  return s
}

/** Kopuła z bloków lodu, a na niej pingwin */
function igloo(p: Part): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty', gloss: 0.55})
  const {c} = p
  chassis(s, p, c.accent)
  const l = p.h - 0.09
  const [y0, wysoko, szeroko] = [FLOOR, 0.42, 0.24]
  s.box(0, y0 - 0.014, 0, 2 * l + 0.03, 0.03, 0.5, shade(c.accent, 0.8), {top: c.body, bottom: true})
  /** Punkt na skorupie: `u` wzdłuż od -1 do 1, `k` od prawej burty przez górę do lewej */
  const at = (u: number, k: number, out = 0): Vec => {
    const kap = Math.max(0, (Math.abs(u) - 0.62) / 0.38)
    const q = Math.sqrt(1 - kap * kap * 0.72)
    const a = k * Math.PI
    // Dołem prawie prosto, dopiero wyżej w łuk
    const [z, h] = [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72, Math.sin(a) ** 0.86]
    return [u * l, y0 + 0.014 + h * (wysoko + out) * (0.55 + 0.45 * q), z * (szeroko + out) * q]
  }
  const [nx, nk] = [9, 8]
  const barwy = [c.body, shade(c.body, 0.94), '#ffffff', shade(c.body, 0.89), '#dff0f8']
  for (let k = 0; k < nk; k++)
    for (let i = 0; i < nx; i++) {
      const [u0, u1] = [-1 + (i * 2) / nx, -1 + ((i + 1) * 2) / nx]
      const [k0, k1] = [k / nk, (k + 1) / nk]
      const [du, dk] = [0.012, 0.008]
      s.quad(at(u0, k0), at(u1, k0), at(u1, k1), at(u0, k1), shade(c.accent, 0.95))
      const c1 = barwy[hash(i, k, 19) % barwy.length]!
      s.quad(at(u0 + du, k0 + dk, 0.007), at(u1 - du, k0 + dk, 0.007), at(u1 - du, k1 - dk, 0.007), at(u0 + du, k1 - dk, 0.007), c1)
    }
  for (const end of [1, -1] as const) {
    const szczyt = Array.from({length: nk + 1}, (_, k) => at(end, end > 0 ? k / nk : 1 - k / nk))
    fan(s, szczyt.toReversed(), shade(c.body, 0.9))
    // Wejście jak do prawdziwego igloo, tylko z plombą
    const f = frame([end * (l + 0.002), y0 + 0.012, 0], [end, 0, 0])
    const luk = (r: number): [number, number][] => [
      [-r, 0],
      [r, 0],
      ...Array.from({length: 6}, (_, i): [number, number] => [
        Math.cos(((i + 0.5) / 6) * Math.PI) * r,
        0.05 + Math.sin(((i + 0.5) / 6) * Math.PI) * r
      ])
    ]
    flat(s, f, luk(0.085), '#ffffff', 0.004)
    flat(s, f, luk(0.062), '#28506e', 0.006)
  }
  // Drzwi z boku i sople pod okapem
  both(side => {
    const f = frame([0.12 * side, y0 + 0.14, side * (szeroko + 0.009)], [0, 0, side])
    pane(s, f, 0, 0, 0.2, 0.24, '#f6fbfd', 0.002)
    rim(s, f, 0, 0, 0.19, 0.23, 0.01, 0.012, c.accent)
    s.drobne(() => {
      slat(s, f, 0.07, 0, 0.012, 0.09, 0.02, STEEL)
      for (let i = 0; i < 6; i++)
        beam(
          s,
          [-l + 0.12 + i * 0.22, y0 + 0.004, side * 0.246],
          [-l + 0.12 + i * 0.22, y0 - 0.05 - (i % 3) * 0.012, side * 0.246],
          0.014,
          '#dff4fc'
        )
    })
  })
  // Pingwin na służbie
  const [px, py] = [0.3, at(0.4, 0.5)[1]]
  s.look({gloss: 0.5})
  s.lathe(
    px,
    py - 0.012,
    0,
    [
      [0.03, 0],
      [0.05, 0.03],
      [0.045, 0.08],
      [0.028, 0.105],
      [0.034, 0.125],
      [0.024, 0.15],
      [0, 0.158]
    ],
    ['#23262e', '#23262e', '#2f333d', '#23262e'],
    7
  )
  s.box(px + 0.034, py + 0.004, 0, 0.022, 0.082, 0.052, '#fbf8ee', {taper: 0.7})
  s.box(px + 0.042, py + 0.112, 0, 0.034, 0.014, 0.018, '#f0a02a', {taper: 0.4, bottom: true})
  both(side => {
    s.box(px + 0.03, py + 0.124, side * 0.017, 0.01, 0.012, 0.01, '#fbf8ee')
    s.box(px, py + 0.02, side * 0.05, 0.036, 0.064, 0.012, '#23262e', {taper: 0.6})
    s.box(px + 0.03, py - 0.012, side * 0.022, 0.05, 0.012, 0.026, '#f0a02a')
  })
  s.look({gloss: 0})
  dataPlate(s, l - 0.12, 0.15, 0.206, c.accent)
  return s
}

/** Kołyski na zwoje i zsunięta na koniec buda, która miała je chronić przed deszczem */
function zwoje(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.35})
  const {c} = p
  chassis(s, p, c.body)
  const l = p.h - 0.065
  s.box(0, FLOOR - 0.024, 0, 2 * l, 0.04, 0.46, c.body, {top: shade(c.body, 0.62), bottom: true})
  for (let i = 0; i < 6; i++) {
    const x = -l + 0.09 + (i * (2 * l - 0.28)) / 5
    both(side => s.box(x, FLOOR + 0.014, side * 0.105, 0.045, 0.04, 0.17, c.roof, {taper: 0.4, taperZ: 1, top: shade(c.roof, 1.1)}))
  }
  both(side => {
    s.box(0, FLOOR - 0.012, side * 0.234, 2 * l, 0.05, 0.016, c.body, {top: shade(c.body, 1.35), bottom: true})
    const f = frame([0, FLOOR + 0.012, side * 0.2425], [0, 0, side])
    for (let i = 0; i < 9; i++) {
      // Środek zostaje na przestrogę
      if (i > 2 && i < 6) continue
      flat(
        s,
        f,
        [
          [-l + 0.05 + i * 0.14, -0.02],
          [-l + 0.09 + i * 0.14, -0.02],
          [-l + 0.13 + i * 0.14, 0.02],
          [-l + 0.09 + i * 0.14, 0.02]
        ],
        c.roof,
        0.001
      )
    }
    s.drobne(() => write(s, f, 'NIE TOCZYĆ', 0.032, '#f4f1e8', {lift: 0.0015, bold: 1.4}))
  })
  // Trzy segmenty budy wsunięte jeden w drugi na tylnym końcu
  for (const [k, w] of [0.236, 0.222, 0.208].entries()) {
    const x0 = -l + 0.01 + k * 0.045
    const [x1, y1] = [x0 + 0.075, 0.56 - k * 0.018]
    const pts: [number, number][] = [
      [w, FLOOR + 0.02],
      [w, y1 - 0.1],
      [w * 0.72, y1 - 0.02],
      [w * 0.3, y1],
      [-w * 0.3, y1],
      [-w * 0.72, y1 - 0.02],
      [-w, y1 - 0.1],
      [-w, FLOOR + 0.02]
    ]
    const kolor = k % 2 ? shade(c.accent, 0.9) : c.accent
    s.as({gloss: 0.7}, () => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [[z0, a], [z1, b]] = [pts[i]!, pts[i + 1]!]
        s.quad([x0, a, z0], [x1, a, z0], [x1, b, z1], [x0, b, z1], shade(kolor, i === 3 ? 1.12 : 1))
        s.quad([x1, a, z0], [x0, a, z0], [x0, b, z1], [x1, b, z1], shade(kolor, 0.55))
      }
    })
    if (k) continue
    fan(s, pts.map(([z, y]): Vec => [x0, y, z]).toReversed(), shade(c.accent, 0.8))
  }
  const [x, y] = [l - 0.012, FLOOR + 0.016]
  s.box(x, y, 0, 0.024, 0.13, 0.44, c.body, {top: shade(c.body, 1.4)})
  dataPlate(s, l - 0.12, FLOOR - 0.04, 0.206, c.body)
  return s
}

/** Końce wagonu z obniżonym środkiem: wózki, zderzaki i lampy, a między nimi nic */
function konce(s: Bryla, p: Part, color: string, srodek: number): void {
  const l = p.h - 0.055
  for (const end of [1, -1] as const) {
    s.bevel(end * (l - 0.012), 0.1, 0, 0.032, 0.09, 0.46, shade(color, 0.72), {r: 0.008, bottom: true})
    buffers(s, end * p.h, end, {y: 0.14, z: 0.16, reach: 0.06})
    headlight(s, [end * (l + 0.004), 0.14, 0.212], [end, 0, 0], 0.014, end, {red: true, rim: DARK, n: 6})
    const [a, b] = [srodek, l - 0.02]
    s.box((end * (a + b)) / 2, 0.13, 0, b - a, 0.045, 0.44, shade(color, 0.85), {top: color, bottom: true})
    bogie(s, end * (p.h - 0.19), {base: 0.16, r: 0.056, color: '#5a4a42', tread: '#b7bdc6'})
  }
}

/** Skos w czarno-żółte pasy między wysokim końcem a niskim środkiem */
function skosy(s: Bryla, x: number, y0: number, y1: number, long: number, color: string): void {
  for (const end of [1, -1] as const) {
    const [a, b] = [end * x, end * (x - long)]
    const n = 8
    for (let i = 0; i < n; i++) {
      const [z0, z1] = [-0.22 + (i * 0.44) / n, -0.22 + ((i + 1) * 0.44) / n]
      const q: Vec[] = [
        [b, y0, end * z1],
        [b, y0, end * z0],
        [a, y1, end * z0],
        [a, y1, end * z1]
      ]
      fan(s, end > 0 ? q.toReversed() : q.toReversed(), i % 2 ? '#23252b' : color)
    }
    both(side => {
      const bok: Vec[] = [
        [b, y0 - 0.04, side * 0.22],
        [a, y1 - 0.045, side * 0.22],
        [a, y1, side * 0.22],
        [b, y0, side * 0.22]
      ]
      fan(s, end * side > 0 ? bok : bok.toReversed(), shade(color, 0.8))
    })
  }
}

/** Niska platforma pod koparkę: środek tuż nad szynami */
function niska(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.35})
  const {c} = p
  const [dol, x] = [0.108, 0.5]
  konce(s, p, c.body, x)
  s.box(0, dol - 0.05, 0, 2 * (x - 0.05), 0.05, 0.46, c.body, {top: '#6b5a48', bottom: true})
  s.drobne(() => {
    for (let i = 0; i < 9; i++) s.box(-x + 0.09 + i * 0.1025, dol, 0, 0.012, 0.004, 0.45, '#3c332b')
    both(side => {
      const f = frame([0, dol - 0.025, side * 0.23], [0, 0, side])
      for (let i = 0; i < 8; i++) pane(s, f, -0.38 + i * 0.108, 0, 0.055, 0.02, i % 2 ? '#23252b' : '#f4f1e8', 0.001)
    })
  })
  skosy(s, x + 0.012, dol, 0.176, 0.07, c.body)
  // Łańcuchy, liny i trójkąt, że szerokie
  for (const end of [1, -1] as const) {
    s.box(end * (x + 0.13), 0.176, 0, 0.1, 0.05, 0.2, '#4a4e57', {top: '#6d737e'})
    both(side => s.cylinder(end * (x + 0.2), 0.176, side * 0.17, 0.02, 0.06, c.accent, {sides: 6, top: RED}))
    const f = frame([end * (p.h - 0.07), 0.25, 0], [end, 0, 0])
    beam(s, [end * (p.h - 0.08), 0.176, 0], [end * (p.h - 0.08), 0.24, 0], 0.014, STEEL)
    flat(s, f, circle(0.062, 3, 0, 0, Math.PI / 2), RED, 0.001)
    flat(s, f, circle(0.042, 3, 0, 0, Math.PI / 2), '#fbf8ee', 0.002)
    fan(
      s,
      circle(0.062, 3, 0, 0, Math.PI / 2).map(([a, b]): Vec => [end * (p.h - 0.071), 0.25 + b, end * a]),
      '#9aa1ab'
    )
  }
  dataPlate(s, x + 0.1, 0.152, 0.2215, c.body)
  return s
}

/** Studnia między wózkami, w której mieszczą się dwa kontenery jeden na drugim */
function studnia(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.35})
  const {c} = p
  const x = 0.56
  konce(s, p, c.body, x)
  s.box(0, 0.068, 0, 2 * x, 0.03, 0.4, shade(c.body, 0.7), {top: '#4a4e57', bottom: true})
  both(side => {
    s.box(0, 0.075, side * 0.232, 2 * x + 0.06, 0.16, 0.03, c.body, {top: shade(c.body, 1.3), bottom: true})
    const f = frame([0, 0.155, side * 0.247], [0, 0, side])
    // Żebra tylko z boku, bo środek zajmuje napis
    for (const a of [0.5, 0.42, 0.34]) for (const e of [1, -1]) slat(s, f, a * e, 0, 0.022, 0.14, 0.012, shade(c.body, 1.15))
    s.drobne(() => write(s, frame([0, 0.155, side * 0.247], [0, 0, side]), 'W OBU KLASACH', 0.044, c.accent, {lift: 0.002, bold: 1.4}))
  })
  for (const end of [1, -1] as const) {
    s.box(end * (x + 0.012), 0.075, 0, 0.03, 0.16, 0.46, shade(c.body, 0.9), {top: shade(c.body, 1.3)})
    // Pomost z poręczą nad wózkiem
    s.box(end * (x + 0.12), 0.176, 0, 0.16, 0.012, 0.4, FRAME, {top: '#9aa1ab'})
    s.drobne(() => {
      both(side => beam(s, [end * (p.h - 0.075), 0.18, side * 0.19], [end * (p.h - 0.075), 0.3, side * 0.19], 0.012, '#f2c41c'))
      beam(s, [end * (p.h - 0.075), 0.3, -0.19], [end * (p.h - 0.075), 0.3, 0.19], 0.012, '#f2c41c')
    })
  }
  dataPlate(s, x + 0.1, 0.152, 0.2215, c.body)
  return s
}

export const WAGONY: Readonly<Record<string, (p: Part) => Bryla>> = {
  'towarowy-koleba': koleba,
  'towarowy-klonice': klonice,
  'towarowy-akwarium': akwarium,
  'towarowy-silos': garnki,
  'towarowy-igloo': igloo,
  'towarowy-zwoje': zwoje,
  'towarowy-maszyny': niska,
  'towarowy-pietrowy': studnia
}
