import type {StatekType} from './catalog/statki.ts'
import {tileKey} from './geo.ts'
import type {Pose} from './zegluga.ts'

/** Tafla wody względem lądu */
const TAFLA = -0.22

/**
 * Pokład promu w porcie i na wodzie. Dopóki rampa leży na przystani, pokład jest kawałkiem lądu: wjeżdża się na niego i chodzi
 * po nim we współrzędnych świata. Gdy prom odbija, auta i ludzie dostają miejsce liczone od środka statku i płyną razem z nim.
 * Reguły liczy klient, który idzie albo prowadzi, i serwer, który mu nie wierzy.
 */

/** W układzie statku: `u` rośnie do dziobu, `v` na prawą burtę */
export interface NaPokladzie {
  u: number
  v: number
}

/** Auto przypięte do pokładu; `a` to jego kierunek względem dziobu */
export interface NaPromie extends NaPokladzie {
  statek: number
  a: number
}

/** Połowa szerokości rampy i jak daleko za kadłub sięga */
const RAMPA = 0.44
const DLUGA = 0.6
/** Tyle miejsca na pokładzie zajmuje zwykłe auto */
const PAS = 0.4
const MIEJSCE = 0.74

export const wSwiecie = ({x, y, angle}: Pose, u: number, v: number): {x: number; y: number} => ({
  x: x + Math.cos(angle) * u - Math.sin(angle) * v,
  y: y + Math.sin(angle) * u + Math.cos(angle) * v
})
export function zeSwiata({x, y, angle}: Pose, px: number, py: number): NaPokladzie {
  const [c, s, dx, dy] = [Math.cos(angle), Math.sin(angle), px - x, py - y]
  return {u: dx * c + dy * s, v: dy * c - dx * s}
}

/** Prom z opuszczoną rampą; `kon` mówi, którym końcem stoi do brzegu */
export interface Dok extends Pose {
  id: number
  type: StatekType
  kon: 1 | -1
}

/** Czy da się tędy przejść po pokładzie; nadbudówki, przez które się nie przejdzie, są w `sciany` */
export function chodliwe({poklad, sciany}: StatekType, u: number, v: number, margines = 0.08): boolean {
  if (!poklad || u < poklad.od + margines || u > poklad.do - margines || Math.abs(v) > poklad.pol - margines) return false
  return !sciany?.some(([u0, u1, v0, v1]) => u > u0 - margines && u < u1 + margines && v > v0 - margines && v < v1 + margines)
}

/** Najbliższe miejsce na pokładzie, na którym da się stać */
export function dosun(type: StatekType, {u, v}: NaPokladzie): NaPokladzie {
  const {od, do: az, pol} = type.poklad!
  const clamp = (a: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, a))
  const at = {u: clamp(u, od + 0.1, az - 0.1), v: clamp(v, 0.1 - pol, pol - 0.1)}
  if (chodliwe(type, at.u, at.v)) return at
  for (let r = 0.1; r < type.length; r += 0.1)
    for (let i = 0; i < 12; i++) {
      const q = {u: at.u + Math.cos((i * Math.PI) / 6) * r, v: at.v + Math.sin((i * Math.PI) / 6) * r}
      if (chodliwe(type, q.u, q.v)) return q
    }
  return at
}

/** Miejsca dla aut widoczne na pokładzie, od końca, z którego się nie wjeżdża; reszta stoi w ładowni */
const miejsca = new Map<string, readonly NaPokladzie[]>()
export function miejscaAut(type: StatekType): readonly NaPokladzie[] {
  let out = miejsca.get(type.id)
  if (out) return out
  const p = type.poklad
  const list: NaPokladzie[] = []
  if (p && type.auta) {
    const pasow = Math.max(1, Math.floor((p.pol * 2) / PAS))
    const rzedow = Math.max(1, Math.floor((p.do - p.od) / MIEJSCE))
    for (let r = 0; r < rzedow; r++)
      for (let i = 0; i < pasow && list.length < type.auta; i++)
        list.push({u: (p.od + p.do) / 2 + (r - (rzedow - 1) / 2) * MIEJSCE, v: (i - (pasow - 1) / 2) * ((p.pol * 2) / pasow)})
  }
  miejsca.set(type.id, (out = list))
  return out
}

/** Pierwsze miejsce, na którym nic jeszcze nie stoi */
export const wolneMiejsce = (type: StatekType, zajete: readonly NaPokladzie[]): NaPokladzie | undefined =>
  miejscaAut(type).find(m => zajete.every(o => Math.abs(o.u - m.u) > MIEJSCE * 0.85 || Math.abs(o.v - m.v) > PAS * 0.75))

/** Gdzie na pokładzie stoi punkt świata: na samym pokładzie, na rampie albo nigdzie */
export function gdzieNa(d: Dok, px: number, py: number): (NaPokladzie & {rampa: boolean}) | null {
  const {poklad, length} = d.type
  if (!poklad) return null
  const {u, v} = zeSwiata(d, px, py)
  if (u >= poklad.od && u <= poklad.do && Math.abs(v) <= poklad.pol) return {u, v, rampa: false}
  const w = u * d.kon
  const brzeg = d.kon > 0 ? poklad.do : -poklad.od
  return w > 0 && w >= brzeg && w <= length / 2 + DLUGA && Math.abs(v) <= RAMPA ? {u, v, rampa: true} : null
}

/** Spis promów z opuszczoną rampą: o pokład pyta każde auto i każdy krok, więc odpowiedź czeka pod numerem pola */
export class Rampy {
  readonly all = new Map<number, Dok>()
  readonly #pola = new Map<number, Dok[]>()

  opusc(d: Dok): void {
    this.podnies(d.id)
    this.all.set(d.id, d)
    for (const key of this.#pod(d)) {
      const tu = this.#pola.get(key)
      if (tu) tu.push(d)
      else this.#pola.set(key, [d])
    }
  }

  podnies(id: number): boolean {
    const d = this.all.get(id)
    if (!d) return false
    this.all.delete(id)
    for (const key of this.#pod(d)) {
      const rest = this.#pola.get(key)!.filter(o => o !== d)
      if (rest.length) this.#pola.set(key, rest)
      else this.#pola.delete(key)
    }
    return true
  }

  /** Czy w tym punkcie coś trzyma nad wodą: rampa albo pokład poza nadbudówką */
  trzyma(px: number, py: number): boolean {
    const d = this.pod(px, py)
    const at = d && gdzieNa(d, px, py)
    return !!at && (at.rampa || chodliwe(d.type, at.u, at.v, 0))
  }

  /** Wysokość blachy nad lądem; na rampie schodzi do poziomu pomostu */
  poziom(px: number, py: number): number | null {
    const d = this.pod(px, py)
    const at = d && gdzieNa(d, px, py)
    if (!at) return null
    const h = TAFLA + d.type.poklad!.h
    return at.rampa ? h * Math.max(0, 1 - (Math.abs(at.u) - d.type.length / 2) / 0.3) : h
  }

  /** Prom, na którego pokładzie albo rampie leży ten punkt */
  pod(px: number, py: number): Dok | undefined {
    return this.all.size ? this.#pola.get(tileKey(Math.floor(px), Math.floor(py)))?.find(d => gdzieNa(d, px, py)) : undefined
  }

  #pod(d: Dok): Set<number> {
    const out = new Set<number>()
    const [l, w] = [d.type.length / 2 + DLUGA, d.type.width / 2]
    for (let u = -l; u <= l; u += 0.4)
      for (let v = -w; v <= w + 0.39; v += 0.4) {
        const p = wSwiecie(d, u, Math.min(v, w))
        out.add(tileKey(Math.floor(p.x), Math.floor(p.y)))
      }
    return out
  }
}
