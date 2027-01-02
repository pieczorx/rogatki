import type {Nowosc} from '../typy.ts'

/** Tory, przejazdy, perony i pociągi */
export default [
  {
    id: '0.14-przejazdy',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Każdy przejazd da się zmienić',
    opis: 'Przycisk w panelu pokazuje wszystkie rodzaje z ceną. Wrócisz też do prostszego albo przebudujesz całą linię naraz.',
    gdzie: [{panel: 'przejazd'}],
    obraz: 'przejazd',
    wielka: true
  },
  {
    id: '0.14-ruch-prawostronny',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Dwa tory od razu ze znakami',
    opis: 'Nowa para torów prowadzi pociągi prawą stroną, więc nie spotykają się nos w nos. Wyłączysz to przy układaniu.',
    gdzie: [{przycisk: 'tory'}],
    obraz: 'znak'
  },
  {
    id: '0.14-tor-na-stacji',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Wybierz tor na stacji',
    opis: 'Na końcu linii pociąg sam wjeżdża na wolny tor. W kursie możesz mu wybrać jeden na stałe.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'przystanek:rail-kladka'
  },
  {
    id: '0.14-kurs-ostrzega',
    rodzaj: 'lepsze',
    tytul: 'Kurs ostrzega przed zatorem',
    opis: 'Zanim pociąg ruszy, powie, kto jedzie z przeciwka i gdzie postawić mijankę. Pokaże też przerwę w torze.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'mijanka'
  },
  {
    id: '0.14-wiadukt-pod-reka',
    rodzaj: 'lepsze',
    tytul: 'Wiadukt pod ręką',
    opis: 'Gdy tor trafi na przeszkodę, przycisk wiaduktu już nie ucieka, a klawisz G otwiera go od razu.',
    gdzie: [{przycisk: 'tory'}, {przycisk: 'most'}],
    obraz: 'wiadukt'
  },
  {
    id: '0.14-luki',
    rodzaj: 'lepsze',
    tytul: 'Łuki mają znaczenie',
    opis: 'Szybki pociąg zwalnia na ostrym zakręcie. Podgląd toru powie ci, kiedy zacząć skręcać wcześniej.',
    gdzie: [{przycisk: 'tory'}],
    obraz: 'tory'
  },
  {
    id: '0.14-tory-poprawki',
    rodzaj: 'naprawione',
    tytul: 'Poprawki na torach',
    opis: 'Szlaban czeka na ostatni wagon, pod wiadukt wjedzie też tor łukiem, a zamknięte tory mówią, kto po nich jeździ.',
    gdzie: [],
    obraz: 'semafor'
  }
] as const satisfies readonly Nowosc[]
