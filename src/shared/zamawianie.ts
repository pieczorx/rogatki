import type {Goods} from './catalog/types.ts'
import {cenaHurtowa, czasDostawy, HURTOWNIA_DALEKO, kosztDostawy} from './surowce.ts'

/** Ile kosztuje i trwa zamówienie towaru do magazynu. Ekran pokazuje tę samą liczbę, którą serwer pobiera. */
export interface WycenaZamowienia {
  /** Sam towar: zero, gdy jedzie z własnego magazynu */
  towar: number
  dostawa: number
  koszt: number
  /** Droga w ms */
  czas: number
}

/** Z własnego magazynu, oddalonego o `far` pól */
export const zMagazynu = (n: number, far: number): WycenaZamowienia => {
  const dostawa = kosztDostawy(far, n)
  return {towar: 0, dostawa, koszt: dostawa, czas: czasDostawy(far)}
}

/** Z hurtowni; `far` to odległość do krainy towaru, a dla zwykłych towarów `HURTOWNIA_DALEKO` */
export const zHurtowni = (goods: Goods, n: number, far = HURTOWNIA_DALEKO): WycenaZamowienia => {
  const towar = cenaHurtowa(goods, n, far)
  const dostawa = kosztDostawy(far, n)
  return {towar, dostawa, koszt: towar + dostawa, czas: czasDostawy(far)}
}
