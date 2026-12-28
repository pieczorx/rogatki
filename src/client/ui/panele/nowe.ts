import type {Component} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ui} from '../../state.ts'
import type {Skrot} from '../skroty.ts'
import Auta from './Auta.vue'
import Auto from './Auto.vue'
import Budynek from './Budynek.vue'
import Drogi from './Drogi.vue'
import Dzialka from './Dzialka.vue'
import Kram from './Kram.vue'
import Mosty from './Mosty.vue'
import Plecak from './Plecak.vue'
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
  plecak: Plecak,
  drogi: Drogi,
  mosty: Mosty
} satisfies Record<string, Component>

export const skrotyNowe = (): Skrot[] => [
  {id: 'telefon', nazwa: tr('Telefon'), bryla: 'telefon', panel: 'telefon', licznik: () => ui.me?.unread ?? 0},
  {id: 'plecak', nazwa: tr('Plecak'), bryla: 'plecak', panel: 'plecak', gdy: () => Object.keys(ui.me?.items ?? {}).length > 0},
  {id: 'auta', nazwa: tr('Moje auta'), bryla: 'auto', panel: 'auta', gdy: () => !!ui.me?.stats.auta}
]
