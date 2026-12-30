import type {Stat} from './goals.ts'

/** Tytuł pod imieniem: dostaje się go na zawsze, gdy licznik dojdzie do progu */
interface Title {
  name: string
  stat: Stat
  count: number
  /** Za co, w kilku słowach */
  what: string
}

export const TITLES = {
  szlabany: {name: 'Postrach Szlabanów', stat: 'uratowani', count: 20, what: 'uratowani kierowcy'},
  grzyby: {name: 'Grzybiarz Roku', stat: 'grzyby', count: 25, what: 'grzyby w koszu'},
  chomik: {name: 'Chomik Zawodowy', stat: 'znaleziska', count: 120, what: 'znalezione rzeczy'},
  zguby: {name: 'Biuro Rzeczy Znalezionych', stat: 'zguby', count: 15, what: 'zguby spod torów'},
  ryby: {name: 'Utrapienie Ryb', stat: 'ryby', count: 25, what: 'złowione ryby'},
  smieci: {name: 'Sanepid Wodny', stat: 'smieci', count: 8, what: 'śmieci z wody'},
  zdjecia: {name: 'Paparazzi z Peronu', stat: 'zdjecia', count: 25, what: 'stemple w albumie'},
  sniezki: {name: 'Pewna Ręka', stat: 'trafienia', count: 25, what: 'celne rzuty'},
  tarcza: {name: 'Ruchomy Cel', stat: 'trafiony', count: 15, what: 'przyjęte pomidory i śnieżki'},
  prezenty: {name: 'Mikołaj po Sezonie', stat: 'prezenty', count: 10, what: 'rozdane prezenty'},
  dusza: {name: 'Dusza Peronu', stat: 'gesty', count: 60, what: 'gesty do ludzi'},
  wyscigi: {name: 'Szybciej niż Pociąg', stat: 'wygrane', count: 5, what: 'wygrane wyścigi'},
  zlecenia: {name: 'Od Wszystkiego', stat: 'zlecenia', count: 20, what: 'wykonane zlecenia'},
  golebie: {name: 'Mediator Gołębi', stat: 'golebie', count: 30, what: 'przekonane gołębie'},
  sensacje: {name: 'Naoczny Świadek', stat: 'sensacje', count: 5, what: 'zdjęcia sensacji'},
  perony: {name: 'Legenda Peronu', stat: 'pasazerowie', count: 3000, what: 'przewiezieni ludzie'},
  mapa: {name: 'Człowiek bez Mapy', stat: 'odkryte', count: 400, what: 'odkryte kawałki'},
  krety: {name: 'Kret Honorowy', stat: 'tunele', count: 5, what: 'przebite góry'},
  ucieczki: {name: 'Duch Obwodnicy', stat: 'ucieczki', count: 3, what: 'zgubione pościgi'},
  szczyty: {name: 'Kozica Honorowa', stat: 'szczyty', count: 8, what: 'zdobyte szczyty'},
  misje: {name: 'Człowiek do Wszystkiego', stat: 'misje', count: 30, what: 'zrobione misje'},
  legenda: {name: 'Legenda Gminy', stat: 'misje', count: 120, what: 'zrobione misje'},
  poslaniec: {name: 'Poczta Jednoosobowa', stat: 'misje:poslaniec', count: 8, what: 'misje posłańca'},
  zwierzaki: {name: 'Głowa Zagrody', stat: 'misje:zwierzaki', count: 8, what: 'misje ze zwierzętami'},
  tropiciel: {name: 'Nos do Spraw', stat: 'misje:tropiciel', count: 8, what: 'misje tropiciela'},
  kolejowe: {name: 'Prawa Ręka Zawiadowcy', stat: 'misje:kolej', count: 8, what: 'misje kolejowe'},
  kuchnia: {name: 'Chochla Honorowa', stat: 'misje:kuchnia', count: 8, what: 'misje kuchenne'},
  wyczyny: {name: 'Medal z Ziemniaka', stat: 'misje:wyczyny', count: 8, what: 'misje sportowe'},
  towarzyskie: {name: 'Dusza Towarzystwa', stat: 'misje:towarzyskie', count: 8, what: 'misje towarzyskie'},
  przyroda: {name: 'Nocna Zmiana', stat: 'misje:przyroda', count: 8, what: 'misje w nocy i w lesie'},
  kierowca: {name: 'Taksówka z Charakterem', stat: 'misje:kierowca', count: 8, what: 'misje za kółkiem'},
  rece: {name: 'Taśma i Sznurek', stat: 'misje:rece', count: 8, what: 'misje złotej rączki'},
  historie: {name: 'Główna Rola', stat: 'misje:historie', count: 11, what: 'części długich historii'}
} as const satisfies Record<string, Title>

export type TitleId = keyof typeof TITLES
export const TITLE_IDS = Object.keys(TITLES) as TitleId[]
export const titleOf = (id: TitleId): Title => TITLES[id]
