import {type Blad, type DecyzjaZgody, NUMER, type Paczka, SPOSOBY_ZGODY} from '../../shared/analityka.ts'
import {jestProduktem} from '../../shared/ceny.ts'
import {cookieStatystyk} from '../../strona/zgoda.ts'
import {analityka} from '../analityka.ts'
import {ktoPyta} from '../analityka/czysto.ts'
import {krokSprzedazy} from '../sprzedaz.ts'
import {Hamulec, skad} from './hamulec.ts'
import {body, type Prosba, type Trasa} from './index.ts'

/**
 * /api/analityka/… : to, co przeglądarka mówi sama. Odpowiedź jest zawsze pusta i przychodzi od razu; o tym, czy wolno
 * to zapisać, decyduje dopiero wątek statystyk, na podstawie zgody, którą sam ma w bazie.
 */

const MINUTA = 60_000
/** Zgodna przeglądarka wysyła kilkanaście paczek na minutę, a za jednym adresem bywa cała szkoła */
const paczki = new Hamulec(300, MINUTA)
const bledy = new Hamulec(20, MINUTA)
const reszta = new Hamulec(60, MINUTA)
const LIMIT = 32 * 1024

const NAZWY: Record<string, (ask: Prosba, tresc: Record<string, unknown>) => void> = {
  jest: ({req}) => analityka()?.wpis(['jest', {...ktoPyta(req.headers), czas: Date.now()}]),
  blad: ({req}, b) => {
    const {gdzie, tekst, stos, sciezka} = b as Partial<Blad>
    const agent = String(req.headers['user-agent'] ?? '')
    if (typeof tekst !== 'string' || typeof stos !== 'string' || typeof sciezka !== 'string') return
    const ten = {gdzie: gdzie === 'gra' ? 'gra' : 'strona', tekst, stos, sciezka} as const
    analityka()?.wpis(['blad', {...ten, agent, wersja: analityka()!.wersja, czas: Date.now()}])
  },
  zgoda: ({req, res}, d) => {
    const {statystyki, reklamy, jak, gdzie, jezyk, wersja, nr} = d as Partial<DecyzjaZgody>
    const sposob = SPOSOBY_ZGODY.find(s => s === jak)
    if (typeof statystyki !== 'boolean' || !sposob || typeof wersja !== 'number') return
    const decyzja: DecyzjaZgody = {
      statystyki,
      ...(typeof reklamy === 'boolean' && {reklamy}),
      jak: sposob,
      gdzie: gdzie === 'gra' ? 'gra' : 'strona',
      jezyk: String(jezyk ?? '').slice(0, 5),
      wersja,
      ...(typeof nr === 'string' && NUMER.test(nr) && {nr})
    }
    analityka()?.polecenie(['zgoda', {...ktoPyta(req.headers), ...decyzja, czas: Date.now()}])
    // Plik zapisany przez skrypt Safari kasuje po tygodniu, a ten od serwera zostawia na tyle, na ile jest
    res.setHeader('set-cookie', cookieStatystyk(statystyki))
  },
  paczka: ({req}, p) => {
    const {nr, gdzie, wpisy} = p as Partial<Paczka>
    if (typeof nr !== 'string' || !NUMER.test(nr) || !Array.isArray(wpisy)) return
    const czyje = ktoPyta(req.headers)
    analityka()?.wpis(['paczka', {...czyje, nr, gdzie: gdzie === 'gra' ? 'gra' : 'strona', wpisy, czas: Date.now()}])
  },
  /** Ktoś chce coś kupić: otworzyła się kasa albo najpierw musi założyć konto. Dalsze kroki, aż po zwrot, serwer zna sam. */
  kasa: ({player}, {co, konto}) => {
    if (player && jestProduktem(co)) krokSprzedazy(konto === false ? 'bez-konta' : 'kasa', {gracz: player.id, co})
  }
}
const HAMULCE: Partial<Record<string, Hamulec>> = {paczka: paczki, blad: bledy}

export const zbieranie: Trasa = async ask => {
  const {req, res, url} = ask
  const co = /^\/api\/analityka\/([a-z]+)$/.exec(url.pathname)?.[1]
  const run = co && Object.hasOwn(NAZWY, co) ? NAZWY[co] : undefined
  if (!run || req.method !== 'POST') return false
  const koniec = (status: number): true => {
    res.writeHead(status, {'cache-control': 'no-store'}).end()
    return true
  }
  // Cudza strona mogłaby nabijać nam statystyki przeglądarkami swoich gości
  const skadStrona = req.headers['sec-fetch-site']
  if (skadStrona !== undefined && skadStrona !== 'same-origin') return koniec(403)
  // Cofnięcie zgody przechodzi zawsze, choćby ktoś klikał bez opamiętania
  if (co !== 'zgoda' && !(HAMULCE[co!] ?? reszta).bierz(skad(req))) return koniec(429)
  try {
    const tresc: unknown = JSON.parse(String(await body(req, LIMIT)) || '{}')
    if (tresc && typeof tresc === 'object') run(ask, tresc as Record<string, unknown>)
  } catch {
    return koniec(400)
  }
  return koniec(204)
}
