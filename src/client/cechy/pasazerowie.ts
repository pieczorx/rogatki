import {REACH} from '../../shared/balance.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {TrainInfo} from '../../shared/protocol.ts'
import {aboard} from '../../shared/zapelnienie.ts'
import {audio} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {openPanel, type Prompt, ui} from '../state.ts'
import {stacjaPociagu} from '../ui/pamiec.ts'
import {sklepik} from '../ui/sklepik.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

const FULL = [tr('KOMPLET!'), tr('PEŁNO!'), tr('Ani szpilki!'), tr('Wciągnąć brzuchy!')]
/** Z tylu pól słychać rozmowy w wagonie */
const EARSHOT = 13

/** Gwar w wagonach, radość z kompletu i podpowiedź, gdy na peronie zostali ci, co się nie zmieścili */
export const pasazerowie: NowaCecha = ({view, self}) => {
  const {puffs, floats, trains} = view
  let talkAt = 0

  /** Ten pociąg jest pełny, a na peronie ktoś jeszcze czeka */
  const crowded = (t: TrainInfo): number | null => {
    if (t.owner !== ui.me?.id || !t.seats || aboard(t.passengers) < t.seats) return null
    const station = stacjaPociagu(t)
    return station?.waiting.some(([, n]) => n > 0) ? station.id : null
  }

  const cheer = (id: number): void => {
    const t = world.trains.get(id)
    const spot = trains.spot(id)
    if (!t || !spot || Math.hypot(spot.x - self.x, spot.y - self.y) > 40) return
    const mine = t.owner === ui.me?.id
    const h = spot.z + trains.roof(id)
    floats.add(spot.x, h + 0.7, spot.y, FULL[Math.floor(Math.random() * FULL.length)]!, 'krzyk', {
      size: mine ? 1.15 : 0.8,
      life: 1.9,
      rise: 0.5
    })
    puffs.burst(spot.x, h, spot.y, mine ? 22 : 9, 1.7, ['#d8322a', '#f7f5ee', '#f6c915', '#1f8f5f', '#3f9fc7'], {
      size: 0.1,
      grow: 1,
      vy: 3.6,
      fall: 6,
      life: 1.4
    })
    audio.at('smiech', spot.x, spot.y, {volume: mine ? 0.7 : 0.4})
    audio.at('smiech', spot.x, spot.y, {volume: 0.4, rate: 1.25, delay: 260})
    if (mine) pad.wzor('moneta')
  }

  return {
    offers(): Prompt[] {
      const me = ui.me
      if (!me) return []
      const near = me.riding === null ? trains.near(self.x, self.y, REACH) : [me.riding]
      for (const id of near) {
        const t = world.trains.get(id)
        const station = t && crowded(t)
        if (!t || station == null) continue
        const pull = vehicle(t.cars[0]!.type).pull ?? 0
        const more = t.cars.length - 1 < pull
        const text = more ? tr('Nie mieszczą się: dokup wagon') : tr('Nie mieszczą się: kup większy pociąg')
        const run = (): void => {
          if (more) sklepik.pociag = id
          openPanel({kind: 'sklep', station})
        }
        return [{id: 'wagon', icon: 'ludzie', text, run}]
      }
      return []
    },
    update(f) {
      for (const id of trains.filled.splice(0)) cheer(id)
      if (f.now < talkAt) return
      talkAt = f.now + 700 + Math.random() * 900
      let loudest = 0
      let at: {x: number; y: number} | null = null
      for (const t of world.trains.values()) {
        const people = aboard(t.passengers)
        if (!people || (t.status !== 'stacja' && t.id !== f.riding)) continue
        const spot = trains.spot(t.id, Math.random() * 1.5)
        const far = spot ? Math.hypot(spot.x - self.x, spot.y - self.y) : Infinity
        const loud = Math.min(1, people / Math.max(8, t.seats)) * (1 - far / EARSHOT)
        if (loud <= loudest) continue
        loudest = loud
        at = spot
      }
      if (at && Math.random() < 0.35 + loudest * 0.6)
        audio.at('mamrot', at.x, at.y, {volume: 0.15 + loudest * 0.45, rate: 0.85 + Math.random() * 0.5})
    }
  }
}
