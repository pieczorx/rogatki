import {shallowReactive} from 'vue'
import {type ZywiolTeraz, gdzieTornado, SPOKOJ, type StanZywiolow} from '../shared/zywioly.ts'
import type {Point} from '../shared/geo.ts'

/** Groźna pogoda tak, jak ostatnio opisał ją serwer. Wpisuje ją net.ts, a czyta obraz, mapa i pasek z ostrzeżeniem. */
export const niebo = shallowReactive({stan: SPOKOJ as StanZywiolow})

/** Gdzie jest teraz środek zjawiska; tornado wędruje, reszta stoi w miejscu */
export const srodekZywiolu = (z: ZywiolTeraz, time: number): Point => (z.co === 'tornado' ? gdzieTornado(z, time) : z)
