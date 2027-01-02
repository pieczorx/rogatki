import {chunkAt} from '../../shared/geo.ts'
import {chwyt, stopyNaKlapie} from '../../shared/zwodzone.ts'
import {sekret} from '../do/sekrety.ts'
import {cutLine} from '../do/fishing.ts'
import type {Game} from '../game.ts'
import type {Bridge, Player} from '../types.ts'

// Kto nie zszedł z mostu zwodzonego, ten łapie się krawędzi przęsła i jedzie z nim w górę. Wisi, dopóki most nie opadnie,
// a potem wstaje w tym samym miejscu. Dla serwera stoi cały czas na pomoście, więc nie ma jak spaść ani zgubić się po drodze.

const wiszacy = new WeakMap<Bridge, Map<number, Player>>()
const naMoscie = (b: Bridge): Map<number, Player> => {
  let all = wiszacy.get(b)
  if (!all) wiszacy.set(b, (all = new Map()))
  return all
}

/** Łapie się krawędzi. False, gdy nie ma już za co. */
export function zlap(g: Game, b: Bridge, p: Player): boolean {
  const all = naMoscie(b)
  const m = chwyt(b, p.x, p.y, all)
  if (m === null) return false
  if (g.casts.has(p.id)) cutLine(g, p, 'Wędka została na dole')
  const before = chunkAt(p.x, p.y)
  const {x, y} = stopyNaKlapie(b, m)
  all.set(m, p)
  p.wisi = {most: b.id, m}
  delete p.z
  g.carry(p, x, y)
  g.tell(p, {x, y, z: 0, wisi: p.wisi})
  g.showPlayer(p)
  if (before !== chunkAt(x, y)) g.out.chunk(before, 'gracze', [g.playerInfo(p)])
  return true
}

/** Puszcza krawędź tam, gdzie akurat jest: przeniesienie, wyjście z gry albo most leży już na miejscu */
export function pusc(g: Game, p: Player): void {
  const {wisi} = p
  if (!wisi) return
  delete p.wisi
  const b = g.world.bridges.get(wisi.most)
  const all = b && wiszacy.get(b)
  if (all?.get(wisi.m) === p) all.delete(wisi.m)
  g.tell(p, {wisi: null})
}

/** Kto znalazł się nagle w pojeździe, ten już się niczego nie trzyma */
export function ktoWisi(g: Game, b: Bridge): void {
  for (const p of naMoscie(b).values()) if (p.riding !== null || p.auto !== null || p.statek !== null) pusc(g, p)
}

/** Przęsło leży albo mostu już nie ma: wszyscy wstają */
export function wstaja(g: Game, b: Bridge): void {
  for (const p of Array.from(naMoscie(b).values())) {
    pusc(g, p)
    g.showPlayer(p)
  }
  wiszacy.delete(b)
}

/** Przęsło stanęło na samej górze. To jest ten widok, dla którego warto było nie słuchać dzwonka. */
export function naGorze(g: Game, b: Bridge): void {
  for (const p of naMoscie(b).values()) sekret(g, p, 'klapa')
}


