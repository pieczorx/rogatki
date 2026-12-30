import {type Goods, GOODS, type Vehicle} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {graffiti} from './coaches.ts'
import {flatEnd, Hull, type Profile} from './hull.ts'
import {tag, write} from './letters.ts'
import {decorate, has, paintLook, type Part, skinOf, trims} from './livery.ts'
import {
  against,
  arch,
  beam,
  bogie,
  both,
  buffers,
  circle,
  cooler,
  DARK,
  drum,
  flag,
  flat,
  type Frame,
  frame,
  FRAME,
  GOLD,
  headlight,
  IRON,
  ladder,
  lumps,
  pane,
  pedestal,
  place,
  RED,
  rim,
  slat,
  STEEL,
  turned,
  wire
} from './parts.ts'
import {LV} from './profiles.ts'

const FLOOR = 0.17
const long = (p: Part): boolean => p.h >= 0.6

/** Ostoja: belki, zastrzały, wózki albo osie w widłach, zderzaki, sprzęg i drabinka manewrowego */
function chassis(s: Bryla, p: Part, color: string): void {
  const l = p.h - 0.055
  for (const end of [1, -1] as const) {
    s.bevel(end * (l - 0.012), 0.1, 0, 0.032, 0.082, 0.46, shade(color, 0.72), {r: 0.008, bottom: true})
    if (p.n === 1 || (end > 0 ? p.i === 0 : p.i === p.n - 1)) {
      buffers(s, end * p.h, end, {y: 0.14, z: 0.16, reach: 0.06})
      headlight(s, [end * (l + 0.004), 0.14, 0.212], [end, 0, 0], 0.014, end, {red: true, rim: DARK, n: 6})
    } else s.box(end * (p.h - 0.03), 0.11, 0, 0.06, 0.04, 0.05, FRAME, {bottom: true})
  }
  // Dwuteowniki: stopka na dole i na górze, w środku cień
  both(side => {
    s.box(0, 0.118, side * 0.185, 2 * l - 0.03, 0.046, 0.012, shade(FRAME, 0.85))
    s.box(0, 0.112, side * 0.19, 2 * l - 0.03, 0.009, 0.034, FRAME, {top: shade(FRAME, 1.4), bottom: true})
    s.box(0, 0.16, side * 0.19, 2 * l - 0.03, 0.01, 0.034, FRAME, {bottom: true})
  })
  s.box(0, 0.12, 0, 2 * l - 0.03, 0.035, 0.24, '#2b2d34', {bottom: true})
  if (long(p)) {
    for (const x of [p.h - 0.27, 0.27 - p.h]) bogie(s, x, {base: 0.19, r: 0.062, color: '#5a4a42', tread: '#b7bdc6'})
    // Cylinder hamulcowy, zbiornik i cięgła
    s.barrel(0.03, 0.082, 0.1, 0.032, 0.14, '#5d636d', {sides: 7, cap: '#7d838d'})
    s.box(-0.13, 0.05, -0.12, 0.1, 0.06, 0.08, '#4a4e57', {bottom: true})
    s.drobne(() => {
      beam(s, [-p.h + 0.36, 0.09, 0], [p.h - 0.36, 0.09, 0], 0.012, IRON)
      // Kratownica ze ściągu
      both(side =>
        wire(
          s,
          [
            [-p.h + 0.42, 0.112, side * 0.19],
            [-0.12, 0.066, side * 0.19],
            [0.12, 0.066, side * 0.19],
            [p.h - 0.42, 0.112, side * 0.19]
          ],
          0.012,
          IRON
        )
      )
    })
  } else {
    for (const x of [p.h - 0.27, 0.27 - p.h]) pedestal(s, x, {r: 0.07, top: 0.125, n: 11, face: '#6d737e', tread: '#c4c9d1'})
    s.barrel(0, 0.08, 0.06, 0.03, 0.12, '#5d636d', {sides: 7, cap: '#7d838d'})
    s.drobne(() =>
      both(side =>
        wire(
          s,
          [
            [-0.17, 0.112, side * 0.19],
            [-0.05, 0.062, side * 0.19],
            [0.05, 0.062, side * 0.19],
            [0.17, 0.112, side * 0.19]
          ],
          0.012,
          IRON
        )
      )
    )
  }
  // Hamulec ręczny: dźwignia z czerwoną gałką i stopień w rogu
  s.drobne(() =>
    both(side => {
      beam(s, [0.08, 0.105, side * 0.212], [-0.1, 0.09, side * 0.212], 0.01, '#d9dde2')
      s.box(-0.1, 0.082, side * 0.212, 0.018, 0.016, 0.016, RED, {bottom: true})
      s.box(side * (l - 0.05), 0.052, side * 0.212, 0.07, 0.008, 0.04, '#5b6069', {top: '#9aa1ab', bottom: true})
      for (const k of [-0.03, 0.03]) s.box(side * (l - 0.05) + k, 0.055, side * 0.205, 0.008, 0.06, 0.01, IRON)
    })
  )
}

/** Tabliczka z danymi, bo bez niej wagon nie istnieje */
function dataPlate(s: Bryla, x: number, y: number, z: number, back: string): void {
  s.drobne(() =>
    both(side => {
      const f = frame([x * side, y, side * z], [0, 0, side])
      pane(s, f, 0, 0, 0.1, 0.05, shade(back, 0.55), 0.001)
      for (const [i, w] of [0.075, 0.055, 0.066].entries()) pane(s, f, (w - 0.08) / 2, 0.014 - i * 0.014, w, 0.005, '#f4f1e8', 0.0025)
    })
  )
}

/** Ściana z grubością: zewnętrzna, wewnętrzna i górny brzeg */
function sideWall(
  s: Bryla,
  x0: number,
  x1: number,
  z: number,
  y0: number,
  y1: number,
  color: string,
  inside: string,
  edge: string,
  lean = 0
): void {
  const t = 0.018
  both(side => {
    const o0: Vec = [x0, y0, side * (z - lean)]
    const o1: Vec = [x1, y0, side * (z - lean)]
    const o2: Vec = [x1, y1, side * z]
    const o3: Vec = [x0, y1, side * z]
    const i = (v: Vec): Vec => [v[0], v[1], v[2] - side * t]
    if (side > 0) s.quad(o0, o1, o2, o3, color).quad(i(o1), i(o0), i(o3), i(o2), inside).quad(o3, o2, i(o2), i(o3), edge)
    else s.quad(o1, o0, o3, o2, color).quad(i(o0), i(o1), i(o2), i(o3), inside).quad(o2, o3, i(o3), i(o2), edge)
  })
}

function endWall(s: Bryla, x: number, z: number, y0: number, y1: number, color: string, inside: string, edge: string, slope = 0): void {
  const t = 0.018
  for (const end of [1, -1]) {
    const top = end * x
    const low = end * (x - slope)
    const o: Vec[] = [
      [low, y0, z],
      [low, y0, -z],
      [top, y1, -z],
      [top, y1, z]
    ]
    const i = o.map((v): Vec => [v[0] - end * t, v[1], v[2]])
    if (end > 0) s.quad(o[0]!, o[1]!, o[2]!, o[3]!, color).quad(i[1]!, i[0]!, i[3]!, i[2]!, inside).quad(o[3]!, o[2]!, i[2]!, i[3]!, edge)
    else s.quad(o[1]!, o[0]!, o[3]!, o[2]!, color).quad(i[0]!, i[1]!, i[2]!, i[3]!, inside).quad(o[2]!, o[3]!, i[3]!, i[2]!, edge)
  }
}

interface Tub {
  /** Połowa długości i szerokości wnętrza u góry */
  x: number
  z: number
  y0: number
  y1: number
  slope: number
}

function tubOf(v: Vehicle): Tub {
  const h = v.look.length / 2
  if (v.id === 'towarowy-dumpcar') return {x: h - 0.09, z: 0.235, y0: 0.25, y1: 0.47, slope: 0}
  return v.look.nose === 'skosny'
    ? {x: h - 0.07, z: 0.24, y0: 0.26, y1: 0.58, slope: 0.2}
    : {x: h - 0.07, z: 0.24, y0: FLOOR, y1: h < 0.6 ? 0.44 : 0.5, slope: 0}
}

/** Węglarka, lej i wywrotka: z góry widać puste, ciemne wnętrze */
export function openWagon(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.3})
  const {c, look, v} = p
  chassis(s, p, c.body)
  const t = tubOf(v)
  const inside = shade(c.body, 0.55)
  const edge = look.pattern === 'gladki' ? shade(c.body, 1.35) : c.accent
  const dump = v.id === 'towarowy-dumpcar'
  sideWall(s, -t.x, t.x, t.z, t.y0, t.y1, c.body, inside, edge, t.slope ? 0.02 : 0)
  endWall(s, t.x, t.z, t.y0, t.y1, shade(c.body, 0.92), shade(inside, 0.85), edge, t.slope)
  s.quad([-t.x, t.y0 + 0.02, t.z], [t.x, t.y0 + 0.02, t.z], [t.x, t.y0 + 0.02, -t.z], [-t.x, t.y0 + 0.02, -t.z], '#39322e')
  // Okap górnej krawędzi: gruba rura, która trzyma ścianę
  both(side => s.box(0, t.y1 - 0.012, side * (t.z + 0.004), 2 * t.x + 0.01, 0.022, 0.024, edge, {top: shade(edge, 1.2), bottom: true}))
  for (const end of [1, -1])
    s.box(end * (t.x + 0.002), t.y1 - 0.012, 0, 0.024, 0.022, t.z * 2 + 0.03, edge, {top: shade(edge, 1.2), bottom: true})
  const z = t.z + 0.0035
  const strip = (x0: number, x1: number, y0: number, y1: number, color: string): void => {
    both(side => pane(s, frame([(x0 + x1) / 2, (y0 + y1) / 2, side * z], [0, 0, side]), 0, 0, x1 - x0, y1 - y0, color))
  }
  if (t.slope) {
    // Lej: siodło w środku i klapy wysypowe na dole z zawiasami
    s.gable(0, t.y0 + 0.02, 0, (t.x - t.slope) * 1.5, 0.12, 0.16, shade(c.body, 0.75))
    s.box(0, 0.125, 0, (t.x - t.slope) * 1.7, 0.14, 0.3, shade(c.body, 0.8), {bottom: true})
    both(side => {
      const l = t.x - t.slope
      const f = frame([0, 0.21, side * 0.217], [0, -0.035, side * 0.14])
      const flap = look.pattern === 'dol' ? c.accent : shade(c.body, 1.2)
      for (const k of [-0.5, 0.5]) {
        pane(s, f, k * l, 0, l * 0.96, 0.14, flap, 0.004)
        s.drobne(() => {
          rim(s, f, k * l, 0, l * 0.9, 0.12, 0.007, 0.012, shade(flap, 0.8))
          for (const e of [-0.3, 0.3]) slat(s, f, k * l + e * l, 0.02, 0.014, 0.14, 0.018, IRON)
        })
      }
      beam(s, [-l, 0.16, side * 0.226], [l, 0.16, side * 0.226], 0.016, STEEL)
    })
    // Skośne szczyty podparte słupkami, a na jednym pomost z poręczą
    for (const end of [1, -1])
      for (const side of [1, -1])
        beam(s, [end * (t.x - 0.01), 0.17, side * 0.2], [end * (t.x - 0.01), t.y1 - 0.02, side * 0.2], 0.022, shade(c.body, 1.2), 4)
    ladder(s, t.x - 0.05, 0.16, t.y1, 0.243, 0.243, '#d9dde2', 0.06)
  }
  if (look.pattern === 'dol' && !t.slope) strip(-t.x, t.x, t.y0, t.y0 + 0.13, c.accent)
  if (look.pattern === 'pas') strip(-t.x + 0.02, t.x - 0.02, t.y1 - 0.085, t.y1 - 0.045, c.accent)
  if (dump) {
    // Skośne pasy ostrzegawcze i siłowniki, które przechylają skrzynię
    for (let i = 0; i < 5; i++) {
      const x = -t.x + 0.06 + i * ((2 * t.x - 0.12) / 5)
      s.quad([x, t.y0 + 0.02, z], [x + 0.07, t.y0 + 0.02, z], [x + 0.13, t.y1 - 0.02, z], [x + 0.06, t.y1 - 0.02, z], c.accent)
      s.quad([x + 0.07, t.y0 + 0.02, -z], [x, t.y0 + 0.02, -z], [x + 0.06, t.y1 - 0.02, -z], [x + 0.13, t.y1 - 0.02, -z], c.accent)
    }
    both(side => {
      for (const x of [-0.28, 0.28]) {
        beam(s, [x, 0.13, side * 0.12], [x, 0.2, side * 0.165], 0.052, '#33363e', 6)
        s.as({gloss: 0.8}, () => beam(s, [x, 0.19, side * 0.16], [x, 0.27, side * 0.2], 0.03, '#dfe4ea', 6))
      }
      s.drobne(() =>
        wire(
          s,
          [
            [-0.28, 0.17, side * 0.17],
            [-0.1, 0.15, side * 0.2],
            [0.1, 0.155, side * 0.2],
            [0.28, 0.17, side * 0.17]
          ],
          0.013,
          '#1d1f24'
        )
      )
    })
    s.box(0, 0.16, 0, 1, 0.06, 0.2, FRAME)
  }
  // Żebra: ceowniki z cieniem w środku; między nimi drzwi na zawiasach
  const count = dump ? 6 : long(p) ? 9 : 6
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * 2 * (t.x - (t.slope ? 0.1 : 0.02))
    const y0 = t.slope ? t.y0 + 0.08 : t.y0
    const paint = shade(c.body, i % 3 === 1 ? 1.34 : 1.2)
    both(side => s.box(x, y0, side * (t.z + 0.008), 0.026, t.y1 - y0 - 0.012, 0.02, paint, {taperZ: 1, taper: 1}))
  }
  if (!t.slope && !dump) {
    s.drobne(() => {
      for (const x of long(p) ? [-t.x * 0.5, t.x * 0.5] : [0]) {
        both(side => {
          const f = frame([x, t.y0 + 0.12, side * z], [0, 0, side])
          pane(s, f, 0, 0, 0.19, 0.22, shade(c.body, 0.86), 0.001)
          rim(s, f, 0, 0, 0.19, 0.22, 0.008, 0.01, shade(c.body, 1.15))
          slat(s, f, 0, 0, 0.008, 0.21, 0.008, shade(c.body, 1.2))
          for (const e of [-0.07, 0.07]) for (const q of [-0.07, 0.07]) pane(s, f, e, q, 0.03, 0.012, IRON, 0.006)
        })
      }
      // Zacieki rdzy
      for (let i = 0; i < 6; i++) {
        const h = hash(v.price, i, 9)
        const x = ((h & 255) / 255 - 0.5) * 1.8 * t.x
        const f = frame([x, t.y1 - 0.03, (i % 2 ? 1 : -1) * z], [0, 0, i % 2 ? 1 : -1])
        const w = 0.02 + ((h >>> 8) & 15) / 900
        flat(
          s,
          f,
          [
            [-w, 0],
            [w * 0.2, -0.06 - ((h >>> 12) & 31) / 400],
            [w, 0]
          ],
          '#8a4a26',
          0.0012
        )
      }
    })
    dataPlate(s, t.x - 0.13, t.y0 + 0.07, z, c.body)
    ladder(s, -t.x + 0.05, 0.1, t.y1, 0.25, 0.25, '#d9dde2', 0.05)
  }
  if (has(p, 'graffiti'))
    s.drobne(() => both(side => tag(s, frame([-0.08 * side, 0.33, side * (t.z + 0.0195)], [0, 0, side]), side > 0 ? 1 : 3, 0.15, 0)))
  return s
}

const KRYTY: Profile = [
  [0.232, 0.15],
  [0.24, 0.17],
  [0.24, 0.34],
  [0.24, 0.45],
  [0.24, 0.49],
  [0.17, 0.575],
  [0, 0.605]
]
const PIEROG: Profile = [
  [0.2, 0.15],
  [0.24, 0.19],
  [0.25, 0.33],
  [0.235, 0.44],
  [0.205, 0.51],
  [0.12, 0.59],
  [0, 0.615]
]

/** Drewniany kryty: każda deska osobno, w kilku brązach, a dach to szary łuk z okapem */
function plankWagon(p: Part): Bryla {
  const s = new Bryla()
  s.look({gloss: 0.08, season: 'czysty'})
  const {c, v} = p
  chassis(s, p, '#6e2f28')
  const end = p.h - 0.075
  const half = 0.222
  const y0 = FLOOR
  const y1 = 0.475
  const tones = [c.body, shade(c.body, 1.16), shade(c.body, 0.86), shade(c.body, 1.3), shade(c.body, 1.05), shade(c.body, 0.94)]
  const tone = (i: number, k: number): string => tones[hash(v.price, i, k) % tones.length]!
  s.box(0, y0 - 0.012, 0, 2 * end + 0.03, 0.03, 2 * half + 0.03, shade(c.accent, 0.9), {top: '#3a2a20', bottom: true})
  s.box(0, y0, 0, 2 * end - 0.02, y1 - y0, 2 * half - 0.016, shade(c.accent, 0.7))
  // Deski burt: na przemian minimalnie wysunięte, więc szpary rysuje światło
  const n = Math.round((2 * end) / 0.056)
  const w = (2 * end) / n
  const gate = 0.17
  both(side => {
    for (let i = 0; i < n; i++) {
      const x = -end + w * (i + 0.5)
      if (Math.abs(x) < gate - 0.01) continue
      const out = 0.004 + (hash(i, side, v.price) % 3) * 0.0022
      s.box(x, y0 + 0.004, side * half, w * 0.93, y1 - y0 - 0.004, out * 2, tone(i, side), {taper: 1})
    }
  })
  for (const e of [1, -1]) {
    const m = 8
    const d = (2 * half) / m
    for (let i = 0; i < m; i++) {
      const z = -half + d * (i + 0.5)
      s.box(e * end, y0 + 0.004, z, 0.012, y1 - y0 + 0.075 * (1 - (z / half) ** 2), d * 0.93, tone(i, e + 5))
    }
    // Rama szczytu i zastrzał
    s.drobne(() => {
      for (const z of [-half + 0.012, half - 0.012]) s.box(e * (end + 0.008), y0, z, 0.014, y1 - y0, 0.026, c.accent)
      beam(s, [e * (end + 0.012), y0 + 0.02, -half + 0.03], [e * (end + 0.012), y1 - 0.01, half - 0.03], 0.022, c.accent, 4)
    })
  }
  // Słupki, pasy i zastrzały z ciemnego drewna
  both(side => {
    const z = side * (half + 0.009)
    for (const x of [-end + 0.014, -gate - 0.014, gate + 0.014, end - 0.014])
      s.box(x, y0, z, 0.028, y1 - y0, 0.016, c.accent, {top: shade(c.accent, 1.2)})
    s.box(0, y0, z, 2 * end, 0.026, 0.018, shade(c.accent, 1.1), {top: shade(c.accent, 1.4)})
    s.box(0, y1 - 0.026, z, 2 * end, 0.026, 0.018, shade(c.accent, 1.1), {bottom: true})
    for (const e of [1, -1]) beam(s, [e * (end - 0.03), y0 + 0.03, z], [e * (gate + 0.03), y1 - 0.03, z], 0.024, c.accent, 4)
  })
  // Drzwi: uchylone, a w szparze ciemno
  both(side => {
    const z = side * (half + 0.012)
    const slide = 0.03
    pane(s, frame([0, (y0 + y1) / 2, side * (half - 0.006)], [0, 0, side]), 0, 0, 2 * gate, y1 - y0, '#1f1814', 0.001)
    const f = frame([slide, (y0 + y1) / 2, z], [0, 0, side])
    const planks = 6
    for (let i = 0; i < planks; i++) {
      const x = slide - gate + 0.012 + ((2 * gate - 0.024) * (i + 0.5)) / planks
      s.box(x, y0 + 0.012, z, ((2 * gate - 0.024) / planks) * 0.94, y1 - y0 - 0.03, 0.01, tone(i + 40, side))
    }
    for (const b of [-0.105, 0.105]) slat(s, f, 0, b, 2 * gate - 0.03, 0.022, 0.014, IRON)
    s.drobne(() => {
      beam(s, place(f, -gate + 0.03, -0.095, 0.012), place(f, gate - 0.03, 0.095, 0.012), 0.02, IRON, 4)
      slat(s, f, gate - 0.045, 0, 0.012, 0.06, 0.02, STEEL)
    })
    // Szyna, po której jeżdżą
    s.box(0.07, y1 - 0.004, side * (half + 0.02), 0.56, 0.014, 0.016, '#3a3d45', {bottom: true, top: '#6d737e'})
  })
  // Kratki pod dachem
  s.drobne(() =>
    both(side => {
      for (const x of [-end * 0.66, end * 0.66]) {
        const f = frame([x, y1 - 0.075, side * (half + 0.009)], [0, 0, side])
        pane(s, f, 0, 0, 0.11, 0.055, '#1f1814', 0.001)
        rim(s, f, 0, 0, 0.11, 0.055, 0.008, 0.01, c.accent)
        for (const k of [-0.03, 0, 0.03]) slat(s, f, k, 0, 0.008, 0.055, 0.008, STEEL)
      }
    })
  )
  dataPlate(s, end - 0.1, y0 + 0.05, half + 0.018, c.body)
  s.as({season: 'odsniezany', gloss: 0.12}, () => {
    arch(s, -end - 0.03, end + 0.03, y1, half + 0.036, 0.108, c.roof, {n: 8, t: 0.02, edge: shade(c.roof, 1.25)})
    s.drobne(() => {
      // Zakładki papy na dachu
      for (const k of [-0.66, -0.33, 0, 0.33, 0.66])
        arch(s, k * end - 0.008, k * end + 0.008, y1 + 0.004, half + 0.037, 0.109, shade(c.roof, 0.85), {n: 8, t: 0.012})
    })
  })
  ladder(s, -end + 0.07, 0.06, y1, half + 0.026, half + 0.026, '#c4c9d1', 0.05)
  return s
}

/** Wagon kryty: szafa z odsuwanymi drzwiami; chłodnia, zbożowiec i pierogowóz to jego kuzyni */
export function boxWagon(p: Part): Bryla {
  const {c, look, v} = p
  if (look.pattern === 'gladki') return plankWagon(p)
  const s = new Bryla()
  paintLook(s)
  chassis(s, p, c.body)
  const pierogi = v.id === 'towarowy-pierogi'
  const grain = v.id === 'towarowy-zboze'
  const end = p.h - 0.07
  const hull = new Hull(s, pierogi ? PIEROG : KRYTY, LV, -end, end, flatEnd(7), flatEnd(7))
  hull.skin(skinOf(p, hull, {skirt: shade(c.body, 0.75)}))
  decorate(p, hull)
  trims(hull, c.roof, shade(c.body, 0.6))
  if (grain) {
    // Zbożowiec: leje pod spodem, pomost i klapy na dachu
    for (const x of [-0.4, 0, 0.4]) {
      s.cylinder(x, 0.598, -0.07, 0.07, 0.03, shade(c.roof, 0.9), {sides: 8, top: shade(c.roof, 1.2)})
      s.drobne(() => s.box(x, 0.628, -0.07, 0.15, 0.01, 0.016, STEEL))
      s.lathe(
        x,
        0.05,
        0,
        [
          [0.05, 0],
          [0.06, 0.03],
          [0.17, 0.12]
        ],
        [IRON, shade(c.accent, 0.8)],
        4,
        Math.PI / 4
      )
    }
    s.box(0, 0.612, 0.075, 2 * end - 0.06, 0.012, 0.07, FRAME, {top: '#8b919b', bottom: true})
    s.drobne(() => {
      for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) beam(s, [x, 0.6, 0.12], [x, 0.69, 0.12], 0.01, '#f2c41c')
      beam(s, [-0.62, 0.69, 0.12], [0.62, 0.69, 0.12], 0.011, '#f2c41c')
    })
    const count = 11
    for (let i = 0; i < count; i++) {
      const x = -end + (2 * end * (i + 0.5)) / count
      both(side => slat(s, hull.onSide(x, 2.4, side), 0, -0.02, 0.018, 0.2, 0.012, shade(c.body, 1.12)))
    }
    // Snop na burcie
    s.drobne(() =>
      both(side => {
        const f = hull.onSide(0.55, 1.5, side)
        for (const k of [-2, -1, 0, 1, 2]) {
          beam(s, place(f, k * 0.004, -0.06, 0.016), place(f, k * 0.019, 0.05, 0.016), 0.008, '#ffd45a')
          flat(
            s,
            f,
            [
              [k * 0.019 - 0.009, 0.045],
              [k * 0.021 + 0.009, 0.045],
              [k * 0.025, 0.085]
            ],
            '#ffe08a',
            0.018
          )
        }
      })
    )
  } else if (!pierogi) {
    // Chłodnia: gładkie panele, grube drzwi z zawiasami jak w lodówce
    for (let i = 1; i < 8; i++) {
      const x = -end + (2 * end * i) / 8
      if (Math.abs(x) > 0.2) both(side => slat(s, hull.onSide(x, 2.4, side), 0, -0.02, 0.012, 0.26, 0.008, shade(c.body, 0.86)))
    }
    both(side => {
      const f = hull.onSide(0, 2.05, side)
      for (const e of [-1, 1]) {
        pane(s, f, e * 0.082, 0, 0.155, 0.27, '#ffffff', 0.012)
        rim(s, f, e * 0.082, 0, 0.14, 0.25, 0.01, 0.018, '#dfe6ea')
        s.drobne(() => {
          for (const b of [-0.09, 0.09]) slat(s, f, e * 0.15, b, 0.05, 0.016, 0.022, STEEL)
          slat(s, f, e * 0.022, 0, 0.01, 0.2, 0.026, STEEL)
        })
      }
    })
    // Magnesy na lodówce
    s.drobne(() =>
      both(side => {
        const f = hull.onSide(0.5, 2.3, side)
        for (const [a, b, color] of [
          [-0.05, 0.03, '#e8553a'],
          [0.02, 0.05, '#f6c915'],
          [0.06, -0.01, '#4fae4a']
        ] as const)
          drum(s, {...f, o: place(f, a, b)}, 0.016, 0.02, 6, shade(color, 0.8), color)
        pane(s, f, 0.0, -0.045, 0.06, 0.05, '#fff6b8', 0.014)
      })
    )
  }
  if (has(p, 'klimatyzator')) {
    cooler(s, end - 0.2, 0.6, '#ffffff', {w: 0.26, d: 0.26, fans: 1})
    if (!pierogi) snowflake(s, hull)
  }
  if (pierogi) {
    dumpling(s, -0.12, 0.6, 1)
    s.drobne(() =>
      both(side => write(s, hull.onSide(0, 2.5, side), 'PIEROGI', 0.115, against(c.body, '#a3161d', '#fff3cf'), {lift: 0.008, bold: 1.4}))
    )
    // Drzwi jak klapa piekarnika
    both(side => {
      const f = hull.onSide(0.56, 2.05, side)
      rim(s, f, 0, 0, 0.17, 0.24, 0.012, 0.014, c.accent)
      s.drobne(() => slat(s, f, -0.055, 0, 0.012, 0.1, 0.022, STEEL))
    })
  }
  dataPlate(s, end - 0.1, 0.215, 0.2435, c.body)
  ladder(s, -end + 0.05, 0.06, 0.5, 0.252, 0.248, '#c4c9d1', 0.05)
  if (has(p, 'graffiti')) graffiti(hull, 0.3, 1, 1)
  return s
}

function snowflake(s: Bryla, hull: Hull): void {
  s.drobne(() =>
    both(side => {
      const f = hull.onSide(-0.5, 2.1, side)
      for (const a of [0, 1, 2]) {
        const t = (a / 3) * Math.PI
        const [x, y] = [Math.cos(t) * 0.08, Math.sin(t) * 0.08]
        beam(s, place(f, -x, -y, 0.012), place(f, x, y, 0.012), 0.014, '#2f86b5')
        for (const e of [1, -1])
          for (const k of [0.8, -0.8])
            beam(
              s,
              place(f, x * 0.55 * e, y * 0.55 * e, 0.012),
              place(f, (x * 0.8 - y * 0.25 * k) * e, (y * 0.8 + x * 0.25 * k) * e, 0.012),
              0.01,
              '#2f86b5'
            )
      }
    })
  )
}

/** Pieróg z falbanką, wielkości połowy wagonu */
export function dumpling(s: Bryla, x: number, y: number, k: number): void {
  const dough = '#e9ab4e'
  const n = 8
  const spine = (i: number): Vec => {
    const t = -1 + (2 * i) / n
    return [x + t * 0.32 * k, y + (0.02 + 0.14 * Math.sqrt(1 - t * t * 0.94)) * k, 0]
  }
  const belly = (i: number): number => Math.sqrt(Math.max(0, 1 - (-1 + (2 * i) / n) ** 2)) * 0.14 * k
  s.as({gloss: 0.35, season: 'czysty'}, () => {
    for (let i = 0; i < n; i++) {
      const a = spine(i)
      const b = spine(i + 1)
      const [ta, tb] = [belly(i), belly(i + 1)]
      const [ma, mb] = [y + (a[1] - y) * 0.55, y + (b[1] - y) * 0.55]
      both(side => {
        const low: Vec[] = [
          [a[0], y, side * ta],
          [b[0], y, side * tb],
          [b[0], mb, side * tb * 0.85],
          [a[0], ma, side * ta * 0.85]
        ]
        const high: Vec[] = [low[3]!, low[2]!, [b[0], b[1], side * 0.014], [a[0], a[1], side * 0.014]]
        for (const [q, color] of [
          [low, dough],
          [high, i % 2 ? '#f0b85e' : '#f4c272']
        ] as const) {
          const list = side > 0 ? q : [q[1]!, q[0]!, q[3]!, q[2]!]
          s.tri(list[0]!, list[1]!, list[2]!, color).tri(list[0]!, list[2]!, list[3]!, color)
        }
      })
      // Falbanka
      const crimp = i % 2 ? '#ffe0a0' : '#fff0c4'
      s.box(
        (a[0] + b[0]) / 2,
        Math.min(a[1], b[1]) - 0.005,
        i % 2 ? 0.012 : -0.012,
        Math.abs(b[0] - a[0]) * 1.02,
        0.05 * k,
        0.046 * k,
        crimp,
        {taper: 0.9}
      )
    }
    // Skwarki i cebulka
    s.drobne(() => {
      for (let i = 0; i < 7; i++)
        s.box(
          x - 0.2 * k + i * 0.065 * k,
          y + 0.085 * k + (i % 3) * 0.012,
          (i % 2 ? 1 : -1) * 0.075 * k,
          0.026,
          0.018,
          0.022,
          i % 3 ? '#8a4a1c' : '#c9782c'
        )
    })
  })
}

/** Cysterna: beczka na siodłach, kołpak, drabinka i pomost */
export function tankWagon(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, v} = p
  chassis(s, p, FRAME)
  const l = p.h - 0.1
  const y = 0.375
  const r = 0.2
  const n = 14
  const compote = v.id === 'towarowy-kompot'
  s.look({gloss: 0.75})
  // Beczka z wypukłymi dnami
  for (const end of [1, -1]) {
    const f = frame([0, y, 0], [end, 0, 0])
    turned(
      s,
      f,
      [
        [r, 0],
        [r, l - 0.075],
        [r * 0.96, l - 0.04],
        [r * 0.72, l - 0.008],
        [r * 0.36, l + 0.008],
        [0, l + 0.012]
      ],
      n,
      [c.body, shade(c.body, 1.04), shade(c.body, 0.96), shade(c.body, 0.9), shade(c.body, 0.86)]
    )
  }
  // Pas idzie dookoła beczki, więc widać go i z boku, i z góry
  const hoop = (x: number, w: number, out: number, color: string): void => {
    const at = (k: number, dx: number, q: number): Vec => {
      const a = (k / n) * Math.PI * 2
      return [x + dx, y + Math.sin(a) * q, Math.cos(a) * q]
    }
    for (let i = 0; i < n; i++) {
      s.quad(at(i, -w / 2, r + out), at(i, w / 2, r + out), at(i + 1, w / 2, r + out), at(i + 1, -w / 2, r + out), color)
      if (out < 0.006) continue
      s.quad(at(i, w / 2, r + out), at(i, w / 2, r), at(i + 1, w / 2, r), at(i + 1, w / 2, r + out), shade(color, 0.85))
      s.quad(at(i, -w / 2, r), at(i, -w / 2, r + out), at(i + 1, -w / 2, r + out), at(i + 1, -w / 2, r), shade(color, 0.85))
    }
  }
  if (compote) for (const x of [l - 0.12, 0.12 - l]) hoop(x, 0.05, 0.008, c.accent)
  else {
    hoop(0, 0.17, 0.004, c.accent)
    for (const x of [-l * 0.62, l * 0.62]) hoop(x, 0.022, 0.008, shade(c.body, 0.82))
  }
  s.look({gloss: 0.4})
  for (const x of [-l + 0.13, l - 0.13]) {
    s.box(x, 0.16, 0, 0.08, 0.09, 0.36, FRAME, {taperZ: 1.05})
    s.drobne(() => both(side => beam(s, [x, 0.17, side * 0.206], [x, y + 0.02, side * (r + 0.004)], 0.012, STEEL)))
  }
  // Właz z klapą i korbą, pomost z poręczą
  const top = y + r
  s.cylinder(0, top - 0.02, 0, 0.078, 0.06, shade(c.body, 0.92), {sides: 9, top: shade(c.body, 1.12)})
  s.cylinder(0, top + 0.04, 0, 0.086, 0.014, IRON, {sides: 9, top: '#7d838d'})
  s.drobne(() => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      s.box(Math.cos(a) * 0.072, top + 0.052, Math.sin(a) * 0.072, 0.014, 0.012, 0.014, '#d9dde2')
    }
    s.barrel(0, top + 0.064, 0, 0.008, 0.09, RED, {sides: 5})
  })
  both(side => {
    s.box(0, top + 0.004, side * 0.115, 0.84, 0.01, 0.06, STEEL, {bottom: true, top: '#c4c9d1'})
    s.drobne(() => {
      for (const x of [-0.4, -0.13, 0.13, 0.4]) beam(s, [x, top + 0.01, side * 0.145], [x, top + 0.09, side * 0.145], 0.01, '#f2c41c')
      beam(s, [-0.4, top + 0.09, side * 0.145], [0.4, top + 0.09, side * 0.145], 0.011, '#f2c41c')
      for (const x of [-0.3, 0, 0.3]) beam(s, [x, top + 0.004, side * 0.1], [x, y + r * 0.72, side * r * 0.72], 0.012, IRON)
    })
  })
  ladder(s, 0.3, 0.12, top, 0.226, 0.146, STEEL, 0.065)
  // Zawór spustowy pod brzuchem
  s.cylinder(0, 0.1, 0.02, 0.026, 0.09, '#b5713a', {sides: 7})
  s.drobne(() => s.barrel(0.02, 0.105, 0.08, 0.022, 0.07, RED, {along: 'z', sides: 7, cap: '#e8c987'}))
  s.drobne(() => {
    both(side => {
      const at = (h: number): Frame => {
        const a = Math.asin(h / r)
        return frame([0, y + h, side * Math.cos(a) * r], [0, Math.sin(a), side * Math.cos(a)])
      }
      if (compote) {
        write(s, {...at(0.045), o: [-0.14, y + 0.045, at(0.045).o[2]]}, 'KOMPOT', 0.115, '#fff0dc', {lift: 0.008, bold: 1.4})
        const f = {...at(0.04), o: [0.36, y + 0.04, at(0.04).o[2]] as Vec}
        // Wisienki
        for (const [a, b] of [
          [-0.03, -0.02],
          [0.03, -0.03]
        ] as const) {
          drum(s, {...f, o: place(f, a, b)}, 0.026, 0.016, 8, '#8a1220', '#e0304a', 0, 0.018)
          beam(s, place(f, a, b + 0.02, 0.01), place(f, 0.01, 0.07, 0.01), 0.007, '#4fae4a')
        }
      } else {
        const f = {...at(0.02), o: [side * -0.42, y + 0.02, at(0.02).o[2]] as Vec}
        flat(
          s,
          f,
          [
            [0, -0.055],
            [0.055, 0],
            [0, 0.055],
            [-0.055, 0]
          ],
          '#f2c41c',
          0.008
        )
        flat(
          s,
          f,
          [
            [0, -0.045],
            [0.045, 0],
            [0, 0.045],
            [-0.045, 0]
          ],
          '#e0701c',
          0.0095
        )
        flat(
          s,
          f,
          [
            [-0.014, -0.02],
            [0.014, -0.02],
            [0.004, 0.024]
          ],
          '#1d1d22',
          0.011
        )
      }
    })
  })
  dataPlate(s, l - 0.1, 0.148, 0.2085, FRAME)
  return s
}

/** Platforma: deski i kłonice, a dalej zależy od wagonu */
export function flatWagon(p: Part): Bryla {
  const s = new Bryla()
  s.look({gloss: 0.2, season: 'czysty'})
  const {c, v} = p
  chassis(s, p, c.body)
  const l = p.h - 0.065
  if (v.id === 'towarowy-laaers') return carCarrier(s, p, l)
  if (v.id === 'towarowy-sgs') return containerFrame(s, p, l)
  s.box(0, FLOOR - 0.03, 0, 2 * l, 0.045, 0.47, c.body, {top: shade(c.accent, 0.5), bottom: true})
  const y = FLOOR + 0.02
  const n = Math.round((2 * l) / 0.075)
  for (let i = 0; i < n; i++) {
    const w = (2 * l) / n
    s.box(-l + w * (i + 0.5), FLOOR + 0.008, 0, w * 0.9, 0.012 + (hash(i, 4) % 3) * 0.002, 0.46, c.accent, {
      top: shade(c.accent, 0.86 + (hash(i, v.price) % 5) * 0.09)
    })
  }
  dataPlate(s, l - 0.12, FLOOR - 0.01, 0.2365, c.body)
  if (v.id === 'towarowy-mebloscianka') {
    wallUnit(s, y)
    flag(s, -l + 0.03, y, 0.18, {h: 0.34, way: 1, top: '#d8322a', low: '#d8322a'})
    return s
  }
  for (const x of [-l + 0.08, -l * 0.36, l * 0.36, l - 0.08])
    both(side => {
      s.box(x, FLOOR - 0.02, side * 0.24, 0.036, 0.05, 0.022, IRON, {bottom: true})
      s.bevel(x, FLOOR - 0.01, side * 0.236, 0.026, 0.22, 0.02, STEEL, {r: 0.006, top: '#f2c41c'})
    })
  for (const end of [1, -1]) {
    s.box(end * (l - 0.012), y, 0, 0.024, 0.08, 0.46, shade(c.body, 1.15), {top: shade(c.body, 1.4)})
    s.drobne(() => {
      for (const z of [-0.15, 0, 0.15]) s.box(end * (l + 0.002), y, z, 0.012, 0.076, 0.024, IRON)
    })
  }
  return s
}

/** Meblościanka na wysoki połysk: witryna z kryształami, szafa, barek i telewizor */
function wallUnit(s: Bryla, y: number): void {
  const wood = '#a4602c'
  const shine = '#c98a4b'
  const dark = shade(wood, 0.62)
  s.look({gloss: 0.8})
  s.bevel(-0.02, y, -0.02, 1.16, 0.12, 0.26, wood, {r: 0.008, top: shine})
  s.bevel(-0.44, y + 0.12, -0.05, 0.32, 0.3, 0.2, wood, {r: 0.01, top: shine})
  s.bevel(0.42, y + 0.12, -0.05, 0.28, 0.3, 0.2, wood, {r: 0.01, top: shine})
  s.box(-0.01, y + 0.34, -0.05, 0.54, 0.08, 0.2, wood, {top: shine, bottom: true})
  s.box(-0.01, y + 0.12, -0.13, 0.54, 0.22, 0.03, dark)
  // Szuflady z mosiężnymi uchwytami
  const front = frame([0, y, 0.11], [0, 0, 1])
  s.drobne(() => {
    for (let i = 0; i < 5; i++) {
      const a = -0.48 + i * 0.23
      rim(s, front, a, 0.06, 0.18, 0.075, 0.008, 0.007, shine)
      slat(s, front, a, 0.062, 0.05, 0.008, 0.012, GOLD)
    }
  })
  // Drzwi witryny z kryształem i szafa
  const face = frame([0, y, 0.05], [0, 0, 1])
  for (const a of [-0.515, -0.365]) {
    pane(s, face, a, 0.27, 0.125, 0.25, '#8fc7dc', 0.002, 0.8)
    s.drobne(() => {
      rim(s, face, a, 0.27, 0.125, 0.25, 0.012, 0.01, shine)
      for (const b of [0.2, 0.3]) {
        slat(s, face, a, b, 0.12, 0.006, 0.006, '#e8f6fb')
        for (const e of [-0.035, 0, 0.035])
          flat(
            s,
            face,
            [
              [a + e - 0.008, b + 0.006],
              [a + e + 0.008, b + 0.006],
              [a + e + 0.013, b + 0.04],
              [a + e - 0.013, b + 0.04]
            ],
            '#f4fbff',
            0.005
          )
      }
    })
  }
  for (const a of [0.352, 0.488]) {
    pane(s, face, a, 0.27, 0.12, 0.26, shine, 0.002)
    s.drobne(() => {
      rim(s, face, a, 0.27, 0.1, 0.23, 0.008, 0.008, '#e0a562')
      slat(s, face, a + (a < 0.42 ? 0.045 : -0.045), 0.27, 0.008, 0.05, 0.014, GOLD)
    })
  }
  // Telewizor z kineskopem, antenką, serwetką i rybą
  s.bevel(0.02, y + 0.12, -0.02, 0.2, 0.15, 0.14, '#33353b', {r: 0.014})
  const tv = frame([-0.008, y + 0.197, 0.05], [0, 0, 1])
  s.as({neon: 0.3}, () => pane(s, tv, 0, 0, 0.12, 0.1, '#8fd3ee', 0.002))
  s.drobne(() => {
    rim(s, tv, 0, 0, 0.12, 0.1, 0.01, 0.01, '#5a5e67')
    for (const b of [0.03, 0.005]) drum(s, {...tv, o: place(tv, 0.084, b)}, 0.01, 0.01, 6, '#c4c9d1', GOLD)
    s.box(0.02, y + 0.27, -0.02, 0.12, 0.005, 0.12, '#fdf8ea')
    s.ico(0.02, y + 0.295, -0.02, 0.024, '#5fb6d8', {squash: 0.7})
    for (const e of [-1, 1]) beam(s, [-0.03, y + 0.27, -0.05], [-0.03 + e * 0.06, y + 0.335, -0.05], 0.006, STEEL)
  })
  for (const [x, color] of [
    [-0.2, '#e8f6fb'],
    [-0.14, '#ffd23a'],
    [0.18, '#e8627a']
  ] as const)
    s.cylinder(x, y + 0.12, -0.02, 0.018, 0.08, color, {sides: 6, r2: 0.026})
  // Tył: płyta pilśniowa i napis kredą
  const back = frame([0, y, -0.152], [0, 0, -1])
  s.look({gloss: 0})
  pane(s, back, 0.42, 0.27, 0.3, 0.28, '#b98a55', 0.002)
  pane(s, back, -0.43, 0.27, 0.26, 0.28, '#b98a55', 0.002)
  s.drobne(() => write(s, back, 'GÓRA', 0.06, '#f4f1e8', {lift: 0.004}))
  s.look({gloss: 0.2})
  for (const x of [-0.44, 0.42]) {
    beam(s, [x, 0.13, 0.236], [x, y + 0.43, 0.052], 0.013, '#d8322a')
    beam(s, [x, y + 0.43, 0.052], [x, y + 0.43, -0.155], 0.013, '#d8322a')
    beam(s, [x, y + 0.43, -0.155], [x, 0.13, -0.236], 0.013, '#d8322a')
  }
}

function containerFrame(s: Bryla, p: Part, l: number): Bryla {
  const {c} = p
  s.look({gloss: 0.4})
  // Sama rama: widać, że bez kontenerów nic na niej nie ma
  both(side => {
    s.box(0, FLOOR - 0.03, side * 0.17, 2 * l, 0.06, 0.07, c.body, {top: shade(c.body, 1.2), bottom: true})
    s.drobne(() => {
      const f = frame([0, FLOOR, side * 0.205], [0, 0, side])
      for (let i = 0; i < 9; i++) pane(s, f, -l * 0.86 + (i * l * 1.72) / 8, 0, 0.06, 0.03, shade(c.body, 0.6), 0.001)
    })
  })
  s.box(0, FLOOR - 0.03, 0, 2 * l, 0.045, 0.1, shade(c.body, 0.85), {bottom: true})
  for (const x of [-l + 0.05, -l * 0.5, -0.03, 0.03, l * 0.5, l - 0.05]) {
    s.box(x, FLOOR - 0.025, 0, 0.045, 0.05, 0.44, c.body, {top: shade(c.body, 1.2), bottom: true})
    if (Math.abs(x) !== l * 0.5) both(side => s.bevel(x, FLOOR + 0.02, side * 0.2, 0.04, 0.03, 0.04, c.accent, {r: 0.008, top: '#ffd9a0'}))
  }
  for (const end of [1, -1]) s.box(end * (l - 0.014), FLOOR - 0.03, 0, 0.028, 0.09, 0.45, c.accent, {bottom: true})
  dataPlate(s, l - 0.2, FLOOR, 0.206, c.body)
  return s
}

const DECK = 0.42

function carCarrier(s: Bryla, p: Part, l: number): Bryla {
  const {c} = p
  s.look({gloss: 0.45})
  for (const [y, color] of [
    [FLOOR - 0.03, shade(c.body, 0.8)],
    [DECK, c.body]
  ] as const) {
    s.box(0, y, 0, 2 * l, 0.03, 0.46, c.accent, {top: color, bottom: y > 0.3})
    both(side => {
      s.box(0, y + 0.03, side * 0.12, 2 * l, 0.008, 0.06, shade(c.body, 0.62))
      s.drobne(() => {
        for (let i = 0; i < 12; i++) s.box(-l * 0.94 + (i * l * 1.88) / 11, y + 0.036, side * 0.12, 0.014, 0.004, 0.056, shade(c.body, 1.1))
      })
    })
  }
  both(side => {
    const z = side * 0.222
    for (const x of [-l + 0.02, -l / 3, l / 3, l - 0.02]) s.bevel(x, FLOOR, z, 0.03, DECK - FLOOR, 0.022, c.accent, {r: 0.006})
    // Zastrzały i niska poręcz górnego pokładu
    beam(s, [-l + 0.03, FLOOR, z], [-l / 3, DECK, z], 0.018, c.body)
    beam(s, [l - 0.03, FLOOR, z], [l / 3, DECK, z], 0.018, c.body)
    s.box(0, DECK + 0.085, z, 2 * l, 0.012, 0.012, c.accent, {bottom: true})
    s.drobne(() => {
      s.box(0, DECK + 0.055, z, 2 * l, 0.008, 0.008, c.accent, {bottom: true})
      for (let i = 0; i < 7; i++) s.box(-l + 0.02 + (i * (2 * l - 0.04)) / 6, DECK + 0.03, z, 0.012, 0.06, 0.012, c.accent)
    })
  })
  ladder(s, 0, FLOOR, DECK + 0.03, 0.232, 0.232, '#f2c41c', 0.05)
  return s
}

/** Autko: zderzaki, szyby, reflektory i koła z dekielkami */
export function toyCar(s: Bryla, x: number, y: number, color: string, turn: 1 | -1 = 1): void {
  s.as({gloss: 0.8, season: 'czysty'}, () => {
    s.bevel(x, y + 0.02, 0, 0.3, 0.06, 0.17, color, {r: 0.018, top: shade(color, 1.1)})
    s.box(x - turn * 0.02, y + 0.078, 0, 0.19, 0.055, 0.15, '#33485c', {top: color, taper: 0.7, taperZ: 0.84})
    s.box(x - turn * 0.02, y + 0.13, 0, 0.135, 0.008, 0.128, color, {top: shade(color, 1.15)})
    s.drobne(() => {
      for (const side of [1, -1]) {
        s.box(x + turn * 0.15, y + 0.048, side * 0.055, 0.008, 0.02, 0.032, '#fff6d0')
        s.box(x - turn * 0.15, y + 0.05, side * 0.06, 0.008, 0.016, 0.03, RED)
        // Słupki, żeby dach nie wisiał w powietrzu
        s.box(x - turn * 0.02, y + 0.078, side * 0.072, 0.012, 0.055, 0.012, color, {taperZ: 0.6})
      }
      s.box(x, y + 0.026, 0, 0.315, 0.016, 0.15, '#c4c9d1')
    })
    for (const dx of [0.09, -0.09]) s.barrel(x + dx, y + 0.026, 0, 0.028, 0.176, '#222226', {along: 'z', sides: 8, cap: '#b7bdc6'})
  })
}

// --- Ładunki ---

const STUFF: Readonly<Record<Goods, readonly string[]>> = {
  drewno: ['#8a5a30', '#9a6638', '#7a4e2a'],
  wegiel: ['#26262e', '#33343e', '#1a1a20', '#3d3f4a'],
  ruda: ['#a14f36', '#8a3f2a', '#b9634a', '#6e3a30'],
  zboze: ['#e0b23a', '#f0c95a', '#d19f2c', '#f7d878'],
  bursztyn: ['#f08a1c', '#ffae3a', '#d96f10', '#ffc861'],
  meble: ['#c98a4b', '#a4602c', '#e0ad74'],
  stal: ['#8d9bb0', '#a9b6c8', '#74829a'],
  pierogi: ['#f4e3bd', '#fff0c4', '#e9cf98'],
  bizuteria: ['#ffc72e', '#ffe07a', '#e0a520'],
  deski: ['#d9a866', '#e8bd80', '#bf8d4e'],
  cegly: ['#c2553a', '#d86a4c', '#a3432c'],
  maszyny: ['#4d7d8c', '#e0a030', '#6b97a5'],
  miod: ['#f0a81c', '#ffc34d', '#d98f10'],
  borowiki: ['#8a5a33', '#a4713f', '#e8dcc3'],
  jagody: ['#4a4f9c', '#3a3f83', '#6167b5'],
  zurawina: ['#c4283a', '#e0475a', '#a31c2d'],
  wrzos: ['#a8629c', '#c17fb5', '#8b4a80'],
  lawenda: ['#8d78cf', '#a894e0', '#7461b5'],
  slonecznik: ['#f2c21a', '#5a4326', '#ffd84d'],
  kawa: ['#5a3a26', '#6e4a32', '#44291a'],
  szklo: ['#9fd3df', '#c5e8ef', '#7fbccb'],
  marmur: ['#e4dfe6', '#f5f2f6', '#c9c2cd'],
  futra: ['#b59a78', '#cbb392', '#94795a'],
  bale: ['#7a5230', '#8d6240', '#654224'],
  lod: ['#bfe6f5', '#e0f4fb', '#9bd3ea'],
  kakao: ['#6b3b22', '#854c2e', '#52290f'],
  bambus: ['#8fbf4d', '#a8d466', '#74a336'],
  herbata: ['#4f8a4a', '#6aa564', '#3b7037'],
  obsydian: ['#2b2636', '#3d3650', '#1b1724'],
  sol: ['#f2f0ea', '#ffffff', '#dcd9d0'],
  kokosy: ['#8c6239', '#a4784b', '#6f4b28'],
  dynie: ['#e8791e', '#f59440', '#c9600f']
}

/** Łagodny kopiec sypkiego towaru: siatka 6 na 4 pola, wyższa w środku */
function heap(s: Bryla, x: number, z: number, y: number, high: number, colors: readonly string[], seed: number, sunk = 0.02): void {
  const nx = 7
  const nz = 4
  const at = (i: number, k: number): Vec => {
    const u = (i / nx) * 2 - 1
    const v = (k / nz) * 2 - 1
    const edge = Math.max(Math.abs(u) ** 3, Math.abs(v) ** 2)
    const bump = ((hash(seed, i, k) & 255) / 255 - 0.5) * high * 0.35 * (1 - edge)
    return [u * x, y + (edge >= 0.999 ? -sunk : high * (1 - edge) + bump), v * z]
  }
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const [a, b, c, d] = [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)]
      const paint = (j: number): string => colors[hash(seed, i * 2 + j, k + 9) % colors.length]!
      if ((i + k) % 2) s.tri(a, b, c, paint(0)).tri(a, c, d, paint(1))
      else s.tri(a, b, d, paint(0)).tri(b, c, d, paint(1))
    }
}

/** Kłody rzędami, na przemian grubym i cienkim końcem, ze słojami na czole */
function logs(s: Bryla, half: number, y: number, rows: number, wide: number, r: number): void {
  for (let row = 0; row < rows; row++) {
    const count = wide - (row % 2)
    for (let i = 0; i < count; i++) {
      const h = hash(row, i, 77)
      const z = (i - (count - 1) / 2) * r * 2.04
      const q = r * (0.92 + ((h & 15) / 15) * 0.12)
      const bark = STUFF.drewno[h % 3]!
      const l = half * (1.9 + ((h >>> 4) & 7) / 90)
      const dx = (((h >>> 7) & 7) - 3.5) * 0.006
      s.barrel(dx, y + row * r * 1.78, z, q, l, bark, {sides: 7, cap: '#dcae78'})
      s.drobne(() => {
        for (const end of [1, -1] as const) {
          const f = frame([dx + (end * l) / 2, y + row * r * 1.78, z], [end, 0, 0])
          flat(s, f, circle(q * 0.55, 6), '#c08a50', 0.0015)
          flat(s, f, circle(q * 0.24, 5), '#e8c090', 0.003)
        }
      })
    }
  }
}

function container(s: Bryla, x: number, y: number, w: number, color: string): void {
  s.as({gloss: 0.4, season: 'czysty'}, () => {
    s.box(x, y, 0, w, 0.34, 0.42, color, {top: shade(color, 1.18), bottom: true})
    const n = 11
    both(side => {
      const f = frame([x, y + 0.17, side * 0.21], [0, 0, side])
      for (let i = 0; i < n; i++)
        slat(s, f, (-w * 0.45 + (w * 0.9 * i) / (n - 1)) * side, 0, w * 0.045, 0.28, 0.008, shade(color, i % 2 ? 0.92 : 1.05))
      for (const b of [-0.16, 0.16]) slat(s, f, 0, b, w, 0.022, 0.012, shade(color, 0.8))
    })
    for (const end of [1, -1] as const) {
      const f = frame([x + (end * w) / 2, y + 0.17, 0], [end, 0, 0])
      for (const a of [-0.1, 0.1]) rim(s, f, a, 0, 0.17, 0.27, 0.01, 0.008, shade(color, 0.85))
      s.drobne(() => {
        for (const a of [-0.13, -0.05, 0.05, 0.13]) slat(s, f, a, 0, 0.009, 0.29, 0.014, '#dfe4ea')
      })
    }
    for (const e of [1, -1])
      both(side => {
        for (const b of [0, 0.31]) s.box(x + e * (w / 2 - 0.018), y + b, side * 0.198, 0.044, 0.034, 0.034, '#3a3d45', {top: '#5d636d'})
      })
  })
}

/** Skrzynia z desek z listwami */
function crate(s: Bryla, x: number, y: number, z: number, w: number, h: number, d: number, color: string): void {
  s.box(x, y, z, w, h, d, color, {top: shade(color, 1.18)})
  s.drobne(() =>
    both(side => {
      const f = frame([x, y + h / 2, z + (side * d) / 2], [0, 0, side])
      for (const b of [-0.4, 0.4]) slat(s, f, 0, b * h, w, h * 0.16, 0.006, shade(color, 0.8))
      for (const a of [-0.43, 0.43]) slat(s, f, a * w, 0, w * 0.1, h, 0.008, shade(color, 0.85))
    })
  )
}

/** Sztuka mebla pod kocem i sznurkiem albo bez */
function furniture(s: Bryla, i: number, x: number, y: number, z: number): void {
  const wood = STUFF.meble[i % 3]!
  s.as({gloss: 0.6}, () => {
    if (i % 4 === 0) {
      // Fotel
      const cloth = ['#3f8a6a', '#c9553a', '#3f6fa8'][i % 3]!
      s.as({gloss: 0}, () => {
        s.bevel(x, y, z, 0.17, 0.08, 0.2, cloth, {r: 0.014, top: shade(cloth, 1.2)})
        s.bevel(x - 0.075, y + 0.06, z, 0.045, 0.13, 0.2, cloth, {r: 0.014})
        for (const e of [1, -1]) s.bevel(x + 0.01, y + 0.06, z + e * 0.09, 0.15, 0.055, 0.035, shade(cloth, 0.85), {r: 0.012})
      })
    } else if (i % 4 === 1) {
      // Szafa na leżąco
      s.bevel(x, y, z, 0.26, 0.15, 0.32, wood, {r: 0.01, top: shade(wood, 1.15)})
      s.drobne(() => {
        const f = frame([x, y + 0.15, z], [0, 1, 0], [1, 0, 0])
        for (const e of [-0.075, 0.075]) rim(s, f, e, 0, 0.12, 0.2, 0.008, 0.006, shade(wood, 0.75))
        for (const e of [-0.012, 0.012]) s.box(x + 0.02, y + 0.15, z + e, 0.03, 0.01, 0.006, GOLD)
      })
    } else if (i % 4 === 2) {
      // Stół do góry nogami
      s.box(x, y, z, 0.26, 0.024, 0.3, wood, {top: shade(wood, 1.2)})
      for (const a of [-0.1, 0.1])
        for (const b of [-0.12, 0.12]) s.box(x + a, y + 0.024, z + b, 0.024, 0.15, 0.024, shade(wood, 0.85), {taper: 0.7})
    } else {
      // Komoda z szufladami
      s.bevel(x, y, z, 0.2, 0.19, 0.26, shade(wood, 1.1), {r: 0.01, top: shade(wood, 1.3)})
      s.drobne(() =>
        both(side => {
          const f = frame([x, y + 0.095, z + side * 0.13], [0, 0, side])
          for (const b of [-0.055, 0, 0.055]) {
            rim(s, f, 0, b, 0.15, 0.035, 0.006, 0.006, shade(wood, 0.75))
            slat(s, f, 0, b, 0.03, 0.006, 0.01, GOLD)
          }
        })
      )
    }
  })
}

/** Zwój blachy na boku: błyszczący, z dziurą na wylot */
function coil(s: Bryla, x: number, y: number, r: number, w: number, color: string): void {
  s.as({gloss: 0.9}, () => {
    for (const side of [1, -1] as const) {
      const f = frame([x, y + r, 0], [0, 0, side])
      turned(
        s,
        f,
        [
          [r, 0],
          [r, w / 2],
          [r * 0.72, w / 2 - 0.004],
          [r * 0.7, w / 2 + 0.002],
          [r * 0.4, w / 2 - 0.004]
        ],
        11,
        [color, shade(color, 1.25), shade(color, 0.7), shade(color, 1.1)]
      )
      flat(s, f, circle(r * 0.4, 11), '#23252b', w / 2 - 0.006)
    }
    s.drobne(() => both(side => slat(s, frame([x, y + r, side * (w / 2)], [0, 0, side]), 0, r * 0.7, 0.03, r * 0.56, 0.004, '#3a3d45')))
  })
  for (const e of [1, -1]) s.box(x + e * r * 0.62, y - 0.002, 0, 0.05, 0.045, w * 0.9, '#8a5a30', {taper: 0.5, taperZ: 1})
}

/** Skarb: skrzynia, z której się wysypuje, korona, sztabki i naszyjnik */
function treasure(s: Bryla, x: number, y: number, k: number): void {
  s.as({gloss: 0.9, season: 'czysty'}, () => {
    s.bevel(x, y, 0, 0.26 * k, 0.12 * k, 0.24 * k, '#7a4a24', {r: 0.012})
    for (const e of [-0.09, 0.09]) s.box(x + e * k, y, 0, 0.03 * k, 0.125 * k, 0.246 * k, GOLD)
    s.as({neon: 0.18}, () => {
      for (let i = 0; i < 8; i++) {
        const h = hash(i, 31)
        s.ico(
          x + (((h & 63) / 63) * 0.18 - 0.09) * k,
          y + (0.125 + ((h >>> 6) & 7) * 0.004) * k,
          ((((h >>> 9) & 63) / 63) * 0.16 - 0.08) * k,
          0.034 * k,
          i % 4 === 1 ? ['#ff5a7a', '#ff8aa0'] : i % 4 === 3 ? ['#4fd0ff', '#9fe6ff'] : STUFF.bizuteria
        )
      }
    })
    // Wieko odchylone do tyłu
    s.quad(
      [x - 0.13 * k, y + 0.12 * k, 0.12 * k],
      [x - 0.13 * k, y + 0.12 * k, -0.12 * k],
      [x - 0.2 * k, y + 0.25 * k, -0.12 * k],
      [x - 0.2 * k, y + 0.25 * k, 0.12 * k],
      '#8a5a30'
    )
    s.quad(
      [x - 0.13 * k, y + 0.12 * k, -0.12 * k],
      [x - 0.13 * k, y + 0.12 * k, 0.12 * k],
      [x - 0.2 * k, y + 0.25 * k, 0.12 * k],
      [x - 0.2 * k, y + 0.25 * k, -0.12 * k],
      '#5e3a1c'
    )
  })
}

function crown(s: Bryla, x: number, y: number, z: number, r: number): void {
  s.as({gloss: 0.95, neon: 0.15}, () => {
    s.cylinder(x, y, z, r, r * 0.55, GOLD, {sides: 8, r2: r * 1.08, top: '#8a1f3a'})
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      s.cylinder(x + Math.cos(a) * r, y + r * 0.5, z + Math.sin(a) * r, r * 0.26, r * 0.75, i % 2 ? '#ffe07a' : GOLD, {sides: 4, r2: 0})
      if (i % 2) s.ico(x + Math.cos(a) * r * 1.02, y + r * 0.28, z + Math.sin(a) * r * 1.02, r * 0.16, i % 4 === 1 ? '#ff4a6a' : '#4fd0ff')
    }
  })
}

/** Sterta w wannie: na dnie, na wysokości `y`, w prostokącie `x` na `z` */
function bulk(s: Bryla, goods: Goods, x: number, z: number, floor: number, y: number, f: number): void {
  const colors = STUFF[goods]
  const depth = y - floor
  switch (goods) {
    case 'drewno':
      logs(s, x * 0.96, floor + 0.05, Math.max(1, Math.round(f * 4)), 4, 0.052)
      return
    case 'wegiel':
      s.look({gloss: 0.55})
      heap(s, x, z, y, 0.05 + 0.03 * f, colors, 3)
      lumps(s, 0, y, x * 1.75, z * 1.6, 0.06 + 0.03 * f, colors, {seed: 5, many: 14, size: 0.048})
      return
    case 'ruda':
      s.look({gloss: 0.2})
      heap(s, x, z, y, 0.05 + 0.03 * f, colors, 11)
      lumps(s, 0, y, x * 1.75, z * 1.6, 0.05 + 0.03 * f, [...colors, '#c9855a'], {seed: 9, many: 13, size: 0.052})
      return
    case 'zboze':
      heap(s, x, z, y, 0.1 + 0.05 * f, colors, 21)
      s.drobne(() => {
        // Szufla wbita w ziarno
        beam(s, [x * 0.35, y + 0.09, 0.03], [x * 0.35 + 0.09, y + 0.27, 0.06], 0.016, '#8a5a30', 4)
        s.box(x * 0.35 - 0.01, y + 0.07, 0.025, 0.02, 0.05, 0.07, STEEL)
      })
      return
    case 'bursztyn':
      s.look({gloss: 0.95, neon: 0.22})
      heap(s, x, z, y, 0.045 + 0.02 * f, colors, 31)
      lumps(s, 0, y + 0.01, x * 1.7, z * 1.5, 0.06 + 0.02 * f, colors, {seed: 13, many: 12, size: 0.056})
      return
    case 'pierogi': {
      s.look({gloss: 0.4})
      heap(s, x, z, y - 0.02, 0.05, ['#e9cf98', '#f4e3bd'], 41)
      const n = Math.max(3, Math.round(4 + f * 4))
      for (let i = 0; i < n; i++)
        dumplingSmall(s, -x * 0.78 + (i * x * 1.56) / Math.max(1, n - 1), y + 0.02 + (i % 2) * 0.02, (i % 2 ? 1 : -1) * z * 0.36, i)
      return
    }
    case 'meble': {
      const n = Math.max(1, Math.round(f * 5))
      for (let i = 0; i < n; i++)
        furniture(s, i + 1, -x * 0.72 + (i * x * 1.44) / 4, floor + Math.max(0, depth * 0.35), i % 2 ? 0.03 : -0.02)
      return
    }
    case 'stal': {
      const n = Math.max(1, Math.round(f * 4))
      for (let i = 0; i < n; i++) coil(s, -x * 0.72 + (i * x * 1.44) / 3, floor + 0.02, Math.min(0.13, x * 0.23), 0.27, colors[i % 3]!)
      return
    }
    case 'bizuteria': {
      const n = Math.max(1, Math.round(f * 3))
      for (let i = 0; i < n; i++) treasure(s, -x * 0.55 + i * x * 0.55, floor + depth * 0.4, 1.05)
      if (f > 0.7) crown(s, x * 0.82, floor + depth * 0.4, 0, 0.065)
      return
    }
    default:
      heap(s, x, z, y, 0.06 + 0.04 * f, colors, 51)
      lumps(s, 0, y, x * 1.7, z * 1.5, 0.05 + 0.03 * f, colors, {seed: 17, many: 12, size: 0.05})
  }
}

function dumplingSmall(s: Bryla, x: number, y: number, z: number, seed: number): void {
  const turn = seed % 2 ? 1 : -1
  const c = STUFF.pierogi[seed % 3]!
  s.ico(x, y + 0.022, z, 0.075, [c, shade(c, 0.94), '#fff0c4'], {squash: 0.6, flat: 0.5})
  for (let i = 0; i < 5; i++) {
    const a = (i / 4) * Math.PI
    s.box(x + Math.cos(a) * 0.07, y + 0.012, z + turn * Math.sin(a) * 0.066, 0.03, 0.026, 0.03, i % 2 ? '#fff6d8' : '#efd59c', {taper: 0.8})
  }
}

const BY_COLOR = new Map(Object.entries(GOODS).map(([id, g]) => [g.color, id as Goods]))
/** Towar po kolorze z danych gry; nieznany kolor to po prostu węgiel */
export const goodsOf = (color: string): Goods => BY_COLOR.get(color) ?? 'wegiel'

/**
 * Ładunek do położenia na wagonie zapełnionym w `fill` (0..1), w tym samym układzie co człon.
 * W wagonie wieloczłonowym ten sam ładunek pasuje do każdego członu.
 */
export function cargoLoad(v: Vehicle, goods: Goods, fill: number): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty'})
  const f = Math.max(0, Math.min(1, fill))
  if (f <= 0.02 || v.class !== 'towarowy') return s
  const h = v.look.length / 2
  const l = h - 0.065
  const color = GOODS[goods].color
  switch (v.look.body) {
    case 'weglarka': {
      const t = tubOf(v)
      const y = t.y0 + 0.03 + (t.y1 - t.y0 - 0.075) * f
      const reach = t.slope ? t.x - 0.022 - t.slope * (1 - (y - t.y0) / (t.y1 - t.y0)) : t.x - 0.022
      bulk(s, goods, reach, t.z - 0.022, t.y0 + 0.02, y, f)
      return s
    }
    case 'platforma': {
      if (v.id === 'towarowy-laaers') {
        const paints = ['#d8322a', '#f6c915', '#3f9fc7', '#f7f5ee', '#4fae4a']
        const count = Math.max(1, Math.round(f * 6))
        for (let i = 0; i < count; i++)
          toyCar(s, -0.38 + (i % 3) * 0.38, i < 3 ? FLOOR + 0.008 : DECK + 0.04, paints[(i * 3 + 1) % 5]!, i % 2 ? -1 : 1)
        return s
      }
      if (v.id === 'towarowy-sgs') {
        const boxes = f > 0.5 ? 2 : 1
        const paints = ['#d8622a', '#2f8a6a']
        for (let i = 0; i < boxes; i++)
          container(s, i ? l / 2 : -l / 2, FLOOR + 0.05, l - 0.05, goods === 'wegiel' ? paints[i]! : shade(color, i ? 1.1 : 0.9))
        return s
      }
      if (v.id === 'towarowy-mebloscianka') {
        const count = Math.max(1, Math.round(f * 3))
        for (let i = 0; i < count; i++) crate(s, -0.44 + i * 0.44, FLOOR + 0.445, -0.05, 0.26, 0.1, 0.18, shade(color, 0.9 + i * 0.1))
        return s
      }
      const y = FLOOR + 0.022
      if (goods === 'drewno') {
        logs(s, l * 0.93, y + 0.05, Math.max(1, Math.round(f * 3)), 4, 0.053)
        // Pasy ściągające
        s.drobne(() => {
          for (const x of [-l * 0.55, l * 0.55])
            wire(
              s,
              [
                [x, y, 0.228],
                [x, y + 0.07 + f * 0.24, 0.16],
                [x, y + 0.08 + f * 0.24, -0.16],
                [x, y, -0.228]
              ],
              0.014,
              '#e8553a'
            )
        })
      } else if (goods === 'stal') bulk(s, 'stal', l * 0.94, 0.2, y - 0.02, y, f)
      else if (goods === 'meble') bulk(s, 'meble', l * 0.92, 0.2, y, y, f)
      else if (goods === 'bizuteria') bulk(s, 'bizuteria', l * 0.9, 0.2, y, y, f)
      else {
        // Sypkie jedzie na platformie w skrzyniach, z czubem
        const count = Math.max(1, Math.round(f * 4))
        for (let i = 0; i < count; i++) {
          const x = -l * 0.74 + i * l * 0.493
          crate(s, x, y, 0, l * 0.44, 0.15, 0.36, '#a8703d')
          s.look({gloss: goods === 'bursztyn' ? 0.9 : goods === 'wegiel' ? 0.5 : 0.1, neon: goods === 'bursztyn' ? 0.2 : 0})
          lumps(s, x, y + 0.145, l * 0.42, 0.33, 0.045, STUFF[goods], {
            seed: i + 3,
            many: 7,
            size: goods === 'zboze' ? 0.07 : 0.055,
            round: goods === 'zboze' || goods === 'pierogi'
          })
          s.look({gloss: 0, neon: 0})
        }
      }
      return s
    }
    default:
      return hint(s, v, goods, f, h)
  }
}

/** W zamkniętym wagonie towar widać w uchylonych drzwiach i na dachu, w cysternie na wskaźniku */
function hint(s: Bryla, v: Vehicle, goods: Goods, f: number, h: number): Bryla {
  const colors = STUFF[goods]
  if (v.look.body === 'cysterna') {
    // Rurka z poziomem płynu na burcie
    s.as({neon: 0.35, gloss: 0.9}, () =>
      both(side => s.box(side * (h - 0.26), 0.3, side * 0.206, 0.03, 0.03 + 0.12 * f, 0.016, colors[0]!))
    )
    return s
  }
  const plank = v.look.pattern === 'gladki'
  both(side => {
    // Szpara w drzwiach drewnianego krytego jest po lewej stronie skrzydła
    const x = plank ? -0.155 : side * (h - 0.17)
    const z = side * (plank ? 0.216 : 0.247)
    const n = Math.max(1, Math.round(f * 4))
    for (let i = 0; i < n; i++) s.ico(x + (i % 2 ? 0.01 : -0.008), 0.195 + i * 0.055, z, 0.032, colors, {seed: i, jag: 0.12, squash: 0.9})
  })
  // Wór na stopniu przy drzwiach, żeby było widać z daleka
  both(side => {
    const sack = '#cdb58a'
    for (const [i, x] of (f > 0.5 ? [0.31, 0.38] : [0.31]).entries()) {
      s.ico(x, 0.2 + i * 0.004, side * 0.232, 0.04, [sack, shade(sack, 0.92)], {squash: 1.2, flat: 0.8})
      s.ico(x, 0.24, side * 0.234, 0.024, colors, {squash: 0.7})
    }
  })
  return s
}
