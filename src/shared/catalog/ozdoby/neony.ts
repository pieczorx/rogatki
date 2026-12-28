import type {OzdobaType} from '../ozdoby.ts'

const group = 'neony'

type Rysunek = Pick<OzdobaType, 'id' | 'name' | 'price' | 'joke' | 'level'> & {color: string; effect?: 'puls' | 'iskry'}
/** Neon z rurki na ścianę: wszystkie świecą podobnie, różnią się rysunkiem */
const rysunek = ({color, effect, ...o}: Rysunek): OzdobaType => ({
  ...o,
  group,
  light: {color, r: 1.7, power: 1.15, ...(effect && {effect})},
  tint: true,
  mount: 'sciana',
  up: 0.66
})

export const NEONY: readonly OzdobaType[] = [
  {
    id: 'neon-napis',
    name: 'Neon z własnym napisem',
    group,
    price: 120,
    level: 2,
    light: {color: '#ff3f8e', r: 2, power: 1.2},
    tint: true,
    text: 22,
    mount: 'sciana',
    up: 0.72,
    joke: 'Przepali się dokładnie ta litera, po której zostanie coś brzydkiego.'
  },
  {
    id: 'neon-stojak',
    name: 'Neon na dwóch nogach',
    group,
    price: 140,
    level: 2,
    light: {color: '#33e1ff', r: 1.9, power: 1.2},
    tint: true,
    text: 22,
    solid: 0.04,
    wide: 0.4,
    joke: 'Dla tych, którzy mają już coś do powiedzenia, ale jeszcze nie mają ściany.'
  },
  {
    id: 'neon-strzala',
    name: 'Strzałka znad szosy',
    group,
    price: 190,
    level: 4,
    light: {color: '#ffcf7a', r: 2.2, power: 1.25, effect: 'iskry'},
    text: 16,
    solid: 0.04,
    wide: 0.2,
    joke: 'Kierowcy skręcają odruchowo i dopiero potem pytają, gdzie są.'
  },
  rysunek({
    id: 'neon-serce',
    name: 'Neonowe serce',
    price: 80,
    color: '#ff3355',
    effect: 'puls',
    joke: 'Bije mocniej, gdy ktoś płaci rachunek za prąd.'
  }),
  rysunek({
    id: 'neon-gwiazda',
    name: 'Neonowa gwiazda',
    price: 75,
    color: '#ffd84a',
    joke: 'Jedna gwiazdka. Tyle dostaliście w internecie.'
  }),
  rysunek({
    id: 'neon-strzalka',
    name: 'Neonowa strzałka',
    price: 70,
    color: '#ff9a2e',
    effect: 'puls',
    joke: 'Wskazuje coś ważnego. Co dokładnie, ustal po kupnie.'
  }),
  rysunek({
    id: 'neon-piorun',
    name: 'Neonowy piorun',
    price: 70,
    color: '#ffe83b',
    effect: 'iskry',
    joke: 'Dwa razy w to samo miejsce nie uderza, za to świeci co noc.'
  }),
  rysunek({id: 'neon-ksiezyc', name: 'Neonowy księżyc', price: 80, color: '#8fb4ff', joke: 'Zawsze w tej samej fazie: do zapłaty.'}),
  rysunek({id: 'neon-nuta', name: 'Neonowa nuta', price: 70, color: '#b06bff', joke: 'Gra cicho, w tonacji transformatora.'}),
  rysunek({
    id: 'neon-kawa',
    name: 'Neon kawiarni',
    price: 90,
    level: 2,
    color: '#ff8f4a',
    joke: 'Kawa w środku trochę słabsza od tej na szyldzie.'
  }),
  rysunek({
    id: 'neon-pizza',
    name: 'Neon pizzerii',
    price: 90,
    level: 2,
    color: '#ffd05a',
    joke: 'Sos czosnkowy płatny osobno. Światło też.'
  }),
  rysunek({
    id: 'neon-kufel',
    name: 'Neon karczmy',
    price: 90,
    level: 2,
    color: '#ffb52e',
    joke: 'Jedyny drogowskaz, który trafia do każdego.'
  }),
  rysunek({
    id: 'neon-lody',
    name: 'Neon lodziarni',
    price: 85,
    level: 2,
    color: '#ff8ad0',
    joke: 'Działa cały rok, lody od maja do pierwszej kałuży.'
  }),
  rysunek({id: 'neon-ryba', name: 'Neon smażalni', price: 85, level: 2, color: '#3fe0d0', joke: 'Cena za sto gramów, małym neonem niżej.'}),
  rysunek({
    id: 'neon-flaming',
    name: 'Neonowy flaming',
    price: 95,
    level: 3,
    color: '#ff5fa8',
    joke: 'Stoi na jednej nodze, bo na drugą zabrakło rurki.'
  }),
  rysunek({
    id: 'neon-palma',
    name: 'Neonowa palma',
    price: 95,
    level: 3,
    color: '#3dff9a',
    joke: 'Tropiki dla tych, którym urlop odrzucono.'
  }),
  rysunek({
    id: 'neon-kot',
    name: 'Neonowy kot',
    price: 100,
    level: 3,
    color: '#ff6be8',
    joke: 'Patrzy z góry, jak każdy kot, tylko zużywa prąd.'
  }),
  rysunek({
    id: 'neon-pociag',
    name: 'Neonowy parowóz',
    price: 120,
    level: 4,
    color: '#ff4b3e',
    joke: 'Jedyny skład, który zawsze jest na miejscu o czasie.'
  }),
  rysunek({
    id: 'neon-usta',
    name: 'Neonowe usta',
    price: 95,
    level: 3,
    color: '#ff2f5f',
    effect: 'puls',
    joke: 'Nic nie mówią, ale sąsiedzi i tak się domyślają.'
  })
]
