import {GIFTS_A_DAY} from './balance.ts'
import {type ItemKind, type ItemType, ITEMS} from './catalog/rzeczy.ts'
import {GOODS, type Goods} from './catalog/types.ts'
import {type FindId, findOf} from './finds.ts'
import {isRegional} from './handel.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'

/** Prezenty wysyłane telefonem do znajomych: co wolno, ile i co widać w rozmowie */

/** Co leży w dymku rozmowy */
export type Dar =
  /** Sam obrazek przychodzi osobno, dopiero gdy ktoś na niego patrzy */
  | {t: 'zdjecie'; id: number}
  | {t: 'pieniadze'; ile: number}
  | {t: 'znalezisko'; co: FindId}
  | {t: 'rzecz'; co: string}
  | {t: 'towar'; co: Goods; ile: number}

/** Zdjęcie do rozmowy jest małe: czyta się je na ekraniku telefonu, a na serwerze leżą ich tysiące */
export const FOTKA = {w: 320, h: 240} as const
export const FOTKA_BAJTOW = 24 * 1024
export const FOTKA_CO_MS = 8000
/** Na dobę w grze */
export const FOTEK_NA_DZIEN = 12
/** Tyle ostatnich zdjęć jednej osoby trzyma serwer. Kto wysyła bez opamiętania, temu bledną jego własne, a nie cudze. */
export const FOTEK_OSOBY = 60
/** I tyle wszystkich razem; najstarsze bledną pierwsze, a po dwóch miesiącach blednie każde */
export const FOTEK_RAZEM = 5000
export const FOTKA_MS = 60 * 24 * 60 * 60_000

/** Tyle rzeczy na dobę w grze da się wysłać. Pieniądze, towary i znaleziska mają do tego wspólny limit wartości. */
export const RZECZY_NA_DZIEN = 10
export const LIMIT_DNIA = GIFTS_A_DAY
/** Tyle sztuk towaru wchodzi do jednej paczki */
export const SZTUK = 5

/** Drobiazgi, które da się wsunąć do koperty: bez ubrań, sprzętu i pałaców ze złota */
const DROBNE: ReadonlySet<ItemKind> = new Set<ItemKind>(['jedzenie', 'zabawka', 'pamiatka'])
const ZA_DROGIE = 1300
export const naPrezent = (i: ItemType | undefined): i is ItemType =>
  i !== undefined && i.price < ZA_DROGIE && (DROBNE.has(i.kind) || (i.kind === 'sprzet' && i.once === true))

/** Towar z krainy sprzedaje się daleko od domu kilka razy drożej, więc do limitu liczy się tak, jakby już tam dojechał */
const DALEKI_TARG = 3

/** Ile prezent zabiera z dziennego limitu: tylko to, co obdarowany zamieni na pieniądze */
export function wartosc(dar: Dar): number {
  if (dar.t === 'pieniadze') return dar.ile
  if (dar.t === 'znalezisko') return findOf(dar.co).price
  if (dar.t === 'towar') return GOODS[dar.co].price * (isRegional(dar.co) ? DALEKI_TARG : 1) * dar.ile
  return 0
}

/** Prezent jednym zdaniem: do dymka, na listę rozmów i do wiadomości po powrocie */
export function opisDaru(dar: Dar): Msg {
  if (dar.t === 'zdjecie') return msg('Zdjęcie')
  if (dar.t === 'pieniadze') return msg('{ile:zl}', {ile: dar.ile})
  if (dar.t === 'znalezisko') return msg(findOf(dar.co).name)
  if (dar.t === 'rzecz') return msg(ITEMS.get(dar.co)?.name ?? dar.co)
  return dar.ile > 1 ? msg('{nazwa}, {n} szt.', {nazwa: msg(GOODS[dar.co].name), n: dar.ile}) : msg(GOODS[dar.co].name)
}
