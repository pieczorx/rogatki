import {autoType} from '../../shared/catalog/auta.ts'
import {audio, type LoopHandle} from '../audio/audio.ts'
import type {NowaPetla} from '../audio/nowe.ts'
import {type ParkedAuto, world} from '../world.ts'

/** Tyle silników i tyle syren słychać naraz; reszta i tak zlałaby się w szum */
const ENGINES = 4
const SIRENS = 2

const engineOf = (a: ParkedAuto): NowaPetla => {
  const {fuel, body} = autoType(a.info.type)
  return fuel !== 'benzyna' ? 'silnik-elektryczny' : body === 'sportowe' || body === 'hiper' ? 'silnik-sportowy' : 'silnik'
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
        const k = Math.min(1, Math.abs(a.v) / autoType(a.info.type).speed)
        const dry = a.info.id === mine && a.info.fuel === 0
        return {volume: dry ? 0 : 0.22 + k * 0.4, rate: 0.7 + k * 1.05}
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
    name: (a: ParkedAuto) => NowaPetla,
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
