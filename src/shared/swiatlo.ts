/**
 * Efekty lampek i sceny. Wszystko wynika z zegara serwera i numeru lampki, więc u każdego miga tak samo,
 * a przez sieć leci tylko nazwa efektu.
 */
export const EFEKTY = {
  brak: 'Świeci równo',
  tecza: 'Tęcza',
  puls: 'Puls',
  swieca: 'Migot świecy',
  iskry: 'Iskrzenie',
  blysk: 'Łagodny stroboskop',
  obrot: 'Obraca się'
} as const
export type EfektId = keyof typeof EFEKTY

export interface Blask {
  /** Jasność, 1 = zwykła */
  k: number
  /** Barwa 0-1 zamiast własnego koloru; null = kolor zostaje */
  hue: number | null
  /** O ile obrócił się snop światła, w radianach */
  spin: number
}

const TAU = Math.PI * 2
const part = (v: number): number => v - Math.floor(v)
/** Szum bez pamięci: płynny, zawsze ten sam dla tej samej chwili */
const flutter = (t: number, phase: number): number => {
  const a = Math.sin(t * 9.1 + phase * 40) * 0.5 + Math.sin(t * 15.7 + phase * 91) * 0.3
  return a + Math.sin(t * 3.3 + phase * 17) * 0.4
}

/**
 * Jak świeci lampka w chwili `t` (sekundy). `phase` 0-1 rozrzuca sąsiadki, a `calm` to prośba o spokojny obraz:
 * wtedy nic nie miga ani nie przepływa. Stroboskop błyska najwyżej raz na sekundę i ma miękkie brzegi.
 */
export function blaskAt(efekt: EfektId, t: number, phase: number, calm: boolean, out: Blask = {k: 1, hue: null, spin: 0}): Blask {
  out.k = 1
  out.hue = null
  out.spin = 0
  if (calm) {
    if (efekt === 'tecza') out.hue = part(phase * 3)
    return out
  }
  switch (efekt) {
    case 'tecza':
      out.hue = part(t * 0.07 + phase)
      break
    case 'puls':
      out.k = 0.62 + 0.48 * Math.sin(t * TAU * 0.32 + phase * TAU * 0.25)
      break
    case 'swieca':
      out.k = 0.94 + 0.13 * flutter(t, phase)
      break
    case 'iskry': {
      const beat = part(t * 0.55 + phase * 7)
      out.k = 0.55 + 0.85 * Math.max(0, 1 - Math.abs(beat - 0.2) * 5)
      break
    }
    case 'blysk': {
      const beat = part(t * 0.9 + phase * 0.12)
      out.k = 0.28 + 1.1 * Math.max(0, Math.sin(Math.min(1, beat * 1.9) * Math.PI)) ** 2
      break
    }
    case 'obrot':
      out.spin = (part(t * 0.13 + phase) - 0.5) * TAU
      break
    case 'brak':
  }
  return out
}

export interface Scena {
  name: string
  /** Kolory rozdawane lampkom po kolei */
  colors: readonly string[]
  effect: EfektId
}

/** Ustawiają naraz wszystkie własne lampki w okolicy */
export const SCENY = {
  wieczor: {name: 'Ciepły wieczór', colors: ['#ffb257', '#ffc684', '#ff9b45'], effect: 'brak'},
  zachod: {name: 'Zachód słońca', colors: ['#ff6b3a', '#ffa052', '#ff4f79', '#b356cf', '#ffcf86'], effect: 'brak'},
  impreza: {name: 'Impreza u sołtysa', colors: ['#ff2f92', '#2fe6ff', '#a745ff', '#ffe83b', '#45ff72'], effect: 'puls'},
  zorza: {name: 'Zorza nad oborą', colors: ['#38ffb0', '#3fd8ff', '#7c6bff', '#5dff8c'], effect: 'puls'},
  swieta: {name: 'Święta w październiku', colors: ['#ff3b30', '#39d353', '#ffc83d', '#4f9dff'], effect: 'iskry'},
  jednorozec: {name: 'Jednorożec', colors: ['#ff8ad8'], effect: 'tecza'},
  skupienie: {name: 'Biuro w niedzielę', colors: ['#dfeaff'], effect: 'brak'}
} as const satisfies Record<string, Scena>
export type ScenaId = keyof typeof SCENY

export const isEfekt = (v: unknown): v is EfektId => typeof v === 'string' && Object.hasOwn(EFEKTY, v)
export const isScena = (v: unknown): v is ScenaId => typeof v === 'string' && Object.hasOwn(SCENY, v)
/** Kolor lampki z sieci: tylko #rrggbb, małymi literami */
export const cleanColor = (v: unknown): string | null => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null)
