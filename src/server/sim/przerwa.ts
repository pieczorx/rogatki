import {countDirs, type Dir, dirsOf, DX, DY, type Point, tileKey} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import type {Szyny} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import type {Station} from '../types.ts'

/**
 * Gdzie dokładnie przerwany jest tor. Przystanek stoi często sto pól dalej i niczego przy nim nie widać, a gracz ma zobaczyć
 * to jedno pole, na którym brakuje szyn.
 */

/** Tyle pól ogląda się z każdej strony przerwy */
const NAJWYZEJ = 5000
/** Tyle końców toru wystarczy porównać: dalsze i tak nie są tą przerwą */
const KONCOW = 200
/** Gdy naprzeciw siebie leżą dwa urwane końce, to prawie na pewno między nimi czegoś brakuje */
const DWA_KONCE = 1.5
/** Krótką przerwę pokazuje się pośrodku, a przy długiej miejsce, od którego trzeba budować */
const KROTKA = 6

interface Kawalek {
  pola: Point[]
  konce: Point[]
  caly: boolean
}

/** Pola połączone torem z tym miejscem, od najbliższych */
function kawalek(g: Game, layer: Szyny, from: readonly (Point & {d: Dir | null})[]): Kawalek {
  const {world} = g
  const pola: Point[] = []
  const konce: Point[] = []
  const byly = new Set<number>()
  const stos: (Point & {d: Dir | null})[] = []
  const wejdz = (x: number, y: number, d: Dir | null): void => {
    const key = world.klucz(layer, x, y, d)
    if (byly.has(key) || !world.mask(layer, x, y, d)) return
    byly.add(key)
    stos.push({x, y, d})
  }
  for (const {x, y, d} of from) wejdz(x, y, d)
  let i = 0
  for (; i < stos.length && i < NAJWYZEJ; i++) {
    const {x, y, d} = stos[i]!
    const mask = world.mask(layer, x, y, d)
    pola.push({x, y})
    if (countDirs(mask) < 2 && konce.length < KONCOW) konce.push({x, y})
    for (const n of dirsOf(mask)) wejdz(x + DX[n], y + DY[n], n)
  }
  return {pola, konce, caly: i >= stos.length}
}

export interface Przerwa {
  /** Miejsce, na które ma spojrzeć gracz */
  at: Point
  /** Ile pól toru brakuje; zero, gdy tory leżą obok siebie, ale nie są połączone */
  brakuje: number
}

const znane = new WeakMap<Game, Map<string, Przerwa | null>>()

/** Najwęższe miejsce między torem, na którym stoi pojazd, a torem przy przystanku. Null, gdy przy przystanku nie ma toru. */
export function przerwaDo(g: Game, layer: Szyny, from: Point & {d: Dir | null}, to: Station, perony: readonly Point[]): Przerwa | null {
  const pamiec = znane.get(g) ?? new Map<string, Przerwa | null>()
  znane.set(g, pamiec)
  // Dopóki po obu stronach nikt nie ruszył torów, przerwa jest tam, gdzie była
  const key = [layer, g.network.rev(layer, from.x, from.y, from.d), to.id, ...perony.map(p => g.network.rev(layer, p.x, p.y, null))].join()
  const stara = pamiec.get(key)
  if (stara !== undefined) return stara
  if (pamiec.size > 200) pamiec.clear()
  const nowa = szukaj(g, layer, from, perony)
  pamiec.set(key, nowa)
  return nowa
}

function szukaj(g: Game, layer: Szyny, from: Point & {d: Dir | null}, perony: readonly Point[]): Przerwa | null {
  const tu = kawalek(g, layer, [from])
  const tam = kawalek(
    g,
    layer,
    perony.map(p => ({...p, d: null}))
  )
  if (!tu.pola.length || !tam.pola.length) return null
  let best: {od: Point; do: Point; ile: number} | null = null
  const konce = new Set([...tu.konce, ...tam.konce].map(p => tileKey(p.x, p.y)))
  const porownaj = (a: readonly Point[], b: readonly Point[], odwrotnie: boolean): void => {
    for (const p of a)
      for (const q of b) {
        const ile = Math.hypot(p.x - q.x, p.y - q.y)
        if (best && ile - DWA_KONCE >= best.ile) continue
        const razem = ile - (konce.has(tileKey(p.x, p.y)) && konce.has(tileKey(q.x, q.y)) ? DWA_KONCE : 0)
        if (!best || razem < best.ile) best = {od: odwrotnie ? q : p, do: odwrotnie ? p : q, ile: razem}
      }
  }
  porownaj(tu.konce, tam.pola, false)
  porownaj(tam.konce, tu.pola, true)
  // Dwa kółka nie mają końców, więc zostaje miejsce najbliższe peronu
  if (!best) porownaj(tu.pola, perony, false)
  const {od, do: cel} = best as unknown as {od: Point; do: Point}
  const brakuje = Math.max(0, Math.max(Math.abs(od.x - cel.x), Math.abs(od.y - cel.y)) - 1)
  const k = brakuje > KROTKA ? 0 : 0.5
  return {at: {x: Math.round(od.x + (cel.x - od.x) * k), y: Math.round(od.y + (cel.y - od.y) * k)}, brakuje}
}

export const slowaPrzerwy = (to: Station, {brakuje}: Przerwa): Msg =>
  brakuje
    ? msg('Tor do przystanku {stacja} jest przerwany: brakuje {n} {n|pola|pól|pól}.', {stacja: to.name, n: brakuje})
    : msg('Tor do przystanku {stacja} leży tuż obok, ale nie jest połączony.', {stacja: to.name})
