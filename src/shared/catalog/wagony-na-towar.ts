import type {Body, Goods, Vehicle} from './types.ts'

/**
 * Wagony pod jeden towar. Nic innego do nich nie wejdzie, za to za te same pieniądze mieszczą o połowę więcej niż wagon
 * mieszany i ładują się dwa razy szybciej (`sim/ladunki.ts`). Każdy ma własny model w `render/vehicles/towar/`, a po
 * kształcie widać, co wiezie. Towar z każdej gminy ma trzy wagony, a towar z morza albo z jednej krainy dwa: tani i wielki.
 */
type Barwy = readonly [body: string, accent: string, roof: string]

const na = (
  wozi: Goods,
  id: string,
  name: string,
  [level, price, speed, cargo, length]: readonly [level: number, price: number, speed: number, cargo: number, length: number],
  [body, accent, roof]: Barwy,
  joke: string,
  pudlo: Body = 'weglarka'
): Vehicle => ({
  id: `towarowy-${id}`,
  name,
  class: 'towarowy',
  operator: 'towarowe',
  level,
  price,
  speed,
  pull: 0,
  seats: 0,
  cargo,
  wozi,
  comfort: 1,
  joke,
  look: {
    body: pudlo,
    nose: 'plaski',
    length,
    sections: 1,
    colors: {body, accent, front: body, roof},
    pattern: 'gladki',
    extras: ['zderzaki']
  }
})

/** Surowce i wyroby, które ma każda gmina */
const GMINNE: readonly Vehicle[] = [
  na(
    'wegiel',
    'wiadro',
    'Wiadro Dziadka',
    [2, 340, 7.5, 24, 1.1],
    ['#6d7683', '#d8432f', '#33363d'],
    'Dziadek nosił takie do pieca. Nasze ma koła, więc nosi się samo.'
  ),
  na(
    'wegiel',
    'kopciuch',
    'Kopciuch',
    [6, 2100, 9, 57, 1.4],
    ['#3a8f6b', '#e0a63a', '#2b2d33'],
    'Pali się w nim tylko lampka, bo węgiel jedzie do kogoś innego.'
  ),
  na(
    'wegiel',
    'halda',
    'Hałda na Wycieczce',
    [12, 5900, 10.5, 92, 1.6],
    ['#3d4652', '#f2c230', '#8f2f28'],
    'Wyjechała zobaczyć morze, a wróci jako kupka popiołu.'
  ),
  na(
    'drewno',
    'drwal',
    'Sanki Drwala',
    [2, 360, 7.5, 24, 1.2],
    ['#7a4a28', '#c8402c', '#4f8a3e'],
    'Drwal tylko na chwilę odłożył siekierę. Było to w marcu.',
    'platforma'
  ),
  na(
    'drewno',
    'bobr',
    'Bóbr na Etacie',
    [6, 2050, 9, 56, 1.5],
    ['#8a5a34', '#3f7fb0', '#5f3c22'],
    'Pracuje za obiad, a obiad wiezie ze sobą.',
    'platforma'
  ),
  na(
    'drewno',
    'szpony',
    'Trzy Szpony',
    [11, 5400, 10.5, 88, 1.6],
    ['#e07a1f', '#2b2d33', '#9aa1ab'],
    'Raz złapie i nie puści, dopóki nie zobaczy kwitu.',
    'platforma'
  ),
  na(
    'ruda',
    'sztygar',
    'Wózek Sztygara',
    [3, 420, 7.5, 25, 1.1],
    ['#8a4a2e', '#5b616b', '#f2c230'],
    'Sztygar szuka go od rana pod ziemią, a on już jest w hucie.'
  ),
  na(
    'ruda',
    'magnes',
    'Magnes na Lodówkę',
    [7, 2500, 9, 62, 1.4],
    ['#5f6873', '#d8322a', '#c9ced4'],
    'Ładuje się sam, tylko trzeba schować łyżki.'
  ),
  na(
    'ruda',
    'paszcza',
    'Zębata Paszcza',
    [12, 6000, 10, 94, 1.6],
    ['#e0a11f', '#2b2d33', '#c9ced4'],
    'Zjada górę na śniadanie i prosi o dokładkę.'
  ),
  na(
    'zboze',
    'zniwa',
    'Kosz na Żniwa',
    [2, 380, 8, 25, 1.2],
    ['#c79a55', '#b8432f', '#8a6431'],
    'Pleciony na miarę, tylko miara była od stodoły.'
  ),
  na(
    'zboze',
    'wiatrak',
    'Wiatrak w Podróży',
    [7, 2400, 9.5, 60, 1.5],
    ['#a9713f', '#f3ead6', '#6b4428'],
    'Jedzie za wiatrem, a wiatr twierdzi, że jest odwrotnie.'
  ),
  na(
    'zboze',
    'bochen',
    'Bochen na Zakwasie',
    [12, 6100, 10.5, 94, 1.6],
    ['#b8742f', '#f0d9a8', '#8a4f1f'],
    'W środku jest zboże, czyli chleb, który jeszcze o tym nie wie.'
  ),
  na(
    'bursztyn',
    'sloik',
    'Słoik po Ogórkach',
    [4, 980, 8.5, 37, 1.2],
    ['#3f8f4a', '#f4f1e8', '#d9dde2'],
    'Umyty trzy razy, a bursztyn i tak pachnie koperkiem.',
    'cysterna'
  ),
  na(
    'bursztyn',
    'komnata',
    'Bursztynowa Komnata',
    [8, 3200, 10, 67, 1.5],
    ['#c9781c', '#f2c85a', '#7a3f12'],
    'Wszyscy jej szukają, a ona stoi na bocznicy i czeka na zielone.'
  ),
  na(
    'bursztyn',
    'komar',
    'Komar Sprzed Wieków',
    [13, 7000, 11, 96, 1.6],
    ['#4a5a4a', '#f08a1c', '#8a5a30'],
    'Siedzi w bursztynie od milionów lat i dalej pyta, czy daleko jeszcze.'
  ),
  na(
    'meble',
    'wujek',
    'Przeprowadzka Wujka',
    [4, 1000, 9, 37, 1.4],
    ['#3f6fa8', '#e8c14a', '#8a5a30'],
    'Wujek mówił, że zmieści się na raz. Jedziemy już piąty.',
    'platforma'
  ),
  na(
    'meble',
    'pokoj',
    'Pokój Gościnny',
    [8, 3300, 10, 68, 1.5],
    ['#e8b7a0', '#4f8a7a', '#f6efe0'],
    'Goście proszeni są o zdjęcie butów, a maszynista o cichsze hamowanie.'
  ),
  na(
    'meble',
    'szafa',
    'Szafa Gra',
    [14, 7600, 11, 97, 1.6],
    ['#7a4524', '#d9a441', '#4f2b15'],
    'Za kurtkami jest przejście do innej krainy, ale zastawione komodą.',
    'kryty'
  ),
  na(
    'stal',
    'kolyska',
    'Kołyska dla Zwojów',
    [5, 1400, 8.5, 45, 1.3],
    ['#f0a9b8', '#f6f1e4', '#8fc3dd'],
    'Buja do snu dwadzieścia ton. Chrapią.',
    'platforma'
  ),
  na(
    'stal',
    'szpulka',
    'Szpulka Krawcowej',
    [9, 3900, 10, 72, 1.5],
    ['#c9a06a', '#b8307a', '#aab1ba'],
    'Nitka ze stali, igła wielkości latarni.',
    'platforma'
  ),
  na(
    'stal',
    'rycerz',
    'Zakuty Łeb',
    [14, 7800, 10.5, 98, 1.6],
    ['#9aa5b4', '#b3261e', '#e8a92c'],
    'Zbroja pasuje idealnie, odkąd przestał się schylać.'
  ),
  na(
    'pierogi',
    'garnek',
    'Garnek Babci',
    [4, 960, 9, 37, 1.2],
    ['#c8342c', '#f6f1e4', '#8d97a5'],
    'Babcia mówi, że to mała porcja, bo przecież nikt nic nie je.'
  ),
  na(
    'pierogi',
    'talerz',
    'Talerz ze Skwarkami',
    [8, 3000, 10.5, 66, 1.4],
    ['#f4f6f8', '#2f6db0', '#c9ced4'],
    'Nie odjedzie, dopóki ktoś nie zje do końca.'
  ),
  na(
    'pierogi',
    'stolnica',
    'Stolnica Ekspresowa',
    [13, 6900, 11, 96, 1.6],
    ['#d9a866', '#c8342c', '#b07a40'],
    'Mąki wystarczy stąd do morza, a na torach już robi się biało.'
  ),
  na(
    'bizuteria',
    'baletnica',
    'Szkatułka z Baletnicą',
    [5, 1500, 9.5, 46, 1.2],
    ['#8a3f7a', '#f2c85a', '#f7c9da'],
    'Kręci się, gdy pociąg stoi i gdy jedzie. Tak ją nauczyli w szkole.'
  ),
  na(
    'bizuteria',
    'pirat',
    'Kufer Pirata',
    [10, 4700, 10.5, 78, 1.5],
    ['#7a4a24', '#e8a92c', '#3a2a1c'],
    'Mapa skarbów prowadzi na peron drugi, tor przy ścianie.'
  ),
  na(
    'bizuteria',
    'korona',
    'Korona Królowej',
    [16, 9000, 12, 100, 1.6],
    ['#e8a92c', '#a3161d', '#f6f1e4'],
    'Królowa wysiadła po gofra i poprosiła, żeby na niej nie siadać.'
  ),
  na(
    'deski',
    'paleciak',
    'Paleciak Turbo',
    [3, 700, 8.5, 32, 1.3],
    ['#c98f4f', '#2f6db0', '#8a5a30'],
    'Turbo jest tylko w nazwie, bo farba została po rowerze.',
    'platforma'
  ),
  na(
    'deski',
    'pila',
    'Piła Tarczowa',
    [7, 2600, 9.5, 63, 1.5],
    ['#e05a24', '#c9ced4', '#2b2d33'],
    'Tnie ceny, deski i ciszę nocną.',
    'platforma'
  ),
  na(
    'deski',
    'plot',
    'Płot Sąsiada',
    [12, 6200, 10.5, 94, 1.6],
    ['#4f9a4a', '#f6f1e4', '#c8402c'],
    'Sąsiad pożyczył na weekend i dalej czeka, aż wróci z trasy.'
  ),
  na(
    'cegly',
    'murarz',
    'Taczka Murarza',
    [3, 720, 8, 32, 1.2],
    ['#2f7f6a', '#e8a13a', '#4c515b'],
    'Pcha ją lokomotywa, bo murarz ma przerwę.'
  ),
  na(
    'cegly',
    'mur',
    'Mur na Kołach',
    [7, 2700, 9, 64, 1.4],
    ['#b04a31', '#e6ded0', '#7a7f88'],
    'Jedyny mur, przez który nie trzeba przeskakiwać. Sam przejedzie obok.'
  ),
  na(
    'cegly',
    'cegielnia',
    'Cegielnia w Trasie',
    [13, 6600, 10, 95, 1.6],
    ['#8f3a28', '#f2a23a', '#4a3a36'],
    'Cegły wsiadają miękkie, a wysiadają z charakterem.'
  ),
  na(
    'maszyny',
    'tata',
    'Skrzynka Taty',
    [6, 1800, 9, 53, 1.3],
    ['#c8202d', '#f2c41c', '#aab1ba'],
    'Jest w niej wszystko oprócz tego klucza, którego akurat trzeba.',
    'platforma'
  ),
  na(
    'maszyny',
    'dzwig',
    'Dźwig w Delegacji',
    [10, 4900, 10, 80, 1.6],
    ['#f2b61c', '#23252b', '#d8322a'],
    'Podnosi maszyny, ciężary i koszty podróży.',
    'platforma'
  ),
  na(
    'maszyny',
    'zegar',
    'Zębatki Czasu',
    [15, 8600, 11, 99, 1.7],
    ['#b5813a', '#3f5f6a', '#e8c987'],
    'Pokazuje, że jest za pięć. Za pięć co, tego nikt nie wie.',
    'platforma'
  )
]

/** Towary, które daje tylko jedna kraina */
const Z_KRAIN: readonly Vehicle[] = [
  na(
    'miod',
    'ule',
    'Ule na Wczasach',
    [5, 1300, 9, 43, 1.3],
    ['#f2c230', '#3f8fc0', '#8a5a30'],
    'Pszczoły mają bilet grupowy i głośno z niego korzystają.'
  ),
  na(
    'miod',
    'mis',
    'Miś Łasuch',
    [11, 5300, 10.5, 86, 1.6],
    ['#8a5230', '#f0a81c', '#d9a866'],
    'Pilnuje miodu sam. Na końcu trasy miodu jest mniej, a misia więcej.'
  ),
  na(
    'borowiki',
    'grzybiarz',
    'Kosz Grzybiarza',
    [5, 1350, 9, 44, 1.2],
    ['#b98348', '#4f7f3f', '#7a4f26'],
    'Skąd te borowiki? Z lasu. Z którego? Z dużego.'
  ),
  na(
    'borowiki',
    'prawdziwek',
    'Prawdziwek Olbrzym',
    [11, 5400, 10.5, 87, 1.5],
    ['#efe3c8', '#8a4f2a', '#5f8a3e'],
    'Krasnoludek wynajmuje w nim pokój z widokiem na tory.'
  ),
  na(
    'jagody',
    'lubianka',
    'Łubianka',
    [4, 1150, 9, 41, 1.2],
    ['#e0bd86', '#4a4f9c', '#b98a55'],
    'Pełna była na stacji. Potem maszynista zrobił się fioletowy.'
  ),
  na(
    'jagody',
    'jagodzianka',
    'Jagodzianka z Kruszonką',
    [10, 4800, 10.5, 82, 1.5],
    ['#d9963f', '#4a4f9c', '#f4e3bd'],
    'Najlepszy jest ten koniec, na którym jest więcej kruszonki.'
  ),
  na(
    'zurawina',
    'zuraw',
    'Żuraw z Żurawiną',
    [5, 1400, 9.5, 45, 1.4],
    ['#9aa5ae', '#c4283a', '#2b2d33'],
    'Stoi na jednej nodze, a drugą trzyma w zapasie na ostry zakręt.'
  ),
  na(
    'zurawina',
    'konfitura',
    'Słój Konfitur',
    [11, 5200, 10.5, 86, 1.5],
    ['#c4283a', '#f6f1e4', '#d9dde2'],
    'Pokrywka jest w kratkę, bo babcia nie uznaje innych.',
    'cysterna'
  ),
  na(
    'wrzos',
    'doniczki',
    'Trzy Doniczki',
    [4, 1200, 9, 42, 1.3],
    ['#c9673a', '#7a4f8f', '#8a4526'],
    'Podlewać w środy. W czwartki przepraszać.'
  ),
  na(
    'wrzos',
    'wrzosowisko',
    'Wrzosowisko z Owcą',
    [11, 5100, 10.5, 85, 1.6],
    ['#7f8a6a', '#8b4a80', '#f4efe2'],
    'Owca miała kosić trawę, ale przeszła na emeryturę.'
  ),
  na(
    'lawenda',
    'wanna',
    'Wanna Prababci',
    [6, 1600, 9.5, 48, 1.3],
    ['#f4f6f8', '#8d78cf', '#d9a441'],
    'Prababcia kąpała się w niej w soboty. Wtedy jeszcze nie jeździła.'
  ),
  na(
    'lawenda',
    'mole',
    'Woreczek na Mole',
    [12, 5800, 11, 90, 1.5],
    ['#efe6d2', '#7461b5', '#c9b98f'],
    'Od kiedy jeździ, mole przesiadły się do autobusu.'
  ),
  na(
    'slonecznik',
    'grzadka',
    'Słoneczna Grządka',
    [4, 1150, 9, 41, 1.3],
    ['#4f8f3e', '#f2c21a', '#7a5230'],
    'Kwiaty odwracają się do słońca, a na zakrętach do maszynisty.'
  ),
  na(
    'slonecznik',
    'wazon',
    'Wazon Vincenta',
    [10, 4700, 10.5, 81, 1.5],
    ['#e3b93a', '#3f7fa0', '#8a5a1c'],
    'Malarz prosił, żeby nie trząść, bo znowu wyjdą krzywe.'
  ),
  na(
    'kawa',
    'mlynek',
    'Młynek do Kawy',
    [6, 1900, 9.5, 54, 1.2],
    ['#8a4f2a', '#c9a24a', '#3a2418'],
    'Jedna korba, trzy obroty i cała wieś nie śpi.'
  ),
  na(
    'kawa',
    'espresso',
    'Mała Czarna XXL',
    [13, 6700, 11, 95, 1.5],
    ['#f4f1e8', '#b3261e', '#5a3a26'],
    'Najmniejszy rozmiar, jaki uznaje nocna zmiana.'
  ),
  na(
    'szklo',
    'szklarz',
    'Stojak Szklarza',
    [6, 2000, 8.5, 55, 1.3],
    ['#3f7f8f', '#d8322a', '#a8703d'],
    'Trzy przyssawki i bardzo dużo zaufania.',
    'platforma'
  ),
  na(
    'szklo',
    'szklarnia',
    'Szklarnia w Trasie',
    [13, 6800, 10, 95, 1.6],
    ['#f4f6f8', '#4f8f3e', '#9fd3df'],
    'Pomidory wysiadły, szkło zostało.'
  ),
  na(
    'marmur',
    'partenon',
    'Mały Partenon',
    [7, 2300, 8.5, 59, 1.4],
    ['#ece6da', '#c9a24a', '#cfc6b4'],
    'Grecki, tylko dach został w poprzednim tunelu.',
    'platforma'
  ),
  na(
    'marmur',
    'rzezbiarz',
    'Pracownia Rzeźbiarza',
    [14, 7500, 10, 97, 1.6],
    ['#6a7f94', '#e8a13a', '#f5f2f6'],
    'Pomnik jest prawie gotowy, został tylko nos.',
    'platforma'
  ),
  na(
    'futra',
    'bacowka',
    'Bacówka',
    [6, 1950, 9, 54, 1.3],
    ['#8a5f38', '#c8402c', '#5f564c'],
    'Baca liczy kożuchy co wieczór i zawsze zasypia przy siódmym.'
  ),
  na(
    'futra',
    'baran',
    'Baran Pierwszej Klasy',
    [13, 7100, 11, 96, 1.6],
    ['#f2ecdc', '#3a3440', '#c9a24a'],
    'Liczy ludzi na peronie, żeby zasnąć.'
  ),
  na(
    'bale',
    'chatka',
    'Chatka z Bali',
    [5, 1450, 8.5, 46, 1.4],
    ['#7a5230', '#3f8f5a', '#5f4a36'],
    'Najpierw wozi się dom, potem go składa. Drzwi zawsze zostają.',
    'platforma'
  ),
  na(
    'bale',
    'los',
    'Łoś Transportowy',
    [12, 5700, 10.5, 90, 1.6],
    ['#6b4428', '#d9b98a', '#3a2a1c'],
    'Na porożu zmieści się wszystko oprócz tunelu.',
    'platforma'
  ),
  na(
    'lod',
    'foremka',
    'Foremka na Lód',
    [5, 1500, 10, 46, 1.3],
    ['#3f9fd0', '#f4f6f8', '#2f7fae'],
    'Żeby wyjąć kostki, trzeba lekko stuknąć nią o peron.'
  ),
  na(
    'lod',
    'foka',
    'Foka na Krze',
    [12, 5900, 11.5, 91, 1.6],
    ['#dff0f8', '#d8432f', '#6f7f8f'],
    'Zamawiała podróż nad morze. Nie mówiła, nad które.'
  ),
  na(
    'kakao',
    'tabliczka',
    'Tabliczka Mleczna',
    [6, 2050, 9.5, 56, 1.4],
    ['#6b3b22', '#8f3f9c', '#d5dae0'],
    'Kto odłamał róg? Podejrzany ma brązowe wąsy.'
  ),
  na(
    'kakao',
    'fontanna',
    'Fontanna Czekolady',
    [13, 7000, 11, 96, 1.5],
    ['#5a2f1a', '#e8a92c', '#c4283a'],
    'Truskawki proszone są o ustawienie się w kolejce.'
  ),
  na(
    'bambus',
    'tratwa',
    'Tratwa Rozbitka',
    [5, 1600, 9, 48, 1.4],
    ['#b9a14f', '#f4f1e8', '#7c9a45'],
    'Dryfowała, aż natrafiła na tory. Teraz jest szybsza.',
    'platforma'
  ),
  na(
    'bambus',
    'panda',
    'Panda na Diecie',
    [12, 6000, 10.5, 92, 1.6],
    ['#4f8f5a', '#f6f4ee', '#23252b'],
    'Dieta jest prosta: je tylko to, co widzi.',
    'platforma'
  ),
  na(
    'herbata',
    'imbryk',
    'Imbryk Cioci',
    [6, 2000, 9.5, 55, 1.3],
    ['#3f7fae', '#f6f1e4', '#d9a441'],
    'Gwiżdże przed przejazdem, więc trąbki nie potrzebuje.'
  ),
  na(
    'herbata',
    'pagoda',
    'Pagoda Ekspres',
    [13, 6900, 11, 95, 1.5],
    ['#b3261e', '#e8a92c', '#2f6b5a'],
    'Ma dwa dachy, a herbata i tak mokra. To się nazywa parzenie.'
  ),
  na(
    'obsydian',
    'wulkan',
    'Wulkan Kieszonkowy',
    [8, 2800, 9, 65, 1.3],
    ['#5a4a46', '#f0641c', '#3f6f3a'],
    'Wybucha tylko w święta i zawsze przeprasza.'
  ),
  na(
    'obsydian',
    'smok',
    'Smocza Łapa',
    [15, 8200, 10.5, 98, 1.6],
    ['#3f8a4a', '#f4e3bd', '#a3161d'],
    'Smok zgodził się pomóc, ale pazurów nie obcina.'
  ),
  na('sol', 'solniczka', 'Solniczka', [5, 1350, 9.5, 44, 1.2], ['#dbe7ee', '#8d97a5', '#aab1ba'], 'Pieprz jedzie następnym.'),
  na(
    'sol',
    'wieliczka',
    'Żyrandol z Wieliczki',
    [11, 5500, 10.5, 88, 1.6],
    ['#7a8590', '#f2c85a', '#f2f0ea'],
    'W kopalni został po nim tylko haczyk.'
  ),
  na(
    'kokosy',
    'palma',
    'Palma na Urlopie',
    [6, 1850, 9.5, 53, 1.4],
    ['#e8cf94', '#2fa0a0', '#4f9a3e'],
    'Leży w hamaku od poniedziałku i nikomu nie macha.'
  ),
  na(
    'kokosy',
    'malpa',
    'Małpi Gaj',
    [13, 6600, 11, 94, 1.6],
    ['#5f8f3e', '#e8a13a', '#7a4f2a'],
    'Małpa liczy kokosy. Doszła do dwóch i zaczyna od nowa.'
  ),
  na(
    'dynie',
    'kopciuszek',
    'Dynia Kopciuszka',
    [5, 1250, 9.5, 43, 1.3],
    ['#e8791e', '#f2c85a', '#4f8a3e'],
    'O północy znowu będzie karetą, więc lepiej trzymać się rozkładu.'
  ),
  na(
    'dynie',
    'strach',
    'Uśmiech w Ciemności',
    [11, 5000, 10.5, 84, 1.5],
    ['#d9661a', '#ffd23a', '#3f6f3a'],
    'Uśmiecha się do każdego, tylko zębów ma trochę za mało.'
  )
]

/** To, co daje morze: ropa i paliwo z niej, ryby i paprykarz z nich */
const Z_MORZA: readonly Vehicle[] = [
  na(
    'ropa',
    'kalamarz',
    'Kałamarz Poety',
    [8, 3000, 9.5, 66, 1.3],
    ['#3f5f8a', '#e8b23a', '#2a2430'],
    'Poeta zamówił atrament na jedno zdanie. Długie.'
  ),
  na(
    'ropa',
    'kiwon',
    'Kiwon na Tak',
    [12, 6100, 10.5, 93, 1.6],
    ['#e0a11f', '#2f6db0', '#2b2d33'],
    'Kiwa głową na wszystko, więc nie pytaj go o podwyżkę cen.'
  ),
  na(
    'paliwo',
    'kanister',
    'Kanister z Garażu',
    [8, 3100, 10, 67, 1.4],
    ['#d13a2c', '#f6f1e4', '#8f241b'],
    'Miał wystarczyć na jedną kosiarkę. Starczy na całą gminę.'
  ),
  na(
    'paliwo',
    'waz',
    'Wąż z Dystrybutora',
    [13, 6800, 11, 96, 1.6],
    ['#3a9a5b', '#ffd23a', '#2b2d33'],
    'Syczy tylko wtedy, gdy ktoś spojrzy na ceny.'
  ),
  na(
    'ryby',
    'kula',
    'Kula Złotej Rybki',
    [6, 2000, 9, 55, 1.2],
    ['#7fc4e0', '#f2912b', '#c9a06a'],
    'Spełnia trzy życzenia. Czwarte rozpatruje w ciągu czternastu dni.'
  ),
  na(
    'ryby',
    'pelikan',
    'Pelikan Kurier',
    [11, 5100, 10.5, 86, 1.5],
    ['#f4f6f8', '#f2a02b', '#3f6fa8'],
    'W dziobie zmieści wszystko, więc odpowiada tylko kiwnięciem.'
  ),
  na(
    'paprykarz',
    'puszka',
    'Puszka bez Otwieracza',
    [7, 2600, 9.5, 63, 1.3],
    ['#d9622b', '#ffe9b8', '#c9ced4'],
    'Otwieracz został w domu, na samym wierzchu, żeby nie zapomnieć.'
  ),
  na(
    'paprykarz',
    'kanapka',
    'Kanapka na Drogę',
    [12, 6000, 10.5, 93, 1.5],
    ['#c98f4f', '#4f9a4a', '#f3dcae'],
    'Miała być na potem. Potem było zaraz za pierwszym zakrętem.'
  )
]

export const WAGONY_NA_TOWAR: readonly Vehicle[] = [...GMINNE, ...Z_MORZA, ...Z_KRAIN]
