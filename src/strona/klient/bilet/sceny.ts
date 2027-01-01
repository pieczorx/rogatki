import type {Budowa} from '../landing/rezyser.ts'
import {sklad} from './sklad.ts'

/** Sceny strony o bilecie; klucz to `data-scena` rozdziału */
export const SCENY_BILETU: Readonly<Record<string, Budowa>> = {sklad}
