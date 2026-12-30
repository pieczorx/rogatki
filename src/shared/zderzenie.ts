import type {Point} from './geo.ts'
import {type Body, type DriveView, type Rig, shoveable} from './jazda.ts'

/** Stłuczka dwóch aut. Liczy ją ekran kierowcy i serwer, który prowadzi radiowozy, więc obie strony czują to samo uderzenie. */

export type Bryla = Pick<Body, 'front' | 'back' | 'half'>

/** Dwa nadwozia, które się dotykają: kierunek od `b` do `a` i jak głęboko w siebie weszły */
export interface Styk {
  nx: number
  ny: number
  wglab: number
}

/** Każde auto to koła na osi: przy tej wielkości lepiej ślizgać się po zderzaku, niż haczyć rogami */
export function styk(a: Point & {angle: number}, ab: Bryla, b: Point & {angle: number}, bb: Bryla): Styk | null {
  if (Math.hypot(a.x - b.x, a.y - b.y) > Math.max(ab.front, -ab.back) + Math.max(bb.front, -bb.back) + 0.3) return null
  let [far, dx, dy] = [Infinity, 0, 0]
  for (const moje of [ab.front - ab.half, ab.back + ab.half]) {
    // Długi autobus to więcej kół, żeby nikt nie wjechał mu między osie
    const [od, po] = [bb.back + bb.half, bb.front - bb.half]
    const n = Math.max(2, Math.ceil((po - od) / (bb.half * 2)))
    for (let i = 0; i <= n; i++) {
      const jego = od + ((po - od) * i) / n
      const ex = a.x + Math.cos(a.angle) * moje - b.x - Math.cos(b.angle) * jego
      const ey = a.y + Math.sin(a.angle) * moje - b.y - Math.sin(b.angle) * jego
      const e = Math.hypot(ex, ey)
      if (e < far) [far, dx, dy] = [e, ex, ey]
    }
  }
  const razem = ab.half + bb.half
  if (far >= razem || far < 1e-3) return null
  return {nx: dx / far, ny: dy / far, wglab: razem - far}
}

export interface Zawada extends Point {
  angle: number
  /** Jak szybko jedzie wzdłuż maski */
  v: number
  body: Bryla
}

/** Ta część pędu ginie na czymś, co stoi jak ściana; odrobina ponad całość to odbicie */
export const TWARDO = 1.15
/** A ta na aucie, które samo odskakuje */
export const LEKKO = 0.6

/**
 * Odpycha `r` od zawady i oddaje jej część pędu; zwraca prędkość uderzenia. Ginie tylko prędkość w stronę zderzaka: otarcie
 * bokiem prawie nic nie kosztuje, a czołówka wszystko.
 */
export function zderz(r: Rig, body: Bryla, o: Zawada, view: DriveView, oddaje = TWARDO): number {
  const s = styk(r, body, o, o.body)
  if (!s) return 0
  const {nx, ny, wglab} = s
  const [px, py] = [r.x + nx * wglab * 0.5, r.y + ny * wglab * 0.5]
  if (shoveable(view, px, py, r.z)) {
    r.x = px
    r.y = py
  }
  const [along, across] = [Math.cos(r.angle) * nx + Math.sin(r.angle) * ny, Math.cos(r.angle) * ny - Math.sin(r.angle) * nx]
  // Kto dostaje w bagażnik, tego popycha: liczy się to, jak szybko auta się zbliżają, a nie kto z nich jedzie
  const speed = (Math.cos(o.angle) * nx + Math.sin(o.angle) * ny) * o.v - (along * r.v + across * r.side)
  if (speed <= 0) return 0
  r.v += along * speed * oddaje
  r.side += across * speed * oddaje
  return speed
}
