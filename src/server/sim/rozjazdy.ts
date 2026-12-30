import {type Dir, DX, DY, opposite, PIETRO_TORU, type Point, tileIndex, tileKey, turn, turnBetween} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {exits, type Szyny} from '../../shared/rail.ts'
import type {Chunk, World} from '../world.ts'
import {POCIAG, semaforNa} from '../znaki.ts'

const MAX_VISITED = 400_000
/** Samo zaczęcie szukania kosztuje tyle, co obejrzenie tylu pól */
const NA_ROZRUCH = 800
/** W którą stronę od toru leży drugi tor pary: obok prostego zawsze z boku, a obok skośnego także o jedno pole w poziomie albo w pionie */
const OBOK = [2]
const OBOK_SKOSEM = [1, 3, 2]
/** Pętla bez ani jednego rozjazdu nie ma końca */
const MAX_RUN = 4096
/** O tyle pól dłuższą drogę warto wybrać, żeby nie jechać pod prąd semaforów */
const WRONG_WAY = 25
/** Rozjazdy, których już nie ma, zostają w spisie; gdy zapamiętane tory mają razem tyle pól, zaczyna się od nowa */
const NAJWIECEJ_POL = 1_000_000
/** Osobno od miejsc, z których ktoś ruszał: mógł stać na każdym polu, a drugi raz rusza się zwykle tylko z peronu */
const NAJWIECEJ_POL_STARTU = 200_000

/** Co jeszcze wpływa na trasę oprócz odległości */
export interface RouteRules {
  /** Dodatkowy koszt pola o tym kluczu toru. Pyta się tylko o te, na których ktoś stoi. */
  extra?: (key: number) => number
  /** Pola, na które właściciel nie wpuszcza jadących w kierunku `d` */
  closed?: ((x: number, y: number, d: Dir | null) => boolean) | null
  /** Dopłata za jazdę w tę stronę: tramwaj trzyma się prawego toru */
  against?: (x: number, y: number, d: Dir) => number
  /**
   * Dopłata za wjazd na odcinek długi na `ile` pól, którym inni jeżdżą naprzeciw. Pyta się raz, przy jego pierwszym polu.
   * `lewy` to jaka jego część biegnie obok drugiego toru po lewej stronie (1), a jaka po prawej (-1).
   */
  prad?: (key: number, d: Dir, ile: number, lewy: number) => number
  /** Na próbę: którędy by się jechało, gdyby nie było znaków kierunku */
  bezZnakow?: true
}

/** Tor bez ani jednego wyboru, przejeżdżany w jedną stronę: od rozjazdu do następnego rozjazdu albo do końca toru */
interface Przelot {
  /** Pole, z którego się wyjeżdża */
  x: number
  y: number
  dirs: Dir[]
  /** Klucze toru kolejnych pól */
  keys: number[]
  /** Koszt wjazdu na nie razem z zakrętem; pierwszy zakręt zależy od tego, skąd się przyjechało */
  koszt: number[]
  /** Kara za wjazd pod prąd semafora */
  kara: number[]
  /** Ile pól od początku ma nad sobą drut */
  drut: number
  /** 1 na lewym torze pary, -1 na prawym, 0 tam, gdzie obok nie ma drugiego toru */
  lewy: number
  /** Znak kierunku pozwala jeździć tędy tylko w przeciwną stronę */
  zakaz: boolean
  /** Gdzie w tablicach ze znakami są te pola */
  znaki: Uint16Array[]
  pola: number[]
  /** Null na końcu toru */
  dalej: Rozjazd | null
  /** Kawałki, przez które biegnie, i to, kiedy ostatnio coś się w nich zmieniło */
  kawalki: Chunk[]
  wersje: number[]
  /** Którym szukaniem i jak tanio ktoś tu już wjechał */
  nr: number
  g: number
}

/** Miejsce z wyborem razem z kierunkiem, w którym się na nie wjechało */
interface Rozjazd {
  x: number
  y: number
  d: Dir
  wyjscia: Przelot[]
  zakrety: number[]
  kawalek: Chunk | null
  wersja: number
  nr: number
  g: number
  /** Skąd i którym torem tu najtaniej, a na celu także ile pól tego toru się przejechało */
  skad: Rozjazd | null
  tor: Przelot | null
  ile: number
}

const pusty = (x: number, y: number, d: Dir): Rozjazd => ({
  x,
  y,
  d,
  wyjscia: [],
  zakrety: [],
  kawalek: null,
  wersja: -1,
  nr: 0,
  g: 0,
  skad: null,
  tor: null,
  ile: 0
})

const swiezy = ({kawalki, wersje}: Przelot): boolean => {
  for (let i = 0; i < kawalki.length; i++) if (kawalki[i]!.tory !== wersje[i]) return false
  return true
}

/**
 * Mapa samych rozjazdów. Na zwykłej sieci rozjazd jest co kilkadziesiąt pól, więc szukanie trasy skacze od jednego do
 * drugiego, zamiast czytać pole po polu. Tory między nimi zapamiętuje, dopóki nikt niczego tam nie zmieni.
 */
export class Rozjazdy {
  readonly #world: World
  readonly #layer: Szyny
  readonly #przeloty = new Map<number, Przelot>()
  readonly #starty = new Map<number, Przelot>()
  /** Ile pól mają razem jedne i drugie */
  #pola = 0
  #polaStartu = 0
  readonly #rozjazdy = new Map<number, Rozjazd>()
  #nr = 0
  /** Ile pól obejrzały dotąd wszystkie szukania. W przeciwieństwie do zegara na każdym komputerze wychodzi tyle samo. */
  praca = 0
  /** Koszt ostatnio znalezionej trasy, razem z karami */
  koszt = 0

  constructor(world: World, layer: Szyny) {
    this.#world = world
    this.#layer = layer
  }

  #rozjazd(x: number, y: number, d: Dir): Rozjazd {
    const key = tileKey(x, y) * 8 + d
    let r = this.#rozjazdy.get(key)
    if (!r) this.#rozjazdy.set(key, (r = pusty(x, y, d)))
    return r
  }

  #wyjscia(r: Rozjazd): Przelot[] {
    if (r.kawalek?.tory !== r.wersja) {
      const out = exits(this.#world.mask(this.#layer, r.x, r.y, r.d), r.d)
      r.wyjscia = out.map(d => this.#przelot(r.x, r.y, d))
      r.zakrety = out.map(d => Math.abs(turnBetween(r.d, d)) * 0.1)
      r.kawalek = this.#world.kawalek(r.x, r.y)
      r.wersja = r.kawalek.tory
    }
    for (let i = 0; i < r.wyjscia.length; i++) {
      const p = r.wyjscia[i]!
      if (!swiezy(p)) r.wyjscia[i] = this.#przelot(p.x, p.y, p.dirs[0]!)
    }
    return r.wyjscia
  }

  #przelot(x: number, y: number, first: Dir): Przelot {
    const key = tileKey(x, y) * 8 + first
    const old = this.#przeloty.get(key)
    if (old && swiezy(old)) return old
    const p = this.#wytycz(x, y, first)
    this.#pola += p.keys.length - (old?.keys.length ?? 0)
    this.#przeloty.set(key, p)
    return p
  }

  #start(x: number, y: number, first: Dir): Przelot {
    const key = tileKey(x, y) * 8 + first
    const rozjazd = this.#przeloty.get(key)
    if (rozjazd && swiezy(rozjazd)) return rozjazd
    const old = this.#starty.get(key)
    if (old && swiezy(old)) return old
    if (this.#polaStartu > NAJWIECEJ_POL_STARTU) {
      this.#starty.clear()
      this.#polaStartu = 0
    }
    const p = this.#wytycz(x, y, first)
    this.#polaStartu += p.keys.length - (this.#starty.get(key)?.keys.length ?? 0)
    this.#starty.set(key, p)
    return p
  }

  #wytycz(x: number, y: number, first: Dir): Przelot {
    const w = this.#world
    const {znaki} = w
    const p: Przelot = {
      x,
      y,
      dirs: [],
      keys: [],
      koszt: [],
      kara: [],
      drut: Infinity,
      lewy: 0,
      zakaz: w.zakaz(this.#layer, x, y, first) !== null,
      znaki: [],
      pola: [],
      dalej: null,
      kawalki: [],
      wersje: [],
      nr: 0,
      g: 0
    }
    const byl = (c: Chunk): void => {
      if (p.kawalki.includes(c)) return
      p.kawalki.push(c)
      p.wersje.push(c.tory)
    }
    byl(w.kawalek(x, y))
    let d = first
    let bend = 0
    for (let n = 0; n < MAX_RUN; n++) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      byl(w.kawalek(nx, ny))
      if (p.drut === Infinity && !w.drut(this.#layer, nx, ny, d)) p.drut = n
      p.dirs.push(d)
      p.keys.push(w.klucz(this.#layer, nx, ny, d))
      p.koszt.push((d & 1 ? Math.SQRT2 : 1) + bend * 0.1)
      p.kara.push(znaki.at(nx, ny) & semaforNa(opposite(d)) && !(znaki.at(x, y) & semaforNa(d)) ? WRONG_WAY : 0)
      p.lewy += this.#obok(nx, ny, d, 1) - this.#obok(nx, ny, d, -1)
      p.znaki.push(znaki.komorka(nx, ny))
      p.pola.push(tileIndex(nx, ny))
      x = nx
      y = ny
      const on = w.mask(this.#layer, x, y, d) & ~(1 << opposite(d))
      if (on & (on - 1) || n === MAX_RUN - 1) {
        p.dalej = this.#rozjazd(x, y, d)
        break
      }
      if (!on) break
      const next = (31 - Math.clz32(on)) as Dir
      bend = Math.abs(turnBetween(d, next))
      if (bend > 2) break
      d = next
    }
    p.lewy /= p.keys.length
    // Tablica, do której się dopisuje, rośnie na zapas, a tych jest dużo i żyją długo
    for (const k of ['dirs', 'keys', 'koszt', 'kara', 'znaki', 'pola'] as const) p[k] = p[k].slice() as never
    return p
  }

  /** Czy tuż obok, po prawej (1) albo po lewej (-1) jadącego w kierunku `d`, biegnie drugi taki sam tor */
  #obok(x: number, y: number, d: Dir, strona: 1 | -1): number {
    for (const o of d & 1 ? OBOK_SKOSEM : OBOK) {
      const bok = turn(d, o * strona)
      if (this.#world.mask(this.#layer, x + DX[bok], y + DY[bok]) & (1 << d)) return 1
    }
    return 0
  }

  /**
   * Najkrótsza trasa z pola, na którym można ruszyć w kierunkach `starts`, jako kolejne kierunki. Nie szuka dróg droższych
   * niż `most`: 'dalej' znaczy, że taka jeszcze może być.
   */
  szukaj(
    from: Point,
    starts: readonly Dir[],
    to: Point,
    electric: boolean,
    {extra, closed, against, prad, bezZnakow}: RouteRules,
    most: number,
    podZnak = false
  ): Dir[] | null | 'dalej' {
    if (this.#pola > NAJWIECEJ_POL) {
      this.#przeloty.clear()
      this.#rozjazdy.clear()
      this.#starty.clear()
      this.#pola = this.#polaStartu = 0
    }
    this.praca += NA_ROZRUCH
    const nr = ++this.#nr
    const cel = tileKey(to.x, to.y)
    const cele = new Map<Dir, Rozjazd>()
    const otwarte: Rozjazd[] = []
    const heap = new MinHeap()
    const guess = (x: number, y: number): number => {
      const dx = Math.abs(x - to.x)
      const dy = Math.abs(y - to.y)
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy)
    }
    const dojazd = (r: Rozjazd, g: number, skad: Rozjazd | null, tor: Przelot, ile: number): void => {
      if (r.nr === nr && g >= r.g) return
      r.nr = nr
      r.g = g
      r.skad = skad
      r.tor = tor
      r.ile = ile
      otwarte.push(r)
      heap.push(otwarte.length - 1, g + guess(r.x, r.y))
    }
    const jedz = (p: Przelot, g: number, skad: Rozjazd | null, zakret: number): void => {
      // Kto stoi pod prąd znaku, dojedzie nim do najbliższej zwrotnicy, ale na następny taki odcinek już nie wjedzie
      if (p.zakaz && !bezZnakow && (skad || !podZnak)) return
      const {dirs, keys, koszt, kara, znaki, pola} = p
      const n = electric ? Math.min(p.drut, keys.length) : keys.length
      this.praca += n
      let {x, y} = p
      for (let i = 0; i < n; i++) {
        const d = dirs[i]!
        const key = keys[i]!
        if (closed || against) {
          const [nx, ny] = [x + DX[d], y + DY[d]]
          if (closed?.(nx, ny, d) && !closed(x, y, d)) return
          x = nx
          y = ny
        }
        g += i ? koszt[i]! : koszt[0]! + zakret
        if (extra && znaki[i]![pola[i]!]! & POCIAG) g += extra(key)
        if (against) g += against(x, y, d)
        g += kara[i]!
        if (!i) {
          if (prad) g += prad(key, d, n, p.lewy)
          // Na rozjazd wjeżdża się z kilku stron, a dalej wszyscy jadą tym samym torem: wystarczy raz, najtaniej
          if (p.nr === nr && g >= p.g) return
          p.nr = nr
          p.g = g
        }
        if ((key & (PIETRO_TORU - 1)) === cel) {
          let r = cele.get(d)
          if (!r) cele.set(d, (r = pusty(to.x, to.y, d)))
          return dojazd(r, g, skad, p, i + 1)
        }
      }
      if (n === keys.length && p.dalej) dojazd(p.dalej, g, skad, p, n)
    }
    for (const d of starts) jedz(this.#start(from.x, from.y, d), 0, null, 0)
    for (let visited = 0; heap.size && visited < MAX_VISITED; visited++) {
      const r = otwarte[heap.pop()]!
      if (r.x === to.x && r.y === to.y) return this.#trasa(r)
      if (r.g + guess(r.x, r.y) > most) return 'dalej'
      const {g} = r
      const wyjscia = this.#wyjscia(r)
      for (let i = 0; i < wyjscia.length; i++) jedz(wyjscia[i]!, g, r, r.zakrety[i]!)
    }
    return null
  }

  #trasa(goal: Rozjazd): Dir[] {
    this.koszt = goal.g
    const tory: Rozjazd[] = []
    for (let r: Rozjazd | null = goal; r; r = r.skad) tory.push(r)
    const out: Dir[] = []
    for (let i = tory.length - 1; i >= 0; i--) {
      const {tor, ile} = tory[i]!
      for (let k = 0; k < ile; k++) out.push(tor!.dirs[k]!)
    }
    return out
  }
}
