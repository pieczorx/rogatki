import {bodyChanged, bodyOf, bodyPrice, cleanHuman} from '../../shared/ludzie.ts'
import {isHuman} from '../../shared/characters.ts'
import {refuse} from '../game.ts'
import type {Doer} from './wejscie.ts'

/** Nowe ciało z lustra: ubranie zostaje to samo, a za robotę płaci ten, kto ma już z czego */
export const doBody: Doer = (g, p, a) => {
  if (a.t !== 'cialo') return
  const now = isHuman(p.look) ? p.look : refuse('Zwierzęta mają swojego weterynarza')
  const look = {...cleanHuman(a.look, now), wear: now.wear}
  if (!bodyChanged(now, look)) refuse('To jest dokładnie ta sama osoba')
  g.charge(p, bodyPrice(p.level), 'zakupy')
  p.look = {...bodyOf(look), wear: now.wear}
  g.world.touch('gracz', p)
  g.showPlayer(p)
  return {ok: true}
}
