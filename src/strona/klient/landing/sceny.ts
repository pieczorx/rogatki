import {garaz} from './garaz.ts'
import {imperium} from './imperium.ts'
import {kraksa} from './kraksa.ts'
import {peron} from './peron.ts'
import {podroz} from './podroz.ts'
import {final, port} from './port.ts'
import {hero} from './przejazd.ts'
import type {Budowa} from './rezyser.ts'

/** Sceny strony głównej; klucz to `data-scena` rozdziału */
export const SCENY: Readonly<Record<string, Budowa>> = {hero, garaz, podroz, peron, kraksa, imperium, port, final}
