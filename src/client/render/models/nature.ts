import {hash, pick, type Random} from '../../../shared/random.ts'
import type {Resource} from '../../../shared/worldgen.ts'
import {rgb, type Seasonal, Shape, shade, type Vec} from '../kit.ts'
import {beam, C, carved, disc, flat, stick, turned, variants, warp} from './tools.ts'

export type TreeKind =
  | 'dab'
  | 'lipa'
  | 'brzoza'
  | 'topola'
  | 'wierzba'
  | 'swierk'
  | 'sosna'
  | 'choinka'
  | 'jablon'
  | 'wisnia'
  | 'krzak'
  | 'kwitnacy'
  | 'suche'
  | 'pien'
  | 'kloda'
  /** Mieszanki: „dowolne liściaste” i „dowolne z sadu” */
  | 'lisciaste'
  | 'owocowe'

/** Odcienie od cienia do słońca */
export type Leaves = readonly string[]

/** Pięć odcieni między ciemnym a jasnym, z ciepłym czubkiem: tak wygląda korona, na którą pada słońce */
export function range(dark: string, light: string): Leaves {
  const part = (c: string, i: number): number => Number.parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)
  return [0, 0.25, 0.5, 0.75, 1].map(t => {
    const v = [0, 1, 2].map(i => Math.round(part(dark, i) + (part(light, i) - part(dark, i)) * t))
    return `#${v.map(n => n.toString(16).padStart(2, '0')).join('')}`
  })
}

/**
 * Roślina: zwykła bryła, która pamięta, do jakiego punktu kurczy się każdy wierzchołek.
 * Dzięki temu warstwa przyrody umie zdjąć liście na zimę i skrócić zboże po żniwach (patrz `nature.ts`).
 */
export class Plant extends Shape {
  readonly core: number[] = []
  /** Uprawa rośnie i maleje z porami roku, drzewo tylko gubi liście */
  crop = false
  /** Od którego do którego wierzchołka biegną gałązki, które wyrastają dopiero, gdy liście opadną */
  readonly twigs: [number, number][] = []

  /**
   * Gałązki w środku kępy. W bryle są zwinięte do punktu, a rozwija je dopiero zima,
   * więc latem nie wystają z korony, a kto rysuje drzewo zwykłym `Batch`, po prostu ich nie zobaczy.
   */
  twig(x: number, y: number, z: number, r: number, tall: number, count: number, seed: number): this {
    this.settle()
    const from = this.vertices
    this.as({season: 'zwykly'}, () => {
      for (let i = 0; i < count; i++) {
        const h = hash(seed, i, 44)
        const a = i * 2.4 + (h & 255) / 300
        const up = 0.25 + ((h >>> 8) & 255) / 340
        const k = Math.sqrt(1 - up * up) * r * 1.05
        const tip: Vec = [x + Math.cos(a) * k, y + up * tall * 1.1, z + Math.sin(a) * k]
        const w = 0.011 + r * 0.02
        const [p, q]: [Vec, Vec] = [
          [x - Math.sin(a) * w, y - tall * 0.25, z + Math.cos(a) * w],
          [x + Math.sin(a) * w, y - tall * 0.25, z - Math.cos(a) * w]
        ]
        this.tri(p, q, tip, BARK_DARK).tri(q, p, tip, BARK_DARK)
      }
    })
    for (let i = from * 3; i < this.position.length; i += 3) {
      this.core.push(this.position[i]!, this.position[i + 1]!, this.position[i + 2]!)
      this.position[i] = x
      this.position[i + 1] = y
      this.position[i + 2] = z
    }
    this.twigs.push([from, this.vertices])
    return this
  }
  /** Wszystko, co dotąd narysowano bez środka, stoi w miejscu */
  settle(): this {
    for (let i = this.core.length; i < this.position.length; i++) this.core.push(this.position[i]!)
    return this
  }

  /** Od teraz do końca funkcji rysunek kurczy się do punktu (x, y, z); `null` w osi zostawia ją bez zmian */
  toward(x: number | null, y: number | null, z: number | null, draw: () => void): this {
    this.settle()
    draw()
    for (let i = this.core.length; i < this.position.length; i += 3) {
      this.core.push(x ?? this.position[i]!, y ?? this.position[i + 1]!, z ?? this.position[i + 2]!)
    }
    return this
  }

  /** Kanciasta kępa liści: pierścienie obrócone względem siebie, więc widać same trójkąty. 6 boków = 36 ścianek. */
  bulb(
    x: number,
    y: number,
    z: number,
    r: number,
    leaves: Leaves,
    seed: number,
    o: {tall?: number; sides?: number; jag?: number; season?: Seasonal} = {}
  ): this {
    const sides = o.sides ?? 6
    const tall = r * (o.tall ?? 0.86)
    const jag = o.jag ?? 0.13
    const turn = (hash(seed, 3) % 628) / 100
    const point = (k: number, i: number): Vec => {
      if (k === 0) return [x, y - tall * 0.86, z]
      if (k === 4) return [x + r * 0.1, y + tall, z]
      const [wide, high] = (
        [
          [0.78, -0.52],
          [1, 0.08],
          [0.68, 0.68]
        ] as const
      )[k - 1]!
      const n = i % sides
      const a = turn + ((n + (k & 1) * 0.5) / sides) * Math.PI * 2
      const h = hash(seed, n, k)
      const j = 1 + ((h & 255) / 127.5 - 1) * jag
      return [
        x + Math.cos(a) * r * wide * j,
        y + tall * (high + (((h >> 8) & 255) / 127.5 - 1) * jag * 0.9),
        z - Math.sin(a) * r * wide * j
      ]
    }
    const {season = 'lisc'} = o
    if (season === 'lisc' || season === 'kwiat') this.twig(x, y, z, r, tall, r > 0.24 ? 7 : r > 0.14 ? 5 : 3, seed)
    return this.toward(x, y, z, () =>
      this.as({season}, () => {
        const face = (a: Vec, b: Vec, c: Vec, k: number, i: number): void => {
          const mid = (a[1] + b[1] + c[1]) / 3
          const t = ((mid - y) / tall) * 0.5 + 0.5 + ((hash(seed, i, k + 9) & 255) / 255 - 0.5) * 0.34
          this.tri(a, b, c, leaves[Math.max(0, Math.min(4, Math.round(t * 4)))]!)
        }
        for (let i = 0; i < sides; i++) {
          face(point(0, 0), point(1, i + 1), point(1, i), 0, i)
          face(point(3, i), point(3, i + 1), point(4, 0), 5, i)
          for (let k = 1; k < 3; k++) {
            // Nieparzyste pierścienie są przekręcone o pół boku
            const near = k & 1 ? i + 1 : i
            face(point(k, i), point(k, i + 1), point(k + 1, near), k * 2, i)
            face(point(k, i), point(k + 1, near), point(k + 1, near + sides - 1), k * 2 + 1, i)
          }
        }
      })
    )
  }

  /** Pień przez kolejne punkty; pierścienie leżą poziomo i są wspólne dla sąsiednich odcinków, więc kora nie pęka */
  bole(points: readonly (readonly [number, number, number, number])[], colors: readonly string[], sides = 5): this {
    const at = (k: number, i: number): Vec => {
      const [x, y, z, r] = points[k]!
      const a = (i / sides) * Math.PI * 2
      return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]
    }
    for (let k = 0; k < points.length - 1; k++) {
      for (let i = 0; i < sides; i++)
        this.quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), colors[Math.min(k, colors.length - 1)]!)
    }
    return this
  }

  /** Konar zwężający się ku końcowi */
  limb(a: Vec, b: Vec, r: number, r2: number, color: string, sides = 4): this {
    return this.tube([a, b], r, color, {sides, r2, caps: false})
  }
}

const BARK = '#6b4d36'
const BARK_DARK = '#543c2c'

/** Konary rozchodzące się z czubka pnia; zimą tylko one zostają */
function crownLimbs(s: Plant, from: Vec, ends: readonly Vec[], r: number, color: string): void {
  for (const [i, e] of ends.entries()) {
    s.limb(from, e, r * 0.55, r * 0.16, color, 3)
    if (i % 2) continue
    const mid: Vec = [from[0] + (e[0] - from[0]) * 0.55, from[1] + (e[1] - from[1]) * 0.55, from[2] + (e[2] - from[2]) * 0.55]
    s.limb(mid, [mid[0] + (e[2] - from[2]) * 0.6, mid[1] + 0.2, mid[2] - (e[0] - from[0]) * 0.6], r * 0.3, r * 0.1, color, 3)
  }
}
const OAK = [range('#355a2a', '#86a544'), range('#3d6330', '#94ae49'), range('#2f5530', '#76994a')]
/** Dąb: krótki gruby pień i rozłożysta korona z kilku kęp */
const dab = variants(6, (v, random) => {
  const s = new Plant()
  const tall = 0.36 + random() * 0.18
  const big = 0.86 + random() * 0.3
  s.bole(
    [
      [0, -0.02, 0, 0.125 * big],
      [0.015, 0.09, 0, 0.085 * big],
      [0, tall, 0.02, 0.068 * big]
    ],
    [BARK_DARK, BARK]
  )
  const ends: Vec[] = Array.from({length: 3}, (_, i) => {
    const a = (i / 3) * Math.PI * 2 + random() * 1.1 + v
    const r = (0.26 + random() * 0.12) * big
    return [Math.cos(a) * r, tall + 0.2 + random() * 0.3, Math.sin(a) * r]
  })
  const peak = tall + (0.5 + random() * 0.24) * big
  crownLimbs(s, [0, tall - 0.03, 0.02], [...ends, [0.03, peak, 0]], 0.09, BARK)
  const g = OAK[v % 3]!
  ends.forEach((e, i) => s.bulb(e[0], e[1], e[2], (0.27 + random() * 0.1) * big, g, v * 11 + i, {sides: 5}))
  s.bulb(0.02, peak, 0, (0.34 + random() * 0.07) * big, g, v * 11 + 8)
  return s.settle().bend(0.45, 1.5, 0.3)
})
const LIME = [range('#4a742f', '#a3bb4f'), range('#446d33', '#93b04c')]
/** Lipa: jajo na pniu, raz smukłe, raz pękate, z odstającym bokiem */
const lipa = variants(5, (v, random) => {
  const s = new Plant()
  const slim = v % 2 ? 1.18 : 0.94
  const foot = 0.34 + random() * 0.14
  s.limb([0, 0, 0], [0, foot, 0], 0.08, 0.055, BARK, 5)
  const g = LIME[v % 2]!
  const mid = foot + 0.38 * slim
  const peak = mid + 0.42 * slim
  const side = v % 2 ? 0.25 : -0.23
  crownLimbs(
    s,
    [0, foot - 0.03, 0],
    [
      [side, mid - 0.06, 0.13],
      [-side * 0.7, mid + 0.1, -0.1],
      [0.02, peak, 0.02]
    ],
    0.08,
    BARK
  )
  s.bulb(0, mid, 0, 0.4 / Math.sqrt(slim), g, v * 7 + 1, {sides: 7, tall: 0.92 * slim})
  s.bulb(0.05, peak, 0.02, 0.29 / Math.sqrt(slim), g, v * 7 + 2, {tall: 0.95 * slim})
  s.bulb(side, mid - 0.13, 0.14, 0.2 + random() * 0.06, g, v * 7 + 3, {sides: 5})
  return s.settle().bend(0.42, 1.5, 0.3)
})
const BIRCH = [range('#6d8a35', '#bccb62'), range('#64843a', '#a9c057')]
/** Brzoza: biały pień w czarne kreski i zwiewne, zwisające kępy */
const brzoza = variants(5, (v, random) => {
  const s = new Plant()
  const lean = (random() - 0.5) * 0.12
  const top = 1.25 + random() * 0.25
  const at = (t: number): Vec => [lean * t * t, top * t, 0]
  const bands: [number, number, number, number][] = []
  for (const t of [0, 0.13, 0.17, 0.34, 0.37, 0.52, 0.56, 1])
    bands.push([...at(t), 0.05 - t * 0.032] as unknown as [number, number, number, number])
  s.bole(bands, ['#eeeae0', '#38343a', '#f2eee4', '#38343a', '#eeeae0', '#38343a', '#eeeae0'], 5)
  const g = BIRCH[v % 2]!
  const n = 4
  for (let i = 0; i < n; i++) {
    const a = i * 2.3 + v
    const [px, py] = at(0.42 + i * 0.15)
    const r = 0.21 - i * 0.025
    const e: Vec = [px + Math.cos(a) * r, py + 0.12, Math.sin(a) * r]
    s.limb([px, py - 0.08, 0], e, 0.016, 0.006, '#4a4038', 3)
    s.bulb(e[0], e[1] - 0.03, e[2], 0.2 - i * 0.012, g, v * 13 + i, {tall: 1.35, sides: 5, jag: 0.18})
  }
  s.bulb(at(1)[0], top + 0.04, 0, 0.17, g, v * 13 + 7, {tall: 1.5, sides: 5})
  return s.settle().bend(0.7, 1.7, 0.2)
})

const POPLAR = [range('#476a30', '#93ad4b'), range('#3f6433', '#84a24a')]
/** Topola włoska: strzelista jak wykrzyknik przy szosie */
const topola = variants(3, (v, random) => {
  const s = new Plant()
  s.bole(
    [
      [0, -0.02, 0, 0.075],
      [0, 0.34, 0, 0.05],
      [0, 1.75, 0, 0.012]
    ],
    [BARK],
    4
  )
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4
    s.limb([0, 0.45 + i * 0.2, 0], [Math.cos(a) * 0.12, 0.8 + i * 0.22, Math.sin(a) * 0.12], 0.018, 0.006, BARK, 3)
  }
  const g = POPLAR[v % 2]!
  s.bulb(0, 0.68, 0, 0.23, g, v * 5 + 1, {tall: 1.9})
  s.bulb(0.02, 1.22, 0.01, 0.2, g, v * 5 + 2, {tall: 2.2})
  s.bulb(-0.01, 1.78 + random() * 0.1, 0, 0.12, g, v * 5 + 3, {tall: 2.6, sides: 5})
  return s.settle().bend(0.75, 2.2, 0.4)
})

const WILLOW = range('#7b8f42', '#c3cd72')
/** Mazowiecka wierzba głowiasta: krzywy dziuplasty pień i czupryna witek. Co trzecia płacze. */
const wierzba = variants(6, (v, random) => {
  const s = new Plant()
  if (v % 3 === 2) {
    s.limb([0, 0, 0], [0.04, 0.55, 0], 0.09, 0.06, BARK, 5)
    crownLimbs(
      s,
      [0.04, 0.5, 0],
      [
        [0.28, 1, 0.1],
        [-0.24, 1.02, -0.1],
        [0, 1.1, -0.2]
      ],
      0.07,
      BARK
    )
    s.bulb(0.02, 1.06, 0, 0.4, WILLOW, v, {tall: 0.62, sides: 7})
    // Witki sięgają prawie trawy
    s.toward(0.02, 1.02, 0, () =>
      s.as({season: 'lisc'}, () => {
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2
          const r = 0.36 + (i % 3) * 0.05
          const low = 0.16 + random() * 0.26
          const w = 0.1
          const [c, n] = [Math.cos(a), Math.sin(a)]
          const top: Vec = [c * r * 0.72, 1.06, n * r * 0.72]
          const side = (k: number, y: number, out: number): Vec => [c * r * out - n * w * k, y, n * r * out + c * w * k]
          const color = WILLOW[1 + (i % 3)]!
          const [l, m, p, q] = [side(-1, 0.78, 1.1), side(1, 0.78, 1.1), side(0.85, low, 1.06), side(-0.85, low, 1.06)]
          s.tri(l, top, m, color)
            .quad(l, m, p, q, WILLOW[i % 3]!)
            .quad(m, l, q, p, WILLOW[0]!)
        }
      })
    )
    return s.settle().bend(0.55, 1.4, 0.3)
  }
  const lean = (v % 2 ? 1 : -1) * (0.06 + random() * 0.07)
  s.bole(
    [
      [0, -0.02, 0, 0.165],
      [lean * 0.3, 0.22, 0, 0.115],
      [lean, 0.54, 0, 0.13]
    ],
    [BARK_DARK, BARK],
    6
  )
  s.add(
    carved(new Shape().ico(0, 0, 0, 0.17, ['#5d4736', '#725a44', '#665040'], {squash: 0.72, jag: 0.16, seed: v}), 0.01, v),
    lean,
    0.58,
    0
  )
  // Dziupla, w której ktoś mieszka
  s.quad(
    [lean * 0.6 - 0.035, 0.3, 0.124],
    [lean * 0.6 + 0.035, 0.3, 0.124],
    [lean * 0.6 + 0.03, 0.4, 0.128],
    [lean * 0.6 - 0.03, 0.4, 0.128],
    '#241a14'
  )
  const n = 11
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + random() * 0.3
    const inner = i % 3 === 0
    const out = inner ? 0.12 : 0.32 + random() * 0.12
    const h = (inner ? 1.24 : 0.98) + random() * 0.14
    const foot: Vec = [lean + Math.cos(a) * 0.08, 0.62, Math.sin(a) * 0.08]
    const tip: Vec = [lean + Math.cos(a) * out, h, Math.sin(a) * out]
    s.limb(foot, tip, 0.016, 0.005, '#8a7440', 3)
    s.toward(foot[0], foot[1], foot[2], () =>
      s.as({season: 'lisc'}, () => {
        const m: Vec = [foot[0] + (tip[0] - foot[0]) * 0.58, foot[1] + (tip[1] - foot[1]) * 0.52, foot[2] + (tip[2] - foot[2]) * 0.58]
        const [c, d] = [Math.cos(a) * 0.075, Math.sin(a) * 0.075]
        const ring: Vec[] = [
          [m[0] - d, m[1], m[2] + c],
          [m[0] + c, m[1] - 0.05, m[2] + d],
          [m[0] + d, m[1], m[2] - c],
          [m[0] - c, m[1] + 0.05, m[2] - d]
        ]
        for (let k = 0; k < 4; k++) {
          const [p, q] = [ring[k]!, ring[(k + 1) % 4]!]
          s.tri(q, p, tip, WILLOW[1 + ((i + k) % 4)]!).tri(p, q, foot, WILLOW[(i + k) % 3]!)
        }
      })
    )
  }
  return s.settle().bend(0.6, 1.2, 0.55)
})

const SPRUCE = [
  ['#1f4433', '#2f5f45', '#3f7350'],
  ['#24493a', '#37684c', '#4a7d56'],
  ['#214034', '#2d5846', '#3c6d55']
] as const
/** Piętro świerka: gwiazda z opadającymi czubkami, z ciemnym spodem */
export function skirt(
  s: Shape,
  y: number,
  r: number,
  h: number,
  tone: readonly [string, string, string],
  seed: number,
  points = 7,
  lean = 0
): void {
  const n = points * 2
  const rim = Array.from({length: n}, (_, i): Vec => {
    const long = i % 2 === 0
    const k = hash(seed, i, 5)
    const rr = r * (long ? 0.94 + (k & 255) / 1700 : 0.6)
    const a = (i / n) * Math.PI * 2 + seed
    return [lean + Math.cos(a) * rr, y - (long ? 0.075 * (r / 0.4) : -0.015) + (((k >> 8) & 255) / 255 - 0.5) * 0.03, -Math.sin(a) * rr]
  })
  const top: Vec = [lean, y + h, 0]
  const low: Vec = [lean, y + h * 0.12, 0]
  for (let i = 0; i < n; i++) {
    const [a, b] = [rim[i]!, rim[(i + 1) % n]!]
    s.tri(a, b, top, tone[1 + (hash(seed, i, 2) & 1)]!)
    if (i % 2 === 0) s.tri(rim[(i + n - 1) % n]!, low, b, tone[0])
  }
}

const swierk = variants(6, (v, random) => {
  const s = new Plant()
  const tall = 1.35 + (v % 3) * 0.3 + random() * 0.12
  const wide = 0.36 + (v % 2) * 0.06
  s.tube(
    [
      [0, 0, 0],
      [0, tall * 0.35, 0]
    ],
    0.05,
    BARK_DARK,
    {sides: 5, r2: 0.03, caps: false}
  )
  const tiers = v % 3 === 2 ? 5 : 4
  s.as({season: 'igly'}, () => {
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers
      const y = 0.2 + t * (tall - 0.28)
      skirt(s, y, wide * (1 - t * 0.82), ((tall - y) * 1.25) / (tiers - i * 0.72), SPRUCE[v % 3]!, v * 9 + i, i > 2 ? 5 : 6)
    }
  })
  return s.settle().bend(0.32, 2, 0.3)
})

/** Młody świerk albo choinka przed rębnią */
const choinka = variants(3, v => {
  const s = new Plant()
  s.tube(
    [
      [0, 0, 0],
      [0, 0.12, 0]
    ],
    0.025,
    BARK_DARK,
    {sides: 3, caps: false}
  )
  s.as({season: 'igly'}, () => {
    skirt(s, 0.1, 0.22, 0.34, SPRUCE[v]!, v + 40, 5)
    skirt(s, 0.28, 0.15, 0.36 + v * 0.05, SPRUCE[v]!, v + 50, 5)
  })
  return s.settle().bend(0.2, 0.7)
})

const PINE = range('#2c5138', '#6d8f58')
/** Sosna: rudy, wysoki pień i płaskie parasole igieł na samej górze */
const sosna = variants(5, (v, random) => {
  const s = new Plant()
  const tall = 1.45 + random() * 0.4
  const lean = (random() - 0.5) * 0.22
  const at = (t: number): Vec => [lean * t * t, tall * t, 0]
  s.tube([at(0), at(0.35)], 0.06, '#5d4537', {sides: 5, r2: 0.048, caps: false})
  s.tube([at(0.35), at(0.95)], 0.048, '#b06f43', {sides: 5, r2: 0.026, caps: false})
  const pads: [number, number, number, number][] = [[lean, tall, 0, 0.32]]
  for (let i = 0; i < 2 + (v % 2); i++) {
    const a = i * 2.2 + v
    const y = tall * (0.62 + i * 0.11)
    pads.push([lean * 0.5 + Math.cos(a) * 0.25, y, Math.sin(a) * 0.25, 0.22])
    s.tube(
      [
        [lean * 0.4, y - 0.12, 0],
        [lean * 0.5 + Math.cos(a) * 0.24, y - 0.02, Math.sin(a) * 0.24]
      ],
      0.02,
      '#a5653c',
      {sides: 3, r2: 0.01, caps: false}
    )
  }
  const needles = new Plant()
  pads.forEach(([x, y, z, r], i) => needles.bulb(x, y, z, r, PINE, v * 17 + i, {tall: 0.62, sides: i ? 5 : 6, jag: 0.24, season: 'igly'}))
  needles.bulb(lean + 0.05, tall + 0.17, 0.02, 0.19, PINE, v * 17 + 9, {tall: 0.72, sides: 5, jag: 0.2, season: 'igly'})
  // Dołożone zwykłą bryłą: igły nie spadają na zimę
  s.add(needles)
  return s.settle().bend(0.4, 2, 0.6)
})

const APPLE = [range('#46702f', '#93b04a'), range('#4d7535', '#a2b852')]
/** Owoce na koronie; siedzą na liściach i znikają razem z nimi */
function fruit(s: Plant, x: number, y: number, z: number, r: number, n: number, size: number, color: string, seed: number): void {
  s.toward(x, y, z, () =>
    s.as({season: 'czysty', gloss: 0.25}, () => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + seed
        const up = -0.45 + ((i * 0.37) % 1) * 0.95
        const k = Math.sqrt(1 - up * up) * r * 0.88
        const [px, py, pz] = [x + Math.cos(a) * k, y + up * r * 0.82, z + Math.sin(a) * k]
        s.tri(
          [px - size * Math.sin(a), py, pz + size * Math.cos(a)],
          [px + size * Math.sin(a), py, pz - size * Math.cos(a)],
          [px, py + size * 1.5, pz],
          color
        )
        s.tri(
          [px + size * Math.sin(a), py, pz - size * Math.cos(a)],
          [px - size * Math.sin(a), py, pz + size * Math.cos(a)],
          [px + Math.cos(a) * size, py - size, pz + Math.sin(a) * size],
          shade(color, 0.8)
        )
      }
    })
  )
}

/** Pień bielony wapnem do połowy, jak w każdym sadzie */
function orchard(s: Plant, v: number, g: Leaves, random: Random): [number, number, number, number][] {
  s.bole(
    [
      [0, -0.02, 0, 0.058],
      [0.01, 0.2, 0, 0.046],
      [0, 0.32, 0, 0.04]
    ],
    ['#efece2', BARK]
  )
  const puffs: [number, number, number, number][] = [
    [0.15, 0.56, 0.05, 0.25],
    [-0.15, 0.58, -0.04, 0.24],
    [0.01, 0.76 + random() * 0.05, 0.02, 0.25]
  ]
  crownLimbs(
    s,
    [0, 0.3, 0],
    puffs.map(([x, y, z]): Vec => [x, y + 0.06, z]),
    0.05,
    BARK
  )
  puffs.forEach(([x, y, z, r], i) => s.bulb(x, y, z, r, g, v * 19 + i, {sides: i === 2 ? 6 : 5, season: 'kwiat'}))
  return puffs
}
const jablon = variants(4, (v, random) => {
  const s = new Plant()
  orchard(s, v, APPLE[v % 2]!, random).forEach(([x, y, z, r], i) =>
    fruit(s, x, y, z, r, 5, 0.032, v % 3 === 2 ? '#d9b13a' : '#c43a2b', i + v)
  )
  return s.settle().bend(0.4, 1, 0.25)
})
const wisnia = variants(4, (v, random) => {
  const s = new Plant()
  orchard(s, v + 5, APPLE[1 - (v % 2)]!, random).forEach(([x, y, z, r], i) =>
    fruit(s, x, y, z, r, 6, 0.02, v === 3 ? '#4d3a7a' : '#a3172a', i + v)
  )
  return s.settle().bend(0.4, 1, 0.25)
})

const BUSHES = [range('#3a5f2e', '#86a546'), range('#4b6f2f', '#a4b651'), range('#35593a', '#6f9350')]
const krzak = variants(6, (v, random) => {
  const s = new Plant()
  for (let i = 0; i < 3; i++) s.limb([0, 0, 0], [Math.cos(i * 2.1 + v) * 0.14, 0.24, Math.sin(i * 2.1 + v) * 0.14], 0.014, 0.005, BARK, 3)
  const g = BUSHES[v % 3]!
  s.bulb(0, 0.17, 0, 0.21 + random() * 0.05, g, v * 3 + 100, {tall: 0.85, sides: 5})
  if (v % 2) s.bulb(0.18, 0.12, 0.07, 0.14, g, v * 3 + 101, {tall: 0.9, sides: 5})
  return s.settle().bend(0.3, 0.45)
})

/** Bez, dzika róża, forsycja i hortensja, czyli to, co kwitnie przy polskim płocie */
const kwitnacy = variants(4, v => {
  const s = new Plant()
  const [petal, g] = (
    [
      ['#a58bd0', BUSHES[0]!],
      ['#e58aa2', BUSHES[1]!],
      ['#efd04a', BUSHES[1]!],
      ['#8fb4e0', BUSHES[2]!]
    ] as const
  )[v]!
  for (let i = 0; i < 3; i++) s.limb([0, 0, 0], [Math.cos(i * 2.1) * 0.12, 0.28, Math.sin(i * 2.1) * 0.12], 0.014, 0.005, BARK, 3)
  s.bulb(0, 0.2, 0, 0.24, g, v + 200, {sides: 6})
  s.toward(0, 0.2, 0, () =>
    s.as({season: 'lisc'}, () => {
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4
        const up = 0.02 + ((i * 0.31) % 1) * 0.86
        const k = Math.sqrt(1 - up * up) * 0.225
        const [x, y, z] = [Math.cos(a) * k, 0.2 + up * 0.2, Math.sin(a) * k]
        s.cylinder(x, y - 0.012, z, 0.028, 0.05, i % 3 ? petal : shade(petal, 1.12), {sides: 3, r2: 0, turn: a})
      }
    })
  )
  return s.settle().bend(0.3, 0.45)
})

/** Uschnięte drzewo, najlepsza gałąź dla kruka */
const suche = variants(3, (v, random) => {
  const s = new Shape()
  const color = ['#8d8074', '#7a6d62', '#998c7c'][v]!
  const tall = 0.9 + random() * 0.4
  s.tube(
    [
      [0, 0, 0],
      [0.03, tall * 0.5, 0.02],
      [-0.03, tall, 0]
    ],
    0.07,
    color,
    {sides: 5, r2: 0.012}
  )
  for (let i = 0; i < 4; i++) {
    const a = i * 1.9 + v
    const y = tall * (0.4 + i * 0.13)
    const r = 0.3 - i * 0.035
    const e: Vec = [Math.cos(a) * r, y + 0.2, Math.sin(a) * r]
    s.tube([[0, y, 0], e], 0.026, color, {sides: 3, r2: 0.008, caps: false})
    s.tube([e, [e[0] * 1.3, e[1] + 0.14, e[2] * 1.05]], 0.009, color, {sides: 3, r2: 0.003, caps: false})
  }
  return s
})

/** Pniak z siekaniną albo z rodziną opieniek */
const pien = variants(4, v => {
  const s = new Shape()
  const h = 0.12 + (v % 2) * 0.05
  s.cylinder(0, 0, 0, 0.13, h, v % 2 ? BARK : '#75563c', {sides: 7, r2: 0.105, top: '#d3a871'})
  s.cylinder(0, h, 0, 0.055, 0.004, '#b98a55', {sides: 6})
  for (let i = 0; i < 3; i++)
    s.tube(
      [
        [Math.cos(i * 2.1) * 0.1, 0.05, Math.sin(i * 2.1) * 0.1],
        [Math.cos(i * 2.1) * 0.21, 0, Math.sin(i * 2.1) * 0.21]
      ],
      0.035,
      BARK,
      {sides: 3, r2: 0.01, caps: false}
    )
  if (v > 1) {
    for (let i = 0; i < 4; i++) {
      const [x, z] = [0.13 + (i % 2) * 0.05, -0.08 + i * 0.05]
      s.cylinder(x, 0.02, z, 0.01, 0.05 + (i % 3) * 0.015, '#e9dcc0', {sides: 3})
      s.cylinder(x, 0.065 + (i % 3) * 0.015, z, 0.032, 0.026, '#c08a3e', {sides: 5, r2: 0.008})
    }
  }
  return s
})

/** Powalone drzewo obrośnięte mchem */
const kloda = variants(3, (v, random) => {
  const s = new Shape()
  const l = 0.42 + random() * 0.12
  s.tube(
    [
      [-l, 0.075, 0],
      [l, 0.06, 0.05]
    ],
    0.085,
    BARK,
    {sides: 6, r2: 0.06}
  )
  s.cylinder(-l - 0.004, 0, 0, 0.001, 0.001, BARK, {sides: 3})
  s.add(turned(new Shape().cylinder(0, 0, 0, 0.07, 0.01, '#d3a871', {sides: 6}), 0, 0, Math.PI / 2), -l, 0.075, 0)
  s.tube(
    [
      [0.1, 0.1, 0.02],
      [0.2, 0.32, -0.05]
    ],
    0.026,
    BARK,
    {sides: 3, r2: 0.008, caps: false}
  )
  s.as({season: 'trawa'}, () => {
    for (let i = 0; i < 4; i++)
      s.add(
        carved(new Shape().cylinder(0, 0, 0, 0.07, 0.03, '#6d8a3f', {sides: 5, r2: 0.03, top: '#86a04c'}), 0.012, v + i),
        -0.26 + i * 0.16,
        0.13 - i * 0.008,
        0.01 + i * 0.01
      )
  })
  return s
})

const TREES: Record<TreeKind, (seed: number) => Shape> = {
  dab,
  lipa,
  brzoza,
  topola,
  wierzba,
  swierk,
  sosna,
  choinka,
  jablon,
  wisnia,
  krzak,
  kwitnacy,
  suche,
  pien,
  kloda,
  lisciaste: seed => (hash(Math.trunc(seed), 7) % 5 < 3 ? dab(seed) : lipa(seed)),
  owocowe: seed => (hash(Math.trunc(seed), 7) % 2 ? jablon(seed) : wisnia(seed))
}
export const treeShape = (kind: TreeKind, seed: number): Shape => TREES[kind](seed)

// --- Pole ---

export type Crop = 'zboze' | 'rzepak' | 'kukurydza' | 'sloneczniki' | 'kapusta' | 'sciernisko'
export const CROPS: readonly Crop[] = ['zboze', 'rzepak', 'kukurydza', 'sloneczniki', 'kapusta', 'sciernisko']

/** Dół łanu jest w cieniu i w innym kolorze niż kłosy; robimy to na wierzchołkach, bez jednego dodatkowego trójkąta */
function shaded(s: Plant, top: number, low = 0.5, tint?: string): Plant {
  const under = tint ? rgb(tint) : null
  for (let i = 0; i < s.vertices; i++) {
    const t = Math.min(1, s.position[i * 3 + 1]! / top)
    for (let c = 0; c < 3; c++) {
      const own = s.color[i * 3 + c]!
      s.color[i * 3 + c] = under ? under[c]! + (own - under[c]!) * Math.min(1, t * 1.35) : own * (low + (1 - low) * t)
    }
  }
  return s
}
/** Rząd łanu z poszarpanym grzbietem, wzdłuż X od krawędzi do krawędzi pola */
function sheafRow(s: Plant, z: number, h: number, wide: number, random: Random, ears: readonly string[], stalk: string, n = 5): void {
  const tops = Array.from({length: n * 2 + 1}, (_, i) => (i % 2 ? h * (0.96 + random() * 0.12) : h * (0.72 + random() * 0.1)))
  tops[0] = tops[n * 2] = h * 0.76
  for (let i = 0; i < n * 2; i++) {
    const [x, u] = [-0.5 + i / (n * 2), -0.5 + (i + 1) / (n * 2)]
    const [a, b] = [tops[i]!, tops[i + 1]!]
    const mid = h * 0.55
    const c = ears[(i + Math.floor(random() * 3)) % ears.length]!
    s.quad([x, 0, z + wide], [u, 0, z + wide], [u, b, z], [x, a, z], i % 2 ? c : ears[0]!)
    s.quad([u, 0, z - wide], [x, 0, z - wide], [x, a, z], [u, b, z], i % 2 ? ears[0]! : c)
    if (i % 4 === 1) s.tri([x, mid * 0.2, z + wide * 1.02], [u, mid * 0.2, z + wide * 1.02], [(x + u) / 2, mid, z + wide * 0.62], stalk)
  }
}

const crops: Record<Crop, (v: number, random: Random) => Plant> = {
  zboze: (v, random) => {
    const s = new Plant()
    const ears = [
      ['#d3a548', '#e0b75c', '#c69538'],
      ['#dcb567', '#e7c67c', '#cfa352'],
      ['#c89c4b', '#d8b062', '#b98b3b']
    ][v % 3]!
    s.toward(null, 0, null, () =>
      s.as({season: 'zboze'}, () => {
        for (let i = 0; i < 4; i++) sheafRow(s, -0.375 + i * 0.25, 0.23 + random() * 0.03, 0.1, random, ears, '#a98238')
        // Maki i chabry w co drugim łanie
        if (v % 2) {
          for (let i = 0; i < 5; i++) {
            const [x, z] = [random() * 0.86 - 0.43, -0.25 + (i % 3) * 0.25 + 0.02]
            s.cylinder(x, 0.19, z, 0.034, 0.035, v === 1 ? '#d23c2c' : '#4f6fc4', {sides: 4, r2: 0.012, top: '#2b2430', turn: i})
          }
        }
      })
    )
    return shaded(s, 0.24, 0.55, '#8d7434')
  },
  rzepak: (v, random) => {
    const s = new Plant()
    const bloom = [
      ['#e6c52f', '#f1d74c', '#d9b524'],
      ['#ecce3c', '#f4dd5c', '#dcbb2b'],
      ['#e0bd2b', '#eed14a', '#d2ae22']
    ][v % 3]!
    // Rzepak jest żółty od wiosny do żniw, więc nie dostaje cechy zboża
    s.toward(null, 0, null, () => {
      for (let i = 0; i < 4; i++) {
        const z = -0.375 + i * 0.25
        sheafRow(s, z, 0.25 + random() * 0.03, 0.125, random, bloom, bloom[2]!, 4)
        for (let k = 0; k < 3; k++) {
          const [x, y] = [-0.36 + k * 0.34 + (random() - 0.5) * 0.14, 0.215 + random() * 0.05]
          s.cylinder(x, y, z + (random() - 0.5) * 0.1, 0.05, 0.05, bloom[k]!, {sides: 4, r2: 0.012, turn: random() * 3})
        }
      }
    })
    return shaded(s, 0.24, 0.6, '#5d7d31')
  },
  kukurydza: (v, random) => {
    const s = new Plant()
    s.toward(null, 0, null, () =>
      s.as({season: 'zboze'}, () => {
        for (let i = 0; i < 9; i++) {
          const x = -0.36 + (i % 3) * 0.335 + (random() - 0.5) * 0.07
          const z = -0.333 + Math.floor(i / 3) * 0.333
          const h = 0.5 + random() * 0.1
          stick(s, [x, 0, z], [x, h, z], 0.013, '#7f9440')
          for (let k = 0; k < 5; k++) {
            const a = k * 1.7 + i + v
            const y = h * (0.12 + k * 0.16)
            const [c, d] = [Math.cos(a), Math.sin(a)]
            const m: Vec = [x + c * 0.1, y + 0.1, z + d * 0.1]
            const e: Vec = [x + c * 0.2, y + 0.02, z + d * 0.2]
            const w = 0.04
            const color = ['#6f9038', '#83a344', '#5f8032'][(i + k) % 3]!
            s.tri([x, y, z], [m[0] - d * w, m[1], m[2] + c * w], [m[0] + d * w, m[1], m[2] - c * w], color)
            s.tri([m[0] - d * w, m[1], m[2] + c * w], e, [m[0] + d * w, m[1], m[2] - c * w], shade(color, 1.1))
          }
          s.cylinder(x + 0.02, h * 0.52, z + 0.012, 0.022, 0.09, '#d9b54a', {sides: 3, r2: 0.008})
          s.cylinder(x, h - 0.01, z, 0.026, 0.085, '#c9a860', {sides: 3, r2: 0})
        }
      })
    )
    return shaded(s, 0.5, 0.55)
  },
  sloneczniki: (v, random) => {
    const s = new Plant()
    s.toward(null, 0, null, () =>
      s.as({season: 'zboze'}, () => {
        for (let i = 0; i < 9; i++) {
          const x = -0.35 + (i % 3) * 0.33 + (random() - 0.5) * 0.08
          const z = -0.333 + Math.floor(i / 3) * 0.333
          const h = 0.4 + random() * 0.12
          stick(s, [x, 0, z], [x, h, z], 0.012, '#6f8a3a')
          for (const k of [0, 1]) {
            const a = k * 3.1 + i * 1.3 + v
            const [c, d] = [Math.cos(a), Math.sin(a)]
            s.tri(
              [x, h * 0.42, z],
              [x + c * 0.12 - d * 0.045, h * 0.56, z + d * 0.12 + c * 0.045],
              [x + c * 0.12 + d * 0.045, h * 0.56, z + d * 0.12 - c * 0.045],
              k ? '#668a35' : '#7a9b40'
            )
          }
          // Wszystkie głowy patrzą w tę samą stronę, jak to słoneczniki
          const r = 0.082 + random() * 0.018
          const head = new Shape()
          for (let k = 0; k < 7; k++) {
            const [a, b] = [(k / 7) * 6.2832, ((k + 1) / 7) * 6.2832]
            head.tri(
              [Math.cos(a) * r * 0.62, 0, -Math.sin(a) * r * 0.62],
              [Math.cos((a + b) / 2) * r * 1.16, 0, -Math.sin((a + b) / 2) * r * 1.16],
              [0, 0.012, 0],
              k % 2 ? '#efb92f' : '#e5a520'
            )
            head.tri(
              [Math.cos((a + b) / 2) * r * 1.16, 0, -Math.sin((a + b) / 2) * r * 1.16],
              [Math.cos(b) * r * 0.62, 0, -Math.sin(b) * r * 0.62],
              [0, 0.012, 0],
              '#f3c545'
            )
          }
          disc(head, 0, 0.018, 0, r * 0.48, '#4b3322', 6)
          s.add(turned(head.look({season: 'zboze'}), 0.85, 0.55, 0), x, h, z)
        }
      })
    )
    for (let i = 3; i < s.fx.length; i += 4) s.fx[i] = 4 * 32
    return shaded(s, 0.4, 0.6)
  },
  kapusta: (v, random) => {
    const s = new Plant()
    const g = v % 2 ? ['#7d9a6e', '#9db784', '#b9cb9c'] : ['#6f7f8f', '#7f6f95', '#9a86a8']
    s.toward(null, 0, null, () =>
      s.as({season: 'zboze'}, () => {
        for (let i = 0; i < 9; i++) {
          const x = -0.35 + (i % 3) * 0.333
          const z = -0.333 + Math.floor(i / 3) * 0.333
          const r = 0.1 + random() * 0.02
          s.lathe(
            x,
            0,
            z,
            [
              [r * 1.25, 0.01],
              [r * 0.8, 0.075],
              [0, 0.105]
            ],
            [g[0]!, g[1]!],
            6,
            random() * 3
          )
          s.lathe(
            x,
            0.03,
            z,
            [
              [r * 0.62, 0],
              [r * 0.5, 0.085],
              [0, 0.12]
            ],
            [g[1]!, g[2]!],
            5,
            random() * 3
          )
        }
      })
    )
    return s
  },
  sciernisko: (_v, random) => {
    const s = new Plant()
    s.toward(null, 0, null, () =>
      s.as({season: 'zboze'}, () => {
        for (let i = 0; i < 4; i++) {
          const z = -0.375 + i * 0.25
          for (let k = 0; k < 6; k++) {
            const x = -0.42 + k * 0.168 + (random() - 0.5) * 0.05
            s.tri([x - 0.05, 0, z], [x + 0.05, 0, z], [x, 0.07, z + 0.015], '#d8bb74').tri(
              [x + 0.05, 0, z],
              [x - 0.05, 0, z],
              [x, 0.07, z + 0.015],
              '#c5a55c'
            )
          }
        }
      })
    )
    return s
  }
}
const grow = (crop: Crop): ((seed: number) => Shape) =>
  variants(3, (v, random) => {
    const s = crops[crop](v, random).settle()
    s.crop = true
    return s.bend(crop === 'kapusta' ? 0 : 0.35, 0.4)
  })
const grown = Object.fromEntries(CROPS.map(c => [c, grow(c)])) as Record<Crop, (seed: number) => Shape>
/** Jedno pole uprawy; rzędy biegną wzdłuż X i łączą się z sąsiednim polem */
export const cropShape = (crop: Crop, seed: number): Shape => grown[crop](seed)
export const fieldShape = (seed: number): Shape => cropShape(CROPS[hash(Math.trunc(seed), 23) % 5]!, seed)

// --- Skały ---

const ROCKS = [range('#6f6862', '#b3a897'), range('#6b6a6c', '#a9a7a3'), range('#77685a', '#bba98f')]
const boulder = (r: number, h: number, seed: number, color: string): Shape =>
  carved(
    new Shape().lathe(
      0,
      0,
      0,
      [
        [r * 0.92, 0],
        [r, h * 0.45],
        [r * 0.55, h],
        [0, h * 1.02]
      ],
      [shade(color, 0.88), color, shade(color, 1.16)],
      6,
      seed
    ),
    r * 0.16,
    seed
  )

/** Głaz: kanciasta bryła wkopana w ziemię, z mchem po północnej stronie */
export const rockShape = variants(8, (v, random) => {
  const s = new Plant()
  const tone = ROCKS[v % 3]!
  const lump = (x: number, z: number, r: number, tall: number, seed: number): void => {
    s.bulb(x, r * tall * 0.36, z, r, tone, seed, {tall, sides: 6, jag: 0.2, season: 'zwykly'})
  }
  lump(0, 0, 0.27 + random() * 0.07, 0.72 + random() * 0.4, v + 300)
  if (v % 4 !== 1) lump(0.29, 0.13, 0.15, 0.75, v + 310)
  if (v % 3 === 0) lump(-0.2, 0.25, 0.11, 0.8, v + 320)
  const out = new Shape()
  // Spód bryły schodzi pod ziemię, więc go ucinamy, żeby nie prześwitywał na skarpie
  const cut = warp(s, ([x, y, z]) => [x, Math.max(-0.02 - Math.abs(x) * 0.02 - Math.abs(z) * 0.03, y), z])
  for (let i = 0; i < cut.position.length; i += 9) {
    if (Math.hypot(cut.normal[i]!, cut.normal[i + 1]!, cut.normal[i + 2]!) < 0.5) continue
    if (cut.normal[i + 1]! < -0.3) continue
    for (let k = 0; k < 9; k++) {
      out.position.push(cut.position[i + k]!)
      out.normal.push(cut.normal[i + k]!)
      out.color.push(cut.color[i + k]!)
    }
    for (let k = 0; k < 12; k++) out.fx.push(cut.fx[(i / 3) * 4 + k]!)
  }
  if (v % 2)
    out.as({season: 'trawa'}, q =>
      q.add(
        carved(new Shape().look({season: 'trawa'}).cylinder(0, 0, 0, 0.13, 0.03, '#75903f', {sides: 6, r2: 0.06, top: '#8aa24c'}), 0.02, v),
        -0.03,
        (0.27 + 0.05) * 1.02,
        -0.02
      )
    )
  return out
})

/** Iglica albo ostaniec na grani */
export const cragShape = variants(5, (v, random) => {
  const s = new Shape()
  const n = 2 + (v % 3)
  for (let i = 0; i < n; i++) {
    const h = (0.75 + random() * 0.75) * (i ? 0.62 : 1)
    const r = 0.2 + random() * 0.1
    const [x, z] = [i ? Math.cos(i * 2.2 + v) * 0.27 : 0, i ? Math.sin(i * 2.2 + v) * 0.27 : 0]
    const lean = (random() - 0.5) * 0.3
    const tone = ROCKS[(v + i) % 3]!
    const one = new Shape().lathe(
      0,
      0,
      0,
      [
        [r * 1.25, -0.3],
        [r, h * 0.34],
        [r * 0.72, h * 0.62],
        [r * 0.2, h]
      ],
      [tone[1]!, tone[2]!, tone[3]!],
      5,
      random() * 6
    )
    one.lathe(
      0,
      0,
      0,
      [
        [r * 0.2, h],
        [0, h * 1.02]
      ],
      tone[4]!,
      5,
      0
    )
    s.add(
      warp(carved(one, 0.045, v * 5 + i), ([px, y, pz]) => [px + y * lean, y, pz]),
      x,
      0,
      z
    )
  }
  return s
})

/** Piarg: kilka odłamków pod ścianą */
export const screeShape = variants(4, (v, random) => {
  const s = new Shape()
  for (let i = 0; i < 6; i++) {
    const r = 0.04 + random() * 0.08
    s.ico(
      Math.cos(i * 2.4 + v) * 0.36 * Math.sqrt((i + 1) / 6),
      r * 0.35,
      Math.sin(i * 2.4 + v) * 0.36 * Math.sqrt((i + 1) / 6),
      r,
      ROCKS[(v + i) % 3]!.slice(1),
      {jag: 0.22, squash: 0.75, seed: v * 7 + i}
    )
  }
  return s
})

// --- Nad wodą i pod wodą ---

/** Trzcina i pałki wodne; stoją w płytkiej wodzie, więc zaczynają się pod taflą */
export const reedShape = variants(5, (v, random) => {
  const s = new Shape()
  s.as({season: 'trawa'}, () => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + v
      const r = Math.sqrt(i / 9) * 0.24
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      const h = 0.5 + random() * 0.32
      const lean = 0.05 + random() * 0.09
      const [tx, tz] = [x + Math.cos(a) * lean, z + Math.sin(a) * lean]
      const w = 0.016
      const color = ['#7d9446', '#93a552', '#6a8440', '#a8a65c'][i % 4]!
      const [px, pz] = [-Math.sin(a) * w, Math.cos(a) * w]
      s.tri([x - px, -0.3, z - pz], [x + px, -0.3, z + pz], [tx, h, tz], color).tri(
        [x + px, -0.3, z + pz],
        [x - px, -0.3, z - pz],
        [tx, h, tz],
        shade(color, 0.85)
      )
      if (i % 3 === 0) {
        stick(s, [x, -0.3, z], [x, h * 1.02, z], 0.007, '#8c8a4a')
        s.look({season: 'zwykly'})
          .cylinder(x, h * 0.86, z, 0.02, 0.12, '#6b4528', {sides: 4, r2: 0.017, top: '#8a5f3a'})
          .look({season: 'trawa'})
      }
    }
  })
  return s.bend(0.75, 0.8, -0.1)
})

/** Liście grążeli na tafli, co drugi zestaw z kwiatem i żabą na zwiadach */
export const lilyShape = variants(5, (v, random) => {
  const s = new Shape()
  const pad = (x: number, z: number, r: number, turn: number): void => {
    const n = 7
    const color = ['#5f8a3f', '#74994a', '#4f7a3c'][Math.floor(random() * 3)]!
    // Wycięcie w liściu to jeden brakujący kawałek koła
    for (let i = 0; i < n; i++) {
      const [a, b] = [turn + (i / (n + 0.7)) * 6.2832, turn + ((i + 1) / (n + 0.7)) * 6.2832]
      s.tri(
        [x, 0.012, z],
        [x + Math.cos(b) * r, 0.02, z + Math.sin(b) * r],
        [x + Math.cos(a) * r, 0.02, z + Math.sin(a) * r],
        i % 2 ? color : shade(color, 1.1)
      )
    }
  }
  s.as({season: 'trawa', gloss: 0.25}, () => {
    for (let i = 0; i < 4 + (v % 3); i++)
      pad(
        Math.cos(i * 2.4 + v) * 0.27 * Math.sqrt(i / 2.4),
        Math.sin(i * 2.4 + v) * 0.27 * Math.sqrt(i / 2.4),
        0.085 + random() * 0.05,
        random() * 6
      )
  })
  if (v % 2 === 0) {
    const [x, z] = [0.05, 0.12]
    for (let i = 0; i < 6; i++) {
      const [a, b] = [(i / 6) * 6.2832, ((i + 0.9) / 6) * 6.2832]
      s.tri(
        [x, 0.03, z],
        [x + Math.cos(b) * 0.062, 0.07, z + Math.sin(b) * 0.062],
        [x + Math.cos(a) * 0.062, 0.07, z + Math.sin(a) * 0.062],
        v % 4 ? '#f3c9d6' : '#f7f4ea'
      )
    }
    s.cylinder(x, 0.035, z, 0.02, 0.03, '#efc23a', {sides: 5, r2: 0.012})
  }
  if (v === 3) {
    s.look({season: 'czysty', gloss: 0.35})
    s.ico(0.02, 0.045, 0, 0.035, ['#6fa03a', '#82b346'], {squash: 0.75}).ico(0.05, 0.06, 0, 0.024, '#82b346', {squash: 0.8})
    for (const k of [-1, 1]) s.ico(0.056, 0.078, k * 0.013, 0.009, '#f2e6a0')
  }
  return s
})

/** Rzeczy na dnie: otoczaki, wodorosty, zatopiona opona i skrzynka po piwie */
export const seabedShape = variants(8, (v, random) => {
  const s = new Shape().look({season: 'czysty'})
  const stone = (x: number, z: number, r: number, i: number): void => {
    s.ico(
      x,
      r * 0.28,
      z,
      r,
      [
        ['#8f8a80', '#a39c8e', '#7b7871'],
        ['#a08f78', '#b7a488', '#8a7a66'],
        ['#76807c', '#8d9690', '#666f6c']
      ][(v + i) % 3]!,
      {jag: 0.16, squash: 0.62, seed: v * 5 + i}
    )
  }
  const weed = (x: number, z: number, h: number, i: number): void => {
    const a = i * 2.1
    const [c, d] = [Math.cos(a) * 0.028, Math.sin(a) * 0.028]
    const m: Vec = [x + c * 1.6, h * 0.55, z + d * 1.6]
    const color = ['#3f7a48', '#558c4a', '#6d9a4a'][i % 3]!
    s.look({sway: 0.55})
      .tri([x - d, 0, z + c], [x + d, 0, z - c], m, color)
      .tri([x + d, 0, z - c], [x - d, 0, z + c], m, color)
    s.look({sway: 1}).tri(
      [m[0] - d, m[1] - 0.05, m[2] + c],
      [m[0] + d, m[1] - 0.05, m[2] - c],
      [x - c * 1.4, h, z - d * 1.4],
      shade(color, 1.2)
    )
    s.tri([m[0] + d, m[1] - 0.05, m[2] - c], [m[0] - d, m[1] - 0.05, m[2] + c], [x - c * 1.4, h, z - d * 1.4], shade(color, 1.1)).look({
      sway: 0
    })
  }
  if (v < 4)
    for (let i = 0; i < 4; i++)
      stone(Math.cos(i * 2.4 + v) * 0.3 * Math.sqrt(i / 3), Math.sin(i * 2.4 + v) * 0.3 * Math.sqrt(i / 3), 0.05 + random() * 0.1, i)
  else if (v < 7) for (let i = 0; i < 7; i++) weed(Math.cos(i * 2.4) * 0.06 * i, Math.sin(i * 2.4) * 0.05 * i, 0.22 + random() * 0.22, i)
  else {
    s.cylinder(0, 0, 0, 0.17, 0.08, '#2c2c30', {sides: 9, r2: 0.16}).cylinder(0, 0.076, 0, 0.09, 0.008, '#6d6350', {sides: 8})
    stone(0.26, 0.1, 0.08, 1)
  }
  return s
})

/** Głaz wystający z nurtu; piana wokół robi się sama, bo sięga dna */
export const midstreamShape = variants(4, (v, random) => {
  const s = new Plant()
  s.bulb(0, -0.14, 0, 0.2 + random() * 0.08, ROCKS[v % 3]!, v + 400, {tall: 1.1, jag: 0.2, season: 'zwykly'})
  if (v % 2) s.bulb(0.24, -0.24, 0.1, 0.13, ROCKS[(v + 1) % 3]!, v + 410, {tall: 1, jag: 0.2, sides: 5, season: 'zwykly'})
  return new Shape().add(s)
})

/** Pomost z desek w głąb wody, wzdłuż +X od brzegu */
export const pierShape = variants(2, (v, random) => {
  const s = new Shape()
  for (let i = 0; i < 13; i++) {
    const x = -0.35 + i * 0.165
    s.box(
      x,
      -0.02 + (random() - 0.5) * 0.012,
      (random() - 0.5) * 0.03,
      0.145,
      0.03,
      0.5,
      ['#a98a63', '#977852', '#b79a72'][Math.floor(random() * 3)]!,
      {bottom: true}
    )
  }
  for (const x of [0.1, 0.9, 1.62])
    for (const z of [-0.23, 0.23]) s.cylinder(x, -1.2, z, 0.035, x > 1.5 ? 1.42 : 1.24, '#6f5640', {sides: 5, top: '#8f7354'})
  // Wędka oparta o słupek i wiaderko na karasie
  stick(s, [1.4, 0.01, 0.1], [2.1, 0.5, 0.02], 0.007, '#caa25a')
  s.cylinder(1.2, 0.01, -0.13, 0.045, 0.085, v ? '#3f78a8' : '#c4452f', {sides: 7, r2: 0.058, top: '#2f4a56'})
  return s
})

/** Łódka: burty z klepek, ławki i wiosła; sama woda w środku nie stoi */
export const boatShape = variants(3, v => {
  const s = new Shape()
  const [hull, trim] = (
    [
      ['#3f7a8c', '#f2ead8'],
      ['#b5472f', '#f2ead8'],
      ['#5d7a43', '#e0b84a']
    ] as const
  )[v]!
  const rib: [number, number][] = [
    [-0.42, 0.13],
    [-0.2, 0.18],
    [0.1, 0.18],
    [0.32, 0.12],
    [0.5, 0.012]
  ]
  for (let i = 0; i < rib.length - 1; i++) {
    const [[a, wa], [b, wb]] = [rib[i]!, rib[i + 1]!]
    const [ta, tb] = [0.1 + Math.max(0, a) * 0.12, 0.1 + Math.max(0, b) * 0.12]
    for (const k of [-1, 1]) {
      const p: Vec[] = [
        [a, -0.07, k * wa * 0.55],
        [b, -0.07, k * wb * 0.55],
        [b, tb, k * wb],
        [a, ta, k * wa]
      ]
      const inner = p.map(([x, y, z]): Vec => [x, y + 0.012, z * 0.88])
      if (k > 0)
        s.quad(p[0]!, p[1]!, p[2]!, p[3]!, hull)
          .quad(inner[3]!, inner[2]!, inner[1]!, inner[0]!, '#a98a5e')
          .quad(p[3]!, p[2]!, inner[2]!, inner[3]!, trim)
      else
        s.quad(p[3]!, p[2]!, p[1]!, p[0]!, hull)
          .quad(inner[0]!, inner[1]!, inner[2]!, inner[3]!, '#a98a5e')
          .quad(inner[3]!, inner[2]!, p[2]!, p[3]!, trim)
    }
    s.quad([a, -0.05, wa * 0.5], [b, -0.05, wb * 0.5], [b, -0.05, -wb * 0.5], [a, -0.05, -wa * 0.5], '#8f7450')
  }
  s.box(-0.42, -0.06, 0, 0.02, 0.16, 0.25, hull)
  for (const x of [-0.24, 0.08]) s.box(x, 0.04, 0, 0.09, 0.02, 0.3, trim, {bottom: true})
  for (const k of [-1, 1]) {
    stick(s, [-0.1, 0.11, k * 0.12], [0.18, 0.12, k * 0.44], 0.01, '#caa870')
    beam(s, [0.18, 0.12, k * 0.44], [0.26, 0.12, k * 0.53], 0.055, 0.012, '#caa870')
  }
  return s
})
// --- Złoża ---

/** Kłoda z jasnym przekrojem */
const log = (s: Shape, x: number, y: number, z: number, r: number, length: number, along: 'x' | 'z', bark: string): Shape =>
  s.barrel(x, y, z, r, length, bark, {along, sides: 6, cap: '#edc88c'})

function heap(random: Random, colors: readonly string[], n: number, reach: number, size: number): Shape {
  const s = new Shape()
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    const r = Math.sqrt(i / n) * reach
    const k = size * (1.25 - (r / reach) * 0.6) * (0.8 + random() * 0.4)
    s.add(boulder(k, k * 1.25, i + 3, pick(colors, random)), Math.cos(a) * r, 0.03, Math.sin(a) * r, random() * 6)
  }
  return s
}

const deposits: Record<Resource, (random: Random) => Shape> = {
  drewno: () => {
    const s = new Shape()
    const bark = ['#8a5a34', '#7a4d2c', '#966740']
    for (let i = 0; i < 4; i++) log(s, -0.42 + i * 0.27, 0.13, 0.3, 0.13, 1.05, 'z', bark[i % 3]!)
    for (let i = 0; i < 3; i++) log(s, -0.285 + i * 0.27, 0.35, 0.32, 0.13, 1, 'z', bark[(i + 1) % 3]!)
    for (let i = 0; i < 2; i++) log(s, -0.15 + i * 0.27, 0.57, 0.3, 0.13, 0.94, 'z', bark[(i + 2) % 3]!)
    for (const [x, z] of [
      [-0.7, -0.55],
      [-0.15, -0.72],
      [0.72, -0.62],
      [0.78, 0.1]
    ] as const)
      s.cylinder(x, 0, z, 0.12, 0.13, '#8a5a34', {sides: 7, top: '#edc88c'})
    // Siekiera czeka w pieńku
    beam(s, [-0.16, 0.12, -0.72], [0.1, 0.42, -0.62], 0.035, 0.035, C.woodLight)
    s.box(-0.13, 0.12, -0.7, 0.05, 0.11, 0.14, '#c9d0d8')
    s.add(treeShape('swierk', 3), 0.36, 0, -0.62, 0, 0.8)
    return s
  },
  wegiel: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.95, '#6b6570', 10)
    s.add(heap(random, ['#45434f', '#5a5866', '#383642'], 13, 0.68, 0.27))
    // Kilof mówi, że to kopalina, a nie dziura w ziemi
    beam(s, [0.52, 0.2, 0.5], [0.34, 0.72, 0.3], 0.04, 0.04, C.woodLight)
    beam(s, [0.34, 0.72, 0.3], [0.58, 0.63, 0.13], 0.055, 0.055, '#aab2be', {tip: 0})
    beam(s, [0.34, 0.72, 0.3], [0.1, 0.63, 0.47], 0.055, 0.055, '#aab2be', {tip: 0})
    return s
  },
  ruda: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.95, '#a8603c', 10)
    s.add(heap(random, ['#b34a2c', '#c9643a', '#8f3d2a'], 11, 0.66, 0.29))
    for (let i = 0; i < 7; i++) {
      const a = i * 0.95
      const r = i % 2 ? 0.3 : 0.55
      s.lathe(
        Math.cos(a) * r,
        i % 2 ? 0.34 : 0.2,
        Math.sin(a) * r,
        [
          [0.07, 0],
          [0, 0.15]
        ],
        i % 3 ? '#ffb27a' : '#dfe4ee',
        4,
        i
      )
    }
    return s
  },
  zboze: random => {
    const s = new Shape()
    flat(s, 0, 0.012, 0, 1.9, 1.9, '#d9ae52')
    for (let i = 0; i < 6; i++) flat(s, 0, 0.018, -0.8 + i * 0.32, 1.9, 0.09, '#c4943c')
    for (const [i, [x, z]] of (
      [
        [-0.5, -0.45],
        [0.08, -0.55],
        [0.6, -0.4],
        [-0.55, 0.35],
        [0.05, 0.25],
        [0.62, 0.42]
      ] as const
    ).entries()) {
      // Snopek: przewężony powrósłem, z rozchyloną czupryną kłosów
      const sheaf = new Shape().lathe(
        0,
        0,
        0,
        [
          [0.2, 0],
          [0.095, 0.27],
          [0.095, 0.32],
          [0.22, 0.58],
          [0, 0.4]
        ],
        ['#dba63a', C.red, '#e8b843', '#c08a2c'],
        6,
        i
      )
      s.add(carved(sheaf, 0.03, i), x, 0, z, random() * 6, 0.95 + random() * 0.2)
    }
    return s
  },
  bursztyn: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.96, '#e6cd8c', 11)
    // Pas wodorostów po sztormie, bo w nim leży bursztyn
    for (let i = 0; i < 6; i++) {
      s.add(
        carved(new Shape().cylinder(0, 0, 0, 0.15, 0.06, '#5a6b3c', {sides: 5, r2: 0.09, top: '#6f8048'}), 0.02, i),
        -0.75 + i * 0.3,
        0,
        0.34 + Math.sin(i * 1.4) * 0.14
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const r = 0.12 + Math.sqrt(i / 9) * 0.62
      const k = i === 0 ? 0.34 : 0.11 + random() * 0.07
      const gem = new Shape().lathe(
        0,
        0,
        0,
        [
          [k * 0.7, 0],
          [k, k * 0.55],
          [k * 0.5, k * 1.15],
          [0, k * 1.2]
        ],
        ['#c96a12', '#f0941f', '#ffc04a'],
        5,
        i
      )
      const x = i ? Math.cos(a) * r : 0
      const z = i ? Math.sin(a) * r : -0.16
      s.add(turned(carved(gem, k * 0.12, i), 0, i, 0), x, 0.02, z)
    }
    // Komar w największym kawałku
    stick(s, [-0.12, 0.41, -0.1], [0.14, 0.43, -0.09], 0.028, '#4a2a12')
    for (const k of [-1, 1]) s.tri([0, 0.45, -0.1], [k > 0 ? 0.12 : -0.02, 0.46, -0.3], [k > 0 ? 0.02 : -0.12, 0.46, -0.3], '#fff1c9')
    return s
  },
  // Leży na wodzie: tłusta plama, bąble i boja geologów, bo samej ropy pod dnem nikt by nie zauważył
  ropa: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.99, '#3d3a52', 11)
    disc(s, -0.16, 0.02, 0.1, 0.72, '#2b2738', 10)
    disc(s, -0.3, 0.027, 0.24, 0.3, '#57406b', 8)
    disc(s, 0.16, 0.027, -0.08, 0.2, '#3f6470', 8)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const r = 0.15 + Math.sqrt(i / 9) * 0.62
      const k = 0.06 + random() * 0.07
      s.ico(Math.cos(a) * r - 0.1, 0.03, Math.sin(a) * r, k, ['#4a4460', '#332e42', '#6b5f86'], {squash: 0.7, flat: 0.45, seed: i})
    }
    s.lathe(
      0.52,
      0,
      -0.46,
      [
        [0.14, 0],
        [0.19, 0.08],
        [0.15, 0.19],
        [0.05, 0.24]
      ],
      ['#c93a2c', '#f2c21a', '#ffd84d'],
      9
    )
    stick(s, [0.52, 0.2, -0.46], [0.52, 0.62, -0.46], 0.022, '#3a4152')
    s.tri([0.53, 0.62, -0.46], [0.53, 0.44, -0.46], [0.8, 0.53, -0.46], '#1f1c28')
    s.tri([0.53, 0.44, -0.46], [0.53, 0.62, -0.46], [0.8, 0.53, -0.46], '#1f1c28')
    return s
  }
}

const piles = new Map<Resource, Shape>()
export function depositShape(resource: Resource): Shape {
  let s = piles.get(resource)
  if (!s) {
    // Stałe losy: złoże ma jeden wygląd, żeby gracz poznawał je od razu
    let k = 0
    piles.set(resource, (s = deposits[resource](() => ((k = (k * 0.618 + 0.377) % 1), k))))
  }
  return s
}
