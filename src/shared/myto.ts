import {type Dir, DX, DY, type Point, turn} from './geo.ts'
import {lagodnie, type Linia, type Przekroj} from './pasy.ts'
import type {Wezel} from './wezly.ts'

/**
 * Plac poboru opłat na autostradzie. Cały kształt jest tutaj, bo te same liczby musi znać droga (pasy i barierki), serwer
 * (kto minął kasę) i rysunek (wyspy, budki, dach). Układ placu: `s` wzdłuż drogi, `o` w prawo od jej osi, środek w (0, 0).
 */

export const MYTO = 'myto'
export const toMyto = (w: Pick<Wezel, 'type'>): boolean => w.type === MYTO

/** Od osi pasa do osi sąsiedniego przy kasach; na najszerszej drodze ciaśniej, żeby plac nie zajął pół miasta */
const ROZSTAW = 0.74
const ROZSTAW_CIASNY = 0.68
/** O tyle szersza jest wyspa, która dzieli kierunki */
const SRODEK = 0.12
/** Pół szerokości wyspy z budką */
export const WYSPA = 0.13
/** Wyspa kończy się tu, a potem zwęża do czubka */
export const WYSPA_DO = 1.25
export const CZUBEK = 1.75
/** Od czubka wysp pasy schodzą się z powrotem do szerokości drogi */
const PROSTO = 1.75
/** Ramię szlabanu stoi tyle za środkiem placu, patrząc w stronę jazdy */
export const SZLABAN = 0.32
/** Kto minął środek o tyle, ten przejechał */
export const KASA = 0.05
/** Krawężnik za skrajną wyspą */
const KRAWEZNIK = 0.05

export interface PasMyta {
  /** Numer pasa w przekroju */
  nr: number
  way: 1 | -1
  /** Odległość od osi: na drodze przed placem i przy kasie */
  droga: number
  o: number
}
export interface WyspaMyta {
  o: number
  half: number
  /** Dla których kierunków siedzi tu ktoś w okienku */
  budki: readonly (1 | -1)[]
}
export interface PlacMyta {
  /** Pola wzdłuż i w poprzek */
  long: number
  wide: number
  rozstaw: number
  pasy: readonly PasMyta[]
  wyspy: readonly WyspaMyta[]
  /** Pół jezdni na drodze przed placem i skraj placu */
  droga: number
  skraj: number
}

const place = new Map<number, PlacMyta>()
export function plac(p: Przekroj): PlacMyta {
  const znany = place.get(p.id)
  if (znany) return znany
  const po = Math.max(...([1, -1] as const).map(way => p.pasy.filter(q => q.way === way).length))
  const rozstaw = po > 3 ? ROZSTAW_CIASNY : ROZSTAW
  const at: number[] = []
  const wyspy: WyspaMyta[] = []
  let o = 0
  for (const [i, q] of p.pasy.entries()) {
    const przed = p.pasy[i - 1]
    const srodek = przed !== undefined && przed.way !== q.way
    // Okienko jest od strony kierowcy, czyli z lewej
    const budki = [...(przed && przed.way < 0 ? [-1 as const] : []), ...(q.way > 0 ? [1 as const] : [])]
    wyspy.push({o: o + (srodek ? SRODEK / 2 : 0), half: WYSPA + (srodek ? SRODEK / 2 : 0), budki})
    o += rozstaw / 2 + (srodek ? SRODEK : 0)
    at.push(o)
    o += rozstaw / 2
  }
  wyspy.push({o, half: WYSPA, budki: p.pasy.at(-1)!.way < 0 ? [-1] : []})
  const c = o / 2
  const out: PlacMyta = {
    long: p.wide > 2 ? 9 : 7,
    wide: p.wide + 2,
    rozstaw,
    pasy: p.pasy.map((q, nr) => ({nr, way: q.way, droga: q.at - p.wide / 2, o: at[nr]! - c})),
    wyspy: wyspy.map(({o: os, half, budki}) => ({o: os - c, half, budki})),
    droga: p.half,
    skraj: c + WYSPA + KRAWEZNIK
  }
  place.set(p.id, out)
  return out
}

/** Ile placu jest w tym miejscu: 1 przy kasach, 0 tam, gdzie zaczyna się zwykła droga */
export const otwarcie = (pl: PlacMyta, s: number): number =>
  lagodnie(Math.min(1, Math.max(0, (pl.long / 2 - Math.abs(s)) / (pl.long / 2 - PROSTO))))
export const osPasa = (pl: PlacMyta, k: PasMyta, s: number): number => k.droga + (k.o - k.droga) * otwarcie(pl, s)
/** Skraj jezdni, po równo z obu stron */
export const skrajPlacu = (pl: PlacMyta, s: number): number => pl.droga + (pl.skraj - pl.droga) * otwarcie(pl, s)
/** Pół szerokości wyspy: pełna przy budce, zero za czubkiem */
export const polWyspy = (w: WyspaMyta, s: number): number => {
  const far = Math.abs(s)
  return far <= WYSPA_DO ? w.half : far >= CZUBEK ? 0 : w.half * Math.sqrt((CZUBEK - far) / (CZUBEK - WYSPA_DO))
}

/** Pas od `od` do `to` w układzie placu, w kierunku jazdy; `x` to `s`, a `y` to `o` */
export function liniaPasa(pl: PlacMyta, k: PasMyta, od: number, to: number): Linia {
  const n = Math.ceil(Math.abs(to - od) / 0.2)
  const p: number[] = []
  const s: number[] = [0]
  for (let i = 0; i <= n; i++) {
    const x = od + ((to - od) * i) / n
    const y = osPasa(pl, k, x)
    if (i) s.push(s.at(-1)! + Math.hypot(x - p.at(-4)!, y - p.at(-3)!))
    const skos = (osPasa(pl, k, x + 0.01) - osPasa(pl, k, x - 0.01)) / 0.02
    // Na obu końcach jedzie się prosto, bo tam pas spotyka się z drogą i z drugą połową placu
    const brzeg = i === 0 || i === n
    p.push(x, y, 0, (k.way > 0 ? 0 : Math.PI) + (brzeg ? 0 : Math.atan(skos)))
  }
  return {p, s, long: s.at(-1)!}
}

// --- Plac na mapie ---

type Gdzie = Pick<Wezel, 'x' | 'y' | 'turn'>

/** Kierunek, w którym jadą pasy `way` = 1 */
export const kierunekPlacu = (w: Pick<Wezel, 'turn'>): Dir => (((w.turn + 1) & 3) * 2) as Dir
export const obrotPlacu = (d: Dir): number => (d / 2 + 3) & 3
export function srodekPlacu(pl: PlacMyta, w: Gdzie): Point {
  const wzdluzX = (w.turn & 1) === 0
  return {x: w.x + (wzdluzX ? pl.long : pl.wide) / 2, y: w.y + (wzdluzX ? pl.wide : pl.long) / 2}
}

/** Z mapy na plac */
export function naPlacu(pl: PlacMyta, w: Gdzie, px: number, py: number): {s: number; o: number} {
  const c = srodekPlacu(pl, w)
  const d = kierunekPlacu(w)
  const r = turn(d, 2)
  const [dx, dy] = [px - c.x, py - c.y]
  return {s: dx * DX[d] + dy * DY[d], o: dx * DX[r] + dy * DY[r]}
}
/** Z placu na mapę */
export function zPlacu(pl: PlacMyta, w: Gdzie, s: number, o: number): Point {
  const c = srodekPlacu(pl, w)
  const d = kierunekPlacu(w)
  const r = turn(d, 2)
  return {x: c.x + DX[d] * s + DX[r] * o, y: c.y + DY[d] * s + DY[r] * o}
}

/** W którą stronę ktoś właśnie minął kasę; 0, gdy jej nie minął. Liczy się cały krok, więc nie da się jej przeskoczyć. */
export function minalKase(pl: PlacMyta, od: {s: number; o: number}, to: {s: number; o: number}): -1 | 0 | 1 {
  const way = Math.sign(to.s - od.s) as -1 | 0 | 1
  const linia = KASA * way
  if (!way || (od.s - linia) * way >= 0 || (to.s - linia) * way < 0) return 0
  const t = (linia - od.s) / (to.s - od.s)
  // Za barierką jest już łąka, a nie pas ze szlabanem
  return Math.abs(od.o + (to.o - od.o) * t) <= skrajPlacu(pl, linia) ? way : 0
}

/** Pas, na którym się stoi, i ile od jego osi w prawo układu placu */
export function pasPlacu(pl: PlacMyta, s: number, o: number): {pas: PasMyta; bok: number} {
  let best = {pas: pl.pasy[0]!, bok: Infinity}
  for (const pas of pl.pasy) {
    const bok = o - osPasa(pl, pas, s)
    if (Math.abs(bok) < Math.abs(best.bok)) best = {pas, bok}
  }
  return best
}

/** Od czubka wysp auto jest już prowadzone w swój pas, żeby nikt nie wbił się w krawężnik na wprost */
const LEJEK = 0.6
/**
 * Gdzie na tym placu może być środek auta, licząc w poprzek: nie na wyspie i nie za barierką. `pol` to pół szerokości auta.
 * Przed wyspami plac jest jednym wielkim asfaltem, więc kto nie chce płacić, ten tu zawróci.
 */
export function miedzyWyspami(pl: PlacMyta, s: number, o: number, pol: number): {o: number; pas: PasMyta} {
  const {pas, bok} = pasPlacu(pl, s, o)
  const far = Math.abs(s)
  const skraj = skrajPlacu(pl, s) - pol
  if (far >= CZUBEK + LEJEK) return {o: Math.max(-skraj, Math.min(skraj, o)), pas}
  const lejek = Math.min(1, (CZUBEK + LEJEK - far) / LEJEK)
  const os = osPasa(pl, pas, s)
  const wolne = pl.rozstaw / 2 - polWyspy({o: 0, half: WYSPA, budki: []}, s) - pol * lejek
  const srodek = Math.max(-wolne, Math.min(wolne, bok))
  return {o: Math.max(-skraj, Math.min(skraj, os + srodek)), pas}
}
