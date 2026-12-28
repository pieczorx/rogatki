import {type Shape, shade, type Vec} from '../../kit.ts'
import {arc, around, both, chain, flame, pipe, slate, Z, zar} from './czesci.ts'
import type {Forma, Model} from './forma.ts'

const SNIEG = '#eef3f7'
const IGLY = ['#2f6a44', '#3a7a4e', '#285c3a'] as const

/** Stożkowe piętra choinki od dołu; `lamps` to liczba lampek na każdym */
function fir(f: Forma, h: number, r: number, lamps: number, color: (i: number) => string | undefined): void {
  const {s} = f
  s.cylinder(0, 0, 0, r * 0.13, h * 0.16, Z.drewnoC, {sides: 6})
  const floors = 4
  s.as({season: 'igly', hue: 5}, q => {
    for (let i = 0; i < floors; i++) {
      const k = 1 - i / (floors + 0.6)
      q.lathe(
        0,
        h * (0.12 + i * 0.2),
        0,
        [
          [r * k * 0.5, 0.012],
          [r * k, 0],
          [r * k * 0.34, h * 0.22],
          [0, h * 0.3]
        ],
        [shade(IGLY[i % 3]!, 0.7), IGLY[i % 3]!, shade(IGLY[i % 3]!, 1.12)],
        9,
        i * 0.35
      )
    }
  })
  for (let i = 0; i < floors; i++) {
    const k = 1 - i / (floors + 0.6)
    const n = Math.max(3, Math.round(lamps * k))
    f.neon(
      q =>
        around(
          n,
          (c, z, j) => q.ico(c * r * k * 0.96, h * (0.135 + i * 0.2), z * r * k * 0.96, h * 0.021, color(i * 3 + j) ?? f.c),
          i * 0.7
        ),
      1
    )
    f.bulb(0, h * (0.2 + i * 0.2), 0, r * k * 3.4, color(i))
  }
}

/** Pięcioramienna gwiazda stojąca, licem w obie strony */
function star(s: Shape, y: number, r: number, c: string, z = 0): void {
  slate(
    s,
    Array.from({length: 10}, (_, i): [number, number] => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      return [Math.cos(a) * (i % 2 ? r * 0.44 : r), Math.sin(a) * (i % 2 ? r * 0.44 : r)]
    }),
    r * 0.3,
    shade(c, 0.85),
    c,
    z,
    y
  )
}

const choinka: Model = f => {
  fir(f, 1.15, 0.36, 9, zar)
  f.neon(s => star(s, 1.2, 0.075, '#ffe27a'), 1)
  f.bulb(0, 1.2, 0, 0.7, '#ffd85e')
  for (const [x, z, c] of [
    [0.24, 0.24, '#d8453a'],
    [-0.27, 0.2, '#2f78b0'],
    [0.05, 0.34, '#e0b32c']
  ] as const) {
    f.s.box(x, 0, z, 0.1, 0.075, 0.09, c).box(x, 0, z, 0.018, 0.078, 0.092, Z.biel).box(x, 0, z, 0.102, 0.078, 0.016, Z.biel)
  }
}
/** Jeden kolor od dołu do góry, dla tych, którzy lubią porządek */
const choinkaHju: Model = f => {
  fir(f, 0.72, 0.24, 7, () => undefined)
  f.neon(s => star(s, 0.76, 0.05, f.c), 1)
}
/** Same druty i światło, jak na rynku w każdym mieście od Suwałk po Zgorzelec */
const choinkaRynek: Model = f => {
  const [h, r] = [1.5, 0.38]
  f.s.cylinder(0, 0, 0, 0.018, h, Z.stal, {sides: 5}).cylinder(0, 0, 0, r * 1.05, 0.025, Z.grafit, {sides: 12})
  f.neon(s => {
    around(10, (c, z, i) =>
      pipe(
        s,
        [
          [c * r, 0.03, z * r],
          [0, h, 0]
        ],
        0.0045,
        i % 2 ? f.c : shade(f.c, 0.6),
        3
      )
    )
    for (let i = 0; i < 26; i++) {
      const t = i / 26
      const a = i * 1.1
      const k = r * (1 - t)
      s.ico(Math.cos(a) * k, 0.03 + (h - 0.03) * t, Math.sin(a) * k, 0.018, i % 3 ? f.c : '#ffffff')
    }
    star(s, h + 0.06, 0.1, '#fff3c4')
  }, 1)
  for (const t of [0.12, 0.35, 0.6]) f.bulb(0, h * t, 0, (1 - t) * 1.6)
  f.bulb(0, h + 0.06, 0, 0.8, '#fff0b8')
}

/** Renifer z drutu i lampek; nos czerwony, bo tak trzeba */
const renifer: Model = f => {
  const line = (...p: Vec[]): void => void f.neon(s => pipe(s, p, 0.0095, f.c, 4), 0.95)
  both(m => {
    line([m * 0.045, 0, 0.11], [m * 0.04, 0.17, 0.1])
    line([m * 0.045, 0, -0.13], [m * 0.04, 0.09, -0.15], [m * 0.04, 0.18, -0.12])
    line([m * 0.04, 0.17, 0.1], [m * 0.05, 0.27, 0.09], [m * 0.05, 0.26, -0.13], [m * 0.04, 0.18, -0.12], [m * 0.04, 0.17, 0.1])
    line([m * 0.018, 0.42, 0.15], [m * 0.06, 0.48, 0.12], [m * 0.1, 0.56, 0.12])
    line([m * 0.06, 0.48, 0.12], [m * 0.105, 0.485, 0.16])
  })
  line([0, 0.27, 0.09], [0, 0.4, 0.14], [0, 0.42, 0.19], [0, 0.37, 0.245], [0, 0.35, 0.2], [0, 0.24, 0.12])
  line([-0.05, 0.265, 0], [0, 0.285, 0], [0.05, 0.265, 0])
  f.neon(s => s.ico(0, 0.375, 0.255, 0.019, '#ff3b30'), 1)
  f.bulb(0, 0.24, 0, 0.95).bulb(0, 0.375, 0.26, 0.34, '#ff3b30')
}

const balwan: Model = f => {
  const {s} = f
  s.as({season: 'czysty'}, q => {
    q.ico(0, 0.1, 0, 0.12, SNIEG, {detail: 1, squash: 0.9})
      .ico(0, 0.26, 0, 0.088, SNIEG, {detail: 1})
      .ico(0, 0.385, 0, 0.062, SNIEG, {detail: 1})
    q.box(0, 0.378, 0.078, 0.014, 0.014, 0.055, Z.pomarancz, {taper: 0.6})
    both(m => {
      q.box(m * 0.022, 0.402, 0.052, 0.011, 0.011, 0.01, Z.czern)
      pipe(
        q,
        [
          [m * 0.075, 0.28, 0],
          [m * 0.16, 0.34, 0.02],
          [m * 0.19, 0.39, 0.02]
        ],
        0.006,
        Z.drewnoC,
        3
      )
    })
    for (const y of [0.235, 0.27]) q.box(0, y, 0.084, 0.013, 0.013, 0.01, Z.czern)
    q.cylinder(0, 0.325, 0, 0.06, 0.026, f.c, {sides: 9}).box(0.04, 0.245, 0.062, 0.028, 0.09, 0.012, f.c)
    // Garnek zamiast cylindra: tradycja i oszczędność
    q.cylinder(0, 0.428, 0, 0.05, 0.06, '#3f6fae', {sides: 9, r2: 0.054, top: '#345c92'}).box(0.064, 0.462, 0, 0.026, 0.01, 0.016, Z.czern)
  })
}

/** Dmuchany, podświetlony od środka, lekko sflaczały */
const mikolaj: Model = f => {
  const c = '#d8322c'
  f.neon(
    s => {
      s.lathe(
        0,
        0.05,
        0,
        [
          [0.1, 0],
          [0.155, 0.08],
          [0.14, 0.2],
          [0.075, 0.3]
        ],
        c,
        10
      )
      s.ico(0, 0.41, 0.01, 0.078, '#f3c6a0', {detail: 1})
      s.lathe(
        0,
        0.44,
        -0.005,
        [
          [0.088, 0],
          [0.09, 0.028],
          [0.06, 0.09],
          [0.02, 0.16],
          [0, 0.165]
        ],
        [Z.biel, c, c, c],
        9
      )
      s.ico(0.012, 0.612, 0, 0.026, Z.biel)
      s.lathe(
        0,
        0.27,
        0.045,
        [
          [0, 0],
          [0.06, 0.05],
          [0.066, 0.1],
          [0.02, 0.14]
        ],
        '#fbfaf5',
        8
      )
      both(m => {
        s.ico(m * 0.055, 0.035, 0.035, 0.045, Z.czern, {squash: 0.75}).tube(
          [
            [m * 0.11, 0.3, 0],
            [m * 0.19, 0.26, 0.03],
            [m * 0.2, 0.19, 0.06]
          ],
          0.038,
          c,
          {sides: 6}
        )
        s.ico(m * 0.2, 0.175, 0.065, 0.04, Z.biel)
      })
      s.cylinder(0, 0.155, 0, 0.158, 0.028, Z.czern, {sides: 10})
      s.box(0, 0.152, 0.152, 0.045, 0.036, 0.014, '#ffd23f')
    },
    0.3,
    {sway: 0.05}
  )
  both(m => f.s.box(m * 0.026, 0.42, 0.082, 0.011, 0.014, 0.008, Z.czern))
  f.bulb(0, 0.25, 0.05, 1.2)
}

const laska: Model = f => {
  const n = 14
  const at = (t: number): Vec => {
    if (t < 0.62) return [0, 0.02 + (t / 0.62) * 0.4, 0]
    const a = Math.PI - ((t - 0.62) / 0.38) * Math.PI * 1.1
    return [0.075 + Math.cos(a) * 0.075, 0.42 + Math.sin(a) * 0.075, 0]
  }
  f.neon(s => {
    for (let i = 0; i < n; i++) s.tube([at(i / n), at((i + 0.5) / n), at((i + 1) / n)], 0.021, i % 2 ? '#fbf7ee' : f.c, {sides: 6})
  }, 0.35)
  f.s.lathe(
    0,
    0,
    0,
    [
      [0.05, 0],
      [0.03, 0.03]
    ],
    Z.biel,
    7
  )
  f.bulb(0.04, 0.32, 0, 0.7)
}
const prezent: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.2, 0.15, 0.2, f.c).box(0, 0.15, 0, 0.22, 0.036, 0.22, shade(f.c, 1.12), {bottom: true})
  s.box(0, 0, 0, 0.034, 0.189, 0.224, Z.biel).box(0, 0, 0, 0.224, 0.189, 0.034, Z.biel)
  both(m =>
    s.tube(
      [
        [0, 0.188, 0],
        [m * 0.05, 0.235, 0.01],
        [m * 0.082, 0.212, 0],
        [0, 0.19, 0]
      ],
      0.012,
      Z.biel,
      {sides: 4}
    )
  )
}
/** Wielka bombka, która spadła z jeszcze większej choinki */
const bombka: Model = f => {
  f.neon(s => s.ico(0, 0.17, 0, 0.17, f.c, {detail: 1}), 0.32, {gloss: 0.9})
  f.neon(s => around(12, (c, z, i) => s.box(c * 0.168, 0.155 + (i % 2) * 0.03, z * 0.168, 0.02, 0.02, 0.02, '#fff3c4')), 1)
  f.s.cylinder(0, 0.325, 0, 0.034, 0.034, Z.mosiadz, {sides: 8})
  pipe(
    f.s,
    [
      [-0.02, 0.358, 0],
      [-0.016, 0.39, 0],
      [0.016, 0.39, 0],
      [0.02, 0.358, 0]
    ],
    0.005,
    Z.mosiadz,
    3
  )
  f.bulb(0, 0.17, 0, 1)
}
const wieniec: Model = f => {
  f.s.as({season: 'igly', hue: 4}, s => {
    around(12, (c, y, i) => s.ico(c * 0.085, y * 0.085, 0.022, 0.034, IGLY[i % 3]!, {jag: 0.2, seed: i, squash: 0.9}))
  })
  f.neon(s => around(6, (c, y, i) => s.ico(c * 0.088, y * 0.088, 0.055, 0.011, i % 2 ? '#ffd58a' : f.c), 0.4), 1)
  both(m =>
    f.s
      .box(m * 0.028, -0.115, 0.05, 0.044, 0.034, 0.014, '#c9302c', {bottom: true, taper: 0.7})
      .box(m * 0.016, -0.16, 0.046, 0.016, 0.05, 0.008, '#c9302c', {bottom: true})
  )
  f.bulb(0, 0, 0.07, 0.55)
}
/** Sople z lampek pod okap */
const sople: Model = f => {
  f.s.box(0, 0.012, 0.008, 0.94, 0.008, 0.008, Z.biel, {bottom: true})
  f.neon(s => {
    for (let i = 0; i < 14; i++) {
      const [x, drop] = [-0.44 + i * 0.0677, 0.07 + ((i * 7) % 5) * 0.028]
      s.tube(
        [
          [x, 0.012, 0.012],
          [x, 0.012 - drop, 0.012]
        ],
        0.0065,
        f.c,
        {sides: 4, r2: 0.002}
      )
    }
  }, 0.95)
  for (const x of [-0.3, 0, 0.3]) f.bulb(x, -0.05, 0.03, 0.42)
}

/** Betlejemska, ma ogon i ambicje */
const kometa: Model = f => {
  f.s.cylinder(0, 0, 0, 0.012, 0.62, Z.stal, {sides: 5}).cylinder(0, 0, 0, 0.05, 0.016, Z.grafit, {sides: 8})
  f.neon(s => {
    star(s, 0.68, 0.11, f.c, 0.01)
    for (const [y, k] of [
      [0.7, 1],
      [0.665, 0.8],
      [0.63, 0.62]
    ] as const)
      pipe(
        s,
        [
          [-0.09, y - 0.01, 0],
          [-0.22 * k - 0.05, y - 0.06, 0],
          [-0.36 * k - 0.05, y - 0.16, 0]
        ],
        0.0065,
        shade(f.c, k),
        3
      )
  }, 1)
  f.bulb(0, 0.68, 0.03, 0.9).bulb(-0.22, 0.61, 0, 0.5)
}

// --- Jesień i strachy ---

const dynia: Model = f => {
  const c = '#e07a1f'
  f.s.as({season: 'czysty'}, s => {
    around(8, (x, z, i) => s.ico(x * 0.055, 0.082, z * 0.055, 0.076, i % 2 ? c : shade(c, 0.9), {squash: 1.02}))
    pipe(
      s,
      [
        [0, 0.145, 0],
        [0.004, 0.185, 0],
        [0.025, 0.205, 0]
      ],
      0.012,
      '#5f7a34',
      5
    )
  })
  // Buźka leży tuż przed skórką, a w środku ktoś zostawił świeczkę
  f.neon(s => {
    const tri = (x: number, y: number, k: number): void =>
      void s.tri([x - k, y - k * 0.8, 0.128], [x + k, y - k * 0.8, 0.128], [x, y + k, 0.122], f.c)
    tri(-0.04, 0.112, 0.021)
    tri(0.04, 0.112, 0.021)
    s.quad([-0.055, 0.066, 0.133], [0.055, 0.066, 0.133], [0.066, 0.082, 0.132], [-0.066, 0.082, 0.132], f.c)
    s.quad([-0.036, 0.05, 0.133], [0.036, 0.05, 0.133], [0.05, 0.066, 0.133], [-0.05, 0.066, 0.133], f.c)
  }, 1)
  for (const x of [-0.022, 0.02]) f.s.box(x, 0.07, 0.1345, 0.014, 0.013, 0.002, c, {bottom: true})
  f.bulb(0, 0.08, 0.12, 0.7)
}
const dynie: Model = f => {
  for (const [x, z, k, c] of [
    [-0.1, 0, 1, '#e07a1f'],
    [0.09, 0.03, 0.75, '#d9922a'],
    [0.01, 0.11, 0.5, '#e8dfc8']
  ] as const)
    f.s.as({season: 'czysty'}, s => {
      around(7, (a, b) => s.ico(x + a * 0.05 * k, 0.07 * k, z + b * 0.05 * k, 0.066 * k, c))
      s.box(x, 0.125 * k, z, 0.018 * k, 0.045 * k, 0.018 * k, '#5f7a34')
    })
  f.s.as({season: 'lisc'}, s =>
    s.box(-0.02, 0.004, 0.07, 0.08, 0.004, 0.04, '#6f9a3a').box(0.15, 0.004, -0.04, 0.05, 0.004, 0.06, '#8a9a3a')
  )
}
const duch: Model = f => {
  f.neon(
    s => {
      s.lathe(
        0,
        0.05,
        0,
        [
          [0.1, 0],
          [0.075, 0.1],
          [0.07, 0.2],
          [0.045, 0.265],
          [0, 0.285]
        ],
        f.c,
        9
      )
      around(6, (x, z) =>
        s.lathe(
          x * 0.075,
          0.015,
          z * 0.075,
          [
            [0, 0],
            [0.034, 0.045]
          ],
          f.c,
          5
        )
      )
      both(m =>
        s.tube(
          [
            [m * 0.065, 0.22, 0.02],
            [m * 0.12, 0.235, 0.05]
          ],
          0.02,
          f.c,
          {sides: 5, r2: 0.012}
        )
      )
    },
    0.55,
    {sway: 0.25}
  )
  both(m => f.s.as({season: 'czysty', sway: 0.25}, s => s.box(m * 0.026, 0.245, 0.062, 0.018, 0.028, 0.012, Z.czern)))
  f.s.as({season: 'czysty', sway: 0.25}, s => s.box(0, 0.2, 0.072, 0.02, 0.026, 0.01, Z.czern))
  f.bulb(0, 0.2, 0, 0.95)
}
const nagrobek: Model = f => {
  const c = Z.kamien
  f.s.box(0, 0, -0.01, 0.25, 0.03, 0.12, shade(c, 0.82))
  slate(
    f.s,
    [[-0.095, 0], [0.095, 0], [0.095, 0.2], ...arc(0, 0.2, 0.095, 0, 180, 8).slice(1, -1), [-0.095, 0.2]],
    0.05,
    shade(c, 0.9),
    c,
    -0.01,
    0.025
  )
  f.screen({x: 0, y: 0.17, z: 0.0165, w: 0.165, h: 0.13, ink: '#3a3540', empty: 'TU LEŻY MÓJ BUDŻET'})
  f.s.as({season: 'trawa', sway: 0.2}, s =>
    s.box(-0.1, 0, 0.07, 0.012, 0.05, 0.012, '#6f9a3a', {taper: 0.3}).box(0.08, 0, 0.08, 0.012, 0.04, 0.012, '#5f8a34', {taper: 0.3})
  )
  // Dłoń macha, jakby ktoś chciał zwrotu podatku
  f.s.as({season: 'czysty'}, s => {
    s.box(0.055, 0, 0.09, 0.026, 0.06, 0.02, '#8fae7a')
    for (let i = 0; i < 4; i++) s.box(0.045 + i * 0.0085, 0.055, 0.09, 0.006, 0.026 + (i % 2) * 0.006, 0.008, '#8fae7a')
  })
}
const lisciekupa: Model = f => {
  f.s.as({season: 'czysty'}, s => {
    s.ico(0, 0.025, 0, 0.16, ['#c9722a', '#d99a32', '#a8482a', '#e0b23a'], {squash: 0.62, jag: 0.22, seed: 3, detail: 1})
    around(9, (c, z, i) =>
      s.box(c * (0.18 + (i % 3) * 0.03), 0.004, z * (0.18 + (i % 2) * 0.04), 0.03, 0.004, 0.024, ['#d99a32', '#c9722a', '#a8482a'][i % 3]!)
    )
    // Uszy i ogon: ktoś tu już zamieszkał
    s.ico(0.03, 0.115, 0.05, 0.03, '#8a5a34').lathe(
      0.03,
      0.135,
      0.05,
      [
        [0.02, 0],
        [0, 0.03]
      ],
      '#8a5a34',
      4
    )
    both(m => s.box(0.03 + m * 0.012, 0.118, 0.078, 0.007, 0.007, 0.005, Z.czern))
  })
  pipe(
    f.s,
    [
      [-0.18, 0, -0.03],
      [-0.1, 0.36, -0.1]
    ],
    0.007,
    Z.drewno,
    4
  )
  for (let i = -3; i <= 3; i++)
    pipe(
      f.s,
      [
        [-0.18, 0.05, -0.03],
        [-0.19 + i * 0.012, 0.005, -0.015 + i * 0.012]
      ],
      0.0035,
      Z.czerwien,
      3
    )
}
const bela: Model = f => {
  const c = '#d9b45a'
  f.s.barrel(0, 0.13, 0, 0.13, 0.2, c, {sides: 12, cap: shade(c, 0.86)})
  for (const m of [1, -1])
    for (const r of [0.095, 0.055])
      pipe(
        f.s,
        Array.from({length: 11}, (_, i): Vec => [
          m * 0.101,
          0.13 + Math.sin((i / 10) * Math.PI * 2) * r,
          Math.cos((i / 10) * Math.PI * 2) * r
        ]),
        0.0045,
        shade(c, 0.68),
        3
      )
  for (const x of [-0.05, 0.05]) f.s.barrel(x, 0.13, 0, 0.1325, 0.008, shade(c, 0.75), {sides: 12})
}
const dozynki: Model = f => {
  const c = '#dcb34a'
  f.s.box(0, 0, 0, 0.26, 0.04, 0.2, Z.drewno)
  around(6, (x, z) =>
    pipe(
      f.s,
      [
        [x * 0.11, 0.05, z * 0.11],
        [x * 0.115, 0.17, z * 0.115],
        [x * 0.065, 0.29, z * 0.065],
        [0, 0.34, 0]
      ],
      0.015,
      c,
      5
    )
  )
  pipe(
    f.s,
    Array.from({length: 11}, (_, i): Vec => [Math.cos((i / 10) * Math.PI * 2) * 0.115, 0.055, Math.sin((i / 10) * Math.PI * 2) * 0.115]),
    0.022,
    shade(c, 0.9),
    5
  )
  f.s.as({season: 'czysty'}, s =>
    around(12, (x, z, i) => s.ico(x * 0.128, 0.076, z * 0.128, 0.019, ['#d8453a', '#6f9a3a', '#4a78c9', '#ffd23f'][i % 4]!, {seed: i}), 0.2)
  )
  f.s.box(0, 0.34, 0, 0.014, 0.075, 0.014, c).box(0, 0.375, 0, 0.05, 0.014, 0.014, c, {bottom: true})
}

// --- Wiosna i lato ---

const pisanka: Model = f => {
  const c = f.c
  f.s.as({gloss: 0.5}, s =>
    s.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.105, 0.055],
        [0.12, 0.12],
        [0.112, 0.17],
        [0.09, 0.225],
        [0.05, 0.275],
        [0, 0.292]
      ],
      [c, Z.biel, shade(c, 1.2), Z.biel, c, shade(c, 1.2)],
      12
    )
  )
  f.s.as({season: 'czysty'}, s => {
    around(8, (x, z, i) => s.ico(x * 0.118, 0.145, z * 0.118, 0.015, i % 2 ? '#ffd23f' : '#4aa8ff'))
    around(6, (x, z) => s.ico(x * 0.073, 0.25, z * 0.073, 0.011, '#ffd23f'))
  })
  around(9, (x, z, i) => f.s.box(x * 0.1, 0, z * 0.1, 0.012, 0.045 + (i % 3) * 0.012, 0.012, '#7fae3a', {taper: 0.3}))
}
const zajac: Model = f => {
  const c = f.c
  f.s.ico(0, 0.1, -0.01, 0.092, c, {detail: 1, squash: 1.05}).ico(0, 0.235, 0.025, 0.062, c, {detail: 1})
  both(m => {
    f.s.lathe(
      m * 0.028,
      0.275,
      0.01,
      [
        [0.013, 0],
        [0.024, 0.06],
        [0.014, 0.125],
        [0, 0.145]
      ],
      c,
      6
    )
    f.s.box(m * 0.028, 0.3, 0.034, 0.016, 0.075, 0.004, '#f3a9b8').ico(m * 0.055, 0.03, 0.075, 0.034, c, {squash: 0.7})
    f.s.box(m * 0.026, 0.245, 0.078, 0.012, 0.014, 0.008, Z.czern).box(m * 0.0065, 0.196, 0.083, 0.011, 0.018, 0.006, '#ffffff')
  })
  f.s.box(0, 0.222, 0.084, 0.016, 0.011, 0.008, '#e5788f').ico(0, 0.075, -0.1, 0.032, Z.biel)
  // Koszyk z czekoladą, już nadgryziony
  f.s.cylinder(0.12, 0, 0.06, 0.038, 0.045, '#b5813f', {r2: 0.05, sides: 9, top: '#7fae3a'})
  for (const [x, z, k] of [
    [0.105, 0.05, '#ff7ad1'],
    [0.138, 0.055, '#ffd23f'],
    [0.12, 0.082, '#4aa8ff']
  ] as const)
    f.s.ico(x, 0.055, z, 0.019, k, {squash: 1.2})
}
/** Palma jak z konkursu na Kurpiach */
const palma: Model = f => {
  f.s.cylinder(0, 0, 0, 0.03, 0.05, '#b5613c', {r2: 0.038, sides: 8}).cylinder(0, 0.04, 0, 0.011, 0.95, Z.lisc, {sides: 5})
  const paints = [f.c, '#ffd23f', '#e0509a', '#4a78c9', '#f5f0e2', '#e5822c'] as const
  for (let i = 0; i < 12; i++)
    f.s.as({season: 'czysty', sway: 0.05}, s =>
      s.cylinder(0, 0.16 + i * 0.058, 0, 0.034 - (i % 2) * 0.006, 0.05, paints[i % paints.length]!, {sides: 7, r2: 0.024})
    )
  f.s.as({season: 'trawa', sway: 0.35}, s =>
    around(9, (x, z) =>
      pipe(
        s,
        [
          [0, 0.86, 0],
          [x * 0.04, 0.98, z * 0.04],
          [x * 0.085, 1.03, z * 0.085]
        ],
        0.005,
        '#8fae4a',
        3
      )
    )
  )
}
const marzanna: Model = f => {
  f.s.box(0, 0, 0, 0.016, 0.42, 0.016, Z.drewnoC).box(0, 0.29, 0, 0.26, 0.014, 0.014, Z.drewnoC, {bottom: true})
  f.s.as({sway: 0.16}, s => {
    s.lathe(
      0,
      0.08,
      0,
      [
        [0.115, 0],
        [0.05, 0.17],
        [0.05, 0.24],
        [0, 0.25]
      ],
      [f.c, f.c, Z.biel],
      9
    )
    s.lathe(
      0,
      0.1,
      0,
      [
        [0.113, 0],
        [0.1, 0.03]
      ],
      '#ffd23f',
      9
    )
    both(m =>
      s
        .box(m * 0.1, 0.272, 0, 0.1, 0.044, 0.04, Z.biel, {bottom: true})
        .box(m * 0.155, 0.28, 0, 0.03, 0.026, 0.026, '#e0c188', {bottom: true})
    )
  })
  f.s.ico(0, 0.375, 0, 0.044, '#e6cf98')
  around(9, (x, z, i) => f.s.ico(x * 0.04, 0.412, z * 0.04, 0.014, ['#e0509a', '#ffd23f', '#d8453a'][i % 3]!))
  both(m => {
    f.s.box(m * 0.015, 0.378, 0.041, 0.01, 0.01, 0.005, Z.czern)
    pipe(
      f.s,
      [
        [m * 0.036, 0.38, 0.005],
        [m * 0.05, 0.33, 0.02],
        [m * 0.046, 0.27, 0.035]
      ],
      0.0085,
      '#d9b45a',
      4
    )
  })
}
const serce: Model = f => {
  const p = (k: number): [number, number][] => [
    [0, -0.15 * k],
    [0.14 * k, 0.01 * k],
    ...arc(0.075 * k, 0.055 * k, 0.078 * k, -25, 180, 7),
    ...arc(-0.075 * k, 0.055 * k, 0.078 * k, 25, 205, 7),
    [-0.14 * k, 0.01 * k]
  ]
  f.s.cylinder(0, 0, 0, 0.075, 0.02, Z.biel, {sides: 10}).box(0, 0.015, 0, 0.016, 0.07, 0.016, Z.stal)
  f.neon(s => slate(s, p(1.2), 0.05, shade(f.c, 0.7), f.c, 0, 0.255), 0.5)
  for (const z of [1, -1])
    f.neon(s => {
      const pts = p(1.03)
      for (let i = 0; i < pts.length; i += 2) s.box(pts[i]![0], 0.249 + pts[i]![1], z * 0.03, 0.013, 0.013, 0.012, '#fff3dc')
    }, 1)
  f.bulb(0, 0.27, 0.03, 1)
}
const jednorozec: Model = f => {
  f.neon(
    s => {
      s.tube(
        Array.from({length: 13}, (_, i): Vec => [Math.cos((i / 12) * Math.PI * 2) * 0.13, 0.05, Math.sin((i / 12) * Math.PI * 2) * 0.17]),
        0.05,
        '#fbf6fa',
        {sides: 7}
      )
      s.tube(
        [
          [0, 0.07, 0.16],
          [0, 0.2, 0.2],
          [0, 0.29, 0.19]
        ],
        0.042,
        '#fbf6fa',
        {sides: 7}
      )
        .ico(0, 0.31, 0.215, 0.05, '#fbf6fa', {detail: 1})
        .ico(0, 0.29, 0.262, 0.032, '#f7c9dc')
      s.lathe(
        0,
        0.35,
        0.215,
        [
          [0.015, 0],
          [0, 0.085]
        ],
        '#ffd23f',
        6
      )
      for (const [i, c] of [f.c, '#ffd23f', '#5fd0ff', '#b88cff'].entries())
        s.ico(0, 0.35 - i * 0.055, 0.165 - Math.abs(i - 1) * 0.006, 0.03, c)
      for (const [i, c] of [f.c, '#ffd23f', '#5fd0ff'].entries())
        s.tube(
          [
            [0, 0.08, -0.19],
            [(i - 1) * 0.04, 0.16, -0.24],
            [(i - 1) * 0.07, 0.1, -0.29]
          ],
          0.016,
          c,
          {sides: 5}
        )
    },
    0.12,
    {gloss: 0.5}
  )
  both(m => f.s.box(m * 0.042, 0.318, 0.236, 0.008, 0.014, 0.012, Z.czern))
  f.bulb(0, 0.2, 0.1, 0.8)
}
const zamekPiasek: Model = f => {
  const c = '#e0c48a'
  f.s.box(0, 0, 0, 0.36, 0.022, 0.32, shade(c, 0.94), {taper: 0.92}).box(0, 0.02, 0, 0.2, 0.1, 0.17, c, {taper: 0.94})
  for (const [x, z, h] of [
    [-0.11, 0.09, 0.15],
    [0.11, 0.09, 0.15],
    [-0.11, -0.09, 0.17],
    [0.11, -0.09, 0.17],
    [0, -0.02, 0.22]
  ] as const) {
    f.s.cylinder(x, 0.02, z, 0.042, h, c, {r2: 0.034, sides: 8}).lathe(
      x,
      0.02 + h,
      z,
      [
        [0.04, 0],
        [0, 0.055]
      ],
      shade(c, 0.9),
      8
    )
  }
  f.s.box(0, 0.02, 0.087, 0.04, 0.055, 0.008, shade(c, 0.6))
  f.s
    .box(0, 0.29, -0.02, 0.004, 0.08, 0.004, Z.drewno)
    .as({sway: 0.3}, s => s.box(0.024, 0.338, -0.02, 0.045, 0.028, 0.003, f.c, {bottom: true}))
  f.s.cylinder(0.2, 0, 0.12, 0.028, 0.045, f.c, {r2: 0.036, sides: 8, top: c}).box(-0.19, 0.004, 0.14, 0.03, 0.008, 0.08, Z.blekit)
}
const latawiec: Model = f => {
  // Sznurek trzyma kamień, bo właściciel poszedł po gofra
  f.s.ico(0, 0.02, 0, 0.04, Z.kamien, {squash: 0.7})
  pipe(
    f.s,
    [
      [0, 0.03, 0],
      [0.09, 0.4, -0.05],
      [0.24, 0.95, -0.12]
    ],
    0.0022,
    Z.biel,
    3
  )
  const [cx, cy, cz] = [0.26, 1.02, -0.13]
  f.s.as({sway: 0.55, season: 'czysty'}, s => {
    const [t, r, b, l]: Vec[] = [
      [cx, cy + 0.16, cz],
      [cx + 0.11, cy + 0.03, cz],
      [cx - 0.02, cy - 0.17, cz + 0.05],
      [cx - 0.12, cy + 0.03, cz + 0.02]
    ] as Vec[]
    const m: Vec = [cx, cy + 0.03, cz + 0.022]
    for (const [a, q, c] of [
      [t, l, f.c],
      [r, t, '#ffd23f'],
      [l, b, '#ffd23f'],
      [b, r, f.c]
    ] as const)
      s.tri(m, a!, q!, c).tri(m, q!, a!, shade(c, 0.85))
    pipe(s, [b!, [cx - 0.06, cy - 0.27, cz + 0.06], [cx, cy - 0.37, cz + 0.05], [cx - 0.05, cy - 0.47, cz + 0.06]], 0.003, Z.biel, 3)
    for (const [i, y] of [0.27, 0.37, 0.46].entries())
      s.box(cx - 0.05 + (i % 2) * 0.045, cy - y, cz + 0.055, 0.05, 0.018, 0.004, i % 2 ? f.c : '#4aa8ff', {bottom: true})
  })
}

/** Skrzynka z rakietami, która nigdy nie wystrzeliła do końca */
const fajerwerki: Model = f => {
  f.s.box(0, 0, 0, 0.18, 0.09, 0.18, '#8f2f2a', {top: Z.czern}).box(0, 0.03, 0.091, 0.12, 0.034, 0.003, '#ffd23f')
  const tops: Vec[] = [
    [-0.16, 0.92, 0.02],
    [0.14, 1.04, -0.05],
    [0.0, 0.72, 0.1]
  ]
  f.neon(s => {
    for (const [k, [x, y, z]] of tops.entries()) {
      const c = [f.c, '#ffd23f', '#4fd8ff'][k]!
      pipe(
        s,
        [
          [x * 0.15, 0.09, z * 0.3],
          [x * 0.5, y * 0.55, z * 0.6],
          [x, y, z]
        ],
        0.0028,
        shade(c, 0.55),
        3
      )
      for (let i = 0; i < 12; i++) {
        const [a, b] = [i * 2.4, Math.acos(1 - (2 * (i + 0.5)) / 12)]
        const d: Vec = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)]
        const r = 0.13 - k * 0.018
        s.tube(
          [
            [x + d[0] * r * 0.25, y + d[1] * r * 0.25, z + d[2] * r * 0.25],
            [x + d[0] * r, y + d[1] * r - 0.012, z + d[2] * r]
          ],
          0.0035,
          c,
          {sides: 3, caps: false}
        )
        s.box(x + d[0] * r, y + d[1] * r - 0.018, z + d[2] * r, 0.012, 0.012, 0.012, '#fff6dc')
      }
    }
  }, 1)
  for (const [k, p] of tops.entries()) f.bulb(...p, 0.85, k ? ['#ffd23f', '#4fd8ff'][k - 1]! : undefined)
}
const balony: Model = f => {
  f.s.box(0, 0, 0, 0.07, 0.04, 0.07, f.c)
  const all: [number, number, number, string][] = [
    [-0.09, 0.56, 0.02, f.c],
    [0.08, 0.6, 0.03, '#ffd23f'],
    [0, 0.7, -0.04, '#4aa8ff'],
    [0.02, 0.5, 0.09, '#ff7ad1'],
    [-0.03, 0.62, 0.08, '#5fd07a']
  ]
  f.s.as({season: 'czysty', sway: 0.5}, s => {
    for (const [x, y, z] of all)
      pipe(
        s,
        [
          [0, 0.04, 0],
          [x * 0.5, y * 0.55, z * 0.5],
          [x, y - 0.075, z]
        ],
        0.0018,
        Z.biel,
        3
      )
  })
  f.s.as({season: 'czysty', sway: 0.5, gloss: 0.8}, s => {
    for (const [x, y, z, c] of all)
      s.lathe(
        x,
        y - 0.08,
        z,
        [
          [0.006, 0],
          [0.05, 0.05],
          [0.06, 0.09],
          [0.042, 0.13],
          [0, 0.146]
        ],
        c,
        8
      )
  })
}
/** Szopka z oświetleniem i osłem, który nie prosił o rozgłos */
const szopka: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.42, 0.014, 0.26, '#d9b45a').box(0, 0.014, -0.115, 0.38, 0.24, 0.016, Z.drewnoC)
  both(m => s.box(m * 0.18, 0.014, 0.1, 0.018, 0.24, 0.018, Z.drewnoC).box(m * 0.186, 0.014, -0.01, 0.012, 0.24, 0.2, Z.drewno))
  s.gable(0, 0.254, 0, 0.46, 0.11, 0.3, '#c9a24a', {along: 'x', wall: Z.drewnoC})
  f.neon(q => star(q, 0.41, 0.055, f.c, 0.15), 1)
  s.box(0, 0.014, 0.03, 0.075, 0.034, 0.045, Z.drewno, {taper: 1.3, top: '#e6cf98'})
  s.ico(0, 0.056, 0.03, 0.014, '#f0c39a')
  for (const [x, c] of [
    [-0.075, '#3f6fae'],
    [0.075, '#8a5a34']
  ] as const)
    s.lathe(
      x,
      0.014,
      0,
      [
        [0.03, 0],
        [0.018, 0.08]
      ],
      c,
      7
    ).ico(x, 0.108, 0, 0.019, '#f0c39a')
  s.box(-0.135, 0.05, -0.05, 0.035, 0.04, 0.075, '#8b8790').box(-0.135, 0.085, 0, 0.022, 0.028, 0.034, '#8b8790')
  both(m =>
    s
      .box(-0.135 + m * 0.008, 0.112, -0.006, 0.006, 0.03, 0.006, '#8b8790')
      .box(-0.135 + m * 0.011, 0.014, -0.05, 0.008, 0.04, 0.05, '#77737c')
  )
  f.neon(q => q.box(0, 0.235, -0.1, 0.3, 0.008, 0.012, '#ffd58a', {bottom: true}), 0.9)
  f.bulb(0, 0.12, 0.05, 0.9, '#ffbf6a').bulb(0, 0.41, 0.16, 0.5)
}
/** Kolorowy odpust: łuk z żarówek nad wejściem */
const brama: Model = f => {
  both(m => f.s.box(m * 0.42, 0, 0, 0.035, 0.7, 0.035, Z.biel).box(m * 0.42, 0, 0, 0.09, 0.03, 0.09, Z.grafit))
  const top = arc(0, 0.68, 0.42, 0, 180, 12, 0.2)
  pipe(
    f.s,
    top.map(([x, y]): Vec => [x, y, 0]),
    0.016,
    Z.biel,
    4
  )
  f.neon(s => {
    for (const [i, [x, y]] of top.entries()) both(m => s.ico(x, y + 0.004, m * 0.02, 0.017, i % 2 ? '#ffe9a8' : f.c))
    for (let i = 0; i < 5; i++) both(m => s.ico(m * 0.42, 0.14 + i * 0.115, 0.022, 0.013, i % 2 ? '#ffe9a8' : f.c))
  }, 1)
  f.s.box(0, 0.68, 0, 0.62, 0.115, 0.018, shade('#c9302c', 0.9), {bottom: true})
  for (const z of [1, -1])
    f.screen({
      x: 0,
      y: 0.7375,
      z: z * 0.0105,
      w: 0.58,
      h: 0.095,
      turn: z > 0 ? 0 : Math.PI,
      ink: '#fff4d2',
      neon: 0.3,
      empty: 'ZAPRASZAMY (PŁATNE)'
    })
  f.bulb(0, 0.88, 0, 1).bulb(-0.36, 0.7, 0, 0.7).bulb(0.36, 0.7, 0, 0.7)
}
const lampkiPlot: Model = f => {
  // Płotek z lampkami, żeby zaspa wiedziała, gdzie jest granica
  for (let i = 0; i < 7; i++) f.s.box(-0.42 + i * 0.14, 0, 0, 0.045, 0.17 + (i % 2) * 0.02, 0.014, Z.biel, {taper: 0.8})
  for (const y of [0.05, 0.12]) f.s.box(0, y, -0.01, 0.92, 0.016, 0.01, Z.biel, {bottom: true})
  for (let i = 0; i < 3; i++) chain(f, [-0.42 + i * 0.28, 0.185, 0.014], [-0.14 + i * 0.28, 0.185, 0.014], 0.035, 4, zar, 0.012, 0.26)
}
const zniczDynia: Model = f => {
  f.s.box(0, 0, 0, 0.16, 0.012, 0.16, Z.betonC)
  f.s.lathe(
    0,
    0.012,
    0,
    [
      [0.05, 0],
      [0.062, 0.05],
      [0.036, 0.07],
      [0.036, 0.15],
      [0.045, 0.16],
      [0, 0.165]
    ],
    '#7a3b2a',
    8
  )
  flame(f, 0, 0.17, 0, 0.09, ['#38ff9a', '#d8ffe8'])
  f.bulb(0, 0.21, 0, 0.7, '#4dffa8')
  f.s.as({season: 'czysty'}, s => around(5, (c, z) => s.ico(c * 0.07, 0.02, z * 0.07, 0.016, '#e9e4d4', {squash: 0.8})))
}

export const MODELE_SWIETA: Record<string, Model> = {
  choinka,
  'choinka-hju': choinkaHju,
  'choinka-rynek': choinkaRynek,
  renifer,
  balwan,
  mikolaj,
  laska,
  prezent,
  bombka,
  wieniec,
  sople,
  kometa,
  szopka,
  'plotek-lampki': lampkiPlot,
  fajerwerki,
  balony,
  'serce-walentynki': serce,
  pisanka,
  zajac,
  'palma-wielkanocna': palma,
  marzanna,
  jednorozec,
  'zamek-z-piasku': zamekPiasek,
  latawiec,
  'brama-odpust': brama,
  bela,
  dozynki,
  'kupa-lisci': lisciekupa,
  dynia,
  dynie,
  duch,
  nagrobek,
  'zielony-plomien': zniczDynia
}
