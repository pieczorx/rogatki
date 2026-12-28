import {shade} from '../kit.ts'
import {stick} from '../models/tools.ts'
import type {Lodz, ProjektStatku} from './lodz.ts'
import {
  bandera,
  BIEL,
  kopula,
  kotwica,
  lezak,
  nadbudowka,
  odbijacze,
  plyta,
  pozycyjne,
  radar,
  reling,
  relingBurt,
  rzut,
  SZYBA_C
} from './osprzet.ts'

// Jachty: od pierwszego kredytu po statek, który ma w środku drugi statek

const TEAK = '#c98f54'

/** Leżanka na dziobie: materace z zagłówkami */
export function materace(a: Lodz, x: number, y: number, n: number, l: number, w: number, color = '#f7efe0'): void {
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * w * 1.08
    a.s.box(x, y, z, l, 0.03, w, color, {taper: 0.94})
    a.s.box(x - l * 0.4, y + 0.03, z, l * 0.16, 0.022, w * 0.86, shade(a.color, 1.1))
  }
}

export const JACHTY: Record<string, ProjektStatku> = {
  slonsiker: {
    k: {
      l: 3.1,
      w: 0.84,
      draft: 0.14,
      plan: [
        [0, 0.84],
        [0.14, 0.94],
        [0.45, 1],
        [0.7, 0.86],
        [0.88, 0.48],
        [1, 0.02]
      ],
      deck: [
        [0, 0.07],
        [0.075, 0.07],
        [0.075, 0.2],
        [0.55, 0.24],
        [1, 0.37]
      ],
      sheer: [
        [0, 0.07],
        [0.075, 0.07],
        [0.075, 0.24],
        [0.55, 0.28],
        [1, 0.39]
      ],
      rake: [0, 0.42],
      flare: [0.84, 0.4],
      keel: 0.15,
      under: '#1f3157',
      rail: BIEL,
      floor: TEAK,
      planks: 4,
      gloss: 0.85
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.pas(0.3, 0.68, 0.125, [0.18, 0.19], SZYBA_C, {n: 3, gap: 0.05, glow: 1, gloss: 0.95})
      a.pas(0.1, 0.95, [0.045, 0.07], [0.055, 0.085], BIEL, {n: 6})
      const top = nadbudowka(a, {
        x0: -0.86,
        x1: 0.78,
        w0: 0.31,
        w1: 0.27,
        y: 0.215,
        h: 0.23,
        front: 0.5,
        side: 0.03,
        cut: [0.3, 0.13],
        color: BIEL,
        okna: {v: [0.3, 0.84], step: 0.3, gap: 0.012, color: SZYBA_C, lit: 0.8, sciany: [0, 1, 2, 3, 4]}
      })
      // Zadaszony kokpit z tyłu i flybridge na górze
      plyta(s, rzut(-1.2, -0.5, 0.33, 0.33, undefined, [0.05, 0.05]), top - 0.012, 0.03, BIEL)
      for (const m of [1, -1]) stick(s, [-1.16, 0.22, 0.3 * m], [-1.12, top, 0.3 * m], 0.014, BIEL)
      nadbudowka(a, {x0: -0.78, x1: 0.16, w0: 0.25, w1: 0.22, y: top, h: 0.07, front: 0.08, cut: [0.1, 0.1], color: BIEL, roof: TEAK})
      a.bliski(q => {
        q.as({gloss: 0.9}, g =>
          g
            .quad([0.1, top + 0.07, 0.16], [0.1, top + 0.07, -0.16], [0.03, top + 0.13, -0.15], [0.03, top + 0.13, 0.15], '#6a9cb2')
            .quad([0.1, top + 0.07, -0.16], [0.1, top + 0.07, 0.16], [0.03, top + 0.13, 0.15], [0.03, top + 0.13, -0.15], '#527f94')
        )
        q.box(-0.6, top + 0.07, 0, 0.16, 0.05, 0.34, '#f7efe0', {top: shade(a.color, 1.05)})
        q.box(-0.95, 0.21, 0, 0.14, 0.09, 0.2, BIEL, {top: '#c98a45'})
        lezak(q, -1.08, 0.21, 0.2, '#f7efe0', 0.2, 1.1)
        lezak(q, -1.08, 0.21, -0.2, '#f7efe0', -0.2, 1.1)
      })
      // Łuk z radarem i kopułami
      for (const m of [1, -1]) stick(s, [-0.72, top + 0.05, 0.23 * m], [-0.86, top + 0.24, 0.17 * m], 0.02, BIEL)
      s.box(-0.86, top + 0.23, 0, 0.09, 0.03, 0.4, BIEL, {bottom: true})
      kopula(s, -0.86, top + 0.26, 0.12, 0.045)
      kopula(s, -0.86, top + 0.26, -0.12, 0.045)
      radar(a, -0.86, top + 0.26, 0, 0.15)
      materace(a, 0.92, 0.33, 2, 0.32, 0.14)
      relingBurt(a, 0.4, 0.985, 0.08, '#e6eaec', {n: 6, step: 0.2, dziob: true, r: 0.005})
      a.bliski(q =>
        reling(
          q,
          [
            [-1.42, 0.075, 0.3],
            [-1.42, 0.075, 0.12]
          ],
          0.1,
          '#e6eaec',
          {step: 0.1, r: 0.005}
        )
      )
      odbijacze(a, [0.2, 0.34, 0.48], 'balon', 0.036)
      kotwica(a, 0.94, 0.09, '#8d97a5')
      pozycyjne(a, 0.3, 0.34, 0.31, 0.02)
      bandera(a, -1.5, 0.3, 0, 0.2, undefined, 0.24)
      a.miejsce(-0.1, top + 0.07, 0.1)
        .miejsce(-0.6, top + 0.12, 0.08, {sit: true})
        .miejsce(-0.6, top + 0.12, -0.1, {sit: true})
        .miejsce(0.92, 0.36, 0.08, {sit: true, angle: Math.PI})
        .miejsce(0.92, 0.36, -0.08, {sit: true, angle: Math.PI})
        .miejsce(-1.42, 0.075, 0, {angle: Math.PI})
    }
  }
}
