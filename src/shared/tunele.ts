import {type Dir, DX, DY, isDiagonal, type Point, turn} from './geo.ts'
import {czytaj, type Przekroj} from './pasy.ts'
import {isRock, type Terrain} from './worldgen.ts'

/** Czy ten przekrój zmieści się w zwykłej rurze tunelu i na zwykłym moście */
export const waski = (p: Przekroj): boolean => p.wide === 1 && p.half <= 0.29

export interface TunelView {
  kind(x: number, y: number): Terrain
  pasy?(x: number, y: number): number
}

/** Plaster szerokiej drogi pod górą: pierwsze pole od lewej i kierunek drogi */
export interface Rura extends Point {
  przekroj: Przekroj
  dir: Dir
}

/** Tyle ma ściana szerokiego tunelu: o tyle węższy jest w środku od pól, na których leży */
export const SCIANA = 0.04

/** Plastry przed i za tym miejscem, między którymi nie warto wychodzić na światło: dwa portale stałyby zderzak w zderzak */
const SZCZELINY = [
  [-1, 1],
  [-1, 2],
  [-2, 1]
] as const

/**
 * Szeroki tunel, w którym leży to pole. Góra rzadko zaczyna się równo w poprzek drogi, więc pod dachem jest cały plaster,
 * gdy choć jedno jego pole leży w skale, a razem z nim szczelina na jedno albo dwa pola między skałami.
 */
export function szerokaRura(v: TunelView, x: number, y: number): Rura | null {
  const code = v.pasy?.(x, y)
  const z = code ? czytaj(code) : null
  if (z?.rola !== 'prosta' || waski(z.przekroj) || isDiagonal(z.dir)) return null
  const {przekroj, dir, kol} = z
  const r = turn(dir, 2)
  const [x0, y0] = [x - DX[r] * kol, y - DY[r] * kol]
  const moj = v.pasy!(x0, y0)
  const wSkale = (n: number): boolean => {
    const [sx, sy] = [x0 + DX[dir] * n, y0 + DY[dir] * n]
    if (n && v.pasy!(sx, sy) !== moj) return false
    for (let i = 0; i < przekroj.wide; i++) if (isRock(v.kind(sx + DX[r] * i, sy + DY[r] * i))) return true
    return false
  }
  return wSkale(0) || SZCZELINY.some(([a, b]) => wSkale(a) && wSkale(b)) ? {x: x0, y: y0, przekroj, dir} : null
}

/** Czy krok z pola na pole zostaje w tym samym szerokim tunelu, choćby jedno z nich nie leżało w skale */
export function tymSamymTunelem(v: TunelView, ax: number, ay: number, bx: number, by: number): boolean {
  const a = szerokaRura(v, ax, ay)
  const b = a && szerokaRura(v, bx, by)
  if (!a || !b || a.dir !== b.dir || a.przekroj.id !== b.przekroj.id) return false
  const r = turn(a.dir, 2)
  // Ten sam rząd plastrów: początki różnią się tylko wzdłuż drogi
  return (b.x - a.x) * DX[r] + (b.y - a.y) * DY[r] === 0
}

/** Czy ten punkt leży w bocznej ścianie szerokiego tunelu. Przy wylocie za ścianą bywa już łąka, a nie skała. */
export function wScianieTunelu(v: TunelView, px: number, py: number): boolean {
  const q = szerokaRura(v, Math.floor(px), Math.floor(py))
  if (!q) return false
  const r = turn(q.dir, 2)
  const o = (px - q.x - 0.5) * DX[r] + (py - q.y - 0.5) * DY[r] - (q.przekroj.wide - 1) / 2
  return Math.abs(o) > q.przekroj.wide / 2 - SCIANA
}
