import type {Wersja} from './typy.ts'

export default {
  id: '0.11.3',
  nazwa: 'Więcej na każdym poziomie',
  dzien: '2027-01-02',
  opis: 'Pojazdów, przystanków, aut i statków wolno mieć tym więcej, im wyższy masz poziom. Co już masz, zostaje twoje.',
  nowosci: [
    {
      id: '0.11.3-limity',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Limity rosną razem z poziomem',
      opis: 'Zaczynasz od 12 pojazdów, na 33. poziomie masz ich 40, a dalej coraz więcej, bez końca. Przystanków wolno mieć dwa razy tyle.',
      gdzie: [{panel: 'cele'}],
      obraz: 'pociagi',
      wielka: true
    },
    {
      id: '0.11.3-ile-mam',
      rodzaj: 'lepsze',
      tytul: 'Widać, ile pojazdów jeszcze kupisz',
      opis: 'Nad listą jest, ile masz i ile wolno. Gdy miejsca zabraknie, gra powie, od którego poziomu będzie więcej.',
      gdzie: [{panel: 'pociagi'}],
      obraz: 'maszynista'
    },
    {
      id: '0.11.3-zlecenia',
      rodzaj: 'lepsze',
      tytul: 'Więcej zleceń i misji naraz',
      opis: 'Trzy na początek i jedno więcej co dziesięć poziomów. Tak samo rośnie liczba paczek od kuriera.',
      gdzie: [{panel: 'zlecenia'}, {panel: 'misje'}],
      obraz: 'misja'
    }
  ]
} satisfies Wersja
