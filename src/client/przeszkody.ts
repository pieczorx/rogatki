import {OZDOBY, type OzdobaType} from '../shared/catalog/ozdoby.ts'
import {tileKey} from '../shared/geo.ts'
import {angleOfTurn} from '../shared/ozdoby.ts'
import type {OzdobaInfo} from '../shared/protocol.ts'
import {world} from './world.ts'

// Ławki, latarnie i płoty zatrzymują tylko własną postać. Serwer ich nie pilnuje, bo to wygoda, a nie zabezpieczenie.

/** Węziej niż przy ścianie domu, żeby dało się przecisnąć między ławką a koszem */
const BODY = 0.07
/** Kto tyle milisekund napiera na płot, ten przez niego przełazi. Inaczej czterema płotami dałoby się kogoś zamknąć. */
const PATIENCE = 380

interface Thing {
  o: OzdobaInfo
  type: OzdobaType & {solid: number}
}
const tiles = new Map<number, Thing[]>()
const placed = new Map<number, number>()

function forget(id: number): void {
  const key = placed.get(id)
  if (key === undefined) return
  placed.delete(id)
  const rest = tiles.get(key)!.filter(t => t.o.id !== id)
  if (rest.length) tiles.set(key, rest)
  else tiles.delete(key)
}
world.on('ozdoba-gone', o => forget(o.id))
world.on('ozdoba', o => {
  forget(o.id)
  const type = OZDOBY.get(o.type)
  if (!type?.solid || type.mount || type.gap) return
  const key = tileKey(Math.floor(o.x), Math.floor(o.y))
  placed.set(o.id, key)
  tiles.set(key, [...(tiles.get(key) ?? []), {o, type: type as Thing['type']}])
})

/** Najkrótsza droga na zewnątrz rzeczy albo null, gdy nikt w niej nie stoi */
function out({o, type}: Thing, x: number, y: number): [number, number] | null {
  const [dx, dy] = [x - o.x, y - o.y]
  const deep = type.solid + BODY
  if (!type.wide) {
    const far = Math.hypot(dx, dy)
    if (far >= deep) return null
    return far > 1e-4 ? [(dx / far) * (deep - far), (dy / far) * (deep - far)] : [deep, 0]
  }
  const long = type.wide + BODY / 2
  const [cos, sin] = [Math.cos(angleOfTurn(o.turn)), Math.sin(angleOfTurn(o.turn))]
  const [u, v] = [dx * cos - dy * sin, dx * sin + dy * cos]
  if (Math.abs(u) >= long || Math.abs(v) >= deep) return null
  const [pu, pv] = [(long - Math.abs(u)) * (u < 0 ? -1 : 1), (deep - Math.abs(v)) * (v < 0 ? -1 : 1)]
  const [a, b] = Math.abs(pu) < Math.abs(pv) ? [pu, 0] : [0, pv]
  return [a * cos + b * sin, -a * sin + b * cos]
}

/** Rzeczy, przez które postać właśnie przełazi, i od kiedy na coś napiera */
const over = new Set<number>()
let since = 0
let last = 0

/** Obchodzi drobiazgi po kroku z (x0, y0) o (dx, dy). Nigdy nie przesuwa dalej, niż sięgał krok. */
export function omin(at: {x: number; y: number}, x0: number, y0: number, dx: number, dy: number, now = performance.now()): void {
  const step = Math.hypot(dx, dy)
  if (!tiles.size || step < 1e-6) return
  const [tx, ty] = [Math.floor(at.x), Math.floor(at.y)]
  let hit: Thing | null = null
  const under = new Set<number>()
  for (let x = tx - 1; x <= tx + 1; x++)
    for (let y = ty - 1; y <= ty + 1; y++)
      for (const thing of tiles.get(tileKey(x, y)) ?? []) {
        const push = out(thing, at.x, at.y)
        if (!push) continue
        under.add(thing.o.id)
        if (over.has(thing.o.id)) continue
        at.x += push[0]
        at.y += push[1]
        hit = thing
      }
  for (const id of over) if (!under.has(id)) over.delete(id)
  if (!hit) return
  const far = Math.hypot(at.x - x0, at.y - y0)
  if (far > step) {
    at.x = x0 + ((at.x - x0) * step) / far
    at.y = y0 + ((at.y - y0) * step) / far
  }
  const ahead = ((at.x - x0) * dx + (at.y - y0) * dy) / (step * step)
  if (ahead > 0.3) return
  if (now - last > 250) since = now
  last = now
  if (now - since > PATIENCE) {
    over.add(hit.o.id)
    since = now
    return
  }
  if (hit.type.wide) return
  // Prosto w słup: krok w bok, w tę stronę, z której już się jest
  const side = (hit.o.x - x0) * dy - (hit.o.y - y0) * dx >= 0 ? 1 : -1
  at.x = x0 - dy * 0.7 * side
  at.y = y0 + dx * 0.7 * side
}
