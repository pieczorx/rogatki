import {upgradePrice, UPGRADES} from '../../shared/catalog/upgrades.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {consistOf} from '../../shared/consist.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import type {CarInfo, Upgrade, Zamowienie} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {placeAt, refit, relocate, stand} from './trains.ts'

/** Zamówione wagony i ulepszenia: zapłacone w biegu, montują się na postoju, przy którym się zmieszczą */

/** Te ulepszenia dostaje każdy wagon, a nie tylko pierwszy */
export const naCaly = (upgrade: Upgrade): boolean => upgrade === 'fotele' || upgrade === 'klima'

export function cenaUlepszenia(cars: readonly CarInfo[], upgrade: Upgrade): number {
  const type = UPGRADES.find(u => u.id === upgrade)!
  return upgradePrice(
    type,
    cars.reduce((sum, c, i) => (i === 0 || naCaly(upgrade) ? sum + vehicle(c.type).price : sum), 0)
  )
}

/** Montuje jedno zamówienie. False, gdy dłuższy skład nie zmieści się przy tym przystanku. */
export function zamontuj(g: Game, t: Train, s: Station, z: Zamowienie): boolean {
  if (z.wagon !== undefined) {
    const {length} = consistOf([...t.cars, {type: z.wagon}], t.layer)
    const motion = placeAt(g, s, length, t)
    if (!motion) return false
    t.cars.push({type: z.wagon})
    refit(t)
    relocate(g, t, motion)
    return true
  }
  const upgrade = z.ulepszenie!
  for (const c of naCaly(upgrade) ? t.cars : [t.cars[0]!]) if (!c.upgrades?.includes(upgrade)) c.upgrades = [...(c.upgrades ?? []), upgrade]
  refit(t)
  stand(g, t)
  return true
}

/** Pociąg stanął przy przystanku: co się da z zamówień, montuje się od razu, a reszta czeka na następny */
export function zrealizuj(g: Game, t: Train, s: Station): void {
  const czeka = (t.zamowienia ?? []).filter(z => !zamontuj(g, t, s, z))
  const gotowe = (t.zamowienia?.length ?? 0) - czeka.length
  if (!gotowe) return
  if (czeka.length) t.zamowienia = czeka
  else delete t.zamowienia
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
  const owner = g.world.players.get(t.owner)
  if (owner)
    g.toast(
      owner,
      msg('{pociag}: gotowe, {n} {n|zamówienie|zamówienia|zamówień} na przystanku {stacja}.', {pociag: t.name, n: gotowe, stacja: s.name}),
      'dobrze'
    )
}
