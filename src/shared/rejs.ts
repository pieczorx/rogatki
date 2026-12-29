import type {StatekType} from './catalog/statki.ts'
import {clamp, type Point, smooth} from './geo.ts'
import {agility, type Pose} from './zegluga.ts'

/**
 * Rejs z kapitanem. Serwer raz liczy trasę i wysyła ją razem z chwilą, w której statek był w danym jej miejscu, a resztę
 * każdy dolicza sam z zegara. Nowa wiadomość idzie dopiero wtedy, gdy statek musi stanąć albo znowu ruszyć.
 */
export interface Rejs {
  /** Punkty trasy z `zapiszTor` */
  tor: number[]
  /** Chwila w zegarze serwera, w której statek był `s` pól od początku trasy i płynął z prędkością `v` */
  at: number
  s: number
  v: number
  /** Gdzie ma stanąć; brak = na samym końcu */
  stop?: number
  /** Mnożnik prędkości z pogody */
  tempo: number
  /** Obroty kadłuba względem trasy; sumują się */
  zwroty?: readonly Zwrot[]
}

/** O ile dziób odbiega od kierunku trasy, w którym jej miejscu zaczyna się z nią zrównywać i ile pól mu to zajmie */
export type Zwrot = readonly [kat: number, od: number, przez: number]
/** Całą drogę rufą do przodu */
export const TYLEM: Zwrot = [Math.PI, 1e6, 1]

/** Punkty trasy idą przez sieć jako liczby całkowite */
const SKALA = 32
/** O tyle najwyżej odbiega prosta od punktu, który z trasy wypadł */
const TOLERANCJA = 0.03

/** Kolejne przesunięcia zamiast miejsc, bo są krótsze */
export function zapiszTor(punkty: readonly Point[]): number[] {
  const out: number[] = []
  let [x, y] = [0, 0]
  for (const p of przerzedz(punkty)) {
    const [nx, ny] = [Math.round(p.x * SKALA), Math.round(p.y * SKALA)]
    if (out.length && nx === x && ny === y) continue
    out.push(nx - x, ny - y)
    ;[x, y] = [nx, ny]
  }
  return out
}

/** Zostawia tylko te punkty, bez których trasa wyglądałaby inaczej */
export function przerzedz(punkty: readonly Point[], tolerancja = TOLERANCJA): Point[] {
  const zostaje = new Uint8Array(punkty.length)
  zostaje[0] = zostaje[punkty.length - 1] = 1
  const stos: [number, number][] = [[0, punkty.length - 1]]
  while (stos.length) {
    const [i, j] = stos.pop()!
    const [a, b] = [punkty[i]!, punkty[j]!]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    let [far, at] = [tolerancja, -1]
    for (let k = i + 1; k < j; k++) {
      const p = punkty[k]!
      const off = Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / len
      if (off > far) [far, at] = [off, k]
    }
    if (at < 0) continue
    zostaje[at] = 1
    stos.push([i, at], [at, j])
  }
  return punkty.filter((_, i) => zostaje[i])
}

/** Trasa na wodzie. Statek trzyma się jej środkiem, a dziób i rufa patrzą na jej ciąg dalszy. */
export class Tor {
  readonly zapis: readonly number[]
  readonly #x: Float64Array
  readonly #y: Float64Array
  /** Ile pól trasy jest przed każdym punktem */
  readonly #at: Float64Array
  readonly dlugosc: number

  constructor(zapis: readonly number[]) {
    this.zapis = zapis
    const n = zapis.length / 2
    this.#x = new Float64Array(n)
    this.#y = new Float64Array(n)
    this.#at = new Float64Array(n)
    let [x, y] = [0, 0]
    for (let i = 0; i < n; i++) {
      x += zapis[i * 2]!
      y += zapis[i * 2 + 1]!
      this.#x[i] = x / SKALA
      this.#y[i] = y / SKALA
      if (i) this.#at[i] = this.#at[i - 1]! + Math.hypot(this.#x[i]! - this.#x[i - 1]!, this.#y[i]! - this.#y[i - 1]!)
    }
    this.dlugosc = this.#at[n - 1] ?? 0
  }

  /** Miejsce `s` pól od początku. Przed początkiem i za końcem trasa biegnie dalej prosto. */
  punkt(s: number): Point {
    const at = this.#at
    let [lo, hi] = [0, at.length - 1]
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (at[mid]! <= s) lo = mid
      else hi = mid
    }
    const span = at[hi]! - at[lo]!
    const t = span ? (s - at[lo]!) / span : 0
    return {x: this.#x[lo]! + (this.#x[hi]! - this.#x[lo]!) * t, y: this.#y[lo]! + (this.#y[hi]! - this.#y[lo]!) * t}
  }

  /** Kierunek trasy dla kadłuba, którego dziób i rufa są o `pol` pól od środka */
  kat(s: number, pol: number): number {
    const [a, b] = [this.punkt(s - pol), this.punkt(s + pol)]
    return Math.atan2(b.y - a.y, b.x - a.x)
  }

  wstecz(): Tor {
    const n = this.#x.length
    return new Tor(zapiszTor(Array.from({length: n}, (_, i) => ({x: this.#x[n - 1 - i]!, y: this.#y[n - 1 - i]!}))))
  }

  punkty(): Point[] {
    return Array.from(this.#x, (x, i) => ({x, y: this.#y[i]!}))
  }
}

const tory = new WeakMap<readonly number[], Tor>()
/** Ta sama trasa przychodzi w każdej wiadomości o rejsie, a składa się ją raz */
export function torOf(zapis: readonly number[]): Tor {
  let tor = tory.get(zapis)
  if (!tor) tory.set(zapis, (tor = new Tor(zapis)))
  return tor
}

/** Tak daleko od środka patrzą dziób i rufa */
export const polOf = (type: Pick<StatekType, 'length'>): number => Math.max(0.4, type.length * 0.36)

/** O ile dziób odbiega od kierunku trasy w miejscu `s` */
export const odchylka = (zwroty: Rejs['zwroty'], s: number): number =>
  (zwroty ?? []).reduce((sum, [kat, od, przez]) => sum + kat * (1 - smooth(od, od + przez, s)), 0)

/** Położenie kadłuba w miejscu `s` trasy */
export function pozaNa(tor: Tor, type: Pick<StatekType, 'length'>, s: number, zwroty?: Rejs['zwroty']): Pose {
  const angle = tor.kat(s, polOf(type)) + odchylka(zwroty, s)
  return {...tor.punkt(s), angle: Math.atan2(Math.sin(angle), Math.cos(angle))}
}

// --- Prędkość ---

/** Co tyle pól rozkład zna prędkość */
const KROK = 0.5
/** Tak wolno statek podchodzi do przystani i od niej odbija */
const manewr = (type: StatekType): number => Math.min(type.speed, 0.9 + type.length * 0.05)
/** Pola na sekundę do kwadratu */
export const rozpedOf = (type: StatekType): number => (1.5 + type.speed * 0.1) / (0.8 + type.length * 0.22)
/** Hamuje się śrubą wstecz, więc sprawniej, niż się rusza */
export const hamulecOf = (type: StatekType): number => rozpedOf(type) * 1.3
/** Tyle pól potrzeba, żeby stanąć */
export const drogaHamowania = (type: StatekType, v: number): number => (v * v) / (2 * hamulecOf(type))

/** Kiedy statek jest w którym miejscu trasy, policzone od chwili `at` */
interface Rozklad {
  /** Sekundy od `at`, prędkość i miejsce w kolejnych punktach */
  t: Float64Array
  v: Float64Array
  s: Float64Array
}

const rozklady = new WeakMap<Rejs, Rozklad>()

export const koniecOf = (rejs: Rejs): number => Math.min(rejs.stop ?? Infinity, torOf(rejs.tor).dlugosc)

function rozkladOf(rejs: Rejs, type: StatekType): Rozklad {
  const known = rozklady.get(rejs)
  if (known) return known
  const tor = torOf(rejs.tor)
  const koniec = Math.max(rejs.s, koniecOf(rejs))
  const n = Math.max(2, Math.ceil((koniec - rejs.s) / KROK))
  const krok = (koniec - rejs.s) / n
  const [t, v, s] = [new Float64Array(n + 1), new Float64Array(n + 1), new Float64Array(n + 1)]
  const [top, powoli, obraca] = [type.speed * rejs.tempo, manewr(type) * Math.min(1, rejs.tempo + 0.2), agility(type) * 0.85]
  const brzeg = type.length / 2 + 1
  let kat = pozaNa(tor, type, rejs.s, rejs.zwroty).angle
  for (let i = 0; i <= n; i++) {
    const at = (s[i] = rejs.s + krok * i)
    v[i] = at < brzeg || at > tor.dlugosc - brzeg ? powoli : top
    if (!i || !krok) continue
    // W zakręcie i na obrotnicy statek nie skręca szybciej, niż pozwala mu ster
    const next = pozaNa(tor, type, at, rejs.zwroty).angle
    const zwrot = Math.abs(Math.atan2(Math.sin(next - kat), Math.cos(next - kat))) / krok
    if (zwrot > 1e-3) {
      const most = Math.max(0.5, obraca / zwrot)
      v[i] = Math.min(v[i]!, most)
      v[i - 1] = Math.min(v[i - 1]!, most)
    }
    kat = next
  }
  const [a, b] = [rozpedOf(type), hamulecOf(type)]
  v[n] = 0
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i]!, Math.sqrt(v[i + 1]! ** 2 + 2 * b * krok))
  // Kto ma stanąć bliżej, niż umie, ten daje całą wstecz
  const nagle = Math.max(b, krok ? (rejs.v * rejs.v) / (2 * krok * n) : b)
  if (krok) v[0] = rejs.v
  for (let i = 1; i <= n; i++) {
    const przed = v[i - 1]!
    v[i] = Math.max(Math.min(v[i]!, Math.sqrt(przed * przed + 2 * a * krok)), Math.sqrt(Math.max(0, przed * przed - 2 * nagle * krok)))
    t[i] = t[i - 1]! + (krok ? (2 * krok) / Math.max(1e-6, przed + v[i]!) : 0)
  }
  v[n] = 0
  const out = {t, v, s}
  rozklady.set(rejs, out)
  return out
}

/** Ile pól trasy i jak szybko w podanej chwili. Tego samego kodu używa serwer i klient. */
export function gdzie(rejs: Rejs, type: StatekType, time: number): {s: number; v: number} {
  const {t, v, s} = rozkladOf(rejs, type)
  const n = t.length - 1
  const at = clamp((time - rejs.at) / 1000, 0, t[n]!)
  if (at >= t[n]!) return {s: s[n]!, v: 0}
  let [lo, hi] = [0, n]
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (t[mid]! <= at) lo = mid
    else hi = mid
  }
  const krok = s[hi]! - s[lo]!
  const acc = krok ? (v[hi]! ** 2 - v[lo]! ** 2) / (2 * krok) : 0
  const dt = at - t[lo]!
  return {s: Math.min(s[hi]!, s[lo]! + v[lo]! * dt + (acc * dt * dt) / 2), v: Math.max(0, v[lo]! + acc * dt)}
}

/** Kadłub w podanej chwili; ujemne `v` = płynie rufą do przodu */
export function pozaRejsu(rejs: Rejs, type: StatekType, time: number): Pose & {v: number} {
  const {s, v} = gdzie(rejs, type, time)
  return {...pozaNa(torOf(rejs.tor), type, s, rejs.zwroty), v: Math.cos(odchylka(rejs.zwroty, s)) < 0 ? -v : v}
}

/** Ile sekund od `at` do postoju */
export function czasRejsu(rejs: Rejs, type: StatekType): number {
  const {t} = rozkladOf(rejs, type)
  return t[t.length - 1]!
}
