import type {Vehicle, VehicleClass} from './catalog/types.ts'
import {type Dir, turn as obroc} from './geo.ts'

/** Zajezdnie: co się w nich kupuje, gdzie stoją autobusy i ile kosztuje dowóz na zwykły przystanek */

export interface Zajezdnia {
  klasy: readonly VehicleClass[]
  /** Środki stanowisk, licząc od osi budynku w prawo; zajezdnia tramwajowa ma tory zamiast stanowisk */
  stanowiska: readonly number[]
}

const rzad = (n: number, co: number): number[] => Array.from({length: n}, (_, i) => (i - (n - 1) / 2) * co)
const MALA = rzad(4, 1)
const DUZA = rzad(10, 0.58)

export const ZAJEZDNIE: Readonly<Record<string, Zajezdnia>> = {
  zajezdnia: {klasy: ['tramwaj'], stanowiska: []},
  'zajezdnia-autobusowa': {klasy: ['autobus', 'ciezarowka'], stanowiska: MALA},
  'zajezdnia-autobusowa-duza': {klasy: ['autobus', 'ciezarowka'], stanowiska: DUZA},
  'zajezdnia-trolejbusowa': {klasy: ['trolejbus', 'autobus', 'ciezarowka'], stanowiska: MALA},
  'zajezdnia-trolejbusowa-duza': {klasy: ['trolejbus', 'autobus', 'ciezarowka'], stanowiska: DUZA}
}
export const zajezdnia = (type: string): Zajezdnia | undefined => (Object.hasOwn(ZAJEZDNIE, type) ? ZAJEZDNIE[type] : undefined)

/** Pociąg kupuje się na stacji i tak zostaje, a tramwaj i autobus mają swoje zajezdnie, tak jak statek stocznię */
export const zZajezdni = (v: Pick<Vehicle, 'class'>): boolean =>
  v.class === 'tramwaj' || v.class === 'autobus' || v.class === 'trolejbus' || v.class === 'ciezarowka' || v.class === 'statek'

const DOWOZ = 0.15
/** Dopłata za to, że pojazd przywiozą na zwykły przystanek */
export function dowoz(v: Pick<Vehicle, 'class' | 'price'>): number {
  if (!zZajezdni(v) || !v.price) return 0
  const raw = v.price * DOWOZ
  const step = raw < 200 ? 10 : raw < 2000 ? 50 : 100
  return Math.max(10, Math.round(raw / step) * step)
}
export const cenaPojazdu = (v: Pick<Vehicle, 'class' | 'price'>, wZajezdni: boolean): number => v.price + (wZajezdni ? 0 : dowoz(v))

export interface Stanowisko {
  /** Miejsce na krawędzi placu, którym autobus wyjeżdża na ulicę */
  x: number
  y: number
  d: Dir
}

/** Stanowiska postawionej zajezdni, od lewej patrząc z placu na ulicę */
export function stanowiska(b: {type: string; x: number; y: number; turn?: number}, size: number): Stanowisko[] {
  const turn = b.turn ?? 0
  const [cx, cy] = [b.x + size / 2, b.y + size / 2]
  return (zajezdnia(b.type)?.stanowiska ?? []).map(at => {
    let [dx, dy] = [at, size / 2]
    for (let i = 0; i < turn; i++) [dx, dy] = [-dy, dx]
    return {x: cx + dx, y: cy + dy, d: obroc(4, turn * 2)}
  })
}
