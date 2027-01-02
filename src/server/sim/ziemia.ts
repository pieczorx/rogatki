import {offlineMinutes, offlineShare} from '../../shared/balance.ts'
import {czynny} from '../../shared/budowy.ts'
import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {APPEAL_REACH, appealOf, type Around, fullIncome, RENT_SECONDS, tradeOf} from '../../shared/czynsz.ts'
import {distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {budynekPogoda, nadWoda} from '../../shared/skutki.ts'
import {windAt, zWiatru} from '../../shared/wiatr.ts'
import {isWater} from '../../shared/worldgen.ts'
import {canRenew} from '../../shared/ziemia.ts'
import type {Powrot} from '../../shared/protocol.ts'
import {zrobioneCele} from '../cele/stan.ts'
import {expire} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Player} from '../types.ts'
import {schooling} from './skutki.ts'
import {COMMUTE_SECONDS, sumsOf} from './towns.ts'

/** Co sekundę: akty, które straciły ważność, same trafiają na sprzedaż */
export function stepLand(g: Game): void {
  const {deeds, parcels} = g.world
  while (deeds.next <= g.time) {
    const p = parcels.get(deeds.pop())
    // Działka mogła zostać przedłużona albo sprzedana, a jej stary wpis dopiero teraz doszedł do głosu
    if (p && p.until <= g.time) expire(g, p.id)
  }
}

/** Co stoi w okolicy budynku i podnosi w nim czynsz */
export function aroundOf(g: Game, b: Building): Around {
  const w = g.world
  const known = w.appeals.get(b.id)
  if (known) return known
  const half = buildingType(b.type).size / 2
  const x = b.x + half
  const y = b.y + half
  const out: Around = {mood: 0, park: false, sklep: false, stacja: false, cud: false}
  for (const id of w.buildingGrid.near(x, y, APPEAL_REACH + 12)) {
    const o = w.buildings.get(id)!
    const type = czynny(o)
    const shop = type.group === 'sklep' || type.shelf === 'handel'
    if (o === b || (!type.mood && !shop && type.group !== 'cud')) continue
    const far = distance(x, y, o.x + type.size / 2, o.y + type.size / 2) - type.size / 2
    if (far > APPEAL_REACH) continue
    out.mood += (type.mood ?? 0) * (1 - Math.max(0, far) / (APPEAL_REACH * 2))
    if (type.mood && !type.jobs) out.park = true
    if (shop) out.sklep = true
    if (type.group === 'cud') out.cud = true
  }
  for (const id of w.stationGrid.near(x, y, APPEAL_REACH)) {
    const s = w.stations.get(id)!
    if (distance(x, y, s.x, s.y) <= APPEAL_REACH) out.stacja = true
  }
  w.appeals.set(b.id, out)
  return out
}

/** Budynek na pustkowiu żyje tylko z przejezdnych */
const LONELY = 0.3
/** Tyle turystów trafia do cudu bez kolei */
const STRAY = 0.15

/** Czy z okien widać wodę: w upał to cały majątek */
export function shoreOf(g: Game, b: Building): boolean {
  const {shores} = g.world
  let near = shores.get(b.id)
  if (near === undefined) shores.set(b.id, (near = nadWoda((x, y) => isWater(g.world.kind(x, y)), b.x, b.y, buildingType(b.type).size)))
  return near
}

/** Ile budynek zarabia teraz na minutę */
export function incomeOf(g: Game, b: Building): number {
  const usual = usualIncome(g, b)
  if (!usual) return 0
  const type = czynny(b)
  const wiatr = type.wiatr ? zWiatru(windAt(g.time).force) : 1
  return usual * wiatr * budynekPogoda(type, g.world.biome(b.x, b.y), g.time, shoreOf(g, b))
}

/** Smażalnia ze świeżą rybą ma większy utarg niż bez niej */
const zDowozu = (b: Building, type: BuildingType): number =>
  type.premia && type.needs?.every(goods => (b.stock[goods] ?? 0) >= 1) ? 1 + type.premia : 1

/** Ile zarabia w zwykły dzień, bez pogody */
export function usualIncome(g: Game, b: Building): number {
  if (b.szkoda) return 0
  const type = czynny(b)
  const trade = tradeOf(type)
  if (!trade) return 0
  const full = fullIncome(type) * zDowozu(b, type)
  if (trade === 'wiatr') return full
  if (trade === 'mieszkania') return ((full * (b.people ?? 0)) / type.housing!) * appealOf(aroundOf(g, b))
  const town = b.town === null ? undefined : g.world.towns.get(b.town)
  if (!town) return full * LONELY
  const sums = sumsOf(g, town)
  if (trade === 'uslugi') return full * Math.min(1, (town.population + town.commuters) / sums.customers) * (0.4 + 0.6 * b.staff)
  const expected = Math.max(1, sums.visitors) * (COMMUTE_SECONDS / 60)
  return full * (STRAY + (1 - STRAY) * Math.min(1, town.commuters / expected))
}

export function totalIncome(g: Game, player: number, income = incomeOf): number {
  let sum = 0
  for (const id of g.world.estates.get(player) ?? []) sum += income(g, g.world.buildings.get(id)!)
  return sum
}

/** Napis z czynszem wyskakuje nad najbliższym własnym domem, a gdy żadnego nie widać, nad głową */
function rentSpot(g: Game, p: Player): {x: number; y: number} {
  let best = {x: p.x - 0.5, y: p.y - 0.5}
  let near = 18
  for (const id of g.world.estates.get(p.id) ?? []) {
    const b = g.world.buildings.get(id)!
    if (!tradeOf(czynny(b))) continue
    const half = buildingType(b.type).size / 2 - 0.5
    const far = distance(p.x, p.y, b.x + half, b.y + half)
    if (far >= near) continue
    near = far
    best = {x: b.x + half, y: b.y + half}
  }
  return best
}

/** Co sekundę czynsz dostaje jedna piętnasta obecnych, więc każdy ma wypłatę co kwadrans minuty, a serwer równą pracę */
export function stepRent(g: Game, _dt: number): void {
  const second = Math.floor(g.tick / 10)
  for (const {player: p} of g.sessions.values()) {
    if ((second + p.id) % RENT_SECONDS) continue
    p.seen = g.time
    p.grane = (p.grane ?? 0) + RENT_SECONDS
    if (!g.world.estates.get(p.id)?.size) continue
    const income = totalIncome(g, p.id)
    g.tell(p, {income: Math.round(income)})
    p.owed += (income * RENT_SECONDS) / 60
    // Szałas zbiera na złotówkę pięć minut, a na pierwszy czynsz czeka się z założonymi rękami: pierwszy lokator płaci z góry
    const paid = Math.max(Math.floor(p.owed), income > 0 && !p.stats.czynsz ? 1 : 0)
    if (paid < 1) continue
    p.owed -= paid
    g.earn(p, paid, 'czynsz')
    g.bump(p, 'czynsz', paid)
    g.experience(p, (paid / 25) * schooling(g, p, incomeOf), 'czynsz')
    g.out.player(p.id, 'efekt', {t: 'zarobek', ...rentSpot(g, p), amount: paid, people: 0, player: p.id})
  }
}

/** Jaka część pieniędzy zarobionych bez udziału właściciela do niego trafia: wszystko, dopóki gra, a potem coraz mniej */
export const nadzor = (g: Game, p: Player): number => (g.isOnline(p.id) ? 1 : offlineShare(g.time - p.seen))

/** Krótsza przerwa to zerwany internet albo herbata, a nie powrót */
const DLUGO = 10 * 60_000
const powroty = new WeakMap<Player, {away: number; czynsz: number}>()

export function zapamietaj(p: Player): void {
  p.wyjscie = {money: p.money, zarobek: p.stats.zarobek ?? 0, ludzie: p.stats.pasazerowie ?? 0, goal: zrobioneCele(p), level: p.level}
}

/** Czynsz za czas nieobecności, liczony jednym mnożeniem przy powrocie */
export function comeBack(g: Game, p: Player): void {
  powroty.delete(p)
  const away = g.time - p.seen
  if (away < 60_000) return
  // Przez te godziny pogoda zmieniła się dziesiątki razy, więc liczy się zwykły dzień, a nie zamieć z chwili powrotu
  const czynsz = Math.floor(totalIncome(g, p.id, usualIncome) * offlineMinutes(away))
  if (czynsz > 0) {
    g.earn(p, czynsz, 'czynsz')
    // Sam czynsz nikogo przez sen nie uczy, ale lekcje we własnej szkole odbywają się i tak
    g.experience(p, (czynsz / 25) * (schooling(g, p, usualIncome) - 1), 'czynsz')
  }
  powroty.set(p, {away, czynsz})
}

/** Co przybyło od wyjścia z gry; null, gdy przerwa była krótka albo nic się nie wydarzyło */
function podsumuj(p: Player): Powrot | null {
  const {away, czynsz} = powroty.get(p) ?? {away: 0, czynsz: 0}
  if (away < DLUGO) return null
  const w = p.wyjscie
  const pociagi = w ? (p.stats.zarobek ?? 0) - w.zarobek : 0
  const out: Powrot = {
    away,
    czynsz,
    pociagi,
    reszta: w ? p.money - w.money - czynsz - pociagi : 0,
    ludzie: w ? (p.stats.pasazerowie ?? 0) - w.ludzie : 0,
    cele: w ? zrobioneCele(p) - w.goal : 0,
    poziom: w && p.level > w.level ? p.level : null,
    wiesci: p.news
  }
  return czynsz || pociagi || out.reszta || out.ludzie || out.wiesci.length ? out : null
}

/** Po wejściu do gry: co się zmieniło w majątku i czy nie kończą się akty */
export function greet(g: Game, p: Player): void {
  const powrot = podsumuj(p)
  const czynsz = powroty.get(p)?.czynsz
  if (powrot) g.out.player(p.id, 'powrot', powrot)
  else {
    if (czynsz) g.toast(p, msg('Czynsz pod nieobecność: {ile:zl}', {ile: czynsz}), 'info')
    for (const text of p.news) g.toast(p, text, 'info')
  }
  p.news = []
  delete p.wyjscie
  powroty.delete(p)
  let ending = 0
  for (const plot of g.world.land.get(p.id) ?? []) if (canRenew(g.world.parcel(plot)!.until, g.time)) ending++
  if (ending)
    g.toast(
      p,
      msg('Kończą się akty własności: {n}. Otwórz dowolną swoją działkę i przedłuż wszystkie naraz, bo ktoś kupi ziemię razem z torami.', {
        n: ending
      }),
      'zle'
    )
}
