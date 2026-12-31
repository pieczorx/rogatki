import {type AutoType} from './catalog/auta.ts'
import {msg, type Said} from './i18n/tlumacz.ts'
import {fillCost} from './jazda.ts'
import {chance} from './random.ts'

/**
 * Ładowanie elektryków. Trwa tyle co w prawdziwym świecie, liczy się prawdziwym zegarem i toczy się dalej, gdy gracza nie ma.
 * Wszystkie liczby do zmiany stoją w dwóch tabelach na górze: `LADOWARKI` i `GOSCIE`.
 */

const MIN = 60_000

export interface Ladowarka {
  /** Ile minut trwa od 10 do 80% */
  do80: number
  /** Ile minut trwa od 80 do 100%. Szybkie ładowarki na końcu zwalniają, wolne ładują cały czas tak samo. */
  do100: number
  /** Ile minut po naładowaniu stoi się za darmo */
  zapas: number
  /** Ile złotych kosztuje każda następna minuta */
  stawka: number
  /** Więcej za jeden postój nie wyjdzie; wtedy laweta odstawia auto na najbliższy parking */
  limit: number
}

/** Czasy w minutach prawdziwego zegara, kwoty w złotych. Klucz to budynek z `catalog/budynki/paliwa.ts`. */
export const LADOWARKI = {
  // Do pełna od zera: 10 godzin
  gniazdko: {do80: 420, do100: 120, zapas: 120, stawka: 1, limit: 60},
  // 4 godziny
  'slupek-miejski': {do80: 168, do100: 48, zapas: 60, stawka: 1, limit: 120},
  superladowajka: {do80: 40, do100: 35, zapas: 15, stawka: 2, limit: 200},
  megapasek: {do80: 20, do100: 20, zapas: 10, stawka: 4, limit: 300}
} as const satisfies Record<string, Ladowarka>

/** Obcy elektrycy przy gminnych ładowarkach. Prywatnej, czyli postawionej albo kupionej przez gracza, nikt z nich nie zajmie. */
export const GOSCIE = {
  /** Raz na tyle minut los pyta, czy ktoś podjedzie do tej ładowarki */
  okno: 45,
  /** Szansa, że podjedzie */
  szansa: 0.5,
  /** Ile minut stoi: od, do */
  minuty: [4, 9],
  /** Szansa, że podczas jego postoju dojedzie drugi i stanie za nim w kolejce */
  drugi: 1 / 8
} as const

/** Tyle przed końcem darmowego czasu gracz dostaje ostrzeżenie, a przy krótkim zapasie w jego połowie */
export const OSTRZEZENIE_MS = 5 * MIN
/** Tyle ładowarka czeka na tego, czyja jest kolej */
export const KOLEJ_MS = 3 * MIN
/** Tak daleko od ładowarki może stać auto, które czeka w kolejce */
export const W_KOLEJCE = 8

/** Ładowarka, której tabela jeszcze nie zna, ładuje jak zwykły słupek */
export const ladowarka = (typ: string): Ladowarka =>
  Object.hasOwn(LADOWARKI, typ) ? LADOWARKI[typ as keyof typeof LADOWARKI] : LADOWARKI['slupek-miejski']

// --- Ile prądu w jakim czasie ---

/** Odtąd szybkie ładowarki zwalniają */
const PROG = 0.8
const tempo = (l: Ladowarka): readonly [wolno: number, konczy: number] => [(PROG - 0.1) / (l.do80 * MIN), (1 - PROG) / (l.do100 * MIN)]

/** Ile będzie w baterii po tylu milisekundach */
export function poLadowaniu(l: Ladowarka, fuel: number, ms: number): number {
  const [pierwsze, ostatnie] = tempo(l)
  let left = Math.max(0, ms)
  let ma = fuel
  if (ma < PROG) {
    const trzeba = (PROG - ma) / pierwsze
    if (left < trzeba) return ma + left * pierwsze
    left -= trzeba
    ma = PROG
  }
  return Math.min(1, ma + left * ostatnie)
}

/** Za ile milisekund bateria dojdzie do `cel` */
export function czasDo(l: Ladowarka, fuel: number, cel = 1): number {
  const [pierwsze, ostatnie] = tempo(l)
  if (cel <= fuel) return 0
  return Math.max(0, Math.min(cel, PROG) - fuel) / pierwsze + Math.max(0, cel - Math.max(fuel, PROG)) / ostatnie
}

// --- Jedno auto pod ładowarką ---

/** To, co o ładowaniu wie każdy, kto widzi auto. `fuel` auta jest policzony do chwili `at`. */
export interface Ladowanie {
  /** Numer ładowarki */
  stand: number
  /** Jej rodzaj: moje auto bywa za daleko, żeby przeglądarka znała sam budynek */
  typ: string
  at: number
  /** Kiedy przestał płynąć prąd. Od tej chwili auto tylko zajmuje miejsce. */
  koniec?: number
  /** Przestał, bo skończyły się pieniądze */
  brak?: true
  /** Własna ładowarka: stoi się bez opłat i bez końca */
  swoja?: true
  /** Tyle milisekund postoju się nie liczy, na przykład dlatego, że serwer stał */
  wolne?: number
  /** Ile złotych poszło już na prąd, a ile na postój */
  prad: number
  postoj: number
}

/** Ile milisekund auto stoi już bez ładowania */
const stoi = (l: Ladowanie, now: number): number => (l.koniec === undefined ? 0 : Math.max(0, now - l.koniec - (l.wolne ?? 0)))

/** Ile złotych należy się do tej chwili za samo zajmowanie miejsca */
export function naleznosc(l: Ladowanie, now: number): number {
  const k = ladowarka(l.typ)
  if (l.swoja) return 0
  return Math.min(k.limit, Math.max(0, Math.floor((stoi(l, now) - k.zapas * MIN) / MIN)) * k.stawka)
}

/** Po tylu minutach płatnego postoju dochodzi się do limitu */
export const doLimitu = (k: Ladowarka): number => Math.ceil(k.limit / k.stawka)

export interface StanLadowania {
  fuel: number
  laduje: boolean
  /** Ile milisekund do pełna */
  zostalo: number
  /** Ile milisekund darmowego postoju zostało; Infinity na własnej ładowarce */
  gratis: number
  /** Za ile milisekund najpóźniej laweta zwolni miejsce; Infinity na własnej */
  laweta: number
}

/** Stan w chwili `now`, liczony tak samo na serwerze i na ekranie */
export function stanLadowania(fuel: number, l: Ladowanie, now: number): StanLadowania {
  const k = ladowarka(l.typ)
  const teraz = l.koniec === undefined ? poLadowaniu(k, fuel, now - l.at) : fuel
  const laduje = l.koniec === undefined && teraz < 1
  const zostalo = laduje ? czasDo(k, teraz) : 0
  if (l.swoja) return {fuel: teraz, laduje, zostalo, gratis: Infinity, laweta: Infinity}
  const gratis = k.zapas * MIN - stoi(l, now)
  return {fuel: teraz, laduje, zostalo, gratis: Math.max(0, gratis), laweta: Math.max(0, zostalo + gratis + doLimitu(k) * MIN)}
}

/** Ile kosztuje prąd do pełna */
export const cenaLadowania = (type: AutoType, fuel: number, marza: number): number => Math.ceil(fillCost(type, 1 - fuel, marza))

/** Czas do pokazania: do godziny w minutach, dalej w godzinach i minutach. Zaokrągla w górę, więc nigdy nie obiecuje za dużo. */
export function trwa(ms: number): Said {
  const min = Math.max(1, Math.ceil(ms / MIN - 1e-6))
  if (min < 60) return msg('{n} min', {n: min})
  const [h, m] = [Math.floor(min / 60), min % 60]
  return m ? msg('{h} h {m} min', {h, m}) : msg('{h} h', {h})
}

// --- Obcy, którzy też muszą się naładować ---

/** Jeden postój obcego auta z tła. Wynika z zegara i numeru ładowarki, więc serwer i każdy ekran widzą to samo. */
export interface Wizyta {
  /** Ziarno: z niego bierze się rodzaj auta i stan baterii */
  id: number
  przyjazd: number
  /** Kto przyjechał drugi, ten podłącza się dopiero po pierwszym */
  od: number
  do: number
}

const OKNO_MS = GOSCIE.okno * MIN
/** Tyle mija między odjazdem jednego a podłączeniem następnego */
const ZMIANA_MS = 20_000
const [KROTKO, DLUGO] = GOSCIE.minuty
/** Najdłużej tyle trwa wszystko, co zaczęło się w jednym oknie */
const NAJDLUZEJ_MS = (2 * DLUGO + 1) * MIN

/** Okna każdej ładowarki zaczynają się kiedy indziej, żeby cała gmina nie ładowała się naraz */
const faza = (stand: number): number => Math.floor(chance(stand, 41) * OKNO_MS)
const oknoAt = (stand: number, now: number): number => Math.floor((now - faza(stand)) / OKNO_MS)

/** Kto podjeżdża do ładowarki w tym oknie: nikt, jeden albo dwóch, jeden za drugim */
export function wizyty(stand: number, okno: number): readonly Wizyta[] {
  const los = (co: number): number => chance(stand, okno, co)
  if (los(1) >= GOSCIE.szansa) return []
  const ile = (co: number): number => (KROTKO + los(co) * (DLUGO - KROTKO)) * MIN
  const od = faza(stand) + okno * OKNO_MS + los(2) * Math.max(0, OKNO_MS - NAJDLUZEJ_MS)
  const pierwszy: Wizyta = {id: Math.floor(los(3) * 1e9), przyjazd: od, od, do: od + ile(4)}
  if (los(5) >= GOSCIE.drugi) return [pierwszy]
  const start = pierwszy.do + ZMIANA_MS
  const drugi = {id: Math.floor(los(6) * 1e9), przyjazd: od + (0.3 + los(7) * 0.5) * (pierwszy.do - od), od: start, do: start + ile(8)}
  return [pierwszy, drugi]
}

/** Czas, w którym rządzili tu gracze: ktoś stał podłączony albo czekał w kolejce. Null = to jeszcze trwa. */
export type Przerwa = readonly [od: number, koniec: number | null]
/** Po tylu milisekundach stara przerwa nie zmienia już niczego */
export const PRZERWA_MS = OKNO_MS

/** Kto przyjechałby, gdy rządzili gracze, ten pojechał dalej. Gdy odpadnie pierwszy, drugi nie ma za kim stać. */
const wolno = (w: Wizyta, przerwy: readonly Przerwa[]): boolean =>
  !przerwy.some(([od, koniec]) => w.przyjazd >= od && (koniec === null || w.przyjazd < koniec))
export function przyjada(stand: number, okno: number, przerwy: readonly Przerwa[]): readonly Wizyta[] {
  const all = wizyty(stand, okno)
  return all[0] && wolno(all[0], przerwy) ? all.filter(w => wolno(w, przerwy)) : []
}

/** Obcy, którzy są teraz przy gminnej ładowarce: pierwszy się ładuje, drugi czeka. Zwykle pusto. */
export const goscie = (stand: number, now: number, przerwy: readonly Przerwa[]): readonly Wizyta[] =>
  przyjada(stand, oknoAt(stand, now), przerwy).filter(w => w.przyjazd <= now && w.do > now)

/** Obcy, których widać: także ten, który właśnie nadjeżdża albo dopiero co odjechał */
export const widoczni = (stand: number, now: number, przerwy: readonly Przerwa[], zapas: number): readonly Wizyta[] =>
  przyjada(stand, oknoAt(stand, now), przerwy).filter(w => w.przyjazd - zapas <= now && w.do + zapas > now)

/** Ile w baterii ma obcy: przyjeżdża prawie pusty, a odjeżdża, gdy mu wystarczy */
export function bateriaGoscia(w: Wizyta, now: number): number {
  const [od, koniec] = [0.12 + chance(w.id, 5) * 0.3, 0.7 + chance(w.id, 9) * 0.15]
  return od + (koniec - od) * Math.min(1, Math.max(0, (now - w.od) / (w.do - w.od)))
}

/** Co przeglądarka wie o ładowarce, przy której coś się dzieje */
export interface LadowarkaInfo {
  przerwy: readonly Przerwa[]
  /** Gracze czekający na swoją kolej, od pierwszego; `do` to chwila, do której miejsce jest trzymane dla niego */
  kolejka: readonly {id: number; name: string; do?: number}[]
}
