import {frontOf} from './brzeg.ts'
import type {BuildingType} from './catalog/buildings.ts'
import type {RoadView} from './drogi.ts'
import {DX, DY, hasDir, type Point, tileKey, turn as obroc, UX, UY} from './geo.ts'
import type {Msg} from './i18n/tlumacz.ts'
import {TASMA_TU, tasmaZawadza} from './poleTasmy.ts'
import type {TileView} from './rail.ts'
import {isBuildable} from './worldgen.ts'
import {moze, plotAt} from './ziemia.ts'

// Budynek na jedno pole może stanąć frontem do drogi na skos. Zajmuje pole za ściętymi rogami, a przodem dochodzi przez nie
// do samego chodnika. Obrót 4 patrzy na południowy zachód, a dalej zgodnie z zegarem. Opis: docs/DROGI.md

export const SKOSNE: readonly number[] = [4, 5, 6, 7]
export const stoiNaSkos = (turn: number | undefined): turn is number => turn !== undefined && turn > 3

/** O tyle pola środek budynku podchodzi do drogi: front staje tam, gdzie na zwykłej ulicy, pół pola od osi jezdni */
const DOSUNIETY = 0.41
/** Pół boku budynku razem z ogródkiem */
const POL = 0.49

export interface NaSkosie extends Point {
  turn: number
}

/** Środek budynku stojącego na skos */
export function srodekNaSkosie({x, y, turn}: NaSkosie): Point {
  const d = frontOf(turn)
  return {x: x + 0.5 + UX[d]! * DOSUNIETY, y: y + 0.5 + UY[d]! * DOSUNIETY}
}

/** Dwa pola ze ściętymi rogami, przez które budynek dochodzi do drogi */
export function przodyNa({x, y, turn}: NaSkosie): [Point, Point] {
  const d = frontOf(turn)
  return [
    {x: x + DX[d], y},
    {x, y: y + DY[d]}
  ]
}

/** Czy punkt leży w budynku stojącym na skos */
export function wBudynku(b: NaSkosie, px: number, py: number, pol = POL): boolean {
  const d = frontOf(b.turn)
  const c = srodekNaSkosie(b)
  const [u, v] = [px - c.x, py - c.y]
  return Math.abs(u * UX[d]! + v * UY[d]!) < pol && Math.abs(u * UY[d]! - v * UX[d]!) < pol
}

/** Pole drogi na wprost frontu: dom zahacza o jego róg, tuż za chodnikiem */
const naWprost = ({x, y, turn}: NaSkosie): Point => ({x: x + DX[frontOf(turn)], y: y + DY[frontOf(turn)]})

/** Spis pól, na które wchodzą przodem budynki stojące na skos. Ma go i serwer, i przeglądarka. */
export class Przody {
  /** Ścięte pola, przez które dom dochodzi do drogi */
  readonly #pola = new Map<number, NaSkosie[]>()
  /** To samo i do tego pole samej drogi */
  readonly #sciany = new Map<number, NaSkosie[]>()

  dodaj({x, y, turn}: {x: number; y: number; turn?: number}): void {
    if (!stoiNaSkos(turn)) return
    const b = {x, y, turn}
    this.zdejmij(b)
    for (const [spis, q] of this.#gdzie(b)) spis.set(tileKey(q.x, q.y), [...(spis.get(tileKey(q.x, q.y)) ?? []), b])
  }

  zdejmij({x, y, turn}: {x: number; y: number; turn?: number}): void {
    if (!stoiNaSkos(turn)) return
    for (const [spis, q] of this.#gdzie({x, y, turn})) {
      const key = tileKey(q.x, q.y)
      const zostaje = (spis.get(key) ?? []).filter(o => o.x !== x || o.y !== y)
      if (zostaje.length) spis.set(key, zostaje)
      else spis.delete(key)
    }
  }

  #gdzie(b: NaSkosie): [Map<number, NaSkosie[]>, Point][] {
    const przody = przodyNa(b)
    return [
      [this.#pola, przody[0]],
      [this.#pola, przody[1]],
      [this.#sciany, przody[0]],
      [this.#sciany, przody[1]],
      [this.#sciany, naWprost(b)]
    ]
  }

  /** Budynki, które dochodzą przez to pole do drogi; w klinie między nimi bywają dwa */
  na(x: number, y: number): readonly NaSkosie[] {
    return this.#pola.get(tileKey(x, y)) ?? NIC
  }

  /** Czy na tym polu jest choć kawałek takiego budynku */
  dotyka(x: number, y: number): boolean {
    return this.#sciany.has(tileKey(x, y))
  }

  /** Czy w tym punkcie jest przód budynku, choć samo pole jest wolne */
  sciana(px: number, py: number, pol?: number): boolean {
    if (!this.#sciany.size) return false
    return this.#sciany.get(tileKey(Math.floor(px), Math.floor(py)))?.some(b => wBudynku(b, px, py, pol)) === true
  }
}
const NIC: readonly NaSkosie[] = []

// --- Gdzie wolno ---

/** Czy ten budynek umie stanąć na skos: jedno pole, żadnego łuku, pomostu ani złoża */
export const umieNaSkos = (type: BuildingType): boolean =>
  type.size === 1 && !type.plan && !type.onWater && !type.naMorzu && !type.deposit && type.shelf !== 'port' && type.group !== 'paliwo'

/** Obroty, przy których front patrzy tu na drogę na skos */
export const obrotyNaSkos = (v: Pick<RoadView, 'road'>, x: number, y: number): number[] =>
  SKOSNE.filter(turn => {
    const d = frontOf(turn)
    const mask = v.road(x + DX[d], y + DY[d])
    return hasDir(mask, obroc(d, 2)) && hasDir(mask, obroc(d, -2))
  })

export interface SkosnyWidok extends RoadView, Pick<TileView, 'rail' | 'tram' | 'blocked' | 'podEstakada' | 'wiadukt' | 'tasma'> {
  readonly przody: Przody
}

export const NIE_NA_SKOS = 'Na skos stanie tylko mały budynek, na jedno pole'
export const BEZ_SKOSU = 'Frontem na skos staje się tylko przy drodze, która biegnie na skos'

/** Dlaczego budynek nie stanie tu frontem do skosu; null, gdy stanie. Samo pole budynku sprawdza ten, kto pyta. */
export function zleNaSkos(v: SkosnyWidok, type: BuildingType, b: NaSkosie, me: number): Msg | null {
  if (!umieNaSkos(type)) return NIE_NA_SKOS
  if (!obrotyNaSkos(v, b.x, b.y).includes(b.turn)) return BEZ_SKOSU
  for (const {x, y} of przodyNa(b)) {
    if (!isBuildable(v.kind(x, y))) return 'Za mokro albo za stromo'
    if (v.road(x, y) || v.rail(x, y) || v.tram(x, y)) return 'Tędy ktoś jeździ'
    if (v.blocked(x, y)) return 'Coś tu już stoi'
    if (v.podEstakada?.(x, y) || v.wiadukt?.(x, y)) return 'Nad głową wisi jezdnia'
    if (tasmaZawadza(v, x, y, 'dom')) return TASMA_TU
    const czyja = v.parcel(plotAt(x, y))?.owner
    if (czyja && !moze(v, me, czyja)) return 'Front wystawałby na cudzą działkę'
    // Dwa domy z tej samej ulicy dzielą się klinem, a z dwóch różnych wpadłyby na siebie
    if (v.przody.na(x, y).some(o => o.turn !== b.turn)) return 'Ten róg zajmuje już dom z sąsiedniej ulicy'
  }
  return null
}

