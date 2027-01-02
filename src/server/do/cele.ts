import {poRozdziale, zamkniete} from '../../shared/cele/rozdzialy.ts'
import type {LiniaZGwiazdkami} from '../../shared/cele/typy.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {odmowGminie, wezGmine, zacznijWyzwanie} from '../cele/czasowe.ts'
import {wymienCel} from '../cele/index.ts'
import {ileGwiazdek, linieOf, ocena} from '../cele/linie.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {type Doer, text} from './wejscie.ts'

/** Co gracz może zrobić ze swoimi celami */
export const doCele: Doer = (g, p, a) => {
  switch (a.t) {
    case 'wymien-cel':
      wymienCel(g, p, text(a.id))
      return {ok: true}
    case 'zamowienie-gminy':
      if (a.biore === true) wezGmine(g, p)
      else odmowGminie(g, p)
      return {ok: true}
    case 'wyzwanie':
      zacznijWyzwanie(g, p)
      return {ok: true}
    case 'gwiazdki':
      return {ok: true, linie: gwiazdki(g, p)}
    default:
      return undefined
  }
}

/** Własne linie, od najlepszej */
const gwiazdki = (g: Game, p: Player): LiniaZGwiazdkami[] =>
  linieOf(g, p)
    .flatMap(l => ocena(l) ?? [])
    .toSorted((a, b) => ileGwiazdek(b) - ileGwiazdek(a) || b.zarobek - a.zarobek)

/** Pomnik stawia ten, kto zamknął swój rozdział celów */
export const needRozdzial = (p: Player, {id, name}: {id: string; name: string}): void => {
  const nr = poRozdziale(id)
  if (nr > zamkniete(p.cele?.ile ?? 0)) refuse(msg('{co}: po {n}. rozdziale celów', {co: msg(name), n: nr}))
}
