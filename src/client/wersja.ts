import {reactive} from 'vue'
import {WERSJE} from '../shared/nowosci/index.ts'
import type {Zajawka} from '../shared/protocol.ts'

/** Znacznik tego zbudowania gry. Wstawia go vite.config.ts, a serwer ma ten sam w dist/wersja.txt; w wersji roboczej jest pusty. */
declare const __WERSJA__: string
export const WERSJA = __WERSJA__

// --- Etapy ---

/** `aktualizacja`: serwer zapowiedział, że znika po nową wersję. `nowa-wersja`: ta karta jest już stara i czeka na odświeżenie. */
export type Faza = 'start' | 'laczenie' | 'gra' | 'rozlaczono' | 'aktualizacja' | 'nowa-wersja'

/** Co dalej po wieści z sieci */
export function fazaPo(faza: Faza, wiesc: 'zapowiedz' | 'zerwane' | 'witaj' | 'inna-wersja'): Faza {
  // Stara gra nie dogada się z nowym serwerem, więc stąd wychodzi się już tylko przez odświeżenie
  if (wiesc === 'inna-wersja' || faza === 'nowa-wersja') return 'nowa-wersja'
  if (wiesc === 'witaj') return 'gra'
  // Kto dopiero wchodzi, dalej patrzy na ekran startowy i szlaban
  if (faza === 'start' || faza === 'laczenie') return faza
  // Zapowiedziane zniknięcie serwera to nie awaria
  return wiesc === 'zapowiedz' || faza === 'aktualizacja' ? 'aktualizacja' : 'rozlaczono'
}

// --- Odświeżenie ---

const KLUCZ = 'wykolejka-nowa-wersja'
/** Tyle po odświeżeniu wraca się prosto do gry, bez ekranu startowego */
const CHWILA = 60_000
const CIERPLIWOSC = 4000

interface Odswiezenie {
  /** Z jakiej wersji */
  z: string
  o: number
}

/** Do wersji 0.10 gra zapisywała samą godzinę */
export function czytajOdswiezenie(zapis: string | null): Odswiezenie | null {
  const v = JSON.parse(zapis ?? 'null') as number | Partial<Odswiezenie> | null
  if (typeof v === 'number') return {z: '', o: v}
  return typeof v?.z === 'string' && typeof v.o === 'number' ? {z: v.z, o: v.o} : null
}

function ostatnie(): Odswiezenie | null {
  try {
    return czytajOdswiezenie(sessionStorage.getItem(KLUCZ))
  } catch {
    // Tryb prywatny: po odświeżeniu wita ekran startowy
    return null
  }
}

/** Kto grał przed odświeżeniem, wraca prosto do gry, bez ekranu startowego */
export const wracaPoNowej = (): boolean => Date.now() - (ostatnie()?.o ?? 0) < CHWILA

/** Co plansza wie o nowej wersji */
export const nowa = reactive({
  wersja: '',
  tytuly: [] as string[],
  /** Odświeżenie nic nie dało: wróciła ta sama stara gra albo serwer jeszcze nie stoi */
  wDrodze: false,
  odswieza: false
})

/** Serwer ma inną wersję. Poprawka bez nowego numeru nie ma się czym chwalić, bo jej nowości gracz już zna. */
export function zapowiedzNowa(z: Zajawka | undefined, mamy = WERSJE[0]!.id, tu = WERSJA): void {
  const znana = !z || z.wersja === mamy
  nowa.wersja = znana ? '' : z.wersja
  nowa.tytuly = znana ? [] : z.tytuly
  nowa.wDrodze = ostatnie()?.z === tu
}

/** Bez serwera odświeżenie pokazałoby błąd zamiast gry. Wolna sieć to jeszcze nie powód, żeby nie próbować. */
const serwerStoi = (): Promise<boolean> =>
  fetch('/api/stan', {cache: 'no-store', signal: AbortSignal.timeout(CIERPLIWOSC)}).then(
    r => r.ok,
    (error: unknown) => error instanceof DOMException && error.name === 'TimeoutError'
  )

/** Jedyna droga do nowej wersji i tylko na życzenie gracza. Gra nigdy nie odświeża się sama, więc nie ma jak wpaść w kółko. */
export async function odswiez(): Promise<void> {
  if (nowa.odswieza) return
  nowa.odswieza = true
  nowa.wDrodze = !(await serwerStoi())
  if (nowa.wDrodze) {
    nowa.odswieza = false
    return
  }
  try {
    sessionStorage.setItem(KLUCZ, JSON.stringify({z: WERSJA, o: Date.now()} satisfies Odswiezenie))
  } catch {
    // Tryb prywatny: nowa wersja i tak się wczyta
  }
  location.reload()
  // Kto przerwał wczytywanie, zostaje na planszy i musi móc nacisnąć jeszcze raz
  setTimeout(() => (nowa.odswieza = false), 2 * CIERPLIWOSC)
}
