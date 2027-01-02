import {BUILDINGS} from './catalog/buildings.ts'
import {GARMENT_LIST} from './catalog/ubrania.ts'
import type {StatCelow} from './cele/typy.ts'
import type {Rodzina} from './misje.ts'

/** Liczniki gracza. Cele i tytuły patrzą tylko na nie, więc nowy cel to jeden wiersz niżej. */
export type Stat =
  | 'tory'
  | 'mosty'
  | 'tunele'
  | 'trakcja'
  | 'siec'
  | 'autobusy'
  | 'stacje'
  | 'pasazerowie'
  | 'zarobek'
  | 'pojazdy'
  | 'wagony'
  | 'maszynisci'
  | 'miasta'
  | 'budynki'
  | 'kurorty'
  | 'towary'
  | 'odkryte'
  | 'przejazdy'
  | 'uratowani'
  | 'tramwaje'
  | 'ludnosc'
  | 'znaleziska'
  | 'grzyby'
  | 'zguby'
  | 'ryby'
  | 'smieci'
  | 'zdjecia'
  | 'sensacje'
  | 'zlecenia'
  | 'gesty'
  | 'trafienia'
  | 'trafiony'
  | 'prezenty'
  | 'osobiste'
  | 'wyscigi'
  | 'wygrane'
  | 'golebie'
  | 'dzialki'
  | 'drogi'
  | 'zakupy'
  | 'handel'
  | 'auta'
  | 'statki'
  | 'rejsy'
  | 'mandaty'
  | 'ucieczki'
  | 'rozjechany'
  | 'zderzenia'
  | 'semafory'
  | 'znajomi'
  | 'cuda'
  | 'plywanie'
  | 'czynsz'
  | 'wiezowce'
  | 'szczyty'
  | 'misje'
  | `misje:${Rodzina}`
  /** Sprzedaż znalezisk w kramie */
  | 'skup'
  /** Kupione spodnie */
  | 'gacie'
  /** Dwa przystanki, między którymi ktoś pojedzie, i takie, które łączy już tor */
  | 'pary'
  | 'linia'
  /** Miejscowości połączone w jedno miasto */
  | 'unie'
  /** Beczki wylane pod cudzymi domami */
  | 'szamba'
  /** Odkryte easter eggi */
  | 'sekrety'
  /** Liczniki celów po głównej liście */
  | StatCelow

/** Dokąd prowadzi strzałka celu; miejsce znajduje klient (cechy/cel.ts) */
export type GoalSpot =
  | 'znalezisko'
  | 'kram'
  | 'ciucholand'
  | 'dzialka'
  | 'przystanek'
  | 'tor'
  | 'pociag'
  | 'stacja'
  | 'wies'
  /** Kram, a z towarem w plecaku kram w innej krainie */
  | 'handel'
  /** Najbliższe miejsce, gdzie tor przecina drogę */
  | 'przejazd'

export interface Goal {
  /** Stały klucz: po nim zapisany gracz trafia na swój cel, choć lista się zmieniła */
  id: string
  text: string
  /** Jak to zrobić i po co, jednym zdaniem */
  hint: string
  stat: Stat
  count: number
  reward: number
  spot?: GoalSpot
  /** Co opłaci gmina, gdy cel się uda. Na początku cały następny krok, a przy linii większość toru; kwotę zna trasa. */
  grant?: 'szyny' | 'przystanek' | 'linia'
}

const SELLS_TROUSERS = GARMENT_LIST.some(g => g.slot === 'nogi' && g.price > 0) && BUILDINGS.has('ciucholand')

/** Tyle toru każdy kładzie na sam początek, na koszt gminy */
export const FIRST_RAILS = 10
/** Tyle gmina dokłada zwykle na początek linii. Dokładną kwotę zna trasa, a ta liczy się, zanim trasa się ułoży. */
export const USUAL_GRANT = {szyny: 220, przystanek: 180, linia: 0} as const satisfies Record<NonNullable<Goal['grant']>, number>

/**
 * Kolejność pilnuje pierwszych godzin. Gra jest o kolei, więc pierwsze szyny leżą po dwóch minutach, a pierwsza linia
 * jest gotowa, zanim ktokolwiek pomyśli o domu. Zaczyna się bez grosza, a każdy cel płaci na następny.
 */
export const GOALS: readonly Goal[] = [
  {
    id: 'znaleziska',
    text: 'Pozbieraj, co leży',
    hint: 'Kieszenie są puste, a w trawie coś świeci. Podejdź i podnieś.',
    stat: 'znaleziska',
    count: 3,
    reward: 20,
    spot: 'znalezisko',
    grant: 'szyny'
  },
  {
    id: 'pierwszy-tor',
    text: 'Połóż pierwsze szyny',
    hint: 'Gmina chce mieć kolej i stawia materiał. Idź za strzałką i kładź.',
    stat: 'tory',
    count: FIRST_RAILS,
    reward: 20,
    spot: 'tor',
    grant: 'przystanek'
  },
  {
    id: 'przystanek',
    text: 'Postaw przystanek przy wsi',
    hint: 'Przyjdą na niego ludzie z domów w kółku. Strzałka zna dobre miejsce.',
    stat: 'stacje',
    count: 1,
    reward: 60,
    spot: 'przystanek'
  },
  {
    id: 'kram',
    text: 'Sprzedaj znaleziska w kramie',
    hint: 'Kram stoi we wsi i skupuje wszystko. Muchomory też.',
    stat: 'skup',
    count: 1,
    reward: 70,
    spot: 'kram'
  },
  ...(SELLS_TROUSERS
    ? [
        {
          id: 'gacie',
          text: 'Kup gacie',
          hint: 'Ciucholand ma używane, ale z gwarancją. Mamut już się krzywi.',
          stat: 'gacie',
          count: 1,
          reward: 80,
          spot: 'ciucholand'
        } satisfies Goal
      ]
    : []),
  {
    id: 'drugi',
    text: 'Postaw drugi w sąsiedniej wsi',
    hint: 'Za róg każdy dojdzie pieszo, a do sąsiadów już pojedzie.',
    stat: 'pary',
    count: 1,
    reward: 60,
    spot: 'przystanek',
    grant: 'linia'
  },
  {
    id: 'szyny',
    text: 'Połóż 25 pól toru',
    hint: 'Od drugiego przystanku w stronę pierwszego. Strzałka idzie przodem.',
    stat: 'tory',
    count: 25,
    reward: 200,
    spot: 'tor'
  },
  {
    id: 'tor',
    text: 'Połącz przystanki torem',
    hint: 'Idź do pierwszego i kładź po drodze. Drezyna czeka na ostatnią szynę.',
    stat: 'linia',
    count: 1,
    reward: 150,
    spot: 'tor'
  },
  {
    id: 'pasazerowie',
    text: 'Przewieź pierwszych pasażerów',
    hint: 'Wsiądź do drezyny, poczekaj na ludzi i jedź do drugiej wsi.',
    stat: 'pasazerowie',
    count: 8,
    reward: 300,
    spot: 'pociag'
  },
  {
    id: 'szalas',
    text: 'Postaw pierwszy dach',
    hint: 'Byle jaki, byle własny: lokator zapłaci czynsz. Ziemia dolicza się sama.',
    stat: 'budynki',
    count: 1,
    reward: 50,
    spot: 'dzialka'
  },
  {
    id: 'czynsz',
    text: 'Dostań pierwszy czynsz',
    hint: 'Przywieź ludzi pociągiem: kto znajdzie wolny dom, wprowadzi się i zapłaci.',
    stat: 'czynsz',
    count: 1,
    reward: 40,
    spot: 'pociag'
  },
  {id: 'gest', text: 'Pomachaj', hint: 'Koło gestów. Tańczyć też można.', stat: 'gesty', count: 1, reward: 60},
  {
    id: 'trzy',
    text: 'Postaw trzy budynki',
    hint: 'Domy przy przystanku to pasażerowie, a pokoje to czynsz.',
    stat: 'budynki',
    count: 3,
    reward: 200
  },
  {
    id: 'zdjecie',
    text: 'Zrób pierwsze zdjęcie',
    hint: 'Stań przy czymś ciekawym, aparat sam się odezwie.',
    stat: 'zdjecia',
    count: 1,
    reward: 150
  },
  {
    id: 'kierowca',
    text: 'Uratuj kierowcę na przejeździe',
    hint: 'Przejedź pociągiem przez drogę. Ktoś utknie: trąb, aż wyłamie szlaban.',
    stat: 'uratowani',
    count: 1,
    reward: 200,
    spot: 'przejazd'
  },
  {
    id: 'zlecenie',
    text: 'Wykonaj zlecenie',
    hint: 'Tablica zleceń wisi na każdym przystanku.',
    stat: 'zlecenia',
    count: 1,
    reward: 300,
    spot: 'stacja'
  },
  {
    id: 'pojazd',
    text: 'Kup drugi pojazd',
    hint: 'Podejdź do przystanku i otwórz sklep.',
    stat: 'pojazdy',
    count: 1,
    reward: 300,
    spot: 'stacja'
  },
  {
    id: 'burmistrz',
    text: 'Zostań burmistrzem',
    hint: 'Postaw dom z dala od innych i załóż własną osadę albo miej najwięcej tam, gdzie urząd jest wolny.',
    stat: 'miasta',
    count: 1,
    reward: 400
  },
  {id: 'ryba', text: 'Złów rybę', hint: 'Stań nad rzeką albo jeziorem i zarzuć wędkę.', stat: 'ryby', count: 1, reward: 250},
  {
    id: 'most',
    text: 'Postaw most',
    hint: 'Wybierz most z półki na dole i wskaż wodę między brzegami.',
    stat: 'mosty',
    count: 1,
    reward: 500
  },
  {
    id: 'sklep',
    text: 'Kup coś w sklepie',
    hint: 'Podejdź do drzwi. Kram stoi we wsi, a telefony w którejś z sąsiednich.',
    stat: 'zakupy',
    count: 1,
    reward: 200,
    spot: 'kram'
  },
  {id: 'maszynista', text: 'Zatrudnij maszynistę', hint: 'Niech ktoś jeździ, gdy ty budujesz.', stat: 'maszynisci', count: 1, reward: 500},
  {id: 'znajomi', text: 'Poznaj kogoś', hint: 'Podejdź do innej osoby i zaproś ją do znajomych.', stat: 'znajomi', count: 1, reward: 300},
  {
    id: 'auto',
    text: 'Kup pierwsze auto',
    hint: 'Komis na trawie stoi w którejś z sąsiednich wsi. Rdza jest w cenie.',
    stat: 'auta',
    count: 1,
    reward: 600
  },
  {
    id: 'osobiste',
    text: 'Wsiądź na coś własnego',
    hint: 'Szopa z wielkim kołem na dachu ma hulajnogi i rowery.',
    stat: 'osobiste',
    count: 1,
    reward: 300
  },
  {
    id: 'handel',
    text: 'Kup towar tu, sprzedaj w innej krainie',
    hint: 'Kram ma zakładkę „Towary krain”. Kup tutejszy towar i sprzedaj go w kramie innej krainy. Znaleziska się nie liczą.',
    stat: 'handel',
    count: 10,
    reward: 800,
    spot: 'handel'
  },
  {
    id: 'stemple',
    text: 'Zbierz 10 stempli do albumu',
    hint: 'Album pokazuje, czego brakuje i gdzie szukać.',
    stat: 'zdjecia',
    count: 10,
    reward: 600
  },
  {
    id: 'pasazerowie500',
    text: 'Przewieź 500 pasażerów',
    hint: 'Dłuższy skład i dłuższa trasa dają więcej.',
    stat: 'pasazerowie',
    count: 500,
    reward: 1200
  },
  {id: 'semafor', text: 'Postaw semafor', hint: 'Dwa pociągi na jednym torze to o jeden za dużo.', stat: 'semafory', count: 1, reward: 600},
  {
    id: 'towary',
    text: 'Przewieź 100 sztuk towaru',
    hint: 'Postaw tartak na złożu i przystanek obok. W panelu tartaku kliknij „Podłącz, co trzeba” i puść wagon towarowy tam, gdzie to kupią.',
    stat: 'towary',
    count: 100,
    reward: 1500
  },
  {id: 'tunel', text: 'Przebij się przez górę', hint: 'Tor w skale to tunel.', stat: 'tunele', count: 1, reward: 1500},
  {
    id: 'czynsz10',
    text: 'Zbierz 10 000 zł czynszu',
    hint: 'Park, sklep i przystanek obok domów podnoszą czynsz.',
    stat: 'czynsz',
    count: 10_000,
    reward: 2000
  },
  {id: 'ryby', text: 'Złów 10 ryb', hint: 'W nocy i zimą biorą inne.', stat: 'ryby', count: 10, reward: 1200},
  {id: 'kurort', text: 'Otwórz kurort', hint: 'Musi stać nad jeziorem albo morzem.', stat: 'kurorty', count: 1, reward: 2500},
  {
    id: 'znaleziska60',
    text: 'Znajdź 60 rzeczy',
    hint: 'Co kilka minut rosną nowe, a każda pora ma swoje.',
    stat: 'znaleziska',
    count: 60,
    reward: 1500
  },
  {id: 'tramwaj', text: 'Uruchom tramwaj', hint: 'Tory tramwajowe mogą iść ulicą.', stat: 'tramwaje', count: 1, reward: 3000},
  {
    id: 'unia',
    text: 'Połącz dwie miejscowości',
    hint: 'Gdy zetkną się granicami, burmistrz robi z nich jedno miasto. Zgodę daje się w panelu miejscowości.',
    stat: 'unie',
    count: 1,
    reward: 3000
  },
  {id: 'trakcja', text: 'Zelektryfikuj 50 pól', hint: 'Bez drutu elektryk nie ruszy.', stat: 'trakcja', count: 50, reward: 3000},
  {
    id: 'sensacje',
    text: 'Sfotografuj 3 sensacje',
    hint: 'Megafon zapowiada je na minutę wcześniej.',
    stat: 'sensacje',
    count: 3,
    reward: 3000
  },
  {
    id: 'wiezowiec',
    text: 'Postaw wieżowiec',
    hint: 'Najpierw wysoki poziom i własna stal, potem wysoki dom.',
    stat: 'wiezowce',
    count: 1,
    reward: 5000
  },
  {id: 'pasazerowie5000', text: 'Przewieź 5000 pasażerów', hint: 'Czas na poważny tabor.', stat: 'pasazerowie', count: 5000, reward: 8000},
  {id: 'stemple35', text: 'Zbierz 35 stempli', hint: 'Pełna strona albumu płaci osobno.', stat: 'zdjecia', count: 35, reward: 8000},
  {
    id: 'cud',
    text: 'Postaw cud świata',
    hint: 'Zwieź materiały do składu albo magazynów. Katalog mówi, czego brakuje i skąd to wziąć.',
    stat: 'cuda',
    count: 1,
    reward: 25_000
  }
]

/** Kto skończył listę, ma zapisane, po którym celu: gdy coś się dopisze, zobaczy to tak samo jak wszyscy */
const PO = 'po:'
/** Numer celu na dzisiejszej liście. Po ostatnim jest już tylko lista długości wszystkich. */
export const goalAt = (id: string): number => {
  // Do wersji 0.12 zapisywał się sam „koniec”, a ostatnim celem był wtedy cud świata
  const po = id === 'koniec' ? 'cud' : id.startsWith(PO) ? id.slice(PO.length) : null
  const at = GOALS.findIndex(g => g.id === (po ?? id))
  return at < 0 ? GOALS.length : po === null ? at : at + 1
}
export const goalId = (at: number): string => GOALS[at]?.id ?? `${PO}${GOALS.at(-1)!.id}`

/** Pierwsza linia jeszcze nie jeździ. Do tej chwili główny cel ma pierwszeństwo, a sprawy poboczne schodzą na bok. */
export const naStarcie = (goal: number): boolean => goal <= goalAt('pasazerowie')

/** Na czym stał ktoś, kto zaczął przed kramem i gaciami: numer starego celu -> klucz dzisiejszego */
const BEFORE =
  'znaleziska szalas szalas czynsz przystanek przystanek przystanek przystanek przystanek przystanek pasazerowie kierowca zlecenie pojazd burmistrz ryba most sklep maszynista znajomi auto osobiste handel stemple pasazerowie500 semafor towary tunel czynsz10 ryby kurort znaleziska60 tramwaj trakcja sensacje wiezowiec pasazerowie5000 stemple35 cud'.split(
    ' '
  )
export const goalBefore = (at: number): string => BEFORE[at] ?? 'koniec'
