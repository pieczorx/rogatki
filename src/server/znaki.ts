import {CHUNK, CHUNK_TILES, type Dir, LIMIT, tileIndex} from '../shared/geo.ts'

/** Co leży na polu, po jednym bicie na rodzaj rzeczy */
export const PRZEJAZD = 1
export const MOST = 2
export const POCIAG = 4
/** Stoi tu więcej niż jeden pociąg, choćby na dwóch poziomach */
export const TLOK = 8
/** Wiadukt pod tor: rampa albo przęsło */
export const WIADUKT = 16
/** Tor, którym znak kierunku pozwala jechać tylko w jedną stronę */
export const JEDNOKIERUNKOWE = 32
/** Stoi tu znak kierunku */
export const STRZALKA = 64
/** Tor, sieć albo semafor uszkodzony przez żywioł: jedzie się tędy powoli */
export const USZKODZONE = 128
/** Semafor dla jadących w kierunku `d`: osiem bitów, po jednym na kierunek */
export const semaforNa = (d: Dir): number => 256 << d
export const SEMAFOR = 0xff00

const SPAN = (LIMIT * 2) / CHUNK
const SHIFT = Math.log2(CHUNK)
/** To samo co `chunkAt`, ale tylko dla całych pól i dzięki temu bez dzielenia */
const cellOf = (x: number, y: number): number => ((x + LIMIT) >> SHIFT) * SPAN + ((y + LIMIT) >> SHIFT)

/**
 * Jedna mała liczba na pole. Tysiące pociągów pyta co takt o kilkadziesiąt pól przed sobą i prawie zawsze słyszy „nic”,
 * a tablica mówi to wiele razy szybciej niż mapa.
 */
export class Znaki {
  readonly #cells = new Map<number, Uint16Array>()
  /** Kolejne pytania dotyczą zwykle tego samego kawałka */
  #key = -1
  #cell: Uint16Array | undefined

  at(x: number, y: number): number {
    const key = cellOf(x, y)
    if (key !== this.#key) {
      this.#key = key
      this.#cell = this.#cells.get(key)
    }
    return this.#cell === undefined ? 0 : this.#cell[tileIndex(x, y)]!
  }

  /** Tablica z polem (x, y), zawsze ta sama: kto pyta o te same pola w kółko, może ją sobie zapamiętać */
  komorka(x: number, y: number): Uint16Array {
    const key = cellOf(x, y)
    let cell = this.#cells.get(key)
    if (!cell) {
      this.#cells.set(key, (cell = new Uint16Array(CHUNK_TILES)))
      this.#key = -1
    }
    return cell
  }

  put(x: number, y: number, bits: number, on: boolean): void {
    if (!on && !this.#cells.has(cellOf(x, y))) return
    const cell = this.komorka(x, y)
    const i = tileIndex(x, y)
    cell[i] = on ? cell[i]! | bits : cell[i]! & ~bits
  }
}
