import {tr} from '../../shared/i18n/tlumacz.ts'
import {ekran, przelaczEkran} from '../ekran.ts'
import {odkryte} from '../odkrywanie.ts'
import {actions, openPanel, type Panel, ui} from '../state.ts'
import {wyciagnij} from '../utkniecie.ts'
import {otworzWiki} from '../wiki/okno.ts'
import type {NazwaBryly} from './bryly.ts'
import {skrotyNowe} from './panele/nowe.ts'
import {skrotyZabaw} from './panele/zabawy.ts'

/** Działy menu, od góry */
export const DZIALY = {
  zadania: tr('Zadania'),
  firma: tr('Firma', undefined, 'menu'),
  ja: tr('Moje rzeczy'),
  ludzie: tr('Ludzie', undefined, 'menu'),
  gra: tr('Gra', undefined, 'menu')
} as const

/** Rzeczy z menu pod mapką. Nowy panel dostaje tu jeden wiersz i ma od razu kafelek z podpisem na komputerze i na telefonie. */
export interface Skrot {
  id: string
  nazwa: string
  bryla: NazwaBryly
  /** Dział menu; bez niego trafia do ostatniego */
  dzial?: keyof typeof DZIALY
  /** Co otwiera; bez tego działa `run` */
  panel?: Panel['kind']
  run?: () => void
  wcisniety?: () => boolean
  /** Czerwony znaczek z liczbą, na przykład nieprzeczytanych wiadomości */
  licznik?: () => number
  /** Na telefonie stoi na wierzchu, a nie w menu */
  zawsze?: boolean
  /** Na komputerze stoi na wierzchu obok przycisku menu. Miejsca jest na trzy. */
  wierzch?: boolean
  /** Na komputerze ma podpisany przycisk na półce, więc widać go tylko w menu telefonu */
  tylkoTelefon?: boolean
  /** Od kiedy w ogóle jest po co: pusty plecak i garaż bez auta tylko zajmują miejsce */
  gdy?: () => boolean
}

const WIDOKI = {gora: tr('Widok zza pleców'), plecy: tr('Widok z oczu'), oczy: tr('Widok z góry')} as const

const naNogach = (): boolean => ui.me?.riding === null && ui.me.auto === null && ui.me.statek === null

const nazwaEkranu = (): string => (ekran.pelny ? tr('Wyjdź z pełnego ekranu') : tr('Pełny ekran'))

const wszystkie = (): Skrot[] => [
  {id: 'widok', nazwa: WIDOKI[ui.view], bryla: 'oko', run: () => actions.eyes(), wcisniety: () => ui.eyes, zawsze: true, wierzch: true},
  {id: 'postac', nazwa: tr('Postać'), bryla: 'osoba', panel: 'postac', dzial: 'ja'},
  ...skrotyNowe(),
  ...skrotyZabaw(),
  {id: 'ranking', nazwa: tr('Ranking'), bryla: 'ranking', panel: 'ranking', dzial: 'ludzie'},
  {id: 'cele', nazwa: tr('Cele'), bryla: 'cel', panel: 'cele', dzial: 'zadania'},
  {id: 'pociagi', nazwa: tr('Pojazdy'), bryla: 'pojazdy', panel: 'pociagi', dzial: 'firma', tylkoTelefon: true},
  {id: 'surowce', nazwa: tr('Surowce'), bryla: 'towary', panel: 'surowce', dzial: 'firma', tylkoTelefon: true},
  {id: 'mapa', nazwa: tr('Mapa'), bryla: 'mapa', panel: 'mapa', tylkoTelefon: true},
  {id: 'czat', nazwa: tr('Czat'), bryla: 'czat', dzial: 'ludzie', run: () => (ui.chatOpen = !ui.chatOpen), wcisniety: () => ui.chatOpen},
  {id: 'ekran', nazwa: nazwaEkranu(), bryla: 'ekran', run: przelaczEkran, wcisniety: () => ekran.pelny, gdy: () => ekran.mozna},
  {id: 'utkniecie', nazwa: tr('Nie mogę się ruszyć'), bryla: 'zaulek', run: () => void wyciagnij(), gdy: naNogach},
  {id: 'wiki', nazwa: tr('Wiki'), bryla: 'wiki', run: () => otworzWiki(), wcisniety: () => ui.wiki},
  {id: 'ustawienia', nazwa: tr('Ustawienia'), bryla: 'ustawienia', panel: 'ustawienia'}
]

/** Nieprzeczytana wiadomość pokazuje swój przycisk nawet komuś, kto do niego jeszcze nie dorósł */
export const skroty = (): Skrot[] => wszystkie().filter(s => (s.gdy?.() ?? true) && (odkryte(s.id, ui.me) || !!s.licznik?.()))

/**
 * Co jeszcze nie weszło do menu. Ktoś z boku mówi „kliknij Pojazdy”, a tu ich nie ma, więc menu ma powiedzieć, że przyjdą.
 * Rzeczy z własnym warunkiem, na przykład pusty plecak, nie czekają na cel, więc się tu nie liczą.
 */
export const jeszczeNie = (): string[] => wszystkie().flatMap(s => (s.gdy || odkryte(s.id, ui.me) ? [] : [s.nazwa]))

/** Menu po działach, bez pustych. Kolejność w dziale to kolejność na liście. */
export const poDzialach = (lista: readonly Skrot[]): {id: string; nazwa: string; w: Skrot[]}[] =>
  Object.entries(DZIALY)
    .map(([id, nazwa]) => ({id, nazwa, w: lista.filter(s => (s.dzial ?? 'gra') === id)}))
    .filter(d => d.w.length)

export function uzyj(s: Skrot): void {
  if (s.panel) openPanel({kind: s.panel} as Panel)
  else s.run?.()
}
