/**
 * Dwie reguły dla myszy z narzędziem w ręku: co robi przeciągnięcie i kiedy wskaźnik przy brzegu ekranu przesuwa widok.
 * Bez przeglądarki, żeby dało się je sprawdzić w testach.
 */

/** Ręka drgnęła w trakcie kliknięcia: do tylu pikseli dalej liczy się jako kliknięcie */
export const DRGNIECIE = 22

export type Rola = 'ciagnie' | 'kamera' | 'pudlo'

/**
 * Lewy przycisk z narzędziem w ręku buduje i nic więcej, więc przeciągnięcie, które niczego nie zaczyna, to zwykłe pudło.
 * Palec zostaje przy obracaniu, bo na telefonie nie ma czym innym obrócić widoku.
 */
export const rolaPoRuchu = (mysz: boolean, narzedzie: boolean, ciagnie: boolean): Rola =>
  narzedzie && ciagnie ? 'ciagnie' : narzedzie && mysz ? 'pudlo' : 'kamera'

/** Szerokość pasa przy brzegu, w pikselach */
export const PAS = 42
/** Kto tylko przejeżdża przez brzeg do półki z narzędziami, nie chce nigdzie jechać */
const ZWLOKA = 0.14
const ROZPED = 0.3

/** Od -1 przy jednym brzegu do 1 przy drugim, a zero poza pasem */
const os = (v: number, ile: number): number => Math.max(0, 1 - (ile - v) / PAS) - Math.max(0, 1 - v / PAS)

/** Widok jedzie w stronę brzegu, przy którym stoi wskaźnik: im bliżej krawędzi i im dłużej, tym szybciej */
export class Krawedz {
  #x = 0
  #y = 0
  #od = 0

  /** Wskaźnik w oknie o rozmiarach `w` na `h` */
  ustaw(x: number, y: number, w: number, h: number): void {
    if (x < 0 || y < 0 || x > w || y > h) return this.pusc()
    this.#x = os(x, w)
    this.#y = os(y, h)
  }

  /** Panel pod wskaźnikiem, puste okno albo inna aplikacja */
  pusc(): void {
    this.#x = this.#y = this.#od = 0
  }

  get blisko(): boolean {
    return this.#x !== 0 || this.#y !== 0
  }

  /** Kierunek na ekranie razem z siłą: x w prawo, y w dół, każde od -1 do 1 */
  krok(dt: number): {x: number; y: number} {
    if (!this.blisko) {
      this.#od = 0
      return {x: 0, y: 0}
    }
    this.#od += dt
    const sila = Math.min(1, Math.max(0, (this.#od - ZWLOKA) / ROZPED))
    return {x: this.#x * sila, y: this.#y * sila}
  }
}
