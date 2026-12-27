import type {AnimalId, Look} from '../../shared/characters.ts'
import {bobr} from './animals/bobr.ts'
import {chomik} from './animals/chomik.ts'
import {dzik} from './animals/dzik.ts'
import {kret} from './animals/kret.ts'
import {lis} from './animals/lis.ts'
import {szop} from './animals/szop.ts'
import type {Anchor, AnimalArt, Face, Svg} from './types.ts'
import {GLASSES_ART} from './wear/glasses.ts'
import {HATS_ART} from './wear/hats.ts'
import {OUTFITS_ART} from './wear/outfits.ts'

export const ANIMAL_ART: Record<AnimalId, AnimalArt> = {szop, kret, bobr, chomik, lis, dzik}

const place = (anchor: Anchor, svg: Svg | undefined): Svg =>
  svg ? `<g transform="translate(${anchor.x} ${anchor.y}) rotate(${anchor.rotate ?? 0}) scale(${anchor.scale})">${svg}</g>` : ''

/** Składa postać z warstw. W wersji animowanej grupy mają klasy, żeby interfejs mógł nimi poruszać. */
export function composeAnimal(look: Look, face: Face = 'idle', animated = false): Svg {
  const art = ANIMAL_ART[look.animal]
  const fur = art.furs[look.fur] ?? art.furs[0]
  const outfit = look.outfit === 'brak' ? undefined : OUTFITS_ART[look.outfit]
  const hat = look.hat === 'brak' ? undefined : HATS_ART[look.hat]
  const glasses = look.glasses === 'brak' ? undefined : GLASSES_ART[look.glasses]
  const group = (name: string, svg: Svg): Svg => (animated ? `<g class="postac-${name}">${svg}</g>` : svg)
  return (
    group('ogon', art.tail(fur)) +
    group('tulow', place(art.anchors.outfit, outfit?.back) + art.body(fur) + place(art.anchors.outfit, outfit?.front)) +
    group('lapy', art.arms(fur, outfit?.sleeve ?? null)) +
    group('glowa', art.head(fur, face) + place(art.anchors.glasses, glasses) + place(art.anchors.hat, hat))
  )
}
