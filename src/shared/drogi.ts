/** Nawierzchnie. Numer leży w warstwie `surface` kawałka, więc kolejność się nie zmienia, a nowe idą na koniec. */
export interface RoadType {
  id: number
  key: string
  name: string
  /** Cena za pole */
  cost: number
  /** Poziom gracza */
  level: number
  /** Ograniczenie prędkości w polach na sekundę. Szybciej się da, ale wtedy ktoś włącza koguta. */
  limit: number
  /** Jaką część swojej prędkości auto naprawdę tu rozwinie */
  grip: number
  joke: string
}

export const ROADS: readonly RoadType[] = [
  {id: 0, key: 'polna', name: 'Droga polna', cost: 3, level: 1, limit: 3.5, grip: 0.38, joke: 'Po deszczu dłuższa, bo omija się kałuże.'},
  {id: 1, key: 'kamienna', name: 'Kocie łby', cost: 8, level: 1, limit: 4, grip: 0.45, joke: 'Plomby wypadają w cenie.'},
  {id: 2, key: 'szutrowa', name: 'Szutrówka', cost: 6, level: 1, limit: 4.5, grip: 0.5, joke: 'Kurz widać z sąsiedniej gminy.'},
  {id: 3, key: 'plyty', name: 'Betonowe płyty', cost: 16, level: 2, limit: 5.5, grip: 0.62, joke: 'Tu-dum, tu-dum, tu-dum.'},
  {id: 4, key: 'asfalt', name: 'Asfalt', cost: 32, level: 4, limit: 7, grip: 0.82, joke: 'Nowy. Za tydzień rozkopią, bo kable.'},
  {id: 5, key: 'ekspresowka', name: 'Ekspresówka', cost: 85, level: 8, limit: 9.5, grip: 0.94, joke: 'Oddana przed wyborami.'},
  {id: 6, key: 'autostrada', name: 'Autostrada', cost: 160, level: 12, limit: 12, grip: 1, joke: 'Bramki otwarte. W święta.'}
]
/** Generator zna tylko dwie: polną między wsiami i kocie łby we wsi */
export const FIELD_ROAD = 0
export const COBBLES = 1
/** Poza drogą auto wlecze się jak po oranym */
export const OFF_ROAD = {limit: 3, grip: 0.24} as const

export const roadType = (id: number): RoadType => ROADS[id] ?? ROADS[0]!
