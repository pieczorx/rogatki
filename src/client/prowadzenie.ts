import {Matrix4, Quaternion, Vector3} from 'three'
import type {Point} from '../shared/geo.ts'
import {naStarcie} from '../shared/goals.ts'
import {MAX_ORDERS} from '../shared/orders.ts'
import {goalSpot} from './doCelu.ts'
import {celMisji, kluczMisji, sprawy, trwajace} from './misje.ts'
import {bag, myRace} from './party.ts'
import {serverNow, ui} from './state.ts'
import {igla, trop, zdejmijZnacznik} from './trop.ts'
import {DROGOWSKAZ, drogowskaz} from './ui/drogowskaz.ts'
import {world} from './world.ts'

/**
 * Strzałka jest jedna. Prowadzi do mety trwającego wyścigu, potem do własnego znacznika gracza, potem tam, gdzie kazał
 * przyciskiem „Prowadź”, a bez wyboru do najbliższej sprawy. Reszta zostaje kropkami na mapce.
 * Dopóki nie jeździ pierwsza linia, sama nie odchodzi od głównego celu: sprawę poboczną trzeba wybrać.
 */

export const kluczZlecenia = (id: string): string => `zlecenie:${id}`

/** Wybór „prowadź do głównego celu”: strzałkę rysuje wtedy cechy/cel.ts, a żadna sprawa jej nie zabiera */
export const GLOWNY = 'glowny'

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
  (klucz === GLOWNY && goalSpot() !== undefined) ||
  (klucz === DROGOWSKAZ && drogowskaz.cel !== null) ||
  trwajace().some(m => kluczMisji(m.id) === klucz) ||
  mety().some(z => kluczZlecenia(z.id) === klucz)

/** Raz na klatkę; panele i obraz 3D czytają potem `sprawy.cel` */
export function ustalCel(x: number, y: number): void {
  // Wybrana sprawa trzyma strzałkę także w kroku bez miejsca: wtedy strzałki nie ma, zamiast prowadzić gdzie indziej
  if (sprawy.wybrana && !trwa(sprawy.wybrana)) sprawy.wybrana = null
  const cel = myRace() ? 'wyscig' : trop.znacznik ? 'znacznik' : sprawy.wybrana === GLOWNY ? null : (sprawy.wybrana ?? domyslna(x, y))
  if (sprawy.cel !== cel) sprawy.cel = cel
}

const domyslna = (x: number, y: number): string | null =>
  drogowskaz.cel ? DROGOWSKAZ : naStarcie(ui.me?.goal ?? 0) ? null : najblizsza(x, y)

const UP = new Vector3(0, 1, 0)
const miejsce = new Vector3()
const skala = new Vector3()
const obrot = new Quaternion()
const prawo = new Vector3()
const sztorc = new Quaternion()
const strzalka = new Matrix4()

/**
 * Strzałka leży przy nogach od strony celu. Z oczu stoi przed nosem, mała i uniesiona ostrzem, bo płaskiej z tej
 * wysokości nie widać, a leżącej za plecami nie zobaczyłby nikt. Wynik jest wspólny, więc trzeba go od razu przepisać.
 */
export function przyNogach(p: Point, kat: number, r: number, h: number, s = 1): Matrix4 {
  const oczy = ui.view === 'oczy'
  const pieszo = ui.me?.auto == null && ui.me?.statek == null
  const {turned} = igla
  const przed = pieszo ? 0.52 : 3.4
  const x = p.x + (oczy ? -Math.sin(turned) * przed : Math.cos(kat) * r)
  const y = p.y + (oczy ? -Math.cos(turned) * przed : Math.sin(kat) * r)
  obrot.setFromAxisAngle(UP, -kat)
  if (oczy) obrot.premultiply(sztorc.setFromAxisAngle(prawo.set(Math.cos(turned), 0, -Math.sin(turned)), 0.8))
  // Pod wodą ziemia leży głęboko, a strzałka ma pływać
  miejsce.set(x, Math.max(-0.1, world.ground(x, y)) + (oczy ? 0.03 : h), y)
  return strzalka.compose(miejsce, obrot, skala.setScalar(oczy && pieszo ? s * 0.2 : s))
}

/** Przycisk „Prowadź”: gracz właśnie powiedział, dokąd chce, więc jego stary znacznik znika */
export function prowadz(klucz: string): void {
  sprawy.wybrana = klucz
  if (trop.znacznik) zdejmijZnacznik()
}

/** Strzałka wraca do głównego celu z każdej sprawy pobocznej */
export const doGlownego = (): void => prowadz(GLOWNY)
