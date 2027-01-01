import type {Blad, DecyzjaZgody, Paczka} from '../../shared/analityka.ts'
import type {Naglowki} from './czysto.ts'

/** Wiadomości z gry do wątku, który pisze statystyki. Czyści je dopiero tamten wątek, tuż przed zapisem. */

/** Skąd przyszło pytanie. `pomin`: to urządzenie właściciela gry, którego wizyty nie liczą się do statystyk. */
export interface Kto {
  ip: string
  naglowki: Naglowki
  pomin: boolean
}

export interface Zadanie extends Kto {
  czas: number
  metoda: string
  url: string
  odsylacz: string
  status: number
  ms: number
}

/** Dlaczego ktoś wyszedł z gry; nazwy dla ludzi są w panelu */
export type Powod = 'zamknieta' | 'cisza' | 'sama' | 'blad' | 'druga-karta' | 'wylogowana' | 'restart' | 'awaria' | 'inny'
/** Co o rozłączeniu mówi Socket.IO (socket.io/docs/v4/server-socket-instance/#disconnect) */
export const ROZLACZENIA: Partial<Record<string, Powod>> = {
  'transport close': 'zamknieta',
  'ping timeout': 'cisza',
  'client namespace disconnect': 'sama',
  'transport error': 'blad',
  'parse error': 'blad'
}

export interface Zdarzenie {
  czas: number
  nazwa: string
  gracz: number | null
  /** Czego dotyczy: typ budynku, klucz celu, powód odmowy */
  co: string
  ile: number
  grosze: number
  waluta: string
}

/** Pomiar serwera, raz na minutę */
export interface Zdrowie {
  czas: number
  online: number
  pociagi: number
  takt: number
  p99: number
  najgorszy: number
  zapis: number
  opoznienie: number
  cpu: number
  pamiec: number
  sterta: number
  /** Wpisy, które się nie zmieściły w kolejce */
  zgubione: number
}

export const USTAWIENIA = {
  /** Megabajty: po przekroczeniu znikają najstarsze szczegóły. Plik jedzie do każdej kopii zapasowej, więc nie może rosnąć bez końca. */
  limitMb: {od: 10, do: 20_000, start: 500},
  /** Tyle dni leżą odwiedziny, sesje i zdarzenia; więcej niż rok obiecaliśmy w polityce prywatności nie trzymać */
  surowe: {od: 7, do: 365, start: 365},
  /** Tyle dni leży to, co zebrała zgoda */
  zachowania: {od: 7, do: 395, start: 395}
} as const
export type Ustawienie = keyof typeof USTAWIENIA

export const WYKLUCZENIA = ['ip', 'gosc', 'gracz'] as const
export type Wykluczenie = (typeof WYKLUCZENIA)[number]

export type Wpis =
  | ['zadanie', Zadanie]
  /** Skrypt strony się uruchomił, więc po drugiej stronie jest prawdziwa przeglądarka */
  | ['jest', Kto & {czas: number}]
  | ['blad', Blad & {czas: number; agent: string; wersja: string}]
  | ['weszla', Kto & {czas: number; nr: number; gracz: number; wersja: string; poziom: number; nowa: boolean}]
  | ['puls', {czas: number; graja: [nr: number, poziom: number][]}]
  | ['wyszla', {czas: number; nr: number; powod: Powod; poziom: number}]
  | ['zdarzenie', Zdarzenie]
  | ['zdrowie', Zdrowie]
  | ['paczka', Kto & Paczka & {czas: number}]

/** To nigdy nie przepada, choćby kolejka była pełna */
export type Polecenie =
  | ['zgoda', Kto & DecyzjaZgody & {czas: number}]
  /** Ta postać została usunięta, więc znika wszystko, co o niej wiadomo */
  | ['usun', gracz: number]
  /** Jak wyżej, ale dla całej listy przy starcie: na wypadek, gdyby polecenie zginęło razem z serwerem */
  | ['usuniete', gracze: number[]]
  | ['polacz', {z: number; do: number}]
  | ['wyklucz', {rodzaj: Wykluczenie; wartosc: string; tak: boolean; czas: number}]
  /** Prośba o usunięcie danych od kogoś, kto nie ma postaci */
  | ['zapomnij', {rodzaj: Wykluczenie; wartosc: string}]
  | ['ustaw', {co: Ustawienie; ile: number}]
  | ['sprzataj', {czas: number}]
  | ['koniec', {czas: number}]

/** Co dostaje wątek na starcie */
export interface Watek {
  rola: 'pisze' | 'czyta'
  plik: string
  /** Zero: ile paczek czeka na zapis. Jeden: robi się jedynką, gdy wszystko jest na dysku i można gasić serwer. */
  stan: Int32Array<SharedArrayBuffer>
}
