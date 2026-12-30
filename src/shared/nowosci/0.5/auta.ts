import type {Nowosc} from '../typy.ts'

/** Auta, autobusy i policja */
export default [
  {
    id: '0.5-ucieczka',
    rodzaj: 'nowe',
    tytul: 'Policję da się zgubić',
    opis: 'Zniknij radiowozom z oczu za domami, w lesie albo w tunelu i zwolnij. Zielony pasek mówi, ile brakuje do spokoju.',
    gdzie: [],
    obraz: 'auto',
    wielka: true
  },
  {
    id: '0.5-szambiarka',
    rodzaj: 'nowe',
    tytul: 'Szambiarka ma pełną beczkę',
    opis: 'Podjedź nią pod czyjś dom i wylej, co trzeba. Właściciel dowie się, od kogo ten prezent, i posprząta jednym kliknięciem.',
    gdzie: [],
    obraz: 'dom'
  },
  {
    id: '0.5-radiowozy',
    rodzaj: 'lepsze',
    tytul: 'Radiowozy jeżdżą z głową',
    opis: 'Jeden siedzi ci na ogonie, drugi zajeżdża drogę. Mocno trafiony staje na kilka sekund, ale taranowanie słono kosztuje.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: '0.5-silniki-jednosladow',
    rodzaj: 'naprawione',
    tytul: 'Motocykl wreszcie warczy',
    opis: 'Motocykle, skutery i reszta pojazdów z silnikiem mają własny dźwięk, słyszalny też dla ludzi obok.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: '0.5-auto-na-trasie-autobusu',
    rodzaj: 'naprawione',
    tytul: 'Zaparkowane auto nie zatrzyma autobusu',
    opis: 'Pasażerowie przepychają je raz, na wolne miejsce obok jezdni. Auto tam zostaje i widać je u wszystkich.',
    gdzie: [],
    obraz: 'autobus'
  },
  {
    id: '0.5-laweta-na-droge',
    rodzaj: 'naprawione',
    tytul: 'Laweta z wody odwozi na drogę',
    opis: 'Utopione auto czeka przy drodze, z której da się odjechać, a ty stoisz obok niego.',
    gdzie: [],
    obraz: 'droga'
  },
  {
    id: '0.5-kto-potracil',
    rodzaj: 'lepsze',
    tytul: 'Wypadek mówi, co cię trafiło',
    opis: 'Po spotkaniu z autobusem nikt nie opowiada już o torach. Pociąg, tramwaj, ciężarówka i radiowóz mają własne komentarze.',
    gdzie: [],
    obraz: 'przejazd'
  }
] satisfies readonly Nowosc[]
