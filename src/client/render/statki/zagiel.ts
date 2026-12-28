import {shade} from '../kit.ts'
import {stick} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {bandera, BIEL, fok, grot, lina, maszt, STAL} from './osprzet.ts'

// Żaglówki: bez wiatru stoją i wyglądają, z wiatrem wyprzedzają silnik

export const ZAGLOWE: Record<string, ProjektStatku> = {
  omega: {
    k: {
      l: 1.35,
      w: 0.44,
      draft: 0.08,
      plan: [
        [0, 0.62],
        [0.16, 0.84],
        [0.42, 1],
        [0.66, 0.88],
        [0.86, 0.46],
        [1, 0.02]
      ],
      deck: [
        [0, 0.14],
        [0.1, 0.14],
        [0.1, 0.05],
        [0.62, 0.05],
        [0.62, 0.165],
        [1, 0.2]
      ],
      sheer: [
        [0, 0.145],
        [0.3, 0.14],
        [0.62, 0.165],
        [1, 0.205]
      ],
      rake: [0.03, 0.12],
      keel: 0.25,
      under: '#f2eee4',
      rail: '#8a5a33',
      floor: '#d8a463',
      planks: 4,
      gloss: 0.7
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.pas(0.02, 0.97, 0.1, [0.108, 0.15], BIEL, {n: 6})
      const x = a.x(0.6)
      maszt(s, x, 0.16, 1.55, 0.019)
      grot(a, x - 0.02, 0.36, 1.26, 0.62, {stripe: a.color, znak: 'slonce'})
      fok(a, a.x(0.98), 0.23, 1.1, 0.42, 0.5)
      a.bliski(q => {
        lina(q, [a.x(0.98), 0.21, 0], [x, 1.62, 0], 0.004, '#8d97a5')
        lina(q, [a.x(0.02), 0.15, 0], [x, 1.68, 0], 0.004, '#8d97a5')
        for (const m of [1, -1]) lina(q, [x - 0.08, 0.15, 0.2 * m], [x, 1.4, 0], 0.004, '#8d97a5')
        // Ławki, miecz w skrzyni i rumpel
        for (const f of [0.2, 0.42]) q.box(a.x(f), 0.092, 0, 0.09, 0.016, a.half(f) * 1.86, '#b98a4f', {bottom: true})
        q.box(a.x(0.48), 0.05, 0, 0.24, 0.055, 0.024, '#8a5a33')
        stick(q, [a.x(0.01), 0.16, 0], [a.x(0.2), 0.17, 0.03], 0.01, '#8a5a33')
        q.box(a.x(0) - 0.012, -0.1, 0, 0.03, 0.27, 0.016, '#8a5a33')
        q.box(a.x(0.55), 0.052, 0.1, 0.07, 0.06, 0.05, shade('#f07a2a', 1), {taper: 0.8})
        q.cylinder(a.x(0.76), 0.18, 0, 0.012, 0.03, STAL, {sides: 5})
      })
      bandera(a, x, 1.76, 0, 0.13)
      a.miejsce(a.x(0.2), 0.108, 0.06, {sit: true})
        .miejsce(a.x(0.42), 0.108, -0.08, {sit: true})
        .miejsce(a.x(0.42), 0.108, 0.1, {sit: true})
    }
  }
}
