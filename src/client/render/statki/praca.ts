import {shade} from '../kit.ts'
import {fish} from '../models/bits.ts'
import {beam, stick} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {
  bandera,
  BIEL,
  CZERWIEN,
  DREWNO,
  kolo,
  komin,
  kotwica,
  lampka,
  lina,
  maszt,
  nadbudowka,
  odbijacze,
  POMARANCZ,
  pozycyjne,
  radar,
  relingBurt,
  skrzynia,
  STAL,
  STAL_C,
  winda
} from './osprzet.ts'

// Statki do pracy: mają zapach, numer burtowy i kogoś, kto wstaje o czwartej

export const ROBOCZE: Record<string, ProjektStatku> = {
  kuter: {
    k: {
      l: 2.3,
      w: 0.84,
      draft: 0.18,
      plan: [
        [0, 0.7],
        [0.12, 0.88],
        [0.4, 1],
        [0.66, 0.94],
        [0.86, 0.6],
        [1, 0.03]
      ],
      deck: [
        [0, 0.19],
        [0.5, 0.17],
        [0.74, 0.22],
        [0.74, 0.34],
        [1, 0.42]
      ],
      sheer: [
        [0, 0.3],
        [0.5, 0.27],
        [0.74, 0.37],
        [1, 0.49]
      ],
      rake: [0.06, 0.3],
      flare: [0.9, 0.42],
      keel: 0.35,
      rail: BIEL,
      floor: '#b88a55',
      planks: 4,
      gloss: 0.35
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.pas(0.02, 0.98, [0.225, 0.36], [0.245, 0.385], BIEL, {n: 7})
      // Sterówka przy dziobie, z tyłu miejsce na sieci
      const top = nadbudowka(a, {
        x0: 0.12,
        x1: 0.62,
        w0: 0.22,
        w1: 0.2,
        y: 0.18,
        h: 0.44,
        front: -0.05,
        cut: [0.09, 0.08],
        color: BIEL,
        roof: POMARANCZ,
        over: 0.045,
        okna: [{v: [0.56, 0.86], step: 0.1, lit: 1}]
      })
      komin(a, 0.02, 0.18, -0.13, 0.045, 0.56, [STAL_C, CZERWIEN], {lean: 0, sides: 6, dym: 0.3})
      maszt(s, 0.3, top, 0.62, 0.02, '#e6e2d6')
      stick(s, [0.3, top + 0.42, -0.14], [0.3, top + 0.42, 0.14], 0.01, '#e6e2d6')
      radar(a, 0.48, top + 0.02, 0, 0.16)
      lampka(s, 0.3, top + 0.65, 0, 0.022)
      // Bramownica z bloczkami na rufie
      for (const m of [1, -1]) beam(s, [-0.86, 0.26, 0.3 * m], [-0.98, 0.86, 0.22 * m], 0.04, 0.04, '#e0a92e')
      beam(s, [-0.98, 0.86, -0.25], [-0.98, 0.86, 0.25], 0.045, 0.045, '#e0a92e', {caps: true})
      stick(s, [0.02, 0.62, 0], [-0.7, 0.92, 0], 0.018, '#e0a92e')
      a.bliski(q => {
        lina(q, [0.3, top + 0.55, 0], [-0.7, 0.93, 0], 0.005, STAL_C)
        lina(q, [0.3, top + 0.55, 0], [-0.98, 0.88, 0], 0.005, STAL_C)
        lina(q, [0.3, top + 0.6, 0], [a.x(0.99), 0.5, 0], 0.005, STAL_C)
        // Sieć zwinięta na bębnie i ta, która zawsze się plącze
        q.barrel(-0.62, 0.3, 0, 0.1, 0.34, '#3f8f7f', {along: 'z', sides: 9, cap: '#2f6f63'})
        for (const m of [1, -1]) q.barrel(-0.62, 0.3, 0.18 * m, 0.13, 0.02, STAL, {along: 'z', sides: 9})
        q.ico(-0.28, 0.2, 0.2, 0.11, ['#3f8f7f', '#357a6d', '#4a9d8c'], {jag: 0.22, squash: 0.5, seed: 4})
        for (const [i, [x, z]] of (
          [
            [-0.33, 0.26],
            [-0.22, 0.2],
            [-0.3, 0.13],
            [-0.2, 0.28]
          ] as const
        ).entries())
          q.ico(x, 0.25, z, 0.024, i % 2 ? '#f0bf2a' : POMARANCZ)
        // Skrzynki z rybami i mewa, która pilnuje
        for (const [i, [x, z]] of (
          [
            [-0.24, -0.22],
            [-0.38, -0.24],
            [-0.3, -0.1]
          ] as const
        ).entries()) {
          q.box(x, 0.175, z, 0.13, 0.05, 0.1, ['#2f78b7', '#c9574b', '#2f78b7'][i]!)
          for (const k of [-0.03, 0.02]) q.add(fish(0.036, ['#8fa3b0', '#b9c7cf', '#8fa3b0']), x + k * 0.5, 0.235, z + k, 0.3 + k * 9)
        }
        skrzynia(q, 0.02, 0.175, 0.2, 0.1, undefined, 0.4)
        q.box(0.55, top + 0.022, 0.12, 0.05, 0.035, 0.03, BIEL, {taper: 0.7})
          .box(0.575, top + 0.05, 0.12, 0.024, 0.024, 0.022, BIEL)
          .box(0.592, top + 0.055, 0.12, 0.016, 0.008, 0.008, POMARANCZ)
        kolo(q, 0.36, 0.46, 0.225, 0.055, 1)
        kolo(q, 0.36, 0.46, -0.225, 0.055, -1)
        q.box(0.2, 0.18, 0.223, 0.11, 0.3, 0.012, DREWNO)
      })
      winda(s, a.x(0.86), 0.375, 0, 0.045)
      relingBurt(a, 0.76, 0.985, 0.11, '#e6e2d6', {n: 3, step: 0.18, dziob: true})
      odbijacze(a, [0.16, 0.34, 0.52])
      kotwica(a, 0.9, 0.11)
      a.napis('UST-12', 0.66, 0.15, 0.08, BIEL)
      pozycyjne(a, 0.45, top - 0.09, 0.225, 0.02)
      bandera(a, 0.3, top + 0.6, 0, 0.18)
      a.miejsce(0.4, 0.18, 0).miejsce(-0.5, 0.175, 0.24).miejsce(-0.1, 0.175, -0.05, {angle: 2.4}).miejsce(a.x(0.92), 0.39, 0)
      a.k.under && s.box(a.x(0) - 0.01, -0.16, 0, 0.05, 0.2, 0.02, shade(a.k.under, 0.8))
    }
  }
}
