import type {Finanse, Kategoria, Minuta} from './surowce.ts'

/** Zarobki, które przychodzą same, gdy kolej i domy działają. Nagroda za misję nie mówi nic o tym, ile się zarabia na minutę. */
export const Z_MAJATKU: readonly Kategoria[] = ['bilety', 'towary', 'czynsz', 'sklepy', 'oplaty', 'myto']
/** Z tylu ostatnich minut liczy się średnia przy pieniądzach */
export const SREDNIA_MINUT = 10

export type Kwoty = Partial<Record<Kategoria, number>>

export const razem = (k: Kwoty): number => Object.values(k).reduce((sum, n) => sum + n, 0)

/** Suma kategorii z wielu minut */
export function zsumuj(minuty: readonly Minuta[], strona: 'plus' | 'minus'): Kwoty {
  const out: Kwoty = {}
  for (const m of minuty) for (const [co, ile] of Object.entries(m[strona]) as [Kategoria, number][]) out[co] = (out[co] ?? 0) + ile
  return out
}

/** Ile wpada na minutę z majątku. Zaczęta minuta zaniżałaby wynik, więc liczą się pełne, a sama tylko wtedy, gdy jest jedyna. */
export function srednia(f: Finanse | undefined, minut = SREDNIA_MINUT): number {
  if (!f?.minuty.length) return 0
  const pelne = f.minuty.length > 1 ? f.minuty.slice(-minut - 1, -1) : f.minuty
  const sumy = zsumuj(pelne, 'plus')
  return Z_MAJATKU.reduce((sum, co) => sum + (sumy[co] ?? 0), 0) / pelne.length
}
