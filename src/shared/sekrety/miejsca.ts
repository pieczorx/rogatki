import {buildingType} from '../catalog/buildings.ts'
import {stopTypeOf} from '../catalog/przystanki.ts'
import {type Dir, DX, DY, type Point} from '../geo.ts'
import {hash} from '../random.ts'
import type {Layer} from '../rail.ts'

/** Miejsca z sekretem, które serwer sprawdza, a ekran rysuje: liczą je oba tym samym wzorem */

interface Dom {
  id: number
  type: string
  x: number
  y: number
}

/** Ile pól od ściany stoi ktoś w tym punkcie; 0 = w środku */
export function odSciany(b: Omit<Dom, 'id'>, x: number, y: number): number {
  const {size} = buildingType(b.type)
  return Math.hypot(Math.max(b.x - x, 0, x - b.x - size), Math.max(b.y - y, 0, y - b.y - size))
}

/** Budynki z czerwonym dywanem przed wejściem */
export const Z_DYWANEM: ReadonlySet<string> = new Set([
  'kino',
  'operamiejska',
  'palacslubow',
  'kasyno',
  'hotelmiejski',
  'jubiler',
  'luj-wita',
  'salon-premium',
  'ratusz'
])
const BARY: ReadonlySet<string> = new Set(['barmleczny', 'pub'])
export const TYPY_Z_SEKRETEM: ReadonlySet<string> = new Set([
  ...Z_DYWANEM,
  ...BARY,
  'piza',
  'pierog',
  'pekin',
  'muzeumdinozaurow',
  'atomowka',
  'escape',
  'syrenka'
])

// --- Wojna na szyldy ---

export const SZYLDY = ['Najlepszy na ulicy', 'Najlepszy w mieście', 'Najlepszy w galaktyce'] as const
const SZYLD_MS = 6000

/** Bary stojące ściana w ścianę z tym, po kolei od najstarszego */
export function grupaBarow<T extends Dom>(b: T, wokol: Iterable<T>): T[] {
  const reszta = [...wokol].filter(o => BARY.has(o.type) && o.id !== b.id)
  const grupa = [b]
  for (const jeden of grupa)
    for (let i = reszta.length - 1; i >= 0; i--) {
      const o = reszta[i]!
      const [dx, dy] = [Math.abs(o.x - jeden.x), Math.abs(o.y - jeden.y)]
      if (dx + dy !== 1) continue
      grupa.push(o)
      reszta.splice(i, 1)
    }
  return grupa.toSorted((a, c) => a.id - c.id)
}

/** Który szyld wisi teraz na barze numer `i` z `n`. Zaczyna pierwszy, a każdy następny musi przebić poprzedni. */
export function szyldNa(i: number, n: number, time: number): number | null {
  const krok = Math.floor(time / SZYLD_MS) % (SZYLDY.length + 2)
  let szyld: number | null = null
  for (let s = 0; s < SZYLDY.length && s <= krok; s++) if (s % n === i) szyld = s
  return szyld
}

// --- Escape room ---

export const WOLANIA = [
  'Halo! Podpowiedź! Jaki był kod?',
  'Ktoś wie, po co jest ta świeczka?',
  'Jesteśmy tu od wtorku! Ile to siedem razy osiem?',
  'Mamy klucz! Nie mamy drzwi!'
] as const
const CO_ILE_MS = 32_000
const WOLA_MS = 9000
/** Z tylu pól słychać, co woła */
export const ESCAPE_SLYCHAC = 7

/** Co ktoś woła teraz z okna i od ilu sekund; null = szuka klucza */
export function wolaZOkna(b: Dom, time: number): {text: number; wiek: number} | null {
  const t = time + (hash(b.id, 7) % CO_ILE_MS)
  const wiek = t % CO_ILE_MS
  return wiek < WOLA_MS ? {text: Math.floor(t / CO_ILE_MS) % WOLANIA.length, wiek: wiek / 1000} : null
}

// --- Peron dziewięć i trzy czwarte ---

interface Peron {
  x: number
  y: number
  axis: Dir
  side: Dir
  layer: Layer
  waski?: boolean
  type?: string
  level: number
}

/** Gdzie na peronie stoi ceglany filar: na końcu, żeby nie zasłaniał tablicy */
export const filarNa = (s: Peron): Point => wzdluzPeronu(s, 1, 0, 0.24)

/** Punkt na peronie od jednego końca (-1) do drugiego (1); `krawedz` przesuwa go w stronę torów, przed czekających, a `zapas` to odstęp od końca */
export function wzdluzPeronu(s: Peron, k: number, krawedz = 0, zapas = 0.5): Point {
  const along = Math.hypot(DX[s.axis], DY[s.axis])
  const bok = Math.hypot(DX[s.side], DY[s.side])
  const u = Math.max(0.3, stopTypeOf(s).long / 2 - zapas) * k
  const v = (s.layer === 'rail' && !s.waski ? 0.6 : 0.42) - krawedz
  return {
    x: s.x + 0.5 + (DX[s.axis] / along) * u + (DX[s.side] / bok) * v,
    y: s.y + 0.5 + (DY[s.axis] / along) * u + (DY[s.side] / bok) * v
  }
}
