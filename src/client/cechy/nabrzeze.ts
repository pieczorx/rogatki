import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {dojazdDo} from '../../shared/przystanki.ts'
import {bezAut} from '../plany/konce.ts'
import {Dymek} from '../render/dymek.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Z tylu pól kierowca widzi już słupki i zastanawia się, którędy na prom */
const BLISKO = 1.7
const SPRAWDZA_MS = 400

/** Kto podjedzie autem pod dworzec bez rampy, temu słupki mówią w dymku, czemu nie wjedzie i gdzie jest wjazd na prom */
export const nabrzeze: NowaCecha = ({scene, self}) => {
  let dymek: Dymek | null = null
  let sprawdzone = 0
  let gdzie: {x: number; y: number} | null = null

  function bezWjazdu(): typeof gdzie {
    if (ui.me?.auto == null) return null
    for (const s of world.stations.values()) {
      if (s.layer !== 'woda' || Math.abs(s.x - self.x) > 9 || Math.abs(s.y - self.y) > 9) continue
      const kind = stopTypeOf(s)
      if (kind.auta || kind.morski || kind.rampa?.tylko) continue
      const at = dojazdDo(s)
      if (Math.hypot(at.x + 0.5 - self.x, at.y + 0.5 - self.y) < BLISKO) return at
    }
    return null
  }

  return {
    update(f) {
      if (f.now - sprawdzone > SPRAWDZA_MS) {
        sprawdzone = f.now
        gdzie = bezWjazdu()
      }
      if (gdzie) {
        dymek ??= new Dymek(scene)
        dymek.pokaz(bezAut(), gdzie.x + 0.5, world.ground(gdzie.x + 0.5, gdzie.y + 0.5) + 0.9, gdzie.y + 0.5, f.now)
      } else if (dymek) {
        dymek.usun()
        dymek = null
      }
    }
  }
}
