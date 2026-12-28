import type {Wiersz} from './wiersz.ts'

export const WIERZCH: readonly Wiersz[] = [
  // Kurtki
  [
    'kurtka-wiatr',
    'Wiatrówka po wycieczce szkolnej',
    'kurtka',
    '',
    'turkus fiolet zolty',
    15,
    'cwV',
    'W kieszeni kanapka z tamtej wycieczki.',
    {warm: 0.2, wet: 0.3}
  ],
  [
    'kurtka-jeans',
    'Katana z naszywkami',
    'kurtka',
    '',
    'jeans jeansc czerwien',
    38,
    'cwb',
    'Każda naszywka to koncert, na który nikt nie pojechał.',
    {print: 'laty', warm: 0.2}
  ],
  [
    'kurtka-lewys',
    'Katana na lewą stronę',
    'kurtka',
    'lewys',
    'jeansc jeans zloto',
    290,
    'sO',
    'Zapina się odwrotnie niż reszta świata.',
    {print: 'znak', warm: 0.25}
  ],
  [
    'kurtka-supermokry',
    'Kurtka przeciwdeszczowa, raczej',
    'kurtka',
    'supermokry',
    'pomarancz granat blekit',
    330,
    'pS',
    'Napis z tyłu znaczy „mokro”. Tak mówi kelner.',
    {print: 'znak', warm: 0.25, wet: 0.7}
  ],
  [
    'kurtka-sztormiak',
    'Sztormiak na Zalew',
    'kurtka',
    'hopsen',
    'zolty granat bialy',
    420,
    'pS',
    'Fala ma dziesięć centymetrów, ale respekt jest.',
    {print: 'pas', warm: 0.3, wet: 0.95}
  ],
  [
    'kurtka-wilk',
    'Kurtka z wilczym apetytem',
    'kurtka',
    'wilkoskory',
    'grafit zolty czarny',
    510,
    'pS',
    'Membrana oddycha szybciej niż właściciel.',
    {print: 'znak', warm: 0.4, wet: 0.8}
  ],
  [
    'kurtka-pagorek',
    'Kurtka na atak szczytowy',
    'kurtka',
    'pagorek',
    'pomarancz niebieski bialy',
    280,
    'pS',
    'Szczyt ma dwieście dwa metry i schodki.',
    {print: 'znak', warm: 0.35, wet: 0.7}
  ],
  [
    'kurtka-nizinus',
    'Kurtka na nizinne przełęcze',
    'kurtka',
    'nizinus',
    'zielen musztarda krem',
    210,
    'pST',
    'Lawina możliwa, ale tylko z siana.',
    {warm: 0.35, wet: 0.6}
  ],
  [
    'kurtka-moro',
    'Kurtka poligonowa',
    'kurtka',
    'dywersja',
    'oliwka khaki czarny',
    85,
    'mb',
    'Siedem kieszeni, w ósmej jest komar.',
    {print: 'moro', warm: 0.3, wet: 0.3}
  ],
  [
    'kurtka-bomber',
    'Flyers z osiedla',
    'kurtka',
    'jamnik',
    'czarny pomarancz srebro',
    150,
    'sbm',
    'Podszewka krzyczy, reszta tylko patrzy.',
    {print: 'znak', warm: 0.4}
  ],
  [
    'kurtka-kolejarz',
    'Kurtka maszynisty',
    'kurtka',
    'szlabanex',
    'granat pomarancz srebro',
    95,
    'cOd',
    'Smar nie zejdzie. Szacunek też nie.',
    {print: 'pas', warm: 0.35, wet: 0.3}
  ],
  [
    'kurtka-filia',
    'Kurtka treningowa z wypożyczalni',
    'kurtka',
    'filia',
    'granat czerwien bialy',
    230,
    'p',
    'Za spóźniony zwrot liczą dwa grosze dziennie.',
    {print: 'napis', warm: 0.25}
  ],
  [
    'kurtka-holo',
    'Kurtka z przyszłości, która już była',
    'kurtka',
    'zgadnij',
    'srebro lila turkus',
    520,
    'a',
    'Rok dwutysięczny dzwonił, chce ją z powrotem.',
    {print: 'holo', level: 3, warm: 0.2}
  ],
  [
    'kurtka-pilot',
    'Kurtka pilota rolety',
    'kurtka',
    'bigstary',
    'koniak krem braz',
    460,
    'sm',
    'Najwyższy lot: krzesło przy oknie.',
    {warm: 0.55}
  ],
  [
    'kurtka-kermes',
    'Kurtka na odpust w Paryżu',
    'kurtka',
    'kermes',
    'pomarancz czekolada krem',
    28500,
    'l',
    'Balonik i wata cukrowa w cenie. Prawie.',
    {level: 14, warm: 0.35}
  ],

  [
    'kurtka-gwizd',
    'Kurtka zawiadowcy z wybiegu',
    'kurtka',
    'gwizdzansi',
    'granat srebro czerwien',
    18900,
    'lD',
    'Trzy gwizdki i modelki ruszają zgodnie z rozkładem.',
    {level: 13, warm: 0.35}
  ],

  // Puchówki
  ['puch-bazar', 'Puchówka z trocin', 'puchowka', '', 'granat czerwien bialy', 45, 'cwb', 'Metka mówi „gęś”. Gęś zaprzecza.', {warm: 0.6}],
  ['puch-pepko', 'Puchówka w promocji z lampką', 'puchowka', 'pepko', 'fuksja losos bialy', 60, 'cs', 'Lampka działa dłużej.', {warm: 0.6}],
  [
    'puch-nosfejs',
    'Puchówka „Ten Nos”',
    'puchowka',
    'nosfejs',
    'czerwien czarny bialy',
    680,
    'pS',
    'Grzeje wszystko poza nosem.',
    {print: 'znak', level: 3, warm: 0.85, wet: 0.4}
  ],
  [
    'puch-gaska',
    'Puchówka po kanadyjskiej gąsce',
    'puchowka',
    'gaska',
    'granat bialy pomarancz',
    7800,
    'lD',
    'Gąska przeszła na emeryturę w bluzie.',
    {print: 'znak', level: 10, warm: 1, wet: 0.5}
  ],
  [
    'puch-kocykler',
    'Puchówka z dwóch kołder',
    'puchowka',
    'kocykler',
    'czerwien granat bialy',
    9600,
    'lD',
    'Trzecia kołdra została na łóżku. Z litości.',
    {print: 'znak', level: 11, warm: 1, wet: 0.4}
  ],
  [
    'puch-folia',
    'Puchówka z folii na choinkę',
    'puchowka',
    'foli',
    'srebro blekit bialy',
    390,
    'a',
    'Szeleści, więc nie da się w niej podsłuchiwać.',
    {print: 'holo', warm: 0.6}
  ],
  [
    'puch-stopni',
    'Puchówka na taras lodowca',
    'puchowka',
    'stopni',
    'turkus pomarancz bialy',
    1900,
    'T',
    'W środku jest sauna i dwie osoby.',
    {biome: 'lodowiec', level: 5, warm: 1, wet: 0.5}
  ],
  [
    'puch-kamizel',
    'Puchówka w kratę po sąsiedzie',
    'puchowka',
    'januszex',
    'braz musztarda czerwien',
    75,
    'cw',
    'Sąsiad pomaga szukać, gdzie się podziała.',
    {print: 'krata', warm: 0.65}
  ],

  // Ramoneski
  [
    'ramo-bazar',
    'Skóra ekologicznie nieprawdziwa',
    'ramoneska',
    '',
    'czarny srebro srebro',
    70,
    'cb',
    'Żaden ceratowy obrus nie przeżył.',
    {warm: 0.25, wet: 0.4}
  ],
  [
    'ramo-klasyk',
    'Ramoneska na zebranie wspólnoty',
    'ramoneska',
    'ochach',
    'czarny srebro zloto',
    890,
    'gs',
    'Skrzypi w każdym punkcie obrad.',
    {level: 4, warm: 0.35, wet: 0.4}
  ],
  [
    'ramo-czerwona',
    'Ramoneska w kolorze awantury',
    'ramoneska',
    'ochach',
    'bordo srebro czarny',
    940,
    'gs',
    'Ma zawsze ostatnie słowo i zamek na skos.',
    {level: 4, warm: 0.35, wet: 0.4}
  ],
  [
    'ramo-cwieki',
    'Ramoneska z ćwiekami na Wigilię',
    'ramoneska',
    'plajta',
    'czarny srebro fuksja',
    14800,
    'lD',
    'Opłatek przyczepia się sam.',
    {print: 'cwieki', level: 12, warm: 0.35}
  ],
  [
    'ramo-frendzle',
    'Ramoneska z frędzlami i echem',
    'ramoneska',
    'fredzi',
    'koniak krem zloto',
    11200,
    'lD',
    'Frędzle dochodzą na miejsce chwilę później.',
    {level: 11, warm: 0.3}
  ],

  // Marynarki
  [
    'mary-komis',
    'Marynarka po dwóch maturach',
    'marynarka',
    '',
    'granat granat bialy',
    35,
    'cwg',
    'Druga matura też z matematyki.',
    {warm: 0.2}
  ],
  [
    'mary-weselna',
    'Marynarka na wesele kuzyna',
    'marynarka',
    'byczom',
    'niebieski czarny bialy',
    340,
    'gO',
    'O północy ląduje na krześle i tam zostaje.',
    {warm: 0.2}
  ],
  [
    'mary-odrula',
    'Marynarka znad Odry',
    'marynarka',
    'odrula',
    'grafit czarny krem',
    420,
    'g',
    'Płynie w dół, zwłaszcza w ramionach.',
    {warm: 0.25}
  ],
  [
    'mary-sztruks',
    'Sztruks pana od historii',
    'marynarka',
    'spacer',
    'braz koniak krem',
    180,
    'cgw',
    'Łaty na łokciach są z wykopalisk.',
    {print: 'prazki', warm: 0.3}
  ],
  [
    'mary-krata',
    'Marynarka prowadzącego teleturniej',
    'marynarka',
    'wersalka',
    'musztarda czerwien czarny',
    5200,
    'gD',
    'Gratuluje wszystkim, nawet lodówce.',
    {print: 'krata', level: 9, warm: 0.25}
  ],
  [
    'mary-lans',
    'Marynarka zawsze przy barze',
    'marynarka',
    'lansercik',
    'fiolet czarny zloto',
    520,
    'gs',
    'Łokieć ma wytarty od opierania się.',
    {level: 3, warm: 0.2}
  ],
  [
    'mary-armatni',
    'Marynarka z odrzutem',
    'marynarka',
    'armatni',
    'grafit srebro zloto',
    8900,
    'gD',
    'Klapy wystrzeliły na ostatnim pokazie.',
    {level: 11, warm: 0.25}
  ],
  [
    'mary-cekin',
    'Marynarka lustrzana',
    'marynarka',
    'kabanos',
    'zloto czarny zloto',
    16500,
    'lDg',
    'Dyskoteka chodzi za nią, nie odwrotnie.',
    {print: 'cekiny', level: 13, warm: 0.2}
  ],
  [
    'mary-smoking',
    'Smoking bez dymu',
    'marynarka',
    'zegna',
    'czarny bialy czarny',
    12500,
    'gD',
    'Żegna gości w progu, żeby nie siedzieli do rana.',
    {level: 12, warm: 0.25}
  ],
  [
    'mary-konkret',
    'Marynarka od konkretów',
    'marynarka',
    'konkret',
    'piasek braz bialy',
    760,
    'g',
    'Przechodzi do sedna, zanim ktoś siądzie.',
    {level: 4, warm: 0.2}
  ],

  // Płaszcze
  [
    'plaszcz-dziadek',
    'Jesionka po dziadku',
    'plaszcz',
    'prochenko',
    'szary grafit braz',
    40,
    'cw',
    'Mole wyprowadziły się dobrowolnie.',
    {warm: 0.5}
  ],
  [
    'plaszcz-trencz',
    'Trencz detektywa amatora',
    'plaszcz',
    'burabury',
    'bez koniak braz',
    13800,
    'lDg',
    'Sprawa zaginionego pilota nadal otwarta.',
    {level: 12, warm: 0.45, wet: 0.6}
  ],
  [
    'plaszcz-szary',
    'Płaszcz na peron w listopadzie',
    'plaszcz',
    'prochenko',
    'grafit czarny szary',
    380,
    'gO',
    'Stoi tak długo, że gołębie go lubią.',
    {warm: 0.6}
  ],
  [
    'plaszcz-camel',
    'Płaszcz w kolorze wielbłąda',
    'plaszcz',
    'manko',
    'koniak braz krem',
    690,
    'gs',
    'Dwa tygodnie bez wody i prasowania.',
    {level: 3, warm: 0.6}
  ],
  [
    'plaszcz-foliowy',
    'Płaszcz foliowy z odpustu',
    'plaszcz',
    '',
    'blekit bialy czerwien',
    9,
    'cbV',
    'Jednorazowy, noszony od czterech lat.',
    {wet: 0.9}
  ],
  [
    'plaszcz-gumowy',
    'Płaszcz przeciwdeszczowy rybaka',
    'plaszcz',
    'baltic',
    'zolty musztarda granat',
    88,
    'cbO',
    'Pachnie flądrą i zwycięstwem.',
    {wet: 1, warm: 0.2}
  ],
  [
    'plaszcz-matrix',
    'Skórzany płaszcz z przyszłości',
    'plaszcz',
    'ochach',
    'czarny grafit srebro',
    1450,
    'gam',
    'Uchyla się przed mandatami w zwolnionym tempie.',
    {level: 5, warm: 0.45, wet: 0.5}
  ],
  [
    'plaszcz-welna',
    'Płaszcz pani dyrektor',
    'plaszcz',
    'imieniny',
    'bordo czarny zloto',
    540,
    'uO',
    'Sekretariat wstaje, zanim się otworzą drzwi.',
    {level: 3, warm: 0.6}
  ],
  [
    'plaszcz-pradziada',
    'Płaszcz po pradziadku z Mediolanu',
    'plaszcz',
    'pradziada',
    'oliwka krem czarny',
    21500,
    'l',
    'Sznurek w kieszeni jest oryginalny.',
    {level: 14, warm: 0.55, wet: 0.3}
  ],
  [
    'plaszcz-tynki',
    'Płaszcz w kolorze świeżej ściany',
    'plaszcz',
    'tynki',
    'czerwien czerwien bialy',
    24800,
    'lu',
    'Nie opierać się. Schnie.',
    {level: 14, warm: 0.5}
  ],

  // Futra
  [
    'futro-sztuczne',
    'Futro z pluszowego misia',
    'futro',
    '',
    'braz krem krem',
    55,
    'cwb',
    'Miś zgodził się w zamian za wolność.',
    {warm: 0.75}
  ],
  ['futro-prl', 'Kożuch z demobilu taty', 'futro', 'tatus', 'koniak krem braz', 90, 'cwb', 'Waży tyle co tata.', {warm: 0.85}],
  [
    'futro-mamut',
    'Narzutka z mamuta w lepszym stanie',
    'futro',
    'ugh',
    'czekolada piasek krem',
    65,
    'cV',
    'Ten sam mamut, ale po fryzjerze.',
    {warm: 0.8}
  ],
  [
    'futro-owca',
    'Kożuch z owcy, która wie',
    'futro',
    'zakopianex',
    'krem koniak braz',
    620,
    'T',
    'Beczy, gdy ktoś targuje się o cenę.',
    {biome: 'tundra', level: 3, warm: 0.95}
  ],
  [
    'futro-neon',
    'Futro w kolorze landrynki',
    'futro',
    'zgadnij',
    'fuksja roz bialy',
    390,
    'sad',
    'Zwierzę nie istnieje, i całe szczęście.',
    {warm: 0.7}
  ],
  [
    'futro-panterka',
    'Futro ciotki z Las Vegas',
    'futro',
    'imieniny',
    'musztarda czarny braz',
    480,
    'ub',
    'Ciotka mieszka pod Radomiem, ale ma styl.',
    {print: 'panterka', warm: 0.75}
  ],
  [
    'futro-biale',
    'Futro śnieżnej gwiazdy',
    'futro',
    'plajta',
    'bialy srebro srebro',
    34000,
    'lD',
    'Topnieje na widok rachunku.',
    {level: 16, warm: 0.9}
  ],
  [
    'futro-zebra',
    'Futro w pasy na przejście',
    'futro',
    'wersalka',
    'bialy czarny zloto',
    29900,
    'lD',
    'Samochody muszą się zatrzymać.',
    {print: 'zebra', level: 15, warm: 0.8}
  ],

  // Kamizelki
  [
    'kami-drogowiec',
    'Kamizelka drogowca',
    'kamizelka',
    'szlabanex',
    'neon srebro pomarancz',
    19,
    'cbmOV',
    'Zakładasz i nagle każdy pyta o objazd.',
    {print: 'odblask'}
  ],
  [
    'kami-kolejarz',
    'Kamizelka torowca',
    'kamizelka',
    'szlabanex',
    'pomarancz srebro neon',
    22,
    'cbmV',
    'Łopata przyrasta do dłoni sama.',
    {print: 'odblask'}
  ],
  [
    'kami-kierownik',
    'Kamizelka kierownika budowy',
    'kamizelka',
    'beton',
    'bialy srebro czerwien',
    48,
    'mO',
    'Biała, bo kierownik niczego nie dotyka.',
    {print: 'odblask'}
  ],
  [
    'kami-wedkarz',
    'Kamizelka wędkarska na 34 kieszenie',
    'kamizelka',
    'tatus',
    'khaki oliwka braz',
    65,
    'cpS',
    'Robaki są w siedemnastej.'
  ],
  [
    'kami-puch',
    'Bezrękawnik prezesa stowarzyszenia',
    'kamizelka',
    'baltman',
    'granat czerwien bialy',
    260,
    'gp',
    'Rękawy poszły na cele statutowe.',
    {warm: 0.4}
  ],
  [
    'kami-garnitur',
    'Kamizelka od garnituru bez garnituru',
    'kamizelka',
    'odrula',
    'grafit srebro zloto',
    150,
    'g',
    'Zegarek na dewizce w domyśle.',
    {print: 'prazki', warm: 0.15}
  ],
  [
    'kami-konduktor',
    'Kamizelka konduktora',
    'kamizelka',
    'pkpapucie',
    'granat zolty zolty',
    80,
    'dO',
    'Kasownik wbudowany w spojrzenie.',
    {warm: 0.15}
  ],
  [
    'kami-goral',
    'Serdak z dutkami',
    'kamizelka',
    'zakopianex',
    'koniak czerwien krem',
    270,
    'T',
    'Dutki doszyte, bo prawdziwe wydane.',
    {print: 'haft', biome: 'bor', warm: 0.45}
  ],
  [
    'kami-taktyczna',
    'Kamizelka taktyczna na zakupy',
    'kamizelka',
    'dywersja',
    'czarny oliwka szary',
    140,
    'm',
    'Lista zakupów w kieszeni na magazynek.'
  ],

  // Peleryny
  [
    'pele-heros',
    'Peleryna lokalnego herosa',
    'peleryna',
    'herosik',
    'czerwien niebieski zolty',
    120,
    'bd',
    'Przytrzaskuje się w każdych drzwiach autobusu.',
    {print: 'znak'}
  ],
  [
    'pele-ponczo',
    'Peleryna z koca w kratę',
    'peleryna',
    '',
    'czerwien musztarda granat',
    13,
    'cwV',
    'Koc udaje, że wyjechał na studia.',
    {print: 'krata', warm: 0.4}
  ],
  [
    'pele-baltman',
    'Peleryna Bałtmana',
    'peleryna',
    'baltman',
    'granat czarny zolty',
    780,
    'dD',
    'Wynurza się z mgły i prosi o ogień.',
    {print: 'znak', level: 4, warm: 0.2}
  ],
  [
    'pele-sombrero',
    'Ponczo na drzemkę w pracy',
    'peleryna',
    'panam',
    'trawa czerwien zolty',
    95,
    'bT',
    'Szef myśli, że to dekoracja.',
    {print: 'paski', warm: 0.35}
  ],
  [
    'pele-czarodziej',
    'Peleryna maga od przelewów',
    'peleryna',
    'kedzior',
    'fiolet zloto granat',
    330,
    'd',
    'Znika z niej wszystko poza opłatami.',
    {print: 'gwiazdki'}
  ],
  [
    'pele-krolewska',
    'Płaszcz królewski z gronostajem w paski',
    'peleryna',
    'luj',
    'bordo bialy zloto',
    265000,
    'l',
    'Do kompletu brakuje tylko królestwa.',
    {print: 'gwiazdki', level: 22, warm: 0.7}
  ],
  [
    'pele-wampir',
    'Peleryna hrabiego z trzeciego piętra',
    'peleryna',
    'odrula',
    'czarny bordo zloto',
    145,
    'd',
    'Nie odbija się w lustrze w windzie.',
    {warm: 0.2}
  ]
]
