import type {CutId} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {B} from './bones.ts'
import type {P3} from './clay.ts'
import {putCap} from './hats.ts'
import {type Cut, dye, type HumanRig} from './krawiec.ts'

/** Zwykły but: podeszwa, cholewka z noskiem i język. `high` podnosi cholewkę nad kostkę. */
export function shoe(rig: HumanRig, o: {color: string; sole: string; trim?: string; laces?: string; high?: number}): void {
  const {c, foot, ankle} = rig
  const [x, , z] = foot.at
  const [w, h, l] = foot.size
  const top = ankle + (o.high ?? 0.5)
  const trim = o.trim ?? shade(o.color, 0.85)
  c.pair(() => {
    c.bone(B.FOOT_L).slab([x, 0.5, z + l * 0.42], [w * 2.1, 1.05, l * 2.12], o.sole, {r: 0.7})
    const made = c.part(() =>
      c.limb(
        [
          {p: [x, h * 0.5, z - l * 0.56], r: [w * 0.78, h * 0.4]},
          {p: [x, h * 0.72, z - l * 0.1], r: [w * 0.96, h * 0.62]},
          {p: [x, h * 0.58, z + l * 0.62], r: [w * 1.02, h * 0.5]},
          {p: [x, h * 0.42, z + l * 1.28], r: [w * 0.84, h * 0.34]}
        ],
        [trim, o.color, trim],
        {sides: 8, up: [0, 1, 0]}
      )
    )
    c.warp(made, (p): P3 => [p[0], Math.max(0.7, p[1]), p[2]])
    c.limb(
      [
        {p: [x, h * 0.6, z - 0.1], r: [w * 0.86, w * 0.92]},
        {p: [x, top, z - 0.1], r: [w * 0.92, w * 0.96]}
      ],
      trim,
      {sides: 8, up: [0, 0, 1]}
    )
    const laces = o.laces
    if (laces)
      for (const t of [0.24, 0.46, 0.68])
        c.slab([x, h * (1.3 - t * 0.5), z + l * t], [w * 1.1, 0.3, 0.55], laces, {r: 0.1, turn: [0.35, 0, 0]})
  })
}

/** Buty, czapki, okulary, szaliki, rękawice i plecaki. Ten plik należy do części `ubrania`. */
export const EXTRA_CUTS: Readonly<Partial<Record<CutId, Cut>>> = {
  sneakersy: {
    covers: ['stopa'],
    make: (rig, g) => shoe(rig, {color: dye(g), sole: dye(g, 1), trim: dye(g, 2), laces: '#f7f5ee'})
  },
  czapka: {
    covers: ['wlosy-gora'],
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const [wool, cuff, bobble] = [dye(g), dye(g, 1), dye(g, 2)]
        c.stack([round(1, 10), round(4.6, 9.6), round(7.8, 7.4), round(9.6, 3.6)], 12, [wool, shade(wool, 1.08), wool], {tip: 10})
        c.stack([round(-1, 9.6), round(-1, 10.8), round(2.4, 10.8), round(2.4, 9.8)], 12, cuff)
        c.ball([0, 11, 0], [2.4, 2.2, 2.4], bobble, {sides: 7, rings: 4})
      })
  }
}
