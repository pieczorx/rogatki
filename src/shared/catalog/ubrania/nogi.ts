import type {Wiersz} from './wiersz.ts'

export const NOGI: readonly Wiersz[] = [
  ['jeansy', 'Dżinsy', 'jeansy', '', 'jeans blekit zloto', 30, 'cwsOV', 'Dziury dopłacamy osobno.'],
  // Gacie: od tego zaczyna się cywilizacja
  ['gacie-biale', 'Gacie białe, prawie', 'gacie', '', 'bialy bialy szary', 3, 'cwiV', 'Pierwszy krok w stronę cywilizacji.'],
  [
    'gacie-serca',
    'Bokserki w serduszka',
    'gacie',
    'gatka',
    'bialy czerwien czerwien',
    12,
    'ci',
    'Najgorszy moment, żeby pękły spodnie.',
    {print: 'serca'}
  ],
  [
    'gacie-kratka',
    'Bokserki listonosza',
    'gacie',
    '',
    'niebieski bialy czerwien',
    5,
    'cwbV',
    'Polecone do rąk własnych.',
    {print: 'krata'}
  ],
  [
    'gacie-kalafior',
    'Bokserki z gumką na pokaz',
    'gacie',
    'kalafior',
    'bialy trawa czarny',
    90,
    'is',
    'Kalafior wystaje dokładnie na dwa centymetry.',
    {print: 'napis'}
  ],
  [
    'gacie-baltic',
    'Slipy na czternaście stopni',
    'gacie',
    'baltic',
    'turkus bialy zolty',
    25,
    'ci',
    'Po wejściu do wody robią się o numer mniejsze.',
    {print: 'fale'}
  ],
  ['gacie-sekret', 'Majtki z sekretem w szwie', 'gacie', 'sekret', 'roz bordo bialy', 130, 'i', 'Sekret: szew drapie.', {print: 'serca'}],
  [
    'gacie-dziadek',
    'Kalesony po dziadku',
    'gacie',
    'kalson',
    'krem szary braz',
    8,
    'cw',
    'Dziadek mówił na nie „strategiczne”.',
    {warm: 0.3}
  ],
  ['gacie-kwiat', 'Galoty w łączkę', 'gacie', '', 'mieta roz zolty', 6, 'cwi', 'Kwitną raz do roku, w praniu.', {print: 'kwiaty'}],
  [
    'gacie-zlote',
    'Gacie na specjalną okazję',
    'gacie',
    'kabanos',
    'zloto czarny zloto',
    2400,
    'il',
    'Okazja jeszcze nie nadeszła.',
    {print: 'cekiny', level: 6}
  ],
  [
    'gacie-kaczki',
    'Bokserki w grochy szczęścia',
    'gacie',
    'gatka',
    'zolty niebieski pomarancz',
    14,
    'ci',
    'Zakładane na egzaminy od 2003 roku.',
    {print: 'kropki'}
  ],

  // Dżinsy
  ['jeans-komis', 'Dżinsy po kimś wyższym', 'jeansy', '', 'jeans jeansc bialy', 9, 'cwV', 'Podwinięte dwa razy leżą jak ulał.'],
  [
    'jeans-dziurawe',
    'Dżinsy uczciwie przetarte',
    'jeansy',
    '',
    'jeansj jeans bialy',
    7,
    'cwV',
    'Dziury zrobiła praca, a nie projektant.',
    {print: 'dziury'}
  ],
  [
    'jeans-laty',
    'Dżinsy z łatą na łacie',
    'jeansy',
    '',
    'jeans czerwien zielen',
    11,
    'cwV',
    'Pod łatami nie ma już spodni.',
    {print: 'laty'}
  ],
  [
    'jeans-stary',
    'Dżinsy starsze od bloku',
    'jeansy',
    'bigstary',
    'jeansc jeans czerwien',
    70,
    'sO',
    'Pamiętają, jak tu jeszcze rosły ziemniaki.'
  ],
  ['jeans-lewys', 'Dżinsy z dwiema lewymi', 'jeansy', 'lewys', 'jeans jeansc zloto', 240, 'sO', 'Prawa nogawka czuje się niedoceniona.'],
  ['jeans-dizel', 'Dżinsy wysokoprężne', 'jeansy', 'dizel', 'granat czerwien srebro', 380, 'sO', 'Rano trzeba je chwilę pogrzać.'],
  [
    'jeans-dziur',
    'Dżinsy głównie z powietrza',
    'jeansy',
    'dziur',
    'jeansj bialy czarny',
    6900,
    'lD',
    'Materiału jest za czterdzieści złotych.',
    {print: 'dziury', level: 10}
  ],
  ['jeans-czarne', 'Czarne rurki basisty', 'jeansy', 'was', 'czarny czarny srebro', 120, 'sb', 'Zakłada się je w pozycji leżącej.'],
  ['jeans-biale', 'Białe dżinsy odważnego', 'jeansy', 'zaraz', 'bialy bialy szary', 130, 's', 'Pierwsza ławka w parku kończy zabawę.'],
  [
    'jeans-marmurek',
    'Marmurki z targu 1991',
    'jeansy',
    'wujas',
    'jeansj bialy jeans',
    24,
    'cwb',
    'Prane razem z kamieniami i nadzieją.',
    {print: 'plamy'}
  ],
  [
    'jeans-dezygzak',
    'Dżinsy malowane po omacku',
    'jeansy',
    'dezygzak',
    'jeans fuksja zolty',
    290,
    's',
    'Artysta miał zamknięte oczy, klient otwarty portfel.',
    {print: 'kwiaty'}
  ],
  [
    'jeans-rogatka',
    'Dżinsy z odblaskiem na przejazd',
    'jeansy',
    'rogatka',
    'jeansc czerwien bialy',
    85,
    'sO',
    'Widać je z lokomotywy, a to się liczy.',
    {print: 'pas'}
  ],

  // Dresy
  [
    'dres-szary',
    'Dres domowy, wyjściowy',
    'dres',
    '',
    'szary grafit bialy',
    10,
    'cwbV',
    'Wyjście liczy się do śmietnika i z powrotem.',
    {warm: 0.15}
  ],
  [
    'dres-abibas',
    'Dres z czterema szlabanami',
    'dres',
    'abibas',
    'granat bialy czerwien',
    140,
    'pSb',
    'Czwarty pasek to gwarancja oryginalności.',
    {print: 'lampas4', warm: 0.15}
  ],
  [
    'dres-abibas-cz',
    'Dres galowy',
    'dres',
    'abibas',
    'czarny bialy czerwien',
    145,
    'pSbO',
    'Na komunię, pogrzeb i rozprawę.',
    {print: 'lampas4', warm: 0.15}
  ],
  [
    'dres-majki',
    'Dres do biegania po bułki',
    'dres',
    'majki',
    'grafit pomarancz bialy',
    150,
    'pS',
    'Tempo zależy od tego, czy zostały kajzerki.',
    {print: 'znak', warm: 0.15}
  ],
  [
    'dres-pumba',
    'Dres do rycia',
    'dres',
    'pumba',
    'braz roz bialy',
    125,
    'pS',
    'Kolana wzmocnione, żołędzie w kieszeni.',
    {print: 'znak', warm: 0.15}
  ],
  [
    'dres-kapa',
    'Dres z tapczanu',
    'dres',
    'kapa',
    'czerwien bialy granat',
    130,
    'pb',
    'Rozkłada się na dwie osoby.',
    {print: 'lampas', warm: 0.15}
  ],
  [
    'dres-komunia',
    'Dres komunijny',
    'dres',
    'abibas',
    'bialy zloto zloto',
    180,
    'pbg',
    'Zegarek i rower w osobnych pudełkach.',
    {print: 'lampas4', warm: 0.15}
  ],
  [
    'dres-ortalion',
    'Ortalion szeleszczący',
    'dres',
    'wujas',
    'fiolet turkus zolty',
    29,
    'cwb',
    'Słychać go z klatki obok.',
    {print: 'skos', wet: 0.3}
  ],
  [
    'dres-audimam',
    'Dres z podgrzewanym siedzeniem',
    'dres',
    'audimam',
    'oliwka zolty czerwien',
    110,
    'p',
    'Parkuje na dwóch miejscach.',
    {print: 'znak', warm: 0.2}
  ],
  [
    'dres-guczi',
    'Dres niemowlaka milionera',
    'dres',
    'guczi',
    'zielen czerwien krem',
    7400,
    'lD',
    'Pieluchę dolicza się osobno.',
    {print: 'lampas', level: 10, warm: 0.15}
  ],
  [
    'dres-panterka',
    'Dres królowej parkingu',
    'dres',
    'imieniny',
    'musztarda czarny fuksja',
    48,
    'cb',
    'Zostawia za sobą perfumy i ślady opon.',
    {print: 'panterka', warm: 0.15}
  ],

  [
    'dres-linijka',
    'Dres co do milimetra',
    'dres',
    'linijka',
    'pomarancz czarny czerwien',
    98,
    'pSb',
    'Nogawki zgodne z normą i rysunkiem.',
    {print: 'lampas', warm: 0.15}
  ],

  // Bojówki
  ['bojo-khaki', 'Bojówki z demobilu', 'bojowki', '', 'khaki oliwka braz', 22, 'cwmb', 'W bocznej kieszeni jest jeszcze suchar.'],
  [
    'bojo-moro',
    'Bojówki moro na działkę',
    'bojowki',
    'dywersja',
    'oliwka khaki czarny',
    55,
    'mb',
    'Szwagier stoi obok i woła, gdzie jesteś.',
    {print: 'moro'}
  ],
  [
    'bojo-arktyka',
    'Bojówki zimowe na odwilż',
    'bojowki',
    'dywersja',
    'bialy szary grafit',
    75,
    'm',
    'Kamuflaż działa trzy dni w roku.',
    {print: 'moro', warm: 0.25}
  ],
  [
    'bojo-miejskie',
    'Bojówki na wojnę o miejsce',
    'bojowki',
    'bajpas',
    'grafit czarny szary',
    360,
    'ma',
    'Dyskonty, sobota, dziesiąta rano.',
    {print: 'moro', level: 3}
  ],
  [
    'bojo-monter',
    'Spodnie montera',
    'bojowki',
    'szlabanex',
    'granat pomarancz srebro',
    42,
    'cmO',
    'Klucz trzynastka zawsze w innej kieszeni.',
    {print: 'odblask'}
  ],
  [
    'bojo-safari',
    'Spodnie na safari po działce',
    'bojowki',
    'weldskok',
    'piasek braz oliwka',
    115,
    'T',
    'Krety zachowują bezpieczną odległość.',
    {biome: 'sawanna'}
  ],
  [
    'bojo-pagorek',
    'Spodnie z odpinaną nogawką',
    'bojowki',
    'pagorek',
    'szary pomarancz czarny',
    135,
    'pS',
    'Lewa nogawka zaginęła w Bieszczadach.'
  ],
  [
    'bojo-keczupa',
    'Spodnie za dychę z działu gór',
    'bojowki',
    'keczupa',
    'zielen czerwien zolty',
    32,
    'pcS',
    'Plama pojawia się w dniu zakupu.'
  ],

  // Eleganckie
  ['ele-komis', 'Spodnie na kant z komisu', 'eleganckie', '', 'grafit grafit szary', 12, 'cwgV', 'Kant jest. Równy bywa.'],
  [
    'ele-byczom',
    'Spodnie weselne z zapasem',
    'eleganckie',
    'byczom',
    'niebieski niebieski czarny',
    190,
    'gO',
    'Zapas znika między rosołem a schabowym.'
  ],
  ['ele-odrula', 'Spodnie od garnituru znad Odry', 'eleganckie', 'odrula', 'grafit czarny krem', 230, 'g', 'Nogawki meandrują.'],
  [
    'ele-krata',
    'Spodnie w kratę kelnera',
    'eleganckie',
    'kiosque',
    'czarny bialy szary',
    85,
    'gO',
    'Rachunek osobno czy razem?',
    {print: 'krata'}
  ],
  [
    'ele-sztruks',
    'Sztruksy wiecznego doktoranta',
    'eleganckie',
    'spacer',
    'koniak braz krem',
    34,
    'cwg',
    'Szeleszczą przypisami.',
    {print: 'prazki', warm: 0.2}
  ],
  ['ele-armatni', 'Spodnie o dużym kalibrze', 'eleganckie', 'armatni', 'grafit srebro srebro', 4600, 'gD', 'Kant tnie papier.', {level: 9}],
  [
    'ele-zegna',
    'Spodnie smokingowe z lampasem',
    'eleganckie',
    'zegna',
    'czarny grafit czarny',
    5900,
    'gD',
    'Do tańca i do cichego wyjścia.',
    {print: 'lampas', level: 10}
  ],
  [
    'ele-konduktor',
    'Spodnie konduktora',
    'eleganckie',
    'pkpapucie',
    'granat zolty zolty',
    65,
    'cOd',
    'Wyprasowane parą z parowozu.',
    {print: 'lampas'}
  ],
  [
    'ele-biale',
    'Białe spodnie kapitana rowerka wodnego',
    'eleganckie',
    'baltman',
    'bialy zloto granat',
    310,
    'gu',
    'Rejs trwał godzinę, opowieść trwa do dziś.'
  ],
  [
    'ele-bosy',
    'Spodnie do kostek i do bosych stóp',
    'eleganckie',
    'hugobosy',
    'granat czarny losos',
    3200,
    'gD',
    'Skarpety rozeszły się przed kolekcją.',
    {level: 8}
  ],
  [
    'ele-materiel',
    'Spodnie, które się nie gniotą na weselu',
    'eleganckie',
    'materiel',
    'bordo piasek czarny',
    270,
    'g',
    'Teściowa sprawdziła kant kciukiem.'
  ],

  // Dzwony
  [
    'dzwony-hipis',
    'Dzwony po cioci hipisce',
    'dzwony',
    '',
    'musztarda braz pomarancz',
    17,
    'cwb',
    'Biją na pełną godzinę.',
    {print: 'kwiaty'}
  ],
  [
    'dzwony-jeans',
    'Dzwony na wiatr',
    'dzwony',
    'bigstary',
    'jeans jeansj zloto',
    95,
    's',
    'Przy silnym wietrze zmieniają kierunek marszu.'
  ],
  [
    'dzwony-disco',
    'Dzwony z kuli dyskotekowej',
    'dzwony',
    'wersalka',
    'srebro fuksja zloto',
    3900,
    'lDd',
    'Parkiet sam się odsuwa.',
    {print: 'cekiny', level: 8}
  ],
  [
    'dzwony-fala',
    'Dzwony w fale na trzeźwo',
    'dzwony',
    'dezygzak',
    'pomarancz fiolet zolty',
    185,
    'sd',
    'Falują, nawet gdy się stoi.',
    {print: 'fale'}
  ],
  ['dzwony-biale', 'Dzwony chórzysty', 'dzwony', 'kiosque', 'bialy niebieski zloto', 105, 'du', 'Drugi głos ma szerszą nogawkę.'],

  // Szorty
  [
    'szorty-plaza',
    'Szorty z wyprzedaży nad morzem',
    'szorty',
    '',
    'turkus bialy zolty',
    8,
    'cwbV',
    'Morza nie widziały, ale słyszały.',
    {print: 'fale'}
  ],
  ['szorty-tata', 'Szorty taty grillującego', 'szorty', 'tatus', 'khaki braz oliwka', 28, 'csO', 'Zapach węgla utrwalony termicznie.'],
  [
    'szorty-pilkarz',
    'Spodenki czwartej ligi',
    'szorty',
    'umbrela',
    'bialy czarny blekit',
    45,
    'pSb',
    'Rzut karny trafił w parasol.',
    {print: 'znak'}
  ],
  [
    'szorty-kosz',
    'Spodenki do kosza na śmieci',
    'szorty',
    'bogdan',
    'czerwien czarny bialy',
    75,
    'pS',
    'Rzut z trzeciego piętra za trzy punkty.',
    {print: 'napis:23,5'}
  ],
  [
    'szorty-hawaje',
    'Szorty w hibiskusy',
    'szorty',
    'bulabong',
    'fuksja zolty trawa',
    66,
    'pT',
    'Fala była, ale w pralce.',
    {print: 'kwiaty', biome: 'tropiki'}
  ],
  [
    'szorty-jeans',
    'Szorty obcięte nożyczkami',
    'szorty',
    '',
    'jeansj jeans bialy',
    4,
    'cwV',
    'Druga nogawka ucięta z pamięci.',
    {print: 'dziury'}
  ],
  [
    'szorty-siedmio',
    'Spodenki do siedmiu sportów',
    'szorty',
    'siedmioboj',
    'niebieski zolty bialy',
    36,
    'pS',
    'Ósmy sport to szukanie parkingu.',
    {print: 'lampas'}
  ],
  [
    'szorty-bakel',
    'Spodenki, które robią bąka',
    'szorty',
    'bakel',
    'zolty czarny szary',
    58,
    'pS',
    'Kręcą się wokół własnej osi i sędziego.',
    {print: 'paski'}
  ],
  [
    'szorty-luj',
    'Szorty na jacht z widokiem na jacht',
    'szorty',
    'luj',
    'czekolada zloto krem',
    9400,
    'l',
    'Drugi jacht jest większy i to boli.',
    {print: 'romby', level: 11}
  ],

  // Spódniczki i spódnice
  [
    'mini-krata',
    'Spódniczka w kratę z piątej ce',
    'spodniczka',
    '',
    'czerwien czarny bialy',
    18,
    'cwb',
    'Dzwonek zadzwonił dwadzieścia lat temu.',
    {print: 'krata'}
  ],
  [
    'mini-jeans',
    'Mini dżinsowa z autobusu nocnego',
    'spodniczka',
    'zaraz',
    'jeans jeansc zloto',
    85,
    's',
    'Zaraz będzie na miejscu, już jedzie.'
  ],
  [
    'mini-rozowa',
    'Tiulówka na poważne zebranie',
    'spodniczka',
    'wersalka',
    'roz bialy zloto',
    2700,
    'uD',
    'Protokół podpisany piruetem.',
    {level: 7}
  ],
  [
    'mini-tenis',
    'Spódniczka tenisowa bez rakiety',
    'spodniczka',
    'lakosc',
    'bialy zielen zielen',
    165,
    'pS',
    'Gem, set i kawa.',
    {print: 'pas'}
  ],
  [
    'mini-panterka',
    'Mini w panterkę na dansing',
    'spodniczka',
    'imieniny',
    'musztarda czarny czerwien',
    32,
    'cb',
    'Poluje na wolny stolik.',
    {print: 'panterka'}
  ],
  [
    'mini-cekin',
    'Spódniczka jak kula nad parkietem',
    'spodniczka',
    'zgadnij',
    'fuksja srebro bialy',
    175,
    'su',
    'Odbija światło i zaloty.',
    {print: 'cekiny'}
  ],
  [
    'spod-grochy',
    'Spódnica w grochy na dancing w remizie',
    'spodnica',
    '',
    'czerwien bialy bialy',
    21,
    'cwbuV',
    'Straż pożarna klaszcze.',
    {print: 'kropki'}
  ],
  [
    'spod-ludowa',
    'Spódnica łowicka',
    'spodnica',
    'zakopianex',
    'czerwien zielen zolty',
    160,
    'uT',
    'Pasy jak na przejeździe, tylko ładniejsze.',
    {print: 'prazki', biome: 'laki'}
  ],
  ['spod-olowkowa', 'Spódnica ołówkowa z gumką', 'spodnica', 'kiosque', 'grafit czarny bialy', 120, 'gu', 'Gumka jest na końcu ołówka.'],
  ['spod-plisy', 'Spódnica z tysiąca plis i jednej', 'spodnica', 'manko', 'mieta zielen bialy', 210, 'us', 'Tę jedną trzeba prasować.'],
  [
    'spod-mari',
    'Spódnica w wielkie maki z kartonu',
    'spodnica',
    'marimleko',
    'bialy czerwien granat',
    260,
    'us',
    'Po otwarciu przechowywać w lodówce.',
    {print: 'kwiaty'}
  ],
  ['spod-kilt', 'Kilt z domu kultury', 'spodnica', 'spacer', 'zielen granat czerwien', 145, 'dg', 'Wieje. To tradycja.', {print: 'krata'}],
  [
    'spod-tynki',
    'Spódnica do samej ziemi i pod nią',
    'spodnica',
    'tynki',
    'czerwien bordo zloto',
    13500,
    'lu',
    'Zbiera komplementy i liście z chodnika.',
    {level: 12}
  ],
  [
    'spod-lawenda',
    'Spódnica zbieraczki lawendy',
    'spodnica',
    'melisa',
    'lila fiolet trawa',
    98,
    'T',
    'Pszczoły traktują ją jak lądowisko.',
    {print: 'kwiaty', biome: 'lawenda'}
  ],

  // Leginsy
  ['legi-czarne', 'Leginsy uniwersalne', 'leginsy', '', 'czarny czarny szary', 11, 'cwbsV', 'Spodnie, piżama i strój wieczorowy.'],
  [
    'legi-galaktyka',
    'Leginsy w galaktykę',
    'leginsy',
    'temu',
    'granat fuksja turkus',
    23,
    'cb',
    'Jadą osiem lat świetlnych, plus cło.',
    {print: 'gwiazdki'}
  ],
  [
    'legi-cytryna',
    'Leginsy kwaśne od ceny',
    'leginsy',
    'cytryna',
    'zolty trawa bialy',
    420,
    'pS',
    'Pośladki ma gratis, resztę trzeba wyrobić.',
    {print: 'znak'}
  ],
  [
    'legi-zebra',
    'Leginsy na zebrze',
    'leginsy',
    'imieniny',
    'bialy czarny czarny',
    27,
    'cb',
    'Mają pierwszeństwo na pasach.',
    {print: 'zebra'}
  ],
  [
    'legi-kolarz',
    'Spodnie kolarza niedzielnego',
    'leginsy',
    'siedmioboj',
    'czarny neon srebro',
    68,
    'pS',
    'Pielucha w środku ma trzy atesty.',
    {print: 'lampas'}
  ],
  [
    'legi-holo',
    'Leginsy z płyty kompaktowej',
    'leginsy',
    'zgadnij',
    'srebro lila mieta',
    190,
    'sa',
    'Przeskakują na trzecim utworze.',
    {print: 'holo'}
  ],
  [
    'legi-termo',
    'Leginsy termiczne pod wszystko',
    'leginsy',
    'kocykler',
    'grafit czerwien szary',
    210,
    'pS',
    'Pod spodniami, pod dresem, pod presją.',
    {warm: 0.4}
  ],
  [
    'legi-panter',
    'Leginsy w panterkę po przejściach',
    'leginsy',
    '',
    'musztarda czarny braz',
    9,
    'cwbV',
    'Pantera prosi, żeby o tym nie mówić.',
    {print: 'panterka'}
  ]
]
