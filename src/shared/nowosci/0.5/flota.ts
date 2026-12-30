import type {Nowosc} from '../typy.ts'

/** Ciężarówki, wagony i magazyny do oglądania */
export default [
  {
    id: 'towar-widac',
    rodzaj: 'nowe',
    tytul: 'Towar widać gołym okiem',
    opis: 'Wagony i ciężarówki zapełniają się na oczach, a każdy towar wygląda inaczej. Nad składem przeczytasz, czego i ile wiezie.',
    gdzie: [],
    obraz: 'pojazd:towarowy-klonice',
    wielka: true
  },
  {
    id: 'ciezarowki',
    rodzaj: 'nowe',
    tytul: 'Piętnaście ciężarówek',
    opis: 'Postaw przy ulicy rampę dostawczą i kup na niej ciężarówkę: od Żuka i taczki po australijski pociąg drogowy.',
    gdzie: [{rzecz: 'przystanek:bus-rampa'}],
    obraz: 'pojazd:kamaz',
    wielka: true
  },
  {
    id: 'magazyn-pokazuje',
    rodzaj: 'nowe',
    tytul: 'Magazyn pokazuje, co w nim leży',
    opis: 'Hałda rośnie, sterty desek i cegieł przybywają, a w hali zapalają się kolejne bramy. Magazyny czekają w panelu Buduj.',
    gdzie: [{panel: 'budynki', karta: 'magazyn'}],
    obraz: 'budynek:plac-skladowy'
  },
  {
    id: 'suwnice-pracuja',
    rodzaj: 'nowe',
    tytul: 'Suwnice i dźwigi naprawdę pracują',
    opis: 'Na rampie leży tyle towaru, ile naprawdę czeka. Gdy coś się ładuje, ruszają suwnice, dźwigi i wózki widłowe.',
    gdzie: [{rzecz: 'przystanek:rail-ladownia'}, {rzecz: 'przystanek:rail-terminal'}],
    obraz: 'przystanek:rail-terminal'
  },
  {
    id: 'wagony-towarowe',
    rodzaj: 'nowe',
    tytul: 'Osiem nowych wagonów',
    opis: 'Klonice na kłody, koleba na rudę, silos na zboże, igloo na lód i cztery inne. Kupisz je na każdej stacji kolejowej.',
    gdzie: [{rzecz: 'pojazd:towarowy-koleba'}, {rzecz: 'pojazd:towarowy-igloo'}],
    obraz: 'pojazd:towarowy-koleba'
  },
  {
    id: 'ladownie-statkow',
    rodzaj: 'lepsze',
    tytul: 'Statki płyną z tym, co wzięły',
    opis: 'W ładowni barki i masowca widać prawdziwy towar, a kontenerowcowi przybywa pięter. Pusty statek wygląda na pusty.',
    gdzie: [{rzecz: 'statek:barka'}, {rzecz: 'statek:kontenerowiec'}],
    obraz: 'statek:kontenerowiec'
  }
] satisfies readonly Nowosc[]
