import {bit, type Dir, DIRS, DX, DY, inWorld, isDiagonal, opposite, type Point, SKOSY, stepLength, turn} from './geo.ts'
import {MinHeap} from './heap.ts'
import {czytaj, type Przekroj} from './pasy.ts'
import {crossesCleanly} from './rail.ts'
import type {SkosView} from './skosy.ts'
import {kolumna, odstepy} from './ukladanie.ts'
import {polaSkosu, poleSkosu, rzedy} from './ukos.ts'
import {isBuildable} from './worldgen.ts'
import {moze, plotAt} from './ziemia.ts'

// Którędy pójdzie szeroka droga, gdy gracz wskaże tylko początek i koniec. Skręca po 45 stopni, a między zakrętami zostawia
// tyle miejsca, żeby zmieściły się załamania. Przez inne drogi przechodzi prosto, bo na skosie nic się z nią nie łączy.

const PAD = 14
const NAJWIECEJ = 30_000
const STANOW = 60_000
const ZALAMANIE = 0.6
/** Po drodze, która już tu leży, idzie się najtaniej */
const LEZY = 0.7
const CUDZE = 9

interface Krok {
  price: number
  /** Leży tu cudza droga albo tor: trzeba przejść na wprost, a zakręt zostawić za sobą */
  wpoprzek: boolean
}
const NIE: Krok = {price: Infinity, wpoprzek: false}

/** Co leży pod szeroką drogą, która stoi na polu ścieżki (x, y) i biegnie w stronę `d` */
function przekrojNa(v: SkosView, x: number, y: number, d: Dir, p: Przekroj, me: number): Krok {
  const skos = isDiagonal(d)
  const n = rzedy(p.wide)
  const r = turn(d, 2)
  const os = (d & 3) as Dir
  const pola = skos
    ? polaSkosu({x, y}, os, p.wide)
    : Array.from({length: p.wide}, (_, k) => ({x: x + DX[r] * (k - kolumna(p)), y: y + DY[r] * (k - kolumna(p))}))
  const out: Krok = {price: 1, wpoprzek: false}
  let lezy = 0
  for (const q of pola) {
    if (!inWorld(q.x, q.y) || v.blocked(q.x, q.y) || v.przodDomu?.(q.x, q.y) || !isBuildable(v.kind(q.x, q.y))) return NIE
    const owner = v.parcel(plotAt(q.x, q.y))?.owner
    if (owner && !moze(v, me, owner)) out.price = CUDZE
    for (const tor of [v.rail(q.x, q.y), v.tram(q.x, q.y)]) {
      if (!tor || (p.srodek === 'torowisko' && tor === v.tram(q.x, q.y) && !(tor & ~(bit(os) | bit(opposite(os)))))) continue
      if (!crossesCleanly(tor, bit(os) | bit(opposite(os))) || (skos && tor & SKOSY)) return NIE
      out.wpoprzek = true
    }
    const mask = v.road(q.x, q.y)
    if (!mask) continue
    const z = czytaj(v.pasy(q.x, q.y))
    if (z?.rola === (skos ? 'skos' : 'prosta') && 'przekroj' in z && z.przekroj.wide > 1 && (z.dir & 3) === os) lezy++
    else if (skos || mask & SKOSY || (z && z.rola !== 'skrzyzowanie' && z.rola !== 'prosta')) return NIE
    else if (z || mask & ~(bit(os) | bit(opposite(os)))) out.wpoprzek = true
  }
  // Rogi pól po obu stronach skosu też muszą być puste
  if (skos)
    for (const k of [-n - 1, n + 1]) {
      const q = poleSkosu({x, y}, os, k)
      if (v.road(q.x, q.y) || v.blocked(q.x, q.y) || v.przodDomu?.(q.x, q.y) || !isBuildable(v.kind(q.x, q.y))) return NIE
    }
  if (lezy === pola.length) out.price = LEZY
  return out
}

/** Najładniejsza szeroka droga między dwoma polami; null, gdy żadna się nie mieści. Ostatnie słowo ma i tak `planujDroge`. */
export function trasaSzeroka(v: SkosView, from: Point, to: Point, p: Przekroj, me: number): Point[] | null {
  const {prosto, skosem, za, zaSkosem} = odstepy(p)
  const [x0, y0] = [Math.min(from.x, to.x) - PAD, Math.min(from.y, to.y) - PAD]
  const w = Math.max(from.x, to.x) + PAD - x0 + 1
  const h = Math.max(from.y, to.y) + PAD - y0 + 1
  if (w * h > NAJWIECEJ) return null
  /** Ile kroków od ostatniego zakrętu; dalej niż to nie ma już znaczenia */
  const runs = Math.max(prosto, skosem) + 1
  const n = 8 * runs
  const best = new Float32Array(w * h * n).fill(Infinity)
  const back = new Int32Array(w * h * n).fill(-1)
  const kroki: (Krok | undefined)[] = Array.from({length: w * h * 8})
  const krok = (tile: number, d: Dir): Krok => (kroki[tile * 8 + d] ??= przekrojNa(v, x0 + (tile % w), y0 + Math.floor(tile / w), d, p, me))
  const heap = new MinHeap()
  const start = (from.y - y0) * w + from.x - x0
  const goal = (to.y - y0) * w + to.x - x0
  const wolny = (run: number): number => Math.min(run, runs - 1)
  for (const d of DIRS) {
    const k = krok(start, d)
    if (k.price === Infinity) continue
    const run = isDiagonal(d) ? zaSkosem : za - (k.wpoprzek ? 1 : 0)
    const i = start * n + d * runs + wolny(run)
    best[i] = 0
    heap.push(i, 0)
  }
  for (let ile = 0; heap.size && ile < STANOW; ile++) {
    const state = heap.pop()
    const tile = Math.floor(state / n)
    const heading = Math.floor((state % n) / runs) as Dir
    const run = state % runs
    const skos = isDiagonal(heading)
    if (tile === goal && run >= (skos ? zaSkosem : za - 1)) {
      const out: Point[] = []
      for (let s = state; s >= 0; s = back[s]!) {
        const t = Math.floor(s / n)
        out.push({x: x0 + (t % w), y: y0 + Math.floor(t / w)})
      }
      return out.reverse()
    }
    const [x, y] = [x0 + (tile % w), y0 + Math.floor(tile / w)]
    const bend = run >= (skos ? skosem : prosto) ? 1 : 0
    for (let by = -bend; by <= bend; by++) {
      const d = turn(heading, by)
      const [nx, ny] = [x + DX[d], y + DY[d]]
      if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h) continue
      const at = (ny - y0) * w + nx - x0
      const k = krok(at, d)
      if (k.price === Infinity) continue
      let dalej = by ? 1 : run + 1
      if (k.wpoprzek) {
        if (dalej < (isDiagonal(d) ? zaSkosem : za)) continue
        dalej = isDiagonal(d) ? zaSkosem : za - 1
      }
      const next = best[state]! + k.price * stepLength(d) + (by ? ZALAMANIE : 0)
      const i = at * n + d * runs + wolny(dalej)
      if (next >= best[i]!) continue
      best[i] = next
      back[i] = state
      const [rx, ry] = [Math.abs(nx - to.x), Math.abs(ny - to.y)]
      // Droga, która już leży, bywa tańsza, niż mówi ta odległość. Trasa może przez to minąć taką dalej z boku, za to
      // szukanie nie obchodzi całej okolicy i nadąża za myszką.
      heap.push(i, next + Math.max(rx, ry) + 0.414 * Math.min(rx, ry))
    }
  }
  return null
}
