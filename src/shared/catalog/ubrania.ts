import type {BiomeId} from '../biomy.ts'
import {GLASSES, HATS, type OutfitId, OUTFITS} from '../characters.ts'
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
  },
  {
    id: 'u:tshirt',
    name: 'Koszulka',
    slot: 'tors',
    cut: 'tshirt',
    colors: ['#e9e4d6', '#c8372d'],
    price: 40,
    joke: 'Biała do pierwszej zapiekanki.'
  },
  {
    id: 'u:jeansy',
    name: 'Dżinsy',
    slot: 'nogi',
    cut: 'jeansy',
    colors: ['#3f6296', '#7d9cc6', '#e0b04a'],
    price: 80,
    joke: 'Dziury dopłacamy osobno.'
  },
  {
    id: 'u:trampki',
    name: 'Sneakersy',
    slot: 'stopy',
    cut: 'sneakersy',
    colors: ['#c8372d', '#f7f5ee', '#8e241d'],
    price: 90,
    joke: 'Biegną szybciej od rat.'
  },
  {
    id: 'u:czapka',
    name: 'Czapka z pomponem',
    slot: 'glowa',
    cut: 'czapka',
    colors: ['#2f6fb5', '#f7f5ee', '#c8372d'],
    price: 35,
    joke: 'Pompon widać z peronu.'
  }
]
export const GARMENTS: ReadonlyMap<string, Garment> = new Map(GARMENT_LIST.map(g => [g.id, g]))
export const garment = (id: string | undefined): Garment | undefined =>
  id === undefined ? undefined : (GARMENTS.get(id) ?? (oldGarments ??= listOld()).get(id))

// --- Rzeczy z pierwszej wersji ---

/** Na co zakłada się dawne stroje: niektóre to cały ubiór, a niektóre sam szalik */
const OLD_SLOTS: Record<Exclude<OutfitId, 'brak'>, Slot> = {
  maszynista: 'calosc',
  kamizelka: 'wierzch',
  szalik: 'szyja',
  dres: 'calosc',
  garnitur: 'calosc',
  goralski: 'calosc',
  muszka: 'szyja',
  sweter: 'tors',
  peleryna: 'plecy',
  ponczo: 'wierzch',
  lancuch: 'szyja',
  mundur: 'calosc',
  plecak: 'plecy',
  pizama: 'calosc',
  kapok: 'wierzch',
  pszczola: 'calosc'
}

let oldGarments: ReadonlyMap<string, Garment> | null = null
/**
 * Czapki, okulary i stroje z pierwszej wersji leżą w szafach i w sklepach pod starym id, np. `hat:korona`,
 * i pod nim się je nosi. Lista powstaje przy pierwszym pytaniu, bo ten plik i characters.ts wczytują się nawzajem.
 */
function listOld(): ReadonlyMap<string, Garment> {
  const all = new Map<string, Garment>()
  const add = (kind: string, id: string, name: string, slot: Slot): void => {
    const old = `${kind}:${id}`
    if (id !== 'brak') all.set(old, {id: old, name, slot, cut: 'dawne', colors: [], old, price: 90, joke: ''})
  }
  for (const [id, name] of Object.entries(HATS)) add('hat', id, name, 'glowa')
  for (const [id, name] of Object.entries(GLASSES)) add('glasses', id, name, 'oczy')
  for (const [id, name] of Object.entries(OUTFITS)) add('outfit', id, name, OLD_SLOTS[id as keyof typeof OLD_SLOTS])
  return all
}
