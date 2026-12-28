import {createHash} from 'node:crypto'
import {existsSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import type {AddressInfo} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest'

// Klucze i folder czyta się raz, przy wczytaniu pliku, więc muszą być wcześniej niż importy
const PASSWORD = vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_udawany'
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_udawany'
  process.env.STRIPE_API = 'http://127.0.0.1:1'
  process.env.ADMIN_KLUCZ = 'haslo-tylko-do-testow'
  return 'haslo-tylko-do-testow'
})
const FOLDER = vi.hoisted(() => {
  const fs = process.getBuiltinModule('node:fs')
  const os = process.getBuiltinModule('node:os')
  const path = process.getBuiltinModule('node:path')
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'rogatki-banery-'))
  process.env.DANE = path.join(folder, 'swiat.db')
  return folder
})

import {api} from '../src/server/api/index.ts'
import {type Baner, banersOf, diary, REPORT_LEVEL, REPORTS, STRIKES, tidy} from '../src/server/banery.ts'
import {giveOzdoby} from '../src/server/do/ozdoby.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {readWebp} from '../src/server/webp.ts'
import {addPurchase, disputeClosed, disputed, paid, refunded, type Zakup} from '../src/server/zakupy.ts'
import type {BanerInfo} from '../src/shared/banery.ts'
import {GRAFIKA_MAX, rozmiarGrafiki, TABLICE} from '../src/shared/catalog/tablice.ts'
import type {Point} from '../src/shared/geo.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

// --- Pliki WebP składane ręcznie ---

const chunk = (name: string, data: Buffer): Buffer => {
  const head = Buffer.alloc(8)
  head.write(name, 0, 'latin1')
  head.writeUInt32LE(data.length, 4)
  return Buffer.concat([head, data, Buffer.alloc(data.length & 1)])
}
const riff = (...chunks: Buffer[]): Buffer => chunk('RIFF', Buffer.concat([Buffer.from('WEBP'), ...chunks]))
function frame(w: number, h: number, seed = 'a', size = 400): Buffer {
  const data = Buffer.alloc(size, seed)
  data[0] = 0x10
  data.writeUIntBE(0x9d012a, 3, 3)
  data.writeUInt16LE(w, 6)
  data.writeUInt16LE(h, 8)
  return data
}
const picture = (type: string, seed = 'a'): Buffer => {
  const {w, h} = rozmiarGrafiki(type)
  return riff(chunk('VP8 ', frame(w, h, seed)))
}

let servers: Server[] = []
let base = ''
let g: TestGame
let refunds = 0

const listen = async (run: Parameters<typeof createServer>[1]): Promise<string> => {
  const server = createServer(run!)
  servers.push(server)
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}
beforeAll(async () => {
  ;(KLUCZE as {stripeApi: string}).stripeApi = await listen((_req, res) => {
    refunds++
    res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify({id: 're_1', status: 'succeeded'}))
  })
  base = await listen((req, res) => {
    if (!api(req, res, () => g.game)) res.writeHead(404).end('nie nasze')
  })
})
afterAll(() => {
  for (const s of servers) s.close()
  servers = []
  rmSync(FOLDER, {recursive: true, force: true})
})
beforeEach(() => {
  g = new TestGame(new Store(':memory:'))
  refunds = 0
})

let who = 0
interface Ktos {
  p: Player
  auth: Record<string, string>
}
/** Każdy ma inny numer i inne miejsce, bo hamulec pamięta ich między testami */
function player(): Ktos {
  const key = `klucz-do-banerow-${++who}-abcdefgh`
  for (let i = 0; i < who; i++) g.world.newId()
  const p = g.join(createHash('sha256').update(key).digest('hex'))
  p.level = 10
  return {p, auth: {authorization: `Bearer ${key}`, 'x-real-ip': `10.1.${who >> 8}.${who & 255}`}}
}

/** Daje graczowi pustą i płaską działkę */
function land(p: Player): Point {
  const home = g.world.towns.get(g.world.spawnTown!)!
  for (let r = 8; r < 80; r += 4)
    for (const [dx, dy] of [
      [r, 0],
      [0, r],
      [-r, 0],
      [0, -r]
    ] as const) {
      const at = plotCorner(plotAt(home.x + dx, home.y + dy))
      const cells = Array.from({length: 16}, (_, i) => ({x: at.x + (i % 4), y: at.y + Math.floor(i / 4)}))
      if (
        !cells.every(
          c => isBuildable(g.world.kind(c.x, c.y)) && !g.world.blocked(c.x, c.y) && !g.world.road(c.x, c.y) && !g.world.rail(c.x, c.y)
        )
      )
        continue
      p.money = 1e6
      g.put(p, at.x + 1, at.y + 1)
      if (g.game.act(p.id, {t: 'kup-dzialke', plot: plotAt(at.x, at.y), price: 1e6}).ok) return at
    }
  throw new Error('Nie ma pustej działki')
}

const send = (k: Ktos, type: string, file: Buffer, id?: number): Promise<Response> =>
  fetch(`${base}/api/banery/wgraj?typ=${type}${id === undefined ? '' : `&baner=${id}`}`, {
    method: 'POST',
    headers: k.auth,
    body: new Uint8Array(file)
  })
const draft = async (k: Ktos, type = 'baner-tablica', seed = 'a'): Promise<Baner> => {
  const answer = await send(k, type, picture(type, seed))
  expect(answer.status).toBe(200)
  return g.world.banery.get(((await answer.json()) as {baner: BanerInfo}).baner.id)!
}
let orders = 0
function buy(b: Baner): Zakup {
  const nr = `nr-${++orders}`
  const z = addPurchase(g.game, {
    nr,
    session: `cs_${nr}`,
    product: 'baner',
    player: b.player,
    ref: String(b.id),
    amount: 200,
    currency: 'pln',
    status: 'czeka',
    at: Date.now()
  })
  paid(g.game, z, `pi_${nr}`)
  return z
}
const seen = (b: Baner): BanerInfo => banersOf(g.game, b.player).find(i => i.id === b.id)!
const look = (hash: string): Promise<Response> => fetch(`${base}/banery/${hash}.webp`)

/** Wchodzi do panelu i oddaje ciasteczko razem z żetonem z formularza */
async function admin(): Promise<{cookie: string; token: string; page: string}> {
  const answer = await fetch(`${base}/admin/wejdz`, {
    method: 'POST',
    redirect: 'manual',
    headers: {'x-real-ip': `10.9.0.${++who & 255}`},
    body: new URLSearchParams({haslo: PASSWORD})
  })
  expect(answer.status).toBe(303)
  const cookie = answer.headers.get('set-cookie')!.split(';')[0]!
  const page = await (await fetch(`${base}/admin`, {headers: {cookie}})).text()
  return {cookie, page, token: /name="zeton" value="([\w-]+)"/.exec(page)![1]!}
}
async function decide(b: Baner, what: Record<string, string>, hash = (b.next ?? b.live)!.hash): Promise<number> {
  const {cookie, token} = await admin()
  const form = new URLSearchParams({zeton: token, baner: String(b.id), hash, ...what})
  const answer = await fetch(`${base}/admin/decyzja`, {method: 'POST', redirect: 'manual', headers: {cookie}, body: form})
  return answer.status
}

describe('plik', () => {
  it('przechodzi tylko zwykły WebP, a z rozszerzonego zostaje sam obraz', () => {
    const plain = riff(chunk('VP8 ', frame(864, 576)))
    expect(readWebp(plain)).toMatchObject({w: 864, h: 576})
    expect(readWebp(plain)!.data.equals(plain)).toBe(true)
    const camera = riff(
      chunk('VP8X', Buffer.alloc(10)),
      chunk('ICCP', Buffer.alloc(7)),
      chunk('VP8 ', frame(864, 576)),
      chunk('EXIF', Buffer.from('GPS 52.2, 21.0'))
    )
    expect(readWebp(camera)!.data.equals(plain)).toBe(true)
  })

  it('odrzuca wszystko, co tylko udaje obraz', () => {
    const good = picture('baner-tablica')
    const bad: Buffer[] = [
      Buffer.alloc(0),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'.repeat(4)),
      Buffer.from('GIF89a'.padEnd(100)),
      good.subarray(0, -10),
      Buffer.concat([good, Buffer.from('<script>alert(1)</script>')]),
      riff(chunk('VP8L', Buffer.alloc(50))),
      riff(chunk('VP8X', Buffer.alloc(10)), chunk('ANIM', Buffer.alloc(6)), chunk('VP8 ', frame(864, 576))),
      riff(chunk('VP8X', Buffer.alloc(10)), chunk('ALPH', Buffer.alloc(6)), chunk('VP8 ', frame(864, 576))),
      riff(chunk('VP8 ', frame(864, 576)), chunk('VP8 ', frame(864, 576))),
      riff(chunk('VP8 ', Buffer.alloc(40)))
    ]
    const lying = Buffer.from(good)
    lying.writeUInt32LE(0xfffffff0, 16)
    for (const file of [...bad, lying]) expect(readWebp(file)).toBeNull()
  })
})

describe('banery', () => {
  it('każdy nośnik ma rozmiar grafiki, który zmieści się w limicie i zgadza z proporcjami', () => {
    expect(TABLICE.length).toBeGreaterThanOrEqual(10)
    for (const t of TABLICE) {
      const {w, h} = rozmiarGrafiki(t.id)
      expect(w % 2 || h % 2).toBe(0)
      expect(Math.abs(w / h / t.image - 1)).toBeLessThan(0.01)
    }
  })

  it('wgrywa tylko gracz i tylko obraz o dokładnym rozmiarze', async () => {
    const k = player()
    expect((await send({p: k.p, auth: {}}, 'baner-tablica', picture('baner-tablica'))).status).toBe(401)
    expect((await send(k, 'constructor', picture('baner-tablica'))).status).toBe(409)
    expect((await send(k, 'baner-tablica', picture('baner-plot'))).status).toBe(409)
    expect((await send(k, 'baner-tablica', Buffer.alloc(GRAFIKA_MAX + 1))).status).toBe(413)
    expect((await send(k, 'baner-tablica', picture('baner-tablica'), 12345)).status).toBe(409)
    expect(g.world.banery.size).toBe(0)
  })

  it('niezatwierdzonej grafiki nie dostanie nikt poza właścicielem', async () => {
    const k = player()
    const other = player()
    const b = await draft(k)
    const {hash} = b.next!
    const preview = (auth: Record<string, string>): Promise<Response> => fetch(`${base}/api/banery/${b.id}/podglad`, {headers: auth})
    expect((await look(hash)).status).toBe(404)
    buy(b)
    expect(seen(b).state).toBe('czeka')
    expect((await look(hash)).status).toBe(404)
    expect((await preview(other.auth)).status).toBe(404)
    expect((await preview({})).status).toBe(404)
    const mine = await preview(k.auth)
    expect(mine.status).toBe(200)
    expect(mine.headers.get('cache-control')).toContain('no-store')
    expect(await decide(b, {co: 'tak'})).toBe(303)
    const all = await look(hash)
    expect(all.status).toBe(200)
    expect(all.headers.get('content-type')).toBe('image/webp')
    expect(all.headers.get('x-content-type-options')).toBe('nosniff')
    expect(all.headers.get('content-security-policy')).toContain('sandbox')
    expect(Buffer.from(await all.arrayBuffer()).equals(picture('baner-tablica'))).toBe(true)
  })

  it('pod /banery/ nie ma nic poza zatwierdzonymi grafikami', async () => {
    const k = player()
    const b = await draft(k)
    buy(b)
    await decide(b, {co: 'tak'})
    expect(existsSync(join(FOLDER, 'banery', 'dziennik.jsonl'))).toBe(true)
    const {hash} = b.live!
    for (const path of [
      'dziennik.jsonl',
      '',
      '%2e%2e/swiat.db',
      '..%2fswiat.db',
      `${hash}`,
      `${hash}.webp/x`,
      `${hash.toUpperCase()}.webp`,
      `${hash}.webp%00.html`
    ])
      expect((await fetch(`${base}/banery/${path}`)).status, path).toBe(404)
    expect((await fetch(`${base}/banery/${hash}.webp`, {method: 'POST'})).status).toBe(404)
  })

  it('stawia się tylko zapłacony baner, jeden raz, i da się go przenieść za darmo', async () => {
    const k = player()
    const at = land(k.p)
    const b = await draft(k)
    const put = {t: 'postaw', type: 'baner-tablica', x: at.x + 1.5, y: at.y + 1.5, turn: 0} as const
    expect(g.refusal(k.p, put)).toBe('Nie ma takiego banera')
    expect(g.refusal(k.p, {...put, baner: b.id})).toBe('Nie ma takiego banera')
    buy(b)
    expect(g.refusal(k.p, {...put, type: 'baner-plot', baner: b.id})).toBe('Ten baner ma inny nośnik')
    const {money, xp} = k.p
    const {id} = g.do(k.p, {...put, baner: b.id})
    expect([k.p.money, k.p.xp]).toEqual([money, xp])
    expect(g.world.ozdoby.get(id!)!.image).toBeUndefined()
    expect(g.refusal(k.p, {...put, x: at.x + 3, baner: b.id})).toMatch('już gdzieś stoi')
    await decide(b, {co: 'tak'})
    expect(g.world.ozdoby.get(id!)!.image).toBe(`${b.live!.hash}.webp`)
    expect(g.events('ozdoby').at(-1)![1][0]).toMatchObject({id, image: `${b.live!.hash}.webp`})
    g.do(k.p, {t: 'zabierz-ozdobe', id: id!})
    expect(seen(b)).toMatchObject({state: 'wisi', ozdoba: null})
    const again = g.do(k.p, {...put, baner: b.id}).id!
    expect(g.world.ozdoby.get(again)!.image).toBe(`${b.live!.hash}.webp`)
    expect((await fetch(`${base}/api/banery/${b.id}/zdejmij`, {method: 'POST', headers: player().auth})).status).toBe(409)
    expect((await fetch(`${base}/api/banery/${b.id}/zdejmij`, {method: 'POST', headers: k.auth})).status).toBe(200)
    expect(g.world.ozdoby.has(again)).toBe(false)
    expect(k.p.money).toBe(money)
  })

  it('cudzego banera nie da się postawić ani przejąć razem z ziemią', async () => {
    const k = player()
    const at = land(k.p)
    const b = await draft(k)
    buy(b)
    const id = g.do(k.p, {t: 'postaw', type: b.type, x: at.x + 1.5, y: at.y + 1.5, turn: 0, baner: b.id}).id!
    const thief = player()
    g.put(thief.p, at.x + 1, at.y + 1)
    expect(g.refusal(thief.p, {t: 'postaw', type: b.type, x: at.x + 3, y: at.y + 1.5, turn: 0, baner: b.id})).toBe('Nie ma takiego banera')
    giveOzdoby(g.game, [plotAt(at.x, at.y)], thief.p.id)
    expect(g.world.ozdoby.get(id)!.owner).toBe(k.p.id)
    expect((await send(thief, b.type, picture(b.type, 'z'), b.id)).status).toBe(409)
  })

  it('podmiana grafiki wraca do kolejki bez dopłaty, a stara wisi dalej', async () => {
    const k = player()
    const b = await draft(k)
    buy(b)
    await decide(b, {co: 'tak'})
    const old = b.live!.hash
    expect((await send(k, b.type, picture(b.type, 'b'), b.id)).status).toBe(200)
    const fresh = b.next!.hash
    expect(seen(b)).toMatchObject({state: 'zmiana', picture: fresh})
    expect([(await look(old)).status, (await look(fresh)).status]).toEqual([200, 404])
    await decide(b, {co: 'nie', powod: 'cudze', dopisek: 'to logo sklepu'})
    expect(seen(b)).toMatchObject({state: 'wisi', picture: old, why: 'cudze', note: 'to logo sklepu'})
    expect(refunds).toBe(0)
  })

  it('po miesiącach wiszenia nie da się odzyskać pieniędzy śmieciową grafiką na innym nośniku', async () => {
    const k = player()
    const b = await draft(k)
    const z = buy(b)
    await decide(b, {co: 'tak'})
    expect((await send(k, 'baner-plot', picture('baner-plot'), b.id)).status).toBe(200)
    expect(b.live).toBeUndefined()
    await decide(b, {co: 'nie', powod: 'nagosc'})
    expect(seen(b)).toMatchObject({state: 'pusty', why: 'nagosc', type: 'baner-plot'})
    expect([z.status, refunds]).toEqual(['zaplacone', 0])
  })

  it('odrzucony baner znika i oddaje pieniądze', async () => {
    const k = player()
    const at = land(k.p)
    const b = await draft(k)
    const z = buy(b)
    const id = g.do(k.p, {t: 'postaw', type: b.type, x: at.x + 1.5, y: at.y + 1.5, turn: 0, baner: b.id}).id!
    expect(await decide(b, {co: 'nie', powod: 'constructor'})).toBe(409)
    expect(await decide(b, {co: 'nie', powod: 'nagosc'})).toBe(303)
    await vi.waitFor(() => expect(z.status).toBe('zwrot'))
    expect(refunds).toBe(1)
    expect(seen(b)).toMatchObject({state: 'odrzucony', why: 'nagosc', picture: null})
    expect(g.world.ozdoby.has(id)).toBe(false)
    expect(diary(1)[0]).toMatchObject({what: 'odrzucony', baner: b.id, player: k.p.id, why: 'nagosc'})
  })

  it('decyzja dotyczy tylko tej grafiki, którą ktoś naprawdę widział', async () => {
    const k = player()
    const b = await draft(k)
    buy(b)
    const kitten = b.next!.hash
    await send(k, b.type, picture(b.type, 'z'), b.id)
    expect(await decide(b, {co: 'tak'}, kitten)).toBe(409)
    expect(b.live).toBeUndefined()
  })

  it('po kilku odrzuconych banerach nie da się wgrać następnego', async () => {
    const k = player()
    for (let i = 0; i < STRIKES; i++) {
      const b = await draft(k, 'baner-tablica', String(i))
      buy(b)
      await decide(b, {co: 'nie', powod: 'inne'})
    }
    expect((await send(k, 'baner-tablica', picture('baner-tablica'))).status).toBe(409)
  })

  it('znika po zgłoszeniach z różnych miejsc, a uznany za dobry już nie', async () => {
    const k = player()
    const at = land(k.p)
    const b = await draft(k)
    buy(b)
    const ozdoba = g.do(k.p, {t: 'postaw', type: b.type, x: at.x + 1.5, y: at.y + 1.5, turn: 0, baner: b.id}).id!
    const report = async (from: Ktos, why = 'nienawisc'): Promise<number> =>
      (await fetch(`${base}/api/banery/zglos`, {method: 'POST', headers: from.auth, body: JSON.stringify({ozdoba, why})})).status
    expect(await report(player())).toBe(409)
    await decide(b, {co: 'tak'})
    expect(await report(k)).toBe(409)
    expect(await report(player(), 'bo tak')).toBe(400)
    const first = player()
    expect([await report(first), await report(first)]).toEqual([200, 409])
    // To samo miejsce i świeże postacie liczą się najwyżej raz
    for (let i = 0; i < REPORTS; i++) await report({...player(), auth: {...player().auth, 'x-real-ip': first.auth['x-real-ip']!}})
    const fresh = player()
    fresh.p.level = REPORT_LEVEL - 1
    await report(fresh)
    expect(b.hidden).toBeUndefined()
    for (let i = 1; i < REPORTS; i++) await report(player())
    expect(b.hidden).toBe(true)
    expect(seen(b).state).toBe('sprawdzany')
    expect(g.world.ozdoby.get(ozdoba)!.image).toBeUndefined()
    expect((await look(b.live!.hash)).status).toBe(404)
    await decide(b, {co: 'tak'})
    expect((await look(b.live!.hash)).status).toBe(200)
    for (let i = 0; i < REPORTS + 1; i++) await report(player())
    expect(b.hidden).toBeUndefined()
    expect(refunds).toBe(0)
  })

  it('spór w banku chowa baner, a wygrany oddaje go z powrotem', async () => {
    const b = await draft(player())
    const z = buy(b)
    await decide(b, {co: 'tak'})
    disputed(g.game, z, 'dp_1')
    expect(seen(b).state).toBe('wstrzymany')
    expect((await look(b.live!.hash)).status).toBe(404)
    disputeClosed(g.game, z, 'dp_1', true)
    expect(seen(b).state).toBe('wisi')
    refunded(g.game, z, null)
    expect(b).toMatchObject({gone: 'zwrot', ozdoba: null})
    expect(b.live).toBeUndefined()
  })

  it('zapłacony baner nie ginie, choćby szkic przepadł, a stare szkice i pliki znikają', async () => {
    const k = player()
    const b = await draft(k)
    const gone = await draft(k, 'baner-plot')
    const file = join(FOLDER, 'banery', `${gone.next!.hash}.webp`)
    expect(existsSync(file)).toBe(true)
    b.at = gone.at = 0
    tidy(g.game)
    expect(g.world.banery.size).toBe(0)
    // Świeży plik czeka jeszcze godzinę, na wypadek gdyby wpis o nim był w drodze
    expect(existsSync(file)).toBe(true)
    utimesSync(file, 1, 1)
    writeFileSync(join(FOLDER, 'banery', 'notatka.txt'), 'nie ruszać')
    tidy(g.game)
    expect(existsSync(file)).toBe(false)
    expect(readdirSync(join(FOLDER, 'banery'))).toContain('notatka.txt')
    buy(b)
    const back = banersOf(g.game, k.p.id)[0]!
    expect(back).toMatchObject({id: b.id, state: 'pusty', picture: null})
    expect((await send(k, 'baner-ekran', picture('baner-ekran'), b.id)).status).toBe(200)
    expect(banersOf(g.game, k.p.id)[0]).toMatchObject({type: 'baner-ekran', state: 'czeka'})
  })

  it('szkice jednego gracza nie zbierają się bez końca', async () => {
    const k = player()
    for (const seed of ['1', '2', '3', '4']) await draft(k, 'baner-tablica', seed)
    expect(g.world.banery.size).toBe(2)
    const [b] = g.world.banery.values()
    expect((await fetch(`${base}/api/banery/${b!.id}`, {method: 'DELETE', headers: player().auth})).status).toBe(409)
    expect((await fetch(`${base}/api/banery/${b!.id}`, {method: 'DELETE', headers: k.auth})).status).toBe(200)
    expect(g.world.banery.size).toBe(1)
  })

  it('przeżywają zapis i nowy świat', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'rogatki-swiat-'))
    const store = new Store(join(folder, 'swiat.db'))
    g = new TestGame(store)
    const k = player()
    const b = await draft(k)
    buy(b)
    g.world.save()
    expect(new TestGame(store).world.banery.get(b.id)).toMatchObject({player: k.p.id, bought: b.bought})
    store.startOver([], 99)
    expect(new TestGame(store).world.banery.get(b.id)).toMatchObject({player: k.p.id})
    store.close()
    rmSync(folder, {recursive: true, force: true})
  })
})

describe('/admin', () => {
  const get = (path: string, headers: Record<string, string> = {}): Promise<Response> => fetch(base + path, {headers, redirect: 'manual'})

  it('bez hasła pokazuje tylko pole na hasło, a zgadywanie szybko się kończy', async () => {
    const b = await draft(player())
    buy(b)
    const page = await get('/admin')
    const text = await page.text()
    expect(text).toContain('type="password"')
    expect(text).not.toContain(b.next!.hash)
    expect(page.headers.get('content-security-policy')).toContain("default-src 'none'")
    expect(page.headers.get('x-robots-tag')).toContain('noindex')
    expect((await get(`/admin/obraz/${b.next!.hash}`)).status).toBe(303)
    expect((await get('/admin', {cookie: `rogatki_admin=${'A'.repeat(43)}`})).status).toBe(200)
    const guess = (haslo: string): Promise<Response> =>
      fetch(`${base}/admin/wejdz`, {
        method: 'POST',
        redirect: 'manual',
        headers: {'x-real-ip': '10.200.0.1'},
        body: new URLSearchParams({haslo})
      })
    const tries = await Promise.all(Array.from({length: 8}, (_, i) => guess(`zle-${i}`)))
    expect(tries.every(t => t.status === 403 && !t.headers.has('set-cookie'))).toBe(true)
    expect((await guess(PASSWORD)).status).toBe(429)
  })

  it('daje ciasteczko tylko dla panelu i nie przyjmuje formularza bez żetonu', async () => {
    const b = await draft(player())
    buy(b)
    const answer = await fetch(`${base}/admin/wejdz`, {
      method: 'POST',
      redirect: 'manual',
      headers: {'x-real-ip': '10.200.0.2', 'x-forwarded-proto': 'https'},
      body: new URLSearchParams({haslo: PASSWORD})
    })
    const cookie = answer.headers.get('set-cookie')!
    for (const part of ['HttpOnly', 'SameSite=Strict', 'Path=/admin', 'Secure']) expect(cookie).toContain(part)
    const form = new URLSearchParams({baner: String(b.id), hash: b.next!.hash, co: 'tak'})
    const headers = {cookie: cookie.split(';')[0]!}
    expect((await fetch(`${base}/admin/decyzja`, {method: 'POST', redirect: 'manual', headers, body: form})).status).toBe(403)
    expect(b.live).toBeUndefined()
    expect((await get(`/admin/obraz/${b.next!.hash}`, headers)).status).toBe(200)
  })

  it('nazwa gracza nie staje się kodem strony', async () => {
    const k = player()
    k.p.name = '<img src=x onerror=alert(1)>'
    const b = await draft(k)
    buy(b)
    const {page} = await admin()
    expect(page).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(page).not.toContain('<img src=x')
    expect(page).not.toContain('<script')
  })

  it('wyjście kończy sesję', async () => {
    const {cookie, token} = await admin()
    await fetch(`${base}/admin/wyjdz`, {method: 'POST', redirect: 'manual', headers: {cookie}, body: new URLSearchParams({zeton: token})})
    expect(await (await get('/admin', {cookie})).text()).toContain('type="password"')
  })
})
