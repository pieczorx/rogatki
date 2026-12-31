import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import type {CoMam, IleMam, MojaSztuka} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import {type Doer, text} from './wejscie.ts'

/** Tyle sztuk mieści jedna lista: dalszych i tak nikt nie przegląda po kolei */
const NAJWIECEJ = 600
/** Dalej niż tyle pól miejscowość niczego już o miejscu nie mówi */
const OKOLICA = 400

/** Wszystko, co gracz postawił: rodzaj, środek i miejscowość */
function* moje(g: Game, p: Player, co: CoMam): Generator<MojaSztuka & {type: string; town: number | null}> {
  const w = g.world
  if (co === 'przystanki') {
    for (const id of w.stops.get(p.id) ?? []) {
      const s = w.stations.get(id)
      if (s) yield {id, type: stopTypeOf(s).id, name: s.name, x: s.x + 0.5, y: s.y + 0.5, town: s.town}
    }
    return
  }
  for (const id of w.estates.get(p.id) ?? []) {
    const b = w.buildings.get(id)
    if (!b) continue
    const pol = buildingType(b.type).size / 2
    yield {id, type: b.type, x: b.x + pol, y: b.y + pol, town: b.town, ...(b.budowa && {budowa: true as const})}
  }
}

/** Najbliższa miejscowość z tych, które gracz już widział; sąsiednie budynki pytają o to samo */
function miejscowosc(g: Game, p: Player): (x: number, y: number, town: number | null) => string | undefined {
  const explored = g.sessions.get(p.id)?.explored
  const znane = [...g.world.towns.values()].filter(t => explored?.has(chunkAt(t.x, t.y)))
  const blisko = new Map<number, string | undefined>()
  return (x, y, town) => {
    const swoja = town === null ? undefined : g.world.towns.get(town)
    if (swoja) return swoja.name
    const key = chunkAt(x, y)
    if (!blisko.has(key)) {
      let best: string | undefined
      let near = OKOLICA
      for (const t of znane) {
        const far = distance(t.x, t.y, x, y)
        if (far >= near) continue
        near = far
        best = t.name
      }
      blisko.set(key, best)
    }
    return blisko.get(key)
  }
}

/** Liczy to serwer, bo przeglądarka zna tylko najbliższą okolicę, a imperium stoi na całej mapie */
function ileMam(g: Game, p: Player, co: CoMam, type: string): IleMam {
  const ile: IleMam['ile'] = {}
  const sztuki: (MojaSztuka & {town: number | null})[] = []
  for (const {type: jaki, ...sztuka} of moje(g, p, co)) {
    const razem = (ile[jaki] ??= [0, 0])
    razem[sztuka.budowa ? 1 : 0]++
    if (jaki === type) sztuki.push(sztuka)
  }
  if (!type) return {ile}
  const gdzie = miejscowosc(g, p)
  const daleko = (s: MojaSztuka): number => distance(s.x, s.y, p.x, p.y)
  const lista = sztuki
    .sort((a, b) => daleko(a) - daleko(b))
    .slice(0, NAJWIECEJ)
    .map(({town, ...s}): MojaSztuka => {
      const miasto = gdzie(s.x, s.y, town)
      return {...s, ...(miasto && {miasto})}
    })
  return {ile, lista, ...(sztuki.length > lista.length && {dalej: sztuki.length - lista.length})}
}

export const doMam: Doer = (g, p, a) =>
  a.t === 'ile-mam' ? {ok: true, mam: ileMam(g, p, a.co === 'przystanki' ? 'przystanki' : 'budynki', text(a.type))} : undefined
