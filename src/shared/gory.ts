import {type BiomeView} from './biomy.ts'
import {clamp, dirTo, hasDir, opposite} from './geo.ts'
import type {TileView} from './rail.ts'
import {tymSamymTunelem} from './tunele.ts'
import type {SpisWezlow} from './wezly.ts'
import {isRock, type WorldGen} from './worldgen.ts'

/**
 * Chodzenie po górach. Na każdym polu skały da się stanąć na wierzchu, a tam, gdzie biegnie tunel, także pod spodem.
 * Rozróżnia to `z` gracza: 0 to tunel, a więcej to zbocze. Tak samo liczy klient, serwer i ten, kto patrzy na innych.
 */
export interface GoryView extends Pick<TileView, 'kind' | 'rail' | 'tram' | 'road'>, Pick<BiomeView, 'biome'> {
  readonly gen: Pick<WorldGen, 'lava'>
  readonly spis: Pick<SpisWezlow, 'krok' | 'osiadz' | 'poziom'>
  /** Układ pasów: z niego wynika, które pola leżą pod jednym szerokim dachem */
  pasy?(x: number, y: number): number
  /** Wysokość narożnika siatki pól */
  corner(x: number, y: number): number
}
type Dziury = Pick<GoryView, 'kind' | 'rail' | 'tram' | 'road' | 'pasy'>

const wTunelu = (v: Dziury, x: number, y: number): number => v.rail(x, y) | v.tram(x, y) | v.road(x, y)
/** Czy pod skałą na tym polu biegnie tunel */
export const tunelPod = (v: Dziury, x: number, y: number): boolean => isRock(v.kind(x, y)) && wTunelu(v, x, y) !== 0

/** Wysokość zbocza, taka sama u wszystkich, bo wynika z samego ziarna */
export function zbocze(v: Pick<GoryView, 'corner'>, px: number, py: number): number {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const [a, b] = [px - x, py - y]
  const top = v.corner(x, y) * (1 - a) + v.corner(x + 1, y) * a
  const low = v.corner(x, y + 1) * (1 - a) + v.corner(x + 1, y + 1) * a
  return Math.max(0.1, top * (1 - b) + low * b)
}

/**
 * Czy po kroku z pola na pole jest się na wierzchu skały (true), w tunelu (false), czy na jego ścianie (null).
 * Do tunelu wchodzi się tylko wylotem. Kto podchodzi z boku, ten się wspina.
 */
export function naWierzchu(v: Dziury, ax: number, ay: number, nad: boolean, bx: number, by: number): boolean | null {
  const podZiemia = !nad && tunelPod(v, ax, ay)
  // Pod szerokim dachem wolno przejść z pasa na pas, także tam, gdzie obok jest jeszcze łąka
  if (!nad && tymSamymTunelem(v, ax, ay, bx, by)) return false
  if (!tunelPod(v, bx, by)) return podZiemia ? null : true
  if (isRock(v.kind(ax, ay))) return !podZiemia
  const d = dirTo(bx, by, ax, ay)
  return d === null ? wTunelu(v, ax, ay) === 0 : !(hasDir(wTunelu(v, bx, by), d) || hasDir(wTunelu(v, ax, ay), opposite(d)))
}

/** Żaru z krateru nikt nie przejdzie, nawet w kaloszach */
export const zar = (v: Pick<GoryView, 'biome' | 'gen'>, px: number, py: number): boolean =>
  v.biome(Math.floor(px), Math.floor(py)) === 'wulkan' && v.gen.lava(px, py)

/** Krok pieszego po ziemi, zboczu, tunelu i estakadzie: nowa wysokość albo null, gdy po drodze jest ściana */
export function krokPieszo(
  v: GoryView,
  x0: number,
  y0: number,
  z0: number,
  x: number,
  y: number,
  prog?: number,
  zapas?: number
): number | null {
  const [ax, ay, bx, by] = [Math.floor(x0), Math.floor(y0), Math.floor(x), Math.floor(y)]
  if (!isRock(v.kind(bx, by))) return v.spis.krok(x0, y0, isRock(v.kind(ax, ay)) ? 0 : z0, x, y, prog, zapas)
  const nad = naWierzchu(v, ax, ay, z0 > 0.03, bx, by)
  return nad === null ? null : nad ? zbocze(v, x, y) : 0
}

/** Wysokość kogoś, kogo właśnie tu postawiono: w tunelu zostaje w tunelu */
export function osiadzPieszo(v: GoryView, x: number, y: number, z: number): number {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  if (!isRock(v.kind(tx, ty))) return v.spis.osiadz(x, y, z)
  return tunelPod(v, tx, ty) && z <= 0.03 ? 0 : zbocze(v, x, y)
}

/** Najwolniej, jak się da iść pod górę: tyle zostaje z tempa na urwisku */
export const POD_GORE = 0.3
/**
 * Jaka część zwykłego tempa zostaje na zboczu, gdy idzie się w stronę (ux, uy). Szlak prowadzi stopniami i zakosami,
 * więc stromizna boli na nim o połowę mniej.
 */
export function tempoNaZboczu(v: Pick<GoryView, 'corner'>, x: number, y: number, ux: number, uy: number, szlak: boolean): number {
  const steep = (zbocze(v, x + ux * 0.3, y + uy * 0.3) - zbocze(v, x, y)) / 0.3
  const effort = Math.abs(steep) * (steep > 0 ? 1.1 : 0.6) * (szlak ? 0.5 : 1)
  return clamp((szlak ? 1 : 0.8) / (1 + effort), POD_GORE, 1)
}
