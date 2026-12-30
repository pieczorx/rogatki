import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {DatabaseSync, type StatementSync} from 'node:sqlite'
import {Worker} from 'node:worker_threads'
import type {Porzadki} from './porzadki.ts'
import {plikWatku} from './watek.ts'

export type Kind =
  | 'gracz'
  | 'miasto'
  | 'budynek'
  | 'stacja'
  | 'pociag'
  | 'przejazd'
  | 'dzialka'
  | 'most'
  | 'wezel'
  | 'wiadukt'
  | 'semafor'
  | 'auto'
  | 'przesylka'
  /** Towar w drodze do magazynu */
  | 'transport'
  | 'statek'
  | 'ozdoba'
  | 'baner'
  | 'konto'
  | 'zakup'
  | 'kopia'

export interface Changes {
  meta: Record<string, string>
  chunks: Map<number, Uint8Array>
  put: Map<Kind, Map<number, object>>
  remove: Map<Kind, Set<number>>
}

/** Po tylu zapisanych wierszach dziennik bazy przepisuje się do właściwego pliku */
const DZIENNIK = 2000

/** Cały świat w jednym pliku SQLite. Kawałki mapy to bajty, reszta to JSON, więc nowe pole w obiekcie nie wymaga migracji. */
export class Store {
  readonly #db: DatabaseSync
  readonly #path: string
  readonly #getChunk: StatementSync
  readonly #putChunk: StatementSync
  readonly #putThing: StatementSync
  readonly #dropThing: StatementSync
  readonly #putMeta: StatementSync
  #wiersze = 0
  #porzadki: Worker | null = null
  readonly #zajety = new Int32Array(new SharedArrayBuffer(4))

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), {recursive: true})
    this.#path = path
    this.#db = new DatabaseSync(path)
    // NORMAL przy WAL może po awarii prądu stracić ostatnie sekundy, ale nie uszkodzi pliku
    this.#db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS chunks (id INTEGER PRIMARY KEY, data BLOB NOT NULL);
      CREATE TABLE IF NOT EXISTS things (kind TEXT NOT NULL, id INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (kind, id)) WITHOUT ROWID;
    `)
    this.#getChunk = this.#db.prepare('SELECT data FROM chunks WHERE id = ?')
    this.#putChunk = this.#db.prepare('INSERT INTO chunks (id, data) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data')
    this.#putThing = this.#db.prepare(
      'INSERT INTO things (kind, id, data) VALUES (?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET data = excluded.data'
    )
    this.#dropThing = this.#db.prepare('DELETE FROM things WHERE kind = ? AND id = ?')
    this.#putMeta = this.#db.prepare('INSERT INTO meta (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value')
  }

  meta(name: string): string | null {
    const row = this.#db.prepare('SELECT value FROM meta WHERE name = ?').get(name) as {value: string} | undefined
    return row?.value ?? null
  }

  chunk(id: number): Uint8Array | null {
    const row = this.#getChunk.get(id) as {data: Uint8Array} | undefined
    return row?.data ?? null
  }

  /** Które zapisane kawałki mają w sobie te bajty; liczy to SQLite, więc nie trzeba wczytywać całej mapy */
  chunksWith(bytes: Uint8Array): number[] {
    const rows = this.#db.prepare('SELECT id FROM chunks WHERE instr(data, ?) > 0').all(bytes) as {id: number}[]
    return rows.map(row => row.id)
  }

  all<T>(kind: Kind): T[] {
    const rows = this.#db.prepare('SELECT data FROM things WHERE kind = ? ORDER BY id').all(kind) as {data: string}[]
    return rows.map(row => JSON.parse(row.data) as T)
  }

  /** Wszystko albo nic: pieniądze i to, co za nie kupiono, nie mogą się rozjechać */
  save(changes: Changes): void {
    for (const job = this.write(changes); !job.next().done;);
  }

  /**
   * To samo co `save`, ale po jednym wierszu na krok, żeby dało się pisać między taktami. Wszystko trafia do bazy naraz,
   * dopiero w ostatnim kroku. `later` to rzeczy, które opisuje się dopiero, gdy przyjdzie na nie kolej.
   */
  *write(changes: Changes, later: Iterable<readonly [Kind, number, object]> = []): Generator<void> {
    this.#db.exec('BEGIN IMMEDIATE')
    let done = false
    try {
      for (const [name, value] of Object.entries(changes.meta)) this.#putMeta.run(name, value)
      // Pieniądze zmieniają się dalej, więc to, co musi do siebie pasować, opisuje się w jednej chwili
      const rows: [Kind, number, string][] = []
      for (const [kind, things] of changes.put) for (const [id, thing] of things) rows.push([kind, id, JSON.stringify(thing)])
      const gone = [...changes.remove].flatMap(([kind, ids]) => [...ids].map(id => [kind, id] as const))
      yield
      for (const [id, data] of changes.chunks) yield void this.#putChunk.run(id, data)
      for (const [kind, id, text] of rows) yield void this.#putThing.run(kind, id, text)
      for (const [kind, id] of gone) yield void this.#dropThing.run(kind, id)
      for (const [kind, id, thing] of later) yield void this.#putThing.run(kind, id, JSON.stringify(thing))
      this.#db.exec('COMMIT')
      done = true
      this.#wiersze += changes.chunks.size + rows.length + gone.length
      this.#sprzatnij()
    } finally {
      if (!done) this.#db.exec('ROLLBACK')
    }
  }

  /** Odkłada cały świat do pliku obok i zostawia w bazie tylko graczy, ich konta i zakupy, numerację i ziarno */
  startOver(players: readonly {id: number}[], version: number): void {
    if (this.#path !== ':memory:') this.#db.prepare('VACUUM INTO ?').run(`${this.#path}.swiat-${version - 1}`)
    this.#db.exec('BEGIN IMMEDIATE')
    try {
      this.#db.exec(
        "DELETE FROM chunks; DELETE FROM things WHERE kind NOT IN ('konto', 'zakup', 'baner'); DELETE FROM meta WHERE name NOT IN ('id', 'ziarno')"
      )
      for (const p of players) this.#putThing.run('gracz', p.id, JSON.stringify(p))
      this.#putMeta.run('swiat', String(version))
      this.#db.exec('COMMIT')
    } catch (error) {
      this.#db.exec('ROLLBACK')
      throw error
    }
  }

  /** Przepisanie dziennika zatrzymałoby grę na kilkadziesiąt milisekund, więc robi to osobny wątek */
  #sprzatnij(): void {
    if (this.#path === ':memory:' || this.#wiersze < DZIENNIK || Atomics.load(this.#zajety, 0)) return
    if (!this.#porzadki) {
      this.#db.exec('PRAGMA wal_autocheckpoint = 0')
      this.#porzadki = new Worker(plikWatku('porzadki'), {workerData: {path: this.#path, zajety: this.#zajety} satisfies Porzadki})
      // Gdy wątek nie wstanie, SQLite sprząta sam, tylko w środku taktu; `zajety` zostaje, więc nikt go już nie woła
      this.#porzadki.on('error', error => {
        console.error('[baza]', error)
        if (this.#db.isOpen) this.#db.exec('PRAGMA wal_autocheckpoint = 1000')
      })
      this.#porzadki.unref()
    }
    this.#wiersze = 0
    Atomics.store(this.#zajety, 0, 1)
    this.#porzadki.postMessage(null)
  }

  close(): void {
    if (this.#porzadki) {
      Atomics.wait(this.#zajety, 0, 1, 1000)
      void this.#porzadki.terminate()
    }
    this.#db.close()
  }
}
