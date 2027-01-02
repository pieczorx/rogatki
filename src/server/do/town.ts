import {MAYOR_VALUE, PLOT} from '../../shared/balance.ts'
import {czynny} from '../../shared/budowy.ts'
import {BUILDINGS, wartoscOf} from '../../shared/catalog/buildings.ts'
import {chunkAt, distance, DX, DY, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {FOUNDER_MS, foundingPlots, howLong, LEAD_MS, OFFICE_MS} from '../../shared/miasta.ts'
import {wolnaNazwa} from '../../shared/names.ts'
import {NAME_LIMIT} from '../../shared/nazwy.ts'
import type {Place, RankingRow, TownDetails} from '../../shared/protocol.ts'
import {fold} from '../../shared/slownictwo.ts'
import {isWater, START_SHOPS} from '../../shared/worldgen.ts'
import {landPrice, plotAt} from '../../shared/ziemia.ts'
import {maBilet} from '../bilet-stan.ts'
import {type Game, refuse} from '../game.ts'
import {adoptStations, paceOf, staffOf, sumsOf} from '../sim/towns.ts'
import {totalIncome} from '../sim/ziemia.ts'
import type {Building, Player, Town} from '../types.ts'
import {annex} from './budynki.ts'
import {properName, rename as giveName, spreadTownName} from './nazwy.ts'
import {dropOffers, neighboursOf} from './unia.ts'
import {tellLater} from './ziemia.ts'

const theTown = (g: Game, id: number): Town => g.world.towns.get(id) ?? refuse('Nie ma takiej miejscowości')

/** Nazwę i burmistrza widać na mapie, więc zmianę dostają wszyscy */
export const proclaim = (g: Game, t: Town): void => {
  g.world.touch('miasto', t)
  g.out.all('miasta', [g.townInfo(t)])
}

// --- Burmistrz ---

/** Ile kto ma w tej miejscowości w ziemi i budynkach. Domy po usuniętej postaci stoją dalej, ale do urzędu już nie kandydują. */
const sharesOf = (g: Game, t: Town): Map<number, number> => new Map([...wealthOf(g, t)].filter(([owner]) => g.world.plays(owner)))

function wealthOf(g: Game, t: Town): ReadonlyMap<number, number> {
  const w = g.world
  const known = w.townShares.get(t.id)
  if (known) return known
  const out = new Map<number, number>()
  const add = (owner: number, value: number): void => void out.set(owner, (out.get(owner) ?? 0) + value)
  for (const plot of t.plots) {
    const deed = w.parcel(plot)
    if (deed) add(deed.owner, landPrice(w.gen, plot))
  }
  for (const id of w.townBuildings.get(t.id) ?? []) {
    const b = w.buildings.get(id)!
    if (b.owner !== null) add(b.owner, wartoscOf(czynny(b)))
  }
  w.townShares.set(t.id, out)
  return out
}

/** Kto ma najwięcej, ale przynajmniej tyle, ile trzeba na urząd. Przy remisie zostaje dotychczasowy burmistrz. */
function leader(shares: Map<number, number>, now: number | null): number | null {
  let best = now !== null && shares.has(now) ? now : null
  let most = best === null ? MAYOR_VALUE - 1 : Math.max(MAYOR_VALUE - 1, shares.get(best)!)
  for (const [owner, value] of shares) {
    if (value <= most) continue
    best = owner
    most = value
  }
  return best
}

/** Założyciel trzyma urząd, dopóki gra i cokolwiek tu ma: cudze pieniądze to za mało, żeby zabrać komuś jego wieś */
function safe(g: Game, t: Town, shares: Map<number, number>): boolean {
  if (!t.homegrown || t.owner === null || !shares.has(t.owner)) return false
  return g.time - g.world.players.get(t.owner)!.seen < FOUNDER_MS
}

/** Ta z dwóch, która zostaje po połączeniu. Przy remisie wynik nie może zależeć od tego, kto pyta. */
export const larger = (a: Town, b: Town): Town => ((a.population === b.population ? a.id < b.id : a.population > b.population) ? a : b)

/**
 * Kto rządziłby po połączeniu: zgoda na nie bywa zgodą na oddanie urzędu, więc trzeba to wiedzieć wcześniej. Wybiera się tylko
 * z tych dwojga, którzy się zgadzają, bo ktoś trzeci musi najpierw przez dobę mieć najwięcej, jak wszędzie.
 */
export function mayorAfter(g: Game, a: Town, b: Town): number | null {
  const shares = sharesOf(g, a)
  for (const [owner, value] of sharesOf(g, b)) shares.set(owner, (shares.get(owner) ?? 0) + value)
  const worth = (id: number): number => shares.get(id) ?? 0
  const one = larger(a, b)
  const [first, second] = [one.owner, (one === a ? b : a).owner]
  return first === null || (second !== null && worth(second) > worth(first)) ? second : first
}

/**
 * Po każdej zmianie ziemi i zabudowy, a gdy ktoś depcze burmistrzowi po piętach, to także co kilka sekund. Wolny urząd bierze od razu
 * ten, kto ma najwięcej. Zajęty dopiero po dobie prowadzenia bez przerwy, a założyciela osady nie rusza się wcale.
 */
export function electMayor(g: Game, t: Town): void {
  const shares = sharesOf(g, t)
  const now = t.owner !== null && g.world.plays(t.owner) ? t.owner : null
  const best = leader(shares, now)
  if (best === now) {
    if (now !== t.owner) install(g, t, now)
    else if (t.rival) calm(g, t)
    return
  }
  if (now === null || best === null) return install(g, t, best)
  const old = t.rival?.id === best ? t.rival : undefined
  const until = safe(g, t, shares) ? null : (old?.until ?? g.time + LEAD_MS)
  if (until !== null && until <= g.time) return install(g, t, best)
  const gap = Math.ceil(shares.get(best)! - (shares.get(now) ?? 0))
  if (old?.gap === gap && old.until === until) return
  t.rival = {id: best, gap, until}
  g.world.contested.add(t)
  proclaim(g, t)
  if (until === null || old?.until != null) return
  const {players} = g.world
  const said = {miasto: t.name, ile: gap, czas: howLong(until - g.time)}
  tellLater(
    g,
    players.get(now)!,
    msg('{miasto}: {kto} ma tu więcej o {ile:zl}. Nadrób to w {czas}, bo stracisz urząd.', {...said, kto: g.nameOf(best)})
  )
  g.toast(players.get(best)!, msg('{miasto}: masz tu najwięcej. Utrzymaj to przez {czas}, a urząd będzie twój.', said), 'info')
}

/** Burmistrz nadrobił albo rywal się wycofał */
function calm(g: Game, t: Town): void {
  const {players} = g.world
  const {id, until} = t.rival!
  delete t.rival
  g.world.contested.delete(t)
  proclaim(g, t)
  if (until === null || id === t.owner) return
  tellLater(g, players.get(t.owner!)!, msg('{miasto}: znowu masz tu najwięcej, urząd zostaje przy tobie', {miasto: t.name}))
  if (g.world.plays(id))
    g.toast(players.get(id)!, msg('{miasto}: {kto} znowu ma tu więcej', {miasto: t.name, kto: g.nameOf(t.owner)}), 'info')
}

/** Oddaje urząd i liczy od nowa wszystko, co zależało od poprzednika */
function install(g: Game, t: Town, best: number | null): void {
  const {players} = g.world
  const old = t.owner !== null && g.world.plays(t.owner) ? players.get(t.owner)! : null
  t.owner = best
  delete t.rival
  delete t.homegrown
  delete t.took
  if (old && best !== null) t.took = g.time
  g.world.contested.delete(t)
  proclaim(g, t)
  if (old)
    tellLater(
      g,
      old,
      best === null
        ? msg('{miasto}: urząd burmistrza jest znowu do wzięcia', {miasto: t.name})
        : msg('{miasto}: urząd przejmuje {kto}', {miasto: t.name, kto: g.nameOf(best)})
    )
  if (best === null) return
  const mayor = players.get(best)!
  tellLater(g, mayor, msg('{miasto}: urząd burmistrza jest twój', {miasto: t.name}))
  if (!mayor.stats.miasta && !old) g.out.player(mayor.id, 'nazwij', t.id)
  countRuled(g, mayor)
}

/**
 * Osadą założoną przez burmistrza zostaje tylko ta, która wchłonęła mniejszą, albo dwie założone przez graczy: inaczej jeden szałas
 * przy mieście chroniłby całe miasto.
 */
export function keepsFounder(a: Town, b: Town, mayor: number | null): boolean {
  const t = larger(a, b)
  return t.homegrown === true && (t.owner === mayor || (t === a ? b : a).homegrown === true)
}

/**
 * Dwie miejscowości stają się jedną, a rządzi nią ktoś z dwojga, którzy się na to zgodzili. Kto deptał burmistrzowi po piętach
 * w którejkolwiek z nich, ten nie zaczyna odliczania od nowa.
 */
export function joinOffices(g: Game, t: Town, gone: Town, mayor: number | null): void {
  const homegrown = keepsFounder(t, gone, mayor)
  const changed = [t.owner, gone.owner].some(id => id !== null && id !== mayor)
  const [rival] = [t.rival, gone.rival].filter(r => r?.until != null).sort((a, b) => a!.until! - b!.until!)
  if (t.owner !== mayor) install(g, t, mayor)
  delete t.took
  delete t.homegrown
  delete t.rival
  if (changed) t.took = g.time
  if (homegrown) t.homegrown = true
  if (rival) t.rival = rival
}

/** Burmistrz sam oddaje urząd. Tylko temu, kto ma tu więcej: z każdym innym następny zakup i tak by go cofnął. */
export function resign(g: Game, p: Player, id: number): undefined {
  const t = theTown(g, id)
  if (t.owner !== p.id) refuse('Urząd oddaje tylko burmistrz')
  electMayor(g, t)
  if (t.owner !== p.id) return
  const {id: heir} = t.rival ?? refuse('Nikt nie ma tu więcej od ciebie, więc nie ma komu go oddać')
  install(g, t, heir)
}

/** Czas mija także wtedy, gdy nikt niczego nie kupuje: rywalowi doba, a założycielowi tydzień bez gry */
export function stepOffices(g: Game): void {
  for (const t of g.world.contested) electMayor(g, t)
}

/** Ile jeszcze nowy burmistrz ma tylko pilnować tego, co zastał */
export const officeWait = (g: Game, t: Town): number => (t.took === undefined ? 0 : Math.max(0, t.took + OFFICE_MS - g.time))

/**
 * Przy starcie serwera. Osady sprzed tej zasady nie pamiętały, kto je założył, ale pierwszy dom dostał zawsze numer tuż po swojej
 * miejscowości. Gdy należy do burmistrza, to jego osada. Urzędy po usuniętych postaciach się zwalniają.
 */
export function openOffices(g: Game): void {
  const w = g.world
  const known = w.noted(FOUNDERS, false)
  for (const t of w.towns.values()) {
    if (t.owner === null) continue
    if (!known && t.site === null && w.buildings.get(t.id + 1)?.owner === t.owner) {
      t.homegrown = true
      w.touch('miasto', t)
    }
    if (!w.plays(t.owner)) electMayor(g, t)
  }
  if (!known) w.note(FOUNDERS, true)
}
const FOUNDERS = 'zalozyciele'

/** Licznik pamięta najlepszy wynik, więc oddawanie i odbieranie jednej wsi niczego nie nabija */
function countRuled(g: Game, mayor: Player): void {
  let ruled = 0
  for (const t of g.world.towns.values()) if (t.owner === mayor.id) ruled++
  const more = ruled - (mayor.stats.miasta ?? 0)
  if (more > 0) g.bump(mayor, 'miasta', more)
}

// --- Nowa osada ---

/** Dwie takie same nazwy na mapie myliłyby wszystkich; `besides` to miejscowości, które i tak zmieniają nazwę */
export function needFreeName(g: Game, name: string, besides: readonly Town[] = []): void {
  for (const t of g.world.towns.values()) if (!besides.includes(t) && fold(t.name) === fold(name)) refuse('Ta nazwa jest już zajęta')
}

/**
 * Nazwa dla nowej osady: wpisana przez gracza albo wylosowana, gdy pole zostało puste. Gracz nie zna wszystkich wsi na mapie,
 * więc zajęta nazwa nie zatrzymuje budowy, tylko dostaje numer, tak jak wsie z generatora.
 */
export function nameForNew(g: Game, name: string): string {
  const taken = new Set([...g.world.towns.values()].map(t => fold(t.name)))
  if (name.trim()) {
    const clean = properName(name, NAME_LIMIT.miasto)
    for (const mark of ['', ' II', ' III', ' IV', ' V']) {
      const one = clean.slice(0, NAME_LIMIT.miasto - mark.length).trim() + mark
      if (!taken.has(fold(one))) return one
    }
    refuse('Ta nazwa jest już zajęta')
  }
  return wolnaNazwa(g.random, one => taken.has(fold(one))) ?? `Osada ${g.world.towns.size + 1}`
}

/** Dom z dala od innych to nowa osada, a kto go stawia, zostaje jej burmistrzem. Działki dostaje od razu, żeby było widać granicę. */
export function foundTown(g: Game, p: Player, name: string, x: number, y: number, plots: readonly number[]): Town {
  const t: Town = {
    id: g.world.newId(),
    site: null,
    name,
    x,
    y,
    population: 0,
    commuters: 0,
    owner: p.id,
    homegrown: true,
    founded: g.time,
    plots: [],
    stock: {}
  }
  g.world.addTown(t)
  // Najpierw nazwa, potem granica: klient podpisuje nią tablice
  proclaim(g, t)
  annex(
    g,
    t,
    foundingPlots(plot => g.world.plots.get(plot), plots)
  )
  countRuled(g, p)
  g.experience(p, 20, 'budowa')
  return t
}

/** Osada założona przez gracza, z której zniknął ostatni dom, znika z mapy. Wsie z generatora zostają. */
export function dissolve(g: Game, t: Town): void {
  if (t.site !== null || t.sites?.length || g.world.townBuildings.get(t.id)?.size) return
  dropOffers(g, t.id)
  g.world.removeTown(t)
  g.townsChanged.delete(t)
  adoptStations(g, t.x, t.y, PLOT * 6)
  g.out.all('bez-miasta', t.id, null)
}

export function rename(g: Game, p: Player, id: number, form: {name: unknown; price: unknown}): undefined {
  const t = theTown(g, id)
  if (t.owner !== p.id) refuse('Nazwę zmienia tylko burmistrz')
  const taken = (name: string): boolean => [...g.world.towns.values()].some(other => other !== t && fold(other.name) === fold(name))
  // Cena rośnie z ludnością, więc ekran mógł pamiętać starą; po odmowie ma już nową
  g.out.player(p.id, 'miasta', [g.townInfo(t)])
  const old = giveName(g, p, t, {co: 'miasto', population: Math.floor(t.population)}, form, {built: t.founded, took: t.took, taken})
  const places: Place[] = []
  for (const s of g.world.stations.values()) {
    if (s.town !== t.id || !s.name.startsWith(old)) continue
    s.name = t.name + s.name.slice(old.length)
    g.world.touch('stacja', s)
    g.stationsChanged.add(s)
    places.push(g.placeOf(s.id)!)
  }
  proclaim(g, t)
  if (places.length) g.out.all('nazwy', places)
  spreadTownName(g, t, old)
  g.out.chunk(chunkAt(t.x, t.y), 'megafon', msg('Uwaga, uwaga! {stara} to od dziś {nowa}. Pieczątki już jadą.', {stara: old, nowa: t.name}))
}

// --- Opisy ---

/** Bez `viewer` tak, jak widzi to burmistrz */
export function details(g: Game, id: number, viewer?: number): TownDetails {
  const t = theTown(g, id)
  const {housing, jobs, mood} = sumsOf(g, t)
  const shares = sharesOf(g, t)
  return {
    ...g.townInfo(t),
    safe: safe(g, t, shares),
    shares: [...shares]
      .map(([owner, value]) => ({id: owner, name: g.nameOf(owner), country: g.countryOf(owner), value}))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5),
    housing,
    jobs,
    staff: Math.round(staffOf(t, jobs) * jobs),
    mood,
    pace: paceOf(g, t),
    plots: t.plots.length,
    stock: t.stock,
    fees: Math.floor(t.fees ?? 0),
    districts: (t.districts ?? []).map(d => d.name),
    neighbours: neighboursOf(g, t, viewer === undefined || viewer === t.owner)
  }
}

/** Tyle żyje jedna tablica wyników: wszyscy widzą tę samą, a dochody całego świata liczą się raz */
const TABLICA_MS = 5000
const tablice = new WeakMap<Game, {until: number; rows: RankingRow[]}>()

export function ranking(g: Game): RankingRow[] {
  let known = tablice.get(g)
  if (!known || known.until < g.time) tablice.set(g, (known = {until: g.time + TABLICA_MS, rows: ulozRanking(g)}))
  return known.rows
}

function ulozRanking(g: Game): RankingRow[] {
  const towns = new Map<number, number>()
  for (const t of g.world.towns.values()) if (t.owner !== null) towns.set(t.owner, (towns.get(t.owner) ?? 0) + 1)
  return [...g.world.players.values()]
    .sort((a, b) => (b.stats.pasazerowie ?? 0) - (a.stats.pasazerowie ?? 0) || b.money - a.money)
    .slice(0, 20)
    .map(p => ({
      id: p.id,
      name: p.name,
      look: p.look,
      country: p.country ?? '',
      level: p.level,
      money: p.money,
      passengers: p.stats.pasazerowie ?? 0,
      towns: towns.get(p.id) ?? 0,
      income: Math.round(totalIncome(g, p.id)),
      ...(maBilet(g, p.id) && {bilet: true})
    }))
}

// --- Początek gry ---

/** Nowa osoba ma mieć co kupić, więc gdy wieś jest rozebrana, następni zaczynają w kolejnej */
const FREE_PLOTS = 5

/** Wieś, w której pojawi się nowa osoba: najbliżej środka świata z tych, gdzie zostało trochę wolnej ziemi */
export function spawnVillage(g: Game): Town {
  const w = g.world
  const now = w.towns.get(w.spawnTown ?? -1)!
  const free = (t: Town): boolean => t.plots.filter(plot => !w.parcels.has(plot)).length >= FREE_PLOTS
  let best = now
  let near = Infinity
  for (const t of free(now) ? [] : w.towns.values()) {
    const far = Math.hypot(t.x, t.y)
    if (t.site === null || far >= near || !free(t)) continue
    best = t
    near = far
  }
  if (best !== now) w.setSpawn(best)
  openShops(g, best)
  return best
}

/** Najdalej tyle pól od rynku stoją sklepy z pierwszych celów */
const START_REACH = 15

/**
 * Kram, szopa i ciucholand muszą być tam, gdzie ktoś zaczyna. Wieś mogła powstać przed nimi, mieć z przydziału inne sklepy
 * albo zostać zabudowana co do pola, więc miejsca szuka się też za jej granicą.
 */
export function openShops(g: Game, t: Town): void {
  const w = g.world
  const around = [...w.buildingGrid.near(t.x, t.y, START_REACH)].map(id => w.buildings.get(id)!)
  const open = new Set(around.filter(b => distance(b.x, b.y, t.x, t.y) <= START_REACH).map(b => b.type))
  for (const type of START_SHOPS) {
    if (open.has(type) || !BUILDINGS.has(type)) continue
    const at = startLot(g, t)
    if (!at) return
    const town = w.townAt(at.x, at.y) ?? t
    if (!w.townAt(at.x, at.y)) annex(g, t, [plotAt(at.x, at.y)])
    const b: Building = {id: w.newId(), type, ...at, town: town.id, owner: null, stock: {}, staff: 0}
    w.addBuilding(b)
    w.touch('miasto', town)
    g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  }
}

/** Wolne pole najbliżej rynku, do którego da się z niego dojść: przy drodze, a gdy tam wszystko zajęte, to na trawie */
function startLot(g: Game, t: Town): Point | null {
  const w = g.world
  const people = w.crowd()
  const seen = new Set([tileKey(t.x, t.y)])
  const queue: Point[] = [{x: t.x, y: t.y}]
  let best: Point | null = null
  let least = Infinity
  for (const {x, y} of queue) {
    for (const d of SIDES) {
      const q = {x: x + DX[d], y: y + DY[d]}
      const key = tileKey(q.x, q.y)
      const far = distance(q.x, q.y, t.x, t.y)
      if (seen.has(key) || far > START_REACH) continue
      seen.add(key)
      // Po lodzie dojdzie się tylko zimą
      const dry = !isWater(w.kind(q.x, q.y)) || w.bridgeInfo(q.x, q.y) !== undefined
      if (!dry || w.blocked(q.x, q.y) || !g.canStand(q.x + 0.5, q.y + 0.5)) continue
      queue.push(q)
      const rank = far + (w.byRoad(q.x, q.y) ? 0 : START_REACH)
      if (rank >= least || people.has(key) || !w.vacant(q.x, q.y)) continue
      least = rank
      best = q
    }
  }
  return best
}
