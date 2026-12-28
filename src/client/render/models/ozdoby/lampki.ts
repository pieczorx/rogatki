import type {Model} from './forma.ts'

/** Mleczna kula na podstawce */
const hjuKula: Model = f => {
  f.s.cylinder(0, 0, 0, 0.062, 0.018, '#e9e7e1', {sides: 9, r2: 0.055})
  f.neon(q => q.ico(0, 0.098, 0, 0.09, f.c, {detail: 1}), 0.8)
  f.bulb(0, 0.1, 0, 0.7)
}

export const MODELE_LAMPKI: Record<string, Model> = {'hju-kula': hjuKula}
