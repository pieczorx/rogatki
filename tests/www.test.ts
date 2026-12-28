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
