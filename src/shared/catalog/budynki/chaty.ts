import type {BuildingType} from '../buildings.ts'

/** Od tego zaczyna każda wieś i każdy gracz: deski, papa i dobre chęci */
export const CHATY: readonly BuildingType[] = [
  {
    id: 'namiot',
    name: 'Namiot z plandeki',
    group: 'dom',
    size: 1,
    price: 60,
    level: 1,
    housing: 4,
    into: ['domekpalety', 'szopadeski'],
    joke: 'Trzy pokoje, jeśli się pochylić.'
  },
  {
    id: 'domekpalety',
    name: 'Domek z palet',
    group: 'dom',
    size: 1,
    price: 110,
    level: 1,
    housing: 5,
    into: ['szopadeski', 'papowka'],
    joke: 'Meble też z palet. I trochę obiad.'
  },
  {
    id: 'szopadeski',
    name: 'Szopa z desek',
    group: 'dom',
    size: 1,
    price: 120,
    level: 1,
    housing: 5,
    into: ['papowka', 'blaszak'],
    joke: 'Klimatyzacja przez każdą dziurę po sęku.'
  },
  {
    id: 'ziemianka',
    name: 'Ziemianka',
    group: 'dom',
    size: 1,
    price: 125,
    level: 1,
    housing: 5,
    into: ['norka', 'chalupa'],
    joke: 'Trawnik na dachu kosi koza.'
  },
  {
    id: 'kurnachata',
    name: 'Kurna chata',
    group: 'dom',
    size: 1,
    price: 150,
    level: 1,
    housing: 6,
    into: ['papowka', 'chalupa', 'goralski'],
    joke: 'Komina nie ma. Dym sam wie, którędy wyjść.'
  },
  {
    id: 'blaszak',
    name: 'Blaszak',
    group: 'dom',
    size: 1,
    price: 155,
    level: 1,
    housing: 6,
    into: ['papowka', 'chalupa', 'kontenerowy'],
    joke: 'Miał być garaż, ale szwagier zostawił kapcie.'
  },
  {
    id: 'papowka',
    name: 'Chata z papy',
    group: 'dom',
    size: 1,
    price: 160,
    level: 1,
    housing: 6,
    into: ['chalupa', 'kostkaprl'],
    joke: 'Dach trzyma się na cegle i na słowie honoru.'
  },
  {
    id: 'barakowoz',
    name: 'Barakowóz',
    group: 'dom',
    size: 1,
    price: 170,
    level: 1,
    housing: 6,
    into: ['holenderski', 'kontenerowy'],
    joke: 'Ekipa wróci w poniedziałek. Którykolwiek.'
  },
  {
    id: 'chalupa',
    name: 'Drewniana chałupa',
    group: 'dom',
    size: 1,
    price: 270,
    level: 2,
    housing: 8,
    into: ['kostkaprl', 'goralski'],
    joke: 'Kwiaty na ścianach, sernik w środku.'
  },
  {
    id: 'holenderski',
    name: 'Domek holenderski',
    group: 'dom',
    size: 1,
    price: 290,
    level: 2,
    housing: 8,
    into: ['kostkaprl', 'stodolanowa'],
    joke: 'W Holandii nikt takiego nie widział.'
  }
]

/** Z tych chat generator układa świeżą wieś: najbiedniejsze, jakie są, każda z innego materiału */
export const VILLAGE_HOMES: readonly string[] = ['papowka', 'szopadeski', 'blaszak', 'kurnachata', 'domekpalety']
