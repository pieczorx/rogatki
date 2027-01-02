import type {Component} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {party, play} from '../../party.ts'
import type {Skrot} from '../skroty.ts'
import Album from './Album.vue'
import Bar from './Bar.vue'
import Garaz from './Garaz.vue'
import Kalendarz from './Kalendarz.vue'
import Prezent from './Prezent.vue'
import Sekrety from './Sekrety.vue'
import Zlecenia from './Zlecenia.vue'

/** Panele zabaw, do rozpakowania w PANELE w Interfejs.vue */
export const PANELE_ZABAW = {
  zlecenia: Zlecenia,
  album: Album,
  sekrety: Sekrety,
  garaz: Garaz,
  kalendarz: Kalendarz,
  prezent: Prezent,
  bar: Bar
} satisfies Record<string, Component>

/** Przyciski zabaw, do rozpakowania w skroty.ts */
export const skrotyZabaw = (): Skrot[] => [
  {
    id: 'gesty',
    nazwa: tr('Gesty i rzuty'),
    bryla: 'nastroj',
    dzial: 'ludzie',
    run: () => (party.wheel = !party.wheel),
    wcisniety: () => party.wheel
  },
  {id: 'zlecenia', nazwa: tr('Zlecenia'), bryla: 'zlecenie', panel: 'zlecenia', dzial: 'zadania'},
  {id: 'album', nazwa: tr('Album'), bryla: 'album', panel: 'album', dzial: 'ja'},
  {id: 'sekrety', nazwa: tr('Sekrety'), bryla: 'sekrety', panel: 'sekrety', dzial: 'zadania'},
  {id: 'garaz', nazwa: tr('Rowery i skutery'), bryla: 'hulajnoga', panel: 'garaz', dzial: 'ja'},
  {id: 'kalendarz', nazwa: tr('Kalendarz'), bryla: 'kalendarz', panel: 'kalendarz', dzial: 'zadania'},
  {id: 'zdjecie', nazwa: tr('Zdjęcie'), bryla: 'oko', dzial: 'ja', run: () => play.photo(), tylkoTelefon: true}
]
