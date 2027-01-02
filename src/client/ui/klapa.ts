import {reactive} from 'vue'

/** Gracz na moście zwodzonym: dzwonek każe zejść albo jest już za późno i trzeba się trzymać. Pisze to `cechy/klapa.ts`. */
export const klapa = reactive({
  stan: null as 'zejdz' | 'zjedz' | 'wisi' | null,
  /** Całe sekundy do ruszenia przęsła i jaka część dzwonka już minęła */
  sekund: 0,
  czesc: 0,
  /** Od kiedy się trzyma, w zegarze przeglądarki */
  od: 0
})
