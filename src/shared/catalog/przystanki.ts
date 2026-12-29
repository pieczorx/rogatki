import type {Layer} from '../rail.ts'

/**
 * Katalog przystanków: kolej, tramwaj, autobus i trolejbus mają wspólne zasady, a różnią się rodzajami.
 * Każdy pyta o przystanek przez `stopTypeOf`, a nie o jego poziom.
 */

/** Co przystanek robi poza tym, że się przy nim stoi. Liczby są w `StopType.perk`. */
export type StopPerk =
  /** Bilety wsiadających droższe o tyle, 0.1 = 10% */
  | 'bilet'
  /** Tyle zarabia na minutę sam: kiosk, bar, automat z kawą */
  | 'handel'
  /** O tyle więcej ludzi wychodzi z domów */
  | 'przyciaga'
  /** Deszcz, mróz i upał nikomu tu nie przeszkadzają */
  | 'dach'
  /** Maszynista kosztuje tu mniej */
  | 'zaplecze'
  /** Tyle sztuk towaru czeka na rampie ponad zwykłe miejsce */
  | 'rampa'
  /** Turyści chcą go zobaczyć */
  | 'widok'

export interface StopType {
  id: string
  name: string
  /** Prawdziwa nazwa budowli, na którą mruga śmieszna */
  real?: string
  joke: string
  /** Przy czym może stać */
  layers: readonly Layer[]
  price: number
  /** Od którego poziomu gracza; brak = od początku */
  level?: number
  /** Ile pól wzdłuż toru zajmuje peron: dłuższy skład staje cały przy peronie */
  long: number
  /** Ile pól w bok od toru zajmuje budynek; 0 = mieści się w polu toru, na chodniku albo na wysepce */
  deep: number
  /** Ile osób czeka po każdej stronie */
  room: number
  /** Z ilu pól przychodzą ludzie */
  reach: number
  /** Jak daleko od przystanku może stanąć czoło pociągu */
  berth: number
  /** Ile razy szybciej wsiadają */
  doors: number
  perk?: Partial<Record<StopPerk, number>>
  /** Na co da się przebudować, tak jak domy */
  into: readonly string[]
  /** Dawny poziom, którego wyglądu i liczb używa ten rodzaj */
  dawny?: number
}

/** Przystanki sprzed katalogu, poziomy 1-5. Kto taki ma, ten go ma dalej, z tym samym obrysem i tymi samymi liczbami. */
const DAWNE: Record<Layer, readonly StopType[]> = {
  rail: dawne('rail', ['Przystanek', 'Przystanek z wiatą', 'Stacja', 'Dworzec miejski', 'Dworzec główny']),
  tram: dawne('tram', ['Słupek tramwajowy', 'Wiata tramwajowa', 'Węzeł tramwajowy', 'Centrum tramwajowe', 'Dworzec tramwajowy']),
  bus: dawne('bus', ['Słupek autobusowy', 'Wiata autobusowa', 'Węzeł autobusowy', 'Centrum autobusowe', 'Dworzec autobusowy'])
}

function dawne(layer: Layer, names: readonly string[]): StopType[] {
  return names.map((name, i) => ({
    id: `${layer}-${i + 1}`,
    name,
    joke: '',
    layers: [layer],
    price: [90, 450, 1800, 7000, 24_000][i]!,
    long: 1,
    deep: 1,
    room: [24, 70, 180, 450, 1200][i]!,
    reach: 12 + 2 * i,
    berth: 2 + i,
    doors: 1,
    into: i < 4 ? [`${layer}-${i + 2}`] : [],
    dawny: i + 1
  }))
}

export const STOPS: ReadonlyMap<string, StopType> = new Map(
  Object.values(DAWNE)
    .flat()
    .map(s => [s.id, s])
)

/** Rodzaj przystanku. Zapis sprzed katalogu nie ma `type`, więc mówi o nim poziom. */
export const stopTypeOf = (s: {type?: string; layer: Layer; level: number}): StopType =>
  (s.type === undefined ? undefined : STOPS.get(s.type)) ?? DAWNE[s.layer][Math.max(1, Math.min(5, s.level)) - 1]!

/** Rodzaje, które można postawić przy tej drodze, od najtańszego */
export const stopsFor = (layer: Layer): StopType[] =>
  [...STOPS.values()].filter(s => s.layers.includes(layer)).toSorted((a, b) => a.price - b.price)
