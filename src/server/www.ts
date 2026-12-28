import {readFile} from 'node:fs/promises'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {extname, join, resolve, sep} from 'node:path'
import {promisify} from 'node:util'
import {brotliCompress, constants, gzip} from 'node:zlib'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json'
}
const TEXT = new Set(['.html', '.js', '.css', '.svg', '.json', '.webmanifest'])

const br = promisify(brotliCompress)
const gz = promisify(gzip)

interface Packed {
  type: string
  plain: Buffer
  br: Buffer | null
  gzip: Buffer | null
}

/** Pliki gry prosto z dysku. Każdy czytamy i pakujemy raz, bo po zbudowaniu się nie zmieniają. */
export function pages(root: string): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const known = new Map<string, Promise<Packed>>()
  const load = async (file: string): Promise<Packed> => {
    const plain = await readFile(file)
    const kind = extname(file)
    const type = TYPES[kind] ?? 'application/octet-stream'
    if (!TEXT.has(kind)) return {type, plain, br: null, gzip: null}
    return {type, plain, br: await br(plain, {params: {[constants.BROTLI_PARAM_QUALITY]: 6}}), gzip: await gz(plain)}
  }
  return async (req, res) => {
    let path: string
    try {
      path = decodeURIComponent((req.url ?? '/').split('?')[0]!)
    } catch {
      // Boty wysyłają adresy, których nie da się odczytać; to nie powód, żeby gasić świat
      res.writeHead(400).end()
      return
    }
    const file = resolve(root, `.${path === '/' ? '/index.html' : path}`)
    if (!file.startsWith(join(root, sep)) || path.includes('\0')) {
      res.writeHead(404).end()
      return
    }
    let page = known.get(file)
    if (!page) known.set(file, (page = load(file)))
    try {
      const {type, plain, ...packed} = await page
      const accepts = String(req.headers['accept-encoding'] ?? '')
      const how = packed.br && accepts.includes('br') ? 'br' : packed.gzip && accepts.includes('gzip') ? 'gzip' : null
      res
        .writeHead(200, {
          'content-type': type,
          // Pliki z assets mają skrót w nazwie, więc nigdy się nie zmieniają
          'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
          vary: 'accept-encoding',
          ...(how && {'content-encoding': how})
        })
        .end(how ? packed[how] : plain)
    } catch {
      known.delete(file)
      res.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}).end('Nie ma takiej strony')
    }
  }
}
