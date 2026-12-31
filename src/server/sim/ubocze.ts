import {autoType} from '../../shared/catalog/auta.ts'
import {DIRS, DX, DY, distance, hasDir, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {footing, onZebra, placeFor} from '../../shared/jazda.ts'
import {W_ZATOCE} from '../../shared/nawigacja.ts'
import {type Miejsce, naLinii, type Odcinek, type Plyta} from '../../shared/pasy.ts'
import {prosty} from '../../shared/szlak.ts'
import {opens} from '../../shared/zwodzone.ts'
import type {Game} from '../game.ts'
import type {Auto} from '../types.ts'
import {celeNa} from './autobusy.ts'
import {nearestTile, tedy} from './trasa.ts'

/**
 * Gdzie odstawić auto, żeby naprawdę nikomu nie zawadzało. Liczy się od prawdziwych pasów, zatok i torów, a nie od środka pola:
 * na alei, na jednokierunkowej i na łuku środek pola nie ma nic wspólnego z osią jezdni, więc auto przesunięte „w bok od
 * środka” trafiało z powrotem na ten sam pas, a autobus stał przed nim bez końca.
 */

/** Od osi pasa do środka auta: autobus potrzebuje 0,24, a reszta to lusterka */
const OD_PASA = 0.28
/** Tramwaj jest szerszy, a pociąg zgarnia wszystko z całego pola */
const OD_SZYN = 0.42
const OD_TORU = 0.6
/** Kto przepuszcza tramwaj, ten zjeżdża dwoma kołami na krawężnik, więc i tam lepiej nie stać */
const PRZY_KRAWEZNIKU = 0.27
/** Tak gęsto dzieli się pas na punkty */
const CO = 0.2
/** Tyle miejsca w bok potrzebują dwa auta stojące obok siebie */
const OBOK = 0.36
const POL_AUTA = 0.13

interface Punkt extends Point {
  r: number
  angle: number
  /** Tu jeździ się tylko czasem, więc w ostateczności wolno zastawić */
  rzadko: boolean
}

export interface Stanowisko extends Point {
  angle: number
}

/** Wszystko, co jeździ w okolicy; każde pole czyta się raz, dopiero gdy ktoś o nie zapyta */
class Ruchome {
  readonly #g: Game
  readonly #pola = new Set<number>()
  readonly #plyty = new Set<Plyta>()
  readonly #punkty = new Map<number, Punkt[]>()

  constructor(g: Game, x: number, y: number, reach: number) {
    this.#g = g
    for (const id of g.world.stationGrid.near(x, y, reach + 8)) {
      const s = g.world.stations.get(id)!
      if (s.layer !== 'bus') continue
      for (const {o, s: at, zatoka} of celeNa(g, s)) if (zatoka) this.#zatoka(o, at, zatoka)
    }
  }

  #dodaj(x: number, y: number, angle: number, r: number, rzadko = false): void {
    const key = tileKey(Math.floor(x), Math.floor(y))
    const list = this.#punkty.get(key)
    const p = {x, y, angle, r, rzadko}
    if (list) list.push(p)
    else this.#punkty.set(key, [p])
  }

  /** Zatoka leży obok pasa, a prowadzi przez nią droga każdego autobusu, który tu staje */
  #zatoka(o: Odcinek, at: number, n: number): void {
    const q = naLinii(o.linia, at, {x: 0, y: 0, z: 0, angle: 0})
    const [c, s] = [Math.cos(q.angle), Math.sin(q.angle)]
    for (let far = -0.4; far <= n; far += CO) this.#dodaj(q.x - c * far - s * W_ZATOCE, q.y - s * far + c * W_ZATOCE, q.angle, OD_PASA)
  }

  #czytaj(x: number, y: number): void {
    const key = tileKey(x, y)
    if (this.#pola.has(key)) return
    this.#pola.add(key)
    const w = this.#g.world
    const q: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
    for (const p of w.mapa.na(x, y)) {
      if (this.#plyty.has(p)) continue
      this.#plyty.add(p)
      for (const {linia, szyny} of p.odcinki)
        for (let s = 0; s <= linia.long; s += CO) {
          naLinii(linia, s, q)
          if (q.z > 0.3) continue
          this.#dodaj(q.x, q.y, q.angle, OD_PASA)
          if (!szyny) continue
          const [bx, by] = [-Math.sin(q.angle) * PRZY_KRAWEZNIKU, Math.cos(q.angle) * PRZY_KRAWEZNIKU]
          this.#dodaj(q.x + bx, q.y + by, q.angle, OD_PASA, true)
        }
    }
    for (const [mask, r] of [
      [w.rail(x, y), OD_TORU],
      [w.tram(x, y), OD_SZYN]
    ] as const)
      for (const d of mask ? DIRS : []) {
        if (!hasDir(mask, d)) continue
        for (let k = 0; k <= 0.5; k += 0.125) this.#dodaj(x + 0.5 + DX[d] * k, y + 0.5 + DY[d] * k, Math.atan2(DY[d], DX[d]), r)
      }
  }

  /** Punkty dróg wokół miejsca, nie dalej niż pole w bok */
  kolo(x: number, y: number): Punkt[] {
    const [tx, ty] = [Math.floor(x), Math.floor(y)]
    const out: Punkt[] = []
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) this.#czytaj(tx + dx, ty + dy)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.push(...(this.#punkty.get(tileKey(tx + dx, ty + dy)) ?? []))
    return out
  }

  najblizszy(x: number, y: number): Punkt | null {
    let best: Punkt | null = null
    let near = 1.2
    for (const p of this.kolo(x, y)) {
      const far = Math.hypot(p.x - x, p.y - y)
      if (far >= near || p.rzadko) continue
      near = far
      best = p
    }
    return best
  }
}

/** Czy auto stojące w tym miejscu nikomu nie zawadza; `scisle` pilnuje też miejsc, przez które jeździ się tylko czasem */
function mozna(g: Game, ruch: Ruchome, a: Pick<Auto, 'type'> & {id?: number}, {x, y, angle}: Stanowisko, scisle: boolean): boolean {
  const w = g.world
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  if (w.rail(tx, ty) || w.spis.na(tx, ty).length || opens(w.bridgeInfo(tx, ty)?.type ?? '')) return false
  if (scisle && onZebra(w, x, y)) return false
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const long = placeFor(autoType(a.type))
  const pol = long / 2 - 0.04
  for (const l of [0, pol, -pol]) {
    if (footing(w, x + c * l, y + s * l) !== 'jedzie') return false
    // Lusterko w cudzej ścianie ujdzie tylko wtedy, gdy nie ma nic lepszego
    if (scisle && [-POL_AUTA, POL_AUTA].some(b => footing(w, x + c * l - s * b, y + s * l + c * b) === 'stop')) return false
  }
  for (const id of w.autoGrid.near(x, y, 2)) {
    const o = w.autos.get(id)!
    if (o.id === a.id) continue
    const [dx, dy] = [o.x - x, o.y - y]
    if (Math.abs(dx * c + dy * s) < (long + placeFor(autoType(o.type))) / 2 && Math.abs(dy * c - dx * s) < OBOK) return false
  }
  for (const p of ruch.kolo(x, y)) {
    if (p.rzadko && !scisle) continue
    for (const l of [0, pol, -pol]) if (Math.hypot(p.x - x - c * l, p.y - y - s * l) < p.r) return false
  }
  return true
}

/** Tak daleko wzdłuż ulicy pasażerom chce się pchać */
const PCHAJA = 6
/** Dalej jedzie już laweta */
const LAWETA = 16

// --- Laweta na drogę ---

/** Tyle pól ulic musi się łączyć z miejscem, w którym laweta zostawia auto. Krócej jest tylko polana albo czyjś podjazd. */
const DOKAD = 40
/** Tak daleko laweta z nurkiem wozi auto, zanim pojedzie prosto do najbliższej miejscowości */
const DALEKO = 60

/**
 * Najbliższa droga, z której naprawdę da się odjechać: kawałek asfaltu w lesie się nie liczy. Null, gdy w okolicy żadnej nie ma.
 */
export function drogaZWyjazdem(g: Game, a: Auto): Stanowisko | null {
  const w = g.world
  const slepe = new Set<number>()
  /** Czy da się stąd dokądś zajechać; co raz okazało się ślepe, tego drugi raz się nie sprawdza */
  const prowadzi = (x: number, y: number): boolean => {
    const seen = new Set([tileKey(x, y)])
    for (const key of seen) {
      if (slepe.has(key)) return false
      if (seen.size >= DOKAD) return true
      const p = tileOf(key)
      for (const d of DIRS) if (hasDir(w.road(p.x, p.y), d) && tedy(w, p.x, p.y, d)) seen.add(tileKey(p.x + DX[d], p.y + DY[d]))
    }
    for (const key of seen) slepe.add(key)
    return false
  }
  const long = placeFor(autoType(a.type))
  const q: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
  let spot: Stanowisko | null = null
  const przy = (tx: number, ty: number): boolean => {
    if (!w.road(tx, ty) || w.rail(tx, ty) || w.tram(tx, ty) || w.stationAt.has(tileKey(tx, ty)) || onZebra(w, tx + 0.5, ty + 0.5))
      return false
    if (slepe.has(tileKey(tx, ty)) || opens(w.bridgeInfo(tx, ty)?.type ?? '')) return false
    // Prawy pas, przy krawężniku i przodem w stronę, w którą wolno jechać
    const pasy = (w.mapa.ziemia(tx, ty)?.odcinki ?? []).filter(o => o.rodzaj === 'auto' && prosty(o) && !o.szyny)
    for (const o of pasy.toSorted((m, n) => n.nr - m.nr)) {
      if (naLinii(o.linia, Math.min(0.5, o.linia.long / 2), q).z > 0.05) continue
      const {angle} = q
      const [x, y] = [q.x - Math.sin(angle) * 0.07, q.y + Math.cos(angle) * 0.07]
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      if ([0, long / 2, -long / 2].some(l => footing(w, x + c * l, y + s * l) !== 'jedzie')) continue
      if ([...w.autoGrid.near(x, y, 2)].some(id => id !== a.id && distance(w.autos.get(id)!.x, w.autos.get(id)!.y, x, y) < long + 0.2))
        continue
      if (!prowadzi(tx, ty)) return false
      spot = {x, y, angle}
      return true
    }
    return false
  }
  if (nearestTile(a, DALEKO, przy)) return spot
  const towns = [...w.towns.values()].toSorted((m, n) => distance(m.x, m.y, a.x, a.y) - distance(n.x, n.y, a.x, a.y))
  for (const t of towns.slice(0, 6)) if (nearestTile(t, 16, przy)) return spot
  return null
}

// --- Na chodnik ---

/**
 * Najbliższe miejsce, w którym auto nie stoi na niczyjej drodze: chodnik, trawnik, a w ostateczności dalsza okolica. `tu` zawęża
 * szukanie, na przykład do miejsc, do których sięga kabel ładowarki.
 */
export function naUboczu(g: Game, a: Auto, tu: (p: Point) => boolean = () => true): Stanowisko | null {
  const ruch = new Ruchome(g, a.x, a.y, LAWETA)
  const os = ruch.najblizszy(a.x, a.y)
  const wzdluz = os?.angle ?? a.angle
  const [c, s] = [Math.cos(wzdluz), Math.sin(wzdluz)]
  const od = os ?? a
  const along = (a.x - od.x) * c + (a.y - od.y) * s
  const list: (Point & {far: number})[] = []
  for (let k = -PCHAJA * 2; k <= PCHAJA * 2; k++)
    for (let bok = 0.29; bok < 1.5; bok += 0.05)
      for (const side of [bok, -bok]) {
        const l = along + k / 2
        const [x, y] = [od.x + c * l - s * side, od.y + s * l + c * side]
        if (tu({x, y})) list.push({x, y, far: Math.hypot(x - a.x, y - a.y)})
      }
  list.sort((p, q) => p.far - q.far)
  const przy = (p: Point, scisle: boolean): Stanowisko | null => {
    const spot = {x: p.x, y: p.y, angle: ruch.najblizszy(p.x, p.y)?.angle ?? wzdluz}
    return mozna(g, ruch, a, spot, scisle) ? spot : null
  }
  for (const scisle of [true, false])
    for (const p of list) {
      const spot = przy(p, scisle)
      if (spot) return spot
    }
  let dalej: Stanowisko | null = null
  nearestTile(a, LAWETA, (x, y) => {
    if (tu({x: x + 0.5, y: y + 0.5})) dalej = przy({x: x + 0.5, y: y + 0.5}, false)
    return dalej !== null
  })
  return dalej
}
