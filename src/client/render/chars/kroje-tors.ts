import type {CutId} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {waistSkin} from './anatomy.ts'
import {type P3, ringAt} from './clay.ts'
import {collar, type Cut, dye, type HumanRig, shell, wrap} from './krawiec.ts'
import {buttons, front, hoodDown, points, pocket, sew, shirt, standing, strings} from './kroje-detale.ts'
import {putPrint} from './nadruki.ts'

const {abs, cos, sin} = Math

/** Listwa z guzikami od dołu pod szyję */
function placket(rig: HumanRig, low: number, grow: number, color: string, button: string, n: number): void {
  const {high} = rig.wear
  sew(
    rig,
    [
      [low, -0.75, 0.75],
      [high - 0.2, -0.75, 0.75]
    ],
    grow,
    color,
    {thick: 0.3}
  )
  buttons(rig, 0, low + 1.4, high - 2.2, n, grow + 0.45, button, 0.5)
}

const wrist = (rig: HumanRig): number => rig.wrist + 0.2
const short = (rig: HumanRig): number => rig.shoulder[1] - rig.arm.length * 0.34

/** Długi rękaw chowa całą rękę, więc skóra nie prześwituje na barku */
const LONG = ['tors', 'pas', 'ramie', 'przedramie'] as const

export const TOPS: Readonly<Partial<Record<CutId, Cut>>> = {
  podkoszulek: {
    covers: ['pas'],
    adds: {tors: 0.6},
    make: (rig, g) => {
      const {wear, leg, shoulder} = rig
      if (rig.hides('tors')) return
      const low = leg.at[1] - 0.6
      const deep = wear.high - shoulder[1] + 1.6
      // Wycięcie pod pachą powstaje samo: materiał chowa się tam pod skórę, a na barku wraca na wierzch
      const cloth = wrap(rig, {
        low,
        high: a => wear.high + 0.3 - Math.max(0, cos(a) - 0.35) * deep * 1.35 - Math.max(0, -cos(a) - 0.6) * deep * 0.7,
        grow: (t, a) => (abs(sin(a)) > 0.8 && t > 0.62 && t < 0.95 ? -0.9 : 0.6 + (1 - t) ** 2 * 0.6),
        color: dye(g),
        edge: dye(g, 1),
        cols: 14,
        rows: 6,
        thick: 0.5
      })
      putPrint(rig, cloth, g)
    }
  },
  top: {
    covers: [],
    adds: {tors: 0.5},
    make: (rig, g) => {
      const {c, wear, shoulder} = rig
      if (rig.hides('tors')) return
      const low = wear.waist + (shoulder[1] - wear.waist) * 0.36
      const high = shoulder[1] - 0.4
      const cloth = wrap(rig, {
        low,
        high: a => high + abs(sin(a * 2)) * 0.5 + (cos(a) > 0 ? 0.3 : -0.8),
        grow: 0.6,
        color: dye(g),
        edge: dye(g, 1),
        cols: 12,
        rows: 3,
        thick: 0.5
      })
      c.pair(() => {
        const x = shoulder[0] * 0.5
        const up = ringAt(rig.torso, wear.high - 1.4)
        c.bone(waistSkin(c)).limb(
          [
            {p: front(rig, x, high - 0.4, 0.5), r: [0.55, 0.3]},
            {p: front(rig, x * 0.95, wear.high - 2.6, 0.4), r: [0.55, 0.3]},
            {p: [x * 0.9, wear.high - 0.7, up.z ?? 0] as P3, r: [0.55, 0.3]},
            {p: front(rig, x * 0.95, wear.high - 2.6, 0.4, true), r: [0.55, 0.3]},
            {p: front(rig, x, high - 1.4, 0.5, true), r: [0.55, 0.3]}
          ],
          dye(g, 1),
          {sides: 4, up: [1, 0, 0]}
        )
      })
      putPrint(rig, cloth, g)
    }
  },
  tshirt: {
    covers: ['tors', 'pas'],
    adds: {tors: 0.7, rece: 0.45},
    make: (rig, g) => {
      const cloth = shirt(rig, g, {sleeve: {to: short(rig), flare: 0.5, cuff: dye(g, 1)}})
      collar(rig, dye(g, 1), 0.7, 0.75, 0.2)
      putPrint(rig, cloth, g)
    }
  },
  polo: {
    covers: ['tors', 'pas'],
    adds: {tors: 0.7, rece: 0.45},
    make: (rig, g) => {
      const {wear} = rig
      const cloth = shirt(rig, g, {sleeve: {to: short(rig) - 0.6, flare: 0.25, cuff: dye(g, 1)}})
      const trim = dye(g, 1)
      if (cloth.length) {
        const low = wear.high - 5.2
        sew(
          rig,
          [
            [low, -0.8, 0.8],
            [wear.high - 0.2, -0.8, 0.8]
          ],
          0.75,
          shade(dye(g), 0.92),
          {thick: 0.3}
        )
        buttons(rig, 0, low + 1, wear.high - 2.4, 2, 1.15, dye(g, 2), 0.45)
      }
      points(rig, trim, 0.85, 2.3)
      putPrint(rig, cloth, g)
    }
  },
  koszula: {
    covers: LONG,
    adds: {tors: 0.75, rece: 0.55},
    make: (rig, g) => {
      const {wear, leg, waist} = {...rig, waist: rig.wear.waist}
      const main = dye(g)
      const cloth = shirt(rig, g, {low: leg.at[1] - 1.1, loose: 1, sleeve: {to: wrist(rig), flare: 0.2, puff: 0.25, cuff: dye(g, 1)}})
      if (cloth.length) {
        placket(rig, leg.at[1] - 0.2, 1, shade(main, 0.93), dye(g, 2), 5)
        pocket(rig, 3.6, waist + (wear.high - waist) * 0.62, [1.5, 2.6], 0.85, shade(main, 0.95), true)
      }
      points(rig, dye(g, 1), 0.95, 3, 0.7)
      putPrint(rig, cloth, g)
    }
  },
  bluza: {
    covers: LONG,
    adds: {tors: 1, rece: 0.75},
    make: (rig, g) => {
      const rib = dye(g, 1)
      const cloth = shirt(rig, g, {grow: 1, loose: 0.9, low: rig.leg.at[1] + 0.2, sleeve: {to: wrist(rig), puff: 0.7, cuff: rib}, rib})
      collar(rig, rib, 1, 1.05, 0.25)
      putPrint(rig, cloth, g)
    }
  },
  kaptur: {
    covers: LONG,
    adds: {tors: 1.05, rece: 0.8},
    make: (rig, g) => {
      const {wear, leg} = rig
      const [main, rib] = [dye(g), dye(g, 1)]
      const cloth = shirt(rig, g, {grow: 1.05, loose: 1, low: leg.at[1] + 0.2, sleeve: {to: wrist(rig), puff: 0.8, cuff: rib}, rib})
      if (cloth.length) {
        // Kieszeń kangurka: węższa u góry, żeby ręce wchodziły z boku. Pod rozpiętą kurtką by ją przebiła.
        const low = leg.at[1] + 2
        const tall = (wear.high - low) * 0.27
        if (!rig.hides('rekaw'))
          sew(
            rig,
            [
              [low, -4.1, 4.1],
              [low + tall * 0.45, -4.1, 4.1],
              [low + tall, -2.5, 2.5]
            ],
            1.5,
            shade(main, 0.93),
            {thick: 0.5}
          )
        strings(rig, wear.high - 1.6, 4.4, 1.15, dye(g, 2))
      }
      hoodDown(rig, main, rib)
      putPrint(rig, cloth, g)
    }
  },
  sweter: {
    covers: LONG,
    adds: {tors: 1.2, rece: 0.9},
    make: (rig, g) => {
      const rib = dye(g, 1)
      const cloth = shirt(rig, g, {
        grow: 1.2,
        loose: 0.7,
        low: rig.leg.at[1],
        sleeve: {to: wrist(rig), puff: 0.6, flare: 0.2, cuff: rib},
        rib
      })
      // Gruby ściągacz pod szyją, bo sweter od babci musi trzymać
      collar(rig, rib, 1.2, 1.35, 0.5)
      shell(rig, rig.wear.high - 0.1, rig.wear.high + 0.9, 1.1, shade(rib, 1.1), {steps: 1})
      putPrint(rig, cloth, g)
    }
  },
  golf: {
    covers: [...LONG, 'szyja'],
    adds: {tors: 0.7, rece: 0.45},
    make: (rig, g) => {
      const cloth = shirt(rig, g, {grow: 0.6, loose: 0.6, sleeve: {to: wrist(rig), grow: 0.5, cuff: dye(g, 1)}})
      standing(rig, dye(g, 1), 3.4, 0.75, true)
      putPrint(rig, cloth, g)
    }
  }
}
