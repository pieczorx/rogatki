/** Model w salonie: skład na kawałku toru, auto na obrotnicy albo coś, na czym siedzi postać gościa. Czyta to też strona, więc bez Three.js. */
export interface Eksponat {
  id: string
  sklad?: readonly string[]
  auto?: string
  /** Osobisty pojazd z `GEARS` */
  jazda?: true
  /** Kolor ściany, na której tle stoi */
  tlo: string
  /** Odległość kamery, wysokość celu i kąt, pod którym model wygląda najlepiej */
  daleko: number
  cel: number
  kat: number
}

/** Kolejność i klucze takie same jak przyciski pod obrazem */
export const EKSPONATY = [
  {id: 'drezyna', sklad: ['drezyna'], tlo: '#f2bd45', daleko: 3.5, cel: 0.34, kat: 34},
  {id: 'kon', jazda: true, tlo: '#ee9f78', daleko: 2.35, cel: 0.36, kat: 50},
  {id: 'pm36', sklad: ['pm36', 'wagon-ryflak'], tlo: '#78bdae', daleko: 7, cel: 0.62, kat: 52},
  {id: 'tandem', jazda: true, tlo: '#95b6e6', daleko: 2.4, cel: 0.34, kat: 56},
  {id: 'maluch', auto: '#d8322a', tlo: '#a9c97c', daleko: 1.95, cel: 0.16, kat: 36},
  {id: 'lodz-805na', sklad: ['lodz-805na'], tlo: '#b5a2dc', daleko: 4, cel: 0.42, kat: 36},
  {id: 'motocykl', jazda: true, tlo: '#e98f86', daleko: 2.3, cel: 0.33, kat: 52},
  {id: 'traktorek', jazda: true, tlo: '#8fcf9a', daleko: 2.3, cel: 0.33, kat: 44}
] as const satisfies readonly Eksponat[]
