import {distance, type Point, tileKey} from '../../shared/geo.ts'
import type {Station} from '../types.ts'
import type {World} from '../world.ts'

/** Tylu sąsiadów sprawdza nowy przystanek, zanim uzna, że stoi na odludziu */
const PROBY = 5

/** Czy dojedzie się stąd na przystanek, nie nadkładając za bardzo; null znaczy, że jeszcze się liczy i trzeba zapytać jeszcze raz */
type Szukaj = (from: Point, to: Station, most: number) => boolean | null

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
      this.#nieaktualne = true
      // Ktoś właśnie go postawił i patrzy, co z tego wyszło; po starcie serwera kolejka jest długa i czeka na swoje takty
      if (this.#nowe.size < 3) this.#lacz(s)
    }
    return this.#grupa(s.id)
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
    if (new Set(near.map(s => this.#grupa(s.id))).size < 2) return
    // O kogo nikt jeszcze nie pytał, ten trafi do kolejki przy pierwszym pytaniu
    for (const s of near.filter(o => this.#pary.has(o.id)).slice(0, 4 * PROBY)) this.#nowe.add(s.id)
  }

  cut([at]: readonly Point[]): void {
    if (!at) return
    for (const s of this.#wokol(at, this.#daleko)) for (const o of this.#pary.get(s.id) ?? []) if (o > s.id) this.#sprawdz.push([s.id, o])
  }

  /** Po trochu w każdym takcie */
  step(ms: number): void {
    if (!this.#nowe.size && !this.#sprawdz.length) return
    const until = performance.now() + ms
    do {
      const para = this.#sprawdz.pop()
      if (para) {
        const [a, b] = [this.#stop(para[0]), this.#stop(para[1])]
        const jest = a && b ? this.#droga(a, b) : false
        if (jest === false) this.#rozlacz(...para)
        else if (jest === null) this.#sprawdz.push(para)
        continue
      }
      const [id] = this.#nowe
      if (id === undefined) break
      const s = this.#stop(id)
      if (s) this.#lacz(s)
      else this.#nowe.delete(id)
    } while (performance.now() < until)
  }

  #stop(id: number | undefined): Station | undefined {
    const s = this.#world.stations.get(id ?? -1)
    return s?.layer === this.#layer ? s : undefined
  }

  #droga(a: Point, b: Station): boolean | null {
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
    const s = near.find(o => this.#droga(at, o))
    return s ? this.of(s.x, s.y) : 0
  }

  #lacz(s: Station): void {
    if (!this.#pary.has(s.id)) {
      this.#pary.set(s.id, new Set())
      this.#nieaktualne = true
    }
    const failed = new Set<number>()
    let left = PROBY
    for (const o of this.#wokol(s, this.#daleko)) {
      if (o === s || !this.#pary.has(o.id)) continue
      const group = this.#grupa(o.id)
      if (group === this.#grupa(s.id) || failed.has(group)) continue
      const jest = this.#droga(s, o)
      // Jeszcze się liczy: ten przystanek zostaje w kolejce
      if (jest === null) return
      if (jest) {
        this.#pary.get(s.id)!.add(o.id)
        this.#pary.get(o.id)!.add(s.id)
        this.#nieaktualne = true
      } else failed.add(group)
      if (!--left) break
    }
    this.#nowe.delete(s.id)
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
