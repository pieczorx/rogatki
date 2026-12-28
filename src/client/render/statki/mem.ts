import {shade} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {
  bandera,
  BIEL,
  CZERN,
  DREWNO,
  DREWNO_J,
  komin,
  kotwica,
  lampka,
  lezak,
  lina,
  maszt,
  MOSIADZ,
  nadbudowka,
  polery,
  pozycyjne,
  relingBurt,
  reling,
  sruba,
  winda,
  zurawiki
} from './osprzet.ts'

// Statki, na których widok dzwoni się do kolegi

const KREM = '#f1e6cc'

export const MEMY: Record<string, ProjektStatku> = {
  titanik: {
    k: {
      l: 14,
      w: 1.9,
      draft: 0.5,
      plan: [
        [0, 0.3],
        [0.04, 0.62],
        [0.14, 0.9],
        [0.3, 1],
        [0.66, 1],
        [0.82, 0.8],
        [0.93, 0.4],
        [1, 0.02]
      ],
      deck: [
        [0, 0.98],
        [0.1, 0.94],
        [0.1, 0.72],
        [0.17, 0.71],
        [0.17, 0.9],
        [0.8, 0.9],
        [0.8, 0.74],
        [0.885, 0.78],
        [0.885, 1],
        [1, 1.1]
      ],
      sheer: [
        [0, 1.02],
        [0.1, 0.98],
        [0.1, 0.78],
        [0.17, 0.77],
        [0.17, 0.95],
        [0.8, 0.95],
        [0.8, 0.8],
        [0.885, 0.84],
        [0.885, 1.05],
        [1, 1.17]
      ],
      rake: [0.55, 0.12],
      flare: [0.97, 0.62],
      keel: 0.55,
      floor: '#cfa066',
      wale: BIEL,
      rail: MOSIADZ,
      planks: 4,
      thick: 0.03,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.01, 0.99, [0.66, 0.78], [0.685, 0.805], MOSIADZ, {n: 10})
      a.napis('TITANIK', 0.927, 0.66, 0.13, MOSIADZ)
      for (const [y, n] of [
        [0.24, 44],
        [0.42, 48],
        [0.56, 44]
      ] as const)
        a.bulaje(0.07, 0.93, y, n, 0.024, '#ffd98a', null)
      // Trzy białe piętra z promenadą
      const rows = {step: 0.09, gap: 0.09, lit: 0.85}
      const y1 = nadbudowka(a, {
        x0: -4.3,
        x1: 3.75,
        w0: 0.84,
        w1: 0.8,
        y: 0.9,
        h: 0.22,
        cut: [0.25, 0.22],
        tyl: [0.2, 0.2],
        color: BIEL,
        roof: DREWNO_J,
        over: 0.02,
        okna: {v: [0.34, 0.74], ...rows}
      })
      const y2 = nadbudowka(a, {
        x0: -3.9,
        x1: 3.5,
        w0: 0.78,
        w1: 0.72,
        y: y1,
        h: 0.22,
        cut: [0.25, 0.22],
        tyl: [0.2, 0.2],
        color: BIEL,
        roof: DREWNO_J,
        over: 0.06,
        okna: {v: [0.3, 0.8], step: 0.16, gap: 0.05, lit: 0.9}
      })
      const y3 = nadbudowka(a, {
        x0: -3.1,
        x1: 2.7,
        w0: 0.42,
        y: y2,
        h: 0.13,
        tyl: [0.1, 0.1],
        cut: [0.1, 0.1],
        color: BIEL,
        roof: '#b9b4aa',
        over: 0.02,
        okna: {v: [0.25, 0.75], ...rows}
      })
      // Mostek kapitański ze skrzydłami
      const most = nadbudowka(a, {
        x0: 2.92,
        x1: 3.32,
        w0: 0.42,
        w1: 0.38,
        y: y2,
        h: 0.2,
        cut: [0.12, 0.16],
        color: BIEL,
        roof: DREWNO,
        over: 0.03,
        okna: {v: [0.36, 0.84], step: 0.08, gap: 0.02, lit: 1}
      })
      s.box(3.1, y2, 0, 0.2, 0.09, 1.56, BIEL)
      for (const [i, x] of [2.3, 0.75, -0.8, -2.35].entries())
        komin(a, x, y3, 0, 0.21, 0.98, ['#e0a04a', '#e0a04a'], {
          long: 1.28,
          lean: 0.17,
          dym: i === 3 ? 0 : 0.8,
          band: [0.5, 0.82],
          sides: 12
        })
      a.bliski(q => {
        for (const x of [2.3, 0.75, -0.8, -2.35]) {
          for (const m of [1, -1]) {
            lina(q, [x - 0.12, y3 + 0.8, 0.2 * m], [x + 0.45, y2, 0.62 * m], 0.005, '#5a4a3a')
            lina(q, [x - 0.12, y3 + 0.8, 0.2 * m], [x - 0.6, y2, 0.62 * m], 0.005, '#5a4a3a')
          }
          stick(q, [x + 0.31, y3, 0.1], [x + 0.12, y3 + 0.86, 0.1], 0.014, MOSIADZ)
        }
        // Szalup jest mniej, niż powinno być. Znowu.
        for (const x of [2.55, 2.0, 1.45, -1.6, -2.2, -2.8])
          for (const m of [1, -1] as const) zurawiki(q, x, y2, 0.66 * m, 0.46, m, 0.2, '#e9dfc4')
        // Drzwi, na których zmieściłyby się dwie osoby
        const [dx, dz] = [0.1, 0.58]
        q.box(dx, y2, dz, 0.34, 0.03, 0.17, '#8a5a33')
        for (const k of [-0.08, 0.08]) q.box(dx + k, y2 + 0.03, dz, 0.11, 0.008, 0.11, '#a8703d')
        q.ico(dx + 0.14, y2 + 0.04, dz + 0.05, 0.012, MOSIADZ)
        // Orkiestra gra dalej
        for (const [i, [x, z]] of (
          [
            [0.2, -0.58],
            [0.42, -0.62],
            [0.05, -0.64]
          ] as const
        ).entries()) {
          q.box(x, y2, z, 0.07, 0.17, 0.05, CZERN, {taper: 0.8}).box(
            x,
            y2 + 0.17,
            z,
            0.06,
            0.06,
            0.055,
            ['#c98a3f', '#e9e4d8', '#6f5a4a'][i]!
          )
          for (const k of [-0.02, 0.02]) q.box(x + k, y2 + 0.225, z, 0.016, 0.03, 0.012, ['#c98a3f', '#e9e4d8', '#6f5a4a'][i]!)
          q.box(x + 0.05, y2 + 0.1, z, 0.04, 0.09, 0.03, '#a8553c')
        }
        for (let i = 0; i < 7; i++)
          lezak(q, -4.05 + (i % 4) * 0.02 - 0.2, y1 + 0.002, -0.5 + i * 0.165, i % 2 ? '#c98a4b' : '#e6d6b0', Math.PI, 0.9)
        // Ładownie z bomami, polery, dzwon
        for (const x of [4.6, 4.95, -5.15]) {
          const y = a.deck((x + 7) / 14)
          q.box(x, y, 0, 0.26, 0.07, 0.5, '#6f5a44', {taper: 0.94, top: '#8a7356'})
        }
        for (const m of [1, -1]) {
          beam(q, [5.35, 1.05, 0.12 * m], [4.55, 1.5, 0.3 * m], 0.028, 0.028, KREM)
          polery(q, 6.1, 1.04, 0.24 * m, 0.022)
          polery(q, -6.5, 0.965, 0.36 * m, 0.022)
        }
        // Kawałek góry lodowej na pamiątkę
        q.as({gloss: 0.8}, g =>
          g
            .ico(5.0, 0.84, 0.5, 0.12, ['#dff2fa', '#c4e4f2', '#f2fbff'], {jag: 0.25, seed: 5})
            .ico(4.8, 0.8, 0.58, 0.06, ['#dff2fa', '#c4e4f2'], {jag: 0.25, seed: 8})
        )
        reling(
          q,
          [
            [-4.3, y1, 0.8],
            [-4.32, y1, 0],
            [-4.3, y1, -0.8]
          ],
          0.09,
          BIEL,
          {step: 0.2}
        )
        reling(
          q,
          [
            [2.75, y2, 0.74],
            [-3.75, y2, 0.8]
          ],
          0.08,
          BIEL,
          {step: 0.4, rows: 1}
        )
        reling(
          q,
          [
            [2.75, y2, -0.74],
            [-3.75, y2, -0.8]
          ],
          0.08,
          BIEL,
          {step: 0.4, rows: 1}
        )
      })
      maszt(s, 5.42, 1.02, 2.3, 0.045, '#c98f54')
      maszt(s, -4.75, 0.72, 2.5, 0.045, '#c98f54')
      a.bliski(q => {
        q.cylinder(5.42, 2.15, 0, 0.075, 0.12, '#c98f54', {sides: 7, r2: 0.09, top: '#6f4a2c'})
        lina(q, [5.42, 3.3, 0], [-4.75, 3.2, 0], 0.005, '#4a3a2c')
        lina(q, [5.42, 3.3, 0], [6.9, 1.2, 0], 0.005, '#4a3a2c')
        lina(q, [-4.75, 3.2, 0], [-6.9, 1.05, 0], 0.005, '#4a3a2c')
        for (const m of [1, -1]) {
          lina(q, [5.42, 2.9, 0], [5.2, 0.85, 0.62 * m], 0.005, '#4a3a2c')
          lina(q, [-4.75, 2.9, 0], [-4.95, 0.8, 0.86 * m], 0.005, '#4a3a2c')
        }
      })
      lampka(s, 5.47, 2.6, 0, 0.03)
      winda(s, 6.25, 1.04, 0, 0.07)
      relingBurt(a, 0.89, 0.995, 0.1, BIEL, {n: 4, step: 0.25, dziob: true})
      relingBurt(a, 0.002, 0.095, 0.1, BIEL, {n: 3, step: 0.25, rufa: true})
      kotwica(a, 0.975, 0.24)
      for (const [i, z] of [-0.32, 0, 0.32].entries()) sruba(a, i === 1 ? -6.42 : -6.2, -0.26, z, 0.17, 3)
      s.box(-6.62, -0.5, 0, 0.18, 0.62, 0.04, shade(color, 0.8))
      pozycyjne(a, 3.1, y2 + 0.1, 0.79, 0.03)
      bandera(a, -6.92, 1.62, 0, 0.42, undefined, 0.62)
      bandera(a, 5.42, 3.3, 0, 0.36, ['#d2382c', '#d2382c', '#f4f1e8', '#d2382c'])
      // Sternik wybrał dziób, bo tam jest król świata
      a.miejsce(6.72, 1.09, 0)
        .miejsce(6.4, 1.07, 0)
        .miejsce(3.42, y2, 0)
        .miejsce(1.0, y2, 0.6)
        .miejsce(0.5, y2, 0.6)
        .miejsce(-0.35, y2, -0.6)
        .miejsce(-1.2, y2, -0.6)
        .miejsce(-4.15, y1, 0.3, {angle: Math.PI})
        .miejsce(-4.15, y1, -0.3, {angle: Math.PI})
        .miejsce(5.0, 0.78, -0.4)
        .miejsce(-5.4, 0.72, 0.3, {angle: Math.PI})
        .miejsce(-6.4, 0.96, 0, {angle: Math.PI})
      s.box(3.0, most, 0, 0.05, 0.12, 0.05, MOSIADZ)
    }
  }
}
