import {reactive, watch} from 'vue'
import type {Decyzja, PoHasle, Sposob, StanKonta, Wybor, Wynik, Znaleziona} from '../shared/konto.ts'
import {lang, tr} from '../shared/i18n/tlumacz.ts'
import {DAWNA} from '../shared/przenosiny.ts'
import {connect, enterAgain, swap} from './net.ts'
import {forgetMe, poznaj, profile, secretKey, useKey} from './profile.ts'
import {openPanel, toast, ui} from './state.ts'
import {pytaj, uslugi} from './uslugi.ts'

/** Zapamiętane w przeglądarce: jest zalogowana. Po tym poznaje, że ktoś ją wylogował. */
const ZNAK = 'wykolejka-konto'
/** Numer ostatniej prośby o list, żeby odnośnik z listu wiedział, że trafił do siebie */
const LIST = 'wykolejka-list'

/** Postać, która przyjechała ze starego adresu, a tutaj ktoś już gra inną. Decyzja zapada na ekranie startowym. */
export const dawna = (): string | null => {
  try {
    return sessionStorage.getItem(DAWNA)
  } catch {
    return null
  }
}
export function zapomnijDawna(): void {
  try {
    sessionStorage.removeItem(DAWNA)
  } catch {
    // Bez pamięci nie było też czego zapomnieć
  }
}

/** Ekrany, na których wpisuje się adres: logowanie, nowe konto i nowe hasło */
type Formularz = 'sposoby' | 'zaloz' | 'reset'

/** Logowanie w toku: to samo na ekranie startowym i w panelu */
export const konto = reactive({
  krok: 'sposoby' as Formularz | 'kod' | 'link' | 'cudzy' | 'nieznane' | 'wybor',
  /** Skąd poszła prośba o list: tam wraca „Inny adres” */
  skad: 'sposoby' as Formularz,
  mail: '',
  /** Kod z odnośnika w liście */
  kod: '',
  wybor: null as Wybor | null,
  blad: '',
  czeka: false,
  /** Okno na ekranie startowym */
  okno: false,
  /** Ktoś wylogował to urządzenie z innego */
  wylogowano: false
})

const store = {
  get: (name: string): string | null => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  set: (name: string, value: string | null): void => {
    try {
      if (value === null) localStorage.removeItem(name)
      else localStorage.setItem(name, value)
    } catch {
      // Tryb prywatny: najwyżej trzeba będzie przepisać kod ręcznie
    }
  }
}

export const zalogowane = (): boolean => store.get(ZNAK) !== null
export const mozna = (): boolean => uslugi.google || uslugi.facebook || uslugi.mail

const post = <T>(path: string, said: object = {}): Promise<T> => pytaj<T>(`/api/konto${path}`, {method: 'POST', body: JSON.stringify(said)})

/** Hasło, które potwierdzi kod z listu. Czeka tu, bo drugi list ma potwierdzić to samo, co pierwszy. */
let czekaHaslo: string | undefined

export function odNowa(): void {
  czekaHaslo = undefined
  Object.assign(konto, {krok: 'sposoby', skad: 'sposoby', kod: '', wybor: null, blad: ''})
}

export function przejdz(krok: Formularz): void {
  Object.assign(konto, {krok, blad: ''})
}

/** Kto klika „Załóż konto”, ten go jeszcze nie ma. Rozpoczęte logowanie zostaje tam, gdzie było. */
export function zalozKonto(): void {
  if (konto.krok === 'sposoby') przejdz('zaloz')
  openPanel({kind: 'konto'})
}

const czemu = (error: unknown): string =>
  error instanceof TypeError ? tr('Serwer nie odpowiada') : tr(error instanceof Error ? error.message : String(error))

/** Jedno pytanie naraz, a jego odmowa ląduje pod przyciskiem, a nie w dymku na drugim końcu ekranu */
async function pytam<T>(run: () => Promise<T>): Promise<T | null> {
  if (konto.czeka) return null
  konto.czeka = true
  konto.blad = ''
  try {
    return await run()
  } catch (error) {
    konto.blad = czemu(error)
    return null
  } finally {
    konto.czeka = false
  }
}

const NOWE_HASLO = 'Nowe hasło działa. Inne urządzenia trzeba zalogować od nowa.'

/** Pytanie, po którym to urządzenie może prowadzić kogo innego: rozłączenie po drodze jest wtedy zamówione */
async function loguje(run: () => Promise<Wynik>): Promise<void> {
  swap.on = true
  const wynik = await pytam(run)
  if (!wynik) {
    swap.on = false
    enterAgain(false)
    return
  }
  if (wynik.stan === 'gotowe') {
    odNowa()
    konto.okno = konto.wylogowano = false
    store.set(LIST, null)
    // Człowiek ze startu był dla kogoś nowego, a wchodzi ktoś, kto ma już swoje imię i twarz
    if (wynik.zmiana) profile.edited = false
    if (ui.phase === 'start') connect()
    else enterAgain(wynik.zmiana)
    toast(wynik.inne ? NOWE_HASLO : 'Zalogowano. Od teraz ta postać czeka na każdym twoim urządzeniu.', 'dobrze')
  } else {
    if (wynik.stan === 'wybor') konto.wybor = wynik
    konto.krok = wynik.stan
  }
  swap.on = false
}

/** Z hasłem kod założy konto albo zmieni hasło na tym, które już jest; bez hasła po prostu wpuści */
export async function wyslijKod(haslo?: string): Promise<void> {
  const mail = konto.mail.trim()
  const list = await pytam(() => post<{prosba: string}>('/mail', {mail, haslo, lang: lang()}))
  if (!list) return
  store.set(LIST, list.prosba)
  czekaHaslo = haslo
  if (konto.krok === 'sposoby' || konto.krok === 'zaloz' || konto.krok === 'reset') konto.skad = konto.krok
  konto.mail = mail
  konto.krok = 'kod'
}
export const wyslijJeszczeRaz = (): Promise<void> => wyslijKod(czekaHaslo)

export const wpiszKod = (kod: string): Promise<void> => loguje(() => post('/kod', {kod}))
export const zalogujHaslem = (haslo: string): Promise<void> => loguje(() => post('/haslo', {mail: konto.mail.trim(), haslo}))

export async function przezDostawce(who: Exclude<Sposob, 'mail'>): Promise<void> {
  const out = await pytam(() => post<{url: string}>(`/${who}`, {lang: lang()}))
  if (out) location.href = out.url
}

export const decyduj = (co: Decyzja, twarz: 'konto' | 'tu'): Promise<void> => loguje(() => post('/wybor', {co, twarz}))

/** Konta z tym adresem nie ma, a postaci jeszcze też nie: najpierw gra, potem konto */
export function zalozPoWejsciu(): void {
  const stop = watch(
    () => ui.phase,
    phase => {
      if (phase !== 'gra') return
      stop()
      void loguje(() => post('/dalej'))
    }
  )
  konto.okno = false
  odNowa()
  connect()
}

/** Kod postaci z innego urządzenia albo ze schowanej notatki: czyj jest, albo dlaczego nic z niego nie będzie */
export async function sprawdzKod(text: string): Promise<Znaleziona | string> {
  const kod = text.trim()
  if (kod.length < 16) return tr('Ten kod jest za krótki')
  if (kod === secretKey()) return tr('To jest ta sama postać')
  // Innych znaków przeglądarka nie wyśle, a w kodzie i tak ich nie ma
  if (!/^[!-~]{16,200}$/.test(kod)) return tr('Nie ma postaci z takim kodem. Sprawdź, czy jest cały.')
  try {
    return await pytaj<Znaleziona>('/api/konto/postac', {method: 'POST'}, kod)
  } catch (error) {
    return czemu(error)
  }
}

/** Odtąd z tej przeglądarki gra tamta postać: z własnym imieniem i wyglądem, a nie z tym, co było na ekranie startowym */
export function przejmij(kod: string, kto: Znaleziona): void {
  useKey(kod)
  poznaj(kto, kto.level)
  // Inaczej gra uznałaby, że ktoś wylogował to urządzenie
  store.set(ZNAK, null)
}

export const stanKonta = (): Promise<StanKonta> => pytaj('/api/konto')
/** `co`: numer jednego urządzenia albo „inne” */
export const wyloguj = (co: string): Promise<StanKonta | null> => pytam(() => post('/wyloguj', {co}))
export const odepnij = (sposob: string): Promise<StanKonta | null> => pytam(() => post('/odepnij', {sposob}))

/** `stare` tylko wtedy, gdy konto ma już hasło */
export async function ustawHaslo(nowe: string, stare?: string): Promise<StanKonta | null> {
  const stan = await pytam(() => post<PoHasle>('/nowehaslo', {nowe, stare}))
  if (stan) toast(stan.inne ? NOWE_HASLO : 'Hasło zapisane. Od teraz wejdziesz nim razem z e-mailem.', 'dobrze')
  return stan
}

/** Znacznik na mapie jest prywatny, więc nie zostaje następnej osobie; reszta śladów postaci znika dopiero razem z nią */
function zatrzyj(usunieta: boolean): void {
  const slady = usunieta ? /^wykolejka-(trop|album|stacje|krainy)/ : /^wykolejka-trop/
  try {
    for (const name of Object.keys(localStorage)) if (slady.test(name)) localStorage.removeItem(name)
  } catch {
    // Tryb prywatny: znika samo razem z kartą
  }
}

/** Odtąd ta przeglądarka jest nikim i zaczyna od ekranu startowego */
async function zapomnij(run: () => Promise<unknown>, usunieta = false): Promise<void> {
  swap.on = true
  if ((await pytam(run)) === null) {
    swap.on = false
    enterAgain(false)
    return
  }
  zatrzyj(usunieta)
  store.set(ZNAK, null)
  forgetMe()
  location.assign(location.pathname)
}
export const wylogujTutaj = (): Promise<void> => zapomnij(() => post('/wyloguj', {co: 'tu'}))
export const usunWszystko = (): Promise<void> => zapomnij(() => post('/usun', {tak: true}), true)

// Serwer mówi przy każdym wejściu, czy ta postać ma konto
watch(
  () => ui.me && [ui.me.id, ui.me.konto !== null],
  me => {
    if (!me) return
    if (me[1]) {
      store.set(ZNAK, '1')
      konto.wylogowano = false
    } else if (zalogowane()) {
      // Miała, a już nie ma: wylogowano ją z innego urządzenia i właśnie zaczyna od zera
      store.set(ZNAK, null)
      konto.wylogowano = true
      openPanel({kind: 'konto'})
    }
  }
)

/** Powrót od dostawcy i odnośnik z listu. Oba siedzą za krzyżykiem, którego przeglądarka nikomu nie wysyła. */
export function wracaZLogowania(): void {
  const [, co, reszta = ''] = /^#(bilet|kod)=([\w-]+)$/.exec(location.hash) ?? []
  if (!co) return
  history.replaceState(null, '', location.pathname + location.search)
  if (co === 'kod') {
    const [, prosba, kod] = /^([\w-]+)-(\d{6})$/.exec(reszta) ?? []
    if (!kod) return
    konto.kod = kod
    // Samo otwarcie nie loguje, bo odnośniki z listów otwierają też skanery poczty
    konto.krok = prosba === store.get(LIST) ? 'link' : 'cudzy'
    konto.okno = true
    return
  }
  // Rozmyślił się na stronie dostawcy
  if (reszta === 'nic') return
  konto.okno = true
  if (reszta === 'blad') konto.blad = tr('Logowanie się nie udało. Spróbuj jeszcze raz.')
  else void loguje(() => post('/bilet', {bilet: reszta}))
}
