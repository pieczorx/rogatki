import {Shape, shade, type Vec} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import type {Kadlub, Lodz, ProjektStatku} from './lodz.ts'
import {zaburtowy} from './motor.ts'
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
  graniak,
  grot,
  kolo,
  kotwica,
  lina,
  maszt,
  MOSIADZ,
  nadbudowka,
  odbijacze,
  plyta,
  polery,
  pozycyjne,
  reling,
  relingBurt,
  rejowy,
  rzut,
  skrzynia,
  STAL,
  STAL_C,
  ster,
  SZYBA_C,
  wanty,
  winda,
  wspolna,
  zurawiki
} from './osprzet.ts'

// Żaglówki: bez wiatru stoją i wyglądają, z wiatrem wyprzedzają silnik

/** Żagiel dżonki: wachlarz z bambusowymi listwami */
function wachlarz(a: Lodz, x: number, y: number, h: number, w: number, color: string): void {
  a.czesc(
    'zagiel',
    wspolna(`wachlarz${h}${w}${color}${a.far}`, () => {
      const s = new Shape().look({season: 'czysty', gloss: 0.05})
      const n = a.far ? 3 : 7
      const at = (u: number, v: number): Vec => {
        const long = w * (1 - v * v * 0.28)
        return [w * 0.22 - u * long - v * w * 0.02, v * h + u * v * h * 0.24 + u * 0.02, Math.sin(Math.PI * u) * 0.07 * w]
      }
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < 3; c++) {
          const q = [at(c / 3, r / n), at((c + 1) / 3, r / n), at((c + 1) / 3, (r + 1) / n), at(c / 3, (r + 1) / n)] as const
          const k = shade(color, (r + c) % 2 ? 1 : 0.93)
          s.quad(q[0], q[1], q[2], q[3], k).quad(q[1], q[0], q[3], q[2], shade(k, 0.9))
        }
      }
      if (!a.far)
        for (let r = 0; r <= n; r++) for (let c = 0; c < 3; c++) stick(s, at(c / 3, r / n), at((c + 1) / 3, r / n), 0.014, '#3a2a20')
      return s
    }),
    x,
    y,
    0,
    {swing: 1, belly: true}
  )
}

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
        stick(q, [a.x(0.01), 0.16, 0], [a.x(0.23), 0.18, 0], 0.01, '#8a5a33')
        q.box(a.x(0) - 0.012, -0.1, 0, 0.03, 0.27, 0.016, '#8a5a33')
        q.box(a.x(0.55), 0.052, 0.1, 0.07, 0.06, 0.05, shade('#f07a2a', 1), {taper: 0.8})
        q.cylinder(a.x(0.76), 0.18, 0, 0.012, 0.03, STAL, {sides: 5})
      })
      bandera(a, x, 1.76, 0, 0.13)
      a.miejsce(a.x(0.2), 0.108, 0.06, {sit: true, trzyma: [[a.x(0.225), 0.18, 0]]})
        .miejsce(a.x(0.42), 0.108, -0.08, {sit: true})
        .miejsce(a.x(0.42), 0.108, 0.1, {sit: true})
    }
  },

  deska: {
    k: {
      l: 0.95,
      w: 0.24,
      draft: 0.03,
      plan: [
        [0, 0.6],
        [0.25, 0.9],
        [0.5, 1],
        [0.8, 0.8],
        [0.94, 0.45],
        [1, 0.1]
      ],
      deck: [
        [0, 0.035],
        [0.8, 0.035],
        [1, 0.075]
      ],
      rake: [0.02, 0.06],
      keel: 0.8,
      under: BIEL,
      wale: BIEL,
      floor: 'kadlub',
      planks: 2,
      thick: 0.012,
      gloss: 0.7
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      const x = a.x(0.56)
      s.cylinder(x, 0.035, 0, 0.018, 0.03, CZERN, {sides: 6})
      stick(s, [x, 0.05, 0], [x, 1.02, 0], 0.012, STAL_C)
      // Firanka w kwiaty, na żabkach, z karniszem w roli bomu
      grot(a, x, 0.12, 0.86, 0.44, {color: '#f7f2ea', stripe: a.color, belly: 0.14, bom: MOSIADZ, znak: 'slonce'})
      a.bliski(q => {
        q.box(a.x(0.3), 0.036, 0.04, 0.07, 0.014, 0.05, CZERN).box(a.x(0.42), 0.036, -0.03, 0.07, 0.014, 0.05, CZERN)
        for (let i = 0; i < 3; i++) q.box(a.x(0.36), 0.036, -0.06 + i * 0.06, 0.24, 0.004, 0.012, '#33343c')
        beam(q, [a.x(0.04), 0.02, 0], [a.x(0.0), -0.08, 0], 0.012, 0.05, CZERN, {tip: 0.5})
        q.ico(x, 1.03, 0, 0.022, MOSIADZ)
      })
      a.miejsce(a.x(0.465), 0.036, 0, {
        trzyma: [
          [x - 0.01, 0.2, -0.004],
          [x - 0.01, 0.155, 0.004]
        ]
      })
    }
  },

  optymist: {
    k: {
      l: 0.82,
      w: 0.42,
      draft: 0.06,
      plan: [
        [0, 0.76],
        [0.3, 0.94],
        [0.6, 1],
        [1, 0.6]
      ],
      deck: [
        [0, 0.045],
        [0.72, 0.045],
        [0.72, 0.14],
        [1, 0.17]
      ],
      sheer: [
        [0, 0.13],
        [0.5, 0.125],
        [1, 0.18]
      ],
      rake: [0.04, 0.12],
      flare: [0.84, 0.74],
      keel: 0.7,
      under: BIEL,
      rail: DREWNO,
      floor: '#e9e4d6',
      planks: 2,
      gloss: 0.6
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      const x = a.x(0.78)
      maszt(s, x, 0.14, 0.86, 0.014)
      grot(a, x - 0.01, 0.27, 0.68, 0.56, {peak: 0.42, znak: 'smutek', belly: 0.1})
      a.bliski(q => {
        stick(q, [x - 0.02, 0.5, 0.012], [x - 0.3, 1.0, 0.03], 0.008, DREWNO_J)
        stick(q, [a.x(0.02), 0.14, 0], [a.x(0.36), 0.16, 0.05], 0.009, DREWNO)
        q.box(a.x(0) - 0.01, -0.09, 0, 0.022, 0.22, 0.014, DREWNO)
        q.box(a.x(0.5), 0.045, 0, 0.14, 0.05, 0.02, DREWNO)
        q.box(a.x(0.42), 0.09, 0, 0.07, 0.014, a.half(0.42) * 1.84, DREWNO_J, {bottom: true})
        for (const m of [1, -1]) q.barrel(a.x(0.2), 0.09, 0.15 * m, 0.032, 0.26, '#f07a2a', {sides: 6})
        // Kubek do wylewania wody: najważniejszy przyrząd
        q.cylinder(a.x(0.62), 0.046, -0.1, 0.026, 0.05, CZERWIEN, {sides: 6, r2: 0.032, top: '#33343c'})
      })
      a.miejsce(a.x(0.26), 0.1, 0.06, {sit: true})
    }
  },

  mazury: {
    k: {
      l: 2.1,
      w: 0.72,
      draft: 0.1,
      plan: [
        [0, 0.72],
        [0.15, 0.88],
        [0.4, 1],
        [0.66, 0.86],
        [0.86, 0.46],
        [1, 0.02]
      ],
      deck: [
        [0, 0.22],
        [0.04, 0.22],
        [0.04, 0.09],
        [0.32, 0.09],
        [0.32, 0.22],
        [1, 0.28]
      ],
      sheer: [
        [0, 0.235],
        [0.32, 0.23],
        [1, 0.29]
      ],
      rake: [-0.05, 0.16],
      flare: [0.86, 0.48],
      keel: 0.3,
      under: '#1f3157',
      wale: BIEL,
      rail: BIEL,
      floor: '#d3a567',
      planks: 3,
      gloss: 0.75
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.pas(0.03, 0.95, [0.07, 0.1], [0.085, 0.118], a.color === '#f4f1e8' ? '#2f78b7' : BIEL, {n: 5})
      const top = nadbudowka(a, {
        x0: a.x(0.32),
        x1: a.x(0.82),
        w0: 0.25,
        w1: 0.17,
        y: 0.225,
        h: 0.13,
        front: 0.2,
        side: 0.03,
        cut: [0.2, 0.08],
        color: BIEL,
        okna: {v: [0.3, 0.8], step: 0.18, gap: 0.05, color: SZYBA_C, lit: 0.9, sciany: [0, 4]}
      })
      const x = a.x(0.56)
      maszt(s, x, top, 2.0, 0.02, '#dfe3e6')
      grot(a, x - 0.02, top + 0.16, 1.72, 0.86, {stripe: a.color === '#f4f1e8' ? '#2f78b7' : a.color, znak: 'kotwica'})
      fok(a, a.x(0.985), 0.32, 1.66, 0.62, a.x(0.985) - x - 0.03)
      a.bliski(q => {
        for (const m of [1, -1]) {
          lina(q, [x - 0.04, 0.24, 0.3 * m], [x, top + 1.8, 0], 0.004, STAL)
          q.box(a.x(0.18), 0.09, 0.2 * m, 0.52, 0.07, 0.14, BIEL, {top: '#4d6a8c'})
        }
        lina(q, [a.x(0.02), 0.24, 0], [x, top + 1.98, 0], 0.004, STAL)
        lina(q, [a.x(0.99), 0.3, 0], [x, top + 1.72, 0], 0.004, STAL)
        stick(q, [a.x(0.01), 0.25, 0], [a.x(0.165), 0.24, 0.14], 0.012, DREWNO)
        q.box(a.x(0.32), 0.1, 0, 0.02, 0.24, 0.16, DREWNO)
        // Szuwary zabrane z trzciny i skarpety na relingu
        q.as({season: 'trawa', sway: 0.4}, g => {
          for (let i = 0; i < 6; i++)
            stick(
              g,
              [a.x(0.95) + (i % 3) * 0.03, 0.27, (i - 2.5) * 0.022],
              [a.x(0.95) + (i % 3) * 0.05, 0.46 + (i % 2) * 0.07, (i - 2.5) * 0.04],
              0.007,
              i % 2 ? '#8aa84a' : '#a9b85a'
            )
        })
        for (const [i, c] of ['#c9574b', '#f0bf2a', '#2f78b7'].entries())
          q.box(a.x(0.42) + i * 0.09, 0.4, 0.31 - i * 0.012, 0.05, 0.07, 0.008, c, {bottom: true})
        q.cylinder(a.x(0.24), 0.16, 0.16, 0.02, 0.06, '#8a5a33', {sides: 6, top: MOSIADZ})
        kolo(q, a.x(0.03), 0.34, 0.2, 0.05)
      })
      relingBurt(a, 0.36, 0.96, 0.12, '#dfe3e6', {n: 4, step: 0.3, dziob: true, r: 0.004})
      odbijacze(a, [0.24, 0.5], 'balon', 0.035)
      zaburtowy(a, a.x(0) - 0.05, 0.16, 0.16, 0.8)
      pozycyjne(a, a.x(0.9), 0.27, 0.12, 0.014)
      bandera(a, a.x(0.01), 0.52, -0.2, 0.16, undefined, 0.28)
      a.miejsce(a.x(0.1), 0.16, 0.2, {sit: true, angle: -0.5, trzyma: [[a.x(0.145), 0.241, 0.122]]})
        .miejsce(a.x(0.24), 0.16, 0.2, {sit: true, angle: -1.57})
        .miejsce(a.x(0.14), 0.16, -0.2, {sit: true, angle: 1.57})
        .miejsce(a.x(0.27), 0.16, -0.2, {sit: true, angle: 1.57})
        .miejsce(a.x(0.7), top, 0, {sit: true})
    }
  },

  katamaran: {
    k: {
      l: 3,
      w: 1.6,
      draft: 0.14,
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
      const {s} = a
      const plywak: Kadlub = {
        l: 3,
        w: 0.42,
        draft: 0.14,
        plan: [
          [0, 0.7],
          [0.2, 0.96],
          [0.5, 1],
          [0.8, 0.72],
          [1, 0.05]
        ],
        deck: [
          [0, 0.09],
          [0.06, 0.09],
          [0.06, 0.16],
          [0.12, 0.16],
          [0.12, 0.25],
          [1, 0.3]
        ],
        rake: [0, 0.1],
        flare: [0.72, 0.5],
        keel: 0.2,
        under: '#1f3157',
        wale: BIEL,
        rail: BIEL,
        floor: '#e6e0d0',
        planks: 2,
        gloss: 0.8
      }
      for (const m of [1, -1]) a.plywak(plywak, 0, 0.58 * m)
      // Pomost między kadłubami i siatka z przodu, na której wszyscy leżą
      plyta(s, rzut(-1.12, 0.42, 0.62, 0.62), 0.19, 0.075, BIEL, '#d8b07c')
      a.bliski(q => {
        for (let i = 0; i < 6; i++) stick(q, [0.44 + i * 0.13, 0.265, -0.44], [0.44 + i * 0.13, 0.265, 0.44], 0.005, '#33343c')
        for (let i = 0; i < 7; i++) stick(q, [0.42, 0.265, -0.42 + i * 0.14], [1.12, 0.265, -0.42 + i * 0.14], 0.005, '#33343c')
      })
      stick(s, [1.12, 0.27, -0.52], [1.12, 0.27, 0.52], 0.02, '#dfe3e6')
      const top = nadbudowka(a, {
        x0: -0.52,
        x1: 0.44,
        w0: 0.56,
        w1: 0.44,
        y: 0.26,
        h: 0.24,
        front: 0.3,
        side: 0.04,
        cut: [0.24, 0.2],
        color: BIEL,
        roof: BIEL,
        over: 0.03,
        okna: {v: [0.3, 0.84], step: 0.24, gap: 0.015, color: SZYBA_C, lit: 0.9}
      })
      // Daszek jest wyżej niż kabina, żeby pod nim stanąć
      const daszek = 0.655
      plyta(s, rzut(-1.14, -0.4, 0.54, 0.54, undefined, [0.08, 0.08]), daszek, 0.03, BIEL)
      for (const m of [1, -1]) {
        stick(s, [-1.08, 0.26, 0.5 * m], [-1.06, daszek, 0.48 * m], 0.018, BIEL)
        stick(s, [-0.42, top - 0.02, 0.5 * m], [-0.44, daszek, 0.48 * m], 0.018, BIEL)
      }
      const x = 0.18
      maszt(s, x, top, 2.5, 0.032, '#dfe3e6')
      grot(a, x - 0.03, top + 0.26, 2.1, 1.26, {stripe: a.color === '#f4f1e8' ? '#2fb0a8' : a.color, peak: 0.16, bom: '#dfe3e6'})
      fok(a, 1.12, 0.34, 2.2, 0.98, 1.12 - x - 0.05)
      a.bliski(q => {
        for (const m of [1, -1]) {
          lina(q, [x - 0.2, 0.28, 0.72 * m], [x, top + 2.3, 0], 0.005, STAL)
          lina(q, [1.12, 0.28, 0.4 * m], [x, top + 2.3, 0], 0.005, STAL)
          reling(
            q,
            [
              [-0.4, 0.27, 0.77 * m],
              [0.4, 0.28, 0.77 * m],
              [0.95, 0.29, 0.72 * m],
              [1.4, 0.3, 0.6 * m]
            ],
            0.13,
            '#dfe3e6',
            {step: 0.3, r: 0.004}
          )
          q.box(-0.78, 0.265, 0.38 * m, 0.5, 0.08, 0.2, BIEL, {top: '#3f6f8c'})
        }
        q.box(-0.8, 0.265, 0, 0.26, 0.1, 0.24, DREWNO_J)
        for (const z of [-0.06, 0.05]) q.cylinder(-0.8, 0.365, z, 0.016, 0.05, z > 0 ? '#c4392c' : '#f0bf2a', {sides: 6})
        // Ponton na żurawikach z tyłu
        q.barrel(-1.3, 0.34, 0.12, 0.045, 0.6, '#9aa3ab', {along: 'z', sides: 6}).barrel(-1.2, 0.34, 0.12, 0.045, 0.6, '#9aa3ab', {
          along: 'z',
          sides: 6
        })
        for (const m of [1, -1]) stick(q, [-1.1, 0.27, 0.34 * m], [-1.28, 0.48, 0.34 * m], 0.012, '#dfe3e6')
        ster(q, -0.46, 0.27, 0.42, 0.09, STAL_C)
        q.as({gloss: 0.9}, g => {
          for (const z of [-0.26, 0.02]) g.box(-0.78, daszek + 0.03, z, 0.4, 0.012, 0.24, '#2a4a80')
        })
      })
      bandera(a, -1.12, top + 0.28, -0.4, 0.2, undefined, 0.26)
      pozycyjne(a, 1.3, 0.32, 0.62, 0.016)
      a.miejsce(-0.62, 0.27, 0.42)
        .miejsce(-0.78, 0.345, -0.38, {sit: true, angle: 1.57})
        .miejsce(-0.95, 0.345, -0.38, {sit: true, angle: 1.57})
        .miejsce(-0.95, 0.345, 0.38, {sit: true, angle: -1.57})
        .miejsce(0.72, 0.27, 0.2, {sit: true})
        .miejsce(0.8, 0.27, -0.2, {sit: true})
    }
  },

  dzonka: {
    k: {
      l: 3.1,
      w: 0.96,
      draft: 0.16,
      plan: [
        [0, 0.66],
        [0.15, 0.86],
        [0.45, 1],
        [0.75, 0.86],
        [1, 0.42]
      ],
      deck: [
        [0, 0.52],
        [0.26, 0.46],
        [0.26, 0.24],
        [0.76, 0.22],
        [0.76, 0.34],
        [1, 0.46]
      ],
      sheer: [
        [0, 0.62],
        [0.26, 0.54],
        [0.26, 0.36],
        [0.76, 0.32],
        [0.76, 0.4],
        [1, 0.56]
      ],
      rake: [0.32, 0.4],
      flare: [0.84, 0.72],
      keel: 0.6,
      under: '#4a3228',
      wale: '#c4392c',
      rail: '#3a2a20',
      floor: '#b98a55',
      planks: 4,
      gloss: 0.15
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      // Oczy, żeby statek widział drogę do punktu odbioru
      a.bliski(q => {
        for (const m of [1, -1]) {
          const p = a.skin(0.9, 0.26, 0.008)
          for (const [r, c, out] of [
            [0.075, BIEL, 0],
            [0.042, CZERN, 0.006],
            [0.014, BIEL, 0.012]
          ] as const) {
            const n = 8
            const at = (k: number): Vec => {
              const g = (k / n) * Math.PI * 2
              const w = a.skin(0.9 + (Math.cos(g) * r) / a.k.l, 0.26 + Math.sin(g) * r, 0.008 + out)
              return [w[0], w[1], w[2] * m]
            }
            for (let k = 0; k < n; k++) q.tri([p[0], p[1], (p[2] + out) * m], at(m > 0 ? k : k + 1), at(m > 0 ? k + 1 : k), c)
          }
        }
      })
      nadbudowka(a, {
        x0: a.x(0.04),
        x1: a.x(0.24),
        w0: 0.28,
        y: 0.5,
        h: 0.3,
        color: '#9a5a38',
        okna: {v: [0.35, 0.75], step: 0.1, lit: 1, color: '#ffd98a'}
      })
      // Dach z wywiniętymi rogami
      const r = 0.8
      const cx = a.x(0.14)
      for (const m of [1, -1]) {
        const [p, q, t, u] = [
          [cx - 0.46, r + 0.06, 0.4 * m],
          [cx + 0.46, r + 0.06, 0.4 * m],
          [cx + 0.3, r + 0.2, 0],
          [cx - 0.3, r + 0.2, 0]
        ] as [Vec, Vec, Vec, Vec]
        const [f, g] = [
          [cx - 0.32, r, 0.36 * m],
          [cx + 0.32, r, 0.36 * m]
        ] as [Vec, Vec]
        for (const k of [
          [p, f, u],
          [f, g, t],
          [f, t, u],
          [g, q, t]
        ] as [Vec, Vec, Vec][])
          s.tri(k[0], k[1], k[2], '#2f6f5f').tri(k[0], k[2], k[1], '#245648')
        for (const [e, h] of [
          [p, u],
          [q, t]
        ] as const)
          s.tri(e, h, [e[0] > cx ? cx + 0.3 : cx - 0.3, r, 0], '#2f6f5f').tri(e, [e[0] > cx ? cx + 0.3 : cx - 0.3, r, 0], h, '#2f6f5f')
      }
      for (const [x, h, top] of [
        [a.x(0.52), 2.0, 0.24],
        [a.x(0.88), 1.25, 0.4],
        [a.x(0.08), 1.2, 0.9]
      ] as const)
        maszt(s, x, top, h, 0.03, '#7a5236')
      wachlarz(a, a.x(0.52), 0.55, 1.5, 1.3, '#c4502f')
      wachlarz(a, a.x(0.88), 0.72, 0.86, 0.7, '#c4502f')
      wachlarz(a, a.x(0.08), 1.14, 0.78, 0.62, '#c4502f')
      a.bliski(q => {
        // Paczki. Jedna z nich miała być telefonem.
        for (const [i, [x, y, z, w]] of (
          [
            [-0.35, 0.24, 0.24, 0.17],
            [-0.36, 0.38, 0.22, 0.12],
            [-0.18, 0.24, 0.28, 0.13],
            [-0.3, 0.24, -0.26, 0.2],
            [0.42, 0.23, 0.22, 0.15],
            [0.55, 0.23, 0.28, 0.1],
            [0.44, 0.23, -0.24, 0.18],
            [0.46, 0.38, -0.26, 0.11]
          ] as const
        ).entries()) {
          q.box(x, y, z, w, w * 0.8, w * 0.9, i % 2 ? '#c98f54' : '#d9a468')
          q.box(x, y + 0.001, z, w * 0.2, w * 0.805, w * 0.91, '#e9dfc4')
        }
        for (const m of [1, -1]) {
          for (const x of [a.x(0.02), a.x(0.24)])
            q.as({neon: 0.8}, g =>
              g.lathe(
                x,
                0.66,
                0.34 * m,
                [
                  [0.02, 0],
                  [0.045, 0.03],
                  [0.045, 0.07],
                  [0.02, 0.1]
                ],
                '#e8452c',
                6
              )
            )
          stick(q, [a.x(0.52), 0.24, 0.02 * m], [a.x(0.5), 0.36, 0.44 * m], 0.008, DREWNO_C)
          lina(q, [a.x(0.46), 0.34, 0.45 * m], [a.x(0.52), 2.1, 0], 0.005, '#4a3a2c')
        }
        stick(q, [a.x(0.03), 0.6, 0], [a.x(0.12), 0.72, 0.3], 0.014, DREWNO)
        beczka(q, a.x(0.7), 0.23, 0.05, 0.05)
      })
      bandera(a, a.x(0.52), 2.24, 0, 0.3, ['#f0bf2a', '#c4392c'])
      a.miejsce(a.x(0.3), 0.24, 0)
        .miejsce(a.x(0.6), 0.23, -0.02)
        .miejsce(a.x(0.7), 0.23, -0.2)
        .miejsce(a.x(0.84), 0.38, 0.12)
        .miejsce(a.x(0.4), 0.24, -0.02)
    }
  },

  regatowy: {
    k: {
      l: 3.7,
      w: 1.0,
      draft: 0.1,
      plan: [
        [0, 0.88],
        [0.25, 1],
        [0.5, 0.96],
        [0.74, 0.64],
        [0.9, 0.28],
        [1, 0.03]
      ],
      deck: [
        [0, 0.17],
        [0.34, 0.17],
        [0.34, 0.25],
        [0.7, 0.28],
        [1, 0.33]
      ],
      sheer: [
        [0, 0.24],
        [0.34, 0.255],
        [0.7, 0.285],
        [1, 0.335]
      ],
      rake: [-0.03, 0.03],
      flare: [0.8, 0.5],
      keel: 0.5,
      under: '#26262e',
      floor: '#4d5566',
      rail: CZERN,
      planks: 2,
      gloss: 0.9
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.02, 0.6, 0.03, [0.1, 0.13], BIEL, {n: 3})
      a.napis('WOLWO', 0.62, 0.17, 0.13, BIEL)
      a.napis('OŁSZYN', 0.3, 0.17, 0.1, color === '#26262e' ? CZERWIEN : CZERN)
      const top = nadbudowka(a, {
        x0: a.x(0.34),
        x1: a.x(0.64),
        w0: 0.26,
        w1: 0.16,
        y: 0.25,
        h: 0.12,
        front: 0.36,
        side: 0.04,
        cut: [0.16, 0.1],
        color,
        okna: {v: [0.35, 0.8], step: 0.3, color: CZERN, lit: 0, sciany: [0, 1, 3, 4]}
      })
      const x = a.x(0.56)
      // Kil z balastem i dwa miecze, które wystają z boków jak łokcie w autobusie
      s.box(x, -0.62, 0, 0.24, 0.55, 0.03, CZERN)
      s.as({gloss: 0.7}, q =>
        q.tube(
          [
            [x - 0.34, -0.62, 0],
            [x - 0.1, -0.62, 0],
            [x + 0.22, -0.62, 0],
            [x + 0.32, -0.62, 0]
          ],
          0.055,
          STAL_C,
          {sides: 6, r2: 0.01}
        )
      )
      for (const m of [1, -1]) beam(s, [a.x(0.52), 0.3, 0.3 * m], [a.x(0.52), 0.52, 0.42 * m], 0.02, 0.14, CZERN, {caps: true})
      maszt(s, x, top - 0.05, 3.9, 0.034, CZERN)
      grot(a, x - 0.03, top + 0.16, 3.4, 1.55, {
        color: '#3a3e48',
        stripe: color === '#26262e' ? CZERWIEN : color,
        peak: 0.16,
        bom: CZERN,
        belly: 0.09,
        znak: '#f4f1e8'
      })
      fok(a, a.x(0.98), 0.36, 3.5, 1.5, a.x(0.98) - x - 0.03, '#454a55', 0.14)
      stick(s, [a.x(0.96), 0.32, 0], [a.x(1) + 0.42, 0.4, 0], 0.024, CZERN)
      a.bliski(q => {
        for (const m of [1, -1]) {
          ster(q, a.x(0.12), 0.17, 0.24 * m, 0.1, CZERN)
          lina(q, [x - 0.12, 0.27, 0.44 * m], [x, top + 3.4, 0], 0.005, STAL)
          stick(q, [x, top + 1.3, 0], [x - 0.06, top + 1.32, 0.3 * m], 0.01, CZERN)
          lina(q, [x - 0.06, top + 1.32, 0.3 * m], [x, top + 3.6, 0], 0.004, STAL)
          for (let i = 0; i < 3; i++)
            q.barrel(a.x(0.22), 0.2 + (i % 2) * 0.07, (0.36 - Math.floor(i / 2) * 0.09) * m, 0.036, 0.62, [BIEL, color, '#f0bf2a'][i]!, {
              sides: 6
            })
          q.cylinder(a.x(0.28), 0.17, 0.12 * m, 0.03, 0.1, STAL, {sides: 7, r2: 0.022})
        }
        lina(q, [a.x(0.01), 0.24, 0], [x, top + 3.84, 0], 0.005, STAL)
        lina(q, [a.x(1) + 0.4, 0.4, 0], [x, top + 3.84, 0], 0.005, STAL)
        q.box(a.x(0.29), 0.17, 0, 0.05, 0.16, 0.05, CZERN)
        stick(q, [a.x(0.29), 0.33, -0.09], [a.x(0.29), 0.33, 0.09], 0.014, STAL)
      })
      relingBurt(a, 0.02, 0.97, 0.13, '#dfe3e6', {n: 7, step: 0.4, dziob: true, rufa: true, r: 0.004})
      bandera(a, a.x(0.01), 0.6, 0.3, 0.2, undefined, 0.36)
      a.miejsce(a.x(0.07), 0.17, 0.24)
        .miejsce(a.x(0.07), 0.17, -0.24)
        .miejsce(a.x(0.25), 0.17, 0)
        .miejsce(a.x(0.42), 0.26, 0.38, {angle: 0.6})
        .miejsce(a.x(0.52), 0.27, 0.36, {angle: 0.6})
        .miejsce(a.x(0.84), 0.31, 0)
    }
  },

  szkuner: {
    k: {
      l: 4.8,
      w: 1.02,
      draft: 0.22,
      plan: [
        [0, 0.5],
        [0.1, 0.76],
        [0.35, 1],
        [0.62, 0.96],
        [0.82, 0.62],
        [1, 0.03]
      ],
      deck: [
        [0, 0.36],
        [0.2, 0.3],
        [0.5, 0.25],
        [0.8, 0.31],
        [1, 0.42]
      ],
      sheer: [
        [0, 0.44],
        [0.2, 0.37],
        [0.5, 0.32],
        [0.8, 0.39],
        [1, 0.52]
      ],
      rake: [0.3, 0.42],
      flare: [0.88, 0.42],
      keel: 0.25,
      wale: BIEL,
      rail: '#8a5a33',
      floor: '#c98f54',
      planks: 4,
      gloss: 0.5
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('ZAWIESZA', 0.15, 0.2, 0.09, MOSIADZ)
      const plotno = '#a8563c'
      const [x1, x2] = [a.x(0.66), a.x(0.36)]
      // Bukszpryt z rycerzem, który trzyma się na wszelki wypadek
      beam(s, [a.x(0.94), 0.46, 0], [a.x(1) + 0.86, 0.78, 0], 0.06, 0.06, '#c98f54', {caps: true, tip: 0.6})
      for (const [x, h] of [
        [x1, 2.9],
        [x2, 3.2]
      ] as const)
        maszt(s, x, 0.26, h, 0.042, '#c98f54')
      grot(a, x2 - 0.04, 0.62, 1.66, 1.36, {color: plotno, peak: 0.42, belly: 0.09})
      grot(a, x1 - 0.04, 0.62, 1.55, 1.1, {color: plotno, peak: 0.42, belly: 0.09})
      grot(a, x2 - 0.03, 2.4, 0.82, 0.72, {color: shade(plotno, 1.12), belly: 0.06})
      grot(a, x1 - 0.03, 2.28, 0.72, 0.66, {color: shade(plotno, 1.12), belly: 0.06})
      fok(a, a.x(1) + 0.02, 0.56, 1.6, 0.9, a.x(1) - x1 - 0.06, plotno)
      fok(a, a.x(1) + 0.42, 0.66, 1.9, 0.82, a.x(1) + 0.36 - x1, shade(plotno, 1.12))
      fok(a, a.x(1) + 0.82, 0.8, 2.1, 0.74, a.x(1) + 0.74 - x1, plotno)
      nadbudowka(a, {
        x0: a.x(0.41),
        x1: a.x(0.56),
        w0: 0.2,
        y: 0.26,
        h: 0.15,
        color: '#a8703d',
        roof: BIEL,
        over: 0.02,
        okna: {v: [0.3, 0.75], step: 0.08, gap: 0.06, lit: 1}
      })
      nadbudowka(a, {
        x0: a.x(0.17),
        x1: a.x(0.28),
        w0: 0.19,
        y: 0.3,
        h: 0.17,
        color: '#a8703d',
        roof: BIEL,
        over: 0.02,
        okna: {v: [0.3, 0.75], step: 0.08, gap: 0.06, lit: 1}
      })
      a.bliski(q => {
        const k = a.x(1) + 0.06
        q.box(k, 0.36, 0, 0.09, 0.2, 0.1, STAL, {taper: 0.8})
          .box(k + 0.01, 0.56, 0, 0.08, 0.08, 0.08, STAL)
          .box(k + 0.05, 0.58, 0, 0.01, 0.02, 0.06, CZERN)
        beam(q, [k + 0.03, 0.62, 0], [k - 0.05, 0.72, 0], 0.02, 0.05, CZERWIEN, {tip: 0.3})
        lina(q, [a.x(1) + 0.84, 0.78, 0], [x1, 3.1, 0], 0.006, '#4a3a2c')
        lina(q, [x1, 3.1, 0], [x2, 3.38, 0], 0.006, '#4a3a2c')
        lina(q, [a.x(0.02), 0.46, 0], [x2, 3.38, 0], 0.006, '#4a3a2c')
        lina(q, [a.x(1) + 0.84, 0.76, 0], [a.x(0.985), 0.1, 0], 0.006, '#4a3a2c')
        for (const m of [1, -1]) zurawiki(q, a.x(0.3), 0.33, 0.42 * m, 0.4, m as 1 | -1, 0.2, null, BIEL)
        skrzynia(q, a.x(0.6), 0.27, 0.22, 0.12)
        beczka(q, a.x(0.72), 0.29, 0.2, 0.05)
        beczka(q, a.x(0.72), 0.29, 0.08, 0.05)
        polery(q, a.x(0.86), 0.34, 0.16, 0.016)
        polery(q, a.x(0.86), 0.34, -0.16, 0.016)
      })
      wanty(a, x1, 2.4, 0.64, 0.14, 6)
      wanty(a, x2, 2.6, 0.34, 0.14, 6)
      ster(s, a.x(0.12), 0.32, 0, 0.12)
      winda(s, a.x(0.8), 0.32, 0, 0.05)
      kotwica(a, 0.88, 0.15)
      pozycyjne(a, a.x(0.62), 0.42, 0.44, 0.02)
      bandera(a, a.x(0.005), 0.84, 0, 0.3, undefined, 0.42)
      bandera(a, x2, 3.46, 0, 0.22, [CZERN, CZERN, BIEL])
      a.miejsce(a.x(0.08), 0.34, 0)
        .miejsce(a.x(0.14), 0.32, 0.26)
        .miejsce(a.x(0.48), 0.26, 0.36)
        .miejsce(a.x(0.48), 0.26, -0.36)
        .miejsce(a.x(0.6), 0.27, -0.1)
        .miejsce(a.x(0.7), 0.28, -0.24)
        .miejsce(a.x(0.9), 0.36, 0)
        .miejsce(a.x(0.32), 0.27, 0.1)
    }
  },

  dar: {
    k: {
      l: 9,
      w: 1.34,
      draft: 0.38,
      plan: [
        [0, 0.44],
        [0.07, 0.72],
        [0.25, 0.98],
        [0.6, 1],
        [0.8, 0.74],
        [0.92, 0.36],
        [1, 0.02]
      ],
      deck: [
        [0, 0.68],
        [0.2, 0.62],
        [0.2, 0.46],
        [0.76, 0.46],
        [0.76, 0.64],
        [1, 0.78]
      ],
      sheer: [
        [0, 0.75],
        [0.2, 0.69],
        [0.2, 0.55],
        [0.76, 0.55],
        [0.76, 0.71],
        [1, 0.86]
      ],
      rake: [0.5, 0.62],
      flare: [0.92, 0.42],
      keel: 0.35,
      rail: '#8a5a33',
      floor: '#c98f54',
      planks: 4,
      gloss: 0.6
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const pas = color === '#f4f1e8' ? '#1f5a9c' : BIEL
      a.pas(0.01, 0.99, [0.5, 0.56], [0.53, 0.59], pas, {n: 8})
      a.napis('DAR SPÓŹNIALSKICH', 0.13, 0.4, 0.11, pas)
      a.bulaje(0.24, 0.74, 0.3, 26, 0.022)
      const masts = [
        [a.x(0.76), 4.2],
        [a.x(0.5), 4.4],
        [a.x(0.24), 3.9]
      ] as const
      beam(s, [a.x(0.95), 0.78, 0], [a.x(1) + 1.25, 1.24, 0], 0.09, 0.09, '#c98f54', {caps: true, tip: 0.5})
      for (const [i, [x, h]] of masts.entries()) {
        const base = a.deck(0.76 - i * 0.26)
        s.cylinder(x, base, 0, 0.066, h, '#d9b07a', {sides: 7, r2: 0.03, top: MOSIADZ})
        const k = i === 2 ? 0.88 : 1
        let y = base + h * 0.96
        // Pięć rei od bombramsla po fok; im niżej, tym szersza
        for (const [w, d] of [
          [1.0, 0.5],
          [1.32, 0.62],
          [1.62, 0.64],
          [1.9, 0.7],
          [2.12, 0.86]
        ] as const) {
          if (!(i === 2 && w > 2)) rejowy(a, x + 0.07, y, w * k, d * k, {color: '#f7f3e6', belly: 0.2, low: 1.12, reja: '#d9b07a'})
          y -= (d + 0.055) * k
        }
        wanty(a, x, base + h * 0.72, 0.745 - i * 0.26, 0.2, 8)
      }
      grot(a, a.x(0.24) - 0.06, 1.0, 1.9, 1.5, {color: '#f7f3e6', peak: 0.36, belly: 0.08})
      for (const [i, dx] of [0.3, 0.72, 1.14].entries())
        fok(a, a.x(1) + dx, 0.98 + i * 0.15, 2.2 + i * 0.42, 1.0, a.x(1) + dx - a.x(0.76) - 0.08, '#f7f3e6')
      nadbudowka(a, {
        x0: a.x(0.55),
        x1: a.x(0.7),
        w0: 0.32,
        y: 0.47,
        h: 0.24,
        color: BIEL,
        roof: DREWNO,
        over: 0.04,
        okna: {v: [0.35, 0.75], step: 0.09, gap: 0.08, lit: 0.8}
      })
      nadbudowka(a, {
        x0: a.x(0.3),
        x1: a.x(0.44),
        w0: 0.32,
        y: 0.47,
        h: 0.24,
        color: BIEL,
        roof: DREWNO,
        over: 0.04,
        okna: {v: [0.35, 0.75], step: 0.09, gap: 0.08, lit: 0.8}
      })
      const top = nadbudowka(a, {
        x0: a.x(0.1),
        x1: a.x(0.17),
        w0: 0.3,
        y: 0.62,
        h: 0.26,
        cut: [0.08, 0.08],
        color: BIEL,
        roof: DREWNO,
        over: 0.05,
        okna: {v: [0.4, 0.82], step: 0.1, lit: 1}
      })
      a.bliski(q => {
        for (const x of [a.x(0.35), a.x(0.4), a.x(0.6), a.x(0.65)])
          for (const m of [1, -1] as const) zurawiki(q, x, 0.55, 0.56 * m, 0.42, m, 0.22, BIEL)
        const [f, m, b] = masts
        lina(q, [a.x(1) + 1.24, 1.24, 0], [f[0], 4.8, 0], 0.007, '#4a3a2c')
        lina(q, [f[0], 4.8, 0], [m[0], 4.8, 0], 0.007, '#4a3a2c')
        lina(q, [m[0], 4.8, 0], [b[0], 4.5, 0], 0.007, '#4a3a2c')
        lina(q, [b[0], 4.5, 0], [a.x(0.01), 0.8, 0], 0.007, '#4a3a2c')
        // Kadet, który miał tylko wejść i zejść
        const [cx, cy] = [m[0] + 0.02, 0.46 + 4.4 * 0.96 - 0.56]
        q.box(cx, cy - 0.16, 0.42, 0.06, 0.13, 0.07, '#1f3157')
          .box(cx, cy - 0.04, 0.42, 0.07, 0.07, 0.07, '#c98a4b')
          .box(cx, cy + 0.03, 0.42, 0.08, 0.02, 0.08, BIEL)
        ster(q, a.x(0.085), 0.64, 0, 0.13)
        for (const z of [-0.22, 0.22]) polery(q, a.x(0.86), 0.68, z, 0.022)
        kolo(q, a.x(0.135), 0.78, 0.31, 0.06)
        kolo(q, a.x(0.135), 0.78, -0.31, 0.06, -1)
      })
      relingBurt(a, 0.77, 0.98, 0.1, '#e6e2d6', {n: 4, step: 0.26, dziob: true})
      relingBurt(a, 0.005, 0.195, 0.1, '#e6e2d6', {n: 4, step: 0.26, rufa: true})
      winda(s, a.x(0.88), 0.7, 0, 0.06)
      kotwica(a, 0.92, 0.2)
      pozycyjne(a, a.x(0.74), 0.6, 0.62, 0.028)
      bandera(a, a.x(0.003), 1.3, 0, 0.42, undefined, 0.58)
      bandera(a, a.x(0.5), 4.98, 0, 0.3, [BIEL, CZERWIEN])
      s.box(a.x(0.135), top, 0.12, 0.05, 0.1, 0.05, MOSIADZ)
      graniak(s, rzut(a.x(0.46), a.x(0.53), 0.26, 0.26), rzut(a.x(0.465), a.x(0.525), 0.22, 0.22), 0.46, 0.54, '#8a5a33', '#a8703d')
      a.miejsce(a.x(0.06), 0.66, 0).miejsce(a.x(0.045), 0.67, 0.22).miejsce(a.x(0.18), 0.63, -0.42)
      for (const [f, z] of [
        [0.27, 0.2],
        [0.48, 0.45],
        [0.48, -0.45],
        [0.73, 0.3],
        [0.73, -0.3]
      ] as const)
        a.miejsce(a.x(f), 0.47, z)
      a.miejsce(a.x(0.84), 0.69, 0.1).miejsce(a.x(0.95), 0.76, 0)
    }
  }
}
