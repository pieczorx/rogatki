import {Euler, Matrix4, Quaternion, Vector3} from 'three'
import {GATE} from '../../../../shared/zwodzone.ts'
import {Shape} from '../../kit.ts'
import {write} from '../napisy.ts'
import {barrierArm, BARRIER_HEIGHT} from '../track.ts'
import {C, decal, stick} from '../tools.ts'
import type {Span} from './klocki.ts'

/** Rogatka przed zwodzonym, po prawej ręce wjeżdżającego: miejsce w układzie mostu i strona, z której patrzy na nią kolejka */
export interface Gate {
  x: number
  y: number
  z: number
  out: 1 | -1
}

/** Ramię sięga przez całą drogę razem z chodnikiem */
export const ARM = 0.92
/** Podniesione stoi prawie pionowo */
export const RAISED = 1.42
/** Wysokość lamp nad ziemią */
const LAMP = 0.6

export const armTurn = (g: Gate): number => (g.z * Math.PI) / 2 / Math.abs(g.z)

/** Dwie czerwone lampy; mrugają na zmianę, więc każda jest osobno */
const lampAt = (g: Gate, i: number): [number, number, number] => [g.x + g.out * 0.03, g.y + LAMP, g.z * 0.96 + (i ? 0.052 : -0.052)]

export const gatesOf = (b: Span): Gate[] =>
  ([-1, 1] as const).map(out => {
    const x = out * (b.end + GATE)
    return {x, y: Math.max(0, b.deck(x)), z: -out * 0.5, out}
  })

/** Skrzynia napędu, lampy i tabliczka; ramię stoi tu tylko na obrazku, bo w grze się rusza */
export function rogatki(b: Span, still: boolean): void {
  const {s} = b
  for (const g of gatesOf(b)) {
    const {x, y, z, out} = g
    s.look({season: 'odsniezany'})
    s.bevel(x, y - 0.03, z, 0.12, BARRIER_HEIGHT + 0.08, 0.12, '#e8e3d7', {r: 0.02, top: C.red})
    s.box(x, y - 0.03, z, 0.16, 0.05, 0.16, C.concreteDark)
    stick(s, [x, y + BARRIER_HEIGHT, z * 0.96], [x, y + LAMP + 0.07, z * 0.96], 0.014, C.steelDark)
    s.bevel(x + out * 0.005, y + LAMP - 0.055, z * 0.96, 0.03, 0.11, 0.22, C.black, {r: 0.012, bottom: true})
    for (const i of [0, 1]) s.barrel(...lampAt(g, i), 0.036, 0.022, '#4a1719', {along: 'x', sides: 9, cap: '#6b1c1c'})
    s.box(x + out * 0.004, y + 0.4, z * 0.96, 0.02, 0.12, 0.25, C.yellow, {bottom: true})
    const face = out > 0 ? 1 : 3
    decal(s, face, x + out * 0.014, y + 0.46, z * 0.96, 0.23, 0.1, '#f7f5ee', 0, 0.002)
    write(s, face, x + out * 0.016, y + 0.485, z * 0.96, 'STATKI', 0.034, C.black, {lift: 0.003, bold: 1.3, fit: 0.2})
    write(s, face, x + out * 0.016, y + 0.437, z * 0.96, 'PRZODEM', 0.034, C.red, {lift: 0.003, bold: 1.3, fit: 0.2})
    s.look()
    if (!still) continue
    const turn = new Quaternion().setFromEuler(new Euler(0, armTurn(g), RAISED, 'YZX'))
    s.place(barrierArm(ARM), new Matrix4().compose(new Vector3(x, y + BARRIER_HEIGHT, z), turn, new Vector3(1, 1, 1)))
  }
}

/** Zapalone lampy jednej fazy migania, odrobinę przed zgaszonymi */
export function glowOf(gates: readonly Gate[], phase: number): Shape {
  const s = new Shape().look({neon: 1, season: 'czysty'})
  for (const g of gates) {
    const [x, y, z] = lampAt(g, phase)
    s.barrel(x + g.out * 0.005, y, z, 0.034, 0.024, '#ff4030', {along: 'x', sides: 9, cap: '#ff5a48'})
  }
  return s
}
