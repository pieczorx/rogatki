import type {Wiersz} from './wiersz.ts'

export const GLOWA: readonly Wiersz[] = [
  ['czapka', 'Czapka z pomponem', 'czapka', '', 'niebieski bialy czerwien', 15, 'cskKV', 'Pompon widać z peronu.', {warm: 0.35}],
  // Czapki
  [
    'czap-bezdomek',
    'Czapka z komunikatem „ubierz się”',
    'czapka',
    '',
    'szary grafit czerwien',
    5,
    'cwkV',
    'Mama ma podgląd na uszy.',
    {warm: 0.3}
  ],
  [
    'czap-pompon',
    'Czapka z pomponem kibica',
    'czapka',
    '',
    'czerwien bialy bialy',
    8,
    'cwkbV',
    'Pompon wie, że był spalony.',
    {print: 'pas', warm: 0.35}
  ],
  ['czap-zapka', 'Żapka klasyczna', 'zaba', 'zapka', 'trawa bialy czarny', 30, 'kscK', 'Oczy na wierzchu, uszy w środku.', {warm: 0.35}],
  [
    'czap-zapka-roz',
    'Żapka po hot dogu z podwójnym sosem',
    'zaba',
    'zapka',
    'roz bialy czarny',
    38,
    'kK',
    'Mdli ją, ale trzyma fason.',
    {warm: 0.35}
  ],
  [
    'czap-ugh',
    'Kapucyn z niedźwiedzia',
    'uszanka',
    'ugh',
    'braz piasek krem',
    27,
    'cVk',
    'Niedźwiedź wrócił do lasu bez czapki.',
    {warm: 0.7}
  ],
  [
    'czap-klops',
    'Czapka upadłego projektu',
    'czapka',
    'klops',
    'musztarda braz krem',
    42,
    'sk',
    'Miała być czerwona, kwadratowa i tańsza.',
    {print: 'znak', warm: 0.3}
  ],
  [
    'czap-bilet',
    'Czapka po wszystkie uszy',
    'czapka',
    'nosfejs',
    'czarny czerwien bialy',
    170,
    'pSk',
    'Nos dalej na zewnątrz.',
    {print: 'znak', warm: 0.5}
  ],
  [
    'czap-kuna',
    'Czapka z nausznikami z Andów',
    'uszanka',
    'kuna',
    'czerwien krem turkus',
    140,
    'Tk',
    'Lama poznaje swoich po czapce.',
    {print: 'haft', biome: 'kanion', warm: 0.6}
  ],
  [
    'czap-uszanka',
    'Uszanka z targu za torami',
    'uszanka',
    '',
    'szary grafit czerwien',
    34,
    'cwbk',
    'Uszy do góry dopiero w maju.',
    {warm: 0.75}
  ],
  [
    'czap-gaska',
    'Uszanka po gąsce',
    'uszanka',
    'gaska',
    'granat bialy pomarancz',
    1900,
    'lDk',
    'Gąska prosiła o kaptur, dostała emeryturę.',
    {level: 6, warm: 0.9}
  ],
  [
    'czap-kowadlo',
    'Czapka pod spadające kowadło',
    'czapka',
    'acme',
    'losos czerwien krem',
    640,
    'ak',
    'Kowadło też dostało czapkę, żeby było miękko.',
    {print: 'kropki', level: 3, warm: 0.4}
  ],
  [
    'czap-spanie',
    'Szlafmyca z frędzlem',
    'szlafmyca',
    'halupa',
    'blekit bialy zolty',
    16,
    'ick',
    'Frędzel budzi się pierwszy.',
    {print: 'gwiazdki', warm: 0.2}
  ],

  // Z daszkiem
  [
    'dasz-ciezar',
    'Czapka kierowcy tira',
    'daszek',
    '',
    'zielen bialy zolty',
    6,
    'cwbkV',
    'Reklama nawozów, wzór ponadczasowy.',
    {print: 'napis:NAWOZY'}
  ],
  [
    'dasz-majki',
    'Bejsbolówka bez bejsbolu',
    'daszek',
    'majki',
    'czarny pomarancz bialy',
    95,
    'pSk',
    'Bejsbol jest w bagażniku, niestety.',
    {print: 'znak'}
  ],
  [
    'dasz-abibas',
    'Daszek w kształcie zakazu wjazdu',
    'daszek',
    'abibas',
    'granat czerwien bialy',
    88,
    'pSk',
    'Szlaban nad czołem, pociąg w głowie.',
    {print: 'znak'}
  ],
  [
    'dasz-air',
    'Czapka tyłem, bo tak lepiej widać',
    'daszek',
    'bogdan',
    'czerwien czarny bialy',
    120,
    'pk',
    'Daszek pilnuje karku.',
    {print: 'znak'}
  ],
  [
    'dasz-gapa',
    'Czapka niewidka na kanary',
    'daszek',
    'gapa',
    'granat bialy czerwien',
    48,
    'sk',
    'Działa do pierwszego „bileciki do kontroli”.',
    {print: 'napis'}
  ],
  ['dasz-wujek', 'Czapka z działkowym rodowodem', 'daszek', 'tatus', 'khaki czerwien krem', 17, 'cwk', 'Pomidor zna ją z widzenia.'],
  [
    'dasz-dizel',
    'Czapka mechanika z ostatnim słowem',
    'daszek',
    'dizel',
    'czerwien czarny bialy',
    90,
    'sOk',
    'Panie, kto to panu robił?',
    {print: 'znak'}
  ],
  [
    'dasz-kolej',
    'Czapka dróżnika',
    'daszek',
    'rogatka',
    'czerwien bialy granat',
    29,
    'cskOKV',
    'Podnosi się i opuszcza przed damami.',
    {print: 'szlaban'}
  ],
  [
    'dasz-moro',
    'Daszek dla obserwatora saren',
    'daszek',
    'dywersja',
    'oliwka khaki czarny',
    28,
    'mbk',
    'Sarna obserwuje daszek.',
    {print: 'moro'}
  ],
  [
    'dasz-zloty',
    'Daszek dla rapera z Ożarowa',
    'daszek',
    'wersalka',
    'zloto czarny czarny',
    3300,
    'lDk',
    'Naklejka zostaje. To ona kosztuje.',
    {print: 'znak', level: 8}
  ],

  // Kubełki, kaszkiety, berety
  [
    'kube-plaza',
    'Kapelusik na działkę i Bałtyk',
    'kubelek',
    '',
    'krem niebieski bialy',
    7,
    'cwbkV',
    'Wiatr zna go z imienia.',
    {print: 'pas'}
  ],
  [
    'kube-krata',
    'Kubełek po wędkarzu',
    'kubelek',
    'tatus',
    'khaki czerwien oliwka',
    14,
    'cwk',
    'Haczyk w środku. Ostrożnie.',
    {print: 'krata'}
  ],
  [
    'kube-mari',
    'Kubełek na mleko i na głowę',
    'kubelek',
    'marimleko',
    'bialy czerwien granat',
    85,
    'skK',
    'Rozlane mleko wsiąka w loki.',
    {print: 'kwiaty'}
  ],
  [
    'kube-pradziada',
    'Kubełek z nylonu pradziada',
    'kubelek',
    'pradziada',
    'czarny srebro krem',
    3700,
    'lDk',
    'Trójkąt oddał do muzeum, został guzik.',
    {level: 8}
  ],
  [
    'kube-zebra',
    'Kubełek na festiwal błota',
    'kubelek',
    'umbrela',
    'bialy czarny blekit',
    46,
    'pk',
    'Zbiera deszczówkę dla całego pola namiotowego.',
    {print: 'zebra', wet: 0.2}
  ],
  [
    'kasz-bulka',
    'Kaszkiet z zapasem bułki',
    'kaszkiet',
    'bigstary',
    'braz koniak krem',
    52,
    'ckO',
    'Okruszki są z zeszłego sezonu.',
    {print: 'krata', warm: 0.15}
  ],
  [
    'kasz-gangster',
    'Kaszkiet z ulicy Ciemnej 7',
    'kaszkiet',
    'spacer',
    'grafit czarny szary',
    130,
    'gkK',
    'Mówi mało i zawsze w deszczu.',
    {print: 'jodelka', warm: 0.2}
  ],
  [
    'bere-antenka',
    'Beret z antenką',
    'beret',
    'moherito',
    'bordo bordo czarny',
    24,
    'ckKT',
    'Odbiera trzy stacje i jedno kazanie.',
    {warm: 0.35}
  ],
  [
    'bere-moher',
    'Beret z prawdziwego moheru',
    'beret',
    'moherito',
    'roz roz fuksja',
    65,
    'kK',
    'Ma pierwszeństwo w każdej kolejce.',
    {warm: 0.45}
  ],
  [
    'bere-malarz',
    'Beret malarza pokojowego',
    'beret',
    'tynki',
    'czarny bialy czerwien',
    980,
    'akD',
    'Pokój skończony, arcydzieło w toku.',
    {print: 'plamy', level: 4, warm: 0.25}
  ],
  [
    'bere-wojsko',
    'Beret po trzech poligonach',
    'beret',
    'dywersja',
    'oliwka czarny zloto',
    25,
    'mk',
    'Nosi się na bakier i na baczność.',
    {warm: 0.3}
  ],

  // Kapelusze
  ['kape-slomka', 'Kapelusz z tej samej słomy co buty', 'kapelusz', '', 'piasek czerwien krem', 9, 'cwkTV', 'Krowa skubie rondo od tyłu.'],
  [
    'kape-fedora',
    'Fedora detektywa bez licencji',
    'kapelusz',
    'burabury',
    'bez braz krem',
    1700,
    'lkgK',
    'Śledztwo utknęło w szatni.',
    {level: 5, warm: 0.15}
  ],
  [
    'kape-kowboj',
    'Kapelusz szeryfa z Mrągowa',
    'kapelusz',
    'lewys',
    'koniak braz zloto',
    95,
    'kKb',
    'To miasto jest za małe na dwa festyny.'
  ],
  [
    'kape-koronacja',
    'Kapelusz na wyścigi, w których nie startuje',
    'kapelusz',
    'iwonka',
    'fuksja czarny bialy',
    4300,
    'lukD',
    'Z tyłu nikt nie widzi koni.',
    {print: 'kwiaty', level: 9}
  ],
  [
    'kape-mafia',
    'Kapelusz wujka z Sycylii Małej',
    'kapelusz',
    'armatni',
    'czarny bialy srebro',
    860,
    'gkD',
    'Propozycja nie do odrzucenia: minus dziesięć procent.',
    {level: 4, warm: 0.15}
  ],
  [
    'cyli-komis',
    'Cylinder po bankrucie',
    'cylinder',
    'plajta',
    'czarny fiolet srebro',
    390,
    'gkd',
    'W środku zostały dwa weksle i królik.',
    {warm: 0.15}
  ],
  [
    'cyli-zloty',
    'Cylinder na sylwestra u króla złomu',
    'cylinder',
    'kabanos',
    'zloto czarny czarny',
    6900,
    'lDk',
    'O północy strzela, ale tylko w portfel.',
    {print: 'cekiny', level: 10}
  ],
  [
    'somb-panam',
    'Sombrero na parkometr',
    'sombrero',
    'panam',
    'musztarda czerwien trawa',
    78,
    'kbd',
    'Daje cień trzem osobom i psu.',
    {print: 'pas'}
  ],
  [
    'somb-czarne',
    'Sombrero kapeli weselnej',
    'sombrero',
    'panam',
    'czarny zloto czerwien',
    230,
    'kT',
    'Trąbka w cenie, cisza za dopłatą.',
    {print: 'haft', biome: 'pustynia'}
  ],

  // Opaski i ozdoby głowy
  [
    'opas-silownia',
    'Frotka na czoło mistrza',
    'opaska',
    'kok',
    'bialy czerwien niebieski',
    13,
    'pSc',
    'Wchłania pot, którego nie ma.',
    {print: 'pas'}
  ],
  [
    'opas-hipis',
    'Opaska na trzy dni pokoju',
    'opaska',
    '',
    'musztarda braz czerwien',
    4,
    'cwbk',
    'Czwartego dnia wróciła do biura.',
    {print: 'haft'}
  ],
  [
    'opas-samuraj',
    'Opaska ucznia sushi mastera',
    'opaska',
    'sesej',
    'bialy czerwien czerwien',
    45,
    'dpT',
    'Ryż wymaga skupienia i trzech lat.',
    {print: 'kropki', biome: 'sakura'}
  ],
  [
    'walk-wyjsciowe',
    'Wałki na głowę, wersja wyjściowa',
    'walki',
    'imieniny',
    'roz fuksja bialy',
    18,
    'cbdk',
    'Do sklepu, do kościoła, do pogotowia.'
  ],
  ['nausz-puch', 'Nauszniki z chmurki', 'nauszniki', 'zrelaksy', 'bialy blekit srebro', 32, 'sk', 'Wyciszają rady szwagra.', {warm: 0.35}],
  [
    'nausz-dj',
    'Słuchawki didżeja z remizy',
    'nauszniki',
    'kolcz',
    'czarny fuksja srebro',
    210,
    'pka',
    'Gra „Jesteś szalona”, w kółko od 1997.'
  ],
  [
    'kask-budowa',
    'Kask gościa budowy',
    'kask',
    'szlabanex',
    'zolty czarny bialy',
    21,
    'cmOKV',
    'Gość pyta, kiedy koniec. Budowa milczy.',
    {wet: 0.2}
  ],
  [
    'kask-wojsko',
    'Hełm po dwóch grzybobraniach',
    'kask',
    'dywersja',
    'oliwka khaki czarny',
    58,
    'm',
    'Borowiki wchodzą na styk.',
    {print: 'moro', wet: 0.2}
  ],
  [
    'kask-moto',
    'Kask kuriera od pizzy',
    'kask',
    'dajman',
    'czerwien bialy czarny',
    115,
    'bd',
    'Pizza ma własny, lepszy.',
    {print: 'lampas', warm: 0.2, wet: 0.3}
  ],
  ['koro-papier', 'Korona króla burgerów', 'korona', 'manko', 'zolty czerwien bialy', 11, 'dcb', 'Królestwo sięga do końca tacy.'],
  [
    'koro-kwiaty',
    'Diadem z wesela pod namiotem',
    'korona',
    'puszka',
    'srebro roz bialy',
    260,
    'uJ',
    'Puszczono już wszystkie nieszczęścia i disco polo.'
  ],
  [
    'koro-swarz',
    'Tiara z kryształu i dębu',
    'korona',
    'swarzedzki',
    'zloto blekit bialy',
    185000,
    'lJ',
    'Do meblościanki pasuje idealnie.',
    {level: 21}
  ],
  [
    'maska-dzik',
    'Głowa dzika w pełnym rynsztunku',
    'leb',
    'pumba',
    'braz czekolada roz',
    135,
    'dK',
    'Dzik po drugiej stronie płotu wzruszył się.',
    {print: 'postac:dzik', warm: 0.5}
  ],
  [
    'maska-zebra',
    'Głowa konia z internetu',
    'leb',
    'temu',
    'koniak czekolada krem',
    60,
    'db',
    'Zdjęcia sprzed dekady, kopyta aktualne.',
    {print: 'postac:kon', warm: 0.4}
  ]
]
