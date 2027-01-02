import type {Resource} from '../worldgen.ts'
import {CHATY} from './budynki/chaty.ts'
import {CUDA} from './budynki/cuda.ts'
import {CUDA_SWIATA} from './budynki/cuda-swiata.ts'
import {DOMY} from './budynki/domy.ts'
import {MAGAZYNY} from './budynki/magazyny.ts'
import {zMaterialami} from './budynki/materialy.ts'
import {MODA} from './budynki/moda.ts'
import {MORZE} from './budynki/morze.ts'
import {NOWE_DOMY} from './budynki/nowe-domy.ts'
import {PALIWA} from './budynki/paliwa.ts'
import {PORTY} from './budynki/porty.ts'
import {PUBLICZNE} from './budynki/publiczne.ts'
import {SALONY} from './budynki/salony.ts'
import {SKLEPY} from './budynki/sklepy.ts'
import {TRAMWAJE} from './budynki/tramwaje.ts'
import {USLUGI} from './budynki/uslugi.ts'
import {WIEZOWCE} from './budynki/wiezowce.ts'
import {ZAJEZDNIE} from './budynki/zajezdnie.ts'
import type {Fuel} from './auta.ts'
import type {Goods} from './types.ts'
import type {Magazyn} from '../surowce.ts'

export type BuildingGroup = 'dom' | 'wiezowiec' | 'cud' | 'sklep' | 'uslugi' | 'fabryka' | 'kurort' | 'wydobycie' | 'paliwo' | 'magazyn'

/** Usług jest kilkadziesiąt, więc w panelu leżą na osobnych półkach */
export type Shelf =
  | 'handel'
  | 'urzedy'
  | 'nauka'
  | 'zdrowie'
  | 'kultura'
  | 'sport'
  | 'rozrywka'
  | 'technika'
  | 'moda'
  | 'motoryzacja'
  | 'port'

export type EffectKind = 'leczenie' | 'nauka' | 'sprzatanie' | 'ochrona' | 'mapa' | 'maszynisci' | 'kurier'
/** Co robi dla okolicy; liczy to `skutki-budynkow.ts` */
export interface BuildingEffect {
  kind: EffectKind
  /** Część od 0 do 1 */
  power: number
  /** Ile pól od ściany */
  reach: number
}

export interface BuildingType {
  id: string
  name: string
  group: BuildingGroup
  shelf?: Shelf
  /** Bok kwadratu, w polach */
  size: number
  /**
   * Rzut budynku od północy, wiersz po wierszu: `#` to ściana, a `.` to miejsce pod spodem, którym przejdzie człowiek,
   * droga, tor i przystanek. Bez planu cały kwadrat jest zajęty.
   */
  plan?: readonly string[]
  /** Prawdziwa budowla, na którą mruga nazwa */
  real?: string
  /** Z czego się go buduje. Tylko ze swojego: ze składu podręcznego i z własnych magazynów. */
  materials?: Partial<Record<Goods, number>>
  /** Na co wolno to przebudować bez burzenia; ten sam rozmiar */
  into?: readonly string[]
  /** Czym tu się tankuje */
  fuel?: Fuel
  /** Ile razy szybciej niż najtańsze stanowisko na to samo paliwo */
  fast?: number
  /** Tyle sztuk każdego towaru z `needs` mieści; brak = plac zakładu, `PLAC`. Zasady stacji są w `shared/paliwo.ts`. */
  zbiornik?: number
  /** Null = nie da się go kupić */
  price: number | null
  /** Cena razem z materiałami, gdy te wyliczyła reguła z `budynki/materialy.ts`: od niej liczy się czynsz, zwrot i majątek */
  wartosc?: number
  /** Poziom gracza */
  level: number
  housing?: number
  jobs?: number
  /** Ilu gości na minutę chce tu przyjechać koleją */
  visitors?: number
  /** Nastrój okolicy: podnosi czynsz w pobliżu i zatrzymuje przyjezdnych, 0.1 = 10% */
  mood?: number
  needs?: readonly Goods[]
  makes?: Goods
  /** Sztuk na minutę przy pełnej obsadzie */
  rate?: number
  /** Obejdzie się bez `needs`, a dopóki je ma, zarabia o tyle więcej: smażalnia ze świeżą rybą, 0.5 = 50% */
  premia?: number
  /** Musi stać najwyżej tyle pól od jeziora albo morza */
  nearWater?: number
  /** Do `nearWater` wystarczy rzeka */
  river?: true
  /** Pomost: pierwszy rząd od frontu dotyka brzegu, a reszta stoi w wodzie. Reguła w `shared/brzeg.ts`. */
  onWater?: true
  /** Pola `.` to deski, po których się chodzi */
  deck?: true
  /** Stoi na palach na pełnym morzu, z dala od brzegu. Reguła w `shared/brzeg.ts`. */
  naMorzu?: true
  /** Od frontu dostaje od razu własny pirs, `woda-pirs` z katalogu przystanków, bo inaczej nikt by tu nie dopłynął */
  pirs?: true
  /** Żyje z wiatru: im mocniej wieje, tym więcej zarabia */
  wiatr?: true
  /** Do tylu pól od ściany statkom nie przeszkadza pogoda, bo widzą, dokąd płyną */
  swiatlo?: number
  /** Stawia się tylko na złożu */
  deposit?: Resource
  effect?: BuildingEffect
  /** Trzyma towar; zasady w docs/SUROWCE.md */
  magazyn?: Magazyn
  joke: string
}

const LIST: readonly BuildingType[] = [
  {
    id: 'dom',
    name: 'Dom',
    group: 'dom',
    size: 1,
    price: 420,
    level: 2,
    housing: 10,
    into: ['blizniak', 'szeregowiec', 'kamienica'],
    joke: 'Kostka z czasów, gdy wszyscy mieli ten sam projekt.'
  },
  {
    id: 'kamienica',
    name: 'Kamienica',
    group: 'dom',
    size: 1,
    price: 1700,
    level: 4,
    housing: 22,
    into: ['kamlodzka', 'plomba'],
    joke: 'Z frontu zabytek, od podwórka też.'
  },
  {
    id: 'blok',
    name: 'Blok w pastelach',
    group: 'dom',
    size: 2,
    price: 7800,
    level: 6,
    housing: 120,
    into: ['plytak', 'ogrodowiec', 'akademik'],
    joke: 'Morela, seledyn i łosoś na jednej ścianie.'
  },
  {
    id: 'akademik',
    name: 'Akademik',
    group: 'dom',
    size: 2,
    price: 16_500,
    level: 8,
    housing: 220,
    mood: 0.05,
    visitors: 6,
    into: ['loftfabryka', 'ogrodowiec'],
    joke: 'Cisza nocna obowiązuje. Kogoś na pewno.'
  },
  {
    id: 'wiezowiec',
    name: 'Wieżowiec',
    group: 'wiezowiec',
    size: 2,
    price: 48_000,
    level: 13,
    housing: 480,
    into: ['klockowiec', 'korkociag', 'artdeco'],
    joke: 'Winda działa. W poniedziałki.'
  },

  {
    id: 'sklepik',
    name: 'Sklep na rogu',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 380,
    level: 1,
    jobs: 3,
    mood: 0.02,
    joke: 'Zaraz wracam. Od wtorku.'
  },
  {
    id: 'skwer',
    name: 'Skwer',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 1,
    price: 140,
    level: 1,
    mood: 0.03,
    joke: 'Nikt jeszcze nie zdążył nic tu postawić.'
  },
  {
    id: 'zapiekanki',
    name: 'Budka z zapiekankami',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 450,
    level: 1,
    jobs: 2,
    mood: 0.02,
    visitors: 2,
    joke: 'Keczup łagodny albo „na pewno?”.'
  },
  {
    id: 'lodziarnia',
    name: 'Lodziarnia',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 700,
    level: 2,
    jobs: 3,
    mood: 0.04,
    visitors: 4,
    joke: 'Kolejka stoi nawet w styczniu.'
  },
  {
    id: 'barmleczny',
    name: 'Bar mleczny',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 800,
    level: 2,
    jobs: 5,
    mood: 0.05,
    visitors: 3,
    joke: 'Leniwe raz! Kto miał leniwe?'
  },
  {
    id: 'fryzjer',
    name: 'Fryzjer',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 850,
    level: 2,
    jobs: 3,
    mood: 0.03,
    joke: 'Tylko końcówki. Przyjdź z czapką.'
  },
  {
    id: 'pizzeria',
    name: 'Pizzeria',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 1300,
    level: 3,
    jobs: 6,
    mood: 0.05,
    visitors: 4,
    joke: 'Z ananasem robią, ale patrzą krzywo. Jak wieża.'
  },
  {
    id: 'burgerownia',
    name: 'Burgerownia',
    group: 'uslugi',
    shelf: 'handel',
    size: 1,
    price: 1500,
    level: 3,
    jobs: 7,
    mood: 0.05,
    visitors: 5,
    joke: 'Bułka z sezamem, sezam z budżetu miasta.'
  },
  {
    id: 'myjnia',
    name: 'Myjnia',
    group: 'uslugi',
    shelf: 'motoryzacja',
    size: 1,
    price: 1100,
    level: 3,
    jobs: 3,
    mood: 0.02,
    joke: 'Umyjesz, a po godzinie pada.'
  },
  {
    id: 'stacjapaliw',
    name: 'Stacja paliw',
    group: 'uslugi',
    shelf: 'motoryzacja',
    size: 2,
    fuel: 'benzyna',
    needs: ['paliwo'],
    zbiornik: 120,
    price: 2600,
    level: 3,
    jobs: 8,
    mood: 0.05,
    visitors: 4,
    joke: 'Hot dog tańszy niż litr. Dlatego brali hot dogi.'
  },
  {
    id: 'dyskont',
    name: 'Dyskont',
    group: 'uslugi',
    shelf: 'handel',
    size: 2,
    price: 2900,
    level: 4,
    jobs: 14,
    mood: 0.08,
    visitors: 6,
    joke: 'Sześć kas, czynna jedna.'
  },
  {
    id: 'parking',
    name: 'Parking piętrowy',
    group: 'uslugi',
    shelf: 'handel',
    size: 2,
    price: 3600,
    level: 5,
    jobs: 3,
    mood: 0.1,
    joke: 'Miejsc: zero. Ale jeździć w kółko wolno.'
  },
  {
    id: 'supermarket',
    name: 'Supermarket',
    group: 'uslugi',
    shelf: 'handel',
    size: 2,
    price: 5600,
    level: 6,
    jobs: 26,
    mood: 0.12,
    visitors: 12,
    joke: 'Wchodzisz po mleko, wychodzisz z leżakiem.'
  },
  {
    id: 'biurowiec',
    name: 'Biurowiec',
    group: 'uslugi',
    shelf: 'handel',
    size: 2,
    price: 13_000,
    level: 8,
    jobs: 60,
    visitors: 14,
    joke: 'To spotkanie mogło być mejlem.'
  },
  {
    id: 'galeria',
    name: 'Galeria handlowa',
    group: 'uslugi',
    shelf: 'handel',
    size: 3,
    price: 38_000,
    level: 12,
    jobs: 80,
    mood: 0.25,
    visitors: 60,
    joke: 'Cztery sklepy z butami i jeden z etui.'
  },
  {
    id: 'poczta',
    name: 'Poczta',
    group: 'uslugi',
    shelf: 'urzedy',
    size: 1,
    price: 900,
    level: 2,
    jobs: 5,
    mood: 0.04,
    visitors: 2,
    joke: 'Kurier był. Awizo też kłamie.'
  },
  {
    id: 'przychodnia',
    name: 'Przychodnia',
    group: 'uslugi',
    shelf: 'zdrowie',
    size: 1,
    price: 1700,
    level: 3,
    jobs: 8,
    mood: 0.09,
    visitors: 4,
    effect: {kind: 'leczenie', power: 0.15, reach: 16},
    joke: 'Ja tylko po receptę.'
  },
  {
    id: 'biblioteka',
    name: 'Biblioteka',
    group: 'uslugi',
    shelf: 'nauka',
    size: 1,
    price: 1800,
    level: 3,
    jobs: 4,
    mood: 0.08,
    visitors: 3,
    effect: {kind: 'mapa', power: 1, reach: 50},
    joke: 'Termin zwrotu minął w 1997.'
  },
  {
    id: 'posterunek',
    name: 'Posterunek',
    group: 'uslugi',
    shelf: 'urzedy',
    size: 1,
    price: 2000,
    level: 4,
    jobs: 10,
    mood: 0.08,
    effect: {kind: 'ochrona', power: 1, reach: 14},
    joke: 'Pączki to dowód rzeczowy.'
  },
  {
    id: 'kosciol',
    name: 'Kościół',
    group: 'uslugi',
    shelf: 'kultura',
    size: 2,
    price: 3400,
    level: 3,
    jobs: 3,
    mood: 0.12,
    visitors: 10,
    joke: 'Dzwony punktualne, w przeciwieństwie do kolei.'
  },
  {
    id: 'domkultury',
    name: 'Dom kultury',
    group: 'uslugi',
    shelf: 'kultura',
    size: 2,
    price: 3900,
    level: 4,
    jobs: 10,
    mood: 0.14,
    visitors: 8,
    joke: 'Zespół zna trzy piosenki, ale głośno.'
  },
  {
    id: 'straz',
    name: 'Straż pożarna',
    group: 'uslugi',
    shelf: 'urzedy',
    size: 2,
    price: 4600,
    level: 5,
    jobs: 18,
    mood: 0.15,
    visitors: 2,
    effect: {kind: 'sprzatanie', power: 0.4, reach: 45},
    joke: 'Dziś zdjęli z drzewa trzy koty i jednego wujka.'
  },
  {
    id: 'ratusz',
    name: 'Ratusz',
    group: 'uslugi',
    shelf: 'urzedy',
    size: 2,
    price: 9000,
    level: 7,
    jobs: 30,
    mood: 0.2,
    visitors: 14,
    joke: 'Każdy zegar na wieży ma własne zdanie.'
  },
  {
    id: 'szpital',
    name: 'Szpital',
    group: 'uslugi',
    shelf: 'zdrowie',
    size: 3,
    price: 32_000,
    level: 11,
    jobs: 80,
    mood: 0.3,
    visitors: 24,
    effect: {kind: 'leczenie', power: 0.6, reach: 48},
    joke: 'Numerek 184, wywołują 12.'
  },
  {
    id: 'muzeum',
    name: 'Muzeum kolei',
    group: 'uslugi',
    shelf: 'kultura',
    size: 3,
    price: 29_000,
    level: 11,
    jobs: 24,
    mood: 0.15,
    visitors: 55,
    effect: {kind: 'maszynisci', power: 0.25, reach: 30},
    joke: 'Obrotnica działa. Resztę proszę nie dotykać.'
  },
  {
    id: 'uniwersytet',
    name: 'Uniwersytet',
    group: 'uslugi',
    shelf: 'nauka',
    size: 3,
    price: 46_000,
    level: 13,
    jobs: 80,
    mood: 0.35,
    visitors: 45,
    effect: {kind: 'nauka', power: 0.5, reach: 36},
    joke: 'Dziekanat czynny we wtorek od 11.05 do 11.20.'
  },
  {
    id: 'placzabaw',
    name: 'Plac zabaw',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 1,
    price: 450,
    level: 2,
    mood: 0.06,
    visitors: 2,
    joke: 'Piasek w butach do wieczora.'
  },
  {
    id: 'boisko',
    name: 'Boisko do kosza',
    group: 'uslugi',
    shelf: 'sport',
    size: 2,
    price: 1200,
    level: 2,
    mood: 0.09,
    visitors: 4,
    joke: 'Siatkę ktoś pożyczył. W 2009.'
  },
  {
    id: 'dzialki',
    name: 'Ogródki działkowe',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 2,
    price: 1300,
    level: 3,
    mood: 0.11,
    visitors: 4,
    joke: 'Cisza od 13 do 15, chyba że kosisz.'
  },
  {
    id: 'skatepark',
    name: 'Skatepark',
    group: 'uslugi',
    shelf: 'sport',
    size: 2,
    price: 1900,
    level: 4,
    mood: 0.1,
    visitors: 6,
    joke: 'Gips gratis.'
  },
  {
    id: 'kino',
    name: 'Kino',
    group: 'uslugi',
    shelf: 'kultura',
    size: 2,
    price: 5200,
    level: 5,
    jobs: 14,
    mood: 0.14,
    visitors: 14,
    joke: 'Popcorn droższy od biletu, bilet od pociągu.'
  },
  {
    id: 'basen',
    name: 'Basen miejski',
    group: 'uslugi',
    shelf: 'sport',
    size: 2,
    price: 6400,
    level: 6,
    jobs: 12,
    mood: 0.16,
    visitors: 18,
    joke: 'Zakaz biegania. Nikt nie usłyszał, bo biegł.'
  },
  {
    id: 'cyrk',
    name: 'Cyrk',
    group: 'uslugi',
    shelf: 'kultura',
    size: 2,
    price: 7200,
    level: 7,
    jobs: 16,
    mood: 0.12,
    visitors: 26,
    joke: 'Bez zwierząt. Tygrys poszedł do korporacji.'
  },
  {
    id: 'teatr',
    name: 'Teatr',
    group: 'uslugi',
    shelf: 'kultura',
    size: 2,
    price: 14_000,
    level: 9,
    jobs: 26,
    mood: 0.2,
    visitors: 20,
    joke: 'Kaszel zawsze w najcichszym momencie.'
  },
  {
    id: 'zoo',
    name: 'Zoo',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 3,
    price: 27_000,
    level: 10,
    jobs: 30,
    mood: 0.25,
    visitors: 50,
    joke: 'Pingwiny też czekają na pociąg.'
  },
  {
    id: 'zamek',
    name: 'Zamek',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 3,
    price: 42_000,
    level: 12,
    jobs: 20,
    mood: 0.2,
    visitors: 70,
    joke: 'Straszy tylko w godzinach zwiedzania.'
  },
  {
    id: 'wesole',
    name: 'Wesołe miasteczko',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 3,
    price: 52_000,
    level: 13,
    jobs: 40,
    mood: 0.3,
    visitors: 90,
    joke: 'Koło się kręci, wata się lepi, misia nie wygrasz.'
  },
  {
    id: 'wiatrak',
    name: 'Wiatrak',
    group: 'uslugi',
    shelf: 'technika',
    size: 1,
    price: 1000,
    level: 2,
    mood: 0.04,
    visitors: 5,
    joke: 'Miele od 1784, z przerwami na brak wiatru.'
  },
  {
    id: 'wiezacisnien',
    name: 'Wieża ciśnień',
    group: 'uslugi',
    shelf: 'technika',
    size: 1,
    price: 2300,
    level: 4,
    mood: 0.09,
    visitors: 2,
    joke: 'Ciśnienie w normie, u hydraulika też.'
  },
  {
    id: 'turbina',
    name: 'Turbina wiatrowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 1,
    price: 3300,
    level: 5,
    mood: 0.08,
    joke: 'Kręci się tylko wtedy, kiedy wieje. Skandal.'
  },
  {
    id: 'farmasloneczna',
    name: 'Farma słoneczna',
    group: 'uslugi',
    shelf: 'technika',
    size: 2,
    price: 5400,
    level: 6,
    jobs: 2,
    mood: 0.12,
    joke: 'Trawę koszą owce, na umowie.'
  },
  {
    id: 'oczyszczalnia',
    name: 'Oczyszczalnia',
    group: 'uslugi',
    shelf: 'technika',
    size: 2,
    price: 6000,
    level: 7,
    jobs: 12,
    mood: 0.18,
    joke: 'Wycieczki szkolne tylko raz.'
  },
  {
    id: 'szklarnia',
    name: 'Szklarnia',
    group: 'uslugi',
    shelf: 'technika',
    size: 2,
    price: 3200,
    level: 4,
    jobs: 18,
    mood: 0.05,
    joke: 'Nocą świeci na różowo. Pomidory lubią klimat.'
  },
  {
    id: 'kwas',
    name: 'Rozlewnia kwasu chlebowego',
    group: 'uslugi',
    shelf: 'technika',
    size: 2,
    price: 4800,
    level: 5,
    jobs: 26,
    mood: 0.06,
    visitors: 8,
    joke: 'Własny słoik mile widziany.'
  },
  {
    id: 'park',
    name: 'Park',
    group: 'uslugi',
    shelf: 'rozrywka',
    size: 2,
    price: 900,
    level: 2,
    mood: 0.12,
    visitors: 2,
    joke: 'Kaczki są w cenie.'
  },
  {
    id: 'targ',
    name: 'Targowisko',
    group: 'uslugi',
    shelf: 'handel',
    size: 2,
    price: 1600,
    level: 2,
    mood: 0.1,
    jobs: 8,
    visitors: 5,
    joke: 'Pomidory z własnej działki. Naklejka z Holandii.'
  },
  {
    id: 'szkola',
    name: 'Tysiąclatka',
    group: 'uslugi',
    shelf: 'nauka',
    size: 2,
    price: 4200,
    level: 5,
    mood: 0.2,
    jobs: 16,
    visitors: 8,
    effect: {kind: 'nauka', power: 0.2, reach: 18},
    joke: 'Na parapecie paprotka, w szatni zapach.'
  },
  {
    id: 'pomnik',
    name: 'Pomnik Opóźnionego Pociągu',
    group: 'uslugi',
    shelf: 'urzedy',
    size: 1,
    price: 3000,
    level: 4,
    mood: 0.1,
    visitors: 10,
    joke: 'Odsłonięcie przełożono o 40 minut.'
  },
  {
    id: 'stadion',
    name: 'Orlik',
    group: 'uslugi',
    shelf: 'sport',
    size: 3,
    price: 16_000,
    level: 9,
    mood: 0.3,
    jobs: 20,
    visitors: 30,
    joke: 'Czwarta liga, ale emocje jak w pierwszej.'
  },

  {
    id: 'stolarnia',
    name: 'Fabryka meblościanek',
    group: 'fabryka',
    size: 2,
    price: 3500,
    level: 3,
    jobs: 24,
    needs: ['drewno'],
    makes: 'meble',
    rate: 10,
    joke: 'Wysoki połysk i miejsce na kryształy.'
  },
  {
    id: 'traczka',
    name: 'Traczka u Józka',
    real: 'Zakład tarcicy',
    group: 'fabryka',
    size: 2,
    price: 1800,
    level: 2,
    jobs: 14,
    needs: ['drewno'],
    makes: 'deski',
    rate: 12,
    joke: 'Trociny z domu, deski na dom.'
  },
  {
    id: 'cegielnia',
    name: 'Cegielnia',
    group: 'fabryka',
    size: 2,
    price: 2600,
    level: 3,
    jobs: 18,
    needs: ['wegiel'],
    makes: 'cegly',
    rate: 12,
    joke: 'Glinę kopią pod płotem, węgiel trzeba dowieźć.'
  },
  {
    id: 'maszynownia',
    name: 'Fabryka maszyn różnych',
    group: 'fabryka',
    size: 3,
    price: 24_000,
    level: 8,
    jobs: 60,
    needs: ['stal', 'deski'],
    makes: 'maszyny',
    rate: 6,
    joke: 'Nikt nie wie, do czego służą. Schodzą na pniu.'
  },
  {
    id: 'pierogarnia',
    name: 'Pierogarnia',
    group: 'fabryka',
    size: 2,
    price: 3000,
    level: 3,
    jobs: 20,
    needs: ['zboze'],
    makes: 'pierogi',
    rate: 12,
    joke: 'Babcia nadzoruje linię produkcyjną.'
  },
  {
    id: 'huta',
    name: 'Huta',
    group: 'fabryka',
    size: 3,
    price: 14_000,
    level: 6,
    jobs: 70,
    needs: ['wegiel', 'ruda'],
    makes: 'stal',
    rate: 16,
    joke: 'Widać ją z trzech powiatów.'
  },
  {
    id: 'jubiler',
    name: 'Pracownia bursztynu',
    group: 'fabryka',
    size: 1,
    price: 6000,
    level: 6,
    jobs: 12,
    needs: ['bursztyn'],
    makes: 'bizuteria',
    rate: 5,
    joke: 'Komar w środku podnosi cenę.'
  },

  {
    id: 'kajaki',
    name: 'Wypożyczalnia kajaków',
    group: 'kurort',
    size: 1,
    price: 1200,
    level: 2,
    jobs: 3,
    visitors: 8,
    nearWater: 4,
    joke: 'Z prądem dwie godziny, pod prąd do środy.'
  },
  {
    id: 'sauna',
    name: 'Sauna',
    group: 'kurort',
    size: 1,
    price: 1900,
    level: 3,
    jobs: 2,
    visitors: 9,
    mood: 0.03,
    nearWater: 5,
    joke: '95 stopni, a wujek mówi, że chłodno.'
  },
  {
    id: 'kemping',
    name: 'Kemping',
    group: 'kurort',
    size: 2,
    price: 2400,
    level: 3,
    jobs: 5,
    visitors: 18,
    nearWater: 6,
    joke: 'Gitara, trzy akordy, sąsiad z agregatem.'
  },
  {
    id: 'latarnia',
    name: 'Latarnia morska',
    group: 'kurort',
    size: 1,
    price: 4200,
    level: 5,
    jobs: 2,
    visitors: 22,
    mood: 0.04,
    nearWater: 3,
    joke: 'Jezioro ma dwa kilometry, ale przepis to przepis.'
  },
  {
    id: 'osrodek',
    name: 'Ośrodek wczasowy',
    group: 'kurort',
    size: 2,
    price: 5000,
    level: 4,
    jobs: 14,
    visitors: 26,
    mood: 0.05,
    nearWater: 4,
    joke: 'Turnus, dancing i zupa mleczna o ósmej.'
  },
  {
    id: 'smazalnia',
    name: 'Smażalnia',
    group: 'kurort',
    size: 1,
    price: 2200,
    level: 3,
    jobs: 6,
    visitors: 12,
    nearWater: 5,
    needs: ['ryby'],
    rate: 2,
    premia: 0.5,
    joke: 'Flądra na wagę. Waga tajna.'
  },
  {
    id: 'hotel',
    name: 'Hotel z widokiem na parawan',
    group: 'kurort',
    size: 2,
    price: 24_000,
    level: 9,
    jobs: 40,
    visitors: 70,
    nearWater: 4,
    joke: 'Miejsce na plaży trzeba zająć o szóstej.'
  },
  {
    id: 'aquapark',
    name: 'Aquapark',
    group: 'kurort',
    size: 3,
    price: 60_000,
    level: 14,
    jobs: 60,
    visitors: 150,
    mood: 0.1,
    nearWater: 6,
    joke: 'Jezioro obok jest za darmo, więc nikt tam nie chodzi.'
  },

  {
    id: 'wyrab',
    name: 'Tartak',
    group: 'wydobycie',
    size: 2,
    price: 1400,
    level: 2,
    makes: 'drewno',
    rate: 16,
    deposit: 'drewno',
    joke: 'Las rośnie, tartak też.'
  },
  {
    id: 'kopalnia',
    name: 'Kopalnia węgla',
    group: 'wydobycie',
    size: 2,
    price: 3200,
    level: 3,
    makes: 'wegiel',
    rate: 16,
    deposit: 'wegiel',
    joke: 'Orkiestra dęta gra za darmo.'
  },
  {
    id: 'odkrywka',
    name: 'Kopalnia rudy',
    group: 'wydobycie',
    size: 2,
    price: 4000,
    level: 5,
    makes: 'ruda',
    rate: 14,
    deposit: 'ruda',
    joke: 'Dziura, z której miasto jest dumne.'
  },
  {
    id: 'kombajn',
    name: 'Gospodarstwo',
    group: 'wydobycie',
    size: 2,
    price: 1100,
    level: 2,
    makes: 'zboze',
    rate: 18,
    deposit: 'zboze',
    joke: 'Kombajn Bizon, rocznik 1978, chodzi jak nowy.'
  },
  {
    id: 'polawiacz',
    name: 'Poławiacze bursztynu',
    group: 'wydobycie',
    size: 1,
    price: 4500,
    level: 5,
    makes: 'bursztyn',
    rate: 5,
    deposit: 'bursztyn',
    joke: 'Cztery wodery i jedna latarka.'
  }
]

/** Wszystkie budynki gry. Nowe dopisuje się w `catalog/budynki/`, po jednym pliku na rodzaj. */
export const BUILDING_LIST: readonly BuildingType[] = [
  ...CHATY,
  ...DOMY,
  ...WIEZOWCE,
  ...CUDA,
  ...CUDA_SWIATA,
  ...SKLEPY,
  ...PALIWA,
  ...NOWE_DOMY,
  ...PUBLICZNE,
  ...USLUGI,
  ...MODA,
  ...SALONY,
  ...PORTY,
  ...MORZE,
  ...MAGAZYNY,
  ...TRAMWAJE,
  ...ZAJEZDNIE,
  ...LIST
].map(zMaterialami)
export const BUILDINGS: ReadonlyMap<string, BuildingType> = new Map(BUILDING_LIST.map(b => [b.id, b]))
export const buildingType = (id: string): BuildingType => {
  const type = BUILDINGS.get(id)
  if (!type) throw new Error(`Nieznany budynek: ${id}`)
  return type
}
/** Stoi w wodzie: na pomoście przy brzegu albo na palach na pełnym morzu */
export const naWodzie = (type: Pick<BuildingType, 'onWater' | 'naMorzu'>): boolean => !!type.onWater || !!type.naMorzu
/** Ile budynek jest wart razem z tym, z czego go postawiono */
export const wartoscOf = (type: BuildingType): number => type.wartosc ?? type.price ?? 0
