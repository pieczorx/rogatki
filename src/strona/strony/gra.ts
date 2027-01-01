import {PATHS} from '../../shared/i18n/adresy.ts'
import type {Page} from '../typy.ts'

/** Adres gry w każdym języku. Dokument powstaje z `gra.html`, a stąd biorą go odnośniki „Graj”. */
export const gra = (): Page[] => [
  {
    id: 'gra',
    path: PATHS.gra,
    title: {en: 'Play Wykolejka free in your browser', pl: 'Graj w Wykolejkę za darmo w przeglądarce'},
    description: {
      en: 'Lay tracks, buy land, drive trains and cars in one shared world. No download, no sign-up needed, no reason to stop.',
      pl: 'Kładź tory, kupuj ziemię, prowadź pociągi i auta w jednym wspólnym świecie. Bez pobierania i bez zakładania konta.'
    },
    priority: 0.9
  }
]
