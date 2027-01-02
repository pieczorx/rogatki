import {chunkAt, distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {KRATER_PUSTY_MS, KRATER_ZASIEG, type MojaSzkoda, SAMO_MS} from '../../shared/zywioly.ts'
import {type Game, refuse} from '../game.ts'
import {mojeSzkody, oglos, rozeslij, stanOf, usun} from '../sim/zywioly.ts'
import type {Player} from '../types.ts'
import {type Doer, int, text} from './wejscie.ts'

const KATEGORIA = {budynek: 'budowa', auto: 'pojazdy', tor: 'tory', siec: 'tory', semafor: 'tory'} as const

function napraw(g: Game, p: Player, ktore: (one: MojaSzkoda) => boolean): number {
  const s = stanOf(g)
  const moje = mojeSzkody(g, p.id).filter(ktore)
  if (!moje.length) return refuse('Tu już nic nie trzeba naprawiać')
  const razem = moje.reduce((sum, one) => sum + one.koszt, 0)
  // Najpierw cała kwota: naprawa na raty zostawiłaby pół dachu
  if (p.money < razem) refuse(msg('Brakuje {ile:zl}', {ile: razem - p.money}))
  for (const one of moje) {
    g.charge(p, one.koszt, KATEGORIA[one.co])
    usun(g, s, one)
  }
  rozeslij(g, s)
  return moje.length
}

/** Kto pierwszy przy kraterze, ten ma kamień; dziura zostaje jeszcze chwilę, bo wszyscy robią przy niej zdjęcia */
function podniesKamien(g: Game, p: Player, id: number): void {
  const s = stanOf(g)
  const k = s.kratery.find(one => one.id === id) ?? refuse('Tego krateru już nie ma')
  if (distance(p.x, p.y, k.x, k.y) > KRATER_ZASIEG) refuse('Podejdź bliżej')
  if (!k.kamien) refuse('Ktoś był szybszy. Zostało trochę kosmicznego kurzu.')
  k.kamien = false
  k.do = g.time + KRATER_PUSTY_MS
  p.pocket.meteoryt = (p.pocket.meteoryt ?? 0) + 1
  g.tell(p, {pocket: p.pocket})
  g.experience(p, 40, 'przygody')
  g.world.touch('gracz', p)
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: 'Kamień z kosmosu!'})
  oglos(g, s)
}

/** Naprawy po groźnej pogodzie: z dowolnego miejsca, jednym przyciskiem */
export const doZywioly: Doer = (g, p, a) => {
  switch (a.t) {
    case 'napraw-szkode': {
      const co = text(a.co)
      const id = typeof a.id === 'number' && Number.isSafeInteger(a.id) ? a.id : refuse('Zła liczba')
      if (!Object.hasOwn(SAMO_MS, co)) refuse('Tu już nic nie trzeba naprawiać')
      napraw(g, p, one => one.co === co && one.id === id)
      return {ok: true}
    }
    case 'napraw-wszystko': {
      const n = napraw(g, p, () => true)
      g.toast(p, msg('Naprawione: {n} {n|rzecz|rzeczy|rzeczy}. Ekipa prosi jeszcze o herbatę.', {n}), 'dobrze')
      return {ok: true}
    }
    case 'kamien-z-nieba':
      podniesKamien(g, p, int(a.id))
      return {ok: true}
    default:
      return undefined
  }
}
