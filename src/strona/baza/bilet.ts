import {BILET_OD, naBilet, type Polka} from '../../shared/bilet.ts'
import {AUTO_LIST} from '../../shared/catalog/auta.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import {SECTIONS} from './dzialy.ts'
import type {Item, Ref, SectionId} from './typy.ts'

/** Działy bazy, w których coś może być na bilet. Cała reszta jest zawsze za darmo. */
const POLKI: Partial<Record<SectionId, Polka>> = {
  pociagi: 'pojazd',
  tramwaje: 'pojazd',
  autobusy: 'pojazd',
  trolejbusy: 'pojazd',
  ciezarowki: 'pojazd',
  auta: 'auto',
  statki: 'statek',
  domy: 'budynek',
  cuda: 'budynek',
  sklepy: 'budynek',
  mosty: 'most'
}

/** Czy tę rzecz z bazy kupuje się tylko z biletem miesięcznym */
export const zBiletem = (dzial: SectionId, id: string): boolean => {
  const polka = POLKI[dzial]
  return polka !== undefined && naBilet(polka, id)
}

export interface Rzecz {
  ref: Ref
  item: Item
  poziom: number
  bilet: boolean
}
/** Wszystko, co da się kupić w działach, których bilet w ogóle dotyczy. Radiowozu kupić się nie da, więc go nie liczymy. */
const RZECZY: readonly Rzecz[] = SECTIONS.filter(s => POLKI[s.id]).flatMap(s =>
  s.items
    .filter(i => i.measures.cena !== undefined || i.measures['cena-pola'] !== undefined)
    .map((item): Rzecz => ({ref: `${s.id}/${item.id}`, item, poziom: item.measures.poziom ?? 1, bilet: zBiletem(s.id, item.id)}))
)

export const W_KATALOGU = RZECZY.length
export const ZA_DARMO = RZECZY.filter(r => !r.bilet).length
export const DO_PROGU = RZECZY.filter(r => r.poziom < BILET_OD).length

/** Poziomy od progu w górę: co jest na bilet, a co i tak dla wszystkich */
export const ROZKLAD: readonly {poziom: number; bilet: readonly Rzecz[]; wolne: readonly Rzecz[]}[] = [
  ...new Set(RZECZY.filter(r => r.poziom >= BILET_OD).map(r => r.poziom))
]
  .sort((a, b) => a - b)
  .map(poziom => {
    const tu = RZECZY.filter(r => r.poziom === poziom)
    return {poziom, bilet: tu.filter(r => r.bilet), wolne: tu.filter(r => !r.bilet)}
  })

/** O ile procent najszybsza rzecz na bilet wyprzedza najszybszą darmową */
function szybsze(polka: Polka, wszystkie: readonly {id: string; speed: number}[]): number {
  const naj = (bilet: boolean): number => Math.max(...wszystkie.filter(v => naBilet(polka, v.id) === bilet).map(v => v.speed))
  return Math.round((naj(true) / naj(false) - 1) * 100)
}
export const SZYBSZE = {
  pociag: szybsze(
    'pojazd',
    VEHICLE_LIST.filter(v => v.class === 'zespol' || v.class === 'lokomotywa')
  ),
  auto: szybsze(
    'auto',
    AUTO_LIST.filter(a => a.price !== null)
  )
}
