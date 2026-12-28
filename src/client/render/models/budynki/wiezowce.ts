import type {Shape} from '../../kit.ts'
import * as male from './wiezowce-male.ts'
import * as srednie from './wiezowce-srednie.ts'
import * as wielkie from './wiezowce-wielkie.ts'

/** Wieżowce. Klucz to id z katalogu, więc eksport nazywa się tak samo; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_WIEZOWCE: Record<string, (seed: number) => Shape> = {...male, ...srednie, ...wielkie}
