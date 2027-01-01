import {mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {DatabaseSync} from 'node:sqlite'
import {afterAll, beforeEach, describe, expect, it, vi} from 'vitest'
import {KTO, otworz} from '../src/server/analityka/baza.ts'
import {blad, czysteNaglowki, ktoPyta, napis, odsylacz, sciezka, tajne, zapytanie} from '../src/server/analityka/czysto.ts'
import {data, DOBA, dzienZ, polnoc, zDaty} from '../src/server/analityka/dni.ts'
import {bot, opisz, skadPrzyszedl} from '../src/server/analityka/gosc.ts'
import {Kraje} from '../src/server/analityka/kraj.ts'
import {RAPORTY} from '../src/server/analityka/raporty.ts'
import type {Polecenie, Powod, Wpis, Zadanie} from '../src/server/analityka/wpisy.ts'
import {CISZA, DECYZJE_DNI, policzDzien, Zapis} from '../src/server/analityka/zapis.ts'
import {type DecyzjaZgody, WERSJA_ZGODY, type Wpis as Slad} from '../src/shared/analityka.ts'

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36'
const TELEFON = 'Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) AppleWebKit/605.1.15 Version/20.0 Mobile/15E148 Safari/604.1'
const MINUTA = 60_000
/** Południe zwykłego dnia, z dala od północy i zmiany czasu */
const START = Date.parse('2027-03-10T11:00:00Z')
const NR = 'a'.repeat(32)
const INNY_NR = 'b'.repeat(32)

let db: DatabaseSync
let z: Zapis
const folder = mkdtempSync(join(tmpdir(), 'wykolejka-analityka-'))
afterAll(() => rmSync(folder, {recursive: true, force: true}))

beforeEach(() => {
  db = otworz(':memory:')
  z = new Zapis(db, new Kraje(), START)
})

const naglowki = (agent = CHROME, inne: Record<string, string> = {}): Record<string, string> => ({
  host: 'wykolejka.test',
  'user-agent': agent,
  'accept-language': 'pl-PL,pl;q=0.9,en;q=0.8',
  ...inne
})
const zadanie = (czas: number, url = '/', wiecej: Partial<Zadanie> = {}): Wpis => [
  'zadanie',
  {czas, url, metoda: 'GET', odsylacz: '', status: 200, ms: 3, ip: '203.0.113.7', naglowki: naglowki(), pomin: false, ...wiecej}
]
const jest = (czas: number, ip = '203.0.113.7', agent = CHROME): Wpis => ['jest', {czas, ip, naglowki: naglowki(agent), pomin: false}]
const weszla = (czas: number, nr: number, gracz: number, wiecej: object = {}): Wpis => [
  'weszla',
  {czas, nr, gracz, ip: '203.0.113.7', naglowki: naglowki(), pomin: false, wersja: 'abc', poziom: 1, nowa: true, ...wiecej}
]
const wyszla = (czas: number, nr: number, poziom = 1, powod: Powod = 'zamknieta'): Wpis => ['wyszla', {czas, nr, powod, poziom}]
const wpisBledu = (czas: number, stos: string, tekst = 'x is not a function', sciezka = '/graj'): Wpis => [
  'blad',
  {czas, agent: CHROME, wersja: 'v', gdzie: 'gra', tekst, stos, sciezka}
]
const zdarzenie = (czas: number, nazwa: string, gracz: number | null, co = '', wiecej: object = {}): Wpis => [
  'zdarzenie',
  {czas, nazwa, gracz, co, ile: 1, grosze: 0, waluta: '', ...wiecej}
]
const zgoda = (czas: number, statystyki: boolean, wiecej: Partial<DecyzjaZgody> & {naglowki?: Record<string, string>} = {}): Polecenie => [
  'zgoda',
  {
    czas,
    statystyki,
    jak: statystyki ? 'wszystko' : 'nic',
    gdzie: 'strona',
    jezyk: 'pl',
    wersja: WERSJA_ZGODY,
    nr: NR,
    ip: '203.0.113.7',
    naglowki: naglowki(),
    pomin: false,
    ...wiecej
  }
]
const paczka = (czas: number, wpisy: unknown[], nr = NR, inne: Record<string, string> = {}, ip = '203.0.113.7'): Wpis => [
  'paczka',
  {czas, nr, gdzie: 'strona', wpisy: wpisy as Slad[], ip, naglowki: naglowki(CHROME, inne), pomin: false}
]
const wGrze = ([co, p]: Wpis): Wpis => [co, {...p, gdzie: 'gra'}] as Wpis
const KLIK = {t: 'klik', s: '/wiki', temu: 500, co: 'Graj', cel: '/graj', x: 40, y: 900}

const SERWER = {opoznienie: 12, cpu: 0.2, pamiec: 300, sterta: 120, zgubione: 0}
const ZDROWIE = {online: 3, pociagi: 9, takt: 4, p99: 9, najgorszy: 20, zapis: 5, ...SERWER}

const wiersze = <T = Record<string, unknown>>(sql: string, ...args: (string | number)[]): T[] => db.prepare(sql).all(...args) as T[]
const ile = (tabela: string): number => wiersze<{n: number}>(`SELECT count(*) AS n FROM ${tabela}`)[0]!.n
const sprzataj = (teraz: number): void => {
  for (const krok = z.sprzataj(teraz); !krok.next().done;);
}
/** Cała baza jako jeden napis: czego tu nie ma, tego nie ma nigdzie */
const wszystko = (): string => {
  const tabele = wiersze<{name: string}>("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
  const tresc = tabele.map(({name}) => [name, wiersze(`SELECT * FROM ${name}`)])
  return JSON.stringify(tresc, (_, v: unknown) => (v instanceof Uint8Array ? 'bajty' : v))
}

describe('tajemnice nie trafiają do bazy', () => {
  it('klucze, kody, adresy e-mail i parametry logowania znikają z adresów', () => {
    expect(sciezka('/api/konto/powrot/google?code=4/0AbCdEf&state=xyz')).toBe('/api/konto/powrot/google')
    expect(zapytanie('/api/konto/powrot/google?code=4/0AbCdEf&state=xyz')).toBe('code=…&state=…')
    expect(zapytanie('/?utm_source=TikTok&utm_campaign=start&mail=ala@kot.pl&gclid=abc')).toBe(
      'utm_source=TikTok&utm_campaign=start&mail=…&gclid=abc'
    )
    expect(zapytanie('/?utm_source=ala@kot.pl')).toBe('utm_source=…@…')
    expect(sciezka('/bilet/kod/WYKOLEJKA-7KD2-99PX')).toBe('/bilet/kod/…')
    expect(sciezka('/bilet/ABCD-1234-EFGH')).toBe('/bilet/…')
    expect(sciezka('/x/ala%40kot.pl/y')).toBe('/x/…@…/y')
    expect(sciezka('/x/0123456789abcdef0123456789abcdef')).toBe('/x/…')
    expect(sciezka(`/api/banery/12/podglad`)).toBe('/api/banery/12/podglad')
    expect(sciezka('/wiki/tunele-i-trakcja')).toBe('/wiki/tunele-i-trakcja')
    expect(sciezka('/en/wiki/buses-and-trolleybuses')).toBe('/en/wiki/buses-and-trolleybuses')
    expect(tajne('kAjs8_dkf93JKDLsk30-dkfJfk')).toBe(true)
    expect(odsylacz('https://mail.example.com/inbox/ala@kot.pl?token=abc', 'wykolejka.test')).toEqual({
      host: 'mail.example.com',
      adres: 'mail.example.com/inbox/…@…'
    })
  })

  it('z nagłówków zostają tylko te z listy, a o innych wiadomo tylko, że były', () => {
    const kto = ktoPyta({
      'x-real-ip': '203.0.113.7',
      authorization: 'Bearer sekretny-klucz-gracza',
      cookie: 'wykolejka_admin=sekret; reklamy=tak',
      'user-agent': CHROME,
      'sec-ch-ua': '"Chromium";v="148"',
      'x-cos-dziwnego': 'sekret-w-naglowku'
    })
    expect(kto.naglowki).toEqual({'user-agent': CHROME, 'sec-ch-ua': '"Chromium";v="148"', '(inne)': 'x-cos-dziwnego'})
    expect(JSON.stringify(czysteNaglowki({...kto.naglowki, origin: 'https://ala@kot.pl'}))).not.toContain('ala@')
  })

  it('przez całą drogę do pliku też nic nie przechodzi', () => {
    z.przyjmij([
      zadanie(START, '/graj?bilet=SEKRET1&haslo=SEKRET2', {odsylacz: 'https://accounts.google.com/o?login_hint=ala@kot.pl&code=SEKRET3'}),
      zadanie(START + 1, '/api/konto/powrot/google?code=SEKRET4&state=SEKRET5', {status: 302}),
      zadanie(START + 2, '/kod/SEKR-ET66-7777', {status: 404}),
      zadanie(START + 3, '/', {naglowki: naglowki('Robot (kontakt: ala@kot.pl) bot/1.0')}),
      wpisBledu(START, 'at https://wykolejka.test/assets/a.js?klucz=SEKRET7:1:2', 'Zły adres ala@kot.pl', '/graj?x=SEKRET8'),
      zgoda(START + 4, true),
      paczka(START + 5, [
        {...KLIK, co: 'ala@kot.pl', cel: '/kod/SEKR-ET99-0000'},
        {...KLIK, co: 'Kod SEKR-ET10-1111 działa', cel: 'https://wykolejka.test/x?y=SEKRET9'},
        {t: 'szukanie', s: '/wiki', temu: 0, co: 'tomek@kot.pl'}
      ])
    ])
    const text = wszystko()
    expect(text).not.toMatch(/SEKR/)
    expect(text).not.toMatch(/ala@|tomek@/)
    expect(text).toContain('code=…&state=…')
    expect(ile('zadania')).toBe(4)
  })

  it('treść błędu traci adresy i klucze, a nazwy plików zostają', () => {
    expect(blad('TypeError: x at https://a.test/assets/gra-Ab12Cd34.js?t=1:10:5', 300)).toContain('gra-Ab12Cd34.js')
    expect(blad('klucz 0123456789abcdef0123456789abcdef nie pasuje', 300)).toBe('klucz … nie pasuje')
    expect(napis('a\u0000b\nc', 10)).toBe('a b c')
  })
})

describe('kto przyszedł i skąd', () => {
  it('boty mają nazwy, a zwykłe przeglądarki nie są botami', () => {
    expect(bot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe('Googlebot')
    expect(bot('curl/8.1')).toBe('Skrypt')
    expect(bot('Mozilla/5.0 (compatible; GPTBot/1.2)')).toBe('OpenAI')
    expect(bot('CosDziwnego-crawler/1.0')).toBe('Inny bot')
    expect(bot('')).toBe('Bez przedstawienia się')
    expect(bot(CHROME)).toBe('')
    expect(bot(TELEFON)).toBe('')
  })

  it('urządzenie, przeglądarka i system', () => {
    expect(opisz(CHROME)).toEqual({urzadzenie: 'komputer', przegladarka: 'Chrome 148', system: 'Windows'})
    expect(opisz(TELEFON)).toEqual({urzadzenie: 'telefon', przegladarka: 'Safari 20', system: 'iOS'})
  })

  it.each([
    ['utm_source=newsletter&utm_medium=email', '', 'email'],
    ['gclid=abc', 'google.com', 'platne-szukanie'],
    ['utm_source=facebook&utm_medium=paid_social', '', 'platne-spolecznosci'],
    ['ttclid=abc', 'tiktok.com', 'platne-spolecznosci'],
    ['fbclid=abc', '', 'spolecznosci'],
    ['', 'www.tiktok.com', 'spolecznosci'],
    ['', 't.co', 'spolecznosci'],
    ['', 'www.google.pl', 'szukanie'],
    ['', 'duckduckgo.com', 'szukanie'],
    ['', 'com.google.android.gm', 'email'],
    ['utm_source=ulotka&utm_campaign=targi', '', 'kampania'],
    ['', 'forum.kolej.example', 'polecenie'],
    ['', '', 'wprost']
  ])('źródło %s od %s to %s', (pytanie, host, kanal) => {
    expect(skadPrzyszedl(pytanie, host, host, false).kanal).toBe(kanal)
  })

  it('powrót z logowania i z kasy nie udaje nowego źródła', () => {
    expect(skadPrzyszedl('', 'accounts.google.com', 'accounts.google.com/o', false).kanal).toBe('wprost')
    expect(skadPrzyszedl('', 'checkout.stripe.com', 'checkout.stripe.com/c/pay', false).kanal).toBe('wprost')
    expect(skadPrzyszedl('', '', '/wiki', true).kanal).toBe('wewnatrz')
  })

  it('kraj bierze z pliku, a bez niego zgaduje z języka i mówi, że zgaduje', async () => {
    const plik = join(folder, 'kraje.csv')
    const szosty = '"2001:200::","2001:200:ffff:ffff:ffff:ffff:ffff:ffff","JP"'
    writeFileSync(plik, `5.172.224.0,5.172.255.255,PL\n8.8.8.0,8.8.8.255,US\nbzdura\n${szosty}\n`)
    const kraje = new Kraje()
    await kraje.wczytaj(plik)
    expect(kraje.ile).toBe(3)
    expect(kraje.skad('5.172.230.1', [])).toEqual({kraj: 'pl', pewny: true})
    expect(kraje.skad('::ffff:8.8.8.8', [])).toEqual({kraj: 'us', pewny: true})
    expect(kraje.skad('2001:200:1::5', [])).toEqual({kraj: 'jp', pewny: true})
    expect(kraje.skad('9.9.9.9', ['de-DE', 'de'])).toEqual({kraj: 'de', pewny: false})
    expect(new Kraje().skad('5.172.230.1', ['pl'])).toEqual({kraj: 'pl', pewny: false})
  })

  it('doba zaczyna się o północy w Warszawie, także w dniu zmiany czasu', () => {
    expect(data(dzienZ(Date.parse('2027-01-31T23:30:00Z')))).toBe('2027-02-01')
    expect(data(dzienZ(Date.parse('2027-07-31T21:59:00Z')))).toBe('2027-07-31')
    expect(data(dzienZ(Date.parse('2027-07-31T22:00:00Z')))).toBe('2027-08-01')
    const zmiana = zDaty('2027-03-28')!
    expect(new Date(polnoc(zmiana)).toISOString()).toBe('2027-03-27T23:00:00.000Z')
    expect(new Date(polnoc(zmiana + 1)).toISOString()).toBe('2027-03-28T22:00:00.000Z')
    expect(zDaty('2027-02-30')).toBeNull()
    expect(zDaty("'; DROP TABLE dni")).toBeNull()
  })
})

describe('wizyty', () => {
  it('dzielą się po pół godziny ciszy, a zwykłe klikanie ich nie dzieli', () => {
    z.przyjmij([
      zadanie(START, '/', {odsylacz: 'https://www.tiktok.com/@ktos'}),
      zadanie(START + 10 * MINUTA, '/wiki', {odsylacz: 'https://wykolejka.test/'}),
      zadanie(START + 10 * MINUTA + CISZA - 1, '/wiki/mijanki'),
      zadanie(START + 10 * MINUTA + CISZA * 3, '/graj')
    ])
    const w = wiersze('SELECT strony, kanal, zrodlo, koniec - start AS trwala FROM wizyty ORDER BY id')
    expect(w).toEqual([
      {strony: 3, kanal: 'spolecznosci', zrodlo: 'tiktok.com', trwala: 10 * MINUTA + CISZA - 1},
      {strony: 1, kanal: 'wprost', zrodlo: '', trwala: 0}
    ])
    expect(ile('goscie')).toBe(1)
  })

  it('otwarta gra nie pozwala się wizycie skończyć', () => {
    z.przyjmij([zadanie(START, '/graj'), weszla(START + 1000, 1, 77)])
    for (let m = 1; m <= 90; m++) z.przyjmij([['puls', {czas: START + m * MINUTA, graja: [[1, 3]]}]])
    z.przyjmij([zadanie(START + 91 * MINUTA, '/wiki'), wyszla(START + 92 * MINUTA, 1, 4)])
    expect(wiersze('SELECT strony, gracz, wynik FROM wizyty')).toEqual([{strony: 2, gracz: 77, wynik: 3}])
    expect(wiersze('SELECT trwa, powod, poziom_od, poziom_do, koniec - start AS ms FROM sesje')).toEqual([
      {trwa: 0, powod: 'zamknieta', poziom_od: 1, poziom_do: 4, ms: 92 * MINUTA - 1000}
    ])
    const [o] = wiersze<{sekundy: number; sesje: number}>('SELECT sekundy, sesje FROM obecnosc')
    expect(o).toEqual({sekundy: 92 * 60 - 1, sesje: 1})
  })

  it('człowiekiem jest dopiero ten, u kogo odezwał się skrypt albo gra, a bot zostaje botem', () => {
    z.przyjmij([
      zadanie(START, '/', {ip: '198.51.100.1'}),
      zadanie(START, '/', {ip: '198.51.100.2'}),
      jest(START + 500, '198.51.100.2'),
      zadanie(START, '/', {ip: '198.51.100.3', naglowki: naglowki('Googlebot/2.1')}),
      jest(START + 500, '198.51.100.3', 'Googlebot/2.1'),
      zadanie(START, '/wp-login.php', {ip: '198.51.100.4', status: 404})
    ])
    expect(wiersze('SELECT g.ip, w.kto, g.bot FROM wizyty w JOIN goscie g ON g.id = w.gosc ORDER BY g.ip')).toEqual([
      {ip: '198.51.100.1', kto: KTO.niepewny, bot: ''},
      {ip: '198.51.100.2', kto: KTO.czlowiek, bot: ''},
      {ip: '198.51.100.3', kto: KTO.bot, bot: 'Googlebot'},
      {ip: '198.51.100.4', kto: KTO.bot, bot: 'Szuka dziur'}
    ])
  })

  it('wczytanie na zapas, wiki w grze i pliki nie są odsłonami', () => {
    z.przyjmij([
      zadanie(START, '/graj'),
      zadanie(START + 1, '/wiki', {naglowki: naglowki(CHROME, {'sec-purpose': 'prefetch'})}),
      zadanie(START + 2, '/wiki/mijanki', {naglowki: naglowki(CHROME, {'sec-fetch-dest': 'iframe'})}),
      zadanie(START + 3, '/robots.txt'),
      zadanie(START + 4, '/api/uslugi')
    ])
    expect(wiersze('SELECT strony FROM wizyty')).toEqual([{strony: 1}])
    expect(wiersze('SELECT rodzaj FROM zadania ORDER BY id').map(r => r.rodzaj)).toEqual([1, 3, 7, 3, 2])
  })

  it('własne urządzenie, adres i postać da się wyłączyć ze statystyk i włączyć z powrotem', () => {
    z.przyjmij([zadanie(START), jest(START), zadanie(START, '/', {ip: '198.51.100.9', pomin: true})])
    // Z urządzenia właściciela nie zostaje nawet wizyta
    expect(wiersze('SELECT kto FROM wizyty ORDER BY id').map(r => r.kto)).toEqual([KTO.czlowiek])
    const wyklucz = (tak: boolean): void => z.przyjmij([['wyklucz', {rodzaj: 'ip', wartosc: '203.0.113.7', tak, czas: START}]])
    wyklucz(true)
    expect(wiersze('SELECT kto FROM wizyty WHERE id = 1')).toEqual([{kto: KTO.pominiety}])
    z.przyjmij([zadanie(START + 1, '/wiki')])
    expect(ile('zadania')).toBe(1)
    wyklucz(false)
    expect(wiersze('SELECT kto FROM wizyty WHERE id = 1')).toEqual([{kto: KTO.czlowiek}])
    z.przyjmij([
      ['wyklucz', {rodzaj: 'gracz', wartosc: '5', tak: true, czas: START}],
      weszla(START + 2, 1, 5),
      zdarzenie(START + 3, 'postac', 5)
    ])
    const dzien = dzienZ(START)
    const {teraz} = RAPORTY.przeglad(db, {od: dzien, do: dzien, kto: 'ludzie'})
    expect(teraz).toMatchObject({gracze: 0, nowe: 0, wizyty: 0})
    expect(ile('sesje') + ile('zdarzenia')).toBe(0)
  })

  it('wizyty da się znaleźć po każdej otwartej stronie, więc sprzeciw z wymyślonym słowem trafia do właściwej osoby', () => {
    z.przyjmij([
      zadanie(START, '/'),
      zadanie(START + 1, '/sprzeciw-marchewka', {status: 404}),
      zadanie(START + 2, '/wiki'),
      zadanie(START, '/', {ip: '198.51.100.9'})
    ])
    const dzien = dzienZ(START)
    const szukane = RAPORTY.wizyty(db, {od: dzien, do: dzien, kto: 'wszyscy', szukaj: '/Sprzeciw-march', kanal: '', strona: 0})
    expect(szukane.wizyty.map(w => w.ip)).toEqual(['203.0.113.7'])
  })

  it('czas na stronie dosyłany po kawałku to jeden pobyt, a nie kilka krótkich', () => {
    const czas = (kiedy: number, sekundy: number): Wpis => paczka(kiedy, [{t: 'czas', s: '/wiki', temu: 0, ile: sekundy}])
    z.przyjmij([zadanie(START, '/wiki'), zgoda(START + 1, true), czas(START + 2, 30), czas(START + 3, 50)])
    const dzien = dzienZ(START)
    expect(RAPORTY.strony(db, {od: dzien, do: dzien, kto: 'wszyscy'}).strony[0]).toMatchObject({czas: 80, pomiary: 1})
  })
})

describe('zgody', () => {
  it('bez zapisanej zgody serwer nie przyjmuje nic, cokolwiek powie przeglądarka', () => {
    z.przyjmij([zadanie(START), paczka(START, [KLIK]), zgoda(START + 1, true, {nr: INNY_NR}), paczka(START + 2, [KLIK])])
    expect(ile('zachowania')).toBe(0)
    z.przyjmij([paczka(START + 3, [KLIK], INNY_NR)])
    expect(ile('zachowania')).toBe(1)
  })

  it('odmowa, stara wersja pytania i sygnał GPC znaczą nie', () => {
    z.przyjmij([
      zgoda(START, false),
      paczka(START, [KLIK]),
      zgoda(START + 1, true, {wersja: WERSJA_ZGODY + 1}),
      paczka(START + 1, [KLIK]),
      zgoda(START + 2, true, {naglowki: naglowki(CHROME, {'sec-gpc': '1'})}),
      paczka(START + 2, [KLIK])
    ])
    expect(ile('zachowania')).toBe(0)
    expect(ile('osoby')).toBe(0)
    expect(wiersze('SELECT statystyki, gpc FROM zgody ORDER BY id')).toEqual([
      {statystyki: 0, gpc: 0},
      {statystyki: 0, gpc: 0},
      {statystyki: 0, gpc: 1}
    ])
    z.przyjmij([zgoda(START + 3, true), paczka(START + 4, [KLIK], NR, {'sec-gpc': '1'})])
    expect(ile('zachowania')).toBe(0)
  })

  it('po roku zgoda wygasa razem z tym, co zebrała', () => {
    z.przyjmij([zgoda(START, true), paczka(START, [KLIK])])
    z.przyjmij([paczka(START + 366 * DOBA, [KLIK])])
    expect(ile('zachowania')).toBe(1)
    sprzataj(START + 366 * DOBA)
    expect(ile('osoby')).toBe(0)
    expect(ile('zachowania')).toBe(0)
  })

  it('cofnięcie zabiera wszystko, co zebrano po zgodzie, a decyzje zostają bez śladu do osoby', () => {
    z.przyjmij([zadanie(START), zgoda(START, true), paczka(START + 1, [KLIK, KLIK]), zgoda(START + 2, false, {jak: 'cofniecie'})])
    expect(ile('zachowania')).toBe(0)
    expect(ile('osoby')).toBe(0)
    expect(wiersze('SELECT osoba FROM wizyty')).toEqual([{osoba: null}])
    expect(wiersze('SELECT statystyki, jak, slad FROM zgody ORDER BY id')).toEqual([
      {statystyki: 1, jak: 'wszystko', slad: null},
      {statystyki: 0, jak: 'cofniecie', slad: null}
    ])
    expect(wszystko()).not.toContain(NR)
  })

  it('po zgodzie dwa adresy tej samej przeglądarki to jedna osoba, z pierwszym źródłem', () => {
    z.przyjmij([
      zadanie(START, '/?utm_source=tiktok&utm_medium=social'),
      zgoda(START, true),
      paczka(START + 1, [KLIK]),
      zadanie(START + DOBA, '/', {ip: '198.51.100.20'}),
      paczka(START + DOBA, [KLIK], NR, {}, '198.51.100.20')
    ])
    expect(ile('goscie')).toBe(2)
    const dzien = dzienZ(START)
    expect(RAPORTY.przeglad(db, {od: dzien, do: dzien + 1, kto: 'ludzie'}).teraz).toMatchObject({goscie: 1, wizyty: 2})
    const [o] = wiersze<{pierwsze_zrodlo: string; ostatnie_zrodlo: string}>('SELECT pierwsze_zrodlo, ostatnie_zrodlo FROM osoby')
    expect(JSON.parse(o!.pierwsze_zrodlo)).toMatchObject({kanal: 'spolecznosci', zrodlo: 'tiktok'})
    expect(o!.ostatnie_zrodlo).toBe(o!.pierwsze_zrodlo)
  })

  it('popsute i obce wpisy przepadają, a dobre z tej samej paczki wchodzą', () => {
    const czas = {t: 'czas', s: '/', temu: 0, ile: 1e99}
    const zle = [null, 7, {t: 'haslo', s: '/', temu: 0}, {t: 'klik', s: 5, temu: 0}, {t: 'czas', s: '/', temu: -1}]
    z.przyjmij([zgoda(START, true), paczka(START, [...zle, czas, KLIK]), paczka(START, 'nie lista' as unknown as unknown[])])
    expect(wiersze('SELECT rodzaj, ile FROM zachowania ORDER BY id')).toEqual([
      {rodzaj: 'czas', ile: 1e7},
      {rodzaj: 'klik', ile: null}
    ])
  })
})

describe('zdarzenia i błędy', () => {
  it('to samo w jednej godzinie skleja się w jeden wiersz z licznikiem', () => {
    z.przyjmij([
      ...Array.from({length: 30}, (_, i) => zdarzenie(START + i * 1000, 'odmowa', 5, 'budynek|Brakuje {ile:zl}')),
      zdarzenie(START + 60 * MINUTA, 'odmowa', 5, 'budynek|Brakuje {ile:zl}'),
      zdarzenie(START, 'cel', 5, 'tor'),
      zdarzenie(START, 'cel', 5, 'tor')
    ])
    expect(wiersze('SELECT nazwa, ile FROM zdarzenia ORDER BY id')).toEqual([
      {nazwa: 'odmowa', ile: 30},
      {nazwa: 'odmowa', ile: 1},
      {nazwa: 'cel', ile: 1},
      {nazwa: 'cel', ile: 1}
    ])
  })

  it('ten sam błąd z innej wersji to dalej jeden błąd', () => {
    z.przyjmij([
      wpisBledu(START, 'at f (https://a.test/assets/gra-Ab12Cd34.js:10:5)'),
      wpisBledu(START + 1, 'at f (https://a.test/assets/gra-Zz98Yy76.js:12:9)')
    ])
    expect(ile('bledy')).toBe(1)
    expect(wiersze('SELECT ile FROM bledy_dni')).toEqual([{ile: 2}])
  })

  it('popsuty wpis nie zabiera ze sobą całej paczki', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const zly = (): Wpis => zdarzenie(START, 'cel', {} as unknown as number)
    z.przyjmij([zadanie(START), zly(), zadanie(START + 1)])
    z.przyjmij([zly()])
    expect(ile('zadania')).toBe(2)
    expect(log).toHaveBeenCalledTimes(1)
    log.mockRestore()
  })
})

describe('usuwanie i łączenie', () => {
  const zyje = (gracz: number, ip: string, nr: number, czas = START): (Wpis | Polecenie)[] => [
    zadanie(czas, '/graj', {ip}),
    weszla(czas, nr, gracz, {ip}),
    zdarzenie(czas, 'cel', gracz, 'tor'),
    zdarzenie(czas, 'zakup', gracz, 'bez-reklam', {grosze: 1999, waluta: 'pln'})
  ]

  it('usunięta postać zabiera wizyty, adres, sesje i zdarzenia, a wpłata zostaje bezimienna', () => {
    z.przyjmij([...zyje(5, '203.0.113.7', 1), ...zyje(6, '198.51.100.6', 2), zgoda(START, true), paczka(START, [KLIK])])
    z.przyjmij([['usun', 5]])
    // Wiadomość o wyjściu przychodzi już po usunięciu i nie może niczego odtworzyć
    z.przyjmij([['wyszla', {czas: START + MINUTA, nr: 1, powod: 'wylogowana', poziom: 2}]])
    expect(wiersze('SELECT ip FROM goscie')).toEqual([{ip: '198.51.100.6'}])
    for (const tabela of ['sesje', 'obecnosc', 'wizyty', 'zadania']) expect(ile(tabela), tabela).toBe(1)
    expect(ile('zachowania')).toBe(0)
    expect(wiersze('SELECT gracz, nazwa FROM zdarzenia ORDER BY id')).toEqual([
      {gracz: null, nazwa: 'zakup'},
      {gracz: 6, nazwa: 'cel'},
      {gracz: 6, nazwa: 'zakup'}
    ])
    expect(wszystko()).not.toContain('203.0.113.7')
  })

  it('ze wspólnej przeglądarki znikają tylko wizyty usuniętej osoby', () => {
    z.przyjmij([
      ...zyje(5, '203.0.113.7', 1),
      ['wyszla', {czas: START + 1, nr: 1, powod: 'zamknieta', poziom: 1}],
      ...zyje(6, '203.0.113.7', 2, START + 2 * CISZA)
    ])
    z.przyjmij([['usun', 5]])
    expect(wiersze('SELECT gracz FROM wizyty')).toEqual([{gracz: 6}])
    expect(wiersze('SELECT gracz FROM goscie')).toEqual([{gracz: 6}])
    expect(ile('zadania')).toBe(1)
  })

  it('lista usuniętych przy starcie dokańcza to, co przepadło razem z serwerem', () => {
    z.przyjmij(zyje(5, '203.0.113.7', 1))
    z = new Zapis(db, new Kraje(), START)
    expect(wiersze('SELECT trwa, powod FROM sesje')).toEqual([{trwa: 0, powod: 'awaria'}])
    z.przyjmij([['usuniete', [5, 99]]])
    expect(ile('sesje')).toBe(0)
    expect(ile('goscie')).toBe(0)
  })

  it('po połączeniu postaci wszystko należy do jednej, razem z pierwszym źródłem', () => {
    z.przyjmij([
      zadanie(START, '/graj?utm_source=tiktok&utm_medium=social'),
      weszla(START, 1, 5),
      ['puls', {czas: START + MINUTA, graja: [[1, 2]]}],
      ['wyszla', {czas: START + MINUTA, nr: 1, powod: 'zamknieta', poziom: 2}],
      weszla(START + 2 * MINUTA, 2, 6, {ip: '198.51.100.6'}),
      ['puls', {czas: START + 3 * MINUTA, graja: [[2, 7]]}],
      ['polacz', {z: 5, do: 6}],
      ['puls', {czas: START + 4 * MINUTA, graja: [[2, 7]]}]
    ])
    expect(wiersze('SELECT gracz, sekundy, sesje, poziom FROM obecnosc')).toEqual([{gracz: 6, sekundy: 180, sesje: 2, poziom: 7}])
    expect(wiersze('SELECT id, kanal FROM gracze')).toEqual([{id: 6, kanal: 'spolecznosci'}])
    expect(wiersze('SELECT DISTINCT gracz FROM sesje')).toEqual([{gracz: 6}])
    // Młodsza postać niczego w tym nie zmienia
    z.przyjmij([weszla(START + DOBA, 9, 8), ['polacz', {z: 8, do: 6}]])
    expect(wiersze('SELECT id, kanal FROM gracze')).toEqual([{id: 6, kanal: 'spolecznosci'}])
  })

  it('na prośbę znika wszystko, co przyszło z jednego adresu', () => {
    z.przyjmij([zadanie(START), zadanie(START, '/', {naglowki: naglowki(TELEFON)}), zadanie(START, '/', {ip: '198.51.100.6'})])
    z.przyjmij([['zapomnij', {rodzaj: 'ip', wartosc: '203.0.113.7'}]])
    expect(wiersze('SELECT ip FROM goscie')).toEqual([{ip: '198.51.100.6'}])
    expect(ile('zadania')).toBe(1)
  })
})

describe('porządki', () => {
  it('po roku szczegóły znikają, a sumy dni zostają', () => {
    z.przyjmij([
      zadanie(START),
      jest(START),
      weszla(START, 1, 5),
      zdarzenie(START, 'postac', 5),
      zdarzenie(START, 'zakup', 5, 'bez-reklam', {grosze: 1999, waluta: 'pln'}),
      ['wyszla', {czas: START + MINUTA, nr: 1, powod: 'zamknieta', poziom: 1}],
      zgoda(START, false)
    ])
    const potem = START + 366 * DOBA
    z.przyjmij([zadanie(potem, '/', {ip: '198.51.100.6'})])
    sprzataj(potem)
    expect(wiersze('SELECT ip FROM goscie')).toEqual([{ip: '198.51.100.6'}])
    for (const tabela of ['zadania', 'wizyty']) expect(ile(tabela), tabela).toBe(1)
    for (const tabela of ['sesje', 'zdarzenia', 'obecnosc']) expect(ile(tabela), tabela).toBe(0)
    expect(ile('zgody')).toBe(1)
    const dzien = dzienZ(START)
    const doba = RAPORTY.przeglad(db, {od: dzien, do: dzien + 1, kto: 'ludzie'}).dni[0]
    expect(doba).toMatchObject({goscie: 1, wizyty: 1, odslony: 1, gracze: 1, nowe: 1, sekundy: 60, sesje: 1, wplaty: {pln: 1999}})
    sprzataj(START + (DECYZJE_DNI + 1) * DOBA)
    expect(ile('zgody')).toBe(0)
  })

  it('za duży plik traci najpierw najstarsze doby, a dzisiejsza zostaje', () => {
    z.przyjmij([['ustaw', {co: 'limitMb', ile: 10}]])
    const dlugi = 'x '.repeat(190)
    for (let d = 0; d < 6; d++)
      z.przyjmij(
        Array.from({length: 3000}, (_, i) =>
          zadanie(START + d * DOBA + i, `/wiki/${d}-${i}`, {
            ip: `10.${d}.${i >> 8}.${i & 255}`,
            naglowki: naglowki(CHROME, {accept: `${dlugi}${d}-${i}`})
          })
        )
      )
    const teraz = START + 5 * DOBA + 60 * MINUTA
    expect(z.rozmiar()).toBeGreaterThan(10 * 1024 * 1024)
    sprzataj(teraz)
    expect(z.rozmiar()).toBeLessThan(10 * 1024 * 1024)
    const dni = wiersze<{dzien: number}>('SELECT DISTINCT dzien FROM zadania ORDER BY dzien').map(r => r.dzien)
    expect(dni.at(-1)).toBe(dzienZ(teraz))
    expect(dni.length).toBeLessThan(6)
    expect(wiersze("SELECT count(*) AS n FROM dni WHERE nazwa = 'zamkniety'")).toEqual([{n: 5}])
  }, 60_000)

  it('sumy dnia zgadzają się z tym, co liczą raporty', () => {
    z.przyjmij([
      zadanie(START),
      jest(START),
      zadanie(START, '/wiki', {ip: '198.51.100.6', naglowki: naglowki('Googlebot/2.1')}),
      weszla(START, 1, 5),
      zdarzenie(START, 'konto', 5, 'mail')
    ])
    const dzien = dzienZ(START)
    policzDzien(db, dzien)
    const suma = (nazwa: string, co: string): unknown =>
      wiersze('SELECT ile FROM dni WHERE dzien = ? AND nazwa = ? AND co = ?', dzien, nazwa, co)[0]?.ile
    expect(suma('goscie', '1')).toBe(1)
    expect(suma('goscie', '2')).toBe(1)
    expect(suma('gracze', '')).toBe(1)
    expect(suma('zdarzenie', 'konto')).toBe(1)
    expect(suma('kanal', 'wprost')).toBe(1)
  })
})

describe('raporty', () => {
  it('każdy działa na pustej bazie i na takiej, w której coś jest', () => {
    const dzien = dzienZ(START)
    const widok = {od: dzien - 6, do: dzien, kto: 'ludzie' as const}
    const licz = (): unknown[] => [
      RAPORTY.przeglad(db, widok),
      RAPORTY.naZywo(db, {teraz: START + MINUTA, kto: 'wszyscy'}),
      RAPORTY.wizyty(db, {...widok, szukaj: 'wi%_', kanal: 'szukanie', strona: 0}),
      RAPORTY.gosc(db, {id: 1}),
      RAPORTY.zrodla(db, widok),
      RAPORTY.strony(db, widok),
      RAPORTY.gracze(db),
      RAPORTY.gracz(db, {id: 5}),
      RAPORTY.gra(db, {...widok, dzis: dzien}),
      RAPORTY.technika(db, widok),
      RAPORTY.zgody(db, {...widok, teraz: START}),
      RAPORTY.sprzedaz(db, {...widok, proba: false}),
      RAPORTY.ustawienia(db)
    ]
    licz()
    z.przyjmij([
      zadanie(START - 2 * DOBA, '/?utm_source=ulotka&utm_campaign=targi'),
      jest(START - 2 * DOBA),
      weszla(START - 2 * DOBA, 1, 5),
      zdarzenie(START - 2 * DOBA, 'postac', 5),
      zdarzenie(START - 2 * DOBA + 5 * MINUTA, 'cel', 5, 'tor', {ile: 300}),
      wyszla(START - 2 * DOBA + 10 * MINUTA, 1, 2),
      zadanie(START - DOBA, '/graj'),
      weszla(START - DOBA, 2, 5, {nowa: false}),
      wyszla(START - DOBA + MINUTA, 2, 2, 'cisza'),
      zadanie(START, '/graj'),
      weszla(START, 3, 5, {nowa: false}),
      zgoda(START, true),
      paczka(START, [KLIK, {t: 'vital', s: '/', temu: 0, co: 'LCP', ile: 1200}, {t: 'panel', s: '/graj', temu: 0, co: 'sklep', ile: 9}]),
      ['zdrowie', {czas: START, ...ZDROWIE}]
    ])
    licz()
    const gra = RAPORTY.gra(db, {...widok, dzis: dzien})
    expect(gra.cele).toEqual([{co: 'tor', gracze: 1, sekundy: 300}])
    expect(gra.kohorty).toEqual([{dzien: dzien - 2, nowych: 1, wrocilo: [1, null, null, null, null]}])
    expect(gra.aktywni.at(-1)).toEqual({dzien, dau: 1, wau: 1, mau: 1})
    expect(RAPORTY.zrodla(db, widok).kampanie[0]).toMatchObject({co: 'ulotka / – / targi', grala: 1, postac: 1})
    expect(RAPORTY.naZywo(db, {teraz: START + MINUTA, kto: 'ludzie'}).graja).toHaveLength(1)
    expect(RAPORTY.gosc(db, {id: 1})!.os.length).toBeGreaterThan(8)
    expect(RAPORTY.technika(db, widok).vitals).toEqual([{wgrze: 0, co: 'LCP', p75: 1200, n: 1}])
  })

  it('sprzedaż liczy ludzi i pieniądze krok po kroku, a prób nie miesza z prawdą', () => {
    const dzien = dzienZ(START)
    const pln = (grosze: number): object => ({grosze, waluta: 'pln'})
    z.przyjmij([
      zadanie(START, '/graj'),
      zgoda(START, true),
      wGrze(
        paczka(START, [
          {t: 'klik', s: '/graj', temu: 0, co: 'Zobacz bilet', cel: 'bilet:auto:bugatka'},
          {t: 'klik', s: '/graj', temu: 0, co: 'Zobacz bilet', cel: 'bilet:auto:bugatka'}
        ])
      ),
      // Pierwszy najpierw zakładał konto, drugi miał je od dawna i się rozmyślił
      zdarzenie(START, 'bez-konta', 1, 'bilet'),
      zdarzenie(START, 'kasa', 1, 'bilet'),
      zdarzenie(START, 'kasa', 2, 'bilet'),
      zdarzenie(START, 'kasa', 2, 'bilet'),
      zdarzenie(START, 'zamowienie', 1, 'bilet', pln(1499)),
      zdarzenie(START, 'zakup', 1, 'bilet', pln(1499)),
      zdarzenie(START, 'zakup', 1, 'bilet-dalej', pln(1499)),
      zdarzenie(START, 'zwrot', 1, 'bilet', pln(700)),
      zdarzenie(START, 'bilet', 3, 'kod', {ile: 3}),
      zdarzenie(START, 'zakup-probny', 9, 'bilet', pln(1499)),
      zdarzenie(START, 'bilet-probny', 9, 'rezygnacja')
    ])
    const r = RAPORTY.sprzedaz(db, {od: dzien, do: dzien, proba: false})
    expect(r.chetni).toEqual([{co: 'bilet', gracze: 2}])
    expect(r.kroki).toContainEqual({nazwa: 'kasa', co: 'bilet', razy: 3, ile: 3, gracze: 2})
    expect(r.kroki).toContainEqual({nazwa: 'bilet', co: 'kod', razy: 1, ile: 3, gracze: 1})
    expect(r.kwoty).toEqual([
      {nazwa: 'zakup', co: 'bilet', waluta: 'pln', suma: 1499},
      {nazwa: 'zakup', co: 'bilet-dalej', waluta: 'pln', suma: 1499},
      {nazwa: 'zwrot', co: 'bilet', waluta: 'pln', suma: 700}
    ])
    expect(r.dni).toEqual([{dzien, n: 2, odnowienia: 1}])
    expect(r.kusi).toEqual([{rzecz: 'auto:bugatka', n: 2, osoby: 1}])
    const proby = RAPORTY.sprzedaz(db, {od: dzien, do: dzien, proba: true})
    expect(proby.kroki.map(k => [k.nazwa, k.co])).toEqual([
      ['zakup', 'bilet'],
      ['bilet', 'rezygnacja']
    ])
    expect(proby.kwoty).toEqual([{nazwa: 'zakup', co: 'bilet', waluta: 'pln', suma: 1499}])
  })

  it('szukanie nie traktuje procentu ani cudzysłowu inaczej niż innych znaków', () => {
    z.przyjmij([zadanie(START, '/wiki'), jest(START)])
    const dzien = dzienZ(START)
    const szukaj = (szukaj: string): number => RAPORTY.wizyty(db, {od: dzien, do: dzien, kto: 'ludzie', szukaj, kanal: '', strona: 0}).razem
    expect(szukaj('203.0.113')).toBe(1)
    expect(szukaj('WIKI')).toBe(1)
    expect(szukaj('%')).toBe(0)
    expect(szukaj("' OR 1=1 --")).toBe(0)
  })
})
