import type {StatekType} from './catalog/statki.ts'
import type {Point} from './geo.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {glebokoscNa, type Pose, type SeaView, touches} from './zegluga.ts'

// Gdzie statek staje przy przystani. Serwer układa z tego trasy, a przeglądarka mówi, co tu podpłynie, zanim ktoś zapłaci.

/** Miejsce postoju przy przystani i kierunki, w które da się stąd odpłynąć */
export interface Miejsce extends Pose {
  wyjscia: readonly number[]
}

/** Pierwsze pole wody i kierunek lądu */
export interface Brzeg extends Point {
  lx: number
  ly: number
}

/** Między burtą a pomostem zostaje tyle, ile zakryje rampa */
const RAMPA = 0.1
/** Tyle pól wody zajmują deski przystani */
export const POMOST = 1

/** Prom z autami staje do brzegu końcem, bo inaczej nie miałby jak ich wypuścić */
export const dziobem = (type: StatekType): boolean => !!type.auta

const krazy = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Promy z autami stają dziobem do brzegu, a reszta burtą */
export function miejscePrzy(type: StatekType, {x, y, lx, ly}: Brzeg, dziobem: boolean): Miejsce {
  const far = POMOST - 0.5 + RAMPA + (dziobem ? type.length : type.width) / 2
  const at = {x: x + 0.5 - lx * far, y: y + 0.5 - ly * far}
  if (dziobem) return {...at, angle: type.rufa ? Math.atan2(-ly, -lx) : Math.atan2(ly, lx), wyjscia: [Math.atan2(-ly, -lx)]}
  const wzdluz = Math.atan2(lx, -ly)
  return {...at, angle: wzdluz, wyjscia: [wzdluz, krazy(wzdluz + Math.PI)]}
}

/** Ile wody jest przed pomostem, w metrach */
export const wodaPrzy = (view: SeaView, {x, y, lx, ly}: Brzeg): number =>
  Math.max(...[1, 2, 3].map(r => glebokoscNa(view, x - lx * r, y - ly * r)))

/** Czemu ten statek nie stanie przy tej przystani */
export function czemuNieStanie(view: SeaView, type: StatekType, p: Brzeg): Msg {
  const a = wodaPrzy(view, p)
  return a < type.zanurzenie
    ? msg('Przy przystani jest za płytko: woda ma {a} m, a ten statek potrzebuje {b} m.', {a, b: type.zanurzenie})
    : 'Ten statek się przy tej przystani nie zmieści.'
}

/** To samo z nazwą przystani, gdy graczowi pokazuje się ją z daleka */
export function czemuNieStanieW(view: SeaView, type: StatekType, p: Brzeg, stacja: string): Msg {
  const a = wodaPrzy(view, p)
  return a < type.zanurzenie
    ? msg('Przystań {stacja} jest za płytka: woda ma {a} m, a ten statek potrzebuje {b} m.', {stacja, a, b: type.zanurzenie})
    : msg('Przystań {stacja} jest za ciasna: ten statek ma {n} {n|pole|pola|pól} długości.', {stacja, n: Math.ceil(type.length)})
}

/** Gdzie staje ten statek przy tej przystani; null, gdy brzeg jest za ciasny albo za płytki */
export function miejsceDla(view: SeaView, type: StatekType, p: Brzeg, koncem = dziobem(type)): Miejsce | null {
  for (const jak of koncem ? [true] : [false, true]) {
    const at = miejscePrzy(type, p, jak)
    for (const dalej of [0, 0.25, 0.5]) {
      const m = {...at, x: at.x - p.lx * dalej, y: at.y - p.ly * dalej}
      if (!touches(view, type, m).n) return m
    }
  }
  return null
}
