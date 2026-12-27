/** Wnętrze <svg>, bez samego znacznika. Nie używa id, gradientów, filtrów ani tekstu. */
export type Svg = string

export type Face = 'idle' | 'happy' | 'sad' | 'shock'

export interface Fur {
  /** Główne futro */
  main: string
  /** Ciemniejsze plamy, uszy, łapy */
  dark: string
  /** Brzuch i pysk */
  light: string
}

export interface Anchor {
  x: number
  y: number
  /** 1 = rozmiar wzorcowy */
  scale: number
  rotate?: number
}

/**
 * Zwierzę: viewBox 0 0 400 480, stoi na y = 465, patrzy na nas. Nad głową jest jeszcze 130 jednostek na czapkę (y od -130).
 * Warstwy od tyłu: tail, body, ubranie, arms, head, okulary, czapka.
 */
export interface AnimalArt {
  furs: readonly [Fur, Fur, Fur, Fur, Fur, Fur]
  /** Czapka: środek dolnej krawędzi na czole. Okulary: punkt między oczami. Ubranie: środek szyi. */
  anchors: {hat: Anchor; glasses: Anchor; outfit: Anchor}
  tail: (fur: Fur) => Svg
  body: (fur: Fur) => Svg
  /** sleeve = kolor rękawa z ubrania albo null, gdy łapy są gołe */
  arms: (fur: Fur, sleeve: string | null) => Svg
  head: (fur: Fur, face: Face) => Svg
}

/** Ubranie w układzie: (0,0) = środek szyi, barki na ±92, tułów do y = 190 */
export interface OutfitArt {
  front: Svg
  /** Rysowane za ciałem, np. peleryna */
  back?: Svg
  sleeve?: string
}
