import {type Dir, PIETRO_TORU, tileOf, turnBetween} from '../../shared/geo.ts'
import type {Motion} from '../../shared/motion.ts'
import type {Powod} from '../../shared/protocol.ts'
import type {Station, Train} from '../types.ts'
import {POCIAG, TLOK, type Znaki} from '../znaki.ts'

/** Na kogo pociąg czeka i od kiedy */
export interface Wait {
  by: Train
  since: number
}

/** Droga, którą maszynista zamierza jeszcze przejechać: klucze pól i kierunek, w którym się na nie wjeżdża */
export interface Droga {
  keys: readonly number[]
  dirs: readonly Dir[]
  /** Tyle pierwszych pól ma już za sobą */
  od: number
  /** Do tego pola (bez niego) ma drogę dla siebie */
  wolne: number
}

/** Kto chce przejechać przez pole i w którą stronę na nie wjedzie */
export interface Zamiar {
  t: Train
  d: Dir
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
  /** Gotowy odjazd, który czeka na wolny tor, i to, dla jakiej sieci go ułożono */
  plan: {motion: Motion | null; route: Dir[]; rev: number; tries: number} | null
  /** Komu ustępuje na mijance i jak długo */
  yields: {to: Train; until: number} | null
  /** Do kiedy po kraksie jedzie tak wolno, żeby zdążyć wyhamować przed wszystkim, co widzi */
  careful: number
  /** Przystanek z kursu, na którym właśnie stanął, i do kiedy trzyma tu odstęp od poprzednika; null = już odprawiony */
  postoj: {s: Station; do: number | null} | null
  /** Ile razy z rzędu cofał się, żeby kogoś przepuścić. Zeruje się na przystanku z kursu. */
  cofki: number
  /** Nie było jak się minąć, więc przy najbliższym odjeździe wolno mu zawrócić, choćby miał przed sobą pętlę */
  utknal: boolean
  /** Dlaczego stoi. Widać to w panelu, na liście i w dymku. */
  powod: Powod | null
  /** Od kiedy ma powód, choćby ten w międzyczasie się zmienił. Bez powodu nic nie znaczy. */
  powodOd: number
  /** Kiedy ostatnio się poruszył; null = od startu serwera nikt jeszcze nie patrzył */
  ruch: number | null
  /** Dla jakiej sieci ułożył się kurs, który układa się sam */
  uklad: string | null
  /** Pole trasy, przed którym staje, bo dalej jeden tor zajmuje ktoś z przeciwka */
  strefa: {at: number; by: Train} | null
}

/** Wszystko, co o jednym pociągu wie mapa, w jednym miejscu: pyta się o to kilka razy w każdym takcie */
interface Ride extends Trip {
  /** Położenie, które zna mapa; null, gdy jeszcze żadnego */
  motion: Motion | null
  keys: readonly number[]
  /** Pola na drodze hamowania i to, z którego ją policzono */
  droga: readonly number[]
  od: number
  siega: number
  holds: Set<number> | null
  grants: number[] | null
  przed: Droga | null
}
const NONE: readonly number[] = []
/** Po tylu przejazdach w jedną stronę tor ma już swój zwyczaj i jeden zabłąkany pociąg go nie zmieni */
const ZWYCZAJ = 4

/**
 * Kto stoi na którym polu toru i kto ma je zarezerwowane. Kolej i tramwaj mają wspólną mapę, bo się przecinają.
 * Klucze pól to `klucz` ze świata: na wiadukcie jest inny niż pod nim, więc pociągi z dwóch poziomów się nie widzą.
 */
export class Occupancy {
  readonly on = new Map<number, Train[]>()
  readonly held = new Map<number, Train>()
  /** Pola, na których coś się zmieniło: od nich zależą światła */
  readonly changed = new Set<number>()
  /** Semafor -> pociąg, dla którego świeci na zielono */
  readonly granted = new Map<number, Train>()
  /** Pole -> pociąg, który nie zdążyłby już przed nim stanąć: tam nikt inny nie wjeżdża */
  readonly hamuje = new Map<number, Train>()
  /** Pole -> maszyniści, którzy chcą przez nie przejechać */
  readonly zamiary = new Map<number, Zamiar[]>()
  /** Pole -> w którą stronę ostatnio się nim jeździ i jak zgodnie (1–4), jako kierunek * 8 + zgodność */
  readonly #zwyczaj = new Map<number, number>()
  readonly waiting = new Set<Train>()
  /** Czyje tory są tylko dla właściciela */
  readonly closed = new Set<number>()
  /** Pola od semafora do następnego semafora i odwrotnie: które semafory pilnują pola */
  readonly sections = new Map<number, number[]>()
  readonly watch = new Map<number, number[]>()
  /** Semafor -> pole, przez które ostatnio był czerwony */
  readonly blocked = new Map<number, number>()
  /** Zarobek na cudzych pociągach, zanim pokaże go jeden napis */
  readonly income = new Map<number, {tory: number; bilety: number}>()
  started = false

  /** Te same pola co w `on`, dla tych, którzy tylko pytają, czy droga wolna */
  readonly #marks: Znaki
  readonly #rides = new WeakMap<Train, Ride>()
  /** O ten sam pociąg pyta się wiele razy z rzędu */
  #last: Train | null = null
  #lastRide: Ride | null = null

  constructor(marks: Znaki) {
    this.#marks = marks
  }

  #ride(t: Train): Ride {
    if (t === this.#last) return this.#lastRide!
    let ride = this.#rides.get(t)
    if (!ride) {
      const trip: Trip = {
        wait: null,
        red: null,
        defy: null,
        guilty: false,
        plan: null,
        yields: null,
        careful: 0,
        postoj: null,
        cofki: 0,
        utknal: false,
        powod: null,
        powodOd: 0,
        ruch: null,
        uklad: null,
        strefa: null
      }
      this.#rides.set(
        t,
        (ride = {...trip, motion: null, keys: NONE, droga: NONE, od: -1, siega: 0, holds: null, grants: null, przed: null})
      )
    }
    this.#last = t
    this.#lastRide = ride
    return ride
  }

  trip(t: Train): Trip {
    return this.#ride(t)
  }

  /** False, gdy pociąg pojawił się albo został przestawiony, a mapa jeszcze o tym nie wie */
  knows(t: Train): boolean {
    return this.#ride(t).motion === t.motion
  }

  /** Mapa zna jego położenie, a drezyna zdjęta z toru (`off`) niczego nie zajmuje */
  fits(t: Train, off: boolean): boolean {
    const {motion, keys} = this.#ride(t)
    return motion === t.motion && off === !keys.length
  }

  under(t: Train): readonly number[] {
    return this.#ride(t).keys
  }

  /** Pociąg zajmuje teraz te pola. Z tych, które opuścił, znika także jego rezerwacja. */
  stand(t: Train, keys: readonly number[]): void {
    const ride = this.#ride(t)
    const old = ride.keys
    // Zwykle przybyło jedno pole z przodu, a ubyło z tyłu, więc nie trzeba porównywać każdego z każdym
    const fresh = Math.max(0, keys.indexOf(old[0]!))
    let same = 0
    while (same < old.length && old[same] === keys[fresh + same]) same++
    for (let i = 0; i < keys.length; i++) {
      if (i === fresh) i += same
      if (i >= keys.length) break
      const key = keys[i]!
      if (!old.includes(key)) this.#enter(t, key)
    }
    for (let i = same; i < old.length; i++) if (!keys.includes(old[i]!)) this.#leave(t, ride, old[i]!)
    ride.motion = t.motion
    ride.keys = keys
  }

  /** Czy droga hamowania policzona wcześniej z pola `od` starcza jeszcze na `siega` pól */
  hamujeZ(t: Train, od: number, siega: number): boolean {
    const ride = this.#ride(t)
    return ride.od === od && ride.siega >= siega
  }

  przed(t: Train): Droga | null {
    return this.#ride(t).przed
  }

  /** Maszynista wybrał drogę: od teraz inni wiedzą, którędy i w którą stronę będzie jechał */
  zamierza(t: Train, keys: readonly number[], dirs: readonly Dir[]): void {
    this.porzuca(t)
    this.#ride(t).przed = {keys, dirs, od: 0, wolne: 0}
    for (let i = 0; i < keys.length; i++) {
      const kto = this.zamiary.get(keys[i]!)
      if (kto) kto.push({t, d: dirs[i]!})
      else this.zamiary.set(keys[i]!, [{t, d: dirs[i]!}])
    }
  }

  /** Ten sam cel, tylko inny tor: od pola nr `od` droga biegnie inaczej, a to, co przed nim, zostaje */
  przekieruj(t: Train, od: number, keys: readonly number[], dirs: readonly Dir[]): void {
    const ride = this.#ride(t)
    const old = ride.przed
    if (!old) return
    for (let i = Math.max(od, old.od); i < old.keys.length; i++) this.#nieZamierza(t, old.keys[i]!, old.dirs[i]!)
    for (let i = 0; i < keys.length; i++) {
      const kto = this.zamiary.get(keys[i]!)
      if (kto) kto.push({t, d: dirs[i]!})
      else this.zamiary.set(keys[i]!, [{t, d: dirs[i]!}])
    }
    ride.przed = {keys: [...old.keys.slice(0, od), ...keys], dirs: [...old.dirs.slice(0, od), ...dirs], od: old.od, wolne: old.wolne}
    ride.strefa = null
  }

  /** Czoło wjechało na `ile` kolejnych pól swojej drogi */
  minal(t: Train, ile: number): void {
    const {przed} = this.#ride(t)
    if (!przed) return
    const koniec = Math.min(przed.keys.length, przed.od + ile)
    for (let i = przed.od; i < koniec; i++) this.#nieZamierza(t, przed.keys[i]!, przed.dirs[i]!)
    przed.od = koniec
  }

  /** Zmienił zdanie, dojechał albo ktoś go przestawił */
  porzuca(t: Train): void {
    const ride = this.#ride(t)
    ride.strefa = null
    if (!ride.przed) return
    const {keys, dirs, od} = ride.przed
    for (let i = od; i < keys.length; i++) this.#nieZamierza(t, keys[i]!, dirs[i]!)
    ride.przed = null
  }

  /** Jeden wpis na każdy przejazd: przez zwrotnicę przed pętlą jedzie się dwa razy, w dwie strony */
  #nieZamierza(t: Train, key: number, d: Dir): void {
    const kto = this.zamiary.get(key)
    const at = kto?.findIndex(one => one.t === t && one.d === d) ?? -1
    if (at < 0) return
    if (kto!.length === 1) this.zamiary.delete(key)
    else kto!.splice(at, 1)
  }

  /** Zapisuje nową drogę hamowania i zwalnia pola starej */
  zastrzez(t: Train, keys: readonly number[], od = -1, siega = 0): void {
    const ride = this.#ride(t)
    for (const key of ride.droga) if (!keys.includes(key) && this.hamuje.get(key) === t) this.hamuje.delete(key)
    for (const key of keys) {
      const byl = this.hamuje.get(key)
      // Kto stanął, temu wolno zabrać pole sprzed nosa. Musi się o tym dowiedzieć, bo inaczej ruszy po dawnej, zapamiętanej drodze.
      if (byl && byl !== t) this.#ride(byl).od = -1
      this.hamuje.set(key, t)
    }
    ride.droga = keys
    ride.od = od
    ride.siega = siega
  }

  /** Pociąg wjechał na pole w tę stronę: z tego bierze się zwyczaj, którym torem jeździ się dokąd */
  przejechal(key: number, d: Dir): void {
    const old = this.#zwyczaj.get(key)
    if (old === undefined) return void this.#zwyczaj.set(key, d * 8 + 1)
    const zgodnie = Math.abs(turnBetween((old >> 3) as Dir, d)) < 3
    const ile = (old & 7) + (zgodnie ? 1 : -1)
    this.#zwyczaj.set(key, zgodnie || ile < 1 ? d * 8 + Math.max(1, Math.min(ZWYCZAJ, ile)) : (old & ~7) + ile)
  }

  /** Czy jazda w tę stronę byłaby jazdą naprzeciw innym: 1 to tor, którym wszyscy jadą odwrotnie, -1 to jazda z nimi */
  naprzeciw(key: number, d: Dir): number {
    const old = this.#zwyczaj.get(key)
    if (old === undefined) return 0
    return ((old & 7) / ZWYCZAJ) * (Math.abs(turnBetween((old >> 3) as Dir, d)) < 3 ? -1 : 1)
  }

  #enter(t: Train, key: number): void {
    const here = this.on.get(key)
    if (here) here.push(t)
    else this.on.set(key, [t])
    this.#mark(key)
    this.changed.add(key)
  }

  /** Znak jest jeden na pole, więc liczy pociągi z obu poziomów */
  #mark(key: number): void {
    const {x, y} = tileOf(key)
    const n = (this.on.get(key)?.length ?? 0) + (this.on.get(key ^ PIETRO_TORU)?.length ?? 0)
    this.#marks.put(x, y, POCIAG, n > 0)
    this.#marks.put(x, y, TLOK, n > 1)
  }

  #leave(t: Train, ride: Ride, key: number): void {
    const here = this.on.get(key)
    const at = here?.indexOf(t) ?? -1
    if (at >= 0) here!.splice(at, 1)
    if (here && !here.length) this.on.delete(key)
    this.#mark(key)
    if (this.held.get(key) === t) this.held.delete(key)
    ride.holds?.delete(key)
    this.changed.add(key)
  }

  hold(t: Train, keys: Iterable<number>): void {
    const mine = (this.#ride(t).holds ??= new Set())
    for (const key of keys) {
      this.held.set(key, t)
      mine.add(key)
      this.changed.add(key)
    }
  }

  grant(t: Train, signal: number): void {
    this.granted.set(signal, t)
    const mine = (this.#ride(t).grants ??= [])
    if (!mine.includes(signal)) mine.push(signal)
    this.refresh(signal)
  }

  /** Lista zmienia się w miejscu, więc kto coś z niej oddaje, idzie po kopii */
  grants(t: Train): readonly number[] {
    return this.#ride(t).grants ?? NONE
  }

  revoke(t: Train, signal: number): void {
    if (this.granted.get(signal) === t) this.granted.delete(signal)
    const mine = this.#ride(t).grants
    const at = mine?.indexOf(signal) ?? -1
    if (at >= 0) mine!.splice(at, 1)
    this.refresh(signal)
  }

  /** Światło przy tym semaforze trzeba policzyć od nowa */
  refresh(signal: number): void {
    this.changed.add(Math.floor(signal / 8))
  }

  /** Oddaje zarezerwowane pola */
  puszcza(t: Train): void {
    const ride = this.#ride(t)
    for (const key of ride.holds ?? NONE) {
      if (this.held.get(key) === t) this.held.delete(key)
      this.changed.add(key)
    }
    ride.holds = null
    if (ride.przed) ride.przed.wolne = 0
  }

  /** Oddaje wszystko, co przed pociągiem: zmienił zdanie, kierunek albo właśnie leży obok torów */
  letGo(t: Train): void {
    const ride = this.#ride(t)
    this.puszcza(t)
    if (ride.droga.length) this.zastrzez(t, NONE)
    this.porzuca(t)
    for (const signal of (ride.grants ?? NONE).slice()) this.revoke(t, signal)
    ride.red = ride.defy = ride.plan = null
  }

  /** Kto inny stoi na polu */
  other(key: number, t: Train | null): Train | undefined {
    return this.on.get(key)?.find(o => o !== t)
  }

  /** Czy można tu stanąć: nikogo nie ma, nikt tego nie zarezerwował i nikt rozpędzony nie zdążyłby się przed tym zatrzymać */
  free(key: number, t: Train | null): boolean {
    const holder = this.held.get(key)
    const pedzi = this.hamuje.get(key)
    if (pedzi && pedzi !== t && pedzi.motion.v > 0) return false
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
    const ride = this.#ride(t)
    for (const key of ride.keys) this.#leave(t, ride, key)
    ride.motion = ride.grants = null
    ride.keys = NONE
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
