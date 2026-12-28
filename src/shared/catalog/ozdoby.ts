/**
 * Drobne rzeczy stawiane w świecie: latarnie, świece, lampki, ławki, tabliczki, banery. Nie zajmują pola, więc kilka
 * mieści się na jednym, a chodzi się między nimi.
 */
export type OzdobaGroup = 'latarnie' | 'lampki' | 'ogien' | 'neony' | 'ulica' | 'ogrod' | 'swieta' | 'tablice'

export interface OzdobaType {
  id: string
  name: string
  group: OzdobaGroup
  price: number
  level?: number
  /** Światło w nocy; `r` to zasięg w polach */
  light?: {color: string; r: number; power: number}
  /** Kolor (światła albo rzeczy) wybiera się przy stawianiu i zmienia potem za darmo */
  tint?: boolean
  /** Najdłuższy napis, który się zmieści */
  text?: number
  /** Miejsce na własną grafikę: szerokość do wysokości */
  image?: number
  /** Promień, w którym nie da się postawić drugiej rzeczy i przez który się nie przechodzi, w polach */
  solid?: number
  joke: string
}

export const OZDOBA_LIST: readonly OzdobaType[] = [
  {
    id: 'latarnia',
    name: 'Latarnia z gazowni',
    group: 'latarnie',
    price: 60,
    light: {color: '#ffc36b', r: 5, power: 1.2},
    solid: 0.1,
    joke: 'Świeci, odkąd ktoś przestał o nią dbać.'
  }
]
export const OZDOBY: ReadonlyMap<string, OzdobaType> = new Map(OZDOBA_LIST.map(o => [o.id, o]))
export function ozdobaType(id: string): OzdobaType {
  const type = OZDOBY.get(id)
  if (!type) throw new Error(`Nieznana ozdoba: ${id}`)
  return type
}
