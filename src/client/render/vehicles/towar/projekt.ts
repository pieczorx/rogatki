import type {Bryla} from '../bryla.ts'
import type {Loze} from '../ladunki.ts'
import type {Part} from '../livery.ts'

/**
 * Wagon zrobiony pod jeden towar. Każdy ma własny model, w którym od razu widać, co wozi i gdzie to się mieści.
 * Jak je rysować i jakich miar pilnują testy, jest w docs/STYL.md, w rozdziale o wagonach na towar.
 */
export interface Projekt {
  /** Sam wagon, bez towaru. Podwozie daje `chassis`, a środek członu leży w początku układu. */
  model: (p: Part) => Bryla
  /** Miejsca na towar, w układzie modelu; zapełniają się wszystkie naraz */
  loze?: readonly Loze[]
  /** Towar, którego nie da się tak ułożyć: każdy wierzchołek musi być w jakimś `ruch`, a pierwsza sztuka widoczna od razu */
  towar?: (s: Bryla) => void
}
/** Numer wagonu z katalogu -> jego projekt */
export type Projekty = Readonly<Record<string, Projekt>>
