import {Shape, shade} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {bandera, beczka, DREWNO_C, DREWNO_J, skrzynia, wioslo} from './osprzet.ts'

// Wszystko, co unosi się na wodzie, bo jest z drewna, dmuchane albo uparte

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
      wioslo(a, -0.2, 0.14, 0.27, 0.34)
      a.miejsce(-0.24, 0.095, 0, {sit: true}).miejsce(0.14, 0.095, 0.05, {sit: true})
    }
  }
}
