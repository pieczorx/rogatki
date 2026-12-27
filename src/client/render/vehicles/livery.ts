import type {Pattern, Vehicle, VehicleLook} from '../../../shared/catalog/types.ts'
import {shade} from '../kit.ts'
import type {End, Hull, Skin} from './hull.ts'
import {GLASS, GLASS_LIGHT, luminance} from './parts.ts'

export type Colors = VehicleLook['colors']
export interface Paint {
  body: string
  accent: string
}

/** Człon, który właśnie budujemy */
export interface Part {
  v: Vehicle
  look: VehicleLook
  c: Colors
  /** Numer członu od czoła i ile ich jest */
  i: number
  n: number
  /** Połowa długości członu */
  h: number
  cabFront: boolean
  cabRear: boolean
}

export const has = (p: Part, extra: NonNullable<VehicleLook['extras']>[number]): boolean => p.look.extras?.includes(extra) ?? false

/** Malowanie gracza: czoło idzie za kolorem, który miało w oryginale */
export function repaint(c: Colors, paint?: Paint): Colors {
  if (!paint) return c
  return {body: paint.body, accent: paint.accent, front: c.front === c.body ? paint.body : paint.accent, roof: c.roof}
}

/** Pas okien jest prawie czarny, więc szyby muszą być jaśniejsze */
const BAND = '#1f2329'
export const glassFor = (pattern: Pattern): string => (pattern === 'okna' ? GLASS_LIGHT : GLASS)

export interface SkinStyle {
  /** Czoło w całości w kolorze czoła, razem z dachem nad kabiną */
  mask?: boolean
  skirt?: string
  windscreen?: string
}

/**
 * Kolory pudła, które wypełniają całe pasy przekroju. Krawędź dachu zawsze niesie kolor burty,
 * bo z kamery nad pociągiem widać ją lepiej niż samą burtę.
 */
export function skinOf(p: Part, hull: Hull, o: SkinStyle = {}): Skin {
  const {c, look} = p
  const {belt, top, eave, edge} = hull.lv
  const low = look.pattern === 'dol' ? c.accent : c.body
  const skirt = o.skirt ?? shade(low, 0.82)
  const wall = shade(c.body, 0.62)
  return (part, ring, band) => {
    // Ściana za harmonijką albo szczyt wagonu
    if (part !== 'bok' && !(part === 'czolo' ? p.cabFront : p.cabRear)) return wall
    if (band >= edge) return part === 'bok' || !o.mask ? c.roof : c.front
    if (part === 'bok') {
      if (band === 0) return skirt
      if (band < belt) return low
      if (band < top) return look.pattern === 'okna' ? BAND : c.body
      if (band === edge - 1) return look.pattern === 'okna' ? c.accent : c.body
      return c.body
    }
    if (band === 0) return shade(c.front, 0.8)
    if (band >= belt && band < top) return o.windscreen && ring < 2 ? o.windscreen : o.mask ? c.front : c.body
    if (band < belt || o.mask) return c.front
    return band >= eave && c.front !== c.body && look.pattern !== 'dol' ? c.front : c.body
  }
}

/** Pasy, skosy i fale na burcie. Zawijają się na krawędź dachu, żeby było je widać z góry. */
export function decorate(p: Part, hull: Hull): void {
  const {c, look} = p
  const {belt, top, eave, edge} = hull.lv
  const {front, rear} = hull
  const second = c.front !== c.body && c.front !== c.accent ? c.front : shade(c.accent, luminance(c.accent) > 0.5 ? 0.78 : 1.35)
  const cabs: End[] = [...(p.cabFront ? [1 as const] : []), ...(p.cabRear ? [-1 as const] : [])]
  switch (look.pattern) {
    case 'pas':
      hull.rect(rear, front, belt - 0.62, belt - 0.16, c.accent)
      hull.rect(rear, front, eave + 0.1, eave + 0.62, c.accent)
      break
    case 'dwa-pasy':
      hull.rect(rear, front, belt - 0.78, belt - 0.4, c.accent)
      hull.rect(rear, front, eave + 0.05, edge - 0.15, c.accent)
      break
    case 'okna':
      hull.rect(rear, front, belt - 0.34, belt - 0.02, c.accent)
      break
    case 'dol':
      hull.rect(rear, front, belt - 0.12, belt + 0.02, second)
      break
    case 'fala': {
      const steps = p.look.body === 'skrzynia' ? 3 : 5
      // Fala narasta w stronę czoła; w pociągu o dwóch kabinach od środka na boki
      const height = (x: number): number => {
        const along = (x + p.h) / (2 * p.h)
        const whole = p.n === 1 ? along : (p.n - 1 - p.i + along) / p.n
        const lift = Math.abs(whole - 0.5) * 2
        return belt - 0.75 + lift ** 2 * (edge - belt + 0.75) + Math.sin(whole * p.n * 7) * 0.22 * (1 - lift)
      }
      for (let i = 0; i < steps; i++) {
        const x0 = rear + ((front - rear) * i) / steps
        const x1 = rear + ((front - rear) * (i + 1)) / steps
        const a = height(x0)
        const b = height(x1)
        hull.side(
          [
            [x0, 0.4],
            [x1, 0.4],
            [x1, b],
            [x0, a]
          ],
          c.accent
        )
        hull.side(
          [
            [x0, a],
            [x1, b],
            [x1, Math.min(edge, b + 0.3)],
            [x0, Math.min(edge, a + 0.3)]
          ],
          second
        )
      }
      break
    }
    case 'skos': {
      hull.rect(rear, front, 1, 1.28, c.accent)
      const wide = (front - rear) * (p.n === 1 ? 0.2 : 0.3)
      for (const end of cabs) {
        const x = end > 0 ? front : rear
        const lean = 0.16
        hull.side(
          [
            [x, 0.2],
            [x - end * (wide + lean), 0.2],
            [x - end * wide * 0.8, edge],
            [x, edge]
          ],
          c.accent
        )
        hull.side(
          [
            [x - end * (wide + lean + 0.03), 0.2],
            [x - end * (wide + lean + 0.1), 0.2],
            [x - end * (wide * 0.8 + 0.1), edge],
            [x - end * (wide * 0.8 + 0.03), edge]
          ],
          second
        )
      }
      if (!cabs.length) {
        for (const k of [0, 1]) {
          const x = -0.1 + k * 0.13
          hull.side(
            [
              [x - 0.12, 0.2],
              [x - 0.04, 0.2],
              [x + 0.12, edge],
              [x + 0.04, edge]
            ],
            k ? second : c.accent
          )
        }
      }
      break
    }
    case 'gladki':
      if (top) hull.rect(rear, front, eave + 0.1, eave + 0.35, shade(c.accent, 1))
  }
}

/** Okna w równych odstępach między drzwiami */
export function windows(
  hull: Hull,
  x0: number,
  x1: number,
  doors: readonly number[],
  doorWide: number,
  o: {pane: number; gap?: number; s0?: number; s1?: number; color: string; lift?: number}
): void {
  const {belt, top} = hull.lv
  const gap = o.gap ?? 0.035
  const cuts = [x0 - doorWide / 2, ...[...doors].sort((a, b) => a - b), x1 + doorWide / 2]
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1]! + doorWide / 2 + gap
    const b = cuts[i]! - doorWide / 2 - gap
    if (b - a < 0.06) continue
    const count = Math.max(1, Math.round((b - a + gap) / (o.pane + gap)))
    const pane = (b - a - gap * (count - 1)) / count
    for (let k = 0; k < count; k++) {
      const x = a + k * (pane + gap)
      hull.rect(x, x + pane, o.s0 ?? belt + 0.08, o.s1 ?? top - 0.08, o.color, {glow: 1, lift: o.lift ?? 0.006})
    }
  }
}

/** Drzwi dwuskrzydłowe od progu po okap */
export function door(
  hull: Hull,
  x: number,
  wide: number,
  color: string,
  o: {s0?: number; s1?: number; glass?: string; leaves?: 1 | 2; short?: boolean} = {}
): void {
  const {belt, top} = hull.lv
  const s1 = o.s1 ?? top + 0.35
  hull.rect(x - wide / 2, x + wide / 2, o.s0 ?? 0.35, s1, color, {lift: 0.005})
  const glass = o.glass ?? GLASS
  const low = o.short ? belt + 0.05 : belt - 0.45
  if (o.leaves === 1) {
    hull.rect(x - wide * 0.3, x + wide * 0.3, belt + 0.1, top, glass, {lift: 0.008, glow: 1})
    return
  }
  hull.rect(x - wide * 0.42, x - wide * 0.05, low, top, glass, {lift: 0.008, glow: 1})
  hull.rect(x + wide * 0.05, x + wide * 0.42, low, top, glass, {lift: 0.008, glow: 1})
}
