import {czynny} from '../../shared/budowy.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {DX, DY} from '../../shared/geo.ts'
import type {Msg} from '../../shared/i18n/tlumacz.ts'
import type {BramkaTransportu, MiejsceTransportu, StanTransportu, TrasaTragarzy} from '../../shared/transport.ts'
import {moze} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Player, Tasma} from '../types.ts'
import {odprawiony} from './odprawieni.ts'
import {chce, doZabrania, koniecJako, ostatniaMinuta, przestojOf} from './transport.ts'
import {miedzy, numerOf, przyMiejscu, radyDla, wchodzi, wychodzi, wZasiegu} from './trasy.ts'
import {czyjKoniec, kluczBramki, type Koniec, type Polaczenie, przepuszcza, wolnoNosic} from './wezel.ts'

/** Lista „Transport” w panelu budynku i przystanku: co wchodzi, co wychodzi i dlaczego akurat stoi. Zasady w docs/TRANSPORT.md. */

type Stoi = {powod: Msg; zle?: true}

const miejscowosc = (g: Game, x: number, y: number): string => g.world.townNear(x, y)?.name ?? ''

export function miejsceOf(g: Game, k: Koniec): MiejsceTransportu {
  if (k.b) {
    const {id, x, y, owner} = k.b
    return {id, co: 'budynek', type: czynny(k.b).id, x, y, nazwa: miejscowosc(g, x, y), owner}
  }
  const {id, x, y, name, type, owner} = k.w.s
  return {id, co: 'przystanek', type: type ?? 'peron', x, y, nazwa: name, owner}
}

/** Dlaczego tym połączeniem nic teraz nie idzie; null, gdy idzie albo zaraz ruszy */
export function czemuStoi(g: Game, p: Polaczenie): Stoi | null {
  const przestoj = p.trasa && przestojOf(g, p.trasa)
  if (przestoj === 'nieobecny') return {powod: 'Tragarze poszli do domu, bo ich szefa dawno tu nie było.'}
  if (przestoj === 'bez-pieniedzy') return {powod: 'Nie ma za co zapłacić tragarzom, więc czekają.', zle: true}
  if (przestoj === 'bez-drogi') return {powod: 'Nie ma tędy przejścia. Zostaw między budynkami chodnik albo kawałek trawy.', zle: true}
  if (przestoj === 'szuka') return {powod: 'Tragarze szukają jeszcze drogi.'}
  const towary = miedzy(g, p.zrodlo, p.cel).filter(goods => przepuszcza(p, goods))
  if (!towary.length) return {powod: 'Wybranych towarów nie da się tu nosić. Zmień wybór.', zle: true}
  const lezy = p.zrodlo.w ? p.zrodlo.w.s.cargo : p.zrodlo.b.stock
  const sa = towary.filter(goods => (lezy[goods] ?? 0) >= 1)
  if (!sa.length) return {powod: 'Czeka na towar.'}
  let chca = false
  for (const goods of sa) {
    const one = chce(g, p, goods)
    if (one.ile < 1) continue
    if (doZabrania(g, p, goods, one.dla) >= 1) return null
    chca = true
  }
  return {powod: chca ? 'Reszta ma zostać w środku, więc nic nie wychodzi.' : 'Odbiorca ma na razie dość.'}
}

function trasaOf(g: Game, p: Polaczenie, kierunek: 'stad' | 'tu'): TrasaTragarzy {
  const t = p.trasa!
  const {ruch, koszt} = ostatniaMinuta(g, `t${t.id}`)
  const stoi = czemuStoi(g, p)
  return {
    id: t.id,
    owner: t.owner,
    ownerName: g.nameOf(t.owner),
    kierunek,
    drugi: miejsceOf(g, kierunek === 'stad' ? p.cel : p.zrodlo),
    ile: t.ile,
    ...(t.towary && {towary: t.towary}),
    ...(t.zostaw !== undefined && {zostaw: t.zostaw}),
    pol: p.pol,
    ruch,
    koszt,
    mozliwe: miedzy(g, p.zrodlo, p.cel),
    ...(stoi && {stoi})
  }
}

/** Pola taśm, które mają bramkę w ścianie tego miejsca */
function bramkiPrzy(g: Game, id: number): {t: Tasma; i: number}[] {
  const out: {t: Tasma; i: number}[] = []
  for (const t of g.world.tasmy.values())
    for (const [i, b] of (t.bramki ?? []).entries()) if (g.world.koniecNa(t.x + DX[b.dir], t.y + DY[b.dir]) === id) out.push({t, i})
  return out
}

const unikalne = (lista: readonly MiejsceTransportu[]): MiejsceTransportu[] => [...new Map(lista.map(m => [m.id, m])).values()]

function bramkaOf(g: Game, k: Koniec, {t, i}: {t: Tasma; i: number}): BramkaTransportu {
  const bramka = t.bramki![i]!
  const key = kluczBramki(t, bramka.dir)
  const {stad, tu} = przyMiejscu(g, numerOf(k))
  const wy = stad.filter(p => p.tasma?.wy === key)
  const we = tu.filter(p => p.tasma?.we === key)
  const powody = [...wy, ...we].map(p => czemuStoi(g, p))
  // Wystarczy, że jedna para bramek pracuje, żeby cała taśma nie stała
  const stoi: Stoi | null | undefined = powody.length
    ? powody.includes(null)
      ? null
      : (powody.find(one => one!.zle) ?? powody[0])
    : {powod: 'Na drugim końcu taśmy nie ma bramki, która wyda albo przyjmie towar.', zle: true}
  return {
    x: t.x,
    y: t.y,
    bramka,
    owner: t.owner,
    ownerName: g.nameOf(t.owner),
    dokad: unikalne(wy.map(p => miejsceOf(g, p.cel))),
    skad: unikalne(we.map(p => miejsceOf(g, p.zrodlo))),
    wyszlo: ostatniaMinuta(g, `wy${key}`).ruch,
    weszlo: ostatniaMinuta(g, `we${key}`).ruch,
    mozliweWy: wychodzi(g, k),
    mozliweWe: wchodzi(k),
    ...(stoi && {stoi})
  }
}

/** Wszystko, co wchodzi i wychodzi z tego miejsca. Sąsiadów i rady dostaje tylko ten, kto może tu coś ustawić. */
export function stanTransportu(g: Game, p: Player, id: number): StanTransportu | null {
  const k = koniecJako(g, id)
  if (!k) return null
  const {stad, tu} = przyMiejscu(g, id)
  const czyj = czyjKoniec(k)
  const moje = czyj === null || moze(g.world, p.id, czyj)
  const puste: Goods[] = []
  return {
    id,
    trasy: [
      ...stad.filter(one => one.trasa).map(one => trasaOf(g, one, 'stad')),
      ...tu.filter(one => one.trasa).map(one => trasaOf(g, one, 'tu'))
    ],
    bramki: bramkiPrzy(g, id).map(one => bramkaOf(g, k, one)),
    sasiedzi: moje
      ? wZasiegu(g, k)
          .map(({k: o, pol}) => ({
            ...miejsceOf(g, o),
            pol,
            tam: wolnoNosic(g, p.id, k, o) ? miedzy(g, k, o) : puste,
            tu: wolnoNosic(g, p.id, o, k) ? miedzy(g, o, k) : puste
          }))
          .filter(o => o.tam.length || o.tu.length)
      : [],
    rady: moje
      ? radyDla(g, p.id, k).map(r => {
          const odNas = numerOf(r.z) === id
          return {
            kierunek: odNas ? 'stad' : 'tu',
            drugi: miejsceOf(g, odNas ? r.cel : r.z),
            ile: r.ile,
            pol: r.pol,
            towary: r.towary,
            ...(odprawiony(p, numerOf(r.z), numerOf(r.cel)) && {zwolnieni: true})
          }
        })
      : []
  }
}

/** Powód przestoju tragarzy albo taśm, którymi ten towar miał stąd wyjść albo tu wejść; null, gdy choć jedno połączenie działa */
export function staneloPrzez(g: Game, lista: readonly Polaczenie[], goods: Goods): Msg | null {
  const moje = lista.filter(p => przepuszcza(p, goods))
  const zle = moje.map(p => czemuStoi(g, p))
  return moje.length && zle.every(one => one?.zle) ? zle[0]!.powod : null
}
