import type {Layer} from './rail.ts'

/**
 * Oznaczenie linii: „R1”, „12”, „51” albo to, co wpisze gracz. Stoi na wyświetlaczu przed celem kursu.
 * Pojazdy z tym samym kursem dostają to samo.
 */

/** Tyle znaków mieści tablica na dachu tramwaju */
export const LINIA_MAX = 4

/** Od czego zaczyna się numeracja: pociąg to „R1”, tramwaj „1”, autobus „51”, a prom „F1” */
const OD: Readonly<Record<Layer, readonly [przed: string, od: number]>> = {rail: ['R', 1], tram: ['', 1], bus: ['', 51], woda: ['F', 1]}

const ZNAKI = /^[\p{Lu}\d](?:[\p{Lu}\d-]*[\p{Lu}\d])?$/u

/** Wpisane oznaczenie w postaci na tablicę albo null, gdy się do niej nie nadaje */
export function oznaczenie(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const text = raw.trim().toLocaleUpperCase('pl')
  return [...text].length <= LINIA_MAX && ZNAKI.test(text) ? text : null
}

/** Pierwszy wolny numer dla tej trakcji */
export function wolnyNumer(layer: Layer, zajete: ReadonlySet<string>): string {
  const [przed, od] = OD[layer]
  for (let n = od; ; n++) if (!zajete.has(`${przed}${n}`)) return `${przed}${n}`
}

interface ZKursem {
  id: number
  layer: Layer
  stops: readonly number[]
}

const przystanki = (t: ZKursem): string => [...new Set(t.stops)].sort((a, b) => a - b).join()

/** Czy oba obsługują te same przystanki. Kolejność i zawracanie nie mają znaczenia: dla czekających to ta sama linia. */
export const tenSamKurs = (a: ZKursem, b: ZKursem): boolean =>
  a.id !== b.id && a.layer === b.layer && a.stops.length > 1 && b.stops.length > 1 && przystanki(a) === przystanki(b)
