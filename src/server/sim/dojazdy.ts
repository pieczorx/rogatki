import {distance, type Point, tileKey} from '../../shared/geo.ts'
import type {Station} from '../types.ts'
import type {World} from '../world.ts'

/** Tylu sąsiadów sprawdza nowy przystanek, zanim uzna, że stoi na odludziu */
const PROBY = 5
/** Tyle rat szukania w jednym takcie wolno zrobić od razu, bo ktoś właśnie postawił przystanek i patrzy, co z tego wyszło */
const OD_RAZU = {bus: 12, woda: 3} as const
/** Przy tak długiej kolejce, czyli po starcie serwera, takt poświęca jej więcej czasu */
const KOLEJKA = 20
const NA_KOLEJKE = 5

/** Czy dojedzie się stąd na przystanek, nie nadkładając za bardzo; liczy na raty */
type Szukaj = (from: Point, to: Station, most: number) => Generator<void, boolean>

/**
 * Które przystanki autobusowe mają do siebie dojazd, a które przystanie dopłynięcie. Drogi i morza łączą cały świat, więc nie da się ich pomalować od końca
 * do końca tak jak torów: zapamiętane są tylko pary sąsiadów, między którymi droga jest, a grupa to wszystko, co się z nich składa.
 */
export class Dojazdy {
  readonly #world: World
  readonly #szukaj: Szukaj
  readonly #layer: 'bus' | 'woda'
  /** Dalej niż tyle pól nikt nie szuka sąsiada: taki kurs trwałby pół dnia */
  readonly #daleko: number
  readonly #pary = new Map<number, Set<number>>()
  /** Komu trzeba jeszcze znaleźć sąsiada */
  readonly #nowe = new Set<number>()
  /** Z nich ci, o których nic jeszcze nie wiadomo */
  readonly #nieznane = new Set<number>()
  /** Zaczęte szukanie i kogo dotyczy; `odNowa`, gdy ktoś w tym czasie zmienił drogę obok */
  #praca: {id: number; raty: Generator<void, void>; odNowa: boolean} | null = null
  #odRazu = 0
  /** Pary, obok których ktoś zerwał drogę */
  #sprawdz: [number, number][] = []
  #grupy = new Map<number, number>()
  /** Ile przystanków ma każda grupa */
  #ile = new Map<number, number>()
  #nieaktualne = false

  constructor(world: World, layer: 'bus' | 'woda', daleko: number, szukaj: Szukaj) {
    this.#world = world
    this.#layer = layer
    this.#daleko = daleko
    this.#szukaj = szukaj
  }

  /** Numer grupy; ujemny, dopóki nikt nie sprawdził, dokąd stąd da się dojechać, a zero tam, gdzie nie ma przystanku */
  of(x: number, y: number): number {
    const s = this.#stop(this.#world.stationAt.get(tileKey(x, y)))
    if (!s) return this.#obok(x, y)
    if (!this.#pary.has(s.id)) {
      this.#pary.set(s.id, new Set())
      this.#nowe.add(s.id)
      this.#nieznane.add(s.id)
      this.#nieaktualne = true
      // Po starcie serwera kolejka jest długa i czeka na swoje takty, bo nikt nie patrzy
      if (this.#nieznane.size <= KOLEJKA) while (this.#nowe.has(s.id) && this.#odRazu++ < OD_RAZU[this.#layer] && this.krok());
    }
    return this.#grupa(s.id)
  }

  /** Są przystanki, o których nie wiadomo jeszcze, dokąd z nich dojechać; tak jest przez chwilę po starcie serwera */
  get liczy(): boolean {
    return this.#nieznane.size > 0
  }

  /** Zmienia się, gdy do grupy dojdzie przystanek albo któryś z niej wypadnie */
  stamp(x: number, y: number): string {
    const group = this.of(x, y)
    return `${group}:${this.#ile.get(group) ?? 0}`
  }

  /** Doszła droga: przystanki, które dotąd były osobno, mogą już mieć dojazd */
  joined([at]: readonly Point[]): void {
    if (!at) return
    const near = this.#wokol(at, this.#daleko)
    this.#odNowa(near)
    if (new Set(near.map(s => this.#grupa(s.id))).size < 2) return
    // O kogo nikt jeszcze nie pytał, ten trafi do kolejki przy pierwszym pytaniu
    for (const s of near.filter(o => this.#pary.has(o.id)).slice(0, 4 * PROBY)) this.#nowe.add(s.id)
  }

  cut([at]: readonly Point[]): void {
    if (!at) return
    const near = this.#wokol(at, this.#daleko)
    this.#odNowa(near)
    for (const s of near) for (const o of this.#pary.get(s.id) ?? []) if (o > s.id) this.#sprawdz.push([s.id, o])
  }

  /** Kto w połowie szukania miał inną drogę, ten poszuka jeszcze raz, ale na końcu kolejki: inaczej ciągła budowa zatrzymałaby wszystkich */
  #odNowa(near: readonly Station[]): void {
    if (this.#praca && near.some(s => s.id === this.#praca!.id)) this.#praca.odNowa = true
  }

  /** Po trochu w każdym takcie */
  step(ms: number): void {
    this.#odRazu = 0
    const until = performance.now() + (this.#nieznane.size > KOLEJKA ? NA_KOLEJKE : ms)
    while (this.krok() && performance.now() < until);
  }

  /** Jedna rata szukania; false, gdy nie ma już czego szukać */
  krok(): boolean {
    if (!this.#praca) {
      const para = this.#sprawdz.pop()
      const id = para?.[0] ?? this.#nowe.values().next().value
      if (id === undefined) return false
      this.#praca = {id, raty: para ? this.#sprawdzPare(para) : this.#lacz(id), odNowa: false}
    }
    if (this.#praca.raty.next().done) this.#praca = null
    return true
  }

  *#sprawdzPare(para: [number, number]): Generator<void, void> {
    const [a, b] = [this.#stop(para[0]), this.#stop(para[1])]
    const jest = a && b ? yield* this.#droga(a, b) : false
    if (this.#praca?.odNowa) this.#sprawdz.unshift(para)
    else if (!jest) this.#rozlacz(...para)
  }
  #stop(id: number | undefined): Station | undefined {
    const s = this.#world.stations.get(id ?? -1)
    return s?.layer === this.#layer ? s : undefined
  }

  #droga(a: Point, b: Station): Generator<void, boolean> {
    return this.#szukaj(a, b, 40 + distance(a.x, a.y, b.x, b.y) * 2.5)
  }
  #wokol(at: Point, reach: number): Station[] {
    const out: Station[] = []
    for (const id of this.#world.stationGrid.near(at.x, at.y, reach)) {
      const s = this.#stop(id)
      if (s && distance(s.x, s.y, at.x, at.y) <= reach) out.push(s)
    }
    return out.sort((a, b) => distance(a.x, a.y, at.x, at.y) - distance(b.x, b.y, at.x, at.y))
  }

  /** Grupa pola drogi, przy którym nic jeszcze nie stoi */
  #obok(x: number, y: number): number {
    const at = {x, y}
    const near = this.#layer === 'bus' && this.#world.mask('bus', x, y) ? this.#wokol(at, this.#daleko / 2).slice(0, 2) : []
    for (const s of near) {
      const raty = this.#droga(at, s)
      for (let n = 0; n < OD_RAZU[this.#layer]; n++) {
        const {done, value} = raty.next()
        if (done && value) return this.of(s.x, s.y)
        if (done) break
      }
    }
    return 0
  }

  *#lacz(id: number): Generator<void, void> {
    const s = this.#stop(id)
    if (s && !this.#pary.has(id)) {
      this.#pary.set(id, new Set())
      this.#nieaktualne = true
    }
    const failed = new Set<number>()
    let left = PROBY
    for (const o of s ? this.#wokol(s, this.#daleko) : []) {
      if (o === s || !this.#pary.has(o.id)) continue
      const group = this.#grupa(o.id)
      if (group === this.#grupa(id) || failed.has(group)) continue
      const jest = yield* this.#droga(s!, o)
      // Ktoś w tym czasie zburzył jeden z nich
      if (!this.#pary.has(id) || !this.#stop(id)) break
      if (!this.#stop(o.id)) continue
      if (jest) {
        this.#pary.get(id)!.add(o.id)
        this.#pary.get(o.id)!.add(id)
        this.#nieaktualne = true
      } else failed.add(group)
      if (!--left) break
    }
    this.#nowe.delete(id)
    this.#nieznane.delete(id)
    if (this.#praca?.odNowa && this.#stop(id)) this.#nowe.add(id)
  }
  #rozlacz(a: number, b: number): void {
    this.#pary.get(a)?.delete(b)
    this.#pary.get(b)?.delete(a)
    for (const id of [a, b]) if (this.#pary.has(id)) this.#nowe.add(id)
    this.#nieaktualne = true
  }

  #grupa(id: number): number {
    // Zburzony przystanek mógł trzymać razem swoich sąsiadów
    for (const [one, pals] of this.#nieaktualne ? this.#pary : [])
      if (!this.#stop(one)) {
        this.#pary.delete(one)
        for (const o of pals) this.#rozlacz(one, o)
      }
    if (this.#nieaktualne) {
      this.#nieaktualne = false
      this.#grupy = new Map()
      this.#ile = new Map()
      for (const start of this.#pary.keys()) {
        if (this.#grupy.has(start)) continue
        const stack = [start]
        this.#grupy.set(start, start)
        let ile = 1
        while (stack.length)
          for (const o of this.#pary.get(stack.pop()!) ?? []) {
            if (this.#grupy.has(o)) continue
            this.#grupy.set(o, start)
            stack.push(o)
            ile++
          }
        this.#ile.set(start, ile)
      }
    }
    const group = this.#grupy.get(id) ?? id
    return this.#nowe.has(id) && !this.#pary.get(id)?.size ? -id : group
  }
}
