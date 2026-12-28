import type {CutId, Garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {B} from './bones.ts'
import {type Clay, type P3, type Ring, ringLoop} from './clay.ts'
import {band, putCap, visor} from './hats.ts'
import {type Cut, dye, type HumanRig} from './krawiec.ts'
import {glowaZwierza, ktoTo} from './maski.ts'
import {putMark, widoczny} from './nadruki.ts'

type Round = (y: number, r: number, squash?: number, z?: number) => Ring
const {PI, cos, sin} = Math

/** Czapka i jej znak z przodu, na wysokości `y` w miarach głowy o promieniu 9 */
function zeZnakiem(rig: HumanRig, g: Garment, y: number, r: number, rysuj: (c: Clay, round: Round) => void, tlo = dye(g)): void {
  const {c, crown} = rig
  const k = crown.r / 9
  const made = c.part(() => putCap(rig, (glina, _pin, _wide, round) => rysuj(glina, round)))
  putMark(c, made, g, {x: 0, y: crown.at[1] + y * k + 0.8, w: r * 1.5 * k, h: r * k}, 'przod', tlo)
}

/** Kopuła czapki z sześciu klinów, z guzikiem na czubku */
function kopula(c: Clay, round: Round, kolor: string, guzik: string, h = 8.4): void {
  c.stack([round(-0.6, 9.9), round(2.8, 10), round(5.8, 8.6), round(h, 5)], 12, [kolor, shade(kolor, 1.04), kolor, shade(kolor, 1.06)], {
    tip: h + 1.2
  })
  c.ball([0, h + 1.3, 0], [0.9, 0.6, 0.9], guzik, {sides: 6, rings: 3})
}

const pompon = (c: Clay, at: P3, r: number, kolor: string): void => {
  c.ball(at, [r, r * 0.92, r], [kolor, shade(kolor, 1.08), shade(kolor, 0.94), kolor], {sides: 7, rings: 5})
}

const lagodne = {covers: ['wlosy-gora'] as const}

export const NAKRYCIA: Readonly<Partial<Record<CutId, Cut>>> = {
  czapka: {
    ...lagodne,
    make: (rig, g) =>
      zeZnakiem(
        rig,
        g,
        0.7,
        1.5,
        (c, round) => {
          const [wool, cuff, bobble] = [dye(g), dye(g, 1), dye(g, 2)]
          c.stack([round(1, 10), round(4.6, 9.6), round(7.8, 7.4), round(9.6, 3.6)], 12, [wool, shade(wool, 1.08), wool], {tip: 10})
          c.stack([round(-1, 9.6), round(-1, 10.8), round(2.4, 10.8), round(2.4, 9.8)], 12, cuff)
          pompon(c, [0, 11, 0], 2.4, bobble)
        },
        dye(g, 1)
      )
  },
  daszek: {
    ...lagodne,
    make: (rig, g) =>
      zeZnakiem(rig, g, 4, 2.5, (c, round) => {
        kopula(c, round, dye(g), dye(g, 1))
        band(c, -0.8, 0.9, 9.9, 0.25, shade(dye(g), 0.86))
        visor(c, 0, 9.4, 6.2, dye(g, 1), {drop: 1.2, wide: 0.95})
        // Regulacja z tyłu: dziura na kucyk
        c.slab([0, 1, -9.4], [4.4, 1, 0.6], dye(g, 2), {r: 0.2})
      })
  },
  kaszkiet: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const kolor = dye(g)
        band(c, -0.8, 1.6, 9.7, 0.3, shade(kolor, 0.82))
        const gora = c.part(() =>
          c.stack([round(0.6, 9.9), round(2.6, 12), round(4.8, 11.6), round(6.6, 7.6)], 12, [kolor, shade(kolor, 1.07), kolor], {tip: 7})
        )
        // Placek opada na daszek
        c.warp(gora, p => [p[0], p[1] - Math.max(0, p[2]) * 0.2 + Math.max(0, -p[2]) * 0.06, p[2] + (p[1] > 1.5 ? 1 : 0)])
        visor(c, 0, 9.6, 4.2, shade(kolor, 0.9), {drop: 1.6, wide: 0.85})
        c.ball([0, 7.2, 0.8], [1, 0.6, 1], dye(g, 1), {sides: 6, rings: 3})
      })
  },
  kubelek: {
    ...lagodne,
    make: (rig, g) =>
      zeZnakiem(rig, g, 4.2, 2.4, (c, round) => {
        const kolor = dye(g)
        c.stack([round(1.4, 10), round(7, 8.6), round(7.8, 7.6)], 12, [kolor, shade(kolor, 1.05)], {tip: 8})
        c.stack([round(1.2, 9.6), round(-2.6, 13.4), round(-2, 13.9), round(1.9, 10.2)], 12, [
          shade(kolor, 0.8),
          dye(g, 1),
          shade(kolor, 0.96)
        ])
      })
  },
  kapelusz: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const kolor = dye(g)
        const rondo = c.part(() =>
          c.stack([round(-0.6, 9), round(-0.7, 15.2), round(0.1, 15.5), round(0.7, 9.8)], 14, [
            shade(kolor, 0.82),
            shade(kolor, 1.1),
            kolor
          ])
        )
        // Boki lekko w górę, przód w dół, żeby rzucał cień na spojrzenie
        c.warp(rondo, p => [p[0], p[1] + p[0] * p[0] * 0.013 - Math.max(0, p[2]) * 0.05, p[2]])
        const glowka = c.part(() =>
          c.stack([round(0.2, 9.9), round(5.4, 9.3), round(8.6, 8), round(9.4, 6)], 12, [kolor, shade(kolor, 1.04), kolor], {tip: 7.8})
        )
        // Wgniecenie: palce kogoś, kto kłania się przechodniom
        c.warp(glowka, p => [p[0] * (p[1] > 6 ? 0.92 : 1), p[1] - (p[1] > 7 && Math.abs(p[0]) < 3 ? 1.1 : 0), p[2]])
        band(c, 0.5, 2.3, 9.7, 0.45, dye(g, 1), 12)
        c.plate(
          [
            [-0.5, 0],
            [0.6, 0.2],
            [1.7, 4.6],
            [0.6, 7.4],
            [-0.6, 4]
          ],
          [9.7, 1.4, 2.4],
          [0, 0.1, 1],
          [0.25, 1, -0.3],
          0.35,
          dye(g, 2)
        )
      })
  },
  cylinder: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const kolor = dye(g)
        c.as({gloss: 0.5}, () => {
          const rondo = c.part(() => c.stack([round(-0.7, 8.6), round(-0.7, 13), round(0.2, 13.2), round(0.4, 9)], 14, kolor))
          c.warp(rondo, p => [p[0], p[1] + p[0] * p[0] * 0.012, p[2]])
          c.stack([round(0, 9.2), round(8, 8.8), round(15, 10), round(15.6, 9.4)], 14, [kolor, shade(kolor, 1.15), kolor], {tip: 15.4})
        })
        band(c, 0.2, 3, 9.1, 0.35, dye(g, 1), 14)
        c.as({gloss: 0.8}, () => c.slab([0, 1.7, 8.9], [2.6, 2.4, 0.6], dye(g, 2), {r: 0.3}))
      })
  },
  sombrero: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const kolor = dye(g)
        const rondo = c.part(() =>
          c.stack([round(-0.4, 9), round(-0.8, 17), round(1.6, 21), round(2.4, 21.2), round(0.4, 16.8), round(0.8, 9.8)], 16, [
            shade(kolor, 0.78),
            shade(kolor, 0.84),
            dye(g, 1),
            kolor,
            shade(kolor, 1.06)
          ])
        )
        c.warp(rondo, p => [p[0], p[1] + Math.abs(p[0]) * 0.05, p[2]])
        c.stack([round(0.4, 9.8), round(6, 8), round(12, 5), round(14, 3.2)], 12, [kolor, shade(kolor, 1.06), kolor], {tip: 14.6})
        band(c, 0.8, 2, 9.5, 0.4, dye(g, 1), 12)
        for (let i = 0; i < 12; i++) {
          const a = ((i + 0.5) / 12) * PI * 2
          c.ball([sin(a) * 21, 2.4 + Math.abs(sin(a) * 21) * 0.05, cos(a) * 19.4], [0.9, 0.9, 0.9], i % 2 ? dye(g, 2) : dye(g, 1), {
            sides: 5,
            rings: 3
          })
        }
      })
  },
  beret: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const kolor = dye(g)
        band(c, -0.6, 1.6, 9.2, 0.4, shade(kolor, 0.75))
        const placek = c.part(() =>
          c.stack(
            [round(0.6, 9.2), round(2.4, 12.6), round(4.6, 12.8), round(6.6, 8.6)],
            11,
            [kolor, shade(kolor, 1.1), shade(kolor, 0.95), kolor],
            {tip: 7.2}
          )
        )
        c.warp(placek, p => [p[0] - Math.max(0, p[1]) * 0.42, p[1] + p[0] * 0.16, p[2]])
        // Antenka odbiera tym lepiej, im cieplejszy moher
        const h = (g.warm ?? 0) > 0.3 ? 5.4 : 2.6
        c.limb(
          [
            {p: [-3, 6.4, 0], r: 0.7},
            {p: [-2.6, 6.4 + h * 0.6, 0.2], r: 0.45},
            {p: [-2.2, 6.4 + h, 0.4], r: 0.35}
          ],
          shade(dye(g, 2), 0.9),
          {sides: 5}
        )
        c.ball([-2.2, 6.8 + h, 0.4], [0.8, 0.8, 0.8], dye(g, 1), {sides: 6, rings: 4})
      })
  },
  uszanka: {
    covers: ['wlosy-gora', 'uszy'],
    make: (rig, g) =>
      putCap(rig, (c, _pin, wide, round) => {
        const [cloth, fur] = [dye(g), dye(g, 1)]
        c.stack([round(1.4, 10.4), round(5.8, 10.2), round(8.6, 7)], 11, [cloth, shade(cloth, 1.12)], {tip: 9.4, base: 1})
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * PI * 2
          c.ball([sin(a) * 10.2, 1.4 + (i % 2) * 0.5, cos(a) * 9.4], [3.8, 2.6, 2.6], shade(fur, i % 2 ? 1.06 : 0.94), {
            sides: 6,
            rings: 3,
            pow: 2.6
          })
        }
        c.slab([0, 4.6, 9.8], [11, 6, 2.6], fur, {r: 1.2, taper: 0.92})
        c.as({gloss: 0.7}, () => c.disc([0, 4.8, 11], [0, 0, 1], 1.5, 0.5, dye(g, 2), {sides: 6}))
        c.pair(() => {
          c.bone(B.EAR_L)
          const x = Math.max(wide + 0.8, 11)
          c.slab([x, -4.4, -0.6], [3, 11, 7.8], fur, {r: 1.4, taper: 1.1, turn: [0, 0, 0.06]})
          c.limb(
            [
              {p: [x + 0.4, -9.4, 0], r: 0.35},
              {p: [x + 0.8, -14, 0.4], r: 0.3}
            ],
            cloth,
            {sides: 4}
          )
        })
        c.bone(B.HAT)
      })
  },
  zaba: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const [kolor, bialko, zrenica] = [dye(g), dye(g, 1), dye(g, 2)]
        c.stack([round(-1, 10.4), round(3, 10.8), round(6.6, 8.6), round(8.6, 4.4)], 12, [kolor, shade(kolor, 1.06), kolor], {tip: 9.2})
        band(c, -1.4, 1.8, 10.2, 0.5, shade(kolor, 0.86))
        c.pair(() => {
          c.bone(B.HAT).ball([5.4, 8.6, 3.2], [3.6, 3.6, 3.4], kolor, {sides: 8, rings: 5})
          c.as({gloss: 0.8}, () => {
            c.ball([5.6, 9, 5.2], [2.5, 2.6, 1.9], bialko, {sides: 8, rings: 4})
            c.ball([5.6, 9, 6.7], [1.2, 1.5, 0.7], zrenica, {sides: 6, rings: 4})
          })
        })
        // Szeroki, bardzo zadowolony uśmiech
        c.stripe(
          [-1, -0.5, 0, 0.5, 1].map((k): P3 => [k * 5.6, 3.4 + k * k * 1.6, 9.9 - k * k * 1.4]),
          0.5,
          shade(kolor, 0.45)
        )
        c.pair(() => c.ball([6.6, 3.6, 7.6], [1.2, 0.8, 0.5], '#f08a8a', {sides: 6, rings: 3}))
      })
  },
  szlafmyca: {
    ...lagodne,
    move: 'majta',
    make: (rig, g) =>
      putCap(rig, (c, pin, _wide, round) => {
        const [kolor, mankiet, fredzel] = [dye(g), dye(g, 1), dye(g, 2)]
        band(c, -0.8, 2.6, 9.7, 0.7, mankiet)
        c.stack([round(1.4, 10), round(5, 8.8), round(8.4, 6, 0.92, -1.4)], 10, [kolor, shade(kolor, 1.06)], {tip: 9})
        pin(B.SPIN, [0, 8, -2.4])
        c.bone(B.SPIN).limb(
          [
            {p: [0, 7.8, -1.6], r: 5.4},
            {p: [2.4, 9.4, -5.6], r: 3.6},
            {p: [5.4, 6.4, -9.6], r: 2.2},
            {p: [7, 1, -11], r: 1}
          ],
          [kolor, shade(kolor, 1.05), kolor],
          {sides: 8}
        )
        pompon(c, [7.2, -0.8, -11.2], 1.9, fredzel)
        c.bone(B.HAT)
      })
  },
  opaska: {
    covers: [],
    make: (rig, g) =>
      zeZnakiem(rig, g, 0.6, 1.4, (c, round) => {
        const kolor = dye(g)
        const obrecz = (dol: number, gora: number, r: number, barwa: string): void =>
          void c.loft(
            [round(dol, r - 1), round(dol, r), round(gora, r), round(gora, r - 1)].map(q => ringLoop(q, 14)),
            barwa,
            {caps: 'brak'}
          )
        obrecz(-1.2, 1.6, 10.9, kolor)
        obrecz(-0.2, 0.5, 11.05, dye(g, 1))
      })
  },
  walki: {
    ...lagodne,
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        c.stack([round(-0.4, 9.8), round(4, 9.4), round(7.4, 6)], 10, shade(rig.tone.hair, 0.9), {tip: 8.4})
        for (const [y, z, n] of [
          [3.4, 7.6, 3],
          [7.4, 3.6, 3],
          [8.4, -1.6, 3],
          [5.6, -6.4, 3]
        ] as const)
          for (let i = 0; i < n; i++) {
            const x = (i - 1) * 5.4
            const kolor = (i + Math.round(y)) % 2 ? dye(g) : dye(g, 1)
            c.limb(
              [-2.3, 2.3].map(d => ({p: [x + d, y - Math.abs(x) * 0.28, z * (1 - Math.abs(x) * 0.03)] as P3, r: 2.1})),
              kolor,
              {sides: 7}
            )
            c.slab([x, y + 1.9 - Math.abs(x) * 0.28, z * 1.06], [4.2, 0.4, 0.5], dye(g, 2), {r: 0.1})
          }
      })
  },
  nauszniki: {
    covers: [],
    make: (rig, g) =>
      putCap(rig, (c, _pin, wide) => {
        const x = Math.max(wide, 10.2)
        const luk = Array.from({length: 9}, (_, i): P3 => {
          const a = (i / 8) * PI
          return [cos(a) * (x + 0.6), sin(a) * 11.4 - 1.4, -0.6]
        })
        c.as({gloss: 0.5}, () =>
          c.limb(
            luk.map(p => ({p, r: [0.5, 1.1] as const})),
            dye(g, 2),
            {sides: 5, up: [0, 0, 1]}
          )
        )
        c.pair(() => {
          c.bone(B.HEAD).ball([x + 1.4, -4.4, -0.6], [2.2, 4, 4], dye(g), {sides: 9, rings: 5})
          c.disc([x + 3.3, -4.4, -0.6], [1, 0, 0], 2.2, 0.4, dye(g, 1), {sides: 8})
        })
        c.bone(B.HAT)
      })
  },
  kask: {
    covers: ['wlosy-gora', 'uszy'],
    make: (rig, g) => {
      const wojskowy = g.brand === 'dywersja'
      const motor = (g.warm ?? 0) > 0
      zeZnakiem(rig, g, 4.6, 2.2, (c, round) => {
        const kolor = dye(g)
        c.as({gloss: wojskowy ? 0.15 : 0.75}, () => {
          if (wojskowy) {
            c.stack(
              [round(-3, 11.8), round(-2.2, 12.2), round(0.6, 11), round(4.6, 10.4), round(8, 7.4), round(9.6, 3.6)],
              12,
              [shade(kolor, 0.8), kolor, shade(kolor, 1.05), kolor, shade(kolor, 1.06)],
              {tip: 10, base: 0}
            )
            return
          }
          if (motor) {
            c.stack(
              [round(-2.6, 11.5), round(-0.4, 11.8), round(3.4, 11.4), round(7.4, 8.6), round(9.4, 4.6)],
              12,
              [kolor, shade(kolor, 1.04), kolor, shade(kolor, 1.06)],
              {tip: 10, base: 0}
            )
            visor(c, 0.4, 10.8, 2.6, dye(g, 2), {drop: 0.6, wide: 1.15})
            return
          }
          c.stack(
            [round(-1, 11.6), round(0.2, 11.6), round(0.6, 10.4), round(3.6, 9.9), round(6.6, 7.6), round(8.6, 3.8)],
            12,
            [shade(kolor, 0.85), kolor, kolor, shade(kolor, 1.06), kolor],
            {tip: 9.2, base: 0}
          )
          visor(c, -0.6, 10.6, 3, kolor, {drop: 0.8, wide: 0.9})
          for (const x of [-2.4, 0, 2.4])
            c.limb(
              [
                [3.4, 9.2],
                [7.6, 6],
                [9.2 - Math.abs(x) * 0.12, 0],
                [7.6, -6],
                [3.4, -9.2]
              ].map(([y, z]) => ({p: [x, y!, z!] as P3, r: [0.7, 0.6] as const})),
              x ? shade(kolor, 0.92) : shade(kolor, 1.12),
              {sides: 4, up: [1, 0, 0]}
            )
        })
      })
      // Pasek pod brodą trzyma kask, a czasem i powagę
      const {c, chin} = rig
      const x = rig.eye.side
      c.bone(B.HEAD).limb(
        [
          [x + 0.6, rig.crown.at[1] - 2, 0],
          [x * 0.86, chin + 5, 2.4],
          [0, chin - 0.5, 4.6],
          [-x * 0.86, chin + 5, 2.4],
          [-x - 0.6, rig.crown.at[1] - 2, 0]
        ].map(p => ({p: p as P3, r: [0.35, 0.75] as const})),
        dye(g, 2),
        {sides: 4, up: [0, 0, 1]}
      )
    }
  },
  korona: {
    covers: [],
    make: (rig, g) =>
      putCap(rig, (c, _pin, _wide, round) => {
        const [kolor, kamien, perla] = [dye(g), dye(g, 1), dye(g, 2)]
        const papier = g.price < 100
        c.as({gloss: papier ? 0.1 : 0.95}, () => {
          c.stack([round(0.4, 8.6), round(0.4, 9.6), round(3, 9.9), round(3, 9)], 12, kolor)
          const n = 9
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2
            const wys = papier ? 5 : 3.4 + 4 * Math.max(0, cos(a)) ** 2
            const w = 2.9
            c.plate(
              [
                [-w, 0],
                [w, 0],
                [0.5, wys],
                [-0.5, wys]
              ],
              [sin(a) * 9.5, 2.8, cos(a) * 8.8],
              [cos(a), 0, -sin(a)],
              [sin(a) * 0.12, 1, cos(a) * 0.12],
              0.5,
              i % 2 ? kolor : shade(kolor, 1.1)
            )
            if (!papier)
              c.ball([sin(a) * (9.5 + wys * 0.12), 3.2 + wys, cos(a) * (8.8 + wys * 0.12)], [0.8, 0.8, 0.8], perla, {sides: 5, rings: 3})
            c.disc([sin(a) * 9.9, 1.8, cos(a) * 9.1], [sin(a), 0, cos(a)], 0.85, 0.4, i % 2 ? kamien : perla, {sides: 6})
          }
        })
      })
  },
  leb: {
    covers: ['wlosy', 'uszy'],
    make: (rig, g) => glowaZwierza(rig, ktoTo(g), [dye(g), dye(g, 1), widoczny(dye(g), dye(g, 2))])
  }
}
