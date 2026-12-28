import {Shape, shade, type Vec} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import {Lodz, type Kadlub, type ProjektStatku} from './lodz.ts'
import {wiatrochron, zaburtowy} from './motor.ts'
import {
  bandera,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_J,
  fotel,
  graniak,
  kolo,
  komin,
  kopula,
  kotwica,
  lampka,
  lezak,
  lina,
  MOSIADZ,
  nadbudowka,
  odbijacze,
  plyta,
  POMARANCZ,
  pozycyjne,
  radar,
  reling,
  relingBurt,
  rzut,
  sruba,
  STAL,
  STAL_C,
  ster,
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

/** Helikopter na lądowisku; nos w +X */
export function smiglowiec(s: Shape, x: number, y: number, z: number, k: number, color: string, turn = 0): void {
  const q = new Shape().look({season: 'czysty', gloss: 0.7})
  graniak(
    q,
    rzut(-0.16, 0.24, 0.09, 0.09, [0.1, 0.05], [0.06, 0.03]),
    rzut(-0.18, 0.12, 0.075, 0.075, [0.08, 0.04], [0.06, 0.03]),
    0.07,
    0.24,
    color,
    shade(color, 1.1),
    shade(color, 0.7)
  )
  q.quad([0.23, 0.12, 0.045], [0.23, 0.12, -0.045], [0.125, 0.235, -0.038], [0.125, 0.235, 0.038], '#7fb0c4')
  beam(q, [-0.16, 0.19, 0], [-0.56, 0.23, 0], 0.05, 0.06, color, {caps: true, tip: 0.5})
  q.box(-0.55, 0.2, 0, 0.09, 0.15, 0.014, shade(color, 0.8), {taper: 0.6})
  q.cylinder(-0.02, 0.24, 0, 0.025, 0.05, STAL_C, {sides: 5})
  for (const g of [0.4, 0.4 + Math.PI / 2])
    beam(
      q,
      [-0.02 - Math.cos(g) * 0.46, 0.29, -Math.sin(g) * 0.46],
      [-0.02 + Math.cos(g) * 0.46, 0.29, Math.sin(g) * 0.46],
      0.034,
      0.008,
      CZERN,
      {caps: true}
    )
  for (const m of [1, -1]) {
    stick(q, [-0.16, 0.01, 0.1 * m], [0.2, 0.01, 0.1 * m], 0.01, STAL)
    for (const dx of [-0.08, 0.1]) stick(q, [dx, 0.01, 0.1 * m], [dx, 0.08, 0.06 * m], 0.009, STAL)
  }
  s.add(q, x, y, z, turn, k)
}

/** Lądowisko: koło, litera H i światła na krawędzi */
export function ladowisko(a: Lodz, x: number, y: number, r: number, color = '#5a6470', znak = '#f0bf2a'): void {
  const n = a.far ? 8 : 12
  a.s.cylinder(x, y, 0, r, 0.018, shade(color, 0.8), {sides: n, top: color})
  a.bliski(q => {
    for (let i = 0; i < n; i++) {
      const at = (k: number, d: number): Vec => [x + Math.cos((k / n) * Math.PI * 2) * d, y + 0.02, -Math.sin((k / n) * Math.PI * 2) * d]
      q.quad(at(i, r * 0.74), at(i, r * 0.82), at(i + 1, r * 0.82), at(i + 1, r * 0.74), znak)
      if (i % 3 === 0) lampka(q, at(i, r * 0.94)[0], y + 0.025, at(i, r * 0.94)[2], 0.014, '#7fe0a0')
    }
    for (const m of [1, -1]) q.box(x, y + 0.017, r * 0.24 * m, r * 0.8, 0.004, r * 0.13, BIEL)
    q.box(x, y + 0.017, 0, r * 0.13, 0.004, r * 0.4, BIEL)
  })
}

/** Basen na pokładzie: woda, obrzeże i drabinka */
export function basen(s: Shape, x: number, y: number, z: number, l: number, w: number, rim = BIEL): void {
  s.box(x, y, z, l, 0.045, w, rim)
  s.as({gloss: 1}, q => q.box(x, y + 0.04, z, l - 0.07, 0.008, w - 0.07, '#4fc3d9'))
}

/** Stół z leżakami i kieliszkami, które nigdy się nie przewracają */
function salonik(s: Shape, x: number, y: number, z: number, color: string): void {
  s.box(x - 0.16, y, z, 0.1, 0.07, 0.36, BIEL, {top: color}).box(x - 0.2, y + 0.06, z, 0.035, 0.07, 0.36, color)
  s.cylinder(x + 0.02, y, z, 0.07, 0.07, DREWNO_J, {sides: 7, r2: 0.09})
  for (const k of [-0.03, 0.03]) s.cylinder(x + 0.02 + k, y + 0.07, z + k, 0.012, 0.035, '#e8d48a', {sides: 5, r2: 0.017})
}

/** Skośne żebro nadbudówki, po którym poznaje się drogie jachty */
function zebro(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, w: number, color: string): void {
  for (const m of [1, -1]) {
    const v = [
      [x0, y0, z * m],
      [x0 + w, y0, z * m],
      [x1 + w, y1, z * m * 0.97],
      [x1, y1, z * m * 0.97]
    ] as [Vec, Vec, Vec, Vec]
    if (m > 0) s.quad(v[0], v[1], v[2], v[3], color)
    else s.quad(v[1], v[0], v[3], v[2], color)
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
  },

  kabinowka: {
    k: {
      l: 1.8,
      w: 0.66,
      draft: 0.11,
      plan: [
        [0, 0.86],
        [0.2, 0.96],
        [0.5, 1],
        [0.75, 0.82],
        [0.92, 0.4],
        [1, 0.03]
      ],
      deck: [
        [0, 0.1],
        [0.34, 0.1],
        [0.34, 0.19],
        [0.68, 0.22],
        [1, 0.29]
      ],
      sheer: [
        [0, 0.21],
        [0.34, 0.215],
        [0.68, 0.245],
        [1, 0.31]
      ],
      rake: [0, 0.24],
      flare: [0.88, 0.42],
      keel: 0.2,
      under: '#7a2f2a',
      wale: BIEL,
      rail: BIEL,
      floor: TEAK,
      planks: 3,
      gloss: 0.7
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.04, 0.96, [0.06, 0.09], [0.075, 0.108], color === BIEL ? '#2f6f9c' : BIEL, {n: 5})
      a.napis('WEEKENDZIK', 0.3, 0.13, 0.055, color === BIEL ? '#1f3157' : BIEL)
      const top = nadbudowka(a, {
        x0: a.x(0.34),
        x1: a.x(0.76),
        w0: 0.25,
        w1: 0.2,
        y: 0.2,
        h: 0.27,
        front: 0.14,
        side: 0.025,
        cut: [0.14, 0.08],
        color: BIEL,
        roof: BIEL,
        over: 0.02,
        okna: {v: [0.42, 0.86], step: 0.14, gap: 0.03, lit: 0.8}
      })
      // Firanki w grochy i markiza nad kokpitem
      for (const m of [1, -1]) stick(s, [a.x(0.06), 0.21, 0.24 * m], [a.x(0.07), top - 0.01, 0.23 * m], 0.012, '#dfe3e6')
      a.bliski(q => {
        for (let i = 0; i < 5; i++)
          q.box(a.x(0.08) + 0.05 + i * 0.1, top - 0.02, 0, 0.1, 0.014, 0.52, i % 2 ? BIEL : '#2f8a5c', {bottom: true})
        for (const m of [1, -1])
          for (let i = 0; i < 3; i++) q.box(a.x(0.4) + i * 0.16, 0.31, 0.249 * m, 0.045, 0.1, 0.006, i % 2 ? '#f0bf2a' : '#e9dfc4')
        // Pranie na relingu, grill na rufie i krasnal na dachu
        q.box(a.x(0.52), top, 0.1, 0.05, 0.05, 0.04, '#2f78b7', {taper: 0.8})
          .box(a.x(0.52), top + 0.05, 0.1, 0.035, 0.03, 0.035, '#e8b48a')
          .lathe(
            a.x(0.52),
            top + 0.078,
            0.1,
            [
              [0.024, 0],
              [0, 0.06]
            ],
            CZERWIEN,
            5
          )
        q.box(a.x(0.6), top, -0.06, 0.24, 0.025, 0.14, '#6fc3d6', {taper: 0.94})
        q.lathe(
          a.x(0.07),
          0.23,
          -0.18,
          [
            [0.02, 0],
            [0.06, 0.03],
            [0.055, 0.05]
          ],
          [CZERN, '#f07a2a'],
          7
        )
        q.box(a.x(0.2), 0.1, 0.17, 0.26, 0.07, 0.12, BIEL, {top: '#c9574b'})
        q.box(a.x(0.2), 0.1, -0.17, 0.26, 0.07, 0.12, BIEL, {top: '#c9574b'})
        kolo(q, a.x(0.5), 0.3, 0.262, 0.05)
        kolo(q, a.x(0.5), 0.3, -0.262, 0.05, -1)
        ster(q, a.x(0.32), 0.1, 0.12, 0.07)
        for (const [i, c] of ['#c9574b', '#f0bf2a', '#6fc3d6'].entries())
          q.box(a.x(0.72) + i * 0.08, 0.27, 0.262 - i * 0.03, 0.055, 0.07, 0.006, c, {bottom: true})
      })
      relingBurt(a, 0.62, 0.985, 0.11, '#dfe3e6', {n: 4, step: 0.2, dziob: true, r: 0.005})
      odbijacze(a, [0.16, 0.42, 0.62], 'balon', 0.034)
      kotwica(a, 0.93, 0.07, STAL_C)
      zaburtowy(a, a.x(0) - 0.06, 0.17, 0, 1)
      radar(a, a.x(0.44), top + 0.02, 0, 0.12)
      pozycyjne(a, a.x(0.7), 0.29, 0.21, 0.014)
      bandera(a, a.x(0.02), 0.5, 0.22, 0.17, undefined, 0.29)
      a.miejsce(a.x(0.26), 0.1, 0.03)
        .miejsce(a.x(0.15), 0.17, 0.17, {sit: true, angle: -1.57})
        .miejsce(a.x(0.15), 0.17, -0.17, {sit: true, angle: 1.57})
        .miejsce(a.x(0.88), 0.255, 0, {sit: true})
    }
  },

  'dom-lodz': {
    k: {
      l: 2.5,
      w: 1,
      draft: 0.08,
      plan: [
        [0, 1],
        [1, 1]
      ],
      deck: [
        [0, 0.17],
        [1, 0.17]
      ]
    },
    rys(a) {
      const {s, color} = a
      const plywak: Kadlub = {
        l: 2.44,
        w: 0.3,
        draft: 0.09,
        plan: [
          [0, 0.8],
          [0.12, 1],
          [0.86, 1],
          [1, 0.4]
        ],
        deck: [
          [0, 0.12],
          [1, 0.12]
        ],
        rake: [0.06, 0.14],
        flare: [0.9, 0.8],
        keel: 0.5,
        hull: '#7d8790',
        under: '#5f6870',
        floor: '#7d8790',
        planks: 1
      }
      for (const m of [1, -1]) a.plywak(plywak, 0, 0.32 * m)
      plyta(s, rzut(-1.25, 1.25, 0.5, 0.5, [0.1, 0.1], [0.05, 0.05]), 0.12, 0.05, DREWNO, TEAK)
      a.bliski(q => {
        for (let i = 0; i < 11; i++) q.box(-1.1 + i * 0.22, 0.17, 0, 0.012, 0.003, 0.96, shade(TEAK, 0.7))
      })
      // Domek z desek, z prawdziwym dachem i skrzynką na listy
      const sciana = 0.42
      const y1 = nadbudowka(a, {
        x0: -0.72,
        x1: 0.62,
        w0: 0.38,
        y: 0.17,
        h: sciana,
        color,
        okna: {v: [0.36, 0.78], step: 0.2, gap: 0.12, lit: 1}
      })
      a.bliski(q => {
        for (let i = 1; i < 5; i++)
          for (const m of [1, -1]) q.box(-0.05, 0.17 + i * 0.075, 0.381 * m, 1.34, 0.006, 0.004, shade(color, 0.78))
      })
      const [x0, x1, w, h] = [-0.84, 0.92, 0.5, 0.24]
      for (const m of [1, -1]) {
        const v = [
          [x0, y1 - 0.03, w * m],
          [x1, y1 - 0.03, w * m],
          [x1, y1 + h, 0],
          [x0, y1 + h, 0]
        ] as [Vec, Vec, Vec, Vec]
        const n = a.far ? 1 : 4
        for (let i = 0; i < n; i++) {
          const at = (t: number, e: Vec, g: Vec): Vec => [e[0], e[1] + (g[1] - e[1]) * t, e[2] + (g[2] - e[2]) * t]
          const q = [at(i / n, v[0], v[3]), at(i / n, v[1], v[2]), at((i + 1) / n, v[1], v[2]), at((i + 1) / n, v[0], v[3])] as const
          const c = i % 2 ? '#a8452c' : '#b8523a'
          if (m > 0) s.quad(q[0], q[1], q[2], q[3], c).quad(q[1], q[0], q[3], q[2], '#7a3a28')
          else s.quad(q[1], q[0], q[3], q[2], c).quad(q[0], q[1], q[2], q[3], '#7a3a28')
        }
      }
      for (const [x, d] of [
        [-0.72, -1],
        [0.62, 1]
      ] as const) {
        const [p, q, r] = [
          [x, y1, 0.38 * d],
          [x, y1, -0.38 * d],
          [x, y1 + h * 0.86, 0]
        ] as [Vec, Vec, Vec]
        s.tri(p, q, r, shade(color, 1.08))
      }
      s.box(-0.36, y1 + 0.06, 0.18, 0.11, 0.26, 0.11, '#8a4a36', {top: CZERN})
      a.dym(-0.36, y1 + 0.32, 0.18, 0.35)
      for (const m of [1, -1]) stick(s, [0.86, 0.17, 0.42 * m], [0.86, y1 - 0.0, 0.42 * m], 0.018, BIEL)
      a.bliski(q => {
        q.box(0.625, 0.17, 0.1, 0.012, 0.32, 0.16, '#2f6f63').box(0.635, 0.32, 0.05, 0.012, 0.02, 0.02, MOSIADZ)
        for (const m of [1, -1])
          for (const x of [-0.45, -0.05, 0.36]) {
            q.box(x, 0.29, 0.41 * m, 0.2, 0.04, 0.05, DREWNO, {bottom: true})
            q.as({season: 'lisc', sway: 0.15}, g => {
              for (const k of [-0.06, 0, 0.06])
                g.ico(x + k, 0.345, 0.41 * m, 0.028, [['#d8485a', '#f0bf2a', '#ef8fae'][Math.round(k * 16 + 1)]!, '#6fa53c'], {jag: 0.2})
            })
          }
        reling(
          q,
          [
            [0.66, 0.17, 0.48],
            [1.14, 0.17, 0.48],
            [1.23, 0.17, 0.38],
            [1.23, 0.17, 0.1]
          ],
          0.15,
          BIEL,
          {step: 0.12}
        )
        reling(
          q,
          [
            [0.66, 0.17, -0.48],
            [1.14, 0.17, -0.48],
            [1.23, 0.17, -0.38],
            [1.23, 0.17, -0.1]
          ],
          0.15,
          BIEL,
          {step: 0.12}
        )
        // Flamingi, skrzynka na listy i rower, bo do sklepu daleko
        for (const [x, z] of [
          [1.14, 0.4],
          [1.08, -0.42]
        ] as const) {
          stick(q, [x, 0.17, z], [x, 0.27, z], 0.006, STAL_C)
          q.ico(x, 0.295, z, 0.036, '#ef7fa0', {squash: 0.8}).tube(
            [
              [x + 0.03, 0.3, z],
              [x + 0.05, 0.35, z],
              [x + 0.03, 0.38, z]
            ],
            0.01,
            '#ef7fa0',
            {sides: 4}
          )
        }
        stick(q, [0.7, 0.17, 0.44], [0.7, 0.32, 0.44], 0.01, DREWNO)
        q.box(0.7, 0.32, 0.44, 0.08, 0.05, 0.05, CZERWIEN)
        for (const x of [-1.1, -0.92])
          for (let i = 0; i < 8; i++) {
            const at = (k: number): Vec => [
              x + Math.cos((k / 8) * Math.PI * 2) * 0.075,
              0.25 + Math.sin((k / 8) * Math.PI * 2) * 0.075,
              -0.42
            ]
            stick(q, at(i), at(i + 1), 0.007, CZERN)
          }
        stick(q, [-1.1, 0.25, -0.42], [-1.0, 0.34, -0.42], 0.009, '#2f78b7')
        stick(q, [-1.0, 0.34, -0.42], [-0.92, 0.25, -0.42], 0.009, '#2f78b7')
        stick(q, [-0.92, 0.25, -0.42], [-0.94, 0.37, -0.42], 0.009, '#2f78b7')
        stick(q, [-1.02, 0.36, -0.46], [-1.02, 0.36, -0.38], 0.012, CZERN)
        ster(q, 0.78, 0.17, -0.24, 0.09)
        lezak(q, -1.02, 0.17, 0.2, '#f0bf2a', Math.PI, 1.1)
      })
      odbijacze(a, [], 'opona')
      zaburtowy(a, -1.3, 0.2, 0, 1.1)
      bandera(a, -1.2, 0.62, 0.44, 0.2, undefined, 0.45)
      pozycyjne(a, 0.88, y1 - 0.06, 0.44, 0.018)
      a.miejsce(0.66 + 0.02, 0.17, -0.24)
        .miejsce(1.02, 0.17, 0.12)
        .miejsce(1.02, 0.17, -0.16)
        .miejsce(-0.95, 0.225, 0.2, {sit: true, angle: Math.PI})
        .miejsce(-0.98, 0.17, -0.12, {angle: Math.PI})
        .miejsce(0.9, 0.17, 0.3)
    }
  },

  prezes: {
    k: {
      l: 4.9,
      w: 1.08,
      draft: 0.18,
      plan: [
        [0, 0.86],
        [0.1, 0.94],
        [0.45, 1],
        [0.7, 0.88],
        [0.88, 0.5],
        [1, 0.02]
      ],
      deck: [
        [0, 0.09],
        [0.06, 0.09],
        [0.06, 0.27],
        [0.34, 0.27],
        [0.34, 0.42],
        [0.7, 0.44],
        [1, 0.58]
      ],
      sheer: [
        [0, 0.09],
        [0.06, 0.09],
        [0.06, 0.33],
        [0.34, 0.35],
        [0.34, 0.47],
        [0.7, 0.49],
        [1, 0.62]
      ],
      rake: [0, 0.5],
      flare: [0.88, 0.36],
      keel: 0.2,
      under: '#7a2f2a',
      rail: BIEL,
      floor: TEAK,
      planks: 4,
      gloss: 0.9
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const pas = color === BIEL ? '#1f3157' : MOSIADZ
      a.pas(0.08, 0.96, [0.06, 0.1], [0.075, 0.118], pas, {n: 6})
      a.pas(0.42, 0.72, [0.2, 0.22], [0.29, 0.32], '#5b86a0', {n: 5, gap: 0.12, glow: 1, gloss: 0.95})
      a.napis('PAN PREZES', 0.2, 0.19, 0.075, pas)
      const y1 = nadbudowka(a, {
        x0: -1.5,
        x1: 1.35,
        w0: 0.42,
        w1: 0.32,
        y: 0.28,
        h: 0.36,
        front: 0.42,
        side: 0.03,
        cut: [0.4, 0.16],
        color: BIEL,
        roof: TEAK,
        okna: {v: [0.4, 0.86], step: 0.3, gap: 0.02, color: SZYBA_C, lit: 0.85}
      })
      plyta(s, rzut(-2.0, 0.92, 0.45, 0.36, [0.3, 0.14], [0.08, 0.08]), y1 - 0.012, 0.03, BIEL, TEAK)
      const y2 = nadbudowka(a, {
        x0: -1.0,
        x1: 0.78,
        w0: 0.34,
        w1: 0.26,
        y: y1 + 0.018,
        h: 0.29,
        front: 0.36,
        side: 0.03,
        cut: [0.3, 0.14],
        color: BIEL,
        roof: TEAK,
        okna: {v: [0.34, 0.86], step: 0.28, gap: 0.02, color: SZYBA_C, lit: 0.85}
      })
      plyta(s, rzut(-1.45, 0.42, 0.37, 0.28, [0.26, 0.14], [0.08, 0.08]), y2 - 0.012, 0.03, BIEL, TEAK)
      zebro(s, -1.95, -1.55, y1, 0.33, 0.47, 0.2, BIEL)
      zebro(s, -1.42, -1.1, y2, y1, 0.375, 0.16, BIEL)
      // Dach na skośnych nogach, z kopułami wielkości ego
      for (const m of [1, -1]) beam(s, [-0.62, y2, 0.26 * m], [-0.42, y2 + 0.28, 0.24 * m], 0.02, 0.16, BIEL, {caps: true})
      plyta(s, rzut(-0.86, 0.12, 0.28, 0.24, [0.14, 0.1], [0.1, 0.1]), y2 + 0.27, 0.03, BIEL)
      for (const m of [1, -1]) kopula(s, -0.62, y2 + 0.3, 0.14 * m, 0.08)
      s.box(-0.36, y2 + 0.3, 0, 0.05, 0.12, 0.05, BIEL)
      radar(a, -0.36, y2 + 0.42, 0, 0.22)
      a.bliski(q => {
        salonik(q, -1.05, y1 + 0.018, 0, color === BIEL ? '#4d6a8c' : shade(color, 1.1))
        salonik(q, -1.86, 0.27, 0, color === BIEL ? '#4d6a8c' : shade(color, 1.1))
        // Fotel prezesa: obrotowy, skórzany, przykręcony do zebrania
        q.cylinder(-0.92, y2 + 0.018, 0, 0.05, 0.02, STAL, {sides: 7})
        fotel(q, -0.92, y2 + 0.02, 0, '#5a2a22', 1.5)
        q.box(-0.18, y2 + 0.018, 0, 0.1, 0.1, 0.3, BIEL, {taper: 0.85})
        wiatrochron(q, 0.24, y2 + 0.018, 0.2, 0.08, 0.1, 0.1)
        reling(
          q,
          [
            [-0.45, y1 + 0.018, 0.42],
            [-1.94, y1 + 0.018, 0.43],
            [-1.99, y1 + 0.018, 0.36],
            [-1.99, y1 + 0.018, -0.36],
            [-1.94, y1 + 0.018, -0.43],
            [-0.45, y1 + 0.018, -0.42]
          ],
          0.12,
          '#e6eaec',
          {step: 0.24, r: 0.005}
        )
        reling(
          q,
          [
            [-0.75, y2 + 0.018, 0.34],
            [-1.4, y2 + 0.018, 0.35],
            [-1.44, y2 + 0.018, 0.28],
            [-1.44, y2 + 0.018, -0.28],
            [-1.4, y2 + 0.018, -0.35],
            [-0.75, y2 + 0.018, -0.34]
          ],
          0.12,
          '#e6eaec',
          {step: 0.24, r: 0.005}
        )
        // Skuter na rufie i segregator z fakturą za jacht
        q.box(-2.34, 0.09, 0.2, 0.26, 0.05, 0.1, CZERWIEN, {taper: 0.7}).box(-2.36, 0.14, 0.2, 0.14, 0.03, 0.06, CZERN)
        q.box(-1.84, 0.345, 0.03, 0.06, 0.02, 0.05, '#2f78b7')
        kolo(q, -1.62, 0.42, 0.445, 0.05)
        for (const m of [1, -1]) lampka(q, -2.35, 0.2, 0.4 * m, 0.014)
      })
      basen(s, 1.42, 0.455, 0, 0.42, 0.34)
      materace(a, 1.82, 0.5, 2, 0.3, 0.17)
      relingBurt(a, 0.42, 0.99, 0.11, '#e6eaec', {n: 7, step: 0.26, dziob: true, r: 0.005})
      odbijacze(a, [0.14, 0.26, 0.4, 0.54], 'balon', 0.045)
      kotwica(a, 0.94, 0.12, STAL)
      for (const m of [1, -1]) sruba(a, -2.3, -0.12, 0.24 * m, 0.07, 4)
      pozycyjne(a, 0.5, y1 - 0.06, 0.4, 0.022)
      bandera(a, -2.4, 0.62, 0, 0.26, undefined, 0.52)
      a.miejsce(-0.05, y2 + 0.018, 0)
        .miejsce(-0.9, y2 + 0.13, 0, {sit: true})
        .miejsce(-1.21, y1 + 0.09, 0.09, {sit: true})
        .miejsce(-1.21, y1 + 0.09, -0.09, {sit: true})
        .miejsce(-2.02, 0.34, 0.09, {sit: true})
        .miejsce(-2.02, 0.34, -0.09, {sit: true})
        .miejsce(1.84, 0.53, 0.09, {sit: true, angle: Math.PI})
        .miejsce(1.84, 0.53, -0.09, {sit: true, angle: Math.PI})
        .miejsce(-2.32, 0.09, -0.12, {angle: Math.PI})
    }
  },

  trimaran: {
    k: {
      l: 5.4,
      w: 0.76,
      draft: 0.16,
      plan: [
        [0, 0.4],
        [0.2, 0.78],
        [0.42, 1],
        [0.6, 0.86],
        [0.85, 0.3],
        [1, 0.02]
      ],
      deck: [
        [0, 0.22],
        [0.3, 0.3],
        [0.7, 0.36],
        [1, 0.3]
      ],
      rake: [0.1, -0.12],
      flare: [0.56, 0.4],
      keel: 0.2,
      under: '#33343c',
      wale: '#33343c',
      floor: 'kadlub',
      planks: 2,
      gloss: 0.95
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const plywak: Kadlub = {
        l: 2.7,
        w: 0.2,
        draft: 0.1,
        plan: [
          [0, 0.3],
          [0.3, 1],
          [0.6, 0.8],
          [1, 0.03]
        ],
        deck: [
          [0, 0.16],
          [0.4, 0.22],
          [1, 0.16]
        ],
        rake: [0.05, -0.08],
        flare: [0.7, 0.4],
        keel: 0.2,
        under: '#33343c',
        wale: '#33343c',
        floor: 'kadlub',
        planks: 1,
        gloss: 0.95
      }
      for (const m of [1, -1]) a.plywak(plywak, -0.95, 0.94 * m)
      // Skrzydła między kadłubami, wygięte jak u mewy
      const skrzydlo = (
        z0: number,
        z1: number,
        y0: number,
        y1: number,
        front0: number,
        back0: number,
        front1: number,
        back1: number,
        c: string
      ): void => {
        for (const m of [1, -1]) {
          const at = (x: number, y: number, z: number): Vec => [x, y, z * m]
          const top = [at(back0, y0, z0), at(back1, y1, z1), at(front1, y1, z1), at(front0, y0, z0)] as const
          const low = [at(back0, y0 - 0.06, z0), at(back1, y1 - 0.05, z1), at(front1, y1 - 0.05, z1), at(front0, y0 - 0.06, z0)] as const
          const face = (p: Vec, q: Vec, r: Vec, t: Vec, k: string): void => void (m > 0 ? s.quad(p, q, r, t, k) : s.quad(t, r, q, p, k))
          face(top[0], top[1], top[2], top[3], c)
          face(low[3], low[2], low[1], low[0], shade(c, 0.6))
          face(top[3], top[2], low[2], low[3], shade(c, 1.08))
          face(low[0], low[1], top[1], top[0], shade(c, 0.86))
        }
      }
      s.as({gloss: 0.95}, () => {
        skrzydlo(0.22, 0.6, 0.38, 0.46, 0.62, -1.5, 0.05, -1.55, color)
        skrzydlo(0.6, 0.94, 0.46, 0.22, 0.05, -1.55, -0.35, -1.6, shade(color, 0.94))
      })
      const y1 = nadbudowka(a, {
        x0: -1.75,
        x1: 1.35,
        w0: 0.42,
        w1: 0.12,
        y: 0.34,
        h: 0.26,
        front: 0.95,
        back: 0.2,
        side: 0.06,
        cut: [1.2, 0.1],
        tyl: [0.3, 0.14],
        color: color === BIEL ? BIEL : shade(color, 1.06),
        okna: {v: [0.3, 0.82], step: 0.5, gap: 0.015, color: CZERN, lit: 0.7}
      })
      const y2 = nadbudowka(a, {
        x0: -1.35,
        x1: 0.1,
        w0: 0.28,
        w1: 0.16,
        y: y1,
        h: 0.2,
        front: 0.62,
        back: 0.16,
        side: 0.05,
        cut: [0.6, 0.08],
        tyl: [0.2, 0.1],
        color,
        okna: {v: [0.25, 0.85], step: 0.4, gap: 0.012, color: CZERN, lit: 0.7}
      })
      s.as({neon: 0.9}, q => {
        for (const m of [1, -1]) {
          stick(q, [-1.5, 0.466, 0.6 * m], [0.04, 0.466, 0.6 * m], 0.01, '#4fd0ff')
          stick(q, [-2.0, 0.235, 0.94 * m], [-0.4, 0.235, 0.94 * m], 0.008, '#4fd0ff')
        }
      })
      a.bliski(q => {
        q.as({gloss: 1}, g => {
          for (let i = 0; i < 3; i++) for (const m of [1, -1]) g.box(-1.28 + i * 0.34, 0.43, 0.42 * m, 0.3, 0.012, 0.16, '#2a4a80')
        })
        salonik(q, -1.75, 0.33, 0, '#33343c')
        lina(q, [2.5, 0.31, 0.06], [2.5, 0.31, -0.06], 0.01, STAL)
        // Przyszłość też ma mandat za parkowanie
        q.box(1.1, 0.42, 0.1, 0.06, 0.004, 0.09, '#f0bf2a')
        q.box(1.96, 0.34, 0, 0.34, 0.012, 0.12, CZERN)
        reling(
          q,
          [
            [-2.55, 0.24, 0.12],
            [-2.2, 0.27, 0.24]
          ],
          0.12,
          '#33343c',
          {step: 0.18, r: 0.006}
        )
        reling(
          q,
          [
            [-2.55, 0.24, -0.12],
            [-2.2, 0.27, -0.24]
          ],
          0.12,
          '#33343c',
          {step: 0.18, r: 0.006}
        )
      })
      beam(s, [-0.98, y2, 0], [-1.12, y2 + 0.32, 0], 0.03, 0.12, CZERN, {caps: true, tip: 0.6})
      radar(a, -1.12, y2 + 0.33, 0, 0.22, '#33343c')
      kopula(s, -0.7, y2, 0, 0.07)
      pozycyjne(a, -0.4, 0.235, 0.94, 0.02)
      bandera(a, -2.62, 0.56, 0, 0.2, undefined, 0.34)
      a.miejsce(-0.75, y2, 0.13)
        .miejsce(-1.91, 0.4, 0.09, {sit: true})
        .miejsce(-1.91, 0.4, -0.09, {sit: true})
        .miejsce(-2.3, 0.27, 0, {angle: Math.PI})
        .miejsce(1.65, 0.36, 0)
        .miejsce(-0.5, 0.47, 0.62, {sit: true, angle: 1.2})
        .miejsce(-0.5, 0.47, -0.62, {sit: true, angle: -1.2})
        .miejsce(2.1, 0.345, 0, {sit: true})
    }
  },

  sankcja: {
    k: {
      l: 8.6,
      w: 1.5,
      draft: 0.3,
      plan: [
        [0, 0.8],
        [0.1, 0.92],
        [0.4, 1],
        [0.7, 0.92],
        [0.88, 0.54],
        [1, 0.02]
      ],
      deck: [
        [0, 0.14],
        [0.045, 0.14],
        [0.045, 0.48],
        [0.3, 0.48],
        [0.3, 0.66],
        [0.78, 0.68],
        [1, 0.82]
      ],
      sheer: [
        [0, 0.14],
        [0.045, 0.14],
        [0.045, 0.55],
        [0.3, 0.57],
        [0.3, 0.72],
        [0.78, 0.74],
        [1, 0.87]
      ],
      rake: [0, 0.7],
      flare: [0.9, 0.34],
      keel: 0.3,
      under: '#7a2f2a',
      rail: BIEL,
      floor: TEAK,
      planks: 4,
      gloss: 0.95
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.05, 0.96, [0.09, 0.14], [0.11, 0.165], MOSIADZ, {n: 7})
      a.pas(0.36, 0.76, [0.38, 0.4], [0.5, 0.52], '#5b86a0', {n: 9, gap: 0.14, glow: 1, gloss: 0.95})
      a.bulaje(0.12, 0.34, 0.33, 7, 0.032, '#ffe2a0', MOSIADZ)
      a.napis('SANKCJA', 0.13, 0.22, 0.11, MOSIADZ)
      const y1 = nadbudowka(a, {
        x0: -2.9,
        x1: 2.2,
        w0: 0.62,
        w1: 0.46,
        y: 0.5,
        h: 0.4,
        front: 0.5,
        side: 0.03,
        cut: [0.6, 0.24],
        color: BIEL,
        okna: {v: [0.42, 0.88], step: 0.42, gap: 0.03, color: SZYBA_C, lit: 0.8}
      })
      plyta(s, rzut(-3.4, 1.6, 0.67, 0.52, [0.44, 0.22], [0.12, 0.12]), y1 - 0.012, 0.035, BIEL, TEAK)
      const y2 = nadbudowka(a, {
        x0: -2.0,
        x1: 1.35,
        w0: 0.52,
        w1: 0.38,
        y: y1 + 0.022,
        h: 0.34,
        front: 0.44,
        side: 0.03,
        cut: [0.5, 0.2],
        color: BIEL,
        okna: {v: [0.36, 0.88], step: 0.4, gap: 0.03, color: SZYBA_C, lit: 0.8}
      })
      plyta(s, rzut(-2.5, 0.84, 0.55, 0.42, [0.4, 0.2], [0.12, 0.12]), y2 - 0.012, 0.035, BIEL, TEAK)
      const y3 = nadbudowka(a, {
        x0: -1.2,
        x1: 0.62,
        w0: 0.38,
        w1: 0.28,
        y: y2 + 0.022,
        h: 0.28,
        front: 0.34,
        side: 0.03,
        cut: [0.36, 0.16],
        color: BIEL,
        roof: BIEL,
        over: 0.04,
        okna: {v: [0.32, 0.86], step: 0.34, gap: 0.02, color: SZYBA_C, lit: 0.8}
      })
      zebro(s, -3.35, -2.9, y1, 0.57, 0.7, 0.3, BIEL)
      zebro(s, -2.42, -2.05, y2, y1, 0.56, 0.24, BIEL)
      // Maszt jak płetwa rekina i kopuły od podsłuchu
      for (const m of [1, -1]) beam(s, [-0.75, y3, 0.2 * m], [-1.0, y3 + 0.42, 0.1 * m], 0.03, 0.3, BIEL, {caps: true, tip: 0.6})
      s.box(-1.0, y3 + 0.4, 0, 0.22, 0.03, 0.36, BIEL, {bottom: true})
      radar(a, -1.0, y3 + 0.43, 0, 0.3)
      for (const m of [1, -1]) {
        kopula(s, -0.45, y3, 0.22 * m, 0.11)
        kopula(s, -1.42, y2 + 0.022, 0.3 * m, 0.09)
      }
      ladowisko(a, 2.72, 0.74, 0.44)
      smiglowiec(s, 2.72, 0.758, 0, 0.92, color === BIEL ? '#1f3157' : color, 0.25)
      basen(s, -3.28, 0.48, 0, 0.62, 0.7)
      a.bliski(q => {
        for (const z of [-0.45, -0.15, 0.15, 0.45]) lezak(q, -2.86, y1 + 0.024, z, BIEL, Math.PI, 1.3)
        salonik(q, -2.18, y1 + 0.022, 0, '#5a2430')
        salonik(q, -1.85, y2 + 0.022, 0, '#5a2430')
        // Taśma, której nikt nie zrywa, i kartka z sądu
        for (const m of [1, -1]) {
          for (let i = 0; i < 12; i++) {
            const at = (k: number, dy: number): Vec => {
              const p = a.skin(0.52 + k * 0.012, 0.21 + Math.sin(k * 0.55) * 0.06 + dy, 0.012)
              return [p[0], p[1], p[2] * m]
            }
            const c = i % 2 ? CZERWIEN : BIEL
            if (m > 0) q.quad(at(i, 0), at(i + 1, 0), at(i + 1, 0.045), at(i, 0.045), c)
            else q.quad(at(i + 1, 0), at(i, 0), at(i, 0.045), at(i + 1, 0.045), c)
          }
        }
        for (const [dy, c, h] of [
          [0, BIEL, 0.17],
          [0.11, CZERWIEN, 0.03]
        ] as const)
          q.box(-3.965, 0.24 + dy, 0.24, 0.012 + (dy ? 0.004 : 0), h, 0.13, c)
        for (const m of [1, -1]) {
          reling(
            q,
            [
              [-0.9, y1 + 0.022, 0.6 * m],
              [-3.28, y1 + 0.022, 0.65 * m],
              [-3.38, y1 + 0.022, 0.55 * m],
              [-3.38, y1 + 0.022, 0]
            ],
            0.13,
            '#e6eaec',
            {step: 0.32, r: 0.006}
          )
          reling(
            q,
            [
              [-0.7, y2 + 0.022, 0.5 * m],
              [-2.38, y2 + 0.022, 0.53 * m],
              [-2.48, y2 + 0.022, 0.43 * m],
              [-2.48, y2 + 0.022, 0]
            ],
            0.13,
            '#e6eaec',
            {step: 0.32, r: 0.006}
          )
          kolo(q, -2.7, 0.7, 0.632 * m, 0.06, m as 1 | -1)
          for (const x of [-3.7, -3.0]) lampka(q, x, 0.56, 0.68 * m, 0.016)
          // Schody z rufy na pokład
          for (let i = 0; i < 5; i++) q.box(-3.98 + i * 0.05, 0.14 + i * 0.068, 0.5 * m, 0.06, 0.068, 0.24, TEAK)
        }
        q.box(-4.12, 0.14, -0.1, 0.28, 0.05, 0.12, '#f0bf2a', {taper: 0.7}).box(-4.14, 0.19, -0.1, 0.15, 0.03, 0.07, CZERN)
      })
      relingBurt(a, 0.72, 0.99, 0.12, '#e6eaec', {n: 6, step: 0.3, dziob: true, r: 0.006})
      odbijacze(a, [0.12, 0.24, 0.36, 0.5, 0.64], 'balon', 0.06)
      kotwica(a, 0.94, 0.17, STAL)
      for (const m of [1, -1]) sruba(a, -4.0, -0.2, 0.36 * m, 0.11, 4)
      pozycyjne(a, 0.9, y1 - 0.07, 0.53, 0.026)
      bandera(a, -4.24, 0.92, 0, 0.36, undefined, 0.78)
      a.miejsce(0.1, y3 + 0.025, 0)
      for (const z of [-0.45, -0.15, 0.15, 0.45]) a.miejsce(-2.82, y1 + 0.09, z, {sit: true, angle: Math.PI})
      a.miejsce(-2.34, y1 + 0.095, 0.09, {sit: true})
        .miejsce(-2.34, y1 + 0.095, -0.09, {sit: true})
        .miejsce(-2.01, y2 + 0.095, 0.09, {sit: true})
        .miejsce(-2.01, y2 + 0.095, -0.09, {sit: true})
        .miejsce(3.5, 0.78, 0)
        .miejsce(2.1, 0.68, 0.45)
        .miejsce(-4.1, 0.14, 0.2, {angle: Math.PI})
    }
  },

  matrioszka: {
    k: {
      l: 12.8,
      w: 2.1,
      draft: 0.4,
      plan: [
        [0, 0.82],
        [0.08, 0.92],
        [0.35, 1],
        [0.7, 0.94],
        [0.88, 0.55],
        [1, 0.02]
      ],
      deck: [
        [0, 0.03],
        [0.2, 0.03],
        [0.2, 0.72],
        [0.34, 0.72],
        [0.34, 0.94],
        [0.78, 0.96],
        [1, 1.14]
      ],
      sheer: [
        [0, 0.05],
        [0.02, 0.05],
        [0.02, 0.72],
        [0.2, 0.76],
        [0.34, 0.8],
        [0.34, 1.0],
        [0.78, 1.02],
        [1, 1.2]
      ],
      rake: [0, 0.95],
      flare: [0.92, 0.34],
      keel: 0.4,
      under: '#7a2f2a',
      rail: MOSIADZ,
      floor: TEAK,
      planks: 4,
      thick: 0.1,
      gloss: 0.95
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const pas = color === BIEL ? '#1f3157' : MOSIADZ
      a.pas(0.02, 0.97, [0.12, 0.2], [0.145, 0.235], pas, {n: 8})
      for (const y of [0.4, 0.6])
        a.pas(0.36, 0.78, [y, y + 0.03], [y + 0.12, y + 0.15], '#5b86a0', {n: 12, gap: 0.16, glow: 1, gloss: 0.95})
      a.bulaje(0.2, 0.34, 0.4, 6, 0.04, '#ffe2a0', MOSIADZ)
      a.napis('MATRIOSZKA', 0.87, 0.6, 0.13, pas)
      // Dok w rufie: woda, światła i mniejszy jacht, który też ma jacht
      s.as({gloss: 1}, q => q.box(a.x(0.1), 0.028, 0, 2.5, 0.012, 1.56, '#3a9fc4'))
      const maly = new Lodz(
        {
          l: 2.05,
          w: 0.6,
          draft: 0.05,
          plan: [
            [0, 0.86],
            [0.4, 1],
            [0.7, 0.86],
            [0.9, 0.42],
            [1, 0.02]
          ],
          deck: [
            [0, 0.1],
            [0.12, 0.1],
            [0.12, 0.17],
            [1, 0.27]
          ],
          sheer: [
            [0, 0.1],
            [0.12, 0.1],
            [0.12, 0.2],
            [1, 0.29]
          ],
          rake: [0, 0.24],
          flare: [0.86, 0.4],
          under: '#7a2f2a',
          rail: BIEL,
          floor: TEAK,
          planks: 2,
          gloss: 0.95
        },
        color,
        a.far
      )
      maly.kadlub()
      const d1 = nadbudowka(maly, {
        x0: -0.62,
        x1: 0.5,
        w0: 0.22,
        w1: 0.16,
        y: 0.18,
        h: 0.17,
        front: 0.26,
        side: 0.02,
        cut: [0.18, 0.08],
        color: BIEL,
        okna: {v: [0.35, 0.86], step: 0.22, gap: 0.015, color: SZYBA_C, lit: 0.9}
      })
      const d2 = nadbudowka(maly, {
        x0: -0.42,
        x1: 0.18,
        w0: 0.16,
        w1: 0.12,
        y: d1,
        h: 0.12,
        front: 0.16,
        side: 0.02,
        cut: [0.12, 0.06],
        color: BIEL,
        okna: {v: [0.3, 0.86], step: 0.2, gap: 0.012, color: SZYBA_C, lit: 0.9}
      })
      maly.bliski(q => kopula(kopula(q, -0.2, d2, 0.06, 0.035), -0.2, d2, -0.06, 0.035))
      s.add(maly.s, a.x(0.1) - 0.06, 0.035, 0)
      a.bliski(q => {
        // Ponton na rufie małego jachtu. W pontonie pan od podatków.
        const [px, pz] = [a.x(0.0) + 0.24, 0.42]
        const dl = 0.17
        for (const m of [1, -1]) q.barrel(px, 0.08, pz + 0.06 * m, 0.03, dl * 2, '#9aa3ab', {sides: 6})
        q.barrel(px + dl, 0.085, pz, 0.03, 0.14, '#9aa3ab', {along: 'z', sides: 6})
        q.box(px - 0.02, 0.07, pz, 0.08, 0.13, 0.07, '#4d5566', {taper: 0.85})
          .box(px - 0.02, 0.2, pz, 0.06, 0.06, 0.06, '#e8b48a')
          .box(px - 0.02, 0.25, pz, 0.066, 0.016, 0.066, '#5a4326')
        q.box(px + 0.06, 0.1, pz, 0.02, 0.05, 0.08, '#6f4a2c')
        for (const m of [1, -1]) for (let i = 0; i < 5; i++) lampka(q, a.x(0.03 + i * 0.038), 0.56, 0.79 * m, 0.022, '#bfeaff')
        for (const m of [1, -1]) lina(q, [a.x(0.17), 0.3, 0.2 * m], [a.x(0.195), 0.66, 0.6 * m], 0.008)
        for (const m of [1, -1]) q.box(a.x(0.1), 0.6, 0.8 * m, 2.3, 0.02, 0.1, TEAK, {bottom: true})
      })
      const y1 = nadbudowka(a, {
        x0: -3.5,
        x1: 3.0,
        w0: 0.88,
        w1: 0.68,
        y: 0.74,
        h: 0.48,
        front: 0.66,
        side: 0.03,
        cut: [0.8, 0.34],
        color: BIEL,
        okna: {v: [0.52, 0.9], step: 0.5, gap: 0.04, color: SZYBA_C, lit: 0.8}
      })
      plyta(s, rzut(-4.0, 2.3, 0.95, 0.76, [0.6, 0.32], [0.16, 0.16]), y1 - 0.014, 0.04, BIEL, TEAK)
      const y2 = nadbudowka(a, {
        x0: -2.6,
        x1: 2.05,
        w0: 0.76,
        w1: 0.58,
        y: y1 + 0.026,
        h: 0.38,
        front: 0.56,
        side: 0.03,
        cut: [0.7, 0.3],
        color: BIEL,
        okna: {v: [0.36, 0.88], step: 0.46, gap: 0.03, color: SZYBA_C, lit: 0.8}
      })
      plyta(s, rzut(-3.1, 1.4, 0.82, 0.64, [0.54, 0.28], [0.16, 0.16]), y2 - 0.014, 0.04, BIEL, TEAK)
      const y3 = nadbudowka(a, {
        x0: -1.7,
        x1: 1.2,
        w0: 0.6,
        w1: 0.44,
        y: y2 + 0.026,
        h: 0.34,
        front: 0.5,
        side: 0.03,
        cut: [0.6, 0.24],
        color: BIEL,
        okna: {v: [0.34, 0.88], step: 0.42, gap: 0.03, color: SZYBA_C, lit: 0.8}
      })
      plyta(s, rzut(-2.1, 0.62, 0.64, 0.5, [0.46, 0.24], [0.14, 0.14]), y3 - 0.014, 0.04, BIEL, TEAK)
      const y4 = nadbudowka(a, {
        x0: -0.95,
        x1: 0.42,
        w0: 0.42,
        w1: 0.32,
        y: y3 + 0.026,
        h: 0.26,
        front: 0.34,
        side: 0.03,
        cut: [0.4, 0.16],
        color: BIEL,
        roof: BIEL,
        over: 0.04,
        okna: {v: [0.3, 0.86], step: 0.34, gap: 0.02, color: SZYBA_C, lit: 1}
      })
      zebro(s, -3.95, -3.45, y1, 0.78, 0.97, 0.36, BIEL)
      zebro(s, -3.0, -2.6, y2, y1, 0.83, 0.3, BIEL)
      zebro(s, -2.0, -1.65, y3, y2, 0.65, 0.26, BIEL)
      for (const m of [1, -1]) beam(s, [-0.5, y4, 0.24 * m], [-0.82, y4 + 0.5, 0.12 * m], 0.04, 0.36, BIEL, {caps: true, tip: 0.6})
      s.box(-0.82, y4 + 0.48, 0, 0.28, 0.035, 0.46, BIEL, {bottom: true})
      radar(a, -0.82, y4 + 0.515, 0, 0.4)
      for (const m of [1, -1]) kopula(s, -0.08, y4, 0.24 * m, 0.13)
      ladowisko(a, 3.75, 1.02, 0.6)
      smiglowiec(s, 3.75, 1.038, 0, 1.2, color === BIEL ? CZERWIEN : BIEL, -0.2)
      basen(s, -3.2, y1 + 0.02, 0, 0.8, 0.9, MOSIADZ)
      basen(s, -1.76, y3 + 0.02, 0, 0.36, 0.5, MOSIADZ)
      a.bliski(q => {
        for (const z of [-0.6, -0.3, 0, 0.3, 0.6]) lezak(q, -3.75, y1 + 0.028, z, z ? BIEL : CZERWIEN, Math.PI, 1.3)
        for (const z of [-0.3, 0.3]) salonik(q, -2.7, y2 + 0.026, z, '#1f6f63')
        // Pięć matrioszek od największej do najmniejszej
        for (let i = 0; i < 5; i++) {
          const [r, x] = [0.05 - i * 0.007, -2.86 + i * 0.11]
          q.lathe(
            x,
            y2 + 0.026,
            0,
            [
              [r * 0.8, 0],
              [r, r * 0.8],
              [r * 0.72, r * 1.8],
              [r * 0.62, r * 2.5],
              [0, r * 3]
            ],
            [CZERWIEN, '#f0bf2a', '#e8b48a', CZERWIEN],
            7
          )
        }
        for (const m of [1, -1]) {
          reling(
            q,
            [
              [-1.2, y1 + 0.026, 0.9 * m],
              [-3.84, y1 + 0.026, 0.93 * m],
              [-3.98, y1 + 0.026, 0.78 * m],
              [-3.98, y1 + 0.026, 0]
            ],
            0.13,
            '#e6eaec',
            {step: 0.4, r: 0.006}
          )
          reling(
            q,
            [
              [-0.9, y2 + 0.026, 0.77 * m],
              [-2.94, y2 + 0.026, 0.8 * m],
              [-3.08, y2 + 0.026, 0.65 * m],
              [-3.08, y2 + 0.026, 0]
            ],
            0.13,
            '#e6eaec',
            {step: 0.4, r: 0.006}
          )
          reling(
            q,
            [
              [-0.7, y3 + 0.026, 0.6 * m],
              [-1.96, y3 + 0.026, 0.62 * m],
              [-2.08, y3 + 0.026, 0.5 * m],
              [-2.08, y3 + 0.026, 0]
            ],
            0.13,
            '#e6eaec',
            {step: 0.4, r: 0.006}
          )
          kolo(q, -3.2, 0.98, 0.892 * m, 0.07, m as 1 | -1)
          // Szalupy z osobną obsługą
          q.add(lodeczka(), 1.4, 0.97, 0.88 * m, 0)
        }
        for (const z of [-0.22, 0.22]) lampka(q, 5.6, 1.16, z, 0.02)
      })
      komin(a, -1.35, y3 + 0.02, 0.0, 0.1, 0.3, [BIEL, pas], {sides: 7, lean: 0.4, dym: 0})
      relingBurt(a, 0.76, 0.99, 0.13, '#e6eaec', {n: 6, step: 0.36, dziob: true, r: 0.007})
      odbijacze(a, [0.24, 0.36, 0.48, 0.6, 0.72], 'balon', 0.07)
      kotwica(a, 0.94, 0.22, STAL)
      for (const m of [1, -1]) sruba(a, -6.0, -0.28, 0.6 * m, 0.14, 5)
      pozycyjne(a, 1.6, y1 - 0.08, 0.76, 0.03)
      bandera(a, -3.98, y1 + 0.6, 0, 0.42, undefined, 0.58)
      a.miejsce(0.05, y4 + 0.026, 0)
      for (const z of [-0.6, -0.3, 0, 0.3, 0.6]) a.miejsce(-3.71, y1 + 0.095, z, {sit: true, angle: Math.PI})
      a.miejsce(-2.86, y2 + 0.1, 0.3, {sit: true})
        .miejsce(-2.86, y2 + 0.1, -0.3, {sit: true})
        .miejsce(4.9, 1.07, 0)
        .miejsce(5.4, 1.12, 0)
        .miejsce(3.05, 0.965, 0.6)
        .miejsce(3.05, 0.965, -0.6)
        .miejsce(-1.4, y3 + 0.026, 0.4)
        .miejsce(-1.4, y3 + 0.026, -0.4)
    }
  }
}

/** Szalupa jachtowa pod białym daszkiem */
function lodeczka(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.8})
  graniak(
    s,
    rzut(-0.24, 0.24, 0.05, 0.05, [0.1, 0.045], [0.04, 0.02]),
    rzut(-0.28, 0.32, 0.09, 0.09, [0.14, 0.085], [0.04, 0.02]),
    0,
    0.1,
    i => (i % 2 ? shade(BIEL, 0.93) : BIEL),
    DREWNO
  )
  return graniak(
    s,
    rzut(-0.2, 0.18, 0.075, 0.07, [0.08, 0.04]),
    rzut(-0.18, 0.1, 0.06, 0.055, [0.06, 0.03]),
    0.1,
    0.18,
    POMARANCZ,
    shade(POMARANCZ, 1.1)
  )
}
