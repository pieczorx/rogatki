/** Wiadukt pod tor. Każdy przechodzi nad pociągiem z drutem, a różnią się ceną, długością i tym, jak szybko wolno po nich jechać. */
export interface WiaduktType {
  id: string
  name: string
  /** Prawdziwy wiadukt, na który mruga nazwa */
  real?: string
  /** Ile prostych pól zajmuje najazd z każdej strony */
  rampa: number
  /** Ile pól naraz przeskoczy przęsło */
  max: number
  /** Co ile pól stoi pod przęsłem filar i połowa jego grubości */
  filar: {co: number; half: number}
  /** Stała część ceny i cena za pole razem z szynami */
  base: number
  cost: number
  level: number
  /** Mnożnik prędkości */
  speed: number
  joke: string
}

const LIST: readonly WiaduktType[] = [
  {
    id: 'bale',
    name: 'Estakada z bali',
    real: 'Kinsol Trestle, Kanada',
    rampa: 6,
    max: 4,
    filar: {co: 1, half: 0.1},
    base: 260,
    cost: 45,
    level: 3,
    speed: 0.5,
    joke: 'Las na dole, las na górze, a pomiędzy ktoś z młotkiem.'
  },
  {
    id: 'krata',
    name: 'Wiadukt kratowy',
    rampa: 6,
    max: 7,
    filar: {co: 2, half: 0.11},
    base: 900,
    cost: 130,
    level: 5,
    speed: 0.85,
    joke: 'Pod spodem słychać każdy pociąg. Na górze słychać tylko ptaki.'
  },
  {
    id: 'ceglany',
    name: 'Wiadukt ceglany',
    real: 'Göltzschtalbrücke, Saksonia',
    rampa: 7,
    max: 12,
    filar: {co: 1, half: 0.12},
    base: 1500,
    cost: 170,
    level: 7,
    speed: 0.75,
    joke: 'Pół miliona cegieł. Jedna nie pasuje, ale nikt nie pamięta która.'
  },
  {
    id: 'beton',
    name: 'Estakada betonowa',
    rampa: 8,
    max: 18,
    filar: {co: 2, half: 0.18},
    base: 2800,
    cost: 240,
    level: 10,
    speed: 1,
    joke: 'Gładka jak stół. Mewy już wybrały sobie słup.'
  }
]

export const WIADUKT_LIST = LIST
/** Poziom, od którego da się postawić pierwszy z nich */
export const WIADUKTY_OD = Math.min(...LIST.map(w => w.level))
export const WIADUKTY: ReadonlyMap<string, WiaduktType> = new Map(LIST.map(w => [w.id, w]))
export const wiaduktType = (id: string): WiaduktType => {
  const type = WIADUKTY.get(id)
  if (!type) throw new Error(`Nieznany wiadukt: ${id}`)
  return type
}
/** Cena całości: `n` to pola przęsła razem z obiema rampami */
export const cenaWiaduktu = (type: WiaduktType, n: number): number => type.base + type.cost * n
