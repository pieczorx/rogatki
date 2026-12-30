import {countDirs, type Dir, DX, DY, opposite, type Point, tileKey, turn} from './geo.ts'
import {msg, type Said} from './i18n/tlumacz.ts'
import {checkTrack, chooseExit, exits, type Layer, straightAxis, type Steer, type TileView, TRACK_ERRORS, type TrackLimits} from './rail.ts'

/** Liczby i reguły wspólne dla semaforów, mijanek i kraks. Serwer i klient liczą z nich to samo. */

export const SIGNAL_COST = 60
/** Tyle pól ma mijanka od zwrotnicy do zwrotnicy: najmniej i tyle, ile bierze, gdy jest miejsce */
export const LOOP_MIN = 6
export const LOOP_SIZE = 14

/** Wolniejsze zetknięcie to tylko stuknięcie zderzakami */
export const BUMP_SPEED = 1.5
/** Tyle leży wrak, zanim dźwig go zabierze: im szybciej, tym więcej sprzątania */
export const wreckMs = (v: number): number => 20_000 + Math.min(20, v) * 1000
/** Na tyle przed końcem sprzątania pojawia się dźwig */
export const CRANE_MS = 11_000

/** Naprawa po kraksie: część wartości składu, ale nigdy ruina */
export const REPAIR_LEAST = 30
export const REPAIR_MOST = 4000
export const repairCost = (value: number, v: number): number =>
  Math.round(Math.min(REPAIR_MOST, Math.max(REPAIR_LEAST, value * 0.12 * Math.min(1, Math.max(0.35, v / 16)))))

/** Bilet na cudzy pociąg za każde pole: podróż koleją ma być najtańsza z możliwych */
export const RIDE_FEE = 0.05
/** Własne auto na cudzym promie płaci za tyle osób */
export const AUTO_ZA = 4
/** Turysta płaci więcej, bo i tak jest na wakacjach */
export const TOURIST_FARE = 1.4

export const signalKey = (x: number, y: number, d: Dir): number => tileKey(x, y) * 8 + d

/** Tory jednej warstwy razem z semaforami */
export interface SignalView {
  /** Szyny na tym poziomie pola, po którym jedzie się w kierunku `d`; bez `d` wszystkie */
  mask(x: number, y: number, d?: Dir | null): number
  /** Czy stoi tu semafor dla jadących w kierunku `d` */
  signal(x: number, y: number, d: Dir): boolean
  /** Czy stoi tu znak kierunku, który przepuszcza jadących w kierunku `d` */
  strzalka?(x: number, y: number, d: Dir): boolean
}

/** Tak daleko za zwrotnicą maszynista szuka semafora, który powie mu, czy to jego strona */
const PEEK = 40

/** Czy za zwrotnicą jechałoby się pod prąd: pierwszy semafor albo znak kierunku po drodze stoi do pociągu tyłem */
export function wrongWay(view: SignalView, x: number, y: number, d: Dir): boolean {
  const stoi = (qx: number, qy: number, way: Dir): boolean => view.signal(qx, qy, way) || view.strzalka?.(qx, qy, way) === true
  let heading = d
  for (let i = 0; i < PEEK; i++) {
    x += DX[heading]
    y += DY[heading]
    const mask = view.mask(x, y, heading)
    if (countDirs(mask) > 2) return false
    const next = exits(mask, heading)[0]
    if (next === undefined || stoi(x, y, next)) return false
    if (stoi(x, y, opposite(heading))) return true
    heading = next
  }
  return false
}

/** Dokąd pojedzie pociąg, gdy nikt nie przełoży zwrotnicy: prosto, chyba że prosto znaczy pod prąd */
export function defaultExit(view: SignalView, x: number, y: number, heading: Dir, steer: Steer): Dir | null {
  const options = exits(view.mask(x, y, heading), heading)
  if (steer !== 0 || options.length < 2) return chooseExit(options, heading, steer)
  return options.find(d => !wrongWay(view, x, y, d)) ?? options[0]!
}

// --- Mijanka ---

export interface Loop {
  /** Dokładany tor razem z polami, na których powstaną zwrotnice */
  path: Point[]
  signals: {x: number; y: number; dir: Dir}[]
  /** Cena samych szyn i semaforów, bez ziemi */
  cost: number
  /** Ile pól ma między zwrotnicami, czyli jak długi skład się na niej zmieści */
  pol: number
}

/**
 * Mijanka przy prostym torze: równoległy tor po prawej ręce jednego z kierunków i po semaforze przed każdą zwrotnicą.
 * Każdy pociąg ma wtedy swój tor po prawej, a z przeciwka nikt nie wjedzie. Zwraca powód, gdy się nie da.
 * `skladu` to pola, których potrzebuje najdłuższy skład tej linii: mijanka robi się wtedy od razu tak długa.
 */
export function planLoop(view: TileView, layer: Layer, x: number, y: number, limits: TrackLimits, skladu = 0): Loop | Said {
  const cala = Math.max(LOOP_SIZE, skladu + 1)
  // Z wiaduktu nie ma zjazdu w bok, więc mijanka omija go z daleka
  const mask = (px: number, py: number): number => (view.wiadukt?.(px, py) ? 0 : layer === 'rail' ? view.rail(px, py) : view.tram(px, py))
  if (view.wiadukt?.(x, y)) return msg('Na wiadukcie i pod nim mijanka się nie zmieści')
  if (!mask(x, y)) return msg('Mijanka powstaje na torze: wskaż prosty odcinek')
  const axis = straightAxis(mask(x, y))
  if (axis === null || countDirs(mask(x, y)) !== 2) return msg('Tu tor nie biegnie prosto')
  const straight = (1 << axis) | (1 << opposite(axis))
  // Przed każdą zwrotnicą zostaje jeszcze pole na semafor, stąd -1
  const reach = (d: Dir): number => {
    let n = 0
    while (n <= cala && mask(x + DX[d] * (n + 1), y + DY[d] * (n + 1)) === straight) n++
    return n - 1
  }
  const [back, fore] = [reach(opposite(axis)), reach(axis)]
  if (back + fore < LOOP_MIN) return msg('Za krótka prosta. Potrzeba {n} {n|pola|pól|pól} bez łuków i zwrotnic.', {n: LOOP_MIN + 3})
  let why = msg('Obok toru nie ma miejsca')
  for (let size = Math.min(cala, back + fore); size >= LOOP_MIN; size -= size > LOOP_MIN + 1 ? 2 : 1) {
    // Środek mijanki możliwie blisko wskazanego pola
    const from = Math.max(-back, Math.min(fore - size, -Math.floor(size / 2)))
    for (const d of [axis, opposite(axis)]) {
      const first = d === axis ? from : -(from + size)
      const at = (n: number): Point => ({x: x + DX[d] * n, y: y + DY[d] * n})
      const [a, b] = [at(first), at(first + size)]
      const [out, home] = [turn(d, 1), turn(d, -1)]
      const path = [a]
      let p = {x: a.x + DX[out], y: a.y + DY[out]}
      while (p.x + DX[home] !== b.x || p.y + DY[home] !== b.y) {
        path.push(p)
        p = {x: p.x + DX[d], y: p.y + DY[d]}
      }
      path.push(p, b)
      if (path.slice(1, -1).some(q => mask(q.x, q.y))) continue
      const check = checkTrack(view, layer, path, limits)
      if (check.error) {
        why = msg(TRACK_ERRORS[check.error])
        continue
      }
      const signals = [
        {...at(first - 1), dir: d},
        {...p, dir: home},
        {...at(first + size + 1), dir: opposite(d)},
        {...at(first + 1), dir: opposite(d)}
      ]
      if (layer === 'rail' && signals.some(s => view.road(s.x, s.y))) {
        why = msg('Semafor nie stanie na przejeździe')
        continue
      }
      return {path, signals, cost: check.cost + SIGNAL_COST * signals.length, pol: size - 1}
    }
  }
  return why
}
