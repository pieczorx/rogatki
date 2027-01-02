import type {BuildingType} from '../../shared/catalog/buildings.ts'
import {scina, scinaZ} from '../../shared/drogi.ts'
import {type Dir, DX, DY, type Point, SIDES, turn as obroc} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {obrotyNaSkos, przodyNa, srodekNaSkosie, stoiNaSkos, umieNaSkos} from '../../shared/naSkosie.ts'
import type {Draft} from '../render/overlay.ts'
import {world} from '../world.ts'

// Budynki przy drodze na skos: które pola są ścięte i gdzie obok stanie dom frontem do drogi

/** Kolejność klawisza obrotu: dookoła, po ćwiartce, a przy skosie także po ósmej części */
const DOOKOLA = [0, 4, 1, 5, 2, 6, 3, 7] as const
export function nastepnyObrot(turn: number, type: BuildingType, x: number, y: number): number {
  const skosne = umieNaSkos(type) ? obrotyNaSkos(world, x, y) : []
  const wolne = DOOKOLA.filter(t => t < 4 || skosne.includes(t))
  return wolne.find(t => DOOKOLA.indexOf(t) > DOOKOLA.indexOf(turn as (typeof DOOKOLA)[number])) ?? 0
}

/** Kto wskazał ścięte pole, temu dom staje tuż za nim i przez to pole dochodzi do drogi */
export function zaRogiem(
  type: BuildingType,
  {x, y}: Point,
  exact: Point,
  set: number | undefined,
  zajete: (at: Point, turn: number) => boolean
): Point | null {
  if (!umieNaSkos(type) || (set !== undefined && !stoiNaSkos(set)) || world.road(x, y) || !scina(world, x, y)) return null
  let best: Point | null = null
  let near = Infinity
  for (const d of SIDES) {
    const at = {x: x + DX[d], y: y + DY[d]}
    for (const turn of obrotyNaSkos(world, at.x, at.y)) {
      if (!przodyNa({...at, turn}).some(q => q.x === x && q.y === y) || zajete(at, turn)) continue
      const c = srodekNaSkosie({...at, turn})
      const far = Math.hypot(c.x - exact.x - 0.5, c.y - exact.y - 0.5)
      if (far < near) [near, best] = [far, at]
    }
  }
  return best
}

/** Tak daleko od budynku widać, które pola ścina droga */
const WIDAC = 3
/** Rogi pól, które zabiera droga na skos; puste, gdy w pobliżu żadnej nie ma */
export function scieteRogi(x: number, y: number, size: number): NonNullable<Draft['rogi']> {
  const out: {x: number; y: number; d: Dir}[] = []
  for (let px = x - WIDAC; px < x + size + WIDAC; px++)
    for (let py = y - WIDAC; py < y + size + WIDAC; py++) {
      if (world.road(px, py) || world.blocked(px, py)) continue
      // Krok z pola po stronie `d` w stronę obróconą o trzy ósme ścina róg między `d` a stroną o ćwierć dalej
      for (const d of SIDES) if (scinaZ(world, px, py, d)) out.push({x: px, y: py, d: obroc(d, 1)})
    }
  return out
}

/** Dlaczego na ściętym polu nic nie stanie i co z tym zrobić */
export const czemuRog = (type: BuildingType): string =>
  umieNaSkos(type)
    ? tr('Róg tego pola zabiera droga na skos. Pole dalej dom stanie do niej frontem.')
    : tr('Zaznaczone rogi zabiera droga na skos. Odsuń budynek o jedno pole.')
