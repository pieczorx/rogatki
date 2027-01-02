import {klasyNa, kupCo, naSprzedaz} from './ui/lada.ts'
import {say, tr} from '../shared/i18n/tlumacz.ts'
import {watch} from 'vue'
import {BUILD_RANGE, canUse, hornRange, REACH, RUN_SPEED, type Tool, TOOL_LEVEL, WALK_SPEED} from '../shared/balance.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {stajeDo, stopTypeOf} from '../shared/catalog/przystanki.ts'
import {strideAt} from '../shared/drogi.ts'
import {shoutRange, swimPace} from '../shared/dzialanie.ts'
import {chunkAt, type Dir, DX, DY, type Point, stepLength} from '../shared/geo.ts'
import {osiadzPieszo} from '../shared/gory.ts'
import {tylkoTowar} from '../shared/kolejka.ts'
import {isRock} from '../shared/worldgen.ts'
import {GOALS} from '../shared/goals.ts'
import {brakingDistance, type Motion} from '../shared/motion.ts'
import type {Action, Effect, StationInfo, TrainInfo} from '../shared/protocol.ts'
import {coPrzecina} from '../shared/przejazdy.ts'
import type {Steer} from '../shared/rail.ts'
import {brakeOf} from '../shared/seasons.ts'
import {type Ahead, facesDeadEnd, lookAhead, minione, naStacji} from './ahead.ts'
import type {Cecha} from './cechy/cecha.ts'
import {noweCechy} from './cechy/index.ts'
import {goalSpot} from './doCelu.ts'
import {Build, stationAt} from './build.ts'
import {FirstPerson, oczyNa, type Seat, shortest, underRock, type View} from './eyes.ts'
import {Fun} from './fun.ts'
import {Controls} from './input/controls.ts'
import {pad} from './input/pad.ts'
import {sendDrive, sendWalk} from './net.ts'
import {party} from './party.ts'
import {BIEG, profile} from './profile.ts'
import {reklama} from './reklamy.ts'
import type {Crossings} from './render/crossings.ts'
import {Diorama, type Frame} from './render/diorama.ts'
import type {Floats} from './render/floats.ts'
import {lamps} from './render/lamps.ts'
import {odslon} from './render/liscie.ts'
import {Overlay} from './render/overlay.ts'
import {naMiejscuCzekania, wolneNaPasie} from './render/podlogi.ts'
import type {People} from './render/people.ts'
import type {Puffs} from './render/puffs.ts'
import {hourAt, Stage} from './render/stage.ts'
import type {Trains} from './render/trains.ts'
import {ustepowanie} from './render/ustepowanie.ts'
import {Sounds} from './sounds.ts'
import {poKolei, zmiesc} from './kolejnosc.ts'
import {odkryte} from './odkrywanie.ts'
import {nawigujDo} from './podroz.ts'
import {drugaStrona, przystanekObok} from './przystanekObok.ts'
import {gdzieZnajomy, imieZnajomego, sledzenie} from './sledzenie.ts'
import {
  act,
  actions,
  aktualizuje,
  type BuildTool,
  openPanel,
  type Prompt,
  rzut,
  serverNow,
  ster,
  toast,
  ui,
  useTool,
  wheel,
  wOknie
} from './state.ts'
import {wywolaj} from './ui/portrety.ts'
import {zl} from './ui/slowa.ts'
import {omijajPostac, srodekSwiata} from './ui/zaslony.ts'
import {stepBy, Stroll} from './walk.ts'
import {world} from './world.ts'
import {crash} from './wypadek.ts'
import {odwolanie} from './wsiadanie.ts'
import {getOff} from './wysiadka.ts'

const HORNS = [tr('TUUU!'), tr('TUT TUT!'), tr('TRĄBIĘ!'), tr('ZJEŻDŻAJ!'), tr('TU-TUUU!')]

/** Kto prosi system o mniej ruchu, temu głowa nie kołysze się w marszu */
const CALM = matchMedia('(prefers-reduced-motion: reduce)')

/** Bez wyboru gracza telefon zaczyna od lżejszego obrazu: płynność od pierwszej chwili jest ważniejsza niż trawa */
const fine = (quality: typeof profile.quality): boolean => (quality ? quality !== 'niska' : !matchMedia('(pointer: coarse)').matches)

/** Tyle kamera zostaje w miejscu, do którego zajrzała, jeśli nikt jej wcześniej nie zawróci. Za osobą idzie bez końca. */
const LOOK_MS = 15_000
/** Serwer zamyka zapomniany podgląd po 40 s, więc kto dalej patrzy na znajomego, prosi o niego wcześniej */
const PONOW_MS = 25_000
/**
 * Pod otwartą mapą świat rysuje się najczęściej co tyle ms: mapa zasłania większość ekranu i to ona ma być płynna. Na słabym
 * komputerze jedna klatka miasta trwa tyle co dziesięć klatek mapy, więc przerwa rośnie razem z nią: świat dostaje najwyżej
 * taką część czasu. Kto w tym czasie prowadzi, ten patrzy jednym okiem na drogę, więc dostaje ją częściej.
 */
const POD_MAPA = {ms: 250, przerwa: 10}
const POD_MAPA_ZA_KOLKIEM = {ms: 80, przerwa: 2}
/** Ile odległości kamery na sekundę przejeżdża widok przy brzegu ekranu: wyłączone, wolno, średnio, szybko */
const PRZY_BRZEGU = [0, 0.28, 0.5, 0.85] as const
const ASK_MS = 1400
/** Tyle najdłużej czeka się na zmianę kierunku; do tej chwili gra nie przyjmuje drugiego obrotu */
const ZWROT = 900
/** Dokąd patrzy przód pociągu */
const frontDir = (m: Motion | undefined): Dir | null => m?.dirs[m.seg - 1] ?? null
/** Tyle mija, zanim oko zauważy, że pod E stoi już co innego */
const REFLEKS = 250

/** Kolejność na pasku narzędzi; klawisze 1-9 i L1/R1 na padzie */
const BELT: readonly {id: string; tool: BuildTool | null; panel?: 'budynki' | 'drogi' | 'mosty'; needs?: Tool}[] = [
  {id: 'tory', tool: {kind: 'tor', layer: 'rail'}},
  {id: 'stacja', tool: {kind: 'stacja', layer: 'rail'}},
  {id: 'budynki', tool: null, panel: 'budynki'},
  {id: 'droga', tool: null, panel: 'drogi'},
  {id: 'most', tool: null, panel: 'mosty'},
  {id: 'tramwaj', tool: {kind: 'tor', layer: 'tram'}, needs: 'tramwaj'},
  {id: 'autobus', tool: {kind: 'stacja', layer: 'bus'}},
  {id: 'trakcja', tool: {kind: 'trakcja'}, needs: 'trakcja'},
  {id: 'burz', tool: {kind: 'burz'}},
  {id: 'dzialka', tool: {kind: 'dzialka'}}
]

/** Spina wejście, sieć i obraz: jedna klatka gry to jedno `#frame` */
export class Play {
  readonly #stage: Stage
  readonly #view: Diorama
  readonly #puffs: Puffs
  readonly #floats: Floats
  readonly #trains: Trains
  readonly #crossings: Crossings
  readonly #overlay: Overlay
  readonly #build: Build
  readonly #controls: Controls
  readonly #sounds: Sounds
  readonly #stroll = new Stroll()
  readonly #eyes = new FirstPerson()
  readonly #fun: Fun
  readonly #cechy: readonly Cecha[]
  /** Czego chce gracz; narzędzie w ręku i tak na chwilę podnosi kamerę */
  #want: View = 'gora'
  /** Dalsze przybliżanie na końcu skali wchodzi w widok z oczu, a oddalanie z niego wychodzi */
  #edge = 0
  /** Miejsce gracza; wspólne z `people.self`, więc postać rysuje się dokładnie tu */
  readonly #self: People['self']

  #last = performance.now()
  /** Najpierw ma się pokazać ekran startowy, a shadery świata mogą się kompilować, gdy gracz wybiera ubranie */
  readonly #rozgrzewka = this.#last + 1500
  #sentAt = 0
  #sent = {x: 0, y: 0}
  #slowAt = 0
  #throttle: -1 | 0 | 1 = 0
  /** Zmiana kierunku, o którą już poproszono: do kiedy najdłużej (performance.now) i dokąd patrzył przód, zanim się zaczęła */
  #zwrot = {until: 0, dir: null as Dir | null}
  /** Co przed chwilą zeszło spod klawisza E, bo zmieniła się lista podpowiedzi */
  #zeszla = {id: '', at: 0}
  /** Czym i od kiedy się jedzie */
  #wsiadl = {riding: null as number | null, at: 0}
  #steer: Steer = 0
  #ahead: Ahead | null = null
  #junction = -1
  #stopAt: number | null = null
  /** Stacja, z której właśnie ruszamy: nie proponujemy na niej postoju */
  #from: StationInfo | null = null
  /** `kto` to znajomy, za którym kamera idzie, aż ktoś ją zawróci */
  #look: {x: number; y: number; until: number; kto?: number} | null = null
  #asking = 0
  #askedAt = -ASK_MS
  #aim: Point | null = null
  /** O tyle od postaci odjechał widok za wskaźnikiem przy brzegu ekranu */
  #odsun = {x: 0, y: 0}
  #pointer = {x: 0, y: 0, inside: false}
  /** Wskaźnik stoi, a kamera jedzie: podgląd budowy musi iść za światem */
  #jump = true
  #slowFrames = 0
  #frames = 0
  /** Czas, który minął, odkąd świat rysował się ostatnio, i kiedy to było */
  #zalegle = 0
  #rysowany = 0
  /** Ile trwała ostatnia klatka świata: bez czekania na kartę, bo ona liczy obok */
  #koszt = 0

  constructor(canvas: HTMLCanvasElement) {
    this.#stage = new Stage(canvas, fine(profile.quality))
    const {scene} = this.#stage
    this.#sounds = new Sounds()
    this.#view = new Diorama(this.#stage, this.#sounds.cue)
    this.#stage.relief = (x, y) => world.ground(x, y)
    this.#puffs = this.#view.puffs
    this.#floats = this.#view.floats
    this.#trains = this.#view.trains
    this.#crossings = this.#view.crossings
    this.#self = this.#view.people.self
    this.#overlay = new Overlay(scene)
    this.#fun = new Fun(this.#view, this.#self)
    this.#cechy = noweCechy({scene, view: this.#view, self: this.#self})
    this.#build = new Build(this.#self, action => this.#built(action))
    this.#controls = new Controls(canvas, {
      tap: (x, y) => this.#tap(x, y),
      hover: (x, y) => this.#hover(x, y),
      dragStart: (x, y) => this.#dragStart(x, y),
      dragMove: (x, y) => this.#hover(x, y),
      dragEnd: (x, y) => {
        this.#hover(x, y)
        void this.#build.confirm()
      },
      rotate: (by, up) => this.#rotate(by, up),
      zoom: by => this.#zoom(by),
      eyes: () => this.#nextView(),
      main: () => this.#main(),
      back: () => this.#back(),
      honk: () => this.#honk(),
      turnRound: () => {
        if (ui.drive) void this.#turnRound()
        else actions.turnTool()
      },
      map: () => openPanel(ui.panel?.kind === 'mapa' ? null : {kind: 'mapa'}),
      chat: () => (ui.chatOpen = true),
      tools: () => (ui.tool ? this.#back() : this.#cycle(1)),
      cycle: by => this.#cycle(by),
      next: by => {
        if (ui.prompts.length) ui.pick = (ui.pick + by + ui.prompts.length) % ui.prompts.length
      },
      hud: () => (ui.hud = true),
      gestures: () => (party.wheel = true),
      throttle: v => this.#setThrottle(v),
      steer: v => this.#setSteer(v),
      leave: () => void (odwolanie.odwolaj() || getOff())
    })
    actions.throttle = v => this.#setThrottle(v)
    actions.steer = v => this.#setSteer(v)
    actions.zawroc = () => void this.#turnRound()
    actions.rotate = by => this.#rotate(by)
    actions.zoom = by => this.#zoom(by)
    actions.eyes = () => this.#nextView()
    actions.turnTool = () => this.#build.turn()
    actions.cofnij = () => void this.#build.undo()
    actions.lookAt = (x, y, ms) => this.#lookAt(x, y, ms)
    actions.patrzNa = kto => this.#patrzNa(kto)

    window.addEventListener('resize', () => this.#stage.resize())
    world.on('moved', (x, y, z) => this.#moved(x, y, z))
    world.on('effect', e => this.#effect(e))
    watch(
      () => [wOknie() || ui.chatOpen || ui.hud || reklama.trwa || aktualizuje(), ui.phase] as const,
      ([open, phase]) => this.#controls.menu(open || phase === 'start'),
      {immediate: true}
    )
    watch(aktualizuje, tak => {
      if (!tak) return
      this.#controls.pusc()
      this.#stroll.stop()
    })
    watch(
      () => ui.phase === 'nowa-wersja',
      // Ta karta już nie wróci do gry, a ktoś mógł odejść od komputera na całą noc
      () => this.#stage.renderer.setAnimationLoop(null)
    )
    watch(
      () => [ui.me?.money, ui.me?.depot, ui.me?.zapasy, ui.me?.pozwalaja.join()],
      () => this.#build.refresh()
    )
    watch(
      () => profile.quality,
      q => this.#quality(fine(q))
    )
    this.#quality(this.#stage.high)
    this.#stage.renderer.setAnimationLoop(this.#frame)
  }

  #quality(high: boolean): void {
    if (this.#stage.high !== high) this.#stage.setQuality(high)
    this.#trains.fleet.far = this.#view.zapasy.far = high ? 40 : 15
  }

  // --- Widok ---

  #rotate(by: number, up = 0): void {
    if (this.#eyes.on) this.#eyes.turn(by, up)
    else this.#stage.rotate(by)
  }

  #zoom(by: number): void {
    const inside = this.#eyes.on
    if (inside ? by > 1 : by < 1 && this.#stage.distance < 5.02) this.#edge += Math.abs(Math.log(by))
    else this.#edge = 0
    if (this.#edge > (inside ? 0.3 : 0.55)) this.#setView(inside ? (this.#want === 'oczy' ? 'plecy' : 'gora') : 'plecy')
    // Zza pleców dalsze przybliżanie wchodzi w głowę
    else if (inside && by < 1 && this.#want === 'plecy') this.#setView('oczy')
    else if (!inside) this.#stage.zoom(by)
  }

  #setView(view: View): void {
    if (ui.phase !== 'gra') return
    this.#edge = 0
    this.#want = ui.view = view
    ui.eyes = view !== 'gora'
    this.#look = null
    if (ui.eyes) {
      if (ui.tool) useTool(null)
      if (this.#stage.distance < 9) this.#stage.distance = 9
    }
    // Od razu, bo przeglądarka chowa mysz tylko w odpowiedzi na klawisz albo kliknięcie
    this.#switchEyes()
  }

  #nextView(): void {
    this.#setView(this.#want === 'gora' ? 'plecy' : this.#want === 'plecy' ? 'oczy' : 'gora')
  }

  /** Przełącza kamerę, gdy zmieniło się to, czego chce gracz, albo to, co trzyma w ręku */
  #switchEyes(): void {
    const inside = this.#want !== 'gora' && !ui.tool && !this.#look
    const behind = this.#want === 'plecy'
    if (inside === this.#eyes.on) {
      this.#eyes.przestaw(behind)
      return
    }
    if (inside) this.#eyes.enter(this.#stage.turned, ui.me?.riding != null || ui.me?.auto != null || ui.me?.statek != null, behind)
    else {
      // Kamera z góry staje za plecami, więc kierunki się nie zmieniają
      this.#stage.yaw += shortest(this.#stage.yaw, this.#stage.turned)
      this.#eyes.leave()
    }
    this.#controls.inside(inside)
  }

  /** Miejsce w czymś, co prowadzi któraś z nowych części, na przykład w aucie */
  #ownSeat(): ReturnType<NonNullable<Cecha['seat']>> {
    for (const c of this.#cechy) {
      const seat = c.seat?.()
      if (seat) return seat
    }
    return null
  }

  /** Fotel maszynisty albo miejsce przy oknie */
  #seat(id: number): Seat | null {
    const mine = ui.drive?.train === id
    const seat = mine ? this.#trains.cab(id) : this.#trains.seat(id, ui.me?.id ?? 0, this.#eyes.behind ? null : this.#view.people.place)
    if (seat) return seat
    const spot = this.#trains.spot(id)
    return spot && {x: spot.x, y: spot.y, z: spot.z + 0.5, angle: spot.angle, pitch: 0, roll: 0}
  }

  // --- Położenie ---

  /** Kamera zagląda gdzie indziej. Terenu spoza okolicy nie ma, więc najpierw serwer musi go przysłać. */
  #lookAt(x: number, y: number, ms = LOOK_MS): void {
    const key = chunkAt(x, y)
    if (!world.explored.has(key)) {
      toast(tr('Tego miejsca nie ma jeszcze na twojej mapie'), 'zle')
      return
    }
    this.#look = {x, y, until: performance.now() + ms}
    if (!world.wczytane(key)) this.#poprosO(key, x, y)
  }

  #poprosO(key: number, x: number, y: number): void {
    world.podglad = key
    clearTimeout(this.#asking)
    // Serwer ogląda się najwyżej co chwilę, a po mapie klika się szybciej
    const wait = Math.max(0, this.#askedAt + ASK_MS - performance.now())
    this.#asking = window.setTimeout(() => {
      this.#askedAt = performance.now()
      void actions.act({t: 'podejrzyj', at: {x: Math.floor(x), y: Math.floor(y)}}).then(r => {
        if (!r.ok && world.podglad === key) this.#look = null
      })
    }, wait)
  }

  #patrzNa(kto: number): void {
    const at = gdzieZnajomy(kto, id => this.#trains.spot(id))
    if (!at) {
      toast(tr('{kto}: teraz poza grą.', {kto: imieZnajomego(kto)}))
      return
    }
    this.#lookAt(at.x, at.y, Infinity)
    if (this.#look) this.#look.kto = sledzenie.kto = kto
  }

  /** Podgląd znajomego idzie razem z nim, więc o każdy nowy kawałek świata trzeba poprosić osobno */
  #zaZnajomym(): void {
    const look = this.#look
    sledzenie.kto = look?.kto ?? null
    if (!look || look.kto === undefined) return
    const at = gdzieZnajomy(look.kto, id => this.#trains.spot(id))
    const key = at && chunkAt(at.x, at.y)
    if (!at || key === null || !world.explored.has(key)) {
      const kto = imieZnajomego(look.kto)
      toast(at ? tr('{kto}: dalej jest kraina, w której cię jeszcze nie było.', {kto}) : tr('{kto}: teraz poza grą.', {kto}))
      this.#look = null
      return
    }
    look.x = at.x
    look.y = at.y
    const stare = world.podglad !== null && performance.now() - this.#askedAt > PONOW_MS
    if (stare || (key !== world.podglad && !world.wczytane(key))) this.#poprosO(key, at.x, at.y)
  }

  /** Kamera wróciła, więc daleki teren można oddać */
  #lookedAway(): void {
    world.podglad = null
    clearTimeout(this.#asking)
    void actions.act({t: 'podejrzyj', at: null})
  }

  #moved(x: number, y: number, z = this.#self.z): void {
    const far = Math.hypot(x - this.#self.x, y - this.#self.y)
    const rock = isRock(world.kind(Math.floor(x), Math.floor(y)))
    // Drobna poprawka z serwera oznacza tylko, że wysłaliśmy krok za wcześnie, chyba że chodzi o tunel i górę nad nim
    if (far < 0.05 && !(rock && z > 0.03 !== this.#self.z > 0.03)) return
    this.#self.x = x
    this.#self.y = y
    // Mapy mogło tu jeszcze nie być, więc o tunelu wie na razie tylko serwer
    this.#self.z = rock ? z : osiadzPieszo(world, x, y, z)
    this.#sent = {x, y}
    this.#stroll.stop()
    if (far > 40) this.#jump = true
  }

  #walk(dt: number): void {
    const {move} = this.#controls
    if (Math.hypot(move.x, move.y) > 0.05) {
      this.#look = null
      this.#odsun = {x: 0, y: 0}
    }
    for (const c of this.#cechy) {
      if (!c.move?.(dt, move, this.#stage.turned)) continue
      this.#stroll.stop()
      this.#self.moving = false
      return
    }
    const len = Math.hypot(move.x, move.y)
    const {x, y} = this.#self
    const wet = world.swims(x, y, this.#self.z)
    // Hulajnoga nie pływa, ale przyspieszałaby jeszcze przez chwilę, zanim serwer ją schowa
    if (!wet) dt *= this.#fun.pace * strideAt(world, x, y, ui.me?.gear)
    if (len > 0.05) {
      this.#stroll.stop()
      const cos = Math.cos(this.#stage.turned)
      const sin = Math.sin(this.#stage.turned)
      const speed = (wet ? swimPace(ui.me?.items ?? {}) : move.run ? RUN_SPEED : WALK_SPEED * Math.max(0.5, len)) * dt
      stepBy(this.#self, ((move.x * cos + move.y * sin) / len) * speed, ((move.y * cos - move.x * sin) / len) * speed)
      this.#self.run = move.run && !wet
      if (this.#self.run && !profile.wiem.includes(BIEG)) profile.wiem.push(BIEG)
    } else if (this.#stroll.active) {
      this.#self.run = this.#stroll.step(this.#self, dt, swimPace(ui.me?.items ?? {}))
      if (this.#eyes.on) this.#eyes.face(Math.atan2(this.#self.y - y, this.#self.x - x), dt)
    }
    this.#self.moving = Math.hypot(this.#self.x - x, this.#self.y - y) > dt * 0.4
    // Na kołach nie słychać butów, tylko silnik, a rower jedzie po cichu
    if (this.#self.moving && !wet && !ui.me?.gear) this.#sounds.step(dt, this.#self)
    const now = performance.now()
    if (now - this.#sentAt < 100 || (this.#sent.x === this.#self.x && this.#sent.y === this.#self.y)) return
    this.#sentAt = now
    this.#sent = {x: this.#self.x, y: this.#self.y}
    sendWalk(this.#self.x, this.#self.y, this.#self.run)
  }

  // --- Prowadzenie ---

  #setThrottle(v: -1 | 0 | 1): void {
    if (!ui.drive) return
    if (v) this.#look = null
    if (v > 0) this.#stopAt = null
    if (v > 0 && ui.drive.speed < 0.02) this.#from = naStacji(this.#mine())
    if (v > 0 && this.#throttle <= 0 && ui.drive.speed < 0.02) pad.wzor('odjazd')
    this.#throttle = ui.drive.throttle = v
    sendDrive({throttle: v, steer: this.#steer})
  }

  #setSteer(v: -1 | 0 | 1): void {
    if (!ui.drive || v === this.#steer) return
    this.#steer = ui.drive.steer = v
    sendDrive({throttle: this.#throttle, steer: v})
  }

  #turnRound = async (): Promise<void> => {
    // Zanim obrót widać, przycisk jeszcze stoi, a drugie naciśnięcie obróciłoby pociąg z powrotem, jakby nic się nie stało
    if (performance.now() < this.#zwrot.until || !ui.drive) return
    this.#obraca()
    if (await act({t: 'zawroc'})) {
      this.#throttle = 0
      this.#steer = 0
      if (ui.drive) ui.drive.throttle = ui.drive.steer = 0
    } else this.#zwrot.until = 0
  }

  #obraca(): void {
    this.#zwrot = {until: performance.now() + ZWROT, dir: frontDir(world.moving.get(ui.drive!.train)?.motion)}
  }

  /** Pociąg, który właśnie prowadzimy */
  #mine(): TrainInfo | null {
    const me = ui.me
    const t = me?.riding == null ? undefined : world.trains.get(me.riding)
    return t?.driver?.kind === 'gracz' && t.driver.id === me!.id ? t : null
  }

  #wrongWay(m: Motion, info: TrainInfo): boolean {
    if (m.v > 0) return false
    return facesDeadEnd(m, info.layer, this.#trains.consist(info.id)?.length ?? 1, naStacji(info)?.id ?? null)
  }

  #ride(id: number): void {
    const spot = this.#trains.spot(id)
    if (spot) {
      this.#self.x = spot.x
      this.#self.y = spot.y
    }
    this.#self.moving = false
    this.#stroll.stop()
    const info = this.#mine()
    const train = world.moving.get(id)
    if (!info || !train) {
      ui.drive = null
      return
    }
    if (!ui.drive || ui.drive.train !== id) {
      this.#throttle = 0
      this.#steer = 0
      this.#stopAt = null
      this.#junction = -1
      ui.drive = {train: id, speed: 0, throttle: 0, steer: 0, junction: false}
      // Kto wsiada, chce pojechać do następnej stacji, a nie w ślepy tor
      if (this.#wrongWay(train.motion, info)) {
        this.#obraca()
        void act({t: 'zawroc'})
      }
    }
    const {motion: m} = train
    if (this.#zwrot.dir !== null && frontDir(m) !== this.#zwrot.dir)
      this.#zwrot = {until: Math.min(this.#zwrot.until, performance.now() + REFLEKS), dir: null}
    const speed = Math.round((m.v / (this.#trains.consist(id)?.speed ?? 5)) * 50) / 50
    if (speed !== ui.drive.speed) ui.drive.speed = speed

    const from = this.#from
    if (from && Math.hypot(from.x + 0.5 - this.#self.x, from.y + 0.5 - this.#self.y) > stajeDo(stopTypeOf(from)) + 2) this.#from = null
    this.#ahead = lookAhead(m, info.layer, this.#steer, undefined, this.#from?.id)
    const {junction, station} = this.#ahead
    // Zwrotnica minięta: dźwignia wraca na środek, żeby następna nie zaskoczyła
    if (this.#junction === minione(m)) {
      this.#junction = -1
      this.#setSteer(0)
    } else if (junction) {
      this.#junction = junction.za
    }
    const near = junction !== null && junction.far < 18
    if (ui.drive.junction !== near) ui.drive.junction = near

    if (this.#stopAt !== null) {
      if (station?.info.id !== this.#stopAt) this.#stopAt = null
      // Zapas na drogę polecenia do serwera
      else if (station.far <= brakingDistance(m.v, brakeOf(info.cars, serverNow())) + m.v * 0.16 && this.#throttle !== -1)
        this.#setThrottle(-1)
    }
  }

  // --- Wskaźnik ---

  readonly #level = (x: number, y: number): number => world.surfaceLevel(x, y)

  #hover(px: number, py: number): void {
    this.#pointer = {x: px, y: py, inside: true}
    if (!ui.tool) return
    const at = this.#stage.pick(px, py, this.#level)
    if (at) this.#build.hover(at.x, at.y)
  }

  #dragStart(px: number, py: number): boolean {
    if (ui.wiki) return false
    this.#hover(px, py)
    return this.#build.begin(true)
  }

  #tap(px: number, py: number): void {
    if (ui.wiki) {
      ui.wiki = false
      // Okno zasłania cenę, więc pierwsze kliknięcie tylko wraca do budowy
      if (ui.tool) return
    }
    if (this.#fun.busy) {
      this.#fun.tap(this.#self)
      return
    }
    const at = this.#stage.pick(px, py, this.#level)
    // Z oczu stuk w horyzont wskazałby miejsce pół mapy dalej
    if (!at || (this.#eyes.on && Math.hypot(at.x - this.#self.x, at.y - this.#self.y) > 24)) return
    if (ui.tool) {
      const again = this.#build.isHover(at.x, at.y)
      this.#hover(px, py)
      this.#build.update()
      if (this.#build.begin()) return
      // Palec zasłania pole, w które celuje, więc na telefonie budowę potwierdza drugi stuk albo przycisk
      if (this.#controls.mode !== 'dotyk' || again) void this.#build.confirm()
      else if (ui.plan?.error && !this.#build.ready) this.#sounds.ui('ui-blad')
      return
    }
    if (!this.#fun.tap(at) && !this.#cechy.some(c => c.select?.(at))) this.#select(at)
  }

  /** Pola w pobliżu, na których tramwaj przecina jezdnię */
  *#toryTramwaju(px: number, py: number): Generator<Point> {
    const [x, y] = [Math.floor(px), Math.floor(py)]
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) if (coPrzecina(world, x + dx, y + dy)?.layer === 'tram') yield {x: x + dx, y: y + dy}
  }

  /** Kliknięcie w świat: rzecz pod wskaźnikiem albo spacer w to miejsce */
  #select(at: Point): void {
    const tile = {x: Math.floor(at.x), y: Math.floor(at.y)}
    const train = this.#trains.at(at.x, at.y, 0.45)
    if (train !== null && world.trains.has(train)) {
      openPanel({kind: 'pociag', id: train})
      return
    }
    const stuck = this.#crossings.stuckNear(at.x, at.y, 0.8)
    if (stuck && Math.hypot(stuck.x + 0.5 - this.#self.x, stuck.y + 0.5 - this.#self.y) < shoutRange(ui.me?.items ?? {})) {
      this.#honk()
      return
    }
    const station = stationAt(tile) ?? drugaStrona(tile)
    if (station) {
      openPanel({kind: 'stacja', id: station.id})
      return
    }
    // Przejazd to jedno pole, a palec zasłania dwa
    const crossing = nearest(world.crossings.values(), at.x, at.y, 1.1) ?? (coPrzecina(world, tile.x, tile.y) ? tile : null)
    if (crossing) {
      openPanel({kind: 'przejazd', x: crossing.x, y: crossing.y})
      return
    }
    if (world.occupied(tile.x, tile.y)) {
      const town = world.townAt(tile.x, tile.y)
      if (town) openPanel({kind: 'miasto', id: town.id})
      return
    }
    if (ui.panel) openPanel(null)
    if (ui.me?.riding != null || ui.me?.auto != null || ui.me?.statek != null) return
    this.#look = null
    if (this.#stroll.start(this.#self, at))
      this.#puffs.add(at.x, world.ground(at.x, at.y) + 0.12, at.y, {color: '#ffffff', size: 0.34, grow: 0.3, life: 0.45, vy: 0.2})
  }

  // --- Polecenia ---

  #main(): void {
    if (ui.tool) {
      if (!this.#build.begin()) void this.#build.confirm()
      return
    }
    // Palec jest wolniejszy od oka: kto nacisnął tuż po zmianie listy, miał na myśli to, co przed chwilą stało pod E
    const bylo = performance.now() - this.#zeszla.at < REFLEKS ? ui.prompts.find(p => p.id === this.#zeszla.id) : undefined
    this.#zeszla.at = 0
    const chosen = bylo ?? ui.prompts[ui.pick] ?? ui.prompts[0]
    chosen?.run()
  }

  #back(): void {
    if (odwolanie.odwolaj()) return
    if (ui.wiki) ui.wiki = false
    else if (ui.chatOpen) ui.chatOpen = false
    else if (ui.panel) openPanel(null)
    else if (ui.hud) ui.hud = false
    else if (this.#build.cancel()) return
    else if (this.#eyes.on) this.#setView('gora')
    else this.#look = null
  }

  #honk(): void {
    if (ui.drive || ster.statek?.helm) actions.honk()
    else if (ui.me?.riding == null) void act({t: 'krzyknij'})
  }

  #cycle(by: number): void {
    const level = ui.me?.level ?? 1
    let i = BELT.findIndex(b => JSON.stringify(b.tool) === JSON.stringify(ui.tool))
    if (by >= 100) i = by / 100 - 1
    else {
      if (!ui.tool) i = by > 0 ? -1 : 0
      do i = (i + by + BELT.length) % BELT.length
      while (BELT[i]!.panel || !odkryte(BELT[i]!.id, ui.me) || (BELT[i]!.needs && !canUse(BELT[i]!.needs!, level)))
    }
    const slot = BELT[i]
    if (!slot) return
    if (!odkryte(slot.id, ui.me)) {
      toast(tr('To narzędzie wejdzie na półkę, gdy będzie potrzebne.'))
      return
    }
    if (slot.needs && !canUse(slot.needs, level)) {
      toast(tr('Od poziomu {n}', {n: TOOL_LEVEL[slot.needs]}))
      return
    }
    if (slot.panel) openPanel({kind: slot.panel})
    else useTool(by >= 100 && JSON.stringify(slot.tool) === JSON.stringify(ui.tool) ? null : slot.tool)
    this.#aim = null
    if (this.#pointer.inside && ui.tool) this.#hover(this.#pointer.x, this.#pointer.y)
  }

  #built(action: Action): void {
    pad.wzor('stukot')
    const dust = (x: number, y: number, n: number): void =>
      this.#puffs.burst(x + 0.5, world.ground(x + 0.5, y + 0.5) + 0.12, y + 0.5, n, 0.8, ['#d9c9a8', '#efe5cf'], {
        size: 0.18,
        vy: 0.7,
        life: 0.6
      })
    if (action.t === 'tor' || action.t === 'droga' || action.t === 'tasma') for (const [x, y] of action.path.slice(0, 60)) dust(x, y, 2)
    else if (action.t === 'zburz-tor' || action.t === 'zburz-droge' || action.t === 'zburz-tasme')
      for (const [x, y] of action.tiles.slice(0, 40)) dust(x, y, 3)
    else if (action.t === 'wezel') for (let i = 0; i < 24; i++) dust(action.x + ((i * 7) % 11), action.y + ((i * 5) % 11), 4)
    else if (action.t === 'myto') for (let i = 0; i < 24; i++) dust(action.x - 4 + ((i * 7) % 9), action.y - 2 + ((i * 5) % 5), 4)
    else if (action.t === 'stacja') dust(action.x, action.y, 12)
    else if (action.t === 'postaw') dust(action.x - 0.5, action.y - 0.5, 4)
    else if (action.t === 'budynek') {
      const {size} = buildingType(action.type)
      for (let i = 0; i < size * size; i++) dust(action.x + (i % size), action.y + Math.floor(i / size), size > 2 ? 4 : 10)
    }
  }

  // --- Podpowiedzi ---

  /** Co da się zrobić tu, gdzie się stoi. O kolejności decyduje kolejnosc.ts. */
  #offers(): Prompt[] {
    const me = ui.me
    if (!me || ui.phase !== 'gra') return []
    if (this.#look && !crash.on) {
      const {kto} = this.#look
      const wroc: Prompt = {id: 'wroc', icon: 'wstecz', text: tr('Wróć do siebie'), run: () => (this.#look = null)}
      if (kto === undefined) return [wroc]
      const imie = imieZnajomego(kto)
      return [wroc, {id: `nawiguj${kto}`, icon: 'strzalka', text: tr('Nawiguj do: {kto}', {kto: imie}), run: () => nawigujDo(kto)}]
    }
    // Kto trzyma się mostu, ten nie ma wolnej ręki na żaden przycisk
    if (me.wisi) return []
    const fun = this.#fun.offers()
    if (this.#fun.busy) return fun
    fun.push(...this.#cechy.flatMap(c => c.offers?.() ?? []))
    const {x, y} = this.#self
    const out: Prompt[] = []
    const add = (id: string, icon: string, text: string, run: () => void): void => void out.push({id, icon, text, run})
    if (ui.tool) {
      const {mode} = this.#controls
      if (this.#build.ready && mode !== 'mysz') add('buduj', 'buduj', this.#build.offer, () => void this.#build.confirm())
      return out
    }
    if (me.auto !== null || me.statek !== null) return poKolei(fun)
    if (me.riding !== this.#wsiadl.riding) this.#wsiadl = {riding: me.riding, at: performance.now()}
    if (me.riding !== null) {
      const drive = ui.drive
      // Stery przychodzą chwilę po wejściu. Do tej pory na liście byłoby samo „Wysiądź”, czyli drugie E od razu by wysadzało.
      if (!drive && !world.trains.get(me.riding)?.driver && performance.now() - this.#wsiadl.at < ZWROT) return []
      const stuck = this.#crossings.stuckNear(x, y, hornRange(world.moving.get(me.riding)?.motion.v ?? 0))
      if (drive && stuck) add('trab', 'krzyk', tr('Zatrąb!'), () => actions.honk())
      const station = this.#ahead?.station
      if (drive && drive.speed > 0.04 && station && this.#stopAt === null)
        add('stan', 'stacja', tr('Stań: {gdzie}', {gdzie: station.info.name}), () => (this.#stopAt = station.info.id))
      const info = this.#mine()
      const motion = world.moving.get(me.riding)?.motion
      if (drive && drive.speed < 0.04 && info && motion) {
        // Pociąg właśnie się obraca, więc nie ma co namawiać na obrót jeszcze raz
        const wrong = performance.now() > this.#zwrot.until && this.#wrongWay(motion, info)
        const rusza = this.#throttle > 0
        if (!wrong && !rusza) add('jedz', 'jedz', tr('Jedź!'), () => this.#setThrottle(1))
        // Tuż po ruszeniu ten przycisk mignąłby jako główny, choć nie ma po co zawracać
        if (wrong || !rusza)
          add('zawroc', 'zawroc', info.layer === 'bus' ? tr('Zawróć') : tr('Zmień kierunek'), () => void this.#turnRound())
      }
      // Kto właśnie ruszył, nie chce wysiadać, a drugie E trafiałoby prosto w ten przycisk
      if (!drive || (drive.speed < 0.04 && this.#throttle <= 0)) add('wysiadz', 'wysiadz', tr('Wysiądź'), () => void getOff())
      if (this.#want !== 'oczy') add('oczy', 'oko', drive ? tr('Widok z kabiny') : tr('Widok z okna'), () => this.#setView('oczy'))
      return poKolei([...out, ...fun])
    }
    const scared = this.#crossings.stuckNear(x, y, shoutRange(me.items))
    if (scared) add('krzyk', 'krzyk', scared.kind === 'krowa' ? tr('Przegoń krowę') : tr('Krzyknij: wyłam szlaban!'), () => this.#honk())
    for (const id of this.#trains.near(x, y, REACH - 0.3).slice(0, 2)) {
      const t = world.trains.get(id)
      if (!t || t.status === 'wykolejony') continue
      const mine = t.owner === me.id
      if (mine && !t.driver)
        add(
          goalSpot() === 'pociag' ? `cel:wsiadz${id}` : `wsiadz${id}`,
          'wsiadz',
          tr('Wsiądź: {co}', {co: tr(t.name)}),
          () => void act({t: 'wsiadz', train: id})
        )
      else if (t.driver)
        add(
          `jedz${id}`,
          'wsiadz',
          mine ? tr('Przejedź się: {co}', {co: tr(t.name)}) : tr('Zabierz się: {kto}', {kto: t.ownerName}),
          () => void act({t: 'wsiadz', train: id})
        )
      if (mine) add(`pociag${id}`, 'pociag', tr(t.name), () => openPanel({kind: 'pociag', id}))
    }
    const station = przystanekObok(x, y, REACH + 0.6)
    if (station) {
      const nazwa = {nazwa: station.name}
      const napis =
        station.layer === 'woda'
          ? tr('Przystań {nazwa}', nazwa)
          : stopTypeOf(station).ranga < 5
            ? tr('Przystanek {nazwa}', nazwa)
            : tr('Dworzec {nazwa}', nazwa)
      add('stacja', 'stacja', napis, () => openPanel({kind: 'stacja', id: station.id}))
      const pas = this.#naPeron(station)
      if (pas) add('peron', 'osoba', tr('Stań na peronie'), () => void this.#stroll.start(this.#self, pas))
      add(GOALS[me.goal]?.id === 'pojazd' ? 'cel:sklep' : 'sklep', 'sklep', kupCo(klasyNa(station)), () => openPanel(naSprzedaz(station)))
    }
    const crossing = nearest(world.crossings.values(), x, y, 2.6)
    if (crossing) add('przejazd', 'przejazd', tr('Przejazd'), () => openPanel({kind: 'przejazd', x: crossing.x, y: crossing.y}))
    else {
      // Przy tramwaju przejazd zaczyna się dopiero od rogatek, więc stąd się je stawia
      const tory = nearest(this.#toryTramwaju(x, y), x, y, 2.6)
      if (tory) add('przejazd', 'przejazd', tr('Postaw rogatki'), () => openPanel({kind: 'przejazd', ...tory}))
    }
    const town = world.townAt(Math.floor(x), Math.floor(y))
    if (town) add('miasto', 'miasto', town.name, () => openPanel({kind: 'miasto', id: town.id}))
    return zmiesc(poKolei([...out, ...fun]))
  }

  /** Najbliższe miejsce do czekania; null, gdy nic tu nie wozi ludzi albo gracz już na nim stoi */
  #naPeron(s: StationInfo): Point | null {
    const {x, y} = this.#self
    if (tylkoTowar(stopTypeOf(s)) || naMiejscuCzekania(s, x, y)) return null
    const wozi = (t: TrainInfo | undefined): boolean => !!t?.driver && t.seats > 0 && t.stops.includes(s.id)
    const linia =
      s.layer === 'woda' ? [...world.statki.values()].some(b => wozi(b.info.kurs)) : [...world.trains.values()].some(t => wozi(t))
    if (!linia && !s.waiting.some(([, n]) => n > 0)) return null
    const wzdluz = ((x - s.x - 0.5) * DX[s.axis] + (y - s.y - 0.5) * DY[s.axis]) / stepLength(s.axis)
    let best: Point | null = null
    for (const strona of [0, 1] as const) {
      const p = wolneNaPasie(s, strona, wzdluz)
      if (p && (!best || Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y))) best = p
    }
    return best
  }

  // --- Zdarzenia ze świata ---

  #effect(e: Effect): void {
    this.#sounds.effect(e)
    this.#fun.effect(e)
    for (const c of this.#cechy) c.effect?.(e)
    const me = ui.me?.id
    if (e.t === 'zarobek') {
      const x = e.x + 0.5
      const y = e.y + 0.5
      const h = world.ground(x, y) + 1.1
      const mine = e.player === me
      this.#floats.add(x, h, y, `+${zl(e.amount)}`, 'zarobek', {size: mine ? 1.25 : 0.8, life: mine ? 2.6 : 1.6, rise: 1.6})
      if (mine) {
        this.#puffs.burst(x, h - 0.4, y, 10, 1, ['#f6c915', '#ffe27a'], {size: 0.13, grow: 0.8, vy: 3.2, fall: 8, life: 1})
        pad.wzor('moneta')
      }
    } else if (e.t === 'trabi') {
      ustepowanie.dzwonek(e.train)
      const spot = this.#trains.spot(e.train)
      if (!spot) return
      this.#floats.add(spot.x, spot.z + 1.2, spot.y, HORNS[Math.floor(Math.random() * HORNS.length)]!, 'krzyk', {
        life: 0.9,
        rise: 0.5,
        size: 0.9
      })
      for (const side of [-0.5, 0, 0.5]) {
        const a = spot.angle + side
        this.#puffs.add(spot.x + Math.cos(a) * 0.5, spot.z + 0.45, spot.y + Math.sin(a) * 0.5, {
          color: '#ffffff',
          size: 0.1,
          grow: 3,
          life: 0.4,
          vx: Math.cos(a) * 3.4,
          vz: Math.sin(a) * 3.4,
          vy: 0.2
        })
      }
    } else if (e.t === 'bum') {
      const near = Math.hypot(e.x - this.#self.x, e.y - this.#self.y)
      if (near < 22) this.#stage.shake(near < 6 ? 1.1 : 0.4)
      if (ui.me?.riding === e.train) {
        pad.wzor('eksplozja')
        this.#throttle = 0
        if (ui.drive) ui.drive.throttle = 0
      }
    } else if (e.t === 'krzyk') {
      const w = world.players.get(e.player)
      if (w)
        this.#floats.add(w.x, 0, w.y, say(e.text), 'krzyk', {
          life: 1.7,
          rise: 0.15,
          follow: () => ({x: w.x, y: world.ground(w.x, w.y, w.z) + 1.1, z: w.y})
        })
    } else if (e.t === 'awans') {
      const w = world.players.get(e.player)
      if (!w) return
      const h = world.ground(w.x, w.y, w.z)
      this.#floats.add(w.x, h + 1.2, w.y, tr('POZIOM {n}!', {n: e.level}), 'zarobek', {size: 1.5, life: 3, rise: 1.3})
      this.#puffs.burst(w.x, h + 0.8, w.y, 34, 2.2, ['#d8322a', '#f7f5ee', '#f6c915', '#1f8f5f', '#3f9fc7'], {
        size: 0.12,
        grow: 1,
        vy: 4.6,
        fall: 6,
        life: 1.8
      })
      if (e.player === me) pad.wzor('wygrana')
    }
  }

  // --- Klatka ---

  readonly #frame = (): void => {
    const now = performance.now()
    const dt = Math.min(0.1, (now - this.#last) / 1000)
    this.#last = now
    this.#controls.update(dt)
    const playing = ui.phase === 'gra' || ui.phase === 'rozlaczono' || ui.phase === 'aktualizacja'
    const me = ui.me
    if (playing && me) {
      world.step(dt)
      if (me.riding !== null) this.#ride(me.riding)
      else {
        if (ui.drive) ui.drive = null
        this.#ahead = null
        this.#walk(dt)
      }
      this.#camera(dt)
    } else if (ui.phase !== 'gra') {
      // Przed wejściem kamera krąży nad makietą
      this.#stage.rotate(dt * 0.05)
    }
    const {focus} = this.#stage
    // Na niskim ekranie telefonu ten sam napis miałby połowę pikseli
    const grow =
      Math.max(0.8, Math.min(2.3, this.#stage.distance / 30)) *
      Math.max(1, Math.min(1.9, 800 / window.innerHeight)) *
      (window.innerWidth < 500 ? 1.3 : 1)
    this.#build.update()
    this.#overlay.show(this.#draft(), grow, now)
    const frame: Frame = {dt, now, time: serverNow(), x: focus.x, y: focus.z, grow, riding: me?.riding ?? null, stage: this.#stage}
    this.#zalegle += dt
    const mapa = ui.panel?.kind === 'mapa'
    const co = zaKolkiem() ? POD_MAPA_ZA_KOLKIEM : POD_MAPA
    const drzemie = mapa && !this.#jump && now - this.#rysowany < Math.max(co.ms, this.#koszt * co.przerwa)
    const minelo = Math.min(0.3, this.#zalegle)
    if (!drzemie) {
      this.#rysowany = now
      this.#zalegle = 0
      this.#view.update({...frame, dt: minelo}, this.#jump ? 30 : mapa ? 12 : 5)
    }
    if (playing && me) {
      this.#fun.update(frame)
      for (const c of this.#cechy) c.update?.(frame)
    }
    if (now > this.#slowAt) {
      this.#slowAt = now + 160
      this.#slowly()
    }
    this.#sounds.update(dt, {stage: this.#stage, trains: this.#trains, ringing: this.#crossings.ringing, self: this.#self})
    if (!drzemie) this.#stage.update(minelo, serverNow())
    // Ekran startowy ma własną scenę na cały ekran, więc świat pod nim rysowałby się na darmo
    if (!drzemie && (ui.phase !== 'start' || now > this.#rozgrzewka) && this.#stage.gotowy() && playing) {
      wywolaj(this.#stage.renderer)
      this.#stage.render()
      ui.widac = true
    }
    if (!drzemie) this.#koszt = performance.now() - now
    if (!mapa) this.#tune(dt)
  }

  #draft(): Parameters<Overlay['show']>[0] {
    if (ui.tool) return this.#build.draft
    if (rzut.value) return rzut.value
    const j = ui.drive?.junction ? this.#ahead?.junction : null
    return j ? {ways: [j]} : null
  }

  #camera(dt: number): void {
    let {x, y} = this.#self
    const {x: x0, y: y0} = this.#self
    const {aim} = this.#controls
    if (ui.tool && (aim.x || aim.y || (this.#aim && this.#controls.mode === 'pad'))) {
      // Celownik pada: kamera jedzie za nim, a postać czeka
      const cos = Math.cos(this.#stage.turned)
      const sin = Math.sin(this.#stage.turned)
      const speed = dt * this.#stage.distance * 0.42
      this.#aim ??= {x, y}
      this.#aim = {x: this.#aim.x + (aim.x * cos + aim.y * sin) * speed, y: this.#aim.y + (aim.y * cos - aim.x * sin) * speed}
      this.#build.hover(this.#aim.x, this.#aim.y)
      ;({x, y} = this.#aim)
    } else {
      if (!ui.tool || this.#controls.mode !== 'pad') this.#aim = null
      const look = this.#look
      if (look && look.until < performance.now()) this.#look = null
      else if (look && world.chunks.has(chunkAt(look.x, look.y))) ({x, y} = look)
      const train = ui.drive && !this.#look ? world.moving.get(ui.drive.train) : undefined
      if (train && train.motion.v > 0.2) {
        // Szybki pociąg musi widzieć dalej przed siebie
        const spot = this.#trains.spot(train.id)
        if (spot) {
          // Autobus ma następny zakręt za rogiem, a mały chowałby się pod pulpitem
          const przed = train.motion.v * (train.motion.szlak ? 0.25 : 0.55)
          x += Math.cos(spot.angle) * przed
          y += Math.sin(spot.angle) * przed
        }
      }
      const seat = this.#look ? null : this.#ownSeat()
      if (seat) {
        x += Math.cos(seat.angle) * seat.v * 0.45
        y += Math.sin(seat.angle) * seat.v * 0.45
      }
      if (ui.tool && !seat && !train) ({x, y} = this.#odsuniety(dt, x, y))
      else this.#odsun = {x: 0, y: 0}
      if (ui.tool && this.#pointer.inside && this.#controls.mode === 'mysz') this.#hover(this.#pointer.x, this.#pointer.y)
    }
    const front = ui.drive ? this.#trains.spot(ui.drive.train) : null
    const lit = front
      ? {x: front.x + Math.cos(front.angle) * 2.6, y: front.y + Math.sin(front.angle) * 2.6}
      : {x: this.#self.x + Math.sin(this.#stage.turned) * 1.5, y: this.#self.y + Math.cos(this.#stage.turned) * 1.5}
    lamps.flash({x: lit.x, z: lit.y, r: front ? 7 : 4, color: '#ffd9a0', power: front ? 1.4 : 0.8})
    const stopy = world.ground(x0, y0, this.#self.z)
    // Ciemne futro na ciemnej trawie ginęło: jasny krążek pod stopami odcina sylwetkę, a noc zostaje nocą
    if (!front) lamps.flash({x: x0, z: y0, y: stopy + 0.5, r: 1.9, color: '#cfe0ff', power: 1.1, own: true})
    this.#stage.follow(x, world.ground(x, y, this.#self.z) + 0.4, y, this.#jump)
    this.#jump = false
    const {shift} = this.#stage
    const srodek = srodekSwiata()
    const ease = 1 - Math.exp(-dt * 7)
    shift.x += (1 - srodek.x * 2 - shift.x) * ease
    shift.y += (1 - srodek.y * 2 - shift.y) * ease
    this.#inside(dt)
    const at = ui.me?.riding == null && !this.#eyes.on ? this.#stage.toScreen(x0, stopy + 0.3, y0) : null
    const r = 11 * Math.min(3, 30 / this.#stage.distance)
    omijajPostac(at && {lewo: at.x - r, prawo: at.x + r, gora: at.y - r * 1.7, dol: at.y + r * 1.4})
  }

  /** Wskaźnik przy brzegu ekranu z narzędziem w ręku odsuwa widok od postaci, ale nie dalej, niż sięga budowanie */
  #odsuniety(dt: number, x: number, y: number): Point {
    const {brzegiem} = this.#controls
    const tempo = dt * this.#stage.distance * (PRZY_BRZEGU[profile.brzeg] ?? 0)
    if (tempo && (brzegiem.x || brzegiem.y)) {
      // Widok stał akurat gdzie indziej, więc odjeżdża stamtąd, a nie od postaci
      if (this.#look) {
        this.#odsun = {x: x - this.#self.x, y: y - this.#self.y}
        this.#look = null
        ;({x, y} = this.#self)
      }
      const o = this.#odsun
      const cos = Math.cos(this.#stage.turned)
      const sin = Math.sin(this.#stage.turned)
      o.x += (brzegiem.x * cos + brzegiem.y * sin) * tempo
      o.y += (brzegiem.y * cos - brzegiem.x * sin) * tempo
      const za = Math.hypot(x + o.x - this.#self.x, y + o.y - this.#self.y) / BUILD_RANGE
      if (za > 1) {
        o.x = (x + o.x - this.#self.x) / za + this.#self.x - x
        o.y = (y + o.y - this.#self.y) / za + this.#self.y - y
      }
    }
    return this.#look ? {x, y} : {x: x + this.#odsun.x, y: y + this.#odsun.y}
  }

  #inside(dt: number): void {
    this.#switchEyes()
    const {on} = this.#eyes
    const riding = ui.me?.riding ?? null
    const {behind} = this.#eyes
    this.#trains.showCab(on && !behind && ui.drive ? ui.drive.train : null, this.#throttle)
    this.#view.people.inside = behind ? 0 : this.#stage.inside
    if (!on) {
      this.#stage.eyes = null
      odslon(null, null, 0)
      return
    }
    this.#eyes.oczy = oczyNa(this.#view.people.oczy)
    const eyes = this.#eyes.look(dt, this.#self, riding === null ? this.#ownSeat() : this.#seat(riding), CALM.matches)
    this.#stage.eyes = eyes
    odslon(eyes, this.#eyes.glowa, this.#stage.inside)
    this.#stage.cave = (riding !== null || !this.#self.z) && underRock(eyes.x, eyes.z) ? 1 : 0
  }

  /** Rzeczy, które nie muszą liczyć się co klatkę */
  #slowly(): void {
    const {me} = ui
    ui.heading = this.#stage.yaw
    ui.hour = hourAt(serverNow())
    if (!me) return
    const {x, y} = this.#self
    if (Math.hypot(me.x - x, me.y - y) > 0.2) {
      me.x = x
      me.y = y
    }
    this.#zaZnajomym()
    if (world.podglad !== null && !this.#look) this.#lookedAway()
    // Własny wypadek ogląda się z daleka od domu, w którym postać już stoi
    if (!crash.on) world.forgetFar()
    const {x: px, y: py, inside} = this.#pointer
    const at = inside && !ui.tool && !this.#eyes.on && this.#controls.mode === 'mysz' ? this.#stage.pick(px, py, this.#level) : null
    this.#trains.pointed = at && this.#trains.at(at.x, at.y, 0.8)
    const prompts = this.#offers()
    const key = (list: Prompt[]): string => list.map(p => p.id + p.text).join('|')
    if (key(prompts) !== key(ui.prompts)) {
      // Pilniejsza podpowiedź na początku listy zawsze zabiera przycisk
      const same = prompts[0]?.id === ui.prompts[0]?.id
      const chosen = ui.prompts[ui.pick]?.id
      ui.pick = same
        ? Math.max(
            0,
            prompts.findIndex(p => p.id === chosen)
          )
        : 0
      ui.prompts = prompts
      if (chosen && prompts[ui.pick]?.id !== chosen) this.#zeszla = {id: chosen, at: performance.now()}
    } else {
      // Dwa przystanki o tej samej nazwie dają ten sam napis, a przycisk ma otwierać ten, przy którym się stoi
      for (const [i, p] of prompts.entries()) ui.prompts[i]!.run = p.run
    }
    pad.spusty(ui.drive || wheel.auto || ster.statek ? 'obrot' : 'brak')
  }

  /** Gdy karta graficzna nie wyrabia, gra sama schodzi z jakości, po trochu; wybór gracza ma pierwszeństwo */
  #tune(dt: number): void {
    if (profile.quality !== null || !this.#stage.high || ui.phase !== 'gra' || this.#view.ground.busy) return
    this.#frames++
    if (dt > 0.027) this.#slowFrames++
    if (this.#frames < 150) return
    if (this.#slowFrames > 80 && !this.#stage.relax()) this.#quality(false)
    this.#frames = this.#slowFrames = 0
  }

  /** Do zdjęć i testów w przeglądarce */
  get debug(): Record<string, unknown> {
    return {
      stage: this.#stage,
      self: this.#self,
      world,
      ui,
      act,
      build: this.#build,
      trains: this.#trains,
      ground: this.#view.ground,
      view: this.#view,
      chunkAt,
      DX,
      DY,
      info: () => this.#stage.renderer.info.render
    }
  }
}

const zaKolkiem = (): boolean => ui.drive !== null || wheel.auto !== null || (ster.statek?.helm ?? false)

function nearest<T extends Point>(list: Iterable<T>, x: number, y: number, reach: number): T | null {
  let best: T | null = null
  let near = reach
  for (const item of list) {
    const far = Math.hypot(item.x + 0.5 - x, item.y + 0.5 - y)
    if (far >= near) continue
    near = far
    best = item
  }
  return best
}
