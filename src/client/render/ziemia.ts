import {PLOT} from '../../shared/balance.ts'
import {CHUNK, tileKey, tileOf} from '../../shared/geo.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {estateOf, plotAt, plotCorner} from '../../shared/ziemia.ts'
import {szkicNaMapie} from '../../shared/wezly.ts'
import {type ClientChunk, world} from '../world.ts'
import type {NaRaty} from './batch.ts'
import type {Built} from './ground.ts'
import {Shape, type Vec} from './kit.ts'
import {ownerColor} from './town.ts'

const PALE = '#f7f1e2'
const SALE = '#ffc83d'

/** Boki działki: do sąsiada i od narożnika do narożnika, środek zawsze po prawej */
const EDGES = [
  [0, -1, 0, 0, 1, 0],
  [1, 0, 1, 0, 1, 1],
  [0, 1, 1, 1, 0, 1],
  [-1, 0, 0, 1, 0, 0]
] as const

/** Pole, na którym da się wbić kołek: bez ulicy, toru i wody */
const bare = (x: number, y: number): boolean => isBuildable(world.kind(x, y)) && !world.road(x, y) && !world.rail(x, y) && !world.tram(x, y)

/**
 * Krawężnik w kolorze właściciela dookoła kupionej ziemi. Sąsiednie działki jednej osoby mają wspólną ramkę, a ziemia
 * na sprzedaż ma ją w żółte pasy, więc okazję widać z daleka bez czytania.
 */
export function* landLayer(c: ClientChunk): NaRaty<Built> {
  const s = new Shape().look({season: 'odsniezany'})
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  // Między łącznicami własnego węzła ramka działki tylko plątałaby się pod kołami
  const wezly = world.spis.wokol(x0, y0, x0 + CHUNK, y0 + CHUNK).map(w => ({...w, ...szkicNaMapie(w), x: w.x, y: w.y}))
  const wWezle = (x: number, y: number, owner: number): boolean =>
    wezly.some(w => w.owner === owner && x >= w.x && y >= w.y && x < w.x + w.w && y < w.y + w.h)
  const at = (x: number, y: number, up: number): Vec => [x, Math.max(0, world.ground(x, y)) + up, y]
  for (let x = x0; x < x0 + CHUNK; x += PLOT) {
    yield
    for (let y = y0; y < y0 + CHUNK; y += PLOT) {
      const p = world.parcel(plotAt(x, y))
      if (!p) continue
      const color = ownerColor(p.owner)
      for (const [dx, dy, ax, ay, bx, by] of EDGES) {
        const next = world.parcel(plotAt(x + dx * PLOT, y + dy * PLOT))
        if (next?.owner === p.owner && (next.price === null) === (p.price === null)) continue
        const [ux, uy] = [bx - ax, by - ay]
        for (let i = 0; i < PLOT; i++) {
          const px = x + ax * PLOT + ux * i
          const py = y + ay * PLOT + uy * i
          // Do środka działki jest w prawo od kierunku obchodzenia
          const [nx, ny] = [-uy, ux]
          const [tx, ty] = [Math.floor(px + ux * 0.5 + nx * 0.5), Math.floor(py + uy * 0.5 + ny * 0.5)]
          if (!bare(tx, ty) || wWezle(tx, ty, p.owner)) continue
          const [near, far, up] = [0.04, 0.14, 0.055]
          const tone = p.price !== null && i % 2 ? SALE : color
          const [a, b] = [0, 1].map(k => [px + ux * k, py + uy * k] as const)
          const edge = (q: readonly [number, number], side: number, h: number): Vec => at(q[0] + nx * side, q[1] + ny * side, h)
          s.quad(edge(a!, near, up), edge(b!, near, up), edge(b!, far, up), edge(a!, far, up), tone)
          s.quad(edge(a!, near, -0.03), edge(b!, near, -0.03), edge(b!, near, up), edge(a!, near, up), tone)
          s.quad(edge(b!, far, -0.03), edge(a!, far, -0.03), edge(a!, far, up), edge(b!, far, up), tone)
          if (i) continue
          // Kołek mierniczego w narożniku
          const [hx, h, hy] = at(px + nx * 0.08 + ux * 0.08, py + ny * 0.08 + uy * 0.08, 0)
          s.box(hx, h - 0.03, hy, 0.09, 0.15, 0.09, color)
          s.box(hx, h + 0.12, hy, 0.1, 0.03, 0.1, PALE, {bottom: true})
        }
      }
    }
  }
  return {geometry: s.vertices ? s.build() : null}
}

export interface Sign {
  /** Działka, którą otwiera kliknięcie w tabliczkę */
  plot: number
  owner: number
  ownerName: string
  ownerCountry: string | undefined
  price: number | null
  x: number
  y: number
}

/** Gdzie wbić tabliczkę: jak najbliżej widza, czyli od południa, i nie na ulicy ani w ścianie */
function spotFor(plots: readonly number[]): {plot: number; x: number; y: number} {
  let best = {plot: plots[0]!, x: 0, y: 0, score: -Infinity}
  for (const plot of plots) {
    const o = plotCorner(plot)
    for (let i = 0; i < PLOT; i++) {
      const [x, y] = [o.x + i, o.y + PLOT - 1]
      const score = (bare(x, y) && !world.blocked(x, y) ? 1000 : 0) + y * 4 - Math.abs(i - 0.6)
      if (score > best.score) best = {plot, x: x + 0.5, y: y + 0.74, score}
    }
  }
  return best
}

/** Tabliczki w okolicy: jedna na przyległe działki tej samej osoby, a przy sprzedaży jedna na każdy zestaw z ceną */
export function signsNear(x: number, y: number, reach: number): Sign[] {
  const out: Sign[] = []
  const seen = new Set<number>()
  for (const p of world.parcels.values()) {
    if (seen.has(p.plot)) continue
    const o = plotCorner(p.plot)
    if (Math.hypot(o.x + PLOT / 2 - x, o.y + PLOT / 2 - y) > reach) continue
    const group: number[] = [p.plot]
    seen.add(p.plot)
    if (p.price !== null) {
      for (const plot of estateOf(world, p.plot).plots) {
        if (seen.has(plot) || world.parcel(plot)?.owner !== p.owner) continue
        seen.add(plot)
        group.push(plot)
      }
    } else {
      for (let i = 0; i < group.length; i++) {
        const q = tileOf(group[i]!)
        for (const [dx, dy] of EDGES) {
          const next = tileKey(q.x + dx, q.y + dy)
          const n = seen.has(next) ? undefined : world.parcel(next)
          if (n?.owner !== p.owner || n.price !== null) continue
          seen.add(next)
          group.push(next)
        }
      }
    }
    out.push({...spotFor(group), owner: p.owner, ownerName: p.ownerName, ownerCountry: p.ownerCountry, price: p.price})
  }
  return out
}
