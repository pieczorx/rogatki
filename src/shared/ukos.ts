import {type Dir, DX, DY, type Point, turn, UX, UY} from './geo.ts'

// Szeroka droga na skos i jej załamanie o 45 stopni: które pola zajmuje i gdzie leży jej oś. Sama geometria, bez świata.
//
// Oś skosu biegnie zawsze po przekątnych pól, przez ich środki i rogi. Pola układają się w rzędy równoległe do niej, co pół
// przekątnej. Plaster ma długość jednej przekątnej: pola rzędów parzystych leżą w nim całe, a nieparzyste, wsunięte
// w przerwy między nimi, dzieli po połowie z następnym. Obrazek i przykłady: docs/DROGI.md

/** Ile rzędów pól leży po każdej stronie środkowego; indeksem jest szerokość drogi w polach */
const RZEDY = [0, 0, 1, 2, 2, 3, 3] as const
export const rzedy = (wide: number): number => RZEDY[wide]!

/** Długość plastra na skos */
export const PLASTER = Math.SQRT2
/** Tyle od środka pola do jego rogu */
const ROG = Math.SQRT1_2

/** O ile środek pola z kolumny `kol` leży w prawo od osi */
export const rzad = (wide: number, kol: number): number => (kol - rzedy(wide)) * ROG

/** Dokąd od osi sięga droga razem z chodnikiem. Za ostatnim rzędem ścina róg następnego pola tak samo głęboko jak wąska. */
export const skrajSkosu = (wide: number): number => Math.min(wide / 2, rzedy(wide) * ROG + 0.5)

const parzysty = (k: number): boolean => (k & 1) === 0

/** Pole w rzędzie `k` od środkowego (dodatnie w prawo) plastra ze środkiem na polu `c`. Rząd nieparzysty wystaje do przodu. */
export function poleSkosu(c: Point, d: Dir, k: number): Point {
  const [r, s, j] = [turn(d, 2), turn(d, 1), Math.floor(k / 2)]
  const by = parzysty(k) ? 0 : 1
  return {x: c.x + DX[r] * j + DX[s] * by, y: c.y + DY[r] * j + DY[s] * by}
}

/** Środkowe pole plastra, do którego należy to pole; w rzędzie nieparzystym chodzi o plaster za nim */
export function srodekSkosu(x: number, y: number, d: Dir, k: number): Point {
  const q = poleSkosu({x: 0, y: 0}, d, k)
  return {x: x - q.x, y: y - q.y}
}

export const krokSkosu = (c: Point, d: Dir, n = 1): Point => ({x: c.x + DX[d] * n, y: c.y + DY[d] * n})

/** Wszystkie pola plastra, od lewej */
export const polaSkosu = (c: Point, d: Dir, wide: number): Point[] => {
  const n = rzedy(wide)
  return Array.from({length: n * 2 + 1}, (_, i) => poleSkosu(c, d, i - n))
}

// --- Załamanie ---

/**
 * Kawałek między prostą a skosem. `dir` to kierunek od prostej do załamania, a skos odchodzi od niego o 45 stopni w prawo
 * albo w lewo. Droga nie ma przodu ani tyłu, więc każde załamanie da się opisać od strony prostej.
 */
export interface Ksztalt {
  dir: Dir
  prawo: boolean
  /** Bok prostokąta, w którym się mieści */
  w: number
  h: number
  /** Miejsce, w którym przecinają się osie prostej i skosu, od rogu prostokąta */
  v: Point
  /** Końce na osi: od strony prostej i od strony skosu */
  a: Point
  b: Point
  /** Kierunek skosu */
  skos: Dir
  /** Oś po kolei: kawałek prostej, łuk o promieniu `r` i kawałek skosu */
  prostej: number
  r: number
  skosu: number
  pola: readonly Point[]
}

/** Długość załamania w odległości `o` od osi w prawo, patrząc w jego kierunku */
export const dlugoscZalomu = (k: Pick<Ksztalt, 'prostej' | 'skosu' | 'r' | 'prawo'>, o = 0): number =>
  k.prostej + ((k.r - (k.prawo ? o : -o)) * Math.PI) / 4 + k.skosu

/** Punkt załamania w odległości `o` od osi w prawo; `t` biegnie od prostej (0) do skosu (1) */
export function punktZalomu(k: Omit<Ksztalt, 'w' | 'h' | 'v' | 'pola'>, o: number, t: number): Point {
  const [r, rs, side] = [turn(k.dir, 2), turn(k.skos, 2), k.prawo ? 1 : -1]
  const long = dlugoscZalomu(k)
  const s = t * long
  if (s <= k.prostej) return {x: k.a.x + DX[k.dir] * s + DX[r] * o, y: k.a.y + DY[k.dir] * s + DY[r] * o}
  if (s >= long - k.skosu) return {x: k.b.x - UX[k.skos]! * (long - s) + UX[rs]! * o, y: k.b.y - UY[k.skos]! * (long - s) + UY[rs]! * o}
  // Środek łuku leży po stronie skrętu, a promień obraca się razem z drogą
  const kat = Math.atan2(DY[k.dir], DX[k.dir]) + ((s - k.prostej) / k.r) * side
  const [nx, ny] = [-Math.sin(kat), Math.cos(kat)]
  const [cx, cy] = [k.a.x + DX[k.dir] * k.prostej + DX[r] * k.r * side, k.a.y + DY[k.dir] * k.prostej + DY[r] * k.r * side]
  return {x: cx + nx * (o - k.r * side), y: cy + ny * (o - k.r * side)}
}

/** Ile pól osi zajmuje załamanie na prostej i na skosie, licząc od przecięcia osi */
const DLUGO: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 0],
  [1, 1],
  [1.5, 1.5],
  [2, 1],
  [1.5, 1.5],
  [2, 1]
]

const ksztalty = new Map<number, Ksztalt>()

export function zalom(wide: number, half: number, dir: Dir, prawo: boolean): Ksztalt {
  const key = Math.round(half * 1000) * 1000 + wide * 100 + dir * 2 + Number(prawo)
  let out = ksztalty.get(key)
  if (!out) ksztalty.set(key, (out = policz(wide, half, dir, prawo)))
  return out
}

function policz(wide: number, half: number, dir: Dir, prawo: boolean): Ksztalt {
  const skos = turn(dir, prawo ? 1 : -1)
  const [ts, td] = DLUGO[wide]!
  const styczna = Math.min(ts, td * Math.SQRT2)
  const R = styczna / (Math.SQRT2 - 1)
  // Oś drogi o parzystej szerokości biegnie po granicy pól, a nieparzystej po ich środkach
  const v0 = wide % 2 ? 0.5 : 0
  const [a, b] = [
    {x: v0 - DX[dir] * ts, y: v0 - DY[dir] * ts},
    {x: v0 + DX[skos] * td, y: v0 + DY[skos] * td}
  ]
  const ksztalt = {dir, prawo, skos, a, b, prostej: ts - styczna, r: R, skosu: td * Math.SQRT2 - styczna}
  const [waski, szeroki] = [skrajSkosu(wide), wide / 2]
  const seen = new Map<string, Point>()
  const dodaj = (x: number, y: number): void => void seen.set(`${x},${y}`, {x, y})
  const long = dlugoscZalomu(ksztalt)
  for (let s = 0.02; s < long; s += 0.04) {
    // Chodnik na skosie jest czasem węższy, więc zwęża się po drodze
    const far = Math.max(half + 0.09, szeroki + ((waski - szeroki) * s) / long - 0.1)
    for (let o = -far; o <= far + 1e-9; o += far / 24) {
      const q = punktZalomu(ksztalt, o, s / long)
      dodaj(Math.floor(q.x), Math.floor(q.y))
    }
  }
  // Pola, które cięcie między załamaniem a pierwszym plastrem skosu dzieli na pół, należą do załamania
  const n = rzedy(wide)
  const przed = krokSkosu({x: Math.round(b.x) - (DX[skos] < 0 ? 1 : 0), y: Math.round(b.y) - (DY[skos] < 0 ? 1 : 0)}, skos, -1)
  for (let k = -n; k <= n; k++) {
    const q = poleSkosu(przed, skos, k)
    dodaj(q.x, q.y)
  }
  const list = [...seen.values()].filter(q => {
    const [cx, cy] = [q.x + 0.5, q.y + 0.5]
    if ((cx - a.x) * DX[dir] + (cy - a.y) * DY[dir] < 0) return false
    return (cx - b.x) * UX[skos]! + (cy - b.y) * UY[skos]! < 0.01
  })
  const [x0, y0] = [Math.min(...list.map(q => q.x)), Math.min(...list.map(q => q.y))]
  const od = (p: Point): Point => ({x: p.x - x0, y: p.y - y0})
  return {
    ...ksztalt,
    w: Math.max(...list.map(q => q.x)) - x0 + 1,
    h: Math.max(...list.map(q => q.y)) - y0 + 1,
    v: od({x: v0, y: v0}),
    a: od(a),
    b: od(b),
    pola: list.map(od).toSorted((p, q) => p.y - q.y || p.x - q.x)
  }
}

/** Środkowe pole pierwszego plastra skosu za załamaniem z rogiem w (x, y), patrząc od załamania */
export const zaZalomem = (k: Ksztalt, x: number, y: number): Point => ({
  x: x + Math.round(k.b.x) - (DX[k.skos] < 0 ? 1 : 0),
  y: y + Math.round(k.b.y) - (DY[k.skos] < 0 ? 1 : 0)
})

/** Róg prostokąta załamania, którego osie przecinają się w punkcie `v` */
export const rogZalomu = (k: Ksztalt, v: Point): Point => ({x: Math.round(v.x - k.v.x), y: Math.round(v.y - k.v.y)})

