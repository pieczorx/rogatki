import type {Matrix4, Scene} from 'three'
import {statekType} from '../../../shared/catalog/statki.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {clamp} from '../../../shared/geo.ts'
import type {StatekInfo} from '../../../shared/protocol.ts'
import {towaryNaKolach} from '../../../shared/zapelnienie.ts'
import {world} from '../../world.ts'
import {type Baked, bake} from '../vehicles/bryla.ts'
import {Fleet, STATE} from '../vehicles/fleet.ts'
import {LADOWNIE, ladunekStatku} from './ladownie.ts'

/** Tyle ładowni na sekundę przybywa na oczach, jak w wagonach */
const TEMPO = 0.45

/** Co i ile płynie: towar właściciela albo ten z kursu */
export function naPokladzie(info: StatekInfo): {goods: Goods; fill: number} | null {
  const hold = statekType(info.type).hold ?? 0
  if (info.cargo && info.cargo.n > 0) return {goods: info.cargo.goods, fill: clamp(info.cargo.n / Math.max(1, hold), 0, 1)}
  const kurs = info.kurs && towaryNaKolach(info.kurs.cars)[0]
  return kurs ? {goods: kurs.goods, fill: clamp(kurs.n / Math.max(1, kurs.room || hold), 0, 1)} : null
}

/** Towar w odkrytych ładowniach. Płynie razem z kadłubem, więc kołysze się tak samo. */
export class TowarNaPokladzie {
  readonly #flota: Fleet
  readonly #modele = new Map<string, Baked | null>()
  /** Co widać na którym statku; towar zmienia się dopiero, gdy stary zniknie */
  readonly #widac = new Map<number, {goods: Goods; fill: number}>()
  readonly #stan = new Float32Array(STATE)

  constructor(scene: Scene) {
    this.#flota = new Fleet(scene)
    this.#stan[6] = 1
    world.on('statek-gone', id => this.#widac.delete(id))
    world.on('reset', () => this.#widac.clear())
  }

  begin(): void {
    this.#flota.begin()
  }

  poloz(info: StatekInfo, matrix: Matrix4, dt: number): void {
    if (!LADOWNIE[info.type]) return
    const jest = naPokladzie(info)
    let w = this.#widac.get(info.id)
    if (!w) {
      if (!jest) return
      // Statek, który dopiero wpłynął w kadr, był już załadowany
      this.#widac.set(info.id, (w = {...jest}))
    }
    if (jest && w.fill <= 0) w.goods = jest.goods
    const ma = jest?.goods === w.goods ? Math.max(0.02, jest.fill) : 0
    w.fill += clamp(ma - w.fill, -dt * TEMPO, dt * TEMPO)
    if (w.fill <= 0.001) {
      w.fill = 0
      return
    }
    const klucz = `${info.type}${w.goods}`
    let model = this.#modele.get(klucz)
    if (model === undefined) {
      const s = ladunekStatku(info.type, w.goods)
      this.#modele.set(klucz, (model = s && bake(s)))
    }
    if (!model) return
    const e = matrix.elements
    if (!this.#flota.sees(e[12], e[13], e[14], statekType(info.type).length / 2 + 1)) return
    this.#stan[3] = w.fill
    this.#flota.put(model, matrix, this.#stan, this.#flota.distance(e[12], e[13], e[14]))
  }

  end(): void {
    this.#flota.end()
  }
}
