import type {Wersja} from './typy.ts'

/** Towar nie przechodzi już sam do sąsiada: noszą go tragarze albo wozi taśma, docs/TRANSPORT.md */
export default {
  id: '0.11.9',
  nazwa: 'Towar w dobrych rękach',
  dzien: '2027-01-02',
  opis: 'Towar między zakładami, magazynami i rampami noszą teraz tragarze albo wozi taśma. Widać każdą sztukę.',
  nowosci: [
    {
      id: '0.11.9-tragarze',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Towar noszą tragarze',
      opis: 'Zatrudnij ich w panelu kopalni, fabryki, magazynu, targu albo rampy, do 20 na trasę. Płacisz tylko za to, co przeniosą.',
      gdzie: [{panel: 'stacja'}, {panel: 'budynek'}],
      obraz: 'tragarz',
      wielka: true
    },
    {
      id: '0.11.9-tasma',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Taśma wozi towar za darmo',
      opis: 'Przeciągnij ją od ściany do ściany, najdalej na 60 pól. Bramki postawią się same, a pod ulicą przejdzie przepustem.',
      gdzie: [{przycisk: 'tasma'}],
      obraz: 'tasma',
      wielka: true
    },
    {
      id: '0.11.9-podlacz',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Jeden przycisk podłącza wszystko',
      opis: '„Transport” mówi, co tu wchodzi i wychodzi. „Podłącz, co trzeba” sam zatrudni tragarzy na brakujących trasach.',
      gdzie: [{panel: 'stacja'}, {panel: 'budynek'}],
      obraz: 'budynek:cegielnia'
    },
    {
      id: '0.11.9-stare-polaczenia',
      rodzaj: 'lepsze',
      tytul: 'Stare połączenia mają już tragarzy',
      opis: 'Gdzie towar dotąd sam przechodził z miejsca na miejsce, ktoś go teraz nosi. Ruchliwą trasę możesz zamienić na taśmę.',
      gdzie: [{panel: 'surowce'}, {przycisk: 'surowce'}],
      obraz: 'budynek:magazyn'
    },
    {
      id: '0.11.9-baner',
      rodzaj: 'lepsze',
      tytul: 'Zapłacony baner już się nie zgubi',
      opis: 'Gra przypomina o nim, aż go postawisz albo klikniesz „Nie teraz”. Potem czeka w menu, pod „Moje banery”.',
      gdzie: [{przycisk: 'banery'}, {panel: 'baner'}],
      obraz: 'baner'
    },
    {
      id: '0.11.9-wiki-szuka',
      rodzaj: 'naprawione',
      tytul: 'Wiki znajdzie nawet burgera w złocie',
      opis: 'Wpisz nazwę, a wynik zaprowadzi prosto do tej rzeczy. Przy rzeczach ze sklepów i strojach jest też, gdzie je kupisz.',
      gdzie: [{przycisk: 'wiki'}],
      obraz: 'wiki'
    }
  ]
} satisfies Wersja
