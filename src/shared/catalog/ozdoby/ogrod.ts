import type {OzdobaType} from '../ozdoby.ts'

const group = 'ogrod'

/** Ogród: zieleń, płoty, meble, zabawki i krasnale */
export const OGROD: readonly OzdobaType[] = [
  // --- Zieleń ---
  {
    id: 'donica',
    name: 'Doniczka z kwiatkiem',
    group,
    price: 14,
    tint: true,
    color: '#d8453a',
    solid: 0.07,
    joke: 'Podlewana głównie wyrzutami sumienia.'
  },
  {
    id: 'klomb',
    name: 'Klomb',
    group,
    price: 36,
    tint: true,
    color: '#e0509a',
    solid: 0.2,
    joke: 'Tabliczka „nie deptać” sprzedawana osobno.'
  },
  {
    id: 'roza',
    name: 'Krzak róży',
    group,
    price: 26,
    tint: true,
    color: '#cf2a3f',
    solid: 0.09,
    joke: 'Kłuje, pachnie i pamięta, kto zapomniał o rocznicy.'
  },
  {id: 'slonecznik', name: 'Słonecznik', group, price: 14, solid: 0.03, joke: 'Odwraca się za słońcem i za każdym, kto ma pestki.'},
  {
    id: 'zywoplot',
    name: 'Żywopłot',
    group,
    price: 28,
    solid: 0.07,
    wide: 0.44,
    ciag: true,
    joke: 'Najcichszy z możliwych sposobów na sąsiada.'
  },
  {
    id: 'zywoplot-kule',
    name: 'Żywopłot z kulami',
    group,
    price: 44,
    level: 2,
    solid: 0.07,
    wide: 0.42,
    ciag: true,
    joke: 'Ktoś wziął nożyce, dwa dni wolnego i nie znał umiaru.'
  },
  {id: 'kula-zielona', name: 'Drzewko w kulki', group, price: 38, level: 2, solid: 0.06, joke: 'Pudel wśród krzewów.'},
  {
    id: 'zielona-ciuchcia',
    name: 'Ciuchcia z bukszpanu',
    group,
    price: 150,
    level: 4,
    solid: 0.09,
    wide: 0.2,
    joke: 'Rozkład jazdy: rośnie dwa centymetry rocznie.'
  },
  {
    id: 'tuja-rzad',
    name: 'Pięć tui w rzędzie',
    group,
    price: 40,
    solid: 0.08,
    wide: 0.38,
    ciag: true,
    joke: 'Oficjalna roślina prywatności.'
  },
  {
    id: 'pomarancza',
    name: 'Drzewko pomarańczowe',
    group,
    price: 70,
    level: 3,
    solid: 0.1,
    joke: 'Owoce na drucikach. Pszczoły czują się oszukane.'
  },
  // --- Ogrodzenia ---
  {
    id: 'plot-sztachety',
    name: 'Płot ze sztachet',
    group,
    price: 16,
    tint: true,
    color: '#f3efe6',
    solid: 0.03,
    wide: 0.47,
    ciag: true,
    joke: 'Każda sztacheta zna jedno wesele.'
  },
  {
    id: 'plot-deski',
    name: 'Płot z desek',
    group,
    price: 18,
    tint: true,
    color: '#8a5a34',
    solid: 0.03,
    wide: 0.47,
    ciag: true,
    joke: 'Ma jeden sęk, a w nim jedno oko.'
  },
  {
    id: 'plot-siatka',
    name: 'Siatka zielona',
    group,
    price: 12,
    solid: 0.03,
    wide: 0.47,
    ciag: true,
    joke: 'Widać przez nią wszystko, więc wszyscy udają, że nie patrzą.'
  },
  {
    id: 'plot-beton',
    name: 'Płot betonowy z rozetką',
    group,
    price: 20,
    solid: 0.03,
    wide: 0.47,
    ciag: true,
    joke: 'Styl: późny barok, wczesny skład budowlany.'
  },
  {
    id: 'murek',
    name: 'Murek',
    group,
    price: 24,
    solid: 0.04,
    wide: 0.47,
    ciag: true,
    joke: 'Do siedzenia, do opierania i do rozmów o niczym.'
  },
  {
    id: 'furtka',
    name: 'Furtka bez płotu',
    group,
    price: 45,
    level: 2,
    tint: true,
    color: '#2c3440',
    gap: true,
    solid: 0.03,
    wide: 0.2,
    joke: 'Można obejść. Nikt nie obchodzi, bo nie wypada.'
  },
  {
    id: 'brama',
    name: 'Brama wjazdowa',
    group,
    price: 90,
    tint: true,
    color: '#2c3440',
    gap: true,
    nad: 'droga',
    solid: 0.04,
    wide: 0.47,
    joke: 'Zawsze otwarta. Zamknąć miał Zbyszek.'
  },
  {
    id: 'brama-torowa',
    name: 'Brama na torze',
    group,
    price: 120,
    tint: true,
    color: '#5f6b72',
    gap: true,
    nad: 'tor',
    solid: 0.04,
    wide: 0.47,
    joke: 'Pociąg nie dzwoni domofonem, więc stoi otworem.'
  },
  {
    id: 'pergola',
    name: 'Pergola z różami',
    group,
    price: 90,
    level: 3,
    tint: true,
    color: '#e0509a',
    gap: true,
    solid: 0.03,
    joke: 'Idealna na zdjęcia i na osy.'
  },
  // --- Meble ---
  {
    id: 'stolik',
    name: 'Stolik z krzesłami',
    group,
    price: 42,
    tint: true,
    color: '#3f9a8a',
    solid: 0.17,
    joke: 'Kiwa się dokładnie wtedy, gdy stawiasz kawę.'
  },
  {
    id: 'parasol',
    name: 'Parasol ze stolikiem',
    group,
    price: 48,
    tint: true,
    color: '#d8453a',
    solid: 0.1,
    joke: 'Chroni przed słońcem, dopóki nie odleci do sąsiada.'
  },
  {
    id: 'lezak',
    name: 'Leżak',
    group,
    price: 22,
    tint: true,
    color: '#2f78b0',
    solid: 0.09,
    joke: 'Rozłożony tylko raz. Instrukcja przepadła, palec wrócił.'
  },
  {
    id: 'hamak',
    name: 'Hamak',
    group,
    price: 40,
    level: 2,
    tint: true,
    color: '#e2543c',
    solid: 0.07,
    wide: 0.42,
    joke: 'Wejść umie każdy. Wyjść z godnością nikt.'
  },
  {
    id: 'bujak',
    name: 'Huśtawka z daszkiem',
    group,
    price: 85,
    level: 2,
    tint: true,
    color: '#3f8a5c',
    solid: 0.1,
    wide: 0.2,
    joke: 'Wujek śpi w niej od obiadu. Prosimy nie bujać.'
  },
  {
    id: 'grill',
    name: 'Grill',
    group,
    price: 38,
    tint: true,
    color: '#2c3440',
    solid: 0.09,
    joke: 'Od kwietnia do października podstawowe źródło dymu we wsi.'
  },
  {
    id: 'altanka',
    name: 'Altanka w lampkach',
    group,
    price: 380,
    level: 5,
    light: {color: '#ffd08a', r: 2.6, power: 1.3},
    color: '#8a3f35',
    gap: true,
    solid: 0.34,
    joke: 'Według urzędu to „obiekt małej architektury z grillem w tle”.'
  },
  // --- Zabawa ---
  {
    id: 'hustawka',
    name: 'Huśtawka',
    group,
    price: 46,
    tint: true,
    color: '#e2543c',
    solid: 0.06,
    wide: 0.24,
    joke: 'Skrzypi w rytmie, którego nie da się zapomnieć.'
  },
  {
    id: 'zjezdzalnia',
    name: 'Zjeżdżalnia',
    group,
    price: 58,
    tint: true,
    color: '#d8453a',
    solid: 0.16,
    joke: 'W lipcu rozgrzana do temperatury uczenia się na błędach.'
  },
  {id: 'trampolina', name: 'Trampolina', group, price: 95, level: 2, solid: 0.24, joke: 'Po każdej wichurze trafia do nowej rodziny.'},
  {
    id: 'basenik',
    name: 'Dmuchany basenik',
    group,
    price: 40,
    tint: true,
    color: '#2f9ad0',
    solid: 0.26,
    joke: 'Dwanaście stopni, trzy liście i kaczka ratownik.'
  },
  {
    id: 'piaskownica',
    name: 'Piaskownica',
    group,
    price: 32,
    tint: true,
    color: '#e0b32c',
    solid: 0.2,
    joke: 'Koty z okolicy dziękują za inwestycję.'
  },
  {
    id: 'pingpong',
    name: 'Stół do ping-ponga',
    group,
    price: 75,
    level: 2,
    solid: 0.14,
    wide: 0.26,
    joke: 'Betonowy. Piłeczka przepadła w pokrzywach.'
  },
  {
    id: 'trzepak',
    name: 'Trzepak',
    group,
    price: 30,
    tint: true,
    color: '#3f6fae',
    solid: 0.03,
    wide: 0.2,
    joke: 'Pierwszy portal społecznościowy, z fikołkami.'
  },
  {
    id: 'pranie',
    name: 'Sznur z praniem',
    group,
    price: 18,
    solid: 0.03,
    wide: 0.31,
    joke: 'Najskuteczniejszy sposób na wywołanie deszczu.'
  },
  // --- Dekoracje ---
  {
    id: 'krasnal',
    name: 'Krasnal',
    group,
    price: 20,
    tint: true,
    color: '#d8322c',
    solid: 0.05,
    joke: 'Mruga, gdy odwracasz wzrok. Zarządza trawnikiem.'
  },
  {
    id: 'krasnal-wedkarz',
    name: 'Krasnal na rybach',
    group,
    price: 28,
    level: 2,
    tint: true,
    color: '#3f8a5c',
    solid: 0.06,
    joke: 'Ryba była taka! Pokazałby, ale trzyma wędkę.'
  },
  {
    id: 'krasnal-nocny',
    name: 'Krasnal z latarką',
    group,
    price: 38,
    level: 2,
    light: {color: '#ffbe62', r: 1.2, power: 1.05, effect: 'swieca'},
    color: '#7a4fd0',
    solid: 0.06,
    joke: 'Nocna zmiana. Dodatek wypłacany w grzybach.'
  },
  {
    id: 'flaming',
    name: 'Plastikowy flaming',
    group,
    price: 18,
    tint: true,
    color: '#ff6fa3',
    solid: 0.05,
    joke: 'Jeden to dekoracja, pięć to światopogląd.'
  },
  {
    id: 'labedz',
    name: 'Łabędź z opony',
    group,
    price: 16,
    tint: true,
    color: '#e0509a',
    solid: 0.13,
    joke: 'W poprzednim życiu zjeździł pół województwa.'
  },
  {
    id: 'budka-ptakow',
    name: 'Budka dla ptaków',
    group,
    price: 22,
    tint: true,
    color: '#c98f4a',
    solid: 0.03,
    joke: 'Czterdzieści centymetrów, bez okien, a chętnych dwudziestu.'
  },
  {id: 'karmnik', name: 'Karmnik', group, price: 18, solid: 0.04, joke: 'Wiewiórka je pierwsza, ptaki dostają paragon.'},
  {
    id: 'bocian',
    name: 'Bocianie gniazdo',
    group,
    price: 120,
    level: 3,
    solid: 0.04,
    joke: 'Lokator bywa od marca do sierpnia. Czynszu nie płaci, przynosi żaby.'
  },
  {
    id: 'fontanna',
    name: 'Fontanna z lampkami',
    group,
    price: 420,
    level: 5,
    light: {color: '#5ad0ff', r: 2.4, power: 1.3},
    tint: true,
    solid: 0.28,
    joke: 'Na dnie trzy złote w grosikach i jedno życzenie z reklamacją.'
  },
  {id: 'oczko', name: 'Oczko wodne', group, price: 85, level: 2, solid: 0.21, joke: 'Żaba wliczona. Koncerty od dwudziestej drugiej.'},
  {id: 'posag', name: 'Posąg bez wstydu', group, price: 240, level: 4, solid: 0.09, joke: 'Listek dołożyła rada parafialna.'},
  {
    id: 'popiersie',
    name: 'Popiersie z gołębiem',
    group,
    price: 180,
    level: 4,
    solid: 0.08,
    joke: 'Nikt nie pamięta, kto to. Gołąb pamięta.'
  },
  {
    id: 'kot-kamienny',
    name: 'Kamienny kot',
    group,
    price: 32,
    tint: true,
    color: '#4a4a55',
    solid: 0.07,
    joke: 'Rusza się tak samo często jak prawdziwy.'
  },
  {
    id: 'wiatraczek',
    name: 'Wiatraczek',
    group,
    price: 10,
    tint: true,
    color: '#e2543c',
    solid: 0.02,
    joke: 'Najmniejsza farma wiatrowa w gminie. Protest już zgłoszono.'
  },
  {
    id: 'strach',
    name: 'Strach na wróble',
    group,
    price: 26,
    tint: true,
    color: '#3f6fae',
    solid: 0.04,
    joke: 'Wrona została jego menedżerką.'
  },
  {
    id: 'studnia',
    name: 'Studnia życzeń',
    group,
    price: 110,
    level: 3,
    tint: true,
    color: '#8a3f35',
    solid: 0.13,
    joke: 'Wrzuć monetę. Studnia życzy sobie więcej.'
  },
  {
    id: 'taczka',
    name: 'Taczka z kwiatami',
    group,
    price: 34,
    tint: true,
    color: '#2f8a5c',
    solid: 0.1,
    joke: 'Przeszła na emeryturę i odżyła.'
  },
  {
    id: 'ul',
    name: 'Ul',
    group,
    price: 44,
    level: 2,
    tint: true,
    color: '#e0b32c',
    solid: 0.09,
    joke: 'Pięćdziesiąt tysięcy pracownic, zero reklamacji, jedno żądło na uwagi.'
  },
  {
    id: 'buda-psa',
    name: 'Buda prezesa',
    group,
    price: 48,
    level: 2,
    tint: true,
    color: '#a8753f',
    text: 12,
    solid: 0.13,
    joke: 'Prezes przyjmuje codziennie, najchętniej kiełbasę.'
  }
]
