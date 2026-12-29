import {REFUND} from './balance.ts'
import {dirsOf, DX, DY, type Point, tileKey, tileOf} from './geo.ts'
import {jezdnia, type MapaPasow, type PasyView, type Plyta} from './pasy.ts'

/**
 * Sieć trolejbusowa: dwa druty nad jezdnią. Wiesza się ją całymi płytami z `pasy.ts`, więc szeroka aleja i skrzyżowanie dostają
 * druty nad każdym polem naraz i trolejbus nigdy nie traci prądu w pół zakrętu. To samo liczy serwer i podgląd.
 */
export const SIEC_COST = 16

export interface SiecView extends PasyView {
  readonly mapa: MapaPasow
  siec(x: number, y: number): boolean
}

export interface PlanSieci {
  /** Pola, na których coś się zmieni */
  pola: Point[]
  cena: number
}

const polaPlyty = (w: SiecView, p: Plyta): Point[] => {
  const out: Point[] = []
  for (let y = p.y; y < p.y + p.h; y++)
    for (let x = p.x; x < p.x + p.w; x++) if (w.road(x, y) || w.mapa.na(x, y).includes(p)) out.push({x, y})
  return out
}

/** Pole ulicy, plaster alei i metr skrzyżowania kosztują tyle samo */
const dlugosc = (p: Plyta): number => (p.rodzaj === 'prosta' || p.rodzaj === 'pole' ? 1 : Math.max(p.w, p.h))

/** Płyty wzdłuż ścieżki, po jednym razie */
function plyty(w: SiecView, path: readonly Point[]): Plyta[] {
  const out = new Set<Plyta>()
  for (const q of path) {
    // Pod estakadą liczy się ulica na dole, a gdzie jej nie ma, tam sama estakada
    const dol = w.mapa.ziemia(q.x, q.y)
    for (const p of dol ? [dol] : w.mapa.na(q.x, q.y)) out.add(p)
  }
  return [...out]
}

export function planujSiec(w: SiecView, path: readonly Point[]): PlanSieci {
  const pola = new Map<number, Point>()
  let cena = 0
  for (const p of plyty(w, path)) {
    const nowe = polaPlyty(w, p).filter(q => !w.siec(q.x, q.y))
    if (!nowe.length) continue
    cena += dlugosc(p) * SIEC_COST
    for (const q of nowe) pola.set(tileKey(q.x, q.y), q)
  }
  return {pola: [...pola.values()], cena}
}

/** To samo w drugą stronę: co zniknie razem z drutem nad ścieżką i ile za to wraca */
export function planujZdjecie(w: SiecView, path: readonly Point[]): PlanSieci {
  const pola = new Map<number, Point>()
  let cena = 0
  for (const p of plyty(w, path)) {
    const stare = polaPlyty(w, p).filter(q => w.siec(q.x, q.y))
    if (!stare.length) continue
    cena += dlugosc(p) * SIEC_COST * REFUND
    for (const q of stare) pola.set(tileKey(q.x, q.y), q)
  }
  return {pola: [...pola.values()], cena: Math.round(cena)}
}

/** Najkrótsza droga jezdnią; null, gdy te ulice się nie łączą */
export function wzdluzUlicy(w: Pick<PasyView, 'road' | 'surface'>, from: Point, to: Point, most = 12_000): Point[] | null {
  const goal = tileKey(to.x, to.y)
  const back = new Map<number, number>([[tileKey(from.x, from.y), -1]])
  const queue = [tileKey(from.x, from.y)]
  for (let i = 0; i < queue.length && i < most; i++) {
    const key = queue[i]!
    if (key === goal) {
      const out: Point[] = []
      for (let k = key; k >= 0; k = back.get(k)!) out.push(tileOf(k))
      return out.reverse()
    }
    const {x, y} = tileOf(key)
    for (const d of dirsOf(jezdnia(w, x, y))) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const n = tileKey(nx, ny)
      if (back.has(n) || !jezdnia(w, nx, ny)) continue
      back.set(n, key)
      queue.push(n)
    }
  }
  return null
}
