import {existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from 'vitest'

// Klucze i folder czyta się raz, przy wczytaniu pliku, więc muszą być wcześniej niż importy
const PASSWORD = vi.hoisted(() => (process.env.ADMIN_KLUCZ = 'haslo-tylko-do-testow'))
const FOLDER = vi.hoisted(() => {
  const fs = process.getBuiltinModule('node:fs')
  const os = process.getBuiltinModule('node:os')
  const path = process.getBuiltinModule('node:path')
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'wykolejka-statystyki-'))
  process.env.DANE = path.join(folder, 'swiat.db')
  return folder
})

import {type Analityka, analityka, sledz, usunieteStatystyki, warte, weszla, wlaczAnalityke, zdarzenie} from '../src/server/analityka.ts'
import {usunZepsute} from '../src/server/analityka/baza.ts'
import {data, dzienZ} from '../src/server/analityka/dni.ts'
import {doCsv} from '../src/server/api/admin/pulpit.ts'
import {odmowaTekstem, opisZdarzenia, rzeczTekstem} from '../src/server/api/admin/slowa.ts'
import {udzial} from '../src/server/api/admin/wykresy.ts'
import {ZAKLADKI} from '../src/server/api/admin/zakladki.ts'
import {api} from '../src/server/api/index.ts'
import {Store} from '../src/server/store.ts'
import {WERSJA_ZGODY} from '../src/shared/analityka.ts'
import {statystykiZ, ZGODA} from '../src/strona/zgoda.ts'
import {nasluchuj} from './nasluch.ts'
import {TestGame} from './pomoc.ts'

const AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36'
const NR = 'c'.repeat(32)
/** Cudzy tekst, który bez zamiany znaków otworzyłby w panelu własny skrypt */
const ZLY = '"><script>alert(1)</script>'

const g = new TestGame(new Store(':memory:'))
let server: Server
let base = ''
let nr = 0
beforeAll(async () => {
  server = createServer((req, res) => {
    sledz(req, res)
    if (!api(req, res, () => g.game)) res.writeHead(req.url!.startsWith('/brak') ? 404 : 200, {'content-type': 'text/html'}).end('strona')
  })
  base = await nasluchuj(server)
})
afterEach(() => {
  analityka()?.zamknij()
  vi.restoreAllMocks()
})
afterAll(() => {
  server.close()
  rmSync(FOLDER, {recursive: true, force: true, maxRetries: 10})
})

const plikNr = (): string => join(FOLDER, `proba-${++nr}`, 'analityka.db')
const pytaj = (a: Analityka, sql: string): Record<string, unknown>[] => {
  const db = new DatabaseSync(a.plik, {readOnly: true})
  try {
    return db.prepare(sql).all() as Record<string, unknown>[]
  } finally {
    db.close()
  }
}
/** Zapis idzie przez osobny wątek, więc na wynik trzeba chwilę poczekać */
const az = (a: Analityka, sprawdz: () => void): Promise<void> =>
  vi.waitFor(
    () => {
      a.oddaj()
      sprawdz()
    },
    {timeout: 15_000, interval: 40}
  )
const get = (path: string, headers: Record<string, string> = {}): Promise<Response> =>
  fetch(base + path, {redirect: 'manual', headers: {'user-agent': AGENT, 'accept-language': 'pl-PL,pl', ...headers}})
const wyslij = (co: string, tresc: unknown, headers: Record<string, string> = {}): Promise<Response> =>
  fetch(`${base}/api/analityka/${co}`, {
    method: 'POST',
    headers: {'user-agent': AGENT, 'sec-fetch-site': 'same-origin', ...headers},
    body: typeof tresc === 'string' ? tresc : JSON.stringify(tresc)
  })
const zgoda = (statystyki: boolean, wiecej: object = {}): Promise<Response> =>
  wyslij('zgoda', {statystyki, jak: statystyki ? 'wszystko' : 'nic', gdzie: 'strona', jezyk: 'pl', wersja: WERSJA_ZGODY, nr: NR, ...wiecej})
const paczka = (co = 'Zagraj', wiecej: object = {}): Promise<Response> =>
  wyslij('paczka', {nr: NR, gdzie: 'strona', wpisy: [{t: 'klik', s: '/', temu: 0, co, x: 10, y: 20}], ...wiecej})

describe('gra nie zależy od statystyk', () => {
  const pograj = (): number => {
    const p = g.join(`klucz-${++nr}`)
    const od = performance.now()
    for (let i = 0; i < 2000; i++) zdarzenie('zbudowano', {gracz: p.id, co: 'droga'})
    g.run(1)
    return performance.now() - od
  }

  it('z uszkodzonego pliku robi się nowy, a stary zostaje na boku', async () => {
    const plik = plikNr()
    mkdirSync(join(plik, '..'))
    writeFileSync(plik, 'to nie jest baza '.repeat(500))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const a = wlaczAnalityke(plik)
    pograj()
    await az(a, () => expect(pytaj(a, "SELECT sum(ile) AS n FROM zdarzenia WHERE nazwa = 'zbudowano'")).toEqual([{n: 2000}]))
    const nazwy = readdirSync(join(plik, '..'))
    expect(nazwy.some(n => n.startsWith('analityka.db.zepsuta-'))).toBe(true)
    usunZepsute(plik, Date.now() + 29 * 86_400_000)
    expect(readdirSync(join(plik, '..'))).toEqual(nazwy)
    usunZepsute(plik, Date.now() + 31 * 86_400_000)
    expect(readdirSync(join(plik, '..')).filter(n => n.includes('zepsuta'))).toEqual([])
    expect(existsSync(plik)).toBe(true)
  })

  it('gdy pliku nie da się otworzyć wcale, gra idzie dalej, a kolejka nie rośnie bez końca', async () => {
    const plik = plikNr()
    mkdirSync(plik, {recursive: true})
    const dziennik = vi.spyOn(console, 'error').mockImplementation(() => {})
    const a = wlaczAnalityke(plik)
    await vi.waitFor(() => expect(dziennik.mock.calls.flat().join(' ')).toContain('wątek padł, gra idzie dalej'), {timeout: 15_000})
    for (let i = 0; i < 4; i++) pograj()
    a.oddaj()
    expect(g.game.sessions.size).toBeGreaterThan(0)
    await expect(a.pytaj('ustawienia', undefined as never)).rejects.toThrow()
  })

  it('zajęta baza nie zatrzymuje gry, a to, co czekało, zapisuje się później', async () => {
    const a = wlaczAnalityke(plikNr())
    zdarzenie('postac')
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM zdarzenia')).toEqual([{n: 1}]))
    const inny = new DatabaseSync(a.plik)
    inny.exec('BEGIN EXCLUSIVE')
    zdarzenie('czat')
    a.oddaj()
    // Gdyby gra czekała na bazę, stałaby tu co najmniej 3 sekundy
    expect(pograj()).toBeLessThan(2000)
    a.oddaj()
    inny.exec('ROLLBACK')
    inny.close()
    await az(a, () => expect(pytaj(a, "SELECT count(*) AS n FROM zdarzenia WHERE nazwa = 'czat'")).toEqual([{n: 1}]))
  }, 30_000)
})

describe('pytania przez HTTP', () => {
  it('zapisuje stronę z adresem i nagłówkami, a tajemnic nie ma nigdzie w pliku', async () => {
    const a = wlaczAnalityke(plikNr())
    await get('/wiki?utm_source=tiktok&code=TAJNY-KOD-Z-GOOGLE&state=TAJNY-STAN', {
      cookie: 'sesja=TAJNE-CIASTKO',
      authorization: 'Bearer TAJNY-KLUCZ',
      'x-real-ip': '203.0.113.9',
      dnt: '1'
    })
    await get('/brak')
    await get('/assets/gra.js')
    await get('/admin')
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM zadania')).toEqual([{n: 2}]))
    expect(pytaj(a, 'SELECT kanal, zrodlo FROM wizyty ORDER BY id LIMIT 1')).toEqual([{kanal: 'spolecznosci', zrodlo: 'tiktok'}])
    const naglowki = JSON.stringify(pytaj(a, 'SELECT tekst FROM naglowki'))
    expect(naglowki).toContain('dnt')
    a.zamknij()
    for (const nazwa of readdirSync(join(a.plik, '..'))) expect(readFileSync(join(a.plik, '..', nazwa), 'latin1')).not.toContain('TAJN')
  })

  it('o zgodzie decyduje serwer, a nie to, co mówi przeglądarka', async () => {
    const a = wlaczAnalityke(plikNr())
    await get('/')
    expect((await paczka('bez-pytania')).status).toBe(204)
    const nie = await zgoda(false)
    expect(statystykiZ(nie.headers.get('set-cookie')!.split(';')[0])).toBe(false)
    await paczka('po-odmowie')
    const tak = await zgoda(true)
    expect(statystykiZ(tak.headers.get('set-cookie')!.split(';')[0])).toBe(true)
    await paczka('po-zgodzie')
    await wyslij('paczka', {nr: NR, gdzie: 'strona', wpisy: [{t: 'klik', s: '/', temu: 0, co: 'z-gpc'}]}, {'sec-gpc': '1'})
    await paczka('druga')
    await az(a, () => expect(pytaj(a, 'SELECT co FROM zachowania ORDER BY id')).toEqual([{co: 'po-zgodzie'}, {co: 'druga'}]))
    await zgoda(false, {jak: 'cofniecie'})
    await paczka('po-cofnieciu')
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM zgody')).toEqual([{n: 3}]))
    expect(pytaj(a, 'SELECT (SELECT count(*) FROM zachowania) + (SELECT count(*) FROM osoby) AS n')).toEqual([{n: 0}])
  })

  it('obca strona, za duża paczka i śmieci nic nie zapisują', async () => {
    const a = wlaczAnalityke(plikNr())
    expect((await wyslij('jest', {}, {'sec-fetch-site': 'cross-site'})).status).toBe(403)
    expect((await wyslij('paczka', '{zepsute')).status).toBe(400)
    expect((await wyslij('blad', {tekst: 'x'.repeat(40_000)}).catch(() => ({status: 400}))).status).toBe(400)
    expect((await wyslij('nie-ma', {})).status).not.toBe(204)
    expect((await get('/api/analityka/jest')).status).not.toBe(204)
    expect((await wyslij('zgoda', {statystyki: 'tak', jak: 'wszystko', wersja: 1})).headers.get('set-cookie')).toBeNull()
    zdarzenie('postac')
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM zdarzenia')).toEqual([{n: 1}]))
    expect(pytaj(a, 'SELECT (SELECT count(*) FROM zgody) + (SELECT count(*) FROM bledy) AS n')).toEqual([{n: 0}])
  })

  it('pytania samej przeglądarki i panelu nie liczą się jako ruch', () => {
    for (const url of ['/api/stan', '/api/analityka/jest', '/admin/gra', '/api/wstawka/zgoda/pl', '/flagi/pl.svg', '/assets/a.js?x=1'])
      expect(warte(url, 200), url).toBe(false)
    for (const url of ['/', '/graj', '/wiki/mijanki', '/api/ranking', '/robots.txt']) expect(warte(url, 200), url).toBe(true)
    expect(warte('/wp-login.php', 404)).toBe(true)
    expect([warte('/admin/login.php', 404), warte('/admin/wejdz', 403), warte('/admin/ustaw', 409)]).toEqual([true, true, false])
  })
})

describe('panel', () => {
  async function wejdz(gdzie = '/admin/ustawienia'): Promise<{cookie: string; zeton: string}> {
    const answer = await fetch(`${base}/admin/wejdz`, {method: 'POST', redirect: 'manual', body: new URLSearchParams({haslo: PASSWORD})})
    const cookie = answer.headers.get('set-cookie')!.split(';')[0]!
    const page = await (await get(gdzie, {cookie})).text()
    return {cookie, zeton: /name="zeton" value="([^"]+)"/.exec(page)![1]!}
  }
  const wyslijForm = (co: string, pola: Record<string, string>, cookie: string): Promise<Response> =>
    fetch(`${base}/admin/${co}`, {method: 'POST', redirect: 'manual', headers: {cookie}, body: new URLSearchParams(pola)})
  const STATYSTYCZNE = ZAKLADKI.filter(z => z.csv)

  it('bez hasła nie pokazuje niczego, a z pustą bazą każda zakładka się otwiera', async () => {
    const a = wlaczAnalityke(plikNr())
    for (const z of ZAKLADKI) expect((await get(`/admin/${z.id}`)).status).toBe(303)
    expect((await get('/admin/gracze?csv=gracze')).status).toBe(303)
    expect((await get('/admin/panel.js')).status).toBe(303)
    zdarzenie('czat')
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM zdarzenia')).toEqual([{n: 1}]))
    const {cookie} = await wejdz()
    for (const z of ZAKLADKI) {
      const answer = await get(`/admin/${z.id}?dni=rok&od=bzdura&do=2027-13-99&kto=nikt`, {cookie})
      expect(answer.status, z.id).toBe(200)
      expect(await answer.text(), z.id).not.toContain('Statystyki teraz nie odpowiadają')
    }
    expect(ZAKLADKI[0]!.id).toBe('przeglad')
  })

  it('wrogie nazwy, adresy i nagłówki są w nim zwykłym tekstem', async () => {
    const a = wlaczAnalityke(plikNr())
    const p = g.join(ZLY)
    p.name = ZLY
    const obce = {'user-agent': `${AGENT} ${ZLY}`, 'x-real-ip': '203.0.113.50', referer: `https://zla.example/${encodeURI(ZLY)}`}
    await get(`/wiki/${encodeURIComponent(ZLY)}?utm_source=${encodeURIComponent(ZLY)}&utm_campaign=${encodeURIComponent(ZLY)}`, obce)
    await get(`/brak/${encodeURIComponent(ZLY)}`, obce)
    await wyslij('zgoda', {statystyki: true, jak: 'wszystko', gdzie: 'strona', jezyk: ZLY, wersja: WERSJA_ZGODY, nr: NR}, obce)
    const wpisy = [
      {t: 'klik', s: `/${ZLY}`, temu: 0, co: ZLY, cel: ZLY},
      {t: 'szukanie', s: '/wiki', temu: 0, co: ZLY, ile: 0},
      {t: 'ekran', s: '/', temu: 0, co: ZLY}
    ]
    await wyslij('paczka', {nr: NR, gdzie: 'strona', wpisy}, obce)
    await wyslij('blad', {gdzie: 'strona', tekst: ZLY, stos: `at ${ZLY}`, sciezka: `/${ZLY}`}, obce)
    weszla({ip: '203.0.113.50', naglowki: obce, pomin: false}, 1, p.id, ZLY, 1, true)
    zdarzenie('odmowa', {gracz: p.id, co: `${ZLY}|${ZLY}`})
    zdarzenie('zbudowano', {gracz: p.id, co: ZLY})
    await az(a, () => expect(pytaj(a, "SELECT count(*) AS n FROM zdarzenia WHERE nazwa IN ('odmowa', 'zbudowano')")).toEqual([{n: 2}]))
    expect(pytaj(a, 'SELECT (SELECT count(*) FROM bledy) + (SELECT count(*) FROM zachowania) AS n')).toEqual([{n: 4}])
    const gosc = pytaj(a, "SELECT id FROM goscie WHERE ip = '203.0.113.50'")[0]!.id
    const {cookie} = await wejdz()
    const strony = [
      ...STATYSTYCZNE.flatMap(z => ['ludzie', 'wszyscy'].map(kto => `/admin/${z.id}?kto=${kto}`)),
      `/admin/odwiedziny?gosc=${gosc}`,
      `/admin/gracze?id=${p.id}`,
      `/admin/odwiedziny?kto=wszyscy&szukaj=${encodeURIComponent(ZLY)}`,
      `/admin/gracze?szukaj=${encodeURIComponent(ZLY)}`
    ]
    let widac = 0
    for (const url of strony) {
      const answer = await get(url, {cookie})
      const text = await answer.text()
      expect(answer.status, url).toBe(200)
      expect(text, url).not.toContain('<script>alert')
      expect(text, url).not.toContain('Statystyki teraz nie odpowiadają')
      expect(answer.headers.get('content-security-policy'), url).toMatch(/^default-src 'none'.*script-src 'self'$/)
      if (text.includes('&lt;script&gt;alert')) widac++
    }
    // Gdyby te napisy nigdzie się nie pojawiły, test niczego by nie sprawdzał
    expect(widac).toBeGreaterThan(8)
  })

  it('każda tabela daje się pobrać, a cudzy napis nie staje się w arkuszu wzorem', async () => {
    const a = wlaczAnalityke(plikNr())
    await get('/?utm_source=%3DHYPERLINK(1)')
    await wyslij('jest', {})
    await az(a, () => expect(pytaj(a, 'SELECT max(dowod) AS n FROM goscie')).not.toEqual([{n: null}]))
    const {cookie} = await wejdz()
    let plikow = 0
    for (const z of STATYSTYCZNE) {
      const text = await (await get(`/admin/${z.id}?kto=wszyscy`, {cookie})).text()
      for (const [, url] of text.matchAll(/href="([^"]*csv=[^"]*)"/g)) {
        const answer = await get(url!.replaceAll('&amp;', '&'), {cookie})
        expect(answer.status, url).toBe(200)
        expect(answer.headers.get('content-disposition')).toMatch(/^attachment; filename="wykolejka-[a-z-]+\.csv"$/)
        expect(Buffer.from(await answer.arrayBuffer()).subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
        plikow++
      }
    }
    expect(plikow).toBeGreaterThan(5)
    expect((await get('/admin/zrodla?csv=nie-ma', {cookie})).status).toBe(404)
    const wiersze = [
      ['=1+1', 1.5],
      ['a;"b"', null]
    ]
    const csv = doCsv({kolumny: ['~Co', '#Ile'], wiersze})
    expect(csv).toBe('\uFEFFCo;Ile\r\n\'=1+1;1,5\r\n"a;""b""";\r\n')
  })

  it('wyłączenie gracza, adresu i własnego urządzenia działa tylko z żetonem z formularza', async () => {
    const a = wlaczAnalityke(plikNr())
    const {cookie, zeton} = await wejdz()
    expect((await wyslijForm('wyklucz', {rodzaj: 'ip', wartosc: '203.0.113.7'}, cookie)).status).toBe(403)
    expect((await wyslijForm('wyklucz', {zeton, rodzaj: 'ip', wartosc: 'nie adres'}, cookie)).status).toBe(409)
    expect((await wyslijForm('wyklucz', {zeton, rodzaj: 'konto', wartosc: '7'}, cookie)).status).toBe(409)
    expect((await wyslijForm('ustaw', {zeton, limitMb: '500', surowe: '9999', zachowania: '30'}, cookie)).status).toBe(409)
    const dobrze = await wyslijForm('wyklucz', {zeton, rodzaj: 'ip', wartosc: '203.0.113.7'}, cookie)
    expect([dobrze.status, dobrze.headers.get('location')]).toEqual([303, '/admin/ustawienia'])
    await wyslijForm('ustaw', {zeton, limitMb: '200', surowe: '90', zachowania: '30'}, cookie)
    const urzadzenie = await wyslijForm('to-urzadzenie', {zeton, tak: '1'}, cookie)
    const pomin = urzadzenie.headers.get('set-cookie')!
    expect(pomin).toMatch(/^wykolejka_pomin=1; Path=\/; HttpOnly; SameSite=Lax; Max-Age=31536000$/)
    await get('/moje', {cookie: pomin.split(';')[0]!})
    await get('/cudze', {'x-real-ip': '203.0.113.8'})
    await az(a, () => expect(pytaj(a, 'SELECT tekst FROM sciezki')).toEqual([{tekst: '/cudze'}]))
    expect(pytaj(a, "SELECT rodzaj, wartosc FROM wykluczenia WHERE rodzaj = 'ip'")).toEqual([{rodzaj: 'ip', wartosc: '203.0.113.7'}])
    expect(pytaj(a, "SELECT ile FROM ustawienia WHERE nazwa = 'surowe'")).toEqual([{ile: 90}])
  })

  it('usunięta postać znika ze statystyk, a zakładka gracza mówi, że jej nie ma', async () => {
    const a = wlaczAnalityke(plikNr())
    weszla({ip: '203.0.113.60', naglowki: {'user-agent': AGENT}, pomin: false}, 5, 987_654, 'v', 1, true)
    zdarzenie('cel', {gracz: 987_654, co: 'zbieracz'})
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM sesje')).toEqual([{n: 1}]))
    usunieteStatystyki(987_654)
    await az(a, () => expect(pytaj(a, 'SELECT count(*) AS n FROM sesje')).toEqual([{n: 0}]))
    expect(pytaj(a, 'SELECT gracz FROM zdarzenia')).toEqual([{gracz: null}])
    const {cookie} = await wejdz()
    expect(await (await get('/admin/gracze?id=987654', {cookie})).text()).toContain('Nie ma już tej postaci')
  })

  it('bez statystyk mówi, że są wyłączone, a banery działają dalej', async () => {
    const {cookie} = await wejdz('/admin/banery')
    expect(await (await get('/admin', {cookie})).text()).toContain('Statystyki są wyłączone na tym serwerze')
    expect((await get('/admin/banery', {cookie})).status).toBe(200)
  })

  it('mówi po ludzku, a z kilku osób nie robi procentów', () => {
    expect(rzeczTekstem('tor:rail')).toBe('tor kolejowy')
    expect(rzeczTekstem('pojazd:drezyna')).not.toContain(':')
    expect(rzeczTekstem('coś:nowego')).toBe('coś:nowego')
    expect(opisZdarzenia('cel', 'nieznany')).toBe('nieznany')
    expect(odmowaTekstem('tor|Brakuje {ile} zł')).toEqual({czynnosc: 'tor', powod: 'Brakuje … zł'})
    expect(udzial(1, 2)).toBe('1 z 2')
    expect(udzial(10, 40)).toBe('25%')
    expect(data(dzienZ(Date.parse('2026-12-31T23:30:00Z')))).toBe('2027-01-01')
  })
})

describe('dwa języki', () => {
  it('pytanie o zgodę ma w obu te same pola i nic nie zostało po polsku', () => {
    expect(Object.keys(ZGODA.en)).toEqual(Object.keys(ZGODA.pl))
    for (const k of Object.keys(ZGODA.pl) as (keyof typeof ZGODA.pl)[]) {
      expect(ZGODA.en[k].length, k).toBeGreaterThan(0)
      expect(ZGODA.en[k], k).not.toEqual(ZGODA.pl[k])
      expect(String(ZGODA.en[k]), k).not.toMatch(/[ąćęłńóśźż]/i)
    }
  })

  it('obie wersje polityk wymieniają te same pliki i te same rozdziały', () => {
    const czytaj = (lang: string, co: string): string =>
      readFileSync(new URL(`../src/strona/tresc/prawne/${lang}/${co}.md`, import.meta.url), 'utf8')
    for (const co of ['cookies', 'prywatnosc', 'usuwanie']) {
      const rozdzialy = (lang: string): string[] => [...czytaj(lang, co).matchAll(/\{#[\w-]+\}/g)].map(m => m[0]).toSorted()
      expect(rozdzialy('en'), co).toEqual(rozdzialy('pl'))
    }
    for (const lang of ['pl', 'en'])
      for (const klucz of ['zgoda', 'wykolejka-gosc', 'wykolejka_pomin']) expect(czytaj(lang, 'cookies')).toContain(`\`${klucz}\``)
  })
})
