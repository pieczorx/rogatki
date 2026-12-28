import {reactive, watch} from 'vue'
import {ui} from '../state.ts'
import {polka} from './narzedzia.ts'
import {skroty} from './skroty.ts'

/** Co właśnie doszło na półkę i do ikon, a jeszcze się nie przedstawiło. Kto wraca do gry, dostaje wszystko bez fanfar. */
export const doszlo = reactive({polka: [] as string[], ikony: [] as string[]})

/** Tyle świeci tabliczka „Nowe”, licząc od chwili, gdy ją widać */
export const NOWE_MS = 9000

function sledz(lista: () => readonly {id: string}[], gdzie: keyof typeof doszlo): void {
  let kto: number | undefined
  let znane = new Set<string>()
  watch(
    () =>
      [
        ui.me?.id,
        lista()
          .map(n => n.id)
          .join()
      ] as const,
    ([id, klucz]) => {
      const teraz = klucz.split(',')
      if (id !== undefined && id === kto) doszlo[gdzie].push(...teraz.filter(n => !znane.has(n)))
      else znane = new Set()
      kto = id
      for (const n of teraz) znane.add(n)
    },
    {immediate: true}
  )
}
sledz(polka, 'polka')
sledz(skroty, 'ikony')
