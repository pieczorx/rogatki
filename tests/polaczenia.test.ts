import {once} from 'node:events'
import {createServer, type IncomingMessage, type Server} from 'node:http'
import type {AddressInfo} from 'node:net'
import {io, type Socket} from 'socket.io-client'
import * as parser from 'socket.io-msgpack-parser'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {api} from '../src/server/api/index.ts'
import {oczysc} from '../src/server/fotki.ts'
import {Hub} from '../src/server/hub.ts'
import {Pakowanie, Rozpakowanie} from '../src/server/paczka.ts'
import {Store} from '../src/server/store.ts'
import {World} from '../src/server/world.ts'
import type {Player} from '../src/server/types.ts'
import type {ActionResult, PackedChunk, Sms, Welcome} from '../src/shared/protocol.ts'
import {openChunk, readWire} from '../src/shared/wire.ts'
import {jpeg} from './pomoc.ts'

const sprzatanie: (() => unknown)[] = []
afterEach(async () => {
  for (const f of sprzatanie.splice(0).reverse()) await f()
})

interface Serwer {
  hub: Hub
  adres: string
}

/** Prawdziwy serwer z wątkiem sieci; `strona` odpowiada na zwykłe pytania HTTP */
async function serwer(strona: (req: IncomingMessage) => string = () => '', wersja = ''): Promise<Serwer> {
  const http: Server = createServer((req, res) => {
    if (api(req, res, () => hub.game)) return
    const cialo: Buffer[] = []
    req.on('data', d => cialo.push(d as Buffer))
    req.on('end', () => res.writeHead(200, {'x-cialo': Buffer.concat(cialo).length}).end(strona(req)))
  })
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const hub = new Hub(new World(new Store(':memory:'), 7), wersja)
  hub.start()
  const {port} = await hub.open({port: 0, host: '127.0.0.1', strona: (http.address() as AddressInfo).port})
  sprzatanie.push(
    () => http.close(),
    () => hub.close()
  )
  return {hub, adres: `http://127.0.0.1:${port}`}
}

type Zdarzenie = [name: string, ...args: unknown[]]

class Gracz {
  readonly s: Socket
  ja!: Welcome['me']
  readonly zdarzenia: Zdarzenie[] = []
  readonly kawalki: ReturnType<typeof openChunk>[] = []
  readonly kroki = new Map<number, {x: number; y: number}>()

  constructor(adres: string) {
    this.s = io(adres, {transports: ['websocket'], parser, reconnection: false, forceNew: true})
    this.s.on('kawalki', (chunks: PackedChunk[]) => this.kawalki.push(...chunks.map(openChunk)))
    this.s.on('takt', (ruch: Uint8Array | null, paczki: Uint8Array[]) => {
      for (const p of paczki) this.zdarzenia.push(...(JSON.parse(Buffer.from(p).toString()) as Zdarzenie[]))
      if (ruch) for (const p of readWire(ruch).players) this.kroki.set(p.id, p)
    })
    sprzatanie.push(() => this.s.disconnect())
  }

  async wejdz(klucz: string): Promise<this> {
    if (!this.s.connected) await new Promise(done => this.s.once('connect', () => done(null)))
    const witaj = new Promise<Welcome>(done => this.s.once('witaj', done))
    this.s.emit('wejdz', `klucz-do-testu-sieci-${klucz}`, {name: klucz, look: {}, country: 'pl'})
    this.ja = (await witaj).me
    return this
  }

  zrob(action: unknown): Promise<ActionResult> {
    return new Promise(done => this.s.emit('zrob', action, done))
  }

  async doczekaj(name: string): Promise<Zdarzenie> {
    await expect.poll(() => this.zdarzenia.some(z => z[0] === name), {timeout: 5000}).toBe(true)
    return this.zdarzenia.find(z => z[0] === name)!
  }
}

describe('paczka między wątkami', () => {
  it('oddaje to, co do niej włożono, choćby musiała po drodze urosnąć', () => {
    const p = new Pakowanie(8)
    p.czas(1_800_000_000_123.5)
    p.bajty(null)
    p.bajty(new Uint8Array())
    p.json({text: 'Zażółć gęślą jaźń 🚂', list: [1, null, true]})
    p.spis([3, 4, 5], n => p.liczba(n))
    p.spis([], () => {})
    p.bajty(new Uint8Array(5000).fill(7))
    const r = new Rozpakowanie(structuredClone(p.gotowa()))
    expect(r.czas()).toBe(1_800_000_000_123.5)
    expect(r.bajty()).toBeNull()
    expect(r.bajty()).toHaveLength(0)
    expect(JSON.parse(r.bajty()!.toString())).toEqual({text: 'Zażółć gęślą jaźń 🚂', list: [1, null, true]})
    expect(r.spis(() => r.liczba())).toEqual([3, 4, 5])
    expect(r.spis(() => r.liczba())).toEqual([])
    expect(r.bajty()!.every(b => b === 7)).toBe(true)
  })
})

describe('wątek sieci', () => {
  it('zdjęcie z rozmowy dochodzi w całości i nie zrywa połączenia', async () => {
    const {hub, adres} = await serwer()
    const ala = await new Gracz(adres).wejdz('ala')
    const ola = await new Gracz(adres).wejdz('ola')
    const [a, b] = [ala, ola].map(kto => hub.game.world.players.get(kto.ja.id)!) as [Player, Player]
    for (const [p, q] of [
      [a, b],
      [b, a]
    ] as const)
      Object.assign(p, {items: {telefon: 1}, friends: [q.id]})
    const obraz = oczysc(jpeg({dlugi: 20_000}))!
    // Dokładnie to wysyła przeglądarka, bo jej koder nie zna Uint8Array
    expect(await ala.zrob({t: 'podaruj', to: b.id, dar: {photo: obraz.slice().buffer}})).toMatchObject({ok: true})
    const [, sms] = (await ola.doczekaj('sms')) as [string, Sms]
    const id = sms.dar?.t === 'zdjecie' ? sms.dar.id : 0
    const wynik = (await ola.zrob({t: 'fotka', id})) as {fotka: Uint8Array}
    expect(Buffer.from(wynik.fotka).equals(Buffer.from(obraz))).toBe(true)
    expect(ala.s.connected).toBe(true)
  })

  it('gracz dostaje okolicę, odpowiedzi, mapę i rozmowę, a jego kroki widzą inni', async () => {
    const {hub, adres} = await serwer()
    const ala = await new Gracz(adres).wejdz('ala')
    const ola = await new Gracz(adres).wejdz('ola')
    await expect.poll(() => ala.kawalki.length).toBe(25)
    const srodek = ala.kawalki.find(c => c.cx === Math.floor(ala.ja.x / 32) && c.cy === Math.floor(ala.ja.y / 32))!
    expect(srodek.road).toHaveLength(1024)
    expect(srodek.buildings.length).toBeGreaterThan(0)

    // Odmowa i zgoda wracają do tego, kto pytał
    expect(await ala.zrob({t: 'nie-ma-takiej'})).toMatchObject({ok: false})
    const {id} = hub.game.world.towns.get(hub.game.world.spawnTown!)!
    expect(await ola.zrob({t: 'miasto', town: id})).toMatchObject({ok: true})
    const mapa = await new Promise<[number, Uint8Array][]>(done =>
      ala.s.emit('mapa', hub.game.world.players.get(ala.ja.id)!.explored, done)
    )
    expect(mapa.length).toBeGreaterThan(0)
    expect(Buffer.from(mapa[0]![1])).toHaveLength(1024)

    ola.s.emit('napisz', 'Dzień dobry')
    expect((await ala.doczekaj('czat')).slice(1, 4)).toEqual([ola.ja.id, 'ola', 'Dzień dobry'])
    // Pojedynczy krok może przepaść, gdy ktoś nie nadąża z odbiorem, więc ola chodzi, dopóki ala jej nie zobaczy
    let dx = 0.2
    const chodzi = (): void => void ola.s.emit('idz', ola.ja.x + (dx = -dx), ola.ja.y, false)
    await expect.poll(() => (chodzi(), ala.kroki.has(ola.ja.id)), {timeout: 5000}).toBe(true)

    ola.s.disconnect()
    expect((await ala.doczekaj('bez-gracza'))[1]).toBe(ola.ja.id)
    expect(hub.game.isOnline(ola.ja.id)).toBe(false)
    expect(hub.load.online).toBe(1)
  })

  it('gdy wszyscy wracają naraz, każdy doczeka się wejścia, a kto się rozmyślił, ten nie straszy w grze', async () => {
    const {hub, adres} = await serwer()
    const wejdz = hub.game.join.bind(hub.game)
    let bledy = 0
    // Każde wejście trwa dłużej, niż takt może im poświęcić, a jedno się nie udaje
    hub.game.join = (...args) => {
      const until = performance.now() + 30
      while (performance.now() < until);
      if (args[1].name === 'pechowiec' && !bledy++) throw new Error('test')
      return wejdz(...args)
    }
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const tlum = Array.from({length: 12}, () => new Gracz(adres))
    const duch = new Gracz(adres)
    await expect.poll(() => [...tlum, duch].every(g => g.s.connected)).toBe(true)
    duch.s.emit('wejdz', 'klucz-do-testu-sieci-pechowiec', {name: 'pechowiec', look: {}, country: 'pl'})
    const wszyscy = Promise.all(tlum.map((g, i) => g.wejdz(`tlum-${i}`)))
    const spozniony = new Gracz(adres)
    await expect.poll(() => spozniony.s.connected).toBe(true)
    spozniony.s.emit('wejdz', 'klucz-do-testu-sieci-spozniony', {name: 'spozniony', look: {}, country: 'pl'})
    spozniony.s.disconnect()
    expect(new Set((await wszyscy).map(g => g.ja.id)).size).toBe(12)
    await expect.poll(() => hub.load.online).toBe(12)
    expect(hub.game.sessions.size).toBe(12)
    expect(log).toHaveBeenCalledWith('[wejście]', expect.any(Error))
    log.mockRestore()
  })

  it('druga karta przejmuje grę, a pierwsza słyszy dlaczego i jest rozłączana', async () => {
    const {hub, adres} = await serwer()
    const stara = await new Gracz(adres).wejdz('ala')
    const koniec = new Promise(done => stara.s.once('disconnect', done))
    const nowa = await new Gracz(adres).wejdz('ala')
    expect(nowa.ja.id).toBe(stara.ja.id)
    expect((await stara.doczekaj('dymek'))[1]).toMatchObject({text: 'Gra otwarta w innym oknie'})
    expect(await koniec).toBe('io server disconnect')
    // Odejście starej karty nie wyprowadza z gry nowej
    expect(await nowa.zrob({t: 'nie-ma-takiej'})).toMatchObject({ok: false})
    expect(hub.game.isOnline(nowa.ja.id)).toBe(true)
    // Wylogowane urządzenie też słyszy, co się stało
    hub.game.out.kick!(nowa.ja.id)
    await expect.poll(() => nowa.s.connected).toBe(false)
    expect(hub.game.isOnline(nowa.ja.id)).toBe(false)
  })

  it('popsute i zmyślone wiadomości nie szkodzą nikomu, a nadmiar przepada', async () => {
    const {hub, adres} = await serwer()
    const ala = await new Gracz(adres).wejdz('ala')
    ala.s.emit('koniec')
    ala.s.emit('idz', () => {})
    ala.s.emit('idz', {x: 1}, null, 'tak')
    ala.s.emit('wejdz', 5)
    ala.s.emit('mapa', 'wszystko', () => {})
    ala.s.emit('kto', 1, 2, 3, 4, 5, 6, 7)
    expect(await ala.zrob({t: 'nie-ma-takiej'})).toMatchObject({ok: false})
    let odpowiedzi = 0
    for (let i = 0; i < 400; i++) ala.s.emit('zrob', {t: 'nie-ma-takiej'}, () => odpowiedzi++)
    await expect.poll(() => odpowiedzi).toBeGreaterThan(100)
    await new Promise(done => setTimeout(done, 300))
    expect(odpowiedzi).toBeLessThan(300)
    expect(hub.game.isOnline(ala.ja.id)).toBe(true)
  })

  it('zwykłe pytania HTTP przechodzą do strony razem z adresem gościa i treścią', async () => {
    const {adres} = await serwer(req => `${req.method} ${req.url} ${String(req.headers['x-real-ip'])}`)
    const a = await fetch(`${adres}/sklep?od=1`)
    expect(await a.text()).toBe('GET /sklep?od=1 127.0.0.1')
    const b = await fetch(`${adres}/obrazek`, {method: 'POST', headers: {'x-real-ip': '10.1.2.3'}, body: Buffer.alloc(200_000)})
    expect(b.headers.get('x-cialo')).toBe('200000')
    expect(await b.text()).toBe('POST /obrazek 10.1.2.3')
  })

  it('kod postaci działa przez wątek sieci, a zgadywanie kończy się dla jednego adresu, nie dla wszystkich', async () => {
    const {hub, adres} = await serwer()
    const ala = await new Gracz(adres).wejdz('ala')
    const pytaj = (kod: string, skad: string): Promise<Response> =>
      fetch(`${adres}/api/konto/postac`, {method: 'POST', headers: {authorization: `Bearer ${kod}`, 'x-real-ip': skad}})
    const dobry = await pytaj('klucz-do-testu-sieci-ala', '10.0.0.1')
    expect(dobry.status).toBe(200)
    expect(await dobry.json()).toMatchObject({name: 'ala', level: hub.game.world.players.get(ala.ja.id)!.level})
    for (let i = 0; i < 30; i++) expect((await pytaj(`zgadywany-kod-numer-${i}`, '10.0.0.2')).status).toBe(404)
    expect((await pytaj('klucz-do-testu-sieci-ala', '10.0.0.2')).status).toBe(429)
    expect((await pytaj('klucz-do-testu-sieci-ala', '10.0.0.1')).status).toBe(200)
  })
})
