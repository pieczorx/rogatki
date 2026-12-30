import {constants, type NodeGCPerformanceDetail, type PerformanceEntry, PerformanceObserver} from 'node:perf_hooks'
import {getHeapStatistics} from 'node:v8'

/** Tyle sterty może być zajęte zaraz po porządkach, zanim zacznie się robić ciasno */
const CIASNO = 0.8
const CO_ILE_MS = 60_000

const mb = (bajty: number): number => Math.round(bajty / 1024 / 1024)

/** Sterta w megabajtach i to, przy ilu serwer pada */
export function sterta(): {zajete: number; limit: number} {
  const {used_heap_size, heap_size_limit} = getHeapStatistics()
  return {zajete: mb(used_heap_size), limit: mb(heap_size_limit)}
}

/**
 * Gdy sterta się skończy, Node pada bez słowa wyjaśnienia, więc serwer uprzedza o tym w logu. Patrzy zaraz po wielkich
 * porządkach: przed nimi sterta zawsze jest pełna śmieci i nic to nie znaczy.
 */
export function pilnujPamieci(stan = sterta, mow: (text: string) => void = console.warn): (gc: number) => void {
  let nastepny = 0
  const sprawdz = (gc: number): void => {
    const {zajete, limit} = stan()
    const now = Date.now()
    if (gc !== constants.NODE_PERFORMANCE_GC_MAJOR || zajete < limit * CIASNO || now < nastepny) return
    nastepny = now + CO_ILE_MS
    mow(
      `[pamięć] Świat zajmuje ${zajete} z ${limit} MB sterty, i to po porządkach. Przy ${limit} MB serwer padnie: potrzebuje większego --max-old-space-size i większego mem_limit.`
    )
  }
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) sprawdz((e as PerformanceEntry & {detail: NodeGCPerformanceDetail}).detail.kind!)
  }).observe({entryTypes: ['gc']})
  return sprawdz
}
