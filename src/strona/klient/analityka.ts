import {type Blad, type DecyzjaZgody, NAPIS, NUMER, type Rodzaj, WERSJA_ZGODY, type Wpis, WPISOW} from '../../shared/analityka.ts'
import {cookieStatystyk, statystykiZ} from '../zgoda.ts'

/**
 * Statystyki po stronie przeglądarki, wspólne dla stron i gry. Bez zgody `zglos` nic nie robi, a stąd wychodzą tylko dwie
 * rzeczy, które niczego na urządzeniu nie zapisują ani nie czytają: znak, że strona się uruchomiła, i opis błędu skryptu.
 *
 * Nowy rodzaj wpisu: dopisz go do `RODZAJE` w shared/analityka.ts i zawołaj `zglos('rodzaj', {co: '…'})`.
 */

const KLUCZ = 'wykolejka-gosc'
const CO_ILE_MS = 5000
const BLEDOW = 5

let gdzie: 'strona' | 'gra' = 'strona'
/** Numer przeglądarki; jest tylko wtedy, gdy ktoś się zgodził */
let nr: string | null = null
let koniec: AbortController | null = null
let kolejka: (Omit<Wpis, 'temu'> & {kiedy: number})[] = []

/** Global Privacy Control: przeglądarka sama mówi „nie”, więc nikt nie pyta i nic nie zbiera */
export const gpc = (): boolean => (navigator as {globalPrivacyControl?: boolean}).globalPrivacyControl === true

function numer(): string | null {
  try {
    const known = localStorage.getItem(KLUCZ)
    return known && NUMER.test(known) ? known : null
  } catch {
    return null
  }
}

/** Co ktoś już odpowiedział; null, gdy trzeba zapytać */
export function statystyki(): boolean | null {
  if (gpc()) return false
  const wybor = statystykiZ(document.cookie)
  // Kto wyczyścił pamięć przeglądarki, ten zaczyna od nowa, a nie pod nowym numerem ze starą zgodą
  return wybor === true && !numer() ? null : wybor
}

const wyslij = (co: string, tresc?: unknown): void => {
  const body = tresc === undefined ? null : JSON.stringify(tresc)
  // Zamykana karta nie czeka na odpowiedź, a `keepalive` dowiezie ją mimo to
  void fetch(`/api/analityka/${co}`, {method: 'POST', body, keepalive: true}).catch(() => undefined)
}

function oddaj(): void {
  while (nr && kolejka.length) {
    const teraz = Date.now()
    const wpisy = kolejka.splice(0, WPISOW).map(({kiedy, ...w}) => ({...w, temu: Math.max(0, teraz - kiedy)}))
    wyslij('paczka', {nr, gdzie, wpisy})
  }
}

/** Czy ktoś się zgodził i coś jest teraz zbierane; przydaje się tam, gdzie już samo mierzenie kosztuje */
export const zbiera = (): boolean => nr !== null

/** Dopisuje jedno zdarzenie do najbliższej paczki. Bez zgody nie robi nic, więc można to wołać skądkolwiek. */
export function zglos(t: Rodzaj, dane: Partial<Pick<Wpis, 'co' | 'cel' | 'ile' | 'x' | 'y'>> = {}): void {
  if (nr && kolejka.length < WPISOW * 5) kolejka.push({t, s: location.pathname, kiedy: Date.now(), ...dane})
}

/** Zapisuje decyzję w przeglądarce i na serwerze. Po „nie” numer znika od razu, a serwer kasuje to, co pod nim było. */
export function zapiszDecyzje(d: Pick<DecyzjaZgody, 'statystyki' | 'reklamy' | 'jak'>): void {
  const stary = numer()
  const tak = d.statystyki && !gpc()
  const nowy = tak ? (stary ?? crypto.randomUUID().replaceAll('-', '')) : null
  document.cookie = cookieStatystyk(tak)
  try {
    if (nowy) localStorage.setItem(KLUCZ, nowy)
    else localStorage.removeItem(KLUCZ)
  } catch {
    // Przeglądarka bez pamięci: zgoda nie ma gdzie leżeć, więc przy następnych odwiedzinach pytanie wróci
  }
  const numerDoZapisu = nowy ?? stary
  const decyzja: DecyzjaZgody = {
    ...d,
    statystyki: tak,
    gdzie,
    jezyk: document.documentElement.lang,
    wersja: WERSJA_ZGODY,
    ...(numerDoZapisu && {nr: numerDoZapisu})
  }
  wyslij('zgoda', decyzja)
  if (nowy) ruszaj()
  else stoj()
}

// --- Co zbieramy po zgodzie ---

/** Napis na przycisku bez liczb: „12 osób online” i „13 osób online” to ten sam przycisk */
function napisNa(el: Element): string {
  const text = el.getAttribute('aria-label') ?? el.textContent ?? ''
  return text.replaceAll(/\d+/g, '#').replaceAll(/\s+/g, ' ').trim().slice(0, NAPIS)
}

function klik(e: MouseEvent): void {
  const el = e.target instanceof Element ? e.target.closest('a, button, summary, [role="button"]') : null
  // W grze przyciski miewają cudze imiona, więc tam liczą się tylko miejsca, które same się na to zgłosiły
  if (!el || (gdzie === 'gra' && !el.closest('[data-licz]'))) return
  const href = el instanceof HTMLAnchorElement ? el.href : ''
  const cel = href.startsWith(location.origin) ? href.slice(location.origin.length) : href
  zglos('klik', {co: napisNa(el), ...(cel && {cel}), x: Math.round((e.clientX / innerWidth) * 100), y: Math.round(e.pageY)})
}

/** Przewijanie i czas liczą się po kawałku: przy każdym schowaniu karty dochodzi to, co przybyło od poprzedniego razu */
function czytanie(signal: AbortSignal): void {
  let najglebiej = 0
  let zgloszone = 0
  let od = document.hidden ? null : performance.now()
  const mierz = (): void => {
    const {scrollHeight} = document.documentElement
    najglebiej = Math.max(najglebiej, Math.min(100, Math.round(((scrollY + innerHeight) / Math.max(scrollHeight, 1)) * 100)))
  }
  const podsumuj = (): void => {
    if (od !== null && performance.now() - od >= 1000) zglos('czas', {ile: Math.round((performance.now() - od) / 1000)})
    od = null
    if (gdzie === 'strona' && najglebiej > zgloszone) zglos('przewijanie', {ile: (zgloszone = najglebiej)})
    oddaj()
  }
  if (gdzie === 'strona') {
    mierz()
    addEventListener('scroll', mierz, {passive: true, signal})
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) podsumuj()
      else od = performance.now()
    },
    {signal}
  )
  addEventListener('pagehide', podsumuj, {signal})
}

/** Szybkość strony: największy obraz, skoki układu, najwolniejsza reakcja i pierwszy bajt (web.dev/articles/vitals) */
function vitals(signal: AbortSignal): void {
  let lcp = 0
  let cls = 0
  let inp = 0
  const patrz = (type: string, co: (e: PerformanceEntry) => void): void => {
    try {
      const o = new PerformanceObserver(list => list.getEntries().forEach(co))
      // Próg poniżej 40 ms nic nie mówi, a przeglądarka i tak liczy co 8 ms
      o.observe({type, buffered: true, ...(type === 'event' && {durationThreshold: 40})})
      signal.addEventListener('abort', () => o.disconnect())
    } catch {
      // Safari i Firefox nie znają wszystkich pomiarów
    }
  }
  patrz('largest-contentful-paint', e => (lcp = e.startTime))
  patrz('layout-shift', e => {
    const {value = 0, hadRecentInput = false} = e as {value?: number; hadRecentInput?: boolean}
    if (!hadRecentInput) cls += value
  })
  patrz('event', e => {
    if ((e as {interactionId?: number}).interactionId) inp = Math.max(inp, e.duration)
  })
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (nav?.responseStart) zglos('vital', {co: 'TTFB', ile: Math.round(nav.responseStart)})
  let powiedziane = false
  const powiedz = (): void => {
    if (powiedziane || !document.hidden) return
    powiedziane = true
    if (lcp) zglos('vital', {co: 'LCP', ile: Math.round(lcp)})
    if (inp) zglos('vital', {co: 'INP', ile: Math.round(inp)})
    zglos('vital', {co: 'CLS', ile: Math.round(cls * 1000) / 1000})
  }
  // Przechwytuje wcześniej niż `podsumuj`, więc te liczby jadą jeszcze tą samą paczką
  document.addEventListener('visibilitychange', powiedz, {signal, capture: true})
}

function ruszaj(): void {
  nr = numer()
  if (!nr || koniec) return
  koniec = new AbortController()
  const {signal} = koniec
  const strefa = Intl.DateTimeFormat().resolvedOptions().timeZone
  zglos('ekran', {co: `${innerWidth}×${innerHeight}`, cel: `${screen.width}×${screen.height} ${strefa}`})
  vitals(signal)
  czytanie(signal)
  document.addEventListener('click', klik, {capture: true, passive: true, signal})
  const zegar = setInterval(oddaj, CO_ILE_MS)
  signal.addEventListener('abort', () => clearInterval(zegar))
}

function stoj(): void {
  koniec?.abort()
  koniec = null
  nr = null
  kolejka = []
}

// --- Bez zgody też, bo nic tu nie jest o człowieku ---

/** Rozszerzenia przeglądarki psują się na cudzych stronach, a to nie nasza sprawa */
const CUDZE = /(?:chrome|moz|safari-web)-extension:|ResizeObserver loop|^Script error\.?$/
let bledow = 0
function blad(powod: unknown, tekst: string): void {
  const stos = powod instanceof Error ? (powod.stack ?? '') : ''
  if (bledow >= BLEDOW || !tekst || CUDZE.test(stos) || CUDZE.test(tekst)) return
  bledow++
  wyslij('blad', {gdzie, tekst: tekst.slice(0, 500), stos: stos.slice(0, 3000), sciezka: location.pathname} satisfies Blad)
}

/** Woła się to raz, przy otwarciu strony albo gry */
export function zacznij(skad: 'strona' | 'gra'): void {
  gdzie = skad
  addEventListener('error', e => blad(e.error, e.message))
  addEventListener('unhandledrejection', e => blad(e.reason, e.reason instanceof Error ? e.reason.message : String(e.reason)))
  wyslij('jest')
  if (statystyki()) return ruszaj()
  try {
    // Zgoda wygasła albo nigdy jej nie było, więc numer nie ma prawa tu leżeć
    localStorage.removeItem(KLUCZ)
  } catch {
    // Przeglądarka bez pamięci, więc i tak nic w niej nie leży
  }
}
