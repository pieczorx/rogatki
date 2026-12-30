import {chance, hash} from './random.ts'
import {clamp, DIRS, DX, DY, isDiagonal, type Point, tileKey, tileOf} from './geo.ts'
import {MinHeap} from './heap.ts'
import {isBuildable, isRock, type WorldGen} from './worldgen.ts'

/**
 * Szczyty, na które warto wejść. Wynikają z ziarna, więc nic nie trzeba wysyłać: klient rysuje krzyż albo schronisko i szlak,
 * a serwer tą samą funkcją sprawdza, czy ktoś naprawdę stanął na samej górze.
 */
export interface Szczyt extends Point {
  /** Stały numer; po nim gracz pamięta, gdzie już był */
  id: number
  name: string
  high: number
  typ: 'krzyz' | 'schronisko'
}

/** Najwyżej jeden szczyt na kwadrat o takim boku */
const CELL = 38
/** Niższa skała to jeszcze pagórek z ambicjami */
const LEAST = 5
/** Bliżej siebie dwa szczyty to jeden szczyt z dwoma krzyżami */
const APART = 17
const PROBE = 3

export const NAZWY_SZCZYTOW = [
  'Zadyszka',
  'Mała Zadyszka',
  'Kozi Kapelusz',
  'Wielki Zakwas',
  'Turnia Listonosza',
  'Czuba Kasjerki',
  'Sapiący Wierch',
  'Jeszcze Kawałek',
  'Fałszywy Szczyt',
  'Kopa Bez Zasięgu',
  'Łysy Wierch',
  'Kanapkowa Czuba',
  'Groń Pana Zenka',
  'Wierch Ostatniego Autobusu',
  'Kozia Narada',
  'Wietrzna Baba',
  'Chmurna Kopa',
  'Spocony Mnich',
  'Orle Krzesło',
  'Zgubiona Rękawiczka',
  'Trzeci Postój',
  'Krzywa Turnia',
  'Kopa Termosu',
  'Wierch Cioci Halinki',
  'Za Tamtym Zakrętem',
  'Skarpetkowe Rogi'
] as const

/** Ile metrów nad poziomem morza mówi tabliczka. Najwyższa skała w grze dorównuje Rysom. */
export const metry = (high: number): number => Math.round(high * 217)

const known = new WeakMap<WorldGen, {tops: Map<number, Szczyt | null>; raw: Map<number, Szczyt | null>}>()
const memory = (gen: WorldGen): {tops: Map<number, Szczyt | null>; raw: Map<number, Szczyt | null>} => {
  let m = known.get(gen)
  if (!m) known.set(gen, (m = {tops: new Map(), raw: new Map()}))
  // Serwer obchodzi cały świat, więc nie może pamiętać go w całości
  if (m.raw.size > 4000) for (const map of [m.raw, m.tops]) map.clear()
  return m
}

/** Najwyższy narożnik w komórce, bez pytania sąsiadów o zdanie */
function highest(gen: WorldGen, i: number, j: number): Szczyt | null {
  const {raw} = memory(gen)
  const id = tileKey(i, j)
  const was = raw.get(id)
  if (was !== undefined) return was
  const at = {x: 0, y: 0, high: 0}
  const look = (x: number, y: number): boolean => {
    // Cztery pola dookoła mają być ze skały, żeby krzyż nie stał jedną nogą na łące
    if (![0, 1, 2, 3].every(k => isRock(gen.kind(x - (k & 1), y - (k >> 1)))) || gen.lava(x, y)) return false
    const high = gen.height(x, y)
    if (high <= at.high) return false
    Object.assign(at, {x, y, high})
    return true
  }
  for (let x = i * CELL + 1; x < (i + 1) * CELL; x += PROBE)
    for (let y = j * CELL + 1; y < (j + 1) * CELL; y += PROBE) if (isRock(gen.kind(x, y))) look(x, y)
  for (let up = at.high > 0; up;) {
    const {x, y} = at
    up = DIRS.map(d => look(x + DX[d], y + DY[d])).includes(true)
  }
  const h = hash(i, j, gen.seed ^ 0x5c2)
  const clear = !gen.sightAt(at.x, at.y) && !gen.sightAt(at.x - 1, at.y - 1)
  const made: Szczyt | null =
    at.high < LEAST || !clear
      ? null
      : {id, ...at, name: NAZWY_SZCZYTOW[h % NAZWY_SZCZYTOW.length]!, typ: at.high < 9 && chance(h, 1) < 0.4 ? 'schronisko' : 'krzyz'}
  raw.set(id, made)
  return made
}

function szczytWKomorce(gen: WorldGen, i: number, j: number): Szczyt | null {
  const {tops} = memory(gen)
  const id = tileKey(i, j)
  const was = tops.get(id)
  if (was !== undefined) return was
  let top = highest(gen, i, j)
  for (let k = 0; k < 9 && top; k++) {
    const other = k === 4 ? null : highest(gen, i + (k % 3) - 1, j + Math.floor(k / 3) - 1)
    if (other && Math.hypot(other.x - top.x, other.y - top.y) < APART && (other.high - top.high || other.id - top.id) > 0) top = null
  }
  tops.set(id, top)
  return top
}

/** Szczyty w prostokącie, z przerwą po każdej komórce: w pustej jeszcze pamięci cała mapa to kilkadziesiąt milisekund */
export function* szukajSzczytow(gen: WorldGen, x0: number, y0: number, x1: number, y1: number): Generator<undefined, Szczyt[]> {
  const out: Szczyt[] = []
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
    for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
      const s = szczytWKomorce(gen, i, j)
      if (s && s.x >= x0 && s.y >= y0 && s.x <= x1 && s.y <= y1) out.push(s)
      yield
    }
  return out
}

export function szczytyIn(gen: WorldGen, x0: number, y0: number, x1: number, y1: number): Szczyt[] {
  const szuka = szukajSzczytow(gen, x0, y0, x1, y1)
  let krok = szuka.next()
  while (!krok.done) krok = szuka.next()
  return krok.value
}

/** Tak blisko krzyża albo drzwi schroniska trzeba stanąć */
export const NA_SZCZYCIE = 1.4
export const szczytPod = (gen: WorldGen, x: number, y: number): Szczyt | undefined =>
  szczytyIn(gen, x - NA_SZCZYCIE, y - NA_SZCZYCIE, x + NA_SZCZYCIE, y + NA_SZCZYCIE).find(s => Math.hypot(s.x - x, s.y - y) <= NA_SZCZYCIE)

/** Kto wszedł pierwszy raz, ten dostaje tym więcej, im wyżej wszedł */
export const nagrodaZaSzczyt = (s: Pick<Szczyt, 'high'>): number => Math.round((s.high * 45) / 10) * 10

/** Tak daleko sięga wzrok ze szczytu, w polach */
export const viewFrom = (s: Pick<Szczyt, 'high'>): number => 40 + s.high * 7

/** Szlak dalej niż tyle pól od szczytu to już inna góra */
const FAR = 46

/**
 * Szlak od szczytu do stóp góry, polami. Szuka zejścia, które najmniej boli w kolana, więc sam układa się w zakosy.
 * Liczenie trwa kilka milisekund, dlatego robi przerwy.
 */
export function* wytyczSzlak(gen: WorldGen, s: Szczyt): Generator<void, Point[]> {
  const corners = new Map<number, number>()
  const corner = (x: number, y: number): number => {
    const key = tileKey(x, y)
    let h = corners.get(key)
    if (h === undefined) corners.set(key, (h = gen.height(x, y)))
    return h
  }
  const level = (x: number, y: number): number => (corner(x, y) + corner(x + 1, y) + corner(x, y + 1) + corner(x + 1, y + 1)) / 4
  const foot = (x: number, y: number): boolean => {
    if (!isBuildable(gen.kind(x, y))) return false
    let open = 0
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (isBuildable(gen.kind(x + dx, y + dy))) open++
    return open > 27
  }
  const best = new Map<number, number>()
  const back = new Map<number, number>()
  const heap = new MinHeap()
  for (const [dx, dy] of [
    [0, 0],
    [-1, 0],
    [0, -1],
    [-1, -1]
  ] as const) {
    const key = tileKey(s.x + dx, s.y + dy)
    best.set(key, 0)
    heap.push(key, 0)
  }
  for (let n = 1; heap.size; n++) {
    if (n % 60 === 0) yield
    const key = heap.pop()
    const {x, y} = tileOf(key)
    const g = best.get(key)!
    if (foot(x, y)) {
      const out = [{x, y}]
      for (let k = back.get(key); k !== undefined; k = back.get(k)) out.push(tileOf(k))
      return out.reverse()
    }
    for (const d of DIRS) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const rock = isRock(gen.kind(nx, ny))
      if (
        Math.hypot(nx - s.x, ny - s.y) > FAR ||
        !(rock || isBuildable(gen.kind(nx, ny))) ||
        gen.sightAt(nx, ny) ||
        gen.lava(nx + 0.5, ny + 0.5)
      )
        continue
      const far = isDiagonal(d) ? Math.SQRT2 : 1
      const steep = Math.abs(level(nx, ny) - level(x, y)) / far
      const next = g + far * (1 + clamp(steep, 0, 3) ** 2 * 5)
      const to = tileKey(nx, ny)
      if (next >= (best.get(to) ?? Infinity)) continue
      best.set(to, next)
      back.set(to, key)
      heap.push(to, next)
    }
  }
  return []
}
