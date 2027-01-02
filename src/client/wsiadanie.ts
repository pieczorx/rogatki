import {reactive} from 'vue'
import {statekType} from '../shared/catalog/statki.ts'
import {tylkoTowar} from '../shared/kolejka.ts'
import {stopTypeOf} from '../shared/catalog/przystanki.ts'
import {farFromHull} from '../shared/zegluga.ts'
import {CZEKA_MS, ODLICZANIE_MS} from '../shared/wsiadanie.ts'
import type {StationInfo, TrainInfo} from '../shared/protocol.ts'
import {world} from './world.ts'

/**
 * Samo wsiadanie z peronu. Kto stoi na pasie dla czekających i nigdzie nie idzie, tego pojazd zabiera po krótkim odliczaniu.
 * Każdy ruch, klawisz X, Esc albo przycisk odwołuje je i gra nie pyta drugi raz o ten sam pojazd.
 */

/** Pociąg, tramwaj, autobus albo prom, który właśnie tu stoi */
export interface Pojazd {
  /** Numer kursu; prom ma osobno numer statku */
  id: number
  statek: number | null
  info: TrainInfo
}

export const wsiadanie = reactive({
  /** Do czego i do kiedy (zegar przeglądarki) można jeszcze odmówić */
  teraz: null as {pojazd: Pojazd; od: number; do: number; inne: readonly Pojazd[]} | null,
  /** Przystanek, na którym pasażer wysiądzie sam */
  cel: null as number | null
})

/** Wypełnia je część gry, która odlicza; klawisz i przycisk wołają tylko to. True = było co odwołać. */
export const odwolanie = {odwolaj: (): boolean => false, wybierz: (_id: number): void => undefined}

/** Tyle bez żadnego ruchu to już nie czekanie, tylko obiad: takiej postaci nikt nigdzie nie wywiezie */
const OBIAD_MS = 4 * 60_000
/** Po tylu ms jazdy pojazd naprawdę odjechał. Krócej to opis, który przyszedł po wieści, że gracz już wysiadł. */
const ODJECHAL_MS = 2500
/** Od burty do czekającego; głębiej na peronie stoi się po to, żeby popatrzeć */
const PRZY_DRZWIACH = 0.75
const PRZY_BURCIE = 1.3
/** Przy dwóch pojazdach trzeba przeczytać oba numery, więc odliczanie daje na to chwilę więcej */
export const WYBOR_MS = 3000

/** Co odliczanie musi wiedzieć o graczu w tej klatce */
export interface Chwila {
  now: number
  /** Przystanek, na którego peronie stoi; null poza peronem */
  peron: StationInfo | null
  x: number
  y: number
  idzie: boolean
  /** Siedzi, buduje, czyta panel albo pisze */
  zajety: boolean
  /** Kogo prowadzi nawigacja, ten nie musi stać na samym pasie: tyle pól od burty wystarczy */
  zasieg?: number | undefined
  /** Nawigacja czeka na inny pojazd, więc ten niech jedzie bez gracza */
  nieTen?: (id: number) => boolean
  /** Pociąg w zasięgu podanej liczby pól od tego punktu */
  przy: (x: number, y: number, reach: number) => number | null
  /** Wszystkie pociągi, do których stąd się wsiądzie, od najbliższego: po drugiej stronie peronu bywa drugi */
  obok?: (x: number, y: number) => readonly number[]
}

type Krok = {co: 'trzymaj' | 'wsiadaj'; pojazd: Pojazd} | null

export class Odliczanie {
  #stoi = 0
  /** Kiedy ostatnio szedł; null, dopóki od wejścia do gry nie zrobił kroku */
  #szedl: number | null = null
  /** Kurs, którym gracz nie chce jechać, dopóki ten stoi */
  #odmowa: number | null = null
  /** Od kiedy ten kurs jest w drodze */
  #jedzie: number | null = null
  /** Przystanek, na którym gracz woli zostać */
  #zostaje: number | null = null

  /** Pojazd, z którego właśnie się wysiadło, stoi jeszcze obok i nie może wciągnąć z powrotem */
  wysiadl(id: number): void {
    this.#odmowa = id
  }

  /** Odmowa dotyczy jednego postoju: gdy pojazd wróci, będzie to już nowe pytanie */
  #zapomnij(now: number): void {
    if (this.#odmowa === null || stoi(this.#odmowa)) this.#jedzie = null
    else if (now - (this.#jedzie ??= now) >= ODJECHAL_MS) this.#odmowa = this.#jedzie = null
  }

  /** Nie teraz: `na` mówi, czy chodzi o ten jeden pojazd, czy o cały pobyt na peronie */
  odwolaj(na: 'pojazd' | 'peron', peron: StationInfo | null): void {
    if (wsiadanie.teraz) this.#odmowa = wsiadanie.teraz.pojazd.id
    if (na === 'peron') this.#zostaje = peron?.id ?? null
    wsiadanie.teraz = null
  }

  /** Gracz pokazał ten drugi pojazd: odliczanie zaczyna się od nowa, już do niego */
  wybierz(id: number, now: number): Pojazd | null {
    const {teraz} = wsiadanie
    const pojazd = teraz?.inne.find(p => p.id === id)
    if (!teraz || !pojazd) return null
    const inne = [teraz.pojazd, ...teraz.inne.filter(p => p !== pojazd)]
    wsiadanie.teraz = {pojazd, od: now, do: now + ODLICZANIE_MS, inne}
    return pojazd
  }

  krok(c: Chwila): Krok {
    const {teraz} = wsiadanie
    if (c.idzie) this.#szedl = c.now
    if (this.#zostaje !== null && c.peron?.id !== this.#zostaje) this.#zostaje = null
    this.#zapomnij(c.now)
    if (c.idzie || c.zajety || !c.peron || tylkoTowar(stopTypeOf(c.peron))) {
      this.#stoi = c.now
      if (teraz) this.odwolaj('pojazd', null)
      return null
    }
    if (teraz) {
      const stoja = wszystkie(c, c.peron)
      const p = stoja.find(one => one.id === teraz.pojazd.id)
      // Kierowca, który nie czeka, po prostu odjechał
      if (!p) {
        wsiadanie.teraz = null
        return null
      }
      const inne = stoja.filter(one => one !== p)
      if (inne.map(one => one.id).join() !== teraz.inne.map(one => one.id).join()) teraz.inne = inne
      if (c.now < teraz.do) return null
      this.odwolaj('pojazd', null)
      return {co: 'wsiadaj', pojazd: p}
    }
    if (c.now - this.#stoi < CZEKA_MS || this.#szedl === null || c.now - this.#szedl > OBIAD_MS || this.#zostaje !== null) return null
    const pojazd = wPoblizu(c, c.peron)
    if (!pojazd || pojazd.id === this.#odmowa || c.nieTen?.(pojazd.id)) return null
    const inne = wszystkie(c, c.peron).filter(one => one.id !== pojazd.id)
    wsiadanie.teraz = {pojazd, od: c.now, do: c.now + ODLICZANIE_MS + (inne.length ? WYBOR_MS : 0), inne}
    return {co: 'trzymaj', pojazd}
  }
}

/** Stoi na przystanku z otwartymi drzwiami i ktoś go prowadzi */
const otwarte = (t: TrainInfo | null | undefined): t is TrainInfo => t?.status === 'stacja' && t.driver !== null

const statekKursu = (id: number): number | null => {
  for (const b of world.statki.values()) if (b.info.kurs?.id === id) return b.info.id
  return null
}

function stoi(id: number): boolean {
  const t = world.trains.get(id)
  if (t) return otwarte(t)
  const s = statekKursu(id)
  return s !== null && otwarte(world.statki.get(s)?.info.kurs)
}

/** Najbliższy i reszta, która stoi teraz na tym przystanku z otwartymi drzwiami. Drugi prom czeka zwykle przy swoim pirsie. */
function wszystkie(c: Chwila, peron: StationInfo): Pojazd[] {
  const pierwszy = wPoblizu(c, peron)
  const out = pierwszy ? [pierwszy] : []
  if (peron.layer === 'woda') return out
  for (const id of c.obok?.(c.x, c.y) ?? []) {
    const t = world.trains.get(id)
    if (id !== pierwszy?.id && otwarte(t) && t.seats && t.layer === peron.layer && !c.nieTen?.(id)) out.push({id, statek: null, info: t})
  }
  return out
}

function wPoblizu(c: Chwila, peron: StationInfo): Pojazd | null {
  if (peron.layer === 'woda') {
    for (const b of world.statki.values()) {
      const {kurs} = b.info
      if (!otwarte(kurs) || farFromHull(statekType(b.info.type), b, c.x, c.y) > Math.max(PRZY_BURCIE, c.zasieg ?? 0)) continue
      return {id: kurs.id, statek: b.info.id, info: kurs}
    }
    return null
  }
  const id = c.przy(c.x, c.y, c.zasieg ?? PRZY_DRZWIACH)
  const t = id === null ? undefined : world.trains.get(id)
  // Do towarowego nikt nie wsiada sam: nie ma tam na czym usiąść
  if (!otwarte(t) || !t.seats || t.layer !== peron.layer) return null
  return {id: t.id, statek: null, info: t}
}
