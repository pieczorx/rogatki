import {countDirs, type Dir, DX, DY, hasDir, opposite} from '../../../shared/geo.ts'

/** Róg pola z ulicą, po którym chodzą przechodnie: `cx`, `cy` to -1 albo 1 */
export interface Corner {
  x: number
  y: number
  cx: -1 | 1
  cy: -1 | 1
}

/** Chodnik leży tuż przy krawędzi pola */
export const KERB = 0.4
const STRAIGHT = 0b01010101

/** Kierunki, w których z pola wychodzi ulica z chodnikiem; 0, gdy nie da się tędy iść */
export type Streets = (x: number, y: number) => number

const flip = (v: -1 | 1): -1 | 1 => (v > 0 ? -1 : 1)

/** Czy pole z taką maską ulicy ma zwykły chodnik po obu stronach */
export const paved = (mask: number): boolean => mask !== 0 && (mask & ~STRAIGHT) === 0

/** Dokąd można pójść z rogu. Przez jezdnię tylko na skrzyżowaniu, bo tam są pasy, a po polu `free` w każdą stronę. */
export function exits(c: Corner, streets: Streets, free = false): Corner[] {
  const mask = streets(c.x, c.y)
  if (!paved(mask)) return []
  const zebra = free || countDirs(mask) > 2
  const out: Corner[] = []
  const across = (d: Dir): boolean => !hasDir(mask, d) || zebra
  if (across(c.cy < 0 ? 0 : 4)) out.push({...c, cx: flip(c.cx)})
  if (across(c.cx < 0 ? 6 : 2)) out.push({...c, cy: flip(c.cy)})
  const go = (d: Dir, next: Corner): void => {
    if (!hasDir(mask, d)) return
    const there = streets(next.x, next.y)
    if (paved(there) && hasDir(there, opposite(d))) out.push(next)
  }
  const side: Dir = c.cx > 0 ? 2 : 6
  const along: Dir = c.cy > 0 ? 4 : 0
  go(side, {x: c.x + DX[side], y: c.y + DY[side], cx: flip(c.cx), cy: c.cy})
  go(along, {x: c.x + DX[along], y: c.y + DY[along], cx: c.cx, cy: flip(c.cy)})
  return out
}

/** Punkt w świecie, przez który przechodzi się na rogu */
export function pointOf(c: Corner, mask: number): [number, number] {
  let k = KERB
  // Na łuku zewnętrzny chodnik ścina róg razem z jezdnią
  if (countDirs(mask) === 2 && !hasDir(mask, c.cx > 0 ? 2 : 6) && !hasDir(mask, c.cy > 0 ? 4 : 0)) k = 0.17
  return [c.x + 0.5 + c.cx * k, c.y + 0.5 + c.cy * k]
}

export const same = (a: Corner, b: Corner): boolean => a.x === b.x && a.y === b.y && a.cx === b.cx && a.cy === b.cy
