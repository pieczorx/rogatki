import {onBeforeUnmount, reactive, watch} from 'vue'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {lang} from '../../shared/i18n/tlumacz.ts'
import {adresWiki, type Wiesc} from '../../shared/wiki.ts'
import {reklama} from '../reklamy.ts'
import {ui} from '../state.ts'
import {type Miejsce, Trasa} from './trasa.ts'

/**
 * Wiki w trakcie grania: strony serwisu w ramce, która po zamknięciu zostaje w dokumencie schowana.
 * Dzięki temu po otwarciu stoi to samo, na tym samym pikselu i z tym samym w wyszukiwarce.
 * Samo otwarcie i zamknięcie to `ui.wiki`, więc okno zamyka też ten, kto o ramce nic nie wie.
 */
export const wiki = reactive({
  /** Od tego adresu zaczyna ramka. Null, dopóki nikt nie otworzył wiki: do tej chwili ramki nie ma i nic się nie pobiera. */
  start: null as string | null,
  adres: '',
  wstecz: false,
  dalej: false,
  stan: 'laduje' as 'laduje' | 'jest' | 'blad'
})

/** Tylko adres: reszta wraca z ramki, a po odświeżeniu gry wystarczy ta sama strona */
const PAMIEC = 'wykolejka-wiki'
/** Tyle czeka się na stronę, zanim okno przyzna, że się nie udało */
const CIERPLIWOSC = 15_000
/** Strona już jest, a nadal nie zdjęła nagłówka: to nie nasza strona albo nie doszedł skrypt */
const PO_ZALADOWANIU = 5000
/** Wyniki szukania dochodzą po chwili, więc na dół strony wraca się w kilku krokach */
const DOCHODZI = 3000

const trasa = new Trasa()
let ramka: HTMLIFrameElement | null = null
/** Strona, na którą czekamy. Gdy ramka zmieni się bez niej, to historia przeglądarki cofnęła ją za naszymi plecami. */
let jedzie: Miejsce | null = null
let doSzukania = false
let zegar = 0

type Srodek = Window & typeof globalThis
/** Strona z błędem przeglądarki nie jest z naszej domeny i nie daje się nawet zapytać o adres */
function srodek(): {okno: Srodek; dom: Document; adres: string} | null {
  try {
    const okno = ramka!.contentWindow as Srodek
    const {pathname, search, hash} = okno.location
    return {okno, dom: okno.document, adres: pathname + search + hash}
  } catch {
    return null
  }
}

function pamietana(): string | null {
  try {
    return adresWiki(localStorage.getItem(PAMIEC))
  } catch {
    return null
  }
}

function zapamietaj(adres: string): void {
  try {
    localStorage.setItem(PAMIEC, adres)
  } catch {
    // Tryb prywatny: strona zostaje w ramce, tylko po odświeżeniu zaczyna się od początku
  }
}

const bezKotwicy = (adres: string): string => adres.split('#')[0]!

function opisz(): void {
  wiki.adres = trasa.tu?.adres ?? ''
  wiki.wstecz = trasa.wstecz
  wiki.dalej = trasa.dalej
}

const pola = (dom: Document): HTMLInputElement[] => [...dom.querySelectorAll<HTMLInputElement>('input, select')]

/** Zanim strona zniknie z oczu, zapisuje, jak stała. Gdy następna już jedzie, widać jeszcze poprzednią, a ona jest zapisana. */
function zostaw(): void {
  const s = wiki.stan === 'jest' && !jedzie && srodek()
  if (s) trasa.popraw({przewin: s.okno.scrollY, pola: pola(s.dom).map(p => ({wartosc: p.value, wybrane: p.checked}))})
}

function czekaj(ile: number): void {
  clearTimeout(zegar)
  zegar = window.setTimeout(() => {
    wiki.stan = 'blad'
    // Cokolwiek się tam otworzyło, nie może działać dalej pod spodem
    ramka?.contentWindow?.location.replace('about:blank')
  }, ile)
}

function pokaz(m: Miejsce): void {
  opisz()
  const s = srodek()
  const cel = new URL(m.adres, location.origin)
  if (s && wiki.stan === 'jest' && bezKotwicy(s.adres) === bezKotwicy(m.adres)) {
    // Ktoś się rozmyślił, zanim doszła strona, którą kliknął przed chwilą
    if (jedzie) s.okno.stop()
    jedzie = null
    clearTimeout(zegar)
    if (cel.hash && m.przewin === undefined) s.okno.location.replace(cel)
    else {
      s.okno.history.replaceState(null, '', cel)
      const naMiejsce = (): void => s.okno.scrollTo({top: m.przewin ?? 0, behavior: 'instant'})
      naMiejsce()
      // Płynne przewijanie do rozdziału, przerwane w połowie, dopisuje jeszcze swój ostatni krok
      s.okno.requestAnimationFrame(naMiejsce)
    }
    if (ui.wiki) wezKlawiature()
    return
  }
  jedzie = m
  // Przeglądarka sama zjechałaby do #nagłówka już po tym, jak wrócimy na zapisane miejsce
  if (m.przewin !== undefined) cel.hash = ''
  if (wiki.stan === 'blad') wiki.stan = 'laduje'
  czekaj(CIERPLIWOSC)
  ramka?.contentWindow?.location.replace(cel)
}

/** Zmienia stronę w oknie i zostawia tę, która tam była, pod przyciskiem „wstecz” */
export function idz(adres: string): void {
  if (adres === trasa.tu?.adres && !adres.includes('#')) return pokaz({adres})
  zostaw()
  pokaz(trasa.idz(adres))
}

export function krok(ile: -1 | 1): void {
  zostaw()
  const m = trasa.krok(ile)
  if (m) pokaz(m)
}

export const jeszczeRaz = (): void => void (trasa.tu && pokaz(trasa.tu))

/** Pole szukania stoi na górze poradników, a kto jest gdzie indziej, trafia do spisu wszystkiego */
export function szukaj(): void {
  const pole = srodek()?.dom.querySelector<HTMLInputElement>('[data-szukaj] input')
  if (!pole) {
    doSzukania = true
    idz(addressOf('wiki', lang()))
    return
  }
  ramka!.focus()
  pole.focus()
  pole.select()
}

function wroc({okno, dom}: {okno: Srodek; dom: Document}, {przewin, pola: zapisane}: Miejsce): void {
  if (przewin === undefined) return
  for (const [i, pole] of pola(dom).entries()) {
    const p = zapisane?.[i]
    if (!p) continue
    if (pole.type === 'radio' || pole.type === 'checkbox') pole.checked = p.wybrane
    else pole.value = p.wartosc
  }
  // Baza filtruje karty na zmianę w formularzu. Samo pole szukania nie dostaje zdarzenia, bo rozwinęłoby podpowiedzi.
  dom.querySelector('form[data-filtry]')?.dispatchEvent(new okno.Event('input'))
  const przewinTam = (): void => okno.scrollTo({top: przewin, behavior: 'instant'})
  przewinTam()
  const urosla = new okno.ResizeObserver(przewinTam)
  urosla.observe(dom.body)
  const koniec = (): void => urosla.disconnect()
  setTimeout(koniec, DOCHODZI)
  for (const ruch of ['wheel', 'touchstart', 'pointerdown', 'keydown']) dom.addEventListener(ruch, koniec, {once: true, passive: true})
}

function gotowa(): void {
  const s = srodek()
  const m = jedzie
  if (!s || !trasa.tu) return
  if (!m && s.adres !== trasa.tu.adres) return pokaz(trasa.tu)
  const jezyk = lang()
  if (s.dom.documentElement.lang !== jezyk) {
    // Zapamiętana strona jest z czasów, gdy gra mówiła innym językiem
    const inna = s.dom.querySelector<HTMLLinkElement>(`link[rel=alternate][hreflang="${jezyk}"]`)
    const adres = adresWiki(inna && new URL(inna.href).pathname) ?? addressOf('wiki', jezyk)
    if (adres !== s.adres) {
      trasa.popraw({adres})
      return pokaz(trasa.tu)
    }
  }
  clearTimeout(zegar)
  jedzie = null
  // Strona mogła się przenieść pod inny adres, ale kotwicę zdjęliśmy z niego sami
  if (bezKotwicy(s.adres) !== bezKotwicy(trasa.tu.adres)) trasa.popraw({adres: s.adres})
  else if (s.adres !== trasa.tu.adres) s.okno.history.replaceState(null, '', trasa.tu.adres)
  wroc(s, trasa.tu)
  wiki.stan = 'jest'
  opisz()
  zapamietaj(wiki.adres)
  if (doSzukania) szukaj()
  else if (ui.wiki) wezKlawiature()
  doSzukania = false
}

/** Czytanie zaczyna się od razu: strzałki i spacja przewijają stronę. Czatowi nikt nie zabiera pola w pół słowa. */
export function wezKlawiature(): void {
  if (!(document.activeElement instanceof HTMLInputElement)) ramka?.focus()
}

/** Ramka jest już w dokumencie. Zdarzenia wysyła do niej strona, która w niej stoi (`src/strona/klient/wgrze.ts`). */
export function podlacz(el: HTMLIFrameElement): void {
  ramka = el
  jedzie = trasa.tu
  czekaj(CIERPLIWOSC)
  if (ui.wiki) wezKlawiature()
  el.addEventListener('load', () => {
    if (wiki.stan === 'laduje') czekaj(PO_ZALADOWANIU)
  })
  el.addEventListener('wiki', e => {
    const w = (e as CustomEvent<Wiesc>).detail
    if (w.co === 'gotowa') gotowa()
    else if (w.co === 'znika') wiki.stan = 'laduje'
    else if (w.co === 'idz') idz(w.adres)
    else if (w.co === 'krok') krok(w.ile)
    else ui.wiki = false
  })
}

export function otworzWiki(adres?: string): void {
  if (!wiki.start) {
    wiki.start = trasa.idz(adres ?? pamietana() ?? addressOf('wiki', lang())).adres
    opisz()
  } else if (adres && bezKotwicy(trasa.tu!.adres) !== adres) idz(adres)
  else if (wiki.stan === 'blad') jeszczeRaz()
  ui.hud = false
  ui.wiki = true
}

/** Klawiatura wraca do gry, zanim ta zacznie słuchać: klawisz ruchu ma działać od razu po zamknięciu */
function oddajKlawiature(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  window.focus()
}

const pisze = (e: Event): boolean =>
  e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]') !== null

/**
 * Klawisz wiki i to, co dzieje się z klawiaturą, gdy jest otwarta. Słucha przed całą grą, bo spacja nie może wtedy
 * zacinać ryby, a M otwierać mapy. W samej ramce klawisze ma strona i stamtąd nic tu nie dochodzi.
 */
function klawisz(e: KeyboardEvent): void {
  const zwykly = !e.ctrlKey && !e.metaKey && !e.altKey
  if (pisze(e)) return
  if (!ui.wiki) {
    if (e.code !== 'KeyU' || !zwykly || e.repeat || ui.phase !== 'gra' || reklama.trwa) return
    e.preventDefault()
    e.stopImmediatePropagation()
    otworzWiki()
    return
  }
  // Po przyciskach paska chodzi się strzałkami tak samo jak po panelach
  if (zwykly && /^Arrow(Left|Right|Up)$/.test(e.code)) return
  e.stopImmediatePropagation()
  if (e.code === 'Escape' || (e.code === 'KeyU' && zwykly && !e.repeat)) ui.wiki = false
  else if (e.code === 'ArrowDown' && zwykly) ramka?.focus()
  else if (e.altKey && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) krok(e.code === 'ArrowLeft' ? -1 : 1)
  else return
  e.preventDefault()
}

/**
 * Systemowe „wstecz” na telefonie i w przeglądarce zamyka wiki, a nie grę. Wpis w historii zostaje po zamknięciu
 * i służy następnemu otwarciu, bo sprzątanie go cofałoby też ramkę.
 */
const cofnieto = (): void => void (ui.wiki = false)

export function pilnujWiki(): void {
  addEventListener('keydown', klawisz, {capture: true})
  addEventListener('popstate', cofnieto)
  const stop = watch(
    () => ui.wiki,
    otwarta => {
      if (!otwarta) {
        zostaw()
        oddajKlawiature()
      } else if (!(history.state as {wiki?: true} | null)?.wiki) history.pushState({wiki: true}, '')
    },
    {flush: 'sync'}
  )
  onBeforeUnmount(() => {
    stop()
    removeEventListener('keydown', klawisz, {capture: true})
    removeEventListener('popstate', cofnieto)
  })
}
