import type {Stat} from '../../shared/goals.ts'
import type {Msg} from '../../shared/i18n/tlumacz.ts'
import type {Action} from '../../shared/protocol.ts'
import {analityka, zdarzenie} from '../analityka.ts'

/** Co z czynności graczy trafia do statystyk. Same rodzaje rzeczy i liczby: ani miejsc, ani nazw, ani treści wiadomości. */

type Zapis = [nazwa: string, co: string, ile?: number]

function opis(a: Action): Zapis | null {
  switch (a.t) {
    case 'budynek':
      return ['zbudowano', a.type]
    case 'stacja':
      return ['zbudowano', `stacja:${a.layer}`]
    case 'tor':
      return ['zbudowano', `tor:${a.layer}`, a.path.length]
    case 'droga':
      return ['zbudowano', 'droga', a.path.length]
    case 'trakcja':
    case 'siec':
      return ['zbudowano', a.t, a.tiles.length]
    case 'wezel':
    case 'most':
    case 'wiadukt':
      return ['zbudowano', `${a.t}:${a.type}`]
    case 'semafor':
    case 'myto':
      return ['zbudowano', a.t]
    case 'postaw-ciag':
    case 'postaw':
      return ['zbudowano', `ozdoba:${a.type}`]
    case 'kup-pociag':
    case 'kup-wagon':
      return ['kupiono', `${a.t === 'kup-wagon' ? 'wagon' : 'pojazd'}:${a.vehicle}`, a.t === 'kup-pociag' ? a.ile : undefined]
    case 'kup-auto':
    case 'kup-statek':
      return ['kupiono', `${a.t === 'kup-auto' ? 'auto' : 'statek'}:${a.type}`]
    case 'kup':
      return ['kupiono', `rzecz:${a.item}`, a.count]
    case 'kup-dzialke':
      return ['kupiono', 'dzialka']
    case 'ulepsz-budynek':
      return ['ulepszono', a.to]
    case 'ulepsz-stacje':
      return ['ulepszono', a.to ? `stacja:${a.to}` : 'stacja']
    case 'ulepsz-pociag':
      return ['ulepszono', `pojazd:${a.upgrade}`]
    case 'zatrudnij':
      return ['zatrudniono', 'maszynista']
    case 'tragarze':
      return a.id === undefined ? ['zatrudniono', 'tragarze', a.ile] : null
    case 'tasma':
      return ['zbudowano', 'tasma', a.path.length]
    case 'zburz-tor':
    case 'zburz-droge':
      return ['zburzono', a.t.slice(7), a.tiles.length]
    case 'zburz-budynek':
    case 'zburz-stacje':
    case 'zburz-most':
    case 'zburz-wiadukt':
    case 'zburz-wezel':
    case 'zburz-semafor':
      return ['zburzono', a.t.slice(7)]
    case 'sms':
      return ['sms', '']
    default:
      return null
  }
}

export function udaloSie(gracz: number, a: Action): void {
  if (!analityka()) return
  try {
    const z = opis(a)
    if (!z) return
    const [nazwa, co, ile = 1] = z
    zdarzenie(nazwa, {gracz, co, ile: Number.isFinite(ile) ? ile : 1})
  } catch {
    // Rzecz już stoi i jest zapłacona, więc dziwny kształt wiadomości nie może zamienić jej w odmowę
  }
}

/** Pytania, które gra zadaje sama, na przykład przy wodzeniu myszą: ich odmowa to podpowiedź, a nie kłopot */
const SAMA_PYTA = new Set(
  (
    'rozeznanie jaka-mijanka przymierz perony przejazd uloz-kurs pociag dojada zasieg nazwy wycena-budowy budynek-info surowce ' +
    'transport finanse poziom sklep najblizszy-salon sklepy-obok szukaj taxi auta statki telefon gdzie-znajomi kompas port'
  ).split(' ')
)

/** Na czym ludzie się zatrzymują: czynność i klucz zdania, które zobaczyli, bez wstawionych w nie imion i nazw */
export function odmowiono(gracz: number, a: Action, powod: Msg): void {
  if (!analityka()) return
  const t = typeof a?.t === 'string' && /^[a-z-]{1,24}$/.test(a.t) ? a.t : 'inne'
  if (!SAMA_PYTA.has(t)) zdarzenie('odmowa', {gracz, co: `${t}|${typeof powod === 'string' ? powod : powod.t}`})
}

/** Pierwszy raz w życiu postaci */
const PIERWSZE: Partial<Record<Stat, string>> = {
  tory: 'tor',
  stacje: 'stacja',
  pojazdy: 'pojazd',
  linia: 'linia',
  pasazerowie: 'pasazer',
  budynki: 'budynek',
  auta: 'auto',
  statki: 'statek'
}
const KRAKSY: Partial<Record<Stat, string>> = {zderzenia: 'zderzenie', rozjechany: 'rozjechany'}

export function licznikRosnie(gracz: number, stat: Stat, przedtem: number): void {
  const pierwszy = przedtem ? undefined : PIERWSZE[stat]
  if (pierwszy) zdarzenie('pierwszy', {gracz, co: pierwszy})
  const kraksa = KRAKSY[stat]
  if (kraksa) zdarzenie('kraksa', {gracz, co: kraksa})
}
