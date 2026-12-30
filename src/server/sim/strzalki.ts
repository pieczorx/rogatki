import {type Dir, hasDir, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import type {Szyny} from '../../shared/rail.ts'
import {odcinekZnaku} from '../../shared/strzalki.ts'
import type {Game} from '../game.ts'
import type {Signal} from '../types.ts'
import {JEDNOKIERUNKOWE} from '../znaki.ts'

/**
 * Znaki kierunku na torach. Świat pamięta, w którą stronę wolno jechać przez każde pole odcinka (`jednaStrona`), więc trasy,
 * zasięg i mijanki pytają o to jednym spojrzeniem. Tutaj liczy się te odcinki od nowa, gdy zmieni się znak albo tor.
 */

/** Dozwolony kierunek wjazdu na pole i numer znaku, który tak każe */
export interface JednaStrona {
  d: Dir
  znak: number
}

interface Stan {
  wersja: number
  /** Pola, na których coś zmienia odcinki: one same i ich końce */
  obejrzane: Set<number>
}
const stany = new WeakMap<Game, Stan>()

/** Tor, przy którym stoi znak albo semafor */
export const torZnaku = (g: Game, {x, y, dir}: Point & {dir: Dir}): Szyny => (hasDir(g.world.rail(x, y), dir) ? 'rail' : 'tram')

export const odcinekOd = (g: Game, s: Point & {dir: Dir}, layer = torZnaku(g, s)): ReturnType<typeof odcinekZnaku> =>
  odcinekZnaku((x, y, d) => g.world.mask(layer, x, y, d), s.x, s.y, s.dir)

/** Liczy odcinki od nowa, gdy od ostatniego razu przybył albo ubył znak, albo ktoś ruszył tory na którymś z nich */
export function odswiezStrzalki(g: Game): void {
  const w = g.world
  const stan = stany.get(g)
  if (stan?.wersja === w.signalsVersion && !(stan.obejrzane.size && [...g.network.touched].some(key => stan.obejrzane.has(key)))) return
  const obejrzane = new Set<number>()
  stany.set(g, {wersja: w.signalsVersion, obejrzane})
  if (!w.strzalki.size && !w.jednaStrona.rail.size && !w.jednaStrona.tram.size) return
  const nowe: Record<Szyny, Map<number, JednaStrona>> = {rail: new Map(), tram: new Map()}
  for (const s of w.strzalki) {
    const layer = torZnaku(g, s)
    obejrzane.add(tileKey(s.x, s.y))
    const o = odcinekOd(g, s, layer)
    if (!o) continue
    for (const p of [...o.pola, ...o.konce]) obejrzane.add(tileKey(p.x, p.y))
    const pola = o.pola.map(p => [w.klucz(layer, p.x, p.y, p.d), p.d] as const)
    // Gdy po rozbiórce zwrotnicy spotkały się dwa przeciwne znaki, liczy się ten, który stał wcześniej
    if (o.slepy || pola.some(([key]) => nowe[layer].has(key))) continue
    for (const [key, d] of pola) nowe[layer].set(key, {d, znak: s.id})
  }
  for (const layer of ['rail', 'tram'] as const) {
    const byly = w.jednaStrona[layer]
    const inne = [...new Set([...byly.keys(), ...nowe[layer].keys()])].filter(key => byly.get(key)?.d !== nowe[layer].get(key)?.d)
    w.jednaStrona[layer] = nowe[layer]
    for (const key of byly.keys()) stawia(g, key, false)
    if (!inne.length) continue
    for (const key of inne) {
      const {x, y} = tileOf(key)
      w.kawalek(x, y).tory++
    }
    g.network.inaczej(layer, inne)
  }
  for (const cale of [nowe.rail, nowe.tram]) for (const key of cale.keys()) stawia(g, key, true)
}

function stawia(g: Game, key: number, on: boolean): void {
  const {x, y} = tileOf(key)
  g.world.znaki.put(x, y, JEDNOKIERUNKOWE, on)
}

/** Znak, przez który nie wjedzie się z tego pola w kierunku `d` */
export function ktoryZnak(g: Game, layer: Szyny, x: number, y: number, d: Dir): Signal | undefined {
  const id = g.world.zakaz(layer, x, y, d)
  return id === null ? undefined : g.world.signals.get(id)
}
