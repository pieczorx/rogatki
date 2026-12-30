import {czynny, gotowy, type Stoi} from './budowy.ts'
import type {BuildingEffect, EffectKind} from './catalog/buildings.ts'
import {msg, type Said} from './i18n/tlumacz.ts'
import {farFrom} from './jazda.ts'

/**
 * Co budynek publiczny robi dla okolicy. Zasięg liczy się od ściany, a z kilku budynków o tym samym skutku działa jeden,
 * najmocniejszy: drugi szpital za rogiem nie leczy podwójnie.
 */

export interface Standing extends Stoi {
  x: number
  y: number
  turn?: number
  owner: number | null
  /** Obsada 0-1; przeglądarka nie dostaje zera, więc brak znaczy to samo */
  staff?: number
}

/** Na placu budowy i tam, gdzie ktoś powinien pracować, a nie pracuje nikt, drzwi są zamknięte. Liczy tak samo jak panel budynku. */
export const isOpen = (b: Stoi & Pick<Standing, 'staff'>): boolean => {
  const {jobs} = czynny(b)
  return gotowy(b) && (!jobs || Math.round(jobs * (b.staff ?? 0)) > 0)
}

/** Najmocniejszy czynny budynek z tym skutkiem, którego zasięg obejmuje punkt; `owner` zostawia tylko budynki tej osoby */
export function strongest<B extends Standing>(kind: EffectKind, x: number, y: number, near: Iterable<B>, owner?: number): B | null {
  let best: B | null = null
  let power = 0
  for (const b of near) {
    if (owner !== undefined && b.owner !== owner) continue
    const type = czynny(b)
    const e = type.effect
    if (e?.kind === kind && e.power > power && isOpen(b) && farFrom(type, b, x, y) <= e.reach) {
      best = b
      power = e.power
    }
  }
  return best
}

export const effectAt = (kind: EffectKind, x: number, y: number, near: Iterable<Standing>, owner?: number): number => {
  const b = strongest(kind, x, y, near, owner)
  return b ? czynny(b).effect!.power : 0
}

/** Dlaczego tego auta nie da się teraz ukraść; to samo słyszy klikający i widzi przycisk */
export const theftBan = (x: number, y: number, near: Iterable<Standing>): string | null =>
  strongest('ochrona', x, y, near) && 'Za blisko komisariatu. Dyżurny właśnie macha.'

const percent = (power: number): number => Math.round(power * 100)

/** Jedno zdanie do panelu i do bazy na stronie */
export function effectText({kind, power, reach}: BuildingEffect): Said {
  const p = {n: percent(power), r: reach}
  switch (kind) {
    case 'leczenie':
      return msg('Po wypadku do {r} pól stąd budzisz się pod drzwiami, a rachunek jest o {n}% niższy.', p)
    case 'nauka':
      return msg('Twoje domy do {r} pól stąd dają o {n}% więcej doświadczenia z czynszu.', p)
    case 'sprzatanie':
      return msg('Kraksy do {r} pól stąd znikają z torów o {n}% szybciej.', p)
    case 'ochrona':
      return msg('Do {r} pól stąd nikt nie ukradnie auta.', p)
    case 'mapa':
      return msg('Po otwarciu odkrywa ci mapę do {r} pól dookoła.', p)
    case 'maszynisci':
      return msg('Na przystankach do {r} pól stąd twoi maszyniści biorą o {n}% mniejszą dolę.', p)
    case 'kurier':
      return msg('Paczki pod domy do {r} pól stąd jadą o {n}% krócej.', p)
  }
}
