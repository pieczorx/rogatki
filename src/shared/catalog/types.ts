import type {Cecha} from '../cechy.ts'
import type {Resource} from '../worldgen.ts'

/** Jeden towar na krainę: nigdzie indziej się go nie dostanie, a im dalej od domu, tym więcej za niego płacą */
export type RegionGoods =
  | 'miod'
  | 'borowiki'
  | 'jagody'
  | 'zurawina'
  | 'wrzos'
  | 'lawenda'
  | 'slonecznik'
  | 'kawa'
  | 'szklo'
  | 'marmur'
  | 'futra'
  | 'bale'
  | 'lod'
  | 'kakao'
  | 'bambus'
  | 'herbata'
  | 'obsydian'
  | 'sol'
  | 'kokosy'
  | 'dynie'
export type Goods =
  | Resource
  | 'meble'
  | 'stal'
  | 'pierogi'
  | 'bizuteria'
  | 'deski'
  | 'cegly'
  | 'maszyny'
  | 'paliwo'
  | 'ryby'
  | 'paprykarz'
  | RegionGoods

export const GOODS: Record<Goods, {name: string; price: number; color: string}> = {
  drewno: {name: 'Drewno', price: 9, color: '#a8703d'},
  wegiel: {name: 'Węgiel', price: 11, color: '#33303b'},
  ruda: {name: 'Ruda', price: 12, color: '#a14f36'},
  zboze: {name: 'Zboże', price: 8, color: '#e0b23a'},
  bursztyn: {name: 'Bursztyn', price: 26, color: '#f08a1c'},
  meble: {name: 'Meble', price: 27, color: '#c98a4b'},
  stal: {name: 'Stal', price: 40, color: '#8d9bb0'},
  pierogi: {name: 'Pierogi', price: 24, color: '#f4e3bd'},
  bizuteria: {name: 'Biżuteria', price: 70, color: '#ffc72e'},
  deski: {name: 'Deski', price: 18, color: '#d9a866'},
  cegly: {name: 'Cegły', price: 21, color: '#c2553a'},
  maszyny: {name: 'Maszyny', price: 85, color: '#4d7d8c'},
  ropa: {name: 'Ropa', price: 14, color: '#2a2430'},
  paliwo: {name: 'Paliwo', price: 26, color: '#e2483d'},
  ryby: {name: 'Ryby', price: 17, color: '#7fa9c4'},
  paprykarz: {name: 'Paprykarz', price: 38, color: '#d9622b'},
  miod: {name: 'Miód', price: 14, color: '#f0a81c'},
  borowiki: {name: 'Borowiki', price: 16, color: '#8a5a33'},
  jagody: {name: 'Jagody', price: 13, color: '#4a4f9c'},
  zurawina: {name: 'Żurawina', price: 15, color: '#c4283a'},
  wrzos: {name: 'Wrzos', price: 14, color: '#a8629c'},
  lawenda: {name: 'Lawenda', price: 18, color: '#8d78cf'},
  slonecznik: {name: 'Słonecznik', price: 13, color: '#f2c21a'},
  kawa: {name: 'Kawa', price: 22, color: '#5a3a26'},
  szklo: {name: 'Szkło', price: 24, color: '#9fd3df'},
  marmur: {name: 'Marmur', price: 30, color: '#e4dfe6'},
  futra: {name: 'Kożuchy', price: 26, color: '#b59a78'},
  bale: {name: 'Bale świerkowe', price: 17, color: '#7a5230'},
  lod: {name: 'Lód z lodowca', price: 20, color: '#bfe6f5'},
  kakao: {name: 'Kakao', price: 24, color: '#6b3b22'},
  bambus: {name: 'Bambus', price: 19, color: '#8fbf4d'},
  herbata: {name: 'Herbata', price: 23, color: '#4f8a4a'},
  obsydian: {name: 'Obsydian', price: 34, color: '#2b2636'},
  sol: {name: 'Sól', price: 16, color: '#f2f0ea'},
  kokosy: {name: 'Kokosy', price: 21, color: '#8c6239'},
  dynie: {name: 'Dynie', price: 14, color: '#e8791e'}
}

export type VehicleClass =
  /** Ciągnie wagony, sama nie wozi ludzi */
  | 'lokomotywa'
  /** Zespół trakcyjny, szynobus, drezyna: jedzie sam i wozi ludzi */
  | 'zespol'
  | 'wagon'
  | 'towarowy'
  | 'tramwaj'
  | 'autobus'
  /** Autobus na prąd z dwóch drutów nad jezdnią */
  | 'trolejbus'
  /** Wozi towar ulicami, od rampy do rampy */
  | 'ciezarowka'
  /** Statek z kapitanem: opis powstaje z catalog/statki.ts */
  | 'statek'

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
  | 'ogorek'
  | 'autobus-kanciasty'
  | 'autobus-niski'
  | 'autokar'
  | 'pietrus'
  /** Z maską i silnikiem z przodu */
  | 'szkolny'
  | 'busik'
  | 'jeepney'
  | 'malowany'
  /** Wielka szyba z przodu wygięta jak kula */
  | 'akwarium'
  | 'camello'
  | 'lodowiec'
  | 'szczudla'
  /** Ciężarówki nazywają się od tego, co mają za kabiną */
  | 'skrzyniowa'
  | 'wywrotka'
  | 'plandeka'
  | 'cysterna-drogowa'
  | 'klonicowa'
  | 'kontenerowa'
  | 'betoniarka'
  | 'taczka'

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
  /** Dwa pałąki trolejbusu */
  | 'palaki'
  | 'baterie'
  | 'bagaznik'
  /** Ciężarówka: pierwszy człon to sam ciągnik, a następny opiera się o jego siodło */
  | 'naczepa'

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
  /** Wagon pod jeden towar: nic innego do niego nie wejdzie, za to mieści więcej i ładuje się dwa razy szybciej */
  wozi?: Goods
  /** Wagon mieszany: tyle osobnych przegród, a w każdej jeden towar. Brak = jedna na wszystko, jak w ciężarówce i na statku. */
  przegrody?: number
  /** Mnożnik biletu, 0.7-2 */
  comfort: number
  /** Tyle pól trolejbus przejedzie bez drutu; brak = ani jednego */
  bateria?: number
  /** Dodatki autobusu, z cechy.ts */
  cechy?: readonly Cecha[]
  /** Jedno zdanie, żart albo prawda, do 90 znaków */
  joke: string
  look: VehicleLook
}

export const vehicleLength = (v: Vehicle): number => v.look.length * v.look.sections
