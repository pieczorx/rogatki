import type {OzdobaType} from '../ozdoby.ts'

const group = 'ochrona'

/** Rzeczy na groźną pogodę. Przed czym i jak daleko chronią, mówi OCHRONA w shared/zywioly.ts. */
export const NA_ZYWIOLY: readonly OzdobaType[] = [
  {
    id: 'wal',
    name: 'Wał z worków',
    group,
    price: 90,
    level: 5,
    solid: 0.13,
    wide: 0.46,
    ciag: true,
    joke: 'Piasek z plaży, worki z ziemniaków, bohaterstwo z sąsiedztwa.'
  },
  {
    id: 'plotki',
    name: 'Płotki przeciwlawinowe',
    group,
    price: 140,
    level: 6,
    solid: 0.1,
    wide: 0.46,
    ciag: true,
    joke: 'Śnieg czyta tabliczkę „zakaz zjazdu” i stoi.'
  },
  {
    id: 'piorunochron',
    name: 'Piorunochron',
    group,
    price: 650,
    level: 8,
    solid: 0.09,
    joke: 'Cały dzień stoi na deszczu, żeby przyjąć jeden telefon z góry.'
  },
  {
    id: 'armatka',
    name: 'Armatka przeciwgradowa',
    group,
    price: 1100,
    level: 9,
    solid: 0.2,
    joke: 'Strzela w chmury. Chmury na razie nie oddają.'
  },
  {
    id: 'wentylator',
    name: 'Wielki wentylator',
    group,
    price: 1900,
    level: 10,
    solid: 0.24,
    joke: 'Tornado dmucha, on oddmuchuje. W upał i tak nikt go nie pożyczy.'
  }
]
