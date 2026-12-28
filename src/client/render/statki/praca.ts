import {Shape, shade, type Vec} from '../kit.ts'
import {ball, fish} from '../models/bits.ts'
import {yardShape} from '../models/cars.ts'
import {beam, stick, turned} from '../models/tools.ts'
import {ladowisko, smiglowiec} from './jacht.ts'
import {kopiec, stos} from './ladunek.ts'
import type {Lodz, ProjektStatku} from './lodz.ts'
import {
  bandera,
  beczka,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_J,
  kolo,
  komin,
  kotwica,
  lampka,
  lina,
  maszt,
  nadbudowka,
  odbijacze,
  polery,
  POMARANCZ,
  pozycyjne,
  radar,
  reling,
  relingBurt,
  skrzynia,
  sruba,
  STAL,
  STAL_C,
  szalupa,
  winda,
  zurawiki
} from './osprzet.ts'

// Statki do pracy: mają zapach, numer burtowy i kogoś, kto wstaje o czwartej

/** Blok mieszkalny z mostkiem na szczycie: tak wygląda rufa każdego dużego statku towarowego. Oddaje wysokość dachu. */
export function blok(a: Lodz, x0: number, x1: number, w: number, y: number, floors: number, h: number, color: string, wing = 0): number {
  const okna = Array.from({length: floors}, (_, i) => ({
    v: [(i + 0.36) / floors, (i + 0.72) / floors] as const,
    step: 0.07,
    gap: 0.1,
    lit: 0.6
  }))
  const top = nadbudowka(a, {x0, x1, w0: w, y, h: floors * h, color, roof: shade(color, 0.92), okna: a.far ? okna.slice(0, 2) : okna})
  if (!a.far)
    for (let i = 1; i < floors; i++) a.s.box((x0 + x1) / 2, y + i * h - 0.008, 0, x1 - x0 + 0.04, 0.012, w * 2 + 0.04, shade(color, 0.82))
  // Mostek ze skrzydłami do samej burty
  if (wing) a.s.box(x1 - 0.12, top, 0, 0.2, 0.1, wing * 2, color, {bottom: true})
  return nadbudowka(a, {
    x0: x0 + 0.08,
    x1: x1 + 0.03,
    w0: w * 0.92,
    y: top,
    h: h * 1.25,
    front: -0.03,
    cut: [0.08, 0.08],
    color,
    roof: shade(color, 0.92),
    over: 0.03,
    okna: {v: [0.4, 0.84], step: 0.1, gap: 0.02, lit: 1}
  })
}

/** Bom ładunkowy przy maszcie, z liną i hakiem */
function bom(a: Lodz, x: number, y: number, l: number, z: number, up: number, color: string): void {
  a.bliski(s => {
    beam(s, [x, y, 0], [x + l, y + up, z], 0.03, 0.03, color, {caps: true})
    lina(s, [x, y + Math.abs(l) * 0.9, 0], [x + l, y + up, z], 0.005, STAL_C)
    lina(s, [x + l, y + up, z], [x + l, y + up - 0.24, z], 0.005, STAL_C)
    s.box(x + l, y + up - 0.29, z, 0.03, 0.05, 0.02, CZERN)
  })
}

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
  },

  holownik: {
    k: {
      l: 2,
      w: 0.92,
      draft: 0.2,
      plan: [
        [0, 0.62],
        [0.12, 0.88],
        [0.4, 1],
        [0.7, 0.96],
        [0.9, 0.62],
        [1, 0.22]
      ],
      deck: [
        [0, 0.17],
        [0.46, 0.17],
        [0.46, 0.3],
        [1, 0.38]
      ],
      sheer: [
        [0, 0.27],
        [0.46, 0.29],
        [0.46, 0.4],
        [1, 0.5]
      ],
      rake: [0.1, 0.12],
      flare: [0.94, 0.6],
      keel: 0.45,
      rail: CZERN,
      floor: '#8a5f45',
      planks: 3,
      thick: 0.05,
      gloss: 0.45
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.02, 0.98, [0.21, 0.34], [0.235, 0.375], BIEL, {n: 6})
      a.napis('ZENEK', 0.24, 0.12, 0.085, BIEL)
      const y1 = nadbudowka(a, {
        x0: -0.3,
        x1: 0.62,
        w0: 0.27,
        w1: 0.23,
        y: 0.2,
        h: 0.36,
        cut: [0.14, 0.12],
        tyl: [0.08, 0.08],
        color: BIEL,
        roof: '#8a5f45',
        over: 0.03,
        okna: {v: [0.52, 0.78], step: 0.07, gap: 0.09, lit: 0.8}
      })
      const y2 = nadbudowka(a, {
        x0: 0.0,
        x1: 0.46,
        w0: 0.2,
        y: y1,
        h: 0.3,
        front: -0.05,
        back: -0.02,
        side: -0.02,
        cut: [0.1, 0.1],
        tyl: [0.08, 0.08],
        color: BIEL,
        roof: color,
        over: 0.04,
        okna: {v: [0.34, 0.82], step: 0.09, gap: 0.02, lit: 1}
      })
      for (const m of [1, -1]) komin(a, -0.2, y1, 0.13 * m, 0.06, 0.34, [color, BIEL], {lean: 0.05, sides: 7, dym: m > 0 ? 0.6 : 0})
      maszt(s, 0.16, y2, 0.46, 0.018, '#e6e2d6')
      radar(a, 0.34, y2, 0, 0.16)
      for (const h of [0.2, 0.32]) lampka(s, 0.19, y2 + h, 0, 0.018)
      // Wąsy z lin na dziobie: po tym się poznaje Zenka
      const was = '#7a5236'
      for (const m of [1, -1]) {
        const p = (f: number, y: number, out: number): Vec => {
          const v = a.skin(f, y, out)
          return [v[0], v[1], v[2] * m]
        }
        s.tube([[a.x(1) + 0.03, 0.42, 0], p(0.97, 0.4, 0.05), p(0.9, 0.34, 0.06), p(0.82, 0.33, 0.05), p(0.76, 0.39, 0.03)], 0.07, was, {
          sides: a.far ? 4 : 6,
          r2: 0.03
        })
      }
      a.bliski(q => {
        for (const m of [1, -1]) {
          const v = a.skin(0.93, 0.4, 0)
          q.box(v[0] + 0.02, 0.5, 0.12 * m, 0.03, 0.09, 0.09, BIEL).box(v[0] + 0.036, 0.52, 0.11 * m, 0.012, 0.05, 0.045, CZERN)
          kolo(q, 0.3, 0.42, 0.262 * m, 0.055, m as 1 | -1)
        }
        // Hak holowniczy i gruba lina zwinięta na później
        q.box(-0.46, 0.17, 0, 0.12, 0.12, 0.12, STAL_C, {taper: 0.8})
        q.box(-0.55, 0.25, 0, 0.1, 0.04, 0.05, CZERWIEN)
        for (let i = 0; i < 3; i++)
          q.lathe(
            -0.74,
            0.17 + i * 0.03,
            0.12,
            [
              [0.06, 0],
              [0.095, 0.015],
              [0.06, 0.03]
            ],
            '#d8c8a0',
            8
          )
        for (const m of [1, -1]) polery(q, -0.8, 0.17, 0.22 * m, 0.02)
        skrzynia(q, -0.45, 0.17, 0.27, 0.11)
        beczka(q, -0.48, 0.17, -0.27, 0.05, '#2f78b7')
        q.box(-0.302, 0.2, 0.04, 0.012, 0.28, 0.13, DREWNO)
        for (const z of [-0.12, 0, 0.12]) lampka(q, 0.52, y2 + 0.025, z, 0.02)
      })
      odbijacze(a, [0.12, 0.26, 0.4, 0.54, 0.68], 'opona', 0.075)
      a.bliski(q => winda(q, a.x(0.86), 0.36, 0, 0.045))
      for (const m of [1, -1]) sruba(a, a.x(0.05), -0.13, 0.2 * m, 0.09, 4)
      pozycyjne(a, 0.2, y1 + 0.2, 0.235, 0.02)
      bandera(a, 0.16, y2 + 0.45, 0, 0.18)
      a.miejsce(0.26, y2 + 0.025, 0.08)
        .miejsce(-0.62, 0.17, -0.12, {angle: Math.PI})
        .miejsce(-0.82, 0.17, 0, {angle: Math.PI})
        .miejsce(0.75, 0.33, 0.12)
    }
  },

  barka: {
    k: {
      l: 5,
      w: 0.96,
      draft: 0.14,
      plan: [
        [0, 0.74],
        [0.05, 0.96],
        [0.12, 1],
        [0.9, 1],
        [0.97, 0.78],
        [1, 0.42]
      ],
      deck: [
        [0, 0.2],
        [0.24, 0.2],
        [0.24, 0.06],
        [0.9, 0.06],
        [0.9, 0.24],
        [1, 0.3]
      ],
      sheer: [
        [0, 0.26],
        [0.24, 0.24],
        [0.9, 0.24],
        [0.9, 0.27],
        [1, 0.36]
      ],
      rake: [0.08, 0.2],
      flare: [0.97, 0.9],
      keel: 0.85,
      under: '#6a3a30',
      rail: STAL,
      floor: '#5f4c40',
      planks: 2,
      thick: 0.09,
      gloss: 0.25
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.pas(0.02, 0.98, [0.175, 0.2], [0.195, 0.22], '#f0bf2a', {n: 8})
      a.napis('BARKA', 0.94, 0.12, 0.09, BIEL)
      // Trzy ładownie: węgiel, piasek i jabłka
      const lad = [
        [-0.72, 0.98, '#2b2b32'],
        [0.4, 1.0, '#e0b45f'],
        [1.5, 0.96, '#c4392c']
      ] as const
      for (const [x, l, c] of lad) kopiec(s, x, 0.07, l, 0.74, 0.3, c)
      for (const x of [-0.17, 0.95]) s.box(x, 0.06, 0, 0.05, 0.2, 0.78, STAL)
      const top = nadbudowka(a, {
        x0: -2.25,
        x1: -1.5,
        w0: 0.34,
        y: 0.2,
        h: 0.26,
        color: BIEL,
        roof: '#3f7f6a',
        over: 0.04,
        okna: {v: [0.4, 0.78], step: 0.09, gap: 0.09, lit: 0.9}
      })
      const y2 = nadbudowka(a, {
        x0: -1.82,
        x1: -1.5,
        w0: 0.22,
        y: top,
        h: 0.24,
        front: -0.03,
        color: BIEL,
        roof: CZERWIEN,
        over: 0.04,
        okna: {v: [0.3, 0.84], step: 0.1, gap: 0.02, lit: 1}
      })
      a.bliski(q => {
        for (let i = 0; i < 9; i++)
          q.ico(1.16 + (i % 5) * 0.17, 0.29 + ((i * 3) % 4) * 0.03, ((i * 7) % 5) * 0.09 - 0.18, 0.045, i % 3 ? '#d2382c' : '#8fbf4d')
        // Gitara, głośniki i kula dyskotekowa na wieczór wspomnień
        q.box(-2.05, top, 0.2, 0.09, 0.16, 0.09, CZERN).box(-2.05, top, -0.2, 0.09, 0.16, 0.09, CZERN)
        for (const m of [1, -1]) q.barrel(-2.0, top + 0.08, 0.2 * m, 0.03, 0.02, STAL, {sides: 7})
        stick(q, [-2.12, top, 0], [-2.12, top + 0.36, 0], 0.012, STAL)
        q.as({gloss: 1, neon: 0.4}, g => g.ico(-2.12, top + 0.4, 0, 0.055, ['#e8f0f8', '#b8c8e0', '#ffd0e0'], {detail: 1}))
        const git = new Shape().look({season: 'czysty', gloss: 0.6})
        git
          .cylinder(0, 0, 0, 0.05, 0.02, '#c98a3f', {sides: 8})
          .cylinder(0.06, 0, 0, 0.038, 0.02, '#c98a3f', {sides: 8})
          .box(0.16, 0.006, 0, 0.16, 0.014, 0.018, DREWNO)
          .cylinder(0.02, 0.02, 0, 0.018, 0.003, CZERN, {sides: 6})
        q.add(turned(git, 0, 0, 1.2), -1.46, 0.23, 0.14)
        // Sznur z praniem i pelargonie
        lina(q, [-1.6, y2 - 0.02, 0.2], [-0.3, 0.52, 0.3], 0.005)
        stick(q, [-0.3, 0.24, 0.3], [-0.3, 0.54, 0.3], 0.01, DREWNO)
        for (const [i, c] of [BIEL, '#2f78b7', '#f0bf2a', BIEL].entries()) {
          const u = 0.2 + i * 0.18
          const [x, y, z] = [-1.6 + 1.3 * u, y2 - 0.03 + (0.52 - y2) * u, 0.2 + 0.1 * u]
          q.box(x, y - 0.11, z, 0.09, 0.11, 0.006, c, {bottom: true})
        }
        for (const x of [-2.05, -1.72])
          q.box(x, 0.33, 0.36, 0.12, 0.03, 0.04, DREWNO, {bottom: true}).as({season: 'lisc', sway: 0.15}, g =>
            g.ico(x, 0.375, 0.36, 0.035, ['#d8485a', '#6fa53c'], {jag: 0.25})
          )
        for (const m of [1, -1]) polery(q, 2.12, 0.27, 0.26 * m, 0.02)
        kolo(q, -1.66, top + 0.1, 0.225, 0.055)
        skrzynia(q, 2.06, 0.25, 0, 0.1)
      })
      odbijacze(a, [0.15, 0.35, 0.55, 0.75], 'opona', 0.06)
      winda(s, 2.26, 0.27, 0, 0.045)
      sruba(a, a.x(0.03), -0.08, 0, 0.09, 4)
      pozycyjne(a, -1.56, top + 0.16, 0.235, 0.02)
      bandera(a, -2.46, 0.62, 0, 0.22, undefined, 0.38)
      a.miejsce(-1.38, 0.2, -0.12).miejsce(-2.36, 0.2, 0.1, {angle: Math.PI}).miejsce(2.18, 0.27, 0.1).miejsce(-1.95, top, 0)
    }
  },

  ratownik: {
    k: {
      l: 2.5,
      w: 0.82,
      draft: 0.15,
      plan: [
        [0, 0.76],
        [0.12, 0.9],
        [0.45, 1],
        [0.72, 0.86],
        [0.9, 0.48],
        [1, 0.04]
      ],
      deck: [
        [0, 0.14],
        [0.1, 0.14],
        [0.1, 0.22],
        [0.6, 0.24],
        [1, 0.34]
      ],
      sheer: [
        [0, 0.15],
        [0.1, 0.15],
        [0.1, 0.28],
        [0.6, 0.3],
        [1, 0.42]
      ],
      rake: [0, 0.34],
      flare: [0.88, 0.4],
      keel: 0.2,
      under: '#1f3157',
      wale: '#1f3157',
      rail: CZERN,
      floor: '#7d8790',
      planks: 2,
      thick: 0.045,
      gloss: 0.7
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('SAR', 0.62, 0.15, 0.13, BIEL)
      a.pas(0.14, 0.34, 0.05, [0.2, 0.205], BIEL, {n: 4, gap: 0.5})
      // Kabina jak łódź podwodna z oknami: przewróci się i wstanie
      const y1 = nadbudowka(a, {
        x0: -0.62,
        x1: 0.72,
        w0: 0.3,
        w1: 0.24,
        y: 0.22,
        h: 0.26,
        front: 0.1,
        back: 0.05,
        side: 0.03,
        cut: [0.18, 0.12],
        tyl: [0.1, 0.08],
        color: a.color,
        okna: {v: [0.42, 0.74], step: 0.09, gap: 0.09, lit: 0.8}
      })
      const y2 = nadbudowka(a, {
        x0: -0.4,
        x1: 0.44,
        w0: 0.24,
        w1: 0.2,
        y: y1,
        h: 0.24,
        front: 0.1,
        back: 0.06,
        side: 0.04,
        cut: [0.14, 0.1],
        tyl: [0.1, 0.08],
        color: BIEL,
        roof: a.color,
        okna: {v: [0.3, 0.82], step: 0.13, gap: 0.025, lit: 1}
      })
      for (const m of [1, -1]) stick(s, [-0.36, y2, 0.16 * m], [-0.28, y2 + 0.3, 0.04 * m], 0.016, STAL)
      s.box(-0.28, y2 + 0.29, 0, 0.09, 0.025, 0.24, STAL, {bottom: true})
      radar(a, -0.28, y2 + 0.315, 0, 0.18)
      s.as({neon: 1}, q => q.ico(-0.28, y2 + 0.35, 0.1, 0.03, '#3a8cff').ico(-0.28, y2 + 0.35, -0.1, 0.03, '#3a8cff'))
      a.bliski(q => {
        for (const m of [1, -1]) {
          reling(
            q,
            [
              [-0.6, 0.23, 0.38 * m],
              [0.4, 0.24, 0.38 * m]
            ],
            0.14,
            BIEL,
            {step: 0.25, r: 0.006}
          )
          kolo(q, -0.1, 0.4, 0.295 * m, 0.06, m as 1 | -1)
          lampka(q, 0.3, y2 + 0.02, 0.12 * m, 0.024)
        }
        // Mały ponton w rampie, nosze i termos z herbatą
        for (const m of [1, -1]) q.barrel(-0.98, 0.25, 0.09 * m, 0.042, 0.5, CZERN, {sides: 6})
        q.barrel(-0.73, 0.26, 0, 0.04, 0.16, CZERN, {along: 'z', sides: 6})
        q.box(-1.02, 0.23, 0, 0.36, 0.02, 0.12, '#5a5e68').box(-1.14, 0.25, 0, 0.07, 0.09, 0.07, STAL_C)
        q.box(-0.86, 0.225, 0.26, 0.34, 0.03, 0.09, '#f0bf2a')
        q.cylinder(-0.7, 0.225, -0.25, 0.022, 0.08, '#2f8a5c', {sides: 6, top: BIEL})
        lina(q, [-0.28, y2 + 0.32, 0], [a.x(0.98), 0.44, 0], 0.004, STAL_C)
      })
      relingBurt(a, 0.62, 0.98, 0.13, BIEL, {n: 4, step: 0.2, dziob: true, r: 0.006})
      kotwica(a, 0.93, 0.09)
      for (const m of [1, -1]) sruba(a, a.x(0.04), -0.1, 0.17 * m, 0.08, 4)
      pozycyjne(a, 0.24, y1 + 0.14, 0.2, 0.02)
      bandera(a, -0.28, y2 + 0.62, 0, 0.18, undefined, 0.3)
      a.miejsce(0.1, y2, 0)
        .miejsce(-0.82, 0.225, -0.12, {angle: Math.PI})
        .miejsce(-0.64 - 0.04, 0.225, 0.14, {angle: Math.PI})
        .miejsce(0.86, 0.26, 0.1)
        .miejsce(0.86, 0.26, -0.1)
        .miejsce(-1.18, 0.14, 0.2, {angle: Math.PI})
    }
  },

  gucio: {
    k: {
      l: 3.4,
      w: 1.7,
      draft: 0.2,
      plan: [
        [0, 0.94],
        [0.06, 1],
        [0.94, 1],
        [1, 0.94]
      ],
      deck: [
        [0, 0.28],
        [1, 0.28]
      ],
      rake: [0.16, 0.16],
      flare: [1, 1],
      keel: 0.95,
      hull: '#33506b',
      rail: STAL,
      floor: '#8a7a68',
      planks: 3,
      gloss: 0.3
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.napis('GUCIO', 0.5, 0.14, 0.15, BIEL)
      // Obrotnica, maszynownia i ramię z kratownicy
      s.cylinder(-0.3, 0.28, 0, 0.62, 0.12, STAL_C, {sides: a.far ? 8 : 14, r2: 0.56})
      const y0 = 0.4
      const top = nadbudowka(a, {
        x0: -1.25,
        x1: 0.1,
        w0: 0.42,
        y: y0,
        h: 0.46,
        tyl: [0.12, 0.12],
        color,
        roof: shade(color, 1.1),
        okna: {v: [0.5, 0.74], step: 0.12, gap: 0.16, lit: 0.4, sciany: [1, 5]}
      })
      nadbudowka(a, {
        x0: 0.1,
        x1: 0.42,
        w0: 0.16,
        y: y0,
        h: 0.36,
        front: -0.04,
        cut: [0.06, 0.05],
        color: BIEL,
        roof: color,
        over: 0.03,
        okna: {v: [0.3, 0.85], step: 0.12, gap: 0.02, lit: 1}
      })
      const [foot, tip] = [
        [0.12, 0.62],
        [2.0, 2.62]
      ] as const
      const at = (t: number, up: number, z: number): Vec => {
        const k = 1 - t * 0.55
        const [dx, dy] = [(tip[0] - foot[0]) * t, (tip[1] - foot[1]) * t]
        return [foot[0] + dx - 0.12 * up * k, foot[1] + dy + 0.12 * up * k, z * 0.24 * k]
      }
      for (const z of [1, -1]) for (const u of [1, -1]) beam(s, at(0, u, z), at(1, u, z), 0.034, 0.034, color, {caps: true})
      const n = a.far ? 3 : 8
      for (let i = 0; i < n; i++) {
        const [t0, t1] = [i / n, (i + 1) / n]
        for (const z of [1, -1]) stick(s, at(t0, -1, z), at(t1, 1, z), 0.012, color)
        for (const u of [1, -1]) stick(s, at(t0, u, 1), at(t1, u, -1), 0.012, color)
      }
      // Koza z tyłu trzyma liny, a liny trzymają nadzieję
      for (const m of [1, -1]) {
        beam(s, [-0.3, top, 0.3 * m], [-0.62, 1.95, 0.06 * m], 0.05, 0.05, color)
        beam(s, [-1.1, top, 0.3 * m], [-0.62, 1.95, 0.06 * m], 0.04, 0.04, color)
        lina(s, [-0.62, 1.95, 0.06 * m], at(1, 1, m), 0.008, CZERN)
        lina(s, [-0.62, 1.95, 0.06 * m], at(0.55, 1, m), 0.008, CZERN)
      }
      const hak = 1.32
      for (const m of [1, -1]) lina(s, [2.02, 2.62, 0.05 * m], [2.02, hak, 0.02 * m], 0.007, CZERN)
      s.box(2.02, hak - 0.12, 0, 0.09, 0.14, 0.08, '#f0bf2a')
      a.bliski(q => {
        // Na haku wisi auto kogoś, kto stanął na miejscu dla dźwigu
        for (const [x, z] of [
          [-0.16, 0.1],
          [0.16, 0.1],
          [-0.16, -0.1],
          [0.16, -0.1]
        ] as const)
          lina(q, [2.02, hak - 0.1, 0], [2.02 + x, hak - 0.42, z], 0.005, CZERN)
        q.add(yardShape(4), 2.02, hak - 0.66, 0, 0.5)
        for (const m of [1, -1]) {
          reling(
            q,
            [
              [1.55, 0.28, 0.8 * m],
              [0.6, 0.28, 0.8 * m]
            ],
            0.14,
            '#e6e2d6',
            {step: 0.24}
          )
          reling(
            q,
            [
              [-1.62, 0.28, 0.2 * m],
              [-1.62, 0.28, 0.78 * m],
              [-0.7, 0.28, 0.8 * m]
            ],
            0.14,
            '#e6e2d6',
            {step: 0.24}
          )
          for (const x of [1.45, -1.48]) polery(q, x, 0.28, 0.62 * m, 0.026)
          for (let i = 0; i < 4; i++) q.box(-1.252, 0.46 + i * 0.09, 0.0, 0.01, 0.045, 0.5 - (i % 2) * 0.02, i % 2 ? CZERN : '#f0bf2a')
        }
        skrzynia(q, 0.8, 0.28, 0.55, 0.18)
        skrzynia(q, 1.02, 0.28, 0.62, 0.13, undefined, 0.5)
        beczka(q, 0.82, 0.28, -0.6, 0.07, '#2f78b7')
        beczka(q, 0.98, 0.28, -0.56, 0.07, CZERWIEN)
        q.box(1.2, 0.28, 0, 0.5, 0.05, 0.12, DREWNO_J)
        // Dzwoni telefon. Nikt nie podnosi.
        q.box(0.26, 0.76 + 0.03, 0.06, 0.09, 0.04, 0.07, CZERWIEN, {taper: 0.8}).box(0.26, 0.84, 0.06, 0.03, 0.022, 0.12, CZERWIEN, {
          bottom: true
        })
      })
      s.as({neon: 1}, q => q.ico(2.0, 2.7, 0, 0.035, CZERWIEN))
      odbijacze(a, [0.12, 0.31, 0.5, 0.69, 0.88], 'opona', 0.09)
      a.dym(-1.0, top + 0.16, -0.25, 0.4)
      s.cylinder(-1.0, top, -0.25, 0.04, 0.16, CZERN, {sides: 6})
      pozycyjne(a, 0.3, 0.72, 0.18, 0.024)
      bandera(a, -0.62, 2.18, 0, 0.26, undefined, 0.24)
      a.miejsce(0.62, 0.28, 0.12).miejsce(1.3, 0.28, -0.45).miejsce(1.38, 0.28, 0.35).miejsce(-1.42, 0.28, 0.5, {angle: Math.PI})
    }
  },

  soltysek: {
    k: {
      l: 5.8,
      w: 1.0,
      draft: 0.24,
      plan: [
        [0, 0.42],
        [0.06, 0.74],
        [0.16, 0.96],
        [0.4, 1],
        [0.76, 1],
        [0.9, 0.66],
        [1, 0.03]
      ],
      deck: [
        [0, 0.5],
        [0.24, 0.48],
        [0.24, 0.32],
        [0.46, 0.31],
        [0.46, 0.46],
        [0.6, 0.46],
        [0.6, 0.31],
        [0.86, 0.33],
        [0.86, 0.5],
        [1, 0.58]
      ],
      sheer: [
        [0, 0.56],
        [0.24, 0.52],
        [0.24, 0.38],
        [0.46, 0.37],
        [0.46, 0.5],
        [0.6, 0.5],
        [0.6, 0.37],
        [0.86, 0.39],
        [0.86, 0.55],
        [1, 0.65]
      ],
      rake: [0.28, 0.1],
      flare: [0.97, 0.7],
      keel: 0.65,
      rail: BIEL,
      floor: '#8a5f45',
      planks: 3,
      gloss: 0.3
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('SOŁTYSEK', 0.13, 0.32, 0.1, BIEL)
      a.bulaje(0.05, 0.21, 0.42, 6, 0.018)
      a.bulaje(0.48, 0.58, 0.38, 4, 0.018)
      // Mostek na środku, maszynownia z tyłu, węgiel wszędzie
      const y1 = nadbudowka(a, {
        x0: -0.2,
        x1: 0.5,
        w0: 0.42,
        y: 0.46,
        h: 0.22,
        color: BIEL,
        roof: DREWNO_J,
        over: 0.03,
        okna: {v: [0.36, 0.76], step: 0.08, gap: 0.08, lit: 0.8}
      })
      const y2 = nadbudowka(a, {
        x0: 0.0,
        x1: 0.46,
        w0: 0.28,
        y: y1,
        h: 0.24,
        cut: [0.08, 0.08],
        color: '#a8703d',
        roof: BIEL,
        over: 0.05,
        okna: {v: [0.36, 0.84], step: 0.09, gap: 0.025, lit: 1}
      })
      s.box(0.36, y1, 0, 0.16, 0.05, 0.96, BIEL, {bottom: true})
      const r = nadbudowka(a, {
        x0: -2.45,
        x1: -1.55,
        w0: 0.34,
        y: 0.49,
        h: 0.22,
        tyl: [0.12, 0.12],
        color: BIEL,
        roof: DREWNO_J,
        over: 0.03,
        okna: {v: [0.36, 0.76], step: 0.08, gap: 0.08, lit: 0.8}
      })
      komin(a, -1.78, r, 0, 0.13, 0.78, [CZERN, CZERWIEN], {lean: 0.05, sides: 10, dym: 1, band: [0.42, 0.72]})
      for (const [x, l] of [
        [-1.02, 0.9],
        [1.0, 0.62],
        [1.68, 0.56]
      ] as const) {
        s.box(x, 0.31, 0, l, 0.1, 0.66, '#6a4a3a')
        kopiec(s, x, 0.4, l * 0.94, 0.6, 0.14, '#26262c')
      }
      for (const [x, y, h] of [
        [1.34, 0.32, 1.5],
        [-0.42, 0.32, 1.5]
      ] as const) {
        maszt(s, x, y, h, 0.035, '#c98f54')
        for (const m of [1, -1]) bom(a, x, y + 0.12, (x > 0 ? 0.62 : -0.8) * (m > 0 ? 1 : x > 0 ? -0.9 : 0.7), 0.24 * m, 0.42, '#c98f54')
      }
      a.bliski(q => {
        // Tabliczka z urzędu i kogut, który budzi wachtę
        for (const m of [1, -1]) {
          q.box(0.15, 0.5, 0.428 * m, 0.24, 0.1, 0.012, CZERWIEN)
          for (const k of [-0.05, 0.05]) q.box(0.15 + k, 0.53, 0.434 * m, 0.03, 0.04, 0.012, BIEL)
          zurawiki(q, -2.0, r, 0.3 * m, 0.4, m as 1 | -1, 0.2, null, BIEL)
          polery(q, 2.5, 0.54, 0.14 * m, 0.02)
          lina(q, [1.34, 1.7, 0], [1.1, 0.38, 0.48 * m], 0.005, STAL_C)
        }
        ball(q, 0.24, y2 + 0.05, 0.14, 0.045, '#c4552f', 6)
        ball(q, 0.275, y2 + 0.11, 0.14, 0.026, '#e0a92e', 6)
        q.box(0.28, y2 + 0.13, 0.14, 0.03, 0.025, 0.008, CZERWIEN).box(0.305, y2 + 0.105, 0.14, 0.018, 0.01, 0.01, '#f0bf2a')
        beam(q, [0.2, y2 + 0.06, 0.14], [0.15, y2 + 0.13, 0.14], 0.02, 0.04, '#2f4a3a', {tip: 0.4})
        lina(q, [1.34, 1.78, 0], [2.85, 0.68, 0], 0.005, STAL_C)
        lina(q, [1.34, 1.78, 0], [-0.42, 1.78, 0], 0.005, STAL_C)
        lina(q, [-0.42, 1.78, 0], [-2.8, 0.62, 0], 0.005, STAL_C)
        for (const z of [-0.18, 0.18])
          q.tube(
            [
              [-1.5, r, z],
              [-1.5, r + 0.12, z],
              [-1.44, r + 0.16, z]
            ],
            0.035,
            '#e0a92e',
            {sides: 6, r2: 0.055}
          )
      })
      winda(s, 2.3, 0.53, 0, 0.055)
      relingBurt(a, 0.87, 0.985, 0.1, BIEL, {n: 3, step: 0.2, dziob: true})
      relingBurt(a, 0.01, 0.23, 0.1, BIEL, {n: 4, step: 0.24, rufa: true})
      kotwica(a, 0.95, 0.15)
      sruba(a, a.x(0.03), -0.12, 0, 0.12, 4)
      pozycyjne(a, 0.36, y1 + 0.07, 0.48, 0.022)
      bandera(a, -2.84, 0.98, 0, 0.28, undefined, 0.42)
      a.miejsce(0.1, y2 + 0.025, -0.1)
        .miejsce(0.7, 0.32, 0.4)
        .miejsce(2.62, 0.56, 0)
        .miejsce(-2.62, 0.5, 0.1, {angle: Math.PI})
        .miejsce(-1.42, 0.49, -0.1)
    }
  },

  lodolamacz: {
    k: {
      l: 5.2,
      w: 1.22,
      draft: 0.32,
      plan: [
        [0, 0.74],
        [0.08, 0.92],
        [0.3, 1],
        [0.7, 1],
        [0.86, 0.78],
        [0.95, 0.46],
        [1, 0.16]
      ],
      deck: [
        [0, 0.42],
        [0.42, 0.42],
        [0.42, 0.6],
        [0.84, 0.62],
        [1, 0.78]
      ],
      sheer: [
        [0, 0.47],
        [0.42, 0.48],
        [0.42, 0.66],
        [0.84, 0.69],
        [1, 0.88]
      ],
      rake: [0.18, 0.75],
      flare: [0.9, 0.55],
      keel: 0.35,
      under: CZERN,
      rail: BIEL,
      floor: '#3f7f6a',
      planks: 2,
      gloss: 0.4
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.02, 0.97, [0.33, 0.5], [0.37, 0.545], BIEL, {n: 7})
      a.napis('KRUSZYNKA', 0.62, 0.27, 0.14, BIEL)
      a.bulaje(0.1, 0.4, 0.2, 8, 0.022)
      const y1 = nadbudowka(a, {
        x0: -0.4,
        x1: 1.35,
        w0: 0.5,
        w1: 0.46,
        y: 0.6,
        h: 0.52,
        front: 0.1,
        cut: [0.2, 0.16],
        tyl: [0.1, 0.1],
        color: BIEL,
        roof: '#3f7f6a',
        over: 0.03,
        okna: [
          {v: [0.16, 0.36], step: 0.08, gap: 0.1, lit: 0.6},
          {v: [0.62, 0.84], step: 0.08, gap: 0.1, lit: 0.7}
        ]
      })
      const y2 = nadbudowka(a, {
        x0: 0.0,
        x1: 1.12,
        w0: 0.42,
        w1: 0.38,
        y: y1,
        h: 0.26,
        front: 0.02,
        cut: [0.18, 0.14],
        color: BIEL,
        roof: '#3f7f6a',
        over: 0.03,
        okna: {v: [0.32, 0.68], step: 0.08, gap: 0.09, lit: 0.7}
      })
      s.box(0.78, y2, 0, 0.3, 0.1, 1.2, BIEL, {bottom: true})
      const y3 = nadbudowka(a, {
        x0: 0.36,
        x1: 1.0,
        w0: 0.42,
        w1: 0.38,
        y: y2,
        h: 0.28,
        front: -0.05,
        cut: [0.14, 0.12],
        color: BIEL,
        roof: color,
        over: 0.05,
        okna: {v: [0.38, 0.84], step: 0.11, gap: 0.02, lit: 1}
      })
      komin(a, -0.1, y1, 0, 0.2, 0.62, [color, BIEL], {long: 1.2, lean: 0.06, sides: 10, dym: 0.8})
      maszt(s, 0.62, y3, 0.66, 0.03, BIEL)
      stick(s, [0.62, y3 + 0.42, -0.2], [0.62, y3 + 0.42, 0.2], 0.012, BIEL)
      radar(a, 0.62, y3 + 0.68, 0, 0.3)
      ladowisko(a, -1.75, 0.42, 0.55, '#4d6a5a')
      a.bliski(q => {
        smiglowiec(q, -1.75, 0.438, 0, 0.9, '#f0bf2a', 2.8)
        for (const m of [1, -1] as const) {
          zurawiki(q, -0.18, y1 + 0.02, 0.38 * m, 0.44, m, 0.24)
          kolo(q, 0.7, 0.8, 0.505 * m, 0.06, m)
          reling(
            q,
            [
              [-0.6, 0.48, 0.58 * m],
              [-2.2, 0.47, 0.56 * m],
              [-2.52, 0.47, 0.44 * m]
            ],
            0.12,
            BIEL,
            {step: 0.3}
          )
          for (const x of [0.9, 0.5]) lampka(q, x, y3 + 0.03, 0.24 * m, 0.028)
          polery(q, 2.0, 0.66, 0.22 * m, 0.026)
        }
        // Kawałki lodu na dziobie i pingwin, który pomylił bieguny
        q.as({gloss: 0.8}, g => {
          for (const [x, z, r] of [
            [2.2, 0.2, 0.1],
            [2.32, 0.05, 0.07],
            [2.05, -0.28, 0.08],
            [1.9, 0.38, 0.06]
          ] as const)
            g.ico(x, a.deck(0.5 + x / 5.2) + r * 0.5, z, r, ['#dff2fa', '#c4e4f2', '#f2fbff'], {jag: 0.25, seed: 5, squash: 0.8})
        })
        const [px, pz] = [1.72, -0.08]
        q.lathe(
          px,
          0.64,
          pz,
          [
            [0.045, 0],
            [0.06, 0.06],
            [0.045, 0.14],
            [0.036, 0.17],
            [0, 0.21]
          ],
          CZERN,
          7
        )
        q.box(px + 0.045, 0.65, pz, 0.03, 0.1, 0.06, BIEL, {taper: 0.8}).box(px + 0.05, 0.8, pz, 0.04, 0.014, 0.02, POMARANCZ)
        for (const m of [1, -1]) q.box(px + 0.04, 0.64, pz + 0.025 * m, 0.05, 0.012, 0.025, POMARANCZ)
        q.lathe(
          px - 0.003,
          0.8,
          pz,
          [
            [0.05, 0],
            [0.05, 0.02]
          ],
          CZERWIEN,
          7
        )
        lina(q, [0.62, y3 + 0.62, 0], [2.5, 0.9, 0], 0.005, STAL_C)
      })
      winda(s, 2.02, 0.7, 0, 0.06)
      relingBurt(a, 0.8, 0.985, 0.12, BIEL, {n: 4, step: 0.24, dziob: true})
      kotwica(a, 0.9, 0.18)
      for (const m of [1, -1]) sruba(a, a.x(0.03), -0.2, 0.28 * m, 0.14, 4)
      pozycyjne(a, 0.8, y2 + 0.14, 0.6, 0.026)
      bandera(a, -2.54, 0.95, 0, 0.3, undefined, 0.46)
      a.miejsce(0.2, y2 + 0.02, 0.16)
        .miejsce(1.55, 0.62, 0.24)
        .miejsce(1.62, 0.62, -0.3)
        .miejsce(-0.75, 0.42, 0.3)
        .miejsce(-2.4, 0.42, 0.25, {angle: Math.PI})
        .miejsce(-2.4, 0.42, -0.25, {angle: Math.PI})
    }
  },

  gazowiec: {
    k: {
      l: 9.4,
      w: 1.7,
      draft: 0.42,
      plan: [
        [0, 0.7],
        [0.07, 0.92],
        [0.18, 1],
        [0.8, 1],
        [0.92, 0.66],
        [1, 0.05]
      ],
      deck: [
        [0, 0.62],
        [0.9, 0.62],
        [0.9, 0.72],
        [1, 0.8]
      ],
      sheer: [
        [0, 0.66],
        [0.9, 0.66],
        [0.9, 0.78],
        [1, 0.88]
      ],
      rake: [0.35, 0.2],
      flare: [1, 0.7],
      keel: 0.75,
      under: '#7a2f2a',
      rail: BIEL,
      floor: '#a8553c',
      planks: 2,
      gloss: 0.4
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('BĄBELEK', 0.46, 0.28, 0.3, BIEL)
      // Cztery kule: jak kapsle od słoików, tylko pełne gazu
      const n = a.far ? 9 : 16
      const kule = [-1.95, -0.45, 1.05, 2.5]
      for (const x of kule) {
        s.cylinder(x, 0.6, 0, 0.72, 0.2, '#d8a07c', {sides: n, r2: 0.68})
        const r = 0.66
        const prof = Array.from({length: a.far ? 4 : 6}, (_, i): readonly [number, number] => {
          const g = (i / (a.far ? 3 : 5)) * (Math.PI / 2)
          return [Math.cos(g) * r, Math.sin(g) * r]
        })
        s.as({gloss: 0.7}, q => q.lathe(x, 0.79, 0, prof, ['#efe6d2', '#f4eedf', '#efe6d2', '#f7f3e8', '#f4eedf'], n))
        s.box(x, 1.44, 0, 0.18, 0.1, 0.18, BIEL)
      }
      // Pomost nad kulami z rurami w kolorach
      s.box(0.28, 1.52, 0, 5.0, 0.03, 0.2, STAL, {bottom: true})
      a.bliski(q => {
        for (const [z, c] of [
          [-0.06, '#2f78b7'],
          [0, '#f0bf2a'],
          [0.06, CZERWIEN]
        ] as const)
          q.barrel(0.28, 1.575, z, 0.018, 4.9, c, {sides: 5})
        for (const m of [1, -1])
          reling(
            q,
            [
              [-2.2, 1.55, 0.1 * m],
              [2.76, 1.55, 0.1 * m]
            ],
            0.1,
            BIEL,
            {step: 0.5}
          )
        for (const x of [-1.2, 0.3, 1.78]) for (const m of [1, -1]) stick(q, [x, 0.62, 0.4 * m], [x, 1.52, 0.08 * m], 0.018, STAL)
        for (const x of [-0.45, 1.05])
          for (const m of [1, -1]) {
            const at = (g: number, k: number): Vec => [x + Math.cos(g) * k, 0.79 + 0.36, 0]
            // Drabinka po kuli dla odważnych
            for (let i = 0; i < 6; i++) {
              const g = 0.15 + i * 0.22
              q.box(at(0, 0)[0], 0.79 + Math.sin(g) * 0.665, Math.cos(g) * 0.67 * m, 0.12, 0.014, 0.02, STAL)
            }
          }
        // Przekreślony grill, bo ktoś pytał
        for (const m of [1, -1]) {
          const p = a.skin(0.18, 0.36, 0.012)
          const [x, y, z] = [p[0], p[1], p[2] * m]
          const k = 0.15
          const at = (g: number, r: number, o = 0): Vec => [x + Math.cos(g) * r, y + Math.sin(g) * r, z + o * m]
          for (let i = 0; i < 12; i++) {
            const [g, h] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
            const [u, v] = m > 0 ? [g, h] : [h, g]
            q.tri([x, y, z], at(u, k), at(v, k), BIEL).quad(
              at(u, k * 0.78, 0.004),
              at(u, k, 0.004),
              at(v, k, 0.004),
              at(v, k * 0.78, 0.004),
              CZERWIEN
            )
          }
          q.box(x, y - 0.02, z + 0.004 * m, 0.13, 0.035, 0.008, CZERN)
          for (const d of [-0.04, 0.04]) q.box(x + d, y - 0.085, z + 0.004 * m, 0.012, 0.07, 0.008, CZERN)
          beam(q, [x - 0.09, y - 0.09, z + 0.012 * m], [x + 0.09, y + 0.09, z + 0.012 * m], 0.026, 0.008, CZERWIEN, {caps: true})
        }
      })
      const top = blok(a, -4.1, -3.05, 0.66, 0.62, 5, 0.17, BIEL, 0.86)
      komin(a, -4.18, 0.62, 0, 0.18, 1.28, [a.color, BIEL], {long: 1.2, lean: 0, sides: 8, dym: 0.4, band: [0.7, 0.86]})
      radar(a, -3.3, top + 0.12, 0, 0.32)
      s.box(-3.3, top, 0, 0.06, 0.12, 0.06, BIEL)
      a.bliski(q => {
        for (const m of [1, -1] as const) {
          szalupa(q, -3.55, 1.0, 0.76 * m, 0.46, POMARANCZ, POMARANCZ)
          kolo(q, -3.6, 1.3, 0.668 * m, 0.06, m)
          polery(q, 4.1, 0.76, 0.24 * m, 0.03)
          polery(q, -4.45, 0.62, 0.42 * m, 0.03)
        }
      })
      maszt(s, 3.85, 0.72, 0.9, 0.035, BIEL)
      lampka(s, 3.88, 1.5, 0, 0.03)
      winda(s, 4.2, 0.74, 0, 0.07)
      relingBurt(a, 0.05, 0.89, 0.12, BIEL, {n: 6, step: 0.6})
      relingBurt(a, 0.905, 0.99, 0.12, BIEL, {n: 3, step: 0.26, dziob: true})
      kotwica(a, 0.95, 0.24)
      sruba(a, a.x(0.02), -0.2, 0, 0.2, 5)
      pozycyjne(a, -3.17, 1.52, 0.85, 0.03)
      bandera(a, -4.6, 1.2, 0, 0.36, undefined, 0.56)
      a.miejsce(-3.55, top + 0.025, 0.2)
        .miejsce(3.6, 0.62, 0.3)
        .miejsce(3.55, 0.62, -0.35)
        .miejsce(4.4, 0.76, 0)
        .miejsce(0.3, 1.55, 0)
        .miejsce(-4.5, 0.63, 0.12, {angle: Math.PI})
    }
  },

  kontenerowiec: {
    k: {
      l: 12,
      w: 1.8,
      draft: 0.46,
      plan: [
        [0, 0.8],
        [0.05, 0.96],
        [0.12, 1],
        [0.8, 1],
        [0.92, 0.62],
        [1, 0.03]
      ],
      deck: [
        [0, 0.7],
        [0.9, 0.7],
        [0.9, 0.86],
        [1, 1.0]
      ],
      sheer: [
        [0, 0.75],
        [0.9, 0.75],
        [0.9, 0.95],
        [1, 1.12]
      ],
      rake: [0.4, 0.55],
      flare: [1, 0.4],
      keel: 0.8,
      under: '#8a3a30',
      rail: BIEL,
      floor: '#7a5a4a',
      planks: 2,
      gloss: 0.4
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('MAJERSK', 0.44, 0.31, 0.4, BIEL)
      a.pas(0.01, 0.98, 0.02, [0.05, 0.06], BIEL, {n: 8})
      const paleta = ['#f0bf2a', '#5fa8c8', '#e8e4da', '#f0bf2a', '#c4392c', '#2f5f8a', '#d8d2c4'] as const
      const wys = [
        [3, 4, 4, 4, 4, 4, 4, 3],
        [4, 4, 5, 5, 5, 4, 4, 4],
        [4, 5, 5, 5, 5, 5, 5, 4],
        [5, 5, 5, 4, 4, 5, 5, 5],
        [4, 5, 5, 5, 5, 5, 4, 4],
        [4, 4, 5, 5, 5, 5, 5, 4],
        [3, 4, 4, 5, 5, 4, 4, 3],
        [0, 3, 4, 4, 4, 4, 3, 0],
        [0, 0, 3, 3, 3, 3, 0, 0]
      ] as const
      const xs = [-5.05, -4.3, -2.35, -1.6, -0.85, -0.1, 0.65, 1.4, 2.9, 3.65]
      for (const [i, x] of xs.entries()) {
        const h = x > 3.5 ? wys[8]! : x > 2.8 ? wys[7]! : wys[(i * 3 + 1) % 7]!
        stos(s, x, 0.72, 0, 0.68, 0.205, 0.17, h, i + 1, paleta, a.far)
      }
      // Dwie wieże jak w prawdziwych gigantach: mostek z przodu, komin z tyłu
      const top = blok(a, 1.86, 2.46, 0.72, 0.7, 7, 0.16, BIEL, 0.9)
      nadbudowka(a, {x0: -3.85, x1: -2.78, w0: 0.6, y: 0.7, h: 0.86, color: BIEL, okna: {v: [0.7, 0.85], step: 0.08, gap: 0.12, lit: 0.4}})
      komin(a, -3.3, 1.56, 0, 0.26, 0.5, ['#5fa8c8', BIEL], {long: 1.4, lean: 0, sides: 8, dym: 0.8})
      radar(a, 2.2, top + 0.14, 0, 0.36)
      s.box(2.2, top, 0, 0.07, 0.14, 0.07, BIEL)
      a.bliski(q => {
        // Rufa jest wielkim paczkomatem: ekran, daszek i skrytki
        const x = a.x(0) + 0.6 - 0.018
        q.box(-5.395 - 0.02, 0.74, 0, 0.04, 0.84, 1.5, '#f0bf2a')
        for (let r = 0; r < 6; r++)
          for (let c = 0; c < 9; c++) {
            if (c > 3 && c < 5) continue
            q.box(-5.44, 0.77 + r * 0.13, -0.66 + c * 0.165, 0.012, 0.11, 0.145, (r + c) % 5 ? '#4d5566' : '#6a7484')
          }
        q.as({neon: 0.8}, g => g.box(-5.445, 1.2, 0, 0.012, 0.16, 0.13, '#9fe8ff'))
        q.box(-5.5, 1.58, 0, 0.2, 0.03, 1.56, CZERN)
        q.box(-5.6, 0.71, 0.3, 0.13, 0.1, 0.11, '#c98f54').box(x - 0.2, 0.71, -0.36, 0.1, 0.08, 0.1, '#d9a468')
        for (const m of [1, -1] as const) {
          szalupa(q, 2.16, 1.2, 0.8 * m, 0.42, POMARANCZ, POMARANCZ)
          polery(q, 5.0, 0.93, 0.26 * m, 0.034)
          for (let i = 0; i < 9; i++) q.box(-4.68 + i * 0.75 + (i > 0 ? 1.2 : 0) * 0, 0.7, 0.88 * m, 0.03, 0.3, 0.03, STAL_C)
        }
      })
      maszt(s, 4.9, 0.9, 1.1, 0.04, BIEL)
      lampka(s, 4.94, 1.9, 0, 0.034)
      winda(s, 5.2, 0.92, 0, 0.08)
      relingBurt(a, 0.91, 0.99, 0.13, BIEL, {n: 3, step: 0.3, dziob: true})
      kotwica(a, 0.955, 0.3)
      sruba(a, a.x(0.02), -0.22, 0, 0.22, 5)
      pozycyjne(a, 2.34, 1.87, 0.89, 0.034)
      bandera(a, -5.95, 1.34, 0, 0.42, undefined, 0.62)
      a.miejsce(2.0, top + 0.025, 0.3)
        .miejsce(4.6, 0.86 - 0.16, 0.28)
        .miejsce(4.6, 0.7, -0.28)
        .miejsce(5.45, 0.94, 0)
        .miejsce(-5.78, 0.71, 0.15)
        .miejsce(-5.78, 0.71, -0.2)
    }
  }
}
