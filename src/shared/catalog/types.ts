import type {Resource} from '../worldgen.ts'

export type Goods = Resource | 'meble' | 'stal' | 'pierogi' | 'bizuteria'

export const GOODS: Record<Goods, {name: string; price: number; color: string}> = {
  drewno: {name: 'Drewno', price: 9, color: '#a8703d'},
  wegiel: {name: 'Węgiel', price: 11, color: '#33303b'},
  ruda: {name: 'Ruda', price: 12, color: '#a14f36'},
  zboze: {name: 'Zboże', price: 8, color: '#e0b23a'},
  bursztyn: {name: 'Bursztyn', price: 26, color: '#f08a1c'},
  meble: {name: 'Meble', price: 27, color: '#c98a4b'},
  stal: {name: 'Stal', price: 40, color: '#8d9bb0'},
  pierogi: {name: 'Pierogi', price: 24, color: '#f4e3bd'},
  bizuteria: {name: 'Biżuteria', price: 70, color: '#ffc72e'}
}

export type VehicleClass =
  /** Ciągnie wagony, sama nie wozi ludzi */
  | 'lokomotywa'
  /** Zespół trakcyjny, szynobus, drezyna: jedzie sam i wozi ludzi */
  | 'zespol'
  | 'wagon'
  | 'towarowy'
  | 'tramwaj'

export type Traction = 'reczny' | 'para' | 'spalinowy' | 'elektryczny' | 'hybryda' | 'wodor'

/** Kształt pudła. Rysunek 3D dobiera do niego proporcje, dach i podwozie. */
export type Body =
  | 'drezyna'
  | 'parowoz'
  | 'skrzynia'
  | 'maska'
  | 'kibel'
  | 'zespol-nowy'
  | 'szynobus'
  | 'szybki'
  | 'wagon'
  | 'wagon-pietrowy'
  | 'weglarka'
  | 'kryty'
  | 'platforma'
  | 'cysterna'
  | 'tramwaj-stary'
  | 'tramwaj-kanciasty'
  | 'tramwaj-niski'
  | 'tramwaj-pietrowy'
  | 'tramwaj-linowy'

export type Nose = 'plaski' | 'skosny' | 'oply' | 'szpic'
/** pas = pasek pod oknami, dol = kolor od okien w dół, fala = kolor faluje, skos = ukośne pole przy kabinie, okna = ciemny pas okien */
export type Pattern = 'gladki' | 'pas' | 'dol' | 'fala' | 'skos' | 'okna' | 'dwa-pasy'
export type Extra =
  | 'pantograf'
  | 'komin'
  | 'zderzaki'
  | 'graffiti'
  | 'klimatyzator'
  | 'harmonia'
  | 'reklama'
  | 'flaga'
  | 'wasy'
  | 'balkon'
  | 'dzwonek'
  | 'latarnia'

export interface VehicleLook {
  body: Body
  nose: Nose
  /** Długość jednego członu w polach, 0.9-2.2 */
  length: number
  /** Ile członów połączonych przegubem */
  sections: number
  colors: {body: string; accent: string; front: string; roof: string}
  pattern: Pattern
  extras?: readonly Extra[]
  /** Krótki napis na boku, najwyżej 12 znaków */
  sign?: string
}

export interface Vehicle {
  id: string
  /** Przezwisko, którym posługuje się gra */
  name: string
  /** Prawdziwe oznaczenie. Brak = pojazd zmyślony. */
  model?: string
  class: VehicleClass
  /** Tylko pojazdy z własnym napędem */
  traction?: Traction
  /** Przewoźnik i filtr w sklepie */
  operator?: 'polregio' | 'intercity' | 'regionalne' | 'towarowe' | 'muzeum'
  /** Miasto tramwaju, np. Łódź */
  city?: string
  /** Kod kraju, domyślnie PL */
  country?: string
  level: number
  price: number
  /** Pola na sekundę */
  speed: number
  /** Ile wagonów uciągnie */
  pull: number
  seats: number
  /** Ładowność wagonu towarowego */
  cargo?: number
  /** Mnożnik biletu, 0.7-2 */
  comfort: number
  /** Jedno zdanie, żart albo prawda, do 90 znaków */
  joke: string
  look: VehicleLook
}

export const vehicleLength = (v: Vehicle): number => v.look.length * v.look.sections
