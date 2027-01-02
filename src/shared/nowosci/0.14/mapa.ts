import type {Nowosc} from '../typy.ts'

/** Mapa, telefon, taksówka i teksty */
export default [
  {
    id: '0.14-taksowka',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Zamów taksówkę',
    opis: 'Wybierz cel w telefonie albo na mapie i od razu zobacz cenę. Szybciej jeździ tylko pociąg, a znajomi obok jadą za darmo.',
    gdzie: [{panel: 'taxi'}, {panel: 'mapa'}],
    obraz: 'taksowka',
    wielka: true
  },
  {
    id: '0.14-szukaj',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Szukaj na mapie i jedź do znajomych',
    opis: 'Wpisz nazwę miasta, budynku, przystanku albo imię. „Nawiguj” prowadzi ulicami także w aucie i nadąża za kimś, kto się rusza.',
    gdzie: [{panel: 'mapa'}, {panel: 'telefon'}],
    obraz: 'mapa'
  },
  {
    id: '0.14-utkniecie',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Pomoc, gdy nie da się ruszyć',
    opis: 'Postać wcisnęła się między ściany? Po chwili gra sama podsunie przycisk i postawi ją w najbliższym wolnym miejscu.',
    // Ten przycisk od razu przenosi postać, a zdrowej nikt przenosić nie chce, więc nowość do niego nie prowadzi
    gdzie: [],
    obraz: 'zaulek'
  },
  {
    id: '0.14-wsiadanie',
    rodzaj: 'lepsze',
    tytul: 'Widać, do czego zaraz wsiądziesz',
    opis: 'Okienko na peronie ma duży numer linii i kierunek. Gdy stoją dwa pojazdy naraz, wybierasz jednym kliknięciem.',
    gdzie: [],
    obraz: 'pociagi'
  },
  {
    id: '0.14-brzeg-ekranu',
    rodzaj: 'lepsze',
    tytul: 'Widok przesuwa się przy brzegu ekranu',
    opis: 'Z narzędziem w ręku dotknij myszą brzegu, a widok pojedzie w tę stronę. Szybkość i wyłącznik są w ustawieniach.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'mysz'
  },
  {
    id: '0.14-mapa-drobne',
    rodzaj: 'naprawione',
    tytul: 'Płynniejsza mapa i jaśniejsza strzałka',
    opis: 'Widać, dokąd prowadzi strzałka i kiedy czeka. Podgląd znajomego nie gaśnie, a w wodzie gra mówi, czemu nie da się budować.',
    gdzie: [],
    obraz: 'oko'
  }
] as const satisfies readonly Nowosc[]
