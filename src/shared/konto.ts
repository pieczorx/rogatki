import type {Look} from './characters.ts'
import type {Msg} from './i18n/tlumacz.ts'

export type Sposob = 'mail' | 'google' | 'facebook'

/** Tyle cyfr ma kod z listu */
export const KOD_CYFR = 6
/** Długość hasła w znakach. Górna granica jest po to, żeby zmieściło się całe zdanie, ale nie cała książka. */
export const HASLO = {min: 8, max: 128}

/** Postać na karcie wyboru: to, po czym właściciel pozna, która jest która */
export interface Karta {
  name: string
  look: Look
  country: string
  level: number
  money: number
  budynki: number
  dzialki: number
  stacje: number
  pociagi: number
  auta: number
  statki: number
  stemple: number
}

/** Czyj jest wklejony kod: tyle wystarczy, żeby postać stanęła na ekranie startowym */
export type Znaleziona = Pick<Karta, 'name' | 'look' | 'country' | 'level'>

/** Co wyszło z logowania */
export type Wynik =
  /** `zmiana`: to urządzenie prowadzi teraz inną postać, więc trzeba wejść do gry od nowa */
  | {
      stan: 'gotowe'
      zmiana: boolean
      /** Tyle innych urządzeń wypadło z konta, bo zmieniło się hasło */
      inne?: number
    }
  /** Takiego konta nie ma, a na tym urządzeniu nikt jeszcze nie grał */
  | {stan: 'nieznane'}
  | Wybor

/** Dwie postacie i jedna decyzja */
export interface Wybor {
  stan: 'wybor'
  tu: Karta
  konto: Karta
  /** Jak wyjdzie po połączeniu */
  razem: Karta
  /** Dlaczego nie da się połączyć; null, gdy się da */
  czemu: Msg | null
  /** Obie postacie mają już swoje konta */
  dwaKonta: boolean
}

/** `polacz`: jedna z obu. `konto`: zostaje ta z konta. `tu`: zostaje ta z tego urządzenia. */
export type Decyzja = 'polacz' | 'konto' | 'tu'

/** Jeden z podpiętych sposobów logowania */
export interface MojSposob {
  id: string
  kind: Sposob
  /** Adres z zasłoniętym środkiem */
  mail: string | null
}

/** To, co w panelu konta widać na listach */
export interface StanKonta {
  sposoby: MojSposob[]
  urzadzenia: Urzadzenie[]
  /** Konto ma hasło. Ani jego, ani skrótu serwer nikomu nie pokaże. */
  haslo: boolean
}

/** Odpowiedź na hasło ustawione w panelu */
export interface PoHasle extends StanKonta {
  /** Tyle innych urządzeń trzeba zalogować od nowa */
  inne: number
}

export interface Urzadzenie {
  id: string
  /** Na przykład „Chrome, Windows” */
  name: string
  seen: number
  /** To, z którego właśnie patrzysz */
  tu: boolean
}
