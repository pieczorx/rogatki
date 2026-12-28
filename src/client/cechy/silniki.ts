import {autoType} from '../../shared/catalog/auta.ts'
import {audio, type LoopHandle, type LoopName} from '../audio/audio.ts'
import {type ParkedAuto, world} from '../world.ts'

/** Tyle silników i tyle syren słychać naraz; reszta i tak zlałaby się w szum */
const ENGINES = 4
const SIRENS = 2

const engineOf = (a: ParkedAuto): LoopName => {
  const {fuel, body} = autoType(a.info.type)
  return fuel !== 'benzyna' ? 'silnik-elektryczny' : body === 'sportowe' || body === 'hiper' ? 'silnik-sportowy' : 'silnik'
}

/** Cztery biegi, po każdym obroty spadają; prąd biegów nie ma */
export function revs(share: number, electric: boolean): number {
  if (electric) return 0.6 + share * 1.2
  if (share < 0.02) return 0.6
  const gear = Math.min(3.99, share * 4)
  return 0.75 + (gear % 1) * 0.6 + Math.floor(gear) * 0.1
}

export class Silniki {
  readonly #engines = new Map<number, LoopHandle>()
  readonly #sirens = new Map<number, LoopHandle>()

  update(x: number, y: number, mine: number | null): void {
    const near = [...world.autos.values()]
      .filter(a => a.info.driver)
      .map(a => ({a, far: a.info.id === mine ? 0 : Math.hypot(a.x - x, a.y - y)}))
      .filter(o => o.far < 32)
      .sort((m, n) => m.far - n.far)
    this.#play(
      this.#engines,
      near.slice(0, ENGINES).map(o => o.a),
      engineOf,
      a => {
        const type = autoType(a.info.type)
        const share = Math.min(1, Math.abs(a.v) / type.speed)
        const own = a.info.id === mine
        // Cudze auta ciszej, bo słychać je wszystkie naraz
        const volume = own && a.info.fuel === 0 ? 0 : own ? 0.26 + share * 0.26 : 0.18 + share * 0.17
        return {volume, rate: revs(share, type.fuel !== 'benzyna')}
      }
    )
    const wailing = near.filter(o => o.a.info.siren).slice(0, SIRENS)
    this.#play(
      this.#sirens,
      wailing.map(o => o.a),
      () => 'syrena',
      () => ({volume: 0.55, rate: 1})
    )
  }

  #play(
    loops: Map<number, LoopHandle>,
    list: ParkedAuto[],
    name: (a: ParkedAuto) => LoopName,
    how: (a: ParkedAuto) => {volume: number; rate: number}
  ): void {
    const heard = new Set<number>()
    for (const a of list) {
      const {id} = a.info
      heard.add(id)
      let loop = loops.get(id)
      if (!loop) loops.set(id, (loop = audio.loop(name(a), {volume: 0, x: a.x, y: a.y})))
      loop.set({...how(a), x: a.x, y: a.y})
    }
    for (const [id, loop] of loops) {
      if (heard.has(id)) continue
      loop.stop(400)
      loops.delete(id)
    }
  }
}
