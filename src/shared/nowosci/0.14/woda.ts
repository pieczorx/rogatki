import type {Nowosc} from '../typy.ts'

/** Statki, promy, mosty zwodzone i autobusy */
export default [
  {
    id: '0.14-wiszenie-na-moscie',
    rodzaj: 'nowe',
    tytul: 'Most w górę, a ty na nim wisisz',
    opis: 'Gdy most zwodzony dzwoni, zejdź na brzeg. Kto nie zdąży, łapie się krawędzi i wisi, aż statek przepłynie.',
    gdzie: [{przycisk: 'most'}],
    obraz: 'zwodzony',
    wielka: true,
    bilet: 'wolne'
  },
  {
    id: '0.14-czy-sie-zmiesci',
    rodzaj: 'nowe',
    tytul: 'Czy ten statek się zmieści?',
    opis: 'Karta statku pokazuje jego wysokość i szerokość, mówi, czy przepłynie pod twoimi mostami, i ma znaczki: ludzie, towar, auta.',
    gdzie: [{panel: 'stocznia'}, {panel: 'statek'}, {przycisk: 'most'}],
    obraz: 'statek:holownik',
    bilet: 'wolne'
  },
  {
    id: '0.14-odplywaj',
    rodzaj: 'nowe',
    tytul: '„Odpływaj!” i prom rusza',
    opis: 'Płyniesz promem, a on stoi i czeka? Poproś kapitana przyciskiem „Odpływaj!”. Właściciel ma go też w papierach statku.',
    gdzie: [{panel: 'statek'}],
    obraz: 'statek:prom',
    bilet: 'wolne'
  },
  {
    id: '0.14-poduszkowiec-na-plazy',
    rodzaj: 'nowe',
    tytul: 'Poduszkowcem prosto na plażę',
    opis: 'Za sterem poduszkowca wyjedziesz na płaski brzeg i na lód. Szumi po swojemu, a karta mówi, na jakiej rzece się zmieści.',
    gdzie: [{rzecz: 'statek:poduszkowiec'}, {rzecz: 'statek:poducha'}],
    obraz: 'statek:poduszkowiec',
    bilet: 'wolne'
  },
  {
    id: '0.14-tlum-na-pokladzie',
    rodzaj: 'lepsze',
    tytul: 'Na promach widać pasażerów',
    opis: 'Im pełniejszy prom, tym więcej ludzi na pokładzie. Na dużym stoi ich nawet sześćdziesiąt.',
    gdzie: [{przycisk: 'prom'}],
    obraz: 'statek:fiord'
  },
  {
    id: '0.14-autobus-na-wiadukcie',
    rodzaj: 'naprawione',
    tytul: 'Autobusy i statki nie stają bez powodu',
    opis: 'Autobus przejeżdża wiadukt nad torami i zawsze wyjedzie z zajezdni. Auto na moście nie zatrzyma już statku.',
    gdzie: [],
    obraz: 'autobus'
  }
] as const satisfies readonly Nowosc[]
