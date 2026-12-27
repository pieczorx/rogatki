import {type Shape, type Vec} from '../kit.ts'
import type {End, Hull, Point} from './hull.ts'
import {circle, DARK, drum, flat, frame, LAMP, place, RED, WHITE} from './parts.ts'

/** Mina: reflektory to oczy, a zderzak to usta. Szyby kabin nocą nie świecą, żeby było widać właśnie oczy. */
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

/** Oko: krążek w ciemnej oprawie, pochylony do góry, bo gracz patrzy z góry */
export function eye(s: Shape, at: Vec, normal: Vec, r: number, mood: Mood, side: End, lid: string): void {
  const f = frame(at, normal)
  const face = r * 0.5
  drum(s, f, r * 1.02, face, 7, DARK, null, 0, r * 0.88)
  flat(s, f, circle(r * 0.88, 7), WHITE, face, 1)
  const [lx, ly] = mood.look ?? [0, 0]
  flat(s, f, circle(r * 0.46, 6, lx * r, (ly - mood.lid * 0.35) * r, 0.5), DARK, face + 0.006)
  flat(s, f, circle(r * 0.15, 4, (lx + 0.16) * r, (ly - mood.lid * 0.35 + 0.2) * r), WHITE, face + 0.009, 1)
  if (mood.lid > 0) {
    // Powieka to górny odcinek koła, ścięty cięciwą
    const cut = 1 - mood.lid * 1.5
    // Od strony osi pojazdu powieka schodzi niżej, gdy mina jest zadziorna
    const slant = (mood.tilt ?? 0) * 0.5 * side
    const a = Math.asin(Math.max(-0.95, Math.min(0.95, cut - slant)))
    const b = Math.PI - Math.asin(Math.max(-0.95, Math.min(0.95, cut + slant)))
    const arc = Array.from({length: 6}, (_, i): Point => {
      const t = a + ((b - a) * i) / 5
      return [Math.cos(t) * r * 0.94, Math.sin(t) * r * 0.94]
    })
    flat(s, f, arc, lid, face + 0.012)
  }
}

export function eyes(hull: Hull, end: End, mood: Mood, o: {z: number; s: number; r: number; lid: string; up?: number; out?: number}): void {
  for (const side of [1, -1] as const) {
    const p = hull.noseAt(end, o.z * side, o.s)
    // Lewo i prawo patrzącego zamieniają się na tylnym czole
    eye(hull.shape, [p[0] + end * (o.out ?? -0.004), p[1], p[2]], [end, o.up ?? 0.42, side * 0.16], o.r, mood, (side * end) as End, o.lid)
  }
}

/** Zwykły reflektor: krążek światła w oprawie */
export function lamps(
  hull: Hull,
  end: End,
  o: {z: number; s: number; r: number; up?: number; rim?: string; red?: boolean; glow?: string}
): void {
  for (const side of [1, -1]) {
    const p = hull.noseAt(end, o.z * side, o.s)
    const f = frame([p[0] - end * 0.006, p[1], p[2]], [end, o.up ?? 0.3, side * 0.12])
    drum(hull.shape, f, o.r, 0.02, 6, o.rim ?? DARK, null, 0, o.r * 0.82)
    flat(hull.shape, f, circle(o.r * 0.82, 6), o.glow ?? LAMP, 0.02, 1)
    if (o.red) {
      const q = hull.noseAt(end, (o.z - o.r * 1.9) * side, o.s)
      flat(hull.shape, frame([q[0], q[1], q[2]], [end, o.up ?? 0.3, 0]), circle(o.r * 0.5, 5), RED, 0.012, 1)
    }
  }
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
