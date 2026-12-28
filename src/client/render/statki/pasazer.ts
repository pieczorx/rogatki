import {shade} from '../kit.ts'
import {yardShape} from '../models/cars.ts'
import {beam} from '../models/tools.ts'
import type {ProjektStatku} from './lodz.ts'
import {
  bandera,
  BIEL,
  CZERWIEN,
  kolo,
  komin,
  lampka,
  nadbudowka,
  odbijacze,
  plyta,
  pozycyjne,
  radar,
  reling,
  rzut,
  STAL,
  STAL_C,
  zurawiki
} from './osprzet.ts'

// Statki, na które kupuje się bilet, a potem stoi w kolejce do bufetu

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
