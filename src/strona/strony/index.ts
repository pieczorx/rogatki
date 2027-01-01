import type {Page} from '../typy.ts'
import {baza} from './baza.ts'
import {bilet} from './bilet.ts'
import {gra} from './gra.ts'
import {landing} from './landing.ts'
import {nowosci} from './nowosci.ts'
import {prawne} from './prawne.ts'
import {ranking} from './ranking.ts'
import {wiki} from './wiki.ts'

/** Wszystkie strony serwisu. Każda część serwisu ma swój plik obok. */
export const allPages = (): Page[] => [...landing(), ...gra(), ...bilet(), ...wiki(), ...baza(), ...ranking(), ...nowosci(), ...prawne()]
