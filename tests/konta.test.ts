import {generateKeyPairSync, randomBytes} from 'node:crypto'
import {readdirSync, readFileSync} from 'node:fs'
import {createServer, type Server} from 'node:http'
import ts from 'typescript'
import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest'
import {Atrapy, token} from '../scripts/atrapy.ts'
import {addAbonament} from '../src/server/abonament.ts'
import {Zwloka} from '../src/server/api/hamulec.ts'
import {api, keyHash} from '../src/server/api/index.ts'
import {apply} from '../src/server/api/kasa.ts'
import type {Baner} from '../src/server/banery.ts'
import {podaruj} from '../src/server/bilet.ts'
import {ADRESY, forgetKeys, readToken} from '../src/server/dostawcy.ts'
import {KOSZT, pasuje, przestarzaly, slabe, zaszyfruj} from '../src/server/hasla.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {zrobKody} from '../src/server/kody.ts'
import {type Account, accountOf, accountWith, deviceName} from '../src/server/konta.ts'
import {blend, cardOf, handOverPurchases, type Kopia, merge, whyNot} from '../src/server/laczenie.ts'
import {canSend, POCZTA, sendLetter} from '../src/server/poczta.ts'
import {type Kind, Store} from '../src/server/store.ts'
import type {Auto, Ozdoba, Player, Statek} from '../src/server/types.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import {addPurchase, refunded, type Zakup} from '../src/server/zakupy.ts'
import {PAGES, pageStamps} from '../src/shared/album.ts'
import {START_MONEY} from '../src/shared/balance.ts'
import {tileKey} from '../src/shared/geo.ts'
import {addressOf} from '../src/shared/i18n/adresy.ts'
import {LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import {GOALS, USUAL_GRANT} from '../src/shared/goals.ts'
import type {Wybor, Wynik} from '../src/shared/konto.ts'
import {fleetOf} from '../src/server/sim/auta.ts'
import {kursStatku} from '../src/server/sim/promy.ts'
import {armadaOf} from '../src/server/sim/statki.ts'
import {nasluchuj} from './nasluch.ts'
import {layLine, LINE, raise, TestGame} from './pomoc.ts'

vi.hoisted(() => (process.env.MAIL_NA_DOBE = '1000'))

const atrapy = new Atrapy()
let g: TestGame
let server: Server
let base = ''
/** Każdy test ma swoją skrzynkę, bo hamulce liczą listy na adres i na dobę */
let adres = ''
let skrzynki = 0

/** Testy sprawdzają zasady, a nie procesor; ile naprawdę kosztuje hasło, mówi `hasla.ts` */
const TANIO = 8
beforeAll(async () => {
  KOSZT.log = TANIO
  const fake = await atrapy.open()
  Object.assign(ADRESY.google, {dialog: `${fake}/google/auth`, token: `${fake}/google/token`, klucze: `${fake}/google/certs`})
  Object.assign(ADRESY.facebook, {dialog: `${fake}/facebook/dialog`, token: `${fake}/facebook/token`, ja: `${fake}/facebook/me`})
  POCZTA.resend = `${fake}/resend/emails`
  Object.assign(KLUCZE, {
    resend: 'proba',
    mail: 'Wykolejka <gra@example.com>',
    googleId: 'proba',
    googleSecret: 'proba',
    facebookId: '1',
    facebookSecret: 'proba',
    // Zwroty z tych testów nie mają prawa wyjść z tego komputera
    stripeApi: 'http://127.0.0.1:1'
  })
  server = createServer((req, res) => void (api(req, res, () => g.game) || res.writeHead(404).end()))
  // Na zajętym komputerze serwer zamykałby bezczynne połączenie akurat wtedy, gdy test wysyła nim następne pytanie
  server.keepAliveTimeout = 0
  base = await nasluchuj(server)
})
afterAll(() => {
  server.close()
  atrapy.close()
})
beforeEach(() => {
  g = new TestGame()
  adres = `ola.nr${++skrzynki}@example.com`
  atrapy.psuj = null
  atrapy.poczta = true
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
})
afterEach(() => vi.restoreAllMocks())

/** Przeglądarka: klucz, adres w sieci i nic więcej */
class Urzadzenie {
  readonly key = randomBytes(20).toString('hex')
  readonly place = `10.${[...randomBytes(3)].join('.')}`

  get player(): Player | undefined {
    return g.world.players.get(g.world.playersByKey.get(keyHash(this.key)) ?? -1)
  }

  play(name = 'Ola'): Player {
    const p = g.game.join(keyHash(this.key), {name, look: null})
    g.game.enter(p)
    return p
  }

  async ask(path: string, said?: object): Promise<{status: number; data: any}> {
    const answer = await fetch(`${base}/api/konto${path}`, {
      method: said ? 'POST' : 'GET',
      headers: {authorization: `Bearer ${this.key}`, 'x-real-ip': this.place, 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/140'},
      redirect: 'manual',
      ...(said && {body: JSON.stringify(said)})
    })
    return {status: answer.status, data: await answer.json()}
  }

  async mail(to: string): Promise<Wynik> {
    expect((await this.ask('/mail', {mail: to, lang: 'pl'})).status).toBe(200)
    return (await this.ask('/kod', {kod: atrapy.kod(to.trim().toLowerCase())})).data as Wynik
  }

  /** Nowe konto albo nowe hasło: dla serwera to jedno i to samo */
  async mailHaslem(to: string, haslo: string): Promise<Wynik> {
    expect((await this.ask('/mail', {mail: to, haslo, lang: 'pl'})).status).toBe(200)
    return (await this.ask('/kod', {kod: atrapy.kod(to)})).data as Wynik
  }

  haslem(mail: string, haslo: string): Promise<{status: number; data: any}> {
    return this.ask('/haslo', {mail, haslo})
  }

  /** Do dostawcy i z powrotem; oddaje bilet, z którym wróciła przeglądarka */
  async ticket(who: 'google' | 'facebook', osoba = atrapy.osoba): Promise<string> {
    const {url} = (await this.ask(`/${who}`, {lang: 'pl'})).data as {url: string}
    const back = new URL(atrapy.zgoda(url, osoba))
    const answer = await fetch(`${base}${back.pathname}${back.search}`, {redirect: 'manual'})
    expect(answer.status).toBe(302)
    return new URL(answer.headers.get('location')!).hash.slice('#bilet='.length)
  }

  async through(who: 'google' | 'facebook', osoba = atrapy.osoba): Promise<Wynik> {
    return (await this.ask('/bilet', {bilet: await this.ticket(who, osoba)})).data as Wynik
  }
}

/** Postać, której wolno się już łączyć */
const grown = (p: Player): Player => Object.assign(p, {level: 5, xp: 900, grane: 3600, goal: 3})
const google = (sub: string, email?: string, more: object = {}): {sub: string} => ({
  sub,
  ...(email && {email, email_verified: true}),
  ...more
})

describe('konto', () => {
  it('zakłada się kodem z listu, a drugie urządzenie prowadzi tę samą postać', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const p = phone.play()
    expect(await phone.mail(adres)).toEqual({stan: 'gotowe', zmiana: false})
    expect(accountOf(g.game, p)).toEqual({mail: adres.replace(/^(.).*(.)@/, '$1•••$2@'), ways: ['mail'], bezReklam: false})
    expect(await desk.mail(` ${adres.toUpperCase()}`)).toEqual({stan: 'gotowe', zmiana: true})
    expect(desk.play()).toBe(p)
    expect(phone.player).toBe(p)
    expect(g.world.konta.size).toBe(1)

    const {data} = await desk.ask('')
    expect(data.urzadzenia).toMatchObject([{name: 'Chrome, Windows', tu: true}, {tu: false}])
    expect(JSON.stringify(data)).not.toContain(keyHash(phone.key))
  })

  it('przeżywa restart serwera i nową mapę', async () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    const phone = new Urzadzenie()
    const p = phone.play()
    await phone.mail(adres)
    g.world.save()
    g = new TestGame(store)
    expect(phone.player?.id).toBe(p.id)
    expect(accountOf(g.game, phone.player!)?.ways).toEqual(['mail'])

    store.startOver([], 9)
    g = new TestGame(store)
    expect(g.world.konta.size).toBe(1)
    // Postaci już nie ma, więc konto bierze tę, która się na nie zaloguje
    const fresh = phone.play('Nowa')
    expect(await phone.mail(adres)).toEqual({stan: 'gotowe', zmiana: false})
    expect(accountWith(g.world, fresh)?.ways).toEqual([{kind: 'mail', id: adres}])
    expect(g.world.konta.size).toBe(1)
  })

  it('wylogowane urządzenie zaczyna jako nowa osoba, a reszta gra dalej', async () => {
    const [phone, desk, third] = [new Urzadzenie(), new Urzadzenie(), new Urzadzenie()]
    const p = phone.play()
    for (const one of [phone, desk, third]) await one.mail(adres)
    const kick = vi.fn()
    g.game.out.kick = kick

    await desk.ask('/wyloguj', {co: 'tu'})
    expect(kick).toHaveBeenCalledWith(p.id, keyHash(desk.key))
    expect(desk.player).toBeUndefined()
    expect(desk.play('Ktoś')).not.toBe(p)
    expect((await desk.ask('/wyloguj', {co: 'inne'})).status).toBe(409)

    const {data} = await phone.ask('/wyloguj', {co: 'inne'})
    expect(data.urzadzenia).toHaveLength(1)
    expect(third.player).toBeUndefined()
    expect(phone.player).toBe(p)
  })

  it('bez postaci na urządzeniu czeka, aż ktoś wejdzie do gry', async () => {
    const phone = new Urzadzenie()
    expect(await phone.mail('nowa@example.com')).toEqual({stan: 'nieznane'})
    expect(g.world.konta.size).toBe(0)
    const p = phone.play()
    expect((await phone.ask('/dalej', {})).data).toEqual({stan: 'gotowe', zmiana: false})
    expect(accountWith(g.world, p)?.ways).toEqual([{kind: 'mail', id: 'nowa@example.com'}])
  })

  it('łączy sposoby: Google, Facebook i list do jednej postaci', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const p = phone.play()
    await phone.through('google', google('77', 'Ola.Nowak@gmail.com'))
    await phone.through('facebook', {sub: '88'})
    expect(accountOf(g.game, p)?.ways).toEqual(['google', 'mail', 'facebook'])
    // Ten sam potwierdzony adres
    expect(await desk.mail('ola.nowak@gmail.com')).toMatchObject({stan: 'gotowe'})
    expect(desk.player).toBe(p)
    const third = new Urzadzenie()
    expect(await third.through('facebook', {sub: '88'})).toMatchObject({stan: 'gotowe'})
    expect(third.player).toBe(p)
  })

  it('pokazuje każdy sposób z osobna i daje go odpiąć, ale nigdy ostatniego', async () => {
    const phone = new Urzadzenie()
    const p = phone.play()
    await phone.mail(adres)
    // Ktoś na chwilę dorwał telefon i dopisał swój adres: właścicielka musi to zobaczyć i móc cofnąć
    await phone.mail('zly.duch@example.com')
    const {data} = await phone.ask('')
    expect(data.sposoby.map((s: {mail: string}) => s.mail)).toEqual([expect.stringMatching(/^o•••\d@example/), 'z•••h@example.com'])
    expect(JSON.stringify(data)).not.toContain(adres)
    expect((await phone.ask('/odepnij', {sposob: data.sposoby[1].id})).data.sposoby).toHaveLength(1)
    expect(accountWith(g.world, p)?.ways).toEqual([{kind: 'mail', id: adres}])
    expect((await phone.ask('/odepnij', {sposob: data.sposoby[0].id})).status).toBe(409)
    expect((await new Urzadzenie().ask('/odepnij', {sposob: data.sposoby[0].id})).status).toBe(409)
  })

  it('usunięte zabiera ze sobą dane, a cudzy ruch jedzie dalej', async () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const p = phone.play('Oleńka')
    const friend = desk.play('Jan')
    await phone.mail(adres)
    Object.assign(p, {friends: [friend.id], money: 5000, sms: [{with: friend.id, mine: true, text: 'sekret', at: 1}]})
    Object.assign(friend, {friends: [p.id], kompas: p.id, sms: [{with: p.id, mine: false, text: 'sekret', at: 1}]})
    const home = raise(g, p, 'dom', g.world.towns.get(g.world.spawnTown!)!)
    layLine(g, p.id, g.world.spawnTown!, 200, 200, ['drezyna'])
    g.world.note('ryby', {plotka: {name: 'Oleńka', size: 9, by: p.id}, sum: {name: 'Oleńka', size: 200, by: friend.id}})
    g.world.note('wyscigi', {'1-2': {name: 'Oleńka', time: 9, country: 'pl'}})
    g.world.save()

    expect((await phone.ask('/usun', {})).status).toBe(400)
    expect((await phone.ask('/usun', {tak: true})).status).toBe(200)
    expect(phone.player).toBeUndefined()
    expect(friend).toMatchObject({friends: [], sms: [], kompas: null})
    expect(g.world.konta.size).toBe(0)
    expect([...g.world.trains.values()].filter(t => t.owner === p.id)).toEqual([])
    expect(g.world.buildings.has(home.id)).toBe(true)
    // Ziemia czeka na nowego właściciela
    for (const plot of g.world.land.get(p.id)!) expect(g.world.parcel(plot)!.price).toBeGreaterThan(0)
    const disk = JSON.stringify((['gracz', 'konto', 'kopia'] as const).flatMap(kind => store.all(kind)))
    for (const secret of ['Oleńka', adres, 'sekret', keyHash(phone.key)]) expect(disk).not.toContain(secret)
    // Rekord bez numeru rozpoznaje się po imieniu, a imiennik swojego nie traci
    expect(g.world.noted('ryby', {})).toEqual({plotka: {name: 'N. N.', size: 9}, sum: {name: 'Oleńka', size: 200, by: friend.id}})
    expect(g.world.noted('wyscigi', {})).toEqual({'1-2': {name: 'N. N.', time: 9}})
    // Jest nową osobą i świat stoi
    phone.play('Nowa')
    g.run(3)
  })

  it('zna popularne przeglądarki', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1')).toBe('Safari, iPhone')
    expect(deviceName('Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Safari/537.36')).toBe('Chrome, Android')
    expect(deviceName('<script>')).toBe('?')
  })
})

describe('kod postaci', () => {
  it('mówi, czyja to postać, a literówka nie zakłada nowej', async () => {
    const stare = new Urzadzenie()
    const p = grown(stare.play('Dawna Znajoma'))
    const {status, data} = await stare.ask('/postac', {})
    expect(status).toBe(200)
    expect(data).toEqual({name: p.name, look: p.look, country: '', level: 5})
    const ile = g.world.players.size
    const pudlo = await new Urzadzenie().ask('/postac', {})
    expect(pudlo.status).toBe(404)
    expect(pudlo.data.error).toBe('Nie ma postaci z takim kodem. Sprawdź, czy jest cały.')
    expect(g.world.players.size).toBe(ile)
  })

  it('nie da się zgadywać bez końca', async () => {
    const obcy = new Urzadzenie()
    for (let i = 0; i < 30; i++) expect((await obcy.ask('/postac', {})).status).toBe(404)
    expect((await obcy.ask('/postac', {})).status).toBe(429)
  })
})

describe('ktoś chce wejść na cudze konto', () => {
  let ola: Urzadzenie
  let zly: Urzadzenie
  beforeEach(async () => {
    ola = new Urzadzenie()
    zly = new Urzadzenie()
    ola.play()
    zly.play('Zły')
    await ola.mail(adres)
  })

  it('nie zgadnie kodu i nie dowie się, czy konto istnieje', async () => {
    const known = await zly.ask('/mail', {mail: adres})
    const unknown = await zly.ask('/mail', {mail: 'nikt@example.com'})
    expect([known.status, Object.keys(known.data)]).toEqual([unknown.status, Object.keys(unknown.data)])

    await zly.ask('/mail', {mail: adres})
    const code = atrapy.kod(adres)
    const wrong = code === '000000' ? '111111' : '000000'
    for (let i = 0; i < 4; i++) expect((await zly.ask('/kod', {kod: wrong})).status).toBe(400)
    expect((await zly.ask('/kod', {kod: wrong})).status).toBe(410)
    // Piąte pudło kasuje kod, więc nawet dobry już nie działa
    expect((await zly.ask('/kod', {kod: code})).status).toBe(410)
    for (const kod of [undefined, null, 5, '', {}, [code]]) expect((await zly.ask('/kod', {kod})).status).toBeGreaterThan(399)
  })

  it('kod działa raz, dziesięć minut i tylko tam, gdzie o niego poproszono', async () => {
    const other = new Urzadzenie()
    await ola.ask('/mail', {mail: adres})
    expect((await zly.ask('/kod', {kod: atrapy.kod(adres)})).status).toBe(410)
    expect((await ola.ask('/kod', {kod: atrapy.kod(adres)})).status).toBe(200)
    expect((await ola.ask('/kod', {kod: atrapy.kod(adres)})).status).toBe(410)

    await other.ask('/mail', {mail: adres})
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + 10 * 60_000 + 1)
    expect((await other.ask('/kod', {kod: atrapy.kod(adres)})).status).toBe(410)
  })

  it('nie zasypie skrzynki listami', async () => {
    const before = atrapy.listy.length
    const answers = []
    for (let i = 0; i < 10; i++) {
      const next = Object.assign(new Urzadzenie(), {place: zly.place})
      answers.push((await next.ask('/mail', {mail: 'inna@example.com'})).status)
    }
    expect(answers.filter(s => s === 200)).toHaveLength(8)
    expect(answers.at(-1)).toBe(429)
    expect(atrapy.listy.length - before).toBe(8)
    // Z innego miejsca właścicielka dalej się zaloguje
    expect((await ola.ask('/mail', {mail: 'inna@example.com'})).status).toBe(200)
  })

  it('podesłany powrót z Google nikogo nie loguje', async () => {
    const who = google('5', 'ola@gmail.com')
    await ola.through('google', who)
    // Zły wysyła Oli swoje wyjście do Google, Ola klika i wraca z biletem
    const ticket = await zly.ticket('google', who)
    expect((await ola.ask('/bilet', {bilet: ticket})).status).toBe(403)
    // A Zły, nawet gdyby go podejrzał, ma już tylko zużyty papier
    expect((await zly.ask('/bilet', {bilet: ticket})).status).toBe(410)

    // W drugą stronę: Zły chce, żeby Ola grała na jego koncie i tam trzymała majątek
    const his = await zly.ticket('google', google('6'))
    expect((await ola.ask('/bilet', {bilet: his})).status).toBe(403)
    expect(accountWith(g.world, ola.player!)?.ways).not.toContainEqual({kind: 'google', id: '6'})
  })

  it('powrót działa raz, a klucza urządzenia nie ma w żadnym adresie', async () => {
    const {url} = (await zly.ask('/google', {lang: 'en'})).data as {url: string}
    expect(url).not.toContain(zly.key)
    expect(url).not.toContain(keyHash(zly.key))
    const back = new URL(atrapy.zgoda(url))
    const go = async (): Promise<string> => {
      const answer = await fetch(`${base}${back.pathname}${back.search}`, {redirect: 'manual'})
      expect(answer.headers.get('cache-control')).toBe('no-store')
      return answer.headers.get('location')!
    }
    const first = await go()
    expect(first).toMatch(new RegExp(`${addressOf('gra', 'en')}#bilet=[\\w-]{20,}$`))
    expect(await go()).toMatch(/#bilet=nic$/)
    expect((await zly.ask('/bilet', {bilet: first.split('=')[1]})).status).toBe(200)
    expect((await zly.ask('/bilet', {bilet: first.split('=')[1]})).status).toBe(410)
  })

  it('niepotwierdzony albo cudzy adres z Google nie łączy kont', async () => {
    const theirs = ola.player!
    for (const [i, osoba] of [
      {sub: '20', email: adres, email_verified: false},
      // Potwierdzony, ale skrzynki nie prowadzi Google: mogła dawno zmienić właściciela
      {sub: '21', email: adres, email_verified: true},
      {sub: '22', email: adres}
    ].entries()) {
      const one = new Urzadzenie()
      const p = one.play(`Zły ${i}`)
      expect(await one.through('google', osoba)).toEqual({stan: 'gotowe', zmiana: false})
      expect(one.player).toBe(p)
      expect(one.player).not.toBe(theirs)
      expect(accountOf(g.game, p)).toMatchObject({mail: null, ways: ['google']})
    }
  })

  it('podrobiony token od Google nie przechodzi', async () => {
    const now = Math.floor(Date.now() / 1000)
    const good = {iss: 'https://accounts.google.com', aud: 'proba', sub: '5', iat: now, exp: now + 60, nonce: 'n'}
    forgetKeys()
    expect((await readToken(token(good), 'n')).sub).toBe('5')
    const other = generateKeyPairSync('rsa', {modulusLength: 2048}).privateKey
    const [head, , sign] = token(good).split('.')
    const forged = Buffer.from(JSON.stringify({...good, sub: '6'})).toString('base64url')
    const bad: [string, string][] = [
      ['inny klucz', token(good, undefined, other)],
      ['bez podpisu', token(good, {alg: 'none', kid: 'klucz-1'})],
      ['HS256', token(good, {alg: 'HS256', kid: 'klucz-1'})],
      ['nieznany numer klucza', token(good, {alg: 'RS256', kid: 'inny'})],
      ['podmieniona treść', `${head}.${forged}.${sign}`],
      ['wystawca', token({...good, iss: 'https://accounts.google.com.zly.pl'})],
      ['dla kogo', token({...good, aud: 'inna-gra'})],
      ['dla kogo wystawiony', token({...good, azp: 'inna-gra'})],
      ['po terminie', token({...good, exp: now - 3600})],
      ['z przyszłości', token({...good, iat: now + 3600})],
      ['inne logowanie', token({...good, nonce: 'x'})],
      ['bez nonce', token({...good, nonce: undefined})],
      ['bez osoby', token({...good, sub: ''})],
      ['śmieci', 'a.b.c'],
      ['nic', '']
    ]
    for (const [what, text] of bad) await expect(readToken(text, 'n'), what).rejects.toThrow()
    // I cała droga: popsuty token kończy się komunikatem, a nie logowaniem
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    atrapy.psuj = claims => ({...claims, aud: 'inna-gra'})
    expect(await zly.ticket('google')).toBe('blad')
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/@|eyJ/)
  })

  it('bez klucza, z cudzym adresem i ze śmieciami nic nie zrobi', async () => {
    expect((await fetch(`${base}/api/konto`)).status).toBe(401)
    for (const path of ['/wybor', '/dalej']) expect((await zly.ask(path, {co: 'polacz'})).status).toBe(410)
    for (const mail of [
      '',
      'a',
      'a@b',
      'a b@c.pl',
      'a@b.pl\nbcc: c@d.pl',
      'a@b.pl,c@d.pl',
      '<a@b.pl>',
      `${'a'.repeat(65)}@b.pl`,
      'ola@еxample.com',
      5,
      null
    ])
      expect((await zly.ask('/mail', {mail})).status, String(mail)).toBe(400)
    const raw = await fetch(`${base}/api/konto/mail`, {method: 'POST', headers: {authorization: `Bearer ${zly.key}`}, body: '[['})
    expect(raw.status).toBe(400)
    expect((await zly.ask('/wyloguj', {co: accountWith(g.world, ola.player!)!.devices[0]!.key.slice(0, 12)})).status).toBe(409)
    expect(accountWith(g.world, ola.player!)!.devices).toHaveLength(1)
  })

  it('awaria poczty nie zostawia adresu w dzienniku', async () => {
    atrapy.poczta = false
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect((await ola.ask('/mail', {mail: adres})).status).toBe(502)
    expect(JSON.stringify(log.mock.calls)).toContain('daily_quota_exceeded')
    expect(JSON.stringify(log.mock.calls)).not.toContain('@')
  })

  it('bez kluczy w otoczeniu sposobu po prostu nie ma', async () => {
    const {googleId, resend} = KLUCZE
    Object.assign(KLUCZE, {googleId: null, resend: null})
    expect((await zly.ask('/google', {})).status).toBe(404)
    expect((await zly.ask('/mail', {mail: adres})).status).toBe(404)
    expect(await (await fetch(`${base}/api/uslugi`)).json()).toMatchObject({google: false, mail: false, facebook: true})
    Object.assign(KLUCZE, {googleId, resend})
  })
})

// --- Hasła ---

describe('hasło', () => {
  const HASLO = 'pociąg do Kłodzka'
  const NOWE = 'dwa semafory i kawa'
  const ZLE = 'E-mail albo hasło się nie zgadza. Możesz też wejść kodem z listu.'
  const konto = (p: Player): Account => accountWith(g.world, p)!

  it('zakłada konto dopiero po kodzie z listu, a potem wpuszcza bez czekania na list', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const p = phone.play()
    expect((await phone.ask('/mail', {mail: adres, haslo: HASLO, lang: 'pl'})).status).toBe(200)
    // Sama prośba niczego nie zajmuje: ktoś inny może założyć konto na swój adres, choćby wpisał go tu wcześniej obcy
    expect(g.world.konta.size).toBe(0)
    expect((await desk.haslem(adres, HASLO)).status).toBe(403)
    expect((await phone.ask('/kod', {kod: atrapy.kod(adres)})).data).toEqual({stan: 'gotowe', zmiana: false})
    expect((await phone.ask('')).data).toMatchObject({haslo: true, sposoby: [{kind: 'mail'}]})

    const listow = atrapy.listy.length
    expect((await desk.haslem(` ${adres.toUpperCase()}`, HASLO)).data).toEqual({stan: 'gotowe', zmiana: true})
    expect(atrapy.listy.length).toBe(listow)
    expect(desk.player).toBe(p)
    expect(phone.player).toBe(p)
    expect(g.world.konta.size).toBe(1)
  })

  it('list mówi, że kod ustawi hasło, ale samego hasła w nim nie ma', async () => {
    const phone = new Urzadzenie()
    phone.play()
    await phone.mailHaslem(adres, HASLO)
    const zHaslem = atrapy.listy.at(-1)!
    await phone.ask('/mail', {mail: adres, lang: 'pl'})
    const zwykly = atrapy.listy.at(-1)!
    for (const part of ['html', 'text'] as const) {
      expect(zHaslem[part]).toContain('ustawi też hasło')
      expect(zwykly[part]).not.toContain('hasło')
    }
    expect(JSON.stringify(zHaslem)).not.toContain(HASLO)
  })

  it('zły i przeterminowany kod nie zakładają konta ani nie ustawiają hasła', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    phone.play()
    desk.play('Inna')
    await phone.ask('/mail', {mail: adres, haslo: HASLO})
    const kod = atrapy.kod(adres)
    expect((await phone.ask('/kod', {kod: kod === '000000' ? '111111' : '000000'})).status).toBe(400)
    // Kod z cudzego urządzenia też nie
    expect((await desk.ask('/kod', {kod})).status).toBe(410)
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + 10 * 60_000 + 1)
    expect((await phone.ask('/kod', {kod})).status).toBe(410)
    vi.restoreAllMocks()
    expect(g.world.konta.size).toBe(0)
    expect((await desk.haslem(adres, HASLO)).status).toBe(403)
  })

  it('zakładanie konta na zajęty adres niczego nie zdradza i nie robi drugiego konta', async () => {
    const [ola, zly] = [new Urzadzenie(), new Urzadzenie()]
    const p = grown(ola.play())
    await ola.mailHaslem(adres, HASLO)
    const known = await zly.ask('/mail', {mail: adres, haslo: 'hasło podłożone'})
    const unknown = await zly.ask('/mail', {mail: `inny.${adres}`, haslo: 'hasło podłożone'})
    expect([known.status, Object.keys(known.data)]).toEqual([unknown.status, Object.keys(unknown.data)])
    // Bez kodu stare hasło działa dalej, a podłożone nie
    expect((await new Urzadzenie().haslem(adres, 'hasło podłożone')).status).toBe(403)
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)

    // Właścicielka, która zapomniała, że ma już konto, trafia do swojej postaci
    const desk = new Urzadzenie()
    expect(await desk.mailHaslem(adres, NOWE)).toMatchObject({stan: 'gotowe'})
    expect(desk.player).toBe(p)
    expect(g.world.konta.size).toBe(1)
  })

  it('złe hasło, nieznany adres i konto bez hasła dostają tę samą odpowiedź', async () => {
    const [ola, jan, zly] = [new Urzadzenie(), new Urzadzenie(), new Urzadzenie()]
    ola.play()
    jan.play('Jan')
    await ola.mailHaslem(adres, HASLO)
    await jan.mail(`jan.${adres}`)
    const answers = []
    for (const mail of [adres, `nikt.${adres}`, `jan.${adres}`]) answers.push(await zly.haslem(mail, 'zupełnie co innego'))
    for (const one of answers) expect(one).toEqual({status: 403, data: {error: ZLE}})
    for (const said of [{}, {mail: adres}, {mail: adres, haslo: 5}, {mail: 'a@b', haslo: HASLO}])
      expect((await zly.ask('/haslo', said)).status).toBe(400)
  })

  it('nieznany adres liczy się tak samo długo jak znany', async () => {
    KOSZT.log = 14
    const znane = await zaszyfruj(HASLO)
    const czas = async (zapisane?: string): Promise<number> => {
      const proby = []
      for (let i = 0; i < 4; i++) {
        const od = performance.now()
        expect(await pasuje('zupełnie co innego', zapisane)).toBe(false)
        proby.push(performance.now() - od)
      }
      return Math.min(...proby)
    }
    const [jest, niema, zepsute] = [await czas(znane), await czas(), await czas('scrypt:śmieci')]
    KOSZT.log = TANIO
    for (const ms of [niema, zepsute]) expect(ms / jest).toBeGreaterThan(0.4)
  })

  it('po pięciu pomyłkach każe czekać coraz dłużej, ale tylko tam, skąd są, a kod z listu działa', async () => {
    const [ola, zly] = [new Urzadzenie(), new Urzadzenie()]
    const p = ola.play()
    await ola.mailHaslem(adres, HASLO)
    for (const mail of [adres, `nikt.${adres}`]) {
      // Wszystkie naraz, bo jedna po drugiej to za łatwe
      const razem = await Promise.all(Array.from({length: 12}, () => zly.haslem(mail, 'zgaduję sobie')))
      expect(razem.filter(a => a.status === 403)).toHaveLength(5)
      const [stop] = razem.filter(a => a.status === 429)
      expect(stop!.data.error).toEqual({t: 'Za dużo pomyłek. Spróbuj za {n} s albo wejdź kodem z listu.', p: {n: 15}})
    }
    // Nawet dobre hasło musi teraz odczekać, ale właścicielka u siebie i kod z listu nie
    expect((await zly.haslem(adres, HASLO)).status).toBe(429)
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)
    expect(await zly.mail(adres)).toMatchObject({stan: 'gotowe'})
    expect(zly.player).toBe(p)

    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + 16_000)
    expect((await zly.haslem(adres, 'dalej zgaduję')).status).toBe(403)
    expect((await zly.haslem(adres, HASLO)).data.error.p).toEqual({n: 30})
    vi.spyOn(Date, 'now').mockReturnValue(now + 50_000)
    expect((await zly.haslem(adres, HASLO)).status).toBe(200)
    // Po udanym wejściu pomyłki się nie pamiętają
    expect((await zly.haslem(adres, 'palec się omsknął')).status).toBe(403)
    expect((await zly.haslem(adres, HASLO)).status).toBe(200)
  })

  it('zgadywanie z wielu miejsc zwalnia wszystkich obcych, ale nie dom właścicielki', async () => {
    const ola = new Urzadzenie()
    ola.play()
    await ola.mailHaslem(adres, HASLO)
    for (let i = 0; i < 30; i++) expect((await new Urzadzenie().haslem(adres, 'zgaduję sobie')).status).toBe(403)
    const stop = await new Urzadzenie().haslem(adres, HASLO)
    expect([stop.status, stop.data.error.p]).toEqual([429, {n: 5}])
    // Ten sam dom, nowa przeglądarka
    const laptop = Object.assign(new Urzadzenie(), {place: ola.place})
    expect((await laptop.haslem(adres, HASLO)).status).toBe(200)
  })

  it('z jednego miejsca nie da się próbować jednego hasła na wszystkich adresach', async () => {
    const zly = new Urzadzenie()
    const answers = []
    for (let i = 0; i < 62; i++) answers.push((await zly.haslem(`ktos${i}.${adres}`, HASLO)).status)
    expect(answers.filter(s => s === 403)).toHaveLength(60)
    expect(answers.slice(60)).toEqual([429, 429])
    // Kody mają własny licznik
    zly.play('Zły')
    expect(await zly.mail(`zly.${adres}`)).toMatchObject({stan: 'gotowe'})
  })

  it('czekanie rośnie, ma górną granicę i mija samo', () => {
    const z = new Zwloka(3, 1000, 5000)
    const po = (ile: number): number => {
      for (let i = 0; i < ile; i++) z.bierz('ala', 0)
      return z.ile('ala', 0)
    }
    expect([po(2), po(1), po(1), po(1), po(1), po(2000)]).toEqual([0, 1000, 2000, 4000, 5000, 5000])
    expect([z.ile('ala', 4999), z.ile('ala', 5000), z.ile('ola', 0)]).toEqual([1, 0, 0])
    // Po dniu spokoju liczy się od nowa
    z.bierz('ala', 24 * 60 * 60_000)
    expect(z.ile('ala', 24 * 60 * 60_000)).toBe(0)
  })

  it('nowe hasło z listu wyrzuca inne urządzenia, a to zostaje', async () => {
    const [phone, desk, third] = [new Urzadzenie(), new Urzadzenie(), new Urzadzenie()]
    const p = grown(phone.play())
    await phone.mailHaslem(adres, HASLO)
    await desk.haslem(adres, HASLO)
    const kick = vi.fn()
    g.game.out.kick = kick
    expect(await third.mailHaslem(adres, NOWE)).toEqual({stan: 'gotowe', zmiana: true, inne: 2})
    expect([phone.player, desk.player, third.player]).toEqual([undefined, undefined, p])
    expect(kick.mock.calls).toEqual(expect.arrayContaining([phone, desk].map(d => [p.id, keyHash(d.key)])))
    expect(konto(p).devices).toHaveLength(1)
    expect((await desk.haslem(adres, HASLO)).status).toBe(403)
    expect((await desk.haslem(adres, NOWE)).status).toBe(200)
  })

  it('wybór postaci zaczęty starym hasłem przepada razem z nim', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    grown(phone.play('Stara'))
    await phone.mailHaslem(adres, HASLO)
    grown(desk.play('Nowa'))
    expect((await desk.haslem(adres, HASLO)).data).toMatchObject({stan: 'wybor', konto: {name: 'Stara'}, tu: {name: 'Nowa'}})
    await phone.ask('/nowehaslo', {stare: HASLO, nowe: NOWE})
    for (const path of ['/wybor', '/dalej']) expect((await desk.ask(path, {co: 'konto'})).status).toBe(410)
    expect(desk.player?.name).toBe('Nowa')
  })

  it('przy dwóch postaciach hasło czeka na decyzję, a łączenie go nie gubi', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const to = grown(phone.play('Stara'))
    await phone.mail(adres)
    grown(desk.play('Nowa'))
    expect(await desk.mailHaslem(adres, HASLO)).toMatchObject({stan: 'wybor'})
    expect(konto(to).haslo).toBeUndefined()
    expect((await desk.ask('/wybor', {co: 'polacz'})).data).toEqual({stan: 'gotowe', zmiana: true})
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)
    // Pierwsze hasło nikogo nie wyrzuca
    expect([phone.player, desk.player]).toEqual([to, to])
  })

  it('z dwóch kont zostaje hasło tego, które je ma, a w kopii sprzed łączenia nie ma żadnego', async () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const to = grown(phone.play('Telefon'))
    grown(desk.play('Komputer'))
    await phone.through('facebook', {sub: '301'})
    await desk.mailHaslem(adres, HASLO)
    await desk.through('facebook', {sub: '301'})
    await desk.ask('/wybor', {co: 'polacz'})
    expect(desk.player).toBe(to)
    g.world.save()
    expect(store.all('kopia')).toHaveLength(1)
    expect(JSON.stringify(store.all('kopia'))).not.toContain('scrypt')
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)
  })

  it('bez postaci na urządzeniu czeka, aż ktoś wejdzie do gry', async () => {
    const phone = new Urzadzenie()
    expect(await phone.mailHaslem(adres, HASLO)).toEqual({stan: 'nieznane'})
    expect(g.world.konta.size).toBe(0)
    phone.play()
    expect((await phone.ask('/dalej', {})).data).toEqual({stan: 'gotowe', zmiana: false})
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)
  })

  it('konto z Google ustawia hasło w panelu, a zmienia je tylko ten, kto zna obecne', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const mail = `ola${skrzynki}@gmail.com`
    const p = phone.play()
    await phone.through('google', google('401', mail))
    await desk.through('google', google('401', mail))
    expect((await phone.ask('')).data.haslo).toBe(false)
    const first = await phone.ask('/nowehaslo', {nowe: HASLO})
    expect(first.data).toMatchObject({haslo: true, inne: 0})
    expect(desk.player).toBe(p)
    expect((await new Urzadzenie().haslem(mail, HASLO)).status).toBe(200)

    for (const stare of ['nie to', '']) expect((await phone.ask('/nowehaslo', {stare, nowe: NOWE})).status).toBe(403)
    expect((await phone.ask('/nowehaslo', {nowe: NOWE})).status).toBe(400)
    const second = await phone.ask('/nowehaslo', {stare: HASLO, nowe: NOWE})
    expect(second.data).toMatchObject({haslo: true, inne: 2, urzadzenia: [{tu: true}]})
    expect([phone.player, desk.player]).toEqual([p, undefined])
    expect((await desk.haslem(mail, HASLO)).status).toBe(403)
    expect((await desk.haslem(mail, NOWE)).status).toBe(200)
    // Google dalej działa
    expect(await new Urzadzenie().through('google', google('401', mail))).toMatchObject({stan: 'gotowe'})
  })

  it('bez adresu e-mail nie ma hasła: ani na koncie z Facebooka, ani po odpięciu adresu', async () => {
    const [phone, guest] = [new Urzadzenie(), new Urzadzenie()]
    const p = phone.play()
    guest.play('Gość')
    expect((await guest.ask('/nowehaslo', {nowe: HASLO})).status).toBe(409)
    await phone.through('facebook', {sub: '501'})
    expect((await phone.ask('/nowehaslo', {nowe: HASLO})).status).toBe(409)
    await phone.mail(adres)
    expect((await phone.ask('/nowehaslo', {nowe: HASLO})).status).toBe(200)
    const {sposoby} = (await phone.ask('')).data
    await phone.ask('/odepnij', {sposob: sposoby.find((s: {kind: string}) => s.kind === 'mail').id})
    expect(konto(p)).not.toHaveProperty('haslo')
    expect((await phone.ask('')).data.haslo).toBe(false)
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(403)
  })

  it('stary zapis bez hasła działa bez zmian, a nowy przeżywa restart i nową mapę', async () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    const phone = new Urzadzenie()
    const p = phone.play()
    await phone.mail(adres)
    g.world.save()
    expect(store.all<Account>('konto')[0]).not.toHaveProperty('haslo')
    g = new TestGame(store)
    expect((await phone.ask('')).data).toMatchObject({haslo: false, sposoby: [{kind: 'mail'}]})
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(403)
    expect(await new Urzadzenie().mail(adres)).toMatchObject({stan: 'gotowe'})

    await phone.ask('/nowehaslo', {nowe: HASLO})
    g.world.save()
    g = new TestGame(store)
    const desk = new Urzadzenie()
    await desk.haslem(adres, HASLO)
    expect(desk.player?.id).toBe(p.id)

    store.startOver([], 9)
    g = new TestGame(store)
    const fresh = phone.play('Nowa')
    expect((await phone.haslem(adres, HASLO)).data).toEqual({stan: 'gotowe', zmiana: false})
    expect(konto(fresh).haslo).toMatch(/^scrypt:/)
  })

  it('usunięte konto zabiera ze sobą także skrót hasła', async () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    const phone = new Urzadzenie()
    phone.play()
    await phone.mailHaslem(adres, HASLO)
    g.world.save()
    expect(JSON.stringify(store.all('konto'))).toContain('scrypt:')
    await phone.ask('/usun', {tak: true})
    expect(JSON.stringify((['gracz', 'konto', 'kopia'] as const).flatMap(kind => store.all(kind)))).not.toContain('scrypt:')
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(403)
  })

  it('samo hasło ani jego skrót nie wychodzą z serwera i nie trafiają do dziennika', async () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const phone = new Urzadzenie()
    const p = phone.play()
    const said = [
      await phone.ask('/mail', {mail: adres, haslo: HASLO}),
      await phone.ask('/kod', {kod: atrapy.kod(adres)}),
      await phone.haslem(adres, HASLO),
      await phone.haslem(adres, 'zupełnie co innego'),
      await phone.ask('/nowehaslo', {stare: HASLO, nowe: NOWE}),
      await phone.ask('')
    ]
    atrapy.poczta = false
    said.push(await phone.ask('/mail', {mail: adres, haslo: HASLO}))
    await fetch(`${base}/api/konto/haslo`, {method: 'POST', headers: {authorization: `Bearer ${phone.key}`}, body: HASLO})
    await fetch(`${base}/api/konto/haslo`, {
      method: 'POST',
      headers: {authorization: `Bearer ${phone.key}`},
      body: JSON.stringify({haslo: HASLO.repeat(900)})
    })
    g.world.save()
    const out = JSON.stringify([said, log.mock.calls, accountOf(g.game, p), g.game.meOf(p)])
    for (const secret of [HASLO, NOWE, 'scrypt']) expect(out).not.toContain(secret)
    for (const secret of [HASLO, NOWE]) expect(JSON.stringify(store.all('konto'))).not.toContain(secret)
  })

  it('odrzuca krótkie, za długie, najpopularniejsze i równe adresowi, a całą resztę bierze', async () => {
    const mail = ['ola.nowak@example.com']
    const zle = ['', 'siedem7', 'a'.repeat(129), 'qwerty123', 'Zaq12wsx', 'HASLO123', '********', 'ola.nowak', 'Ola.Nowak@example.com']
    for (const one of zle) expect(slabe(one, mail), one).toEqual(expect.any(String))
    const dobre = ['bez cyfr i symboli', ' spacje też ', '🚂🚃🚃🚃🚃🚃🚃🚃', 'żżżabcde', 'x'.repeat(64) + 'y'.repeat(64)]
    for (const one of dobre) expect(slabe(one, mail), one).toBeNull()

    const phone = new Urzadzenie()
    phone.play()
    const listow = atrapy.listy.length
    // Odrzucone hasło nie wysyła listu i nie zjada limitu listów
    for (let i = 0; i < 20; i++) expect((await phone.ask('/mail', {mail: adres, haslo: 'qwerty123'})).status).toBe(400)
    expect(atrapy.listy.length).toBe(listow)
    await phone.mailHaslem(adres, HASLO)
    expect((await phone.ask('/nowehaslo', {stare: HASLO, nowe: adres})).status).toBe(400)
  })

  it('pamięta koszt przy skrócie, więc podniesiony działa od najbliższego logowania', async () => {
    const phone = new Urzadzenie()
    const p = phone.play()
    await phone.mailHaslem(adres, HASLO)
    const stary = konto(p).haslo!
    expect([stary.length < 100, przestarzaly(stary)]).toEqual([true, false])
    KOSZT.log = TANIO + 1
    expect(przestarzaly(stary)).toBe(true)
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)
    const nowy = konto(p).haslo!
    KOSZT.log = TANIO
    expect(nowy).not.toBe(stary)
    expect(nowy).toMatch(new RegExp(`^scrypt:${TANIO + 1}:`))
    expect((await new Urzadzenie().haslem(adres, HASLO)).status).toBe(200)
    // Osobna sól: to samo hasło za każdym razem wygląda inaczej. Litera złożona z dwóch znaków to dalej ta sama litera.
    expect(await zaszyfruj(HASLO)).not.toBe(await zaszyfruj(HASLO))
    expect(await pasuje(HASLO.normalize('NFD'), nowy)).toBe(true)
  })

  it('bez poczty nie ma haseł, bo nie byłoby jak ich odzyskać', async () => {
    const phone = new Urzadzenie()
    phone.play()
    await phone.mailHaslem(adres, HASLO)
    const {resend} = KLUCZE
    Object.assign(KLUCZE, {resend: null})
    expect((await phone.haslem(adres, HASLO)).status).toBe(404)
    expect((await phone.ask('/nowehaslo', {stare: HASLO, nowe: NOWE})).status).toBe(404)
    Object.assign(KLUCZE, {resend})
  })
})

// --- Łączenie postaci ---

describe('dwie postacie', () => {
  /** Dwa urządzenia: na pierwszym konto, na drugim gość, który właśnie udowodnił, że to ta sama osoba */
  async function pair(): Promise<{phone: Urzadzenie; desk: Urzadzenie; to: Player; from: Player; wybor: Wybor}> {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const to = grown(phone.play('Stara'))
    await phone.mail(adres)
    const from = grown(desk.play('Nowa'))
    const wybor = (await desk.mail(adres)) as Wybor
    return {phone, desk, to, from, wybor}
  }

  it('pokazuje obie i zapowiada dokładnie to, co potem wychodzi', async () => {
    const {desk, to, from, wybor} = await pair()
    expect(wybor).toMatchObject({stan: 'wybor', czemu: null, dwaKonta: false, konto: {name: 'Stara'}, tu: {name: 'Nowa'}})
    // Samo pokazanie niczego nie zmienia
    expect(desk.player).toBe(from)
    Object.assign(from, {money: 5000, level: 7, xp: 2000})
    const again = (await desk.ask('/dalej', {})).data as Wybor
    expect((await desk.ask('/wybor', {co: 'polacz', twarz: 'tu'})).data).toEqual({stan: 'gotowe', zmiana: true})
    expect(desk.player).toBe(to)
    expect(g.world.players.has(from.id)).toBe(false)
    expect(cardOf(g.game, to)).toEqual({...again.razem, name: 'Nowa', look: from.look})
    // Decyzja działa raz
    expect((await desk.ask('/wybor', {co: 'polacz'})).status).toBe(410)
  })

  it('pusty gość nie musi niczego wybierać', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const p = grown(phone.play())
    await phone.mail(adres)
    const guest = desk.play('Przelotem')
    expect(await desk.mail(adres)).toEqual({stan: 'gotowe', zmiana: true})
    expect(desk.player).toBe(p)
    expect(g.world.players.has(guest.id)).toBe(false)
  })

  it('można zostać przy tej z konta: druga stoi dalej w świecie, tylko nikt do niej nie wejdzie', async () => {
    const {desk, to, from} = await pair()
    g.world.zakupy.set(900, {
      id: 900,
      player: from.id,
      product: 'bez-reklam',
      status: 'zaplacone',
      session: '',
      amount: 1,
      currency: 'pln',
      at: 1
    } as never)
    await desk.ask('/wybor', {co: 'konto'})
    expect(desk.player).toBe(to)
    expect(g.world.players.get(from.id)).toBe(from)
    expect(from.key).toBe(`stara-${from.id}`)
    // Zapłacone prawdziwymi pieniędzmi idzie za człowiekiem
    expect(g.world.zakupy.get(900)!.player).toBe(to.id)
  })

  it('można zostać przy tej stąd: konto prowadzi do niej ze wszystkich urządzeń', async () => {
    const {phone, desk, to, from} = await pair()
    await desk.ask('/wybor', {co: 'tu'})
    expect([phone.player, desk.player]).toEqual([from, from])
    expect(accountOf(g.game, from)?.ways).toEqual(['mail'])
    expect(accountOf(g.game, to)).toBeNull()
  })

  it('dwa konta stają się jednym, ze wszystkimi sposobami i urządzeniami', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const to = grown(phone.play('Telefon'))
    const from = grown(desk.play('Komputer'))
    await phone.through('facebook', {sub: '31'})
    await desk.mail(adres)
    const wybor = (await desk.through('facebook', {sub: '31'})) as Wybor
    expect(wybor).toMatchObject({stan: 'wybor', dwaKonta: true})
    expect((await desk.ask('/wybor', {co: 'tu'})).status).toBe(409)
    await desk.ask('/wybor', {co: 'polacz'})
    expect([phone.player, desk.player]).toEqual([to, to])
    expect(g.world.konta.size).toBe(1)
    expect(accountOf(g.game, to)?.ways).toEqual(['facebook', 'mail'])
    expect(g.world.players.has(from.id)).toBe(false)
    const third = new Urzadzenie()
    await third.mail(adres)
    expect(third.player).toBe(to)
  })

  it('albo przesiadka na drugie konto, a pierwsze zostaje, jak było', async () => {
    const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
    const to = grown(phone.play('Brat'))
    const from = grown(desk.play('Siostra'))
    await phone.mail('brat@example.com')
    await desk.mail('siostra@example.com')
    await desk.mail('brat@example.com')
    await desk.ask('/wybor', {co: 'konto'})
    expect(desk.player).toBe(to)
    expect(accountOf(g.game, from)?.ways).toEqual(['mail'])
    expect(accountWith(g.world, from)!.devices).toEqual([])
    await desk.mail('siostra@example.com')
    await desk.ask('/wybor', {co: 'konto'})
    expect(desk.player).toBe(from)
  })
})

describe('łączenie', () => {
  let store: Store
  let to: Player
  let from: Player
  let third: Player

  beforeEach(() => {
    store = new Store(':memory:')
    // Numery z kosmosu: gdziekolwiek w bazie zostanie taki numer, będzie to na pewno zapomniany gracz
    store.save({meta: {id: '987650001'}, chunks: new Map(), put: new Map(), remove: new Map()})
    g = new TestGame(store)
    to = grown(g.join('klucz-to'))
    from = grown(g.join('klucz-from'))
    third = grown(g.join('klucz-third'))
  })

  /** `more` bez typu, bo łączenie ma przenieść także pola, których jeszcze nie zna */
  function putBaner(player: number, more: object = {}): Baner {
    const b = {id: g.world.newId(), player, type: 'baner-plot', paid: [], ozdoba: null, reports: [], at: 1, ...more} as Baner
    g.world.banery.set(b.id, b)
    g.world.touch('baner', b)
    return b
  }

  /** Po jednej rzeczy każdego rodzaju, a numer gościa w każdym polu, w którym może się pojawić */
  function plant(): void {
    const w = g.world
    const town = w.towns.get(w.spawnTown!)!
    raise(g, from, 'dom', town)
    raise(g, to, 'dom', town)
    layLine(g, from.id, town.id, 200, 200, ['drezyna', 'drezyna'])
    w.addBridge({id: w.newId(), type: 'kladka', owner: from.id, x: 300, y: 300, dir: 2, n: 3})
    w.addCrossing({x: 210, y: 200, category: 'W', sign: false, owner: from.id, accidents: 0, wklad: {[from.id]: 12_000, [to.id]: 700}})
    w.obstacles.set(1, {x: 211, y: 200, kind: 'krowa', variant: 0, nerve: 0, until: g.now + 1e6, by: from.id})
    const auto = (owner: number, stolen?: Auto['stolen']): Auto => ({
      id: w.newId(),
      type: 'maluch',
      color: '#ffffff',
      plate: 'RO 1',
      owner,
      x: 205,
      y: 205,
      angle: 0,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false,
      ...(stolen && {stolen})
    })
    const loot = {by: from.id, at: 1, x: 1, y: 1, angle: 0, fuel: 1}
    const f = fleetOf(g.game)
    for (const a of [auto(from.id), auto(third.id, loot), auto(to.id, loot)]) {
      w.addAuto(a)
      const set = f.owned.get(a.owner)
      if (set) set.add(a)
      else f.owned.set(a.owner, new Set([a]))
      if (a.stolen) f.stolen.add(a)
    }
    w.addStatek({
      id: w.newId(),
      type: 'tratwa',
      name: 'Tratwa',
      color: '',
      owner: from.id,
      x: 1,
      y: 1,
      angle: 0,
      v: 0,
      fuel: 0,
      sail: 0,
      helm: null
    } satisfies Statek)
    kursStatku(g.game, [...w.statki.values()].at(-1)!)
    w.addOzdoba({id: w.newId(), type: 'lampa', x: 1, y: 1, turn: 0, owner: from.id} satisfies Ozdoba)
    const [stacja, druga] = [...w.stations.values()]
    w.addTragarze({id: w.newId(), owner: from.id, z: stacja!.id, do: druga!.id, ile: 1})
    w.putTasma({id: tileKey(320, 320), x: 320, y: 320, m: 0, owner: from.id})
    const parcel = {shop: 1, item: 'kawa', count: 1, to: 1, arrives: 1, state: 'czeka' as const, leaves: 1, x: 1, y: 1, paid: 1, cut: 0}
    w.addDelivery({id: w.newId(), player: from.id, ...parcel})
    const z = {
      id: w.newId(),
      player: from.id,
      product: 'baner',
      status: 'zaplacone',
      session: 's',
      amount: 1,
      currency: 'pln',
      at: 1
    } as never
    w.zakupy.set((z as {id: number}).id, z)
    w.touch('zakup', z)
    putBaner(from.id, {spot: {id: 1, type: 'baner-plot', x: 1, y: 1, turn: 0, owner: from.id}})
    putBaner(third.id, {reports: [{player: from.id, from: 'x', why: 'inne', at: 1}]})
    w.note('banery-blokady', [from.id])
    podaruj(g.game, from.id, 'dar', 'dar-1', 1)
    addAbonament(g.game, {sub: 'sub_1', player: from.id, amount: 1, currency: 'pln', since: 1, shut: 1, done: true})
    const [kod] = zrobKody(g.game, 1, {months: 1, most: 9})
    kod!.used.push({player: third.id, at: 1}, {player: from.id, at: 1})
    const second = [...w.towns.values()].find(t => t !== town)!
    second.owner = from.id
    second.offer = {with: town.id, by: from.id, name: 'Razem', cost: 1, at: 1}
    second.rival = {id: from.id, gap: 1, until: null}
    w.touch('miasto', second)
    Object.assign(third, {
      friends: [from.id, to.id],
      asks: [from.id],
      kompas: from.id,
      sms: [{with: from.id, mine: false, text: 'hej', at: 5, fresh: true}]
    })
    w.touch('gracz', third)
    Object.assign(from, {friends: [third.id, to.id], sms: [{with: third.id, mine: true, text: 'hej', at: 5}], closed: true})
    Object.assign(to, {
      friends: [third.id, from.id],
      asks: [from.id],
      kompas: from.id,
      sms: [{with: from.id, mine: true, text: 'to ja', at: 4}]
    })
    g.game.track.closed.add(from.id)
  }

  const KINDS: Kind[] = [
    ...(['gracz', 'miasto', 'budynek', 'stacja', 'pociag', 'przejazd', 'dzialka', 'most', 'semafor', 'auto', 'przesylka'] as const),
    ...(['statek', 'ozdoba', 'baner', 'konto', 'zakup', 'bilet', 'abonament', 'kod'] as const)
  ]
  /** Gdzie w bazie siedzi numer, z drogą do pola */
  function traces(id: number): string[] {
    const found: string[] = []
    const dig = (value: unknown, path: string): void => {
      if (value === id || value === String(id)) found.push(path)
      else if (value && typeof value === 'object')
        for (const [key, inner] of Object.entries(value)) {
          if (key === String(id)) found.push(`${path}.{${key}}`)
          dig(inner, `${path}.${key}`)
        }
    }
    for (const kind of KINDS) for (const one of store.all<object>(kind)) dig(one, kind)
    if (store.chunksWith(new Uint8Array(Uint32Array.of(id).buffer)).length) found.push('tory')
    return found
  }

  it('przenosi wszystko, co ma właściciela, i nie zostawia po gościu ani jednego numeru', () => {
    plant()
    g.world.save()
    // Każde miejsce, w którym numer może być, naprawdę go ma: inaczej ten test niczego by nie sprawdzał
    const before = new Set(traces(from.id).map(path => path.replaceAll(/\.\d+/g, '')))
    const places = `gracz.id gracz.friends gracz.asks gracz.kompas gracz.sms.with miasto.owner miasto.offer.by budynek.owner stacja.owner pociag.owner
      przejazd.owner dzialka.owner most.owner semafor.owner auto.owner auto.stolen.by przesylka.player statek.owner statek.kurs.owner
      ozdoba.owner
      zakup.player baner.player baner.reports.player baner.spot.owner bilet.id abonament.player kod.used.player tory`
    for (const place of places.split(/\s+/)) expect([...before], place).toContain(place)
    const [mine, his] = [cardOf(g.game, to), cardOf(g.game, from)]

    merge(g.game, to, from, to)
    g.world.save()
    expect(traces(from.id)).toEqual([])
    const both = cardOf(g.game, to)
    for (const what of ['budynki', 'dzialki', 'stacje', 'pociagi', 'auta', 'statki'] as const)
      expect(both[what], what).toBe(mine[what] + his[what])
    expect(third).toMatchObject({friends: [to.id], asks: [], kompas: to.id, sms: [{with: to.id}]})
    expect(to).toMatchObject({friends: [third.id], asks: [], sms: [{with: third.id}], closed: true})
    expect(g.world.obstacles.get(1)!.by).toBe(to.id)
    expect([...g.game.track.closed]).toEqual([to.id])
    // Auto ukradzione samemu sobie przestaje być kradzione
    const stolen = [...g.world.autos.values()].filter(a => a.stolen)
    expect(stolen.map(a => [a.owner, a.stolen!.by])).toEqual([[third.id, to.id]])
    expect(fleetOf(g.game).owned.get(to.id)?.size).toBe(2)
    // Auta i statki mają też własne spisy w pamięci, z których czyta panel gracza
    expect([armadaOf(g.game).owned.get(to.id)?.size, armadaOf(g.game).owned.get(from.id)?.size ?? 0]).toEqual([1, 0])

    // Świat żyje dalej, a po restarcie jest taki sam
    g.run(5)
    g.world.save()
    const again = new TestGame(store)
    expect(cardOf(again.game, again.world.players.get(to.id)!)).toMatchObject({
      budynki: both.budynki,
      pociagi: both.pociagi,
      stacje: both.stacje
    })
    expect(again.world.players.has(from.id)).toBe(false)
  })

  it('zostawia kopię obu postaci na miesiąc', () => {
    plant()
    const [name, money] = [from.name, from.money]
    merge(g.game, to, from, to)
    g.world.save()
    const [kopia] = store.all<Kopia>('kopia')
    expect(kopia!.from).toMatchObject({name, money})
    expect(kopia!.to.id).toBe(to.id)
    expect(kopia!.moved.pociag).toHaveLength(2)
    expect(Object.keys(kopia!.moved)).toContain('dzialka')
  })

  it('zapłata za przejazd idzie za postacią, więc zwrot nie przepada', () => {
    plant()
    merge(g.game, to, from, to)
    expect([...g.world.crossings.values()].find(c => c.category === 'W')!.wklad).toEqual({[to.id]: 12_700})
  })

  it('to wszystko albo nic: błąd w połowie cofa zmiany co do jednej', () => {
    plant()
    g.game.leave(from.id)
    g.game.leave(to.id)
    g.world.save()
    const shot = (): string => {
      const w = g.world
      const sorted = <T>(list: Iterable<T>): string[] => [...list].map(one => JSON.stringify(one)).sort()
      return JSON.stringify([
        ...[w.players, w.towns, w.buildings, w.stations, w.trains, w.crossings, w.parcels, w.bridges, w.signals, w.autos].map(m =>
          sorted((m as Map<number, unknown>).values())
        ),
        ...[w.deliveries, w.statki, w.ozdoby, w.zakupy, w.banery, w.obstacles, w.konta].map(m =>
          sorted((m as Map<number, unknown>).values())
        ),
        w.noted('banery-blokady', []),
        ...[w.land, w.estates].map(m => [to.id, from.id].map(id => [...(m.get(id) ?? [])].sort())),
        [...g.game.track.closed],
        Array.from({length: LINE}, (_, i) => w.trackOwner(200 + i, 200))
      ])
    }
    const before = shot()
    vi.spyOn(g.world, 'regrantTrack').mockImplementation(() => {
      throw new Error('Prąd wyłączyli')
    })
    expect(() => merge(g.game, to, from, from)).toThrow('Prąd')
    expect(shot()).toBe(before)
    expect(g.world.playersByKey.get('klucz-from')).toBe(from.id)
    g.world.save()
    expect(store.all('kopia')).toEqual([])
    vi.restoreAllMocks()
    // I po naprawie da się od nowa
    merge(g.game, to, from, to)
    expect(g.world.players.has(from.id)).toBe(false)
  })

  it('działa, gdy obie postacie są w grze i siedzą w pojazdach', () => {
    plant()
    const train = [...g.world.trains.values()].find(t => t.owner === from.id)!
    g.game.getIn(from, train)
    train.driver = {kind: 'gracz', id: from.id}
    const kick = vi.fn()
    g.game.out.kick = kick
    merge(g.game, to, from, to)
    expect(kick.mock.calls.map(c => c[0])).toEqual([to.id, from.id])
    expect(g.game.sessions.has(from.id) || g.game.sessions.has(to.id)).toBe(false)
    expect(train).toMatchObject({owner: to.id, driver: null})
    g.game.enter(g.game.join('klucz-to', {}))
    g.run(3)
  })

  it('limity niczego nie kasują', () => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    for (let i = 0; i < 12; i++)
      for (const p of [to, from]) g.world.setParcel({id: 5e9 + i * 2 + Number(p === to), owner: p.id, until: g.now + 1e9, price: null})
    Object.assign(from, {items: {kawa: 99, telefon: 1}, bag: {wegiel: 50}, friends: [], orders: [1, 2, 3].map(id => ({id: `a${id}`}))})
    Object.assign(to, {items: {kawa: 99, telefon: 1}, bag: {wegiel: 50}, orders: [1, 2, 3].map(id => ({id: `b${id}`}))})
    merge(g.game, to, from, to)
    expect(g.world.land.get(to.id)!.size).toBe(24)
    expect(to.items).toEqual({kawa: 198, telefon: 1})
    expect(to.bag).toEqual({wegiel: 100})
    expect(to.orders).toHaveLength(6)
    expect(town).toBeTruthy()
  })

  it('bierze lepsze, a wspólne liczy raz', () => {
    const page = pageStamps('niebo')
    Object.assign(to, {
      xp: 500,
      level: 4,
      album: ['lis', ...page.slice(1)],
      pages: [],
      explored: [1, 2, 3],
      titles: [],
      fish: {karp: 40, lin: 10}
    })
    Object.assign(from, {xp: 900, level: 6, album: ['lis', 'dzik', page[0]], pages: [], explored: [3, 4], fish: {karp: 55}})
    to.stats = {pasazerowie: 100, miasta: 2, odkryte: 3, zdjecia: page.length}
    from.stats = {pasazerowie: 40, miasta: 1, odkryte: 2, zdjecia: 3}
    to.money = from.money = START_MONEY
    const p = blend(g.game, to, from, from)
    expect(p).toMatchObject({name: from.name, xp: 900, level: 6, explored: [1, 2, 3, 4], fish: {karp: 55, lin: 10}, pages: ['niebo']})
    expect(p.stats).toEqual({pasazerowie: 140, miasta: 2, odkryte: 4, zdjecia: page.length + 2})
    // Strona zapełniona dopiero wspólnie płaci tak samo jak zapełniona samemu
    expect(p.money).toBe(START_MONEY + PAGES.niebo.reward)
  })

  it('nie płaci dwa razy za ten sam start, więc hodowla postaci nic nie daje', () => {
    const rewards = GOALS.slice(0, 5).reduce((sum, {reward, grant}) => sum + reward + (grant ? USUAL_GRANT[grant] : 0), 0)
    Object.assign(to, {money: 100, goal: 8})
    Object.assign(from, {money: START_MONEY + rewards + 37, goal: 5})
    expect(blend(g.game, to, from, to).money).toBe(137)
    // Kto wydał, ten nie ma za to długu, ale kto ma dług, ten go nie zgubi
    from.money = 20
    expect(blend(g.game, to, from, to).money).toBe(100)
    from.money = -300
    expect(blend(g.game, to, from, to).money).toBe(-200)
  })

  it('odmawia za młodym, ściganym i zbyt częstym', () => {
    from.level = 1
    expect(whyNot(g.game, to, from)).toContain('za młoda')
    from.level = 5
    from.grane = 60
    expect(whyNot(g.game, to, from)).toContain('za młoda')
    // Czas liczy serwer, a nie przeglądarka
    g.run(35)
    expect(from.grane).toBeGreaterThan(80)
    from.grane = 3600
    expect(whyNot(g.game, to, from)).toBeNull()
    from.wanted = {crime: 'predkosc', since: 1, cars: 1}
    expect(whyNot(g.game, to, from)).toContain('pościg')
    expect(() => merge(g.game, to, from, to)).toThrow('pościg')
    expect(g.world.players.has(from.id)).toBe(true)
    from.wanted = null
    expect(whyNot(g.game, to, to)).toBeTruthy()
  })

  it('zakaz jest mocniejszy od znajomości', () => {
    Object.assign(from, {blocked: [third.id]})
    Object.assign(to, {friends: [third.id], sms: [{with: third.id, mine: true, text: 'x', at: 1}]})
    Object.assign(third, {friends: [to.id], sms: [{with: to.id, mine: false, text: 'x', at: 1}]})
    merge(g.game, to, from, to)
    expect(to).toMatchObject({friends: [], blocked: [third.id], sms: []})
    expect(third).toMatchObject({friends: [], sms: []})
  })

  describe('to, za co ktoś zapłacił prawdziwymi pieniędzmi', () => {
    /** Zostaje jedna postać: z połączenia albo z wyboru jednej z dwóch */
    const WAYS: [string, () => void][] = [
      ['połączenie', () => merge(g.game, to, from, to)],
      ['wybór jednej postaci', () => handOverPurchases(g.game, from, to)]
    ]
    const order = (product: Zakup['product'], more: Partial<Zakup> = {}): Zakup => {
      const nr = randomBytes(8).toString('hex')
      return addPurchase(g.game, {
        nr,
        session: `cs_${nr}`,
        product,
        player: from.id,
        amount: 500,
        currency: 'pln',
        status: 'czeka',
        at: Date.now(),
        ...more
      })
    }
    /** Stripe zna tylko numer postaci z chwili, w której otwarto kasę */
    const pays = (z: Zakup, player: number): void =>
      apply(
        g.game,
        'checkout.session.completed',
        {
          id: z.session,
          payment_status: 'paid',
          amount_total: z.amount,
          currency: z.currency,
          payment_intent: `pi_${z.nr}`,
          metadata: {gra: 'wykolejka', nr: z.nr, gracz: String(player), produkt: z.product, ...(z.ref && {ref: z.ref})}
        },
        true
      )

    it.each(WAYS)('%s: banery przechodzą co do joty, w każdym stanie', (_, run) => {
      const w = g.world
      const [live, next] = [
        {hash: 'a', bytes: 1},
        {hash: 'b', bytes: 1}
      ]
      const o: Ozdoba = {id: w.newId(), type: 'baner-plot', x: 1, y: 1, turn: 0, owner: from.id, image: 'a.webp'}
      w.addOzdoba(o)
      // Opłacone miesiące ani się nie sumują, ani nie zaczynają od nowa
      const month = {paid: ['m1', 'm2', 'm3'], start: 1_800_000_000_000, told: 'blisko'}
      const spot = {id: 7, type: 'baner-plot', x: 1, y: 1, turn: 0, owner: from.id}
      const mine = [
        putBaner(from.id, {next}),
        putBaner(from.id, {next, bought: 'czekajacy', ...month}),
        putBaner(from.id, {live, bought: 'zatwierdzony', used: true, ...month}),
        putBaner(from.id, {live, bought: 'postawiony', used: true, ozdoba: o.id, ...month}),
        putBaner(from.id, {live, bought: 'zdjety', used: true, hidden: true, ...month}),
        putBaner(from.id, {live, bought: 'wygasly', used: true, ...month, start: 5, ended: 6, told: 'koniec', spot}),
        putBaner(from.id, {gone: 'odrzucony', why: 'inne'})
      ]
      const [before, his] = [structuredClone(mine), structuredClone(putBaner(to.id, {live, bought: 'jego', ...month}))]
      run()
      w.save()
      const again = new TestGame(store).world
      for (const world of [w, again]) {
        for (const b of before)
          expect(world.banery.get(b.id)).toEqual({...b, player: to.id, ...('spot' in b && {spot: {...spot, owner: to.id}})})
        expect(world.banery.get(his.id)).toEqual(his)
        expect(world.ozdoby.get(o.id)).toMatchObject({owner: to.id, image: 'a.webp'})
      }
    })

    it.each(WAYS)('%s: wpłata zaczęta przedtem trafia do postaci, która została', (_, run) => {
      const b = putBaner(from.id, {next: {hash: 'b', bytes: 1}})
      const ended = putBaner(from.id, {live: {hash: 'a', bytes: 1}, bought: 'x', used: true, paid: ['x'], start: 5, ended: 6})
      const [banner, quiet] = [order('baner', {ref: String(b.id)}), order('bez-reklam')]
      // Przedłużenie to osobna rzecz w kasie, a dla łączenia wpłata jak każda inna
      const longer = order('baner-dalej' as Zakup['product'], {ref: String(ended.id)})
      const old = from.id
      run()
      pays(banner, old)
      pays(quiet, old)
      expect([banner, quiet]).toMatchObject([
        {status: 'zaplacone', player: to.id},
        {status: 'zaplacone', player: to.id}
      ])
      expect(b.player).toBe(to.id)
      expect(JSON.stringify(b)).toContain(banner.nr)
      expect([ended.player, longer]).toMatchObject([to.id, {player: to.id, ref: String(ended.id), status: 'czeka'}])
      expect(to.bezReklam).toBe(true)
    })

    it.each(WAYS)('%s: blokada i odrzucone banery nie znikają', (_, run) => {
      for (const id of [from.id, to.id]) putBaner(id, {gone: 'odrzucony'})
      g.world.note('banery-blokady', [third.id, from.id])
      run()
      expect(g.world.noted('banery-blokady', [])).toEqual([third.id, to.id])
      expect([...g.world.banery.values()].filter(b => b.player === to.id && b.gone === 'odrzucony')).toHaveLength(2)
    })

    it('założenie konta też niczego nie wymazuje, nawet gdy gość był pusty', async () => {
      const [phone, desk] = [new Urzadzenie(), new Urzadzenie()]
      const p = grown(phone.play())
      await phone.mail(adres)
      const guest = desk.play('Przelotem')
      g.world.note('banery-blokady', [guest.id])
      const b = putBaner(guest.id, {gone: 'odrzucony'})
      expect(await desk.mail(adres)).toEqual({stan: 'gotowe', zmiana: true})
      expect(b.player).toBe(p.id)
      expect(g.world.noted('banery-blokady', [])).toEqual([p.id])
    })

    it('zgłoszenia od obu postaci to jedno zgłoszenie, a własnego banera zgłosić się nie da', () => {
      const report = (player: number): Baner['reports'][number] => ({player, from: 'x', why: 'inne' as never, at: 1})
      const [strange, own] = [
        putBaner(third.id, {reports: [report(to.id), report(from.id)]}),
        putBaner(to.id, {reports: [report(from.id), report(third.id)]})
      ]
      merge(g.game, to, from, to)
      expect([strange, own].map(b => b.reports.map(r => r.player))).toEqual([[to.id], [third.id]])
    })

    it('zwrot jednego z dwóch wyłączeń reklam nie włącza ich z powrotem', () => {
      const [first, second] = [order('bez-reklam'), order('bez-reklam', {player: to.id})]
      pays(first, from.id)
      pays(second, to.id)
      merge(g.game, to, from, to)
      refunded(g.game, first, null)
      expect(to.bezReklam).toBe(true)
      refunded(g.game, second, null)
      expect(to.bezReklam).toBeUndefined()
    })

    it('usunięta postać zabiera banery, a spóźniona wpłata wraca do człowieka', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const o: Ozdoba = {id: g.world.newId(), type: 'baner-plot', x: 1, y: 1, turn: 0, owner: from.id}
      g.world.addOzdoba(o)
      const b = putBaner(from.id, {bought: 'x', used: true, ozdoba: o.id})
      const other = putBaner(third.id, {reports: [{player: from.id, from: 'x', why: 'inne' as never, at: 1}]})
      const z = order('bez-reklam')
      const old = from.id
      const ship: Statek = {
        id: g.world.newId(),
        type: 'tratwa',
        name: 'T',
        color: '',
        owner: old,
        x: 1,
        y: 1,
        angle: 0,
        v: 0,
        fuel: 0,
        sail: 0,
        helm: null
      }
      g.world.addStatek(ship)
      eraseEverything(g.game, from)
      expect(g.world.statki.has(ship.id)).toBe(false)
      expect([g.world.banery.has(b.id), g.world.ozdoby.has(o.id), other.reports]).toEqual([false, false, []])
      pays(z, old)
      expect(z.status).toBe('do-zwrotu')
      expect(g.world.players.get(old)!.bezReklam).toBeUndefined()
    })
  })

  it('następne łączenie dopiero po dobie', async () => {
    const phone = new Urzadzenie()
    const p = grown(phone.play())
    await phone.mail(adres)
    merge(g.game, p, from, p)
    expect(whyNot(g.game, p, third)).toContain('raz na dobę')
    g.now += 25 * 60 * 60_000
    g.run(0.1)
    expect(whyNot(g.game, p, third)).toBeNull()
  })
})

// --- Żeby nikt nie zapomniał ---

/**
 * Każde pole z liczbą w rzeczach zapisywanych do bazy jest na jednej z tych list. Nowe pole? Jeśli może w nim być numer
 * gracza, dopisz je do `NUMERY`, obsłuż w `MOVES` albo `RULES` w `server/laczenie.ts` i posadź w `plant()` wyżej.
 * Jeśli to zwykła liczba, dopisz je do `LICZBY`.
 */
const NUMERY = `
Hobby.friends Hobby.asks Hobby.zgody Hobby.kompas Hobby.blocked Player.id Train.owner Train.driver.id Station.owner Town.owner Town.offer.by Town.rival.id Building.owner
Crossing.owner Crossing.wklad Parcel.owner Bridge.owner Signal.owner Auto.owner Auto.stolen.by Statek.owner Statek.helm Ozdoba.owner Delivery.player
Obstacle.by Tragarze.owner TasmaInfo.owner AutoDriver.id AutoDriver.dla Sms.with Zakup.player Baner.player Zgloszenie.player Account.player Bilet.id Abonament.player Uzyty.player`
const LICZBY = `
Hobby.pocket Hobby.taken.epoch Hobby.taken.keys Hobby.fish Hobby.gave.day Hobby.gave.sum Hobby.gave.rzeczy Hobby.gave.fotki Hobby.items Hobby.bag Hobby.depot Hobby.unread
Hobby.shops Hobby.owed Player.x Player.y Player.z Player.money Player.xp Player.level Player.goal Player.stats Player.explored Player.riding
Player.auto Player.statek Player.seen Player.crashes Player.bannedUntil Player.grane Player.wyjscie.money Player.wyjscie.zarobek
Player.wyjscie.ludzie Player.wyjscie.goal Player.wyjscie.level Player.stawka.razy Player.stawka.od Player.myta PassengerGroup.from PassengerGroup.to
PassengerGroup.count Car.from Train.id Train.throttle Train.stops Train.next Train.waitUntil Train.earned Station.id Station.x Station.y
Station.level Station.town Station.waiting Station.cargo Town.id Town.site Town.x Town.y Town.population Town.commuters Town.founded
Town.plots Town.stock Building.id Building.x Building.y Building.turn Building.margin Building.town Building.stock Building.staff
Building.people Crossing.x Crossing.y Crossing.accidents Parcel.id Parcel.until Parcel.price Bridge.id Bridge.x Bridge.y Bridge.n
Signal.id Signal.x Signal.y Auto.id Auto.x Auto.y Auto.z Auto.angle Auto.v Auto.fuel Auto.stolen.at Auto.stolen.x Auto.stolen.y
Auto.stolen.angle Auto.stolen.fuel Auto.robbed
Auto.lad.marza Auto.lad.naliczone Auto.lad.owed Auto.lad.share Auto.lad.zysk Auto.lad.wiesc Statek.id Statek.x Statek.y Statek.angle Statek.v Statek.fuel Statek.sail
Statek.hauled.until Statek.hauled.to Ozdoba.id Ozdoba.x Ozdoba.y Ozdoba.turn Delivery.id Delivery.shop Delivery.count Delivery.to
Delivery.arrives Delivery.leaves Delivery.x Delivery.y Delivery.paid Delivery.cut Obstacle.x Obstacle.y Obstacle.variant Obstacle.nerve
Obstacle.until Sms.at Wanted.since Wanted.cars Order.need Order.done Order.reward Order.time Order.until Order.place.x Order.place.y
Order.town Order.from Order.seen Order.mine Misja.lodka Misja.id Misja.giver.x Misja.giver.y Misja.step Misja.money Misja.xp Misja.until
MisjaKrok.at.x MisjaKrok.at.y MisjaKrok.at.r MisjaKrok.have MisjaKrok.need Zakup.id Zakup.amount Zakup.at Zakup.until Account.id
Account.created Account.melded Device.since Device.seen Grafika.bytes Zgloszenie.at Baner.id Baner.ozdoba Baner.at
Baner.start Baner.ended Zakup.back
Train.przerwa.do Train.przerwa.x Train.przerwa.y Train.przerwa.ile Train.renamed Station.built Station.renamed Station.served Station.wozy Station.naprzeciw Town.renamed Town.took Town.rival.gap Town.rival.until
Town.districts.x Town.districts.y Town.sites Town.offer.with Town.offer.cost Town.offer.at Town.fees Player.watki Hobby.watki
Player.deck Statek.left Statek.hauled.since Statek.hauled.at Statek.sunk Statek.guests.n Statek.guests.from Statek.guests.to Statek.guests.x Statek.guests.y
Statek.cargo.n MisjaKrok.nazwa.id MisjaKrok.punkty.x MisjaKrok.punkty.y MisjaKrok.trwa MisjaKrok.od MisjaKrok.czas MisjaKrok.trasa
MisjaKrok.tempo MisjaKrok.start MisjaKrok.zwierz.x MisjaKrok.zwierz.y MisjaKrok.wpadki Misja.droga Misja.watek.czesc Misja.watek.z Player.szczyty
Car.droga Car.load.amount Komora.load.amount Komora.from Komora.droga Train.postoje Station.droga Station.zaplacone Station.zaliczone Train.perony Building.naBudowe Building.naZaklady Building.zaplacone Building.zaliczone Wanted.gubi Wanted.lapie Start.a Start.b Start.at Zakup.od Zakup.do Bilet.sub
Kawalek.from Kawalek.until Kawalek.months Kawalek.used Kawalek.stop Abonament.id Abonament.amount Abonament.since Abonament.stop Abonament.asked
Tragarze.id Tragarze.z Tragarze.do Tragarze.ile Tragarze.droga Tasma.id TasmaInfo.m
Abonament.dlug.at Abonament.shut Kod.id Kod.months Kod.most Kod.until Kod.revoked Kod.made Uzyty.at`
/** Rzecz z numerem gracza schowana w innej rzeczy: łączenie musi zajrzeć także do środka */
const W_SRODKU = `Player.sms:Sms Hobby.sms:Sms Baner.reports:Zgloszenie Baner.spot:Ozdoba Auto.driver:AutoDriver Statek.kurs:Train Kod.used:Uzyty`
/** Notatki świata, czyli `world.note`, z powodem, dla którego łączenie postaci ich nie psuje */
const NOTATKI: Record<string, string> = {
  BLOCKED: 'passBlock',
  CLEARED: 'tylko tak albo nie',
  EARLY: 'same numery płatności',
  FOUNDERS: 'tylko tak albo nie',
  LEFT: 'skróty miejsc i logowań po usuniętych kontach',
  NOTE: 'same numery banerów',
  PRZENIESIONE: 'tylko tak albo nie',
  NOTATKA: 'kto, nagrodzeni i zalegli z celu tygodnia: przepiszTydzien',
  ZALANE: 'tylko tak albo nie',
  "'ryby'": 'by, w merge i forgetRecords',
  "'wyscigi'": 'by, w merge i forgetRecords',
  "'zywioly'": 'rachunki, przepisuje je przepiszRachunek z sim/zywioly.ts'
}

const words = (text: string): string[] => text.trim().split(/\s+/)
const WITH_PLAYER = new Set(words(NUMERY).map(path => path.split('.')[0]))

/** Pola z liczbami i z rzeczami, które mają w środku numer gracza: we wszystkich typach z pliku albo tylko w wymienionych */
function numbersIn(file: string, only?: readonly string[]): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
  const out: string[] = []
  const walk = (node: ts.Node, path: string): void => {
    if (ts.isPropertySignature(node) && node.type) walk(node.type, `${path}.${node.name.getText().replaceAll("'", '')}`)
    else if (node.kind === ts.SyntaxKind.NumberKeyword || (ts.isLiteralTypeNode(node) && /^-?\d/.test(node.getText()))) out.push(path)
    else if (ts.isTypeReferenceNode(node) && WITH_PLAYER.has(node.typeName.getText())) out.push(`${path}:${node.typeName.getText()}`)
    else node.forEachChild(child => walk(child, path))
  }
  for (const s of source.statements) {
    if (!(ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) || (only && !only.includes(s.name.text))) continue
    if (ts.isInterfaceDeclaration(s)) for (const member of s.members) walk(member, s.name.text)
    else walk(s.type, s.name.text)
  }
  return out
}

it('nikt nie dodał pola z numerem gracza i nie zapomniał o łączeniu', () => {
  const [players, plain] = [words(NUMERY), words(`${LICZBY} ${W_SRODKU}`)]
  const known = new Set([...players, ...plain])
  const real = [
    ...numbersIn('src/server/types.ts').filter(path => !/^(Outbox|Emit)\b/.test(path)),
    ...numbersIn('src/server/zakupy.ts', ['Zakup']),
    ...numbersIn('src/server/banery.ts', ['Baner', 'Grafika', 'Zgloszenie']),
    ...numbersIn('src/server/konta.ts', ['Account', 'Device']),
    ...numbersIn('src/server/bilet-stan.ts', ['Bilet']),
    ...numbersIn('src/server/bilet-czas.ts', ['Kawalek']),
    ...numbersIn('src/server/abonament.ts', ['Abonament']),
    ...numbersIn('src/server/kody.ts', ['Kod', 'Uzyty']),
    ...numbersIn('src/shared/protocol.ts', ['Sms', 'Wanted', 'AutoDriver']),
    ...numbersIn('src/shared/orders.ts', ['Order']),
    ...numbersIn('src/shared/transport.ts', ['TasmaInfo']),
    ...numbersIn('src/shared/misje.ts', ['Misja', 'MisjaKrok'])
  ]
  const forgotten = [...new Set(real)].filter(path => !known.has(path))
  expect(forgotten, 'Nowe pola z liczbami. Czy to numer gracza? Patrz opis nad NUMERY w tests/konta.test.ts').toEqual([])
  expect(
    players.filter(path => !real.includes(path)),
    'Tych pól już nie ma'
  ).toEqual([])
})

it('nikt nie schował numeru gracza w notatkach świata', () => {
  const files = readdirSync('src/server', {recursive: true, encoding: 'utf8'}).filter(
    f => f.endsWith('.ts') && !/(laczenie|usuwanie|world)\.ts$/.test(f)
  )
  const used = files.flatMap(f => [...readFileSync(`src/server/${f}`, 'utf8').matchAll(/\.note(?:d<.*?>)?\(\s*([\w']+)/g)].map(m => m[1]!))
  const forgotten = [...new Set(used)].filter(name => !(name in NOTATKI))
  expect(forgotten, 'Nowa notatka. Jest w niej numer gracza? Obsłuż go w laczenie.ts i usuwanie.ts, a potem dopisz do NOTATKI').toEqual([])
  expect(used).toContain('BLOCKED')
})

it('list wysyła jedna funkcja i ona liczy, ile ich dziś wyszło', async () => {
  const letter = {subject: 'Temat', html: '<p>Treść</p>', text: 'Treść'}
  await sendLetter(adres, letter, 'proba-1')
  expect(canSend()).toBe(true)
  atrapy.poczta = false
  const lost = sendLetter(adres, letter, 'proba-2')
  await expect(lost).rejects.toThrow('Resend odpowiada')
  // Błąd idzie do dziennika, więc nie może być w nim adresu
  await expect(lost).rejects.not.toThrow(adres)
})

it('list jest w każdym języku i ma kod, odnośnik i ostrzeżenie', async () => {
  const {letter} = await import('../src/server/listy.ts')
  for (const {id} of LANGUAGES) {
    const {subject, html, text} = letter(id, '012345', 'prosba')
    for (const part of [html, text]) {
      expect(part).toContain('012345')
      expect(part).toContain(`${addressOf('gra', id)}#kod=prosba-012345`)
    }
    expect(subject).toContain('012345')
  }
})
