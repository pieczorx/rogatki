import type {Shape} from '../kit.ts'
import {blok, dom, kamienica, wiezowiec} from './homes.ts'
import {aquapark, hotel, osrodek, smazalnia} from './resorts.ts'
import {park, pomnik, stadion, szkola, targ} from './services.ts'
import {huta, jubiler, kombajn, kopalnia, odkrywka, pierogarnia, polawiacz, stolarnia, wyrab} from './works.ts'

export {CAR_VARIANTS, carName, carShape} from './cars.ts'
export {depositShape, fieldShape, rockShape, type TreeKind, treeShape} from './nature.ts'
export {type PropKind, propShape} from './props.ts'
export {stationShape} from './stations.ts'
export {barrierArm, BARRIER_HEIGHT, BARRIERS, bridgeShape, CROSSING_LIGHTS, crossingShape, portalShape} from './track.ts'

const BUILT: Record<string, (seed: number) => Shape> = {
  aquapark,
  blok,
  dom,
  hotel,
  huta,
  jubiler,
  kamienica,
  kombajn,
  kopalnia,
  odkrywka,
  osrodek,
  park,
  pierogarnia,
  polawiacz,
  pomnik,
  smazalnia,
  stadion,
  stolarnia,
  szkola,
  targ,
  wiezowiec,
  wyrab
}

/** Budynek na środku swojego kwadratu, frontem do +Z */
export function buildingShape(type: string, seed: number): Shape {
  const made = BUILT[type]
  if (!made) throw new Error(`Budynek bez modelu: ${type}`)
  return made(seed)
}
