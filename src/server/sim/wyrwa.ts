import {type Dir, DX, DY, hasDir, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {celZa} from '../../shared/kursy.ts'
import {type Motion, tileAt, tilesIn} from '../../shared/motion.ts'
import type {Powod} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'

/**
 * Rozebrany tor. Zwrotnice puściłyby pociąg naokoło, choćby przez całą mapę, więc maszynista pamięta, którędy zwykle jeździ.
 * Gdy na tej drodze ktoś wyjmie szyny, a objazd jest dużo dłuższy, staje i pokazuje, w którym miejscu brakuje toru.
 */

/** Tyle razy dłuższym objazdem jeszcze warto pojechać, i tyle pól więcej na krótkich odcinkach */
const NAJWYZEJ = 2
const ZAPAS = 24

/** Droga, którą pociąg pokonał ostatnio od przystanku do przystanku */
interface Szlak extends Point {
  dirs: Uint8Array
  ile: number
  /** Przy tych torach była cała */
  rev: number
}
const szlaki = new WeakMap<Train, Map<string, Szlak>>()

const klucz = (t: Train, goal: Station): string => `${t.stops[celZa(t, -1).next]} ${goal.id}`

/** Ruszył do celu: następnym razem powinno być tak samo daleko. Objazd z tłoku nie zastępuje krótszej drogi, dopóki ta istnieje. */
export function zapamietajSzlak(g: Game, t: Train, m: Motion, goal: Station, route: readonly Dir[], rev: number): void {
  let znane = szlaki.get(t)
  if (!znane) szlaki.set(t, (znane = new Map()))
  const key = klucz(t, goal)
  const ile = g.network.costOf(route)
  const old = znane.get(key)
  if (old && old.ile <= ile) {
    old.rev = rev
    return
  }
  // Trasa zaczyna się tam, gdzie kończy się znana droga, a nie pod czołem: po zmianie kabiny to dwa różne pola
  znane.set(key, {...tileAt(m, tilesIn(m) - 1), dirs: Uint8Array.from(route), ile, rev})
}

/** Pierwsze pole tej drogi, na którym nie ma już szyn */
function dziura(g: Game, t: Train, {x, y, dirs}: Szlak): Point | null {
  for (const d of dirs as Iterable<number> as Iterable<Dir>) {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    if (!hasDir(g.world.mask(t.layer, x, y, d), d)) return g.world.mask(t.layer, x, y) ? {x: nx, y: ny} : {x, y}
    x = nx
    y = ny
  }
  return null
}

/** Ktoś rozebrał tor na trasie, którą pociąg właśnie jedzie: `at` to pierwsze zabrane pole, a `ile` długość całej trasy */
export function urwana(t: Train, at: Point, ile: number): void {
  const goal = t.stops[t.next]
  if (t.driver?.kind !== 'maszynista' || goal === undefined || t.przerwa?.do === goal) return
  t.przerwa = {do: goal, x: at.x, y: at.y, ile: Math.round(ile)}
}

/**
 * Czy pociąg ma stanąć, zamiast jechać tą drogą. `route` to najlepsza, jaka teraz jest, albo null, gdy nie ma żadnej;
 * wtedy odpowiedź mówi tylko tyle, czy wiadomo, w którym miejscu brakuje toru.
 */
export function brakToru(g: Game, t: Train, goal: Station, route: readonly Dir[] | null, rev: number): boolean {
  if (t.przerwa && t.przerwa.do !== goal.id) delete t.przerwa
  const szlak = szlaki.get(t)?.get(klucz(t, goal))
  if (szlak && szlak.rev !== rev) {
    const at = dziura(g, t, szlak)
    if (at && !t.przerwa) t.przerwa = {do: goal.id, ...at, ile: Math.round(szlak.ile)}
    if (!at) szlak.rev = rev
  }
  const p = t.przerwa
  if (!p) return false
  if (!route) return true
  const zwykle = Math.max(p.ile, szlak?.ile ?? 0)
  if (g.network.costOf(route) > zwykle * NAJWYZEJ + ZAPAS) return true
  // Tor wrócił albo objazd jest krótki: od teraz to jest zwykła droga
  delete t.przerwa
  szlaki.get(t)?.delete(klucz(t, goal))
  return false
}

/** Gracz ułożył kurs od nowa, więc wie, co robi: długa droga jest już jego wyborem */
export function zapomnijSzlaki(t: Train): void {
  szlaki.delete(t)
  delete t.przerwa
}

export const powodPrzerwy = (t: Train, goal: Station): Powod | null =>
  t.przerwa?.do === goal.id
    ? {
        text: msg('W tym miejscu brakuje toru na trasie do przystanku {stacja}. Połóż go albo ułóż kurs od nowa.', {stacja: goal.name}),
        x: t.przerwa.x,
        y: t.przerwa.y,
        rada: 'tor'
      }
    : null
