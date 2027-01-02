import {watch} from 'vue'
import {REACH} from '../../shared/balance.ts'
import type {Action} from '../../shared/protocol.ts'
import {party} from '../party.ts'
import {moznaWsiasc, peronPodrozy} from '../podroz.ts'
import {naPeronie} from '../render/podlogi.ts'
import {act, acted, ui, wOknie} from '../state.ts'
import {world} from '../world.ts'
import {Odliczanie, odwolanie, type Pojazd, wsiadanie} from '../wsiadanie.ts'
import type {NowaCecha} from './cecha.ts'

/** Po budowaniu i zakupach gracz ogląda, co zrobił, a nie czeka na pociąg */
const PO_ROBOCIE_MS = 4000
/** To robi się, stojąc na peronie, i dalej się na nim czeka */
const PRZY_OKAZJI: ReadonlySet<Action['t']> = new Set<Action['t']>([
  ...(['gest', 'krzyknij', 'daj', 'nazwy', 'zdjecie'] as const),
  ...(['telefon', 'sms', 'podaruj', 'rozpakuj', 'fotka'] as const),
  ...(['przytrzymaj', 'wysiade', 'wysiadz'] as const)
])

const kursStatku = (id: number): number | null => world.statki.get(id)?.info.kurs?.id ?? null

/** Kto czeka na peronie, ten wsiada sam. Zasady są w `wsiadanie.ts`, a tu tylko to, skąd bierze się odpowiedzi. */
export const peron: NowaCecha = ({view, self}) => {
  const odliczanie = new Odliczanie()
  let robota = -Infinity
  let jechal: number | null = null
  acted(a => {
    if (!PRZY_OKAZJI.has(a.t)) robota = performance.now()
  })
  odwolanie.odwolaj = () => {
    if (!wsiadanie.teraz) return false
    odliczanie.odwolaj('peron', naPeronie(self.x, self.y))
    return true
  }
  const przytrzymaj = ({id, info}: Pojazd): void => {
    // Gracz za kierownicą sam wie, na kogo poczekać
    if (info.driver?.kind === 'maszynista') void act({t: 'przytrzymaj', train: id}, () => undefined)
  }
  odwolanie.wybierz = id => {
    const pojazd = odliczanie.wybierz(id, performance.now())
    if (pojazd) przytrzymaj(pojazd)
  }
  watch(
    () => ui.me?.riding ?? ui.me?.statek ?? null,
    () => (wsiadanie.cel = null)
  )

  const wsiadz = ({id, statek}: Pojazd): void => {
    odliczanie.wysiadl(id)
    void act(statek === null ? {t: 'wsiadz', train: id} : {t: 'wsiadz-statek', statek})
  }

  return {
    update({now}) {
      const {me} = ui
      if (!me) return
      const jedzie = me.riding ?? (me.statek === null ? null : kursStatku(me.statek))
      if (jechal !== null && jedzie === null) odliczanie.wysiadl(jechal)
      jechal = jedzie
      const nogami = me.riding === null && me.auto === null && me.statek === null
      const wPodrozy = nogami ? peronPodrozy() : null
      const krok = odliczanie.krok({
        now,
        peron: wPodrozy ?? (nogami ? naPeronie(self.x, self.y) : null),
        zasieg: wPodrozy ? REACH - 0.3 : undefined,
        x: self.x,
        y: self.y,
        idzie: self.moving,
        zajety:
          ui.phase !== 'gra' || !!ui.tool || wOknie() || ui.chatOpen || !!party.rod || document.hidden || now - robota < PO_ROBOCIE_MS,
        nieTen: id => !moznaWsiasc(id),
        przy: (x, y, reach) => view.trains.at(x, y, reach),
        obok: (x, y) => view.trains.near(x, y, REACH - 0.3)
      })
      if (!krok) return
      if (krok.co === 'wsiadaj') wsiadz(krok.pojazd)
      else przytrzymaj(krok.pojazd)
    }
  }
}
