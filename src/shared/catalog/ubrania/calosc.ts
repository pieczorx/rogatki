import type {Wiersz} from './wiersz.ts'

export const CALOSC: readonly Wiersz[] = [
  // Skóry: dla przywiązanych do epoki
  [
    'skora-zebra',
    'Skóra w paski z promocji',
    'skora',
    'ugh',
    'bialy czarny krem',
    16,
    'cV',
    'Zebra była na przejściu. Podobno na czerwonym.',
    {print: 'zebra', warm: 0.3}
  ],
  [
    'skora-pantera',
    'Skóra wodza osiedla',
    'skora',
    'ugh',
    'musztarda czarny krem',
    29,
    'cVd',
    'Do kompletu maczuga i miejsce parkingowe.',
    {print: 'panterka', warm: 0.35}
  ],
  [
    'skora-lux',
    'Skóra mamuta, wersja limitowana',
    'skora',
    'pradziada',
    'czekolada zloto krem',
    48000,
    'l',
    'Dziesięć tysięcy lat gwarancji już minęło.',
    {level: 17, warm: 0.6}
  ],

  // Sukienki
  [
    'suk-zapinka',
    'Podomka sąsiadki z parteru',
    'sukienka',
    '',
    'blekit roz bialy',
    10,
    'cwV',
    'Widzi wszystko. Wie jeszcze więcej.',
    {print: 'kwiaty'}
  ],
  [
    'suk-letnia',
    'Sukienka na truskawki',
    'sukienka',
    '',
    'bialy czerwien trawa',
    24,
    'cwbuV',
    'Plam nie widać, bo cała jest w plamy.',
    {print: 'kropki'}
  ],
  [
    'suk-pepko',
    'Sukienka z wieszaka przy kasie',
    'sukienka',
    'pepko',
    'losos bialy fuksja',
    35,
    'cs',
    'Weszła do koszyka razem z doniczką.',
    {print: 'serca'}
  ],
  ['suk-zaraz', 'Sukienka „Zaraz wychodzę”', 'sukienka', 'zaraz', 'czarny bialy srebro', 160, 'su', 'Minęły dwie godziny. Zaraz.'],
  [
    'suk-kratka',
    'Sukienka w obrus z pizzerii',
    'sukienka',
    'hahmm',
    'czerwien bialy bialy',
    95,
    'sO',
    'Nie siadać obok sosu.',
    {print: 'krata'}
  ],
  [
    'suk-zygzak',
    'Sukienka narysowana bez linijki',
    'sukienka',
    'dezygzak',
    'fuksja turkus zolty',
    330,
    'su',
    'Po obrocie robi się z niej film.',
    {print: 'fale'}
  ],
  [
    'suk-retro',
    'Sukienka z dansingu w Ciechocinku',
    'sukienka',
    'imieniny',
    'fiolet zloto czarny',
    140,
    'uO',
    'Zna krok do przodu i dwa turnusy wstecz.',
    {print: 'cekiny'}
  ],
  [
    'suk-mari',
    'Sukienka w maki po dwóch stronach',
    'sukienka',
    'marimleko',
    'bialy granat czerwien',
    380,
    'us',
    'Wielkie maki, małe kieszenie, wspaniała cena.',
    {print: 'kwiaty'}
  ],
  [
    'suk-iwonka',
    'Mała czarna Iwonki',
    'sukienka',
    'iwonka',
    'czarny zloto zloto',
    8600,
    'luD',
    'Iwonka mówi, że pasuje. Iwonka się zna.',
    {level: 11}
  ],
  [
    'suk-kanal',
    'Mała czarna z włazem',
    'sukienka',
    'kanal',
    'czarny bialy zloto',
    31000,
    'l',
    'Pachnie piątką. Czwórką i pół.',
    {print: 'pas', level: 15}
  ],
  [
    'suk-kabanos',
    'Sukienka z wędzarni w Mediolanie',
    'sukienka',
    'kabanos',
    'bordo czarny zloto',
    17800,
    'lu',
    'Koronka robiona na gorąco.',
    {print: 'romby', level: 13}
  ],
  [
    'suk-ludowa',
    'Sukienka na dożynki',
    'sukienka',
    '',
    'krem czerwien zielen',
    55,
    'uT',
    'Wianek dowożą kombajnem.',
    {print: 'haft', biome: 'laki'}
  ],
  [
    'suk-kimono',
    'Kimono z wyprzedaży kwitnącej wiśni',
    'sukienka',
    'uniklo',
    'roz bordo bialy',
    290,
    'Td',
    'Pas wiąże się czterdzieści minut albo wcale.',
    {print: 'kwiaty', biome: 'sakura'}
  ],
  [
    'suk-moskito',
    'Sukienka, która bzyczy',
    'sukienka',
    'moskito',
    'czarny zolty czerwien',
    6200,
    'aD',
    'Siada tam, gdzie nikt jej nie zapraszał.',
    {print: 'paski', level: 10}
  ],

  [
    'suk-marchwa',
    'Kaftan dobry na wzrok',
    'sukienka',
    'marchwa',
    'pomarancz trawa krem',
    310,
    'uT',
    'Zając prosił o taki sam, tylko z uszami.',
    {print: 'haft', biome: 'pustynia'}
  ],

  // Suknie
  [
    'sukn-studniowka',
    'Suknia studniówkowa po trzech siostrach',
    'suknia',
    '',
    'niebieski srebro bialy',
    48,
    'cwu',
    'Polonez zna na pamięć.',
    {print: 'cekiny'}
  ],
  [
    'sukn-druhna',
    'Suknia druhny, kolor do ustalenia',
    'suknia',
    'manko',
    'mieta bialy zloto',
    420,
    'u',
    'Ustalano go od marca. Wyszło jak zawsze.'
  ],
  [
    'sukn-slubna',
    'Suknia ślubna z trenem ekspresowym',
    'suknia',
    'sekret',
    'bialy bialy srebro',
    3600,
    'u',
    'Tren odjeżdża z peronu drugiego.',
    {level: 8}
  ],
  [
    'sukn-beza',
    'Suknia ślubna „Beza”',
    'suknia',
    'wittkuchen',
    'krem bialy roz',
    5400,
    'u',
    'W drzwiach kościoła potrzebny jest pilot.',
    {level: 9}
  ],
  [
    'sukn-czerwona',
    'Suknia na czerwony dywan z marketu',
    'suknia',
    'tynki',
    'czerwien czerwien bialy',
    38500,
    'luD',
    'Dywan był w promocji, suknia nie.',
    {level: 16}
  ],
  [
    'sukn-bal',
    'Suknia balowa z zapasem falban',
    'suknia',
    'wersalka',
    'fiolet zloto lila',
    46000,
    'luD',
    'Siada na trzech krzesłach naraz.',
    {print: 'romby', level: 17}
  ],
  [
    'sukn-syrena',
    'Suknia syrena bez trybu cichego',
    'suknia',
    'plajta',
    'turkus srebro bialy',
    54000,
    'lu',
    'Policja też się ogląda.',
    {print: 'cekiny', level: 18}
  ],
  [
    'sukn-gwizd',
    'Suknia na odjazd ekspresu',
    'suknia',
    'gwizdzansi',
    'srebro granat czerwien',
    72000,
    'l',
    'Drzwi się zamykają, a suknia jeszcze wsiada.',
    {print: 'gwiazdki', level: 18}
  ],
  [
    'sukn-kermes',
    'Suknia odpustowa haute couture',
    'suknia',
    'kermes',
    'pomarancz czekolada zloto',
    128000,
    'l',
    'Piernikowe serce szyte ręcznie.',
    {print: 'serca', level: 20}
  ],
  [
    'sukn-kanal',
    'Suknia „Kanał Główny”',
    'suknia',
    'kanal',
    'czarny bialy zloto',
    240000,
    'l',
    'Spływa po schodach zgodnie z projektem.',
    {print: 'romby', level: 22}
  ],
  [
    'sukn-luj',
    'Suknia powitalna dla ambasadorów',
    'suknia',
    'luj',
    'zloto czekolada krem',
    390000,
    'l',
    'Kłania się sama. Ambasador też.',
    {print: 'cekiny', level: 24}
  ],
  [
    'sukn-swarz',
    'Suknia z żyrandola',
    'suknia',
    'swarzedzki',
    'srebro blekit bialy',
    650000,
    'l',
    'Dzwoni przy każdym kroku i świeci po ciemku.',
    {print: 'holo', level: 25}
  ],

  // Kombinezony i ogrodniczki
  [
    'komb-mechanik',
    'Kombinezon z warsztatu',
    'kombinezon',
    'dizel',
    'granat czerwien srebro',
    45,
    'cmO',
    'Stuka coś z przodu. Zawsze coś stuka.',
    {print: 'znak', warm: 0.15}
  ],
  [
    'komb-pomaranczowy',
    'Kombinezon torowca',
    'kombinezon',
    'szlabanex',
    'pomarancz srebro neon',
    49,
    'cmO',
    'Przerwa trwa od rozjazdu do rozjazdu.',
    {print: 'odblask', warm: 0.2, wet: 0.2}
  ],
  [
    'komb-narciarz',
    'Kombinezon narciarski z 1987',
    'kombinezon',
    'wujas',
    'fuksja turkus zolty',
    38,
    'cwbp',
    'Widać go z sąsiedniego stoku i z orbity.',
    {print: 'skos', warm: 0.7, wet: 0.5}
  ],
  [
    'komb-kosmos',
    'Kombinezon kosmonauty amatora',
    'kombinezon',
    'foli',
    'bialy srebro czerwien',
    560,
    'da',
    'Start odwołany z powodu wiatru i mamy.',
    {print: 'pas', level: 3, warm: 0.7, wet: 0.8}
  ],
  [
    'komb-wyscig',
    'Kombinezon rajdowca z rynku',
    'kombinezon',
    'audimam',
    'czerwien bialy czarny',
    260,
    'pd',
    'Sponsor: myjnia u Zbyszka.',
    {print: 'lampas,napis:MYJNIA'}
  ],
  [
    'komb-elegancki',
    'Kombinezon na bankiet bez toalety',
    'kombinezon',
    'manko',
    'zielen zloto czarny',
    480,
    'u',
    'Decyzje podejmuje się rano.'
  ],
  [
    'ogr-maszynista',
    'Ogrodniczki maszynisty',
    'ogrodniczki',
    'szlabanex',
    'jeans czerwien bialy',
    33,
    'cwOdV',
    'Szelki wytrzymują do dwustu na godzinę.',
    {warm: 0.1}
  ],
  ['ogr-farmer', 'Ogrodniczki po żniwach', 'ogrodniczki', '', 'jeansj zielen krem', 19, 'cwVT', 'W kieszeni słoma i plan na przyszły rok.'],
  [
    'ogr-dzieciece',
    'Ogrodniczki z misiem, rozmiar dorosły',
    'ogrodniczki',
    'polbear',
    'musztarda braz krem',
    105,
    's',
    'Miś na przedzie kończy się w połowie.',
    {print: 'znak'}
  ],
  [
    'ogr-malarz',
    'Ogrodniczki malarza po godzinach',
    'ogrodniczki',
    'tynki',
    'bialy czerwien niebieski',
    2800,
    'aD',
    'Plamy podpisane i ubezpieczone.',
    {print: 'plamy', level: 7}
  ],

  // Do spania i po spaniu
  [
    'piz-paski',
    'Piżama w paski pana z sanatorium',
    'pizama',
    '',
    'blekit bialy granat',
    14,
    'cwiV',
    'Cisza nocna od dwudziestej drugiej.',
    {print: 'prazki', warm: 0.15}
  ],
  [
    'piz-kaczki',
    'Piżama w serca na zdalne',
    'pizama',
    'gatka',
    'roz czerwien bialy',
    45,
    'is',
    'Kamera wyłączona z przyczyn technicznych.',
    {print: 'serca', warm: 0.15}
  ],
  [
    'piz-flanela',
    'Piżama z flaneli i odmowy',
    'pizama',
    'halupa',
    'czerwien czarny krem',
    65,
    'is',
    'Jeszcze pięć minut, potem jeszcze pięć.',
    {print: 'krata', warm: 0.25}
  ],
  [
    'piz-jedwab',
    'Piżama jedwabna do bankowości',
    'pizama',
    'kermes',
    'granat zloto krem',
    6700,
    'ilD',
    'Przelewy śnią się w euro.',
    {print: 'gwiazdki', level: 10}
  ],
  [
    'piz-kalson',
    'Piżama, która patrzy',
    'pizama',
    'kalson',
    'bialy czerwien czarny',
    520,
    'ia',
    'Śpi z otwartymi oczami.',
    {print: 'znak', level: 3}
  ],
  [
    'szla-frotte',
    'Szlafrok frotte z hotelu, wypożyczony',
    'szlafrok',
    '',
    'bialy szary niebieski',
    20,
    'cwi',
    'Hotel jeszcze się nie zorientował.',
    {warm: 0.3}
  ],
  [
    'szla-babcia',
    'Podomka watowana na grubo',
    'szlafrok',
    '',
    'roz fuksja bialy',
    18,
    'cwV',
    'W kieszeni landrynka, rok nieznany.',
    {print: 'kwiaty', warm: 0.4}
  ],
  [
    'szla-milioner',
    'Szlafrok milionera przed śniadaniem',
    'szlafrok',
    'wersalka',
    'bordo zloto czarny',
    9900,
    'ilD',
    'Kawa pije się sama.',
    {print: 'romby', level: 11, warm: 0.3}
  ],
  ['szla-sesej', 'Szlafrok czarnego pasa', 'szlafrok', 'sesej', 'bialy czarny czarny', 120, 'pd', 'Pierwszy dan z leżenia.', {warm: 0.2}],
  [
    'szla-krolik',
    'Szlafrok w kratę wujka Zdzicha',
    'szlafrok',
    'wujas',
    'zielen czerwien musztarda',
    40,
    'cwi',
    'Otwiera w nim drzwi i dyskusje.',
    {print: 'krata', warm: 0.3}
  ],

  // Kostiumy
  [
    'kost-dzik',
    'Kostium dzika',
    'kostium',
    'pumba',
    'braz czekolada roz',
    190,
    'dT',
    'Przy śmietniku nie odróżnisz.',
    {print: 'postac:dzik', warm: 0.6}
  ],
  [
    'kost-szlaban',
    'Kostium szlabanu',
    'kostium',
    'rogatka',
    'bialy czerwien czarny',
    240,
    'dO',
    'Unosi rękę dopiero, gdy przejedzie pociąg.',
    {print: 'postac:szlaban', warm: 0.3}
  ],
  [
    'kost-pierog',
    'Kostium pieroga',
    'kostium',
    'rosol',
    'krem krem musztarda',
    165,
    'd',
    'Farsz oddycha.',
    {print: 'postac:pierog', warm: 0.5}
  ],
  [
    'kost-kosciotrup',
    'Kostium kościotrupa z sali biologicznej',
    'kostium',
    'mizernio',
    'czarny bialy bialy',
    95,
    'db',
    'Nie wytrzymał jednego sprawdzianu za dużo.',
    {print: 'postac:kosci', warm: 0.2}
  ],
  [
    'kost-krowa',
    'Kostium krowy z drugiej łaciatej',
    'kostium',
    'marimleko',
    'bialy czarny roz',
    175,
    'dT',
    'Zatrzymuje pociągi samym spojrzeniem.',
    {print: 'postac:krowa', biome: 'laki', warm: 0.5}
  ],
  [
    'kost-pszczola',
    'Kostium pszczoły na nadgodzinach',
    'kostium',
    'moskito',
    'zolty czarny bialy',
    185,
    'd',
    'Miód wypłacany do dziesiątego.',
    {print: 'postac:pszczola', warm: 0.3}
  ],
  [
    'kost-ogorek',
    'Kostium ogórka małosolnego',
    'kostium',
    'kiosque',
    'zielen trawa krem',
    140,
    'db',
    'Trzeci dzień w zalewie.',
    {print: 'postac:ogorek', warm: 0.3}
  ],
  [
    'kost-kura',
    'Kostium kury z wolnego wybiegu',
    'kostium',
    'kury',
    'bialy czerwien pomarancz',
    170,
    'dT',
    'Wybieg kończy się na torach.',
    {print: 'postac:kura', biome: 'laki', warm: 0.6}
  ],
  [
    'kost-rekin',
    'Kostium rekina z Zalewu',
    'kostium',
    'rybok',
    'szary bialy czarny',
    210,
    'dp',
    'Kąpielisko opustoszało w minutę.',
    {print: 'postac:rekin', warm: 0.5, wet: 0.5}
  ],
  [
    'kost-parowoz',
    'Kostium parowozu',
    'kostium',
    'rogatka',
    'czarny czerwien zloto',
    1200,
    'dD',
    'Para leci uszami, gwizdek za dopłatą.',
    {print: 'postac:parowoz', level: 5, warm: 0.5}
  ],
  [
    'kost-kaktus',
    'Kostium kaktusa do przytulania',
    'kostium',
    'panam',
    'trawa zielen fuksja',
    155,
    'dT',
    'Chętnych brak, ale kwitnie.',
    {print: 'postac:kaktus', biome: 'pustynia', warm: 0.3}
  ],
  [
    'kost-zaba',
    'Kostium żaby z płazem',
    'kostium',
    'zapka',
    'trawa krem czarny',
    160,
    'd',
    'Hot dog w płetwie, paragon w pysku.',
    {print: 'postac:zaba', warm: 0.4, wet: 0.4}
  ],
  [
    'kost-zloty',
    'Kostium złotego ziemniaka',
    'kostium',
    'kartoflier',
    'zloto musztarda braz',
    88000,
    'lJ',
    'Bulwa z certyfikatem i ochroną.',
    {print: 'postac:ziemniak', level: 19, warm: 0.4}
  ]
]
