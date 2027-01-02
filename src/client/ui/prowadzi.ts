import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {sprawy} from '../misje.ts'
import {ster, ui, wheel} from '../state.ts'
import {trop, zdejmijZnacznik} from '../trop.ts'
import {DROGOWSKAZ, drogowskaz, nazwaCelu, rozmiarCelu} from './drogowskaz.ts'

export interface Prowadzi {
  nazwa: string
  at: Point
  /** Bok budynku, który tam stoi */
  rozmiar: number
  /** Gdzie jest teraz strzałka i co z nią zrobić */
  jak: string
  koniec: () => void
}

/**
 * Dokąd prowadzi strzałka po „Prowadź” albo do znacznika i dlaczego w świecie jej akurat nie widać. W pociągu nie leży
 * przy nogach, bo drogi i tak nikt nie wybiera, więc bez tych słów wygląda to na zepsuty przycisk.
 * Nawigacja krok po kroku ma własny pasek (Podroz.vue), a misje i zlecenia swoje kartki.
 */
export function prowadzi(): Prowadzi | null {
  const {me} = ui
  const {cel} = drogowskaz
  if (!me || trop.nawigacja) return null
  const wyscig = sprawy.cel === 'wyscig'
  if (sprawy.cel === DROGOWSKAZ || (wyscig && !trop.znacznik)) {
    if (!cel) return null
    return {
      nazwa: nazwaCelu(cel),
      at: cel,
      rozmiar: rozmiarCelu(cel),
      jak: wyscig ? tr('Najpierw meta wyścigu') : gdzieStrzalka(),
      koniec: () => (drogowskaz.cel = null)
    }
  }
  if (!trop.znacznik || (sprawy.cel !== 'znacznik' && !wyscig)) return null
  const {x, y} = trop.znacznik
  return {
    nazwa: tr('Twój znacznik'),
    at: {x: x + 0.5, y: y + 0.5},
    rozmiar: 0,
    jak: wyscig ? tr('Najpierw meta wyścigu') : gdzieStrzalka(),
    koniec: zdejmijZnacznik
  }
}

function gdzieStrzalka(): string {
  const {me, drive} = ui
  if (me!.riding !== null) return drive ? tr('Kierunek pokazuje ta strzałka') : tr('Jedziesz. Wysiądź, a poprowadzi dalej')
  if (me!.statek !== null) return ster.statek?.helm ? tr('Płyń za żółtą strzałką') : tr('Płyniesz. Na brzegu poprowadzi dalej')
  if (me!.auto !== null) return wheel.auto?.driver ? tr('Jedź za żółtą strzałką') : tr('Jedziesz. Wysiądź, a poprowadzi dalej')
  return tr('Idź za żółtą strzałką')
}
