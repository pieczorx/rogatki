import type {Nowosc} from '../typy.ts'

/** Jazda autem, policja, piesi i ruch */
export default [
  {
    id: '0.14-auto-trzyma-sie-drogi',
    rodzaj: 'nowe',
    bilet: 'wolne',
    wielka: true,
    tytul: 'Auto trzyma się drogi',
    opis: 'W zakręcie pomaga skręcać, a przy dużej prędkości nie wypada za krawężnik. Zwolnij, żeby zjechać z drogi.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'auto'
  },
  {
    id: '0.14-drzwi-i-swiatla',
    rodzaj: 'lepsze',
    tytul: 'Zamknięte drzwi i światła stop',
    opis: 'Teslunia X i Delorian otwierają drzwi, gdy podejdziesz, a jeżdżą z zamkniętymi. Światła stop świecą tylko przy hamowaniu.',
    gdzie: [],
    obraz: 'teslunia'
  },
  {
    id: '0.14-auto-w-lesie',
    rodzaj: 'lepsze',
    tytul: 'Autem przez las',
    opis: 'Między drzewami da się przejechać, zatrzyma cię dopiero pień. Na polnych i brukowanych drogach jedzie się ciut szybciej.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: '0.14-pasek-lapania',
    rodzaj: 'lepsze',
    tytul: 'Widać, kiedy łapie cię policja',
    opis: 'Gdy radiowóz stoi przy tobie, pasek z kajdankami mówi, ile masz czasu. Spod wiaduktu nikogo na górze już nie złapią.',
    gdzie: [],
    obraz: 'znak'
  },
  {
    id: '0.14-auto-po-wypadku',
    rodzaj: 'lepsze',
    tytul: 'Auto wraca po wypadku',
    opis: 'Budzisz się w domu, a kartka mówi, gdzie zostało auto. Możesz je obejrzeć albo od razu wezwać lawetę.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: '0.14-piesi-uskakuja',
    rodzaj: 'lepsze',
    tytul: 'Piesi uskakują szybciej',
    opis: 'Przechodnie wcześniej odskakują przed autem i czekają przy zamkniętych rogatkach. No, prawie wszyscy.',
    gdzie: [],
    obraz: 'ludzie'
  },
  {
    id: '0.14-noca-pusto',
    rodzaj: 'lepsze',
    tytul: 'Nocą na ulicach jest pusto',
    opis: 'Po zmroku jeździ o dwie trzecie mniej aut, a rano wszyscy wracają na drogi.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: '0.14-podwozka-od-nieznajomego',
    rodzaj: 'lepsze',
    tytul: 'Poproś nieznajomego o podwózkę',
    opis: 'Przy jego aucie jest przycisk „Dodaj do znajomych”. Gdy przyjmie numer, od razu możesz z nim pojechać.',
    gdzie: [{panel: 'telefon'}],
    obraz: 'osoba'
  },
  {
    id: '0.14-jeden-licznik',
    rodzaj: 'naprawione',
    tytul: 'Jedna prędkość w całej grze',
    opis: 'Salon i baza wiedzy podają te same kilometry na godzinę, które widzisz na liczniku za kierownicą.',
    gdzie: [],
    obraz: 'znak'
  },
  {
    id: '0.14-bok-autobusu',
    rodzaj: 'naprawione',
    tytul: 'Bok autobusu tylko odpycha',
    opis: 'Groźny jest już tylko przód. A auto na wiadukcie nad torami nie zapada się w jezdnię.',
    gdzie: [],
    obraz: 'osoba'
  }
] as const satisfies readonly Nowosc[]
