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
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.5',
  nazwa: 'Towar jedzie',
  dzien: '2026-12-31',
  opis: 'Magazyny, ciężarówki i pociągi towarowe, budowy na oczach i tory, które robią to, co chcesz.',
  // Kartka po aktualizacji bierze cztery pierwsze wielkie, więc na przedzie stoi to, od czego wersja ma nazwę
  nowosci: [
    ...surowce,
    ...budowa,
    ...flota,
    ...ukladanie,
    ...ruch,
    ...tabor,
    ...finanse,
    ...woda,
    ...pasazerowie,
    ...drogi,
    ...auta,
    ...poczatek
  ] satisfies readonly Nowosc[]
} satisfies Wersja
