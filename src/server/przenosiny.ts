import {createHash} from 'node:crypto'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {extname} from 'node:path'
import {type LangId, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {ODBIOR} from '../shared/przenosiny.ts'

/** Co jedzie ze starego adresu na nowy. Leży za krzyżykiem, a tego przeglądarka nie wysyła żadnemu serwerowi. */
interface List {
  /** Strona, na którą ktoś chciał wejść */
  cel: string
  /** Zero to klucz i drobiazgi, a dalej idą kawałki albumu, bo cały nie mieści się w adresie */
  nr: number
  ile: number
  klucz: string
  dane?: Record<string, string>
  /** Kiedy gra sama się odświeżyła; kto był w środku, wraca prosto do gry */
  nowa?: string | null
  album?: string
}

/** Firefox ucina adresy dłuższe niż milion znaków, a kodowanie dokłada swoje */
const KAWALEK = 700_000

// Obie funkcje trafiają do przeglądarki jako tekst, więc nie mogą używać niczego spoza siebie.

/** Stary adres: pakuje zapisy i odsyła z nimi na nowy. Kasuje je dopiero, gdy tamten potwierdzi, że je ma. */
export function oddaj(nowy: string, odbior: string, kawalek: number): void {
  const [, co = '', reszta = ''] = /^#(przeniesione|przenosiny=\d+):(.*)$/.exec(location.hash) ?? []
  const cel = co ? decodeURIComponent(reszta) : location.pathname + location.search + location.hash
  const dane: Record<string, string> = {}
  let album = ''
  let nowa: string | null = null
  try {
    for (const name of Object.keys(localStorage)) {
      const [, koniec] = /^(?:rogatki|wykolejka)-(.+)$/.exec(name) ?? []
      if (!koniec) continue
      // Bez sprawdzenia, skąd ktoś wraca, cudzy odnośnik mógłby skasować komuś postać
      if (co === 'przeniesione' && document.referrer.startsWith(`${nowy}/`)) localStorage.removeItem(name)
      else if (koniec === 'album') album = localStorage.getItem(name)!
      else dane[`wykolejka-${koniec}`] = localStorage.getItem(name)!
    }
    nowa = sessionStorage.getItem('rogatki-nowa-wersja')
  } catch {
    // Zablokowana pamięć: nie ma czego przenosić
  }
  const klucz = dane['wykolejka-klucz']
  if (co === 'przeniesione' || !klucz) {
    location.replace(nowy + cel)
    return
  }
  const nr = Number(co.split('=')[1] ?? 0)
  const list: List = {cel, nr, ile: 1 + Math.ceil(album.length / kawalek), klucz}
  if (nr) list.album = album.slice((nr - 1) * kawalek, nr * kawalek)
  else Object.assign(list, {dane, nowa})
  location.replace(`${nowy}${odbior}#${encodeURIComponent(JSON.stringify(list))}`)
}

/** Nowy adres: rozpakowuje, prosi o następny kawałek albo potwierdza i wpuszcza tam, dokąd ktoś szedł */
export function odbierz(stary: string): void {
  let list: List | null = null
  try {
    list = JSON.parse(decodeURIComponent(location.hash.slice(1))) as List
  } catch {
    // Ktoś wpisał ten adres z palca
  }
  history.replaceState(null, '', location.pathname)
  let cel = '/'
  try {
    const url = new URL(list!.cel, location.origin)
    if (url.origin === location.origin && url.pathname !== location.pathname) cel = url.pathname + url.search + url.hash
  } catch {
    // Jak wyżej
  }
  const wroc = (co: string): void => location.replace(`${stary}/#${co}:${encodeURIComponent(cel)}`)
  const KLUCZ = 'wykolejka-klucz'
  const ALBUM = 'wykolejka-album'
  const CZESCI = 'wykolejka-czesci'
  try {
    if (!list || typeof list.klucz !== 'string' || list.klucz.length < 16) return location.replace(cel)
    // Kto trafił tu z innej strony, mógł dostać cudzy klucz, więc niczego nie zmieniamy bez pytania
    const swoj = document.referrer.startsWith(`${stary}/`)
    const tu = localStorage.getItem(KLUCZ)
    if (!list.nr) {
      const {czyj} = JSON.parse(localStorage.getItem('wykolejka-profil') ?? '{}') as {czyj?: unknown}
      const graja = !!tu && czyj === tu.slice(-8)
      if (tu !== list.klucz && (graja || !swoj)) {
        sessionStorage.setItem('wykolejka-dawna', list.klucz)
        return location.replace(cel)
      }
      for (const [name, co] of Object.entries(list.dane ?? {}))
        if (/^wykolejka-./.test(name) && typeof co === 'string' && (tu !== list.klucz || localStorage.getItem(name) === null))
          localStorage.setItem(name, co)
      if (list.nowa) sessionStorage.setItem('wykolejka-nowa-wersja', list.nowa)
      if (localStorage.getItem(KLUCZ) !== list.klucz) return location.replace(cel)
      return wroc(list.ile > 1 && localStorage.getItem(ALBUM) === null ? 'przenosiny=1' : 'przeniesione')
    }
    if (!swoj || tu !== list.klucz) return location.replace(cel)
    const album = (list.nr > 1 ? (sessionStorage.getItem(CZESCI) ?? '') : '') + list.album
    sessionStorage.setItem(CZESCI, album)
    if (list.nr < list.ile - 1) return wroc(`przenosiny=${list.nr + 1}`)
    sessionStorage.removeItem(CZESCI)
    JSON.parse(album)
    localStorage.setItem(ALBUM, album)
    return wroc('przeniesione')
  } catch {
    // Pełna albo zablokowana pamięć: stary adres niczego nie skasował, więc można wrócić później
    location.replace(cel)
  }
}

const SLOWA: Record<LangId, {tytul: string; tekst: string; dalej: string}> = {
  pl: {tytul: 'Rogatki to teraz Wykolejka', tekst: 'Przesiadka na nowy adres. Postać jedzie z tobą.', dalej: 'Jedź dalej'},
  en: {tytul: 'Rogatki is now Wykolejka', tekst: 'Changing to a new address. Your character is coming with you.', dalej: 'Carry on'}
}
const escape = (text: string): string => text.replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`)

function strona(res: ServerResponse, head: boolean, lang: LangId, gdzie: string, skrypt: string, https: boolean): void {
  const {tytul, tekst, dalej} = SLOWA[lang]
  const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${tytul}</title>
<link rel="canonical" href="${escape(gdzie)}"><meta property="og:title" content="Wykolejka"><meta property="og:url" content="${escape(gdzie)}">
<noscript><meta http-equiv="refresh" content="0;url=${escape(gdzie)}"></noscript>
<style>body{display:grid;place-content:center;gap:12px;min-height:100vh;margin:0;padding:24px;box-sizing:border-box;background:#1d3560;color:#fbf6ea;font:500 20px/1.4 system-ui,sans-serif;text-align:center}h1,p{margin:0}a{color:#ffc83d}</style>
<script>${skrypt}</script></head><body><h1>${tytul}</h1><p>${tekst}</p><p><a href="${escape(gdzie)}">${dalej}</a></p></body></html>`
  const suma = createHash('sha256').update(skrypt).digest('base64')
  res
    .writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'content-length': Buffer.byteLength(html),
      'content-language': lang,
      'cache-control': 'no-store',
      'content-security-policy': `default-src 'none'; script-src 'sha256-${suma}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      // Druga strona poznaje po nim, że ktoś naprawdę przyjechał stąd
      'referrer-policy': 'origin',
      'x-content-type-options': 'nosniff',
      ...(https && {'strict-transport-security': 'max-age=31536000'})
    })
    .end(head ? undefined : html)
}

/** Znak `<` w napisie mógłby zamknąć skrypt przed czasem */
const wywolaj = (co: (...args: never[]) => void, ...args: unknown[]): string =>
  `(${co.toString()})(${args.map(a => JSON.stringify(a).replaceAll('<', '\\u003c')).join()})`

/**
 * Stary adres, adres z `www` i odbiór postaci pod nowym. Zwraca true, gdy odpowiedź już poszła.
 * `nowy` i `stary` to same początki adresów, bez ukośnika na końcu.
 */
export function przenosiny(nowy: string, stary: string): (req: IncomingMessage, res: ServerResponse) => boolean {
  const dom = new URL(nowy).host
  const dawny = new URL(stary).host
  const pakuje = wywolaj(oddaj, nowy, ODBIOR, KAWALEK)
  const rozpakowuje = wywolaj(odbierz, stary)
  return (req, res) => {
    const host = String(req.headers.host ?? '').toLowerCase()
    const url = req.url ?? '/'
    const path = url.split('?')[0]!
    const czyta = req.method === 'GET' || req.method === 'HEAD'
    const https = req.headers['x-forwarded-proto'] === 'https'
    const lang = LANGUAGES.find(l => l.path && (path === l.path || path.startsWith(`${l.path}/`)))?.id ?? 'pl'
    const przenies = (gdzie: string): true => {
      res.writeHead(301, {location: nowy + gdzie, 'cache-control': 'public, max-age=3600'}).end()
      return true
    }
    if (host === dawny && dawny !== dom) {
      // Otwarte karty pytają jeszcze przez chwilę, zanim same się odświeżą
      if (!czyta || path.startsWith('/api/')) return false
      const kind = extname(path)
      if (kind && kind !== '.html')
        return przenies(url.replace(/^\/(og\/)?rogatki(?=(?:-\w+)?\.(?:jpg|webmanifest))/, (_, og = '') => `/${og}wykolejka`))
      strona(res, req.method === 'HEAD', lang, nowy + url, pakuje, https)
      return true
    }
    if (host === `www.${dom}` && czyta) return przenies(url)
    if (path === ODBIOR && czyta) {
      strona(res, req.method === 'HEAD', lang, `${nowy}/`, rozpakowuje, https)
      return true
    }
    return false
  }
}
