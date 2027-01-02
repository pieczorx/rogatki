import {buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {NAJWIECEJ_MIEJSC, NAJWIECEJ_TYPOW} from '../../shared/szukanie.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import type {Doer} from './wejscie.ts'

/** Dalej niż tyle pól nikt nie szuka tartaku, a świat ma tysiące domów */
const PROMIEN = 1500

/** Najbliższe budynki tych rodzajów. Tylko z miejsc, które gracz ma na mapie: reszta świata czeka na odkrycie. */
export function szukaj(g: Game, p: Player, types: ReadonlySet<string>): PlaceInfo[] {
  const {explored} = g.sessions.get(p.id)!
  const out: (PlaceInfo & {far: number})[] = []
  for (const id of g.world.buildingGrid.near(p.x, p.y, PROMIEN)) {
    const b = g.world.buildings.get(id)!
    if (!types.has(b.type) || !explored.has(chunkAt(b.x, b.y))) continue
    const {size} = buildingType(b.type)
    const [x, y] = [b.x + size / 2, b.y + size / 2]
    out.push({id: b.id, type: b.type, x, y, far: distance(x, y, p.x, p.y)})
  }
  return out
    .sort((a, b) => a.far - b.far)
    .slice(0, NAJWIECEJ_MIEJSC)
    .map(({id, type, x, y}) => ({id, type, x, y}))
}

/** Wyszukiwarka na mapie */
export const doMapa: Doer = (g, p, a) => {
  if (a.t !== 'szukaj') return undefined
  if (!g.ready(p, 'szukaj', 350)) return refuse('Chwila, mapa się rozkłada')
  const types = Array.isArray(a.types) ? a.types.slice(0, NAJWIECEJ_TYPOW).filter(t => typeof t === 'string') : []
  return {ok: true, znalezione: szukaj(g, p, new Set(types))}
}
