import type {Activity, GearId, GestureId} from '../../../shared/characters.ts'
import {hash} from '../../../shared/random.ts'
import type {Gait} from './anatomy.ts'
import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {CHANNELS, type Pose, type Side} from './pose.ts'
import {rocking} from './jednoslady.ts'

const {sin, cos, abs, max, min, floor, PI, exp} = Math
const TAU = PI * 2
const ease = (x: number): number => {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}
/** Wejście i wyjście z ruchu, gdy u idzie od 0 do 1 */
const swell = (u: number, a = 0.2, b = 0.2): number => ease(u / a) * ease((1 - u) / b)
const roll = (a: number, b: number): number => (hash(a, b, 41) & 1023) / 1023
const both = (draw: (s: Side) => void): void => {
  draw(1)
  draw(-1)
}

export type Mood = 'zwykla' | 'radosc' | 'smiech' | 'smutek' | 'placz' | 'szok' | 'zlosc' | 'sen' | 'wysilek' | 'luz'

/** Mina: brwi, powieki, usta. `k` mówi, jak mocna. */
export function mood(p: Pose, m: Mood, k = 1): void {
  const brow = (up: number, tilt: number): void =>
    both(s => void p.turn(s > 0 ? B.BROW_L : B.BROW_R, 0, 0, tilt * s * k).shift(s > 0 ? B.BROW_L : B.BROW_R, 0, up * k))
  switch (m) {
    case 'radosc':
      brow(0.7, -0.08)
      p.size(B.MOUTH, 1 + 0.18 * k, 1 + 0.5 * k, 1)
      break
    case 'smiech':
      brow(1, -0.1)
      p.size(B.EYES, 0).size(B.LIDS, 1).size(B.MOUTH, 0).size(B.GAPE, 1.1, k, 1)
      break
    case 'smutek':
      brow(0.5, -0.42)
      p.turn(B.MOUTH, 0, 0, PI).shift(B.PUPILS, 0, -0.4 * k)
      break
    case 'placz':
      brow(0.8, -0.55)
      p.size(B.EYES, 0)
        .size(B.LIDS, 1)
        .turn(B.LIDS, 0, 0, PI)
        .size(B.MOUTH, 0)
        .size(B.GAPE, 1.05, 0.75 * k, 1)
      break
    case 'szok':
      brow(1.8, -0.15)
      p.size(B.EYES, 1 + 0.16 * k)
        .size(B.PUPILS, 1 - 0.34 * k, 1 - 0.34 * k, 1)
        .size(B.MOUTH, 0)
        .size(B.GAPE, 0.6, 0.85 * k, 1)
      break
    case 'zlosc':
      brow(-0.7, 0.5)
      p.size(B.EYES, 1, 1 - 0.22 * k, 1).turn(B.MOUTH, 0, 0, PI)
      break
    case 'sen':
      brow(0.1, -0.12)
      p.size(B.EYES, 0).size(B.LIDS, 1).turn(B.LIDS, 0, 0, PI).size(B.MOUTH, 0.6, 0.6, 1)
      break
    case 'wysilek':
      brow(-0.3, 0.3)
      p.size(B.EYES, 1, 1 - 0.28 * k, 1).size(B.MOUTH, 0.85, 0.5, 1)
      break
    case 'luz':
      brow(0.2, 0)
      p.size(B.EYES, 1, 1 - 0.3 * k, 1).size(B.MOUTH, 1.1, 1.2, 1)
      break
    default:
  }
}

/** Mówienie: usta otwierają się nierówno, jak przy prawdziwym gadaniu */
export function talk(p: Pose, t: number, loud = 1): void {
  const open = max(0, sin(t * 11) * 0.6 + sin(t * 17.3) * 0.5) * loud
  if (open > 0.12) p.size(B.GAPE, 0.75 + open * 0.2, min(1.1, open), 1).size(B.MOUTH, 0)
}

/** Rozglądanie się: co chwilę nowy punkt, do którego głowa dochodzi szybko i zostaje */
function glance(p: Pose, t: number, seed: number, wide: number): void {
  const beat = t / 2.6 + seed * 0.37
  const n = floor(beat)
  const to = (i: number): [number, number] => {
    const r = roll(i, seed)
    return r < 0.42 ? [0, 0] : [(roll(i, seed + 1) * 2 - 1) * wide, (roll(i, seed + 2) - 0.45) * 0.34]
  }
  const [a, b, k] = [to(n - 1), to(n), ease((beat - n) * 6)]
  const yaw = a[0] + (b[0] - a[0]) * k
  const pitch = a[1] + (b[1] - a[1]) * k
  p.add(B.HEAD, pitch, yaw).add(B.CHEST, 0, yaw * 0.22)
  // Oczy wyprzedzają głowę
  p.shift(B.PUPILS, max(-0.75, min(0.75, (b[0] - yaw) * 2.4 + yaw * 0.5)), -pitch * 1.2)
}

export function idle(p: Pose, t: number, seed: number): void {
  const breath = sin(t * 2.1 + seed)
  const sway = sin(t * 0.55 + seed * 1.7)
  p.size(B.CHEST, 1 + breath * 0.01, 1 + breath * 0.018, 1 + breath * 0.018)
  p.shift(B.ROOT, sway * 0.55, breath * 0.08).turn(B.ROOT, 0, sway * 0.05, sway * 0.03)
  p.turn(B.CHEST, 0.02, 0, -sway * 0.03).turn(B.HEAD, -breath * 0.015, 0, -sway * 0.02)
  both(s => {
    p.arm(s, sin(t * 0.9 + s + seed) * 0.05, 0.03 + breath * 0.018, 0.2)
    p.leg(s, 0, 0.05 - sway * 0.03 * s)
  })
  glance(p, t, seed, 0.62)
  const every = 9 + (seed % 5) * 1.4
  const n = floor(t / every)
  const u = (t - n * every) / 2.6
  if (n > 0 && u < 1) bored(p, u, hash(n, seed, 3) % 6, t)
}

/** Znudzenie: raz na kilkanaście sekund coś innego */
function bored(p: Pose, u: number, kind: number, t: number): void {
  const k = swell(u)
  switch (kind) {
    case 0:
      // Przeciąganie z ziewnięciem
      both(s => p.arm(s, 0.2 * k, 2.6 * k, 0.4 * k, 0.4 * k))
      p.add(B.CHEST, -0.22 * k)
        .add(B.HEAD, -0.28 * k)
        .shift(B.ROOT, 0, 0.6 * k)
      if (k > 0.3) {
        p.size(B.GAPE, 0.95, k * 1.1, 1)
          .size(B.MOUTH, 0)
          .size(B.EYES, 1, 1 - k, 1)
        if (k > 0.9) p.size(B.EYES, 0).size(B.LIDS, 1)
      }
      break
    case 1:
      // Drapanie po głowie
      p.arm(-1, 0.5 * k, 1.55 * k, 0, (2.25 + sin(t * 22) * 0.12) * k).add(B.HEAD, 0.08 * k, 0.1 * k, -0.16 * k)
      p.shift(B.PUPILS, -0.4 * k, 0.6 * k)
      break
    case 2:
      // Zegarek i stukanie stopą
      p.arm(1, 1.25 * k, 0, 1.35 * k, 0, 0.55 * k).add(B.HEAD, 0.34 * k, 0.22 * k)
      p.leg(-1, 0.12 * k, 0.08, -max(0, sin(t * 13)) * 0.55 * k)
      p.shift(B.PUPILS, 0.2 * k, -0.6 * k)
      break
    case 3:
      // Kołysanie się na piętach z rękami z tyłu
      both(s => p.arm(s, -0.55 * k, 0.1, 0.5 * k, 0, 0.5 * k))
      p.add(B.ROOT, sin(t * 4.6) * 0.1 * k).add(B.HEAD, -0.12 * k, sin(t * 1.5) * 0.3 * k)
      both(s => p.leg(s, sin(t * 4.6) * 0.1 * k, 0.06, sin(t * 4.6) * -0.1 * k))
      break
    case 4: {
      // Kichnięcie: długi wdech i cała reszta naraz
      const inhale = ease(u / 0.5) * (u < 0.56 ? 1 : 0)
      const blow = u >= 0.56 ? exp(-(u - 0.56) * 9) : 0
      p.add(B.HEAD, -0.4 * inhale + 0.75 * blow)
        .add(B.CHEST, -0.14 * inhale + 0.42 * blow)
        .shift(B.ROOT, 0, blow * 1.6)
      both(s => p.arm(s, 0.4 * blow, 0.25 * blow + 0.1 * inhale, 0.4))
      p.size(B.EYES, 1, 1 - max(inhale * 0.9, blow), 1)
        .size(B.MOUTH, inhale + blow > 0.3 ? 0 : 1)
        .size(B.GAPE, 0.6, max(inhale * 0.6, blow), 1)
      break
    }
    default: {
      // Kopnięcie kamyka
      const kick = u < 0.4 ? -ease(u / 0.4) * 0.5 : ease((u - 0.4) / 0.1) * 1.1 * ease((1 - u) / 0.4)
      p.leg(-1, kick, 0.04, kick > 0 ? -0.2 : 0.2)
        .add(B.ROOT, -kick * 0.1)
        .add(B.HEAD, 0.3 * k)
      both(s => p.arm(s, s * kick * 0.5, 0.12 * k, 0.3))
    }
  }
}

/** Chód. `f` to faza (2π = dwa kroki), `k` siła 0-1, mniejsza dla spacerowiczów. */
export function walk(p: Pose, f: number, g: Gait, k: number): void {
  if (g.hop > 2) return hop(p, f, k * 0.7)
  const s = sin(f)
  const c = cos(f)
  const swing = 0.78 * g.swing * k
  const up = abs(c)
  p.shift(B.ROOT, c * 0.5 * g.waddle * k, up * 1.35 * g.hop * k - 0.3)
  p.turn(B.ROOT, 0.05 * g.lean * k, s * 0.14 * k, -c * 0.085 * g.waddle * k)
  p.turn(B.CHEST, 0.05 * g.lean * k + sin(f * 2) * 0.02, -s * 0.26 * k, c * 0.05 * g.waddle * k)
  p.turn(B.HEAD, -0.06 * k + sin(f * 2 + 0.6) * 0.05 * g.nod, s * 0.1 * k, c * 0.05 * g.waddle * k)
  // Bocian zostawia głowę w miejscu i dopiero ją dogania
  if (g.nod > 2) p.shift(B.HEAD, 0, 0, sin(f * 2) * 1.5 * k).add(B.HEAD, sin(f * 2 + 1) * 0.1)
  both(side => {
    const q = s * side
    const lift = max(0, c * side)
    p.leg(side, q * swing, 0.02, q > 0 ? -q * 0.35 * k : -q * 0.55 * k).shift(side > 0 ? B.LEG_L : B.LEG_R, 0, lift * 1.5 * k)
    p.arm(side, -q * 0.72 * k, 0.03, 0.3 + max(0, -q) * 0.45 * k)
  })
}

/** Żaba nie chodzi: przysiad, lot, plask */
function hop(p: Pose, f: number, k: number): void {
  const u = (((f / TAU) % 1) + 1) % 1
  const fly = u > 0.24 && u < 0.84 ? (u - 0.24) / 0.6 : -1
  const crouch =
    fly < 0 ? (u >= 0.84 ? ease((u - 0.84) / 0.07) * (1 - ease((u - 0.95) / 0.05) * 0.4) : 0.6 + 0.4 * sin((u / 0.24) * PI)) : 0
  const air = fly >= 0 ? sin(fly * PI) : 0
  p.shift(B.ROOT, 0, air * 11 * k - crouch * 2.6 * k)
  p.turn(B.ROOT, fly >= 0 ? (0.3 - fly * 0.55) * k + 0.1 : 0.22 * crouch * k)
  p.squash(B.CHEST, fly >= 0 ? 0.1 * air * k : -0.16 * crouch * k)
  p.turn(B.HEAD, fly >= 0 ? (fly - 0.4) * 0.4 : -0.2 * crouch)
  both(s => {
    p.leg(
      s,
      fly >= 0 ? (fly * 2 - 1.15) * 0.95 * k : crouch * 0.85 * k,
      0.16 + crouch * 0.3,
      fly >= 0 ? 0.7 * (1 - fly) : -crouch * 0.8 * k
    )
    p.shift(s > 0 ? B.LEG_L : B.LEG_R, 0, crouch * 2 * k)
    p.arm(s, fly >= 0 ? (0.4 + fly * 1.3) * k : 0.5 * k, 0.25 + air * 0.5 * k, 0.3)
  })
}

type RunStyle = 'sprint' | 'samolot' | 'panika' | 'szarza' | 'skrzydla' | 'skok'
/** Każdy gatunek ucieka po swojemu */
const RUN: Partial<Record<Figure['species'], RunStyle>> = {
  lis: 'samolot',
  rys: 'samolot',
  chomik: 'panika',
  kret: 'panika',
  dzik: 'szarza',
  zubr: 'szarza',
  bocian: 'skrzydla',
  zaba: 'skok'
}

export function run(p: Pose, f: number, fig: Figure, k: number): void {
  const g = fig.gait
  const style = RUN[fig.species] ?? 'sprint'
  if (style === 'skok') {
    hop(p, f, 1.25 * k)
    return mood(p, 'wysilek', 0.5)
  }
  const s = sin(f)
  const c = cos(f)
  const air = abs(c) ** 0.8
  const lean = (style === 'szarza' ? 0.36 : style === 'samolot' ? 0.4 : 0.24) * k
  p.shift(B.ROOT, c * 0.4 * g.waddle, air * 4.4 * g.hop * k - 0.8)
  p.turn(B.ROOT, lean, s * 0.16, -c * 0.07 * g.waddle)
  p.squash(B.CHEST, (air - 0.55) * 0.1 * k)
  p.turn(B.CHEST, 0.12 * k, -s * 0.34, c * 0.05)
  // Głowa patrzy przed siebie mimo pochylenia, a w szarży idzie rogami naprzód
  p.turn(B.HEAD, style === 'szarza' ? 0.1 + sin(f * 2) * 0.1 : -lean * 1.05 + sin(f * 2) * 0.07 * (0.6 + g.nod * 0.4), s * 0.1, c * 0.06)
  both(side => {
    const q = s * side
    p.leg(side, q * 1.18 * g.swing * k + 0.1, 0.03, q > 0 ? -q * 0.4 : -q * 1.05).shift(
      side > 0 ? B.LEG_L : B.LEG_R,
      0,
      max(0, c * side) * 2.8
    )
    if (style === 'samolot') p.arm(side, -1.05 - air * 0.12, 0.3, 0.12)
    else if (style === 'panika') p.arm(side, 0.3, 2.35 + sin(f * 2 + side) * 0.3, 0, sin(f * 2 + side * 1.4) * 0.5)
    else if (style === 'skrzydla') p.arm(side, 0, 1.35 + sin(f * 2) * 0.75, 0, sin(f * 2 - 0.9) * 0.45)
    else p.arm(side, -q * 1.15 * k, 0.1, 1.45 + q * 0.3)
  })
  mood(p, style === 'panika' ? 'szok' : style === 'szarza' ? 'zlosc' : 'wysilek', 0.7)
}

type Stroke = 'kraul' | 'piesek' | 'zabka' | 'bobr' | 'zagiel'
/** Kto jak pływa; reszta pieskiem, bo nikt jej nie uczył */
const STROKE: Partial<Record<Figure['species'], Stroke>> = {
  szop: 'kraul',
  lis: 'kraul',
  borsuk: 'kraul',
  rys: 'kraul',
  zaba: 'zabka',
  bobr: 'bobr',
  bocian: 'zagiel'
}
/** Jak bardzo kładzie się na wodzie, w radianach */
const LIE: Record<Stroke, number> = {kraul: 1.18, piesek: 0.92, zabka: 1.12, bobr: 1.2, zagiel: 0.5}

/** Pływanie. Zero wysokości to tafla wody, a nie dno; `f` to faza ramion, `go` mówi, czy płynie, czy tylko się unosi. */
export function swim(p: Pose, f: number, t: number, fig: Figure, go: boolean): void {
  const hips = fig.pivot[1]! * 100
  const neck = fig.pivot[B.HEAD * 3 + 1]! * 100
  const stroke = STROKE[fig.species] ?? 'piesek'
  const bob = sin(t * 2.3) * 0.7
  if (!go) {
    // Woda po szyję, a łapy mieszają pod spodem
    p.shift(B.ROOT, sin(t * 0.9) * 0.6, -neck + 0.4 + bob).turn(B.ROOT, 0.14, sin(t * 0.7) * 0.12, sin(t * 1.1) * 0.07)
    p.turn(B.HEAD, -0.12, sin(t * 0.6) * 0.4, sin(t * 1.3) * 0.05)
    both(s => {
      p.arm(s, 0.55 + sin(t * 4.4) * 0.35, 1.15 + cos(t * 4.4) * 0.25, 0.3)
      p.leg(s, sin(t * 5 + s * 1.57) * 0.6, 0.12, 0.3)
    })
    mood(p, stroke === 'piesek' ? 'szok' : 'luz', 0.6)
    return
  }
  const s = sin(f)
  const c = cos(f)
  const lie = LIE[stroke]
  const push = stroke === 'zabka' ? max(0, s) : abs(c) * 0.4
  p.shift(B.ROOT, 0, -hips - (stroke === 'zagiel' ? 7 : 4.4) + bob * 0.5 + push * 1.4)
  p.turn(B.ROOT, lie - push * 0.08, 0, stroke === 'kraul' ? s * 0.3 : stroke === 'piesek' ? s * 0.12 : 0)
  p.turn(B.HEAD, -lie * 0.86 + push * 0.06, stroke === 'kraul' ? s * 0.25 : 0, stroke === 'kraul' ? -s * 0.2 : 0)
  both(side => {
    const q = f + (side > 0 ? 0 : PI)
    if (stroke === 'kraul') {
      // Pełne koło: z przodu w wodę, pod brzuchem do tyłu, nad wodą z powrotem
      const turn = ((q % TAU) + TAU) % TAU
      p.arm(side, PI - turn, 0.12, turn > PI ? 0.7 * sin(turn - PI) : 0.15)
      p.leg(side, sin(f * 2.5) * side * 0.38, 0.05, 0.5)
    } else if (stroke === 'zabka') {
      const wide = (1 - cos(f)) / 2
      p.arm(side, 2.7 - wide * 1.2, wide * 1.1, wide * 0.5)
      p.leg(side, -0.1 + max(0, -s) * 0.9, 0.15 + wide * 0.75, 0.6)
    } else if (stroke === 'bobr') {
      p.arm(side, 0.15, 0.05, 0.3)
      p.leg(side, sin(f * 2) * side * 0.3 - 0.1, 0.12, 0.6)
    } else if (stroke === 'zagiel') {
      p.arm(side, -0.2 + s * 0.35, 1.2 + c * 0.4, 0, 0.2)
      p.leg(side, sin(q) * 0.8, 0.05, 0.3)
    } else {
      p.arm(side, 1.55 + sin(q) * 0.6, 0.1, 0.55 + cos(q) * 0.5)
      p.leg(side, sin(q * 1.0 + 1) * 0.55, 0.08, 0.4)
    }
  })
  if (stroke === 'bobr') p.add(B.TAIL1, sin(f * 2) * 0.55)
  mood(p, stroke === 'piesek' ? 'wysilek' : stroke === 'zabka' || stroke === 'bobr' ? 'radosc' : 'luz', 0.8)
}

/** Tył spódnicy: w marszu pcha go noga, która została z tyłu, a na siedząco kładzie się płasko pod udami */
export function drape(p: Pose): void {
  const fwd = -max(p.v[B.LEG_L * CHANNELS]!, p.v[B.LEG_R * CHANNELS]!)
  p.turn(B.HEM, -fwd).size(B.HEM, 1, 1, 1 - 0.74 * ease((fwd - 0.4) / 0.6))
}

/** Siedzenie: na ziemi, na walizce, na ławce, w dziurze w dachu */
export function sit(p: Pose, t: number, seed: number, legs: 'proste' | 'zwisaja' = 'zwisaja'): void {
  const breath = sin(t * 2 + seed)
  p.size(B.CHEST, 1 + breath * 0.01, 1 + breath * 0.02, 1 + breath * 0.02)
  p.turn(B.CHEST, 0.06 + breath * 0.01)
  both(s => {
    if (legs === 'proste') p.leg(s, 1.5, 0.24, -0.12 + sin(t * 1.9 + s) * 0.1)
    else p.leg(s, 1.12 + sin(t * 3.4 + s * 1.57) * 0.2, 0.14, -0.2)
    p.arm(s, 0.62, 0.06, 0.42)
  })
  glance(p, t, seed, 0.75)
}

/** Za kierownicą auta bez dachu: nogi chowa nadwozie, a ręce kręcą razem z zakrętem */
export function steer(p: Pose, t: number, seed: number, turn: number): void {
  sit(p, t, seed, 'proste')
  both(s => p.arm(s, 1.12 + turn * s * 0.35, -0.08, 0.34))
  p.add(B.CHEST, 0, 0, turn * 0.08).add(B.HEAD, 0, -turn * 0.3)
}

type P3 = readonly [number, number, number]

/**
 * Dłoń dokładnie w zadanym punkcie, liczonym od stóp w setnych pola: w lewo, w górę, w przód.
 * Tułów może się przedtem tylko pochylić, bez skrętu i przechyłu. Za daleki uchwyt prostuje rękę w jego stronę.
 */
function grab(p: Pose, fig: Figure, side: Side, [x, y, z]: P3): void {
  const {v} = p
  const at = (bone: number, axis: number): number => fig.pivot[bone * 3 + axis]! * 100
  const lean = v[B.ROOT * CHANNELS]!
  const all = lean + v[B.CHEST * CHANNELS]!
  const [cy, cz] = [at(B.CHEST, 1) - at(B.ROOT, 1), at(B.CHEST, 2) - at(B.ROOT, 2)]
  const [sy, sz] = [at(B.ARM_L, 1) - at(B.CHEST, 1), at(B.ARM_L, 2) - at(B.CHEST, 2)]
  const dy = y - at(B.ROOT, 1) - v[B.ROOT * CHANNELS + 4]! - cy * cos(lean) + cz * sin(lean) - sy * cos(all) + sz * sin(all)
  const dz = z - at(B.ROOT, 2) - v[B.ROOT * CHANNELS + 5]! - cy * sin(lean) - cz * cos(lean) - sy * sin(all) - sz * cos(all)
  // Dalej liczymy w układzie klatki piersiowej, z barkiem w zerze
  const tx = x - at(B.ARM_L, 0) * side
  const ty = dy * cos(all) + dz * sin(all)
  const tz = dz * cos(all) - dy * sin(all)
  const [a, b] = [at(B.ARM_L, 1) - at(B.HAND_L, 1), at(B.HAND_L, 1) - fig.hold[1] * 100]
  const long = Math.hypot(tx, ty, tz)
  const far = min(a + b - 0.2, max(abs(a - b) + 0.5, long))
  const bend = Math.acos(max(-1, min(1, (far * far - a * a - b * b) / (2 * a * b))))
  const fwd = Math.acos(max(-1, min(1, -ty / max(0.1, long)))) - Math.atan2(b * sin(bend), a + b * cos(bend))
  p.arm(side, fwd, -p.rest * max(0, 1 - abs(fwd) * 0.8), bend, 0, -Math.atan2(tx, tz) * side)
}

/** Wiosłowanie: tułów idzie za uchwytami, a dłonie trzymają je cały czas. `k` przelicza pola na setne rzeźby. */
export function row(p: Pose, t: number, seed: number, oars: readonly [P3, P3], k: number, sits: boolean, fig: Figure): void {
  if (sits) sit(p, t, seed, 'proste')
  else idle(p, t, seed)
  const ahead = ((oars[0][2] + oars[1][2]) / 2) * k
  const up = sits ? fig.seat * 100 : 0
  p.turn(B.CHEST, max(-0.3, min(0.5, (ahead - 9) * 0.045))).turn(B.HEAD, max(-0.35, min(0.2, (9 - ahead) * 0.03)))
  grab(p, fig, 1, [oars[0][0] * k, oars[0][1] * k + up, oars[0][2] * k])
  grab(p, fig, -1, [oars[1][0] * k, oars[1][1] * k + up, oars[1][2] * k])
}

/** Pompowanie wahacza: jeden w górę, drugi w dół */
export function pump(p: Pose, f: number): void {
  const s = sin(f)
  p.shift(B.ROOT, 0, -1.6 + s * 1.6).turn(B.ROOT, 0.12 - s * 0.1)
  p.turn(B.CHEST, 0.3 - s * 0.34).turn(B.HEAD, -0.3 + s * 0.2)
  both(side => {
    p.arm(side, 1.15 + s * 0.42, 0.02, 0.5 - s * 0.35, 0, 0.3)
    p.leg(side, side * 0.22 + 0.1 - s * 0.1, 0.1, 0)
  })
  mood(p, s > 0.2 ? 'radosc' : 'wysilek', 0.8)
}

export function gesture(p: Pose, kind: GestureId, t: number, fig: Figure, seed: number): void {
  idle(p, t * 0.8, seed)
  switch (kind) {
    case 'macha': {
      const k = swell(min(1, t / 2.4), 0.12, 0.14)
      p.arm(-1, 0.15, 2.35 * k, 0, (0.35 + sin(t * 13) * 0.5) * k)
      p.arm(1, 0, 0.12, 0.3)
      p.turn(B.ROOT, 0, 0, -0.06 * k)
        .turn(B.CHEST, 0, 0, 0.14 * k + sin(t * 13) * 0.02)
        .turn(B.HEAD, -0.05, 0, 0.16 * k)
      p.shift(B.ROOT, 0, max(0, sin(t * 13)) * 0.5 * k)
      mood(p, 'radosc')
      if (t < 0.9) talk(p, t, 1)
      break
    }
    case 'tanczy':
      dance(p, t)
      break
    case 'smieje': {
      const h = sin(t * 19)
      const k = swell(min(1, t / 2.8), 0.1, 0.15)
      p.shift(B.ROOT, 0, abs(h) * 0.7 * k).turn(B.ROOT, -0.1 * k)
      p.turn(B.CHEST, (-0.18 + sin(t * 2.6) * 0.34 + h * 0.03) * k).turn(B.HEAD, (-0.26 + h * 0.06) * k, 0, sin(t * 2.6) * 0.1)
      p.arm(1, 0.72 * k, 0, 1.35 * k, 0, 0.7 * k)
      p.arm(-1, (0.6 + sin(t * 9.5) * 0.35) * k, 0.1, 0.7 * k)
      mood(p, 'smiech', 0.75 + h * 0.25)
      break
    }
    case 'placze': {
      const k = swell(min(1, t / 4.2), 0.1, 0.1)
      const sob = max(0, sin(t * 7.4))
      p.turn(B.CHEST, 0.24 * k + sob * 0.05).turn(B.HEAD, 0.3 * k - sob * 0.12, sin(t * 3.7) * 0.12 * k)
      p.shift(B.ROOT, 0, sob * 0.5 - 0.6 * k)
      both(s => {
        p.arm(s, 1.62 * k, 0.3 * k, 1.75 * k + sin(t * 11 + s) * 0.08, 0, 0.55 * k)
        p.leg(s, 0.06, -0.02, 0)
      })
      mood(p, 'placz', 0.7 + sob * 0.4)
      break
    }
    case 'siada':
      p.reset(p.rest)
      sit(p, t, seed, 'proste')
      p.shift(B.ROOT, 0, -fig.seat * 100 * ease(t / 0.3) + max(0, sin(min(1, t / 0.3) * PI)) * 2)
      mood(p, 'luz')
      break
    case 'spi': {
      p.reset(p.rest)
      sit(p, 0, seed, 'proste')
      p.shift(B.ROOT, 0, -fig.seat * 100 * ease(t / 0.4))
      // Głowa opada coraz niżej, aż poderwie ją chrapnięcie
      const u = (t % 4.6) / 4.6
      const drop = u < 0.86 ? ease(u / 0.86) : 1 - ease((u - 0.86) / 0.05)
      p.turn(B.CHEST, 0.16 + drop * 0.12).turn(B.HEAD, 0.12 + drop * 0.42, 0, 0.18)
      both(s => p.arm(s, 0.3, 0.14, 0.22))
      const breath = sin(t * 1.5)
      p.size(B.CHEST, 1 + breath * 0.02, 1 + breath * 0.035, 1 + breath * 0.04)
      mood(p, 'sen')
      p.size(B.GAPE, 0.5, 0.3 + max(0, breath) * 0.35, 1).size(B.MOUTH, 0)
      break
    }
    case 'salutuje': {
      const k = swell(min(1, t / 2.4), 0.07, 0.12)
      p.reset(p.rest)
      p.arm(-1, 0.35 * k, 1.5 * k, 0, 2.45 * k).arm(1, 0, -0.02, 0)
      p.turn(B.CHEST, -0.1 * k).turn(B.HEAD, -0.04 * k)
      p.shift(B.ROOT, 0, exp(-abs(t - 0.2) * 16) * 1.2)
      both(s => p.leg(s, 0, -0.03, 0))
      mood(p, 'wysilek', 0.4)
      break
    }
    case 'kibicuje': {
      const f = t * 8.2
      const up = abs(sin(f / 2))
      p.shift(B.ROOT, 0, up * 5)
      p.squash(B.CHEST, (up - 0.5) * 0.12)
      both(s => {
        p.arm(s, 0.2, 2.5 + sin(f + s * 0.9) * 0.3, 0, 0.2 + sin(f + s) * 0.3)
        p.leg(s, -0.1 * up, 0.1 + up * 0.25, up * 0.5)
      })
      p.turn(B.HEAD, -0.18, sin(f / 2) * 0.2, sin(f / 2) * 0.08)
      mood(p, 'radosc')
      p.size(B.MOUTH, 0).size(B.GAPE, 1.1, 0.7 + up * 0.35, 1)
    }
  }
}

/** Taniec: pokazywanie palcem w sufit, obrót i kaczuchy. Cały czas w rytmie 126 uderzeń na minutę. */
export function dance(p: Pose, t: number): void {
  const beat = t * 2.1
  const n = floor(beat)
  const u = beat - n
  const bounce = abs(sin(beat * PI))
  const part = floor(beat / 4) % 3
  const side: Side = n % 2 ? 1 : -1
  p.shift(B.ROOT, sin(beat * PI) * 1.1, bounce * 1.8 - 0.8).turn(B.ROOT, 0, 0, sin(beat * PI) * 0.12)
  p.squash(B.CHEST, (bounce - 0.5) * 0.08).turn(B.CHEST, 0, 0, -sin(beat * PI) * 0.2)
  p.turn(B.HEAD, sin(beat * TAU) * 0.12, 0, sin(beat * PI) * 0.16)
  if (part === 0) {
    const k = ease(u * 4)
    p.arm(side, 0.3, 2.4 * k, 0, 0.2).arm(side > 0 ? -1 : 1, 0.2, 0.3, 1.2, 0, 0.5)
    p.leg(side, 0, 0.28 * k, -0.2).leg(side > 0 ? -1 : 1, 0.1, 0.05, 0)
    p.add(B.CHEST, 0, side * 0.35 * k).add(B.HEAD, -0.15, side * 0.3 * k)
  } else if (part === 1) {
    const w = ease((beat / 4 - floor(beat / 4)) * 1.15)
    p.turn(B.ROOT, 0, w * TAU, sin(beat * PI) * 0.06)
    both(s => {
      p.arm(s, 0, 1.35 + sin(beat * TAU + s) * 0.2, 0, sin(beat * TAU) * 0.3)
      p.leg(s, sin(beat * TAU) * 0.35 * s, 0.05, 0)
    })
  } else {
    const flap = abs(sin(beat * TAU))
    both(s => {
      p.arm(s, 0.15, 0.75 + flap * 0.55, 0, 1.9)
      p.leg(s, 0.3, 0.3, -0.3)
    })
    p.shift(B.ROOT, 0, -1.4).add(B.ROOT, 0.12, sin(beat * TAU) * 0.35)
  }
  mood(p, n % 8 < 5 ? 'radosc' : 'smiech', 1)
}

export function shout(p: Pose, t: number): void {
  const k = swell(min(1, t / 1.1), 0.12, 0.25)
  p.turn(B.ROOT, 0.12 * k)
    .turn(B.CHEST, 0.2 * k)
    .turn(B.HEAD, -0.22 * k + sin(t * 40) * 0.02 * k)
  p.shift(B.ROOT, 0, abs(sin(t * 9)) * 1.6 * k)
  both(s => {
    p.arm(s, 1.5 * k, 0.42 * k, 1.8 * k, 0, 0.42 * k)
    p.leg(s, s * 0.2 * k, 0.08, 0)
  })
  mood(p, 'zlosc', 0.8 * k)
  p.size(B.MOUTH, k > 0.3 ? 0 : 1).size(B.GAPE, 1.2, k * (1.05 + sin(t * 40) * 0.08), 1)
}

/** Zamach i rzut. `u` 0-1; piłka wylatuje z łapy przy THROW_AT. */
export const THROW_AT = 0.42
export function toss(p: Pose, u: number): void {
  const wind = ease(u / 0.34) * (1 - ease((u - 0.36) / 0.1))
  const fling = ease((u - 0.36) / 0.1) * (1 - ease((u - 0.62) / 0.38))
  p.arm(-1, -0.9 * wind + 1.5 * fling, 1.5 * wind + 0.2 * fling, 1.2 * wind + 0.1 * fling, 0.6 * wind)
  p.arm(1, 1.1 * wind - 0.7 * fling, 0.3, 0.3)
  p.turn(B.CHEST, -0.14 * wind + 0.42 * fling, -0.7 * wind + 0.6 * fling).turn(B.HEAD, 0.05, 0.6 * wind - 0.45 * fling)
  p.leg(1, 0.85 * wind + 0.4 * fling, 0.05, -0.2).leg(-1, -0.25 * wind - 0.5 * fling, 0.05, 0.4 * fling)
  p.shift(B.ROOT, 0, 0.8 * wind)
  mood(p, wind > 0.4 ? 'zlosc' : 'radosc', 1)
}

export const FLASH_EVERY = 2.6
/** Szarpanie wędką, 0-1; gdy nikt nie wie, czy ryba bierze, co kilka sekund coś udaje */
export function tugging(t: number, bites: boolean | null | undefined): number {
  if (bites) return abs(sin(t * 9)) * 0.8
  const u = (t % 6.4) / 6.4
  return bites === false || u < 0.8 ? 0 : abs(sin((u - 0.8) * 15 * PI)) * (1 - (u - 0.8) * 3)
}

export function activity(p: Pose, kind: Activity, t: number, fig: Figure, seed: number, tug = 0): void {
  switch (kind) {
    case 'lowi': {
      idle(p, t * 0.7, seed)
      p.arm(-1, 0.95 + tug * 0.4, 0, 0.6, 0, 0.25).arm(1, 0.9 + tug * 0.4, 0, 0.95, 0, 0.6)
      p.add(B.CHEST, 0.06 - tug * 0.3).turn(B.HEAD, 0.16 - tug * 0.1, 0.02)
      p.shift(B.ROOT, 0, -tug * 0.8)
      both(s => p.leg(s, s * 0.1, 0.14))
      mood(p, tug ? 'szok' : 'luz', tug ? 0.8 : 1)
      break
    }
    case 'zdjecie': {
      const u = (t % FLASH_EVERY) / FLASH_EVERY
      const aim = sin(t * 0.9) * 0.12
      p.turn(B.ROOT, 0.05).shift(B.ROOT, 0, -1).turn(B.CHEST, 0.12, aim, 0).turn(B.HEAD, 0.04, aim, 0.06)
      both(s => {
        p.arm(s, 1.95, 0.2, 0.95, 0, 0.5)
        p.leg(s, s * 0.22, 0.12, 0)
      })
      // Po zdjęciu zerka, czy wyszło
      if (u > 0.08 && u < 0.4) p.add(B.HEAD, 0.14 * swell((u - 0.08) / 0.32))
      p.size(B.MOUTH, 1.15, 1.5, 1)
      break
    }
    case 'zbiera': {
      const u = (t % 1.5) / 1.5
      const down = swell(u, 0.3, 0.35)
      p.shift(B.ROOT, 0, -2.6 * down)
        .turn(B.ROOT, 0.5 * down)
        .turn(B.CHEST, 0.62 * down)
        .turn(B.HEAD, -0.36 * down)
      p.arm(
        -1,
        (1.25 + sin(t * 20) * 0.1) * down + 0.2,
        0.05,
        0.3 * (1 - down) + 1.1 * (u > 0.7 ? ease((u - 0.7) / 0.1) * (1 - ease((u - 0.9) / 0.1)) : 0)
      )
      p.arm(1, 0.7, 0.12, 1.3)
      both(s => p.leg(s, 0.5 * down + s * 0.12, 0.16, -0.5 * down))
      mood(p, 'radosc')
      break
    }
    default:
      toss(p, (t % 1.4) / 0.85)
  }
}

/** Ile razy wolniej od kół kręcą się korby, a z nimi nogi */
export const CRANK = 2.4

export interface Seat {
  how: 'stoi' | 'bokiem' | 'lyzwy' | 'balans' | 'pedaluje' | 'siedzi' | 'buja'
  /** Wysokość podestu albo siodełka nad ziemią */
  up: number
  /** O ile ciało jest za środkiem pojazdu */
  back?: number
  /** Pochylenie w przód i ile go dochodzi przy pełnej prędkości */
  lean?: number
  rush?: number
  /** Uchwyt kierownicy: odległość od osi, wznios rąk i zgięcie łokci. Bez `grip` ręce są wolne. */
  grip?: number
  arm?: number
  elbow?: number
  /** Nogi w przód, w bok i ustawienie stóp */
  leg?: readonly [number, number, number]
  /** Jak mocno trzęsie silnik */
  shake?: number
  /** Jak mocno kładzie się na zakręcie */
  bank?: number
  /** O ile pól podjeżdża w górę w widoku z oczu, żeby łapa leżała na uchwycie, a nie nad nim */
  meet?: number
}

export const SEATS: Readonly<Record<GearId, Seat>> = {
  rolki: {how: 'lyzwy', up: 3.4},
  deskorolka: {how: 'bokiem', up: 5},
  hulajnoga: {how: 'stoi', up: 5.2, lean: 0.08, rush: 0.12, grip: 7, arm: 1.18, elbow: 0.42, meet: 0.015},
  'hulajnoga-pro': {how: 'stoi', up: 7.2, lean: 0.1, rush: 0.16, grip: 7.4, arm: 1.2, elbow: 0.4, meet: 0.015},
  segway: {how: 'stoi', up: 6, back: 1, lean: 0.03, rush: 0.14, grip: 6.6, arm: 1.1, elbow: 0.35, leg: [0, 0.12, 0], bank: 0.1, meet: 0.02},
  monocykl: {how: 'balans', up: 22.6, lean: 0.05, rush: 0.1},
  rower: {how: 'pedaluje', up: 17.5, back: 5, lean: 0.2, rush: 0.12, grip: 6.4, elbow: 0.16, meet: 0.055},
  miejski: {how: 'pedaluje', up: 17.6, back: 5, lean: 0.06, rush: 0.08, grip: 6.4, arm: 1, elbow: 0.24, meet: 0.055},
  tandem: {how: 'pedaluje', up: 17.6, back: 5, lean: 0.16, rush: 0.1, grip: 6.4, elbow: 0.16, bank: 0.2, meet: 0.055},
  riksza: {how: 'pedaluje', up: 17.6, back: 5, lean: 0.18, rush: 0.08, grip: 6.4, elbow: 0.16, bank: 0.06, meet: 0.055},
  kolarka: {how: 'pedaluje', up: 20.6, back: 6.6, lean: 0.6, rush: 0.1, grip: 5.8, arm: 1.35, elbow: 0.1, meet: 0.055},
  sanki: {how: 'siedzi', up: 9.5, back: 5, lean: 0.08, rush: 0.16, grip: 6.4, arm: 1.05, leg: [1.25, 0.22, -0.2], shake: 1, meet: 0.045},
  traktorek: {
    how: 'siedzi',
    up: 14.5,
    back: 3,
    lean: -0.04,
    grip: 4,
    arm: 0.98,
    leg: [1.25, 0.34, -0.2],
    shake: 1.6,
    bank: 0.06,
    meet: 0.075
  },
  komarek: {how: 'siedzi', up: 18, back: 5, lean: 0.1, rush: 0.08, grip: 6.6, elbow: 0.2, leg: [0.85, 0.14, -0.3], shake: 0.8, meet: 0.05},
  wespa: {
    how: 'siedzi',
    up: 15.6,
    back: 5,
    lean: 0.02,
    rush: 0.06,
    grip: 6.8,
    elbow: 0.25,
    leg: [1.05, 0.08, -0.7],
    shake: 0.4,
    meet: 0.045
  },
  quad: {how: 'siedzi', up: 16.6, back: 5, lean: 0.08, rush: 0.1, grip: 7.6, leg: [0.95, 0.5, -0.4], shake: 0.9, bank: 0.06, meet: 0.045},
  'skuter-sniezny': {
    how: 'siedzi',
    up: 15.2,
    back: 5,
    lean: 0.12,
    rush: 0.14,
    grip: 7.4,
    arm: 1.15,
    leg: [1.1, 0.3, -0.4],
    shake: 0.8,
    bank: 0.14,
    meet: 0.045
  },
  motocykl: {
    how: 'siedzi',
    up: 14.4,
    back: 6,
    lean: -0.12,
    rush: 0.05,
    grip: 8.2,
    arm: 1.5,
    elbow: 0.12,
    leg: [1.25, 0.3, 0],
    shake: 1,
    meet: 0.03
  },
  kon: {how: 'buja', up: 17.8, back: 3, lean: 0.04, grip: 6.2, arm: 1.15, elbow: 0.2, leg: [0.75, 0.34, -0.1], bank: 0.08, meet: 0.045}
}

/** O ile skręcić rękę do środka, żeby łapa trafiła w uchwyt oddalony od osi o `x` setnych */
function grip(fig: Figure, x: number): number {
  const from = abs(fig.pivot[B.ARM_L * 3]!) * 100
  const long = max(9, (fig.pivot[B.ARM_L * 3 + 1]! - fig.hold[1]) * 100)
  return Math.asin(max(-0.7, min(0.85, (from - x) / long)))
}

/** Uchwyty: jak daleko od osi, na jakiej wysokości i jak daleko z przodu, w setnych pola */
const BARS: Partial<Record<GearId, readonly [number, number, number]>> = {
  hulajnoga: [6.8, 29, 8.4],
  rower: [6.8, 22.6, 1.6],
  sanki: [6.6, 19, 6.6],
  traktorek: [3.8, 21.6, 1.6]
}

/**
 * Ludzkie ręce mają różną długość, więc sięgają do kierownicy z rachunku, a nie na oko:
 * trójkąt z ramienia, przedramienia i odległości do uchwytu. Wołać, gdy tułów już stoi w swojej pozie.
 */
function holdBars(p: Pose, gear: GearId, fig: Figure, steer: number): void {
  const bars = BARS[gear]
  if (!bars) return
  const {v} = p
  const at = (bone: number): [number, number] => [fig.pivot[bone * 3 + 1]! * 100, fig.pivot[bone * 3 + 2]! * 100]
  const spin = (a: number, y: number, z: number): [number, number] => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]
  const [root, chest, shoulder, elbow] = [at(B.ROOT), at(B.CHEST), at(B.ARM_L), at(B.HAND_L)]
  const lean = v[B.ROOT * CHANNELS]!
  const all = lean + v[B.CHEST * CHANNELS]!
  const waist = spin(lean, chest[0] - root[0], chest[1] - root[1])
  const up = spin(all, shoulder[0] - chest[0], shoulder[1] - chest[1])
  const [x, y, z] = bars
  both(s => {
    const dy = y - (root[0] + v[B.ROOT * CHANNELS + 4]! + waist[0] + up[0])
    const dz = z + steer * s * 1.4 - (root[1] + v[B.ROOT * CHANNELS + 5]! + waist[1] + up[1])
    const side = abs(fig.pivot[B.ARM_L * 3]!) * 100 - x
    const [ly, lz] = spin(-all, dy, dz)
    const [a, b] = [shoulder[0] - elbow[0], elbow[0] - fig.hold[1] * 100]
    const far = min(a + b - 0.2, max(abs(a - b) + 0.5, Math.hypot(ly, lz, side)))
    const bend = Math.acos(max(-1, min(1, (far * far - a * a - b * b) / (2 * a * b))))
    const fwd = Math.atan2(lz, -ly) - Math.atan2(b * sin(bend), a + b * cos(bend))
    const turn = Math.asin(max(-0.7, min(0.85, side / max(5, abs(lz)))))
    p.arm(s, fwd, -p.rest * max(0, 1 - abs(fwd) * 0.8), bend, 0, turn)
  })
}

/** Nogi na pedałach: `f` to faza korby */
const pedal = (p: Pose, f: number): void =>
  both(s => void p.leg(s, 0.95 + sin(f) * s * 0.5, 0.06, -0.3 - cos(f) * s * 0.25).shift(s > 0 ? B.LEG_L : B.LEG_R, 0, cos(f) * s * 1.6))

/** Jazda. `f` to faza kół, `speed` 0-1, `steer` skręt -1..1. */
export function ride(p: Pose, gear: GearId, t: number, f: number, speed: number, steer: number, fig: Figure): void {
  saddle(p, gear, t, f, speed, steer, fig)
  if (fig.species === 'czlowiek') holdBars(p, gear, fig, steer)
}

function saddle(p: Pose, gear: GearId, t: number, f: number, speed: number, steer: number, fig: Figure): void {
  const {how, up, back = 0, lean = 0, rush = 0, arm = 1.1, elbow = 0.35, leg, shake: engine = 0, ...seat} = SEATS[gear]
  const shake = sin(t * 38) * 0.18 * (0.4 + speed)
  const tilt = lean + speed * rush
  const lift = up - fig.seat * 100
  const hold = seat.grip === undefined ? 0 : grip(fig, seat.grip)
  switch (how) {
    case 'stoi': {
      p.shift(B.ROOT, 0, up - 0.4 + sin(t * 3) * 0.15, -back)
      p.turn(B.ROOT, tilt, leg ? 0 : 0.22)
        .turn(B.CHEST, 0.06, leg ? 0 : -0.1)
        .turn(B.HEAD, -0.12, (leg ? 0 : -0.12) + steer * 0.3)
      if (leg) both(s => p.leg(s, ...leg))
      else p.leg(1, 0.2, -0.05, 0).leg(-1, -0.28, 0.05, 0.1)
      both(s => p.arm(s, arm, 0, elbow, 0, hold))
      mood(p, speed > 0.6 ? 'radosc' : 'luz')
      return
    }
    case 'bokiem': {
      const sway = sin(t * 2.1) * 0.06
      p.shift(B.ROOT, 0, up - 0.6 + sin(t * 3) * 0.15)
      p.turn(B.ROOT, 0.08 + speed * 0.06, 1.2, sway)
        .turn(B.CHEST, 0.12, -0.3)
        .turn(B.HEAD, -0.12, -0.75 + steer * 0.3)
      both(s => {
        p.leg(s, 0.05, 0.3, 0)
        p.arm(s, 0.1, 0.7 + s * sway * 3 + speed * 0.3, 0.3, 0.2)
      })
      mood(p, speed > 0.6 ? 'radosc' : 'luz')
      return
    }
    case 'lyzwy': {
      // Odpycha się raz jedną, raz drugą nogą, a stojąc tylko lekko się kołysze
      const u = t * (2 + speed * 3.4)
      const k = 0.12 + min(1, speed * 1.6) * 0.88
      const swing = sin(u) * k
      p.shift(B.ROOT, -swing * 1.6, up - 0.3 - k * 0.9)
      p.turn(B.ROOT, 0.08 + speed * 0.24, swing * 0.14, swing * 0.09)
        .turn(B.CHEST, 0.08, -swing * 0.2)
        .turn(B.HEAD, -0.14 - speed * 0.14, steer * 0.3 + swing * 0.06)
      both(s => {
        const push = max(0, swing * s)
        p.leg(s, 0.22 * k - push * 0.75, 0.05 + push * 0.42, push * 0.3)
        p.arm(s, swing * s * 0.95 + 0.1, 0.24, 0.5)
      })
      mood(p, speed > 0.5 ? 'radosc' : 'wysilek')
      return
    }
    case 'balans': {
      const sway = sin(t * 2.7) * 0.07 + sin(t * 4.3) * 0.03
      p.shift(B.ROOT, sin(f) * 0.3, lift).turn(B.ROOT, tilt, 0, sway)
      p.turn(B.CHEST, 0.05, 0, -sway * 0.7).turn(B.HEAD, -0.08, steer * 0.3, -sway * 0.6)
      pedal(p, f)
      both(s => p.arm(s, 0.1, 1.25 + s * sway * 4, 0.1, 0.25))
      mood(p, speed > 0.6 ? 'smiech' : 'wysilek')
      return
    }
    case 'pedaluje':
      p.shift(B.ROOT, sin(f) * 0.35, lift, -back).turn(B.ROOT, tilt, 0, sin(f) * 0.05)
      p.turn(B.CHEST, 0.16, -sin(f) * 0.06).turn(B.HEAD, -0.12 - tilt * 0.9, steer * 0.3)
      pedal(p, f)
      both(s => p.arm(s, arm, 0, elbow, 0, hold))
      mood(p, 'wysilek', speed)
      return
    default: {
      const rock = how === 'buja' ? rocking(f * CRANK) : 0
      p.shift(B.ROOT, 0, lift + shake * engine, -back + sin(rock) * (up - 4))
      p.turn(B.ROOT, tilt + rock)
      p.turn(B.CHEST, 0.06 + shake * 0.05 - rock * 0.5).turn(B.HEAD, -0.08 + sin(t * 38 + 1) * 0.02, steer * 0.4, shake * 0.08 * engine)
      both(s => {
        p.leg(s, ...(leg ?? ([1.2, 0.2, -0.2] as const)))
        p.arm(s, arm + steer * s * 0.25, 0, elbow, 0, hold)
      })
      mood(p, tilt > 0.13 ? 'smiech' : 'radosc', 0.9)
    }
  }
}

// --- Tłum ---

export type Wait = 'stoi' | 'zegarek' | 'telefon' | 'gazeta' | 'walizka' | 'gada' | 'slucha' | 'wyglada' | 'marznie' | 'kawa' | 'jaskinia'

/** Ktoś, kto dopiero wyszedł z jaskini: słońce razi, własne ręce dziwią, a po głowie wypada się podrapać */
function caveman(p: Pose, t: number): void {
  const u = (t % 16) / 4
  const phase = floor(u)
  const k = swell(u - phase, 0.16, 0.16)
  switch (phase) {
    case 0:
      // Dłoń nad oczami i rozglądanie się, mrużąc oko
      p.arm(-1, 0.35 * k, 1.5 * k, 0, 2.4 * k).add(B.HEAD, -0.05 * k, sin((u - phase) * TAU) * 0.55 * k)
      p.add(B.CHEST, 0.1 * k, sin((u - phase) * TAU) * 0.2 * k)
      mood(p, 'wysilek', 0.8 * k)
      break
    case 1:
      // Pięć palców. U drugiej ręki też pięć.
      both(s => p.arm(s, 0.85 * k, 0.06, 1.25 * k, 0, (0.18 + sin(t * 3 + s) * 0.14) * k))
      p.add(B.HEAD, 0.32 * k, sin(t * 2.2) * 0.22 * k).shift(B.PUPILS, sin(t * 2.2) * 0.5 * k, -0.6 * k)
      mood(p, 'szok', 0.5 * k)
      break
    case 2:
      p.arm(-1, 0.5 * k, 1.55 * k, 0, (2.25 + sin(t * 20) * 0.12) * k).add(B.HEAD, 0.06 * k, 0.12 * k, -0.18 * k)
      p.shift(B.PUPILS, -0.5 * k, 0.6 * k)
      break
    default:
      // Coś szczęknęło za plecami
      p.add(B.HEAD, -0.05 * k, 0.95 * k)
        .add(B.CHEST, 0, 0.42 * k)
        .shift(B.ROOT, 0, -0.8 * k)
      both(s => p.arm(s, 0.25 * k, 0.4 * k, 0.9 * k).leg(s, 0.05 * k, 0.12 * k))
      mood(p, 'szok', 0.75 * k)
  }
}

/** Czekanie na pociąg. Każdy robi swoje, a co jakiś czas wszyscy zerkają na tor (`track` to kierunek toru względem ciała). */
export function wait(p: Pose, kind: Wait, t: number, seed: number, fig: Figure, track: number): void {
  const look = swell(((t + seed * 1.9) % 13) / 2.4, 0.2, 0.2)
  const peek = ((t + seed * 1.9) % 13) / 2.4 < 1 ? look : 0
  idle(p, t, seed)
  switch (kind) {
    case 'zegarek':
      p.arm(1, 1.25, 0, 1.35, 0, 0.55).turn(B.HEAD, 0.34 * (1 - peek), 0.2 * (1 - peek))
      p.leg(-1, 0.1, 0.08, -max(0, sin(t * 12)) * 0.5)
      mood(p, 'zlosc', 0.7)
      break
    case 'telefon':
      p.arm(-1, 0.85, 0, 1.45, 0, 0.4)
        .turn(B.HEAD, 0.4 * (1 - peek), -0.12 * (1 - peek))
        .shift(B.PUPILS, 0, -0.5)
      p.turn(B.CHEST, 0.1)
      break
    case 'gazeta':
      both(s => p.arm(s, 0.95, 0.06, 1, 0, 0.3))
      p.turn(B.HEAD, 0.2 * (1 - peek), sin(t * 0.8) * 0.12)
      break
    case 'walizka':
      p.reset(p.rest)
      sit(p, t, seed)
      p.shift(B.ROOT, 0, 11 - fig.seat * 100)
      break
    case 'gada': {
      const s: Side = floor(t / 1.7) % 2 ? 1 : -1
      p.arm(s, 0.8 + sin(t * 5) * 0.3, 0.3, 1 + sin(t * 7) * 0.3, 0, 0.1).add(B.CHEST, 0.04, sin(t * 2) * 0.12)
      p.turn(B.HEAD, sin(t * 5) * 0.08, sin(t * 2.3) * 0.12, sin(t * 1.7) * 0.08)
      mood(p, floor(t / 4 + seed) % 3 ? 'radosc' : 'szok', 0.7)
      talk(p, t + seed, 0.9)
      return
    }
    case 'slucha':
      p.arm(1, 0.7, 0, 1.5, 0, 0.75).arm(-1, 0.75, 0, 1.4, 0, 0.8)
      p.turn(B.HEAD, max(0, sin(t * 3.4)) * 0.16, 0, 0.1)
      if (floor(t / 5 + seed) % 3 === 0) mood(p, 'smiech', 0.6)
      return
    case 'wyglada': {
      // Na palcach i podskok, bo może już widać
      const j = max(0, sin(t * 2.6 + seed)) ** 6
      p.shift(B.ROOT, 0, 1 + j * 5).turn(B.CHEST, 0.12)
      p.arm(-1, 1.4, 0.9, 1.9, 0, 0.1)
      both(s => p.leg(s, 0, 0.04, 0.35))
      p.turn(B.HEAD, -0.06, sin(t * 0.7 + seed) * 0.5)
      mood(p, 'szok', 0.35)
      return
    }
    case 'jaskinia':
      caveman(p, t)
      return
    case 'marznie': {
      const s = sin(t * 34) * 0.05
      both(q => p.arm(q, 0.75, 0, 1.75 + s, 0, 0.75))
      p.add(B.ROOT, 0, 0, s).shift(B.ROOT, sin(t * 6) * 0.5, abs(sin(t * 6)) * 0.9)
      both(q => p.leg(q, 0, 0.02, max(0, sin(t * 6) * q) * 0.4))
      p.size(B.EYES, 1, 0.75, 1)
      break
    }
    case 'kawa': {
      const sip = swell(((t + seed) % 6) / 1.8)
      const k = ((t + seed) % 6) / 1.8 < 1 ? sip : 0
      p.arm(-1, 0.85 + 0.5 * k, 0, 1.35 + 0.5 * k, 0, 0.3 + 0.2 * k).turn(B.HEAD, -0.12 * k)
      mood(p, 'luz', 0.8)
      break
    }
    default:
  }
  p.add(B.HEAD, -0.04 * peek, track * peek)
  if (peek > 0.2) p.shift(B.PUPILS, max(-0.7, min(0.7, track)) * peek, 0)
}

/** Prawa łapa trzyma parasol albo telefon także w ruchu */
export function carry(p: Pose, what: 'parasol' | 'telefon' | 'walizka'): void {
  if (what === 'parasol') p.arm(-1, 0.72, 0.02, 1.62, 0, 0.2)
  else if (what === 'telefon') p.arm(-1, 0.85, 0, 1.45, 0, 0.4).add(B.HEAD, 0.3)
  else p.arm(1, 0, 0.12, 0.05)
}

/** Trafienie śnieżką */
export function hitBy(p: Pose, t: number): void {
  const k = exp(-t * 3)
  p.turn(B.ROOT, -0.24 * k, sin(t * 16) * 0.12 * k).turn(B.HEAD, -0.34 * k, sin(t * 22) * 0.4 * k, sin(t * 17) * 0.2 * k)
  both(s => p.arm(s, 0.5 * k, 0.9 * k, 0.4))
  p.shift(B.ROOT, 0, max(0, 1 - abs(t - 0.12) * 8) * 2.4)
  mood(p, t < 0.7 ? 'szok' : 'zlosc', 1)
}

// --- Ekran startowy ---

export type Trick = 'podskok' | 'czapka' | 'okulary' | 'obrot' | 'taniec' | 'salut'
export const TRICK_TIME: Record<Trick, number> = {podskok: 0.9, czapka: 1.5, okulary: 1.4, obrot: 1.2, taniec: 3.8, salut: 1.6}

/** Reakcja na zmianę wyglądu */
export function trick(p: Pose, kind: Trick, t: number, fig: Figure): void {
  const u = min(1, t / TRICK_TIME[kind])
  const k = swell(u, 0.2, 0.25)
  switch (kind) {
    case 'podskok': {
      const fly = u > 0.2 && u < 0.7 ? sin(((u - 0.2) / 0.5) * PI) : 0
      const crouch = u <= 0.2 ? sin((u / 0.2) * PI) : u >= 0.7 ? sin(((u - 0.7) / 0.3) * PI) : 0
      p.shift(B.ROOT, 0, fly * 13 - crouch * 2.4).squash(B.CHEST, fly * 0.08 - crouch * 0.12)
      both(s => {
        p.arm(s, 0.1, fly * 2.2 + crouch * 0.2, 0, fly * 0.4)
        p.leg(s, crouch * 0.5 - fly * 0.15, 0.06 + fly * 0.3, fly * 0.6 - crouch * 0.5)
      })
      p.shift(B.HAT, 0, max(0, sin((u - 0.35) * 8)) * 2.4 * (u > 0.35 && u < 0.74 ? 1 : 0))
      mood(p, 'radosc')
      if (fly) p.size(B.MOUTH, 0).size(B.GAPE, 1, 0.8, 1)
      break
    }
    case 'czapka':
      both(s => p.arm(s, 0.45 * k, 1.75 * k, 0, 1.9 * k + sin(t * 14) * 0.05 * k))
      p.turn(B.HEAD, 0.05 * k, 0, sin(t * 11) * 0.09 * k)
        .turn(B.HAT, 0, sin(t * 11) * 0.22 * k, sin(t * 11 + 1) * 0.08 * k)
        .shift(B.HAT, 0, abs(sin(t * 11)) * 0.9 * k)
      p.shift(B.PUPILS, 0, 0.7 * k)
      mood(p, 'radosc')
      break
    case 'okulary':
      p.arm(-1, 1.7 * k, 0.5 * k, 1.75 * k, 0, 0.3 * k).arm(1, -0.2 * k, 0.35 * k, 1.1 * k, 0, 0.4 * k)
      p.turn(B.HEAD, -0.14 * k, 0.18 * k, 0.12 * k).turn(B.CHEST, -0.06 * k, 0.2 * k)
      mood(p, 'luz')
      break
    case 'obrot':
      p.turn(B.ROOT, 0, ease(u) * TAU).shift(B.ROOT, 0, abs(sin(u * PI * 2)) * 2.4)
      both(s => {
        p.arm(s, 0, 1.25 * k, 0.2)
        p.leg(s, s * 0.25 * k, 0.05)
      })
      mood(p, 'radosc')
      break
    case 'taniec':
      dance(p, t)
      break
    case 'salut':
      gesture(p, 'salutuje', t * 1.4, fig, 1)
      mood(p, 'radosc')
  }
}
