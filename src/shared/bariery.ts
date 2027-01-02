import {footAt, roadType} from './drogi.ts'
import {type Dir, DX, DY, opposite, type Point} from './geo.ts'
import {czytaj, type Przekroj, toSkrzyzowanie} from './pasy.ts'
import {naPrzeciw, type Stojacy} from './przystanki.ts'

// Bariery przy autostradzie i ekspresówce: gdzie stoją, a gdzie muszą mieć przerwę, bo ktoś tędy wjeżdża albo wysiada.

type Drogi = Parameters<typeof toSkrzyzowanie>[0]
type Widok = Drogi &
  Parameters<typeof naPrzeciw>[0] & {
    stationOn(x: number, y: number): Stojacy | undefined
    najazd?(x: number, y: number): 'pieszo' | 'auto' | undefined
    /** Strona, w którą patrzy front budynku na tym polu; null, gdy nic tu nie stoi */
    front?(x: number, y: number): Dir | null
  }

/** Nawierzchnie, po których jeździ się za szybko, żeby obyć się bez barier */
export const szybka = (surface: number): boolean => ['ekspresowka', 'autostrada'].includes(roadType(surface).key)

/** Czy krawędź `d` pola drogi musi zostać otwarta: przystanek, dojście, wjazd na podwórze albo do budynku */
export function przerwaWBarierze(v: Widok, x: number, y: number, d: Dir): boolean {
  const s = v.stationOn(x, y)
  if (s?.layer === 'bus' && (s.side === d || (s.side === opposite(d) && naPrzeciw(v, s) !== null))) return true
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (v.road(nx, ny) & (1 << opposite(d)) && (footAt(v, nx, ny) || v.road(x, y) & (1 << d))) return true
  return v.najazd?.(nx, ny) === 'auto' || v.front?.(nx, ny) === opposite(d)
}

/** Pola skrajnej kolumny plastra po lewej (-1) i po prawej (1) stronie drogi */
export const skrajne = (q: Point, p: Pick<Przekroj, 'wide'>, r: Dir, side: 1 | -1): Point => {
  const n = side < 0 ? 0 : p.wide - 1
  return {x: q.x + DX[r] * n, y: q.y + DY[r] * n}
}

/** Koniec szybkiej drogi: ile plastrów stąd i na co się zamienia; `za` null to zwykłe skrzyżowanie */
export interface KoniecSzybkiej {
  far: number
  za: {surface: number; x: number; y: number} | null
}

/** Dalej niż tyle plastrów nikt jeszcze o końcu nie uprzedza */
export const UPRZEDZA = 7

/**
 * Gdzie w stronę `d` kończy się szybka droga, licząc od plastra, którego pierwszym polem jest (x, y), a `r` to strona jego
 * kolejnych pól. Null, gdy biegnie dalej, przechodzi w węzeł, urywa się albo kończy za daleko. Skrzyżowanie, za którym jest
 * znowu szybka droga, końcem nie jest.
 */
export function koniecSzybkiej(
  v: Drogi & {ramiona(x: number, y: number): readonly {d: Dir; x: number; y: number}[]},
  q: Point,
  p: Pick<Przekroj, 'wide'>,
  r: Dir,
  d: Dir
): KoniecSzybkiej | null {
  const klasa = v.surface(q.x, q.y)
  for (let far = 0; far < UPRZEDZA; far++) {
    const pole = Array.from({length: p.wide}, (_, i) => ({x: q.x + DX[r] * i + DX[d] * far, y: q.y + DY[r] * i + DY[d] * far})).find(
      k => v.road(k.x, k.y) & (1 << d) && !footAt(v, k.x + DX[d], k.y + DY[d])
    )
    if (!pole) return null
    const n = {x: pole.x + DX[d], y: pole.y + DY[d]}
    const z = czytaj(v.pasy(n.x, n.y))
    if (z?.rola === 'wezel') return null
    if (toSkrzyzowanie(v, n.x, n.y)) {
      const dalej = v.ramiona(n.x, n.y).some(a => a.d !== opposite(d) && szybka(v.surface(a.x, a.y)))
      return dalej ? null : {far, za: null}
    }
    const surface = v.surface(n.x, n.y)
    if (surface !== klasa) return {far, za: {surface, ...n}}
  }
  return null
}