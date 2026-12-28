import {countDirs, type Dir, DX, DY, hasDir, opposite, SIDES, turn} from '../../../shared/geo.ts'
import type {Zapis} from '../../../shared/pasy.ts'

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

/** Czym jest pole w szerszej drodze */
export type Zapisy = (x: number, y: number) => Zapis | null
const ZWYKLE: Zapisy = () => null

/** Czy w tym rogu pola leży chodnik: przy szerokiej drodze jest tylko na jej skraju, a na skrzyżowaniu na jego rogach */
export function naChodniku(c: Corner, zapis: Zapisy): boolean {
  const z = zapis(c.x, c.y)
  if (!z) return true
  if (z.rola === 'prosta' && z.przekroj.wide === 1) return z.przekroj.half < 0.3
  if (z.rola === 'prosta') {
    const r = turn(z.dir, 2)
    const side = DX[r] * c.cx + DY[r] * c.cy
    return z.przekroj.srodek !== 'bariera' && (side > 0 ? z.kol === z.przekroj.wide - 1 : z.kol === 0)
  }
  if (z.rola !== 'skrzyzowanie') return false
  return z.dx === (c.cx > 0 ? z.w - 1 : 0) && z.dy === (c.cy > 0 ? z.h - 1 : 0)
}

const flip = (v: -1 | 1): -1 | 1 => (v > 0 ? -1 : 1)

/** Czy pole z taką maską ulicy ma zwykły chodnik po obu stronach */
export const paved = (mask: number): boolean => mask !== 0 && (mask & ~STRAIGHT) === 0

/** Dokąd można pójść z rogu. Przez jezdnię tylko na skrzyżowaniu, bo tam są pasy, a po polu `free` w każdą stronę. */
export function exits(c: Corner, streets: Streets, free = false, zapis: Zapisy = ZWYKLE): Corner[] {
  const mask = streets(c.x, c.y)
  if (!paved(mask)) return []
  const z = zapis(c.x, c.y)
  if (z && (z.rola !== 'prosta' || z.przekroj.wide > 1)) return szeroko(c, z, mask, streets, zapis)
  const zebra = free || countDirs(mask) > 2
  const out: Corner[] = []
  const across = (d: Dir): boolean => !hasDir(mask, d) || zebra
  if (across(c.cy < 0 ? 0 : 4)) out.push({...c, cx: flip(c.cx)})
  if (across(c.cx < 0 ? 6 : 2)) out.push({...c, cy: flip(c.cy)})
  const go = (d: Dir, next: Corner): void => {
    if (!hasDir(mask, d)) return
    const there = streets(next.x, next.y)
    if (paved(there) && hasDir(there, opposite(d)) && naChodniku(next, zapis)) out.push(next)
  }
  const side: Dir = c.cx > 0 ? 2 : 6
  const along: Dir = c.cy > 0 ? 4 : 0
  go(side, {x: c.x + DX[side], y: c.y + DY[side], cx: flip(c.cx), cy: c.cy})
  go(along, {x: c.x + DX[along], y: c.y + DY[along], cx: c.cx, cy: flip(c.cy)})
  return out
}

/** Szeroka droga i jej skrzyżowania: wzdłuż skrajem, a w poprzek tylko po zebrze przed skrzyżowaniem */
function szeroko(c: Corner, z: Zapis, mask: number, streets: Streets, zapis: Zapisy): Corner[] {
  const out: Corner[] = []
  const add = (next: Corner): void => {
    if (paved(streets(next.x, next.y)) && naChodniku(next, zapis)) out.push(next)
  }
  const dalej = (d: Dir): void => {
    if (hasDir(mask, d)) add({x: c.x + DX[d], y: c.y + DY[d], cx: DX[d] ? flip(c.cx) : c.cx, cy: DY[d] ? flip(c.cy) : c.cy})
  }
  if (z.rola === 'prosta') {
    const front: Dir = DX[z.dir] ? (c.cx > 0 ? 2 : 6) : c.cy > 0 ? 4 : 0
    add(DX[z.dir] ? {...c, cx: flip(c.cx)} : {...c, cy: flip(c.cy)})
    dalej(front)
    const r = turn(z.dir, 2)
    const by = z.kol === 0 ? z.przekroj.wide - 1 : 1 - z.przekroj.wide
    const bok: Dir = z.kol === 0 ? opposite(r) : r
    dalej(bok)
    // Pasy są przed skrzyżowaniem i tam, gdzie z którejś strony dochodzi chodnik
    const chodnik = hasDir(mask, bok) || hasDir(streets(c.x + DX[r] * by, c.y + DY[r] * by), opposite(bok))
    if (chodnik || (hasDir(mask, front) && zapis(c.x + DX[front], c.y + DY[front])?.rola === 'skrzyzowanie')) {
      add({x: c.x + DX[r] * by, y: c.y + DY[r] * by, cx: DX[r] ? flip(c.cx) : c.cx, cy: DY[r] ? flip(c.cy) : c.cy})
    }
    return out
  }
  if (z.rola !== 'skrzyzowanie') return out
  dalej(c.cx > 0 ? 2 : 6)
  dalej(c.cy > 0 ? 4 : 0)
  // Wzdłuż boku, z którego nic nie wychodzi, idzie się prosto do następnego rogu
  const [x0, y0] = [c.x - z.dx, c.y - z.dy]
  for (const d of SIDES) {
    if ((d === 0 && c.cy > 0) || (d === 4 && c.cy < 0) || (d === 2 && c.cx < 0) || (d === 6 && c.cx > 0)) continue
    const n = DX[d] ? z.h : z.w
    const at = (i: number): [number, number] => (DX[d] ? [d === 2 ? x0 + z.w - 1 : x0, y0 + i] : [x0 + i, d === 4 ? y0 + z.h - 1 : y0])
    if (Array.from({length: n}, (_, i) => hasDir(streets(...at(i)), d)).some(Boolean)) continue
    add(
      DX[d]
        ? {x: c.x, y: c.cy > 0 ? y0 : y0 + z.h - 1, cx: c.cx, cy: flip(c.cy)}
        : {x: c.cx > 0 ? x0 : x0 + z.w - 1, y: c.y, cx: flip(c.cx), cy: c.cy}
    )
  }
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
