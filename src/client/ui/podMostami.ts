import {onMounted, type Ref, shallowRef} from 'vue'
import {bridgeType, type Placed} from '../../shared/catalog/mosty.ts'
import type {StatekType} from '../../shared/catalog/statki.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {type Ciasno, ciasnoPod, liczbyCiasno} from '../../shared/przejscie.ts'
import {act} from '../state.ts'

/** Mosty gracza z całego świata: przeglądarka zna tylko te z okolicy, a statek kupuje się nieraz daleko od nich */
export function mojeMosty(): Ref<readonly Placed[]> {
  const mosty = shallowRef<readonly Placed[]>([])
  onMounted(async () => {
    mosty.value = (await act({t: 'moje-mosty'}))?.mosty ?? []
  })
  return mosty
}

export interface Zawadza {
  b: Placed
  ciasno: Ciasno
  /** Tyle takich samych mostów gracz ma */
  ile: number
}

/** Pod iloma mostami statek przepłynie, a które go zatrzymają; te same mosty liczą się razem */
export function podMostami(type: StatekType, mosty: readonly Placed[]): {razem: number; zmiesci: number; zawadza: Zawadza[]} {
  const rodzaje = new Map<string, Zawadza | {b: Placed; ciasno: null; ile: number}>()
  for (const b of mosty) {
    const key = `${b.type} ${b.n} ${b.dir & 1}`
    const jest = rodzaje.get(key)
    if (jest) jest.ile++
    else rodzaje.set(key, {b, ciasno: ciasnoPod(type, b), ile: 1})
  }
  const zawadza = [...rodzaje.values()].filter((r): r is Zawadza => r.ciasno !== null).sort((a, b) => b.ile - a.ile)
  return {razem: mosty.length, zmiesci: mosty.length - zawadza.reduce((n, r) => n + r.ile, 0), zawadza}
}

/** „Kozłowy: 2,1 m, a trzeba 3,4 m” */
export function czemuZawadza({b, ciasno}: Zawadza): string {
  const {a, b: trzeba} = liczbyCiasno(ciasno)
  const p = {most: tr(bridgeType(b.type).name), a: say(a), b: say(trzeba)}
  return ciasno.co === 'wasko'
    ? tr('{most}: przejście na {a}, a trzeba {b}', p)
    : tr('{most}: wisi na {a}, a trzeba {b}', p)
}
