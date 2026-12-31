/** Strona wiki zostawiona tak, jak stała */
export interface Miejsce {
  adres: string
  /** Na którym pikselu. Bez tego strona zaczyna się od góry albo od #nagłówka z adresu. */
  przewin?: number
  /** Wpisane szukanie i filtry bazy, po kolei jak pola na stronie */
  pola?: readonly Pole[]
}

export interface Pole {
  wartosc: string
  wybrane: boolean
}

const NAJWIECEJ = 60

/**
 * Droga przez wiki. Historia przeglądarki jest wspólna dla ramki i gry, więc jej „wstecz” wychodziłoby kiedyś z gry,
 * a przycisk nie wiedziałby, czy jest dokąd wracać.
 */
export class Trasa {
  #miejsca: Miejsce[] = []
  #numer = -1

  get tu(): Miejsce | null {
    return this.#miejsca[this.#numer] ?? null
  }

  get wstecz(): boolean {
    return this.#numer > 0
  }

  get dalej(): boolean {
    return this.#numer < this.#miejsca.length - 1
  }

  /** Nowa strona. Jak w przeglądarce, ucina to, do czego wracało się przez „dalej”. */
  idz(adres: string): Miejsce {
    this.#miejsca = [...this.#miejsca.slice(0, this.#numer + 1), {adres}].slice(-NAJWIECEJ)
    this.#numer = this.#miejsca.length - 1
    return this.tu!
  }

  /** Null, gdy w tę stronę nie ma już nic */
  krok(ile: -1 | 1): Miejsce | null {
    if (!(ile < 0 ? this.wstecz : this.dalej)) return null
    this.#numer += ile
    return this.tu
  }

  /** Dopisuje do bieżącej strony, jak ją zostawiono, albo adres, pod którym naprawdę stoi */
  popraw(zmiana: Partial<Miejsce>): void {
    if (this.tu) this.#miejsca[this.#numer] = {...this.tu, ...zmiana}
  }
}
