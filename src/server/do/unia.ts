import type {Goods} from '../../shared/catalog/types.ts'
import {distance, DX, DY, SIDES, tileKey, tileOf} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {howLong, MERGE_SLACK, mergeCost, OFFER_MS} from '../../shared/miasta.ts'
import {NAME_LIMIT} from '../../shared/nazwy.ts'
import type {TownInfo, TownNeighbour} from '../../shared/protocol.ts'
import {type Game, refuse} from '../game.ts'
import {mergeMarkets} from '../sim/rynek.ts'
import type {Player, Station, Town} from '../types.ts'
import {properName, spreadTownName} from './nazwy.ts'
import {electMayor, joinOffices, keepsFounder, larger, mayorAfter, needFreeName, officeWait, proclaim} from './town.ts'
import {type Doer, int, text} from './wejscie.ts'
import {tellLater} from './ziemia.ts'

/**
 * Dwie miejscowości, które się zetkną, zostają dwiema. Połączyć je może tylko burmistrz obu, a gdy burmistrzów jest dwóch,
 * jeden proponuje i płaci, a drugi się zgadza.
 */

const theTown = (g: Game, id: number): Town => g.world.towns.get(id) ?? refuse('Nie ma takiej miejscowości')

/** Miejscowości, z którymi ta ma wspólny kawałek granicy */
export function touching(g: Game, t: Town): Set<number> {
  const out = new Set<number>()
  for (const plot of t.plots) {
    const {x, y} = tileOf(plot)
    for (const d of SIDES) {
      const other = g.world.plots.get(tileKey(x + DX[d], y + DY[d]))
      if (other !== undefined && other !== t.id) out.add(other)
    }
  }
  return out
}

const priceOf = (a: Town, b: Town): number => mergeCost(Math.floor(a.population) + Math.floor(b.population))

/** Propozycja, na którą można jeszcze odpowiedzieć: ten sam burmistrz, a termin nie minął */
const live = (g: Game, t: Town): Town['offer'] =>
  t.offer && t.offer.by === t.owner && g.time - t.offer.at < OFFER_MS ? t.offer : undefined

/** Kto czeka na odpowiedź tutejszego burmistrza. Gdy czeka kilku, ten, komu czas kończy się pierwszy. */
export function askedBy(g: Game, t: Town): TownInfo['asked'] {
  let first: TownInfo['asked']
  for (const o of g.world.proposing) {
    const offer = live(g, o)
    if (offer?.with !== t.id) continue
    const until = offer.at + OFFER_MS
    if (!first || until < first.until) first = {id: o.id, name: o.name, until}
  }
  return first
}

/** Propozycja znika z obu paneli i z listy spraw tego, kto miał odpowiedzieć */
function dropOffer(g: Game, t: Town): void {
  const to = g.world.towns.get(t.offer?.with ?? -1)
  delete t.offer
  g.world.proposing.delete(t)
  g.world.touch('miasto', t)
  if (to) proclaim(g, to)
}

/** Zanim te miejscowości znikną albo się połączą: ich propozycje i te, które do nich przyszły */
export function dropOffers(g: Game, ...ids: readonly number[]): void {
  for (const o of g.world.proposing) if (ids.includes(o.id) || ids.includes(o.offer?.with ?? -1)) dropOffer(g, o)
}

/** Co kilka sekund: propozycje bez odpowiedzi i takie, których autor nie jest już burmistrzem */
export function stepOffers(g: Game): void {
  for (const t of g.world.proposing) {
    if (live(g, t)) continue
    const {offer, owner} = t
    const by = offer && offer.by === owner ? g.world.players.get(offer.by) : undefined
    const to = g.world.towns.get(offer?.with ?? -1)
    dropOffer(g, t)
    if (by && to)
      tellLater(
        g,
        by,
        msg('Propozycja „{nazwa}” wygasła bez odpowiedzi. {miasto} zostaje osobno, a pieniądze u ciebie.', {
          nazwa: offer!.name,
          miasto: to.name
        })
      )
  }
}

/** `mine`: czy pyta burmistrz. Nikt inny nie ma po co wiedzieć, co i za ile mu proponują. */
export function neighboursOf(g: Game, t: Town, mine: boolean): TownNeighbour[] {
  return [...touching(g, t)].flatMap(id => {
    const o = g.world.towns.get(id)
    if (!o) return []
    const ours = mine ? live(g, t) : undefined
    const theirs = mine ? live(g, o) : undefined
    const next = mayorAfter(g, t, o)
    const mayor = t.owner !== null && o.owner !== null && t.owner !== o.owner ? next : null
    return [
      {
        id,
        name: o.name,
        population: Math.floor(o.population),
        owner: o.owner,
        ownerName: g.nameOf(o.owner),
        cost: priceOf(t, o),
        ...(mayor !== null && {mayor: {id: mayor, name: g.nameOf(mayor)}}),
        ...((t.homegrown || o.homegrown) && !keepsFounder(t, o, next) && {exposed: true as const}),
        ...(ours?.with === id && {ours: {name: ours.name, cost: ours.cost, until: ours.at + OFFER_MS}}),
        ...(theirs?.with === t.id && {theirs: {name: theirs.name, cost: theirs.cost}})
      }
    ]
  })
}

/** Połączenie daje nową nazwę, więc świeży burmistrz musi z nim poczekać tak samo jak ze zmianą */
function needSettled(g: Game, ...towns: readonly Town[]): void {
  for (const t of towns) {
    const wait = officeWait(g, t)
    if (wait) refuse(msg('{miasto} ma nowego burmistrza. Łączyć będzie można za {czas}.', {miasto: t.name, czas: howLong(wait)}))
  }
}

function propose(g: Game, p: Player, id: number, withId: number, name: string, shown: number): void {
  const [t, o] = [theTown(g, id), theTown(g, withId)]
  if (t === o || t.owner !== p.id) refuse('Miejscowości łączy burmistrz')
  if (!touching(g, t).has(o.id)) refuse('Te miejscowości jeszcze się nie stykają')
  if (o.owner === null) refuse(msg('{miasto}: nie ma tu burmistrza, który mógłby się zgodzić. Możesz nim zostać.', {miasto: o.name}))
  needSettled(g, t, o)
  const clean = properName(name, NAME_LIMIT.miasto)
  needFreeName(g, clean, [t, o])
  const price = priceOf(t, o)
  if (!(shown >= price * MERGE_SLACK)) refuse(msg('Cena wzrosła do {cena:zl}', {cena: price}))
  const cost = Math.min(price, Math.round(shown))
  if (o.owner === p.id) {
    g.charge(p, cost)
    unite(g, t, o, clean, p)
    return
  }
  if (p.money < cost) refuse(msg('Brakuje {ile:zl}', {ile: cost - p.money}))
  if (!g.ready(p, 'unia', 15_000)) refuse('Poczta jeszcze niesie poprzednią propozycję')
  // Poprzednia propozycja, choćby do kogoś innego, właśnie przestaje obowiązywać
  dropOffer(g, t)
  t.offer = {with: o.id, by: p.id, name: clean, cost, at: g.time}
  g.world.proposing.add(t)
  proclaim(g, o)
  tellLater(
    g,
    g.world.players.get(o.owner!)!,
    msg('{imie} chce połączyć {a} i {b} w jedno miasto: {nazwa}. Odpowiedz w panelu miejscowości.', {
      imie: p.name,
      a: t.name,
      b: o.name,
      nazwa: clean
    })
  )
}

/** Odpowiedź drugiego burmistrza albo wycofanie własnej propozycji; `id` to miejscowość, która proponuje */
function answer(g: Game, p: Player, id: number, ok: boolean): void {
  const t = theTown(g, id)
  const offer = live(g, t) ?? refuse('Tej propozycji już nie ma')
  const o = theTown(g, offer.with)
  if (o.owner !== p.id && (ok || offer.by !== p.id)) refuse('Odpowiada tylko burmistrz')
  const payer = g.world.players.get(offer.by)!
  if (!ok) {
    dropOffer(g, t)
    if (payer !== p) tellLater(g, payer, msg('{miasto} woli zostać osobno. Tablice stoją dalej.', {miasto: o.name}))
    return
  }
  if (!touching(g, t).has(o.id)) refuse('Te miejscowości jeszcze się nie stykają')
  needSettled(g, t, o)
  needFreeName(g, offer.name, [t, o])
  if (payer.money < offer.cost) refuse(msg('{imie} nie ma teraz {ile:zl} na połączenie', {imie: payer.name, ile: offer.cost}))
  g.charge(payer, offer.cost)
  unite(g, t, o, offer.name, payer)
  if (p !== payer) g.bump(p, 'unie')
}

// --- Samo połączenie ---

/**
 * Robi z dwóch miejscowości jedną. Zostaje większa, a z mniejszej przechodzi do niej wszystko: domy, działki, ludzie, stacje,
 * pasażerowie w drodze i zlecenia. Mniejsza nazwa zostaje dzielnicą.
 */
export function unite(g: Game, a: Town, b: Town, name: string, by: Player): Town {
  const w = g.world
  const t = larger(a, b)
  const gone = t === a ? b : a
  const news = msg('{a} i {b} to od dziś jedno miasto: {nazwa}', {a: a.name, b: b.name, nazwa: name})
  const names = [a.name, b.name]
  dropOffers(g, t.id, gone.id)
  joinOffices(g, t, gone, mayorAfter(g, a, b))
  readdress(g, t, gone)

  const {plots} = gone
  const houses = [...(w.townBuildings.get(gone.id) ?? [])]
  w.removeTown(gone)
  for (const plot of plots) w.addPlot(t, plot)
  for (const id of houses) w.joinTown(w.buildings.get(id)!, t)
  for (const s of w.stations.values()) {
    if (s.town !== gone.id) continue
    s.town = t.id
    w.touch('stacja', s)
    g.stationsChanged.add(s)
  }
  t.population += gone.population
  t.commuters += gone.commuters
  for (const [goods, n] of Object.entries(gone.stock) as [Goods, number][]) t.stock[goods] = (t.stock[goods] ?? 0) + n
  t.fees = (t.fees ?? 0) + (gone.fees ?? 0)
  t.sites = [...(t.sites ?? []), ...(gone.sites ?? []), ...(gone.site === null ? [] : [gone.site])]
  t.districts = [...(t.districts ?? []), ...(gone.districts ?? []), ...[t, gone].map(({name: old, x, y}) => ({name: old, x, y}))].filter(
    d => d.name !== name
  )
  t.name = name
  // Nazwa z połączenia jest w jego cenie, a za każdą następną płaci się tak, jak za zmianę
  t.renamed = g.time
  if (w.spawnTown === gone.id) w.setSpawn(t)
  if (g.event?.town === gone.id) g.event.town = t.id
  mergeMarkets(g, gone.id, t.id)
  for (const p of w.players.values()) {
    const orders = p.orders.filter(o => o.town === gone.id)
    if (!orders.length) continue
    for (const o of orders) o.town = t.id
    g.tell(p, {orders: p.orders})
    w.touch('gracz', p)
  }
  g.townsChanged.delete(gone)
  for (const old of names.filter(one => one !== name)) spreadTownName(g, t, old)

  g.out.all('bez-miasta', gone.id, t.id)
  proclaim(g, t)
  electMayor(g, t)
  g.out.all('megafon', news)
  g.bump(by, 'unie')
  g.experience(by, 80, 'budowa')
  return t
}

/** Kto jechał do którejś z tych miejscowości, jedzie dalej tam, gdzie chciał, a nie na pierwszy przystanek nowego miasta */
function readdress(g: Game, t: Town, gone: Town): void {
  const w = g.world
  const stops = new Map<string, number>()
  for (const town of [t, gone]) {
    const here = [...w.stations.values()].filter(s => s.town === town.id)
    const best = (layer: Station['layer']): number =>
      here.filter(s => s.layer === layer).sort((a, b) => distance(a.x, a.y, town.x, town.y) - distance(b.x, b.y, town.x, town.y))[0]?.id ??
      t.id
    for (const layer of ['rail', 'tram', 'bus', 'woda'] as const) stops.set(`${layer}${town.id}`, best(layer))
  }
  for (const s of w.stations.values()) {
    for (const town of [t, gone]) {
      const n = s.waiting[town.id]
      if (!n) continue
      delete s.waiting[town.id]
      const to = stops.get(`${s.layer}${town.id}`)!
      s.waiting[to] = (s.waiting[to] ?? 0) + n
      w.touch('stacja', s)
      g.stationsChanged.add(s)
    }
  }
  for (const train of w.pojazdy()) {
    for (const group of train.groups) {
      const to = stops.get(`${train.layer}${group.to}`)
      if (to === undefined) continue
      group.to = to
      w.touch('pociag', train)
      g.trainsChanged.add(train)
    }
  }
}

/** Łączenie miejscowości i odpowiedź na propozycję */
export const doUnions: Doer = (g, p, a) => {
  switch (a.t) {
    case 'polacz-miasta':
      propose(g, p, int(a.town), int(a.with), text(a.name), Number(a.cost))
      return {ok: true}
    case 'unia':
      answer(g, p, int(a.town), a.ok === true)
      return {ok: true}
    default:
      return undefined
  }
}
