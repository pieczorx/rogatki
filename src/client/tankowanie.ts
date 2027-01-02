import {czynny, gotowy} from '../shared/budowy.ts'
import {odstep, polaBudynku} from '../shared/transport.ts'
import {maZbiornik, sztukZa, WSPOLNY_ZBIORNIK, Z_GMINY} from '../shared/paliwo.ts'
import type {BuildingInfo} from '../shared/protocol.ts'
import {placOf} from '../shared/surowce.ts'
import {world} from './world.ts'

/** Zbiornik stacji widziany z ekranu: tak samo łączy stanowiska serwer (sim/paliwo.ts) */
export interface Zbiornik {
  stanowiska: BuildingInfo[]
  jest: number
  miejsce: number
}

export function zbiornikU(b: BuildingInfo): Zbiornik | null {
  if (!gotowy(b) || !maZbiornik(czynny(b))) return null
  const stanowiska = [b]
  const reszta = new Set(
    [...world.dystrybutory].map(id => world.buildings.get(id)!).filter(o => o.id !== b.id && o.owner === b.owner && gotowy(o))
  )
  for (const jedno of stanowiska) {
    const pola = polaBudynku(jedno)
    for (const o of reszta) {
      if (Math.abs(o.x - jedno.x) + Math.abs(o.y - jedno.y) > 2 * (WSPOLNY_ZBIORNIK + 5)) continue
      if (odstep(pola, polaBudynku(o)) > WSPOLNY_ZBIORNIK) continue
      reszta.delete(o)
      stanowiska.push(o)
    }
  }
  return {
    stanowiska,
    jest: stanowiska.reduce((sum, o) => sum + (o.stock?.paliwo ?? 0), 0),
    miejsce: stanowiska.reduce((sum, o) => sum + placOf(czynny(o)), 0)
  }
}

/** Ile baku naleje to stanowisko komuś, kto ma w nim tyle i za resztę zapłaciłby `koszt` bez prowizji; od 0 do 1 */
export function naleje(b: BuildingInfo, bak: number, koszt: (part: number) => number): number {
  const z = zbiornikU(b)
  const brak = 1 - bak
  if (!z) return brak
  const trzeba = sztukZa(koszt(brak))
  const starczy = trzeba > 0 ? Math.min(1, z.jest / trzeba) * brak : brak
  return Math.max(starczy, b.owner === null ? Math.min(brak, Math.max(0, Z_GMINY - bak)) : 0)
}
