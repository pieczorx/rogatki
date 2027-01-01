import {REKLAMY} from '../../shared/reklamy.ts'
import {bezReklam} from '../bilet-stan.ts'
import {refuse} from '../game.ts'
import {onAsk, onBack, onPaid, owns} from '../zakupy.ts'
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
    if (bezReklam(g, p) || !g.ready(p, 'reklama', REKLAMY.odstep)) refuse('Reklama dopiero co była')
    s.safeUntil = Math.max(s.safeUntil, g.time + REKLAMY.oslona)
    s.immuneUntil = Math.max(s.immuneUntil, g.time + REKLAMY.oslona)
  } else {
    s.safeUntil = Math.min(s.safeUntil, g.time + REKLAMY.poReklamie)
    s.immuneUntil = Math.min(s.immuneUntil, g.time + REKLAMY.poReklamie)
  }
  return {ok: true}
}

onAsk('bez-reklam', (_, p) => (p.bezReklam ? 'Reklamy są już wyłączone' : null))
onPaid('bez-reklam', (g, p) => {
  p.bezReklam = true
  g.world.touch('gracz', p)
  g.tell(p, {bezReklam: true})
})
// Pieniądze wróciły, więc reklamy też. Chyba że po połączeniu dwóch postaci zapłacone jest też drugie wyłączenie.
onBack('bez-reklam', (g, p) => {
  if (owns(g, p.id, 'bez-reklam')) return
  delete p.bezReklam
  g.world.touch('gracz', p)
  g.tell(p, {bezReklam: false})
})
