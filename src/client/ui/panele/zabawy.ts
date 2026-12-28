import type {Component} from 'vue'
import {party, play} from '../../party.ts'
import type {Skrot} from '../skroty.ts'
import Album from './Album.vue'
import Garaz from './Garaz.vue'
import Kalendarz from './Kalendarz.vue'
import Prezent from './Prezent.vue'
import Zlecenia from './Zlecenia.vue'

/** Panele zabaw, do rozpakowania w PANELE w Interfejs.vue */
export const PANELE_ZABAW = {zlecenia: Zlecenia, album: Album, garaz: Garaz, kalendarz: Kalendarz, prezent: Prezent} satisfies Record<
  string,
  Component
>

/** Przyciski zabaw, do rozpakowania w skroty.ts */
export const skrotyZabaw = (): Skrot[] => [
  {id: 'gesty', nazwa: 'Gesty i rzuty', bryla: 'nastroj', run: () => (party.wheel = !party.wheel), wcisniety: () => party.wheel},
  {id: 'zlecenia', nazwa: 'Zlecenia', bryla: 'zlecenie', panel: 'zlecenia'},
  {id: 'album', nazwa: 'Album', bryla: 'album', panel: 'album'},
  {id: 'garaz', nazwa: 'Pojazdy', bryla: 'hulajnoga', panel: 'garaz'},
  {id: 'kalendarz', nazwa: 'Kalendarz', bryla: 'kalendarz', panel: 'kalendarz', tylkoTelefon: true},
  {id: 'zdjecie', nazwa: 'Zdjęcie', bryla: 'oko', run: () => play.photo(), tylkoTelefon: true}
]
