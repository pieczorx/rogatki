import {createServer, request, type Server} from 'node:http'
import type {AddressInfo} from 'node:net'
import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest'
import {odbierz, oddaj, przenosiny} from '../src/server/przenosiny.ts'
import {DAWNA, ODBIOR, przemianuj, STARY_ADRES} from '../src/shared/przenosiny.ts'
import {ORIGIN} from '../src/strona/adres.ts'

/** Pamięć jednego adresu, z limitem jak w przeglądarce */
class Pamiec {
  limit = 5_000_000
  constructor(wpisy: Record<string, string> = {}) {
    for (const [name, co] of Object.entries(wpisy)) this.setItem(name, co)
  }
  getItem(name: string): string | null {
    return Object.hasOwn(this, `_${name}`) ? (this as unknown as Record<string, string>)[`_${name}`]! : null
  }
  setItem(name: string, co: string): void {
    if (co.length > this.limit) throw new Error('QuotaExceededError')
    Object.assign(this, {[`_${name}`]: co})
  }
  removeItem(name: string): void {
    delete (this as unknown as Record<string, string>)[`_${name}`]
  }
  get wpisy(): Record<string, string> {
    return Object.fromEntries(
      Object.entries(this)
        .filter(([name]) => name.startsWith('_'))
        .map(([name, co]) => [name.slice(1), co as string])
    )
  }
}
/** `Object.keys(localStorage)` widzi same nazwy wpisów */
const jakPrzegladarka = (p: Pamiec): Pamiec =>
  new Proxy(p, {
    get: (cel, name) => {
      const co = Reflect.get(cel, name, cel) as unknown
      return typeof co === 'function' ? (co.bind(cel) as unknown) : co
    },
    ownKeys: cel => Object.keys(cel.wpisy),
    getOwnPropertyDescriptor: () => ({enumerable: true, configurable: true})
  })

const KLUCZ = 'a1b2c3d4e5f6a7b8c9d0a1b2c3d4e5f6a7b8c9d0'
const INNY = 'ffffffffffffffffffffffffffffffffffffffff'
const profil = (klucz: string): string => JSON.stringify({name: 'Kanapka', czyj: klucz.slice(-8)})

interface Karta {
  pamiec: Record<string, Pamiec>
  sesja: Record<string, Pamiec>
  kroki: string[]
}
const karta = (stare: Record<string, string>, nowe: Record<string, string> = {}): Karta => ({
  pamiec: {[STARY_ADRES]: new Pamiec(stare), [ORIGIN]: new Pamiec(nowe)},
  sesja: {[STARY_ADRES]: new Pamiec(), [ORIGIN]: new Pamiec()},
  kroki: []
})

/** Otwiera adres i idzie za przekierowaniami tak jak przeglądarka. Zwraca, gdzie się skończyło. */
function otworz(k: Karta, adres: string, skad = ''): string {
  let url = new URL(adres)
  let referrer = skad
  for (let i = 0; i < 20; i++) {
    const tu = url
    k.kroki.push(tu.origin + tu.pathname)
    if (tu.origin === ORIGIN && tu.pathname !== ODBIOR) return tu.href
    let dalej: string | null = null
    vi.stubGlobal('location', {
      origin: tu.origin,
      pathname: tu.pathname,
      search: tu.search,
      hash: tu.hash,
      replace: (gdzie: string) => void (dalej = gdzie)
    })
    vi.stubGlobal('document', {referrer})
    vi.stubGlobal('history', {replaceState: () => undefined})
    vi.stubGlobal('localStorage', jakPrzegladarka(k.pamiec[tu.origin]!))
    vi.stubGlobal('sessionStorage', k.sesja[tu.origin]!)
    if (tu.origin === STARY_ADRES) oddaj(ORIGIN, ODBIOR, 1000)
    else odbierz(STARY_ADRES)
    if (dalej === null) throw new Error(`${tu.href} nigdzie nie prowadzi`)
    referrer = `${tu.origin}/`
    url = new URL(dalej, tu.origin)
  }
  throw new Error('kręci się w kółko')
}
afterEach(() => vi.unstubAllGlobals())

describe('przeprowadzka postaci ze starego adresu', () => {
  const stare = {
    'rogatki-klucz': KLUCZ,
    'rogatki-profil': profil(KLUCZ),
    'rogatki-trop-2026': '{"znacznik":{"x":1,"y":2}}',
    cudze: 'nie nasze'
  }

  it('klucz i drobiazgi jadą na nowy adres, a stary zostaje pusty', () => {
    const k = karta(stare)
    expect(otworz(k, `${STARY_ADRES}/graj?a=1#okno`)).toBe(`${ORIGIN}/graj?a=1#okno`)
    expect(k.pamiec[ORIGIN]!.wpisy).toEqual({
      'wykolejka-klucz': KLUCZ,
      'wykolejka-profil': profil(KLUCZ),
      'wykolejka-trop-2026': '{"znacznik":{"x":1,"y":2}}'
    })
    expect(k.pamiec[STARY_ADRES]!.wpisy).toEqual({cudze: 'nie nasze'})
    // Następnym razem nie ma już czego wozić
    k.kroki = []
    otworz(k, `${STARY_ADRES}/wiki`)
    expect(k.kroki).toEqual([`${STARY_ADRES}/wiki`, `${ORIGIN}/wiki`])
  })

  it('album jedzie w kawałkach i dojeżdża cały', () => {
    const album = JSON.stringify({krowa: `data:image/jpeg;base64,${'aB+/'.repeat(1300)}`, most: 'żółć'})
    const k = karta({...stare, 'rogatki-album': album})
    expect(otworz(k, `${STARY_ADRES}/en/play`)).toBe(`${ORIGIN}/en/play`)
    expect(k.pamiec[ORIGIN]!.getItem('wykolejka-album')).toBe(album)
    expect(k.pamiec[STARY_ADRES]!.getItem('rogatki-album')).toBeNull()
    expect(k.sesja[ORIGIN]!.wpisy).toEqual({})
  })

  it('gdy album się nie mieści, postać i tak jest, a zdjęcia zostają pod starym adresem', () => {
    const k = karta({...stare, 'rogatki-album': `{"krowa":"${'x'.repeat(4000)}"}`})
    k.pamiec[ORIGIN]!.limit = 2000
    expect(otworz(k, `${STARY_ADRES}/graj`)).toBe(`${ORIGIN}/graj`)
    expect(k.pamiec[ORIGIN]!.getItem('wykolejka-klucz')).toBe(KLUCZ)
    expect(k.pamiec[STARY_ADRES]!.getItem('rogatki-album')).not.toBeNull()
  })

  it('kto nie grał, po prostu trafia pod nowy adres', () => {
    const k = karta({'rogatki-ciastka': '1'})
    expect(otworz(k, `${STARY_ADRES}/przedmioty`)).toBe(`${ORIGIN}/przedmioty`)
    expect(k.kroki).toHaveLength(2)
  })

  it('nie podmienia postaci, którą ktoś już tu gra, tylko pyta', () => {
    const nowe = {'wykolejka-klucz': INNY, 'wykolejka-profil': profil(INNY)}
    const k = karta(stare, nowe)
    expect(otworz(k, `${STARY_ADRES}/graj`)).toBe(`${ORIGIN}/graj`)
    expect(k.pamiec[ORIGIN]!.wpisy).toEqual(nowe)
    expect(k.sesja[ORIGIN]!.getItem(DAWNA)).toBe(KLUCZ)
    expect(k.pamiec[STARY_ADRES]!.wpisy).toEqual(stare)
    // Po zgodzie wraca się po resztę: klucz jest już ten sam, więc dojeżdża to, czego brakuje
    k.pamiec[ORIGIN]!.setItem('wykolejka-klucz', KLUCZ)
    otworz(k, `${STARY_ADRES}/graj`)
    expect(k.pamiec[ORIGIN]!.getItem('wykolejka-trop-2026')).toBe(stare['rogatki-trop-2026'])
    expect(k.pamiec[STARY_ADRES]!.wpisy).toEqual({cudze: 'nie nasze'})
  })

  it('klucz wylosowany na samym ekranie startowym to jeszcze niczyja postać', () => {
    const k = karta(stare, {'wykolejka-klucz': INNY, 'wykolejka-profil': '{"czyj":null}'})
    otworz(k, `${STARY_ADRES}/graj`)
    expect(k.pamiec[ORIGIN]!.getItem('wykolejka-klucz')).toBe(KLUCZ)
  })

  it('cudzy odnośnik nie podrzuci klucza, nie skasuje zapisów i nie wyśle na inną stronę', () => {
    const list = (co: object): string => `${ORIGIN}${ODBIOR}#${encodeURIComponent(JSON.stringify(co))}`
    const k = karta(stare)
    const podrzut = {cel: '/graj', nr: 0, ile: 1, klucz: INNY, dane: {'wykolejka-klucz': INNY}}
    expect(otworz(k, list(podrzut), 'https://zla.test/')).toBe(`${ORIGIN}/graj`)
    expect(k.pamiec[ORIGIN]!.wpisy).toEqual({})
    for (const cel of ['https://zla.test/', '//zla.test', '/\\zla.test', 'javascript:alert(1)', ODBIOR, 7])
      expect(new URL(otworz(k, list({...podrzut, cel}), 'https://zla.test/')).origin).toBe(ORIGIN)
    expect(otworz(k, `${STARY_ADRES}/#przeniesione:%2Fgraj`, 'https://zla.test/')).toBe(`${ORIGIN}/graj`)
    expect(k.pamiec[STARY_ADRES]!.wpisy).toEqual(stare)
    expect(otworz(k, `${ORIGIN}${ODBIOR}#popsute%`)).toBe(`${ORIGIN}/`)
  })

  it('kto był w grze podczas wdrożenia, wraca prosto do gry', () => {
    const k = karta(stare)
    k.sesja[STARY_ADRES]!.setItem('rogatki-nowa-wersja', '123')
    otworz(k, `${STARY_ADRES}/graj`)
    expect(k.sesja[ORIGIN]!.getItem('wykolejka-nowa-wersja')).toBe('123')
  })
})

it('zapisy pod tym samym adresem dostają nową nazwę, a nowsze wygrywają', () => {
  const p = new Pamiec({'rogatki-klucz': KLUCZ, 'rogatki-profil': 'stary', 'wykolejka-profil': 'nowy', inne: '1'})
  vi.stubGlobal('localStorage', jakPrzegladarka(p))
  przemianuj()
  expect(p.wpisy).toEqual({'wykolejka-klucz': KLUCZ, 'wykolejka-profil': 'nowy', inne: '1'})
  vi.stubGlobal('localStorage', undefined)
  expect(przemianuj).not.toThrow()
})

describe('serwer zna stary adres', () => {
  let server: Server
  beforeAll(async () => {
    const odpowiedz = przenosiny(ORIGIN, STARY_ADRES)
    server = createServer((req, res) => void (odpowiedz(req, res) || res.writeHead(200, {'x-gra': '1'}).end('gra')))
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  })
  afterAll(() => void server.close())
  beforeEach(() => vi.unstubAllGlobals())

  const pytaj = (host: string, path: string, method = 'GET'): Promise<{status: number; naglowki: Record<string, unknown>; tresc: string}> =>
    new Promise((resolve, reject) => {
      const {port} = server.address() as AddressInfo
      request({host: '127.0.0.1', port, path, method, headers: {host}}, res => {
        let tresc = ''
        res.setEncoding('utf8').on('data', (c: string) => (tresc += c))
        res.on('end', () => resolve({status: res.statusCode!, naglowki: res.headers, tresc}))
      })
        .on('error', reject)
        .end()
    })
  const stary = new URL(STARY_ADRES).host
  const nowy = new URL(ORIGIN).host

  it('strony pod starym adresem oddają postać, a pliki zwykłe przekierowanie', async () => {
    const pl = await pytaj(stary, '/graj?a="><script>')
    expect(pl.status).toBe(200)
    expect(pl.naglowki['referrer-policy']).toBe('origin')
    expect(pl.naglowki['cache-control']).toBe('no-store')
    expect(pl.naglowki['content-security-policy']).toMatch(/script-src 'sha256-[\w+/=]+'/)
    expect(pl.tresc).toContain(`href="${ORIGIN}/graj?a=`)
    expect(pl.tresc.match(/<script>/g)).toHaveLength(1)
    expect((await pytaj(stary, '/en/play')).tresc).toContain('<html lang="en">')
    expect((await pytaj(stary, '/graj', 'HEAD')).tresc).toBe('')
    for (const [z, na] of [
      ['/sitemap.xml', '/sitemap.xml'],
      ['/og/rogatki-pl.jpg', '/og/wykolejka-pl.jpg'],
      ['/rogatki.webmanifest', '/wykolejka.webmanifest'],
      ['/rogatki-en.webmanifest', '/wykolejka-en.webmanifest'],
      ['/obrazy/przedmioty/rogatka.webp', '/obrazy/przedmioty/rogatka.webp']
    ] as const)
      expect(await pytaj(stary, z)).toMatchObject({status: 301, naglowki: {location: ORIGIN + na}})
  })

  it('otwarte karty dalej pytają serwer, a nowy adres działa zwyczajnie', async () => {
    expect((await pytaj(stary, '/api/stan')).tresc).toBe('gra')
    expect((await pytaj(stary, '/api/konto', 'POST')).tresc).toBe('gra')
    expect((await pytaj(nowy, '/graj')).tresc).toBe('gra')
    expect((await pytaj('localhost:4700', '/graj')).tresc).toBe('gra')
    expect((await pytaj(nowy, ODBIOR)).naglowki['referrer-policy']).toBe('origin')
    expect(await pytaj(`www.${nowy}`, '/wiki?a=1')).toMatchObject({status: 301, naglowki: {location: `${ORIGIN}/wiki?a=1`}})
  })
})
