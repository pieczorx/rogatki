import {reactive} from 'vue'
import type {Mewa, ZBaruId} from '../shared/zajecia.ts'
import {act, serverNow} from './state.ts'

/** Zajęcia pasażera w rejsie. Stan dla karty na ekranie i dla mew w świecie. */
export const rejs = reactive({
  /** Statek, na którym właśnie karmi się mewy */
  karmi: null as number | null,
  wynik: {trafiona: false, seria: 0, zlapane: 0, razem: 0} as Mewa,
  /** Ostatni rzut: numer zmienia się przy każdym, żeby karta mogła mignąć */
  rzut: null as {numer: number; trafiona: boolean} | null
})

let trwa = false
let numer = 0

export function karm(statek: number): void {
  rejs.karmi = statek
  rejs.rzut = null
  Object.assign(rejs.wynik, {trafiona: false, seria: 0, zlapane: 0})
}
export const przestan = (): void => void (rejs.karmi = null)

/** Jeden rzut; o tym, czy mewa złapała, decyduje chwila naciśnięcia, a nie dojścia wiadomości */
export async function rzucMewie(): Promise<void> {
  if (trwa || rejs.karmi === null) return
  trwa = true
  const result = await act({t: 'nakarm-mewe', czas: serverNow()})
  trwa = false
  if (!result?.mewa || rejs.karmi === null) return
  rejs.wynik = result.mewa
  rejs.rzut = {numer: ++numer, trafiona: result.mewa.trafiona}
}

export const zamow = (co: ZBaruId, wszystkim = false): void => void act({t: 'bar', co, wszystkim})
