/** Kolejka priorytetowa liczb całkowitych. Bez obiektów, bo wyszukiwanie trasy wkłada do niej dziesiątki tysięcy stanów. */
export class MinHeap {
  readonly #keys: number[] = []
  readonly #values: number[] = []

  get size(): number {
    return this.#keys.length
  }

  /** Najmniejszy klucz; pusta kolejka nie ma na co czekać */
  get next(): number {
    return this.#keys[0] ?? Infinity
  }

  push(value: number, key: number): void {
    const keys = this.#keys
    const values = this.#values
    let i = keys.length
    keys.push(key)
    values.push(value)
    while (i > 0) {
      const p = (i - 1) >> 1
      if (keys[p]! <= key) break
      keys[i] = keys[p]!
      values[i] = values[p]!
      i = p
    }
    keys[i] = key
    values[i] = value
  }

  /** Wartość o najmniejszym kluczu. Pustej kolejki nie wolno o nic pytać. */
  pop(): number {
    const keys = this.#keys
    const values = this.#values
    const top = values[0]!
    const key = keys.pop()!
    const value = values.pop()!
    const n = keys.length
    if (n) {
      let i = 0
      for (;;) {
        let c = i * 2 + 1
        if (c >= n) break
        if (c + 1 < n && keys[c + 1]! < keys[c]!) c++
        if (keys[c]! >= key) break
        keys[i] = keys[c]!
        values[i] = values[c]!
        i = c
      }
      keys[i] = key
      values[i] = value
    }
    return top
  }
}
