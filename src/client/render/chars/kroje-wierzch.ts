import type {CutId} from '../../../shared/catalog/ubrania.ts'
import {hash} from '../../../shared/random.ts'
import {shade} from '../kit.ts'
import {waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {type P3, ringAt, type Skin} from './clay.ts'
import {armSkin, type Cut, dye, type HumanRig, radiusAt, shell, skirt, sleeves} from './krawiec.ts'
import {angleAt, buttons, coat, front, heart, lapels, pocket, sew, standing, zip} from './kroje-detale.ts'
import {putPrint} from './nadruki.ts'

const {PI, abs, cos, max, min, sin} = Math
const TAU = PI * 2
/** Zapięte pod szyję: chowa wszystko, co pod spodem */
const CLOSED = ['tors', 'ramie', 'przedramie', 'rekaw', 'rekaw-dol', 'pas', 'dol'] as const
/** Rozpięte: widać, co jest pod spodem, albo że nic */
const OPEN = ['ramie', 'przedramie', 'rekaw', 'rekaw-dol'] as const

/** Długość dołu liczona w udach: 0 = biodro, 1 = kolano, 2 = kostka */
const down = (rig: HumanRig, t: number): number => {
  const [hip, {knee, ankle}] = [rig.leg.at[1], rig]
  return t < 1 ? hip - (hip - knee) * t : knee - (knee - ankle) * (t - 1)
}

/** Rozpięty dół okrycia, który idzie za nogami */
function tails(rig: HumanRig, hem: number, gap: number, grow: number, flare: number, color: string, edge: string, inside?: string): void {
  const top = rig.leg.at[1] + 1.6
  const from = angleAt(rig, gap, top, grow)
  skirt(rig, {
    top,
    hem,
    grow,
    flare,
    from,
    to: TAU - from,
    cols: 12,
    rows: 3,
    color,
    edge,
    ...(inside ? {inside} : {})
  })
}

/** Rękaw z wałków: puchówka */
function puffed(rig: HumanRig, color: string, cuff: string, n: number): void {
  const {c, shoulder, wrist} = rig
  const [x, y, z] = shoulder
  const top = y + 0.9
  const step = (top - wrist - 0.6) / n
  const points: {p: P3; r: number}[] = [{p: [x - 0.7, top + 0.9, z], r: rig.arms[0]!.r * 0.7}]
  for (let i = 0; i < n; i++) {
    const a = top - i * step
    points.push({p: [x, a, z], r: radiusAt(rig.arms, a) + 0.75}, {p: [x, a - step / 2, z], r: radiusAt(rig.arms, a - step / 2) + 1.75})
  }
  points.push({p: [x, wrist + 0.7, z], r: radiusAt(rig.arms, wrist) + 0.8}, {p: [x, wrist - 0.3, z], r: radiusAt(rig.arms, wrist) + 0.7})
  c.pair(() => c.bone(armSkin(rig)).limb(points, [...points.slice(2).map(() => color), cuff], {sides: 7, up: [0, 0, 1]}))
}

/** Peleryna: na barkach trzyma się tułowia, a niżej łopocze na własnych kościach */
function cape(rig: HumanRig, color: string, lining: string, clasp: string): void {
  const {c, wear, shoulder, arms, pivot} = rig
  const back = ringAt(rig.torso, shoulder[1])
  const [sx, sy] = shoulder
  const wide = sx + arms[0]!.r + 1.1
  const deep = back.b + 1.5
  const hem = down(rig, 1.55)
  const middle = (sy + hem) / 2
  pivot[B.CAPE1] = [0, sy - 0.5, -deep]
  pivot[B.CAPE2] = [0, middle, -deep - 1]
  const skin: Skin = p => {
    if (p[1] > sy - 3) return [B.CHEST, B.CAPE1, min(1, max(0, (sy + 0.6 - p[1]) / 3.6))]
    return [B.CAPE1, B.CAPE2, min(1, max(0, (middle + 2 - p[1]) / 4))]
  }
  // Wysokość, pół szerokości, głębokość z tyłu i kąt, od którego zaczyna się materiał z przodu
  const rows = [
    [wear.high + 0.5, ringAt(rig.torso, wear.high).x + 0.7, ringAt(rig.torso, wear.high).b + 0.9, 0.45],
    [sy + arms[0]!.r * 0.9, sx + 0.4, deep * 0.92, 0.8],
    [sy - 1.4, wide, deep, 1.2],
    [sy - 5, wide + 0.4, deep + 0.7, 1.45],
    [middle, wide + 0.9, deep + 1.7, 1.55],
    [(middle + hem) / 2, wide + 1.6, deep + 2.5, 1.6],
    [hem, wide + 2.3, deep + 3.2, 1.62]
  ] as const
  const cols = 10
  const z = back.z ?? 0
  const spot = (k: number, i: number, out: number): P3 => {
    const [y, w, d, a0] = rows[k]!
    const a = a0 + ((TAU - a0 * 2) * i) / cols
    // Fałdy rosną ku dołowi
    const fold = k > 2 ? (i % 2 ? 0.5 : -0.35) * (k - 2) * 0.55 : 0
    return [
      sin(a) * (w + out + fold),
      y + (k === rows.length - 1 ? (i % 2 ? 0.7 : 0) : 0),
      z + cos(a) * ((cos(a) > 0 ? d * 0.86 : d) + out + fold)
    ]
  }
  c.bone(skin)
  const last = rows.length - 1
  for (let i = 0; i < cols; i++) {
    for (let k = 0; k < last; k++) {
      c.quad(spot(k + 1, i, 0), spot(k + 1, i + 1, 0), spot(k, i + 1, 0), spot(k, i, 0), color)
      if (k) c.quad(spot(k + 1, i + 1, -0.5), spot(k + 1, i, -0.5), spot(k, i, -0.5), spot(k, i + 1, -0.5), lining)
    }
    c.quad(spot(last, i, -0.5), spot(last, i + 1, -0.5), spot(last, i + 1, 0), spot(last, i, 0), clasp)
  }
  for (let k = 0; k < last; k++) {
    c.quad(spot(k + 1, cols, 0), spot(k + 1, cols, -0.5), spot(k, cols, -0.5), spot(k, cols, 0), lining)
    c.quad(spot(k + 1, 0, -0.5), spot(k + 1, 0, 0), spot(k, 0, 0), spot(k, 0, -0.5), lining)
  }
  // Stójka i spinka z łańcuszkiem
  shell(rig, wear.high - 1.6, wear.high + 1, t => 1 + t * 0.7, lining, {steps: 1})
  const y = wear.high - 1.8
  c.bone(waistSkin(c)).as({gloss: 0.7}, () => {
    c.pair(() => c.disc(front(rig, 2.5, y, 1.1), [0.3, 0.1, 1], 0.9, 0.6, clasp, {sides: 7, bevel: 0.25}))
    c.stripe([front(rig, 2.3, y - 0.1, 1.5), front(rig, 0, y - 0.9, 1.5), front(rig, -2.3, y - 0.1, 1.5)], 0.35, clasp)
  })
}

/** Futro: płaty o różnej grubości i kudły na brzegach */
function furry(rig: HumanRig, main: string, trim: string): void {
  const {c, wear, leg, wrist} = rig
  const tuft = (k: number, i: number): string => [main, shade(main, 1.09), shade(main, 0.92)][hash(i, k, 8) % 3]!
  const thick = (t: number, a: number): number => 1.5 + (hash(Math.round(a * 7), Math.round(t * 9), 5) % 5) * 0.24
  coat(rig, {low: leg.at[1] + 0.4, high: wear.high + 0.2, gap: () => 0, grow: thick, color: tuft, edge: main, cols: 13, rows: 6})
  const hem = (a: number): number => down(rig, 0.62) + ((hash(Math.round(a * 8), 6) % 4) - 1.5) * 0.45
  skirt(rig, {
    top: leg.at[1] + 1.4,
    hem,
    grow: 1.9,
    flare: 1.1,
    color: (k, i) => tuft(k + 7, i),
    cols: 14,
    rows: 2,
    inside: shade(main, 0.6)
  })
  sleeves(rig, {color: main, grow: 1.4, puff: 0.6, cuff: main})
  // Mankiety i kołnierz z dłuższym włosem
  const ring = (at: P3, r: number, fat: number, n: number, color: string): void => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const p: P3 = [at[0] + sin(a) * r, at[1], at[2] + cos(a) * r]
      c.spike(
        [p[0], p[1] + fat * 0.6, p[2]],
        [p[0] + sin(a) * fat, p[1] - fat, p[2] + cos(a) * fat],
        fat,
        i % 2 ? color : shade(color, 0.92),
        4
      )
    }
  }
  c.pair(() => {
    const [x, , z] = rig.shoulder
    const r = radiusAt(rig.arms, wrist) + 0.9
    c.bone(B.HAND_L).limb(
      [
        {p: [x, wrist + 1.9, z], r: r + 0.35},
        {p: [x, wrist + 0.9, z], r: r + 1},
        {p: [x, wrist, z], r: r + 0.4}
      ],
      [trim, shade(trim, 0.92)],
      {sides: 7, up: [0, 0, 1]}
    )
    ring([x, wrist + 0.7, z], r + 0.4, 0.65, 6, trim)
  })
  const base = ringAt(rig.torso, wear.high - 1)
  const n = 10
  c.bone(B.CHEST)
  c.limb(
    Array.from({length: n + 1}, (_, i) => {
      const a = 0.28 + ((TAU - 0.56) * i) / n
      const back = (1 - cos(a)) / 2
      return {
        p: [sin(a) * (base.x + 1.7), wear.high - 2.2 + back * 2, (base.z ?? 0) + cos(a) * (cos(a) > 0 ? base.f + 2 : base.b + 1.3)] as P3,
        r: 1.7 + (i % 2) * 0.35
      }
    }),
    Array.from({length: n + 2}, (_, i) => (i % 2 ? trim : shade(trim, 0.92))),
    {sides: 6}
  )
  c.pair(() => {
    for (let i = 0; i < 3; i++) {
      const p = front(rig, 1.1 + i * 0.7, wear.high - 3.4 + i * 1.1, 2.4)
      c.spike([p[0], p[1] + 0.8, p[2]], [p[0] - 0.2, p[1] - 2.4, p[2] + 0.4], 1.2, i % 2 ? shade(trim, 0.92) : trim, 4)
    }
  })
}

export const OUTER: Readonly<Partial<Record<CutId, Cut>>> = {
  kurtka: {
    covers: CLOSED,
    adds: {tors: 1.1, rece: 0.9},
    make: (rig, g) => {
      const {wear, leg} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const low = leg.at[1] - 0.4
      const cloth = shell(rig, low, wear.high + 0.2, t => 1.1 + sin(t * PI) * 0.5 + (1 - t) * 0.5, main)
      shell(rig, low - 0.4, low + 1.6, 1.85, second, {steps: 1})
      sleeves(rig, {color: main, grow: 0.95, puff: 0.6, cuff: second})
      zip(rig, low + 0.2, wear.high - 0.6, 1.75, trim)
      pocket(rig, 4, wear.waist + 0.8, [1.7, 2.2], 1.75, shade(main, 0.88))
      standing(rig, second, 2.2, 1.35)
      putPrint(rig, cloth, g, heart(rig))
    }
  },
  puchowka: {
    covers: CLOSED,
    adds: {tors: 1.9, rece: 1.5},
    make: (rig, g) => {
      const {wear, leg} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const [low, high] = [leg.at[1] - 0.2, wear.high - 0.6]
      const rolls = 4
      const step = (high - low) / rolls
      // Wałki puchu: każdy to osobna, wydęta obręcz
      const cloth = rig.c.part(() => {
        for (let i = 0; i < rolls; i++) {
          const y = low + i * step
          shell(rig, y - 0.15, y + step + 0.15, t => 1.05 + sin(t * PI) * 1.25, main, {steps: 3, sides: 11})
        }
      })
      puffed(rig, main, second, 3)
      zip(rig, low + 0.6, high, 2.25, trim)
      // Kołnierz jak dętka
      standing(rig, second, 2.6, 1.9)
      const base = ringAt(rig.torso, wear.high)
      const n = 8
      rig.c.bone(B.CHEST).limb(
        Array.from({length: n + 1}, (_, i) => {
          const a = (i / n) * TAU
          return {
            p: [sin(a) * (base.x + 1.6), wear.high + 0.1, (base.z ?? 0) + cos(a) * (cos(a) > 0 ? base.f + 1.6 : base.b + 1.5)] as P3,
            r: 1.5
          }
        }),
        second,
        {sides: 6, caps: 'brak'}
      )
      putPrint(rig, cloth, g, heart(rig))
    }
  },
  ramoneska: {
    covers: OPEN,
    adds: {tors: 1, rece: 0.8},
    make: (rig, g) => {
      const {c, wear, leg, shoulder, arms} = rig
      const [main, metal, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      const low = leg.at[1] + 1
      const gap = (y: number): number => 1.5 + max(0, (y - waist) / (high - waist)) * 1.7
      c.as({gloss: 0.45}, () => {
        const cloth = coat(rig, {low, high: high + 0.2, gap, grow: t => 1 + (1 - t) ** 2 * 1.2, color: main, edge: shade(main, 0.8)})
        sleeves(rig, {color: main, grow: 0.85, puff: 0.35, cuff: shade(main, 0.85)})
        lapels(rig, gap, waist + 1, 1.1, 3, shade(main, 1.18))
        shell(rig, high - 1.2, high + 1.1, t => 1.5 + t * 0.5, shade(main, 1.18), {steps: 1})
        // Pas z klamrą dynda, bo zapięty nikomu nie był potrzebny
        c.pair(() => {
          sew(
            rig,
            [
              [low + 0.2, gap(low) + 0.3, 7.2],
              [low + 1.7, gap(low) + 0.3, 7.2]
            ],
            1.95,
            shade(main, 0.82)
          )
          const [x, y, z] = shoulder
          c.bone(B.CHEST).slab([x - 0.9, y + arms[0]!.r + 0.95, z], [3.4, 0.6, 1.9], shade(main, 1.18), {r: 0.25, turn: [0, 0, -0.32]})
        })
        putPrint(rig, cloth, g)
      })
      c.as({gloss: 0.75}, () => {
        c.pair(() => {
          // Suwaki: na brzegu poły i skośny na kieszeni
          const edge = (y: number): P3 => front(rig, gap(y) + 0.1, y, 1.7)
          c.bone(waistSkin(c)).stripe([edge(low + 0.4), edge((low + waist) / 2), edge(waist + 0.8)], 0.3, metal)
          c.stripe([front(rig, 3.6, waist + 0.6, 1.3), front(rig, 5.4, waist + 3, 1.3)], 0.34, metal)
          c.disc([shoulder[0] - 0.2, shoulder[1] + arms[0]!.r + 1.2, 0], [0.3, 1, 0], 0.45, 0.4, metal, {sides: 5})
        })
        const at = front(rig, gap(low) + 0.8, low + 0.95, 2.6)
        c.bone(waistSkin(c)).slab(at, [1.9, 2, 0.5], trim, {r: 0.3})
      })
    }
  },
  marynarka: {
    covers: OPEN,
    adds: {tors: 0.95, rece: 0.7},
    make: (rig, g) => {
      const {c, wear, leg} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      const button = waist + 1.2
      const gap = (y: number): number => (y > button ? ((y - button) / (high - button)) * 2.9 : ((button - y) / (button - leg.at[1])) * 1.1)
      const cloth = coat(rig, {low: leg.at[1] + 0.8, high: high + 0.2, gap, grow: t => 0.95 + (1 - t) * 0.35, color: main, rows: 6})
      tails(rig, down(rig, 0.42), 1.1, 1.3, 0.7, main, shade(main, 0.86), second)
      sleeves(rig, {color: main, grow: 0.8, puff: 0.2, flare: 0.15, cuff: shade(main, 0.88), to: rig.wrist + 0.7})
      lapels(rig, gap, button, 1.05, 2.5, second)
      buttons(rig, 0.35, button - 0.3, button - 2.4, 2, 1.6, trim, 0.6)
      pocket(rig, 4.6, waist - 0.2, [1.6, 0.9], 1.2, shade(main, 0.9))
      // Poszetka
      const p = front(rig, 4.4, waist + (high - waist) * 0.6, 1.1)
      c.bone(waistSkin(c)).slab([p[0], p[1], p[2]], [2.3, 0.6, 0.6], shade(main, 0.88), {r: 0.15})
      c.spike([p[0] - 0.4, p[1] + 0.1, p[2] + 0.1], [p[0] - 0.7, p[1] + 1.6, p[2] + 0.1], 0.6, trim, 4)
      c.spike([p[0] + 0.4, p[1] + 0.1, p[2] + 0.1], [p[0] + 0.5, p[1] + 1.3, p[2] + 0.1], 0.55, shade(trim, 0.9), 4)
      putPrint(rig, cloth, g)
    }
  },
  plaszcz: {
    covers: CLOSED,
    adds: {tors: 1.2, rece: 0.95},
    make: (rig, g) => {
      const {c, wear, leg, shoulder, arms} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      const button = waist + (high - waist) * 0.5
      const gap = (y: number): number => max(0, (y - button) / (high - button)) * 2.2
      const cloth = coat(rig, {low: leg.at[1] + 0.8, high: high + 0.2, gap, grow: t => 1.15 + (1 - t) * 0.35, color: main, rows: 6})
      if (gap(high) > 0) shell(rig, button, high, 0.25, shade(second, 0.9))
      tails(rig, down(rig, 1.35), 0.35, 1.5, 2, main, shade(main, 0.86), shade(main, 0.6))
      sleeves(rig, {color: main, grow: 1, puff: 0.35, flare: 0.3, cuff: second})
      lapels(rig, gap, button, 1.3, 3.1, shade(main, 1.1))
      // Dwa rzędy guzików i pas z klamrą
      for (const x of [-2.1, 2.1]) buttons(rig, x, waist + 2.6, waist - 2.4, 2, 1.75, trim, 0.65)
      shell(rig, waist - 0.8, waist + 0.9, 2.15, second, {steps: 1})
      const at = front(rig, 0, waist, 2.35)
      c.bone(waistSkin(c)).as({gloss: 0.6}, () => c.slab([at[0], at[1], at[2] + 0.1], [2.4, 2.1, 0.5], trim, {r: 0.35}))
      c.pair(() => {
        const [x, y, z] = shoulder
        c.bone(B.CHEST).slab([x - 0.8, y + arms[0]!.r + 1.1, z], [3.6, 0.6, 2], shade(main, 0.88), {r: 0.25, turn: [0, 0, -0.3]})
      })
      pocket(rig, 4.8, leg.at[1] + 1.6, [1.6, 1], 1.7, shade(main, 0.9))
      putPrint(rig, cloth, g)
    }
  },
  futro: {
    covers: CLOSED,
    adds: {tors: 1.8, rece: 1.6},
    make: (rig, g) => {
      furry(rig, dye(g), dye(g, 1))
      const {waist} = rig.wear
      buttons(rig, 0, waist + 3.4, waist - 2.2, 3, 2.6, dye(g, 2), 0.85)
    }
  },
  kamizelka: {
    covers: [],
    adds: {tors: 0.95},
    make: (rig, g) => {
      const {wear, leg, shoulder} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      const low = leg.at[1] + 0.2
      const button = waist + (high - waist) * 0.42
      const gap = (y: number): number => max(0, (y - button) / (high - button)) * 2.5
      // Na barkach węższa, żeby pod pachą był prawdziwy wykrój
      const pit = shoulder[1] - 1.2
      const cloth = coat(rig, {
        low,
        high: high + 0.2,
        gap,
        grow: (t, a) => (abs(sin(a)) > 0.86 && low + (high - low) * t > pit && t < 0.95 ? 0.4 : t > 0.8 ? 1.25 : 1 + (1 - t) * 0.35),
        color: main,
        edge: second,
        cols: 13,
        rows: 6
      })
      shell(rig, low - 0.3, low + 0.8, 1.55, second, {steps: 1})
      zip(rig, low + 0.4, button, 1.15, trim)
      pocket(rig, 4.1, waist + 1.2, [1.7, 2.4], 1.15, shade(main, 0.9))
      pocket(rig, 4, waist + (high - waist) * 0.72, [1.4, 1.9], 1.05, shade(main, 0.9))
      putPrint(rig, cloth, g)
    }
  },
  peleryna: {
    covers: [],
    flaps: true,
    make: (rig, g) => cape(rig, dye(g), dye(g, 1), dye(g, 2))
  }
}
