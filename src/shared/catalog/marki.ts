/** W czym marka się czuje: po tym układa się półkę z markami w butiku */
export const STYLE_MAREK = {
  sport: 'Sport',
  ulica: 'Ulica',
  codzienne: 'Na co dzień',
  buty: 'Buty',
  teren: 'W teren',
  elegancja: 'Elegancja',
  luksus: 'Luksus',
  dodatki: 'Dodatki',
  bielizna: 'Pod spód'
} as const
export type StylMarki = keyof typeof STYLE_MAREK

export interface Brand {
  id: string
  name: string
  /** Kod kraju, z którego marka mruga; flaga na półce */
  country: string
  joke: string
  styl: StylMarki
  /** To, co mieści się na piersi */
  napis: string
  /** Kolory marki; pierwszy jest kolorem znaku */
  kolory: readonly [string, string, string]
  /**
   * Znak w kwadracie od -10 do 10, y w górę, kawałki po średniku. Każdy zaczyna się od rodzaju i numeru koloru:
   * `p1 x y x y…` wielokąt, `l1 grubość x y x y…` łamana, `o1 x y r` koło, `r1 x y r grubość` obręcz.
   */
  znak: string
}

type Wiersz = readonly [
  id: string,
  name: string,
  country: string,
  styl: StylMarki,
  napis: string,
  kolory: string,
  znak: string,
  joke: string
]

/**
 * Marki, które każdy skądś zna. Nazwy mrugają do prawdziwych, ale znaki są nasze i opowiadają o żarcie z nazwy,
 * a nie o cudzym logo: ani kształt, ani układ, ani kolory nie mogą go przypominać.
 */
const WIERSZE: readonly Wiersz[] = [
  // --- Polska ---
  [
    'rogatka',
    'Rogatka Wear',
    'pl',
    'ulica',
    'ROGATKA',
    '#d8342c #f7f5ee #24345c',
    'l1 3.4 -8 -5 8 5;l2 3.4 -4.4 -2.75 -1.4 -0.9;l2 3.4 2 1.25 5 3.1;p3 -10 -9 -6 -9 -6 -2 -10 -2',
    'Zamyka się na zamek. Zawsze, gdy się spieszysz.'
  ],
  [
    'kupota',
    'Kupota',
    'pl',
    'buty',
    'KUPOTA',
    '#1e4f9c #f7f5ee #e8b62c',
    'p1 -4 -9 3 -9 4 -2 5 6 2 9 -3 9 -5 5;p2 -6 1 6 2 6 6 -6 5',
    'Klapek, w którym byli wszyscy: na basenie i na ślubie.'
  ],
  [
    'krzywo',
    'Krzywo',
    'pl',
    'ulica',
    'KRZYWO',
    '#26232e #e6e2d6 #ef7a2c',
    'l1 5 -9 -4 9 3;p3 -2 -2.6 3 -0.6 2.2 1.8 -2.8 -0.2',
    'Szyte od linijki. Linijka była pożyczona.'
  ],
  [
    'nizinus',
    'Nizinus',
    'pl',
    'teren',
    'NIZINUS',
    '#3f7a4a #e8c15a #f2eee2',
    'l1 2.4 -10 -4 10 -4;p2 -4 -3 4 -3 1.6 0.6 -1.4 0.6;l1 1.2 0 0 0 7;p1 0 7 5 5.4 0 3.8',
    'Sprzęt na każdy szczyt do dwustu metrów.'
  ],
  [
    'zapka',
    'Żapka',
    'pl',
    'codzienne',
    'ŻAPKA',
    '#4f9a3a #f7f5ee #26232e',
    'p1 -8 -6 8 -6 7 2 -7 2;o1 -4.5 4 3.2;o1 4.5 4 3.2;o2 -4.5 4.3 1.7;o2 4.5 4.3 1.7;l3 1.2 -5 -1.4 0 -3.4 5 -1.4',
    'Czapka z żabą. Otwarta w każdą niedzielę.'
  ],
  [
    'wujas',
    'Wujas',
    'pl',
    'buty',
    'WUJAS',
    '#6b3f24 #e2b36a #2b2734',
    'p1 0 3 -4 4 -9 0 -7 -3 -3 -2.4 0 -1;p1 0 3 4 4 9 0 7 -3 3 -2.4 0 -1;o2 0 6 2',
    'Buty, w których tańczy się tylko „Białego misia”.'
  ],
  [
    'ryjko',
    'Ryjko',
    'pl',
    'buty',
    'RYJKO',
    '#d9788a #7a3b4a #f7e6e0',
    'l1 2 -9 1 -5 5 -1 4 0 0 -3 -3 -6 -1 -4 2 1 2 5 -1 9 3',
    'Znajdą kałużę nawet na pustyni.'
  ],
  [
    'lasocki',
    'Łasocki',
    'pl',
    'buty',
    'ŁASOCKI',
    '#8a4a2a #f0dcb0 #c4283a',
    'o1 -3 5 3.6;l1 2.2 -1.6 3 7 -8;o3 -3 5 1.6',
    'Skóra, zamsz i okruszki po pączku.'
  ],
  [
    'rosol',
    'Gino Rosół',
    'pl',
    'elegancja',
    'ROSÓŁ',
    '#d99a2a #7a2f22 #f7f0dc',
    'p2 -9 0 9 0 5 -7 -5 -7;l1 1.5 -6 1 -4 5 -2 1 0 5 2 1 4 5 6 1;l2 1.4 -4 -8 4 -8',
    'Włoska elegancja, tylko w niedzielę i z makaronem.'
  ],
  [
    'cisnie',
    'Ce-Ce-Ciśnie',
    'pl',
    'buty',
    'CIŚNIE',
    '#e8762c #f7f5ee #5a3420',
    'p1 -8 -6 9 -6 9 -2 2 0 -1 7 -8 7;l2 2.6 0 -5 6 -1;l2 2.6 0 -1 6 -5',
    'Cena czyni cuda, a pięta czyni bąble.'
  ],
  [
    'sesej',
    'Sęsej',
    'pl',
    'ulica',
    'SĘSEJ',
    '#2b2734 #f2c21a #d8342c',
    'l1 3 -10 2 10 2;l1 3 -1 1 -5 -8;l1 3 1 1 6 -7;o3 0 2 2.6',
    'Mistrz mówi: najpierw metka, potem kasa.'
  ],
  [
    'klops',
    'Klops',
    'pl',
    'ulica',
    'KLOPS',
    '#7a4426 #f7f5ee #6a9a4a',
    'r2 0 0 9 1.6;o1 0 0 4.4;l3 1.4 -3 5 0 6.4 3 5',
    'Kolekcja jesień i zima. Obie wyszły tak samo.'
  ],
  [
    'halupa',
    'Chałupa',
    'pl',
    'ulica',
    'CHAŁUPA',
    '#b4452c #e8d9b0 #4a78a0',
    'p2 -7 -8 7 -8 7 1 -7 1;p1 -10 0 10 0 0 9;p3 -2 -8 2 -8 2 -2 -2 -2',
    'Ubrania, w których nie wychodzi się z domu.'
  ],
  [
    'rezerwat',
    'Rezerwat',
    'pl',
    'codzienne',
    'REZERWAT',
    '#2f6a44 #a8703d #f2eee2',
    'p1 0 10 5 1 -5 1;l2 1.7 -9 -3 9 -3;l2 1.7 -6 -8 -6 0;l2 1.7 0 -8 0 1;l2 1.7 6 -8 6 0',
    'Ostatnia sztuka w swoim rozmiarze żyje na wolności.'
  ],
  [
    'moherito',
    'Moherito',
    'pl',
    'dodatki',
    'MOHERITO',
    '#b8407a #f2a7c0 #7fb347',
    'p1 -10 0 -6 5 0 7 6 5 10 0 6 -3 -6 -3;l1 1.6 0 6 1 10;l2 1.3 -6 1 -2 3 2 1 6 3',
    'Beret z miętą i kostką lodu.'
  ],
  [
    'odrula',
    'Odrula',
    'pl',
    'elegancja',
    'ODRULA',
    '#2f5f8a #d9c08a #20242f',
    'l1 2.6 -10 5 -5 8 0 4 5 7 10 3;p2 -2.4 1 2.4 1 1 -9 -1 -9',
    'Garnitury znad tej drugiej rzeki.'
  ],
  [
    'byczom',
    'Byczom',
    'pl',
    'elegancja',
    'BYCZOM',
    '#8a2f2a #2b2734 #e8c15a',
    'l3 2.4 -9 8 -6 3 0 2 6 3 9 8;p1 0 -3 -7 1 -7 -8;p1 0 -3 7 1 7 -8;o2 0 -3 1.8',
    'Garnitur, który na widok czerwonego dywanu rusza z kopyta.'
  ],
  [
    'wilczanka',
    'Wilczanka',
    'pl',
    'elegancja',
    'WILCZANKA',
    '#6f7f92 #f7f5ee #d8342c',
    'p1 -8 9 -3 2 -8 -1;p1 8 9 3 2 8 -1;p1 -5 1 5 1 0 -8;o3 0 -6 1.4',
    'Koszula z kołnierzykiem, który gryzie.'
  ],
  [
    'uff',
    '4Uff',
    'pl',
    'sport',
    '4UFF',
    '#2a6fb0 #f7f5ee #e2453c',
    'p1 -2 10 3 1 2 -4 -2 -6 -6 -4 -7 1;l3 1.7 4 6 9 8;l3 1.7 5 2 10 2;l3 1.7 4 -2 9 -5',
    'Dla kibica, któremu ulżyło dopiero po gwizdku.'
  ],
  [
    'wittkuchen',
    'Wittkuchen',
    'pl',
    'dodatki',
    'WITTKUCHEN',
    '#7a3f28 #f2dfae #c4283a',
    'p1 -9 -6 9 -6 9 0 -9 5;l2 1.8 -9 -1 9 -3.6;o3 -5 6 2',
    'Skórzane walizki z domowym zakalcem.'
  ],
  [
    'ochach',
    'Och-Achnik',
    'pl',
    'elegancja',
    'OCH! ACH!',
    '#3a2a26 #c98a4b #f2e6cf',
    'l1 2.8 -4 9 -4 -2;o1 -4 -7 1.9;l2 2.8 4 9 4 -2;o2 4 -7 1.9',
    'Skóra skrzypi, a rodzina wzdycha.'
  ],
  [
    'ktokazar',
    'Ktokazar',
    'pl',
    'buty',
    'KTO KAZAR?',
    '#5a2f4a #e8c15a #f2eee2',
    'l1 2.2 -4 4 -2 8 3 8 4 4 0 1 0 -3;o1 0 -7 1.7;l2 1.6 -8 10 7 10',
    'Pięćset złotych za parę. Kto kazał? Nikt.'
  ],
  [
    'kiosque',
    'Kiosque',
    'pl',
    'elegancja',
    'KIOSQUE',
    '#4a7f78 #f7f0dc #d8506a',
    'p1 -7 -9 7 -9 7 3 -7 3;p3 -10 3 10 3 7 8 -7 8;p2 -5 -3 5 -3 5 1 -5 1',
    'Bluzki obok biletów i lizaków.'
  ],
  [
    'medycyna',
    'Medycyna Pracy',
    'pl',
    'ulica',
    'ZDOLNY',
    '#3fa8a0 #f7f5ee #f28a3a',
    'l1 7 -6 -6 0 0;l3 7 0 0 6 6;l2 1.2 -6 -3 -3 0',
    'Zdolny do noszenia z przeciwwskazaniami.'
  ],
  [
    'dywersja',
    'Dywersja',
    'pl',
    'ulica',
    'DYWERSJA',
    '#4d5a34 #1f2024 #e8a02c',
    'o2 -1 -2 7;l1 2 3 4 6 7;p3 7 10 7.6 7.8 10 7 7.6 6 7 4 6 6 4 7 6 7.8;l1 1.4 -5 0 -3 3',
    'Na tyłach szkoły też się liczy.'
  ],
  [
    'bigstary',
    'Big Stary',
    'pl',
    'codzienne',
    'BIG STARY',
    '#2f4a78 #d8342c #f2eee2',
    'p1 -8 1 -6 6 0 8 6 6 7 1;p1 5 1 10 0 9 -1.4 -8 -1.4 -8 1;l2 2 -2 -10 -2 -5 2 -4 4 -6',
    'Jeans, który pamięta, jak tu było pole.'
  ],
  [
    'pepko',
    'Pępko',
    'pl',
    'codzienne',
    'PĘPKO',
    '#e0586a #ffd9a8 #4a78c0',
    'r1 0 0 9 1.8;l3 1.8 -2.6 2.6 2.6 -2.6;l3 1.8 -2.6 -2.6 2.6 2.6',
    'Szło się po żarówkę, a wyszło z kurtką.'
  ],
  [
    'zrelaksy',
    'Zrelaksy',
    'pl',
    'buty',
    'ZRELAKSY',
    '#5a7fb8 #d8342c #f7f5ee',
    'l2 2 -8 -8 -8 8;l2 2 8 -8 8 8;l1 3 -8 5 -4 0 0 -2 4 0 8 5;o3 -3 3 1.8',
    'Śniegowce, które robią drzemkę w zaspie.'
  ],
  [
    'baltic',
    'Bałtic',
    'pl',
    'bielizna',
    'BAŁTIC',
    '#2f8fa8 #f7f5ee #e8c15a',
    'p1 -9 6 9 6 8 -6 2 -6 0 0 -2 -6 -8 -6;l2 1.4 -7 3 -4 4.4 -1 3 2 4.4 5 3 7 4',
    'Woda ma czternaście stopni. Gatki też.'
  ],
  [
    'gatka',
    'Gatka',
    'pl',
    'bielizna',
    'GATKA',
    '#d8506a #f7f5ee #2b2734',
    'p1 -9 8 9 8 9 -2 0 -2 -5 -9 -4 -2 -9 -2;o2 -4 3 1.5;o2 0 3 1.5;o2 4 3 1.5',
    'Bielizna, która ma dużo do powiedzenia.'
  ],
  [
    'lansercik',
    'Lansercik',
    'pl',
    'elegancja',
    'LANS',
    '#26232e #e8b62c #f7f5ee',
    'p1 -10 4 -1 4 -2 -3 -8 -3;p1 10 4 1 4 2 -3 8 -3;l1 1.6 -10 4 10 4;l2 1.4 -7 1 -4 3;l2 1.4 4 1 7 3',
    'Dobrze leży, zwłaszcza przy barze.'
  ],
  [
    'prochenko',
    'Próchenko i Syn',
    'pl',
    'elegancja',
    'PRÓCHENKO',
    '#8a7a5a #4a3f34 #e8dcc0',
    'p1 0 3 -9 8 -8 -3 0 -5;p1 0 3 9 8 8 -3 0 -5;l2 2 0 6 0 -8;o2 -5 2 1.4;o2 5 2 1.4',
    'Płaszcz po dziadku. Mole były pierwsze.'
  ],
  [
    'pagorek',
    'Hi Pagórek',
    'pl',
    'teren',
    'HI!',
    '#e2743c #3f6f8a #f7f5ee',
    'p2 -10 -8 10 -8 0 -3;l1 1.5 0 -4 0 9;p1 0 9 9 6 0 3',
    'Raki, czekan i lina. Trasa: trzy minuty.'
  ],
  [
    'herosik',
    'Lokalny Herosik',
    'pl',
    'ulica',
    'HEROSIK',
    '#d8342c #2f5fa8 #ffd23a',
    'o3 0 6 3;p1 -3 3 3 3 9 -9 -9 -9;p2 -3 3 3 3 2 -6 -2 -6',
    'Uratował kota. Kot był na parapecie.'
  ],
  [
    'zchwj',
    'ZCHWJ SIĘ',
    'pl',
    'ulica',
    'ZCHWJ SIĘ',
    '#1c1b22 #f7f5ee #d8342c',
    'l1 5 -9 4 9 4;l1 5 -9 -4 4 -4;l3 1.6 -7 4 -2 4;l3 1.6 -7 -4 0 -4',
    'Babcia mówiła. Teraz mówi to bluza.'
  ],
  [
    'aparat',
    'Aparat',
    'pl',
    'dodatki',
    'APARAT',
    '#c9a24a #2b2734 #f7f5ee',
    'p1 -9 -6 9 -6 9 4 -9 4;p1 -4 4 3 4 2 7 -3 7;o2 0 -1 4;o3 0 -1 1.8',
    'Biżuteria na uśmiech i na zęby.'
  ],
  [
    'wrobel',
    'W. Wróbel',
    'pl',
    'dodatki',
    'W. WRÓBEL',
    '#7a5a3a #e8b62c #f2eee2',
    'p1 -9 3 -3 2 0 6 4 6 8 3 5 2 3 -4 -3 -5;o3 4 4 0.8;r2 8 -2 3 1.2',
    'Wyniesie z domu wszystko, co się świeci.'
  ],
  [
    'tatus',
    'Tatuuś',
    'pl',
    'codzienne',
    'TATUUŚ',
    '#5f7f4a #2b2734 #e2743c',
    'p2 -8 2 8 2 5 -4 -5 -4;l2 1.6 -3 -4 -6 -10;l2 1.6 3 -4 6 -10;l3 1.6 -3 4 -2 7 -3 10;l3 1.6 3 4 4 7 3 10',
    'Pachnie grillem i kosiarką.'
  ],
  [
    'jamnik',
    'Jamnik West Coast',
    'pl',
    'ulica',
    'JAMNIK WC',
    '#8a4f2a #2b2734 #e8c15a',
    'l1 4.4 -7 0 6 0;l1 1.8 -6 -1 -6 -6;l1 1.8 4 -1 4 -6;p1 5 1 6 6 10 5 10 2;l1 1.6 -7 1 -10 5;l3 1.4 5 1 7 2.4',
    'Groźny do kostek. Wyżej nie sięga.'
  ],
  [
    'biedruszka',
    'Biedruszka',
    'pl',
    'codzienne',
    'BIEDRUSZKA',
    '#7a5a44 #e8c15a #f7f5ee',
    'p1 -9 -6 9 -6 9 5 -9 5;l3 1.4 -9 2 9 2;p2 5 -3 9 -3 9 1 5 1;l1 1.4 -7 8 -5 6 -3 9',
    'Portfel pusty, ale z naklejką za lojalność.'
  ],
  [
    'szlabanex',
    'Szlabanex BHP',
    'pl',
    'teren',
    'SZLABANEX',
    '#f2a51a #2b2734 #e9eef2',
    'p1 -8 -2 8 -2 6 4 0 7 -6 4;l1 2.4 -10 -4 10 -4;l2 2 0 7 0 -2;l3 1.4 -9 -7 9 -7',
    'Widać z daleka, że ktoś stoi i patrzy, jak ktoś kopie.'
  ],
  [
    'pkpapucie',
    'PKPapucie',
    'pl',
    'buty',
    'OPÓŹNIONE',
    '#24345c #f2c21a #f7f5ee',
    'r1 0 2 7 1.8;l2 1.8 0 2 0 7;l2 1.8 0 2 4 1;p1 -9 -9 5 -9 9 -7 9 -6 -9 -6',
    'Kapcie w drodze. Opóźnienie może ulec zmianie.'
  ],
  [
    'januszex',
    'Januszex',
    'pl',
    'codzienne',
    'JANUSZEX',
    '#f7f5ee #8a5a33 #c4283a',
    'p1 -4 10 2 10 2 -1 9 -4 9 -8 -4 -8;l2 2 -4 1 3 -1;l2 2 3 -2 6 -7;l2 2 -4 -8 9 -8;l3 1.2 -4 7 2 7',
    'Umowa ustna, faktura ustna, paragon do uzgodnienia.'
  ],
  [
    'imieniny',
    'Imieniny Couture',
    'pl',
    'elegancja',
    'IMIENINY',
    '#c9478a #e8b62c #2b2734',
    'o1 -5 5 3.4;o1 0 7 3.4;o1 5 5 3.4;o1 -7 0 3.4;o1 7 0 3.4;o1 -6 -5 3;o1 6 -5 3;o2 0 -1 5;l3 1.3 -2.4 -3 0 -4.2 2.4 -3',
    'Cekiny na wesele, na imieniny i do wyrzucania śmieci.'
  ],
  [
    'zakopianex',
    'Zakopianex',
    'pl',
    'teren',
    'HEJ!',
    '#6b4630 #d8342c #f2ead6',
    'l1 2.2 -7 -9 3 6;p1 0 9 9 6 6 1 2 4;l2 1.4 -8 -1 -5 2;l2 1.4 -6 -3 -3 0',
    'Owca dostała tantiemy w sianie.'
  ],

  // --- Niemcy ---
  [
    'abibas',
    'Abibas',
    'de',
    'sport',
    'ABIBAS',
    '#d8342c #f7f5ee #23304f',
    'l1 2.2 -8 -7 8 -5;l2 2.2 -3 -6.4 1 -5.9;l1 2.2 -8 -7 7 1;l2 2.2 -3 -4.3 0 -2.7;l1 2.2 -8 -7 3 6;l2 2.2 -4 -2.3 -2 0;l1 2.2 -8 -7 -4 9;l2 2.2 -6.6 -1.4 -6 1;o3 -8 -7 2.4',
    'Cztery szlabany, każdy opadł, jak chciał.'
  ],
  [
    'pumba',
    'Pumba',
    'de',
    'sport',
    'PUMBA',
    '#9a5a48 #2b2734 #f2c0a8',
    'p1 -8 -3 -7 3 -3 6 3 6 7 3 8 -3 4 -6 -4 -6;o2 -3 0 1.9;o2 3 0 1.9;l3 1.3 -5 4 0 4.6 5 4',
    'Skacze jak dzik, bo to jest dzik.'
  ],
  [
    'hugobosy',
    'Hugo Bosy',
    'de',
    'elegancja',
    'BOSY',
    '#2b2734 #c9ccd4 #e2a07a',
    'p3 -3 -9 2 -9 4 -1 4 4 -4 4 -4 -3;o3 -3.4 7 1.8;o3 -0.4 7.8 1.5;o3 2 7.2 1.3;o3 4 6 1.1;o3 5.6 4.4 1',
    'Garnitur za tysiące, na buty już nie starczyło.'
  ],
  [
    'birken',
    'Birkenszlapek',
    'de',
    'buty',
    'SZLAPEK',
    '#8a6a44 #d9c3a0 #4f8a4a',
    'p2 -4 -9 4 -9 5 0 4 9 -3 9 -5 2;l1 2.6 -6 5 6 5;l1 2.6 -6 0 6 0;o3 4 5 1;o3 4 0 1',
    'Skarpeta pod spód jest w regulaminie.'
  ],
  [
    'wilkoskory',
    'Jacek Wilkoskóry',
    'de',
    'teren',
    'JACEK',
    '#e8a51a #26232e #f7f5ee',
    'p2 -7 -8 7 -8 6 3 -6 3;p1 -5 3 -7 9 -2 5;p1 5 3 7 9 2 5;p1 -5 3 5 3 4 6 -4 6;l3 1.6 0 3 0 -8',
    'Kurtka na Himalaje. Zakłada się ją na bazarek.'
  ],
  [
    'dajman',
    'Dejman',
    'de',
    'buty',
    'DEJ, MAN',
    '#2f8a5a #f7f5ee #e8b62c',
    'p1 -9 0 -4 2 4 2 9 4 9 -2 3 -5 -4 -5 -9 -3;o2 0 6 3;l3 1.4 -2 6 2 6',
    'Druga para za pół ceny, trzecia za pół prawdy.'
  ],
  [
    'litr',
    'Litr',
    'de',
    'codzienne',
    'LITR',
    '#2f5fa8 #f2d21a #e2453c',
    'p1 -6 -9 6 -9 6 4 -6 4;p2 -6 -9 6 -9 6 0 -6 0;p1 -3 4 3 4 2 9 -2 9;l3 1.4 -6 0 -2 0',
    'Rzut limitowany: obok mleka, przed kasą.'
  ],
  [
    'plajta',
    'Filip Plajta',
    'de',
    'luksus',
    'PLAJTA',
    '#c0c6d0 #1f2024 #d8342c',
    'p1 -8 6 8 6 5 -7 0 -3 -5 -7;l3 1.8 -7 7 0 0 7 7;o2 -3 1 1.5;o2 3 1 1.5',
    'Kryształki prawdziwe, konto symboliczne.'
  ],

  // --- Stany ---
  [
    'majki',
    'Majki',
    'us',
    'sport',
    'MAJKI',
    '#e8501f #f7f5ee #23222a',
    'p1 -5 -9 5 -9 5 3 9 0 10 4 4 9 1 7 -1 7 -4 9 -10 4 -9 0 -5 3;l2 1.6 -2 0 0 -3 2 0 0 3 -2 0',
    'Po prostu kup. Biegać nikt nie każe.'
  ],
  [
    'konserwy',
    'Konserwy',
    'us',
    'buty',
    'KONSERWY',
    '#c4283a #f7f5ee #2f4a78',
    'p2 -7 -8 7 -8 7 6 -7 6;l1 3 -7 -1 7 -1;l1 1.4 -7 6 7 6;r1 4 8 2.4 1.1',
    'Trampki puszkowane. Termin ważności: matura.'
  ],
  [
    'was',
    'Wąs',
    'us',
    'buty',
    'WĄS',
    '#2b2734 #f7f5ee #c98a3a',
    'p1 0 1 -5 4 -10 2 -9 -3 -6 -1 -2 -4;p1 0 1 5 4 10 2 9 -3 6 -1 2 -4',
    'Deskorolka w bagażniku, wąs pod nosem.'
  ],
  [
    'bilans',
    'Nju Bilans',
    'us',
    'sport',
    'BILANS',
    '#6f7f8a #d8342c #3f9a5a',
    'l1 1.8 -8 5 8 1;l1 1.8 0 3 0 -8;l1 1.8 -5 -8 5 -8;p2 -10 -1 -6 -1 -8 5;p3 5 -5 10 -5 8 1',
    'Lewy but w plusie, prawy do rozliczenia w marcu.'
  ],
  [
    'lewys',
    'Lewy’s',
    'us',
    'codzienne',
    'LEWY S',
    '#c4283a #2f4a78 #e2b36a',
    'p2 -7 9 5 9 5 4 -1 3 -1 -9 -7 -9;l3 1.3 -5 7 -5 -7;l1 1.8 1 9 5 9',
    'Dżinsy z dwiema lewymi nogawkami.'
  ],
  [
    'figiel',
    'Tomi Hilfigiel',
    'us',
    'codzienne',
    'FIGIEL',
    '#24345c #e2453c #ffd23a',
    'p1 0 3 -9 0 -8 7 -4 5;p2 0 3 9 0 8 7 4 5;p3 -3 3 3 3 0 10;o1 -9 -1 1.6;o2 9 -1 1.6;o3 0 -4 4;l1 1.3 -2 -4 0 -6 2 -4',
    'W kieszeni zawsze jest coś, co piszczy.'
  ],
  [
    'kalafior',
    'Kalafior Klein',
    'us',
    'bielizna',
    'KALAFIOR',
    '#5f9a4a #f7f3e2 #2b2734',
    'o2 -4 3 4;o2 4 3 4;o2 0 6 4;o2 0 1 4;p1 -9 1 0 -9 9 1 5 0 0 -4 -5 0',
    'Gumka z napisem, żeby kalafior wiedział, czyj jest.'
  ],
  [
    'laurka',
    'Rafał Laurka',
    'us',
    'elegancja',
    'LAURKA',
    '#d8506a #f7f5ee #5f9a4a',
    'p1 0 -7 -8 1 -7 6 -3 7 0 4 3 7 7 6 8 1;l2 1.4 -4 1 4 1;l2 1.4 -3 -2 3 -2;l3 1.4 -9 9 -6 8',
    'Koszulka polo dla najlepszej mamy na świecie.'
  ],
  [
    'suplement',
    'Suplement',
    'us',
    'ulica',
    'SUPLEMENT',
    '#f2a51a #26232e #f7f5ee',
    'p2 -5 -9 5 -9 5 4 -5 4;p1 -4 4 4 4 4 9 -4 9;p3 -5 -5 5 -5 5 1 -5 1;l1 1.4 -3 -2 3 -2',
    'Nie zastępuje zróżnicowanej szafy.'
  ],
  [
    'armatura',
    'Pod Armaturą',
    'us',
    'sport',
    'ARMATURA',
    '#8a94a0 #2f8fc0 #2b2734',
    'l1 3 -9 3 4 3 4 -2;l1 2.4 -3 3 -3 8;l1 2.4 -7 8 1 8;p2 4 -3 6 -7 4 -9 2 -7',
    'Odprowadza pot prosto do kanalizacji.'
  ],
  [
    'krokiety',
    'Krokiety',
    'us',
    'buty',
    'KROKIETY',
    '#c98a3a #7fb347 #c4283a',
    'p1 -8 -5 6 -6 9 -2 7 4 -6 5 -9 1;o3 -4 2 1.2;o3 0 2.4 1.2;o3 4 1.6 1.2;o3 -4 -2 1.2;o3 0 -2 1.2;o3 4 -2 1.2;l2 2 -9 1 -10 6',
    'Z dziurkami, żeby barszcz miał którędy uciec.'
  ],
  [
    'nosfejs',
    'Ten Nos Fejs',
    'us',
    'teren',
    'TEN NOS',
    '#e2a07a #2b2734 #d8342c',
    'p1 -1 9 2 8 3 1 8 -4 6 -8 0 -7 -4 -8 -5 -5 -1 -2;o2 1 -6 1.3;o2 5 -6 1.3',
    'Kurtka na mróz. Nos i tak marznie.'
  ],
  [
    'tymbark',
    'Tymbarkland',
    'us',
    'buty',
    'JESTEŚ TU?',
    '#c9843a #4f9a4a #f7f5ee',
    'r1 0 0 9 3;o2 0 0 6;l3 1.4 -3 1 3 1;l3 1.4 -2 -2 2 -2',
    'Pod każdą podeszwą inny napis.'
  ],
  [
    'sekret',
    'Sekret Wiktora',
    'us',
    'bielizna',
    'PSST!',
    '#e87aa0 #7a2f4a #f7f5ee',
    'p1 -7 -8 7 -8 7 1 -7 1;r1 0 3 5 2;o2 0 -2 2;l2 2 0 -3 0 -6',
    'Wiktor nic nie powie. Metka powie wszystko.'
  ],
  [
    'gapa',
    'Gapa',
    'us',
    'codzienne',
    'GAPA',
    '#24345c #f7f5ee #e2453c',
    'p2 -9 -5 9 -5 9 5 -9 5;l1 1.4 -9 5 9 5;l1 1.4 -9 -5 9 -5;l3 2 -6 -7 6 7;o1 -5 0 1.4',
    'Bluza dla kogoś, kto znów nie skasował biletu.'
  ],
  [
    'szampinion',
    'Szampinion',
    'us',
    'sport',
    'SZAMPINION',
    '#e8dcc4 #b04a3a #6b4630',
    'p1 -9 0 -7 5 0 8 7 5 9 0;p3 -3 0 3 0 4 -8 -4 -8;o2 -4 3 1.4;o2 1 5 1.4;o2 5 2.6 1.4',
    'Pierwsze miejsce w swojej kategorii grzybowej.'
  ],
  [
    'rajbaran',
    'Raj Baran',
    'us',
    'dodatki',
    'RAJ BARAN',
    '#e8dcc4 #2b2734 #d9a93c',
    'o1 -5 4 3;o1 0 6 3;o1 5 4 3;o1 -7 0 3;o1 7 0 3;p2 -6 1 -1 1 -2 -4 -5 -4;p2 6 1 1 1 2 -4 5 -4;l2 1.4 -6 1 6 1',
    'Okulary, w których owca wygląda jak z filmu.'
  ],
  [
    'okulej',
    'Okulej',
    'us',
    'dodatki',
    'OKULEJ',
    '#d8342c #2b2734 #7fd0e8',
    'p3 -10 3 10 3 7 -4 2 -3 0 0 -2 -3 -7 -4;l1 2 -10 3 10 3;l1 1.6 5 -5 9 -9',
    'Sportowe szkła dla tych, co patrzą na sport.'
  ],
  [
    'zgadnij',
    'Zgadnij',
    'us',
    'codzienne',
    'ZGADNIJ',
    '#8a3f9a #ffd23a #f7f5ee',
    'p1 -8 -8 8 -8 8 8 -8 8;o2 -4 4 1.7;o2 4 -4 1.7;o2 0 0 1.7;o2 4 4 1.7;o2 -4 -4 1.7',
    'Rozmiar? Zgadnij. Cena? Lepiej nie.'
  ],
  [
    'korek',
    'Majkel Korek',
    'us',
    'dodatki',
    'KOREK',
    '#b08040 #d8342c #2b2734',
    'p1 -5 -3 5 -3 6 5 -6 5;p1 -4 5 4 5 4 9 -4 9;l3 1.6 -9 -6 9 -6;o2 -6 -8 1.4;o2 0 -8 1.4;o2 6 -8 1.4',
    'Torebka, z którą stoi się od siódmej do dziewiątej.'
  ],
  [
    'kolcz',
    'Kołcz',
    'us',
    'dodatki',
    'KOŁCZ',
    '#f2a51a #24345c #f7f5ee',
    'p1 -9 -2 -9 3 -3 3 6 8 6 -7 -3 -2;l2 1.8 8 4 10 6;l2 1.8 8 0.5 10 0.5;l2 1.8 8 -3 10 -5',
    'Uwierz w siebie, a potem w raty.'
  ],
  [
    'jezyk',
    'Jeeżyk',
    'us',
    'ulica',
    'JEEŻYK',
    '#b8a07a #4a3a2e #2b2734',
    'p2 -8 -4 -9 1 -6 1 -6 6 -3 4 -1 9 1 5 4 7 4 3 8 3 6 -4;p1 3 -4 10 -3 5 1;o3 6 -1.4 0.9',
    'Buty w kolorze piachu, kolce gratis.'
  ],
  [
    'bogdan',
    'Air Bogdan',
    'us',
    'sport',
    'AIR BOGDAN',
    '#d8342c #1f2024 #f7f5ee',
    'p1 -5 -9 5 -9 4 2 -4 2;l1 1.6 -3 2 -2 7;l1 1.6 3 2 2 7;p2 -4.6 0 -10 5 -9 0 -5 -3;p2 4.6 0 10 5 9 0 5 -3;l3 1.6 -2 -2 2 -2;l3 1.6 -2 -5 2 -5',
    'Skok o reklamówkę. Rekord osiedla.'
  ],

  // --- Francja ---
  [
    'luj',
    'Luj Witą',
    'fr',
    'luksus',
    'LUJ WITĄ',
    '#c9973a #4a2f22 #f2e2b4',
    'p2 -7 -8 7 -8 7 4 -7 4;l1 1.8 -3 4 -3 9 3 9 3 4;o1 -5 -9 1.6;l1 1.4 -7 -2 7 -2;l1 1.4 4 -8 9 -4',
    'Wita każdego, kto ma czym zapłacić.'
  ],
  [
    'kanal',
    'Koko Kanał',
    'fr',
    'luksus',
    'KANAŁ 4.5',
    '#2b2734 #f7f5ee #c9a24a',
    'r1 0 0 9 2;l1 1.8 -4 6 -4 -6;l1 1.8 0 8 0 -8;l1 1.8 4 6 4 -6;l3 1.4 -7 0 7 0',
    'Mała czarna i duży właz.'
  ],
  [
    'dziur',
    'Krystian Dziur',
    'fr',
    'luksus',
    'DZIUR',
    '#8a94a8 #2b2734 #f7f5ee',
    'p1 -8 -7 7 -8 9 0 8 8 -2 9 -9 6;o2 -3 2 2.8;o2 4 4 1.6;o2 3 -4 2.2',
    'Im więcej dziur, tym więcej zer.'
  ],
  [
    'kermes',
    'Kermes',
    'fr',
    'luksus',
    'KERMES',
    '#e8762c #6b3b22 #f7f0dc',
    'p1 -9 3 9 3 0 9;p2 -7 -8 7 -8 7 2 -7 2;l1 2 -3.5 2 -3.5 -8;l3 2 0 2 0 -8;l1 2 3.5 2 3.5 -8',
    'Apaszka z kiermaszu, cena z muzeum.'
  ],
  [
    'lakosc',
    'La Kość',
    'fr',
    'sport',
    'LA KOŚĆ',
    '#f2ead6 #3f7a4a #2b2734',
    'l1 3.4 -5 -5 5 5;o1 -7 -4 2.4;o1 -4 -7 2.4;o1 7 4 2.4;o1 4 7 2.4',
    'Dla tenisistów z epoki kamienia.'
  ],
  [
    'iwonka',
    'Iwonka San Loran',
    'fr',
    'luksus',
    'IWONKA',
    '#d9b85a #26232e #d8506a',
    'o1 -4 2 3;p1 -7 -8 -1 -8 -3 0 -5 0;o1 4 4 3.4;p3 0 -8 8 -8 5 2 3 2;l1 1.4 -1 -3 1 -3',
    'Zmieniła nazwisko, żeby zmieścić się na metce.'
  ],
  [
    'gwizdzansi',
    'Gwiżdżansi',
    'fr',
    'luksus',
    'GWIŻDŻANSI',
    '#c0c6d0 #2f4a78 #d8342c',
    'o1 -2 -2 5.4;p1 -2 3.4 9 3.4 9 -0.6 2 -0.6;o2 -2 -2 2;l3 1.4 -8 6 -6 9;l3 1.4 -3 7 -2 10',
    'Haute couture na trzy gwizdki.'
  ],
  [
    'kok',
    'Le Kok Kanapowy',
    'fr',
    'sport',
    'KANAPOWY',
    '#c4283a #e8b62c #2f4a78',
    'p3 -9 -7 9 -7 9 0 6 0 6 -3 -6 -3 -6 0 -9 0;o2 0 1 3;p1 -2 4 -1 8 0 5 1 8 2 4;p1 3 1.6 5 1 3 0.4',
    'Pieje dopiero przy dogrywce.'
  ],
  [
    'kocykler',
    'Kocykler',
    'fr',
    'luksus',
    'KOCYKLER',
    '#2f4a78 #d8342c #f2eee2',
    'p1 -9 -7 9 -7 9 7 -9 7;l3 1.2 -9 0 9 0;l3 1.2 -3 -7 -3 7;l3 1.2 3 -7 3 7;p2 5 -7 9 -7 9 -3',
    'Kołdra, która zrobiła karierę w Alpach.'
  ],
  [
    'siedmioboj',
    'Siedmiobój',
    'fr',
    'sport',
    'SIEDMIOBÓJ',
    '#2f78b7 #f2c21a #f7f5ee',
    'p1 0 9 7 6 9 -1 4 -8 -4 -8 -9 -1 -7 6;l2 2 -3 4 3 4 -1 -5',
    'Na dziesięć dyscyplin zabrakło alejek.'
  ],
  [
    'keczupa',
    'Keczupa',
    'fr',
    'teren',
    'KECZUPA',
    '#c4283a #f2d21a #4f8a4a',
    'p1 -4 -9 4 -9 5 3 -5 3;p1 -2 3 2 3 1 8 -1 8;p2 -5 -5 5 -5 5 0 -5 0;l3 1.4 -1 8 2 10',
    'Plecak za dychę i plama na cały szlak.'
  ],
  [
    'kartoflier',
    'Kartoflier',
    'fr',
    'dodatki',
    'KARTOFLIER',
    '#d9b85a #8a6a44 #7fd0e8',
    'r1 0 -3 6 2;p2 -4 4 -3 8 1 9 5 7 4 3 0 2;o1 -1 6 0.8;o1 2 5.4 0.8',
    'Pierścionek z ziemniakiem w dwudziestu karatach.'
  ],

  // --- Włochy ---
  [
    'guczi',
    'Guczi-guczi',
    'it',
    'luksus',
    'GUCZI-GUCZI',
    '#e2a8b8 #3f7a5a #d9a93c',
    'r3 0 -5 3.6 1.6;p2 -6 -1 6 -1 5 2 -5 2;o1 0 5 3.6',
    'Kto ma takie ładne buciki? No kto?'
  ],
  [
    'pradziada',
    'Pradziada',
    'it',
    'luksus',
    'PRADZIADA',
    '#5a5f4a #e8dcc0 #2b2734',
    'l1 2 -6 -9 -6 7 -3 9 0 7;o2 5 3 3.4;p2 2 0 8 0 6 -7 4 -7;l3 1.3 3 4 7 4',
    'Nylonowa torba po pradziadku, ze sznurkiem w środku.'
  ],
  [
    'wersalka',
    'Wersalka',
    'it',
    'luksus',
    'WERSALKA',
    '#d9a93c #7a2f3a #2b2734',
    'p2 -9 -4 9 -4 9 1 -9 1;p1 -9 1 9 1 8 6 -8 6;l3 1.8 -7 -4 -7 -8;l3 1.8 7 -4 7 -8;o1 -4 3.4 1;o1 0 3.4 1;o1 4 3.4 1',
    'Rozkłada się na dwie osoby i jedną teściową.'
  ],
  [
    'armatni',
    'Dżordżo Armatni',
    'it',
    'luksus',
    'ARMATNI',
    '#4a5060 #c9a24a #f2eee2',
    'l1 4.4 -6 -1 8 6;o2 -3 -4 4.4;o1 -3 -4 1.8;o1 9 -6 2',
    'Garnitur robi wejście, a zaraz po nim dym.'
  ],
  [
    'kabanos',
    'Dolce & Kabanos',
    'it',
    'luksus',
    'KABANOS',
    '#8a2f22 #f2ead6 #d9a93c',
    'l1 2.6 -7 -8 -5 0 -6 8;l1 2.6 0 -8 -1 0 1 8;l1 2.6 6 -8 7 0 5 8;l3 1.6 -8 1 8 1',
    'Koronka, złoto i lekki zapach wędzarni.'
  ],
  [
    'fredzi',
    'Frędzi',
    'it',
    'luksus',
    'FRĘDZI',
    '#e8b62c #5a3a26 #f2ead6',
    'p2 -9 4 9 4 8 8 -8 8;l1 1.5 -7 4 -8 -6;l1 1.5 -3.5 4 -4 -8;l1 1.5 0 4 0 -9;l1 1.5 3.5 4 4 -8;l1 1.5 7 4 8 -6',
    'Frędzle mają frędzle.'
  ],
  [
    'tynki',
    'Walę Tynki',
    'it',
    'luksus',
    'WALĘ TYNKI',
    '#d8342c #e8dcc8 #8a94a0',
    'p2 -8 -2 8 -2 5 7 -5 7;l1 2.4 0 -2 0 -8;l3 1.6 -8 -2 8 -2;p2 -5 -5 -3 -5 -4 -9',
    'Czerwony dywan z gipsem na brzegach.'
  ],
  [
    'dizel',
    'Dizel 1.9',
    'it',
    'codzienne',
    'DIZEL 1.9',
    '#d8342c #2b2734 #c9ccd4',
    'p1 -8 -9 2 -9 2 8 -8 8;p3 -6 2 0 2 0 6 -6 6;l2 1.8 2 4 6 5 7 -4 5 -6 4 0',
    'Spodnie palą sześć na sto i kopcą przy praniu.'
  ],
  [
    'kapa',
    'Kapa',
    'it',
    'sport',
    'KAPA',
    '#c4283a #f7f5ee #2f4a78',
    'p1 -9 -4 9 -4 9 3 -9 3;l2 1.4 -9 -0.5 9 -0.5;l3 1.4 -8 -4 -8 -8;l3 1.4 -4 -4 -4 -8;l3 1.4 0 -4 0 -8;l3 1.4 4 -4 4 -8;l3 1.4 8 -4 8 -8;p2 -6 3 6 3 5 7 -5 7',
    'Dres i narzuta na tapczan w jednym.'
  ],
  [
    'zegna',
    'Żegna',
    'it',
    'luksus',
    'ŻEGNA',
    '#3a3f4f #f7f5ee #b8a07a',
    'p2 -3 -3 7 1 7 9 -3 5;l3 1.4 -3 5 -3 -9;l1 2.2 -9 -7 -5 -3;l1 1.8 -9 -3 -6 0',
    'Garnitur na ostatnią firmową wigilię.'
  ],
  [
    'moskito',
    'Moskito',
    'it',
    'luksus',
    'BZZZ',
    '#2b2734 #e8b62c #d8342c',
    'o1 0 0 3;l1 1.4 0 -3 0 -9;p2 1 2 9 8 8 2;p2 -1 2 -9 8 -8 2;l1 1.2 -2 -2 -6 -7;l1 1.2 2 -2 6 -7;o3 0 0 1.3',
    'Bzyczy o północy, gryzie po kieszeni.'
  ],
  [
    'beton',
    'United Colors of Beton',
    'it',
    'codzienne',
    'BETON',
    '#8f9499 #6b7076 #e8b62c',
    'p1 -9 -8 9 -8 9 -3 -9 -3;p2 -7 -2 7 -2 7 3 -7 3;p1 -5 4 5 4 5 9 -5 9;o3 0 6.5 1.4',
    'Wszystkie kolory świata, byle szare.'
  ],
  [
    'cudzyslow',
    'Cudzy Słów',
    'it',
    'ulica',
    'BLUZA',
    '#1f2024 #f7f5ee #f2a51a',
    'l1 2.4 -6 -3 -8 -8;l1 2.4 -2 -3 -4 -8;l1 2.4 4 8 2 3;l1 2.4 8 8 6 3;p3 -5 -0.5 6 -1.5 6 1 -5 2',
    'Napis „BLUZA”, żeby nikt nie wziął jej za zupę.'
  ],
  [
    'bulka',
    'Bvłka',
    'it',
    'dodatki',
    'BVŁKA',
    '#d99a4a #8a5a2a #f7e8c4',
    'p1 -9 -3 -7 4 0 6 7 4 9 -3 5 -5 -5 -5;l2 1.4 -5 4 -4 0;l2 1.4 0 5 0 1;l2 1.4 5 4 4 0',
    'Biżuteria z ziarnami. Chrupie przy zapinaniu.'
  ],

  // --- Hiszpania i Portugalia ---
  [
    'zaraz',
    'Zaraz',
    'es',
    'codzienne',
    'ZARAZ',
    '#2b2734 #f7f5ee #d8342c',
    'p2 -9 -5 9 -5 9 4 -9 4;l1 1.4 -5 4 0 9 5 4;l1 1.6 -6 1 6 1;l3 1.6 -6 -2 2 -2',
    'Zaraz wracam. Kolekcja też.'
  ],
  [
    'polbear',
    'Pół Bear',
    'es',
    'ulica',
    'PÓŁ BEAR',
    '#8a5a33 #2b2734 #f2ead6',
    'p1 0 7 -5 6 -8 1 -7 -5 0 -8;o1 -7 7 2.6;o2 -4 1 1.2;l3 1.4 0 9 0 -9;p2 0 -1 -2 -2 0 -4',
    'Druga połowa niedźwiedzia w przyszłym sezonie.'
  ],
  [
    'manko',
    'Manko',
    'es',
    'elegancja',
    'MANKO',
    '#e8a02c #3a2f2a #5f9a4a',
    'p2 -9 -7 9 -7 9 1 -9 1;p1 -7 1 7 1 5 6 -5 6;l1 2 -4 -3 4 -3;l3 1.4 6 8 9 5;l3 1.4 6 5 9 8',
    'W kasie brakuje, na wieszaku nadmiar.'
  ],
  [
    'dezygzak',
    'De Zygzak',
    'es',
    'codzienne',
    'DE ZYGZAK',
    '#c9478a #2fa8a0 #f2c21a',
    'l1 2.4 -9 6 -4 2 -7 -2 -1 -8;l2 2.4 -3 8 2 3 -2 -1 4 -8;l3 2.4 3 8 8 3 4 -2 9 -7',
    'Prosta kreska została w innym szkicowniku.'
  ],
  [
    'masimo',
    'Masimo Buty',
    'es',
    'elegancja',
    'MASIMO BUTY',
    '#6b4a34 #d9c3a0 #2b2734',
    'p1 -8 -4 8 -4 9 -1 4 1 1 3 -8 3;l3 1.8 -8 -5 9 -5;l2 1.2 -4 3 -4 -3;p1 -8 3 -2 3 -3 7 -8 7',
    'Nazwa mówi jasno, reszta jest w cenie.'
  ],
  [
    'balenciapa',
    'Balenciapa',
    'es',
    'luksus',
    'CIAPA',
    '#2b2734 #d9d4c8 #e2e83a',
    'p1 -9 -6 8 -6 9 -3 4 -2 2 3 -4 5 -9 2;o2 3 -1 1.6;l3 1.6 -9 -7 9 -7;l2 1.3 -7 0 -3 2',
    'Kapeć za cztery pensje. Rozdeptany fabrycznie.'
  ],
  [
    'parowka',
    'Parówka',
    'pt',
    'dodatki',
    'PARÓWKA',
    '#d9786a #f2c21a #f7f0dc',
    'l1 5 -7 -4 0 -6 7 -4;l1 1.6 -7 -3 -5 7 5 7 7 -3;l2 1.4 -6 -5 -3 -7 0 -5 3 -7 6 -5',
    'Torebka na jedną parówkę. Musztarda osobno.'
  ],

  // --- Wyspy ---
  [
    'burabury',
    'Bura-Bury',
    'gb',
    'luksus',
    'BURA-BURY',
    '#8a7a64 #5a4a3a #c0b49a',
    'p1 -9 0 -5 6 5 6 9 0 5 -6 -5 -6;p2 -6 0 -3 3 3 3 6 0 3 -3 -3 -3;l3 1.3 -10 9 -8 6;l3 1.3 10 -9 8 -6',
    'Trencz w kolorze listopada w okolicach czwartku.'
  ],
  [
    'rybok',
    'Rybok',
    'gb',
    'sport',
    'RYBOK',
    '#2f78b7 #e2453c #f7f5ee',
    'p1 -8 0 -3 4 3 4 7 0 3 -4 -3 -4;p1 -6 0 -10 5 -10 -5;o3 3 1 1.2;l2 1.3 -1 3 0 0 -1 -3',
    'Szybki jak karp po świętach.'
  ],
  [
    'marcin',
    'Dr. Marcin',
    'gb',
    'buty',
    'DR. MARCIN',
    '#5a1f2a #f2c21a #f7f5ee',
    'l1 2 -7 9 -7 2 -3 -2 1 2 1 9;l1 2 -3 -2 -3 -7 3 -9 7 -5;o2 7 -2 2.6;o1 7 -2 1.1',
    'Osiem dziurek na receptę, osiem bez.'
  ],
  [
    'umbrela',
    'Umbrela',
    'gb',
    'sport',
    'UMBRELA',
    '#2b2734 #7fd0e8 #f7f5ee',
    'p1 -9 1 -6 6 0 9 6 6 9 1 4.5 2.6 0 1 -4.5 2.6;l1 1.6 0 1 0 -7 3 -8 4 -5;l2 1.3 -7 -3 -8 -6;l2 1.3 -4 -4 -5 -7;l2 1.3 7 -3 6 -6',
    'Mecz się odbędzie. Zawsze się odbędzie.'
  ],
  [
    'supermokry',
    'Supermokry',
    'gb',
    'teren',
    'MOKRY',
    '#e8762c #24345c #7fd0e8',
    'p3 -6 9 -3 3 -6 0 -9 3;p3 3 10 6 4 3 1 0 4;p1 -9 -4 9 -4 8 -8 -8 -8;p3 7 3 9 -1 7 -3 5 -1',
    'Przemaka od środka, z emocji.'
  ],
  [
    'spacer',
    'Marks i Spacer',
    'gb',
    'codzienne',
    'SPACER',
    '#3f6a4a #c9a24a #f2eee2',
    'o1 -5 6 1.8;o1 -2 8 1.6;p1 -7 4 -1 5 -2 -1 -6 -1;o2 3 1 1.8;o2 6 2.4 1.6;p2 1 -1 7 0 6 -7 2 -7',
    'Kapitał w sweterek, sweterek w teren.'
  ],
  [
    'nastepny',
    'Następny Proszę',
    'gb',
    'codzienne',
    'NASTĘPNY',
    '#2b2734 #d8342c #f7f5ee',
    'p3 -7 -9 7 -9 7 9 -7 9;l1 1.4 -7 -9 7 -9;l2 2.4 -3 4 0 6 0 -4;l2 2.4 -3 -4 3 -4;l1 1.4 -7 9 7 9',
    'Numerek 418. Obsługujemy 12.'
  ],
  [
    'hanter',
    'Hanter Kałuż',
    'gb',
    'buty',
    'KAŁUŻE',
    '#2f6a44 #d8342c #7fb8d8',
    'p1 -4 9 2 9 2 -2 8 -4 8 -7 -4 -7;p3 -9 -8 9 -8 6 -10 -6 -10;p2 -2 7 1 7 1 4 -2 4',
    'Kalosze z gwarancją na trzy kałuże w tygodniu.'
  ],
  [
    'primarak',
    'Primarak',
    'ie',
    'codzienne',
    'PRIMARAK',
    '#e2453c #2f8fc0 #f7f5ee',
    'p1 -4 -6 4 -6 6 0 3 4 -3 4 -6 0;l1 1.6 -4 3 -8 5;l1 1.6 4 3 8 5;p1 -10 4 -6 6 -8 9;p1 10 4 6 6 8 9;o3 -2 1 1;o3 2 1 1',
    'Piętnaście rzeczy w koszyku i żadnej na jutro.'
  ],

  // --- Północ ---
  [
    'hahmm',
    'H&Hmm',
    'se',
    'codzienne',
    'H&HMM',
    '#d8342c #f7f5ee #24345c',
    'p1 -9 8 9 8 9 -3 -2 -3 -6 -9 -6 -3 -9 -3;o2 -4 2.5 1.6;o2 0 2.5 1.6;o2 4 2.5 1.6',
    'Hmm. No nie wiem. Wezmę, najwyżej oddam.'
  ],
  [
    'kankan',
    'Fjål Kankan',
    'se',
    'teren',
    'KANKAN',
    '#e8b62c #a8452f #2f5f8a',
    'p1 -8 5 8 5 9 -3 -9 -3;l2 2 -3 -3 -7 -9;l2 2 3 -3 9 0;l3 1.4 -8 1 8 1;l2 1.4 -7 -9 -9 -9;l2 1.4 9 0 10 2',
    'Mały, kwadratowy i podnosi nóżkę.'
  ],
  [
    'acme',
    'Acme Studio',
    'se',
    'ulica',
    'ACME',
    '#f0b0a8 #c4483a #2b2734',
    'p3 -9 1 -5 3 8 3 8 0 4 -1 3 -5 6 -9 -6 -9 -3 -5 -4 -1;l2 1.6 -4 5.5 -4 9;l2 1.6 1 5.5 1 10;l2 1.6 6 5.5 6 9',
    'Szalik chwilę wisi w powietrzu, a potem przypomina sobie o grawitacji.'
  ],
  [
    'hopsen',
    'Heli Hopsen',
    'no',
    'teren',
    'HOPS!',
    '#d8342c #24345c #f7f5ee',
    'p1 -6 -3 4 -3 6 0 3 3 -4 3;l1 1.6 -6 0 -10 2;l2 1.6 -9 7 9 7;l2 1.6 0 3 0 7;l2 1.4 -5 -6 5 -6',
    'Nieprzemakalna. Do pierwszego hop.'
  ],
  [
    'echo',
    'Echo',
    'dk',
    'buty',
    'ECHO echo',
    '#3f6f8a #a8c0cc #f7f5ee',
    'p1 -9 -2 -5 -2 -1 2 -1 -8 -5 -4 -9 -4;l1 1.8 2 -6 4 -3 2 0;l1 1.6 5 -8 8 -3 5 2;l2 1.4 8 -10 11 -3 8 4',
    'Wygodne. Wygodne. Wygodne.'
  ],
  [
    'bakel',
    'Bąkel',
    'dk',
    'sport',
    'BĄKEL',
    '#f2c21a #2b2734 #7f94a8',
    'p1 -8 2 8 2 1.5 -7 -1.5 -7;p2 -8 2 8 2 5 6 -5 6;l2 1.8 -5 -2 5 -2;l2 1.8 0 6 0 10;l3 1.4 -9 -7 -5 -9;l3 1.4 9 -7 5 -9',
    'Kręci się po boisku, aż ktoś go zdejmie.'
  ],
  [
    'puszka',
    'Puszka Pandory',
    'dk',
    'dodatki',
    'NIE OTWIERAĆ',
    '#c0c6d0 #e87aa0 #8a4fc0',
    'p1 -6 -9 6 -9 6 3 -6 3;l1 1.8 -7 3 5 9;o2 -2 6 1.4;o3 7 6 1.6;o2 3 10 1.2;l3 1.4 -6 -3 6 -3',
    'Bransoletka z zawieszkami i wszystkimi nieszczęściami.'
  ],
  [
    'marimleko',
    'Mari-Mleko',
    'fi',
    'codzienne',
    'MARI-MLEKO',
    '#e2453c #f7f5ee #2f5fa8',
    'p2 -5 -9 5 -9 5 3 -5 3;p1 -5 3 5 3 0 8;o3 -1 -3 3;l2 1.4 -1 -1 -1 -5;l1 1.4 2 5 5 10',
    'Wielkie kwiaty na wielkim kartonie.'
  ],

  // --- Środek Europy ---
  [
    'kipisz',
    'Kipisz',
    'be',
    'dodatki',
    'KIPISZ',
    '#7a5a9a #f2c21a #5f9a4a',
    'p1 -7 -8 7 -8 8 2 -8 2;l2 1.8 -5 2 -7 8;l3 1.8 -1 2 1 9;l2 1.8 3 2 7 7;o3 -7 9 1.4;o2 1 9.6 1.2',
    'Torba, w której klucze są zawsze na dnie.'
  ],
  [
    'offrunning',
    'Off Running',
    'ch',
    'sport',
    'OFF',
    '#2b2734 #7fd8b0 #f7f5ee',
    'p1 -8 -5 8 -5 8 5 -8 5;o2 4 0 3.4;l3 1.8 -5 2 -5 -2;l2 1.4 -9 -8 9 -8',
    'Biegi odwołane do odwołania.'
  ],
  [
    'zwlocz',
    'Zwłocz',
    'ch',
    'dodatki',
    'ZWŁOCZ',
    '#d8342c #f7f5ee #2b2734',
    'o1 0 0 6.4;o2 0 0 4.8;l3 1.4 0 0 -3 3;l3 1.4 0 0 -1 -3;l1 3 0 6 0 10;l1 3 0 -6 0 -10',
    'Pokazuje z dokładnością do sekundy, o ile już za późno.'
  ],
  [
    'swarzedzki',
    'Swarzędzki',
    'at',
    'dodatki',
    'SWARZĘDZKI',
    '#7fd0e8 #6b4630 #f7f5ee',
    'p1 -5 9 5 9 8 4 0 -4 -8 4;l3 1.2 -8 4 8 4;l2 2 -7 -5 7 -5;l2 2 -6 -5 -6 -10;l2 2 6 -5 6 -10',
    'Kryształ osadzony w dębowej meblościance.'
  ],
  [
    'tata',
    'Taťa',
    'cz',
    'buty',
    'TATA',
    '#c4283a #f7f5ee #6b4630',
    'p1 -8 -6 9 -6 8 -2 1 0 0 4 -8 4;l3 1.6 -8 -7 9 -7;l2 1.4 -6 1 -2 1;o1 -4 7 2.4;l1 1.4 -1 8 2 9',
    'Buty zakupione przez rodzica, na wyrost.'
  ],
  [
    'siesta',
    'Nowa Siesta',
    'sk',
    'buty',
    'SIESTA',
    '#f2c21a #2f5fa8 #d8342c',
    'p1 -9 -5 9 -5 7 0 -7 0;p2 -7 0 7 0 0 7;l3 1.6 -9 -8 9 -8;o1 7 7 2.4',
    'Trampki, w których najlepiej się leży.'
  ],
  [
    'cisza',
    'Cisza',
    'hu',
    'buty',
    'CISZA',
    '#2f6a44 #f7f5ee #d8342c',
    'l1 3 0 9 0 -4;p1 -4 -4 4 -4 5 -8 -5 -8;l2 1.6 -7 2 7 2;l3 1.6 -8 7 -5 4;l3 1.6 8 7 5 4',
    'Podeszwa, która nie zdradza, kto wrócił o trzeciej.'
  ],
  [
    'wowk',
    'Wowk w Owczej',
    'ua',
    'codzienne',
    'WOWK',
    '#6f7f92 #f7f5ee #f2c21a',
    'o2 -5 4 4;o2 5 4 4;o2 -6 -3 4;o2 6 -3 4;o2 0 5.5 4.5;o2 0 -6 4;p1 0 -8 -4.6 -2 -4.6 7.5 -1.6 3.6 1.6 3.6 4.6 7.5 4.6 -2;o3 -2 0 1.1;o3 2 0 1.1',
    'Wilk w owczej skórze. Prać w trzydziestu stopniach.'
  ],
  [
    'peklo',
    'Pekło',
    'si',
    'buty',
    'PEKŁO',
    '#d8342c #2b2734 #f7f5ee',
    'p1 -9 -7 -1 -7 1 -2 -2 1 0 6 -9 6;p1 3 -7 9 -7 9 -3 5 0 2 6 1 1 4 -2;l2 1.4 -9 -8 9 -8',
    'Szew mówi prawdę przy pierwszym przysiadzie.'
  ],
  [
    'krawata',
    'Krawata',
    'hr',
    'elegancja',
    'KRAWATA',
    '#c4283a #f7f5ee #24345c',
    'p1 -3 9 3 9 2 5 -2 5;p1 -2 5 2 5 5 -5 0 -10 -5 -5;l2 1.6 -3 1 2 3;l2 1.6 -4 -4 4 0',
    'Ktoś wymyślił krawat i do dziś nie przeprosił.'
  ],
  [
    'baltman',
    'Bałtman',
    'ee',
    'elegancja',
    'BAŁTMAN',
    '#24304a #7fb8d8 #f2c21a',
    'p1 -10 4 -4 2 -2 5 0 3 2 5 4 2 10 4 6 -5 2 -3 0 -7 -2 -3 -6 -5;l2 1.4 -9 -8 -5 -7 0 -9 5 -7 9 -8',
    'Bohater, na którego nikt nie czekał, bo wiało.'
  ],
  [
    'audimam',
    'Audi-Mam',
    'lt',
    'sport',
    'MAM!',
    '#6a7a3a #f2c21a #c4283a',
    'p1 -9 -3 9 -3 8 1 4 1 2 5 -4 5 -6 1 -9 1;o2 -5 -4 2;o2 5 -4 2;l3 1.4 6 6 9 9',
    'Dres jak limuzyna: siedzenie z tyłu.'
  ],
  [
    'foli',
    'Foli Folia',
    'gr',
    'dodatki',
    'FOLIA',
    '#c9d6e0 #5f9ac0 #d9a93c',
    'l1 4 -8 -5 8 -5;r2 -6 -5 3 1.4;p1 -6 -2 8 -2 9 8 -5 6;l2 1.2 -3 0 0 5;l2 1.2 2 0 5 6',
    'Zawinięte trzy razy. Biżuteria jest, tylko gdzie.'
  ],
  [
    'lajkiki',
    'El-Ce Łajkiki',
    'tr',
    'codzienne',
    'ŁAJKIKI',
    '#e2743c #f7f5ee #2f78c4',
    'p1 -4 -7 6 -7 8 -1 7 2 1 2 2 8 -1 9 -4 1;p2 -9 -7 -5 -7 -5 2 -9 2;o3 7 7 2.4',
    'Dwa lajki od cioci i jeden przez pomyłkę.'
  ],
  [
    'stopni',
    '66 Stopni w Cieniu',
    'is',
    'teren',
    '66° W CIENIU',
    '#e2743c #2f5f8a #f7f5ee',
    'o1 0 -6 3.6;l1 3 0 -5 0 8;l3 1.4 0 -5 0 3;l2 1.4 4 7 7 7;l2 1.4 4 3 8 3;l2 1.4 4 -1 7 -1',
    'Sweter na lodowiec. Rozpięty, bo grzeje.'
  ],
  [
    'materiel',
    'Materiał na Męża',
    'ge',
    'elegancja',
    'MATERIAŁ',
    '#7a2f3a #d9c3a0 #2b2734',
    'l1 5 -8 5 8 5;r2 -8 5 2.6 1.4;p1 -6 3 8 3 7 -8 3 -6 -1 -8 -5 -6;l2 1.2 -3 1 -2 -5',
    'Miękki, szeroki i trochę się mnie.'
  ],

  // --- Azja i Pacyfik ---
  [
    'uniklo',
    'Unikło',
    'jp',
    'codzienne',
    'UNIKŁO',
    '#d8342c #f7f5ee #2b2734',
    'p1 -8 -8 -2 -8 -2 8 -8 8;l1 1.6 1 -7 1 -4;l1 1.6 1 -1 1 2;l1 1.6 1 5 1 8;l1 1.6 5 -8 8 -8;l1 1.6 8 -4 8 -1;l1 1.6 5 8 8 8;l1 1.6 8 2 8 5',
    'Było na wieszaku, unikło mojej uwadze.'
  ],
  [
    'hasiks',
    'Hasiks',
    'jp',
    'sport',
    'HASIKS',
    '#2f5fa8 #f2743c #f7f5ee',
    'p1 -8 -6 -6 2 -8 9 -3 3 1 2 6 5 5 0 8 -6 4 -3 -3 -3;o2 5 2 1;l2 1.4 -10 -8 -5 -8;l2 1.4 0 -8 6 -8',
    'Dla tych, co hasają, a nie biegają.'
  ],
  [
    'mizernio',
    'Mizernio',
    'jp',
    'sport',
    'MIZERNIO',
    '#7a94a8 #2b2734 #f7f5ee',
    'l1 1.4 0 7 0 -4;o1 0 8 2;l1 1.3 -5 2 5 2;l1 1.3 0 -4 -3 -10;l1 1.3 0 -4 3 -10;l2 1.2 5 2 8 -1;o2 9 -2 1.6',
    'Dla sportowca, który po rozgrzewce idzie do domu.'
  ],
  [
    'kedzior',
    'Kędzior',
    'jp',
    'ulica',
    'KĘDZIOR',
    '#c4283a #2b2734 #f2a51a',
    'l1 2.4 -9 -5 -4 -7 3 -6 6 -1 3 4 -2 4 -4 0 -1 -3 2 0;l2 1.8 5 7 8 9',
    'Dziki nadruk. Grzywka też nie słucha.'
  ],
  [
    'kasjo',
    'Kasjo',
    'jp',
    'dodatki',
    'KASJO',
    '#3a3f4a #8fbf8a #f2c21a',
    'p1 -8 -7 8 -7 8 7 -8 7;p2 -6 1 6 1 6 5 -6 5;o3 -4 -2 1.3;o3 0 -2 1.3;o3 4 -2 1.3;o3 -4 -5 1.3;o3 0 -5 1.3;o3 4 -5 1.3',
    'Pokazuje godzinę i ile wydać reszty.'
  ],
  [
    'stukaja',
    'Oni Stukają',
    'jp',
    'buty',
    'PUK PUK',
    '#f2c21a #2f5fa8 #d8342c',
    'p1 -5 -6 2 -7 5 -2 5 4 1 6 -5 5;l2 1.6 -3 5 -3 0;l2 1.6 0 6 0 0;l3 1.6 7 7 9 9;l3 1.6 8 3 10 3;l3 1.6 7 -1 9 -3',
    'Sąsiad z dołu zna te buty na pamięć.'
  ],
  [
    'kalson',
    'Kom de Kalson',
    'jp',
    'ulica',
    'KALSON',
    '#d8342c #f7f5ee #2b2734',
    'p1 -7 9 7 9 6 -9 2 -9 0 3 -2 -9 -6 -9;o2 -2.6 6 1.5;o2 2.6 6 1.5;o3 -2.4 6 0.7;o3 2.8 6 0.7',
    'Kalesony, które patrzą.'
  ],
  [
    'bajpas',
    'Bajpas',
    'jp',
    'ulica',
    'BAJPAS',
    '#6a7a44 #c9b27a #3f4a2e',
    'l1 3 0 -10 0 -4;l1 3 0 -4 -6 0 -6 4 0 8;l2 3 0 -4 6 0 6 4 0 8;l1 3 0 8 0 10',
    'Moro, które omija centrum.'
  ],
  [
    'filia',
    'Filia nr 7',
    'kr',
    'sport',
    'FILIA NR 7',
    '#24345c #d8342c #f7f5ee',
    'p3 0 6 -9 8 -9 -5 0 -7;p3 0 6 9 8 9 -5 0 -7;l1 1.6 0 6 0 -7;l2 1.3 -7 4 -2 3;l2 1.3 -7 0 -2 -1;l1 1.3 2 3 7 4',
    'Dres z biblioteki. Zwrot do czternastego.'
  ],
  [
    'potwor',
    'Grzeczny Potwór',
    'kr',
    'dodatki',
    'PRZEPRASZAM',
    '#7a4f9a #f7f5ee #7fd8b0',
    'p1 -8 -7 -8 3 -5 8 5 8 8 3 8 -7 4 -4 0 -8 -4 -4;o2 -3 3 2;o2 3 3 2;l3 1.4 -3 -1 0 -2.6 3 -1',
    'Straszne okulary, ale mówią dzień dobry.'
  ],
  [
    'linijka',
    'Li-Nijka',
    'cn',
    'sport',
    'LI-NIJKA',
    '#e8a02c #2b2734 #d8342c',
    'p1 -9 -3 9 -3 9 3 -9 3;l2 1.2 -6 3 -6 0;l2 1.2 -3 3 -3 1;l2 1.2 0 3 0 0;l2 1.2 3 3 3 1;l2 1.2 6 3 6 0',
    'Trzydzieści centymetrów sportu.'
  ],
  [
    'temu',
    'Temu i Owemu',
    'cn',
    'codzienne',
    'TEMU',
    '#f2843a #f7f5ee #8a5a33',
    'p3 -8 -8 8 -8 8 3 -8 3;p1 -8 3 0 3 -4 8 -10 7;p1 8 3 0 3 4 8 10 7;l2 1.4 0 3 0 -8',
    'Idzie osiem tygodni, przychodzi inne.'
  ],
  [
    'soli',
    'Halina Soli',
    'in',
    'elegancja',
    'HALINA SOLI',
    '#e2a24a #f7f5ee #8a2f5a',
    'p2 -4 -8 4 -8 5 3 -5 3;p1 -5 3 5 3 3 8 -3 8;o3 -1.5 5.6 0.8;o3 1.5 5.6 0.8;o2 -8 0 0.9;o2 8 -3 0.9;o2 -7 -6 0.9',
    'Do smaku i do biura.'
  ],
  [
    'bitki',
    'Bitki’s',
    'vn',
    'buty',
    'BITKI',
    '#a8452f #f2ead6 #5f9a4a',
    'p1 -8 -3 -5 4 3 5 8 1 6 -5 -3 -6;l2 1.4 -4 1 3 2;l2 1.4 -3 -3 4 -2;l3 1.6 6 5 9 8',
    'Sandały rozbite na miękko, w sosie własnym.'
  ],
  [
    'lawka',
    'Ławka',
    'ph',
    'codzienne',
    'ŁAWKA',
    '#a8703d #3f6a4a #f2c21a',
    'l1 2.4 -9 0 9 0;l1 2 -9 5 9 5;l2 2 -7 0 -7 -7;l2 2 7 0 7 -7;l2 1.6 -7 0 -7 7;l2 1.6 7 0 7 7',
    'Ubrania dla rezerwowych.'
  ],
  [
    'ugh',
    'UGH',
    'au',
    'buty',
    'UGH',
    '#a8703d #f2e6cf #5a3a26',
    'p1 -5 7 3 7 3 -1 8 -3 9 -8 -5 -8;l2 3.4 -6 7 4 7;l3 1.4 -5 -8 9 -8',
    'Ulubione buty jaskiniowców. Opinia: „ugh”.'
  ],
  [
    'bulabong',
    'Bulabong',
    'au',
    'ulica',
    'BUL BUL',
    '#2fa8b8 #f2843a #f7f5ee',
    'o1 -2 -3 5;r1 5 4 3 1.2;r2 -4 7 2 1;o3 -4 -1 1.4',
    'Surfing znany z wanny i okolic.'
  ],
  [
    'kury',
    'Wszystkie Kury',
    'nz',
    'buty',
    'KO KO KO',
    '#e8dcc4 #d8342c #e8a02c',
    'p1 -8 3 -5 -5 4 -5 7 0 5 7 1 7 1 2;p2 1 7 2 10 3 7.6 5 9.6 5 7;p3 6 5 9 4 6 3;l3 1.4 -1 -5 -1 -9;l3 1.4 2 -5 2 -9',
    'Wełna z kury. Nikt nie wie jak.'
  ],

  // --- Obie Ameryki ---
  [
    'cytryna',
    'Lulu Cytryna',
    'ca',
    'sport',
    'LULU',
    '#f2d21a #5f9a3a #f7f5ee',
    'p1 -9 0 -5 5 3 5 7 1 10 0 7 -1 3 -5 -5 -5;p2 -4 5 1 10 2 5;l3 1.3 -4 2 0 3',
    'Legginsy, od których wykrzywia, ale tylko przy kasie.'
  ],
  [
    'gaska',
    'Kanadyjska Gąska',
    'ca',
    'luksus',
    'GĘ GĘ',
    '#2f4a6a #f7f5ee #e2743c',
    'p2 -9 -2 -3 1 4 0 7 -4 2 -7 -5 -7;l2 2.6 4 -2 4 7;o2 5 7 2.4;p3 6.6 8 10 7 6.6 6',
    'Kurtka na minus trzydzieści. Zakładana w październiku.'
  ],
  [
    'panam',
    'A Pan Nam?',
    'mx',
    'buty',
    'A PAN NAM?',
    '#3f9a5a #f2ead6 #d8342c',
    'p1 -10 -2 -6 -4 6 -4 10 -2 5 -1 3 6 -3 6 -5 -1;l3 1.6 -4 0 4 0;l2 1.4 -8 -7 8 -7',
    '„A pan nam powie, gdzie tu przymierzalnia?”'
  ],
  [
    'hawanany',
    'Hawanany',
    'br',
    'buty',
    'HAWANANY',
    '#f2d21a #3f9a4a #5a3a26',
    'p1 -7 7 -8 1 -4 -5 3 -7 9 -4 4 -3 -1 0 -4 5;p3 -7 7 -4 5 -5 9;l2 1.6 1 3 5 7 9 3',
    'Japonki ze skórki. Poślizg gwarantowany.'
  ],
  [
    'melisa',
    'Melisa na Uspokojenie',
    'br',
    'buty',
    'SPOKOJNIE',
    '#6aa84a #f7f5ee #d8a0c0',
    'p2 -7 -7 5 -7 6 1 -8 1;l2 1.8 6 0 9 -1 8 -5 5 -5;p1 -4 2 0 9 2 2;l3 1.3 -4 -3 2 -3',
    'Pachnie gumą i świętym spokojem.'
  ],
  [
    'toperz',
    'Toperz',
    'ar',
    'buty',
    'TOPERZ',
    '#4a4458 #f2c21a #d8342c',
    'p1 -10 -5 -5 -3 -3 -6 0 -3 3 -6 5 -3 10 -5 7 5 3 2 2 5 0 3 -2 5 -3 2 -7 5;o2 -1 0 0.8;o2 1 0 0.8',
    'Trampki do wieszania się na trzepaku głową w dół.'
  ],
  [
    'kuna',
    'Kuna Domowa',
    'pe',
    'codzienne',
    'KUNA',
    '#8a5a3a #f2ead6 #c4283a',
    'p1 -9 0 -5 4 4 4 8 6 10 3 7 0 6 -4 4 -1 -4 -1 -5 -4 -7 -1;o2 8 3.6 0.8;p2 4 3 7 1 5 0',
    'Sweter tak ciepły, że zasnął pod maską auta.'
  ],
  [
    'toto',
    'Totto-Lotek',
    'co',
    'dodatki',
    '6 Z 49',
    '#f2c21a #d8342c #2f5fa8',
    'o2 -4 3 4;o1 4 4 3.4;o3 1 -4 4;l1 1.6 -5 3 -3 3;l1 1.6 0 -4 2 -4',
    'Plecak z szóstką, zwykle z matematyki.'
  ],

  // --- Afryka ---
  [
    'weldskok',
    'Weld-Skok',
    'za',
    'teren',
    'SKOK',
    '#c9973a #4f7a4a #5a3a26',
    'p1 -9 -7 -4 -7 -3 -2 2 -4 5 -8 8 -7 4 0 4 5 1 4 -3 5 -7 1;l3 1.6 2 5 1 10;l3 1.6 4 5 6 10',
    'Buty na sawannę i z sawanny z powrotem.'
  ],
  [
    'solne',
    'Solne Rebelki',
    'et',
    'buty',
    'REBELKI',
    '#4f7a3a #f2c21a #c4283a',
    'r1 0 0 9 3.4;l2 1.4 -9 0 -6 0;l2 1.4 6 0 9 0;l2 1.4 0 6 0 9;l2 1.4 0 -9 0 -6;p3 -3 -3 3 -3 0 4',
    'Podeszwa z opony, przebieg z ziemi.'
  ],
  [
    'konkret',
    'Konkret',
    'eg',
    'elegancja',
    'KONKRET',
    '#c9a86a #3a2f2a #2fa8a0',
    'p1 -9 -7 9 -7 0 8;l2 1.6 -6 -3 6 -3;l2 1.6 -4 1 4 1;p3 -2 -7 2 -7 2 -4 -2 -4',
    'Garnitur budowany czterdzieści lat przez dwadzieścia tysięcy osób.'
  ],
  [
    'marchwa',
    'Marchwa',
    'ma',
    'elegancja',
    'MARCHWA',
    '#e8762c #4f8a3a #f2dfae',
    'p1 -4 4 4 4 1 -9 -1 -9;l2 1.8 0 4 -4 10;l2 1.8 0 4 0 10;l2 1.8 0 4 4 9;l3 1.2 -2 1 1 1;l3 1.2 -1 -3 1 -3',
    'Dobra na wzrok. Widać ją z drugiego końca miasta.'
  ]
]

const marka = ([id, name, country, styl, napis, kolory, znak, joke]: Wiersz): Brand => ({
  id,
  name,
  country,
  styl,
  napis,
  kolory: kolory.split(' ') as unknown as Brand['kolory'],
  znak,
  joke
})

export const BRAND_LIST: readonly Brand[] = WIERSZE.map(marka)
export const BRANDS: ReadonlyMap<string, Brand> = new Map(BRAND_LIST.map(b => [b.id, b]))

export type Punkt = readonly [number, number]
export interface Kawalek {
  /** Numer koloru marki, od zera */
  kolor: 0 | 1 | 2
  /** Obrys przeciwnie do ruchu wskazówek */
  p: readonly Punkt[]
}

/** Łamana jako osobne prostokąty; każdy sięga pół grubości dalej, więc rogi są pełne */
function kreska(w: number, n: readonly Punkt[]): Punkt[][] {
  return n.slice(1).map((b, i) => {
    const a = n[i]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [dx, dy] = [((b[0] - a[0]) / l) * (w / 2), ((b[1] - a[1]) / l) * (w / 2)]
    const [p, q] = [n.length > 2 ? [a[0] - dx, a[1] - dy] : a, n.length > 2 ? [b[0] + dx, b[1] + dy] : b] as [Punkt, Punkt]
    return [
      [p[0] + dy, p[1] - dx],
      [q[0] + dy, q[1] - dx],
      [q[0] - dy, q[1] + dx],
      [p[0] - dy, p[1] + dx]
    ]
  })
}

const naKole = (x: number, y: number, r: number, i: number, n: number): Punkt => {
  const a = ((i + 0.5) / n) * Math.PI * 2
  return [x + Math.cos(a) * r, y + Math.sin(a) * r]
}

const gotowe = new Map<string, readonly Kawalek[]>()

/** Znak marki jako wielokąty. Jeden zapis służy koszulce, szyldowi i przyciskowi w butiku, więc wszędzie jest taki sam. */
export function znakMarki(znak: string): readonly Kawalek[] {
  let jest = gotowe.get(znak)
  if (jest) return jest
  jest = znak.split(';').flatMap((kawalek): Kawalek[] => {
    const [co, ...reszta] = kawalek.split(' ')
    const liczby = reszta.map(Number)
    const kolor = (Number(co![1]) - 1) as 0 | 1 | 2
    const pary = (od: number): Punkt[] =>
      Array.from({length: (liczby.length - od) / 2}, (_, i): Punkt => [liczby[od + i * 2]!, liczby[od + i * 2 + 1]!])
    if (co![0] === 'l') return kreska(liczby[0]!, pary(1)).map(p => ({kolor, p}))
    if (co![0] === 'p') {
      const p = pary(0)
      const pole = p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * a[1], 0)
      return [{kolor, p: pole < 0 ? p.toReversed() : p}]
    }
    const [x, y, r, gruba] = liczby as [number, number, number, number]
    const n = r < 1.6 ? 6 : r < 4 ? 8 : 12
    if (co![0] === 'o') return [{kolor, p: Array.from({length: n}, (_, i) => naKole(x, y, r, i, n))}]
    return Array.from({length: n}, (_, i) => ({
      kolor,
      p: [naKole(x, y, r - gruba, i, n), naKole(x, y, r, i, n), naKole(x, y, r, i + 1, n), naKole(x, y, r - gruba, i + 1, n)]
    }))
  })
  gotowe.set(znak, jest)
  return jest
}
