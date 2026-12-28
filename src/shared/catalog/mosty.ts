/** Kto przejdzie po moście */
export type Carry = 'pieszo' | 'auto' | 'pociag'

export interface BridgeType {
  id: string
  name: string
  /** Prawdziwy most, na który mruga nazwa */
  real?: string
  /** Pusta lista = nie utrzyma nikogo */
  carries: readonly Carry[]
  /** Ile pól wody przeskoczy */
  min: number
  max: number
  /** Stała część ceny i cena za pole wody */
  base: number
  cost: number
  level: number
  /** Mnożnik prędkości dla aut i pociągów */
  speed: number
  joke: string
}

const LIST: readonly BridgeType[] = [
  {
    id: 'patyki',
    name: 'Kładka z patyków',
    carries: [],
    min: 1,
    max: 2,
    base: 5,
    cost: 5,
    level: 1,
    speed: 1,
    joke: 'Najtańsza. Wytrzyma motyla, jeśli wstrzyma oddech.'
  },
  {
    id: 'kladka',
    name: 'Kładka z desek',
    carries: ['pieszo'],
    min: 1,
    max: 5,
    base: 20,
    cost: 18,
    level: 1,
    speed: 1,
    joke: 'Skrzypi, więc z daleka słychać, kto idzie.'
  },
  {
    id: 'drewniany',
    name: 'Most drewniany',
    carries: ['pieszo', 'auto'],
    min: 1,
    max: 6,
    base: 120,
    cost: 55,
    level: 2,
    speed: 0.5,
    joke: 'Nośność trzy tony albo jeden wujek z grillem.'
  },
  {
    id: 'kozlowy',
    name: 'Most kolejowy na kozłach',
    carries: ['pieszo', 'pociag'],
    min: 1,
    max: 8,
    base: 160,
    cost: 70,
    level: 2,
    speed: 0.6,
    joke: 'Maszyniści jadą po nim z zamkniętymi oczami.'
  }
]

export const BRIDGE_LIST = LIST
export const BRIDGES: ReadonlyMap<string, BridgeType> = new Map(LIST.map(b => [b.id, b]))
export const bridgeType = (id: string): BridgeType => {
  const type = BRIDGES.get(id)
  if (!type) throw new Error(`Nieznany most: ${id}`)
  return type
}
export const bridgeCost = (type: BridgeType, tiles: number): number => type.base + type.cost * tiles
