import {describe, expect, it} from 'vitest'
import {signalId} from '../src/server/world.ts'
import {type RouteRules} from '../src/server/sim/rozjazdy.ts'
import {semaforNa} from '../src/server/znaki.ts'
import {type Dir, DIRS, dirsOf, DX, DY, opposite, type Point, tileKey, turnBetween} from '../src/shared/geo.ts'
import {exits} from '../src/shared/rail.ts'
import {pick, sequence} from '../src/shared/random.ts'
import {Plac} from './plac.ts'

const BOK = 40

interface Pytanie {
  from: Point
  heading: Dir | null
  to: Point
  electric: boolean
  rules: RouteRules
}

/** To samo liczone najprościej, jak się da: pole po polu, bez pamięci i bez zgadywania, gdzie jest cel */
function koszt(g: Plac, {from, heading, to, electric, rules}: Pytanie): number {
  const w = g.world
  const best = new Map<number, number>()
  const open: {x: number; y: number; d: Dir; g: number}[] = []
  const krok = (x: number, y: number, d: Dir, bend: number, g0: number): void => {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    if (electric && !w.drut('rail', nx, ny, d)) return
    if (rules.closed?.(nx, ny, d) && !rules.closed(x, y, d)) return
    const wrong = w.znaki.at(nx, ny) & semaforNa(opposite(d)) && !(w.znaki.at(x, y) & semaforNa(d))
    const next = g0 + (d & 1 ? Math.SQRT2 : 1) + bend * 0.1 + (rules.extra?.(w.klucz('rail', nx, ny, d)) ?? 0) + (wrong ? 25 : 0)
    const key = tileKey(nx, ny) * 8 + d
    if (next >= (best.get(key) ?? Infinity) - 1e-9) return
    best.set(key, next)
    open.push({x: nx, y: ny, d, g: next})
  }
  if (from.x === to.x && from.y === to.y) return 0
  const mask = w.mask('rail', from.x, from.y, heading)
  for (const d of heading === null ? dirsOf(mask) : exits(mask, heading)) krok(from.x, from.y, d, 0, 0)
  while (open.length) {
    const {x, y, d, g: g0} = open.pop()!
    if (g0 > best.get(tileKey(x, y) * 8 + d)!) continue
    for (const next of exits(w.mask('rail', x, y, d), d)) krok(x, y, next, Math.abs(turnBetween(d, next)), g0)
  }
  return Math.min(...DIRS.map(d => best.get(tileKey(to.x, to.y) * 8 + d) ?? Infinity))
}

/** Ile kosztuje znaleziona trasa; Infinity, gdy nie da się nią przejechać */
function kosztTrasy(g: Plac, {from, heading, to, electric, rules}: Pytanie, route: readonly Dir[]): number {
  const w = g.world
  let {x, y} = from
  let into = heading
  let sum = 0
  for (const [i, d] of route.entries()) {
    const mask = w.mask('rail', x, y, into)
    if (!(into === null ? dirsOf(mask) : exits(mask, into)).includes(d)) return Infinity
    const [nx, ny] = [x + DX[d], y + DY[d]]
    if ((electric && !w.drut('rail', nx, ny, d)) || (rules.closed?.(nx, ny, d) && !rules.closed(x, y, d))) return Infinity
    const wrong = w.znaki.at(nx, ny) & semaforNa(opposite(d)) && !(w.znaki.at(x, y) & semaforNa(d))
    sum += (d & 1 ? Math.SQRT2 : 1) + (i && into !== null ? Math.abs(turnBetween(into, d)) * 0.1 : 0)
    sum += (rules.extra?.(w.klucz('rail', nx, ny, d)) ?? 0) + (wrong ? 25 : 0)
    ;[x, y, into] = [nx, ny, d]
  }
  return x === to.x && y === to.y ? sum : Infinity
}

describe('mapa rozjazdów', () => {
  it('znajduje trasy tak samo tanie jak szukanie pole po polu, choć w sieci ciągle ktoś coś zmienia', () => {
    let znalezione = 0
    for (let seed = 1; seed <= 12; seed++) {
      const g = new Plac()
      const r = sequence(seed)
      const n = (max: number): number => Math.floor(r() * max)
      const {game, world: w} = g
      const obcy = g.join('olek')
      const pola: Point[] = []
      const linia = (): void => {
        const a: [number, number] = [n(BOK), n(BOK)]
        const far = 6 + n(24)
        const d = pick(DIRS, r)
        const b: [number, number] = [a[0] + DX[d] * far, a[1] + DY[d] * far]
        const e = ((d + pick([-1, 1, 0], r) + 8) & 7) as Dir
        pola.push(...g.tor([a, b, [b[0] + DX[e] * 6, b[1] + DY[e] * 6]], {owner: r() < 0.2 ? obcy : g.p, drut: r() < 0.8}))
      }
      for (let i = 0; i < 14; i++) linia()
      for (let i = 0; i < 6; i++) {
        const {x, y} = pick(pola, r)
        const t = g.pociag('sa133', 0)
        t.motion = {...t.motion, x, y, dirs: [], seg: 0, d: 0}
        game.track.stand(t, [w.klucz('rail', x, y, pick(DIRS, r))])
      }
      for (let i = 0; i < 200; i++) {
        const co = n(12)
        const q = pick(pola, r)
        const [d = 0 as Dir] = dirsOf(w.rail(q.x, q.y))
        if (co === 0) linia()
        else if (co === 1 && w.rail(q.x, q.y)) {
          game.network.cut('rail', [q])
          for (const one of dirsOf(w.rail(q.x, q.y))) {
            const [x, y] = [q.x + DX[one], q.y + DY[one]]
            w.setTile('rail', x, y, w.rail(x, y) & ~(1 << opposite(one)))
          }
          w.setTile('rail', q.x, q.y, 0)
        } else if (co === 2) {
          const id = signalId(q.x, q.y, d)
          const jest = w.signals.get(id)
          if (jest) w.removeSignal(jest)
          else w.addSignal({id, x: q.x, y: q.y, dir: d, owner: g.p.id, red: false})
        } else if (co === 3) {
          w.setTile('wire', q.x, q.y, w.wire(q.x, q.y) ? 0 : 1)
          game.network.wired([{...q, bit: 1}])
        }
        const pytanie: Pytanie = {
          from: pick(pola, r),
          heading: r() < 0.5 ? null : pick(DIRS, r),
          to: pick(pola, r),
          electric: r() < 0.3,
          rules: {
            ...(r() < 0.5 && {extra: key => (game.track.on.has(key) ? 30 : 0)}),
            ...(r() < 0.3 && {closed: (x, y) => w.trackOwner(x, y) === obcy.id})
          }
        }
        const {from, heading, to, electric, rules} = pytanie
        const route = game.network.route('rail', from, heading, to, electric, rules)
        const tanio = koszt(g, pytanie)
        if (route) znalezione++
        expect(route ? kosztTrasy(g, pytanie, route) : Infinity).toBeCloseTo(tanio, 6)
      }
    }
    expect(znalezione).toBeGreaterThan(250)
  })
})
