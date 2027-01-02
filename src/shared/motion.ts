import {type Dir, DIRS, DX, DY, opposite, type Point, stepLength} from './geo.ts'
import {type Miejsce, naLinii} from './pasy.ts'
import type {Szlak} from './szlak.ts'

/**
 * Ruch pociągu po torach. Ścieżka to pole startowe i kolejne kierunki. Odcinek nr i przebiega przez pole nr i:
 * od środka krawędzi, którą pociąg wjeżdża, do środka krawędzi, którą wyjeżdża, po krzywej z punktem kontrolnym w środku pola.
 * Pierwszy odcinek zaczyna się w środku pola, a ostatni w nim kończy.
 */
export interface Motion {
  x: number
  y: number
  dirs: Dir[]
  /** Numer pola, na którym jest czoło pociągu */
  seg: number
  /** Ile czoło przejechało w tym polu */
  d: number
  v: number
  /** Prędkość, do której pociąg dąży */
  target: number
  acc: number
  brake: number
  /**
   * Autobus nie jedzie środkiem pól, tylko pasem: wtedy droga to kolejne odcinki pasów, `dirs` jest puste, a `seg` to numer
   * odcinka. Kto pyta przez funkcje z tego pliku, nie musi wiedzieć, o który pojazd pyta.
   */
  szlak?: Szlak
}

export interface Pose {
  x: number
  y: number
  /** Kierunek jazdy w radianach: 0 to wschód, rośnie w stronę południa */
  angle: number
  /** Wysokość nad gruntem na estakadzie; brak = na ziemi */
  z?: number
}

const STEPS = 24

const curve = (from: Dir, to: Dir, t: number): Pose => {
  // Punkty względem środka pola
  const ax = -DX[from] / 2
  const ay = -DY[from] / 2
  const bx = DX[to] / 2
  const by = DY[to] / 2
  const u = 1 - t
  return {x: u * u * ax + t * t * bx, y: u * u * ay + t * t * by, angle: Math.atan2(-u * ay + t * by, -u * ax + t * bx)}
}

interface Arc {
  length: number
  /** Długość łuku w kolejnych krokach parametru, do jazdy ze stałą prędkością */
  table: Float64Array
}

const ARCS: Arc[] = DIRS.flatMap(from =>
  DIRS.map(to => {
    const table = new Float64Array(STEPS + 1)
    let last = curve(from, to, 0)
    for (let i = 1; i <= STEPS; i++) {
      const next = curve(from, to, i / STEPS)
      table[i] = table[i - 1]! + Math.hypot(next.x - last.x, next.y - last.y)
      last = next
    }
    return {length: table[STEPS]!, table}
  })
)

const arcOf = (from: Dir, to: Dir): Arc => ARCS[from * 8 + to]!

/** Same długości, obok siebie: pyta się o nie w każdym takcie dla każdego pola przed pociągiem */
const LENGTHS = Float64Array.from(ARCS, a => a.length)
export const arcLength = (from: Dir, to: Dir): number => LENGTHS[from * 8 + to]!

/** Liczba pól ścieżki, a u autobusu liczba odcinków */
export const tilesIn = (m: Motion): number => (m.szlak ? m.szlak.odc.length : m.dirs.length + 1)

const AT: Miejsce = {x: 0, y: 0, z: 0, angle: 0}

export function segmentLength(m: Motion, i: number): number {
  if (m.szlak) return m.szlak.odc[i]!.linia.long
  const into = m.dirs[i - 1]
  const out = m.dirs[i]
  if (into === undefined) return out === undefined ? 0 : stepLength(out) / 2
  if (out === undefined) return stepLength(into) / 2
  return arcLength(into, out)
}

export function tileAt(m: Motion, i: number): Point {
  if (m.szlak) return poleNa(m, i, m.szlak.odc[i]!.linia.long / 2)
  let {x, y} = m
  for (let k = 0; k < i; k++) {
    x += DX[m.dirs[k]!]
    y += DY[m.dirs[k]!]
  }
  return {x, y}
}

/** Pole pod kołami w miejscu `d` odcinka nr i */
function poleNa(m: Motion, i: number, d: number): Point {
  naLinii(m.szlak!.odc[i]!.linia, d, AT)
  return {x: Math.floor(AT.x), y: Math.floor(AT.y)}
}

export const headTile = (m: Motion): Point => (m.szlak ? poleNa(m, m.seg, m.d) : tileAt(m, m.seg))

/** Kierunek, w którym pociąg wjechał na pole nr i */
export const headingAt = (m: Motion, i: number): Dir | null =>
  m.szlak ? (m.szlak.odc[i]?.wjazd ?? null) : (m.dirs[i - 1] ?? m.dirs[i] ?? null)

function poseIn(m: Motion, i: number, d: number, tile: Point): Pose {
  if (m.szlak) {
    const {linia} = m.szlak.odc[i]!
    naLinii(linia, Math.min(d, linia.long), AT)
    return AT.z > 0.01 ? {x: AT.x, y: AT.y, angle: AT.angle, z: AT.z} : {x: AT.x, y: AT.y, angle: AT.angle}
  }
  const into = m.dirs[i - 1]
  const out = m.dirs[i]
  const cx = tile.x + 0.5
  const cy = tile.y + 0.5
  if (into === undefined || out === undefined) {
    const dir = into ?? out
    if (dir === undefined) return {x: cx, y: cy, angle: 0}
    const angle = Math.atan2(DY[dir], DX[dir])
    const along = into === undefined ? d : d - stepLength(dir) / 2
    return {x: cx + Math.cos(angle) * along, y: cy + Math.sin(angle) * along, angle}
  }
  const {table, length} = arcOf(into, out)
  const at = Math.max(0, Math.min(length, d))
  let k = 0
  while (k < STEPS - 1 && table[k + 1]! < at) k++
  const span = table[k + 1]! - table[k]!
  const p = curve(into, out, (k + (span ? (at - table[k]!) / span : 0)) / STEPS)
  return {x: cx + p.x, y: cy + p.y, angle: p.angle}
}

/** Punkt pociągu oddalony od czoła o `behind`; ujemne wybiega przed czoło. Poza ścieżką zostaje na jej końcu. */
export function poseAt(m: Motion, behind = 0): Pose {
  let i = m.seg
  let d = m.d - behind
  while (i < tilesIn(m) - 1 && d > segmentLength(m, i)) d -= segmentLength(m, i++)
  while (d < 0 && i > 0) {
    i--
    d += segmentLength(m, i)
  }
  return poseIn(m, i, Math.max(0, d), m.szlak ? m : tileAt(m, i))
}

/** Kolejne punkty składu od czoła do tyłu co `step` pól: to samo co `poseAt`, ale za jednym przejściem ścieżki */
export function posesBehind(m: Motion, length: number, step: number): Pose[] {
  const out: Pose[] = []
  const tile = m.szlak ? {x: 0, y: 0} : tileAt(m, m.seg)
  let i = m.seg
  let d = m.d
  for (let z = 0; z <= length; z += step) {
    while (d < 0 && i > 0) {
      i--
      if (!m.szlak) {
        tile.x -= DX[m.dirs[i]!]
        tile.y -= DY[m.dirs[i]!]
      }
      d += segmentLength(m, i)
    }
    out.push(poseIn(m, i, Math.max(0, d), tile))
    d -= step
  }
  return out
}

/** Droga od czoła do końca znanej ścieżki */
export function roomAhead(m: Motion): number {
  let sum = segmentLength(m, m.seg) - m.d
  for (let i = m.seg + 1; i < tilesIn(m); i++) sum += segmentLength(m, i)
  return sum
}

/** Czy na znanej ścieżce jest przed czołem choć `need` pól */
export function reaches(m: Motion, need: number): boolean {
  let sum = segmentLength(m, m.seg) - m.d
  for (let i = m.seg + 1; sum < need; i++) {
    if (i >= tilesIn(m)) return false
    sum += segmentLength(m, i)
  }
  return true
}

/** Droga od czoła do środka pola nr i */
export function distanceToTile(m: Motion, i: number): number {
  if (i < m.seg) return -1
  let sum = -m.d
  for (let k = m.seg; k < i; k++) sum += segmentLength(m, k)
  return sum + (i === 0 ? 0 : i === tilesIn(m) - 1 ? segmentLength(m, i) : segmentLength(m, i) / 2)
}

/** Tyle wagon wystaje za zderzak albo spóźnia się na ekranie za swoim prawdziwym miejscem */
const OGON = 0.3

/**
 * Ile pól brakuje czołu pociągu do środka pola (x, y): 0, dopóki stoi na nim choć kawałek składu o długości `length`, a
 * `Infinity`, gdy tu nie jedzie albo zjechał już cały. Pętla mija to samo pole dwa razy i liczy się ten bliższy.
 * `omija` mówi, że w tę stronę jedzie się przez to pole górą.
 */
export function doPola(m: Motion, length: number, x: number, y: number, omija?: (d: Dir | undefined) => boolean): number {
  let best = Infinity
  let [px, py] = [m.x, m.y]
  // Od czoła do początku pola nr i: ujemne leżą już za czołem
  let from = -m.d
  for (let i = 0; i < m.seg; i++) from -= segmentLength(m, i)
  for (let i = 0; i <= m.dirs.length; i++) {
    const size = segmentLength(m, i)
    const d = m.dirs[i]
    if (px === x && py === y && !omija?.(d ?? m.dirs[i - 1])) {
      if (i <= m.seg) {
        if (i === m.seg || from + size > -length - OGON) return 0
      } else if (m.v > 0 || m.target > 0) best = Math.min(best, Math.max(0, distanceToTile(m, i)))
    }
    if (d === undefined) break
    from += size
    px += DX[d]
    py += DY[d]
  }
  return best
}

export const brakingDistance = (v: number, brake: number): number => (v * v) / (2 * brake)

/** Najszybciej, jak wolno jechać, żeby stanąć w podanej odległości */
export const speedToStop = (room: number, brake: number): number => Math.sqrt(Math.max(0, 2 * brake * room))

/**
 * Przesuwa pociąg o czas dt. Nie wyjeżdża poza znaną ścieżkę: na jej końcu staje.
 * Zwraca, ile pól czoło minęło. Tego samego kodu używa serwer i klient.
 */
export function advance(m: Motion, dt: number): number {
  const from = m.v
  m.v = m.v < m.target ? Math.min(m.target, m.v + m.acc * dt) : Math.max(m.target, m.v - m.brake * dt)
  return travel(m, ((from + m.v) / 2) * dt)
}

/** Przesuwa czoło o podaną drogę. Zwraca, ile pól minęło. */
export function travel(m: Motion, move: number): number {
  let passed = 0
  while (move > 0) {
    const left = segmentLength(m, m.seg) - m.d
    if (move < left) {
      m.d += move
      break
    }
    if (m.seg >= tilesIn(m) - 1) {
      m.d += Math.max(0, left)
      m.v = 0
      break
    }
    move -= left
    m.seg++
    m.d = 0
    passed++
  }
  return passed
}

/** Skraca ścieżkę za pociągiem, zostawiając tyle, ile zajmują wagony */
export function trimTail(m: Motion, length: number): void {
  let i = m.seg
  let covered = m.d
  while (covered < length && i > 0) covered += segmentLength(m, --i)
  if (m.szlak) {
    m.szlak.odc.splice(0, i)
    m.seg -= i
    Object.assign(m, tileAt(m, 0))
    return
  }
  // Jedno pole zapasu, bo pierwszy odcinek ścieżki jest o połowę krótszy
  const cut = i - 1
  if (cut <= 0) return
  const start = tileAt(m, cut)
  m.x = start.x
  m.y = start.y
  m.dirs.splice(0, cut)
  m.seg -= cut
}

/** Obcina to, co przed pociągiem, za polem nr i */
export function cutAhead(m: Motion, i: number): void {
  if (m.szlak) m.szlak.odc.length = Math.min(m.szlak.odc.length, Math.max(i, m.seg) + 1)
  else m.dirs.length = Math.min(m.dirs.length, Math.max(i, m.seg))
  m.d = Math.min(m.d, segmentLength(m, m.seg))
}

/** Pociąg o podanej długości zmienia kierunek: ostatni wagon staje się czołem. Autobus tak nie umie, on zawraca. */
export function reverse(m: Motion, length: number): void {
  let i = m.seg
  let d = m.d - length
  while (d < 0 && i > 0) d += segmentLength(m, --i)
  const rest = segmentLength(m, i) - Math.max(0, d)
  // Po jednym polu zapasu z obu stron, żeby odcinki z czołem i ogonem nie zmieniły długości
  const from = Math.max(0, i - 1)
  const to = Math.min(m.dirs.length, m.seg + 1)
  const start = tileAt(m, to)
  m.x = start.x
  m.y = start.y
  m.dirs = m.dirs.slice(from, to).reverse().map(opposite)
  m.seg = to - i
  m.d = rest
  m.v = 0
}
