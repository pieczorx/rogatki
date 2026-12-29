import {vehicle} from '../../shared/catalog/vehicles.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Effect} from '../../shared/protocol.ts'
import {BUMP_SPEED, signalKey} from '../../shared/semafory.ts'
import {audio, type LoopHandle} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {Cranes} from '../render/dzwig.ts'
import {Scrap} from '../render/szczatki.ts'
import {act, actions, type Prompt, toast, ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

const CRASHED = [tr('ŁUBUDU!'), tr('BUUUM!'), tr('TRRRACH!'), tr('ZGRRRZYT!')]
const BUMPED = [tr('Halo, zajęte!'), tr('Puk, puk!'), tr('Tu się stoi!'), tr('Ostrożnie, świeży lakier!')]
const any = (list: readonly string[]): string => list[Math.floor(Math.random() * list.length)]!

/** Semafory, kraksy i dźwig, który po nich sprząta */
export const kolej: NowaCecha = ({scene, view, self}) => {
  const {puffs, floats, stage, trains} = view
  const cranes = new Cranes(scene, puffs)
  const scrap = new Scrap(scene)
  const engines = new Map<number, LoopHandle>()
  const lights = new Map<number, boolean>()

  world.on('signal', s => {
    const key = signalKey(s.x, s.y, s.dir)
    const before = lights.get(key)
    lights.set(key, s.red)
    if (before !== undefined && before !== s.red && Math.hypot(s.x - self.x, s.y - self.y) < 16)
      audio.at('semafor', s.x, s.y, {volume: 0.6})
  })
  world.on('signal-gone', s => void lights.delete(signalKey(s.x, s.y, s.dir)))

  const crash = (e: Extract<Effect, {t: 'czolowka'}>): void => {
    const {x, y, v} = e
    const h = world.ground(x, y) + 0.4
    const near = Math.hypot(x - self.x, y - self.y)
    const mine = e.trains.includes(ui.me?.riding ?? -1) || e.trains.some(id => world.trains.get(id)?.owner === ui.me?.id)
    if (v < BUMP_SPEED) {
      audio.at('bum', x, y, {volume: 0.3, rate: 1.6})
      puffs.burst(x, h, y, 5, 0.8, ['#ffd070', '#ffffff'], {kind: 'iskra', size: 0.09, vy: 1, fall: 5, life: 0.4})
      floats.say(x, h + 0.9, y, any(BUMPED), 2)
      if (near < 6) stage.shake(0.15)
      return
    }
    const force = Math.min(1, v / 14)
    audio.at('bum', x, y, {volume: 0.7})
    audio.at('czolowka', x, y)
    audio.at('szczatki', x, y, {delay: 450})
    const tones = e.trains.flatMap(id => {
      const car = world.trains.get(id)?.cars[0]
      if (!car) return []
      const look = car.paint ?? vehicle(car.type).look.colors
      return [look.body, look.accent]
    })
    scrap.throw(x, h, y, v, tones.length ? tones : ['#8d97a5'])
    puffs.burst(x, h, y, 14 + force * 12, 2 + force * 1.6, ['#ffd070', '#ff9a3a', '#ffffff'], {
      kind: 'iskra',
      size: 0.14,
      vy: 3,
      fall: 7,
      life: 0.9
    })
    puffs.burst(x, h, y, 12 + force * 10, 1.6 + force, ['#4a4852', '#8b8794', '#d9c9a8'], {size: 0.3, grow: 3.2, vy: 1.4, life: 1.6})
    puffs.burst(x, h - 0.2, y, 8, 1.2, ['#ff8a2a', '#ffc45a'], {size: 0.26, grow: 1.8, vy: 1.2, life: 0.45})
    floats.add(x, h + 1.3, y, any(CRASHED), 'krzyk', {size: 1.5, life: 1.8, rise: 0.4})
    if (near < 45) stage.shake((near < 10 ? 1.6 : near < 24 ? 0.7 : 0.25) * (0.5 + force * 0.5))
    if (mine && near < 20) pad.wzor('eksplozja')
  }

  return {
    offers(): Prompt[] {
      const {drive} = ui
      const t = drive && world.trains.get(drive.train)
      // Autobus czeka na zwykłych światłach, które i tak zaraz się zmienią
      if (!drive || drive.speed > 0.04 || t?.status !== 'czerwone' || t.layer === 'bus') return []
      const run = async (): Promise<void> => {
        if (!(await act({t: 'na-czerwonym'}))) return
        toast(tr('Na własną odpowiedzialność: za kraksę po czerwonym płaci ten, kto przejechał.'))
        actions.throttle(1)
      }
      return [{id: 'czerwone', icon: 'krzyk', text: tr('Jedź na czerwonym'), run: () => void run()}]
    },
    effect(e) {
      if (e.t === 'czolowka') crash(e)
    },
    update(f) {
      cranes.update(f.dt, f.time, trains)
      scrap.update(f.dt)
      for (const [id, at] of cranes.busy) if (!engines.has(id)) engines.set(id, audio.loop('dzwig', {...at, volume: 0.6}))
      for (const [id, loop] of engines) {
        if (cranes.busy.has(id)) continue
        loop.stop(500)
        engines.delete(id)
      }
    }
  }
}
