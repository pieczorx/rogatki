/**
 * Wahacz, korby i kierownice drezyn. Miary i kąt bierze stąd i model, i shader (material.ts), i załoga (chars/drezyna.ts),
 * a kąt liczy się tylko z przejechanej drogi. Zegar i prędkość rozjechałyby dłonie z drążkiem przy każdym hamowaniu.
 */

/** Droga pociągu zawija się co tyle pól, żeby liczbom w shaderze nie zabrakło dokładności */
export const LOOP = 5000
/** Ile ruchów wahacza przypada na pole. Razem z `LOOP` daje liczbę całkowitą, więc przy zawinięciu nic nie przeskoczy. */
export const TURNS = 1671 / LOOP

export const WAHACZ = {
  /** Deski, na których się stoi */
  deck: 0.2,
  /** Wysokość osi: drążek chodzi między biodrami a barkami stojących */
  pivot: 0.308,
  /** Od osi do drążka */
  arm: 0.29,
  /** Największe wychylenie w radianach */
  swing: 0.165,
  /** Promień drewna w miejscu chwytu i połowa długości drążka */
  wood: 0.0078,
  half: 0.125
} as const

/** Jeden z dwóch rowerów na szynach, w płaszczyźnie (x, y); `z` to odległość od środka pojazdu */
export const ROWER = {
  z: 0.165,
  saddle: [-0.07, 0.335],
  bar: [-0.012, 0.376],
  /** Oś korb, długość ramienia i jak daleko w bok wystają pedały */
  crank: [-0.028, 0.281],
  long: 0.018,
  pedal: 0.04
} as const

/** Kosiarka: ławka prowadzącego i drążek, którym udaje, że skręca */
export const STER = {bench: [0.2, 0.298], bar: [0.272, 0.352]} as const

const TAU = Math.PI * 2

/** Faza ruchu od 0 do 2π */
export const phaseAt = (road: number): number => TAU * (road * TURNS - Math.floor(road * TURNS))
export const swingAt = (road: number): number => WAHACZ.swing * Math.sin(phaseAt(road))
/** To samo w shaderze, gdzie droga nazywa się `run.x` */
export const PHASE_GLSL = `6.283185307 * fract(run.x * ${TURNS.toFixed(6)})`

/** Środek drążka w układzie członu: [x, y]; `end` = 1 z przodu, -1 z tyłu */
export function barAt(road: number, end: 1 | -1): [number, number] {
  const a = swingAt(road)
  return [end * WAHACZ.arm * Math.cos(a), WAHACZ.pivot + end * WAHACZ.arm * Math.sin(a)]
}
