import type {CutId} from '../../../shared/catalog/ubrania.ts'
import {hash} from '../../../shared/random.ts'
import {shade} from '../kit.ts'
import {waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {ringAt} from './clay.ts'
import {collar, type Cut, dye, on, shell, skirt, sleeves, trousers, wrap} from './krawiec.ts'
import {putPrint} from './nadruki.ts'

const {PI, cos, sin} = Math

/** Tors, nogi, całość i wierzch */
export const CLOTHES_CUTS: Readonly<Partial<Record<CutId, Cut>>> = {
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
        const p = on(rig, high - 1.6 - Math.abs(i - 2) * 0.9, a, 1.1)
        c.bone(waistSkin(c)).spike(p, [p[0] + sin(a) * 2.4, p[1] - 2.2, p[2] + cos(a) * 2.4], 1.5, i % 2 ? shade(fur, 1.16) : fur, 4)
      }
    }
  },
  tshirt: {
    covers: ['tors', 'pas'],
    adds: {tors: 0.7, rece: 0.45},
    make: (rig, g) => {
      const {wear, shoulder, arm} = rig
      const cloth = shell(rig, rig.leg.at[1] - 0.6, wear.high + 0.4, t => 0.7 + (1 - t) ** 2 * 0.7, dye(g))
      sleeves(rig, {color: dye(g), to: shoulder[1] - arm.length * 0.34, grow: 0.6, flare: 0.5, cuff: dye(g, 1)})
      collar(rig, dye(g, 1), 0.7, 0.75, 0.2)
      putPrint(rig, cloth, g)
    }
  },
  jeansy: {
    covers: ['biodra', 'udo', 'lydka'],
    adds: {nogi: 0.5},
    make: (rig, g) => {
      const {c, wear} = rig
      const denim = dye(g)
      trousers(rig, {color: denim, cuff: dye(g, 1), belt: '#5b3822', loose: 0.25})
      if (!rig.hides('pas')) {
        const [y, r] = [wear.waist - 0.25, ringAt(rig.torso, wear.waist)]
        c.bone(waistSkin(c)).as({gloss: 0.7}, () => c.slab([0, y, (r.z ?? 0) + r.f + 1], [1.9, 1.6, 0.5], dye(g, 2), {r: 0.3}))
      }
      // Kieszenie z tyłu
      c.pair(() => {
        const p = on(rig, wear.waist - 3.4, PI * 0.82, 0.75)
        c.bone(B.ROOT).slab(p, [2.6, 2.6, 0.4], shade(denim, 0.86), {r: 0.3, turn: [0, PI * 0.82 - PI, 0]})
      })
    }
  }
}
