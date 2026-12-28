import type {Component} from 'vue'
import type {Skrot} from '../skroty.ts'
import Auta from './Auta.vue'
import Auto from './Auto.vue'
import Budynek from './Budynek.vue'
import Drogi from './Drogi.vue'
import Dzialka from './Dzialka.vue'
import Kram from './Kram.vue'
import Mosty from './Mosty.vue'
import Salon from './Salon.vue'
import Telefon from './Telefon.vue'

/** Panele ziemi, sklepów, aut i telefonu, do rozpakowania w PANELE w Interfejs.vue */
export const PANELE_NOWE = {
  dzialka: Dzialka,
  budynek: Budynek,
  kram: Kram,
  auto: Auto,
  auta: Auta,
  salon: Salon,
  telefon: Telefon,
  drogi: Drogi,
  mosty: Mosty
} satisfies Record<string, Component>

export const skrotyNowe = (): Skrot[] => [
  {id: 'telefon', nazwa: 'Telefon', bryla: 'czat', panel: 'telefon'},
  {id: 'auta', nazwa: 'Moje auta', bryla: 'sklep', panel: 'auta'}
]
