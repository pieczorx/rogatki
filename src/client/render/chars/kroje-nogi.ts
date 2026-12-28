import type {CutId, Garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {type P3, ringAt} from './clay.ts'
import {type Cut, dye, type HumanRig, legEnd, on, radiusAt, shell, skirt, trousers} from './krawiec.ts'
import {front, strings} from './kroje-detale.ts'

const {PI, max} = Math
const LEATHER = '#5b3822'

/** Klamra na pasku; pod wypuszczoną koszulą jej nie ma */
export function buckle(rig: HumanRig, color: string, size = 1): void {
  if (rig.hides('pas')) return
  const {c, wear} = rig
  const [y, r] = [wear.waist - 0.25, ringAt(rig.torso, wear.waist)]
  c.bone(waistSkin(c)).as({gloss: 0.7}, () => c.slab([0, y, (r.z ?? 0) + r.f + 1], [1.9 * size, 1.6 * size, 0.5], color, {r: 0.3}))
}

/** Kieszenie na pośladkach */
function backPockets(rig: HumanRig, color: string): void {
  const {c, wear} = rig
  c.pair(() => {
    const p = on(rig, wear.waist - 3.4, PI * 0.82, 0.75)
    c.bone(B.ROOT).slab(p, [2.6, 2.6, 0.4], color, {r: 0.3, turn: [0, PI * 0.82 - PI, 0]})
  })
}

/** Miękki pas z gumką zamiast paska */
function elastic(rig: HumanRig, color: string, grow = 0.8): void {
  if (rig.hides('pas')) return
  shell(rig, rig.wear.waist - 1.2, rig.wear.waist + 0.8, grow, color, {steps: 1})
}

/** Boczna kieszeń na udzie */
function cargo(rig: HumanRig, color: string, y: number, grow: number): void {
  const {c, leg} = rig
  if (rig.hides('nogawka')) return
  const r = radiusAt(rig.legs, y) + grow
  c.pair(() => {
    const at: P3 = [leg.at[0] + r + 0.25, y, leg.at[2]]
    c.bone(B.LEG_L).slab(at, [1.1, 3, 3.1], color, {r: 0.35})
    c.slab([at[0] + 0.15, y + 1.2, at[2]], [1.3, 1, 3.5], shade(color, 1.1), {r: 0.3})
  })
}

/** Kant z przodu nogawki */
function crease(rig: HumanRig, color: string, grow: number): void {
  const {c, leg} = rig
  if (rig.hides('nogawka')) return
  const low = legEnd(rig) + 0.4
  const at = (y: number): P3 => [leg.at[0], y, leg.at[2] + radiusAt(rig.legs, y) + grow]
  c.pair(() => c.bone(B.LEG_L).stripe([at(leg.at[1] - 2), at(rig.knee), at(low)], 0.34, color))
}

/** Majtki pod spódnicą, bo przy bieganiu i salcie widać wszystko */
const under = (rig: HumanRig, color: string): void =>
  void trousers(rig, {color, to: rig.leg.at[1] - 1.7, grow: 0.3, top: rig.wear.waist - 0.4})

const trunksHem = (rig: HumanRig): number => rig.leg.at[1] - (rig.leg.at[1] - rig.knee) * 0.52
const LONG = ['biodra', 'udo', 'lydka'] as const

const pleats = (rig: HumanRig, g: Garment, hem: number, flare: number, pleat: number, cols: number): void => {
  const {wear} = rig
  // Pod wypuszczoną bluzką spódnica zaczyna się dopiero na biodrach, bo inaczej klosz przebija materiał
  const [top, grow] = rig.hides('pas') ? [rig.leg.at[1] + 0.9, 0.1] : [wear.waist + 0.2, 0.7]
  skirt(rig, {top, hem, grow, flare, pleat, cols, color: dye(g), edge: dye(g, 1), rows: 3})
  elastic(rig, dye(g, 1), 1.4)
}

export const BOTTOMS: Readonly<Partial<Record<CutId, Cut>>> = {
  jeansy: {
    covers: LONG,
    adds: {nogi: 0.5},
    make: (rig, g) => {
      const denim = dye(g)
      trousers(rig, {color: denim, cuff: dye(g, 1), belt: LEATHER, loose: 0.25})
      buckle(rig, dye(g, 2))
      backPockets(rig, shade(denim, 0.86))
    }
  },
  dres: {
    covers: LONG,
    adds: {tors: 0.35, nogi: 0.8},
    make: (rig, g) => {
      trousers(rig, {color: dye(g), cuff: dye(g, 1), grow: 0.75, loose: 0.9, flare: -0.15})
      elastic(rig, dye(g, 1), 0.95)
      if (!rig.hides('pas')) strings(rig, rig.wear.waist - 0.4, 2.6, 0.95, dye(g, 2), 0.7)
    }
  },
  bojowki: {
    covers: LONG,
    adds: {tors: 0.35, nogi: 0.8},
    make: (rig, g) => {
      const main = dye(g)
      trousers(rig, {color: main, cuff: shade(main, 0.88), grow: 0.75, loose: 0.7, belt: dye(g, 1)})
      buckle(rig, dye(g, 2))
      cargo(rig, shade(main, 0.92), rig.leg.at[1] - (rig.leg.at[1] - rig.knee) * 0.72, 1.1)
      backPockets(rig, shade(main, 0.88))
    }
  },
  eleganckie: {
    covers: LONG,
    adds: {nogi: 0.45},
    make: (rig, g) => {
      const main = dye(g)
      trousers(rig, {color: main, belt: '#26242d', grow: 0.5, loose: 0.15, flare: 0.25})
      crease(rig, shade(main, 1.22), 0.62)
      buckle(rig, dye(g, 2), 0.85)
    }
  },
  dzwony: {
    covers: LONG,
    adds: {nogi: 0.5},
    make: (rig, g) => {
      trousers(rig, {color: dye(g), cuff: dye(g, 1), belt: LEATHER, grow: 0.4, flare: 2.4, to: rig.ankle - 0.4})
      buckle(rig, dye(g, 2), 1.25)
    }
  },
  leginsy: {
    covers: LONG,
    adds: {nogi: 0.25},
    make: (rig, g) => {
      trousers(rig, {color: dye(g), cuff: dye(g, 1), grow: 0.3, top: rig.wear.waist + 0.9})
      elastic(rig, dye(g, 1), 0.5)
    }
  },
  szorty: {
    covers: ['biodra', 'udo'],
    adds: {tors: 0.35, nogi: 0.6},
    make: (rig, g) => {
      trousers(rig, {color: dye(g), cuff: dye(g, 1), grow: 0.75, loose: 0.3, flare: 0.8, to: rig.knee + 0.3})
      elastic(rig, shade(dye(g), 0.9), 0.95)
      if (!rig.hides('pas')) strings(rig, rig.wear.waist - 0.4, 2.4, 0.95, dye(g, 2), 0.7)
    }
  },
  gacie: {
    covers: ['biodra'],
    adds: {nogi: 0.2},
    make: (rig, g) => {
      const {c, wear, leg} = rig
      trousers(rig, {color: dye(g), cuff: dye(g, 1), grow: 0.55, flare: 0.55, to: trunksHem(rig), top: wear.waist - 0.6})
      if (rig.hides('pas')) return
      shell(rig, wear.waist - 2.2, wear.waist - 0.4, 0.75, dye(g, 1), {steps: 1})
      // Rozporek z jednym guzikiem, który trzyma całą godność
      const p = front(rig, 0, leg.at[1] + 1.3, 0.75)
      c.bone(B.ROOT).slab([p[0], p[1], p[2]], [1.1, 2.6, 0.4], shade(dye(g), 0.92), {r: 0.2})
      c.disc([p[0], p[1] + 0.3, p[2] + 0.25], [0, 0, 1], 0.4, 0.3, dye(g, 2), {sides: 5})
    }
  },
  spodniczka: {
    covers: ['biodra'],
    adds: {nogi: 0.2},
    make: (rig, g) => {
      under(rig, shade(dye(g), 0.7))
      pleats(rig, g, rig.leg.at[1] - (rig.leg.at[1] - rig.knee) * 0.62, 2, 0.75, 18)
    }
  },
  spodnica: {
    covers: ['biodra'],
    adds: {nogi: 0.2},
    make: (rig, g) => {
      under(rig, shade(dye(g), 0.7))
      pleats(rig, g, max(rig.ankle + 1.2, rig.knee - (rig.knee - rig.ankle) * 0.6), 2.9, 0.4, 16)
    }
  }
}
