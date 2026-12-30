import {DatabaseSync} from 'node:sqlite'
import {parentPort, workerData} from 'node:worker_threads'

/**
 * Osobny wątek bazy. SQLite dopisuje zmiany na końcu dziennika i co jakiś czas przepisuje je do właściwego pliku, a to
 * trwa kilkadziesiąt milisekund, bo czeka się na dysk. Tutaj może czekać do woli: gra w tym czasie liczy dalej.
 */
export interface Porzadki {
  path: string
  /** Jedynka, dopóki ten wątek ma otwartą bazę */
  zajety: Int32Array<SharedArrayBuffer>
}

const {path, zajety} = workerData as Porzadki

parentPort!.on('message', () => {
  try {
    const db = new DatabaseSync(path)
    try {
      db.exec('PRAGMA wal_checkpoint(PASSIVE)')
    } finally {
      db.close()
    }
  } catch (error) {
    // Nic nie przepadło: dziennik przepisze się następnym razem albo przy zamykaniu serwera
    console.error('[baza]', error)
  }
  Atomics.store(zajety, 0, 0)
  Atomics.notify(zajety, 0)
})
