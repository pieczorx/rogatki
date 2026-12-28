import {Matrix4} from 'three'
import {garment} from '../../../../shared/catalog/ubrania.ts'
import {DEFAULT_HUMAN} from '../../../../shared/ludzie.ts'
import {hash} from '../../../../shared/random.ts'
import {loneGarment} from '../../chars/ubrania.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  ac,
  bench,
  bin,
  bush,
  clutter,
  door,
  figure,
  flagpole,
  flatRoof,
  glass,
  globe,
  lawn,
  letters,
  neon,
  nth,
  pane,
  panes,
  parasol,
  parked,
  patch,
  paving,
  plate,
  roofSign,
  shell,
  shine,
  shopfront,
  sign,
  skylight,
  slab,
  spread,
  T,
  table,
  thuja,
  tree,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, turned, variants} from '../tools.ts'
import {cut, loft, part, store} from './sklepy.ts'

// Sklepy z ubraniami stawiają na dachu to, co wisi w środku: te same swetry, klapki i berety, które potem ma się na sobie.

const ZLOTO = '#d9a93c'
const BIEL = '#f7f5ee'

interface Prop {
  /** Wysokość w polach; podstawa staje na zerze, a środek w środku */
  h: number
  /** Z pary zostaje jedna sztuka */
  one?: boolean
  turn?: number
}
const props = new Map<string, Shape>()
/** Prawdziwe ubranie z półki, powiększone na dach */
function prop(id: string, {h, one = false, turn = 0}: Prop): Shape {
  const key = `${id}|${h}|${one}|${turn}`
  const known = props.get(key)
  if (known) return known
  const g = garment(`u:${id}`)
  const raw = g ? loneGarment({...DEFAULT_HUMAN, body: 'krepa'}, g) : new Shape()
  const p = raw.position
  const box = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]
  const only = new Shape()
  for (let i = 0; i < p.length; i += 9) {
    if (one && p[i]! + p[i + 3]! + p[i + 6]! < 0) continue
    only.position.push(...p.slice(i, i + 9))
    only.normal.push(...raw.normal.slice(i, i + 9))
    only.color.push(...raw.color.slice(i, i + 9))
    only.fx.push(...raw.fx.slice((i / 9) * 12, (i / 9) * 12 + 12))
    for (let k = 0; k < 9; k++) {
      const axis = k % 3
      box[axis * 2] = Math.min(box[axis * 2]!, p[i + k]!)
      box[axis * 2 + 1] = Math.max(box[axis * 2 + 1]!, p[i + k]!)
    }
  }
  const k = h / Math.max(0.01, box[3]! - box[2]!)
  const made = new Shape().add(
    new Shape().add(only, -((box[0]! + box[1]!) / 2) * k, -box[2]! * k, -((box[4]! + box[5]!) / 2) * k, 0, k),
    0,
    0,
    0,
    turn
  )
  props.set(key, made)
  return made
}

/** Pochyla gotowy kształt: x do przodu, z na bok */
const tilted = (s: Shape, x: number, z: number): Shape =>
  new Shape().place(s, new Matrix4().makeRotationX(x).multiply(new Matrix4().makeRotationZ(z)))

/** Manekin na wystawie albo na chodniku: tułów na nóżce, bez głowy i bez opinii */
function dummy(s: Shape, x: number, z: number, y: number, color: string, skirt: boolean): void {
  s.cylinder(x, y, z, 0.05, 0.012, T.stal, {sides: 7}).cylinder(x, y, z, 0.009, 0.15, T.stal, {sides: 4})
  if (skirt)
    loft(
      s,
      [
        [y + 0.05, x, z, 0.085, 0.07],
        [y + 0.16, x, z, 0.038, 0.032],
        [y + 0.22, x, z, 0.052, 0.036],
        [y + 0.265, x, z, 0.045, 0.028]
      ],
      [color, shade(color, 1.1), color],
      7
    )
  else
    loft(
      s,
      [
        [y + 0.13, x, z, 0.046, 0.034],
        [y + 0.18, x, z, 0.044, 0.032],
        [y + 0.25, x, z, 0.066, 0.036],
        [y + 0.275, x, z, 0.05, 0.026]
      ],
      [color, color, shade(color, 1.12)],
      7
    )
  s.cylinder(x, y + 0.265, z, 0.014, 0.028, '#e8d9bd', {sides: 5})
}

const SZMATY = ['#c8372d', '#2f6fb0', '#e8b93a', '#3f8a5a', '#7a4fa0', '#efe6d2', '#e07fa4', '#3a3f4c'] as const

/** Wieszak na kółkach pełen ubrań */
function rack(s: Shape, x: number, z: number, wide: number, seed: number): void {
  for (const m of [-1, 1])
    s.box(x + (m * wide) / 2, 0, z, 0.014, 0.3, 0.014, T.stal).box(x + (m * wide) / 2, 0, z, 0.014, 0.012, 0.12, T.stal)
  s.box(x, 0.29, z, wide + 0.014, 0.014, 0.014, T.stal, {bottom: true})
  for (let i = 0; i < Math.floor(wide / 0.045); i++) {
    const low = hash(i, seed) % 3
    s.box(x - wide / 2 + 0.03 + i * 0.045, 0.1 + low * 0.025, z, 0.026, 0.17 - low * 0.02, 0.11, nth(SZMATY, hash(seed, i, 5)), {
      taperZ: 0.6
    })
  }
}

/** Kupka ubrań: im niżej, tym starsze kolekcje */
function heap(s: Shape, x: number, y: number, z: number, r: number, h: number, seed: number, n = 14): void {
  for (let i = 0; i < n; i++) {
    const t = i / n
    const a = i * 2.4 + seed
    const k = r * (1 - t) * 0.8
    s.ico(x + Math.cos(a) * k, y + t * h + 0.02, z + Math.sin(a) * k, r * 0.42, nth(SZMATY, hash(seed, i)), {
      squash: 0.45,
      jag: 0.25,
      seed: seed + i
    })
  }
}

/** Cena na patyku */
function cena(s: Shape, x: number, z: number, text: string, color: string): void {
  s.box(x, 0, z, 0.014, 0.16, 0.014, T.stal).box(x, 0.13, z, 0.24, 0.11, 0.014, T.biel, {bottom: true})
  letters(s, wall(x, z + 0.007, 0), text, 0, 0.185, 0.055, color, {out: 0.004})
}

// --- Jedno pole ---

const ciucholand = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, rama, sweter] = nth(
    [
      ['#d9c7a0', '#7a5230', 'ts-rogatka'],
      ['#b9c9a8', '#4f6b3a', 'ts-marynarz'],
      ['#d8b0a0', '#8a3f34', 'ts-szlaban']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'CIUCHOLAND',
    wall: mur,
    trim: rama,
    letters: '#ffe9a8',
    goods: ['#c8372d', '#2f6fb0', '#e8b93a', '#7a4fa0'],
    size: 0.07,
    awning: [rama, T.krem]
  })
  // Wielka koszulka na wieszaku, który trzyma się na słowo honoru
  for (const x of [-0.38, 0.38]) s.box(x, top, -0.14, 0.03, 0.66, 0.03, T.drewnoC)
  s.box(0, top + 0.64, -0.14, 0.8, 0.03, 0.03, T.drewnoC, {bottom: true})
  s.tube(
    [
      [-0.2, top + 0.45, -0.14],
      [0, top + 0.55, -0.14],
      [0.2, top + 0.45, -0.14]
    ],
    0.018,
    '#a8753f'
  )
  s.box(0, top + 0.54, -0.14, 0.014, 0.12, 0.014, T.stal)
  s.add(prop(sweter, {h: 0.44}), 0, top + 0.06, -0.14)
  rack(s, 0.26, 0.37, 0.3, v)
  s.box(-0.28, 0, 0.37, 0.24, 0.05, 0.18, '#c59a63', {top: '#a97f4c'})
  heap(s, -0.28, 0.02, 0.37, 0.1, 0.09, v + 3, 7)
  return s
})

/** Biuro rzeczy znalezionych: parasol i walizka czekają na dachu, bo w środku nie ma już miejsca */
const naWage = variants(2, (v, random) => {
  const s = new Shape()
  const [rama, plotno, walizka] = nth(
    [
      ['#35507f', '#d8453a', '#8a5a33'],
      ['#6a3f5a', '#2f8a7a', '#a0482f']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'ZGUBY',
    wall: '#e6dcc4',
    trim: rama,
    letters: '#ffe35a',
    goods: ['#e07fa4', '#efe6d2', '#2f6fb0'],
    size: 0.1,
    awning: [rama, T.biel]
  })
  // Walizka, po którą nikt nie wrócił
  const w = part()
  w.bevel(0, 0, 0, 0.46, 0.36, 0.17, walizka, {r: 0.03, edge: shade(walizka, 0.85)})
  for (const x of [-0.13, 0.13])
    w.box(x, 0, 0, 0.045, 0.366, 0.178, shade(walizka, 0.62)).box(x, 0.24, 0.092, 0.05, 0.04, 0.012, ZLOTO, {bottom: true})
  w.box(-0.05, 0.36, 0, 0.018, 0.05, 0.03, shade(walizka, 0.5)).box(0.05, 0.36, 0, 0.018, 0.05, 0.03, shade(walizka, 0.5))
  w.box(0, 0.41, 0, 0.118, 0.022, 0.03, shade(walizka, 0.5), {bottom: true})
  const bok = wall(0, 0.087, 0)
  plate(w, bok, 0, 0.09, 0.13, 0.09, BIEL, 0.004)
  letters(w, bok, '?', 0, 0.135, 0.07, '#b8302a', {out: 0.008, bold: 1.6})
  s.add(w, 0.17, top, -0.12, -0.2)
  // Otwarty parasol leży na boku, jak zwykle na peronie
  const p = part()
  const n = 8
  const at = (i: number, r: number, y: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, y, -Math.sin((i / n) * Math.PI * 2) * r]
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? BIEL : plotno
    p.quad(at(i, 0.34, 0.4), at(i + 1, 0.34, 0.4), at(i + 1, 0.2, 0.52), at(i, 0.2, 0.52), c)
    p.tri(at(i, 0.2, 0.52), at(i + 1, 0.2, 0.52), [0, 0.57, 0], shade(c, 1.05))
    p.quad(at(i + 1, 0.34, 0.4), at(i, 0.34, 0.4), at(i, 0.2, 0.505), at(i + 1, 0.2, 0.505), shade(c, 0.66))
    p.tri(at(i + 1, 0.2, 0.505), at(i, 0.2, 0.505), [0, 0.55, 0], shade(c, 0.6))
  }
  p.box(0, 0, 0, 0.022, 0.64, 0.022, T.stal)
  p.tube(
    [
      [0, 0.02, 0],
      [0.01, -0.04, 0],
      [0.06, -0.05, 0],
      [0.08, 0, 0]
    ],
    0.02,
    T.drewnoC,
    {sides: 5}
  )
  s.add(turned(p, 0.55, 0, 0.62), -0.04, top + 0.12, -0.2)
  // Drobiazgi przed wejściem, każdy z karteczką
  heap(s, -0.3, 0.02, 0.37, 0.11, 0.1, v + 9, 7)
  s.box(-0.1, 0, 0.42, 0.12, 0.1, 0.08, '#3f6f5a').box(-0.1, 0.1, 0.42, 0.05, 0.02, 0.014, T.czern)
  cena(s, 0.32, 0.4, '???', '#b8302a')
  return s
})

const klapkownia = variants(2, (v, random) => {
  const s = new Shape()
  const [id, mur, rama] = nth(
    [
      ['kska-kupota', '#bfe0e6', '#2f6fb0'],
      ['kska-janusz', '#f0dca6', '#8a5a33']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'KLAPKOWNIA',
    wall: mur,
    trim: rama,
    letters: '#ffe35a',
    goods: ['#2f6fb0', '#e5822c', '#efe6d2', '#3f8a5a'],
    size: 0.07,
    floor: '#e6d3a0',
    awning: [rama, T.biel]
  })
  s.add(prop(id, {h: 0.34}), 0, top, -0.16, 0.25)
  // Piasek, ręcznik i parasol: plaża zaczyna się przy kasie
  patch(s, 0.26, 0.38, 0.34, 0.2, '#ecd596', 2)
  parasol(s, 0.3, 0.36, 0.12, rama, T.biel, 0.32)
  s.box(0.2, 0, 0.42, 0.1, 0.014, 0.06, '#e07fa4')
  s.ico(-0.32, 0.05, 0.38, 0.05, ['#e8463a', BIEL, '#2f6fb0'])
  return s
})

const skarpeciarnia = variants(2, (v, random) => {
  const s = new Shape()
  const [id, mur, rama] = nth(
    [
      ['skar-paski', '#e9d6b8', '#a5382f'],
      ['skar-biuro', '#cfc6e0', '#5a3f7a']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'SKARPETY',
    wall: mur,
    trim: rama,
    letters: BIEL,
    goods: ['#c8372d', '#e8b93a', '#3f8a5a'],
    size: 0.08,
    awning: [rama, T.biel]
  })
  // Jedna. Druga jest w pralce od 2009.
  s.add(prop(id, {h: 0.62, one: true, turn: 1}), 0, top, -0.14)
  // Sznurek z praniem nad wejściem
  const z = 0.36
  for (const x of [-0.45, 0.45]) s.box(x, 0, z, 0.02, 0.5, 0.02, T.drewno)
  s.tube(
    [
      [-0.45, 0.49, z],
      [0, 0.45, z],
      [0.45, 0.49, z]
    ],
    0.005,
    BIEL,
    {sides: 3}
  )
  for (let i = 0; i < 6; i++)
    s.add(
      cut(
        [
          [-0.022, 0],
          [0.05, 0],
          [0.05, 0.035],
          [0.022, 0.04],
          [0.022, 0.12],
          [-0.022, 0.12]
        ],
        0.014,
        nth(SZMATY, i + v)
      ),
      -0.36 + i * 0.145,
      0.335 + Math.abs(i - 2.5) * 0.008,
      z
    )
  return s
})

const sieciowka = variants(3, (v, random) => {
  const s = new Shape()
  const [text, mur, rama, znizka] = nth(
    [
      ['ZARAZ', '#f1eee6', '#2a2b33', '-50%'],
      ['MODA+', '#e7ded0', '#a5382f', '-70%'],
      ['TREND', '#d5dde2', '#1d3157', '2+1']
    ] as const,
    v
  )
  const top = store(s, random, {
    text,
    wall: mur,
    trim: rama,
    letters: BIEL,
    goods: ['#e07fa4', '#efe6d2', '#2f6fb0', '#26232e'],
    size: 0.1
  })
  // Metka wielkości okna: najpierw przecena, potem ubranie
  const metka = part()
  metka.add(
    cut(
      [
        [-0.3, 0],
        [0.3, 0],
        [0.3, 0.42],
        [0.14, 0.6],
        [-0.14, 0.6],
        [-0.3, 0.42]
      ],
      0.05,
      '#e8463a',
      '#b5332a'
    )
  )
  for (const side of [0, 1]) {
    const w = wall(0, side ? -0.026 : 0.026, side ? Math.PI : 0)
    letters(metka, w, znizka, 0, 0.2, 0.19, BIEL, {out: 0.005})
    plate(metka, w, 0, 0.47, 0.07, 0.07, '#4b505b', 0.005)
  }
  metka.tube(
    [
      [0, 0.52, 0.03],
      [0.1, 0.72, 0.02],
      [0.2, 0.68, 0],
      [0.24, 0.5, -0.02]
    ],
    0.012,
    BIEL,
    {sides: 4}
  )
  s.add(tilted(metka, -0.05, 0.12), 0, top + 0.04, -0.12, 0.2)
  dummy(s, -0.3, 0.38, 0, nth(['#c8372d', '#2f6fb0', '#3f8a5a'], v), false)
  dummy(s, 0.32, 0.38, 0, nth(['#e8b93a', '#e07fa4', '#7a4fa0'], v), true)
  return s
})

const sportKanapa = variants(2, (v, random) => {
  const s = new Shape()
  const [rama, kanapa] = nth(
    [
      ['#1d5fa0', '#c8372d'],
      ['#2f8a5c', '#d08a2e']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'SPORT Z KANAPY',
    wall: '#e9ecee',
    trim: rama,
    letters: '#ffe35a',
    goods: ['#e5822c', '#2f6fb0', '#efe6d2', '#c8372d'],
    size: 0.055
  })
  // Kanapa trenera i piłka, która nigdzie się nie wybiera
  const k = part()
  const ciemna = shade(kanapa, 0.82)
  k.bevel(0, 0.05, 0.02, 0.72, 0.16, 0.34, kanapa, {r: 0.03}).bevel(0, 0.16, -0.14, 0.72, 0.28, 0.1, ciemna, {r: 0.03})
  for (const m of [-1, 1]) {
    k.bevel(m * 0.37, 0.05, 0.02, 0.1, 0.26, 0.36, ciemna, {r: 0.03}).bevel(m * 0.16, 0.2, 0.04, 0.29, 0.05, 0.27, shade(kanapa, 1.12), {
      r: 0.02
    })
    for (const z of [-0.12, 0.14]) k.box(m * 0.32, 0, z, 0.04, 0.05, 0.04, T.drewnoC)
  }
  k.ico(-0.14, 0.4, 0.03, 0.15, [BIEL, BIEL, BIEL, '#26232e'], {detail: 1})
  k.add(prop('snea-majki', {h: 0.1, turn: 0.5}), 0.18, 0.25, 0.06)
  s.add(k, 0, top, -0.14, 0.12)
  // Bramka na chodniku
  for (const x of [0.14, 0.42]) s.box(x, 0, 0.38, 0.016, 0.2, 0.016, BIEL)
  s.box(0.28, 0.19, 0.38, 0.296, 0.016, 0.016, BIEL, {bottom: true})
  s.ico(0.27, 0.035, 0.44, 0.035, [BIEL, '#26232e'])
  bench(s, -0.28, 0.4, 0, rama)
  return s
})

const militaria = variants(2, (v, random) => {
  const s = new Shape()
  const top = store(s, random, {
    text: 'MILITARIA',
    wall: nth(['#7f8a5a', '#a39a72'], v),
    trim: '#3f4a2c',
    letters: '#f0d56a',
    goods: ['#6b7a3c', '#a08a5a', '#3f4a2c'],
    size: 0.08,
    floor: '#a89b78'
  })
  // Hełm z gałązką: maskowanie tak dobre, że widać je z drugiej wsi
  s.add(prop('kask-wojsko', {h: 0.56}), 0, top - 0.06, -0.14, 0.3)
  for (const [x, z, t] of [
    [-0.14, -0.05, 0.4],
    [0.16, -0.18, -0.3]
  ] as const) {
    s.tube(
      [
        [x, top + 0.34, z],
        [x + t * 0.2, top + 0.62, z]
      ],
      0.012,
      T.drewnoC,
      {sides: 4}
    )
    for (let i = 0; i < 4; i++)
      s.ico(x + t * (0.08 + i * 0.05), top + 0.46 + i * 0.06, z + (i % 2 ? 0.04 : -0.04), 0.05, '#5a8a3a', {squash: 0.6, seed: i})
  }
  // Worki z piaskiem przed wejściem
  for (let i = 0; i < 7; i++) {
    const rzad = i > 3 ? 1 : 0
    s.bevel(0.19 + (i % 4) * 0.075 + rzad * 0.035, rzad * 0.05, 0.4, 0.085, 0.055, 0.07, nth(['#c2ac7c', '#b39c6c'], i), {r: 0.02})
  }
  s.box(-0.32, 0, 0.38, 0.15, 0.1, 0.11, '#55602f', {top: '#6b7a3c'}).box(-0.32, 0.1, 0.38, 0.16, 0.014, 0.12, '#3f4a2c')
  return s
})

const berety = variants(3, (v, random) => {
  const s = new Shape()
  const [id, mur, rama] = nth(
    [
      ['bere-moher', '#efdcd2', '#a5447a'],
      ['bere-antenka', '#e6dcc4', '#6d2430'],
      ['bere-wojsko', '#d8dcc6', '#55602f']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'BERETY',
    wall: mur,
    trim: rama,
    letters: BIEL,
    goods: ['#c67c5b', '#a5447a', '#efe6d2', '#55602f'],
    size: 0.1,
    awning: [rama, T.biel]
  })
  s.add(prop(id, {h: v === 2 ? 0.4 : 0.56}), 0, top - 0.02, -0.14, 0.2)
  bench(s, -0.24, 0.4, 0)
  figure(s, 0.24, 0.38, 0.2, '#b98a5c')
  s.add(prop('bere-moher', {h: 0.06}), 0.24, 0.19, 0.38)
  return s
})

const bielizna = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, rama, kolor] = nth(
    [
      ['#f0d2da', '#a03a5c', '#c8372d'],
      ['#dcd2ee', '#5a3f8a', '#7a4fa0']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'POD SPODEM',
    wall: mur,
    trim: rama,
    letters: BIEL,
    goods: ['#e07fa4', '#efe6d2', '#c8372d'],
    size: 0.065,
    awning: [rama, T.biel]
  })
  // Bokserki w serca suszą się nad ulicą i nikt nie udaje, że ich nie widzi
  const gacie = part()
  gacie.add(
    cut(
      [
        [-0.32, 0],
        [-0.05, 0],
        [0, 0.17],
        [0.05, 0],
        [0.32, 0],
        [0.27, 0.42],
        [-0.27, 0.42]
      ],
      0.16,
      BIEL,
      '#ded6c8'
    )
  )
  gacie.box(0, 0.4, 0, 0.56, 0.07, 0.18, kolor, {bottom: true})
  const serce = cut(
    [
      [0, -0.055],
      [0.055, 0.01],
      [0.03, 0.05],
      [0, 0.02],
      [-0.03, 0.05],
      [-0.055, 0.01]
    ],
    0.17,
    kolor
  )
  for (const [x, y] of [
    [-0.18, 0.1],
    [0.18, 0.1],
    [-0.1, 0.27],
    [0.12, 0.29]
  ] as const)
    gacie.add(serce, x, y, 0)
  for (const x of [-0.38, 0.38]) s.box(x, top, -0.14, 0.03, 0.6, 0.03, T.drewno)
  s.tube(
    [
      [-0.38, top + 0.58, -0.14],
      [0, top + 0.53, -0.14],
      [0.38, top + 0.58, -0.14]
    ],
    0.01,
    BIEL,
    {sides: 4}
  )
  s.add(gacie, 0, top + 0.06, -0.14)
  for (const x of [-0.2, 0.2]) s.box(x, top + 0.49, -0.14, 0.025, 0.09, 0.05, T.drewnoJ)
  dummy(s, -0.32, 0.39, 0, kolor, true)
  bush(s, 0.34, 0.4, 0.07, v)
  return s
})

const przebieralnia = variants(2, (v, random) => {
  const s = new Shape()
  const [id, rama] = nth(
    [
      ['maska-dzik', '#7a3f8a'],
      ['maska-zebra', '#c8372d']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'PRZEBIERALNIA',
    wall: '#f0dca6',
    trim: rama,
    letters: '#ffe35a',
    goods: ['#7a4fa0', '#e8b93a', '#3f8a5a', '#e5822c'],
    size: 0.06,
    awning: [rama, '#ffe35a']
  })
  // Twarz pod maską została w środku, więc łeb stoi na ciemnej głowie manekina
  s.ico(0, top + 0.2, -0.19, 0.17, '#3a3446', {detail: 1})
  s.add(prop(id, {h: 0.64}), 0, top - 0.02, -0.14)
  dummy(s, 0.32, 0.39, 0, '#e8463a', true)
  s.ico(0.32, 0.31, 0.39, 0.03, '#e8463a')
  for (const [i, x] of [-0.38, -0.3, -0.22].entries())
    s.cylinder(x, 0, 0.4, 0.02, 0.05 + i * 0.02, nth(['#7a4fa0', '#e8b93a', '#3f8a5a'], i), {r2: 0.035, sides: 6})
  return s
})

/** Kamienica w garniturze: klapy, koszula, krawat i guziki to elewacja */
const garnitury = variants(3, (v, random) => {
  const s = new Shape()
  const [sukno, krawat] = nth(
    [
      ['#2b3350', '#c8372d'],
      ['#3a3a42', '#d9a93c'],
      ['#4a3a34', '#3f8a6a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25)
  const [w, h, d, z] = [0.84, 1.02, 0.66, -0.12]
  shell(s, 0, 0, z, w, h, d, sukno, shade(sukno, 0.94))
  const f = wallOf(0, z, w, d, 0)
  /** Płaski kawałek stroju przed elewacją, licem do ulicy */
  const wykroj = (points: readonly (readonly [number, number])[], out: number, color: string): void =>
    void s.add(cut(points, 0.03, color), 0, 0, f.z + out)
  // Koszula, klapy i krawat od szyi do parteru
  wykroj(
    [
      [0, 0.4],
      [0.24, 1.02],
      [-0.24, 1.02]
    ],
    0.012,
    BIEL
  )
  for (const m of [1, -1]) {
    const bok = (points: readonly (readonly [number, number])[]): (readonly [number, number])[] =>
      m > 0 ? [...points] : points.map(([x, y]) => [-x, y] as const).toReversed()
    wykroj(
      bok([
        [0, 0.36],
        [0.27, 0.76],
        [0.38, 0.8],
        [0.25, 1.02],
        [0.19, 1.02]
      ]),
      0.03,
      shade(sukno, 1.35)
    )
    wykroj(
      bok([
        [0.12, 0.87],
        [0.21, 1.04],
        [0.02, 1.04]
      ]),
      0.05,
      BIEL
    )
  }
  wykroj(
    [
      [0, 0.46],
      [0.075, 0.56],
      [0.035, 0.91],
      [0.06, 1.01],
      [-0.06, 1.01],
      [-0.035, 0.91],
      [-0.075, 0.56]
    ],
    0.065,
    krawat
  )
  // Poszetka
  wykroj(
    [
      [0.24, 0.62],
      [0.34, 0.62],
      [0.33, 0.69],
      [0.29, 0.66],
      [0.26, 0.71]
    ],
    0.02,
    krawat
  )
  shopfront(s, f, 0, 0, w - 0.08, 0.28, shade(sukno, 0.7), {door: 0.2, goods: [sukno, '#efe6d2', krawat]})
  sign(s, f, 'MIARA', 0, 0.335, 0.055, shade(sukno, 0.6), ZLOTO, {deep: 0.05, neon: 1, pad: 0.014})
  for (const k of [1, 3] as const) {
    const bok = wallOf(0, z, w, d, k)
    for (const a of spread(5, d - 0.1)) plate(s, bok, a, 0.02, 0.012, 0.98, shade(sukno, 1.45), 0.004)
    panes(s, bok, [-0.14, 0.14], [0.2, 0.62], 0.12, 0.22, random, {frame: BIEL})
  }
  door(s, wallOf(0, z, w, d, 2), 0, krawat, {step: false, pane: false})
  flatRoof(s, 0, h, z, w, d, shade(sukno, 0.8), {h: 0.05})
  s.add(prop('cyli-komis', {h: 0.36}), 0, h, z, 0.3)
  shine(s, 0, 0.4, 1.3, '#ffd6a0', 1)
  for (const x of [-0.38, 0.38]) thuja(s, x, 0.38, 0.28, v + 2)
  return s
})

const suknie = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, rama, but] = nth(
    [
      ['#f6e8ea', '#c06a86', '#c8372d'],
      ['#eef0ea', '#7f93a8', '#93bcd8'],
      ['#f3e9d6', '#a8863f', '#26232e']
    ] as const,
    v
  )
  const top = store(s, random, {
    text: 'SUKNIE',
    wall: mur,
    trim: rama,
    letters: BIEL,
    goods: [BIEL, '#f0c8d4', BIEL],
    size: 0.095,
    h: 0.6,
    awning: [rama, T.biel]
  })
  // Pantofelek Kopciuszka w rozmiarze dla kamienicy
  const p = part({gloss: 0.7})
  p.add(
    cut(
      [
        [-0.36, 0.56],
        [-0.33, 0.4],
        [-0.2, 0.34],
        [0, 0.17],
        [0.2, 0.02],
        [0.42, 0],
        [0.44, 0.03],
        [0.26, 0.14],
        [0.06, 0.25],
        [-0.1, 0.4],
        [-0.28, 0.52]
      ],
      0.17,
      but,
      shade(but, 0.85),
      {gloss: 0.7}
    )
  )
  p.tube(
    [
      [-0.31, 0.4, 0],
      [-0.3, 0.2, 0],
      [-0.27, 0, 0]
    ],
    0.045,
    shade(but, 0.8),
    {sides: 6, r2: 0.018}
  )
  p.ico(0.2, 0.19, 0, 0.055, ZLOTO)
  s.add(p, 0, top, -0.14, -0.35)
  dummy(s, -0.31, 0.39, 0, BIEL, true)
  dummy(s, 0.33, 0.39, 0, nth(['#c06a86', '#93bcd8', '#d9a93c'], v), true)
  for (const x of [-0.12, 0.12]) bush(s, x, 0.45, 0.04, v + 4, ['#f0a8bc', '#e07fa4'])
  return s
})

// --- Większe ---

/** Stragan z dwuspadowym dachem i stertą towaru */
function stall(s: Shape, x: number, z: number, color: string, seed: number, turn = 0): void {
  const t = part()
  for (const a of [-0.24, 0.24]) for (const b of [-0.18, 0.18]) t.box(a, 0, b, 0.016, 0.4, 0.016, T.stal)
  t.gable(0, 0.4, 0, 0.56, 0.12, 0.46, color, {along: 'x', wall: shade(color, 0.86)})
  for (let i = 0; i < 6; i++) t.box(-0.235 + i * 0.094, 0.36, 0.228, 0.094, 0.045, 0.01, i % 2 ? BIEL : color, {bottom: true})
  t.box(0, 0, 0.06, 0.46, 0.15, 0.24, '#b98f5a', {top: '#d5b07a'})
  for (let i = 0; i < 6; i++)
    t.box(-0.18 + (i % 3) * 0.18, 0.15, i > 2 ? 0 : 0.11, 0.13, 0.035 + (hash(seed, i) % 3) * 0.015, 0.08, nth(SZMATY, hash(seed, i, 2)))
  for (let i = 0; i < 4; i++)
    t.box(-0.18 + i * 0.12, 0.22, -0.17, 0.085, 0.14, 0.016, nth(SZMATY, hash(seed, i, 7)), {taper: 0.75, bottom: true})
  s.add(t, x, 0, z, turn)
}

const bazar = variants(2, v => {
  const s = new Shape()
  paving(s, 0, 0, 1.98, 1.98, 0.33, '#b5ac9c')
  const miejsca = [
    [-0.64, -0.66, 0],
    [0, -0.7, 0],
    [0.66, -0.66, 0],
    [-0.7, 0, Math.PI / 2],
    [0.72, 0.02, -Math.PI / 2],
    [-0.7, 0.66, Math.PI / 2]
  ] as const
  for (const [i, [x, z, turn]] of miejsca.entries())
    stall(s, x, z, nth(['#2f6fb0', '#c8372d', '#3f8a5a', '#d9a93c'], i + v), i + v * 7, turn)
  // Torba w kratę, do której zmieściłby się cały ten bazar
  const torba = part()
  const [h, w, d] = [0.62, 0.72, 0.36]
  const [a1, a2] = v ? ['#c8372d', '#2f6fb0'] : ['#2f6fb0', '#c8372d']
  torba.bevel(0, 0, 0, w, h, d, BIEL, {r: 0.04})
  for (const side of [0, 1, 2, 3] as const) {
    const sciana = wallOf(0, 0, w, d, side)
    const wide = side % 2 ? d : w
    for (const a of spread(side % 2 ? 2 : 4, wide - 0.1)) plate(torba, sciana, a, 0.03, 0.06, h - 0.06, a1, 0.008)
    for (const y of [0.1, 0.27, 0.44]) plate(torba, sciana, 0, y, wide - 0.05, 0.05, a2, 0.012)
  }
  for (const m of [-1, 1])
    torba.tube(
      [
        [-0.17, h - 0.02, m * 0.1],
        [-0.14, h + 0.18, m * 0.06],
        [0.14, h + 0.18, m * 0.06],
        [0.17, h - 0.02, m * 0.1]
      ],
      0.02,
      T.czern
    )
  torba.box(0, h, 0, w - 0.1, 0.012, 0.03, T.czern)
  s.add(torba, 0.02, 0, 0.12, 0.24, 1.05)
  heap(s, 0.62, 0, 0.72, 0.15, 0.14, v, 8)
  cena(s, 0.22, 0.86, 'TANIO', '#c8372d')
  figure(s, -0.16, 0.76, 0.24, '#b98a5c')
  s.add(prop('bere-antenka', {h: 0.07}), -0.16, 0.225, 0.76)
  table(s, 0.62, 0.42, '#c59a63')
  shine(s, 0, 0.2, 2, '#ffd6a0', 0.7)
  return s
})

const atelier = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, nic] = nth(
    [
      ['#efe6d8', '#c8372d'],
      ['#dfe4e6', '#7a4fa0']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.98, 1.98, 0.33, '#d6cfc0')
  const [w, h, d, z] = [1.6, 0.72, 1.12, -0.3]
  shell(s, 0, 0, z, w, h, d, mur, shade(mur, 0.94))
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, 0, 0, w - 0.16, 0.46, T.czern, {door: 0.26, goods: [BIEL, nic, '#efe6d2', T.czern]})
  sign(s, f, 'ATELIER IGŁA', 0, 0.585, 0.1, null, T.czern, {wide: w})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.32, 0, 0.32], [0.18], 0.2, 0.34, random, {frame: T.czern})
  door(s, wallOf(0, z, w, d, 2), 0, T.czern, {step: false})
  flatRoof(s, 0, h, z, w, d, T.czern, {h: 0.06})
  // Szpulka z nitką, która schodzi do igły wbitej w chodnik
  const top = h + 0.012
  const [sx, sz] = [-0.36, -0.36]
  s.look({season: 'odsniezany'})
  s.cylinder(sx, top, sz, 0.34, 0.07, T.drewnoJ, {sides: 16}).cylinder(sx, top + 0.62, sz, 0.34, 0.07, T.drewnoJ, {
    sides: 16,
    top: '#e2bd85'
  })
  for (let i = 0; i < 9; i++)
    s.cylinder(sx, top + 0.07 + i * 0.061, sz, 0.25 + (i % 2) * 0.014, 0.061, i % 2 ? nic : shade(nic, 1.14), {sides: 14})
  s.cylinder(sx, top + 0.69, sz, 0.09, 0.004, T.czern, {sides: 8})
  s.as({gloss: 0.95}, q => {
    beam(q, [0.78, 0, 0.72], [0.66, 1.02, 0.44], 0.085, 0.085, '#eef3f6')
    for (const m of [-1, 1]) beam(q, [0.66 + m * 0.025, 1, 0.44], [0.62 + m * 0.06, 1.36, 0.35], 0.045, 0.06, ZLOTO)
    beam(q, [0.53, 1.36, 0.35], [0.71, 1.36, 0.35], 0.06, 0.06, ZLOTO)
  })
  s.tube(
    [
      [sx + 0.24, top + 0.4, sz + 0.1],
      [0.2, 1.12, -0.02],
      [0.62, 1.2, 0.34],
      [0.86, 0.62, 0.5],
      [0.6, 0.03, 0.86],
      [0.1, 0.02, 0.78],
      [-0.1, 0.02, 0.92]
    ],
    0.018,
    nic
  )
  s.look()
  dummy(s, -0.62, 0.62, 0, nic, true)
  dummy(s, -0.36, 0.66, 0, T.czern, false)
  skylight(s, 0.4, top, -0.5, 0.36, 0.3)
  for (const x of [-0.86, 0.3]) thuja(s, x, 0.86, 0.32, v)
  shine(s, 0, 0.5, 2, '#fff0d0', 1)
  return s
})

/** Butik w torebce: ściany są ze skóry, a wchodzi się przez zatrzask */
const lujWita = variants(2, (v, random) => {
  const s = new Shape()
  const [skora, jasna] = nth(
    [
      ['#5a3a26', '#d9b36a'],
      ['#c06a86', '#f6e3c0']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.98, 1.98, 0.33, '#e6e0d2')
  s.look({season: 'odsniezany', gloss: 0.25})
  const [w, h, d, z] = [1.57, 1.08, 0.96, -0.22]
  s.bevel(0, 0.06, z, w, h, d, skora, {r: 0.12, top: shade(skora, 1.12)})
  s.box(0, 0, z, w - 0.1, 0.08, d - 0.1, ZLOTO)
  s.look({season: 'odsniezany', gloss: 0.85})
  for (const m of [-1, 1]) {
    s.box(m * (w / 2 - 0.06), 0.02, z, 0.16, 0.2, d + 0.03, ZLOTO)
    s.tube(
      [
        [-0.42, h + 0.08, z + m * 0.26],
        [-0.4, h + 0.5, z + m * 0.2],
        [-0.22, h + 0.74, z + m * 0.16],
        [0.22, h + 0.74, z + m * 0.16],
        [0.4, h + 0.5, z + m * 0.2],
        [0.42, h + 0.08, z + m * 0.26]
      ],
      0.05,
      jasna,
      {sides: 7}
    )
    for (const x of [-0.42, 0.42]) s.cylinder(x, h + 0.04, z + m * 0.26, 0.08, 0.1, ZLOTO, {sides: 8})
  }
  s.look()
  const f = wallOf(0, z, w, d, 0)
  // Klapa torebki i zatrzask nad wejściem
  slab(s, f, 0, 0.7, w - 0.2, 0.4, 0.05, shade(skora, 0.86), {bottom: true})
  neon(s, q => letters(q, f, 'LUJ WITĄ', 0, 0.94, 0.17, jasna, {out: 0.056, bold: 1.2}), 0.6)
  s.as({gloss: 0.95}, q => {
    slab(q, f, 0, 0.6, 0.26, 0.17, 0.09, ZLOTO, {bottom: true})
    plate(q, f, 0, 0.64, 0.05, 0.08, '#6b4a16', 0.092)
  })
  shopfront(s, f, 0, 0.06, 1.2, 0.48, ZLOTO, {door: 0.28, goods: [jasna, skora, ZLOTO]})
  for (const k of [1, 3] as const)
    for (const a of [-0.22, 0.22]) pane(s, wallOf(0, z, w, d, k), a, 0.34, 0.24, 0.36, random, {frame: ZLOTO, lit: 1})
  // Czerwony dywan, sznur i ochrona, która zna cenę każdego spojrzenia
  patch(s, 0, 0.62, 0.34, 0.7, '#b0282c', 2)
  for (const x of [-0.24, 0.24]) {
    for (const pz of [0.46, 0.9]) s.cylinder(x, 0, pz, 0.018, 0.2, ZLOTO, {sides: 6}).ico(x, 0.215, pz, 0.026, ZLOTO)
    s.tube(
      [
        [x, 0.19, 0.46],
        [x, 0.13, 0.68],
        [x, 0.19, 0.9]
      ],
      0.012,
      '#b0282c'
    )
  }
  figure(s, 0.44, 0.52, 0.3, '#3a3a42')
  for (const x of [-0.8, 0.8]) thuja(s, x, 0.62, 0.42, v)
  s.add(prop('wali-luj', {h: 0.26, turn: 0.4}), -0.52, 0, 0.6)
  shine(s, 0, 0.5, 2.2, '#ffdf9e', 1.3)
  return s
})

const outlet = variants(2, (v, random) => {
  const s = new Shape()
  paving(s, 0, 0, 2.98, 2.98, 0.42, '#d5cbb8')
  const domki = [T.roz, T.musztarda, T.blekit, T.szalwia, T.terakota, T.krem, T.lawenda, T.piasek] as const
  const napisy = ['MAJKI', 'PUMBA', 'LEWY S', 'DIZEL', 'ZARAZ', 'KAPA', 'BUTY', 'KLOPS'] as const
  // Uliczka małego miasteczka, w którym nikt nie mieszka, ale wszyscy mają promocję
  const dom = (x: number, z: number, turn: number, i: number): void => {
    const q = new Shape()
    const kolor = nth(domki, i + v * 3)
    const h = 0.62 + (hash(i, v) % 3) * 0.12
    shell(q, 0, 0, 0, 0.7, h, 0.62, kolor, shade(kolor, 0.94))
    const f = wallOf(0, 0, 0.7, 0.62, 0)
    shopfront(q, f, 0, 0, 0.6, 0.32, T.biel, {door: 0.18, goods: ['#c8372d', '#efe6d2', '#2f6fb0']})
    sign(q, f, nth(napisy, i + v), 0, 0.42, 0.07, shade(kolor, 0.6), BIEL, {neon: 1, deep: 0.03, pad: 0.014})
    for (const a of [-0.17, 0.17]) pane(q, f, a, h - 0.13, 0.12, 0.1, random, {frame: T.biel})
    q.gable(0, h, 0, 0.72, 0.24, 0.66, nth(['#b8613f', '#6a7482', '#8d9c76'], i), {along: i % 2 ? 'z' : 'x', wall: kolor})
    s.add(q, x, 0, z, turn)
  }
  for (let i = 0; i < 4; i++) dom(-1.1 + i * 0.735, -1.14, 0, i)
  for (let i = 0; i < 2; i++) {
    dom(-1.15, -0.38 + i * 0.735, Math.PI / 2, i + 4)
    dom(1.15, -0.38 + i * 0.735, -Math.PI / 2, i + 6)
  }
  // Nożyczki tną cenę na pół, a potem jeszcze raz
  const noz = part({gloss: 0.7})
  for (const m of [-1, 1]) {
    beam(noz, [0, 0.5, m * 0.02], [m * 0.24, 1.34, m * 0.02], 0.03, 0.13, '#cfd6dc', {tip: 0.25})
    beam(noz, [0, 0.52, m * 0.02], [-m * 0.13, 0.28, m * 0.02], 0.03, 0.07, '#e8463a')
    noz.tube(
      Array.from({length: 11}, (_, i): Vec => {
        const a = (i / 10) * Math.PI * 2
        return [-m * 0.2 + Math.cos(a) * 0.13, 0.17 + Math.sin(a) * 0.15, m * 0.02]
      }),
      0.036,
      '#e8463a'
    )
  }
  noz.ico(0, 0.52, 0.04, 0.04, '#8b94a1')
  s.cylinder(0, 0, 0.02, 0.42, 0.08, '#b9b3a8', {sides: 14, top: '#d0cabd'})
  s.add(noz, 0, 0.08, 0.02, 0.3, 1.05)
  for (const [x, z] of [
    [-0.55, 0.62],
    [0.55, 0.62],
    [-0.5, -0.42],
    [0.5, -0.42]
  ] as const) {
    tree(s, x, z, 0.5, v + Math.round(x * 4))
    s.cylinder(x, 0, z, 0.1, 0.05, T.drewno, {sides: 8})
  }
  cena(s, 0, 0.62, '-70%', '#e8463a')
  bench(s, 0, 0.82, Math.PI)
  for (const x of [-0.34, 0.34]) globe(s, x, 0.96, 0.5)
  // Parking, na którym zostało miejsce tylko dla pustych bagażników
  patch(s, 0, 1.2, 2.9, 0.42, T.asfalt, 2)
  for (let i = 0; i < 6; i++) if ((i + v) % 3) parked(s, -1.15 + i * 0.46, 1.2, Math.PI / 2, i + v * 2, 0.6)
  roofSign(s, 0, 0.94, -1.14, 'OUTLET', 0.24, '#ffe35a', {board: '#c8372d'})
  shine(s, 0, 0.2, 3, '#ffd6a0', 0.9)
  return s
})

const centrum = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, pas] = nth(
    [
      ['#e4e2dc', '#c8372d'],
      ['#d9dfe2', '#7a4fa0']
    ] as const,
    v
  )
  paving(s, 0, 0, 3.98, 3.98, 0.5, '#c9c4b8')
  const [w, h, d, z] = [3.5, 1.1, 2.5, -0.55]
  shell(s, 0, 0, z, w, h, d, mur, shade(mur, 0.95))
  const f = wallOf(0, z, w, d, 0)
  for (const x of [-1.18, 1.18]) shopfront(s, f, x, 0, 1, 0.46, T.czern, {goods: ['#c8372d', '#efe6d2', '#2f6fb0', '#e8b93a']})
  slab(s, f, 0, 0.6, w + 0.04, 0.16, 0.05, pas, {bottom: true})
  for (const [i, t] of ['MAJKI', 'ZARAZ', 'LEWY S', 'KIOSK'].entries())
    sign(s, f, t, [-1.42, -0.88, 0.88, 1.42][i]!, 0.92, 0.09, nth(['#26232e', '#a5382f', '#1d3157', '#2f8a5c'], i), BIEL, {
      neon: 1,
      deep: 0.05
    })
  for (const k of [1, 2, 3] as const) {
    const bok = wallOf(0, z, w, d, k)
    const wide = k === 2 ? w : d
    slab(s, bok, 0, 0.6, wide + 0.04, 0.16, 0.05, pas, {bottom: true})
    panes(s, bok, spread(k === 2 ? 6 : 4, wide - 0.5), [0.14], 0.34, 0.34, random, {frame: T.stal})
  }
  // Wejście pod szklanym łukiem
  s.box(0, 0, f.z + 0.12, 1.02, 1.32, 0.3, '#cfd5d8', {top: '#aeb6ba'})
  const szklo = wall(0, f.z + 0.27, 0)
  glass(s, q => plate(q, szklo, 0, 0.02, 0.86, 1.1, T.szyba, 0.008, 1))
  for (const x of [-0.29, 0, 0.29]) plate(s, szklo, x, 0.02, 0.022, 1.1, T.biel, 0.014)
  plate(s, szklo, 0, 0.46, 0.86, 0.03, T.biel, 0.016)
  sign(s, szklo, 'GALAKTYKA', 0, 1.22, 0.11, pas, '#ffe9a8', {neon: 1, deep: 0.05, wide: 1.06})
  flatRoof(s, 0, h, z, w, d, shade(mur, 0.8), {h: 0.08})
  const top = h + 0.012
  // Szklana kopuła nad fontanną i ruchomymi schodami
  const [kx, kz] = [-0.75, z - 0.1]
  s.cylinder(kx, top, kz, 0.78, 0.14, T.biel, {sides: 16})
  glass(s, q =>
    q.lathe(
      kx,
      top + 0.14,
      kz,
      [
        [0.74, 0],
        [0.68, 0.22],
        [0.5, 0.42],
        [0.24, 0.54],
        [0, 0.57]
      ],
      ['#7fb0c8', '#93c2d6', '#a9d3e2', '#c4e4ee'],
      14
    )
  )
  const zebro = [
    [0.75, 0],
    [0.69, 0.22],
    [0.51, 0.43],
    [0.02, 0.585]
  ] as const
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    s.tube(
      zebro.map(([r, y]): Vec => [kx + Math.cos(a) * r, top + 0.14 + y, kz + Math.sin(a) * r]),
      0.014,
      T.biel,
      {sides: 3}
    )
  }
  // Torba na zakupy, większa niż rozsądek
  const torba = part()
  torba.box(0, 0, 0, 0.84, 0.86, 0.48, pas, {top: '#3a3446'})
  for (const side of [0, 2] as const) {
    const sciana = wallOf(0, 0, 0.84, 0.48, side)
    plate(torba, sciana, 0, 0.2, 0.46, 0.46, BIEL, 0.008)
    letters(torba, sciana, '%', 0, 0.43, 0.28, pas, {out: 0.014, bold: 1.3})
    const m = side ? -1 : 1
    torba.tube(
      [
        [-0.18, 0.8, m * 0.25],
        [-0.15, 1.14, m * 0.2],
        [0.15, 1.14, m * 0.2],
        [0.18, 0.8, m * 0.25]
      ],
      0.022,
      BIEL
    )
  }
  torba.add(prop('tshirt', {h: 0.36}), -0.14, 0.72, 0)
  torba.add(prop('skar-paski', {h: 0.34, one: true}), 0.26, 0.76, 0)
  s.add(torba, 0.95, top, z + 0.12, 0.35)
  for (const x of [0.95, 1.35]) ac(s, x, top, z - 0.85, 0.24)
  clutter(s, 0.2, top, z - 0.9, 0.5, 0.4, random, 0.4)
  // Parking i zieleń, której starczyło na zdjęcia dla inwestora
  patch(s, 0, 1.57, 3.9, 0.66, T.asfalt, 2)
  for (let i = 0; i < 8; i++) {
    patch(s, -1.5 + i * 0.5, 1.57, 0.02, 0.5, T.biel, 3)
    if ((i * 3 + v) % 4) parked(s, -1.75 + i * 0.5, 1.57, Math.PI / 2, i * 2 + v, 0.72)
  }
  for (const x of [-1.6, -0.95, 0.95, 1.6]) {
    lawn(s, x, 1.1, 0.36, 0.22)
    tree(s, x, 1.1, 0.46, Math.round(x * 5) + v)
  }
  flagpole(s, -0.64, 1.14, 1.1, 0, [BIEL, pas])
  bin(s, 0.64, 1.14)
  shine(s, 0, 1, 3.4, '#ffe2b0', 1.2)
  return s
})

export const MODELE_MODA: Record<string, (seed: number) => Shape> = {
  ciucholand,
  'na-wage': naWage,
  skarpeciarnia,
  klapkownia,
  bazar,
  militaria,
  berety,
  sieciowka,
  przebieralnia,
  'sport-kanapa': sportKanapa,
  bielizna,
  garnitury,
  suknie,
  atelier,
  outlet,
  'luj-wita': lujWita,
  'centrum-handlowe': centrum
}
