import {autoType} from '../../shared/catalog/auta.ts'
import {gotowy} from '../../shared/budowy.ts'
import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {ITEMS, SHELVES} from '../../shared/catalog/rzeczy.ts'
import type {GearId} from '../../shared/characters.ts'
import {chunkAt, distance, toChunk} from '../../shared/geo.ts'
import {carsAt, farFrom, gearsAt, isSalon, marginFor, marketDay, TRADE_REACH, TRIAL_MS, TRIAL_REACH} from '../../shared/jazda.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {windOf} from '../../shared/miasta.ts'
import {PAINTS, SERVICES, VERDICTS} from '../../shared/serwis.ts'
import {NA_MAPIE, RODZAJE_SKLEPOW, type RodzajSklepu, rodzajeSklepu, type SklepyObok} from '../../shared/sklepy-obok.ts'
import {VILLAGE_CELL} from '../../shared/worldgen.ts'
import {type Game, refuse} from '../game.ts'
import {dropAuto, getIn, parkingNear, showAuto} from '../sim/auta.ts'
import type {Auto, Building, Player} from '../types.ts'
import {haul, needSellable} from './auta.ts'
import {fits, mount, tryMount} from './fun.ts'
import {raceOf} from './race.ts'
import {payOwner} from './sklepy.ts'
import {type Doer, int, needGotowy, text} from './wejscie.ts'

/** Salon albo warsztat, przy którym gracz stoi */
export function atSalon(g: Game, p: Player, id: number): {b: Building; type: BuildingType} {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego salonu')
  const type = buildingType(b.type)
  if (farFrom(type, b, p.x, p.y) > 5) refuse('Podejdź do salonu')
  needGotowy(b)
  return {b, type}
}

/** Zapłata z prowizją właściciela. Gdy stare auto w rozliczeniu jest warte więcej, salon oddaje różnicę. */
export function settle(g: Game, p: Player, b: Building, price: number, credit = 0): void {
  const cut = Math.round(price * marginFor(b, p.id))
  const due = price + cut - credit
  if (due >= 0) g.charge(p, due, 'pojazdy')
  else g.earn(p, -due, 'pojazdy')
  payOwner(g, b, p, cut)
}

// --- Jazda próbna ---

interface Trial {
  until: number
  /** Skąd się ruszyło i dokąd się wraca */
  x: number
  y: number
  auto: Auto | null
  gear: GearId | null
  /** Na czym jechało się wcześniej */
  before: GearId | null
}

const all = new WeakMap<Game, Map<Player, Trial>>()
const trialsOf = (g: Game): Map<Player, Trial> => {
  let map = all.get(g)
  if (!map) all.set(g, (map = new Map()))
  return map
}

function tryOut(g: Game, p: Player, shop: number, what: string, color: string): void {
  const {b} = atSalon(g, p, shop)
  const gear = what.startsWith('gear:') ? (what.slice(5) as GearId) : null
  const car = gear ? undefined : carsAt(b.type, marketDay(b.id, g.time)).find(a => a.id === what)
  if (gear ? !gearsAt(b.type).includes(gear) : !car) refuse('Tego tu nie sprzedają')
  if (trialsOf(g).has(p)) refuse('Jedna próba naraz')
  if (p.riding !== null || p.auto !== null || p.statek !== null) refuse('Najpierw trzeba wysiąść')
  if (p.wanted) refuse('Najpierw załatw sprawę z policją')
  if (raceOf(g, p)) refuse('Najpierw dokończ wyścig')
  if (g.casts.has(p.id)) refuse('Najpierw zwiń wędkę')
  if (g.canSwim(p.x, p.y)) refuse('Najpierw na brzeg')
  if (gear && p.gears.includes(gear)) refuse('To już masz')
  if (gear && !fits(g, p, gear)) refuse('Bez śniegu to tylko ławka')
  const spot = car && (parkingNear(g, p.x, p.y, car.id) ?? refuse('Nie ma gdzie postawić auta'))
  if (!g.ready(p, 'probna', 4000)) refuse('Sprzedawca szuka kluczyków')

  const trial: Trial = {until: g.time + TRIAL_MS, x: p.x, y: p.y, auto: null, gear, before: p.gear}
  trialsOf(g).set(p, trial)
  if (gear) {
    p.gear = gear
    g.tell(p, {gear})
    g.showPlayer(p)
  } else if (car && spot) {
    const auto: Auto = {
      id: g.world.newId(),
      type: car.id,
      color: car.colors.includes(color) ? color : car.colors[0]!,
      plate: 'PR OBA',
      // Niczyje, więc nie trafia do bazy, nie da się go ukraść ani sprzedać
      owner: 0,
      ...spot,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    trial.auto = auto
    g.world.addAuto(auto)
    getIn(g, p, auto)
  }
  g.tell(p, {trial: {until: trial.until, x: trial.x, y: trial.y}})
}

/** Koniec próby. `back` stawia gracza z powrotem pod salonem, z którego wyjechał. */
function giveBack(g: Game, p: Player, t: Trial, back: boolean): void {
  trialsOf(g).delete(p)
  if (t.auto && g.world.autos.has(t.auto.id)) dropAuto(g, t.auto)
  if (t.gear && p.gear === t.gear && !p.gears.includes(t.gear)) {
    mount(g, p, null)
    // Na wyścigu, w pociągu i w wodzie swojego pojazdu się nie dosiądzie
    if (t.before) tryMount(g, p, t.before)
  }
  g.tell(p, {trial: null})
  if (back) g.teleport(p, t.x, t.y)
}

/** Kilka razy na sekundę: minuta minęła, salon został daleko albo ktoś po prostu wysiadł */
export function stepTrials(g: Game): void {
  for (const [p, t] of trialsOf(g)) {
    const on = t.auto ? p.auto === t.auto.id : p.gear === t.gear && p.riding === null && p.auto === null && p.statek === null
    // Na wyścig jedzie się własną hulajnogą, bo koniec próby odstawiłby zawodnika pod salon
    if (!on || raceOf(g, p) || (t.gear && p.gears.includes(t.gear))) {
      giveBack(g, p, t, false)
      continue
    }
    const far = distance(p.x, p.y, t.x, t.y) > TRIAL_REACH
    if (!far && t.until > g.time) continue
    giveBack(g, p, t, true)
    g.toast(p, far ? 'Dalej nie wolno. Sprzedawca ma lornetkę.' : 'Koniec próby. Sprzedawca już głaszcze maskę.')
  }
}

/** Kto wychodzi z gry w trakcie próby, ten nie zabiera pojazdu do domu */
export function leaveTrial(g: Game, p: Player): void {
  const t = trialsOf(g).get(p)
  if (t) giveBack(g, p, t, true)
}

// --- Usługi ---

function serve(g: Game, p: Player, shop: number, id: number, color: string): void {
  const {b, type} = atSalon(g, p, shop)
  const service = Object.hasOwn(SERVICES, b.type) ? SERVICES[b.type]! : refuse('Tu nie naprawiają aut')
  const a = needSellable(g, p, id)
  const model = autoType(a.type)
  const price = service.price(model)
  if (service.brings) {
    if (!g.ready(p, 'laweta', 5000)) refuse('Laweta dopiero zawraca')
    haul(g, a, b, () => settle(g, p, b, price))
    return
  }
  if (farFrom(type, b, a.x, a.y) > TRADE_REACH) refuse('Auto musi stać obok')
  if (service.paints) {
    if (!PAINTS.includes(color)) refuse('Takiej farby nie ma')
    if (a.color === color) refuse('Ten kolor już ma')
  }
  settle(g, p, b, price)
  if (service.paints) {
    a.color = color
    g.world.touch('auto', a)
    showAuto(g, a)
  } else if (b.type === 'skp') g.toast(p, VERDICTS[Math.floor(g.random() * VERDICTS.length)]!, 'dobrze')
  g.out.chunk(chunkAt(a.x, a.y), 'efekt', {t: 'uzyto', player: p.id, item: b.type === 'myjnia' ? 'banki' : 'konfetti', x: a.x, y: a.y})
}

// --- Najbliższy salon ---

const SHOPS_REACH = 900

/** Czy kupi się tu to, czego ktoś szuka: auto, `gear:` albo po prostu budynek tego rodzaju */
function offers(g: Game, b: Building, what: string | undefined): boolean {
  if (!gotowy(b)) return false
  if (what === undefined) return isSalon(buildingType(b.type))
  if (what === b.type) return true
  if (what.startsWith('gear:')) return gearsAt(b.type).includes(what.slice(5) as GearId)
  if (ITEMS.has(what)) return SHELVES[b.type]?.includes(what) ?? false
  return carsAt(b.type, marketDay(b.id, g.time)).some(a => a.id === what)
}

/** Sąsiednia wieś powstaje dopiero, gdy ktoś ją zobaczy, a komis w niej stoi od zawsze */
function foundVillages(g: Game, p: Player): void {
  const r = VILLAGE_CELL * 1.6
  for (const v of g.world.gen.villagesIn(p.x - r, p.y - r, p.x + r, p.y + r)) g.world.chunk(toChunk(v.x), toChunk(v.y))
}

const placeOf = (b: Building): PlaceInfo => {
  const {size} = buildingType(b.type)
  return {id: b.id, type: b.type, x: b.x + size / 2, y: b.y + size / 2}
}

/** Znane sklepy z adresem, a o bliższych nieodkrytych tylko strona świata: dokładne miejsce trzeba znaleźć samemu */
export function shopsNear(g: Game, p: Player): SklepyObok[] {
  const {explored} = g.sessions.get(p.id)!
  foundVillages(g, p)
  const known = new Map(RODZAJE_SKLEPOW.map(co => [co, [] as {b: Building; far: number}[]]))
  const hidden = new Map<RodzajSklepu, {b: Building; far: number}>()
  for (const id of g.world.buildingGrid.near(p.x, p.y, SHOPS_REACH)) {
    const b = g.world.buildings.get(id)!
    const kinds = rodzajeSklepu(buildingType(b.type))
    if (!kinds.length || !gotowy(b)) continue
    const one = {b, far: distance(b.x, b.y, p.x, p.y)}
    const seen = explored.has(chunkAt(b.x, b.y))
    for (const co of kinds) {
      if (seen) known.get(co)!.push(one)
      else if (one.far < (hidden.get(co)?.far ?? Infinity)) hidden.set(co, one)
    }
  }
  return RODZAJE_SKLEPOW.map(co => {
    const list = known.get(co)!.sort((a, b) => a.far - b.far)
    const h = hidden.get(co)
    return {
      co,
      znane: list.slice(0, NA_MAPIE).map(one => placeOf(one.b)),
      ...(h && h.far < (list[0]?.far ?? Infinity) && {wiatr: windOf(h.b.x - p.x, h.b.y - p.y)})
    }
  })
}

export function nearestSalon(g: Game, p: Player, what: string | undefined): PlaceInfo {
  const w = g.world
  let best: PlaceInfo | null = null
  for (const reach of [60, 200, 900]) {
    if (reach === 200) foundVillages(g, p)
    let near = Infinity
    for (const id of w.buildingGrid.near(p.x, p.y, reach)) {
      const b = w.buildings.get(id)!
      const far = distance(b.x, b.y, p.x, p.y)
      if (far >= near || !offers(g, b, what)) continue
      near = far
      best = placeOf(b)
    }
    // Coś spoza przejrzanego kwadratu może być bliżej tylko wtedy, gdy znaleziony leży dalej niż on sięga
    if (best && near <= reach) break
  }
  return best ?? refuse('W okolicy nikt tego nie sprzedaje. Możesz postawić własny salon.')
}

/** Jazda próbna, warsztat z myjnią i droga do najbliższego salonu */
export const doSalony: Doer = (g, p, a) => {
  switch (a.t) {
    case 'probna':
      tryOut(g, p, int(a.shop), text(a.what), a.color === undefined ? '' : text(a.color))
      return {ok: true}
    case 'serwis':
      serve(g, p, int(a.shop), int(a.auto), a.color === undefined ? '' : text(a.color))
      return {ok: true}
    case 'najblizszy-salon':
      if (!g.ready(p, 'salon', 400)) return refuse('Chwila, mapa się rozkłada')
      return {ok: true, place: nearestSalon(g, p, a.what === undefined ? undefined : text(a.what))}
    case 'sklepy-obok':
      if (!g.ready(p, 'sklepy-obok', 2000)) return refuse('Chwila, mapa się rozkłada')
      return {ok: true, sklepy: shopsNear(g, p)}
    default:
      return undefined
  }
}
