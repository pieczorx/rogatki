import {createHash, randomBytes} from 'node:crypto'
import {existsSync, readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {extname, join, resolve, sep} from 'node:path'
import {promisify} from 'node:util'
import {brotliCompress, constants, gzip} from 'node:zlib'
import {addressOf, movedTo} from '../shared/i18n/adresy.ts'
import {DEFAULT, type LangId, language, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {banner, fill, marksIn, offerFor} from '../strona/pasek.ts'
import {pozwala, WSTAWKI_REKLAM, wstawkiReklam, type Wydawca, zgodaZ} from '../strona/reklamy.ts'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
}
const TEXT = new Set(['.html', '.js', '.css', '.svg', '.json', '.xml', '.txt', '.webmanifest'])
/** Obrazki i dźwięki zmieniają się rzadko; po miesiącu przeglądarka i tak zapyta */
const MONTH = 'public, max-age=2592000'
const SLOW = ['/flagi/', '/obrazy/', '/og/', '/dzwieki/']

/**
 * Przeglądarka uruchomi tylko to, co leży na naszym serwerze, i tylko z pliku: skrypt wpisany w HTML nie ruszy.
 * Style w dokumencie muszą być dozwolone, bo tak podajemy je przy pierwszym obrazie. Zdjęcia do albumu to `data:`.
 */
const CSP = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  // Najmniejsze pliki czcionek Vite wkłada prosto do stylów
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'"
].join('; ')
/**
 * To samo dla kogoś, kto zgodził się na reklamy. Google wczytuje skrypty z adresów, które co chwilę się zmieniają, i nie
 * wspiera listy domen, tylko jednorazowy klucz (support.google.com/adsense/answer/16283098). Skrypt bez klucza nie ruszy,
 * a ten z kluczem może dołożyć następne. Reszta to ramki i obrazki reklam.
 */
const cspZReklamami = (nonce: string): string =>
  [
    "default-src 'self'",
    // Starsze przeglądarki nie znają klucza i patrzą na resztę wiersza, a nowe pomijają 'unsafe-inline' i https:
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline' 'unsafe-eval' https:`,
    "style-src 'self' 'unsafe-inline' https:",
    "font-src 'self' data: https:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https:",
    "worker-src 'self' blob:",
    'frame-src https:',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'"
  ].join('; ')
/** Miejsce na klucz w gotowym dokumencie; prawdziwy jest inny przy każdym otwarciu strony */
const KLUCZ = '%KLUCZ%'
/** Vite dokłada klucz z tego znacznika do plików, które wczytuje w trakcie gry */
const zKluczami = (html: string): string =>
  html
    .replace(/<(script|link rel="modulepreload")(?=[\s>])/g, `<$1 nonce="${KLUCZ}"`)
    .replace('</head>', `<meta property="csp-nonce" nonce="${KLUCZ}"></head>`)
/** Google sprawdza pod tym adresem, czy wolno sprzedawać tu reklamy; końcówka to numer samego Google */
const adsTxt = ({client}: Wydawca): string => `google.com, ${client.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`
/** Pad (także DualSense przez HID), pełny ekran i schowek są dla gry; o resztę strona nigdy nie zapyta */
const PERMISSIONS = [
  ...['gamepad', 'hid', 'fullscreen', 'clipboard-write', 'autoplay'].map(name => `${name}=(self)`),
  ...['camera', 'microphone', 'geolocation', 'payment', 'usb', 'serial', 'bluetooth', 'midi', 'display-capture'].map(name => `${name}=()`)
].join(', ')
const YEAR = 31_536_000

/** Czy przeglądarka bierze takie pakowanie; `br;q=0` znaczy, że nie */
const takes = (accepts: string, how: string): boolean =>
  accepts.split(',').some(part => {
    const [name = '', ...rest] = part.trim().split(/\s*;\s*/)
    return name === how && !rest.some(r => /^q=0(\.0*)?$/.test(r))
  })
/** Nagłówek bywa listą, a nginx po drodze potrafi dopisać do znacznika W/ */
const same = (wanted: string | undefined, tag: string): boolean =>
  !!wanted && wanted.split(',').some(t => t.trim() === '*' || t.trim().replace(/^W\//, '') === tag.replace(/^W\//, ''))

const br = promisify(brotliCompress)
const gz = promisify(gzip)

interface Packed {
  type: string
  tag: string
  plain: Buffer
  br: Buffer | null
  gzip: Buffer | null
  /** Dokument z reklamami: klucz wchodzi dopiero przy wysyłaniu, więc pakuje się go za każdym razem */
  open?: true
}

async function pack(plain: Buffer, kind: string, quality = 6): Promise<Packed> {
  const type = TYPES[kind] ?? 'application/octet-stream'
  // Słaby znacznik, bo ten sam plik wychodzi w trzech pakowaniach
  const tag = `W/"${createHash('sha1').update(plain).digest('base64url').slice(0, 20)}"`
  if (!TEXT.has(kind)) return {type, tag, plain, br: null, gzip: null}
  const [a, b] = await Promise.all([br(plain, {params: {[constants.BROTLI_PARAM_QUALITY]: quality}}), gz(plain)])
  return {type, tag, plain, br: a, gzip: b}
}

/** Strona serwisu z `dist/strony.json`; klucz to adres bez ukośnika na końcu */
export interface Site {
  file: string
  lang: LangId
  /** Ta sama strona w każdym języku */
  paths: Record<LangId, string>
}

/** Kawałki HTML, które zna tylko działający serwer: ranking, liczba osób w grze */
export type Inserts = Readonly<Record<string, (lang: LangId) => string>>
/** Tyle czasu żyje strona z takimi kawałkami, zanim złoży się od nowa */
const FRESH_MS = 20_000

const langOf = (path: string): LangId => LANGUAGES.find(l => l.path && (path === l.path || path.startsWith(`${l.path}/`)))?.id ?? DEFAULT

/** Strony i pliki prosto z dysku. Każdy czytamy i pakujemy raz, bo po zbudowaniu się nie zmieniają. */
export function pages(
  root: string,
  inserts: Inserts = {},
  wydawca: Wydawca | null = null
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const list = join(root, '..', 'strony.json')
  const site = new Map<string, Site>(existsSync(list) ? Object.entries(JSON.parse(readFileSync(list, 'utf8')) as Record<string, Site>) : [])
  const known = new Map<string, Promise<Packed>>()
  const ready = new Map<string, {until: number; page: Promise<Packed>}>()

  /** Dokument z paskiem języka i świeżymi liczbami */
  function document(at: Site, headers: IncomingMessage['headers']): Promise<Packed> {
    const offer = offerFor(at.lang, headers)
    const wybor = wydawca ? zgodaZ(headers.cookie) : null
    // Global Privacy Control to „nie”, choćby w ciasteczku leżała starsza zgoda
    const zgoda = pozwala(wybor) && headers['sec-gpc'] === '1' ? 'nie' : wybor
    const key = `${at.file} ${offer ?? ''} ${zgoda ?? ''}`
    const old = ready.get(key)
    if (old && old.until > Date.now()) return old.page
    const entry = {until: Infinity, page: make()}
    ready.set(key, entry)
    entry.page.catch(() => ready.delete(key))
    return entry.page

    async function make(): Promise<Packed> {
      const file = await readFile(join(root, at.file), 'utf8')
      const marks = marksIn(file)
      const names = marks.filter(name => name !== 'pasek' && !WSTAWKI_REKLAM.has(name))
      const open =
        wydawca !== null &&
        pozwala(zgoda) &&
        ((marks.includes('reklamy-gra') && wydawca.gra) || (marks.includes('reklama') && !!wydawca.strona))
      // Klucze dostaje sam szablon, zanim wejdzie do niego cokolwiek z zewnątrz, na przykład imię z rankingu
      const html = open ? zKluczami(file) : file
      const ads = wstawkiReklam(at.lang, zgoda, wydawca, addressOf('cookies', at.lang))
      if (names.length) entry.until = Date.now() + FRESH_MS
      const parts = Object.fromEntries(names.map(name => [name, inserts[name]?.(at.lang) ?? '']))
      const ready = Buffer.from(fill(html, {...parts, ...ads, pasek: offer ? banner(offer, at.paths[offer]) : ''}))
      if (open) return {type: TYPES['.html']!, tag: '', plain: ready, br: null, gzip: null, open}
      return pack(ready, '.html', names.length ? 4 : 9)
    }
  }

  /** Dokument, na którym wolno działać skryptom Google. Nikt go nie zapamiętuje, bo klucz jest dobry tylko raz. */
  async function sendOpen(req: IncomingMessage, res: ServerResponse, page: Packed, lang: LangId): Promise<void> {
    const nonce = randomBytes(18).toString('base64')
    const html = page.plain.toString('utf8').replaceAll(KLUCZ, nonce)
    send(req, res, await pack(Buffer.from(html), '.html', 4), 200, 'no-store', lang, cspZReklamami(nonce))
  }

  function send(
    req: IncomingMessage,
    res: ServerResponse,
    page: Packed,
    status: number,
    cache: string,
    lang: LangId | null,
    csp = CSP
  ): void {
    const {type, tag, plain, ...packed} = page
    const accepts = String(req.headers['accept-encoding'] ?? '')
    const how = packed.br && takes(accepts, 'br') ? 'br' : packed.gzip && takes(accepts, 'gzip') ? 'gzip' : null
    const headers = {
      'cache-control': cache,
      etag: tag,
      vary: lang ? 'accept-encoding, accept-language, cookie, sec-gpc' : 'accept-encoding',
      'x-content-type-options': 'nosniff',
      // O szyfrowaniu wie tylko nginx przed nami. Bez niego, na własnym komputerze, HSTS zamknąłby drogę do gry.
      ...(req.headers['x-forwarded-proto'] === 'https' && {'strict-transport-security': `max-age=${YEAR}`}),
      ...(lang && {
        'content-language': language(lang).id,
        'content-security-policy': csp,
        'permissions-policy': PERMISSIONS,
        'cross-origin-opener-policy': 'same-origin',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'x-frame-options': 'SAMEORIGIN'
      })
    }
    if (status === 200 && same(req.headers['if-none-match'], tag)) {
      res.writeHead(304, headers).end()
      return
    }
    const body = how ? packed[how]! : plain
    res
      .writeHead(status, {...headers, 'content-type': type, 'content-length': body.length, ...(how && {'content-encoding': how})})
      .end(req.method === 'HEAD' ? undefined : body)
  }

  return async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, {allow: 'GET, HEAD'}).end()
      return
    }
    let path: string
    const [raw = '/', query] = (req.url ?? '/').split('?')
    try {
      path = decodeURIComponent(raw)
    } catch {
      // Boty wysyłają adresy, których nie da się odczytać; to nie powód, żeby gasić świat
      res.writeHead(400).end()
      return
    }
    const clean = path.replace(/\/+(?:index\.html)?$/, '') || '/'
    const at = site.get(clean)
    if (at) {
      if (clean !== path) {
        res.writeHead(301, {location: encodeURI(clean) + (query ? `?${query}` : '')}).end()
        return
      }
      const page = await document(at, req.headers)
      if (page.open) await sendOpen(req, res, page, at.lang)
      else send(req, res, page, 200, 'no-cache', at.lang)
      return
    }
    if (path === '/ads.txt' && wydawca) {
      res.writeHead(200, {'content-type': TYPES['.txt'], 'cache-control': 'public, max-age=3600'}).end(adsTxt(wydawca))
      return
    }
    const moved = movedTo(clean, p => site.has(p))
    if (moved) {
      res.writeHead(301, {location: encodeURI(moved) + (query ? `?${query}` : '')}).end()
      return
    }
    const file = resolve(root, `.${path}`)
    const kind = extname(file)
    if (kind && kind !== '.html' && file.startsWith(join(root, sep)) && !path.includes('\0')) {
      let page = known.get(file)
      if (!page) known.set(file, (page = readFile(file).then(plain => pack(plain, kind))))
      try {
        const cache = path.startsWith('/assets/')
          ? // Pliki z assets mają skrót w nazwie, więc nigdy się nie zmieniają
            'public, max-age=31536000, immutable'
          : SLOW.some(start => path.startsWith(start))
            ? MONTH
            : 'no-cache'
        send(req, res, await page, 200, cache, null)
        return
      } catch {
        known.delete(file)
      }
    }
    const lost = [...site.entries()].find(([, s]) => s.file.endsWith('404.html') && s.lang === langOf(path))?.[1]
    if (lost) send(req, res, await document(lost, req.headers), 404, 'no-cache', lost.lang)
    else res.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}).end('404')
  }
}
