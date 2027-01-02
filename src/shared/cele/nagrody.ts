import {xpForLevel} from '../balance.ts'

/**
 * Nagrody po głównej liście rosną z poziomem, bo stała kwota po trzydziestym poziomie to minuta zarobków,
 * a stałe punkty nie przesunęłyby paska ani o włos.
 */

/** Ile procent punktów do następnego poziomu daje każdy rodzaj celu i ile razy więcej pieniędzy niż zwykły */
const RODZAJE = {
  zwykly: {czesc: 0.05, kasa: 1},
  duzy: {czesc: 0.15, kasa: 3},
  kamien: {czesc: 0.03, kasa: 0.5},
  rozdzial: {czesc: 0.1, kasa: 2},
  pora: {czesc: 0.04, kasa: 0.7},
  gmina: {czesc: 0.06, kasa: 1.5},
  wyzwanie: {czesc: 0.04, kasa: 0.7},
  tydzien: {czesc: 0.12, kasa: 2},
  ukryty: {czesc: 0.02, kasa: 0.3}
} as const
export type RodzajNagrody = keyof typeof RODZAJE

/** Złotych za zwykły cel na pierwszym poziomie; dalej rośnie z kwadratem poziomu, tak jak zarobki */
const ZLOTYCH = 100

/** Jaką część drogi do następnego poziomu daje taki cel: do poradnika */
export const czescAwansu = (rodzaj: RodzajNagrody): number => RODZAJE[rodzaj].czesc

/** Ile punktów dzieli ten poziom od następnego */
export const droga = (level: number): number => xpForLevel(level + 1) - xpForLevel(level)

export function nagroda(rodzaj: RodzajNagrody, level: number): {xp: number; money: number} {
  const {czesc, kasa} = RODZAJE[rodzaj]
  const zl = ZLOTYCH * level * level * kasa
  const rowno = zl < 10_000 ? 100 : 1000
  return {xp: Math.round((droga(level) * czesc) / 10) * 10, money: Math.max(rowno, Math.round(zl / rowno) * rowno)}
}
