import type {HatId} from '../../../shared/characters.ts'
import type {Svg} from '../types.ts'

const INK = '#211B2E'

type Point = readonly [number, number]

const half = (n: number): number => Math.round(n * 2) / 2

/** Sama linia, domyślnie drobny szczegół */
const line = (d: string, color = INK, width = 3): Svg => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`

const flat = (d: string, fill: string): Svg => `<path d="${d}" fill="${fill}"/>`

/** Kształt z wnętrzem: kolor, potem cienie i wzory, na końcu kontur, który przykrywa ich brzegi */
const shape = (d: string, fill: string, inside = '', width = 6): Svg => flat(d, fill) + inside + line(d, INK, width)

/** Gruba kreska z konturem: sznurki, uchwyty, makaron */
const cord = (d: string, color: string, width: number, border = 5): Svg => line(d, INK, width + border * 2) + line(d, color, width)

const mirror = (svg: Svg): Svg => `<g transform="scale(-1 1)">${svg}</g>`

const at = (x: number, y: number, rotate: number, svg: Svg): Svg => `<g transform="translate(${x} ${y}) rotate(${rotate})">${svg}</g>`

/** Cień, który czapka rzuca na czoło */
const SHADOW = `<path d="M-72-8Q0-24 72-8Q46 24 0 25T-72-8z" fill="${INK}" opacity=".28"/>`

const hat = (...parts: Svg[]): Svg => `<g stroke-linejoin="round" stroke-linecap="round">${parts.join('')}</g>`

/** Punkty co `step` na gładkiej zamkniętej krzywej (kolejność zgodna z ruchem wskazówek zegara) */
function trace(points: readonly Point[], step: number): Point[] {
  const samples: Point[] = []
  const n = points.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n]!, points[i]!, points[(i + 1) % n]!, points[(i + 2) % n]!]
    const count = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step))
    for (let j = 0; j < count; j++) {
      const t = j / count
      const curve = (k: 0 | 1): number =>
        b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
      samples.push([curve(0), curve(1)])
    }
  }
  return samples
}

/** Brzeg z kępek: locks = zagięte kosmyki futra, fluff = okrągłe kłębki, hairs = same luźne włoski na zewnątrz */
function fuzz(kind: 'locks' | 'fluff' | 'hairs', points: readonly Point[], step: number, length: number): string {
  const samples = trace(points, step)
  const [x0, y0] = samples[0]!
  let path = kind === 'hairs' ? '' : `M${half(x0)} ${half(y0)}`
  samples.forEach(([x, y], i) => {
    const [u, v] = samples[(i + 1) % samples.length]!
    const size = Math.hypot(u - x, v - y) || 1
    const [tx, ty] = [(u - x) / size, (v - y) / size]
    const long = length * (kind === 'locks' ? [1, 0.35, 0.8, 0.25, 0.9, 0.45] : [1, 0.6, 0.85, 0.55, 0.95, 0.7])[i % 6]!
    const [mx, my] = [(x + u) / 2 + ty * long, (y + v) / 2 - tx * long]
    const end = `${half(u)} ${half(v)}`
    if (kind === 'hairs')
      path += `M${half(x)} ${half(y)}Q${half(x + ty * long * 0.6)} ${half(y - tx * long * 0.6)} ${half(x + ty * long + tx * long * 0.6)} ${half(y - tx * long + ty * long * 0.6)}`
    else if (kind === 'fluff') path += `Q${half(mx + ty * length * 0.5)} ${half(my - tx * length * 0.5)} ${end}`
    else
      path += `Q${half(x + ty * long * 0.9)} ${half(y - tx * long * 0.9)} ${half(mx + tx * long * 0.8)} ${half(my + ty * long * 0.8)}Q${half(u + ty * long * 0.2)} ${half(v - tx * long * 0.2)} ${end}`
  })
  return kind === 'hairs' ? path : `${path}z`
}

/** Kwiat chabra: siedem lejkowatych płatków z ząbkami */
function cornflower(x: number, y: number, size: number, turn: number): Svg {
  const spot = (radius: number, angle: number): string => {
    const a = ((angle + turn) * Math.PI) / 180
    return `${half(x + Math.cos(a) * radius * size)} ${half(y + Math.sin(a) * radius * size)}`
  }
  const petals = Array.from({length: 7}, (_, k) => (k * 360) / 7)
  const outline = petals.flatMap(a => [
    spot(15, a - 25.7),
    spot(32, a - 17),
    spot(28, a - 8),
    spot(36, a),
    spot(28, a + 8),
    spot(32, a + 17)
  ])
  const dot = half(3 * size)
  return (
    shape(`M${outline.join('L')}z`, '#5B8CF0', line(petals.map(a => `M${spot(12, a)}L${spot(23, a)}`).join(''), '#2E50AE', 5), 4) +
    `<circle cx="${x}" cy="${y}" r="${half(11 * size)}" fill="#8257B0" stroke="${INK}" stroke-width="3.5"/>` +
    line(`M${x - dot} ${y - dot}h.5M${x + dot} ${y - dot}h.5M${x} ${y + dot}h.5`, '#F58FA8', 4)
  )
}

/** Pióro stojące na (0,0), wysokie na 104 */
const plume = (fill: string, shade: string, shine: string): Svg =>
  shape(
    'M0 2C-24-12-36-42-29-68L-21-63L-23-84Q-14-99 5-104Q26-94 30-70L21-65L31-52C33-30 19-10 0 2z',
    fill,
    flat('M5-104Q26-94 30-70L21-65L31-52C33-30 19-10 0 2C16-30 17-66 5-104z', shade) +
      line('M-19-42Q-19-60-11-78', shine, 6) +
      line('M0-4Q8-40 3-76'),
    5
  )

const CONDUCTOR_CROWN = 'M-98-52C-114-90-60-118 0-118S114-90 98-52L80-22H-80z'
const BERET_SHAPE: Point[] = [
  [-98, -42],
  [-90, -76],
  [-44, -101],
  [14, -108],
  [74, -99],
  [114, -70],
  [123, -34],
  [104, -14],
  [62, -16],
  [0, -19],
  [-66, -24]
]
const BERET = fuzz('fluff', BERET_SHAPE, 15, 4)
const BERET_HAIRS = fuzz('hairs', BERET_SHAPE, 8, 19)
const HELMET = 'M-84-12C-92-84-50-124 0-124S92-84 84-12z'
const FUR_FRONT = fuzz(
  'locks',
  [
    [-93, -34],
    [-94, -66],
    [-78, -82],
    [-38, -84],
    [0, -85],
    [38, -84],
    [78, -82],
    [94, -66],
    [93, -34],
    [80, -5],
    [40, 5],
    [0, 8],
    [-40, 5],
    [-80, -5]
  ],
  17,
  14
)
const FUR_DOWN = fuzz(
  'locks',
  [
    [-144, -26],
    [-112, -50],
    [-80, -30],
    [-93, 20],
    [-98, 62],
    [-117, 88],
    [-137, 72],
    [-147, 24]
  ],
  16,
  14
)
const FUR_UP = fuzz(
  'locks',
  [
    [76, -62],
    [112, -96],
    [148, -112],
    [170, -92],
    [162, -60],
    [126, -36],
    [84, -22]
  ],
  16,
  14
)
const SHAKO = 'M-77-8L-72-88Q0-108 72-88L77-8Q0 14-77-8z'
const TOPPER = 'M-66-30L-78-150Q0-176 78-150L66-30Q0-8-66-30z'
const TIN = 'M-77-6L-84-108L-58-81L-42-124L-20-83L0-134L20-83L42-124L58-81L84-108L77-6Q0 18-77-6z'
const POT = 'M-86-12L-77-102Q0-126 77-102L86-12Q0 12-86-12z'
const CONE = 'M-64-24C-48-78-28-130-2-172Q10-188 27-179Q37-173 35-158C32-112 48-68 64-24Q0-2-64-24z'
const TOQUE =
  'M-76-44C-118-50-130-102-94-120C-100-158-50-182-20-162C4-190 62-184 70-150C108-154 132-110 104-80C100-58 88-48 76-44Q0-22-76-44z'
const FLAT_CAP = 'M-102-32C-122-72-72-108-4-110S118-86 112-44C108-28 94-18 78-14H-78C-90-16-98-22-102-32z'
const BEANIE = 'M-85-10C-90-76-48-106 0-106S90-76 85-10Q0 14-85-10z'
const BACKWARDS = 'M-86-8C-94-82-50-116 0-116S94-82 86-8Q68 4 50 8C52-46-52-46-50 8Q-68 4-86-8z'
const SANTA = 'M-80-26C-80-92-48-148 12-154C84-160 130-112 146-54L118-46C106-72 90-84 74-82C82-64 84-46 80-26Q0-8-80-26z'
const SANTA_FUR = fuzz(
  'fluff',
  [
    [-94, -18],
    [-82, -40],
    [-40, -32],
    [0, -29],
    [40, -32],
    [82, -40],
    [94, -18],
    [80, 2],
    [40, 10],
    [0, 13],
    [-40, 10],
    [-80, 2]
  ],
  21,
  7
)
const POMPOM = fuzz(
  'fluff',
  [
    [110, -30],
    [116, -50],
    [134, -58],
    [152, -50],
    [158, -30],
    [152, -11],
    [134, -3],
    [116, -11]
  ],
  18,
  6
)
const DUMPLING = 'M-112-8C-112-78-64-122 0-122S112-78 112-8C84 8 48 4 0 8S-84 8-112-8z'

/** Falbanka pieroga: kopczyki sklejonego ciasta dookoła łuku */
const FRILL_COUNT = 13
const frillSpot = (i: number, rx: number, ry: number): string => {
  const a = Math.PI * (1 + i / FRILL_COUNT)
  return `${half(Math.cos(a) * rx)} ${half(-6 + Math.sin(a) * ry)}`
}
const FRILL = `M-112 2L-124-6${Array.from({length: FRILL_COUNT}, (_, i) => `C${frillSpot(i + 0.1, 146, 156)} ${frillSpot(i + 0.8, 146, 156)} ${frillSpot(i + 1, 124, 134)}`).join('')}L112 2z`
const FRILL_FOLDS = Array.from({length: FRILL_COUNT - 1}, (_, i) => `M${frillSpot(i + 1, 124, 134)}L${frillSpot(i + 1.35, 112, 119)}`).join(
  ''
)

const WHEAT = `${line('M0 0Q-4-30 0-56', INK, 8)}${line('M0 0Q-4-30 0-56', '#E09A12', 3)}${[-22, -36, -50]
  .map(y => shape(`M-1 ${y}q-15-2-14-17q13 2 14 17zM-1 ${y}q15-2 14-17q-13 2-14 17z`, '#FFC72E', '', 3.5))
  .join('')}${shape('M0-52q-9-12 0-24q9 12 0 24z', '#FFC72E', '', 3.5)}`

const LEAF = shape('M0 0C-14-14-14-36 0-52C14-36 14-14 0 0z', '#8CBF5A', flat('M0 0C14-14 14-36 0-52z', '#5E9440'), 4.5)

const HAMMER = `${cord('M0 27V-18', '#E09A12', 6, 4)}${shape('M-17-32H13L20-25L13-18H-17z', '#FFC72E', flat('M-17-24H19L13-18H-17z', '#E09A12'), 4)}`

/**
 * Układ: (0,0) = środek dolnej krawędzi czapki na czole, y rośnie w dół.
 * Głowa ma w tym miejscu około 170 jednostek szerokości, uszy wystają po bokach przy x = ±90.
 */
export const HATS_ART: Partial<Record<HatId, Svg>> = {
  konduktor: hat(
    SHADOW,
    shape(
      CONDUCTOR_CROWN,
      '#E5383B',
      flat('M50.5-111C86-100.5 109-78.5 98-52L80-22H50C72-50 74-86 50.5-111z', '#A81F33') +
        line('M-82-78Q-68-98-36-105', '#FF8C86', 7) +
        line('M-98-52Q0-86 98-52')
    ),
    shape('M-81-46Q0-68 81-46V-10Q0-30-81-10z', '#3A3548', flat('M44-60Q64-54 81-46V-10Q64-16 48-19z', '#2A2536')),
    shape(
      'M-80-14Q0-36 80-14Q66 15 0 17T-80-14z',
      '#3A3548',
      flat('M80-14Q66 15 0 17Q48 4 56-20z', '#2A2536') + line('M-54-3Q-30-11-2-12', '#8C8798', 5)
    ),
    cord('M-76-20Q0-41 76-20', '#FFC72E', 5, 3.5),
    `<g fill="#FFC72E" stroke="${INK}" stroke-width="4"><circle cx="-77" cy="-20" r="7"/><circle cx="77" cy="-20" r="7"/>`,
    '<path d="M-8-66C-20-86-44-94-62-88Q-60-79-50-77Q-51-69-39-68Q-36-60-8-60z"/><path d="M8-66C20-86 44-94 62-88Q60-79 50-77Q51-69 39-68Q36-60 8-60z"/><circle cx="0" cy="-70" r="17"/></g>',
    line('M0-83v26M-13-70h26', INK, 3),
    `<circle cx="0" cy="-70" r="5" fill="${INK}"/>`
  ),

  beret: hat(
    SHADOW,
    line('M-10-166q-9 14 0 30M28-166q9 14 0 30M-27-176q-17 24 0 50M45-176q17 24 0 50', INK, 5),
    cord('M2-98Q-2-126 9-150', '#C2417C', 10, 5),
    line('M4-118Q4-136 8-149', '#EF8DB8', 3.5),
    shape('M-79-34L-82-5Q0 20 82-5L79-34z', '#8F2A5C', line('M-60-24V1M-40-20V6M-20-18V8M0-18V8M20-18V8M40-20V6M60-24V1')),
    line(BERET_HAIRS, '#E26BA0', 3.5),
    shape(
      BERET,
      '#C2417C',
      flat('M98-86Q130-56 120-28Q108-10 78-15Q30-17 0-19Q-40-19-66-24Q26-30 62-46T98-86z', '#8F2A5C') +
        line('M-84-60q4-12 14-18M-62-68q6-12 18-16M-36-80q10-8 20-8M-74-42q4-8 10-12M-44-58q8-8 16-8', '#EF8DB8', 4.5) +
        line('M0-74q12-4 20 0M32-82q12-2 18 4M44-60q10 0 14 6M-10-50q12-2 18 2M-34-36q10 0 16 4M66-86q10 0 16 6', '#8F2A5C', 4.5) +
        line('M62-32q10-2 16-8M90-54q8-4 10-12M94-28q8-2 12-8M18-27q10 2 18-2', '#C2417C', 4.5),
      5
    )
  ),

  kask: hat(
    SHADOW,
    shape(
      HELMET,
      '#FFC72E',
      flat('M46-112C88-88 90-54 84-12H52C70-50 66-88 46-112z', '#E09A12') +
        line('M-68-48Q-66-74-50-92', '#FFEFA8', 8) +
        line('M-32-114Q-46-74-44-34M32-114Q46-74 44-34', INK, 3)
    ),
    shape(
      'M-15-126Q0-136 15-126L20-26H-20z',
      '#FFC72E',
      flat('M4-131Q12-130 15-126L20-26H8z', '#E09A12') + line('M-8-112L-10-62', '#FFEFA8', 5)
    ),
    shape(
      'M-98-22Q0-54 98-22Q114-8 97 1Q0 24-97 1Q-114-8-98-22z',
      '#FFC72E',
      flat('M-97 1Q0 24 97 1Q112-6 100-20Q88-4 0 2Q-64 2-97 1z', '#E09A12') + line('M-82-17Q-48-28-14-31', '#FFEFA8', 6)
    ),
    at(
      54,
      -70,
      24,
      line('M-30-26l-8-8l2-10M26 22l9 4', INK, 3) +
        ['M-7-24h14q6 0 6 6v36q0 6-6 6h-14q-6 0-6-6v-36q0-6 6-6z', 'M-24-7v14q0 6 6 6h36q6 0 6-6v-14q0-6-6-6h-36q-6 0-6 6z']
          .map(d => shape(d, '#FFD9B8', '', 4))
          .join('') +
        line('M-4-4h.5M4-4h.5M-4 4h.5M4 4h.5', '#C77A4A', 4)
    )
  ),

  uszanka: hat(
    SHADOW,
    cord('M-117 84Q-127 106-113 124', '#C98A4B', 4, 4),
    shape(FUR_DOWN, '#D8A86C', flat('M-90 30Q-94 68-115 90Q-134 84-142 60Q-116 78-90 30z', '#A9743F')),
    shape(
      'M-134-24Q-114-44-92-24L-100 42C-101 70-135 70-136 42z',
      '#6F8A3E',
      flat('M-108-38L-92-24L-100 42C-101 60-116 66-125 61Q-105 40-108-38z', '#4E6529') +
        line('M-126 40V-16Q-114-28-101-18L-109 42Q-112 56-120 54T-126 40', '#A9C46C', 3).replace('/>', ' stroke-dasharray="6 7"/>'),
      5
    ),
    cord('M162-90Q192-80 184-48', '#C98A4B', 4, 4),
    shape(
      FUR_UP,
      '#D8A86C',
      flat('M84-24Q130-38 162-62Q172-76 170-92Q140-58 80-44z', '#A9743F') +
        line('M110-76q8-8 18-10M134-92q8-5 14-5M100-58q6-6 12-8', '#F6DDB0', 5)
    ),
    shape(
      'M-82-60C-84-122-46-146 0-146S84-122 82-60z',
      '#6F8A3E',
      flat('M42-137C76-124 86-96 82-60H52C64-90 62-116 42-137z', '#4E6529') +
        line('M0-146V-84M0-146C-34-128-46-108-48-84M0-146C34-128 46-108 48-84') +
        line('M-68-100Q-62-118-48-127', '#A9C46C', 7)
    ),
    shape(
      FUR_FRONT,
      '#D8A86C',
      flat('M94-60Q98-30 80-5Q40 4 0 8Q-40 4-78-5Q0-6 48-22T94-60z', '#A9743F') +
        line('M-80-42q2-14 12-20M-58-58q8-12 20-12M-54-30q6-10 16-12', '#F6DDB0', 6) +
        line('M34-66q12 0 18 8M62-62q10 2 14 10M36-42q12-2 18 6', '#A9743F', 6) +
        line('M-34-8q10 0 16-4M30-13q10-2 14-8M64-28q8-6 10-14', '#D8A86C', 5)
    ),
    `<circle cx="0" cy="-42" r="17" fill="#FFC72E" stroke="${INK}" stroke-width="5"/>`,
    line('M-12-42H12M0-54V-30', INK, 3),
    `<circle cx="0" cy="-42" r="5" fill="#E5383B" stroke="${INK}" stroke-width="3"/>`
  ),

  czako: hat(
    SHADOW,
    ...[-74, 74].map(r => at(0, -90, r, plume('#4B4560', '#2A2536', '#8C8798'))),
    ...[-38, 38].map(r => at(0, -90, r, plume('#FFF8EA', '#D3CBDD', '#FFF'))),
    at(0, -88, 0, plume('#E5383B', '#A81F33', '#FF8C86')),
    shape(SHAKO, '#3A3548', flat('M48-94L72-88L77-8Q64-2 50 1Q57-50 48-94z', '#2A2536') + line('M-59-66L-62-34', '#8C8798', 6)),
    shape(
      'M-75-94Q0-116 75-94V-79Q0-101-75-79z',
      '#FFC72E',
      flat('M42-105Q58-101 75-94V-79Q58-85 42-89z', '#E09A12') + line('M-58-87l8-11M-34-92l8-12M34-104l8 12M58-99l8 12')
    ),
    `<circle cx="0" cy="-99" r="10" fill="#E5383B" stroke="${INK}" stroke-width="5"/>`,
    at(0, -46, 46, HAMMER),
    mirror(at(0, -46, 46, HAMMER)),
    shape(
      'M-74-12Q0-34 74-12Q60 16 0 18T-74-12z',
      '#3A3548',
      flat('M74-12Q60 16 0 18Q44 4 52-18z', '#2A2536') + line('M-50-2Q-26-10 0-10', '#8C8798', 5)
    ),
    cord('M-74-16Q0-38 74-16', '#FFC72E', 4, 3.5)
  ),

  goralski: hat(
    SHADOW,
    shape(
      'M54-40C56-92 78-142 122-184C134-134 118-82 72-40z',
      '#FFF8EA',
      flat('M122-184C134-134 118-82 72-40L62-40C92-84 112-130 122-184z', '#D9C9AE') +
        flat('M122-184Q100-164 86-140L98-138L88-122L108-126L120-120Q130-150 122-184z', '#7A4B2E') +
        line('M62-44Q84-104 114-164')
    ),
    shape(
      'M-124-24C-124-46-62-46 0-46S124-46 124-24C124 0 62 12 0 12S-124 0-124-24z',
      '#3A3548',
      flat('M124-24C124 0 62 12 0 12Q-40 12-70 6Q40 4 78-14T122-32z', '#2A2536') + line('M-112-20C-100-6-60 1-24 2', '#8C8798', 5)
    ),
    shape(
      'M-66-30C-76-92-46-116 0-116S76-92 66-30Q0-8-66-30z',
      '#3A3548',
      flat('M34-110C68-98 72-70 66-30Q56-25 44-22Q58-72 34-110z', '#2A2536') + line('M-52-76Q-46-96-26-104', '#8C8798', 6)
    ),
    shape('M-69-54Q0-30 69-54L67-28Q0-4-67-28z', '#E5383B', flat('M42-44Q58-48 69-54L67-28Q56-23 44-20z', '#A81F33')),
    ...(
      [
        [-54, -37, 14],
        [-28, -29, 7],
        [0, -26, 0],
        [28, -29, -7]
      ] as const
    ).map(([x, y, r]) =>
      at(x, y, r, `<ellipse rx="9.5" ry="11" fill="#FFF8EA" stroke="${INK}" stroke-width="3.5"/>${line('M1-6Q-3 0 1 6', INK, 3)}`)
    ),
    shape(
      fuzz(
        'locks',
        [
          [50, -48],
          [62, -58],
          [74, -46],
          [72, -28],
          [58, -22],
          [48, -32]
        ],
        11,
        7
      ),
      '#FFF8EA',
      '',
      4
    )
  ),

  wianek: hat(
    SHADOW,
    ...(
      [
        [-108, 4, -70],
        [-78, -22, -30],
        [-20, -40, -14],
        [30, -40, 26],
        [80, -22, 40],
        [108, 4, 72]
      ] as const
    ).map(([x, y, r]) => at(x, y, r, LEAF)),
    ...(
      [
        [-52, -30, -30],
        [-36, -34, -4]
      ] as const
    ).map(([x, y, r]) => at(x, y, r, WHEAT)),
    cord('M-92 8Q-56-26 0-26T92 8', '#5E9440', 11, 4.5),
    cornflower(-94, 8, 0.86, 10),
    cornflower(94, 8, 0.86, 30),
    cornflower(-52, -14, 1.02, 0),
    cornflower(52, -14, 1.02, 22),
    cornflower(0, -24, 1.18, 14),
    line('M20-62Q30-84 48-72T76-88', INK, 3).replace('/>', ' stroke-dasharray="1 9"/>'),
    at(
      96,
      -100,
      -14,
      `<g fill="#E3F2FA" stroke="${INK}" stroke-width="4"><ellipse cx="6" cy="-24" rx="9" ry="15" transform="rotate(24 6 -24)"/><ellipse cx="-9" cy="-23" rx="9" ry="14" transform="rotate(-18 -9 -23)"/></g>` +
        shape(
          'M-24-2C-22-18-8-20 4-18C20-16 26-6 24 3C22 14 8 17-4 16C-16 14-24 8-24-2z',
          '#FFC72E',
          flat('M-12-16L-3-18Q-7 0-1 16L-11 14Q-17 0-12-16zM8-17L16-14Q13 0 16 12L7 15Q4 0 8-17z', INK),
          4
        ) +
        line('M20-10q8-6 6-12', INK, 3) +
        line('M20-1h.5', INK, 5)
    )
  ),

  cylinder: hat(
    SHADOW,
    `<g transform="rotate(-5)">`,
    shape(
      TOPPER,
      '#7A52A8',
      flat('M34-164Q58-159 78-150L66-30Q54-25 40-22Q50-90 34-164z', '#54357D') +
        line('M-58-126L-51-76', '#B797DB', 8) +
        flat('M-78-150Q0-176 78-150Q0-126-78-150z', '#54357D') +
        line('M-78-150Q0-126 78-150')
    ),
    at(
      32,
      -84,
      15,
      shape(
        'M-19-38H19V-16Q12-12 19-8V34H-19V-8Q-12-12-19-16z',
        '#FFF3D6',
        flat('M-19-38H19V-26H-19z', '#E5383B') + line('M-9 2H9M-9 11H5', '#C98A4B', 4) + `<circle cx="8" cy="-17" r="4" fill="${INK}"/>`,
        4.5
      )
    ),
    shape(
      'M-71-66Q0-42 71-66L66-28Q0-6-66-28z',
      '#FFC72E',
      flat('M42-56Q58-60 71-66L66-28Q54-23 42-20z', '#E09A12') + line('M-56-51Q-42-46-24-44', '#FFEFA8', 5)
    ),
    shape(
      'M-118-46C-124-16-72 14 0 14S124-16 118-46C104-32 88-26 66-28Q0-6-66-28C-88-26-104-32-118-46z',
      '#7A52A8',
      flat('M118-46C124-16 72 14 0 14Q-34 14-60 8Q40 6 76-10T118-46z', '#54357D') + line('M-106-24Q-88-8-54-1', '#B797DB', 6)
    ),
    '</g>'
  ),

  korona: hat(
    SHADOW,
    shape('M-76-84L-66-118L-46-88L-24-122L0-88L24-122L46-88L66-118L76-84V-50H-76z', '#727F93', '', 5),
    shape(
      TIN,
      '#A9B4C4',
      flat('M54-86L58-81L84-108L77-6Q64 0 50 3Q58-40 54-86z', '#727F93') +
        line('M-81-74Q0-48 81-74M-81-64Q0-39 81-64', '#727F93', 4) +
        line('M-75-88L-74-80M-42-108L-47-88M-1-118L-6-92', '#E3E9F0', 6)
    ),
    shape(
      'M-80-56Q0-32 80-56L77-16Q0 8-77-16z',
      '#FFF3D6',
      flat('M48-44Q64-49 80-56L77-16Q64-10 50-8z', '#E0CDA4') + line('M-79-51Q0-27 79-51M-77-19Q0 5 77-19', '#2FA36B', 6),
      5
    ),
    shape('M-52-38Q-26-36 0-34T52-38Q40-8 0-8T-52-38z', '#5E9440', '', 4),
    ...(
      [
        [-24, -25, 8],
        [0, -23, 9.5],
        [24, -25, 8]
      ] as const
    ).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#B5DD7E" stroke="${INK}" stroke-width="3"/>`),
    shape(
      'M-80-12Q0 12 80-12L79 1Q0 26-79 1z',
      '#A9B4C4',
      flat('M44-3Q64-7 80-12L79 1Q64 7 46 10z', '#727F93') + line('M-64-2Q-40 5-10 6', '#E3E9F0', 4)
    ),
    ...(
      [
        [-84, -109],
        [-42, -125],
        [0, -135],
        [42, -125],
        [84, -109]
      ] as const
    ).map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="12" fill="#8CBF5A" stroke="${INK}" stroke-width="5"/>${line(`M${x - 4}${y - 4}l1-1`, '#D6F0A8', 5)}`
    )
  ),

  garnek: hat(
    SHADOW,
    cord('M80 0Q92 12 84 24T90 48', '#FFE08A', 6, 4),
    cord('M-82-86C-122-92-122-42-86-46', '#1D4E89', 10, 5),
    cord('M82-86C122-92 122-42 86-46', '#143761', 10, 5),
    shape(
      POT,
      '#FFF8EA',
      flat('M50-110Q64-107 77-102L86-12Q72-6 56-4Q64-60 50-110z', '#D3CBDD') +
        flat('M-77-102Q0-126 77-102Q0-80-77-102z', '#727F93') +
        line('M-77-102Q0-80 77-102') +
        line('M-66-80L-71-40', '#FFF', 8)
    ),
    flat('M-62-24q10-6 16 2q-2 10-12 8q-8-2-4-10zM52-84q8-4 12 4q-4 8-12 4z', '#3A3548'),
    `<g stroke="${INK}" stroke-width="4"><path d="M-14-32C-34-26-46-34-50-46C-36-54-22-48-14-32z" fill="#8CBF5A"/><path d="M14-32C34-26 46-34 50-46C36-54 22-48 14-32z" fill="#5E9440"/>`,
    ...[0, 72, 144, 216, 288].map(
      r => `<ellipse cx="0" cy="-15" rx="12" ry="14" fill="#E5383B" transform="translate(0 -48) rotate(${r})"/>`
    ),
    '<circle cx="0" cy="-48" r="10" fill="#FFC72E"/></g>',
    shape(
      'M-90-16Q0 10 90-16Q96-6 89 1Q0 28-89 1Q-96-6-90-16z',
      '#1D4E89',
      flat('M40-4Q68-8 90-16Q96-6 89 1Q66 9 40 13z', '#143761') + line('M-74-4Q-50 3-20 5', '#7CC6E8', 5)
    )
  ),

  pacholek: hat(
    SHADOW,
    shape('M-112-20L-82-44H82L112-20Q0 6-112-20z', '#3A3548', line('M-94-22L-76-36H-58', '#8C8798', 5)),
    shape('M-112-20Q0 6 112-20V-4Q0 24-112-4z', '#2A2536'),
    shape(
      CONE,
      '#F47A1F',
      flat('M-53-58Q0-36 52-56L44-88Q2-72-41-90zM-31-114Q4-98 36-114L35-138Q12-128-18-140z', '#FFF8EA') +
        flat('M27-179Q37-173 35-158C32-112 48-68 64-24Q48-17 32-14C26-70 18-130 27-179z', INK).replace('/>', ' opacity=".24"/>') +
        line('M-53-58Q0-36 52-56M-41-90Q2-72 44-88M-31-114Q4-98 36-114M-18-140Q12-128 35-138') +
        line('M-47-34L-42-48M-31-96L-27-106M-4-150L4-164', '#FFC79A', 6)
    ),
    shape('M4-176Q8-186 22-182Q34-178 31-170Q26-166 14-169Q4-172 4-176z', '#C4550F', '', 4)
  ),

  kucharz: hat(
    SHADOW,
    shape(
      TOQUE,
      '#FFF8EA',
      flat('M88-146C120-140 126-104 104-80C100-58 88-48 76-44Q44-34 6-33C56-46 84-72 76-102Q96-120 88-146z', '#D3CBDD') +
        line('M-40-40Q-46-78-66-94M-12-34Q-10-76-20-104M22-36Q34-70 30-96M52-40Q66-58 72-76') +
        line('M-92-138Q-82-158-60-160', '#FFF', 8)
    ),
    cord('M44-20L78-112', '#C98A4B', 9, 5),
    at(
      84,
      -128,
      20,
      shape(
        'M0-28C16-28 20-8 14 8Q8 20 0 20T-14 8C-20-8-16-28 0-28z',
        '#C98A4B',
        flat('M0-18C9-18 11-6 7 4Q4 10 0 10T-7 4C-11-6-9-18 0-18z', '#8F5A2C'),
        5
      )
    ),
    shape(
      'M-77-54L-82-6Q0 20 82-6L77-54Q0-32-77-54z',
      '#FFF8EA',
      flat('M48-45Q64-48 77-54L82-6Q68 0 52 4z', '#D3CBDD') + line('M-56-40v28M-34-34v28M-12-32v28M12-32v28M34-34v28M56-40v28')
    )
  ),

  kaszkiet: hat(
    SHADOW,
    '<g transform="rotate(-4)">',
    shape(
      FLAT_CAP,
      '#A0815A',
      flat('M68-99.5C97.5-88.5 115.5-69 112-44C108-28 94-18 78-14H40C76-34 90-68 68-99.5z', '#74593B') +
        line(
          'M-107-54Q0-80 112-54M-84-84Q-4-104 88-88M-34-106C-74-88-88-60-88-20M-14-108Q-36-70-34-20M20-108Q38-66 36-20M40-107C78-88 92-60 92-20',
          '#CDB083',
          3
        ) +
        line('M-92-70Q-82-88-62-97', '#E8D3AE', 7) +
        line('M0-108C-40-92-62-60-66-20M0-108C36-92 58-62 64-20M0-108V-28')
    ),
    `<ellipse cx="0" cy="-110" rx="13" ry="7" fill="#74593B" stroke="${INK}" stroke-width="5"/>`,
    at(
      62,
      -24,
      32,
      cord('M0 6V-56M-15-10Q0-2 15-10M-19-27Q0-18 19-27M-17-44Q0-36 17-44', '#FFF8EA', 5, 4) +
        shape(
          'M-19-56Q0-46 19-56Q18-80 0-94Q-18-80-19-56z',
          '#FFF8EA',
          flat('M0-94Q18-80 19-56Q12-52 5-51Q12-74 0-94z', '#D3CBDD') + line('M-11-71l8 8M-3-71l-8 8'),
          4
        )
    ),
    shape(
      'M-86-18Q0-44 86-18Q80 13 0 17T-86-18z',
      '#A0815A',
      flat('M86-18Q80 13 0 17Q52 4 62-26z', '#74593B') + line('M-68-10Q0-26 68-10', INK, 2.5) + line('M-54 1Q-32-5-8-6', '#E8D3AE', 5)
    ),
    '</g>'
  ),

  smiglo: hat(
    SHADOW,
    line('M-104-150Q-116-138-108-122M104-150Q116-138 108-122M-88-164Q-70-172-50-170M88-164Q70-172 50-170', INK, 4),
    cord('M0-102V-132', '#A9B4C4', 8, 5),
    shape(
      'M0-134C-26-158-74-160-94-138C-78-118-30-116 0-134z',
      '#E5383B',
      flat('M0-134C-30-116-78-118-94-138C-60-130-28-130 0-134z', '#A81F33') + line('M-72-145Q-56-150-40-147', '#FF8C86', 5)
    ),
    shape(
      'M0-134C26-158 74-160 94-138C78-118 30-116 0-134z',
      '#FFC72E',
      flat('M0-134C30-116 78-118 94-138C60-130 28-130 0-134z', '#E09A12') + line('M36-147Q52-150 66-147', '#FFEFA8', 5)
    ),
    `<circle cx="0" cy="-135" r="11" fill="#7CC6E8" stroke="${INK}" stroke-width="5"/>`,
    shape(
      BEANIE,
      '#FFC72E',
      flat('M0-106C-48-106-90-76-85-10Q-68-4-48-1Q-50-70 0-106z', '#E5383B') +
        flat('M0-106C50-70 50-30 48-1Q24 3 0 2z', '#7CC6E8') +
        flat('M0-106C48-106 90-76 85-10Q68-4 48-1Q50-70 0-106z', '#2FA36B') +
        flat('M50-90C84-68 88-40 85-10Q76-6 64-4Q72-58 50-90z', '#1D7350') +
        line('M0-106Q-50-70-48 0M0-106V4M0-106Q50-70 48 0') +
        line('M-72-52Q-66-72-50-84', '#FF8C86', 7)
    ),
    shape(
      'M-87-28Q0-4 87-28L84-4Q0 20-84-4z',
      '#1D4E89',
      flat('M46-17Q68-21 87-28L84-4Q68 3 48 6z', '#143761') + line('M-70-12Q-46-5-18-3', '#7CC6E8', 5)
    )
  ),

  bejsbolowka: hat(
    SHADOW,
    shape(
      'M44-74C96-96 146-86 166-56C168-42 152-34 130-32L72-24z',
      '#FFC72E',
      flat('M166-56C168-42 152-34 130-32L72-24L70-38C110-38 146-44 166-56z', '#E09A12') + line('M74-60C104-70 130-66 146-58', '#E09A12', 3)
    ),
    `<ellipse cx="124" cy="-66" rx="14" ry="8" fill="#FFF8EA" stroke="${INK}" stroke-width="4" transform="rotate(8 124 -66)"/>`,
    line('M118-67l5 3l8-5', '#E5383B', 4),
    flat('M-50-2C-50-44 50-44 50-2Q42-16 0-18T-50-2z', '#1D7350'),
    shape(
      BACKWARDS,
      '#2FA36B',
      flat('M46-106C88-84 92-52 86-8Q72 1 56 6Q74-56 46-106z', '#1D7350') +
        line('M0-116V-34M0-116C-40-98-60-66-64-2M0-116C40-98 60-66 64-2') +
        line('M-74-54Q-70-76-54-92', '#8FE0B4', 7) +
        line('M-24-66h.5M24-66h.5', INK, 8)
    ),
    `<ellipse cx="0" cy="-117" rx="12" ry="7" fill="#FFC72E" stroke="${INK}" stroke-width="5"/>`,
    shape(
      'M-56-12Q0 6 56-12L54 8Q0 25-54 8z',
      '#FFC72E',
      flat('M24-3Q42-6 56-12L54 8Q40 13 26 15z', '#E09A12') + line('M-36 3h.5M-20 6h.5M-4 7.5h.5', INK, 6) + line('M10-2L11 17', INK, 3)
    )
  ),

  mikolaj: hat(
    SHADOW,
    shape(
      SANTA,
      '#E5383B',
      flat(
        'M100-128C122.5-109.5 138-83 146-54L118-46C106-72 90-84 74-82C82-64 84-46 80-26Q60-20 38-18C60-44 62-68 58-94Q96-98 100-128z',
        '#A81F33'
      ) +
        line('M-62-72Q-50-112-20-132', '#FF8C86', 8) +
        line('M74-82Q54-104 26-108M56-50Q46-70 28-80')
    ),
    shape(POMPOM, '#FFF8EA', flat('M154-46Q160-26 150-10Q136 0 118-8Q148-14 154-46z', '#D3CBDD')),
    shape(
      SANTA_FUR,
      '#FFF8EA',
      flat('M92-24Q94-10 80 2Q40 11 0 14Q-40 11-76 3Q20 2 54-8T92-24z', '#D3CBDD') +
        line('M-50-14q8-6 16-4M-14-10q8-6 16-3M24-16q8-4 14 0M-78-20q4-6 12-6', '#D3CBDD', 5)
    )
  ),

  pierog: hat(
    SHADOW,
    line('M-50-158Q-62-168-50-178T-50-196M0-166Q-12-175 0-184T0-202M50-158Q38-168 50-178T50-196', INK, 5),
    shape(FRILL, '#F3D9A0', flat('M60-122Q120-90 122-6L112 0L98-20Q104-80 60-122z', '#CFA567') + line(FRILL_FOLDS, INK, 3)),
    shape(
      DUMPLING,
      '#FCEBC4',
      flat('M70-94C102-72 112-42 112-8C84 8 48 4 0 8S-60 8-84 4C20 2 96-14 70-94z', '#DDBB7F') + line('M-92-32Q-86-64-62-86', '#FFFBEF', 8)
    ),
    shape(
      'M-64-66C-66-92-34-104 0-104S66-94 66-70C66-54 54-52 50-62C46-30 28-28 26-50C20-62 6-58 4-46C0-22-20-24-20-46C-22-62-36-60-38-48C-42-36-62-44-64-66z',
      '#FFC72E',
      flat('M66-70C66-54 54-52 50-62C46-30 28-28 26-50C24-62 40-60 42-76T66-70z', '#E09A12') + line('M-50-74Q-42-88-22-92', '#FFF3B8', 6),
      5
    ),
    shape(
      'M-24-112L4-122L30-110V-92L2-80L-24-94z',
      '#FFE27A',
      flat('M2-98L30-110V-92L2-80z', '#E09A12') + line('M-24-112L2-98L30-110M2-98V-80'),
      5
    ),
    ...(
      [
        [-78, -26, 20],
        [-30, -10, -12],
        [44, -10, 14],
        [82, -34, 60]
      ] as const
    ).map(([x, y, r]) => at(x, y, r, shape('M-11-4L-2-10L10-6L11 5L-1 9L-10 6z', '#A8552F', line('M-6-1L6-2', '#F0B48A', 4), 3.5)))
  ),

  semafor: hat(
    SHADOW,
    shape('M-50-18L-36-48H36L50-18z', '#A9B4C4', flat('M14-48H36L50-18H22z', '#727F93') + line('M-30-32h.5M30-32h.5', INK, 8)),
    line('M-34-128H0M-34-92H0', INK, 9),
    shape(
      'M-13-46L-10-172H10L13-46z',
      '#FFF8EA',
      flat('M-13-46L-12.5-68H12.5L13-46zM-12-92L-11.5-116H11.5L12-92zM-11-140L-10-172H10L11-140z', '#E5383B') +
        flat('M3-172H10L13-46H4z', INK).replace('/>', ' opacity=".24"/>')
    ),
    shape('M-16-172Q-14-188 0-188T16-172z', '#3A3548', '', 5),
    line('M-83-93H-97M-82-78L-93-71M-82-108L-93-115', '#2FA36B', 6),
    shape(
      'M-72-150Q-72-158-64-158H-40Q-32-158-32-150V-74Q-32-62-52-62T-72-74z',
      '#3A3548',
      flat('M-40-158Q-32-158-32-150V-74Q-32-62-52-62Q-42-70-40-90z', '#2A2536')
    ),
    `<g stroke="${INK}" stroke-width="4"><circle cx="-52" cy="-134" r="13" fill="#7A2233"/><circle cx="-52" cy="-93" r="15" fill="#5BE39A"/></g>`,
    flat('M-60-98q2-8 10-8q4 1 2 4q-6 1-8 6q-3 2-4-2z', '#FFF'),
    at(
      0,
      -104,
      -36,
      shape('M-20-15H70V15H-20z', '#E5383B', flat('M-20 3H70V15H-20z', '#A81F33') + line('M0 0H62', '#FFF8EA', 8)) +
        `<circle cx="86" cy="0" r="25" fill="#E5383B" stroke="${INK}" stroke-width="6"/><circle cx="86" cy="0" r="12" fill="#FFF8EA" stroke="${INK}" stroke-width="4"/>`
    ),
    `<circle cx="0" cy="-104" r="9" fill="#FFC72E" stroke="${INK}" stroke-width="5"/>`,
    shape(
      'M-88-4Q0-44 88-4L84 20Q0-18-84 20z',
      '#A8683A',
      flat('M44-20Q68-14 88-4L84 20Q66 10 42 5z', '#7A4B2E') + line('M-74 1Q-54-8-30-13', '#DDA36C', 4) + line('M40-10h.5M56-5h.5', INK, 7)
    ),
    `<path d="M-19-33H19V9H-19z" fill="none" stroke="${INK}" stroke-width="14"/><path d="M-19-33H19V9H-19z" fill="none" stroke="#FFC72E" stroke-width="6"/>`,
    cord('M-17-12H18', '#E3E9F0', 4.5, 3.5)
  )
}
