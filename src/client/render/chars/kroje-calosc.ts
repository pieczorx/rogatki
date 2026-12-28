import type {CutId} from '../../../shared/catalog/ubrania.ts'
import {hash} from '../../../shared/random.ts'
import {shade} from '../kit.ts'
import {oval, waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {type P2, type P3, ringAt} from './clay.ts'
import {collar, type Cut, dye, type HumanRig, on, radiusAt, shell, skirt, sleeves, trousers, wrap} from './krawiec.ts'
import {buttons, coat, front, heart, lapels, pocket, points, sew, zip} from './kroje-detale.ts'
import {putPrint} from './nadruki.ts'

const {PI, abs, cos, max, sin} = Math
const FULL = ['tors', 'biodra', 'ramie', 'przedramie', 'udo', 'lydka', 'pas'] as const

/** Krótkie majtki pod sukienką */
const under = (rig: HumanRig, color: string): void =>
  void trousers(rig, {color, to: rig.leg.at[1] - 1.7, grow: 0.3, top: rig.wear.waist - 0.4})

/** Szarfa z kokardą z tyłu */
function bow(rig: HumanRig, y: number, grow: number, color: string): void {
  const {c} = rig
  const at = front(rig, 0, y, grow + 0.5, true)
  c.bone(waistSkin(c))
  c.pair(() => {
    c.limb(
      [
        {p: [0.2, at[1], at[2]], r: [0.5, 0.4]},
        {p: [2.4, at[1] + 1.1, at[2] - 0.7], r: [1.5, 0.55]},
        {p: [3.6, at[1] + 0.7, at[2] - 0.5], r: [1, 0.4]}
      ],
      [color, shade(color, 1.08)],
      {sides: 5, up: [0, 0, 1]}
    )
    c.limb(
      [
        {p: [0.4, at[1], at[2] - 0.2], r: [0.6, 0.3]},
        {p: [1.5, at[1] - 4.4, at[2] - 1.1], r: [1, 0.3]}
      ],
      shade(color, 0.9),
      {sides: 4, up: [0, 0, 1]}
    )
  })
  c.ball([0, at[1], at[2] - 0.3], [0.9, 0.9, 0.7], shade(color, 0.86), {sides: 6, rings: 3})
}

const costume = (print = ''): string => /postac:([a-z]+)/.exec(print)?.[1] ?? ''

export const WHOLES: Readonly<Partial<Record<CutId, Cut>>> = {
  skora: {
    covers: ['biodra'],
    adds: {tors: 0.9},
    make: (rig, g) => {
      const {c, wear, leg} = rig
      const [fur, dark, bone] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      const tuft = (k: number, i: number): string => [fur, shade(fur, 1.1), shade(fur, 0.9), dark][hash(i, k, 4) % 7] ?? fur
      // Przez lewe ramię: brzeg biegnie skosem od prawej pachy, z przodu i z tyłu tak samo
      const slant = (a: number): number => waist + (high - waist) * (0.56 + 0.44 * sin(a)) + (sin(a) > 0.55 ? 0.9 : 0)
      wrap(rig, {
        low: waist - 1,
        high: slant,
        grow: t => 1 + (1 - t) * 0.3,
        color: tuft,
        edge: shade(fur, 1.25),
        rows: 5,
        cols: 12,
        thick: 0.9
      })
      const hem = (a: number): number => leg.at[1] - 5.6 + ((hash(Math.round(a * 6), 3) % 5) - 2) * 0.75
      skirt(rig, {top: waist - 0.4, hem, grow: 1, flare: 1.6, color: (k, i) => tuft(k + 5, i), cols: 14, inside: dark})
      // Sznur z kłem zamiast klamry
      shell(rig, waist - 0.9, waist + 0.5, 1.7, dark, {steps: 1})
      const at = on(rig, waist - 0.2, 0.25, 2.1)
      c.bone(waistSkin(c)).spike(at, [at[0] + 0.6, at[1] - 3.4, at[2] + 0.5], 0.9, bone, 5)
      c.ball(at, [1, 0.9, 0.8], shade(dark, 0.8), {sides: 6, rings: 3})
      // Kudły na ramieniu i u dołu
      for (let i = 0; i < 5; i++) {
        const a = PI / 2 + (i - 2) * 0.36
        const p = on(rig, high - 1.6 - abs(i - 2) * 0.9, a, 1.1)
        c.bone(waistSkin(c)).spike(p, [p[0] + sin(a) * 2.4, p[1] - 2.2, p[2] + cos(a) * 2.4], 1.5, i % 2 ? shade(fur, 1.16) : fur, 4)
      }
    }
  },
  sukienka: {
    covers: ['tors', 'biodra'],
    adds: {tors: 0.7, rece: 0.45},
    make: (rig, g) => {
      const {wear, leg, shoulder, arm} = rig
      const main = dye(g)
      under(rig, shade(main, 0.7))
      sleeves(rig, {color: main, to: shoulder[1] - arm.length * 0.24, grow: 0.7, puff: 0.7, cuff: dye(g, 1)})
      const cloth = rig.hides('tors') ? [] : shell(rig, wear.waist - 0.6, wear.high - 0.3, 0.7, main)
      const hem = leg.at[1] - (leg.at[1] - rig.knee) * 0.9
      skirt(rig, {top: wear.waist, hem, grow: 0.85, flare: 3, pleat: 0.5, cols: 16, rows: 4, color: main, edge: dye(g, 1)})
      shell(rig, wear.waist - 0.9, wear.waist + 0.8, 1.6, dye(g, 2), {steps: 1})
      points(rig, dye(g, 1), 0.7, 2.1, 0.3)
      putPrint(rig, cloth, g)
    }
  },
  suknia: {
    covers: ['biodra', 'udo'],
    adds: {tors: 0.7, rece: 0.4},
    make: (rig, g) => {
      const {c, wear, shoulder, arms, wrist, elbow} = rig
      const [main, sash, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const top = shoulder[1] + 0.2
      const cloth = wrap(rig, {
        low: wear.waist - 0.8,
        // Dekolt w serce
        high: a => top + (cos(a) > 0 ? abs(sin(a * 2)) * 1.1 - 0.7 : -1.2),
        grow: 0.7,
        color: main,
        edge: trim,
        cols: 14,
        rows: 4,
        thick: 0.6
      })
      // Dół do samej ziemi: pierwszy klosz gładki, na nim drugi, krótszy, z falbaną
      const floor = rig.ankle * 0.45
      const hip = wear.waist
      skirt(rig, {top: hip, hem: floor, grow: 1, flare: 5.4, pleat: 0.9, cols: 18, rows: 5, color: main, edge: trim})
      const short = hip - (hip - floor) * 0.46
      const wave = (a: number): number => short + cos(a * 6) * 0.8 + (cos(a) > 0 ? cos(a) * 2.6 : 0)
      skirt(rig, {top: hip + 0.2, hem: wave, grow: 1.7, flare: 3.9, cols: 18, rows: 3, color: shade(main, 1.08), edge: trim})
      shell(rig, hip - 0.9, hip + 1.1, 1.5, sash, {steps: 1})
      bow(rig, hip, 1.6, sash)
      // Opadające rękawki i długie rękawiczki, bo to jednak bal
      if (rig.hides('rekaw')) return
      c.pair(() => {
        const [x, y, z] = shoulder
        c.bone(B.ARM_L).limb(
          [
            {p: [x - 0.4, y + 0.3, z], r: arms[0]!.r + 1.1},
            {p: [x + 0.1, y - 2.2, z], r: arms[0]!.r + 1.3},
            {p: [x, y - 3.4, z], r: arms[0]!.r + 0.35}
          ],
          [main, shade(main, 1.08)],
          {sides: 7, up: [0, 0, 1]}
        )
        if (rig.hides('rekaw-dol')) return
        c.bone(B.HAND_L).limb(
          [
            {p: [x, elbow - 0.3, z], r: radiusAt(arms, elbow) + 0.55},
            {p: [x, elbow - 1.3, z], r: radiusAt(arms, elbow - 1.3) + 0.35},
            {p: [x, wrist + 0.1, z], r: radiusAt(arms, wrist) + 0.4}
          ],
          [trim, sash],
          {sides: 6, up: [0, 0, 1]}
        )
      })
      putPrint(rig, cloth, g)
    }
  },
  kombinezon: {
    covers: FULL,
    adds: {tors: 0.95, rece: 0.7, nogi: 0.7},
    make: (rig, g) => {
      const {wear, leg} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      trousers(rig, {color: main, grow: 0.7, loose: 0.5, cuff: second})
      sleeves(rig, {color: main, grow: 0.7, puff: 0.35, cuff: second})
      const cloth = rig.hides('tors') ? [] : shell(rig, leg.at[1] + 0.4, wear.high + 0.4, 0.95, main)
      if (cloth.length) {
        shell(rig, wear.waist - 0.9, wear.waist + 0.8, 1.3, second, {steps: 1})
        zip(rig, leg.at[1] + 1.4, wear.high - 0.4, 0.95, trim)
      }
      points(rig, second, 1.05, 2.2, 0.6)
      putPrint(rig, cloth, g, heart(rig, 2.5))
    }
  },
  ogrodniczki: {
    covers: ['tors', 'biodra', 'udo', 'lydka', 'pas'],
    adds: {tors: 1.1, rece: 0.45, nogi: 0.7},
    make: (rig, g) => {
      const {c, wear, leg, shoulder, arm} = rig
      const [main, under, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      // Koszulka pod spodem należy do kompletu, bo na tors nic innego się nie zmieści
      sleeves(rig, {color: under, to: shoulder[1] - arm.length * 0.32, flare: 0.4, cuff: shade(under, 1.2)})
      trousers(rig, {color: main, grow: 0.8, loose: 0.6, cuff: shade(main, 1.3), top: waist + 1})
      if (rig.hides('tors')) return
      shell(rig, waist, high + 0.3, 0.6, under)
      collar(rig, shade(under, 1.15), 0.7, 0.7, 0.2)
      const chest = waist + (high - waist) * 0.68
      const bib = sew(
        rig,
        [
          [waist - 0.4, -4.4, 4.4],
          [chest, -3.4, 3.4]
        ],
        0.75,
        main,
        {thick: 0.6}
      )
      sew(
        rig,
        [
          [waist - 0.4, -4.4, 4.4],
          [waist + (chest - waist) * 0.7, -2.8, 2.8]
        ],
        0.75,
        main,
        {thick: 0.6, back: true}
      )
      pocket(rig, 0, waist + (chest - waist) * 0.82, [1.9, 2.6], 1.3, shade(main, 0.9), true)
      c.pair(() => {
        const up = ringAt(rig.torso, high - 1.4)
        c.bone(waistSkin(c)).limb(
          [
            {p: front(rig, 2.9, chest - 0.6, 1), r: [0.75, 0.35]},
            {p: front(rig, 3.4, high - 2.8, 0.9), r: [0.75, 0.35]},
            {p: [3.4, high - 0.4, up.z ?? 0], r: [0.75, 0.35]},
            {p: front(rig, 3.2, high - 3.2, 0.9, true), r: [0.75, 0.35]},
            {p: front(rig, 1.6, waist + (chest - waist) * 0.6, 1, true), r: [0.75, 0.35]}
          ],
          shade(main, 0.88),
          {sides: 4, up: [1, 0, 0]}
        )
        const p = front(rig, 2.9, chest - 0.9, 1.7)
        c.as({gloss: 0.6}, () => c.disc(p, [0.1, 0, 1], 0.75, 0.5, trim, {sides: 6, bevel: 0.2}))
      })
      buttons(rig, 0, leg.at[1] + 2.4, leg.at[1] + 2.4, 1, 0.9, trim, 0.4)
      putPrint(rig, bib, g, {x: 0, y: waist + (chest - waist) * 0.62, w: 2.6, h: (chest - waist) * 0.24})
    }
  },
  pizama: {
    covers: FULL,
    adds: {tors: 0.9, rece: 0.75, nogi: 0.8},
    make: (rig, g) => {
      const {wear, leg} = rig
      const [main, piping, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      trousers(rig, {color: main, grow: 0.8, loose: 0.6, flare: 0.4, cuff: piping})
      sleeves(rig, {color: main, grow: 0.8, flare: 0.4, cuff: piping})
      const low = leg.at[1] - 0.9
      const cloth = rig.hides('tors') ? [] : shell(rig, low, wear.high + 0.3, t => 0.85 + (1 - t) ** 2 * 1.1, main)
      if (cloth.length) {
        shell(rig, low - 0.2, low + 0.7, 1.85, piping, {steps: 1})
        sew(
          rig,
          [
            [low + 0.8, 0.5, 1.05],
            [wear.high - 2, 0.5, 1.05]
          ],
          1.1,
          piping,
          {thick: 0.3}
        )
        buttons(rig, -0.35, low + 2.2, wear.high - 3.4, 4, 1.45, trim, 0.6)
        pocket(rig, 4, wear.waist + (wear.high - wear.waist) * 0.62, [1.5, 2.4], 1.05, shade(main, 1.06), true)
      }
      points(rig, piping, 1, 2.6, 0.8)
      putPrint(rig, cloth, g)
    }
  },
  szlafrok: {
    covers: ['biodra', 'ramie', 'przedramie'],
    adds: {tors: 1.3, rece: 1},
    make: (rig, g) => {
      const {c, wear, leg, knee} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const {waist, high} = wear
      under(rig, second)
      sleeves(rig, {color: main, grow: 1, flare: 1.3, to: rig.wrist + 0.8, cuff: second})
      if (rig.hides('tors')) return
      const gap = (y: number): number => max(0, (y - waist) / (high - waist)) * 2.9
      const cloth = coat(rig, {low: waist - 0.8, high: high + 0.2, gap, grow: 1.2, color: main, edge: second})
      const open = 0.1
      const hem = knee - (knee - rig.ankle) * 0.25
      skirt(rig, {top: waist, hem, grow: 1.3, flare: 1.8, from: open, to: PI * 2 - open, cols: 14, rows: 4, color: main, edge: second})
      lapels(rig, gap, waist + 0.4, 1.3, 2.6, second, false)
      // Pasek zawiązany na słowo honoru
      shell(rig, waist - 0.9, waist + 1, 1.85, trim, {steps: 1})
      const at = front(rig, 1.2, waist, 2.4)
      c.bone(waistSkin(c)).ball(at, [1.3, 1.2, 0.9], shade(trim, 1.1), {sides: 6, rings: 3})
      for (const [dx, long] of [
        [-0.9, 5.4],
        [1, 6.4]
      ] as const)
        c.bone(B.ROOT).limb(
          [
            {p: at, r: [0.6, 0.3]},
            {p: [at[0] + dx, max(rig.ankle + 1, at[1] - long), at[2] + 1.1], r: [0.75, 0.3]}
          ],
          trim,
          {sides: 4, up: [0, 0, 1]}
        )
      pocket(rig, 4.6, leg.at[1] + 1.4, [1.5, 1.6], 1.7, shade(main, 0.92))
      putPrint(rig, cloth, g, {x: 4.2, y: waist + (high - waist) * 0.55, w: 1.7, h: 1.7})
    }
  },
  kostium: {
    covers: FULL,
    adds: {tors: 1.6, rece: 1.2, nogi: 1.2},
    make: (rig, g) => {
      const {c, wear, leg} = rig
      const [main, second, trim] = [dye(g), dye(g, 1), dye(g, 2)]
      const who = costume(g.print)
      const striped = who === 'szlaban' || who === 'pszczola'
      trousers(rig, {color: main, grow: 1.2, loose: 1, cuff: striped ? second : shade(main, 0.88)})
      sleeves(rig, {color: main, grow: 1.2, puff: 0.7, cuff: striped ? second : shade(main, 0.88)})
      // Plusz z zapasem na brzuch: przebranie zawsze jest o rozmiar za duże
      const [low, high] = [leg.at[1] - 0.6, wear.high + 0.5]
      const rows = 7
      const cloth = wrap(rig, {
        low,
        high,
        grow: t => 1.5 + sin(Math.min(1, t * 1.25) * PI) * 1.3,
        color: striped ? k => (k % 2 ? second : main) : main,
        cols: 12,
        rows
      })
      const middle = wear.waist + (wear.high - wear.waist) * 0.26
      if (who === 'kosci') {
        for (let i = 0; i < 4; i++) {
          const [y, w] = [wear.high - 3 - i * 2.2, 4.4 - i * 0.55]
          sew(
            rig,
            [
              [y, -w, w],
              [y + 0.95, -w, w]
            ],
            2.9,
            second,
            {thick: 0.35}
          )
        }
        sew(
          rig,
          [
            [wear.waist - 1.2, -0.6, 0.6],
            [wear.high - 1.6, -0.6, 0.6]
          ],
          2.75,
          second,
          {thick: 0.4}
        )
      } else if (!striped) c.stain(cloth, oval(0, middle, 5, (wear.high - wear.waist) * 0.5, 10) as P2[], second)
      // Ogonek
      const z = front(rig, 0, leg.at[1] + 2, 2, true)
      const tail: P3 = [0, z[1] + 0.4, z[2] - 0.7]
      c.bone(B.ROOT).ball(tail, [1.7, 1.7, 1.6], striped ? second : trim, {sides: 7, rings: 4})
      collar(rig, striped ? second : shade(main, 0.88), 1.2, 1.7, 0.4)
    }
  }
}
