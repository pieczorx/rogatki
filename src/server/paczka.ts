/**
 * Wszystko, co gra ma do rozesłania, w jednym kawałku pamięci. Taki kawałek oddaje się drugiemu wątkowi bez kopiowania,
 * a tysiąc małych tablic trzeba by przepisać jedna po drugiej, i to w czasie, w którym stoi gra.
 */
export class Pakowanie {
  #dane: Buffer<ArrayBuffer>
  #at = 0

  /** `na` to tyle bajtów, ile pewnie wystarczy; gdy zabraknie, paczka urośnie */
  constructor(na: number) {
    this.#dane = Buffer.allocUnsafeSlow(na)
  }

  #miejsce(n: number): void {
    if (this.#at + n <= this.#dane.length) return
    const wieksze = Buffer.allocUnsafeSlow(Math.max(this.#dane.length * 2, this.#at + n))
    this.#dane.copy(wieksze, 0, 0, this.#at)
    this.#dane = wieksze
  }

  czas(ms: number): void {
    this.#miejsce(8)
    this.#at = this.#dane.writeDoubleLE(ms, this.#at)
  }

  liczba(n: number): void {
    this.#miejsce(4)
    this.#at = this.#dane.writeUInt32LE(n, this.#at)
  }

  /** Długość o jeden większa, bo zero znaczy, że nic tu nie ma */
  bajty(data: Uint8Array | null): void {
    this.liczba(data ? data.length + 1 : 0)
    if (!data) return
    this.#miejsce(data.length)
    this.#dane.set(data, this.#at)
    this.#at += data.length
  }

  json(value: unknown): void {
    const text = JSON.stringify(value)
    this.#miejsce(4 + text.length * 3)
    const n = this.#dane.write(text, this.#at + 4)
    this.#dane.writeUInt32LE(n + 1, this.#at)
    this.#at += 4 + n
  }

  spis<T>(rzeczy: Iterable<T>, zapisz: (rzecz: T) => void): void {
    this.liczba(0)
    const poczatek = this.#at - 4
    let n = 0
    for (const rzecz of rzeczy) {
      zapisz(rzecz)
      n++
    }
    this.#dane.writeUInt32LE(n, poczatek)
  }

  gotowa(): Uint8Array<ArrayBuffer> {
    return new Uint8Array(this.#dane.buffer, 0, this.#at)
  }
}

/** Czyta to, co zapisało `Pakowanie`, w tej samej kolejności. Bajty to widoki na paczkę, a nie kopie. */
export class Rozpakowanie {
  readonly #dane: Buffer
  #at = 0

  constructor(paczka: Uint8Array) {
    this.#dane = Buffer.from(paczka.buffer, paczka.byteOffset, paczka.length)
  }

  czas(): number {
    this.#at += 8
    return this.#dane.readDoubleLE(this.#at - 8)
  }

  liczba(): number {
    this.#at += 4
    return this.#dane.readUInt32LE(this.#at - 4)
  }

  bajty(): Buffer | null {
    const n = this.liczba() - 1
    if (n < 0) return null
    this.#at += n
    return this.#dane.subarray(this.#at - n, this.#at)
  }

  spis<T>(czytaj: () => T): T[] {
    return Array.from({length: this.liczba()}, czytaj)
  }
}
