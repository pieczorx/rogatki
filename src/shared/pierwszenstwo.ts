import {countDirs, type Dir, dirsOf, DX, DY, hasDir, opposite, type Point, tileKey, tileOf, turn, turnBetween, UX, UY} from './geo.ts'
import {type Motion, segmentLength} from './motion.ts'
import {czytaj, ksztaltZalomu, type MapaPasow, osieTorow, srodekLuku, type Swiatlo, swiatloDla} from './pasy.ts'
import type {CrossingCategory} from './protocol.ts'
import {crossesCleanly, type TileView} from './rail.ts'
import {rzad} from './ukos.ts'
import {dol} from './wiadukty.ts'

/**
 * Kto komu ustępuje, gdy po ulicy jedzie tramwaj. Reguły z ustawy Prawo o ruchu drogowym, stan po zmianach z 2021 roku:
 * - art. 25: na skrzyżowaniu równorzędnym pojazd szynowy jedzie pierwszy bez względu na stronę, a znaki i światła są ważniejsze,
 * - art. 26 ust. 6: przy przystanku bez wysepki auta stają i przepuszczają pasażerów,
 * - art. 13 ust. 1a i art. 26 ust. 1a: pieszy, który dopiero wchodzi na pasy, ma pierwszeństwo przed autem, ale nie przed tramwajem,
 * - art. 17: z pętli i zajezdni tramwaj włącza się do ruchu, więc czeka.
 */

// --- Torowisko ---

export type Uklad =
  /** Szyny w jezdni, razem z autami */
  | 'jezdnia'
  /** Tylko dla tramwaju: środkiem alei, bokiem ulicy albo przez pole */
  | 'wydzielone'
  /** Własne torowisko przecina ulicę na wprost */
  | 'przejazd'

interface TramView {
  tram(x: number, y: number): number
  road(x: number, y: number): number
  pasy?(x: number, y: number): number
  readonly spis?: {wyspa(x: number, y: number): boolean}
  wiadukt?: TileView['wiadukt']
  /** Rogatki, które ktoś postawił przy torach tramwaju */
  readonly crossings?: ReadonlyMap<number, {category: CrossingCategory}>
}

/** Jak daleko od osi każdego z torów alei leży punkt `px, py` pola `x, y`, od lewego. Null, gdy to nie taka aleja. */
function odTorow(view: Pick<TramView, 'pasy'>, x: number, y: number, px: number, py: number): number[] | null {
  const z = czytaj(view.pasy?.(x, y) ?? 0)
  if (!z || !('przekroj' in z) || z.przekroj.srodek !== 'torowisko') return null
  const half = z.przekroj.wide / 2
  const osie = osieTorow(z.przekroj, z.rola === 'skos')
  if (z.rola === 'luk') {
    const c = srodekLuku(x - z.dx, y - z.dy, z.przekroj, z.dir, z.prawo)
    const far = Math.hypot(px - c.x, py - c.y)
    return osie.map(o => Math.abs(far - c.promien(half + o)))
  }
  if (z.rola === 'zalom') {
    const k = ksztaltZalomu(z.przekroj, z.dir, z.prawo)
    const [r, side] = [turn(z.dir, 2), z.prawo ? 1 : -1]
    const [qx, qy] = [px - x + z.dx - k.v.x, py - y + z.dy - k.v.y]
    // Tor załamuje się na środku pola: do niego biegnie prosto, a za nim na skos
    return osie.map(o => {
      const [ex, ey] = [qx - (DX[r] - side * DX[z.dir]) * o, qy - (DY[r] - side * DY[z.dir]) * o]
      const od = (d: Dir): number => {
        const along = Math.max(0, ex * UX[d]! + ey * UY[d]!)
        return Math.hypot(ex - UX[d]! * along, ey - UY[d]! * along)
      }
      return Math.min(od(opposite(z.dir)), od(k.skos))
    })
  }
  const r = turn(z.dir, 2)
  const at = (z.rola === 'skos' ? rzad(z.przekroj.wide, z.kol) : z.kol + 0.5 - half) + (px - x - 0.5) * UX[r]! + (py - y - 0.5) * UY[r]!
  return osie.map(o => Math.abs(at - o))
}

/** Jak daleko od osi najbliższego toru w alei leży punkt `px, py` pola `x, y`. Null, gdy to nie taka aleja. */
export function odOsi(view: Pick<TramView, 'pasy'>, x: number, y: number, px = x + 0.5, py = y + 0.5): number | null {
  const far = odTorow(view, x, y, px, py)
  return far && Math.min(...far)
}

/** Który z torów alei leży najbliżej środka pola: 0 z lewej strony drogi, 1 z prawej. Null, gdy pole to pas dla aut albo nie aleja. */
export function torAlei(view: Pick<TramView, 'pasy'>, x: number, y: number): number | null {
  const far = odTorow(view, x, y, x + 0.5, y + 0.5)
  const best = far ? Math.min(...far) : 1
  return best < 0.5 ? far!.indexOf(best) : null
}

/** Ten sam tor licząc od lewej ręki jadącego w stronę `d`. Zapis łuku, skosu i załamania ma własny kierunek, więc numery się odwracają. */
export function torOdLewej(view: Pick<TramView, 'pasy'>, x: number, y: number, d: Dir): number | null {
  const nr = torAlei(view, x, y)
  const z = czytaj(view.pasy?.(x, y) ?? 0)
  if (nr === null || !z || !('przekroj' in z)) return null
  const wzdluz = z.rola === 'luk' ? turn(z.dir, z.prawo ? 1 : -1) : z.dir
  return Math.abs(turnBetween(wzdluz, d)) <= 2 ? nr : osieTorow(z.przekroj).length - 1 - nr
}

const naOsi = (view: TramView, x: number, y: number): boolean => (odOsi(view, x, y) ?? 1) < 0.5

/** Środek alei z torowiskiem: droga niby tu jest, ale żadne auto na nią nie wjedzie */
function srodekAlei(view: TramView, x: number, y: number, tram: number): boolean {
  if (!naOsi(view, x, y)) return false
  const z = czytaj(view.pasy?.(x, y) ?? 0)
  // Na skos przejeżdża się z jednego toru alei na drugi, nadal z dala od aut
  if (z?.rola === 'prosta' || z?.rola === 'skos')
    return dirsOf(tram).every(d => (d & 3) === (z.dir & 3) || naOsi(view, x + DX[d], y + DY[d]))
  if (z?.rola === 'zalom') return dirsOf(tram).every(d => d === opposite(z.dir) || naOsi(view, x + DX[d], y + DY[d]))
  if (z?.rola !== 'luk') return false
  // Na łuku tor biegnie po ćwiartce koła, a z kwadratu wychodzi już prosto
  const n = z.przekroj.wide + z.przekroj.luk
  return dirsOf(tram).every(d => {
    const [dx, dy] = [z.dx + DX[d], z.dy + DY[d]]
    return dx < 0 || dy < 0 || dx >= n || dy >= n || naOsi(view, x + DX[d], y + DY[d])
  })
}
/** Przystanek w alei leży między torem a pasami, więc jest wysepką: auta jadą dalej, a ludzie dochodzą po zebrze */
export const naWysepce = (view: TramView, s: {x: number; y: number; waski?: true}): boolean =>
  s.waski === true && srodekAlei(view, s.x, s.y, view.tram(s.x, s.y))

export function ukladAt(view: TramView, x: number, y: number): Uklad | null {
  // Kto jedzie wiaduktem, ten z ulicą pod spodem nie ma nic wspólnego
  const tram = dol(view.wiadukt?.(x, y), 'tram', view.tram(x, y))
  if (!tram) return null
  const road = view.road(x, y)
  // Przez wyspę ronda tor biegnie w bruku, bo dookoła jeżdżą auta
  if (!road && view.spis?.wyspa(x, y)) return 'jezdnia'
  if (!road || srodekAlei(view, x, y, tram)) return 'wydzielone'
  return crossesCleanly(tram, road) ? 'przejazd' : 'jezdnia'
}

/** Pola na sekundę. Wydzielone nie ma limitu, dlatego opłaca się je budować. */
export const TEMPO: Record<Uklad, number> = {jezdnia: 3.2, przejazd: 4.5, wydzielone: Infinity}
/** Im pewniej rogatki zatrzymują auta, tym mniej tramwaj musi zwalniać. D to przejazd, przy którym nic nie stoi. */
export const TEMPO_ROGATEK: Record<CrossingCategory, number> = {D: TEMPO.przejazd, C: 5.5, B: 7, A: Infinity, W: Infinity}
/** W ciasnym łuku między krawężnikami piszczy nawet przy tylu */
export const TEMPO_LUKU = 2.2

/** Najszybciej, jak tramwaj przejedzie pole, na które wjeżdża w stronę `into`, a wyjeżdża w stronę `out` */
export function tempoAt(view: TramView, x: number, y: number, into: Dir | undefined, out: Dir | undefined): number {
  const sharp = into !== undefined && out !== undefined && Math.abs(turnBetween(into, out)) > 1
  const uklad = ukladAt(view, x, y)
  const rogatki = uklad && view.crossings?.get(tileKey(x, y))?.category
  const ulica = rogatki ? TEMPO_ROGATEK[rogatki] : uklad ? TEMPO[uklad] : Infinity
  return Math.min(sharp ? TEMPO_LUKU : Infinity, ulica)
}

// --- Skrzyżowania ---

export type Znak = 'brak' | 'pierwszenstwo' | 'ustap'

export interface Uczestnik {
  kto: 'auto' | 'tramwaj'
  /** Kierunek jazdy przed skrzyżowaniem i za nim */
  z: Dir
  do: Dir
  znak?: Znak
  /** Null, gdy świateł nie ma */
  swiatlo?: Swiatlo | null
  /** Już jest na rondzie, a nie dopiero na nie wjeżdża */
  naRondzie?: boolean
  /** Wyjeżdża z pętli, zajezdni albo z posesji */
  zPetli?: boolean
}

const skret = (p: Uczestnik): number => turnBetween(p.z, p.do)

/** Czy drogi dwóch pojazdów w ogóle się przetną */
export function przecinaja(a: Uczestnik, b: Uczestnik): boolean {
  // Tramwaj jedzie środkiem, więc z autem przed sobą i obok siebie zawsze dzieli jezdnię, gdy któreś skręca
  if (a.z === b.z) return a.do !== b.do && (a.kto !== b.kto || a.kto === 'tramwaj')
  if (opposite(a.z) === b.z) {
    if (a.kto === 'auto' && b.kto === 'auto') return skret(a) < 0 || skret(b) < 0
    return skret(a) !== 0 || skret(b) !== 0
  }
  return !(skret(a) > 0 && skret(b) > 0)
}

/** Czy `a` ma przepuścić `b`. Gdy obaj musieliby czekać na siebie, tramwaj jedzie pierwszy. */
export function ustepuje(a: Uczestnik, b: Uczestnik): boolean {
  if (!przecinaja(a, b)) return false
  if (a.swiatlo === 'czerwone') return true
  if (b.swiatlo === 'czerwone') return false
  if (a.zPetli !== b.zPetli && (a.zPetli || b.zPetli)) return a.zPetli === true
  const rail = a.kto !== b.kto
  if (a.swiatlo && b.swiatlo) {
    // Oba mają zielone: skręcający tramwaj przepuszcza auta jadące prosto, a poza tym jest pierwszy
    if (rail) {
      const [tram, auto] = a.kto === 'tramwaj' ? [a, b] : [b, a]
      const tramFirst = skret(tram) === 0 || skret(auto) !== 0
      return tramFirst === (a === auto)
    }
    return zLewej(a, b)
  }
  if (a.naRondzie !== b.naRondzie && (a.naRondzie || b.naRondzie)) {
    // Zjeżdżający z ronda tramwaj ma pierwszeństwo, a wjeżdżający czeka, jeśli stoi przed nim trójkąt
    const entering = a.naRondzie ? b : a
    if (entering.znak === 'ustap') return a === entering
    if (rail) return a.kto === 'auto'
  }
  const [wazny, inny] = [ranga(a.znak), ranga(b.znak)]
  if (wazny !== inny) return wazny < inny
  if (rail) return a.kto === 'auto'
  return zLewej(a, b)
}

const ranga = (z: Znak = 'brak'): number => (z === 'pierwszenstwo' ? 2 : z === 'brak' ? 1 : 0)

/** Dwa pojazdy tego samego rodzaju: prawa strona, a przy skręcie w lewo także ten z przeciwka */
function zLewej(a: Uczestnik, b: Uczestnik): boolean {
  if (opposite(a.z) === b.z) return skret(a) < 0 && skret(b) >= 0
  // `b` nadjeżdża z prawej, gdy jego kierunek jazdy jest obrócony względem mojego w lewo
  return turnBetween(a.z, b.z) < 0
}

/** Pieszy na pasach: auto przepuszcza także tego, kto dopiero wchodzi, a tramwaj tylko tego, kto już na nich jest */
export const przepuszczaPieszego = (kto: Uczestnik['kto'], pieszy: 'wchodzi' | 'na-pasach'): boolean =>
  kto === 'auto' || pieszy === 'na-pasach'

/** Przystanek, na którym wysiada się prosto na jezdnię albo na podniesiony pas */
export interface Postoj {
  /** Wysepka albo osobny peron: auta jadą dalej */
  wyspa: boolean
  tramwaj: 'jedzie' | 'dojezdza' | 'stoi'
  /** Czy ktoś jest jeszcze na jezdni między drzwiami a chodnikiem */
  ludzie: boolean
}

/** Czy auto ma stanąć przed przystankiem. Pusta jezdnia przy stojącym tramwaju pozwala przejechać, ale powoli. */
export const stajePrzyPrzystanku = (p: Postoj): 'stoi' | 'powoli' | 'jedzie' =>
  p.wyspa || p.tramwaj === 'jedzie' ? 'jedzie' : p.ludzie || p.tramwaj === 'dojezdza' ? 'stoi' : 'powoli'

// --- Światła ---

/** Sygnalizator dla tramwaju: białe kreski zamiast kolorów. Pionowa znaczy jazdę, pozioma stój. */
export type Kreska = 'jedz' | 'zaraz-stoj' | 'stoj' | 'zaraz-jedz'

export const ZOLTE = 1100
/** Tyle wszyscy mają czerwone, żeby ostatni zdążył zjechać */
const PUSTE = 600

/** Róg skrzyżowania ze światłami, do którego należy pole; po nim rozpoznaje się całe skrzyżowanie. Null, gdy świateł nie ma. */
export function zeSwiatlami(mapa: MapaPasow, x: number, y: number): Point | null {
  const p = mapa.ziemia(x, y)
  return p?.ramiona?.some(a => a.znak === 'swiatla') ? p : null
}

/** Światła dzielą kierunki na dwie osie; na skrzyżowaniu skosów osią jest skos */
const pionowo = (d: Dir): boolean => (d & 2) === 0

/** Tramwaj zgłosił się pętlą w torze i światła zmieniają się dla niego */
export interface Wezwanie {
  /** Kto wzywa i w którą stronę jedzie */
  kto: number
  d: Dir
  /** Skręca, więc na czas przejazdu wszyscy inni mają czerwone */
  skret: boolean
  od: number
  /** Kiedy zjechał ze skrzyżowania; null = jeszcze jedzie */
  do: number | null
  ostatnio: number
}

/** Od kiedy tramwaj ma wolną drogę: od razu, gdy trafił na zielone, a jak nie, to po zdjęciu ruchu z poprzecznej */
export function gotowe(w: Wezwanie, x: number, y: number): number {
  const mine = swiatloDla(x, y, w.d, w.od)
  if (mine === 'zielone' && !w.skret) return w.od
  return w.od + ZOLTE + PUSTE
}

/** Światło dla aut jadących w stronę `d` */
export function swiatlo(x: number, y: number, d: Dir, time: number, w?: Wezwanie | null): Swiatlo {
  const plan = swiatloDla(x, y, d, time)
  if (!w || time < w.od) return plan
  const along = pionowo(d) === pionowo(w.d)
  const before = swiatloDla(x, y, d, w.od)
  const koniec = w.do ?? Infinity
  if (time >= koniec) {
    if (time >= koniec + ZOLTE + PUSTE) return plan
    // Zamiast przeskoczyć na środek planu, światła gasną po kolei
    if (!along || w.skret) return 'czerwone'
    return plan === 'zielone' ? 'zielone' : time < koniec + ZOLTE ? 'zolte' : 'czerwone'
  }
  const start = gotowe(w, x, y)
  if (time >= start) return along && !w.skret ? 'zielone' : 'czerwone'
  if (before === 'czerwone') return 'czerwone'
  return time < w.od + ZOLTE ? 'zolte' : 'czerwone'
}

/** Co pokazuje sygnalizator tramwajowy patrzącym w stronę `d` */
export function kreska(x: number, y: number, d: Dir, time: number, w?: Wezwanie | null): Kreska {
  if (w && w.d === d && time >= w.od && time < (w.do ?? Infinity)) {
    const start = gotowe(w, x, y)
    return time >= start ? 'jedz' : time >= start - PUSTE ? 'zaraz-jedz' : 'stoj'
  }
  const s = swiatlo(x, y, d, time, w)
  return s === 'zielone' ? 'jedz' : s === 'zolte' ? 'zaraz-stoj' : 'stoj'
}

/** Tyle pól przed skrzyżowaniem leży pętla, która wzywa zielone */
export const PETLA = 7
/** Po takiej ciszy tramwaju już tam nie ma */
const CISZA = 700
/** Tramwaj, który utknął, nie zablokuje skrzyżowania na zawsze */
const NAJDLUZEJ = 16_000
const KARA = 5000

/**
 * Wezwania ze wszystkich skrzyżowań. Serwer i klient prowadzą własne, bo obaj znają ruch tramwajów, i dochodzą do tego samego
 * z dokładnością do ułamka sekundy.
 */
export class Wezwania {
  readonly #all = new Map<number, Wezwanie>()
  /** Za długo blokował: przez chwilę nie wzywa */
  readonly #late = new Map<number, number>()

  /** Tramwaj `kto` zbliża się do skrzyżowania albo na nim jest */
  prosi(x: number, y: number, kto: number, z: Dir, na: Dir, time: number): void {
    const key = tileKey(x, y)
    const w = this.at(x, y, time)
    if (w && w.do === null) {
      const same = w.kto === kto || (!w.skret && z === na && pionowo(w.d) === pionowo(z))
      if (same) w.ostatnio = time
      return
    }
    if (w || (this.#late.get(kto) ?? 0) > time) return
    this.#all.set(key, {kto, d: z, skret: z !== na, od: time, do: null, ostatnio: time})
  }

  /** Aktualne wezwanie; przy okazji zamyka te, o których tramwaj zapomniał */
  at(x: number, y: number, time: number): Wezwanie | null {
    const key = tileKey(x, y)
    const w = this.#all.get(key)
    if (!w) return null
    if (w.do === null) {
      if (time - w.od > NAJDLUZEJ) {
        w.do = time
        this.#late.set(w.kto, time + KARA)
      } else if (time - w.ostatnio > CISZA) w.do = w.ostatnio + CISZA
    }
    if (w.do !== null && time >= w.do + ZOLTE + PUSTE) {
      this.#all.delete(key)
      return null
    }
    return w
  }

  /** Raz na jakiś czas: zapomina to, o co nikt nie pyta */
  sprzataj(time: number): void {
    for (const key of this.#all.keys()) {
      const p = tileOf(key)
      this.at(p.x, p.y, time)
    }
    for (const [kto, until] of this.#late) if (until < time) this.#late.delete(kto)
  }

  get size(): number {
    return this.#all.size
  }
}

export interface Napotkane {
  /** Róg skrzyżowania */
  x: number
  y: number
  z: Dir
  na: Dir
  /** Droga od czoła do krawędzi skrzyżowania; ujemna, gdy czoło już na nim jest albo za nim */
  far: number
}

/** Skrzyżowania ze światłami pod składem i do `reach` pól przed nim. Szerokie zajmuje kilka pól, ale staje się przed nim raz. */
export function* skrzyzowania(m: Motion, length: number, reach: number, lit: (x: number, y: number) => Point | null): Generator<Napotkane> {
  let {x, y} = m
  let far = -m.d
  for (let i = 0; i < m.seg; i++) far -= segmentLength(m, i)
  let now: Napotkane | null = null
  for (let i = 0; i <= m.dirs.length && (far < reach || now); i++) {
    const size = segmentLength(m, i)
    const z = m.dirs[i - 1] ?? m.dirs[i]
    const at = z !== undefined && far + size > -length ? lit(x, y) : null
    if (now && (!at || at.x !== now.x || at.y !== now.y)) {
      yield now
      now = null
    }
    if (at && now) now.na = m.dirs[i] ?? now.na
    else if (at && far < reach) now = {x: at.x, y: at.y, z: z!, na: m.dirs[i] ?? z!, far}
    far += size
    const d = m.dirs[i]
    if (d === undefined) break
    x += DX[d]
    y += DY[d]
  }
  if (now) yield now
}

// --- Tory obok siebie ---

const wzdluz = (mask: number, d: Dir): boolean => hasDir(mask, d) || hasDir(mask, opposite(d))

/**
 * Drugi tor tej samej linii: równoległy, na sąsiednim polu. Ruch jest prawostronny, więc dla jadących w stronę `d`
 * drugi tor leży po lewej. Dodatnia strona to prawa, ujemna lewa, a zero oznacza pojedynczy tor.
 */
export function drugiTor(view: Pick<TramView, 'tram'>, x: number, y: number, d: Dir): -1 | 0 | 1 {
  if (d & 1) return 0
  const at = (s: number): number => view.tram(x - DY[d] * s, y + DX[d] * s)
  const [right, left] = [wzdluz(at(1), d), wzdluz(at(-1), d)]
  return right === left ? 0 : right ? 1 : -1
}

/** Jedzie lewym torem, czyli pod prąd */
export const podPrad = (view: Pick<TramView, 'tram'>, x: number, y: number, d: Dir): boolean => drugiTor(view, x, y, d) === 1

/** Ślepy koniec toru: kierunek, w którym tor by biegł dalej, albo null */
export function slepyKoniec(mask: number): Dir | null {
  return countDirs(mask) === 1 ? opposite(dirsOf(mask)[0]!) : null
}
