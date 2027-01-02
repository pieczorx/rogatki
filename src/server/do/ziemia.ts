import {PLOT} from '../../shared/balance.ts'
import {chunkAt, inWorld} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import type {ParcelInfo} from '../../shared/protocol.ts'
import {
  builtUp,
  canRenew,
  DEED_MS,
  estateOf,
  type LandQuote,
  MAX_ASK,
  plotCorner,
  plotLimit,
  quoteLand,
  quotePlots,
  renewFee,
  sellable,
  tooManyBuilt
} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import type {Parcel, Player} from '../types.ts'
import {dajZnac} from '../zgody.ts'
import {giveOzdoby} from './ozdoby.ts'
import {electMayor} from './town.ts'
import {giveTasmy} from './transport.ts'
import {type Doer, int, needNear} from './wejscie.ts'

const FOREVER = 'Akt stracił ważność. Najpierw przedłuż, potem ustalaj cenę.'

export function parcelInfo(g: Game, plot: number): ParcelInfo {
  const p = g.world.parcel(plot)
  const ownerCountry = p && g.countryOf(p.owner)
  return p
    ? {plot, owner: p.owner, ownerName: g.nameOf(p.owner), ...(ownerCountry && {ownerCountry}), until: p.until, price: p.price}
    : {plot, owner: 0, ownerName: '', until: 0, price: null}
}

/** Mówi okolicy, że działki zmieniły właściciela albo cenę */
export function showParcels(g: Game, plots: readonly number[]): void {
  const byChunk = new Map<number, ParcelInfo[]>()
  for (const plot of plots) {
    const o = plotCorner(plot)
    const key = chunkAt(o.x, o.y)
    const list = byChunk.get(key)
    if (list) list.push(parcelInfo(g, plot))
    else byChunk.set(key, [parcelInfo(g, plot)])
  }
  for (const [key, list] of byChunk) g.out.chunk(key, 'ziemia', list)
}

/** Wiadomość o majątku: od razu, a nieobecnej osobie przy powrocie */
export function tellLater(g: Game, p: Player, text: Msg): void {
  if (g.isOnline(p.id)) g.toast(p, text, 'info')
  else {
    p.news.push(text)
    if (p.news.length > 5) p.news.shift()
    g.world.touch('gracz', p)
  }
}

/** Ile działek liczy się do limitu: ziemia pod torami jest osobno */
export function countPlots(g: Game, player: number): number {
  let n = 0
  for (const plot of g.world.land.get(player) ?? []) if (!g.world.parcel(plot)!.rail) n++
  return n
}

export const landOf = (g: Game, p: Player): {land: number[]; plots: number} => ({
  land: [...(g.world.land.get(p.id) ?? [])],
  plots: countPlots(g, p.id)
})

/** Pilnuje, żeby na starcie nikt nie wykupił całej wsi */
export function needRoom(g: Game, p: Player, more: number): void {
  const limit = plotLimit(p.level)
  if (more > 0 && countPlots(g, p.id) + more > limit)
    refuse(
      msg('Na poziomie {poziom} najwyżej {n} {n|działka|działki|działek}. Ziemia pod torami się nie liczy.', {poziom: p.level, n: limit})
    )
}

/** Ile kosztuje ziemia pod tor, drogę albo przystanek. Odmawia, gdy ktoś nie sprzedaje albo działek byłoby za dużo. */
export function needLand(g: Game, p: Player, tiles: readonly {x: number; y: number}[]): LandQuote {
  const quote = agreed(g, p, quoteLand(g.world, p.id, tiles))
  const why = tooManyBuilt(g.world, quote, p.level, () => countPlots(g, p.id))
  return why ? refuse(why) : quote
}

export function agreed(g: Game, p: Player, quote: LandQuote): LandQuote {
  if (quote.blocked === null) return quote
  const {owner} = g.world.parcel(quote.blocked)!
  const kto = g.nameOf(owner)
  return refuse(
    p.friends.includes(owner)
      ? msg('{kto} nie sprzedaje tej działki, ale może pozwolić ci tu budować: telefon, Znajomi.', {kto})
      : msg('Działka nie jest na sprzedaż: {kto}', {kto})
  )
}

/** Przepisuje wycenione działki na gracza. Pieniądze pobrał już ten, kto pytał o wycenę. */
export function takeLand(g: Game, p: Player, quote: LandQuote, rail = true): void {
  dajZnac(g, p, quote.hosts)
  if (!quote.buy.length) return
  const w = g.world
  const sold = new Map<Player, number>()
  const dawni = new Set<number>()
  for (const {plot, price} of quote.buy) {
    const old = w.parcel(plot)
    if (old) dawni.add(old.owner)
    const seller = old && w.players.get(old.owner)
    if (seller) sold.set(seller, (sold.get(seller) ?? 0) + price)
    for (const b of w.buildingsOn(plot)) {
      // Dom gościa zostaje u gościa, choć ziemia pod nim zmienia właściciela
      if (b.owner === p.id || (old && b.owner !== null && b.owner !== old.owner)) continue
      w.giveBuilding(b, p.id)
      g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
    }
    w.setParcel({id: plot, owner: p.id, until: g.time + DEED_MS, price: null, ...(rail && !builtUp(w, plot) && {rail: true as const})})
  }
  const plots = quote.buy.map(b => b.plot)
  showParcels(g, plots)
  giveOzdoby(g, plots, p.id)
  giveTasmy(g, plots, dawni, p.id)
  for (const [seller, price] of sold) {
    g.earn(seller, price, 'ziemia')
    tellLater(g, seller, msg('{imie} kupuje twoją ziemię za {cena:zl}', {imie: p.name, cena: price}))
    g.tell(seller, landOf(g, seller))
  }
  g.tell(p, landOf(g, p))
  g.bump(p, 'dzialki', plots.length)
  electMayors(g, plots)
}

export function electMayors(g: Game, plots: readonly number[]): void {
  for (const id of new Set(plots.map(plot => g.world.plots.get(plot)))) {
    const town = id === undefined ? undefined : g.world.towns.get(id)
    if (town) electMayor(g, town)
  }
}

/** Zmienia akt i zostawia resztę tak, jak była */
const amend = (g: Game, p: Parcel, patch: Partial<Parcel>): void => g.world.setParcel({...p, ...patch})

/** Działki spięte z tą jedną, które mają tego samego właściciela */
function deedsWith(g: Game, plot: number): {deeds: Parcel[]; value: number} {
  const mine = g.world.parcel(plot)!
  const {plots, value} = estateOf(g.world, plot)
  return {deeds: plots.map(one => g.world.parcel(one)).filter((d): d is Parcel => d?.owner === mine.owner), value}
}

/** Termin minął: działka idzie na sprzedaż po wycenie, ale zostaje przy właścicielu, dopóki ktoś jej nie kupi */
export function expire(g: Game, plot: number): void {
  const {deeds, value} = deedsWith(g, plot)
  if (deeds.every(d => d.price === value)) return
  // Wpis w kolejce już zszedł, a setParcel dopisałby go znowu w tej samej sekundzie
  for (const d of deeds) {
    d.price = value
    g.world.touch('dzialka', d)
  }
  showParcels(
    g,
    deeds.map(d => d.id)
  )
  const owner = g.world.players.get(deeds[0]!.owner)
  if (owner) tellLater(g, owner, 'Skończył się akt własności. Działka jest na sprzedaż, dopóki jej nie przedłużysz.')
}

/** Po budowie albo rozbiórce stara cena nic nie znaczy: wygasła działka dostaje nową wycenę, a inna schodzi ze sprzedaży */
export function reprice(g: Game, plots: readonly number[]): void {
  const done = new Set<number>()
  for (const plot of plots) {
    if (done.has(plot) || !g.world.parcel(plot)) continue
    const {deeds, value} = deedsWith(g, plot)
    const until = Math.max(...deeds.map(d => d.until))
    const price = until <= g.time ? value : null
    for (const d of deeds) {
      done.add(d.id)
      if (d.until !== until || d.price !== price) amend(g, d, {until, price})
    }
    showParcels(
      g,
      deeds.map(d => d.id)
    )
  }
}

function ownDeed(g: Game, p: Player, plot: number): Parcel {
  const d = g.world.parcel(plot)
  return d?.owner === p.id ? d : refuse('To nie twoja działka')
}

function buyPlot(g: Game, p: Player, plot: number, price: number): void {
  const o = plotCorner(plot)
  if (!inWorld(o.x, o.y)) refuse('Tam kończy się świat')
  needNear(p, o.x + PLOT / 2, o.y + PLOT / 2)
  if (g.world.parcel(plot)?.owner === p.id) refuse('To już twoja ziemia')
  if (!sellable(g.world, plot)) refuse('Tu nie ma czego kupować')
  const quote = agreed(g, p, quotePlots(g.world, p.id, [plot], false))
  if (!(quote.cost <= price)) refuse(msg('Cena wzrosła do {cena:zl}', {cena: quote.cost}))
  needRoom(g, p, quote.buy.length)
  g.charge(p, quote.cost, 'ziemia')
  takeLand(g, p, quote, false)
  g.experience(p, 5 + quote.cost / 150)
}

function offer(g: Game, p: Player, plot: number, price: number | null): void {
  if (ownDeed(g, p, plot).until <= g.time) refuse(FOREVER)
  if (price !== null && !(price >= 1 && price <= MAX_ASK)) refuse('Taka cena nie przejdzie')
  const {deeds} = deedsWith(g, plot)
  for (const d of deeds) {
    d.price = price
    g.world.touch('dzialka', d)
  }
  showParcels(
    g,
    deeds.map(d => d.id)
  )
}

/** Przedłuża jedną działkę razem ze spiętymi, a bez wskazania wszystkie, którym kończy się akt */
function renew(g: Game, p: Player, plot: number | null): void {
  const due = new Map<number, Parcel>()
  const from = plot === null ? [...(g.world.land.get(p.id) ?? [])] : [ownDeed(g, p, plot).id]
  for (const one of from)
    if (!due.has(one) && canRenew(g.world.parcel(one)!.until, g.time)) for (const d of deedsWith(g, one).deeds) due.set(d.id, d)
  if (!due.size) refuse('Przedłużyć można dopiero w ostatnim tygodniu')
  g.charge(p, renewFee(g.world.gen, [...due.keys()]), 'ziemia')
  for (const d of due.values()) amend(g, d, {until: Math.max(d.until, g.time) + DEED_MS, price: d.until <= g.time ? null : d.price})
  showParcels(g, [...due.keys()])
}

/** Kupno, sprzedaż i przedłużanie działek */
export const doLand: Doer = (g, p, a) => {
  switch (a.t) {
    case 'kup-dzialke':
      buyPlot(g, p, int(a.plot), Number(a.price))
      return {ok: true}
    case 'wystaw':
      offer(g, p, int(a.plot), a.price === null ? null : int(a.price))
      return {ok: true}
    case 'przedluz':
      renew(g, p, a.plot === null ? null : int(a.plot))
      return {ok: true}
    default:
      return undefined
  }
}
