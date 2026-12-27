import {hash} from '../../../shared/random.ts'
import {type Shape, shade, type Vec} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import type {End, Hull, Point} from './hull.ts'
import {textWidth, write} from './letters.ts'
import {
  CHROME,
  circle,
  DARK,
  flat,
  type Frame,
  frame,
  GLASS,
  headlight,
  pane,
  passenger,
  place,
  rim,
  RUBBER,
  slat,
  turned,
  WHITE,
  wiper
} from './parts.ts'
/** Mina: reflektory to oczy, a zderzak to usta. Szyby kabin nocą nie świecą, żeby było widać właśnie oczy. */
const arc = (v: number): number => Math.asin(Math.max(-0.95, Math.min(0.95, v)))

export interface Mood {
  /** Ile oka zasłania powieka: 0 = szeroko otwarte, 1 = śpi */
  lid: number
  /** Pochylenie powieki: > 0 zadziornie, < 0 smutno */
  tilt?: number
  mouth: 'usmiech' | 'wyszczerz' | 'kreska' | 'smutek' | 'o' | 'jezyk'
  look?: Point
}

const MOODS: Readonly<Record<string, Mood>> = {
  sa103: {lid: 0.2, mouth: 'wyszczerz'},
  sa109: {lid: 0.35, mouth: 'usmiech', look: [0.3, 0]},
  sa108: {lid: 0.25, tilt: 0.35, mouth: 'kreska'},
  lint27: {lid: 0.5, mouth: 'kreska', look: [0.35, -0.1]},
  sa133: {lid: 0, mouth: 'usmiech', look: [0, 0.35]},
  sa134: {lid: 0, mouth: 'o'},
  en57: {lid: 0.42, tilt: -0.25, mouth: 'usmiech'},
  en71: {lid: 0.55, tilt: -0.3, mouth: 'smutek'},
  sa139: {lid: 0.1, mouth: 'wyszczerz', look: [-0.3, 0]},
  '14we': {lid: 0.12, mouth: 'wyszczerz'},
  en57al: {lid: 0.3, tilt: 0.55, mouth: 'wyszczerz'},
  ed72: {lid: 0.3, mouth: 'usmiech', look: [0, 0.3]},
  sa136: {lid: 0.62, mouth: 'kreska'},
  sa138: {lid: 0.1, mouth: 'jezyk'},
  en96: {lid: 0, mouth: 'usmiech'},
  en63a: {lid: 0, mouth: 'jezyk', look: [0.3, 0.1]},
  en62a: {lid: 0.3, tilt: 0.3, mouth: 'usmiech'},
  en63h: {lid: 0.15, mouth: 'o', look: [0, 0.35]},
  en76: {lid: 0.15, mouth: 'wyszczerz', look: [0.25, 0]},
  ed78: {lid: 0.2, mouth: 'usmiech', look: [0.35, 0]},
  ep07p: {lid: 0.4, tilt: 0.4, mouth: 'kreska'},
  maluch: {lid: 0, mouth: 'usmiech'},
  babel: {lid: 0, mouth: 'o'},
  opozniony: {lid: 0.6, tilt: -0.2, mouth: 'smutek'},
  strus: {lid: 0, mouth: 'kreska'},
  'tramwaj-pralka': {lid: 0.1, mouth: 'usmiech'}
}

export const moodOf = (id: string): Mood => MOODS[id] ?? {lid: 0.25, mouth: 'usmiech'}

/**
 * Oko: reflektor, który patrzy. Z przodu pociągu jest otwarte, świeci i czasem mruga, a na końcu składu śpi.
 */
export function eye(s: Bryla, at: Vec, normal: Vec, r: number, mood: Mood, side: End, lid: string, end: End): void {
  const f = frame(at, normal)
  const n = 9
  s.look({gloss: 0.7})
  turned(
    s,
    f,
    [
      [r * 1.2, 0],
      [r * 1.16, r * 0.42],
      [r * 0.98, r * 0.4]
    ],
    n,
    [shade(CHROME, 0.7), CHROME]
  )
  const dome = (color: string, k: number): void =>
    turned(
      s,
      f,
      [
        [r * k, r * 0.26],
        [r * 0.76 * k, r * 0.62 * k],
        [0, r * 0.76 * k]
      ],
      n,
      [color, color]
    )
  s.ruch('oko', end, 0, 0, () => {
    s.as({neon: 0.34}, () => dome('#fffaf0', 1))
    const [lx, ly] = mood.look ?? [0, 0]
    const py = (ly - mood.lid * 0.3) * r * 0.7
    flat(s, f, circle(r * 0.45, 7, lx * r * 0.7, py, 0.45), '#17181d', r * 0.79)
    s.as({neon: 0.6}, () => flat(s, f, circle(r * 0.15, 4, (lx * 0.7 + 0.17) * r, py + r * 0.18), WHITE, r * 0.81))
  })
  // Zamknięta powieka z kreską rzęs
  s.ruch('powieka', end, 0, 0, () => {
    dome(lid, 1.03)
    flat(
      s,
      f,
      [
        [-r * 0.74, -r * 0.16],
        [0, -r * 0.44],
        [r * 0.74, -r * 0.16]
      ],
      DARK,
      r * 0.76
    )
  })
  if (mood.lid > 0) {
    // Górna powieka: czasza ucięta skośnie, od strony osi niżej, gdy mina jest zadziorna
    const cut = 1 - mood.lid * 1.5
    const slant = (mood.tilt ?? 0) * 0.5 * side
    const a = arc(cut - slant)
    const b = Math.PI - arc(cut + slant)
    const at2 = (i: number, k: number): Vec => {
      const t = a + ((b - a) * i) / 5
      const q = k ? 0.8 : 1.07
      return place(f, Math.cos(t) * r * q, Math.sin(t) * r * q, k ? r * 0.72 : r * 0.24)
    }
    for (let i = 0; i < 5; i++) s.quad(at2(i, 0), at2(i + 1, 0), at2(i + 1, 1), at2(i, 1), lid)
    for (let i = 1; i < 5; i++) s.tri(at2(0, 1), at2(i, 1), at2(i + 1, 1), shade(lid, 1.12))
  }
  s.look({gloss: 0})
}

export function eyes(hull: Hull, end: End, mood: Mood, o: {z: number; s: number; r: number; lid: string; up?: number; out?: number}): void {
  for (const side of [1, -1] as const) {
    const p = hull.noseAt(end, o.z * side, o.s)
    // Lewo i prawo patrzącego zamieniają się na tylnym czole
    eye(
      hull.shape,
      [p[0] + end * (o.out ?? -0.012), p[1], p[2]],
      [end, o.up ?? 0.16, side * 0.08],
      o.r,
      mood,
      (side * end) as End,
      o.lid,
      end
    )
  }
}

/** Reflektory z czerwonymi lampkami końca pociągu obok */
export function lamps(
  hull: Hull,
  end: End,
  o: {z: number; s: number; r: number; up?: number; rim?: string; red?: boolean; dz?: number}
): void {
  for (const side of [1, -1]) {
    const p = hull.noseAt(end, o.z * side, o.s)
    headlight(hull.shape, [p[0] - end * 0.004, p[1], p[2]], [end, o.up ?? 0.1, side * 0.1], o.r, end, {rim: o.rim ?? CHROME})
    if (o.red === false) continue
    const q = hull.noseAt(end, (o.z + (o.dz ?? -o.r * 2.1)) * side, o.s)
    headlight(hull.shape, [q[0] - end * 0.004, q[1], q[2]], [end, o.up ?? 0.1, side * 0.06], o.r * 0.62, end, {rim: DARK, red: true, n: 6})
  }
}

/** Same czerwone lampki, gdy reflektorami są oczy */
export function tailLamps(hull: Hull, end: End, z: number, level: number, r = 0.016): void {
  for (const side of [1, -1]) {
    const p = hull.noseAt(end, z * side, level)
    headlight(hull.shape, [p[0] - end * 0.004, p[1], p[2]], [end, 0.05, side * 0.1], r, end, {rim: DARK, red: true, n: 6})
  }
}

/** Świetlna listwa na czole nowego pociągu: wielokąt [pierścień, poziom] w ciemnej masce */
export function strip(hull: Hull, end: End, poly: readonly Point[], red = false): void {
  const s = hull.shape
  s.ruch(red ? 'czerwona' : 'biala', end, 0, 0, () =>
    s.as({gloss: 0.8}, () => hull.nose(end, poly, red ? '#d0342a' : '#fff6d0', {lift: 0.009}))
  )
}

/** Szyba czołowa na płaskim czole: ramka, wycieraczka i maszynista, gdy ktoś prowadzi */
export function cabWindow(
  hull: Hull,
  end: End,
  z: number,
  s0: number,
  s1: number,
  w: number,
  o: {frame?: string; driver?: boolean; wiper?: 1 | -1 | 0} = {}
): void {
  const s = hull.shape
  const f = hull.onNose(end, z, (s0 + s1) / 2)
  const a = hull.noseAt(end, z, s0)
  const b = hull.noseAt(end, z, s1)
  const h = Math.hypot(b[0] - a[0], b[1] - a[1])
  s.as({gloss: 0.92}, () => pane(s, f, 0, 0, w, h, GLASS, 0.0015, 0.3))
  s.drobne(() => {
    rim(s, f, 0, 0, w, h, 0.012, 0.01, o.frame ?? RUBBER)
    if (o.driver) passenger(s, f, 0, -h / 2, Math.min(1.4, h / 0.085), hull.profile.length + end, 2)
    // Ukośny błysk na szybie
    flat(
      s,
      f,
      [
        [w * 0.1, -h / 2],
        [w * 0.26, -h / 2],
        [w * 0.44, h / 2],
        [w * 0.28, h / 2]
      ],
      '#6d95ad',
      0.0022,
      0.3
    )
  })
  if (o.wiper !== 0) {
    const way = o.wiper ?? 1
    wiper(s, place(f, -way * w * 0.36, -h / 2 - 0.008), place(f, way * w * 0.1, h * 0.12), f.n)
  }
}

/** Wyświetlacz z kierunkiem: pomarańczowe diody w czarnej ramce */
export function display(s: Bryla, f: Frame, text: string, w: number, h: number, color = '#ffb52e'): void {
  s.as({gloss: 0.6}, () => pane(s, f, 0, 0, w, h, '#101216', 0.004))
  s.drobne(() => {
    rim(s, f, 0, 0, w, h, 0.008, 0.009, '#2b2e35')
    const letters = text.slice(0, 11)
    if (!letters) return
    const size = Math.min(h * 0.68, (w * 0.9) / Math.max(0.4, textWidth(letters)))
    s.as({neon: 0.55, gloss: 0}, () => write(s, f, letters, size, color, {lift: 0.0055, bold: 1.1}))
  })
}

/** Szyba, która zawija się na skosy: maska, szkło, maszynista i wycieraczki */
export function windscreen(
  hull: Hull,
  end: End,
  q: number,
  s0: number,
  s1: number,
  o: {mask?: string; driver?: boolean; inset?: number; wipers?: boolean} = {}
): void {
  const s = hull.shape
  const inset = o.inset ?? 0.1
  if (o.mask) s.as({gloss: 0.75}, () => hull.noseRect(end, 0, q, s0, s1, o.mask!, {lift: 0.003}))
  s.as({gloss: 0.95}, () => hull.noseRect(end, 0, q - inset, s0 + inset * 0.9, s1 - inset * 0.9, GLASS, {lift: 0.006, glow: 0.11}))
  s.drobne(() => {
    const mid = (s0 + s1) / 2
    if (o.driver !== false) {
      const f = hull.onNose(end, 0.075, s0 + 0.35)
      passenger(s, f, 0, 0, 1.25, hash(end, 3), 2)
    }
    // Błysk przez całą szybę
    hull.nose(
      end,
      [
        [0.15, s0 + inset],
        [0.42, s0 + inset],
        [0.8, s1 - inset],
        [0.52, s1 - inset]
      ],
      '#6d95ad',
      {lift: 0.0075, glow: 0.11}
    )
    if (o.wipers === false) return
    for (const side of [1, -1]) {
      const a = hull.noseAt(end, side * 0.035, s0 + 0.02)
      const b = hull.noseAt(end, side * 0.085, mid + 0.1)
      wiper(s, a, b, hull.onNose(end, side * 0.06, mid).n)
    }
  })
}

/** Poręcze i stopnie dla manewrowego na narożach czoła */
export function shunterGrips(hull: Hull, end: End, z: number, s0: number, s1: number, color = '#e4e8ec'): void {
  hull.shape.drobne(() => {
    for (const side of [1, -1]) {
      const a = hull.onNose(end, z * side, s0)
      const b = hull.onNose(end, z * side, s1)
      slat(hull.shape, frame(a.o, a.n), 0, 0, 0.01, 0.006, 0.018, color)
      slat(hull.shape, frame(b.o, b.n), 0, 0, 0.01, 0.006, 0.018, color)
      const p = place(a, 0, 0, 0.016)
      const q = place(b, 0, 0, 0.016)
      hull.shape.quad(
        [p[0], p[1], p[2] - 0.004 * end],
        [p[0], p[1], p[2] + 0.004 * end],
        [q[0], q[1], q[2] + 0.004 * end],
        [q[0], q[1], q[2] - 0.004 * end],
        color
      )
    }
  })
}
/** Usta na zderzaku. Kąciki idą po krągłości czoła, a z góry widać wywiniętą wargę. */
export function mouth(hull: Hull, end: End, mood: Mood, at0: {s: number; z: number; tall: number}): void {
  // Podkówka i język potrzebują miejsca pod sobą
  const o = mood.mouth === 'smutek' ? {...at0, s: at0.s + 0.28} : mood.mouth === 'jezyk' ? {...at0, s: at0.s + 0.12} : at0
  const {shape} = hull
  if (mood.mouth === 'o') {
    const p = hull.noseAt(end, 0, o.s)
    const f = frame(p, [end, 0.35, 0])
    flat(shape, f, circle(o.tall * 0.075, 8), DARK, 0.012)
    flat(shape, f, circle(o.tall * 0.04, 6, 0, -o.tall * 0.02), '#7d2330', 0.015)
    return
  }
  const bend = {usmiech: 0.55, wyszczerz: 0.4, kreska: 0.03, smutek: -0.45, jezyk: 0.5}[mood.mouth] * o.tall
  const thick = (mood.mouth === 'wyszczerz' ? 0.62 : mood.mouth === 'kreska' ? 0.22 : 0.36) * o.tall
  const points = 3
  const at = (i: number): Point => {
    const t = i / points
    const s = o.s + bend * t * t
    return [hull.ringAt(end, o.z * t, s), s]
  }
  for (let i = 0; i < points; i++) {
    const [q0, a] = at(i)
    const [q1, b] = at(i + 1)
    const w0 = (thick / 2) * (1 - (i / points) ** 3 * 0.8)
    const w1 = (thick / 2) * (1 - ((i + 1) / points) ** 3 * 0.8)
    hull.nose(
      end,
      [
        [q0, a - w0],
        [q1, b - w1],
        [q1, b + w1],
        [q0, a + w0]
      ],
      DARK,
      {lift: 0.008}
    )
    if (mood.mouth === 'wyszczerz') {
      const gap = (q1 - q0) * 0.12
      hull.nose(
        end,
        [
          [q0 + (i ? gap : gap / 2), a - w0 * 0.55],
          [q1 - (i === points - 1 ? gap * 2 : 0), b - w1 * 0.55],
          [q1 - (i === points - 1 ? gap * 2 : 0), b + w1 * 0.65],
          [q0 + (i ? gap : gap / 2), a + w0 * 0.65]
        ],
        WHITE,
        {lift: 0.012}
      )
    }
  }
  if (mood.mouth === 'jezyk') {
    const p = hull.noseAt(end, o.z * 0.3, o.s)
    const f = frame(p, [end, 0.3, 0])
    flat(
      shape,
      f,
      [
        [-0.026, -0.055],
        [0.026, -0.055],
        [0.032, 0],
        [-0.032, 0]
      ],
      '#ff7d92',
      0.016
    )
  }
}

/** Podkręcone wąsy: dwa zwężające się łuki pod reflektorami */
export function moustache(s: Shape, at: Vec, end: End, wide: number, color: string): void {
  const f = frame(at, [end, 0.3, 0])
  const curve: readonly Point[] = [
    [0, 0],
    [0.36, -0.14],
    [0.78, -0.02],
    [1, 0.32]
  ]
  const thick = [0.15, 0.2, 0.12, 0.025]
  for (const side of [1, -1]) {
    for (let i = 1; i < curve.length; i++) {
      const [ax, ay] = curve[i - 1]!
      const [bx, by] = curve[i]!
      const ta = thick[i - 1]!
      const tb = thick[i]!
      const front = (x: number, y: number): Vec => place(f, side * x * wide, y * wide, 0.028)
      const back = (x: number, y: number): Vec => place(f, side * x * wide, y * wide, 0)
      const lowA = [ax, ay - ta] as const
      const lowB = [bx, by - tb] as const
      const highA = [ax, ay + ta] as const
      const highB = [bx, by + tb] as const
      if (side > 0) s.quad(front(...lowA), front(...lowB), front(...highB), front(...highA), color)
      else s.quad(front(...lowB), front(...lowA), front(...highA), front(...highB), color)
      // Górny brzeg widać z kamery, dolnego nigdy
      if (side > 0) s.quad(front(...highA), front(...highB), back(...highB), back(...highA), color)
      else s.quad(front(...highB), front(...highA), back(...highA), back(...highB), color)
    }
  }
}
