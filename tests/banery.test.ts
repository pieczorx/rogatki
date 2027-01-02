import {createHash} from 'node:crypto'
import {existsSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest'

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
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'wykolejka-banery-'))
  process.env.DANE = path.join(folder, 'swiat.db')
  return folder
})

import {api} from '../src/server/api/index.ts'
import {tick} from '../src/server/banery-czas.ts'
import {type Baner, banersOf, blocked, diary, endOf, REPORT_LEVEL, REPORTS, tidy, unproven} from '../src/server/banery.ts'
import {dropOzdoba, giveOzdoby} from '../src/server/do/ozdoby.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {LIMITY} from '../src/server/limity-banerow.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {readWebp} from '../src/server/webp.ts'
import {addPurchase, disputeClosed, disputed, paid, refund, refunded, type Zakup} from '../src/server/zakupy.ts'
import {type BanerInfo, GRAFIKA_CZEKA_DNI, MIESIECY_MAX} from '../src/shared/banery.ts'
import {GRAFIKA_MAX, rozmiarGrafiki, TABLICE} from '../src/shared/catalog/tablice.ts'
import type {Point} from '../src/shared/geo.ts'
import {zaDni, zaMiesiecy} from '../src/shared/terminy.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {nasluchuj} from './nasluch.ts'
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
/** Ile kazano oddać przy każdym zwrocie; pusto znaczy wszystko */
let amounts: (string | null)[] = []
let sessions = 0
/** Stripe nie odpowiada */
let silent = false
/** Zwroty, o których Stripe już wie */
let done: object[] = []
let expired: string[] = []

const listen = async (run: Parameters<typeof createServer>[1]): Promise<string> => {
  const server = createServer(run!)
  servers.push(server)
  return nasluchuj(server)
}
beforeAll(async () => {
  ;(KLUCZE as {stripeApi: string}).stripeApi = await listen((req, res) => {
    let text = ''
    req.on('data', part => (text += part))
    req.on('end', () => {
      const path = req.url!
      if (silent) return void res.writeHead(503).end('{}')
      if (path.endsWith('/expire')) expired.push(path)
      if (path.endsWith('/refunds')) {
        refunds++
        amounts.push(new URLSearchParams(text).get('amount'))
      }
      const answer = path.endsWith('/expire')
        ? {status: 'expired'}
        : path.endsWith('/sessions')
          ? {id: `cs_${++sessions}`, url: 'https://checkout.stripe.com/x'}
          : path.includes('/refunds?')
            ? {data: done}
            : {id: 're_1', status: 'succeeded'}
      res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify(answer))
    })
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
  amounts = []
  silent = false
  done = []
  expired = []
})
afterEach(() => void vi.useRealTimers())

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
function buy(b: Baner, product: 'baner' | 'baner-dalej' = 'baner', from?: string): Zakup {
  const nr = `nr-${++orders}`
  const z = addPurchase(g.game, {
    nr,
    session: `cs_${nr}`,
    product,
    player: b.player,
    ref: String(b.id),
    ...(from && {from}),
    amount: 500,
    currency: 'pln',
    status: 'czeka',
    at: Date.now()
  })
  paid(g.game, z, `pi_${nr}`)
  return z
}
const seen = (b: Baner): BanerInfo => banersOf(g.game, b.player).find(i => i.id === b.id)!
const mine = async (k: Ktos): Promise<{banery: BanerInfo[]; odmowa: string | null}> =>
  (await (await fetch(`${base}/api/banery/moje`, {headers: k.auth})).json()) as {banery: BanerInfo[]; odmowa: string | null}
const order = (k: Ktos, b: Baner, product = 'baner'): Promise<Response> =>
  fetch(`${base}/api/kasa/kup`, {
    method: 'POST',
    headers: k.auth,
    body: JSON.stringify({product, currency: 'pln', lang: 'pl', agree: true, ref: String(b.id)})
  })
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
  const page = await (await fetch(`${base}/admin/banery`, {headers: {cookie}})).text()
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

  it('właściciel od razu wie o każdej zmianie, a dymek nie mówi, że widać baner, który nigdzie nie stoi', async () => {
    const k = player()
    const at = land(k.p)
    const wiesci = (): number => g.sent.filter(s => s.to === `gracz:${k.p.id}` && s.event[0] === 'banery').length
    const nowe = (run: () => unknown): number => {
      const przed = wiesci()
      run()
      return wiesci() - przed
    }
    vi.spyOn(g.game, 'isOnline').mockReturnValue(true)
    const dymek = (): unknown => g.events('dymek').at(-1)![1].text
    const b = await draft(k)
    expect(nowe(() => buy(b))).toBeGreaterThan(0)
    const przed = wiesci()
    await decide(b, {co: 'tak'})
    expect(wiesci()).toBeGreaterThan(przed)
    expect(dymek()).toBe('Baner zatwierdzony. Zostało go postawić na swojej działce.')
    let id = 0
    expect(
      nowe(() => (id = g.do(k.p, {t: 'postaw', type: b.type, x: at.x + 1.5, y: at.y + 1.5, turn: 0, baner: b.id}).id!))
    ).toBeGreaterThan(0)
    await send(k, b.type, picture(b.type, 'b'), b.id)
    await decide(b, {co: 'tak'})
    expect(dymek()).toBe('Baner zatwierdzony. Widzą go już wszyscy.')
    // Zdjęty bez udziału właściciela, na przykład przez budowę, też nie ginie po cichu
    expect(nowe(() => dropOzdoba(g.game, g.world.ozdoby.get(id)!))).toBeGreaterThan(0)
    expect(seen(b)).toMatchObject({state: 'wisi', ozdoba: null})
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

  it('po dwóch odrzuconych banerach kasa jest zamknięta, dopóki ktoś nie otworzy jej w panelu', async () => {
    const k = player()
    const bad = async (seed: string): Promise<void> => {
      const b = await draft(k, 'baner-tablica', seed)
      buy(b)
      await decide(b, {co: 'nie', powod: 'inne'})
    }
    for (let i = 0; i < LIMITY.odrzuconych; i++) {
      expect(blocked(g.game)).toEqual([])
      await bad(String(i))
    }
    expect(blocked(g.game)).toEqual([k.p.id])
    expect((await mine(k)).odmowa).toContain('nie przeszły')
    expect((await send(k, 'baner-tablica', picture('baner-tablica'))).status).toBe(409)
    // Blokada nie mija sama, gdy po kwartale znikną wpisy o odrzuconych
    for (const b of g.world.banery.values()) b.at = 0
    tidy(g.game)
    expect(g.world.banery.size).toBe(0)
    expect((await mine(k)).odmowa).toContain('nie przeszły')

    const {cookie, token, page} = await admin()
    expect(page).toContain('Nie kupią banera')
    const unlock = (zeton: string): Promise<Response> =>
      fetch(`${base}/admin/odblokuj`, {
        method: 'POST',
        redirect: 'manual',
        headers: {cookie},
        body: new URLSearchParams({zeton, gracz: String(k.p.id)})
      })
    expect((await unlock('zly')).status).toBe(403)
    expect((await unlock(token)).status).toBe(303)
    expect(blocked(g.game)).toEqual([])
    expect(diary(1)[0]).toMatchObject({what: 'odblokowanie', player: k.p.id})
    await draft(k)
  })

  it('pierwszy baner musi przejść, zanim ktoś kupi następny, i wiadomo o tym przed wgraniem', async () => {
    const k = player()
    const b = await draft(k)
    const spare = await draft(k, 'baner-plot')
    expect((await mine(k)).odmowa).toBeNull()
    buy(b)
    expect((await mine(k)).odmowa).toContain('czeka jeszcze na akceptację')
    expect((await send(k, 'baner-tablica', picture('baner-tablica', 'c'))).status).toBe(409)
    expect((await send(k, 'baner-plot', picture('baner-plot', 'c'), spare.id)).status).toBe(409)
    expect((await order(k, spare)).status).toBe(409)
    // Grafikę na już zapłaconym zmienia się dalej
    expect((await send(k, 'baner-tablica', picture('baner-tablica', 'd'), b.id)).status).toBe(200)
    await decide(b, {co: 'tak'})
    expect((await mine(k)).odmowa).toBeNull()
    expect((await order(k, spare)).status).toBe(200)
  })

  it('z jednego miejsca czeka na raz tylko kilka nowych banerów, a otwarta kasa też zajmuje miejsce', async () => {
    const neighbours = Array.from({length: LIMITY.zMiejsca + 2}, () => player())
    for (const k of neighbours) k.auth['x-real-ip'] = '10.77.0.1'
    const drafts: Baner[] = []
    for (const k of neighbours) drafts.push(await draft(k))
    // Wszyscy naraz: Stripe odpowiada każdemu, ale ostatnie miejsce dostaje tylko jeden
    const answers = await Promise.all(neighbours.map((k, i) => order(k, drafts[i]!)))
    expect(answers.map(a => a.status).sort()).toEqual([...Array(LIMITY.zMiejsca).fill(200), 409, 409])
    const left = neighbours[answers.findIndex(a => a.status === 409)]!
    expect((await mine(left)).odmowa).toContain('Z twojej okolicy')
    expect((await mine(player())).odmowa).toBeNull()

    vi.useFakeTimers({toFake: ['Date']})
    const [z] = g.world.zakupy.values()
    expect(z!.from).toMatch(/^[0-9a-f]{16}$/)
    paid(g.game, z!, 'pi_1')
    const b = g.world.banery.get(Number(z!.ref))!
    expect([b.from, z!.from]).toEqual([expect.any(String), undefined])
    await decide(b, {co: 'nie', powod: 'inne'})
    // Odrzucenie niczego nie zwalnia przez dobę, bo opłata już przepadła
    expect((await mine(left)).odmowa).toContain('Z twojej okolicy')
    vi.setSystemTime(Date.now() + 25 * 3_600_000)
    expect((await mine(left)).odmowa).toBeNull()
    tidy(g.game)
    expect(b.from).toBeUndefined()
  })

  it('cały serwer przyjmuje na dobę tyle nowych banerów, ile może kosztować ich odrzucenie', async () => {
    const all: Baner[] = []
    for (let i = 0; i < LIMITY.naSerwerze; i++) {
      const b = await draft(player())
      buy(b)
      all.push(b)
    }
    const k = player()
    expect((await mine(k)).odmowa).toContain('pełna')
    expect(unproven(g.game)).toHaveLength(LIMITY.naSerwerze)
    await decide(all[0]!, {co: 'nie', powod: 'inne'})
    expect((await mine(k)).odmowa).toContain('pełna')
    await decide(all[1]!, {co: 'tak'})
    expect((await mine(k)).odmowa).toBeNull()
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
    const folder = mkdtempSync(join(tmpdir(), 'wykolejka-swiat-'))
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

describe('miesiąc banera', () => {
  const DAY = 24 * 60 * 60_000
  const at = (iso: string): void => void vi.useFakeTimers({toFake: ['Date'], now: new Date(iso)})
  /** Zatwierdzony baner, który stoi na własnej działce */
  async function hung(): Promise<{
    k: Ktos
    b: Baner
    z: Zakup
    put: {t: 'postaw'; type: string; x: number; y: number; turn: number; baner: number}
  }> {
    const k = player()
    const spot = land(k.p)
    const b = await draft(k)
    const z = buy(b)
    const put = {t: 'postaw', type: b.type, x: spot.x + 1.5, y: spot.y + 1.5, turn: 2, baner: b.id} as const
    g.do(k.p, put)
    await decide(b, {co: 'tak'})
    return {k, b, z, put}
  }
  const undo = (k: Ktos, b: Baner): Promise<Response> => fetch(`${base}/api/banery/${b.id}/odstap`, {method: 'POST', headers: k.auth})

  it('rusza dopiero wtedy, gdy baner jest i zatwierdzony, i postawiony, a potem już się nie zatrzymuje', async () => {
    at('2027-01-10T12:00:00Z')
    const k = player()
    const spot = land(k.p)
    const b = await draft(k)
    buy(b)
    const put = {t: 'postaw', type: b.type, x: spot.x + 1.5, y: spot.y + 1.5, turn: 0, baner: b.id} as const
    const {id} = g.do(k.p, put)
    vi.setSystemTime(Date.now() + 5 * DAY)
    tick(g.game)
    expect(seen(b)).toMatchObject({state: 'czeka', until: null, months: 1})
    g.do(k.p, {t: 'zabierz-ozdobe', id: id!})
    await decide(b, {co: 'tak'})
    expect(seen(b)).toMatchObject({state: 'wisi', until: null})
    vi.setSystemTime(new Date('2027-01-31T09:00:00Z'))
    const again = g.do(k.p, put).id!
    const until = seen(b).until!
    expect(new Date(until).toISOString()).toBe('2027-02-28T22:59:59.999Z')
    g.do(k.p, {t: 'zabierz-ozdobe', id: again})
    await send(k, b.type, picture(b.type, 'n'), b.id)
    expect(seen(b).until).toBe(until)
  })

  it('po końcu znika u wszystkich razem z nośnikiem, także po restarcie i bez właściciela', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'wykolejka-koniec-'))
    const store = new Store(join(folder, 'swiat.db'))
    g = new TestGame(store)
    at('2027-03-05T12:00:00Z')
    const {k, b} = await hung()
    const {hash} = b.live!
    const ozdoba = b.ozdoba!
    vi.setSystemTime(endOf(b)! - 1000)
    tick(g.game)
    expect(b.ended).toBeUndefined()
    g.world.save()
    vi.setSystemTime(Date.now() + 1000)
    g = new TestGame(store)
    expect(g.game.isOnline(k.p.id)).toBe(false)
    tick(g.game)
    const after = g.world.banery.get(b.id)!
    expect(g.world.ozdoby.has(ozdoba)).toBe(false)
    expect((await look(hash)).status).toBe(404)
    expect(infoState(after)).toMatchObject({state: 'minal', ozdoba: null, stop: null, picture: hash})
    store.close()
    rmSync(folder, {recursive: true, force: true})
  })
  const infoState = (b: Baner): BanerInfo => banersOf(g.game, b.player).find(i => i.id === b.id)!

  it('przedłużenie dolicza miesiąc do obecnego końca, najdalej na rok, i nie pyta drugi raz o grafikę', async () => {
    at('2027-01-31T12:00:00Z')
    const {k, b} = await hung()
    const start = Date.now()
    vi.setSystemTime(Date.now() + 10 * DAY)
    expect((await order(player(), b, 'baner-dalej')).status).toBe(409)
    expect((await order(k, b, 'baner-dalej')).status).toBe(200)
    const z = [...g.world.zakupy.values()].find(one => one.product === 'baner-dalej')!
    paid(g.game, z, 'pi_dalej')
    // Stripe przysyła to samo jeszcze raz
    paid(g.game, z, 'pi_dalej')
    expect(seen(b)).toMatchObject({state: 'wisi', months: 2, until: zaMiesiecy(start, 2)})
    expect(new Date(seen(b).until!).toISOString()).toBe('2027-03-31T21:59:59.999Z')
    while (b.paid.length < MIESIECY_MAX - 1) buy(b, 'baner-dalej')
    expect(seen(b).stop).toBeNull()
    buy(b, 'baner-dalej')
    expect(seen(b).stop).toContain('na rok')
    expect((await order(k, b, 'baner-dalej')).status).toBe(409)
  })

  it('przedłużony po końcu wraca na swoje miejsce, a z zajętego idzie do magazynu', async () => {
    at('2027-03-05T12:00:00Z')
    const {k, b, put} = await hung()
    vi.setSystemTime(Date.now() + 50 * DAY)
    tick(g.game)
    expect(g.refusal(k.p, put)).toContain('minął')
    expect((await send(k, b.type, picture(b.type, 'q'), b.id)).status).toBe(409)
    // Właściciel jest daleko, a i tak wraca tam, gdzie stał
    g.put(k.p, put.x + 60, put.y)
    buy(b, 'baner-dalej')
    const o = g.world.ozdoby.get(b.ozdoba!)!
    expect(o).toMatchObject({x: put.x, y: put.y, turn: put.turn, owner: k.p.id, image: `${b.live!.hash}.webp`})
    expect(seen(b)).toMatchObject({state: 'wisi', months: 1, until: zaMiesiecy(Date.now(), 1)})

    vi.setSystemTime(Date.now() + 40 * DAY)
    tick(g.game)
    g.put(k.p, put.x, put.y)
    g.do(k.p, {t: 'postaw', type: 'latarnia', x: put.x, y: put.y, turn: 0})
    buy(b, 'baner-dalej')
    expect(seen(b)).toMatchObject({state: 'wisi', ozdoba: null, until: null, months: 1})
    g.do(k.p, {...put, x: put.x + 1.5})
    expect(seen(b).until).toBe(zaMiesiecy(Date.now(), 1))
  })

  it('grafika czeka dwa miesiące, a potem nie ma już czego przedłużać', async () => {
    at('2027-03-05T12:00:00Z')
    const {k, b} = await hung()
    vi.setSystemTime(endOf(b)! + 1)
    tick(g.game)
    vi.setSystemTime(zaDni(b.ended!, GRAFIKA_CZEKA_DNI))
    tick(g.game)
    expect(seen(b)).toMatchObject({state: 'minal', stop: null})
    // Ktoś właśnie płaci, więc grafika poczeka
    expect((await order(k, b, 'baner-dalej')).status).toBe(200)
    vi.setSystemTime(Date.now() + 1)
    tick(g.game)
    expect(seen(b).state).toBe('minal')
    const [late] = [...g.world.zakupy.values()].filter(z => z.product === 'baner-dalej')
    g.world.zakupy.delete(late!.id)
    tick(g.game)
    expect(seen(b)).toMatchObject({state: 'koniec', picture: null, stop: expect.any(String)})
    // Wpłata, która przyszła po wszystkim, wraca
    const z = buy(b, 'baner-dalej')
    await vi.waitFor(() => expect(z.status).toBe('zwrot'))
    expect(amounts).toEqual([null])
  })

  it('zablokowany, zgłoszony i zdjęty w panelu nie da się przedłużyć, i wychodzi to przed zapłatą', async () => {
    const {k, b} = await hung()
    expect(seen(b).stop).toBeNull()
    b.hidden = true
    expect((await order(k, b, 'baner-dalej')).status).toBe(409)
    delete b.hidden
    g.world.note('banery-blokady', [k.p.id])
    expect((await order(k, b, 'baner-dalej')).status).toBe(409)
    g.world.note('banery-blokady', [])
    const next = buy(b, 'baner-dalej')
    await decide(b, {co: 'nie', powod: 'prawo'})
    expect((await order(k, b, 'baner-dalej')).status).toBe(409)
    // Wracają oba miesiące: ten, który trwa, i ten, który nie zdążył
    await vi.waitFor(() => expect(next.status).toBe('zwrot'))
    await vi.waitFor(() => expect(refunds).toBe(2))
    const waiting = await draft(player())
    buy(waiting)
    expect(seen(waiting).stop).toContain('gdy ktoś go zatwierdzi')
  })

  it('zwrot przedłużenia zabiera dokładnie ten miesiąc, a zwrot pierwszej wpłaty cały baner', async () => {
    at('2027-01-15T12:00:00Z')
    const {b, z} = await hung()
    const until = endOf(b)
    const second = buy(b, 'baner-dalej')
    const third = buy(b, 'baner-dalej')
    refunded(g.game, second, null)
    refunded(g.game, second, null)
    expect(b.paid).toEqual([z.nr, third.nr])
    disputed(g.game, third, 'dp_9')
    expect(endOf(b)).toBe(until)
    disputeClosed(g.game, third, 'dp_9', true)
    disputeClosed(g.game, third, 'dp_9', true)
    expect(b.paid).toEqual([z.nr, third.nr])
    vi.setSystemTime(Date.now() + 5 * DAY)
    refunded(g.game, z, null)
    expect(seen(b)).toMatchObject({state: 'odrzucony', ozdoba: null})
    // Miesiąc, który się nie zaczął, wraca razem z nim
    await vi.waitFor(() => expect(third.status).toBe('zwrot'))
  })

  it('zwrot miesiąca, który już trwa, kończy baner od razu', async () => {
    at('2027-01-15T12:00:00Z')
    const {b} = await hung()
    const second = buy(b, 'baner-dalej')
    vi.setSystemTime(endOf(b)! - 3 * DAY)
    refunded(g.game, second, null)
    expect(seen(b)).toMatchObject({state: 'minal', ozdoba: null})
  })

  it('w 14 dni można odstąpić, a za wykorzystane dni płaci się po równo', async () => {
    at('2027-04-01T00:00:00+02:00')
    const {k, b, z} = await hung()
    const second = buy(b, 'baner-dalej')
    vi.setSystemTime(new Date('2027-04-11T00:00:00+02:00'))
    expect((await undo(player(), b)).status).toBe(409)
    expect(seen(b).undo).toMatchObject({back: 500, currency: 'pln'})
    expect((await undo(k, b)).status).toBe(200)
    await vi.waitFor(() => expect(second.status).toBe('zwrot'))
    expect(seen(b)).toMatchObject({state: 'wisi', months: 1})
    // 10 z 31 dni: od początku 1 kwietnia do końca 1 maja
    expect(seen(b).undo).toMatchObject({back: 339})
    expect((await undo(k, b)).status).toBe(200)
    await vi.waitFor(() => expect(z.status).toBe('zwrot'))
    expect(amounts).toEqual([null, '339'])
    expect(seen(b)).toMatchObject({state: 'odrzucony', ozdoba: null})
    // Kasa nie jest karuzelą
    expect((await mine(k)).odmowa).toContain('zmieniasz zdanie')
  })

  const erase = async (k: Ktos): Promise<void> => {
    const answer = await fetch(`${base}/api/konto/usun`, {method: 'POST', headers: k.auth, body: '{"tak":true}'})
    expect(answer.status).toBe(200)
  }
  /** Nowa postać z tego samego miejsca */
  const again = (k: Ktos): Ktos => {
    const next = player()
    next.auth['x-real-ip'] = k.auth['x-real-ip']!
    return next
  }

  it('usunięcie konta oddaje za niewykorzystane dni, także po 14 dniach, a za czekający baner wszystko', async () => {
    at('2027-04-01T00:00:00+02:00')
    const {k, b, z} = await hung()
    const second = buy(b, 'baner-dalej')
    const fresh = await draft(k, 'baner-plot', 'c')
    const waiting = buy(fresh, 'baner', 'dom')
    const spare = await draft(k, 'baner-plot', 'd')
    vi.setSystemTime(new Date('2027-04-21T00:00:00+02:00'))
    expect(seen(b).undo).toBeUndefined()
    const {ozdoba} = b
    await erase(k)
    expect(g.world.ozdoby.has(ozdoba!)).toBe(false)
    await vi.waitFor(() => expect([z, second, waiting].map(one => one.status)).toEqual(['zwrot', 'zwrot', 'zwrot']))
    // 20 z 31 dni za tym banerem, a następny miesiąc i niezatwierdzony baner wracają w całości
    expect([z.back, second.back, waiting.back]).toEqual([178, undefined, undefined])
    expect(amounts.toSorted()).toEqual(['178', null, null])
    expect([b, spare].map(one => g.world.banery.has(one.id))).toEqual([false, false])
    // Bezimienny ślad trzyma miejsce w dziennym limicie jeszcze przez dobę
    expect(g.world.banery.get(fresh.id)).toEqual({
      id: fresh.id,
      player: 0,
      type: 'baner-plot',
      bought: waiting.nr,
      paid: [waiting.nr],
      from: 'dom',
      ozdoba: null,
      gone: 'zwrot',
      reports: [],
      at: expect.any(Number)
    })
    expect(unproven(g.game)).toHaveLength(1)
    vi.setSystemTime(Date.now() + DAY + 1)
    tidy(g.game)
    expect(g.world.banery.size).toBe(0)
  })

  it('usunięcie konta nie czeka na Stripe, a zwrot nie ginie nawet po restarcie', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const folder = mkdtempSync(join(tmpdir(), 'wykolejka-zwrot-'))
    const store = new Store(join(folder, 'swiat.db'))
    g = new TestGame(store)
    at('2027-04-01T00:00:00+02:00')
    const {k, z} = await hung()
    vi.setSystemTime(new Date('2027-04-11T00:00:00+02:00'))
    silent = true
    await erase(k)
    g = new TestGame(store)
    const kept = g.world.zakupy.get(z.id)!
    expect(kept).toMatchObject({status: 'do-zwrotu', back: 339, why: 'usuniete-konto'})
    await refund(g.game, kept)
    expect(kept).toMatchObject({status: 'do-zwrotu', trouble: expect.any(String)})
    silent = false
    await refund(g.game, kept)
    expect(kept.status).toBe('zwrot')
    expect(amounts).toEqual(['339'])
    store.close()
    rmSync(folder, {recursive: true, force: true})
  })

  it('zwrot części kwoty, który doszedł mimo zerwanego połączenia, nie idzie drugi raz', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    at('2027-04-01T00:00:00+02:00')
    const {k, b, z} = await hung()
    vi.setSystemTime(new Date('2027-04-11T00:00:00+02:00'))
    silent = true
    await undo(k, b)
    await vi.waitFor(() => expect(z.trouble).toBeDefined())
    silent = false
    done = [
      {status: 'failed', metadata: {nr: z.nr}},
      {status: 'succeeded', metadata: {nr: 'inny'}}
    ]
    done.push({status: 'pending', metadata: {nr: z.nr}})
    await refund(g.game, z)
    expect([z.status, refunds]).toEqual(['zwrot', 0])
  })

  it('usunięcie konta nie zeruje odstąpień ani blokady', async () => {
    at('2027-04-01T12:00:00Z')
    // Jedno odstąpienie i jedno usunięcie konta to razem dwa
    const {k, b} = await hung()
    await undo(k, b)
    const next = await draft(k, 'baner-plot', 'c')
    buy(next)
    await decide(next, {co: 'tak'})
    await erase(k)
    expect((await mine(again(k))).odmowa).toContain('przerwę')
    expect((await mine(player())).odmowa).toBeNull()

    // Bez zakupów usunięcie konta niczego nie psuje następnej osobie z tego domu
    const quiet = player()
    await erase(quiet)
    expect((await mine(again(quiet))).odmowa).toBeNull()

    const nasty = player()
    const bad = await draft(nasty, 'baner-plot', 'e')
    buy(bad)
    await decide(bad, {co: 'nie', powod: 'inne', blokada: '1'})
    await erase(nasty)
    expect(blocked(g.game)).toEqual([])
    expect((await mine(again(nasty))).odmowa).toContain('przerwę')
    vi.setSystemTime(Date.now() + 31 * DAY)
    expect((await mine(again(nasty))).odmowa).toBeNull()
    tidy(g.game)
    expect(g.world.noted('banery-po-kontach', null)).toEqual([])
  })

  it('kto usunął konto przy otwartej kasie, już nie zapłaci, a zapłacone i tak wraca', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const [k, late] = [player(), player()]
    expect((await order(k, await draft(k))).status).toBe(200)
    await erase(k)
    await vi.waitFor(() => expect(g.world.zakupy.size).toBe(0))
    expect(expired).toHaveLength(1)

    expect((await order(late, await draft(late))).status).toBe(200)
    silent = true
    await erase(late)
    silent = false
    const [z] = g.world.zakupy.values()
    paid(g.game, z!, 'pi_9')
    await vi.waitFor(() => expect(z!.status).toBe('zwrot'))
    expect(g.world.banery.size).toBe(0)
    // Ten zwrot też kosztował, więc zajmuje miejsce do jutra
    expect(unproven(g.game)).toHaveLength(1)
  })

  it('po sporze wygranym już bez gracza wraca tyle, ile wróciłoby bez sporu', async () => {
    at('2027-04-01T00:00:00+02:00')
    const {k, z} = await hung()
    disputed(g.game, z, 'dp_1')
    vi.setSystemTime(new Date('2027-04-11T00:00:00+02:00'))
    await erase(k)
    expect([z.status, refunds]).toEqual(['spor', 0])
    disputeClosed(g.game, z, 'dp_1', true)
    await vi.waitFor(() => expect(z.status).toBe('zwrot'))
    expect(amounts).toEqual(['339'])
    expect(g.world.banery.size).toBe(0)
  })

  it('po 14 dniach nie ma już od czego odstąpić', async () => {
    at('2027-04-01T10:00:00Z')
    const {k, b} = await hung()
    vi.setSystemTime(new Date('2027-04-15T21:59:00Z'))
    expect(seen(b).undo).toBeDefined()
    vi.setSystemTime(new Date('2027-04-15T22:00:00Z'))
    expect(seen(b).undo).toBeUndefined()
    expect((await undo(k, b)).status).toBe(409)
  })

  it('uprzedza raz, trzy dni przed końcem, i raz mówi o końcu temu, kto wrócił', async () => {
    at('2027-03-05T12:00:00Z')
    const {k, b} = await hung()
    const said = (): unknown[] => g.events('dymek').filter(e => (e[1] as {baner?: number}).baner !== undefined)
    vi.setSystemTime(endOf(b)! - 3 * DAY - 1000)
    tick(g.game)
    expect(said()).toHaveLength(0)
    vi.setSystemTime(endOf(b)! - 2.5 * DAY)
    for (let i = 0; i < 3; i++) tick(g.game)
    expect(said()).toHaveLength(1)
    expect(said()[0]).toMatchObject([expect.anything(), {baner: b.id, text: {p: {dni: 3, n: 1}}}])
    g.game.leave(k.p.id)
    vi.setSystemTime(endOf(b)! + DAY)
    tick(g.game)
    expect(said()).toHaveLength(1)
    expect(b.ended).toBeDefined()
    g.join(k.p.key)
    for (let i = 0; i < 3; i++) tick(g.game)
    expect(said()).toHaveLength(2)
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
    expect((await get('/admin', {cookie: `wykolejka_admin=${'A'.repeat(43)}`})).status).toBe(200)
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
