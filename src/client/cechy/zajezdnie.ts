import {gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {farFrom} from '../../shared/jazda.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import {zajezdnia} from '../../shared/zajezdnie.ts'
import {openPanel, ui} from '../state.ts'
import {kupCo} from '../ui/lada.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

const PRZY = 2.6

/** Własna zajezdnia zaprasza do środka: pojazd z niej wychodzi taniej niż z przystanku */
export const zajezdnie: NowaCecha = ({self}) => {
  function near(): BuildingInfo | null {
    for (const b of world.buildings.values()) {
      if (b.owner !== ui.me?.id || Math.abs(b.x - self.x) > 12 || Math.abs(b.y - self.y) > 12) continue
      if (zajezdnia(b.type) && gotowy(b) && farFrom(buildingType(b.type), b, self.x, self.y) < PRZY) return b
    }
    return null
  }
  return {
    offers() {
      const {me} = ui
      if (!me || me.riding !== null || me.auto !== null || me.trial || ui.tool) return []
      const b = near()
      if (!b) return []
      return [
        {
          id: `zajezdnia${b.id}`,
          icon: 'sklep',
          text: kupCo(zajezdnia(b.type)!.klasy),
          run: () => openPanel({kind: 'sklep', depot: b.id})
        }
      ]
    }
  }
}
