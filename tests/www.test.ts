import {mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import type {AddressInfo} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterAll, beforeAll, expect, it} from 'vitest'
import {pages} from '../src/server/www.ts'

let server: Server
let base = ''
const folder = mkdtempSync(join(tmpdir(), 'rogatki-www-'))

beforeAll(async () => {
  writeFileSync(join(folder, 'index.html'), '<h1>Rogatki</h1>'.repeat(50))
  const page = pages(folder)
  server = createServer((req, res) => void page(req, res))
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(() => {
  server.close()
  rmSync(folder, {recursive: true, force: true})
})

it('oddaje stronę spakowaną, a popsuty adres nie gasi serwera', async () => {
  for (const path of ['/%c0%af', '/%', '/%00', '/nie-ma', '/..%2f..%2fpackage.json'])
    expect((await fetch(base + path)).status).toBeGreaterThan(399)
  const page = await fetch(base)
  expect(page.status).toBe(200)
  expect(page.headers.get('content-encoding')).toBe('gzip')
  expect(await page.text()).toContain('Rogatki')
})
