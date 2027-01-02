import {watch} from 'vue'
import {BUILD_RANGE, COW_COST, REACH} from '../shared/balance.ts'
import {zwrotZa} from '../shared/budowy.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {wiaduktType} from '../shared/catalog/wiadukty.ts'
import {type Dir, dirsOf, DX, DY, PIETRO_TORU, type Point, tileKey, tileOf} from '../shared/geo.ts'
import {say, tr} from '../shared/i18n/tlumacz.ts'
import type {Action, StationInfo} from '../shared/protocol.ts'
import {polaPrzystanku} from '../shared/przystanki.ts'
import {cellsOf} from '../shared/obrys.ts'
import {snap} from '../shared/ozdoby.ts'
import {bezDrutu, MAX_TILES, type Szyny, TRACK_ERRORS, WIRE_COST} from '../shared/rail.ts'
import {chwycKoniec} from '../shared/tramwaj.ts'
import {naWiadukcie} from '../shared/wezly.ts'
import {gora, polaWiaduktu, type Wiadukt} from '../shared/wiadukty.ts'
import {propShape} from './render/models/index.ts'
import type {Draft} from './render/overlay.ts'
import {plotsUnder} from '../shared/ziemia.ts'
import {obroconyBudynek} from './plany/budynki.ts'
import {razeBridge, razeRoad} from './plany/drogi.ts'
import {ciagnieSie, nastepnyKsztalt, plot, razeCiag, rozbieralny} from './plany/ciag.ts'
import {PLANNERS} from './plany/index.ts'
import {onMijanka, signalOn, turnSignal} from './plany/kolej.ts'
import {razeOzdoba} from './plany/ozdoby.ts'
import {EMPTY, type Idea, type PlanContext, type Planner} from './plany/plan.ts'
import {razeSiec} from './plany/siec.ts'
import {obrocony} from './plany/przystanek.ts'
import {poczatekTasmy, razeTasme, tasmaNaWierzchu} from './plany/tasma.ts'
import {planTory} from './plany/tory.ts'
import {chwyc, planTram, zamiastKolei} from './plany/tramwaj.ts'
import {razeWezel} from './plany/wezly.ts'
import {razeWiadukt} from './plany/wiadukt.ts'
import {firstPlot} from './plany/ziemia.ts'
import {onSurvey} from './rozeznanie.ts'
import {
  act,
  type BuildPlan,
  type BuildTool,
  facing,
  kladzenie,
  nastepnySkos,
  openPanel,
  roboty,
  toast,
  torowisko,
  tory,
  turnable,
  ui,
  useTool
} from './state.ts'
import {ile, pierwszeZdanie, zl} from './ui/slowa.ts'
import {world} from './world.ts'
import {naWycene, zapomnijWyceny} from './wyceny.ts'

const same = (a: Point | null, b: Point | null): boolean => a === b || (!!a && !!b && a.x === b.x && a.y === b.y)
const szyna = (p: Point): number => world.rail(p.x, p.y)

/** Najkrótsza droga po torach, które już leżą. Pod wiaduktem jedzie się dalej prosto, a nie wskakuje na górę. */
function alongTrack(layer: Szyny, from: Point, to: Point): Point[] | null {
  const klucz = (p: Point, d: Dir | null): number =>
    tileKey(p.x, p.y) + (d !== null && gora(world.wiadukt(p.x, p.y), layer, d) ? PIETRO_TORU : 0)
  const back = new Map<number, number>([
    [klucz(from, null), -1],
    [klucz(from, null) + PIETRO_TORU, -1]
  ])
  const queue: {p: Point; d: Dir | null}[] = [{p: from, d: null}]
  for (let i = 0; i < queue.length && i < 6000; i++) {
    const {p, d: into} = queue[i]!
    if (same(p, to)) {
      const out: Point[] = []
      for (let k = klucz(p, into); k >= 0; k = back.get(k)!) out.push(tileOf(k))
      return out.reverse()
    }
    for (const d of dirsOf(world.mask(layer, p.x, p.y, into))) {
      const n = {x: p.x + DX[d], y: p.y + DY[d]}
      const key = klucz(n, d)
      if (back.has(key)) continue
      back.set(key, klucz(p, into))
      queue.push({p: n, d})
    }
  }
  return null
}

/** Najbliższe pole z torem: na telefonie trudno trafić palcem w jedno pole */
function snapToTrack(mask: (p: Point) => number, at: Point, reach: number): Point | null {
  let best: Point | null = null
  let near = Infinity
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      const p = {x: at.x + dx, y: at.y + dy}
      const far = Math.hypot(dx, dy)
      if (far > reach + 0.5 || far >= near || !mask(p)) continue
      near = far
      best = p
    }
  }
  return best
}

const NA_BRZEG = tr('Z wody nie zbudujesz. Wyjdź na brzeg, pomost albo statek.')
/**
 * Serwer odmawia budowania komuś, kto płynie (`DRY_HANDS` w server/actions.ts), więc podgląd mówi to od razu. Na statku,
 * promie, moście i pomoście nikt nie płynie. Ziemię i ozdoby kupuje się także z wody.
 */
export const wWodzie = (tool: BuildTool, self: {x: number; y: number; z?: number}): boolean =>
  tool.kind !== 'dzialka' &&
  tool.kind !== 'ozdoba' &&
  ui.me?.riding === null &&
  ui.me.statek === null &&
  world.swims(self.x, self.y, self.z)

/** Po tych czynnościach serwer pamięta, jak było przedtem */
const DROGOWE: ReadonlySet<Action['t']> = new Set(['droga', 'zburz-droge', 'wezel', 'zburz-wezel', 'myto'])

/** Narzędzia budowlane: co pokazać pod wskaźnikiem i co wysłać po kliknięciu. Ostatnie słowo i tak ma serwer. */
export class Build {
  #tool: BuildTool | null = null
  #start: Point | null = null
  /** Czy ten płot prowadzi się ręką, a nie klikaniem: ręka zaczyna następny tam, gdzie chce */
  #reka = false
  /** Czy trasa w trybie burzenia zaczęła się na płocie */
  #plot = false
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
  #name: string | null = null
  #mokro = false
  /** Gdzie stoi gracz, do sprawdzania zasięgu */
  readonly self: {x: number; y: number; z?: number}
  readonly #done: (action: Action) => void

  constructor(self: {x: number; y: number; z?: number}, done: (action: Action) => void) {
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
      'wiadukt',
      'ozdoba',
      'ozdoba-gone'
    ] as const)
      world.on(name, () => (this.#dirty = true))
    watch([torowisko, tory, kladzenie, plot], () => (this.#dirty = true), {flush: 'sync'})
    naWycene(() => (this.#dirty ||= this.#tool?.kind === 'budynek' || this.#tool?.kind === 'tor'))
    onSurvey(() => (this.#dirty ||= this.#tool?.kind === 'stacja'))
    onMijanka(() => (this.#dirty ||= this.#tool?.kind === 'mijanka'))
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
    if (!turnable(tool)) return
    if (tool?.kind === 'semafor') turnSignal(this.#hover)
    else if (tool?.kind === 'tor' && tool.layer === 'tram') torowisko.para = !torowisko.para
    else if (tool?.kind === 'tor') tory.para = !tory.para
    else if (tool?.kind === 'droga') kladzenie.skos = nastepnySkos()
    else if (tool?.kind === 'budynek') tool.turn = obroconyBudynek(buildingType(tool.type))
    else if (tool?.kind === 'stacja') tool.axis = obrocony(tool, this.#hover)
    else if (ciagnieSie(tool) && this.#start) nastepnyKsztalt()
    else if (tool?.kind === 'ozdoba') facing.turn = (facing.turn + 1) % 8
    else if (tool?.kind === 'wezel') facing.turn = (facing.turn + 1) % 4
    else if (tool?.kind === 'wiadukt') facing.turn ^= 1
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

  /**
   * Zaczyna trasę tu, gdzie wskaźnik; false, gdy to narzędzie nie ma początku i końca. Most i wiadukt mają je tylko wtedy,
   * gdy się nimi przeciąga (`ciagnie`), a po zwykłym stuknięciu same dopasują się do przeszkody.
   */
  begin(ciagnie = false): boolean {
    this.update()
    const t = this.#tool
    if (!t || !this.#hover || this.#start) return false
    const trasa =
      t.kind === 'tor' ||
      t.kind === 'droga' ||
      t.kind === 'trakcja' ||
      t.kind === 'siec' ||
      t.kind === 'tasma' ||
      (t.kind === 'wezel' && t.type === 'estakada')
    this.#plot = t.kind === 'burz' && ciagnie && rozbieralny(this.#exact)
    if (ciagnieSie(t) || this.#plot) {
      this.#start = {...this.#exact}
      this.#reka = ciagnie
      return (this.#dirty = true)
    }
    if ((t.kind === 'wiadukt' || t.kind === 'most') && ciagnie) {
      this.#start = this.#hover
      return (this.#dirty = true)
    }
    if (!trasa && t.kind !== 'burz') return false
    // Początek wybrany w panelu: kliknięcie jest już końcem, a od innego budynku zaczyna się tylko przeciąganiem
    if (t.kind === 'tasma' && t.z !== undefined && !(ciagnie && poczatekTasmy(this.#hover))) return false
    if (t.kind === 'burz' && this.#wiadukt(this.#hover)) return false
    if (t.kind === 'tor' && t.layer === 'tram' && torowisko.gotowe) return false
    if (t.kind === 'burz' && world.spis.ziemia(this.#hover.x, this.#hover.y)) return false
    if (t.kind === 'burz' && !this.#trackUnder(this.#hover) && !world.road(this.#hover.x, this.#hover.y) && !tasmaNaWierzchu(this.#hover))
      return false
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

  /**
   * Materiały mają cenę, której jeszcze nie widać. Gdy wychodzi tyle, ile było na ekranie, buduje się od razu,
   * a gdy drożej, ekran pokazuje nową cenę i czeka na drugie kliknięcie.
   */
  async #poznajCene(idea: Idea): Promise<boolean> {
    const widac = idea.plan.materialy?.wycena?.koszt
    this.#busy = true
    await idea.dopytaj!()
    this.#busy = false
    this.#dirty = true
    this.update()
    const wycena = this.#idea?.plan.materialy?.wycena
    if (!this.#idea?.actions || !wycena) return false
    if (widac !== undefined && wycena.koszt <= widac * 1.03 + 5) return true
    toast(tr('Materiały z dostawą: {ile:zl}. Kliknij jeszcze raz, żeby budować.', {ile: wycena.koszt}))
    return false
  }

  async confirm(): Promise<void> {
    this.update()
    if (this.#busy) return
    if (this.#idea?.actions && this.#idea.dopytaj && !(await this.#poznajCene(this.#idea))) return
    const idea = this.#idea
    if (!idea) return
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
      // Bez ceny bramki byłyby skończone tylko w połowie, więc panel z nią otwiera się sam
      if (action.t === 'myto' && result.id !== undefined) openPanel({kind: 'myto', id: result.id})
    }
    this.#busy = false
    this.#dirty = true
    if (idea.plan.materialy) zapomnijWyceny()
    if (!ok) return
    const t = this.#tool
    this.#start = ciagnieSie(t) && this.#reka ? null : (idea.next ?? null)
    // Domy stawia się seriami, a cud po jednym. Taśma wzięta z panelu też jest jedna: drugi klik położyłby obok taką samą.
    if (
      t?.kind === 'krowa' ||
      (t?.kind === 'budynek' && buildingType(t.type).group === 'cud') ||
      (t?.kind === 'ozdoba' && t.baner) ||
      (t?.kind === 'tasma' && t.z !== undefined)
    )
      ui.tool = null
    else if (t?.kind === 'budynek' || t?.kind === 'ozdoba' || t?.kind === 'wezel') this.#built = this.#hover
    // Następna osada dostanie nową nazwę, a nie tę samą
    if (idea.plan.found) facing.name = null
    // Most powstaje w połowie układania drogi albo toru, więc potem wraca to, co było w ręku
    if (t?.kind === 'most' || t?.kind === 'wiadukt') {
      if (t.kind === 'wiadukt' && !t.back) toast(tr('Wiadukt stoi. Teraz poprowadź po nim tor, drogę albo chodnik.'))
      useTool(t.back ?? null)
    }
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
      if (!ciagnieSie(this.#tool)) plot.ksztalt = 'sam'
      if (this.#tool?.kind === 'dzialka' && !(this.#hover && this.#near(this.#hover))) this.#hover = firstPlot(this.self)
      facing.turn = 0
      this.#dirty = true
    }
    const mokro = this.#tool !== null && wWodzie(this.#tool, this.self)
    if (mokro !== this.#mokro) {
      this.#mokro = mokro
      this.#dirty = true
    }
    if (facing.turn !== this.#turn || facing.name !== this.#name) {
      this.#turn = facing.turn
      this.#name = facing.name
      this.#dirty = true
    }
    if (!this.#dirty) return
    this.#dirty = false
    const idea = this.#tool && this.#hover && !this.#built ? this.#think(this.#tool, this.#hover) : null
    if (idea && mokro) {
      idea.plan.error = NA_BRZEG
      idea.actions = null
      delete idea.open
      delete idea.draft.text
      if (idea.draft.path) idea.draft.path.bad = true
      if (idea.draft.ghost) idea.draft.ghost.bad = true
    }
    if (idea && !idea.plan.error && idea.actions && (idea.plan.cost ?? 0) > (ui.me?.money ?? 0)) {
      idea.plan.error = tr('Brakuje {ile:zl}', {ile: idea.plan.cost! - ui.me!.money})
      idea.actions = null
      if (idea.draft.path) idea.draft.path.bad = true
      if (idea.draft.ghost) idea.draft.ghost.bad = true
      for (const r of idea.draft.rzad ?? []) r.bad = true
    }
    if (idea && !idea.draft.text) {
      const at = idea.next ?? this.#hover!
      const text = idea.plan.error ? pierwszeZdanie(this.#reason(idea.plan.error)) : idea.plan.cost ? zl(idea.plan.cost) : null
      if (text) idea.draft.text = {x: at.x, y: at.y, text, bad: idea.plan.error !== null}
    }
    this.#idea = idea
    ui.plan = idea?.plan ?? (this.#tool ? {...EMPTY, started: this.#start !== null, error: mokro ? NA_BRZEG : EMPTY.error} : null)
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
    if (t?.kind === 'tor' && t.layer === 'tram') return chwyc(p)
    if (t?.kind === 'tor') return (tory.laczy && chwycKoniec((x, y) => world.rail(x, y), p)) || p
    if (t?.kind === 'trakcja') return snapToTrack(szyna, p, 2) ?? p
    return p
  }

  /** Wiadukt pod wskaźnikiem, który burzy się sam albo razem z jezdnią; szyny schodzą z niego jak z ziemi */
  #wiadukt(p: Point): Wiadukt | null {
    const w = world.wiadukt(p.x, p.y)?.w
    return w && (w.layer === null || w.layer === 'droga') ? w : null
  }

  #trackUnder(p: Point): Szyny | null {
    return world.rail(p.x, p.y) ? 'rail' : world.tram(p.x, p.y) ? 'tram' : null
  }

  #near(p: Point, range = BUILD_RANGE): boolean {
    return Math.hypot(p.x + 0.5 - this.self.x, p.y + 0.5 - this.self.y) <= range
  }

  #think(tool: BuildTool, hover: Point): Idea {
    const plan = PLANNERS[tool.kind] as Planner<BuildTool['kind']> | undefined
    const context: PlanContext = {
      start: this.#start,
      hover,
      exact: this.#exact,
      near: (p, range) => this.#near(p, range),
      fail: (draft, error, more) => this.#fail(draft, error, more)
    }
    if (plan) return plan(tool, context)
    switch (tool.kind) {
      case 'tor':
        if (tool.layer === 'tram') return planTram(context)
        return zamiastKolei(planTory(context, this.#snap(hover)), this.#start, hover)
      case 'trakcja':
        return this.#wire(this.#snap(hover))
      case 'burz':
        return this.#raze(hover)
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

  #wire(to: Point): Idea {
    const from = this.#start
    const cursor: Draft = {cursor: {x: to.x, y: to.y, size: 1, color: world.rail(to.x, to.y) ? '#ffe14a' : '#ff4b3e'}}
    if (!world.rail(to.x, to.y)) return this.#fail(cursor, tr('Drut wiesza się nad torem'))
    if (!from) return {draft: cursor, plan: EMPTY, actions: null}
    const path = alongTrack('rail', from, to)
    if (!path) return this.#fail(cursor, tr('Te tory się nie łączą'))
    const bare = bezDrutu(world, path).slice(0, MAX_TILES)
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
    if (from && this.#plot) return razeCiag(from, this.#exact, (draft, error, more) => this.#fail(draft, error, more))
    const layer = this.#trackUnder(from ?? hover)
    const fail: PlanContext['fail'] = (draft, error, more) => this.#fail(draft, error, more)
    if (world.siec((from ?? hover).x, (from ?? hover).y) && !(from ? null : signalOn(hover) || razeOzdoba(this.#exact))) {
      const idea = razeSiec(from ?? hover, hover, fail)
      return from ? idea : {...idea, plan: {...idea.plan, started: false}}
    }
    // Pod kratą w chodniku taśmę widać, więc schodzi przed chodnikiem, a spod ulicy i toru dopiero po nich
    if (tasmaNaWierzchu(from ?? hover) && !(from ? null : signalOn(hover) || razeOzdoba(this.#exact))) {
      const idea = razeTasme(from ?? hover, hover, fail)
      return from ? idea : {...idea, plan: {...idea.plan, started: false}}
    }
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
        draft: {
          tiles: {at: [hover], color: red},
          text: {x: hover.x, y: hover.y, text: signal.strzalka ? tr('Znak kierunku') : tr('Semafor'), bad: false}
        },
        plan: EMPTY,
        actions: [{t: 'zburz-semafor', x: signal.x, y: signal.y, dir: signal.dir}]
      }
    const pusty = this.#wiadukt(hover)
    if (pusty) {
      const jezdnia = world.spis.na(hover.x, hover.y).find(naWiadukcie)
      return jezdnia ? razeWezel(jezdnia, hover, fail) : razeWiadukt(pusty, hover, fail)
    }
    const b = layer ? undefined : world.buildingsAt(hover.x, hover.y)[0]?.b
    if (b) {
      const type = buildingType(b.type)
      const cells = cellsOf(type, b.turn).map(c => ({x: b.x + c.x, y: b.y + c.y, solid: c.solid}))
      const mine = b.owner === ui.me?.id
      const guest = !mine && plotsUnder(b).every(plot => world.parcel(plot)?.owner === ui.me?.id)
      if (!mine && !guest) return this.#fail({area: {cells, color: '#ffffff'}}, tr('{co}: to nie twoje', {co: tr(type.name)}))
      const text = guest
        ? tr('{co}: dom gościa, zwrot dostanie właściciel', {co: tr(type.name)})
        : b.budowa
          ? `${b.budowa.z ? tr('Przerwij przebudowę') : tr('Przerwij budowę')} · +${zl(zwrotZa(b))}`
          : `${tr(type.name)} · +${zl(zwrotZa(b))}`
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
      if (!world.moge(station.owner))
        return this.#fail({tiles: {at: polaPrzystanku(station), color: '#ffffff'}}, tr('{co}: to nie twoje', {co: station.name}))
      return {
        draft: {tiles: {at: polaPrzystanku(station), color: red}, text: {x: station.x, y: station.y, text: station.name, bad: false}},
        plan: EMPTY,
        actions: [{t: 'zburz-stacje', id: station.id}]
      }
    }
    if (layer) {
      // Tor schodzi z wiaduktu cały: wskazany gdziekolwiek, znika od końca do końca, a wiadukt zostaje
      const w = world.wiadukt(hover.x, hover.y)?.w
      const typ = w?.layer === layer ? wiaduktType(w.type) : null
      const text = typ && tr('Tor na wiadukcie')
      return {
        draft: {tiles: {at: typ ? polaWiaduktu(w!) : [hover], color: red}, ...(text && {text: {x: hover.x, y: hover.y, text, bad: false}})},
        plan: {...EMPTY, length: typ ? w!.n : 1},
        actions: [{t: 'zburz-tor', layer, tiles: [[hover.x, hover.y]]}]
      }
    }
    if (world.road(hover.x, hover.y)) {
      const idea = razeRoad(hover, hover, fail)
      return {...idea, plan: {...idea.plan, started: false}}
    }
    if (world.bridge(hover.x, hover.y)) return razeBridge(hover, fail)
    const nadGlowa = world.spis.na(hover.x, hover.y)[0]
    if (nadGlowa) return razeWezel(nadGlowa, hover, fail)
    return {draft: {cursor: {x: hover.x, y: hover.y, size: 1, color: '#ffffff'}}, plan: EMPTY, actions: null}
  }

  // --- Pojedyncze rzeczy ---

  #cow(hover: Point): Idea {
    const tory = (p: Point): number => world.naZiemi('rail', p.x, p.y) | world.naZiemi('tram', p.x, p.y)
    const at = snapToTrack(tory, hover, 2) ?? hover
    const ghost: Draft['ghost'] = {key: 'krowa', shape: () => propShape('krowa', 0), x: at.x + 0.5, y: at.y + 0.5, turn: 0.6, bad: false}
    if (!tory(at)) return this.#fail({ghost: {...ghost, bad: true}}, tr('Krowa woli stać na torach'))
    if (!this.#near(at, REACH + 4)) return this.#fail({ghost: {...ghost, bad: true}}, tr('Krowę trzeba przyprowadzić osobiście'))
    return {draft: {ghost}, plan: {...EMPTY, cost: COW_COST}, actions: [{t: 'krowa', x: at.x, y: at.y}]}
  }
}

/** Przystanek na tym polu; tor przy jego peronie jest osobną rzeczą, a wąski zajmuje właśnie tor */
export function stationAt({x, y}: Point): StationInfo | null {
  const s = world.stationOn(x, y)
  return s && (s.waski || world.occupied(x, y)) ? s : null
}
