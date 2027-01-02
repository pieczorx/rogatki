import {type BiomeId, yearIn} from './biomy.ts'
import {BUILDINGS} from './catalog/buildings.ts'
import {type Akwen, statkiIn, type StatekGroup, type StatekType} from './catalog/statki.ts'
import {alongBridge, bridgeType, bridgeUnder, DECK, deckAt, isSolid, type Placed} from './catalog/mosty.ts'
import {fare} from './balance.ts'
import {yearAt} from './climate.ts'
import {clamp, inWorld, type Point} from './geo.ts'
import {type Dno, glebokosc, nieSzoruje, rzekaDla} from './glebokosc.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {farFrom, FUELS} from './jazda.ts'
import {chance} from './random.ts'
import type {TileView} from './rail.ts'
import {frozenIn} from './seasons.ts'
import {skutek, waves} from './skutki.ts'
import type {Wiatr} from './wiatr.ts'
import {SPOD, wFilarze} from './wiadukty.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'
import {leafOf, opens, raised, underLeaf} from './zwodzone.ts'

/** Reguły żeglugi. Liczy je klient, który stoi za sterem, i serwer, który mu nie wierzy. */

export interface SeaView extends Pick<TileView, 'kind' | 'road' | 'rail' | 'tram' | 'blocked' | 'wiadukt'> {
  bridgeInfo(x: number, y: number): Placed | undefined
  biome(x: number, y: number): BiomeId
  /** Deski na wodzie: pomost z krajobrazu albo postawiony przez gracza */
  pier(x: number, y: number): boolean
  /** Wysokość gruntu pod wodą i nad nią, w dowolnym punkcie */
  floor(px: number, py: number): number
  /** Lód, który łamie właśnie stojący obok lodołamacz */
  broken(px: number, py: number): boolean
  /** Estakady: ile jest pod nimi miejsca, licząc od lądu */
  spis?: {nad(x: number, y: number): number}
  /** Środek szerokiej wody: ani tu, ani na sąsiednich polach niczego nie ma, więc nie trzeba pytać o każdą rzecz z osobna */
  szczere?(x: number, y: number): boolean
  /** Skąd brać kształt wody do mierzenia dna: serwer nie chce przez to wczytywać kawałków mapy, których nikt nie widział */
  dno?: Dno
  /** Zegar serwera; bez niego każdy zwodzony leży */
  readonly now?: number
  /** Czy świeci tu latarnia z morza: w jej blasku pogoda nikogo nie spowalnia */
  swiatlo?(px: number, py: number): boolean
}

/** Tak daleko od lodołamacza kra jest już drobna. Serwer dolicza zapas, bo widzi go o ułamek sekundy wcześniej. */
export const BREAKS = 6

// --- Woda ---

export const akwenOf = (kind: Terrain): Akwen | null =>
  kind === Terrain.RIVER ? 'rzeka' : kind === Terrain.LAKE ? 'jezioro' : isWater(kind) ? 'morze' : null

/** Głębokość wody na polu, w metrach */
export const glebokoscNa = (view: SeaView, x: number, y: number): number => glebokosc(view.dno ?? view, x, y)
/** Czy na tym polu jest dość głęboko dla statku */
export const plywaNa = (view: SeaView, type: StatekType, x: number, y: number): boolean => nieSzoruje(view.dno ?? view, type, x, y)

/** Gdzie statek w ogóle wpłynie, jednym zdaniem */
export function gdziePlywa(type: StatekType): Msg {
  const pol = rzekaDla(type)
  if (pol === null) return 'Tylko morze'
  if (type.poduszka) return msg('Rzeki od {n} {n|pola|pól|pól} szerokości, jeziora, morze, lód i płaski brzeg', {n: pol})
  if (pol === 1) return 'Każda rzeka, jezioro i morze'
  return msg('Rzeki od {n} {n|pola|pól|pól} szerokości, jeziora i morze', {n: pol})
}

/** Poziom wody w świecie; pokłady mostów liczą się od zera */
export const WATERLINE = -0.22
/** Mniejsze łodzie kładą przed mostem maszt i antenę */
const FOLDS = 2.6
export const folds = (type: StatekType): boolean => type.length <= FOLDS

/** Ile model naprawdę wystaje nad wodę; mała łódź już z położonym masztem. Zgodności z modelami pilnuje test. */
const AIR: Readonly<Record<string, number>> = {
  tratwa: 0.21,
  kloda: 0.34,
  balia: 0.24,
  flaming: 0.64,
  wanna: 0.3,
  dlubanka: 0.27,
  kajak: 0.18,
  lodka: 0.27,
  deska: 0.07,
  labedz: 0.75,
  optymist: 0.18,
  kanapa: 0.59,
  omega: 0.21,
  ponton: 0.34,
  banan: 0.36,
  'maluch-wodny': 0.73,
  skuter: 0.28,
  grill: 0.94,
  motorowka: 0.31,
  gondola: 0.61,
  nalesnik: 0.36,
  mazury: 0.53,
  kuter: 0.91,
  kabinowka: 0.58,
  airboat: 0.89,
  zkw: 0.85,
  'kaczka-xxl': 1.35,
  'tramwaj-wodny': 1,
  'dom-lodz': 0.91,
  rib: 0.55,
  barka: 0.94,
  riva: 0.33,
  drakkar: 2.04,
  holownik: 0.95,
  slonsiker: 0.78,
  katamaran: 3.02,
  piracki: 1.99,
  dzonka: 2.24,
  ratownik: 1.09,
  prom: 1.56,
  poduszkowiec: 0.78,
  cygaretka: 0.44,
  arka: 1.53,
  gucio: 2.73,
  kanonierka: 1.11,
  regatowy: 4.22,
  parostatek: 1.95,
  soltysek: 1.82,
  szkuner: 3.46,
  wodolot: 1.04,
  perlowka: 3.8,
  galeon: 3.9,
  prezes: 1.43,
  orzeszek: 1.21,
  lodolamacz: 2.5,
  blyskotka: 2.02,
  trimaran: 1.19,
  dar: 4.86,
  gawron: 1.94,
  gazowiec: 1.92,
  'prom-morski': 2.48,
  sankcja: 2.1,
  bizmarek: 2.19,
  kontenerowiec: 2.29,
  pancernik: 2.35,
  wycieczkowiec: 2.96,
  titanik: 3.32,
  zakleszczony: 2.53,
  lotniskowiec: 2.63,
  przeprawa: 0.71,
  pychowka: 0.4,
  splaw: 0.4,
  korbowy: 0.71,
  vaporetto: 0.85,
  flisak: 1.24,
  mazurski: 1.29,
  'star-ferry': 1.46,
  wapur: 1.64,
  tamizka: 1.12,
  fiord: 1.96,
  poducha: 1.28,
  staten: 2.24,
  sniadaniecki: 2.07,
  plyta: 3.32,
  matrioszka: 2.93
}

/** Ile statek wystaje nad wodę, licząc od linii wodnej */
export const airOf = (type: StatekType): number => AIR[type.id] ?? 0.12 + type.length * (type.sail && !folds(type) ? 0.35 : 0.15)
/** Farba na dachu też się ugnie */
export const SCRAPE = 0.03

/** Ile miejsca jest między wodą a tym, co nad nią wisi; 0 = most stoi tu na dnie */
export function clearance(view: SeaView, px: number, py: number): number {
  const b = bridgeUnder(view, px, py)
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const estakada = view.spis?.nad(x, y) ?? Infinity
  if (estakada < Infinity) return estakada - WATERLINE
  const nad = view.wiadukt?.(x, y)
  if (nad) return wFilarze(view, nad.w, px, py) ? 0 : SPOD - WATERLINE
  if (!b) {
    return view.road(x, y) | view.rail(x, y) | view.tram(x, y) ? DECK - WATERLINE : Infinity
  }
  if (underLeaf(b, px, py)) return raised(b, view.now ?? 0) === 1 ? Infinity : leafOf(bridgeType(b.type), b.n).low - WATERLINE
  const type = bridgeType(b.type)
  const {at} = alongBridge(b, px, py)
  return isSolid(type, b.n, at) ? 0 : deckAt(type, b.n, clamp(at, 0, b.n - 1), DECK, DECK) - WATERLINE
}

/** Tyle sięga schylona załoga najmniejszych łodzi. Pod przęsło nikt nie wsadza głowy, skoro może ono wstać. */
const CREW: Readonly<Record<string, number>> = {
  tratwa: 0.28,
  kloda: 0.34,
  balia: 0.31,
  dlubanka: 0.29,
  kajak: 0.25,
  lodka: 0.35,
  deska: 0.35,
  optymist: 0.29,
  omega: 0.29,
  banan: 0.4,
  skuter: 0.36,
  motorowka: 0.33,
  nalesnik: 0.43
}
export const headOf = (type: StatekType): number => Math.max(airOf(type), CREW[type.id] ?? 0)

/** Burty zwężają się ku wodzie, więc tyle szerokości kadłuba naprawdę o coś zawadza */
export const BURTA = 0.9

/** Czy most musi się przed tym statkiem podnieść: leżący jest za niski, a otwarty dość szeroki */
export function needsLift(type: StatekType, b: Placed): boolean {
  if (!opens(b.type)) return false
  const {half, low} = leafOf(bridgeType(b.type), b.n)
  return headOf(type) > low - WATERLINE && type.width * BURTA <= half * 2
}

function tooTall(view: SeaView, type: StatekType, px: number, py: number): boolean {
  const room = clearance(view, px, py)
  if (room === Infinity) return false
  const b = bridgeUnder(view, px, py)
  return b && underLeaf(b, px, py) ? headOf(type) > room : room + SCRAPE < airOf(type)
}

/** Co zatrzymuje statek */
export type Rafa = 'brzeg' | 'skala' | 'mielizna' | 'most' | 'pomost' | 'lod'

function bankAt(view: SeaView, x: number, y: number): boolean {
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (!isWater(view.kind(x + dx, y + dy))) return true
  return false
}

/** Tyle pól od wody wyjedzie poduszkowiec: na plażę, a nie w głąb kraju */
export const PLAZA = 3
/** Goły, płaski ląd tuż przy wodzie, na który da się wyjechać na poduszce */
function plaza(view: SeaView, x: number, y: number): boolean {
  const kind = view.kind(x, y)
  if (kind !== Terrain.BEACH && kind !== Terrain.GRASS && kind !== Terrain.FIELD) return false
  if (view.blocked(x, y) || view.pier(x, y) || view.road(x, y) | view.rail(x, y) | view.tram(x, y) || view.wiadukt?.(x, y)) return false
  if (view.bridgeInfo(x, y)) return false
  for (let r = 1; r <= PLAZA; r++)
    for (let i = -r; i <= r; i++)
      if ([view.kind(x + i, y - r), view.kind(x + i, y + r), view.kind(x - r, y + i), view.kind(x + r, y + i)].some(isWater)) return true
  return false
}
/** Czy poduszkowiec stoi teraz na lądzie, a nie na wodzie */
export const naLadzie = (view: Pick<SeaView, 'kind'>, type: StatekType, {x, y}: Point): boolean =>
  !!type.poduszka && !isWater(view.kind(Math.floor(x), Math.floor(y)))

/**
 * `time` = null nie patrzy na lód: przycumować można i do kry, tylko nikt stąd nie odpłynie. Bez niego także poduszkowiec trzyma
 * się wody, bo tak pytają trasy i miejsca do cumowania.
 */
export function reefAt(view: SeaView, type: StatekType, px: number, py: number, time: number | null = null): Rafa | null {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  if (!inWorld(x, y)) return 'brzeg'
  const kind = view.kind(x, y)
  const water = akwenOf(kind)
  if (time === null && view.szczere?.(x, y)) return plywaNa(view, type, x, y) ? null : 'mielizna'
  const wyjedzie = type.poduszka && time !== null
  if (!water) return wyjedzie && plaza(view, x, y) ? null : isRock(kind) || kind === Terrain.HILL ? 'skala' : 'brzeg'
  // Brzeg na ekranie jest zaokrąglony i wchodzi w pola wody, więc przy lądzie decyduje to, co naprawdę jest mokre
  if (!wyjedzie && bankAt(view, x, y) && view.floor(px, py) > WATERLINE) return 'brzeg'
  if (view.blocked(x, y) || view.pier(x, y)) return 'pomost'
  if (!plywaNa(view, type, x, y)) return 'mielizna'
  if (time !== null && !poLodzie(type) && iceAt(view, px, py, time) && !view.broken(px, py)) return 'lod'
  return tooTall(view, type, px, py) ? 'most' : null
}

/** Burty i kawałek wody przed nimi */
function* around(type: StatekType, p: Pose): Generator<Point> {
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)]
  for (const [a, b] of hullOf(type))
    for (const far of [0, 0.3, 0.6]) {
      const along = a + Math.sign(a) * far
      yield {x: p.x + c * along - s * b, y: p.y + s * along + c * b}
    }
}

/** Najniższy most nad statkiem albo tuż przed nim; Infinity = samo niebo */
export function lowestAt(view: SeaView, type: StatekType, p: Pose): number {
  let low = Infinity
  for (const q of around(type, p)) low = Math.min(low, clearance(view, q.x, q.y))
  return low
}

/** Zwodzony, przed którym statek stoi i czeka, aż się podniesie */
export function liftAhead(view: SeaView, type: StatekType, p: Pose): Placed | null {
  for (const q of around(type, p)) {
    const b = bridgeUnder(view, q.x, q.y)
    if (b && needsLift(type, b)) return b
  }
  return null
}

/** Most nad statkiem albo tuż przed nim */
export function bridgeAhead(view: SeaView, type: StatekType, p: Pose): Placed | null {
  for (const q of around(type, p)) {
    const b = bridgeUnder(view, q.x, q.y)
    if (b) return b
  }
  return null
}

/** Co zatrzyma statek, jeśli popłynie dalej prosto */
export interface Przeszkoda {
  what: 'mielizna' | 'most'
  /** Pola od dziobu */
  far: number
  /** Głębokość wody albo prześwit pod mostem */
  room: number
  /** Most przed dziobem */
  most?: Placed
}

/** Sternik ma się dowiedzieć o płyciźnie i za niskim moście, zanim na nich stanie. Brzeg widać, więc o nim się nie mówi. */
export function przedDziobem(view: SeaView, type: StatekType, p: Pose & {v: number}, reach: number): Przeszkoda | null {
  const way = p.v < -0.1 ? -1 : 1
  const [c, s] = [Math.cos(p.angle) * way, Math.sin(p.angle) * way]
  for (let far = 0.25; far <= reach; far += 0.5) {
    const at = type.length / 2 + far
    const [x, y] = [p.x + c * at, p.y + s * at]
    const what = reefAt(view, type, x, y)
    if (!what) continue
    if (what === 'mielizna') return {what, far, room: glebokoscNa(view, Math.floor(x), Math.floor(y))}
    const b = what === 'most' ? view.bridgeInfo(Math.floor(x), Math.floor(y)) : undefined
    const room = b && clearance(view, x, y)
    // Zwodzony się podniesie, a filar i tak widać
    return room && !needsLift(type, b) ? {what: 'most', far, room, most: b} : null
  }
  return null
}

export const iceAt = (view: SeaView, px: number, py: number, time: number): boolean => {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const kind = view.kind(x, y)
  return (kind === Terrain.LAKE || kind === Terrain.RIVER) && frozenIn(view.biome(x, y), time)
}

/** Co ile pól może dryfować jedna góra */
const FLOE = 30
export interface Gora extends Point {
  r: number
  /** Do wyglądu, 0-1 */
  seed: number
}
/** Góry lodowe wynikają z miejsca i pory roku, więc wszyscy widzą te same i nikt ich nie zapisuje */
export function goryNear(view: SeaView, x: number, y: number, reach: number, time: number): Gora[] {
  const out: Gora[] = []
  const year = yearAt(time)
  const [x0, x1, y0, y1] = [x - reach, x + reach, y - reach, y + reach].map(v => Math.floor(v / FLOE)) as [number, number, number, number]
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      const luck = chance(cx, cy, 71)
      if (luck > 0.55) continue
      const g = {x: (cx + 0.15 + chance(cx, cy, 72) * 0.7) * FLOE, y: (cy + 0.15 + chance(cx, cy, 73) * 0.7) * FLOE}
      if (Math.abs(g.x - x) > reach || Math.abs(g.y - y) > reach) continue
      const [tx, ty] = [Math.floor(g.x), Math.floor(g.y)]
      // Zimą i w zimnych krainach jest ich pełno, a latem trafia się jedna zabłąkana
      if (luck > (yearIn(view.biome(tx, ty), year).ice > 0.5 ? 0.55 : 0.07)) continue
      if ([0, 3, -3].some(d => akwenOf(view.kind(tx + d, ty)) !== 'morze' || akwenOf(view.kind(tx, ty + d)) !== 'morze')) continue
      out.push({...g, r: 0.7 + chance(cx, cy, 74) * 0.9, seed: chance(cx, cy, 75)})
    }
  }
  return out
}

// --- Kadłub ---

const hulls = new Map<string, readonly (readonly [along: number, side: number])[]>()

/** Punkty na burtach, które sprawdzamy: dziób, rufa i co kawałek obie strony */
export function hullOf(type: StatekType): readonly (readonly [number, number])[] {
  let out = hulls.get(type.id)
  if (out) return out
  const [l, w] = [type.length / 2, type.width / 2]
  // Dziób się zwęża, więc jego rogi nie zawadzają o brzeg
  const straight = l - w
  const n = Math.max(1, Math.ceil((straight * 2) / 0.8))
  const all: [number, number][] = [
    [l, 0],
    [-l, 0]
  ]
  for (let i = 0; i <= n; i++) {
    const at = -straight + (straight * 2 * i) / n
    all.push([at, w * BURTA], [at, -w * BURTA])
  }
  hulls.set(type.id, (out = all))
  return out
}

export interface Pose {
  x: number
  y: number
  angle: number
}

/** Ile punktów kadłuba nie ma pod sobą swojej wody, o co zawadzają najpierw i którą burtą: ujemne `side` to lewa */
export function touches(
  view: SeaView,
  type: StatekType,
  p: Pose,
  time: number | null = null
): {n: number; what: Rafa | null; side: number} {
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)]
  let n = 0
  let side = 0
  let what: Rafa | null = null
  for (const [a, b] of hullOf(type)) {
    const hit = reefAt(view, type, p.x + c * a - s * b, p.y + s * a + c * b, time)
    if (!hit) continue
    n++
    side += b
    // Skała rozstrzyga o tym, czy statek przecieka, więc liczy się bardziej niż piasek obok
    if (!what || hit === 'skala') what = hit
  }
  return {n, what, side}
}

/**
 * Czy statek może przejść z jednego położenia w drugie. Kto już zawadza (ktoś postawił mu most nad masztem albo spadła
 * woda w kanale), może się wycofać, ale nie wolno mu wjechać dalej na brzeg. Kogo lód zastał na środku jeziora, ten czeka do wiosny.
 */
export function mayMove(view: SeaView, type: StatekType, from: Pose, to: Pose, time: number): boolean {
  const {n} = touches(view, type, to, time)
  if (!n) return true
  const [x, y] = [Math.floor(to.x), Math.floor(to.y)]
  if (!isWater(view.kind(x, y)) && !(type.poduszka && plaza(view, x, y))) return false
  if (stuckInIce(view, type, to, time)) return false
  return n <= touches(view, type, from, time).n
}
export const stuckInIce = (view: SeaView, type: StatekType, at: Pose, time: number): boolean =>
  !poLodzie(type) && iceAt(view, at.x, at.y, time) && !view.broken(at.x, at.y)

/** Od punktu do burty; 0 = na pokładzie */
export function farFromHull(type: StatekType, s: Pose, px: number, py: number): number {
  const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)]
  const [dx, dy] = [px - s.x, py - s.y]
  return Math.hypot(Math.max(0, Math.abs(dx * c + dy * n) - type.length / 2), Math.max(0, Math.abs(dy * c - dx * n) - type.width / 2))
}

const spines = new Map<string, readonly number[]>()
/** Koła wzdłuż osi: przy tej wielkości lepiej ślizgać się po burcie, niż haczyć rogami */
function spineOf(type: StatekType): readonly number[] {
  let out = spines.get(type.id)
  if (out) return out
  const half = Math.max(0, (type.length - type.width) / 2)
  const n = Math.max(1, Math.ceil((half * 2) / Math.max(0.3, type.width * 0.7)))
  spines.set(type.id, (out = Array.from({length: n + 1}, (_, i) => -half + (half * 2 * i) / n)))
  return out
}

/** Woda między burtami, ujemna = kadłub w kadłubie. Kierunek `nx, ny` prowadzi od `b` do `a`, a `at` to miejsce na osi `b`. */
export function hullGap(a: StatekType, pa: Pose, b: StatekType, pb: Pose): {gap: number; nx: number; ny: number; at: number} {
  const [ca, sa, cb, sb] = [Math.cos(pa.angle), Math.sin(pa.angle), Math.cos(pb.angle), Math.sin(pb.angle)]
  let [far, nx, ny, at] = [Infinity, 1, 0, 0]
  for (const m of spineOf(a))
    for (const n of spineOf(b)) {
      const dx = pa.x + ca * m - pb.x - cb * n
      const dy = pa.y + sa * m - pb.y - sb * n
      const d = Math.hypot(dx, dy)
      if (d < far) [far, nx, ny, at] = [d, d ? dx / d : 1, d ? dy / d : 0, n]
    }
  return {gap: far - (a.width + b.width) / 2, nx, ny, at}
}

/** Tak blisko burty trzeba stać albo płynąć, żeby wejść na pokład */
export const gangwayOf = (type: StatekType): number => 1.6 + type.length * 0.1

/** Dokąd sięga trap: punkty dookoła kadłuba, od burty coraz dalej. Serwer szuka tu miejsca do zejścia, a klient słowa na przycisk. */
export function* gangway(type: StatekType, {x, y, angle}: Pose): Generator<{x: number; y: number; side: boolean}> {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  for (let far = 0.35; far < gangwayOf(type) + 0.8; far += 0.5)
    for (const [u, v] of hullOf(type)) {
      const [a, b] = v ? [u, v + Math.sign(v) * far] : [u + Math.sign(u) * far, 0]
      yield {x: x + c * a - s * b, y: y + s * a + c * b, side: v !== 0}
    }
}
/** Tak blisko nabrzeża statek jest „w porcie”: goście schodzą, dźwig sięga, wąż też */
export const HARBOUR = 2.6

// --- Wiatr ---

/** Bliżej niż tyle pod wiatr żagiel tylko łopocze */
export const DEAD = 0.72
/** Kąt od linii wiatru -> jaka część prędkości */
const POLAR: readonly (readonly [number, number])[] = [
  [DEAD, 0],
  [0.95, 0.6],
  [1.35, 0.9],
  [1.8, 1],
  [2.4, 0.88],
  [Math.PI, 0.66]
]

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Kąt między dziobem a miejscem, z którego wieje: 0 = prosto pod wiatr, π = z wiatrem */
export const offWind = (heading: number, wind: Wiatr): number => Math.abs(wrap(heading - wind.angle - Math.PI))

export function polar(off: number): number {
  if (off <= DEAD) return 0
  for (let i = 1; i < POLAR.length; i++) {
    const [a, from] = POLAR[i - 1]!
    const [b, to] = POLAR[i]!
    if (off <= b) return from + ((to - from) * (off - a)) / (b - a)
  }
  return POLAR.at(-1)![1]
}

/** Od takiego naporu statek kładzie się na burtę i zwalnia zamiast przyspieszać */
export const HEEL = 0.62
/** Ile z wiatru bierze żagiel podniesiony do `up` */
export function catchOf(up: number, force: number): number {
  const load = clamp(up, 0, 1) * force
  return load <= HEEL ? (load / HEEL) ** 0.6 : Math.max(0.35, 1 - (load - HEEL) * 1.7)
}
/** Tyle żagla stawia automat: całość, a w sztormie tyle, żeby nie położyło na burtę */
export const bestSail = (force: number): number => Math.round(clamp(HEEL / Math.max(force, 0.01), 0.3, 1) * 20) / 20

export const sailSpeed = (type: StatekType, up: number, off: number, wind: Wiatr): number =>
  (type.sail ?? 0) * polar(off) * catchOf(up, wind.force)

// --- Pogoda ---

/** Na rzece fala nie ma się gdzie rozpędzić */
const FETCH: Readonly<Record<Akwen, number>> = {rzeka: 0.25, jezioro: 0.65, morze: 1}
/** Jak bardzo pogoda rusza statkiem: tratwa modli się przy tym, przy czym liniowiec podaje obiad */
const frail = (type: StatekType): number => clamp(1.3 - type.length * 0.11, 0.35, 1.2)

/** Czy któraś z tych latarni sięga światłem do tego miejsca */
export function wSwietle(latarnie: Iterable<{type: string; x: number; y: number; turn?: number}>, px: number, py: number): boolean {
  for (const b of latarnie) {
    const type = BUILDINGS.get(b.type)
    if (type?.swiatlo && farFrom(type, b, px, py) <= type.swiatlo) return true
  }
  return false
}

export interface Pogoda {
  /** Wysokość fali, 0-1 */
  waves: number
  /** Mnożnik prędkości */
  pace: number
}
export function seaAt(view: SeaView, type: StatekType, px: number, py: number, time: number): Pogoda {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const land = view.biome(x, y)
  const high = waves(land, time) * FETCH[akwenOf(view.kind(x, y)) ?? 'rzeka']
  const pogoda = (1 + (skutek('statek', land, time) - 1) * frail(type)) * (1 - high * 0.15 * frail(type))
  const slow = pogoda < 1 && view.swiatlo?.(px, py) ? 1 : pogoda
  if (naLadzie(view, type, {x: px, y: py})) return {waves: 0, pace: NA_PIASKU}
  return {waves: high, pace: slow * (!type.poduszka && iceAt(view, px, py, time) ? IN_ICE : 1)}
}

// --- Prędkość ---

/** Bez paliwa zostaje pagaj ze schowka: wolno, ale do brzegu */
export const PADDLE = 0.55
/** Kto wiosłuje w rytm, płynie o tyle szybciej */
export const RHYTHM = 1.3
/** Lodołamacz łamie, ale się nie spieszy */
const IN_ICE = 0.6
/** Po plaży poduszkowiec sunie ostrożnie, żeby nie rozpędzić się w krzaki */
const NA_PIASKU = 0.45

/** Statek bez silnika idzie na wiosłach */
export const rows = (type: StatekType): boolean => !type.fuel
export const breaksIce = (type: StatekType): boolean => type.id.startsWith('lodolam')
/** Lodołamacz lód kruszy, a poduszkowiec sunie po wierzchu */
const poLodzie = (type: StatekType): boolean => breaksIce(type) || !!type.poduszka
/** Dumny, wielki i niezatapialny */
export const unsinkable = (type: StatekType): boolean => type.id.startsWith('titani') || type.id.startsWith('tytani')

const engine = (type: StatekType, empty: boolean): number => (type.fuel && empty ? Math.min(PADDLE, type.speed) : type.speed)

/** Najszybciej, jak ten statek popłynie tym kursem przy takiej pogodzie */
export const topAt = (type: StatekType, up: number, off: number, wind: Wiatr, empty: boolean, pace: number): number =>
  (engine(type, empty) * (rows(type) ? RHYTHM : 1) + sailSpeed(type, up, off, wind)) * pace

// --- Prowadzenie ---

export interface Kadlub extends Pose {
  /** Wzdłuż dziobu; ujemna = wstecz */
  v: number
  /** Dryf w prawo */
  side: number
  /** Jak szybko się obraca, rad/s */
  turn: number
}

export interface Ster {
  /** -1..1, wstecz i naprzód */
  gas: number
  /** -1 w lewo, 1 w prawo */
  wheel: number
}

export interface Warunki {
  wind: Wiatr
  /** Ile żagla stoi, 0-1 */
  sail: number
  empty: boolean
  /** Mnożnik prędkości z `seaAt` */
  pace: number
  time: number
  /** Siła pociągnięcia wiosłem w tej chwili; średnio 1 */
  stroke: number
}

export interface Fala {
  moved: number
  /** Z jaką prędkością kadłub w coś uderzył; 0 = w nic */
  hit: number
  what: Rafa | null
}

/** Jak wolno wielki statek nabiera pędu i jak wolno go traci */
export const heavy = (type: StatekType): number => 0.65 + type.length * 0.42
/** Rad/s przy pełnym sterze i pełnej prędkości */
export const agility = (type: StatekType): number => 1.95 / (0.75 + type.length * 0.42)

const ease = (dt: number, seconds: number): number => 1 - Math.exp(-dt / seconds)

/** Pól na sekundę */
const FENDERS = 0.6
const SLIDES = [0.4, -0.4, 0.8, -0.8, 1.2, -1.2] as const

/** Jedna klatka żeglugi; zmienia `r` */
export function sail(r: Kadlub, h: Ster, type: StatekType, view: SeaView, w: Warunki, dt: number): Fala {
  const off = offWind(r.angle, w.wind)
  const power = engine(type, w.empty)
  const goal = ((h.gas > 0 ? h.gas * w.stroke : h.gas * 0.45) * power + (h.gas < 0 ? 0 : sailSpeed(type, w.sail, off, w.wind))) * w.pace
  // Rozpędza silnik, a zatrzymuje dopiero opór wody, chyba że ktoś da wstecz
  const slow = heavy(type) * (Math.abs(goal) > Math.abs(r.v) || h.gas < 0 ? 1 : 1.9)
  r.v += (goal - r.v) * ease(dt, slow)

  // Ster działa dopiero w ruchu; na postoju obracają wiosła albo ster strumieniowy
  const flow = clamp(Math.abs(r.v) / Math.max(0.6, type.speed * 0.5), 0.36, 1)
  const turn = h.wheel * agility(type) * flow * (r.v < -0.05 ? -1 : 1)
  r.turn += (turn - r.turn) * ease(dt, 0.16 + type.length * 0.085)

  const by = r.turn * dt
  // Pęd zostaje tam, gdzie był, a woda dopiero po chwili ustawia go za dziobem
  const [c, s] = [Math.cos(by), Math.sin(by)]
  ;[r.v, r.side] = [r.v * c + r.side * s, r.side * c - r.v * s]
  const push = Math.sin(w.wind.angle - r.angle) * w.wind.force * (0.12 + (type.sail ? w.sail * 0.42 : 0))
  r.side += push * (dt / (0.5 + type.length * 0.2))
  r.side *= Math.exp((-dt * 2.7) / (0.7 + type.length * 0.17))

  const from = {x: r.x, y: r.y, angle: r.angle}
  const [fx, fy] = [Math.cos(r.angle), Math.sin(r.angle)]
  const dx = (fx * r.v - fy * r.side) * dt
  const dy = (fy * r.v + fx * r.side) * dt
  const out: Fala = {moved: 0, hit: 0, what: null}
  const go = (x: number, y: number, angle: number): boolean => {
    if (!mayMove(view, type, from, {x, y, angle}, w.time)) return false
    r.x = x
    r.y = y
    r.angle = angle
    return true
  }
  const next = r.angle + by
  if (!go(r.x + dx, r.y + dy, next)) {
    const {what, side} = touches(view, type, {x: r.x + dx, y: r.y + dy, angle: next}, w.time)
    out.what = what
    // Przy samym nabrzeżu statek obraca się na dziobie albo na rufie, inaczej długi nigdy by nie odbił od brzegu
    const swing = (Math.abs(by) * type.length) / 2
    const pivot = (k: number): boolean => go(r.x + dx - fy * swing * k, r.y + dy + fx * swing * k, next)
    if (swing && (pivot(1) || pivot(-1))) out.what = null
    else if (go(r.x + dx, r.y + dy, r.angle)) r.turn *= -0.2
    else {
      const speed = Math.hypot(r.v, r.side)
      // Kadłub ześlizguje się wzdłuż przeszkody, jakkolwiek by leżała
      const slid = SLIDES.find(a =>
        go(r.x + (dx * Math.cos(a) - dy * Math.sin(a)) * Math.cos(a), r.y + (dx * Math.sin(a) + dy * Math.cos(a)) * Math.cos(a), r.angle)
      )
      const part = slid === undefined ? 0 : Math.cos(slid)
      // O nabrzeże statek się ociera, a dziobem odbija
      out.hit = speed * (1 - part)
      if (part > 0.4) r.v *= Math.exp(-dt * 1.6)
      else {
        r.v *= -0.25
        // Kto napiera na brzeg, tego odbijacze powoli zsuwają bokiem na wodę, więc nikt nie utknie na dobre
        const off = h.gas && Math.sign(-side || h.wheel || 1) * FENDERS * dt
        if (!go(r.x - fy * off, r.y + fx * off, next)) go(r.x - fy * off, r.y + fx * off, r.angle)
      }
      r.side *= 0.3
    }
  }
  out.moved = Math.hypot(r.x - from.x, r.y - from.y)
  return out
}

// --- Paliwo ---

/** Większy statek pali więcej na to samo pole */
export const burnOf = (type: StatekType, moved: number, v: number): number =>
  type.fuel ? (moved / (type.range ?? 1000)) * (0.7 + clamp(Math.abs(v) / type.speed, 0, 1) ** 2 * 0.6) : 0
export const refuelCost = (type: StatekType, part: number, margin = 0): number =>
  type.fuel ? (type.range ?? 1000) * FUELS[type.fuel].per * (0.8 + type.length * 0.35) * part * (1 + margin) : 0

// --- Stocznie i nabrzeża ---

export const NAME_LENGTH = 24

/** Stoją na lądzie, ale statki przy nich pracują */
const TERMINALS: ReadonlySet<string> = new Set(['dworzec-promowy', 'terminal-kontenerowy'])

export const isYard = (building: string): boolean => statkiIn(building).length > 0
export const isQuay = (building: string): boolean => !!BUILDINGS.get(building)?.onWater || TERMINALS.has(building)
export const isPort = (building: string): boolean => isYard(building) || isQuay(building)

export const resaleOf = (type: StatekType): number => Math.round(type.price * 0.5)
/** Nic kupionego nie przepada: wrak stoi w stoczni, dopóki ktoś nie zapłaci za łatanie */
export const repairOf = (type: StatekType): number => Math.round(clamp(type.price * 0.06, 40, 60_000))
/** Tyle trwa godne tonięcie, z bisem orkiestry */
export const SINK_MS = 26_000

// --- Przewóz ---

/** Ile laweta liczy sobie za rozmiar: ponton to przyczepka, a liniowiec to cały konwój */
const bulk = (type: StatekType): number => 0.5 + type.length * type.width * 0.42
/** Tyle samo wiezie pociąg po własnych torach */
export const RAIL_PRICE = 0.2
export const RAIL_TIME = 0.5
/** Tak blisko portu musi stać własna stacja */
export const RAIL_REACH = 16

export const haulPrice = (type: StatekType, far: number, rail = false): number =>
  Math.round((30 + far * 0.4) * bulk(type) * (rail ? RAIL_PRICE : 1))
export const haulMs = (type: StatekType, far: number, rail = false): number =>
  Math.round(clamp(20 + far * 0.22 * (1 + type.length * 0.06), 20, 480) * (rail ? RAIL_TIME : 1)) * 1000

// --- Zarobek na wodzie ---

/** Jak wygodnie się płynie: tratwą taniej, jachtem drożej */
const COMFORT: Readonly<Record<StatekGroup, number>> = {
  drewno: 0.75,
  zagiel: 1.15,
  motor: 0.95,
  jacht: 1.7,
  praca: 0.7,
  pasazer: 1.25,
  wojenny: 1,
  mem: 1.4
}
/** Bliżej nikt nie zapłaci, bo widać już drugi brzeg */
export const SHORT_TRIP = 14
/** Mieszkańcy dopłacają tam, gdzie nie ma mostu */
export const FERRY = 1.4
export const tripFare = (type: StatekType, far: number, ferry = false): number =>
  Math.round(fare(far, COMFORT[type.group] * (ferry ? FERRY : 1)))
/** Za sternika nikt nie płaci */
export const guestRoom = (type: StatekType): number => Math.max(0, type.seats - 1)
/** Dźwig, celnik i mewa też chcą swoje, więc towar z ładowni jest wart trochę mniej niż z wagonu */
export const PORT_CUT = 0.8

// --- Salwa ---

export const SALVO_MS = 2200
export const SALVO_REACH = 9
export const armed = (type: StatekType): boolean => type.group === 'wojenny'
