import {type BridgeType, WIDEST} from './catalog/mosty.ts'
import {type Dir, dirTo, DX, DY, isDiagonal, type Point, tileKey, turn} from './geo.ts'
import type {Msg} from './i18n/tlumacz.ts'
import type {Przekroj} from './pasy.ts'
import {bridgeError} from './rail.ts'
import {kolumna, planujDroge, type PlanDrogi, type UkladView, type Zmiana} from './ukladanie.ts'
import {ESTAKADA, type Wezel} from './wezly.ts'
import {isWater} from './worldgen.ts'

// Droga, która po drodze trafia na wodę: jakich mostów jej trzeba i gdzie stanie estakada, gdy na most jest za szeroka.
// Każda z tych rzeczy to osobna czynność dla serwera, a gracz widzi jeden plan i jedną cenę.

/** Przeskok od brzegu do brzegu: pierwsze pole wody, kierunek i ile pól wody po drodze */
export interface Przeskok extends Point {
  dir: Dir
  n: number
}
export interface NowyMost extends Przeskok {
  type: BridgeType
}

/** Przeskoki przez to pole wody, od najkrótszego. Szersze niż najdłuższy most mają o jedno pole za dużo. */
export function przeskoki(v: Pick<UkladView, 'kind'>, p: Point, dirs: readonly Dir[]): Przeskok[] {
  if (!isWater(v.kind(p.x, p.y))) return []
  return dirs
    .map(dir => {
      const walk = (s: 1 | -1): number => {
        let k = 0
        while (k <= WIDEST && isWater(v.kind(p.x + DX[dir] * s * (k + 1), p.y + DY[dir] * s * (k + 1)))) k++
        return k
      }
      const back = walk(-1)
      return {x: p.x - DX[dir] * back, y: p.y - DY[dir] * back, dir, n: back + walk(1) + 1}
    })
    .toSorted((a, b) => a.n - b.n)
}

/** Ten sam świat z mostami, które dopiero powstaną */
export function zMostami<V extends UkladView>(v: V, mosty: readonly NowyMost[], owner: number): V {
  const pola = new Map<number, {type: BridgeType; dir: Dir; owner: number}>()
  for (const {type, x, y, dir, n} of mosty)
    for (let i = 0; i < n; i++) pola.set(tileKey(x + DX[dir] * i, y + DY[dir] * i), {type, dir, owner})
  return nakladka(v, [['bridge', (x: number, y: number) => pola.get(tileKey(x, y)) ?? v.bridge(x, y)]])
}

/** Ten sam świat po zmianach na drogach, których jeszcze nikt nie zrobił */
export function zeZmianami<V extends UkladView>(v: V, zmiany: readonly Zmiana[]): V {
  if (!zmiany.length) return v
  const pola = new Map(zmiany.map(z => [tileKey(z.x, z.y), z]))
  return nakladka(
    v,
    (['road', 'pasy', 'surface'] as const).map(co => [co, (x: number, y: number) => pola.get(tileKey(x, y))?.[co] ?? v[co](x, y)])
  )
}

/** Świat, w którym kilka pytań ma nowe odpowiedzi, a reszta zostaje po staremu */
function nakladka<V extends object>(v: V, nowe: readonly (readonly [PropertyKey, unknown])[]): V {
  const znane = new Map<PropertyKey, unknown>(nowe)
  return new Proxy(v, {
    get(cel, co) {
      if (znane.has(co)) return znane.get(co)
      const wartosc: unknown = Reflect.get(cel, co, cel)
      if (typeof wartosc !== 'function') return wartosc
      const zwiazana: unknown = wartosc.bind(cel)
      znane.set(co, zwiazana)
      return zwiazana
    }
  })
}

/** Więcej mostów naraz to już nie jedna droga, tylko wyprawa */
const NAJWIECEJ = 6

/** Plan drogi razem z mostami, których jej brakuje. `dobierz` mówi, jaki most gracz by tu postawił. */
export function planujZMostami(
  v: UkladView & Parameters<typeof bridgeError>[0],
  path: readonly Point[],
  kind: number,
  id: number,
  me: number,
  dobierz: (gdzie: Przeskok, stanie: (type: BridgeType) => boolean) => BridgeType | null
): {plan: PlanDrogi; mosty: NowyMost[]} {
  const sama = planujDroge(v, path, kind, id, me)
  const mosty: NowyMost[] = []
  let plan = sama
  while (plan.mokro) {
    const swiat = zMostami(v, mosty, me)
    const gdzie = przeskoki(swiat, plan.mokro.at, [(plan.mokro.dir & 3) as Dir])[0]
    const type = gdzie && mosty.length < NAJWIECEJ ? dobierz(gdzie, t => bridgeError(swiat, t, gdzie) === null) : null
    if (!gdzie || !type) return {plan: sama, mosty: []}
    mosty.push({...gdzie, type})
    plan = planujDroge(zMostami(v, mosty, me), path, kind, id, me)
  }
  return {plan, mosty}
}

/** Kto wskazał wodę, ten chce na drugi brzeg, więc trasa idzie dalej prosto aż do lądu */
export function doBrzegu(v: Pick<UkladView, 'kind' | 'bridge'>, path: readonly Point[]): Point[] {
  const [p, q] = [path.at(-2), path.at(-1)]
  const d = p && q ? dirTo(p.x, p.y, q.x, q.y) : null
  if (!q || d === null) return [...path]
  const out = [...path]
  for (let {x, y} = q; isWater(v.kind(x, y)) && !v.bridge(x, y); ) {
    if (out.length - path.length > WIDEST) return [...path]
    out.push({x: (x += DX[d]), y: (y += DY[d])})
  }
  return out
}

// --- Estakada na trasie szerokiej drogi ---

export interface NaEstakadzie {
  wezel: Wezel
  /** Kawałki drogi przed estakadą i za nią; każdy to osobna robota */
  drogi: Point[][]
}

/** Tyle pól najazdu leży na ziemi. Reszta wisi już tak wysoko, że może pod nią być woda. */
export const LAD = 3

const ZAKRET = 'Nad wodą estakada biegnie prosto. Zostaw po trzy proste pola na każdym brzegu.'
const ZA_DLUGA = 'Za szeroka woda nawet na estakadę. Poszukaj węższego miejsca.'
const DWIE = 'Dwa razy woda na jednym odcinku. Poprowadź drogę najpierw do pierwszego brzegu.'

/** Dzieli trasę szerokiej drogi przez wodę na drogę, estakadę i drogę. Najazd cofa się za początek trasy, gdy gracz zaczął przy brzegu. */
export function estakadaNaTrasie(
  v: Pick<UkladView, 'kind'>,
  path: readonly Point[],
  p: Przekroj,
  co: Pick<Wezel, 'kind' | 'przekroj' | 'owner'>
): NaEstakadzie | {error: Msg} {
  const krok = (i: number): Dir | null => {
    const [a, b] = [path[Math.max(0, i - 1)]!, path[Math.max(1, i)]!]
    return dirTo(a.x, a.y, b.x, b.y)
  }
  const lewo = kolumna(p)
  /** Czy pod którąś kolumną drogi jest tu woda */
  const mokre = ({x, y}: Point, d: Dir): boolean => {
    const r = turn(d, 2)
    for (let k = -lewo; k < p.wide - lewo; k++) if (isWater(v.kind(x + DX[r] * k, y + DY[r] * k))) return true
    return false
  }
  const woda = path.flatMap((q, i) => (mokre(q, krok(i) ?? 0) ? [i] : []))
  const [od, ostatnie] = [woda[0], woda.at(-1)]
  if (od === undefined || ostatnie === undefined) return {error: ZAKRET}
  const d = krok(od)
  if (d === null || isDiagonal(d)) return {error: ZAKRET}
  const [a, b] = [od - LAD, ostatnie + LAD]
  for (let i = Math.max(1, a); i <= Math.min(path.length - 1, b + 1); i++) if (krok(i) !== d) return {error: ZAKRET}
  const punkt = (i: number): Point => ({x: path[od]!.x + DX[d] * (i - od), y: path[od]!.y + DY[d] * (i - od)})
  // Brzeg bywa dalej niż koniec trasy, a na lądzie musi stanąć cały najazd
  let [poczatek, koniec] = [a, b]
  // Za skrajem świata woda nie kończy się nigdy, więc szukanie brzegu kończy się razem z najdłuższą estakadą
  const zaDluga = (): boolean => koniec - poczatek + 1 > ESTAKADA.max
  for (let i = ostatnie + 1; i <= koniec && !zaDluga(); i++) if (mokre(punkt(i), d)) koniec = i + LAD
  for (let i = od - 1; i >= poczatek && !zaDluga(); i--) if (mokre(punkt(i), d)) poczatek = i - LAD
  while (koniec - poczatek + 1 < ESTAKADA.min) {
    koniec++
    if (koniec - poczatek + 1 < ESTAKADA.min) poczatek--
  }
  // Jedno pole drogi to jeszcze nie droga, więc dostaje je estakada
  if (poczatek === 1) poczatek = 0
  if (koniec === path.length - 2) koniec = path.length - 1
  const n = koniec - poczatek + 1
  if (n > ESTAKADA.max) return {error: woda.length < (ostatnie - od) / 2 ? DWIE : ZA_DLUGA}
  return {
    wezel: naOsi(punkt(poczatek), d, n, p, co),
    drogi: [path.slice(0, Math.max(0, poczatek)), path.slice(koniec + 1)].filter(l => l.length > 1)
  }
}

/** Estakada od tego pola osi w tę stronę; `bok` przesuwa ją w poprzek */
export function naOsi(from: Point, d: Dir, n: number, p: Przekroj, co: Pick<Wezel, 'kind' | 'przekroj' | 'owner'>, bok = 0): Wezel {
  const lewo = kolumna(p)
  const prawo = p.wide - 1 - lewo
  const wstecz = d === 6 || d === 0
  const {x, y} = wstecz ? {x: from.x + DX[d] * (n - 1), y: from.y + DY[d] * (n - 1)} : from
  // Same potrzebne pola: narzędzie podaje tu cały węzeł, a ten ma własną długość
  const wezel = {id: 0, type: 'estakada', n, kind: co.kind, przekroj: co.przekroj, owner: co.owner}
  return DX[d]
    ? {...wezel, turn: wstecz ? 2 : 0, x, y: y + bok - (wstecz ? prawo : lewo)}
    : {...wezel, turn: wstecz ? 3 : 1, x: x + bok - (wstecz ? lewo : prawo), y}
}
