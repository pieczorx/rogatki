import {trybOf} from '../../shared/kursy.ts'
import {przystankiKursu} from '../../shared/linia.ts'
import type {Szkic, TrainSummary} from '../../shared/protocol.ts'
import {actions} from '../state.ts'
import {type LiniaNaMapie, ulozLinie} from './linieNaMapie.ts'

/** Przebieg moich linii na dużą mapę. Dziesięć autobusów na jednej linii to jedno pytanie, a odpowiedź starcza na minutę. */

const WAZNE_MS = 60_000
/** Serwer liczy drogi po trochu, więc o te, na które nie starczyło czasu, pyta się jeszcze raz */
const PROB = 40
/** Tyle numerów naraz przyjmuje serwer */
const NARAZ = 60

interface Znana {
  trasy: Szkic[]
  kiedy: number
}
const znane = new Map<string, Znana>()

/** Jeden pojazd z każdej linii: taki, który naprawdę po niej jeździ */
export function jedenZLinii(pojazdy: readonly TrainSummary[]): Map<string, TrainSummary> {
  const out = new Map<string, TrainSummary>()
  for (const p of pojazdy) {
    if (p.garaz || !p.driver || p.stops.length < 2) continue
    const klucz = `${przystankiKursu(p)} ${trybOf(p.tryb)} ${p.siec}`
    if (!out.has(klucz)) out.set(klucz, p)
  }
  return out
}

/** Ile linii zmieściło się w jednym pytaniu, a ile zostało, wie tylko serwer */
export function trasyLinii() {
  let ulozone: readonly LiniaNaMapie[] = []
  let zamkniete = false
  let pyta = false

  function uloz(linie: ReadonlyMap<string, TrainSummary>): void {
    ulozone = ulozLinie(
      [...linie].flatMap(([klucz, p]) => {
        const znana = znane.get(klucz)
        return znana ? [{numer: p.linia ?? '', trasy: znana.trasy}] : []
      })
    )
  }

  async function odswiez(pojazdy: readonly TrainSummary[]): Promise<void> {
    const linie = jedenZLinii(pojazdy)
    for (const klucz of znane.keys()) if (!linie.has(klucz)) znane.delete(klucz)
    uloz(linie)
    if (pyta) return
    pyta = true
    for (let raz = 0; raz < PROB; raz++) {
      const teraz = performance.now()
      const stare = [...linie].filter(([klucz]) => !(teraz - (znane.get(klucz)?.kiedy ?? -Infinity) < WAZNE_MS)).slice(0, NARAZ)
      if (!stare.length) break
      const co = await actions.act({t: 'trasy', trains: stare.map(([, p]) => p.id)})
      if (!co.ok) break
      const przyszly = new Map(co.trasy?.map(t => [t.id, t.trasy]))
      for (const [klucz, p] of stare) {
        const trasy = przyszly.get(p.id)
        if (trasy) znane.set(klucz, {trasy, kiedy: teraz})
      }
      uloz(linie)
      await new Promise(dalej => setTimeout(dalej, przyszly.size ? 60 : 250))
      if (zamkniete) break
    }
    pyta = false
  }

  return {linie: () => ulozone, odswiez, zamknij: () => void (zamkniete = true)}
}
