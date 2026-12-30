import ruch from './ruch.ts'
import ukladanie from './ukladanie.ts'
import drogi from './drogi.ts'
import auta from './auta.ts'
import woda from './woda.ts'
import surowce from './surowce.ts'
import budowa from './budowa.ts'
import flota from './flota.ts'
import finanse from './finanse.ts'
import poczatek from './poczatek.ts'
import pasazerowie from './pasazerowie.ts'
import tabor from './tabor.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.5, każda część w swoim pliku */
export default {
  ...ruch,
  ...ukladanie,
  ...drogi,
  ...auta,
  ...woda,
  ...surowce,
  ...budowa,
  ...flota,
  ...finanse,
  ...poczatek,
  ...pasazerowie,
  ...tabor
} satisfies Dict
