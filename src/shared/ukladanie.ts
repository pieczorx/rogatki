import type {BridgeType} from './catalog/mosty.ts'
import {carMask, footAt, type RoadView, roadType, scina, scinaZ, wlasciciel} from './drogi.ts'
import {
  bit,
  countDirs,
  type Dir,
  DIRS,
  dirsOf,
  dirTo,
  DX,
  DY,
  hasDir,
  isDiagonal,
  opposite,
  type Point,
  SIDES,
  SKOSY,
  tileKey,
  turn,
  turnBetween
} from './geo.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {
  czytaj,
  ksztaltZalomu,
  type PasyView,
  type Plyta,
  type Przeciecie,
  type Przekroj,
  przekroj,
  ramiona,
  szeroki,
  type Zapis,
  zapisz
} from './pasy.ts'
import {czemuNiePrzetnie} from './naTorach.ts'
import {bridgeTakes, drillCost, isCrossing, roadMeetsRail, TRACK_ERRORS} from './rail.ts'
import {
  cenaWezla,
  nadPolami,
  NAD_TOREM,
  naOsiRonda,
  naWiadukcie,
  plytaWezla,
  pokladWiaduktu,
  polaWezla,
  type SpisWezlow,
  szkicNaMapie,
  typWezla,
  type Wezel,
  WEZLY,
  wyspaRonda
} from './wezly.ts'
import {MYTO} from './myto.ts'
import {szerokaRura, waski} from './tunele.ts'
import {odOsi} from './pierwszenstwo.ts'
import {podzielTrase} from './naWiadukcie.ts'
import {ciasnoPod, dol, os, polaWiaduktu, type Wiadukt} from './wiadukty.ts'
import {bladSkosu, ROG_ZAJETY, type SkosView} from './skosy.ts'
import {type PoleTasmy, TASMA_TU, tasmaZawadza} from './poleTasmy.ts'
import {krokSkosu, type Ksztalt, polaSkosu, rogZalomu, rzedy, srodekSkosu, zaZalomem} from './ukos.ts'
import {isBuildable, isRock, isWater, type Terrain} from './worldgen.ts'
import {gruntPodPrzeslem, moze} from './ziemia.ts'

// Co zmieni się na mapie po poprowadzeniu albo zerwaniu drogi. Ten sam rachunek robi klient, żeby pokazać podgląd i cenę,
// i serwer, żeby naprawdę zbudować.

export interface UkladView extends RoadView, PasyView {
  blocked(x: number, y: number): boolean
  bridge(x: number, y: number): {type: BridgeType; dir: Dir; owner: number} | undefined
  readonly spis: SpisWezlow
  readonly gen: {height(x: number, y: number): number}
  tasma?(x: number, y: number): PoleTasmy | undefined
}

export interface Zmiana extends Point {
  road: number
  pasy: number
  surface: number
}

export interface PlanDrogi {
  error: Msg | null
  /** Pola, na których plan się wykłada */
  zle: Point[]
  zmiany: Zmiana[]
  /** Pola, które przestaną być drogą */
  znika: Point[]
  /** Wszystkie pola pod drogą z tego planu: za ich ziemię trzeba zapłacić */
  pola: Point[]
  cost: number
  nowych: number
  /** Nowe przejazdy przez tory */
  przejazdy: Point[]
  /** Ile nowych pól trzeba przebić przez skałę */
  tunele: number
  /** Woda bez mostu, na której trasa utknęła, i kierunek przeprawy */
  mokro: {at: Point; dir: Dir} | null
  /** Jezdnie i chodniki, które staną na wiaduktach; z numerem te, które tylko dostają lepszą nawierzchnię */
  poklady: Wezel[]
  /** Końce wiaduktów, które po tej robocie nie połączą się z drogą tuż przed nimi */
  urwane: Urwany[]
}

/** Koniec wiaduktu, który styka się z drogą, ale się z nią nie połączy */
export interface Urwany {
  /** Ostatnie pole rampy i strona, po której leży droga */
  koniec: Point
  d: Dir
  /** Pole drogi, o które poszło */
  at: Point
  text: Msg
}

/** Mapa z naniesionymi zmianami: czyta się ją tak samo jak świat */
export class Arkusz implements PasyView, SkosView {
  readonly base: UkladView
  readonly #now = new Map<number, Zmiana>()
  /** Jezdnie na wiaduktach, które dopiero powstaną, i pola, na których leżą ich rampy */
  readonly poklady: Wezel[] = []
  readonly #podPokladem = new Set<number>()
  readonly #urwane: Urwany[] = []

  constructor(base: UkladView) {
    this.base = base
  }

  #put(x: number, y: number): Zmiana {
    const key = tileKey(x, y)
    let z = this.#now.get(key)
    if (!z) {
      z = {x, y, road: this.base.road(x, y), pasy: this.base.pasy(x, y), surface: this.base.surface(x, y)}
      this.#now.set(key, z)
    }
    return z
  }

  road(x: number, y: number): number {
    return this.#now.get(tileKey(x, y))?.road ?? this.base.road(x, y)
  }
  pasy(x: number, y: number): number {
    return this.#now.get(tileKey(x, y))?.pasy ?? this.base.pasy(x, y)
  }
  surface(x: number, y: number): number {
    return this.#now.get(tileKey(x, y))?.surface ?? this.base.surface(x, y)
  }
  kind(x: number, y: number): Terrain {
    return this.base.kind(x, y)
  }
  parcel(plot: number): {owner: number} | undefined {
    return this.base.parcel(plot)
  }
  zgoda(owner: number, who: number): boolean {
    return this.base.zgoda?.(owner, who) === true
  }
  bridge(x: number, y: number): {type: BridgeType; dir: Dir; owner: number} | undefined {
    return this.base.bridge(x, y)
  }
  blocked(x: number, y: number): boolean {
    return this.base.blocked(x, y)
  }
  rail(x: number, y: number): number {
    return this.base.rail(x, y)
  }
  tram(x: number, y: number): number {
    return this.base.tram(x, y)
  }
  people(x: number, y: number): number {
    return this.base.people(x, y)
  }
  wezly(x: number, y: number): readonly Plyta[] {
    const nowe = this.poklady.filter(w => inWezel(w, x, y))
    return nowe.length ? nowe.map(w => plytaWezla(this, w)) : (this.base.wezly?.(x, y) ?? [])
  }

  /** Czy pole to rampa wiaduktu, po którym prowadzi się w tym planie drogę */
  podPokladem(x: number, y: number): boolean {
    return this.#podPokladem.has(tileKey(x, y))
  }

  /** Kładzie jezdnię albo chodnik na całym wiadukcie i podłącza je do drogi, która już do niego dochodzi */
  naWiadukt(w: Wiadukt, kind: number): void {
    const stary = this.base.spis.ziemia(w.x, w.y)
    if (stary && roadType(kind).grip <= roadType(stary.kind).grip) return
    const poklad = pokladWiaduktu(w, kind, stary?.id)
    this.poklady.push(poklad)
    const rampy = polaWezla(poklad)
    for (const q of rampy) this.#podPokladem.add(tileKey(q.x, q.y))
    for (const {x, y} of rampy) {
      const obok = SIDES.filter(d => this.podPokladem(x + DX[d], y + DY[d]) && (d & 3) === (w.dir & 3))
      const road = this.road(x, y) | obok.reduce<number>((sum, d) => sum | bit(d), 0)
      this.set(x, y, {road, pasy: zapisz({rola: 'wezel'}), surface: kind})
    }
    const pieszo = roadType(kind).foot === true
    for (const {d, x, y} of szkicNaMapie(poklad).porty) this.podlaczKoniec({x: x + poklad.x, y: y + poklad.y}, d, pieszo)
  }

  /** Łączy koniec wiaduktu z drogą, która leży tuż przed nim. Gdy się nie da, zapamiętuje dlaczego. */
  podlaczKoniec(koniec: Point, d: Dir, pieszo: boolean): void {
    const at = {x: koniec.x + DX[d], y: koniec.y + DY[d]}
    if (!this.road(at.x, at.y)) return
    const przed = Array.from(this.#now.values(), z => ({...z}))
    try {
      podlacz(this, koniec, d, pieszo)
      const rail = dol(this.base.wiadukt?.(at.x, at.y), 'rail', this.rail(at.x, at.y))
      if (rail && !roadMeetsRail(this.base, at.x, at.y, rail, this.road(at.x, at.y))) throw new Zgrzyt(NA_TORZE, [at])
    } catch (error) {
      if (!(error instanceof Zgrzyt)) throw error
      this.#now.clear()
      for (const z of przed) this.#now.set(tileKey(z.x, z.y), z)
      this.#urwane.push({koniec, d, at, text: error.text})
    }
  }

  /** Końce wiaduktów, których nie podłączyło też nic, co doszło później */
  urwane(): Urwany[] {
    return this.#urwane.filter(({koniec: {x, y}, d}) => !hasDir(this.road(x, y), d))
  }

  porty(x: number, y: number, d: Dir): readonly Przeciecie[] {
    return this.base.porty?.(x, y, d) ?? []
  }

  set(x: number, y: number, what: Partial<Omit<Zmiana, 'x' | 'y'>>): void {
    Object.assign(this.#put(x, y), what)
  }

  lacz(x: number, y: number, d: Dir): void {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    this.set(x, y, {road: this.road(x, y) | bit(d)})
    this.set(nx, ny, {road: this.road(nx, ny) | bit(opposite(d))})
  }

  /** Zdejmuje drogę z pola i odczepia sąsiadów */
  zdejmij(x: number, y: number): void {
    for (const d of dirsOf(this.road(x, y))) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      if (hasDir(this.road(nx, ny), opposite(d))) this.set(nx, ny, {road: this.road(nx, ny) & ~bit(opposite(d))})
    }
    this.set(x, y, {road: 0, pasy: 0, surface: 0})
  }

  zmiany(): Zmiana[] {
    return [...this.#now.values()].filter(
      z =>
        z.road !== this.base.road(z.x, z.y) ||
        z.pasy !== this.base.pasy(z.x, z.y) ||
        (z.road !== 0 && z.surface !== this.base.surface(z.x, z.y))
    )
  }

  ruszone(): Iterable<Zmiana> {
    return this.#now.values()
  }
}

interface Pole2 {
  x: number
  y: number
  w: number
  h: number
}
const pola = ({x, y, w, h}: Pole2): Point[] => Array.from({length: w * h}, (_, i) => ({x: x + (i % w), y: y + Math.floor(i / w)}))
const razem = (a: Pole2, b: Pole2): Pole2 => {
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)]
  return {x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y}
}
const zawiera = (a: Pole2, b: Pole2): boolean => a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h

/** Prostokąt, w którym mieści się kawałek drogi: plaster, łuk albo skrzyżowanie. Pola skosu i załamania podaje `naUkos`. */
export function kawalek(v: Pick<PasyView, 'pasy'>, x: number, y: number): Pole2 {
  const z = czytaj(v.pasy(x, y))
  if (!z || z.rola === 'wezel') return {x, y, w: 1, h: 1}
  if (z.rola === 'skrzyzowanie') return {x: x - z.dx, y: y - z.dy, w: z.w, h: z.h}
  if (z.rola === 'luk') return {x: x - z.dx, y: y - z.dy, w: z.przekroj.wide + z.przekroj.luk, h: z.przekroj.wide + z.przekroj.luk}
  if (z.rola === 'zalom') {
    const {w, h} = ksztaltZalomu(z.przekroj, z.dir, z.prawo)
    return {x: x - z.dx, y: y - z.dy, w, h}
  }
  if (z.rola === 'skos') return prostokat(polaSkosu(srodekSkosu(x, y, z.dir, z.kol - rzedy(z.przekroj.wide)), z.dir, z.przekroj.wide))
  const r = turn(z.dir, 2)
  const a = {x: x - DX[r] * z.kol, y: y - DY[r] * z.kol, w: 1, h: 1}
  return razem(a, {...a, x: a.x + DX[r] * (z.przekroj.wide - 1), y: a.y + DY[r] * (z.przekroj.wide - 1)})
}

const naWezle = (v: Pick<PasyView, 'pasy'>, x: number, y: number): boolean => czytaj(v.pasy(x, y))?.rola === 'wezel'
/** Czy pole węzła to rampa wiaduktu: na niego wchodzi się też pieszo */
const poWiadukcie = (a: Arkusz, {x, y}: Point): boolean => a.podPokladem(x, y) || a.base.spis.na(x, y).some(naWiadukcie)

type NaUkos = Extract<Zapis, {rola: 'skos' | 'zalom'}>
/** Szeroka droga na skos albo jej załamanie: do niej nic nie dochodzi z boku */
const naUkos = (z: Zapis | null): z is NaUkos => z?.rola === 'skos' || z?.rola === 'zalom'

/** Czy rondo albo węzeł przyjmie na tym polu drogę ze strony `d` */
export const wPorcie = (v: Pick<PasyView, 'wezly'>, x: number, y: number, d: Dir): boolean =>
  (v.wezly?.(x, y) ?? []).some(w =>
    w.porty?.some(p => {
      const along = p.d === 0 || p.d === 4 ? x - p.x : y - p.y
      return p.d === d && along >= 0 && along < p.wide && (p.d === 0 || p.d === 4 ? y === p.y : x === p.x)
    })
  )

/** Szersza od wjazdu zwęża się przed nim sama, ale przesunięta w bok nie trafi pasami */
const trafia = (k0: number, k1: number, from: number, to: number): boolean => (k0 >= from && k1 <= to) || (k0 <= from && k1 >= to)

const STRONY: Readonly<Record<number, Msg>> = {0: 'na północ', 2: 'na wschód', 4: 'na południe', 6: 'na zachód'}
/** O ile pól i dokąd przesunąć */
const oTyle = (n: number, d: Dir): Record<string, number | Msg> => ({n, strona: STRONY[d]!})

/** Koniec szerokiej drogi stoi przed rondem albo węzłem: czy trafia we wjazd, a jeśli nie, to o ile go mija */
function przedPortem(v: Pick<PasyView, 'wezly'>, tiles: readonly Point[], d: Dir): {n: number; d: Dir} | 'trafia' | null {
  const along = d === 0 || d === 4
  const at = tiles.map(q => (along ? q.x : q.y))
  const [k0, k1] = [Math.min(...at), Math.max(...at) + 1]
  let best: number | null = null
  for (const w of new Set(tiles.flatMap(q => v.wezly?.(q.x, q.y) ?? [])))
    for (const p of w.porty ?? []) {
      if (p.d !== opposite(d) || (along ? p.y !== tiles[0]!.y : p.x !== tiles[0]!.x)) continue
      const from = along ? p.x : p.y
      if (trafia(k0, k1, from, from + p.wide)) return 'trafia'
      for (let by = -8; by <= 8; by++)
        if (trafia(k0 + by, k1 + by, from, from + p.wide) && (best === null || Math.abs(by) < Math.abs(best))) best = by
    }
  return best === null ? null : {n: Math.abs(best), d: along ? (best > 0 ? 2 : 6) : best > 0 ? 4 : 0}
}

/** Łączniki z chodnikami: dla aut ich nie ma, ale przebudowa jezdni nie może ich pogubić */
const zChodnika = (a: Arkusz, x: number, y: number): number => a.road(x, y) & 0b01010101 & ~carMask(a, x, y)

const ZA_WIELKIE = 'Z tego wyszłoby za wielkie skrzyżowanie. Zostaw więcej miejsca.'
const NA_LUKU = 'Tu jest łuk szerokiej drogi. Najpierw trzeba go zburzyć.'
const NA_SKOSIE = 'Z szeroką drogą łączysz się tylko tam, gdzie biegnie prosto, a tu idzie na skos.'
const NA_WEZLE = 'Tu jest rondo albo węzeł. Droga podłącza się do niego z boku.'

const MIJA_WJAZD = 'Ta droga mija wjazd. Poprowadź ją {n} {n|pole|pola|pól} dalej {strona}.'
const NIE_PIESZO = 'Przez węzeł nikt nie przejdzie na piechotę. Chodnik musi go obejść.'
const NA_BRAMKACH = 'Tu stoją bramki. Zburz je, a droga pod nimi zostanie.'

/** Błąd planu: zdanie i pola, których dotyczy */
class Zgrzyt extends Error {
  readonly text: Msg
  readonly at: Point[]
  constructor(text: Msg, at: Point[]) {
    super('plan')
    this.text = text
    this.at = at
  }
}

/** Robi z prostokąta skrzyżowanie. Wciąga to, co by przeciął: całe plastry i sąsiednie skrzyżowania. */
function skrzyzuj(a: Arkusz, start: Pole2): void {
  let rect = start
  for (let again = true; again;) {
    again = false
    const grow = (other: Pole2): void => {
      if (zawiera(rect, other)) return
      rect = razem(rect, other)
      again = true
    }
    if (rect.w > 8 || rect.h > 8) throw new Zgrzyt(ZA_WIELKIE, [start])
    for (const q of pola(rect)) {
      const z = czytaj(a.pasy(q.x, q.y))
      if (z?.rola === 'luk') throw new Zgrzyt(NA_LUKU, [q])
      if (naUkos(z)) throw new Zgrzyt(NA_SKOSIE, [q])
      if (z?.rola === 'wezel') throw new Zgrzyt(NA_WEZLE, [q])
      if (szeroki(z)) grow(kawalek(a, q.x, q.y))
      if (again) break
      for (const d of SIDES) {
        const [nx, ny] = [q.x + DX[d], q.y + DY[d]]
        if (hasDir(a.road(nx, ny), opposite(d)) && czytaj(a.pasy(nx, ny))?.rola === 'skrzyzowanie') grow(kawalek(a, nx, ny))
      }
      if (again) break
    }
  }
  const {x, y, w, h} = rect
  for (const q of pola(rect)) {
    let road = 0
    for (const d of SIDES) {
      const [nx, ny] = [q.x + DX[d], q.y + DY[d]]
      const inside = nx >= x && ny >= y && nx < x + w && ny < y + h
      if (inside || hasDir(a.road(nx, ny), opposite(d))) road |= bit(d)
    }
    a.set(q.x, q.y, {road, pasy: w * h === 1 ? 0 : zapisz({rola: 'skrzyzowanie', dx: q.x - x, dy: q.y - y, w, h})})
  }
}

/** Skrzyżowanie, od którego odpadły boczne drogi, znów jest zwykłym kawałkiem drogi */
function wyprostuj(a: Arkusz, rect: Pole2): void {
  const list = ramiona(a, rect.x, rect.y, rect.w, rect.h)
  const [p, q] = list
  if (!p || list.length > 2 || !p.przekroj || p.przekroj.wide < 2 || (q && (q.d !== opposite(p.d) || q.przekroj !== p.przekroj))) return
  const along = p.d === 0 || p.d === 4
  if ((along ? rect.w : rect.h) !== p.przekroj.wide) return
  const row = (t: Point, d: Dir): Point =>
    along ? {x: t.x, y: d === 0 ? rect.y - 1 : rect.y + rect.h} : {x: d === 6 ? rect.x - 1 : rect.x + rect.w, y: t.y}
  const codes = pola(rect).map(t => {
    const [m, n] = [row(t, p.d), row(t, opposite(p.d))]
    const code = a.pasy(m.x, m.y)
    return czytaj(code)?.rola === 'prosta' && (!q || a.pasy(n.x, n.y) === code) ? code : 0
  })
  if (codes.includes(0)) return
  pola(rect).forEach((t, i) => {
    const axis = along ? 0b00010001 : 0b01000100
    a.set(t.x, t.y, {road: a.road(t.x, t.y) & (axis | zChodnika(a, t.x, t.y)), pasy: codes[i]!})
  })
}

/** Pas jednokierunkowy zawsze gdzieś prowadzi, a skrzyżowanie nie ma własnego przekroju */
function uporzadkuj(a: Arkusz): void {
  for (const q of a.ruszone()) {
    const z = czytaj(q.pasy)
    if (z?.rola !== 'prosta' || z.przekroj.wide > 1) continue
    const dirs = dirsOf(carMask(a, q.x, q.y))
    if (dirs.length > 2 || !dirs.length) q.pasy = 0
    else if (!dirs.includes(z.dir))
      q.pasy = zapisz({...z, dir: dirs.length === 1 ? opposite(dirs[0]!) : (dirs.find(d => d !== opposite(z.dir)) ?? dirs[0]!)})
  }
}

const tamiz = (path: readonly Point[]): Dir[] =>
  path.slice(1).map((b, i) => {
    const d = dirTo(path[i]!.x, path[i]!.y, b.x, b.y)
    if (d === null) throw new Zgrzyt('Droga nie może przeskakiwać pól', [b])
    return d
  })

const DO_SZEROKIEJ = 'Do szerokiej drogi dochodzi się na wprost, a nie na skos'
const ZA_CIASNO = 'Za ciasno na zakręt szerokiej drogi. Zostaw przed nim i za nim po {n} {n|pole|pola|pól}.'
const SKOS_W_SKOS = 'Szeroka droga nie skręca ze skosu od razu w skos. Zostaw między nimi {n} {n|pole|pola|pól} prosto.'
const CALY_SKOS = 'Na skosie droga nie zmienia szerokości. Poprowadź nową przez cały skos, aż tam, gdzie biegnie prosto.'

/** Po tym poznaje się, że dwa pola leżą na tym samym skosie: przekrój, kierunek i linia, po której biegnie oś */
const linia = (z: Extract<Zapis, {rola: 'skos'}>, x: number, y: number): string => {
  const c = srodekSkosu(x, y, z.dir, z.kol - rzedy(z.przekroj.wide))
  return `${z.przekroj.id} ${z.dir} ${c.x * DY[z.dir] - c.y * DX[z.dir]}`
}

/** Czy oba pola należą do tej samej szerokiej drogi idącej na skos */
function tenSamSkos(a: Pick<PasyView, 'pasy'>, p: Point, q: Point): boolean {
  const [z, z2] = [czytaj(a.pasy(p.x, p.y)), czytaj(a.pasy(q.x, q.y))]
  if (!naUkos(z) || !naUkos(z2) || z.przekroj !== z2.przekroj) return false
  return z.rola !== 'skos' || z2.rola !== 'skos' || linia(z, p.x, p.y) === linia(z2, q.x, q.y)
}

/** Czy skosy mają się gdzie zmieścić. Pyta tylko o to, co zmienia ten plan, bo stare drogi już swoje miejsce mają. */
function sprawdzSkosy(a: Arkusz, me: number): void {
  for (const {x, y, road} of a.ruszone())
    for (const d of dirsOf(road & ~a.base.road(x, y) & SKOSY)) {
      const zle = bladSkosu(a, x, y, d, me, q => tenSamSkos(a, {x, y}, q))
      if (zle) throw new Zgrzyt(zle.text, [zle.at])
    }
  for (const {x, y, road} of a.ruszone())
    if (road && !a.base.road(x, y) && SIDES.some(d => scinaZ(a, x, y, d) && !tenSamSkos(a, {x, y}, {x: x + DX[d], y: y + DY[d]})))
      throw new Zgrzyt(ROG_ZAJETY, [{x, y}])
}

// --- Wjazdy ---

const SZEROKI_WJAZD = 'Ten wjazd jest szeroki. Doprowadź do niego równie szeroką drogę na wprost.'
const NA_TORZE = 'Skrzyżowanie nie może leżeć na torze'

/**
 * Podłącza wjazd na wiadukt albo węzeł, który kończy się na polu `q`, do drogi leżącej przed nim po stronie `d`. Zwykła
 * dochodzi zawsze, szeroka na wprost schodzi się klinem, a tam, gdzie biegnie w poprzek, robi się skrzyżowanie.
 */
function podlacz(a: Arkusz, q: Point, d: Dir, pieszo: boolean): void {
  const n = {x: q.x + DX[d], y: q.y + DY[d]}
  const z = czytaj(a.pasy(n.x, n.y))
  if (z?.rola === 'luk') throw new Zgrzyt(NA_LUKU, [n])
  if (naUkos(z)) throw new Zgrzyt(NA_SKOSIE, [n])
  if (z?.rola === 'wezel' && !wPorcie(a, n.x, n.y, opposite(d))) throw new Zgrzyt(NA_WEZLE, [n])
  if (!szeroki(z) || z.rola === 'wezel' || pieszo) return a.lacz(q.x, q.y, d)
  const caly = kawalek(a, n.x, n.y)
  const wjazd = pola(caly).map(t => ({x: t.x - DX[d], y: t.y - DY[d]}))
  if (z.rola === 'prosta' && (z.dir & 3) === (d & 3)) {
    const port = przedPortem(a, wjazd, opposite(d))
    if (port !== 'trafia' && port) throw new Zgrzyt(msg(MIJA_WJAZD, oTyle(port.n, port.d)), pola(caly))
    for (const t of wjazd) if (wPorcie(a, t.x, t.y, d)) a.lacz(t.x, t.y, d)
    return
  }
  if (wjazd.filter(t => wPorcie(a, t.x, t.y, d)).length > 1) throw new Zgrzyt(SZEROKI_WJAZD, [q])
  const naTorze = pola(caly).find(t => a.rail(t.x, t.y))
  if (naTorze) throw new Zgrzyt(NA_TORZE, [naTorze])
  a.lacz(q.x, q.y, d)
  skrzyzuj(a, caly)
}

/** Droga, która kładzie się w poprzek tuż przed końcem wiaduktu, też ma się z nim połączyć, bo innego wyjazdu tam nie ma */
function koncePrzyDrodze(a: Arkusz): void {
  const konce: {q: Point; d: Dir; pieszo: boolean}[] = []
  for (const {x, y, road} of a.ruszone())
    for (const d of road && !a.podPokladem(x, y) ? SIDES : []) {
      const q = {x: x + DX[d], y: y + DY[d]}
      const w = a.base.spis.ziemia(q.x, q.y)
      const tu = opposite(d)
      if (w && naWiadukcie(w) && wPorcie(a, q.x, q.y, tu) && !hasDir(a.road(q.x, q.y), tu))
        konce.push({q, d: tu, pieszo: roadType(w.kind).foot === true})
    }
  for (const {q, d, pieszo} of konce) a.podlaczKoniec(q, d, pieszo)
}

/** Ile pasów w każdą stronę; zwykła droga ma po jednym */
const pasow = (z: Zapis | null): [number, number] => {
  if (z?.rola !== 'prosta') return [1, 1]
  const there = z.przekroj.pasy.filter(k => k.way === 1).length
  return [there, z.przekroj.pasy.length - there]
}

// --- Droga na jedno pole ---

function waska(a: Arkusz, all: readonly Point[], p: Przekroj | null, me: number, pieszo: boolean): void {
  // Końcówki na węźle to tylko wskazanie portu
  const [from, to] = [all.findIndex(q => !naWezle(a, q.x, q.y)), all.findLastIndex(q => !naWezle(a, q.x, q.y))]
  if (from < 0) throw new Zgrzyt(NA_WEZLE, [all[0]!])
  const path = all.slice(Math.max(0, from - 1), to + 2)
  const dirs = tamiz(path)
  const krzyze: Pole2[] = []
  for (const [i, d] of dirs.entries()) {
    const [q, n] = [path[i]!, path[i + 1]!]
    const [za, zb] = [czytaj(a.pasy(q.x, q.y)), czytaj(a.pasy(n.x, n.y))]
    const [wa, wb] = [za?.rola === 'wezel', zb?.rola === 'wezel']
    if (isDiagonal(d) && (szeroki(za) || szeroki(zb)) && !wa && !wb) throw new Zgrzyt(DO_SZEROKIEJ, [szeroki(za) ? q : n])
    if (pieszo && ((wa && !poWiadukcie(a, q)) || (wb && !poWiadukcie(a, n)))) throw new Zgrzyt(NIE_PIESZO, [wa ? q : n])
    if (wa || wb) {
      if ((wa && wb) || !(wa ? wPorcie(a, q.x, q.y, d) : wPorcie(a, n.x, n.y, opposite(d)))) throw new Zgrzyt(NA_WEZLE, [wa ? q : n])
      podlacz(a, wa ? q : n, wa ? d : opposite(d), pieszo)
      continue
    }
    if (szeroki(za) && szeroki(zb)) {
      const same = !naUkos(za) && zawiera(kawalek(a, q.x, q.y), {...n, w: 1, h: 1})
      if (same || hasDir(a.road(q.x, q.y), d)) continue
      if (naUkos(za) || naUkos(zb)) throw new Zgrzyt(NA_SKOSIE, [naUkos(za) ? q : n])
      throw new Zgrzyt('Te drogi leżą za blisko siebie. Połącz je tak samo szeroką.', [q, n])
    }
    if (!szeroki(za) && !szeroki(zb)) {
      a.lacz(q.x, q.y, d)
      continue
    }
    const [wide, at, out] = szeroki(za) ? [za, q, d] : [zb as Zapis, n, opposite(d)]
    if (wide.rola === 'luk') throw new Zgrzyt(NA_LUKU, [at])
    if (naUkos(wide)) throw new Zgrzyt(NA_SKOSIE, [at])
    if (wide.rola === 'wezel') throw new Zgrzyt(NA_WEZLE, [at])
    a.lacz(at.x, at.y, out)
    // Chodnik dochodzi do krawężnika i maluje sobie pasy, a skrzyżowania nie robi
    if (pieszo) continue
    // W przedłużeniu szeroka droga po prostu się zwęża, a z boku robi się skrzyżowanie
    if (wide.rola === 'skrzyzowanie' || (wide.dir & 3) !== (out & 3)) krzyze.push(kawalek(a, at.x, at.y))
  }
  if (pieszo || !dirs.length) return
  // Kto doprowadził drogę pod sam wjazd na rondo albo węzeł, ten chce na niego wjechać
  for (const [q, d] of [
    [path[0]!, opposite(dirs[0]!)],
    [path.at(-1)!, dirs.at(-1)!]
  ] as const)
    if (!naWezle(a, q.x, q.y) && !szeroki(czytaj(a.pasy(q.x, q.y))) && wPorcie(a, q.x + DX[d], q.y + DY[d], opposite(d)))
      a.lacz(q.x, q.y, d)
  for (const [i, q] of path.entries()) {
    const old: Zapis | null = czytaj(a.pasy(q.x, q.y))
    if (old && (old.rola !== 'prosta' || old.przekroj.wide > 1)) continue
    const dir = dirs[i] ?? dirs[i - 1]!
    if ((old?.przekroj ?? null) === p && (!p || old?.dir === dir)) continue
    const byla = carMask(a.base, q.x, q.y)
    if (byla && countDirs(byla) < 3) {
      // Publicznej drogi nie wolno nikomu zwęzić ani odwrócić
      const [was, now] = [pasow(old), p ? pasow({rola: 'prosta', przekroj: p, dir, kol: 0}) : [1, 1]]
      const flip = old !== null && old.dir !== dir
      const worse = now[0]! < was[flip ? 1 : 0]! || now[1]! < was[flip ? 0 : 1]!
      if (worse && !moze(a.base, me, wlasciciel(a.base, q.x, q.y))) {
        if (!p) continue
        throw new Zgrzyt('Z cudzej ani gminnej drogi nie wolno zabrać pasa', [q])
      }
    }
    a.set(q.x, q.y, {pasy: p ? zapisz({rola: 'prosta', przekroj: p, dir, kol: 0}) : 0})
  }
  for (const k of krzyze) skrzyzuj(a, k)
}

// --- Droga szeroka ---

/** Pole ścieżki, którą rysuje gracz, leży na tej kolumnie drogi */
export const kolumna = (p: Przekroj): number => Math.floor((p.wide - 1) / 2)

export interface Czesci {
  /** Na skos `pola` to rzędy od lewej, licząc w kierunku 1 albo 3: droga w obie strony jest z obu taka sama */
  plastry: {pola: Point[]; dir: Dir}[]
  luki: (Pole2 & {dir: Dir; prawo: boolean})[]
  zalomy: (Point & {ksztalt: Ksztalt})[]
}

/** Załamanie o 45 stopni na polu ścieżki `i`: gdzie leży i na których polach kończy się to, co przed nim, a zaczyna to za nim */
function zalam(path: readonly Point[], i: number, d: Dir, e: Dir, p: Przekroj): Point & {ksztalt: Ksztalt; koniec: number; dalej: number} {
  const t = path[i]!
  // Załamanie opisuje się od strony prostej, więc gdy ścieżka schodzi ze skosu, patrzy się na nie od tyłu
  const [prosta, skos] = isDiagonal(d) ? [e, d] : [d, e]
  const wPrawo = skos === turn(prosta, 1)
  const ksztalt = isDiagonal(d) ? ksztaltZalomu(p, opposite(e), wPrawo) : ksztaltZalomu(p, d, wPrawo)
  // Oś prostej o parzystej szerokości biegnie pół pola w prawo od ścieżki, a oś skosu środkiem jej pól
  const pol = p.wide % 2 ? 0 : wPrawo ? 0.5 : -0.5
  const v = {x: t.x + 0.5 + DX[skos] * pol, y: t.y + 0.5 + DY[skos] * pol}
  const {x, y} = rogZalomu(ksztalt, v)
  const brzeg = (x + ksztalt.a.x - t.x - 0.5) * DX[prosta] + (y + ksztalt.a.y - t.y - 0.5) * DY[prosta]
  const naProstej = Math.round(brzeg + (isDiagonal(d) ? 0.5 : -0.5))
  const naSkosie = (zaZalomem(ksztalt, x, y).x - t.x) * DX[skos]
  return {x, y, ksztalt, koniec: i + (isDiagonal(d) ? naSkosie : naProstej), dalej: i + (isDiagonal(d) ? naProstej : naSkosie)}
}

/** Rozkłada ścieżkę na plastry, łuki i załamania */
export function czesci(path: readonly Point[], p: Przekroj): Czesci {
  const dirs = tamiz(path)
  const ref = kolumna(p)
  const n = p.wide + p.luk
  const out: Czesci = {plastry: [], luki: [], zalomy: []}
  const miejsce = odstepy(p)
  /** Pierwsze pole ścieżki, którego nie zajął jeszcze żaden zakręt */
  let from = 0
  const ciasno = (d: Dir, q: Point): Zgrzyt => new Zgrzyt(msg(ZA_CIASNO, {n: isDiagonal(d) ? miejsce.skosem : miejsce.prosto}), [q])
  const paski = (to: number, dir: Dir): void => {
    const r = turn(dir, 2)
    for (let i = from; i <= to; i++) {
      const q = path[i]!
      if (isDiagonal(dir)) out.plastry.push({dir: (dir & 3) as Dir, pola: polaSkosu(q, (dir & 3) as Dir, p.wide)})
      else out.plastry.push({dir, pola: Array.from({length: p.wide}, (_, k) => ({x: q.x + DX[r] * (k - ref), y: q.y + DY[r] * (k - ref)}))})
    }
  }
  for (let i = 1; i < dirs.length; i++) {
    const [d, e] = [dirs[i - 1]!, dirs[i]!]
    if (d === e) continue
    if (e === opposite(d)) throw new Zgrzyt('Droga nie może zawrócić w miejscu', [path[i]!])
    const skosem = isDiagonal(d) || isDiagonal(e)
    const by = Math.abs(turnBetween(d, e))
    if (by === 3 || (by === 2 && skosem)) throw new Zgrzyt(msg(SKOS_W_SKOS, {n: miejsce.prosto}), [path[i]!])
    if (skosem) {
      const z = zalam(path, i, d, e, p)
      // Między dwoma załamaniami leży choć jeden plaster skosu, a proste mogą się stykać
      if (z.koniec < from - (isDiagonal(d) ? 0 : 1)) throw ciasno(d, path[i]!)
      paski(z.koniec, d)
      out.zalomy.push({x: z.x, y: z.y, ksztalt: z.ksztalt})
      from = z.dalej
      if (from > path.length - (isDiagonal(e) ? 1 : 0)) throw ciasno(e, path[i]!)
      continue
    }
    const prawo = e === turn(d, 2)
    const r = turn(d, 2)
    // Rozpiętość kwadratu względem pola zakrętu: wzdłuż jazdy i w prawo
    const [f0, f1] = prawo ? [ref - (p.wide - 1) - p.luk, ref] : [-ref - p.luk, -ref + p.wide - 1]
    const [s0, s1] = prawo ? [-ref, -ref + n - 1] : [-ref - p.luk, -ref + p.wide - 1]
    const first = i + f0
    const after = i + (prawo ? s1 : -s0) + 1
    let straight = i
    while (straight + 1 < path.length && dirs[straight] === e) straight++
    if (first < from || after - 1 > straight)
      throw new Zgrzyt(msg('Za ciasno na łuk: potrzeba {n} pól przed zakrętem i za nim', {n: Math.max(-f0, prawo ? s1 : -s0)}), [path[i]!])
    paski(first - 1, d)
    const c = path[i]!
    const at = (f: number, s: number): Point => ({x: c.x + DX[d] * f + DX[r] * s, y: c.y + DY[d] * f + DY[r] * s})
    const [a, b] = [at(f0, s0), at(f1, s1)]
    out.luki.push({x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: n, h: n, dir: d, prawo})
    from = after
  }
  paski(path.length - 1, dirs.at(-1)!)
  return out
}

/**
 * Ile kroków ścieżki musi biec prosto albo na skos między zakrętami, żeby zmieściły się oba załamania, i po ilu krokach od
 * zakrętu zaczyna się za nim prosta albo skos. Liczy się gorszy przypadek, bo to zależy jeszcze od strony skrętu.
 */
export function odstepy(p: Przekroj): {prosto: number; skosem: number; za: number; zaSkosem: number} {
  let [przed, za, przedSkos, zaSkos] = [0, 0, 0, 0]
  const path = (d: Dir, e: Dir): Point[] => [
    {x: -DX[d], y: -DY[d]},
    {x: 0, y: 0},
    {x: DX[e], y: DY[e]}
  ]
  for (const by of [1, -1] as const) {
    const [a, b] = [zalam(path(0, turn(0, by)), 1, 0, turn(0, by), p), zalam(path(turn(0, -by), 0), 1, turn(0, -by), 0, p)]
    przed = Math.max(przed, 1 - a.koniec)
    zaSkos = Math.max(zaSkos, a.dalej - 1)
    przedSkos = Math.max(przedSkos, 1 - b.koniec)
    za = Math.max(za, b.dalej - 1)
  }
  return {prosto: przed + za - 1, skosem: przedSkos + zaSkos, za, zaSkosem: zaSkos}
}
/** Pola kwadratu, przez które naprawdę biegnie łuk */
export function polaLuku(k: Czesci['luki'][number], p: Przekroj): Point[] {
  const r = turn(k.dir, 2)
  const side = k.prawo ? 1 : -1
  const cx = k.x + k.w / 2 + (DX[r] * side - DX[k.dir]) * (k.w / 2)
  const cy = k.y + k.h / 2 + (DY[r] * side - DY[k.dir]) * (k.h / 2)
  const os = p.luk + p.wide / 2
  const [low, high] = [os - p.half, os + p.half + 0.06]
  return pola(k).filter(q => {
    const near = Math.hypot(Math.max(0, q.x - cx, cx - q.x - 1), Math.max(0, q.y - cy, cy - q.y - 1))
    const far = Math.hypot(Math.max(Math.abs(q.x - cx), Math.abs(q.x + 1 - cx)), Math.max(Math.abs(q.y - cy), Math.abs(q.y + 1 - cy)))
    return near < high && far > low + 0.02
  })
}

function szeroka(a: Arkusz, all: readonly Point[], p: Przekroj, me: number): void {
  const path = all.slice(
    Math.max(
      0,
      all.findIndex(q => !naWezle(a, q.x, q.y))
    ),
    all.findLastIndex(q => !naWezle(a, q.x, q.y)) + 1
  )
  if (path.length < 2) throw new Zgrzyt(NA_WEZLE, [all[0]!])
  const wszystkie = czesci(path, p)
  const {luki} = wszystkie
  const plastry = wszystkie.plastry.filter(s => !isDiagonal(s.dir))
  const v = a.base
  const nowe = new Set<number>()
  for (const s of plastry) for (const q of s.pola) nowe.add(tileKey(q.x, q.y))
  const lukowe = luki.map(k => polaLuku(k, p))
  for (const list of lukowe) for (const q of list) nowe.add(tileKey(q.x, q.y))
  const ukos = ulozUkos(wszystkie, p)
  for (const key of ukos.keys()) nowe.add(key)

  // Stara droga ustępuje: szersze kawałki znikają w całości, a to, co dochodziło z boku, zostaje i zaraz się podłączy
  const krzyze: Pole2[] = []
  const usun = (q: Point, dir: Dir | null): void => {
    const old = czytaj(v.pasy(q.x, q.y))
    if (v.road(q.x, q.y) & SKOSY || naUkos(old)) throw new Zgrzyt(naUkos(old) ? NA_SKOSIE : DO_SZEROKIEJ, [q])
    if (!v.road(q.x, q.y) || !szeroki(old)) return
    if (old.rola === 'wezel') throw new Zgrzyt(NA_WEZLE, [q])
    if (old.rola === 'luk') throw new Zgrzyt(NA_LUKU, [q])
    const all = kawalek(v, q.x, q.y)
    if (old.rola === 'skrzyzowanie' || dir === null || (old.dir & 3) !== (dir & 3)) {
      if (dir === null) throw new Zgrzyt('Łuk nie może przejść przez inną szeroką drogę', [q])
      krzyze.push(all)
      return
    }
    if (old.przekroj.pasy.length > p.pasy.length && !moze(v, me, wlasciciel(v, q.x, q.y)))
      throw new Zgrzyt('Z cudzej ani gminnej drogi nie wolno zabrać pasa', [q])
    for (const t of pola(all)) if (!nowe.has(tileKey(t.x, t.y)) && a.road(t.x, t.y)) a.zdejmij(t.x, t.y)
  }
  for (const s of plastry) for (const q of s.pola) usun(q, s.dir)
  for (const list of lukowe) for (const q of list) usun(q, null)
  ustapUkosowi(a, ukos, nowe, p, me)

  // Nowe plastry
  const doPary = new Map<number, {pola: Point[]; dir: Dir}>()
  for (const s of plastry) {
    const r = turn(s.dir, 2)
    const axis = bit(s.dir) | bit(opposite(s.dir))
    let bok = false
    for (const [kol, q] of s.pola.entries()) {
      doPary.set(tileKey(q.x, q.y), s)
      const was = v.road(q.x, q.y)
      let road = 0
      let axisToo = axis
      for (const d of [r, opposite(r)]) {
        const [nx, ny] = [q.x + DX[d], q.y + DY[d]]
        if (!hasDir(was, d) || nowe.has(tileKey(nx, ny)) || !hasDir(a.road(nx, ny), opposite(d))) continue
        if (footAt(v, nx, ny)) [road, axisToo] = [road | bit(d), axisToo | bit(d)]
        else bok = true
      }
      // Wzdłuż łączy się z sąsiednim plastrem i z tym, co już wcześniej tędy dojeżdżało
      for (const d of [s.dir, opposite(s.dir)]) {
        const [nx, ny] = [q.x + DX[d], q.y + DY[d]]
        if (nowe.has(tileKey(nx, ny)) || (hasDir(was, d) && hasDir(a.road(nx, ny), opposite(d)))) road |= bit(d)
      }
      a.set(q.x, q.y, {road: road & axisToo, pasy: zapisz({rola: 'prosta', przekroj: p, dir: s.dir, kol})})
    }
    if (bok) krzyze.push(prostokat(s.pola))
  }
  // Szeroka droga dociągnięta do końca takiej samej łączy się wszystkimi polami, a nie tylko tym spod kursora
  for (const s of plastry)
    for (const d of [s.dir, opposite(s.dir)]) {
      const next = s.pola.map(q => ({x: q.x + DX[d], y: q.y + DY[d]}))
      const same = next.every((n, i) => !nowe.has(tileKey(n.x, n.y)) && a.pasy(n.x, n.y) === a.pasy(s.pola[i]!.x, s.pola[i]!.y))
      if (same) for (const q of s.pola) a.lacz(q.x, q.y, d)
      else {
        const port = przedPortem(a, next, d)
        if (port === 'trafia') {
          for (const [i, n] of next.entries()) if (wPorcie(a, n.x, n.y, opposite(d))) a.lacz(s.pola[i]!.x, s.pola[i]!.y, d)
        } else if (port)
          throw new Zgrzyt(msg(MIJA_WJAZD, oTyle(port.n, port.d)), next)
      }
    }

  for (const [i, list] of lukowe.entries()) {
    const k = luki[i]!
    const mine = new Set(list.map(q => tileKey(q.x, q.y)))
    for (const q of list) {
      if (v.rail(q.x, q.y)) throw new Zgrzyt('Łuk szerokiej drogi nie przejdzie przez tor', [q])
      let road = 0
      for (const d of SIDES) {
        const [nx, ny] = [q.x + DX[d], q.y + DY[d]]
        const there = doPary.get(tileKey(nx, ny))
        if (mine.has(tileKey(nx, ny)) || (there && (there.dir & 3) === (d & 3))) road |= bit(d)
        else if (hasDir(v.road(q.x, q.y), d) && hasDir(a.road(nx, ny), opposite(d)))
          a.set(nx, ny, {road: a.road(nx, ny) & ~bit(opposite(d))})
      }
      a.set(q.x, q.y, {
        road,
        pasy: zapisz({rola: 'luk', przekroj: p, dir: k.dir, prawo: k.prawo, dx: q.x - k.x, dy: q.y - k.y})
      })
    }
  }

  for (const {q, z, nr} of ukos.values()) {
    let road = 0
    for (const d of DIRS) {
      const n = {x: q.x + DX[d], y: q.y + DY[d]}
      const there = ukos.get(tileKey(n.x, n.y))
      const wzdluz = isDiagonal(d) && (d & 3) === ((z.rola === 'skos' ? z.dir : ksztaltZalomu(p, z.dir, z.prawo).skos) & 3)
      if (there) {
        // Po ukosie idzie się rzędami, a w załamaniu bokiem, bo tam rzędy dopiero się rozchodzą
        const skosem = wzdluz && (z.rola === 'skos' || there.z.rola === 'skos')
        if (isDiagonal(d) ? skosem : nr >= 0 && there.nr === nr) road |= bit(d)
      } else if (z.rola === 'zalom' ? d === opposite(z.dir) && doPary.has(tileKey(n.x, n.y)) : wzdluz && a.pasy(n.x, n.y) === zapisz(z)) {
        road |= bit(d)
        a.set(n.x, n.y, {road: a.road(n.x, n.y) | bit(opposite(d))})
      }
    }
    a.set(q.x, q.y, {road, pasy: zapisz(z)})
  }

  // Przecięcia: blok obejmuje oba kawałki na całej szerokości
  for (const k of krzyze) {
    let rect: Pole2 | null = null
    for (const q of pola(k)) {
      const s = doPary.get(tileKey(q.x, q.y))
      if (s) rect = razem(rect ?? k, prostokat(s.pola))
    }
    if (rect) skrzyzuj(a, rect)
  }
}

type PoleUkosu = {q: Point; z: NaUkos; /** Które to załamanie ścieżki; -1 na skosie */ nr: number}

/** Pola skosów i załamań tej drogi razem z ich zapisem */
function ulozUkos({plastry, zalomy}: Czesci, p: Przekroj): Map<number, PoleUkosu> {
  const out = new Map<number, PoleUkosu>()
  for (const [nr, k] of zalomy.entries())
    for (const t of k.ksztalt.pola) {
      const q = {x: k.x + t.x, y: k.y + t.y}
      out.set(tileKey(q.x, q.y), {q, nr, z: {rola: 'zalom', przekroj: p, dir: k.ksztalt.dir, prawo: k.ksztalt.prawo, dx: t.x, dy: t.y}})
    }
  const n = rzedy(p.wide)
  for (const s of plastry) {
    if (!isDiagonal(s.dir)) continue
    // Z rzędów nieparzystych plaster zabiera pola przed sobą i za sobą, bo każde leży w nim do połowy
    const za = polaSkosu(krokSkosu(s.pola[n]!, s.dir, -1), s.dir, p.wide)
    for (const [kol, q] of [...s.pola.entries(), ...[...za.entries()].filter(([k]) => (k - n) & 1)])
      if (!out.has(tileKey(q.x, q.y))) out.set(tileKey(q.x, q.y), {q, nr: -1, z: {rola: 'skos', przekroj: p, dir: s.dir, kol}})
  }
  return out
}

/** Co leży tam, gdzie ma stanąć skos: ustąpić może tylko taki sam skos, bo z niczym innym nie da się tu połączyć */
function ustapUkosowi(a: Arkusz, ukos: ReadonlyMap<number, PoleUkosu>, nowe: ReadonlySet<number>, p: Przekroj, me: number): void {
  const v = a.base
  for (const {q, z} of ukos.values()) {
    const mask = v.road(q.x, q.y)
    if (!mask) continue
    const old = czytaj(v.pasy(q.x, q.y))
    if (old?.rola === 'wezel') throw new Zgrzyt(NA_WEZLE, [q])
    if (naUkos(old)) {
      if (zapisz(old) === zapisz(z)) continue
      const kawalek = calyKawalek(v, [q])
      if (old.przekroj === p) {
        // Ten sam skos zaczęty albo zakończony gdzie indziej wolno przełożyć, o ile nic z niego nie zostanie z boku
        if (kawalek.every(t => nowe.has(tileKey(t.x, t.y)))) continue
        throw new Zgrzyt(NA_SKOSIE, [q])
      }
      if (old.przekroj.pasy.length > p.pasy.length && !moze(v, me, wlasciciel(v, q.x, q.y)))
        throw new Zgrzyt('Z cudzej ani gminnej drogi nie wolno zabrać pasa', [q])
      const zostaje = kawalek.filter(t => !nowe.has(tileKey(t.x, t.y)))
      // Zwężenia na skosie nie ma, więc stary skos wymienia się na nowy w całości
      const dalej = kawalek.some(t =>
        dirsOf(v.road(t.x, t.y) & SKOSY).some(d => {
          const n = {x: t.x + DX[d], y: t.y + DY[d]}
          return !nowe.has(tileKey(n.x, n.y)) && naUkos(czytaj(v.pasy(n.x, n.y))) && !zostaje.some(k => k.x === t.x && k.y === t.y)
        })
      )
      if (dalej) throw new Zgrzyt(CALY_SKOS, kawalek)
      for (const t of zostaje) a.zdejmij(t.x, t.y)
      continue
    }
    if (szeroki(old) || dirsOf(mask).some(d => !nowe.has(tileKey(q.x + DX[d], q.y + DY[d])))) throw new Zgrzyt(NA_SKOSIE, [q])
  }
}

const prostokat = (list: readonly Point[]): Pole2 => list.map(q => ({...q, w: 1, h: 1})).reduce((a, b) => razem(a, b))

// --- Sprawdzenie i cena ---

const TOR_NA_UKOS = 'Tor biegnie tu na ukos, a szeroka droga na skos przecina tylko prosty. Przejdź przez niego prosto.'
export const Z_MOSTU = 'Z mostu zjeżdża się na końcu'
export const ZA_SZEROKA_NA_MOST = 'Ta droga jest za szeroka na mosty. Przejdzie nad wodą po estakadzie.'
const NAJPIERW_MOST = 'Najpierw most: ten musi utrzymać auto'
const NA_WIADUKT_ZWYKLA = 'Na wiadukcie zmieści się zwykła droga, po jednym pasie w każdą stronę'

/** Czy ten przekrój zmieści się na moście. Szersze drogi przechodzą nad wodą estakadą, a górą własnym, szerokim tunelem. */
export const naMostach = waski

/** Tor w szczelinie, którą ta droga przykryje dachem; może leżeć dwa pola dalej, na drodze położonej wcześniej */
function torPodDachem(a: Arkusz, x: number, y: number, dir: Dir): Point | null {
  const v = a.base
  const widok = {kind: (px: number, py: number) => v.kind(px, py), pasy: (px: number, py: number) => a.pasy(px, py)}
  for (const n of [0, 1, -1, 2, -2]) {
    const q = {x: x + DX[dir] * n, y: y + DY[dir] * n}
    if ((v.rail(q.x, q.y) | v.tram(q.x, q.y)) !== 0 && szerokaRura(widok, q.x, q.y)) return q
  }
  return null
}

function sprawdz(a: Arkusz, tiles: readonly Point[], p: Przekroj | null, pieszo: boolean): PlanDrogi['mokro'] {
  const v = a.base
  const zajete: Point[] = []
  // Rampa, na której leży już jezdnia, dostaje najwyżej nowe ramię, więc pod nią niczego się nie sprawdza
  const rampa = (x: number, y: number): boolean =>
    a.podPokladem(x, y) || (v.road(x, y) !== 0 && naWezle(a, x, y) && v.spis.na(x, y).some(naWiadukcie))
  for (const {x, y} of tiles) {
    if (rampa(x, y)) continue
    const kind = v.kind(x, y)
    if (v.blocked(x, y) || v.przodDomu?.(x, y) || (!pieszo && tasmaZawadza(v, x, y))) {
      zajete.push({x, y})
      continue
    }
    if (isRock(kind) && (v.rail(x, y) | v.tram(x, y)) !== 0)
      throw new Zgrzyt('W skale jest już tor, a dwa tunele się nie skrzyżują', [{x, y}])
  }
  if (zajete.length)
    throw new Zgrzyt(
      p && p.wide > 1 ? msg('Nie zmieści się: coś stoi na {n} {n|polu|polach|polach}', {n: zajete.length}) : TRACK_ERRORS.zajete,
      zajete
    )
  for (const {x, y} of tiles) {
    if (rampa(x, y)) continue
    const [kind, mask, z] = [v.kind(x, y), a.road(x, y), czytaj(a.pasy(x, y))]
    if (isRock(kind) && z && (z.rola !== 'prosta' || (!waski(z.przekroj) && (isDiagonal(z.dir) || mask & ~os(z.dir)))))
      throw new Zgrzyt('W skale szeroka droga biegnie tylko prosto. Zakręt albo skrzyżowanie zrób przed górą.', [{x, y}])
    if (z?.rola === 'prosta' && !waski(z.przekroj)) {
      const tor = torPodDachem(a, x, y, z.dir)
      if (tor) throw new Zgrzyt('W skale jest już tor, a dwa tunele się nie skrzyżują', [tor])
    }
    if (isWater(kind)) {
      if (z?.rola === 'skrzyzowanie' || z?.rola === 'luk' || naUkos(z))
        throw new Zgrzyt('Nad wodą szeroka droga biegnie tylko prosto', [{x, y}])
      if (z?.rola === 'prosta' && !naMostach(z.przekroj))
        throw new Zgrzyt(ZA_SZEROKA_NA_MOST, [{x, y}])
      // Po torowisku pośrodku jedzie tramwaj, a auto nie, więc wystarczy mu każdy most
      const dirs = dirsOf(mask)
      if (!dirs.every(d => bridgeTakes(v, x, y, d, 'auto'))) {
        const bridge = v.bridge(x, y)
        if (!bridge) return {at: {x, y}, dir: dirs[0] ?? 2}
        const utrzyma = bridge.type.carries.includes('auto')
        throw new Zgrzyt(utrzyma ? Z_MOSTU : pieszo ? 'Kładka ma już swoje deski' : NAJPIERW_MOST, [{x, y}])
      }
    }
    const nad = v.wiadukt?.(x, y)
    if (nad && (mask & os(nad.w.dir) || (z && z.rola !== 'prosta')))
      throw new Zgrzyt('Pod wiaduktem droga przechodzi tylko w poprzek', [{x, y}])
    if (nad && ciasnoPod({stok: (px, py) => stok(v, px, py)}, nad, x, y)) throw new Zgrzyt(TRACK_ERRORS['za-nisko'], [{x, y}])
    const rail = dol(nad, 'rail', v.rail(x, y))
    if (rail) {
      if (z?.rola === 'skrzyzowanie') throw new Zgrzyt(NA_TORZE, [{x, y}])
      if (z?.rola === 'zalom') throw new Zgrzyt('Łuk szerokiej drogi nie przejdzie przez tor', [{x, y}])
      if (z?.rola === 'skos' && rail & SKOSY) throw new Zgrzyt(TOR_NA_UKOS, [{x, y}])
      if (!roadMeetsRail(v, x, y, rail, mask)) throw new Zgrzyt(czemuNiePrzetnie(rail, mask), [{x, y}])
    }
    const tram = dol(nad, 'tram', v.tram(x, y))
    if (tram && (z?.rola === 'luk' || z?.rola === 'zalom' || (z && 'przekroj' in z && z.przekroj.wide > 1 && tram & carMask(a, x, y)))) {
      if ((odOsi({pasy: (px, py) => a.pasy(px, py)}, x, y) ?? 1) >= 0.5)
        throw new Zgrzyt('Pod jezdnią zostałby tor tramwajowy. Weź drogę z torowiskiem i postaw ją środkiem na torze.', [{x, y}])
    }
    if (z?.rola === 'skos' && tram & SKOSY && !(tram & carMask(a, x, y))) throw new Zgrzyt(TOR_NA_UKOS, [{x, y}])
  }
  return null
}

/** Cena jednego pola: nawierzchnia razy to, ile roboty jest przy tym przekroju */
export function cenaPola(kind: number, code: number, razy = 1): number {
  const z = czytaj(code)
  return Math.round(roadType(kind).cost * (z && 'przekroj' in z ? z.przekroj.razy : razy))
}

/** Ile wraca za zerwane pole: nawierzchnia i skucie skały razem */
export const wartoscPola = (v: Pick<UkladView, 'kind' | 'surface' | 'pasy'>, {x, y}: Point): number =>
  cenaPola(v.surface(x, y), v.pasy(x, y)) + drillCost(v.kind(x, y))

function wycena(a: Arkusz, zmiany: readonly Zmiana[], razy: number): number {
  let sum = 0
  for (const w of a.poklady) {
    const [now, was] = [cenaWezla(w), w.id ? cenaWezla(a.base.spis.all.get(w.id)!) : 0]
    sum += was ? Math.max(Math.ceil(now / 4), now - was) : now
  }
  for (const z of zmiany) {
    if (!z.road || a.podPokladem(z.x, z.y)) continue
    const now = cenaPola(z.surface, z.pasy, z.pasy ? razy : 1)
    if (!a.base.road(z.x, z.y)) {
      sum += now + drillCost(a.base.kind(z.x, z.y))
      continue
    }
    const [surface, pasy] = [a.base.surface(z.x, z.y), a.base.pasy(z.x, z.y)]
    if (surface === z.surface && pasy === z.pasy) continue
    const was = cenaPola(surface, pasy, pasy ? razy : 1)
    if (surface !== z.surface || now > was) sum += Math.max(Math.ceil(now / 4), now - was)
  }
  return sum
}

const PUSTY = {cost: 0, nowych: 0, tunele: 0, mokro: null} as const
const nic = (error: Msg, zle: Point[] = []): PlanDrogi => {
  return {...PUSTY, zmiany: [], znika: [], pola: [], przejazdy: [], poklady: [], urwane: [], error, zle}
}

/** Plan drogi wzdłuż ścieżki; dla szerokiej ścieżka to kolumna `kolumna(p)`, licząc od lewej */
export function planujDroge(v: UkladView, path: readonly Point[], kind: number, id: number, me: number): PlanDrogi {
  const p = id ? przekroj(id) : null
  if (p === undefined) return nic('Nie ma takiej drogi')
  if (path.length < 2) return nic('Droga potrzebuje co najmniej dwóch pól')
  if (p && !p.roads.includes(roadType(kind).key)) return nic(msg('{co}: nie na takiej nawierzchni', {co: msg(p.name)}), [path[0]!])
  const a = new Arkusz(v)
  const pieszo = roadType(kind).foot === true
  try {
    const trasa = podzielTrase(v, path, me)
    if ('error' in trasa) return nic(trasa.error, trasa.zle)
    if (p && trasa.gora.length) return nic(NA_WIADUKT_ZWYKLA, polaWiaduktu(trasa.gora[0]!))
    if (p && p.wide > 1) szeroka(a, path, p, me)
    else {
      for (const w of trasa.gora) a.naWiadukt(w, kind)
      for (const kawal of trasa.ziemia) waska(a, kawal, p, me, pieszo)
    }
    if (!pieszo) koncePrzyDrodze(a)
    const nawierzchnia = (): void => {
      for (const z of a.ruszone()) {
        if (!z.road) continue
        const old = v.road(z.x, z.y) !== 0
        // Nawierzchnię wiaduktu, ronda i węzła zna ich obiekt, a droga, która do nich dochodzi, tylko się podłącza
        if (old && naWezle(a, z.x, z.y) && !a.podPokladem(z.x, z.y)) continue
        const inside = z.pasy !== v.pasy(z.x, z.y) || !old || path.some(q => q.x === z.x && q.y === z.y)
        if (inside && (!old || roadType(kind).grip > roadType(z.surface).grip)) z.surface = kind
      }
    }
    // Najpierw, bo po dawnym chodniku pasów się nie układa, i potem, bo porządki ruszają też sąsiednie pola
    nawierzchnia()
    uporzadkuj(a)
    nawierzchnia()
    sprawdzSkosy(a, me)
    const zmiany = a.zmiany()
    const ruszone = zmiany.filter(z => z.road !== 0)
    const mokro = sprawdz(a, ruszone, p, pieszo)
    if (mokro) return {...nic(NAJPIERW_MOST, [mokro.at]), mokro}
    if (!zmiany.length && !a.poklady.length)
      return nic(
        pieszo && path.some(q => !footAt(v, q.x, q.y))
          ? 'Tędy jeżdżą auta. Chodnik idzie obok.'
          : 'Lepszej nie trzeba: taka droga już tu jest'
      )
    return {
      error: null,
      zle: [],
      zmiany,
      znika: zmiany.filter(z => !z.road).map(({x, y}) => ({x, y})),
      // Pod wiaduktem ziemia jest już kupiona
      pola: ruszone.filter(z => !a.podPokladem(z.x, z.y)).map(({x, y}) => ({x, y})),
      cost: wycena(a, zmiany, p?.razy ?? 1),
      nowych:
        ruszone.filter(z => !v.road(z.x, z.y) && !a.podPokladem(z.x, z.y)).length + a.poklady.reduce((sum, w) => sum + (w.id ? 0 : w.n), 0),
      poklady: a.poklady,
      urwane: a.urwane(),
      przejazdy: ruszone.filter(z => {
        const rail = dol(v.wiadukt?.(z.x, z.y), 'rail', v.rail(z.x, z.y))
        return isCrossing(rail, z.road) && !isCrossing(rail, v.road(z.x, z.y))
      }),
      tunele: ruszone.filter(z => !v.road(z.x, z.y) && isRock(v.kind(z.x, z.y))).length,
      mokro: null
    }
  } catch (error) {
    if (error instanceof Zgrzyt) {
      const bramki = error.text === NA_WEZLE && error.at.some(q => v.spis.ziemia(q.x, q.y)?.type === MYTO)
      return nic(bramki ? NA_BRAMKACH : error.text, error.at)
    }
    throw error
  }
}

// --- Burzenie ---

type Skosna = Extract<Zapis, {rola: 'skos'}>
type Zalom = Extract<Zapis, {rola: 'zalom'}>
type Widok = Pick<PasyView, 'pasy' | 'road'>

/** Czy na tym polu leży oś plastra tej samej drogi co `z` */
const srodek = (v: Widok, c: Point, z: Skosna): boolean => v.pasy(c.x, c.y) === zapisz({...z, kol: rzedy(z.przekroj.wide)})

/** Pierwszy plaster skosu za załamaniem, na którym leży pole (x, y), i jego zapis */
function zaTymZalomem(x: number, y: number, z: Zalom): {c: Point; z: Skosna} {
  const k = ksztaltZalomu(z.przekroj, z.dir, z.prawo)
  const kol = rzedy(z.przekroj.wide)
  return {c: zaZalomem(k, x - z.dx, y - z.dy), z: {rola: 'skos', przekroj: z.przekroj, dir: (k.skos & 3) as Dir, kol}}
}

/** Załamanie, do którego należy pole (x, y): jego róg, kierunek i strona */
const nrZalomu = (x: number, y: number, z: Zalom): number => tileKey(x - z.dx, y - z.dy) * 16 + z.dir * 2 + Number(z.prawo)

/** Zapis, jaki pole miałoby na skosie; null, gdy ten skos przez nie nie idzie */
function naTymSkosie(q: Point, {c, z}: {c: Point; z: Skosna}): number | null {
  for (const by of [0, -1]) {
    const kol = polaSkosu(krokSkosu(c, z.dir, by), z.dir, z.przekroj.wide).findIndex(t => t.x === q.x && t.y === q.y)
    if (kol >= 0) return zapisz({...z, kol})
  }
  return null
}

/** Co zniknie razem z tymi plastrami skosu i załamaniami. Pole wspólne dwóch kawałków zostaje, dopóki stoi drugi z nich. */
function ukosDoZburzenia(v: Widok, tiles: readonly Point[]): Point[] {
  const plastry = new Map<number, {c: Point; z: Skosna}>()
  const zalomy = new Map<number, {rog: Point; z: Zalom}>()
  const out = new Map<number, Point>()
  const stoi = (c: Point, z: Skosna): boolean => srodek(v, c, z) && !plastry.has(tileKey(c.x, c.y))
  for (const q of tiles) {
    const z = czytaj(v.pasy(q.x, q.y))
    if (z?.rola === 'zalom') zalomy.set(nrZalomu(q.x, q.y, z), {rog: {x: q.x - z.dx, y: q.y - z.dy}, z})
    if (z?.rola !== 'skos') continue
    const k = z.kol - rzedy(z.przekroj.wide)
    const tu = srodekSkosu(q.x, q.y, z.dir, k)
    const c = [tu, krokSkosu(tu, z.dir)].find(s => srodek(v, s, z))
    if (c) plastry.set(tileKey(c.x, c.y), {c, z})
    else out.set(tileKey(q.x, q.y), q)
  }
  // Plaster, który został sam, nie ma dokąd prowadzić
  const samotny = (c: Point, z: Skosna): boolean =>
    stoi(c, z) &&
    [1, -1].every(by => {
      const n = krokSkosu(c, z.dir, by)
      const dalej = czytaj(v.pasy(n.x, n.y))
      if (dalej?.rola !== 'zalom') return !stoi(n, z)
      return zalomy.has(nrZalomu(n.x, n.y, dalej))
    })
  const obok = [
    ...[...plastry.values()].flatMap(({c, z}) => [1, -1].map(by => ({c: krokSkosu(c, z.dir, by), z}))),
    ...[...zalomy.values()].map(({rog, z}) => zaTymZalomem(rog.x + z.dx, rog.y + z.dy, z))
  ]
  for (const s of obok) if (samotny(s.c, s.z)) plastry.set(tileKey(s.c.x, s.c.y), s)
  const zabierz = (q: Point): void => void out.set(tileKey(q.x, q.y), q)
  for (const {c, z} of plastry.values())
    for (const by of [0, -1]) {
      const wspolne = !stoi(krokSkosu(c, z.dir, by === 0 ? 1 : -1), z)
      for (const [kol, q] of polaSkosu(krokSkosu(c, z.dir, by), z.dir, z.przekroj.wide).entries()) {
        const parzysty = !((kol - rzedy(z.przekroj.wide)) & 1)
        if ((parzysty ? by === 0 : wspolne) && v.pasy(q.x, q.y) === zapisz({...z, kol})) zabierz(q)
      }
    }
  for (const {rog, z} of zalomy.values()) {
    const dalej = zaTymZalomem(rog.x + z.dx, rog.y + z.dy, z)
    for (const t of ksztaltZalomu(z.przekroj, z.dir, z.prawo).pola) {
      const q = {x: rog.x + t.x, y: rog.y + t.y}
      if (v.pasy(q.x, q.y) !== zapisz({...z, dx: t.x, dy: t.y})) continue
      if (!(stoi(dalej.c, dalej.z) && poKawalku(q, dalej))) zabierz(q)
    }
  }
  return [...out.values()]
}

/** Czy pole przy załamaniu leży do połowy na pierwszym plastrze skosu */
const poKawalku = (q: Point, s: {c: Point; z: Skosna}): boolean => {
  const code = naTymSkosie(q, s) ?? naTymSkosie(q, {...s, c: krokSkosu(s.c, s.z.dir)})
  const z = code === null ? null : (czytaj(code) as Skosna)
  if (!z || !((z.kol - rzedy(z.przekroj.wide)) & 1)) return false
  const tu = srodekSkosu(q.x, q.y, z.dir, z.kol - rzedy(z.przekroj.wide))
  return [tu, krokSkosu(tu, z.dir)].some(c => c.x === s.c.x && c.y === s.c.y)
}

/** Wszystkie pola, które znikną razem z podanymi, bo należą do tego samego kawałka drogi */
export function calyKawalek(v: Widok, tiles: readonly Point[]): Point[] {
  const out = new Map<number, Point>()
  const ukos: Point[] = []
  for (const q of tiles) {
    if (!v.road(q.x, q.y) || out.has(tileKey(q.x, q.y))) continue
    const z = czytaj(v.pasy(q.x, q.y))
    if (naUkos(z)) {
      ukos.push(q)
      continue
    }
    for (const t of pola(kawalek(v, q.x, q.y))) {
      if (!v.road(t.x, t.y)) continue
      // W kwadracie łuku leży czasem cudza droga
      if (z?.rola === 'luk' && czytaj(v.pasy(t.x, t.y))?.rola !== 'luk') continue
      out.set(tileKey(t.x, t.y), t)
    }
  }
  if (ukos.length) for (const t of ukosDoZburzenia(v, ukos)) out.set(tileKey(t.x, t.y), t)
  return [...out.values()]
}

/** Zmiany po zerwaniu tych pól; skrzyżowania, które straciły ramię, prostują się */
export function zerwijDroge(v: UkladView, tiles: readonly Point[]): Zmiana[] {
  const a = new Arkusz(v)
  const gone = calyKawalek(v, tiles)
  for (const q of gone) a.zdejmij(q.x, q.y)
  // Pole zburzonego załamania, na którym leży jeszcze pół plastra skosu, jest odtąd początkiem tego skosu
  for (const q of a.ruszone()) {
    const z = czytaj(q.pasy)
    if (z?.rola !== 'zalom') continue
    const s = zaTymZalomem(q.x, q.y, z)
    const przed = krokSkosu(s.c, ksztaltZalomu(z.przekroj, z.dir, z.prawo).skos, -1)
    if (a.road(przed.x, przed.y)) continue
    const code = naTymSkosie(q, s) ?? naTymSkosie(q, {...s, c: krokSkosu(s.c, s.z.dir)})
    if (code !== null) q.pasy = code
  }
  posprzataj(a)
  // Kawałek, który został bez sąsiadów, przestaje być drogą, więc nie może też pamiętać swoich pasów
  for (const z of a.ruszone()) if (!z.road && v.road(z.x, z.y) && czytaj(z.pasy)?.rola !== 'wezel') Object.assign(z, {pasy: 0, surface: 0})
  return a.zmiany()
}

/** Skrzyżowania, które straciły ramię, prostują się, a jednokierunkowe znów gdzieś prowadzą */
function posprzataj(a: Arkusz): void {
  const seen = new Set<number>()
  for (const z of a.ruszone()) {
    if (!z.road || czytaj(z.pasy)?.rola !== 'skrzyzowanie') continue
    const k = kawalek(a, z.x, z.y)
    if (seen.has(tileKey(k.x, k.y))) continue
    seen.add(tileKey(k.x, k.y))
    wyprostuj(a, k)
  }
  uporzadkuj(a)
}

// --- Ronda i węzły ---

export interface PlanWezla extends Pick<PlanDrogi, 'error' | 'zle' | 'zmiany' | 'pola' | 'cost'> {
  /** Ile dróg podłączyło się samych */
  dojazdy: number
}

/** Czy tor na tym polu biegnie osią ronda, więc zostaje na miejscu */
const prostoPrzezRondo = (v: Pick<UkladView, 'tram'>, w: Wezel, {x, y}: Point): boolean =>
  naOsiRonda(w, x, y) &&
  dirsOf(v.tram(x, y)).every(d => !isDiagonal(d) && (!inWezel(w, x + DX[d], y + DY[d]) || naOsiRonda(w, x + DX[d], y + DY[d])))
const inWezel = (w: Wezel, x: number, y: number): boolean => {
  const s = szkicNaMapie(w)
  return x >= w.x && y >= w.y && x < w.x + s.w && y < w.y + s.h
}

const KRZYWO = 0.05
export const rowno = (v: Pick<UkladView, 'gen'>, {x, y}: Point): boolean =>
  [v.gen.height(x, y), v.gen.height(x + 1, y), v.gen.height(x, y + 1), v.gen.height(x + 1, y + 1)].every(h => h < KRZYWO)
/** Najwyższy róg pola, na który nasyp podnosi tor i rampę wiaduktu; na płaskim dokładnie zero */
export function stok(v: Pick<UkladView, 'gen' | 'kind'>, x: number, y: number): number {
  if (!isBuildable(v.kind(x, y))) return 0
  const top = Math.max(v.gen.height(x, y), v.gen.height(x + 1, y), v.gen.height(x, y + 1), v.gen.height(x + 1, y + 1))
  return top < KRZYWO ? 0 : top
}

const WYSTAJE = 'Szeroka droga wystaje poza ten węzeł.'
const NIE_TRAFIA = 'Ta droga nie trafia w żaden wjazd.'
const OBROTY: readonly Msg[] = ['Obróć go o ćwierć obrotu w prawo.', 'Obróć go o pół obrotu.', 'Obróć go o ćwierć obrotu w lewo.']

/** Co konkretnie zrobić, żeby węzeł jednak stanął */
function rada(v: UkladView, w: Wezel, me: number): Msg {
  const type = typWezla(w.type)!
  const pasuje = (q: Wezel): boolean => {
    const plan = ulozWezel(v, q, me)
    return !plan.error && plan.dojazdy > 0
  }
  const wieksze = (): Msg | null => {
    if (type.grupa !== 'rondo') return null
    for (const t of WEZLY) {
      if (t.grupa !== 'rondo' || t.w <= type.w || !t.roads.includes(roadType(w.kind).key)) continue
      const s = szkicNaMapie(w)
      const {plan} = przymierz(v, {...w, type: t.id}, {x: w.x + Math.floor(s.w / 2), y: w.y + Math.floor(s.h / 2)}, me)
      if (!plan.error && plan.dojazdy > 0) return msg('Tu zmieści się {co}, dostępne od {n}. poziomu.', {co: msg(t.name), n: t.level})
    }
    return null
  }
  // Talerza nie ma dokąd przesunąć, bo stoi na środku skrzyżowania
  if (type.w === 1) {
    const inne = wieksze()
    if (inne) return inne
  }
  for (const [i, obrot] of OBROTY.entries()) if (type.grupa !== 'rondo' && pasuje({...w, turn: (w.turn + i + 1) & 3})) return obrot
  for (let n = 1; n <= 8; n++)
    for (const d of SIDES)
      if (pasuje({...w, x: w.x + DX[d] * n, y: w.y + DY[d] * n})) return msg('Przesuń go o {n} {n|pole|pola|pól} {strona}.', oTyle(n, d))
  return (type.w === 1 ? null : wieksze()) ?? 'Najpierw zburz drogę zaznaczoną na czerwono.'
}

/** Co się stanie, gdy w tym miejscu stanie rondo albo węzeł */
export function planujWezel(v: UkladView, w: Wezel, me: number): PlanWezla {
  return zRada(v, w, me, ulozWezel(v, w, me))
}
const zRada = (v: UkladView, w: Wezel, me: number, plan: PlanWezla): PlanWezla =>
  plan.error === WYSTAJE || plan.error === NIE_TRAFIA
    ? {...plan, error: msg('{co} {rada}', {co: msg(plan.error), rada: rada(v, w, me)})}
    : plan

/** Tory, których ten węzeł nie przepuści: co z nimi nie tak i na których polach */
export function torWWezle(v: Pick<UkladView, 'rail' | 'tram'>, w: Wezel): {error: Msg; zle: Point[]}[] {
  const ziemia = [...polaWezla(w), ...wyspaRonda(w)]
  const nisko = nadPolami(w).filter(q => q.z < NAD_TOREM)
  const zle = (list: readonly Point[], bad: (q: Point) => boolean, error: Msg) => ({
    error,
    zle: list.filter(bad).map(({x, y}) => ({x, y}))
  })
  return [
    zle(ziemia, q => v.rail(q.x, q.y) !== 0, 'Tu leży tor. Nad torem przejdzie dopiero estakada.'),
    zle(ziemia, q => v.tram(q.x, q.y) !== 0 && !prostoPrzezRondo(v, w, q), 'Tramwaj przejedzie tylko prosto przez środek ronda'),
    zle(nisko, q => (v.rail(q.x, q.y) | v.tram(q.x, q.y)) !== 0, 'Pociąg zahaczy dachem. Tor musi iść pod środkiem estakady.')
  ].filter(one => one.zle.length)
}

function ulozWezel(v: UkladView, w: Wezel, me: number): PlanWezla {
  const zly = (error: Msg, zle: Point[] = []): PlanWezla => ({error, zle, zmiany: [], pola: [], cost: 0, dojazdy: 0})
  const type = typWezla(w.type)
  if (!type || type.wiadukt) return zly('Nie ma takiego węzła')
  if (!type.roads.includes(roadType(w.kind).key)) return zly(msg('{co}: nie na takiej nawierzchni', {co: msg(type.name)}))
  const [grunt, nad, wyspa] = [polaWezla(w), nadPolami(w), wyspaRonda(w)]
  const wGruncie = new Set(grunt.map(q => tileKey(q.x, q.y)))
  const wSrodku = new Set([...grunt, ...wyspa].map(q => tileKey(q.x, q.y)))
  const jest = (list: readonly Point[], bad: (q: Point) => boolean, error: Msg): PlanWezla | null => {
    const zle = list.filter(bad).map(({x, y}) => ({x, y}))
    return zle.length ? zly(error, zle) : null
  }
  const wszystkie = [...grunt, ...nad]
  // Dom na skos wychodzi przodem poza swoje pole, a jezdnia nad głową zaczepiłaby o dach
  const stoi = (q: Point): boolean => v.blocked(q.x, q.y) || v.przodDomu?.(q.x, q.y) === true
  const przeszkoda =
    jest(wszystkie, q => v.spis.na(q.x, q.y).length > 0, 'Tu już jest rondo albo węzeł') ??
    jest(wszystkie, q => v.wiadukt?.(q.x, q.y) !== undefined, 'Tędy biegnie wiadukt') ??
    jest(wszystkie, q => tasmaZawadza(v, q.x, q.y, 'dom'), TASMA_TU) ??
    jest(
      wszystkie,
      stoi,
      msg('Nie zmieści się: coś stoi na {n} {n|polu|polach|polach}', {n: wszystkie.filter(stoi).length})
    ) ??
    jest(grunt, q => !isBuildable(v.kind(q.x, q.y)), 'Najazdy i ronda stoją tylko na lądzie') ??
    jest(nad, q => !isBuildable(v.kind(q.x, q.y)) && !isWater(v.kind(q.x, q.y)), 'Tędy się nie da: skała') ??
    jest(nad, q => v.bridge(q.x, q.y) !== undefined, 'Pod spodem stoi most i nie lubi, gdy coś wisi mu nad głową') ??
    jest([...wszystkie, ...wyspa], q => type.w !== 1 && !rowno(v, q), 'Za krzywo: tu trzeba płaskiego gruntu') ??
    torWWezle(v, w).map(({error, zle}) => zly(error, zle))[0]
  if (przeszkoda) return przeszkoda

  const a = new Arkusz(v)
  /** Drogi, które wchodziły w to miejsce z zewnątrz */
  const dawne: {x: number; y: number; d: Dir}[] = []
  for (const q of [...grunt, ...wyspa]) {
    const z = czytaj(v.pasy(q.x, q.y))
    if (v.road(q.x, q.y) && naUkos(z)) return zly(NA_SKOSIE, calyKawalek(v, [q]))
    if (v.road(q.x, q.y) && szeroki(z)) {
      const caly = pola(kawalek(v, q.x, q.y)).filter(t => v.road(t.x, t.y) !== 0)
      if (caly.some(t => !wSrodku.has(tileKey(t.x, t.y)))) return zly(z.rola === 'luk' ? NA_LUKU : WYSTAJE, caly)
    }
    for (const d of DIRS)
      if (hasDir(carMask(v, q.x, q.y), d) && !wSrodku.has(tileKey(q.x + DX[d], q.y + DY[d]))) dawne.push({x: q.x, y: q.y, d})
  }
  for (const q of [...grunt, ...wyspa]) a.zdejmij(q.x, q.y)
  for (const q of grunt) {
    let road = 0
    for (const d of SIDES) if (wGruncie.has(tileKey(q.x + DX[d], q.y + DY[d]))) road |= bit(d)
    a.set(q.x, q.y, {road, pasy: zapisz({rola: 'wezel'}), surface: w.kind})
  }
  const rog = grunt.find(q => scina(a, q.x, q.y))
  if (rog) return zly('Droga na skos ścina tu róg i zaczepiłaby o węzeł', [{x: rog.x, y: rog.y}])
  const wpiete = new Set<string>()
  const ramiona = new Set<string>()
  for (const p of szkicNaMapie(w).porty) {
    const along = p.d === 0 || p.d === 4
    const [from, to] = along ? [w.x + p.x, w.x + p.x + p.wide] : [w.y + p.y, w.y + p.y + p.wide]
    for (let i = 0; i < p.wide; i++) {
      const [x, y] = [w.x + p.x + (along ? i : 0), w.y + p.y + (along ? 0 : i)]
      const [nx, ny] = [x + DX[p.d], y + DY[p.d]]
      const mask = carMask(a, nx, ny)
      const z = czytaj(a.pasy(nx, ny))
      if (z?.rola === 'wezel' && wPorcie(a, nx, ny, opposite(p.d))) {
        a.lacz(x, y, p.d)
        ramiona.add(`${p.d} ${i}`)
        continue
      }
      if (!mask || z?.rola === 'wezel' || z?.rola === 'luk' || naUkos(z)) continue
      const stara = dawne.some(q => q.x === x && q.y === y && q.d === p.d)
      // Sama podłącza się droga, która tu szła albo kończy się tuż przed węzłem
      if (!stara && mask !== bit(p.d)) continue
      if (z?.rola === 'prosta' && (z.dir & 3) !== (p.d & 3)) continue
      const k = kawalek(a, nx, ny)
      const [k0, k1] = along ? [k.x, k.x + k.w] : [k.y, k.y + k.h]
      if (!trafia(k0, k1, from, to)) continue
      a.lacz(x, y, p.d)
      wpiete.add(`${x} ${y} ${p.d}`)
      ramiona.add(`${p.d} ${k0}`)
    }
  }
  // Komuś, kto tędy jeździł, nie wolno zabrać drogi
  const urwane = dawne.filter(q => !wpiete.has(`${q.x} ${q.y} ${q.d}`) && !moze(v, me, wlasciciel(v, q.x + DX[q.d], q.y + DY[q.d])))
  if (urwane.length)
    return zly(
      NIE_TRAFIA,
      urwane.map(({x, y, d}) => ({x: x + DX[d], y: y + DY[d]}))
    )
  posprzataj(a)
  // Nisko wiszący najazd zająłby komuś miejsce nad torem, więc za ziemię pod nim trzeba zapłacić
  const wysoko = nad.filter(q => q.z >= NAD_TOREM)
  const podNiska = nad.filter(q => q.z < NAD_TOREM)
  return {
    error: null,
    zle: [],
    zmiany: a.zmiany(),
    pola: [...grunt, ...wyspa, ...podNiska, ...gruntPodPrzeslem(v, wysoko)].map(({x, y}) => ({x, y})),
    cost: cenaWezla(w),
    dojazdy: ramiona.size
  }
}

/** Przesunięcia od najbliższych */
const DOSUN = Array.from({length: 25}, (_, i): [number, number] => [(i % 5) - 2, Math.floor(i / 5) - 2]).toSorted(
  (a, b) => Math.hypot(...a) - Math.hypot(...b)
)

/** Miejsce węzła, który gracz trzyma nad polem: środkiem na nim, ale dosunięte tak, żeby trafić w drogi obok */
export function przymierzWezel(v: UkladView, w: Wezel, at: Point, me: number): {wezel: Wezel; plan: PlanWezla} {
  const {wezel, plan} = przymierz(v, w, at, me)
  return {wezel, plan: zRada(v, wezel, me, plan)}
}
function przymierz(v: UkladView, w: Wezel, at: Point, me: number): {wezel: Wezel; plan: PlanWezla} {
  const s = szkicNaMapie(w)
  const [x0, y0] = [at.x - Math.floor(s.w / 2), at.y - Math.floor(s.h / 2)]
  let best: {wezel: Wezel; plan: PlanWezla; ile: number} | null = null
  // Duże rondo ma szeroki wjazd, więc na środku szerokiej drogi trafia się w nie rzadziej
  const reach = s.w === 1 ? 0 : typWezla(w.type)!.grupa === 'rondo' && s.w > 4 ? 2 : 1
  for (const [dx, dy] of DOSUN) {
    if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue
    const wezel = {...w, x: x0 + dx, y: y0 + dy}
    const plan = ulozWezel(v, wezel, me)
    const ile = plan.error ? -1 : plan.dojazdy
    if (!best || ile > best.ile) best = {wezel, plan, ile}
  }
  return best!
}

/** Zmiany po rozbiórce węzła */
export function zerwijWezel(v: UkladView, w: Wezel): Zmiana[] {
  const a = new Arkusz(v)
  for (const q of polaWezla(w)) a.zdejmij(q.x, q.y)
  posprzataj(a)
  return a.zmiany()
}
