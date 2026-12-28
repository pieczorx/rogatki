import {createHash} from 'node:crypto'
import {existsSync, readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {extname, join, resolve, sep} from 'node:path'
import {promisify} from 'node:util'
import {brotliCompress, constants, gzip} from 'node:zlib'
import {DEFAULT, type LangId, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {banner, fill, marksIn, offerFor} from '../strona/pasek.ts'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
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

const br = promisify(brotliCompress)
const gz = promisify(gzip)

interface Packed {
  type: string
  tag: string
  plain: Buffer
  br: Buffer | null
  gzip: Buffer | null
}

async function pack(plain: Buffer, kind: string, quality = 6): Promise<Packed> {
  const type = TYPES[kind] ?? 'application/octet-stream'
  const tag = `"${createHash('sha1').update(plain).digest('base64url').slice(0, 20)}"`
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
export function pages(root: string, inserts: Inserts = {}): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const list = join(root, '..', 'strony.json')
  const site = new Map<string, Site>(existsSync(list) ? Object.entries(JSON.parse(readFileSync(list, 'utf8')) as Record<string, Site>) : [])
  const known = new Map<string, Promise<Packed>>()
  const ready = new Map<string, {until: number; page: Promise<Packed>}>()

  /** Dokument z paskiem języka i świeżymi liczbami */
  function document(at: Site, headers: IncomingMessage['headers']): Promise<Packed> {
    const offer = offerFor(at.lang, headers)
    const key = `${at.file} ${offer ?? ''}`
    const old = ready.get(key)
    if (old && old.until > Date.now()) return old.page
    const entry = {until: Infinity, page: make()}
    ready.set(key, entry)
    entry.page.catch(() => ready.delete(key))
    return entry.page

    async function make(): Promise<Packed> {
      const html = await readFile(join(root, at.file), 'utf8')
      const names = marksIn(html).filter(name => name !== 'pasek')
      if (names.length) entry.until = Date.now() + FRESH_MS
      const parts = Object.fromEntries(names.map(name => [name, inserts[name]?.(at.lang) ?? '']))
      return pack(Buffer.from(fill(html, {...parts, pasek: offer ? banner(offer, at.paths[offer]) : ''})), '.html', names.length ? 4 : 9)
    }
  }

  function send(req: IncomingMessage, res: ServerResponse, page: Packed, status: number, cache: string, html: boolean): void {
    const {type, tag, plain, ...packed} = page
    const accepts = String(req.headers['accept-encoding'] ?? '')
    const how = packed.br && accepts.includes('br') ? 'br' : packed.gzip && accepts.includes('gzip') ? 'gzip' : null
    const headers = {
      'content-type': type,
      'cache-control': cache,
      etag: tag,
      vary: html ? 'accept-encoding, accept-language, cookie' : 'accept-encoding',
      'x-content-type-options': 'nosniff',
      ...(html && {'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN'}),
      ...(how && {'content-encoding': how})
    }
    if (status === 200 && req.headers['if-none-match'] === tag) {
      res.writeHead(304, headers).end()
      return
    }
    const body = how ? packed[how]! : plain
    res.writeHead(status, {...headers, 'content-length': body.length}).end(req.method === 'HEAD' ? undefined : body)
  }

  return async (req, res) => {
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
      send(req, res, await document(at, req.headers), 200, 'no-cache', true)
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
        send(req, res, await page, 200, cache, false)
        return
      } catch {
        known.delete(file)
      }
    }
    const lost = [...site.entries()].find(([, s]) => s.file.endsWith('404.html') && s.lang === langOf(path))?.[1]
    if (lost) send(req, res, await document(lost, req.headers), 404, 'no-cache', true)
    else res.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}).end('Nie ma takiej strony')
  }
}
