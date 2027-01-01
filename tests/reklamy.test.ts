import {createHash} from 'node:crypto'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build, type Rolldown} from 'vite'
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest'
import {BILLBOARD_IDS, billboardShape} from '../src/client/render/models/billboardy.ts'
import {api} from '../src/server/api/index.ts'
import {runOver} from '../src/server/sim/wypadki.ts'
import type {Player} from '../src/server/types.ts'
import {pages} from '../src/server/www.ts'
import {deliver, refusal, type Zakup} from '../src/server/zakupy.ts'
import {type Licznik, pora, REKLAMY, WAZNA, type Zajecie, zajety} from '../src/shared/reklamy.ts'
import {odmowa} from '../src/strona/klient/google.ts'
import {cookieZgody, type Wydawca, zgodaZ} from '../src/strona/reklamy.ts'
import {cookieStatystyk, oknoZgody, statystykiZ, ZGODA} from '../src/strona/zgoda.ts'
import {nasluchuj} from './nasluch.ts'
import {TestGame} from './pomoc.ts'

const MINUTA = 60_000

describe('kiedy wolno przerwać', () => {
  const TERAZ = 100 * MINUTA
  const licznik = (o: Partial<Licznik> = {}): Licznik => ({
    grane: REKLAMY.nowy,
    wejscie: 0,
    ostatnia: null,
    pusto: null,
    ile: 0,
    dotyk: TERAZ - REKLAMY.spokoj,
    ...o
  })

  it('nowa osoba i ktoś, kto dopiero wszedł, grają bez przerw', () => {
    expect(pora(licznik(), TERAZ)).toBe(true)
    expect(pora(licznik({grane: REKLAMY.nowy - 1}), TERAZ)).toBe(false)
    expect(pora(licznik({wejscie: TERAZ - REKLAMY.poWejsciu + 1}), TERAZ)).toBe(false)
    // Zanim wejdzie do gry, też nie
    expect(pora(licznik({wejscie: Infinity}), TERAZ)).toBe(false)
  })

  it('między reklamami mija kilka minut, a na jedno wejście jest ich najwyżej kilka', () => {
    expect(REKLAMY.odstep).toBeGreaterThanOrEqual(5 * MINUTA)
    expect(pora(licznik({ostatnia: TERAZ - REKLAMY.odstep + 1, ile: 1}), TERAZ)).toBe(false)
    expect(pora(licznik({ostatnia: TERAZ - REKLAMY.odstep, ile: 1}), TERAZ)).toBe(true)
    expect(pora(licznik({ile: REKLAMY.naWejscie}), TERAZ)).toBe(false)
    // Cały wieczór pod szlabanem: ile reklam zobaczy ktoś, kto stoi tam trzy godziny
    const l = licznik({dotyk: -REKLAMY.spokoj})
    let ile = 0
    for (let t = 0; t < 180 * MINUTA; t += 1000) {
      if (!pora(l, t)) continue
      ile++
      l.ile++
      l.ostatnia = t
    }
    expect(ile).toBe(REKLAMY.naWejscie)
  })

  it('gdy Google nic nie miało, pyta się znowu dopiero po chwili', () => {
    expect(pora(licznik({pusto: TERAZ - REKLAMY.ponowienie + 1}), TERAZ)).toBe(false)
    expect(pora(licznik({pusto: TERAZ - REKLAMY.ponowienie}), TERAZ)).toBe(true)
  })

  it('kto właśnie w coś stuka, nie dostaje reklamy pod palec', () => {
    expect(pora(licznik({dotyk: TERAZ - REKLAMY.spokoj + 1}), TERAZ)).toBe(false)
    // Chwila zgłoszona raz musi przeczekać ten spokój
    for (const co of ['podroz', 'szpital', 'laweta'] as const) expect(WAZNA[co], co).toBeGreaterThan(REKLAMY.spokoj * 2)
  })

  it('nigdy w trakcie prowadzenia, budowania, rozmowy, wyścigu, pościgu i łowienia', () => {
    const nic: Zajecie = {
      prowadzi: false,
      buduje: false,
      rozmawia: false,
      wyscig: false,
      scigany: false,
      wypadek: false,
      lowi: false,
      plynie: false,
      naCzas: false
    }
    expect(zajety(nic)).toBe(false)
    for (const co of Object.keys(nic) as (keyof Zajecie)[]) expect(zajety({...nic, [co]: true}), co).toBe(true)
  })
})

describe('serwer', () => {
  const zakup = (p: Player): Zakup => ({
    id: 1,
    nr: 'nr',
    session: 's',
    product: 'bez-reklam',
    player: p.id,
    amount: 1999,
    currency: 'pln',
    status: 'czeka',
    at: 0
  })

  it('pod reklamą nic gracza nie rozjedzie, ale nie da się z niej zrobić tarczy', () => {
    const g = new TestGame()
    const p = g.join('widz')
    const wypadki = (): number => p.stats.rozjechany ?? 0
    g.do(p, {t: 'reklama', on: true})
    runOver(g.game, p, 0, 5)
    expect(wypadki()).toBe(0)
    g.do(p, {t: 'reklama', on: false})
    g.now += REKLAMY.poReklamie + 1000
    g.game.step()
    // Druga osłona od razu po pierwszej
    expect(g.refusal(p, {t: 'reklama', on: true})).toContain('dopiero co')
    runOver(g.game, p, 0, 5)
    expect(wypadki()).toBe(1)
  })

  it('osłona kończy się sama, gdy przeglądarka zniknie w połowie reklamy', () => {
    const g = new TestGame()
    const p = g.join('widz')
    g.do(p, {t: 'reklama', on: true})
    g.now += REKLAMY.oslona + 1000
    g.game.step()
    runOver(g.game, p, 0, 5)
    expect(p.stats.rozjechany).toBe(1)
  })

  it('wykupione wyłączenie od razu widzi gracz i każde jego urządzenie, a zwrot je cofa', async () => {
    const g = new TestGame()
    const key = 'klucz-kogos-kto-nie-lubi-reklam'
    const p = g.join(createHash('sha256').update(key).digest('hex'))
    const server = createServer((req, res) => void (api(req, res, () => g.game) || res.writeHead(404).end()))
    const adres = await nasluchuj(server)
    const pytaj = async (k: string): Promise<unknown> =>
      ((await (await fetch(`${adres}/api/reklamy`, {headers: {authorization: `Bearer ${k}`}})).json()) as {bezReklam: boolean}).bezReklam
    expect(await pytaj(key)).toBe(false)
    expect(refusal(g.game, p, 'bez-reklam', undefined, '')).toBeNull()
    deliver(g.game, p, zakup(p))
    expect(g.game.meOf(p).bezReklam).toBe(true)
    expect(await pytaj(key)).toBe(true)
    expect(await pytaj('inny-klucz-bez-zakupu')).toBe(false)
    // Drugi raz się nie sprzedaje, a osłony już nie potrzeba
    expect(refusal(g.game, p, 'bez-reklam', undefined, '')).toBeTruthy()
    g.refusal(p, {t: 'reklama', on: true})
    server.close()
  })
})

describe('zgoda i strony', () => {
  const WYDAWCA: Wydawca = {client: 'ca-pub-1234567890123456', strona: '7777777777', gra: true}
  const TRESC = `<!DOCTYPE html><html><head><title>Wiki</title><script type="module" src="/a.js"></script></head><body><p>tory</p><!--wstaw:reklama--><footer><!--wstaw:zmien-zgode--></footer><!--wstaw:zgoda--></body></html>`
  const GRA = `<!DOCTYPE html><html><head><!--wstaw:reklamy-gra--><link rel="modulepreload" href="/b.js"><script type="module" src="/gra.js"></script></head><body></body></html>`
  const PRAWNE = `<!DOCTYPE html><html><head></head><body><h1>Regulamin</h1><footer><!--wstaw:zmien-zgode--></footer><!--wstaw:zgoda--></body></html>`
  const folder = mkdtempSync(join(tmpdir(), 'wykolejka-reklamy-'))
  const servers: Server[] = []
  let zReklamami = ''
  let bezReklam = ''
  let bezJednostki = ''

  beforeAll(async () => {
    const root = join(folder, 'public')
    mkdirSync(root)
    const site = (file: string, path: string): object => ({file, lang: 'pl', paths: {en: path, pl: path}})
    writeFileSync(
      join(folder, 'strony.json'),
      JSON.stringify({'/wiki': site('wiki.html', '/wiki'), '/graj': site('gra.html', '/graj'), '/regulamin': site('r.html', '/regulamin')})
    )
    writeFileSync(join(root, 'wiki.html'), TRESC)
    writeFileSync(join(root, 'gra.html'), GRA)
    writeFileSync(join(root, 'r.html'), PRAWNE)
    const start = async (w: Wydawca | null): Promise<string> => {
      const answer = pages(root, {}, w)
      const server = createServer((req, res) => void answer(req, res))
      servers.push(server)
      return nasluchuj(server)
    }
    zReklamami = await start(WYDAWCA)
    bezReklam = await start(null)
    bezJednostki = await start({...WYDAWCA, strona: null})
  })
  afterAll(() => {
    for (const s of servers) s.close()
    rmSync(folder, {recursive: true, force: true})
  })
  const get = async (base: string, path: string, zgoda?: string): Promise<{html: string; csp: string; headers: Headers}> => {
    const r = await fetch(base + path, {headers: {'accept-language': 'pl', ...(zgoda && {cookie: `jezyk=pl; reklamy=${zgoda}`})}})
    return {html: await r.text(), csp: r.headers.get('content-security-policy') ?? '', headers: r.headers}
  }
  const GOOGLE = /googlesyndication|doubleclick|adsbygoogle|ca-pub/

  it('bez numeru wydawcy nie ma reklam, pytań ani ads.txt, choćby ktoś się zgodził', async () => {
    for (const path of ['/wiki', '/graj', '/regulamin']) {
      const {html, csp} = await get(bezReklam, path, 'tak')
      expect(html, path).not.toMatch(GOOGLE)
      // O statystyki pytamy wszędzie, a o reklamach nie ma wtedy ani słowa
      expect(html.includes('data-zgoda'), path).toBe(path !== '/graj')
      expect(html, path).not.toMatch(/data-reklamy|name="reklamy"/)
      expect(html, path).not.toContain('nonce')
      expect(csp, path).toContain("default-src 'self'")
      expect(csp, path).not.toContain('script-src')
    }
    expect((await fetch(`${bezReklam}/ads.txt`)).status).toBe(404)
  })

  it('bez zgody nic od Google nie ma prawa się wczytać', async () => {
    const zwykly = (await get(bezReklam, '/wiki')).csp
    for (const zgoda of [undefined, 'nie', 'brak', 'cokolwiek'])
      for (const path of ['/wiki', '/graj', '/regulamin']) {
        const {html, csp} = await get(zReklamami, path, zgoda)
        expect(html, `${path} ${zgoda}`).not.toMatch(GOOGLE)
        expect(csp, `${path} ${zgoda}`).toBe(zwykly)
      }
  })

  it('pyta o reklamy raz, pamięta starą odpowiedź, a po zakupie nie pyta już wcale', async () => {
    expect((await get(zReklamami, '/wiki')).html).toContain('data-reklamy="pytaj"')
    // Kto odpowiedział w dawnym oknie, tego nikt nie pyta o to drugi raz, ale zmienić zdanie może wszędzie
    for (const path of ['/wiki', '/regulamin']) {
      const {html} = await get(zReklamami, path, 'nie')
      expect(html, path).toContain('data-reklamy="znane"')
      expect(html, path).toContain('data-zmien-zgode')
    }
    expect((await get(zReklamami, '/wiki', 'brak')).html).not.toMatch(/data-reklamy|name="reklamy"/)
    expect((await get(bezJednostki, '/wiki', 'tak')).html).not.toMatch(GOOGLE)
  })

  it('sygnał „nie śledź mnie” z przeglądarki jest ważniejszy od starszej zgody na reklamy', async () => {
    const r = await fetch(`${zReklamami}/wiki`, {headers: {'accept-language': 'pl', cookie: 'reklamy=tak', 'sec-gpc': '1'}})
    expect(await r.text()).not.toMatch(GOOGLE)
    expect(r.headers.get('vary')).toContain('sec-gpc')
  })

  it('okno ma dwie równe odpowiedzi, nic nie jest zaznaczone z góry, a teksty są w obu językach', () => {
    for (const lang of ['pl', 'en'] as const) {
      const html = oknoZgody(lang, 'pytaj', '/cookies')
      const klasa = (co: string): string | undefined => new RegExp(`class="([^"]+)" data-odpowiedz="${co}"`).exec(html)?.[1]
      expect(klasa('nie')).toBe(klasa('tak'))
      expect(html.match(/ checked/g)).toHaveLength(1)
      expect(html).toContain('name="niezbedne" checked disabled')
      expect(html).toMatch(/16/)
    }
    expect(Object.keys(ZGODA.en)).toEqual(Object.keys(ZGODA.pl))
  })

  it('zgoda na statystyki żyje rok i tylko przy tej wersji pytania', () => {
    expect(cookieStatystyk(true)).toContain('max-age=31536000')
    expect(statystykiZ(`jezyk=pl; ${cookieStatystyk(true).split(';')[0]}`)).toBe(true)
    expect(statystykiZ(cookieStatystyk(false).split(';')[0])).toBe(false)
    const zle = [undefined, '', 'zgoda=tak', 'zgoda=0.tak', 'zgoda=99.tak', 'niezgoda=1.tak']
    for (const c of zle) expect(statystykiZ(c), String(c)).toBeNull()
  })

  it('po zgodzie każdy skrypt ma klucz, który działa tylko raz', async () => {
    const [a, b] = [await get(zReklamami, '/wiki', 'tak'), await get(zReklamami, '/wiki', 'tak')]
    const klucz = (csp: string): string => /'nonce-([^']+)'/.exec(csp)![1]!
    expect(klucz(a.csp)).not.toBe(klucz(b.csp))
    expect(a.csp).toContain("'strict-dynamic'")
    expect(a.csp).toContain("object-src 'none'")
    expect(a.html).toContain('data-ad-client="ca-pub-1234567890123456"')
    expect(a.html).not.toContain('%KLUCZ%')
    for (const s of a.html.match(/<script[^>]*>/g)!) expect(s).toContain(`nonce="${klucz(a.csp)}"`)
    // Strony z kluczem nie wolno zapamiętać, bo wróciłaby z przeterminowanym
    expect(a.headers.get('cache-control')).toBe('no-store')
    expect(a.headers.get('etag')).not.toBe(b.headers.get('etag'))
    const gra = await get(zReklamami, '/graj', 'tak')
    expect(gra.html).toContain(`<link rel="modulepreload" nonce="${klucz(gra.csp)}"`)
    expect(gra.html).toContain(`<meta property="csp-nonce" nonce="${klucz(gra.csp)}">`)
  })

  it('regulamin i reszta drobnego druku zostają bez reklam nawet po zgodzie', async () => {
    const {html, csp} = await get(zReklamami, '/regulamin', 'tak')
    expect(html).not.toMatch(GOOGLE)
    expect(csp).toBe((await get(bezReklam, '/regulamin')).csp)
  })

  it('ads.txt mówi, że to my sprzedajemy tu reklamy', async () => {
    const r = await fetch(`${zReklamami}/ads.txt`)
    expect(r.headers.get('content-type')).toContain('text/plain')
    expect(await r.text()).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n')
  })

  it('czyta własne cookie i nie daje się nabrać na podobne', () => {
    expect(zgodaZ('jezyk=pl; reklamy=tak')).toBe('tak')
    expect(zgodaZ(cookieZgody('ponow').split(';')[0])).toBe('ponow')
    for (const zle of [undefined, '', 'reklamy=moze', 'niereklamy=tak', 'reklamy=']) expect(zgodaZ(zle), String(zle)).toBeNull()
  })

  it('atrapy Google nie da się wbudować w wersję na serwer, choćby ktoś zostawił ją w ustawieniach', async () => {
    vi.stubEnv('VITE_SKRYPT_REKLAM', '/atrapa-do-prob.js')
    vi.stubEnv('NODE_ENV', 'production')
    try {
      const out = await build({
        configFile: false,
        logLevel: 'silent',
        build: {write: false, lib: {entry: 'src/strona/klient/google.ts', formats: ['es'], fileName: 'google'}}
      })
      const code = (out as Rolldown.RolldownOutput[]).flatMap(o => o.output.map(f => ('code' in f ? f.code : ''))).join('')
      expect(code).toContain('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')
      expect(code).not.toContain('atrapa')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('odmowa w oknie Google znaczy to samo co nasza', () => {
    const w = (o: object): boolean => odmowa({gdprApplies: true, eventStatus: 'useractioncomplete', ...o})
    expect(w({purpose: {consents: {1: false}}})).toBe(true)
    expect(w({purpose: {consents: {}}})).toBe(true)
    expect(w({purpose: {consents: {1: true}}})).toBe(false)
    // Okno jeszcze wisi albo ktoś jest spoza Europy
    expect(w({eventStatus: 'cmpuishown'})).toBe(false)
    expect(w({gdprApplies: false})).toBe(false)
  })
})

it('billboardy mieszczą się w budżecie trójkątów i zawsze zapraszają na plecach', () => {
  expect(BILLBOARD_IDS).toContain('wolne')
  for (const id of BILLBOARD_IDS) {
    const s = billboardShape(id)
    expect(s.vertices / 3, id).toBeLessThan(1800)
    expect(billboardShape(id), id).toBe(s)
  }
})
