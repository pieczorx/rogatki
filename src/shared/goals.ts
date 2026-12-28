import type {Rodzina} from './misje.ts'

/** Liczniki gracza. Cele i tytuły patrzą tylko na nie, więc nowy cel to jeden wiersz niżej. */
export type Stat =
  | 'tory'
  | 'mosty'
  | 'tunele'
  | 'trakcja'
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
  | 'misje'
  | `misje:${Rodzina}`

export interface Goal {
  text: string
  /** Jak to zrobić, jednym zdaniem */
  hint: string
  stat: Stat
  count: number
  reward: number
}

/**
 * Kolejność pilnuje pierwszych godzin: najpierw grosze z trawy, własna ziemia i chata, po kwadransie pierwszy tor,
 * a potem na zmianę kolej, miasto i zabawa. Na początku coś nowego ma się dziać co dwie, trzy minuty.
 */
export const GOALS: readonly Goal[] = [
  {
    text: 'Pozbieraj, co leży',
    hint: 'Świeci w trawie, w lesie i przy drodze. Podejdź i podnieś.',
    stat: 'znaleziska',
    count: 3,
    reward: 80
  },
  {
    text: 'Kup pierwszą działkę',
    hint: 'Wybierz Ziemię i kliknij kwadrat przy wsi. Cena jest na tabliczce.',
    stat: 'dzialki',
    count: 1,
    reward: 100
  },
  {text: 'Postaw chatę z papy', hint: 'Otwórz Budynki, wybierz chatę i wskaż miejsce na działce.', stat: 'budynki', count: 1, reward: 120},
  {text: 'Dostań pierwszy czynsz', hint: 'Ktoś się wprowadzi i zapłaci. Wpada sam, co chwilę.', stat: 'czynsz', count: 1, reward: 80},
  {text: 'Pomachaj', hint: 'Koło gestów. Tańczyć też można.', stat: 'gesty', count: 1, reward: 60},
  {
    text: 'Znajdź sąsiednią wieś',
    hint: 'Drogi polne dokądś prowadzą. Za nowy kawałek mapy też płacą.',
    stat: 'odkryte',
    count: 6,
    reward: 200
  },
  {text: 'Postaw trzy budynki', hint: 'Im więcej pokoi, tym więcej czynszu.', stat: 'budynki', count: 3, reward: 200},
  {text: 'Zrób pierwsze zdjęcie', hint: 'Stań przy czymś ciekawym, aparat sam się odezwie.', stat: 'zdjecia', count: 1, reward: 150},
  {
    text: 'Połóż tor do sąsiedniej wsi',
    hint: 'Wybierz Tory, kliknij początek, potem koniec. Ziemia dolicza się sama.',
    stat: 'tory',
    count: 25,
    reward: 300
  },
  {
    text: 'Postaw dwa przystanki',
    hint: 'Po jednym w każdej wsi, przy torze. Drezynę dostaniesz w prezencie.',
    stat: 'stacje',
    count: 2,
    reward: 200
  },
  {
    text: 'Przewieź pierwszych pasażerów',
    hint: 'Wsiądź do drezyny, poczekaj na ludzi i jedź do drugiej wsi.',
    stat: 'pasazerowie',
    count: 8,
    reward: 300
  },
  {
    text: 'Uratuj kierowcę na przejeździe',
    hint: 'Trąb, aż wyłamie szlaban, albo podejdź i krzyknij.',
    stat: 'uratowani',
    count: 1,
    reward: 200
  },
  {text: 'Wykonaj zlecenie', hint: 'Tablica zleceń wisi na każdej stacji.', stat: 'zlecenia', count: 1, reward: 300},
  {text: 'Kup drugi pojazd', hint: 'Podejdź do stacji i otwórz sklep.', stat: 'pojazdy', count: 1, reward: 300},
  {
    text: 'Zostań burmistrzem',
    hint: 'Rządzi ten, czyje domy i ziemia są w miejscowości najwięcej warte.',
    stat: 'miasta',
    count: 1,
    reward: 500
  },
  {text: 'Złów rybę', hint: 'Stań nad rzeką albo jeziorem i zarzuć wędkę.', stat: 'ryby', count: 1, reward: 250},
  {text: 'Postaw most', hint: 'Wybierz Mosty i wskaż brzeg rzeki.', stat: 'mosty', count: 1, reward: 500},
  {
    text: 'Kup coś w sklepie',
    hint: 'Podejdź do drzwi. Kram stoi we wsi, a telefony w którejś z sąsiednich.',
    stat: 'zakupy',
    count: 1,
    reward: 200
  },
  {text: 'Zatrudnij maszynistę', hint: 'Niech ktoś jeździ, gdy ty budujesz.', stat: 'maszynisci', count: 1, reward: 500},
  {text: 'Poznaj kogoś', hint: 'Podejdź do innej osoby i zaproś ją do znajomych.', stat: 'znajomi', count: 1, reward: 300},
  {
    text: 'Kup pierwsze auto',
    hint: 'Komis na trawie stoi w którejś z sąsiednich wsi. Rdza jest w cenie.',
    stat: 'auta',
    count: 1,
    reward: 600
  },
  {text: 'Wsiądź na coś własnego', hint: 'Szopa z wielkim kołem na dachu ma hulajnogi i rowery.', stat: 'osobiste', count: 1, reward: 300},
  {text: 'Sprzedaj towar z innej krainy', hint: 'Im dalej od domu, tym więcej za niego dają.', stat: 'handel', count: 10, reward: 800},
  {text: 'Zbierz 10 stempli do albumu', hint: 'Album pokazuje, czego brakuje i gdzie szukać.', stat: 'zdjecia', count: 10, reward: 600},
  {text: 'Przewieź 500 pasażerów', hint: 'Dłuższy skład i dłuższa trasa dają więcej.', stat: 'pasazerowie', count: 500, reward: 1200},
  {text: 'Postaw semafor', hint: 'Dwa pociągi na jednym torze to o jeden za dużo.', stat: 'semafory', count: 1, reward: 600},
  {text: 'Przewieź 100 sztuk towaru', hint: 'Tartak na złożu, stacja obok i węglarka.', stat: 'towary', count: 100, reward: 1500},
  {text: 'Przebij się przez górę', hint: 'Tor w skale to tunel.', stat: 'tunele', count: 1, reward: 1500},
  {text: 'Zbierz 10 000 zł czynszu', hint: 'Park, sklep i stacja obok domów podnoszą czynsz.', stat: 'czynsz', count: 10_000, reward: 2000},
  {text: 'Złów 10 ryb', hint: 'W nocy i zimą biorą inne.', stat: 'ryby', count: 10, reward: 1200},
  {text: 'Otwórz kurort', hint: 'Musi stać nad jeziorem albo morzem.', stat: 'kurorty', count: 1, reward: 2500},
  {text: 'Znajdź 60 rzeczy', hint: 'Co kilka minut rosną nowe, a każda pora ma swoje.', stat: 'znaleziska', count: 60, reward: 1500},
  {text: 'Uruchom tramwaj', hint: 'Tory tramwajowe mogą iść ulicą.', stat: 'tramwaje', count: 1, reward: 3000},
  {text: 'Zelektryfikuj 50 pól', hint: 'Bez drutu elektryk nie ruszy.', stat: 'trakcja', count: 50, reward: 3000},
  {text: 'Sfotografuj 3 sensacje', hint: 'Megafon zapowiada je na minutę wcześniej.', stat: 'sensacje', count: 3, reward: 3000},
  {text: 'Postaw wieżowiec', hint: 'Najpierw wysoki poziom, potem wysoki dom.', stat: 'wiezowce', count: 1, reward: 5000},
  {text: 'Przewieź 5000 pasażerów', hint: 'Czas na poważny tabor.', stat: 'pasazerowie', count: 5000, reward: 8000},
  {text: 'Zbierz 35 stempli', hint: 'Pełna strona albumu płaci osobno.', stat: 'zdjecia', count: 35, reward: 8000},
  {text: 'Postaw cud świata', hint: 'Materiały trzeba zwieźć z innych krain do swojego składu.', stat: 'cuda', count: 1, reward: 25_000}
]
