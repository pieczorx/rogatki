import {bit, countDirs, dirsOf, hasDir, opposite} from './geo.ts'
import type {TileView} from './rail.ts'
import type {Bramka} from './transport.ts'

/**
 * Jedno pole taśmy i to, czemu przeszkadza. Osobno od `tasmy.ts`, bo pytają o to tory, drogi i przystanki, a tamten plik sam
 * o nie pyta.
 */

export interface PoleTasmy {
  m: number
  owner: number
  bramki?: readonly Bramka[]
}

/** Wszystkie strony, w które taśma stąd wychodzi, razem z bramkami */
export const ramiona = ({m, bramki}: Pick<PoleTasmy, 'm' | 'bramki'>): number => (bramki ?? []).reduce((mask, b) => mask | bit(b.dir), m)

/** Przepust biegnie tylko prosto */
export const naWprost = (mask: number): boolean =>
  countDirs(mask) < 2 || (countDirs(mask) === 2 && hasDir(mask, opposite(dirsOf(mask)[0]!)))

/**
 * Czy taśma na tym polu nie pozwala położyć nad nią toru albo jezdni. Prosta się schowa, a zakręt i rozjazd muszą zostać na
 * wierzchu. Domu, peronu ani niczego stojącego nad żadną się nie postawi.
 */
export const tasmaZawadza = (view: Pick<TileView, 'tasma'>, x: number, y: number, co: 'tor' | 'dom' = 'tor'): boolean => {
  const t = view.tasma?.(x, y)
  return t !== undefined && (co === 'dom' || !naWprost(ramiona(t)))
}
export const TASMA_TU = 'Tędy biegnie taśma. Najpierw ją zdejmij.'
