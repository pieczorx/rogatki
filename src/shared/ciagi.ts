import {PLOT} from './balance.ts'
import {type OzdobaType, ozdobaType} from './catalog/ozdoby.ts'
import {roadType} from './drogi.ts'
import {type Dir, dirsOf, DX, DY, type Point, stepLength, tileKey, tileOf} from './geo.ts'
import {clash, osPrzejazdu, type OzdobaView, placeError, PLOT_TRINKETS, przejezdne, SNAP, snap, type Spot} from './ozdoby.ts'
import {plotAt} from './ziemia.ts'

// Płot na całą długość: z początku i końca przeciągnięcia układa kawałek przy kawałku. Liczy to samo serwer i podgląd.

/**
 * Jak biegnie płot: wzdłuż toru albo drogi, za róg najpierw dłuższym bokiem, za róg najpierw krótszym, najpierw na skos
 * i dookoła prostokąta.
 */
export const KSZTALTY = ['wzdluz', 'rog', 'odwrotnie', 'skos', 'dookola'] as const
export type Ksztalt = (typeof KSZTALTY)[number]
export const isKsztalt = (v: unknown): v is Ksztalt => KSZTALTY.includes(v as Ksztalt)

/** Najdłuższy płot za jednym razem */
export const CIAG_MAX = 160
/** Tyle pól toru albo drogi płot przejdzie za jednym razem */
const DALEKO = 120
/** Tak daleko od osi toru biegnie płot po prostej: ósma część pola za krawędzią */
const OBOK = 0.625
/** Bliżej skośnego toru pociąg zahaczyłby o płot */
const SKRAJNIA_KOLEI = 0.36
/** W takiej odległości od toru albo drogi początek płotu łapie się jej brzegu */
const LAPIE = 1.25

export const naCiag = (type: OzdobaType): boolean => type.ciag === true
/** Płot, furtka albo brama: wszystko, z czego składa się ogrodzenie */
export const ogrodzenie = (type: OzdobaType): boolean => naCiag(type) || type.nad !== undefined || type.id === 'furtka'

export interface Kawalek extends Spot {
  type: string
  turn: number
}

/** Co już stoi w okolicy */
export interface Stoi extends Spot {
  type: string
  turn: number
}

export interface Ciag {
  ksztalt: Ksztalt
  kawalki: Kawalek[]
  cena: number
  /** Ile z kawałków to furtki i bramy */
  przejscia: number
  /** Pola, na których płot ma dziurę, bo nie wolno tam stawiać, i najczęstszy powód */
  pominiete: Point[]
  powod: string | null
  /** Na którejś działce zrobiłoby się za ciasno */
  ciasno: boolean
  /** Skąd ruszy następny odcinek; null, gdy płot się zamknął */
  koniec: Spot | null
}

/** Prosty bok: początek, kierunek i długość w krokach tego kierunku, zawsze w ósmych częściach pola */
interface Bok extends Spot {
  d: Dir
  n: number
}

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx

// --- Kształt ---

/** Płot trzyma się brzegu pola albo jego środka: róg działki trafia się wtedy bez celowania */
export function magnes(v: number): number {
  const f = v - Math.floor(v)
  return Math.floor(v) + (f < 0.31 ? 0.125 : f > 0.69 ? 0.875 : 0.5)
}

const bok = (from: Spot, d: Dir, n: number): Bok => ({x: from.x, y: from.y, d, n})
const konce = (b: Bok): Spot => ({x: b.x + DX[b.d]! * b.n, y: b.y + DY[b.d]! * b.n})
const kierunek = (dx: number, dy: number): Dir =>
  ([0, 1, 2, 3, 4, 5, 6, 7] as const).find(d => DX[d] === Math.sign(dx) && DY[d] === Math.sign(dy)) ?? 2

const poziomo = (at: Spot, n: number): Bok[] => (n ? [bok(at, kierunek(n, 0), Math.abs(n))] : [])
const pionowo = (at: Spot, n: number): Bok[] => (n ? [bok(at, kierunek(0, n), Math.abs(n))] : [])

function wolne(ksztalt: Ksztalt, from: Spot, to: Spot): Bok[] {
  const a = {x: magnes(from.x), y: magnes(from.y)}
  let [dx, dy] = [magnes(to.x) - a.x, magnes(to.y) - a.y]
  if (ksztalt === 'dookola' && Math.abs(dx) >= 1 && Math.abs(dy) >= 1) {
    const [w, h] = [Math.abs(dx), Math.abs(dy)]
    const nw = {x: Math.min(a.x, a.x + dx), y: Math.min(a.y, a.y + dy)}
    const se = {x: nw.x + w, y: nw.y + h}
    return [bok(nw, 2, w), bok({x: se.x, y: nw.y}, 4, h), bok(se, 6, w), bok({x: nw.x, y: se.y}, 0, h)]
  }
  // Ręka zawsze trochę zjeżdża, a nikt nie chce haczyka na końcu prostego płotu
  if (Math.abs(dx) < Math.abs(dy)) {
    if (Math.abs(dx) < 0.7) dx = 0
  } else if (Math.abs(dy) < 0.7) dy = 0
  if (ksztalt === 'skos' && dx && dy) {
    const m = Math.min(Math.abs(dx), Math.abs(dy))
    const skos = bok(a, kierunek(dx, dy), m)
    const k = konce(skos)
    return [skos, ...poziomo(k, a.x + dx - k.x), ...pionowo(k, a.y + dy - k.y)]
  }
  const najpierwX = Math.abs(dx) >= Math.abs(dy) !== (ksztalt === 'odwrotnie')
  return najpierwX ? [...poziomo(a, dx), ...pionowo({x: a.x + dx, y: a.y}, dy)] : [...pionowo(a, dy), ...poziomo({x: a.x, y: a.y + dy}, dx)]
}

// --- Wzdłuż toru i drogi ---

type Warstwa = 'rail' | 'tram' | 'road'

const maska = (view: OzdobaView, w: Warstwa, x: number, y: number): number =>
  // Szeroka jezdnia nie ma osi pośrodku pola, więc jej brzegu płot się nie trzyma
  w === 'road' ? (view.pasy?.(x, y) ? 0 : view.road(x, y)) : view[w](x, y)

/** Odległość punktu od osi toru albo drogi na tym polu */
function odOsi(mask: number, tx: number, ty: number, p: Spot): number {
  const [u, v] = [p.x - tx - 0.5, p.y - ty - 0.5]
  let best = Math.hypot(u, v)
  for (const d of dirsOf(mask)) {
    const t = Math.max(0, Math.min(0.5, (u * DX[d]! + v * DY[d]!) / (DX[d]! ** 2 + DY[d]! ** 2)))
    best = Math.min(best, Math.hypot(u - DX[d]! * t, v - DY[d]! * t))
  }
  return best
}

function przewodnik(view: OzdobaView, p: Spot): {w: Warstwa; x: number; y: number; far: number} | null {
  let best: ReturnType<typeof przewodnik> = null
  const [tx, ty] = [Math.floor(p.x), Math.floor(p.y)]
  for (const w of ['rail', 'tram', 'road'] as const)
    for (let x = tx - 2; x <= tx + 2; x++)
      for (let y = ty - 2; y <= ty + 2; y++) {
        const mask = maska(view, w, x, y)
        const far = mask ? odOsi(mask, x, y, p) : Infinity
        if (far <= LAPIE && far < (best?.far ?? Infinity) - 1e-6) best = {w, x, y, far}
      }
  return best
}

/** Pola toru albo drogi od początku płotu do miejsca najbliższego końcowi; null, gdy koniec ucieka gdzie indziej */
function trasa(view: OzdobaView, from: Spot, to: Spot): {w: Warstwa; pola: Point[]} | null {
  const start = przewodnik(view, from)
  if (!start) return null
  const back = new Map<number, number>([[tileKey(start.x, start.y), -1]])
  const queue: {x: number; y: number; n: number}[] = [{x: start.x, y: start.y, n: 0}]
  let best = {key: -1, far: Infinity}
  for (let i = 0; i < queue.length && i < 3000; i++) {
    const {x, y, n} = queue[i]!
    const mask = maska(view, start.w, x, y)
    const far = odOsi(mask, x, y, to)
    if (far < best.far - 1e-6) best = {key: tileKey(x, y), far}
    if (n >= DALEKO) continue
    for (const d of dirsOf(mask)) {
      const next = {x: x + DX[d]!, y: y + DY[d]!, n: n + 1}
      const key = tileKey(next.x, next.y)
      if (back.has(key) || !maska(view, start.w, next.x, next.y)) continue
      back.set(key, tileKey(x, y))
      queue.push(next)
    }
  }
  if (best.far > Math.max(LAPIE, start.far + 0.6)) return null
  const pola: Point[] = []
  for (let k = best.key; k >= 0; k = back.get(k)!) pola.push(tileOf(k))
  pola.reverse()
  // Płot ciągnięty prosto od drogi w głąb działki nie idzie wzdłuż niej, choć oba końce są blisko
  return pola.length === 1 && Math.hypot(to.x - from.x, to.y - from.y) > 0.95 ? null : {w: start.w, pola}
}

const srodek = (p: Point): Spot => ({x: p.x + 0.5, y: p.y + 0.5})

function wzdluz(view: OzdobaView, from: Spot, to: Spot): Bok[] {
  const t = trasa(view, from, to)
  if (!t) return []
  const {pola} = t
  const biegi: {d: Dir; a: Point; b: Point}[] = []
  if (pola.length === 1) {
    const [dx, dy] = [to.x - from.x, to.y - from.y]
    const dirs = dirsOf(maska(view, t.w, pola[0]!.x, pola[0]!.y))
    const d = dirs.toSorted((a, b) => Math.abs(DX[b]! * dx + DY[b]! * dy) - Math.abs(DX[a]! * dx + DY[a]! * dy))[0]!
    biegi.push({d, a: pola[0]!, b: pola[0]!})
  } else
    for (const [i, b] of pola.slice(1).entries()) {
      const a = pola[i]!
      const d = kierunek(b.x - a.x, b.y - a.y)
      const last = biegi.at(-1)
      if (last?.d === d) last.b = b
      else biegi.push({d, a, b})
    }
  const first = biegi[0]!
  const o = srodek(first.a)
  const strona = cross(DX[first.d]!, DY[first.d]!, from.x - o.x, from.y - o.y) >= 0 ? 1 : -1
  const linie = biegi.map(({d, a, b}) => {
    const r = (d + 2) % 8
    const k = (d & 1 ? 0.5 : OBOK) * strona
    const [ox, oy] = [DX[r]! * k, DY[r]! * k]
    return {d, a: {x: srodek(a).x + ox, y: srodek(a).y + oy}, b: {x: srodek(b).x + ox, y: srodek(b).y + oy}}
  })
  const out: Bok[] = []
  let at: Spot = {x: linie[0]!.a.x - DX[first.d]! / 2, y: linie[0]!.a.y - DY[first.d]! / 2}
  for (const [i, l] of linie.entries()) {
    const [fx, fy] = [DX[l.d]!, DY[l.d]!]
    const next = linie[i + 1]
    let end: Spot = {x: l.b.x + fx / 2, y: l.b.y + fy / 2}
    if (next) {
      const [gx, gy] = [DX[next.d]!, DY[next.d]!]
      const n = cross(next.a.x - at.x, next.a.y - at.y, gx, gy) / cross(fx, fy, gx, gy)
      end = {x: at.x + fx * n, y: at.y + fy * n}
    }
    const n = snap(((end.x - at.x) * fx + (end.y - at.y) * fy) / (fx * fx + fy * fy))
    // Od środka ostrego zakrętu krótki bok znika, bo sąsiednie spotykają się przed nim
    if (n > 0) out.push(bok({x: snap(at.x), y: snap(at.y)}, l.d, n))
    at = end
  }
  return out
}

/** Kształt, który gra wybiera sama: brzeg toru albo drogi, a na wolnym polu to, co narysowała ręka */
export function dobierz(view: OzdobaView, from: Spot, to: Spot): Ksztalt {
  if (trasa(view, from, to)) return 'wzdluz'
  const [dx, dy] = [Math.abs(to.x - from.x), Math.abs(to.y - from.y)]
  return Math.min(dx, dy) > 0.75 * Math.max(dx, dy) ? 'skos' : 'rog'
}

// --- Układanie ---

/** Czy w tym punkcie przejeżdżałby pociąg albo tramwaj, także skosem przez róg sąsiedniego pola */
function przyTorze(view: OzdobaView, p: Spot): boolean {
  const [tx, ty] = [Math.floor(p.x), Math.floor(p.y)]
  if (view.rail(tx, ty) || (view.tram(tx, ty) && !view.road(tx, ty))) return true
  for (let x = tx - 1; x <= tx + 1; x++)
    for (let y = ty - 1; y <= ty + 1; y++) {
      const mask = view.rail(x, y) | view.tram(x, y)
      if (mask && odOsi(mask, x, y, p) < SKRAJNIA_KOLEI) return true
    }
  return false
}

const naPolach = (stoja: Iterable<Stoi>): Map<number, Stoi[]> => {
  const out = new Map<number, Stoi[]>()
  for (const o of stoja) {
    const key = tileKey(Math.floor(o.x), Math.floor(o.y))
    const there = out.get(key)
    if (there) there.push(o)
    else out.set(key, [o])
  }
  return out
}

function* obok(pola: ReadonlyMap<number, Stoi[]>, p: Spot): Generator<Stoi> {
  const [tx, ty] = [Math.floor(p.x), Math.floor(p.y)]
  for (let x = tx - 1; x <= tx + 1; x++) for (let y = ty - 1; y <= ty + 1; y++) yield* pola.get(tileKey(x, y)) ?? []
}

/** Kierunek, w którym rzecz ciągnie się na świecie: obrót 0 to zachód i wschód */
const wzdluzOsi = (turn: number): Dir => ((turn + 2) % 8) as Dir
export const obrotNa = (d: Dir): number => (d + 6) % 8

/** Czy w tym punkcie stoi już płot, który biegnie w tę samą stronę */
const zaslania = (o: Stoi, p: Spot, d: Dir): boolean => {
  const type = ozdobaType(o.type)
  const os = wzdluzOsi(o.turn)
  if (!ogrodzenie(type) || os % 4 !== d % 4) return false
  const len = stepLength(os)
  const [u, v] = [DX[os]! / len, DY[os]! / len]
  const [dx, dy] = [p.x - o.x, p.y - o.y]
  return Math.abs(dx * u + dy * v) < type.wide! + 0.05 && Math.abs(cross(u, v, dx, dy)) < 0.12
}

interface Przejscie {
  type: string
  at: Spot
  /** Środek wzdłuż boku i połowa dziury, w krokach boku */
  a: number
  half: number
}

/** Gdzie tor, ulica albo chodnik przecina ten bok, i co tam stanie */
function przejscia(view: OzdobaView, b: Bok): Przejscie[] {
  const out: Przejscie[] = []
  const [fx, fy] = [DX[b.d]!, DY[b.d]!]
  const len = stepLength(b.d)
  const seen = new Set<number>()
  for (let i = 0; i <= b.n * SNAP; i++) {
    const a = Math.min(b.n, (i + 0.5) / SNAP)
    const [tx, ty] = [Math.floor(b.x + fx * a), Math.floor(b.y + fy * a)]
    const key = tileKey(tx, ty)
    if (seen.has(key)) continue
    seen.add(key)
    const droga = view.road(tx, ty)
    const tor = view.rail(tx, ty) || (droga ? 0 : view.tram(tx, ty))
    const mask = tor || droga
    if (!mask) continue
    const pieszo = !tor && roadType(view.surface(tx, ty)).foot === true
    const type = pieszo ? 'furtka' : tor ? 'brama-torowa' : 'brama'
    if (!pieszo) {
      const os = osPrzejazdu(view, tor ? 'tor' : 'droga', tx, ty)
      if (os === null || os % 4 !== (b.d + 2) % 4) continue
      // Tuż przy przejeździe stoją już rogatki
      if (!tor && dirsOf(mask).some(d => view.rail(tx + DX[d]!, ty + DY[d]!) || view.tram(tx + DX[d]!, ty + DY[d]!))) continue
    }
    for (const e of dirsOf(mask)) {
      if (e % 4 === b.d % 4) continue
      const [gx, gy] = [DX[e]!, DY[e]!]
      const [cx, cy] = [tx + 0.5 - b.x, ty + 0.5 - b.y]
      const det = cross(fx, fy, gx, gy)
      const t = cross(cx, cy, fx, fy) / det
      const at = snap(cross(cx, cy, gx, gy) / det)
      if (t < -0.01 || t > 0.51 || at < 0 || at > b.n) continue
      out.push({type, at: {x: b.x + fx * at, y: b.y + fy * at}, a: at, half: (pieszo ? 0.25 : 0.5) / len})
      break
    }
  }
  return out
}

/** Płot bez furtki zamykałby działkę na głucho, więc przy zamkniętym kształcie gra dokłada ją tam, skąd bliżej do drogi */
function ktoryBok(view: OzdobaView, boki: readonly Bok[]): number {
  let best = 2
  let near = Infinity
  for (const i of [2, 1, 3, 0]) {
    const b = boki[i]
    if (!b) continue
    const [mx, my] = [Math.floor(b.x + (DX[b.d]! * b.n) / 2), Math.floor(b.y + (DY[b.d]! * b.n) / 2)]
    for (let x = mx - 4; x <= mx + 4; x++)
      for (let y = my - 4; y <= my + 4; y++) {
        const far = view.road(x, y) ? Math.hypot(x - mx, y - my) : Infinity
        if (far >= near) continue
        near = far
        best = i
      }
  }
  return best
}

/**
 * Cały płot od początku do końca. Nad torem i jezdnią zostawia bramę, na chodniku furtkę, a miejsca, na których stać nie
 * wolno, omija i mówi dlaczego. Null, gdy początek i koniec to ten sam punkt. `wOkolicy` oddaje wszystko, co stoi najwyżej
 * tak daleko od podanego miejsca; może oddać więcej.
 */
export function ulozCiag(
  view: OzdobaView,
  me: {id: number; level: number},
  type: OzdobaType,
  ksztalt: Ksztalt,
  from: Spot,
  to: Spot,
  wOkolicy: (x: number, y: number, r: number) => Iterable<Stoi>
): Ciag | null {
  const boki = ksztalt === 'wzdluz' ? wzdluz(view, from, to) : wolne(ksztalt, from, to)
  if (!boki.length) return null
  const rogi = boki.flatMap(b => [b, konce(b)])
  const [xs, ys] = [rogi.map(r => r.x), rogi.map(r => r.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // Zapas na całą działkę, bo liczy się też, ile rzeczy już na niej stoi
  const stoja = [...wOkolicy((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2 + PLOT + 1)]
  const pola = naPolach(stoja)
  const dziury = boki.map(b => przejscia(view, b))
  const zamkniety = ksztalt === 'dookola' && boki.length === 4
  if (zamkniety && dziury.every(d => !d.length)) {
    const i = ktoryBok(view, boki)
    const b = boki[i]!
    const a = snap(b.n / 2)
    dziury[i]!.push({type: 'furtka', at: {x: b.x + DX[b.d]! * a, y: b.y + DY[b.d]! * a}, a, half: 0.25})
  }
  const kawalki: Kawalek[] = []
  const pominiete = new Map<number, Point>()
  const powody = new Map<string, number>()
  let bram = 0
  const pomin = (p: Spot, powod: string): void => {
    const pole = {x: Math.floor(p.x), y: Math.floor(p.y)}
    pominiete.set(tileKey(pole.x, pole.y), pole)
    powody.set(powod, (powody.get(powod) ?? 0) + 1)
  }
  /** Stawia, jeśli wolno; oddaje powód odmowy */
  const staw = (t: OzdobaType, at: Spot, d: Dir): string | null => {
    const error = placeError(view, me.id, t, at.x, at.y)
    if (error) return error
    for (const o of obok(pola, at)) if (clash(t, at, ozdobaType(o.type), o)) return ZAJETE
    // Płot dookoła biegnie zgodnie z zegarem, więc skrzydła bramy otwierają się do środka
    const k = {type: t.id, x: at.x, y: at.y, turn: (obrotNa(d) + (t.nad ? 4 : 0)) % 8}
    kawalki.push(k)
    const key = tileKey(Math.floor(at.x), Math.floor(at.y))
    pola.set(key, [...(pola.get(key) ?? []), k])
    return null
  }

  for (const [i, b] of boki.entries()) {
    const [fx, fy] = [DX[b.d]!, DY[b.d]!]
    const len = stepLength(b.d)
    const punkt = (a: number): Spot => ({x: b.x + fx * a, y: b.y + fy * a})
    const n = Math.round(b.n * SNAP)
    const dziura = (a: number): boolean => dziury[i]!.some(p => Math.abs(a - p.a) < p.half)
    const stoiTu = (p: Spot): boolean => [...obok(pola, p)].some(o => zaslania(o, p, b.d))
    const wolna: boolean[] = []
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) / SNAP
      const p = punkt(a)
      const zajeta = stoiTu(p) || dziura(a) || przyTorze(view, p)
      const error = zajeta ? null : placeError(view, me.id, type, p.x, p.y)
      wolna.push(!zajeta && !error)
      if (error && !przejezdne(error)) pomin(p, error)
    }
    for (const p of dziury[i]!) {
      const t = ozdobaType(p.type)
      if ((t.level ?? 1) <= me.level && !stoiTu(p.at) && !staw(t, p.at, b.d)) bram++
    }
    // Kawałek jest trochę krótszy od kroku na prostej, a na skos zachodzi na sąsiada, bo siatka nie pozwala inaczej
    const krok = Math.floor(((2 * type.wide! + (b.d & 1 ? 0.06 : 0.125)) / len) * SNAP) / SNAP
    for (let k = 0; k < n; ) {
      if (!wolna[k]) {
        k++
        continue
      }
      let end = k
      while (wolna[end]) end++
      const ile = (end - k) / SNAP
      // Kawałek wystający z dziury zająłby przejście, a na samym rogu nikomu nie przeszkadza
      if (ile * len >= (k === 0 && end === n ? 0.35 : type.wide! * 1.4)) {
        const m = Math.max(1, Math.ceil(ile / krok - 0.01))
        for (let j = 0; j < m; j++) {
          // Skrajne kawałki kończą się równo z bokiem, a luz rozkłada się między środkowe
          const at = punkt(snap(k / SNAP + (m === 1 ? ile / 2 : krok / 2 + ((ile - krok) * j) / (m - 1))))
          const error = staw(type, at, b.d)
          if (error) pomin(at, error)
        }
      }
      k = end
    }
  }
  const powod = [...powody].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? null
  return {
    ksztalt,
    kawalki,
    cena: kawalki.reduce((sum, k) => sum + ozdobaType(k.type).price, 0),
    przejscia: bram,
    pominiete: [...pominiete.values()],
    powod,
    ciasno: zaCiasno(kawalki, stoja),
    koniec: zamkniety ? null : konce(boki.at(-1)!)
  }
}
const ZAJETE = 'Tu już coś stoi. Kawałek dalej wejdzie.'

/** Czy po dostawieniu tych kawałków na którejś działce zrobi się za ciasno */
function zaCiasno(kawalki: readonly Kawalek[], stoja: Iterable<Stoi>): boolean {
  const ile = new Map<number, number>()
  for (const o of [...stoja, ...kawalki]) {
    const plot = plotAt(Math.floor(o.x), Math.floor(o.y))
    ile.set(plot, (ile.get(plot) ?? 0) + 1)
  }
  return kawalki.some(k => ile.get(plotAt(Math.floor(k.x), Math.floor(k.y)))! > PLOT_TRINKETS)
}

// --- Rozbieranie ---

const czubki = (o: Stoi): Spot[] => {
  const d = wzdluzOsi(o.turn)
  const k = (ozdobaType(o.type).wide ?? 0) / stepLength(d)
  return [
    {x: o.x - DX[d]! * k, y: o.y - DY[d]! * k},
    {x: o.x + DX[d]! * k, y: o.y + DY[d]! * k}
  ]
}

/** Kawałki płotu, które trzymają się siebie, od jednego do drugiego najkrótszą drogą; puste, gdy nic ich nie łączy */
export function polaczone<T extends Stoi>(stoja: Iterable<T>, od: T, do_: T): T[] {
  const ploty = [...stoja].filter(o => ogrodzenie(ozdobaType(o.type)))
  const pola = naPolach(ploty)
  const back = new Map<Stoi, Stoi | null>([[od, null]])
  const queue: Stoi[] = [od]
  for (const o of queue) {
    if (o === do_) break
    for (const p of obok(pola, o)) {
      if (back.has(p) || !czubki(o).some(a => czubki(p).some(b => Math.hypot(a.x - b.x, a.y - b.y) < 0.36))) continue
      back.set(p, o)
      queue.push(p)
    }
  }
  const out: Stoi[] = []
  for (let o: Stoi | null | undefined = back.has(do_) ? do_ : null; o; o = back.get(o)) out.push(o)
  return out as T[]
}
