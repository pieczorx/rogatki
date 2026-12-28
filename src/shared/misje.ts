import type {AnimalId} from './characters.ts'
import type {Msg} from './i18n/tlumacz.ts'

export interface MisjaKrok {
  /** Co zrobić, jednym krótkim zdaniem */
  text: Msg
  /** Gdzie to jest; bez miejsca krok robi się gdziekolwiek */
  at?: {x: number; y: number; r: number}
  /** Licznik: ile już jest i ile trzeba */
  have?: number
  need?: number
}

export interface Misja {
  id: number
  kind: string
  title: Msg
  /** Kto prosi: zwierzak z imieniem, który stoi na mapie */
  giver?: {name: string; animal: AnimalId; x: number; y: number}
  steps: MisjaKrok[]
  /** Numer kroku, który teraz trwa */
  step: number
  money: number
  xp: number
  /** Dopiero propozycja: czeka, aż ktoś ją weźmie */
  offer?: boolean
  until?: number
}
