import {WERSJA_ZGODY, ZGODA_DNI} from '../shared/analityka.ts'
import type {LangId} from '../shared/i18n/jezyki.ts'

/**
 * Jedno pytanie o zgodę na wszystko, co nie jest niezbędne: statystyki i, o ile serwer je ma, reklamy Google. Te same
 * słowa widać na stronach i przed wejściem do gry. Odpowiedź o reklamach leży osobno, w `reklamy.ts`, bo serwer musi ją
 * znać już przy wysyłaniu strony.
 */

const COOKIE = 'zgoda'

/** Odpowiedź o statystykach; null, gdy nikt jej nie dał albo dotyczyła starszej wersji pytania */
export function statystykiZ(cookies: string | undefined): boolean | null {
  const [, wersja, wybor] = /(?:^|;\s*)zgoda=(\d+)\.(tak|nie)(?:;|$)/.exec(cookies ?? '') ?? []
  return Number(wersja) === WERSJA_ZGODY ? wybor === 'tak' : null
}
export const cookieStatystyk = (tak: boolean): string =>
  `${COOKIE}=${WERSJA_ZGODY}.${tak ? 'tak' : 'nie'}; max-age=${ZGODA_DNI * 86_400}; path=/; samesite=lax`

export interface TekstZgody {
  tytul: string
  tresc: string
  /** Dopisek, gdy serwer pokazuje też reklamy i jeszcze o nie nie pytał */
  oReklamach: string
  mlodzi: string
  wiecej: string
  nie: string
  tak: string
  wybieram: string
  zapisz: string
  /** Przycisk w stopce i w ustawieniach gry */
  zmien: string
  zawsze: string
  niezbedne: readonly [string, string]
  statystyki: readonly [string, string]
  reklamy: readonly [string, string]
  gpc: string
}

export const ZGODA: Record<LangId, TekstZgody> = {
  en: {
    tytul: 'Cookies: a quick ticket check',
    tresc:
      'We always log your IP address, browser headers and the pages you open. If you agree, we will also recognise this browser, and note clicks, scrolling and how fast pages load. That shows us where people get stuck.',
    oReklamach: 'Google will show adverts that pay for the server, and it will save its own cookies.',
    mlodzi: 'Under 16? Please choose “Decline”.',
    wiecej: 'What exactly we save',
    nie: 'Decline',
    tak: 'Agree',
    wybieram: 'Let me choose',
    zapisz: 'Save my choice',
    zmien: 'Change cookie consent',
    zawsze: 'Always on',
    niezbedne: ['Necessary', 'Your character, language and settings. Without them the game would not know you.'],
    statystyki: [
      'Statistics',
      'A random number for this browser, clicks, scrolling, time on page, panels opened in the game and how smoothly it runs. Only we see them.'
    ],
    reklamy: ['Google adverts', 'They pay for the server. Google saves its own cookies and may match adverts to you.'],
    gpc: 'Your browser sends a “do not track me” signal (GPC), so statistics and adverts stay off.'
  },
  pl: {
    tytul: 'Ciasteczka: kontrola biletów',
    tresc:
      'Adres IP, nagłówki przeglądarki i otwierane strony zapisujemy zawsze. Za twoją zgodą rozpoznamy też tę przeglądarkę i zanotujemy kliknięcia, przewijanie i szybkość stron. Dzięki temu widać, gdzie ludzie się gubią.',
    oReklamach: 'Google pokaże reklamy, które płacą za serwer, i zapisze własne pliki cookie.',
    mlodzi: 'Masz mniej niż 16 lat? Wybierz „Odrzuć”.',
    wiecej: 'Co dokładnie zapisujemy',
    nie: 'Odrzuć',
    tak: 'Zgadzam się',
    wybieram: 'Wybieram',
    zapisz: 'Zapisz wybór',
    zmien: 'Zmień zgody',
    zawsze: 'Zawsze włączone',
    niezbedne: ['Niezbędne', 'Twoja postać, język i ustawienia. Bez nich gra by cię nie poznała.'],
    statystyki: [
      'Statystyki',
      'Losowy numer tej przeglądarki, kliknięcia, przewijanie, czas na stronie, otwierane panele gry i płynność obrazu. Widzimy je tylko my.'
    ],
    reklamy: ['Reklamy Google', 'Płacą za serwer. Google zapisze własne pliki i może dobierać reklamy do ciebie.'],
    gpc: 'Twoja przeglądarka wysyła sygnał „nie śledź mnie” (GPC), więc statystyki i reklamy zostają wyłączone.'
  }
}

/** `pytaj`: o reklamy nikt jeszcze nie pytał; `znane`: odpowiedź już jest i da się ją zmienić; null: serwer ich nie ma */
export type OReklamach = 'pytaj' | 'znane' | null

const wybor = ([nazwa, opis]: readonly [string, string], name: string, zawsze?: string): string =>
  `<label><input type="checkbox" name="${name}"${zawsze ? ' checked disabled' : ''}><span><b>${nazwa}</b>${
    zawsze ? ` <i>${zawsze}</i>` : ''
  }<small>${opis}</small></span></label>`

/** Okno na stronach serwisu. Serwer wkłada je schowane, a pokazuje je skrypt: bez skryptów i tak nic ponad niezbędne nie działa. */
export function oknoZgody(lang: LangId, reklamy: OReklamach, cookies: string): string {
  const t = ZGODA[lang]
  return `<aside class="zgoda" role="dialog" aria-labelledby="zgoda-tytul" data-zgoda${reklamy ? ` data-reklamy="${reklamy}"` : ''} hidden>
      <h2 id="zgoda-tytul">${t.tytul}</h2>
      <p>${t.tresc}${reklamy === 'pytaj' ? ` ${t.oReklamach}` : ''} ${t.mlodzi} <a href="${cookies}">${t.wiecej}</a></p>
      <p data-gpc hidden>${t.gpc}</p>
      <div class="wybory" data-wybory hidden>${wybor(t.niezbedne, 'niezbedne', t.zawsze)}${wybor(t.statystyki, 'statystyki')}${
        reklamy ? wybor(t.reklamy, 'reklamy') : ''
      }</div>
      <div class="odpowiedzi"><button type="button" class="guzik" data-odpowiedz="nie">${t.nie}</button><button type="button" class="guzik" data-odpowiedz="tak">${t.tak}</button><button type="button" class="guzik cichy" data-odpowiedz="zapisz" hidden>${t.zapisz}</button><button type="button" class="wybieram" data-odpowiedz="wybieram">${t.wybieram}</button></div>
    </aside>`
}
