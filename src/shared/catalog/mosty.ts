import {type Dir, DX, DY, isDiagonal, SIDES} from '../geo.ts'
import type {Lift} from '../zwodzone.ts'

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
  /** O ile środek pomostu jest wyżej niż brzegi. Ujemne = zwisa. */
  rise?: number
  /** O ile pomost podnosi się na jednym polu, zanim dojdzie do `rise` */
  slope?: number
  /**
   * Podpory, przez które nic nie przepłynie: co ile pól stoją i pół ich szerokości. Z `open` jest odwrotnie: w wodzie stoi
   * cały most, a co `every` pól ma przepust.
   */
  blocks?: {every: number; half: number; open?: true}
  joke: string
}

const NOGI: readonly Carry[] = ['pieszo']
const DROGA: readonly Carry[] = ['pieszo', 'auto']
const TOR: readonly Carry[] = ['pieszo', 'pociag']
const WSZYSCY: readonly Carry[] = ['pieszo', 'auto', 'pociag']

const LIST: readonly BridgeType[] = [
  // Na piechotę
  {
    id: 'patyki',
    name: 'Kładka z patyków',
    carries: [],
    min: 1,
    max: 3,
    base: 5,
    cost: 5,
    level: 1,
    speed: 1,
    rise: -0.05,
    joke: 'Najtańsza. Wytrzyma motyla, jeśli wstrzyma oddech.'
  },
  {
    id: 'kamienie',
    name: 'Kamienie w rządku',
    carries: NOGI,
    min: 1,
    max: 3,
    base: 10,
    cost: 12,
    level: 1,
    speed: 1,
    rise: -0.1,
    slope: 0.1,
    joke: 'Most dla tych, którzy umieją liczyć kroki.'
  },
  {
    id: 'kladka',
    name: 'Kładka z desek',
    carries: NOGI,
    min: 1,
    max: 5,
    base: 20,
    cost: 18,
    level: 1,
    speed: 1,
    joke: 'Skrzypi, więc z daleka słychać, kto idzie.'
  },
  {
    id: 'linowa',
    name: 'Kładka Indiany Dżonsa',
    real: 'mosty linowe Inków',
    carries: NOGI,
    min: 3,
    max: 9,
    base: 60,
    cost: 30,
    level: 2,
    speed: 1,
    rise: -0.2,
    slope: 0.07,
    joke: 'Nie patrzeć w dół. W bok też nie.'
  },
  {
    id: 'rialto',
    name: 'Rialto na raty',
    real: 'Ponte di Rialto, Wenecja',
    carries: NOGI,
    min: 1,
    max: 4,
    base: 1800,
    cost: 700,
    level: 6,
    speed: 1,
    rise: 0.62,
    slope: 0.34,
    joke: 'Na szczycie magnesy, na dole gondole.'
  },
  {
    id: 'wekio',
    name: 'Ponte Wekio',
    real: 'Ponte Vecchio, Florencja',
    carries: NOGI,
    min: 2,
    max: 5,
    base: 2400,
    cost: 900,
    level: 8,
    speed: 1,
    joke: 'Więcej jubilerów niż przechodniów.'
  },
  {
    id: 'dlonie',
    name: 'Most w dobrych rękach',
    real: 'Złoty Most, Bà Nà, Wietnam',
    carries: NOGI,
    min: 3,
    max: 7,
    base: 3200,
    cost: 850,
    level: 9,
    speed: 1,
    rise: 0.45,
    joke: 'Olbrzym trzyma. Prosi tylko nie łaskotać.'
  },
  // Drogowe
  {
    id: 'drewniany',
    name: 'Most drewniany',
    carries: DROGA,
    min: 1,
    max: 4,
    base: 120,
    cost: 55,
    level: 2,
    speed: 0.5,
    joke: 'Nośność trzy tony albo jeden wujek z grillem.'
  },
  {
    id: 'zwodzony',
    name: 'Zwodzony Van Gocha',
    real: 'Pont de Langlois, Arles',
    carries: DROGA,
    min: 1,
    max: 3,
    base: 380,
    cost: 140,
    level: 3,
    speed: 0.55,
    joke: 'Podnosi się przed barką i przed podatkiem.'
  },
  {
    id: 'kryty',
    name: 'Kryty dachem',
    real: 'mosty w Madison County',
    carries: DROGA,
    min: 1,
    max: 4,
    base: 420,
    cost: 170,
    level: 4,
    speed: 0.6,
    joke: 'Co się stało na moście, zostaje na moście.'
  },
  {
    id: 'karola',
    name: 'Most Karolka',
    real: 'Karlův most, Praga',
    carries: DROGA,
    min: 3,
    max: 8,
    base: 3600,
    cost: 780,
    level: 9,
    speed: 0.6,
    rise: 0.24,
    joke: 'Święci stoją za darmo. Portret kosztuje.'
  },
  {
    id: 'taler',
    name: 'Tałer Bridż',
    real: 'Tower Bridge, Londyn',
    carries: DROGA,
    min: 4,
    max: 7,
    base: 9000,
    cost: 1600,
    level: 12,
    speed: 0.8,
    rise: 0.3,
    joke: 'Podnosi się, gdy najbardziej się spieszysz.'
  },
  {
    id: 'swietokrzyzak',
    name: 'Świętokrzyżak',
    real: 'Most Świętokrzyski, Warszawa',
    carries: DROGA,
    min: 4,
    max: 8,
    base: 6000,
    cost: 1100,
    level: 11,
    speed: 0.95,
    rise: 0.3,
    joke: 'Pod spodem syrenka czeka na autobus.'
  },
  {
    id: 'smok',
    name: 'Smok na służbie',
    real: 'Cầu Rồng, Đà Nẵng, Wietnam',
    carries: DROGA,
    min: 4,
    max: 8,
    base: 8000,
    cost: 1300,
    level: 13,
    speed: 0.9,
    rise: 0.25,
    joke: 'W soboty zieje ogniem, w niedziele odpoczywa.'
  },
  {
    id: 'golden',
    name: 'Golden Gejt',
    real: 'Golden Gate, San Francisco',
    carries: DROGA,
    min: 6,
    max: 9,
    base: 14_000,
    cost: 2200,
    level: 14,
    speed: 1,
    rise: 0.6,
    joke: 'Maluje się go bez przerwy, bo farba była na kredyt.'
  },
  {
    id: 'mijo',
    name: 'Wiadukt Mijo',
    real: 'Viaduc de Millau, Francja',
    // Autostrada w chmurach: pieszego zdmuchnie
    carries: ['auto'],
    min: 6,
    max: 9,
    base: 13_000,
    cost: 2000,
    level: 15,
    speed: 1,
    rise: 0.7,
    joke: 'Z góry widać chmury, z dołu widać rachunek.'
  },
  // Kolejowe
  {
    id: 'kozlowy',
    name: 'Most kolejowy na kozłach',
    carries: TOR,
    min: 1,
    max: 8,
    base: 160,
    cost: 70,
    level: 2,
    speed: 0.6,
    rise: 0.4,
    joke: 'Maszyniści jadą po nim z zamkniętymi oczami.'
  },
  {
    id: 'kratownica',
    name: 'Stalowa kratownica',
    carries: TOR,
    min: 1,
    max: 9,
    base: 700,
    cost: 210,
    level: 4,
    speed: 0.85,
    joke: 'Nitów więcej niż pasażerów.'
  },
  {
    id: 'stanczyki',
    name: 'Stańczyki bis',
    real: 'wiadukty w Stańczykach',
    carries: TOR,
    min: 3,
    max: 8,
    base: 2600,
    cost: 520,
    level: 7,
    speed: 0.9,
    rise: 0.62,
    joke: 'Tamten czeka na pociąg od wojny. Ten się doczekał.'
  },
  {
    id: 'glenfajnal',
    name: 'Wiadukt Glenfajnal',
    real: 'Glenfinnan, Szkocja',
    carries: TOR,
    min: 4,
    max: 9,
    base: 4800,
    cost: 900,
    level: 10,
    speed: 1,
    rise: 0.68,
    joke: 'Pociąg z sowami odjeżdża o 11:00.'
  },
  {
    id: 'fort',
    name: 'Fort Bridż',
    real: 'Forth Bridge, Szkocja',
    carries: TOR,
    min: 5,
    max: 9,
    base: 9500,
    cost: 1500,
    level: 13,
    speed: 1,
    rise: 0.4,
    joke: 'Trzy czerwone dinozaury trzymają się za ogony.'
  },
  // Dla wszystkich naraz: szyny leżą w jezdni
  {
    id: 'kamienny',
    name: 'Kamienny łuk',
    carries: WSZYSCY,
    min: 1,
    max: 5,
    base: 480,
    cost: 230,
    level: 3,
    speed: 0.75,
    rise: 0.2,
    slope: 0.1,
    joke: 'Budowali Rzymianie. Fakturę wystawił Mietek.'
  },
  {
    id: 'zelbet',
    name: 'Żelbet gminny',
    carries: WSZYSCY,
    min: 1,
    max: 6,
    base: 900,
    cost: 320,
    level: 5,
    speed: 0.9,
    joke: 'Szary, brzydki i nie do zdarcia. Jak wójt.'
  },
  {
    id: 'tczew',
    name: 'Tczewski z basztami',
    real: 'Most Tczewski',
    carries: WSZYSCY,
    min: 3,
    max: 9,
    base: 3400,
    cost: 620,
    level: 8,
    speed: 0.85,
    joke: 'Zamek, przez który przejeżdża pociąg.'
  },
  {
    id: 'podwieszany',
    name: 'Podwieszany',
    carries: WSZYSCY,
    min: 4,
    max: 8,
    base: 5200,
    cost: 1000,
    level: 10,
    speed: 1,
    rise: 0.3,
    joke: 'Wisi na linach i na słowie honoru.'
  },
  {
    id: 'bruklin',
    name: 'Bruklin Bridż',
    real: 'Brooklyn Bridge, Nowy Jork',
    carries: WSZYSCY,
    min: 5,
    max: 9,
    base: 11_000,
    cost: 1700,
    level: 13,
    speed: 0.9,
    rise: 0.45,
    joke: 'Sprzedany turystom już czternaście razy.'
  },
  {
    id: 'sydnej',
    name: 'Sydnej Harbur',
    real: 'Harbour Bridge, Sydney',
    carries: WSZYSCY,
    min: 4,
    max: 9,
    base: 12_000,
    cost: 1900,
    level: 14,
    speed: 1,
    rise: 0.3,
    joke: 'Miejscowi mówią na niego wieszak.'
  },
  {
    id: 'eresund',
    name: 'Eresund Ekspres',
    real: 'Øresundsbron, Dania i Szwecja',
    carries: WSZYSCY,
    min: 6,
    max: 9,
    base: 15_000,
    cost: 2400,
    level: 16,
    speed: 1,
    rise: 0.55,
    joke: 'W połowie zmienia się kraj i cena bułki.'
  },
  {
    id: 'akaszi',
    name: 'Akaszi Kajkio',
    real: 'Akashi Kaikyō, Japonia',
    carries: WSZYSCY,
    min: 7,
    max: 9,
    base: 20_000,
    cost: 3000,
    level: 18,
    speed: 1,
    rise: 0.6,
    joke: 'Po trzęsieniu ziemi urósł o metr. Podatek też.'
  },
  // Przez całe jezioro
  {
    id: 'ubein',
    name: 'Tekowy U Bejn',
    real: 'U Bein, Mjanma',
    carries: NOGI,
    min: 6,
    max: 40,
    base: 150,
    cost: 45,
    level: 4,
    speed: 1,
    joke: 'Ma tysiąc słupów i ani jednej poręczy.'
  },
  {
    id: 'pontony',
    name: 'Pontonowy',
    real: 'Evergreen Point, Seattle',
    carries: DROGA,
    min: 6,
    max: 26,
    base: 900,
    cost: 260,
    level: 6,
    speed: 0.6,
    joke: 'Buja tak, że choroba morska łapie kierowców.'
  },
  {
    id: 'grobla',
    name: 'Grobla z przepustami',
    real: 'Causeway, Singapur i Malezja',
    carries: WSZYSCY,
    min: 8,
    max: 40,
    base: 2200,
    cost: 420,
    level: 7,
    speed: 0.9,
    blocks: {every: 7, half: 0.55, open: true},
    joke: 'Wsypano tu pół góry. Druga połowa czeka na dotację.'
  },
  {
    id: 'fordon',
    name: 'Fordoński',
    real: 'Most Fordoński, Bydgoszcz',
    carries: WSZYSCY,
    min: 8,
    max: 40,
    base: 5200,
    cost: 680,
    level: 9,
    speed: 0.85,
    rise: 0.5,
    slope: 0.1,
    joke: 'Kto liczy przęsła, ten zawsze gubi się przy siódmym.'
  },
  {
    id: 'siedem',
    name: 'Siedem Mil',
    real: 'Seven Mile Bridge, Floryda',
    carries: DROGA,
    min: 10,
    max: 40,
    base: 7000,
    cost: 780,
    level: 11,
    speed: 1,
    rise: 1.9,
    slope: 0.11,
    joke: 'Latarnie są zajęte. Pelikany mają rezerwację.'
  },
  {
    id: 'rion',
    name: 'Rion Antirion',
    real: 'Rion–Andirrion, Grecja',
    carries: DROGA,
    min: 14,
    max: 40,
    base: 26_000,
    cost: 2300,
    level: 17,
    speed: 1,
    rise: 2.2,
    slope: 0.17,
    blocks: {every: 9, half: 0.5},
    joke: 'Stoi na dnie luzem, więc trzęsienie ziemi go najwyżej przestawi.'
  },
  {
    id: 'czanakkale',
    name: 'Czanakkale',
    real: 'Most Çanakkale 1915, Turcja',
    carries: WSZYSCY,
    min: 16,
    max: 40,
    base: 38_000,
    cost: 3200,
    level: 20,
    speed: 1,
    rise: 2.4,
    slope: 0.18,
    blocks: {every: 99, half: 0.45},
    joke: 'Łączy dwa kontynenty i dzieli budżet na pół.'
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
/** Szerszej wody nie przeskoczy żaden most */
export const WIDEST = Math.max(...LIST.map(b => b.max))
export const reaches = (type: BridgeType, tiles: number): boolean => tiles >= type.min && tiles <= type.max
/** Most, po którym droga i tor biegną razem */
export const isShared = (type: BridgeType): boolean => type.carries.includes('auto') && type.carries.includes('pociag')
/** Czy da się na niego wejść. Na patyki też, tylko nie na długo. */
export const isWalkable = (type: BridgeType): boolean => !type.carries.length || type.carries.includes('pieszo')

/** Poziom podtorza, jezdni i desek przy brzegu. Tę samą liczbę zna `trackHeight`. */
export const DECK = 0.12

/** Poziom pomostu na środku pola `i` z `n`: jeden dla toru, drogi, auta i postaci */
export function deckLevel(type: BridgeType, i: number, n: number): number {
  const rise = type.rise ?? 0
  const slope = type.slope ?? 0.17
  const [high, climb] = [Math.abs(rise), slope * Math.min(i, n - 1 - i)]
  // Wysoki most wygina się u góry łagodnie, bo na ostrym załamaniu wagon wisiałby w powietrzu
  const bend = high > 1 ? slope * 3 : 0
  const cut = bend && Math.max(0, bend - Math.abs(high - climb)) ** 2 / (4 * bend)
  return DECK + Math.sign(rise) * (Math.min(high, climb) - cut)
}

/** Środki podpór albo przepustów, w polach od środka pierwszego pola mostu */
export function standsOf({blocks}: BridgeType, n: number): number[] {
  if (!blocks) return []
  const count = Math.max(blocks.open ? 1 : 2, Math.round(n / blocks.every))
  return Array.from({length: count}, (_, i) => ((i + 0.5) * n) / count - 0.5)
}

/** Czy most stoi tu w wodzie od dna po pomost */
export const isSolid = (type: BridgeType, n: number, at: number): boolean =>
  type.blocks !== undefined && standsOf(type, n).some(p => Math.abs(p - at) < type.blocks!.half) !== (type.blocks.open ?? false)

/** Most na mapie: pierwsze pole wody, kierunek i liczba pól */
export interface Placed {
  type: string
  x: number
  y: number
  dir: Dir
  n: number
  /** Zwodzony w ruchu albo w górze; bez tego leży i wpuszcza wszystkich */
  lift?: Lift
}

/** Miejsce punktu względem mostu: `at` pól od środka pierwszego pola i `side` w bok od osi */
export function alongBridge(b: Placed, px: number, py: number): {at: number; side: number} {
  const [dx, dy] = [px - b.x - 0.5, py - b.y - 0.5]
  const long = isDiagonal(b.dir) ? 2 : 1
  return {at: (dx * DX[b.dir] + dy * DY[b.dir]) / long, side: (dy * DX[b.dir] - dx * DY[b.dir]) / Math.sqrt(long)}
}

/** Wysokość pomostu między środkami pól; `from` i `to` to poziom brzegów, na które wjeżdża */
export function deckAt(type: BridgeType, n: number, at: number, from = 0, to = 0): number {
  const level = (i: number): number => (i < 0 ? from : i >= n ? to : deckLevel(type, i, n))
  const i = Math.floor(at)
  return level(i) + (level(i + 1) - level(i)) * (at - i)
}

/** Most pod stopami. Skośny zahacza o rogi sąsiednich pól, więc samo pole nie wystarczy. */
export function bridgeUnder<B extends Placed>(
  view: {bridgeInfo(x: number, y: number): B | undefined},
  px: number,
  py: number
): B | undefined {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const here = view.bridgeInfo(x, y)
  if (here) return here
  for (const d of SIDES) {
    const b = view.bridgeInfo(x + DX[d], y + DY[d])
    if (b && isDiagonal(b.dir) && Math.abs(alongBridge(b, px, py).side) < 0.5) return b
  }
  return undefined
}
