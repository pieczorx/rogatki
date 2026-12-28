import {auta} from './auta.ts'
import type {Cecha, Miejsce} from './cecha.ts'
import {kolej} from './kolej.ts'
import {krainy} from './krainy.ts'
import {ludzie} from './ludzie.ts'
import {mosty} from './mosty.ts'
import {sklepy} from './sklepy.ts'
import {telefon} from './telefon.ts'
import {ziemia} from './ziemia.ts'

/** Kolejność ma znaczenie tylko dla `select` i `move`: pierwsza, która się zgłosi, wygrywa */
export const noweCechy = (m: Miejsce): Cecha[] =>
  [auta, kolej, sklepy, telefon, ziemia, ludzie, mosty, krainy].map(make => make(m))
