import type {Pattern, Vehicle, VehicleLook} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import type {End, Hull, Skin} from './hull.ts'
import {against, both, GLASS, GLASS_LIGHT, grab, luminance, pane, rim, RUBBER, slat, step} from './parts.ts'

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

export interface WindowStyle {
  /** Szerokość szyby, od której zależy ich liczba */
  pane: number
  gap?: number
  s0?: number
  s1?: number
  color: string
  /** Kolor ramki; bez niej szyba leży równo ze ścianą jak w nowych pociągach */
  frame?: string
  /** Firanka albo roleta u góry */
  blind?: string
  seed?: number
  /** Bez pasażerów: maszynownia, WARS nocą */
  empty?: boolean
  /** Wysunięcie szyby, gdy pod nią leży jeszcze pas malowania */
  lift?: number
}

/** Zapamiętuje, że w tym miejscu burty widać ludzi */
function opening(hull: Hull, x: number, w: number, s0: number, s1: number, door: boolean): void {
  const low = hull.sideAt(x, s0, 1)
  const high = hull.sideAt(x, s1, 1)
  hull.shape.openings.push({
    x,
    y: (low[1] + high[1]) / 2,
    // Głowa jest w górnej połowie okna, a burta nad pasem bywa pochylona
    z: hull.sideAt(x, s0 + (s1 - s0) * 0.62, 1)[2],
    w,
    h: high[1] - low[1],
    door,
    key: Math.round(x * 200) + Math.round(low[1] * 90) * 7
  })
}

/** Jedno okno na obu burtach: szyba, błysk i ramka. Kto w nim siedzi, zależy od pociągu, patrz podrozni.ts. */
export function sideWindow(hull: Hull, x0: number, x1: number, o: WindowStyle, seat = 0): void {
  const s = hull.shape
  const {belt, top} = hull.lv
  const s0 = o.s0 ?? belt + 0.1
  const s1 = o.s1 ?? top - 0.1
  const mid = (x0 + x1) / 2
  const w = x1 - x0
  if (!o.empty) opening(hull, mid, w, s0, s1, false)
  both(side => {
    const f = hull.onSide(mid, (s0 + s1) / 2, side)
    const low = hull.sideAt(mid, s0, 1)
    const high = hull.sideAt(mid, s1, 1)
    const h = Math.hypot(high[1] - low[1], high[2] - low[2])
    const lift = o.lift ?? (o.frame ? 0.001 : 0.006)
    s.as({gloss: 0.92}, () => pane(s, f, 0, 0, w, h, o.color, lift, 1))
    s.drobne(() => {
      const inner = {...f, o: [f.o[0] + f.n[0] * lift, f.o[1] + f.n[1] * lift, f.o[2] + f.n[2] * lift] as const}
      const key = hash(Math.round(mid * 50) + (o.seed ?? 0) * 13, side, seat)
      if (o.blind && key % 3 === 0) pane(s, inner, 0, h * 0.32, w, h * 0.36, o.blind, 0.001, 0.25)
      if (o.frame) {
        rim(s, f, 0, 0, w, h, 0.011, 0.0085, o.frame)
        if (h > 0.1 && w > 0.09) pane(s, f, 0, h * 0.2, w, 0.006, o.frame, 0.003)
      }
    })
  })
}

/** Okna w równych odstępach między drzwiami */
export function windows(hull: Hull, x0: number, x1: number, doors: readonly number[], doorWide: number, o: WindowStyle): void {
  const gap = o.gap ?? 0.035
  const cuts = [x0 - doorWide / 2, ...[...doors].sort((a, b) => a - b), x1 + doorWide / 2]
  let seat = 0
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1]! + doorWide / 2 + gap
    const b = cuts[i]! - doorWide / 2 - gap
    if (b - a < 0.06) continue
    const count = Math.max(1, Math.round((b - a + gap) / (o.pane + gap)))
    const wide = (b - a - gap * (count - 1)) / count
    for (let k = 0; k < count; k++) {
      const x = a + k * (wide + gap)
      sideWindow(hull, x, x + wide, o, seat++)
    }
  }
}

/** Drzwi od progu po okap: uszczelka, ciepłe wnętrze za skrzydłami i skrzydła, które odjeżdżają na stacji */
export function door(
  hull: Hull,
  x: number,
  wide: number,
  color: string,
  o: {s0?: number; s1?: number; glass?: string; leaves?: 1 | 2; short?: boolean; low?: number; high?: number; bare?: boolean} = {}
): void {
  const s = hull.shape
  const {belt, top} = hull.lv
  const s0 = o.s0 ?? 0.35
  const s1 = o.s1 ?? top + 0.35
  const glass = o.glass ?? GLASS
  const low = o.low ?? (o.short ? belt + 0.05 : belt - 0.45)
  const high = o.high ?? top
  hull.rect(x - wide / 2 - 0.012, x + wide / 2 + 0.012, s0 - 0.05, s1 + 0.05, RUBBER, {lift: 0.0025})
  hull.rect(x - wide / 2, x + wide / 2, s0 + 0.1, s1, '#6b5238', {lift: 0.004, glow: 0.55})
  const leaves = o.leaves === 1 ? [0] : [-1, 1]
  const w = wide / leaves.length
  opening(hull, x, wide * 0.8, low + 0.1, high, true)
  for (const e of leaves) {
    const cx = x + (e * w) / 2
    s.ruch('drzwi', e === 0 ? w * 0.95 : e * w * 0.92, 0, 0, () => {
      hull.rect(cx - w / 2 + 0.002, cx + w / 2 - 0.002, s0, s1, color, {lift: 0.0075})
      s.as({gloss: 0.92}, () => hull.rect(cx - w * 0.3, cx + w * 0.3, low + 0.1, high, glass, {lift: 0.0095, glow: 1}))
      s.drobne(() => {
        both(side => {
          const f = hull.onSide(cx - (e || 1) * w * 0.38, belt - 0.2, side)
          pane(s, f, 0, 0, 0.008, 0.034, '#f0c23a', 0.011)
        })
      })
    })
  }
  if (o.bare) return
  s.drobne(() => {
    both(side => {
      const f = hull.onSide(x, s1 + 0.12, side)
      slat(s, f, 0, 0, wide + 0.05, 0.008, 0.012, shade(color, 0.7))
    })
  })
  const p = hull.sideAt(x, s0, 1)
  step(s, x, p[1] - 0.016, p[2], wide * 0.94)
  for (const e of [-1, 1])
    grab(s, x + e * (wide / 2 + 0.022), hull.sideAt(x, 1.3, 1)[1], hull.sideAt(x, belt + 0.7, 1)[1], hull.sideAt(x, belt, 1)[2])
}

/** Rynna wzdłuż dachu i listwa u dołu pudła: dwie kreski, które robią z klocka wagon */
export function trims(hull: Hull, roof: string, low: string, o: {gutter?: boolean} = {}): void {
  const s = hull.shape
  const mid = (hull.front + hull.rear) / 2
  const l = hull.front - hull.rear
  both(side => {
    if (o.gutter !== false) slat(s, hull.onSide(mid, hull.lv.edge - 0.04, side), 0, 0, l, 0.012, 0.011, shade(roof, 0.85), shade(roof, 1.2))
    slat(s, hull.onSide(mid, 0.6, side), 0, 0, l, 0.014, 0.006, low)
  })
}

/** Przetłoczenia blachy wzdłuż burty */
export function ribs(hull: Hull, levels: readonly number[], color: string, h = 0.008, out = 0.006): void {
  const mid = (hull.front + hull.rear) / 2
  both(side => {
    for (const k of levels) slat(hull.shape, hull.onSide(mid, k, side), 0, 0, hull.front - hull.rear, h, out, color)
  })
}

/** Żaluzja: ciemna wnęka i skośne listwy, na których łapie się światło */
export function louvre(hull: Hull, x0: number, x1: number, s0: number, s1: number, color: string, bars = 4): void {
  const s = hull.shape
  const mid = (x0 + x1) / 2
  hull.rect(x0, x1, s0, s1, shade(color, 0.42), {lift: 0.002})
  both(side => {
    for (let i = 0; i < bars; i++) {
      const f = hull.onSide(mid, s0 + ((s1 - s0) * (i + 0.5)) / bars, side)
      s.quad(
        ...([
          [-(x1 - x0) / 2, -0.007, 0.012],
          [(x1 - x0) / 2, -0.007, 0.012],
          [(x1 - x0) / 2, 0.007, 0.003],
          [-(x1 - x0) / 2, 0.007, 0.003]
        ].map(([a, b, c]) => [
          f.o[0] + f.r[0] * a! + f.u[0] * b! + f.n[0] * c!,
          f.o[1] + f.r[1] * a! + f.u[1] * b! + f.n[1] * c!,
          f.o[2] + f.r[2] * a! + f.u[2] * b! + f.n[2] * c!
        ]) as unknown as [Vec, Vec, Vec, Vec]),
        color
      )
    }
  })
  s.drobne(() =>
    both(side => {
      const a = hull.sideAt(mid, s0, 1)
      const b = hull.sideAt(mid, s1, 1)
      rim(s, hull.onSide(mid, (s0 + s1) / 2, side), 0, 0, x1 - x0, Math.hypot(a[1] - b[1], a[2] - b[2]), 0.008, 0.007, color)
    })
  )
}

/** Numer boczny drobnym drukiem */
export function numberOf(p: Part): string {
  const inside = /\(([^)]+)\)/.exec(p.v.model ?? '')?.[1] ?? /^[A-Z]{2}\d+/.exec(p.v.model ?? '')?.[0]
  if (!inside) return ''
  return `${inside.replace(/\s/g, '')}-${100 + (hash(p.v.id.length, p.v.price, 5) % 880)}`
}

export const tone = (p: Part): string => against(p.look.pattern === 'dol' ? p.c.accent : p.c.body, '#23252b', '#f7f2e2')

/** Od tego każdy człon zaczyna: lakier bez śniegu */
export const paintLook = (s: Bryla): void => void s.look({gloss: 0.55, season: 'czysty'})
