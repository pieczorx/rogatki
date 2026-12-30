import {WALK_TOWN} from './balance.ts'
import {msg, type Said} from './i18n/tlumacz.ts'

/**
 * Dlaczego nikt się nie wprowadza. Mieszkańcy przyjeżdżają pojazdami, a pieszo przychodzą tylko do małych wsi,
 * i to parę osób na minutę. Panel budynku, samouczek i dymek mówią to tymi samymi słowami.
 */
export function czemuPusto(ludnosc: number, przystanek: boolean): Said {
  if (przystanek) return msg('Przywieź ludzi z innej miejscowości: co czwarty pasażer szuka tu mieszkania.')
  return ludnosc >= WALK_TOWN / 2
    ? msg('Ludzie przyjeżdżają tu tylko pojazdami. Postaw w tej miejscowości przystanek.')
    : msg('Do małej wsi przychodzi parę osób na minutę. Z przystankiem dom zapełni się szybciej.')
}
