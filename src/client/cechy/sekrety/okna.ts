import {Vector3} from 'three'
import type {Shape} from '../../render/kit.ts'

/**
 * Okna w gotowej bryle domu. Modele nie mówią, gdzie je mają, ale szyba świeci nocą, więc da się ją poznać po tym świetle:
 * dwa świecące trójkąty w pionowej ścianie to jedno okno.
 */
export interface Okno {
  /** Środek szyby, w układzie domu */
  x: number
  y: number
  z: number
  /** Dokąd patrzy: 0 to przód domu */
  turn: number
  w: number
  h: number
}

const {abs, min, max, hypot, atan2, cos, sin} = Math
const znane = new WeakMap<Shape, readonly Okno[]>()

export function oknaW(s: Shape): readonly Okno[] {
  let out = znane.get(s)
  if (out) return out
  const lista: Okno[] = []
  const {position: p, normal: n, fx} = s
  for (let t = 0; t + 17 < p.length; t += 9) {
    const swieci = fx[(t / 9) * 12]!
    if (!swieci || swieci > 127 || fx[(t / 9 + 1) * 12] !== swieci || abs(n[t + 1]!) > 0.1) continue
    // Drugi trójkąt tej samej szyby leży w tej samej płaszczyźnie
    if (hypot(n[t]! - n[t + 9]!, n[t + 2]! - n[t + 11]!) > 0.01) continue
    const turn = atan2(n[t]!, n[t + 2]!)
    const [c, d] = [cos(turn), sin(turn)]
    let [a0, a1, y0, y1, glab] = [Infinity, -Infinity, Infinity, -Infinity, 0]
    for (let i = t; i < t + 18; i += 3) {
      const bok = p[i]! * c - p[i + 2]! * d
      a0 = min(a0, bok)
      a1 = max(a1, bok)
      y0 = min(y0, p[i + 1]!)
      y1 = max(y1, p[i + 1]!)
      glab += (p[i]! * d + p[i + 2]! * c) / 6
    }
    const [w, h, a, y] = [a1 - a0, y1 - y0, (a0 + a1) / 2, (y0 + y1) / 2]
    // Szyba ma ludzkie wymiary i wisi nad parapetem; reszta to lampy i szyldy
    if (w < 0.06 || h < 0.08 || w > 0.34 || h > 0.4 || y0 < 0.1) continue
    lista.push({x: a * c + glab * d, y, z: -a * d + glab * c, turn, w, h})
    t += 9
  }
  out = lista
  znane.set(s, out)
  return out
}

/** Punkt z układu domu w układzie świata */
export function wSwiecie(p: {x: number; y: number; z: number; turn: number}, o: {x: number; y: number; z: number}, out: Vector3): Vector3 {
  return out.set(p.x + o.x * cos(p.turn) + o.z * sin(p.turn), p.y + o.y, p.z - o.x * sin(p.turn) + o.z * cos(p.turn))
}
