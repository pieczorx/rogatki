import {msg} from '../../shared/i18n/tlumacz.ts'
import {MAX_STAWKA, stawkaZ, ZMIANA_MS} from '../../shared/oplaty.ts'
import {type Game, refuse} from '../game.ts'
import {doZmiany, powiedzJezdzacym} from '../sim/oplaty.ts'
import type {Player} from '../types.ts'
import type {Doer} from './wejscie.ts'

/** Opłaty z wiadomości o nowym kursie; stara karta ich nie przysyła, więc wtedy gra nie udaje, że ktoś je widział */
export function widziane(v: unknown): ReadonlyMap<number, number> | undefined {
  if (!Array.isArray(v)) return undefined
  const out = new Map<number, number>()
  for (const one of v.slice(0, 50)) {
    const razy = Array.isArray(one) ? stawkaZ(one[1]) : null
    if (razy !== null && Number.isInteger(one[0])) out.set(one[0], razy)
  }
  return out
}

function ustawStawke(g: Game, p: Player, ile: unknown, zgodaPlaci: boolean): void {
  const razy = stawkaZ(ile) ?? refuse(msg('Opłata za tory może być najwyżej {n} razy wyższa od zwykłej', {n: MAX_STAWKA}))
  const stara = p.stawka
  if ((stara?.razy ?? 1) === razy && (stara?.zgodaPlaci === true) === zgodaPlaci) return
  const czeka = doZmiany(p, g.time, ZMIANA_MS)
  if (czeka) refuse(msg('Cenę można zmienić raz na kilka minut. Następny raz za {n} min.', {n: Math.ceil(czeka / 60_000)}))
  p.stawka = {razy, ...(zgodaPlaci && {zgodaPlaci}), od: g.time}
  g.tell(p, {stawka: p.stawka})
  g.world.touch('gracz', p)
  powiedzJezdzacym(g, p.id)
}

/** Ceny, które ustala właściciel torów i bramek */
export const doOplaty: Doer = (g, p, a) => {
  switch (a.t) {
    case 'stawka-torow':
      ustawStawke(g, p, a.razy, a.zgodaPlaci === true)
      return {ok: true}
    default:
      return undefined
  }
}
