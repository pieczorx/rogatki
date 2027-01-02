import {MAX_MARGIN, PLOT} from '../../shared/balance.ts'
import {morzeTrouble, przedZlozem, shoreTrouble, waterNear} from '../../shared/brzeg.ts'
import {cenaPrzebudowy, czynny, gotowy, zwrotZa} from '../../shared/budowy.ts'
import {BUILDINGS, type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {appealOf} from '../../shared/czynsz.ts'
import {scina} from '../../shared/drogi.ts'
import {chunkAt, distance, inWorld, type Point, tileKey} from '../../shared/geo.ts'
import {ROG_ZAJETY} from '../../shared/skosy.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {startMargin} from '../../shared/jazda.ts'
import type {Stat} from '../../shared/goals.ts'
import {przodyNa, stoiNaSkos, umieNaSkos, zleNaSkos} from '../../shared/naSkosie.ts'
import {cellsOf, fitsUnder} from '../../shared/obrys.ts'
import type {BuildingDetails} from '../../shared/protocol.ts'
import type {WycenaBudowy} from '../../shared/surowce.ts'
import {TASMA_TU, tasmaZawadza} from '../../shared/poleTasmy.ts'
import {isBuildable, isRock, type Terrain} from '../../shared/worldgen.ts'
import {pozaMiastem, townBy, wideningPlots, zakladaOsade} from '../../shared/miasta.ts'
import {hullOf} from '../../shared/zegluga.ts'
import {HALF_HERE, hostOf, plotCorner, plotLimit, plotsUnder, quotePlots} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {brakTowarow, oddajMaterialy, planBudowy, zamow} from '../sim/budowy.ts'
import {klopotZakladu} from '../sim/klopoty.ts'
import {zwolnij} from '../sim/ladowanie.ts'
import {ocalStan} from '../sim/magazyny.ts'
import {stirStops} from '../sim/okolica.ts'
import {stacjaOf, zasob} from '../sim/paliwo.ts'
import {pirsyPrzy} from '../sim/pirsy.ts'
import {adoptStations, moveIn} from '../sim/towns.ts'
import {zajetyPlac} from '../sim/zajezdnie.ts'
import {aroundOf, incomeOf, totalIncome} from '../sim/ziemia.ts'
import type {Building, Player, Town} from '../types.ts'
import {zwroc} from '../zgody.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {CENA_PIRSU, needPirs, postawPirs, zdejmijPirsy} from './przystanki.ts'
import {dissolve, electMayor, foundTown, nameForNew} from './town.ts'
import {type Doer, int, needBilet, needLevel, needNear, text, tile} from './wejscie.ts'
import {agreed, countPlots, landOf, needRoom, odswiezCeny, reprice, takeLand} from './ziemia.ts'

const known = (id: string): BuildingType => BUILDINGS.get(id) ?? refuse('Nie ma takiego budynku')

const ownBuilding = (g: Game, p: Player, id: number): Building => {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  return b.owner === p.id ? b : refuse('To nie twój budynek')
}

/** Zburzyć wolno swój budynek i dom gościa, który stoi na własnej ziemi: inaczej ziemia byłaby zajęta na zawsze */
const razeable = (g: Game, p: Player, id: number): Building => {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  const guest = b.owner !== p.id && plotsUnder(b).every(plot => g.world.parcel(plot)?.owner === p.id)
  return b.owner === p.id || guest ? b : refuse('To nie twój budynek')
}

/** Statek, który kotwiczy tam, gdzie mają stanąć pale */
function statekTu(g: Game, x: number, y: number, size: number): boolean {
  const half = size / 2
  for (const id of g.world.statekGrid.near(x + half, y + half, size + 8)) {
    const s = g.world.statki.get(id)!
    if (s.hauled || s.sunk !== undefined) continue
    const type = statekType(s.type)
    const bok = hullOf(type).some(([u, v]) => {
      const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)]
      return Math.max(Math.abs(s.x + c * u - n * v - x - half), Math.abs(s.y + n * u + c * v - y - half)) < half + 0.1
    })
    if (bok) return true
  }
  return false
}

/** Czy budynek zmieści się na tych polach. Pod łukiem wolno mieć tor, drogę i wodę, ściana potrzebuje gołej ziemi. */
function needSpace(g: Game, type: BuildingType, x: number, y: number, turn: number, me: number): void {
  const w = g.world
  for (const c of cellsOf(type, turn)) {
    const [tx, ty] = [x + c.x, y + c.y]
    if (!inWorld(tx, ty)) refuse('Tam kończy się świat')
    const kind = w.kind(tx, ty)
    const key = tileKey(tx, ty)
    const roof = w.buildings.get(w.roofed.get(key) ?? 0)
    if (w.spis.nad(tx, ty) < Infinity) refuse('Nad głową wisi jezdnia')
    if (roof && !(c.solid && fitsUnder(type, buildingType(roof.type)))) refuse('To miejsce ma już dach')
    // Numer ujemny to peron, a ten pod dachem może stać
    const wall = w.occupied.get(key) ?? 0
    if (wall && (c.solid || (wall > 0 && !fitsUnder(buildingType(w.buildings.get(wall)!.type), type)))) refuse('Coś tu stoi')
    if (tasmaZawadza(w, tx, ty, 'dom')) refuse(TASMA_TU)
    if (type.naMorzu) {
      if (!type.deposit && w.ropa.has(key)) refuse('Pod spodem jest ropa, szkoda zabudować')
      if (w.gen.sightAt(tx, ty)) refuse('Rafa jest pod ochroną')
      if (w.rail(tx, ty) || w.tram(tx, ty) || w.road(tx, ty) || w.bridgeInfo(tx, ty)) refuse('Tędy biegnie most')
      continue
    }
    if (type.deposit) continue
    if (w.deposits.has(key)) refuse('Tu jest złoże, szkoda zabudować')
    if (!c.solid && !type.onWater) {
      if (isRock(kind)) refuse('Za stromo')
      continue
    }
    if (w.rail(tx, ty) || w.tram(tx, ty) || w.road(tx, ty))
      refuse(type.plan && !type.onWater ? 'Tor i droga zmieszczą się tylko pod łukiem' : 'Tędy ktoś jeździ')
    if (scina(w, tx, ty)) refuse(ROG_ZAJETY)
    if (w.przody.dotyka(tx, ty)) refuse('Wchodzi tu przodem dom, który stoi na skos')
    if (!type.onWater && !isBuildable(kind)) refuse('Za mokro albo za stromo')
  }
  if (stoiNaSkos(turn)) {
    const zle = zleNaSkos(w, type, {x, y, turn}, me)
    if (zle) refuse(zle)
  }
  const kind = (tx: number, ty: number): Terrain => w.kind(tx, ty)
  const trouble = type.naMorzu ? morzeTrouble(type, x, y, turn, kind) : type.onWater && shoreTrouble(type, x, y, turn, kind)
  if (trouble) refuse(trouble)
  if (type.naMorzu && statekTu(g, x, y, type.size)) refuse('Stoi tu statek. Najpierw musi odpłynąć.')
}

/** Ekran pokazał koszt materiałów. Gdy przez tę chwilę ktoś zabrał je z magazynu, trzeba spytać jeszcze raz. */
function needPrice(wycena: WycenaBudowy, dostawa: number | undefined): void {
  if (dostawa !== undefined && !(wycena.koszt <= dostawa))
    refuse(msg('Materiały z dostawą kosztują teraz {ile:zl}. Kliknij jeszcze raz, jeśli pasuje.', {ile: wycena.koszt}))
}

/** Jedna zapłata, a w statystykach osobno budynek i osobno materiały z dostawą */
function zaplac(g: Game, p: Player, budynek: number, materialy: number): void {
  // Razem, bo inaczej budynek byłby zapłacony, a na dostawę by zabrakło
  const brak = Math.round(budynek) + Math.round(materialy) - p.money
  if (brak > 0) refuse(msg('Brakuje {ile:zl}', {ile: brak}))
  g.charge(p, budynek, 'budowa')
  if (materialy) g.charge(p, materialy, 'dostawy')
}

// --- Miejscowość ---

/** Przyłącza działki do miejscowości razem z tym, co już na nich stało */
export function annex(g: Game, town: Town, fresh: readonly number[]): void {
  if (!fresh.length) return
  const w = g.world
  for (const plot of fresh) {
    w.addPlot(town, plot)
    const o = plotCorner(plot)
    g.out.chunk(chunkAt(o.x, o.y), 'dzialki', [[plot, town.id]])
    for (const b of w.buildingsOn(plot)) if (b.town === null && !pozaMiastem(buildingType(b.type))) w.joinTown(b, town)
  }
  const o = plotCorner(fresh[0]!)
  adoptStations(g, o.x, o.y, PLOT * 6)
}

// --- Czynności ---

/** Po każdej zmianie zabudowy: burmistrz, dochód, ceny i spis ziemi, dla wszystkich, których ta zmiana dotyczy */
function settled(g: Game, plots: readonly number[], town: Town | null, ...kogo: (number | null)[]): void {
  reprice(g, plots)
  if (town) {
    electMayor(g, town)
    g.world.touch('miasto', town)
    g.townsChanged.add(town)
  }
  for (const id of new Set(kogo)) {
    const one = id === null ? undefined : g.sessions.get(id)?.player
    if (one) g.tell(one, {income: Math.round(totalIncome(g, one.id)), ...landOf(g, one)})
  }
}

/** Kto stoi na placu budowy, ten przechodzi obok, zamiast zostać w ścianie */
export function clearSite(g: Game, pola: readonly Point[]): void {
  if (!pola.length) return
  const solid = new Set(pola.map(q => tileKey(q.x, q.y)))
  const [xs, ys] = [pola.map(q => q.x), pola.map(q => q.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  for (const {player: p} of g.sessions.values()) {
    if (p.riding !== null || p.auto !== null || p.statek !== null || !solid.has(tileKey(Math.floor(p.x), Math.floor(p.y)))) continue
    let best: {x: number; y: number} | null = null
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      for (let y = y0 - 1; y <= y1 + 1; y++) {
        if (solid.has(tileKey(x, y)) || g.world.blocked(x, y) || !g.canStand(x + 0.5, y + 0.5)) continue
        if (!best || distance(p.x, p.y, x + 0.5, y + 0.5) < distance(p.x, p.y, best.x, best.y)) best = {x: x + 0.5, y: y + 0.5}
      }
    }
    if (best) g.teleport(p, best.x, best.y)
  }
}

const tilesOf = (b: Building): Point[] => [
  ...cellsOf(buildingType(b.type), b.turn).map(c => ({x: b.x + c.x, y: b.y + c.y})),
  ...(stoiNaSkos(b.turn) ? przodyNa({x: b.x, y: b.y, turn: b.turn}) : [])
]

interface Zyczenia {
  turn?: number
  /** Nazwa nowej osady; przydaje się tylko domom stawianym z dala od innych */
  name?: string
  /** Koszt materiałów z ekranu: więcej nie bierzemy */
  dostawa?: number
}

/** Zaczyna budowę. Budynek stoi na mapie od razu, a działa dopiero od chwili, w której go skończą. */
export function construct(g: Game, p: Player, id: string, x: number, y: number, {turn = 0, name = '', dostawa}: Zyczenia = {}): number {
  const w = g.world
  const type = known(id)
  const price = type.price ?? refuse('Tego nie da się kupić')
  needLevel(p, type)
  needBilet(g, p, 'budynek', type)
  if (!(turn >= 0 && turn < 8)) refuse('Źle obrócone')
  needNear(p, x + type.size / 2, y + type.size / 2)
  if (type.deposit) {
    const [dx, dy] = [x + przedZlozem(type), y + przedZlozem(type)]
    w.kind(dx, dy)
    const deposit = (type.deposit === 'ropa' ? w.ropa : w.deposits).get(tileKey(dx, dy))
    if (deposit?.resource !== type.deposit || deposit.x !== dx || deposit.y !== dy) refuse('To stawia się dokładnie na złożu')
  }
  needSpace(g, type, x, y, turn, p.id)
  const pirs = type.pirs ? needPirs(g, p, type, x, y, turn) : null
  if (type.nearWater && !waterNear(type, x, y, (tx, ty) => w.kind(tx, ty)))
    refuse(
      type.river
        ? 'Musi stać nad wodą'
        : type.group === 'kurort'
          ? 'Kurort musi stać nad jeziorem albo morzem'
          : 'Musi stać nad jeziorem albo morzem'
    )
  const plots = plotsUnder({type: id, x, y, turn})
  const townOn = (plot: number): number | undefined => w.plots.get(plot)
  const joins = pozaMiastem(type) ? null : townBy(townOn, plots)
  const founded = !joins && zakladaOsade(type) ? nameForNew(g, name) : null
  odswiezCeny(g, plots)
  const land = agreed(g, p, quotePlots(w, p.id, plots))
  const host = w.players.get(hostOf(w, p.id, plots, land) ?? refuse(HALF_HERE))!
  const rails = plots.map(plot => w.parcel(plot)).filter(d => d?.owner === host.id && d.rail)
  if (host === p) needRoom(g, p, land.buy.length + rails.length)
  else if (rails.length && countPlots(g, host.id) + rails.length > plotLimit(host.level))
    refuse(msg('Tu leży tylko ziemia pod tor, a {kto} ma już komplet działek. Dom się nie zmieści.', {kto: host.name}))
  const plan = planBudowy(g, p, type, x, y, price)
  if (plan.wycena.brak) brakTowarow(plan.wycena.brak)
  needPrice(plan.wycena, dostawa)
  zaplac(g, p, price + land.cost + (pirs ? CENA_PIRSU : 0), plan.wycena.koszt)
  const budowa = zamow(g, p, plan)
  takeLand(g, p, land, false)
  // Ziemia spod torów, na której staje dom, to już zwykła działka
  for (const {rail: _, ...d} of rails.filter(d => d !== undefined)) w.setParcel(d)

  const town = joins
    ? w.towns.get(joins.town)!
    : founded === null
      ? null
      : foundTown(g, p, founded, x + Math.floor(type.size / 2), y + Math.floor(type.size / 2), plots)
  if (joins) annex(g, town!, wideningPlots(townOn, plots, joins))
  const b: Building = {
    id: w.newId(),
    type: id,
    x,
    y,
    turn,
    town: town?.id ?? null,
    owner: p.id,
    stock: {},
    staff: town && type.jobs ? 0 : 1,
    ...(type.housing && {people: 0}),
    budowa
  }
  w.addBuilding(b)
  clearSite(
    g,
    [
      ...cellsOf(type, turn)
        .filter(c => c.solid)
        .map(c => ({x: x + c.x, y: y + c.y})),
      ...(stoiNaSkos(turn) ? przodyNa({x, y, turn}) : [])
    ]
  )
  sweepOzdoby(g, tilesOf(b))
  g.out.chunk(chunkAt(x, y), 'budynek', g.buildingInfo(b))
  if (pirs) postawPirs(g, p, pirs)
  settled(g, plots, town, p.id, host.id)
  for (const stat of licznikiOf(type)) g.bump(p, stat)
  return b.id
}

const licznikiOf = (type: BuildingType): Stat[] => [
  'budynki',
  ...(type.group === 'kurort' ? (['kurorty'] as const) : []),
  ...(type.group === 'cud' ? (['cuda'] as const) : []),
  ...(type.group === 'wiezowiec' ? (['wiezowce'] as const) : [])
]

/** Cel „postaw” zalicza się od pierwszej łopaty, więc przerwana budowa musi zniknąć z licznika, bo inaczej nabijałaby go za darmo */
function odlicz(g: Game, p: Player, type: BuildingType): void {
  for (const stat of licznikiOf(type)) p.stats[stat] = Math.max(0, (p.stats[stat] ?? 0) - 1)
  g.tell(p, {stats: p.stats as Record<string, number>})
  g.world.touch('gracz', p)
}

/** Dom jest gotowy: kto się nie zmieścił, szuka mieszkania gdzie indziej, a okolica zaczyna go liczyć. Woła to `sim/budowy.ts`. */
export function poOtwarciu(g: Game, b: Building, wyprowadzka: number): void {
  const town = g.world.towns.get(b.town ?? -1) ?? null
  evict(g, town, wyprowadzka)
  settled(g, plotsUnder(b), town, b.owner)
  stirStops(g, b.x, b.y)
}

/** Wyprowadza lokatorów; kto może, znajduje w miejscowości inne mieszkanie */
function evict(g: Game, town: Town | null, people: number): void {
  if (!town || !people) return
  town.population = Math.max(0, town.population - people)
  moveIn(g, town, people)
}

/** Przerywa przebudowę: stary budynek działał cały czas, więc zostaje, jakby nic się nie stało */
function przerwijPrzebudowe(g: Game, p: Player, b: Building): void {
  const [from, to, zwrot] = [czynny(b), buildingType(b.type), zwrotZa(b)]
  oddajMaterialy(g, b)
  g.world.przemien(b, () => {
    b.type = from.id
    delete b.budowa
  })
  g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  zwroc(g, p, b.owner, zwrot)
  const owner = g.world.players.get(b.owner ?? -1)
  if (owner) odlicz(g, owner, to)
}

/** Nieskończona budowa oddaje całą cenę i materiały, a gotowy budynek połowę wartości */
export function demolish(g: Game, p: Player, id: number): undefined {
  const b = razeable(g, p, id)
  const type = buildingType(b.type)
  needNear(p, b.x + type.size / 2, b.y + type.size / 2)
  if (b.budowa?.z !== undefined) {
    przerwijPrzebudowe(g, p, b)
    return
  }
  const zwrot = zwrotZa(b)
  if (zajetyPlac(g, b)) refuse('Na placu stoi autobus: najpierw go stąd wyprowadź')
  const plots = plotsUnder(b)
  const town = g.world.towns.get(b.town ?? -1) ?? null
  const pirsy = pirsyPrzy(g, b).filter(s => s.owner === b.owner)
  zwolnij(g, b)
  zdejmijPirsy(g, p, pirsy, b.budowa !== undefined)
  g.world.removeBuilding(b)
  ocalStan(g, b)
  sweepOzdoby(g, tilesOf(b))
  evict(g, town, b.people ?? 0)
  g.out.chunk(chunkAt(b.x, b.y), 'bez-budynku', b.id)
  if (b.budowa) {
    oddajMaterialy(g, b)
    const owner = g.world.players.get(b.owner ?? -1)
    if (owner) odlicz(g, owner, type)
  }
  zwroc(g, p, b.owner, zwrot)
  settled(g, plots, town, p.id, b.owner)
  stirStops(g, b.x, b.y)
  if (town) dissolve(g, town)
}

/** Czy po przebudowie ściany staną dokładnie tam, gdzie stały */
const sameShape = (a: BuildingType, b: BuildingType, turn = 0): boolean => {
  const [one, two] = [cellsOf(a, turn), cellsOf(b, turn)]
  return (
    a.size === b.size &&
    (!stoiNaSkos(turn) || umieNaSkos(b)) &&
    one.length === two.length &&
    one.every((c, i) => c.x === two[i]!.x && c.y === two[i]!.y && c.solid === two[i]!.solid)
  )
}

/** Na co da się przebudować: ten sam obrys, a dopłaca się tylko różnicę. Póki trwa jedna budowa, następnej się nie zaczyna. */
export const upgradesOf = (b: Building): {to: string; price: number}[] =>
  b.budowa
    ? []
    : (buildingType(b.type).into ?? []).flatMap(to => {
        const next = BUILDINGS.get(to)
        if (!next || next.price === null || !sameShape(buildingType(b.type), next, b.turn)) return []
        return [{to, price: cenaPrzebudowy(buildingType(b.type), next)}]
      })

/** Zaczyna przebudowę. Do jej końca nikt się nie wyprowadza, a budynek działa po staremu. */
function upgrade(g: Game, p: Player, id: number, to: string, dostawa: number | undefined): void {
  const b = ownBuilding(g, p, id)
  const type = known(to)
  needNear(p, b.x + type.size / 2, b.y + type.size / 2)
  if (b.budowa) refuse('Tu już trwa budowa. Poczekaj, aż skończą.')
  const {price} = upgradesOf(b).find(u => u.to === to) ?? refuse('Tego nie da się tak przebudować')
  needLevel(p, type)
  needBilet(g, p, 'budynek', type)
  const plan = planBudowy(g, p, type, b.x, b.y, price, buildingType(b.type))
  if (plan.wycena.brak) brakTowarow(plan.wycena.brak)
  needPrice(plan.wycena, dostawa)
  zaplac(g, p, price, plan.wycena.koszt)
  const budowa = zamow(g, p, plan)
  g.world.przemien(b, () => {
    b.budowa = {...budowa, z: b.type}
    b.type = to
  })
  g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  for (const stat of licznikiOf(type)) g.bump(p, stat)
}

/** Skąd przyjadą materiały, za ile i na kiedy, a czego brakuje, zanim ktoś kliknie; `id` przy przebudowie */
function wycen(g: Game, p: Player, id: string, x: number, y: number, budynek: number | undefined): WycenaBudowy {
  const type = known(id)
  if (budynek === undefined) return planBudowy(g, p, type, x, y, type.price ?? 0).wycena
  const b = ownBuilding(g, p, budynek)
  const from = buildingType(b.type)
  return planBudowy(g, p, type, b.x, b.y, cenaPrzebudowy(from, type), from).wycena
}

function setMargin(g: Game, p: Player, id: number, margin: number): void {
  const b = ownBuilding(g, p, id)
  if (!(margin >= 0 && margin <= MAX_MARGIN)) refuse(msg('Prowizja może mieć najwyżej {ile}%', {ile: MAX_MARGIN * 100}))
  b.margin = Math.round(margin * 100) / 100
  g.world.touch('budynek', b)
}

/** Czy właściciel dolicza tu coś do cen */
const hasMargin = (type: BuildingType): boolean => type.group === 'sklep' || type.group === 'paliwo' || type.shelf === 'motoryzacja'

export function details(g: Game, id: number, p?: Player): BuildingDetails {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  // Przebudowywany dom przedstawia się jeszcze po staremu, a plac budowy tym, co na nim stanie
  const type = gotowy(b) ? czynny(b) : buildingType(b.type)
  const around = aroundOf(g, b)
  const klopot = klopotZakladu(g, b)
  const stacja = gotowy(b) ? stacjaOf(g, b) : undefined
  return {
    id,
    type: type.id,
    owner: b.owner,
    ownerName: b.owner === null ? '' : g.nameOf(b.owner),
    ownerCountry: g.countryOf(b.owner),
    people: !gotowy(b) ? 0 : type.housing ? (b.people ?? 0) : Math.round((type.jobs ?? 0) * b.staff),
    room: type.housing ?? type.jobs ?? 0,
    income: Math.round(incomeOf(g, b) * 10) / 10,
    margin: hasMargin(type) ? (b.margin ?? startMargin(type)) : null,
    upgrades: upgradesOf(b).map(u => ({...u, ...(p && p.id === b.owner && {wycena: wycen(g, p, u.to, b.x, b.y, id)})})),
    around,
    appeal: appealOf(around),
    ...(klopot && {klopot}),
    ...(stacja && {stacja: {jest: Math.floor(zasob(g, b)), miejsce: stacja.miejsce, stanowisk: stacja.stanowiska.length}})
  }
}

/** Stawianie, burzenie i przebudowa budynków, prowizje i panel budynku */
export const doBuildings: Doer = (g, p, a) => {
  switch (a.t) {
    case 'budynek': {
      const at = tile(a.x, a.y)
      const wish = {
        name: text(a.name),
        ...(a.turn !== undefined && {turn: int(a.turn)}),
        ...(a.dostawa !== undefined && {dostawa: Number(a.dostawa)})
      }
      return {ok: true, id: construct(g, p, text(a.type), at.x, at.y, wish)}
    }
    case 'wycena-budowy': {
      const at = tile(a.x, a.y)
      return {ok: true, wycena: wycen(g, p, text(a.type), at.x, at.y, a.id === undefined ? undefined : int(a.id))}
    }
    case 'zburz-budynek':
      demolish(g, p, int(a.id))
      return {ok: true}
    case 'ulepsz-budynek':
      upgrade(g, p, int(a.id), text(a.to), a.dostawa === undefined ? undefined : Number(a.dostawa))
      return {ok: true}
    case 'marza':
      setMargin(g, p, int(a.id), Number(a.margin))
      return {ok: true}
    case 'budynek-info':
      return {ok: true, building: details(g, int(a.id), p)}
    default:
      return undefined
  }
}
