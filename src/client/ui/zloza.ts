import {BUILDING_LIST} from '../../shared/catalog/buildings.ts'
import {chunkAt} from '../../shared/geo.ts'
import {type Msg, tr} from '../../shared/i18n/tlumacz.ts'
import {windTo} from '../../shared/miasta.ts'
import type {Deposit, Resource} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {towarMalymi} from './budynki.ts'
import type {Cel} from './drogowskaz.ts'
import {mojeMiejsce} from './pamiec.ts'

/** Odkryte złoże da się pokazać palcem. O bliższym, którego nikt tu nie widział, ludzie mówią tylko, w którą to stronę. */
export interface Zloza {
  cel: Cel | null
  strona: Msg | null
}

const WOKOL = [70, 200, 600]

export function najblizszeZloze(resource: Resource): Zloza {
  const {x, y} = mojeMiejsce()
  for (const r of WOKOL) {
    let znane: Deposit | null = null
    let nieznane: Deposit | null = null
    let [blisko, blizej] = [r, r]
    for (const d of world.gen.zlozaIn(resource, x - r, y - r, x + r, y + r)) {
      if (world.occupied(d.x, d.y)) continue
      const far = Math.hypot(d.x - x, d.y - y)
      if (world.explored.has(chunkAt(d.x, d.y))) {
        if (far < blisko) [znane, blisko] = [d, far]
      } else if (far < blizej) [nieznane, blizej] = [d, far]
    }
    if (!znane && r !== WOKOL.at(-1)) continue
    const {id: type} = BUILDING_LIST.find(b => b.deposit === resource)!
    return {
      cel: znane && {id: -1, type, x: znane.x + 1, y: znane.y + 1, nazwa: tr('Złoże: {co}', {co: towarMalymi(resource)})},
      strona: nieznane && blizej < blisko ? windTo(nieznane.x - x, nieznane.y - y) : null
    }
  }
  return {cel: null, strona: null}
}
