import {PLOT} from '../../shared/balance.ts'
import {chunkAt, inWorld} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import type {Me, ParcelInfo} from '../../shared/protocol.ts'
import {
  builtUp,
  canRenew,
  DEED_MS,
  estateOf,
  type LandQuote,
  MAX_ASK,
  plotAt,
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
import {pirsyPrzy} from '../sim/pirsy.ts'
import {dajZnac} from '../zgody.ts'
import {giveOzdoby} from './ozdoby.ts'
import {kolejNa, oddajKolej, pusta, wartoscKolei} from './przejecie.ts'
import {electMayor} from './town.ts'
import {giveTasmy, giveTragarzy, wartoscTasm} from './transport.ts'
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

/** Akty do przedłużenia spośród tych działek, razem ze spiętymi z nimi budynkiem */
function konczaSie(g: Game, plots: Iterable<number>): Map<number, Parcel> {
  const due = new Map<number, Parcel>()
  for (const one of plots)
    if (!due.has(one) && canRenew(g.world.parcel(one)!.until, g.time)) for (const d of deedsWith(g, one).deeds) due.set(d.id, d)
  return due
}
const zaPrzedluzenie = (g: Game, due: ReadonlyMap<number, Parcel>): number => (due.size ? renewFee(g.world.gen, [...due.keys()]) : 0)

export function landOf(g: Game, p: Player): Pick<Me, 'land' | 'plots' | 'konczace'> {
  const land = [...(g.world.land.get(p.id) ?? [])]
  const due = konczaSie(g, land)
  return {land, plots: countPlots(g, p.id), konczace: {n: due.size, cena: zaPrzedluzenie(g, due)}}
}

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
  odswiezCeny(
    g,
    tiles.map(q => plotAt(q.x, q.y))
  )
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
  /** Działka i jej poprzedni właściciel */
  const dawni = new Map<number, number>()
  /** Budynek albo przystanek i jego poprzedni właściciel */
  const przeszly = new Map<number, number>()
  /** Od kogo razem z ziemią przeszła kolej */
  const zKoleja = new Set<Player>()
  const zPirsem = new Set<Player>()
  for (const {plot, price} of quote.buy) {
    const old = w.parcel(plot)
    if (old) dawni.set(plot, old.owner)
    const seller = old && w.players.get(old.owner)
    if (seller) sold.set(seller, (sold.get(seller) ?? 0) + price)
    // Póki działka jest jeszcze jego: potem nie byłoby już wiadomo, co z nią przechodzi
    const kolej = old && old.until <= g.time ? kolejNa(w, plot, old.owner) : null
    for (const b of w.buildingsOn(plot)) {
      // Dom gościa zostaje u gościa, choć ziemia pod nim zmienia właściciela
      if (b.owner === p.id || (old && b.owner !== null && b.owner !== old.owner)) continue
      w.giveBuilding(b, p.id)
      if (old) przeszly.set(b.id, old.owner)
      // Pirs należy do budynku na morzu, a na jego działce stoi tylko czasem
      for (const s of pirsyPrzy(g, b)) {
        if (!old || s.owner !== old.owner) continue
        w.giveStation(s, p.id)
        przeszly.set(s.id, old.owner)
        g.out.chunk(chunkAt(s.x, s.y), 'stacja', g.stationInfo(s))
        zPirsem.add(p)
        if (seller) zPirsem.add(seller)
      }
      g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
    }
    w.setParcel({id: plot, owner: p.id, until: g.time + DEED_MS, price: null, ...(rail && !builtUp(w, plot) && {rail: true as const})})
    if (!kolej || pusta(kolej)) continue
    oddajKolej(g, p, kolej)
    for (const s of kolej.stacje) przeszly.set(s.id, old!.owner)
    if (seller) zKoleja.add(seller)
  }
  for (const one of zPirsem) g.tell(one, {przystanki: w.stops.get(one.id)?.size ?? 0})
  const plots = quote.buy.map(b => b.plot)
  showParcels(g, plots)
  giveOzdoby(g, plots, p.id)
  giveTasmy(g, dawni, p.id)
  giveTragarzy(g, przeszly, p.id)
  for (const [seller, price] of sold) {
    g.earn(seller, price, 'ziemia')
    const co = {imie: p.name, cena: price}
    tellLater(
      g,
      seller,
      zKoleja.has(seller)
        ? msg('{imie} kupuje twoją ziemię za {cena:zl}, razem z torami i przystankami', co)
        : msg('{imie} kupuje twoją ziemię za {cena:zl}', co)
    )
    g.tell(seller, landOf(g, seller))
  }
  if (zKoleja.size) g.toast(p, 'Akt wygasł, więc tory i przystanki z tej ziemi przechodzą na ciebie.', 'info')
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

/** Cena po wygaśnięciu aktu: ziemia, domy, kolej i taśmy, bo wszystko to przechodzi na kupca */
const cenaWygaslej = (g: Game, deeds: readonly Parcel[], value: number): number =>
  deeds.reduce((sum, d) => sum + wartoscKolei(g.world, kolejNa(g.world, d.id, d.owner)) + wartoscTasm(g.world, d.id, d.owner), value)

/** Wystawia wygasłą działkę za tyle, ile jest dziś warta. Zwraca akty, którym zmieniła się cena. */
function wystawWygasla(g: Game, plot: number): Parcel[] {
  const {deeds, value: ziemia} = deedsWith(g, plot)
  const value = cenaWygaslej(g, deeds, ziemia)
  if (deeds.every(d => d.price === value)) return []
  // Wpis w kolejce już zszedł, a setParcel dopisałby go znowu w tej samej sekundzie
  for (const d of deeds) {
    d.price = value
    g.world.touch('dzialka', d)
  }
  showParcels(
    g,
    deeds.map(d => d.id)
  )
  return deeds
}

/** Termin minął: działka idzie na sprzedaż po wycenie, ale zostaje przy właścicielu, dopóki ktoś jej nie kupi */
export function expire(g: Game, plot: number): void {
  const [deed] = wystawWygasla(g, plot)
  const owner = deed && g.world.players.get(deed.owner)
  if (owner)
    tellLater(g, owner, 'Skończył się akt własności. Działka jest na sprzedaż razem z domami i torami, dopóki jej nie przedłużysz.')
}

/** Właściciel mógł po terminie dołożyć tor albo rozebrać przystanek, więc tuż przed kupnem wygasłe działki wycenia się jeszcze raz */
export function odswiezCeny(g: Game, plots: readonly number[]): void {
  for (const plot of new Set(plots)) {
    const d = g.world.parcel(plot)
    if (d && d.until <= g.time) wystawWygasla(g, plot)
  }
}

/** Po budowie albo rozbiórce stara cena nic nie znaczy: wygasła działka dostaje nową wycenę, a inna schodzi ze sprzedaży */
export function reprice(g: Game, plots: readonly number[]): void {
  const done = new Set<number>()
  for (const plot of plots) {
    if (done.has(plot) || !g.world.parcel(plot)) continue
    const {deeds, value} = deedsWith(g, plot)
    const until = Math.max(...deeds.map(d => d.until))
    const price = until <= g.time ? cenaWygaslej(g, deeds, value) : null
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
  odswiezCeny(g, [plot])
  const quote = agreed(g, p, quotePlots(g.world, p.id, [plot], false))
  if (!(quote.cost <= price)) refuse(msg('Cena wzrosła do {cena:zl}', {cena: quote.cost}))
  needRoom(g, p, quote.buy.length)
  g.charge(p, quote.cost, 'ziemia')
  takeLand(g, p, quote, false)
  g.experience(p, 5 + quote.cost / 150, 'ziemia')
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
function renew(g: Game, p: Player, plot: number | null, price?: number): void {
  const due = konczaSie(g, plot === null ? (g.world.land.get(p.id) ?? []) : [ownDeed(g, p, plot).id])
  if (!due.size) refuse('Przedłużyć można dopiero w ostatnim tygodniu')
  const cena = zaPrzedluzenie(g, due)
  if (price !== undefined && !(cena <= price)) {
    // Od otwarcia panelu doszły następne działki
    g.tell(p, landOf(g, p))
    refuse(msg('Cena wzrosła do {cena:zl}', {cena}))
  }
  g.charge(p, cena, 'ziemia')
  for (const d of due.values()) amend(g, d, {until: Math.max(d.until, g.time) + DEED_MS, price: d.until <= g.time ? null : d.price})
  showParcels(g, [...due.keys()])
  g.tell(p, landOf(g, p))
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
      renew(g, p, a.plot === null ? null : int(a.plot), a.price === undefined ? undefined : Number(a.price))
      return {ok: true}
    default:
      return undefined
  }
}
