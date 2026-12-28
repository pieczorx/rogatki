import {Shape, shade, type Vec} from '../kit.ts'
import {autoModel, autoModelFar, autoOff} from '../auta/index.ts'
import {ball} from '../models/bits.ts'
import {beam, stick, turned, warp} from '../models/tools.ts'
import {kopiec, stos} from './ladunek.ts'
import type {ProjektStatku} from './lodz.ts'
import {zaburtowy} from './motor.ts'
import {blok} from './praca.ts'
import {
  bandera,
  beczka,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_C,
  DREWNO_J,
  fok,
  kolo,
  komin,
  kotwica,
  lampka,
  lezak,
  lina,
  maszt,
  MOSIADZ,
  nadbudowka,
  polery,
  POMARANCZ,
  pozycyjne,
  radar,
  rejowy,
  relingBurt,
  reling,
  sruba,
  STAL,
  STAL_C,
  ster,
  szalupa,
  wanty,
  wieza,
  winda,
  wspolna,
  zurawiki
} from './osprzet.ts'
import {furty, pawez} from './wojenny.ts'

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
  },

  wanna: {
    k: {
      l: 0.74,
      w: 0.36,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.05],
        [1, 0.05]
      ]
    },
    rys(a) {
      const {s, color} = a
      const n = a.far ? 8 : 14
      const wanna = new Shape().look({season: 'czysty', gloss: 0.95})
      wanna.lathe(
        0,
        0,
        0,
        [
          [0, -0.06],
          [0.12, -0.06],
          [0.16, 0.05],
          [0.172, 0.16],
          [0.19, 0.175],
          [0.186, 0.19],
          [0.152, 0.18],
          [0.135, 0.075],
          [0, 0.07]
        ],
        [
          shade(color, 0.7),
          color,
          shade(color, 1.05),
          shade(color, 1.1),
          shade(color, 1.1),
          shade(color, 1.08),
          shade(color, 0.92),
          '#7fd0e4'
        ],
        n
      )
      s.add(
        warp(wanna, ([x, y, z]) => [x * 1.94 + (x < 0 && y > 0.14 ? -0.0 : 0), y + (x < -0.1 && y > 0.14 ? (-0.1 - x) * 0.5 : 0), z * 0.94])
      )
      a.bliski(q => {
        // Złote łapy, kran i prysznic, bo woda ma być tylko w środku
        for (const x of [-0.2, 0.2])
          for (const m of [1, -1]) beam(q, [x, 0.0, 0.12 * m], [x * 1.25, -0.1, 0.16 * m], 0.035, 0.035, MOSIADZ, {tip: 0.5})
        stick(q, [0.33, 0.17, 0.06], [0.33, 0.72, 0.06], 0.009, STAL)
        stick(q, [0.33, 0.72, 0.06], [0.18, 0.74, 0.02], 0.009, STAL)
        q.lathe(
          0.17,
          0.69,
          0.02,
          [
            [0.04, 0],
            [0.012, 0.03]
          ],
          STAL,
          7
        )
        q.tube(
          [
            [0.34, 0.18, -0.03],
            [0.34, 0.27, -0.03],
            [0.27, 0.27, -0.03],
            [0.26, 0.24, -0.03]
          ],
          0.012,
          MOSIADZ,
          {sides: 5}
        )
        for (const m of [0.02, -0.08]) q.ico(0.35, 0.21, m, 0.018, m > 0 ? '#2f78b7' : CZERWIEN)
        for (const [i, [x, z]] of (
          [
            [0.16, 0.06],
            [0.1, -0.07],
            [0.2, -0.04],
            [0.02, 0.08],
            [0.24, 0.02],
            [0.05, -0.09]
          ] as const
        ).entries())
          q.ico(x, 0.095, z, 0.03 + (i % 3) * 0.01, '#f7fbff')
        ball(q, 0.12, 0.1, 0.01, 0.026, '#f6c915', 5)
        ball(q, 0.135, 0.14, 0.01, 0.018, '#f6c915', 5)
        q.box(0.155, 0.146, 0.01, 0.018, 0.008, 0.012, POMARANCZ)
        beam(q, [-0.08, 0.2, 0.17], [-0.08, 0.2, -0.17], 0.05, 0.012, DREWNO_J, {caps: true})
        q.box(-0.08, 0.206, 0.1, 0.035, 0.02, 0.06, '#ef9fb0')
      })
      zaburtowy(a, -0.42, 0.2, 0, 0.8, CZERWIEN)
      a.miejsce(-0.16, 0.085, 0, {sit: true})
    }
  },

  kanapa: {
    k: {
      l: 0.95,
      w: 0.95,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.04],
        [1, 0.04]
      ]
    },
    rys(a) {
      const {s, color} = a
      // Styropian pod spodem trzyma lepiej niż kredyt
      s.box(0, -0.06, 0, 0.94, 0.1, 0.92, '#e8ecef', {bottom: true})
      s.box(0, 0.04, 0, 0.98, 0.02, 0.96, '#c9574b')
      const ciemny = shade(color, 0.86)
      s.box(-0.26, 0.06, 0, 0.32, 0.1, 0.84, ciemny)
      s.box(-0.42, 0.06, 0, 0.12, 0.32, 0.9, color, {taper: 0.92})
      for (const m of [1, -1]) s.box(-0.24, 0.06, 0.42 * m, 0.38, 0.2, 0.1, color, {taper: 0.94})
      for (const z of [-0.24, 0, 0.24]) s.box(-0.24, 0.16, z, 0.3, 0.05, 0.23, shade(color, 1.12), {taper: 0.95})
      a.bliski(q => {
        q.add(
          turned(new Shape().look({season: 'czysty'}).box(0, 0, 0, 0.05, 0.14, 0.14, '#f0bf2a', {taper: 0.85}), 0, 0, 0.25),
          -0.31,
          0.21,
          0.25
        )
        q.add(
          turned(new Shape().look({season: 'czysty'}).box(0, 0, 0, 0.05, 0.14, 0.14, '#2f78b7', {taper: 0.85}), 0, 0, 0.25),
          -0.31,
          0.21,
          -0.29
        )
        // Stolik z pilotem i lampa z abażurem
        q.box(0.22, 0.14, 0, 0.22, 0.02, 0.42, DREWNO_J, {bottom: true})
        for (const x of [0.13, 0.31]) for (const m of [1, -1]) stick(q, [x, 0.06, 0.18 * m], [x, 0.14, 0.18 * m], 0.01, DREWNO)
        q.box(0.2, 0.16, 0.06, 0.09, 0.012, 0.03, CZERN).box(0.215, 0.172, 0.06, 0.012, 0.004, 0.012, CZERWIEN)
        q.cylinder(0.25, 0.16, -0.08, 0.05, 0.03, BIEL, {sides: 8, r2: 0.06, top: '#e8a52c'})
        for (const [i, [x, z]] of (
          [
            [0.24, -0.1],
            [0.27, -0.06],
            [0.23, -0.06]
          ] as const
        ).entries())
          q.ico(x, 0.195, z, 0.018, i % 2 ? '#f7ecc0' : '#f0dc90')
        stick(q, [0.36, 0.06, 0.38], [0.36, 0.5, 0.38], 0.01, MOSIADZ)
        q.as({neon: 0.6}, g =>
          g.lathe(
            0.36,
            0.47,
            0.38,
            [
              [0.09, 0],
              [0.05, 0.12]
            ],
            '#ffe2a0',
            8
          )
        )
        // Kot, prawdziwy kapitan
        q.box(-0.42, 0.38, -0.2, 0.1, 0.06, 0.16, '#4a4650', {taper: 0.8}).box(-0.4, 0.42, -0.11, 0.07, 0.06, 0.06, '#4a4650')
        for (const k of [-0.018, 0.018]) q.box(-0.4, 0.475, -0.11 + k, 0.016, 0.025, 0.016, '#4a4650', {taper: 0.2})
        stick(q, [-0.42, 0.4, -0.28], [-0.37, 0.28, -0.33], 0.014, '#4a4650')
        for (const m of [1, -1]) kolo(q, 0.0, 0.0, 0.468 * m, 0.045, m as 1 | -1)
      })
      zaburtowy(a, -0.54, 0.2, 0, 0.9)
      for (const z of [0, 0.24, -0.24]) a.miejsce(-0.22, 0.21, z, {sit: true})
    }
  },

  'maluch-wodny': {
    k: {
      l: 0.9,
      w: 0.52,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.02],
        [1, 0.02]
      ]
    },
    rys(a) {
      const {s, color} = a
      const auto = autoOff(a.far ? autoModelFar('maluch', color) : autoModel('maluch', color))
      s.add(auto, 0.01, -0.02, 0, 0, 1.3)
      // Pływaki z beczek i linka, na której wszystko wisi
      for (const m of [1, -1]) {
        for (const x of [-0.25, 0.25]) {
          s.barrel(x, 0.0, 0.29 * m, 0.075, 0.42, x > 0 ? '#2f78b7' : '#3f8ac4', {sides: a.far ? 5 : 8, cap: '#1f5a8c'})
          a.bliski(q => {
            for (const k of [-0.11, 0.11]) q.barrel(x + k, 0.0, 0.29 * m, 0.08, 0.022, '#1f5a8c', {sides: 8})
          })
        }
      }
      for (const x of [-0.3, 0.3]) s.box(x, 0.075, 0, 0.05, 0.025, 0.66, DREWNO, {bottom: true})
      a.bliski(q => {
        // Fajka do nurkowania; walizki na dachu jeżdżą z nim od osiemdziesiątego siódmego
        q.tube(
          [
            [-0.32, 0.15, 0.1],
            [-0.38, 0.3, 0.1],
            [-0.38, 0.56, 0.1],
            [-0.33, 0.62, 0.1]
          ],
          0.02,
          POMARANCZ,
          {sides: 6}
        )
        for (const m of [1, -1]) kolo(q, 0.02, 0.0, 0.37 * m, 0.05, m as 1 | -1)
        lina(q, [0.42, 0.09, 0.12], [0.55, -0.02, 0.05], 0.007)
      })
      sruba(a, -0.45, -0.03, 0, 0.055)
      bandera(a, -0.36, 0.72, -0.12, 0.13, undefined, 0.38)
      a.miejsce(0.0, 0.14, -0.065, {sit: true})
        .miejsce(0.0, 0.14, 0.065, {sit: true})
        .miejsce(-0.15, 0.14, -0.065, {sit: true})
        .miejsce(-0.15, 0.14, 0.065, {sit: true})
    }
  },

  nalesnik: {
    k: {
      l: 1.7,
      w: 0.88,
      draft: 0.12,
      plan: [
        [0, 0.3],
        [0.1, 0.66],
        [0.3, 0.94],
        [0.5, 1],
        [0.7, 0.94],
        [0.9, 0.6],
        [1, 0.2]
      ],
      deck: [
        [0, 0.2],
        [0.14, 0.12],
        [0.86, 0.12],
        [1, 0.2]
      ],
      sheer: [
        [0, 0.34],
        [0.2, 0.22],
        [0.5, 0.2],
        [0.8, 0.22],
        [1, 0.36]
      ],
      rake: [0.12, 0.14],
      flare: [0.76, 0.6],
      keel: 0.5,
      under: '#c98a45',
      wale: '#d9a050',
      rail: '#b8752f',
      floor: '#fbf3dc',
      planks: 2,
      thick: 0.05,
      gloss: 0.35,
      // Przypieczone plamy, każda strona po dwie minuty
      paint: (strip, f, color) => (strip === 2 && Math.round(f * 40) % 3 === 0 ? shade(color, 0.86) : undefined)
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const x = a.x(0.52)
      // Widelec zamiast masztu, a na nim drugi naleśnik
      s.cylinder(x, 0.12, 0, 0.026, 1.05, STAL, {sides: 6, r2: 0.02})
      beam(s, [x, 1.15, 0], [x, 1.26, 0], 0.035, 0.18, '#c8d0d8', {caps: true})
      for (const z of [-0.075, -0.025, 0.025, 0.075]) beam(s, [x, 1.24, z], [x, 1.46, z], 0.02, 0.022, '#c8d0d8', {tip: 0.4})
      a.czesc(
        'zagiel',
        wspolna(`nalesnik${color}`, () => {
          const q = new Shape().look({season: 'czysty', gloss: 0.2})
          const n = 12
          const at = (i: number, k: number): Vec => {
            const g = (i / n) * Math.PI * 2
            const r = 0.38 * k * (1 + ((i * 5) % 3) * 0.03)
            return [-0.4 + Math.cos(g) * r, 0.4 + Math.sin(g) * r, 0.1 * (1 - k * k)]
          }
          for (let i = 0; i < n; i++) {
            for (const [k0, k1, c] of [
              [0, 0.45, shade(color, 1.1)],
              [0.45, 0.86, i % 3 ? shade(color, 1.12) : shade(color, 0.86)],
              [0.86, 1, shade(color, 0.72)]
            ] as const) {
              if (k0 === 0) q.tri(at(0, 0), at(i, k1), at(i + 1, k1), c).tri(at(0, 0), at(i + 1, k1), at(i, k1), shade(c, 0.88))
              else
                q.quad(at(i, k0), at(i, k1), at(i + 1, k1), at(i + 1, k0), c).quad(
                  at(i + 1, k0),
                  at(i + 1, k1),
                  at(i, k1),
                  at(i, k0),
                  shade(c, 0.88)
                )
            }
          }
          // Plama z dżemu
          for (let i = 0; i < 7; i++) {
            const p = (j: number): Vec => {
              const g = (j / 7) * Math.PI * 2
              return [-0.44 + Math.cos(g) * 0.13 * (j % 2 ? 1 : 0.7), 0.44 + Math.sin(g) * 0.12, 0.112]
            }
            q.tri([-0.44, 0.44, 0.115], p(i), p((i + 1) % 7), '#b8283a')
          }
          stick(q, [0, 0.03, 0], [-0.8, 0.05, 0], 0.012, DREWNO)
          return q
        }),
        x - 0.02,
        0.3,
        0,
        {swing: 1.1, belly: true}
      )
      a.bliski(q => {
        // Twaróg, truskawki, jagody i masło, które pilnuje kursu
        for (const [i, [fx, z]] of (
          [
            [0.24, 0.16],
            [0.34, -0.22],
            [0.66, 0.22],
            [0.76, -0.12],
            [0.2, -0.1],
            [0.62, -0.26]
          ] as const
        ).entries())
          q.ico(a.x(fx), 0.135, z, 0.085, ['#fffaf0', '#f7ecd4'], {jag: 0.2, squash: 0.5, seed: i})
        const truskawka = (px: number, py: number, pz: number, r: number): void => {
          q.lathe(
            px,
            py,
            pz,
            [
              [0, 0],
              [r * 0.7, r * 0.5],
              [r, r * 1.3],
              [r * 0.5, r * 1.75]
            ],
            '#d2283a',
            7
          ).lathe(
            px,
            py + r * 1.65,
            pz,
            [
              [r * 0.8, 0],
              [0, r * 0.4]
            ],
            '#5fa03a',
            5
          )
        }
        for (const [fx, z] of [
          [0.8, 0.06],
          [0.3, 0.24],
          [0.17, 0.05]
        ] as const)
          truskawka(a.x(fx), 0.14, z, 0.05)
        for (let i = 0; i < 9; i++)
          q.ico(a.x(0.6 + (i % 5) * 0.045), 0.145, -0.05 + ((i * 7) % 5) * 0.045, 0.019, i % 2 ? '#3a4a8a' : '#4a3a7a')
        q.box(a.x(0.9), 0.17, 0, 0.12, 0.05, 0.1, '#f7dc5a', {taper: 0.92})
        // Syrop spływa po burcie
        for (const [f0, m, l] of [
          [0.36, 1, 0.13],
          [0.43, 1, 0.08],
          [0.58, -1, 0.12],
          [0.7, 1, 0.1],
          [0.25, -1, 0.09]
        ] as const) {
          const [p, r] = [a.skin(f0, a.top(f0) - 0.005, 0.012), a.skin(f0, a.top(f0) - l, 0.014)]
          beam(q, [p[0], p[1], p[2] * m], [r[0], r[1], r[2] * m], 0.045, 0.014, '#8a4a1c', {caps: true, tip: 0.7})
          q.ico(r[0], r[1], r[2] * m, 0.026, '#8a4a1c')
          q.box(p[0], a.top(f0), (a.half(f0) - 0.025) * m, 0.05, 0.008, 0.06, '#8a4a1c')
        }
      })
      a.miejsce(a.x(0.14), 0.13, 0).miejsce(a.x(0.4), 0.12, 0.08).miejsce(a.x(0.44), 0.12, -0.16).miejsce(a.x(0.7), 0.12, 0.04)
    }
  },

  zkw: {
    k: {
      l: 2.5,
      w: 0.62,
      draft: 0.08,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.1],
        [1, 0.1]
      ]
    },
    rys(a) {
      const {s, color} = a
      const n = a.far ? 5 : 8
      for (const m of [1, -1])
        for (let i = 0; i < 5; i++) {
          s.barrel(-1.0 + i * 0.5, 0.0, 0.25 * m, 0.085, 0.4, i % 2 ? '#2f78b7' : '#3f8ac4', {sides: n, cap: '#1f5a8c'})
          a.bliski(q => {
            for (const k of [-0.1, 0.1]) q.barrel(-1.0 + i * 0.5 + k, 0.0, 0.25 * m, 0.09, 0.02, '#1f5a8c', {sides: n})
          })
        }
      s.box(0, 0.08, 0, 2.5, 0.03, 0.6, DREWNO, {bottom: true, top: DREWNO_J})
      // Czoło z wąsami, bo to ta seria
      const pudlo = {x0: -1.2, x1: 1.2, w0: 0.24, cut: [0.09, 0.08] as const, tyl: [0.09, 0.08] as const}
      const y1 = nadbudowka(a, {...pudlo, y: 0.11, h: 0.2, color: color === '#f0bf2a' ? '#1f5a9c' : color})
      const y2 = nadbudowka(a, {
        ...pudlo,
        y: y1,
        h: 0.18,
        color: '#f3e6b8',
        front: 0.03,
        back: 0.03,
        side: 0.01,
        okna: {v: [0.06, 0.86], step: 0.15, gap: 0.045, lit: 1}
      })
      const y3 = nadbudowka(a, {
        x0: -1.17,
        x1: 1.17,
        w0: 0.23,
        y: y2,
        h: 0.07,
        side: 0.05,
        cut: [0.09, 0.08],
        tyl: [0.09, 0.08],
        color: '#9aa3ab',
        roof: '#8d97a5'
      })
      for (const d of [1, -1]) {
        s.as({neon: 0.9}, q =>
          q
            .box(1.2 * d, 0.22, 0.12, 0.014, 0.04, 0.045, '#fff0c0')
            .box(1.2 * d, 0.22, -0.12, 0.014, 0.04, 0.045, '#fff0c0')
            .box(1.16 * d, y2 - 0.035, 0, 0.03, 0.035, 0.05, '#fff0c0')
        )
        a.bliski(q => {
          const zloty = '#f0bf2a'
          for (const m of [1, -1]) {
            beam(q, [1.206 * d, 0.27, 0.02 * m], [1.206 * d, 0.2, 0.14 * m], 0.01, 0.04, zloty, {caps: true})
            q.barrel(1.23 * d, 0.14, 0.13 * m, 0.03, 0.05, STAL_C, {sides: 6})
          }
        })
      }
      a.bliski(q => {
        for (const m of [1, -1])
          for (const x of [-0.55, 0.55]) {
            q.box(x, 0.12, 0.243 * m, 0.24, 0.35, 0.012, '#d8a82a')
            for (const k of [-0.055, 0.055]) q.box(x + k, 0.32, 0.25 * m, 0.07, 0.11, 0.006, '#3f6480')
          }
        // Kartka na szybie i podróżny, który jeszcze wierzy w rozkład
        q.box(1.19, 0.36, -0.02, 0.012, 0.07, 0.1, BIEL)
        for (let i = 0; i < 3; i++) q.box(1.198, 0.375 + i * 0.018, -0.02, 0.004, 0.006, 0.07 - i * 0.014, i ? CZERN : CZERWIEN)
        q.box(-0.02, 0.11, 0.275, 0.06, 0.15, 0.045, '#4d5566', {taper: 0.85})
          .box(-0.02, 0.26, 0.275, 0.055, 0.06, 0.05, '#e8b48a')
          .box(0.05, 0.11, 0.27, 0.05, 0.08, 0.05, '#a8553c')
      })
      for (const m of [1, -1]) {
        stick(s, [-0.5, y3, 0.09 * m], [-0.26, y3 + 0.14, 0.09 * m], 0.01, CZERWIEN)
        stick(s, [-0.26, y3 + 0.14, 0.09 * m], [-0.42, y3 + 0.28, 0.09 * m], 0.01, CZERWIEN)
      }
      stick(s, [-0.42, y3 + 0.28, -0.18], [-0.42, y3 + 0.28, 0.18], 0.013, CZERN)
      sruba(a, -1.27, -0.05, 0, 0.09, 4)
      pozycyjne(a, 0.9, y2 + 0.01, 0.235, 0.014)
      bandera(a, -1.22, 0.7, 0.2, 0.16, undefined, 0.56)
      a.miejsce(1.02, y3, 0, {sit: true})
      for (const x of [0.6, 0.35, 0.1]) a.miejsce(x, y3, 0.1, {sit: true, angle: 1.57}).miejsce(x, y3, -0.1, {sit: true, angle: -1.57})
      a.miejsce(-0.8, y3, 0, {sit: true})
    }
  },

  'kaczka-xxl': {
    k: {
      l: 1.6,
      w: 1.25,
      draft: 0.1,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.2],
        [1, 0.2]
      ]
    },
    rys(a) {
      const {s, color} = a
      const d = a.far ? 0 : 1
      const kula = (r: number, squash: number, f: (v: Vec) => Vec, x: number, y: number, z: number, c: string = color): void =>
        void s.add(
          warp(new Shape().look({season: 'czysty', gloss: 0.85}).ico(0, 0, 0, r, [c, shade(c, 1.03)], {detail: d, squash}), f),
          x,
          y,
          z
        )
      // Tułów z podniesionym kuprem i głowa, z którą nie ma dyskusji
      kula(0.6, 0.66, ([x, y, z]) => [x * 1.24, y + (x < -0.2 ? (-0.2 - x) ** 2 * 1.7 : 0), z * (x < 0 ? 1 + x * 0.5 : 1)], -0.06, 0.28, 0)
      kula(0.37, 1, v => v, 0.36, 0.94, 0)
      for (const m of [1, -1])
        kula(0.26, 0.62, ([x, y, z]) => [x * 1.35, y + (x < 0 ? x * x * 1.2 : 0), z * 0.5], -0.12, 0.44, 0.53 * m, shade(color, 0.96))
      const dziob = new Shape().look({season: 'czysty', gloss: 0.8}).ico(0, 0, 0, 0.17, [POMARANCZ, '#e86a1c'], {detail: 1, squash: 0.42})
      s.add(
        warp(dziob, ([x, y, z]) => [x * 1.1, y + (x > 0.06 ? (x - 0.06) * 0.35 : 0), z * 1.05]),
        0.72,
        0.89,
        0
      )
      for (const m of [1, -1]) {
        s.as({gloss: 1}, q => q.ico(0.63, 1.04, 0.2 * m, 0.068, CZERN, {detail: a.far ? 0 : 1}))
        a.bliski(q => q.ico(0.68, 1.07, 0.21 * m, 0.022, BIEL))
      }
      a.bliski(q => {
        // Czapka kapitana, właz, zaworek i łatka
        q.cylinder(0.33, 1.26, 0, 0.2, 0.09, BIEL, {sides: 10, r2: 0.25, top: shade(BIEL, 1.02)}).cylinder(
          0.33,
          1.24,
          0,
          0.215,
          0.05,
          '#1f3157',
          {sides: 10}
        )
        q.box(0.55, 1.245, 0, 0.14, 0.018, 0.24, CZERN, {taper: 0.8})
        q.cylinder(0.545, 1.29, 0, 0.001, 0.001, MOSIADZ, {sides: 4}).ico(0.55, 1.3, 0, 0.034, MOSIADZ)
        q.cylinder(-0.24, 0.63, 0, 0.17, 0.05, STAL, {sides: 10, top: '#33343c'})
        stick(q, [-0.04, 0.62, 0.2], [-0.04, 0.8, 0.2], 0.009, STAL)
        q.box(-0.48, 0.7, 0.18, 0.13, 0.012, 0.13, shade(color, 0.86))
        for (const k of [-0.045, 0.045]) q.box(-0.48 + k, 0.712, 0.18, 0.012, 0.004, 0.15, BIEL)
        q.cylinder(-0.68, 0.62, -0.1, 0.03, 0.05, BIEL, {sides: 6})
      })
      sruba(a, -0.72, -0.04, 0, 0.1, 4)
      bandera(a, -0.78, 1.02, 0, 0.18, undefined, 0.32)
      a.miejsce(-0.2, 0.66, 0.06, {sit: true}).miejsce(-0.34, 0.66, -0.06, {sit: true})
    }
  },

  arka: {
    k: {
      l: 3.6,
      w: 1.3,
      draft: 0.28,
      plan: [
        [0, 0.46],
        [0.12, 0.76],
        [0.35, 1],
        [0.65, 1],
        [0.88, 0.7],
        [1, 0.1]
      ],
      deck: [
        [0, 0.6],
        [0.2, 0.48],
        [0.8, 0.48],
        [1, 0.66]
      ],
      sheer: [
        [0, 0.76],
        [0.2, 0.6],
        [0.8, 0.6],
        [1, 0.84]
      ],
      rake: [0.32, 0.4],
      flare: [0.84, 0.56],
      keel: 0.5,
      under: '#5a3c28',
      rail: DREWNO_C,
      floor: '#c08b52',
      planks: 4,
      gloss: 0.1
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      for (const y of [0.14, 0.3]) a.pas(0.03, 0.97, [y + 0.1, y + 0.1], [y + 0.12, y + 0.12], shade(color, 0.68), {n: 6, gloss: 0})
      // Dom na pokładzie z oknami, z których wszyscy patrzą
      const [x0, x1, w] = [-1.05, 0.85, 0.42]
      const y1 = nadbudowka(a, {
        x0,
        x1,
        w0: w,
        y: 0.48,
        h: 0.44,
        color: '#b98a55',
        okna: {v: [0.4, 0.8], step: 0.18, gap: 0.2, color: '#3a2a22', lit: 0.4}
      })
      const top = y1 + 0.32
      for (const m of [1, -1]) {
        const n = a.far ? 1 : 4
        for (let i = 0; i < n; i++) {
          const at = (t: number, x: number): Vec => [x, y1 - 0.05 + (top - y1 + 0.05) * t, (w + 0.12) * (1 - t) * m]
          const q = [at(i / n, x0 - 0.1), at(i / n, x1 + 0.1), at((i + 1) / n, x1 + 0.1), at((i + 1) / n, x0 - 0.1)] as const
          const c = i % 2 ? '#8a5a3a' : '#7a4c30'
          if (m > 0) s.quad(q[0], q[1], q[2], q[3], c).quad(q[1], q[0], q[3], q[2], '#5a3a26')
          else s.quad(q[1], q[0], q[3], q[2], c).quad(q[0], q[1], q[2], q[3], '#5a3a26')
        }
      }
      for (const [x, d] of [
        [x0, -1],
        [x1, 1]
      ] as const)
        s.tri([x, y1, w * d], [x, y1, -w * d], [x, top - 0.04, 0], '#c99a62')
      a.bliski(q => {
        // Dwie żyrafy: im dach nigdy nie był na rękę
        for (const [i, z] of [0.13, -0.14].entries()) {
          const gx = 1.15 + i * 0.12
          q.tube(
            [
              [gx, 0.5, z],
              [gx + 0.02, 0.95, z],
              [gx + 0.08, 1.42 - i * 0.12, z]
            ],
            0.06,
            '#e8b050',
            {sides: 6, r2: 0.036}
          )
          for (let k = 0; k < 5; k++)
            q.box(gx + 0.012 + k * 0.012, 0.6 + k * 0.15 - i * 0.01, z + (k % 2 ? 0.04 : -0.04), 0.05, 0.05, 0.03, '#9a5a2a')
          q.box(gx + 0.14, 1.4 - i * 0.12, z, 0.17, 0.075, 0.07, '#e8b050', {taper: 0.85}).box(
            gx + 0.215,
            1.395 - i * 0.12,
            z,
            0.05,
            0.05,
            0.06,
            '#c98a45'
          )
          for (const m of [1, -1]) {
            stick(q, [gx + 0.07, 1.46 - i * 0.12, z + 0.02 * m], [gx + 0.07, 1.53 - i * 0.12, z + 0.025 * m], 0.008, '#9a5a2a')
            q.box(gx + 0.15, 1.44 - i * 0.12, z + 0.034 * m, 0.016, 0.02, 0.008, CZERN)
          }
        }
        // Słonie na rufie, żeby dziób miał lekko
        for (const m of [1, -1]) {
          const [ex, ez] = [-1.3, 0.2 * m]
          q.ico(ex, 0.68, ez, 0.17, ['#8d97a5', '#7f8996'], {detail: 1})
          q.ico(ex - 0.17, 0.8, ez, 0.11, ['#8d97a5', '#98a2af'], {detail: 1})
          q.tube(
            [
              [ex - 0.26, 0.78, ez],
              [ex - 0.36, 0.7, ez],
              [ex - 0.38, 0.56, ez],
              [ex - 0.44, 0.54, ez]
            ],
            0.036,
            '#8d97a5',
            {sides: 6, r2: 0.02}
          )
          for (const k of [1, -1])
            q.add(
              warp(new Shape().look({season: 'czysty'}).ico(0, 0, 0, 0.09, '#a3adb8'), ([x, y, z]) => [x * 0.3, y, z]),
              ex - 0.13,
              0.82,
              ez + 0.11 * k
            ).box(ex - 0.25, 0.83, ez + 0.05 * k, 0.012, 0.022, 0.016, CZERN)
        }
        // W oknach: zebra, świnia, lew i kura. Komary są wszędzie.
        for (const [i, [x, c, nos]] of (
          [
            [-0.86, BIEL, CZERN],
            [-0.48, '#ef9fa8', '#d87a88'],
            [-0.1, '#e0a040', '#8a4a20'],
            [0.28, BIEL, POMARANCZ],
            [0.66, '#8a5a3a', '#4a2a1a']
          ] as const
        ).entries())
          for (const m of [1, -1]) {
            q.box(x, 0.68, (w + 0.03) * m, 0.1, 0.1, 0.09, c, {taper: 0.85}).box(x, 0.69, (w + 0.085) * m, 0.06, 0.04, 0.035, nos)
            for (const k of [-0.03, 0.03])
              q.box(x + k, 0.74, (w + 0.074) * m, 0.014, 0.016, 0.008, CZERN).box(x + k * 1.1, 0.775, (w + 0.03) * m, 0.024, 0.04, 0.016, c)
            if (i === 2) q.box(x, 0.66, (w + 0.012) * m, 0.17, 0.16, 0.03, '#9a4a1c')
          }
        for (const [x, z] of [
          [0.9, 0.5],
          [0.98, 0.46]
        ] as const)
          q.box(x, 1.3, z, 0.03, 0.01, 0.01, CZERN).box(x, 1.31, z, 0.012, 0.004, 0.05, '#c8d0d8')
        // Gołąb z gałązką i rampa
        ball(q, -0.2, top + 0.02, 0, 0.045, BIEL, 6)
        ball(q, -0.155, top + 0.075, 0, 0.026, BIEL, 6)
        q.as({season: 'lisc'}, g => g.box(-0.11, top + 0.085, 0, 0.05, 0.012, 0.02, '#6fa53c'))
        beam(q, [0.25, 0.6, 0.66], [0.5, 0.06, 0.82], 0.26, 0.03, DREWNO, {caps: true})
        for (const m of [1, -1]) beczka(q, 0.98, 0.49, 0.36 * m, 0.065)
        ster(q, -1.56, 0.58, 0, 0.1)
      })
      s.box(a.x(0) + 0.1, -0.24, 0, 0.14, 0.66, 0.04, shade(color, 0.7))
      kotwica(a, 0.92, 0.14)
      a.miejsce(-1.68, 0.58, 0.02)
      for (const [x, z] of [
        [-1.05 - 0.05, 0.0],
        [0.98, 0.0],
        [1.42, 0.0],
        [1.5, 0.2],
        [1.5, -0.2],
        [0.98, 0.2],
        [0.98, -0.2],
        [-0.4, 0.52],
        [-0.4, -0.52]
      ] as const)
        a.miejsce(x, a.deck(0.5 + x / 3.6), z)
    }
  },

  perlowka: {
    k: {
      l: 4.8,
      w: 1.22,
      draft: 0.3,
      plan: [
        [0, 0.58],
        [0.1, 0.78],
        [0.35, 1],
        [0.66, 0.96],
        [0.84, 0.64],
        [1, 0.04]
      ],
      deck: [
        [0, 0.92],
        [0.18, 0.84],
        [0.18, 0.5],
        [0.72, 0.5],
        [0.72, 0.68],
        [1, 0.78]
      ],
      sheer: [
        [0, 1.05],
        [0.18, 0.95],
        [0.18, 0.63],
        [0.72, 0.63],
        [0.72, 0.79],
        [1, 0.92]
      ],
      rake: [0.14, 0.62],
      flare: [1, 0.55],
      keel: 0.42,
      under: '#1c1618',
      wale: '#4a3a30',
      rail: '#6f5a44',
      floor: '#6a5848',
      planks: 4,
      gloss: 0.3
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.02, 0.97, [0.46, 0.38], [0.49, 0.41], '#6f5a44', {n: 8, gloss: 0})
      furty(a, 0.22, 0.74, 0.3, 8, 0.095, '#4a3a30')
      pawez(a, 0.46, 2, 0.24, 0.33, '#8a7348')
      a.napis('PERŁÓWKA', 0.1, 0.32, 0.09, '#c9b88a')
      const czarny = '#2e2c34'
      const [m1, m2, m3] = [1.15, 0.0, -1.2]
      for (const [x, y, h] of [
        [m1, 0.68, 2.7],
        [m2, 0.5, 3.3],
        [m3, 0.84, 2.1]
      ] as const)
        maszt(s, x, y, h, 0.05, '#3f3028')
      for (const [x, y, k] of [
        [m1, 2.0, 0.88],
        [m2, 2.2, 1],
        [m3, 1.9, 0.72]
      ] as const) {
        rejowy(a, x + 0.07, y, 1.8 * k, 1.2 * k, {color: czarny, belly: 0.22, reja: '#3f3028', ...(x === m2 ? {znak: 'czaszka'} : {})})
        rejowy(a, x + 0.06, y + 0.78 * k + 0.06, 1.35 * k, 0.74 * k, {color: shade(czarny, 1.15), belly: 0.2, reja: '#3f3028'})
      }
      for (const [i, dx] of [0.1, 0.52].entries()) fok(a, a.x(1) + dx, 0.95 + i * 0.16, 1.7 + i * 0.3, 0.9, a.x(1) + dx - m1 - 0.08, czarny)
      wanty(a, m1, 2.3, 0.73, 0.16, 7)
      wanty(a, m2, 2.6, 0.5, 0.18, 7)
      beam(s, [a.x(0.95), 0.84, 0], [a.x(1) + 0.85, 1.22, 0], 0.07, 0.07, '#3f3028', {caps: true, tip: 0.5})
      a.bliski(q => {
        // Worki z kaszą. Jeden pękł i to jest właśnie ten skarb.
        for (const [i, [x, z]] of (
          [
            [0.52, 0.3],
            [0.66, 0.22],
            [0.58, 0.26],
            [-0.45, -0.3],
            [-0.6, -0.26]
          ] as const
        ).entries())
          q.ico(x, 0.56 + (i === 2 ? 0.11 : 0), z, 0.095, ['#c9b88a', '#d8c89c'], {squash: 0.75, jag: 0.12, seed: i, flat: 0.3})
        kopiec(q, 0.42, 0.5, 0.26, 0.2, 0.07, '#f3ead2', 0.12)
        for (let i = 0; i < 9; i++) q.ico(0.28 + (i % 4) * 0.08, 0.51, -0.04 + ((i * 5) % 4) * 0.05, 0.012, '#f7f1e0')
        q.box(-0.5, 0.5, 0.26, 0.24, 0.13, 0.15, DREWNO_C, {top: '#f3ead2'}).box(-0.5, 0.56, 0.337, 0.03, 0.045, 0.012, MOSIADZ)
        for (const m of [1, -1]) {
          q.as({neon: 0.7}, g =>
            g.lathe(
              a.x(0) - 0.04,
              1.1,
              0.26 * m,
              [
                [0.03, 0],
                [0.05, 0.05],
                [0.05, 0.1],
                [0.02, 0.15]
              ],
              '#ffb84a',
              6
            )
          )
          stick(q, [a.x(0.01), 1.02, 0.26 * m], [a.x(0) - 0.04, 1.1, 0.26 * m], 0.012, '#6f5a44')
        }
        // Pani z gołębiem na dziobie
        const gx = a.x(1) + 0.06
        beam(q, [gx - 0.1, 0.68, 0], [gx + 0.08, 0.92, 0], 0.09, 0.09, '#c9b88a', {caps: true, tip: 0.7})
        ball(q, gx + 0.11, 0.92, 0, 0.05, '#c9b88a', 6)
        beam(q, [gx + 0.06, 0.88, 0], [gx + 0.22, 0.98, 0], 0.03, 0.03, '#c9b88a', {caps: true})
        ball(q, gx + 0.22, 1.0, 0, 0.03, BIEL, 5)
        for (const [p, r] of [
          [
            [a.x(1) + 0.82, 1.2, 0],
            [m1, 3.2, 0]
          ],
          [
            [m1, 3.2, 0],
            [m2, 3.68, 0]
          ],
          [
            [m2, 3.68, 0],
            [m3, 2.84, 0]
          ],
          [
            [m3, 2.84, 0],
            [a.x(0.01), 1.08, 0]
          ]
        ] as [Vec, Vec][])
          lina(q, p, r, 0.007, '#2a2422')
        ster(q, a.x(0.12), 0.88, 0, 0.13)
        beczka(q, 0.2, 0.5, -0.36, 0.07, '#6f5a44')
        q.box(0.2, 0.66, -0.36, 0.1, 0.05, 0.012, BIEL)
      })
      s.box(a.x(0) + 0.02, -0.28, 0, 0.12, 0.7, 0.04, shade(color, 0.8))
      kotwica(a, 0.88, 0.18, '#4a3a30')
      pozycyjne(a, a.x(0.75), 0.8, 0.52, 0.022)
      bandera(a, m2, 3.95, 0, 0.36, [CZERN, CZERN])
      a.miejsce(a.x(0.08), 0.88, 0)
        .miejsce(a.x(0.05), 0.9, 0.24)
        .miejsce(a.x(0.15), 0.86, -0.24)
        .miejsce(0.75, 0.5, -0.16)
        .miejsce(0.3, 0.5, -0.12)
        .miejsce(-0.3, 0.5, 0.1)
        .miejsce(-0.75, 0.5, 0.05)
        .miejsce(1.75, 0.74, 0)
    }
  },

  bizmarek: {
    k: {
      l: 11,
      w: 1.7,
      draft: 0.46,
      plan: [
        [0, 0.34],
        [0.08, 0.64],
        [0.26, 0.96],
        [0.55, 1],
        [0.76, 0.76],
        [0.9, 0.38],
        [1, 0.02]
      ],
      deck: [
        [0, 0.56],
        [0.7, 0.58],
        [1, 0.82]
      ],
      sheer: [
        [0, 0.57],
        [0.7, 0.59],
        [1, 0.86]
      ],
      rake: [0.3, 0.6],
      flare: [0.97, 0.38],
      keel: 0.6,
      under: '#6e3a35',
      floor: '#c39a68',
      rail: '#aab2b8',
      planks: 4,
      gloss: 0.25,
      // Bałtyckie pasy: zebra, która zjadła rekina
      paint: (strip, f, color) =>
        strip >= 2 && strip < 4
          ? [0.2, 0.42, 0.66].some(c => f > c && f < c + 0.035)
            ? BIEL
            : [0.235, 0.455, 0.695].some(c => f > c && f < c + 0.035)
              ? CZERN
              : f < 0.1 || f > 0.9
                ? shade(color, 0.6)
                : undefined
          : undefined
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.1)
      const ciemny = shade(color, 0.78)
      a.kadlub()
      for (const [f0, c] of [
        [0.24, BIEL],
        [0.262, CZERN],
        [0.284, BIEL],
        [0.62, BIEL],
        [0.642, CZERN],
        [0.664, BIEL]
      ] as const)
        a.pas(f0, f0 + 0.022, 0.02, 0.56, c, {n: 1, gloss: 0.1, out: 0.007})
      const y0 = 0.57
      const y1 = nadbudowka(a, {
        x0: -1.7,
        x1: 1.75,
        w0: 0.5,
        w1: 0.42,
        y: y0,
        h: 0.24,
        cut: [0.34, 0.24],
        tyl: [0.34, 0.24],
        color: jasny,
        roof: ciemny,
        over: 0.03,
        okna: {v: [0.4, 0.66], step: 0.05, gap: 0.14, lit: 0.6}
      })
      const y2 = nadbudowka(a, {
        x0: 0.7,
        x1: 1.55,
        w0: 0.32,
        w1: 0.26,
        y: y1,
        h: 0.24,
        cut: [0.2, 0.14],
        tyl: [0.12, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.06,
        okna: {v: [0.4, 0.78], step: 0.08, gap: 0.03, lit: 1}
      })
      const y3 = nadbudowka(a, {
        x0: 0.8,
        x1: 1.24,
        w0: 0.19,
        y: y2,
        h: 0.56,
        back: 0.04,
        front: 0.06,
        side: 0.03,
        cut: [0.1, 0.08],
        tyl: [0.1, 0.08],
        color: jasny,
        roof: ciemny,
        over: 0.05,
        okna: [
          {v: [0.3, 0.42], step: 0.06, gap: 0.05},
          {v: [0.72, 0.86], step: 0.06, gap: 0.04, lit: 1}
        ]
      })
      s.cylinder(1.0, y3, 0, 0.12, 0.12, jasny, {sides: 8})
      s.box(1.0, y3 + 0.04, 0, 0.06, 0.05, 0.62, ciemny, {bottom: true})
      radar(a, 1.0, y3 + 0.12, 0, 0.3, '#c3cad0')
      komin(a, 0.22, y1, 0, 0.23, 0.72, [jasny, jasny], {long: 1.4, lean: 0.03, sides: 9, dym: 0.8})
      maszt(s, -0.42, y1, 1.35, 0.04, jasny)
      stick(s, [-0.42, y1 + 0.9, -0.34], [-0.42, y1 + 0.9, 0.34], 0.014, jasny)
      nadbudowka(a, {
        x0: -1.5,
        x1: -0.85,
        w0: 0.26,
        y: y1,
        h: 0.26,
        cut: [0.12, 0.1],
        tyl: [0.12, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.05,
        okna: {v: [0.4, 0.74], step: 0.07, gap: 0.04}
      })
      // Anton, Bruno, Cezary i Dorota
      for (const [px, py, back] of [
        [3.5, 0.72, false],
        [2.55, 0.92, false],
        [-2.55, 0.9, true],
        [-3.5, 0.68, true]
      ] as const) {
        s.cylinder(px, 0.55, 0, 0.36, py - 0.57, ciemny, {sides: a.far ? 7 : 11})
        wieza(a, px, py, 0, 0.78, 2, jasny, back)
      }
      for (const m of [1, -1])
        for (const [px, back] of [
          [1.6, false],
          [0.1, false],
          [-1.3, true]
        ] as const)
          wieza(a, px, y0 + 0.08, 0.64 * m, 0.34, 2, jasny, back)
      a.bliski(q => {
        const rosol = '#e8b23a'
        // Rosół: makaron na działach, marchew na pokładzie, chochla w katapulcie
        for (const [px, py, d] of [
          [2.95, 1.13, 1],
          [3.95, 0.93, 1],
          [-2.95, 1.1, -1]
        ] as const)
          for (const [i, z] of [-0.13, 0.13].entries())
            for (let k = 0; k < 3; k++) {
              const x = px + d * (0.1 + k * 0.11)
              q.tube(
                [
                  [x, py - 0.18 - ((k + i) % 2) * 0.05, z - 0.06],
                  [x + 0.02, py + 0.045, z - 0.03],
                  [x + 0.03, py + 0.045, z + 0.03],
                  [x + 0.01, py - 0.2 + (k % 2) * 0.05, z + 0.06]
                ],
                0.014,
                '#f3dc90',
                {sides: 4}
              )
            }
        for (const [i, [x, z]] of (
          [
            [4.35, 0.12],
            [4.5, -0.08],
            [-4.3, 0.2],
            [-4.5, -0.1],
            [-4.15, -0.2],
            [2.0, 0.46]
          ] as const
        ).entries())
          q.cylinder(x, a.deck(0.5 + x / 11), z, 0.06, 0.025, '#f07a2a', {sides: 8, top: i % 2 ? '#f59a4a' : '#f78a3a'})
        for (const [x, z] of [
          [4.2, -0.18],
          [-4.0, 0.05],
          [2.05, -0.5]
        ] as const)
          q.as({season: 'lisc'}, g => g.ico(x, a.deck(0.5 + x / 11) + 0.03, z, 0.05, ['#5fa03a', '#7fb84a'], {jag: 0.4, squash: 0.5}))
        q.lathe(
          -0.72,
          y1 + 0.0,
          0.18,
          [
            [0.06, 0],
            [0.14, 0.05],
            [0.16, 0.12],
            [0.145, 0.12],
            [0.12, 0.08],
            [0, 0.08]
          ],
          [STAL, STAL, STAL, STAL_C, rosol],
          9
        )
        stick(q, [-0.72, y1 + 0.1, 0.02], [-0.6, y1 + 0.46, -0.2], 0.018, STAL)
        // Kurczak na bocianim gnieździe nie wie, co się święci
        q.cylinder(-0.42, y1 + 0.62, 0, 0.07, 0.1, ciemny, {sides: 7, r2: 0.1})
        ball(q, -0.42, y1 + 0.7, 0, 0.055, BIEL, 6)
        ball(q, -0.37, y1 + 0.78, 0, 0.034, BIEL, 6)
        q.box(-0.33, y1 + 0.785, 0, 0.022, 0.012, 0.014, POMARANCZ).box(-0.37, y1 + 0.81, 0, 0.03, 0.025, 0.01, CZERWIEN)
        for (const m of [1, -1] as const) {
          zurawiki(q, -0.1, y0, 0.66 * m, 0.42, m, 0.24, null, jasny)
          szalupa(q, -0.75, y0, 0.66 * m, 0.4, jasny, '#8a8a72')
          kolo(q, 1.2, y1 - 0.1, 0.452 * m, 0.055, m)
          polery(q, 4.6, 0.72, 0.14 * m, 0.026)
          polery(q, -4.9, 0.57, 0.2 * m, 0.026)
        }
        lina(q, [1.0, y3 + 0.1, 0], [5.4, 0.9, 0], 0.006, STAL_C)
        lina(q, [-0.42, y1 + 1.3, 0], [-5.4, 0.62, 0], 0.006, STAL_C)
      })
      winda(s, 4.75, 0.74, 0, 0.07)
      relingBurt(a, 0.7, 0.985, 0.1, '#b9c1c7', {n: 5, step: 0.4})
      relingBurt(a, 0.01, 0.68, 0.1, '#b9c1c7', {n: 9, step: 0.5, rufa: true})
      kotwica(a, 0.95, 0.24)
      for (const z of [-0.3, 0, 0.3]) sruba(a, a.x(0.03), -0.24, z, 0.16, 3)
      pozycyjne(a, 1.3, y2 - 0.08, 0.28, 0.026)
      bandera(a, -5.4, 1.1, 0, 0.38, undefined, 0.52)
      a.miejsce(1.35, y2 + 0.025, 0.06)
        .miejsce(4.4, 0.7, 0.02)
        .miejsce(2.0, y0, 0.3)
        .miejsce(2.0, y0, -0.3)
        .miejsce(-2.0, y0, 0.26)
        .miejsce(-2.0, y0, -0.26)
        .miejsce(-4.6, 0.565, 0.06, {angle: Math.PI})
        .miejsce(-5.0, 0.565, 0, {angle: Math.PI})
    }
  },

  zakleszczony: {
    k: {
      l: 14,
      w: 2.02,
      draft: 0.52,
      plan: [
        [0, 0.8],
        [0.04, 0.95],
        [0.1, 1],
        [0.84, 1],
        [0.93, 0.62],
        [1, 0.03]
      ],
      deck: [
        [0, 0.78],
        [0.92, 0.78],
        [0.92, 0.94],
        [1, 1.06]
      ],
      sheer: [
        [0, 0.83],
        [0.92, 0.83],
        [0.92, 1.03],
        [1, 1.18]
      ],
      rake: [0.42, 0.42],
      flare: [1, 0.44],
      keel: 0.82,
      under: '#8a3a30',
      rail: BIEL,
      floor: '#7a5a4a',
      planks: 2,
      gloss: 0.4
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('ZAKLESZCZONY', 0.36, 0.34, 0.44, BIEL)
      a.pas(0.01, 0.98, 0.02, 0.05, BIEL, {n: 8})
      const wys = [
        [4, 5, 5, 5, 5, 5, 5, 5, 4],
        [5, 5, 6, 6, 6, 6, 5, 5, 5],
        [5, 6, 6, 6, 6, 6, 6, 6, 5],
        [6, 6, 6, 5, 5, 5, 6, 6, 6],
        [5, 5, 6, 6, 6, 5, 5, 4, 4],
        [0, 4, 5, 5, 5, 5, 5, 4, 0],
        [0, 0, 4, 4, 4, 4, 4, 0, 0]
      ] as const
      const paleta = ['#2f8a5c', '#c4392c', '#1f7a4f', '#2f78b7', '#e07a2a', '#d8d2c4', '#3f9a6a', '#8a3f5a'] as const
      const xs = [-6.0, -5.25, -4.5, -2.7, -1.95, -1.2, -0.45, 0.3, 1.05, 1.8, 3.35, 4.1, 4.85]
      for (const [i, x] of xs.entries())
        stos(s, x, 0.8, 0, 0.7, 0.205, 0.17, x > 4.8 ? wys[6]! : x > 4.0 ? wys[5]! : wys[(i * 2 + 1) % 5]!, i + 2, paleta, a.far)
      const top = blok(a, 2.26, 2.88, 0.82, 0.78, 8, 0.16, BIEL, 1.0)
      nadbudowka(a, {x0: -4.1, x1: -3.1, w0: 0.7, y: 0.78, h: 1.06, color: BIEL, okna: {v: [0.72, 0.86], step: 0.08, gap: 0.12, lit: 0.4}})
      komin(a, -3.6, 1.84, 0, 0.28, 0.5, ['#1f7a4f', BIEL], {long: 1.4, lean: 0, sides: 8, dym: 0.8})
      radar(a, 2.6, top + 0.14, 0, 0.38)
      s.box(2.6, top, 0, 0.07, 0.14, 0.07, BIEL)
      // Dziób wciąż w kawałku brzegu. Odkopuje go jedna koparka.
      const px = a.x(1) - 0.42
      s.as({gloss: 0}, q =>
        q.ico(px, -0.02, 0.05, 0.42, ['#e0b86a', '#d8ac5c', '#e8c47a'], {jag: 0.16, squash: 0.6, seed: 3, detail: a.far ? 0 : 1})
      )
      a.bliski(q => {
        q.as({season: 'trawa', sway: 0.3}, g => {
          for (let i = 0; i < 5; i++)
            stick(
              g,
              [px + 0.18 + (i % 2) * 0.06, 0.16, -0.12 + i * 0.05],
              [px + 0.2 + (i % 2) * 0.08, 0.32, -0.14 + i * 0.06],
              0.008,
              '#8aa84a'
            )
        })
        const k = new Shape().look({season: 'czysty', gloss: 0.4})
        for (const m of [1, -1]) k.box(0, 0, 0.05 * m, 0.17, 0.05, 0.035, CZERN)
        k.box(-0.01, 0.05, 0, 0.14, 0.06, 0.11, '#f0bf2a')
          .box(0.03, 0.11, 0.025, 0.07, 0.07, 0.055, '#f0bf2a')
          .box(0.035, 0.125, 0.025, 0.066, 0.04, 0.058, '#3f6480')
        beam(k, [0.06, 0.09, -0.03], [0.17, 0.2, -0.03], 0.024, 0.024, '#f0bf2a')
        beam(k, [0.17, 0.2, -0.03], [0.25, 0.09, -0.03], 0.02, 0.02, '#f0bf2a')
        k.box(0.25, 0.05, -0.03, 0.05, 0.05, 0.06, STAL_C)
        q.add(k, px + 0.02, 0.215, 0.12, 0.3, 1.1)
        q.box(px + 0.3, 0.12, 0.26, 0.05, 0.13, 0.07, '#f07a2a', {taper: 0.85})
          .box(px + 0.3, 0.25, 0.26, 0.052, 0.058, 0.052, '#e8b48a')
          .box(px + 0.3, 0.3, 0.26, 0.065, 0.026, 0.065, '#f0bf2a')
        for (const m of [1, -1] as const) {
          szalupa(q, 2.56, 1.3, 0.92 * m, 0.46, POMARANCZ, POMARANCZ)
          polery(q, 6.05, 1.0, 0.24 * m, 0.036)
          for (const x of [-5.63, -4.88, -2.33, -1.58, -0.83, -0.08, 0.67, 1.42, 3.72]) q.box(x, 0.78, 0.97 * m, 0.03, 0.4, 0.03, STAL_C)
        }
        // Znak, który ktoś wreszcie postawił
        stick(q, [6.2, 1.0, 0.0], [6.2, 1.42, 0.0], 0.014, STAL)
        q.barrel(6.215, 1.46, 0, 0.11, 0.014, CZERWIEN, {sides: 10, cap: BIEL}).box(6.228, 1.425, 0, 0.006, 0.07, 0.03, CZERN)
      })
      winda(s, 5.95, 0.98, 0, 0.08)
      relingBurt(a, 0.93, 0.99, 0.14, BIEL, {n: 3, step: 0.3, dziob: true})
      kotwica(a, 0.945, 0.3)
      sruba(a, a.x(0.02), -0.24, 0, 0.24, 5)
      pozycyjne(a, 2.76, 2.1, 0.99, 0.036)
      bandera(a, -6.95, 1.44, 0, 0.44, undefined, 0.64)
      a.miejsce(2.4, top + 0.025, 0.3)
        .miejsce(5.35, 0.78, 0.4)
        .miejsce(5.35, 0.78, -0.4)
        .miejsce(6.4, 1.0, 0.0)
        .miejsce(-6.75, 0.79, 0.3, {angle: Math.PI})
        .miejsce(-6.75, 0.79, -0.3, {angle: Math.PI})
    }
  }
}
