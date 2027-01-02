import {DX, DY} from '../shared/geo.ts'
import type {Brama} from './state.ts'
import {world} from './world.ts'

/** Portal bramki ma mniej niż trzecią część pola, więc trochę obok też się liczy */
const PROMIEN = 0.35
/** O tyle od ściany stoi środek portalu */
const OD_SCIANY = 0.13
/** Na tej wysokości leży jego daszek ze strzałką, w którą się celuje */
const DASZEK = 0.37

/** Skąd patrzy kamera: miejsce na mapie i wysokość */
export interface Oko {
  x: number
  y: number
  h: number
}

/**
 * Bramka taśmy pod kursorem albo null. Mierzy się do portalu, a nie do pola, bo na jednym polu bywają dwie bramki, a przy rogu
 * budynku stoją obok siebie bramki z dwóch różnych pól. Kto celuje w daszek, trafia w ziemię kawałek za bramką, więc liczy się
 * cały odcinek wzroku od ziemi do daszka.
 */
export function bramkaPod(px: number, py: number, oko?: Oko): Brama | null {
  let [blisko, out]: [number, Brama | null] = [PROMIEN, null]
  const [wx, wy] = oko ? [((oko.x - px) * DASZEK) / oko.h, ((oko.y - py) * DASZEK) / oko.h] : [0, 0]
  const dlugi = wx * wx + wy * wy
  const [tx, ty] = [Math.floor(px), Math.floor(py)]
  for (let y = ty - 1; y <= ty + 1; y++)
    for (let x = tx - 1; x <= tx + 1; x++)
      for (const {dir} of world.tasma(x, y)?.bramki ?? []) {
        const [dx, dy] = [x + 0.5 + DX[dir] * (0.5 - OD_SCIANY) - px, y + 0.5 + DY[dir] * (0.5 - OD_SCIANY) - py]
        const t = dlugi ? Math.min(1, Math.max(0, (dx * wx + dy * wy) / dlugi)) : 0
        const far = Math.hypot(dx - wx * t, dy - wy * t)
        if (far < blisko) [blisko, out] = [far, {x, y, dir}]
      }
  return out
}
