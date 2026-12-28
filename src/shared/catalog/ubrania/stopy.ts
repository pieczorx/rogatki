import type {Wiersz} from './wiersz.ts'

export const STOPY: readonly Wiersz[] = [
  ['trampki', 'Sneakersy', 'sneakersy', '', 'czerwien bialy bordo', 45, 'csBtV', 'Biegną szybciej od rat.'],
  // Skarpety i kapcie
  ['skar-biale', 'Białe skarpety, para niepewna', 'skarpety', '', 'bialy bialy szary', 2, 'cwrV', 'Trzecia do pary mieszka w pralce.'],
  [
    'skar-paski',
    'Skarpety w paski z jarmarku',
    'skarpety',
    '',
    'czerwien bialy zielen',
    5,
    'crbV',
    'Lewa jest prawa, prawa jest krótsza.',
    {print: 'paski', warm: 0.1}
  ],
  [
    'skar-zaba',
    'Skarpety w żabki',
    'skarpety',
    'zapka',
    'trawa bialy czarny',
    12,
    'rs',
    'Kupione z hot dogiem w zestawie.',
    {print: 'kropki'}
  ],
  [
    'skar-ogorki',
    'Skarpety w ogórki kiszone',
    'skarpety',
    'kiosque',
    'zielen trawa krem',
    9,
    'r',
    'Zalewa sięga do kostek.',
    {print: 'kropki'}
  ],
  [
    'skar-welna',
    'Skarpety z owczej urazy',
    'skarpety',
    'zakopianex',
    'krem braz czerwien',
    26,
    'rTc',
    'Owca pamięta każdą nitkę.',
    {print: 'romby', warm: 0.35}
  ],
  [
    'skar-abibas',
    'Skarpety do pół łydki i całej prawdy',
    'skarpety',
    'abibas',
    'bialy czerwien granat',
    19,
    'rpS',
    'Cztery paski widać dopiero po podciągnięciu.',
    {print: 'paski'}
  ],
  [
    'skar-biuro',
    'Skarpety prezesa w grochy',
    'skarpety',
    'lansercik',
    'granat fuksja zolty',
    24,
    'rg',
    'Jedyny bunt w całym garniturze.',
    {print: 'kropki'}
  ],
  [
    'skar-dziurawe',
    'Skarpety z wentylacją',
    'skarpety',
    '',
    'grafit szary losos',
    1,
    'cwrV',
    'Duży palec dziękuje za widok.',
    {print: 'dziury'}
  ],
  [
    'kapc-babcia',
    'Kapcie gościnne',
    'kapcie',
    '',
    'bordo krem braz',
    7,
    'cwbV',
    'Rozmiar jeden, goście różni.',
    {print: 'krata', warm: 0.2}
  ],
  ['kapc-muzeum', 'Kapcie muzealne', 'kapcie', '', 'braz szary krem', 6, 'cbr', 'Parkiet lśni od piętnastu wycieczek.', {warm: 0.1}],
  [
    'kapc-pkp',
    'Kapcie w trasie, opóźnione',
    'kapcie',
    'pkpapucie',
    'granat zolty bialy',
    35,
    'rtB',
    'Lewy przyjedzie za dwadzieścia minut.',
    {print: 'znak', warm: 0.25}
  ],
  ['kapc-dzik', 'Kapcie dziki', 'kapcie', 'pumba', 'braz roz czekolada', 55, 'rtd', 'Ryją dywan od progu.', {print: 'znak', warm: 0.35}],
  [
    'kapc-ciapa',
    'Kapcie „Ciapa” z rozdartej kolekcji',
    'kapcie',
    'balenciapa',
    'czarny szary neon',
    7900,
    'lD',
    'Rozdeptał je zespół trzech projektantów.',
    {print: 'znak', level: 10, warm: 0.2}
  ],

  // Klapki
  [
    'klap-kupota',
    'Kupota klasyczna',
    'klapki',
    'kupota',
    'niebieski bialy zolty',
    25,
    'tbcBV',
    'Basen, balkon, ślub kuzyna.',
    {print: 'znak'}
  ],
  ['klap-kupota-cz', 'Kupota wizytowa', 'klapki', 'kupota', 'czarny bialy zolty', 29, 'tbB', 'Na bogato, bo pastowane.', {print: 'znak'}],
  [
    'klap-pod-prysznic',
    'Klapki pod wspólny prysznic',
    'klapki',
    '',
    'szary granat bialy',
    4,
    'cwtbV',
    'Chronią przed podłogą i wspomnieniami.'
  ],
  [
    'klap-birken',
    'Klapki ortopedyczno-filozoficzne',
    'klapki',
    'birken',
    'koniak krem czekolada',
    210,
    'tB',
    'Pięta w dolinie, stopa w zadumie.',
    {print: 'znak'}
  ],
  [
    'klap-luj',
    'Klapki na basen, do którego się nie wchodzi',
    'klapki',
    'luj',
    'czekolada zloto krem',
    5200,
    'l',
    'Woda jest w cenie, zanurzenie nie.',
    {print: 'znak', level: 9}
  ],
  [
    'klap-futro',
    'Klapki z futerkiem, bo gorąco',
    'klapki',
    'guczi',
    'koniak krem zloto',
    6100,
    'lt',
    'Latem grzeją, zimą nie mają palców.',
    {level: 10}
  ],
  [
    'kska-janusz',
    'Klapki ze skarpetami',
    'klapki-skarpety',
    'januszex',
    'braz bialy bialy',
    34,
    'tcbBOV',
    'Szczyt cywilizacji, wejście od strony deptaka.'
  ],
  [
    'kska-kupota',
    'Kupota w wersji całorocznej',
    'klapki-skarpety',
    'kupota',
    'niebieski bialy zolty',
    39,
    'tbB',
    'Śnieg pada, kupota trwa.',
    {warm: 0.1}
  ],
  [
    'kska-abibas',
    'Zestaw kapitana parkingu',
    'klapki-skarpety',
    'abibas',
    'granat bialy czerwien',
    95,
    'tpS',
    'Parkuje na dwóch miejscach, po jednym na nogę.'
  ],
  [
    'kska-birken',
    'Zestaw turysty, który był wszędzie',
    'klapki-skarpety',
    'birken',
    'koniak szary krem',
    230,
    'tB',
    'Był też tutaj. Zostawił opinię.'
  ],

  // Chodaki z dziurkami, sandały, japonki
  [
    'krok-zielone',
    'Krokiety ogrodowe',
    'kroksy',
    'krokiety',
    'trawa trawa bialy',
    40,
    'tcbBO',
    'Barszcz wycieka dziurkami, godność za nim.'
  ],
  [
    'krok-roz',
    'Krokiety na miasto',
    'kroksy',
    'krokiety',
    'fuksja fuksja zolty',
    85,
    'tB',
    'Każda dziurka na inną przypinkę.',
    {print: 'kropki'}
  ],
  [
    'krok-kucharz',
    'Krokiety szefa kuchni',
    'kroksy',
    'krokiety',
    'bialy bialy czerwien',
    60,
    'tO',
    'Wytrzymują żurek do dziewięćdziesięciu stopni.'
  ],
  [
    'krok-hanter',
    'Krokiety na kałuże i dyplomację',
    'kroksy',
    'hanter',
    'granat bialy czerwien',
    130,
    'tB',
    'Protokół dyplomatyczny milczy z rozpaczy.',
    {wet: 0.2}
  ],
  ['sand-pielgrzym', 'Sandały pielgrzyma', 'sandaly', '', 'braz koniak krem', 13, 'cwtV', 'Zaszły dalej niż właściciel.'],
  ['sand-rzym', 'Sandały na rzymskie wakacje', 'sandaly', 'bitki', 'koniak zloto braz', 90, 'tB', 'Rzemyk do kolana, bilet do Rawy.'],
  ['sand-szkolne', 'Sandały z kolonii', 'sandaly', 'tata', 'granat czerwien bialy', 18, 'cwt', 'Rzep zebrał pół lasu.'],
  [
    'sand-solne',
    'Sandały z opony, bieżnik zimowy',
    'sandaly',
    'solne',
    'czarny zolty czerwien',
    75,
    'tB',
    'Raz w roku trzeba je przełożyć.'
  ],
  [
    'sand-panam',
    'Sandały z kaktusa bez kolców',
    'sandaly',
    'panam',
    'zielen koniak krem',
    105,
    'T',
    'Kolce usunięto. Większość.',
    {biome: 'pustynia'}
  ],
  [
    'japo-basen',
    'Japonki z kiosku na plaży',
    'japonki',
    '',
    'pomarancz niebieski bialy',
    5,
    'cwtbV',
    'Jedna odpłynęła, druga czeka na brzegu.'
  ],
  [
    'japo-hawanany',
    'Japonki ze skórki od banana',
    'japonki',
    'hawanany',
    'zolty trawa braz',
    45,
    'tbB',
    'Poślizg liczy się jako taniec.',
    {print: 'znak'}
  ],
  [
    'japo-bula',
    'Japonki surfera z Mielna',
    'japonki',
    'bulabong',
    'turkus pomarancz bialy',
    52,
    'tp',
    'Fala przyszła do kostek i zawróciła.'
  ],

  // Trampki
  [
    'tram-podroba',
    'Trampki z bazaru, prawie markowe',
    'trampki',
    '',
    'czarny bialy bialy',
    15,
    'cwbtV',
    'Na metce „Oryginał”, przez trzy el.'
  ],
  [
    'tram-konserwy',
    'Trampki puszkowane w sosie własnym',
    'trampki',
    'konserwy',
    'czerwien bialy granat',
    160,
    'tBs',
    'Otwierać ku sobie.',
    {print: 'znak'}
  ],
  [
    'tram-konserwy-b',
    'Trampki białe do pierwszego deszczu',
    'trampki',
    'konserwy',
    'bialy bialy czerwien',
    165,
    'tBs',
    'Deszcz był o czternastej.',
    {print: 'znak'}
  ],
  [
    'tram-was',
    'Trampki z wąsem',
    'trampki',
    'was',
    'czarny bialy musztarda',
    175,
    'tB',
    'Szachownica z przodu, wąs z boku.',
    {print: 'szachownica'}
  ],
  [
    'tram-cisza',
    'Trampki do cichych powrotów',
    'trampki',
    'cisza',
    'zielen bialy czerwien',
    120,
    'tB',
    'Trzecia w nocy, schody nawet nie jęknęły.'
  ],
  ['tram-siesta', 'Trampki na drzemkę', 'trampki', 'siesta', 'zolty niebieski bialy', 70, 'tcB', 'Podeszwa ma funkcję poduszki.'],
  ['tram-toperz', 'Trampki trzepakowe', 'trampki', 'toperz', 'fiolet bialy zolty', 110, 'tB', 'Sznurowadła dyndają w górę.'],
  [
    'tram-zebra',
    'Tenisówki szkolne na wymianę',
    'trampki',
    'tata',
    'granat bialy bialy',
    14,
    'cwtV',
    'Worek na buty wymaga haftu z nazwiskiem.'
  ],
  [
    'tram-melisa',
    'Trampki pachnące spokojem',
    'trampki',
    'melisa',
    'mieta bialy lila',
    145,
    'tB',
    'Po godzinie chodzenia chce się wybaczać.'
  ],

  // Sneakersy
  [
    'snea-majki',
    'Majki do sklepu za rogiem',
    'sneakersy',
    'majki',
    'pomarancz bialy czarny',
    390,
    'pSBt',
    'Amortyzacja od progu do półki z chlebem.',
    {print: 'znak'}
  ],
  [
    'snea-abibas',
    'Abibasy z opuszczonym szlabanem',
    'sneakersy',
    'abibas',
    'bialy czerwien granat',
    360,
    'pSBt',
    'Stoją, nawet gdy pociąg już przejechał.',
    {print: 'znak'}
  ],
  [
    'snea-abibas-baz',
    'Abibasy z bazaru, pięć szlabanów',
    'sneakersy',
    'abibas',
    'czarny czerwien bialy',
    49,
    'bct',
    'Jeden szlaban gratis.',
    {print: 'znak'}
  ],
  [
    'snea-pumba',
    'Pumby na błoto miejskie',
    'sneakersy',
    'pumba',
    'braz roz krem',
    330,
    'pSB',
    'Skaczą przez kałuże w środek kałuży.',
    {print: 'znak'}
  ],
  [
    'snea-rybok',
    'Ryboki wielkanocne',
    'sneakersy',
    'rybok',
    'bialy niebieski czerwien',
    290,
    'pSB',
    'Ości wyjęto, sznurówki zostały.',
    {print: 'znak'}
  ],
  [
    'snea-bilans',
    'Nju Bilansy księgowej',
    'sneakersy',
    'bilans',
    'szary bialy zielen',
    420,
    'pSB',
    'Kroki po stronie „winien”, bułki po stronie „ma”.',
    {print: 'znak'}
  ],
  [
    'snea-bogdan',
    'Air Bogdan I',
    'sneakersy',
    'bogdan',
    'czerwien czarny bialy',
    1100,
    'pa',
    'Skok na wysokość krawężnika potwierdzony wideo.',
    {print: 'znak', level: 4}
  ],
  [
    'snea-jezyk',
    'Jeeżyki w kolorze zimnej kawy',
    'sneakersy',
    'jezyk',
    'bez piasek braz',
    1600,
    'a',
    'Wyglądają na zjedzone. To celowe.',
    {level: 5}
  ],
  [
    'snea-off',
    'Buty z biegu odwołanego',
    'sneakersy',
    'offrunning',
    'mieta bialy czarny',
    680,
    'pSB',
    'Podeszwa z chmurek i przelotnych opadów.',
    {level: 3}
  ],
  [
    'snea-hasiks',
    'Buty do hasania po łące',
    'sneakersy',
    'hasiks',
    'niebieski pomarancz bialy',
    340,
    'pSB',
    'Zając stosuje od lat.',
    {print: 'znak'}
  ],
  [
    'snea-uff',
    'Buty na przystanek w sześć minut',
    'sneakersy',
    'uff',
    'niebieski czerwien bialy',
    210,
    'pS',
    'Autobus odjechał w pięć.',
    {print: 'znak'}
  ],
  [
    'snea-siedmio',
    'Buty do siódmego sportu',
    'sneakersy',
    'siedmioboj',
    'zolty niebieski bialy',
    79,
    'pSc',
    'Nikt nie wie, który to jest siódmy.'
  ],
  [
    'snea-krzywo',
    'Buty zniesione w lewo',
    'sneakersy',
    'krzywo',
    'grafit pomarancz bialy',
    260,
    'st',
    'Prosto idzie się w nich po skosie.'
  ],
  [
    'snea-ciapa',
    'Sneakersy wielkości małego fiata',
    'sneakersy',
    'balenciapa',
    'szary neon czarny',
    8900,
    'lDa',
    'Mają przegląd i miejsce w garażu.',
    {level: 11}
  ],
  [
    'snea-swiecace',
    'Adidaski, które świecą w nocy',
    'sneakersy',
    'temu',
    'fuksja turkus zolty',
    27,
    'bct',
    'Lampki zgasły na schodach przed sklepem.',
    {print: 'neon'}
  ],
  [
    'snea-guczi',
    'Pierwsze buciki dużego dziecka',
    'sneakersy',
    'guczi',
    'bialy trawa czerwien',
    7200,
    'lD',
    'Chodzić uczy osobisty trener.',
    {print: 'pas', level: 10}
  ],

  [
    'snea-stukaja',
    'Buty, które pukają do sąsiada',
    'sneakersy',
    'stukaja',
    'zolty niebieski czerwien',
    410,
    'pSBt',
    'Puk, puk. Kto tam? Podeszwa.',
    {print: 'znak'}
  ],

  // Półbuty i szpilki
  [
    'polb-cisnie',
    'Półbuty za cenę, która czyni cuda',
    'polbuty',
    'cisnie',
    'czarny pomarancz braz',
    79,
    'tBO',
    'Cud: pęcherz znika po miesiącu.'
  ],
  [
    'polb-peklo',
    'Półbuty jednorazowe, wielokrotnego użytku',
    'polbuty',
    'peklo',
    'bordo czarny bialy',
    60,
    'tb',
    'Szew puścił, morale się trzyma.'
  ],
  [
    'szpi-cisnie',
    'Czółenka, które rozchodzi ktoś inny',
    'szpilki',
    'cisnie',
    'pomarancz czarny braz',
    89,
    'tu',
    'Chętna do rozchodzenia: ciocia, rozmiar mniejsza.'
  ],
  ['polb-komis', 'Półbuty na rozprawę', 'polbuty', '', 'czarny czarny braz', 18, 'cwbV', 'Zeznają na korzyść właściciela.'],
  [
    'polb-wujas',
    'Lakierki taneczne wujasa',
    'polbuty',
    'wujas',
    'braz czarny musztarda',
    85,
    'tBO',
    'Poślizg na parkiecie w regulaminie wesela.'
  ],
  ['polb-lasocki', 'Mokasyny z okruszkami', 'polbuty', 'lasocki', 'koniak krem braz', 190, 'tB', 'Lukier wchodzi w szew.'],
  [
    'polb-rosol',
    'Lakierki niedzielne, z oczkami',
    'polbuty',
    'rosol',
    'czarny musztarda czarny',
    620,
    'gB',
    'Błyszczą jak rosół o trzynastej.',
    {level: 3}
  ],
  [
    'polb-bosy',
    'Buty niewidzialne dla bosych',
    'polbuty',
    'hugobosy',
    'losos losos losos',
    2900,
    'gD',
    'Widzi je tylko ten, kto za nie zapłacił.',
    {level: 7}
  ],
  ['polb-echo', 'Półbuty, półbuty, półbuty', 'polbuty', 'echo', 'grafit szary bialy', 340, 'gB', 'Słychać je dwa razy.'],
  [
    'polb-masimo',
    'Buty marki Buty',
    'polbuty',
    'masimo',
    'braz krem czarny',
    780,
    'gB',
    'Dobrze, że ktoś to wreszcie napisał.',
    {level: 4}
  ],
  ['szpi-bazar', 'Szpilki na jedno wesele', 'szpilki', '', 'czerwien czerwien czarny', 22, 'cwbtu', 'Od północy noszone w dłoni.'],
  [
    'szpi-kopciuszek',
    'Szklany pantofelek, lewy i lewy',
    'szpilki',
    'swarzedzki',
    'blekit bialy srebro',
    12800,
    'ul',
    'Prawy zgubiony na schodach, zgodnie z umową.',
    {level: 12}
  ],
  [
    'szpi-kto',
    'Szpilki, które ktoś kazał',
    'szpilki',
    'ktokazar',
    'fiolet zloto czarny',
    460,
    'utB',
    'Kostka brukowa wygrywa dwa do zera.'
  ],
  [
    'szpi-tynki',
    'Szpilki do wbijania w tynk',
    'szpilki',
    'tynki',
    'czerwien zloto bordo',
    11500,
    'lu',
    'Obraz wisi, obcas też.',
    {level: 12}
  ],
  [
    'szpi-panter',
    'Szpilki w panterkę do kosza z promocją',
    'szpilki',
    'imieniny',
    'musztarda czarny zloto',
    75,
    'bu',
    'Ostatnia para, dziewiąty rok z rzędu.',
    {print: 'panterka'}
  ],

  // Cięższe
  [
    'koza-prl',
    'Kozaki z suwakiem, który się zacina',
    'kozaki',
    '',
    'braz krem zloto',
    26,
    'cwb',
    'Suwak puszcza w marcu.',
    {warm: 0.45, wet: 0.3}
  ],
  [
    'koza-kowboj',
    'Kowbojki z drugiego sortu Dzikiego Zachodu',
    'kozaki',
    'panam',
    'koniak zloto czerwien',
    380,
    'tT',
    'Koń ma lepsze.',
    {print: 'haft', biome: 'step', warm: 0.2}
  ],
  [
    'koza-ryjko',
    'Kozaki do znajdowania kałuż',
    'kozaki',
    'ryjko',
    'roz bordo krem',
    290,
    'tB',
    'Trufla się nie trafiła, błoto owszem.',
    {warm: 0.4, wet: 0.4}
  ],
  [
    'koza-ugh',
    'Buty jaskiniowca na eksport',
    'kozaki',
    'ugh',
    'koniak krem braz',
    240,
    'tBV',
    'Recenzja z jaskini: pięć kości na pięć.',
    {warm: 0.7}
  ],
  [
    'koza-lateks',
    'Kozaki aż po czynsz',
    'kozaki',
    'kabanos',
    'czarny czarny zloto',
    14200,
    'l',
    'Zakładanie trwa dłużej niż bankiet.',
    {level: 13, warm: 0.3, wet: 0.5}
  ],
  [
    'trap-marcin',
    'Glany na receptę',
    'trapery',
    'marcin',
    'bordo zolty czarny',
    420,
    'tmB',
    'Dwa razy dziennie, po koncercie.',
    {warm: 0.35, wet: 0.5}
  ],
  [
    'trap-wojsko',
    'Trepy z magazynu numer dwa',
    'trapery',
    'dywersja',
    'czarny oliwka szary',
    49,
    'mcb',
    'Rozchodzi się je po dwóch wojnach.',
    {warm: 0.35, wet: 0.4}
  ],
  [
    'trap-tymbark',
    'Trapery z hasłem pod podeszwą',
    'trapery',
    'tymbark',
    'musztarda braz zielen',
    480,
    'tB',
    'Lewy pyta, prawy odpowiada.',
    {warm: 0.5, wet: 0.6}
  ],
  [
    'trap-pagorek',
    'Buty na półkę skalną w salonie',
    'trapery',
    'pagorek',
    'szary pomarancz czarny',
    310,
    'pSB',
    'Raki pasują, dywan się nie cieszy.',
    {warm: 0.45, wet: 0.7}
  ],
  [
    'trap-bhp',
    'Buty z noskiem na młotek',
    'trapery',
    'szlabanex',
    'czarny pomarancz zolty',
    65,
    'mcO',
    'Młotek spadł. Młotek przeprosił.',
    {warm: 0.3, wet: 0.5}
  ],
  [
    'kalo-ogrod',
    'Kalosze z szopy',
    'kalosze',
    '',
    'zielen musztarda czarny',
    11,
    'cwbtV',
    'W prawym mieszka ropucha.',
    {warm: 0.1, wet: 1}
  ],
  [
    'kalo-hanter',
    'Kalosze lorda od kałuż',
    'kalosze',
    'hanter',
    'zielen czerwien bialy',
    480,
    'tB',
    'Kałuża musi się przedstawić.',
    {print: 'znak', warm: 0.15, wet: 1}
  ],
  [
    'kalo-grochy',
    'Kalosze w grochy na bagno',
    'kalosze',
    '',
    'czerwien bialy czarny',
    36,
    'tT',
    'Żaby prosiły o autograf.',
    {print: 'kropki', biome: 'bagna', warm: 0.1, wet: 1}
  ],
  [
    'kalo-zolte',
    'Kalosze kaczki porannej',
    'kalosze',
    'supermokry',
    'zolty pomarancz bialy',
    95,
    'tpB',
    'Kwaczą przy każdym kroku.',
    {warm: 0.1, wet: 1}
  ],
  [
    'snie-zrelaksy',
    'Śniegowce z archiwum zimy',
    'trapery',
    'zrelaksy',
    'niebieski czerwien bialy',
    180,
    'tcB',
    'Pamiętają zimy, w których był śnieg.',
    {warm: 0.9, wet: 0.7}
  ],
  [
    'walo-filc',
    'Walonki z jednego filca',
    'kozaki',
    'zrelaksy',
    'szary grafit czerwien',
    130,
    'T',
    'Niedźwiedź myśli, że to rodzina.',
    {biome: 'tajga', warm: 0.95, wet: 0.2}
  ]
]
