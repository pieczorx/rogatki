import {type Point, tileKey} from '../../../shared/geo.ts'

/**
 * Co easter eggi z dziennika zmieniają w reszcie obrazu. Cecha `sekrety-ruch` pisze, a ruch uliczny, flota i semafory czytają,
 * więc nikt z nich nie musi wiedzieć, skąd się to wzięło.
 */
export const scena = {
  /** Pola, przez które ktoś właśnie przechodzi: auta z tła stają przed nimi */
  zajete: new Set<number>(),
  /** Auta graczy, których przez chwilę nie widać */
  ukryte: new Set<number>(),
  /** O ile radianów auto gracza obróciło się w poślizgu */
  obrot: new Map<number, number>(),
  /** Gdzie na jezdni leżą skórki */
  skorki: [] as Point[],
  /** Semafory po piorunie, według `signalKey` */
  dyskoteka: new Set<number>()
}

export const czekaNaPieszych = (x: number, y: number): boolean => scena.zajete.size > 0 && scena.zajete.has(tileKey(x, y))

/** Jeden obrót na skórce trwa tyle, a tyle musi minąć, zanim to samo auto wywinie następny */
export const OBROT_MS = 1600
const SPOKOJ_MS = 9000
const kiedy = new WeakMap<object, number>()
/** Rozpędza się od razu i wytraca powoli, jak na śliskim */
export const zakret = (t: number): number => (1 - (1 - Math.min(1, t)) ** 2.4) * Math.PI * 2

/** Dodatkowy obrót auta z tła, które wjechało w skórki */
export function poslizg(auto: object, x: number, y: number, v: number, now: number): number {
  if (!scena.skorki.length) return 0
  const od = kiedy.get(auto)
  if (od !== undefined && now - od < OBROT_MS) return zakret((now - od) / OBROT_MS)
  if (v > 0.5 && (od === undefined || now - od > SPOKOJ_MS) && scena.skorki.some(s => Math.hypot(s.x - x, s.y - y) < 0.9))
    kiedy.set(auto, now)
  return 0
}
