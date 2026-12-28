import {type CutId, type Garment, garment} from '../../../shared/catalog/ubrania.ts'
import type {HumanLook, Slot} from '../../../shared/ludzie.ts'
import {B} from './bones.ts'
import type {Shape} from '../kit.ts'
import {Clay, type Ring, ringAt} from './clay.ts'
import {human} from './czlowiek.ts'
import {OLD_CUT} from './dawne.ts'
import type {HatMove} from './hats.ts'
import type {Cut, Girth, HumanRig, Piece} from './krawiec.ts'
import {EXTRA_CUTS} from './kroje-dodatki.ts'
import {CLOTHES_CUTS} from './kroje-ubran.ts'
import {finish} from './nadruki.ts'

/**
 * Rejestr krojów. Krój dostaje miary człowieka i opis ubrania, a dokłada bryły i mówi, co pod nim znika.
 * Tors, nogi, całość i wierzch są w kroje-ubran.ts, a buty, głowa, szyja, ręce i plecy w kroje-dodatki.ts.
 * Narzędzia (rękawy, nogawki, spódnica, tkanina dookoła tułowia) ma krawiec.ts.
 */
export const CUTS: Readonly<Partial<Record<CutId, Cut>>> = {...CLOTHES_CUTS, ...EXTRA_CUTS, dawne: OLD_CUT}

/** Od spodu do wierzchu: każda warstwa leży na poprzednich i może je zasłonić */
const LAYERS: readonly Slot[] = ['nogi', 'calosc', 'tors', 'stopy', 'wierzch', 'rece', 'szyja', 'plecy', 'oczy', 'glowa']

interface Worn {
  g: Garment
  cut: Cut
  covers: ReadonlySet<Piece>
}

/** Przebranie ma łeb z tego samego pluszu, chyba że ktoś włożył na głowę coś innego */
const headOf = (g: Garment | null | undefined): Cut | undefined => (g?.cut === 'kostium' ? CUTS.leb : undefined)

function wornBy(look: HumanLook): Worn[] {
  return LAYERS.flatMap(slot => {
    const own = garment(look.wear[slot])
    const g = own ?? (slot === 'glowa' ? garment(look.wear.calosc) : undefined)
    const cut = own ? CUTS[own.cut] : headOf(g)
    return g && cut ? [{g, cut, covers: new Set(typeof cut.covers === 'function' ? cut.covers(g) : cut.covers)}] : []
  })
}

const fatter = (list: readonly Girth[], by: number): readonly Girth[] => (by ? list.map(p => ({...p, r: p.r + by})) : list)

/** Kości, na których wiszą rzeczy, muszą gdzieś być także wtedy, gdy nic na nich nie wisi */
function hang({pivot, crown, wear, torso}: HumanRig): void {
  const back = ringAt(torso, wear.high)
  pivot[B.HAT] = pivot[B.SPIN] = pivot[B.SPIN2] = crown.at
  pivot[B.CAPE1] = pivot[B.CAPE2] = [0, wear.high, (back.z ?? 0) - back.b]
}

/** Te rzeczy pokazują wszystko, co mają do pokazania, dopiero od tyłu */
const FROM_BEHIND = new Set<CutId>(['plecak', 'skrzydla', 'gitara', 'peleryna'])

/** Samo ubranie, jak na niewidzialnym manekinie: tak wisi na wieszaku w sklepie i w szafie */
export function loneGarment(look: HumanLook, g: Garment): Shape {
  const cut = CUTS[g.cut]
  const only = new Clay()
  if (cut) {
    const rig = human({...look, wear: {[g.slot]: g.id}}, () => true)
    hang(rig)
    rig.hides = () => false
    const from = rig.c.facets.length
    cut.make(rig, g)
    headOf(g)?.make(rig, g)
    finish(rig, rig.c.facets.slice(from), g)
    only.facets.push(...rig.c.facets.slice(from))
    if (FROM_BEHIND.has(g.cut)) only.move(only.facets, [0, 0, 0], [0, Math.PI, 0])
  }
  return only.shape()
}

/** Człowiek w tym, co ma na sobie */
export function sculptHuman(look: HumanLook): HumanRig {
  const worn = wornBy(look)
  const above =
    (from: number) =>
    (piece: Piece): boolean =>
      worn.some((w, i) => i >= from && w.covers.has(piece))
  const rig = human(look, above(0))
  hang(rig)
  worn.forEach(({g, cut}, i) => {
    rig.hides = above(i + 1)
    finish(
      rig,
      rig.c.part(() => cut.make(rig, g)),
      g
    )
    const {tors = 0, rece = 0, nogi = 0} = cut.adds ?? {}
    if (tors) rig.torso = rig.torso.map((r): Ring => ({...r, x: r.x + tors, f: r.f + tors, b: r.b + tors}))
    rig.arms = fatter(rig.arms, rece)
    rig.legs = fatter(rig.legs, nogi)
    rig.arm = {...rig.arm, r: rig.arm.r + rece}
  })
  return rig
}

/** Co w ubraniu się rusza: czapka na głowie i to, co łopocze na plecach */
export function movesOf(look: HumanLook): {hat: HatMove | null; flaps: boolean} {
  let hat: HatMove | null = null
  let flaps = false
  for (const {g, cut} of wornBy(look)) {
    hat = (typeof cut.move === 'function' ? cut.move(g) : cut.move) ?? hat
    flaps ||= (typeof cut.flaps === 'function' ? cut.flaps(g) : cut.flaps) ?? false
  }
  return {hat, flaps}
}
