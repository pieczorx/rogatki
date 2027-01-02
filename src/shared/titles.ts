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
  historie: {name: 'Główna Rola', stat: 'misje:historie', count: 11, what: 'części długich historii'},
  // Za wielkie cele po głównej liście
  milion: {name: 'Milionowy Konduktor', stat: 'pasazerowie', count: 1_000_000, what: 'przewiezieni ludzie'},
  skarbnik: {name: 'Skarbnik Kolei', stat: 'zarobek', count: 50_000_000, what: 'złotych z przewozów'},
  tragarz: {name: 'Tragarz Stulecia', stat: 'towary', count: 50_000, what: 'dowiezione towary'},
  hurtownik: {name: 'Znawca Wszystkich Towarów', stat: 'rodzaje-towarow', count: 32, what: 'rodzaje przewiezionych towarów'},
  torowiec: {name: 'Żelazna Ręka', stat: 'tory', count: 10_000, what: 'położone pola toru'},
  prad: {name: 'Człowiek pod Napięciem', stat: 'trakcja', count: 10_000, what: 'pola pod drutem'},
  drogowiec: {name: 'Asfalt pod Paznokciem', stat: 'drogi', count: 10_000, what: 'zbudowane pola dróg'},
  inwestor: {name: 'Inwestor z Rozmachem', stat: 'budynki', count: 250, what: 'postawione budynki'},
  wysoko: {name: 'Wyżej Już Nie Ma', stat: 'wiezowce', count: 20, what: 'postawione wieżowce'},
  cudotworca: {name: 'Cudotwórca', stat: 'cuda', count: 5, what: 'postawione cuda świata'},
  gospodarz: {name: 'Klucznik Wszystkich Domów', stat: 'czynsz', count: 10_000_000, what: 'złotych z czynszu'},
  klucze: {name: 'Pęk Kluczy do Miast', stat: 'miasta', count: 10, what: 'miejscowości pod opieką'},
  metropolia: {name: 'Serce Metropolii', stat: 'mieszkancy', count: 8000, what: 'mieszkańcy jednego miasta'},
  album: {name: 'Album bez Dziur', stat: 'stemple', count: 65, what: 'wszystkie stemple'},
  okazy: {name: 'Zna Ryby po Imieniu', stat: 'okazy', count: 20, what: 'rodzaje połowu'},
  krainy: {name: 'Obieżyświat', stat: 'krainy', count: 20, what: 'odwiedzone krainy'},
  cudownie: {name: 'Łowca Cudów', stat: 'cuda-natury', count: 16, what: 'zobaczone cuda natury'},
  przystanki: {name: 'Zawiadowca Dziesięciu Krain', stat: 'krainy-stacje', count: 10, what: 'krainy z przystankiem'},
  daleko: {name: 'Do Końca Linii', stat: 'dluga-linia', count: 1000, what: 'pola jednej linii'},
  ekspres: {name: 'Dziesięć Krain za Oknem', stat: 'ekspres', count: 10, what: 'krainy na jednej linii'},
  morza: {name: 'Od Morza do Morza', stat: 'morza', count: 1, what: 'kolej między morzami'},
  szalik: {name: 'Szalik i Klapki', stat: 'lod-palmy', count: 1, what: 'linia od lodu do palm'},
  przesiadki: {name: 'Mistrzostwo Przesiadki', stat: 'wezel', count: 4, what: 'rodzaje pojazdów w jednym miejscu'},
  gwiazdki: {name: 'Kolej Trzygwiazdkowa', stat: 'gwiazdki', count: 5, what: 'linie na trzy gwiazdki'},
  kazdemu: {name: 'Dla Każdego Coś', stat: 'trojki', count: 11, what: 'rodzaje misji po trzy razy'},
  sasiad: {name: 'Kolej po Sąsiedzku', stat: 'wspolne-linie', count: 3, what: 'linie do znajomych'},
  zegar: {name: 'Szybciej niż Zegar', stat: 'wyzwania', count: 10, what: 'wygrane wyzwania na czas'},
  filar: {name: 'Filar Serwera', stat: 'tygodnie', count: 5, what: 'cele tygodnia z twoją pomocą'}
} as const satisfies Record<string, Title>

export type TitleId = keyof typeof TITLES
export const TITLE_IDS = Object.keys(TITLES) as TitleId[]
export const titleOf = (id: TitleId): Title => TITLES[id]
