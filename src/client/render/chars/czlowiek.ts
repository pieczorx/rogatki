import {type BodyId, HAIR_COLORS, type HumanLook, SKINS} from '../../../shared/ludzie.ts'
import {shade} from '../kit.ts'
import {CALM, type Gait, joints, mirrorPivots, oval, trunk, waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {bend, Clay, type P3, type Ring, ringAt} from './clay.ts'
import {face} from './czlowiek-twarz.ts'
import {beard, hair} from './czlowiek-wlosy.ts'
import {armSkin, type Girth, type HumanRig, type Piece, radiusAt} from './krawiec.ts'

/** Miary sylwetki w setnych pola. Grubości rąk i nóg podane są na stałych miejscach, żeby każdy krój pasował na każdego. */
interface Build {
  /** Kość biodrowa: odległość nogi od osi i wysokość */
  hip: readonly [number, number]
  /** Udo, kolano, łydka, kostka */
  leg: readonly [number, number, number, number]
  shoulder: readonly [number, number]
  /** Bark, łokieć, przedramię, nadgarstek */
  arm: readonly [number, number, number, number]
  /** Od barku do końca dłoni */
  reach: number
  torso: readonly Ring[]
  waist: number
  neck: number
  chin: number
  /** Głowa: szerokość szczęki i całość */
  jaw: number
  head: number
  hand: number
  foot: P3
  gait: Gait
}

const BUILDS: Record<BodyId, Build> = {
  zwykla: {
    hip: [3.8, 12.6],
    leg: [3.2, 2.45, 2.5, 1.75],
    shoulder: [8.1, 24.8],
    arm: [2.15, 1.65, 1.75, 1.25],
    reach: 14.2,
    torso: [
      {y: 10.2, x: 4.8, f: 3.8, b: 4.3, pow: 2.4},
      {y: 12.8, x: 7, f: 5, b: 5.5, pow: 2.5},
      {y: 17, x: 6.2, f: 4.8, b: 4.4, pow: 2.4},
      {y: 21.8, x: 7.6, f: 5.8, b: 5.2, pow: 2.7},
      {y: 25.4, x: 7.7, f: 4.9, b: 5, pow: 2.7},
      {y: 27.8, x: 5, f: 3.8, b: 4.1, pow: 2.3},
      {y: 29.6, x: 3.2, f: 3, b: 3.2, pow: 2}
    ],
    waist: 16.4,
    neck: 3,
    chin: 29.4,
    jaw: 1,
    head: 1,
    hand: 1,
    foot: [2.4, 2.5, 4.3],
    gait: {...CALM, waddle: 0.7, tail: 0.9}
  },
  drobna: {
    hip: [3.2, 11.6],
    leg: [2.6, 2, 2.05, 1.45],
    shoulder: [6.6, 22.4],
    arm: [1.7, 1.35, 1.4, 1.05],
    reach: 12.6,
    torso: [
      {y: 9.4, x: 4.2, f: 3.3, b: 3.7, pow: 2.4},
      {y: 11.8, x: 6.1, f: 4.3, b: 4.7, pow: 2.5},
      {y: 15.4, x: 5, f: 4, b: 3.7, pow: 2.4},
      {y: 19.6, x: 6.1, f: 4.8, b: 4.3, pow: 2.6},
      {y: 22.9, x: 6.2, f: 4.1, b: 4.2, pow: 2.6},
      {y: 25.2, x: 4.1, f: 3.2, b: 3.5, pow: 2.3},
      {y: 27, x: 2.7, f: 2.6, b: 2.8, pow: 2}
    ],
    waist: 14.8,
    neck: 2.5,
    chin: 26.8,
    jaw: 0.93,
    head: 0.95,
    hand: 0.88,
    foot: [2.1, 2.2, 3.8],
    gait: {...CALM, waddle: 0.6, hop: 1.25, pace: 1.12, tail: 1.1}
  },
  wysoka: {
    hip: [3.7, 16.4],
    leg: [2.9, 2.2, 2.35, 1.65],
    shoulder: [7.8, 30],
    arm: [1.95, 1.5, 1.6, 1.2],
    reach: 16.6,
    torso: [
      {y: 13.8, x: 4.7, f: 3.6, b: 4.1, pow: 2.4},
      {y: 16.6, x: 6.6, f: 4.6, b: 5.1, pow: 2.5},
      {y: 21.4, x: 5.7, f: 4.4, b: 4.1, pow: 2.4},
      {y: 26.8, x: 7.2, f: 5.3, b: 4.9, pow: 2.7},
      {y: 30.7, x: 7.4, f: 4.5, b: 4.7, pow: 2.7},
      {y: 33.2, x: 4.7, f: 3.5, b: 3.9, pow: 2.3},
      {y: 35.2, x: 3, f: 2.8, b: 3, pow: 2}
    ],
    waist: 20.8,
    neck: 2.8,
    chin: 35,
    jaw: 0.95,
    head: 0.94,
    hand: 1.02,
    foot: [2.4, 2.4, 4.7],
    gait: {...CALM, waddle: 0.6, swing: 0.92, pace: 0.92}
  },
  krepa: {
    hip: [4.5, 11.6],
    leg: [3.9, 3, 3.05, 2.1],
    shoulder: [10, 24.2],
    arm: [2.9, 2.2, 2.35, 1.6],
    reach: 14.4,
    torso: [
      {y: 9.2, x: 5.6, f: 4.6, b: 5, pow: 2.4},
      {y: 11.8, x: 8.2, f: 6, b: 6.2, pow: 2.5},
      {y: 16.4, x: 7.8, f: 6, b: 5.4, pow: 2.5},
      {y: 21.2, x: 9.6, f: 7.2, b: 6.2, pow: 2.8},
      {y: 25, x: 9.6, f: 5.9, b: 5.9, pow: 2.8},
      {y: 27.6, x: 6.6, f: 4.7, b: 5, pow: 2.3},
      {y: 29.2, x: 4.2, f: 3.8, b: 4.1, pow: 2}
    ],
    waist: 16,
    neck: 4,
    chin: 28.8,
    jaw: 1.1,
    head: 1,
    hand: 1.18,
    foot: [2.9, 2.7, 4.6],
    gait: {...CALM, waddle: 1.25, swing: 0.92}
  },
  okragla: {
    hip: [4.6, 11],
    leg: [4, 3, 3, 2.05],
    shoulder: [8.7, 24.2],
    arm: [2.7, 2.05, 2.1, 1.45],
    reach: 13.6,
    torso: [
      {y: 7.8, x: 5.6, f: 5, b: 5, pow: 2.3},
      {y: 11, x: 9.4, f: 8.4, b: 7, pow: 2.3},
      {y: 15.8, x: 10.4, f: 10, b: 7.2, pow: 2.3},
      {y: 20.8, x: 9.2, f: 8.2, b: 6.2, pow: 2.4},
      {y: 25, x: 7.9, f: 5.6, b: 5.4, pow: 2.5},
      {y: 27.6, x: 5.4, f: 4.2, b: 4.5, pow: 2.3},
      {y: 29.2, x: 3.7, f: 3.5, b: 3.7, pow: 2}
    ],
    waist: 15.6,
    neck: 3.5,
    chin: 28.8,
    jaw: 1.16,
    head: 1,
    hand: 1.02,
    foot: [2.7, 2.6, 4.3],
    gait: {...CALM, waddle: 1.6, swing: 0.84, tail: 0.8}
  }
}

/** Głowa od brody: płaskie czoło, cofnięte oczodoły, kości policzkowe i wyraźna szczęka */
const SKULL: readonly Ring[] = [
  {y: 0, x: 3.8, f: 5.6, b: 0.6, z: 1.6, pow: 2.1},
  {y: 1.6, x: 6.2, f: 8.4, b: 4.8, pow: 2.15},
  {y: 4.8, x: 8.8, f: 9.2, b: 8.2, pow: 2.4},
  {y: 8.2, x: 10.1, f: 9.5, b: 9.8, pow: 2.5},
  {y: 11.4, x: 10.2, f: 8.9, b: 10.3, pow: 2.6},
  {y: 14.4, x: 10.3, f: 9.4, b: 10.4, pow: 2.6},
  {y: 17.8, x: 9, f: 8.3, b: 9.2, pow: 2.5},
  {y: 20.2, x: 5.4, f: 5, b: 5.7, pow: 2.3}
]
const TALL = 21

/** Dłoń: płaska, z czterema palcami i kciukiem. Rękawice rysują ją tak samo, tylko grubszą. */
export function hand(rig: HumanRig, color: string, grow = 0): void {
  const {c} = rig
  const {at, size: s} = rig.hand
  const [x, y, z] = at
  const dark = shade(color, 0.93)
  c.pair(() => {
    c.bone(B.HAND_L).slab([x, y - 1.5 * s, z + 0.1], [1.75 * s + grow * 2, 3.3 * s + grow, 3.3 * s + grow * 2], color, {
      r: 0.55,
      taper: 0.86
    })
    for (const [i, long] of [2, 2.4, 2.3, 1.8].entries()) {
      const fz = z + (1.32 - i * 0.84) * s
      c.bone(B.FINGERS_L)
      // Palce lekko zgięte do środka, jak u kogoś, kto zaraz coś weźmie
      c.limb(
        [
          {p: [x + 0.1, y - 2.8 * s, fz], r: 0.5 * s + grow},
          {p: [x - 0.1 * s, y - (2.9 + long * 0.5) * s, fz], r: 0.48 * s + grow},
          {p: [x - 0.85 * s, y - (2.9 + long) * s, fz], r: 0.36 * s + grow}
        ],
        i % 2 ? dark : color,
        {sides: 4, up: [0, 0, 1], turn: Math.PI / 4}
      )
    }
    c.bone(B.HAND_L).limb(
      [
        {p: [x - 0.1, y - 0.9 * s, z + 1.3 * s], r: 0.62 * s + grow},
        {p: [x - 0.35 * s, y - 2.3 * s, z + 2.35 * s], r: 0.58 * s + grow},
        {p: [x - 0.75 * s, y - 3.6 * s, z + 2.3 * s], r: 0.4 * s + grow}
      ],
      color,
      {sides: 5}
    )
  })
}

/** Bosa stopa: pięta, śródstopie i pięć palców, duży od środka */
function foot(rig: HumanRig, color: string): void {
  const {c} = rig
  const {at, size} = rig.foot
  const [x, , z] = at
  const [w, h, l] = size
  c.pair(() => {
    c.bone(B.FOOT_L)
    const made = c.part(() => {
      c.limb(
        [
          {p: [x, h * 0.4, z - l * 0.42], r: [w * 0.62, h * 0.42]},
          {p: [x, h * 0.62, z], r: [w * 0.76, h * 0.62]},
          {p: [x, h * 0.46, z + l * 0.6], r: [w * 0.88, h * 0.5]},
          {p: [x - 0.05, h * 0.32, z + l * 1.08], r: [w * 0.96, h * 0.36]}
        ],
        [color, shade(color, 1.03), color],
        {sides: 7, up: [0, 1, 0]}
      )
      for (let k = 0; k < 5; k++) {
        const big = k === 0
        const r = (big ? 0.34 : 0.235 - k * 0.012) * w
        c.ball(
          [x - w * 0.68 + (k ? 0.12 + k * 0.355 : 0) * w, r * 0.95, z + l * (big ? 1.3 : 1.33 - k * 0.055)],
          [r, r, r * 1.45],
          big ? shade(color, 1.05) : k % 2 ? shade(color, 0.95) : color,
          {sides: 5, rings: 3}
        )
      }
    })
    c.warp(made, p => [p[0], Math.max(0, p[1]), p[2]])
  })
}

function bodyParts(rig: HumanRig, b: Build): void {
  const {c, tone, hides} = rig
  const {skin, dark} = tone
  const [sx, sy, sz] = rig.shoulder

  if (!hides('tors') || !hides('biodra')) {
    const body = trunk(c, rig.torso, b.waist, skin)
    if (!hides('tors')) {
      // Pępek i obojczyki: dwa drobiazgi, bez których tors jest pudełkiem
      c.stain(body, oval(0, b.waist + 0.7, 0.5, 0.7, 6), shade(dark, 0.86))
      const top = ringAt(rig.torso, sy + 1.6)
      c.pair(() =>
        c.bone(waistSkin(c)).stripe(
          [
            [0.9, sy + 1.3, (top.z ?? 0) + top.f + 0.28],
            [3.2, sy + 1.9, (top.z ?? 0) + top.f * 0.94 + 0.2],
            [5.2, sy + 1.7, (top.z ?? 0) + top.f * 0.72 + 0.2]
          ],
          0.32,
          dark
        )
      )
    }
    if (!hides('biodra')) {
      // Kto wyszedł bez spodni, ma figowy listek
      const y = rig.leg.at[1] + 1.2
      c.stain(
        body,
        [
          [-20, 0],
          [20, 0],
          [20, y],
          [-20, y]
        ],
        '#efe7d6'
      )
      c.stain(
        body,
        [
          [-20, 0],
          [20, 0],
          [20, y],
          [-20, y]
        ],
        '#efe7d6',
        'tyl'
      )
      const f = ringAt(rig.torso, y - 1.4)
      c.bone(B.ROOT).plate(
        [
          [0, -2.6],
          [1.5, -1.4],
          [2.7, -1.5],
          [2, 0.1],
          [2.4, 1.4],
          [0.9, 1.1],
          [0, 2.4],
          [-0.9, 1.1],
          [-2.4, 1.4],
          [-2, 0.1],
          [-2.7, -1.5],
          [-1.5, -1.4]
        ],
        // Spod koszulki wystaje, zamiast ją przebijać
        [0, y - (hides('tors') ? 4 : 1.7), (f.z ?? 0) + f.f + 0.5],
        [1, 0, 0],
        [0, 1, 0.1],
        0.5,
        '#5f9a3f'
      )
    }
  }
  if (!hides('szyja')) {
    const {low, high, r} = rig.neck
    c.bone(bend(B.CHEST, B.HEAD, 1, low + 0.8, high - 0.4)).stack(
      [
        {y: low - 0.6, x: r * 1.12, f: r * 1.05, b: r * 1.12, z: -0.2, pow: 2},
        {y: high, x: r, f: r, b: r * 1.05, z: 0.2, pow: 2}
      ],
      8,
      shade(dark, 0.98)
    )
  }

  const armAt = (y: number): {p: P3; r: number} => ({p: [sx, y, sz], r: radiusAt(rig.arms, y)})
  const [r0] = b.arm
  const upper = [{p: [sx - 0.5, sy + r0 * 0.75, sz] as P3, r: r0 * 0.6}, armAt(sy), armAt(sy - (sy - rig.elbow) * 0.55), armAt(rig.elbow)]
  const lower = [armAt(rig.elbow), armAt(rig.elbow - (rig.elbow - rig.wrist) * 0.4), armAt(rig.wrist)]
  const [noArm, noFore] = [hides('ramie'), hides('przedramie')]
  if (!noArm || !noFore)
    c.pair(() => c.bone(armSkin(rig)).limb(noArm ? lower : noFore ? upper : [...upper, ...lower.slice(1)], skin, {sides: 7, up: [0, 0, 1]}))
  if (!hides('dlon')) hand(rig, skin)

  const [lx, ly, lz] = rig.leg.at
  const legAt = (y: number, dz = 0): {p: P3; r: number} => ({p: [lx, y, lz + dz], r: radiusAt(rig.legs, y)})
  const thigh = [{p: [lx - 0.3, ly + 1.2, lz] as P3, r: b.leg[0] * 0.86}, legAt(ly - 1.4), legAt(rig.knee, 0.25)]
  const shin = [legAt(rig.knee, 0.25), legAt(rig.legs[2]!.y, -0.3), legAt(rig.ankle)]
  const [noThigh, noShin] = [hides('udo'), hides('lydka')]
  if (!noThigh || !noShin)
    c.pair(() => c.bone(B.LEG_L).limb(noThigh ? shin : noShin ? thigh : [...thigh, ...shin.slice(1)], skin, {sides: 7, up: [0, 0, 1]}))
  if (!hides('stopa')) foot(rig, skin)
}

/** Ciało bez ubrania. `hides` mówi, co zakryją ubrania, więc tego nie rzeźbimy. */
export function human(look: HumanLook, hides: (piece: Piece) => boolean): HumanRig {
  const b = BUILDS[look.body]
  const c = new Clay()
  const skin = SKINS[look.skin]!.color
  const hairColor = HAIR_COLORS[look.hairColor]!.color
  const [hx, hy] = b.hip
  const [sx, sy] = b.shoulder
  const {chin, head: k} = b
  const ankle = b.foot[1] * 0.95
  const knee = ankle + (hy - ankle) * 0.46
  const elbow = sy - b.reach * 0.42
  const wrist = sy - b.reach * 0.79
  const girth = (list: readonly (readonly [number, number])[]): Girth[] => list.map(([y, r]) => ({y, r}))
  c.skull = SKULL.map(r => ({
    ...r,
    y: chin + r.y * k,
    x: r.x * k * (r.y < 9 ? b.jaw : 1 + (b.jaw - 1) * 0.3),
    f: r.f * k,
    b: r.b * k,
    z: (r.z ?? 0) * k
  }))
  c.fold = b.waist
  const pivot = joints({
    ROOT: [0, hy, 0],
    CHEST: [0, b.waist + 0.4, 0],
    HEAD: [0, chin + 0.6, -0.4],
    ARM_L: [sx, sy, 0],
    HAND_L: [sx, elbow, 0],
    FINGERS_L: [sx - 0.25 * b.hand, wrist - 2.75 * b.hand, 0],
    LEG_L: [hx, hy, 0],
    HEM: [0, hy, 0],
    FOOT_L: [hx, ankle, 0]
  })
  const rig: HumanRig = {
    c,
    pivot,
    look,
    hides,
    tone: {skin, dark: shade(skin, 0.86), hair: hairColor, shadow: shade(hairColor, 0.78)},
    torso: b.torso,
    wear: {low: b.torso[0]!.y, waist: b.waist - 0.6, high: b.torso.at(-1)!.y - 0.8},
    shoulder: [sx, sy, 0],
    arm: {length: b.reach, r: b.arm[0]},
    arms: girth([
      [sy, b.arm[0]],
      [elbow, b.arm[1]],
      [elbow - (elbow - wrist) * 0.4, b.arm[2]],
      [wrist, b.arm[3]]
    ]),
    leg: {at: [hx, hy, 0], r: b.leg[0]},
    legs: girth([
      [hy - 1, b.leg[0]],
      [knee, b.leg[1]],
      [ankle + (knee - ankle) * 0.55, b.leg[2]],
      [ankle, b.leg[3]]
    ]),
    elbow,
    wrist,
    knee,
    ankle,
    neck: {low: b.torso.at(-2)!.y, high: chin + 1.6, r: b.neck},
    hand: {at: [sx, wrist, 0], size: b.hand},
    foot: {at: [hx, 0, 0], size: b.foot},
    chin,
    scalp: chin + TALL * k,
    hold: [sx - 0.3, wrist - 3.4 * b.hand, 1],
    grip: [sx - 0.75 * b.hand - 1.2, wrist - 1.35 * b.hand, 0.05],
    crown: {at: [0, chin + 15.6 * k, -0.6], r: 10 * k, tilt: -0.1},
    eye: {x: 4.3 * k, y: chin + 11 * k, z: 0, r: 2.7 * k, side: 10.2 * k, back: -1},
    gait: b.gait
  }
  bodyParts(rig, b)
  const skull = c.part(() => c.bone(B.HEAD).stack(c.skull, 12, skin, {tip: rig.scalp, base: chin - 0.5}))
  face(rig, skull, k)
  hair(rig, k)
  beard(rig, skull, k)
  mirrorPivots(pivot)
  return rig
}
