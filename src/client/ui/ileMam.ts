import {onBeforeUnmount, onMounted, shallowReactive} from 'vue'
import type {CoMam, IleMam} from '../../shared/protocol.ts'
import {actions} from '../state.ts'

/** Ile sztuk każdego rodzaju gracz ma na całej mapie. Zostaje między otwarciami sklepu, więc liczby są od razu. */
const mam = shallowReactive<Record<CoMam, IleMam['ile']>>({budynki: {}, przystanki: {}})
export const ileMam = (co: CoMam, type: string): readonly [stoi: number, wBudowie: number] => mam[co][type] ?? [0, 0]

/** Budowy kończą się same, kiedy sklep jest otwarty */
const CO_MS = 15_000

/** Cicho: licznik w sklepie nie jest wart komunikatu o odmowie */
async function odswiez(co: CoMam): Promise<void> {
  const wynik = await actions.act({t: 'ile-mam', co})
  if (wynik.ok && wynik.mam) mam[co] = wynik.mam.ile
}

/** Sklep wywołuje to raz, a kafelki czytają `ileMam` */
export function liczMoje(co: CoMam): void {
  let zegar = 0
  onMounted(() => {
    void odswiez(co)
    zegar = window.setInterval(() => void odswiez(co), CO_MS)
  })
  onBeforeUnmount(() => clearInterval(zegar))
}
