import {Shape, shade} from '../kit.ts'
import {ball} from './bits.ts'

/** Własny znacznik gracza: chorągiewka na kopczyku i strzałka przy nogach, która do niej prowadzi */

const swieci = (neon: number): Shape => new Shape().look({season: 'czysty', neon})

/** Chorągiewka stoi w zerze i powiewa w +X; bez koloru jest moja, a z kolorem kogoś z telefonu */
export function flag(kolor = '#ffc83d'): Shape {
  const s = swieci(0)
  s.cylinder(0, 0, 0, 0.3, 0.07, '#6b7280', {r2: 0.22, sides: 8, top: '#8a93a3'})
  for (let i = 0; i < 6; i++) s.cylinder(0, 0.07 + i * 0.3, 0, 0.045, 0.3, i % 2 ? '#24447c' : '#fbf3df', {sides: 6})
  ball(s, 0, 1.92, 0, 0.085, kolor)
  s.look({neon: 0.5})
  // Płótno zagięte na dwie ścianki, żeby z każdej strony któraś łapała światło
  const y = 1.78
  for (const [z, farba] of [
    [0.012, kolor],
    [-0.012, shade(kolor, 0.88)]
  ] as const) {
    const a = [0.04, y, z] as const
    const b = [0.42, y - 0.12, z + 0.1] as const
    const c = [0.42, y - 0.46, z + 0.1] as const
    const d = [0.04, y - 0.58, z] as const
    const e = [0.86, y - 0.29, z - 0.03] as const
    if (z > 0) s.quad(d, c, b, a, farba).tri(c, e, b, shade(kolor, 0.93))
    else s.quad(a, b, c, d, farba).tri(b, e, c, shade(kolor, 0.8))
  }
  return s
}

/** Strzałka na ziemi, ostrzem w +X. Granatowa, bo żółte prowadzą do zleceń. */
export function pointer(): Shape {
  return swieci(0.5).prism(
    [
      [0.4, 0],
      [-0.14, -0.27],
      [-0.03, 0],
      [-0.14, 0.27]
    ],
    0,
    0.07,
    '#24447c',
    {top: '#4f86e0', bottom: true}
  )
}
