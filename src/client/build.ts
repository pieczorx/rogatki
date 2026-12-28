import {
  BUILD_RANGE,
  COW_COST,
  FOUND_COST,
  FOUND_SPACING,
  PLOT,
  plotCost,
  REACH,
  STATION_SPACING,
  STATION_TOWN_REACH,
  stationCost,
  trackLimits,
  zl
} from '../shared/balance.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {type Dir, dirsOf, dirTo, DX, DY, type Point, SIDES, tileKey, tileOf, turn} from '../shared/geo.ts'
import type {Action, StationInfo} from '../shared/protocol.ts'
import {hash} from '../shared/random.ts'
import {checkTrack, type Layer, MAX_TILES, planTrack, straightAxis, TRACK_ERRORS, WIRE_COST} from '../shared/rail.ts'
import {isBuildable, isWater, Terrain} from '../shared/worldgen.ts'
import {buildingShape, propShape, stationShape} from './render/models/index.ts'
import type {Draft} from './render/overlay.ts'
import {levelOf} from './render/tracks.ts'
import {quoteLand} from '../shared/ziemia.ts'
import {razeBridge, razeRoad, wantBridge} from './plany/drogi.ts'
import {PLANNERS} from './plany/index.ts'
import {signalOn, turnSignal} from './plany/kolej.ts'
import {EMPTY, type Idea, type PlanContext, type Planner} from './plany/plan.ts'
import {act, type BuildPlan, type BuildTool, facing, openPanel, toast, ui, useTool} from './state.ts'
import {world} from './world.ts'

const same = (a: Point | null, b: Point | null): boolean => a === b || (!!a && !!b && a.x === b.x && a.y === b.y)
const maskOf = (layer: Layer, p: Point): number => (layer === 'rail' ? world.rail(p.x, p.y) : world.tram(p.x, p.y))
const count = (n: number, one: string, few: string, many: string): string =>
  `${n} ${n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many}`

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

/** Narzędzia budowlane: co pokazać pod wskaźnikiem i co wysłać po kliknięciu. Ostatnie słowo i tak ma serwer. */
export class Build {
  #tool: BuildTool | null = null
  #start: Point | null = null
  #hover: Point | null = null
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
    for (const name of ['tiles', 'building', 'building-gone', 'station', 'station-gone', 'plots', 'chunk', 'signal-gone'] as const)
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
        ? 'Zburz'
        : this.#tool?.kind === 'krowa'
          ? 'Postaw krowę'
          : this.#tool?.kind === 'miasto'
            ? 'Tutaj'
            : this.#tool?.kind === 'semafor'
              ? 'Postaw'
              : 'Buduj'
    return cost ? `${verb} · ${zl(cost)}` : verb
  }

  hover(x: number, y: number): void {
    const p = {x: Math.floor(x), y: Math.floor(y)}
    this.#exact = {x, y}
    if (same(p, this.#hover)) return
    this.#hover = p
    this.#dirty = true
  }

  /** Obraca to, co w ręku: semafor w drugą stronę, budynek o ćwierć obrotu, a most między brzegami, do których sięga */
  turn(): void {
    const {tool} = ui
    if (tool?.kind === 'semafor') turnSignal(this.#hover)
    else if (tool?.kind === 'budynek') tool.turn = (facing.turn + 1) % 4
    else if (tool?.kind === 'most') {
      const lies = (): string => JSON.stringify(this.#idea?.draft.ghost ?? null)
      this.update()
      const before = lies()
      facing.turn++
      this.update()
      if (this.#idea?.draft.ghost && lies() === before) toast('Ten most pasuje tu tylko w jedną stronę')
    }
    this.#dirty = true
  }

  /** Czy kliknięcie w to samo miejsce ma być potwierdzeniem */
  isHover(x: number, y: number): boolean {
    return this.#hover !== null && Math.hypot(Math.floor(x) - this.#hover.x, Math.floor(y) - this.#hover.y) <= 1
  }

  /** Zaczyna trasę tu, gdzie wskaźnik; false, gdy to narzędzie nie ma początku i końca */
  begin(): boolean {
    this.update()
    const t = this.#tool
    if (!t || !this.#hover || this.#start) return false
    if (t.kind !== 'tor' && t.kind !== 'droga' && t.kind !== 'trakcja' && t.kind !== 'burz') return false
    if (t.kind === 'burz' && !this.#trackUnder(this.#hover) && !world.road(this.#hover.x, this.#hover.y)) return false
    if (t.kind === 'burz' && signalOn(this.#hover)) return false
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
    }
    this.#busy = false
    this.#dirty = true
    if (!ok) return
    this.#start = idea.next ?? null
    const kind = this.#tool?.kind
    if (kind === 'krowa' || kind === 'budynek') ui.tool = null
    // Most powstaje w połowie układania drogi albo toru, więc potem wraca to, co było w ręku
    if (this.#tool?.kind === 'most') useTool(this.#tool.back ?? null)
  }

  update(): void {
    if (ui.tool !== this.#tool) {
      this.#tool = ui.tool
      this.#start = null
      facing.turn = 0
      this.#dirty = true
    }
    if (facing.turn !== this.#turn) {
      this.#turn = facing.turn
      this.#dirty = true
    }
    if (!this.#dirty) return
    this.#dirty = false
    const idea = this.#tool && this.#hover ? this.#think(this.#tool, this.#hover) : null
    if (idea && !idea.plan.error && idea.actions && (idea.plan.cost ?? 0) > (ui.me?.money ?? 0)) {
      idea.plan.error = `Brakuje ${zl(idea.plan.cost! - ui.me!.money)}`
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
    return error in TRACK_ERRORS ? TRACK_ERRORS[error as keyof typeof TRACK_ERRORS] : error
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
      case 'budynek':
        return this.#building(tool.type)
      case 'dzialki':
        return this.#plots(tool.town, hover)
      case 'miasto':
        return this.#town(hover)
      case 'krowa':
        return this.#cow(hover)
      default:
        return this.#fail({cursor: {x: hover.x, y: hover.y, size: 1, color: '#ff4b3e'}}, 'Tego narzędzia jeszcze nie ma')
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
      if (!this.#near(to)) return this.#fail(cursor('#ff4b3e'), 'Za daleko, trzeba podejść bliżej')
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
      return this.#fail({path: {tiles: line, bad: true, badAt: check.at}}, check.error ?? 'Tędy tor nie przejdzie')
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
      return this.#fail({path: {tiles: path, bad: true}}, 'Za daleko, trzeba podejść bliżej', {length: check.added})
    if (land.blocked !== null)
      return this.#fail({path: {tiles: path, bad: true, badAt: land.at}}, `Nie na sprzedaż: ${world.parcel(land.blocked)?.ownerName ?? ''}`)
    if (path.length > MAX_TILES) return this.#fail({path: {tiles: path, bad: true}}, 'Za długi odcinek naraz')
    const text = check.added ? `${count(check.added, 'pole', 'pola', 'pól')} · ${zl(cost)}` : 'Połącz'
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
    if (!world.rail(to.x, to.y)) return this.#fail(cursor, 'Drut wiesza się nad torem')
    if (!from) return {draft: cursor, plan: EMPTY, actions: null}
    const path = alongTrack('rail', from, to)
    if (!path) return this.#fail(cursor, 'Te tory się nie łączą')
    const bare = path.filter(p => !world.wire(p.x, p.y)).slice(0, MAX_TILES)
    if (!bare.length) return this.#fail({path: {tiles: path, bad: false}}, 'Tu drut już wisi')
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
      if (!path) return this.#fail({tiles: {at: [from, hover], color: red}}, 'Przeciągnij po jednym torze')
      return {
        draft: {tiles: {at: path, color: red}, text: {x: hover.x, y: hover.y, text: count(path.length, 'pole', 'pola', 'pól'), bad: false}},
        plan: {...EMPTY, length: path.length, started: true},
        actions: [{t: 'zburz-tor', layer, tiles: path.slice(0, MAX_TILES).map(p => [p.x, p.y])}]
      }
    }
    const signal = signalOn(hover)
    if (signal)
      return {
        draft: {tiles: {at: [hover], color: red}, text: {x: hover.x, y: hover.y, text: 'Semafor', bad: false}},
        plan: EMPTY,
        actions: [{t: 'zburz-semafor', x: signal.x, y: signal.y, dir: signal.dir}]
      }
    for (const b of world.buildings.values()) {
      const {size, name} = buildingType(b.type)
      if (hover.x < b.x || hover.y < b.y || hover.x >= b.x + size || hover.y >= b.y + size) continue
      const cursor: Draft = {cursor: {x: b.x, y: b.y, size, color: red}, text: {x: b.x, y: b.y, text: name, bad: false}}
      return {draft: cursor, plan: EMPTY, actions: [{t: 'zburz-budynek', id: b.id}]}
    }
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
    return {draft: {cursor: {x: hover.x, y: hover.y, size: 1, color: '#ffffff'}}, plan: EMPTY, actions: null}
  }

  // --- Pojedyncze rzeczy ---

  #station(layer: Layer, hover: Point): Idea {
    const at = snapToTrack(layer, hover, 3, p => straightAxis(maskOf(layer, p)) !== null) ?? hover
    const mask = maskOf(layer, at)
    const cursor: Draft = {cursor: {x: at.x, y: at.y, size: 1, color: '#ff4b3e'}}
    if (!mask) return this.#fail(cursor, layer === 'rail' ? 'Stację stawia się przy torze' : 'Przystanek stawia się przy torze tramwajowym')
    const axis = straightAxis(mask)
    if (axis === null) return this.#fail(cursor, 'zla-stacja')
    if (layer === 'rail' && world.road(at.x, at.y)) return this.#fail(cursor, 'Na przejeździe stacja się nie zmieści')
    const sides: Dir[] = [turn(axis, 2), turn(axis, -2)]
    const side = sides.find(d => {
      const x = at.x + DX[d]
      const y = at.y + DY[d]
      return isBuildable(world.kind(x, y)) && !world.blocked(x, y) && !world.rail(x, y) && !world.tram(x, y) && !world.road(x, y)
    })
    if (side === undefined) return this.#fail(cursor, 'Obok toru nie ma miejsca na peron')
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
        return this.#fail({ghost: {...ghost, bad: true}}, 'Za blisko innej stacji')
    }
    if (!this.#near(at)) return this.#fail({ghost: {...ghost, bad: true}}, 'Za daleko, trzeba podejść bliżej')
    const cost = stationCost(1)
    const town = townNear(at.x, at.y)
    return {
      draft: {ghost, text: {x: at.x, y: at.y, text: town ? `${town} · ${zl(cost)}` : 'Nikt tu nie mieszka', bad: !town}},
      plan: {...EMPTY, cost},
      actions: [{t: 'stacja', layer, x: at.x, y: at.y}]
    }
  }

  #building(id: string): Idea {
    const type = buildingType(id)
    const {size} = type
    let x = Math.floor(this.#exact.x - (size - 1) / 2)
    let y = Math.floor(this.#exact.y - (size - 1) / 2)
    if (type.deposit) {
      const d = nearestDeposit(this.#hover!, type.deposit)
      if (d) ({x, y} = d)
    }
    const seed = hash(x, y, 13)
    const ghost: NonNullable<Draft['ghost']> = {
      key: `${id}${seed % 7}`,
      shape: () => buildingShape(id, seed),
      x: x + size / 2,
      y: y + size / 2,
      turn: 0,
      bad: false
    }
    const cursor = {x, y, size, color: '#ffe14a'}
    const bad = (error: string): Idea => this.#fail({ghost: {...ghost, bad: true}, cursor: {...cursor, color: '#ff4b3e'}}, error)
    const deposit = world.deposit(x, y)
    if (type.deposit && (deposit?.resource !== type.deposit || deposit.x !== x || deposit.y !== y))
      return bad('To stawia się dokładnie na złożu')
    for (let dx = 0; dx < size; dx++) {
      for (let dy = 0; dy < size; dy++) {
        const tx = x + dx
        const ty = y + dy
        if (world.occupied(tx, ty) || (!type.deposit && world.deposit(tx, ty))) return bad('zajete')
        if (world.rail(tx, ty) || world.tram(tx, ty) || world.road(tx, ty)) return bad('Tędy ktoś jeździ')
        if (type.deposit) continue
        if (!isBuildable(world.kind(tx, ty))) return bad('Za mokro albo za stromo')
        if (world.townAt(tx, ty)?.owner !== ui.me?.id) return bad('Budować można w granicach swojego miasta')
      }
    }
    if (type.nearWater && !waterNear(x, y, size, type.nearWater)) return bad('Musi stać nad jeziorem albo morzem')
    if (!this.#near({x, y})) return bad('Za daleko, trzeba podejść bliżej')
    return {draft: {ghost, cursor}, plan: {...EMPTY, cost: type.price}, actions: [{t: 'budynek', type: id, x, y}]}
  }

  #plots(id: number, hover: Point): Idea {
    const own: Point[] = []
    const free: Point[] = []
    for (const [key, town] of world.plots) if (town === id) own.push(tileOf(key))
    const near = own.filter(p => Math.hypot(p.x * PLOT - hover.x, p.y * PLOT - hover.y) < 50)
    const seen = new Set(own.map(p => tileKey(p.x, p.y)))
    for (const p of near) {
      for (const d of SIDES) {
        const n = {x: p.x + DX[d], y: p.y + DY[d]}
        const key = tileKey(n.x, n.y)
        if (seen.has(key) || world.plots.has(key)) continue
        seen.add(key)
        free.push(n)
      }
    }
    const at = {x: Math.floor(hover.x / PLOT), y: Math.floor(hover.y / PLOT)}
    const mine = near.some(p => same(p, at))
    const open = free.some(p => same(p, at))
    const draft: Draft = {plots: {free, own: near, hover: at, bad: !mine && !open}}
    if (!mine && !open) return this.#fail(draft, 'Granica musi być w jednym kawałku')
    const cost = mine ? 0 : plotCost(own.length)
    const text = {x: at.x * PLOT + 1, y: at.y * PLOT + 1, text: mine ? 'Oddaj działkę' : zl(cost), bad: false}
    return {draft: {...draft, text}, plan: {...EMPTY, cost: cost || null}, actions: [{t: 'dzialka', town: id, plot: tileKey(at.x, at.y)}]}
  }

  #town(at: Point): Idea {
    const cursor = {x: at.x - 2, y: at.y - 2, size: 5, color: '#ffe14a'}
    const bad = (error: string): Idea => this.#fail({cursor: {...cursor, color: '#ff4b3e'}}, error)
    for (const t of world.towns.values()) if (Math.hypot(t.x - at.x, t.y - at.y) < FOUND_SPACING) return bad(`Za blisko: ${t.name}`)
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const kind = world.kind(at.x + dx, at.y + dy)
        if (!isBuildable(kind) || kind === Terrain.HILL) return bad('Potrzebny jest płaski, suchy kawałek')
        if (world.blocked(at.x + dx, at.y + dy) || world.rail(at.x + dx, at.y + dy)) return bad('Rynek potrzebuje pustego miejsca')
      }
    }
    if (!this.#near(at, 20)) return bad('Za daleko, trzeba podejść bliżej')
    const missing = FOUND_COST - (ui.me?.money ?? 0)
    if (missing > 0) return bad(`Brakuje ${zl(missing)}`)
    return {
      draft: {cursor, ghost: {key: 'rynek', shape: () => buildingShape('dom', 3), x: at.x + 0.5, y: at.y + 0.5, turn: 0, bad: false}},
      plan: {...EMPTY, cost: FOUND_COST},
      actions: null,
      open: () => openPanel({kind: 'zaloz', x: at.x, y: at.y})
    }
  }

  #cow(hover: Point): Idea {
    const at = snapToTrack('rail', hover, 2) ?? hover
    const ghost: Draft['ghost'] = {key: 'krowa', shape: () => propShape('krowa', 0), x: at.x + 0.5, y: at.y + 0.5, turn: 0.6, bad: false}
    if (!world.rail(at.x, at.y)) return this.#fail({ghost: {...ghost, bad: true}}, 'Krowa woli stać na torach')
    if (!this.#near(at, REACH + 4)) return this.#fail({ghost: {...ghost, bad: true}}, 'Krowę trzeba przyprowadzić osobiście')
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

function nearestDeposit(p: Point, resource: string): Point | null {
  let best: Point | null = null
  let near = 6
  for (let dx = -5; dx <= 5; dx++) {
    for (let dy = -5; dy <= 5; dy++) {
      const d = world.deposit(p.x + dx, p.y + dy)
      const far = Math.hypot(dx, dy)
      if (d?.resource !== resource || far >= near) continue
      near = far
      best = {x: d.x, y: d.y}
    }
  }
  return best
}

function waterNear(x: number, y: number, size: number, reach: number): boolean {
  for (let dx = -reach; dx < size + reach; dx++) {
    for (let dy = -reach; dy < size + reach; dy++) {
      const kind = world.kind(x + dx, y + dy)
      if (isWater(kind) && kind !== Terrain.RIVER) return true
    }
  }
  return false
}
