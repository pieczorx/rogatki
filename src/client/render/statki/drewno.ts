import {Shape, shade, type Vec} from '../kit.ts'
import {ball} from '../models/bits.ts'
import {beam, stick, turned, warp} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {
  bandera,
  beczka,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_C,
  DREWNO_J,
  graniak,
  lina,
  MOSIADZ,
  rejowy,
  rzut,
  skrzynia,
  STAL,
  STAL_C,
  wanty,
  wioslo,
  wspolna
} from './osprzet.ts'
import {zaburtowy} from './motor.ts'

// Wszystko, co unosi się na wodzie, bo jest z drewna, dmuchane albo uparte

const TAU = Math.PI * 2

/** Dmuchany pierścień: obręcz pontonu, koło, opona */
export function obrecz(
  s: Shape,
  y: number,
  rx: number,
  rz: number,
  r: number,
  color: string | readonly string[],
  n = 14,
  sides = 6,
  x = 0,
  z = 0
): Shape {
  const at = (i: number, k: number): Vec => {
    const [a, b] = [(i / n) * TAU, (k / sides) * TAU]
    return [x + Math.cos(a) * (rx + Math.cos(b) * r), y + Math.sin(b) * r, z - Math.sin(a) * (rz + Math.cos(b) * r)]
  }
  for (let i = 0; i < n; i++) {
    const c = typeof color === 'string' ? color : color[i % color.length]!
    for (let k = 0; k < sides; k++) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), k % 2 ? shade(c, 0.95) : c)
  }
  return s
}

/** Kłoda wzdłuż X, trochę krzywa, z jasnym przekrojem na końcach */
function bal(s: Shape, x: number, y: number, z: number, l: number, r: number, color: string, seed: number, sides = 8): void {
  const n = 5
  const ring = (i: number): Vec[] =>
    Array.from({length: sides}, (_, k): Vec => {
      const a = (k / sides) * TAU
      const m = r * (0.92 + (((seed * 7 + i * 5 + k * 3) % 7) / 7) * 0.16)
      return [x + (i / n - 0.5) * l, y + Math.sin(a) * m, z + Math.cos(a) * m]
    })
  for (let i = 0; i < n; i++) {
    const [p, q] = [ring(i), ring(i + 1)]
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides
      s.quad(p[k]!, q[k]!, q[j]!, p[j]!, shade(color, 0.86 + ((k * 3 + i * 2 + seed) % 5) * 0.06))
    }
  }
  for (const m of [0, n]) {
    const p = ring(m)
    const c: Vec = [p[0]![0], y, z]
    for (let k = 0; k < sides; k++) {
      const [a, b] = m ? [p[(k + 1) % sides]!, p[k]!] : [p[k]!, p[(k + 1) % sides]!]
      s.tri(c, a, b, k % 2 ? '#e0b87c' : '#d4a868')
    }
  }
}

/** Paleta: trzy legary i deski z przerwami, każda trochę inna */
function paleta(s: Shape, x: number, y: number, z: number, l: number, w: number, color: string, seed: number): void {
  for (const k of [-0.42, 0, 0.42]) s.box(x, y, z + k * w, l, 0.028, w * 0.13, shade(color, 0.7))
  const n = 6
  for (let i = 0; i < n; i++) {
    const long = w * (0.98 + ((i * 7 + seed * 3) % 5) * 0.012)
    s.box(x + ((i + 0.5) / n - 0.5) * l, y + 0.028, z, (l / n) * 0.8, 0.017, long, shade(color, 0.92 + ((i * 5 + seed) % 4) * 0.05), {
      bottom: true
    })
  }
}

export const DREWNIANE: Record<string, ProjektStatku> = {
  tratwa: {
    k: {
      l: 0.9,
      w: 0.6,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.09],
        [1, 0.09]
      ]
    },
    rys(a) {
      const {s, color} = a
      const n = a.far ? 5 : 8
      for (const [i, z] of [-0.2, 0, 0.2].entries()) {
        s.as({gloss: 0.5}, q => q.barrel(0, 0.012, z, 0.062, 0.82, ['#2f78b7', '#2a6da8', '#3a86c4'][i]!, {sides: n, cap: '#1f5a8c'}))
        a.bliski(q => {
          for (const x of [-0.27, 0, 0.27]) q.barrel(x, 0.012, z, 0.067, 0.02, '#24608f', {sides: n})
        })
      }
      if (a.far) s.box(0, 0.05, 0, 0.88, 0.045, 0.58, color, {bottom: true})
      else {
        paleta(s, -0.222, 0.05, 0.002, 0.43, 0.58, color, 1)
        paleta(s, 0.222, 0.05, -0.002, 0.43, 0.58, shade(color, 1.08), 2)
      }
      // Maszt z kija od szczotki, a na nim jedyna czysta koszula
      s.box(0.1, 0.09, -0.16, 0.022, 0.78, 0.022, DREWNO_C)
      stick(s, [0.1, 0.78, -0.33], [0.1, 0.78, 0.05], 0.011, DREWNO_C)
      bandera(a, 0.1, 0.86, -0.16, 0.26, ['#c9574b', '#f2eee4', '#c9574b', '#f2eee4'])
      a.bliski(q => {
        skrzynia(q, 0.33, 0.095, 0.17, 0.13, DREWNO_J, 0.3)
        beczka(q, 0.35, 0.095, -0.17, 0.052, '#a8553c')
        // Kaloryfer jako kotwica i lina, która go trzyma
        for (let i = 0; i < 4; i++) q.box(-0.36 + i * 0.026, 0.095, -0.2, 0.018, 0.09, 0.05, '#e6e2d6')
        stick(q, [-0.32, 0.19, -0.2], [-0.1, 0.1, -0.24], 0.006, '#d8c8a0')
        beam(q, [-0.12, 0.1, 0.24], [0.14, 0.1, 0.25], 0.03, 0.012, '#8a5a33', {caps: true})
      })
      wioslo(a, -0.18, 0.14, 0.27, 0.34, {inside: 0.19, up: 0.06, swing: 0.32})
      a.miejsce(-0.24, 0.095, 0, {sit: true}).miejsce(0.14, 0.095, 0.05, {sit: true})
    }
  },

  kloda: {
    k: {
      l: 0.95,
      w: 0.24,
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
      bal(s, 0, 0.012, 0, 0.94, 0.105, color, 3, a.far ? 6 : 9)
      // Siodło z prawdziwego zdarzenia i łeb konika na biegunach
      const siodlo = (x: number): void => {
        s.box(x, 0.105, 0, 0.17, 0.03, 0.17, '#7a3f26', {taper: 0.8})
        s.box(x + 0.07, 0.125, 0, 0.03, 0.055, 0.08, '#6a3420', {taper: 0.6})
        s.box(x - 0.075, 0.12, 0, 0.03, 0.06, 0.14, '#6a3420', {taper: 0.8})
      }
      siodlo(0.02)
      s.box(0.36, 0.09, 0, 0.05, 0.2, 0.06, '#c98a4b', {taper: 0.8})
      beam(s, [0.35, 0.27, 0], [0.47, 0.24, 0], 0.07, 0.075, '#c98a4b', {caps: true, tip: 0.7})
      a.bliski(q => {
        for (const m of [1, -1]) {
          q.box(0.35, 0.3, 0.022 * m, 0.02, 0.045, 0.015, '#b0763c', {taper: 0.4})
          q.box(0.4, 0.272, 0.037 * m, 0.014, 0.014, 0.004, CZERN)
          stick(q, [0.44, 0.245, 0.03 * m], [0.12, 0.2, 0.05 * m], 0.005, CZERWIEN)
          // Strzemiona dyndają nad samą wodą
          stick(q, [0.03, 0.11, 0.08 * m], [0.04, 0.03, 0.125 * m], 0.007, '#6a3420')
          q.box(0.04, 0.012, 0.127 * m, 0.04, 0.012, 0.03, MOSIADZ, {bottom: true})
        }
        for (let i = 0; i < 4; i++) q.box(0.325, 0.14 + i * 0.045, 0, 0.03, 0.04, 0.02, '#f0d28a')
        stick(q, [-0.3, 0.1, 0.02], [-0.36, 0.24, 0.05], 0.014, DREWNO_C)
        q.as({season: 'lisc', sway: 0.3}, g => g.ico(-0.37, 0.27, 0.055, 0.05, ['#6fa53c', '#7fb347'], {jag: 0.2, seed: 2}))
        q.ico(-0.2, 0.11, -0.04, 0.03, ['#c9574b', '#b84a3f'], {squash: 0.6, flat: 0.2}).box(-0.2, 0.09, -0.04, 0.016, 0.03, 0.016, BIEL)
      })
      wioslo(a, 0.06, 0.16, 0.1, 0.3, {swing: 0.6})
      a.miejsce(0.02, 0.135, 0, {sit: true}).miejsce(-0.2, 0.11, 0, {sit: true})
    }
  },

  balia: {
    k: {
      l: 0.58,
      w: 0.58,
      draft: 0.07,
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
      const n = a.far ? 8 : 14
      s.lathe(
        0,
        0,
        0,
        [
          [0, -0.07],
          [0.22, -0.07],
          [0.29, 0.17],
          [0.262, 0.175],
          [0.225, 0.045],
          [0, 0.045]
        ],
        [shade(color, 0.6), color, shade(color, 1.2), shade(color, 0.82), shade(color, 0.95)],
        n
      )
      a.bliski(q => {
        for (let i = 0; i < n; i++) {
          const g = ((i + 0.5) / n) * TAU
          if (i % 2)
            stick(
              q,
              [Math.cos(g) * 0.218, -0.07, Math.sin(g) * 0.218],
              [Math.cos(g) * 0.286, 0.17, Math.sin(g) * 0.286],
              0.004,
              shade(color, 0.7)
            )
        }
        q.lathe(
          0,
          0,
          0,
          [
            [0.249, 0.015],
            [0.261, 0.04]
          ],
          STAL,
          n
        ).lathe(
          0,
          0,
          0,
          [
            [0.279, 0.115],
            [0.288, 0.14]
          ],
          STAL,
          n
        )
        for (const m of [1, -1]) q.box(0.3 * m, 0.13, 0, 0.05, 0.035, 0.1, shade(color, 0.8), {bottom: true})
        // Tara, piana i kaczuszka, która zna drogę
        beam(q, [0.13, 0.05, 0.1], [0.21, 0.24, 0.14], 0.12, 0.014, DREWNO_J, {caps: true})
        for (let i = 0; i < 4; i++)
          beam(
            q,
            [0.142 + i * 0.016, 0.085 + i * 0.036, 0.104 + i * 0.008],
            [0.146 + i * 0.016, 0.094 + i * 0.036, 0.106 + i * 0.008],
            0.095,
            0.02,
            STAL
          )
        for (const [i, [x, z]] of (
          [
            [-0.15, 0.1],
            [-0.1, 0.14],
            [-0.17, 0.04],
            [0.04, -0.17],
            [0.1, -0.15]
          ] as const
        ).entries())
          q.ico(x, 0.06, z, 0.03 + (i % 3) * 0.008, BIEL)
        ball(q, 0.17, 0.045, -0.08, 0.026, '#f6c915', 5)
        ball(q, 0.185, 0.08, -0.08, 0.017, '#f6c915', 5)
        q.box(0.205, 0.092, -0.08, 0.018, 0.008, 0.012, '#f07a2a')
      })
      wioslo(a, 0.01, 0.18, 0.27, 0.26, {inside: 0.19, up: 0.02, blade: '#d8c8a0', swing: 0.32})
      a.miejsce(-0.03, 0.09, 0, {sit: true})
    }
  },

  flaming: {
    k: {
      l: 0.86,
      w: 0.7,
      draft: 0.05,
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
      const r = 0.085
      s.as({gloss: 0.6}, q => {
        obrecz(q, 0.045, 0.3, 0.265, r, [color, shade(color, 1.07)], a.far ? 9 : 16, a.far ? 4 : 6)
        q.cylinder(0, 0.0, 0, 0.27, 0.045, shade(color, 0.8), {sides: 12, top: shade(color, 1.18)})
        // Szyja w kształcie znaku zapytania, bo pyta, dokąd płyniemy
        q.tube(
          [
            [0.3, 0.09, 0],
            [0.42, 0.2, 0],
            [0.38, 0.36, 0],
            [0.3, 0.46, 0],
            [0.33, 0.56, 0],
            [0.42, 0.57, 0]
          ],
          0.055,
          color,
          {sides: a.far ? 4 : 7, r2: 0.045}
        )
        q.ico(0.42, 0.57, 0, 0.068, color, {detail: a.far ? 0 : 1})
        q.tube(
          [
            [0.46, 0.57, 0],
            [0.53, 0.55, 0],
            [0.55, 0.49, 0]
          ],
          0.034,
          BIEL,
          {sides: 5, r2: 0.02}
        )
        q.ico(0.553, 0.485, 0, 0.022, CZERN)
        for (const m of [1, -1]) {
          const skrzydlo = turned(
            new Shape().look({season: 'czysty', gloss: 0.6}).ico(0, 0, 0, 0.13, [shade(color, 1.1), color], {squash: 0.4, seed: 2}),
            0.7 * m,
            0,
            0.3
          )
          q.add(
            warp(skrzydlo, ([x, y, z]) => [x * 1.35, y, z]),
            -0.08,
            0.15,
            0.27 * m
          )
        }
        q.lathe(
          -0.36,
          0.09,
          0,
          [
            [0.07, 0],
            [0.05, 0.08],
            [0, 0.17]
          ],
          [color, shade(color, 1.12)],
          5
        )
      })
      a.bliski(q => {
        for (const m of [1, -1])
          q.box(0.445, 0.59, 0.052 * m, 0.02, 0.024, 0.012, BIEL).box(0.45, 0.594, 0.059 * m, 0.012, 0.014, 0.006, CZERN)
        // Zawór i napój z parasolką
        q.cylinder(-0.24, 0.12, 0.16, 0.016, 0.02, BIEL, {sides: 6})
        q.cylinder(0.12, 0.045, -0.12, 0.02, 0.06, '#f0bf2a', {sides: 6, r2: 0.028, top: '#f07a2a'})
        stick(q, [0.12, 0.1, -0.12], [0.135, 0.16, -0.12], 0.004, CZERWIEN)
        q.lathe(
          0.135,
          0.15,
          -0.12,
          [
            [0.035, 0],
            [0, 0.018]
          ],
          ['#2f8a5c'],
          6
        )
        lina(q, [0.28, 0.13, 0.05], [-0.1, 0.13, 0.3], 0.006, BIEL)
        lina(q, [0.28, 0.13, -0.05], [-0.1, 0.13, -0.3], 0.006, BIEL)
      })
      wioslo(a, -0.03, 0.15, 0.3, 0.24, {inside: 0.22, up: 0.01, swing: 0.3, color: BIEL, blade: '#2f78b7'})
      a.miejsce(-0.08, 0.05, 0, {sit: true}).miejsce(0.12, 0.05, 0.08, {sit: true})
    }
  },

  dlubanka: {
    k: {
      l: 1.25,
      w: 0.3,
      draft: 0.07,
      plan: [
        [0, 0.4],
        [0.12, 0.82],
        [0.4, 1],
        [0.7, 0.92],
        [0.9, 0.5],
        [1, 0.12]
      ],
      deck: [
        [0, 0.1],
        [0.08, 0.1],
        [0.08, 0.035],
        [0.9, 0.035],
        [0.9, 0.12],
        [1, 0.14]
      ],
      sheer: [
        [0, 0.13],
        [0.3, 0.105],
        [0.7, 0.11],
        [1, 0.17]
      ],
      rake: [0.1, 0.14],
      flare: [0.8, 0.5],
      keel: 0.55,
      under: '#6a4a30',
      floor: '#d3a567',
      planks: 2,
      gloss: 0.05,
      paint: (strip, f, color) => (strip === 2 ? shade(color, 0.86 + (Math.round(f * 23) % 4) * 0.07) : undefined)
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.bliski(q => {
        // Ślady siekiery i rysunki polowania. Mamut wyszedł jak odkurzacz.
        a.pas(0.2, 0.8, 0.062, 0.07, '#8a3f26', {n: 9, gap: 0.5, gloss: 0})
        for (const f of [0.24, 0.62]) q.box(a.x(f), 0.075, 0, 0.09, 0.018, a.half(f) * 1.8, '#9a6a3c', {bottom: true})
        q.box(a.x(0.24), 0.094, 0, 0.11, 0.012, 0.18, '#8c7355', {taper: 0.85})
        stick(q, [a.x(0.5), 0.05, -0.09], [a.x(1.02), 0.24, -0.05], 0.009, DREWNO_C)
        beam(q, [a.x(1.02), 0.24, -0.05], [a.x(1.09), 0.265, -0.047], 0.03, 0.014, '#8d8f96', {tip: 0})
        q.ico(a.x(0.45), 0.05, 0.05, 0.035, ['#8d8f96', '#9da0a8'], {jag: 0.2, squash: 0.7})
        for (const m of [1, -1])
          q.box(a.x(0.95), 0.12, 0.045 * m, 0.03, 0.03, 0.012, BIEL).box(a.x(0.955), 0.127, 0.052 * m, 0.014, 0.014, 0.006, CZERN)
        q.ico(a.x(0.8), 0.05, 0, 0.04, ['#8fa3b0', '#b9c7cf'], {squash: 0.4, jag: 0.1})
      })
      wioslo(a, a.x(0.28), 0.14, 0.13, 0.3, {inside: 0.07, color: '#9a6a3c'})
      s.box(a.x(0.03), 0.1, 0, 0.05, 0.05, 0.06, shade(a.color, 0.8), {taper: 0.7})
      a.miejsce(a.x(0.24), 0.105, 0, {sit: true}).miejsce(a.x(0.62), 0.093, 0, {sit: true})
    }
  },

  kajak: {
    k: {
      l: 1.2,
      w: 0.24,
      draft: 0.05,
      plan: [
        [0, 0.03],
        [0.14, 0.46],
        [0.36, 0.94],
        [0.55, 1],
        [0.78, 0.7],
        [0.92, 0.28],
        [1, 0.02]
      ],
      deck: [
        [0, 0.12],
        [0.2, 0.085],
        [0.5, 0.08],
        [0.8, 0.09],
        [1, 0.14]
      ],
      rake: [0.08, 0.1],
      flare: [0.72, 0.4],
      keel: 0.2,
      under: BIEL,
      wale: BIEL,
      floor: 'kadlub',
      planks: 2,
      thick: 0.012,
      gloss: 0.7
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      // Grzbiet pokładu, żeby woda spływała na kolegę
      graniak(
        s,
        rzut(a.x(0.06), a.x(0.94), 0.02, 0.02, [0.1, 0.018], [0.1, 0.018]),
        rzut(a.x(0.2), a.x(0.8), 0.012, 0.012, [0.1, 0.01], [0.1, 0.01]),
        0.08,
        0.116,
        color
      )
      for (const f of [0.36, 0.62]) {
        s.cylinder(a.x(f), 0.082, 0, 0.09, 0.03, CZERN, {sides: a.far ? 6 : 10, r2: 0.083, top: '#1a1a20'})
        a.bliski(q => q.box(a.x(f) - 0.06, 0.1, 0, 0.02, 0.08, 0.1, '#33343c'))
      }
      a.bliski(q => {
        q.box(a.x(0.18), 0.09, 0, 0.12, 0.05, 0.09, '#f0bf2a', {taper: 0.8})
        for (const x of [-0.03, 0.03]) stick(q, [a.x(0.18) + x, 0.125, -0.05], [a.x(0.18) + x, 0.125, 0.05], 0.005, CZERN)
        q.cylinder(a.x(0.8), 0.09, 0.02, 0.016, 0.07, '#2f8a5c', {sides: 6, top: BIEL})
        for (const m of [1, -1]) lina(q, [a.x(0.7), 0.09, 0.07 * m], [a.x(0.88), 0.1, -0.03 * m], 0.004, CZERN)
        a.napis('7', 0.8, 0.055, 0.045, CZERN)
      })
      wioslo(a, a.x(0.42), 0.17, 0.06, 0.34, {inside: 0.02, color: STAL_C, blade: '#f0bf2a', swing: 0.7})
      a.miejsce(a.x(0.36), 0.05, 0, {sit: true}).miejsce(a.x(0.62), 0.05, 0, {sit: true})
    }
  },

  lodka: {
    k: {
      l: 1.15,
      w: 0.46,
      draft: 0.07,
      plan: [
        [0, 0.62],
        [0.2, 0.9],
        [0.45, 1],
        [0.7, 0.86],
        [0.9, 0.42],
        [1, 0.03]
      ],
      deck: [
        [0, 0.045],
        [0.86, 0.045],
        [0.86, 0.15],
        [1, 0.19]
      ],
      sheer: [
        [0, 0.16],
        [0.4, 0.13],
        [0.7, 0.14],
        [1, 0.21]
      ],
      rake: [0.05, 0.12],
      flare: [0.76, 0.45],
      keel: 0.35,
      under: '#2f6b45',
      wale: BIEL,
      rail: DREWNO,
      floor: '#b98a4f',
      planks: 3,
      gloss: 0.3
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      for (const f of [0.08, 0.4, 0.66]) s.box(a.x(f), 0.1, 0, 0.1, 0.018, a.half(f) * 1.84, DREWNO_J, {bottom: true})
      a.bliski(q => {
        a.napis('13', 0.82, 0.09, 0.075, BIEL)
        for (const f of [0.25, 0.52]) q.box(a.x(f), 0.047, 0, 0.02, 0.02, a.half(f) * 1.7, DREWNO)
        // Zostawiony parasol, chleb dla kaczek i kaczka, która na niego czeka
        stick(q, [a.x(0.3), 0.06, 0.1], [a.x(0.6), 0.1, 0.13], 0.014, CZERWIEN)
        q.box(a.x(0.2), 0.05, -0.1, 0.08, 0.06, 0.05, '#c98a4b', {taper: 0.85})
        ball(q, a.x(0.93), 0.17, 0, 0.034, '#7a5a3a', 6)
        ball(q, a.x(0.96), 0.225, 0, 0.022, '#2f6b45', 6)
        q.box(a.x(0.99), 0.24, 0, 0.026, 0.01, 0.018, '#f0bf2a')
        lina(q, [a.x(0.99), 0.2, 0], [a.x(0.99) + 0.05, 0.04, 0.03], 0.006)
      })
      wioslo(a, a.x(0.61), 0.16, 0.215, 0.36, {inside: 0.14, up: 0.05, swing: 0.4})
      // Wioślarz siedzi tyłem do dziobu, z dulkami przed sobą
      a.miejsce(a.x(0.66), 0.118, 0, {sit: true, angle: Math.PI})
        .miejsce(a.x(0.08), 0.118, 0.06, {sit: true})
        .miejsce(a.x(0.4), 0.118, 0, {sit: true})
    }
  },

  labedz: {
    k: {
      l: 0.92,
      w: 0.66,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.07],
        [1, 0.07]
      ]
    },
    rys(a) {
      const {s, color} = a
      const n = a.far ? 5 : 7
      s.as({gloss: 0.6}, q => {
        for (const m of [1, -1]) {
          q.barrel(-0.02, 0.01, 0.25 * m, 0.075, 0.72, BIEL, {sides: n, cap: shade(BIEL, 0.9)})
          q.add(
            warp(new Shape().look({season: 'czysty', gloss: 0.6}).ico(0, 0, 0, 0.075, BIEL), ([x, y, z]) => [x * 1.6, y, z]),
            0.34,
            0.01,
            0.25 * m
          )
          // Skrzydła jako błotniki
          const pioro = (x: number, h: number, l: number): void => {
            const z = 0.3 * m
            const [p, r, t] = [
              [x - l, 0.09, z],
              [x + l * 0.5, 0.09, z],
              [x - l * 0.9, 0.09 + h, z + 0.03 * m]
            ] as [Vec, Vec, Vec]
            q.tri(p, r, t, BIEL).tri(p, t, r, shade(BIEL, 0.92))
          }
          for (const [x, h, l] of [
            [0.14, 0.2, 0.26],
            [0, 0.26, 0.26],
            [-0.12, 0.3, 0.24]
          ] as const)
            pioro(x, h, l)
        }
        q.box(0, 0.05, 0, 0.7, 0.03, 0.5, color, {bottom: true})
        q.tube(
          [
            [0.3, 0.08, 0],
            [0.42, 0.2, 0],
            [0.41, 0.4, 0],
            [0.35, 0.54, 0],
            [0.4, 0.66, 0],
            [0.48, 0.66, 0]
          ],
          0.06,
          BIEL,
          {sides: n, r2: 0.044}
        )
        q.ico(0.48, 0.66, 0, 0.062, BIEL)
        q.box(0.555, 0.635, 0, 0.075, 0.03, 0.04, '#f07a2a', {taper: 0.7})
        q.lathe(
          -0.36,
          0.08,
          0,
          [
            [0.12, 0],
            [0.08, 0.1],
            [0, 0.22]
          ],
          [BIEL, shade(BIEL, 0.95)],
          5
        )
      })
      for (const m of [1, -1]) {
        s.box(-0.1, 0.08, 0.12 * m, 0.17, 0.06, 0.18, color)
        s.box(-0.19, 0.13, 0.12 * m, 0.03, 0.17, 0.18, shade(color, 0.9))
      }
      a.bliski(q => {
        for (const m of [1, -1]) {
          q.box(0.5, 0.675, 0.052 * m, 0.02, 0.02, 0.01, CZERN)
          q.barrel(0.12, 0.13, 0.12 * m, 0.012, 0.1, CZERN, {along: 'z', sides: 5})
          for (const k of [0.04, -0.04]) q.box(0.12 + k * m, 0.13 + k, 0.12 * m + 0.03, 0.05, 0.012, 0.04, '#33343c', {bottom: true})
        }
        q.lathe(
          0.43,
          0.72,
          0,
          [
            [0.045, 0],
            [0.05, 0.03],
            [0.03, 0.02]
          ],
          MOSIADZ,
          6
        )
        stick(q, [0.05, 0.08, 0], [0.02, 0.2, 0], 0.01, STAL)
        q.ico(0.02, 0.21, 0, 0.02, CZERWIEN)
      })
      // Koło łopatkowe kręci się od pedałów
      a.czesc(
        'kolo',
        wspolna('kolo-labedz', () => {
          const w = new Shape().look({season: 'czysty'})
          for (let i = 0; i < 6; i++)
            w.add(turned(new Shape().look({season: 'czysty'}).box(0, 0.03, 0, 0.012, 0.075, 0.2, '#c9574b'), 0, 0, (i / 6) * TAU))
          return w.barrel(0, 0, 0, 0.02, 0.24, STAL, {along: 'z', sides: 5})
        }),
        -0.26,
        0.055,
        0,
        {axis: 'z', rate: 1.4}
      )
      a.miejsce(-0.1, 0.14, 0.12, {sit: true}).miejsce(-0.1, 0.14, -0.12, {sit: true})
    }
  },

  grill: {
    k: {
      l: 1.3,
      w: 1.3,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.09],
        [1, 0.09]
      ]
    },
    rys(a) {
      const {s, color} = a
      const n = a.far ? 8 : 12
      obrecz(s, 0.02, 0.55, 0.55, 0.085, [CZERN, '#33343c'], n, a.far ? 4 : 6)
      s.cylinder(0, 0.06, 0, 0.6, 0.035, shade(color, 0.7), {sides: n, top: color})
      // Ławka dookoła z przerwą na wejście
      for (let i = 1; i < n; i++) {
        const [g, h] = [(i / n) * TAU + Math.PI - 0.1, ((i + 1) / n) * TAU + Math.PI - 0.1]
        const at = (t: number, r: number, y: number): Vec => [Math.cos(t) * r, y, -Math.sin(t) * r]
        s.quad(at(g, 0.4, 0.19), at(h, 0.4, 0.19), at(h, 0.57, 0.19), at(g, 0.57, 0.19), '#c9574b')
        s.quad(at(g, 0.4, 0.19), at(g, 0.4, 0.095), at(h, 0.4, 0.095), at(h, 0.4, 0.19), DREWNO)
        s.quad(at(g, 0.57, 0.095), at(h, 0.57, 0.095), at(h, 0.59, 0.32), at(g, 0.59, 0.32), DREWNO)
        s.quad(at(h, 0.56, 0.19), at(g, 0.56, 0.19), at(g, 0.58, 0.32), at(h, 0.58, 0.32), DREWNO_J)
      }
      // Grill na środku i parasol nad całym towarzystwem
      s.lathe(
        0,
        0.2,
        0,
        [
          [0.03, 0],
          [0.15, 0.05],
          [0.17, 0.12],
          [0.15, 0.12],
          [0.13, 0.08],
          [0, 0.08]
        ],
        [CZERN, '#33343c', STAL, CZERN, '#f07a2a'],
        n
      )
      a.dym(0, 0.34, 0, 0.3)
      a.bliski(q => {
        for (const g of [0.4, 2.5, 4.6])
          stick(q, [Math.cos(g) * 0.12, 0.095, Math.sin(g) * 0.12], [Math.cos(g) * 0.06, 0.22, Math.sin(g) * 0.06], 0.01, STAL)
        for (let i = -3; i < 4; i++)
          stick(
            q,
            [i * 0.04, 0.315, -Math.sqrt(0.0225 - (i * 0.04) ** 2)],
            [i * 0.04, 0.315, Math.sqrt(0.0225 - (i * 0.04) ** 2)],
            0.004,
            STAL
          )
        for (const [i, [x, z]] of (
          [
            [-0.07, -0.02],
            [-0.03, 0.05],
            [0.02, -0.04],
            [0.06, 0.03],
            [0.09, -0.03]
          ] as const
        ).entries())
          q.barrel(x, 0.33, z, 0.014, 0.07, i % 3 ? '#a8452c' : '#c98a4b', {along: 'z', sides: 5})
        q.box(-0.33, 0.095, 0.02, 0.14, 0.1, 0.16, '#2f78b7', {top: BIEL})
        for (const [i, z] of [-0.02, 0.05].entries())
          q.cylinder(-0.33, 0.195, z, 0.014, 0.06, i ? '#2f8a5c' : '#f0bf2a', {sides: 5, r2: 0.008})
      })
      stick(s, [0.24, 0.09, 0.2], [0.24, 0.92, 0.2], 0.018, BIEL)
      const at = (i: number): Vec => [0.24 + Math.cos((i / 8) * TAU) * 0.52, 0.74, 0.2 - Math.sin((i / 8) * TAU) * 0.52]
      for (let i = 0; i < 8; i++)
        s.tri(at(i), at(i + 1), [0.24, 0.94, 0.2], i % 2 ? BIEL : '#2f8a5c').tri(
          at(i + 1),
          at(i),
          [0.24, 0.92, 0.2],
          shade(i % 2 ? BIEL : '#2f8a5c', 0.65)
        )
      s.box(-0.63, 0.04, 0, 0.12, 0.12, 0.2, DREWNO_C)
      zaburtowy(a, -0.7, 0.13, 0, 0.95)
      a.miejsce(-0.44, 0.19, -0.18, {sit: true, angle: 0.4})
        .miejsce(-0.2, 0.19, 0.44, {sit: true, angle: -Math.PI / 2})
        .miejsce(0.12, 0.19, 0.47, {sit: true, angle: -Math.PI / 2})
        .miejsce(0.48, 0.19, 0, {sit: true, angle: Math.PI})
        .miejsce(0.2, 0.19, -0.44, {sit: true, angle: Math.PI / 2})
        .miejsce(-0.14, 0.19, -0.46, {sit: true, angle: Math.PI / 2})
    }
  },

  gondola: {
    k: {
      l: 2.3,
      w: 0.36,
      draft: 0.07,
      plan: [
        [0, 0.04],
        [0.12, 0.42],
        [0.3, 0.88],
        [0.5, 1],
        [0.7, 0.88],
        [0.88, 0.42],
        [1, 0.04]
      ],
      deck: [
        [0, 0.42],
        [0.1, 0.24],
        [0.26, 0.13],
        [0.26, 0.05],
        [0.72, 0.05],
        [0.72, 0.13],
        [0.9, 0.24],
        [1, 0.42]
      ],
      sheer: [
        [0, 0.42],
        [0.1, 0.24],
        [0.26, 0.135],
        [0.72, 0.135],
        [0.9, 0.24],
        [1, 0.42]
      ],
      rake: [0.34, 0.34],
      flare: [0.72, 0.5],
      keel: 0.45,
      under: '#1c1c22',
      wale: MOSIADZ,
      rail: MOSIADZ,
      floor: '#7a2430',
      planks: 2,
      gloss: 0.8
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      // Grzebień na dziobie: sześć zębów, sześć dzielnic i jeden parking
      s.as({gloss: 0.9}, q => {
        const x = a.x(1)
        beam(q, [x - 0.06, 0.32, 0], [x + 0.03, 0.62, 0], 0.014, 0.09, '#c8d0d8', {caps: true})
        beam(q, [x + 0.03, 0.62, 0], [x - 0.08, 0.7, 0], 0.014, 0.08, '#c8d0d8', {caps: true, tip: 0.5})
        for (let i = 0; i < 6; i++)
          beam(q, [x - 0.03 + i * 0.012, 0.34 + i * 0.04, 0], [x + 0.08 + i * 0.012, 0.34 + i * 0.04, 0], 0.012, 0.024, '#c8d0d8', {
            caps: true
          })
        q.tube(
          [
            [a.x(0) + 0.04, 0.36, 0],
            [a.x(0) - 0.05, 0.5, 0],
            [a.x(0) + 0.04, 0.56, 0]
          ],
          0.014,
          '#c8d0d8',
          {sides: 5}
        )
      })
      // Kanapa dla zakochanych, a naprzeciw ławeczka dla teściowej
      s.box(a.x(0.4), 0.05, 0, 0.16, 0.09, 0.26, '#a82a3a', {top: '#c4394a'})
      s.box(a.x(0.4) - 0.09, 0.05, 0, 0.04, 0.24, 0.28, '#7a2430', {top: MOSIADZ})
      s.box(a.x(0.62), 0.05, 0, 0.12, 0.07, 0.24, '#a82a3a', {top: '#c4394a'})
      a.bliski(q => {
        for (const m of [1, -1]) {
          q.lathe(
            a.x(0.5),
            0.135,
            0.15 * m,
            [
              [0.02, 0],
              [0.03, 0.02],
              [0.012, 0.04],
              [0, 0.06]
            ],
            MOSIADZ,
            5
          )
          q.ico(a.x(0.4) - 0.09, 0.3, 0.12 * m, 0.018, MOSIADZ)
        }
        q.box(a.x(0.1), 0.24, 0, 0.12, 0.01, 0.12, '#7a2430')
        q.box(a.x(0.78), 0.16, 0, 0.03, 0.1, 0.03, CZERN).as({neon: 0.8}, g => g.ico(a.x(0.78), 0.28, 0, 0.026, '#ffd98a'))
        // Harmonia czeka na refren
        q.box(a.x(0.64), 0.12, 0.06, 0.05, 0.08, 0.1, CZERWIEN).box(a.x(0.64), 0.12, 0.06, 0.052, 0.08, 0.05, BIEL)
        stick(q, [a.x(0.22), 0.14, 0.13], [a.x(0.21), 0.28, 0.15], 0.012, DREWNO)
      })
      wioslo(a, a.x(0.18), 0.27, 0.13, 0.5, {inside: 0.09, color: '#e0b87c', swing: 0.4})
      a.miejsce(a.x(0.16), 0.2, 0)
        .miejsce(a.x(0.4), 0.14, 0.07, {sit: true})
        .miejsce(a.x(0.4), 0.14, -0.07, {sit: true})
        .miejsce(a.x(0.62), 0.12, -0.03, {sit: true, angle: Math.PI})
    }
  },

  drakkar: {
    k: {
      l: 4.4,
      w: 0.92,
      draft: 0.14,
      plan: [
        [0, 0.03],
        [0.1, 0.44],
        [0.26, 0.86],
        [0.5, 1],
        [0.74, 0.86],
        [0.9, 0.44],
        [1, 0.03]
      ],
      deck: [
        [0, 0.62],
        [0.08, 0.32],
        [0.16, 0.2],
        [0.16, 0.09],
        [0.84, 0.09],
        [0.84, 0.2],
        [0.92, 0.32],
        [1, 0.62]
      ],
      sheer: [
        [0, 0.64],
        [0.08, 0.4],
        [0.2, 0.28],
        [0.5, 0.23],
        [0.8, 0.28],
        [0.92, 0.4],
        [1, 0.64]
      ],
      rake: [0.55, 0.55],
      flare: [0.74, 0.5],
      keel: 0.3,
      under: '#5a3c28',
      rail: '#8a5a33',
      floor: '#c08b52',
      planks: 4,
      gloss: 0.1
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.06, 0.94, [0.16, 0.12], [0.175, 0.135], shade(color, 0.7), {n: 8, gloss: 0})
      a.pas(0.06, 0.94, [0.08, 0.05], [0.092, 0.062], shade(color, 0.7), {n: 8, gloss: 0})
      // Smok z dziobu i jego ogon na rufie
      const smok = '#c4392c'
      s.tube(
        [
          [a.x(0.97), 0.5, 0],
          [a.x(1), 0.8, 0],
          [a.x(0.985), 1.02, 0],
          [a.x(1), 1.14, 0]
        ],
        0.075,
        shade(color, 0.9),
        {sides: a.far ? 4 : 6, r2: 0.06}
      )
      beam(s, [a.x(0.985), 1.16, 0], [a.x(1) + 0.28, 1.12, 0], 0.13, 0.13, smok, {caps: true, tip: 0.62})
      s.tube(
        [
          [a.x(0.03), 0.5, 0],
          [a.x(0) - 0.02, 0.86, 0],
          [a.x(0.03), 1.06, 0],
          [a.x(0.05), 0.94, 0]
        ],
        0.06,
        shade(color, 0.9),
        {sides: a.far ? 4 : 6, r2: 0.03}
      )
      a.bliski(q => {
        beam(q, [a.x(1), 1.05, 0], [a.x(1) + 0.24, 1.0, 0], 0.09, 0.05, shade(smok, 0.8), {caps: true, tip: 0.6})
        for (const m of [1, -1]) {
          q.box(a.x(1) + 0.05, 1.2, 0.055 * m, 0.045, 0.045, 0.03, '#f0bf2a').box(a.x(1) + 0.06, 1.215, 0.074 * m, 0.02, 0.02, 0.006, CZERN)
          beam(q, [a.x(0.99), 1.2, 0.05 * m], [a.x(0.96), 1.36, 0.1 * m], 0.035, 0.035, '#f0bf2a', {tip: 0.1})
          for (let i = 0; i < 3; i++) q.box(a.x(1) + 0.1 + i * 0.055, 1.045, 0.04 * m, 0.02, 0.03, 0.012, BIEL)
        }
        for (let i = 0; i < 4; i++)
          beam(q, [a.x(0.985) - 0.06, 0.7 + i * 0.12, 0], [a.x(0.97) - 0.11, 0.74 + i * 0.12, 0], 0.03, 0.08, '#f0bf2a', {tip: 0.1})
        // Tarcze na burtach: żółto-niebieskie, do samodzielnego montażu
        for (let i = 0; i < 9; i++)
          for (const m of [1, -1]) {
            const f = 0.2 + i * 0.075
            const p = a.skin(f, a.top(f) - 0.015, 0.02)
            const c = i % 2 ? '#f0bf2a' : '#1f5a9c'
            const n = 8
            const at = (k: number, r: number, out: number): Vec => [
              p[0] + Math.cos((k / n) * TAU) * r,
              p[1] + Math.sin((k / n) * TAU) * r,
              (p[2] + out) * m
            ]
            for (let k = 0; k < n; k++) {
              const [u, v] = m > 0 ? [k, k + 1] : [k + 1, k]
              q.tri([p[0], p[1], (p[2] + 0.03) * m], at(u, 0.095, 0), at(v, 0.095, 0), k % 4 < 2 ? c : BIEL)
              q.tri([p[0], p[1], (p[2] - 0.02) * m], at(v, 0.095, 0), at(u, 0.095, 0), DREWNO)
            }
            q.ico(p[0], p[1], (p[2] + 0.03) * m, 0.024, STAL)
          }
        // Ławki wioślarzy i płaska paczka z instrukcją
        for (let i = 0; i < 6; i++) q.box(a.x(0.24 + i * 0.1), 0.15, 0, 0.1, 0.022, a.half(0.24 + i * 0.1) * 1.8, DREWNO, {bottom: true})
        q.box(a.x(0.8), 0.09, 0.06, 0.4, 0.05, 0.22, '#c98f54', {top: '#d9a468'})
        q.box(a.x(0.8), 0.141, 0.06, 0.16, 0.003, 0.12, '#1f5a9c').box(a.x(0.8), 0.143, 0.06, 0.1, 0.003, 0.05, '#f0bf2a')
        stick(q, [a.x(0.8) - 0.06, 0.16, -0.12], [a.x(0.8) + 0.1, 0.16, -0.12], 0.012, STAL_C)
        stick(q, [a.x(0.8) + 0.1, 0.16, -0.12], [a.x(0.8) + 0.1, 0.16, -0.06], 0.012, STAL_C)
        beczka(q, a.x(0.19), 0.1, 0.1, 0.055)
        beczka(q, a.x(0.19), 0.1, -0.06, 0.055)
        lina(q, [0.05, 1.9, 0], [a.x(0.95), 0.6, 0], 0.006, '#5a4632')
        lina(q, [0.05, 1.9, 0], [a.x(0.05), 0.6, 0], 0.006, '#5a4632')
      })
      s.cylinder(0.05, 0.09, 0, 0.045, 1.95, '#a8753f', {sides: 6, r2: 0.032, top: MOSIADZ})
      wanty(a, 0.05, 1.7, 0.5, 0.18, 0)
      rejowy(a, 0.1, 1.76, 1.7, 1.12, {stripe: '#1f5a9c', color: '#f3d13a', belly: 0.22})
      bandera(a, 0.05, 2.08, 0, 0.26, ['#1f5a9c', '#f0bf2a', '#1f5a9c'])
      for (let i = 0; i < 5; i++) wioslo(a, a.x(0.3 + i * 0.1), 0.26, a.half(0.3 + i * 0.1) - 0.02, 0.62, {inside: 0.26})
      stick(s, [a.x(0.1), 0.52, 0.26], [a.x(0.1), -0.1, 0.36], 0.026, DREWNO_C)
      a.miejsce(a.x(0.12), 0.24, 0)
      for (const [i, f] of [0.29, 0.39, 0.6, 0.69].entries())
        a.miejsce(a.x(f), 0.172, i % 2 ? 0.2 : 0.16, {sit: true, angle: Math.PI}).miejsce(a.x(f), 0.172, i % 2 ? -0.2 : -0.16, {
          sit: true,
          angle: Math.PI
        })
    }
  }
}
