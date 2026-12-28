/** Model w garażu: skład na kawałku toru albo auto na obrotnicy. Czyta to też strona, więc bez Three.js. */
export interface Eksponat {
  id: string
  sklad?: readonly string[]
  auto?: string
  /** Kolor ściany, na której tle stoi */
  tlo: string
  /** Odległość kamery, wysokość celu i kąt, pod którym model wygląda najlepiej */
  daleko: number
  cel: number
  kat: number
}

/** Kolejność i klucze takie same jak przyciski pod obrazem */
export const EKSPONATY: readonly Eksponat[] = [
  {id: 'drezyna', sklad: ['drezyna'], tlo: '#f2bd45', daleko: 3.5, cel: 0.34, kat: 34},
  {id: 'pm36', sklad: ['pm36', 'wagon-ryflak'], tlo: '#78bdae', daleko: 7, cel: 0.62, kat: 52},
  {id: 'en57', sklad: ['en57'], tlo: '#ee9f78', daleko: 8, cel: 0.5, kat: 58},
  {id: 'lodz-805na', sklad: ['lodz-805na'], tlo: '#95b6e6', daleko: 4, cel: 0.42, kat: 36},
  {id: 'maluch', auto: '#d8322a', tlo: '#a9c97c', daleko: 1.95, cel: 0.16, kat: 36},
  {id: 'lambo', auto: '#f0c21a', tlo: '#b5a2dc', daleko: 2.05, cel: 0.09, kat: 40}
]
