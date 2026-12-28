import {createServer, type Server} from 'node:http'
import type {AddressInfo} from 'node:net'
import {afterAll, beforeAll, beforeEach, expect, it, vi} from 'vitest'

// Klucze czyta się raz, przy wczytaniu pliku. Adresy z domeny .test nigdy nie istnieją.
vi.hoisted(() => {
  process.env.ADMIN_KLUCZ = 'haslo-tylko-do-testow'
  process.env.RESEND_API_KEY = 're_udawany'
  process.env.MAIL_FROM = 'Rogatki <gra@rogatki.test>'
  process.env.ADMIN_MAIL = 'dyzurny@rogatki.test'
  process.env.ADRES = 'https://gra.test'
})

import type {Baner} from '../src/server/banery.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {LIMITY} from '../src/server/limity-banerow.ts'
import {POCZTA} from '../src/server/poczta.ts'
import {remind} from '../src/server/powiadomienia.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {TestGame} from './pomoc.ts'

let server: Server
let mails: {auth: string; key: string; body: {from: string; to: string[]; subject: string; html: string; text: string}}[] = []
let status = 200
let g: TestGame
let p: Player
let now = 1_800_000_000_000

beforeAll(async () => {
  server = createServer((req, res) => {
    let text = ''
    req.on('data', part => (text += part))
    req.on('end', () => {
      mails.push({auth: req.headers.authorization!, key: String(req.headers['idempotency-key']), body: JSON.parse(text)})
      // Prawdziwy Resend potrafi powtórzyć w błędzie adres, na który nie umiał wysłać
      res
        .writeHead(status, {'content-type': 'application/json'})
        .end(JSON.stringify(status === 200 ? {id: '1'} : {name: 'validation_error', message: 'dyzurny@rogatki.test jest zły'}))
    })
  })
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  POCZTA.resend = `http://127.0.0.1:${(server.address() as AddressInfo).port}/emails`
})
afterAll(() => void server.close())
beforeEach(() => {
  g = new TestGame(new Store(':memory:'))
  p = g.join('ala')
  p.name = 'Zenon z obrazkiem'
  mails = []
  status = 200
})

function waiting(): Baner {
  const id = g.world.newId()
  const b: Baner = {
    id,
    player: p.id,
    type: 'baner-plot',
    bought: `nr-${id}`,
    paid: [`nr-${id}`],
    next: {hash: 'a'.repeat(64), bytes: 1},
    ozdoba: null,
    reports: [],
    at: now
  }
  g.world.banery.set(id, b)
  return b
}
const later = (ms: number): Promise<void> => remind(g.game, (now += ms))
const MINUTE = 60_000

it('jeden list o wszystkich czekających, z liczbą i adresem panelu, bez grafiki i bez graczy', async () => {
  await later(MINUTE)
  expect(mails).toHaveLength(0)
  waiting()
  waiting()
  await later(MINUTE)
  expect(mails).toHaveLength(1)
  const {auth, body} = mails[0]!
  expect(auth).toBe('Bearer re_udawany')
  expect(body).toMatchObject({from: 'Rogatki <gra@rogatki.test>', to: ['dyzurny@rogatki.test'], subject: 'Banery do obejrzenia: 2'})
  for (const text of [body.html, body.text]) {
    expect(text).toContain('https://gra.test/admin')
    expect(text).not.toMatch(/Zenon|aaaa|<img/)
  }
})

it('następny wychodzi najwcześniej za kwadrans i tylko wtedy, gdy doszło coś nowego', async () => {
  const b = waiting()
  await later(MINUTE)
  await later(60 * MINUTE)
  expect(mails).toHaveLength(1)
  waiting()
  await later(MINUTE)
  expect(mails).toHaveLength(2)
  for (let i = 0; i < 3; i++) waiting()
  await later(LIMITY.listCoMs - MINUTE)
  expect(mails).toHaveLength(2)
  // Wdrożenie nie jest powodem do listu przed czasem
  g.world.save()
  const {store} = g.world
  g = new TestGame(store)
  for (const id of [1, 2, 3, 4, 5].map(() => waiting().id)) expect(id).toBeGreaterThan(b.id)
  await later(30_000)
  expect(mails).toHaveLength(2)
  await later(MINUTE)
  expect(mails).toHaveLength(3)
  expect(mails.at(-1)!.body.subject).toBe('Banery do obejrzenia: 5')
})

it('obejrzany baner z nową grafiką to znowu coś nowego', async () => {
  const b = waiting()
  await later(MINUTE)
  const {next} = b
  delete b.next
  await later(20 * MINUTE)
  b.next = next!
  await later(MINUTE)
  expect(mails).toHaveLength(2)
})

it('nieudany list próbuje znowu za kwadrans, a adres nie trafia do dziennika', async () => {
  const said = vi.spyOn(console, 'error').mockReturnValue()
  status = 422
  waiting()
  await later(MINUTE)
  await later(MINUTE)
  expect(mails).toHaveLength(1)
  expect(said).toHaveBeenCalledTimes(1)
  expect(JSON.stringify(said.mock.calls)).toContain('validation_error')
  expect(JSON.stringify(said.mock.calls)).not.toContain('dyzurny')
  said.mockRestore()
  status = 200
  await later(LIMITY.listCoMs)
  expect(mails).toHaveLength(2)
  expect(new Set(mails.map(m => m.key)).size).toBe(2)
})

it('bez adresu nic nie wychodzi, a z popsutego zostaje tylko ostrzeżenie bez samego adresu', async () => {
  const keys = KLUCZE as {adminMail: string | null}
  const old = keys.adminMail
  keys.adminMail = null
  waiting()
  await later(MINUTE)
  expect(mails).toHaveLength(0)
  keys.adminMail = old
  vi.resetModules()
  vi.stubEnv('ADMIN_MAIL', 'dyzurny@rogatki.test, drugi')
  const warn = vi.spyOn(console, 'warn').mockReturnValue()
  expect((await import('../src/server/klucze.ts')).KLUCZE.adminMail).toBeNull()
  expect(JSON.stringify(warn.mock.calls)).toContain('ADMIN_MAIL')
  expect(JSON.stringify(warn.mock.calls)).not.toContain('dyzurny')
  warn.mockRestore()
  vi.unstubAllEnvs()
})
