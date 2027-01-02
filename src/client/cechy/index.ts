import {auta} from './auta.ts'
import type {Cecha, Miejsce} from './cecha.ts'
import {cel} from './cel.ts'
import {gory} from './gory.ts'
import {granice} from './granice.ts'
import {klapa} from './klapa.ts'
import {kolej} from './kolej.ts'
import {kompas} from './kompas.ts'
import {krainy} from './krainy.ts'
import {ludzie} from './ludzie.ts'
import {misje} from './misje.ts'
import {mosty} from './mosty.ts'
import {myto} from './myto.ts'
import {nabrzeze} from './nabrzeze.ts'
import {reklamy} from './reklamy.ts'
import {ozdoby} from './ozdoby.ts'
import {pogoda} from './pogoda.ts'
import {pasazerowie} from './pasazerowie.ts'
import {peron} from './peron.ts'
import {podroz} from './podroz.ts'
import {postoj} from './postoj.ts'
import {salony} from './salony.ts'
import {zajezdnie} from './zajezdnie.ts'
import {sekretyRuchu} from './sekrety-ruch.ts'
import {sekretySwiat} from './sekrety-swiat.ts'
import {sklepy} from './sklepy.ts'
import {statki} from './statki.ts'
import {szambo} from './szambo.ts'
import {taxi} from './taxi.ts'
import {telefon} from './telefon.ts'
import {utkniecie} from './utkniecie.ts'
import {zabawki} from './zabawki.ts'
import {ziemia} from './ziemia.ts'
import {zajecia} from './zajecia.ts'
import {znaczniki} from './znaczniki.ts'
import {zywioly} from './zywioly.ts'

/** Kolejność ma znaczenie tylko dla `select` i `move`: pierwsza, która się zgłosi, wygrywa */
export const noweCechy = (m: Miejsce): Cecha[] =>
  [
    klapa,
    auta,
    myto,
    statki,
    zajecia,
    kolej,
    sklepy,
    telefon,
    ziemia,
    ludzie,
    misje,
    ozdoby,
    mosty,
    krainy,
    gory,
    pogoda,
    kompas,
    podroz,
    znaczniki,
    reklamy,
    pasazerowie,
    peron,
    postoj,
    nabrzeze,
    salony,
    zajezdnie,
    granice,
    cel,
    zabawki,
    szambo,
    sekretyRuchu,
    sekretySwiat,
    zywioly,
    taxi,
    // Ostatnia, bo patrzy tylko, czy postać idzie, a za kierownicą nie idzie
    utkniecie
  ].map(make => make(m))
