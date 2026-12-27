import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname, join, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Hub} from './hub.ts'
import {Store} from './store.ts'
import {World} from './world.ts'

const PORT = Number(process.env.SERVER_PORT ?? process.env.PORT ?? 4701)
const DATA = process.env.DANE ?? 'dane/swiat.db'
const SEED = Number(process.env.ZIARNO ?? 2026)
// Po zbudowaniu serwer leży w dist/server.mjs, a gra w dist/public
const PUBLIC = join(fileURLToPath(new URL('.', import.meta.url)), 'public')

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

const store = new Store(DATA)
const world = new World(store, SEED)

const http = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]!)
  if (path === '/api/stan') {
    res.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'}).end(JSON.stringify(hub.load))
    if (req.url?.includes('od-nowa')) hub.resetLoad()
    return
  }
  const file = resolve(PUBLIC, `.${path === '/' ? '/index.html' : path}`)
  if (!file.startsWith(PUBLIC + sep)) {
    res.writeHead(404).end()
    return
  }
  try {
    const body = await readFile(file)
    // Pliki z assets mają skrót w nazwie, więc nigdy się nie zmieniają
    const cache = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
    res.writeHead(200, {'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': cache}).end(body)
  } catch {
    res.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}).end('Nie ma takiej strony')
  }
})

const hub = new Hub(http, world)
hub.start()
// Kolejka na tysiąc osób naraz, bo po restarcie serwera wszyscy wracają w tej samej sekundzie
http.listen({port: PORT, host: process.env.HOST, backlog: 2048}, () =>
  console.log(
    `Rogatki: serwer na porcie ${PORT}, świat ${DATA}, ziarno ${world.gen.seed}, miast ${world.towns.size}, pociągów ${world.trains.size}`
  )
)

let closing = false
const close = (): void => {
  if (closing) return
  closing = true
  hub.stop()
  store.close()
  console.log('Świat zapisany')
  process.exit(0)
}
process.on('SIGINT', close)
process.on('SIGTERM', close)
// Bez tego błąd w jednym miejscu zabrałby ze sobą niezapisane sekundy wszystkich
process.on('uncaughtException', error => {
  console.error('[awaria]', error)
  try {
    world.save()
  } finally {
    process.exit(1)
  }
})
