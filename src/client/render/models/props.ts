import {hash, type Random} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {ball, bench, parasol, peg} from './bits.ts'
import {hull, leg} from './fauna.ts'
import {beam, C, carved, decal, flat, roof, stick, variants, walls, wheel} from './tools.ts'

export type PropKind =
  | 'bocian'
  | 'kapliczka'
  | 'stog'
  | 'balot'
  | 'strach'
  | 'slup'
  | 'latarnia'
  | 'lawka'
  | 'kiosk'
  | 'parawan'
  | 'koza'
  | 'krowa'
  | 'owca'
  | 'traktor'
  | 'znak'
  | 'ule'
  | 'plot'

const HAY = '#e3b84f'

/** Bocian w gnieździe na słupie; młode widać po samych dziobach */
const bocian = (v: number): Shape => {
  const s = new Shape()
  beam(s, [0, 0, 0], [0, 1.02, 0], 0.07, 0.07, v % 2 ? C.concrete : C.wood)
  const nest = new Shape().cylinder(0, 0, 0, 0.14, 0.12, '#7d5a38', {sides: 7, r2: 0.23, top: '#a37c4c'})
  s.add(carved(nest, 0.022, v + 1), 0, 1, 0)
  const x = -0.03
  stick(s, [x, 1.1, 0], [x, 1.3, 0], 0.012, C.red)
  if (v !== 1) stick(s, [x + 0.04, 1.1, 0.01], [x + 0.03, 1.3, 0], 0.012, C.red)
  // Tułów biały, lotki czarne: ten kontrast widać z drugiego końca łąki
  beam(s, [x + 0.09, 1.36, 0], [x - 0.09, 1.33, 0], 0.12, 0.11, '#fffdf6', {caps: true})
  beam(s, [x - 0.02, 1.37, 0], [x - 0.24, 1.29, 0], 0.125, 0.07, C.black, {tip: 0.25, caps: true})
  beam(s, [x + 0.07, 1.38, 0], [x + 0.13, 1.52, 0], 0.05, 0.05, '#fffdf6')
  s.box(x + 0.14, 1.5, 0, 0.08, 0.065, 0.065, '#fffdf6')
  beam(s, [x + 0.17, 1.535, 0], [x + 0.36, 1.5, 0], 0.035, 0.035, '#e8432a', {tip: 0})
  if (v !== 2) {
    for (const [cx, cz] of [
      [0.1, 0.09],
      [0.13, -0.06]
    ] as const) {
      s.box(cx, 1.1, cz, 0.05, 0.08, 0.05, '#fffdf6')
      beam(s, [cx, 1.17, cz], [cx + 0.03, 1.26, cz + 0.02], 0.035, 0.035, C.black, {tip: 0})
    }
  }
  return s
}

/** Kapliczka na rozstaju: bielona, z niebieską wnęką i kwiatami w słoiku */
const kapliczka = (v: number): Shape => {
  const s = new Shape()
  const trim = ['#3f86c0', '#c9502f', '#3f8f6a'][v]!
  s.box(0, 0, 0, 0.34, 0.08, 0.3, C.stone)
  s.box(0, 0.08, 0, 0.26, 0.5, 0.22, '#fffaf0')
  roof(s, 0, 0.58, 0, 0.36, 0.2, 0.3, C.brick, {along: 'z', wall: '#fffaf0'})
  decal(s, 0, 0, 0.4, 0.11, 0.16, 0.24, trim)
  // Figurka: niebieski płaszcz i jasna głowa
  s.cylinder(0, 0.29, 0.125, 0.045, 0.15, '#eef3fa', {sides: 4, r2: 0.02})
  ball(s, 0, 0.42, 0.125, 0.027, '#f0c39a', 4)
  s.box(0, 0.26, 0.13, 0.18, 0.025, 0.06, C.white)
  stick(s, [0, 0.76, 0.1], [0, 0.93, 0.1], 0.013, C.steelDark)
  beam(s, [-0.05, 0.87, 0.1], [0.05, 0.87, 0.1], 0.022, 0.022, C.steelDark)
  for (let i = 0; i < 5; i++) {
    const x = -0.16 + i * 0.08
    s.cylinder(x, 0.02, 0.2, 0.045, 0.11, ['#e8508a', C.yellow, '#f7f5ee', C.red, '#8a5fc0'][(i + v) % 5]!, {sides: 4, r2: 0})
  }
  // Wstążki na majowe
  for (const k of [-1, 1]) s.tri([k * 0.12, 0.6, 0.16], [k * 0.18, 0.3, 0.17], [k * 0.14, 0.31, 0.17], k > 0 ? '#5fa8dc' : '#ffffff')
  return s
}

/** Stóg na żerdzi: przysadzisty, z czubkiem na bakier */
const stog = (v: number): Shape => {
  const s = new Shape()
  const k = 1 + v * 0.1
  s.add(
    carved(
      new Shape().lathe(
        0,
        0,
        0,
        [
          [0.3 * k, 0],
          [0.36 * k, 0.2],
          [0.27 * k, 0.52 * k],
          [0, 0.86 * k]
        ],
        ['#c9983a', HAY, '#f0cb6c'],
        8,
        v
      ),
      0.03,
      v + 1
    )
  )
  stick(s, [0, 0.76 * k, 0], [0.03, 1.02 * k, 0], 0.018, C.woodDark)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + v
    beam(s, [Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46], [Math.cos(a) * 0.16, 0.66 * k, Math.sin(a) * 0.16], 0.03, 0.03, C.wood)
  }
  return s
}

/** Baloty: słoma albo sianokiszonka w folii, czyli „jaja smoka” */
const balot = (v: number): Shape => {
  const s = new Shape()
  const foil = v === 2
  const [side, cap] = foil ? ['#f4f5f7', '#dfe5ea'] : [HAY, '#f3d68c']
  const one = (x: number, y: number, z: number, along: 'x' | 'z'): void => {
    s.barrel(x, y, z, 0.17, 0.28, side!, {along, sides: 8, cap: cap!})
    if (!foil)
      decal(s, along === 'z' ? 0 : 1, x + (along === 'x' ? 0.14 : 0), y, z + (along === 'z' ? 0.14 : 0), 0.09, 0.09, '#c9983a', 0, 0.004)
  }
  one(-0.18, 0.165, 0, 'z')
  one(0.18, 0.165, 0.03, 'z')
  if (v) one(0, 0.45, 0.01, 'z')
  return s
}

/** Strach w marynarce po dziadku i z wroną, która się nie boi */
const strach = (v: number): Shape => {
  const s = new Shape()
  const coat = ['#5f6fa8', '#a8482f', '#5a7a4a'][v]!
  stick(s, [0, 0, 0], [0, 0.72, 0], 0.022, C.woodDark)
  beam(s, [-0.34, 0.56, 0], [0.34, 0.52, 0], 0.03, 0.03, C.woodDark)
  s.box(0, 0.26, 0, 0.26, 0.34, 0.12, coat, {taper: 0.8})
  beam(s, [-0.09, 0.55, 0], [-0.3, 0.52, 0], 0.09, 0.1, coat, {caps: true})
  beam(s, [0.09, 0.55, 0], [0.3, 0.5, 0], 0.09, 0.1, coat, {caps: true})
  decal(s, 0, 0.05, 0.38, 0.062, 0.08, 0.08, C.yellow)
  ball(s, 0, 0.6, 0, 0.095, '#f0d9a8', 4)
  s.cylinder(0, 0.72, 0, 0.17, 0.02, '#8a6a3a', {sides: 5})
  s.cylinder(0, 0.74, 0, 0.09, 0.12, '#a07c46', {sides: 5, r2: 0.05})
  for (const k of [-0.3, 0.3]) s.tri([k - 0.04, 0.44, 0.01], [k + 0.04, 0.44, 0.01], [k, 0.54, 0.01], HAY)
  s.box(0.24, 0.55, 0, 0.1, 0.055, 0.05, C.black, {taper: 0.5}).box(0.2, 0.6, 0, 0.04, 0.04, 0.04, C.black)
  return s
}

/** Słup: prąd na wsi, z izolatorami i plakatem o zaginionym kocie */
const slup = (v: number): Shape => {
  const s = new Shape()
  const color = v ? C.concrete : C.wood
  s.box(0, 0, 0, 0.075, 1.4, 0.075, color, {taper: 0.7})
  if (v === 2) beam(s, [0.26, 0, 0], [0.02, 1.2, 0], 0.05, 0.05, color)
  beam(s, [-0.28, 1.24, 0], [0.28, 1.24, 0], 0.045, 0.045, C.woodDark, {caps: true})
  for (const x of [-0.24, 0, 0.24]) s.cylinder(x, x ? 1.265 : 1.4, 0, 0.026, 0.07, C.white, {sides: 4, r2: 0.014})
  decal(s, 0, 0, 0.52, 0.033, 0.09, 0.12, C.white, 0, 0.004)
  decal(s, 0, 0, 0.53, 0.033, 0.05, 0.05, '#e08a3a', 0, 0.008)
  if (v === 1) s.box(0, 0.86, 0.06, 0.12, 0.16, 0.08, C.steel, {top: C.steelDark, bottom: true})
  return s
}

const latarnia = (v: number): Shape => {
  const s = new Shape()
  if (v === 0) {
    // Betonowy pastorał z osiedla
    stick(s, [0, 0, 0], [0, 1.0, 0], 0.028, C.concrete)
    beam(s, [0, 0.98, 0], [0.24, 1.08, 0], 0.035, 0.035, C.concrete)
    s.box(0.28, 1.05, 0, 0.16, 0.05, 0.08, C.steelDark, {bottom: true})
    return s.box(0.28, 1.025, 0, 0.12, 0.025, 0.06, C.lamp, {glow: 1, bottom: true})
  }
  s.cylinder(0, 0, 0, 0.055, 0.12, '#2f3a36', {sides: 5, r2: 0.03})
  stick(s, [0, 0.1, 0], [0, 0.78, 0], 0.02, '#2f3a36')
  if (v === 1) {
    s.box(0, 0.78, 0, 0.09, 0.13, 0.09, C.lamp, {glow: 1, taper: 1.35, bottom: true})
    return s.cylinder(0, 0.91, 0, 0.1, 0.08, '#2f3a36', {sides: 4, r2: 0, turn: Math.PI / 4})
  }
  beam(s, [-0.16, 0.76, 0], [0.16, 0.76, 0], 0.025, 0.025, '#2f3a36')
  for (const x of [-0.16, 0.16]) s.box(x, 0.77, 0, 0.085, 0.1, 0.085, C.lamp, {glow: 1, taper: 1.2, bottom: true})
  return s
}

const lawka = (v: number): Shape => {
  const s = new Shape()
  bench(s, 0, 0)
  s.box(0.2, 0, -0.01, 0.08, 0.13, 0.08, v ? C.green : C.steelDark, {taper: 1.15, top: C.black})
  if (v === 1) peg(s, -0.06, 0.08, 0.01, 0.24, '#7a4a8a')
  if (v === 2) {
    // Gołębie zajęły ławkę i czekają na bułkę
    for (const x of [-0.08, 0.04])
      s.box(x, 0.095, 0, 0.07, 0.045, 0.04, '#aeb4c0', {taper: 0.6}).box(x + 0.025, 0.13, 0, 0.03, 0.035, 0.03, '#7f8798')
  }
  return s
}

/** Kiosk: gazety, bilety i doładowania, a pani zaraz wraca */
const kiosk = (v: number): Shape => {
  const s = new Shape()
  const [main, stripe] = (
    [
      [C.green, C.yellow],
      ['#d8522f', C.white],
      [C.blue, C.yellow]
    ] as const
  )[v]!
  s.box(0, 0, 0, 0.56, 0.5, 0.42, main)
  s.box(0, 0.5, 0, 0.66, 0.08, 0.52, C.white, {bottom: true, top: shade(main, 0.8)})
  decal(s, 0, 0, 0.33, 0.21, 0.5, 0.24, '#ffe6a8', 1)
  // Okładki w oknie: kolorowe plamki czytają się jako prasa
  for (let i = 0; i < 8; i++) {
    const x = -0.19 + (i % 4) * 0.127
    if (i === 6) continue
    decal(
      s,
      0,
      x,
      i < 4 ? 0.39 : 0.27,
      0.21,
      0.09,
      0.09,
      ['#e2352b', '#3f86c0', '#f6c915', '#e8508a', '#1f8f5f', '#f7f5ee', '', '#8a5fc0'][i]!,
      0,
      0.012
    )
  }
  s.box(0, 0.17, 0.25, 0.54, 0.025, 0.09, stripe)
  for (const side of [1, 3] as const) decal(s, side, side === 1 ? 0.28 : -0.28, 0.28, 0, 0.3, 0.26, stripe)
  decal(s, 2, 0.1, 0.22, -0.21, 0.18, 0.38, C.steelDark)
  // Lodówka z lodami
  s.box(0.38, 0, 0.12, 0.16, 0.17, 0.22, '#5fb0d9', {top: C.white})
  return s
}

/** Parawan: płótno w pionowe pasy na palikach, z obu stron takie samo */
function windbreak(s: Shape, points: readonly (readonly [number, number])[], colors: readonly string[], h: number): void {
  let k = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]!
    const [bx, bz] = points[i]!
    for (let j = 0; j < 3; j++) {
      const at = (t: number, y: number): Vec => [ax + (bx - ax) * t, y, az + (bz - az) * t]
      const [t, u] = [j / 3, (j + 1) / 3]
      const c = colors[k++ % colors.length]!
      s.quad(at(t, 0.03), at(u, 0.03), at(u, h), at(t, h), c).quad(at(u, 0.03), at(t, 0.03), at(t, h), at(u, h), c)
    }
  }
  for (const [x, z] of points) stick(s, [x, 0, z], [x, h + 0.05, z], 0.012, C.woodLight)
}

const parawan = (v: number, random: Random): Shape => {
  const s = new Shape()
  const sets = [
    [C.red, C.white, C.blue, C.yellow],
    [C.green, C.white, '#e58a1f', C.white],
    ['#8a3b8a', C.yellow, '#3f9fc7', C.white]
  ]
  const jag = (): number => (random() - 0.5) * 0.06
  windbreak(
    s,
    [
      [-0.38, 0.1 + jag()],
      [-0.26, -0.22 + jag()],
      [0.06, -0.3 + jag()],
      [0.36, -0.16 + jag()]
    ],
    sets[v]!,
    0.24
  )
  parasol(s, 0.16, 0, 0.02, 0.22, sets[v]![0]!, sets[v]![3]!, 0.36)
  flat(s, -0.1, 0.012, 0.12, 0.17, 0.34, sets[v]![2]!)
  flat(s, -0.1, 0.016, 0.2, 0.17, 0.05, C.white)
  ball(s, 0.3, 0, 0.26, 0.06, [C.red, C.white, C.blue], 5)
  if (v) peg(s, 0.1, 0, 0.22, 0.2, '#e8a47c')
  return s
}

/** Krowa w łaty. Stoi na torach z tą samą miną, z jaką stoi na łące. */
const krowa = (v: number): Shape => {
  const s = new Shape().look({season: 'czysty'})
  const [skin, patch] = (
    [
      ['#f6f1e6', '#2f2a2e'],
      ['#a9582f', '#f6f1e6'],
      ['#f6f1e6', '#a8542f']
    ] as const
  )[v]!
  const dark = shade(skin, 0.86)
  const spots = (k: number, i: number): string | null => (hash(k * 7 + v * 31, i * 3, 5) % 100 < 42 ? patch : null)
  const barrel: [number, number, number, number][] = [
    [-0.23, 0.3, 0.05, 0.055],
    [-0.19, 0.295, 0.1, 0.1],
    [-0.07, 0.275, 0.112, 0.112],
    [0.06, 0.275, 0.108, 0.11],
    [0.15, 0.295, 0.082, 0.098],
    [0.2, 0.32, 0.046, 0.066]
  ]
  hull(s, barrel, skin, skin, dark, 8, spots)
  // Głowa nisko, bo trawa jest nisko; albo wysoko, gdy patrzy na pociąg
  const y = v === 1 ? 0.06 : 0.33
  hull(
    s,
    [
      [0.15, 0.315, 0.05, 0.07],
      [0.25, y + 0.1, 0.044, 0.052]
    ],
    skin,
    skin,
    dark,
    6,
    spots
  )
  hull(
    s,
    [
      [0.22, y + 0.105, 0.036, 0.04],
      [0.265, y + 0.1, 0.052, 0.05],
      [0.345, y + 0.055, 0.034, 0.036]
    ],
    v === 1 ? patch : skin,
    v === 1 ? skin : patch,
    skin
  )
  hull(
    s,
    [
      [0.34, y + 0.055, 0.036, 0.034],
      [0.385, y + 0.038, 0.04, 0.032]
    ],
    '#e9a69c'
  )
  for (const k of [-1, 1]) {
    s.box(0.29, y + 0.1, k * 0.046, 0.016, 0.016, 0.01, '#1d1a1c')
    s.tube(
      [
        [0.25, y + 0.14, k * 0.03],
        [0.245, y + 0.175, k * 0.07],
        [0.265, y + 0.205, k * 0.075]
      ],
      0.011,
      '#e9dcc0',
      {sides: 4, r2: 0.002}
    )
    s.tri([0.25, y + 0.13, k * 0.045], [0.23, y + 0.1, k * 0.115], [0.265, y + 0.105, k * 0.06], patch).tri(
      [0.25, y + 0.13, k * 0.045],
      [0.265, y + 0.105, k * 0.06],
      [0.23, y + 0.1, k * 0.115],
      patch
    )
    for (const x of [-0.17, 0.12]) s.add(leg(0.23, 0.023, skin, '#3a302c'), x, 0.23, k * 0.06)
  }
  s.ico(-0.09, 0.175, 0, 0.055, '#e9a69c', {squash: 0.7})
  s.tube(
    [
      [-0.23, 0.34, 0],
      [-0.262, 0.26, 0.012],
      [-0.255, 0.16, 0.01]
    ],
    0.01,
    skin,
    {sides: 3, r2: 0.006}
  )
  s.ico(-0.255, 0.145, 0.01, 0.024, patch, {squash: 1.3})
  // Dzwonek, bo po czymś trzeba ją znaleźć we mgle
  if (v !== 1) s.cylinder(0.2, y - 0.045, 0, 0.022, 0.034, '#d9a93a', {sides: 5, r2: 0.012})
  return s
}
/** Koza stoi na czymś, na czym stać nie powinna */
const koza = (v: number): Shape => {
  const s = new Shape()
  const skin = ['#f4f0e6', '#a98a6a', '#6a625e'][v]!
  const top = v === 1 ? 0.2 : 0.16
  if (v === 1) s.box(0, 0, 0, 0.34, top, 0.24, C.wood, {top: C.woodLight})
  else s.add(carved(new Shape().cylinder(0, 0, 0, 0.23, top, C.stone, {sides: 6, r2: 0.18, top: '#b5afba'}), 0.02, v))
  const g = new Shape().look({season: 'czysty'})
  const dark = shade(skin, 0.82)
  hull(
    g,
    [
      [-0.13, 0.19, 0.03, 0.035],
      [-0.1, 0.19, 0.055, 0.06],
      [0.04, 0.185, 0.058, 0.064],
      [0.1, 0.2, 0.04, 0.055]
    ],
    skin,
    skin,
    dark
  )
  hull(
    g,
    [
      [0.075, 0.21, 0.03, 0.045],
      [0.14, 0.32, 0.024, 0.03]
    ],
    skin,
    skin,
    dark,
    5
  )
  hull(
    g,
    [
      [0.115, 0.335, 0.028, 0.03],
      [0.16, 0.335, 0.033, 0.034],
      [0.215, 0.305, 0.018, 0.02]
    ],
    skin,
    skin,
    dark
  )
  g.cylinder(0.195, 0.225, 0, 0.002, 0.07, '#e9e0cc', {sides: 4, r2: 0.016})
  for (const k of [-1, 1]) {
    g.box(0.17, 0.34, k * 0.029, 0.012, 0.012, 0.008, '#1d1a1c')
    g.tube(
      [
        [0.14, 0.36, k * 0.016],
        [0.1, 0.42, k * 0.032],
        [0.045, 0.43, k * 0.045]
      ],
      0.012,
      '#4a4038',
      {sides: 4, r2: 0.003}
    )
    g.tri([0.13, 0.35, k * 0.026], [0.11, 0.32, k * 0.075], [0.145, 0.335, k * 0.03], skin).tri(
      [0.13, 0.35, k * 0.026],
      [0.145, 0.335, k * 0.03],
      [0.11, 0.32, k * 0.075],
      skin
    )
    for (const x of [-0.085, 0.07]) g.add(leg(0.15, 0.014, skin, '#3a302c'), x, 0.15, k * 0.034)
  }
  g.tube(
    [
      [-0.125, 0.215, 0],
      [-0.165, 0.27, 0]
    ],
    0.014,
    skin,
    {sides: 3, r2: 0.003}
  )
  return s.add(g, 0, top, 0)
}

/** Owca: kłębek wełny na czterech patykach */
const owca = (v: number): Shape => {
  const s = new Shape()
  const face = ['#3a332f', '#e9d9c0', '#3a332f'][v]!
  for (const x of [-0.08, 0.08]) for (const z of [-0.05, 0.05]) walls(s, x, 0, z, 0.028, 0.11, 0.028, face)
  s.ico(0, 0.19, 0, 0.135, ['#efe9db', '#e2dac9', '#f7f2e6'], {squash: 0.8, jag: 0.13, seed: v + 3})
  s.ico(-0.06, 0.2, 0.01, 0.1, ['#efe9db', '#e2dac9'], {squash: 0.8, jag: 0.12, seed: v + 9})
  const up = v === 1 ? 0.12 : 0.23
  s.box(0.17, up - 0.03, 0, 0.09, 0.07, 0.06, face, {bottom: true, taper: 0.85})
  s.ico(0.135, up + 0.045, 0, 0.045, '#f7f2e6', {squash: 0.8})
  for (const k of [-1, 1])
    s.tri([0.14, up + 0.03, k * 0.03], [0.12, up, k * 0.085], [0.165, up + 0.005, k * 0.045], face).tri(
      [0.14, up + 0.03, k * 0.03],
      [0.165, up + 0.005, k * 0.045],
      [0.12, up, k * 0.085],
      face
    )
  return s
}

/** Ciągnik z kabiną: duże koła z tyłu, małe z przodu i komin, z którego kiedyś leciało */
const traktor = (v: number): Shape => {
  const s = new Shape()
  const paint = ['#c8442f', '#3f7fb8', '#4f9a4a'][v % 3]!
  const deep = shade(paint, 0.72)
  const tyre = '#26262b'
  s.box(0.02, 0.13, 0, 0.5, 0.07, 0.1, '#3b3a3f')
  s.bevel(0.19, 0.18, 0, 0.27, 0.13, 0.15, paint, {r: 0.025, top: shade(paint, 1.1)})
  s.box(0.33, 0.19, 0, 0.012, 0.09, 0.11, '#2c2c31')
  for (const k of [-1, 1] as const) {
    s.as({glow: 90}, g => g.box(0.338, 0.245, k * 0.045, 0.014, 0.026, 0.028, '#fff1c4'))
    wheel(s, -0.12, 0.17, k * 0.165, 0.17, 0.085, k, tyre, '#e0b23a', 10)
    wheel(s, 0.24, 0.095, k * 0.125, 0.095, 0.06, k, tyre, '#e0b23a', 8)
    s.box(-0.12, 0.335, k * 0.16, 0.2, 0.014, 0.1, deep)
    for (const x of [-0.19, 0.03]) s.box(x, 0.3, k * 0.085, 0.018, 0.2, 0.018, deep)
  }
  s.as({gloss: 0.7}, g => g.box(-0.08, 0.32, 0, 0.2, 0.17, 0.155, '#8fb6c4'))
  s.box(-0.08, 0.2, 0, 0.23, 0.12, 0.17, paint)
  s.box(-0.08, 0.49, 0, 0.27, 0.025, 0.22, paint, {bottom: true})
  s.cylinder(0.2, 0.3, 0.045, 0.012, 0.15, '#6b6a70', {sides: 5, top: '#1d1d20'})
  return s
}
const znak = (v: number): Shape => {
  const s = new Shape()
  stick(s, [0, 0, 0], [0, 0.72, 0], 0.016, C.steel)
  const z = 0.02
  const both = (a: Vec, b: Vec, c: Vec, color: string, lift: number): void => {
    s.tri([a[0], a[1], z + lift], [b[0], b[1], z + lift], [c[0], c[1], z + lift], color)
    s.tri([b[0], b[1], z - 0.012], [a[0], a[1], z - 0.012], [c[0], c[1], z - 0.012], C.steel)
  }
  if (v === 0) {
    both([-0.19, 0.5, 0], [0.19, 0.5, 0], [0, 0.83, 0], C.red, 0)
    both([-0.135, 0.532, 0], [0.135, 0.532, 0], [0, 0.765, 0], C.yellow, 0.006)
    // Parowozik, choć od lat jeździ tu szynobus
    decal(s, 0, -0.005, 0.595, z, 0.12, 0.05, C.black, 0, 0.012)
    decal(s, 0, -0.035, 0.63, z, 0.04, 0.05, C.black, 0, 0.012)
    decal(s, 0, 0.035, 0.63, z, 0.02, 0.04, C.black, 0, 0.012)
  } else if (v === 1) {
    s.box(0, 0.52, z, 0.44, 0.22, 0.02, C.white, {bottom: true})
    decal(s, 0, 0, 0.63, z + 0.01, 0.4, 0.18, C.green)
    decal(s, 0, -0.03, 0.655, z + 0.01, 0.26, 0.04, C.white, 0, 0.012)
    decal(s, 0, 0.02, 0.59, z + 0.01, 0.2, 0.025, C.white, 0, 0.012)
  } else if (v === 2) {
    s.barrel(0, 0.66, z, 0.16, 0.02, C.steel, {along: 'z', sides: 9})
    const at = (i: number, r: number): Vec => [Math.cos((i / 9) * Math.PI * 2) * r, 0.66 + Math.sin((i / 9) * Math.PI * 2) * r, z + 0.016]
    for (const [r, lift, c] of [
      [0.155, 0, C.red],
      [0.115, 0.006, C.yellow]
    ] as const) {
      const up = (p: Vec): Vec => [p[0], p[1], p[2] + lift]
      for (let i = 1; i < 8; i++) s.tri(up(at(0, r)), up(at(i, r)), up(at(i + 1, r)), c)
    }
  } else {
    // Drogowskaz: każda strzałka do wsi, której nie ma na mapie
    for (const [i, c] of [C.green, C.white, C.yellow].entries()) {
      const arrow = new Shape().box(0.12, -0.04, 0, 0.3, 0.08, 0.02, c, {bottom: true})
      arrow
        .tri([0.27, -0.05, 0.01], [0.35, 0, 0.01], [0.27, 0.05, 0.01], c)
        .tri([0.27, -0.05, -0.01], [0.27, 0.05, -0.01], [0.35, 0, -0.01], c)
      decal(arrow, 0, 0.11, 0, 0.01, 0.19, 0.025, i === 0 ? C.white : C.black)
      s.add(arrow, 0, 0.66 - i * 0.12, 0, [0.35, 2.7, -0.5][i]!)
    }
  }
  return s
}

/** Ule w pastelach; każdy innego koloru, żeby pszczoły nie myliły adresu */
const ule = (v: number): Shape => {
  const s = new Shape()
  const paint = ['#f2c94c', '#6fb0d6', '#f0a9a0', '#8fc58a', '#f7f0dc']
  for (let i = 0; i < 3; i++) {
    const x = -0.28 + i * 0.28
    const z = i % 2 ? -0.08 : 0.06
    s.box(x, 0.05, z, 0.19, 0.2, 0.19, paint[(i + v) % 5]!, {bottom: true})
    for (const k of [-0.06, 0.06]) decal(s, 0, x + k, 0.03, z + 0.07, 0.03, 0.06, C.woodDark)
    roof(s, x, 0.25, z, 0.25, 0.09, 0.25, C.woodDark, {wall: paint[(i + v) % 5]!})
    decal(s, 0, x, 0.1, z + 0.095, 0.09, 0.03, C.black)
  }
  return s
}

/** Metr płotu wzdłuż X: sztachety z malwami, betonowe koła albo siatka z oponą-łabędziem */
const plot = (v: number): Shape => {
  const s = new Shape()
  if (v === 0) {
    for (const y of [0.09, 0.2]) s.box(0, y, 0, 1, 0.03, 0.02, C.woodDark)
    for (let i = 0; i < 8; i++) {
      const x = -0.4375 + i * 0.125
      s.quad([x - 0.035, 0, 0.018], [x + 0.035, 0, 0.018], [x + 0.035, 0.27, 0.018], [x - 0.035, 0.27, 0.018], C.woodLight)
      s.quad([x + 0.035, 0, -0.018], [x - 0.035, 0, -0.018], [x - 0.035, 0.27, -0.018], [x + 0.035, 0.27, -0.018], C.woodLight)
      s.tri([x - 0.035, 0.27, 0.018], [x + 0.035, 0.27, 0.018], [x, 0.32, 0.018], C.woodLight)
      s.tri([x + 0.035, 0.27, -0.018], [x - 0.035, 0.27, -0.018], [x, 0.32, -0.018], C.woodLight)
    }
  } else if (v === 1) {
    // Betonowy płot, najdłuższa budowla w kraju
    for (const x of [-0.48, 0]) s.box(x, 0, 0, 0.06, 0.38, 0.07, C.concrete)
    for (const x of [-0.24, 0.24]) {
      s.box(x, 0, 0, 0.42, 0.32, 0.035, '#cdc7bb')
      for (const k of [-0.1, 0.1]) plate(s, x + k, 0.18, 0.02, 0.075, '#a39d92')
    }
  } else {
    for (const x of [-0.46, 0, 0.46]) s.box(x, 0, 0, 0.035, 0.32, 0.035, C.green)
    for (const y of [0.1, 0.2, 0.3]) s.box(0, y, 0, 0.96, 0.012, 0.012, C.steel)
    // Łabędź z opony: szyja, dziób i biała farba olejna
    s.barrel(0.18, 0.11, 0.16, 0.115, 0.09, '#fbf8f0', {along: 'z', sides: 7, cap: '#e5e0d4'})
    beam(s, [0.26, 0.16, 0.16], [0.33, 0.34, 0.16], 0.045, 0.045, '#fbf8f0')
    beam(s, [0.32, 0.33, 0.16], [0.42, 0.31, 0.16], 0.04, 0.04, '#e8602a', {tip: 0})
  }
  return s
}

/** Pionowe kółko od frontu */
function plate(s: Shape, x: number, y: number, z: number, r: number, color: string): void {
  const at = (i: number): Vec => [x + Math.cos((i / 6) * Math.PI * 2) * r, y + Math.sin((i / 6) * Math.PI * 2) * r, z]
  for (let i = 1; i < 5; i++) s.tri(at(0), at(i), at(i + 1), color)
}

const PROPS: Record<PropKind, (seed: number) => Shape> = {
  balot: variants(3, balot),
  bocian: variants(3, bocian),
  kapliczka: variants(3, kapliczka),
  kiosk: variants(3, kiosk),
  koza: variants(3, koza),
  krowa: variants(3, krowa),
  latarnia: variants(3, latarnia),
  lawka: variants(3, lawka),
  owca: variants(3, owca),
  parawan: variants(3, parawan),
  plot: variants(3, plot),
  slup: variants(3, slup),
  stog: variants(3, stog),
  strach: variants(3, strach),
  traktor: variants(3, traktor),
  ule: variants(3, ule),
  znak: variants(4, znak)
}
export const propShape = (kind: PropKind, seed: number): Shape => PROPS[kind](seed)
