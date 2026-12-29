import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.4-promy',
    rodzaj: 'nowe',
    tytul: 'Promy i tramwaje wodne',
    opis: 'Postaw dwie przystanie nad tą samą wodą i kup statek. Trasę znajdzie sam, a ludzie przyjdą z domów przy brzegu.',
    gdzie: [{przycisk: 'prom'}],
    obraz: 'prom',
    wielka: true
  },
  {
    id: '0.4-auta-na-promie',
    rodzaj: 'nowe',
    tytul: 'Autem na prom',
    opis: 'Wjedź po rampie na pokład, przejdź się wzdłuż burty i zjedź na drugim brzegu. Mieszkańcy ustawiają się w kolejce za tobą.',
    gdzie: [{rzecz: 'przystanek:woda-rampa'}, {przycisk: 'prom'}],
    obraz: 'statek:prom',
    wielka: true
  },
  {
    id: '0.4-kapitan',
    rodzaj: 'nowe',
    tytul: 'Kapitan do wynajęcia',
    opis: 'W zakładce Kurs wskaż przystanie i zatrudnij kapitana. Pływa tak promem, statkiem wycieczkowym, a nawet barką z towarem.',
    gdzie: [{panel: 'statek', karta: 'kapitan'}],
    obraz: 'statek:tramwaj-wodny'
  },
  {
    id: '0.4-promy-swiata',
    rodzaj: 'nowe',
    tytul: 'Promy z całego świata',
    opis: 'Prom na linie, weneckie waporetto, prąd z fiordu i poduszkowiec przez kanał. Kupisz je w stoczni albo na przystani, z dowozem.',
    gdzie: [{panel: 'stocznia'}],
    obraz: 'statek:star-ferry'
  },
  {
    id: '0.4-przystanie',
    rodzaj: 'nowe',
    tytul: 'Jedenaście przystani',
    opis: 'Od paru desek po terminal z kasą. Jedne biorą auta, inne ściągają turystów, a na molo sprzedają gofry.',
    gdzie: [{panel: 'przystanki', karta: 'woda'}],
    obraz: 'przystanek:woda-latarnia'
  },
  {
    id: '0.4-promy-na-mapie',
    rodzaj: 'lepsze',
    tytul: 'Linie promów na mapie',
    opis: 'Duża mapa rysuje trasy twoich promów dokładnie tą wodą, którą płyną.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'mapa'
  },
  {
    id: '0.4-towar-nad-woda',
    rodzaj: 'lepsze',
    tytul: 'Fabryka bez torów, za to z widokiem',
    opis: 'Gdy obok nie ma stacji, fabryka wystawia towar na przystań. Zabierze go kuter albo barka z kapitanem.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'statek:barka'
  }
] satisfies readonly Nowosc[]
