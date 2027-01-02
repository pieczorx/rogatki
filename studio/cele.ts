import {celePory, numerPory} from '../src/shared/cele/czasowe.ts'
import {KAMIENIE_STAT, ktoryProg} from '../src/shared/cele/kamienie.ts'
import type {CeleGracza, CelTygodnia, LiniaZGwiazdkami} from '../src/shared/cele/typy.ts'
import {GOALS, type Stat} from '../src/shared/goals.ts'

// Zmyślone cele do podglądu interfejsu

/** Liczniki kogoś, kto gra od miesięcy */
export const licznikiPoLiscie = (): Partial<Record<Stat, number>> => ({
  pasazerowie: 759_000,
  zarobek: 11_200_000,
  towary: 14_171,
  tory: 5888,
  trakcja: 4619,
  stacje: 61,
  budynki: 135,
  czynsz: 5_470_000,
  drogi: 3619,
  odkryte: 691,
  ryby: 10,
  znaleziska: 124,
  misje: 19,
  zlecenia: 4,
  uratowani: 1,
  sensacje: 4,
  handel: 10,
  golebie: 14,
  'krainy-stacje': 7
})

export const poLiscie = (q: URLSearchParams): boolean => Number(q.get('cel')) >= GOALS.length

/** ?nowy=1: jeszcze nic nie zrobił, ?zegar=1: wyzwanie i gmina w toku, ?rozdzial=7: tyle rozdziałów za nim */
export function udawaneCele(q: URLSearchParams, miasto: {x: number; y: number}): CeleGracza {
  const pusto: CeleGracza = {teraz: [], ile: 0, wymiana: 0, kamienie: {}, gminaPo: 0, wyzwaniePo: 0, ukryte: []}
  if (!poLiscie(q)) return pusto
  const nowy = q.has('nowy')
  const minuty = (n: number): number => Date.now() + n * 60_000
  const pora = numerPory(Date.now())
  return {
    ...pusto,
    ile: nowy ? 0 : Number(q.get('rozdzial') ?? 2) * 5 + 3,
    teraz: [
      {id: 'milion-ludzi', stat: 'pasazerowie', ile: 1_000_000},
      {id: 'sensacje-10', stat: 'sensacje', ile: 10},
      {id: 'krainy-stacje-10', stat: 'krainy-stacje', ile: 10}
    ],
    wymiana: nowy ? 0 : minuty(11),
    kamienie: Object.fromEntries(KAMIENIE_STAT.map(stat => [stat, ktoryProg(stat, licznikiPoLiscie()[stat] ?? 0)])),
    pora: {nr: pora, id: celePory(pora)[0]!.id, od: 8},
    gmina: {
      a: {id: 1, name: 'Kozia Wólka', x: miasto.x, y: miasto.y},
      b: {id: 2, name: 'Nowa Huczwa', x: miasto.x + 120, y: miasto.y + 60},
      ...(q.has('zegar') && {do: minuty(31)})
    },
    wyzwanie: {id: 'tlok', ile: 1000, ...(q.has('zegar') && {od: 758_580, do: minuty(6.4)})},
    ukryte: nowy ? [] : ['zestaw-z-dna', 'pieszo-szybciej', 'trojaczki']
  }
}

/** Środkowy cel właśnie się zaliczył */
export const poZrobieniu = (c: CeleGracza): CeleGracza => ({
  ...c,
  ile: c.ile + 1,
  teraz: [c.teraz[0]!, c.teraz[2]!, {id: 'ryby-50', stat: 'ryby', ile: 50}]
})

export const udawanyTydzien = (moje: number): CelTygodnia => ({
  nr: 2974,
  stat: 'pasazerowie',
  cel: 250_000,
  suma: 120_560 + moje,
  moje,
  prog: 250,
  do: Date.now() + 3.4 * 86_400_000
})

export const udawaneGwiazdki = (): LiniaZGwiazdkami[] => [
  {
    linia: '7',
    warstwa: 'rail',
    od: 'Kozia Wólka Zdrój',
    do: 'Nowa Huczwa',
    pojazdy: 3,
    tlok: 0.81,
    zarobek: 2140,
    punktualnosc: 0.94,
    pola: 312
  },
  {
    linia: '2',
    warstwa: 'tram',
    od: 'Rynek',
    do: 'Pętla za Cmentarzem Parasoli',
    pojazdy: 5,
    tlok: 0.66,
    zarobek: 310,
    punktualnosc: 0.9,
    pola: 48
  },
  {linia: '113', warstwa: 'bus', od: 'Szkoła', do: 'Basen', pojazdy: 1, tlok: 0.22, zarobek: 95, punktualnosc: 0.97, pola: 31},
  {linia: '', warstwa: 'woda', od: 'Przystań', do: 'Wyspa', pojazdy: 1, tlok: 0.4, zarobek: 720, punktualnosc: 0.71, pola: 160}
]
