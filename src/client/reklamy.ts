/** Chwile, w których reklama nikomu nie przeszkodzi: gracz i tak czeka */
export type Przerwa =
  /** Zamknięty szlaban */
  | 'szlaban'
  /** Jazda jako pasażer */
  | 'podroz'
  | 'tankowanie'
  /** Po wypadku, zanim postać wstanie */
  | 'szpital'
  | 'laweta'
  | 'wejscie'

/** Zgłasza dogodną chwilę; reklamy same decydują, czy z niej skorzystać */
export function przerwa(_co: Przerwa): void {}
