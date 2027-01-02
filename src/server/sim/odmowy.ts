import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import type {Point} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {bierzeTowar, type Zastoj} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Building, Station} from '../types.ts'
import {chcialby, KLASY, przyjmie} from './odbiorcy.ts'
import {DALEKO, laduje, rampyDo, rampyZ, rzad, siecOf, wezelOf} from './wezel.ts'

/**
 * Przystanek, który nie przyjmuje towaru, to czyjś wybór, a nie awaria. Kto o nim zapomniał, szukałby jednak zepsutego kursu,
 * więc kopalnia, pojazd, rampa i układanie kursu biorą stąd to samo zdanie: który przystanek, czego nie bierze i kto to zmieni.
 */

export interface Odmowa {
  zdanie: Msg
  gdzie: Point
  /** Tylko dla właściciela: nikt inny niczego w tym panelu nie przestawi */
  stacja?: number
}

const kogo = (g: Game, s: Station): string => g.world.players.get(s.owner)?.name ?? '?'

export function odmowa(g: Game, kto: number | null, s: Station, goods: Goods): Odmowa {
  const params = {stacja: s.name, towar: msg(GOODS[goods].name)}
  return {
    zdanie:
      s.owner === kto
        ? msg('Przystanek {stacja} nie przyjmuje: {towar}. Zmienisz to w panelu przystanku.', params)
        : msg('Przystanek {stacja} nie przyjmuje: {towar}. Może to zmienić tylko {kto}.', {...params, kto: kogo(g, s)}),
    gdzie: {x: s.x, y: s.y},
    ...(s.owner === kto && {stacja: s.id})
  }
}

/** To samo dla sterty i dla wagonu: ich zdania zaczynają się od nazwy towaru */
export function odmowaZastoju(g: Game, kto: number, s: Station, goods: Goods): Pick<Zastoj, 'powod' | 'gdzie'> {
  const params = {stacja: s.name, towar: msg(GOODS[goods].name)}
  return {
    powod:
      s.owner === kto
        ? msg('{towar}: przystanek {stacja} nie przyjmuje tego towaru. Zmienisz to w panelu przystanku.', params)
        : msg('{towar}: przystanek {stacja} nie przyjmuje tego towaru. Może to zmienić tylko {kto}.', {...params, kto: kogo(g, s)}),
    gdzie: {x: s.x, y: s.y}
  }
}

/** Przystanek, przez który ten budynek nie wyda ani nie dostanie towaru: rampy są podłączone, ale żadna go nie przyjmuje */
export function zamyka(g: Game, b: Building, goods: Goods): Station | undefined {
  const rampy = [...new Set([...rampyZ(g, b, goods), ...rampyDo(g, b, goods)])]
  if (!rampy.length || rampy.some(w => bierzeTowar(w.s, goods))) return undefined
  const swoje = rampy.filter(w => w.s.owner === b.owner)
  const lista = swoje.length ? swoje : rampy
  // Najbliższy, ale kolej przed ulicą, bo na kolej zakład sypie najpierw
  return (lista.find(w => w.s.layer === 'rail') ?? lista[0]!).s
}

/**
 * Przystanek, na którym towar z `od` utknął tylko dlatego, że go nie przyjmuje: stają tam pojazdy tego gracza albo stoi tuż obok
 * i ktoś przy nim albo dalej za nim na ten towar czeka. `skad` to miejsce, z którego towar wyjechał.
 */
export function zatrzymuje(g: Game, owner: number, goods: Goods, od: readonly Station[], skad?: Station): Station | undefined {
  for (const s of od)
    for (const o of wezelOf(g, s)?.obok ?? [])
      if (!bierzeTowar(o.s, goods) && o.s !== skad && KLASY.some(k => chcialby(g, owner, o, goods, k, skad).ile > 0)) return o.s
  const S = siecOf(g, owner)
  if (!S?.odmowy.has(goods)) return undefined
  const rzedy = od.flatMap(s => {
    const z = S.nr.get(s.id)
    return z === undefined ? [] : [rzad(S, goods, z)]
  })
  const dojedzie = (n: number | undefined): boolean => n !== undefined && rzedy.some(r => r[n]! < DALEKO)
  return S.wezly.find((w, n) => {
    if (bierzeTowar(w.s, goods) || w.s === skad) return false
    const pojazdem = S.przy[n]!.some(k => {
      const {t, stops} = S.kursy[k]!
      return !t!.postoje?.[w.s.id]?.nieWyladowuj && stops.some(m => dojedzie(m) && laduje(t!, S.wezly[m]!.s.id, goods))
    })
    if (!pojazdem && !w.obok.some(o => dojedzie(S.nr.get(o.s.id)))) return false
    if (KLASY.some(k => chcialby(g, owner, w, goods, k, skad).ile > 0)) return true
    const dalej = rzad(S, goods, n)
    return S.wezly.some((o, m) => m !== n && dalej[m]! < DALEKO && KLASY.some(k => przyjmie(g, owner, o, goods, k, skad).ile > 0))
  })?.s
}
