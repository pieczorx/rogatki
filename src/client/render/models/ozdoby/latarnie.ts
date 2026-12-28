import {shade} from '../../kit.ts'
import type {Model} from './forma.ts'

const IRON = '#2c3440'

/** Latarnia gazowa: żeliwny słup z obrączkami i szklana klatka z daszkiem */
const latarnia: Model = f => {
  const {s} = f
  s.lathe(
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.05, 0.05],
      [0.026, 0.09],
      [0.022, 0.2],
      [0.03, 0.215],
      [0.018, 0.23],
      [0.014, 0.62]
    ],
    IRON,
    6
  )
  s.box(0, 0.555, 0, 0.17, 0.014, 0.014, IRON, {bottom: true})
  s.cylinder(0, 0.62, 0, 0.026, 0.025, IRON, {r2: 0.046, sides: 6})
  f.neon(q => q.cylinder(0, 0.645, 0, 0.034, 0.105, f.c, {r2: 0.05, sides: 6}), 0.9)
  for (let i = 0; i < 6; i += 2) {
    const a = (i / 6) * Math.PI * 2
    s.tube(
      [
        [Math.cos(a) * 0.037, 0.643, -Math.sin(a) * 0.037],
        [Math.cos(a) * 0.053, 0.752, -Math.sin(a) * 0.053]
      ],
      0.005,
      IRON,
      {sides: 3, caps: false}
    )
  }
  s.lathe(
    0,
    0.748,
    0,
    [
      [0.066, 0],
      [0.06, 0.012],
      [0.026, 0.05],
      [0.022, 0.066],
      [0, 0.1]
    ],
    [IRON, shade(IRON, 1.25), IRON, IRON],
    6
  )
  f.bulb(0, 0.7, 0, 0.95)
}

export const MODELE_LATARNIE: Record<string, Model> = {latarnia}
