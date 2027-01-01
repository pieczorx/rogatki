import type {IncomingHttpHeaders} from 'node:http'
import type {Kto} from './wpisy.ts'

/**
 * Jedyne sito między światem a bazą statystyk. Przechodzi przez nie każdy napis z zewnątrz: klucze, kody, adresy e-mail
 * i wszystko, czego nie znamy, zostaje po drugiej stronie. Lista mówi, co wolno, a nie czego nie wolno.
 */

const KROPKI = '…'
const MAIL = /[^\s@<>"'(),;:/]+@[^\s@<>"'(),;:/]+\.[a-z]{2,}/gi
/** Adres z małpą zapisaną w adresie strony */
const MAIL_W_ADRESIE = /[^\s/?&=]+%40[^\s/?&=]+/gi
// eslint-disable-next-line no-control-regex
const STEROWANIE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g

export const bezMaili = (text: string): string => text.replace(MAIL, `${KROPKI}@${KROPKI}`).replace(MAIL_W_ADRESIE, `${KROPKI}@${KROPKI}`)

/** Napis z zewnątrz, przycięty, bez znaków sterujących i adresów e-mail */
export function napis(v: unknown, ile = 120): string {
  if (typeof v !== 'string') return ''
  const jasny = v.slice(0, ile * 4).replaceAll(STEROWANIE, ' ')
  return bezMaili(jasny).trim().slice(0, ile)
}

const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i
/** Zwykły adres poradnika: krótkie słowa małymi literami, połączone kreską */
const SLOWA = /^[a-z\d]{1,16}(?:-[a-z\d]{1,16})*$/
/** Kody do przepisania: wielkie litery i cyfry, często w grupach */
const KOD = /^(?=.*\d)(?=.*[A-Z])[A-Z\d]{6,}$|^[A-Z\d]{3,8}(?:-[A-Z\d]{3,8})+$/
/** Po takim słowie w adresie stoi zawsze coś, co jest dla jednej osoby */
const PRZED_KODEM = /^(?:kod|kody|code|codes|token|klucz|key|haslo|password|reset|zaproszenie|invite)$/i

/** Czy to wygląda na klucz, numer sesji albo kod, a nie na słowo */
export const tajne = (text: string): boolean =>
  UUID.test(text) ||
  KOD.test(text) ||
  (/^[\da-f]{16,}$/i.test(text) && /\d/.test(text)) ||
  (text.length >= 20 && /^[\w.~+=-]+$/.test(text) && /\d/.test(text) && /[a-z]/i.test(text) && !(SLOWA.test(text) && text.includes('-')))

/** Ścieżka bez niczego, co należy do jednej osoby */
export function sciezka(raw: string): string {
  let text = raw.split(/[?#]/)[0]!.slice(0, 600)
  try {
    text = decodeURIComponent(text)
  } catch {
    // Adres, którego nie da się odczytać, zostaje taki, jaki przyszedł
  }
  const czesci = bezMaili(text.replaceAll(STEROWANIE, ' ')).split('/')
  const out = czesci.map((c, i) => (c && (PRZED_KODEM.test(czesci[i - 1] ?? '') || tajne(c)) ? KROPKI : c)).join('/')
  return out.slice(0, 200) || '/'
}

/** Znaczniki reklam: po nich wiadomo, kto przysłał gościa */
export const KLIKI = ['gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'fbclid', 'ttclid', 'twclid', 'li_fat_id', 'yclid'] as const
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'] as const
/** Tylko te wartości z adresu trafiają do bazy, reszta zostaje samą nazwą */
const JAWNE: ReadonlySet<string> = new Set([...KLIKI, ...UTM, 'ref', 'lang', 'strona', 'wersja'])

/** Czego dotyczy pytanie z adresu: znane wartości w całości, z innych sama nazwa */
export function zapytanie(raw: string): string {
  const query = raw.split('#')[0]!.split('?').slice(1).join('?')
  if (!query) return ''
  const out: string[] = []
  for (const [name, value] of new URLSearchParams(query.slice(0, 2000))) {
    if (out.length >= 20) break
    const klucz = name.toLowerCase()
    if (JAWNE.has(klucz)) out.push(`${klucz}=${napis(value, 160)}`)
    else out.push(`${/^[a-z][a-z_-]{0,19}$/.test(klucz) ? klucz : KROPKI}=${value ? KROPKI : ''}`)
  }
  return out.join('&').slice(0, 800)
}

/** Skąd ktoś przyszedł: serwer i oczyszczona ścieżka. Własne adresy zostają samą ścieżką. */
export function odsylacz(raw: string | undefined, host: string): {host: string; adres: string} {
  if (!raw) return {host: '', adres: ''}
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return {host: '', adres: ''}
  }
  // Aplikacje na Androidzie przedstawiają się jako android-app://com.google.android.gm
  const from = url.host.toLowerCase().slice(0, 100)
  if (!/^(?:https?|android-app):$/.test(url.protocol) || !from) return {host: '', adres: ''}
  const path = sciezka(url.pathname)
  return from === host.toLowerCase() ? {host: '', adres: path} : {host: from, adres: path === '/' ? from : from + path}
}

/** Nagłówki zapisywane w całości. Ciasteczek, kluczy i podpisów tu nie ma i nie może być. */
const WARTE = new Set([
  'host',
  'user-agent',
  'accept',
  'accept-language',
  'accept-encoding',
  'cache-control',
  'pragma',
  'priority',
  'dnt',
  'sec-gpc',
  'save-data',
  'upgrade-insecure-requests',
  'x-requested-with',
  'x-forwarded-proto',
  'x-forwarded-for',
  'via',
  'purpose',
  'sec-purpose',
  'x-purpose',
  'content-type',
  'content-length',
  'origin'
])
const WARTE_Z = /^sec-(?:ch-|fetch-)/
const NIGDY = /^(?:authorization|cookie|referer|x-real-ip|stripe-signature|connection|if-none-match|if-modified-since)$/

export type Naglowki = Record<string, string>

/** Kopia samych dozwolonych nagłówków. Woła ją wątek gry, więc tu nic się jeszcze nie czyści. */
export function wybierz(headers: IncomingHttpHeaders): Naglowki {
  const out: Naglowki = {}
  const inne: string[] = []
  for (const name in headers) {
    const value = headers[name]
    if (value === undefined) continue
    if (WARTE.has(name) || WARTE_Z.test(name)) out[name] = String(value).slice(0, 500)
    else if (!NIGDY.test(name) && inne.length < 20 && /^[a-z][a-z\d-]{0,40}$/.test(name)) inne.push(name)
  }
  // O nieznanym nagłówku wiadomo tylko, że był: w wartości mogłoby siedzieć cokolwiek
  if (inne.length) out['(inne)'] = inne.sort().join(', ')
  return out
}

/** Ciasteczko, które właściciel gry ustawia sobie w panelu, żeby jego wizyty się nie liczyły */
export const POMIN = 'wykolejka_pomin'
const MA_POMIN = new RegExp(`(?:^|;\\s*)${POMIN}=1(?:;|$)`)

/** Kto pyta, z samych nagłówków; adres wpisuje nginx albo wątek sieci */
export const ktoPyta = (headers: IncomingHttpHeaders): Kto => ({
  ip: String(headers['x-real-ip'] ?? '').slice(0, 64),
  naglowki: wybierz(headers),
  pomin: MA_POMIN.test(headers.cookie ?? '')
})

/** To, co w jednym zestawie zmienia się z każdym pytaniem, leży osobno, żeby zestawów było mało */
export const czysteNaglowki = (n: Naglowki): Naglowki =>
  Object.fromEntries(
    Object.entries(n)
      .filter(([name]) => name !== 'content-length')
      .map(([name, value]) => [name, tajne(value) ? KROPKI : napis(value, 400)])
      .sort(([a], [b]) => (a! < b! ? -1 : 1))
  )

/** Treść błędu: z adresów w stosie zostają same pliki, a to, co wygląda na klucz, znika */
export const blad = (v: unknown, ile: number): string =>
  typeof v === 'string'
    ? bezMaili(v.slice(0, 8000))
        .replaceAll(/\?[^\s:)]*/g, '')
        .replaceAll(/[\w.~+=-]{20,}/g, slowo => (tajne(slowo) ? KROPKI : slowo))
        .trim()
        .slice(0, ile)
    : ''
