import {createHmac, randomBytes, randomInt, timingSafeEqual} from 'node:crypto'
import {type Decyzja, KOD_CYFR, type PoHasle, type StanKonta, type Wynik, type Znaleziona} from '../../shared/konto.ts'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {DEFAULT, isLang, type LangId} from '../../shared/i18n/jezyki.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {polaczoneStatystyki, zdarzenie} from '../analityka.ts'
import {adresWyjscia, type Dostawca, ktoWrocil, los, noweWyjscie, wlaczony, type Wyjscie} from '../dostawcy.ts'
import {type Game, Refusal} from '../game.ts'
import {pasuje, przestarzaly, slabe, zajete, zaszyfruj} from '../hasla.ts'
import {ORIGIN, otwarte} from '../klucze.ts'
import {
  type Account,
  accountBy,
  accountWith,
  addDevice,
  addWays,
  createAccount,
  deviceName,
  devicesOf,
  dropDevice,
  dropWay,
  hold,
  mailsOf,
  setPassword,
  shelve,
  type Way,
  waysOf
} from '../konta.ts'
import {blend, cardOf, emptyHanded, handOverPurchases, merge, retire, sweepCopies, whyNot} from '../laczenie.ts'
import {sendCode} from '../listy.ts'
import {canSend} from '../poczta.ts'
import type {Player} from '../types.ts'
import {eraseEverything} from '../usuwanie.ts'
import {Hamulec, skad, skrotMiejsca, Zwloka} from './hamulec.ts'
import {body, json, type Prosba, type Trasa} from './index.ts'

/*
 * Każde logowanie ma dwa kroki. Najpierw urządzenie udowadnia, kim jest człowiek (kod z listu, hasło, powrót z Google albo
 * Facebooka), a potem to samo urządzenie, podpisane swoim kluczem, mówi, co z tym zrobić. Dowód zdobyty na jednym
 * urządzeniu nic nie daje na drugim, więc podesłany link nikogo nie zaloguje na cudze konto ani nie odda swojego.
 *
 * Zakładanie konta z hasłem i „nie pamiętam hasła” to jedno i to samo: kod z listu, a razem z nim nowe hasło. Dlatego nikt
 * nie dowie się stąd, czy pod danym adresem jest już konto, a adres bez kodu niczego nie zajmuje.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const KOD_MS = 10 * MINUTE
/** Tyle razy wolno wpisać kod, zanim przepadnie */
const PROBY = 5
/** Tyle czeka decyzja, co zrobić z dwiema postaciami */
const NAMYSL_MS = 30 * MINUTE

/** Rzeczy na chwilę: same znikają, gdy minie ich czas */
class Schowek<T> {
  readonly #all = new Map<string, {until: number; value: T}>()

  put(key: string, value: T, ms: number): void {
    const now = Date.now()
    for (const [old, {until}] of this.#all) if (until <= now) this.#all.delete(old)
    this.#all.set(key, {until: now + ms, value})
  }

  see(key: string): T | undefined {
    const one = this.#all.get(key)
    return one && one.until > Date.now() ? one.value : undefined
  }

  /** Wyjąć można tylko raz */
  take(key: string): T | undefined {
    const value = this.see(key)
    this.#all.delete(key)
    return value
  }
}

interface Kod {
  mail: string
  hash: Buffer
  left: number
  /** Skrót hasła, które zacznie działać razem z kodem */
  haslo?: string
}

/** Co już wiadomo o człowieku na tym urządzeniu */
interface Dowod {
  ways: Way[]
  /** Skrót nowego hasła: trafi na konto, gdy będzie wiadomo, na które */
  haslo?: string
  /** Wszedł samym hasłem, więc ten dowód jest wart tyle, co ono: po zmianie hasła przepada */
  wszedl?: {konto: number; haslo: string}
}

/** Klucz urządzenia -> kod, o który prosiło */
const kody = new Schowek<Kod>()
/** `state` -> kto i z którego urządzenia wyszedł do dostawcy */
const wyjscia = new Schowek<Wyjscie & {key: string; lang: LangId}>()
/** Bilet z powrotu -> dowody i urządzenie, które wolno nimi zalogować */
const bilety = new Schowek<{key: string; ways: Way[]}>()
/** Klucz urządzenia -> dowody, które już sprawdziliśmy */
const dowody = new Schowek<Dowod>()

const pieprz = randomBytes(32)
const skrot = (key: string, code: string): Buffer => createHmac('sha256', pieprz).update(`${key}:${code}`).digest()

/** Piętnaście listów po pięć prób to na dobę 75 strzałów w milion: tyle ma ktoś, kto zgaduje kod do jednego adresu */
const listyAdres = new Hamulec(15, DAY)
/** Mniej niż wyżej, żeby jedna złośliwa osoba nie zabrała komuś wszystkich listów na dziś */
const listyAdresSkad = new Hamulec(8, DAY)
const listyKlucz = new Hamulec(6, HOUR)
const listySkad = new Hamulec(12, HOUR)
/** Żeby jedna osoba nie wysłała całej dziennej porcji serwera */
const listySkadDoba = new Hamulec(30, DAY)
/** Żeby z jednego miejsca nie dało się próbować wszystkich adresów po kolei */
const zleSkad = new Hamulec(30, HOUR)
const wyjsciaSkad = new Hamulec(60, HOUR)
const reszta = new Hamulec(120, HOUR)
/** Hasła sprawdzane z jednego miejsca, do wszystkich kont razem. Osobno od kodów: kod z listu ma działać zawsze. */
const haslaSkad = new Hamulec(60, HOUR)
/** Pomyłki z jednego miejsca przy jednym koncie */
const pudlaTu = new Zwloka(5, 15_000, HOUR)
/** To samo ze wszystkich miejsc naraz. Krócej, bo na to czekanie trafia też właściciel, gdy ktoś go nęka. */
const pudlaWszedzie = new Zwloka(30, 5_000, 5 * MINUTE)
/** Stąd ktoś wszedł już na to konto jak trzeba, więc cudze pomyłki go nie spowalniają */
const swojskie = new Schowek<true>()
const SWOJSKIE_MS = 30 * DAY

const MAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?=.{4,190}$)[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/

/** Powód, który zobaczy gracz */
class Nie extends Error {
  readonly status: number
  readonly reason: Msg
  constructor(status: number, reason: Msg) {
    super()
    this.status = status
    this.reason = reason
  }
}
const nie = (status: number, reason: Msg): never => {
  throw new Nie(status, reason)
}
const ZA_DUZO = 'Za dużo prób naraz. Odpocznij chwilę i spróbuj znowu.'
const PRZEPADLO = 'Minęło za dużo czasu. Zaloguj się jeszcze raz.'

/** /api/konto/… : logowanie, kody z listu, powroty z Google i Facebooka */
export const konta: Trasa = async ask => {
  const {pathname} = ask.url
  const {method} = ask.req
  const back = /^\/api\/konto\/powrot\/(google|facebook)$/.exec(pathname)?.[1] as Dostawca | undefined
  if (back) return method === 'GET' && wlaczony(back) ? powrot(ask, back) : false
  const what = /^\/api\/konto(?:\/([a-z]+))?$/.exec(pathname)
  if (!what) return false
  const run = method === 'GET' && !what[1] ? opis : method === 'POST' && what[1] ? CZYNNOSCI[what[1]] : undefined
  if (!run) return false
  try {
    const {key, req, res, game} = ask
    if (!key) return nie(401, 'Najpierw otwórz grę')
    sweepCopies(game)
    const said = method === 'POST' ? await read(ask) : {}
    json(res, 200, await run({ask, key, said, place: skad(req)}))
  } catch (error) {
    if (error instanceof Nie) json(ask.res, error.status, {error: error.reason})
    else if (error instanceof Refusal) json(ask.res, 409, {error: error.message})
    else throw error
  }
  return true
}

interface Wolanie {
  ask: Prosba
  key: string
  said: Record<string, unknown>
  place: string
}

async function read({req}: Prosba): Promise<Record<string, unknown>> {
  const text = String(await body(req, 4096))
  try {
    const said: unknown = JSON.parse(text || '{}')
    if (said && typeof said === 'object') return said as Record<string, unknown>
  } catch {
    // Odpowiedź niżej jest ta sama
  }
  return nie(400, 'Serwer nic z tego nie rozumie')
}

const langOf = (said: Record<string, unknown>): LangId => (isLang(said.lang) ? said.lang : DEFAULT)

/** Od pytania do odpowiedzi mogło się wydarzyć wszystko, więc gracza szukamy tuż przed użyciem */
const whoHas = (g: Game, key: string): Player | null => g.world.players.get(g.world.playersByKey.get(key) ?? -1) ?? null

/** Bez listów nie byłoby jak potwierdzić adresu ani odzyskać hasła, więc nie ma wtedy ani kodów, ani haseł */
const zPoczta = (): void => void (otwarte().mail || nie(404, 'Poczta tu nie dochodzi'))

function adres(said: Record<string, unknown>): string {
  const mail = typeof said.mail === 'string' ? said.mail.trim().toLowerCase() : ''
  return MAIL.test(mail) ? mail : nie(400, 'To nie wygląda na adres e-mail')
}

const tekst = (value: unknown): string => (typeof value === 'string' ? value : nie(400, 'Serwer nic z tego nie rozumie'))

/** Nowe hasło, o ile nie zgadnie go pierwszy lepszy */
function nowe(value: unknown, maile: readonly string[]): string {
  const haslo = tekst(value)
  const zle = slabe(haslo, maile)
  return zle ? nie(400, zle) : haslo
}
const bezTloku = (): void => void (zajete() && nie(503, 'Dużo osób loguje się naraz. Spróbuj za chwilę.'))

/**
 * Jedno sprawdzenie hasła razem z liczeniem pomyłek. `kto` to adres z formularza, a nie konto: odpowiedź, czas i limity
 * mają być takie same także wtedy, gdy pod tym adresem nikogo nie ma.
 */
async function zgadza(place: string, kto: string, haslo: string, zapisane: string | undefined): Promise<boolean> {
  const tu = `${place} ${kto}`
  const czekaj = Math.max(pudlaTu.ile(tu), swojskie.see(tu) ? 0 : pudlaWszedzie.ile(kto))
  if (czekaj > 0) {
    const s = Math.ceil(czekaj / 1000)
    nie(
      429,
      s <= 90
        ? msg('Za dużo pomyłek. Spróbuj za {n} s albo wejdź kodem z listu.', {n: s})
        : msg('Za dużo pomyłek. Spróbuj za {n} min albo wejdź kodem z listu.', {n: Math.ceil(s / 60)})
    )
  }
  if (!haslaSkad.wolno(place)) nie(429, 'Za dużo prób z tego miejsca. Wejdź kodem z listu albo spróbuj za godzinę.')
  bezTloku()
  haslaSkad.bierz(place)
  pudlaTu.bierz(tu)
  pudlaWszedzie.bierz(kto)
  if (!(await pasuje(haslo, zapisane))) return false
  pudlaTu.zapomnij(tu)
  pudlaWszedzie.zapomnij(kto)
  swojskie.put(tu, true, SWOJSKIE_MS)
  return true
}

const CZYNNOSCI: Record<string, (w: Wolanie) => unknown> = {
  /** List z kodem. Z `haslo` kod założy konto z tym hasłem albo zmieni hasło na koncie, które już jest. */
  mail: async ({key, said, place}) => {
    zPoczta()
    const mail = adres(said)
    // Odrzucone hasło nie ma zjadać listów, więc sprawdza się je przed hamulcami
    const wpisane = said.haslo === undefined ? null : nowe(said.haslo, [mail])
    const brakes: [Hamulec, string][] = [
      [listySkad, place],
      [listySkadDoba, place],
      [listyKlucz, key],
      [listyAdres, mail],
      [listyAdresSkad, `${place} ${mail}`]
    ]
    if (!brakes.every(([brake, who]) => brake.wolno(who))) nie(429, ZA_DUZO)
    if (!canSend()) nie(503, 'Poczta ma na dziś dość listów. Spróbuj inaczej albo jutro.')
    if (wpisane !== null) bezTloku()
    for (const [brake, who] of brakes) brake.bierz(who)
    const haslo = wpisane === null ? null : await zaszyfruj(wpisane)
    const code = String(randomInt(10 ** KOD_CYFR)).padStart(KOD_CYFR, '0')
    const request = los(9)
    kody.put(key, {mail, hash: skrot(key, code), left: PROBY, ...(haslo && {haslo})}, KOD_MS)
    try {
      await sendCode(mail, langOf(said), code, request, haslo !== null)
    } catch (error) {
      console.error('[konta] list', error instanceof Error ? error.message : error)
      nie(502, 'List nie wyszedł. Spróbuj za chwilę.')
    }
    // Ani słowa o tym, czy takie konto już jest
    return {prosba: request}
  },

  kod: ({ask, key, said, place}) => {
    const known = kody.see(key) ?? nie(410, 'Ten kod już nie działa. Poproś o nowy.')
    if (!zleSkad.wolno(place)) nie(429, ZA_DUZO)
    const code = typeof said.kod === 'string' ? said.kod.replaceAll(/\D/g, '') : ''
    if (!timingSafeEqual(skrot(key, code), known.hash)) {
      zleSkad.bierz(place)
      if (--known.left <= 0) {
        kody.take(key)
        nie(410, 'Pięć pudeł. Poproś o nowy kod.')
      }
      nie(400, 'To nie ten kod')
    }
    kody.take(key)
    swojskie.put(`${place} ${known.mail}`, true, SWOJSKIE_MS)
    return settle(ask, key, {ways: [{kind: 'mail', id: known.mail}], ...(known.haslo && {haslo: known.haslo})})
  },

  /** Logowanie hasłem, bez czekania na list */
  haslo: async ({ask, key, said, place}) => {
    zPoczta()
    const mail = adres(said)
    const haslo = tekst(said.haslo)
    const ways: Way[] = [{kind: 'mail', id: mail}]
    const w = ask.game.world
    const a = accountBy(w, ways)
    const zapisane = a?.haslo
    const dobre = await zgadza(place, mail, haslo, zapisane)
    // Skrót liczył się chwilę: w tym czasie ktoś mógł zmienić hasło, odpiąć adres albo usunąć konto
    if (!dobre || !a || !zapisane || a.haslo !== zapisane || accountBy(w, ways) !== a)
      return nie(403, 'E-mail albo hasło się nie zgadza. Możesz też wejść kodem z listu.')
    if (przestarzaly(zapisane) && !zajete()) {
      const mocniejsze = await zaszyfruj(haslo)
      if (a.haslo === zapisane) {
        a.haslo = mocniejsze
        w.touch('konto', a)
      }
    }
    return settle(ask, key, {ways, wszedl: {konto: a.id, haslo: a.haslo}})
  },

  /** Hasło ustawiane w panelu: pierwsze od ręki, a każde następne dopiero po podaniu poprzedniego */
  nowehaslo: async ({ask: {game: g}, key, said, place}): Promise<PoHasle> => {
    zPoczta()
    const mine = (): Account => accountWith(g.world, whoHas(g, key)) ?? nie(409, 'To urządzenie nie jest zalogowane')
    const a = mine()
    const stare = a.haslo
    const maile = mailsOf(a)
    if (!maile.length) nie(409, 'Hasło działa razem z e-mailem, więc najpierw go dodaj.')
    const swieze = nowe(said.nowe, maile)
    if (!reszta.bierz(place)) nie(429, ZA_DUZO)
    if (stare && !(await zgadza(place, `konto ${a.id}`, tekst(said.stare), stare))) nie(403, 'Obecne hasło się nie zgadza')
    bezTloku()
    const haslo = await zaszyfruj(swieze)
    if (mine() !== a || a.haslo !== stare) nie(409, 'Hasło właśnie zmieniło się gdzie indziej. Spróbuj jeszcze raz.')
    const inne = setPassword(g, a, haslo, key)
    return {...stan(a, key), inne}
  },

  google: w => wyjscie(w, 'google'),
  facebook: w => wyjscie(w, 'facebook'),

  bilet: ({ask, key, said}) => {
    const ticket = bilety.take(typeof said.bilet === 'string' ? said.bilet : '')
    if (!ticket) return nie(410, 'To logowanie już przepadło. Spróbuj jeszcze raz.')
    // Ktoś wrócił od dostawcy z cudzym zaproszeniem: nie dostaje ani on, ani ten, kto je wysłał
    if (ticket.key !== key) return nie(403, 'To logowanie zaczęło się na innym urządzeniu. Zacznij je tutaj.')
    return settle(ask, key, {ways: ticket.ways})
  },

  /** Po wejściu do gry: dowód już jest, brakowało tylko postaci */
  dalej: ({ask, key}) => settle(ask, key, dowod(ask.game, key)),

  wybor: ({ask, key, said}) => {
    const known = dowod(ask.game, key)
    const what = said.co as Decyzja
    if (what !== 'polacz' && what !== 'konto' && what !== 'tu') nie(400, 'Serwer nic z tego nie rozumie')
    return decide(ask, key, known, what, said.twarz === 'tu')
  },

  /** Wklejony kod: czyja to postać, zanim przeglądarka się na nią przesiądzie. Literówka nie zakłada nowej. */
  postac: ({ask: {game: g}, key, place}): Znaleziona => {
    if (!zleSkad.wolno(place)) nie(429, ZA_DUZO)
    const p = whoHas(g, key)
    if (!p) {
      zleSkad.bierz(place)
      return nie(404, 'Nie ma postaci z takim kodem. Sprawdź, czy jest cały.')
    }
    return {name: p.name, look: p.look, country: p.country ?? '', level: p.level}
  },

  wyloguj: ({ask: {game: g}, key, said}) => {
    const a = accountWith(g.world, whoHas(g, key)) ?? nie(409, 'To urządzenie nie jest zalogowane')
    if (said.co === 'tu') dropDevice(g, a, key)
    else for (const d of a.devices) if (d.key !== key && (said.co === 'inne' || d.key.slice(0, 12) === said.co)) dropDevice(g, a, d.key)
    return stan(a, key)
  },

  odepnij: ({ask: {game: g}, key, said}) => {
    const a = accountWith(g.world, whoHas(g, key)) ?? nie(409, 'To urządzenie nie jest zalogowane')
    if (!dropWay(g, a, String(said.sposob))) nie(409, 'To ostatni sposób. Najpierw dodaj inny.')
    return stan(a, key)
  },

  usun: ({ask: {game: g, req}, key, said, place}) => {
    if (said.tak !== true) nie(400, 'Serwer nic z tego nie rozumie')
    const p = whoHas(g, key) ?? nie(404, 'Na tym urządzeniu nikogo nie ma')
    if (!reszta.bierz(place)) nie(429, ZA_DUZO)
    dowody.take(key)
    eraseEverything(g, p, skrotMiejsca(req))
    return {}
  }
}

const stan = (a: Account | undefined, key: string): StanKonta => ({
  sposoby: a ? waysOf(a) : [],
  urzadzenia: a ? devicesOf(a, key) : [],
  haslo: a?.haslo !== undefined
})
const opis = ({ask: {game: g}, key}: Wolanie): StanKonta => stan(accountWith(g.world, whoHas(g, key)), key)

// --- Google i Facebook ---

function wyjscie({key, said, place}: Wolanie, who: Dostawca): {url: string} {
  if (!wlaczony(who)) nie(404, 'Tego sposobu tu nie ma')
  if (!wyjsciaSkad.bierz(place)) nie(429, ZA_DUZO)
  const lang = langOf(said)
  const out = noweWyjscie(who)
  const state = los()
  wyjscia.put(state, {...out, key, lang}, KOD_MS)
  return {url: adresWyjscia(out, state, lang)}
}

/** Przeglądarka wraca bez klucza, więc nikogo tu nie logujemy: dostaje tylko jednorazowy bilet i oddaje go sama gra */
async function powrot({url, res}: Prosba, who: Dostawca): Promise<true> {
  const from = wyjscia.take(url.searchParams.get('state') ?? '')
  const go = (ticket: string): true => {
    res
      .writeHead(302, {
        location: `${ORIGIN}${addressOf('gra', from?.lang ?? DEFAULT)}#bilet=${ticket}`,
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer'
      })
      .end()
    return true
  }
  const code = url.searchParams.get('code')
  // Rozmyślił się na stronie dostawcy
  if (!from || from.who !== who || !code) return go('nic')
  try {
    const ways = await ktoWrocil(from, code)
    const ticket = los()
    bilety.put(ticket, {key: from.key, ways}, 5 * MINUTE)
    return go(ticket)
  } catch (error) {
    console.error('[konta] powrót', error instanceof Error ? error.message : 'błąd')
    return go('blad')
  }
}

// --- Dowód jest, co dalej ---

const nameOf = ({req}: Prosba): string => deviceName(String(req.headers['user-agent'] ?? ''))

/** Dowód, który ciągle jest coś wart */
function dowod(g: Game, key: string): Dowod {
  const known = dowody.see(key) ?? nie(410, PRZEPADLO)
  const {wszedl} = known
  if (!wszedl) return known
  const a = accountBy(g.world, known.ways)
  return a?.id === wszedl.konto && a.haslo === wszedl.haslo ? known : nie(410, PRZEPADLO)
}

/** Do statystyk: którym sposobem ktoś wszedł */
const sposob = ({ways, haslo, wszedl}: Dowod): string => (haslo || wszedl ? 'haslo' : (ways[0]?.kind ?? ''))

function done(g: Game, key: string, a: Account, {haslo}: Dowod, zmiana: boolean): Wynik {
  dowody.take(key)
  const inne = haslo ? setPassword(g, a, haslo, key) : 0
  return {stan: 'gotowe', zmiana, ...(inne && {inne})}
}

/** Konto z tym dowodem. To, któremu nowy świat zabrał postać, przechodzi na tę stąd. */
function find(g: Game, p: Player | null, ways: readonly Way[]): {account?: Account; mine?: Account} {
  const w = g.world
  const mine = accountWith(w, p)
  const account = accountBy(w, ways)
  if (!account || w.players.has(account.player)) return {account, mine}
  if (p && !mine) {
    hold(g, account, p)
    return {account, mine: account}
  }
  if (p) {
    w.konta.delete(account.id)
    w.forget('konto', account.id)
  }
  return {mine}
}

function settle(ask: Prosba, key: string, known: Dowod): Wynik {
  const {game: g} = ask
  const {ways} = known
  const p = whoHas(g, key)
  const {account, mine} = find(g, p, ways)
  if (!account) {
    if (!p) {
      dowody.put(key, known, NAMYSL_MS)
      return {stan: 'nieznane'}
    }
    if (mine) {
      addWays(g, mine, ways)
      // Stare konto przepadło razem ze starym światem, ale hasło, które właśnie zadziałało, ma działać dalej
      if (known.wszedl) mine.haslo ??= known.wszedl.haslo
      return done(g, key, mine, known, false)
    }
    const a = createAccount(g, p, key, nameOf(ask), ways)
    zdarzenie('konto', {gracz: p.id, co: sposob(known)})
    return done(g, key, a, known, false)
  }
  const theirs = g.world.players.get(account.player)!
  if (!p || p === theirs || (!mine && emptyHanded(g, p))) {
    if (p && p !== theirs) {
      retire(g, p)
      handOverPurchases(g, p, theirs)
      g.world.removePlayer(p)
      polaczoneStatystyki(p.id, theirs.id)
    }
    addDevice(g, account, key, nameOf(ask))
    addWays(g, account, ways)
    zdarzenie('logowanie', {gracz: theirs.id, co: sposob(known)})
    return done(g, key, account, known, p !== theirs)
  }
  dowody.put(key, known, NAMYSL_MS)
  return {
    stan: 'wybor',
    tu: cardOf(g, p),
    konto: cardOf(g, theirs),
    razem: cardOf(g, blend(g, theirs, p, theirs), [theirs.id, p.id]),
    czemu: whyNot(g, theirs, p),
    dwaKonta: !!mine
  }
}

function decide(ask: Prosba, key: string, known: Dowod, what: Decyzja, myFace: boolean): Wynik {
  const {game: g} = ask
  const {ways} = known
  const p = whoHas(g, key)
  const {account, mine} = find(g, p, ways)
  const theirs = account && g.world.players.get(account.player)
  // Od pokazania wyboru coś się zmieniło i nie ma już między czym wybierać
  if (!p || !account || !theirs || p === theirs) return settle(ask, key, known)
  if (what === 'polacz') merge(g, theirs, p, myFace ? p : theirs)
  else if (what === 'konto') {
    // Kto ma tu drugie konto, zostawia je w spokoju i tylko się przesiada
    if (!mine) {
      retire(g, p)
      handOverPurchases(g, p, theirs)
      shelve(g, p)
    }
  } else {
    if (mine) return nie(409, 'Obie postacie mają swoje konta. Połącz je albo przejdź na tamto.')
    retire(g, theirs)
    retire(g, p)
    handOverPurchases(g, theirs, p)
    shelve(g, theirs)
    hold(g, account, p)
  }
  addDevice(g, account, key, nameOf(ask))
  addWays(g, account, ways)
  zdarzenie('logowanie', {gracz: account.player, co: sposob(known)})
  return done(g, key, account, known, true)
}
