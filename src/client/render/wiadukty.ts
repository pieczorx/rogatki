import {wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {chunkAt, DX, DY} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {polaWiaduktu, type Wiadukt, wysokosc} from '../../shared/wiadukty.ts'
import {world} from '../world.ts'
import type {Shape} from './kit.ts'
import {beside, type Knot, knotAt, turnOf} from './line.ts'
import {CARRIER, mast, MAST_SIDE, WIRE_LEVEL} from './models/rails.ts'
import {OVERHEAD} from './models/mosty/klocki.ts'
import {stick} from './models/tools.ts'
import {wiaduktModel} from './models/wiadukty.ts'
import {drawRails, drawSleepers, type Pen} from './tracks.ts'

type Ulozony = Pick<Wiadukt, 'type' | 'layer' | 'x' | 'y' | 'dir' | 'n'>

const UKOS = 0b10101010

/**
 * Gdzie pod przęsłem wolno postawić filar: na granicy pól, ale nie w środku szerokiej drogi i nie na torze, który
 * przechodzi pod spodem na skos i ścina tam narożnik.
 */
export function filaryPod(w: Ulozony): number[] {
  const {rampa} = wiaduktType(w.type)
  const at = (i: number): [number, number] => [w.x + DX[w.dir] * i, w.y + DY[w.dir] * i]
  const skos = (i: number): boolean => ((world.rail(...at(i)) | world.tram(...at(i))) & UKOS) !== 0
  const out: number[] = []
  for (let s = rampa + 1; s < w.n - rampa; s++)
    if (!skos(s - 1) && !skos(s) && !(world.road(...at(s - 1)) && world.road(...at(s)))) out.push(s)
  return out
}

export const modelWiaduktu = (w: Ulozony): Shape => wiaduktModel(w.type, w.n, filaryPod(w))

/** Środek wiaduktu i obrót, bo tam jest zero modelu */
export const srodekWiaduktu = ({x, y, dir, n}: Ulozony): {x: number; y: number; turn: number} => ({
  x: x + 0.5 + (DX[dir] * (n - 1)) / 2,
  y: y + 0.5 + (DY[dir] * (n - 1)) / 2,
  turn: Math.atan2(-DY[dir], DX[dir])
})

/** Oś toru na wiadukcie, co pół pola, od krawędzi pierwszej rampy; `from` i `to` to pola od początku */
export function osWiaduktu(w: Ulozony, from = 0, to = w.n): Knot[] {
  const [ux, uy] = [DX[w.dir], DY[w.dir]]
  const steps = Math.round((to - from) * 2)
  return Array.from({length: steps + 1}, (_, i) => {
    const s = from + i / 2
    return {x: w.x + 0.5 + ux * (s - 0.5), y: wysokosc(w, s), z: w.y + 0.5 + uy * (s - 0.5), nx: -uy, nz: ux}
  })
}

const WIRE = '#2e3138'

/** Drut nad wiaduktem: słupy co trzy pola, a w kratownicy wieszaki pod górną belką */
function drut(pen: Pen, w: Wiadukt, line: readonly Knot[]): void {
  const {s} = pen
  const {rampa, id} = wiaduktType(w.type)
  const n = Math.max(2, Math.round((w.n - 1) / 3))
  const posts = Array.from({length: n}, (_, i) => 1 + ((w.n - 2) * i) / (n - 1))
  const w4 = (i: number): boolean => w.layer === 'tram' || (world.wire(w.x + DX[w.dir] * i, w.y + DY[w.dir] * i) & 2) !== 0
  /** Lina nośna wisi najwyżej przy słupie, a w połowie między nimi najniżej */
  const high = (at: number): number => {
    const next = posts.findIndex(p => p >= at)
    const [a, b] = [posts[next - 1], posts[next]]
    const f =
      a !== undefined && b !== undefined
        ? 1 - 4 * ((at - a) / (b - a)) * (1 - (at - a) / (b - a))
        : 0.15 + 0.85 * (1 - Math.abs(at - (a ?? b ?? posts.at(-1)!))) ** 2
    return CARRIER.low + (CARRIER.high - CARRIER.low) * f
  }
  s.look({season: 'czysty'})
  for (let i = 1; i < line.length; i++) {
    if (!w4(Math.floor((i - 1) / 2))) continue
    const [a, b] = [line[i - 1]!, line[i]!]
    stick(s, beside(a, 0, WIRE_LEVEL), beside(b, 0, WIRE_LEVEL), 0.0065, WIRE)
    stick(s, beside(a, 0, high((i - 1) / 2)), beside(b, 0, high(i / 2)), 0.0055, WIRE)
    if (i % 2) stick(s, beside(b, 0, WIRE_LEVEL), beside(b, 0, high(i / 2)), 0.003, WIRE)
  }
  for (const at of posts) {
    if (!w4(Math.floor(at))) continue
    const k = knotAt(line, at)
    if (id === 'krata' && at > rampa - 0.6 && at < w.n - rampa + 0.6) {
      stick(s, beside(k, 0, CARRIER.high), beside(k, 0, OVERHEAD), 0.008, '#7d8794')
      stick(s, beside(k, 0, WIRE_LEVEL), beside(k, 0.06, OVERHEAD), 0.006, '#7d8794')
    } else {
      const [x, y, z] = beside(k, 0, 0)
      pen.put(mast(w.layer === 'tram' ? 3 : 2, false, true, true), x, y, z, turnOf(k))
      const [px, , pz] = beside(k, MAST_SIDE, 0)
      if (k.y < 0.4) pen.post?.(px, pz, 0.07)
    }
  }
  s.look()
}

/** Kawałek mapy, który rysuje cały wiadukt: pierwszy z tych, które są wczytane */
export const domWiaduktu = (w: Wiadukt): number | undefined =>
  polaWiaduktu(w)
    .map(q => chunkAt(q.x, q.y))
    .find(key => world.chunks.has(key))

export function rysujWiadukt(pen: Pen, w: Wiadukt): void {
  const {x, y, turn} = srodekWiaduktu(w)
  pen.put(modelWiaduktu(w), x, 0, y, turn)
  const line = osWiaduktu(w)
  const main = w.layer === 'rail' && polaWiaduktu(w).some(q => world.wire(q.x, q.y) & 2)
  drawSleepers(pen, line, main, hash(w.x, w.y, 5), [], false)
  drawRails(pen.s, line)
  if (main || w.layer === 'tram') drut(pen, w, line)
}
