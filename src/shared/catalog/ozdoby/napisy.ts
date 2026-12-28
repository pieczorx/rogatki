import type {OzdobaType} from '../ozdoby.ts'

const group = 'tablice'

/** Tabliczki, na których pisze się samemu. Za zwykłe złotówki; tablice z własną grafiką są w tablice.ts. */
export const NAPISY: readonly OzdobaType[] = [
  {id: 'tabliczka', name: 'Tabliczka na kołku', group, price: 25, text: 40, solid: 0.04, joke: 'Napisz „uwaga pies”. Pies nieobowiązkowy.'},
  {
    id: 'drogowskaz',
    name: 'Drewniany drogowskaz',
    group,
    price: 35,
    text: 24,
    solid: 0.03,
    joke: 'Wskazuje kierunek z pewnością siebie taksówkarza.'
  },
  {id: 'potykacz', name: 'Potykacz z kredą', group, price: 32, text: 60, solid: 0.09, joke: 'Nazwa zobowiązuje. Uważaj na piszczele.'},
  {
    id: 'kamien-napis',
    name: 'Kamień z napisem',
    group,
    price: 55,
    level: 2,
    text: 30,
    solid: 0.09,
    wide: 0.13,
    joke: 'Kto w prawo pójdzie, ten zapłaci. Kto w lewo, też.'
  },
  {
    id: 'szyld',
    name: 'Szyld na wysięgniku',
    group,
    price: 60,
    level: 2,
    tint: true,
    color: '#23493c',
    text: 18,
    mount: 'sciana',
    up: 0.62,
    joke: 'Skrzypi na wietrze jak w porządnym westernie.'
  },
  {
    id: 'tablica-sciana',
    name: 'Tabliczka na ścianę',
    group,
    price: 30,
    tint: true,
    color: '#1d3a6b',
    text: 30,
    mount: 'sciana',
    up: 0.4,
    joke: '„Tu mieszkał, żył i narzekał”.'
  },
  {
    id: 'transparent',
    name: 'Transparent',
    group,
    price: 48,
    level: 2,
    tint: true,
    color: '#f3efe6',
    text: 44,
    gap: true,
    solid: 0.03,
    wide: 0.45,
    joke: 'Hasło, dwa kije i gotowe zgromadzenie.'
  },
  {
    id: 'tablica-ogloszen',
    name: 'Tablica ogłoszeń',
    group,
    price: 65,
    level: 2,
    text: 90,
    solid: 0.03,
    wide: 0.24,
    joke: 'Sołtys ogłasza, wiatr roznosi.'
  },
  {
    id: 'tablica-led',
    name: 'Świecąca tablica',
    group,
    price: 210,
    level: 4,
    light: {color: '#ffb02e', r: 1.8, power: 1.15},
    tint: true,
    text: 48,
    solid: 0.04,
    wide: 0.34,
    joke: 'Data, godzina i imieniny. Dwa z trzech się zgadzają.'
  },
  {
    id: 'dymek',
    name: 'Dymek z komiksu',
    group,
    price: 80,
    level: 3,
    light: {color: '#fff4dc', r: 1.5, power: 1},
    text: 40,
    solid: 0.04,
    joke: 'Postaw obok krasnala i niech się wypowie.'
  },
  {
    id: 'pomnik-napis',
    name: 'Pomnik z miejscem na zasługi',
    group,
    price: 340,
    level: 6,
    text: 50,
    solid: 0.15,
    joke: 'Zasługi dopisujesz sam. Tak jak wszyscy.'
  }
]
