import {countDirs, type Dir, dirsOf, DX, DY, hasDir, opposite, type Point, turnBetween} from './geo.ts'

/**
 * Znak kierunku: strzałka przy torze, która mówi „tędy tylko w tę stronę”. Obowiązuje na całym odcinku między zwrotnicami,
 * bo na torze bez rozjazdu i tak nie ma jak się minąć. Serwer i klient liczą ten odcinek tym samym kodem.
 */

export const ZNAK_COST = 40

/** Dalej niż tyle pól w jedną stronę nikt nie szuka zwrotnicy */
const NAJDALEJ = 4096

/** Pole odcinka i kierunek, w którym wjeżdża się na nie zgodnie ze znakiem */
export interface PoleZnaku extends Point {
  d: Dir
}

export interface OdcinekZnaku {
  pola: PoleZnaku[]
  /** Pola, na których odcinek się urywa: zwrotnice albo końce toru */
  konce: Point[]
  /** Jeden z końców jest ślepy, więc kto by tam wjechał, już by nie wrócił */
  slepy: boolean
}

/** Drugi wyjazd z pola, na którym tor po prostu biegnie dalej; null na zwrotnicy i na końcu toru */
function drugi(mask: number, d: Dir): Dir | null {
  const inne = dirsOf(mask & ~(1 << d))
  return inne.length === 1 && Math.abs(turnBetween(opposite(d), inne[0]!)) <= 2 ? inne[0]! : null
}

/** Odcinek, na którym obowiązuje znak stojący na tym polu; null, gdy znak nie ma tu czego pilnować */
export function odcinekZnaku(mask: (x: number, y: number, d: Dir) => number, x: number, y: number, dir: Dir): OdcinekZnaku | null {
  const tu = mask(x, y, dir)
  const tyl = hasDir(tu, dir) ? drugi(tu, dir) : null
  if (tyl === null) return null
  const out: OdcinekZnaku = {pola: [{x, y, d: opposite(tyl)}], konce: [], slepy: false}
  const idz = (first: Dir, zgodnie: boolean): boolean => {
    let [px, py, d] = [x, y, first]
    for (let n = 0; n < NAJDALEJ; n++) {
      px += DX[d]
      py += DY[d]
      // Tor w kółko bez ani jednej zwrotnicy
      if (px === x && py === y && d === opposite(zgodnie ? tyl : dir)) return true
      const m = mask(px, py, d)
      const next = drugi(m, opposite(d))
      if (next === null) {
        out.konce.push({x: px, y: py})
        out.slepy ||= countDirs(m) < 3
        return false
      }
      out.pola.push({x: px, y: py, d: zgodnie ? d : opposite(next)})
      d = next
    }
    return false
  }
  if (!idz(dir, true)) idz(tyl, false)
  return out
}
