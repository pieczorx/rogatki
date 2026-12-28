import type {BiomeId} from '../biomy.ts'
import type {Slot} from '../ludzie.ts'

/** Krój to bryła, którą umie narysować render/chars/ubrania.ts. Marka dokłada kolory, nadruk, cenę i żart. */
export type CutId =
  // całość
  | 'skora'
  | 'sukienka'
  | 'suknia'
  | 'kombinezon'
  | 'ogrodniczki'
  | 'pizama'
  | 'szlafrok'
  | 'kostium'
  // tors
  | 'podkoszulek'
  | 'tshirt'
  | 'polo'
  | 'koszula'
  | 'bluza'
  | 'kaptur'
  | 'sweter'
  | 'golf'
  | 'top'
  // wierzch
  | 'kurtka'
  | 'puchowka'
  | 'ramoneska'
  | 'marynarka'
  | 'plaszcz'
  | 'futro'
  | 'kamizelka'
  | 'peleryna'
  // nogi
  | 'jeansy'
  | 'dres'
  | 'bojowki'
  | 'eleganckie'
  | 'dzwony'
  | 'szorty'
  | 'spodniczka'
  | 'spodnica'
  | 'leginsy'
  | 'gacie'
  // stopy
  | 'sneakersy'
  | 'trampki'
  | 'klapki'
  | 'klapki-skarpety'
  | 'polbuty'
  | 'szpilki'
  | 'kozaki'
  | 'trapery'
  | 'kalosze'
  | 'japonki'
  // głowa, oczy, szyja, ręce, plecy
  | 'czapka'
  | 'daszek'
  | 'kapelusz'
  | 'beret'
  | 'opaska'
  | 'okulary'
  | 'szalik'
  | 'krawat'
  | 'lancuch'
  | 'apaszka'
  | 'rekawiczki'
  | 'zegarek'
  | 'torebka'
  | 'nerka'
  | 'plecak'
  /** Czapki, okulary i stroje z pierwszej wersji: `old` mówi które */
  | 'dawne'

/** Nadruki i wzory rysuje render/chars/nadruki.ts; każdy jest naszym własnym żartem, a nie cudzym logo */
export type PrintId = string

export interface Brand {
  id: string
  name: string
  /** Kod kraju, z którego marka mruga; flaga na półce */
  country: string
  joke: string
}

export interface Garment {
  /** Zawsze z przedrostkiem `u:`, bo tym samym id kupuje się je w sklepie i wiesza w szafie */
  id: string
  name: string
  slot: Slot
  cut: CutId
  brand?: string
  /** Główny, drugi i ozdobny */
  colors: readonly string[]
  print?: PrintId
  /** Dla kroju `dawne`: `hat:korona`, `glasses:kino`, `outfit:dres` */
  old?: string
  /** 0 = ma je każdy od początku */
  price: number
  level?: number
  /** Kupisz tylko w tej krainie */
  biome?: BiomeId
  joke: string
}

export const GARMENT_LIST: readonly Garment[] = [
  {
    id: 'u:skora-mamuta',
    name: 'Skóra mamuta',
    slot: 'calosc',
    cut: 'skora',
    colors: ['#8a5a33', '#5d3a22', '#d9c39a'],
    price: 0,
    joke: 'Jedyny krój w epoce. Mamut prosi o zwrot.'
  }
]
export const GARMENTS: ReadonlyMap<string, Garment> = new Map(GARMENT_LIST.map(g => [g.id, g]))
export const garment = (id: string | undefined): Garment | undefined => (id === undefined ? undefined : GARMENTS.get(id))
