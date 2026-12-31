import {tr} from '../../shared/i18n/tlumacz.ts'
import type {KrokPodrozy, Przejazd} from '../../shared/podroz.ts'
import type {Layer} from '../../shared/rail.ts'
import {czas, czymJedzie, dokadJedzie, jedzie, podroz, zaIle} from '../podroz.ts'
import {trop} from '../trop.ts'
import {mojeMiejsce} from './pamiec.ts'
import {odleglosc} from './slowa.ts'
import {dlugosc, naTrasie} from './trasa.ts'

const IKONY: Record<Layer, string> = {rail: 'pociag', tram: 'tramwaj', bus: 'autobus', woda: 'prom'}
export const ikonaKroku = (k: KrokPodrozy): string => (k.t === 'pieszo' ? 'osoba' : IKONY[k.layer])

const dojscie = (k: KrokPodrozy & {t: 'pieszo'}): string =>
  k.na
    ? tr('Idź na przystanek {nazwa}', {nazwa: k.na.name})
    : trop.nawigacja?.nazwa
      ? tr('Idź do celu: {co}', {co: trop.nawigacja.nazwa})
      : tr('Idź do pineski')
const przejazd = (k: Przejazd): string => tr('{co}, kierunek {dokad}', {co: czymJedzie(k), dokad: dokadJedzie(k)})

/** Krok, który jeszcze nie nadszedł, w spisie całej drogi */
export const wSpisie = (k: KrokPodrozy): {tekst: string; drobne: string} =>
  k.t === 'pieszo'
    ? {tekst: dojscie(k), drobne: `${odleglosc(k.pola)}, ${czas(k.s)}`}
    : {tekst: przejazd(k), drobne: tr('Do przystanku {nazwa}, {czas}', {nazwa: k.na.name, czas: czas(k.s)})}

/** Jedno zdanie o tym, co zrobić teraz, i ile to potrwa */
export function naTeraz(k: KrokPodrozy): {ikona: string; tekst: string; drobne: string} {
  if (k.t === 'pieszo') {
    const ile = dlugosc(k.trasa)
    const zostalo = ile ? 1 - naTrasie(k.trasa, mojeMiejsce()).ile / ile : 0
    const sam = podroz.plan!.kroki.length === 1 && !podroz.plan!.platna
    const daleko = odleglosc(k.pola * zostalo)
    // Przy jednym kroku czas stoi już obok, więc zamiast niego jest powód
    const drobne = sam ? tr('{ile}, pieszo najszybciej', {ile: daleko}) : `${daleko}, ${czas(k.s * zostalo)}`
    return {ikona: 'osoba', tekst: dojscie(k), drobne}
  }
  const {czeka, koniec} = zaIle(podroz.nr)
  if (jedzie(k))
    return {ikona: 'wysiadz', tekst: tr('Wysiądź na przystanku {nazwa}', {nazwa: k.na.name}), drobne: tr('za {czas}', {czas: czas(koniec)})}
  return {
    ikona: IKONY[k.layer],
    tekst: tr('Wsiądź: {co}', {co: przejazd(k)}),
    drobne: czeka < 5 ? tr('lada chwila') : tr('za {czas}', {czas: czas(czeka)})
  }
}
