import {stopTypeOf} from './catalog/przystanki.ts'
import {footAt, type RoadView} from './drogi.ts'
import {type Dir, DX, DY, opposite, type Point, SIDES} from './geo.ts'
import {dojazdDo, type Stojacy} from './przystanki.ts'

// Ślepy koniec drogi: co leży tuż za nim. Zapora „KONIEC” stoi tylko tam, gdzie dalej nie ma naprawdę nic.

export interface ZaKoncem extends Pick<RoadView, 'road' | 'surface'> {
  stationOn(x: number, y: number): Stojacy | undefined
  /** Pole, na którym stoi budynek */
  occupied?(x: number, y: number): boolean
}

/** Nabrzeże: na `rampa` wjeżdżają auta, a na `port` wchodzą tylko ludzie */
export type Nabrzeze = 'rampa' | 'port'
const rodzaj = (s: Stojacy): Nabrzeze => (stopTypeOf(s).auta ? 'rampa' : 'port')

/** Czy z tego pola w stronę `d` wchodzi się prosto na środek nabrzeża */
export function nabrzezeZa(v: Pick<ZaKoncem, 'stationOn'>, x: number, y: number, d: Dir): Nabrzeze | null {
  const s = v.stationOn(x + DX[d], y + DY[d])
  if (s?.layer !== 'woda' || opposite(s.side) !== d) return null
  const at = dojazdDo(s)
  return at.x === x && at.y === y ? rodzaj(s) : null
}

/** Port albo przystań, których dotyka to pole, obojętnie z której strony */
export const portPrzy = (v: Pick<ZaKoncem, 'stationOn'>, {x, y}: Point): Stojacy | undefined =>
  SIDES.map(d => v.stationOn(x + DX[d], y + DY[d])).find(s => s?.layer === 'woda')

/** Za końcem drogi, która zajmuje te pola, jest dokąd wjechać albo wejść: budynek, przystanek, port, plac albo chodnik */
export const jestDokad = (v: ZaKoncem, pola: readonly Point[], d: Dir): boolean =>
  pola.some(({x, y}) => {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    return v.stationOn(nx, ny) !== undefined || v.occupied?.(nx, ny) === true || footAt(v, nx, ny)
  })
