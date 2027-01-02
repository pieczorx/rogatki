import w01 from './0.1.ts'
import w02 from './0.2.ts'
import w03 from './0.3.ts'
import w04 from './0.4/index.ts'
import w041 from './0.4.1/index.ts'
import w05 from './0.5/index.ts'
import w06 from './0.6/index.ts'
import w061 from './0.6.1.ts'
import w07 from './0.7/index.ts'
import w08 from './0.8/index.ts'
import w09 from './0.9/index.ts'
import w091 from './0.9.1.ts'
import w010 from './0.10.ts'
import w0103 from './0.10.3.ts'
import w0104 from './0.10.4.ts'
import w0105 from './0.10.5.ts'
import w011 from './0.11/index.ts'
import w0111 from './0.11.1.ts'
import w0113 from './0.11.3.ts'
import w0114 from './0.11.4.ts'
import w0115 from './0.11.5.ts'
import w0117 from './0.11.7.ts'
import w0119 from './0.11.9.ts'
import w01111 from './0.11.11.ts'
import w01112 from './0.11.12.ts'
import w01113 from './0.11.13.ts'
import w013 from './0.13.ts'
import w014 from './0.14/index.ts'
import w01114 from './0.11.14.ts'
import w01115 from './0.11.15.ts'
import w012 from './0.12/index.ts'
import type {Nowosc, Wersja} from './typy.ts'

export type {Gdzie, Nowosc, Wersja} from './typy.ts'

/** Wszystkie wersje, od najnowszej */
export const WERSJE: readonly Wersja[] = [
  w014,
  w013,
  w012,
  w01115,
  w01114,
  w01113,
  w01112,
  w01111,
  w0119,
  w0117,
  w0115,
  w0114,
  w0113,
  w0111,
  w011,
  w0105,
  w0104,
  w0103,
  w010,
  w091,
  w09,
  w08,
  w07,
  w061,
  w06,
  w05,
  w041,
  w04,
  w03,
  w02,
  w01
]

/** Co ktoś już widział. Zapisuje się przy postaci, więc drugi komputer nie zaczyna od nowa. */
export interface Obejrzane {
  /** Do tej wersji włącznie zna wszystko: przy niej zaczął albo wszystko w niej obejrzał */
  od: string
  /** Numery nowości z późniejszych wersji i `wersja:0.5`, gdy widział jej kartkę */
  ids: readonly string[]
}

/** Nowa osoba nie widziała gry przed zmianą, więc dla niej nic nie jest nowe */
export const naBiezaco = (): Obejrzane => ({od: WERSJE[0]!.id, ids: []})
/** Tak zaczyna postać z czasów, gdy nikt nie pamiętał, co już widziano */
export const SPRZED: Obejrzane = {od: '0.3', ids: []}

export const kartka = (w: Wersja): string => `wersja:${w.id}`

/** Najważniejsze rzeczy wersji, gdy nie ma miejsca na wszystkie */
export const najwieksze = (w: Pick<Wersja, 'nowosci'>, ile: number): Nowosc[] =>
  [...w.nowosci.filter(n => n.wielka), ...w.nowosci.filter(n => !n.wielka)].slice(0, ile)

/** Wersje, które wyszły, odkąd ktoś ostatnio był ze wszystkim na bieżąco */
export const nieznane = ({od}: Obejrzane): readonly Wersja[] =>
  WERSJE.slice(
    0,
    Math.max(
      0,
      WERSJE.findIndex(w => w.id === od)
    )
  )

/** Dopisuje obejrzane. Śmieci odpadają, a wersja obejrzana w całości zostaje jednym numerem zamiast listy. */
export function dopisz(stan: Obejrzane, nowe: readonly string[]): Obejrzane {
  const ids = new Set([...stan.ids, ...nowe])
  let {od} = stan
  for (const w of nieznane(stan).toReversed()) {
    if (!w.nowosci.every(n => ids.has(n.id))) break
    od = w.id
  }
  const znane = new Set(nieznane({od, ids: []}).flatMap(w => [kartka(w), ...w.nowosci.map(n => n.id)]))
  return {od, ids: [...ids].filter(id => znane.has(id))}
}

/** Dwie postacie albo dwa komputery: widziane raz jest widziane */
export function polacz(a: Obejrzane, b: Obejrzane): Obejrzane {
  const [nowszy, starszy] = nieznane(a).length <= nieznane(b).length ? [a, b] : [b, a]
  return dopisz(nowszy, starszy.ids)
}

export const czekaja = (stan: Obejrzane): Nowosc[] => nieznane(stan).flatMap(w => w.nowosci.filter(n => !stan.ids.includes(n.id)))
