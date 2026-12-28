import {Shape, shade, type Vec} from '../kit.ts'
import {beam, stick, turned, warp} from '../models/tools.ts'
import type {Lodz, ProjektStatku} from './lodz.ts'
import {
  bandera,
  BIEL,
  CZERN,
  CZERWIEN,
  fotel,
  graniak,
  kolo,
  kopula,
  lampka,
  lina,
  MOSIADZ,
  nadbudowka,
  odbijacze,
  pozycyjne,
  radar,
  reling,
  relingBurt,
  rzut,
  sruba,
  STAL,
  STAL_C,
  SZYBA,
  wspolna
} from './osprzet.ts'

// Motorówki i wszystko, co robi fale szybciej niż myśli

/** Silnik zaburtowy na pawęży */
export function zaburtowy(a: Lodz, x: number, y: number, z: number, k: number, color = CZERN): void {
  const {s} = a
  const low = rzut(-0.075 * k, 0.05 * k, 0.05 * k, 0.05 * k, [0.02 * k, 0.02 * k], [0.02 * k, 0.02 * k])
  const high = rzut(-0.06 * k, 0.035 * k, 0.04 * k, 0.04 * k, [0.02 * k, 0.02 * k], [0.02 * k, 0.02 * k])
  const at = (poly: readonly (readonly [number, number])[]): [number, number][] => poly.map(([px, pz]) => [x + px, z + pz])
  graniak(s, at(low), at(high), y, y + 0.13 * k, color, shade(color, 1.5), shade(color, 0.7))
  a.bliski(q => {
    q.box(x - 0.012 * k, y + 0.045 * k, z, 0.129 * k, 0.018 * k, 0.103 * k, '#d2382c')
    q.box(x - 0.01 * k, y - 0.2 * k, z, 0.045 * k, 0.2 * k, 0.025 * k, shade(color, 1.3))
    q.box(x - 0.02 * k, y - 0.13 * k, z, 0.1 * k, 0.01 * k, 0.05 * k, shade(color, 1.3), {bottom: true})
  })
  sruba(a, x - 0.055 * k, y - 0.17 * k, z, 0.045 * k)
}

/** Wiatrochron z trzech tafli */
export function wiatrochron(s: Shape, x: number, y: number, w: number, h: number, lean: number, deep: number): void {
  s.as({gloss: 0.9}, q => {
    const low = [
      [x - deep, w],
      [x, w * 0.62],
      [x, -w * 0.62],
      [x - deep, -w]
    ] as const
    for (let i = 0; i < 3; i++) {
      const [b, c] = [low[i]!, low[i + 1]!]
      const p = [
        [b[0], y, b[1]],
        [c[0], y, c[1]],
        [c[0] - lean, y + h, c[1] * 0.92],
        [b[0] - lean, y + h, b[1] * 0.92]
      ] as const
      const color = i === 1 ? '#7fb0c4' : '#6a9cb2'
      q.quad(p[0], p[1], p[2], p[3], color).quad(p[1], p[0], p[3], p[2], shade(color, 0.8))
    }
  })
  for (let i = 0; i < 3; i++) {
    const at = (k: number): [number, number, number] => {
      const p = (
        [
          [x - deep, w],
          [x, w * 0.62],
          [x, -w * 0.62],
          [x - deep, -w]
        ] as const
      )[k]!
      return [p[0] - lean, y + h, p[1] * 0.92]
    }
    stick(s, at(i), at(i + 1), 0.007, STAL)
  }
}

/** Burta z dętki w kształcie podkowy: otwarta z tyłu, z podniesionym nosem */
function dmuchany(a: Lodz, l: number, w: number, r: number, color: string, y = 0.045, lift = 0.07): void {
  const [x0, x1, z] = [-l / 2 + 0.04, l / 2 - r, w / 2 - r]
  const pts: Vec[] = [
    [x0, y, z],
    [x0 + l * 0.35, y, z],
    [x1 - l * 0.24, y + lift * 0.25, z],
    [x1 - l * 0.08, y + lift * 0.7, z * 0.66],
    [x1, y + lift, 0],
    [x1 - l * 0.08, y + lift * 0.7, -z * 0.66],
    [x1 - l * 0.24, y + lift * 0.25, -z],
    [x0 + l * 0.35, y, -z],
    [x0, y, -z]
  ]
  a.s.as({gloss: 0.35}, s => {
    s.tube(pts, r, color, {sides: a.far ? 4 : 7, caps: false})
    for (const m of [1, -1])
      s.add(
        warp(new Shape().look({season: 'czysty', gloss: 0.35}).ico(0, 0, 0, r, shade(color, 0.7)), ([px, py, pz]) => [px * 1.4, py, pz]),
        x0,
        y,
        z * m
      )
  })
}

export const MOTOROWE: Record<string, ProjektStatku> = {
  motorowka: {
    k: {
      l: 1.3,
      w: 0.48,
      draft: 0.07,
      plan: [
        [0, 0.88],
        [0.35, 1],
        [0.6, 0.94],
        [0.82, 0.58],
        [1, 0.02]
      ],
      deck: [
        [0, 0.13],
        [0.07, 0.13],
        [0.07, 0.05],
        [0.58, 0.05],
        [0.58, 0.19],
        [0.8, 0.205],
        [1, 0.2]
      ],
      sheer: [
        [0, 0.165],
        [0.58, 0.19],
        [0.8, 0.205],
        [1, 0.2]
      ],
      rake: [0, 0.2],
      flare: [0.82, 0.45],
      keel: 0.2,
      under: '#e9e5da',
      floor: '#e4ddcb',
      rail: BIEL,
      gloss: 0.8,
      paint: (strip, f, color) => (strip === 3 ? BIEL : strip === 2 && f > 0.97 ? shade(color, 1.1) : undefined)
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.03, 0.96, [0.055, 0.1], [0.068, 0.118], '#f0bf2a', {n: 6})
      wiatrochron(s, a.x(0.64), 0.185, 0.19, 0.12, 0.07, 0.13)
      const fotele = a.far ? [] : [0.12, -0.12]
      for (const z of fotele) fotel(s, a.x(0.42), 0.05, z, BIEL, 1.05)
      // Tylna kanapa w dwóch kolorach
      s.box(a.x(0.13), 0.05, 0, 0.12, 0.06, 0.38, BIEL, {top: shade(color, 1.1)})
      s.box(a.x(0.085), 0.05, 0, 0.035, 0.14, 0.4, shade(BIEL, 0.94), {top: color})
      a.bliski(q => {
        q.box(a.x(0.56), 0.05, 0.12, 0.05, 0.13, 0.14, STAL_C)
        q.barrel(a.x(0.53), 0.17, 0.12, 0.035, 0.012, CZERN, {sides: 7})
        // Pokład dziobowy: luk, leżanka i rolka kotwicy
        q.box(a.x(0.75), 0.199, 0, 0.2, 0.022, 0.2, shade(color, 1.05), {taper: 0.86})
        q.as({gloss: 0.9}, g => g.box(a.x(0.88), 0.2, 0, 0.055, 0.012, 0.07, SZYBA))
        beam(q, [a.x(0.95), 0.215, 0], [a.x(1.01), 0.2, 0], 0.03, 0.016, STAL, {caps: true})
        q.box(a.x(0.02), 0.13, 0.17, 0.06, 0.05, 0.05, '#c9574b')
      })
      relingBurt(a, 0.72, 0.985, 0.055, '#e6eaec', {n: 3, step: 0.14, rows: 1, dziob: true})
      odbijacze(a, [0.2, 0.48], 'balon', 0.03)
      zaburtowy(a, a.x(0) - 0.045, 0.15, 0, 1.15)
      pozycyjne(a, a.x(0.86), 0.2, 0.1, 0.014)
      bandera(a, a.x(0.03), 0.4, -0.16, 0.13, undefined, 0.26)
      a.miejsce(a.x(0.42), 0.13, 0.12, {sit: true})
        .miejsce(a.x(0.42), 0.13, -0.12, {sit: true})
        .miejsce(a.x(0.14), 0.11, 0.1, {sit: true})
        .miejsce(a.x(0.14), 0.11, -0.1, {sit: true})
    }
  },

  ponton: {
    k: {
      l: 1,
      w: 0.52,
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
      dmuchany(a, 0.98, 0.5, 0.085, color)
      s.box(-0.06, 0.03, 0, 0.72, 0.02, 0.34, '#3a3d46', {top: '#5a5e68', bottom: true})
      s.box(-0.41, 0.02, 0, 0.05, 0.2, 0.3, '#a8753f')
      s.box(0.04, 0.12, 0, 0.13, 0.025, 0.36, '#a8753f', {bottom: true})
      a.bliski(q => {
        // Silnik od kosiarki, razem z workiem na trawę
        q.box(-0.52, 0.17, 0, 0.17, 0.05, 0.17, '#c4392c', {taper: 0.9}).cylinder(-0.52, 0.22, 0, 0.06, 0.06, CZERN, {
          sides: 7,
          r2: 0.045,
          top: STAL
        })
        q.box(-0.47, 0.21, 0.07, 0.05, 0.04, 0.04, '#f0bf2a')
        stick(q, [-0.52, 0.17, 0], [-0.53, -0.12, 0], 0.014, STAL)
        stick(q, [-0.45, 0.24, 0.04], [-0.24, 0.32, 0.08], 0.012, STAL_C)
        stick(q, [-0.45, 0.24, -0.04], [-0.24, 0.32, -0.08], 0.012, STAL_C)
        stick(q, [-0.24, 0.32, -0.1], [-0.24, 0.32, 0.1], 0.015, CZERN)
        // Łatki na dętce i wiosło na wszelki wypadek
        for (const [x, m] of [
          [0.1, 1],
          [-0.2, -1],
          [0.26, 1]
        ] as const)
          q.box(x, 0.118, 0.215 * m, 0.07, 0.008, 0.06, shade(color, 1.5))
        stick(q, [-0.2, 0.06, 0.12], [0.34, 0.07, 0.1], 0.01, '#cfa268')
        q.box(0.38, 0.055, 0.1, 0.1, 0.01, 0.06, '#cfa268')
        q.box(0.24, 0.05, -0.06, 0.12, 0.09, 0.09, '#2f78b7', {top: BIEL})
        lina(q, [0.46, 0.12, 0.05], [0.56, 0.02, 0.02], 0.006)
      })
      sruba(a, -0.55, -0.11, 0, 0.045)
      a.miejsce(-0.24, 0.05, 0, {sit: true}).miejsce(0.04, 0.145, 0.07, {sit: true}).miejsce(0.04, 0.145, -0.09, {sit: true})
    }
  },

  banan: {
    k: {
      l: 1.5,
      w: 0.42,
      draft: 0.06,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.14],
        [1, 0.14]
      ]
    },
    rys(a) {
      const {s, color} = a
      const banan = (z: number, r: number, l: number, lift: number): void => {
        const pts: Vec[] = Array.from({length: a.far ? 5 : 9}, (_, i): Vec => {
          const t = (i / (a.far ? 4 : 8)) * 2 - 1
          return [t * l, lift + t * t * t * t * 0.16 + (t > 0 ? t * t * 0.07 : 0), z]
        })
        const n = pts.length
        for (let i = 1; i < n; i++) {
          const k = (j: number): number => r * Math.sqrt(Math.max(0.08, 1 - Math.abs((j / (n - 1)) * 2 - 1) ** 3.2))
          s.as({gloss: 0.6}, q =>
            q.tube([pts[i - 1]!, pts[i]!], k(i - 1), i % 2 ? color : shade(color, 1.06), {
              sides: a.far ? 4 : 6,
              r2: k(i),
              caps: i === 1 || i === n - 1
            })
          )
        }
        s.box(pts[0]![0] - 0.02, pts[0]![1] - 0.03, z, 0.07, 0.07, 0.07, '#5a4326').box(
          pts[n - 1]![0] + 0.02,
          pts[n - 1]![1] - 0.02,
          z,
          0.1,
          0.06,
          0.05,
          '#7f8a2f'
        )
      }
      banan(0, 0.105, 0.68, 0.09)
      banan(0.17, 0.06, 0.56, 0.02)
      banan(-0.17, 0.06, 0.56, 0.02)
      a.bliski(q => {
        for (let i = 0; i < 5; i++) {
          const x = 0.36 - i * 0.2
          // Uchwyt dla każdego, kto jeszcze wierzy, że się utrzyma
          stick(q, [x, 0.19, -0.06], [x, 0.25, -0.05], 0.009, CZERN)
          stick(q, [x, 0.19, 0.06], [x, 0.25, 0.05], 0.009, CZERN)
          stick(q, [x, 0.25, -0.055], [x, 0.25, 0.055], 0.012, CZERN)
          q.box(x - 0.1, 0.185, 0, 0.012, 0.012, 0.2, shade(color, 0.7))
        }
        // Naklejka jak ze sklepu
        q.cylinder(0.5, 0.17, 0.075, 0.03, 0.01, '#1f5a9c', {sides: 8, top: BIEL})
      })
      zaburtowy(a, -0.75, 0.17, 0, 1, CZERWIEN)
      for (let i = 0; i < 5; i++) a.miejsce(0.27 - i * 0.2, 0.19, 0, {sit: true})
    }
  },

  skuter: {
    k: {
      l: 0.68,
      w: 0.28,
      draft: 0.04,
      plan: [
        [0, 0.8],
        [0.3, 1],
        [0.6, 0.9],
        [0.85, 0.5],
        [1, 0.04]
      ],
      deck: [
        [0, 0.06],
        [0.24, 0.06],
        [0.5, 0.07],
        [1, 0.12]
      ],
      sheer: [
        [0, 0.075],
        [0.5, 0.09],
        [1, 0.125]
      ],
      rake: [0, 0.14],
      flare: [0.78, 0.4],
      keel: 0.2,
      under: CZERN,
      wale: BIEL,
      floor: '#33343c',
      planks: 1,
      thick: 0.014,
      gloss: 0.9
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const low = rzut(-0.05, 0.27, 0.075, 0.075, [0.16, 0.05])
      const high = rzut(0.02, 0.14, 0.045, 0.045, [0.05, 0.02])
      s.as({gloss: 0.9}, q => {
        graniak(q, low, high, 0.075, 0.2, i => (i % 2 ? shade(color, 0.92) : color), CZERN)
        q.quad([0.12, 0.196, 0.04], [0.12, 0.196, -0.04], [0.05, 0.25, -0.036], [0.05, 0.25, 0.036], '#7fb0c4').quad(
          [0.12, 0.196, -0.04],
          [0.12, 0.196, 0.04],
          [0.05, 0.25, 0.036],
          [0.05, 0.25, -0.036],
          '#5a8ca2'
        )
      })
      s.box(-0.13, 0.065, 0, 0.32, 0.065, 0.09, shade(color, 0.6), {taper: 0.86})
      s.box(-0.13, 0.13, 0, 0.3, 0.03, 0.1, CZERN, {taper: 0.92})
      stick(s, [0.02, 0.215, -0.12], [0.02, 0.215, 0.12], 0.013, CZERN)
      a.bliski(q => {
        for (const m of [1, -1]) {
          q.box(-0.16, 0.076, 0.095 * m, 0.24, 0.01, 0.05, '#5a5e68')
          q.box(0.05, 0.205, 0.125 * m, 0.018, 0.034, 0.03, color)
        }
        a.pas(0.3, 0.92, [0.045, 0.07], [0.06, 0.088], '#f0bf2a', {n: 3})
        q.box(-0.33, 0.03, 0, 0.05, 0.05, 0.07, STAL_C)
        // Pióropusz wody, po którym poznaje się właściciela
        q.as({gloss: 0.7}, g =>
          g.lathe(
            -0.31,
            0.08,
            0,
            [
              [0.018, 0],
              [0.01, 0.1],
              [0.03, 0.17],
              [0, 0.2]
            ],
            '#d8f0f8',
            5
          )
        )
      })
      a.miejsce(-0.08, 0.16, 0, {sit: true}).miejsce(-0.23, 0.16, 0, {sit: true})
    }
  },

  airboat: {
    k: {
      l: 1.5,
      w: 0.66,
      draft: 0.03,
      plan: [
        [0, 0.96],
        [0.6, 1],
        [0.86, 0.9],
        [1, 0.72]
      ],
      deck: [
        [0, 0.09],
        [0.82, 0.09],
        [1, 0.2]
      ],
      sheer: [
        [0, 0.11],
        [0.82, 0.11],
        [1, 0.22]
      ],
      rake: [0, 0.24],
      flare: [0.92, 0.92],
      keel: 0.95,
      under: STAL,
      rail: STAL,
      floor: '#8d97a5',
      planks: 2,
      gloss: 0.6
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.napis('BAGNO', 0.4, 0.06, 0.06, BIEL)
      // Klatka z siatki, a w niej śmigło większe od rozumu
      const [x, y, r] = [-0.56, 0.52, 0.36]
      const n = a.far ? 8 : 12
      for (const dx of [0, 0.13]) {
        const at = (i: number, k = 1): Vec => [x - dx, y + Math.cos((i / n) * Math.PI * 2) * r * k, Math.sin((i / n) * Math.PI * 2) * r * k]
        for (let i = 0; i < n; i++) stick(s, at(i), at(i + 1), 0.013, color)
        a.bliski(q => {
          for (let i = 0; i < n; i += 2) stick(q, at(i), at(i + n / 2), 0.004, STAL)
          for (let i = 0; i < n; i++) stick(q, at(i, 0.6), at(i + 1, 0.6), 0.004, STAL)
        })
      }
      for (let i = 0; i < n; i += 3) {
        const g = (i / n) * Math.PI * 2
        stick(s, [x, y + Math.cos(g) * r, Math.sin(g) * r], [x - 0.13, y + Math.cos(g) * r, Math.sin(g) * r], 0.012, color)
      }
      for (const m of [1, -1]) {
        stick(s, [x, 0.1, 0.2 * m], [x, y - 0.24, 0.24 * m], 0.016, STAL)
        stick(s, [-0.2, 0.1, 0.16 * m], [-0.42, 0.44, 0.06 * m], 0.016, STAL)
        // Dwa stery w strumieniu powietrza
        s.box(x - 0.24, 0.22, 0.13 * m, 0.13, 0.6, 0.014, color)
      }
      s.box(-0.36, 0.4, 0, 0.24, 0.14, 0.16, STAL_C, {bottom: true})
      a.czesc(
        'sruba',
        wspolna('smiglo-bagno', () => {
          const q = new Shape().look({season: 'czysty'})
          q.barrel(0, 0, 0, 0.045, 0.08, CZERN, {sides: 6})
          for (const g of [0, Math.PI])
            q.add(
              turned(
                new Shape()
                  .look({season: 'czysty'})
                  .box(0, 0.03, 0, 0.018, 0.27, 0.06, '#a8703d')
                  .box(0, 0.28, 0, 0.02, 0.035, 0.062, '#f0bf2a'),
                g
              )
            )
          return q
        }),
        x - 0.06,
        y,
        0,
        {axis: 'x', rate: 5}
      )
      // Fotel sternika na podeście, żeby widzieć aligatora
      s.box(-0.12, 0.09, 0, 0.2, 0.22, 0.24, STAL_C, {taper: 0.8})
      fotel(s, -0.12, 0.3, 0, CZERN, 1.1)
      s.box(0.26, 0.09, 0, 0.16, 0.08, 0.46, '#4d6a3c', {top: '#5f7f4a'})
      a.bliski(q => {
        stick(q, [-0.04, 0.31, 0.12], [-0.03, 0.5, 0.1], 0.012, CZERWIEN)
        q.box(0.52, 0.11, 0.18, 0.12, 0.08, 0.09, BIEL, {top: '#2f78b7'})
        q.box(0.55, 0.115, -0.15, 0.3, 0.04, 0.07, '#4f7a3f', {taper: 0.7}).box(0.72, 0.125, -0.15, 0.1, 0.035, 0.05, '#4f7a3f')
        for (const m of [1, -1]) q.box(0.66, 0.155, -0.15 + 0.02 * m, 0.02, 0.02, 0.016, '#f0e68a')
        for (let i = 0; i < 4; i++) q.box(0.44 + i * 0.05, 0.15, -0.15, 0.02, 0.02, 0.02, '#3f6433', {taper: 0.2})
        q.as({season: 'trawa', sway: 0.3}, g => {
          for (let i = 0; i < 5; i++)
            stick(g, [0.7, 0.16, -0.2 + i * 0.1], [0.76, 0.26 + (i % 2) * 0.05, -0.22 + i * 0.11], 0.006, '#8aa84a')
        })
      })
      bandera(a, -0.7, 1.12, 0, 0.18, undefined, 0.24)
      a.miejsce(-0.12, 0.39, 0, {sit: true, trzyma: [[-0.031, 0.475, 0.102]]})
        .miejsce(0.26, 0.175, 0.12, {sit: true})
        .miejsce(0.26, 0.175, -0.12, {sit: true})
    }
  },

  rib: {
    k: {
      l: 1.5,
      w: 0.62,
      draft: 0.08,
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
      a.plywak(
        {
          l: 1.42,
          w: 0.44,
          draft: 0.09,
          plan: [
            [0, 0.9],
            [0.5, 1],
            [0.8, 0.7],
            [1, 0.05]
          ],
          deck: [
            [0, 0.09],
            [1, 0.12]
          ],
          rake: [0, 0.2],
          flare: [0.8, 0.4],
          keel: 0.15,
          hull: '#33343c',
          under: '#33343c',
          wale: '#33343c',
          floor: '#6f747f',
          planks: 1
        },
        -0.02,
        0
      )
      dmuchany(a, 1.5, 0.62, 0.08, color, 0.1, 0.13)
      a.bliski(q => {
        for (const m of [1, -1]) {
          // Odblask i napis, który widać z helikoptera
          for (const x of [-0.5, -0.1, 0.3]) q.barrel(x, 0.1, 0.23 * m, 0.0815, 0.05, '#e8ecef', {sides: 6})
          lina(q, [-0.6, 0.19, 0.25 * m], [0.36, 0.2, 0.25 * m], 0.007, CZERN)
        }
      })
      // Konsola, fotele jak siodła i łuk z radarem
      const top = nadbudowka(a, {
        x0: 0.02,
        x1: 0.2,
        w0: 0.11,
        w1: 0.09,
        y: 0.09,
        h: 0.2,
        front: 0.05,
        color: BIEL,
        okna: {v: [0.62, 0.95], step: 0.2, sciany: [1], lit: 0}
      })
      s.as({gloss: 0.9}, q =>
        q
          .quad([0.14, top, 0.09], [0.14, top, -0.09], [0.08, top + 0.1, -0.08], [0.08, top + 0.1, 0.08], '#7fb0c4')
          .quad([0.14, top, -0.09], [0.14, top, 0.09], [0.08, top + 0.1, 0.08], [0.08, top + 0.1, -0.08], '#5a8ca2')
      )
      for (const x of [-0.12, -0.32])
        s.box(x, 0.09, 0, 0.13, 0.13, 0.12, CZERN, {taper: 0.85, top: '#4d5566'}).box(x - 0.06, 0.2, 0, 0.025, 0.09, 0.11, CZERN)
      for (const m of [1, -1]) stick(s, [-0.56, 0.12, 0.17 * m], [-0.52, 0.5, 0.13 * m], 0.018, STAL)
      s.box(-0.52, 0.49, 0, 0.06, 0.025, 0.3, STAL, {bottom: true})
      radar(a, -0.52, 0.515, 0, 0.12)
      s.as({neon: 1}, q => q.ico(-0.52, 0.55, 0.1, 0.022, '#3a8cff'))
      a.bliski(q => {
        q.barrel(0.02, 0.265, 0, 0.04, 0.012, CZERN, {along: 'x', sides: 7})
        stick(q, [0.02, 0.265, 0], [0.09, 0.25, 0], 0.012, STAL)
        kolo(q, -0.49, 0.36, 0, 0.055)
        q.box(0.42, 0.11, 0, 0.2, 0.05, 0.14, '#f0bf2a', {taper: 0.85})
        q.box(0.42, 0.161, 0, 0.09, 0.003, 0.03, CZERWIEN).box(0.42, 0.162, 0, 0.03, 0.003, 0.09, CZERWIEN)
      })
      for (const z of [0.09, -0.09]) zaburtowy(a, -0.76, 0.16, z, 0.85)
      bandera(a, -0.52, 0.72, -0.12, 0.13, undefined, 0.21)
      a.miejsce(-0.1, 0.22, 0, {sit: true})
        .miejsce(-0.31, 0.22, 0, {sit: true})
        .miejsce(-0.1, 0.19, 0.24, {sit: true})
        .miejsce(-0.1, 0.19, -0.24, {sit: true})
        .miejsce(0.42, 0.16, 0, {sit: true})
    }
  },

  riva: {
    k: {
      l: 1.95,
      w: 0.58,
      draft: 0.08,
      plan: [
        [0, 0.7],
        [0.14, 0.88],
        [0.45, 1],
        [0.7, 0.84],
        [0.88, 0.46],
        [1, 0.03]
      ],
      deck: [
        [0, 0.17],
        [0.24, 0.175],
        [0.24, 0.06],
        [0.58, 0.06],
        [0.58, 0.2],
        [1, 0.22]
      ],
      sheer: [
        [0, 0.175],
        [0.24, 0.18],
        [0.58, 0.205],
        [1, 0.225]
      ],
      rake: [-0.07, 0.24],
      flare: [0.84, 0.42],
      keel: 0.2,
      under: '#2f7f7a',
      wale: '#b0683a',
      rail: '#dfe3e6',
      floor: '#9a5a30',
      planks: 5,
      thick: 0.016,
      gloss: 0.95
    },
    rys(a) {
      const {s, color} = a
      s.as({gloss: 0.9}, () => a.kadlub())
      a.pas(0.01, 0.99, 0.035, 0.05, BIEL, {n: 6})
      a.napis('RYWA', 0.22, 0.11, 0.06, MOSIADZ)
      s.as({gloss: 0.9}, q => {
        // Jasne listwy na mahoniowym pokładzie
        for (const z of [-0.09, 0, 0.09])
          q.box(a.x(0.8), 0.206 + (z ? 0 : 0.004), z * 0.6, 0.62, 0.006, 0.012, '#e8d0a0').box(
            a.x(0.12),
            0.173,
            z * 1.6,
            0.4,
            0.006,
            0.014,
            '#e8d0a0'
          )
        q.box(a.x(0.12), 0.172, 0, 0.3, 0.02, 0.36, shade(color, 1.15), {taper: 0.94})
      })
      wiatrochron(s, a.x(0.66), 0.2, 0.22, 0.12, 0.1, 0.2)
      for (const z of [0.12, -0.12])
        s.box(a.x(0.44), 0.06, z, 0.16, 0.07, 0.2, BIEL, {top: '#4fb0a4'}).box(a.x(0.4), 0.1, z, 0.04, 0.13, 0.2, '#4fb0a4', {top: BIEL})
      s.box(a.x(0.29), 0.06, 0, 0.16, 0.08, 0.44, BIEL, {top: '#4fb0a4'}).box(a.x(0.255), 0.12, 0, 0.04, 0.1, 0.46, '#4fb0a4', {top: BIEL})
      a.bliski(q => {
        q.as({gloss: 1}, g => {
          for (const m of [1, -1]) {
            g.box(a.x(0.12), 0.18, 0.17 * m, 0.12, 0.024, 0.035, '#dfe3e6', {taper: 0.7})
            stick(g, [a.x(0.02), 0.185, 0.15 * m], [a.x(0.1), 0.185, 0.2 * m], 0.008, '#dfe3e6')
          }
          g.lathe(
            a.x(0.96),
            0.22,
            0,
            [
              [0.02, 0],
              [0.025, 0.015],
              [0, 0.045]
            ],
            '#dfe3e6',
            6
          )
          g.box(a.x(0.74), 0.206, 0, 0.05, 0.03, 0.04, '#dfe3e6', {taper: 0.6})
        })
        q.barrel(a.x(0.505), 0.18, 0.12, 0.04, 0.014, BIEL, {sides: 8, cap: '#4fb0a4'})
        stick(q, [a.x(0.505), 0.18, 0.12], [a.x(0.59), 0.16, 0.12], 0.01, STAL)
        // Okulary zostały na desce, bo nie zmieściły się na nosie
        for (const m of [1, -1]) q.box(a.x(0.6), 0.2, -0.12 + 0.024 * m, 0.012, 0.026, 0.04, CZERN)
        q.box(a.x(0.29), 0.142, -0.1, 0.14, 0.01, 0.12, '#f0bf2a', {taper: 0.9})
      })
      bandera(a, a.x(0.0), 0.42, 0, 0.18, ['#2f8a5c', BIEL, CZERWIEN], 0.25)
      pozycyjne(a, a.x(0.9), 0.212, 0.12, 0.013)
      for (const m of [1, -1]) sruba(a, a.x(0.03), -0.06, 0.1 * m, 0.05)
      a.miejsce(a.x(0.44), 0.13, 0.12, {sit: true})
        .miejsce(a.x(0.44), 0.13, -0.12, {sit: true})
        .miejsce(a.x(0.3), 0.14, 0.12, {sit: true})
        .miejsce(a.x(0.3), 0.14, -0.12, {sit: true})
    }
  },

  poduszkowiec: {
    k: {
      l: 2.3,
      w: 1.32,
      draft: 0.03,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.24],
        [1, 0.24]
      ]
    },
    rys(a) {
      const {s, color} = a
      const cut = [0.4, 0.34] as const
      const low = rzut(-1.12, 1.12, 0.62, 0.62, cut, [0.2, 0.16])
      const mid = rzut(-1.16, 1.16, 0.67, 0.67, cut, [0.2, 0.16])
      const high = rzut(-1.02, 1.0, 0.54, 0.54, cut, [0.2, 0.16])
      graniak(s, low, mid, -0.03, 0.1, i => (i % 2 ? '#2b2c33' : '#33343c'), null)
      graniak(s, mid, high, 0.1, 0.24, i => (i % 2 ? '#33343c' : '#3d3f48'), '#8d97a5')
      a.bliski(q => {
        // Falbanka jak na jaśku od babci
        const edges = mid.map((p, i) => [p, mid[(i + 1) % mid.length]!] as const)
        for (const [p, r] of edges) {
          const n = Math.max(2, Math.round(Math.hypot(r[0] - p[0], r[1] - p[1]) / 0.11))
          for (let i = 0; i < n; i++) {
            const at = (t: number, k: number, y: number): Vec => [(p[0] + (r[0] - p[0]) * t) * k, y, (p[1] + (r[1] - p[1]) * t) * k]
            const [t0, t1] = [(i + 0.08) / n, (i + 0.92) / n]
            q.tri(at(t0, 1.012, 0.1), at((t0 + t1) / 2, 1.012, -0.02), at(t1, 1.012, 0.1), i % 2 ? '#e8e4da' : '#d2ccc0')
          }
        }
      })
      const top = nadbudowka(a, {
        x0: -0.5,
        x1: 0.78,
        w0: 0.38,
        w1: 0.32,
        y: 0.24,
        h: 0.34,
        front: 0.24,
        side: 0.05,
        cut: [0.22, 0.12],
        color: BIEL,
        roof: color,
        over: 0.02,
        okna: [{v: [0.42, 0.84], step: 0.16, gap: 0.05, color: SZYBA, lit: 0.9}]
      })
      a.bliski(q => {
        for (const m of [1, -1]) {
          const z = 0.386 * m
          const v = [
            [-0.48, 0.3, z],
            [0.4, 0.3, z * 0.95],
            [0.4, 0.345, z * 0.94],
            [-0.48, 0.345, z * 0.99]
          ] as [Vec, Vec, Vec, Vec]
          if (m > 0) q.quad(v[0], v[1], v[2], v[3], color)
          else q.quad(v[1], v[0], v[3], v[2], color)
        }
        q.box(0.1, 0.24, 0.39, 0.16, 0.26, 0.012, STAL)
      })
      // Dwa wiatraki w obręczach i stateczniki
      for (const m of [1, -1]) {
        const [x, y, z, r] = [-0.84, 0.52, 0.3 * m, 0.24]
        const n = a.far ? 7 : 11
        s.box(x, 0.24, z, 0.16, 0.08, 0.12, STAL_C)
        for (let i = 0; i < n; i++) {
          const at = (k: number, dx: number, q: number): Vec => [
            x + dx,
            y + Math.cos((k / n) * Math.PI * 2) * q,
            z + Math.sin((k / n) * Math.PI * 2) * q
          ]
          s.quad(at(i, -0.08, r), at(i, 0.08, r), at(i + 1, 0.08, r), at(i + 1, -0.08, r), color)
          s.quad(at(i + 1, -0.08, r * 0.93), at(i + 1, 0.08, r * 0.93), at(i, 0.08, r * 0.93), at(i, -0.08, r * 0.93), shade(color, 0.7))
          for (const dx of [0.08, -0.08]) {
            const v = [at(i, dx, r), at(i, dx, r * 0.93), at(i + 1, dx, r * 0.93), at(i + 1, dx, r)] as const
            if (dx > 0) s.quad(v[0], v[1], v[2], v[3], BIEL)
            else s.quad(v[3], v[2], v[1], v[0], BIEL)
          }
        }
        a.czesc(
          'sruba',
          wspolna('smiglo-jasiek', () => {
            const q = new Shape().look({season: 'czysty'}).barrel(0, 0, 0, 0.04, 0.1, STAL_C, {sides: 6})
            for (let i = 0; i < 4; i++)
              q.add(turned(new Shape().look({season: 'czysty'}).box(0, 0.03, 0, 0.014, 0.18, 0.05, '#e8ecef'), (i / 4) * Math.PI * 2))
            return q
          }),
          x,
          y,
          z,
          {axis: 'x', rate: 4}
        )
        s.box(x - 0.17, 0.3, z, 0.1, 0.46, 0.016, BIEL).box(x - 0.17, 0.66, z, 0.1, 0.06, 0.018, color)
      }
      s.box(-1.01, 0.76, 0, 0.1, 0.02, 0.8, BIEL, {bottom: true})
      radar(a, 0.2, top + 0.09, 0, 0.18)
      s.box(0.2, top, 0, 0.05, 0.1, 0.05, BIEL)
      kopula(s, -0.1, top, 0.14, 0.05)
      a.bliski(q => {
        reling(
          q,
          [
            [0.92, 0.24, 0.24],
            [0.62, 0.24, 0.5],
            [-0.7, 0.24, 0.52]
          ],
          0.13,
          BIEL,
          {step: 0.24, r: 0.005}
        )
        reling(
          q,
          [
            [0.92, 0.24, -0.24],
            [0.62, 0.24, -0.5],
            [-0.7, 0.24, -0.52]
          ],
          0.13,
          BIEL,
          {step: 0.24, r: 0.005}
        )
        kolo(q, -0.3, 0.42, 0.395, 0.055)
        lampka(q, 0.5, top + 0.03, 0.1, 0.024)
        lampka(q, 0.5, top + 0.03, -0.1, 0.024)
      })
      bandera(a, -1.01, 1.02, 0, 0.2, undefined, 0.26)
      pozycyjne(a, 0.5, 0.52, 0.33, 0.018)
      a.miejsce(0.86, 0.24, 0)
        .miejsce(0.7, 0.24, 0.42)
        .miejsce(0.7, 0.24, -0.42)
        .miejsce(-0.2, top, 0, {sit: true})
        .miejsce(-0.62, 0.24, 0.12)
        .miejsce(-0.62, 0.24, -0.12)
    }
  },

  cygaretka: {
    k: {
      l: 2.45,
      w: 0.56,
      draft: 0.08,
      plan: [
        [0, 0.92],
        [0.3, 1],
        [0.5, 0.9],
        [0.75, 0.55],
        [0.92, 0.2],
        [1, 0.02]
      ],
      deck: [
        [0, 0.15],
        [0.08, 0.16],
        [0.18, 0.17],
        [0.18, 0.06],
        [0.4, 0.06],
        [0.4, 0.21],
        [0.7, 0.23],
        [1, 0.2]
      ],
      sheer: [
        [0, 0.155],
        [0.18, 0.175],
        [0.4, 0.215],
        [0.7, 0.232],
        [1, 0.202]
      ],
      rake: [0, 0.34],
      flare: [0.8, 0.4],
      keel: 0.12,
      under: BIEL,
      wale: BIEL,
      floor: 'kadlub',
      rail: BIEL,
      planks: 2,
      thick: 0.02,
      gloss: 0.95
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      // Płomienie na burtach, bo szybko to jeszcze nie wszystko
      a.bliski(q => {
        for (let i = 0; i < 7; i++) {
          const f = 0.42 + i * 0.065
          for (const m of [1, -1]) {
            const at = (df: number, y: number): Vec => {
              const p = a.skin(f + df, y, 0.007)
              return [p[0], p[1], p[2] * m]
            }
            const v = [at(0.05, 0.05), at(-0.07, 0.09 + (i % 2) * 0.03), at(0.05, 0.12)] as const
            q.tri(v[0], m > 0 ? v[2] : v[1], m > 0 ? v[1] : v[2], i % 2 ? '#f0bf2a' : '#f07a2a')
          }
        }
        a.pas(0.02, 0.32, 0.07, 0.11, '#f0bf2a', {n: 2})
      })
      const maska = rzut(a.x(0.42), a.x(0.9), 0.12, 0.1, [0.5, 0.09])
      graniak(s, maska, rzut(a.x(0.44), a.x(0.84), 0.07, 0.06, [0.4, 0.05]), 0.205, 0.265, BIEL, BIEL)
      wiatrochron(s, a.x(0.45), 0.215, 0.2, 0.09, 0.12, 0.14)
      for (const z of [0.12, -0.12])
        s.box(a.x(0.31), 0.06, z, 0.13, 0.1, 0.17, BIEL, {top: color}).box(a.x(0.28), 0.1, z, 0.05, 0.16, 0.17, color, {
          top: BIEL,
          taper: 0.85
        })
      s.box(a.x(0.215), 0.06, 0, 0.1, 0.09, 0.44, BIEL, {top: color})
      a.bliski(q => {
        // Cztery silniki, z czego jeden do robienia hałasu
        for (const z of [-0.12, 0.12]) q.box(a.x(0.1), 0.165, z, 0.2, 0.05, 0.16, CZERN, {taper: 0.85})
        for (const z of [-0.17, -0.1, 0.1, 0.17]) q.barrel(a.x(0) - 0.03, 0.09, z, 0.022, 0.09, '#dfe3e6', {sides: 6, cap: CZERN})
        q.barrel(a.x(0.36), 0.2, 0.12, 0.035, 0.012, CZERN, {sides: 7})
        stick(q, [a.x(0.36), 0.2, 0.12], [a.x(0.41), 0.18, 0.12], 0.01, STAL)
        q.as({gloss: 1}, g => g.box(a.x(0.96), 0.205, 0, 0.06, 0.02, 0.03, '#dfe3e6'))
      })
      // Spojler, na którym da się suszyć ręczniki
      for (const m of [1, -1]) beam(s, [a.x(0.12), 0.16, 0.2 * m], [a.x(0.05), 0.42, 0.22 * m], 0.02, 0.08, BIEL, {caps: true})
      s.box(a.x(0.05), 0.41, 0, 0.16, 0.022, 0.52, color, {bottom: true})
      for (const m of [1, -1]) sruba(a, a.x(0) - 0.08, -0.04, 0.11 * m, 0.06, 4)
      pozycyjne(a, a.x(0.86), 0.215, 0.12, 0.013)
      a.miejsce(a.x(0.31), 0.16, 0.12, {sit: true}).miejsce(a.x(0.31), 0.16, -0.12, {sit: true}).miejsce(a.x(0.22), 0.15, 0, {sit: true})
    }
  }
}
