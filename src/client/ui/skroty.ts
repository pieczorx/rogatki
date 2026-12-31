import {tr} from '../../shared/i18n/tlumacz.ts'
import {ekran, przelaczEkran} from '../ekran.ts'
import {odkryte} from '../odkrywanie.ts'
import {actions, openPanel, type Panel, ui} from '../state.ts'
import {otworzWiki} from '../wiki/okno.ts'
import type {NazwaBryly} from './bryly.ts'
import {skrotyNowe} from './panele/nowe.ts'
import {skrotyZabaw} from './panele/zabawy.ts'

/**
 * Przyciski obok mapki. Nowy panel dostaje tu jeden wiersz i ma od razu przycisk na komputerze,
 * a na telefonie kafelek w menu.
 */
export interface Skrot {
  id: string
  nazwa: string
  bryla: NazwaBryly
  /** Co otwiera; bez tego działa `run` */
  panel?: Panel['kind']
  run?: () => void
  wcisniety?: () => boolean
  /** Czerwony znaczek z liczbą, na przykład nieprzeczytanych wiadomości */
  licznik?: () => number
  /** Na telefonie stoi na wierzchu, a nie w menu */
  zawsze?: boolean
  /** Na komputerze jest już gdzie indziej, więc widać go tylko w menu telefonu */
  tylkoTelefon?: boolean
  /** Od kiedy w ogóle jest po co: pusty plecak i garaż bez auta tylko zajmują miejsce */
  gdy?: () => boolean
}

const WIDOKI = {gora: tr('Widok zza pleców'), plecy: tr('Widok z oczu'), oczy: tr('Widok z góry')} as const

const nazwaEkranu = (): string => (ekran.pelny ? tr('Wyjdź z pełnego ekranu') : tr('Pełny ekran'))

const wszystkie = (): Skrot[] => [
  {id: 'widok', nazwa: WIDOKI[ui.view], bryla: 'oko', run: () => actions.eyes(), wcisniety: () => ui.eyes, zawsze: true},
  {id: 'postac', nazwa: tr('Postać'), bryla: 'osoba', panel: 'postac'},
  ...skrotyNowe(),
  ...skrotyZabaw(),
  {id: 'ranking', nazwa: tr('Ranking'), bryla: 'ranking', panel: 'ranking'},
  {id: 'cele', nazwa: tr('Cele'), bryla: 'cel', panel: 'cele', tylkoTelefon: true},
  {id: 'pociagi', nazwa: tr('Pociągi'), bryla: 'pociagi', panel: 'pociagi', tylkoTelefon: true},
  {id: 'surowce', nazwa: tr('Surowce'), bryla: 'towary', panel: 'surowce', tylkoTelefon: true},
  {id: 'mapa', nazwa: tr('Mapa'), bryla: 'mapa', panel: 'mapa', tylkoTelefon: true},
  {id: 'czat', nazwa: tr('Czat'), bryla: 'czat', run: () => (ui.chatOpen = !ui.chatOpen), wcisniety: () => ui.chatOpen},
  {id: 'ekran', nazwa: nazwaEkranu(), bryla: 'ekran', run: przelaczEkran, wcisniety: () => ekran.pelny, gdy: () => ekran.mozna},
  {id: 'wiki', nazwa: tr('Wiki'), bryla: 'wiki', run: () => otworzWiki(), wcisniety: () => ui.wiki},
  {id: 'ustawienia', nazwa: tr('Ustawienia'), bryla: 'ustawienia', panel: 'ustawienia'}
]

/** Nieprzeczytana wiadomość pokazuje swój przycisk nawet komuś, kto do niego jeszcze nie dorósł */
export const skroty = (): Skrot[] => wszystkie().filter(s => (s.gdy?.() ?? true) && (odkryte(s.id, ui.me) || !!s.licznik?.()))

export function uzyj(s: Skrot): void {
  if (s.panel) openPanel({kind: s.panel} as Panel)
  else s.run?.()
}
