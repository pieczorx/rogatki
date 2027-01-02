import {TOOL_LEVEL} from '../shared/balance.ts'
import {goalAt} from '../shared/goals.ts'
import type {Me} from '../shared/protocol.ts'

/** Wystarczy jedno z trojga: cel już o to poprosił, poziom jest dość wysoki albo gracz robił to wcześniej na własną rękę */
interface Kiedy {
  cel?: string
  poziom?: number
  juz?: (me: Pick<Me, 'level' | 'stats' | 'phone' | 'orders' | 'misje' | 'gears' | 'zapasy'> & Partial<Pick<Me, 'sekrety'>>) => unknown
}

/**
 * Kiedy przycisk z półki narzędzi, opcja na karcie albo ikona obok mapki pierwszy raz pokazuje się na ekranie. Puste jest od początku.
 * Ktoś bez grosza widział kiedyś semafor, mijankę i krowę, a nie widział, od czego zacząć.
 */
export const OD_KIEDY: Readonly<Record<string, Kiedy>> = {
  // Półka
  budynki: {},
  dzialka: {},
  mapa: {},
  burz: {cel: 'kram', poziom: 2, juz: me => me.stats.budynki},
  stacja: {cel: 'przystanek', poziom: 3, juz: me => me.stats.stacje},
  tory: {cel: 'pierwszy-tor', poziom: 3, juz: me => me.stats.tory},
  // Przełącznik na karcie torów: przy pierwszej linii drugi tor tylko opróżniłby portfel
  'drugi-tor': {cel: 'pasazerowie', poziom: 3, juz: me => me.stats.linia},
  pociagi: {cel: 'pasazerowie', poziom: 3, juz: me => me.stats.linia || me.stats.pojazdy || me.stats.auta || me.stats.statki},
  // Kopalnie wchodzą od drugiego poziomu, ale na wierzchu mają stać dopiero, gdy działa już pierwsza linia
  surowce: {cel: 'trzy', poziom: 3, juz: me => Object.keys(me.zapasy ?? {}).length},
  finanse: {cel: 'czynsz', poziom: 2},
  droga: {cel: 'trzy', poziom: 3, juz: me => me.stats.drogi},
  ozdoby: {cel: 'kierowca', poziom: 4},
  most: {cel: 'most', poziom: 3, juz: me => me.stats.mosty},
  mijanka: {cel: 'maszynista', poziom: 3, juz: me => me.stats.maszynisci},
  // Ma sens dopiero, gdy stoją dwa budynki z towarem, a do tego prowadzi cel z cegielnią
  tasma: {cel: 'towary', poziom: 4, juz: me => Object.keys(me.zapasy ?? {}).length},
  // Ulic nie trzeba budować, więc autobus wchodzi zaraz po pierwszym pociągu
  autobus: {cel: 'kierowca', poziom: 3, juz: me => me.stats.autobusy},
  // Najtańsza przeprawa kosztuje tyle, ile pierwszy porządny pociąg
  prom: {cel: 'most', poziom: 4, juz: me => me.stats.statki},
  tramwaj: {cel: 'tramwaj', poziom: 4, juz: me => me.stats.tramwaje},
  semafor: {cel: 'semafor', poziom: 4, juz: me => me.stats.semafory},
  znak: {cel: 'semafor', poziom: 4, juz: me => me.stats.semafory},
  // Kto ma tory, ten od tego poziomu może kupić pociąg na prąd, a bez drutu stałby w miejscu
  trakcja: {cel: 'trakcja', poziom: 6, juz: me => me.stats.trakcja || (me.level >= TOOL_LEVEL.trakcja && me.stats.tory)},
  krowa: {cel: 'ryba', poziom: 5},
  // Ikony obok mapki i menu telefonu
  widok: {},
  misje: {},
  czat: {},
  cele: {},
  // Razem z pierwszym celem, w którym trzeba do sklepu trafić
  sklepy: {cel: 'kram', poziom: 2},
  ekran: {},
  utkniecie: {},
  // Kto dopiero zaczyna, ma najwięcej pytań
  wiki: {},
  ustawienia: {},
  kalendarz: {cel: 'czynsz', poziom: 2},
  // Pierwszy strój zmienia się w ciucholandzie, więc szafa ma sens dopiero po nim
  postac: {cel: 'drugi', poziom: 2, juz: me => me.stats.gacie},
  // Gestów uczą też misje, a koło zna je wszystkie
  gesty: {cel: 'gest', poziom: 3, juz: me => me.stats.gesty || me.misje.some(m => !m.offer && m.steps[m.step]?.co === 'gest')},
  telefon: {cel: 'znajomi', poziom: 3, juz: me => me.phone},
  // Na pierwszym poziomie kurs kosztuje tyle, co cały majątek
  taxi: {cel: 'znajomi', poziom: 3},
  album: {cel: 'zdjecie', poziom: 3, juz: me => me.stats.zdjecia},
  sekrety: {cel: 'zdjecie', poziom: 3, juz: me => me.sekrety?.length},
  zdjecie: {cel: 'zdjecie', poziom: 3, juz: me => me.stats.zdjecia},
  zlecenia: {cel: 'zlecenie', poziom: 3, juz: me => me.stats.zlecenia || me.orders.length},
  ranking: {cel: 'burmistrz', poziom: 3},
  garaz: {cel: 'osobiste', poziom: 3, juz: me => me.gears.length},
  // Te mają w skrótach własny warunek: pusty plecak i garaż bez auta
  nowosci: {},
  banery: {},
  bilet: {},
  plecak: {},
  kompas: {},
  auta: {},
  statki: {}
}

export type Postep = Pick<Me, 'goal' | 'level' | 'stats' | 'phone' | 'orders' | 'misje' | 'gears' | 'zapasy'> & Partial<Pick<Me, 'sekrety'>>

export function odkryte(id: string, me: Postep | null): boolean {
  const {cel, poziom, juz} = OD_KIEDY[id] ?? {}
  if (cel === undefined && poziom === undefined) return true
  if (!me) return false
  return (cel !== undefined && me.goal >= goalAt(cel)) || (poziom !== undefined && me.level >= poziom) || !!juz?.(me)
}
