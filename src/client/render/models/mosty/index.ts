import {bridgeType} from '../../../../shared/catalog/mosty.ts'
import {opens} from '../../../../shared/zwodzone.ts'
import {Shape} from '../../kit.ts'
import {czanakkale, fordon, grobla, pontony, rion, siedem, ubein} from './dlugie.ts'
import {type Glim, type Load, type Part, Span} from './klocki.ts'
import {fort, glenfajnal, kozlowy, kratownica, stanczyki, tczew} from './kolejowe.ts'
import {drewniany, kamienie, kamienny, kladka, kryty, linowa, patyki, zelbet, zwodzony} from './proste.ts'
import {type Gate, gatesOf, rogatki} from './rogatki.ts'
import {dlonie, karola, rialto, smok, taler, wekio} from './swiat.ts'
import {akaszi, bruklin, eresund, golden, mijo, podwieszany, swietokrzyzak, sydnej} from './wiszace.ts'

export type {Glim, Load, Part} from './klocki.ts'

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
  akaszi,
  ubein,
  pontony,
  grobla,
  fordon,
  siedem,
  rion,
  czanakkale
}

export interface BridgeModel {
  shape: Shape
  lamps: readonly Glim[]
  /** To, co rusza się osobno; pusto, gdy most jest jedną bryłą */
  parts: readonly Part[]
  gates: readonly Gate[]
}

const made = new Map<string, BridgeModel>()
const pictures = new Map<string, Shape>()

/** Most na kawałku rzeki, do obrazka w panelu */
export function bridgePicture(id: string, n: number): Shape {
  const key = `${id} ${n}`
  const known = pictures.get(key)
  if (known) return known
  const {carries} = bridgeType(id)
  const s = new Shape()
  s.as({season: 'czysty', gloss: 0.6}, q => q.box(0, -0.92, 0, n + 0.3, 0.7, 1.7, '#3f93ad', {top: '#58b0c4'}))
  for (const m of [-1, 1]) {
    s.box(m * (n / 2 + 0.55), -0.92, 0, 0.9, 0.92, 1.7, '#a9835a', {top: '#93c24f'})
    s.box(m * (n / 2 + 0.06), -0.92, 0, 0.14, 0.8, 1.7, '#dcc48e')
  }
  s.add(bridgeModel(id, n, false, carries.includes('auto') ? 'droga' : 'goly').shape)
  // Wycinek jeziora na obrazku jest płytszy niż prawdziwe, więc filary kończą się razem z nim
  for (let i = 1; i < s.position.length; i += 3) s.position[i] = Math.max(s.position[i]!, -0.92)
  pictures.set(key, s)
  return s
}

/**
 * Cały most od brzegu do brzegu: środek w zerze, oś X wzdłuż przeprawy, wysokości od poziomu świata. Z `loose` przęsła,
 * które się podnoszą, wychodzą z bryły do `parts`.
 */
export function bridgeModel(id: string, n: number, diagonal = false, load: Load = 'goly', loose = false): BridgeModel {
  const key = `${id} ${n} ${diagonal} ${load} ${loose}`
  const known = made.get(key)
  if (known) return known
  const draw = DRAW[id]
  if (!draw) throw new Error(`Most bez modelu: ${id}`)
  const b = new Span(bridgeType(id), n, diagonal, load, loose)
  draw(b)
  if (opens(id)) rogatki(b, !loose)
  const out = {shape: b.s, lamps: b.lamps, parts: b.parts ?? [], gates: opens(id) ? gatesOf(b) : []}
  made.set(key, out)
  return out
}
