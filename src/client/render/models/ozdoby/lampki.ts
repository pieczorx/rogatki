import {shade, type Vec} from '../../kit.ts'
import {hash} from '../../../../shared/random.ts'
import {around, both, chain, globe, pipe, post, shadeLamp, slate, Z, zar} from './czesci.ts'
import type {Model} from './forma.ts'

/** Mleczna kula na podstawce */
const hjuKula: Model = f => {
  f.s.cylinder(0, 0, 0, 0.062, 0.018, '#e9e7e1', {sides: 9, r2: 0.055})
  globe(f, 0, 0.098, 0, 0.09, 0.8)
}

const hjuKostka: Model = f => {
  f.neon(q => q.bevel(0, 0.012, 0, 0.17, 0.165, 0.17, f.c, {r: 0.022, edge: shade(f.c, 1.15)}), 0.8)
  f.s.box(0, 0, 0, 0.13, 0.013, 0.13, '#e9e7e1')
  f.bulb(0, 0.1, 0, 0.8)
}

/** Słupek świecący na całej długości */
const hjuSlup: Model = f => {
  f.s.cylinder(0, 0, 0, 0.055, 0.02, Z.grafit, {sides: 8})
  f.neon(q => q.cylinder(0, 0.02, 0, 0.026, 0.62, f.c, {sides: 7}), 0.95)
  f.s.cylinder(0, 0.64, 0, 0.028, 0.012, Z.grafit, {sides: 7})
  f.bulb(0, 0.2, 0, 0.6).bulb(0, 0.48, 0, 0.6)
}

const hjuTasma: Model = f => {
  f.s.box(0, 0, 0, 0.9, 0.012, 0.03, '#d8d6cf')
  f.neon(q => q.box(0, 0.012, 0, 0.88, 0.012, 0.018, f.c), 1)
  for (const x of [-0.32, 0, 0.32]) f.bulb(x, 0.03, 0, 0.36)
}

/** Sześciokąty na ścianę: każdy o ton inny */
const hjuPanele: Model = f => {
  const hex = (cx: number, cy: number, k: number): void => {
    const p = Array.from({length: 6}, (_, i): [number, number] => {
      const a = ((i + 0.5) / 6) * Math.PI * 2
      return [cx + Math.cos(a) * 0.062, cy + Math.sin(a) * 0.062]
    })
    f.neon(q => slate(q, p, 0.018, shade(f.c, 0.7 * k), shade(f.c, k), 0.012), 0.75)
  }
  const [w, h] = [0.115, 0.1]
  ;[
    [0, 0, 1],
    [1, 0, 0.8],
    [-1, 0, 0.88],
    [0.5, 1, 0.92],
    [-0.5, 1, 0.7],
    [1.5, 1, 0.65],
    [-0.5, -1, 0.95],
    [0.5, -1, 0.72]
  ].forEach(([x, y, k]) => hex(x! * w, y! * h, k!))
  f.bulb(0, 0, 0.05, 0.85)
}

/** Listwa pod gzyms */
const listwa: Model = f => {
  f.s.box(0, -0.012, 0.012, 0.94, 0.03, 0.024, '#d8d6cf', {bottom: true})
  f.neon(q => q.box(0, -0.007, 0.027, 0.92, 0.02, 0.01, f.c, {bottom: true}), 1)
  for (const x of [-0.32, 0, 0.32]) f.bulb(x, 0, 0.05, 0.42)
}

const wZiemi: Model = f => {
  f.s.cylinder(0, 0, 0, 0.05, 0.01, Z.stal, {sides: 9})
  f.neon(q => q.cylinder(0, 0.008, 0, 0.036, 0.006, f.c, {sides: 9}), 1)
  f.bulb(0, 0.03, 0, 0.42)
}

/** Kołek z żarówką: sadzi się je rzędem jak rzodkiewki */
const kolek: Model = f => {
  f.s.box(0, 0, 0, 0.012, 0.09, 0.012, Z.czern)
  f.neon(
    q =>
      q.lathe(
        0,
        0.09,
        0,
        [
          [0.012, 0],
          [0.03, 0.03],
          [0.02, 0.055],
          [0, 0.065]
        ],
        f.c,
        6
      ),
    0.95
  )
  f.s.cylinder(0, 0.138, 0, 0.036, 0.012, Z.czern, {r2: 0.01, sides: 6})
  f.bulb(0, 0.118, 0, 0.4)
}

const girlanda =
  (paint: (i: number) => string | undefined, n: number, size: number, wood: string): Model =>
  f => {
    both(m => {
      post(f.s, 0.66, {x: m * 0.48, r: 0.012, foot: 0.04, color: wood, sides: 5})
      f.s.ico(m * 0.48, 0.67, 0, 0.018, wood)
    })
    chain(f, [-0.48, 0.65, 0], [0.48, 0.65, 0], 0.13, n, paint, size, 0.36)
  }

/** Gwiaździsta kurtyna: trzy sznurki jeden pod drugim */
const kurtyna: Model = f => {
  both(m => f.s.box(m * 0.46, 0, 0, 0.02, 0.76, 0.02, Z.grafit))
  f.s.box(0, 0.75, 0, 0.94, 0.012, 0.012, Z.grafit, {bottom: true})
  for (let i = 0; i < 9; i++) {
    const x = -0.4 + i * 0.1
    const drop = 0.16 + ((i * 5) % 4) * 0.09
    f.s.box(x, 0.75 - drop, 0, 0.003, drop, 0.003, Z.stal)
    for (let k = 1; k <= 3; k++) f.neon(q => q.ico(x, 0.75 - (drop * k) / 3, 0, 0.011, f.c), 1)
    if (i % 2 === 0) f.bulb(x, 0.75 - drop * 0.7, 0, 0.32)
  }
}

const lawa: Model = f => {
  const {s} = f
  s.lathe(
    0,
    0,
    0,
    [
      [0.06, 0],
      [0.032, 0.09],
      [0.05, 0.13]
    ],
    '#c3ccd6',
    9
  )
  f.neon(
    q =>
      q.lathe(
        0,
        0.13,
        0,
        [
          [0.05, 0],
          [0.062, 0.05],
          [0.026, 0.27]
        ],
        shade(f.c, 0.45),
        9
      ),
    0.45
  )
  // Bąble wystają odrobinę przed szkło, bo przez nieprzezroczystą bryłę i tak by ich nie było widać
  f.neon(q => {
    q.ico(0.012, 0.19, 0.022, 0.045, f.c, {squash: 1.2}).ico(-0.012, 0.285, 0.014, 0.034, f.c, {squash: 1.3})
    q.ico(0.004, 0.35, 0.01, 0.022, f.c).ico(-0.008, 0.225, -0.02, 0.044, f.c, {squash: 1.3})
  }, 1)
  s.lathe(
    0,
    0.4,
    0,
    [
      [0.027, 0],
      [0.014, 0.06],
      [0, 0.062]
    ],
    '#c3ccd6',
    9
  )
  f.bulb(0, 0.27, 0, 0.7)
}

/** Kula z lusterek na wysięgniku; światło krąży pod nią */
const dysko: Model = f => {
  const {s} = f
  post(s, 0.84, {x: -0.16, r: 0.012, foot: 0.05, color: Z.czern})
  pipe(
    s,
    [
      [-0.16, 0.82, 0],
      [-0.13, 0.88, 0],
      [0, 0.88, 0],
      [0, 0.8, 0]
    ],
    0.007,
    Z.czern
  )
  const n = 9
  f.gloss(q => {
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < n; i++) {
        const at = (a: number, b: number): Vec => {
          const [u, v] = [(a / n) * Math.PI * 2, (b / 6) * Math.PI]
          return [Math.cos(u) * Math.sin(v) * 0.1, 0.71 + Math.cos(v) * 0.1, Math.sin(u) * Math.sin(v) * 0.1]
        }
        const c = ['#dfe6ee', '#aab6c4', '#8592a4', '#f4f7fa'][hash(i, k, 5) % 4]!
        q.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), c)
      }
  }, 1)
  f.neon(q => around(6, (x, z, i) => q.ico(x * 0.1, 0.71 + ((i % 3) - 1) * 0.05, z * 0.1, 0.014, i % 2 ? f.c : zar(i)), 0.3), 1)
  f.bulb(0, 0.71, 0, 1.1)
}

/** Skrzynka i wachlarz wiązek nad nią */
const laser: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.14, 0.06, 0.1, Z.czern, {top: Z.grafit})
  s.box(0, 0.06, 0, 0.05, 0.03, 0.05, Z.grafit)
  f.neon(q => {
    for (const [i, a] of [-0.62, -0.3, 0, 0.3, 0.62].entries()) {
      const c = i % 2 ? shade(f.c, 0.8) : f.c
      q.tube(
        [
          [0, 0.088, 0],
          [Math.sin(a) * 0.92, 0.088 + Math.cos(a) * 0.92, 0]
        ],
        0.004,
        c,
        {sides: 3, caps: false, r2: 0.0015}
      )
    }
    q.box(0, 0.09, 0, 0.024, 0.012, 0.024, f.c)
  }, 1)
  f.bulb(0, 0.11, 0, 0.55)
}

/** Kreślarska, tylko trochę urosła */
const kreslarska: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.09, 0.024, f.c, {sides: 10, r2: 0.082})
  pipe(
    s,
    [
      [0, 0.02, 0],
      [0, 0.3, -0.11]
    ],
    0.009,
    Z.stal
  )
  pipe(
    s,
    [
      [0, 0.3, -0.11],
      [0, 0.52, 0.07]
    ],
    0.009,
    Z.stal
  )
  s.ico(0, 0.3, -0.11, 0.016, Z.czern).ico(0, 0.52, 0.07, 0.016, Z.czern)
  s.lathe(
    0,
    0.43,
    0.13,
    [
      [0.082, 0],
      [0.086, 0.004],
      [0.034, 0.085],
      [0, 0.105]
    ],
    [shade(f.c, 0.6), f.c, shade(f.c, 1.1)],
    9
  )
  f.neon(q => q.ico(0, 0.432, 0.13, 0.04, '#ffe7b0'), 1)
  f.bulb(0, 0.43, 0.13, 0.8, '#ffdf9c')
}

const salonowa: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.08, 0.016, Z.drewnoC, {sides: 9}).cylinder(0, 0.016, 0, 0.009, 0.42, Z.mosiadz, {sides: 5})
  f.neon(q => q.cylinder(0, 0.4, 0, 0.115, 0.13, f.c, {r2: 0.068, sides: 10}), 0.55)
  // Frędzle, bo bez nich to byłaby zwykła lampa
  around(10, (x, z) => s.box(x * 0.112, 0.374, z * 0.112, 0.009, 0.03, 0.009, Z.mosiadz))
  f.bulb(0, 0.45, 0, 0.85)
}

const kinkiet: Model = f => {
  const {s} = f
  s.box(0, -0.05, 0.006, 0.05, 0.1, 0.012, Z.grafit, {bottom: true})
  f.neon(q => q.barrel(0, 0, 0.045, 0.034, 0.05, f.c, {along: 'x', sides: 8}), 0.9)
  s.box(0, 0.036, 0.04, 0.075, 0.01, 0.07, Z.grafit, {bottom: true}).box(0, -0.046, 0.04, 0.075, 0.01, 0.07, Z.grafit, {bottom: true})
  f.bulb(0, 0, 0.07, 0.6)
}

/** Dworkowy: latarenka na kutym ramieniu */
const dworkowy: Model = f => {
  const {s} = f
  const c = Z.zelazo
  s.box(0, -0.02, 0.006, 0.045, 0.13, 0.012, c, {bottom: true})
  pipe(
    s,
    [
      [0, 0.08, 0.01],
      [0, 0.12, 0.06],
      [0, 0.1, 0.1]
    ],
    0.007,
    c
  )
  s.cylinder(0, 0.062, 0.1, 0.05, 0.03, c, {r2: 0.012, sides: 6})
  f.neon(q => q.cylinder(0, -0.018, 0.1, 0.028, 0.08, f.c, {r2: 0.042, sides: 6}), 0.9)
  s.cylinder(0, -0.032, 0.1, 0.014, 0.014, c, {r2: 0.032, sides: 6})
  f.bulb(0, 0.02, 0.1, 0.75)
}

const goraDol: Model = f => {
  f.s.barrel(0, 0, 0.034, 0.001, 0.001, Z.czern)
  f.s.cylinder(0, -0.06, 0.036, 0.032, 0.12, Z.czern, {sides: 8})
  f.neon(q => q.cylinder(0, 0.058, 0.036, 0.026, 0.008, f.c, {sides: 8}).cylinder(0, -0.068, 0.036, 0.026, 0.01, f.c, {sides: 8}), 1)
  f.bulb(0, 0.12, 0.05, 0.5).bulb(0, -0.12, 0.05, 0.5)
}

/** Kogut z radiowozu na słupku, dla wsi, która chce zwolnić ruch bez policjanta */
const kogut: Model = f => {
  f.s.cylinder(0, 0, 0, 0.05, 0.02, Z.czern, {sides: 9}).cylinder(0, 0.02, 0, 0.016, 0.28, Z.stal, {sides: 6})
  f.s.cylinder(0, 0.3, 0, 0.05, 0.018, Z.czern, {sides: 9})
  f.neon(
    q =>
      q.lathe(
        0,
        0.318,
        0,
        [
          [0.044, 0],
          [0.042, 0.045],
          [0.026, 0.066],
          [0, 0.072]
        ],
        f.c,
        9
      ),
    1
  )
  f.bulb(0, 0.35, 0, 0.9)
}

const sygnalizator: Model = f => {
  const {s} = f
  post(s, 0.62, {r: 0.014, foot: 0.045, color: '#4a4f58'})
  s.box(0, 0.4, 0.024, 0.085, 0.23, 0.05, '#20232a', {bottom: true}).box(0, 0.39, 0.012, 0.115, 0.255, 0.008, '#20232a', {bottom: true})
  for (const [i, c] of (['#3ddc6e', '#ffc22e', '#ff3f34'] as const).entries()) {
    const y = 0.44 + i * 0.074
    f.neon(q => q.barrel(0, y, 0.05, 0.026, 0.008, c, {along: 'z', sides: 8}), i === 1 ? 0.35 : 0.9)
    s.box(0, y + 0.027, 0.066, 0.058, 0.007, 0.032, '#20232a', {bottom: true})
    if (i !== 1) f.bulb(0, y, 0.06, 0.4, c)
  }
}

const ksiezyc: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.09, 0.015, Z.drewnoC, {sides: 8})
  both(m =>
    pipe(
      s,
      [
        [m * 0.07, 0.01, 0],
        [m * 0.05, 0.08, 0]
      ],
      0.008,
      Z.drewnoC,
      3
    )
  )
  f.neon(q => q.ico(0, 0.2, 0, 0.14, [f.c, shade(f.c, 0.9), shade(f.c, 0.8)], {detail: 1, jag: 0.03, seed: 4}), 0.75)
  f.bulb(0, 0.2, 0, 1.1)
}

/** Świecące muchomory; nikt nie pyta, dlaczego świecą */
const grzyby: Model = f => {
  for (const [x, z, h, r] of [
    [0, 0, 0.15, 0.075],
    [0.09, 0.045, 0.09, 0.048],
    [-0.075, 0.055, 0.07, 0.04]
  ] as const) {
    f.neon(q => q.cylinder(x, 0, z, r * 0.24, h, '#f4e8cf', {r2: r * 0.18, sides: 6}), 0.25)
    f.neon(
      q =>
        q.lathe(
          x,
          h - 0.008,
          z,
          [
            [r * 0.4, 0.004],
            [r, 0],
            [r * 0.8, r * 0.5],
            [r * 0.36, r * 0.82],
            [0, r * 0.9]
          ],
          [shade(f.c, 0.7), f.c, f.c, shade(f.c, 1.1)],
          8
        ),
      0.75
    )
    f.neon(
      q =>
        around(
          3,
          (c, s, i) => q.ico(x + c * r * 0.6, h + r * (0.5 + (i % 2) * 0.12), z + s * r * 0.6, r * 0.13, '#fff6dd', {squash: 0.6}),
          1
        ),
      0.5
    )
    f.bulb(x, h, z, r * 8)
  }
}

/** Słoik pełen świetlików, które zgodziły się na umowę zlecenie */
const sloik: Model = f => {
  const {s} = f
  s.as({gloss: 0.9, season: 'czysty'}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.056, 0.02],
        [0.056, 0.11],
        [0.04, 0.13]
      ],
      '#9fc4c4',
      9
    )
  )
  s.cylinder(0, 0.128, 0, 0.044, 0.018, Z.mosiadz, {sides: 9})
  f.neon(q => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      q.box(Math.cos(a) * 0.056, 0.03 + (i % 5) * 0.018, Math.sin(a) * 0.056, 0.011, 0.011, 0.011, f.c)
    }
    q.cylinder(0, 0.022, 0, 0.0575, 0.075, shade(f.c, 0.42), {sides: 9})
  }, 0.9)
  f.bulb(0, 0.07, 0, 0.55)
}

const tulipan: Model = f => {
  f.s.as({sway: 0.2}, q => {
    q.cylinder(0, 0, 0, 0.009, 0.3, Z.lisc, {sides: 5})
    both(m =>
      q.lathe(
        m * 0.03,
        0.02,
        0,
        [
          [0.008, 0],
          [0.024, 0.07],
          [0, 0.17]
        ],
        '#6fa53c',
        4
      )
    )
  })
  f.neon(
    q =>
      q.lathe(
        0,
        0.29,
        0,
        [
          [0.014, 0],
          [0.052, 0.035],
          [0.05, 0.085],
          [0.028, 0.118]
        ],
        [shade(f.c, 0.75), f.c, shade(f.c, 1.15)],
        6
      ),
    0.85,
    {sway: 0.2}
  )
  f.bulb(0, 0.36, 0, 0.6)
}

/** Spodek na niewidzialnym słupie, ze snopem światła pod spodem */
const spodek: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.1, 0.012, Z.grafit, {sides: 10}).cylinder(0, 0.01, 0, 0.007, 0.62, Z.stal, {sides: 4})
  f.gloss(
    q =>
      q.lathe(
        0,
        0.62,
        0,
        [
          [0.05, 0],
          [0.19, 0.035],
          [0.19, 0.045],
          [0.09, 0.085]
        ],
        ['#8b95a3', '#c3ccd6', '#aeb8c4'],
        12
      ),
    0.8
  )
  f.neon(
    q =>
      q.lathe(
        0,
        0.7,
        0,
        [
          [0.085, 0],
          [0.066, 0.05],
          [0, 0.074]
        ],
        '#8ff2c8',
        9
      ),
    0.6
  )
  f.neon(q => around(8, (x, z, i) => q.ico(x * 0.18, 0.65, z * 0.18, 0.014, i % 2 ? f.c : '#fff2b0')), 1)
  f.neon(q => q.cylinder(0, 0.608, 0, 0.05, 0.012, f.c, {sides: 9}), 1)
  f.bulb(0, 0.6, 0, 0.9)
}

/** Pęk światłowodów z odpustu */
const swiatlowod: Model = f => {
  f.s.lathe(
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.034, 0.07],
      [0.02, 0.09]
    ],
    Z.czern,
    8
  )
  f.neon(
    q => {
      for (let i = 0; i < 22; i++) {
        const [a, out] = [i * 2.4, 0.05 + ((i * 7) % 11) * 0.011]
        const top = 0.36 - out * 0.9
        const [c, s] = [Math.cos(a), Math.sin(a)]
        q.tube(
          [
            [0, 0.08, 0],
            [c * out * 0.35, 0.08 + (top - 0.08) * 0.75, s * out * 0.35],
            [c * out, top, s * out]
          ],
          0.0022,
          shade(f.c, 0.4),
          {sides: 3, caps: false}
        )
        q.box(c * out, top - 0.005, s * out, 0.011, 0.011, 0.011, f.c)
      }
    },
    1,
    {sway: 0.12}
  )
  f.bulb(0, 0.28, 0, 0.75)
}

/** Świecący kaktus dla tych, którzy zapominają podlewać */
const kaktus: Model = f => {
  f.s.cylinder(0, 0, 0, 0.055, 0.075, '#b8613f', {r2: 0.07, sides: 8, top: Z.ziemia})
  f.neon(q => {
    q.tube(
      [
        [0, 0.07, 0],
        [0, 0.4, 0]
      ],
      0.036,
      f.c,
      {sides: 7}
    ).ico(0, 0.4, 0, 0.036, f.c)
    q.tube(
      [
        [0, 0.2, 0],
        [0.09, 0.2, 0],
        [0.09, 0.31, 0]
      ],
      0.022,
      f.c,
      {sides: 6}
    )
    q.tube(
      [
        [0, 0.15, 0],
        [-0.085, 0.15, 0],
        [-0.085, 0.24, 0]
      ],
      0.02,
      f.c,
      {sides: 6}
    )
  }, 0.7)
  f.neon(q => q.ico(0, 0.44, 0, 0.022, '#ff7ad1'), 1)
  f.bulb(0, 0.27, 0, 0.9)
}

const kaczuszka: Model = f => {
  f.neon(q => {
    q.ico(0, 0.075, 0, 0.085, f.c, {detail: 1, squash: 0.82}).ico(0, 0.17, 0.045, 0.054, f.c, {detail: 1})
    q.box(0, 0.105, -0.085, 0.05, 0.04, 0.05, f.c, {taper: 0.5})
  }, 0.7)
  f.neon(q => q.box(0, 0.152, 0.1, 0.04, 0.014, 0.035, Z.pomarancz, {bottom: true}), 0.4)
  both(m => f.s.box(m * 0.026, 0.178, 0.088, 0.011, 0.014, 0.008, Z.czern))
  f.bulb(0, 0.11, 0, 0.75)
}

const jarzeniowka: Model = f => {
  both(m => f.s.box(m * 0.2, 0.012, 0.014, 0.025, 0.03, 0.03, Z.biel, {bottom: true}))
  f.s.box(0, 0.03, 0.01, 0.46, 0.014, 0.02, Z.biel, {bottom: true})
  f.neon(q => q.barrel(0, 0.016, 0.024, 0.012, 0.38, f.c, {along: 'x', sides: 6}), 1)
  f.bulb(-0.1, 0, 0.05, 0.45).bulb(0.1, 0, 0.05, 0.45)
}

/** Trzy abażury z bazaru na jednym słupku */
const bazarowa: Model = f => {
  post(f.s, 0.8, {r: 0.014, foot: 0.05, color: Z.drewnoC})
  for (const [i, a] of [0, 2.1, 4.2].entries()) {
    const [x, z, y] = [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.6 - i * 0.07]
    pipe(
      f.s,
      [
        [0, 0.78, 0],
        [x, 0.76, z],
        [x, y + 0.09, z]
      ],
      0.005,
      Z.mosiadz,
      3
    )
    const c = i ? zar(i * 2) : undefined
    f.neon(
      q =>
        q.lathe(
          x,
          y - 0.06,
          z,
          [
            [0.014, 0],
            [0.05, 0.045],
            [0.056, 0.075],
            [0.026, 0.13]
          ],
          c ?? f.c,
          7
        ),
      0.75
    )
    f.s.cylinder(x, y + 0.068, z, 0.028, 0.02, Z.mosiadz, {r2: 0.008, sides: 6})
    f.bulb(x, y, z, 0.55, c)
  }
}

export const MODELE_LAMPKI: Record<string, Model> = {
  'hju-kula': hjuKula,
  'hju-kostka': hjuKostka,
  'hju-slup': hjuSlup,
  'hju-tasma': hjuTasma,
  'hju-panele': hjuPanele,
  listwa,
  'w-ziemi': wZiemi,
  kolek,
  girlanda: girlanda(() => undefined, 9, 0.02, Z.zelazo),
  'girlanda-kolor': girlanda(zar, 11, 0.018, Z.drewnoC),
  kurtyna,
  lawa,
  dysko,
  laser,
  kreslarska,
  salonowa,
  kinkiet,
  dworkowy,
  'gora-dol': goraDol,
  jarzeniowka,
  kogut,
  sygnalizator,
  ksiezyc,
  'grzyby-swietlne': grzyby,
  sloik,
  tulipan,
  spodek,
  swiatlowod,
  kaktus,
  kaczuszka,
  bazarowa,
  'lampa-fabryczna': f => {
    pipe(
      f.s,
      [
        [0, 0.06, 0.005],
        [0, 0.14, 0.05],
        [0, 0.12, 0.12]
      ],
      0.008,
      Z.zelazo
    )
    f.s.box(0, 0.02, 0.006, 0.05, 0.08, 0.012, Z.zelazo, {bottom: true})
    shadeLamp(f, 0, 0.045, 0.12, 0.075, Z.zielen, 0.05)
  }
}
