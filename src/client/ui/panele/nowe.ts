import type {Component} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {bezMiejsca, moje, otworzMoje} from '../../banery.ts'
import {mowiOBilecie} from '../../bilet.ts'
import {propozycje} from '../../misje.ts'
import {ui} from '../../state.ts'
import {swieze} from '../nowosci.ts'
import type {Skrot} from '../skroty.ts'
import Auta from './Auta.vue'
import Auto from './Auto.vue'
import Baner from './Baner.vue'
import BiletMiesieczny from './BiletMiesieczny.vue'
import Budynek from './Budynek.vue'
import Butik from './Butik.vue'
import Drogi from './Drogi.vue'
import Dzialka from './Dzialka.vue'
import Kasa from './Kasa.vue'
import Kompas from './Kompas.vue'
import Konto from './Konto.vue'
import Kram from './Kram.vue'
import Misje from './Misje.vue'
import Mosty from './Mosty.vue'
import Myto from './Myto.vue'
import Nowosci from './Nowosci.vue'
import Ozdoba from './Ozdoba.vue'
import Ozdoby from './Ozdoby.vue'
import Plecak from './Plecak.vue'
import Poziom from './Poziom.vue'
import Powrot from './Powrot.vue'
import Prywatnosc from './Prywatnosc.vue'
import Przystanki from './Przystanki.vue'
import Reklamy from './Reklamy.vue'
import Salon from './Salon.vue'
import Serwis from './Serwis.vue'
import Sklepy from './Sklepy.vue'
import Finanse from './Finanse.vue'
import GdzieMam from './GdzieMam.vue'
import Statek from './Statek.vue'
import Statki from './Statki.vue'
import Stocznia from './Stocznia.vue'
import Surowce from './Surowce.vue'
import Szkody from './Szkody.vue'
import Taxi from './Taxi.vue'
import Telefon from './Telefon.vue'

/** Panele ziemi, sklepów, aut i telefonu, do rozpakowania w PANELE w Interfejs.vue */
export const PANELE_NOWE = {
  dzialka: Dzialka,
  budynek: Budynek,
  kram: Kram,
  auto: Auto,
  auta: Auta,
  salon: Salon,
  serwis: Serwis,
  telefon: Telefon,
  taxi: Taxi,
  plecak: Plecak,
  kompas: Kompas,
  drogi: Drogi,
  myto: Myto,
  mosty: Mosty,
  przystanki: Przystanki,
  ozdoby: Ozdoby,
  ozdoba: Ozdoba,
  baner: Baner,
  bilet: BiletMiesieczny,
  stocznia: Stocznia,
  statek: Statek,
  statki: Statki,
  misje: Misje,
  sklepy: Sklepy,
  nowosci: Nowosci,
  butik: Butik,
  konto: Konto,
  kasa: Kasa,
  powrot: Powrot,
  reklamy: Reklamy,
  prywatnosc: Prywatnosc,
  surowce: Surowce,
  szkody: Szkody,
  finanse: Finanse,
  poziom: Poziom,
  mam: GdzieMam
} satisfies Record<string, Component>

const ile = (): number => swieze.value.length

export const skrotyNowe = (): Skrot[] => [
  {id: 'misje', nazwa: tr('Misje'), bryla: 'misja', panel: 'misje', dzial: 'zadania', wierzch: true, licznik: () => propozycje().length},
  {id: 'sklepy', nazwa: tr('Sklepy'), bryla: 'sklep', panel: 'sklepy', dzial: 'firma'},
  {id: 'finanse', nazwa: tr('Zarobki'), bryla: 'moneta', panel: 'finanse', dzial: 'firma'},
  {
    id: 'telefon',
    nazwa: tr('Telefon'),
    bryla: 'telefon',
    panel: 'telefon',
    dzial: 'ludzie',
    wierzch: true,
    licznik: () => ui.me?.unread ?? 0
  },
  {id: 'taxi', nazwa: tr('Taksówka'), bryla: 'taksowka', panel: 'taxi', dzial: 'ludzie'},
  {id: 'plecak', nazwa: tr('Plecak'), bryla: 'plecak', panel: 'plecak', dzial: 'ja', gdy: () => Object.keys(ui.me?.items ?? {}).length > 0},
  {id: 'kompas', nazwa: tr('Kompas'), bryla: 'kompas', panel: 'kompas', dzial: 'ja', gdy: () => (ui.me?.items.kompas ?? 0) > 0},
  {id: 'auta', nazwa: tr('Moje auta'), bryla: 'auto', panel: 'auta', dzial: 'ja', gdy: () => !!ui.me?.stats.auta},
  {id: 'statki', nazwa: tr('Moje statki'), bryla: 'statek', panel: 'statki', dzial: 'ja', gdy: () => !!ui.me?.stats.statki},
  {
    id: 'banery',
    nazwa: tr('Moje banery'),
    bryla: 'baner',
    dzial: 'firma',
    run: otworzMoje,
    licznik: () => bezMiejsca.value.length,
    gdy: () => !!moje.value?.length
  },
  {id: 'bilet', nazwa: tr('Bilet'), bryla: 'bilet', panel: 'bilet', gdy: mowiOBilecie},
  {id: 'nowosci', nazwa: tr('Co nowego'), bryla: 'megafon', panel: 'nowosci', licznik: ile}
]
