import type {Galka, PunktDotyku} from './dualsense.ts'

export type Kierunek = 'gora' | 'dol' | 'lewo' | 'prawo'

export const KIERUNKI: readonly Kierunek[] = ['gora', 'dol', 'lewo', 'prawo']

const ogranicz = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

/**
 * Okrągła martwa strefa. Zaraz za jej brzegiem wartość rośnie od zera, więc kursor rusza płynnie, a nie skokiem.
 * Zużyte gałki nie dochodzą do samego końca, dlatego pełny wychył jest już przy 0,95.
 */
export function martwaStrefa({x, y}: Galka, wewnatrz = 0.14, zewnatrz = 0.95): Galka {
  const dlugosc = Math.hypot(x, y)
  if (!(dlugosc > wewnatrz)) return {x: 0, y: 0}
  const skala = Math.min(1, (dlugosc - wewnatrz) / (zewnatrz - wewnatrz)) / dlugosc
  return {x: x * skala, y: y * skala}
}

/** Wciska się wyżej niż puszcza, żeby drżący palec nie klikał kilka razy */
export const histereza = (bylo: boolean, wartosc: number, wcisnij: number, pusc: number): boolean => wartosc >= (bylo ? pusc : wcisnij)

const WYCHYL = 0.6
const POWROT = 0.4
/** O tyle druga oś musi wygrać, żeby zmienić kierunek trzymanej gałki */
const PRZEWAGA = 1.4

const glowny = ({x, y}: Galka): Kierunek => (Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'prawo' : 'lewo') : y > 0 ? 'dol' : 'gora')

/** Gałka jako krzyżak: jeden kierunek naraz */
export function kierunekGalki(poprzedni: Kierunek | null, galka: Galka): Kierunek | null {
  const dlugosc = Math.hypot(galka.x, galka.y)
  if (!poprzedni) return dlugosc >= WYCHYL ? glowny(galka) : null
  if (!(dlugosc >= POWROT)) return null
  const poziomo = poprzedni === 'lewo' || poprzedni === 'prawo'
  const wzdluz = (poziomo ? galka.x : galka.y) * (poprzedni === 'prawo' || poprzedni === 'dol' ? 1 : -1)
  const wPoprzek = Math.abs(poziomo ? galka.y : galka.x)
  if (wzdluz > 0 && wPoprzek <= wzdluz * PRZEWAGA) return poprzedni
  return dlugosc >= WYCHYL ? glowny(galka) : null
}

/** Powtarzanie trzymanego kierunku. Czas podaje wywołujący, więc przerwa w klatkach nie robi serii zaległych kroków. */
export class Powtarzanie<K> {
  readonly #nastepne = new Map<K, number>()
  readonly #opoznienie: number
  readonly #odstep: number

  constructor(opoznienie = 380, odstep = 110) {
    this.#opoznienie = opoznienie
    this.#odstep = odstep
  }

  wcisnij(klucz: K, teraz: number): void {
    this.#nastepne.set(klucz, teraz + this.#opoznienie)
  }

  pusc(klucz: K): void {
    this.#nastepne.delete(klucz)
  }

  krok(teraz: number): K[] {
    const gotowe: K[] = []
    for (const [klucz, kiedy] of this.#nastepne) {
      if (teraz < kiedy) continue
      gotowe.push(klucz)
      this.#nastepne.set(klucz, teraz + this.#odstep)
    }
    return gotowe
  }
}

export type GestDotyku = {typ: 'ruch'; dx: number; dy: number; palce: number} | {typ: 'stuk'; palce: number}

const STUK_MS = 230
/** Punkty płytki 1920x1080: poniżej tego to drżenie palca, a nie ruch */
const LUZ = 24

/** Zamienia surowe punkty płytki na przesunięcia i stuknięcia */
export class Gesty {
  #poprzednie: readonly PunktDotyku[] = []
  #poczatek = 0
  #droga = 0
  #palce = 0
  #klik = false
  #dx = 0
  #dy = 0

  /** Zwraca liczbę palców, jeśli właśnie skończyło się krótkie stuknięcie, inaczej 0 */
  aktualizuj(punkty: readonly PunktDotyku[], klik: boolean, teraz: number): number {
    const aktywne = punkty.filter(p => p.aktywny)
    const stare = this.#poprzednie
    this.#poprzednie = aktywne
    if (!aktywne.length) {
      const stuk = stare.length > 0 && !this.#klik && this.#droga < LUZ && teraz - this.#poczatek <= STUK_MS
      return stuk ? this.#palce : 0
    }
    if (!stare.length) {
      this.#poczatek = teraz
      this.#droga = 0
      this.#palce = 0
      this.#klik = false
    }
    this.#palce = Math.max(this.#palce, aktywne.length)
    // Wciśnięcie płytki to osobny przycisk, nie może udawać też stuknięcia
    this.#klik ||= klik

    let dx = 0
    let dy = 0
    let ile = 0
    for (const p of aktywne) {
      const bylo = stare.find(s => s.id === p.id)
      if (!bylo) continue
      dx += p.x - bylo.x
      dy += p.y - bylo.y
      ile++
    }
    if (!ile) return 0
    const ruszal = this.#droga >= LUZ
    this.#droga += Math.hypot(dx, dy) / ile
    if (ruszal) {
      this.#dx += dx / ile
      this.#dy += dy / ile
    }
    return 0
  }

  /** Przesunięcie uzbierane od ostatniego odbioru. Pad raportuje częściej, niż rysujemy klatki. */
  odbierz(): GestDotyku | null {
    if (!this.#dx && !this.#dy) return null
    const gest: GestDotyku = {typ: 'ruch', dx: this.#dx, dy: this.#dy, palce: Math.max(1, this.#poprzednie.length)}
    this.#dx = 0
    this.#dy = 0
    return gest
  }
}

/** Ułamek 0-1, śmieci zamienia na zero */
export const ulamek = (v: number): number => ogranicz(Number.isFinite(v) ? v : 0, 0, 1)
