import type {BridgeType} from './catalog/mosty.ts'
import {obokSkosu, type RoadView, scina} from './drogi.ts'
import {bit, type Dir, DIRS, DX, DY, hasDir, inWorld, isDiagonal, opposite, type Point, stepLength, turn} from './geo.ts'
import {MinHeap} from './heap.ts'
import type {Msg} from './i18n/tlumacz.ts'
import {czytaj, szeroki} from './pasy.ts'
import {bridgeTakes, roadMeetsRail, TRACK_ERRORS} from './rail.ts'
import {dol, type PoleWiaduktu} from './wiadukty.ts'
import {isBuildable, isRock, isWater} from './worldgen.ts'
import {moze, plotAt, type Zgody} from './ziemia.ts'

// Droga na skos biegnie rogami pól i zabiera po trójkącie z dwóch pól obok każdego kroku. Na tych polach nie może być nic,
// na co by najechała, a z tego wynika też, że dwie drogi schodzą się najwyżej pod kątem prostym. Opis: docs/DROGI.md

export interface SkosView extends RoadView, Zgody {
  rail(x: number, y: number): number
  tram(x: number, y: number): number
  blocked(x: number, y: number): boolean
  pasy(x: number, y: number): number
  bridge(x: number, y: number): {type: BridgeType; dir: Dir; owner: number} | undefined
  wiadukt?(x: number, y: number): PoleWiaduktu | undefined
}

export const ROG_ZAJETY = TRACK_ERRORS['rog-drogi']
const ZA_OSTRO = 'Za ostro. Skos łączy się z drogą prosto albo pod kątem prostym.'
const OBOK_DROGI = 'Skos zahaczyłby o drogę obok. Zostaw jej jedno pole odstępu.'
const W_SKALE = 'Tunel idzie tylko prosto. Na skos wyjedziesz dopiero po drugiej stronie góry.'

/**
 * Dlaczego droga nie przejdzie z (x, y) na skos w stronę `d`, i o które pole poszło; null, gdy przejdzie. `swoje` to pola
 * tej samej szerokiej drogi: jej rzędy pól ścinają sobie rogi nawzajem.
 */
export function bladSkosu(
  v: SkosView,
  x: number,
  y: number,
  d: Dir,
  me: number,
  swoje?: (q: Point) => boolean
): {text: Msg; at: Point} | null {
  const [tu, tam] = [v.kind(x, y), v.kind(x + DX[d], y + DY[d])]
  if (isRock(tu) || isRock(tam)) return {text: W_SKALE, at: isRock(tu) ? {x, y} : {x: x + DX[d], y: y + DY[d]}}
  const przeprawa = isWater(tu) || isWater(tam)
  for (const [i, q] of obokSkosu(x, y, d).entries()) {
    const bok = i ? 1 : -1
    if (swoje?.(q)) continue
    if (v.road(q.x, q.y)) {
      const swoja = hasDir(v.road(x, y), turn(d, bok)) || hasDir(v.road(x + DX[d], y + DY[d]), turn(d, 3 * bok))
      return {text: swoja ? ZA_OSTRO : OBOK_DROGI, at: q}
    }
    if (hasDir(v.rail(q.x, q.y) | v.tram(q.x, q.y), turn(d, -2 * bok))) return {text: TRACK_ERRORS['skos-na-skos'], at: q}
    if (v.blocked(q.x, q.y)) return {text: 'Skos zahaczyłby o to, co stoi obok', at: q}
    const kind = v.kind(q.x, q.y)
    if (isRock(kind)) return {text: 'Skos zahaczyłby o skałę', at: q}
    if (isWater(kind) && !przeprawa) return {text: 'Skos wpadłby rogiem do wody', at: q}
    const owner = v.parcel(plotAt(q.x, q.y))?.owner
    if (owner && !moze(v, me, owner)) return {text: 'Skos ściąłby róg cudzej działki', at: q}
  }
  return null
}

// --- Szukanie trasy ze skosami ---

const PAD = 10
const NAJWIECEJ = 40_000
const STANOW = 30_000

/**
 * Najładniejsza zwykła droga między dwoma polami: krótka, z jak najmniejszą liczbą załamań i bez zakrętu ostrzejszego niż
 * kąt prosty. Omija to, co stoi, i dochodzi do istniejących dróg pod kątem prostym. Ostatnie słowo ma i tak `planujDroge`.
 */
export function trasaNaSkos(v: SkosView, from: Point, to: Point, me: number): Point[] | null {
  const [x0, y0] = [Math.min(from.x, to.x) - PAD, Math.min(from.y, to.y) - PAD]
  const w = Math.max(from.x, to.x) + PAD - x0 + 1
  const h = Math.max(from.y, to.y) + PAD - y0 + 1
  if (w * h > NAJWIECEJ || v.blocked(from.x, from.y) || v.blocked(to.x, to.y)) return null
  if (!v.road(from.x, from.y) && scina(v, from.x, from.y)) return null
  const best = new Float32Array(w * h * 8).fill(Infinity)
  const back = new Int32Array(w * h * 8).fill(-1)
  // Do pola przychodzi się z ośmiu stron, a wyjść z niego w daną stronę kosztuje zawsze tyle samo; 0 = jeszcze nie wiadomo ile
  const ceny = new Float64Array(w * h * 8)
  const heap = new MinHeap()
  const start = (from.y - y0) * w + from.x - x0
  const goal = (to.y - y0) * w + to.x - x0
  for (const d of DIRS) {
    best[start * 8 + d] = 0
    heap.push(start * 8 + d, 0)
  }
  for (let n = 0; heap.size && n < STANOW; n++) {
    const state = heap.pop()
    const tile = state >> 3
    const heading = (state & 7) as Dir
    if (tile === goal) {
      const out: Point[] = []
      for (let s = state; s >= 0; s = back[s]!) out.push({x: x0 + ((s >> 3) % w), y: y0 + Math.floor((s >> 3) / w)})
      return out.reverse()
    }
    const [x, y] = [x0 + (tile % w), y0 + Math.floor(tile / w)]
    const bend = tile === start ? 0 : 2
    for (let by = -bend; by <= bend; by++) {
      const d = turn(heading, by)
      const [nx, ny] = [x + DX[d], y + DY[d]]
      if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h) continue
      const price = (ceny[tile * 8 + d] ||= cena(v, x, y, d, me))
      const next = best[state]! + price * stepLength(d) + SKRET[Math.abs(by)]!
      const i = ((ny - y0) * w + nx - x0) * 8 + d
      if (next >= best[i]! || (price !== DROGA && !przezTory(v, x, y, d, tile === start ? null : heading))) continue
      best[i] = next
      back[i] = state
      const [rx, ry] = [Math.abs(nx - to.x), Math.abs(ny - to.y)]
      heap.push(i, next + (Math.max(rx, ry) + 0.414 * Math.min(rx, ry)) * 0.98)
    }
  }
  return null
}
/** Po drodze, która już jest, idzie się najtaniej */
const DROGA = 0.7
/** Pole w tunelu kosztuje tyle, co parę pól asfaltu dookoła */
const TUNEL = 5
/** Dopłata za załamanie o 45 i o 90 stopni */
const SKRET = [0, 0.45, 1.4] as const

/** Cena kroku z pola (x, y) w stronę `d`; nieskończona, gdy drogi nie da się tędy poprowadzić */
function cena(v: SkosView, x: number, y: number, d: Dir, me: number): number {
  if (hasDir(v.road(x, y), d)) return DROGA
  if (!wolno(v, x, y, d, me)) return Infinity
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (v.road(nx, ny)) return 0.85
  const obce = v.parcel(plotAt(nx, ny))?.owner
  return obce && !moze(v, me, obce) ? 9 : isRock(v.kind(nx, ny)) ? TUNEL : 1
}

/** Czy droga, która przyszła na to pole w stronę `heading`, może z niego wyjść w stronę `d` mimo torów */
function przezTory(v: SkosView, x: number, y: number, d: Dir, heading: Dir | null): boolean {
  const here = dol(v.wiadukt?.(x, y), 'rail', v.rail(x, y))
  return !here || roadMeetsRail(v, x, y, here, v.road(x, y) | bit(d) | (heading === null ? 0 : bit(opposite(heading))))
}

function wolno(v: SkosView, x: number, y: number, d: Dir, me: number): boolean {
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (!inWorld(nx, ny) || v.blocked(nx, ny) || v.przodDomu?.(nx, ny)) return false
  const kind = v.kind(nx, ny)
  if (isWater(kind) ? !bridgeTakes(v, nx, ny, d, 'auto') : !isBuildable(kind) && !isRock(kind)) return false
  // Dwa tunele się nie skrzyżują
  if (isRock(kind) && (v.rail(nx, ny) | v.tram(nx, ny)) !== 0) return false
  if (isWater(v.kind(x, y)) && !bridgeTakes(v, x, y, d, 'auto')) return false
  // Do szerokiej drogi dochodzi się tylko na wprost, a tam, gdzie sama biegnie na skos, wcale
  const [z1, z2] = [czytaj(v.pasy(x, y)), czytaj(v.pasy(nx, ny))]
  if (isDiagonal(d) && (szeroki(z1) || szeroki(z2))) return false
  if (z1?.rola === 'skos' || z1?.rola === 'zalom' || z2?.rola === 'skos' || z2?.rola === 'zalom') return false
  if (isDiagonal(d) ? bladSkosu(v, x, y, d, me) : !v.road(nx, ny) && scina(v, nx, ny)) return false
  // Pod wiaduktem droga przechodzi tylko w poprzek
  const [tu, tam] = [v.wiadukt?.(x, y), v.wiadukt?.(nx, ny)]
  if ([tu, tam].some(p => p && ((p.w.dir ^ d) & 3) === 0)) return false
  const there = dol(tam, 'rail', v.rail(nx, ny))
  const mask = v.road(nx, ny) | bit(opposite(d))
  return !there || roadMeetsRail(v, nx, ny, there, mask | bit(d)) || roadMeetsRail(v, nx, ny, there, mask)
}
