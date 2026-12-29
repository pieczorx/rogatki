import type {Look} from '../../../shared/characters.ts'
import {adopt, type Figure, figureOf, known, lookKey} from './figure.ts'
import {type Dostawa, rozpakuj, type Zamowienie} from './lepiarz.ts'

/** Tylu ludzi naraz czeka w wątku. Mało, żeby pierwszeństwo miał zawsze ten, kto jest najbliżej teraz, a nie minutę temu. */
const NARAZ = 3
/** Gdyby wątek nie ruszył, lepi się tutaj, najwyżej jedną osobę na tyle milisekund */
const PRZERWA = 30

const zamowione = new Map<string, Look>()
/** Świeżo ulepieni: póki nikt ich nie wziął, nic innego ich nie trzyma */
const swiezi: Figure[] = []
let watek: Worker | null | undefined
let ostatnio = -Infinity

function otworz(): Worker {
  const w = new Worker(new URL('./lepiarz.ts', import.meta.url), {type: 'module'})
  w.onmessage = ({data: {key, odlew}}: MessageEvent<Dostawa>) => {
    const look = zamowione.get(key)
    if (!look) return
    zamowione.delete(key)
    swiezi.push(adopt(look, {...odlew, model: rozpakuj(odlew.model), lite: rozpakuj(odlew.lite)}))
    if (swiezi.length > NARAZ) swiezi.shift()
  }
  w.onerror = () => {
    watek = null
    zamowione.clear()
  }
  return w
}

/** Czy bryła już jest. Jeśli nie, zamawia ją: jedna osoba to kilkadziesiąt milisekund pracy, więc nie może powstawać w klatce. */
export function gotowa(look: Look): boolean {
  // Testy i skrypty nie rysują klatek, więc nie ma czego oszczędzać
  if (known(look) || typeof Worker === 'undefined') return true
  if (watek === undefined) watek = otworz()
  if (watek) {
    const key = lookKey(look)
    if (zamowione.size >= NARAZ || zamowione.has(key)) return false
    zamowione.set(key, look)
    watek.postMessage({key, look} satisfies Zamowienie)
    return false
  }
  const now = performance.now()
  if (now - ostatnio < PRZERWA) return false
  figureOf(look)
  ostatnio = performance.now()
  return true
}
