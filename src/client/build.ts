import {
  BUILD_RANGE,
  COW_COST,
  FOUND_COST,
  FOUND_SPACING,
  REACH,
  REFUND,
  STATION_SPACING,
  STATION_TOWN_REACH,
  stationCost,
  trackLimits
} from '../shared/balance.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {type Dir, dirsOf, dirTo, DX, DY, type Point, tileKey, tileOf, turn} from '../shared/geo.ts'
import {say, tr} from '../shared/i18n/tlumacz.ts'
import type {Action, StationInfo} from '../shared/protocol.ts'
import {cellsOf} from '../shared/obrys.ts'
import {snap} from '../shared/ozdoby.ts'
import {checkTrack, type Layer, MAX_TILES, planTrack, straightAxis, TRACK_ERRORS, WIRE_COST} from '../shared/rail.ts'
import {isBuildable, isWater, Terrain} from '../shared/worldgen.ts'
import {buildingShape, propShape, stationShape} from './render/models/index.ts'
import type {Draft} from './render/overlay.ts'
import {levelOf} from './render/tracks.ts'
import {plotAt, quoteLand, quotePlots} from '../shared/ziemia.ts'
import {razeBridge, razeRoad, wantBridge} from './plany/drogi.ts'
import {PLANNERS} from './plany/index.ts'
import {signalOn, turnSignal} from './plany/kolej.ts'
import {razeOzdoba} from './plany/ozdoby.ts'
import {EMPTY, type Idea, noRoom, notForSale, type PlanContext, type Planner} from './plany/plan.ts'
import {razeWezel} from './plany/wezly.ts'
import {firstPlot} from './plany/ziemia.ts'
import {act, type BuildPlan, type BuildTool, facing, openPanel, roboty, toast, ui, useTool} from './state.ts'
import {ile, zl} from './ui/slowa.ts'
import {world} from './world.ts'

const same = (a: Point | null, b: Point | null): boolean => a === b || (!!a && !!b && a.x === b.x && a.y === b.y)
const maskOf = (layer: Layer, p: Point): number => (layer === 'rail' ? world.rail(p.x, p.y) : world.tram(p.x, p.y))

/** Najkrótsza droga po torach, które już leżą */
function alongTrack(layer: Layer, from: Point, to: Point): Point[] | null {
  const back = new Map<number, number>([[tileKey(from.x, from.y), -1]])
  const queue = [from]
  for (let i = 0; i < queue.length && i < 6000; i++) {
    const p = queue[i]!
    if (same(p, to)) {
      const out: Point[] = []
      for (let k = tileKey(p.x, p.y); k >= 0; k = back.get(k)!) out.push(tileOf(k))
      return out.reverse()
    }
    for (const d of dirsOf(maskOf(layer, p))) {
      const n = {x: p.x + DX[d], y: p.y + DY[d]}
      const key = tileKey(n.x, n.y)
      if (back.has(key)) continue
      back.set(key, tileKey(p.x, p.y))
      queue.push(n)
    }
  }
  return null
}

/** Najbliższe pole z torem: na telefonie trudno trafić palcem w jedno pole */
function snapToTrack(layer: Layer, at: Point, reach: number, fits: (p: Point) => boolean = () => true): Point | null {
  let best: Point | null = null
  let near = Infinity
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      const p = {x: at.x + dx, y: at.y + dy}
      const far = Math.hypot(dx, dy)
      if (far > reach + 0.5 || far >= near || !maskOf(layer, p) || !fits(p)) continue
      near = far
      best = p
    }
  }
  return best
}

/** Po tych czynnościach serwer pamięta, jak było przedtem */
const DROGOWE: ReadonlySet<Action['t']> = new Set(['droga', 'zburz-droge', 'wezel', 'zburz-wezel'])

/** Narzędzia budowlane: co pokazać pod wskaźnikiem i co wysłać po kliknięciu. Ostatnie słowo i tak ma serwer. */
export class Build {
  #tool: BuildTool | null = null
  #start: Point | null = null
  #hover: Point | null = null
  /** Dokładniejsze miejsce dla rzeczy mniejszych niż pole */
  #spot: Point | null = null
  /** Pole przed chwilą zabudowane: dopóki wskaźnik z niego nie zejdzie, nie ma co krzyczeć, że coś tu stoi */
  #built: Point | null = null
  #exact = {x: 0, y: 0}
  #idea: Idea | null = null
  #dirty = true
  #busy = false
  #turn = 0
  /** Gdzie stoi gracz, do sprawdzania zasięgu */
  readonly self: {x: number; y: number}
  readonly #done: (action: Action) => void

  constructor(self: {x: number; y: number}, done: (action: Action) => void) {
    this.self = self
    this.#done = done
    for (const name of [
      'tiles',
      'building',
      'building-gone',
      'station',
      'station-gone',
      'plots',
      'parcels',
      'chunk',
      'signal-gone',
      'ozdoba',
      'ozdoba-gone'
    ] as const)
      world.on(name, () => (this.#dirty = true))
    // Semafory zmieniają światła bez przerwy, a podglądu obchodzi to tylko wtedy, gdy trzyma się właśnie je
    world.on('signal', () => (this.#dirty ||= this.#tool?.kind === 'semafor' || this.#tool?.kind === 'burz'))
  }

  get active(): boolean {
    return this.#tool !== null
  }

  get started(): boolean {
    return this.#start !== null
  }

  get draft(): Draft | null {
    return this.#idea?.draft ?? null
  }

  /** Czy następne potwierdzenie coś zbuduje */
  get ready(): boolean {
    return !this.#busy && (this.#idea?.actions != null || this.#idea?.open !== undefined)
  }

  /** Podpis głównego przycisku */
  get offer(): string {
    if (this.#idea?.label) return this.#idea.label
    const cost = this.#idea?.plan.cost
    const verb =
      this.#tool?.kind === 'burz'
        ? tr('Zburz')
        : this.#tool?.kind === 'krowa'
          ? tr('Postaw krowę')
          : this.#tool?.kind === 'miasto'
            ? tr('Tutaj')
            : this.#tool?.kind === 'dzialka'
              ? tr('Kup')
              : this.#tool?.kind === 'semafor' || this.#tool?.kind === 'ozdoba'
                ? tr('Postaw')
                : tr('Buduj')
    return cost ? `${verb} · ${zl(cost)}` : verb
  }

  hover(x: number, y: number): void {
    const p = {x: Math.floor(x), y: Math.floor(y)}
    this.#exact = {x, y}
    const kind = this.#tool?.kind
    const spot = kind === 'ozdoba' || kind === 'burz' ? {x: snap(x), y: snap(y)} : p
    if (same(spot, this.#spot)) return
    this.#spot = spot
    this.#hover = p
    this.#built = null
    this.#dirty = true
  }

  /** Obraca to, co w ręku: semafor w drugą stronę, budynek o ćwierć obrotu, a most między brzegami, do których sięga */
  turn(): void {
    const {tool} = ui
    if (tool?.kind === 'semafor') turnSignal(this.#hover)
    else if (tool?.kind === 'budynek') tool.turn = (facing.turn + 1) % 4
    else if (tool?.kind === 'ozdoba') facing.turn = (facing.turn + 1) % 8
    else if (tool?.kind === 'wezel') facing.turn = (facing.turn + 1) % 4
    else if (tool?.kind === 'most') {
      const lies = (): string => JSON.stringify(this.#idea?.draft.ghost ?? null)
      this.update()
      const before = lies()
      facing.turn++
      this.update()
      if (this.#idea?.draft.ghost && lies() === before) toast(tr('Ten most pasuje tu tylko w jedną stronę'))
    }
    this.#dirty = true
  }

  /** Czy kliknięcie w to samo miejsce ma być potwierdzeniem */
  isHover(x: number, y: number): boolean {
    if (this.#tool?.kind === 'ozdoba') return Math.hypot(x - this.#exact.x, y - this.#exact.y) <= 0.45
    return this.#hover !== null && Math.hypot(Math.floor(x) - this.#hover.x, Math.floor(y) - this.#hover.y) <= 1
  }

  /** Zaczyna trasę tu, gdzie wskaźnik; false, gdy to narzędzie nie ma początku i końca */
  begin(): boolean {
    this.update()
    const t = this.#tool
    if (!t || !this.#hover || this.#start) return false
    const trasa = t.kind === 'tor' || t.kind === 'droga' || t.kind === 'trakcja' || (t.kind === 'wezel' && t.type === 'estakada')
    if (!trasa && t.kind !== 'burz') return false
    if (t.kind === 'burz' && world.spis.ziemia(this.#hover.x, this.#hover.y)) return false
    if (t.kind === 'burz' && !this.#trackUnder(this.#hover) && !world.road(this.#hover.x, this.#hover.y)) return false
    if (t.kind === 'burz' && (signalOn(this.#hover) || razeOzdoba(this.#exact))) return false
    if (this.#idea?.plan.error) return false
    this.#start = this.#snap(this.#hover)
    this.#dirty = true
    return true
  }

  /** Cofa o krok: najpierw początek trasy, potem narzędzie. True, gdy było co cofać. */
  cancel(): boolean {
    if (this.#start) {
      this.#start = null
      this.#dirty = true
      return true
    }
    if (!ui.tool) return false
    ui.tool = null
    return true
  }

  async confirm(): Promise<void> {
    this.update()
    const idea = this.#idea
    if (!idea || this.#busy) return
    if (idea.open) {
      idea.open()
      return
    }
    if (!idea.actions) return
    this.#busy = true
    let ok = true
    for (const action of idea.actions) {
      const result = await act(action)
      if (!result) {
        ok = false
        break
      }
      this.#done(action)
      if (DROGOWE.has(action.t)) roboty.cofnij = true
    }
    this.#busy = false
    this.#dirty = true
    if (!ok) return
    this.#start = idea.next ?? null
    const t = this.#tool
    // Domy stawia się seriami, a na drugi cud i tak zabraknie materiałów
    if (t?.kind === 'krowa' || (t?.kind === 'budynek' && buildingType(t.type).materials)) ui.tool = null
    else if (t?.kind === 'budynek' || t?.kind === 'ozdoba' || t?.kind === 'wezel') this.#built = this.#hover
    // Most powstaje w połowie układania drogi albo toru, więc potem wraca to, co było w ręku
    if (this.#tool?.kind === 'most') useTool(this.#tool.back ?? null)
  }

  /** Cofa ostatnią robotę drogową, a trasę zaczyna od nowa */
  async undo(): Promise<void> {
    if (!roboty.cofnij || this.#busy) return
    this.#busy = true
    if (await act({t: 'cofnij-droge'})) this.#done({t: 'cofnij-droge'})
    roboty.cofnij = this.#busy = false
    this.#start = this.#built = null
    this.#dirty = true
  }

  update(): void {
    if (ui.tool !== this.#tool) {
      this.#tool = ui.tool
      this.#start = this.#built = null
      if (this.#tool?.kind === 'dzialka' && !(this.#hover && this.#near(this.#hover))) this.#hover = firstPlot(this.self)
      facing.turn = 0
      this.#dirty = true
    }
    if (facing.turn !== this.#turn) {
      this.#turn = facing.turn
      this.#dirty = true
    }
    if (!this.#dirty) return
    this.#dirty = false
    const idea = this.#tool && this.#hover && !this.#built ? this.#think(this.#tool, this.#hover) : null
    if (idea && !idea.plan.error && idea.actions && (idea.plan.cost ?? 0) > (ui.me?.money ?? 0)) {
      idea.plan.error = tr('Brakuje {ile:zl}', {ile: idea.plan.cost! - ui.me!.money})
      idea.actions = null
      if (idea.draft.path) idea.draft.path.bad = true
      if (idea.draft.ghost) idea.draft.ghost.bad = true
    }
    if (idea && !idea.draft.text) {
      const at = idea.next ?? this.#hover!
      const text = idea.plan.error ? this.#reason(idea.plan.error) : idea.plan.cost ? zl(idea.plan.cost) : null
      if (text) idea.draft.text = {x: at.x, y: at.y, text, bad: idea.plan.error !== null}
    }
    this.#idea = idea
    ui.plan = idea?.plan ?? (this.#tool ? {...EMPTY, started: this.#start !== null} : null)
  }

  /** Pieniądze zmieniają się same, więc wycena musi się o tym dowiedzieć */
  refresh(): void {
    this.#dirty = true
  }

  #reason(error: string): string {
    return error in TRACK_ERRORS ? say(TRACK_ERRORS[error as keyof typeof TRACK_ERRORS]) : error
  }

  #snap(p: Point): Point {
    const t = this.#tool
    if (t?.kind === 'tor') return maskOf(t.layer, p) ? p : (snapToTrack(t.layer, p, 1) ?? p)
    if (t?.kind === 'trakcja') return snapToTrack('rail', p, 2) ?? p
    return p
  }

  #trackUnder(p: Point): Layer | null {
    return world.rail(p.x, p.y) ? 'rail' : world.tram(p.x, p.y) ? 'tram' : null
  }

  #near(p: Point, range = BUILD_RANGE): boolean {
    return Math.hypot(p.x + 0.5 - this.self.x, p.y + 0.5 - this.self.y) <= range
  }

  #think(tool: BuildTool, hover: Point): Idea {
    const plan = PLANNERS[tool.kind] as Planner<BuildTool['kind']> | undefined
    if (plan) {
      const context: PlanContext = {
        start: this.#start,
        hover,
        exact: this.#exact,
        near: (p, range) => this.#near(p, range),
        fail: (draft, error, more) => this.#fail(draft, error, more)
      }
      return plan(tool, context)
    }
    switch (tool.kind) {
      case 'tor':
        return this.#track(tool.layer, this.#snap(hover))
      case 'trakcja':
        return this.#wire(this.#snap(hover))
      case 'burz':
        return this.#raze(hover)
      case 'stacja':
        return this.#station(tool.layer, hover)

      case 'miasto':
        return this.#town(hover)
      case 'krowa':
        return this.#cow(hover)
      default:
        return this.#fail({cursor: {x: hover.x, y: hover.y, size: 1, color: '#ff4b3e'}}, tr('Tego narzędzia jeszcze nie ma'))
    }
  }

  #fail(draft: Draft, error: string, more: Partial<BuildPlan> = {}): Idea {
    return {draft, plan: {...EMPTY, started: this.#start !== null, ...more, error}, actions: null}
  }

  // --- Trasy ---

  #track(layer: Layer, to: Point): Idea {
    const from = this.#start
    const limits = trackLimits(ui.me?.level ?? 1)
    const cursor = (color: string): Draft => ({cursor: {x: to.x, y: to.y, size: 1, color}})
    if (!from || same(from, to)) {
      const kind = world.kind(to.x, to.y)
      const blocked = world.blocked(to.x, to.y)
      if (!this.#near(to)) return this.#fail(cursor('#ff4b3e'), tr('Za daleko, trzeba podejść bliżej'))
      if (!from && isWater(kind) && !world.bridge(to.x, to.y))
        return wantBridge((d, e, more) => this.#fail(d, e, more), to, null, 'pociag', cursor('#ff4b3e'))
      return {
        draft: from ? {path: {tiles: [from], bad: false}} : cursor(blocked ? '#ff4b3e' : '#ffe14a'),
        plan: {...EMPTY, started: from !== null, error: blocked ? 'zajete' : null},
        actions: null
      }
    }
    const path = planTrack(world, layer, from, to, limits)
    if (!path) {
      // Bez trasy pokazujemy, co stoi na prostej drodze: gracz widzi wtedy, przez co się nie przebije
      const line = straight(from, to)
      const check = checkTrack(world, layer, line, limits)
      const wet = line.findIndex(p => isWater(world.kind(p.x, p.y)) && !world.bridge(p.x, p.y))
      if (check.error === 'potrzebny-most' && wet >= 0) {
        const [p, q] = wet ? [line[wet - 1]!, line[wet]!] : [line[0]!, line[1]!]
        const draft: Draft = {path: {tiles: line, bad: true, badAt: wet}}
        return wantBridge((d, e, more) => this.#fail(d, e, more), line[wet]!, dirTo(p.x, p.y, q.x, q.y), 'pociag', draft)
      }
      return this.#fail({path: {tiles: line, bad: true, badAt: check.at}}, check.error ?? tr('Tędy tor nie przejdzie'))
    }
    const check = checkTrack(world, layer, path, limits)
    const land = quoteLand(world, ui.me?.id ?? 0, path)
    const cost = check.cost + land.cost
    const plan: BuildPlan = {
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      length: check.added,
      bridges: check.bridges,
      tunnels: check.tunnels,
      crossings: check.crossings.length,
      error: check.error,
      started: true
    }
    const draft: Draft = {path: {tiles: path, bad: check.error !== null, badAt: check.at}}
    if (check.error) return {draft, plan, actions: null}
    if (!this.#near(to) || !this.#near(from))
      return this.#fail({path: {tiles: path, bad: true}}, tr('Za daleko, trzeba podejść bliżej'), {length: check.added})
    if (land.blocked !== null) return this.#fail({path: {tiles: path, bad: true, badAt: land.at}}, notForSale(land.blocked))
    if (path.length > MAX_TILES) return this.#fail({path: {tiles: path, bad: true}}, tr('Za długi odcinek naraz'))
    const text = check.added ? tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: check.added, cena: cost}) : tr('Połącz')
    return {
      draft: {...draft, text: {x: to.x, y: to.y, text, bad: false}},
      plan,
      actions: [{t: 'tor', layer, path: path.map(p => [p.x, p.y])}],
      next: to
    }
  }

  #wire(to: Point): Idea {
    const from = this.#start
    const cursor: Draft = {cursor: {x: to.x, y: to.y, size: 1, color: world.rail(to.x, to.y) ? '#ffe14a' : '#ff4b3e'}}
    if (!world.rail(to.x, to.y)) return this.#fail(cursor, tr('Drut wiesza się nad torem'))
    if (!from) return {draft: cursor, plan: EMPTY, actions: null}
    const path = alongTrack('rail', from, to)
    if (!path) return this.#fail(cursor, tr('Te tory się nie łączą'))
    const bare = path.filter(p => !world.wire(p.x, p.y)).slice(0, MAX_TILES)
    if (!bare.length) return this.#fail({path: {tiles: path, bad: false}}, tr('Tu drut już wisi'))
    return {
      draft: {path: {tiles: path, bad: false}},
      plan: {...EMPTY, cost: bare.length * WIRE_COST, length: bare.length, started: true},
      actions: [{t: 'trakcja', tiles: bare.map(p => [p.x, p.y])}],
      next: to
    }
  }

  #raze(hover: Point): Idea {
    const red = '#ff4b3e'
    const from = this.#start
    const layer = this.#trackUnder(from ?? hover)
    const fail: PlanContext['fail'] = (draft, error, more) => this.#fail(draft, error, more)
    if (from && !layer) return razeRoad(from, hover, fail)
    if (from && layer) {
      const path = same(from, hover) ? [from] : alongTrack(layer, from, hover)
      if (!path) return this.#fail({tiles: {at: [from, hover], color: red}}, tr('Przeciągnij po jednym torze'))
      return {
        draft: {tiles: {at: path, color: red}, text: {x: hover.x, y: hover.y, text: ile(path.length, 'pole', 'pola', 'pól'), bad: false}},
        plan: {...EMPTY, length: path.length, started: true},
        actions: [{t: 'zburz-tor', layer, tiles: path.slice(0, MAX_TILES).map(p => [p.x, p.y])}]
      }
    }
    const trinket = from ? null : razeOzdoba(this.#exact)
    if (trinket) return trinket
    const signal = signalOn(hover)
    if (signal)
      return {
        draft: {tiles: {at: [hover], color: red}, text: {x: hover.x, y: hover.y, text: tr('Semafor'), bad: false}},
        plan: EMPTY,
        actions: [{t: 'zburz-semafor', x: signal.x, y: signal.y, dir: signal.dir}]
      }
    const b = layer ? undefined : world.buildingsAt(hover.x, hover.y)[0]?.b
    if (b) {
      const type = buildingType(b.type)
      const cells = cellsOf(type, b.turn).map(c => ({x: b.x + c.x, y: b.y + c.y, solid: c.solid}))
      if (b.owner !== ui.me?.id) return this.#fail({area: {cells, color: '#ffffff'}}, tr('{co}: to nie twoje', {co: tr(type.name)}))
      const text = `${tr(type.name)} · +${zl((type.price ?? 0) * REFUND)}`
      return {
        draft: {area: {cells, color: red}, text: {x: b.x, y: b.y, text, bad: false}},
        plan: EMPTY,
        actions: [{t: 'zburz-budynek', id: b.id}]
      }
    }
    const wezel = world.spis.ziemia(hover.x, hover.y)
    if (wezel) return razeWezel(wezel, hover, fail)
    const station = stationAt(hover)
    if (station) {
      return {
        draft: {tiles: {at: [platformOf(station)], color: red}, text: {x: station.x, y: station.y, text: station.name, bad: false}},
        plan: EMPTY,
        actions: [{t: 'zburz-stacje', id: station.id}]
      }
    }
    if (layer)
      return {
        draft: {tiles: {at: [hover], color: red}},
        plan: {...EMPTY, length: 1},
        actions: [{t: 'zburz-tor', layer, tiles: [[hover.x, hover.y]]}]
      }
    if (world.road(hover.x, hover.y)) return razeRoad(hover, hover, fail)
    if (world.bridge(hover.x, hover.y)) return razeBridge(hover, fail)
    const nadGlowa = world.spis.na(hover.x, hover.y)[0]
    if (nadGlowa) return razeWezel(nadGlowa, hover, fail)
    return {draft: {cursor: {x: hover.x, y: hover.y, size: 1, color: '#ffffff'}}, plan: EMPTY, actions: null}
  }

  // --- Pojedyncze rzeczy ---

  #station(layer: Layer, hover: Point): Idea {
    const at = snapToTrack(layer, hover, 3, p => straightAxis(maskOf(layer, p)) !== null) ?? hover
    const mask = maskOf(layer, at)
    const cursor: Draft = {cursor: {x: at.x, y: at.y, size: 1, color: '#ff4b3e'}}
    if (!mask)
      return this.#fail(cursor, layer === 'rail' ? tr('Stację stawia się przy torze') : tr('Przystanek stawia się przy torze tramwajowym'))
    const axis = straightAxis(mask)
    if (axis === null) return this.#fail(cursor, 'zla-stacja')
    if (layer === 'rail' && world.road(at.x, at.y)) return this.#fail(cursor, tr('Na przejeździe stacja się nie zmieści'))
    const sides: Dir[] = [turn(axis, 2), turn(axis, -2)]
    const side = sides.find(d => {
      const x = at.x + DX[d]
      const y = at.y + DY[d]
      if (world.spis.nad(x, y) < Infinity) return false
      return isBuildable(world.kind(x, y)) && !world.blocked(x, y) && !world.rail(x, y) && !world.tram(x, y) && !world.road(x, y)
    })
    if (side === undefined) return this.#fail(cursor, tr('Obok toru nie ma miejsca na peron'))
    const ghost: Draft['ghost'] = {
      key: `stacja${layer}`,
      shape: () => stationShape(1, layer, 1),
      x: at.x + 0.5,
      y: at.y + 0.5,
      z: levelOf(at.x, at.y),
      turn: Math.atan2(DX[side], DY[side]),
      bad: false
    }
    for (const s of world.stations.values()) {
      if (s.layer === layer && Math.max(Math.abs(s.x - at.x), Math.abs(s.y - at.y)) < STATION_SPACING)
        return this.#fail({ghost: {...ghost, bad: true}}, tr('Za blisko innej stacji'))
    }
    if (!this.#near(at)) return this.#fail({ghost: {...ghost, bad: true}}, tr('Za daleko, trzeba podejść bliżej'))
    const land = quoteLand(world, ui.me?.id ?? 0, [{x: at.x + DX[side], y: at.y + DY[side]}])
    if (land.blocked !== null) return this.#fail({ghost: {...ghost, bad: true}}, notForSale(land.blocked))
    const cost = stationCost(1) + land.cost
    const town = townNear(at.x, at.y)
    return {
      draft: {ghost, text: {x: at.x, y: at.y, text: town ? `${town} · ${zl(cost)}` : tr('Nikt tu nie mieszka'), bad: !town}},
      plan: {...EMPTY, cost, land: {cost: land.cost, plots: land.buy.length}},
      actions: [{t: 'stacja', layer, x: at.x, y: at.y}]
    }
  }

  #town(at: Point): Idea {
    const cursor = {x: at.x - 2, y: at.y - 2, size: 5, color: '#ffe14a'}
    const bad = (error: string): Idea => this.#fail({cursor: {...cursor, color: '#ff4b3e'}}, error)
    for (const t of world.towns.values())
      if (Math.hypot(t.x - at.x, t.y - at.y) < FOUND_SPACING) return bad(tr('Za blisko: {miasto}', {miasto: t.name}))
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const kind = world.kind(at.x + dx, at.y + dy)
        if (!isBuildable(kind) || kind === Terrain.HILL) return bad(tr('Potrzebny jest płaski, suchy kawałek'))
        const zajete = world.blocked(at.x + dx, at.y + dy) || world.rail(at.x + dx, at.y + dy) || world.spis.na(at.x + dx, at.y + dy).length
        if (zajete) return bad(tr('Rynek potrzebuje pustego miejsca'))
      }
    }
    if (!this.#near(at, 20)) return bad(tr('Za daleko, trzeba podejść bliżej'))
    const market = new Set(Array.from({length: 25}, (_, i) => plotAt(at.x - 2 + (i % 5), at.y - 2 + Math.floor(i / 5))))
    const land = quotePlots(world, ui.me?.id ?? 0, [...market])
    const refused = land.blocked === null ? noRoom(land.buy.length) : notForSale(land.blocked)
    if (refused) return bad(refused)
    const cost = FOUND_COST + land.cost
    const missing = cost - (ui.me?.money ?? 0)
    if (missing > 0) return bad(tr('Brakuje {ile:zl}', {ile: missing}))
    return {
      draft: {cursor, ghost: {key: 'rynek', shape: () => buildingShape('dom', 3), x: at.x + 0.5, y: at.y + 0.5, turn: 0, bad: false}},
      plan: {...EMPTY, cost, land: {cost: land.cost, plots: land.buy.length}},
      actions: null,
      open: () => openPanel({kind: 'zaloz', x: at.x, y: at.y})
    }
  }

  #cow(hover: Point): Idea {
    const at = snapToTrack('rail', hover, 2) ?? hover
    const ghost: Draft['ghost'] = {key: 'krowa', shape: () => propShape('krowa', 0), x: at.x + 0.5, y: at.y + 0.5, turn: 0.6, bad: false}
    if (!world.rail(at.x, at.y)) return this.#fail({ghost: {...ghost, bad: true}}, tr('Krowa woli stać na torach'))
    if (!this.#near(at, REACH + 4)) return this.#fail({ghost: {...ghost, bad: true}}, tr('Krowę trzeba przyprowadzić osobiście'))
    return {draft: {ghost}, plan: {...EMPTY, cost: COW_COST}, actions: [{t: 'krowa', x: at.x, y: at.y}]}
  }
}

/** Łamana bez ominięć, tylko do pokazania, gdzie jest przeszkoda */
function straight(from: Point, to: Point): Point[] {
  const out = [from]
  let {x, y} = from
  while ((x !== to.x || y !== to.y) && out.length < 300) {
    x += Math.sign(to.x - x)
    y += Math.sign(to.y - y)
    out.push({x, y})
  }
  return out
}

export const platformOf = (s: StationInfo): Point => ({x: s.x + DX[s.side], y: s.y + DY[s.side]})

export function stationAt(p: Point): StationInfo | null {
  for (const s of world.stations.values()) if (same(platformOf(s), p)) return s
  return null
}

function townNear(x: number, y: number): string | null {
  let best: string | null = null
  let near = Infinity
  for (let dx = -STATION_TOWN_REACH; dx <= STATION_TOWN_REACH; dx++) {
    for (let dy = -STATION_TOWN_REACH; dy <= STATION_TOWN_REACH; dy++) {
      const far = Math.hypot(dx, dy)
      if (far > STATION_TOWN_REACH || far >= near) continue
      const t = world.townAt(x + dx, y + dy)
      if (!t) continue
      best = t.name
      near = far
    }
  }
  return best
}
