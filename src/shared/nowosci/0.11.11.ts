import type {Wersja} from './typy.ts'

export default {
  id: '0.11.11',
  nazwa: 'Więcej miejsca dla dużych kolei',
  dzien: '2027-01-02',
  opis: 'Pojazdów, przystanków, aut i statków wolno mieć o jedną czwartą więcej, więc pełny tabor znowu może rosnąć.',
  nowosci: [
    {
      id: '0.11.11-pojazdy',
      rodzaj: 'lepsze',
      tytul: 'Kupisz więcej pojazdów',
      opis: 'Na 33. poziomie masz miejsce na 50 pojazdów zamiast 40, a na początku na 15 zamiast 12. Przystanków wolno mieć dwa razy tyle.',
      gdzie: [{panel: 'pociagi'}, {panel: 'cele'}],
      obraz: 'pociagi',
      wielka: true
    },
    {
      id: '0.11.11-garaz',
      rodzaj: 'lepsze',
      tytul: 'Więcej aut i statków',
      opis: 'Zaczynasz od pięciu miejsc na auta i pięciu na statki. Od 10. poziomu weźmiesz też więcej zleceń i misji naraz.',
      gdzie: [{panel: 'auta'}, {panel: 'statki'}],
      obraz: 'auto'
    }
  ]
} satisfies Wersja
