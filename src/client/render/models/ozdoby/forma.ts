import type {OzdobaType} from '../../../../shared/catalog/ozdoby.ts'
import {type Look3D, Shape} from '../../kit.ts'
import type {Ekran} from '../../tablice.ts'

/** Żarówka na modelu: tu w nocy wisi poświata */
export interface Zarowka {
  x: number
  y: number
  z: number
  /** Średnica poświaty w polach */
  halo: number
  /** Kolor poświaty, gdy żarówka ma swój własny, a nie kolor całej rzeczy */
  color?: string
}

/**
 * Drobiazg w budowie. Stoi na środku, frontem do +Z, na wysokości 0. To, co jest w kolorze `c`, przemaluje
 * później karta graficzna, więc jeden model obsługuje wszystkie kolory naraz.
 */
export class Forma {
  readonly s = new Shape()
  readonly bulbs: Zarowka[] = []
  readonly screens: Ekran[] = []
  /** Kolor wybrany przez gracza */
  readonly c: string
  readonly type: OzdobaType

  constructor(type: OzdobaType, color: string) {
    this.type = type
    this.c = color
  }

  bulb(x: number, y: number, z: number, halo = 0.6, color?: string): this {
    this.bulbs.push({x, y, z, halo, ...(color && {color})})
    return this
  }

  screen(e: Ekran): this {
    this.screens.push(e)
    return this
  }

  /** Część, która świeci nocą i gaśnie razem z włącznikiem */
  neon(draw: (s: Shape) => void, power = 1, look: Partial<Look3D> = {}): this {
    this.s.as({neon: power, season: 'czysty', ...look}, draw)
    return this
  }

  /** Szkło, lakier, chrom */
  gloss(draw: (s: Shape) => void, gloss = 0.7): this {
    this.s.as({gloss}, draw)
    return this
  }
}

export type Model = (f: Forma) => void
