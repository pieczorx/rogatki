import {REACH} from '../../shared/balance.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {TrainInfo} from '../../shared/protocol.ts'
import {airOf} from '../../shared/zegluga.ts'
import {Dymek} from '../render/dymek.ts'
import {act, openPanel, type Prompt, ui} from '../state.ts'
import {zdanie} from '../ui/slowa.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Dalej niż tyle pól od środka ekranu dymków i tak nie widać */
const WIDAC = 70

/** Mój pojazd, który stoi dłużej niż chwilę, mówi w dymku dlaczego, a cudzy, który stoi na moim torze, da się odesłać */
export const postoj: NowaCecha = ({scene, view, self}) => {
  const {trains} = view
  const dymki = new Map<number, Dymek>()

  /** Pociąg z maszynistą zaraz sam odjedzie, chyba że nie ma dokąd */
  const zawadza = (t: TrainInfo | undefined): t is TrainInfo =>
    t !== undefined && t.gosc !== undefined && t.gosc === ui.me?.id && (!t.driver || !!t.powod)

  return {
    offers(): Prompt[] {
      if (ui.me?.riding !== null) return []
      const t = trains
        .near(self.x, self.y, REACH + 1)
        .map(id => world.trains.get(id))
        .find(zawadza)
      if (!t) return []
      const text = tr('Odeślij: {nazwa}', {nazwa: tr(t.name)})
      return [{id: `odeslij${t.id}`, icon: 'laweta', text, run: () => void act({t: 'odeslij', train: t.id})}]
    },
    select(at) {
      const id = trains.at(at.x, at.y, 0.45)
      const t = id === null ? undefined : world.trains.get(id)
      if (!zawadza(t)) return false
      openPanel({kind: 'pociag', id: t.id})
      return true
    },
    update(f) {
      const mow = (t: TrainInfo, x: number, y: number, z: number): void => {
        let dymek = dymki.get(t.id)
        if (!dymek) dymki.set(t.id, (dymek = new Dymek(scene)))
        dymek.pokaz(zdanie(t.powod!.text), x, z, y, f.now)
      }
      for (const b of world.statki.values()) {
        const {kurs, owner, type} = b.info
        if (!kurs?.powod || owner !== ui.me?.id || Math.hypot(b.x - f.x, b.y - f.y) > WIDAC) continue
        mow(kurs, b.x, b.y, airOf(statekType(type)) + 0.7 * f.grow)
      }
      for (const t of world.trains.values()) {
        if (!t.powod || t.owner !== ui.me?.id) continue
        const spot = trains.spot(t.id, (trains.consist(t.id)?.lead.look.length ?? 0) / 2)
        if (!spot || Math.hypot(spot.x - f.x, spot.y - f.y) > WIDAC || (t.id === f.riding && ui.eyes)) continue
        // Nad tabliczką z nazwą i liczbą ludzi, która wisi tuż nad dachem
        mow(t, spot.x, spot.y, spot.z + trains.roof(t.id) + 0.7 * f.grow)
      }
      for (const [id, dymek] of dymki) {
        if (dymek.kiedy === f.now) continue
        dymek.usun()
        dymki.delete(id)
      }
    }
  }
}
