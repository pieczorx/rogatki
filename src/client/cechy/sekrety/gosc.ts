import {type Mesh, Vector3} from 'three'
import type {BuildingInfo} from '../../../shared/protocol.ts'
import {lamps} from '../../render/lamps.ts'
import {poseOf} from '../../render/town.ts'
import * as M from './modele.ts'
import {type Okno, wSwiecie} from './okna.ts'
import type {Scena} from './pomoc.ts'

const {sin, cos, min} = Math
const punkt = new Vector3()

/** Ktoś, kto wygląda z prawdziwego okna budynku: za szybą zapala się światło, a nad parapetem jest głowa i ręka */
export interface Gosc {
  /** Wnętrze za szybą, w wymiarach okna; można do niego dołożyć firanki */
  wneka: Mesh
  /** Gdzie stawiać dymek */
  x: number
  y: number
  z: number
  /** `wyszedl` od 0 (siedzi w środku) do 1 (wychyla się), `macha` w sekundach albo null */
  ustaw(wyszedl: number, macha: number | null): void
}

export function goscWOknie(s: Scena, b: BuildingInfo, o: Okno): Gosc {
  const p = poseOf(b)
  const turn = p.turn + o.turn
  const v = b.id % 3
  wSwiecie(p, o, punkt)
  const wneka = s.postaw('okno-wneka', M.wneka)
  const ktos = s.postaw(`popiersie${v}`, () => M.popiersie(v))
  const reka = s.postaw(`reka${v}`, () => M.reka(v))
  wneka.add(ktos, reka)
  wneka.position.set(punkt.x + sin(turn) * 0.006, punkt.y, punkt.z + cos(turn) * 0.006)
  wneka.rotation.y = turn
  wneka.scale.set(o.w, o.h, 1)
  // W środku wszystko ma wymiary okna, więc człowieka trzeba rozprostować z powrotem
  const k = min(o.w, o.h) * 1.3
  for (const m of [ktos, reka]) m.scale.set(k / o.w, k / o.h, k)
  const swiatlo = {
    x: punkt.x + sin(turn) * 0.35,
    z: punkt.z + cos(turn) * 0.35,
    y: punkt.y,
    r: 0.9,
    color: '#ffe0a0',
    power: 1.2,
    own: true
  }
  return {
    wneka,
    x: punkt.x,
    y: punkt.y + o.h / 2 + 0.22,
    z: punkt.z,
    ustaw(wyszedl, macha) {
      const dol = -0.5 + (1 - wyszedl) * -0.5
      // Wychyla się trochę za framugę, inaczej szprosy zasłoniłyby mu oczy
      ktos.position.set(-0.06, dol, 0.012 * wyszedl)
      reka.position.set((0.17 * k) / o.w, dol + (0.2 * k) / o.h, 0.02 + 0.012 * wyszedl)
      reka.rotation.z = macha === null ? -0.9 : -0.35 + sin(macha * 11) * 0.45
      ktos.visible = reka.visible = wyszedl > 0.05
      lamps.flash(swiatlo)
    }
  }
}
