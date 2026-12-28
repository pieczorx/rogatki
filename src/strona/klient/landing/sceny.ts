import {garaz} from './garaz.ts'
import {final, opowiesc} from './historia.ts'
import {kraksa} from './kraksa.ts'
import {peron} from './peron.ts'
import {podroz} from './podroz.ts'
import type {Budowa} from './rezyser.ts'

/** Sceny strony głównej; klucz to `data-scena` rozdziału */
export const SCENY: Readonly<Record<string, Budowa>> = {opowiesc, garaz, podroz, peron, kraksa, final}
