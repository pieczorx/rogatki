import type {Dir} from '../../shared/geo.ts'
import type {Motion} from '../../shared/motion.ts'
import type {Train} from '../types.ts'

/** Na kogo pociąg czeka i od kiedy */
export interface Wait {
  by: Train
  since: number
}

/** To, co pociąg pamięta o swojej jeździe. Nie przeżywa restartu: wystarczy, że zapyta semafory od nowa. */
export interface Trip {
  wait: Wait | null
  /** Czerwony semafor, przed którym stoi albo hamuje */
  red: {id: number; by: Train} | null
  /** Semafor, który gracz chce przejechać na czerwonym */
  defy: number | null
  /** Ma za sobą czerwone i odpowiada za to, co się teraz stanie */
  guilty: boolean
  /** Gotowy odjazd, który czeka na wolny tor */
  plan: {motion: Motion | null; route: Dir[]; version: number; tries: number} | null
  /** Komu ustępuje na mijance i jak długo */
  yields: {to: Train; until: number} | null
  /** Do kiedy po kraksie jedzie tak wolno, żeby zdążyć wyhamować przed wszystkim, co widzi */
  careful: number
}

/** Kto stoi na którym polu toru i kto ma je zarezerwowane. Kolej i tramwaj mają wspólną mapę, bo się przecinają. */
export class Occupancy {
  readonly on = new Map<number, Train[]>()
  readonly held = new Map<number, Train>()
  /** Pola, na których coś się zmieniło: od nich zależą światła */
  readonly changed = new Set<number>()
  /** Semafor -> pociąg, dla którego świeci na zielono */
  readonly granted = new Map<number, Train>()
  readonly waiting = new Set<Train>()
  /** Czyje tory są tylko dla właściciela */
  readonly closed = new Set<number>()
  /** Pola od semafora do następnego semafora i odwrotnie: które semafory pilnują pola */
  readonly sections = new Map<number, number[]>()
  readonly watch = new Map<number, Set<number>>()
  /** Zarobek na cudzych pociągach, zanim pokaże go jeden napis */
  readonly income = new Map<number, {tory: number; bilety: number}>()
  started = false

  readonly #under = new Map<Train, {motion: Motion; keys: readonly number[]}>()
  readonly #holds = new Map<Train, Set<number>>()
  readonly #grants = new Map<Train, Set<number>>()
  readonly #trips = new WeakMap<Train, Trip>()

  trip(t: Train): Trip {
    let trip = this.#trips.get(t)
    if (!trip) this.#trips.set(t, (trip = {wait: null, red: null, defy: null, guilty: false, plan: null, yields: null, careful: 0}))
    return trip
  }

  /** False, gdy pociąg pojawił się albo został przestawiony, a mapa jeszcze o tym nie wie */
  knows(t: Train): boolean {
    return this.#under.get(t)?.motion === t.motion
  }

  under(t: Train): readonly number[] {
    return this.#under.get(t)?.keys ?? []
  }

  /** Pociąg zajmuje teraz te pola. Z tych, które opuścił, znika także jego rezerwacja. */
  stand(t: Train, keys: readonly number[]): void {
    const old = this.under(t)
    for (const key of keys) {
      if (old.includes(key)) continue
      const here = this.on.get(key)
      if (here) here.push(t)
      else this.on.set(key, [t])
      this.changed.add(key)
    }
    for (const key of old) if (!keys.includes(key)) this.#leave(t, key)
    this.#under.set(t, {motion: t.motion, keys})
  }

  #leave(t: Train, key: number): void {
    const here = this.on.get(key)
    const at = here?.indexOf(t) ?? -1
    if (at >= 0) here!.splice(at, 1)
    if (here && !here.length) this.on.delete(key)
    if (this.held.get(key) === t) this.held.delete(key)
    this.#holds.get(t)?.delete(key)
    this.changed.add(key)
  }

  hold(t: Train, keys: Iterable<number>): void {
    let mine = this.#holds.get(t)
    if (!mine) this.#holds.set(t, (mine = new Set()))
    for (const key of keys) {
      this.held.set(key, t)
      mine.add(key)
      this.changed.add(key)
    }
  }

  grant(t: Train, signal: number): void {
    this.granted.set(signal, t)
    const mine = this.#grants.get(t)
    if (mine) mine.add(signal)
    else this.#grants.set(t, new Set([signal]))
    this.refresh(signal)
  }

  grants(t: Train): Iterable<number> {
    return this.#grants.get(t) ?? []
  }

  revoke(t: Train, signal: number): void {
    if (this.granted.get(signal) === t) this.granted.delete(signal)
    this.#grants.get(t)?.delete(signal)
    this.refresh(signal)
  }

  /** Światło przy tym semaforze trzeba policzyć od nowa */
  refresh(signal: number): void {
    this.changed.add(Math.floor(signal / 8))
  }

  /** Oddaje wszystko, co przed pociągiem: zmienił zdanie, kierunek albo właśnie leży obok torów */
  letGo(t: Train): void {
    for (const key of this.#holds.get(t) ?? []) {
      if (this.held.get(key) === t) this.held.delete(key)
      this.changed.add(key)
    }
    this.#holds.delete(t)
    for (const signal of this.grants(t)) this.revoke(t, signal)
    const trip = this.trip(t)
    trip.red = trip.defy = trip.plan = null
  }

  /** Kto inny stoi na polu */
  other(key: number, t: Train | null): Train | undefined {
    return this.on.get(key)?.find(o => o !== t)
  }

  free(key: number, t: Train | null): boolean {
    const holder = this.held.get(key)
    return !this.other(key, t) && (holder === undefined || holder === t)
  }

  waits(t: Train, by: Train | null, now: number): void {
    const trip = this.trip(t)
    if (!by) {
      if (!trip.wait) return
      trip.wait = null
      this.waiting.delete(t)
      return
    }
    if (trip.wait) trip.wait.by = by
    else trip.wait = {by, since: now}
    this.waiting.add(t)
  }

  forget(t: Train): void {
    this.letGo(t)
    for (const key of this.under(t)) this.#leave(t, key)
    this.#under.delete(t)
    this.#grants.delete(t)
    this.waiting.delete(t)
    // Kto na niego czekał, za chwilę sam się przekona, że droga wolna
    for (const w of this.waiting) if (this.trip(w).wait?.by === t) this.waits(w, null, 0)
  }

  pay(owner: number, kind: 'tory' | 'bilety', amount: number): void {
    const sum = this.income.get(owner)
    if (sum) sum[kind] += amount
    else this.income.set(owner, {tory: 0, bilety: 0, [kind]: amount})
  }
}
