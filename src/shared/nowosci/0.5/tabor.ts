import type {Nowosc} from '../typy.ts'

/** Pociągi gracza: garaż, tabliczki i autobusy */
export default [
  {
    id: 'garaz',
    rodzaj: 'nowe',
    tytul: 'Garaż zamiast zagubionych pociągów',
    opis: 'Pojazd, dla którego nie ma toru, czeka w garażu z kursem i wagonami. Wybierz mu przystanek w panelu, a laweta go dowiezie.',
    gdzie: [{panel: 'pociagi'}, {panel: 'pociag'}],
    obraz: 'pociagi',
    wielka: true
  },
  {
    id: 'autobusy-z-miasta',
    rodzaj: 'nowe',
    tytul: 'Autobusy z twojego miasta',
    opis: 'Dwadzieścia jeden polskich autobusów: z Łodzi, Warszawy, Krakowa, Śląska, Gdańska i z dworca PKS.',
    gdzie: [{panel: 'sklep', karta: 'autobus'}],
    obraz: 'pojazd:ikarus-lodz',
    wielka: true
  },
  {
    id: 'numer-linii',
    rodzaj: 'nowe',
    tytul: 'Numer linii i cel na każdym pojeździe',
    opis: 'Tablica zmienia się razem z kursem, a ten sam kurs to ten sam numer. Własny wpiszesz w panelu pojazdu, w zakładce Kurs.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'tramwaj'
  },
  {
    id: 'czyj-to-pociag',
    rodzaj: 'nowe',
    tytul: 'Widać, czyj to pociąg',
    opis: 'Nick stoi pod nazwą cudzego pojazdu i na dużej mapie. Kliknij pociąg, a zobaczysz, do kogo należy.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'ludzie'
  },
  {
    id: 'sklep-ostrzega',
    rodzaj: 'lepsze',
    tytul: 'Sklep ostrzega przed zakupem',
    opis: 'Brak drutu, za krótki tor albo zajęty przystanek widać przed kupnem, razem z radą. Kupić i tak wolno.',
    gdzie: [{panel: 'sklep'}],
    obraz: 'siec'
  },
  {
    id: 'zmien-kierunek-e',
    rodzaj: 'naprawione',
    tytul: '„Zmień kierunek” słucha klawisza E',
    opis: 'E i T działają też przy otwartym panelu, a szybkie dwa naciśnięcia nie obracają pociągu z powrotem.',
    gdzie: [],
    obraz: 'pociagi'
  },
  {
    id: 'sprzedany-znika',
    rodzaj: 'naprawione',
    tytul: 'Sprzedany pociąg znika z listy',
    opis: 'Lista pojazdów i otwarty panel odświeżają się od razu, także wtedy, gdy sprzedajesz w drugiej karcie.',
    gdzie: [{panel: 'pociagi'}],
    obraz: 'moneta'
  }
] satisfies readonly Nowosc[]
