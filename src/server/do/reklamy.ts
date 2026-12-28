import {REKLAMY} from '../../shared/reklamy.ts'
import {refuse} from '../game.ts'
import type {Doer} from './wejscie.ts'

/**
 * Reklama na cały ekran zasłania świat, a on nie czeka. Dopóki trwa, nic nie może gracza rozjechać ani w niego trafić.
 * Ochrony nie da się brać raz za razem, bo wtedy byłaby tarczą, a nie grzecznością.
 */
export const doReklamy: Doer = (g, p, a) => {
  if (a.t !== 'reklama') return undefined
  const s = g.sessions.get(p.id)!
  if (a.on === true) {
    // Klient odlicza od końca reklamy, a serwer od początku, więc zawsze ma mniej do odczekania
    if (p.bezReklam || !g.ready(p, 'reklama', REKLAMY.odstep)) refuse('Reklama dopiero co była')
    s.safeUntil = Math.max(s.safeUntil, g.time + REKLAMY.oslona)
    s.immuneUntil = Math.max(s.immuneUntil, g.time + REKLAMY.oslona)
  } else {
    s.safeUntil = Math.min(s.safeUntil, g.time + REKLAMY.poReklamie)
    s.immuneUntil = Math.min(s.immuneUntil, g.time + REKLAMY.poReklamie)
  }
  return {ok: true}
}
