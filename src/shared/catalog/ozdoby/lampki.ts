import type {OzdobaType} from '../ozdoby.ts'

const group = 'lampki'

/** Lampki do ogrodu, na ścianę i dla żartu; większość świeci każdym kolorem */
export const LAMPKI: readonly OzdobaType[] = [
  {
    id: 'hju-kula',
    name: 'Kula Hju',
    group,
    price: 40,
    light: {color: '#8f6bff', r: 1.7, power: 1.2},
    tint: true,
    solid: 0.09,
    joke: 'Szesnaście milionów kolorów, a i tak będzie fioletowa.'
  },
  {
    id: 'hju-kostka',
    name: 'Kostka Hju',
    group,
    price: 45,
    light: {color: '#ff4f9a', r: 1.7, power: 1.2},
    tint: true,
    solid: 0.1,
    joke: 'Da się na niej usiąść. Da się też potem wstać w innym kolorze.'
  },
  {
    id: 'hju-tasma',
    name: 'Taśma Hju do ziemi',
    group,
    price: 35,
    light: {color: '#3fd8ff', r: 1.2, power: 1},
    tint: true,
    wide: 0.45,
    joke: 'Wyznacza drogę do domu, gdy pamięć już nie wyznacza.'
  },
  {
    id: 'hju-slup',
    name: 'Słup Hju',
    group,
    price: 75,
    level: 2,
    light: {color: '#45ffb0', r: 2, power: 1.25},
    tint: true,
    solid: 0.05,
    joke: 'Kosmici pytali, czy to do ładowania. Nie wyprowadzaj ich z błędu.'
  },
  {
    id: 'hju-panele',
    name: 'Plaster Hju na ścianę',
    group,
    price: 90,
    level: 3,
    light: {color: '#ffb02f', r: 1.7, power: 1.15},
    tint: true,
    mount: 'sciana',
    joke: 'Pszczoły czują się obrażone, ale streamerzy zachwyceni.'
  },
  {
    id: 'listwa',
    name: 'Taśma LED pod gzyms',
    group,
    price: 40,
    light: {color: '#5a7bff', r: 1.6, power: 1.1},
    tint: true,
    mount: 'sciana',
    up: 0.74,
    joke: 'Kleju starczy do pierwszego deszczu, uroku do pierwszego sąsiada.'
  },
  {
    id: 'w-ziemi',
    name: 'Oczko w ziemi',
    group,
    price: 20,
    light: {color: '#eaf2ff', r: 0.95, power: 1},
    tint: true,
    joke: 'Patrzy na ciebie z trawnika i nie mruga pierwsze.'
  },
  {
    id: 'kolek',
    name: 'Lampka na kołku',
    group,
    price: 12,
    light: {color: '#ffdf9e', r: 0.8, power: 0.95},
    tint: true,
    joke: 'Sadzi się w kwietniu, zbiera w październiku, baterie przez cały rok.'
  },
  {
    id: 'girlanda',
    name: 'Girlanda z żarówek',
    group,
    price: 55,
    light: {color: '#ffc777', r: 1.8, power: 1.15},
    tint: true,
    gap: true,
    solid: 0.03,
    wide: 0.48,
    joke: 'Zamienia każde podwórko w wesele, na którym nikt nie zna młodych.'
  },
  {
    id: 'girlanda-kolor',
    name: 'Girlanda z festynu',
    group,
    price: 55,
    light: {color: '#ffb58a', r: 1.7, power: 1.1},
    gap: true,
    solid: 0.03,
    wide: 0.48,
    joke: 'Gdy zgaśnie jedna żarówka, gasną wszystkie i orkiestra.'
  },
  {
    id: 'kurtyna',
    name: 'Kurtyna gwiazd',
    group,
    price: 95,
    level: 3,
    light: {color: '#dbe8ff', r: 1.8, power: 1.1, effect: 'iskry'},
    tint: true,
    gap: true,
    solid: 0.03,
    wide: 0.46,
    joke: 'Rozplątywanie zajęło dłużej niż budowa domu.'
  },
  {
    id: 'kinkiet',
    name: 'Kinkiet z klatki schodowej',
    group,
    price: 25,
    light: {color: '#ffd596', r: 1.6, power: 1.1},
    mount: 'sciana',
    joke: 'Pamięta trzy pokolenia lokatorów i ani jednego elektryka.'
  },
  {
    id: 'dworkowy',
    name: 'Kinkiet dworkowy',
    group,
    price: 65,
    level: 2,
    light: {color: '#ffc06a', r: 1.9, power: 1.2, effect: 'swieca'},
    mount: 'sciana',
    joke: 'Dodaje domowi dwieście lat historii i jednego ducha.'
  },
  {
    id: 'gora-dol',
    name: 'Kinkiet góra-dół',
    group,
    price: 55,
    level: 2,
    light: {color: '#fff0d2', r: 1.5, power: 1.15},
    tint: true,
    mount: 'sciana',
    joke: 'Obowiązkowy przy szarej elewacji i tujach.'
  },
  {
    id: 'lampa-fabryczna',
    name: 'Lampa znad bramy',
    group,
    price: 45,
    light: {color: '#ffd08a', r: 2, power: 1.2},
    mount: 'sciana',
    up: 0.66,
    joke: 'Oświetla wejście do warsztatu, w którym nikt nie odbiera.'
  },
  {
    id: 'jarzeniowka',
    name: 'Jarzeniówka',
    group,
    price: 22,
    light: {color: '#e4fff2', r: 1.7, power: 1.05, effect: 'iskry'},
    mount: 'sciana',
    joke: 'Brzęczy w fis-moll. Migotanie w cenie.'
  },
  {
    id: 'kreslarska',
    name: 'Lampka kreślarska XXL',
    group,
    price: 85,
    level: 2,
    light: {color: '#ffe2a6', r: 1.9, power: 1.25},
    color: '#d8453a',
    solid: 0.09,
    joke: 'Gdy nikt nie patrzy, podskakuje. Gdy ktoś patrzy, też by chciała.'
  },
  {
    id: 'salonowa',
    name: 'Lampa babci',
    group,
    price: 70,
    level: 2,
    light: {color: '#ffb26a', r: 1.8, power: 1.15},
    tint: true,
    solid: 0.08,
    joke: 'Pachnie szarlotką, choć stoi na dworze.'
  },
  {
    id: 'lawa',
    name: 'Lampa lawa',
    group,
    price: 95,
    level: 3,
    light: {color: '#ff5a2e', r: 1.6, power: 1.2, effect: 'puls'},
    tint: true,
    solid: 0.06,
    joke: 'Nie rób nic. Patrz. Minęły trzy godziny.'
  },
  {
    id: 'dysko',
    name: 'Kula dyskotekowa',
    group,
    price: 240,
    level: 5,
    light: {color: '#ff6be0', r: 3.4, power: 1.5, cone: 0.42, effect: 'obrot'},
    tint: true,
    solid: 0.1,
    joke: 'Remiza pożyczyła i nie chce oddać. Do ciebie trafiła ta druga.'
  },
  {
    id: 'laser',
    name: 'Laser z remizy',
    group,
    price: 260,
    level: 6,
    light: {color: '#3dff6a', r: 1.8, power: 1.3, effect: 'puls'},
    tint: true,
    solid: 0.07,
    joke: 'Nie celuj w samoloty, w koty ani w proboszcza.'
  },
  {
    id: 'kogut',
    name: 'Kogut bez radiowozu',
    group,
    price: 120,
    level: 4,
    light: {color: '#3f7bff', r: 3, power: 1.6, cone: 0.5, effect: 'obrot'},
    tint: true,
    solid: 0.05,
    joke: 'Kierowcy zwalniają, zanim zrozumieją dlaczego.'
  },
  {
    id: 'sygnalizator',
    name: 'Prywatna sygnalizacja',
    group,
    price: 140,
    level: 3,
    light: {color: '#ff8f5a', r: 1.3, power: 0.9},
    solid: 0.05,
    joke: 'Czerwone i zielone naraz. Radź sobie.'
  },
  {
    id: 'ksiezyc',
    name: 'Księżyc na podstawce',
    group,
    price: 110,
    level: 3,
    light: {color: '#fff3cf', r: 2.2, power: 1.2},
    tint: true,
    solid: 0.13,
    joke: 'Ten prawdziwy złożył reklamację o wykorzystanie wizerunku.'
  },
  {
    id: 'grzyby-swietlne',
    name: 'Świecące muchomory',
    group,
    price: 60,
    level: 2,
    light: {color: '#ff5a4a', r: 1.4, power: 1.1},
    tint: true,
    solid: 0.09,
    joke: 'Grzybiarze omijają je łukiem. Grzybiarze po dwóch piwach nie.'
  },
  {
    id: 'sloik',
    name: 'Słoik ze świetlikami',
    group,
    price: 38,
    light: {color: '#d6ff5a', r: 1.2, power: 1, effect: 'puls'},
    tint: true,
    solid: 0.055,
    joke: 'Pracują na zlecenie. O świcie strajkują.'
  },
  {
    id: 'tulipan',
    name: 'Tulipan na prąd',
    group,
    price: 32,
    light: {color: '#ff6f8f', r: 1.1, power: 1.05},
    tint: true,
    solid: 0.03,
    joke: 'Nie więdnie, nie pachnie i kosztuje dwa złote miesięcznie.'
  },
  {
    id: 'kaktus',
    name: 'Kaktus z neonu',
    group,
    price: 85,
    level: 3,
    light: {color: '#4dff8f', r: 1.7, power: 1.15},
    tint: true,
    solid: 0.08,
    joke: 'Podlewać prądem raz na nigdy.'
  },
  {
    id: 'kaczuszka',
    name: 'Kaczuszka nocna',
    group,
    price: 48,
    level: 2,
    light: {color: '#ffd52e', r: 1.4, power: 1.1},
    tint: true,
    solid: 0.09,
    joke: 'Pomaga szukać błędów. Wysłucha, nie oceni, zaświeci.'
  },
  {
    id: 'swiatlowod',
    name: 'Światłowód z odpustu',
    group,
    price: 58,
    level: 2,
    light: {color: '#7f9bff', r: 1.3, power: 1.1, effect: 'tecza'},
    tint: true,
    solid: 0.07,
    joke: 'Jedyny światłowód, jaki dotarł do tej wsi.'
  },
  {
    id: 'bazarowa',
    name: 'Lampiony z bazaru',
    group,
    price: 130,
    level: 4,
    light: {color: '#ff9a4a', r: 2.2, power: 1.25},
    tint: true,
    solid: 0.05,
    joke: 'Sprzedawca zszedł z ceny o połowę i nadal na tobie zarobił.'
  },
  {
    id: 'spodek',
    name: 'Lampa z orbity',
    group,
    price: 290,
    level: 6,
    light: {color: '#8dffb0', r: 2.2, power: 1.5, effect: 'puls'},
    tint: true,
    solid: 0.1,
    joke: 'Porywa krowy tylko wzrokiem.'
  }
]
