import type {BuildingType} from '../buildings.ts'

/** Magazyny: miejsce jest osobne dla każdego towaru. Zasady w docs/SUROWCE.md. */
export const MAGAZYNY: readonly BuildingType[] = [
  {
    id: 'plac-skladowy',
    name: 'Plac za płotem',
    real: 'Skład budowlany',
    group: 'magazyn',
    size: 2,
    price: 1800,
    level: 2,
    magazyn: {miejsce: 300, towary: ['drewno', 'bale', 'deski', 'cegly', 'marmur', 'bambus'], tempo: 4},
    joke: 'Pies na łańcuchu, a brama zawsze otwarta.'
  },
  {
    id: 'halda',
    name: 'Hałda',
    group: 'magazyn',
    size: 2,
    price: 2200,
    level: 3,
    magazyn: {miejsce: 800, towary: ['wegiel', 'ruda', 'sol', 'obsydian'], tempo: 8},
    joke: 'Najwyższy szczyt w powiecie. Dzieci mają na nim sanki.'
  },
  {
    id: 'silos',
    name: 'Silos Zdzisława',
    real: 'Silos zbożowy',
    group: 'magazyn',
    size: 1,
    price: 3500,
    level: 4,
    magazyn: {miejsce: 600, towary: ['zboze', 'slonecznik', 'kawa', 'kakao', 'sol', 'herbata'], tempo: 8},
    joke: 'Zdzisław wie, ile tam jest. Nikomu nie powie.'
  },
  {
    id: 'chlodnia',
    name: 'Chłodnia „U Bałwana”',
    group: 'magazyn',
    size: 2,
    price: 9000,
    level: 5,
    magazyn: {
      miejsce: 500,
      towary: ['pierogi', 'miod', 'borowiki', 'jagody', 'zurawina', 'lod', 'kokosy', 'dynie', 'ryby', 'paprykarz'],
      tempo: 5
    },
    joke: 'Pracownicy przychodzą latem godzinę wcześniej.'
  },
  {
    id: 'sejf',
    name: 'Sejf pod kocem',
    real: 'Skarbiec',
    group: 'magazyn',
    size: 1,
    price: 12_000,
    level: 6,
    magazyn: {miejsce: 300, towary: ['bursztyn', 'bizuteria', 'obsydian', 'szklo', 'futra'], tempo: 2},
    joke: 'Szyfr to data urodzin prezesa. Prezes nie pamięta.'
  },
  {
    id: 'hala-magazyn',
    name: 'Hala na wszystko',
    real: 'Magazyn halowy',
    group: 'magazyn',
    size: 3,
    price: 18_000,
    level: 6,
    magazyn: {miejsce: 700, tempo: 8},
    joke: 'Regał 14, półka 3, karton bez opisu.'
  },
  {
    id: 'magazyn-port',
    name: 'Spichlerz na nabrzeżu',
    real: 'Magazyn portowy',
    group: 'magazyn',
    size: 3,
    price: 32_000,
    level: 8,
    nearWater: 4,
    river: true,
    magazyn: {miejsce: 1200, tempo: 14},
    joke: 'Mewy mają tu etaty.'
  },
  {
    id: 'centrum-log',
    name: 'Centrum Paczki Zaginionej',
    real: 'Centrum logistyczne',
    group: 'magazyn',
    size: 4,
    price: 140_000,
    level: 12,
    jobs: 50,
    materials: {stal: 120, cegly: 200},
    magazyn: {miejsce: 5000, tempo: 24},
    joke: 'Twoja przesyłka jest w sortowni. Od wtorku.'
  }
]
