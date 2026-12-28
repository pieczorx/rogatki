import {Shape, shade, type Vec} from '../kit.ts'
import {ball} from '../models/bits.ts'
import {yardShape} from '../models/cars.ts'
import {beam, stick} from '../models/tools.ts'
import {basen} from './jacht.ts'
import type {Lodz, ProjektStatku} from './lodz.ts'
import {
  armata,
  bandera,
  beczka,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_C,
  DREWNO_J,
  graniak,
  kolo,
  komin,
  kopula,
  kotwica,
  lampka,
  lezak,
  lina,
  maszt,
  MOSIADZ,
  nadbudowka,
  odbijacze,
  plyta,
  pochyl,
  polery,
  POMARANCZ,
  pozycyjne,
  radar,
  rejowy,
  reling,
  relingBurt,
  rzut,
  sruba,
  STAL,
  STAL_C,
  ster,
  SZYBA,
  SZYBA_C,
  szalupa,
  wanty,
  winda,
  wspolna,
  zurawiki
} from './osprzet.ts'

// Statki, na które kupuje się bilet, a potem stoi w kolejce do bufetu

/** Koło łopatkowe o osi w poprzek statku */
function kolowrot(a: Lodz, x: number, y: number, z: number, r: number, w: number, color: string, rate = 0.7): void {
  a.czesc(
    'kolo',
    wspolna(`kolo${r}${w}${color}`, () => {
      const s = new Shape().look({season: 'czysty'})
      s.barrel(0, 0, 0, r * 0.12, w * 1.1, STAL_C, {along: 'z', sides: 6})
      const n = 10
      for (let i = 0; i < n; i++) {
        const g = (i / n) * Math.PI * 2
        const at = (k: number, z0: number): Vec => [Math.cos(g) * r * k, Math.sin(g) * r * k, z0]
        beam(s, at(0.7, 0), at(1, 0), w * 0.96, 0.016, color, {caps: true})
        for (const m of [1, -1]) {
          stick(s, at(0.1, (w / 2) * m), at(0.98, (w / 2) * m), 0.014, shade(color, 0.8))
          const h = ((i + 1) / n) * Math.PI * 2
          stick(s, at(0.86, (w / 2) * m), [Math.cos(h) * r * 0.86, Math.sin(h) * r * 0.86, (w / 2) * m], 0.014, shade(color, 0.8))
        }
      }
      return s
    }),
    x,
    y,
    z,
    {axis: 'z', rate}
  )
}

/** Piętra kabin z balkonami: ciemne wnęki i jasne balustrady po obu burtach */
function balkony(
  a: Lodz,
  x0: number,
  x1: number,
  w: number,
  y: number,
  floors: number,
  h: number,
  color: string | readonly string[],
  o: {step?: number; lit?: number; ends?: boolean} = {}
): number {
  const {s, far} = a
  const tone = (i: number): string => (typeof color === 'string' ? color : color[i % color.length]!)
  const step = far ? (x1 - x0) / 2 : (o.step ?? 0.15)
  const n = Math.max(1, Math.round((x1 - x0) / step))
  const dx = (x1 - x0) / n
  if (far) {
    graniak(s, rzut(x0, x1, w, w), rzut(x0, x1, w, w), y, y + floors * h, tone(0))
    for (let i = 0; i < floors; i += 2)
      for (const m of [1, -1]) {
        const v = [
          [x0 + 0.05, y + (i + 0.3) * h, (w + 0.008) * m],
          [x1 - 0.05, y + (i + 0.3) * h, (w + 0.008) * m],
          [x1 - 0.05, y + (i + 0.95) * h, (w + 0.008) * m],
          [x0 + 0.05, y + (i + 0.95) * h, (w + 0.008) * m]
        ] as [Vec, Vec, Vec, Vec]
        if (m > 0) s.quad(v[0], v[1], v[2], v[3], SZYBA_C, 1)
        else s.quad(v[1], v[0], v[3], v[2], SZYBA_C, 1)
      }
    return y + floors * h
  }
  for (let i = 0; i < floors; i++) {
    const c = tone(i)
    const [y0, y1] = [y + i * h, y + (i + 1) * h]
    s.box((x0 + x1) / 2, y0, 0, x1 - x0, h, (w - 0.03) * 2, shade(c, 0.94))
    for (const m of [1, -1]) {
      // Balustrada i strop wystają, reszta jest wnęką
      const z = w * m
      const face = (xa: number, xb: number, ya: number, yb: number, at: number, k: string, glow = 0): void => {
        const v = [
          [xa, ya, at],
          [xb, ya, at],
          [xb, yb, at],
          [xa, yb, at]
        ] as [Vec, Vec, Vec, Vec]
        if (m > 0) s.quad(v[0], v[1], v[2], v[3], k, glow)
        else s.quad(v[1], v[0], v[3], v[2], k, glow)
      }
      face(x0, x1, y0, y0 + h * 0.4, z, c)
      const inner = (w - 0.028) * m
      s.quad(
        ...((m > 0
          ? [
              [x0, y0 + h * 0.4, z],
              [x1, y0 + h * 0.4, z],
              [x1, y0 + h * 0.4, inner],
              [x0, y0 + h * 0.4, inner]
            ]
          : [
              [x1, y0 + h * 0.4, z],
              [x0, y0 + h * 0.4, z],
              [x0, y0 + h * 0.4, inner],
              [x1, y0 + h * 0.4, inner]
            ]) as [Vec, Vec, Vec, Vec]),
        shade(c, 1.1)
      )
      s.as({gloss: 0.8}, () => {
        for (let k = 0; k < n; k++)
          face(
            x0 + k * dx + dx * 0.12,
            x0 + (k + 1) * dx - dx * 0.12,
            y0 + h * 0.4,
            y1 - h * 0.08,
            (w - 0.022) * m,
            (k + i) % 4 ? SZYBA_C : SZYBA,
            (k * 5 + i * 3) % 7 < (o.lit ?? 0.7) * 7 ? 1 : 0
          )
      })
    }
    if (o.ends)
      for (const [x, d] of [
        [x0, -1],
        [x1, 1]
      ] as const)
        for (const z of [-0.5, 0, 0.5]) {
          const p = [
            [x + 0.006 * d, y0 + h * 0.4, z * w - 0.07 * d * -1],
            [x + 0.006 * d, y0 + h * 0.4, z * w + 0.07 * d * -1],
            [x + 0.006 * d, y1 - h * 0.1, z * w + 0.07 * d * -1],
            [x + 0.006 * d, y1 - h * 0.1, z * w - 0.07 * d * -1]
          ] as [Vec, Vec, Vec, Vec]
          s.quad(p[0], p[1], p[2], p[3], SZYBA, 1)
        }
  }
  s.box((x0 + x1) / 2, y + floors * h, 0, x1 - x0 + 0.02, 0.02, w * 2 + 0.02, shade(tone(0), 1.05))
  return y + floors * h + 0.02
}

/** Zjeżdżalnia: rynna skręcona wokół słupa */
function zjezdzalnia(s: Shape, x: number, y: number, z: number, r: number, h: number, turns: number, color: string): void {
  const n = Math.round(turns * 9)
  const at = (i: number): Vec => {
    const g = (i / 9) * Math.PI * 2
    return [x + Math.cos(g) * r, y + h * (1 - i / n) + 0.03, z + Math.sin(g) * r]
  }
  s.cylinder(x, y, z, 0.03, h + 0.1, BIEL, {sides: 6})
  for (let i = 0; i < n; i++) beam(s, at(i), at(i + 1), 0.1, 0.05, i % 2 ? color : shade(color, 1.12), {caps: true})
  s.box(x + r, y + h, z, 0.12, 0.05, 0.12, DREWNO_J)
}

export const PASAZERSKIE: Record<string, ProjektStatku> = {
  prom: {
    k: {
      l: 3.8,
      w: 1.5,
      draft: 0.2,
      plan: [
        [0, 0.6],
        [0.1, 0.86],
        [0.24, 1],
        [0.76, 1],
        [0.9, 0.86],
        [1, 0.6]
      ],
      deck: [
        [0, 0.17],
        [1, 0.17]
      ],
      sheer: [
        [0, 0.17],
        [0.12, 0.17],
        [0.14, 0.3],
        [0.86, 0.3],
        [0.88, 0.17],
        [1, 0.17]
      ],
      rake: [0.28, 0.28],
      flare: [0.96, 0.9],
      keel: 0.7,
      rail: BIEL,
      floor: '#5f636f',
      planks: 3,
      thick: 0.05,
      gloss: 0.4
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.15, 0.85, 0.12, 0.15, BIEL, {n: 6})
      a.napis('BIELIZNA', 0.5, 0.225, 0.1, BIEL)
      // Klapy na obu końcach: tył opuszczony do połowy, przód w górze
      for (const m of [1, -1]) {
        beam(s, [1.86 * m, 0.17, 0], [2.02 * m, 0.42, 0], 0.86, 0.035, STAL_C, {caps: true})
        a.bliski(q => {
          for (const z of [-0.3, 0, 0.3]) beam(q, [1.845 * m, 0.19, z], [2.0 * m, 0.43, z], 0.03, 0.05, '#e0a92e')
        })
      }
      // Pasy na pokładzie
      a.bliski(q => {
        for (const z of [-0.145, 0.145])
          for (let i = 0; i < 9; i++)
            q.quad(
              [-1.5 + i * 0.36, 0.176, z + 0.008],
              [-1.32 + i * 0.36, 0.176, z + 0.008],
              [-1.32 + i * 0.36, 0.176, z - 0.008],
              [-1.5 + i * 0.36, 0.176, z - 0.008],
              '#f0bf2a'
            )
        for (const [i, [x, z]] of (
          [
            [-1.1, -0.3],
            [-0.35, -0.3],
            [0.45, -0.3],
            [-0.7, 0],
            [0.1, 0],
            [1.05, 0],
            [-1.05, 0.3],
            [0.75, 0.3]
          ] as const
        ).entries())
          q.add(yardShape((i * 3 + 1) % 12), x, 0.172, z, 0)
      })
      // Bramy po obu burtach i pokład pasażerski nad autami
      for (const m of [1, -1] as const) for (const x of [-1.05, 0, 1.05]) nadbudowkaBoczna(a, x, m, color)
      plyta(s, rzut(-1.2, 1.2, 0.73, 0.73, [0.12, 0.12], [0.12, 0.12]), 0.72, 0.045, BIEL, '#3f7f6a')
      a.bliski(q => {
        reling(
          q,
          [
            [1.18, 0.765, 0.6],
            [1.06, 0.765, 0.71],
            [-1.06, 0.765, 0.71],
            [-1.18, 0.765, 0.6],
            [-1.18, 0.765, -0.6],
            [-1.06, 0.765, -0.71],
            [1.06, 0.765, -0.71],
            [1.18, 0.765, -0.6],
            [1.18, 0.765, 0.6]
          ],
          0.15,
          BIEL,
          {step: 0.24}
        )
        for (const x of [-0.95, -0.72])
          for (const z of [-0.42, 0.42]) {
            q.box(x, 0.765, z, 0.06, 0.05, 0.42, '#e0a92e', {bottom: true})
            q.box(x - 0.035, 0.81, z, 0.015, 0.06, 0.42, shade('#e0a92e', 0.85))
          }
      })
      // Mostek z widokiem w obie strony, bo prom nie ma tyłu
      const top = nadbudowka(a, {
        x0: -0.3,
        x1: 0.3,
        w0: 0.34,
        y: 0.765,
        h: 0.34,
        front: -0.05,
        back: -0.05,
        cut: [0.1, 0.1],
        tyl: [0.1, 0.1],
        color: BIEL,
        roof: color,
        over: 0.05,
        okna: {v: [0.42, 0.84], step: 0.12, lit: 1}
      })
      radar(a, 0, top + 0.18, 0, 0.24)
      s.box(0, top, 0, 0.05, 0.18, 0.05, BIEL)
      for (const m of [1, -1]) komin(a, -0.62, 0.765, 0.3 * m, 0.075, 0.42, [color, BIEL], {lean: 0, sides: 8, dym: 0.35})
      a.bliski(q => {
        zurawiki(q, 0.72, 0.765, 0.56, 0.42, 1, 0.22)
        zurawiki(q, 0.72, 0.765, -0.56, 0.42, -1, 0.22)
        kolo(q, 0.1, 0.92, 0.345, 0.06, 1)
        kolo(q, 0.1, 0.92, -0.345, 0.06, -1)
        for (const x of [-1.15, 1.15]) lampka(q, x, 0.7, 0, 0.03)
      })
      odbijacze(a, [0.2, 0.35, 0.5, 0.65, 0.8], 'opona', 0.06)
      pozycyjne(a, 0, 0.98, 0.36, 0.024)
      bandera(a, -0.02, top + 0.42, 0, 0.26, undefined, 0.24)
      a.miejsce(0.16, 0.765, 0)
        .miejsce(0.95, 0.765, 0.3)
        .miejsce(0.95, 0.765, -0.25)
        .miejsce(-0.95, 0.815, 0.35, {sit: true})
        .miejsce(-0.95, 0.815, 0.52, {sit: true})
        .miejsce(-0.72, 0.815, -0.35, {sit: true})
        .miejsce(-0.72, 0.815, -0.52, {sit: true})
        .miejsce(1.6, 0.17, 0.2)
    }
  },

  'tramwaj-wodny': {
    k: {
      l: 3,
      w: 0.76,
      draft: 0.12,
      plan: [
        [0, 0.8],
        [0.08, 0.96],
        [0.5, 1],
        [0.84, 0.92],
        [0.95, 0.6],
        [1, 0.3]
      ],
      deck: [
        [0, 0.14],
        [0.86, 0.14],
        [1, 0.22]
      ],
      sheer: [
        [0, 0.24],
        [0.86, 0.24],
        [1, 0.32]
      ],
      rake: [0.04, 0.2],
      flare: [0.92, 0.7],
      keel: 0.5,
      wale: BIEL,
      rail: BIEL,
      floor: '#6f747f',
      planks: 1,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.05, 0.93, 0.06, 0.1, '#f0bf2a', {n: 6})
      // Wagon tramwajowy, tylko bez torów
      const y1 = nadbudowka(a, {x0: -1.22, x1: 0.98, w0: 0.31, w1: 0.28, y: 0.18, h: 0.2, cut: [0.14, 0.1], tyl: [0.14, 0.1], color})
      const y2 = nadbudowka(a, {
        x0: -1.22,
        x1: 0.98,
        w0: 0.31,
        w1: 0.28,
        y: y1,
        h: 0.24,
        front: 0.05,
        back: 0.05,
        side: 0.015,
        cut: [0.14, 0.1],
        tyl: [0.14, 0.1],
        color: '#f3e9c8',
        roof: '#b9b4aa',
        over: 0.025,
        okna: {v: [0.1, 0.82], step: 0.17, gap: 0.03, lit: 1}
      })
      s.box(0.955, y2 + 0.0, 0, 0.06, 0.1, 0.24, CZERN)
      a.bliski(q => {
        // Numer linii, reflektory i zderzak
        q.as({neon: 0.8}, g => {
          for (const [z, y, w, h] of [
            [-0.05, 0.02, 0.012, 0.06],
            [-0.035, 0.068, 0.03, 0.012],
            [-0.04, 0.045, 0.02, 0.012],
            [0.02, 0.02, 0.012, 0.06],
            [0.035, 0.02, 0.03, 0.012],
            [0.05, 0.02, 0.012, 0.035],
            [0.035, 0.045, 0.03, 0.012],
            [0.035, 0.068, 0.03, 0.012]
          ] as const)
            g.box(0.988, y2 + y, -z, 0.006, h, w, '#ffcf4a')
          for (const m of [1, -1]) g.box(0.985, 0.26, 0.12 * m, 0.012, 0.045, 0.05, '#fff0c0')
        })
        for (const m of [1, -1])
          for (const x of [-0.75, 0.1, 0.62]) {
            q.box(x, 0.19, 0.312 * m, 0.16, 0.36, 0.012, STAL)
            for (const k of [-0.04, 0.04]) q.as({gloss: 0.9}, g => void g.box(x + k, 0.28, 0.32 * m, 0.055, 0.22, 0.006, SZYBA))
          }
        // Kasownik w wodoszczelnej wersji i kanar w kapoku
        q.box(-1.34, 0.14, 0.22, 0.04, 0.16, 0.04, '#f0bf2a', {taper: 0.9})
        q.box(-1.38, 0.14, -0.2, 0.08, 0.17, 0.06, '#33506b', {taper: 0.85})
          .box(-1.38, 0.22, -0.2, 0.09, 0.08, 0.07, POMARANCZ)
          .box(-1.38, 0.31, -0.2, 0.06, 0.06, 0.055, '#e8b48a')
          .box(-1.38, 0.365, -0.2, 0.075, 0.02, 0.07, '#1f3157')
        kolo(q, -0.35, y1 - 0.08, 0.318, 0.05)
        kolo(q, -0.35, y1 - 0.08, -0.318, 0.05, -1)
        for (const m of [1, -1]) polery(q, 1.28, 0.19, 0.12 * m, 0.016)
      })
      // Pantograf szuka drutu nad wodą
      s.box(-0.3, y2, 0, 0.26, 0.03, 0.2, STAL_C)
      for (const m of [1, -1]) {
        stick(s, [-0.4, y2 + 0.03, 0.07 * m], [-0.18, y2 + 0.18, 0.07 * m], 0.01, CZERN)
        stick(s, [-0.18, y2 + 0.18, 0.07 * m], [-0.34, y2 + 0.34, 0.07 * m], 0.01, CZERN)
      }
      stick(s, [-0.34, y2 + 0.34, -0.2], [-0.34, y2 + 0.34, 0.2], 0.014, CZERN)
      odbijacze(a, [0.14, 0.34, 0.56, 0.76], 'opona', 0.05)
      pozycyjne(a, 0.7, y2 - 0.05, 0.27, 0.016)
      bandera(a, -1.45, 0.52, 0, 0.18, undefined, 0.36)
      a.miejsce(1.12, 0.15, 0).miejsce(-1.36, 0.14, 0.05, {angle: Math.PI})
      for (const x of [-0.95, -0.65, 0.05, 0.35]) a.miejsce(x, y2 + 0.025, x > 0 ? 0.12 : -0.12, {sit: true, angle: x > 0 ? -1.57 : 1.57})
      a.miejsce(0.62, y2 + 0.025, 0, {sit: true}).miejsce(1.24, 0.17, 0.12)
    }
  },

  piracki: {
    k: {
      l: 2.9,
      w: 0.92,
      draft: 0.18,
      plan: [
        [0, 0.66],
        [0.12, 0.88],
        [0.4, 1],
        [0.7, 0.9],
        [0.88, 0.54],
        [1, 0.05]
      ],
      deck: [
        [0, 0.52],
        [0.28, 0.48],
        [0.28, 0.26],
        [0.72, 0.26],
        [0.72, 0.4],
        [1, 0.52]
      ],
      sheer: [
        [0, 0.62],
        [0.28, 0.57],
        [0.28, 0.38],
        [0.72, 0.38],
        [0.72, 0.5],
        [1, 0.62]
      ],
      rake: [0.16, 0.36],
      flare: [0.92, 0.6],
      keel: 0.4,
      wale: CZERWIEN,
      rail: MOSIADZ,
      floor: '#b98a55',
      planks: 3,
      gloss: 0.25
    },
    rys(a) {
      const {s} = a
      a.kadlub()
      a.napis('ŁEBA', 0.14, 0.34, 0.09, MOSIADZ)
      const [m1, m2] = [0.42, -0.62]
      maszt(s, m1, 0.26, 1.7, 0.036, DREWNO)
      maszt(s, m2, 0.48, 1.3, 0.032, DREWNO)
      rejowy(a, m1 + 0.05, 1.72, 0.98, 0.72, {color: '#33343c', znak: 'czaszka', belly: 0.18})
      rejowy(a, m2 + 0.05, 1.56, 0.8, 0.56, {color: '#33343c', stripe: '#c4392c', belly: 0.18})
      wanty(a, m1, 1.6, 0.64, 0.12)
      beam(s, [a.x(0.95), 0.54, 0], [a.x(1) + 0.46, 0.74, 0], 0.05, 0.05, DREWNO, {caps: true, tip: 0.6})
      s.cylinder(m1, 1.78, 0, 0.09, 0.1, DREWNO_C, {sides: 8, r2: 0.12, top: DREWNO})
      nadbudowka(a, {
        x0: a.x(0.02),
        x1: a.x(0.2),
        w0: 0.26,
        y: 0.5,
        h: 0.24,
        color: '#8a4a2c',
        roof: CZERWIEN,
        over: 0.04,
        okna: {v: [0.3, 0.8], step: 0.09, gap: 0.05, lit: 1, color: '#ffd98a'}
      })
      a.bliski(q => {
        // Budka z lodami i gigantyczny rożek: prawdziwy skarb rejsu
        q.box(-0.2, 0.26, -0.18, 0.2, 0.28, 0.2, '#ef8fae', {top: BIEL})
        for (let i = 0; i < 4; i++) q.box(-0.275 + i * 0.05, 0.54, -0.1, 0.05, 0.02, 0.16, i % 2 ? CZERWIEN : BIEL)
        q.lathe(
          -0.2,
          0.56,
          -0.2,
          [
            [0, 0],
            [0.05, 0.13]
          ],
          '#d9a04a',
          7
        )
        for (const [i, c] of ['#f7efe0', '#8a4a2c', '#ef8fae'].entries()) q.ico(-0.2, 0.72 + i * 0.05, -0.2, 0.052 - i * 0.008, c)
        // Armaty na konfetti
        for (const m of [1, -1] as const) for (const x of [0.12, -0.36]) if (!(m < 0 && x < 0)) armata(q, x, 0.26, 0.32 * m, 0.2, m)
        // Pan Kościej do zdjęć i papuga
        const [kx, kz] = [0.62, 0.2]
        q.box(kx, 0.26, kz, 0.03, 0.16, 0.05, BIEL).box(kx, 0.42, kz, 0.05, 0.1, 0.09, BIEL).box(kx, 0.53, kz, 0.065, 0.07, 0.065, BIEL)
        q.box(kx + 0.034, 0.56, kz + 0.016, 0.004, 0.016, 0.014, CZERN).box(kx + 0.034, 0.56, kz - 0.016, 0.004, 0.016, 0.014, CZERN)
        graniak(
          q,
          rzut(kx - 0.05, kx + 0.05, 0.07, 0.07).map(([x, z]) => [x, z + kz] as const),
          rzut(kx - 0.02, kx + 0.02, 0.03, 0.03).map(([x, z]) => [x, z + kz] as const),
          0.6,
          0.65,
          CZERN
        )
        ball(q, m1 + 0.1, 1.9, 0.08, 0.035, '#2f9a5c', 6)
        ball(q, m1 + 0.12, 1.945, 0.08, 0.022, CZERWIEN, 6)
        beczka(q, 0.24, 0.27, 0.02, 0.06)
        beczka(q, 0.74, 0.42, -0.14, 0.055)
        lina(q, [a.x(1) + 0.44, 0.73, 0], [m1, 1.92, 0], 0.005, '#4a3a2c')
        lina(q, [m1, 1.92, 0], [m2, 1.74, 0], 0.005, '#4a3a2c')
        lina(q, [m2, 1.74, 0], [a.x(0.01), 0.64, 0], 0.005, '#4a3a2c')
        for (let i = 0; i < 7; i++) {
          const u = (i + 0.5) / 7
          q.tri(
            [m1 + (m2 - m1) * u - 0.03, 1.915 - u * 0.18, 0],
            [m1 + (m2 - m1) * u + 0.03, 1.925 - u * 0.18, 0],
            [m1 + (m2 - m1) * u, 1.85 - u * 0.18, 0],
            ['#f0bf2a', '#c4392c', '#2f78b7'][i % 3]!
          )
          q.tri(
            [m1 + (m2 - m1) * u + 0.03, 1.925 - u * 0.18, 0],
            [m1 + (m2 - m1) * u - 0.03, 1.915 - u * 0.18, 0],
            [m1 + (m2 - m1) * u, 1.85 - u * 0.18, 0],
            ['#f0bf2a', '#c4392c', '#2f78b7'][i % 3]!
          )
        }
        ster(q, a.x(0.24), 0.49, 0, 0.1)
      })
      kotwica(a, 0.9, 0.12)
      odbijacze(a, [0.24, 0.42, 0.6], 'opona', 0.05)
      pozycyjne(a, a.x(0.74), 0.5, 0.39, 0.018)
      bandera(a, m1, 2.1, 0, 0.24, [CZERN, CZERN])
      bandera(a, a.x(0.01), 0.98, 0, 0.2, undefined, 0.38)
      a.miejsce(a.x(0.215), 0.5, 0.22)
        .miejsce(0.38, 0.26, 0.28)
        .miejsce(0.38, 0.26, -0.28)
        .miejsce(0.0, 0.26, -0.02)
        .miejsce(-0.42, 0.26, -0.28)
        .miejsce(-0.4, 0.26, 0.05)
        .miejsce(0.92, 0.44, 0.08)
        .miejsce(1.12, 0.47, 0)
    }
  },

  parostatek: {
    k: {
      l: 4.5,
      w: 0.92,
      draft: 0.14,
      plan: [
        [0, 0.62],
        [0.1, 0.86],
        [0.35, 1],
        [0.7, 1],
        [0.88, 0.66],
        [1, 0.05]
      ],
      deck: [
        [0, 0.24],
        [1, 0.3]
      ],
      sheer: [
        [0, 0.27],
        [1, 0.34]
      ],
      rake: [0.12, 0.2],
      flare: [0.94, 0.6],
      keel: 0.6,
      rail: MOSIADZ,
      wale: CZERWIEN,
      floor: DREWNO_J,
      planks: 3,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.napis('PIĘKNY REJS', 0.17, 0.12, 0.075, color === BIEL ? '#1f3157' : BIEL)
      const pas = color === BIEL ? CZERWIEN : color
      const okna = {v: [0.3, 0.78], step: 0.09, gap: 0.07, lit: 0.9} as const
      const y1 = nadbudowka(a, {
        x0: -1.75,
        x1: 1.35,
        w0: 0.38,
        w1: 0.34,
        y: 0.26,
        h: 0.32,
        cut: [0.18, 0.14],
        tyl: [0.12, 0.1],
        color: BIEL,
        okna
      })
      plyta(s, rzut(-2.0, 1.62, 0.46, 0.42, [0.22, 0.18], [0.16, 0.14]), y1, 0.03, BIEL, DREWNO_J)
      const y2 = nadbudowka(a, {
        x0: -1.35,
        x1: 0.95,
        w0: 0.32,
        y: y1 + 0.03,
        h: 0.3,
        cut: [0.14, 0.12],
        tyl: [0.12, 0.1],
        color: BIEL,
        okna
      })
      plyta(s, rzut(-1.6, 1.2, 0.42, 0.42, [0.18, 0.16], [0.14, 0.12]), y2, 0.028, BIEL, DREWNO_J)
      const y3 = nadbudowka(a, {
        x0: 0.2,
        x1: 0.62,
        w0: 0.2,
        y: y2 + 0.028,
        h: 0.28,
        cut: [0.08, 0.08],
        tyl: [0.08, 0.08],
        color: BIEL,
        roof: pas,
        over: 0.05,
        okna: {v: [0.36, 0.86], step: 0.1, gap: 0.025, lit: 1}
      })
      s.lathe(
        0.41,
        y3,
        0,
        [
          [0.05, 0],
          [0.06, 0.05],
          [0, 0.12]
        ],
        MOSIADZ,
        6
      )
      // Dwa kominy w koronach, obok siebie, jak na Missisipi pod Włocławkiem
      for (const m of [1, -1]) {
        komin(a, 0.86, y2, 0.2 * m, 0.065, 0.95, [CZERN, pas], {lean: 0, sides: 8, dym: 0.7, band: [0.6, 0.7]})
        a.bliski(q => {
          for (let i = 0; i < 8; i++) {
            const g = (i / 8) * Math.PI * 2
            beam(
              q,
              [0.86 + Math.cos(g) * 0.065, y2 + 0.93, 0.2 * m + Math.sin(g) * 0.065],
              [0.86 + Math.cos(g) * 0.12, y2 + 1.04, 0.2 * m + Math.sin(g) * 0.12],
              0.035,
              0.012,
              MOSIADZ,
              {tip: 0.1, caps: true}
            )
          }
        })
      }
      stick(s, [0.86, y2 + 0.62, -0.2], [0.86, y2 + 0.62, 0.2], 0.014, MOSIADZ)
      // Skrzynie kół łopatkowych z promieniami słońca
      for (const m of [1, -1]) {
        const [x, y, r, z] = [-0.2, 0.2, 0.42, 0.58 * m]
        kolowrot(a, x, y, z, 0.36, 0.2, CZERWIEN)
        const n = a.far ? 5 : 9
        const at = (i: number, k: number, o: number): Vec => [
          x + Math.cos((i / n) * Math.PI) * k,
          y + 0.06 + Math.sin((i / n) * Math.PI) * k,
          z + o * m
        ]
        for (let i = 0; i < n; i++) {
          const v = [at(i, r, -0.13), at(i, r, 0.13), at(i + 1, r, 0.13), at(i + 1, r, -0.13)] as const
          if (m > 0) s.quad(v[0], v[1], v[2], v[3], i % 2 ? BIEL : shade(BIEL, 0.95))
          else s.quad(v[3], v[2], v[1], v[0], i % 2 ? BIEL : shade(BIEL, 0.95))
          const w = [at(i, r * 0.62, 0.13), at(i, r, 0.13), at(i + 1, r, 0.13), at(i + 1, r * 0.62, 0.13)] as const
          const c = i % 2 ? pas : MOSIADZ
          if (m > 0) s.quad(w[0], w[1], w[2], w[3], c).quad(w[3], w[2], w[1], w[0], shade(c, 0.6))
          else s.quad(w[3], w[2], w[1], w[0], c).quad(w[0], w[1], w[2], w[3], shade(c, 0.6))
        }
      }
      a.bliski(q => {
        const wokol = (x0: number, x1: number, w: number, c: number, y: number): Vec[] => [
          [x0 + c, y, w],
          [x1 - c, y, w],
          [x1, y, w - c],
          [x1, y, -(w - c)],
          [x1 - c, y, -w],
          [x0 + c, y, -w],
          [x0, y, -(w - c)],
          [x0, y, w - c],
          [x0 + c, y, w]
        ]
        reling(q, wokol(-1.98, 1.6, 0.44, 0.16, y1 + 0.03), 0.12, BIEL, {step: 0.2, r: 0.006})
        reling(q, wokol(-1.58, 1.18, 0.4, 0.15, y2 + 0.028), 0.12, BIEL, {step: 0.2, r: 0.006})
        for (const x of [-1.85, 1.46]) for (const m of [1, -1]) stick(q, [x, 0.27, 0.32 * m], [x, y1, 0.34 * m], 0.014, BIEL)
        for (const x of [-1.5, 1.06]) for (const m of [1, -1]) stick(q, [x, y1 + 0.03, 0.3 * m], [x, y2, 0.32 * m], 0.014, BIEL)
        // Orkiestra: tuba, bęben i pan od refrenu
        for (const [i, [x, z]] of (
          [
            [-1.28, 0.16],
            [-1.32, -0.02],
            [-1.26, -0.2]
          ] as const
        ).entries()) {
          q.box(x, y2 + 0.028, z, 0.06, 0.18, 0.09, CZERWIEN, {taper: 0.85})
            .box(x, y2 + 0.21, z, 0.06, 0.07, 0.06, ['#e8b48a', '#c98a5a', '#f0c8a0'][i]!)
            .cylinder(x, y2 + 0.275, z, 0.035, 0.05, CZERN, {sides: 6, r2: 0.04})
          if (i === 0)
            q.lathe(
              x + 0.07,
              y2 + 0.14,
              z,
              [
                [0.012, 0],
                [0.02, 0.08],
                [0.06, 0.15]
              ],
              MOSIADZ,
              7
            )
          if (i === 1) q.barrel(x + 0.09, y2 + 0.13, z, 0.07, 0.07, BIEL, {sides: 9, cap: '#e8dcc0'})
          if (i === 2) stick(q, [x + 0.05, y2 + 0.03, z], [x + 0.05, y2 + 0.22, z], 0.007, STAL).ico(x + 0.05, y2 + 0.23, z, 0.018, CZERN)
        }
        for (let i = 0; i < 12; i++) lampka(q, -1.9 + i * 0.3, y1 - 0.01, 0.45, 0.014)
        for (let i = 0; i < 12; i++) lampka(q, -1.9 + i * 0.3, y1 - 0.01, -0.45, 0.014)
        ster(q, 0.5, y2 + 0.03, 0.27, 0.07)
        kolo(q, 0.9, 0.44, 0.375, 0.05)
        for (const z of [-0.2, 0.2]) q.box(-0.6, y2 + 0.028, z, 0.5, 0.05, 0.09, DREWNO)
      })
      winda(s, 1.85, 0.29, 0, 0.04)
      kotwica(a, 0.94, 0.09)
      pozycyjne(a, 0.62, y2 - 0.08, 0.33, 0.02)
      bandera(a, -2.18, 0.76, 0, 0.28, undefined, 0.5)
      a.miejsce(0.5, y2 + 0.03, -0.28)
        .miejsce(-0.75, y2 + 0.078, 0.2, {sit: true, angle: -1.57})
        .miejsce(-0.48, y2 + 0.078, 0.2, {sit: true, angle: -1.57})
        .miejsce(-0.75, y2 + 0.078, -0.2, {sit: true, angle: 1.57})
        .miejsce(-0.48, y2 + 0.078, -0.2, {sit: true, angle: 1.57})
        .miejsce(1.42, y1 + 0.03, 0.12)
        .miejsce(1.42, y1 + 0.03, -0.12)
        .miejsce(-1.8, y1 + 0.03, 0.12, {angle: Math.PI})
        .miejsce(-1.8, y1 + 0.03, -0.12, {angle: Math.PI})
        .miejsce(2.02, 0.29, 0.02)
    }
  },

  wodolot: {
    k: {
      l: 3.3,
      w: 0.74,
      draft: 0.08,
      plan: [
        [0, 0.7],
        [0.15, 0.94],
        [0.5, 1],
        [0.75, 0.76],
        [0.92, 0.32],
        [1, 0.02]
      ],
      deck: [
        [0, 0.24],
        [0.5, 0.28],
        [1, 0.3]
      ],
      rake: [0.1, 0.56],
      flare: [0.84, 0.36],
      keel: 0.15,
      under: '#8d97a5',
      wale: BIEL,
      floor: BIEL,
      planks: 1,
      gloss: 0.9
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const pas = color === BIEL ? '#2f78b7' : BIEL
      a.pas(0.04, 0.95, [0.1, 0.14], [0.135, 0.185], pas, {n: 5})
      a.napis('KOMETKA', 0.42, 0.055, 0.06, pas)
      // Dwa opływowe salony i kabina w środku, jak kometa z szybami
      const okna = {v: [0.28, 0.72], step: 0.15, gap: 0.02, color: SZYBA_C, lit: 0.9} as const
      const y1 = nadbudowka(a, {
        x0: -1.42,
        x1: -0.3,
        w0: 0.27,
        w1: 0.31,
        y: 0.24,
        h: 0.26,
        front: 0.06,
        back: 0.36,
        side: 0.05,
        tyl: [0.16, 0.1],
        color: BIEL,
        okna
      })
      nadbudowka(a, {
        x0: 0.12,
        x1: 1.02,
        w0: 0.31,
        w1: 0.2,
        y: 0.27,
        h: 0.23,
        front: 0.52,
        back: 0.04,
        side: 0.05,
        cut: [0.3, 0.12],
        color: BIEL,
        okna
      })
      const y2 = nadbudowka(a, {
        x0: -0.34,
        x1: 0.3,
        w0: 0.28,
        w1: 0.25,
        y: 0.27,
        h: 0.4,
        front: 0.2,
        back: 0.12,
        side: 0.05,
        cut: [0.14, 0.1],
        color: BIEL,
        roof: pas,
        okna: {v: [0.58, 0.9], step: 0.13, gap: 0.02, color: SZYBA_C, lit: 1}
      })
      s.box(0.35, 0.5, 0, 0.3, 0.02, 0.3, BIEL)
      // Skrzydła wodne, na których wstaje z kolan
      for (const m of [1, -1]) {
        beam(s, [1.0, 0.16, 0.14 * m], [0.92, -0.06, 0.4 * m], 0.1, 0.02, STAL, {caps: true})
        beam(s, [0.92, -0.06, 0.4 * m], [0.96, 0.14, 0.48 * m], 0.1, 0.02, STAL, {caps: true})
        beam(s, [-1.12, 0.12, 0.26 * m], [-1.2, -0.07, 0.44 * m], 0.12, 0.02, STAL, {caps: true})
        beam(s, [-1.2, -0.07, 0.44 * m], [-1.16, 0.14, 0.52 * m], 0.12, 0.02, STAL, {caps: true})
      }
      beam(s, [-0.3, y2, 0], [-0.52, y2 + 0.32, 0], 0.03, 0.14, BIEL, {caps: true, tip: 0.6})
      radar(a, -0.5, y2 + 0.32, 0, 0.18)
      a.bliski(q => {
        // Warkocz komety na dachu
        for (const [i, c] of ['#f0bf2a', '#f07a2a', CZERWIEN].entries())
          q.box(-0.72 - i * 0.05, y1 + 0.002, (i - 1) * 0.1, 0.46 - i * 0.06, 0.004, 0.05, c)
        for (const m of [1, -1]) {
          q.barrel(-1.42, 0.3, 0.14 * m, 0.05, 0.2, STAL_C, {sides: 7})
          a.dym(-1.54, 0.33, 0.14 * m, 0.3)
          kolo(q, -0.02, 0.4, 0.285 * m, 0.045, m as 1 | -1)
          reling(
            q,
            [
              [0.72, 0.29, 0.27 * m],
              [1.2, 0.3, 0.12 * m],
              [1.42, 0.3, 0.02 * m]
            ],
            0.1,
            '#e6eaec',
            {step: 0.24, r: 0.005}
          )
          reling(
            q,
            [
              [-1.55, 0.245, 0.24 * m],
              [-1.2, 0.25, 0.32 * m]
            ],
            0.1,
            '#e6eaec',
            {step: 0.18, r: 0.005}
          )
        }
      })
      pozycyjne(a, 0.1, 0.52, 0.262, 0.018)
      bandera(a, -1.58, 0.54, 0, 0.18, undefined, 0.3)
      a.miejsce(-0.02, y2, 0.08).miejsce(-1.52, 0.245, 0, {angle: Math.PI})
      for (const x of [-0.45, -0.66, -0.87]) a.miejsce(x, y1, 0.13, {sit: true}).miejsce(x, y1, -0.13, {sit: true})
    }
  },

  'prom-morski': {
    k: {
      l: 10.2,
      w: 1.8,
      draft: 0.42,
      plan: [
        [0, 0.92],
        [0.05, 0.98],
        [0.2, 1],
        [0.78, 1],
        [0.91, 0.64],
        [1, 0.05]
      ],
      deck: [
        [0, 0.32],
        [0.16, 0.32],
        [0.16, 0.86],
        [0.9, 0.86],
        [1, 0.94]
      ],
      sheer: [
        [0, 0.36],
        [0.04, 0.86],
        [0.16, 0.9],
        [0.9, 0.9],
        [1, 1.02]
      ],
      rake: [0.1, 0.5],
      flare: [1, 0.4],
      keel: 0.7,
      rail: BIEL,
      floor: '#3f7f6a',
      planks: 2,
      thick: 0.08,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const lit = color === BIEL ? '#1f3157' : BIEL
      a.napis('ŚCIENA LAJN', 0.42, 0.38, 0.36, lit)
      a.pas(0.02, 0.96, 0.05, [0.09, 0.1], CZERWIEN, {n: 7})
      a.pas(0.18, 0.76, 0.72, 0.8, SZYBA, {n: 26, gap: 0.5, glow: 1})
      // Rampa rufowa: tiry w środku, tiry w kolejce
      beam(s, [-5.02, 0.34, 0], [-5.3, 0.16, 0], 1.3, 0.04, STAL_C, {caps: true})
      a.bliski(q => {
        for (const [x, z, c] of [
          [-4.35, -0.48, 0],
          [-4.42, 0.02, 5],
          [-4.3, 0.5, 9]
        ] as const)
          q.add(yardShape(c), x, 0.33, z, 0)
        for (let i = 0; i < 6; i++) q.box(-3.46, 0.36 + 0.46, -0.68 + i * 0.27, 0.02, 0.05, 0.13, i % 2 ? CZERN : '#f0bf2a')
      })
      const y1 = balkony(a, -3.3, 3.1, 0.82, 0.88, 2, 0.19, BIEL)
      const y2 = balkony(a, -2.9, 2.6, 0.78, y1, 2, 0.19, BIEL)
      const przod = nadbudowka(a, {
        x0: 3.08,
        x1: 3.75,
        w0: 0.82,
        w1: 0.66,
        y: 0.87,
        h: 0.4,
        front: 0.2,
        cut: [0.3, 0.26],
        color: BIEL,
        okna: [
          {v: [0.24, 0.42], step: 0.12, gap: 0.08},
          {v: [0.64, 0.84], step: 0.12, gap: 0.08}
        ]
      })
      const most = nadbudowka(a, {
        x0: 2.3,
        x1: 3.2,
        w0: 0.72,
        w1: 0.62,
        y: y2 - 0.02,
        h: 0.26,
        front: 0.02,
        cut: [0.24, 0.2],
        color: BIEL,
        roof: BIEL,
        over: 0.04,
        okna: {v: [0.36, 0.86], step: 0.13, gap: 0.02, lit: 1}
      })
      nadbudowka(a, {x0: 2.6, x1: 3.35, w0: 0.7, w1: 0.6, y: przod - 0.02, h: y2 - przod + 0.02, cut: [0.24, 0.2], color: BIEL})
      s.box(2.9, y2 + 0.02, 0, 0.24, 0.1, 1.8, BIEL, {bottom: true})
      for (const m of [1, -1])
        komin(a, -1.75, y2, 0.44 * m, 0.17, 0.62, [CZERWIEN, BIEL], {long: 1.7, lean: 0.14, sides: 8, dym: 0.6, band: [0.35, 0.62]})
      maszt(s, 1.9, y2, 0.7, 0.035, BIEL)
      radar(a, 1.9, y2 + 0.7, 0, 0.34)
      kopula(s, 1.5, y2, 0.4, 0.11)
      kopula(s, 1.5, y2, -0.4, 0.11)
      basen(s, 0.4, y2 - 0.01, 0, 0.8, 0.5)
      a.bliski(q => {
        for (const m of [1, -1] as const) {
          for (const x of [-2.4, -1.75, -1.1, 1.2, 1.85]) szalupa(q, x, 1.27, 0.86 * m, 0.44, POMARANCZ, POMARANCZ)
          reling(
            q,
            [
              [-2.85, y2, 0.76 * m],
              [2.2, y2, 0.76 * m]
            ],
            0.11,
            BIEL,
            {step: 0.4}
          )
          kolo(q, -3.25, 1.0, 0.832 * m, 0.07, m)
          polery(q, 4.4, 0.9, 0.2 * m, 0.03)
        }
        // Szafa przypięta pasami. Instrukcja została w Szwecji.
        q.box(-0.75, y2, 0.1, 0.5, 0.2, 0.3, '#c98f54', {top: '#d9a468'})
        for (const x of [-0.9, -0.6]) q.box(x, y2 + 0.001, 0.1, 0.03, 0.205, 0.306, '#1f5a9c')
        q.box(-0.75, y2 + 0.2, 0.1, 0.18, 0.004, 0.12, '#1f5a9c').box(-0.75, y2 + 0.203, 0.1, 0.1, 0.004, 0.05, '#f0bf2a')
        for (let i = 0; i < 6; i++)
          lezak(q, 0.1 + (i % 3) * 0.24, y2, i < 3 ? 0.46 : -0.46, i % 2 ? '#f0bf2a' : '#2f78b7', i < 3 ? -1.57 : 1.57, 1.1)
      })
      winda(s, 4.3, 0.9, 0, 0.07)
      relingBurt(a, 0.86, 0.985, 0.13, BIEL, {n: 4, step: 0.3, dziob: true})
      kotwica(a, 0.94, 0.26)
      for (const m of [1, -1]) sruba(a, a.x(0.02), -0.2, 0.46 * m, 0.16, 4)
      pozycyjne(a, 3.0, y2 + 0.06, 0.88, 0.03)
      bandera(a, -3.28, y1 + 0.52, 0, 0.36, ['#f4f1e8', CZERWIEN], 0.52)
      a.miejsce(2.4, most + 0.025, 0).miejsce(4.5, 0.9, 0)
      for (const x of [-0.2, 1.0]) for (const z of [-0.18, 0.18]) a.miejsce(x, y2, z)
      a.miejsce(3.9, 0.87, 0.34)
        .miejsce(3.9, 0.87, -0.34)
        .miejsce(-3.12, y1, 0.3, {angle: Math.PI})
        .miejsce(-3.12, y1, -0.3, {angle: Math.PI})
        .miejsce(-4.85, 0.33, 0.3, {angle: Math.PI})
        .miejsce(-4.85, 0.33, -0.3, {angle: Math.PI})
    }
  },

  wycieczkowiec: {
    k: {
      l: 12.4,
      w: 1.95,
      draft: 0.44,
      plan: [
        [0, 0.74],
        [0.06, 0.92],
        [0.2, 1],
        [0.76, 1],
        [0.9, 0.62],
        [1, 0.03]
      ],
      deck: [
        [0, 0.72],
        [0.08, 0.72],
        [0.08, 0.82],
        [0.84, 0.82],
        [0.84, 0.94],
        [1, 1.12]
      ],
      sheer: [
        [0, 0.76],
        [0.08, 0.76],
        [0.08, 0.86],
        [0.84, 0.87],
        [0.84, 1.0],
        [1, 1.22]
      ],
      rake: [0.36, 0.9],
      flare: [1, 0.4],
      keel: 0.65,
      under: '#7a2f2a',
      rail: BIEL,
      floor: DREWNO_J,
      planks: 3,
      gloss: 0.7
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const kreska = color === BIEL ? '#1f3157' : BIEL
      a.napis('OL INKLUZIW', 0.44, 0.42, 0.26, kreska)
      a.bulaje(0.08, 0.9, 0.2, 44, 0.026, '#ffd98a', null)
      a.bulaje(0.1, 0.84, 0.68, 40, 0.026, '#ffd98a', null)
      // Opaska na nadgarstek, tylko dla statku
      for (const [y, c] of [
        [0.05, '#ef5a7a'],
        [0.085, '#f0bf2a'],
        [0.12, '#2fb0a8']
      ] as const)
        a.pas(0.02, 0.97, [y, y + 0.03], [y + 0.035, y + 0.07], c, {n: 6})
      const y1 = balkony(a, -5.0, 3.7, 0.9, 0.84, 3, 0.18, BIEL)
      const y2 = balkony(a, -4.5, 3.3, 0.86, y1, 2, 0.18, BIEL)
      nadbudowka(a, {
        x0: 3.66,
        x1: 4.35,
        w0: 0.88,
        w1: 0.62,
        y: 0.86,
        h: y1 - 0.86,
        front: 0.3,
        cut: [0.4, 0.34],
        color: BIEL,
        okna: [0.12, 0.45, 0.78].map(v => ({v: [v, v + 0.14] as const, step: 0.12, gap: 0.08}))
      })
      const most = nadbudowka(a, {
        x0: 3.2,
        x1: 3.95,
        w0: 0.84,
        w1: 0.64,
        y: y1 - 0.02,
        h: y2 - y1 + 0.02,
        front: 0.2,
        cut: [0.34, 0.28],
        color: BIEL,
        roof: BIEL,
        over: 0.03,
        okna: {v: [0.12, 0.42], step: 0.16, gap: 0.02, color: SZYBA_C, lit: 1}
      })
      s.box(3.5, y1 + 0.02, 0, 0.26, 0.12, 2.02, BIEL, {bottom: true})
      // Komin jest drinkiem: słomka, plaster pomarańczy i parasolka, a dymi dopiero po trzecim
      komin(a, -2.2, y2, 0, 0.36, 0.62, ['#2fb0a8', '#f7c948', '#f4f1e8'], {long: 1.25, lean: 0, sides: 12, dym: 0.7, band: [0.62, 0.88]})
      beam(s, [-2.32, y2 + 0.5, -0.1], [-2.62, y2 + 1.12, -0.2], 0.09, 0.09, '#ef5a7a', {caps: true})
      beam(s, [-2.6, y2 + 1.1, -0.2], [-2.86, y2 + 1.14, -0.26], 0.09, 0.09, '#ef5a7a', {caps: true})
      s.barrel(-1.72, y2 + 0.64, 0, 0.24, 0.05, '#f08a2c', {along: 'z', sides: 12, cap: '#ffd27a'})
      stick(s, [-2.2, y2 + 0.5, 0.05], [-2.06, y2 + 1.06, 0.1], 0.016, DREWNO)
      s.add(
        pochyl(
          new Shape().lathe(
            0,
            -0.1,
            0,
            [
              [0.36, 0],
              [0.2, 0.09],
              [0, 0.15]
            ],
            ['#ef5a7a', '#f4f1e8', '#ef5a7a'],
            10
          ),
          -0.25
        ),
        -2.06,
        y2 + 1.05,
        0.1
      )
      basen(s, 0.9, y2, 0, 1.0, 0.7)
      basen(s, -0.5, y2, 0, 0.6, 0.6)
      a.bliski(q => {
        zjezdzalnia(q, -1.25, y2, 0.3, 0.24, 0.72, 2.2, '#f0bf2a')
        zjezdzalnia(q, -1.35, y2, -0.34, 0.2, 0.56, 1.8, '#2fb0a8')
        // Leżaki zajęte ręcznikami od szóstej rano
        for (let i = 0; i < 16; i++)
          lezak(
            q,
            -0.75 + (i % 8) * 0.31,
            y2,
            i < 8 ? 0.62 : -0.62,
            ['#ef5a7a', '#f0bf2a', '#2fb0a8', BIEL][i % 4]!,
            i < 8 ? -1.57 : 1.57,
            1.1
          )
        for (const [x, z] of [
          [0.15, 0.3],
          [0.15, -0.3],
          [1.65, 0.3],
          [1.65, -0.3]
        ] as const) {
          stick(q, [x, y2, z], [x, y2 + 0.24, z], 0.01, DREWNO)
          q.lathe(
            x,
            y2 + 0.2,
            z,
            [
              [0.16, 0],
              [0, 0.08]
            ],
            ['#d9b45a', '#c9a04a'],
            7
          )
        }
        // Bufet: krewetka, kopiec ziemniaków i kolejka
        q.box(2.35, y2, 0, 0.7, 0.09, 0.5, BIEL, {top: '#d8b07c'})
        for (const [i, c] of ['#f0d890', '#ef8f6a', '#8fbf4d', '#c4552f', '#f0d890', '#e8c04a'].entries())
          q.ico(2.08 + (i % 3) * 0.26, y2 + 0.1, i < 3 ? 0.12 : -0.12, 0.06, c, {squash: 0.7, flat: 0.2})
        for (let i = 0; i < 5; i++)
          q.box(1.86 - (i % 2) * 0.02, y2, 0.34 - i * 0.17, 0.07, 0.16, 0.09, ['#ef5a7a', '#2f78b7', '#f0bf2a', '#8a5a33', '#2f8a5c'][i]!, {
            taper: 0.85
          }).box(1.86 - (i % 2) * 0.02, y2 + 0.16, 0.34 - i * 0.17, 0.06, 0.065, 0.06, '#e8b48a')
        for (const m of [1, -1] as const) {
          for (let i = 0; i < 9; i++) szalupa(q, -3.9 + i * 0.86, 0.95, 0.95 * m, 0.5, POMARANCZ, BIEL)
          reling(
            q,
            [
              [-4.45, y2, 0.84 * m],
              [3.0, y2, 0.84 * m]
            ],
            0.12,
            BIEL,
            {step: 0.5}
          )
          kolo(q, 3.9, 1.05, 0.79 * m, 0.07, m)
          polery(q, 5.1, 1.02, 0.24 * m, 0.03)
        }
        reling(
          q,
          [
            [-4.98, y1, 0.88],
            [-4.98, y1, -0.88]
          ],
          0.12,
          BIEL,
          {step: 0.3}
        )
        for (const z of [-0.4, 0, 0.4]) lezak(q, -4.75, y1, z, '#2f78b7', Math.PI, 1.2)
      })
      maszt(s, 2.95, y2, 0.8, 0.036, BIEL)
      radar(a, 2.95, y2 + 0.8, 0, 0.36)
      for (const m of [1, -1]) kopula(s, 3.4, most + 0.02, 0.36 * m, 0.13)
      winda(s, 5.0, 1.02, 0, 0.08)
      relingBurt(a, 0.86, 0.985, 0.13, BIEL, {n: 4, step: 0.34, dziob: true})
      kotwica(a, 0.94, 0.28)
      for (const m of [1, -1]) sruba(a, a.x(0.02), -0.22, 0.4 * m, 0.18, 5)
      pozycyjne(a, 3.6, y1 + 0.08, 1.0, 0.032)
      bandera(a, -6.05, 1.42, 0, 0.42, undefined, 0.64)
      a.miejsce(5.4, 1.06, 0).miejsce(5.0, 1.0, 0.34).miejsce(5.0, 1.0, -0.34)
      for (const z of [-0.42, 0.42]) for (const x of [0.62, 1.2]) a.miejsce(x, y2, z)
      a.miejsce(-0.02, y2, 0.05)
        .miejsce(2.35, y2, 0.4)
        .miejsce(2.35, y2, -0.4)
        .miejsce(3.4, most + 0.03, 0)
        .miejsce(-4.6, y1, 0.2, {angle: Math.PI})
        .miejsce(-4.6, y1, -0.2, {angle: Math.PI})
        .miejsce(-5.6, 0.73, 0, {angle: Math.PI})
    }
  },

  plyta: {
    k: {
      l: 14,
      w: 2.2,
      draft: 0.48,
      plan: [
        [0, 0.86],
        [0.05, 0.95],
        [0.15, 1],
        [0.8, 1],
        [0.92, 0.62],
        [1, 0.04]
      ],
      deck: [
        [0, 0.74],
        [0.9, 0.76],
        [1, 1.02]
      ],
      sheer: [
        [0, 0.79],
        [0.9, 0.82],
        [1, 1.12]
      ],
      rake: [0.3, 0.3],
      flare: [1, 0.5],
      keel: 0.75,
      rail: BIEL,
      floor: '#8f9a8a',
      planks: 2,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.napis('WIELKA PŁYTA', 0.42, 0.32, 0.32, color === BIEL ? '#2f6f8f' : BIEL)
      a.pas(0.02, 0.97, 0.03, [0.07, 0.08], '#ef8f9f', {n: 6})
      a.bulaje(0.06, 0.9, 0.62, 48, 0.026, '#ffd98a', null)
      // Osiedle: każdy blok w innym pastelu, bo była dotacja na elewację
      const bloki = [
        [-6.0, -4.75, 6, ['#f0c9a0', '#f0c9a0', '#f7e6c8']],
        [-4.45, -2.6, 8, ['#a8d0c0', '#c8e4d8', '#a8d0c0']],
        [-2.3, -0.45, 8, ['#f0a8a0', '#f7ccc4', '#f0a8a0']],
        [-0.15, 1.7, 8, ['#a8c4e0', '#cfe0ee', '#a8c4e0']],
        [2.0, 3.6, 7, ['#f0dc90', '#f7ecc0', '#f0dc90']]
      ] as const
      const h = 0.165
      const dach = bloki.map(([x0, x1, n, c]) => balkony(a, x0, x1, 1.02, 0.78, n, h, c, {step: 0.2, ends: true}))
      a.bliski(q => {
        for (const [i, [x0, x1]] of bloki.entries()) {
          const y = dach[i]!
          // Anteny, wyłazy i satelity na każdym balkonie, który się szanuje
          q.box((x0 + x1) / 2, y, 0, 0.22, 0.14, 0.3, '#d8d2c4', {top: '#6f747f'})
          for (const [k, z] of [-0.6, 0.55].entries()) {
            const x = x0 + 0.3 + k * 0.7
            stick(q, [x, y, z], [x, y + 0.26, z], 0.008, STAL)
            for (let t = 0; t < 3; t++)
              stick(q, [x - 0.07 + t * 0.012, y + 0.15 + t * 0.045, z], [x + 0.07 - t * 0.012, y + 0.15 + t * 0.045, z], 0.005, STAL)
          }
          for (const m of [1, -1])
            for (let k = 0; k < 5; k++) {
              const [x, f] = [x0 + 0.12 + ((k * 7 + i * 3) % 9) * ((x1 - x0 - 0.24) / 8), (k * 3 + i) % 6]
              q.lathe(
                x,
                0.78 + f * h + 0.05,
                1.05 * m,
                [
                  [0.012, 0],
                  [0.05, 0.022]
                ],
                '#e8ecef',
                6
              )
              if (k % 2)
                q.box(x + 0.12, 0.78 + ((f + 2) % 6) * h + 0.02, 1.03 * m, 0.1, 0.07, 0.012, ['#c9574b', '#2f78b7', '#f0bf2a'][k % 3]!)
            }
        }
        // Podwórka między blokami: trawnik, drzewko i zakaz gry w piłkę
        for (const [i, x] of [-4.6, -2.45, -0.3, 1.85].entries()) {
          q.box(x, 0.775, 0, 0.28, 0.02, 1.9, '#6fa84a')
          q.as({season: 'lisc', sway: 0.2}, g => {
            for (const z of [-0.7, 0, 0.7])
              stick(g, [x, 0.79, z], [x, 1.0, z], 0.02, DREWNO).ico(x, 1.1, z, 0.12, ['#6fa53c', '#7fb347'], {jag: 0.2, seed: i})
          })
        }
      })
      // Kopuła na dziobie, zjeżdżalnie na dachu i mostek w środku osiedla
      s.as({gloss: 1}, q =>
        q.lathe(
          4.35,
          0.8,
          0,
          [
            [0.82, 0],
            [0.8, 0.36],
            [0.62, 0.72],
            [0.34, 0.94],
            [0, 1.02]
          ],
          ['#a8d8e8', '#8fc8dc', '#b8e4f0', '#a8d8e8'],
          a.far ? 7 : 12
        )
      )
      for (let i = 0; i < (a.far ? 0 : 6); i++) {
        const g = (i / 6) * Math.PI * 2
        const at = (r: number, y: number): Vec => [4.35 + Math.cos(g) * r, y, Math.sin(g) * r]
        stick(s, at(0.83, 0.8), at(0.81, 1.17), 0.016, BIEL)
        stick(s, at(0.81, 1.17), at(0.63, 1.53), 0.016, BIEL)
        stick(s, at(0.63, 1.53), at(0.35, 1.75), 0.016, BIEL)
      }
      const most = nadbudowka(a, {
        x0: 3.1,
        x1: 3.72,
        w0: 1.06,
        y: dach[4]!,
        h: 0.2,
        front: -0.04,
        cut: [0.14, 0.14],
        color: BIEL,
        roof: BIEL,
        over: 0.03,
        okna: {v: [0.2, 0.84], step: 0.18, gap: 0.02, color: SZYBA_C, lit: 1}
      })
      basen(s, 0.6, dach[3]!, 0.3, 0.9, 0.7)
      basen(s, -1.7, dach[2]!, 0.0, 0.6, 1.0)
      a.bliski(q => {
        zjezdzalnia(q, -3.7, dach[1]!, 0.35, 0.3, 0.9, 2.4, '#ef5a7a')
        zjezdzalnia(q, -3.2, dach[1]!, -0.35, 0.3, 1.1, 2.8, '#f0bf2a')
        zjezdzalnia(q, -3.75, dach[1]!, -0.5, 0.22, 0.6, 1.8, '#2f78b7')
        for (let i = 0; i < 6; i++)
          lezak(q, 0.0 + (i % 3) * 0.3, dach[3]!, i < 3 ? 0.82 : -0.3, i % 2 ? BIEL : '#ef8f9f', i < 3 ? -1.57 : 1.57, 1.1)
        // Trzepak, dywan i dwoje dzieci, które i tak grają w piłkę
        const [tx, ty] = [-6.55, 0.755]
        for (const z of [-0.3, 0.3]) stick(q, [tx, ty, z], [tx, ty + 0.36, z], 0.016, '#2f8a5c')
        for (const y of [0.2, 0.36]) stick(q, [tx, ty + y, -0.3], [tx, ty + y, 0.3], 0.016, '#2f8a5c')
        q.box(tx, ty + 0.08, 0.08, 0.03, 0.29, 0.3, '#a82a3a', {bottom: true}).box(tx, ty + 0.12, 0.08, 0.034, 0.2, 0.2, '#e0a92e', {
          bottom: true
        })
        for (const [x, z, c] of [
          [-6.3, -0.55, '#2f78b7'],
          [-6.35, 0.62, '#f0bf2a']
        ] as const)
          q.box(x, ty, z, 0.05, 0.12, 0.07, c, {taper: 0.85}).box(x, ty + 0.12, z, 0.055, 0.06, 0.055, '#e8b48a')
        q.ico(-6.25, ty + 0.03, 0.2, 0.03, BIEL)
        for (const m of [1, -1] as const) {
          for (let i = 0; i < 8; i++) szalupa(q, -5.2 + i * 1.15, 0.8, 1.09 * m, 0.46, '#f0bf2a', BIEL)
          polery(q, 5.7, 0.86, 0.3 * m, 0.034)
          reling(
            q,
            [
              [-0.1, dach[3]!, 0.98 * m],
              [1.65, dach[3]!, 0.98 * m]
            ],
            0.12,
            BIEL,
            {step: 0.4}
          )
          reling(
            q,
            [
              [-4.4, dach[1]!, 0.98 * m],
              [-2.65, dach[1]!, 0.98 * m]
            ],
            0.12,
            BIEL,
            {step: 0.4}
          )
        }
      })
      komin(a, -5.4, dach[0]!, 0, 0.26, 0.56, ['#2f6f8f', BIEL], {long: 1.5, lean: 0.16, sides: 9, dym: 0.5, band: [0.4, 0.62]})
      radar(a, 3.4, most + 0.12, 0, 0.36)
      s.box(3.4, most, 0, 0.07, 0.12, 0.07, BIEL)
      relingBurt(a, 0.86, 0.985, 0.14, BIEL, {n: 4, step: 0.36, dziob: true})
      winda(s, 5.9, 0.88, 0, 0.08)
      kotwica(a, 0.95, 0.28)
      for (const m of [1, -1]) sruba(a, a.x(0.02), -0.22, 0.5 * m, 0.2, 5)
      pozycyjne(a, 3.5, dach[4]! + 0.1, 1.07, 0.034)
      bandera(a, -6.92, 1.42, 0, 0.44, undefined, 0.64)
      a.miejsce(6.3, 0.92, 0)
        .miejsce(5.6, 0.83, 0.45)
        .miejsce(5.6, 0.83, -0.45)
        .miejsce(-6.7, 0.75, 0.3, {angle: Math.PI})
        .miejsce(-6.7, 0.75, -0.2, {angle: Math.PI})
      for (const x of [0.1, 0.6, 1.1]) a.miejsce(x, dach[3]!, -0.6)
      for (const z of [-0.75, 0.75]) a.miejsce(-1.0, dach[2]!, z).miejsce(-2.0, dach[2]!, z)
      a.miejsce(2.5, dach[4]!, 0.5)
        .miejsce(2.5, dach[4]!, -0.5)
        .miejsce(3.4, most + 0.03, 0.5)
        .miejsce(1.5, dach[3]!, 0)
    }
  }
}

/** Filar promu z klatką schodową: ściana przy samej burcie */
function nadbudowkaBoczna(a: Parameters<ProjektStatku['rys']>[0], x: number, m: 1 | -1, color: string): void {
  const {s} = a
  s.box(x, 0.17, 0.64 * m, 0.34, 0.55, 0.15, BIEL)
  if (a.far) return
  const z = (0.64 + 0.079) * m
  for (const dx of [-0.09, 0.09]) {
    const q = [
      [x + dx - 0.05, 0.44, z],
      [x + dx + 0.05, 0.44, z],
      [x + dx + 0.05, 0.6, z],
      [x + dx - 0.05, 0.6, z]
    ] as const
    s.as({gloss: 0.9}, g => (m > 0 ? g.quad(q[0], q[1], q[2], q[3], '#3f6480', 1) : g.quad(q[1], q[0], q[3], q[2], '#3f6480', 1)))
  }
  s.box(x, 0.335, 0.645 * m, 0.342, 0.03, 0.152, color)
  s.box(x, 0.17, (0.64 - 0.077) * m, 0.12, 0.34, 0.01, STAL)
  s.box(x + 0.13, 0.3, (0.64 - 0.08) * m, 0.03, 0.05, 0.012, CZERWIEN)
}
