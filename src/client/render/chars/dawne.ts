import type {Garment} from '../../../shared/catalog/ubrania.ts'
import type {GlassesId, HatId, OutfitId} from '../../../shared/characters.ts'
import {putGlasses} from './glasses.ts'
import {hatOf, putHat} from './hats.ts'
import {type Cut, type HumanRig, type Piece, sleeves, trousers} from './krawiec.ts'
import {hand} from './czlowiek.ts'
import {shoe} from './kroje-dodatki.ts'
import {outfitOf, putOutfit} from './outfits.ts'

/** `hat:korona` -> ['hat', 'korona'] */
const split = (g: Garment): [string, string] => (g.old ?? g.id).split(':') as [string, string]

/** Które z dawnych strojów okrywają cały tors razem z szyją */
const WHOLE = new Set<OutfitId>(['dres', 'garnitur', 'goralski', 'mundur', 'pizama', 'pszczola', 'sweter'])

function covers(g: Garment): readonly Piece[] {
  const [kind, id] = split(g)
  if (kind === 'hat') return hatOf(id as HatId)?.ears === 3 ? ['wlosy-gora', 'uszy'] : ['wlosy-gora']
  if (kind !== 'outfit') return []
  const {sleeve, trousers: legs, shoes, gloves} = outfitOf(id as OutfitId)?.dress ?? {}
  return [
    ...(WHOLE.has(id as OutfitId) ? (['tors', 'pas', 'dol'] as const) : []),
    ...(sleeve ? (['ramie', 'przedramie', 'rekaw', 'rekaw-dol'] as const) : []),
    ...(legs ? (['biodra', 'udo', 'lydka', 'nogawka', 'nogawka-dol'] as const) : []),
    ...(shoes ? (['stopa'] as const) : []),
    ...(gloves ? (['dlon'] as const) : [])
  ]
}

/** Zwierzęta rysują rękawy i nogawki same, a człowiekowi trzeba je doszyć */
function outfit(rig: HumanRig, id: OutfitId): void {
  const {sleeve, trousers: legs, shoes, gloves} = outfitOf(id)?.dress ?? {}
  if (legs) trousers(rig, legs)
  if (sleeve) sleeves(rig, sleeve)
  if (gloves) hand(rig, gloves, 0.14)
  if (shoes && !rig.hides('stopa')) shoe(rig, shoes)
  putOutfit(rig, id)
}

/** Czapki, okulary i stroje z pierwszej wersji, przymierzone na człowieka */
export const OLD_CUT: Cut = {
  covers,
  adds: {},
  make: (rig, g) => {
    const [kind, id] = split(g)
    if (kind === 'hat') putHat(rig, id as HatId)
    else if (kind === 'glasses') putGlasses(rig, id as GlassesId)
    else outfit(rig, id as OutfitId)
  },
  move: g => (split(g)[0] === 'hat' ? (hatOf(split(g)[1] as HatId)?.move ?? null) : null),
  flaps: g => split(g)[0] === 'outfit' && outfitOf(split(g)[1] as OutfitId)?.flaps === true
}
