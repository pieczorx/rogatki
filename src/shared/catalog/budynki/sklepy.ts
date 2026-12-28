import type {BuildingType} from '../buildings.ts'

/** Sklepy, w których da się naprawdę coś kupić. Od lady z trzech desek po salon, w którym cenę podaje się szeptem. */
export const SKLEPY: readonly BuildingType[] = [
  {
    id: 'kram',
    name: 'Kram z desek',
    group: 'sklep',
    size: 1,
    price: 400,
    level: 1,
    jobs: 1,
    joke: 'Trzy deski, jedna szmata i ceny z głowy.'
  },
  {
    id: 'pamiatki',
    name: 'Pamiątki',
    group: 'sklep',
    size: 1,
    price: 1900,
    level: 2,
    jobs: 2,
    mood: 0.01,
    joke: 'Ciupaga znad morza i muszla z gór.'
  },
  {
    id: 'targ-krainy',
    name: 'Targ krainy',
    group: 'sklep',
    size: 2,
    price: 3200,
    level: 3,
    jobs: 10,
    mood: 0.04,
    joke: 'Wszystko prosto z pola. Które to pole, nikt nie mówi.'
  },
  {
    id: 'obuwniczy',
    name: 'Obuwniczy pod Butem',
    group: 'sklep',
    size: 1,
    price: 3600,
    level: 3,
    jobs: 3,
    joke: 'Prawy but na wystawie, lewy w dostawie.'
  },
  {
    id: 'cukiernia',
    name: 'Cukiernia Trzy Piętra',
    group: 'sklep',
    size: 1,
    price: 4400,
    level: 4,
    jobs: 4,
    mood: 0.03,
    joke: 'Dietę zaczyna się od poniedziałku. W poniedziałki nieczynne.'
  },
  {
    id: 'odziezowy',
    name: 'Odzieżowy',
    group: 'sklep',
    size: 1,
    price: 5200,
    level: 4,
    jobs: 4,
    joke: 'Rozmiar uniwersalny, czyli na nikogo.'
  },
  {
    id: 'kapelusznik',
    name: 'Kapelusznik',
    group: 'sklep',
    size: 1,
    price: 6200,
    level: 5,
    jobs: 3,
    mood: 0.02,
    joke: 'Tu nawet dach ma nakrycie głowy.'
  },
  {
    id: 'komis',
    name: 'Komis na trawie',
    group: 'sklep',
    size: 2,
    price: 7800,
    level: 5,
    jobs: 3,
    joke: 'Niebity, niemalowany, niejeżdżący.'
  },
  {
    id: 'ksiegarnia',
    name: 'Księgarnia',
    group: 'sklep',
    size: 1,
    price: 8600,
    level: 6,
    jobs: 3,
    mood: 0.04,
    joke: 'Parter kryminały, piętro romanse, strych instrukcje obsługi.'
  },
  {
    id: 'optyk',
    name: 'Optyk',
    group: 'sklep',
    size: 1,
    price: 9400,
    level: 6,
    jobs: 3,
    joke: 'Szyld musi być duży, bo klienci bez okularów nie trafiali.'
  },
  {
    id: 'poczta-paczki',
    name: 'Paczki do odbioru',
    group: 'sklep',
    size: 1,
    price: 12_000,
    level: 6,
    jobs: 3,
    joke: 'Uwaga, szkło. Brzęczy, znaczy jest.'
  },
  {
    id: 'zoologiczny',
    name: 'Zoologiczny',
    group: 'sklep',
    size: 1,
    price: 15_000,
    level: 7,
    jobs: 4,
    mood: 0.03,
    joke: 'Złota rybka spełnia życzenia od trzeciej wpłaty.'
  },
  {
    id: 'zabawki',
    name: 'Sklep z zabawkami',
    group: 'sklep',
    size: 1,
    price: 18_000,
    level: 7,
    jobs: 5,
    mood: 0.04,
    joke: 'Kolejki kupują dziadkowie. Dla wnuka, który się jeszcze nie urodził.'
  },
  {
    id: 'muzyczny',
    name: 'Sklep muzyczny',
    group: 'sklep',
    size: 1,
    price: 26_000,
    level: 8,
    jobs: 4,
    mood: 0.03,
    joke: 'Na bębnie wolno próbować do dwudziestej. Sąsiedzi liczą minuty.'
  },
  {
    id: 'sportowy',
    name: 'Sportowy',
    group: 'sklep',
    size: 2,
    price: 34_000,
    level: 8,
    jobs: 10,
    materials: {drewno: 20},
    joke: 'Karnet na siłownię gratis. Używany raz.'
  },
  {
    id: 'zegarmistrz',
    name: 'Zegarmistrz',
    group: 'sklep',
    size: 1,
    price: 48_000,
    level: 9,
    jobs: 2,
    mood: 0.02,
    materials: {bale: 15},
    joke: 'Zegarek będzie gotowy na wczoraj.'
  },
  {
    id: 'magazyn',
    name: 'Meblościan',
    group: 'sklep',
    size: 3,
    price: 72_000,
    level: 9,
    jobs: 60,
    visitors: 15,
    materials: {drewno: 60, stal: 20},
    joke: 'W pudełku brakuje jednej śruby. W każdym tej samej.'
  },
  {
    id: 'elektronika',
    name: 'Elektronika',
    group: 'sklep',
    size: 2,
    price: 95_000,
    level: 10,
    jobs: 16,
    materials: {szklo: 20, stal: 10},
    joke: 'Telefon wytrzymuje tydzień. W szufladzie.'
  },
  {
    id: 'delikatesy',
    name: 'Delikatesy',
    group: 'sklep',
    size: 2,
    price: 130_000,
    level: 11,
    jobs: 14,
    mood: 0.05,
    materials: {borowiki: 20, miod: 20, kawa: 10},
    joke: 'Szynkę kroi się tak cienko, że płaci się za zapach.'
  },
  {
    id: 'salon',
    name: 'Salon Fura',
    group: 'sklep',
    size: 3,
    price: 240_000,
    level: 12,
    jobs: 20,
    materials: {stal: 40, szklo: 40},
    joke: 'Zapach nowości w cenie. Dywaniki osobno.'
  },
  {
    id: 'salon-prad',
    name: 'Salon Bzyk',
    group: 'sklep',
    size: 3,
    price: 520_000,
    level: 15,
    jobs: 18,
    materials: {szklo: 60, stal: 40, bambus: 30},
    joke: 'Auta nie słychać. Słychać kierowcę, który o nim opowiada.'
  },
  {
    id: 'jubiler-lux',
    name: 'Jubiler Karat',
    group: 'sklep',
    size: 1,
    price: 780_000,
    level: 16,
    jobs: 4,
    mood: 0.03,
    materials: {bizuteria: 40, obsydian: 20},
    joke: 'Metki leżą odwrotnie, żeby nikt nie zemdlał.'
  },
  {
    id: 'dom-mody',
    name: 'Dom mody Szyk',
    group: 'sklep',
    size: 3,
    price: 2_400_000,
    level: 20,
    jobs: 45,
    mood: 0.08,
    visitors: 25,
    materials: {marmur: 80, szklo: 60, futra: 40},
    joke: 'Nowa kolekcja kosztuje tyle co mieszkanie i też nie ma kieszeni.'
  },
  {
    id: 'salon-lux',
    name: 'Salon Gablota',
    group: 'sklep',
    size: 3,
    price: 6_500_000,
    level: 25,
    jobs: 12,
    mood: 0.05,
    visitors: 20,
    materials: {szklo: 120, marmur: 100, obsydian: 60, stal: 100},
    joke: 'Trzysta na godzinę i próg zwalniający przy bramie.'
  }
]
