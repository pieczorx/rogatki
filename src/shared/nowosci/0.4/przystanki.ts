import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'katalog-przystankow',
    rodzaj: 'nowe',
    tytul: 'Katalog przystanków',
    opis: 'Wybierz narzędzie „Przystanek” i kliknij „Inny rodzaj”. Jeden przyciąga turystów, inny mieści pięć wagonów, a na trzecim zatrudnisz kogoś za pół ceny.',
    gdzie: [{panel: 'przystanki'}, {przycisk: 'stacja'}],
    obraz: 'przystanek:rail-zegar',
    wielka: true
  },
  {
    id: 'przystanki-autobusowe',
    rodzaj: 'nowe',
    tytul: 'Przystanki autobusowe',
    opis: 'Stają przy każdej zwykłej ulicy i obsługują obie strony naraz. Jest zatoka, pętla z zapiekankami i wielka truskawka.',
    gdzie: [{panel: 'przystanki', karta: 'bus'}, {przycisk: 'stacja'}],
    obraz: 'przystanek:bus-truskawka',
    wielka: true
  },
  {
    id: 'przebudowa-przystanku',
    rodzaj: 'lepsze',
    tytul: 'Przebudowa do wyboru',
    opis: 'Panel przystanku pokazuje, na co go przebudować, co zyskasz i co stracisz. Dopłacasz różnicę, a ludzie i kursy zostają.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'przystanek:rail-stacyjka'
  },
  {
    id: 'przystanek-ma-obrys',
    rodzaj: 'naprawione',
    tytul: 'Dworzec nie wchodzi już w sąsiada',
    opis: 'Większy przystanek zajmuje więcej pól i widać je przed budową. Gdy coś stoi na drodze, „Pokaż, co przeszkadza” prowadzi tam kamerę.',
    gdzie: [{panel: 'stacja'}, {przycisk: 'stacja'}],
    obraz: 'przystanek:rail-glowny'
  },
  {
    id: 'dlugie-perony',
    rodzaj: 'nowe',
    tytul: 'Perony na cały skład',
    opis: 'Peron bez końca i duże dworce mieszczą pociąg z pięcioma wagonami. Im więcej drzwi przy peronie, tym krótszy postój.',
    gdzie: [{rzecz: 'przystanek:rail-dlugi'}, {panel: 'przystanki', karta: 'rail'}],
    obraz: 'przystanek:rail-dlugi'
  },
  {
    id: 'dwie-kolejki',
    rodzaj: 'lepsze',
    tytul: 'Każda strona ma swoją kolejkę',
    opis: 'Ludzie czekają po tej stronie, z której odjeżdża ich kurs. Dwa liczniki nad przystankiem mówią, w którą stronę brakuje miejsc.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'ludzie'
  }
] satisfies readonly Nowosc[]
