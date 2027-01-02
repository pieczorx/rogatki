import {autoType} from '../../shared/catalog/auta.ts'
import {distance, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {fazaOgnia, naPrad, naprawaAuta, type Ogien, SAMO_MS, teslunia, WOZ} from '../../shared/zywioly.ts'
import {haul} from '../do/auta.ts'
import {sekretObok} from '../do/sekrety.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Auto, Obstacle} from '../types.ts'
import {homeOf} from './wypadki.ts'
import {oglos, oslona, pobocze, pokazAuto, rozeslij, type Stan, stanOf} from './zywioly.ts'

/**
 * Płonące Teslunie: auta na prąd, w które trafił pociąg. Palą się obok toru, więc ruch jedzie dalej. Auto gracza wraca
 * potem do niego okopcone, a auto mieszkańca odjeżdża samo, bo mieszkańcy radzą sobie z ubezpieczalnią.
 */

/** Co tyle sekund sprawdza się, kto właśnie podszedł popatrzeć */
const WIDZOWIE_CO = 5

/** Pociąg trafił w auto gracza. Zwykłe auta tylko lądują obok toru, jak zawsze. */
export function zapal(g: Game, a: Auto): void {
  if (!a.owner || !naPrad(a.type) || a.plonie) return
  const s = stanOf(g)
  delete a.szkoda
  a.plonie = {od: g.time}
  s.auta.add(a.id)
  pokazAuto(g, a)
  sekretObok(g, 'teslunia', a.x, a.y)
  const owner = g.world.players.get(a.owner)
  if (owner)
    g.toast(owner, msg('{auto} spotyka pociąg i zaczyna się palić. Potrwa to, ale auto wróci.', {auto: msg(autoType(a.type).name)}), 'zle')
}

/** To samo z autem mieszkańca, które utknęło na przejeździe */
export function zapalMieszkanca(g: Game, o: Obstacle): void {
  if (!teslunia(o.variant)) return
  const s = stanOf(g)
  const {x, y} = pobocze(g, o.x, o.y)
  // Na tym samym kawałku trawy nie palą się dwa auta naraz
  if (s.plonace.some(p => distance(p.x, p.y, x, y) < 1)) return
  s.plonace.push({id: tileKey(o.x, o.y), x, y, kat: g.random() * Math.PI * 2, variant: o.variant, od: g.time})
  oglos(g, s)
  sekretObok(g, 'teslunia', x, y)
}

/** Straż z okolicy, hydrant albo wóz strażacki, którym ktoś podjechał */
function straz(g: Game, x: number, y: number): boolean {
  for (const id of g.world.autoGrid.near(x, y, WOZ.r)) {
    const a = g.world.autos.get(id)!
    if (a.type === WOZ.type && distance(a.x, a.y, x, y) <= WOZ.r) return true
  }
  return oslona(g, 'pozar', x, y) !== null
}

/** Oddaje true, gdy coś się zmieniło i trzeba o tym powiedzieć */
function pilnuj(g: Game, o: Ogien & {x: number; y: number}, ogien: Ogien): boolean {
  if (Math.floor(g.time / 1000) % WIDZOWIE_CO === 0) sekretObok(g, 'teslunia', o.x, o.y)
  if (ogien.pomoc !== undefined || !straz(g, o.x, o.y)) return false
  ogien.pomoc = g.time
  return true
}

/** Auto już się nie pali: laweta odwozi je pod dom właściciela, czarne jak kawa */
function dopal(g: Game, a: Auto): void {
  delete a.plonie
  a.szkoda = {przez: 'teslunia', at: g.time, do: g.time + SAMO_MS.auto, koszt: naprawaAuta(a.type, 'teslunia')}
  const owner = g.world.players.get(a.owner)
  if (owner)
    try {
      haul(g, a, homeOf(g, owner), () => {})
    } catch {
      // Pod domem nie ma ani kawałka miejsca: auto czeka tam, gdzie stało
    }
  pokazAuto(g, a)
  if (owner)
    tellLater(
      g,
      owner,
      msg('{auto} już się nie pali. Laweta odwozi ją pod twój dom: okopcona, ale jeździ. Naprawisz ją jednym przyciskiem.', {
        auto: msg(autoType(a.type).name)
      })
    )
}

/** Raz na sekundę; bez ognia to jedno spojrzenie na pustą listę */
export function stepPlonace(g: Game, s: Stan): void {
  let nowe = false
  for (const id of s.auta) {
    const a = g.world.autos.get(id)
    if (!a?.plonie) continue
    if (fazaOgnia(a.plonie, g.time) === 'koniec') {
      dopal(g, a)
      rozeslij(g, s)
    } else if (pilnuj(g, {...a.plonie, x: a.x, y: a.y}, a.plonie)) pokazAuto(g, a)
  }
  for (const p of s.plonace) if (pilnuj(g, p, p)) nowe = true
  const dalej = s.plonace.filter(p => fazaOgnia(p, g.time) !== 'koniec')
  if (dalej.length === s.plonace.length && !nowe) return
  s.plonace = dalej
  oglos(g, s)
}
