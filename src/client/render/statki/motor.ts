import {shade, type Shape} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import type {Lodz, ProjektStatku} from './lodz.ts'
import {bandera, BIEL, CZERN, fotel, graniak, odbijacze, pozycyjne, relingBurt, rzut, sruba, STAL, STAL_C, SZYBA} from './osprzet.ts'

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
  }
}
