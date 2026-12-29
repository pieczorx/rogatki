import {carMask} from '../shared/drogi.ts'
import {type Dir, DX, DY, stepLength, tileKey} from '../shared/geo.ts'
import {headingAt, type Motion, reverse, segmentLength, tileAt} from '../shared/motion.ts'
import type {StationInfo} from '../shared/protocol.ts'
import {naPrzeciw} from '../shared/przystanki.ts'
import {exits, type Layer, type Steer} from '../shared/rail.ts'
import {defaultExit, signalKey, type SignalView} from '../shared/semafory.ts'
import {world} from './world.ts'

export interface Ahead {
  /** Najbliższa zwrotnica: dokąd można z niej pojechać i dokąd pojedzie pociąg */
  junction: {x: number; y: number; far: number; options: Dir[]; chosen: Dir | null} | null
  /** Najbliższa stacja na trasie, licząc do środka jej toru */
  station: {info: StationInfo; far: number} | null
  /** Ile pól do końca toru; null = nie widać końca */
  end: number | null
}

/** Te same tory i semafory, z których trasę wybiera serwer */
const VIEWS: Record<Layer, SignalView> = {
  rail: {mask: (x, y, d) => world.mask('rail', x, y, d), signal: (x, y, d) => world.signals.has(signalKey(x, y, d))},
  tram: {mask: (x, y, d) => world.mask('tram', x, y, d), signal: (x, y, d) => world.signals.has(signalKey(x, y, d))},
  bus: {mask: (x, y) => carMask(world, x, y), signal: () => false},
  woda: {mask: () => 0, signal: () => false}
}

const LOOK = 30

const FAR = 160

/** Czy stoimy czołem do ślepego toru, podczas gdy za plecami jest dokąd jechać */
export function facesDeadEnd(m: Motion, layer: Layer, length: number, here: number | null): boolean {
  const goal = (a: Ahead): boolean => (a.station !== null && a.station.info.id !== here) || a.end === null
  if (goal(lookAhead(m, layer, 0, FAR, here))) return false
  const back: Motion = {...m, dirs: [...m.dirs]}
  reverse(back, length)
  return goal(lookAhead(back, layer, 0, FAR, here))
}

/** Co czeka pociąg przed czołem, jeśli maszynista nie zmieni zwrotnic */
export function lookAhead(m: Motion, layer: Layer, steer: Steer, reach = LOOK, skip: number | null = null): Ahead {
  const out: Ahead = {junction: null, station: null, end: null}
  const stations = new Map<number, StationInfo>()
  let {x, y} = tileAt(m, m.seg)
  for (const s of world.stations.values()) {
    if (s.layer !== layer || s.id === skip || Math.abs(s.x - x) > reach + 9 || Math.abs(s.y - y) > reach + 9) continue
    stations.set(tileKey(s.x, s.y), s)
    // Przy drugim torze albo krawężniku też się staje
    const twin = naPrzeciw(world, s)
    if (twin) stations.set(tileKey(twin.x, twin.y), s)
  }
  let heading = headingAt(m, m.seg)
  if (heading === null) return out
  let far = m.seg === 0 ? -m.d : segmentLength(m, m.seg) / 2 - m.d
  for (let i = m.seg; far < reach; i++) {
    const view = VIEWS[layer]
    const options = exits(view.mask(x, y, heading), heading)
    // Na polu, na którym jest czoło, zwrotnica jest już przełożona
    const next: Dir | null =
      i === m.seg && m.dirs[i] !== undefined ? m.dirs[i]! : defaultExit(view, x, y, heading, out.junction ? 0 : steer)
    if (i > m.seg && options.length > 1 && !out.junction) out.junction = {x, y, far, options, chosen: next}
    const station = stations.get(tileKey(x, y))
    if (station && far > -0.3 && !out.station) out.station = {info: station, far}
    if (next === null) {
      out.end = far
      break
    }
    x += DX[next]
    y += DY[next]
    far += stepLength(next)
    heading = next
    if (out.junction && out.station) break
  }
  return out
}
