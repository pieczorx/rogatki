import type {BiomeId} from '../biomy.ts'

/** Co leży w sklepach. Ubrania mają `id` postaci `hat:korona`, żeby szafa wiedziała, gdzie je powiesić. */
export type ItemKind = 'ubranie' | 'jedzenie' | 'sprzet' | 'pamiatka' | 'luksus'

export interface ItemType {
  id: string
  name: string
  kind: ItemKind
  price: number
  level?: number
  /** Kupisz tylko w sklepie stojącym w tej krainie */
  biome?: BiomeId
  /** Znika po użyciu */
  once?: boolean
  joke: string
}

const LIST: readonly ItemType[] = [
  {id: 'telefon', name: 'Telefon', kind: 'sprzet', price: 900, joke: 'Bateria trzyma dwa dni, jeśli nie włączać.'},
  {id: 'kanister', name: 'Kanister benzyny', kind: 'sprzet', price: 60, once: true, joke: 'Dziesięć litrów dumy na poboczu.'},
  {id: 'powerbank', name: 'Powerbank do auta', kind: 'sprzet', price: 90, once: true, joke: 'Waży tyle co pasażer.'},
  {id: 'butla', name: 'Butla wodoru', kind: 'sprzet', price: 120, once: true, joke: 'Nie rzucać. Naprawdę.'}
]

export const ITEM_LIST = LIST
export const ITEMS: ReadonlyMap<string, ItemType> = new Map(LIST.map(i => [i.id, i]))

/** Co sprzedaje dany budynek. Klucz to id budynku z katalogu. */
export const SHELVES: Readonly<Record<string, readonly string[]>> = {
  'kiosk-stacja': ['kanister', 'powerbank', 'butla']
}
