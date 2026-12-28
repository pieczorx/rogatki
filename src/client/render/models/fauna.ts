import {Shape, shade, type Vec} from '../kit.ts'

/** Przekrój tułowia: x wzdłuż ciała, środek na wysokości y, połowa szerokości i wysokości */
export type Ring = readonly [x: number, y: number, wide: number, high: number]

/** Tułów z kolejnych przekrojów. Grzbiet, bok i brzuch mają własne kolory, bo tak czyta się zwierzę z góry. */
export function hull(
  s: Shape,
  rings: readonly Ring[],
  back: string,
  side = back,
  belly = side,
  sides = 6,
  patch?: (k: number, i: number) => string | null
): Shape {
  const at = (k: number, i: number): Vec => {
    const [x, y, w, h] = rings[k]!
    const a = ((i + 0.5) / sides) * Math.PI * 2
    return [x, y + Math.sin(a) * h, Math.cos(a) * w]
  }
  const tone = (k: number, i: number): string => {
    const own = patch?.(k, i)
    if (own) return own
    const up = Math.sin(((i + 1) / sides) * Math.PI * 2)
    return up > 0.4 ? back : up < -0.4 ? belly : side
  }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < sides; i++) s.quad(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1), tone(k, i))
  const last = rings.length - 1
  for (let i = 1; i < sides - 1; i++) {
    s.tri(at(0, 0), at(0, i), at(0, i + 1), side)
    s.tri(at(last, 0), at(last, i + 1), at(last, i), side)
  }
  return s
}

/** Zwierzę nie zbiera śniegu na grzbiecie */
const beast = (): Shape => new Shape().look({season: 'czysty'})

/** Trójkąt widoczny z obu stron: uszy, płetwy, skrzydła */
export const flap = (s: Shape, a: Vec, b: Vec, c: Vec, color: string): Shape => s.tri(a, b, c, color).tri(a, c, b, shade(color, 0.88))

/** Noga zawieszona w biodrze, stopa w dół */
export const leg = (long: number, r: number, color: string, hoof: string): Shape => {
  const s = beast()
  const knee = -long * 0.52
  const ring = (y: number, k: number, x: number): Vec[] => [0, 1, 2, 3].map(i => [x + [-k, k, k, -k][i]!, y, [k, k, -k, -k][i]!] as Vec)
  const levels = [ring(0.02, r * 1.25, 0), ring(knee, r * 0.72, -r * 0.3), ring(-long * 0.86, r * 0.6, 0), ring(-long, r * 0.75, r * 0.2)]
  for (let k = 0; k < 3; k++) {
    const [a, b] = [levels[k]!, levels[k + 1]!]
    for (let i = 0; i < 4; i++) s.quad(b[i]!, b[(i + 1) % 4]!, a[(i + 1) % 4]!, a[i]!, k === 2 ? hoof : color)
  }
  return s
}

const EYE = '#1d1a1c'
export const eyes = (s: Shape, x: number, y: number, z: number, r: number): Shape =>
  s.box(x, y, z, r, r, r * 0.6, EYE).box(x, y, -z, r, r, r * 0.6, EYE)

// --- Sarna ---

const deer = (): Shape =>
  hull(
    beast(),
    [
      [-0.2, 0.3, 0.03, 0.035],
      [-0.16, 0.3, 0.062, 0.07],
      [-0.02, 0.285, 0.066, 0.075],
      [0.11, 0.3, 0.06, 0.075],
      [0.17, 0.32, 0.035, 0.05]
    ],
    '#9c6238',
    '#ad7043',
    '#d9bb93'
  ).box(-0.205, 0.27, 0, 0.02, 0.06, 0.045, '#f0e6d4')
const deerHead = (horns: boolean): Shape => {
  const s = hull(
    beast(),
    [
      [-0.02, -0.01, 0.034, 0.05],
      [0.05, 0.1, 0.024, 0.032],
      [0.065, 0.15, 0.022, 0.028]
    ],
    '#9c6238',
    '#ad7043',
    '#c99a6c'
  )
  hull(
    s,
    [
      [0.03, 0.165, 0.024, 0.026],
      [0.09, 0.168, 0.03, 0.032],
      [0.13, 0.152, 0.018, 0.02],
      [0.165, 0.143, 0.014, 0.015]
    ],
    '#a5693d',
    '#b57a4b',
    '#dcc09a'
  )
  s.box(0.166, 0.136, 0, 0.012, 0.014, 0.018, EYE)
  eyes(s, 0.105, 0.17, 0.028, 0.012)
  for (const k of [-1, 1]) flap(s, [0.045, 0.185, k * 0.02], [0.065, 0.19, k * 0.026], [0.03, 0.235, k * 0.062], '#8c5630')
  if (horns) {
    for (const k of [-1, 1]) {
      s.tube(
        [
          [0.06, 0.19, k * 0.014],
          [0.045, 0.24, k * 0.03],
          [0.06, 0.29, k * 0.034]
        ],
        0.007,
        '#e3d3b2',
        {sides: 3, r2: 0.003}
      )
      s.tube(
        [
          [0.047, 0.24, k * 0.03],
          [0.09, 0.27, k * 0.036]
        ],
        0.005,
        '#e3d3b2',
        {sides: 3, r2: 0.002}
      )
    }
  }
  return s
}

// --- Reszta lasu ---

const hare = (): Shape => {
  const s = hull(
    beast(),
    [
      [-0.075, 0.045, 0.018, 0.02],
      [-0.045, 0.056, 0.036, 0.044],
      [0.02, 0.052, 0.03, 0.034],
      [0.05, 0.065, 0.02, 0.022]
    ],
    '#8d7350',
    '#a08660',
    '#e2d5bd'
  )
  hull(
    s,
    [
      [0.035, 0.085, 0.02, 0.021],
      [0.065, 0.088, 0.024, 0.024],
      [0.098, 0.078, 0.01, 0.012]
    ],
    '#947a56',
    '#a88d66',
    '#dccdb2'
  )
  s.box(-0.08, 0.05, 0, 0.022, 0.022, 0.022, '#f5efe2')
  eyes(s, 0.074, 0.09, 0.023, 0.009)
  for (const k of [-1, 1]) {
    flap(s, [0.045, 0.1, k * 0.006], [0.06, 0.102, k * 0.016], [0.022, 0.175, k * 0.024], '#8d7350')
    s.box(-0.02, 0, k * 0.026, 0.06, 0.016, 0.016, '#a08660').box(0.045, 0, k * 0.016, 0.014, 0.05, 0.013, '#a08660')
  }
  return s
}

const fox = (): Shape => {
  const s = hull(
    beast(),
    [
      [-0.13, 0.13, 0.024, 0.028],
      [-0.09, 0.13, 0.037, 0.042],
      [0.05, 0.13, 0.038, 0.044],
      [0.1, 0.145, 0.028, 0.036]
    ],
    '#c5581d',
    '#d8692a',
    '#f0dcc2'
  )
  hull(
    s,
    [
      [0.085, 0.175, 0.032, 0.03],
      [0.125, 0.178, 0.036, 0.034],
      [0.155, 0.165, 0.018, 0.018],
      [0.195, 0.158, 0.009, 0.01]
    ],
    '#cc5e20',
    '#d8692a',
    '#f6ead8'
  )
  s.box(0.195, 0.156, 0, 0.012, 0.012, 0.014, EYE)
  eyes(s, 0.143, 0.18, 0.027, 0.01)
  for (const k of [-1, 1]) flap(s, [0.09, 0.2, k * 0.01], [0.112, 0.2, k * 0.036], [0.095, 0.25, k * 0.028], '#5b2c17')
  // Kita, czyli połowa lisa
  hull(
    s,
    [
      [-0.32, 0.1, 0.006, 0.006],
      [-0.27, 0.105, 0.03, 0.03]
    ],
    '#f6efe2',
    '#f6efe2',
    '#f6efe2',
    5
  )
  return hull(
    s,
    [
      [-0.27, 0.105, 0.03, 0.03],
      [-0.2, 0.12, 0.034, 0.034],
      [-0.12, 0.13, 0.014, 0.014]
    ],
    '#c5581d',
    '#d8692a',
    '#e07f42',
    5
  )
}

const boar = (young: boolean): Shape => {
  const [back, side, belly] = young ? ['#9c7043', '#b08452', '#caa676'] : ['#3b322d', '#4c4038', '#5c4d42']
  const s = hull(
    beast(),
    [
      [-0.18, 0.18, 0.035, 0.045],
      [-0.13, 0.185, 0.072, 0.08],
      [0.03, 0.2, 0.08, 0.095],
      [0.1, 0.19, 0.066, 0.082]
    ],
    back,
    side,
    belly
  )
  hull(
    s,
    [
      [0.08, 0.18, 0.062, 0.074],
      [0.17, 0.155, 0.038, 0.045],
      [0.235, 0.135, 0.022, 0.024]
    ],
    back,
    side,
    belly
  )
  s.cylinder(0, 0, 0, 0, 0, side)
  s.box(0.24, 0.118, 0, 0.014, 0.034, 0.04, '#a7796c')
  eyes(s, 0.165, 0.175, 0.036, 0.011)
  for (const k of [-1, 1]) {
    flap(s, [0.09, 0.25, k * 0.03], [0.12, 0.235, k * 0.05], [0.085, 0.29, k * 0.056], back)
    if (young) for (const y of [0.225, 0.19]) s.box(-0.03, y, k * (y > 0.2 ? 0.058 : 0.076), 0.2, 0.012, 0.012, '#ecd9b0')
    else
      s.tri([0.2, 0.13, k * 0.028], [0.222, 0.13, k * 0.028], [0.212, 0.168, k * 0.042], '#f4ecd8').tri(
        [0.222, 0.13, k * 0.028],
        [0.2, 0.13, k * 0.028],
        [0.212, 0.168, k * 0.042],
        '#f4ecd8'
      )
  }
  if (!young)
    for (let i = 0; i < 6; i++)
      flap(
        s,
        [-0.1 + i * 0.035, 0.265 + Math.sin(i * 0.6) * 0.022, 0],
        [-0.07 + i * 0.035, 0.27 + Math.sin(i * 0.6) * 0.022, 0],
        [-0.1 + i * 0.035, 0.315 + Math.sin(i * 0.6) * 0.02, 0],
        '#2a2320'
      )
  s.tube(
    [
      [-0.18, 0.2, 0],
      [-0.205, 0.17, 0.01],
      [-0.2, 0.13, 0]
    ],
    0.006,
    back,
    {sides: 3}
  )
  return s
}

const hedgehog = (): Shape => {
  const s = hull(
    beast(),
    [
      [-0.055, 0.028, 0.016, 0.014],
      [-0.03, 0.034, 0.04, 0.036],
      [0.018, 0.034, 0.038, 0.034],
      [0.04, 0.03, 0.02, 0.02],
      [0.068, 0.022, 0.006, 0.007]
    ],
    '#6b5642',
    '#8a7256',
    '#d4bd97'
  )
  s.box(0.068, 0.018, 0, 0.01, 0.01, 0.01, EYE)
  eyes(s, 0.05, 0.03, 0.014, 0.007)
  for (let i = 0; i < 26; i++) {
    const a = 0.35 + ((i * 0.618) % 1) * 2.44
    const x = -0.05 + ((i * 0.381) % 1) * 0.078
    const [c, d] = [Math.cos(a), Math.sin(a)]
    flap(
      s,
      [x + 0.008, 0.034 + d * 0.03, c * 0.034],
      [x - 0.006, 0.034 + d * 0.03, c * 0.034 + 0.007],
      [x - 0.02, 0.034 + d * 0.06, c * 0.062],
      i % 3 ? '#4d3d30' : '#cbb48c'
    )
  }
  return s
}

// --- Ptaki ---

const duck = (head: string, body: string, wing: string, small = false): Shape => {
  const s = hull(
    beast(),
    [
      [-0.105, 0.05, 0.01, 0.01],
      [-0.06, 0.025, 0.036, 0.03],
      [0.02, 0.018, 0.045, 0.036],
      [0.07, 0.03, 0.022, 0.026]
    ],
    body,
    wing,
    body
  )
  hull(
    s,
    [
      [0.03, 0.085, 0.022, 0.024],
      [0.062, 0.095, 0.026, 0.028],
      [0.088, 0.088, 0.014, 0.014]
    ],
    head
  )
  s.box(0.055, 0.035, 0, 0.03, 0.045, 0.03, small ? body : '#efe9dc')
  s.box(0.1, 0.075, 0, 0.034, 0.011, 0.024, '#e8a22c')
  return eyes(s, 0.07, 0.096, 0.024, 0.008)
}

const stork = (flying: boolean): Shape => {
  const s = beast()
  if (flying) {
    hull(
      s,
      [
        [-0.15, 0, 0.012, 0.012],
        [-0.09, 0, 0.04, 0.038],
        [0.03, 0, 0.044, 0.042],
        [0.1, 0.008, 0.018, 0.018],
        [0.2, 0.012, 0.014, 0.014],
        [0.235, 0.012, 0.018, 0.019]
      ],
      '#f5f2ea',
      '#efeade',
      '#e2dccd'
    )
    s.tube(
      [
        [0.235, 0.01, 0],
        [0.33, 0.004, 0]
      ],
      0.009,
      '#d8452e',
      {sides: 4, r2: 0.002}
    )
    for (const k of [-1, 1])
      s.tube(
        [
          [-0.1, -0.02, k * 0.014],
          [-0.3, -0.025, k * 0.012]
        ],
        0.006,
        '#d8452e',
        {sides: 3}
      )
    return flap(s, [-0.13, 0.01, -0.03], [-0.13, 0.01, 0.03], [-0.19, 0, 0], '#26262c')
  }
  hull(
    s,
    [
      [-0.13, 0.2, 0.012, 0.012],
      [-0.07, 0.225, 0.04, 0.042],
      [0.03, 0.245, 0.044, 0.048],
      [0.08, 0.27, 0.02, 0.026]
    ],
    '#f5f2ea',
    '#26262c',
    '#efeade'
  )
  s.tube(
    [
      [0.07, 0.27, 0],
      [0.1, 0.33, 0],
      [0.095, 0.39, 0]
    ],
    0.02,
    '#f5f2ea',
    {sides: 5, r2: 0.013}
  )
  hull(
    s,
    [
      [0.075, 0.405, 0.014, 0.016],
      [0.105, 0.408, 0.02, 0.021],
      [0.13, 0.4, 0.01, 0.011]
    ],
    '#f8f5ee'
  )
  s.tube(
    [
      [0.128, 0.4, 0],
      [0.225, 0.375, 0]
    ],
    0.01,
    '#d8452e',
    {sides: 4, r2: 0.002}
  )
  eyes(s, 0.112, 0.408, 0.017, 0.008)
  for (const k of [-1, 1])
    s.tube(
      [
        [-0.005, 0.21, k * 0.018],
        [-0.012, 0.1, k * 0.018],
        [0, 0, k * 0.018]
      ],
      0.007,
      '#d8452e',
      {sides: 3}
    ).box(0.014, 0, k * 0.018, 0.045, 0.006, 0.022, '#d8452e')
  return s
}

/** Skrzydło od barku na bok; `side` -1 albo 1, bo lustrzana kopia pokazałaby spód zamiast wierzchu */
export const wing = (side: number, long: number, chord: number, near: string, far: string): Shape => {
  const s = beast()
  const z = (t: number): number => side * long * t
  const [a, b, c, d]: Vec[] = [
    [chord * 0.5, 0, 0],
    [-chord * 0.5, 0, 0],
    [chord * 0.55, 0.012, z(0.45)],
    [-chord * 0.5, 0.012, z(0.45)]
  ]
  const tip: Vec = [-chord * 0.35, -0.004, z(1)]
  flap(s, a!, b!, d!, near)
  flap(s, a!, d!, c!, near)
  return flap(s, c!, d!, tip, far)
}

const bird = (): Shape =>
  flap(
    hull(
      beast(),
      [
        [-0.09, 0, 0.008, 0.008],
        [-0.03, 0, 0.024, 0.024],
        [0.045, 0.004, 0.022, 0.022],
        [0.085, 0.002, 0.004, 0.005]
      ],
      '#3b4250',
      '#4a5262',
      '#8d95a3',
      5
    ),
    [-0.08, 0, -0.018],
    [-0.08, 0, 0.018],
    [-0.14, 0, 0],
    '#333a47'
  )

const butterfly = (side: number): Shape =>
  flap(
    flap(beast(), [0.03, 0, 0], [-0.006, 0, 0], [0.034, 0, side * 0.05], '#ffffff'),
    [0.002, 0, 0],
    [-0.03, 0, 0],
    [-0.024, 0, side * 0.036],
    '#efe6da'
  )

// --- Woda ---

const fish = (color: string, belly: string): Shape => {
  const s = hull(
    beast(),
    [
      [-0.07, 0, 0.004, 0.008],
      [-0.02, 0, 0.014, 0.024],
      [0.03, 0, 0.016, 0.026],
      [0.068, -0.002, 0.005, 0.007]
    ],
    color,
    color,
    belly,
    5
  )
  flap(s, [-0.066, 0, 0], [-0.108, 0.03, 0], [-0.1, -0.026, 0], color)
  return flap(s, [0.012, 0.02, 0], [-0.024, 0.018, 0], [-0.018, 0.042, 0], shade(color, 0.85))
}

/** Korona wody po skoku ryby */
const splash = (): Shape => {
  const s = beast()
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.2832
    const [c, d] = [Math.cos(a), Math.sin(a)]
    flap(
      s,
      [c * 0.07 - d * 0.02, 0, d * 0.07 + c * 0.02],
      [c * 0.07 + d * 0.02, 0, d * 0.07 - c * 0.02],
      [c * 0.13, 0.09 + (i % 3) * 0.035, d * 0.13],
      i % 2 ? '#e9f6fa' : '#c6e4ee'
    )
  }
  return s
}

/** Słup z gniazdem: stoi cały rok i czeka na lokatora */
const nest = (): Shape => {
  const s = new Shape().cylinder(0, -0.02, 0, 0.035, 1.22, '#8b7a63', {sides: 6, r2: 0.026})
  s.box(0, 1.19, 0, 0.34, 0.02, 0.05, '#6f5d48').box(0, 1.19, 0, 0.05, 0.02, 0.34, '#6f5d48')
  s.lathe(
    0,
    1.2,
    0,
    [
      [0.13, 0],
      [0.21, 0.07],
      [0.19, 0.13],
      [0.08, 0.1],
      [0, 0.09]
    ],
    ['#7a6141', '#92764f', '#a98b5e', '#bda274'],
    9
  )
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    const [c, d] = [Math.cos(a), Math.sin(a)]
    s.tube(
      [
        [c * 0.16, 1.23 + (i % 4) * 0.02, d * 0.16],
        [c * 0.2 - d * 0.1, 1.25 + (i % 3) * 0.025, d * 0.2 + c * 0.1]
      ],
      0.008,
      i % 2 ? '#5f4a33' : '#a08458',
      {sides: 3}
    )
  }
  return s
}

const MAKERS = {
  sarna: deer,
  sarnaGlowa: () => deerHead(false),
  koziolGlowa: () => deerHead(true),
  sarnaNoga: () => leg(0.25, 0.016, '#a5693d', '#3a2a22'),
  zajac: hare,
  lis: fox,
  lisNoga: () => leg(0.11, 0.011, '#4a2a1b', '#2d1c14'),
  dzik: () => boar(false),
  warchlak: () => boar(true),
  dzikNoga: () => leg(0.14, 0.018, '#3b322d', '#1f1a18'),
  jez: hedgehog,
  kaczor: () => duck('#1f6b4f', '#b9b3a8', '#8c8478'),
  kaczka: () => duck('#8a6a48', '#a78560', '#7c6147'),
  kaczatko: () => duck('#f0cf57', '#f0cf57', '#d9b23f', true),
  bocian: () => stork(false),
  bocianLot: () => stork(true),
  bocianLewe: () => wing(-1, 0.36, 0.14, '#f5f2ea', '#26262c'),
  bocianPrawe: () => wing(1, 0.36, 0.14, '#f5f2ea', '#26262c'),
  ptak: bird,
  ptakLewe: () => wing(-1, 0.2, 0.06, '#4a5262', '#333a47'),
  ptakPrawe: () => wing(1, 0.2, 0.06, '#4a5262', '#333a47'),
  motylLewe: () => butterfly(-1),
  motylPrawe: () => butterfly(1),
  ryba: () => fish('#7f98a3', '#e4ecee'),
  karp: () => fish('#d9793a', '#f3d9b8'),
  plusk: splash,
  gniazdo: nest
} as const

export type FaunaPart = keyof typeof MAKERS
export const FAUNA = Object.keys(MAKERS) as FaunaPart[]

const made = new Map<FaunaPart, Shape>()
/** Część zwierzęcia, przodem w stronę +X. Nogi i głowy mają początek w stawie, żeby dało się nimi ruszać. */
export function faunaShape(part: FaunaPart): Shape {
  let s = made.get(part)
  if (!s) made.set(part, (s = MAKERS[part]()))
  return s
}
