import type {Nowosc} from '../typy.ts'

/** Kursy, linie i kupowanie pojazdów */
export default [
  {
    id: '0.14-kilka-naraz',
    rodzaj: 'nowe',
    bilet: 'wolne',
    wielka: true,
    tytul: 'Kup kilka pojazdów od razu na linię',
    opis: 'W sklepie wybierz liczbę sztuk i swoją linię. Wyjadą po kolei, z kursem, numerem i maszynistą.',
    gdzie: [{panel: 'sklep'}],
    obraz: 'pojazd:ikarus-lodz'
  },
  {
    id: '0.14-linie-na-mapie',
    rodzaj: 'lepsze',
    tytul: 'Linie na mapie idą po torach i ulicach',
    opis: 'Każda ma swój kolor i numer, a strzałki pokazują kierunek. Przerywana kreska znaczy, że drogi tam brakuje.',
    gdzie: [{panel: 'mapa'}, {panel: 'pociag', karta: 'kurs'}],
    obraz: 'mapa'
  },
  {
    id: '0.14-odstepy',
    rodzaj: 'lepsze',
    tytul: 'Autobusy nie jeżdżą już parami',
    opis: 'Kto dogoni poprzednika ze swojej linii, czeka chwilę na przystanku. Tak samo robią tramwaje i pociągi.',
    gdzie: [{panel: 'pociag'}],
    obraz: 'autobus'
  },
  {
    id: '0.14-zly-przystanek',
    rodzaj: 'naprawione',
    tytul: 'Jeden zły przystanek nie kasuje kursu',
    opis: 'Lista zostaje, a kurs pokazuje, który przystanek przeszkadza i dlaczego. Możesz go zobaczyć albo wyrzucić.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'pociagi'
  },
  {
    id: '0.14-bez-tych',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Powiedz pociągowi, czego ma nie brać',
    opis: 'W kursie stuknij „Towar” przy przystanku i wybierz „Bez tych”. Resztę weźmie sam.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'towary'
  },
  {
    id: '0.14-swoje-przystanki',
    rodzaj: 'lepsze',
    tytul: 'Kurs układa się z twoich przystanków',
    opis: 'Cudzy dochodzi dopiero, gdy twoich brakuje, a pod jego nazwą widać, do kogo należy.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'maszynista'
  },
  {
    id: '0.14-kolejka-kursow',
    rodzaj: 'naprawione',
    tytul: 'Nowy kurs nie czeka na cudze',
    opis: 'Jeden bardzo długi kurs zatrzymywał układanie wszystkich innych i pojazdy stały. Teraz każdy szybko dostaje swój.',
    gdzie: [],
    obraz: 'pojazdy'
  },
  {
    id: '0.14-z-obu-stron',
    rodzaj: 'naprawione',
    tytul: 'Autobus kupisz po obu stronach ulicy',
    opis: 'Także na szerokiej drodze. Nowy stanie przy tym krawężniku, przy którym czekasz.',
    gdzie: [{przycisk: 'autobus'}],
    obraz: 'stacja'
  },
  {
    id: '0.14-dlugi-sklad',
    rodzaj: 'lepsze',
    tytul: 'Długi pociąg przewiniesz kółkiem myszy',
    opis: 'Działa też przeciąganie i strzałki na brzegach, więc dojdziesz do każdego wagonu.',
    gdzie: [{panel: 'pociag', karta: 'sklad'}],
    obraz: 'pojazd:towarowy-res'
  }
] as const satisfies readonly Nowosc[]
