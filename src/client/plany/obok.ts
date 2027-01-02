import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {polaBudynku, polaRampy, PROMIEN_TRAGARZA} from '../../shared/transport.ts'
import type {Draft} from '../render/overlay.ts'
import {handluja, type Obok, wPromieniu} from '../transport.ts'

/** Inny kolor niż zieleń budynku: to miejsca, które już stoją */
const KOLOR = '#3fc6ff'
/** Więcej metek zasłoniłoby budynek, który się właśnie stawia */
const MAX_METEK = 5

const sciany = (o: Obok): Point[] => (o.b ? polaBudynku(o.b) : polaRampy(o.s!))

/**
 * Z kim wymieni towar to, co dopiero stanie na tych polach: ramki z nazwami na ziemi i jedno zdanie do karty. Towar sam nie przejdzie,
 * więc zdanie od razu mówi, co trzeba potem zrobić. `type` null = rampa, a ta wymienia się z każdym.
 */
export function zKimWymieni(
  pola: readonly Point[],
  type: BuildingType | null
): {draft: Pick<Draft, 'tiles' | 'tags'>; text: string; ktos: boolean} {
  const obok = wPromieniu(pola, undefined, type?.naMorzu).filter(o =>
    o.b ? !type || handluja(type, buildingType(o.b.type)) : type !== null
  )
  if (!obok.length)
    return {
      draft: {},
      text: tr('Do {n} pól stąd nie ma z kim wymieniać towaru. Postaw potem bliżej przystanek z rampą albo magazyn.', {
        n: PROMIEN_TRAGARZA
      }),
      ktos: false
    }
  const metki = obok.slice(0, MAX_METEK).map(o => {
    const at = sciany(o)
    return {
      x: at.reduce((sum, p) => sum + p.x, 0) / at.length,
      y: at.reduce((sum, p) => sum + p.y, 0) / at.length,
      text: o.nazwa
    }
  })
  const nazwy = [...new Set(obok.map(o => o.nazwa))]
  const kto = nazwy.length > 3 ? `${nazwy.slice(0, 3).join(', ')}…` : nazwy.join(', ')
  return {
    draft: {tiles: {at: obok.slice(0, MAX_METEK).flatMap(sciany), color: KOLOR}, tags: metki},
    text: tr('Blisko: {kto}. Zatrudnij potem tragarzy albo pociągnij taśmę, bo towar sam nie przejdzie.', {kto}),
    ktos: true
  }
}
