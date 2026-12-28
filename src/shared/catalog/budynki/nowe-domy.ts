import type {BuildingType} from '../buildings.ts'

type Extra = Partial<Pick<BuildingType, 'mood' | 'visitors' | 'materials' | 'into' | 'nearWater' | 'group' | 'jobs' | 'real'>>
const dom = (
  id: string,
  name: string,
  size: number,
  price: number,
  level: number,
  housing: number,
  joke: string,
  o: Extra = {}
): BuildingType => ({id, name, group: 'dom', size, price, level, housing, ...o, joke})

/** Domy od szałasu za grosze po Wersal. Ścieżki `into` prowadzą jaskiniowca przez kolejne epoki. */
export const NOWE_DOMY: readonly BuildingType[] = [
  // Pierwsza noc pod dachem: na to stać każdego
  dom('szalas', 'Szałas', 1, 6, 1, 1, 'Dach jest. Ścian nie trzeba, bo dach sięga ziemi.', {into: ['karton', 'jaskinia', 'tipi']}),
  dom('karton', 'Karton po lodówce', 1, 15, 1, 1, 'Góra i dół podpisane. Reszta do uzgodnienia.', {into: ['jaskinia', 'beczkadom']}),
  dom('jaskinia', 'Jaskinia z drzwiami', 1, 26, 1, 2, 'Stan deweloperski od czterdziestu tysięcy lat.', {into: ['lepianka', 'ziemianka']}),
  dom('lepianka', 'Lepianka', 1, 40, 1, 3, 'Glina, słoma i to, co zostawiła krowa.', {into: ['namiot', 'kurnachata']}),
  dom('beczkadom', 'Dom w beczce', 1, 55, 1, 1, 'Pewien filozof mieszkał tak z wyboru. Podobno.', {into: ['przyczepa', 'podlodka']}),
  dom('tipi', 'Tipi', 1, 75, 1, 4, 'Klimatyzacja: dziura u góry. Ogrzewanie: ta sama dziura.', {into: ['kurnachata', 'jurta']}),
  dom('przyczepa', 'Przyczepa kempingowa', 1, 190, 1, 6, 'Koła na cegłach, serce w Chorwacji.', {into: ['autobus', 'holenderski']}),
  dom('autobus', 'Dom w autobusie', 1, 240, 2, 7, 'Kasownik działa. Czynsz kasuje się przy wejściu.', {into: ['wagondom', 'kontenerowy']}),
  dom('podlodka', 'Dom w łodzi podwodnej', 1, 430, 2, 10, 'Do morza czterysta kilometrów. Peryskop nic nie widzi.', {
    into: ['schron'],
    mood: 0.01
  }),
  // Domki z charakterem
  dom('grzybdom', 'Dom w muchomorze', 1, 520, 3, 6, 'Trujący, ale tylko czynsz.', {into: ['trulli', 'norka'], visitors: 2, mood: 0.04}),
  dom('barka', 'Barka mieszkalna', 1, 680, 3, 9, 'Parter zalany z założenia.', {into: ['waska'], nearWater: 2, visitors: 1, mood: 0.03}),
  dom('trulli', 'Trulli', 1, 700, 4, 8, 'Trzy stożki, zero kątów prostych i zero szaf na wymiar.', {
    into: ['kopula', 'srodziemny'],
    visitors: 2,
    mood: 0.03
  }),
  dom('tinyhouse', 'Domek mikro', 1, 780, 4, 5, 'Do łazienki wchodzi się tyłem i już się zostaje.', {
    into: ['stodolanowa', 'minimal'],
    mood: 0.03
  }),
  dom('rorbu', 'Dom z trawą na dachu', 1, 860, 5, 10, 'Kosiarkę trzyma się na strychu, a kozę zamiast kosiarki.', {
    into: ['stodolanowa', 'lesniczowka'],
    visitors: 1,
    mood: 0.05
  }),
  dom('lesniczowka', 'Leśniczówka', 1, 920, 5, 10, 'Jelenie zaglądają w okna. Czasem pukają.', {
    into: ['kamzakopianska', 'krzywy'],
    mood: 0.05
  }),
  dom('wagondom', 'Dom w wagonie', 1, 980, 5, 12, 'Jedyny pociąg w okolicy, który zawsze jest na miejscu.', {
    into: ['stodolanowa', 'klockowy'],
    visitors: 2,
    mood: 0.03
  }),
  dom('klockowy', 'Dom z klocków', 1, 1150, 6, 14, 'Ściany łatwo przestawić. Boso lepiej nie wchodzić.', {
    into: ['krzywy', 'kopula'],
    visitors: 3,
    mood: 0.03
  }),
  dom('silosdom', 'Dom w silosie', 1, 1250, 6, 16, 'Meble pod okrągłą ścianę robi jeden stolarz. Za karę.', {
    into: ['kopula', 'minimal'],
    mood: 0.02
  }),
  dom('krzywy', 'Krzywy domek', 1, 1350, 6, 14, 'Prosty był projekt. Na budowie było wesoło.', {
    into: ['kamtorunska', 'waska'],
    visitors: 5,
    mood: 0.04
  }),
  dom('kopula', 'Dom kopułowy', 1, 1700, 7, 12, 'Kula nie ma rogów, więc nie ma gdzie stać za karę.', {into: ['minimal'], mood: 0.05}),
  dom('malowana', 'Malowana Dama', 1, 2200, 8, 32, 'Siedem odcieni różu i jeden kredyt.', {
    into: ['plomba', 'kampraska'],
    visitors: 3,
    mood: 0.05
  }),
  dom('minimal', 'Dom minimalisty', 1, 2400, 8, 8, 'W środku jest krzesło. Było krzesło.', {into: ['punktowiec', 'szampan'], mood: 0.05}),
  // Kamienice z różnych miast
  dom('kamtorunska', 'Kamienica toruńska', 1, 1600, 6, 28, 'Gotyk, a w piwnicy pierniki z czasów gotyku.', {
    into: ['kamgdanska', 'kamwarszawska'],
    visitors: 2,
    mood: 0.03
  }),
  dom('kampoznanska', 'Domki budnicze', 1, 1750, 7, 30, 'W południe koziołki się trykają, a o czynsz trykają się lokatorzy.', {
    into: ['kamkrakowska', 'kamwarszawska'],
    visitors: 4,
    mood: 0.04
  }),
  dom('kamgdanska', 'Kamienica gdańska', 1, 1850, 7, 32, 'Trzy okna szerokości, bo od czwartego był podatek.', {
    into: ['kamwroclawska', 'kampraska'],
    visitors: 4,
    mood: 0.04
  }),
  dom('kamkrakowska', 'Kamienica krakowska', 1, 2050, 7, 34, 'Smok w cenie, czynsz płonie co miesiąc.', {
    into: ['kampraska', 'plomba'],
    visitors: 6,
    mood: 0.04
  }),
  dom('kamwroclawska', 'Kamienica wrocławska', 1, 2150, 8, 35, 'Lokatorów trzydziestu pięciu, krasnali nikt nie zgłosił.', {
    into: ['kamwenecka', 'plomba'],
    visitors: 5,
    mood: 0.04
  }),
  dom('kamlizbonska', 'Kamienica lizbońska', 1, 2250, 8, 34, 'Kafelki od zewnątrz, bo w łazience już się nie zmieściły.', {
    into: ['kampraska', 'plomba'],
    visitors: 5,
    mood: 0.05
  }),
  dom('kamhawanska', 'Kamienica hawańska', 1, 2350, 8, 38, 'Farba odpada w rytmie rumby.', {
    into: ['plomba', 'punktowiec'],
    visitors: 5,
    mood: 0.04
  }),
  dom('kampraska', 'Kamienica praska', 1, 2500, 9, 38, 'Zegar pokazuje fazę księżyca, a godziny szukają turyści.', {
    into: ['kamwenecka', 'punktowiec'],
    visitors: 8,
    mood: 0.05
  }),
  dom('kamwenecka', 'Kamienica wenecka', 1, 2800, 9, 36, 'Piwnica z widokiem na ryby.', {
    into: ['punktowiec', 'szampan'],
    visitors: 10,
    mood: 0.06
  }),
  // Wille dla tych, co się dorobili, i tych, co udają
  dom('gargamel', 'Gargamel', 2, 3800, 8, 22, 'Dorycki, joński i tynk cekol. Wszystko naraz.', {
    into: ['willatoskanska', 'willagarazowa'],
    visitors: 4,
    mood: 0.02
  }),
  dom('riad', 'Riad z dziedzińcem', 2, 4600, 8, 26, 'Z ulicy goły mur, w środku basen i trzy ciotki.', {
    into: ['willatoskanska', 'samolotdom'],
    visitors: 6,
    mood: 0.08
  }),
  dom('willatoskanska', 'Willa toskańska', 2, 6200, 9, 24, 'Cyprysy pod linijkę, obiad do wieczora.', {
    into: ['willasopocka', 'willagarazowa'],
    visitors: 6,
    mood: 0.1
  }),
  dom('samolotdom', 'Dom w samolocie', 2, 6900, 9, 28, 'Prosimy pozostać na kanapie do całkowitego zatrzymania domu.', {
    into: ['willagarazowa', 'ogrodowiec'],
    visitors: 12,
    mood: 0.06
  }),
  dom('willasopocka', 'Willa sopocka', 2, 7600, 9, 34, 'Weranda większa od domu, spadkobierców więcej niż pokoi.', {
    into: ['palacyk', 'ogrodowiec'],
    visitors: 8,
    mood: 0.1
  }),
  dom('willagarazowa', 'Willa przy garażu', 2, 9400, 10, 14, 'Garaż na sześć aut i sypialnia dla kierowcy.', {
    into: ['palacyk', 'ogrodowiec'],
    visitors: 2,
    mood: 0.1
  }),
  dom('palacyk', 'Pałacyk', 2, 18500, 11, 40, 'Sześćdziesiąt okien i jedna osoba od mycia.', {
    visitors: 14,
    mood: 0.16,
    materials: {marmur: 80, drewno: 120}
  }),
  // Dla tych, którzy przestali liczyć pokoje
  dom('jamnik', 'Blok Jamnik', 3, 44000, 14, 360, 'Długi, niski i merda klatką schodową.', {
    into: ['zamekbajkowy'],
    visitors: 12,
    mood: 0.08,
    materials: {stal: 90, drewno: 160}
  }),
  dom('zamekbajkowy', 'Zamek z bajki', 3, 170000, 19, 420, 'Żyli długo i szczęśliwie, bo z tarasem.', {
    into: ['palac'],
    visitors: 90,
    mood: 0.2,
    materials: {marmur: 350, bale: 200, szklo: 80}
  }),
  dom('palac', 'Pałac z kopułą', 3, 350000, 21, 620, 'Sala tańca, sala luster i sala, której nikt nie znalazł.', {
    into: ['wersal'],
    visitors: 120,
    mood: 0.22,
    materials: {marmur: 700, szklo: 250, meble: 150}
  }),
  dom('wersal', 'Wersal po godzinach', 3, 980000, 24, 900, 'Dwa tysiące komnat, a toaleta w krzakach. Historycznie.', {
    visitors: 200,
    mood: 0.3,
    materials: {marmur: 1200, bizuteria: 200, szklo: 500, meble: 300}
  }),
  // Wieżowce z żartem
  dom('patowiezowiec', 'Kawalerki Premium', 1, 20500, 10, 235, 'Dziewięć metrów, w tym balkon, komórka i optymizm.', {
    group: 'wiezowiec',
    into: ['neonowiec', 'kaktusowiec'],
    materials: {stal: 60, szklo: 20}
  }),
  dom('kaktusowiec', 'Kaktusowiec', 1, 26500, 11, 265, 'Balkony bez barierek, za to z kolcami.', {
    group: 'wiezowiec',
    into: ['drapacz', 'szampan'],
    visitors: 8,
    mood: 0.04,
    materials: {stal: 70, szklo: 30}
  }),
  dom('szampan', 'Wieżowiec Szampan', 1, 42000, 14, 380, 'Korek na dachu, korek na ulicy.', {
    group: 'wiezowiec',
    into: ['igla'],
    visitors: 12,
    mood: 0.03,
    materials: {stal: 90, szklo: 70}
  }),
  dom('zyrafowiec', 'Żyrafowiec', 2, 82000, 18, 660, 'Windą do brzucha, dalej już tylko szyją.', {
    group: 'wiezowiec',
    into: ['iglica'],
    visitors: 24,
    mood: 0.08,
    materials: {stal: 180, szklo: 80, kawa: 40}
  })
]
