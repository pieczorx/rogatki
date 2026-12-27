import type {OutfitId} from '../../../shared/characters.ts'
import type {OutfitArt, Svg} from '../types.ts'

const INK = '#211B2E'
const GOLD = '#FFC72E'
const GOLD_DARK = '#E09A12'

// ---------------------------------------------------------------- krój

type Point = readonly [number, number]
type Curve = readonly Point[]

/** Prawy bok tułowia (jajko szopa powiększone o 2, żeby ubranie zakryło kontur futra). Lewy bok to odbicie. */
const SIDE: readonly [Curve, Curve] = [
  [
    [0, -20],
    [63, -20],
    [98, 28],
    [98, 90]
  ],
  [
    [98, 90],
    [98, 153],
    [63, 182],
    [0, 182]
  ]
]

const n = (value: number): number => Math.round(value * 2) / 2
const xy = (points: Curve): string => points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' ')
const flip = (points: Curve): Curve => points.map(([x, y]) => [-x, y] as const)

function split(curve: Curve, t: number): [Curve, Curve] {
  const left: Point[] = [curve[0]!]
  const right: Point[] = [curve.at(-1)!]
  for (let rest = curve; rest.length > 1;) {
    rest = rest.slice(1).map(([x, y], i) => [rest[i]![0] + (x - rest[i]![0]) * t, rest[i]![1] + (y - rest[i]![1]) * t] as const)
    left.push(rest[0]!)
    right.unshift(rest.at(-1)!)
  }
  return [left, right]
}

function cut(curve: Curve, y: number): [Curve, Curve] {
  let low = 0
  let high = 1
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2
    if (split(curve, mid)[0].at(-1)![1] < y) low = mid
    else high = mid
  }
  return split(curve, low)
}

/** Kawałki prawego boku między dwiema wysokościami */
function side(from: number, to: number): Curve[] {
  const out: Curve[] = []
  for (const curve of SIDE) {
    const [top, bottom] = [curve[0]![1], curve.at(-1)![1]]
    if (to <= top || from >= bottom) continue
    const rest = from > top ? cut(curve, from)[1] : curve
    out.push(to < bottom ? cut(rest, to)[0] : rest)
  }
  return out
}

const edge = (y: number): number => n(side(y, y + 1)[0]![0]![0])
const down = (from: number, to: number): string =>
  side(from, to)
    .map(c => `C${xy(c.slice(1))}`)
    .join('')
const up = (from: number, to: number): string =>
  side(from, to)
    .reverse()
    .map(c => `C${xy(flip([...c].reverse().slice(1)))}`)
    .join('')

/** Cały korpus ubrania: dekolt, boki po jajku i dół wygięty wokół brzucha */
const coat = (top: number, neckline: string, hem: number, drop: number): string =>
  `M${-edge(top)} ${top}${neckline}L${edge(top)} ${top}${down(top, hem)}Q0 ${hem + 2 * drop} ${-edge(hem)} ${hem}${up(top, hem)}Z`

/** Pas opasujący brzuch. `sharp` robi z niego szewron. */
const band = (y: number, drop: number, height: number, sharp = false): string => {
  const low = y + height
  const across = (level: number, x: number): string => (sharp ? `L0 ${level + drop}L${x} ${level}` : `Q0 ${level + 2 * drop} ${x} ${level}`)
  return `M${-edge(y)} ${y}${across(y, edge(y))}${down(y, low)}${across(low, -edge(low))}${up(y, low)}Z`
}

/** Cień po prawej stronie korpusu, zawsze w obrysie */
const shade = (top: number, hem: number, drop: number, part = 0.2): string => {
  const [bit] = split(
    [
      [edge(hem), hem],
      [0, hem + 2 * drop],
      [-edge(hem), hem]
    ],
    part
  )
  const [x, y] = bit[2]!
  return `M${edge(top)} ${top}${down(top, hem)}Q${xy(bit.slice(1))}C${n(x + 20)} ${n(y - 34)} 78 ${top + 44} ${edge(top)} ${top}Z`
}

/** Wysokość pasa na brzuchu w miejscu x */
const level = (x: number, y: number, drop: number): number => {
  const u = (1 - x / edge(y)) / 2
  return y + 4 * drop * u * (1 - u)
}

/** Pionowe kreski ściągacza */
const ribs = (y: number, drop: number, height: number, step: number): string => {
  let d = ''
  for (let x = -Math.floor((edge(y) - 6) / step) * step; x < edge(y) - 5; x += step) d += `M${x} ${n(level(x, y, drop) + 3)}v${height - 6}`
  return d
}

/** Zygzak dziergany w poprzek brzucha */
const zigzag = (y: number, drop: number, high: number, step: number, reach: number): string => {
  const points: string[] = []
  for (let x = -reach, i = 0; x <= reach; x += step, i++) points.push(`${x} ${n(level(x, y, drop) + (i % 2 ? high : 0))}`)
  return `M${points.join('L')}`
}

// ---------------------------------------------------------------- ołówek i farba

const fill = (d: string, color: string, more = ''): Svg => `<path d="${d}" fill="${color}"${more}/>`
const line = (d: string, color = INK, width = 6, more = ''): Svg =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${more}/>`
const shape = (d: string, color: string, width = 6): Svg =>
  `<path d="${d}" fill="${color}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
const dot = (x: number, y: number, r: number, color: string, width = 0): Svg =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`
const mirror = (svg: Svg): Svg => `<g transform="scale(-1 1)">${svg}</g>`
const both = (svg: Svg): Svg => svg + mirror(svg)
/** Sznurek albo frędzel: kolorowa kreska w konturze */
const cord = (d: string, color: string, width: number, ink = 6): Svg => line(d, INK, width + ink) + line(d, color, width)
const button = (x: number, y: number, r: number): Svg => dot(x, y, r, GOLD, 3) + line(`M${x - 3} ${y - 2}l3-1.5`, '#FFF3D6', 2.5)

/** Nogawki od wysokości 148, wspólny koniec spodni */
const LEGS = 'C83 156 84 162 82 170Q46 186 7 181L0 174L-7 181Q-46 186 -82 170C-84 162 -83 156'

// ---------------------------------------------------------------- ubrania

const DENIM = '#4F7FBF'
const DENIM_DARK = '#34598F'
const TROUSERS = `M-44 54Q0 62 44 54C46 76 50 90 66 97Q82 103 ${edge(101)} 101${down(101, 148)}${LEGS} ${-edge(148)} 148${up(101, 148)}Q-82 103 -66 97C-50 90 -46 76 -44 54Z`

const maszynista: OutfitArt = {
  front:
    both(shape('M28 66L35-22L53-12L49 66Z', DENIM) + line('M36 52L42-10', GOLD, 2.5, ' stroke-dasharray="5 5"')) +
    shape('M-54-18Q0 20 54-18C56 0 34 18 14 23L2 44L-12 23C-34 18-56 0-54-18Z', '#E5383B') +
    fill('M14 21L2 41L-4 32Q24 20 50-4Q42 14 14 21Z', '#A81F33') +
    fill(TROUSERS, DENIM) +
    fill(`M${edge(101)} 101${down(101, 148)}C83 156 84 162 82 170Q70 176 54 179C74 156 80 128 74 101Z`, DENIM_DARK) +
    line('M-36 62C-38 84-42 96-58 104M36 62C38 84 42 96 58 104', GOLD, 2.5, ' stroke-dasharray="5 5"') +
    line('M0 116V162M-84 122Q-60 128-52 106M84 122Q60 128 52 106', INK, 3) +
    fill('M-58 138C-50 128-34 132-30 140C-24 150-34 158-42 154C-52 160-66 150-58 138Z', '#2A2536', ' opacity=".7"') +
    dot(-24, 157, 3.5, '#2A2536') +
    line(TROUSERS) +
    shape('M7 92L4 66C-8 60-8 46 2 42L6 54L16 52L16 40C28 44 28 58 18 64L21 92Z', '#A9B4C4', 4) +
    shape('M-23 82Q0 86 23 82L21 104Q0 118-21 104Z', '#6A9AD8', 4) +
    line('M-17 89Q0 92 17 89', GOLD, 2.5, ' stroke-dasharray="5 5"') +
    both(shape('M85 153Q46 168 3 165L5 181Q46 186 84 170Z', '#8DB4E6', 5) + button(39, 64, 7))
}

const kamizelka: OutfitArt = (() => {
  const vest = coat(-12, 'L0 54', 128, 22)
  const strap = 'M29-6C32 40 34 90 33 150L50 146C51 90 50 40 47 0Z'
  const silver = (d: string): Svg => shape(d, '#DDE4EC', 3)
  return {
    front:
      line('M-78 142Q0 178 78 142', INK, 8, ' opacity=".18"') +
      fill(vest, '#FF7F27') +
      both(silver(strap)) +
      silver(band(68, 20, 16)) +
      silver(band(98, 21, 16)) +
      fill(shade(20, 128, 22), INK, ' opacity=".22"') +
      line('M-40-6L-2 56', '#FFB066', 4) +
      line('M0 54V150', INK, 9) +
      line('M0 58V147', GOLD, 3.5, ' stroke-dasharray="1 6"') +
      line(vest) +
      shape('M-5 58H5L7 74H-7Z', '#A9B4C4', 3) +
      `<g transform="rotate(-7 -38 66)">${
        shape('M-54 52H-24V88H-54Z', '#FFF3D6', 4) +
        fill('M-52 54H-26V60H-52Z', '#1D4E89') +
        shape('M-43 48H-35V56H-43Z', '#A9B4C4', 3) +
        fill('M-49 70L-49 63L-43 66H-35L-29 63V70Q-30 82-39 84Q-48 82-49 70Z', '#8E95A5') +
        fill('M-49 70Q-39 66-29 70Q-31 77-39 75Q-47 77-49 70Z', INK) +
        dot(-43.5, 72, 1.5, '#FFF') +
        dot(-34.5, 72, 1.5, '#FFF')
      }</g>`
  }
})()

const strand = (x: number, y: number, lean: number, color: string): Svg => cord(`M${x} ${y}l${lean} 20`, color, 5.5, 6)

const szalik: OutfitArt = (() => {
  const end = 'M-46 28C-46 64-54 98-58 126L-14 134C-10 104-6 70-6 34Z'
  const loop = 'M-60-34C-78-28-78-4-66 12C-50 38-26 52 2 52S52 38 68 12C80-4 78-28 60-34Q0 4-60-34Z'
  return {
    front:
      strand(-54, 126, -4, '#FFF8EA') +
      strand(-44, 128, -2, '#FFF8EA') +
      strand(-34, 130, -1, '#FFF8EA') +
      strand(-26, 131, 2, '#E5383B') +
      strand(-17, 132, 3, '#E5383B') +
      fill(end, '#FFF8EA') +
      fill('M-26 34C-26 68-32 100-36 130L-14 134C-10 104-6 70-6 34Z', '#E5383B') +
      fill('M-46 42Q-26 66-6 58L-6 40L-46 30Z', INK, ' opacity=".28"') +
      line('M-50 82l14 2M-52 94l14 2M-55 106l15 2', '#D8CBB8', 3.5) +
      line('M-22 86l12 1M-23 98l11 2M-25 110l11 2', '#A81F33', 3.5) +
      line(end) +
      fill(loop, '#FFF8EA') +
      fill('M-73-6C-62 32-30 52 2 52S64 32 75-6C60 16 34 27 2 27S-58 16-73-6Z', '#E5383B') +
      fill('M20 50C48 42 70 20 74-8C76-20 72-28 64-32C68 4 48 32 12 40Z', INK, ' opacity=".22"') +
      line('M-57 4l-5 8M-43 14l-4 9M-27 21l-3 9M-10 24l-1 9M8 24l1 9M26 21l3 9M42 14l4 9M57 4l5 8', INK, 3, ' opacity=".45"') +
      line(loop) +
      line('M-52 25C-40 36-26 42-10 44', '#FF8A80', 4)
  }
})()

const dres: OutfitArt = (() => {
  const top = coat(-12, 'L0 48', 138, 22)
  const yoke = `M${-edge(-12)}-12L0 48L${edge(-12)}-12${down(-12, 26)}L0 74L${-edge(26)} 26${up(-12, 26)}Z`
  const flap = 'M0 50L18 56C40 40 56 24 66 0L46-20Z'
  return {
    sleeve: '#2FA36B',
    front:
      line('M-74 150Q0 186 74 150', INK, 8, ' opacity=".18"') +
      fill(top, '#2FA36B') +
      fill(yoke, '#1D7350') +
      fill(band(26, 46, 11, true), '#FFF') +
      fill(band(46, 46, 11, true), '#FFF') +
      fill(shade(20, 138, 22), '#0E4A35', ' opacity=".45"') +
      fill(band(122, 22, 16), '#1D7350') +
      line(ribs(122, 22, 16, 11), '#0E4A35', 3.5) +
      line(`M${-edge(122)} 122Q0 166 ${edge(122)} 122`, INK, 4) +
      line('M-46 112L-64 124M46 112L64 124', INK, 8) +
      line('M-46 112L-64 124M46 112L64 124', '#FFF', 3) +
      line('M-60 92Q-50 100-38 104', '#8FE0B4', 5) +
      line('M0 50V158', INK, 10) +
      line('M0 54V156', '#E3E9F0', 4, ' stroke-dasharray="1.5 6"') +
      line(top) +
      both(shape(flap, '#2FA36B') + line('M12 48C32 34 46 18 55-4', '#FFF', 4)) +
      shape('M-5 60H5V72L0 80L-5 72Z', '#E3E9F0', 3)
  }
})()

const garnitur: OutfitArt = (() => {
  const cloth = '#5A5680'
  const dark = '#403C5E'
  const jacket = coat(-12, 'L0 108', 140, 21)
  const trousers = `M${-edge(120)} 120L${edge(120)} 120${down(120, 148)}${LEGS} ${-edge(148)} 148${up(120, 148)}Z`
  const lapel = 'M36-16L58 16L42 34L54 46Q36 86 0 112Z'
  return {
    sleeve: cloth,
    front:
      shape(trousers, dark) +
      line('M0 150V172', INK, 4) +
      shape('M-44-14L0 112L44-14Z', '#FFF', 3) +
      fill('M44-14L0 112L4 40L26 0Z', '#D5DCE6') +
      shape('M-8 28L8 28L17 84L0 112L-17 84Z', '#E5383B', 4) +
      line('M-10 48L9 38M-13 66L12 52M-15 84L14 68M-6 98L15 84', '#FFC72E', 4.5) +
      shape('M-11 12H11L8 30H-8Z', '#E5383B', 4) +
      fill(jacket, cloth) +
      line(
        'M-62 60C-66 90-66 120-62 148M-42 92C-44 114-43 134-40 154M62 100C66 114 64 134 62 148M42 92C44 114 43 134 40 154',
        '#8683AE',
        2.5
      ) +
      fill(shade(20, 140, 21), dark) +
      shape('M0 128L18 162Q0 164-18 162Z', dark, 5) +
      line(jacket) +
      both(shape(lapel, '#6E6A98', 5)) +
      fill('M54 46Q36 86 0 112L10 90Q32 72 42 42Z', dark, ' opacity=".6"') +
      both(shape('M-1 14L30-10L38 12L16 32Z', '#FFF', 4)) +
      dot(0, 120, 6, GOLD, 3) +
      line('M50 96L46 60M36 72L59 69M38 83L61 80', INK, 9.5) +
      line('M50 96L46 60M36 72L59 69M38 83L61 80', '#FFF3D6', 4.5) +
      shape('M30 62C29 48 34 38 43 32C52 36 59 46 59 59Q45 68 30 62Z', '#FFF3D6', 4) +
      line('M37 48l6 6M43 48l-6 6', INK, 2.5) +
      line('M44 39Q50 41 53 47', INK, 2.5) +
      shape('M32 90L69 94L67 105L33 101Z', '#6E6A98', 4) +
      line('M-50 118L-70 114M50 118L70 114', INK, 4)
  }
})()

const goralski: OutfitArt = (() => {
  const linen = '#FFF8EA'
  const shirt = coat(-12, '', 152, 28)
  const hide = '#B8713A'
  const vest = coat(-12, '', 128, 22)
  const front = 'M31-14C32 30 27 90 25 146'
  const fleece = `M31-10C32 30 27 90 25 148Q58 142 ${edge(128) - 3} 130`
  const wool = (d: string): Svg =>
    line(d, INK, 24, ' stroke-dasharray=".1 13"') + line(d, '#FFF3D6', 13) + line(d, '#FFF3D6', 16, ' stroke-dasharray=".1 13"')
  const petals = [0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-8.5" r="6" transform="rotate(${a})" fill="#E5383B"/>`).join('')
  return {
    sleeve: linen,
    front:
      fill(shirt, linen) +
      fill(shade(60, 152, 28), '#D9CDB8') +
      line(shirt) +
      fill(vest, hide) +
      fill(shade(20, 128, 22), '#8A4A22') +
      line(vest) +
      fill('M-31-14C-32 30-27 90-25 158Q0 166 25 158C27 90 32 30 31-14Z', linen) +
      line('M-8 62V150M8 62V150', '#D9CDB8', 3) +
      both(
        line('M48 4C50 30 50 50 48 70', GOLD, 4) +
          line('M56 10C58 30 58 56 57 76', '#2FA36B', 4) +
          line('M42 119l6-6l6 6l6-7l6 6l6-7l6 5l6-7', GOLD, 4) +
          `<g transform="translate(58 94)">${line('M-13 11Q-6 12 0 4Q6 12 13 9', '#2FA36B', 6)}${petals}${dot(0, 0, 4.5, GOLD)}</g>` +
          line(front) +
          wool(fleece)
      ) +
      line('M0 48V60M-9 46L-12 57M9 46L12 57', GOLD_DARK, 3.5) +
      shape('M0 50C-20 40-18 20-6 22Q0 23 0 28Q0 23 6 22C18 20 20 40 0 50Z', GOLD, 4) +
      dot(0, 35, 4, '#E5383B')
  }
})()

const muszka: OutfitArt = {
  front:
    shape('M-40-26Q0 10 40-26C48-22 53-10 54 4Q34 26 0 26T-54 4C-53-10-48-22-40-26Z', '#FFF', 5) +
    line('M-54 62Q-30 72-8 52M54 62Q30 72 8 52', INK, 7, ' opacity=".16"') +
    both(shape('M8 22C22 6 44-2 60 4Q72 30 62 58C46 64 24 56 8 42Z', '#8257B0')) +
    fill('M60 8Q70 30 61 55C46 61 24 53 11 43Q48 46 60 8Z', '#5B3A85') +
    fill('M-61 55C-46 61-24 53-11 43Q-32 46-63 42Z', '#5B3A85') +
    [
      [-50, 16, 6],
      [-32, 17, 5],
      [-44, 34, 6],
      [-26, 33, 4.5],
      [-52, 50, 4.5],
      [-34, 48, 4],
      [31, 17, 5],
      [48, 15, 6],
      [27, 34, 4.5],
      [43, 33, 6],
      [35, 49, 4],
      [53, 49, 4.5]
    ]
      .map(([x, y, r]) => dot(x!, y!, r!, '#FFF3D6'))
      .join('') +
    line('M-12 28L-22 24M-12 37L-21 40M12 28L22 24M12 37L21 40', INK, 3) +
    shape('M-12 20Q0 14 12 20Q16 32 12 45Q0 51-12 45Q-16 32-12 20Z', '#8257B0') +
    line('M-6 25Q-8 31-7 36', '#B994DD', 4.5)
}

/** Renifer z oczek włóczki, patrzy w prawo */
const REINDEER = [
  '...#.#...#.#.',
  '...#.##.##.#.',
  '...###...###.',
  '.....##.##...',
  '......####...',
  '.....#######.',
  '......#######',
  '......###....',
  '#.#######....',
  '.########....',
  '..#######....',
  '..#######....',
  '..##...##....',
  '..#.#..#.#...',
  '..#.#..#.#...',
  '..#.#..#.#...'
]
const knit = (rows: readonly string[], cell: number): string =>
  rows
    .flatMap((row, y) =>
      [...row.matchAll(/#+/g)].map(hit => `M${hit.index * cell} ${y * cell}h${hit[0].length * cell}v${cell}h${-hit[0].length * cell}z`)
    )
    .join('')

const sweter: OutfitArt = (() => {
  const wool = '#E5383B'
  const jumper = coat(-12, '', 142, 23)
  const collar = 'M-48-28C-60-28-66-20-61-7C-52 18-28 32 0 32S52 18 61-7C66-20 60-28 48-28Q0-4-48-28Z'
  return {
    sleeve: wool,
    front:
      line('M-70 154Q0 188 70 154', INK, 8, ' opacity=".18"') +
      fill(jumper, wool) +
      line(zigzag(28, 14, 6, 8, 64), '#FFF3D6', 4) +
      fill(band(44, 14, 62), '#FFF3D6') +
      line(`M${-edge(44)} 44Q0 72 ${edge(44)} 44M${-edge(106)} 106Q0 134 ${edge(106)} 106`, '#1D7350', 5) +
      mirror(fill(knit(REINDEER, 3.5), '#7A4526', ' transform="translate(-54 58) rotate(3)"')) +
      fill(knit(REINDEER, 3.5), '#7A4526', ' transform="translate(-54 58) rotate(3)"') +
      line(zigzag(114, 18, 6, 8, 80), '#FFF3D6', 4) +
      fill(shade(20, 142, 23), INK, ' opacity=".22"') +
      fill(band(126, 23, 16), '#1D7350') +
      line(ribs(126, 23, 16, 10), '#0E4A35', 3.5) +
      line(`M${-edge(126)} 126Q0 172 ${edge(126)} 126`, INK, 4) +
      line(jumper) +
      dot(0, 82, 9, '#E5383B', 4) +
      dot(-3, 79, 2.5, '#FFF') +
      shape(collar, '#1D7350') +
      line('M-46 1l-5 8M-36 9l-4 9M-24 14l-3 10M-12 17l-1 11M0 18v11M12 17l1 11M24 14l3 10M36 9l4 9M46 1l5 8', '#0E4A35', 3.5)
  }
})()

const peleryna: OutfitArt = {
  back:
    shape(
      'M-40-24C-96-6-112 36-136 52C-150 62-166 58-178 44C-184 82-178 108-166 122C-156 134-158 150-165 164C-148 172-136 163-122 175C-106 190-90 180-74 186C-48 194-28 180 0 188C30 194 62 186 94 178C106 120 96 40 40-24Z',
      '#E5383B'
    ) +
    fill(
      'M-84 30C-104 68-124 88-146 96C-138 120-134 144-138 167C-130 167-126 171-120 176C-106 186-98 182-88 181C-116 150-104 90-84 30Z',
      '#A81F33'
    ) +
    fill('M-70 40C-90 100-90 150-72 184C-56 188-44 184-30 183L-30 60Z', '#A81F33') +
    line('M-169 62C-155 72-140 67-126 55', '#FF8A80', 5) +
    shape('M-167 98L-142 90L-134 115L-159 123Z', '#7CC6E8', 4) +
    line('M-162 92l3 9M-149 88l3 9M-136 97l-9 3M-132 109l-9 3M-142 121l-3-8M-154 125l-3-8M-168 116l9-3M-171 105l9-3', '#FFF3D6', 3),
  front:
    line('M-62 56Q0 82 62 56', INK, 8, ' opacity=".18"') +
    shape('M-50-20C-46 6-28 23 0 23S46 6 50-20C66-10 80 12 88 34C64 56 34 60 0 50C-34 60-64 56-88 34C-80 12-66-10-50-20Z', '#E5383B') +
    fill('M58-12C70-2 80 14 86 33C64 53 34 57 4 48C40 44 60 22 58-12Z', '#A81F33') +
    line('M-48 4C-46 18-50 32-58 44M-32 18C-28 30-30 40-36 50M32 18C28 30 30 40 36 50M48 4C46 18 50 32 58 44', INK, 3.5) +
    line('M-58 4Q-64 14-66 26', '#FF8A80', 4.5) +
    // kapsel zamiast klamry
    `<g transform="translate(0 38)">${
      line(
        'M0-19L9.5-16.5L16.5-9.5L19 0L16.5 9.5L9.5 16.5L0 19L-9.5 16.5L-16.5 9.5L-19 0L-16.5-9.5L-9.5-16.5Z',
        INK,
        14,
        ' stroke-dasharray=".1 9.8"'
      ) +
      line(
        'M0-19L9.5-16.5L16.5-9.5L19 0L16.5 9.5L9.5 16.5L0 19L-9.5 16.5L-16.5 9.5L-19 0L-16.5-9.5L-9.5-16.5Z',
        GOLD_DARK,
        7,
        ' stroke-dasharray=".1 9.8"'
      ) +
      dot(0, 0, 18, GOLD, 3) +
      shape('M4-13L-9 3H-1L-4 13L9-3H1Z', '#FFF', 3)
    }</g>`
}

const ponczo: OutfitArt = (() => {
  const wool = '#3E929B'
  const dark = '#23616C'
  const hem = (lift: number): string => {
    const at = (y: number): number => y - lift
    return `M${-edge(100)} ${at(100)}Q-46 ${at(134)}-6 ${at(156)}Q0 ${at(160)} 6 ${at(156)}Q46 ${at(134)} ${edge(100)} ${at(100)}`
  }
  /** Pas kraty równoległy do dołu, skrócony do obrysu */
  const stripe = (lift: number): string => {
    const x = edge(100 - lift) - 2
    return `M${-x} ${104 - lift}Q-44 ${136 - lift} 0 ${158 - lift}Q44 ${136 - lift} ${x} ${104 - lift}`
  }
  const rise = side(-12, 100)
    .reverse()
    .map(c => `C${xy([...c].reverse().slice(1))}`)
    .join('')
  const fall = side(-12, 100)
    .map(c => `C${xy(flip(c.slice(1)))}`)
    .join('')
  const blanket = `${hem(0)}${rise}L${-edge(-12)}-12${fall}Z`
  const wing = 'M30-20C74-8 116 44 146 104L92 134L40 60Z'
  const fringe = (points: readonly Point[]): Svg => {
    const strands = points.map(([x, y]) => `M${x} ${y}l${n(x / 40)} 17`)
    const every = (rest: number): string => strands.filter((_, i) => i % 2 === rest).join('')
    return line(strands.join(''), INK, 10.5) + line(every(0), '#E5383B', 5) + line(every(1), '#FFF3D6', 5)
  }
  const warp = (color: string, width: number, shift: number, more = ''): Svg =>
    line(
      [-66, -22, 22, 66]
        .map(x => `M${n((x + shift) * 0.4)}-10Q${n((x + shift) * 0.8)} 50 ${x + shift} ${n(150 - Math.abs(x + shift) * 0.52)}`)
        .join(''),
      color,
      width,
      more
    )
  return {
    sleeve: wool,
    back:
      fringe([
        [-140, 104],
        [-130, 109],
        [-120, 115],
        [-110, 120],
        [-100, 126]
      ]) +
      fringe([
        [140, 104],
        [130, 109],
        [120, 115],
        [110, 120],
        [100, 126]
      ]) +
      both(shape(wing, wool) + line('M94 40L74 70M118 74L88 104', '#FFF3D6', 3.5)) +
      fill('M60-2C92 12 122 56 142 103L92 131L84 96L122 92C110 60 90 24 60-2Z', dark),
    front:
      fringe([
        [-88, 106],
        [-77, 114],
        [-66, 120],
        [-55, 127],
        [-44, 133],
        [-33, 140],
        [-22, 146],
        [-11, 152],
        [0, 156],
        [11, 152],
        [22, 146],
        [33, 140],
        [44, 133],
        [55, 127],
        [66, 120],
        [77, 114],
        [88, 106]
      ]) +
      fill(blanket, wool) +
      line(stripe(22), dark, 14, ' opacity=".6"') +
      line(stripe(64), dark, 14, ' opacity=".6"') +
      warp(dark, 14, 0, ' opacity=".6"') +
      line(stripe(42), '#FFF3D6', 4) +
      line(stripe(84), '#FFF3D6', 4) +
      warp('#FFF3D6', 4, 22) +
      line(stripe(22), '#E5383B', 3.5) +
      line(stripe(64), '#E5383B', 3.5) +
      fill(`M${edge(20)} 20${down(20, 100)}Q74 118 50 130C76 96 84 60 ${edge(20)} 20Z`, '#0F3B44', ' opacity=".4"') +
      line(blanket) +
      shape('M-42-28C-55-28-60-20-55-8C-46 14-26 26 0 26S46 14 55-8C60-20 55-28 42-28Q0-6-42-28Z', '#FFF3D6') +
      line('M-36 2l-4 7M-22 9l-3 8M-7 13l-1 8M7 13l1 8M22 9l3 8M36 2l4 7', '#D9C3A0', 4)
  }
})()

const lancuch: OutfitArt = (() => {
  const link = ([x, y, angle, flat]: readonly [number, number, number, boolean]): Svg =>
    `<g transform="translate(${x} ${y}) rotate(${angle})">${
      flat
        ? cord('M-10 0H10', GOLD, 8, 6) + line('M-8-1.5H2', '#FFF3D6', 2.5)
        : `<g fill="none"><ellipse rx="13" ry="9" stroke="${INK}" stroke-width="14"/><ellipse rx="13" ry="9" stroke="${GOLD}" stroke-width="8"/></g>${line('M-12-7Q-4-11 6-9.5', '#FFF3D6', 2.5)}`
    }</g>`
  const chain = [
    [44, 14, 68, false],
    [26, 50, 45, false],
    [49, -6, 74, true],
    [36, 33, 60, true],
    [12, 63, 24, true]
  ] as const
  const spokes = [0, 60, 120, 180, 240, 300].map(a => `<path d="M-4-6L-3-24H3L4-6Z" transform="rotate(${a})"/>`).join('')
  return {
    front:
      `<ellipse cx="7" cy="116" rx="38" ry="36" fill="${INK}" opacity=".18"/>` +
      chain.map(link).join('') +
      chain.map(([x, y, angle, flat]) => link([-x, y, -angle, flat])).join('') +
      `<g transform="translate(0 106)">${
        shape('M-9-30V-44Q0-52 9-44V-30Z', GOLD_DARK, 5) +
        dot(0, 0, 37, GOLD, 6) +
        fill('M24-24A34 34 0 0 1-24 24A44 44 0 0 0 24-24Z', GOLD_DARK) +
        dot(0, 0, 26, '#8F5A2C', 4) +
        `<g fill="${GOLD}" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${spokes}</g>` +
        shape('M-22 12A25 25 0 0 0 22 12Q0 20-22 12Z', GOLD, 3) +
        dot(0, 0, 9, GOLD, 4) +
        line('M-29-12A31 31 0 0 1-12-29', '#FFF3D6', 5)
      }</g>`
  }
})()

const mundur: OutfitArt = (() => {
  const navy = '#1D4E89'
  const dark = '#143761'
  const tunic = coat(-12, '', 152, 28)
  return {
    sleeve: navy,
    front:
      fill(tunic, navy) +
      fill(shade(20, 152, 28), dark) +
      line(`M${-edge(143)} 143Q0 197 ${edge(143)} 143`, '#E5383B', 4.5) +
      line('M36 10C40 60 40 110 36 170', INK, 9) +
      line('M36 10C40 60 40 110 36 168', '#E5383B', 4.5) +
      both(shape('M48 120Q64 120 80 112L82 124Q66 134 50 134Z', navy, 4)) +
      line(tunic) +
      both(shape('M40 6L68 22L60 42L34 22Z', '#E5383B', 5) + line('M44 14L60 26', GOLD, 4)) +
      shape('M-44-28C-53-26-58-18-56-8C-46 16-26 28 0 28S46 16 56-8C58-18 53-26 44-28Q0-4-44-28Z', '#E5383B') +
      line('M-48 0C-34 14-18 20-5 21M48 0C34 14 18 20 5 21', GOLD, 4) +
      line('M0 8V27', INK, 5) +
      button(-20, 54, 8) +
      button(20, 54, 8) +
      button(-21, 88, 8) +
      button(21, 88, 8) +
      button(-21, 122, 8) +
      button(21, 122, 8) +
      cord('M-22 56C-26 84-40 92-50 92', '#FFF3D6', 4, 5) +
      line('M-22 56C-26 84-40 92-50 92', '#E5383B', 4, ' stroke-dasharray="3 9"') +
      `<g transform="translate(-52 105) rotate(14) scale(1.12)">${
        dot(-1, -16, 5, 'none', 4) +
        shape('M0-13H25V-1H12.5A13 13 0 1 1 0-13Z', '#E3E9F0', 4) +
        fill('M23-3H12Q12 8 2 11Q14 10 14 1H23Z', '#A9B4C4') +
        shape('M4-13H12L9-6H4Z', INK, 2) +
        dot(0, 0, 5, '#A9B4C4', 2.5)
      }</g>`
  }
})()

/** Układ: (0,0) = środek szyi, barki na ±92 przy y = 45, tułów zwęża się do ±70 przy y = 180. */
export const OUTFITS_ART: Partial<Record<OutfitId, OutfitArt>> = {
  maszynista,
  kamizelka,
  szalik,
  dres,
  garnitur,
  goralski,
  muszka,
  sweter,
  peleryna,
  ponczo,
  lancuch,
  mundur
}
