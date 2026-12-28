import {shade} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {
  bandera,
  BIEL,
  CZERN,
  komin,
  kotwica,
  lina,
  maszt,
  nadbudowka,
  polery,
  pozycyjne,
  radar,
  relingBurt,
  sruba,
  STAL_C,
  szalupa,
  wieza,
  winda,
  zurawiki
} from './osprzet.ts'

// Okręty wojenne: działa obracają się groźnie, ale strzelają najwyżej konfetti

export const WOJENNE: Record<string, ProjektStatku> = {
  blyskotka: {
    k: {
      l: 7,
      w: 0.94,
      draft: 0.24,
      plan: [
        [0, 0.5],
        [0.06, 0.74],
        [0.25, 0.94],
        [0.5, 1],
        [0.7, 0.86],
        [0.88, 0.44],
        [1, 0.02]
      ],
      deck: [
        [0, 0.27],
        [0.4, 0.26],
        [0.62, 0.28],
        [0.62, 0.45],
        [0.85, 0.5],
        [1, 0.62]
      ],
      sheer: [
        [0, 0.275],
        [0.4, 0.265],
        [0.62, 0.285],
        [0.62, 0.455],
        [0.85, 0.505],
        [1, 0.64]
      ],
      rake: [0.12, 0.42],
      flare: [0.93, 0.4],
      keel: 0.35,
      under: '#6e3a35',
      floor: '#8a8f8c',
      rail: '#aab2b8',
      planks: 2,
      gloss: 0.25
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.12)
      const ciemny = shade(color, 0.8)
      a.kadlub()
      a.napis('H34', 0.86, 0.24, 0.17, BIEL)
      a.bulaje(0.66, 0.9, 0.37, 9, 0.015, '#4d6a7a', null)
      a.bulaje(0.12, 0.58, 0.17, 16, 0.014, '#4d6a7a', null)
      // Mostek w trzech piętrach
      const y1 = nadbudowka(a, {
        x0: 0.72,
        x1: 1.5,
        w0: 0.27,
        w1: 0.23,
        y: 0.45,
        h: 0.22,
        front: 0.04,
        cut: [0.14, 0.12],
        color: jasny,
        roof: ciemny,
        over: 0.02,
        okna: {v: [0.4, 0.62], step: 0.045, gap: 0.09, lit: 0.6}
      })
      const y2 = nadbudowka(a, {
        x0: 0.8,
        x1: 1.38,
        w0: 0.21,
        w1: 0.19,
        y: y1,
        h: 0.2,
        front: 0.02,
        cut: [0.12, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.045,
        okna: {v: [0.42, 0.78], step: 0.075, gap: 0.02, lit: 1}
      })
      nadbudowka(a, {x0: 0.86, x1: 1.12, w0: 0.12, y: y2, h: 0.13, front: 0.03, color: jasny, roof: ciemny})
      s.box(0.98, y2 + 0.13, 0, 0.09, 0.05, 0.36, ciemny, {bottom: true})
      // Maszt palowy, reje i radar
      maszt(s, 0.62, 0.45, 1.5, 0.03, jasny)
      for (const m of [1, -1]) stick(s, [0.42, 0.45, 0.16 * m], [0.62, 1.35, 0], 0.014, jasny)
      stick(s, [0.62, 1.5, -0.26], [0.62, 1.5, 0.26], 0.012, jasny)
      stick(s, [0.62, 1.28, -0.18], [0.62, 1.28, 0.18], 0.012, jasny)
      radar(a, 0.62, 1.95, 0, 0.26, '#c3cad0')
      komin(a, 0.12, 0.27, 0, 0.17, 0.72, [jasny, ciemny], {long: 1.35, lean: 0.14, dym: 0.55, band: [0.7, 0.8]})
      komin(a, -0.72, 0.27, 0, 0.17, 0.66, [jasny, ciemny], {long: 1.35, lean: 0.14, dym: 0.55, band: [0.7, 0.8]})
      // Rufowe stanowisko i trzy pary wież
      const r = nadbudowka(a, {
        x0: -1.95,
        x1: -1.35,
        w0: 0.2,
        y: 0.265,
        h: 0.2,
        cut: [0.08, 0.08],
        tyl: [0.08, 0.08],
        color: jasny,
        roof: ciemny,
        over: 0.02,
        okna: {v: [0.4, 0.66], step: 0.045, gap: 0.09}
      })
      wieza(a, 2.35, 0.545, 0, 0.32, 2, jasny)
      wieza(a, 1.78, 0.68, 0, 0.32, 2, jasny)
      s.cylinder(1.78, 0.46, 0, 0.16, 0.2, ciemny, {sides: 9})
      wieza(a, -1.68, r + 0.05, 0, 0.32, 2, jasny, true)
      wieza(a, -2.5, 0.32, 0, 0.32, 2, jasny, true)
      a.bliski(q => {
        // Aparat torpedowy między kominami
        q.cylinder(-0.3, 0.26, 0, 0.12, 0.05, ciemny, {sides: 9})
        for (const z of [-0.09, -0.03, 0.03, 0.09])
          q.barrel(-0.3, 0.345, z, 0.028, 0.52, z > 0 ? jasny : shade(jasny, 0.95), {sides: 6, cap: CZERN})
        zurawiki(q, 0.3, 0.27, 0.34, 0.34, 1, 0.24, null, BIEL)
        zurawiki(q, 0.3, 0.27, -0.34, 0.34, -1, 0.24, null, BIEL)
        szalupa(q, -1.12, 0.28, 0.24, 0.3, jasny, '#8a8a72')
        // Bomby głębinowe w zrzutni; w środku ogórki
        for (const z of [-0.17, 0.17])
          for (let i = 0; i < 4; i++) q.barrel(-3.12 + i * 0.075, 0.31, z, 0.034, 0.08, '#4f6b4a', {along: 'z', sides: 7, cap: '#3f573c'})
        for (const m of [1, -1]) {
          // Zdwojone działka przeciwlotnicze
          for (const x of [-1.12, 0.36]) {
            q.cylinder(x, 0.46 - (x < 0 ? 0.19 : 0), 0.3 * m, 0.045, 0.06, ciemny, {sides: 6})
            for (const d of [-0.014, 0.014])
              stick(q, [x, 0.53 - (x < 0 ? 0.19 : 0), 0.3 * m + d], [x + 0.13, 0.62 - (x < 0 ? 0.19 : 0), 0.3 * m + d], 0.008, CZERN)
          }
          polery(q, 2.75, 0.555, 0.1 * m, 0.016)
          polery(q, -2.95, 0.275, 0.2 * m, 0.016)
        }
        lina(q, [0.62, 1.9, 0], [3.4, 0.66, 0], 0.005, STAL_C)
        lina(q, [0.62, 1.9, 0], [-3.3, 0.36, 0], 0.005, STAL_C)
        beam(q, [0.98, y2 + 0.2, 0], [1.16, y2 + 0.2, 0], 0.03, 0.03, CZERN, {caps: true})
        q.as({neon: 0.8}, g => g.cylinder(0.9, y2 + 0.18, 0.13, 0.035, 0.03, '#ffe9a8', {sides: 7}))
      })
      winda(s, 2.9, 0.58, 0, 0.045)
      relingBurt(a, 0.64, 0.98, 0.09, '#b9c1c7', {n: 5, step: 0.3})
      relingBurt(a, 0.02, 0.6, 0.09, '#b9c1c7', {n: 6, step: 0.34, rufa: true})
      kotwica(a, 0.93, 0.15)
      for (const m of [1, -1]) sruba(a, -3.2, -0.14, 0.14 * m, 0.09)
      pozycyjne(a, 1.1, y1 + 0.08, 0.215, 0.024)
      bandera(a, -3.42, 0.72, 0, 0.32, undefined, 0.45)
      a.miejsce(1.2, y2 + 0.02, 0)
        .miejsce(2.95, 0.6, 0.1)
        .miejsce(2.05, 0.51, -0.2)
        .miejsce(-0.95, 0.265, 0.1)
        .miejsce(-2.05, 0.27, -0.1, {angle: Math.PI})
        .miejsce(-2.95, 0.27, 0, {angle: Math.PI})
    }
  }
}
