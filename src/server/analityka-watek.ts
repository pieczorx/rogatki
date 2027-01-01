import {dirname, join} from 'node:path'
import {parentPort, workerData} from 'node:worker_threads'
import {doCzytania, otworz} from './analityka/baza.ts'
import {Kraje} from './analityka/kraj.ts'
import {RAPORTY} from './analityka/raporty.ts'
import type {Polecenie, Watek, Wpis} from './analityka/wpisy.ts'
import {Zapis} from './analityka/zapis.ts'

/**
 * Osobny wątek statystyk, w dwóch rolach. Jeden pisze i działa zawsze, drugi czyta dla panelu i wstaje tylko wtedy, gdy
 * ktoś go otworzy. Gra z żadnym nie rozmawia w takcie, więc wolny dysk i długie zapytanie nic jej nie robią.
 */

const {rola, plik, stan} = workerData as Watek
const port = parentPort!

async function pisz(): Promise<void> {
  const kraje = new Kraje()
  // Zły plik z krajami to najwyżej zgadywanie z języka
  await kraje.wczytaj(join(dirname(plik), 'kraje.csv')).catch((error: unknown) => console.error('[statystyki] kraje.csv', error))
  const db = otworz(plik)
  const zapis = new Zapis(db, kraje)
  if (kraje.ile) console.log(`[statystyki] kraje z pliku, zakresów: ${kraje.ile}`)
  let porzadki: Generator<void> | null = null
  let ostatni = ''

  const krok = (): void => {
    try {
      if (!porzadki || porzadki.next().done) porzadki = null
    } catch (error) {
      porzadki = null
      console.error('[statystyki] porządki', error instanceof Error ? error.message : error)
    }
    if (porzadki) setImmediate(krok)
  }

  port.on('message', (wpisy: (Wpis | Polecenie)[]) => {
    try {
      zapis.przyjmij(wpisy)
    } catch (error) {
      const tekst = error instanceof Error ? error.message : String(error)
      if (tekst !== ostatni) console.error('[statystyki] paczka przepadła:', tekst)
      ostatni = tekst
    }
    Atomics.sub(stan, 0, 1)
    const z = wpisy.find(w => w[0] === 'sprzataj')
    if (z && !porzadki) {
      porzadki = zapis.sprzataj((z[1] as {czas: number}).czas)
      setImmediate(krok)
    }
    if (!wpisy.some(w => w[0] === 'koniec')) return
    db.close()
    Atomics.store(stan, 1, 1)
    Atomics.notify(stan, 1)
    port.close()
  })
}

/** Pytanie z panelu: numer, nazwa raportu z raporty.ts i to, czego dotyczy */
export type Pytanie = [nr: number, co: string, args: unknown]
export type Odpowiedz = [nr: number, blad: string | null, wynik: unknown]

function czytaj(): void {
  const db = doCzytania(plik)
  port.on('message', ([nr, co, args]: Pytanie) => {
    let odpowiedz: Odpowiedz
    try {
      const raport = Object.hasOwn(RAPORTY, co) ? RAPORTY[co as keyof typeof RAPORTY] : null
      if (!raport) throw new Error(`Nie ma raportu ${co}`)
      odpowiedz = [nr, null, (raport as (db: unknown, args: unknown) => unknown)(db, args)]
    } catch (error) {
      odpowiedz = [nr, error instanceof Error ? error.message : String(error), null]
    }
    port.postMessage(odpowiedz)
  })
}

if (rola === 'pisze') await pisz()
else czytaj()
