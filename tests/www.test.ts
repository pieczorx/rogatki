import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import type {AddressInfo} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterAll, beforeAll, expect, it} from 'vitest'
import {pages, type Site} from '../src/server/www.ts'

let server: Server
let base = ''
const folder = mkdtempSync(join(tmpdir(), 'rogatki-www-'))
const page = (text: string): string => `<!--wstaw:pasek--><h1>${text}</h1>`.repeat(1) + '<p>tory</p>'.repeat(80)

const home = {en: '/', pl: '/pl'}
const lost = {en: '/404', pl: '/pl/404'}
const site: Record<string, Site> = {
  '/': {file: 'index.html', lang: 'en', paths: home},
  '/pl': {file: 'pl.html', lang: 'pl', paths: home},
  '/ranking': {file: 'ranking.html', lang: 'en', paths: {en: '/ranking', pl: '/pl/ranking'}},
  '/404': {file: '404.html', lang: 'en', paths: lost},
  '/pl/404': {file: 'pl/404.html', lang: 'pl', paths: lost}
}

beforeAll(async () => {
  const root = join(folder, 'public')
  mkdirSync(join(root, 'pl'), {recursive: true})
  writeFileSync(join(folder, 'strony.json'), JSON.stringify(site))
  writeFileSync(join(root, 'index.html'), page('Home'))
  writeFileSync(join(root, 'pl.html'), page('Dom'))
  writeFileSync(join(root, 'ranking.html'), page('Top') + '<!--wstaw:gracze-->')
  writeFileSync(join(root, '404.html'), page('Lost'))
  writeFileSync(join(root, 'pl/404.html'), page('Zguba'))
  writeFileSync(join(root, 'ikona.svg'), '<svg/>')
  const answer = pages(root, {gracze: lang => `<b>${lang}</b>`})
  server = createServer((req, res) => void answer(req, res))
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(() => {
  server.close()
  rmSync(folder, {recursive: true, force: true})
})

const get = (path: string, headers: Record<string, string> = {}): Promise<Response> => fetch(base + path, {headers, redirect: 'manual'})

it('oddaje stronę spakowaną, a popsuty adres nie gasi serwera', async () => {
  for (const path of ['/%c0%af', '/%', '/%00', '/nie-ma', '/..%2f..%2fpackage.json', '/strony.json', '/..%2fstrony.json'])
    expect((await get(path)).status, path).toBeGreaterThan(399)
  const home = await get('/', {'accept-encoding': 'gzip'})
  expect(home.status).toBe(200)
  expect(home.headers.get('content-encoding')).toBe('gzip')
  expect(await home.text()).toContain('Home')
  expect((await get('/', {'if-none-match': home.headers.get('etag')!})).status).toBe(304)
})

it('pamięta stronę po znaczniku, także z listy i w innym pakowaniu', async () => {
  const first = await get('/', {'accept-encoding': 'br'})
  const tag = first.headers.get('etag')!
  expect(first.headers.get('content-encoding')).toBe('br')
  const again = await get('/', {'if-none-match': `"inny", ${tag.replace('W/', '')}`, 'accept-encoding': 'gzip'})
  expect(again.status).toBe(304)
  expect(await again.text()).toBe('')
  for (const name of ['etag', 'vary', 'cache-control', 'content-security-policy']) expect(again.headers.get(name), name).toBeTruthy()
  expect(again.headers.get('content-encoding')).toBeNull()
  expect((await get('/', {'if-none-match': '"inny"'})).status).toBe(200)
  // Ten sam adres po angielsku i po polsku nie może wyjść z jednej pamięci podręcznej
  expect(first.headers.get('vary')).toBe('accept-encoding, accept-language, cookie')
  expect((await get('/ikona.svg')).headers.get('vary')).toBe('accept-encoding')
  expect((await get('/', {'accept-encoding': 'br;q=0, gzip;q=0.5'})).headers.get('content-encoding')).toBe('gzip')
})

it('na HEAD odpowiada samymi nagłówkami, a innych metod nie zna', async () => {
  const head = await fetch(`${base}/`, {method: 'HEAD', headers: {'accept-encoding': 'identity'}})
  const full = await get('/', {'accept-encoding': 'identity'})
  expect(head.status).toBe(200)
  expect(await head.text()).toBe('')
  expect(Number(head.headers.get('content-length'))).toBe((await full.arrayBuffer()).byteLength)
  expect(head.headers.get('etag')).toBe(full.headers.get('etag'))
  const post = await fetch(`${base}/`, {method: 'POST', body: 'x'})
  expect(post.status).toBe(405)
  expect(post.headers.get('allow')).toBe('GET, HEAD')
})

it('strony mają język i nagłówki bezpieczeństwa, a HSTS tylko za szyfrowanym nginx', async () => {
  const pl = await get('/pl')
  expect(pl.headers.get('content-language')).toBe('pl')
  expect((await get('/nie-ma')).headers.get('content-language')).toBe('en')
  expect(pl.headers.get('content-security-policy')).toContain("default-src 'self'")
  expect(pl.headers.get('permissions-policy')).toContain('hid=(self)')
  expect(pl.headers.get('strict-transport-security')).toBeNull()
  expect((await get('/pl', {'x-forwarded-proto': 'https'})).headers.get('strict-transport-security')).toBe('max-age=31536000')
})

it('proponuje język przeglądarki, dopóki ktoś nie wybierze', async () => {
  const text = async (path: string, headers: Record<string, string>): Promise<string> => (await get(path, headers)).text()
  const offered = await text('/', {'accept-language': 'pl-PL,pl;q=0.9,en;q=0.5'})
  expect(offered).toContain('lang="pl"')
  expect(offered).toContain('href="/pl"')
  expect(await text('/pl', {'accept-language': 'en-US'})).toContain('href="/"')
  expect(await text('/pl', {'accept-language': 'pl'})).not.toContain('data-pasek')
  expect(await text('/', {'accept-language': 'de,fr;q=0.8'})).not.toContain('data-pasek')
  expect(await text('/', {'accept-language': 'pl', cookie: 'a=1; jezyk=en'})).not.toContain('data-pasek')
  expect(await text('/', {'accept-language': 'pl'})).not.toContain('<!--wstaw')
})

it('wkleja świeże liczby i prowadzi pod jeden adres', async () => {
  expect(await (await get('/ranking')).text()).toContain('<b>en</b>')
  const slash = await get('/ranking/?a=1')
  expect(slash.status).toBe(301)
  expect(slash.headers.get('location')).toBe('/ranking?a=1')
  expect(await (await get('/pl/nic')).text()).toContain('Zguba')
  expect(await (await get('/nic')).text()).toContain('Lost')
  expect((await get('/ikona.svg')).headers.get('content-type')).toBe('image/svg+xml')
})
