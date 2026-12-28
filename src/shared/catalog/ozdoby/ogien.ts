import type {OzdobaType} from '../ozdoby.ts'

const group = 'ogien'
const effect = 'swieca'

/** Wszystko, co się pali, choć nic się nie zajmuje */
export const OGIEN: readonly OzdobaType[] = [
  {
    id: 'swieczka',
    name: 'Świeczka na talerzyku',
    group,
    price: 8,
    light: {color: '#ffa648', r: 0.9, power: 0.95, effect},
    color: '#f4ead2',
    solid: 0.05,
    joke: 'Na wypadek awarii prądu albo nagłej romantyczności.'
  },
  {
    id: 'swiece-trzy',
    name: 'Trzy świece',
    group,
    price: 18,
    light: {color: '#ffa648', r: 1.2, power: 1, effect},
    color: '#c8443c',
    solid: 0.09,
    joke: 'Pachną „nocą w Tatrach”, czyli mokrym psem i oscypkiem.'
  },
  {
    id: 'znicz',
    name: 'Znicz',
    group,
    price: 10,
    light: {color: '#ff5136', r: 1, power: 1, effect},
    tint: true,
    solid: 0.05,
    joke: 'Pali się trzy dni. W listopadzie cztery, z szacunku.'
  },
  {
    id: 'kaganek',
    name: 'Kaganek oświaty',
    group,
    price: 14,
    light: {color: '#ffb04f', r: 1.1, power: 1, effect},
    solid: 0.06,
    joke: 'Niesiony przez pokolenia, odłożony przez nauczyciela na przerwie.'
  },
  {
    id: 'naftowa',
    name: 'Lampa naftowa',
    group,
    price: 34,
    light: {color: '#ffb85a', r: 1.5, power: 1.1, effect},
    color: '#2f6f8f',
    solid: 0.05,
    joke: 'Wynalazł ją Polak. Od tamtej pory czekamy na następny raz.'
  },
  {
    id: 'pochodnia',
    name: 'Pochodnia',
    group,
    price: 22,
    light: {color: '#ff8a2e', r: 1.8, power: 1.2, effect},
    solid: 0.035,
    joke: 'Widły sprzedawane osobno.'
  },
  {
    id: 'tiki',
    name: 'Pochodnia z Hawajów',
    group,
    price: 30,
    level: 2,
    light: {color: '#ff9a3c', r: 1.6, power: 1.15, effect},
    solid: 0.035,
    joke: 'Odstrasza komary. Komary o tym nie wiedzą.'
  },
  {
    id: 'lampion',
    name: 'Czerwony lampion',
    group,
    price: 48,
    level: 2,
    light: {color: '#ff5a2e', r: 1.8, power: 1.15, effect},
    tint: true,
    solid: 0.045,
    joke: 'Przynosi szczęście i ćmy, zwykle w tej kolejności.'
  },
  {
    id: 'ognisko',
    name: 'Ognisko',
    group,
    price: 40,
    light: {color: '#ff842a', r: 2.6, power: 1.45, effect},
    solid: 0.15,
    joke: 'Ktoś zaraz wyjmie gitarę. Masz jeszcze czas uciec.'
  },
  {
    id: 'koksownik',
    name: 'Koksownik',
    group,
    price: 44,
    level: 2,
    light: {color: '#ff6d22', r: 2.2, power: 1.35, effect},
    solid: 0.1,
    joke: 'Zima trzyma, czajnik na wierzchu, telewizja w drodze.'
  },
  {
    id: 'brzuchacz',
    name: 'Kominek z brzuszkiem',
    group,
    price: 95,
    level: 3,
    light: {color: '#ff8430', r: 1.9, power: 1.25, effect},
    solid: 0.13,
    joke: 'Grzeje kolana i nic poza nimi.'
  },
  {
    id: 'kandelabr',
    name: 'Kandelabr hrabiego',
    group,
    price: 85,
    level: 3,
    light: {color: '#ffb052', r: 1.8, power: 1.15, effect},
    solid: 0.07,
    joke: 'Hrabia zszedł z obrazu tylko po niego i zaraz wraca.'
  },
  {
    id: 'misa',
    name: 'Misa z ogniem',
    group,
    price: 130,
    level: 4,
    light: {color: '#ff8a34', r: 2.6, power: 1.45, effect},
    solid: 0.14,
    joke: 'Olimpiady nie będzie, ale znicz już jest.'
  },
  {
    id: 'tort-urodzinowy',
    name: 'Tort na dwieście lat',
    group,
    price: 70,
    level: 2,
    light: {color: '#ffb866', r: 1.6, power: 1.15, effect},
    color: '#ef8fae',
    solid: 0.17,
    joke: 'Świeczek zabrakło w sklepie, więc jest ich symboliczne sześć.'
  },
  {
    id: 'kominek-ogrodowy',
    name: 'Kominek bez domu',
    group,
    price: 220,
    level: 5,
    light: {color: '#ff8a34', r: 2.4, power: 1.35, effect},
    solid: 0.2,
    joke: 'Na resztę domu zabrakło, za to ciepło idzie w kosmos.'
  }
]
