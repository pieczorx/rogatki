import {MAX_ORDERS} from '../shared/orders.ts'
import {celMisji, kluczMisji, sprawy, trwajace} from './misje.ts'
import {bag, myRace} from './party.ts'
import type {Point} from '../shared/geo.ts'
import {serverNow, ui} from './state.ts'
import {igla, trop, zdejmijZnacznik} from './trop.ts'
import {DROGOWSKAZ, drogowskaz} from './ui/drogowskaz.ts'

/**
 * Strzałka jest jedna. Prowadzi do mety trwającego wyścigu, potem do własnego znacznika gracza, potem tam, gdzie kazał
 * przyciskiem „Prowadź”, a bez wyboru do najbliższej sprawy. Reszta zostaje kropkami na mapce.
 */

export const kluczZlecenia = (id: string): string => `zlecenie:${id}`

/** Tyle pól bliżej musi być druga sprawa, żeby zabrać strzałkę: dwie równie bliskie wyrywałyby ją sobie co krok */
const UPOR = 6

export interface Dokad {
  id: string
  x: number
  y: number
}
/** Zlecenia, w których trzeba gdzieś dotrzeć */
export function mety(): Dokad[] {
  const out: Dokad[] = []
  for (const {id, place, until} of bag().orders.slice(0, MAX_ORDERS))
    if (place && until > serverNow()) out.push({id, x: place.x + 0.5, y: place.y + 0.5})
  return out
}

function najblizsza(x: number, y: number): string | null {
  let best: string | null = null
  let near = Infinity
  const mierz = (klucz: string, far: number): void => {
    const liczy = klucz === sprawy.cel ? far - UPOR : far
    if (liczy < near) [best, near] = [klucz, liczy]
  }
  for (const m of trwajace()) {
    const cel = celMisji(m, x, y)
    if (cel) mierz(kluczMisji(m.id), cel.far)
  }
  for (const z of mety()) mierz(kluczZlecenia(z.id), Math.hypot(z.x - x, z.y - y))
  return best
}

const trwa = (klucz: string): boolean =>
  (klucz === DROGOWSKAZ && drogowskaz.cel !== null) ||
  trwajace().some(m => kluczMisji(m.id) === klucz) ||
  mety().some(z => kluczZlecenia(z.id) === klucz)

/** Raz na klatkę; panele i obraz 3D czytają potem `sprawy.cel` */
export function ustalCel(x: number, y: number): void {
  // Wybrana sprawa trzyma strzałkę także w kroku bez miejsca: wtedy strzałki nie ma, zamiast prowadzić gdzie indziej
  if (sprawy.wybrana && !trwa(sprawy.wybrana)) sprawy.wybrana = null
  const cel = myRace() ? 'wyscig' : trop.znacznik ? 'znacznik' : (sprawy.wybrana ?? (drogowskaz.cel ? DROGOWSKAZ : najblizsza(x, y)))
  if (sprawy.cel !== cel) sprawy.cel = cel
}

/** Gdzie leży strzałka: przy nogach od strony celu, a z oczu zawsze przed nosem, bo za plecami nikt by jej nie zobaczył */
export function przyNogach(p: Point, kat: number, r: number): Point {
  if (ui.view !== 'oczy') return {x: p.x + Math.cos(kat) * r, y: p.y + Math.sin(kat) * r}
  const przed = ui.me?.auto == null ? 2.2 : 3.4
  return {x: p.x - Math.sin(igla.turned) * przed, y: p.y - Math.cos(igla.turned) * przed}
}

/** Przycisk „Prowadź”: gracz właśnie powiedział, dokąd chce, więc jego stary znacznik znika */
export function prowadz(klucz: string): void {
  sprawy.wybrana = klucz
  if (trop.znacznik) zdejmijZnacznik()
}
