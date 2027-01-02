import tory from './tory.ts'
import drogi from './drogi.ts'
import auta from './auta.ts'
import oplaty from './oplaty.ts'
import kursy from './kursy.ts'
import woda from './woda.ts'
import budynki from './budynki.ts'
import mapa from './mapa.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.14, każda część w swoim pliku */
export default {
  'Bramki, taksówka i wygodniejsza jazda': 'Toll gates, a taxi and easier driving',
  'Kilkadziesiąt uwag graczy naraz: lepsze drogi i przejazdy, auta, które trzymają się jezdni, i kursy bez niespodzianek.':
    'Dozens of player requests at once: better roads and crossings, cars that stay on the road and routes without surprises.',
  ...tory,
  ...drogi,
  ...auta,
  ...oplaty,
  ...kursy,
  ...woda,
  ...budynki,
  ...mapa
} satisfies Dict
