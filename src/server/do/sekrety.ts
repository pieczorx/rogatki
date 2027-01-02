import {distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {isSekret, PUNKTY_ZA_SEKRET, type SekretId, sekretOf} from '../../shared/sekrety/index.ts'
import {type Game, refuse} from '../game.ts'
import {naEkranieTeraz, zdjecieSekretu} from '../sim/sekrety-swiat.ts'
import type {Player} from '../types.ts'
import {type Doer, text} from './wejscie.ts'

/** Tak blisko trzeba stać, żeby coś zobaczyć na własne oczy */
const WIDAC = 14

/** Gracz odkrył easter egg. Liczy się tylko pierwszy raz; wtedy oddaje true. */
export function sekret(g: Game, p: Player, id: SekretId): boolean {
  if (p.sekrety?.includes(id)) return false
  p.sekrety = [...(p.sekrety ?? []), id]
  g.tell(p, {sekrety: p.sekrety})
  g.toast(p, msg('Sekret odkryty: {co}', {co: msg(sekretOf(id).nazwa)}), 'dobrze')
  g.experience(p, PUNKTY_ZA_SEKRET, 'sekrety')
  g.bump(p, 'sekrety')
  return true
}

/** Stało się coś, co widzi każdy w pobliżu */
export function sekretObok(g: Game, id: SekretId, x: number, y: number, far = WIDAC): void {
  for (const {player} of g.sessions.values()) if (distance(player.x, player.y, x, y) <= far) sekret(g, player, id)
}

export const doSekrety: Doer = (g, p, a) => {
  if (a.t === 'pozowanie') {
    if (g.ready(p, 'zdjecie', 900)) zdjecieSekretu(g, p)
    return {ok: true}
  }
  if (a.t !== 'sekret') return undefined
  const id = text(a.id)
  if (!isSekret(id) || !sekretOf(id).ekran || !naEkranieTeraz(g, id)) return refuse('Tego sekretu tak się nie odkrywa')
  sekret(g, p, id)
  return {ok: true}
}
