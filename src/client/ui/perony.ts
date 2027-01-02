import {shallowRef, watch} from 'vue'
import type {PeronKursu} from '../../shared/protocol.ts'
import {act, actions} from '../state.ts'

/** Tory na przystankach kursu, przy których są dwa. Wołać w `setup`; `kurs` mówi, kiedy zapytać od nowa. */
export function peronyKursu(id: number, kurs: () => string | null) {
  const lista = shallowRef<readonly PeronKursu[]>([])
  async function odswiez(): Promise<void> {
    if (!kurs()) return void (lista.value = [])
    const co = await actions.act({t: 'perony', train: id})
    if (co.ok && co.perony) lista.value = co.perony
  }
  watch(kurs, odswiez, {immediate: true})
  return {
    dla: (station: number): PeronKursu | undefined => lista.value.find(p => p.station === station),
    ustaw: async (station: number, peron: 0 | 1 | null): Promise<void> => {
      const co = await act({t: 'ustaw-peron', train: id, station, peron})
      if (co?.perony) lista.value = co.perony
    }
  }
}

export type PeronyKursu = ReturnType<typeof peronyKursu>
