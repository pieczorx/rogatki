import {msg} from '../shared/i18n/tlumacz.ts'
import type {Kategoria} from '../shared/surowce.ts'
import {moze} from '../shared/ziemia.ts'
import {tellLater} from './do/ziemia.ts'
import type {Game} from './game.ts'
import type {Player} from './types.ts'

/**
 * Czy gracz może ruszać rzeczy tej osoby: własne zawsze, cudze tylko za jej zgodą.
 * Każda czynność na torach, przystankach, drogach i ziemi pyta o to tutaj, a nie porównuje numerów sama.
 */
export const wolno = (g: Game, p: Player, owner: number | null): boolean => moze(g.world, p.id, owner)

/** Znajomi, którzy pozwalają tej osobie ruszać swoje rzeczy */
export const pozwalaja = (g: Game, p: Player): number[] => p.friends.filter(id => g.world.zgoda(id, p.id))

const DAJE_ZNAC_MS = 10 * 60_000

/** Właściciel ma wiedzieć, że gość u niego buduje, ale nie przy każdej szynie z osobna */
export function dajZnac(g: Game, p: Player, hosts: readonly number[]): void {
  for (const id of hosts) {
    const host = g.world.players.get(id)
    if (host && host !== p && g.ready(p, `goscina:${id}`, DAJE_ZNAC_MS))
      tellLater(g, host, msg('{imie} buduje na twojej ziemi', {imie: p.name}))
  }
}

/** Zwrot za rozbiórkę należy się właścicielowi rzeczy, a nie temu, kto trzyma łom */
export function zwroc(g: Game, p: Player, owner: number | null, ile: number, co: Kategoria = 'budowa'): void {
  const komu = (owner === null ? undefined : g.world.players.get(owner)) ?? p
  g.earn(komu, ile, co)
  if (komu !== p && g.ready(p, `lom:${komu.id}`, 60_000))
    tellLater(g, komu, msg('{imie} rozbiera coś twojego. Zwrot dla ciebie: {ile:zl}.', {imie: p.name, ile: Math.round(ile)}))
}
