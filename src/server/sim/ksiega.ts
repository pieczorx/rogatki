import type {Goods} from '../../shared/catalog/types.ts'
import {type Kwoty, srednia} from '../../shared/finanse.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import type {Me} from '../../shared/protocol.ts'
import {type Finanse, type Kategoria, type Minuta, PAMIEC_KSIEGI} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Player, Train} from '../types.ts'
import {magazynyGracza, naszych} from './magazyny.ts'

/** Księga pieniędzy: na czym gracz zarabia i na co wydaje, minuta po minucie gry. */

const MINUTA = 60_000

export const pustaKsiega = (): Finanse => ({minuty: [], razem: {plus: {}, minus: {}}})

/** Minuta, która właśnie trwa. Zapisuje się też pusta, bo inaczej postój wyglądałby na wykresie jak ciągły zarobek. */
function minuta(g: Game, p: Player): Minuta {
  const {minuty} = (p.ksiega ??= pustaKsiega())
  const t = Math.floor(g.time / MINUTA)
  const ostatnia = minuty.at(-1)
  if (ostatnia && ostatnia.t >= t) return ostatnia
  const nowa: Minuta = {t, plus: {}, minus: {}}
  minuty.push(nowa)
  if (minuty.length > PAMIEC_KSIEGI) minuty.splice(0, minuty.length - PAMIEC_KSIEGI)
  return nowa
}

const dodaj = (gdzie: Kwoty, co: Kategoria, ile: number): void => {
  gdzie[co] = (gdzie[co] ?? 0) + ile
}

/** `ile` ze znakiem. Pod nieobecność gracza rośnie tylko suma od początku, bo wykres pokazuje minuty przy grze. */
export function zapisz(g: Game, p: Player, ile: number, co: Kategoria): void {
  if (!ile || !Number.isFinite(ile)) return
  const strona = ile > 0 ? 'plus' : 'minus'
  const {razem} = (p.ksiega ??= pustaKsiega())
  dodaj(razem[strona], co, Math.abs(ile))
  if (g.isOnline(p.id)) dodaj(minuta(g, p)[strona], co, Math.abs(ile))
}

/** Jeden gracz płaci drugiemu. Obie strony mają to w księdze, razem z tym, komu i za co. */
export function zaplac(g: Game, placi: Player, bierze: Player, ile: number, co: 'oplaty' | 'myto'): void {
  g.earn(placi, -ile, co)
  g.earn(bierze, ile, co)
  for (const [p, drugi, strona] of [
    [placi, bierze, 'minus'],
    [bierze, placi, 'plus']
  ] as const)
    dodaj((((p.ksiega ??= pustaKsiega()).zKim ??= {})[drugi.id] ??= {plus: {}, minus: {}})[strona], co, ile)
}

// --- To, co widać pod pieniędzmi ---

function zapasy(g: Game, p: Player): Partial<Record<Goods, number>> {
  const out: Partial<Record<Goods, number>> = {}
  for (const b of magazynyGracza(g, p.id))
    for (const goods of Object.keys(b.stock) as Goods[]) {
      const n = naszych(b, goods)
      if (n > 0) out[goods] = (out[goods] ?? 0) + n
    }
  return out
}

export const kasaOf = (g: Game, p: Player): Pick<Me, 'naMinute' | 'zapasy'> => ({
  naMinute: Math.round(srednia(p.ksiega)),
  zapasy: zapasy(g, p)
})

/** Co ile sekund ekran dowiaduje się o średniej i zapasach; ruch towaru jest za częsty, żeby mówić o każdej sztuce */
const CO_ILE_S = 3
const wyslane = new WeakMap<Player, string>()

// --- Opłaty za cudze tory ---

/** Pierwszy napis chwilę po wjeździe, następne rzadko, bo pociąg jeździ tam w kółko */
const PIERWSZY_MS = 30_000
const NASTEPNY_MS = 4 * MINUTA

interface Rachunek {
  placi: Player
  kto: Player
  sum: number
  pociagi: Map<number, string>
  od: number
  /** Kiedy był poprzedni napis */
  bylo?: number
}
const rachunki = new WeakMap<Game, Map<string, Rachunek>>()

/** Pieniądze już poszły; tu czeka tylko napis dla tego, kto płaci */
export function zaTory(g: Game, t: Train, placi: Player, kto: Player, ile: number): void {
  let all = rachunki.get(g)
  if (!all) rachunki.set(g, (all = new Map()))
  const key = `${placi.id}:${kto.id}`
  let r = all.get(key)
  if (!r) all.set(key, (r = {placi, kto, sum: 0, pociagi: new Map(), od: g.time}))
  if (!r.sum) r.od = g.time
  r.sum += ile
  r.pociagi.set(t.id, t.name)
}

function pokazRachunki(g: Game): void {
  for (const [key, r] of rachunki.get(g) ?? []) {
    if (!g.isOnline(r.placi.id)) {
      rachunki.get(g)!.delete(key)
      continue
    }
    if (!r.sum || g.time < Math.max(r.od + PIERWSZY_MS, (r.bylo ?? -Infinity) + NASTEPNY_MS)) continue
    const [pociag = ''] = r.pociagi.values()
    const n = r.pociagi.size - 1
    const dane = {ile: r.sum, kto: r.kto.name, pociag}
    g.toast(
      r.placi,
      n
        ? msg('−{ile:zl} za cudze tory. Właściciel: {kto}, jedzie: {pociag} i jeszcze {n}.', {...dane, n})
        : msg('−{ile:zl} za cudze tory. Właściciel: {kto}, jedzie: {pociag}.', dane)
    )
    r.sum = 0
    r.pociagi.clear()
    r.bylo = g.time
  }
}

/** Raz na sekundę */
export function stepKsiega(g: Game): void {
  const second = Math.floor(g.tick / 10)
  for (const {player: p} of g.sessions.values()) {
    if ((second + p.id) % CO_ILE_S) continue
    minuta(g, p)
    const kasa = kasaOf(g, p)
    const teraz = JSON.stringify(kasa)
    if (wyslane.get(p) === teraz) continue
    wyslane.set(p, teraz)
    g.tell(p, kasa)
  }
  pokazRachunki(g)
}
