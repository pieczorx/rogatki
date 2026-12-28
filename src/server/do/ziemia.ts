import {chunkAt} from '../../shared/geo.ts'
import type {ParcelInfo} from '../../shared/protocol.ts'
import {DEED_MS, type LandQuote, plotCorner, quoteLand} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import type {Doer} from './wejscie.ts'

export function parcelInfo(g: Game, plot: number): ParcelInfo {
  const p = g.world.parcel(plot)
  return p
    ? {plot, owner: p.owner, ownerName: g.nameOf(p.owner), until: p.until, price: p.price}
    : {plot, owner: 0, ownerName: '', until: 0, price: null}
}

/** Mówi okolicy, że działka zmieniła właściciela albo cenę */
export function showParcel(g: Game, plot: number): void {
  const o = plotCorner(plot)
  g.out.chunk(chunkAt(o.x, o.y), 'ziemia', [parcelInfo(g, plot)])
}

/** Ile kosztuje ziemia pod budowę. Odmawia, gdy ktoś nie sprzedaje. */
export function needLand(g: Game, p: Player, tiles: readonly {x: number; y: number}[]): LandQuote {
  const quote = quoteLand(g.world, p.id, tiles)
  if (quote.blocked !== null) refuse(`Działka nie jest na sprzedaż: ${g.nameOf(g.world.parcel(quote.blocked)!.owner)}`)
  return quote
}

/** Przepisuje wycenione działki na gracza. Pieniądze pobrał już ten, kto pytał o wycenę. */
export function takeLand(g: Game, p: Player, quote: LandQuote): void {
  for (const {plot, price} of quote.buy) {
    const old = g.world.parcel(plot)
    const seller = old && g.world.players.get(old.owner)
    if (seller) g.earn(seller, price)
    for (const id of g.world.plotBuildings.get(plot) ?? []) {
      const b = g.world.buildings.get(id)!
      b.owner = p.id
      g.world.touch('budynek', b)
      g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
    }
    g.world.setParcel({id: plot, owner: p.id, until: g.time + DEED_MS, price: null})
    showParcel(g, plot)
  }
  if (quote.buy.length) g.bump(p, 'dzialki', quote.buy.length)
}

export const doLand: Doer = () => undefined
