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
  | 'mandaty'
  | 'ucieczki'
  | 'rozjechany'
  | 'zderzenia'
  | 'semafory'
  | 'znajomi'
  | 'cuda'
  | 'plywanie'

export interface Goal {
  text: string
  /** Jak to zrobić, jednym zdaniem */
  hint: string
  stat: Stat
  count: number
  reward: number
}

/** Kolejność pilnuje pierwszej godziny: po każdym kawałku kolei jest coś innego, żeby gra pokazała wszystko, co umie */
export const GOALS: readonly Goal[] = [
  {text: 'Połóż tory do sąsiedniej wsi', hint: 'Wybierz Tory, kliknij początek, potem koniec.', stat: 'tory', count: 15, reward: 200},
  {text: 'Postaw dwa przystanki', hint: 'Przystanek stawia się przy torze, blisko domów.', stat: 'stacje', count: 2, reward: 150},
  {
    text: 'Przewieź pierwszych pasażerów',
    hint: 'Wsiądź do drezyny, poczekaj na ludzi i jedź do drugiej wsi.',
    stat: 'pasazerowie',
    count: 8,
    reward: 300
  },
  {
    text: 'Pozbieraj, co leży',
    hint: 'Świeci w trawie, w lesie i przy torach. Podejdź i podnieś.',
    stat: 'znaleziska',
    count: 3,
    reward: 150
  },
  {
    text: 'Uratuj kierowcę na przejeździe',
    hint: 'Trąb, aż wyłamie szlaban, albo podejdź i krzyknij.',
    stat: 'uratowani',
    count: 1,
    reward: 200
  },
  {text: 'Zrób pierwsze zdjęcie', hint: 'Stań przy czymś ciekawym, aparat sam się odezwie.', stat: 'zdjecia', count: 1, reward: 150},
  {text: 'Wykonaj zlecenie', hint: 'Tablica zleceń wisi na każdej stacji.', stat: 'zlecenia', count: 1, reward: 300},
  {text: 'Kup drugi pojazd', hint: 'Podejdź do stacji i otwórz sklep.', stat: 'pojazdy', count: 1, reward: 300},
  {text: 'Pomachaj', hint: 'Koło gestów. Tańczyć też można.', stat: 'gesty', count: 1, reward: 100},
  {text: 'Odkryj świat', hint: 'Każdy nowy kawałek mapy to parę złotych.', stat: 'odkryte', count: 60, reward: 400},
  {text: 'Złów rybę', hint: 'Stań nad rzeką albo jeziorem i zarzuć wędkę.', stat: 'ryby', count: 1, reward: 250},
  {text: 'Wsiądź na coś własnego', hint: 'Hulajnogę kupuje się na stacji.', stat: 'osobiste', count: 1, reward: 300},
  {text: 'Zatrudnij maszynistę', hint: 'Niech ktoś jeździ, gdy ty budujesz.', stat: 'maszynisci', count: 1, reward: 500},
  {text: 'Zostań burmistrzem', hint: 'Kup wieś albo załóż własne miasto.', stat: 'miasta', count: 1, reward: 800},
  {text: 'Zbierz 10 stempli do albumu', hint: 'Album pokazuje, czego brakuje i gdzie szukać.', stat: 'zdjecia', count: 10, reward: 600},
  {text: 'Przewieź 500 pasażerów', hint: 'Dłuższy skład i dłuższa trasa dają więcej.', stat: 'pasazerowie', count: 500, reward: 1200},
  {text: 'Postaw most', hint: 'Poprowadź tor przez rzekę.', stat: 'mosty', count: 1, reward: 700},
  {text: 'Wykonaj 5 zleceń', hint: 'Naraz można mieć trzy.', stat: 'zlecenia', count: 5, reward: 900},
  {text: 'Przewieź 100 sztuk towaru', hint: 'Tartak na złożu, stacja obok i węglarka.', stat: 'towary', count: 100, reward: 1500},
  {text: 'Przebij się przez górę', hint: 'Tor w skale to tunel.', stat: 'tunele', count: 1, reward: 1500},
  {text: 'Złów 10 ryb', hint: 'W nocy i zimą biorą inne.', stat: 'ryby', count: 10, reward: 1200},
  {text: 'Otwórz kurort', hint: 'Ośrodek stawia się w swoim mieście nad jeziorem albo morzem.', stat: 'kurorty', count: 1, reward: 2500},
  {text: 'Znajdź 60 rzeczy', hint: 'Co kilka minut rosną nowe, a każda pora ma swoje.', stat: 'znaleziska', count: 60, reward: 1500},
  {text: 'Uruchom tramwaj', hint: 'Tory tramwajowe mogą iść ulicą.', stat: 'tramwaje', count: 1, reward: 3000},
  {text: 'Zelektryfikuj 50 pól', hint: 'Bez drutu elektryk nie ruszy.', stat: 'trakcja', count: 50, reward: 3000},
  {text: 'Sfotografuj 3 sensacje', hint: 'Megafon zapowiada je na minutę wcześniej.', stat: 'sensacje', count: 3, reward: 3000},
  {text: 'Przewieź 5000 pasażerów', hint: 'Czas na poważny tabor.', stat: 'pasazerowie', count: 5000, reward: 8000},
  {text: 'Zbierz 35 stempli', hint: 'Pełna strona albumu płaci osobno.', stat: 'zdjecia', count: 35, reward: 8000}
]
