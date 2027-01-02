import type {BuildingType} from '../buildings.ts'

/** Dystrybutory, ładowarki i wodór: stanowisko po stanowisku. Pod daszek (`.`) wjeżdża auto, a stanowisko stoi obok. */
export const PALIWA: readonly BuildingType[] = [
  // Benzyna
  {
    id: 'dystrybutor-prl',
    name: 'Dystrybutor z zegarem',
    group: 'paliwo',
    size: 1,
    fuel: 'benzyna',
    needs: ['paliwo'],
    zbiornik: 60,
    price: 900,
    level: 2,
    joke: 'Wskazówka idzie sama. Czasem do przodu.'
  },
  {
    id: 'dystrybutor',
    name: 'Dystrybutor Do Pełna',
    group: 'paliwo',
    size: 1,
    fuel: 'benzyna',
    fast: 2,
    needs: ['paliwo'],
    zbiornik: 120,
    price: 3200,
    level: 4,
    joke: 'Zawsze wychodzi o grosz za dużo.'
  },
  {
    id: 'szybki-slupek',
    name: 'Szybki słupek',
    group: 'paliwo',
    size: 1,
    fuel: 'benzyna',
    fast: 4,
    needs: ['paliwo'],
    zbiornik: 200,
    price: 8800,
    level: 8,
    joke: 'Leje tak, że tir kończy przed kierowcą.'
  },
  // Prąd
  {
    id: 'gniazdko',
    name: 'Gniazdko z garażu',
    group: 'paliwo',
    size: 1,
    fuel: 'prad',
    price: 700,
    level: 3,
    joke: 'Do rana się naładuje. Nie wiadomo, do którego.'
  },
  {
    id: 'slupek-miejski',
    name: 'Słupek miejski',
    group: 'paliwo',
    size: 1,
    fuel: 'prad',
    fast: 2,
    price: 2600,
    level: 5,
    joke: 'Działa z aplikacją. Z tą drugą aplikacją.'
  },
  {
    id: 'superladowajka',
    name: 'Superładowajka',
    group: 'paliwo',
    size: 1,
    fuel: 'prad',
    fast: 5,
    price: 12_500,
    level: 10,
    joke: 'Kawa stygnie wolniej, niż auto się ładuje.'
  },
  {
    id: 'megapasek',
    name: 'Pasek megaładowarek',
    group: 'paliwo',
    size: 1,
    fuel: 'prad',
    fast: 8,
    price: 31_000,
    level: 14,
    joke: 'Gdy rusza, w całej gminie przygasa światło.'
  },
  // Wodór
  {
    id: 'wodor-slupek',
    name: 'Słupek z kosmosu',
    group: 'paliwo',
    size: 1,
    fuel: 'wodor',
    price: 24_000,
    level: 12,
    joke: 'Syczy, mrozi i nie pachnie niczym.'
  },
  {
    id: 'wodor-kule',
    name: 'Kule z wodorem',
    group: 'paliwo',
    size: 2,
    fuel: 'wodor',
    fast: 2,
    price: 68_000,
    level: 16,
    joke: 'Tabliczka prosi, żeby nie grać tu w kręgle.'
  },
  // Dachy: krawędź do krawędzi, więc kilka obok siebie to jeden duży
  {id: 'wiata-1', name: 'Daszek mały', group: 'paliwo', size: 1, plan: ['.'], price: 1100, level: 3, joke: 'Pada tylko z boku.'},
  {
    id: 'wiata-2',
    name: 'Daszek średni',
    group: 'paliwo',
    size: 2,
    plan: ['..', '..'],
    price: 3900,
    level: 5,
    joke: 'Jedna noga, za to na środku.'
  },
  {
    id: 'wiata-3',
    name: 'Daszek wielki',
    group: 'paliwo',
    size: 3,
    plan: ['...', '...', '...'],
    price: 8200,
    level: 7,
    joke: 'Widać go z obwodnicy, a czasem i obwodnicę.'
  },
  {
    id: 'wiata-solarna',
    name: 'Daszek na słońce',
    group: 'paliwo',
    size: 2,
    plan: ['..', '..'],
    price: 11_000,
    level: 9,
    joke: 'Produkuje prąd i cień, w zależności od pogody.'
  },
  {
    id: 'wiata-chmura',
    name: 'Daszek z chmury',
    group: 'paliwo',
    size: 2,
    plan: ['..', '..'],
    price: 19_000,
    level: 12,
    joke: 'Nadmuchany. Tak samo jak faktura za niego.'
  },
  // Reszta stacji
  {
    id: 'pylon',
    name: 'Pylon z cenami',
    group: 'paliwo',
    size: 1,
    price: 2200,
    level: 4,
    joke: 'Ceny zmieniają się szybciej niż żarówki.'
  },
  {
    id: 'kiosk-stacja',
    name: 'Kiosk z hot dogami',
    group: 'paliwo',
    size: 1,
    price: 5400,
    level: 4,
    jobs: 4,
    joke: 'Sos czosnkowy, wiadro, płyn i kawa na drogę.'
  },
  {
    id: 'myjnia-zetony',
    name: 'Szczotki na żetony',
    group: 'paliwo',
    size: 1,
    plan: ['.'],
    price: 4800,
    level: 5,
    joke: 'Żeton kończy się zawsze na drugim błotniku.'
  },
  {
    id: 'kompresor',
    name: 'Kompresor i odkurzacz',
    group: 'paliwo',
    size: 1,
    price: 650,
    level: 3,
    joke: 'Powietrze gratis. Na razie.'
  }
]
