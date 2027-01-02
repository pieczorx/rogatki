import type {Layer} from '../rail.ts'
import type {Rampa} from '../surowce.ts'

/**
 * Katalog przystanków: kolej, tramwaj, autobus i trolejbus mają wspólne zasady, a różnią się rodzajami.
 * Każdy pyta o przystanek przez `stopTypeOf`, a nie o jego poziom.
 */

/** Co przystanek robi poza tym, że się przy nim stoi. Liczby są w `StopType.perk`. */
export type StopPerk =
  /** Bilety wsiadających droższe o tyle, 0.1 = 10% */
  | 'bilet'
  /** Tyle złotych zostawia tu każdy, kto wsiada albo wysiada: kiosk, bar, automat z kawą */
  | 'handel'
  /** O tyle więcej ludzi wychodzi z domów */
  | 'przyciaga'
  /** Zima, deszcz i upał nikogo stąd nie wyganiają */
  | 'dach'
  /** O tyle taniej zatrudnia się tu maszynistę */
  | 'zaplecze'
  /** Tyle sztuk towaru czeka na rampie ponad zwykłe miejsce */
  | 'rampa'
  /** Tylu turystów na minutę przyjeżdża go obejrzeć */
  | 'widok'
  /** Taka część wysiadających idzie stąd na sąsiedni przystanek innej linii: z pociągu na tramwaj, z tramwaju na autobus */
  | 'przesiadka'
  /** Maszynista mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada */
  | 'zadanie'

export interface StopType {
  id: string
  name: string
  /** Prawdziwa nazwa budowli, na którą mruga śmieszna */
  real?: string
  joke: string
  /** Po co go stawiać, jednym zdaniem */
  po: string
  /** Przy czym może stać */
  layers: readonly Layer[]
  price: number
  /** Od którego poziomu gracza; brak = od początku */
  level?: number
  /** Od słupka (1) do dworca (5): zależy od tego cena nowej nazwy. To samo leży w `Station.level`. */
  ranga: number
  /** Ile pól wzdłuż toru zajmuje peron, zawsze nieparzyście: dłuższy skład staje cały przy peronie */
  long: number
  /** Ile pól w bok od toru zajmuje peron z budynkiem; 0 = mieści się na chodniku albo wysepce */
  deep: number
  /** Ile osób czeka po każdej stronie */
  room: number
  /** Z ilu pól przychodzą ludzie */
  reach: number
  /** Jak daleko od końca peronu może stanąć czoło pociągu */
  berth: number
  /** Ile razy szybciej wsiadają */
  doors: number
  /** `wyspa` leży między dwoma torami i obsługuje oba, a `dwa` ma peron po każdej stronie pary torów */
  uklad?: 'wyspa' | 'dwa'
  /** Autobus zjeżdża z jezdni i nikogo nie blokuje */
  zatoka?: true
  /** Przystań z rampą: tyle aut czeka przed nią w kolejce na prom. Bez tego pola wsiadają tylko ludzie. */
  auta?: number
  perk?: Partial<Record<StopPerk, number>>
  /** Nie stoi przy brzegu, tylko przystaje do budynku na palach, na pełnym morzu */
  morski?: true
  /** Rampa towarowa; pyta się przez `rampaOf` z surowce.ts, bo stacja i przystań mają ją zawsze */
  rampa?: Rampa
  /** Na co da się przebudować, tak jak domy */
  into: readonly string[]
  /** Poziom sprzed katalogu, którego wyglądu i liczb używa ten rodzaj */
  dawny?: number
}

/** Przystanki sprzed katalogu, poziomy 1-5. Kto taki ma, ten go ma dalej, z tym samym obrysem i tymi samymi liczbami. */
const DAWNE: Record<Exclude<Layer, 'woda'>, readonly StopType[]> = {
  rail: dawne(
    'rail',
    ['Przystanek', 'Przystanek z wiatą', 'Stacja', 'Dworzec miejski', 'Dworzec główny'],
    'Tabliczka, ławka i dużo wiary.',
    [
      ['rail-zadanie', 'rail-wiata', 'rail-rampa', 'rail-stacyjka', 'rail-dlugi'],
      ['rail-wiata', 'rail-mozaika', 'rail-stacyjka', 'rail-dlugi', 'rail-wyspa'],
      ['rail-stacyjka', 'rail-wyspa', 'rail-kladka', 'rail-zegar', 'rail-kurort'],
      ['rail-zegar', 'rail-kurort', 'rail-podziemny', 'rail-glowny'],
      ['rail-glowny', 'rail-centralny', 'rail-skrzydla']
    ]
  ),
  tram: dawne(
    'tram',
    ['Słupek tramwajowy', 'Wiata tramwajowa', 'Węzeł tramwajowy', 'Centrum tramwajowe', 'Dworzec tramwajowy'],
    'Słupek, rozkład i ktoś, kto już dawno odjechał.',
    [
      ['tram-zadanie', 'tram-wiata', 'tram-grzybek', 'tram-wieden', 'tram-wysepka'],
      ['tram-wieden', 'tram-wysepka', 'tram-grzybek', 'tram-petla'],
      ['tram-wysepka', 'tram-petla', 'tram-secesja', 'tram-wezel'],
      ['tram-secesja', 'tram-wezel', 'tram-podplacem', 'tram-jednorozce'],
      ['tram-podplacem', 'tram-jednorozce', 'tram-hala']
    ]
  ),
  bus: dawne('bus', ['Słupek autobusowy'], 'Rozkład wisi od czasów, gdy autobus jeszcze jeździł.', [
    ['bus-zadanie', 'bus-pks', 'bus-szklana', 'bus-helena', 'bus-zatoka']
  ])
}

function dawne(layer: keyof typeof DAWNE, names: readonly string[], joke: string, into: readonly (readonly string[])[]): StopType[] {
  return names.map((name, i) => ({
    id: `${layer}-${i + 1}`,
    name,
    joke: i ? 'Pamięta czasy, gdy przystanek był po prostu większy albo mniejszy.' : joke,
    po: i ? 'Stoi od dawna i działa jak dawniej. Da się go przebudować na coś z charakterem.' : 'Najtańszy początek każdej linii.',
    layers: [layer],
    price: [90, 450, 1800, 7000, 24_000][i]!,
    ranga: i + 1,
    long: 1,
    deep: 1,
    room: [24, 70, 180, 450, 1200][i]!,
    reach: 12 + 2 * i,
    berth: 2 + i,
    doors: 1,
    into: into[i]!,
    dawny: i + 1
  }))
}

type Wpis = Omit<StopType, 'layers' | 'berth' | 'doors'> & Partial<Pick<StopType, 'berth' | 'doors'>>
const wpisy = (layer: Layer, list: readonly Wpis[]): StopType[] => list.map(t => ({berth: 2, doors: 1, ...t, layers: [layer]}))

const KOLEJ = wpisy('rail', [
  {
    id: 'rail-zadanie',
    name: 'Na machnięcie',
    real: 'Przystanek na żądanie',
    joke: 'Machaj wyraźnie. Mechanik myślał, że pozdrawiasz.',
    po: 'Pociąg z maszynistą mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada.',
    price: 160,
    ranga: 1,
    long: 1,
    deep: 1,
    room: 30,
    reach: 14,
    perk: {zadanie: 1},
    into: ['rail-wiata', 'rail-stacyjka', 'rail-mozaika']
  },
  {
    id: 'rail-wiata',
    name: 'Wiata z falistej blachy',
    joke: 'W deszczu gra na niej cała orkiestra.',
    po: 'Tani dach nad głową: ludzie wychodzą na pociąg także zimą i w upał.',
    price: 420,
    ranga: 2,
    long: 3,
    deep: 1,
    room: 80,
    reach: 14,
    perk: {dach: 1},
    into: ['rail-mozaika', 'rail-stacyjka', 'rail-dlugi', 'rail-wyspa']
  },
  {
    id: 'rail-rampa',
    name: 'Rampa za skupem',
    real: 'Rampa towarowa',
    joke: 'Podobno ma jeszcze zapas cegły z budowy Nowej Huty.',
    po: 'Obok ludzi czeka tu dużo więcej towaru, więc fabryka nie staje, gdy pociąg się spóźni.',
    price: 900,
    level: 2,
    ranga: 2,
    long: 3,
    deep: 1,
    room: 40,
    reach: 12,
    berth: 5,
    perk: {rampa: 400},
    into: ['rail-dlugi', 'rail-stacyjka', 'rail-wyspa']
  },
  {
    id: 'rail-mozaika',
    name: 'Mozaika z PRL-u',
    real: 'Przystanek modernistyczny z lat 70.',
    joke: 'Ptak na ścianie to gołąb pokoju. Reszta gołębi siedzi na dachu.',
    po: 'Ładny, więc ludzie wolą go od auta: z domów wychodzi ich więcej.',
    price: 1500,
    level: 3,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 150,
    reach: 16,
    perk: {dach: 1, przyciaga: 0.12},
    into: ['rail-stacyjka', 'rail-wyspa', 'rail-kladka', 'rail-kurort']
  },
  {
    id: 'rail-dlugi',
    name: 'Peron bez końca',
    joke: 'Twój wagon stanie na drugim końcu. Zawsze.',
    po: 'Najdłuższy za te pieniądze: skład z pięcioma wagonami staje cały przy peronie i wsiada się szybko.',
    price: 1900,
    level: 3,
    ranga: 3,
    long: 11,
    deep: 1,
    room: 160,
    reach: 14,
    berth: 1,
    doors: 1.4,
    into: ['rail-wyspa', 'rail-kladka', 'rail-podziemny', 'rail-centralny']
  },
  {
    id: 'rail-stacyjka',
    name: 'Stacyjka po zawiadowcy',
    real: 'Wiejski dworzec z cegły',
    joke: 'Pelargonie podlewa ktoś, kogo nikt nie widział.',
    po: 'Maszyniści mają tu pokój z czajnikiem, więc zatrudnia się ich o połowę taniej.',
    price: 2200,
    level: 3,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 180,
    reach: 16,
    berth: 3,
    perk: {zaplecze: 0.5},
    into: ['rail-wyspa', 'rail-zegar', 'rail-kurort']
  },
  {
    id: 'rail-wyspa',
    name: 'Peron wyspowy',
    joke: 'Morze torów i jedna palma. Plaża w budowie.',
    po: 'Leży między dwoma torami i obsługuje oba. Drugi tor kładzie się sam, razem z rozjazdami.',
    price: 2800,
    level: 4,
    ranga: 3,
    long: 9,
    deep: 1,
    room: 200,
    reach: 14,
    berth: 1,
    doors: 1.2,
    uklad: 'wyspa',
    into: ['rail-dlugi', 'rail-podziemny', 'rail-centralny', 'rail-skrzydla']
  },
  {
    id: 'rail-kladka',
    name: 'Kładka nad torami',
    joke: 'Winda jest. Tylko od 2019 roku w serwisie.',
    po: 'Peron po każdej stronie dwóch torów, a drugi tor kładzie się sam. Łatwo się tu przesiadać.',
    price: 4600,
    level: 5,
    ranga: 4,
    long: 7,
    deep: 1,
    room: 220,
    reach: 20,
    doors: 1.3,
    uklad: 'dwa',
    perk: {przesiadka: 0.2},
    into: ['rail-podziemny']
  },
  {
    id: 'rail-zegar',
    name: 'Dworzec z zegarem',
    real: 'Dworzec miejski z XIX wieku',
    joke: 'Zegar chodzi dobrze. To pociągi chodzą inaczej.',
    po: 'Bar na peronie dorzuca parę groszy od każdego podróżnego.',
    price: 7200,
    level: 6,
    ranga: 4,
    long: 5,
    deep: 2,
    room: 450,
    reach: 18,
    berth: 4,
    doors: 1.2,
    perk: {handel: 0.4, przyciaga: 0.1},
    into: ['rail-kurort', 'rail-glowny', 'rail-podziemny']
  },
  {
    id: 'rail-kurort',
    name: 'Dworzec zdrojowy',
    real: 'Drewniane dworce w Karpatach i Sudetach',
    joke: 'Powietrze tak zdrowe, że bilet jest na receptę.',
    po: 'Goście płacą tu więcej za bilet, a paru co minutę przyjeżdża dla samej werandy.',
    price: 8500,
    level: 6,
    ranga: 4,
    long: 5,
    deep: 2,
    room: 260,
    reach: 16,
    berth: 3,
    perk: {bilet: 0.15, widok: 8},
    into: ['rail-zegar', 'rail-glowny']
  },
  {
    id: 'rail-podziemny',
    name: 'Dworzec pod ziemią',
    real: 'Warszawa Śródmieście',
    joke: 'Zasięgu nie ma, przeciąg za to najlepszy w kraju.',
    po: 'Na górze widać tylko zejścia, a pod spodem mieści się tłum. Pogoda nic mu nie robi.',
    price: 12_000,
    level: 7,
    ranga: 5,
    long: 7,
    deep: 1,
    room: 700,
    reach: 18,
    berth: 3,
    doors: 1.5,
    perk: {dach: 1},
    into: ['rail-glowny', 'rail-centralny']
  },
  {
    id: 'rail-glowny',
    name: 'Dworzec główny',
    joke: 'Duma województwa. Toaleta: 5 zł, tylko drobne.',
    po: 'Ludzie zjeżdżają się tu z całego miasta, a pod wieżą zawsze ktoś się z kimś umawia.',
    price: 24_000,
    level: 8,
    ranga: 5,
    long: 9,
    deep: 3,
    room: 1200,
    reach: 22,
    berth: 6,
    doors: 1.4,
    perk: {przyciaga: 0.2, handel: 0.5},
    into: ['rail-centralny', 'rail-skrzydla']
  },
  {
    id: 'rail-centralny',
    name: 'Centralny',
    real: 'Warszawa Centralna',
    joke: 'Peron trzeci to nie to samo co tor trzeci. Powodzenia.',
    po: 'Mieści najdłuższy skład i najwięcej ludzi, a sklepy w podziemiach zarabiają na każdym.',
    price: 34_000,
    level: 9,
    ranga: 5,
    long: 11,
    deep: 3,
    room: 1600,
    reach: 22,
    berth: 6,
    doors: 1.6,
    perk: {dach: 1, handel: 0.9, przesiadka: 0.2},
    into: ['rail-glowny', 'rail-skrzydla']
  },
  {
    id: 'rail-skrzydla',
    name: 'Dworzec na skrzydłach',
    real: 'Liège-Guillemins w Belgii',
    joke: 'Architekt chciał ptaka. Księgowa do dziś chce wyjaśnień.',
    po: 'Turyści jadą tu dla samego dachu, a za bilet spod takiego dachu płaci się więcej.',
    price: 42_000,
    level: 10,
    ranga: 5,
    long: 9,
    deep: 2,
    room: 900,
    reach: 20,
    berth: 5,
    doors: 2,
    perk: {widok: 24, bilet: 0.1, dach: 1},
    into: ['rail-glowny', 'rail-centralny']
  },
  {
    id: 'rail-ladownia',
    name: 'Ładownia pod chmurką',
    real: 'Ładownia kolejowa',
    joke: 'Suwnica pamięta Gierka. Gierek jej nie.',
    po: 'Tylko towar: wagony ładują się tu trzy razy szybciej, a na rampie leży sześćset sztuk.',
    price: 2600,
    level: 3,
    ranga: 3,
    long: 7,
    deep: 2,
    room: 0,
    reach: 0,
    berth: 3,
    rampa: {miejsce: 600, tempo: 3, tylko: true},
    into: ['rail-terminal']
  },
  {
    id: 'rail-terminal',
    name: 'Terminal Wszystko Naraz',
    real: 'Terminal przeładunkowy',
    joke: 'Kontener z Szanghaju, a w środku kapcie.',
    po: 'Największa rampa na torach: dwa tysiące sztuk i suwnica, która ładuje osiem razy szybciej.',
    price: 24000,
    level: 9,
    ranga: 4,
    long: 11,
    deep: 3,
    room: 0,
    reach: 0,
    berth: 2,
    rampa: {miejsce: 2000, tempo: 8, tylko: true},
    into: []
  }
])

const TRAMWAJ = wpisy('tram', [
  {
    id: 'tram-zadanie',
    name: 'Tramwaj na żądanie',
    joke: 'Guzik „stop” działa. Dzwonek usłyszał nawet pies w bagażu.',
    po: 'Motorniczy mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada.',
    price: 140,
    ranga: 1,
    long: 1,
    deep: 0,
    room: 28,
    reach: 13,
    perk: {zadanie: 1},
    into: ['tram-wiata', 'tram-grzybek', 'tram-wysepka']
  },
  {
    id: 'tram-wiata',
    name: 'Wiata z reklamą kapci',
    joke: 'Kapcie kupili tylko raz. Reklama wisi czwarty rok.',
    po: 'Staje na zwykłym chodniku, a reklama dorzuca grosz od każdego pasażera.',
    price: 480,
    ranga: 2,
    long: 1,
    deep: 0,
    room: 70,
    reach: 14,
    perk: {dach: 1, handel: 0.15},
    into: ['tram-wieden', 'tram-wysepka', 'tram-grzybek', 'tram-petla']
  },
  {
    id: 'tram-wieden',
    name: 'Przystanek wiedeński',
    joke: 'Auta wjeżdżają na podniesioną jezdnię i przez chwilę są kulturalne.',
    po: 'Jezdnia jest na równi z podłogą tramwaju, więc wsiada się prawie dwa razy szybciej.',
    price: 900,
    level: 3,
    ranga: 2,
    long: 1,
    deep: 0,
    room: 80,
    reach: 14,
    doors: 1.8,
    into: ['tram-wiata', 'tram-wysepka', 'tram-secesja', 'tram-podplacem']
  },
  {
    id: 'tram-grzybek',
    name: 'Grzybek',
    real: 'Betonowa wiata z lat 60.',
    joke: 'Jadalny tylko dla kogoś, kto lubi beton.',
    po: 'Pod betonowym kapeluszem ludzie chętnie czekają, więc wychodzi ich więcej.',
    price: 1300,
    level: 3,
    ranga: 3,
    long: 1,
    deep: 1,
    room: 130,
    reach: 15,
    perk: {dach: 1, przyciaga: 0.1},
    into: ['tram-petla', 'tram-secesja', 'tram-wezel']
  },
  {
    id: 'tram-wysepka',
    name: 'Długa wysepka',
    joke: 'Zielone dla pieszych trwa tyle, co mrugnięcie. Trenuj.',
    po: 'Na trzech polach staje cały długi tramwaj, a po bokach dalej jeżdżą auta.',
    price: 1500,
    level: 3,
    ranga: 3,
    long: 3,
    deep: 0,
    room: 150,
    reach: 14,
    berth: 1,
    doors: 1.3,
    into: ['tram-wieden', 'tram-podplacem', 'tram-jednorozce']
  },
  {
    id: 'tram-petla',
    name: 'Kiosk na końcu świata',
    real: 'Pętla z kioskiem',
    joke: 'Ma wszystko oprócz tego, po co się przyszło.',
    po: 'Kiosk zarabia na każdym pasażerze, a w kantorku tanio zatrudnia się motorniczego.',
    price: 2200,
    level: 4,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 170,
    reach: 15,
    perk: {handel: 0.5, zaplecze: 0.4},
    into: ['tram-wezel', 'tram-secesja', 'tram-hala']
  },
  {
    id: 'tram-secesja',
    name: 'Pawilon ze słonecznikiem',
    real: 'Karlsplatz w Wiedniu',
    joke: 'Tu nawet spóźnienie ma złote brzegi.',
    po: 'Za bilet spod złotych kwiatów płaci się więcej, a turyści robią zdjęcia i wsiadają.',
    price: 6800,
    level: 6,
    ranga: 4,
    long: 3,
    deep: 1,
    room: 220,
    reach: 16,
    perk: {bilet: 0.12, widok: 8},
    into: ['tram-wezel', 'tram-hala']
  },
  {
    id: 'tram-wezel',
    name: 'Fala przesiadkowa',
    real: 'Węzeł przesiadkowy',
    joke: 'Przesiadka trwa trzy minuty. Znalezienie peronu cztery.',
    po: 'Postaw go blisko przystanku kolejowego albo autobusowego: co trzeci pasażer przesiądzie się dalej.',
    price: 8500,
    level: 6,
    ranga: 4,
    long: 5,
    deep: 1,
    room: 420,
    reach: 17,
    doors: 1.3,
    perk: {przesiadka: 0.35, dach: 1},
    into: ['tram-secesja', 'tram-hala']
  },
  {
    id: 'tram-podplacem',
    name: 'Przystanek pod placem',
    real: 'Dworzec Główny Tunel w Krakowie',
    joke: 'Wyjście F prowadzi do wyjścia C. I tak do skutku.',
    po: 'Na chodniku widać tylko schody, a pod nimi czeka kilkaset osób. Nic nie trzeba burzyć.',
    price: 14_000,
    level: 7,
    ranga: 4,
    long: 3,
    deep: 0,
    room: 600,
    reach: 17,
    doors: 1.6,
    perk: {dach: 1},
    into: ['tram-jednorozce', 'tram-hala']
  },
  {
    id: 'tram-jednorozce',
    name: 'Stajnia jednorożców',
    real: 'Piotrkowska Centrum w Łodzi',
    joke: 'Jednorożca nikt nie karmi, bo żyje z biletów ulgowych.',
    po: 'Kolorowy dach nad torami ściąga turystów z daleka. Mieści się w samej ulicy.',
    price: 19_000,
    level: 8,
    ranga: 5,
    long: 3,
    deep: 0,
    room: 420,
    reach: 18,
    doors: 1.4,
    perk: {widok: 16, dach: 1, przyciaga: 0.1},
    into: ['tram-podplacem', 'tram-hala']
  },
  {
    id: 'tram-hala',
    name: 'Szklana hala tramwajowa',
    joke: 'W środku zawsze pachnie bułkami i lekkim spóźnieniem.',
    po: 'Największy z tramwajowych: tłum się mieści, piekarnia zarabia, a ludzie idą z daleka.',
    price: 24_000,
    level: 8,
    ranga: 5,
    long: 5,
    deep: 2,
    room: 1100,
    reach: 20,
    berth: 4,
    doors: 1.5,
    perk: {handel: 0.6, przyciaga: 0.15},
    into: ['tram-jednorozce', 'tram-podplacem']
  }
])

const AUTOBUS = wpisy('bus', [
  {
    id: 'bus-zadanie',
    name: 'Autobus na żądanie',
    joke: 'Kierowca widział. Kierowca nie żałuje.',
    po: 'Kierowca mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada.',
    price: 110,
    ranga: 1,
    long: 1,
    deep: 0,
    room: 26,
    reach: 13,
    perk: {zadanie: 1},
    into: ['bus-pks', 'bus-szklana', 'bus-helena']
  },
  {
    id: 'bus-pks',
    name: 'Betonowa wiata PKS',
    real: 'Wiata z prefabrykatów',
    joke: 'Napis „Kocham Zośkę” jest starszy od Zośki.',
    po: 'Wieś schodzi się do niej z daleka, a beton trzyma od deszczu i od lat 70.',
    price: 380,
    ranga: 2,
    long: 1,
    deep: 1,
    room: 60,
    reach: 18,
    perk: {dach: 1},
    into: ['bus-helena', 'bus-zatoka', 'bus-truskawka', 'bus-kosmos']
  },
  {
    id: 'bus-szklana',
    name: 'Szklana wiata',
    joke: 'Szyba jest już trzecia w tym miesiącu. Trzymamy kciuki.',
    po: 'Mieści się na zwykłym chodniku i chroni przed pogodą.',
    price: 520,
    ranga: 2,
    long: 1,
    deep: 0,
    room: 75,
    reach: 14,
    perk: {dach: 1},
    into: ['bus-zatoka', 'bus-tuba', 'bus-wezel']
  },
  {
    id: 'bus-helena',
    name: 'Ławeczka pani Heleny',
    joke: 'Pani Helena wie, kto, z kim i dokąd. I kto nie skasował.',
    po: 'Miejsca mało, ale na ploteczki wychodzi z domów o jedną trzecią ludzi więcej.',
    price: 700,
    level: 2,
    ranga: 2,
    long: 1,
    deep: 1,
    room: 40,
    reach: 14,
    perk: {przyciaga: 0.35},
    into: ['bus-pks', 'bus-truskawka', 'bus-petla']
  },
  {
    id: 'bus-zatoka',
    name: 'Zatoka',
    joke: 'Ryb nie ma. Jest za to auto na awaryjnych, tylko na chwilkę.',
    po: 'Po stronie wiaty autobus zjeżdża z jezdni i nie robi korka, a wsiada się bez pośpiechu.',
    price: 1100,
    level: 3,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 100,
    reach: 14,
    berth: 1,
    doors: 1.3,
    zatoka: true,
    into: ['bus-petla', 'bus-tuba', 'bus-wezel']
  },
  {
    id: 'bus-petla',
    name: 'Pętla z budką',
    real: 'Pętla autobusowa',
    joke: 'Kierowca ma tu cztery minuty na kawę i całe życie w dwóch zdaniach.',
    po: 'Budka z zapiekankami zarabia na każdym, a w dyżurce tanio zatrudnia się kierowcę.',
    price: 2400,
    level: 4,
    ranga: 3,
    long: 3,
    deep: 2,
    room: 170,
    reach: 15,
    zatoka: true,
    perk: {handel: 0.5, zaplecze: 0.5},
    into: ['bus-wezel', 'bus-parking', 'bus-spodek']
  },
  {
    id: 'bus-truskawka',
    name: 'Truskawka',
    real: 'Owocowe przystanki w Konagai w Japonii',
    joke: 'Pestki to okna. Szypułki nie jeść, jest z betonu.',
    po: 'Malutka, ale co minutę ktoś przyjeżdża zrobić sobie z nią zdjęcie.',
    price: 2600,
    level: 4,
    ranga: 3,
    long: 1,
    deep: 1,
    room: 45,
    reach: 14,
    perk: {widok: 9, dach: 1},
    into: ['bus-helena', 'bus-kosmos']
  },
  {
    id: 'bus-kosmos',
    name: 'Przystanek kosmiczny',
    real: 'Radzieckie przystanki z Kaukazu',
    joke: 'Projektant dostał zlecenie na wiatę i zobaczył w nim swoją szansę.',
    po: 'Betonowa muszla nad drogą: turyści, dach i więcej chętnych z okolicy.',
    price: 3800,
    level: 5,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 140,
    reach: 16,
    perk: {widok: 6, dach: 1, przyciaga: 0.1},
    into: ['bus-truskawka', 'bus-tuba', 'bus-spodek']
  },
  {
    id: 'bus-parking',
    name: 'Parkuj i narzekaj',
    real: 'Parking P+R',
    joke: 'Miejsca są zawsze. Dziś akurat nie.',
    po: 'Kierowcy zostawiają tu auta, więc ludzie zjeżdżają się z najdalszej okolicy.',
    price: 5200,
    level: 6,
    ranga: 4,
    long: 3,
    deep: 2,
    room: 240,
    reach: 27,
    zatoka: true,
    into: ['bus-wezel', 'bus-petla', 'bus-spodek']
  },
  {
    id: 'bus-tuba',
    name: 'Szklana tuba',
    real: 'Przystanek w Kurytybie w Brazylii',
    joke: 'Bilet kasuje się przed wejściem, więc kanar nudzi się w środku.',
    po: 'Podłoga jest na wysokości autobusu, a bilety kasuje bramka: wsiada się trzy razy szybciej.',
    price: 6400,
    level: 6,
    ranga: 4,
    long: 3,
    deep: 1,
    room: 190,
    reach: 15,
    doors: 3,
    perk: {dach: 1},
    into: ['bus-wezel', 'bus-kosmos', 'bus-spodek']
  },
  {
    id: 'bus-wezel',
    name: 'Zielony węzeł',
    real: 'Węzeł przesiadkowy',
    joke: 'Na dachu rośnie łąka. Koszona jest częściej niż ta w parku.',
    po: 'Postaw go blisko tramwaju albo kolei: co trzeci pasażer przesiądzie się dalej.',
    price: 8200,
    level: 6,
    ranga: 4,
    long: 5,
    deep: 1,
    room: 400,
    reach: 16,
    doors: 1.3,
    zatoka: true,
    perk: {przesiadka: 0.35, dach: 1},
    into: ['bus-tuba', 'bus-parking', 'bus-spodek']
  },
  {
    id: 'bus-spodek',
    name: 'Spodek przy PKS-ie',
    real: 'Dworzec autobusowy w Kielcach',
    joke: 'Kosmici wylądowali, przeczytali rozkład i zostali na noc.',
    po: 'Największy z autobusowych. Ludzie zjeżdżają się z całej okolicy, a kierowców zatrudnia się tu za pół ceny.',
    price: 21_000,
    level: 8,
    ranga: 5,
    long: 5,
    deep: 3,
    room: 1000,
    reach: 21,
    berth: 3,
    doors: 1.5,
    zatoka: true,
    perk: {zaplecze: 0.5, handel: 0.5, widok: 6},
    into: ['bus-wezel', 'bus-parking']
  },
  {
    id: 'bus-rampa',
    name: 'Rampa za sklepem',
    real: 'Rampa dostawcza',
    joke: 'Kierowca był. Nikogo nie zastał.',
    po: 'Tu ładują się ciężarówki. Mieści się przy każdej ulicy.',
    price: 700,
    level: 2,
    ranga: 1,
    long: 1,
    deep: 1,
    room: 0,
    reach: 0,
    berth: 2,
    rampa: {miejsce: 200, tempo: 1.5, tylko: true},
    into: ['bus-arbuz', 'bus-baza']
  },
  {
    id: 'bus-arbuz',
    name: 'Giełda pod Arbuzem',
    real: 'Giełda warzywna',
    joke: 'Druga połowa była, ale klienci chcieli spróbować.',
    po: 'Czterysta pięćdziesiąt sztuk na podeście, a ładuje się tu dwa i pół raza szybciej.',
    price: 2400,
    level: 4,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 0,
    reach: 0,
    berth: 2,
    rampa: {miejsce: 450, tempo: 2.5, tylko: true},
    into: ['bus-baza', 'bus-karton']
  },
  {
    id: 'bus-baza',
    name: 'Baza u Tirowca',
    real: 'Baza przeładunkowa',
    joke: 'Kawa z termosu, kanapka z domu, trasa z głowy.',
    po: 'Osiemset sztuk na placu i wózki widłowe, które ładują cztery razy szybciej.',
    price: 6500,
    level: 5,
    ranga: 3,
    long: 3,
    deep: 2,
    room: 0,
    reach: 0,
    berth: 2,
    rampa: {miejsce: 800, tempo: 4, tylko: true},
    into: ['bus-karton']
  },
  {
    id: 'bus-karton',
    name: 'Sortownia „Awizo”',
    real: 'Sortownia paczek',
    joke: 'Na kartonie stoi „nie otwierać”. Kaczka nie umie czytać.',
    po: 'Największa rampa przy ulicy: tysiąc sześćset sztuk, trzy doki i sześć razy szybsze ładowanie.',
    price: 17_500,
    level: 8,
    ranga: 4,
    long: 5,
    deep: 3,
    room: 0,
    reach: 0,
    berth: 3,
    rampa: {miejsce: 1600, tempo: 6, tylko: true},
    into: []
  }
])

/** Przystań, która przychodzi razem z budynkiem na morzu */
export const PIRS = 'woda-pirs'

const PRZYSTANIE = wpisy('woda', [
  {
    id: 'woda-pomost',
    name: 'Pomost na słowo honoru',
    real: 'Drewniany pomost',
    joke: 'Trzecia deska jest luźna. Czwarta też, ale o niej nikt nie mówi.',
    po: 'Najtańszy początek linii wodnej: parę desek, tabliczka i ławka.',
    price: 240,
    ranga: 1,
    long: 1,
    deep: 1,
    room: 40,
    reach: 14,
    into: ['woda-wiata', 'woda-rampa', 'woda-ponton', 'woda-molo']
  },
  {
    id: 'woda-ponton',
    name: 'Ponton pod gondolą',
    real: 'Pływający przystanek vaporetto z Wenecji',
    joke: 'Kołysze się tak, że bilet kasuje się sam.',
    po: 'Szerokie wejście: ludzie wsiadają dwa razy szybciej, więc statek krócej stoi.',
    price: 780,
    level: 3,
    ranga: 2,
    long: 1,
    deep: 1,
    room: 90,
    reach: 14,
    doors: 2,
    perk: {dach: 1},
    into: ['woda-wiata', 'woda-molo', 'woda-keja', 'woda-dworzec']
  },
  {
    id: 'woda-wiata',
    name: 'Przystań „U Mewy”',
    real: 'Przystań tramwaju wodnego',
    joke: 'Mewa pilnuje kanapek. Swoich, od chwili gdy je wyjmiesz.',
    po: 'Dach nad głową i więcej miejsca: ludzie czekają także w deszczu i zimą.',
    price: 960,
    level: 3,
    ranga: 2,
    long: 3,
    deep: 1,
    room: 130,
    reach: 15,
    perk: {dach: 1},
    into: ['woda-rampa', 'woda-molo', 'woda-keja', 'woda-latarnia']
  },
  {
    id: 'woda-rampa',
    name: 'Rampa z desek i nadziei',
    real: 'Przeprawa promowa przez rzekę',
    joke: 'Zjazd dla aut. Hamulec ręczny sprawdza się tutaj, a nie na przeglądzie.',
    po: 'Najtańsza przystań, z której na prom wjeżdżają auta. Doprowadź do niej drogę.',
    price: 1900,
    level: 4,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 60,
    reach: 13,
    auta: 8,
    into: ['woda-przeprawa', 'woda-wiata', 'woda-terminal']
  },
  {
    id: 'woda-latarnia',
    name: 'Przystań pod latarnią',
    real: 'Latarnia morska w Kołobrzegu',
    joke: 'Najciemniej jest pod nią, więc latarnik ma swoją latarkę.',
    po: 'Latarnię widać z daleka: przyjeżdżają do niej turyści, a z domów wychodzi więcej ludzi.',
    price: 5200,
    level: 5,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 160,
    reach: 17,
    perk: {widok: 4, przyciaga: 0.12},
    into: ['woda-molo', 'woda-keja', 'woda-dworzec']
  },
  {
    id: 'woda-molo',
    name: 'Molo z goframi',
    real: 'Molo w Sopocie',
    joke: 'Gofr z bitą śmietaną, owocami i opłatą za wejście.',
    po: 'Budka z goframi zarabia na każdym, kto wsiada albo wysiada.',
    price: 6400,
    level: 6,
    ranga: 3,
    long: 3,
    deep: 1,
    room: 240,
    reach: 16,
    doors: 1.3,
    perk: {handel: 0.5, widok: 2},
    into: ['woda-latarnia', 'woda-keja', 'woda-dworzec']
  },
  {
    id: 'woda-przeprawa',
    name: 'Przeprawa z szlabanem',
    real: 'Przeprawa promowa w Świnoujściu',
    joke: 'Szlaban podnosi się dopiero wtedy, gdy wyłączysz silnik.',
    po: 'Trzy pasy oczekiwania: mieści się tu długa kolejka aut, a ludzie mają własne wejście.',
    price: 7200,
    level: 6,
    ranga: 3,
    long: 3,
    deep: 2,
    room: 170,
    reach: 15,
    doors: 1.3,
    auta: 22,
    into: ['woda-terminal', 'woda-baza']
  },
  {
    id: 'woda-keja',
    name: 'Keja spod Żurawia',
    real: 'Żuraw i Długie Pobrzeże w Gdańsku',
    joke: 'Dźwig z czternastego wieku. Przegląd ważny do piętnastego.',
    po: 'Zabytek, więc bilety stąd są droższe, a turyści robią zdjęcia od świtu.',
    price: 14_500,
    level: 8,
    ranga: 4,
    long: 3,
    deep: 2,
    room: 380,
    reach: 17,
    perk: {bilet: 0.12, widok: 6, dach: 1},
    into: ['woda-dworzec', 'woda-latarnia', 'woda-terminal']
  },
  {
    id: 'woda-terminal',
    name: 'Terminal Wiecznej Kolejki',
    real: 'Terminal promowy',
    joke: 'Kasa numer jeden nieczynna. Kasa numer dwa kieruje do jedynki.',
    po: 'Kasa, poczekalnia i plac dla aut. Kapitanów zatrudnia się tu taniej.',
    price: 17_000,
    level: 9,
    ranga: 4,
    long: 5,
    deep: 2,
    room: 520,
    reach: 18,
    berth: 3,
    doors: 1.6,
    auta: 45,
    perk: {zaplecze: 0.3, dach: 1},
    into: ['woda-baza', 'woda-dworzec']
  },
  {
    id: 'woda-dworzec',
    name: 'Dworzec „Pod Kotwicą”',
    real: 'Dworzec Morski w Gdyni',
    joke: 'Zegar chodzi według Batorego, a Batory już nie chodzi.',
    po: 'Najwięcej miejsca dla ludzi, a co trzeci pasażer przesiada się stąd na inną linię.',
    price: 24_000,
    level: 10,
    ranga: 5,
    long: 5,
    deep: 3,
    room: 1300,
    reach: 21,
    berth: 3,
    doors: 1.8,
    perk: {przesiadka: 0.33, dach: 1, handel: 0.3},
    into: ['woda-baza', 'woda-keja']
  },
  {
    id: 'woda-baza',
    name: 'Baza Ostatniego Tira',
    real: 'Baza promów morskich w Świnoujściu',
    joke: 'Kierowca przed tobą jedzie do Szwecji od wtorku.',
    po: 'Ogromny plac dla aut i wielka poczekalnia. W sam raz pod promy, które ledwo widać w całości.',
    price: 39_000,
    level: 12,
    ranga: 5,
    long: 5,
    deep: 3,
    room: 1000,
    reach: 20,
    berth: 4,
    doors: 2.2,
    auta: 110,
    perk: {zaplecze: 0.4, handel: 0.4, dach: 1},
    into: ['woda-terminal', 'woda-dworzec']
  },
  {
    id: 'woda-nabrzeze',
    name: 'Nabrzeże pod dźwigiem',
    real: 'Nabrzeże towarowe',
    joke: 'Dźwigowy widzi stąd morze. Nawet na rzece.',
    po: 'Tylko towar: dźwig ładuje statek trzy razy szybciej niż ręce.',
    price: 5200,
    level: 5,
    ranga: 3,
    long: 3,
    deep: 2,
    room: 0,
    reach: 0,
    berth: 2,
    rampa: {miejsce: 900, tempo: 3, tylko: true},
    into: ['woda-kontenery']
  },
  {
    id: 'woda-kontenery',
    name: 'Port Tysiąca Kontenerów',
    real: 'Terminal kontenerowy',
    joke: 'Naliczono dziewięćset. Reszta płynie.',
    po: 'Trzy tysiące sztuk na nabrzeżu i dwie suwnice.',
    price: 48000,
    level: 11,
    ranga: 5,
    long: 5,
    deep: 3,
    room: 0,
    reach: 0,
    berth: 2,
    rampa: {miejsce: 3000, tempo: 10, tylko: true},
    into: []
  },
  {
    id: PIRS,
    name: 'Pirs na szczudłach',
    real: 'Pomost przy platformie',
    joke: 'Skrzypi w tonacji f-moll. Przy sztormie zmienia na dur.',
    po: 'Jedyna przystań na pełnym morzu: przystawia się ją do budynku na palach. Bierze i ludzi, i towar.',
    price: 900,
    level: 6,
    ranga: 2,
    long: 3,
    deep: 1,
    room: 120,
    reach: 14,
    berth: 3,
    doors: 1.3,
    morski: true,
    into: []
  }
])

export const STOPS: ReadonlyMap<string, StopType> = new Map(
  [...Object.values(DAWNE), KOLEJ, TRAMWAJ, AUTOBUS, PRZYSTANIE].flat().map(s => [s.id, s])
)

/** Rodzaj przystanku. Zapis sprzed katalogu nie ma `type`, więc mówi o nim poziom. */
export function stopTypeOf(s: {type?: string; layer: Layer; level: number}): StopType {
  const known = s.type === undefined ? undefined : STOPS.get(s.type)
  if (known) return known
  // Przystanie doszły już z katalogiem, więc dawnych poziomów nie mają
  if (s.layer === 'woda') return PRZYSTANIE[0]!
  return DAWNE[s.layer][Math.max(1, Math.min(DAWNE[s.layer].length, s.level)) - 1]!
}

/** Rodzaje, które można postawić przy tej drodze, od najtańszego. Z dawnych został tylko najprostszy. */
export const stopsFor = (layer: Layer): StopType[] =>
  [...STOPS.values()].filter(s => s.layers.includes(layer) && (s.dawny ?? 1) === 1).toSorted((a, b) => a.price - b.price)

/** Najprostszy przystanek, od którego zaczyna każdy */
export const pierwszy = (layer: Layer): StopType => (layer === 'woda' ? PRZYSTANIE : DAWNE[layer])[0]!

/** Najdalej ze wszystkich rodzajów: tyle trzeba przejrzeć, szukając sąsiadów */
export const NAJDALSZY_ZASIEG = Math.max(...[...STOPS.values()].map(s => s.reach))

/** Czoło pociągu stojącego tyle pól od środka przystanku jest jeszcze na stacji */
export const stajeDo = (kind: StopType): number => kind.berth + (kind.long >> 1)
export const NAJDALSZY_POSTOJ = Math.max(...[...STOPS.values()].map(stajeDo))

/** Ile w przystanek włożono: dawny poziom płaciło się po kolei od pierwszego */
export const wartosc = (kind: StopType): number =>
  kind.dawny ? DAWNE[kind.layers[0] as keyof typeof DAWNE].slice(0, kind.dawny).reduce((sum, s) => sum + s.price, 0) : kind.price

/** Przebudowa kosztuje różnicę, ale nigdy mniej niż ćwierć nowego przystanku */
export const cenaPrzebudowy = (from: StopType, to: StopType): number => Math.max(Math.ceil(to.price / 4), to.price - wartosc(from))
