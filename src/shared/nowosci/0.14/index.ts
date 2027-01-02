import type {Wersja} from '../typy.ts'
import tory from './tory.ts'
import drogi from './drogi.ts'
import auta from './auta.ts'
import oplaty from './oplaty.ts'
import kursy from './kursy.ts'
import woda from './woda.ts'
import budynki from './budynki.ts'
import mapa from './mapa.ts'

export default {
  id: '0.14',
  nazwa: 'Bramki, taksówka i wygodniejsza jazda',
  dzien: '2027-01-02',
  opis: 'Kilkadziesiąt uwag graczy naraz: lepsze drogi i przejazdy, auta, które trzymają się jezdni, i kursy bez niespodzianek.',
  nowosci: [...tory, ...drogi, ...auta, ...oplaty, ...kursy, ...woda, ...budynki, ...mapa]
} satisfies Wersja
