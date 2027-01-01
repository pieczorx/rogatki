/**
 * Zmyślony miesiąc statystyk do oglądania panelu: node scripts/analityka-proba.ts <nowy folder> [wizyt dziennie=60] [dni=30]
 * Robi w tym folderze świat z kilkudziesięcioma postaciami i analityka.db, a na końcu mówi, ile to zajmuje. Potem:
 *   $env:DANE='<folder>/swiat.db'; $env:ADMIN_KLUCZ='<co najmniej 12 znaków>'; node src/server/index.ts
 * Nikt z tych ludzi nie istnieje: adresy są z sieci prywatnej 10.0.0.0/8, a wszystko losuje się zawsze tak samo.
 */
import {existsSync, mkdirSync, readdirSync, statSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {otworz} from '../src/server/analityka/baza.ts'
import type {Naglowki} from '../src/server/analityka/czysto.ts'
import {DOBA, dzienZ, polnoc} from '../src/server/analityka/dni.ts'
import {Kraje} from '../src/server/analityka/kraj.ts'
import type {Kto, Polecenie, Wpis} from '../src/server/analityka/wpisy.ts'
import {Zapis} from '../src/server/analityka/zapis.ts'
import {Store} from '../src/server/store.ts'
import {addPurchase} from '../src/server/zakupy.ts'
import {type Rodzaj, WERSJA_ZGODY, type Wpis as Slad} from '../src/shared/analityka.ts'
import {Z_BILETEM} from '../src/shared/bilet.ts'
import {GOALS} from '../src/shared/goals.ts'
import {sequence} from '../src/shared/random.ts'
import {TestGame} from '../tests/pomoc.ts'

const [folder, ileWizyt = '60', ileDni = '30'] = process.argv.slice(2)
if (!folder || folder.startsWith('-')) throw new Error('Podaj nowy folder na zmyślone dane')
const FOLDER = resolve(folder)
// Prawdziwych danych nie wolno wymieszać ze zmyślonymi, więc folder musi być nowy albo pusty
if (existsSync(FOLDER) && readdirSync(FOLDER).length) throw new Error(`${FOLDER} nie jest pusty`)
mkdirSync(FOLDER, {recursive: true})
const DZIENNIE = Number(ileWizyt)
const DNI = Number(ileDni)

const los = sequence(2027)
const jeden = <T>(z: readonly T[]): T => z[Math.floor(los() * z.length)]!
/** Losuje według wag */
const wazony = <T>(z: readonly (readonly [T, number])[]): T => {
  let n = los() * z.reduce((all, [, w]) => all + w, 0)
  for (const [v, w] of z) if ((n -= w) < 0) return v
  return z[0]![0]
}
const miedzy = (od: number, doIlu: number): number => od + los() * (doIlu - od)
const calkowita = (od: number, doIlu: number): number => Math.floor(miedzy(od, doIlu + 1))
const hex = (n: number): string => Array.from({length: n}, () => Math.floor(los() * 16).toString(16)).join('')

const TERAZ = Date.now()
const DZIS = dzienZ(TERAZ)

// --- Kto przychodzi ---

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36'
const APPLE = 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1'
const AGENCI: readonly (readonly [string, number])[] = [
  [CHROME, 34],
  ['Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Mobile Safari/537.36', 30],
  [`Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) ${APPLE} Mobile/15E148 Safari/604.1`, 16],
  ['Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:149.0) Gecko/20100101 Firefox/149.0', 8],
  [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Safari/605.1.15`, 6],
  [`${CHROME} Edg/147.0.0.0`, 6]
]
const JEZYKI: readonly (readonly [string, number])[] = [
  ['pl-PL,pl;q=0.9,en-US;q=0.8,en;q=0.7', 70],
  ['en-US,en;q=0.9', 12],
  ['en-GB,en;q=0.9', 6],
  ['de-DE,de;q=0.9,en;q=0.8', 5],
  ['cs-CZ,cs;q=0.9,en;q=0.8', 4],
  ['uk-UA,uk;q=0.9,pl;q=0.8', 3]
]
const ZRODLA: readonly (readonly [{url: string; od: string}, number])[] = [
  [{url: '/', od: ''}, 30],
  [{url: '/', od: 'https://www.google.com/'}, 20],
  [{url: '/wiki/pierwsza-linia', od: 'https://www.google.com/'}, 9],
  [{url: '/?utm_source=tiktok&utm_medium=social&utm_campaign=stream-zima', od: 'https://www.tiktok.com/'}, 18],
  [{url: '/?fbclid=zmyslony', od: 'https://l.facebook.com/'}, 6],
  [{url: '/', od: 'https://www.reddit.com/'}, 6],
  [{url: '/?utm_source=google&utm_medium=cpc&utm_campaign=gry-kolejowe&gclid=zmyslony', od: 'https://www.google.com/'}, 4],
  [{url: '/graj', od: 'https://discord.com/'}, 5],
  [{url: '/en', od: 'https://news.ycombinator.com/item?id=1'}, 2]
]
const STRONY = '/wiki /wiki/mijanki /wiki/trakcja /baza/pojazdy /baza/budynki /ranking /nowosci /regulamin /baza/statki'.split(' ')
const PANELE = 'budynki sklep mapa cele stacja pociag postac telefon ustawienia misje wiki auta ranking'.split(' ')
const PRZYCISKI: readonly (readonly [string, string])[] = [
  ['Zagraj za darmo', '/graj'],
  ['Zagraj za darmo', '/graj'],
  ['Wiki', '/wiki'],
  ['Ranking', '/ranking'],
  ['English', '/en']
]
const SZUKANE: readonly (readonly [string, number])[] = [
  ['jak zrobić mijankę', 3],
  ['trakcja', 5],
  ['tramwaj', 9],
  ['skąd wziąć pieniądze', 0],
  ['multiplayer', 0],
  ['prom', 4]
]
const ODMOWY = [
  'tor|Brakuje {ile} zł',
  'tor|Za ostry zakręt',
  'stacja|Przystanek musi stać przy torze',
  'budynek|To nie twoja działka',
  'kup-pociag|Na tym torze nie ma miejsca',
  'kup-auto|Brakuje {ile} zł'
]
const BUDOWLE = ['tor:rail', 'tor:rail', 'droga', 'stacja:rail', 'szalas', 'semafor', 'tor:tram', 'kiosk', 'stacja:bus', 'trakcja']
const KUPNO = ['pojazd:drezyna', 'wagon:wagon-120a', 'auto:maluch', 'rzecz:wedka', 'dzialka', 'rzecz:kompas']

interface Czlowiek {
  ip: string
  naglowki: Naglowki
  telefon: boolean
  nr: string | null
  gracz: number | null
  cel: number
  grane: number
  poziom: number
  /** Jak chętnie wraca: po tym poznaje się tych kilka osób, które grają codziennie */
  zapal: number
}

const wpisy: [czas: number, Wpis | Polecenie][] = []
const dodaj = (czas: number, w: Wpis | Polecenie): void => void (czas < TERAZ && wpisy.push([czas, w]))
const kto = (c: Czlowiek): Kto => ({ip: c.ip, naglowki: c.naglowki, pomin: false})
const adresIp = (): string => `10.${calkowita(0, 255)}.${calkowita(0, 255)}.${calkowita(1, 254)}`

function nowy(): Czlowiek {
  const agent = wazony(AGENCI)
  const jezyk = wazony(JEZYKI)
  const mobile = /Mobile/.test(agent)
  return {
    ip: adresIp(),
    telefon: mobile,
    nr: null,
    gracz: null,
    cel: 0,
    grane: 0,
    poziom: 1,
    zapal: los() ** 3,
    naglowki: {
      host: 'wykolejka.test',
      'user-agent': agent,
      'accept-language': jezyk,
      accept: 'text/html,application/xhtml+xml',
      'accept-encoding': 'gzip, deflate, br, zstd',
      'sec-fetch-dest': 'document',
      'sec-fetch-mode': 'navigate',
      'sec-fetch-site': 'none',
      'x-forwarded-proto': 'https',
      ...(/Chrome/.test(agent) && {
        'sec-ch-ua': '"Chromium";v="147", "Not.A/Brand";v="24", "Google Chrome";v="147"',
        'sec-ch-ua-mobile': mobile ? '?1' : '?0',
        'sec-ch-ua-platform': mobile ? '"Android"' : '"Windows"'
      }),
      ...(los() < 0.06 && {'sec-gpc': '1', dnt: '1'})
    }
  }
}

const strona = (c: Kto, czas: number, url: string, odsylacz = '', status = 200): void =>
  dodaj(czas, ['zadanie', {...c, czas, metoda: 'GET', url, odsylacz, status, ms: miedzy(1, 14)}])
const api = (c: Kto, czas: number, url: string, ms: number, metoda = 'GET'): void =>
  dodaj(czas, ['zadanie', {...c, czas, metoda, url, odsylacz: 'https://wykolejka.test/graj', status: 200, ms}])

// --- Świat ---

const store = new Store(join(FOLDER, 'swiat.db'))
const swiat = new TestGame(store, 2026)
swiat.now = TERAZ
const IMIONA = (
  'Pan z Kanapką,Szynowa Grażyna,Kolejarz Zenek,Mała Mi,Dróżnik Bogdan,Torowa Ola,BabciaNaPeronie,Semafor,Ciuchcia,Kapitan Prom,' +
  'Pani Halinka,Wojtek Bez Biletu,Rondo Queen,Mijanka,Turbo Drezyna,Jeż Kolejowy,Steve,Lokomotywa 2000,Kasia K,Sąsiad,Pasażer Nr 7'
).split(',')
let graczy = 0
function postac(c: Czlowiek, czas: number): number {
  // Jedno imię udaje kod strony: w panelu ma być zwykłym napisem
  const ktory = graczy < IMIONA.length ? '' : ` ${Math.floor(graczy / IMIONA.length) + 1}`
  const name = graczy === 3 ? '<b>Zły</b> "Ktoś"' : `${IMIONA[graczy % IMIONA.length]}${ktory}`
  graczy++
  const p = swiat.game.join(`zmyslony-klucz-${graczy}`, {name, look: null})
  p.name = name
  p.country = c.naglowki['accept-language']!.startsWith('pl') ? 'pl' : ''
  p.seen = czas
  return p.id
}

// --- Co robią ---

const POWODY = [['zamknieta', 80] as const, ['cisza', 14] as const, ['sama', 6] as const]
let nrPolaczenia = 0
function zagraj(c: Czlowiek, start: number): number {
  if (start > TERAZ) return start
  const nowa = c.gracz === null
  c.gracz ??= postac(c, start)
  const gracz = c.gracz
  const nr = ++nrPolaczenia
  const minut = Math.max(1, Math.round(-Math.log(1 - los()) * (nowa ? 14 : 32)))
  dodaj(start, ['weszla', {...kto(c), czas: start, nr, gracz, wersja: '0.10', poziom: c.poziom, nowa}])
  const zdarzenie = (czas: number, nazwa: string, co = '', ile = 1): void =>
    dodaj(czas, ['zdarzenie', {czas, nazwa, gracz, co, ile, grosze: 0, waluta: ''}])
  if (nowa) zdarzenie(start, 'postac')
  let t = start
  for (let m = 1; m <= minut; m++) {
    t = start + m * 60_000
    c.grane += 60
    dodaj(t, ['puls', {czas: t, graja: [[nr, c.poziom]]}])
    const w = t - miedzy(1000, 50_000)
    if (los() < 0.5 / (1 + c.cel * 0.12) && c.cel < GOALS.length) {
      zdarzenie(w, 'cel', GOALS[c.cel]!.id, c.grane)
      c.cel++
      if (c.cel % 2 === 0) zdarzenie(w, 'poziom', '', ++c.poziom)
      const pierwszy = {2: 'tor', 3: 'stacja', 5: 'linia', 6: 'pasazer', 8: 'budynek', 12: 'auto'}[c.cel]
      if (pierwszy) zdarzenie(w, 'pierwszy', pierwszy)
    }
    if (los() < 0.55) zdarzenie(w, 'zbudowano', jeden(BUDOWLE), calkowita(1, 14))
    if (los() < 0.12) zdarzenie(w, 'kupiono', jeden(KUPNO))
    if (los() < 0.16) zdarzenie(w, 'odmowa', jeden(ODMOWY))
    if (los() < 0.05) zdarzenie(w, 'czat')
    if (los() < 0.05) zdarzenie(w, 'misja', `${jeden(['wzieta', 'wygrana', 'wygrana', 'przegrana'])}:${jeden(['grzyby', 'zguba', 'list'])}`)
    if (los() < 0.02) zdarzenie(w, 'kraksa', 'rozjechany')
    if (c.nr && los() < 0.5) {
      slady(c, w, 'gra', [
        {t: 'panel', s: '/graj', co: jeden(PANELE), ile: calkowita(2, 70)},
        {t: 'klatki', s: '/graj', co: c.telefon ? 'sama' : 'wysoka', ile: Math.round(c.telefon ? miedzy(22, 60) : miedzy(48, 144))}
      ])
    }
    if (los() < 0.06) slady(c, w, 'gra', [{t: 'klik', s: '/graj', co: 'Zobacz bilet', cel: `bilet:${jeden(KUSI)}`}])
    if (los() < 0.1) slady(c, w, 'gra', [{t: 'objasnienie', s: '/graj', co: jeden(['tor', 'stacja', 'semafory']), ile: calkowita(1, 25)}])
  }
  const koniec = t + calkowita(1, 50) * 1000
  dodaj(koniec, ['wyszla', {czas: koniec, nr, powod: wazony(POWODY), poziom: c.poziom}])
  const p = swiat.world.players.get(gracz)!
  Object.assign(p, {seen: Math.min(koniec, TERAZ), grane: c.grane, level: c.poziom, goal: c.cel, cel: GOALS[c.cel]?.id ?? 'koniec'})
  p.money = Math.round(c.grane * miedzy(0.5, 3))
  swiat.world.touch('gracz', p)
  if (!konta.has(gracz) && los() < 0.12) {
    konta.add(gracz)
    zdarzenie(koniec - 30_000, 'konto', jeden(['mail', 'mail', 'google', 'facebook']))
  }
  if (konta.has(gracz) && los() < 0.05) kup(gracz, koniec - 20_000)
  return koniec
}
const konta = new Set<number>()
const KUSI = Object.entries(Z_BILETEM).flatMap(([polka, rzeczy]) => [...rzeczy].map(id => (polka === 'budynek' ? id : `${polka}:${id}`)))
function kup(gracz: number, czas: number): void {
  const [product, amount] = wazony([
    [['bilet', 1499] as const, 6],
    [['bilet-raz', 1499] as const, 3],
    [['baner', 1499] as const, 1],
    [['bez-reklam', 1999] as const, 1],
    [['baner-dalej', 1499] as const, 1]
  ])
  const pieniadze = (nazwa: string, kiedy: number, grosze = amount, co: string = product): void =>
    dodaj(kiedy, ['zdarzenie', {czas: kiedy, nazwa, gracz, co, ile: 1, grosze, waluta: 'pln'}])
  const krok = (nazwa: string, kiedy: number, co: string = product, ile = 1): void =>
    dodaj(kiedy, ['zdarzenie', {czas: kiedy, nazwa, gracz, co, ile, grosze: 0, waluta: ''}])
  const naBilet = product === 'bilet' || product === 'bilet-raz'
  if (naBilet && los() < 0.5) krok('bez-konta', czas - 150_000)
  // Część osób nie zakłada konta i na tym się kończy
  if (naBilet && los() < 0.2) return
  krok('kasa', czas - 90_000)
  if (los() < 0.3) return
  pieniadze('zamowienie', czas - 60_000)
  if (los() < 0.35) return pieniadze('porzucone', czas + 1_800_000)
  pieniadze('zakup', czas)
  if (naBilet && los() < 0.3) krok('bilet', czas + 4 * DOBA, 'kod', 1)
  if (product === 'bilet') {
    if (los() < 0.3) krok('bilet', czas + 3 * DOBA, 'rezygnacja')
    else if (czas + 30 * DOBA < TERAZ) pieniadze('zakup', czas + 30 * DOBA, amount, 'bilet-dalej')
  }
  const oddane = los() < 0.1
  if (oddane) pieniadze('zwrot', czas + 2 * DOBA)
  if (czas < TERAZ)
    addPurchase(swiat.game, {
      nr: hex(32),
      session: `zmyslona-${hex(8)}`,
      product,
      player: gracz,
      amount,
      currency: 'pln',
      at: czas,
      status: oddane ? 'zwrot' : 'zaplacone'
    })
}

type Pusty = Omit<Slad, 'temu'>
function slady(c: Czlowiek, czas: number, gdzie: 'strona' | 'gra', lista: Pusty[]): void {
  if (!c.nr) return
  dodaj(czas, ['paczka', {...kto(c), czas, nr: c.nr, gdzie, wpisy: lista.map(s => ({...s, temu: 0}))}])
}

const vital = (co: string, s: string, ile: number): Pusty => ({t: 'vital' satisfies Rodzaj, s, co, ile})

function wizyta(c: Czlowiek, start: number, powrot: boolean): void {
  const {url, od} = powrot ? {url: los() < 0.7 ? '/graj' : '/', od: ''} : wazony(ZRODLA)
  let t = start
  let gdzie = url
  let skad = od
  const ile = powrot ? calkowita(1, 2) : Math.ceil(-Math.log(1 - los()) * 2.2)
  const skrypt = los() < 0.94
  for (let i = 0; i < ile; i++) {
    const sciezka = gdzie.split('?')[0]!
    strona(kto(c), t, gdzie, skad)
    if (skrypt) dodaj(t + 600, ['jest', {...kto(c), czas: t + 600}])
    api(kto(c), t + 700, '/api/uslugi', miedzy(0.4, 3))
    const czyta = miedzy(6, 120)
    if (i === 0 && skrypt && !c.nr && !c.naglowki['sec-gpc'] && los() < 0.5) {
      const tak = los() < 0.62
      const nr = hex(32)
      const jak = los() < 0.14 ? 'wybor' : tak ? 'wszystko' : 'nic'
      const jezyk = c.naglowki['accept-language']!.startsWith('pl') ? 'pl' : 'en'
      const decyzja = {statystyki: tak, jak, gdzie: 'strona', jezyk, wersja: WERSJA_ZGODY, ...(tak && {nr})} as const
      dodaj(t + 4000, ['zgoda', {...kto(c), czas: t + 4000, ...decyzja}])
      if (tak) c.nr = nr
    }
    const okno = c.telefon ? '390×760' : jeden(['1920×953', '1440×800', '2560×1297'])
    const [fraza, wynikow] = jeden(SZUKANE)
    const [napis, cel] = jeden(PRZYCISKI)
    slady(c, t + czyta * 1000, 'strona', [
      {t: 'czas', s: sciezka, ile: Math.round(czyta)},
      {t: 'przewijanie', s: sciezka, ile: Math.round(Math.min(100, miedzy(20, 130)))},
      vital('LCP', sciezka, Math.round(miedzy(500, c.telefon ? 4200 : 2200))),
      vital('TTFB', sciezka, Math.round(miedzy(30, 500))),
      vital('CLS', sciezka, Math.round(los() ** 4 * 200) / 1000),
      vital('INP', sciezka, Math.round(miedzy(16, c.telefon ? 320 : 120))),
      {t: 'klik', s: sciezka, co: napis, cel, x: calkowita(5, 95), y: calkowita(80, 2600)},
      ...(i ? [] : [{t: 'ekran' as const, s: sciezka, co: okno, cel: 'Europe/Warsaw'}]),
      ...(sciezka.startsWith('/wiki') && los() < 0.3 ? [{t: 'szukanie' as const, s: sciezka, co: fraza, ile: wynikow}] : [])
    ])
    t += czyta * 1000
    skad = `https://wykolejka.test${sciezka}`
    gdzie = jeden(STRONY)
  }
  if (los() < 0.02) strona(kto(c), t, '/wiki/nie-ma-takiej', skad, 404)
  if (los() < (c.gracz !== null ? 0.9 : 0.16)) {
    if (!url.startsWith('/graj')) strona(kto(c), t, '/graj', skad)
    t = zagraj(c, t + 5000)
  }
}

const BOTY: readonly (readonly [string, number])[] = [
  ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 30],
  ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.3; +https://openai.com/gptbot)', 16],
  ['Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)', 20],
  ['Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 12],
  ['curl/8.5.0', 6],
  ['python-requests/2.32', 6]
]
const PLIKI = 'https://wykolejka.test/assets'
const BLEDY = [
  {gdzie: 'gra', tekst: "Cannot read properties of undefined (reading 'x')", stos: `    at krok (${PLIKI}/start-Bx81kLmn.js:12:4410)`},
  {gdzie: 'gra', tekst: 'WebGL context lost', stos: ''},
  {gdzie: 'strona', tekst: 'Failed to fetch', stos: `    at wczytaj (${PLIKI}/landing-C0aPq1zz.js:3:88)`}
] as const
const DZIURY = ['/wp-login.php', '/.env', '/xmlrpc.php', '/phpmyadmin/', '/.git/config']

// --- Dzień po dniu ---

/** O której ludzie siedzą przy komputerze */
const GODZINY = [2, 1, 1, 0.5, 0.5, 1, 2, 3, 4, 4, 5, 5, 6, 6, 6, 7, 9, 10, 11, 12, 13, 12, 9, 5].map((w, h) => [h, w] as const)
const chwila = (dzien: number): number => polnoc(dzien) + (wazony(GODZINY) + los()) * 3_600_000
const znani: Czlowiek[] = []

for (let dzien = DZIS - DNI + 1; dzien <= DZIS; dzien++) {
  const weekend = [0, 6].includes(new Date(dzien * DOBA).getUTCDay()) ? 1.5 : 1
  const rosnie = 0.5 + (dzien - (DZIS - DNI)) / DNI
  for (let i = 0; i < DZIENNIE * 0.55 * weekend * rosnie; i++) {
    const c = nowy()
    wizyta(c, chwila(dzien), false)
    znani.push(c)
  }
  for (const c of znani) {
    if (los() > c.zapal * 0.5 * weekend) continue
    // Telefon co jakiś czas dostaje od sieci inny adres
    if (c.telefon && los() < 0.3) c.ip = adresIp()
    wizyta(c, chwila(dzien), true)
  }
  for (let i = 0; i < DZIENNIE * 0.3; i++) {
    const robot: Kto = {ip: adresIp(), naglowki: {host: 'wykolejka.test', 'user-agent': wazony(BOTY)}, pomin: false}
    const t = chwila(dzien)
    strona(robot, t, '/robots.txt')
    for (let j = 0; j < calkowita(1, 6); j++) strona(robot, t + j * 2000, jeden(['/', ...STRONY]))
  }
  for (let i = 0; i < DZIENNIE * 0.08; i++) {
    const wlam: Kto = {ip: adresIp(), naglowki: {host: 'wykolejka.test', 'user-agent': CHROME}, pomin: false}
    const t = chwila(dzien)
    for (const [j, url] of DZIURY.entries()) strona(wlam, t + j * 300, url, '', 404)
  }
  for (let i = 0; i < calkowita(0, 4); i++) {
    const czas = chwila(dzien)
    const b = jeden(BLEDY)
    dodaj(czas, ['blad', {czas, ...b, sciezka: b.gdzie === 'gra' ? '/graj' : '/', agent: wazony(AGENCI), wersja: '0.10'}])
  }
  for (let t = polnoc(dzien); t < Math.min(polnoc(dzien + 1), TERAZ); t += 300_000) {
    const tlok = GODZINY[Math.min(23, Math.floor((t - polnoc(dzien)) / 3_600_000))]![1] / 13
    const online = Math.round(tlok * rosnie * (DZIENNIE / 12) * los())
    const takt = {takt: 2 + tlok * 3 + los(), p99: 6 + tlok * 9 + los() * 3, najgorszy: 14 + los() * 30, zapis: 4 + los() * 5}
    const pamiec = {pamiec: 380 + tlok * 120 + los() * 20, sterta: 160 + tlok * 70 + los() * 30, cpu: 0.06 + tlok * 0.14}
    dodaj(t, ['zdrowie', {czas: t, online, pociagi: 12, ...takt, ...pamiec, opoznienie: 11 + los() * 6, zgubione: 0}])
  }
}

// --- Zapis ---

wpisy.sort((a, b) => a[0] - b[0])
console.log(`Wpisów: ${wpisy.length}, ludzi: ${znani.length}, postaci: ${graczy}`)
const plik = join(FOLDER, 'analityka.db')
const db = otworz(plik)
const zapis = new Zapis(db, new Kraje(), TERAZ - DNI * DOBA)
const od = performance.now()
for (let i = 0; i < wpisy.length; i += 500) zapis.przyjmij(wpisy.slice(i, i + 500).map(([, w]) => w))
const zapisane = performance.now() - od
const porzadki = zapis.sprzataj(TERAZ)
while (!porzadki.next().done);
const bajty = zapis.rozmiar()
const wizyt = (db.prepare('SELECT count(*) AS n FROM wizyty').get() as {n: number}).n
db.close()
swiat.world.save()
store.close()
const mb = (n: number): string => `${(n / 1024 / 1024).toFixed(1)} MB`
console.log(`Zapisane w ${Math.round(zapisane)} ms, czyli ${(zapisane / wpisy.length).toFixed(3)} ms na wpis`)
console.log(`Baza: ${mb(bajty)}, plik ${mb(statSync(plik).size)}, wizyt ${wizyt}, na tysiąc wizyt ${mb((bajty / wizyt) * 1000)}`)
