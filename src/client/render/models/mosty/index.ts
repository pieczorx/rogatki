import {bridgeType} from '../../../../shared/catalog/mosty.ts'
import type {Shape} from '../../kit.ts'
import {type Glim, type Load, Span} from './klocki.ts'
import {fort, glenfajnal, kozlowy, kratownica, stanczyki, tczew} from './kolejowe.ts'
import {drewniany, kamienie, kamienny, kladka, kryty, linowa, patyki, zelbet, zwodzony} from './proste.ts'
import {dlonie, karola, rialto, smok, taler, wekio} from './swiat.ts'
import {akaszi, bruklin, eresund, golden, mijo, podwieszany, swietokrzyzak, sydnej} from './wiszace.ts'

export type {Glim, Load} from './klocki.ts'

const DRAW: Readonly<Record<string, (b: Span) => void>> = {
  patyki,
  kamienie,
  kladka,
  linowa,
  rialto,
  wekio,
  dlonie,
  drewniany,
  zwodzony,
  kryty,
  karola,
  taler,
  swietokrzyzak,
  smok,
  golden,
  mijo,
  kozlowy,
  kratownica,
  stanczyki,
  glenfajnal,
  fort,
  kamienny,
  zelbet,
  tczew,
  podwieszany,
  bruklin,
  sydnej,
  eresund,
  akaszi
}

export interface BridgeModel {
  shape: Shape
  lamps: readonly Glim[]
}

const made = new Map<string, BridgeModel>()

/** Cały most od brzegu do brzegu: środek w zerze, oś X wzdłuż przeprawy, wysokości od poziomu świata */
export function bridgeModel(id: string, n: number, diagonal = false, load: Load = 'goly'): BridgeModel {
  const key = `${id} ${n} ${diagonal} ${load}`
  const known = made.get(key)
  if (known) return known
  const draw = DRAW[id]
  if (!draw) throw new Error(`Most bez modelu: ${id}`)
  const b = new Span(bridgeType(id), n, diagonal, load)
  draw(b)
  const out = {shape: b.s, lamps: b.lamps}
  made.set(key, out)
  return out
}
