import {buildingType} from '../../../shared/catalog/buildings.ts'
import {Shape} from '../kit.ts'
import {MODELE_CHATY} from './budynki/chaty.ts'
import {MODELE_CUDA} from './budynki/cuda.ts'
import {MODELE_CUDASWIATA} from './budynki/cudaswiata.ts'
import {MODELE_DOMY} from './budynki/domy.ts'
import {MODELE_MAGAZYNY} from './budynki/magazyny.ts'
import {MODELE_MODA} from './budynki/moda.ts'
import {MODELE_KURORTY_MORSKIE} from './budynki/morze-goscie.ts'
import {MODELE_MORZE} from './budynki/morze-praca.ts'
import {MODELE_ROPA} from './budynki/morze-ropa.ts'
import {MODELE_NOWE_DOMY} from './budynki/nowe-domy.ts'
import {MODELE_PALIWA} from './budynki/paliwa.ts'
import {MODELE_PORTY} from './budynki/porty.ts'
import {MODELE_PUBLICZNE} from './budynki/publiczne.ts'
import {MODELE_SALONY} from './budynki/salony.ts'
import {MODELE_SKLEPY} from './budynki/sklepy.ts'
import {MODELE_TRAMWAJE} from './budynki/tramwaje.ts'
import {MODELE_USLUGI} from './budynki/uslugi.ts'
import {MODELE_WIEZOWCE} from './budynki/wiezowce.ts'
import {MODELE_ZAJEZDNIE} from './budynki/zajezdnie.ts'
import * as domy from './homes.ts'
import * as handel from './miasto/handel.ts'
import {partsOf} from './miasto/klocki.ts'
import * as rozrywka from './miasto/rozrywka.ts'
import * as technika from './miasto/technika.ts'
import * as urzedy from './miasto/urzedy.ts'
import * as kurorty from './resorts.ts'
import * as fabryki from './works.ts'

export {CAR_VARIANTS, carName, carShape} from './cars.ts'
export {kamienicaRog} from './homes.ts'
export {type Part, partsOf, type Spot, spotsOf} from './miasto/klocki.ts'
export {depositShape, fieldShape, rockShape, type TreeKind, treeShape} from './nature.ts'
export {type PropKind, propShape} from './props.ts'
export {stationModel, stationShape} from './stations.ts'
export {barrierArm, BARRIER_HEIGHT, BARRIERS, CROSSING_LIGHTS, crossingShape, portalShape} from './track.ts'

/** Nazwa funkcji z modelem jest identyfikatorem budynku z katalogu */
const {kamienicaRog: _corner, ...houses} = domy
const {windbreak: _windbreak, ...resorts} = kurorty
const {stack: _stack, factoryPanes: _panes, sawtooth: _sawtooth, ...zaklady} = fabryki
const BUILT: Record<string, (seed: number) => Shape> = {
  ...houses,
  ...handel,
  ...urzedy,
  ...rozrywka,
  ...technika,
  ...resorts,
  ...zaklady,
  ...MODELE_CHATY,
  ...MODELE_DOMY,
  ...MODELE_WIEZOWCE,
  ...MODELE_CUDA,
  ...MODELE_CUDASWIATA,
  ...MODELE_SKLEPY,
  ...MODELE_PALIWA,
  ...MODELE_NOWE_DOMY,
  ...MODELE_PUBLICZNE,
  ...MODELE_USLUGI,
  ...MODELE_MODA,
  ...MODELE_SALONY,
  ...MODELE_PORTY,
  ...MODELE_TRAMWAJE,
  ...MODELE_ZAJEZDNIE,
  ...MODELE_MAGAZYNY,
  ...MODELE_ROPA,
  ...MODELE_MORZE,
  ...MODELE_KURORTY_MORSKIE
}

const tidied = new WeakSet<Shape>()

/** Przycina zieleń do płotu, żeby świerk nie wchodził sąsiadom w ścianę, i wyrzuca trójkąty bez pola */
function tidy(s: Shape, half: number): Shape {
  if (tidied.has(s)) return s
  tidied.add(s)
  const {position: p, normal: n, color: c, fx} = s
  let to = 0
  for (let t = 0; t < p.length; t += 9) {
    if (Math.hypot(n[t]!, n[t + 1]!, n[t + 2]!) < 0.5) continue
    for (let i = t; i < t + 9; i++) {
      const green = c[i - (i % 3) + 1]! > c[i - (i % 3)]! && c[i - (i % 3) + 1]! > c[i - (i % 3) + 2]!
      p[to + i - t] = green && i % 3 !== 1 ? Math.max(-half, Math.min(half, p[i]!)) : p[i]!
      n[to + i - t] = n[i]!
      c[to + i - t] = c[i]!
    }
    for (let i = 0; i < 12; i++) fx[(to / 9) * 12 + i] = fx[(t / 9) * 12 + i]!
    to += 9
  }
  p.length = n.length = c.length = to
  fx.length = (to / 9) * 12
  return s
}

/** Budynek bez ruchomych części: te są osobno w `partsOf`, a plamy światła w `spotsOf` */
export function buildingModel(type: string, seed: number): Shape {
  const made = BUILT[type]
  if (!made) throw new Error(`Budynek bez modelu: ${type}`)
  return tidy(made(seed), buildingType(type).size / 2 + 0.04)
}

const whole = new WeakMap<Shape, Shape>()

/** Budynek na środku swojego kwadratu, frontem do +Z, z częściami ruchomymi w spoczynku */
export function buildingShape(type: string, seed: number): Shape {
  const still = buildingModel(type, seed)
  const parts = partsOf(still)
  if (!parts.length) return still
  let all = whole.get(still)
  if (!all) {
    all = new Shape().add(still)
    for (const p of parts) all.add(p.shape, p.x, p.y, p.z, p.turn)
    whole.set(still, all)
  }
  return all
}
