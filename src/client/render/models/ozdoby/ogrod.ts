import {type Shape, shade, type Vec} from '../../kit.ts'
import {bush, fence, hedge, laundry, parasol as umbrella, spire, T, table, thuja, trampoline, tree} from '../miasto/klocki.ts'
import {turned} from '../tools.ts'
import {around, blooms, both, chain, oval, pipe, slate, Z} from './czesci.ts'
import type {Forma, Model} from './forma.ts'

const LISC = ['#4f8a3a', '#5c983f', '#457c35'] as const

// --- Zieleń ---

const donica: Model = f => {
  f.s.lathe(
    0,
    0,
    0,
    [
      [0.042, 0],
      [0.06, 0.08],
      [0.068, 0.082],
      [0.068, 0.1],
      [0, 0.092]
    ],
    ['#b5613c', '#b5613c', '#c67249', Z.ziemia],
    9
  )
  blooms(f.s, 0, 0.09, 0, 0.062, [f.c, shade(f.c, 1.2)], 3)
}

const klomb: Model = f => {
  around(12, (c, s, i) =>
    f.s.ico(c * 0.21, 0.016, s * 0.21, 0.032, i % 2 ? Z.kamien : shade(Z.kamien, 0.88), {squash: 0.7, seed: i, jag: 0.1})
  )
  f.s.cylinder(0, 0, 0, 0.2, 0.024, Z.ziemia, {sides: 12})
  f.s.as({season: 'kwiat', sway: 0.12}, q => {
    around(12, (c, s, i) =>
      q.box(c * 0.155, 0.022, s * 0.155, 0.05, 0.05 + (i % 3) * 0.01, 0.05, Z.lisc, {taper: 0.75, top: i % 2 ? f.c : '#f5e6c8'})
    )
    around(
      7,
      (c, s, i) =>
        q.box(c * 0.08, 0.022, s * 0.08, 0.05, 0.075 + (i % 2) * 0.015, 0.05, Z.lisc, {
          taper: 0.75,
          top: i % 2 ? shade(f.c, 1.2) : '#ffd23f'
        }),
      0.3
    )
    q.box(0, 0.022, 0, 0.055, 0.11, 0.055, Z.lisc, {taper: 0.7, top: f.c})
  })
}

const zywoplot: Model = f => void hedge(f.s, -0.45, 0, 0.45, 0, 0.19, 0.11)
/** Krzak, któremu ktoś z zamiłowania nadał kształt */
const zywoplotKule: Model = f => {
  hedge(f.s, -0.44, 0, 0.44, 0, 0.13, 0.1)
  f.s.as({season: 'igly'}, q => {
    for (const x of [-0.38, 0, 0.38]) q.ico(x, 0.158, 0, 0.07, LISC, {jag: 0.16, squash: 0.85, flat: 0.72, seed: 3})
  })
}
const kulaZielona: Model = f => {
  f.s.cylinder(0, 0, 0, 0.05, 0.07, '#8f8b86', {sides: 8, r2: 0.06, top: Z.ziemia}).cylinder(0, 0.07, 0, 0.011, 0.13, Z.drewnoC, {sides: 5})
  f.s.as({season: 'lisc', hue: 6}, q => q.ico(0, 0.26, 0, 0.088, LISC, {detail: 1, jag: 0.05}).ico(0, 0.385, 0, 0.056, LISC, {jag: 0.05}))
}
/** Topiary: ciuchcia z bukszpanu */
const zielonaCiuchcia: Model = f => {
  f.s.as({season: 'lisc', hue: 11}, q => {
    q.bevel(0, 0.04, 0, 0.42, 0.06, 0.16, '#3f7434', {r: 0.02})
    q.barrel(0.06, 0.155, 0, 0.068, 0.26, '#4f8a3a', {sides: 9})
    q.bevel(-0.14, 0.1, 0, 0.13, 0.19, 0.16, '#5c983f', {r: 0.022}).bevel(-0.14, 0.29, 0, 0.17, 0.03, 0.19, '#457c35', {
      r: 0.014,
      bottom: true
    })
    q.cylinder(0.14, 0.215, 0, 0.026, 0.085, '#457c35', {r2: 0.036, sides: 7}).ico(0.03, 0.232, 0, 0.026, '#5c983f')
    for (const x of [-0.14, 0, 0.13]) both(m => q.barrel(x, 0.05, m * 0.085, 0.05, 0.024, '#3a6b30', {along: 'z', sides: 9}))
  })
  both(m => f.s.as({season: 'kwiat'}, q => q.ico(0.2, 0.11, m * 0.05, 0.016, '#f5e6c8')))
}
const roza: Model = f => {
  bush(f.s, 0, 0, 0.1, 5, LISC)
  f.s.as({season: 'kwiat', sway: 0.1}, q => {
    for (const [x, y, z] of [
      [0.05, 0.12, 0.06],
      [-0.06, 0.1, 0.05],
      [0.01, 0.155, 0.01],
      [-0.045, 0.13, -0.04],
      [0.075, 0.09, -0.03],
      [0, 0.075, 0.092]
    ] as const)
      q.ico(x, y, z, 0.022, f.c, {squash: 0.85}).ico(x, y + 0.012, z, 0.012, shade(f.c, 1.25))
  })
}
const slonecznik: Model = f => {
  f.s.as({sway: 0.16}, q => {
    pipe(
      q,
      [
        [0, 0, 0],
        [0.01, 0.24, 0],
        [0, 0.42, 0.02]
      ],
      0.0085,
      '#6f9a3a'
    )
    both(m =>
      q
        .quad(
          [0.005, 0.14 + m * 0.03, 0],
          [m * 0.09, 0.17 + m * 0.03, 0.02],
          [m * 0.1, 0.2 + m * 0.03, 0.02],
          [0.005, 0.18 + m * 0.03, 0],
          '#6fa53c'
        )
        .quad(
          [0.005, 0.18 + m * 0.03, 0],
          [m * 0.1, 0.2 + m * 0.03, 0.02],
          [m * 0.09, 0.17 + m * 0.03, 0.02],
          [0.005, 0.14 + m * 0.03, 0],
          '#5f9636'
        )
    )
    const flower = turned(
      new (q.constructor as new () => Shape)()
        .lathe(
          0,
          0,
          0,
          [
            [0, 0],
            [0.085, 0.006],
            [0.05, 0.016]
          ],
          ['#e09a1c', '#ffc83d'],
          11
        )
        .cylinder(0, 0.006, 0, 0.042, 0.016, '#5a3a22', {sides: 9}),
      1.15
    )
    q.add(flower, 0, 0.44, 0.02)
  })
}
const tujaRzad: Model = f => {
  for (const [i, x] of [-0.36, -0.18, 0, 0.18, 0.36].entries()) thuja(f.s, x, 0, 0.42 + (i % 3) * 0.03, i + 1)
}

// --- Ogrodzenia ---

const plot =
  (kind: 'sztachety' | 'siatka' | 'deski' | 'mur', color: string | null, h: number): Model =>
  f =>
    void fence(f.s, -0.47, 0, 0.47, 0, kind, color ?? f.c, h)

const plotSiatka: Model = f => {
  const c = Z.zielen
  for (const x of [-0.46, 0, 0.46]) f.s.box(x, 0, 0, 0.018, 0.27, 0.018, shade(c, 0.8))
  for (const y of [0.02, 0.245]) f.s.box(0, y, 0, 0.92, 0.007, 0.007, c, {bottom: true})
  // Oczka na skos z obu stron, cieniutkie, żeby z daleka zostało samo wrażenie siatki
  for (let i = -3; i < 13; i++)
    both(m => {
      const x = m * (-0.46 + i * 0.077)
      const [a, b] = [Math.max(-0.46, Math.min(0.46, x)), Math.max(-0.46, Math.min(0.46, x + m * 0.225))]
      if (a === b) return
      const at = (px: number): number => 0.022 + Math.abs(px - x)
      pipe(
        f.s,
        [
          [a, at(a), 0],
          [b, at(b), 0]
        ],
        0.0022,
        shade(c, 1.15),
        3
      )
    })
}

/** Betonowe płyty z rozetką: smak, który nie pytał nikogo o zdanie */
const plotBeton: Model = f => {
  both(m => f.s.box(m * 0.46, 0, 0, 0.045, 0.26, 0.05, Z.betonC))
  for (const y of [0, 0.115]) f.s.box(0, y, 0, 0.88, 0.108, 0.022, Z.beton, {bottom: true})
  for (const z of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      const x = -0.35 + i * 0.175
      f.s.box(x, 0.02, z * 0.012, 0.13, 0.07, 0.006, shade(Z.beton, 0.86), {bottom: true})
      f.s.barrel(x, 0.17, z * 0.012, 0.035, 0.008, shade(Z.beton, 1.12), {along: 'z', sides: 7})
    }
  }
}
const pergola: Model = f => {
  both(m => {
    for (const z of [-0.07, 0.07]) f.s.box(m * 0.2, 0, z, 0.02, 0.56, 0.02, Z.biel)
    for (let i = 1; i < 6; i++) f.s.box(m * 0.2, i * 0.095, 0, 0.012, 0.01, 0.14, Z.biel, {bottom: true})
  })
  pipe(
    f.s,
    [
      [-0.2, 0.55, 0.07],
      [-0.13, 0.66, 0.07],
      [0, 0.7, 0.07],
      [0.13, 0.66, 0.07],
      [0.2, 0.55, 0.07]
    ],
    0.01,
    Z.biel
  )
  pipe(
    f.s,
    [
      [-0.2, 0.55, -0.07],
      [-0.13, 0.66, -0.07],
      [0, 0.7, -0.07],
      [0.13, 0.66, -0.07],
      [0.2, 0.55, -0.07]
    ],
    0.01,
    Z.biel
  )
  for (const [x, y, r] of [
    [-0.21, 0.22, 0.05],
    [-0.2, 0.42, 0.06],
    [-0.13, 0.63, 0.06],
    [0.01, 0.7, 0.065],
    [0.14, 0.63, 0.055],
    [0.21, 0.36, 0.055]
  ] as const) {
    bush(f.s, x, 0, r, Math.round(y * 30), LISC, y - r * 0.6)
    f.s.as({season: 'kwiat'}, q =>
      q
        .ico(x + 0.02, y + 0.02, r * 0.9, 0.02, f.c)
        .ico(x - 0.025, y - 0.01, r * 0.85, 0.016, shade(f.c, 1.2))
        .ico(x, y, -r * 0.9, 0.019, f.c)
    )
  }
}
const furtka: Model = f => {
  both(m => f.s.box(m * 0.19, 0, 0, 0.05, 0.3, 0.05, Z.cegla).box(m * 0.19, 0.3, 0, 0.066, 0.02, 0.066, Z.beton, {bottom: true}))
  for (const y of [0.05, 0.2]) f.s.box(0, y, 0, 0.32, 0.012, 0.012, f.c, {bottom: true})
  for (let i = 0; i < 7; i++) f.s.box(-0.135 + i * 0.045, 0.03, 0, 0.009, 0.2 + Math.sin((i / 6) * Math.PI) * 0.05, 0.009, f.c)
}

/** Brama wjazdowa: dwa murowane słupy i kute skrzydła odchylone do tyłu, żeby auto zmieściło się z lusterkami */
const brama: Model = f => {
  both(m => {
    const x = m * 0.44
    f.s.box(x, 0, 0, 0.082, 0.03, 0.082, Z.betonC).box(x, 0.03, 0, 0.066, 0.29, 0.066, Z.cegla)
    for (const y of [0.1, 0.19]) f.s.box(x, y, 0, 0.07, 0.012, 0.07, shade(Z.cegla, 1.22), {bottom: true})
    f.s.box(x, 0.32, 0, 0.09, 0.018, 0.09, Z.beton, {bottom: true}).ico(x, 0.366, 0, 0.03, Z.beton, {detail: 1})
    const w = m * 0.405
    for (const y of [0.045, 0.1]) f.s.box(w, y, -0.2, 0.012, 0.012, 0.3, f.c, {bottom: true})
    for (let i = 0; i < 8; i++) {
      // Góra skrzydła opada łukiem od słupa
      const h = 0.3 - (i / 7) ** 2 * 0.1
      f.s.box(w, 0.035, -0.055 - i * 0.041, 0.009, h - 0.035, 0.009, f.c).ico(w, h + 0.004, -0.055 - i * 0.041, 0.009, Z.mosiadz)
    }
    pipe(
      f.s,
      [0, 2, 4, 6, 7].map(i => [w, 0.262 - (i / 7) ** 2 * 0.1, -0.055 - i * 0.041] as Vec),
      0.006,
      f.c
    )
  })
}

/** Brama na bocznicę: stalowe słupy w ostrzegawcze pasy, siatka odchylona wzdłuż toru i trójkąt z parowozem */
const bramaTorowa: Model = f => {
  both(m => {
    const x = m * 0.452
    f.s.box(x, 0, 0, 0.07, 0.025, 0.07, Z.betonC)
    for (let i = 0; i < 6; i++) f.s.box(x, 0.025 + i * 0.052, 0, 0.042, 0.052, 0.042, i % 2 ? Z.czern : Z.zolty)
    f.s.box(x, 0.337, 0, 0.05, 0.012, 0.05, f.c, {bottom: true})
    const w = m * 0.44
    for (const y of [0.04, 0.17, 0.3]) f.s.box(w, y, -0.215, 0.014, 0.014, 0.36, f.c, {bottom: true})
    for (const z of [-0.042, -0.388]) f.s.box(w, 0.03, z, 0.016, 0.284, 0.016, f.c)
    for (let i = 1; i < 8; i++) f.s.box(w, 0.05, -0.042 - i * 0.0433, 0.005, 0.25, 0.005, shade(f.c, 1.25))
    for (const [a, b] of [
      [0.054, 0.17],
      [0.184, 0.3]
    ] as const)
      pipe(
        f.s,
        [
          [w, a, -0.05],
          [w, b, -0.38]
        ],
        0.005,
        f.c
      )
  })
  const [x, y, z] = [0.452, 0.45, 0.012]
  f.s.cylinder(x, 0.345, 0, 0.007, 0.13, Z.stal, {sides: 5})
  const znak = (r: number, dz: number, c: string): void => {
    const a: Vec = [x, y + r, z + dz]
    const b: Vec = [x - r * 0.95, y - r * 0.62, z + dz]
    const d: Vec = [x + r * 0.95, y - r * 0.62, z + dz]
    f.s.tri(a, b, d, c)
    if (!dz) f.s.tri([a[0], a[1], z - 0.008], [d[0], d[1], z - 0.008], [b[0], b[1], z - 0.008], Z.stal)
  }
  znak(0.085, 0, Z.czerwien)
  znak(0.06, 0.002, Z.zolty)
  const plama = (px: number, py: number, w: number, h: number): void => {
    const q = z + 0.004
    f.s.quad([x + px, y + py, q], [x + px + w, y + py, q], [x + px + w, y + py + h, q], [x + px, y + py + h, q], Z.czern)
  }
  plama(-0.026, -0.022, 0.052, 0.018)
  plama(0.006, -0.004, 0.018, 0.016)
  plama(-0.02, -0.004, 0.009, 0.014)
  for (const px of [-0.022, -0.004, 0.014]) plama(px, -0.031, 0.01, 0.009)
}

// --- Meble ogrodowe ---

const parasol: Model = f => {
  umbrella(f.s, 0, 0, 0.24, f.c, Z.biel, 0.46)
  table(f.s, 0, 0, Z.biel)
}
const lezak: Model = f => {
  const wood = Z.drewnoJ
  both(m => {
    pipe(
      f.s,
      [
        [m * 0.07, 0.005, 0.15],
        [m * 0.07, 0.2, -0.13]
      ],
      0.007,
      wood,
      4
    )
    pipe(
      f.s,
      [
        [m * 0.06, 0.12, 0.1],
        [m * 0.06, 0.005, -0.13]
      ],
      0.007,
      wood,
      4
    )
  })
  f.s.box(0, 0.115, 0.1, 0.14, 0.01, 0.01, wood, {bottom: true}).box(0, 0.198, -0.13, 0.15, 0.01, 0.01, wood, {bottom: true})
  const sheet = (x0: number, x1: number, c: string): void => {
    const p: Vec[] = [
      [0, 0.112, 0.1],
      [0, 0.066, 0.04],
      [0, 0.09, -0.03],
      [0, 0.2, -0.128]
    ]
    for (let i = 0; i < 3; i++) {
      const [a, b] = [p[i]!, p[i + 1]!]
      f.s
        .quad([x0, a[1], a[2]], [x1, a[1], a[2]], [x1, b[1], b[2]], [x0, b[1], b[2]], c)
        .quad([x1, a[1], a[2]], [x0, a[1], a[2]], [x0, b[1], b[2]], [x1, b[1], b[2]], shade(c, 0.8))
    }
  }
  for (let i = 0; i < 5; i++) sheet(-0.06 + i * 0.024, -0.036 + i * 0.024, i % 2 ? Z.biel : f.c)
}
const hamak: Model = f => {
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.42, 0, 0],
        [m * 0.46, 0.34, 0]
      ],
      0.014,
      Z.drewnoC,
      5
    )
  )
  const n = 8
  const at = (t: number, z: number): Vec => [
    -0.36 + t * 0.72,
    0.29 - 0.17 * 4 * t * (1 - t) + Math.abs(z) * 0.4,
    z * (0.35 + 2.6 * t * (1 - t))
  ]
  for (let i = 0; i < n; i++)
    for (const [a, b, c] of [
      [-0.1, -0.03, f.c],
      [-0.03, 0.03, Z.biel],
      [0.03, 0.1, f.c]
    ] as const) {
      const [p, q, r, s] = [at(i / n, b), at((i + 1) / n, b), at((i + 1) / n, a), at(i / n, a)]
      f.s.quad(p, q, r, s, c).quad(s, r, q, p, shade(c, 0.78))
    }
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.455, 0.31, 0],
        [m * 0.36, 0.29, 0]
      ],
      0.004,
      Z.krem,
      3
    )
  )
}
const hustawka: Model = f => {
  const c = f.c
  both(m => {
    pipe(
      f.s,
      [
        [m * 0.24, 0, 0.13],
        [m * 0.21, 0.46, 0],
        [m * 0.24, 0, -0.13]
      ],
      0.011,
      c,
      5
    )
  })
  f.s.barrel(0, 0.46, 0, 0.012, 0.46, c, {sides: 5})
  both(m => {
    for (const k of [-0.045, 0.045]) f.s.box(m * 0.095 + k, 0.13, m * 0.03, 0.004, 0.33, 0.004, Z.stal)
    f.s.box(m * 0.095, 0.12, m * 0.03, 0.105, 0.012, 0.05, Z.drewno, {bottom: true})
  })
}
/** Ta z daszkiem i poduszkami, w której wujek zasypia przed deserem */
const bujak: Model = f => {
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.22, 0, 0.12],
        [m * 0.2, 0.4, 0],
        [m * 0.22, 0, -0.12]
      ],
      0.009,
      Z.grafit,
      5
    )
  )
  f.s.box(0, 0.4, 0, 0.48, 0.018, 0.2, f.c, {bottom: true, taper: 0.9})
  for (let i = 0; i < 9; i++) f.s.box(-0.216 + i * 0.054, 0.375, 0.1, 0.05, 0.026, 0.006, i % 2 ? Z.biel : f.c, {bottom: true})
  f.s
    .bevel(0, 0.115, 0.01, 0.34, 0.035, 0.11, f.c, {r: 0.012, bottom: true})
    .bevel(0, 0.15, -0.045, 0.34, 0.11, 0.03, shade(f.c, 1.12), {r: 0.012, bottom: true})
  both(m => f.s.box(m * 0.17, 0.13, 0.0, 0.005, 0.27, 0.005, Z.stal))
}
const zjezdzalnia: Model = f => {
  both(m => {
    pipe(
      f.s,
      [
        [m * 0.055, 0, -0.2],
        [m * 0.055, 0.36, -0.13]
      ],
      0.009,
      f.c,
      4
    )
    pipe(
      f.s,
      [
        [m * 0.055, 0, -0.06],
        [m * 0.055, 0.28, -0.1]
      ],
      0.009,
      f.c,
      4
    )
  })
  for (let i = 1; i < 6; i++) f.s.box(0, i * 0.05, -0.2 + i * 0.0105, 0.11, 0.009, 0.014, Z.stal, {bottom: true})
  const p: readonly (readonly [number, number])[] = [
    [-0.13, 0.285],
    [-0.06, 0.28],
    [0.06, 0.15],
    [0.17, 0.05],
    [0.25, 0.042]
  ]
  for (let i = 1; i < p.length; i++) {
    const [[z0, y0], [z1, y1]] = [p[i - 1]!, p[i]!]
    f.s.as({gloss: 0.6}, q =>
      q
        .quad([-0.05, y1, z1], [0.05, y1, z1], [0.05, y0, z0], [-0.05, y0, z0], '#f0bf2a')
        .quad([0.05, y1 - 0.008, z1], [-0.05, y1 - 0.008, z1], [-0.05, y0 - 0.008, z0], [0.05, y0 - 0.008, z0], '#c99a1c')
    )
    both(m =>
      pipe(
        f.s,
        [
          [m * 0.054, y0 + 0.018, z0],
          [m * 0.054, y1 + 0.018, z1]
        ],
        0.01,
        f.c,
        4
      )
    )
  }
}
const basenik: Model = f => {
  const n = 14
  for (const [r, y, c] of [
    [0.24, 0.028, f.c],
    [0.236, 0.072, Z.biel]
  ] as const)
    f.s.as({gloss: 0.4}, q =>
      pipe(
        q,
        Array.from({length: n + 1}, (_, i): Vec => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r]),
        0.027,
        c,
        6
      )
    )
  f.s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(0, 0.05, 0, 0.225, 0.01, '#4cb8de', {sides: n}))
  // Kaczka patroluje akwen
  f.s.as({season: 'czysty'}, q =>
    q
      .ico(0.07, 0.078, 0.05, 0.026, '#ffd23f', {squash: 0.8})
      .ico(0.085, 0.108, 0.062, 0.016, '#ffd23f')
      .box(0.1, 0.103, 0.075, 0.014, 0.006, 0.012, Z.pomarancz)
  )
}
const piaskownica: Model = f => {
  const c = f.c
  for (const [x, z, w, d] of [
    [0, 0.19, 0.42, 0.04],
    [0, -0.19, 0.42, 0.04],
    [0.19, 0, 0.04, 0.34],
    [-0.19, 0, 0.04, 0.34]
  ] as const)
    f.s.box(x, 0, z, w, 0.055, d, c, {top: shade(c, 1.15)})
  f.s.box(0, 0, 0, 0.35, 0.036, 0.35, '#e2c98f')
  f.s
    .cylinder(0.06, 0.036, 0.04, 0.045, 0.06, '#d9bd7e', {r2: 0.034, sides: 8})
    .cylinder(0.06, 0.096, 0.04, 0.018, 0.028, '#d9bd7e', {sides: 6})
  f.s
    .cylinder(-0.08, 0.036, -0.03, 0.022, 0.036, Z.czerwien, {r2: 0.028, sides: 7, top: '#e2c98f'})
    .box(-0.05, 0.037, 0.08, 0.06, 0.008, 0.012, Z.blekit)
}
const grill: Model = f => {
  around(
    3,
    (c, s) =>
      pipe(
        f.s,
        [
          [c * 0.075, 0, s * 0.075],
          [c * 0.04, 0.13, s * 0.04]
        ],
        0.006,
        Z.stal,
        3
      ),
    0.5
  )
  f.s.lathe(
    0,
    0.115,
    0,
    [
      [0.03, 0],
      [0.085, 0.045],
      [0.088, 0.055],
      [0, 0.05]
    ],
    [f.c, shade(f.c, 1.2), '#5a2a1c'],
    11
  )
  f.s.as({season: 'czysty'}, q => {
    for (let i = -3; i <= 3; i++) q.box(i * 0.022, 0.172, 0, 0.004, 0.004, Math.sqrt(1 - (i / 4) ** 2) * 0.165, Z.stal)
    for (const [x, z] of [
      [-0.03, 0.02],
      [0.012, -0.02],
      [0.03, 0.03]
    ] as const)
      q.barrel(x, 0.183, z, 0.0085, 0.052, '#a34a2a', {along: 'z', sides: 5})
  })
  f.s.box(0.1, 0.15, 0, 0.045, 0.012, 0.02, Z.drewno, {bottom: true})
}
const pingpong: Model = f => {
  const c = '#1f6a8f'
  both(m => f.s.box(m * 0.17, 0, 0, 0.03, 0.12, 0.14, Z.beton))
  f.s.box(0, 0.12, 0, 0.52, 0.018, 0.28, c, {bottom: true})
  f.s.as({season: 'odsniezany'}, q =>
    q
      .box(0, 0.138, 0, 0.51, 0.001, 0.006, Z.biel)
      .box(0.256, 0.138, 0, 0.006, 0.001, 0.27, Z.biel)
      .box(-0.256, 0.138, 0, 0.006, 0.001, 0.27, Z.biel)
  )
  f.s.box(0, 0.138, 0, 0.005, 0.03, 0.3, Z.biel)
  f.s.barrel(-0.14, 0.144, 0.06, 0.018, 0.004, Z.czerwien, {along: 'z', sides: 7}).ico(0.1, 0.146, -0.05, 0.007, '#fff')
}
const stolik: Model = f => {
  f.s.cylinder(0, 0, 0, 0.012, 0.1, Z.biel, {sides: 5}).cylinder(0, 0.1, 0, 0.095, 0.012, f.c, {sides: 11})
  for (const a of [0.4, 2.5, 4.6]) {
    const [x, z] = [Math.cos(a) * 0.155, Math.sin(a) * 0.155]
    f.s
      .box(x, 0, z, 0.055, 0.064, 0.055, Z.biel)
      .box(x + Math.cos(a) * 0.026, 0.064, z + Math.sin(a) * 0.026, 0.05, 0.062, 0.05, shade(f.c, 1.1), {taper: 0.3})
  }
  f.s.cylinder(0.02, 0.112, 0.01, 0.018, 0.03, '#8ecae6', {sides: 6}).box(-0.035, 0.112, -0.02, 0.04, 0.012, 0.03, '#e9c46a')
}
/** Trzepak: pierwszy plac zabaw, pierwsza szkoła życia */
const trzepak: Model = f => {
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.2, 0, 0],
        [m * 0.2, 0.34, 0]
      ],
      0.011,
      f.c,
      5
    )
  )
  f.s.barrel(0, 0.34, 0, 0.011, 0.42, f.c, {sides: 5}).barrel(0, 0.2, 0, 0.009, 0.4, f.c, {sides: 5})
  f.s.as({sway: 0.08}, q => {
    for (const z of [0.013, -0.013]) {
      const turn = z > 0 ? 1 : -1
      const p = (x: number, y: number): Vec => [x * turn, y, z]
      q.quad(p(-0.1, 0.1), p(0.1, 0.1), p(0.1, 0.35), p(-0.1, 0.35), '#8f2f3a').quad(
        [-0.075 * turn, 0.13, z * 1.1],
        [0.075 * turn, 0.13, z * 1.1],
        [0.075 * turn, 0.32, z * 1.1],
        [-0.075 * turn, 0.32, z * 1.1],
        '#d8b25a'
      )
      q.quad(
        [-0.045 * turn, 0.17, z * 1.2],
        [0.045 * turn, 0.17, z * 1.2],
        [0.045 * turn, 0.28, z * 1.2],
        [-0.045 * turn, 0.28, z * 1.2],
        '#2f4f7a'
      )
    }
  })
}

// --- Dekoracje ---

/** Krasnal w wybranej czapce. `job` dokłada to, czym się dziś zajmuje. */
const krasnal =
  (job?: (f: Forma) => void): Model =>
  f => {
    const {s} = f
    both(m => s.box(m * 0.022, 0, 0.012, 0.03, 0.022, 0.052, Z.drewnoC))
    s.lathe(
      0,
      0.02,
      0,
      [
        [0.045, 0],
        [0.056, 0.03],
        [0.04, 0.085]
      ],
      '#3f6fae',
      8
    ).cylinder(0, 0.05, 0, 0.0565, 0.012, Z.czern, {sides: 8})
    s.ico(0, 0.125, 0.004, 0.034, '#f0c39a').ico(0, 0.128, 0.04, 0.01, '#e59a80')
    s.lathe(
      0,
      0.055,
      0.026,
      [
        [0, 0],
        [0.03, 0.045],
        [0.034, 0.066],
        [0, 0.072]
      ],
      '#f7f5ee',
      6
    )
    s.lathe(
      0,
      0.138,
      -0.004,
      [
        [0.042, 0],
        [0.03, 0.035],
        [0.012, 0.09],
        [0, 0.115]
      ],
      [f.c, f.c, shade(f.c, 1.1)],
      8
    )
    both(m => s.box(m * 0.014, 0.133, 0.032, 0.006, 0.007, 0.005, Z.czern))
    job?.(f)
  }
const wedkarz = krasnal(f => {
  pipe(
    f.s,
    [
      [0.045, 0.075, 0.02],
      [0.1, 0.17, 0.11],
      [0.12, 0.185, 0.16]
    ],
    0.004,
    Z.drewno,
    3
  )
  f.s.box(0.12, 0.085, 0.16, 0.0025, 0.1, 0.0025, Z.biel).ico(0.12, 0.08, 0.16, 0.009, Z.czerwien)
})
const zLatarka = krasnal(f => {
  pipe(
    f.s,
    [
      [0.045, 0.08, 0.01],
      [0.082, 0.1, 0.035]
    ],
    0.009,
    '#3f6fae',
    4
  )
  f.s
    .box(0.085, 0.112, 0.04, 0.026, 0.006, 0.026, Z.czern, {bottom: true})
    .box(0.085, 0.062, 0.04, 0.028, 0.007, 0.028, Z.czern, {bottom: true})
  f.neon(q => q.box(0.085, 0.069, 0.04, 0.022, 0.044, 0.022, '#ffcf6a'), 1)
  f.bulb(0.085, 0.09, 0.045, 0.5, '#ffb95a')
})

const flaming: Model = f => {
  const c = f.c
  f.s.box(0.012, 0, 0, 0.005, 0.17, 0.005, Z.stal).box(-0.012, 0, 0, 0.005, 0.17, 0.005, Z.stal)
  f.s.ico(0, 0.205, -0.015, 0.062, [c, shade(c, 1.1), shade(c, 0.94)], {squash: 0.72, detail: 1})
  f.s.box(0, 0.2, -0.085, 0.035, 0.025, 0.06, shade(c, 0.85), {taper: 0.5, bottom: true})
  pipe(
    f.s,
    [
      [0, 0.215, 0.035],
      [0, 0.27, 0.07],
      [0, 0.33, 0.055],
      [0, 0.365, 0.03],
      [0, 0.375, 0.055],
      [0, 0.355, 0.078]
    ],
    0.0125,
    c,
    5
  )
  f.s.ico(0, 0.36, 0.072, 0.02, c).box(0, 0.332, 0.092, 0.012, 0.022, 0.018, Z.czern, {bottom: true, taper: 1.3})
}
const budkaPtakow: Model = f => {
  f.s.cylinder(0, 0, 0, 0.012, 0.4, Z.drewnoC, {sides: 5})
  f.s.box(0, 0.39, 0, 0.1, 0.12, 0.09, f.c, {bottom: true}).gable(0, 0.51, 0, 0.13, 0.05, 0.13, '#8f3f2f', {along: 'z', wall: f.c})
  f.s
    .barrel(0, 0.462, 0.046, 0.019, 0.004, Z.czern, {along: 'z', sides: 8})
    .barrel(0, 0.43, 0.06, 0.004, 0.03, Z.drewno, {along: 'z', sides: 4})
  f.s.as({season: 'czysty'}, q =>
    q
      .ico(0.045, 0.575, 0, 0.017, '#e2703a')
      .ico(0.045, 0.597, 0.012, 0.011, '#4a5a6a')
      .box(0.045, 0.594, 0.026, 0.004, 0.004, 0.012, Z.zolty)
  )
}
const karmnik: Model = f => {
  f.s.cylinder(0, 0, 0, 0.012, 0.3, Z.drewnoC, {sides: 5}).box(0, 0.3, 0, 0.17, 0.012, 0.13, Z.drewno, {bottom: true})
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    f.s.box(x * 0.07, 0.31, z * 0.05, 0.01, 0.085, 0.01, Z.drewno)
  f.s.gable(0, 0.395, 0, 0.21, 0.06, 0.17, Z.drewnoJ, {along: 'x', wall: Z.drewno})
  f.s.box(0, 0.312, 0, 0.1, 0.012, 0.07, '#d9b45a', {taper: 0.6})
}
const fontanna: Model = f => {
  const k = Z.beton
  f.s.lathe(
    0,
    0,
    0,
    [
      [0.27, 0],
      [0.28, 0.07],
      [0.25, 0.07],
      [0.24, 0.03]
    ],
    [k, shade(k, 1.12), shade(k, 0.8)],
    14
  )
  f.s.as({gloss: 0.95, season: 'czysty'}, q => q.cylinder(0, 0.044, 0, 0.243, 0.004, '#4cb0d8', {sides: 14}))
  f.s.cylinder(0, 0.03, 0, 0.034, 0.17, k, {sides: 8}).lathe(
    0,
    0.19,
    0,
    [
      [0.03, 0],
      [0.125, 0.04],
      [0.12, 0.048],
      [0, 0.036]
    ],
    k,
    11
  )
  f.s.as({gloss: 0.95, season: 'czysty'}, q => q.cylinder(0, 0.228, 0, 0.114, 0.004, '#6cc4e4', {sides: 11}))
  f.s.cylinder(0, 0.23, 0, 0.018, 0.08, k, {sides: 7})
  // Woda świeci w kolorze gracza od wbudowanych lampek
  f.neon(
    q => {
      q.lathe(
        0,
        0.31,
        0,
        [
          [0.008, 0],
          [0.03, 0.06],
          [0.012, 0.115],
          [0, 0.12]
        ],
        '#dff6ff',
        6
      )
      around(7, (c, s) =>
        pipe(
          q,
          [
            [c * 0.012, 0.4, s * 0.012],
            [c * 0.075, 0.37, s * 0.075],
            [c * 0.108, 0.24, s * 0.108]
          ],
          0.0055,
          '#cfefff',
          3
        )
      )
      around(
        9,
        (c, s) =>
          pipe(
            q,
            [
              [c * 0.124, 0.232, s * 0.124],
              [c * 0.165, 0.2, s * 0.165],
              [c * 0.19, 0.05, s * 0.19]
            ],
            0.0055,
            '#cfefff',
            3
          ),
        0.2
      )
    },
    0.14,
    {sway: 0.02}
  )
  f.neon(q => around(6, (c, s) => q.box(c * 0.2, 0.046, s * 0.2, 0.03, 0.006, 0.03, f.c)), 1)
  f.bulb(0, 0.1, 0, 1.2)
}
const oczko: Model = f => {
  f.s.as({gloss: 0.95, season: 'czysty'}, q => {
    for (let i = 0; i < 12; i++) {
      const p = (k: number): Vec => [Math.cos((k / 12) * Math.PI * 2) * 0.2, 0.014, -Math.sin((k / 12) * Math.PI * 2) * 0.14]
      q.tri([0, 0.014, 0], p(i), p(i + 1), '#2f8fae')
    }
  })
  around(13, (c, s, i) => f.s.ico(c * 0.21, 0.016, s * 0.15, 0.03, i % 3 ? Z.kamien : '#8b9080', {squash: 0.65, seed: i, jag: 0.12}))
  f.s.as({season: 'czysty'}, q => {
    for (const [x, z] of [
      [0.07, 0.03],
      [-0.06, -0.04],
      [0.02, -0.07]
    ] as const)
      q.cylinder(x, 0.016, z, 0.028, 0.003, '#5f9c4a', {sides: 7})
    q.ico(0.07, 0.027, 0.03, 0.013, '#f3a9c4')
    // Żaba na dyżurze
    q.ico(-0.06, 0.03, -0.04, 0.017, '#6fae3a', {squash: 0.75})
    both(m => q.box(-0.06 + m * 0.008, 0.04, -0.03, 0.007, 0.008, 0.007, '#d8f07a'))
  })
  f.s.as({season: 'trawa', sway: 0.35}, q => {
    for (let i = 0; i < 6; i++)
      q.box(-0.17 + i * 0.012, 0.01, -0.07 - (i % 2) * 0.02, 0.006, 0.12 + (i % 3) * 0.03, 0.006, '#6f9a3a', {taper: 0.4})
  })
}
const posag: Model = f => {
  const c = '#d8d3c6'
  f.s
    .box(0, 0, 0, 0.17, 0.03, 0.17, shade(c, 0.85))
    .box(0, 0.03, 0, 0.13, 0.15, 0.13, shade(c, 0.92))
    .box(0, 0.18, 0, 0.155, 0.02, 0.155, c, {bottom: true})
  // Dżentelmen bez rąk, za to z postawą
  both(m => f.s.box(m * 0.022, 0.2, 0, 0.032, 0.15, 0.036, c, {taper: 1.1}))
  f.s.box(0, 0.35, 0, 0.09, 0.115, 0.055, c, {taper: 1.2}).cylinder(0, 0.465, 0, 0.017, 0.024, c, {sides: 6}).ico(0, 0.518, 0.004, 0.036, c)
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.055, 0.455, 0],
        [m * 0.075, 0.4, 0.008]
      ],
      0.016,
      c,
      5
    )
  )
  f.s.as({season: 'lisc', hue: 9}, q => q.box(0, 0.335, 0.03, 0.03, 0.036, 0.012, '#5f9636', {taper: 1.2}))
}
const popiersie: Model = f => {
  const c = Z.miedz
  f.s.box(0, 0, 0, 0.13, 0.24, 0.13, Z.beton, {taper: 0.86}).box(0, 0.24, 0, 0.135, 0.018, 0.135, Z.betonC, {bottom: true})
  f.s.as({gloss: 0.35}, q => {
    q.box(0, 0.258, 0, 0.12, 0.06, 0.07, c, {taper: 0.6}).cylinder(0, 0.31, 0, 0.02, 0.03, c, {sides: 6})
    q.ico(0, 0.378, 0, 0.044, c, {detail: 1}).box(0, 0.366, 0.044, 0.012, 0.022, 0.014, c)
    q.box(0, 0.346, 0.04, 0.045, 0.011, 0.014, shade(c, 0.75)).box(0, 0.408, 0, 0.07, 0.02, 0.07, shade(c, 0.85), {taper: 0.6})
  })
  // Gołąb dodaje powagi
  f.s.as({season: 'czysty'}, q => q.ico(0, 0.443, -0.005, 0.02, '#9aa3b0', {squash: 0.8}).ico(0, 0.468, 0.012, 0.011, '#7f8a9a'))
}
const kotKamienny: Model = f => {
  const c = f.c
  f.s.box(0, 0, 0, 0.1, 0.022, 0.13, Z.betonC)
  f.s
    .lathe(
      0,
      0.022,
      -0.008,
      [
        [0.045, 0],
        [0.05, 0.03],
        [0.028, 0.1]
      ],
      c,
      8
    )
    .box(0, 0.022, 0.04, 0.045, 0.02, 0.04, c)
  f.s.ico(0, 0.142, 0.01, 0.032, c, {detail: 1})
  both(m =>
    f.s
      .lathe(
        m * 0.018,
        0.162,
        0.005,
        [
          [0.011, 0],
          [0, 0.025]
        ],
        c,
        4
      )
      .box(m * 0.012, 0.144, 0.038, 0.007, 0.007, 0.006, '#9dff5a')
  )
  pipe(
    f.s,
    [
      [0.03, 0.035, -0.045],
      [0.07, 0.03, -0.02],
      [0.065, 0.03, 0.03]
    ],
    0.009,
    c
  )
}
const wiatraczek: Model = f => {
  f.s.box(0, 0, 0, 0.012, 0.36, 0.012, Z.drewnoJ)
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6) * Math.PI * 2, ((i + 0.75) / 6) * Math.PI * 2]
    const c = i % 2 ? Z.biel : f.c
    const [p, q, o]: [Vec, Vec, Vec] = [
      [Math.cos(a) * 0.09, 0.36 + Math.sin(a) * 0.09, 0.03],
      [Math.cos(b) * 0.055, 0.36 + Math.sin(b) * 0.055, 0.012],
      [0, 0.36, 0.016]
    ]
    f.s.tri(o, p, q, c).tri(o, q, p, shade(c, 0.8))
  }
  f.s.ico(0, 0.36, 0.024, 0.012, Z.zolty)
}
const strach: Model = f => {
  f.s.box(0, 0, 0, 0.018, 0.4, 0.018, Z.drewnoC).box(0, 0.27, 0, 0.32, 0.016, 0.016, Z.drewnoC, {bottom: true})
  f.s.as({sway: 0.12}, q => {
    q.box(0, 0.13, 0, 0.14, 0.16, 0.07, f.c, {taper: 0.75}).box(0, 0.135, 0.037, 0.035, 0.035, 0.004, Z.zolty)
    both(m =>
      q.box(m * 0.105, 0.245, 0, 0.1, 0.05, 0.05, f.c, {bottom: true}).box(m * 0.17, 0.25, 0, 0.035, 0.028, 0.03, '#e6c56a', {bottom: true})
    )
  })
  f.s
    .ico(0, 0.345, 0, 0.044, '#e0c188')
    .cylinder(0, 0.372, 0, 0.072, 0.009, '#a8823c', {sides: 9})
    .cylinder(0, 0.38, 0, 0.04, 0.05, '#a8823c', {r2: 0.03, sides: 8})
  both(m => f.s.box(m * 0.016, 0.348, 0.04, 0.009, 0.009, 0.006, Z.czern))
  f.s.as({season: 'czysty'}, q =>
    q
      .ico(0.13, 0.303, 0, 0.018, Z.czern, {squash: 0.85})
      .ico(0.142, 0.324, 0.004, 0.011, Z.czern)
      .box(0.156, 0.321, 0.006, 0.014, 0.004, 0.004, Z.zolty)
  )
}
const studnia: Model = f => {
  const k = Z.kamien
  f.s.lathe(
    0,
    0,
    0,
    [
      [0.125, 0],
      [0.12, 0.13],
      [0.09, 0.13],
      [0.09, 0.06]
    ],
    [k, shade(k, 1.15), shade(k, 0.55)],
    10
  )
  f.s.cylinder(0, 0.05, 0, 0.088, 0.01, '#2b5a72', {sides: 10})
  both(m => f.s.box(m * 0.105, 0.1, 0, 0.02, 0.29, 0.02, Z.drewnoC))
  f.s
    .barrel(0, 0.29, 0, 0.018, 0.2, Z.drewno, {sides: 6})
    .box(0, 0.185, 0, 0.004, 0.1, 0.004, Z.krem)
    .cylinder(0, 0.14, 0, 0.024, 0.045, Z.drewno, {r2: 0.03, sides: 7, top: Z.czern})
  f.s
    .gable(0, 0.385, 0, 0.29, 0.09, 0.24, f.c, {along: 'x', wall: Z.drewno})
    .box(0, 0.38, 0, 0.29, 0.007, 0.24, shade(f.c, 0.6), {bottom: true})
}
const taczka: Model = f => {
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.04, 0.045, 0.14],
        [m * 0.055, 0.075, 0],
        [m * 0.06, 0.125, -0.19]
      ],
      0.007,
      Z.drewno,
      4
    )
  )
  f.s.as({gloss: 0.3}, q => q.box(0, 0.07, -0.01, 0.1, 0.075, 0.13, f.c, {taper: 1.5, top: Z.ziemia}))
  f.s.barrel(0, 0.04, 0.15, 0.04, 0.02, Z.czern, {along: 'x', sides: 9, cap: Z.stal})
  both(m => f.s.box(m * 0.05, 0, -0.07, 0.01, 0.075, 0.01, Z.stal))
  blooms(f.s, 0, 0.135, -0.01, 0.065, ['#d8453a', '#ffd23f', '#ef8fae'], 5)
}
const ul: Model = f => {
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    f.s.box(x * 0.05, 0, z * 0.045, 0.014, 0.05, 0.014, Z.drewnoC)
  f.s
    .box(0, 0.045, 0, 0.14, 0.085, 0.12, f.c, {bottom: true})
    .box(0, 0.134, 0, 0.14, 0.075, 0.12, shade(f.c, 1.12))
    .box(0, 0.209, 0, 0.17, 0.018, 0.15, Z.stal, {bottom: true})
  f.s.box(0, 0.06, 0.064, 0.07, 0.014, 0.012, Z.czern, {bottom: true}).box(0, 0.048, 0.078, 0.09, 0.006, 0.036, Z.drewno, {bottom: true})
  f.s.as({season: 'czysty', sway: 0.6}, q => {
    for (const [x, y, z] of [
      [0.05, 0.1, 0.1],
      [-0.06, 0.14, 0.09],
      [0.1, 0.17, 0.04],
      [0, 0.24, 0.05]
    ] as const)
      q.box(x, y, z, 0.012, 0.009, 0.009, '#e8b32a', {bottom: true})
  })
}
const budaPsa: Model = f => {
  f.s.box(0, 0.012, 0, 0.18, 0.13, 0.21, f.c, {bottom: true}).gable(0, 0.142, 0, 0.23, 0.075, 0.25, '#7a3b35', {along: 'z', wall: f.c})
  slate(f.s, [[-0.042, 0.02], [0.042, 0.02], [0.042, 0.085], ...oval(0.042, 0.03, 12, 0.085).slice(0, 7)], 0.004, Z.czern, Z.czern, 0.107)
  f.s.as({season: 'czysty'}, q => {
    q.ico(0, 0.056, 0.115, 0.03, '#b07a3f')
      .box(0, 0.045, 0.148, 0.026, 0.02, 0.024, '#e9d3a8')
      .box(0, 0.056, 0.162, 0.01, 0.008, 0.006, Z.czern)
    both(m => q.box(m * 0.026, 0.058, 0.108, 0.012, 0.03, 0.016, '#7f5327', {taper: 0.7}))
  })
  f.screen({x: 0, y: 0.121, z: 0.108, w: 0.1, h: 0.026, ink: '#ffffff', empty: 'PREZES'})
  f.s.cylinder(0.13, 0, 0.09, 0.03, 0.02, Z.czerwien, {r2: 0.024, sides: 8, top: '#7a4a2a'})
}
/** Łabędź z opony: dzieło sztuki użytkowej drugiego obiegu */
const labedz: Model = f => {
  const c = Z.biel
  pipe(
    f.s,
    Array.from({length: 9}, (_, i): Vec => [0, 0.105 - Math.sin((i / 8) * Math.PI) * 0.075, -0.12 + i * 0.03]),
    0.034,
    c,
    6
  )
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.03, 0.07, -0.08],
        [m * 0.085, 0.085, -0.02],
        [m * 0.075, 0.095, 0.06]
      ],
      0.018,
      c,
      5
    )
  )
  pipe(
    f.s,
    [
      [0, 0.09, 0.115],
      [0, 0.17, 0.145],
      [0, 0.25, 0.12],
      [0, 0.285, 0.14],
      [0, 0.27, 0.17]
    ],
    0.018,
    c,
    6
  )
  f.s.ico(0, 0.277, 0.165, 0.025, c).box(0, 0.262, 0.196, 0.018, 0.012, 0.034, Z.pomarancz, {bottom: true, taper: 0.8})
  both(m => f.s.box(m * 0.02, 0.284, 0.178, 0.006, 0.007, 0.006, Z.czern))
  blooms(f.s, 0, 0.075, 0, 0.06, [f.c, '#ffd23f'], 8)
}
const pranie: Model = f => void laundry(f.s, 0, 0, 0.62)
const trampolina: Model = f => void trampoline(f.s, 0, 0, 0.24)
const bocian: Model = f => {
  // Bocianie gniazdo na słupie, z lokatorem
  f.s.cylinder(0, 0, 0, 0.02, 0.82, Z.drewnoC, {sides: 6, r2: 0.016})
  f.s.lathe(
    0,
    0.8,
    0,
    [
      [0.05, 0],
      [0.135, 0.03],
      [0.125, 0.075],
      [0, 0.05]
    ],
    ['#7a6242', '#94784f', '#6b5438'],
    11
  )
  around(9, (c, s, i) =>
    pipe(
      f.s,
      [
        [c * 0.1, 0.84 + (i % 3) * 0.01, s * 0.1],
        [c * 0.165, 0.85 + (i % 2) * 0.02, s * 0.165 + 0.02]
      ],
      0.004,
      '#6b5438',
      3
    )
  )
  f.s.as({season: 'czysty'}, q => {
    both(m => q.box(m * 0.013, 0.86, 0, 0.006, 0.1, 0.006, '#d8452f'))
    q.ico(0, 0.99, -0.01, 0.045, '#f7f5ee', {squash: 0.75}).box(0, 0.965, -0.06, 0.05, 0.026, 0.06, Z.czern, {taper: 0.6})
    pipe(
      q,
      [
        [0, 1, 0.025],
        [0, 1.06, 0.045],
        [0, 1.09, 0.04]
      ],
      0.012,
      '#f7f5ee',
      5
    )
    q.ico(0, 1.1, 0.045, 0.019, '#f7f5ee').box(0, 1.092, 0.095, 0.009, 0.009, 0.075, '#d8452f', {taper: 0.5, bottom: true})
  })
}
const altanka: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.36, 0.028, Z.drewnoJ, {sides: 8})
  around(8, (c, n, i) => {
    s.box(c * 0.31, 0.028, n * 0.31, 0.022, 0.44, 0.022, Z.biel)
    if (i === 1 || i === 2) return
    const [c2, n2] = [Math.cos(((i + 1) / 8) * Math.PI * 2), Math.sin(((i + 1) / 8) * Math.PI * 2)]
    for (const y of [0.09, 0.15])
      pipe(
        s,
        [
          [c * 0.31, y, n * 0.31],
          [c2 * 0.31, y, n2 * 0.31]
        ],
        0.006,
        Z.biel,
        3
      )
  })
  spire(s, 0, 0.465, 0, 0.42, 0.24, f.c, 8, null)
  for (let i = 0; i < 4; i++) {
    const [a, b] = [(i / 4) * Math.PI * 2, ((i + 1) / 4) * Math.PI * 2]
    chain(
      f,
      [Math.cos(a) * 0.33, 0.45, Math.sin(a) * 0.33],
      [Math.cos(b) * 0.33, 0.45, Math.sin(b) * 0.33],
      0.05,
      4,
      () => '#ffd58a',
      0.013,
      0.3
    )
  }
  s.box(0, 0.028, -0.2, 0.26, 0.055, 0.07, Z.drewno)
}
const drzewko: Model = f => {
  f.s.cylinder(0, 0, 0, 0.085, 0.09, '#8f8b86', {sides: 9, r2: 0.1, top: Z.ziemia})
  tree(f.s, 0, 0, 0.62, 4, 'owoc', 0.08)
  // Pomarańcze przymocowane drutem, bo klimat się nie zgodził
  f.s.as({season: 'czysty'}, q => {
    for (const [x, y, z] of [
      [0.1, 0.52, 0.11],
      [-0.08, 0.6, 0.13],
      [0.02, 0.44, 0.14],
      [-0.14, 0.48, 0.03],
      [0.14, 0.6, -0.02],
      [0.03, 0.55, -0.15]
    ] as const)
      q.ico(x, y, z, 0.021, '#f08a24')
  })
}

export const MODELE_OGROD: Record<string, Model> = {
  donica,
  klomb,
  zywoplot,
  'zywoplot-kule': zywoplotKule,
  'kula-zielona': kulaZielona,
  'zielona-ciuchcia': zielonaCiuchcia,
  roza,
  slonecznik,
  'tuja-rzad': tujaRzad,
  pomarancza: drzewko,
  'plot-sztachety': plot('sztachety', null, 0.19),
  'plot-deski': plot('deski', null, 0.27),
  'plot-siatka': plotSiatka,
  'plot-beton': plotBeton,
  murek: plot('mur', T.cegla, 0.17),
  furtka,
  brama,
  'brama-torowa': bramaTorowa,
  pergola,
  parasol,
  lezak,
  hamak,
  hustawka,
  bujak,
  zjezdzalnia,
  trampolina,
  basenik,
  piaskownica,
  grill,
  pingpong,
  stolik,
  trzepak,
  pranie,
  altanka,
  krasnal: krasnal(),
  'krasnal-wedkarz': wedkarz,
  'krasnal-nocny': zLatarka,
  flaming,
  labedz,
  'budka-ptakow': budkaPtakow,
  karmnik,
  bocian,
  fontanna,
  oczko,
  posag,
  popiersie,
  'kot-kamienny': kotKamienny,
  wiatraczek,
  strach,
  studnia,
  taczka,
  ul,
  'buda-psa': budaPsa
}
