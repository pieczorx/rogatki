import {czynny, gotowy} from '../shared/budowy.ts'
import {goscie, type StanLadowania, stanLadowania} from '../shared/ladowanie.ts'
import type {AutoInfo, BuildingInfo} from '../shared/protocol.ts'
import {serverNow, ui} from './state.ts'
import {type ParkedAuto, world} from './world.ts'

/** Co ekran wie o ładowaniu. Liczy to z tych samych reguł i tego samego zegara co serwer, więc nie musi o nic pytać. */

export const stanAuta = (a: AutoInfo): StanLadowania | null => (a.lad ? stanLadowania(a.fuel, a.lad, serverNow()) : null)
/** Ile naprawdę jest w baku: na kablu przybywa z każdą chwilą, a serwer odzywa się tylko co jakiś czas */
export const wBaku = (a: AutoInfo): number => stanAuta(a)?.fuel ?? a.fuel

export const toLadowarka = (b: BuildingInfo): boolean => gotowy(b) && czynny(b).fuel === 'prad'

export interface Zajeta {
  /** Auto gracza; null = ktoś z tła */
  auto: ParkedAuto | null
  /** Kiedy skończy: obcy odjedzie, a auto gracza będzie pełne */
  do: number
}

/** Kto teraz zajmuje ładowarkę */
export function ktoStoi(b: BuildingInfo): Zajeta | null {
  const now = serverNow()
  for (const a of world.autos.values()) if (a.info.lad?.stand === b.id) return {auto: a, do: now + stanAuta(a.info)!.zostalo}
  const obcy = b.owner === null ? goscie(b.id, now, b.ladowarka?.przerwy ?? []) : []
  return obcy.length ? {auto: null, do: obcy.at(-1)!.do} : null
}

/** Ilu obcych stoi tu i czeka, aż ktoś odjedzie. Przyjechali pierwsi, więc są przede mną. */
export const obcyWKolejce = (b: BuildingInfo): number =>
  b.owner === null ? goscie(b.id, serverNow(), b.ladowarka?.przerwy ?? []).filter(w => w.od > serverNow()).length : 0
/** Którym w kolejce graczy jestem, od 1; 0 = nie stoję w niej */
export const mojaKolej = (b: BuildingInfo): number => (b.ladowarka?.kolejka.findIndex(q => q.id === ui.me?.id) ?? -1) + 1
/** Czy ktoś inny ma tu pierwszeństwo */
export const czekaKtosInny = (b: BuildingInfo): boolean => {
  const first = b.ladowarka?.kolejka[0]
  return first !== undefined && first.id !== ui.me?.id
}
